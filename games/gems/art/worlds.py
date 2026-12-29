# The places behind the board: python worlds.py <out folder> [names]. A way into the deep, its end shines behind the board
import sys, os, random; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from studio import *; from gems import poly
from mathutils import noise, Matrix
W, H = 768, 1366
#   rock, fog, light at the end, light from above, things
WORLDS = {
    'crystal': ('#6a4fb0', '#8a3cf0', '#d98aff', '#ffd9f6', ['crystals:#ff5fd8', 'crystals:#4fe3ff', 'crystals:#9d6bff']), 'grotto': ('#2f6a78', '#0fa39a', '#8dffd8', '#d8fff2', ['mushrooms:#ff7ac0', 'mushrooms:#53f0d0', 'ferns:#2fbf86']),
    'ice': ('#6fa3d8', '#4aa8ff', '#e0f6ff', '#ffffff', ['icicles:#bfeaff', 'crystals:#8fdcff']), 'forge': ('#5a3440', '#ff5a1a', '#ffd25a', '#ffd0a0', ['lava:#ff7a1a', 'crystals:#ff4a2a', 'crystals:#ffb02a']),
    'jungle': ('#5a7a52', '#5fc23a', '#f4ffa8', '#fff8d0', ['columns:#a9a888', 'ferns:#3fae3a', 'ferns:#86cf3a']), 'sunken': ('#2a6f9a', '#0a8fd0', '#9ff0ff', '#e8fcff', ['columns:#9fc8d0', 'corals:#ff7f7a', 'corals:#ffc24a']),
    'tomb': ('#b07a44', '#e89a30', '#fff0b0', '#fff2d0', ['columns:#d9a860', 'treasure:#ffc23a', 'crystals:#2ee0c0']), 'stars': ('#3c3f86', '#2b3fc0', '#c8d8ff', '#ffe9c0', ['sky:#fff', 'crystals:#ffd66b', 'crystals:#7f9bff'])}
def fogged(name, c, fog, rough=.6, near=5, far=30, glow=0, trans=0, coat=.2, bump=None, most=.92):  # things further away take the colour of the air
    m = mat(name, c, rough, trans=trans, coat=coat, glow=c if glow else None, glows=glow, bump=bump); n = m.node_tree; b = n.nodes['Principled BSDF']; e = n.nodes.new('ShaderNodeEmission'); e.inputs[0].default_value = lin(fog); e.inputs[1].default_value = .8; dd = n.nodes.new('ShaderNodeCameraData'); rr = n.nodes.new('ShaderNodeMapRange'); rr.inputs[1].default_value = 12; rr.inputs[2].default_value = 34; mm = n.nodes.new('ShaderNodeMix'); mm.data_type = 'RGBA'; mm.inputs[6].default_value = lin(fog); mm.inputs[7].default_value = lin(END); n.links.new(dd.outputs['View Z Depth'], rr.inputs[0]); n.links.new(rr.outputs[0], mm.inputs[0]); n.links.new(mm.outputs[2], e.inputs[0])
    d = n.nodes.new('ShaderNodeCameraData'); r = n.nodes.new('ShaderNodeMapRange'); r.inputs[1].default_value = near; r.inputs[2].default_value = far; r.inputs[4].default_value = most; n.links.new(d.outputs['View Z Depth'], r.inputs[0]); x = n.nodes.new('ShaderNodeMixShader'); n.links.new(r.outputs[0], x.inputs[0]); n.links.new(b.outputs[0], x.inputs[1]); n.links.new(e.outputs[0], x.inputs[2]); n.links.new(x.outputs[0], n.nodes['Material Output'].inputs[0]); return m
RX, RY = 3.3, 5.0
def wall(a, z, seed=0):  # a point on the wall of the way: a turns around, z leads into the deep
    x, y = math.sin(a), math.cos(a); k = 1 + .22 * noise.noise(Vector((x * 1.6 + seed, y * 1.6, z * .28))) + .1 * noise.noise(Vector((x * 4, y * 4 + seed, z * .9))); k *= 1 - .012 * -z; return Vector((x * RX * k, y * RY * k, z))
def way(m, seed):
    b = bmesh.new(); random.seed(seed); A, Z = 46, 40; g = [[b.verts.new(wall((i + (j % 2) * .5 + random.uniform(-.25, .25)) * 2 * pi / A, 7 - j * 1.05 + random.uniform(-.3, .3), seed)) for i in range(A)] for j in range(Z)]
    for j in range(Z - 1):
        for i in range(A):
            p, q, r, s = g[j][i], g[j][(i + 1) % A], g[j + 1][i], g[j + 1][(i + 1) % A]
            for f in (((p, q, r), (q, s, r)) if j % 2 == 0 else ((p, q, s), (p, s, r))): b.faces.new(f)
    bmesh.ops.recalc_face_normals(b, faces=b.faces); bmesh.ops.reverse_faces(b, faces=b.faces); o = add('way', b, m, .09, 3); return o
def place(o, a, z, out=.0, lean=0, turn=0, s=1):  # stands on the wall and points inwards
    p = wall(a, z, SEED); up = Vector((-math.sin(a), -math.cos(a) * 1.0, lean)).normalized(); side = up.cross(Vector((0, 0, 1))).normalized(); o.matrix_world = Matrix.Translation(p - up * out) @ Matrix((side, up, side.cross(up))).transposed().to_4x4() @ Matrix.Rotation(turn, 4, 'Y') @ Matrix.Scale(s, 4)
SEED = 1; END = '#ffffff'
def spots(n, low=.75, zs=(1.5, -16)):  # mostly at the bottom and at the top, where the board leaves room
    for i in range(n): d = random.random(); base = pi if random.random() < low else 0; yield base + random.gauss(0, .62), zs[0] + (zs[1] - zs[0]) * d ** 1.2
def shard(m, r, L): return add('shard', hull([(x * r, y, z * r) for x, z in poly(6, 1, random.random()) for y in (-.4, L * .78)] + [(random.uniform(-.2, .2) * r, L, random.uniform(-.2, .2) * r)]), m, .03 * r / .3, 3)
def crystals(c, fog):
    m = fogged('crystal', c, fog, .1, trans=.25, coat=1, glow=.1, near=11, far=36)
    for a, z in spots(12, .62):
        for i in range(random.randint(3, 6)): r = random.uniform(.1, .25); o = shard(m, r, r * random.uniform(4.5, 8.5)); place(o, a + random.gauss(0, .07), z + random.gauss(0, .35), .1, random.uniform(-.3, .7), 0, 1); o.matrix_world = o.matrix_world @ Matrix.Rotation(random.gauss(0, .4), 4, 'Z') @ Matrix.Rotation(random.gauss(0, .3), 4, 'X')
def lathe(profile, m, n=28):
    b = bmesh.new(); v = [[b.verts.new((r * math.cos(p * 2 * pi / n), y, r * math.sin(p * 2 * pi / n))) for r, y in profile] for p in range(n)]
    for p in range(n):
        for i in range(len(profile) - 1): b.faces.new((v[p][i], v[p][i + 1], v[(p + 1) % n][i + 1], v[(p + 1) % n][i]))
    bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-4); bmesh.ops.recalc_face_normals(b, faces=b.faces); return add('lathe', b, m)
def mushrooms(c, fog):
    cap = fogged('cap', c, fog, .3, glow=.2, coat=.8, near=8, far=32); st = fogged('stem', '#ffeeda', fog, .5, glow=.12, near=8, far=32); dot = fogged('dot', '#fff6e0', fog, .4, glow=.7, near=8, far=32)
    for a, z in spots(17, .8):
        for i in range(random.randint(1, 3)):
            s = random.uniform(.35, 1.0); da, dz, ln = random.gauss(0, .1), random.gauss(0, .4), random.uniform(-.1, .5); L = random.uniform(.9, 1.7)
            o1 = lathe([(.2, -.3), (.13, .2), (.11, L * .7), (.15, L)], st); o2 = lathe([(0, L + .42), (.25, L + .39), (.5, L + .25), (.66, L + .02), (.64, L - .08), (.5, L - .05), (.1, L)], cap)
            for o in (o1, o2): place(o, a + da, z + dz, .05, ln, 0, s)
            for k in range(6): q = k * 1.05 + a; b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=2, radius=.07); o = add('d', b, dot); place(o, a + da, z + dz, .05, ln, 0, s); o.matrix_world = o.matrix_world @ Matrix.Translation((math.cos(q) * .42, L + .3, math.sin(q) * .42))
def ferns(c, fog):
    m = fogged('leaf', c, fog, .45, coat=.5, glow=.05, near=8, far=32)
    for a, z in spots(20, .62):
        n = random.randint(6, 9); s = random.uniform(.8, 1.7); up = random.uniform(-.1, .4)
        for i in range(n):
            b = bmesh.new(); L = random.uniform(.9, 1.4); prev = None
            for k in range(9): t = k / 8; w = .17 * math.sin(pi * min(1, t * .93 + .07)) ** .8; y = t * L * (1 - .28 * t * t); d = t * t * L * .7; row = [b.verts.new((-w, y + .04, d)), b.verts.new((0, y, d)), b.verts.new((w, y + .04, d))]; prev and [b.faces.new((prev[j], prev[j + 1], row[j + 1], row[j])) for j in (0, 1)]; prev = row
            o = add('leaf', b, m); place(o, a, z, .05, up, i * 2 * pi / n + random.random(), s)
def icicles(c, fog):
    m = fogged('icicle', c, fog, .06, trans=.4, coat=1, glow=.08, near=9, far=34)
    for a, z in spots(60, .4): r = random.uniform(.1, .26); o = lathe([(r * 1.5, -.3), (r, .1), (r * .6, r * 4), (r * .3, r * 7), (0, r * 9.5)], m, 14); place(o, a, z, .1, random.uniform(-.1, .3)); o.matrix_world = o.matrix_world @ Matrix.Rotation(random.gauss(0, .15), 4, 'Z')
def lava(c, fog):
    b = bmesh.new(); bmesh.ops.create_grid(b, x_segments=30, y_segments=80, size=1); 
    for v in b.verts: x, y, _ = v.co; v.co = Vector((x * 1.5 + .7 * math.sin(y * 5), -4.0 + .06 * noise.noise(Vector((x * 4, y * 20, 0))), y * 17 - 9))
    m = bpy.data.materials.new('lava'); m.use_nodes = True; n = m.node_tree; e = n.nodes.new('ShaderNodeEmission'); t = n.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = 1.6; r = n.nodes.new('ShaderNodeValToRGB'); q = r.color_ramp.elements; q[0].position = .38; q[0].color = lin('#c22800'); q[1].position = .62; q[1].color = lin('#ffd040'); n.links.new(n.nodes.new('ShaderNodeTexCoord').outputs['Object'], t.inputs[0]); n.links.new(t.outputs[0], r.inputs[0]); n.links.new(r.outputs[0], e.inputs[0]); e.inputs[1].default_value = 1.5; n.links.new(e.outputs[0], n.nodes['Material Output'].inputs[0]); add('lava', b, m)
def columns(c, fog):
    m = fogged('stone', c, fog, .6, near=7, far=28, bump=(6, .3))
    for i in range(6):
        z = 0 - i * 3.4
        for q in (-1, 1):
            o = lathe([(0, -5.5), (.62, -5.5), (.62, -4.6), (.5, -4.5), (.42, -4.3)] + [(.4 - .0 * k, -4.2 + k * .8) for k in range(11)] + [(.42, 4.0), (.55, 4.2), (.66, 4.35), (.66, 5.8), (0, 5.8)], m, 20); o.location = (q * (2.75 - i * .03), 0, z)
        b = bmesh.new(); bmesh.ops.create_cube(b, size=1); bmesh.ops.scale(b, vec=(6.6, .8, .9), verts=b.verts); o = add('beam', b, m, .1, 3); o.location = (0, 4.55, z)
def corals(c, fog):
    m = fogged('coral', c, fog, .5, glow=.06, near=9, far=32)
    def twig(a, z, L, r, tz, tx, base, s):
        o = lathe([(r, -.1), (r * .85, L * .5), (r * .8, L * .92), (r * .5, L), (0, L * 1.04)], m, 12); place(o, a, z, .05, .2, 0, s); o.matrix_world = o.matrix_world @ base @ Matrix.Rotation(tz, 4, 'Z') @ Matrix.Rotation(tx, 4, 'X'); return base @ Matrix.Rotation(tz, 4, 'Z') @ Matrix.Rotation(tx, 4, 'X') @ Matrix.Translation((0, L * .9, 0))
    for a, z in spots(16, .85):
        s = random.uniform(.8, 1.5); lv = [Matrix()]
        for L, r, k in ((.5, .12, 3), (.42, .095, 2), (.34, .07, 2)): lv = [twig(a, z, L, r, random.uniform(-.75, .75), random.uniform(-.6, .6), b, s) for b in lv for _ in range(k)]
def treasure(c, fog):
    m = mat('coin', c, .2, metal=1); g = [mat('j', q, .05, trans=.5, coat=1, glow=q, glows=.4) for q in ('#ff2347', '#1f8cff', '#1fce4c', '#b53cff')]
    for i in range(420):
        x = random.gauss(0, 1.6); z = random.uniform(-9, 2.6); y = -4.15 + .9 * math.exp(-((abs(x) - 1.9) / .8) ** 2) + random.uniform(-.1, .15); b = bmesh.new()
        if i % 14: bmesh.ops.create_cone(b, cap_ends=True, segments=20, radius1=.2, radius2=.2, depth=.06); o = add('coin', b, m, .015, 2)
        else: o = add('jewel', hull([(px, y_, pz) for px, pz in poly(8, .22) for y_ in (0,)] + [(px, .12, pz) for px, pz in poly(8, .13)] + [(0, -.22, 0)]), random.choice(g), .01, 2)
        o.location = (x, y, z); o.rotation_euler = (pi / 2 + random.gauss(0, .5), random.gauss(0, .5), random.random() * 6)
def sky_(c, fog):
    random.seed(4)
    for i in range(130): b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=2, radius=random.choice((.02, .03, .05))); a = random.random() * 7; o = add('star', b, mat('st', '#ffffff', .5, glow=random.choice(('#ffffff', '#ffe9b0', '#b0d0ff')), glows=3)); r = random.random() ** .5; o.location = (math.sin(a) * r * 2.4, math.cos(a) * r * 4, random.uniform(-26, -8))
def world(n, samples):
    global SEED, END; rock, fog, end, top, things = WORLDS[n]; END = end; SEED = list(WORLDS).index(n) + 1; random.seed(SEED * 7); s = stage(W / 100, H / 100, 100, samples, world=fog, strength=.1, lights=False); s.render.film_transparent = False; s.cycles.max_bounces = 6
    s.cycles.use_adaptive_sampling = True; s.cycles.adaptive_threshold = .06; k = s.camera.data; k.type = 'PERSP'; k.sensor_fit = 'VERTICAL'; k.angle = 1.12; s.camera.location = (0, .1, 8.2); way(fogged('rock', rock, fog, .55, near=9, far=30, coat=.4, bump=(1.2, .6)), SEED)
    b = bmesh.new(); bmesh.ops.create_circle(b, cap_ends=True, segments=48, radius=6); o = add('end', b, fogged('end', end, end, glow=1, near=0, far=1, most=1)); o.location = (0, 0, -31)
    light((0, 1, -18), (4, 5), 420, end, (0, -.5, 8)); light((-1.6, 4, 6.5), (2, 1.5), 900, top, (.3, -1.5, 0)); light((1.5, -3.5, 7), (3, 2), 60, fog, (0, -3, -2)); light((0, 3.4, -5), (3, 3), 200, top, (0, -4, -6))
    for i, t in enumerate(things): k, c = t.split(':'); random.seed(SEED * 31 + i); {'sky': sky_}.get(k, globals().get(k))(c, fog)
    return s
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for n in sys.argv[2:] or WORLDS:
        s = world(n, int(os.environ.get('S', 96))); s.render.resolution_percentage = int(os.environ.get('Z', 100)); shoot(s, f'{out}/{n}.png')
