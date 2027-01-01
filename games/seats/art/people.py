# The guests: round, grown-up people, modelled from a few parts each. x is right, z up, they look to -y; feet at z = 0, about 1.6 high.
from kitb import *
import random
R = .3 # head
def skin(c, blush):
    """Skin with red cheeks and nose, painted by the distance to three points of the head."""
    key = ('skin', c); 
    if key in _mats: return _mats[key]
    m = mat(c, .5, coat=.05, sss=.12).copy(); t = m.node_tree; b = t.nodes['Principled BSDF']; n = t.nodes.new; L = t.links.new
    geo = n('ShaderNodeTexCoord'); col = n('ShaderNodeMix'); col.data_type = 'RGBA'; col.inputs['A'].default_value = lin(c); col.inputs['B'].default_value = lin(blush); tot = None
    for x, z, r, s in ((-.165, -.085, .105, .55), (.165, -.085, .105, .55)):
        d = n('ShaderNodeVectorMath'); d.operation = 'DISTANCE'; d.inputs[1].default_value = (x, -.24, z); L(geo.outputs['Object'], d.inputs[0])
        q = n('ShaderNodeMapRange'); q.interpolation_type = 'SMOOTHSTEP'; q.inputs['From Min'].default_value = r; q.inputs['From Max'].default_value = .02; q.inputs['To Max'].default_value = s; L(d.outputs['Value'], q.inputs['Value'])
        if tot: a = n('ShaderNodeMath'); a.operation = 'ADD'; L(tot, a.inputs[0]); L(q.outputs[0], a.inputs[1]); tot = a.outputs[0]
        else: tot = q.outputs[0]
    L(tot, col.inputs['Factor']); L(col.outputs['Result'], b.inputs['Base Color']); _mats[key] = m; return m
def wide(z): return 1 + .1 * max(-1, min(1, -z / R)) # the jaw is wider than the forehead
def face(x, z, out=0): # a point on the front of the head
    q = x / wide(z); y = math.sqrt(max(0, R * R - q * q - z * z)); return (x * (1 + out / R), -(y * .95 + out), z * (1 + out / R))
def on(az, el, r=1.0): # by angles, az 0 is the front
    z = R * math.sin(el); w = wide(z); c = R * math.cos(el); return (c * math.sin(az) * w * r, -c * math.cos(az) * .95 * r, z * 1.03 * r)
def shell(m, lo, hi, thick=.045, az=(-pi, pi), n=96, k=26, groove=0, waves=30, twist=0, flare=None, sm=70):
    """Hair lying on the head from el = lo(az) to hi(az), with combed grooves."""
    a0, a1 = az; full = a1 - a0 > TAU - .01; cols = n if full else n + 1; v = []; f = []
    for i in range(cols):
        a = a0 + (a1 - a0) * i / n; l, h = lo(a), hi(a)
        for j in range(k + 1):
            t = j / k; e = l + (h - l) * t; edge = min(1, (t * 7) ** .5 if t < 1 / 7 else 1) * (1 if h > 1.5 else min(1, ((1 - t) * 7) ** .5)) * (1 if full else min(1, (i / n * 9) ** .5, ((1 - i / n) * 9) ** .5))
            r = 1.005 + thick / R * edge * (1 + groove * math.sin(a * waves + twist * e)) + (flare(a, e) if flare else 0); v.append(on(a, e, r))
    for i in range(n if full else n):
        for j in range(k): p, q = i * (k + 1) + j, (i + 1) % cols * (k + 1) + j; f.append((p, q, q + 1, p + 1))
    me = bpy.data.meshes.new('h'); me.from_pydata(v, [], f); return _obj(me, m, sm)
from kitb import _obj, _mats
def hairm(c): return mat(c, .42, coat=.12, sheen=.25)
def knit(c): return mat(c, .82, coat=0, sheen=.5, bump=(70, .3))
def lock(pts, r, m, tip=.15): return tube([p for p in pts], r, m, curve=True, radii=lambda t: max(tip, math.sin(pi * min(1, .18 + t * .82)) ** .7))

# --- hair and what is worn on the head
TOP = [1.57] # how far up the hair goes: not through a hat
def h_short(c, m, side=1): 
    line = lambda a: .62 - .1 * math.cos(a * 2) if abs(a) < .95 else max(-.35, .72 - (abs(a) - .95) * 1.7)
    shell(m, line, lambda a: TOP[0], .05, groove=.16, waves=34, twist=3)
    if TOP[0] < 1: return
    for i in range(6): t = i / 5; lock([on(side * (.75 - t * .5), .85 + t * .1, 1.12), on(side * (.25 - t * .55), .92 + t * .1, 1.27), on(side * (-.5 - t * .35), .78 + t * .13, 1.18), on(side * (-.95 - t * .2), .5 + t * .2, 1.09)], .05, m)
def h_bun(c, m):
    line = lambda a: .72 - .5 * min(1, abs(a) / 1.5) ** 2 if abs(a) < 1.5 else max(-.5, .22 - (abs(a) - 1.5) * .9); shell(m, line, lambda a: 1.57, .045, groove=.2, waves=40, twist=6)
    lathe(smooth([(0, -.13), (.09, -.115), (.145, -.03), (.14, .05), (.08, .115), (0, .13)], 6), m, x=0, y=.03, z=R + .12, rib=lambda a, z: 1 + .035 * math.sin(a * 9 + z * 26))
    tor(.1, .022, mat('#e0574c', .5), 0, .03, R + .035, rx=pi / 2)
def h_bob(c, m, length=-.75):
    line = lambda a: .55 + .05 * math.cos(a * 3) if abs(a) < .62 else max(length, .55 - (abs(a) - .62) * 4.6)
    shell(m, line, lambda a: TOP[0], .07, groove=.13, waves=38, flare=lambda a, e: .1 * max(0, -e) if abs(a) > .6 else 0)
def h_long(c, m):
    h_bob(c, m, -.6)
    for q in (-1, 1):
        for i in range(5): a = q * (1.25 + i * .33); p = on(a, .1, 1.13); lock([p, (p[0] * 1.12, p[1] * 1.05 + .02, -.2), (p[0] * 1.16, p[1] * 1.05 + .03, -.42), (p[0] * .98, p[1] + .01, -.62)], .085, m, .3)
def h_curls(c, m, big=1):
    rnd = random.Random(5); shell(m, lambda a: .6 if abs(a) < .8 else max(-.45, .6 - (abs(a) - .8) * 2.4), lambda a: 1.57, .05)
    n = 150
    for i in range(n):
        z = 1 - 1.45 * (i + .5) / n; el = math.asin(z); a = (i * 2.39996 + pi) % TAU - pi
        if el < (.62 if abs(a) < .85 else max(-.45, .6 - (abs(a) - .85) * 2.4)): continue
        r = (.062 + rnd.random() * .024) * big; p = on(a, el, 1.16 + rnd.random() * .06 * big); tor(r * .62, r * .5, m, *p, rx=rnd.random() * 3, rz=rnd.random() * 3)
def h_ring(c, m): shell(m, lambda a: max(-.4, .1 - (abs(a) - 1.35) * .5), lambda a: .52 + .08 * math.sin(a * 2), .05, az=(1.3, TAU - 1.3), groove=.2, waves=40)
def h_none(c, m): pass
def brimhat(c, band):
    m = mat(c, .85, coat=0, sheen=.5, bump=(40, .25)); o = lathe([(0, .3), (.12, .315), (.21, .3), (.255, .24), (.275, .1), (.29, .0), (.36, -.022), (.45, -.012), (.475, .012), (.46, .022), (.36, .008), (.27, .02)], m, z=.2, y=.04, rx=-.13, close=False); deform(o, lambda v: Vector((v.x, v.y, v.z - (.05 * math.exp(-(v.x / .09) ** 2) if v.z > .24 else 0))))
    tor(.283, .03, mat(band, .5), 0, .035, .25, rx=pi / 2 - .13)
def flatcap(c):
    m = mat(c, .9, coat=0, sheen=.4, bump=(26, .5)); o = lathe([(.3, .02), (.335, .06), (.36, .12), (.32, .2), (.2, .25), (0, .265)], m, z=.17, y=.03, rx=-.1, close=False); 
    o = lathe([(0, .05), (.2, .045), (.3, .02), (.325, 0), (.3, -.012), (0, 0)], m, z=.215, y=-.17, rx=.0, s=(.9, .95, 1)); sph(.03, m, 0, .06, .435)
def beanie(c, d):
    m = mat(c, .9, coat=0, sheen=.5, bump=(30, .3)); lathe([(.325, .0), (.33, .08), (.3, .2), (.21, .3), (.1, .345), (0, .355)], m, z=.1, rx=.1, seg=96, rib=lambda a, z: 1 + .018 * math.cos(a * 30), close=False)
    lathe([(.31, -.05), (.348, -.04), (.352, .04), (.31, .05)], mat(d, .9, coat=0, sheen=.5), z=.13, rx=.1, seg=96, rib=lambda a, z: 1 + .016 * math.cos(a * 34), close=False); sph(.085, soft('#fff3df'), 0, .05, .48)
def raised(f, z): old = set(bpy.data.objects); f(); [put(o, z=z) for o in set(bpy.data.objects) - old]
def headscarf(c, dots):
    m = mat(c, .7, coat=.03, sheen=.4); line = lambda a: .55 - .2 * (abs(a) / 1.2) ** 2 if abs(a) < 1.2 else max(-1.1, .35 - (abs(a) - 1.2) * 5)
    shell(m, line, lambda a: 1.57, .06, groove=.06, waves=9, twist=4, flare=lambda a, e: .05 * max(0, math.cos(a + pi)))
    for i in range(46):
        z = 1 - 1.5 * (i + .5) / 46; e = math.asin(z); a = (i * 2.39996 + pi) % TAU - pi
        if e > line(a) + .14: sph(.02, mat(dots, .6), *on(a, e, 1.205), s=1)
    for q in (-1, 1): lock([(q * .02, -.2, -.31), (q * .1, -.27, -.33), (q * .15, -.27, -.41)], .045, m, .5)
    sph(.045, m, 0, -.24, -.315)
def beret(c):
    m = mat(c, .9, coat=0, sheen=.6, bump=(50, .25)); lathe([(.27, 0), (.33, .03), (.4, .08), (.37, .15), (.22, .2), (0, .215)], m, x=.04, y=.05, z=.19, ry=.2, rx=-.16, close=False); tube([(.08, .08, .4), (.09, .085, .455)], .015, m)
def glasses(c, r=.082, m=None):
    m = mat(c, .25, coat=.6)
    for q in (-1, 1): x, y, z = face(q * .108, .035, .035); tor(r, .013, m, x, y, z, rz=q * .3, rx=-.05); tube([(x + q * r * .93, y + .02, z), (q * .315, .02, .03)], .01, m)
    tube([(-.034, face(0, .05, .035)[1], .05), (0, face(0, .06, .042)[1], .058), (.034, face(0, .05, .035)[1], .05)], .011, m)
def beard(m, full=True):
    top = lambda a: -.42 + (.36 * (abs(a) / 1.25) ** 1.5) if full else -.62 + .3 * abs(a) ** 2; shell(m, lambda a: -1.45, top, .085 if full else .05, az=(-1.4, 1.4) if full else (-.6, .6), groove=.2, waves=26, k=22)
def tache(m, k=1): 
    for q in (-1, 1): x, y, z = face(q * .05, -.085, .03); lock([(0, face(0, -.075, .035)[1], -.075), (q * .07 * k, face(.07, -.09, .035)[1], -.088), (q * .135 * k, face(.13, -.08, .02)[1], -.075 - .02 * (2 - k))], .034, m, .25)

# --- the face
INK = '#2a1820'
def features(mood, sk, brow, nose=1.0, lash=False, lip=None):
    ink = mat(INK, .12, coat=1); up = {'ok': 0, 'blink': 0, 'happy': .02, 'sad': .012}[mood]
    for q in (-1, 1):
        if mood in ('ok', 'sad'):
            x, y, z = face(q * .108, .03, .004); sph(.038, ink, x, y, z, s=(.92, .5, 1.2)); sph(.013, mat('#ffffff', .2, glow=1), x - .012, y - .016, z + .017)
            if lash: tube([face(q * (.108 + .02), .075, .012), face(q * .158, .068, .016), face(q * .178, .085, .02)], .0065, ink)
        else:
            s = 1 if mood == 'happy' else -1; tube([face(q * .108 + .042 * math.cos(t), .02 + (.034 if s > 0 else .02) * s * math.sin(t), .008) for t in [pi * i / 10 for i in range(11)]], .0105, ink)
        tilt = {'sad': .034, 'ok': .012, 'blink': .012, 'happy': .008}[mood]; tube([face(q * .06, .112 + up + tilt, .012), face(q * .11, .132 + up, .014), face(q * .165, .112 + up - tilt, .012)], .0145, brow, curve=True, radii=lambda t: .6 + .5 * math.sin(pi * t))
    x, y, z = face(0, -.035, .015); sph(.047 * nose, sk, x, y, z, s=(1.05, .8, .92))
    mz = -.125; mo = mat(lip or '#8f3a3a', .4)
    if mood in ('ok', 'blink'): tube([face(x, mz - .016 * (1 - (x / .05) ** 2), .006) for x in [-.05 + .01 * i for i in range(11)]], .0095, mo)
    elif mood == 'sad': tube([face(x, mz - .028 + .024 * (1 - (x / .052) ** 2), .006) for x in [-.052 + .0104 * i for i in range(11)]], .0105, mo)
    else:
        pts = [(x, mz + .012 - 0 * x) for x in [-.075 + .015 * i for i in range(11)]] + [(.075 * math.cos(t), mz + .012 - .078 * math.sin(t)) for t in [pi * i / 14 for i in range(1, 14)]]
        o = plate(pts, .012, mat('#7a2430', .5), b=.004); deform(o, lambda v: Vector(face(v.x, v.z, .004 - v.y * .4))); o = plate([(p * .88, mz + .006 - .018 * (1 if i else 0)) for i, p in ((0, -.075), (0, .075), (1, .062), (1, -.062))], .01, mat('#ffffff', .3), b=.004); deform(o, lambda v: Vector(face(v.x, v.z, .009 - v.y * .4)))
        o = plate([(.04 * math.cos(t), mz - .043 + .018 * math.sin(t)) for t in [TAU * i / 24 for i in range(24)]], .01, mat('#ef7d7d', .4), b=.004); deform(o, lambda v: Vector(face(v.x, v.z, .008 - v.y * .4)))

# --- clothes: pictures wound around the body, 0..1 across the front half
def stripes(a, b, n=7): return lambda d: [d.rect(0, i * d.h / n, 1, d.h / n / 2, b) for i in range(n)]
def cardigan(open_, edge, btn): 
    def f(d): d.poly([(.36, 0), (.64, 0), (.525, .42), (.525, d.h), (.475, d.h), (.475, .42)], open_); d.line([(.36, 0), (.475, .42), (.475, d.h)], .018, edge); d.line([(.64, 0), (.525, .42), (.525, d.h)], .018, edge); [d.disc(.505, y * d.h, .014, btn) for y in (.55, .7, .85)]
    return f
def vest(shirt, btn): 
    def f(d): d.poly([(.33, 0), (.67, 0), (.5, .36)], shirt); d.line([(.5, .36), (.5, d.h)], .008, '#3a2418'); [d.disc(.5, y * d.h, .014, btn) for y in (.52, .68, .84)]
    return f
def dungaree(c, btn): 
    def f(d): d.rect(.33, .3 * d.h, .34, d.h, c, .02); d.rect(0, .62 * d.h, 1, d.h, c); d.rect(.34, 0, .055, .4 * d.h, c); d.rect(.605, 0, .055, .4 * d.h, c); d.disc(.367, .36 * d.h, .018, btn); d.disc(.633, .36 * d.h, .018, btn); d.rect(.42, .46 * d.h, .16, .15 * d.h, '#4a70a8', .015)
    return f
def dotted(c, n=6): return lambda d: [d.disc((i + (j % 2) / 2) / n, (j + .5) * d.h / 5, .017, c) for i in range(n + 1) for j in range(5)]
def check(b, c): return lambda d: [d.rect(i / 8, 0, 1 / 16, d.h, b) for i in range(8)] + [d.rect(0, i * d.h / 6, 1, d.h / 24, c) for i in range(6)]
def argyle(b, c): return lambda d: [d.poly([(x, y - .1), (x + .07, y), (x, y + .1), (x - .07, y)], b if (i + j) % 2 else c) for i in range(8) for j in range(5) for x, y in [((i + .5) / 7, j * d.h / 4)]]

P = [ # skin, blush, hair, hair colour, head wear, face extras, top colour, pattern, trousers, shoes, belly, extras
 dict(n='rosa', sk='#f3c3a1', bl='#e8776b', hair=h_bun, hc='#b4492c', lash=1, lip='#c03a48', top='#f0a63a', pat=cardigan('#fff1d8', '#d98a1f', '#7a3b2a'), leg='#6a3550', skirt=1, shoe='#a8342f', belly=.98),
 dict(n='kuno', sk='#eab58f', bl='#dd6f5c', hair=h_none, hc='#7b5036', beard=1, top='#3a7396', pat=check('#2c5d80', '#6fa3c2'), leg='#4a4038', shoe='#5a3522', belly=1.12),
 dict(n='hedi', sk='#f7d0b4', bl='#ea8a80', hair=h_bob, hc='#ece3d6', glass='#c23c5a', lash=1, lip='#c4485c', top='#c9476a', pat=dotted('#ffd9e2'), leg='#4b4a78', skirt=1, shoe='#3a3150', belly=1.05),
 dict(n='anton', sk='#c98b60', bl='#b85a44', hair=h_short, hc='#2a1c1a', hat=lambda: flatcap('#7a8450'), tache=1, top='#e9dcc0', pat=vest('#ffffff', '#6b4a2c'), vestc='#8c5a34', leg='#4b4f63', shoe='#40261c', belly=1.03),
 dict(n='frieda', sk='#8a583b', bl='#a8402f', hair=h_curls, hc='#2b1a17', lash=1, lip='#a63a3c', ear='#ffc93a', top='#ec6a45', pat=None, leg='#2c6470', shoe='#f0b23a', belly=1.0, scarf='#ffd66b'),
 dict(n='emil', sk='#f4caab', bl='#e58374', hair=h_short, hc='#d4d2d0', tache=1, bow='#c2352f', top='#7a4c86', pat=cardigan('#f3e9f5', '#5f3769', '#e8c05a'), leg='#3d3b57', shoe='#2c2233', belly=1.05),
 dict(n='gerda', sk='#ebbb98', bl='#de7d6c', hair=h_curls, hc='#9c93a4', glass='#2a6f86', lash=1, lip='#b8434a', top='#2f9688', pat=argyle('#7fd0be', '#1f6f66'), leg='#5c3a56', skirt=1, shoe='#4a2f44', belly=1.12),
 dict(n='otto', sk='#dda57d', bl='#cf6650', hair=h_short, hc='#50301f', hat=lambda: brimhat('#6a3b52', '#efab3f'), beard=1, top='#b83a37', pat=check('#8f2a2c', '#e8755f'), leg='#424a63', shoe='#3a241c', belly=1.08),
 dict(n='selma', sk='#bb7f56', bl='#ab4f3c', hair=h_none, hc='#3a2320', hat=lambda: headscarf('#2f7fa0', '#ffe39a'), lash=1, lip='#a8383f', top='#f3c652', pat=None, leg='#7d3c42', skirt=1, shoe='#4c2a2a', belly=1.02),
 dict(n='yusuf', sk='#a9714a', bl='#9c4634', hair=h_short, hc='#1f1716', beard=1, top='#5f86bd', pat=stripes('#5f86bd', '#eef3fa', 6), leg='#4c3c36', shoe='#e9e4da', belly=1.0),
 dict(n='mira', sk='#efc3a0', bl='#e57672', hair=h_long, hc='#33202c', lash=1, lip='#c23a55', up=1.15, hat=lambda: beret('#d9425f'), top='#f4e6d2', pat=stripes('#f4e6d2', '#35548a', 7), leg='#35548a', shoe='#c33a4c', belly=.95),
 dict(n='paul', sk='#704730', bl='#93352a', hair=h_ring, hc='#e4e0dc', glass='#f0b93c', top='#e98a34', pat=dungaree('#3d5f92', '#ffd668'), leg='#3d5f92', shoe='#6b3a22', belly=1.08),
 dict(n='greta', sk='#f6cdb0', bl='#ea857a', hair=h_long, hc='#efc25a', up=1.1, lash=1, lip='#c4485c', hat=lambda: beanie('#3f9d6a', '#fff3df'), top='#fff1dc', pat=stripes('#fff1dc', '#3f9d6a', 5), leg='#44507a', shoe='#8a4a30', belly=1.0),
 dict(n='nils', sk='#f5c7a6', bl='#e8705c', hair=h_short, hc='#d8692a', beard=1, top='#4f8a4c', pat=check('#3d7340', '#a9cf86'), leg='#4a4038', shoe='#5a3522', belly=1.1),
 dict(n='yuki', sk='#f3cda8', bl='#e88474', hair=h_bob, hc='#231d2b', lash=1, lip='#d0404e', ear='#ff7a5a', top='#ffcb2e', pat=cardigan('#ffffff', '#e0a51a', '#3a5f98'), leg='#3a5f98', shoe='#e0483f', belly=.96),
 dict(n='hugo', sk='#e6ab84', bl='#d9654e', hair=h_short, hc='#f2efea', hat=lambda: brimhat('#ecd08a', '#2f8fa0'), tache=1, top='#58c0c0', pat=dotted('#e6fbf8'), leg='#f0e4cc', shoe='#a8643a', belly=1.12),
 dict(n='amara', sk='#6b4230', bl='#a03a34', hair=h_bun, hc='#1d1416', glass='#ff6f8f', lash=1, lip='#c03a55', ear='#ffd24a', top='#8f5fd0', pat=argyle('#c3a2f0', '#7546b8'), leg='#4a2f6e', skirt=1, shoe='#ffb52e', belly=1.03),
 dict(n='viktor', sk='#f8d3bd', bl='#ec7a70', hair=h_ring, hc='#8a4a2a', tache=1, bow='#2f9d6a', top='#ef7f95', pat=vest('#ffffff', '#7a3b52'), vestc='#8a3b5a', leg='#5a3450', shoe='#33222e', belly=1.13),
 dict(n='lotte', sk='#f8d2b8', bl='#f08478', hair=h_curls, hc='#e0702e', glass='#2f9f8f', lash=1, lip='#d0485a', top='#3fb0c8', pat=dotted('#ffffff'), leg='#e8c24a', skirt=1, shoe='#c9403f', belly=1.0),
 dict(n='carlos', sk='#b97a52', bl='#a8503c', hair=h_short, hc='#1c1517', hat=lambda: flatcap('#3a5f98'), tache=1, top='#f2efe6', pat=stripes('#f2efe6', '#e0584a', 6), leg='#3a4a6e', shoe='#8a4a2a', belly=1.06),
 dict(n='priya', sk='#9a6342', bl='#a8443a', hair=h_long, hc='#17121a', up=1.1, lash=1, lip='#b8324a', ear='#ffd24a', top='#e8457f', pat=dotted('#ffd45a', 7), leg='#7a2f6a', skirt=1, shoe='#ffb52e', belly=.98),
 dict(n='finn', sk='#f9d6bd', bl='#f08a7c', hair=h_short, hc='#f0cf74', hat=lambda: raised(lambda: beanie('#ff8a3a', '#fff0d8'), .035), top='#6a78d8', pat=check('#5563c4', '#a9b4f2'), leg='#3f4a5c', shoe='#f2efe6', belly=.97),
 dict(n='nadia', sk='#e3b08a', bl='#d9705c', hair=h_none, hc='#3a2320', hat=lambda: headscarf('#e86a8f', '#fff0f4'), lash=1, lip='#b83a50', top='#58b090', pat=cardigan('#fff6ea', '#3f8f74', '#ffd24a'), leg='#40607a', skirt=1, shoe='#8a3a50', belly=1.05),
 dict(n='werner', sk='#f3c4a2', bl='#e8705c', hair=h_ring, hc='#f6f3ee', glass='#4a4f63', beard=1, top='#d9a13a', pat=vest('#ffffff', '#5a3a22'), vestc='#8a6a34', leg='#55606e', shoe='#4a2c1e', belly=1.15),
]
def head(p, mood):
    sk = skin(p['sk'], p['bl']); hm = hairm(p['hc']); o = sph(R, sk); deform(o, lambda v: Vector((v.x * wide(v.z), v.y * .95, v.z * 1.03)))
    for q in (-1, 1): sph(.062, sk, q * .312, .015, -.01, s=(.55, .8, 1.1)); 
    TOP[0] = p.get('up', .75) if p.get('hat') else 1.57; p['hair'](p['hc'], hm)
    if p.get('hat'): p['hat']()
    if p.get('beard'): beard(hm)
    if p.get('tache') or p.get('beard'): tache(hm, .95 if p.get('beard') else 1.15)
    if p.get('glass'): glasses(p['glass'])
    if p.get('ear'): [sph(.032, mat(p['ear'], .2, metal=.7), q * .335, -.03, -.1) for q in (-1, 1)]
    features(mood, sk, hm if p['n'] not in ('kuno',) else hairm('#6b4430'), 1.15 if p.get('beard') or p.get('tache') else 1, p.get('lash'), p.get('lip'))
def body(p, sit):
    sk = skin(p['sk'], p['bl']); b = p['belly']; up = .03 if sit else 0; z0 = .3 + up; sleeve = knit(p['top']); prof = smooth([(0, 0), (.2, .005), (.3 * b, .08), (.335 * b, .2), (.325 * b, .33), (.285, .47), (.23, .57), (.13, .635), (.1, .66), (0, .67)], 6)
    top = p['top']; m = knit(p.get('vestc') or top)
    if p['pat']: 
        im = tex(p['pat'], 1, .72, 640, p.get('vestc') or top); m = mat(im, .82, coat=0, sheen=.4, bump=(70, .25))
    lathe(prof, m, z=z0, s=(1, .86, 1), wrap=None, sm=60) if not p['pat'] else put_wrap(prof, m, z0)
    cyl(.1, .14, sk, z=z0 + .6); legm = mat(p['leg'], .75, coat=.03, sheen=.2, bump=(50, .15)); shoe = mat(p['shoe'], .35, coat=.3); sole = mat('#f1e6d6', .7)
    c = mat(p.get('collar', '#fff6e8'), .7, coat=0)
    if p.get('scarf'): tor(.155, .062, knit(p['scarf']), 0, -.01, z0 + .63, rx=pi / 2 + .1); lock([(.07, -.17, z0 + .6), (.11, -.27, z0 + .45), (.1, -.315, z0 + .28)], .065, knit(p['scarf']), .8)
    elif p.get('bow'): [put(sph(.055, mat(p['bow'], .5)), q * .06, -.175, z0 + .575, s=(1.1, .5, .8), ry=q * .3) for q in (-1, 1)]; sph(.028, mat(p['bow'], .5), 0, -.2, z0 + .575); tor(.125, .035, c, 0, 0, z0 + .62, rx=pi / 2 + .15)
    else: tor(.13, .04, sleeve if p['n'] in ('kuno', 'gerda', 'yusuf') else c, 0, -.005, z0 + .62, rx=pi / 2 + .12)
    for q in (-1, 1): # arms, the hands meet in front
        a = [(q * .235, .0, z0 + .53), (q * .35, -.03, z0 + .41), (q * .385 * (b + .02), -.1, z0 + .25), (q * .29, -.27, z0 + .155), (q * .15, -.35, z0 + .17)]; tube(a, .092, sleeve, curve=True, radii=lambda t: 1.08 - .28 * t); tor(.062, .022, sleeve, q * .165, -.345, z0 + .17, rz=q * 1.1 + pi / 2, rx=0)
        sph(.076, sk, q * .085, -.375, z0 + .175, s=(1.15, .85, .9)); sph(.03, sk, q * .05, -.405, z0 + .235, s=(.9, .9, 1.2))
    if sit:
        for q in (-1, 1):
            if not p.get('skirt'): tube([(q * .14, -.02, .38), (q * .17, -.3, .39), (q * .18, -.46, .345), (q * .175, -.5, .22), (q * .165, -.48, .1)], .125, legm, curve=True, radii=lambda t: 1.1 - .3 * t)
            else: tube([(q * .13, -.47, .3), (q * .13, -.47, .1)], .066, mat('#5a3b46', .6) if p['n'] != 'selma' else sk)
        if p.get('skirt'): 
            o = sph(1, legm, 0, -.25, .355, s=(.35, .33, .15)); lathe([(.31, 0), (.335, .02), (.31, .16), (.2, .22), (0, .23)], legm, y=-.25, z=.175, s=(1.06, .92, 1), rib=lambda a, z: 1 + .022 * math.sin(a * 16) * (1 if z < .1 else .3), close=True)
        fy = -.5
    else:
        for q in (-1, 1): tube([(q * .13, 0, .42), (q * .135, 0, .1)], .12 if not p.get('skirt') else .062, legm if not p.get('skirt') else (mat('#5a3b46', .6) if p['n'] != 'selma' else sk), radii=lambda t: 1.08 - .2 * t)
        if p.get('skirt'): lathe([(.33, 0), (.345, .02), (.315, .2), (.27, .33), (0, .34)], legm, z=.15, s=(1, .86, 1), rib=lambda a, z: 1 + .025 * math.sin(a * 16) * (1 if z < .15 else .3))
        fy = -.05
    for q in (-1, 1): sph(.105, shoe, q * .145, fy - .03, .065, s=(.92, 1.4, .72)); put(cyl(.1, .035, sole, b=.012), q * .145, fy - .03, 0, s=(.95, 1.42, 1))
def put_wrap(prof, m, z):
    o = lathe(prof, m, sm=60, span=pi * 1.15); return put(o, 0, 0, z, s=(1, .86, 1))
NECK = .3 + .67 + R - .045 # the height of the middle of the head, standing
