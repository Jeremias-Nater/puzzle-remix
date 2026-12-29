# The goods, all our own designs: no words, no brands. Each function builds one, standing on z = 0, at most 1 wide and 1.5 high.
from kitb import *
SILVER = '#dfe4ea'; WOODY = '#e8bd86'; LEAF = '#3fae3a'
G = {}
def mine(): return [o for o in bpy.context.collection.objects if o.type not in ('LIGHT', 'CAMERA')]
def good(f): G[f.__name__] = f; return f
def leaf(l, w, m, bend=.25, **k):
    def f(b):
        n = 10; g = [[b.verts.new(((j - 2) / 2 * w * math.sin(pi * min(.999, max(.02, i / n)) ** .8), -.35 * w * (1 - ((j - 2) / 2) ** 2) - bend * l * (i / n) ** 2 * -1, l * i / n)) for j in range(5)] for i in range(n + 1)]
        for i in range(n):
            for j in range(4): b.faces.new((g[i][j], g[i][j + 1], g[i + 1][j + 1], g[i + 1][j]))
    o = bm(f, m, 180); q = o.modifiers.new('t', 'SOLIDIFY'); q.thickness = .02; sub(o, 1); return put(o, **k)
def can(img, h=1.2, r=.36, top=SILVER):
    lathe(smooth([(r * .8, .035), (r * .97, .09), (r, .15)], 4) + smooth([(r, h - .15), (r * .97, h - .09), (r * .84, h - .035)], 4), None, wrap=img, close=False)
    lathe([(0, .05), (r * .7, .05), (r * .72, 0), (r * .78, 0), (r * .82, .04)], metal()); lathe([(r * .83, h - .04), (r * .88, h - .02), (r * .88, h), (r * .82, h + .005), (r * .79, h - .05), (0, h - .05)], metal(top, .25)); cyl(.09, .015, metal(), 0, -.06, h - .048, s=(1, .75, 1))

@good
def lemonade():
    def d(p): p.wave(p.h * .74, .035, 1.5, '#ffb400'); p.wave(p.h * .8, .035, 1.5, '#ffffff', 1); p.wave(p.h * .86, .035, 1.5, '#4fbf3c', 2); p.slice(.5, p.h * .42, .27, '#f7b500', '#fffbe0', '#ffd21f'); p.poly([(.62, p.h * .13), (.78, p.h * .02), (.84, p.h * .14), (.72, p.h * .22)], '#4fbf3c'); [p.disc(x, y * p.h, r, '#fff6b8') for x, y, r in ((.14, .2, .03), (.2, .35, .018), (.86, .5, .03), (.8, .62, .018), (.12, .58, .024), (.9, .3, .016))]
    can(tex(d, 1, 1.1, bg='#ffe03a'))
@good
def milk():
    def d(p): p.rect(0, p.h * .62, 1, p.h, '#ffffff'); p.wave(p.h * .56, .06, 1, '#ffffff', 2.2); p.poly([(.5, p.h * .1)] + [(.5 + .15 * math.cos(a), p.h * .32 + .15 * math.sin(a)) for a in [i * pi / 30 - .35 for i in range(43)]] , '#ffffff'); p.disc(.44, p.h * .33, .03, '#bfe3ff', .05, .5); [p.disc(x, p.h * y, r, '#2f6fe0', r * .7, a) for x, y, r, a in ((.2, .8, .09, .4), (.72, .76, .12, -.3), (.5, .92, .08, 0))]
    im = tex(d, 1, 1.35, bg='#3b86f5'); w = .66; h = .92; box(w, .58, h, None, front=im, r=.025); C = mat('#3b86f5')
    def roof(b):
        a = [b.verts.new(p) for p in ((-w / 2, -.29, 0), (w / 2, -.29, 0), (w / 2, .29, 0), (-w / 2, .29, 0), (-w / 2, 0, .27), (w / 2, 0, .27))]; [b.faces.new([a[i] for i in q]) for q in ((0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4), (3, 2, 1, 0))]
    put(bev(bm(roof, C, 0), .02), z=h - .005); box(w, .06, .15, mat('#ffffff'), z=h + .22, r=.015); cyl(.11, .08, mat('#ff4d5e'), 0, -.2, h + .1, rx=.75, b=.02)
@good
def juice():
    def d(p): p.wave(p.h * .72, .05, 1, '#ffffff', .6); p.wave(p.h * .78, .05, 1, '#ff8a1f', .9); p.disc(.4, p.h * .42, .17, '#e8303a'); p.disc(.57, p.h * .42, .17, '#e8303a'); p.disc(.485, p.h * .47, .19, '#e8303a'); p.disc(.36, p.h * .37, .035, '#ff9c9c', .06, .5); p.line([(.49, p.h * .32), (.53, p.h * .22)], .03, '#7a4a22'); p.disc(.63, p.h * .22, .09, '#b9f06a', .045, -.5)
    box(.7, .46, 1.02, None, front=tex(d, 1, 1.45, bg='#37b34a'), r=.03); cyl(.05, .015, '#ffffff', -.12, 0, 1.015); tube([(-.12, 0, 1.0), (-.12, 0, 1.24), (.05, -.03, 1.36)], .03, mat('#ffffff')); [tor(.031, .008, '#ff8a1f', -.12, 0, 1.14 + i * .035, rx=pi / 2) for i in range(3)]
@good
def coffee():
    lathe([(0, 0), (.24, 0), (.26, .02), (.355, 1.02)], '#fdf6ea'); 
    def d(p): p.heart(.5, p.h * .5, .16, '#fff1d8'); p.disc(.5, p.h * .5, .25, '#fff1d8'); p.heart(.5, p.h * .5, .15, '#c0392b')
    lathe([(.296, .32), (.302, .32), (.352, .78), (.345, .78)], None, wrap=tex(d, 1, .55, bg='#9a5a30'), close=False); W = mat('#5b3420'); lathe(smooth([(.375, 1.0), (.39, 1.03), (.385, 1.07)], 3) + smooth([(.35, 1.09), (.33, 1.18), (.31, 1.2)], 3) + [(.27, 1.2), (.26, 1.17), (0, 1.17)], W); cyl(.035, .01, '#2b1810', 0, -.2, 1.165, s=(1.6, 1, 1))
@good
def orangeade():
    b = [(0, .0), (.25, .0), (.3, .05), (.3, .5), (.31, .62), (.26, .82), (.15, 1.02), (.105, 1.16), (.105, 1.3)]; lathe(smooth(b, 6), mat('#ff8412', .06, coat=1, sss=.3)); 
    def d(p): p.slice(.5, p.h * .5, .2, '#ff7a00', '#fff3d6', '#ffa52e'); [p.disc(x, p.h * .5, .03, '#ff7a00') for x in (.12, .2, .8, .88)]
    lathe([(.306, .18), (.31, .2), (.312, .52), (.31, .54)], None, wrap=tex(d, 1, .46, bg='#fff3d6'), close=False); lathe([(.12, 1.27), (.14, 1.28), (.135, 1.35), (.11, 1.385), (0, 1.39)], metal('#f0b429', .25), rib=lambda a, z: 1 + (.05 * math.cos(a * 18) if z < 1.3 else 0))
@good
def honey():
    lathe(smooth([(0, 0), (.32, 0), (.39, .06), (.4, .35), (.39, .62), (.33, .72), (.3, .76)], 6), mat('#ffab12', .05, coat=1, sss=.5));
    def d(p): p.disc(.5, p.h * .52, .1, '#ffc928', .13, pi / 2); [p.rect(.5 - .1 + i * .068, p.h * .52 - .1, .03, .2, '#3a2416', .012) for i in range(3)]; p.disc(.44, p.h * .22, .1, '#cfeaff', .055, -.9); p.disc(.57, p.h * .22, .1, '#cfeaff', .055, .9); [p.poly([(x + .055 * math.cos(i * pi / 3 + .52), y + .055 * math.sin(i * pi / 3 + .52)) for i in range(6)], '#ffb52b') for x, y in ((.12, .12), (.22, .18), (.12, .24), (.88, .12), (.78, .18), (.88, .24))]
    lathe([(.402, .16), (.408, .18), (.408, .54), (.402, .56)], None, wrap=tex(d, 1, .42, bg='#fff6dd'), close=False); lathe([(.33, .74), (.36, .75), (.37, .8), (.36, .9), (.33, .92), (0, .925)], '#ffffff', sm=60); cyl(.335, .03, '#ffd23f', z=.915)
    tube([(.02, 0, .9), (.22, -.04, 1.3)], .03, matte(WOODY))
@good
def jam():
    lathe(smooth([(0, 0), (.33, 0), (.39, .05), (.39, .3), (.39, .52), (.33, .66), (.31, .7)], 6), mat('#d3122e', .05, coat=1, sss=.3))
    def d(p): p.disc(.5, p.h * .5, .24, '#ffffff'); p.poly([(.5 + .15 * math.sin(t) * (1 - .25 * math.cos(t)), p.h * .5 + .01 + .15 * -math.cos(t) * (1 if math.cos(t) > 0 else 1.15)) for t in [i * TAU / 60 for i in range(60)]], '#e8213b'); [p.disc(.5 + x, p.h * .5 + y, .011, '#ffe08a', .017) for x, y in ((-.07, -.02), (0, .02), (.07, -.02), (-.035, .07), (.035, .07), (0, -.05))]; p.star(.5, p.h * .5 - .13, .08, '#43ad3d', 5, .4)
    lathe([(.393, .12), (.4, .14), (.4, .5), (.393, .52)], None, wrap=tex(d, 1, .44, bg='#ffe3e6'), close=False)
    def g(p):
        p.rect(0, 0, 1, p.h, '#ffffff')
        for i in range(12): p.rect(i / 12, 0, 1 / 24, p.h, '#ff9aa6')
        for j in range(4): 
            y = j * p.h / 4; p.rect(0, y, 1, p.h / 8, '#ff9aa6'); [p.rect(i / 12, y, 1 / 24, p.h / 8, '#e8354d') for i in range(12)]
    lathe(smooth([(.47, .6), (.42, .68), (.4, .74)], 4) + smooth([(.4, .76), (.39, .86), (.3, .92), (0, .93)], 5), None, wrap=tex(g, 1, .4), rib=lambda a, z: 1 + max(0, .74 - z) * .55 * math.cos(a * 14), sm=80); tor(.4, .022, '#ffd23f', z=.75, rx=pi / 2)
@good
def ketchup():
    R = mat('#e2202c', .2, sss=.15); o = lathe(smooth([(0, 0), (.27, 0), (.33, .05), (.34, .3), (.3, .55), (.33, .8), (.28, .95), (.17, 1.02)], 6), R); put(o, s=(1, .78, 1))
    def d(p): p.disc(.5, p.h * .54, .21, '#ff4b3e'); p.disc(.42, p.h * .47, .05, '#ffb0a5', .03, -.6); p.star(.5, p.h * .33, .13, '#3fae3a', 6, .35)
    put(lathe([(.335, .18), (.345, .3), (.316, .48), (.318, .62)], None, wrap=tex(d, 1, .55, bg='#fff4e2'), close=False), s=(1.02, .8, 1)); W = mat('#ffffff'); lathe([(.19, 1.0), (.2, 1.02), (.19, 1.12), (.15, 1.15), (.07, 1.2), (.035, 1.38), (0, 1.39)], W, sm=60)
@good
def water():
    B = mat('#6ccdf7', .05, coat=1, trans=.25, sss=.25); lathe(smooth([(0, 0), (.24, 0), (.29, .05), (.29, .25), (.27, .32), (.29, .4), (.29, .62), (.27, .7), (.29, .78), (.26, .95), (.14, 1.12), (.115, 1.2)], 6), B, rib=lambda a, z: 1 + (.03 * abs(math.cos(a * 5)) if z < .2 else 0))
    def d(p): p.wave(p.h * .62, .03, 2, '#8fdcff'); p.wave(p.h * .74, .03, 2, '#ffffff', 1.5); p.poly([(.28, p.h * .7), (.47, p.h * .2), (.55, p.h * .42), (.62, p.h * .3), (.78, p.h * .7)], '#ffffff'); p.poly([(.41, p.h * .36), (.47, p.h * .2), (.53, p.h * .37), (.47, p.h * .44)], '#bfeaff')
    lathe([(.294, .4), (.298, .42), (.298, .64), (.294, .66)], None, wrap=tex(d, 1, .3, bg='#1f6fe0'), close=False); lathe([(.14, 1.16), (.15, 1.17), (.15, 1.29), (.135, 1.31), (0, 1.31)], '#1f6fe0', rib=lambda a, z: 1 + .03 * math.cos(a * 20), sm=30)
@good
def chips():
    w, h = .86, 1.16
    def f(b):
        nx, nz = 24, 30
        for s in (-1, 1):
            g = [[b.verts.new((((i / nx) - .5) * w * (1 - .05 * math.sin(pi * j / nz)) , s * .17 * (max(0, math.sin(pi * i / nx)) ** .55) * (max(0, math.sin(pi * min(1, max(0, (j / nz - .07) / .86)))) ** .6) + s * .013 + .004 * math.sin(i * 1.3 + j * .4) * math.sin(pi * i / nx) * math.sin(pi * j / nz) * s, j / nz * h)) for i in range(nx + 1)] for j in range(nz + 1)]
            for j in range(nz):
                for i in range(nx): b.faces.new((g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]))
        bmesh.ops.remove_doubles(b, verts=b.verts, dist=.009)
    def d(p):
        H = p.h; [p.rect(0, y, 1, .085, '#6a2ec0') for y in (0, H - .085)]; [p.line([(i / 26, y), (i / 26, y + .085)], .008, '#9b63ea') for i in range(27) for y in (0, H - .085)]
        p.poly([(0, H * .62), (1, H * .45), (1, H - .085), (0, H - .085)], '#ffd23f'); p.star(.5, H * .36, .27, '#ffffff', 5, .56, .1); p.star(.5, H * .36, .22, '#ffd23f', 5, .54, .1); [(p.disc(x, y * H, .13, '#f0a01e', .095, a), p.disc(x, y * H, .11, '#ffe48a', .075, a)) for x, y, a in ((.33, .74, .4), (.67, .72, -.4), (.5, .8, .1))]
    o = bm(f, mat(tex(d, 1, h / w, bg='#8a45e6'), .22, coat=.7), 180); uvfront(o, w, h)
@good
def cereal():
    def d(p):
        p.wave(p.h * .6, .05, 1, '#ffffff', 2.6); p.poly([(.17, p.h * .6)] + [(.5 + .33 * math.cos(a), p.h * .6 + .27 * math.sin(a)) for a in [pi - i * pi / 40 for i in range(41)]], '#2f6fe0'); p.disc(.5, p.h * .6, .33, '#e9f4ff', .07)
        for i, (x, y) in enumerate(((.3, .59), (.42, .56), (.55, .6), (.67, .57), (.5, .53), (.38, .62), (.62, .63))): p.disc(x, y * p.h, .055, ['#ff5d6c', '#ffb020', '#43b649'][i % 3]); p.disc(x, y * p.h, .02, '#e9f4ff')
        p.star(.5, p.h * .22, .17, '#fff0b0', 12, .72); p.disc(.5, p.h * .22, .1, '#ffd23f')
    box(.82, .3, 1.22, None, front=tex(d, 1, 1.5, bg='#ff8a1f'), r=.018)
@good
def popcorn():
    def d(p): [p.rect(i / 7, 0, 1 / 14, p.h, '#e8303a') for i in range(8)]; p.disc(.5, p.h * .5, .2, '#ffd23f'); p.star(.5, p.h * .5, .14, '#ffffff', 5, .5)
    h = .82; w0, w1 = .27, .42; n = 14
    lathe([(w0 - .01, 0), (w0, .01), (w1, h)], None, wrap=tex(d, 1, .8, bg='#ffffff'), rib=lambda a, z: 1 + .02 * math.cos(a * n)); random.seed(3)
    for i in range(46):
        a = i * 2.4; r = .37 * math.sqrt(i / 46); z = h + .06 + (.37 - r) * .75; C = mat(['#fff3c4', '#ffe28a', '#fffbe8'][i % 3], .6, coat=0, sss=.3)
        [sph(.052 + random.random() * .02, C, r * math.cos(a) + random.uniform(-.045, .045), r * math.sin(a) + random.uniform(-.045, .045), z + random.uniform(-.035, .045)) for _ in range(4)]
@good
def donut():
    z = .45; D = mat('#e3a35a', .55, coat=.1, sss=.2, bump=(20, .15)); tor(.27, .185, D, z=z); 
    def f(b):
        n, k = 96, 18; g = []
        for i in range(n):
            a = i * TAU / n; q = 1.12 + .16 * math.sin(a * 7) + .09 * math.sin(a * 4 + 1); row = []
            for j in range(k + 1): t = -pi / 2 - q + 2 * q * j / k; rr = .2; row.append(b.verts.new(((.27 + rr * math.cos(t)) * math.cos(a), rr * math.sin(t), (.27 + rr * math.cos(t)) * math.sin(a))))
            g.append(row)
        for i in range(n):
            for j in range(k): b.faces.new((g[i][j], g[(i + 1) % n][j], g[(i + 1) % n][j + 1], g[i][j + 1]))
    o = bm(f, mat('#ff6fae', .12, coat=1, sss=.2), 180); q = o.modifiers.new('t', 'SOLIDIFY'); q.thickness = -.03; q.offset = 1; put(o, z=z); random.seed(5)
    for i in range(34):
        a = i * 2.4; t = -pi / 2 + (random.random() - .5) * 1.5; c = ['#ffffff', '#ffe14d', '#59d0ff', '#8be04e', '#a06bff'][i % 5]; R = .27 + .206 * math.cos(t); e = random.random() * 3; x, y, zz = R * math.cos(a), .206 * math.sin(t), z + R * math.sin(a); dx, dz = .035 * math.cos(e), .035 * math.sin(e); tube([(x - dx, y, zz - dz), (x + dx, y, zz + dz)], .014, mat(c))
@good
def cupcake():
    lathe([(0, 0), (.25, 0), (.27, .02), (.37, .46)], '#38c2c9', rib=lambda a, z: 1 + .035 * math.cos(a * 22), sm=80, seg=176); F = mat('#fff1f6', .3, sss=.3, coat=.3)
    pts = []
    for i in range(150): t = i / 149; a = t * TAU * 3.3; r = .3 * (1 - t) ** .75; pts.append((r * math.cos(a), r * math.sin(a), .5 + t * .52))
    tube(pts, .125, F, radii=lambda t: 1.08 - .75 * t); sph(.29, F, z=.55, s=(1, 1, .6)); sph(.105, mat('#e2182f', .08, coat=1), 0, -.02, 1.15); tube([(0, -.02, 1.23), (.03, 0, 1.33), (.1, .02, 1.39)], .012, matte('#4f8a2a'), curve=True); random.seed(2)
    for i in range(16): a = -pi / 2 + (random.random() - .5) * 2.6; t = random.random() * .75; r = .3 * (1 - t) ** .75 + .1 * (1.08 - .75 * t); sph(.02, mat(['#ff6fae', '#ffd23f', '#59d0ff'][i % 3]), r * math.cos(a), r * math.sin(a) - .015, .54 + t * .5)
@good
def cone():
    def d(p): [(p.line([(i / 7 - 1, 0), (i / 7, p.h)], .018, '#c07a2c'), p.line([(i / 7, 0), (i / 7 - 1, p.h)], .018, '#c07a2c')) for i in range(15)]
    lathe([(0, 0), (.05, .01), (.285, .72), (.29, .74)], None, wrap=tex(d, 1, 1, bg='#edb05c')); lathe([(.28, .7), (.315, .72), (.32, .79), (.29, .8)], '#e09a45'); S = mat('#ff9cc4', .35, sss=.3, bump=(14, .25)); sph(.315, S, z=.98); [sph(.095, S, .27 * math.cos(a), .27 * math.sin(a), .82 + .02 * math.sin(a * 5)) for a in [i * TAU / 11 for i in range(11)]]
    C = mat('#5b2c17', .1, coat=1); lathe(smooth([(0, 1.315), (.15, 1.28), (.27, 1.15), (.318, 1.02)], 6), C, rib=lambda a, z: 1 + .0 * a, close=False, sm=80); [sph(.055, C, .305 * math.cos(a), .305 * math.sin(a), 1.02 - .05 * (i % 3), s=(1, .7, 1.5)) for i, a in enumerate([j * TAU / 13 for j in range(13)])]; sph(.085, mat('#e2182f', .08, coat=1), z=1.37)
@good
def popsicle():
    M1 = mat('#53d6b0', .2, coat=.7, sss=.35); C = mat('#5a2d1a', .15, coat=.9); box(.13, .05, .4, matte(WOODY), r=.024)
    out = [(-.27, .33), (-.255, .285), (-.21, .27), (.21, .27), (.255, .285), (.27, .33)] + [(.27 * math.cos(a), 1.08 + .27 * math.sin(a)) for a in [i * pi / 24 for i in range(25)]]; plate(out, .24, M1, .045); plate([(-.284 + .568 * i / 48, .78 + .05 * math.cos(i / 48 * TAU * 2.5)) for i in range(49)] + [(.284 * math.cos(a), 1.08 + .284 * math.sin(a)) for a in [i * pi / 24 for i in range(25)]], .27, C, .05)
    [box(.05, .02, .3, mat('#3cbd98', .25), q * .1, -.115, .4, r=.009) for q in (-1, 1)]; random.seed(4); [sph(.018, matte('#f7d9a5'), random.uniform(-.2, .2), -.13, random.uniform(.92, 1.24), s=(1.3, .6, .8), ry=i) for i in range(16)]
@good
def lollipop():
    cyl(.028, .75, mat('#ffffff'), z=0); z = 1.0
    def d(p):
        cols = ['#ff4f8b', '#ffffff', '#ff9ac0', '#ffffff']
        for k in range(8):
            l = [(.5 + r / 40 * .52 * math.cos(k * TAU / 8 + r * .09), .5 + r / 40 * .52 * math.sin(k * TAU / 8 + r * .09)) for r in range(41)]; m = [(.5 + r / 40 * .52 * math.cos((k + 1) * TAU / 8 + r * .09), .5 + r / 40 * .52 * math.sin((k + 1) * TAU / 8 + r * .09)) for r in range(41)]; p.poly(l + m[::-1], cols[k % 4])
    plate(oval(.4, .4), .2, None, .095, front=tex(d), z=z); B = mat('#ffd23f'); [put(sph(.1, B), q * .09, -.05, .56, s=(1, .5, .72), ry=q * .35) for q in (-1, 1)]; sph(.045, B, 0, -.08, .56); [put(box(.07, .03, .19, B, r=.012), q * .07, -.05, .36, ry=q * -.35) for q in (-1, 1)]
@good
def cake():
    def wedge(h, m, z, k=1, b=.02): 
        pts = [(-.4 * k, -.05), (.4 * k, -.33 * k), (.44 * k, -.1), (.44 * k, .15), (.4 * k, .38 * k)]
        def f(b_): lo = [b_.verts.new((x, y, 0)) for x, y in pts]; hi = [b_.verts.new((x, y, h)) for x, y in pts]; b_.faces.new(lo[::-1]); b_.faces.new(hi); [b_.faces.new((lo[i], lo[(i + 1) % 5], hi[(i + 1) % 5], hi[i])) for i in range(5)]
        return put(bev(bm(f, m, 0), b), z=z)
    S = mat('#f6cf83', .7, coat=0, bump=(30, .5)); W = mat('#fff8ee', .3, sss=.3); wedge(.2, S, 0); wedge(.09, W, .19, 1.0); wedge(.05, mat('#e8203a', .1, coat=1), .27, .98); wedge(.2, S, .31); wedge(.13, mat('#ff86ac', .2, coat=.7, sss=.2), .5, 1.03, .045)
    [sph(.05, mat('#ff86ac', .2, coat=.7), x, -.05 - (x + .4) * .35 - .015, .5 - q, s=(1, .5, 1.6)) for x, q in ((-.25, .02), (-.08, .07), (.1, .03), (.27, .08))]
    sph(.13, W, .16, 0, .66, s=(1, 1, .7)); lathe(smooth([(0, 0), (.08, .06), (.135, .18), (.11, .27), (0, .3)], 5), mat('#e8182f', .12, coat=1), x=.16, z=.7); [leaf(.13, .035, matte(LEAF), 0, x=.16, z=.98, rx=1.1, rz=i * 1.05) for i in range(6)]
@good
def burger():
    B = mat('#e59a42', .3, coat=.5, sss=.1); lathe(smooth([(0, 0), (.36, 0), (.42, .06), (.42, .15), (.38, .2), (0, .2)], 5), B, sm=80); lathe(smooth([(0, .29), (.4, .29), (.44, .35), (.4, .42), (0, .42)], 5), mat('#6b3218', .6, bump=(25, .9)), sm=80)
    lathe([(0, .24), (.4, .24), (.46, .235), (.46, .255), (0, .27)], mat('#5fbf34', .4), rib=lambda a, z: 1 + .05 * math.sin(a * 11), sm=80); plate(rrect(.8, .8, .03, z=-.4), .035, mat('#ffc928', .25), .012, rx=pi / 2, rz=.2, z=.435); [put(plate([(-.13, 0), (.13, 0), (0, -.14)], .03, mat('#ffc928', .25), .01), x, -.39 + abs(x) * .35, .43, rx=-.15) for x in (-.18, .16)]
    lathe(smooth([(0, .45), (.38, .45), (.4, .48), (.38, .52), (0, .52)], 5), mat('#e33b2e', .15, coat=1), sm=80); lathe(smooth([(0, .52), (.4, .52), (.44, .57), (.42, .7), (.32, .85), (.16, .93), (0, .95)], 6), B, sm=80); random.seed(7)
    for i in range(30): a = i * 2.4; t = .1 + .85 * i / 30; r = .37 * math.sqrt(t); sph(.022, matte('#fff0c8'), r * math.cos(a), r * math.sin(a), .95 - .3 * t ** 1.6 + .005, s=(1, 1, .8))
@good
def cheese():
    C = mat('#ffc62b', .35, sss=.35, coat=.2); H = mat('#eda31a', .5)
    def f(b): lo = [b.verts.new(p) for p in ((-.45, -.22, 0), (.42, -.3, 0), (.42, .3, 0))]; hi = [b.verts.new((v.co.x, v.co.y, .62)) for v in lo]; b.faces.new(lo[::-1]); b.faces.new(hi); [b.faces.new((lo[i], lo[(i + 1) % 3], hi[(i + 1) % 3], hi[i])) for i in range(3)]
    o = bm(f, C, 0)
    for x, z, r in ((-.2, .42, .11), (.12, .2, .15), (.28, .47, .09), (-.12, .13, .07), (.06, .5, .055)):
        q = sph(r, H, x, -.225 - (x + .45) * .092 - r * .25, z); q.hide_render = True; m = o.modifiers.new('h', 'BOOLEAN'); m.operation = 'DIFFERENCE'; m.object = q; m.solver = 'EXACT'
    bev(o, .025)
@good
def apple():
    lathe(smooth([(0, .05), (.1, .015), (.2, .02), (.34, .16), (.42, .42), (.38, .66), (.24, .78), (.1, .76), (0, .68)], 7), mat('#e01f2d', .12, coat=1, sss=.15), rib=lambda a, z: 1 + .025 * math.cos(a * 5) * (1 if z < .3 else .5), sm=80); tube([(0, 0, .68), (.01, 0, .84), (.06, 0, .95)], .024, matte('#6d4423'), curve=True); leaf(.3, .1, mat('#5cc03a', .3), .2, x=.03, z=.84, ry=1.0, rz=-.35)
@good
def avocado():
    prof = [(.0 + .38 * math.sin(t) * (1 - .22 * (1 - math.cos(t)) / 2 * 1.0) * (1.0), .47 - .44 * math.cos(t) + (.17 * (1 - math.cos(t)) / 2)) for t in [i * TAU / 72 for i in range(72)]]; prof = [(x * (1 - .28 * max(0, z - .45)), z) for x, z in prof]
    sc = lambda k: [(x * k, .48 + (z - .48) * k) for x, z in prof]; plate(prof, .34, mat('#3c6b2a', .5, bump=(30, .6)), .15); plate(sc(.93), .1, mat('#9ed04a', .3, sss=.3), .03, y=-.14); plate(sc(.83), .1, mat('#f0ee9c', .3, sss=.4), .03, y=-.155); sph(.17, mat('#7a4421', .15, coat=1), 0, -.17, .37)
@good
def melon():
    def g(r, d, m, top, y=0): plate([(r * math.cos(a), top - (r + top - .56) * math.sin(a)) for a in [i * pi / 48 for i in range(49)]], d, m, .02, y=y)
    g(.5, .3, mat('#2f9c3c', .25, coat=.8), .56); g(.465, .31, mat('#e6f7c0', .4), .57); g(.43, .32, mat('#fb3f51', .25, sss=.3, coat=.5), .58)
    [sph(.028, mat('#2a1712', .1, coat=1), .34 * r * math.cos(a), -.162, .55 - .33 * r * math.sin(a), s=(.8, .5, 1.3), ry=(a - pi / 2)) for r, a in ((1, .35), (1, .95), (1, 1.57), (1, 2.19), (1, 2.79), (.45, .8), (.45, 2.34))]
    grp(mine(), ry=.3, z=.1, x=-.03)
@good
def pineapple():
    Y = mat('#f7a81b', .35, coat=.3); lathe(smooth([(0, 0), (.2, .01), (.31, .15), (.34, .4), (.3, .65), (.18, .78), (0, .8)], 6), mat('#d9820f', .5), sm=80)
    for j in range(8):
        z = .07 + j * .092; r = .315 * math.sin(pi * min(.93, max(.12, (z + .1) / 1.0))) ** .5 + .01; n = 13
        for i in range(n): a = (i + (j % 2) * .5) * TAU / n; sph(.072, Y, r * math.cos(a), r * math.sin(a), z, s=1); 
    G1, G2 = mat('#3aa33a', .35), mat('#5fc04a', .35); [leaf(.5 - .09 * k, .07, [G1, G2][(i + k) % 2], .55 - .2 * k, z=.74 + .03 * k, rx=-(.75 - .3 * k), rz=i * TAU / 8 + k * .4 + pi) for k in range(3) for i in range(8)]
@good
def strawberry():
    lathe(smooth([(0, 0), (.09, .03), (.25, .22), (.38, .5), (.37, .72), (.22, .84), (0, .85)], 7), mat('#ee1f3a', .13, coat=1, sss=.2), sm=80); S = mat('#ffdf6b', .4)
    for j, (z, r, n) in enumerate(((.14, .17, 6), (.28, .285, 9), (.42, .355, 11), (.56, .392, 12), (.7, .38, 11))): [sph(.02, S, r * math.cos(a), r * math.sin(a), z, s=(1, 1, 1.5)) for a in [(i + j % 2 * .5) * TAU / n for i in range(n)]]
    [leaf(.36, .1, mat('#4cb43a', .35), -.3, z=.83, rx=1.35, rz=i * TAU / 8 + .2) for i in range(8)]; tube([(0, 0, .82), (0, 0, .95), (.06, 0, 1.03)], .025, matte('#4f9a35'), curve=True)
@good
def carrot():
    O = mat('#ff7d1a', .3, coat=.4, sss=.2); prof = smooth([(0, 0), (.035, .01), (.12, .3), (.18, .6), (.19, .74), (.12, .82), (0, .83)], 6)
    for x, y, a, s in ((-.17, .06, .13, .95), (.19, .05, -.14, .92), (0, -.12, 0, 1)):
        g = [lathe(prof, O, sm=80)] + [lathe([(.0475 + z * .2175 + .0, z - .008), (.052 + z * .217, z), (.0475 + z * .2175, z + .008)], '#e0660f', close=False) for z in (.22, .36, .46, .6)]; grp(g, x=x, y=y, ry=a, s=s); [leaf(.52, .075, mat(['#3aa83c', '#62c247'][i % 2], .4), .3, x=x + .82 * math.sin(a), y=y, z=.78 * s, rx=-.28, rz=i * 1.3) for i in range(5)]
@good
def mushroom():
    lathe(smooth([(0, 0), (.2, 0), (.24, .06), (.18, .25), (.16, .5), (0, .55)], 6), mat('#fff3dc', .5, sss=.3), sm=80); R = mat('#e4232f', .12, coat=1); prof = smooth([(.1, .5), (.38, .42), (.47, .46), (.45, .62), (.33, .84), (.16, .96), (0, .98)], 7); lathe(prof, R, sm=80); lathe([(0, .47), (.4, .425), (.44, .445)], mat('#ffe8c4', .6), rib=lambda a, z: 1 + .01 * math.cos(a * 40), close=False, sm=20)
    W = mat('#ffffff', .4)
    for a, z, r in ((-1.75, .72, .1), (-.85, .62, .085), (-2.6, .6, .08), (-1.2, .9, .07), (.3, .75, .1), (2.2, .8, .1), (-1.35, .53, .05), (-2.15, .5, .045), (-2.5, .85, .055)):
        R_ = min((abs(p[1] - z), p[0]) for p in prof if p[0] > .12)[1]; n = Vector((math.cos(a) * R_, math.sin(a) * R_, (z - .4) * .9)).normalized(); o = sph(r, W, s=(1, 1, .3)); o.matrix_world = Matrix.Translation((R_ * math.cos(a), R_ * math.sin(a), z)) @ n.to_track_quat('Z', 'Y').to_matrix().to_4x4() @ o.matrix_world
@good
def banana():
    Y = mat('#ffd21c', .3, coat=.4, sss=.15); pts = [(.55 * math.cos(a) - .32, 0, .64 + .56 * math.sin(a)) for a in [-1.9 + i * 2.35 / 24 for i in range(25)]]
    for k, (rz, x, y) in enumerate(((-.34, -.05, .1), (0, 0, 0), (.34, .05, -.08))):
        old = set(bpy.context.collection.objects); tube(pts, .115, Y, radii=lambda t: .32 + .75 * math.sin(pi * min(1, max(0, t * .92 + .05))) ** .55); sph(.05, matte('#5a3d1c'), *pts[0]); grp([o for o in bpy.context.collection.objects if o not in old], x=x, y=y, rz=rz, ry=.1 * (k - 1) + .08)
    tube([(.19, 0, .8), (.2, 0, .98), (.21, 0, 1.1)], .07, matte('#9a8a2a')); grp(mine(), x=.08)
@good
def aubergine():
    V = mat('#5a2391', .08, coat=1); lathe(smooth([(0, 0), (.18, .02), (.31, .16), (.33, .36), (.25, .62), (.19, .85), (.15, 1.0), (0, 1.04)], 7), V, sm=80, ry=.08); G1 = mat('#4fb03c', .4); [leaf(.34, .085, G1, -.35, x=.085, z=1.04, rx=pi - .33, rz=i * TAU / 6) for i in range(6)]; sph(.15, G1, .083, 0, 1.0, s=(1, 1, .5)); tube([(.085, 0, 1.03), (.1, 0, 1.18), (.17, 0, 1.28)], .042, G1, curve=True)
@good
def cactus():
    lathe([(0, 0), (.22, 0), (.235, .02), (.29, .3)], '#ff8b5e'); lathe([(.29, .28), (.33, .29), (.33, .39), (.3, .4), (.28, .36), (0, .36)], '#ff9d73', sm=50); lathe([(0, .37), (.28, .37)], matte('#6b4630')); C = mat('#46b55a', .45, coat=.2); rib = lambda a, z: 1 + .06 * math.cos(a * 10)
    lathe(smooth([(0, .34), (.19, .36), (.23, .6), (.22, .95), (.14, 1.13), (0, 1.17)], 6), C, rib=rib, sm=80, seg=120)
    for q, z, h in ((1, .66, .22), (-1, .55, .3)): tube([(q * .18, 0, z), (q * .34, 0, z + .02), (q * .37, 0, z + .1), (q * .37, 0, z + h)], .085, C, curve=True)
    W = mat('#fff7d8', .5); [sph(.012, W, .24 * math.cos(a), .24 * math.sin(a), z, s=(1, 1, 2)) for z in (.5, .62, .74, .86, .98) for a in [-pi / 2 + (i - 2) * TAU / 10 for i in range(5)]]; F = mat('#ff5fa2', .4); [sph(.075, F, .085 * math.cos(a), -.06 + .085 * math.sin(a), 1.19, s=(1, 1, .6)) for a in [i * TAU / 6 for i in range(6)]]; sph(.05, '#ffd23f', 0, -.07, 1.23); eyes(.075, -.225, .8, .03); tube([(-.035, -.232, .74), (0, -.236, .722), (.035, -.232, .74)], .009, '#1c1420', curve=True)
@good
def daisy():
    lathe(smooth([(0, 0), (.22, 0), (.32, .1), (.33, .24), (.25, .4), (.22, .46)], 6) + [(.25, .48), (.24, .5), (.2, .48), (0, .44)], mat('#3f8df0', .12, coat=1)); [sph(.03, '#ffffff', .33 * math.cos(a), .33 * math.sin(a), .2) for a in [i * TAU / 12 for i in range(12)]]; S = mat('#4fae3f', .45)
    for x, z, r, y in ((0, 1.17, .24, -.08), (-.27, .86, .19, -.02), (.28, .9, .19, -.02)):
        tube([(x * .1, 0, .42), (x * .5, .02, z * .7), (x, y + .03, z)], .022, S, curve=True)
        for i in range(11): o = sph(r * .42, mat('#ffffff', .5, sss=.2), s=(.6, .28, 1)); put(o, z=r * .66); put(o, ry=i * TAU / 11); put(o, x, y, z, rx=-.12)
        sph(r * .36, mat('#ffc21c', .5, bump=(60, .8)), x, y - .03, z, s=(1, .6, 1))
    [leaf(.32, .09, S, .3, z=.44, rx=-.75, rz=a) for a in (.6, -.7, 2.6, 3.6)]
@good
def candle():
    lathe(smooth([(0, 0), (.33, 0), (.38, .04), (.385, .3), (.38, .62), (.36, .66)], 5) + [(.34, .66), (.34, .58), (0, .56)], mat('#7fd3c4', .1, coat=1, sss=.4))
    def d(p): p.disc(.5, p.h * .5, .22, '#ffffff'); [p.disc(.5 + .09 * math.sin(a), p.h * .5 - .09 * math.cos(a), .075, '#b48cf2', .045, a - pi / 2) for a in [i * TAU / 6 for i in range(6)]]; p.disc(.5, p.h * .5, .045, '#ffd23f')
    lathe([(.388, .14), (.392, .16), (.392, .5), (.388, .52)], None, wrap=tex(d, 1, .42, bg='#e6fbf6'), close=False); lathe([(0, .57), (.335, .57), (.34, .6)], mat('#fff6e0', .3, sss=.5)); tube([(0, 0, .56), (.01, 0, .7)], .014, matte('#3b2a20')); lathe(smooth([(0, .66), (.075, .74), (.08, .84), (.04, .97), (0, 1.08)], 6), mat('#ffa51f', .5, glow=2.2), sm=80); lathe(smooth([(0, .67), (.04, .73), (.035, .82), (0, .9)], 6), mat('#fff3b0', .5, glow=5), sm=80, y=-.06)
@good
def teddy():
    B, L, D = soft('#b9743a'), soft('#f0cf9c'), mat('#2a1712', .1, coat=1); sph(.3, B, z=.36, s=(1, .85, 1.08)); sph(.2, L, 0, -.13, .36, s=(1, .7, 1.1)); sph(.29, B, 0, -.02, .85, s=(1.08, .92, .95)); sph(.125, L, 0, -.25, .78, s=(1.1, .8, .85)); sph(.045, D, 0, -.355, .82, s=(1.3, .8, .9)); tube([(-.05, -.35, .74), (0, -.355, .72), (.05, -.35, .74)], .009, D, curve=True)
    for q in (-1, 1): sph(.115, B, q * .23, .0, 1.08, s=(1, .6, 1)); sph(.07, L, q * .23, -.055, 1.08, s=(1, .4, 1)); put(sph(.12, B), q * .31, -.08, .47, s=(.75, .8, 1.5), ry=q * -.5); sph(.145, B, q * .23, -.2, .13, s=(1, 1.1, 1)); sph(.085, L, q * .235, -.335, .14, s=(1, .4, 1)); 
    eyes(.105, -.26, .91, .036); R = mat('#e4323f', .35); [put(sph(.1, R), q * .09, -.24, .6, s=(1, .5, .7), ry=q * .25) for q in (-1, 1)]; sph(.04, R, 0, -.29, .6)
@good
def duck():
    Y = mat('#ffd21c', .12, coat=1, sss=.2); o = sph(.4, Y, 0, 0, .33, s=(1.05, .92, .82)); sph(.27, Y, -.1, -.03, .84); O = mat('#ff7a1a', .2, coat=.7); sph(.12, O, -.2, -.29, .79, s=(1.25, 1, .42)); sph(.1, O, -.19, -.28, .75, s=(1.05, .9, .35)); put(sph(.2, Y), .37, .05, .53, s=(1, .6, .55), ry=-.75); put(sph(.21, mat('#f5bd0e', .15, coat=1)), .16, -.33, .36, s=(1.15, .35, .72), ry=-.2); sph(.09, Y, -.04, 0, 1.12, s=(.6, .6, 1)); eyes(.115, -.262, .92, .042, dx=-.14)
@good
def bunny():
    B, L = soft('#f3a6c8'), soft('#fff0f5'); sph(.28, B, z=.32, s=(1, .85, 1.1)); sph(.18, L, 0, -.13, .32, s=(1, .7, 1.1)); sph(.27, B, 0, -.03, .78, s=(1.06, .92, .92)); sph(.1, L, 0, -.25, .71, s=(1.25, .7, .8)); sph(.032, '#e8457f', 0, -.33, .745, s=(1.3, .8, .9)); tube([(-.04, -.32, .69), (0, -.33, .675), (.04, -.32, .69)], .008, '#7a2b4c', curve=True)
    for q in (-1, 1): put(sph(.1, B), q * .14, .02, 1.22, s=(.85, .5, 2.4), ry=q * .16); put(sph(.06, soft('#ffd3e4')), q * .14, -.03, 1.22, s=(.8, .4, 2.9), ry=q * .16); put(sph(.1, B), q * .28, -.09, .42, s=(.75, .8, 1.5), ry=q * -.5); sph(.13, L, q * .19, -.2, .11, s=(.9, 1.3, .8))
    eyes(.1, -.255, .83, .035); T = mat('#46b0f2', .35); [put(sph(.09, T), q * .08, -.22, .55, s=(1, .5, .7), ry=q * .25) for q in (-1, 1)]; sph(.036, T, 0, -.265, .55)
@good
def robot():
    B, S, D = mat('#39a9d6', .2, coat=.8), metal('#cfd8e2', .25), mat('#1d2b44', .1, coat=1); box(.56, .36, .42, B, z=.2, r=.06); box(.62, .42, .4, B, z=.72, r=.09); box(.48, .03, .24, D, y=-.2, z=.8, r=.012); cyl(.09, .12, S, z=.61); [cyl(.075, .02, mat('#7dffb0', .3, glow=1.6), q * .12, -.222, .92, rx=pi / 2) for q in (-1, 1)]; tube([(0, 0, 1.1), (0, 0, 1.24)], .018, S); sph(.055, mat('#ff4d5e', .15, coat=1), z=1.28)
    for q in (-1, 1): sph(.085, S, q * .32, 0, .54); tube([(q * .33, 0, .54), (q * .4, -.02, .4), (q * .38, -.1, .28)], .045, S, curve=True); sph(.075, mat('#ffb21f'), q * .38, -.12, .25); box(.2, .3, .12, mat('#ffb21f', .25), q * .15, -.02, 0, r=.045); cyl(.055, .12, S, q * .15, 0, .1); sph(.07, S, q * .32, 0, .92, s=(.6, 1, 1))
    [cyl(.035, .02, mat(c, .2), x, -.18, .47, rx=pi / 2) for x, c in ((-.13, '#ff4d5e'), (0, '#ffd23f'), (.13, '#7be04e'))]; box(.3, .02, .05, D, y=-.18, z=.3, r=.008)
@good
def rocket():
    lathe(smooth([(.13, .18), (.24, .3), (.29, .6), (.22, .95)], 6), mat('#f4f7fb', .15, coat=.9), sm=60); lathe(smooth([(.222, .94), (.15, 1.15), (.05, 1.33), (0, 1.37)], 6), mat('#ee2f3e', .15, coat=1), sm=60); tor(.225, .018, metal(), z=.945, rx=pi / 2); tor(.115, .03, metal('#ffcb3d', .2), y=-.27, z=.68); cyl(.105, .03, mat('#3fb4f5', .05, coat=1), y=-.26, z=.68, rx=pi / 2)
    F = mat('#ee2f3e', .15, coat=1); [put(plate(smooth([(.12, .62), (.34, .42), (.42, .02), (.33, 0), (.22, .16), (.1, .24)], 6), .07, F, .03), rz=a) for a in (0, pi, -pi / 2 + .0, pi / 2)]; lathe([(.14, .2), (.17, .1), (.15, .1), (0, .14)], metal('#8d97a5')); lathe(smooth([(.0, 0), (.09, .08), (.12, .14)], 5), mat('#ffa51f', .5, glow=2.5), sm=80); lathe([(.262, .4), (.274, .46), (.27, .46)], '#ee2f3e', close=False)
@good
def gift():
    B, R = mat('#2f7df0', .25, coat=.6), mat('#ffcf33', .2, coat=.8)
    def d(p): [p.disc(x / 5 + (y % 2) * .1, y / 6, .03, '#8fc0ff') for x in range(7) for y in range(7)]
    box(.72, .62, .6, None, front=tex(d, 1, .85, bg='#2f7df0'), r=.02); box(.8, .7, .17, B, z=.58, r=.025); box(.15, .635, .6, R, r=.012); box(.155, .72, .175, R, z=.58, r=.012); [put(tor(.12, .042, R, s=(1.35, 1.6, .85)), q * .17, 0, .87, ry=q * -.35) for q in (-1, 1)]; sph(.075, R, 0, -.02, .82, s=(1, 1.1, .8))
@good
def rings():
    cyl(.4, .1, mat('#f7e6c8', .4), b=.045); z = .1
    for r, c in ((.3, '#e8303a'), (.265, '#ff9a1f'), (.23, '#ffd92e'), (.19, '#46b94a'), (.15, '#3a8df0')): h = .1; tor(r - .0, .1, mat(c, .12, coat=1), z=z + .1, rx=pi / 2, s=(1, 1, 1)); z += .178
    sph(.13, mat('#e8303a', .12, coat=1), z=z + .1)
@good
def ball():
    cs = ['#ee2f3e', '#ffffff', '#ffc928', '#ffffff', '#2f8df0', '#ffffff']; r = .43; me = bm(lambda b: bmesh.ops.create_uvsphere(b, u_segments=72, v_segments=40, radius=r), None, 180)
    for c in cs: me.data.materials.append(mat(c, .12, coat=1))
    for f in me.data.polygons: f.material_index = int(((math.atan2(f.center.y, f.center.x) + TAU) % TAU) / TAU * 6) % 6
    put(me, z=r, rx=.55, ry=.35, rz=.3); v = Vector((0, 0, 1)); o = sph(.1, '#ffffff', z=r - .012, s=(1, 1, .25)); o.matrix_world = me.matrix_world @ Matrix.Translation((0, 0, r - .01)) @ Matrix.Diagonal((1, 1, .2, 1))
@good
def clock():
    R = mat('#f0463c', .12, coat=1); z = .5; put(cyl(.38, .24, R, b=.06), y=.12, z=z, rx=pi / 2)
    def d(p): [p.line([(.5 + .4 * math.sin(a), .5 - .4 * math.cos(a)), (.5 + (.34 if i % 3 else .3) * math.sin(a), .5 - (.34 if i % 3 else .3) * math.cos(a))], .035 if i % 3 == 0 else .02, '#3a3350') for i, a in enumerate([k * TAU / 12 for k in range(12)])]; p.line([(.5, .5), (.35, .36)], .05, '#3a3350'); p.line([(.5, .5), (.68, .3)], .035, '#3a3350'); p.disc(.5, .5, .045, '#f0463c')
    plate(oval(.31, .31), .03, None, .008, front=tex(d, bg='#fffaf0'), y=-.125, z=z); tor(.325, .03, metal('#ffd873', .2), y=-.125, z=z)
    for q in (-1, 1): put(lathe(smooth([(.16, 0), (.15, .06), (.09, .12), (0, .14)], 5), metal('#ffd873', .2), sm=80), q * .24, 0, .82, ry=q * .55); put(cyl(.045, .2, metal('#ffd873', .2), r2=.03), q * .27, 0, 0, ry=q * -.35)
    tube([(-.09, 0, .92), (-.07, 0, 1.03), (.07, 0, 1.03), (.09, 0, .92)], .022, R, curve=True)
@good
def books():
    def b(w, h, z, c, x, rz, band): grp([box(w, .5, h, mat(c, .4), r=.025), box(w - .05, .46, h - .07, matte('#fff6e2'), x=.045, y=.0, z=.035, r=.005)] + [box(.05, .505, h + .004, mat(band, .3), x=q, z=-.002, r=.012) for q in (-w * .32, w * .32)], x=x, z=z, rz=rz)
    b(.86, .21, 0, '#2c9f63', 0, .05, '#ffd23f'); b(.78, .19, .21, '#ee4b3e', .02, -.12, '#ffe9c4'); b(.7, .22, .4, '#3a72e0', -.02, .08, '#ffffff'); b(.6, .16, .62, '#ffb21f', .03, -.1, '#e4572e')
@good
def backpack():
    B, D, Y = mat('#f2763a', .5, coat=.15), mat('#c9501c', .5), mat('#ffd23f', .3); o = box(.74, .4, .98, B, r=.17); box(.54, .16, .4, D, y=-.21, z=.1, r=.07); box(.5, .14, .34, B, y=-.24, z=.12, r=.06); box(.62, .12, .34, D, y=-.17, z=.6, r=.06); [box(.07, .03, .36, Y, q * .16, -.245, .46, r=.012) for q in (-1, 1)]; [box(.1, .03, .07, metal('#ffe9a8'), q * .16, -.262, .53, r=.012) for q in (-1, 1)]; tube([(-.12, 0, .95), (-.1, 0, 1.09), (.1, 0, 1.09), (.12, 0, .95)], .032, D, curve=True); [box(.14, .24, .38, D, q * .38, -.02, .1, r=.06) for q in (-1, 1)]; box(.34, .02, .025, Y, y=-.312, z=.36, r=.008); cyl(.075, .02, '#ffffff', y=-.31, z=.25, rx=pi / 2) ; sph(.04, '#4db2ff', 0, -.33, .25, s=(1, .4, 1))
@good
def globe():
    r = .33; z = .74
    def d(p):
        for l in ([(.2, .2), (.42, .16), (.5, .28), (.4, .4), (.36, .52), (.26, .44), (.16, .34)], [(.38, .54), (.5, .56), (.52, .7), (.43, .88), (.38, .72)], [(.6, .22), (.8, .14), (1, .2), (1, .42), (.86, .5), (.78, .42), (.66, .4)], [(.6, .44), (.74, .46), (.78, .6), (.7, .78), (.62, .62)]): p.poly(smooth([(x, y * p.h) for x, y in l] + [(l[0][0], l[0][1] * p.h)], 8), '#5cc04a')
    o = lathe([(r * math.sin(a), -r * math.cos(a)) for a in [i * pi / 40 for i in range(41)]], None, wrap=tex(d, 1, .75, bg='#2f8fee'), sm=180); put(o, z=z, ry=.35); G1 = metal('#f0b840', .2); tube([(.4 * math.cos(a), 0, z + .4 * math.sin(a)) for a in [pi * .62 - i * pi * 1.12 / 40 for i in range(41)]], .024, G1); tube([(.02, 0, z - .42), (0, 0, .1)], .03, G1); lathe(smooth([(.0, 0), (.27, 0), (.28, .04), (.2, .08), (.06, .13), (0, .14)], 5), mat('#8a4f2b', .25, coat=.8), sm=60)
@good
def camera():
    B = mat('#ffcb3a', .25, coat=.6); box(.86, .3, .58, B, r=.07); box(.865, .31, .2, mat('#3a3350', .5, bump=(50, .4)), z=.17, r=.02); box(.3, .24, .16, B, z=.53, r=.05); box(.2, .02, .09, mat('#bfeaff', .05, coat=1, glow=.2), y=-.12, z=.56, r=.009); put(cyl(.24, .16, metal('#e7ecf2', .25), b=.02), y=-.1, z=.29, rx=pi / 2); put(cyl(.2, .1, mat('#2a2438', .3), b=.02), y=-.2, z=.29, rx=pi / 2); put(sph(.155, mat('#27407a', .02, coat=1)), y=-.28, z=.29, s=(1, .3, 1)); sph(.04, mat('#ffffff', .1, glow=1), -.055, -.325, .35, s=(1, .4, .7)); cyl(.055, .05, mat('#ee3a44', .2), .28, 0, .57); cyl(.05, .04, metal(), -.3, 0, .57); cyl(.03, .02, mat('#ff5a5f', .2, glow=.8), .33, -.14, .48, rx=pi / 2)
@good
def mug():
    B = mat('#7a5cf0', .1, coat=1); lathe([(0, 0), (.27, 0), (.32, .05), (.33, .1), (.33, .74), (.32, .77), (.29, .77), (.285, .72), (.28, .66), (0, .66)], B, x=-.08, sm=50); lathe([(0, .67), (.282, .67)], mat('#8a4b22', .15), x=-.08); put(tor(.17, .05, B, s=(1, 1, 1.15)), .27, 0, .39)
    H = mat('#ffffff', .2); hp = [(.0115 * 16 * math.sin(t) ** 3, .0115 * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))) for t in [(i + .5) * TAU / 80 for i in range(80)]]; plate(hp, .06, H, .008, x=-.08, y=-.315, z=.42)
    [put(sph(.07, mat('#fff4e6', .5, sss=.3)), -.08 + x, y, .7) for x, y in ((-.12, -.06), (.08, -.1), (.02, .1))]
@good
def soap():
    B = mat('#34c98e', .1, coat=1, sss=.25); lathe(smooth([(0, 0), (.27, 0), (.32, .05), (.33, .35), (.32, .62), (.22, .76), (.12, .8), (.11, .86)], 6), B, sm=60)
    def d(p): p.disc(.44, p.h * .56, .13, '#bff0ff'); p.disc(.44, p.h * .56, .105, '#e8fbff'); p.disc(.6, p.h * .4, .08, '#bff0ff'); p.disc(.6, p.h * .4, .06, '#e8fbff'); p.disc(.62, p.h * .68, .05, '#bff0ff'); p.disc(.4, p.h * .48, .025, '#ffffff')
    lathe([(.334, .14), (.338, .16), (.338, .56), (.333, .58)], None, wrap=tex(d, 1, .45, bg='#ffffff'), close=False); W = mat('#ffffff', .2); cyl(.14, .1, W, z=.84); cyl(.04, .16, W, z=.93); box(.17, .18, .08, W, z=1.07, r=.035); tube([(0, 0, 1.11), (-.2, -.05, 1.12), (-.28, -.07, 1.06)], .032, W, curve=True)
@good
def pencils():
    lathe([(0, 0), (.27, 0), (.29, .02), (.3, .6), (.28, .6), (.27, .1), (0, .1)], '#e6447e', sm=50); [lathe([(.301 + (z - .1) * .0, z), (.307, z + .01), (.307, z + .05), (.302, z + .06)], '#ffffff', close=False) for z in (.14, .4)]
    for x, y, a, c, h in ((-.14, .05, -.13, '#3a8df0', 1.18), (.15, .06, .16, '#46b94a', 1.12), (.02, .13, .02, '#ffb21f', 1.32), (-.02, -.1, -.04, '#ee3a44', 1.02), (.12, -.1, .12, '#8a5cf0', .95)):
        g = [lathe([(0, 0), (.062, 0), (.062, h - .2)], mat(c, .25), seg=6, sm=20), lathe([(.062, h - .2), (.022, h - .06)], matte('#f3cf9a'), seg=24, close=False), lathe([(.022, h - .06), (0, h)], mat(c, .3), seg=24)]; grp(g, x=x, y=y, z=.06, ry=a)
@good
def teapot():
    B = mat('#f4f0e6', .08, coat=1); lathe(smooth([(0, 0), (.2, 0), (.22, .03), (.34, .16), (.38, .34), (.32, .52), (.2, .6)], 6), B, sm=70); lathe(smooth([(.21, .59), (.2, .62), (.12, .69), (0, .71)], 5), mat('#e4474f', .1, coat=1), sm=70); sph(.055, mat('#e4474f', .1, coat=1), z=.75); tube([(.3, 0, .22), (.42, 0, .32), (.42, 0, .47), (.52, 0, .6)], .06, B, curve=True, radii=lambda t: 1.15 - .5 * t); tube([(-.32, 0, .46), (-.47, 0, .5), (-.5, 0, .32), (-.34, 0, .18)], .034, mat('#e4474f', .1, coat=1), curve=True)
    for i, a in enumerate((-2.25, -1.57, -.9)): 
        c = Vector((math.cos(a), math.sin(a), 0)); u = Vector((-math.sin(a), math.cos(a), 0)); [sph(.042, mat('#e4474f', .3), *(c * .375 + u * .055 * math.cos(b) + Vector((0, 0, .32 + .055 * math.sin(b)))), s=.9) for b in [k * TAU / 5 for k in range(5)]]; sph(.032, '#ffd23f', *(c * .4 + Vector((0, 0, .32))))
@good
def piggy():
    K = mat('#ff9bb5', .1, coat=1, sss=.2); D = mat('#f2718f', .15, coat=1); sph(.38, K, 0, .02, .47, s=(1.12, 1, .95)); sph(.14, D, 0, -.36, .43, s=(1.1, .5, .82)); [sph(.03, '#a83a58', q * .055, -.425, .43, s=(.8, .5, 1.3)) for q in (-1, 1)]; [put(sph(.12, D), q * .24, -.12, .83, s=(.8, .4, 1.1), ry=q * .45) for q in (-1, 1)]; [cyl(.09, .2, K, q * .22, y, 0, b=.03) for q in (-1, 1) for y in (-.16, .2)]; box(.22, .04, .02, mat('#8f2f4c', .4), z=.822, r=.008); put(cyl(.15, .035, metal('#ffc832', .18), b=.01), 0, .02, .94, rx=pi / 2); eyes(.16, -.31, .58, .04); [sph(.05, D, q * .28, -.28, .46, s=(1, .4, .7)) for q in (-1, 1)]
@good
def pizza():
    C, D = mat('#e59a45', .45, coat=.2, bump=(20, .3)), mat('#ffd04a', .3, coat=.5); plate([(-.4, .98), (0, .02), (.4, .98)], .16, D, .05); put(tube([(-.42, 0, 1.0), (-.2, 0, 1.07), (0, 0, 1.09), (.2, 0, 1.07), (.42, 0, 1.0)], .095, C, curve=True))
    for x, z, r in ((-.17, .8, .1), (.16, .83, .095), (.02, .56, .1), (-.02, .27, .055)): put(cyl(r, .05, mat('#d9352b', .3, coat=.5), b=.02), x, -.07, z, rx=pi / 2)
    for x, z, a in ((.0, .93, .4), (.17, .62, -.6), (-.14, .56, .9), (.04, .39, .2)): put(sph(.05, mat('#3fae3a', .3), s=(1.3, .5, .7)), x, -.1, z, ry=a)
@good
def grapes():
    m = mat('#8a3fd1', .12, coat=1, sss=.2); n = mat('#a65ae6', .12, coat=1, sss=.2); random.seed(3)
    for j, (z, k, r) in enumerate(((.14, 1, 0), (.3, 3, .13), (.48, 5, .22), (.67, 7, .29), (.85, 7, .27))): [sph(.135, [m, n][(i + j) % 2], r * math.cos(a), r * .8 * math.sin(a), z + random.uniform(-.02, .02)) for i, a in enumerate([-pi / 2 + (j % 2) * .4 + q * TAU / k for q in range(k)])]
    tube([(0, 0, .9), (.02, 0, 1.08), (.1, 0, 1.2)], .032, matte('#7a5230'), curve=True); [put(plate(smooth([(0, 0), (.1, .15), (.24, .13), (.2, .24), (.3, .36), (.13, .36), (0, .5), (-.13, .36), (-.3, .36), (-.2, .24), (-.24, .13), (-.1, .15), (0, 0)], 4), .05, mat(c, .3, coat=.4), .02), .02 + .02 * q, -.2, 1.04, ry=q * 1.9, rx=-.2, s=.85) for q, c in ((-1, '#57b944'), (1, '#45a636'))]
@good
def corn():
    Y = mat('#ffd02e', .15, coat=1, sss=.15); lathe(smooth([(0, .1), (.2, .2), (.23, .5), (.19, .95), (.09, 1.22), (0, 1.27)], 6), '#f2b21c')
    for j in range(15):
        z = .3 + j * .066; r = .225 - max(0, z - .5) ** 1.7 * .24; [sph(.05, Y, r * math.cos(a), r * math.sin(a), z, s=(1, 1, .8)) for a in [i * TAU / 14 + j * 0 for i in range(14)] if math.sin(a) < .3]
    for a, l, c in ((-.42, .95, '#4fae3b'), (.42, .9, '#4fae3b'), (0, .55, '#7bcc50')): leaf(l, .34, mat(c, .4, coat=.2), .12, x=a * .32, y=-.2 if a == 0 else -.1, z=.02, ry=a, rz=a * 1.2)
    cyl(.1, .16, mat('#7bcc50', .4), z=0)
@good
def pretzel():
    m = mat('#b5651d', .2, coat=.9); P = [(-.1, -.08, .16), (-.3, -.05, .1), (-.17, -.04, .42), (.1, .02, .62), (.36, .03, .84), (.24, 0, 1.08), (0, 0, .98), (-.24, 0, 1.08), (-.36, -.03, .84), (-.1, -.09, .62), (.17, -.04, .42), (.3, -.05, .1)]; P = P[1:]
    tube(P, .095, m, curve=True, radii=lambda t: .72 + .45 * math.sin(pi * t)); grp(mine(), s=(1.12, 1, 1)); random.seed(2); q = smooth(P, 6)
    for i in range(6, len(q) - 5, 3): x, y, z = q[i]; box(.04, .03, .04, '#ffffff', x * 1.12 + random.uniform(-.04, .04), y - .1, z + random.uniform(-.03, .05), r=.01, ry=random.random())
@good
def penguin():
    B, W_, O = mat('#2c3350', .3, coat=.6), mat('#ffffff', .4), mat('#ff9d1f', .25, coat=.6); lathe(smooth([(0, .05), (.27, .08), (.37, .3), (.35, .58), (.27, .82), (.26, .98), (.19, 1.14), (0, 1.2)], 7), B, sm=80); sph(.3, W_, 0, -.12, .4, s=(1, .9, 1.2)); [sph(.13, W_, q * .1, -.17, .97, s=(1, .75, 1.05)) for q in (-1, 1)]; eyes(.1, -.265, .98, .036); put(lathe([(.075, 0), (.05, .07), (0, .15)], O), y=-.25, z=.88, rx=pi / 2 + .15); [sph(.13, O, q * .16, -.17, .05, s=(1, 1.3, .4)) for q in (-1, 1)]; [put(sph(.22, B, s=(.35, .6, 1.25)), q * .39, 0, .52, ry=q * -.35) for q in (-1, 1)]
    R = mat('#ee3a4f', .6, coat=.1); put(tor(.265, .065, R), z=.79, rx=pi / 2); box(.13, .06, .3, R, .14, -.3, .5, r=.03, ry=-.1)
@good
def frog():
    F, L = mat('#5cc83f', .2, coat=.8), mat('#d9f5a0', .35); sph(.36, F, 0, .02, .34, s=(1.08, .95, .92)); sph(.27, L, 0, -.14, .29, s=(1, .85, .9)); sph(.34, F, 0, -.02, .72, s=(1.15, .92, .78)); [sph(.13, F, q * .2, -.06, .98) for q in (-1, 1)]; [sph(.1, '#ffffff', q * .2, -.13, 1.0, s=(1, .7, 1)) for q in (-1, 1)]; eyes(.2, -.2, 1.0, .05); tube([(-.22, -.275, .7), (-.11, -.33, .63), (0, -.35, .61), (.11, -.33, .63), (.22, -.275, .7)], .016, mat('#2e6b22', .4), curve=True); [sph(.05, mat('#ff9db0', .4), q * .29, -.24, .71, s=(1, .4, .7)) for q in (-1, 1)]
    [sph(.19, F, q * .33, -.02, .18, s=(.75, 1.2, .95)) for q in (-1, 1)]; [sph(.1, mat('#48b02f', .2, coat=.8), q * (.2 + .09 * k), -.32, .05, s=(.7, 1.2, .5)) for q in (-1, 1) for k in (0, 1)]
@good
def car():
    B = mat('#1fb6c9', .1, coat=1); W_ = mat('#d6f3ff', .05, coat=1); T, H = mat('#2a2838', .5), metal('#e7ecf2'); plate(rrect(.96, .36, .13, z=.14), .52, B, .06); plate(smooth([(-.32, .44), (-.24, .74), (-.12, .8), (.12, .8), (.24, .74), (.36, .44)], 6), .46, B, .05); [plate(l, .48, W_, .01) for l in ([(-.23, .5), (-.18, .71), (-.03, .73), (-.03, .5)], [(.03, .5), (.03, .73), (.17, .71), (.25, .5)])]
    for x in (-.27, .27): put(cyl(.165, .14, T, b=.04), x, -.2, .165, rx=pi / 2); put(cyl(.09, .15, H, b=.02), x, -.205, .165, rx=pi / 2)
    sph(.05, mat('#fff3a8', .1, glow=1), .45, -.17, .36, s=(.6, 1, 1)); box(.98, .5, .05, mat('#ffffff', .3), z=.25, r=.02); box(.5, .34, .04, H, z=.82, r=.015); [box(.05, .4, .05, H, q * .17, 0, .79, r=.012) for q in (-1, 1)]; box(.34, .28, .17, mat('#e98a3a', .4), z=.86, r=.03); box(.06, .29, .175, mat('#ffe2a8', .4), z=.86, r=.01)
@good
def umbrella():
    n = 8; cs = ['#ff4f6d', '#ffd23f', '#38b6ff', '#57cf6a']; R = .5
    for i in range(n):
        def f(b):
            g = []
            for j in range(9): t = j / 8 * 1.35; g.append([b.verts.new((R * math.sin(t) / .976 * math.cos(a), R * math.sin(t) / .976 * math.sin(a), .72 + .62 * math.cos(t) - (.05 * math.sin(pi * k / 6) * -1 if j == 8 else 0))) for k, a in enumerate([(i + q / 6) * TAU / n + .39 for q in range(7)])])
            for A, B in zip(g, g[1:]):
                for k in range(6): b.faces.new((A[k], A[k + 1], B[k + 1], B[k])) if A is not g[0] else b.faces.new((A[0], B[k + 1], B[k])) if k == 0 else b.faces.new((A[k], B[k + 1], B[k]))
        o = bm(f, mat(cs[i % 4], .3, coat=.5), 60); q = o.modifiers.new('t', 'SOLIDIFY'); q.thickness = .02
    M1 = metal('#e7ecf2'); tube([(0, 0, .2), (0, 0, 1.4)], .022, M1); W_ = mat('#a5673f', .25, coat=.7); tube([(0, 0, .3), (0, 0, .13), (.05, 0, .055), (.13, 0, .055), (.18, 0, .13), (.18, 0, .17)], .04, W_, curve=True)
@good
def gumball():
    R = mat('#e8323f', .12, coat=1); lathe(smooth([(0, 0), (.33, 0), (.34, .05), (.27, .12), (.24, .42), (.3, .5), (.3, .54)], 5), R, sm=60); box(.2, .1, .2, metal('#e7ecf2'), y=-.21, z=.17, r=.03); put(cyl(.055, .06, metal('#ffd873'), b=.01), y=-.26, z=.29, rx=pi / 2); random.seed(6); cs = ['#ff5f7e', '#ffd23f', '#4aa8ff', '#5fc24b', '#ff9a2e', '#b36bf0', '#ffffff']; done = []
    for i in range(900):
        a, u, q = random.random() * TAU, random.uniform(-1, .55), random.random() ** .33 * .28; p = Vector((q * math.sqrt(1 - u * u) * math.cos(a), q * math.sqrt(1 - u * u) * math.sin(a), .86 + q * u))
        if all((p - o).length > .125 for o in done): done.append(p); sph(.07, mat(cs[len(done) % 7], .15, coat=1), *p)
    C = mat('#e4f6ff', .03, coat=1).copy(); C.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = .16; sph(.36, C, z=.86); lathe(smooth([(.2, 1.15), (.24, 1.17), (.22, 1.23), (.08, 1.29), (0, 1.3)], 5), R, sm=60); sph(.05, metal('#ffd873'), z=1.32)
@good
def snowman():
    S = mat('#f6faff', .6, sss=.2, bump=(40, .25)); K = mat('#262a3f', .4); sph(.36, S, z=.33, s=(1.05, 1, .92)); sph(.265, S, z=.83); eyes(.09, -.245, .9, .032); put(lathe([(.045, 0), (0, .22)], mat('#ff8a1f', .4)), y=-.24, z=.83, rx=pi / 2 + .08); [sph(.035, K, 0, y, z) for y, z in ((-.35, .46), (-.375, .3))]; [sph(.02, K, x, -.255 + abs(x) * .2, .735 + abs(x) * .3) for x in (-.09, -.045, 0, .045, .09)]
    G1 = mat('#2fae66', .6, coat=.1); put(tor(.215, .065, G1), z=.63, rx=pi / 2); box(.13, .06, .28, G1, -.15, -.3, .36, r=.03, ry=.1); cyl(.27, .04, K, z=1.03); cyl(.18, .28, K, z=1.05); cyl(.186, .07, mat('#ee3a4f', .4), z=1.07, b=.005); [tube([(q * .32, 0, .45), (q * .42, -.02, .6), (q * .47, -.02, .74)], .022, matte('#7a5230'), curve=True) for q in (-1, 1)]
@good
def trophy():
    Y = mat('#ffb81f', .16, metal=.35, coat=1); lathe(smooth([(.06, .32), (.1, .4), (.27, .55), (.33, .8), (.35, 1.1)], 7) + [(.38, 1.12), (.38, 1.15), (.33, 1.15), (.31, .85), (.2, .6), (0, .52)], Y, sm=60); lathe(smooth([(.17, .2), (.14, .24), (.06, .28), (.06, .34)], 5), Y); [tube([(q * .33, 0, 1.03), (q * .48, 0, 1.0), (q * .46, 0, .78), (q * .27, 0, .63)], .034, Y, curve=True) for q in (-1, 1)]; box(.46, .4, .2, mat('#5a34a8', .15, coat=1), r=.04); box(.24, .02, .09, Y, y=-.205, z=.055, r=.008)
    plate([((.15 if i % 2 == 0 else .068) * math.sin(i * pi / 5), (.15 if i % 2 == 0 else .068) * math.cos(i * pi / 5)) for i in range(10)], .06, mat('#ffffff', .2, coat=1), .012, y=-.34, z=.86, rx=-.12)
@good
def octopus():
    P, L = mat('#ff6fa8', .15, coat=1, sss=.15), mat('#ffb3cf', .2, coat=.8); sph(.37, P, 0, .04, .74, s=(1.02, .95, 1.05)); sph(.3, P, 0, 0, .42, s=(1.1, 1, .7))
    for i, a in enumerate([-pi / 2 + (k - 2.5) * .52 for k in range(6)]): c, s_ = math.cos(a), math.sin(a); tube([(.16 * c, .16 * s_, .38), (.3 * c, .3 * s_, .2), (.4 * c, .38 * s_, .075), (.47 * c, .42 * s_, .12), (.46 * c, .4 * s_, .2)], .085, P, curve=True, radii=lambda t: 1.1 - .55 * t)
    eyes(.14, -.29, .68, .055, white=True); tube([(-.07, -.35, .53), (0, -.362, .5), (.07, -.35, .53)], .015, mat('#a83a68', .4), curve=True); [sph(.05, mat('#ff4f8b', .4), q * .27, -.25, .57, s=(1, .4, .7)) for q in (-1, 1)]; [sph(r, L, x, y, z, s=(1, .5, .8)) for x, y, z, r in ((-.14, -.18, .98, .06), (.1, -.17, 1.02, .045), (.21, -.18, .92, .035))]
ORDER = list(G)
