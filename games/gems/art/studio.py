# The studio all pictures are taken in: camera from the front, soft lights, Cycles. Needs `pip install bpy pillow numpy` (Blender as a module)
import bpy, bmesh, math
from mathutils import Vector
pi = math.pi
def lin(h, a=1):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]; return tuple(v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in c) + (a,)
def light(loc, size, power, color='#ffffff', aim=(0, 0, 0)):
    l = bpy.data.lights.new('l', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = size; l.energy = power; l.color = lin(color)[:3]
    o = bpy.data.objects.new('l', l); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector(aim) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o
def stage(w, h, px, samples=128, world='#aebcf0', strength=.55, lights=True):
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.device = 'CPU'; c.samples = samples; c.use_denoising = True; c.max_bounces = 14; c.transmission_bounces = 12; c.caustics_reflective = False; c.caustics_refractive = True; c.sample_clamp_indirect = 6
    r = s.render; r.film_transparent = True; r.resolution_x = round(w * px); r.resolution_y = round(h * px); r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'
    wo = bpy.data.worlds.new('w'); s.world = wo; wo.use_nodes = True; b = wo.node_tree.nodes['Background']; b.inputs[0].default_value = lin(world); b.inputs[1].default_value = strength
    k = bpy.data.cameras.new('c'); k.type = 'ORTHO'; k.ortho_scale = max(w, h); o = bpy.data.objects.new('c', k); bpy.context.collection.objects.link(o); s.camera = o; o.location = (0, 0, 12)  # looks down -z: x to the right, y up
    if lights:
        light((-2.2, 3.2, 4.5), (2.2, 1.5), 260, '#fffaf0'); light((3.4, -1.5, 3.5), (1.2, 3), 60, '#cfe0ff'); light((0, -4, 2), (3, 1), 50, '#ffe0f4')
    return s
def shoot(s, f): s.render.filepath = f; bpy.ops.render.render(write_still=True)
def mat(name, color, rough=.25, metal=0, trans=0, ior=1.5, coat=0, glow=None, glows=0, sss=0, bump=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree; b = n.nodes['Principled BSDF']; i = b.inputs
    i['Base Color'].default_value = lin(color); i['Roughness'].default_value = rough; i['Metallic'].default_value = metal; i['Transmission Weight'].default_value = trans; i['IOR'].default_value = ior; i['Coat Weight'].default_value = coat; i['Coat Roughness'].default_value = .04
    if glow: i['Emission Color'].default_value = lin(glow); i['Emission Strength'].default_value = glows
    if sss: i['Subsurface Weight'].default_value = sss; i['Subsurface Radius'].default_value = (.3, .3, .3); i['Subsurface Scale'].default_value = .3
    if bump:
        t = n.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = bump[0]; t.inputs['Detail'].default_value = 5; u = n.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value = bump[1]; u.inputs['Distance'].default_value = .05; n.links.new(t.outputs[0], u.inputs['Height']); n.links.new(u.outputs[0], b.inputs['Normal'])
    return m
def add(name, bm, m, bevel=0, seg=4, smooth=True, sub=0, above=None):  # above: only edges that lie higher than this get round
    if above is not None:
        w = bm.edges.layers.float.new('bevel_weight_edge')
        for e in bm.edges: e[w] = 1.0 if min(v.co.z for v in e.verts) > above else 0.0
    me = bpy.data.meshes.new(name); bm.normal_update(); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); me.materials.append(m)
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE' if above is None else 'WEIGHT'; b.angle_limit = .1; b.harden_normals = False
    if sub: u = o.modifiers.new('s', 'SUBSURF'); u.levels = u.render_levels = sub
    if smooth: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); 
    if smooth and bevel: o.modifiers.new('w', 'WEIGHTED_NORMAL').keep_sharp = False
    return o
def hull(points):
    b = bmesh.new(); [b.verts.new(p) for p in points]; bmesh.ops.convex_hull(b, input=b.verts); bmesh.ops.dissolve_limit(b, angle_limit=.03, verts=b.verts, edges=b.edges); return b
V = Vector; from mathutils import Matrix, noise; import random
def gold(c='#ffb52e', r=.18): return mat('gold', c, r, metal=1)
def ball(r, loc, m, scale=(1, 1, 1), sub=4, rough=0, seed=0, freq=1.6):
    b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=sub, radius=1)
    for v in b.verts:
        if rough: v.co *= 1 + rough * noise.noise(v.co * freq + Vector((seed, seed * 2.3, 0)))
        v.co = Vector((v.co.x * scale[0] * r + loc[0], v.co.y * scale[1] * r + loc[1], v.co.z * scale[2] * r + loc[2]))
    return add('ball', b, m)
def slab(o, h, m, z=0, bevel=.06, top=1.0, hole=None):  # a flat body with the outline o
    b = bmesh.new(); n = len(o); lo = [b.verts.new((x, y, z)) for x, y in o]; hi = [b.verts.new((x * top, y * top, z + h)) for x, y in o]
    b.faces.new(lo[::-1]); b.faces.new(hi); [b.faces.new((lo[i], lo[(i + 1) % n], hi[(i + 1) % n], hi[i])) for i in range(n)]; bmesh.ops.recalc_face_normals(b, faces=b.faces)
    return add('slab', b, m, bevel, 4)
def torus(R, r, m, loc=(0, 0, 0), sx=1, sy=1, rot=None, n=72, k=20):
    b = bmesh.new(); v = [[b.verts.new(((R + r * math.cos(q * 2 * pi / k)) * math.cos(p * 2 * pi / n) * sx, (R + r * math.cos(q * 2 * pi / k)) * math.sin(p * 2 * pi / n) * sy, r * math.sin(q * 2 * pi / k))) for q in range(k)] for p in range(n)]
    for p in range(n):
        for q in range(k): b.faces.new((v[p][q], v[(p + 1) % n][q], v[(p + 1) % n][(q + 1) % k], v[p][(q + 1) % k]))
    o = add('torus', b, m); o.location = loc
    if rot: o.rotation_euler = rot
    return o
def _lathe(profile, m, n=64, tilt=0, loc=(0, 0, 0)):  # turned around the upright axis y; profile: (radius, height)
    b = bmesh.new(); v = [[b.verts.new((r * math.cos(p * 2 * pi / n), y, r * math.sin(p * 2 * pi / n))) for r, y in profile] for p in range(n)]
    for p in range(n):
        for i in range(len(profile) - 1): b.faces.new((v[p][i], v[p][i + 1], v[(p + 1) % n][i + 1], v[(p + 1) % n][i]))
    bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-4); bmesh.ops.recalc_face_normals(b, faces=b.faces); o = add('lathe', b, m); o.rotation_euler = (tilt, 0, 0); o.location = loc; return o
def square(w, c=.22, n=5):  # a square with round corners
    o = []
    for q in range(4):
        cx, cy = [(1, 1), (1, -1), (-1, -1), (-1, 1)][q]
        for i in range(n): a = pi / 2 * (i / (n - 1)) + q * pi / 2; o.append((cx * (w - c) + math.sin(a) * c, cy * (w - c) + math.cos(a) * c))
    return o
def gloss(c, r=.22, **k): return mat('g', c, r, coat=k.pop('coat', .8), **k)
def poly(n, r=1, a=0): return [(math.sin(a + i * 2 * pi / n) * r, math.cos(a + i * 2 * pi / n) * r) for i in range(n)]
circle = lambda r=1, n=72: poly(n, r)
def lathe(pr, m, **k):  # the same with a soft profile; a corner stays where two points lie close together
    o = []; L = len(pr)
    for i in range(L - 1):
        a, b, c, d = (V(pr[max(0, min(L - 1, i + j))]) for j in (-1, 0, 1, 2)); ln = (c - b).length
        for q in range(8):
            t = q / 8; ta = (c - a) * .5; tb = (d - b) * .5; ta = ta.normalized() * min(ta.length, ln) if ta.length else ta; tb = tb.normalized() * min(tb.length, ln) if tb.length else tb
            v = b * (2 * t ** 3 - 3 * t * t + 1) + ta * (t ** 3 - 2 * t * t + t) + c * (-2 * t ** 3 + 3 * t * t) + tb * (t ** 3 - t * t); o.append((max(0, v.x), v.y))
    return _lathe(o + [pr[-1]], m, **k)
MARK = set()  # what stands already and isn't turned by turnall
def W(c='#ffffff'): return gloss(c, .3)
def curve(p, n=10):  # a closed soft line through the points
    o = []; L = len(p)
    for i in range(L):
        a, b, c, d = (V(p[(i + k) % L]) for k in (-1, 0, 1, 2))
        for q in range(n): t = q / n; o.append(tuple(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)))
    return o
def pillow(o, h, m, z=0, e=.7, back=.35, c=None, fold=None):  # a soft cushion with the outline o
    n = len(o); cx, cy = c or (sum(p[0] for p in o) / n, sum(p[1] for p in o) / n); b = bmesh.new(); R = []
    for i in range(-5, 14):
        a = i / 13 * pi / 2 if i >= 0 else i / 5 * pi / 2 * .8; k = max(0, math.cos(a)) ** e; zz = h * abs(math.sin(a)) ** e * (1 if i >= 0 else -back)
        if i == 13: k = 0.001
        R.append([b.verts.new((cx + (x - cx) * k, cy + (y - cy) * k, z + zz + (fold(j / n, k) if fold and i >= 0 else 0))) for j, (x, y) in enumerate(o)])
    for i in range(len(R) - 1):
        for j in range(n): b.faces.new((R[i][j], R[i][(j + 1) % n], R[i + 1][(j + 1) % n], R[i + 1][j]))
    b.faces.new(R[0][::-1]); bmesh.ops.recalc_face_normals(b, faces=b.faces); return add('p', b, m)
def tube(pts, r, m, r2=None, n=14):
    P = []; L = len(pts)
    for i in range(L - 1):
        a, b_, c, d = (V(pts[max(0, min(L - 1, i + k))]) for k in (-1, 0, 1, 2))
        for q in range(8): t = q / 8; P.append(.5 * (2 * b_ + (c - a) * t + (2 * a - 5 * b_ + 4 * c - d) * t * t + (3 * b_ - a - 3 * c + d) * t ** 3))
    P.append(V(pts[-1])); b = bmesh.new(); R = []; r2 = r if r2 is None else r2
    for i, p in enumerate(P):
        t = (P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]).normalized(); u = t.cross(V((0, .13, 1))).normalized(); w = t.cross(u); k = r + (r2 - r) * i / (len(P) - 1); R.append([b.verts.new(p + u * math.cos(q * 2 * pi / n) * k + w * math.sin(q * 2 * pi / n) * k) for q in range(n)])
    for i in range(len(R) - 1):
        for q in range(n): b.faces.new((R[i][q], R[i][(q + 1) % n], R[i + 1][(q + 1) % n], R[i + 1][q]))
    b.faces.new(R[0][::-1]); b.faces.new(R[-1]); bmesh.ops.recalc_face_normals(b, faces=b.faces); o = add('t', b, m); ball(r, P[0], m, sub=3); ball(r2, P[-1], m, sub=3); return o
def smile(x, y, z, w=.15, c='#3a1330', r=.026, up=1): tube([(x - w, y + .05 * up, z - .03), (x - w * .5, y - .03 * up, z), (x, y - .055 * up, z + .01), (x + w * .5, y - .03 * up, z), (x + w, y + .05 * up, z - .03)], r, gloss(c))
def turnall(rx=0, ry=0, rz=0, s=1, move=(0, 0, 0)):
    M = Matrix.Translation(move) @ (Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X')) @ Matrix.Scale(s, 4); bpy.context.view_layer.update()
    for o in bpy.context.collection.objects:
        if o.type == 'MESH' and o.name not in MARK: o.matrix_world = M @ o.matrix_world
def star(n=5, R=1, r=.55, a=0, k=8): return curve([(math.sin(a + i * pi / n) * (R if i % 2 == 0 else r), math.cos(a + i * pi / n) * (R if i % 2 == 0 else r)) for i in range(2 * n)], k)
def skin(c, low=None, high=None, dots=None, rough=.22, size=22, coat=.7, sss=.12, spot=.62, **k):  # the skin of a fruit: another tone below and above, and small dots
    m = gloss(c, rough, coat=coat, sss=sss, **k); n = m.node_tree; b = n.nodes['Principled BSDF']; g = n.nodes.new('ShaderNodeTexCoord'); s = n.nodes.new('ShaderNodeSeparateXYZ'); r = n.nodes.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; e.new(.5); q = n.nodes.new('ShaderNodeTexNoise'); q.inputs['Scale'].default_value = 2.2; a = n.nodes.new('ShaderNodeMath'); a.operation = 'MULTIPLY_ADD'; a.inputs[1].default_value = .3; f = n.nodes.new('ShaderNodeMath'); f.inputs[1].default_value = -.15
    for i, (p, h) in enumerate(((.08, low or c), (.5, c), (.95, high or c))): e[i].position = p; e[i].color = lin(h)
    n.links.new(g.outputs['Generated'], s.inputs[0]); n.links.new(g.outputs['Generated'], q.inputs[0]); n.links.new(q.outputs[0], a.inputs[0]); n.links.new(s.outputs[1], a.inputs[2]); n.links.new(a.outputs[0], f.inputs[0]); n.links.new(f.outputs[0], r.inputs[0]); o = r.outputs[0]
    if dots:
        v = n.nodes.new('ShaderNodeTexVoronoi'); v.inputs['Scale'].default_value = size; t = n.nodes.new('ShaderNodeMapRange'); t.inputs[1].default_value = .16; t.inputs[2].default_value = .08; x = n.nodes.new('ShaderNodeMix'); x.data_type = 'RGBA'; x.inputs[7].default_value = lin(dots); z = n.nodes.new('ShaderNodeMath'); z.operation = 'MULTIPLY'; z.inputs[1].default_value = spot
        n.links.new(g.outputs['Object'], v.inputs[0]); n.links.new(v.outputs[0], t.inputs[0]); n.links.new(t.outputs[0], z.inputs[0]); n.links.new(z.outputs[0], x.inputs[0]); n.links.new(o, x.inputs[6]); o = x.outputs[2]
    n.links.new(o, b.inputs['Base Color']); return m
