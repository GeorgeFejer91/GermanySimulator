"""Build the editable Denkmal busts and their game GLBs in Blender 4.5.

Run: blender -b --python tools/sculpt-denkmal-busts.py
Add -- --preview to render the inspection views under output/.
"""
import json
import math
from pathlib import Path
import sys

import bmesh
import bpy
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
from mathutils.geometry import tessellate_polygon

ROOT = Path(__file__).resolve().parents[1]
DEST = ROOT / "assets/models/denkmal"
KIESINGER = ROOT / "assets/models/kiesinger"
OUTPUT = ROOT / "output/denkmal-busts"
FALLBACKS = ROOT / "assets/memorial-portraits"
RENDERED_FALLBACKS = {"reinert", "filbinger", "carstens"}
COLOR = "Portrait tone"
CHIN = .94
HEIGHT = 6.0
TRIANGLE_BUDGET = 10_400
PEOPLE = {
    "kiesinger": "Kurt Georg Kiesinger",
    "goppel": "Alfons Goppel",
    "roeder": "Franz-Josef Röder",
    "lemke": "Helmut Lemke",
    "bartram": "Walter Bartram",
    "reinert": "Hans Egon Reinert",
    "filbinger": "Hans Filbinger",
    "carstens": "Karl Carstens",
}
# Hairline recession, side part, crown volume, hair tone and shoulder breadth.
SCULPT = {
    "goppel": (.025, -.115, .034, .34, .82),
    "roeder": (.066, .118, .046, .54, .77),
    "lemke": (.105, -.145, .038, .47, .71),
    "bartram": (.078, .094, .066, .59, .77),
    "reinert": (.031, .128, .087, .29, .75),
    "filbinger": (.094, -.121, .034, .33, .71),
    "carstens": (.128, .148, .048, .53, .70),
}
OVAL = [132, 93, 234, 127, 162, 21, 54, 103, 67, 109, 10, 338, 297, 332,
        284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377,
        152, 148, 176, 149, 150, 136, 172, 58]
EYES = [
    {33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246},
    {263, 249, 390, 373, 374, 380, 381, 382, 362, 398, 384, 385, 386, 387, 388, 466},
]
FOREHEAD = [21, 54, 103, 67, 109, 10, 338, 297, 332, 284, 251]
fits = json.loads((DEST / "portrait-fits.json").read_text(encoding="utf-8"))["portraits"]
face_triangles = json.loads((KIESINGER / "portrait-landmarks.json").read_text(encoding="utf-8"))["faces"]
ears = json.loads((KIESINGER / "ear-anatomy.json").read_text(encoding="utf-8"))


def collection(name):
    group = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(group)
    return group


def select(objects):
    bpy.ops.object.select_all(action="DESELECT")
    for obj in objects:
        obj.select_set(True)
    bpy.context.view_layer.objects.active = objects[0]


def tones(mesh, values):
    old = mesh.color_attributes.get(COLOR)
    if old:
        mesh.color_attributes.remove(old)
    attribute = mesh.color_attributes.new(name=COLOR, type="FLOAT_COLOR", domain="POINT")
    for cell, value in zip(attribute.data, values, strict=True):
        cell.color = (value, value * .94, value * .86, 1)
    mesh.color_attributes.active_color = attribute


def recalculate(mesh):
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()
    for polygon in mesh.polygons:
        polygon.use_smooth = True


def mesh_object(group, name, verts, faces, shades, subdiv=0):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    recalculate(mesh)
    tones(mesh, shades if not isinstance(shades, float) else [shades] * len(verts))
    mesh.materials.append(stone)
    obj = bpy.data.objects.new(name, mesh)
    group.objects.link(obj)
    if subdiv:
        select([obj])
        modifier = obj.modifiers.new("Smooth sculpture surfaces", "SUBSURF")
        modifier.levels = subdiv
        bpy.ops.object.modifier_apply(modifier=modifier.name)
    return obj


def bridge_rings(faces, previous, ring):
    for index in range(len(ring)):
        next_index = (index + 1) % len(ring)
        faces.append((previous[index], previous[next_index], ring[next_index], ring[index]))


def build_head(group, name, fit):
    points = [Vector((x, y, z + CHIN)) for x, y, z in fit["vertices"]]
    verts = list(points)
    faces = [f for f in face_triangles if not any(set(f) <= eye for eye in EYES)]
    colors = list(fit["tone"])
    previous = OVAL
    for x_scale, y_base, y_scale, z_scale, scalp in [
        (1.04, .060, .55, 1.0, .14),
        (.92, .260, 0, .92, .09),
        (.56, .345, 0, .65, .04),
        (.07, .370, 0, .10, 0),
    ]:
        ring = list(range(len(verts), len(verts) + len(OVAL)))
        for index in OVAL:
            x, y, z = points[index]
            rise = max(0, (z - CHIN - .37) / .31)
            verts.append((x * x_scale, y_base + y * y_scale, CHIN + .40 + (z - CHIN - .38) * z_scale + scalp * rise))
            colors.append(.62)
        bridge_rings(faces, previous, ring)
        previous = ring
    faces.append(tuple(reversed(previous)))
    head = mesh_object(group, name + " · fitted face and modeled skull", verts, faces, colors, subdiv=2)
    add_eyes(group, head)
    return points, head


def boundary_loops(mesh):
    bm = bmesh.new()
    bm.from_mesh(mesh)
    edges = {edge for edge in bm.edges if edge.is_boundary}
    rings = []
    while edges:
        edge = edges.pop()
        start, end = edge.verts
        ring = [start.co.copy()]
        while end != start:
            ring.append(end.co.copy())
            next_edge = next((edge for edge in end.link_edges if edge in edges), None)
            if next_edge is None:
                break
            edges.remove(next_edge)
            end = next_edge.other_vert(end)
        rings.append(ring)
    bm.free()
    return rings


def add_eyes(group, head):
    for outline in boundary_loops(head.data):
        center = sum(outline, Vector()) / len(outline)
        if not (CHIN + .36 < center.z < CHIN + .53 and .05 < abs(center.x) < .24):
            continue
        verts, faces, colors = [tuple(center + Vector((0, -.009, 0)))], [], [.14]
        previous = None
        for j in range(1, 13):
            r = j / 12
            ring = list(range(len(verts), len(verts) + len(outline)))
            for point in outline:
                x = center.x + r * (point.x - center.x)
                z = center.z + r * (point.z - center.z)
                y = center.y + r * r * (point.y - center.y) - .009 * (1 - r * r)
                d = math.hypot(x - center.x, z - center.z - .003)
                tone = .68 - .36 * math.exp(-(d / .027) ** 6) - .17 * math.exp(-(d / .010) ** 4)
                verts.append((x, y, z))
                colors.append(tone)
            if previous:
                bridge_rings(faces, previous, ring)
            else:
                faces.extend((0, ring[i], ring[(i + 1) % len(ring)]) for i in range(len(ring)))
            previous = ring
        eye = mesh_object(group, "Engraved iris and eyelid insert", verts, faces, colors)
        if next(iter(eye.data.polygons)).normal.y > 0:
            bm = bmesh.new()
            bm.from_mesh(eye.data)
            bmesh.ops.reverse_faces(bm, faces=list(bm.faces))
            bm.to_mesh(eye.data)
            bm.free()


def add_ears(group, head, points):
    tree = BVHTree.FromObject(head, bpy.context.evaluated_depsgraph_get())
    for side, index in [(-1, 234), (1, 454)]:
        anchor = points[index]
        outward = abs(anchor.x) - .006
        verts = []
        for x, y, z in ears["vertices"]:
            height = CHIN + .355 + (y - 7.115) * .46
            depth = .040 - (z - .46) * .46 + (height - CHIN - .355) * .10
            width = outward + (x - .69) * .41
            verts.append((side * width, depth, height))
        faces = ears["faces"] if side > 0 else [tuple(reversed(f)) for f in ears["faces"]]
        ear = mesh_object(group, "Left ear" if side < 0 else "Right ear", verts, faces, .67)
        edge_rings = boundary_loops(ear.data)
        attachment = {tuple(p) for p in max(edge_rings, key=len)}
        bm = bmesh.new()
        bm.from_mesh(ear.data)
        ring = {vertex for vertex in bm.verts if tuple(vertex.co) in attachment}
        seated = set()
        for weight in (1, .19):
            for vertex in ring:
                surface, _, _, _ = tree.ray_cast(Vector((side, vertex.co.y, vertex.co.z)), Vector((-side, 0, 0)))
                if surface:
                    vertex.co.x += weight * (surface.x - .01 * side - vertex.co.x)
            seated.update(ring)
            ring = {edge.other_vert(vertex) for vertex in ring for edge in vertex.link_edges} - seated
        bmesh.ops.holes_fill(bm, edges=[edge for edge in bm.edges if edge.is_boundary], sides=0)
        bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
        bm.to_mesh(ear.data)
        bm.free()
        select([ear])
        modifier = ear.modifiers.new("Smooth cartilage", "SUBSURF")
        modifier.levels = 2
        bpy.ops.object.modifier_apply(modifier=modifier.name)


def add_hair(group, head, points, recession, part, crown, tone):
    tree = BVHTree.FromObject(head, bpy.context.evaluated_depsgraph_get())
    center = Vector((0, .025, CHIN + .43))
    side = max(abs(points[234].x), abs(points[454].x)) * 1.06
    boundary = [(-math.pi, Vector((-side, .025, CHIN + .42)))]
    for index in FOREHEAD:
        point = points[index].copy()
        temple = abs(point.x) / side
        part_side = max(0, min(1, .5 + (point.x - part) * math.copysign(3, part)))
        point.z += recession * (.62 + .52 * temple) + .042 * temple * part_side
        boundary.append((math.atan2((point.y - .025) / .33, point.x / side), point))
    boundary.extend([(0, Vector((side, .025, CHIN + .42))),
                     (math.pi / 4, Vector((side * .78, .255, CHIN + .36))),
                     (math.pi / 2, Vector((0, .36, CHIN + .25))),
                     (math.pi * .75, Vector((-side * .78, .255, CHIN + .36))),
                     (math.pi, boundary[0][1])])
    boundary.sort(key=lambda pair: pair[0])

    def hairline(angle):
        for (low, a), (high, b) in zip(boundary, boundary[1:]):
            if low <= angle <= high and high > low:
                return a.lerp(b, (angle - low) / (high - low))
        return boundary[0][1]

    verts, faces, colors = [], [], []
    previous = None
    for row in range(30):
        radius = .008 + .992 * row / 29
        ring = list(range(len(verts), len(verts) + 108))
        for step in range(108):
            angle = -math.pi + math.tau * step / 108
            edge = hairline(angle)
            point = Vector((edge.x * radius, center.y + (edge.y - center.y) * radius,
                            edge.z + (.99 + CHIN - edge.z) * math.sqrt(1 - radius * radius)))
            hit, normal, _, _ = tree.ray_cast(center, (point - center).normalized())
            if hit is None:
                hit, normal = point, (point - center).normalized()
            x, y, _ = hit
            flow = x - (.52 if x > part else -.26) * y - .060 * math.sin(y * 7 + part * 6)
            ridge = .5 + .5 * math.cos(flow * 184 + 1.4 * math.sin(y * 22))
            peak = crown * math.exp(-((x - part * .4) / .26) ** 2 - ((y + .10) / .24) ** 2)
            part_depth = .007 * math.exp(-((x - part - .17 * y) / .020) ** 2)
            thickness = (peak + .012 + .0045 * ridge ** 2 - part_depth) * math.sqrt(1 - radius * radius)
            verts.append(hit + normal * (thickness + .001))
            colors.append(tone + .16 * ridge)
        if previous:
            bridge_rings(faces, previous, ring)
        else:
            faces.append(tuple(reversed(ring)))
        previous = ring
    mesh_object(group, "Sculpted hair and individual comb lines", verts, faces, colors)


def loft(group, name, rows, tone):
    verts, faces = [], []
    for z, width, depth, center in rows:
        for step in range(48):
            angle = math.tau * step / 48
            verts.append((math.cos(angle) * width, center + math.sin(angle) * depth, z))
    faces.append(tuple(reversed(range(48))))
    for start in range(48, len(verts), 48):
        bridge_rings(faces, range(start - 48, start), range(start, start + 48))
    faces.append(tuple(range(len(verts) - 48, len(verts))))
    return mesh_object(group, name, verts, faces, tone, subdiv=1)


def add_tailoring(group, shoulder):
    rows = [(0, shoulder * .77, .295, .050), (.04, shoulder * .79, .308, .050),
            (.30, shoulder, .327, .068), (.56, shoulder * .98, .287, .064),
            (.72, shoulder * .82, .232, .085), (.85, .320, .211, .100), (.91, .195, .183, .096)]
    loft(group, "Civilian jacket and shoulders", rows, .38)
    loft(group, "Neck contour", [(.69, .235, .179, .04), (.83, .195, .16, .034),
                                (1.02, .189, .205, .054), (1.20, .216, .216, .074)], .66)

    def chest(x, z):
        for (za, wa, da, ya), (zb, wb, db, yb) in zip(rows, rows[1:]):
            if za <= z <= zb:
                t = (z - za) / (zb - za)
                w, d, center = wa + t * (wb - wa), da + t * (db - da), ya + t * (yb - ya)
                return center - d * math.sqrt(max(.06, 1 - (x / w) ** 2))
        raise ValueError(f"Tailoring outside jacket: {z}")

    def patch(name, outline, lift, tone):
        verts = [Vector((x, 0, z)) for x, z in outline]
        triangles = tessellate_polygon([verts])
        obj = mesh_object(group, name, verts, triangles, tone)
        bm = bmesh.new()
        bm.from_mesh(obj.data)
        bmesh.ops.subdivide_edges(bm, edges=list(bm.edges), cuts=6, use_grid_fill=True)
        for vertex in bm.verts:
            vertex.co.y = chest(vertex.co.x, vertex.co.z) - lift
        if any(face.normal.y > 0 for face in bm.faces):
            bmesh.ops.reverse_faces(bm, faces=list(bm.faces))
        bm.to_mesh(obj.data)
        bm.free()
        tones(obj.data, [tone] * len(obj.data.vertices))

    patch("Shirt bib", [(-.205, .87), (.205, .87), (.121, .50), (0, .26), (-.121, .50)], .027, .79)
    patch("Tie", [(-.062, .776), (-.035, .725), (-.069, .49), (0, .325), (.069, .49),
                  (.035, .725), (.062, .776), (0, .813)], .047, .25)
    for side in (-1, 1):
        patch("Shirt collar", [(side * x, z) for x, z in [(0, .789), (.167, .895), (.218, .808), (.112, .683)]], .045, .87)
        patch("Notched lapel", [(side * x, z) for x, z in [(.21, .882), (.385, .712), (.267, .651),
               (.397, .605), (.268, .496), (.028, .263), (.105, .52)]], .055, .46)


def import_kiesinger_bust(group):
    source_name = "Kiesinger — editable original sculpture"
    with bpy.data.libraries.load(str(KIESINGER / "kiesinger-statue.blend")) as (_, target):
        target.collections = [source_name]
    source = target.collections[0]
    bpy.context.scene.collection.children.link(source)
    bpy.context.view_layer.update()
    for original in list(source.objects):
        if original.type != "MESH":
            continue
        mesh = original.data.copy()
        mesh.transform(original.matrix_world)
        bm = bmesh.new()
        bm.from_mesh(mesh)
        result = bmesh.ops.bisect_plane(bm, geom=[*bm.verts, *bm.edges, *bm.faces],
                                       dist=.001, plane_co=(0, 0, 4.05), plane_no=(0, 0, 1),
                                       clear_inner=True)
        rim = [edge for edge in result["geom_cut"] if isinstance(edge, bmesh.types.BMEdge) and edge.is_boundary]
        if rim:
            bmesh.ops.holes_fill(bm, edges=rim, sides=0)
        bm.to_mesh(mesh)
        bm.free()
        if not mesh.polygons:
            bpy.data.meshes.remove(mesh)
            continue
        old = mesh.color_attributes.get("Stone shading")
        if old and old.domain == "POINT":
            shades = [min(.90, max(.21, sum(value.color[:3]) / 3)) for value in old.data]
        else:
            shades = [.63] * len(mesh.vertices)
        tones(mesh, shades)
        if old:
            mesh.color_attributes.remove(old)
        for layer in list(mesh.uv_layers):
            mesh.uv_layers.remove(layer)
        mesh.materials.clear()
        mesh.materials.append(stone)
        group.objects.link(bpy.data.objects.new(original.name, mesh))
    for obj in list(source.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    bpy.data.collections.remove(source)


def normalize(group):
    points = [vertex.co for obj in group.objects for vertex in obj.data.vertices]
    low = min(p.z for p in points)
    scale = HEIGHT / (max(p.z for p in points) - low)
    for point in points:
        point.x *= scale
        point.y *= scale
        point.z = (point.z - low) * scale


def triangle_count(obj):
    return sum(len(poly.vertices) - 2 for poly in obj.data.polygons)


def export_bust(group, identity):
    temp = collection("GLB export")
    objects = []
    all_triangles = sum(triangle_count(obj) for obj in group.objects)
    ratio = min(1.0, TRIANGLE_BUDGET / all_triangles)
    for original in group.objects:
        obj = bpy.data.objects.new(original.name, original.data.copy())
        temp.objects.link(obj)
        objects.append(obj)
        if ratio < 1 and triangle_count(obj) > 400:
            select([obj])
            decimate = obj.modifiers.new("Browser triangle budget", "DECIMATE")
            decimate.ratio = ratio
            bpy.ops.object.modifier_apply(modifier=decimate.name)
    select(objects)
    bpy.ops.object.join()
    model = bpy.context.view_layer.objects.active
    model.name = PEOPLE[identity] + " · portrait bust"
    model.data.name = model.name
    model.data.color_attributes.active_color = model.data.color_attributes[COLOR]
    triangles = triangle_count(model)
    path = DEST / f"{identity}.glb"
    bpy.ops.export_scene.gltf(filepath=str(path), export_format="GLB", use_selection=True,
                              export_animations=False, export_skins=False, export_yup=True)
    print(f"DENKMAL {identity} {triangles} triangles {path.stat().st_size} bytes", flush=True)
    bpy.data.objects.remove(model, do_unlink=True)
    bpy.data.collections.remove(temp)


def render_fallback(group, identity):
    source_scene = bpy.context.window.scene
    scene = bpy.data.scenes.new("Portrait fallback")
    try:
        scene.collection.children.link(group)
        camera = bpy.data.objects.new("Fallback camera", bpy.data.cameras.new("Fallback camera"))
        scene.collection.objects.link(camera)
        scene.camera = camera
        camera.data.type = "ORTHO"
        camera.data.ortho_scale = 6.35
        camera.location = (0, -18, 3.8)
        camera.rotation_euler = (Vector((0, 0, 3.0)) - camera.location).to_track_quat("-Z", "Y").to_euler()
        scene.render.engine = "BLENDER_WORKBENCH"
        scene.display.shading.light = "STUDIO"
        scene.display.shading.studio_light = "paint.sl"
        scene.display.shading.color_type = "VERTEX"
        scene.render.film_transparent = True
        scene.render.image_settings.color_mode = "RGBA"
        scene.render.resolution_x = scene.render.resolution_y = 320
        scene.render.resolution_percentage = 100
        scene.render.filepath = str(FALLBACKS / f"{identity}.png")
        bpy.context.window.scene = scene
        bpy.ops.render.render(write_still=True)
    finally:
        bpy.context.window.scene = source_scene
        bpy.data.scenes.remove(scene)
        bpy.data.objects.remove(camera, do_unlink=True)


def prepare_studio(groups):
    scene = bpy.context.scene
    scene.name = "Denkmal · editable portrait busts"
    presentation = collection("Studio · cameras and labels")
    for index, (identity, group) in enumerate(groups.items()):
        x = (index - (len(groups) - 1) / 2) * 6.45
        for obj in group.objects:
            obj.location.x = x
        label = bpy.data.curves.new(PEOPLE[identity], type="FONT")
        label.body = PEOPLE[identity]
        label.align_x = "CENTER"
        label.size = .44
        obj = bpy.data.objects.new(PEOPLE[identity] + " · label", label)
        obj.rotation_euler.x = math.pi / 2
        obj.location = (x, -2.05, -.74)
        presentation.objects.link(obj)
    camera = bpy.data.objects.new("Inspection camera", bpy.data.cameras.new("Inspection camera"))
    presentation.objects.link(camera)
    scene.camera = camera
    camera.data.type = "ORTHO"
    camera.data.ortho_scale = len(groups) * 6.75
    camera.location = (0, -30, 7.2)
    camera.rotation_euler = (Vector((0, 0, 2.55)) - camera.location).to_track_quat("-Z", "Y").to_euler()
    scene.render.engine = "BLENDER_WORKBENCH"
    scene.render.resolution_x = len(groups) * 380
    scene.render.resolution_y = 500
    scene.render.resolution_percentage = 100
    shading = scene.display.shading
    shading.light = "STUDIO"
    shading.studio_light = "paint.sl"
    shading.color_type = "VERTEX"
    shading.show_shadows = True
    shading.show_cavity = True
    shading.cavity_type = "BOTH"
    shading.background_type = "WORLD"
    scene.world = bpy.data.worlds.new("Inspection studio")
    scene.world.color = (.062, .083, .093)
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type == "VIEW_3D":
                area.spaces.active.region_3d.view_perspective = "CAMERA"
                area.spaces.active.shading.color_type = "VERTEX"
                area.spaces.active.overlay.show_overlays = False
    return scene


def preview_material():
    material = bpy.data.materials.new("Hologram · emissive scan")
    material.use_nodes = True
    material.surface_render_method = "DITHERED"
    nodes, links = material.node_tree.nodes, material.node_tree.links
    nodes.clear()

    def scalar(operation, left, right=0):
        node = nodes.new("ShaderNodeMath")
        node.operation = operation
        for socket, value in zip(node.inputs, (left, right)):
            if isinstance(value, bpy.types.NodeSocket):
                links.new(value, socket)
            else:
                socket.default_value = value
        return node.outputs[0]

    geometry = nodes.new("ShaderNodeNewGeometry")
    height = nodes.new("ShaderNodeSeparateXYZ")
    links.new(geometry.outputs["Position"], height.inputs[0])
    altitude = scalar("DIVIDE", height.outputs["Z"], HEIGHT)
    phase = nodes.new("ShaderNodeValue")
    phase.label = "Fade in and out at each eight-second switch"
    phase.outputs[0].driver_add("default_value").driver.expression = "min(1, (frame-1)%192/10, (192-(frame-1)%192)/10)"
    passing_scan = nodes.new("ShaderNodeValue")
    passing_scan.outputs[0].driver_add("default_value").driver.expression = "((frame-1)%63)/63"
    threshold = scalar("MULTIPLY_ADD", phase.outputs[0], 1.33)
    threshold.node.inputs[2].default_value = -.15
    coverage = scalar("LESS_THAN", altitude, threshold)
    band = scalar("COSINE", scalar("MULTIPLY", scalar("SUBTRACT", altitude, passing_scan.outputs[0]), 314.16))
    brightness = scalar("ADD", scalar("MULTIPLY", band, .24), 1.45)
    normal_light = nodes.new("ShaderNodeVectorMath")
    normal_light.operation = "DOT_PRODUCT"
    links.new(geometry.outputs["Normal"], normal_light.inputs[0])
    normal_light.inputs[1].default_value = (-.46, -.69, .56)
    diffuse = scalar("ADD", .28, scalar("MULTIPLY", scalar("MAXIMUM", normal_light.outputs["Value"], 0), .72))

    tint = nodes.new("ShaderNodeMixRGB")
    tint.blend_type = "MULTIPLY"
    tint.inputs[0].default_value = 1
    tint.inputs[2].default_value = (.20, .92, .86, 1)
    tone = nodes.new("ShaderNodeVertexColor")
    tone.layer_name = COLOR
    links.new(tone.outputs["Color"], tint.inputs[1])
    emission = nodes.new("ShaderNodeEmission")
    links.new(tint.outputs[0], emission.inputs[0])
    links.new(scalar("MULTIPLY", brightness, diffuse), emission.inputs[1])
    surface = nodes.new("ShaderNodeMixShader")
    links.new(coverage, surface.inputs[0])
    links.new(nodes.new("ShaderNodeBsdfTransparent").outputs[0], surface.inputs[1])
    links.new(emission.outputs[0], surface.inputs[2])
    links.new(surface.outputs[0], nodes.new("ShaderNodeOutputMaterial").inputs["Surface"])
    return material


def prepare_hologram_preview(groups):
    preview = bpy.data.scenes.new("Denkmal · hologram playback")
    preview.render.engine = "BLENDER_EEVEE_NEXT"
    preview.render.fps = 24
    preview.frame_end = len(groups) * 192
    preview.world = bpy.data.worlds.new("Hologram studio")
    preview.world.use_nodes = True
    preview.world.node_tree.nodes["Background"].inputs[0].default_value = (.008, .016, .023, 1)
    material = preview_material()
    for index, (identity, group) in enumerate(groups.items()):
        replica = bpy.data.collections.new(PEOPLE[identity] + " · projection instance source")
        for original in group.objects:
            obj = original.copy()
            obj.location = (0, 0, 0)
            obj.material_slots[0].link = "OBJECT"
            obj.material_slots[0].material = material
            replica.objects.link(obj)
        instance = bpy.data.objects.new(PEOPLE[identity] + " · holo projection", None)
        instance.instance_type = "COLLECTION"
        instance.instance_collection = replica
        preview.collection.objects.link(instance)
        start = 1 + index * 192
        preview.timeline_markers.new(PEOPLE[identity], frame=start)
        for frame, visible in [(1, index == 0), (start, True), (start + 192, False)]:
            instance.hide_viewport = instance.hide_render = not visible
            instance.keyframe_insert(data_path="hide_viewport", frame=frame)
            instance.keyframe_insert(data_path="hide_render", frame=frame)
        for frame, yaw in [(start, -.36), (start + 191, .36)]:
            instance.rotation_euler.z = yaw
            instance.keyframe_insert(data_path="rotation_euler", frame=frame)
    camera = bpy.data.objects.new("Playback camera", bpy.data.cameras.new("Playback camera"))
    preview.collection.objects.link(camera)
    preview.camera = camera
    camera.data.type = "ORTHO"
    camera.data.ortho_scale = 8.6
    camera.location = (0, -16, 5)
    camera.rotation_euler = (Vector((0, 0, 3)) - camera.location).to_track_quat("-Z", "Y").to_euler()
    preview.render.resolution_x = preview.render.resolution_y = 760
    return preview


def main():
    global stone
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version = 0
    stone = bpy.data.materials.new("Stone · portrait tone")
    stone.use_nodes = True
    color = stone.node_tree.nodes.new("ShaderNodeVertexColor")
    color.layer_name = COLOR
    shader = stone.node_tree.nodes.get("Principled BSDF")
    stone.node_tree.links.new(color.outputs["Color"], shader.inputs["Base Color"])
    shader.inputs["Roughness"].default_value = .68

    groups = {}
    for identity, name in PEOPLE.items():
        group = collection(name)
        groups[identity] = group
        if identity == "kiesinger":
            import_kiesinger_bust(group)
        else:
            points, head = build_head(group, name, fits[identity])
            add_ears(group, head, points)
            recession, part, crown, tone, shoulder = SCULPT[identity]
            add_hair(group, head, points, recession, part, crown, tone)
            add_tailoring(group, shoulder)
        normalize(group)
        export_bust(group, identity)
        if identity in RENDERED_FALLBACKS:
            render_fallback(group, identity)

    scene = prepare_studio(groups)
    preview = prepare_hologram_preview(groups)
    bpy.context.window.scene = preview
    preview.frame_set(53)
    bpy.context.window.scene = scene
    bpy.ops.wm.save_as_mainfile(filepath=str(DEST / "denkmal-busts.blend"), compress=True)
    if "--preview" in sys.argv:
        OUTPUT.mkdir(parents=True, exist_ok=True)
        scene.render.filepath = str(OUTPUT / "lineup-front.png")
        bpy.ops.render.render(write_still=True)
        for group in groups.values():
            for obj in group.objects:
                x = obj.location.x
                obj.matrix_world = (Matrix.Translation((x, 0, 0)) @
                                    Matrix.Rotation(math.radians(31), 4, "Z"))
        scene.render.filepath = str(OUTPUT / "lineup-three-quarter.png")
        bpy.ops.render.render(write_still=True)
        bpy.context.window.scene = preview
        preview.frame_set(53)
        preview.render.filepath = str(OUTPUT / "blender-hologram.png")
        bpy.ops.render.render(write_still=True)


if __name__ == "__main__":
    main()
