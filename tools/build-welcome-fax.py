"""Blender 4.5: blender -b --factory-startup -P tools/build-welcome-fax.py
Bake the fixed-angle HUD prop once. Paper, animation and input stay in the DOM.
"""
import math
from pathlib import Path
import bpy
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.render.engine = 'CYCLES'
scene.cycles.samples = 16
scene.cycles.use_denoising = True
scene.render.film_transparent = True
scene.render.resolution_x, scene.render.resolution_y = 1600, 336
scene.render.image_settings.file_format = 'WEBP'
scene.render.image_settings.color_mode = 'RGBA'
scene.render.image_settings.quality = 94
scene.render.filepath = str(Path(__file__).resolve().parents[1] / 'assets/welcome-fax.webp')
scene.world = bpy.data.worlds.new('Office')
scene.world.color = (.20, .22, .26)
scene.view_settings.look = 'AgX - Medium High Contrast'


def plastic(name, rgb, glow=0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    shader = m.node_tree.nodes.get('Principled BSDF').inputs
    shader['Base Color'].default_value = (*rgb, 1)
    shader['Roughness'].default_value = .43
    if glow:
        shader['Emission Color'].default_value = (*rgb, 1)
        shader['Emission Strength'].default_value = glow
    return m


ivory = plastic('Aged ABS', (.74, .66, .49))
shell = plastic('Putty', (.44, .39, .30))
stone = plastic('Warm grey', (.22, .21, .18))
graphite = plastic('Graphite', (.053, .059, .061))
rubber = plastic('Rubber', (.011, .013, .014))
ink = plastic('Liquid crystal', (.007, .019, .011))
lcd = plastic('Backlight', (.32, .60, .21), .28)
lamp = plastic('Receive LED', (.31, 1, .04), 3)
red = plastic('Stop', (.68, .067, .025))
green = plastic('Start', (.025, .32, .19))


def finish(obj, name, material, bevel=0):
    obj.name = name
    obj.data.materials.append(material)
    if bevel:
        edge = obj.modifiers.new('Mould radius', 'BEVEL')
        edge.width, edge.segments = bevel, 4
        obj.modifiers.new('Normals', 'WEIGHTED_NORMAL')
    return obj


def block(name, pos, size, material, bevel=.04):
    bpy.ops.mesh.primitive_cube_add(size=1, location=pos)
    obj = bpy.context.object
    for v in obj.data.vertices:
        v.co = Vector(a*b for a, b in zip(v.co, size))
    return finish(obj, name, material, bevel)


def wire(name, points, radius, material):
    path = bpy.data.curves.new(name, 'CURVE')
    path.dimensions = '3D'
    path.bevel_depth, path.bevel_resolution = radius, 3
    spline = path.splines.new('POLY')
    spline.points.add(len(points)-1)
    for vertex, point in zip(spline.points, points):
        vertex.co = (*point, 1)
    obj = bpy.data.objects.new(name, path)
    scene.collection.objects.link(obj)
    return finish(obj, name, material)


def legend(text, x, y, z, size, material):
    bpy.ops.object.text_add(location=(x, y, z))
    obj = finish(bpy.context.object, text, material)
    font = obj.data
    font.body, font.size, font.align_x, font.align_y = text, size, 'CENTER', 'CENTER'


# Rear paper throat, pinch rollers and lipped two-piece chassis.
block('Plinth', (0, 0, .17), (15.52, 2.85, .32), graphite, .14)
block('Base', (0, 0, .46), (15.97, 3, .54), shell, .14)
block('Seam', (0, 0, .72), (15.84, 2.95, .09), graphite)
block('Deck', (0, 0, .94), (16, 3.01, .40), ivory, .14)
block('Slot', (0, 1.26, 1.14), (15.54, .38, .08), rubber)
block('Guide', (0, 1.02, 1.18), (15.63, .15, .16), shell)
for x in (-7.35, -4.5, 0, 4.5, 7.35):
    bpy.ops.mesh.primitive_cylinder_add(vertices=24, radius=.115, depth=.67,
                                       location=(x, 1.26, 1.16), rotation=(0, math.pi/2, 0))
    finish(bpy.context.object, 'Roller', graphite, .015)
for x in (-7.81, 7.81):
    block('Paper stop', (x, 1.2, 1.23), (.26, .57, .33), ivory)
for x in (4.4, 5.94):
    for i in range(12):
        block('Vent', (x+i*.124, -1.498, .47), (.059, .025, .22), graphite, .01)
block('Output recess', (0, -1.50, .46), (7.2, .035, .26), graphite)
block('Output lip', (0, -1.58, .36), (7.05, .22, .12), shell)

# One curved receiver shell, with fuller ends and a narrow arched grip.
block('Cradle', (-5.18, -.23, 1.15), (5.14, 2.02, .19), stone, .09)
sections = [(0, .40, 1.72, .24), (1.13, .46, 1.67, .27), (1.55, .68, 1.56, .34),
            (1.82, .79, 1.53, .36), (2.24, .79, 1.52, .35), (2.43, .69, 1.52, .30),
            (2.49, .50, 1.52, .19)]
rings = [(-x, w, z, h) for x, w, z, h in sections[:0:-1]] + sections
verts, faces = [], []
for x, w, z, h in rings:
    for j in range(16):
        a = j * math.pi/8
        u, v = (math.copysign(abs(t)**.56, t) for t in (math.cos(a), math.sin(a)))
        verts.append((x-5.18, -.28+w*u, z+h*v))
for i in range(len(rings)-1):
    for j in range(16):
        k, n = i*16+j, i*16+(j+1)%16
        faces.append((k, n, n+16, k+16))
faces += [tuple(reversed(range(16))), tuple(range(len(verts)-16, len(verts)))]
mesh = bpy.data.meshes.new('Handset')
mesh.from_pydata(verts, [], faces)
handset = bpy.data.objects.new('Handset', mesh)
scene.collection.objects.link(handset)
finish(handset, 'Handset', graphite)
handset.modifiers.new('Curvature', 'SUBSURF').render_levels = 2
for face in mesh.polygons:
    face.use_smooth = True
coil = [(-7.52, -.6, 1.53), (-7.84, -.83, 1.5), (-7.95, -1.21, 1.27),
        (-7.92, -1.63, .91), (-7.75, -1.72, .61)]
for i in range(401):
    u = i/400
    a = 40*math.pi*u
    coil.append((-7.56+2.9*u, -1.72+.13*math.cos(a), .62+.15*math.sin(a)-.19*math.sin(math.pi*u)))
wire('Coiled lead', coil + [(-4.42, -1.73, .62), (-4.2, -1.43, .54)], .045, rubber)

# Recessed annunciator with a dot-matrix letter and receive bars.
block('Display surround', (-.04, -.23, 1.17), (4.72, 1.98, .16), graphite, .08)
block('LCD gasket', (-.50, -.12, 1.26), (3.40, 1.19, .06), rubber)
block('Display', (-.50, -.12, 1.30), (3.21, 1.01, .032), lcd)
for i, row in enumerate(['11111111111','11000000011','10100000101','10010001001',
                         '10001110001','10000000001','11111111111']):
    for j, bit in enumerate(row):
        if bit == '1':
            block('Pixel', (-1.84+j*.11, .19-i*.105, 1.322), (.10, .095, .01), ink, 0)
for i in range(5):
    block('Activity', (-.31+i*.25, -.37+i*.055, 1.322), (.17, .15+i*.11, .01), ink, 0)
legend('FAX   3000   PRO', -.50, -.94, 1.26, .30, ivory)
for i, mat in enumerate((lamp, stone, stone)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=16, ring_count=8, radius=.105,
                                        location=(1.74, .33-i*.48, 1.25))
    finish(bpy.context.object, 'Indicator', mat)
for i, key in enumerate('123456789*0#'):
    x, y = 2.94+i%3*.69, .50-i//3*.50
    block('Socket', (x, y, 1.15), (.64, .464, .08), graphite)
    block('Dial', (x, y, 1.237), (.57, .402, .21), shell, .065)
    legend(key, x, y, 1.344, .315, rubber)
for i in range(9):
    block('Speaker grille', (5.38+i*.24, .38, 1.14), (.095, .80, .023), graphite)
for x, mat in [(5.66, red), (6.99, green)]:
    block('Socket', (x, -.76, 1.15), (1.18, .91, .08), graphite)
    block('Switch', (x, -.76, 1.23), (1.08, .81, .245), mat, .10)
block('Stop mark', (5.66, -.76, 1.355), (.29, .29, .016), ivory)
wire('Start mark', [(6.8, -.76, 1.358), (6.94, -.90, 1.358), (7.2, -.60, 1.358)], .034, ivory)

target = Vector((0, 0, .64))
for loc, watts, size in [((-7, -4, 9), 1020, 5), ((8, -2, 7), 385, 4), ((-5, 3, 5), 370, 4)]:
    bpy.ops.object.light_add(type='AREA', location=loc)
    light = bpy.context.object
    light.data.energy, light.data.size = watts, size
    light.rotation_euler = (target - light.location).to_track_quat('-Z', 'Y').to_euler()
bpy.ops.object.camera_add(location=target + Vector((0, -10, 12)))
scene.camera = bpy.context.object
scene.camera.rotation_euler = (target - scene.camera.location).to_track_quat('-Z', 'Y').to_euler()
scene.camera.data.type, scene.camera.data.ortho_scale = 'ORTHO', 16.32
bpy.ops.render.render(write_still=True)
