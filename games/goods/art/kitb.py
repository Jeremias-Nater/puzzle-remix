# Small helpers around Blender for models.py and render.py. x is right, z is up, the front looks to -y. A slot on a shelf is 1 wide.
import bpy, bmesh, math, random, os, tempfile
from mathutils import Matrix, Vector, Euler
from PIL import Image, ImageDraw
pi = math.pi; TAU = 2 * pi
_mats = {}; _n = [0]
def lin(h, a=1.0):
    if not isinstance(h, str): return (*h, a) if len(h) == 3 else h
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return (*[x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4 for x in c], a)
def mat(color, rough=.32, metal=0, coat=.35, sss=.0, trans=0, glow=0, sheen=0, ior=1.45, bump=None):
    """A glossy toy-like material. bump: (scale, strength) of a fine noise. color can also be a picture (tex)."""
    key = (color if isinstance(color, str) else id(color), rough, metal, coat, sss, trans, glow, sheen, ior, bump)
    if key in _mats: return _mats[key]
    m = bpy.data.materials.new('m'); m.use_nodes = True; t = m.node_tree; b = t.nodes['Principled BSDF']; i = b.inputs
    if isinstance(color, str): i['Base Color'].default_value = lin(color)
    else:
        x = t.nodes.new('ShaderNodeTexImage'); x.image = color; x.extension = 'EXTEND'; x.interpolation = 'Cubic'; t.links.new(x.outputs['Color'], i['Base Color'])
    i['Roughness'].default_value = rough; i['Metallic'].default_value = metal; i['Coat Weight'].default_value = coat; i['Coat Roughness'].default_value = .12; i['IOR'].default_value = ior
    if sss: i['Subsurface Weight'].default_value = sss; i['Subsurface Radius'].default_value = (.1, .06, .04); i['Subsurface Scale'].default_value = .6
    if trans: i['Transmission Weight'].default_value = trans
    if glow: i['Emission Color'].default_value = lin(color); i['Emission Strength'].default_value = glow
    if sheen: i['Sheen Weight'].default_value = sheen; i['Sheen Roughness'].default_value = .4
    if bump:
        n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = bump[0]; n.inputs['Detail'].default_value = 4; q = t.nodes.new('ShaderNodeBump'); q.inputs['Strength'].default_value = bump[1]; q.inputs['Distance'].default_value = .02
        c = t.nodes.new('ShaderNodeTexCoord'); t.links.new(c.outputs['Object'], n.inputs['Vector']); t.links.new(n.outputs[0], q.inputs['Height']); t.links.new(q.outputs['Normal'], i['Normal'])
    _mats[key] = m; return m
def M(m, **k): return mat(m, **k) if isinstance(m, str) else m
def glass(c, rough=.04): return mat(c, rough, trans=.92, coat=0, ior=1.3)
def metal(c='#d9dee6', rough=.22): return mat(c, rough, metal=1, coat=0)
def matte(c, **k): return mat(c, .6, coat=.08, **k)
def soft(c): return mat(c, .8, coat=0, sheen=.6, bump=(60, .35))

def tex(draw, w=1.0, h=1.0, px=640, bg='#ffffff'):
    """A printed label: draw(d, W, H) paints on a picture, twice as large as needed."""
    W, H = int(px * w), int(px * h); im = Image.new('RGB', (W * 2, H * 2), bg); d = ImageDraw.Draw(im); draw(P(d, W * 2, H * 2)); im = im.resize((W, H), Image.LANCZOS)
    _n[0] += 1; f = os.path.join(tempfile.gettempdir(), f'label{os.getpid()}-{_n[0]}.png'); im.save(f); return bpy.data.images.load(f)
class P:
    """Paints with 0..1 across the width; y goes down from 0 to H/W."""
    def __init__(s, d, W, H): s.d, s.W, s.H = d, W, H; s.h = H / W
    def poly(s, pts, c): s.d.polygon([(x * s.W, y * s.W) for x, y in pts], fill=c)
    def disc(s, x, y, r, c, ry=None, rot=0): s.poly([(x + r * math.cos(a) * math.cos(rot) - (ry or r) * math.sin(a) * math.sin(rot), y + r * math.cos(a) * math.sin(rot) + (ry or r) * math.sin(a) * math.cos(rot)) for a in [i * TAU / 90 for i in range(90)]], c)
    def rect(s, x, y, w, h, c, r=0): s.d.rounded_rectangle([x * s.W, y * s.W, (x + w) * s.W, (y + h) * s.W], r * s.W, fill=c)
    def line(s, pts, w, c):
        for (a, b), (p, q) in zip(pts, pts[1:]): s.d.line([a * s.W, b * s.W, p * s.W, q * s.W], fill=c, width=int(w * s.W))
        for a, b in pts: s.disc(a, b, w / 2, c)
    def star(s, x, y, r, c, n=5, k=.5, rot=0): s.poly([(x + (r if i % 2 == 0 else r * k) * math.sin(i * pi / n + rot), y - (r if i % 2 == 0 else r * k) * math.cos(i * pi / n + rot)) for i in range(2 * n)], c)
    def heart(s, x, y, r, c): s.poly([(x + r * .062 * 16 * math.sin(t) ** 3, y - r * .062 * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))) for t in [i * TAU / 80 for i in range(80)]], c)
    def wave(s, y, a, n, c, ph=0): s.poly([(i / 80, y + a * math.sin(i / 80 * TAU * n + ph)) for i in range(81)] + [(1, s.h), (0, s.h)], c)
    def slice(s, x, y, r, rind, pith, flesh, n=8):
        s.disc(x, y, r, rind); s.disc(x, y, r * .88, pith)
        for i in range(n): a = (i + .5) * TAU / n; q = TAU / n * .42; s.poly([(x + r * .1 * math.cos(a), y + r * .1 * math.sin(a))] + [(x + r * .8 * math.cos(a + j * q / 6), y + r * .8 * math.sin(a + j * q / 6)) for j in range(-6, 7)], flesh)

def _obj(me, m, sm=40):
    o = bpy.data.objects.new('o', me); bpy.context.collection.objects.link(o)
    if m: me.materials.append(M(m))
    if sm:
        me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.set_sharp_from_angle(angle=math.radians(sm))
    return o
def put(o, x=0, y=0, z=0, rx=0, ry=0, rz=0, s=1):
    s = s if isinstance(s, (tuple, list)) else (s, s, s); o.matrix_world = Matrix.LocRotScale(Vector((x, y, z)), Euler((rx, ry, rz)), Vector(s)) @ o.matrix_world; return o
def grp(objs, *a, **k):
    for o in objs: put(o, *a, **k)
    return objs
def bm(f, m, sm=40):
    b = bmesh.new(); f(b); me = bpy.data.meshes.new('m'); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(me); b.free(); return _obj(me, m, sm)
def bev(o, w, n=4): q = o.modifiers.new('b', 'BEVEL'); q.width = w; q.segments = n; q.limit_method = 'ANGLE'; q.harden_normals = False; o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); return o
def sub(o, n=2): q = o.modifiers.new('s', 'SUBSURF'); q.levels = q.render_levels = n; return o
def sph(r, m, x=0, y=0, z=0, s=1, **k): return put(bm(lambda b: bmesh.ops.create_uvsphere(b, u_segments=48, v_segments=32, radius=r), m), x, y, z, s=s, **k)
def box(w, d, h, m, x=0, y=0, z=0, r=.04, front=None, **k):
    """A box standing on z. front: picture for the faces seen from the front, mapped by x and z."""
    def f(b): bmesh.ops.create_cube(b, size=1); bmesh.ops.scale(b, vec=(w, d, h), verts=b.verts); bmesh.ops.translate(b, vec=(0, 0, h / 2), verts=b.verts)
    o = bm(f, front and mat(front) or m, 0); uvfront(o, w, h); 
    if r: bev(o, min(r, w / 2.02, d / 2.02, h / 2.02))
    return put(o, x, y, z, **k)
def uvfront(o, w=None, h=None, x0=None, z0=0):
    me = o.data; uv = me.uv_layers.new(name='u'); x0 = -w / 2 if x0 is None else x0
    for l in me.loops: v = me.vertices[l.vertex_index].co; uv.data[l.index].uv = ((v.x - x0) / w, (v.z - z0) / h)
    return o
def smooth(pts, n=6):
    out = []; p = [pts[0]] + list(pts) + [pts[-1]]
    for i in range(1, len(p) - 2):
        a, b, c, d = p[i - 1:i + 3]
        for k in range(n): t = k / n; out.append(tuple(.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3) for j in range(len(b))))
    return out + [pts[-1]]
def lathe(prof, m, seg=72, wrap=None, span=pi, rib=None, sm=35, close=True, **k):
    """Turns a profile of (radius, height). wrap: picture around the front `span`. rib(angle, z) scales the radius."""
    prof = [(max(r, 0), z) for r, z in prof]; z0 = min(z for _, z in prof); z1 = max(z for _, z in prof); me = bpy.data.meshes.new('l'); v = []; f = []; uv = []
    for r, z in prof:
        for i in range(seg): a = i * TAU / seg - pi / 2 + pi; q = r * (rib(a, z) if rib else 1); v.append((q * math.cos(a), q * math.sin(a), z))
    n = len(prof)
    for j in range(n - 1):
        for i in range(seg):
            i2 = (i + 1) % seg; f.append((j * seg + i, j * seg + i2, (j + 1) * seg + i2, (j + 1) * seg + i)); u0, u1 = [(q / seg - .5) * TAU / span + .5 for q in (i, i + 1)]; a, b = [(prof[q][1] - z0) / ((z1 - z0) or 1) for q in (j, j + 1)]; uv += [(u0, a), (u1, a), (u1, b), (u0, b)]
    if close:
        for j, rev in ((0, True), (n - 1, False)):
            if prof[j][0] > 1e-4: q = [j * seg + i for i in range(seg)]; f.append(tuple(reversed(q)) if rev else tuple(q)); uv += [(.5, 0 if rev else 1)] * seg
    me.from_pydata(v, [], f); lay = me.uv_layers.new(name='u'); lay.data.foreach_set('uv', [c for q in uv for c in q]); me.validate()
    b = bmesh.new(); b.from_mesh(me); bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-5); bmesh.ops.recalc_face_normals(b, faces=b.faces); b.to_mesh(me); b.free()
    return put(_obj(me, mat(wrap) if wrap else m, sm), **k)
def cyl(r, h, m, x=0, y=0, z=0, r2=None, b=.02, **k):
    r2 = r if r2 is None else r2; b = min(b, h / 2.1, max(r, r2) * .9); q = [(0, 0)] + [(max(0, r - b) + b * math.sin(a), b - b * math.cos(a)) for a in [i * pi / 10 for i in range(6)]] + [(max(0, r2 - b) + b * math.cos(a), h - b + b * math.sin(a)) for a in [i * pi / 10 for i in range(6)]] + [(0, h)]
    return lathe(q, m, x=x, y=y, z=z, sm=50, **k)
def tor(R, r, m, x=0, y=0, z=0, arc=TAU, **k):
    n = 64; pts = [(R * math.cos(arc * i / n), 0, R * math.sin(arc * i / n)) for i in range(n if arc == TAU else n + 1)]; return tube(pts, r, m, x=x, y=y, z=z, closed=arc == TAU, **k)
def tube(pts, r, m, closed=False, curve=False, radii=None, **k):
    if curve: pts = smooth(pts, 10)
    c = bpy.data.curves.new('c', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r; c.bevel_resolution = 6; c.use_fill_caps = True; s = c.splines.new('POLY'); s.points.add(len(pts) - 1)
    for i, p in enumerate(pts): s.points[i].co = (*p, 1); s.points[i].radius = radii(i / (len(pts) - 1)) if radii else 1
    s.use_cyclic_u = closed; s.use_smooth = True; c.materials.append(M(m)); o = bpy.data.objects.new('t', c); bpy.context.collection.objects.link(o); put(o, **k)
    if not closed:
        for i in (0, -1): 
            q = r * (radii(0 if i == 0 else 1) if radii else 1)
            if q > .004: e = sph(q * .995, m, *pts[i]); put(e, **k)
    return o
def plate(pts, d, m, b=.03, front=None, box_=None, holes=(), **k):
    """An outline in x, z, d thick around y = 0, with round edges."""
    c = bpy.data.curves.new('p', 'CURVE'); c.dimensions = '2D'; c.fill_mode = 'BOTH'; c.extrude = max(.001, d / 2 - b); c.bevel_depth = b; c.bevel_resolution = 5
    for l in (pts, *holes):
        s = c.splines.new('POLY'); s.points.add(len(l) - 1); s.use_cyclic_u = True; s.use_smooth = True
        for i, p in enumerate(l): s.points[i].co = (p[0], p[1], 0, 1)
    c.offset = -b; o = bpy.data.objects.new('p', c); bpy.context.collection.objects.link(o); dg = bpy.context.evaluated_depsgraph_get(); me = bpy.data.meshes.new_from_object(o.evaluated_get(dg)); bpy.data.objects.remove(o)
    me.transform(Matrix.Rotation(pi / 2, 4, 'X')); me.materials.clear(); q = _obj(me, mat(front) if front else m, 35)
    if front: x0, z0, w, h = box_ or (min(p[0] for p in pts), min(p[1] for p in pts), max(p[0] for p in pts) - min(p[0] for p in pts), max(p[1] for p in pts) - min(p[1] for p in pts)); [q.data.uv_layers.remove(u) for u in list(q.data.uv_layers)]; uvfront(q, w, h, x0, z0)
    return put(q, **k)
def rrect(w, h, r, n=8, z=0): return [(sx * (w / 2 - r) + r * math.cos(a0 + i * pi / 2 / n), z + h / 2 + sz * (h / 2 - r) + r * math.sin(a0 + i * pi / 2 / n)) for sx, sz, a0 in ((1, 1, 0), (-1, 1, pi / 2), (-1, -1, pi), (1, -1, 1.5 * pi)) for i in range(n + 1)]
def oval(rx, rz, z=0, x=0, n=64): return [(x + rx * math.cos(i * TAU / n), z + rz * math.sin(i * TAU / n)) for i in range(n)]
def deform(o, f):
    for v in o.data.vertices: v.co = f(v.co)
    return o
def eyes(x, y, z, r, white=False, dx=0): 
    for q in (-1, 1): 
        if white: sph(r * 1.75, mat('#ffffff', .15), q * x + dx, y + r * .3, z, s=(1, .5, 1.1))
        sph(r, mat('#1c1420', .08, coat=1), q * x + dx, y - (r * .45 if white else 0), z, s=(1, .6, 1.15)); sph(r * .33, mat('#ffffff', .2, glow=.8), q * x - r * .3 + dx, y - r * (.98 if white else .55), z + r * .42)
