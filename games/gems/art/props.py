# Everything on the board but the fruit: python props.py <out folder> [names]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from studio import *; from fruit import LEAF, leaf, stalk
P = {}
def prop(f): P[f.__name__] = f; return f
WOOD = lambda c='#c98a4a', low=None: skin(c, low or '#a86a34', '#dba262', rough=.5, coat=.25, sss=0, bump=(4, .35))
IRON = lambda: mat('iron', '#8f9db8', .3, metal=.85, coat=.4)
@prop
def arrow():  # points to the right, sits at the side of a fruit
    pillow(curve([(-.3, .5), (-.06, .5), (.36, .06), (.36, -.06), (-.06, -.5), (-.3, -.5), (-.22, -.3), (.0, 0), (-.22, .3)], 5), .2, gloss('#ffffff', .15, glow='#fff2b0', glows=.35), 0, .55, c=(.12, 0)); pillow(curve([(-.42, .62), (-.02, .63), (.5, .1), (.5, -.1), (-.02, -.63), (-.42, -.62), (-.34, -.34), (-.12, 0), (-.34, .34)], 5), .1, gloss('#ff8f1a', .2), -.08, .55, c=(.1, 0))
@prop
def ring():  # a wreath of twigs with leaves and blossoms
    m = WOOD('#9a6232', '#7a4a24')
    for k in range(3): pts = [(math.sin(a) * (.88 + .06 * math.sin(a * 5 + k * 2.1)), math.cos(a) * (.88 + .06 * math.sin(a * 5 + k * 2.1)), .07 * math.cos(a * 5 + k * 2.1)) for a in [i * 2 * pi / 40 for i in range(41)]]; tube(pts, .06, m, None, 10)
    l = LEAF()
    for i in range(16): a = i * pi / 8 + .2; leaf(a + (1.0 if i % 2 else 2.1), .3, .1, (math.sin(a) * .88, math.cos(a) * .88), .06, l)
    for i in range(4):
        a = i * pi / 2 + .1; c = V((math.sin(a) * .9, math.cos(a) * .9)); [pillow([(c.x + math.sin(b) * .1 + x * .085, c.y + math.cos(b) * .1 + y * .085) for x, y in circle(1, 20)], .07, gloss('#fff2f7', .35, sss=.1), .13, .7) for b in [q * 2 * pi / 5 + i for q in range(5)]]; ball(.055, (c.x, c.y, .21), gloss('#ffc21e', .3), sub=3)
@prop
def wing():  # of a butterfly, the right one; the left one is the same in a mirror
    for o, z, c, d in (([(0, -.02), (.12, -.34), (.34, -.62), (.62, -.6), (.7, -.34), (.5, -.06)], -.03, '#ff9ad0', '#fff0f8'), ([(0, .02), (.12, .5), (.46, .86), (.86, .9), (.98, .6), (.8, .22), (.44, .0)], .02, '#ff6fb4', '#ffe0f0')):
        o = curve(o, 6); c_ = (sum(p[0] for p in o) / len(o), sum(p[1] for p in o) / len(o)); s = lambda k: [(c_[0] + (x - c_[0]) * k, c_[1] + (y - c_[1]) * k) for x, y in o]; pillow(o, .06, gloss('#7a2a6a', .3), z, .6); pillow(s(.86), .05, gloss(c, .25, glow=c, glows=.1), z + .045, .6); pillow(s(.46), .04, gloss(d, .3), z + .09, .7)
@prop
def star():  # the rainbow blossom that takes away a kind
    for k, (n, R, w, z, lift) in enumerate(((6, 1.02, .46, 0, -.12), )):
        for i, c in enumerate((('#ff2a48', '#c80828'), ('#ff8a1a', '#e05c00'), ('#ffd91e', '#f0a800'), ('#5ccc2a', '#2a9a1c'), ('#3a7dff', '#1a4ad8'), ('#a53cf2', '#7014c0'))):
            a = i * pi / 3; o = curve([(0, .06), (w * .62, .36), (w * 1.02, .72), (w * .62, 1.02), (0, .94), (-w * .62, 1.02), (-w * 1.02, .72), (-w * .62, .36)], 6); q = pillow([(x * .98, y * R) for x, y in o], .13, skin(c[0], c[1], '#ffffff' if 0 else c[0], rough=.22, sss=.15), .0, .75, c=(0, .62), fold=lambda t, r: .1 * r * r - .04); q.matrix_world = Matrix.Rotation(-a, 4, 'Z') @ Matrix.Rotation(-lift, 4, 'X') @ Matrix.Translation((0, 0, .01 * (i % 2)))
            t = tube([(0, .3, .13), (0, .52, .15), (0, .74, .15)], .022, gloss('#ffffff', .3, glow='#ffffff', glows=.2), .008, 8); t.matrix_world = q.matrix_world
    ball(.3, (0, 0, .13), gloss('#ffc81e', .25, sss=.1, glow='#ffb000', glows=.15), (1, 1, .62)); random.seed(2)
    for i in range(26): r = .27 * ((i + .5) / 26) ** .5; a = i * 2.4; ball(.036, (math.sin(a) * r, math.cos(a) * r, .13 + .19 * (1 - (r / .3) ** 2) ** .5), gloss('#ff9a12', .3), sub=2)
def crate(state):  # 1: boards that are giving way, 2: a crate, 3: with iron bands
    b = WOOD('#b67a3e' if state < 3 else '#9a6232', '#8f5a2a'); w = [WOOD('#d79a58', '#b87a3e'), WOOD('#c98a4a'), WOOD('#dda766', '#c08444')]; box = lambda x, y, z, sx, sy, sz, m, rz=0, bev=.045: place_box(x, y, z, sx, sy, sz, m, rz, bev)
    box(0, 0, -.1, 1.84, 1.84, .5, mat('in', '#5a3418', .8, coat=0))
    if state == 1:
        for i, (y, rz, x) in enumerate(((.62, .03, 0), (.2, -.08, -.03), (-.22, .1, .04), (-.64, -.02, 0))): box(x, y, .2, 1.74, .33, .12, w[i % 3], rz)
        pillow([(.42 + x * .15, .0 + y * .09) for x, y in circle(1, 24)], .05, mat('hole', '#3a1e0e', .9, coat=0), .25, .5)
    else: [box(0, .63 - i * .42, .2, 1.74, .37, .12, w[i % 3]) for i in range(4)]
    for q in (-1, 1): box(q * .8, 0, .28, .3, 1.9, .16, b); box(0, q * .8, .3, 1.9, .3, .16, b)
    if state == 2: box(0, 0, .3, 1.95, .27, .1, b, .78)
    if state == 3:
        i_ = IRON(); [box(0, 0, .4, 2.3, .26, .1, i_, a, .03) for a in (.785, -.785)]; [ball(.075, (x, y, .47), mat('nail', '#d8e0f0', .2, metal=.8), (1, 1, .6), 3) for x, y in ((.62, .62), (-.62, .62), (.62, -.62), (-.62, -.62))]; ball(.25, (0, 0, .45), i_, (1, 1, .45)); ball(.1, (0, 0, .55), mat('nail', '#d8e0f0', .2, metal=.8), (1, 1, .6), 3)
    for x in (-.8, .8):
        for y in (-.8, .8): state < 3 and ball(.05, (x, y, .4), IRON(), (1, 1, .6), 3)
def place_box(x, y, z, sx, sy, sz, m, rz=0, bev=.045):
    b = bmesh.new(); bmesh.ops.create_cube(b, size=1); bmesh.ops.scale(b, vec=(sx, sy, sz), verts=b.verts); o = add('box', b, m, bev, 3); o.location = (x, y, z); o.rotation_euler = (0, 0, rz); return o
@prop
def rock1(): crate(1)
@prop
def rock2(): crate(2)
@prop
def rock3(): crate(3)
def frost(n):  # a block of ice; the frost on it comes in develop
    slab(square(1.02, .26), .5, mat('ice', '#c4ecff', .06, trans=1, ior=1.18, coat=1, glow='#8fdcff', glows=.10), -.1, .17)
@prop
def ice1(): frost(1)
@prop
def ice2(): frost(2)
def bed(full):  # a garden bed under a fruit: grass around it and young leaves, or already picked
    grass = skin('#3f8f34' if full else '#6f8a48', '#2f7428' if full else '#5c743c', rough=.8, coat=0, sss=0, bump=(14, .8)); random.seed(3); slab(square(1.0, .24), .26, grass, -.2, .1); soil = lambda k: skin('#6f4426' if full else '#a3805c', '#5a351c' if full else '#8c6a48', rough=.95, coat=0, sss=0, bump=(9, .9))
    slab(square(.8, .2), .1, soil(0), .0, .04); [pillow([(x * .7, y * .13 + .5 - i * .34) for x, y in curve(square(1, .8), 2)], .09, soil(1), .07, .7) for i in range(4)]
    if full:
        l = LEAF()
        for x in (-.66, .66):
            for y in (-.66, .66): [leaf(a + x, .33, .12, (x, y), .14, l) for a in (0, 2.1, 4.2)]
@prop
def slab1(): bed(False)
@prop
def slab2(): bed(True)
def jar(c, glow, cloth, dot):
    lathe([(0, -.92), (.5, -.92), (.68, -.84), (.72, -.6), (.72, .1), (.68, .28), (.52, .38), (0, .38)], mat('jam', c, .06, trans=.3, ior=1.35, coat=1, glow=glow, glows=.3)); b = bmesh.new(); n = 96; R = []
    for r, y, k in ((.001, .66, 0), (.4, .66, 0), (.56, .62, 0), (.6, .5, 0), (.6, .4, .02), (.7, .28, .07), (.8, .14, .1)): R.append([b.verts.new((math.sin(i * 2 * pi / n) * (r + k * math.cos(i * 2 * pi / n * 12)), y - .03 * k * 10 * math.cos(i * 2 * pi / n * 12) * .3, math.cos(i * 2 * pi / n) * (r + k * math.cos(i * 2 * pi / n * 12)))) for i in range(n)])
    for i in range(len(R) - 1):
        for j in range(n): b.faces.new((R[i][j], R[i][(j + 1) % n], R[i + 1][(j + 1) % n], R[i + 1][j]))
    bmesh.ops.recalc_face_normals(b, faces=b.faces); m = gloss(cloth, .6, coat=.1); t = m.node_tree; k = t.nodes.new('ShaderNodeTexChecker'); k.inputs['Scale'].default_value = 7; k.inputs[1].default_value = lin(cloth); k.inputs[2].default_value = lin(dot); t.links.new(t.nodes.new('ShaderNodeTexCoord').outputs['Object'], k.inputs[0]); t.links.new(k.outputs[0], t.nodes['Principled BSDF'].inputs['Base Color']); add('cloth', b, m, sub=1)
    torus(.61, .05, gloss('#fff2d0', .4), (0, .42, 0), rot=(pi / 2, 0, 0)); lab = pillow([(x * .4, y * .29) for x, y in curve(square(1, .4), 3)], .05, gloss('#fff6e0', .5, coat=.2), .0, .4); lab.location = (0, -.32, .7)
@prop
def jam():  # strawberry jam
    jar('#e00a2a', '#ff1030', '#e8344e', '#fff4ee'); h = pillow([(x * .16, y * .16) for x, y in curve([(0, .62), (.3, .9), (.72, .86), (.98, .5), (.82, .02), (.42, -.5), (0, -.9), (-.42, -.5), (-.82, .02), (-.98, .5), (-.72, .86), (-.3, .9)], 5)], .05, gloss('#f0203c', .25), 0, .7); h.location = (0, -.33, .75); turnall(rx=.26, move=(0, .1, 0))
@prop
def honey():  # honey
    jar('#ffab14', '#ff9a00', '#3f8fe0', '#f4faff'); h = pillow([(x * .17, y * .17) for x, y in poly(6, 1)], .05, gloss('#ffb81e', .25), 0, .5); h.location = (0, -.32, .75); turnall(rx=.26, move=(0, .1, 0))
def mole(open_):  # digs itself up between the fruit
    fur = skin('#6a5560', '#4e3c4a', '#866e78', rough=.6, coat=.15, sss=.05); pink = gloss('#ff9db4', .3, sss=.15); earth = skin('#7a4a28', '#5e361c', '#94603a', rough=.95, coat=0, sss=0, bump=(7, .9)); random.seed(6)
    lathe([(0, .82), (.3, .78), (.56, .6), (.7, .28), (.76, -.1), (.78, -.5), (.7, -.8), (0, -.8)], fur); ball(.36, (0, .06, .6), skin('#b89aa0', '#a5858e', '#c8aeb2', rough=.5, coat=.2), (1.15, .8, .75)); ball(.16, (0, .2, .9), gloss('#ff6f92', .12, sss=.15), (1.15, .85, .8)); [ball(.13, (q * .56, .56, .12), pink, (1, 1, .6)) for q in (-1, 1)]
    for q in (-1, 1):
        if open_: ball(.15, (q * .27, .42, .54), W(), (.95, 1.12, .6)); ball(.09, (q * .25, .41, .64), gloss('#1c1018', .08), (1, 1.15, .5), 3); ball(.034, (q * .25 + .03, .45, .69), mat('w', '#ffffff', .2, glow='#ffffff', glows=1), sub=2)
        else: tube([(q * .27 - .12, .4, .62), (q * .27, .36, .67), (q * .27 + .12, .4, .62)], .03, gloss('#2a161e', .4))
        ball(.2, (q * .62, -.42, .5), pink, (1.1, .95, .6)); [tube([(q * .62 + d * .13, -.5, .58), (q * .62 + d * .17, -.68, .62)], .052, gloss('#ffe6ea', .3), .03) for d in (-1, 0, 1)]
    smile(0, -.06, .87, .11, '#5a2634', .022); pillow(curve([(-.075, -.115), (.075, -.115), (.07, -.24), (-.07, -.24)], 5), .04, W(), .82, .6)
    for i in range(26): a = i * 2 * pi / 26; ball(random.uniform(.15, .24), (math.sin(a) * .82, -.82 + random.uniform(-.04, .06) + .06 * math.cos(a), math.cos(a) * .5 + .2), earth, (1, .8, 1), 3, .25, i)
@prop
def dark1(): mole(True)
@prop
def dark2(): mole(False)
def flower(open_):  # a sunflower in a pot: a bud, or in full bloom
    pot = skin('#d8683a', '#b84e28', '#e88450', rough=.5, coat=.25, sss=0); g = LEAF(); st = skin('#4aa53a', '#3a8a30', rough=.4)
    lathe([(0, -1.0), (.36, -1.0), (.4, -.94), (.5, -.56), (0, -.56)], pot); lathe([(0, -.6), (.56, -.6), (.6, -.54), (.58, -.4), (.5, -.38), (.46, -.46), (0, -.46)], pot)
    if open_:
        tube([(0, -.5, 0), (.02, -.2, 0), (0, .2, -.05)], .07, st); leaf(1.45, .5, .17, (.02, -.42), .22, g); leaf(-1.45, .5, .17, (-.02, -.42), .22, g)
        for n, R, w, z, c, o in ((13, .8, .15, .0, ('#ffb400', '#ff9400'), 0), (13, .72, .14, .09, ('#ffd21e', '#ffae08'), .24)):
            for i in range(n): a = o + i * 2 * pi / n; q = pillow(curve([(0, .2), (w, .46), (w * .7, .66), (0, R), (-w * .7, .66), (-w, .46)], 5), .06, skin(c[0], c[1], '#ffe45a', rough=.3), 0, .8); q.matrix_world = Matrix.Translation((0, .28, z)) @ Matrix.Rotation(-a, 4, 'Z')
        ball(.38, (0, .28, .12), skin('#8a4a1c', '#6e3812', '#a86028', rough=.5, coat=.3, bump=(22, .5)), (1, 1, .5)); [(ball(.07, (q * .13, .33, .3), gloss('#24100a', .1), (1, 1.2, .5), 3), ball(.024, (q * .13 + .02, .36, .335), mat('w', '#ffffff', .2, glow='#ffffff', glows=1), sub=2)) for q in (-1, 1)]; smile(0, .2, .325, .1, '#24100a', .022); [ball(.05, (q * .23, .22, .27), gloss('#ff9a6a', .5), (1.2, .8, .3), 3) for q in (-1, 1)]
    else:
        tube([(0, -.5, 0), (.06, -.2, 0), (.02, .1, .02)], .075, st); leaf(1.3, .52, .18, (.05, -.38), .1, g); leaf(-1.3, .5, .17, (.0, -.4), .1, g); lathe([(0, .02), (.24, .06), (.36, .26), (.3, .52), (.14, .74), (0, .82)], skin('#e8b81e', '#58b03a', '#ffd23a', rough=.35))
        for i in range(8): a = i * pi / 4; q = pillow(curve([(0, 0), (.15, .16), (.13, .38), (0, .64), (-.13, .38), (-.15, .16)], 6), .06, skin('#4cae3a', '#3a9430', '#7ccc4a', rough=.35), 0, .8); q.matrix_world = Matrix.Translation((math.sin(a) * .16, .02, math.cos(a) * .16)) @ Matrix.Rotation(a, 4, 'Y') @ Matrix.Rotation(.38, 4, 'X') @ Matrix.Translation((0, 0, .1))
    turnall(rx=.12, move=(0, .02, 0))
@prop
def lamp1(): flower(False)
@prop
def lamp2(): flower(True)
@prop
def box():  # a painted fruit box with a round label; the game puts a small fruit on it, only that kind opens it
    w = [skin('#fff3dc', '#f0dcb8', '#ffffff', rough=.5, coat=.3, sss=0, bump=(4, .25)) for _ in range(2)]; e = gloss('#38a7a0', .4, coat=.4); place_box(0, 0, -.1, 1.84, 1.84, .5, mat('in', '#8a6a44', .8, coat=0))
    for i in range(4): place_box(0, .63 - i * .42, .2, 1.74, .38, .12, w[i % 2])
    for q in (-1, 1): place_box(q * .82, 0, .28, .27, 1.9, .16, e, 0, .06); place_box(0, q * .82, .3, 1.9, .27, .16, e, 0, .06)
    [ball(.055, (x, y, .4), gloss('#ffe08a', .3), (1, 1, .6), 3) for x in (-.82, .82) for y in (-.82, .82)]; slab(circle(.66), .08, gloss('#38a7a0', .4), .26, .03); slab(circle(.57), .08, gloss('#fffdf4', .5, coat=.2), .29, .03)
@prop
def hive():  # a straw hive with a door
    st = [skin('#f0b63a', '#d48f1e', '#ffd566', rough=.55, coat=.25, sss=.05, bump=(12, .5)), skin('#e09f2a', '#c07a16', '#f4bd4c', rough=.55, coat=.25, sss=.05, bump=(12, .5))]
    lathe([(0, .7), (.3, .62), (.6, .3), (.72, -.1), (.7, -.7), (0, -.7)], st[1])
    for i, (y, r) in enumerate(((-.64, .72), (-.4, .76), (-.15, .74), (.09, .67), (.32, .55), (.53, .39), (.7, .19))): torus(r, .14, st[i % 2], (0, y, 0), rot=(pi / 2, 0, 0))
    ball(.1, (0, .86, 0), st[0]); d = ball(.25, (0, -.42, .83), mat('hole', '#4a2408', .8, coat=0), (1, 1, .3)); torus(.25, .055, gloss('#a86420', .5), (0, -.42, .87)); place_box(0, -.88, .1, 1.75, .17, 1.3, WOOD('#a8703a', '#8a5628'), 0, .06); leaf(1.2, .45, .16, (.62, -.72), .75, LEAF()); leaf(-1.2, .45, .16, (-.62, -.72), .75, LEAF()); turnall(rx=.16, move=(0, .03, 0))
@prop
def bee():
    y, k = gloss('#ffc81e', .3, sss=.1), gloss('#3a2014', .35); ball(.62, (0, -.08, 0), y, (1.12, .9, .85)); [torus(r, .085, k, (x, -.08, 0), sy=1, rot=(0, pi / 2, 0)) for x, r in ((-.32, .47), (-.02, .5))]; ball(.4, (.52, .08, .16), y, (1, 1, .95))
    for q in (-1, 1): w = ball(.42, (0, 0, 0), mat('fl', '#f2fbff', .1, trans=.35, coat=1, glow='#e6f6ff', glows=.25), (.62, 1.15, .2)); w.matrix_world = Matrix.Translation((-.12 + q * .22, .62, -.05 + .1 * q)) @ Matrix.Rotation(-q * .4 + .1, 4, 'Z')
    for q in (0, 1): ball(.11, (.46 + q * .26, .14, .5), W(), (.95, 1.15, .6)); ball(.068, (.49 + q * .25, .13, .57), gloss('#1c1018', .08), (1, 1.15, .5), 3); ball(.026, (.51 + q * .25, .17, .605), mat('w', '#ffffff', .2, glow='#ffffff', glows=1), sub=2); tube([(.42 + q * .2, .4, .2), (.44 + q * .26, .6, .2), (.5 + q * .3, .68, .2)], .03, k); ball(.06, (.5 + q * .3, .69, .2), k, sub=3)
    smile(.6, -.06, .57, .09, '#3a2014', .02); turnall(rz=.1)
def spines(c, r, n, l, keep):  # all over a ball
    m = [skin('#8a5a38', '#6a4226', '#c89868', rough=.5, coat=.2, sss=0), skin('#6e4428', '#523018', '#b0845a', rough=.5, coat=.2, sss=0)]; random.seed(4)
    for i in range(n):
        z = 1 - (i + .5) / n * 1.45; a = i * 2.39996; d = V((math.cos(a) * (1 - z * z) ** .5, math.sin(a) * (1 - z * z) ** .5, z)); p = V(c) + V((d.x * r[0], d.y * r[1], d.z * r[2]))
        if keep(p): tube([p * 1.0, p + d * l * .5 + V((0, .03, 0)), p + d * l + V((0, .05, 0))], .062, m[i % 2], .012, 7)
@prop
def hog1():  # a hedgehog on its way
    f = skin('#ffd9ae', '#f0bd88', '#ffe6c8', rough=.5, coat=.2, sss=.1); ball(.72, (0, .02, -.1), mat('b', '#6e4428', .95), (1.08, .98, .8)); spines((0, .02, -.1), (.76, .7, .58), 190, .27, lambda p: not (p.y < .16 and abs(p.x) < .56 and p.z > .1)); ball(.55, (0, -.18, .3), f, (1.12, .92, .75)); ball(.2, (0, -.24, .68), f, (1.1, .85, 1)); ball(.115, (0, -.19, .88), gloss('#2a1612', .1), (1.15, .9, .8))
    for q in (-1, 1): ball(.14, (q * .27, .02, .62), W(), (.95, 1.12, .6)); ball(.087, (q * .25, .01, .705), gloss('#1c1018', .08), (1, 1.15, .5), 3); ball(.033, (q * .25 + .03, .05, .75), mat('w', '#ffffff', .2, glow='#ffffff', glows=1), sub=2); ball(.16, (q * .5, .24, .42), gloss('#e8a878', .4), (1, 1, .6)); ball(.075, (q * .4, -.24, .64), gloss('#ff9a8a', .5), (1.2, .8, .4), 3); ball(.17, (q * .34, -.76, .3), gloss('#e8a878', .4), (1.2, .75, 1.1))
    smile(0, -.42, .7, .12, '#5a2a18', .022); turnall(move=(0, .04, 0), s=.95)
@prop
def hog2():  # rolled up
    ball(.7, (0, 0, -.05), mat('b', '#6e4428', .95)); spines((0, 0, -.05), (.7, .7, .66), 230, .27, lambda p: not (abs(p.x) < .34 and -.5 < p.y < .04 and p.z > .2)); ball(.33, (0, -.2, .46), skin('#ffd9ae', '#f0bd88', '#ffe6c8', rough=.5, coat=.2, sss=.1), (1.1, .85, .7)); ball(.085, (0, -.23, .72), gloss('#2a1612', .1), (1.15, .9, .8)); [tube([(q * .19 - .07, -.12, .66), (q * .19, -.155, .7), (q * .19 + .07, -.12, .66)], .024, gloss('#2a161e', .4)) for q in (-1, 1)]; turnall(s=.97)
def melon(state):  # takes four places
    r = skin('#3fa83a', '#23802a', '#66c44c', rough=.2, sss=.08); d = gloss('#17601f', .25)
    ball(.92, (0, -.04, 0), r, (1.02, .96, .9))
    for i in range(10):
        a = i * pi / 5 + .16; pts = []; random.seed(i)
        for q in range(15): t = .12 + q / 14 * (pi - .24); k = a + random.uniform(-.07, .07); pts.append((math.sin(t) * math.sin(k) * .945, math.cos(t) * .89 - .04, math.sin(t) * math.cos(k) * .835))
        if math.cos(a) > -.3: tube(pts, .045, d, .045, 8)
    stalk([(0, .82, 0), (.04, .98, .05), (.16, 1.06, .1)]); leaf(.95, .42, .15, (.04, .86), .15, LEAF()); leaf(-1.2, .36, .13, (0, .86), .15, LEAF())
    if state == 2:
        z = lambda s, k: [(x * s * k, y * k) for x, y in ((-.62, .3), (-.36, .12), (-.2, .28), (.02, .0), (.2, .16), (.36, -.08), (.62, .02), (.4, -.24), (.2, -.12), (.04, -.34), (-.16, -.08), (-.36, -.2))]
        slab(z(1, 1.12), .1, gloss('#f4ffd8', .3), .74, .02); slab(z(1, .92), .1, gloss('#ff3a4a', .15, sss=.1, glow='#ff2030', glows=.2), .77, .02); [ball(.045, (x, y, .89), gloss('#2a1210', .2), (.7, 1.2, .6), 3) for x, y in ((-.3, .1), (-.02, -.12), (.26, .0), (.1, -.2), (.42, -.08))]
@prop
def melon1(): melon(1)
@prop
def melon2(): melon(2)
def cocoon(state):  # butterflies come out of it
    b = WOOD('#8a5a30', '#6a4020'); tube([(-1, .74, -.1), (-.3, .82, 0), (.3, .78, 0), (1, .86, -.1)], .1, b); leaf(2.2, .5, .17, (.5, .8), .1, LEAF()); leaf(-2.3, .46, .16, (-.5, .8), .1, LEAF()); g = gold('#ffcf4a', .15); m = skin('#4fd39a', '#25a878', '#9cf0c4', rough=.12, sss=.15) if state == 1 else skin('#ff8ccb', '#c04ac0', '#ffd0ea', rough=.12, sss=.15, glow='#ff70c0', glows=.18); tube([(0, .8, .05), (0, .6, .05)], .07, b)
    lathe([(0, .66), (.24, .6), (.5, .34), (.56, .08), (.48, -.3), (.26, -.72), (0, -.98)], m); torus(.535, .05, g, (0, .2, 0), rot=(pi / 2, 0, 0)); [tube([(q * .3 * math.sin(t), .14 - t * .33, .53 - t * .13) for t in (0, .7, 1.4, 2.1)], .024, gloss('#1f9468' if state == 1 else '#8a2a9a', .3)) for q in (-1.25, -.45, .45, 1.25)]; [ball(.045, (math.sin(a) * .5, .34, math.cos(a) * .5), g, sub=3) for a in (-1, -.5, 0, .5, 1)]
    if state == 2:
        z = lambda k: [(x * k + .02, y * k - .1) for x, y in ((0, .3), (.09, .12), (.02, .04), (.13, -.12), (.03, -.2), (.02, -.42), (-.08, -.18), (-.01, -.1), (-.12, .06), (-.04, .12))]
        slab(z(1), .06, gloss('#fff6c8', .2, glow='#fff0a0', glows=1.6), .53, .02)
@prop
def cocoon1(): cocoon(1)
@prop
def cocoon2(): cocoon(2)
@prop
def bit1(): lathe([(0, .85), (.06, .7), (.26, .25), (.42, -.15), (.4, -.5), (.2, -.72), (0, -.76)], mat('drop', '#ffffff', .05, trans=.5, ior=1.3, coat=1, glow='#ffffff', glows=.02))
@prop
def bit2(): pillow(curve([(-.6, -.2), (-.3, .38), (.3, .5), (.66, .1), (.4, -.42), (-.2, -.5)], 6), .35, gloss('#ffffff', .15, sss=.1), 0, .8)
@prop
def chip(): place_box(0, 0, 0, 1.5, .5, .2, WOOD(), .5, .05)
@prop
def hammer():  # a small spade
    m = mat('steel', '#dfe8f8', .16, metal=.8, coat=1); pillow(curve([(-.4, .16), (-.44, .62), (0, 1.16), (.44, .62), (.4, .16), (.12, .04), (-.12, .04)], 7), .16, m, -.05, .7, c=(0, .5)); tube([(0, .1, .06), (0, -.1, .06), (0, -.24, .06)], .085, m); lathe([(0, -.2), (.13, -.21), (.155, -.32), (.12, -.62), (.16, -.92), (.13, -1.04), (0, -1.06)], gloss('#ee3a2e', .22)).location = (0, 0, .06); torus(.135, .035, gloss('#ffd23a', .2), (0, -.27, .06), rot=(pi / 2, 0, 0)); turnall(rz=-.72, move=(-.05, -.05, 0))
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for n in sys.argv[2:] or P: s = stage(2.4, 2.4, int(os.environ.get('PX', 130)), int(os.environ.get('S', 96)), strength=.75); s.render.threads_mode = 'FIXED'; s.render.threads = 2; P[n](); shoot(s, f'{out}/{n}.png')
