#!/usr/bin/env python3
"""
Batch quantitative analyzer for @Кадры404 Top 10 Shorts using our project's exact metrics
(extract_shots.py + analyze_episode.py + YouTube json3 word-level speech telemetry).
"""
import concurrent.futures
import json
import os
import re
import subprocess
import sys
import numpy as np

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
EXTRACT_SHOTS = os.path.join(ROOT, ".agents/skills/reference-shotlist-breakdown/scripts/extract_shots.py")
VID_DIR = os.path.join(ROOT, "research/kadry404/videos")
OUT_BASE = os.path.join(ROOT, "research/kadry404/analysis")
CATALOG_PATH = os.path.join(ROOT, "research/kadry404/channel_catalog.json")


def ffprobe_specs(video_path: str) -> dict:
    out = subprocess.check_output(
        [
            "ffprobe", "-v", "error",
            "-show_entries",
            "format=duration,size,bit_rate:stream=codec_type,codec_name,width,height,r_frame_rate,avg_frame_rate,sample_rate,channels",
            "-of", "json",
            video_path,
        ],
        text=True,
    )
    data = json.loads(out)
    fmt = data.get("format", {})
    vs = next((s for s in data.get("streams", []) if s.get("codec_type") == "video"), {})
    aus = next((s for s in data.get("streams", []) if s.get("codec_type") == "audio"), {})
    fps_str = vs.get("avg_frame_rate") or vs.get("r_frame_rate") or "30/1"
    if "/" in fps_str:
        n, d = fps_str.split("/", 1)
        fps = float(n) / float(d) if float(d) else 30.0
    else:
        fps = float(fps_str)
    return {
        "duration": round(float(fmt.get("duration", 0.0)), 2),
        "size_mb": round(int(fmt.get("size", 0)) / (1024 * 1024), 2),
        "bitrate_mbps": round(int(fmt.get("bit_rate", 0)) / 1_000_000, 2),
        "video_codec": vs.get("codec_name", "?"),
        "width": int(vs.get("width", 0)),
        "height": int(vs.get("height", 0)),
        "fps": round(fps, 2),
        "audio_codec": aus.get("codec_name", "?"),
        "sample_rate": int(aus.get("sample_rate", 0) or 0),
        "channels": int(aus.get("channels", 0) or 0),
    }


def measure_loudness(video_path: str) -> dict:
    proc = subprocess.run(
        [
            "ffmpeg", "-i", video_path,
            "-af", "loudnorm=I=-15:TP=-1.2:LRA=11:print_format=json",
            "-f", "null", "-",
        ],
        stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True,
    )
    m = re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", proc.stderr, re.S)
    if not m:
        return {"lufs": None, "true_peak": None, "lra": None}
    try:
        j = json.loads(m.group(0))
        return {
            "lufs": round(float(j["input_i"]), 2),
            "true_peak": round(float(j["input_tp"]), 2),
            "lra": round(float(j["input_lra"]), 2),
        }
    except Exception:
        return {"lufs": None, "true_peak": None, "lra": None}


def detect_cuts_ffmpeg(video_path: str, dur: float, thresh: float = 0.28, min_gap: float = 0.25) -> list[float]:
    proc = subprocess.run(
        [
            "ffmpeg", "-i", video_path,
            "-vf", f"select='gt(scene,{thresh})',showinfo",
            "-f", "null", "-",
        ],
        stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True,
    )
    cuts = [0.0]
    for m in re.finditer(r"pts_time:([0-9.]+)", proc.stderr):
        t = float(m.group(1))
        if t - cuts[-1] >= min_gap and t < dur - 0.15:
            cuts.append(round(t, 3))
    return cuts


def parse_json3_speech(json3_path: str, total_dur: float) -> dict:
    if not os.path.exists(json3_path):
        return {}
    with open(json3_path, encoding="utf-8") as f:
        data = json.load(f)

    words = []
    for ev in data.get("events", []):
        t_start = ev.get("tStartMs")
        d_dur = ev.get("dDurationMs", 0)
        segs = ev.get("segs")
        if t_start is None or not segs:
            continue
        for seg in segs:
            txt = seg.get("utf8", "").strip()
            if not txt or txt == "\n":
                continue
            off = seg.get("tOffsetMs", 0)
            w_t = (t_start + off) / 1000.0
            # split multi-word tokens cleanly if needed
            parts = [p for p in re.split(r"\s+", txt) if p]
            for idx, p in enumerate(parts):
                words.append({"word": p, "t": round(w_t + idx * 0.05, 3)})

    # Deduplicate/sort by timestamp
    words.sort(key=lambda x: x["t"])
    full_text = " ".join(w["word"] for w in words)

    # Estimate word end times & inter-word gaps (pauses)
    # Using consecutive word start deltas: gap > 0.45s between word starts typically indicates an inter-phrase pause (~gap - 0.28s word dur)
    # Better: also analyze speech envelope from audio RMS (silencedetect / RMS) separately!
    first_word_t = words[0]["t"] if words else 0.0
    last_word_t = words[-1]["t"] if words else total_dur

    w_0_3 = [w["word"] for w in words if w["t"] < 3.0]
    w_0_10 = [w["word"] for w in words if w["t"] < 10.0]
    w_last_10 = [w["word"] for w in words if w["t"] >= max(0.0, total_dur - 10.0)]

    # Build timestamped 10s chunks for readable transcript
    lines = []
    cur_bucket = -1
    cur_words = []
    for w in words:
        b = int(w["t"] // 10)
        if b != cur_bucket:
            if cur_words:
                lines.append(f"[{cur_bucket*10:03d}s-{(cur_bucket+1)*10:03d}s] " + " ".join(cur_words))
            cur_bucket = b
            cur_words = [w["word"]]
        else:
            cur_words.append(w["word"])
    if cur_words:
        lines.append(f"[{cur_bucket*10:03d}s-{(cur_bucket+1)*10:03d}s] " + " ".join(cur_words))

    return {
        "word_count": len(words),
        "words_per_sec": round(len(words) / total_dur, 2) if total_dur > 0 else 0.0,
        "wpm": int(round(len(words) / (total_dur / 60.0))) if total_dur > 0 else 0,
        "first_word_s": round(first_word_t, 2),
        "last_word_s": round(last_word_t, 2),
        "hook_0_3s_words": len(w_0_3),
        "hook_0_3s_text": " ".join(w_0_3),
        "hook_0_10s_words": len(w_0_10),
        "hook_0_10s_text": " ".join(w_0_10),
        "ending_last_10s_text": " ".join(w_last_10),
        "transcript_chunked": "\n".join(lines),
        "transcript_full": full_text,
    }


def analyze_audio_voice_pauses(video_path: str, total_dur: float) -> dict:
    """
    Estimate speech segments & pauses via band-pass filtered vocal energy (300-3400Hz)
    since downloaded YouTube videos contain mixed BGM + narration.
    """
    sr = 16000
    raw = subprocess.check_output(
        [
            "ffmpeg", "-i", video_path,
            "-af", "highpass=f=300,lowpass=f=3200",
            "-f", "f32le", "-ac", "1", "-ar", str(sr), "-", "-loglevel", "error",
        ]
    )
    x = np.frombuffer(raw, dtype=np.float32)
    win, hop = int(0.03 * sr), int(0.01 * sr)
    n = max(1, (len(x) - win) // hop)
    rms = np.array([np.sqrt(np.mean(x[i * hop : i * hop + win] ** 2)) for i in range(n)])
    if len(rms) == 0:
        return {}
    # Adaptive threshold: vocal narration peaks well above background bed
    p20 = float(np.percentile(rms, 20))
    p80 = float(np.percentile(rms, 80))
    thresh = max(0.015, p20 + 0.22 * (p80 - p20))
    speech = rms > thresh

    # Smooth tiny gaps (< 0.12s) inside words so only real phrase pauses >= 0.12s count
    i = 0
    while i < len(speech):
        if not speech[i]:
            j = i
            while j < len(speech) and not speech[j]:
                j += 1
            if (j - i) < 12:  # < 0.12s
                speech[i:j] = True
            i = j
        else:
            i += 1

    spans = []
    i = 0
    while i < len(speech):
        if speech[i]:
            j = i
            while j < len(speech) and speech[j]:
                j += 1
            if (j - i) >= 15:  # >= 0.15s vocal segment
                spans.append((i * 0.01, j * 0.01))
            i = j
        else:
            i += 1

    speech_durs = [e - s for s, e in spans]
    pauses = [round(spans[k][0] - spans[k - 1][1], 3) for k in range(1, len(spans)) if spans[k][0] - spans[k - 1][1] >= 0.12]
    tail_pause = max(0.0, total_dur - spans[-1][1]) if spans else 0.0
    head_pause = spans[0][0] if spans else 0.0

    total_speech = sum(speech_durs)
    total_pauses = sum(pauses) + tail_pause + head_pause
    return {
        "vocal_segments": len(spans),
        "pause_count": len(pauses),
        "head_silence_s": round(head_pause, 2),
        "tail_silence_s": round(tail_pause, 2),
        "speech_s": round(total_speech, 2),
        "speech_pct": round(total_speech / total_dur * 100, 1) if total_dur > 0 else 0.0,
        "pause_s": round(total_pauses, 2),
        "pause_pct": round(total_pauses / total_dur * 100, 1) if total_dur > 0 else 0.0,
        "pause_mean_s": round(float(np.mean(pauses)), 3) if pauses else 0.0,
        "pause_median_s": round(float(np.median(pauses)), 3) if pauses else 0.0,
        "pause_min_s": round(min(pauses), 3) if pauses else 0.0,
        "pause_max_s": round(max(pauses), 3) if pauses else 0.0,
    }


def zone_stats(cuts: list[float], dur: float) -> dict:
    zones = [
        ("z_0_3s", 0.0, min(3.0, dur)),
        ("z_0_10s", 0.0, min(10.0, dur)),
        ("z_10_40s", 10.0, min(40.0, dur)),
        ("z_40_55s", 40.0, min(55.0, dur)),
        ("z_55_70s", 55.0, min(70.0, dur)),
        ("z_70_90s", 70.0, min(90.0, dur)),
        ("z_90_end", 90.0, dur),
    ]
    out = {}
    for name, z0, z1 in zones:
        if z1 <= z0 + 0.5:
            out[name] = None
            continue
        zc = [t for t in cuts if z0 <= t < z1]
        zd = z1 - z0
        out[name] = {
            "cuts": len(zc),
            "cuts_per_min": round(len(zc) / (zd / 60.0), 1),
            "avg_shot_s": round(zd / max(1, len(zc)), 2),
        }
    return out


def analyze_one(item):
    rank, meta = item
    vid = meta["id"]
    tag = f"{rank:02d}_{vid}"
    mp4 = os.path.join(VID_DIR, f"{tag}.mp4")
    sub = os.path.join(VID_DIR, f"{tag}.ru.json3")
    out_dir = os.path.join(OUT_BASE, tag)
    os.makedirs(out_dir, exist_ok=True)

    # 1. Run workspace extract_shots.py (threshold 0.22) if not already cached
    shots_meta_path = os.path.join(out_dir, "scratch", "orig_shots_meta.json")
    if not os.path.exists(shots_meta_path):
        subprocess.run(
            [sys.executable, EXTRACT_SHOTS, "--video", mp4, "--out-dir", out_dir, "--threshold", "0.22"],
            stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=True,
        )

    # Load extract_shots outputs
    with open(shots_meta_path, encoding="utf-8") as f:
        smeta = json.load(f)

    # 2. Specs & loudness
    specs = ffprobe_specs(mp4)
    dur = specs["duration"]
    loud = measure_loudness(mp4)

    # 3. Cuts at 0.22 (from extract_shots) & 0.28 (analyze_episode standard)
    shots = smeta.get("shots", [])
    cuts_22 = [round(s["start"], 3) for s in shots]
    durs_22 = [float(s["duration"]) for s in shots]
    cuts_28 = detect_cuts_ffmpeg(mp4, dur, 0.28)
    durs_28 = [(cuts_28[i + 1] if i + 1 < len(cuts_28) else dur) - cuts_28[i] for i in range(len(cuts_28))]

    # Motion & lighting stats from shots
    motions = {}
    moods = {}
    for s in shots:
        m = str(s.get("motion_class", "?")).upper()
        motions[m] = motions.get(m, 0) + 1
        md = s.get("look", {}).get("mood", "?")
        moods[md] = moods.get(md, 0) + 1
    lumas = [float(s.get("look", {}).get("luma", 0)) for s in shots]
    warmths = [float(s.get("look", {}).get("warmth", 0)) for s in shots]
    sats = [float(s.get("look", {}).get("sat", 0)) for s in shots]
    motion_means = [float(s.get("motion_mean", 0)) for s in shots]
    # Count major lighting/color shifts (mood change OR |dL| >= 18 OR |dW| >= 15 between consecutive shots)
    light_shifts = sum(
        1 for i in range(1, len(shots))
        if abs(lumas[i] - lumas[i - 1]) >= 18
        or abs(warmths[i] - warmths[i - 1]) >= 15
    )
    mood_shifts = sum(
        1 for i in range(1, len(shots))
        if shots[i].get("look", {}).get("mood") != shots[i - 1].get("look", {}).get("mood")
    )
    cam_moves = sum(1 for s in shots if s.get("camera_hint"))

    # Audio & SFX from smeta["audio"]
    aud = smeta.get("audio", {})
    sfx_events = aud.get("sfx_events", [])
    sfx_cut_locked = sum(1 for e in sfx_events if e.get("locked_shot") is not None)
    sfx_kinds = {}
    for e in sfx_events:
        k = e.get("kind", "?")
        sfx_kinds[k] = sfx_kinds.get(k, 0) + 1

    # 4. Speech & Pauses
    speech_sub = parse_json3_speech(sub, dur)
    speech_rms = analyze_audio_voice_pauses(mp4, dur)

    # Save readable transcript
    with open(os.path.join(out_dir, "transcript.txt"), "w", encoding="utf-8") as f:
        f.write(f"#{rank:02d} {vid} | {meta['title']}\n")
        f.write(f"Views: {meta['view_count']:,} | Likes: {meta['like_count']:,} | Comments: {meta['comment_count']:,} | Duration: {dur}s\n\n")
        f.write(speech_sub.get("transcript_chunked", "") + "\n")

    return {
        "rank": rank,
        "id": vid,
        "tag": tag,
        "title": meta["title"],
        "views": meta["view_count"],
        "likes": meta["like_count"],
        "comments": meta["comment_count"],
        "like_rate_pct": round(meta["like_count"] / max(1, meta["view_count"]) * 100, 2),
        "comm_per_1k": round(meta["comment_count"] / max(1, meta["view_count"]) * 1000, 2),
        "upload_date": meta["upload_date"],
        "specs": specs,
        "loudness": loud,
        "cuts_022": {
            "count": len(cuts_22),
            "cuts_per_min": round(len(cuts_22) / (dur / 60.0), 1),
            "mean_s": round(float(np.mean(durs_22)), 2) if durs_22 else dur,
            "median_s": round(float(np.median(durs_22)), 2) if durs_22 else dur,
            "min_s": round(min(durs_22), 2) if durs_22 else dur,
            "max_s": round(max(durs_22), 2) if durs_22 else dur,
            "zones": zone_stats(cuts_22, dur),
        },
        "cuts_028": {
            "count": len(cuts_28),
            "cuts_per_min": round(len(cuts_28) / (dur / 60.0), 1),
            "mean_s": round(float(np.mean(durs_28)), 2) if durs_28 else dur,
            "median_s": round(float(np.median(durs_28)), 2) if durs_28 else dur,
            "min_s": round(min(durs_28), 2) if durs_28 else dur,
            "max_s": round(max(durs_28), 2) if durs_28 else dur,
            "zones": zone_stats(cuts_28, dur),
        },
        "visual": {
            "motion_counts": motions,
            "mood_counts": moods,
            "active_action_pct": round((motions.get("ACTIVE", 0) + motions.get("ACTION", 0)) / max(1, len(shots)) * 100, 1),
            "still_pct": round(motions.get("STILL", 0) / max(1, len(shots)) * 100, 1),
            "motion_mean_avg": round(float(np.mean(motion_means)), 4) if motion_means else 0,
            "cam_moves": cam_moves,
            "luma_mean": round(float(np.mean(lumas)), 1) if lumas else 0,
            "luma_std": round(float(np.std(lumas)), 1) if lumas else 0,
            "warmth_mean": round(float(np.mean(warmths)), 1) if warmths else 0,
            "warmth_std": round(float(np.std(warmths)), 1) if warmths else 0,
            "sat_mean": round(float(np.mean(sats)), 2) if sats else 0,
            "light_color_shifts": light_shifts,
            "mood_shifts": mood_shifts,
            "hook_luma": round(lumas[0], 1) if lumas else 0,
            "hook_warmth": round(warmths[0], 1) if warmths else 0,
            "hook_mood": shots[0].get("look", {}).get("mood", "?") if shots else "?",
            "hook_palette": shots[0].get("look", {}).get("palette", []) if shots else [],
        },
        "audio_sfx": {
            "bpm": aud.get("tempo_bpm"),
            "cuts_on_onset_pct": round(float(aud.get("cuts_on_onset_ratio", 0)) * 100, 1),
            "sfx_count": len(sfx_events),
            "sfx_per_min": round(len(sfx_events) / (dur / 60.0), 1),
            "sfx_cut_locked": sfx_cut_locked,
            "sfx_kinds": sfx_kinds,
        },
        "speech_sub": speech_sub,
        "speech_rms": speech_rms,
    }


def main():
    os.makedirs(OUT_BASE, exist_ok=True)
    with open(CATALOG_PATH, encoding="utf-8") as f:
        cat = json.load(f)
    top10 = list(enumerate(cat[:10], 1))

    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:
        results = list(ex.map(analyze_one, top10))

    results.sort(key=lambda x: x["rank"])
    out_json = os.path.join(ROOT, "research/kadry404/top10_metrics.json")
    with open(out_json, "w", encoding="utf-8") as f:
        json.dump(results, f, ensure_ascii=False, indent=2)

    print(f"Saved {out_json} ({len(results)} videos analyzed)\n")
    print(f"{'#':>2} | {'ID':11} | {'Views':>9} | {'Dur':>5} | {'Cuts22(cpm)':>12} | {'Cuts28(cpm)':>12} | {'MedShot':>7} | {'0-10s':>6} | {'40-55s':>6} | {'70-90s':>6} | {'WPM':>4} | {'Spch%':>5} | {'LUFS':>6} | {'SFX':>3}")
    print("-" * 135)
    for r in results:
        c22 = r["cuts_022"]
        c28 = r["cuts_028"]
        z0 = c22["zones"]["z_0_10s"]["cuts_per_min"] if c22["zones"]["z_0_10s"] else 0
        z40 = c22["zones"]["z_40_55s"]["cuts_per_min"] if c22["zones"]["z_40_55s"] else 0
        z70 = c22["zones"]["z_70_90s"]["cuts_per_min"] if c22["zones"]["z_70_90s"] else 0
        print(
            f"{r['rank']:2d} | {r['id']:11} | {r['views']:9,d} | {r['specs']['duration']:5.1f} | "
            f"{c22['count']:3d} ({c22['cuts_per_min']:4.1f})   | {c28['count']:3d} ({c28['cuts_per_min']:4.1f})   | "
            f"{c22['median_s']:6.2f}s | {z0:5.1f}  | {z40:5.1f}  | {z70:5.1f}  | "
            f"{r['speech_sub'].get('wpm',0):4d} | {r['speech_rms'].get('speech_pct',0):4.1f}% | "
            f"{str(r['loudness'].get('lufs','?')):>6} | {r['audio_sfx']['sfx_count']:3d}"
        )


if __name__ == "__main__":
    main()
