#!/usr/bin/env python3
"""
Blender 5.3 EEVEE Act 1 scene builder & renderer for Episode 04 (ep04-zweihundert-jahre).
Builds a true-3D stylized cartoon Hero with backface-culled ink outlines + 7 beveled 3D
bunker sets with EEVEE reflections, soft shadows, physical DOF, and compositor bloom.

Usage:
  # Fast 9-frame keyframe preview (~12s):
  /Applications/Blender.app/Contents/MacOS/Blender --background --python build_act1.py -- --preview

  # Full 516-frame Act 1 HD render (1080x1920 @ 30fps):
  /Applications/Blender.app/Contents/MacOS/Blender --background --python build_act1.py -- --render
"""
import argparse
import math
import os
import sys
import bpy
from mathutils import Euler, Vector

HERE = os.path.dirname(os.path.abspath(__file__))
TEX_DIR = os.path.join(HERE, "textures")
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(HERE)))
OUT_DIR = os.path.join(ROOT, "out", "Ep04ZweihundertJahre")
PREVIEW_DIR = os.path.join(HERE, "preview_frames")

# Exact @frame boundaries matching Three.js & reference video (30 fps)
F = {
    "s01": 0,
    "s02": 96,
    "s03": 157,
    "s04": 226,
    "s05a": 274,
    "s05b": 366,
    "s06": 415,
    "s07": 452,
    "s08": 470,
    "end": 515,
}

# Stage X offsets (each set isolated cleanly along X)
STAGES = {
    "s01": 0.0,
    "s02": 40.0,
    "s03": 80.0,
    "s04": 120.0,
    "s05a": 160.0,
    "s05b": 200.0,
    "s06": 240.0,
}


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def srgb_to_linear(hex_str: str):
    h = hex_str.lstrip("#")
    vals = [int(h[i : i + 2], 16) / 255.0 for i in (0, 2, 4)]
    return tuple(((c + 0.055) / 1.055) ** 2.4 if c > 0.04045 else c / 12.92 for c in vals) + (1.0,)


def make_pbr_mat(name: str, hex_col: str, roughness=0.55, metallic=0.1, emission_hex=None, emission_strength=0.0, specular=0.35):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = srgb_to_linear(hex_col)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = specular
    if emission_hex and emission_strength > 0:
        bsdf.inputs["Emission Color"].default_value = srgb_to_linear(emission_hex)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def make_emissive_mat(name: str, hex_col: str, strength: float = 5.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = srgb_to_linear(hex_col)
    em.inputs["Strength"].default_value = strength
    nt.links.new(em.outputs["Emission"], out.inputs["Surface"])
    return mat


def make_ink_mat(name: str = "InkOutline"):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.use_backface_culling = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    em = nt.nodes.new("ShaderNodeEmission")
    em.inputs["Color"].default_value = srgb_to_linear("#160c1f")
    em.inputs["Strength"].default_value = 1.0
    nt.links.new(em.outputs["Emission"], out.inputs["Surface"])
    return mat


def make_image_mat(name: str, img_name: str, emissive: float = 0.0, alpha: bool = False, roughness: float = 0.5):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = bpy.data.images.load(os.path.join(TEX_DIR, img_name), check_existing=True)
    tex.extension = "CLIP"
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = 0.05 if not emissive else 0.0
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    if emissive > 0:
        nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
        bsdf.inputs["Emission Strength"].default_value = emissive
    if alpha:
        nt.links.new(tex.outputs["Alpha"], bsdf.inputs["Alpha"])
    return mat


def set_smooth(obj):
    if obj.type == "MESH":
        for p in obj.data.polygons:
            p.use_smooth = True


def add_ink_outline(obj, ink_mat, thickness: float = 0.022):
    """True 3D inverted-hull cartoon ink outline via Solidify + backface culling."""
    obj.data.materials.append(ink_mat)
    mod = obj.modifiers.new("InkOutline", "SOLIDIFY")
    mod.thickness = -thickness
    mod.offset = 1.0
    mod.use_flip_normals = True
    mod.material_offset = len(obj.data.materials) - 1


def add_box(name, loc, scale, mat, rot=(0, 0, 0), bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    o.scale = scale
    o.data.materials.append(mat)
    if bevel > 0:
        b = o.modifiers.new("Bevel", "BEVEL")
        b.width = bevel
        b.segments = 2
        set_smooth(o)
    return o


def add_plane(name, loc, size_xy, mat, rot=(math.pi / 2, 0, 0)):
    bpy.ops.mesh.primitive_plane_add(size=1.0, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    o.scale = (size_xy[0], size_xy[1], 1.0)
    o.data.materials.append(mat)
    return o


def add_cyl(name, loc, radius, depth, mat, rot=(0, 0, 0), verts=28):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=radius, depth=depth, location=loc, rotation=rot)
    o = bpy.context.active_object
    o.name = name
    o.data.materials.append(mat)
    set_smooth(o)
    return o


def add_light(name, ltype, loc, energy, color_hex="#ffffff", size=1.5, rot=(0, 0, 0)):
    ld = bpy.data.lights.new(name, type=ltype)
    ld.energy = energy
    ld.color = srgb_to_linear(color_hex)[:3]
    if ltype == "AREA":
        ld.size = size
    elif ltype == "POINT":
        ld.shadow_soft_size = size
    lo = bpy.data.objects.new(name, ld)
    lo.location = loc
    lo.rotation_euler = rot
    bpy.context.collection.objects.link(lo)
    return lo


def iter_fcurves(action):
    """Blender 5.x layered-action fcurve iterator (also compatible with 4.x)."""
    if action is None:
        return
    if hasattr(action, "fcurves"):
        yield from action.fcurves
        return
    for layer in getattr(action, "layers", []):
        for strip in getattr(layer, "strips", []):
            for bag in getattr(strip, "channelbags", []):
                yield from getattr(bag, "fcurves", [])


def key_const(obj, data_path, frame, value):
    setattr(obj, data_path, value)
    obj.keyframe_insert(data_path=data_path, frame=frame)
    if obj.animation_data and obj.animation_data.action:
        for fc in iter_fcurves(obj.animation_data.action):
            if fc.data_path == data_path:
                for kp in fc.keyframe_points:
                    if int(round(kp.co.x)) == frame:
                        kp.interpolation = "CONSTANT"


def set_interpolation_constant(obj, frame_list):
    if not (obj.animation_data and obj.animation_data.action):
        return
    fset = set(frame_list)
    for fc in iter_fcurves(obj.animation_data.action):
        for kp in fc.keyframe_points:
            if int(round(kp.co.x)) in fset:
                kp.interpolation = "CONSTANT"


def build_hero(ink_mat):
    """Build true 3D stylized cartoon Hero with articulated limbs, ink outline, and swappable face decals."""
    root = bpy.data.objects.new("HeroRoot", None)
    bpy.context.collection.objects.link(root)

    skin_mat = make_pbr_mat("HeroSkin", "#f6cfa8", roughness=0.92, metallic=0.0, emission_hex="#f6cfa8", emission_strength=0.18, specular=0.04)
    hair_mat = make_pbr_mat("HeroHair", "#2c1d15", roughness=0.85, metallic=0.0, specular=0.08)
    suit_mat = make_pbr_mat("HeroSuit", "#d2d7df", roughness=0.90, metallic=0.0, emission_hex="#d2d7df", emission_strength=0.14, specular=0.05)
    limb_mat = make_pbr_mat("HeroLimb", "#2a2d38", roughness=0.85, metallic=0.0, specular=0.05)
    btn_mat = make_pbr_mat("HeroButton", "#3d4452", roughness=0.6, metallic=0.15, specular=0.1)

    # Torso pivot (for lean & breathing)
    torso_piv = bpy.data.objects.new("HeroTorsoPivot", None)
    torso_piv.parent = root
    torso_piv.location = (0, 0, 0.56)
    bpy.context.collection.objects.link(torso_piv)

    # 3D pill torso
    bpy.ops.mesh.primitive_uv_sphere_add(segments=28, ring_count=18, radius=0.31, location=(0, 0, 0.36))
    torso = bpy.context.active_object
    torso.name = "HeroTorso"
    torso.scale = (0.94, 0.72, 1.38)
    torso.data.materials.append(suit_mat)
    set_smooth(torso)
    add_ink_outline(torso, ink_mat, 0.022)
    torso.parent = torso_piv

    # Two crisp front buttons on jumpsuit
    for bz in (0.48, 0.24):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.030, location=(0, -0.228, bz))
        b = bpy.context.active_object
        b.scale = (1.0, 0.45, 1.0)
        b.data.materials.append(btn_mat)
        set_smooth(b)
        b.parent = torso_piv

    # Head pivot (at top of torso, for tilt, nod & breathing)
    head_piv = bpy.data.objects.new("HeroHeadPivot", None)
    head_piv.parent = torso_piv
    head_piv.location = (0, 0, 0.80)
    bpy.context.collection.objects.link(head_piv)

    # 3D round-bean head
    bpy.ops.mesh.primitive_uv_sphere_add(segments=36, ring_count=24, radius=0.44, location=(0, 0, 0.34))
    head = bpy.context.active_object
    head.name = "HeroHead"
    head.scale = (1.06, 0.90, 0.96)
    head.data.materials.append(skin_mat)
    set_smooth(head)
    add_ink_outline(head, ink_mat, 0.026)
    head.parent = head_piv

    # Clean smooth upper hair cap (sits neatly above forehead with zero overhang/clipping!)
    bpy.ops.mesh.primitive_uv_sphere_add(segments=36, ring_count=24, radius=0.458, location=(0, 0.03, 0.42))
    hair = bpy.context.active_object
    hair.name = "HeroHairCap"
    hair.scale = (1.06, 0.90, 0.84)
    mesh = hair.data
    for v in mesh.vertices:
        # Clean horizontal fringe across forehead (front -y) while covering back of head smoothly
        if v.co.y < 0.02 and v.co.z < 0.05:
            v.co.z = 0.05
            v.co.y = min(v.co.y, -0.02)
        elif v.co.z < -0.18:
            v.co.z = -0.18
    mesh.update()
    hair.data.materials.append(hair_mat)
    set_smooth(hair)
    add_ink_outline(hair, ink_mat, 0.022)
    hair.parent = head_piv

    # 4 spiky crown tufts on top of head
    tufts = [
        (-0.18, 0.02, 0.77, (0.05, -0.34, 0.0), (0.09, 0.08, 0.17)),
        (-0.05, 0.01, 0.80, (0.04, -0.08, 0.0), (0.10, 0.08, 0.19)),
        (0.08, 0.01, 0.79, (0.04, 0.14, 0.0), (0.10, 0.08, 0.18)),
        (0.20, 0.03, 0.75, (0.05, 0.36, 0.0), (0.08, 0.07, 0.15)),
    ]
    for idx, (tx, ty, tz, rot, sc) in enumerate(tufts):
        bpy.ops.mesh.primitive_cone_add(vertices=14, radius1=1.0, radius2=0.06, depth=1.0, location=(tx, ty, tz), rotation=rot)
        cone = bpy.context.active_object
        cone.name = f"HairTuft_{idx}"
        cone.scale = sc
        cone.data.materials.append(hair_mat)
        set_smooth(cone)
        add_ink_outline(cone, ink_mat, 0.018)
        cone.parent = head_piv

    # Curved front face expression decals sitting cleanly outside the 3D head ellipsoid (+0.024 offset)
    face_objs = {}
    expr_files = {
        "grimace": "face_grimace.png",
        "worried": "face_worried.png",
        "worried_sweat": "face_worried_sweat.png",
        "shock": "face_shock.png",
        "lookup": "face_lookup.png",
    }
    for key, fname in expr_files.items():
        bpy.ops.mesh.primitive_grid_add(x_subdivisions=14, y_subdivisions=14, size=1.0, location=(0, 0, 0))
        fp = bpy.context.active_object
        fp.name = f"Face_{key}"
        for v in fp.data.vertices:
            ux = v.co.x * 2.0  # -1..1
            uz = v.co.y * 2.0  # -1..1
            theta = ux * 1.02
            phi = uz * 1.04 - 0.08
            # Head ellipsoid semi-axes: rx=0.466, ry=0.396, rz=0.422 -> offset cleanly +0.026 outward!
            vx = 0.492 * math.sin(theta) * math.cos(phi)
            vy = -0.424 * math.cos(theta) * math.cos(phi)
            vz = 0.34 + 0.448 * math.sin(phi)
            v.co = Vector((vx, vy, vz))
        fp.data.update()
        set_smooth(fp)
        fmat = make_image_mat(f"FaceMat_{key}", fname, emissive=0.32, alpha=True, roughness=0.95)
        if "Specular IOR Level" in fmat.node_tree.nodes.get("Principled BSDF").inputs:
            fmat.node_tree.nodes.get("Principled BSDF").inputs["Specular IOR Level"].default_value = 0.0
        fp.data.materials.append(fmat)
        fp.parent = head_piv
        face_objs[key] = fp

    # Articulated rounded-capsule 3D arms tucked neatly into shoulders!
    def build_arm(name, side: int):
        piv = bpy.data.objects.new(f"{name}Piv", None)
        piv.parent = torso_piv
        piv.location = (side * 0.25, 0.0, 0.64)
        bpy.context.collection.objects.link(piv)
        # Shoulder joint ball
        bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=10, radius=0.048, location=(0, 0, 0))
        sh = bpy.context.active_object
        sh.data.materials.append(suit_mat)
        set_smooth(sh)
        sh.parent = piv
        # Arm shaft gently angled outward along torso curve
        arm = add_cyl(name, (side * 0.06, 0, -0.26), 0.044, 0.54, suit_mat, rot=(0, -side * 0.22, 0), verts=16)
        add_ink_outline(arm, ink_mat, 0.016)
        arm.parent = piv
        # Rounded hand cap
        bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=10, radius=0.045, location=(side * 0.12, 0, -0.52))
        hd = bpy.context.active_object
        hd.data.materials.append(suit_mat)
        set_smooth(hd)
        add_ink_outline(hd, ink_mat, 0.014)
        hd.parent = piv
        return piv

    arm_l_piv = build_arm("ArmL", -1)
    arm_r_piv = build_arm("ArmR", 1)

    # Articulated 3D legs (left & right hip pivots)
    leg_l_piv = bpy.data.objects.new("LegLPiv", None)
    leg_l_piv.parent = root
    leg_l_piv.location = (-0.11, 0, 0.56)
    bpy.context.collection.objects.link(leg_l_piv)
    leg_l = add_cyl("LegL", (0, 0, -0.28), 0.042, 0.56, limb_mat, verts=16)
    add_ink_outline(leg_l, ink_mat, 0.014)
    leg_l.parent = leg_l_piv

    leg_r_piv = bpy.data.objects.new("LegRPiv", None)
    leg_r_piv.parent = root
    leg_r_piv.location = (0.11, 0, 0.56)
    bpy.context.collection.objects.link(leg_r_piv)
    leg_r = add_cyl("LegR", (0, 0, -0.28), 0.042, 0.56, limb_mat, verts=16)
    add_ink_outline(leg_r, ink_mat, 0.014)
    leg_r.parent = leg_r_piv

    return {
        "root": root,
        "torso": torso_piv,
        "head": head_piv,
        "arm_l": arm_l_piv,
        "arm_r": arm_r_piv,
        "leg_l": leg_l_piv,
        "leg_r": leg_r_piv,
        "faces": face_objs,
    }


def set_face(hero, active_expr: str, frame: int):
    for k, obj in hero["faces"].items():
        hidden = k != active_expr
        key_const(obj, "hide_render", frame, hidden)
        key_const(obj, "hide_viewport", frame, hidden)


def build_stages():
    mats = {
        "pod_steel": make_pbr_mat("PodSteel", "#335c84", roughness=0.38, metallic=0.55),
        "pod_dark": make_pbr_mat("PodDark", "#132540", roughness=0.45, metallic=0.52),
        "pod_header": make_pbr_mat("PodHeader", "#0b1c36", roughness=0.55, metallic=0.35),
        "floor_blue": make_pbr_mat("FloorBlue", "#172742", roughness=0.22, metallic=0.35),
        "floor_red": make_pbr_mat("FloorRed", "#1c1222", roughness=0.22, metallic=0.35),
        "wall_red": make_pbr_mat("WallRed", "#241120", roughness=0.62, metallic=0.35),
        "rib_dark": make_pbr_mat("RibDark", "#0a0a12", roughness=0.50, metallic=0.60),
        "door_amber": make_pbr_mat("DoorAmber", "#7d3b1e", roughness=0.48, metallic=0.35, emission_hex="#301206", emission_strength=0.4),
        "cyan_emit": make_emissive_mat("CyanEmit", "#74e4ff", strength=7.5),
        "cyan_soft": make_emissive_mat("CyanSoft", "#48c2f0", strength=4.2),
        "red_emit": make_emissive_mat("RedEmit", "#ff3624", strength=8.0),
        "gold_strip": make_emissive_mat("GoldStrip", "#d4b44a", strength=1.1),
        "pod_sign": make_image_mat("PodSignMat", "pod_sign.png", emissive=0.08, roughness=0.52),
        "timer_0800": make_image_mat("Timer0800", "timer_0800.png", emissive=2.4),
        "timer_0759": make_image_mat("Timer0759", "timer_0759.png", emissive=2.4),
        "timer_0757": make_image_mat("Timer0757", "timer_0757.png", emissive=2.8),
        "sys_cyan": make_image_mat("SysCyan", "sys_cyan.png", emissive=2.0),
        "sys_red": make_image_mat("SysRed", "sys_red.png", emissive=2.2),
    }

    # --- STAGE 1 (X=0): CRYO POD CHAMBER CU (#01) ---
    x = STAGES["s01"]
    add_box("S01_BackWall", (x, 1.45, 1.5), (4.4, 0.3, 4.8), mats["pod_steel"])
    add_box("S01_LeftCol", (x - 1.15, 0.85, 1.5), (0.54, 1.2, 4.8), mats["pod_dark"], bevel=0.05)
    add_box("S01_RightCol", (x + 1.15, 0.85, 1.5), (0.54, 1.2, 4.8), mats["pod_dark"], bevel=0.05)
    add_box("S01_CyanSlit", (x, 1.24, 1.80), (0.16, 0.04, 2.55), mats["cyan_emit"])
    add_light("S01_Key", "AREA", (x + 0.45, -2.5, 2.5), 145, "#e0f0ff", size=2.4, rot=(math.radians(70), 0, math.radians(10)))
    add_light("S01_CyanRim", "AREA", (x, 0.95, 1.85), 220, "#4ed4ff", size=1.6, rot=(math.radians(-90), 0, 0))
    add_light("S01_Fill", "AREA", (x - 1.3, -1.8, 1.4), 65, "#74b4e8", size=2.4, rot=(math.radians(82), 0, math.radians(-35)))

    # --- STAGE 2 (X=40): ENDLESS CRYO HALL (#02) ---
    x = STAGES["s02"]
    add_plane("S02_Floor", (x, 12.0, 0.0), (6.4, 30.0), mats["floor_blue"], rot=(0, 0, 0))
    add_plane("S02_Ceil", (x, 12.0, 4.5), (6.4, 30.0), mats["pod_header"], rot=(math.pi, 0, 0))
    add_box("S02_EndWall", (x, 26.5, 2.25), (6.6, 0.4, 4.8), mats["pod_header"])
    add_plane("S02_StripL", (x - 0.78, 12.0, 0.008), (0.06, 26.0), mats["gold_strip"], rot=(0, 0, 0))
    add_plane("S02_StripR", (x + 0.78, 12.0, 0.008), (0.06, 26.0), mats["gold_strip"], rot=(0, 0, 0))
    for i in range(11):
        py = 1.2 + i * 2.25
        for side in (-1, 1):
            add_cyl(f"S02_Pod_{i}_{side}", (x + side * 2.15, py, 1.6), 0.78, 3.2, mats["pod_steel"], verts=24)
            add_box(f"S02_PodBase_{i}_{side}", (x + side * 1.95, py, 0.2), (1.3, 1.65, 0.4), mats["rib_dark"], bevel=0.03)
            add_box(f"S02_Slit_{i}_{side}", (x + side * 1.35, py, 1.65), (0.06, 0.16, 1.95), mats["cyan_emit"])
        add_box(f"S02_Rib_{i}", (x, py, 4.25), (6.2, 0.24, 0.34), mats["rib_dark"])
    add_light("S02_Top1", "AREA", (x, 2.5, 3.8), 180, "#6eb0f0", size=4.0, rot=(0, 0, 0))
    add_light("S02_Top2", "AREA", (x, 11.0, 3.8), 220, "#4c96e6", size=4.5, rot=(0, 0, 0))
    add_light("S02_HeroRim", "POINT", (x - 0.5, 1.8, 2.2), 40, "#98d4ff", size=0.6)

    # --- STAGE 3 (X=80): POD 118 "NICHT WECKEN" MACRO (#03) ---
    x = STAGES["s03"]
    add_box("S03_Upper", (x, 0.18, 2.85), (4.4, 0.3, 2.3), mats["pod_header"])
    add_box("S03_Door", (x, 0.05, 0.88), (2.25, 0.24, 2.3), mats["pod_steel"], bevel=0.03)
    add_box("S03_ColL", (x - 1.42, -0.02, 1.55), (0.68, 0.34, 4.4), mats["pod_dark"], bevel=0.03)
    add_box("S03_ColR", (x + 1.42, -0.02, 1.55), (0.68, 0.34, 4.4), mats["pod_dark"], bevel=0.03)
    add_box("S03_Lintel", (x, -0.06, 2.22), (3.6, 0.24, 0.14), mats["rib_dark"], bevel=0.02)
    add_plane("S03_Sign", (x, -0.10, 1.84), (1.46, 0.55), mats["pod_sign"], rot=(math.pi / 2, 0, 0))
    add_box("S03_Slit", (x, -0.09, 0.78), (0.10, 0.03, 0.98), mats["cyan_emit"])
    add_light("S03_Key", "AREA", (x + 0.3, -2.8, 2.6), 145, "#cfe4ff", size=2.4, rot=(math.radians(70), 0, math.radians(6)))
    add_light("S03_SlitGlow", "POINT", (x, -0.45, 0.85), 35, "#5cd4ff", size=0.45)

    # --- STAGE 4 (X=120): RED ALARM CORRIDOR HERO CU (#04 & #08) ---
    x = STAGES["s04"]
    add_box("S04_Back", (x, 3.2, 1.6), (5.8, 0.3, 4.8), mats["wall_red"])
    add_box("S04_PilL", (x - 1.35, 1.6, 1.6), (0.78, 1.1, 4.6), mats["pod_dark"], bevel=0.04)
    add_box("S04_PilR", (x + 1.35, 1.6, 1.6), (0.78, 1.1, 4.6), mats["pod_dark"], bevel=0.04)
    add_box("S04_RedL", (x - 0.94, 1.35, 1.9), (0.08, 0.06, 1.9), mats["red_emit"])
    add_box("S04_RedR", (x + 0.94, 1.35, 1.9), (0.08, 0.06, 1.9), mats["red_emit"])
    add_light("S04_Key", "AREA", (x + 0.4, -2.4, 2.4), 145, "#ffead6", size=2.0, rot=(math.radians(72), 0, math.radians(8)))
    add_light("S04_RedRimL", "POINT", (x - 1.3, 0.8, 2.0), 110, "#ff2a1f", size=0.6)
    add_light("S04_RedRimR", "POINT", (x + 1.3, 0.9, 1.9), 75, "#ff3428", size=0.6)

    # --- STAGE 5 (X=160): RED LED COUNTDOWN DOORWAY (#05a) ---
    x = STAGES["s05a"]
    add_box("S05a_Wall", (x, 0.20, 2.0), (5.6, 0.3, 5.4), mats["wall_red"])
    add_box("S05a_Frame", (x, 0.02, 0.85), (1.96, 0.18, 2.02), mats["door_amber"], bevel=0.03)
    add_box("S05a_DoorIn", (x, -0.05, 0.82), (1.66, 0.06, 1.80), mats["rib_dark"])
    add_box("S05a_Bezel", (x, 0.01, 2.42), (2.22, 0.16, 0.90), mats["rib_dark"], bevel=0.02)
    t_0800 = add_plane("S05a_T0800", (x, -0.09, 2.42), (2.06, 0.77), mats["timer_0800"], rot=(math.pi / 2, 0, 0))
    t_0759 = add_plane("S05a_T0759", (x, -0.09, 2.42), (2.06, 0.77), mats["timer_0759"], rot=(math.pi / 2, 0, 0))
    add_light("S05a_RedWash", "AREA", (x, -0.9, 2.5), 70, "#ff3824", size=2.2, rot=(math.radians(75), 0, 0))
    add_light("S05a_DoorFill", "AREA", (x, -2.6, 1.3), 26, "#b86238", size=2.4, rot=(math.radians(85), 0, 0))

    # --- STAGE 6 (X=200): LONG RED CORRIDOR SPRINT (#05b) ---
    x = STAGES["s05b"]
    add_plane("S05b_Floor", (x, 7.0, 0.0), (3.8, 20.0), mats["floor_red"], rot=(0, 0, 0))
    add_plane("S05b_Ceil", (x, 7.0, 3.9), (3.8, 20.0), mats["rib_dark"], rot=(math.pi, 0, 0))
    add_plane("S05b_WallL", (x - 1.7, 7.0, 1.95), (20.0, 4.0), mats["wall_red"], rot=(math.pi / 2, 0, math.pi / 2))
    add_plane("S05b_WallR", (x + 1.7, 7.0, 1.95), (20.0, 4.0), mats["wall_red"], rot=(math.pi / 2, 0, -math.pi / 2))
    add_box("S05b_End", (x, 16.5, 2.0), (4.0, 0.3, 4.2), mats["rib_dark"])
    add_plane("S05b_StripL", (x - 0.96, 7.0, 0.008), (0.06, 18.0), mats["gold_strip"], rot=(0, 0, 0))
    add_plane("S05b_StripR", (x + 0.96, 7.0, 0.008), (0.06, 18.0), mats["gold_strip"], rot=(0, 0, 0))
    for i in range(8):
        ry = 0.5 + i * 2.1
        add_box(f"S05b_RibL_{i}", (x - 1.56, ry, 1.95), (0.24, 0.24, 3.9), mats["rib_dark"], bevel=0.02)
        add_box(f"S05b_RibR_{i}", (x + 1.56, ry, 1.95), (0.24, 0.24, 3.9), mats["rib_dark"], bevel=0.02)
        add_box(f"S05b_RibT_{i}", (x, ry, 3.74), (3.4, 0.24, 0.26), mats["rib_dark"], bevel=0.02)
        if i in (1, 3, 5):
            bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=10, radius=0.14, location=(x + 1.44, ry - 0.15, 2.55))
            b = bpy.context.active_object
            b.data.materials.append(mats["red_emit"])
            set_smooth(b)
            add_light(f"S05b_RedPt_{i}", "POINT", (x + 1.2, ry - 0.15, 2.5), 95, "#ff2a1f", size=0.4)
    add_plane("S05b_Timer", (x, 6.2, 2.95), (1.12, 0.42), mats["timer_0757"], rot=(math.pi / 2, 0, 0))
    add_light("S05b_Key", "AREA", (x, -2.5, 2.8), 110, "#ffd8c4", size=2.4, rot=(math.radians(72), 0, 0))

    # --- STAGE 7 (X=240): ANGLED WALL SCREENS (#06 cyan -> #07 red) ---
    x = STAGES["s06"]
    add_box("S06_Back", (x, 0.22, 1.55), (4.2, 0.28, 4.6), mats["rib_dark"], rot=(0, 0, -0.10))
    add_box("S06_Bezel", (x, 0.04, 1.55), (1.72, 0.14, 2.12), mats["pod_dark"], rot=(0, 0, -0.10), bevel=0.03)
    sc_cyan = add_plane("S06_Cyan", (x, -0.05, 1.55), (1.58, 1.98), mats["sys_cyan"], rot=(math.pi / 2, 0, -0.10))
    sc_red = add_plane("S06_Red", (x, -0.05, 1.55), (1.58, 1.98), mats["sys_red"], rot=(math.pi / 2, 0, -0.10))

    return {"t_0800": t_0800, "t_0759": t_0759, "sc_cyan": sc_cyan, "sc_red": sc_red}


def aim_camera(cam, pos, target, lens=42.0, dof_dist=None, fstop=2.8):
    cam.location = Vector(pos)
    direction = Vector(target) - Vector(pos)
    cam.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    cam.data.lens = lens
    if dof_dist is not None:
        cam.data.dof.use_dof = True
        cam.data.dof.focus_distance = dof_dist
        cam.data.dof.aperture_fstop = fstop
    else:
        cam.data.dof.use_dof = False


def key_cam(cam, frame, pos, target, lens=42.0, dof_dist=None, fstop=2.8, const=False):
    aim_camera(cam, pos, target, lens, dof_dist, fstop)
    cam.keyframe_insert("location", frame=frame)
    cam.keyframe_insert("rotation_euler", frame=frame)
    cam.data.keyframe_insert("lens", frame=frame)
    cam.data.dof.keyframe_insert("use_dof", frame=frame)
    if dof_dist is not None:
        cam.data.dof.keyframe_insert("focus_distance", frame=frame)
        cam.data.dof.keyframe_insert("aperture_fstop", frame=frame)
    if const:
        set_interpolation_constant(cam, [frame])
        set_interpolation_constant(cam.data, [frame])


def animate_all(cam, hero, props):
    hr = hero["root"]
    ht = hero["torso"]
    hh = hero["head"]
    al, ar = hero["arm_l"], hero["arm_r"]
    ll, lr = hero["leg_l"], hero["leg_r"]

    # Helper to snap Hero transform on cut boundaries
    def hero_pose(frame, loc, rot_z=0.0, scale=1.0, head_tilt=0.0, head_pitch=0.0, body_lean=0.0, arm_swing=0.0, leg_swing=0.0, const=False):
        hr.location = loc
        hr.rotation_euler = (0, 0, rot_z)
        hr.scale = (scale, scale, scale)
        ht.rotation_euler = (body_lean, 0, 0)
        hh.rotation_euler = (head_pitch, head_tilt, 0)
        al.rotation_euler = (arm_swing, 0, 0)
        ar.rotation_euler = (-arm_swing, 0, 0)
        ll.rotation_euler = (-leg_swing, 0, 0)
        lr.rotation_euler = (leg_swing, 0, 0)
        for o in (hr, ht, hh, al, ar, ll, lr):
            o.keyframe_insert("location", frame=frame)
            o.keyframe_insert("rotation_euler", frame=frame)
            o.keyframe_insert("scale", frame=frame)
            if const:
                set_interpolation_constant(o, [frame])

    # Toggle timer & warning screen swaps cleanly
    key_const(props["t_0800"], "hide_render", 0, False)
    key_const(props["t_0759"], "hide_render", 0, True)
    key_const(props["t_0800"], "hide_render", 312, True)
    key_const(props["t_0759"], "hide_render", 312, False)

    key_const(props["sc_cyan"], "hide_render", 0, False)
    key_const(props["sc_red"], "hide_render", 0, True)
    key_const(props["sc_cyan"], "hide_render", F["s07"], True)
    key_const(props["sc_red"], "hide_render", F["s07"], False)

    # === SHOT #01 (0..95): Cryo pod wake-up CU ===
    x = STAGES["s01"]
    key_cam(cam, 0, (x, -2.55, 1.48), (x, 0, 1.44), lens=50.0, dof_dist=2.55, fstop=2.4)
    key_cam(cam, 95, (x, -2.35, 1.48), (x, 0, 1.44), lens=50.0, dof_dist=2.35, fstop=2.4, const=True)
    set_face(hero, "grimace", 0)
    set_face(hero, "worried", 28)
    set_face(hero, "worried_sweat", 42)
    hero_pose(0, (x, 0, 0), rot_z=0.0, head_tilt=-0.06, head_pitch=-0.04)
    hero_pose(28, (x, 0, 0), rot_z=0.0, head_tilt=-0.02, head_pitch=0.0)
    hero_pose(95, (x, 0, 0), rot_z=0.0, head_tilt=0.04, head_pitch=0.02, const=True)

    # === SHOT #02 (96..156): Endless cryo hall + Hero back view lower-left ===
    x = STAGES["s02"]
    key_cam(cam, 96, (x - 0.14, -2.75, 2.25), (x + 0.12, 6.0, 1.05), lens=34.0, dof_dist=4.2, fstop=5.6)
    key_cam(cam, 156, (x - 0.05, -2.40, 2.22), (x + 0.12, 6.0, 1.05), lens=34.0, dof_dist=3.8, fstop=5.6, const=True)
    hero_pose(96, (x - 0.58, 0.55, 0), rot_z=math.pi, scale=0.84, head_tilt=-0.04)
    hero_pose(156, (x - 0.58, 0.55, 0), rot_z=math.pi, scale=0.84, head_tilt=0.05, const=True)

    # === SHOT #03 (157..225): Pod 118 "NICHT WECKEN" macro ===
    x = STAGES["s03"]
    key_cam(cam, 157, (x, -3.55, 1.50), (x, 0, 1.46), lens=48.0, dof_dist=3.55, fstop=8.0)
    key_cam(cam, 225, (x, -3.42, 1.50), (x, 0, 1.46), lens=48.0, dof_dist=3.42, fstop=8.0, const=True)
    hero_pose(157, (x, 10.0, -10.0), const=True)  # off-stage

    # === SHOT #04 (226..273): True 3D profile -> snap to front shock (red alarm!) ===
    x = STAGES["s04"]
    key_cam(cam, 226, (x, -2.55, 1.48), (x, 0, 1.44), lens=50.0, dof_dist=2.55, fstop=2.4)
    key_cam(cam, 273, (x, -2.36, 1.48), (x, 0, 1.44), lens=50.0, dof_dist=2.36, fstop=2.4, const=True)
    set_face(hero, "worried", 226)
    set_face(hero, "shock", 242)
    hero_pose(226, (x, 0, 0), rot_z=math.radians(74), head_tilt=-0.03)
    hero_pose(238, (x, 0, 0), rot_z=math.radians(72), head_tilt=-0.02)
    hero_pose(244, (x, 0, 0), rot_z=0.0, head_tilt=0.04, body_lean=-0.06)
    hero_pose(273, (x, 0, 0), rot_z=0.0, head_tilt=-0.02, body_lean=0.0, const=True)

    # === SHOT #05a (274..365): Red LED doorway countdown 08:00 -> 07:59 ===
    x = STAGES["s05a"]
    key_cam(cam, 274, (x, -4.35, 1.66), (x, 0, 1.62), lens=45.0, dof_dist=4.35, fstop=8.0)
    key_cam(cam, 365, (x, -3.98, 1.66), (x, 0, 1.62), lens=45.0, dof_dist=3.98, fstop=8.0, const=True)
    hero_pose(274, (x, 10.0, -10.0), const=True)

    # === SHOT #05b (366..414): True 3D corridor sprint toward camera! ===
    x = STAGES["s05b"]
    key_cam(cam, 366, (x + 0.05, -2.25, 1.54), (x, 5.5, 1.38), lens=38.0, dof_dist=3.8, fstop=4.0)
    key_cam(cam, 414, (x + 0.05, -1.85, 1.54), (x, 5.5, 1.38), lens=38.0, dof_dist=3.2, fstop=4.0, const=True)
    set_face(hero, "worried_sweat", 366)
    steps = 12
    for i in range(steps + 1):
        u = i / steps
        fr = int(round(366 + u * (414 - 366)))
        ry = 4.6 - u * 3.65
        phase = u * math.pi * 6.0
        bob = abs(math.sin(phase)) * 0.08
        swing = math.sin(phase) * 0.65
        hero_pose(
            fr,
            (x, ry, bob),
            rot_z=0.0,
            scale=0.88,
            head_tilt=math.sin(phase) * 0.05,
            body_lean=0.10,
            arm_swing=swing * 0.9,
            leg_swing=swing,
            const=(i == steps),
        )

    # === SHOT #06 & #07 (415..469): Angled cyan & red BUNKERSYSTEM screens ===
    x = STAGES["s06"]
    key_cam(cam, 415, (x - 0.16, -3.35, 1.50), (x, 0, 1.54), lens=48.0, dof_dist=None)
    key_cam(cam, 451, (x - 0.05, -3.18, 1.50), (x, 0, 1.54), lens=48.0, dof_dist=None, const=True)
    key_cam(cam, 452, (x - 0.10, -3.12, 1.50), (x, 0, 1.54), lens=48.0, dof_dist=None)
    key_cam(cam, 469, (x - 0.02, -2.98, 1.50), (x, 0, 1.54), lens=48.0, dof_dist=None, const=True)
    hero_pose(415, (x, 10.0, -10.0), const=True)

    # === SHOT #08 (470..515): Hero CU looking up worried at PA warning ===
    x = STAGES["s04"]
    key_cam(cam, 470, (x, -2.52, 1.48), (x, 0, 1.44), lens=50.0, dof_dist=2.52, fstop=2.4)
    key_cam(cam, 515, (x, -2.38, 1.48), (x, 0, 1.44), lens=50.0, dof_dist=2.38, fstop=2.4)
    set_face(hero, "lookup", 470)
    hero_pose(470, (x, 0, 0), rot_z=0.0, head_tilt=0.0, head_pitch=0.03)
    hero_pose(515, (x, 0, 0), rot_z=0.0, head_tilt=-0.05, head_pitch=0.08)


def configure_render(sc):
    sc.render.engine = "BLENDER_EEVEE"
    sc.render.resolution_x = 1080
    sc.render.resolution_y = 1920
    sc.render.resolution_percentage = 100
    sc.render.fps = 30
    sc.frame_start = 0
    sc.frame_end = F["end"]

    # Crisp fast EEVEE settings for Apple Metal GPU
    sc.eevee.taa_render_samples = 16
    sc.eevee.shadow_resolution_scale = 1.0

    # Deep dark bunker world background
    world = bpy.data.worlds.new("BunkerWorld")
    sc.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    if bg:
        bg.inputs["Color"].default_value = srgb_to_linear("#070d1c")
        bg.inputs["Strength"].default_value = 0.25

    # Standard filmic/AgX look with crisp contrast
    sc.view_settings.view_transform = "AgX"
    try:
        sc.view_settings.look = "AgX - Medium High Contrast"
    except Exception:
        pass
    sc.view_settings.exposure = 0.25

    # Compositor Bloom (silky smooth glow, zero horizontal streaks!)
    if hasattr(sc, "compositing_node_group"):
        nt = bpy.data.node_groups.new("Ep04Comp", "CompositorNodeTree")
        sc.compositing_node_group = nt
        nt.interface.new_socket(name="Image", in_out="OUTPUT", socket_type="NodeSocketColor")
        rl = nt.nodes.new("CompositorNodeRLayers")
        gl = nt.nodes.new("CompositorNodeGlare")
        out = nt.nodes.new("NodeGroupOutput")
        gl.inputs["Type"].default_value = "Bloom"
        if "Threshold" in gl.inputs:
            gl.inputs["Threshold"].default_value = 1.35
        if "Strength" in gl.inputs:
            gl.inputs["Strength"].default_value = 0.45
        if "Size" in gl.inputs:
            gl.inputs["Size"].default_value = 0.65
        nt.links.new(rl.outputs["Image"], gl.inputs["Image"])
        nt.links.new(gl.outputs["Image"], out.inputs["Image"])


def main():
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    ap = argparse.ArgumentParser()
    ap.add_argument("--preview", action="store_true", help="Render 9 key frames to preview_frames/")
    ap.add_argument("--render", action="store_true", help="Render full Act 1 MP4 (frames 0..515)")
    args = ap.parse_args(argv)

    clear_scene()
    sc = bpy.context.scene
    configure_render(sc)

    ink_mat = make_ink_mat()
    hero = build_hero(ink_mat)
    props = build_stages()

    cam_data = bpy.data.cameras.new("MainCam")
    cam_data.clip_start = 0.1
    cam_data.clip_end = 100.0
    cam = bpy.data.objects.new("MainCam", cam_data)
    bpy.context.collection.objects.link(cam)
    sc.camera = cam

    animate_all(cam, hero, props)

    os.makedirs(OUT_DIR, exist_ok=True)
    blend_path = os.path.join(HERE, "ep04_act1.blend")
    bpy.ops.wm.save_as_mainfile(filepath=blend_path)
    print("Saved Blender scene:", blend_path)

    if args.preview:
        os.makedirs(PREVIEW_DIR, exist_ok=True)
        sc.render.image_settings.file_format = "JPEG"
        sc.render.image_settings.quality = 92
        key_frames = [
            (48, "s01_wake"),
            (125, "s02_hall"),
            (190, "s03_pod118"),
            (250, "s04_shock"),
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
        print("Rendered 9 preview frames to:", PREVIEW_DIR)

    if args.render:
        frames_dir = os.path.join(HERE, "frames")
        os.makedirs(frames_dir, exist_ok=True)
        sc.render.image_settings.file_format = "JPEG"
        sc.render.image_settings.quality = 95
        sc.render.filepath = os.path.join(frames_dir, "f_")
        bpy.ops.render.render(animation=True)
        print("Rendered 516 Blender Act 1 frames to:", frames_dir)


if __name__ == "__main__":
    main()
