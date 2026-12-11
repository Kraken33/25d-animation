#!/usr/bin/env python3
"""
Reusable episode telemetry analyzer for 2.5D Shorts optimization (`ANALYTICS_NOTES.md`).
Automatically measures stream specs, voice pause statistics, speaking rate, accent density,
audio LUFS/True Peak, and ffmpeg visual cut density across critical retention windows
(0-10s hook, 40-55s mid-drop zone, 70-90s climax).

Usage:
  python3 .agents/skills/episode-act-production/scripts/analyze_episode.py \
    --ep episodes/ep05-eine-milliarde \
    --video out/Ep05EineMilliarde/final.mp4
"""
import argparse
import importlib.util
import json
import os
import re
import subprocess
import numpy as np


def ffprobe_specs(video_path: str) -> dict:
    out = subprocess.check_output(
        [
            "ffprobe", "-v", "error",
            "-show_entries",
            "format=duration,size,bit_rate:stream=codec_type,codec_name,width,height,r_frame_rate,sample_rate,channels",
            "-of", "json",
            video_path,
        ],
        text=True,
    )
    data = json.loads(out)
    fmt = data.get("format", {})
    v_stream = next((s for s in data.get("streams", []) if s.get("codec_type") == "video"), {})
    a_stream = next((s for s in data.get("streams", []) if s.get("codec_type") == "audio"), {})
    return {
        "duration": float(fmt.get("duration", 0.0)),
        "size_mb": int(fmt.get("size", 0)) / (1024 * 1024),
        "bitrate_mbps": int(fmt.get("bit_rate", 0)) / 1_000_000,
        "video_codec": v_stream.get("codec_name", "?"),
        "resolution": f"{v_stream.get('width', '?')}x{v_stream.get('height', '?')}",
        "fps": v_stream.get("r_frame_rate", "?"),
        "audio_codec": a_stream.get("codec_name", "?"),
        "sample_rate": a_stream.get("sample_rate", "?"),
        "channels": a_stream.get("channels", "?"),
    }


def measure_loudness(video_path: str) -> tuple[float | None, float | None]:
    proc = subprocess.run(
        [
            "ffmpeg", "-i", video_path,
            "-af", "loudnorm=I=-15:TP=-1.2:LRA=11:print_format=json",
            "-f", "null", "-",
        ],
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
    )
    m = re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", proc.stderr, re.S)
    if not m:
        return None, None
    try:
        j = json.loads(m.group(0))
        return float(j["input_i"]), float(j["input_tp"])
    except Exception:
        return None, None


def detect_video_cuts(video_path: str, total_dur: float, threshold: float = 0.28) -> list[float]:
    proc = subprocess.run(
        [
            "ffmpeg", "-i", video_path,
            "-vf", f"select='gt(scene,{threshold})',showinfo",
            "-f", "null", "-",
        ],
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
    )
    cuts = [0.0]
    for m in re.finditer(r"pts_time:([0-9.]+)", proc.stderr):
        t = float(m.group(1))
        if t - cuts[-1] >= 0.25 and t < total_dur - 0.15:
            cuts.append(round(t, 3))
    return cuts


def analyze_voice(ep_dir: str, total_dur: float) -> dict:
    voice_dir = os.path.join(ep_dir, "voice")
    words_path = os.path.join(voice_dir, "words.json")
    tighten_path = os.path.join(voice_dir, "tighten_voice_de.py")
    wav_path = os.path.join(voice_dir, "voice.wav")

    words = []
    if os.path.exists(words_path):
        with open(words_path, encoding="utf-8") as f:
            words = json.load(f)

    accents = sum(1 for w in words if w.get("accent"))

    pauses = []
    tail_pause = 0.0
    speech_durs = []
    source = "none"

    if os.path.exists(tighten_path):
        try:
            spec = importlib.util.spec_from_file_location("tv_mod", tighten_path)
            mod = importlib.util.module_from_spec(spec)
            spec.loader.exec_module(mod)
            segs = getattr(mod, "ORIG_SEGMENTS", None)
            if segs:
                source = "tighten_voice_de.py (ORIG_SEGMENTS)"
                pauses = [float(s[3]) for s in segs[:-1]]
                tail_pause = float(segs[-1][3])
                speech_durs = [float(s[1]) - float(s[0]) for s in segs]
        except Exception:
            pass

    if not pauses and os.path.exists(wav_path):
        source = "voice.wav (RMS envelope)"
        sr = 16000
        raw = subprocess.check_output(
            ["ffmpeg", "-i", wav_path, "-f", "f32le", "-ac", "1", "-ar", str(sr), "-", "-loglevel", "error"]
        )
        x = np.frombuffer(raw, dtype=np.float32)
        win, hop = int(0.02 * sr), int(0.01 * sr)
        rms = np.array([np.sqrt(np.mean(x[i:i + win] ** 2)) for i in range(0, max(1, len(x) - win), hop)])
        speech = rms > 0.012
        i = 0
        spans = []
        while i < len(speech):
            if speech[i]:
                j = i
                while j < len(speech) and speech[j]:
                    j += 1
                if j - i >= 12:
                    spans.append((i * 0.01, j * 0.01))
                i = j
            else:
                i += 1
        speech_durs = [e - s for s, e in spans]
        for k in range(1, len(spans)):
            g = spans[k][0] - spans[k - 1][1]
            if g >= 0.08:
                pauses.append(round(g, 3))
        if spans:
            tail_pause = max(0.0, total_dur - spans[-1][1])

    total_speech = sum(speech_durs)
    total_pauses = sum(pauses) + tail_pause
    return {
        "source": source,
        "segments": len(speech_durs),
        "pause_count": len(pauses),
        "tail_pause": round(tail_pause, 3),
        "total_speech_s": round(total_speech, 2),
        "speech_pct": round((total_speech / total_dur) * 100, 1) if total_dur > 0 else 0.0,
        "total_pause_s": round(total_pauses, 2),
        "pause_pct": round((total_pauses / total_dur) * 100, 1) if total_dur > 0 else 0.0,
        "pause_mean": round(float(np.mean(pauses)), 3) if pauses else 0.0,
        "pause_median": round(float(np.median(pauses)), 3) if pauses else 0.0,
        "pause_min": round(min(pauses), 3) if pauses else 0.0,
        "pause_max": round(max(pauses), 3) if pauses else 0.0,
        "word_count": len(words),
        "words_per_sec": round(len(words) / total_dur, 2) if total_dur > 0 else 0.0,
        "wpm": int(round(len(words) / (total_dur / 60))) if total_dur > 0 else 0,
        "accent_count": accents,
        "accent_pct": round((accents / len(words)) * 100, 1) if words else 0.0,
    }


def main():
    ap = argparse.ArgumentParser(description="Analyze rendered episode telemetry for ANALYTICS_NOTES.md")
    ap.add_argument("--ep", required=True, help="Episode directory, e.g. episodes/ep05-eine-milliarde")
    ap.add_argument("--video", required=True, help="Rendered video path, e.g. out/Ep05EineMilliarde/final.mp4")
    ap.add_argument("--scene-thresh", type=float, default=0.28, help="ffmpeg scene cut threshold (default 0.28)")
    args = ap.parse_args()

    specs = ffprobe_specs(args.video)
    dur = specs["duration"]
    lufs, tp = measure_loudness(args.video)
    cuts = detect_video_cuts(args.video, dur, args.scene_thresh)
    shot_durs = [
        (cuts[i + 1] if i + 1 < len(cuts) else dur) - cuts[i]
        for i in range(len(cuts))
    ]
    v = analyze_voice(args.ep, dur)

    print("=== STREAM & AUDIO SPECS ===")
    print(f"Video     : {specs['video_codec']} | {specs['resolution']} @ {specs['fps']} fps | {specs['bitrate_mbps']:.2f} Mbps ({specs['size_mb']:.1f} MB)")
    print(f"Duration  : {dur:.2f}s ({int(round(dur * 30))} frames @ 30fps) | TikTok >60s: {'PASS' if dur > 60 else 'FAIL'}")
    print(f"Audio     : {specs['audio_codec']} {specs['sample_rate']} Hz ({specs['channels']} ch) | LUFS: {lufs if lufs is not None else '?'} | True Peak: {tp if tp is not None else '?'} dBTP")

    print("\n=== VOICE & PAUSE RHYTHM ===")
    print(f"Source    : {v['source']}")
    print(f"Segments  : {v['segments']} | Inter-segment pauses: {v['pause_count']} (+ {v['tail_pause']:.2f}s end tail)")
    print(f"Speech    : {v['total_speech_s']:.2f}s ({v['speech_pct']}%) | Pauses: {v['total_pause_s']:.2f}s ({v['pause_pct']}%)")
    print(f"Pause dur : mean={v['pause_mean']:.3f}s | median={v['pause_median']:.3f}s | min={v['pause_min']:.2f}s | max={v['pause_max']:.2f}s")
    print(f"Words     : {v['word_count']} ({v['words_per_sec']:.2f} w/s = {v['wpm']} wpm) | Accents: {v['accent_count']} ({v['accent_pct']}%)")

    print("\n=== AUTO-DETECTED VISUAL CUTS (ffmpeg scene>{:.2f}) ===".format(args.scene_thresh))
    d_arr = np.array(shot_durs) if shot_durs else np.array([dur])
    print(f"Total cuts: {len(cuts)} ({len(cuts) / (dur / 60):.1f} cuts/min) | mean={d_arr.mean():.2f}s | median={np.median(d_arr):.2f}s | min={d_arr.min():.2f}s | max={d_arr.max():.2f}s")
    for label, z0, z1 in [
        ("0-10s Initial Hook", 0.0, min(10.0, dur)),
        ("40-55s Mid Retention", 40.0, min(55.0, dur)),
        ("70-90s Climax Zone", 70.0, min(90.0, dur)),
    ]:
        if z1 <= z0:
            continue
        zc = [t for t in cuts if z0 <= t < z1]
        zd = z1 - z0
        print(f"  {label:22s}: {len(zc):2d} cuts ({len(zc) / (zd / 60):4.1f} cuts/min, avg {zd / max(1, len(zc)):.2f}s/shot)")
    print("\nNote: Cross-check auto-detected cuts with exact S-table shot boundaries in screens.ts when writing ANALYTICS_NOTES.md (HUD/subtle cuts may add more editorial beats).")


if __name__ == "__main__":
    main()
