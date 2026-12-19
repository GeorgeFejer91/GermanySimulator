"""Build the single-draw n-Wagen LOD. Attribution and terms in the adjacent LICENSES.md."""
import argparse
from hashlib import sha256
import json
from math import cos, sin, tau
from pathlib import Path
import struct
import numpy as np

ROOT = Path(__file__).resolve().parents[1] / "assets/models/open-l-gauge-nwagen"
TARGET = ROOT / "n-wagen-coach-compact.glb"
MASTER = "526c0309070924816879cb8a8a4367eab337e79db9cf18a451e3afa208afb8bb"


def build():
    if sha256((ROOT / "n-wagen-coach.glb").read_bytes()).hexdigest() != MASTER:
        raise ValueError("Check body, roof and door measurements against the new coach")
    vertices, indices = [], []
    red, cream, grey, dark, glass = 0xb40000, 0xf4f4f4, 0x646464, 0x1b2a34, 0xbac7cd

    def face(color, points, outward):
        points = np.array(points, dtype=float)
        normal = np.cross(points[1]-points[0], points[2]-points[0])
        if normal @ outward < 0:
            points = points[::-1]
            normal *= -1
        normal /= np.linalg.norm(normal)
        # glTF vertex colors are linear. Store normalized bytes with an opaque alpha.
        rgb = np.array(list(color.to_bytes(3, 'big'))) / 255
        linear = np.where(rgb <= .04045, rgb / 12.92, ((rgb + .055) / 1.055)**2.4)
        start = len(vertices)
        for point in points:
            vertices.append((*point, *normal, *np.rint(linear*255).astype(int), 255))
        for i in range(1, len(points)-1):
            indices.extend((start, start+i, start+i+1))

    def box(color, center, size):
        for axis in range(3):
            r, u, v = np.roll(np.diag(size)/2, -axis, axis=0)
            for s in (-1, 1):
                c = center + s*r
                face(color, [c-u-v, c+u-v, c+u+v, c-u+v], s*r)

    # Coordinates measured in the full model's fitted frame, Y up, long axis X.
    box(grey, (0,.375,0), (4.62,.27,.982))
    box(cream, (0,.53,0), (4.62,.04,.982))
    box(red, (0,.78,0), (4.62,.46,.982))
    box(cream, (0,1.03,0), (4.62,.04,.982))
    box(red, (0,1.075,0), (4.62,.05,.982))
    roof = [(-.51,1.10),(-.49,1.17),(-.31,1.24),(-.11,1.27),
            (0,1.28),(.11,1.27),(.31,1.24),(.49,1.17),(.51,1.10)]
    for (z,y),(w,h) in zip(roof,roof[1:]):
        face(grey, [(-2.31,y,z),(2.31,y,z),(2.31,h,w),(-2.31,h,w)], (0,1,0))
    for s in (-1,1):
        face(grey, [(s*2.31,y,z) for z,y in roof], (s,0,0))
        box(dark, (s*2.36,.71,0), (.1,.76,.53))
        box(dark, (s*1.52,.185,0), (.92,.17,1.04))

    # Side panels use a single opaque surface instead of layered transparent panes.
    for s in (-1,1):
        def panel(color, x, width, bottom, top, depth):
            a, b, z = x-width/2, x+width/2, depth*s
            face(color, [(a,bottom,z),(b,bottom,z),(b,top,z),(a,top,z)], (0,0,s))

        panel(glass, 0,.3,.73,1.01,.495)
        for d in (-1,1):
            for x,width in ((.395,.29),(1.28,.29),(1.67,.29),(2.015,.19)):
                panel(glass, d*x,width,.73,1.01,.495)
            for x in (.737,.933):
                panel(cream, d*x,.184,.42,1.01,.495)
                panel(glass, d*x,.109,.78,1.01,.5)
            for x in (1.22,1.82):
                points = [(d*x+.14*cos((i+.5)*tau/10),.14+.14*sin((i+.5)*tau/10),s*.56) for i in range(10)]
                face(dark, points, (0,0,s))
                for a,b in zip(points,points[1:]+points[:1]):
                    inward = np.array((0,0,-s*.10))
                    face(dark, [a,b,b+inward,a+inward], (a[0]-d*x,a[1]-.14,0))

    # Standard GLB with one indexed primitive, no extra decoder or external images.
    positions = np.array(vertices)[:,:3]
    assert np.allclose(positions.min(0),[-2.41,0,-.56])
    assert np.allclose(positions.max(0),[2.41,1.28,.56])
    points = b''.join(struct.pack('<6f4B', *v) for v in vertices)
    faces = struct.pack(f'<{len(indices)}H', *indices)
    binary = points + faces
    binary += bytes(-len(binary) % 4)
    name = 'AMT-Bahn n-Wagen compact'
    doc = {
        "asset":{"version":"2.0","generator":"build-compact-coach.py",
                 "copyright":"Adapted from DennisAkaTECHNO / Open L-Gauge, CC BY-NC-SA 4.0. See LICENSES.md"},
        "scene":0, "scenes":[{"nodes":[0]}], "nodes":[{"mesh":0,"name":name}],
        "meshes":[{"name":name,"primitives":[{"attributes":{"POSITION":0,"NORMAL":1,"COLOR_0":2},
                                               "indices":3,"material":0}]}],
        "materials":[{"pbrMetallicRoughness":{"metallicFactor":0,"roughnessFactor":.7}}],
        "buffers":[{"byteLength":len(binary)}],
        "bufferViews":[{"buffer":0,"byteLength":len(points),"byteStride":28,"target":34962},
                       {"buffer":0,"byteOffset":len(points),"byteLength":len(faces),"target":34963}],
        "accessors":[{"bufferView":0,"componentType":5126,"count":len(vertices),"type":"VEC3",
                      "min":positions.min(0).tolist(),"max":positions.max(0).tolist()},
                     {"bufferView":0,"byteOffset":12,"componentType":5126,"count":len(vertices),"type":"VEC3"},
                     {"bufferView":0,"byteOffset":24,"componentType":5121,"normalized":True,"count":len(vertices),"type":"VEC4"},
                     {"bufferView":1,"componentType":5123,"count":len(indices),"type":"SCALAR"}]
    }
    header = json.dumps(doc, separators=(',',':')).encode()
    header += b' ' * (-len(header)%4)
    data = struct.pack('<4sIII4s',b'glTF',2,28+len(header)+len(binary),len(header),b'JSON') + header
    data += struct.pack('<I4s',len(binary),b'BIN\0') + binary
    print(len(indices)//3, "triangles", len(data), "bytes", sha256(data).hexdigest())
    return data


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true')
    if parser.parse_args().check:
        if TARGET.read_bytes() != build():
            raise SystemExit("Rebuild the compact coach")
    else:
        TARGET.write_bytes(build())
