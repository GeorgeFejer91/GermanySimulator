"""Blender 4.5, run from the project root. See docs/engineering/REGIONAL-STREETS.md."""
import hashlib
import json
from pathlib import Path
import subprocess
import sys
import bpy

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets/models/regional"
RAW = ROOT / "output/regional"
sys.path.insert(0, str(ROOT / "tools"))
bpy.ops.wm.read_factory_settings(use_empty=True)
from city_mesh import Mesh, MATS
from regional_housing import models as housing
from regional_north_east import models as northeast
from regional_south_west import models as southwest


def paint(source):
    for name in source.names:
        if name in MATS:
            continue
        assert name.startswith("#") and len(name) == 7, name
        mat = MATS[name] = bpy.data.materials.new(name)
        rgb = [v / 255 for v in bytes.fromhex(name[1:])]
        mat.diffuse_color = [v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in rgb] + [1]
    return source.finish()


def export(obj, slug):
    # Keep editable materials in Blender. Bake to a single draw for the browser.
    temp = obj.copy()
    mesh = temp.data = obj.data.copy()
    bpy.context.scene.collection.objects.link(temp)
    colors = mesh.color_attributes.new(name="Color", type="BYTE_COLOR", domain="CORNER")
    for face in mesh.polygons:
        color = mesh.materials[face.material_index].diffuse_color
        for index in face.loop_indices:
            colors.data[index].color = color
    mesh.materials.clear()
    mesh.materials.append(stone)
    bpy.ops.object.select_all(action="DESELECT")
    temp.select_set(True)
    bpy.context.view_layer.objects.active = temp
    bpy.ops.export_scene.gltf(
        filepath=str(RAW / (slug + ".glb")), export_format="GLB", use_selection=True,
        export_yup=True, export_apply=True, export_texcoords=False, export_normals=True,
        export_vertex_color="ACTIVE", export_materials="EXPORT", export_cameras=False, export_lights=False)
    bpy.data.objects.remove(temp, do_unlink=True)
    bpy.data.meshes.remove(mesh)


OUT.mkdir(parents=True, exist_ok=True)
RAW.mkdir(parents=True, exist_ok=True)
stone = bpy.data.materials.new("Mineral")
stone.diffuse_color = (1, 1, 1, 1)
stone.roughness = .88
catalogue = {}
for group in [northeast, southwest, housing]:
    for slug, state, title, source in group(Mesh):
        assert slug not in catalogue
        source.name = slug
        obj = paint(source)
        export(obj, slug)
        w, d, h = obj.dimensions
        index = len(catalogue)
        obj.location = (32 * (index % 5), -32 * (index // 5), 0)
        obj["reference"] = title
        obj["state"] = state
        catalogue[slug] = dict(state=state, name=title,
                               dimensions=[round(v, 4) for v in (w, h, d)],
                               triangles=sum(len(p.vertices) - 2 for p in obj.data.polygons))

subprocess.run(["node", "tools/pack-regional.cjs", *catalogue], cwd=ROOT, check=True)
for slug, model in catalogue.items():
    data = (OUT / (slug + ".glb")).read_bytes()
    model.update(bytes=len(data), sha256=hashlib.sha256(data).hexdigest())
(OUT / "manifest.json").write_text(json.dumps(catalogue, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
bpy.context.preferences.filepaths.save_version = 0
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type == "VIEW_3D":
            view = area.spaces.active
            view.shading.color_type = "MATERIAL"
            view.region_3d.view_distance = 145
            view.region_3d.view_location = (64, -48, 6)
bpy.ops.wm.save_as_mainfile(filepath=str(OUT / "regional.blend"), compress=True)
