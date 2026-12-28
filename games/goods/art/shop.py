# Draws the furniture for every look: python shop.py <folder> [look...]   A shelf is PW x PH from middle to middle of its boards; its picture is one board larger.
import sys, os, math; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from render import *; from kitb import *; import models
BOARD = .14; PW, PH = 3.44, 1.84; NARROW = PW / 3; D0, D1 = -.52, 1.15; PX2 = 130; K, S_ = math.cos(TILT), math.sin(TILT)
# wood, back wall, doors, awning a and b, knob
LOOKS = {'oak': ('#e9a75c', '#7a4a2b', '#dd9850', '#ee3f4b', '#fff7ec', '#ffd873'), 'mint': ('#f6efe2', '#4aa597', '#8fd9c8', '#22b39b', '#fffdf5', '#ffd873'), 'berry': ('#f7b3c4', '#8e3f66', '#f093ad', '#e8457f', '#fff3f7', '#ffe9a8'),
  'sky': ('#8cc4f2', '#2f5f9e', '#6fb0ea', '#2f7df0', '#f7fbff', '#ffd873'), 'walnut': ('#a5673f', '#4a2a1c', '#94592f', '#f59a23', '#fff3dd', '#ffd873'), 'plum': ('#b79cf0', '#51388f', '#a184e6', '#7a4be0', '#fbf7ff', '#ffd873')}
def wood(c, dark=.89, rough=.42, axis=0):
    m = mat(c, rough, coat=.25).copy(); t = m.node_tree; b = t.nodes['Principled BSDF']; co = t.nodes.new('ShaderNodeTexCoord'); mp = t.nodes.new('ShaderNodeMapping'); mp.inputs['Scale'].default_value = (.9, 9, 9) if axis == 0 else (9, 9, .9); n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = 2.2; n.inputs['Detail'].default_value = 5; n.inputs['Distortion'].default_value = 1.1
    r = t.nodes.new('ShaderNodeValToRGB'); k = lin(c); r.color_ramp.elements[0].position = .3; r.color_ramp.elements[0].color = (*[x * dark ** 1.6 for x in k[:3]], 1); r.color_ramp.elements[1].position = .62; r.color_ramp.elements[1].color = k
    t.links.new(co.outputs['Object'], mp.inputs[0]); t.links.new(mp.outputs[0], n.inputs[0]); t.links.new(n.outputs[0], r.inputs[0]); t.links.new(r.outputs[0], b.inputs['Base Color']); return m
def block(x0, x1, y0, y1, z0, z1, m, r=.02): return box(x1 - x0, y1 - y0, z1 - z0, m, (x0 + x1) / 2, (y0 + y1) / 2, z0, r)
# The picture is of the front plane: seen from 13 degrees above, heights shrink by K. Everything in front of it is as high as PH says after that.
def shelf(w, look):
    c, back = LOOKS[look][:2]; W, B = wood(c), wood(back, .86, .6); V = wood(c, axis=2); h = PH / K; b = BOARD; x = w / 2
    block(-x - b / 2, x + b / 2, D0, D1 + .1, -b / K, 0, W); block(-x - b / 2, x + b / 2, D0, D1 + .1, h - b / K, h, W)
    for q in (-1, 1): block(q * x - b / 2, q * x + b / 2, D0 + .004, D1 + .1, -b / 2, h - b / 2, V)
    n = max(2, round(w / .58)); [block(-x + i * w / n + .008, -x + (i + 1) * w / n - .008, D1, D1 + .06, -.05, h, B, .014) for i in range(n)]; box(w, .04, h, mat(back, .9), 0, D1 + .1, 0, 0)
def door(look):
    c, back, d, *_, knob = LOOKS[look]; shelf(PW, look); P1 = wood(d, .9, axis=2); w = PW - BOARD; h = PH / K - BOARD / K
    for q in (-1, 1): 
        x = q * w / 4; block(x - w / 4 + .02, x + w / 4 - .02, D0 + .03, D0 + .12, .02, h - .02, P1, .03); box(w / 2 - .42, .05, h - .42, wood(d, .84, axis=2), x, D0 + .025, .21, .03); sph(.075, metal(knob, .2), q * .13, D0 - .05, h * .5)
def shutter():
    w = PW - BOARD; h = PH / K - BOARD / K; A = mat('#c3ccd9', .35, metal=.55, coat=.3); n = 9
    for i in range(n): put(box(w - .02, .09, h / n + .012, A, r=.035), 0, D0 + .1, i * h / n)
    box(w - .02, .13, .13, mat('#8b96a8', .35, metal=.6), 0, D0 + .07, 0, .04)
def padlock():
    Y = mat('#ffc02e', .18, coat=1); tube([(-.24, 0, .5), (-.24, 0, .82)] + [(-.24 * math.cos(a), 0, .86 + .24 * math.sin(a)) for a in [i * pi / 16 for i in range(17)]] + [(.24, 0, .82), (.24, 0, .5)], .065, metal('#e3e9f0', .2)); box(.86, .3, .68, Y, 0, 0, 0, .13); box(.7, .02, .5, mat('#e99a12', .3), 0, -.155, .09, .009)
def awning(cols, look):
    a, b = LOOKS[look][3:5]; w = cols * PW + BOARD + .3; n = cols * 4 + 1; s = w / n; T = [mat(c, .55, coat=.12) for c in (a, b)]; prof = smooth([(0, .92), (-.35, .84), (-.7, .62), (-.92, .34), (-.95, .22)], 5)
    for i in range(n):
        x0 = -w / 2 + i * s
        def f(q):
            cs = 12; g = []
            for y, z in prof: g.append([q.verts.new((x0 + s * k / cs, y, z + .03 * math.sin(pi * k / cs))) for k in range(cs + 1)])
            for j in range(1, 7): g.append([q.verts.new((x0 + s * k / cs, -.95 - .01 * j, .22 - (.10 * j / 6 + .15 * math.sin(math.acos(max(-1, min(1, 1 - 2 * k / cs)))) * j / 6))) for k in range(cs + 1)])
            for A, B_ in zip(g, g[1:]):
                for k in range(cs): q.faces.new((A[k], A[k + 1], B_[k + 1], B_[k]))
        o = bm(f, T[i % 2], 60); m = o.modifiers.new('t', 'SOLIDIFY'); m.thickness = .03
    return w
def icon_ice():
    I = mat('#7fd6ff', .08, coat=1, sss=.3); [put(tube([(0, 0, -.46), (0, 0, .46)], .06, I), ry=a) for a in (0, pi / 3, -pi / 3)]
    for i in range(6): [put(tube([(0, 0, .22), (q * .15, 0, .37)], .045, I), ry=i * pi / 3) for q in (-1, 1)]
    sph(.11, mat('#ffffff', .1, coat=1), 0, -.03, 0); grp(models.mine(), z=.55)
def icon_mix():
    for a, c in ((0, '#ffc02e'), (pi, '#ff5d7a')):
        m = mat(c, .15, coat=1); old = set(bpy.context.collection.objects); tube([(.33 * math.cos(t), 0, .33 * math.sin(t)) for t in [.35 + i * 2.0 / 24 for i in range(25)]], .075, m); put(plate([(-.19, 0), (.19, 0), (0, .27)], .15, m, .03), .33 * math.cos(.35), 0, .33 * math.sin(.35) + .03, ry=pi - .3); grp([o for o in bpy.context.collection.objects if o not in old], ry=a, z=.55)
def icon_basket():
    R = mat('#ee3f4b', .2, coat=.8); D = mat('#b8202f', .4); n = 9
    lathe([(.3, .06), (.42, .5), (.46, .5), (.46, .56), (.4, .56), (.28, .1), (0, .1)], R, sm=40); [put(sph(.035, D, s=(1, .4, 2.4)), .385 * math.cos(a), .385 * math.sin(a), .31, rz=0) for a in [i * TAU / 16 for i in range(16)]]; tor(.4, .035, mat('#f7f9fc', .2), z=.56, arc=pi)
    sph(.15, mat('#ffcf2e', .15, coat=1), -.17, -.05, .63); sph(.15, mat('#5fc24b', .15, coat=1), .17, -.05, .63); sph(.15, mat('#4aa8ff', .15, coat=1), 0, -.02, .74)
def lamp():
    M1 = metal('#f0b840', .25); cyl(.014, 3, mat('#5a4636', .5), z=.62); lathe(smooth([(.05, .62), (.1, .56), (.16, .44), (.4, .2), (.42, .14)], 6), mat('#fff6e6', .25, coat=.8), sm=70, close=False); lathe([(.4, .145), (.43, .13), (.43, .16), (.41, .17)], M1); sph(.13, mat('#fff2b8', .4, glow=3), z=.17); sph(.07, M1, z=.63)
def plant():
    lathe([(0, 0), (.26, 0), (.29, .03), (.36, .5), (.39, .51), (.39, .6), (.33, .61), (.32, .55), (0, .55)], mat('#fff4e2', .2, coat=.8), sm=50); lathe([(.302, .14), (.312, .15), (.33, .3), (.322, .31)], '#ff8b5e', close=False); lathe([(0, .56), (.33, .56)], matte('#5a3b28')); random.seed(4)
    for i in range(17): a = i * 2.4; t = i / 17; models.leaf(1.15 - .45 * t, .17, mat(['#3aa648', '#57bd4e', '#2f8f45'][i % 3], .35, coat=.3), .5 - .35 * t, z=.52, rx=-(.95 - .85 * t), rz=a)
def crate():
    W = wood('#e2a866'); [box(1.3, .05, .17, W, 0, -.36, .02 + i * .21, .015) for i in range(3)]; [box(.05, .7, .6, W, q * .64, 0, .02, .015) for q in (-1, 1)]; [box(.09, .06, .62, wood('#d08f4c', axis=2), q * .55, -.4, .01, .015) for q in (-1, 1)]; box(1.25, .7, .3, mat('#5a3b28', .9), 0, 0, .1)
    R, O = mat('#e01f2d', .12, coat=1), mat('#ff8a1f', .35, coat=.4, bump=(60, .3))
    for i, (x, y, z) in enumerate(((-.42, -.17, .62), (-.14, -.2, .64), (.15, -.18, .62), (.43, -.17, .62), (-.3, .1, .72), (0, .1, .76), (.3, .1, .72))): sph(.17, [R, O][(i * 3 % 7) % 2], x, y, z); tube([(x, y - .02, z + .15), (x + .03, y - .02, z + .22)], .014, matte('#6d4423'))
def cover(l='oak'):
    rows = [['duck', 'lemonade', 'teddy'], ['donut', 'donut', 'donut']]
    for r, row in enumerate(rows):
        old = set(bpy.context.scene.collection.all_objects); shelf(PW, l)
        for i, n in enumerate(row):
            was = set(bpy.context.scene.collection.all_objects); models.G[n](); grp([o for o in bpy.context.scene.collection.all_objects if o not in was], x=(i - 1) * 1.08)
        grp([o for o in bpy.context.scene.collection.all_objects if o not in old], z=(1 - r) * (PH / K + .004), y=r * -.006, s=(1 + r * .002, 1, 1))
    old = set(bpy.context.scene.collection.all_objects); awning(1, l); grp([o for o in bpy.context.scene.collection.all_objects if o not in old], z=2 * PH / K + .1, y=D0 + .3)
if __name__ == '__main__':
    out, looks = sys.argv[1], sys.argv[2:] or list(LOOKS) + ['lock']; os.makedirs(out, exist_ok=True); sw, sh = PW + BOARD, PH + BOARD
    base = -BOARD + D0 * S_ # the lower edge of the front board, as the camera sees it (y shifts it down)
    def cam(w, h, e, samples=96): s = stage(w, h, PX2, samples=samples, center=(0, e + h / 2), engine_threads=1); return s
    for l in looks:
        if l == 'icons':
            for n, f in (('ice', icon_ice), ('mix', icon_mix), ('basket', icon_basket)): s = stage(1.16, 1.16, 140, center=(0, .53), engine_threads=1); f(); shoot(s, f'{out}/{n}.png')
            continue
        if l == 'decor':
            for n, f, w, h in (('lamp', lamp, 1, 3), ('plant', plant, 2.5, 1.9), ('crate', crate, 1.5, 1.15)): s = stage(w, h, 130, center=(0, h / 2 - .12), engine_threads=2); f(); shoot(s, f'{out}/{n}.png')
            continue
        if l == 'cover': s = stage(3.9, 5.2, 185, samples=128, center=(0, 2.2)); cover(); shoot(s, f'{out}/cover.png'); continue
        if l == 'lock': s = cam(sw, sh, base); shutter(); shoot(s, f'{out}/shutter.png'); s = stage(1, 1.2, 200, center=(0, .55), engine_threads=1); padlock(); shoot(s, f'{out}/padlock.png'); continue
        s = cam(sw, sh, base); shelf(PW, l); shoot(s, f'{out}/shelf-{l}.png'); s = cam(NARROW + BOARD, sh, base); shelf(NARROW, l); shoot(s, f'{out}/narrow-{l}.png'); s = cam(sw, sh, base); door(l); shoot(s, f'{out}/door-{l}.png')
        for c in (2, 3) if l != 'oak' else (1, 2, 3): s = stage(c * PW + BOARD + .34, 1.36, 100, samples=64, center=(0, .38), engine_threads=1); awning(c, l); shoot(s, f'{out}/awning{c}-{l}.png')
        print(l, flush=True)
