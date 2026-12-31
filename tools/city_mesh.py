"""Shared Blender mesh primitives and palette for the city and regional kits."""
import bpy
import math
from mathutils import Vector

# Restrained stone, painted metal, timber and foliage; never a texture download.
PALETTE = {
    "limestone": (0.53, 0.50, 0.44, 1), "stone-trim": (0.68, 0.65, 0.58, 1),
    "concrete": (0.43, 0.44, 0.42, 1), "dark-stone": (0.27, 0.28, 0.27, 1),
    "window-glass": (0.13, 0.21, 0.24, 1), "window-reflection": (0.26, 0.35, 0.37, 1),
    "painted-metal": (0.19, 0.22, 0.21, 1), "galvanized-steel": (0.40, 0.43, 0.42, 1),
    "slate": (0.19, 0.21, 0.22, 1), "brick": (0.41, 0.26, 0.20, 1),
    "brick-highlight": (0.51, 0.36, 0.29, 1), "mortar": (0.48, 0.46, 0.41, 1),
    "wood": (0.36, 0.28, 0.19, 1), "wood-light": (0.48, 0.37, 0.23, 1),
    "off-white": (0.79, 0.77, 0.69, 1), "charcoal": (0.055, 0.065, 0.063, 1),
    "muted-green": (0.25, 0.34, 0.23, 1), "leaf-dark": (0.12, 0.20, 0.105, 1),
    "leaf-mid": (0.22, 0.31, 0.145, 1), "leaf-light": (0.32, 0.39, 0.20, 1),
    "bark": (0.24, 0.20, 0.15, 1), "muted-red": (0.48, 0.16, 0.11, 1),
    "skin": (0.65, 0.43, 0.30, 1), "blue-coat": (0.20, 0.29, 0.36, 1),
    "screen": (0.36, 0.61, 0.56, 1), "lamp-glass": (0.88, 0.84, 0.65, 1),
    "bottle-glass": (0.14, 0.29, 0.16, 1),
}
MATS = {}
for name, color in PALETTE.items():
    material = bpy.data.materials.new(name)
    material.diffuse_color = color
    material.use_nodes = True
    bsdf = material.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = color
    bsdf.inputs["Roughness"].default_value = 0.37 if "glass" in name or name == "screen" else 0.84
    bsdf.inputs["Metallic"].default_value = 0.38 if "steel" in name else 0.06
    MATS[name] = material


class Mesh:
    def __init__(self, name):
        self.name = name
        self.vertices, self.faces, self.materials, self.smooth = [], [], [], []
        self.names = []

    def add(self, vertices, faces, material, smooth=False):
        if material not in self.names:
            self.names.append(material)
        start = len(self.vertices)
        self.vertices.extend(vertices)
        self.faces.extend(tuple(start + i for i in face) for face in faces)
        self.materials.extend([self.names.index(material)] * len(faces))
        self.smooth.extend([smooth] * len(faces))

    def box(self, center, size, material, angle=0):
        x, y, z = center
        w, d, h = (v / 2 for v in size)
        c, s = math.cos(angle), math.sin(angle)
        vertices = [(x + u*c-v*s, y + u*s+v*c, z + k)
                    for u, v, k in [(-w,-d,-h),(w,-d,-h),(w,d,-h),(-w,d,-h),
                                    (-w,-d,h),(w,-d,h),(w,d,h),(-w,d,h)]]
        self.add(vertices, [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)], material)

    def cylinder(self, a, b, ra, rb, material, segments=12):
        av, bv = Vector(a), Vector(b)
        normal = (bv-av).normalized()
        tangent = normal.cross(Vector((0,0,1)) if abs(normal.z)<0.9 else Vector((0,1,0))).normalized()
        bitangent = normal.cross(tangent)
        vertices = [tuple(p + radius*(math.cos(i*math.tau/segments)*tangent + math.sin(i*math.tau/segments)*bitangent))
                    for p, radius in [(av,ra),(bv,rb)] for i in range(segments)]
        faces = [(i,(i+1)%segments,(i+1)%segments+segments,i+segments) for i in range(segments)]
        faces += [tuple(reversed(range(segments))),tuple(range(segments,segments*2))]
        self.add(vertices,faces,material,True)

    def ellipsoid(self, center, scale, material, segments=12, rings=7):
        vertices=[]
        for j in range(rings+1):
            theta=math.pi*j/rings
            for i in range(segments):
                phi=math.tau*i/segments
                vertices.append(tuple(center[k]+scale[k]*v for k,v in enumerate((math.sin(theta)*math.cos(phi),math.sin(theta)*math.sin(phi),math.cos(theta)))))
        faces=[(j*segments+i,(j+1)*segments+i,(j+1)*segments+(i+1)%segments,j*segments+(i+1)%segments)
               for j in range(rings) for i in range(segments)]
        self.add(vertices,faces,material,True)

    def torus(self, center, major, minor, material, axis="z", segments=24, sides=8):
        vertices=[]
        for i in range(segments):
            u=math.tau*i/segments
            for j in range(sides):
                v=math.tau*j/sides
                xyz=((major+minor*math.cos(v))*math.cos(u),(major+minor*math.cos(v))*math.sin(u),minor*math.sin(v))
                if axis=="y": xyz=(xyz[0],xyz[2],xyz[1])
                vertices.append(tuple(center[k]+xyz[k] for k in range(3)))
        faces=[(i*sides+j,((i+1)%segments)*sides+j,((i+1)%segments)*sides+(j+1)%sides,i*sides+(j+1)%sides)
               for i in range(segments) for j in range(sides)]
        self.add(vertices,faces,material,True)

    def roof(self,w,d,eave,ridge,material):
        self.add([(-w/2,-d/2,eave),(w/2,-d/2,eave),(w/2,d/2,eave),(-w/2,d/2,eave),(-w/2,0,ridge),(w/2,0,ridge)],
                 [(0,1,5,4),(2,3,4,5),(0,4,3),(1,2,5)],material)

    def finish(self):
        lo=[min(v[i] for v in self.vertices) for i in range(3)]
        hi=[max(v[i] for v in self.vertices) for i in range(3)]
        origin=((lo[0]+hi[0])/2,(lo[1]+hi[1])/2,lo[2])
        self.vertices=[tuple(v[i]-origin[i] for i in range(3)) for v in self.vertices]
        mesh=bpy.data.meshes.new(self.name)
        mesh.from_pydata(self.vertices,[],self.faces)
        mesh.update()
        for name in self.names: mesh.materials.append(MATS[name])
        for polygon,material,smooth in zip(mesh.polygons,self.materials,self.smooth):
            polygon.material_index=material
            polygon.use_smooth=smooth
        obj=bpy.data.objects.new(self.name,mesh)
        collection=bpy.data.collections.new(self.name)
        bpy.context.scene.collection.children.link(collection)
        collection.objects.link(obj)
        # Each source is editable as one mesh; material selection isolates facade details.
        for vertex in mesh.vertices:
            assert all(math.isfinite(c) for c in vertex.co)
        assert min(v.co.z for v in mesh.vertices) >= -0.001, self.name
        return obj
