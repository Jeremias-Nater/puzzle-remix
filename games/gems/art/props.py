# Everything on the board but the gems: python props.py <out folder> [names]
import sys, os, random; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from studio import *; from gems import poly, SKY
from mathutils import Matrix, noise
P = {}
def prop(f): P[f.__name__] = f; return f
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
def lathe(profile, m, n=64, tilt=0, loc=(0, 0, 0)):  # turned around the upright axis y; profile: (radius, height)
    b = bmesh.new(); v = [[b.verts.new((r * math.cos(p * 2 * pi / n), y, r * math.sin(p * 2 * pi / n))) for r, y in profile] for p in range(n)]
    for p in range(n):
        for i in range(len(profile) - 1): b.faces.new((v[p][i], v[p][i + 1], v[(p + 1) % n][i + 1], v[(p + 1) % n][i]))
    bmesh.ops.remove_doubles(b, verts=b.verts, dist=1e-4); bmesh.ops.recalc_face_normals(b, faces=b.faces); o = add('lathe', b, m); o.rotation_euler = (tilt, 0, 0); o.location = loc; return o
def jewel(r, loc, c, squash=.7): return ball(r, loc, mat('jewel', c, .04, trans=.55, ior=1.5, coat=1, glow=c, glows=.35), (1, 1, squash))
def square(w, c=.22, n=5):  # a square with round corners
    o = []
    for q in range(4):
        cx, cy = [(1, 1), (1, -1), (-1, -1), (-1, 1)][q]
        for i in range(n): a = pi / 2 * (i / (n - 1)) + q * pi / 2; o.append((cx * (w - c) + math.sin(a) * c, cy * (w - c) + math.cos(a) * c))
    return o
@prop
def arrow():  # points to the right, sits at the side of a gem
    slab([(-.26, .52), (.0, .46), (.34, 0), (.0, -.46), (-.26, -.52), (-.02, 0)], .2, gold('#ffc23c'), 0, .07)
    slab([(-.1, .3), (.02, .28), (.2, 0), (.02, -.28), (-.1, -.3), (.06, 0)], .06, mat('w', '#ffffff', .2, glow='#fff3c0', glows=.9), .2, .02)
@prop
def ring():
    g = gold('#ffb52e'); torus(.92, .13, g)
    for i in range(8): a = i * pi / 4 + pi / 8; ball(.13, (math.sin(a) * .93, math.cos(a) * .93, .1), gold('#ffd766', .1), sub=3)
    for i in range(4): a = i * pi / 2; jewel(.15, (math.sin(a) * .93, math.cos(a) * .93, .1), '#ff3b5c')
@prop
def wing():  # the right one; the left one is the same in a mirror
    for (o, z) in (([(0, .1), (.22, .55), (.6, .86), (.92, .84), (1.0, .56), (.84, .22), (.45, 0), (0, -.02)], .05), ([(0, 0), (.42, -.04), (.74, -.2), (.8, -.46), (.6, -.66), (.34, -.56), (.1, -.24)], 0)):
        w = mat('wing', '#d8f6ff', .08, trans=.75, ior=1.25, coat=1, glow='#8fdcff', glows=.12); s = slab(o, .06, w, z, .028); s.modifiers['b'].segments = 3
        c = (sum(p[0] for p in o) / len(o), sum(p[1] for p in o) / len(o)); slab([(c[0] + (x - c[0]) * .55, c[1] + (y - c[1]) * .55) for x, y in o], .04, mat('in', '#ffffff', .2, glow='#ffe9a0', glows=.25), z + .06, .018)
@prop
def star():  # the stone that takes away a colour: colours come in develop
    m = mat('star', '#ffffff', .02, trans=1, ior=1.7, glow='#ffffff', glows=.06); o = [(math.sin(i * pi / 8) * (1.06 if i % 2 == 0 else .84), math.cos(i * pi / 8) * (1.06 if i % 2 == 0 else .84)) for i in range(16)]
    P = [(x, y, z) for x, y in o for z in (-.08, .08)] + [(x * .52, y * .52, .56) for x, y in o[::2]] + [(x * .97, y * .97, .34) for x, y in [(p[0] * .82, p[1] * .82) for p in o[1::2]]] + [(0, 0, -.85)]
    add('star', hull(P), m, .035, 4, above=-.09)
STONE = ['#8d86a8', '#a39bc0']
def rock(seed, r=.97, c='#8b8078', cuts=26, flat=.72):
    random.seed(seed); pts = []
    for i in range(cuts): a = random.random() * 2 * pi; z = random.uniform(-.2, 1); q = (1 - max(0, z) ** 2.4 * .42); x, y = math.sin(a) * q, math.cos(a) * q; k = 1 / max(abs(x), abs(y), .78) * .5 + .5; pts.append((x * r * k, y * r * k, z * flat))
    b = hull(pts); return add('rock', b, mat('rock', c, .55, coat=.35, bump=(5, .5)), .07, 4)
@prop
def rock1(): rock(5)
@prop
def rock2(): rock(11, c='#6e6a72'); [jewel_shard(x, y, a, s) for x, y, a, s in ((-.42, .3, .5, .34), (.38, -.35, -2.3, .38), (.45, .42, -.7, .24))]
def jewel_shard(x, y, a, s, c='#45e6ff'):
    o = add('shard', hull([(px * s * .45, (py - .2) * s, pz * s * .45) for px, pz in poly(6) for py in (0, .8)] + [(0, 1.1 * s, 0)]), mat('shard', c, .05, trans=.4, coat=1, glow=c, glows=.7), .02, 2); o.location = (x, y, .55); o.rotation_euler = (.75, 0, a); return o
@prop
def rock3():
    rock(23, c='#544c50'); g = gold('#e8a02a', .25)
    for a in (pi / 4, -pi / 4): b = slab([(x * 1.28, y * .15) for x, y in ((-1, 1), (1, 1), (1, -1), (-1, -1))], .1, g, .62, .04); b.rotation_euler = (0, 0, a)
    ball(.27, (0, 0, .74), gold('#ffd766', .12), (1, 1, .6)); jewel(.15, (0, 0, .9), '#ff3b5c')
def frost(n, op):
    m = mat('ice', '#c4ecff', .06, trans=1, ior=1.18, coat=1, glow='#8fdcff', glows=.10); slab(square(1.0, .24), .5, m, -.1, .13)
    w = mat('rime', '#f4fcff', .35, glow='#dff6ff', glows=.35); random.seed(n)
    for q in range(4):
        x, y = [(1, 1), (1, -1), (-1, -1), (-1, 1)][q]
        for i in range(5 if n == 2 else 3): ball(random.uniform(.12, .22), (x * random.uniform(.66, .84), y * random.uniform(.66, .84), .34), w, (1, 1, .5), 3, .3, i + q * 7)
    if n == 2:
        for a, L in ((.6, .9), (-.7, .85), (2.2, .75), (-2.3, .8)): k = slab([(-.05, 0), (.0, L), (.05, 0)], .05, w, .4, .012); k.rotation_euler = (0, 0, a)
@prop
def ice1(): frost(1, .2)
@prop
def ice2(): frost(2, .4)
def tile(c, cracked):
    m = mat('slab', c, .38, coat=.5, bump=(4, .25)); slab(square(1.0, .2), .3, m, -.2, .1); slab(square(.72, .16), .05, mat('in', c, .45, coat=.3, bump=(7, .3)), .1, .03)
    if not cracked: torus(.4, .055, gold('#ffcf5a', .2), (0, 0, .17)); [slab(o, .06, gold('#ffcf5a', .2), .15, .02) for o in ([(0, .3), (.09, .09), (.3, 0), (.09, -.09), (0, -.3), (-.09, -.09), (-.3, 0), (-.09, .09)],)]
@prop
def slab1(): tile('#a98254', True)
@prop
def slab2(): tile('#8a5a30', False)
@prop
def crown():
    g = gold('#ffb930', .16); lathe([(.70, -.62), (.78, -.6), (.80, -.5), (.76, -.42), (.79, -.34), (.72, -.3), (.62, -.32), (.60, -.6), (.70, -.62)], g, tilt=.42)
    for i in range(9):
        a = i * 2 * pi / 9; x, z = math.sin(a), math.cos(a); k = add('spike', hull([(x * .74 + math.cos(a) * d * .25, -.32, z * .74 - math.sin(a) * d * .25) for d in (-1, 1)] + [(x * .64 + math.cos(a) * d * .25, -.32, z * .64 - math.sin(a) * d * .25) for d in (-1, 1)] + [(x * .9, .42, z * .9), (x * .84, .42, z * .84)]), g, .03, 3); k.rotation_euler = (.42, 0, 0)
        b = ball(.11, (x * .88, .47, z * .88), gold('#ffe08a', .1), sub=3); b.rotation_euler = (.42, 0, 0)
    for a, c in ((-.8, '#1f8cff'), (0, '#ff2347'), (.8, '#1fce4c')): b = jewel(.15 if a else .19, (math.sin(a) * .8, -.46, math.cos(a) * .8), c); b.rotation_euler = (.42, 0, 0)
    v = ball(.62, (0, -.2, 0), mat('velvet', '#b3123e', .8, glow='#b3123e', glows=.05), (1, .72, 1)); v.rotation_euler = (.42, 0, 0)
@prop
def goblet():
    g = gold('#ffb930', .16); lathe([(0, -.95), (.5, -.95), (.52, -.88), (.2, -.78), (.1, -.6), (.17, -.5), (.1, -.4), (.14, -.3), (.5, -.14), (.66, .2), (.68, .72), (.74, .78), (.68, .82), (.6, .76), (.56, .25), (.3, -.05), (0, -.08)], g, tilt=.36)
    for q in (-1, 1): torus(.3, .06, g, (q * .72, .32, 0), .8, 1.05)
    for a, c in ((-.95, '#1fce4c'), (0, '#1f8cff'), (.95, '#b53cff')): b = jewel(.15, (math.sin(a) * .64, .3, math.cos(a) * .64), c); b.rotation_euler = (.36, 0, 0)
def shade(open_):  # a Dunkel: a drop of darkness with a wisp on top
    m = mat('dark', '#3a1d78', .3, coat=.8, glow='#6a35d8', glows=.16); b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=6, radius=1)
    for v in b.verts:
        x, y, z = v.co; t = max(0, y); up = t ** 3 * .5; k = 1 - t ** 2 * .42; wav = 1
        v.co = Vector((x * .88 * k * wav + .2 * t ** 5, y * .74 + up - .14, z * .72 * k * wav))
    add('body', b, m)
    for q in (-1, 1): ball(.2, (q * .74, -.34, .22), m, (1.05, .7, .8))
    for q in (-1, 1):
        if open_: ball(.27, (q * .31, -.04, .56), mat('eye', '#fff3b0', .1, coat=1, glow='#ffdc5c', glows=.75), (.9, 1.12, .5)); ball(.135, (q * .285, -.05, .675), mat('pupil', '#1a0833', .08, coat=1), (.95, 1.2, .4)); ball(.05, (q * .285 + .05, .035, .735), mat('dot', '#ffffff', .1, glow='#ffffff', glows=1), (1, 1, .4), 2)
        else:
            for i in range(13): a = pi + pi * i / 12; ball(.036, (q * .31 + math.cos(a) * .19, -.0 + math.sin(a) * .1, .68), mat('lid', '#ffdc5c', .3, glow='#ffdc5c', glows=.7), sub=3)
    for i in range(9): a = pi + pi * i / 8; ball(.024, (math.cos(a) * .1, -.33 + math.sin(a) * .05, .7), mat('mouth', '#ffdc5c', .4, glow='#ffc84a', glows=.4), sub=3)
@prop
def dark1(): shade(True)
@prop
def dark2(): shade(False)
def lamp(on):
    g = gold('#c98f34' if not on else '#ffb930', .25); T = .3
    lathe([(0, -.9), (.55, -.9), (.6, -.82), (.56, -.72), (.44, -.68), (0, -.68)], g, tilt=T); lathe([(0, .92), (.1, .9), (.16, .8), (.3, .7), (.58, .5), (.62, .42), (.5, .38), (0, .38)], g, tilt=T); torus(.17, .045, g, (0, .96, .22))
    lathe([(0, -.68), (.42, -.68), (.54, -.4), (.56, 0), (.5, .3), (.4, .4), (0, .4)], mat('glass', '#fff2c0' if on else '#6f7fae', .05, trans=.35 if on else .85, ior=1.2, coat=1, glow='#ffc23c' if on else None, glows=1.1), tilt=T)
    for i in range(6): a = i * pi / 3 + pi / 6; b = add('bar', hull([(math.sin(a) * r + dx * math.cos(a), y, math.cos(a) * r - dx * math.sin(a)) for r in (.55, .61) for dx in (-.03, .03) for y in (-.72, .42)]), g, .015, 2); b.rotation_euler = (T, 0, 0)
    if on: b = ball(.24, (0, -.12, .7), mat('fire', '#fffbe0', .3, glow='#fffbe8', glows=2.5), (.8, 1.35, .3))
@prop
def lamp1(): lamp(False)
@prop
def lamp2(): lamp(True)
def bit(seed, k): random.seed(seed); add('bit', hull([(random.uniform(-.8, .8) * (1 if i % 2 else k), random.uniform(-.8, .8), random.uniform(-.4, .5)) for i in range(9)]), mat('bit', '#ffffff', .04, trans=.8, ior=1.6, glow='#ffffff', glows=.15), .04, 3)
@prop
def bit1(): bit(3, .4)
@prop
def bit2(): bit(8, .7)
@prop
def chip(): rock(31, .8  , '#8b8078', 12, .6)
@prop
def hammer():
    w = slab([(-.11, -1.0), (-.13, .5), (.13, .5), (.11, -1.0)], .24, mat('wood', '#a5602c', .4, coat=.6, bump=(3, .3)), -.12, .07); w.rotation_euler = (0, 0, -.7)
    h = slab([(-.75, .28), (-.62, .74), (.62, .74), (.75, .28)], .5, mat('steel', '#c9d3ee', .2, metal=1), -.25, .1); h.rotation_euler = (0, 0, -.7); b = slab([(-.17, .22), (-.17, .8), (.17, .8), (.17, .22)], .62, gold(), -.31, .06); b.rotation_euler = (0, 0, -.7)
MATT = [(0, .02), (.35, .1), (.6, .45), (.8, 1.3), (1, 1.1)]
DIM = {'rock1': .5, 'rock2': .5, 'rock3': .5, 'chip': .5, 'slab1': .45, 'slab2': .45, 'dark1': .8, 'dark2': .8}
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for n in sys.argv[2:] or P:
        s = stage(2.4, 2.4, 130, int(os.environ.get('S', 128))); sky(s, MATT if n in DIM else SKY if n not in ('wing', 'ice1', 'ice2') else [(0, .3), (.5, .5), (.74, 1.3), (1, .7)], DIM.get(n, .7)); P[n](); shoot(s, f'{out}/{n}.png')
