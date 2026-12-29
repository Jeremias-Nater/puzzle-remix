# The pictures on the tiles, all our own designs. Each function builds one around the origin, about 1 wide and high.
from kitb import *
G = {}
def icon(f): G[f.__name__] = f; return f
GREEN, DARK, BARK, WHITE = '#4cb82e', '#2c8a2b', '#7b4a26', '#ffffff'
def mine(): return [o for o in bpy.context.collection.objects if o.type not in ('LIGHT', 'CAMERA')]
def turn(a, k=1, x=0, z=0): # everything so far, turned as one picks it up
    R = Matrix.Translation((x, 0, z)) @ Matrix.Rotation(a, 4, 'Y') @ Matrix.Scale(k, 4)
    for o in mine(): o.matrix_world = R @ o.matrix_world
def leaf(l, w, m, bend=.2, fold=.35, n=16, tip=.8, vein=None, **k): # grows upwards from the origin, its face to the viewer
    before = set(mine())
    m = M(m) if not isinstance(m, str) else mat(m, .35, coat=.4)
    def pt(i, j): t = i / n; h = w * math.sin(pi * min(.998, max(.03, t)) ** tip); u = (j - 4) / 4; return (u * h, -bend * l * math.sin(t * pi * .9) + fold * h * abs(u), l * t)
    def f(b):
        g = [[b.verts.new(pt(i, j)) for j in range(9)] for i in range(n + 1)]
        for i in range(n):
            for j in range(8): b.faces.new((g[i][j], g[i][j + 1], g[i + 1][j + 1], g[i + 1][j]))
    o = bm(f, m, 180); q = o.modifiers.new('t', 'SOLIDIFY'); q.thickness = .035; q.offset = 1; sub(o, 1)
    if vein: tube([(0, pt(i, 4)[1] - .03, l * i / n) for i in range(1, n)], .014 * (w / .2) ** .5, mat(vein, .4))
    return grp([o for o in mine() if o not in before], **k)
def body(pts, m, n=8, **k): return lathe(smooth(pts, n), m, sm=80, **k)
def shape(pts, d, m, b=.05, n=6, **k): # closed soft outline
    p = [pts[-1]] + list(pts) + [pts[0], pts[1]]; out = []
    for i in range(1, len(p) - 2): out += smooth(p[i - 1:i + 3], n)[n:2 * n]
    return plate(out, d, m, b, **k)
def shine(x, y, z, r, a=.5): sph(r, mat('#ffffff', .1, glow=.9), x, y, z, s=(1, .25, 1.7), ry=a)

@icon
def cherry():
    R = mat('#e3132c', .1, coat=1, sss=.15); S = mat('#5f9a2c', .4)
    for x, z in ((-.24, -.2), (.22, -.27)): sph(.235, R, x, 0, z, s=(1.03, 1, .97)); sph(.05, mat('#8e0a1c', .5), x, -.02, z + .225, s=(1, 1, .35))
    tube([(-.24, 0, .02), (-.18, 0, .24), (.08, 0, .45)], .024, S, curve=True); tube([(.22, 0, -.05), (.22, 0, .2), (.08, 0, .45)], .024, S, curve=True); sph(.045, mat(BARK, .6), .08, 0, .46); leaf(.42, .13, GREEN, .12, vein=DARK, x=.08, z=.44, ry=1.75, y=-.03)
@icon
def lemon():
    Y = mat('#ffd012', .28, coat=.6, sss=.2, bump=(34, .25)); body([(0, -.45), (.05, -.44), (.08, -.38), (.22, -.3), (.325, -.08), (.325, .1), (.22, .3), (.08, .38), (.06, .43), (0, .44)], Y); turn(-.85, 1.04, 0, -.05)
    tube([(.3, -.02, .27), (.36, -.02, .34)], .03, mat('#6b8a2c', .5)); leaf(.4, .13, GREEN, .15, vein=DARK, x=.33, y=-.05, z=.3, ry=-1.25)
@icon
def strawberry():
    R = mat('#ee1c30', .14, coat=1, sss=.15); prof = smooth([(0, -.48), (.09, -.45), (.25, -.22), (.355, .06), (.33, .22), (.18, .31), (0, .32)], 8); lathe(prof, R, sm=80)
    S = mat('#ffd84a', .35)
    for j, z in enumerate((-.33, -.2, -.07, .06, .18)):
        r = min((abs(b - z), a) for a, b in prof if a > .02)[1]
        for i in range(13): a = (i + j % 2 * .5) * TAU / 13; sph(.024, S, r * math.cos(a) * .995, r * math.sin(a) * .995, z, s=(.75, .75, 1.35))
    for i in range(8): a = i * TAU / 8 + .2; leaf(.3, .075, mat('#43b02a', .35), -.15, x=.03 * math.cos(a), y=.03 * math.sin(a), z=.3, rx=1.75, rz=a + pi / 2)
    tube([(0, 0, .3), (.02, 0, .42), (.08, 0, .5)], .03, mat('#5aa52a', .4), curve=True); turn(.22)
@icon
def blueberry():
    for x, y, z, c in ((0, .1, .2, '#3f63dc'), (-.24, 0, -.17, '#4a72ea'), (.24, -.03, -.2, '#3b5fd8')):
        B = mat(c, .38, coat=.35, sss=.1, bump=(9, .08)); sph(.255, B, x, y, z); D = mat('#1f2f7c', .5); w = [o for o in [cyl(.075, .02, D, b=.008)]]
        for i in range(5): a = i * TAU / 5; w.append(put(sph(.05, mat('#2d47a8', .45)), .1 * math.cos(a), .1 * math.sin(a), .008, s=(1, .75, .55), rz=a))
        grp(w, rx=1.05, rz=0); grp(w, x + .03, y - .218, z + .13)
    leaf(.34, .12, GREEN, .15, vein=DARK, x=.03, y=.1, z=.4, ry=1.1); leaf(.3, .11, mat('#5cc63a', .35), .15, vein=DARK, x=0, y=.12, z=.41, ry=-1.0)
@icon
def melon():
    def arc(r, a0=pi + .0, a1=TAU): return [(r * math.cos(a0 + (a1 - a0) * i / 40), r * math.sin(a0 + (a1 - a0) * i / 40)) for i in range(41)]
    plate(arc(.56), .2, mat('#2f9a37', .2, coat=.8), .035); plate(arc(.505), .22, mat('#dff5b8', .3), .02); plate(arc(.465), .25, mat('#ff3d4d', .22, coat=.7, sss=.2), .03)
    for x, z in ((-.27, -.1), (-.09, -.12), (.09, -.12), (.27, -.1), (-.17, -.26), (.01, -.29), (.19, -.26)): put(sph(.032, mat('#2a1712', .12, coat=1)), x, -.125, z, s=(.75, .5, 1.3), ry=x * 1.3)
    turn(-.42, 1.0, -.03, .2)
@icon
def grapes():
    k = 0
    for j, (n, z) in enumerate(((4, .2), (3, .03), (4, .03 - .02), (3, -.17), (2, -.35), (1, -.5))):
        for i in range(n): sph(.142, mat(['#8a3fe0', '#7a30cf', '#9a52ea'][k % 3], .16, coat=1, sss=.2), (i - (n - 1) / 2) * .215, (.12 if j == 2 else -.04 * (i % 2)), z + .02 * (i % 2)); k += 1
    tube([(0, 0, .28), (.01, 0, .42), (.07, 0, .53)], .034, mat(BARK, .6), curve=True); P = [(0, .0), (-.1, -.03), (-.23, .0), (-.21, .12), (-.27, .23), (-.13, .26), (0, .38), (.13, .26), (.27, .23), (.21, .12), (.23, .0), (.1, -.03)]
    shape(P, .06, mat('#55bd35', .35, coat=.5), .02, y=-.17, z=.2, ry=-.5, x=-.17); turn(0, .93, 0, .03)
@icon
def orange():
    O = mat('#ff9414', .35, coat=.5, bump=(40, .3)); put(sph(.47, O), 0, .12, 0, s=(1, .7, 1))
    def d(p): p.disc(.5, .5, .5, '#fff2d2'); p.slice(.5, .5, .485, '#fff2d2', '#fff2d2', '#ff9d1f', 9)
    plate(oval(.415, .415), .2, None, .02, front=tex(d), y=-.17); [put(sph(.017, mat('#ffd892', .1)), r * math.cos(a), -.273, r * math.sin(a), s=(.6, .3, 1.6), ry=-a + pi / 2) for a, r in ((.4, .2), (1.75, .26), (3.1, .2), (4.5, .25), (5.6, .28))]; leaf(.36, .13, GREEN, .15, vein=DARK, x=.1, z=.36, y=.1, ry=.9); turn(0, 1, -.02, -.03)
@icon
def pear():
    P = mat('#b9d92e', .25, coat=.7, sss=.15); body([(0, -.46), (.12, -.47), (.3, -.38), (.36, -.18), (.29, .03), (.19, .18), (.15, .31), (.08, .39), (0, .4)], P); tube([(0, 0, .37), (.01, 0, .47), (.06, 0, .54)], .026, mat(BARK, .6), curve=True); leaf(.34, .12, GREEN, .12, vein=DARK, x=.03, z=.45, ry=1.2, y=-.02); turn(.16, 1, .0, -.02)
@icon
def kiwi():
    plate(oval(.46, .43), .3, mat('#8a5a2b', .75, coat=0, bump=(60, .6)), .12)
    def d(p):
        p.disc(.5, .5, .5, '#8ed12f'); p.disc(.5, .5, .42, '#7cc41f')
        for i in range(34): a = i * TAU / 34; p.line([(.5 + .13 * math.cos(a), .5 + .13 * math.sin(a)), (.5 + .46 * math.cos(a), .5 + .46 * math.sin(a))], .007, '#a9e04e')
        p.disc(.5, .5, .15, '#f2f7c8', .12)
    plate(oval(.41, .38), .1, None, .02, front=tex(d), y=-.12)
    for i in range(17): a = i * TAU / 17; r = .2 + .025 * (i % 2); put(sph(.022, mat('#1d1512', .1, coat=1)), r * math.cos(a), -.17, r * .93 * math.sin(a), s=(.7, .5, 1.4), ry=pi / 2 - a)
    turn(.2)
@icon
def peach():
    P = mat('#ff9468', .45, coat=.2, sss=.3, sheen=.3); lathe(smooth([(0, -.43), (.1, -.42), (.33, -.28), (.42, -.04), (.35, .18), (.2, .27), (.08, .25), (0, .2)], 8), P, rib=lambda a, z: 1 - .11 * math.exp(-((a - pi * 1.5 + .25) / .13) ** 2) - .11 * math.exp(-((a + pi / 2 + .25) / .13) ** 2) - .11 * math.exp(-((a - pi / 2 * 3 + TAU + .25) / .13) ** 2), sm=80)
    sph(.13, mat('#ff6a5e', .5, coat=.2, sss=.3), .22, -.245, -.08, s=(1.0, .5, 1.3), ry=.2)
    tube([(0, 0, .2), (.02, 0, .4)], .03, mat(BARK, .6)); leaf(.44, .15, GREEN, .15, vein=DARK, x=.01, z=.29, ry=1.0, y=-.06); leaf(.36, .13, mat('#5cc63a', .35), .15, vein=DARK, x=0, z=.29, ry=-1.0, y=-.04)
@icon
def carrot():
    O = mat('#ff8420', .25, coat=.6, sss=.15); body([(0, -.56), (.03, -.54), (.1, -.3), (.185, .02), (.205, .16), (.15, .24), (0, .25)], O)
    for a, z, r in ((.2, .08, .197), (-.5, -.06, .17), (.5, -.2, .13), (-.2, -.33, .095)): tube([(r * math.sin(a + t), -r * math.cos(a + t) - .002, z) for t in (-.45, -.2, .1, .4)], .011, mat('#d9600d', .5))
    for i, (x, y) in enumerate(((-.55, 0), (.55, 0), (-.25, .06), (.28, .05), (0, -.05))): leaf(.36 + .03 * (i % 2), .085, mat(['#3aa52c', '#4cbf38'][i % 2], .35), .1, x=0, y=y, z=.2, ry=x)
    turn(.5, 1.02, -.02, .02)
@icon
def mushroom():
    W = mat('#fff3df', .45, sss=.3); body([(0, -.45), (.14, -.45), (.2, -.4), (.17, -.2), (.13, 0), (0, .02)], W); body([(.0, -.06), (.3, -.08), (.42, -.06), (.44, .0), (.36, .2), (.2, .34), (0, .39)], mat('#ec2f2a', .14, coat=1)); 
    for a, z, r, q in ((0, .12, .4, .085), (-.95, .06, .42, .06), (.9, .07, .42, .065), (-.45, .28, .28, .055), (.5, .29, .27, .05), (-.55, -.0, .445, .035), (.42, -.01, .445, .04)): put(sph(q, mat('#ffffff', .4)), r * math.sin(a), -r * math.cos(a) * .98, z, s=(1, .35, .95), rz=a, )
    leaf(.26, .06, mat(GREEN, .4), .1, x=.17, z=-.46, ry=.7, y=-.1); leaf(.3, .06, mat('#5cc63a', .4), .1, x=.17, z=-.46, ry=.2, y=-.08); leaf(.22, .06, mat(GREEN, .4), .1, x=-.17, z=-.46, ry=-.6, y=-.1); turn(.06, 1.03)
@icon
def chili():
    pts = [(-.02, 0, .2), (.09, 0, .1), (.12, 0, -.1), (.02, 0, -.32), (-.2, 0, -.47)]; tube(pts, .15, mat('#ee2318', .1, coat=1), curve=True, radii=lambda t: max(.06, (1 - t ** 2.2) * (1 if t > .1 else .8 + 2 * t))); body([(0, -.03), (.15, -.05), (.16, 0), (.08, .07), (.045, .12), (0, .12)], mat('#46a82c', .3), x=-.06, z=.23, ry=-.6); tube([(-.1, 0, .32), (-.13, 0, .43), (-.05, 0, .55)], .035, mat('#46a82c', .35), curve=True); turn(-.12, 1.05, .02, 0)
@icon
def acorn():
    body([(0, -.5), (.03, -.48), (.07, -.42), (.24, -.28), (.31, -.06), (.3, .1), (0, .12)], mat('#c9762b', .15, coat=1)); C = mat('#7a4522', .6); body([(.3, .03), (.37, .05), (.38, .13), (.28, .28), (.1, .35), (0, .355)], C)
    for j, (r, z) in enumerate(((.375, .09), (.35, .17), (.29, .25), (.2, .31))):
        n = [18, 16, 13, 9][j]; [sph(.056, mat(['#8a5029', '#6f3e1e'][(i + j) % 2], .55), (r - .015) * math.cos((i + j * .5) * TAU / n), (r - .015) * math.sin((i + j * .5) * TAU / n), z, s=(1, 1, .8)) for i in range(n)]
    tube([(0, 0, .32), (.0, 0, .42), (.06, 0, .5)], .035, mat('#6b3d1d', .6), curve=True); leaf(.34, .12, mat('#e8a21f', .4), .12, vein='#b8720f', x=.02, z=.38, ry=1.35, y=-.02); turn(.25)
@icon
def maple():
    h = [(0, -.28), (.06, -.2), (.3, -.27), (.25, -.15), (.46, .03), (.38, .08), (.42, .24), (.27, .2), (.22, .27), (.12, .14), (.16, .4), (.08, .37), (0, .54)]; P = h + [(-x, z) for x, z in h[::-1][1:-1]]
    plate(P, .1, mat('#f2551d', .3, coat=.6, sss=.15), .035); V = mat('#ffa24a', .4)
    for a, b in (((0, -.25), (0, .4)), ((0, -.18), (.33, .06)), ((0, -.18), (-.33, .06)), ((0, -.2), (.2, -.2)), ((0, -.2), (-.2, -.2)), ((0, .02), (.12, .2)), ((0, .02), (-.12, .2))): tube([(a[0], -.052, a[1]), (b[0], -.052, b[1])], .013, V)
    tube([(0, 0, -.25), (.02, 0, -.4), (.09, 0, -.52)], .028, mat('#b53c12', .5), curve=True); turn(.2)
@icon
def leaf_():
    leaf(1.0, .34, mat('#46c02e', .25, coat=.7), .1, .22, vein='#1f7f27', z=-.42); V = mat('#1f7f27', .4)
    def on(u, t): h = .34 * math.sin(pi * t) ** .8; return (u * h, -.1 * math.sin(t * pi * .9) + .22 * h * abs(u) - .03, t - .42)
    for t in (.2, .36, .52, .67):
        for q in (-1, 1): tube([on(0, t), on(q * .4, t + .07), on(q * .78, t + .11)], .011, V)
    tube([(0, 0, -.4), (0, 0, -.55)], .028, mat('#2c8a2b', .4)); turn(.65, .98, .02, .0)
@icon
def tulip():
    P = '#ff5fa2'; body([(0, -.12), (.13, -.1), (.225, .04), (.21, .24), (.15, .36), (.05, .36), (0, .3)], mat('#e63f87', .3, coat=.4, sss=.2))
    for x, c, y in ((-.13, P, -.08), (.13, P, -.08), (0, '#ff86bb', -.17)): leaf(.56, .15, mat(c, .28, coat=.5, sss=.2), .06, .5, tip=.72, x=x * .55, y=y, z=-.13, ry=x * 1.7)
    tube([(0, 0, -.1), (0, 0, -.56)], .035, mat('#46a82c', .4)); leaf(.52, .1, mat(GREEN, .35), .1, x=.0, z=-.55, ry=.62, y=-.03); leaf(.44, .09, mat('#3a9f2c', .35), .1, x=0, z=-.55, ry=-.65, y=-.03); turn(0, 1, 0, .06)
@icon
def sunflower():
    for k, (n, c, l) in enumerate(((14, '#ff9f0f', .5), (14, '#ffcf1a', .46))):
        for i in range(n): a = (i + k * .5) * TAU / n; leaf(l - .1, .085, mat(c, .35, coat=.3, sss=.15), .06, x=.13 * math.sin(a), z=.13 * math.cos(a), ry=a, y=.05 - k * .06)
    lathe(smooth([(0, .1), (.13, .09), (.21, .04), (.23, -.03)], 5), mat('#5a2f16', .6), rx=pi / 2, y=-.03)
    for i in range(70): r = .205 * math.sqrt((i + .5) / 70); a = i * 2.39996; sph(.019, mat('#8a4d20' if i % 3 else '#c98429', .4), r * math.cos(a), -.14 + r * r * 1.4, r * math.sin(a))
@icon
def clover():
    H = [(0, 0), (.1, .1), (.23, .2), (.25, .36), (.13, .43), (0, .34), (-.13, .43), (-.25, .36), (-.23, .2), (-.1, .1)]
    for i in range(4): shape(H, .11, mat('#2fb344' if i % 2 else '#3cc552', .25, coat=.7, sss=.1), .045, ry=i * pi / 2 + pi / 4, y=.012 * i); tube([(math.sin(i * pi / 2 + pi / 4) * r, -.06, math.cos(i * pi / 2 + pi / 4) * r) for r in (.04, .26)], .013, mat('#a5ec9a', .4))
    tube([(0, .02, 0), (.05, .02, -.25), (.2, .02, -.5)], .032, mat('#249638', .4), curve=True); turn(.08, 1.1, 0, .05)
@icon
def flame():
    def F(k): return [(x * k, z * k) for x, z in ((0, -.46), (.22, -.42), (.35, -.22), (.33, .0), (.22, .14), (.2, -.0), (.12, .2), (.1, .38), (-.06, .56), (-.05, .36), (-.2, .18), (-.27, .24), (-.35, -.02), (-.33, -.26), (-.2, -.42))]
    shape(F(1), .22, mat('#ff4a1c', .22, coat=.7, glow=.12), .04); shape(F(.7), .16, mat('#ff9d18', .22, coat=.6, glow=.2), .03, y=-.09, z=-.11); shape(F(.4), .12, mat('#ffe45c', .22, coat=.6, glow=.35), .02, y=-.15, z=-.23)
@icon
def drop():
    body([(0, .54), (.03, .5), (.12, .3), (.26, .05), (.345, -.16), (.3, -.35), (.15, -.47), (0, -.49)], mat('#1f9cf5', .05, coat=1, sss=.25)); shine(-.15, -.27, -.14, .05, .1); put(sph(.03, mat('#ffffff', .1, glow=.9)), -.155, -.26, -.29, s=(1, .4, 1)); turn(.14)
@icon
def snowflake():
    M1 = mat('#7fdcff', .08, coat=1, sss=.25)
    for i in range(6):
        a = i * pi / 3; w = [tube([(0, 0, 0), (0, 0, .47)], .05, M1)]
        for z, l in ((.2, .15), (.34, .13)): w += [tube([(0, 0, z), (q * l * .87, 0, z + l * .6)], .04, M1) for q in (-1, 1)]
        grp(w, ry=a)
    sph(.1, mat('#d9f6ff', .05, coat=1), s=(1, .8, 1))
@icon
def bolt():
    P = [(.12, .54), (-.3, -.04), (-.06, -.04), (-.17, -.54), (.31, .1), (.06, .1), (.27, .54)]; plate(P, .24, mat('#ffc814', .2, coat=.8, glow=.22), .06)
    plate([(.12, .46), (-.17, .01), (-.02, .01), (.17, .46)], .05, mat('#fff0a0', .2, coat=.8, glow=.1), .02, y=-.12); turn(.08, 1.0)
@icon
def star():
    def f(b):
        c = [b.verts.new((0, s * .2, 0)) for s in (-1, 1)]; r = [b.verts.new(((.53 if i % 2 == 0 else .275) * math.sin(i * pi / 5), 0, (.53 if i % 2 == 0 else .275) * math.cos(i * pi / 5))) for i in range(10)]
        for i in range(10): b.faces.new((c[0], r[i], r[(i + 1) % 10])); b.faces.new((c[1], r[(i + 1) % 10], r[i]))
    o = bm(f, mat('#ffca1c', .2, coat=.8, glow=.2), 0); q = o.modifiers.new('b', 'BEVEL'); q.width = .035; q.segments = 5; q.limit_method = 'NONE'; o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); eyes(.095, -.17, -.01, .036); tube([(.05 * math.sin(t), -.205, -.075 - .03 * math.cos(t)) for t in (-1.2, -.6, 0, .6, 1.2)], .01, mat('#7a3a08', .4)); [sph(.035, mat('#ff8f5c', .5), q * .175, -.13, -.075, s=(1.2, .3, .8)) for q in (-1, 1)]; turn(-.1, 1.02, 0, -.03)
@icon
def moon():
    R, r, cx = .5, .42, .24; x0 = (R * R - r * r + cx * cx) / (2 * cx); a0 = math.acos(x0 / R) + .16; b0 = math.atan2(R * math.sin(a0 - .16), x0 - cx) + .16
    out = [(R * math.cos(a), R * math.sin(a)) for a in [a0 + (TAU - 2 * a0) * i / 60 for i in range(61)]]; inn = [(cx + r * math.cos(a), r * math.sin(a)) for a in [TAU - b0 - (TAU - 2 * b0) * i / 60 for i in range(61)]]
    plate(out + inn[1:-1], .22, mat('#ffdc62', .2, coat=.8, sss=.1), .05); [sph(q, mat('#eeb52e', .4), x, -.105, z, s=(1, .15, 1)) for x, z, q in ((-.34, .14, .05), (-.33, -.12, .06), (-.17, -.35, .04))]
    q = [(.17 * (1 if i % 2 == 0 else .5) * math.sin(i * pi / 5), .17 * (1 if i % 2 == 0 else .5) * math.cos(i * pi / 5)) for i in range(10)]; plate(q, .1, mat('#5fbcff', .15, coat=1), .03, x=.2, z=.05); turn(-.4, 1.05, .06, 0)
@icon
def rainbow():
    for i, c in enumerate(('#ff4f5e', '#ff9d2b', '#ffdc3a', '#4fcb52', '#3f9dff', '#8f5be8')): tube([((.5 - i * .058) * math.cos(a), 0, (.5 - i * .058) * math.sin(a) - .12) for a in [pi * j / 30 for j in range(31)]], .032, mat(c, .2, coat=.7))
    W = mat('#ffffff', .5, sss=.2)
    for q in (-1, 1): [sph(r, W, q * .35 + x, y, z) for x, y, z, r in ((-.13, -.05, -.18, .105), (0, -.08, -.13, .15), (.13, -.05, -.19, .1), (.03, -.1, -.22, .11))]
    turn(0, 1.0, 0, -.06)
def cut(rings, m, n, **k): # a cut stone: rings of (radius, height), n corners, flat faces
    def f(b):
        g = [[b.verts.new((r * math.cos((i + .5 * (j % 2)) * TAU / n), r * math.sin((i + .5 * (j % 2)) * TAU / n), z)) for i in range(n)] if r > 0 else [b.verts.new((0, 0, z))] for j, (r, z) in enumerate(rings)]
        bmesh.ops.convex_hull(b, input=b.verts)
    o = bm(f, m, 0); q = o.modifiers.new('b', 'BEVEL'); q.width = .012; q.segments = 2; return put(o, **k)
def facet(c, d, e): # every face of a stone gets one of three shades
    m = mat(c, .06, coat=1, sss=.05).copy(); t = m.node_tree; b = t.nodes['Principled BSDF']; g = t.nodes.new('ShaderNodeNewGeometry'); v = t.nodes.new('ShaderNodeVectorMath'); v.operation = 'DOT_PRODUCT'; v.inputs[1].default_value = (-.62, -.35, .7); r = t.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = .12; r.color_ramp.elements[0].color = lin(d); r.color_ramp.elements[1].position = .85; r.color_ramp.elements[1].color = lin(e); x = r.color_ramp.elements.new(.48); x.color = lin(c); p = t.nodes.new('ShaderNodeMath'); p.operation = 'MULTIPLY_ADD'; p.inputs[1].default_value = .5; p.inputs[2].default_value = .5
    t.links.new(g.outputs['True Normal'], v.inputs[0]); t.links.new(v.outputs['Value'], p.inputs[0]); t.links.new(p.outputs[0], r.inputs[0]); t.links.new(r.outputs[0], b.inputs['Base Color']); return m
@icon
def amethyst(): cut([(0, -.5), (.2, -.42), (.36, -.12), (.36, .14), (.2, .42), (0, .5)], facet('#a03df0', '#5a14a8', '#e3a8ff'), 6, rz=.25); turn(.2, 1.05)
@icon
def diamond(): cut([(0, -.46), (.5, .12), (.5, .17), (.3, .34)], facet('#38c6f4', '#0f72c8', '#d8fbff'), 8, rz=.2, rx=.18); turn(0, 1.0, 0, .04)
@icon
def heart():
    H = mat('#ff2f55', .08, coat=1, sss=.15)
    def f(b): # blown up from its outline
        n, k = 96, 14; pts = [(.031 * 16 * math.sin(t) ** 3, .031 * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)) + .06) for t in [(i + .5) * TAU / n for i in range(n)]]
        for q in (-1, 1):
            g = [[b.verts.new((x * (1 - j / k), q * .21 * math.sqrt(1 - (1 - j / k) ** 2.4), z * (1 - j / k) + .02 * j / k)) for x, z in pts] for j in range(k)]; c = b.verts.new((0, q * .21, .02))
            for i in range(n): [b.faces.new((g[j][i], g[j][(i + 1) % n], g[j + 1][(i + 1) % n], g[j + 1][i])) for j in range(k - 1)]; b.faces.new((g[-1][i], g[-1][(i + 1) % n], c))
        bmesh.ops.remove_doubles(b, verts=b.verts, dist=.0005)
    o = bm(f, H, 180); q = o.modifiers.new('s', 'SMOOTH'); q.factor = .5; q.iterations = 12; shine(-.25, -.19, .25, .045, .7); turn(.1, 1.06)
@icon
def shell():
    def f(b):
        n, k = 72, 20; g = []
        for i in range(n + 1):
            a = (i / n - .5) * 2.1; w = 1 + .05 * math.cos(a / 2.1 * TAU * 7); g.append([b.verts.new((j / k * .82 * w * math.sin(a), -(.27 * math.sin(pi * min(1, j / k * .93 + .03)) ** .7) * (1 + .22 * math.cos(a / 2.1 * TAU * 7)) * math.cos(a * .55), j / k * .82 * w * math.cos(a) - .4)) for j in range(k + 1)])
        for i in range(n):
            for j in range(k): b.faces.new((g[i][j], g[i + 1][j], g[i + 1][j + 1], g[i][j + 1]))
    m = mat('#ff9d8a', .22, coat=.8, sss=.2).copy(); t = m.node_tree; c = t.nodes.new('ShaderNodeTexCoord'); w = t.nodes.new('ShaderNodeVectorMath'); w.operation = 'DISTANCE'; w.inputs[1].default_value = (0, 0, -.4); r = t.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].color = lin('#ff7a78'); r.color_ramp.elements[1].color = lin('#ffe3c4'); r.color_ramp.elements[1].position = .85
    for p, h in ((.35, '#ffb39a'), (.5, '#ff8d80'), (.65, '#ffc7a8')): r.color_ramp.elements.new(p).color = lin(h)
    t.links.new(c.outputs['Object'], w.inputs[0]); t.links.new(w.outputs['Value'], r.inputs[0]); t.links.new(r.outputs[0], t.nodes['Principled BSDF'].inputs['Base Color']); o = bm(f, m, 180); q = o.modifiers.new('t', 'SOLIDIFY'); q.thickness = .03
    [put(sph(.13, mat('#ff8f82', .25, coat=.7)), q * .13, -.03, -.4, s=(1.1, .5, .6), ry=q * .4) for q in (-1, 1)]; turn(.12, .78, 0, 0)
@icon
def starfish():
    O = mat('#ff7a2e', .4, coat=.4, sss=.2, bump=(30, .3)); L = mat('#ffd08a', .4)
    for i in range(5):
        a = i * TAU / 5; tube([(0, 0, 0), (.24 * math.sin(a), 0, .24 * math.cos(a)), (.47 * math.sin(a + .1), 0, .47 * math.cos(a + .1))], .15, O, curve=True, radii=lambda t: 1.05 - .62 * t); [sph(.034 - .005 * j, L, r * math.sin(a + .03 * j), -.15 + .05 * j * .8, r * math.cos(a + .03 * j), s=(1, .6, 1)) for j, r in enumerate((.13, .23, .32, .4))]
    sph(.045, L, 0, -.16, 0, s=(1, .6, 1)); turn(.12, 1.0, 0, -.02)
@icon
def fish():
    O = mat('#ff8a1c', .15, coat=1, sss=.15); W = mat('#ffffff', .2, coat=.8); prof = smooth([(0, -.36), (.12, -.33), (.27, -.15), (.29, .05), (.18, .24), (.07, .35), (0, .37)], 8)
    lathe(prof, O, ry=pi / 2, s=(1, .62, 1), sm=80); w = [lathe([(r * 1.02, z) for r, z in prof if a <= z <= b], W, ry=pi / 2, s=(1, .62, 1), sm=80, close=False) for a, b in ((-.16, -.06), (.12, .2))]
    F = mat('#ff6a12', .25, coat=.7); shape([(.3, 0), (.5, .24), (.55, .16), (.47, 0), (.55, -.16), (.5, -.24)], .08, F, .03); shape([(-.12, .24), (.0, .42), (.16, .38), (.17, .18)], .07, F, .03); shape([(-.02, -.24), (.08, -.38), (.17, -.34), (.14, -.18)], .07, F, .03); shape([(0, 0), (.14, .07), (.17, -.02), (.1, -.1)], .05, F, .02, y=-.2, x=-.0, z=-.05)
    sph(.075, mat('#ffffff', .1, coat=1), -.225, -.125, .07, s=(1, .6, 1)); sph(.045, mat('#15101c', .05, coat=1), -.235, -.165, .07, s=(1, .5, 1)); sph(.015, mat('#ffffff', glow=1), -.25, -.19, .09); 
    for x, z, r in ((-.42, .3, .05), (-.33, .42, .035)): sph(r, mat('#9fe4ff', .05, coat=1), x, -.05, z)
    turn(-.12, 1.0, -.05, 0)
@icon
def butterfly():
    for q in (-1, 1):
        U = [(0, .02), (.12, .3), (.32, .46), (.5, .4), (.49, .18), (.32, .02), (.1, -.03)]; L = [(0, .0), (.2, .0), (.38, -.08), (.4, -.28), (.25, -.42), (.12, -.3)]
        for P, c, d in ((U, '#2f7df0', '#7fd0ff'), (L, '#7a4be8', '#c9a2ff')):
            cx = sum(p[0] for p in P) / len(P); cz = sum(p[1] for p in P) / len(P); w = [shape(P, .07, mat(c, .2, coat=.8), .03), shape([(cx + (x - cx) * .6 + .02, cz + (z - cz) * .6 + .02) for x, z in P], .06, mat(d, .2, coat=.7), .02, y=-.03)]; grp(w, s=(q, 1, 1)); grp(w, rz=-q * .28)
        sph(.035, mat('#ffffff', .3), q * .42, -.16, .33, s=(1, .4, 1)); tube([(0, -.05, .24), (q * .06, -.06, .38), (q * .15, -.06, .45)], .014, mat('#33203f', .3), curve=True); sph(.03, mat('#33203f', .3), q * .15, -.06, .45)
    B = mat('#4a2c5c', .2, coat=.8); [sph(r, B, 0, -.06, z, s=(1, 1, k)) for r, z, k in ((.065, .2, 1), (.06, .07, 1.3), (.05, -.12, 2.4))]; turn(.12, 1.02, 0, -.02)
@icon
def ladybug():
    K = mat('#1f1a28', .15, coat=1); sph(.2, K, 0, -.05, .3, s=(1.15, 1, .85)); sph(.4, mat('#ef2130', .08, coat=1), 0, 0, -.07, s=(1, .7, 1.03)); tube([(.402 * 0, -.28 * math.cos(a) - .004, -.07 + .413 * math.sin(a)) for a in [-1.45 + i * .29 for i in range(10)]], .014, K)
    for x, z, r in ((.2, .1, .075), (.24, -.17, .07), (.12, -.33, .05), (.1, -.06, .05)): [put(sph(r, K), q * x, -.28 * math.sqrt(max(.02, 1 - (x / .4) ** 2 - ((z + .07) / .41) ** 2)), z, s=(1, .3, 1)) for q in (-1, 1)]
    for q in (-1, 1):
        sph(.06, mat('#ffffff', .1), q * .1, -.21, .32, s=(1, .6, 1.1)); sph(.032, K, q * .095, -.25, .32, s=(1, .5, 1.1)); tube([(q * .08, -.03, .44), (q * .13, -.03, .52), (q * .2, -.03, .54)], .016, K, curve=True); sph(.03, K, q * .2, -.03, .54); [tube([(q * .34, .05, z), (q * .47, .02, z + d)], .025, K) for z, d in ((.13, .06), (-.08, 0), (-.28, -.07))]
    turn(.3, .95)
@icon
def anchor():
    B = mat('#2f6fd6', .18, coat=.9); tube([(0, 0, .25), (0, 0, -.42)], .055, B); tor(.1, .042, B, 0, 0, .39); tube([(-.21, 0, .19), (.21, 0, .19)], .05, B); tube([(.4 * math.sin(a), 0, -.02 - .4 * math.cos(a)) for a in [-1.25 + i * .125 for i in range(21)]], .055, B)
    for q in (-1, 1): plate([(q * .5, -.1), (q * .43, .09), (q * .27, -.06)], .12, B, .03)
    tube([(.04 + .12 * math.sin(t * 5.2) * (1 if t < 2 else 1), -.09 * math.cos(t * 5.2), .3 - t * .36) for t in [i / 60 * 1.6 for i in range(61)]], .026, mat('#f4d9a4', .6)); turn(.2, 1.0, 0, .02)
@icon
def compass():
    lathe(smooth([(0, 0), (.42, 0), (.47, .04), (.47, .12), (.41, .16)], 4), metal('#f2b23a', .2), rx=pi / 2, y=.06); 
    def d(p):
        p.disc(.5, .5, .5, '#fdf3dc'); p.disc(.5, .5, .43, '#dfc79a'); p.disc(.5, .5, .415, '#fdf3dc')
        for i in range(16): a = i * TAU / 16; p.line([(.5 + (.36 if i % 4 else .32) * math.cos(a), .5 + (.36 if i % 4 else .32) * math.sin(a)), (.5 + .4 * math.cos(a), .5 + .4 * math.sin(a))], .022, '#6b4a26')
        p.star(.5, .5, .26, '#ead6ac', 4, .3)
    plate(oval(.405, .405), .03, None, .006, front=tex(d), y=-.09)
    for q, c in ((1, '#ee2f3a'), (-1, '#3d6fd8')): plate([(-.075, 0), (0, q * .32), (.075, 0)], .05, mat(c, .15, coat=1), .012, y=-.13, ry=.6)
    sph(.045, metal('#f2b23a', .2), 0, -.16, 0); tor(.075, .03, metal('#f2b23a', .2), 0, .02, .53); turn(0, .97, 0, -.03)
@icon
def balloon():
    cols = ['#ff4b55', '#ffd23f', '#ff4b55', '#ffffff', '#2f9df0', '#ffffff']
    def d(p): [p.rect(i / 12, 0, 1 / 12 + .002, p.h, ['#ff4b55', '#ffd23f', '#35a6f2', '#ffd23f'][i % 4]) for i in range(12)]
    lathe(smooth([(.09, -.18), (.14, -.12), (.32, .08), (.375, .26), (.31, .45), (.16, .55), (0, .575)], 8), None, wrap=tex(d), rib=lambda a, z: 1 + .025 * abs(math.cos(a * 6)), sm=80); lathe([(.09, -.21), (.105, -.2), (.105, -.165), (.09, -.16)], '#c92f3c')
    [tube([(x * .09, y * .09, -.18), (x * .085, y * .085, -.36)], .009, mat('#7a5230', .5)) for x, y in ((-1, -.6), (1, -.6), (-1, .6), (1, .6))]; lathe(smooth([(0, -.55), (.09, -.55), (.12, -.52), (.13, -.38), (.11, -.37)], 4), mat('#c98a45', .6, bump=(30, .8))); tor(.125, .022, mat('#8a5628', .5), z=-.37, rx=pi / 2)
@icon
def key():
    Y = metal('#ffc02e', .2); pts = [(.0, 0)]; tor(.155, .06, Y, 0, 0, .3); [sph(.075, Y, .19 * math.cos(a), 0, .3 + .19 * math.sin(a), s=(1, .8, 1)) for a in (0, pi / 2, pi)]; tube([(0, 0, .14), (0, 0, -.5)], .058, Y); tor(.07, .035, Y, 0, 0, .08, rx=pi / 2); box(.2, .09, .1, Y, .11, 0, -.5, .025); box(.15, .09, .09, Y, .09, 0, -.32, .025); sph(.06, mat('#ff3b5c', .05, coat=1), 0, -.02, .3); turn(.62, 1.02, -.02, 0)
@icon
def bell():
    Y = mat('#ffc22a', .12, metal=.1, coat=1, glow=.1); lathe(smooth([(0, .4), (.12, .38), (.215, .25), (.25, .0), (.3, -.18), (.4, -.28), (.405, -.33), (.37, -.345), (0, -.33)], 7), Y, sm=70); tor(.075, .032, Y, 0, 0, .45); sph(.1, mat('#c8741a', .25, metal=.4), 0, -.05, -.38); lathe([(.262, -.06), (.275, -.055), (.29, -.1), (.283, -.12)], mat('#ff4b55', .25, coat=.8), close=False, sm=60, s=1.02); turn(.25, 1.0)
@icon
def crown():
    Y = metal('#ffc22e', .18); n = 5
    def f(b):
        k = 90; g = []
        for i in range(k): a = i * TAU / k; t = abs(((i / k * n + .75) % 1) - .5) * 2; g.append([b.verts.new((r * math.cos(a), r * math.sin(a) * .8, z)) for r, z in ((.4, -.3), (.42, -.1), (.47 + .02 * t, .02 + .36 * t ** 1.15))])
        for i in range(k): [b.faces.new((g[i][j], g[(i + 1) % k][j], g[(i + 1) % k][j + 1], g[i][j + 1])) for j in range(2)]
    o = bm(f, Y, 180); q = o.modifiers.new('t', 'SOLIDIFY'); q.thickness = .05; put(tor(.405, .045, Y, z=-.29, rx=pi / 2), s=(1, .8, 1)); put(tor(.42, .03, Y, z=-.1, rx=pi / 2), s=(1, .8, 1))
    for i in range(n): a = (i + .25 - .5 + .0) * TAU / n ; a = ((i + .5 - .75 + .5) / n) * TAU; sph(.065, mat('#ff3558', .06, coat=1), .49 * math.cos(a), .39 * math.sin(a), .4)
    for a, c in ((0, '#2f8df5'), (-.75, '#38c85a'), (.75, '#38c85a')): put(sph(.07, mat(c, .05, coat=1)), .435 * math.sin(a), -.35 * math.cos(a), -.195, s=(1, .5, .85), rz=a)
    turn(0, 1.0, 0, -.04)
@icon
def planet():
    def d(p): [p.rect(0, y, 1, .2, c) for y, c in ((0, '#ffb45e'), (.12, '#ff9142'), (.24, '#ffc77a'), (.33, '#f97a3c'), (.46, '#ffb45e'), (.55, '#ff9142'), (.68, '#ffcf8c'), (.8, '#f97a3c'))]
    lathe([(.33 * math.sin(a), -.33 * math.cos(a)) for a in [pi * i / 40 for i in range(41)]], None, wrap=tex(d, 1, .9), sm=80); lathe([(.42, -.012), (.42, .012), (.5, .014), (.5, -.014), (.42, -.012)], mat('#8f6bf0', .2, coat=.8), close=False, rx=.32); lathe([(.52, -.012), (.52, .012), (.575, .014), (.575, -.014), (.52, -.012)], mat('#c4a8ff', .2, coat=.8), close=False, rx=.32); turn(-.35, .97)
@icon
def note():
    P = mat('#d638c8', .1, coat=1, sss=.1); [put(sph(.155, P), x, 0, z, s=(1.15, .8, .85), ry=-.35) for x, z in ((-.25, -.34), (.27, -.24))]; tube([(-.115, 0, -.32), (-.115, 0, .34)], .042, P); tube([(.405, 0, -.22), (.405, 0, .44)], .042, P); plate([(-.155, .24), (.445, .34), (.445, .52), (-.155, .42)], .13, P, .035); turn(.0, 1.0, -.08, -.03)
@icon
def lantern():
    R = mat('#f03434', .3, coat=.5, sss=.2, glow=.12); lathe(smooth([(.17, -.3), (.3, -.22), (.42, 0), (.3, .23), (.17, .31)], 8), R, rib=lambda a, z: 1 + .035 * abs(math.cos(a * 8)), sm=80); Y = metal('#ffc22e', .22); [lathe([(0, z), (.19, z), (.2, z + .02), (.2, z + .06), (.18, z + .08), (0, z + .08)], Y) for z in (-.38, .29)]; tor(.06, .02, Y, 0, 0, .42); tube([(0, 0, -.38), (0, 0, -.46)], .03, Y); [tube([(x, 0, -.45), (x * 1.5, 0, -.6)], .016, mat('#ffb01e', .5)) for x in (-.06, -.03, 0, .03, .06)]; put(sph(.07, Y), 0, 0, -.45); turn(.0, .98, 0, .07)
@icon
def coconut():
    lathe([(.42 * math.sin(a), -.42 * math.cos(a)) for a in [pi * .5 * i / 24 for i in range(25)]] + [(.33, .0), (.3, -.1), (.18, -.22), (0, -.26)], mat('#7a4a28', .8, coat=0, bump=(40, 1.0)), sm=70, rx=.85); lathe([(.405, -.02), (.405, .012), (.33, .012)] + [(.33 * math.cos(a), .012 - .3 * math.sin(a)) for a in [pi / 2 * i / 14 for i in range(15)]], mat('#ffffff', .25, coat=.6, sss=.2), close=False, sm=60, rx=.85); lathe([(0, -.1), (.31, -.1)], mat('#dff3fb', .03, coat=1), rx=.85, close=False)
    tube([(.05, -.12, -.02), (.3, -.05, .52)], .035, mat('#ff4b7a', .3, coat=.6)); tube([(.3, -.05, .52), (.42, -.05, .56)], .035, mat('#ff4b7a', .3, coat=.6)); leaf(.4, .1, GREEN, .1, vein=DARK, x=-.28, y=-.02, z=.2, ry=-.5); turn(0, 1.02, 0, -.06)
@icon
def cactus():
    C = mat('#3fae4d', .35, coat=.4); rb = lambda a, z: 1 + .07 * math.cos(a * 9); lathe(smooth([(.15, -.32), (.19, -.1), (.19, .2), (.13, .4), (0, .46)], 7), C, rib=rb, sm=80)
    for q, z in ((-1, -.02), (1, .08)): tube([(q * .13, 0, z), (q * .34, 0, z + .01), (q * .37, 0, z + .24)], .085, C, curve=True)
    [tube([(x, -.17 * math.cos(x * 4), z), (x * 1.1, -.24, z + .02)], .008, mat('#fffbe0', .4)) for x, z in ((-.1, .25), (.1, .3), (0, .12), (-.11, -.02), (.11, .05), (.02, .36), (0, -.14))]
    for i in range(6): a = i * TAU / 6; put(sph(.06, mat('#ff5fa8', .3, coat=.5)), .07 * math.cos(a), -.07, .47 + .07 * math.sin(a), s=(1, .6, 1))
    sph(.04, mat('#ffd23f', .3), 0, -.11, .47); lathe([(0, -.55), (.19, -.55), (.24, -.35), (.27, -.35), (.275, -.26), (.25, -.24), (0, -.25)], mat('#e2703a', .4, coat=.3)); turn(0, 1, 0, .02)
@icon
def ufo():
    lathe(smooth([(0, -.17), (.22, -.16), (.45, -.06), (.52, .0), (.45, .07), (.24, .14), (0, .15)], 6), mat('#8a5cf0', .12, coat=1), sm=70, rx=.3); tor(.5, .035, mat('#c9b0ff', .15, coat=1), rx=pi / 2 + .3); lathe(smooth([(.27, .1), (.26, .24), (.15, .38), (0, .42)], 6), mat('#5fe6cf', .04, coat=1, sss=.2), rx=.3, sm=80); shine(-.13, -.33, .33, .03, .5)
    for i, a in enumerate((-1.0, -.5, 0, .5, 1.0)): put(sph(.055, mat(['#ffd23f', '#ff5f8a'][i % 2], .1, coat=1, glow=.4)), .37 * math.sin(a), -.37 * math.cos(a) * math.cos(.3) - .0, -.37 * math.cos(a) * math.sin(.3) + .04, s=(1, .7, 1))
    for x in (-.24, 0, .24): tube([(x, .1, -.12), (x * 1.35, .1, -.36)], .025, mat('#6a3fd0', .2)); sph(.055, mat('#ffd23f', .1, coat=1), x * 1.35, .1, -.38)
    turn(-.14, 1.02, 0, -.03)
ORDER = list(G)
