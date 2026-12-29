# The places behind the board: python places.py <out folder> [names]. The board covers the middle, so what matters stands above and below
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from studio import *; from studio import _lathe; import studio, fruit, props; from props import place_box
def dull(c, r=.75, coat=0, **k): return mat('d', c, r, coat=coat, **k)
def sky(stops, z=-32):  # colours from below to above
    m = bpy.data.materials.new('sky'); m.use_nodes = True; n = m.node_tree; e = n.nodes.new('ShaderNodeEmission'); t = n.nodes.new('ShaderNodeTexCoord'); s = n.nodes.new('ShaderNodeSeparateXYZ'); r = n.nodes.new('ShaderNodeValToRGB'); q = r.color_ramp.elements
    while len(q) < len(stops): q.new(.5)
    for a, (p, c) in zip(q, stops): a.position = p; a.color = lin(c)
    n.links.new(t.outputs['Generated'], s.inputs[0]); n.links.new(s.outputs[1], r.inputs[0]); n.links.new(r.outputs[0], e.inputs[0]); n.links.new(e.outputs[0], n.nodes['Material Output'].inputs[0]); k = (17 - z) / 17
    b = bmesh.new(); b.faces.new([b.verts.new((x * 4.1 * k, y * 7.2 * k, z)) for x, y in ((-1, -1), (1, -1), (1, 1), (-1, 1))]); add('sky', b, m, smooth=False)
def sun(c='#fff2d0', e=5200, fill='#bcd8ff', f=900, at=(-7, 11, 12)): light(at, (6, 6), e, c, (0, -1, -3)); light((8, 2, 12), (6, 8), f, fill, (0, 0, -3))
def put(k, x, y, z=0, s=1, rz=0, ry=0, rx=0):  # a fruit or a thing of the board as part of the place
    studio.MARK.clear(); studio.MARK.update(o.name for o in bpy.context.collection.objects); (fruit.F.get(k) or props.P[k])(); bpy.context.view_layer.update(); M = Matrix.Translation((x, y, z)) @ Matrix.Rotation(rz, 4, 'Z') @ Matrix.Rotation(ry, 4, 'Y') @ Matrix.Rotation(rx, 4, 'X') @ Matrix.Scale(s, 4)
    for o in bpy.context.collection.objects:
        if o.type == 'MESH' and o.name not in studio.MARK: o.matrix_world = M @ o.matrix_world
def pile(names, y=-5.05, s=.95, z=1.0, seed=1):  # four behind, five in front
    r = random.Random(seed)
    for i, k in enumerate(names):
        row, q, c = (0, i, 5) if i < 5 else (1, i - 5, 4); put(k, (q - (c - 1) / 2) * 1.55 + r.uniform(-.1, .1), y - (1 - row) * 1.2 + r.uniform(-.1, .1), z + (1 - row) * 1.6, s * r.uniform(.92, 1.05), r.uniform(-.25, .25), r.uniform(-.25, .25))
hill = lambda x, y, z, rx, ry, c, rz=4, low=None, **k: ball(1, (x, y, z), skin(c, low or c, c, rough=.9, coat=0, sss=0, **k), (rx, ry, rz), 6, .05, x, 2.2)
def puff(x, y, z, s, c, n=7, seed=0, **k):
    r = random.Random(seed); m = dull(c, .8, sss=.15, **k)
    for i in range(n): a = i / (n - 1) * pi; ball(s * r.uniform(.5, .75), (x - math.cos(a) * s * 1.1, y + math.sin(a) * s * .55 + r.uniform(-.1, .1) * s, z + r.uniform(-.3, .3) * s), m, sub=4)
def tree(x, y, z, s, c, f=None, seed=0, trunk='#8a5a34', size=.17, n=13, top=None):  # f: colour of the fruit in it
    r = random.Random(seed); t = dull(trunk, .7, bump=(3, .4)); tube([(x - .16 * s, y - 7 * s, z), (x + .12 * s, y - 1.4 * s, z), (x, y + .2 * s, z)], .26 * s, t, .17 * s); [tube([(x + .06 * s, y - 1.2 * s, z), (x + q * .4 * s, y - .5 * s, z + .1), (x + q * .8 * s, y + .2 * s, z)], .12 * s, t, .06 * s) for q in (-1, 1)]; ms = [dull(c, .75, bump=(5, .6)), dull(top or c, .75, bump=(5, .6))]
    for i in range(24): a = r.random() * 7; d = r.random() ** .5 * 1.05 * s; dy = math.cos(a) * d * .8; ball(s * r.uniform(.42, .7), (x + math.sin(a) * d, y + .5 * s + dy, z + r.uniform(-.5, .5) * s), ms[dy > .1 * s], sub=4, rough=.16, seed=i, freq=3.2)
    if f: g = gloss(f, .2); [ball(size * s, (x + math.sin(i * 2.4) * (i / n) ** .5 * 1.35 * s, y + .5 * s + math.cos(i * 2.4) * (i / n) ** .5 * 1.1 * s, z + (1.25 - .5 * i / n) * s), g, sub=4) for i in range(1, n + 1)]
def fence(y, z, c, n=9): w = dull(c, .7, bump=(3, .3)); [(place_box(-4 + i, y, z, .5, 1.9, .16, w), place_box(-4 + i, y + .95, z, .34, .34, .15, w, pi / 4)) for i in range(n)]; [place_box(0, y + d, z - .15, 10, .22, .12, w) for d in (.45, -.35)]
def house(x, y, z, w, h, d, c, roof, win='#5a7fa0', glow=0, dome=False):
    m = dull(c, .85); place_box(x, y - 3, z, w, h + 6, d, m); g = mat('win', win, .3, glow=win if glow else None, glows=glow); [place_box(x + q * w * .24, y + h * .12, z + d / 2, w * .2, h * .26, .08, g) for q in (-1, 1)]; [place_box(x + q * w * .24, y + h * .12, z + d / 2 - .02, w * .28, h * .34, .08, dull('#fff6e4')) for q in (-1, 1)]
    if dome: _lathe([(math.cos(t) * w * .42, math.sin(t) * w * .45) for t in [i * pi / 24 for i in range(13)]], gloss(roof, .4), loc=(x, y + h / 2, z)); ball(w * .05, (x, y + h / 2 + w * .5, z), GOLD(), sub=3)
    else:
        b = bmesh.new(); k = w * .58; v = [b.verts.new(p) for p in ((x - k, y + h / 2, z + d * .6), (x + k, y + h / 2, z + d * .6), (x, y + h / 2 + w * .5, z + d * .6), (x - k, y + h / 2, z - d * .6), (x + k, y + h / 2, z - d * .6), (x, y + h / 2 + w * .5, z - d * .6))]; [b.faces.new([v[i] for i in f]) for f in ((0, 1, 2), (5, 4, 3), (0, 2, 5, 3), (1, 4, 5, 2), (0, 3, 4, 1))]; bmesh.ops.recalc_face_normals(b, faces=b.faces); add('roof', b, dull(roof, .8), .05, 3)
GOLD = lambda: mat('gold', '#ffb735', .25, metal=1)
def specks(n, cs, xs, ys, zs, r, seed=3, glows=0): q = random.Random(seed); ms = [mat('sp', c, .5, sss=.2, glow=c if glows else None, glows=glows) for c in cs]; [ball(q.uniform(*r), (q.uniform(*xs), q.uniform(*ys), q.uniform(*zs)), q.choice(ms), (1, .75, .6), 2) for _ in range(n)]
def flowers(n, cs, xs, ys, z, seed=5):
    q = random.Random(seed)
    for _ in range(n):
        x, y, c = q.uniform(*xs), q.uniform(*ys), gloss(q.choice(cs), .5, coat=.1); r = q.uniform(.1, .16); tube([(x, y - .5, z - .1), (x + .03, y - .2, z), (x, y, z)], .025, dull('#3f8f34'), None, 6); [ball(r * .55, (x + math.sin(k * 1.2566) * r * .75, y + math.cos(k * 1.2566) * r * .75, z), c, (1, 1, .5), 2) for k in range(5)]; ball(r * .42, (x, y, z + .05), gloss('#ffd23a'), sub=2)
S = {}
def place(f): S[f.__name__] = f; return f
@place
def orchard():  # a summer morning
    sky([(0, '#bfeaff'), (.55, '#d8f4ff'), (.7, '#fff4d0'), (1, '#4fb4f5')]); sun(e=5600); hill(-6, -4, -16, 10, 8, '#a5d86a'); hill(7, -5, -13, 10, 9, '#86c94e'); hill(-3, -8, -7, 9, 6.5, '#69b83c'); hill(5, -9, -2, 8, 5, '#58a834')
    tree(-3.4, 4.0, -5, 1.6, '#378f30', '#ff3040', 1, top='#5cb53c'); tree(3.9, 4.5, -8, 1.65, '#3f9a34', '#ff9a1a', 2, top='#68bd40'); tree(.9, 4.2, -15, 1.2, '#7cc24a', None, 3); tree(-6.4, 3.2, -14, 1.3, '#7cc24a', None, 4)
    for x, y, z, s in ((-1.2, 6.6, -14, 1.2), (4.8, 7.4, -16, 1.2)): puff(x, y, z, s, '#ffffff', glow='#ffffff', glows=.35)
    fence(-4.1, -.4, '#c08a50'); flowers(16, ['#ffffff', '#ffd1e6', '#fff0a0'], (-4, 4), (-4.9, -3.5), .4); pile(['lemon', 'strawberry', 'grape', 'orange', 'blueberry', 'pear', 'orange', 'blueberry', 'strawberry'])
@place
def blossom():  # spring
    sky([(0, '#dff3ff'), (.5, '#ffe6f2'), (.72, '#fff2f6'), (1, '#8fd0ff')]); sun('#fff0ea', 5200, '#ffd0ea'); hill(-7, -4, -16, 10, 9, '#cfe8a8'); hill(6, -5, -13, 10, 9.4, '#b2dd84'); hill(-2, -8.6, -6, 10, 6.4, '#8fce66'); hill(4, -9.6, -1, 9, 5, '#79c055')
    tree(-3.3, 4.1, -5, 1.75, '#ff94c0', None, 5, '#7a5048', top='#ffc0dc'); tree(3.9, 4.5, -8, 1.8, '#ff9ec8', None, 6, '#7a5048', top='#ffd0e4'); tree(.6, 4.0, -15, 1.4, '#ffc2dc', None, 7, '#8a6058', top='#ffe0ee'); tree(-6.6, 3.4, -15, 1.4, '#ffc2dc', None, 8, '#8a6058')
    specks(70, ['#ffb0d2', '#ffd6e8', '#ffffff'], (-4, 4), (-4, 7), (-4, 1), (.05, .1)); fence(-4.1, -.4, '#fff4ee'); flowers(26, ['#ffffff', '#ff8fbe', '#ffd23a', '#b48cff'], (-4, 4), (-4.9, -3.4), .4); pile(['pear', 'strawberry', 'lemon', 'strawberry', 'orange', 'strawberry', 'jam', 'blueberry', 'strawberry'])
@place
def coast():  # lemons above the sea
    sky([(0, '#3fb8e0'), (.52, '#8fe0f4'), (.7, '#e8fbff'), (1, '#3aa6f0')]); sun('#fff4d8', 5800, '#a8e4ff'); sea = mat('sea', '#1aa0d0', .18, coat=1, bump=(1.6, .5)); b = bmesh.new(); bmesh.ops.create_grid(b, x_segments=2, y_segments=2, size=30); bmesh.ops.scale(b, vec=(1, .5, 1), verts=b.verts); o = add('sea', b, sea); o.rotation_euler = (-pi / 2, 0, 0); o.location = (0, -2.4, -18.5); hill(0, -8.9, -4.2, 13, 7.0, '#e6cf98'); hill(-9, -3, -26, 7, 5.6, '#7fb8b0'); hill(9, -3, -24, 6, 6.4, '#8fc4a8')
    hill(6.4, -4.4, -11, 5.2, 7, '#c9b27c'); house(3.4, 2.4, -10, 2.0, 2.0, 1.6, '#fff8ea', '#2f7fd8', '#4aa0d8', dome=True); house(5.4, 3.4, -11, 2.2, 2.6, 1.6, '#ffe9d0', '#e0703a', '#4aa0d8'); house(4.4, .6, -8.6, 2.4, 1.8, 1.4, '#ffffff', '#e0703a', '#4aa0d8'); tree(-3.5, 4.2, -4, 1.6, '#3a8f3a', '#ffd81e', 9, top='#5cae42', size=.2)
    for x, y, s in ((-1.6, -.2, .5), (.9, .5, .36)): pillow([(x + a * s, y + b_ * s) for a, b_ in ((-1, 0), (1, 0), (.7, -.4), (-.7, -.4))], .2, W(), -11, .5); pillow([(x + a * s, y + b_ * s) for a, b_ in ((-.05, .1), (-.05, 1.9), (-1, .1))], .1, W('#fff4e0'), -11, .5); pillow([(x + a * s, y + b_ * s) for a, b_ in ((.08, .1), (.08, 1.6), (.8, .1))], .1, gloss('#ff7a4a'), -11, .5)
    puff(-1.0, 6.9, -16, 1.2, '#ffffff', glow='#ffffff', glows=.35); fence(-4.1, -.4, '#5fb4dc'); flowers(14, ['#ffffff', '#ff9ac4', '#ffd83a'], (-4, 4), (-4.9, -3.5), .4, 8); place_box(0, -7.2, 0, 14, .4, 6, dull('#e8a878', .8)); pile(['orange', 'lemon', 'strawberry', 'lemon', 'pear', 'lemon', 'orange', 'lemon', 'honey'])
@place
def autumn():
    sky([(0, '#ffd9a0'), (.55, '#ffe9c4'), (.72, '#fff2dc'), (1, '#8ec4e8')]); sun('#ffe0a8', 5600, '#ffc890'); hill(-6, -3, -19, 9, 9, '#d8b070'); hill(7, -4, -15, 10, 9, '#c99440'); hill(-3, -8, -7, 9, 6.6, '#b8842e'); hill(5, -9, -2, 8, 5, '#a87628')
    tree(-3.4, 4.0, -5, 1.65, '#d8501c', '#ffd23a', 11, '#6e452a', top='#f58a22'); tree(3.9, 4.5, -8, 1.7, '#e08a1a', '#d02a28', 12, '#6e452a', top='#ffba32'); tree(.8, 4.2, -15, 1.3, '#e8a040', None, 13, '#7a5236', top='#ffc858'); tree(-6.6, 3.4, -15, 1.3, '#d87a34', None, 14, '#7a5236')
    specks(46, ['#ff9a2a', '#e0541c', '#ffc83a'], (-4, 4), (-4.4, 6), (-4, 1), (.07, .13)); fence(-4.1, -.4, '#a87442')
    for x, y, z, s in ((-3.2, -3.9, .5, .75), (3.3, -3.8, .3, .85)):
        [ball(s * .55, (x + math.sin(k * pi / 4) * s * .42, y, z + math.cos(k * pi / 4) * s * .42), skin('#ff8a1a', '#e06a08', rough=.35), (.85, 1.05, .85), 4) for k in range(8)]; tube([(x, y + s * .45, z), (x + .05, y + s * .7, z), (x + .2, y + s * .85, z)], .08, dull('#5f8a2e'))
    pile(['grape', 'pear', 'blueberry', 'pear', 'orange', 'pear', 'grape', 'strawberry', 'grape'])
@place
def market():
    sky([(0, '#f6d8a8'), (.6, '#cfeeff'), (1, '#5abaf5')]); sun('#fff0d0', 5200, '#ffd8b0', 1100); hs = (('#ffd98a', '#d8603a'), ('#ff9f8a', '#a84a3a'), ('#a8dcc8', '#d8703a'), ('#fff0d8', '#c85a3a')); [house(-6 + i * 3.1, 2.3 + (i % 2) * .8, -13, 2.8, 5, 2, *hs[i % 4]) for i in range(5)]; place_box(0, -7.6, -6, 40, .4, 24, dull('#d8bc94', .9))
    w = dull('#b87a42', .7, bump=(3, .3)); [place_box(q * 3.75, 0, -1.6, .34, 14, .34, w) for q in (-1, 1)]; n = 10
    for i in range(n): c = gloss('#ee3a3a' if i % 2 else '#fff6ea', .5, coat=.2); x = -4.5 + i + .0; o = place_box(x, 5.6, -1.4, 1.0, 2.6, .12, c, 0, .03); o.rotation_euler = (-.75, 0, 0); pillow([(x + a * .5, 4.52 + b_ * .42) for a, b_ in circle(1, 32) if b_ <= .02], .06, c, -.42, .4)
    r = random.Random(2); [(tube([(x, 5.2, -2.2), (x, 4.4, -2.2), (x, 4.0, -2.2)], .02, dull('#7a4a24')), put(k, x, 3.65, -2.2, .5, .1)) for x, k in ((-2.7, 'grape'), (2.7, 'grape'))]; place_box(0, -4.35, -1.0, 9, .3, 2.6, w); place_box(0, -6.6, -.4, 9, 4.2, 1.4, dull('#c98e54', .7, bump=(3, .3)))
    for x, k in ((-2.6, 'orange'), (0, 'strawberry'), (2.6, 'lemon')): place_box(x, -3.85, -.6, 2.2, .8, 1.2, dull('#d8a062', .7, bump=(3, .3))); [put(k, x + (i - 1.5) * .52, -3.35 + (i % 2) * .12, -.4, .42, r.uniform(-.6, .6)) for i in range(4)]
    pile(['blueberry', 'grape', 'lemon', 'strawberry', 'orange', 'jam', 'pear', 'honey', 'blueberry'], -5.3)
@place
def vineyard():  # in the evening
    sky([(0, '#ffb070'), (.52, '#ffd08a'), (.7, '#ffb0a0'), (1, '#7a68c8')]); sun('#ffc88a', 5400, '#c8a0ff', 1200); ball(1.5, (-2.0, 4.6, -30), mat('su', '#fff0c0', .6, glow='#fff0b8', glows=1.4)); hill(-8, -3, -24, 10, 7.6, '#a8886a'); hill(7, -3.4, -19, 10, 8.4, '#98944c'); g = '#7a9a3a'; hill(-3, -8, -9, 11, 8, g)
    house(3.0, 4.0, -17, 2.8, 1.9, 2, '#ffe2b8', '#c8603a', '#ffd070', .5); house(4.9, 4.4, -18, 1.4, 3.4, 1.6, '#ffd8a8', '#c8603a', '#ffd070', .5); m = dull('#4a6a34', .8, bump=(6, .5)); [lathe([(0, 2.6), (.16, 2.2), (.36, 1.0), (.4, 0), (.24, -.9), (0, -1.0)], m).__setattr__('location', (x, y, z)) for x, y, z in ((-3.2, 3.4, -13), (-4.3, 3.0, -12), (.6, 4.0, -17), (6.6, 4.0, -16))]
    v = [dull('#4f8a2e', .75, bump=(6, .6)), dull('#6aa53a', .75, bump=(6, .6))]; r = random.Random(4); gp = gloss('#7a1fc8', .25)
    for row, (y, z) in enumerate(((1.2, -6.5), (-1.0, -4.5), (-3.4, -2.2))):
        [tube([(x, y - 1.6, z), (x, y - .6, z), (x, y + .5, z)], .09, dull('#7a4e2c')) for x in (-4, -2, 0, 2, 4)]
        for i in range(34): x = -4.8 + i * .29; ball(r.uniform(.3, .48), (x, y + r.uniform(-.2, .35), z + r.uniform(-.2, .25)), v[i % 2], sub=3, rough=.2, seed=i, freq=3)
        for i in range(7): x = -3.9 + i * 1.3 + r.uniform(-.2, .2); [ball(.12, (x + a, y - .45 - b_, z + .45), gp, sub=3) for a, b_ in ((-.12, 0), (.12, 0), (0, .02), (-.07, .17), (.08, .17), (0, .33))]
    pile(['orange', 'grape', 'lemon', 'grape', 'strawberry', 'grape', 'pear', 'grape', 'blueberry'])
@place
def winter():
    sky([(0, '#d8ecff'), (.55, '#eef8ff'), (.72, '#ffeef0'), (1, '#6aaef0')]); sun('#fff4e8', 4200, '#a0c8ff', 1200); hill(-6, -3, -19, 9, 9, '#c4dcf4'); hill(7, -4, -15, 10, 9.4, '#d4e8fa'); hill(-3, -8, -7, 9, 6.6, '#e4f1fd'); hill(5, -9, -2, 8, 5, '#eef7ff'); sn = dull('#f8fcff', .7, sss=.2)
    def pine(x, y, z, s):
        g = dull('#2f7a5a', .8, bump=(6, .5)); tube([(x, y - 6 * s, z), (x, y - 1 * s, z), (x, y, z)], .2 * s, dull('#6e4a34'))
        for i in range(4): h = i * .85 * s; k = (1.5 - i * .33) * s; lathe([(0, h + 1.35 * s), (k * .25, h + .95 * s), (k, h - .02 * s), (k * .8, h - .1 * s), (0, h)], g).__setattr__('location', (x, y, z)); lathe([(0, h + 1.4 * s), (k * .28, h + 1.0 * s), (k * .74, h + .38 * s), (k * .62, h + .36 * s), (0, h + .6 * s)], sn).__setattr__('location', (x, y, z + .06 * s))
    pine(-3.2, 2.6, -5, 1.05); pine(4.0, 2.4, -8, 1.25); pine(1.2, 3.0, -15, 1.0); pine(-6.4, 2.4, -14, 1.1); hill(-1, -4.6, -12, 6, 7.6, '#d6e8f8'); house(-1.6, 3.9, -13, 2.0, 1.7, 1.8, '#c87a4a', '#f4faff', '#ffd070', .8)
    specks(80, ['#ffffff'], (-4, 4), (-4, 7), (-5, 1.5), (.035, .08), glows=.4); [ball(r, (x, y, .2), sn, sub=5) for x, y, r in ((3.1, -4.0, .62), (3.1, -3.15, .45))]; [ball(.05, (3.1 + q * .15, -3.05, .62), gloss('#20242c'), sub=2) for q in (-1, 1)]; tube([(3.1, -3.18, .62), (3.12, -3.2, .85), (3.14, -3.22, 1.05)], .06, gloss('#ff8a1a'), .015); torus(.36, .09, gloss('#ee3a3a', .6), (3.1, -3.52, .2), rot=(pi / 2, 0, 0)); fence(-4.3, -.6, '#a87c5a', 8); [ball(.3, (-4 + i, -3.2, -.6), sn, (1, .4, .6), 3) for i in range(6)]
    pile(['strawberry', 'orange', 'jam', 'blueberry', 'lemon', 'orange', 'honey', 'grape', 'pear'])
@place
def night():
    sky([(0, '#3a5aa8'), (.5, '#2f4a9c'), (.72, '#20307c'), (1, '#0e1448')]); sun('#c8d8ff', 2600, '#6a80ff', 900, (6, 11, 12)); light((-3, -3, 5), (3, 3), 260, '#ffc070', (0, -5, 0)); ball(1.3, (2.2, 5.9, -20), mat('mo', '#fff4cc', .6, glow='#fff0c0', glows=1.3)); q = random.Random(6); st = mat('st', '#ffffff', .5, glow='#fff6d8', glows=2.4); [ball(q.choice((.04, .06, .09)), (q.uniform(-9, 9), q.uniform(2, 15), -24), st, sub=2) for _ in range(90)]
    hill(-6, -4, -16, 10, 8, '#3c6a8a'); hill(7, -5, -13, 10, 9, '#356078'); hill(-3, -8, -7, 9, 6.5, '#2f6a5c'); hill(5, -9, -2, 8, 5, '#2a5e4c'); tree(-3.4, 4.0, -5, 1.6, '#2a6a4a', '#ff4a50', 1, '#5a4038', top='#3a8a5a'); tree(5.0, 4.2, -9, 1.5, '#2a6a4a', '#ffa03a', 2, '#5a4038', top='#3a8a5a'); hill(1, -4.4, -12, 6, 7.6, '#36687c'); house(1.2, 4.0, -13, 2.3, 1.8, 1.8, '#a89ac0', '#6a4a7a', '#ffd070', 2.2)
    specks(40, ['#f4ff8a'], (-3.7, 3.7), (-4, 6), (-6, 1), (.04, .065), glows=3); fence(-4.1, -.4, '#6a5a6a'); put('lamp2', -3.0, -3.5, .3, .8); put('dark1', 2.9, -3.7, .3, .8); pile(['blueberry', 'pear', 'orange', 'grape', 'lemon', 'strawberry', 'lemon', 'pear', 'orange'])
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for n in sys.argv[2:] or S:
        studio.MARK.clear(); s = stage(7.2, 12.8, 100, int(os.environ.get('S', 48)), strength=.9, lights=False); s.render.resolution_percentage = int(os.environ.get('Z', 100)); s.render.film_transparent = False; s.cycles.max_bounces = 6; k = s.camera.data; k.type = 'PERSP'; k.sensor_fit = 'VERTICAL'; k.angle = 2 * math.atan(6.8 / 17); s.camera.location = (0, 0, 17); s.render.threads_mode = 'FIXED'; s.render.threads = int(os.environ.get('T', 1)); s.cycles.use_adaptive_sampling = True; s.cycles.adaptive_threshold = .05
        S[n](); shoot(s, f'{out}/{n}.png')
