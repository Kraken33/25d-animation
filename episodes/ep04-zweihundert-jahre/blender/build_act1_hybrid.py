#!/usr/bin/env python3
"""
Hybrid Blender 5.3 EEVEE 3D World + Crisp 2.5D modernChar Hero Sequence!
Opens ep04_act1.blend, replaces the primitive 3D Hero with our razor-sharp
2.5D Canvas2D RGBA sprite sequence (element-000.png..element-515.png), tunes
lighting against our QA drift telemetry, and renders a 9-frame preview or full Act 1.
"""
import argparse
import math
import os
import sys
import bpy
from mathutils import Vector

HERE = os.path.dirname(os.path.abspath(__file__))
SPRITES_DIR = os.path.join(HERE, "hero_sprites")
PREVIEW_DIR = os.path.join(HERE, "preview_hybrid")
BLEND_IN = os.path.join(HERE, "ep04_act1.blend")
BLEND_OUT = os.path.join(HERE, "ep04_act1_hybrid.blend")

STAGES = {
    "s01": 0.0,
    "s02": 40.0,
    "s03": 80.0,
    "s04": 120.0,
    "s05a": 160.0,
    "s05b": 200.0,
    "s06": 240.0,
}


def iter_fcurves(action):
    if action is None:
        return
    if hasattr(action, "fcurves"):
        yield from action.fcurves
        return
    for layer in getattr(action, "layers", []):
        for strip in getattr(layer, "strips", []):
            for bag in getattr(strip, "channelbags", []):
                yield from getattr(bag, "fcurves", [])


def set_const(obj, frames):
    if not (obj.animation_data and obj.animation_data.action):
        return
    fset = set(frames)
    for fc in iter_fcurves(obj.animation_data.action):
        for kp in fc.keyframe_points:
            if int(round(kp.co.x)) in fset:
                kp.interpolation = "CONSTANT"


def hide_recursive(obj):
    obj.hide_render = True
    obj.hide_viewport = True
    # Remove any old keyframes on hide_render so nothing resurfaces
    if obj.animation_data:
        obj.animation_data_clear()
    for ch in obj.children:
        hide_recursive(ch)


def build_25d_hero_card():
    """Create a 1.45 x 2.42m lit 2.5D plane driven by the 516-frame RGBA PNG sequence."""
    # Plane with bottom edge cleanly at local Z=0 (soles on ground!)
    bpy.ops.mesh.primitive_plane_add(size=1.0, location=(0, 0, 0), rotation=(math.pi / 2, 0, 0))
    card = bpy.context.active_object
    card.name = "HeroCard25D"
    # Shift vertices so local origin is at bottom-center (Z=0..2.42, X=-0.725..+0.725)
    for v in card.data.vertices:
        v.co.x *= 1.45
        v.co.y = (v.co.y + 0.5) * 2.42
    card.data.update()

    # Load 516-frame transparent RGBA PNG sequence
    first_img = os.path.join(SPRITES_DIR, "element-000.png")
    img = bpy.data.images.load(first_img, check_existing=False)
    img.source = "SEQUENCE"
    img.alpha_mode = "STRAIGHT"

    mat = bpy.data.materials.new("Hero25DHybridMat")
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value = 1.0
    bsdf.inputs["Metallic"].default_value = 0.0
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.0

    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = img
    tex.extension = "CLIP"
    tex.image_user.frame_duration = 516
    tex.image_user.frame_start = 0
    tex.image_user.frame_offset = 0
    tex.image_user.use_auto_refresh = True

    # Subtle colored light reception + crisp clean emissive baseline (zero EEVEE grain!)
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
    bsdf.inputs["Emission Strength"].default_value = 0.48
    nt.links.new(tex.outputs["Alpha"], bsdf.inputs["Alpha"])

    card.data.materials.append(mat)
    return card


def main():
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument("--preview", action="store_true")
    ap.add_argument("--render", action="store_true")
    args = ap.parse_args(argv)

    bpy.ops.wm.open_mainfile(filepath=BLEND_IN)
    sc = bpy.context.scene

    # 1. Hide primitive 3D Hero completely
    old_hero = bpy.data.objects.get("HeroRoot")
    if old_hero:
        hide_recursive(old_hero)

    # 2. Tune lighting based on our QA telemetry (fixes #03 +27L, #02 +13L, #05 +25W)
    light_tweaks = {
        "S01_Key": 95.0,
        "S01_Fill": 45.0,
        "S01_CyanRim": 180.0,
        "S02_Top1": 105.0,
        "S02_Top2": 135.0,
        "S02_HeroRim": 22.0,
        "S03_Key": 58.0,
        "S03_SlitGlow": 18.0,
        "S04_Key": 95.0,
        "S04_RedRimL": 85.0,
        "S04_RedRimR": 55.0,
        "S05a_RedWash": 48.0,
        "S05a_DoorFill": 16.0,
    }
    for lname, energy in light_tweaks.items():
        lo = bpy.data.objects.get(lname)
        if lo and lo.type == "LIGHT":
            lo.data.energy = energy

    # Crisp AgX exposure tuned for rich dark bunker contrast
    sc.view_settings.exposure = 0.05
    sc.eevee.taa_render_samples = 6

    # 3. Create & animate our 2.5D HeroCard25D across all Act 1 shots
    card = build_25d_hero_card()

    def key_card(frame, loc, scale=1.0, const=False):
        card.location = loc
        card.rotation_euler = (math.pi / 2, 0, 0)  # Stand upright facing camera cleanly (-Y)!
        card.scale = (scale, scale, scale)
        card.keyframe_insert("location", frame=frame)
        card.keyframe_insert("rotation_euler", frame=frame)
        card.keyframe_insert("scale", frame=frame)
        if const:
            set_const(card, [frame])

    # Shot #01 (0..95): Cryo pod wake-up CU
    key_card(0, (STAGES["s01"], 0.0, 0.0), scale=1.0)
    key_card(95, (STAGES["s01"], 0.0, 0.0), scale=1.0, const=True)

    # Shot #02 (96..156): Back view lower-left scanning reflective cryo bay
    key_card(96, (STAGES["s02"] - 0.56, 0.45, 0.0), scale=0.82)
    key_card(156, (STAGES["s02"] - 0.56, 0.45, 0.0), scale=0.82, const=True)

    # Shot #03 (157..225): Off-stage (Pod 118 door macro)
    key_card(157, (STAGES["s03"], 10.0, -10.0), const=True)

    # Shot #04 (226..273): Alarm shock CU (profile -> front handled natively inside modernChar PNGs!)
    key_card(226, (STAGES["s04"], 0.0, 0.0), scale=1.0)
    key_card(273, (STAGES["s04"], 0.0, 0.0), scale=1.0, const=True)

    # Shot #05a (274..365): Off-stage (Timer doorway)
    key_card(274, (STAGES["s05a"], 10.0, -10.0), const=True)

    # Shot #05b (366..414): Sprinting forward toward camera down reflective crimson corridor!
    steps = 12
    for i in range(steps + 1):
        u = i / steps
        fr = int(round(366 + u * (414 - 366)))
        ry = 4.4 - u * 3.45
        bob = abs(math.sin(u * math.pi * 6.5)) * 0.065
        key_card(fr, (STAGES["s05b"], ry, bob), scale=0.88, const=(i == steps))

    # Shots #06 & #07 (415..469): Off-stage (Wall warning screens)
    key_card(415, (STAGES["s06"], 10.0, -10.0), const=True)

    # Shot #08 (470..515): Tight CU looking up worried
    key_card(470, (STAGES["s04"], 0.0, 0.0), scale=1.0)
    key_card(515, (STAGES["s04"], 0.0, 0.0), scale=1.0)

    # Adjust CU camera Z height slightly for 2.5D card head center (Z ~ 1.56 vs old 3D head ~ 1.65)
    cam = sc.camera
    if cam:
        def aim(frame, pos, target, lens=48.0, dof_dist=None, fstop=2.6, const=False):
            cam.location = Vector(pos)
            cam.rotation_euler = (Vector(target) - Vector(pos)).to_track_quat("-Z", "Y").to_euler()
            cam.data.lens = lens
            if dof_dist is not None:
                cam.data.dof.use_dof = True
                cam.data.dof.focus_distance = dof_dist
                cam.data.dof.aperture_fstop = fstop
            else:
                cam.data.dof.use_dof = False
            cam.keyframe_insert("location", frame=frame)
            cam.keyframe_insert("rotation_euler", frame=frame)
            cam.data.keyframe_insert("lens", frame=frame)
            cam.data.dof.keyframe_insert("use_dof", frame=frame)
            if dof_dist is not None:
                cam.data.dof.keyframe_insert("focus_distance", frame=frame)
                cam.data.dof.keyframe_insert("aperture_fstop", frame=frame)
            if const:
                set_const(cam, [frame])
                set_const(cam.data, [frame])

        # Tighter 58-62% portrait CU framing matched to HeroCard25D head center (~Z=1.42)
        aim(0, (STAGES["s01"], -2.25, 1.38), (STAGES["s01"], 0, 1.36), lens=48.0, dof_dist=2.25, fstop=2.4)
        aim(95, (STAGES["s01"], -2.10, 1.38), (STAGES["s01"], 0, 1.36), lens=48.0, dof_dist=2.10, fstop=2.4, const=True)
        aim(226, (STAGES["s04"], -2.24, 1.38), (STAGES["s04"], 0, 1.36), lens=48.0, dof_dist=2.24, fstop=2.4)
        aim(273, (STAGES["s04"], -2.10, 1.38), (STAGES["s04"], 0, 1.36), lens=48.0, dof_dist=2.10, fstop=2.4, const=True)
        aim(470, (STAGES["s04"], -2.22, 1.38), (STAGES["s04"], 0, 1.36), lens=48.0, dof_dist=2.22, fstop=2.4)
        aim(515, (STAGES["s04"], -2.08, 1.38), (STAGES["s04"], 0, 1.36), lens=48.0, dof_dist=2.08, fstop=2.4)

    bpy.ops.wm.save_as_mainfile(filepath=BLEND_OUT)
    print("Saved Hybrid Blender scene:", BLEND_OUT)

    if args.preview:
        os.makedirs(PREVIEW_DIR, exist_ok=True)
        sc.render.image_settings.file_format = "JPEG"
        sc.render.image_settings.quality = 92
        key_frames = [
            (48, "s01_wake"),
            (125, "s02_hall"),
            (190, "s03_pod118"),
            (232, "s04_prof"),
            (252, "s04_shock"),
            (344, "s05a_timer"),
            (395, "s05b_run"),
            (432, "s06_cyan"),
            (460, "s07_red"),
            (492, "s08_warn"),
        ]
        for fr, lbl in key_frames:
            sc.frame_set(fr)
            sc.render.filepath = os.path.join(PREVIEW_DIR, f"{lbl}.jpg")
            bpy.ops.render.render(write_still=True)
        print("Rendered 10 hybrid preview frames to:", PREVIEW_DIR)

    if args.render:
        fdir = os.path.join(HERE, "frames_hybrid")
        os.makedirs(fdir, exist_ok=True)
        sc.render.image_settings.file_format = "JPEG"
        sc.render.image_settings.quality = 95
        sc.render.filepath = os.path.join(fdir, "f_")
        bpy.ops.render.render(animation=True)
        print("Rendered 516 Hybrid Blender Act 1 frames to:", fdir)


if __name__ == "__main__":
    main()
