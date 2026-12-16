"""
VĂN HỌC SỐNG 10 – AI & 3D
Blender 4.x Python (bpy) Script: Sinh 12 nhân vật văn học 3D với hệ xương chuẩn Mixamo / UniRig
Pipeline: Blender (bpy) / Tripo -> UniRig -> glTF-Transform -> Nạp vào CharacterStudio3D (.glb)

Chạy bằng lệnh:
  blender --background --python assets/blender/generate_characters_bpy.py
"""

import os
import math

try:
    import bpy
except ImportError:
    print("Hãy chạy script này bên trong môi trường Blender Python (blender --background --python ...).")
    raise SystemExit(0)

CHARACTERS = [
    {"id": "than-tru-troi", "name": "Thần Trụ Trời", "robe": (0.36, 0.25, 0.16, 1.0), "trim": (0.83, 0.66, 0.28, 1.0), "scale": 1.16},
    {"id": "ngo-tu-van", "name": "Ngô Tử Văn", "robe": (0.12, 0.28, 0.23, 1.0), "trim": (0.78, 0.61, 0.24, 1.0), "scale": 1.0},
    {"id": "diem-vuong", "name": "Diêm Vương", "robe": (0.45, 0.11, 0.13, 1.0), "trim": (0.88, 0.69, 0.25, 1.0), "scale": 1.08},
    {"id": "huan-cao", "name": "Huấn Cao", "robe": (0.18, 0.17, 0.16, 1.0), "trim": (0.86, 0.80, 0.68, 1.0), "scale": 1.04},
    {"id": "vien-quan-nguc", "name": "Viên quản ngục", "robe": (0.24, 0.18, 0.15, 1.0), "trim": (0.76, 0.58, 0.25, 1.0), "scale": 1.0},
    {"id": "thay-tho-lai", "name": "Thầy thơ lại", "robe": (0.31, 0.26, 0.21, 1.0), "trim": (0.72, 0.62, 0.45, 1.0), "scale": 0.96},
    {"id": "hec-to", "name": "Héc-to", "robe": (0.54, 0.16, 0.16, 1.0), "trim": (0.82, 0.64, 0.26, 1.0), "scale": 1.08},
    {"id": "ang-dro-mac", "name": "Ăng-đrô-mác", "robe": (0.86, 0.80, 0.70, 1.0), "trim": (0.79, 0.62, 0.27, 1.0), "scale": 0.95},
    {"id": "dam-san", "name": "Đăm Săn", "robe": (0.14, 0.13, 0.15, 1.0), "trim": (0.76, 0.18, 0.18, 1.0), "scale": 1.08},
    {"id": "nu-than-mat-troi", "name": "Nữ thần Mặt Trời", "robe": (0.85, 0.48, 0.14, 1.0), "trim": (0.98, 0.84, 0.34, 1.0), "scale": 1.02},
    {"id": "xuy-van", "name": "Xúy Vân", "robe": (0.68, 0.22, 0.28, 1.0), "trim": (0.90, 0.72, 0.30, 1.0), "scale": 0.95},
    {"id": "tri-huyen", "name": "Tri huyện", "robe": (0.22, 0.25, 0.36, 1.0), "trim": (0.82, 0.66, 0.28, 1.0), "scale": 1.0},
]

OUT_DIR = os.path.join(os.getcwd(), "assets", "glb")
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_pbr_mat(name, rgba, roughness=0.65, metallic=0.05):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = rgba
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = metallic
    return mat


def create_mixamo_armature(name="Armature"):
    arm_data = bpy.data.armatures.new(name)
    arm_obj = bpy.data.objects.new(name, arm_data)
    bpy.context.collection.objects.link(arm_obj)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode="EDIT")

    bones_spec = [
        ("Hips", None, (0, 0, 0.88), (0, 0, 1.02)),
        ("Spine", "Hips", (0, 0, 1.02), (0, 0, 1.22)),
        ("Spine1", "Spine", (0, 0, 1.22), (0, 0, 1.38)),
        ("Spine2", "Spine1", (0, 0, 1.38), (0, 0, 1.52)),
        ("Neck", "Spine2", (0, 0, 1.52), (0, 0, 1.62)),
        ("Head", "Neck", (0, 0, 1.62), (0, 0, 1.88)),
        ("LeftShoulder", "Spine2", (-0.06, 0, 1.48), (-0.22, 0, 1.48)),
        ("LeftArm", "LeftShoulder", (-0.22, 0, 1.48), (-0.28, 0, 1.20)),
        ("LeftForeArm", "LeftArm", (-0.28, 0, 1.20), (-0.30, 0, 0.92)),
        ("LeftHand", "LeftForeArm", (-0.30, 0, 0.92), (-0.30, 0, 0.80)),
        ("RightShoulder", "Spine2", (0.06, 0, 1.48), (0.22, 0, 1.48)),
        ("RightArm", "RightShoulder", (0.22, 0, 1.48), (0.28, 0, 1.20)),
        ("RightForeArm", "RightArm", (0.28, 0, 1.20), (0.30, 0, 0.92)),
        ("RightHand", "RightForeArm", (0.30, 0, 0.92), (0.30, 0, 0.80)),
        ("LeftUpLeg", "Hips", (-0.13, 0, 0.86), (-0.13, 0, 0.46)),
        ("LeftLeg", "LeftUpLeg", (-0.13, 0, 0.46), (-0.13, 0, 0.08)),
        ("LeftFoot", "LeftLeg", (-0.13, 0, 0.08), (-0.13, -0.14, 0.02)),
        ("RightUpLeg", "Hips", (0.13, 0, 0.86), (0.13, 0, 0.46)),
        ("RightLeg", "RightUpLeg", (0.13, 0, 0.46), (0.13, 0, 0.08)),
        ("RightFoot", "RightLeg", (0.13, 0, 0.08), (0.13, -0.14, 0.02)),
    ]

    eb = arm_data.edit_bones
    created = {}
    for bname, parent_name, head, tail in bones_spec:
        b = eb.new(bname)
        b.head = head
        b.tail = tail
        if parent_name and parent_name in created:
            b.parent = created[parent_name]
        created[bname] = b

    bpy.ops.object.mode_set(mode="OBJECT")
    return arm_obj


def build_and_export(char):
    clear_scene()
    robe_mat = make_pbr_mat("RobeMat", char["robe"], roughness=0.72, metallic=0.05)
    trim_mat = make_pbr_mat("TrimMat", char["trim"], roughness=0.28, metallic=0.78)
    skin_mat = make_pbr_mat("SkinMat", (0.89, 0.72, 0.59, 1.0), roughness=0.55, metallic=0.0)

    armature = create_mixamo_armature(f"Armature_{char['id']}")

    # Sculpted robe skirt & torso
    bpy.ops.mesh.primitive_cone_add(vertices=28, radius1=0.38, radius2=0.22, depth=0.84, location=(0, 0, 0.44))
    skirt = bpy.context.active_object
    skirt.name = "RobeSkirt"
    skirt.data.materials.append(robe_mat)

    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=0.22, depth=0.64, location=(0, 0, 1.18))
    torso = bpy.context.active_object
    torso.name = "Torso"
    torso.data.materials.append(robe_mat)

    bpy.ops.mesh.primitive_torus_add(major_radius=0.23, minor_radius=0.032, location=(0, 0, 0.92))
    belt = bpy.context.active_object
    belt.name = "BeltTrim"
    belt.data.materials.append(trim_mat)

    bpy.ops.mesh.primitive_uv_sphere_add(segments=24, ring_count=16, radius=0.19, location=(0, 0, 1.72))
    head = bpy.context.active_object
    head.name = "HeadMesh"
    head.scale = (0.95, 1.02, 1.08)
    head.data.materials.append(skin_mat)

    # Join meshes and bind automatically to Mixamo armature
    bpy.ops.object.select_all(action="DESELECT")
    for obj in (skirt, torso, belt, head):
        obj.select_set(True)
    bpy.context.view_layer.objects.active = torso
    bpy.ops.object.join()
    body = bpy.context.active_object
    body.name = f"Mesh_{char['id']}"
    bpy.ops.object.shade_smooth()

    body.select_set(True)
    armature.select_set(True)
    bpy.context.view_layer.objects.active = armature
    bpy.ops.object.parent_set(type="ARMATURE_AUTO")

    armature.scale = (char["scale"], char["scale"], char["scale"])

    out_path = os.path.join(OUT_DIR, f"{char['id']}.glb")
    bpy.ops.export_scene.gltf(filepath=out_path, export_format="GLB", export_yup=True)
    print(f"Exported Mixamo-rigged GLB: {out_path}")


if __name__ == "__main__":
    for c in CHARACTERS:
        build_and_export(c)
    print("Hoàn tất sinh 12 nhân vật 3D chuẩn Mixamo (.glb)!")
