"""Build the editable Denkmal busts and their game GLBs in Blender 4.5.

Run: blender -b --python tools/sculpt-denkmal-busts.py
Add -- --preview to render the inspection views under output/.
"""
import hashlib
import json
import math
from pathlib import Path
import sys

import bmesh
import bpy
import numpy as np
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
CHIN = .90
HEIGHT = 6.0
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
# Art direction from the credited portraits, in the landmark frame (chin=0,
# upper forehead=.68). Part is signed in the viewer's left/right direction.
#               hairline, part, crown, tone, shoulders, neck, tie
SCULPT = {
    "kiesinger": (.785, -.175, .080, .55, .760, .203, .18),
    "goppel":    (.767,  .164, .053, .16, .845, .244, .54),
    "roeder":    (.735,  .164, .082, .62, .805, .223, .26),
    "lemke":     (.745,  .165, .060, .29, .739, .198, .14),
    "bartram":   (.770,  .185, .091, .63, .788, .209, .17),
    "reinert":   (.721, -.128, .108, .17, .814, .234, .22),
    "filbinger": (.816,  .195, .031, .22, .775, .211, .31),
    "carstens":  (.817,  .171, .059, .56, .732, .182, .15),
}
# Shape corrections to the monocular fits. Separate fullness at the angle
# of the jaw from the chin, and nasal projection from the width of the tip.
#               jaw, chin, tip depth, tip width, brow slope, eye bag, cheek fold
FEATURES = {
    "kiesinger": (-.018, .008, .015, -.007,  .023, .010, .007),
    "goppel":    ( .017, .011, .002,  .007, -.008, .011, .014),
    "roeder":    ( .008, .015,-.004,  .003,  .010, .016, .015),
    "lemke":     (-.006, .004, .023, -.003,  .016, .009, .009),
    "bartram":   (-.020, .016, .008, -.003,  .004, .007, .007),
    "reinert":   ( .014, .014,-.003, -.004,  .008, .004, .005),
    "filbinger": (-.009, .004, .005,  .001,  .012, .011, .017),
    "carstens":  (-.031, .013, .009,  .002, -.012, .012, .013),
}
OVAL = [132, 93, 234, 127, 162, 21, 54, 103, 67, 109, 10, 338, 297, 332,
        284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377,
        152, 148, 176, 149, 150, 136, 172, 58]
EYES = [
    {33, 7, 163, 144, 145, 153, 154, 155, 133, 173, 157, 158, 159, 160, 161, 246},
    {263, 249, 390, 373, 374, 380, 381, 382, 362, 398, 384, 385, 386, 387, 388, 466},
]

fits = json.loads((DEST / "portrait-fits.json").read_text(encoding="utf-8"))["portraits"]
kiesinger = json.loads((KIESINGER / "portrait-landmarks.json").read_text(encoding="utf-8"))
face_triangles = kiesinger["faces"]
fits["kiesinger"] = {
    "vertices": [(x, y, z - kiesinger["vertices"][152][2]) for x, y, z in kiesinger["vertices"]],
    "tone": [.65] * 468,
    "photo": "assets/models/denkmal/references/kiesinger-1967.jpg",
    "photoSha256": kiesinger["reference_photos"][0]["sha256"],
    "photoXY": [(u, 1-v) for u, v in kiesinger["neutral_photo_uv"]],
    "crop": None,
}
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


def mesh_object(group, name, verts, faces, shades, subdiv=0, photo_xy=None):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    recalculate(mesh)
    tones(mesh, shades if not isinstance(shades, float) else [shades] * len(verts))
    mesh.materials.append(stone)
    obj = bpy.data.objects.new(name, mesh)
    group.objects.link(obj)
    if photo_xy:
        # The third component masks interpolation onto the unobserved skull.
        source = mesh.attributes.new("Print coordinates", "FLOAT_VECTOR", "POINT")
        for index, (u, v) in enumerate(photo_xy):
            source.data[index].vector = (u, v, 1)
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


def portrait_detail(mesh, fit):
    """High-pass the original print at face-relative scales. No texture ships."""
    path = ROOT / fit["photo"]
    if hashlib.sha256(path.read_bytes()).hexdigest() != fit["photoSha256"]:
        raise ValueError(f"Unexpected portrait source: {path}")
    image = bpy.data.images.load(str(path), check_existing=False)
    image.colorspace_settings.name = "Non-Color"
    w, h = image.size
    pixels = np.empty(w*h*4, dtype=np.float32)
    image.pixels.foreach_get(pixels)
    bpy.data.images.remove(image)
    left, top, right, bottom = fit["crop"] or (0, 0, w, h)
    rgb = pixels.reshape(h, w, 4)[::-1][top:bottom, left:right, :3]
    gray = rgb @ np.array([.213, .715, .072])
    height, width = gray.shape
    uv = np.empty(len(mesh.vertices)*3, dtype=np.float32)
    source = mesh.attributes["Print coordinates"]
    source.data.foreach_get("vector", uv)
    mesh.attributes.remove(source)
    u, v, weight = uv.reshape((-1, 3)).T
    px = np.clip(np.rint(u*width-.5).astype(int), 0, width-1)
    py = np.clip(np.rint(v*height-.5).astype(int), 0, height-1)
    face_height = height * (fit["photoXY"][152][1] - fit["photoXY"][10][1])

    def local_mean(radius):
        r = max(1, round(radius * face_height))
        window = np.pad(gray, r, mode="edge")
        integral = np.pad(window, ((1, 0), (1, 0))).cumsum(0).cumsum(1)
        n = r*2+1
        return (integral[py+n, px+n] + integral[py, px] -
                integral[py+n, px] - integral[py, px+n]) / n**2

    detail = local_mean(.004) - local_mean(.042)
    return np.clip(detail, -.32, .25) * np.clip((weight-.95)*20, 0, 1)


def sculpt_face(head, points, identity):
    """Model the secondary planes in the fitted face, before seating the eyes."""
    mesh = head.data
    coords = np.empty(len(mesh.vertices) * 3, dtype=np.float32)
    mesh.vertices.foreach_get("co", coords)
    x, y, z = coords.reshape((-1, 3)).T
    z = z - CHIN
    jaw, chin, tip, breadth, slope, bag, fold = FEATURES[identity]
    front = np.clip((-y - .090) / .10, 0, 1)
    u = np.abs(x)
    depth = np.zeros_like(y)
    shadow = np.zeros_like(y)

    def shape(cx, cz, width, height):
        return np.exp(-((u - cx) / width)**2 - ((z - cz) / height)**2)

    def level(index):
        return points[index].z - CHIN

    # Cheekbone, lower cheek, jowl and mental eminence. Keep the extra
    # submental volume visible in the Goppel and Reinert photographs.
    heavy = identity in ("goppel", "reinert", "roeder")
    x += np.sign(x) * jaw * shape(.24, .132, .105, .118)
    depth += .013 * shape(.172, .345, .089, .070)
    depth -= (.004 if heavy else .014) * shape(.198, .242, .068, .064)
    depth += (.016 if heavy else .008) * shape(.165, .130, .067, .092)
    depth += chin * shape(0, .057, .093, .045)
    depth -= .008 * shape(0, .105, .076, .012)
    shadow += .19 * shape(0, .105, .089, .020) + .20 * shape(.175, .018, .23, .052)

    # Orbital rim, eyebrows, upper lid fold, lower lid and tear trough.
    eye = (level(159) + level(145)) / 2
    ex = (abs(points[33].x) + abs(points[133].x)) / 2
    t = (u - ex) / .083
    brow = eye + .065 + slope * t - .015 * t*t
    taper = np.exp(-t**4)
    depth += .013 * shape(ex, brow, .112, .030) * taper
    depth -= .005 * shape(ex, eye + .014, .084, .032)
    shadow += (.37 if identity in ("roeder", "reinert", "kiesinger") else .26) * taper * np.exp(-((z - brow) / .014)**2)
    arc = eye + .034 - .026*t*t
    depth -= .005 * shape(ex, arc, .083, .006) * taper
    shadow += .31 * shape(ex, arc, .079, .010) * taper
    trough = eye - .066 + .036*t*t
    depth += .55 * bag * shape(ex, trough + .018, .080, .027) * taper
    depth -= .29 * bag * shape(ex, trough, .085, .009) * taper
    shadow += 9 * bag * shape(ex, trough, .081, .012) * taper
    for rise in (-.29, .04):
        crease = eye - .006 + rise * (u - .183)
        depth -= .0028 * shape(.206, crease, .029, .004)
        shadow += .12 * shape(.206, crease, .029, .007)
    for h in (.594, .628, .657):
        line = shape(0, h - .18*u*u + .002*np.sin(37*x), .162, .0055)
        strength = .24 if identity in ("reinert", "bartram") else 1
        depth -= .0028 * strength * line
        shadow += .090 * strength * line
    depth -= .004 * shape(.020, .552, .007, .045)

    # Bridge, tip and the turned-under nostril plane. The crease runs
    # from each ala *outside* its own lip corner, including Filbinger's smile.
    nose = level(1)
    wing = abs(points[98].x)
    x += np.sign(x) * breadth * shape(.056, nose, .033, .035)
    depth += tip * shape(0, nose + .020, .049, .073)
    depth += .007 * shape(0, nose + .082, .032, .075)
    nostril = shape(wing*.64, level(97) + .003, .019, .008)
    depth -= .010 * nostril
    shadow += .50 * nostril + .19 * shape(0, level(2), wing, .016)
    corner = (abs(points[61].x) + abs(points[291].x)) / 2
    lip = (level(13) + level(14)) / 2
    progress = np.clip((level(98) + .025 - z) / (level(98) + .080 - lip), 0, 1)
    seam = wing + .006 + (corner - wing + .016) * np.sin(progress * 1.56)
    crease = np.exp(-((u-seam) / .009)**2) * np.maximum(0, np.sin(progress * np.pi))**.65
    depth += fold * (.59 * shape(seam+.026, lip+.084, .038, .081) - .41 * crease)
    shadow += 11 * fold * crease
    depth += .002 * shape(.016, (nose + lip)/2, .010, .035)
    mouth = lip + ((level(61)+level(291))/2 - lip) * (u / corner)**2
    mask = np.exp(-(u / corner)**8)
    depth -= .002 * np.exp(-((z-mouth)/.005)**2) * mask
    shadow += .35 * np.exp(-((z-mouth)/.009)**2) * mask
    shadow += .25 * shape(corner, level(61), .012, .013)
    depth += .005 * shape(0, lip-.026, corner*.77, .017)
    shadow += .12 * shape(0, lip-.016, corner*.85, .014)
    shadow += .11 * shape(0, lip + .013, corner, .015)
    if "photoXY" in fits[identity]:
        print_detail = portrait_detail(mesh, fits[identity]) * front
        depth += print_detail * .013
        shadow -= print_detail * 1.17
    y -= depth * front
    mesh.vertices.foreach_set("co", coords)
    mesh.update()
    shades = np.array([cell.color[0] for cell in mesh.color_attributes[COLOR].data])
    shades = .62 + (shades-.65)*.41 - shadow * front
    if identity == "filbinger":
        # The archival smile exposes a narrow light band inside the lips.
        gap = (level(13)-level(14)) * .42 * (1-(u/corner)**2)
        teeth = (np.abs(z-mouth) < gap) & (front > .8)
        shades[teeth] = .83 - .16 * np.cos(x[teeth]*210)**8
    # Keep vertex values finite before Blender interpolates the export mesh.
    if not np.all(np.isfinite(shades)):
        raise ValueError(f"Invalid surface tones on {identity}")
    tones(mesh, np.clip(shades, .035, .92))


def build_head(group, identity):
    fit = fits[identity]
    points = [Vector((x, y, z + CHIN)) for x, y, z in fit["vertices"]]
    verts = list(points)
    faces = [f for f in face_triangles if not any(set(f) <= eye for eye in EYES)]
    colors = list(fit["tone"])
    previous = OVAL
    for x_scale, y_base, y_scale, z_scale, scalp in [
        (1.04, .060, .55, 1.0, .173),
        (.92, .260, 0, .92, .114),
        (.56, .345, 0, .65, .04),
        (.07, .370, 0, .10, 0),
    ]:
        ring = list(range(len(verts), len(verts) + len(OVAL)))
        for index in OVAL:
            x, y, z = points[index]
            rise = max(0, (z - CHIN - .37) / .31)
            # Raise the occiput into the nape, behind the jaw hinge.
            nape = max(0, .38 + CHIN - z) * (y_base / .37) * .59
            verts.append((x * x_scale, y_base + y * y_scale,
                          CHIN + .40 + (z - CHIN - .38) * z_scale + scalp * rise + nape))
            colors.append(.62)
        bridge_rings(faces, previous, ring)
        previous = ring
    faces.append(tuple(reversed(previous)))
    head = mesh_object(group, PEOPLE[identity] + " · fitted face and modeled skull", verts, faces, colors, subdiv=3, photo_xy=fit.get("photoXY"))
    sculpt_face(head, points, identity)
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
    count = 0
    for outline in boundary_loops(head.data):
        center = sum(outline, Vector()) / len(outline)
        if not (CHIN + .36 < center.z < CHIN + .53 and .05 < abs(center.x) < .24):
            continue
        count += 1
        verts, faces, colors = [tuple(center + Vector((0, -.008, 0)))], [], [.035]
        previous = None
        for j in range(1, 13):
            r = j / 12
            ring = list(range(len(verts), len(verts) + len(outline)))
            for point in outline:
                x = center.x + r * (point.x - center.x)
                z = center.z + r * (point.z - center.z)
                y = center.y + r * (point.y - center.y) - .009 * (1 - r * r)
                d = math.hypot(x - center.x, z - center.z - .003)
                iris = math.exp(-(d / .026)**8)
                pupil = math.exp(-(d / .010)**4)
                y += .0028 * iris + .0021 * pupil
                tone = .63 - .49 * iris - .15 * pupil - .29 * r**5
                verts.append((x, y, z))
                colors.append(max(.03, tone))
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
    assert count == 2, "Both eyelids need fitted eyes"


def add_ears(group, head, points):
    tree = BVHTree.FromObject(head, bpy.context.evaluated_depsgraph_get())
    for side, index in [(-1, 234), (1, 454)]:
        anchor = points[index]
        outward = abs(anchor.x) - .008
        verts = []
        for x, y, z in ears["vertices"]:
            height = CHIN + .378 + (y - 7.115) * .54
            depth = .004 - (z - .46) * .46 + (height - CHIN - .355) * .10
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


def add_hair(group, head, identity, hairline, part, crown, tone):
    tree = BVHTree.FromObject(head, bpy.context.evaluated_depsgraph_get())
    center = Vector((0, .020, CHIN + .43))
    sign = math.copysign(1, part)
    # Separate the swept forelock, recession at each temple, sideburns,
    # ear clearance and nape. Pitch is measured up from the ear plane.
    widow = {"roeder": .041, "lemke": .039, "reinert": .033, "filbinger": .012}.get(identity, .018)
    verts, faces, colors = [], [], []
    previous = None
    steps, rows = 160, 45
    temple_angle, temple_drop, fringe = {
        "kiesinger": (.78, .08, .042), "goppel": (.91, .19, -.027),
        "roeder": (.84, .19, -.035), "lemke": (.75, .12, -.046),
        "bartram": (.79, .10, .016), "reinert": (.96, .22, -.064),
        "filbinger": (.71, .05, .136), "carstens": (.69, .06, .128),
    }[identity]
    for row in range(rows):
        r = (row + .2) / (rows - .8)
        ring = list(range(len(verts), len(verts) + steps))
        for step in range(steps):
            az = -math.pi + math.tau * step / steps
            a = abs(az)
            peak = math.atan2(hairline - .43, .29)
            temple = peak + (.06 if identity in ("carstens", "kiesinger") else .016)
            high = peak + fringe - widow * math.exp(-((az-.08) / .20)**2)
            pitch = float(np.interp(a, [0, .36, .60, temple_angle, 1.02, 1.16, 1.28, 1.59, 1.95, 2.55, math.pi],
                                    [high, peak + fringe*.73, temple + fringe*.48, temple-temple_drop, .34, .018, .14, .16, -.09, -.39, -.54]))
            pitch += .036 * sign * math.sin(az) + .008 * math.sin(az*27) + .004 * math.sin(az*41)
            elev = math.pi/2 + r * (pitch - math.pi/2)
            ray = Vector((math.sin(az)*math.cos(elev), -math.cos(az)*math.cos(elev), math.sin(elev)))
            hit, normal, _, _ = tree.ray_cast(center, ray)
            if hit is None:
                raise ValueError(f"Unclosed scalp on {identity}")
            x, y, z = hit
            # A curved part separates the broad swept mass from the short side.
            across = x * sign
            distance = across - abs(part) + .081 * (y+.20)
            parting = math.exp(-(distance/.016)**2 - ((y+.15)/.265)**4)
            flow = across + (.15 if distance > 0 else .44) * y + .064 * math.sin(6*y+1)
            phase = flow * 159 + 2.0 * math.sin(flow*18 + y*6) + 1.4 * math.sin(y*12)
            lock = (.5 + .5 * math.cos(phase))**1.5
            channel = .5 + .5 * math.cos(phase * 2.04 + .45)
            volume = crown * math.exp(-((across+.060)/.205)**2 - ((y+.159)/.203)**2)
            thickness = (.012 + volume*.74 + .005*lock + .002*channel) * (1 - .66*parting)
            edge = min(1, (1-r)*5.5)
            # Turn the rim into the cranium to avoid a floating hair cap.
            verts.append(hit + normal * (thickness * math.sqrt(edge) - .005 * (1-edge)))
            colors.append(max(.07, tone * (.59 + .54*lock + .17*channel - .49*parting)))
        if previous:
            bridge_rings(faces, previous, ring)
        else:
            faces.append(tuple(reversed(ring)))
        previous = ring
    hair = mesh_object(group, "Parted hair and swept locks", verts, faces, colors)
    if max(hair.data.polygons, key=lambda p: p.center.z).normal.z < 0:
        hair.data.flip_normals()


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


def add_tailoring(group, shoulder, neck, tie, identity):
    rows = [(0, shoulder * .68, .268, .038), (.028, shoulder * .70, .279, .038),
            (.20, shoulder * .86, .307, .046), (.37, shoulder, .327, .068),
            (.62, shoulder * .968, .304, .062), (.695, shoulder * .89, .277, .059),
            (.77, shoulder * .60, .250, .064), (.85, .311, .209, .057), (.95, neck, .176, .038)]
    jacket = loft(group, "Civilian jacket and shoulders", rows, .215)
    for vertex in jacket.data.vertices:
        x, y, z = vertex.co
        if y < 0:
            vertex.co.y -= .047 * math.exp(-((z-.79)/.14)**2)
            # Raised sleeve head and the crease where it meets the chest.
            line = (abs(x) - shoulder*.83 + .23*(.6-z))
            vertex.co.y += (.046 * math.exp(-(line/.028)**2) - .030 * math.exp(-((line-.085)/.075)**2)) * math.sin(z*3.3)
    throat = loft(group, "Neck contour", [(.69, neck*1.14, .205, .014), (.83, neck, .212, .011),
                                (.94, neck, .219, .013), (1.09, neck*1.04, .269, .030),
                                (1.22, neck*.94, .217, .048)], .48)
    for vertex in throat.data.vertices:
        x, y, z = vertex.co
        if y < 0:
            vertex.co.y -= .032*math.exp(-((abs(x)-.142)/.046)**2)
        else:
            vertex.co.y += .032*math.exp(-((z-1.11)/.11)**2)
    loft(group, "Raised shirt band", [(.74, neck*1.11, .234, .010), (.84, neck*1.08, .231, .009),
                                     (.944, neck*1.04, .222, .007)], .79)

    def chest(x, z):
        for (za, wa, da, ya), (zb, wb, db, yb) in zip(rows, rows[1:]):
            if za <= z <= zb:
                t = (z - za) / (zb - za)
                w, d, center = wa + t * (wb - wa), da + t * (db - da), ya + t * (yb - ya)
                return center - d * math.sqrt(max(.06, 1 - (x / w) ** 2))
        raise ValueError(f"Tailoring outside jacket: {z}")

    def patch(name, outline, lift, tone, roll=0):
        verts = [Vector((x, 0, z)) for x, z in outline]
        obj = mesh_object(group, name, verts, tessellate_polygon([verts]), tone)
        bm = bmesh.new()
        bm.from_mesh(obj.data)
        bmesh.ops.subdivide_edges(bm, edges=list(bm.edges), cuts=5, use_grid_fill=True)
        for vertex in bm.verts:
            x, _, z = vertex.co
            fold = math.exp(-((abs(x)-.35*(z-.22))/.088)**2)
            edge = min(1, max(0, (z-.79)/.12))
            vertex.co.y = min(chest(x, z), -.201) - lift - roll*fold + .126*edge*min(1.0, abs(x)/neck)**1.5 + .040*edge
        bm.normal_update()
        if sum(face.normal.y for face in bm.faces) > 0:
            bmesh.ops.reverse_faces(bm, faces=list(bm.faces))
        bm.to_mesh(obj.data)
        bm.free()
        # Seat raised cloth edges in the coat so the side view is solid.
        if name != "Shirt bib":
            select([obj])
            backing = obj.modifiers.new("Folded cloth", "SOLIDIFY")
            backing.thickness = .035 if name == "Tie knot" else .019
            bpy.ops.object.modifier_apply(modifier=backing.name)
        tones(obj.data, [tone] * len(obj.data.vertices))

    knot = .074 if identity in ("goppel", "lemke", "carstens") else .055
    patch("Shirt bib", [(-neck, .87), (neck, .87), (.121, .50), (0, .24), (-.121, .50)], .019, .74)
    patch("Silk tie", [(-.036, .751), (-.078, .36), (0, .224), (.078, .36), (.036, .751)], .038, tie, .018)
    patch("Tie knot", [(-knot, .814), (0, .842), (knot, .814), (.033, .728), (-.033, .728)], .064, tie+.05, .025)
    for side in (-1, 1):
        patch("Shirt collar", [(side*x, z) for x, z in [(0, .845), (neck*.91, .916), (neck, .825), (.101, .671)]], .050, .88, .014)
        patch("Rolled notched lapel", [(side*x, z) for x, z in [(neck, .907), (shoulder*.54, .737),
              (.299, .689), (shoulder*.56, .651), (.276, .464), (.002, .215), (.110, .520)]], .042, .30, .047)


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


def bake_occlusion(model):
    """Short-range ambient occlusion on the exact joined, reduced model."""
    mesh = model.data
    mesh.update()
    tree = BVHTree.FromObject(model, bpy.context.evaluated_depsgraph_get())
    colors = mesh.color_attributes[COLOR].data
    rays = []
    for i in range(24):
        z = (i+.5)/12 - 1
        radius = math.sqrt(1-z*z)
        rays.append(Vector((radius*math.cos(2.4*i), radius*math.sin(2.4*i), z)))
    for point in mesh.vertices:
        normal, shade, total = point.normal, 0, 0
        origin = point.co + normal * .004
        for direction in rays:
            cosine = normal.dot(direction)
            if cosine <= 0:
                continue
            total += cosine
            distance = tree.ray_cast(origin, direction, .42)[3]
            if distance is not None:
                shade += cosine * (1-distance/.42)
        cell = colors[point.index]
        light = 1 - .84 * shade/max(.001, total)
        cell.color = (*[light * c for c in cell.color[:3]], 1)


def export_bust(group, identity):
    temp = collection("GLB export")
    objects = []
    # Allocate by visible detail, independent of authoring subdivision.
    # Uniform decimation loses irises and over-samples the backs of suits.
    budgets = {"fitted face": 6990, "Parted hair": 2170, "ear": 410,
               "Engraved iris": 295, "Civilian jacket": 420, "Neck contour": 162,
               "Raised shirt": 128, "lapel": 122, "collar": 76}
    for original in group.objects:
        obj = bpy.data.objects.new(original.name, original.data.copy())
        temp.objects.link(obj)
        objects.append(obj)
        budget = next((limit for key, limit in budgets.items() if key in original.name), 72)
        ratio = budget / triangle_count(obj)
        if ratio < 1:
            select([obj])
            decimate = obj.modifiers.new("Browser triangle budget", "DECIMATE")
            decimate.ratio = ratio
            bpy.ops.object.modifier_apply(modifier=decimate.name)
    select(objects)
    bpy.ops.object.join()
    model = bpy.context.view_layer.objects.active
    model.name = PEOPLE[identity] + " · portrait bust"
    model.data.name = model.name
    bake_occlusion(model)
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
        points, head = build_head(group, identity)
        add_ears(group, head, points)
        line, part, crown, tone, shoulder, neck, tie = SCULPT[identity]
        add_hair(group, head, identity, line, part, crown, tone)
        # The street camera looks slightly down on the busts. Lift each
        # sitter's chin about the ear line without tilting the plinth.
        pivot = Vector((0, .01, CHIN + .36))
        tilt = Matrix.Translation(pivot) @ Matrix.Rotation(math.radians(-7), 4, "X") @ Matrix.Translation(-pivot)
        for obj in group.objects:
            obj.data.transform(tilt)
        add_tailoring(group, shoulder, neck, tie, identity)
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
