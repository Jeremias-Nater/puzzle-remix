# The twelve places, their benches, and small things. Rows of benches stand at y = 0, ROW and 2 * ROW; the guests wait in front, y < -2.5.
from kitb import *
import random
from kitb import _obj
SIZE = (9, 13.4); MID = 1.05; ROW = 3.56 # what a picture of a place shows, and its middle, in units on the screen above the front row
def rnd(s): return random.Random(s)
def two(a, b, scale=1.2, rough=.85, bump=None, lo=.42, hi=.58): # two colours in soft patches
    m = mat(a, rough, coat=0, bump=bump).copy(); t = m.node_tree; n = t.nodes.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = scale; n.inputs['Detail'].default_value = 5; c = t.nodes.new('ShaderNodeTexCoord'); r = t.nodes.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position = lo; r.color_ramp.elements[1].position = hi; r.color_ramp.elements[0].color = lin(a); r.color_ramp.elements[1].color = lin(b)
    t.links.new(c.outputs['Object'], n.inputs['Vector']); t.links.new(n.outputs[0], r.inputs[0]); t.links.new(r.outputs[0], t.nodes['Principled BSDF'].inputs['Base Color']); return m
def ground(m, y0=-30, y1=40, x=20, z=0): return box(2 * x, y1 - y0, .02, m, y=(y0 + y1) / 2, z=z - .02, r=0)
def sun(color='#fff0d2', power=3.4, rot=(.72, -.42, 0), soft_=.12):
    l = bpy.data.lights.new('s', 'SUN'); l.energy = power; l.angle = soft_; l.color = lin(color)[:3]; o = bpy.data.objects.new('s', l); bpy.context.collection.objects.link(o); o.rotation_euler = rot
def sky(s, c, k): b = s.world.node_tree.nodes['Background']; b.inputs[0].default_value = lin(c); b.inputs[1].default_value = k
def area(loc, size, power, color, aim):
    l = bpy.data.lights.new('l', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = size; l.energy = power; l.color = lin(color)[:3]; o = bpy.data.objects.new('l', l); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector(aim) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler()
def bulb(x, y, z, power, c='#ffc476', r=.12): l = bpy.data.lights.new('p', 'POINT'); l.energy = power; l.color = lin(c)[:3]; l.shadow_soft_size = r; o = bpy.data.objects.new('p', l); bpy.context.collection.objects.link(o); o.location = (x, y, z)
def leafy(x, y, z, r, cs, seed=1, n=26, s=(1, 1, .85)): # a round crown out of many balls
    q = rnd(seed); ms = [two(c, d, 5, .8, (14, .7)) for c, d in cs]
    for i in range(n):
        h = 1 - 2 * (i + .5) / n; a = i * 2.39996; w = math.sqrt(1 - h * h); k = r * (.38 + q.random() * .16); f = r * .68; o = bm(lambda b: bmesh.ops.create_icosphere(b, subdivisions=4, radius=k), ms[i % len(ms)], 0); o.data.polygons.foreach_set('use_smooth', [True] * len(o.data.polygons)); deform(o, lambda v: v * (1 + .1 * math.sin(v.x * 21 / r + i) * math.sin(v.y * 19 / r) * math.sin(v.z * 23 / r + 1))); put(o, x + w * math.cos(a) * f * s[0], y + w * math.sin(a) * f * s[1], z + h * f * s[2])
def flower(x, y, c, h=.2, r=.055, seed=0):
    q = rnd(seed); g = matte('#4d9a45'); tube([(x, y, 0), (x + .01, y, h)], .008, g); p = matte(c)
    for i in range(6): a = i * TAU / 6 + q.random(); sph(r * .52, p, x + math.cos(a) * r * .62, y + math.sin(a) * r * .5 - .01, h + math.sin(a) * r * .3, s=(1, 1, .55))
    sph(r * .36, matte('#ffcf3f'), x, y - .015, h + r * .28)
def tuft(x, y, s=.12, c='#5fb04c'): [tube([(x + i * .025, y, 0), (x + i * .05, y - .01, s * (1 - abs(i) * .15))], .013, matte(c), radii=lambda t: 1 - .75 * t) for i in (-2, -1, 0, 1, 2)]
def pot(x, y, s=1, c='#cf6f48', seed=1, bloom=('#ff7f96', '#fff2f0')):
    lathe([(0, 0), (.16 * s, 0), (.23 * s, .32 * s), (.26 * s, .33 * s), (.26 * s, .41 * s), (.21 * s, .41 * s), (.2 * s, .36 * s), (0, .36 * s)], matte(c), x=x, y=y); leafy(x, y, .58 * s, .3 * s, [('#4f9a4a', '#74bd5a')], seed, 14)
    q = rnd(seed)
    for i in range(16): a, e = q.random() * TAU, q.random() * 1.2; sph(.045 * s, matte(bloom[i % len(bloom)]), x + math.cos(a) * math.cos(e) * .33 * s, y - abs(math.sin(a)) * math.cos(e) * .33 * s, (.58 + math.sin(e) * .31) * s)
def string(p, q, sag, n, colors, glow=3, power=0, r=.085):
    f = lambda t: (p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, p[2] + (q[2] - p[2]) * t - sag * 4 * t * (1 - t)); tube([f(i / 40) for i in range(41)], .014, matte('#4a3a44'))
    for i in range(n): x, y, z = f((i + .5) / n); c = colors[i % len(colors)]; cyl(.03, .05, matte('#4a3a44'), x=x, y=y, z=z - .06, b=.008); sph(r, mat(c, .4, glow=glow), x, y, z - .06 - r, s=(1, 1, 1.15)); power and bulb(x, y - .15, z - .3, power, c)
def pine(x, y, h, snow=True, seed=0):
    cyl(.09 * h / 2, .4, matte('#6b4632'), x=x, y=y); g = two('#2f7a68', '#3f9478', 4, .85)
    for i in range(4):
        z = .25 * h / 2 + i * .22 * h; r = (.62 - i * .135) * h / 2; k = .42 * h; lathe([(0, 0), (r * .9, -.02), (r, .03), (r * .62, k * .42), (.02, k), (0, k)], g, x=x, y=y, z=z, rib=lambda a, zz: 1 + .07 * math.sin(a * 9 + i))
        if snow: lathe([(r * .7, k * .33), (r * .72, k * .36), (r * .4, k * .66), (.02, k * 1.03), (0, k * 1.03)], matte('#f7fbff'), x=x, y=y, z=z, rib=lambda a, zz: 1 + .1 * math.sin(a * 7 + i * 2), close=False)
def planks(x0, x1, y0, y1, cs, w=.32, seed=3, z=0, gap=.012, across=False):
    q = rnd(seed); a, b = (y0, y1) if across else (x0, x1); n = round((b - a) / w); w = (b - a) / n; ms = [mat(c, .72, coat=0, bump=(9, .12)) for c in cs]
    for i in range(n):
        t = (y0, y1) if not across else (x0, x1); p = t[0]
        while p < t[1] - .01: e = min(t[1], p + 2.2 + q.random() * 2.6); c = a + (i + .5) * w; L_ = e - p; across and box(L_ - gap, w - gap, .06, q.choice(ms), x=(p + e) / 2, y=c, z=z - .06, r=.012) or not across and box(w - gap, L_ - gap, .06, q.choice(ms), x=c, y=(p + e) / 2, z=z - .06, r=.012); p = e

# --- places
def garden(s):
    sky(s, '#cfe6ff', .75); sun(rot=(.75, -.5, 0), power=3.7); q = rnd(4); ground(two('#8fcf5c', '#a8dc6c', .9, .9, (30, .35)))
    for i in range(30): # stepping stones up the middle, a paved terrace in front
        y = -1.7 + i * .95; x = .16 * math.sin(i * 2.1); y < 9 and put(cyl(.36 + q.random() * .07, .06, two('#eadcc3', '#dccaa9', 3, .8), b=.025), x, y, -.02, s=(1.1, .9, 1), rz=q.random())
    box(9.4, 14, .08, matte('#cdb593'), y=-9.35, z=-.05, r=.03)
    for j in range(16):
        for i in range(-6, 7): box(.74, .74, .06, two(*[('#f0ddbd', '#e6cfa9'), ('#ecd3ad', '#dfc49b'), ('#f4e5ca', '#ead8b6')][q.randrange(3)], 2, .8), x=i * .78 + (j % 2) * .39, y=-2.78 - j * .78, z=-.012, r=.03)
    for x, k in ((-3.4, 1), (-2.1, 2), (2.1, 3), (3.4, 4)): # flower beds in front of the first row
        for i in range(24): flower(x + (q.random() - .5) * 1.5, -1.75 + (q.random() - .5) * .75, q.choice(['#ff6f8f', '#fff6f2', '#ffb03a', '#b98cf2', '#ff8fb6']), .16 + q.random() * .14, .075, i)
        for i in range(12): tuft(x + (q.random() - .5) * 1.6, -1.75 + (q.random() - .5) * .8, .17)
    for i in range(70): x = (q.random() - .5) * 8.6; y = q.random() * 11 - 1; abs(x) > .7 and (tuft(x, y, .1, q.choice(['#74bb4c', '#83c856'])) if i % 3 else flower(x, y, q.choice(['#ffffff', '#ffe27a']), .1, .045, i))
    # hedge, the old tree over the last row, lanterns
    for i in range(11): leafy(-4.6 + i * .92, 9.9, .62, .72, [('#4f9c4b', '#6cb757'), ('#5aa851', '#7cc562')], i, 16, (1, .8, 1))
    for i in range(26): sph(.07, matte(q.choice(['#ff8fa8', '#fff1f3'])), -4.6 + q.random() * 9.2, 9.2, .45 + q.random() * .8)
    tube([(2.55, 9.1, -.1), (2.5, 9.05, .9), (2.3, 9.0, 1.9), (1.7, 8.9, 2.9)], .3, two('#8a5b3d', '#74492f', 4, .9, (12, .8)), curve=True, radii=lambda t: 1.25 - .55 * t); tube([(2.4, 9, 1.6), (3.0, 8.8, 2.3), (3.6, 8.7, 2.8)], .17, two('#8a5b3d', '#74492f', 4, .9, (12, .8)), curve=True)
    G = [('#5fb04f', '#86cd5c'), ('#6fbd55', '#97d868'), ('#54a34c', '#78c258')]
    for i, (x, y, z, r) in enumerate([(1.2, 8.9, 3.2, 1.1), (2.6, 8.7, 3.5, 1.25), (3.9, 8.6, 3.2, 1.15), (-.1, 9.1, 3.5, .9), (2, 8.9, 4.4, 1.2), (3.5, 8.9, 4.5, 1.2), (.6, 9.1, 4.4, 1)]): leafy(x, y, z, r, G, 20 + i, 24)
    for i in range(22): a = q.random() * TAU; sph(.1, mat('#f0453a', .25), 2 + math.cos(a) * 2.3, 7.75 + q.random() * .3, 3.3 + math.sin(a) * 1)
    cyl(.05, 3.1, matte('#8a5b3d'), x=-3.7, y=8.9); string((-3.7, 8.8, 3.05), (1.4, 8.5, 3.0), .5, 7, ['#ffd98a', '#ff9a86', '#fff0c9'], 1.1, r=.13)
    for x, y, k in ((-3.75, 6.2, 3), (3.75, 5.2, 5), (-3.7, 2, 7), (3.7, 1.2, 9)): pot(x, y, 1.25, '#cf6f48', k, [('#ff7f96', '#fff2f0'), ('#ffb84a', '#fff0c0'), ('#b48cf0', '#f3e8ff')][k % 3])
    for x, y in ((-3.6, -4.5), (3.6, -4.2), (-3.7, -8.6), (3.7, -8.3)): pot(x, y, 1.4, '#4b89a6', round(x * 3 + 20), ('#ffffff', '#ff9fb4'))
def mountains():
    def ridge(y, h, w, c, d, seed, snow):
        q = rnd(seed); n = 90; m = 26; v = []; f = []; p = [(q.random() * 10 - 5, .6 + q.random() * .5) for _ in range(5)]
        for j in range(m):
            for i in range(n): x = (i / (n - 1) - .5) * w; t = j / (m - 1); e = max(max(0, 1 - abs(x - a) / 2.1) * b for a, b in p); v.append((x, y - 2.2 * (1 - t), max(-.5, h * e * t ** 1.1 + .16 * math.sin(x * 7 + t * 9) * t * (1 - t) * 3 + .1 * math.sin(x * 15 + t * 4) * t)))
        for j in range(m - 1):
            for i in range(n - 1): a = j * n + i; f.append((a, a + 1, a + n + 1, a + n))
        me = bpy.data.meshes.new('r'); me.from_pydata(v, [], f); mm = two(c, d, 1.5, .9).copy(); t = mm.node_tree; o = _obj(me, mm, 30)
        g = t.nodes.new('ShaderNodeTexCoord'); x = t.nodes.new('ShaderNodeSeparateXYZ'); r = t.nodes.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value = h * snow; r.inputs['From Max'].default_value = h * snow + .12; k = t.nodes.new('ShaderNodeMix'); k.data_type = 'RGBA'; k.inputs['B'].default_value = lin('#ffffff'); b = t.nodes['Principled BSDF']; was = b.inputs['Base Color'].links[0].from_socket
        L = t.links.new; L(g.outputs['Object'], x.inputs[0]); L(x.outputs['Z'], r.inputs['Value']); L(r.outputs[0], k.inputs['Factor']); L(was, k.inputs['A']); L(k.outputs['Result'], b.inputs['Base Color'])
    ridge(12.6, 3.7, 12, '#93a9da', '#8299cf', 3, .5); ridge(11.4, 1.75, 12, '#5f97a8', '#4f8797', 8, .7)
def cabin(s):
    sky(s, '#cfe0ff', .8); sun('#fff1da', 3.3, (.7, -.45, 0)); q = rnd(2); ground(two('#f4f8ff', '#e2ebfa', .8, .9, (6, .2)), z=-.35)
    box(60, .1, 30, mat('#8fc7f5', .9, coat=0, glow=.55), y=13.4, z=-10, r=0); mountains()
    for x, y, r in ((-2.4, 13, .3), (1.3, 13, .34)): [sph(r * k, mat('#ffffff', .9, coat=0, glow=.35), x + d * r, y, 2.75 + e * r, s=(1, .5, .8)) for d, e, k in ((0, 0, 1), (.9, -.15, .75), (-.9, -.2, .7), (.3, .4, .7))]
    RED = mat('#dc3b33', .28, coat=.7); DARK = mat('#a8242a', .35, coat=.5); CREAM = mat('#fff0d8', .5, coat=.2); STEEL = metal('#cfd6df', .3)
    planks(-2.72, 2.72, -1.5, 8.75, ['#d9a06a', '#cf9560', '#e0aa75', '#d59a64'], .34)
    box(5.7, 10.5, .3, DARK, y=3.6, z=-.38, r=.1)
    # the back wall with three large windows
    Y = 8.85; box(5.75, .2, .95, CREAM, y=Y, z=0, r=.05); box(5.75, .26, .16, RED, y=Y - .02, z=.9, r=.06); box(5.75, .3, .7, RED, y=Y, z=2.95, r=.16)
    for x, w in ((-2.72, .34), (-.93, .16), (.93, .16), (2.72, .34)): box(w, .24, 2.2, RED, x=x, y=Y, z=.95, r=.06)
    for x in (-1.83, 0, 1.83): # glints on the glass
        for d, w in ((-.32, .16), (-.08, .07)): o = plate([(d, 1.25), (d + w, 1.25), (d + w + .55, 2.75), (d + .55, 2.75)], .004, mat('#ffffff', .2, glow=.5), b=.001, x=x - .3, y=Y - .1); o.visible_shadow = False; bl = o.active_material.copy(); bl.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = .22; o.data.materials.clear(); o.data.materials.append(bl)
    for i in range(3): box(1.5, .03, .06, mat('#e6cfa6', .6), x=(i - 1) * 1.83, y=Y - .13, z=.45, r=.01)
    tube([(0, 8.6, 3.6), (0, 8.6, 4.7)], .17, STEEL); tube([(-9, 8.3, 4.05), (9, 8.3, 4.75)], .05, mat('#5a6070', .4)); [cyl(.2, .12, STEEL, x=x, y=8.3, z=4.4, rx=pi / 2, b=.03) for x in (-.28, .28)]; box(1, .24, .22, RED, y=8.35, z=4.05, r=.08)
    # low side walls, a rail to hold on to, straps
    for q_ in (-1, 1):
        box(.2, 9.9, .82, RED, x=q_ * 2.83, y=3.9, z=-.05, r=.08); box(.26, 9.95, .1, CREAM, x=q_ * 2.83, y=3.9, z=.75, r=.045); [box(.02, 1.9, .3, CREAM, x=q_ * 2.72, y=1.2 + i * 2.7, z=.25, r=.008) for i in range(3)]
        tube([(q_ * 2.6, -1.2, 0), (q_ * 2.6, -1.2, 1.7)], .045, STEEL); sph(.06, STEEL, q_ * 2.6, -1.2, 1.72)
    tube([(-2.5, 8.35, 2.62), (2.5, 8.35, 2.62)], .035, STEEL)
    for x in (-2, -1, 1, 2): tube([(x, 8.35, 2.6), (x, 8.34, 2.35)], .022, matte('#7a4a34')); tor(.1, .022, matte('#f4ead9'), x, 8.33, 2.22)
    # the platform in front
    box(5.7, .3, .1, mat('#ffcf3f', .5), y=-1.66, z=-.1, r=.03); box(9.6, 16, .3, two('#d9dfe9', '#cbd3df', 2, .85), y=-10, z=-.33, r=.05); box(9.6, .3, .02, mat('#ffcf3f', .6), y=-2.35, z=-.03, r=0)
    for j in range(8): [box(1.24, 1.24, .02, two(*[('#e4e9f1', '#d8dfe9'), ('#dde3ec', '#d0d8e4')][(i + j) % 2], 2, .8), x=(i - 3.5) * 1.28, y=-3.3 - j * 1.28, z=-.03, r=.008) for i in range(8)]
    for x, y, h in ((-4, 7.4, 2.4), (4.1, 6.6, 2.7), (-4.1, 3.8, 2.1), (4.0, 2.7, 2.2), (-3.9, .4, 2.3), (4.1, -.6, 2)): pine(x, y, h, True, round(y))
    for x, y in ((-3.9, -4.9), (3.9, -4.6)): # skis in a stand
        for i, c in enumerate(['#3a8fd0', '#ffb63d', '#e0504a']): box(.12, .05, 1.7, mat(c, .3, coat=.6), x=x + (i - 1) * .2, y=y, z=0, r=.02, rx=-.08); sph(.06, mat(c, .3), x + (i - 1) * .2, y + .14, 1.7, s=(1, .5, 1.5))
        box(.9, .5, .16, mat('#8a5a3a', .6), x=x, y=y, z=-.04, r=.04)
def ship(s):
    sky(s, '#cdeaff', .8); sun('#fff2d8', 3.7, (.72, -.5, 0)); q = rnd(6)
    m = two('#1f9ec4', '#38b6d3', .7, .18, (2.2, .9), .35, .65); ground(m, z=-.9)
    for i in range(60): x = (q.random() - .5) * 9; y = q.random() * 30 - 12; (abs(x) > 3 or y > 11) and tube([(x - .25, y, -.87), (x - .08, y + .05, -.84), (x + .1, y, -.86), (x + .28, y + .04, -.88)], .022, mat('#e9fbff', .5, coat=0), curve=True, radii=lambda t: math.sin(pi * (t * .9 + .05)))
    WHITE = mat('#fdfaf2', .35, coat=.4); RED = mat('#dc3f36', .3, coat=.5); NAVY = mat('#25507f', .4, coat=.4); BRASS = metal('#f0b84a', .25); WOOD = ['#e0ab72', '#d6a067', '#e8b67f', '#dba66d']
    # hull and deck
    o = [(-2.75, 11), (-2.75, 1), (-2.68, -.6), (-2.35, -1.55), (-1.6, -1.95), (1.6, -1.95), (2.35, -1.55), (2.68, -.6), (2.75, 1), (2.75, 11)]
    def slab(pts, z0, z1, m, r=.03):
        b = bmesh.new(); lo = [b.verts.new((x, y, z0)) for x, y in pts]; hi = [b.verts.new((x, y, z1)) for x, y in pts]; n = len(pts); b.faces.new(lo[::-1]); b.faces.new(hi); [b.faces.new((lo[i], lo[(i + 1) % n], hi[(i + 1) % n], hi[i])) for i in range(n)]; bmesh.ops.recalc_face_normals(b, faces=b.faces); me = bpy.data.meshes.new('s'); b.to_mesh(me); b.free(); return bev(_obj(me, m, 0), r)
    big = [(x * 1.06, y - (.16 if y < 0 else 0)) for x, y in o]; slab(big, -1.2, -.02, WHITE, .05); slab([(x * 1.012, y - .02) for x, y in big], -.62, -.4, RED, .03); planks(-2.6, 2.6, -1.75, 9.2, WOOD, .3, 5); 
    # railing around the bow, open in the middle for the gangway
    for l in ([(-.75, -1.93), (-1.6, -1.93), (-2.35, -1.53), (-2.7, -.6), (-2.76, 1), (-2.76, 8.7)], [(.75, -1.93), (1.6, -1.93), (2.35, -1.53), (2.7, -.6), (2.76, 1), (2.76, 8.7)]):
        for z, r, mm in ((.62, .05, mat('#b8713f', .4, coat=.5)), (.33, .025, WHITE)): tube([(x, y, z) for x, y in l], r, mm)
        for (x, y), (x2, y2) in zip(l, l[1:]):
            n = max(1, round(math.dist((x, y), (x2, y2)) / 1.1)); [tube([(x + (x2 - x) * i / n, y + (y2 - y) * i / n, 0), (x + (x2 - x) * i / n, y + (y2 - y) * i / n, .6)], .032, WHITE) for i in range(n + 1)]
    for x, y in ((-2.72, 5.4), (2.72, 5.4), (-2.72, 1.9), (2.72, 1.9)): o = tor(.24, .075, WHITE, 0, 0, 0); put(o, x * .975, y, .42, rz=pi / 2 * .55 * (1 if x < 0 else -1)); 
    for x in (-1.75, 1.75): # life belts at the bow
        tor(.23, .075, WHITE, x, -1.98, .34); [tor(.23, .079, RED, x, -1.98, .34, arc=.5, ry=k * pi / 2) for k in range(4)]
    # the cabin with its awning over the last row
    box(4.7, 2.4, 2.35, WHITE, y=10.1, z=0, r=.09); box(4.95, 2.7, .16, NAVY, y=10, z=2.35, r=.06)
    for x in (-1.75, -.75, .75, 1.75): cyl(.29, .07, BRASS, x=x, y=8.93, z=1.5, rx=pi / 2, b=.03); cyl(.21, .05, mat('#6fd0ee', .08, coat=1, glow=.15), x=x, y=8.88, z=1.5, rx=pi / 2, b=.02)
    n = 14
    for i in range(n): # awning
        x = -2.55 + (i + .5) * 5.1 / n; c = mat('#e2473d' if i % 2 else '#fff6e6', .75, coat=0, sheen=.3); o = box(5.1 / n, 2.0, .04, c, r=.012); put(o, x, 7.95, 2.62, rx=.2); plate([(math.cos(t) * 5.1 / n / 2, math.sin(t) * .16) for t in [pi + pi * k / 12 for k in range(13)]], .035, c, b=.01, x=x, y=6.97, z=2.44)
    for x in (-2.5, 2.5): tube([(x, 7.0, 0), (x, 7.0, 2.42)], .045, WHITE); sph(.075, BRASS, x, 7, 2.46)
    lathe([(0, 0), (.62, 0), (.56, 1.5), (.5, 1.5), (.46, 1.3), (0, 1.3)], RED, x=1.2, y=10.2, z=2.5); lathe([(.612, 0), (.622, .02), (.6, .32), (.59, .33)], WHITE, x=1.2, y=10.2, z=3.05, close=False)
    for i, (d, z, r) in enumerate(((0, 4.25, .3), (-.35, 4.6, .4), (-.95, 4.8, .5), (-1.7, 4.9, .42))): leaf = sph(r, mat('#ffffff', .95, coat=0, glow=.3), 1.2 + d, 10.2, z)
    tube([(-1.5, 10, 2.4), (-1.5, 10, 4.6)], .05, mat('#b8713f', .4)); 
    for i, c in enumerate(['#ffcf3f', '#ffffff', '#dc3f36', '#3a8fd0', '#ffffff', '#ffcf3f']): x = -1.4 - i * .42; plate([(-.16, 0), (.16, 0), (0, -.32)], .02, matte(c), b=.005, x=x, y=9.9, z=4.35 - i * .27, ry=-.5)
    # gangway and pier
    box(1.3, 1.5, .07, mat('#c98d57', .6), y=-2.75, z=-.12, r=.02, rx=.06); [box(1.3, .05, .03, mat('#8a5a36', .7), y=-2.2 - i * .28, z=-.06 - i * .012, r=.008) for i in range(5)]
    planks(-5, 5, -18, -3.3, ['#b98a63', '#ad7f59', '#c4966e', '#a87a55'], .5, 8, z=-.14, across=True, gap=.03)
    for x in (-3.3, 3.3): cyl(.2, .75, mat('#7a5238', .8, bump=(9, .4)), x=x, y=-3.6, z=-.2); tor(.22, .045, matte('#f1e2c0'), x, -3.6, .3, rx=pi / 2); tor(.22, .045, matte('#f1e2c0'), x, -3.6, .22, rx=pi / 2); cyl(.21, .08, WHITE, x=x, y=-3.6, z=.52)
    for x, y in ((-3.9, -6.4), (3.95, -6.8)): box(.95, .8, .7, mat('#c9965e', .7), x=x, y=y, z=-.14, r=.03); [box(.99, .84, .09, mat('#a87343', .7), x=x, y=y, z=z, r=.02) for z in (-.1, .2, .5)]
def inn(s):
    sky(s, '#ffdcb8', .42); area((-3, -6, 9), (5, 5), 900, '#ffe2bd', (0, 4, 0)); area((4, 2, 8), (4, 4), 420, '#ffd3a0', (0, 5, 0)); q = rnd(9); W1, W2 = '#a8673f', '#8f5533'; BEAM = mat('#6b3d26', .6, coat=.15, bump=(8, .3)); PLASTER = two('#f3cf94', '#eec283', 1.4, .9, (12, .2))
    planks(-5, 5, -18, 9.2, ['#b9784a', '#ad6d42', '#c28253', '#a5673d'], .42, 4)
    Y = 9.3; box(10.5, .3, 6, PLASTER, y=Y, z=0, r=0); box(10.5, .14, 1.02, mat('#8f5533', .5, coat=.2, bump=(8, .2)), y=Y - .2, z=0, r=.02); box(10.5, .24, .1, BEAM, y=Y - .22, z=1.0, r=.03)
    for i in range(14): box(.6, .05, .72, mat('#a0633d', .5, coat=.2), x=-4.55 + i * .7, y=Y - .28, z=.14, r=.03)
    for x in (-4.6, .12, 4.6): box(.26, .2, 5, BEAM, x=x, y=Y - .2, z=0, r=.03)
    box(10.5, .3, .3, BEAM, y=Y - .2, z=3.75, r=.04)
    # the tiled stove
    TILE = mat('#2f9a90', .15, coat=1); T2 = mat('#3fb0a2', .15, coat=1); X = -1.32
    box(1.9, 1.0, 1.35, TILE, x=X, y=8.75, z=.18, r=.08); box(2.05, 1.12, .18, mat('#fff0d8', .4, coat=.4), x=X, y=8.75, z=0, r=.05); box(2.05, 1.12, .13, mat('#fff0d8', .4, coat=.4), x=X, y=8.75, z=1.5, r=.05); box(1.45, .8, 1.35, TILE, x=X, y=8.8, z=1.6, r=.08); box(1.6, .92, .13, mat('#fff0d8', .4, coat=.4), x=X, y=8.8, z=2.93, r=.05)
    for k, (w, z0, rows, y) in enumerate(((1.8, .24, 3, 8.24), (1.36, 1.68, 3, 8.39))):
        n = 4 if k == 0 else 3
        for i in range(n):
            for j in range(rows): z = z0 + j * .41; (k == 0 and i in (1, 2) and j < 2) or (box(w / n - .035, .05, .375, T2 if (i + j) % 2 else TILE, x=X - w / 2 + (i + .5) * w / n, y=y, z=z, r=.022), sph(.07, mat('#8fdccb', .15, coat=1), X - w / 2 + (i + .5) * w / n, y - .03, z + .19, s=(1, .4, 1)))
    pts = [(-.38, .3), (.38, .3)] + [(.38 * math.cos(t), .72 + .38 * math.sin(t)) for t in [pi * i / 16 for i in range(17)]]; plate(pts, .08, metal('#4a3a38', .5), b=.02, x=X, y=8.22); plate([(x * .78, .37 + (z - .3) * .84) for x, z in pts], .06, mat('#3a1408', .9, glow=.0), b=.01, x=X, y=8.19)
    for d, h, c, g in ((-.13, .34, '#ff7a1c', 5), (.12, .3, '#ff8f24', 5), (0, .46, '#ffae32', 6), (0, .26, '#ffe489', 9)): lathe(smooth([(0, 0), (.1, .04), (.11, .12), (.05, .26), (0, .4)], 5), mat(c, .5, glow=g * .35), x=X + d, y=8.13, z=.42, s=(h * 2.3, .4, h * 2.6))
    bulb(X, 7.6, .7, 45, '#ff9a4a', .2); tube([(X, 8.9, 3), (X, 8.9, 5)], .24, metal('#5a4a48', .45))
    # the window: snow outside
    X = 1.45; box(1.75, .1, 1.65, mat('#27406f', .8, coat=0, glow=.75), x=X, y=9.13, z=1.3, r=0)
    for i in range(24): sph(.028, mat('#ffffff', .6, glow=1.2), X - .8 + q.random() * 1.6, 9.06, 1.4 + q.random() * 1.5)
    plate([(-.86, 0), (.86, 0)] + [(.86 - i * .172, .34 + .12 * math.sin(i * .9)) for i in range(11)], .03, mat('#e6efff', .8, glow=.5), b=.005, x=X, y=9.05, z=1.3); [put(lathe([(.2, 0), (.02, .5), (0, .5)], mat('#3f6d78', .8, glow=.15), y=0), X + d, 9.06, 1.55 + e, s=(1, .1, k)) for d, e, k in ((-.45, 0, 1), (-.2, -.06, .7), (.5, .02, 1.25))]
    for x, w, z, h in ((X - .9, .13, 1.2, 1.85), (X + .9, .13, 1.2, 1.85), (X, .07, 1.3, 1.65)): box(w, .16, h, BEAM, x=x, y=8.98, z=z, r=.025)
    for z, h in ((1.18, .13), (2.93, .13), (2.1, .06)): box(1.9, .16, h, BEAM, x=X, y=8.98, z=z, r=.025)
    box(2.1, .34, .08, mat('#b9784a', .5), x=X, y=8.9, z=1.12, r=.03); pot(X - .55, 8.78, .5, '#d9643f', 3); pot(X + .6, 8.78, .5, '#e9e0d0', 5, ('#ffcf4a', '#ff8a4a'))
    for k in (-1, 1): # curtains
        n = 40; v = []; f = []
        for j in range(16):
            t = j / 15; w = .62 - .34 * math.sin(min(1, t * 1.5) * pi / 2)
            for i in range(n): a = i / (n - 1); v.append((X + k * (1.02 - a * w), 8.84 - .05 * math.sin(a * 26), 3.12 - t * 1.75))
        for j in range(15): [f.append((j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i)) for i in range(n - 1)]
        me = bpy.data.meshes.new('c'); me.from_pydata(v, [], f); _obj(me, mat('#d2453f', .8, coat=0, sheen=.5), 80)
    tube([(X - 1.2, 8.84, 3.16), (X + 1.2, 8.84, 3.16)], .04, metal('#d9a441', .3)); [sph(.075, metal('#d9a441', .3), X + k * 1.22, 8.84, 3.16) for k in (-1, 1)]
    # lamps, rugs, pictures
    for x, y in ((-2.95, 6.5), (3.0, 6.5)): tube([(x, y, 6), (x, y, 3.1)], .018, BEAM); lathe([(.05, .3), (.12, .28), (.34, .06), (.36, 0), (.33, .01), (.1, .24)], mat('#d2453f', .4, coat=.4), x=x, y=y, z=2.85, close=False); sph(.12, mat('#fff0c4', .4, glow=3), x, y, 2.9); bulb(x, y, 2.6, 60, '#ffcf8a', .2)
    for y, w, a, b, c in ((-.35, 4.7, '#b83e3e', '#f3dcae', '#8f2b34'), (3.2, 4.7, '#3f7688', '#f3dcae', '#2f5a6c'), (6.75, 4.7, '#b83e3e', '#f3dcae', '#8f2b34')): box(w, 2.35, .03, mat(a, .95, coat=0, sheen=.5, bump=(60, .4)), y=y, z=0, r=.012); [box(w - .3, .07, .036, mat(b, .95, coat=0), y=y + k * .98, z=0, r=.005) for k in (-1, 1)]; [box(w - .5, .12, .035, mat(c, .95, coat=0), y=y + k * .82, z=0, r=.005) for k in (-1, 1)]
    for x, z, w, h, c in ((-3.6, 1.8, .8, 1, '#7fb6c9'), (3.75, 1.8, .85, .7, '#e8b45a')): box(w, .08, h, metal('#d9a441', .35), x=x, y=9.08, z=z, r=.03); box(w - .16, .04, h - .16, two(c, '#f3e6c8', 3, .8), x=x, y=9.03, z=z + .08, r=.005)
    for x, y, k in ((-3.7, 4.6, 1), (3.75, 3.4, 2)): cyl(.42, .95, mat('#a8673f', .55, bump=(8, .2)), x=x, y=y, b=.05, r2=.42, s=(1, 1, 1)); [tor(.43, .035, metal('#6a5a55', .4), x, y, z, rx=pi / 2) for z in (.2, .75)]; pot(x, y, .7, '#4b89a6', k + 6, ('#ffffff', '#ffd2dc')) if 0 else sph(.16, mat('#ffd98a', .4, glow=1.2), x, y, 1.12, s=(1, 1, 1.2)); bulb(x, y - .3, 1.4, 14)
    box(3.2, 1.6, .035, mat('#7d5b3f', .95, coat=0, bump=(40, .6)), y=-4.2, z=0, r=.012); box(2.9, 1.3, .04, mat('#94704f', .95, coat=0, bump=(40, .6)), y=-4.2, z=0, r=.012)
    for x, y in ((-3.6, -5), (3.6, -5)): pot(x, y, 1.35, '#2f7f8a', round(x + 9), ('#ff8f7a', '#ffe9c9'))
def stripes(w, d, cs, x=0, y=0, z=0, h=.025, n=9, rz=0): # a towel or a striped mat, its fringe at both ends
    l = [box(w + .002, d / n + .004, h, mat(cs[i % len(cs)], .95, coat=0, sheen=.5, bump=(60, .4)), y=-d / 2 + (i + .5) * d / n, r=.006) for i in range(n)]; [put(o, x, y, z, rz=rz) for o in l]
def palm(x, y, h, lean, seed=0, nuts=True):
    q = rnd(seed); f = lambda t: (x + lean * t * t, y, h * t); T = two('#b98a5c', '#a0744a', 5, .85, (10, .6)); tube([f(i / 14) for i in range(15)], .15, T, radii=lambda t: 1.25 - .5 * t); [tor(.155 - .05 * i / 11, .022, matte('#8f6640'), *f((i + .5) / 11.5), rx=pi / 2) for i in range(11)]
    tx, ty, tz = f(1); g = [matte(c) for c in ('#3fa65a', '#57bd62', '#35955a', '#6ccb6a')]
    for i in range(11): # a frond: a bent strip with cut edges
        a = i * TAU / 11 + q.random() * .3; L_ = 1.5 + q.random() * .35; up = .5 + q.random() * .3; n = 15; v = []; fa = []
        for j in range(n):
            t = j / (n - 1); r = L_ * t; z = up * 1.7 * t - 1.75 * t * t; w = .27 * math.sin(pi * (.08 + .9 * t)) ** .7 * (1 if j % 2 else .72); c, e = math.cos(a), math.sin(a)
            v += [(r * c - w * e, r * e + w * c, z - .11), (r * c, r * e, z + .03), (r * c + w * e, r * e - w * c, z - .11)]
        for j in range(n - 1): k = 3 * j; fa += [(k, k + 1, k + 4, k + 3), (k + 1, k + 2, k + 5, k + 4)]
        me = bpy.data.meshes.new('f'); me.from_pydata(v, [], fa); o = _obj(me, g[i % 4], 60); m = o.modifiers.new('s', 'SOLIDIFY'); m.thickness = .025; put(o, tx, ty, tz)
    if nuts: [sph(.15, matte('#7a4f30'), tx + math.cos(a) * .17, ty - .12 + math.sin(a) * .1, tz - .13) for a in (.4, 2.2, 4.4)]
def castle(x, y, s=1):
    m = two('#f0cd85', '#e6bd70', 6, .95, (40, .5)); q = lambda r, h, a, b, z=0: [lathe([(0, 0), (r * 1.12, 0), (r, h), (0, h)], m, x=x + a * s, y=y + b * s, z=z * s, s=s)] + [box(.09 * s, .09 * s, .09 * s, m, x=x + (a + math.cos(t) * r * .82) * s, y=y + (b + math.sin(t) * r * .82) * s, z=(z + h) * s, r=.012) for t in [k * TAU / 7 for k in range(7)]]
    lathe([(0, 0), (.85, 0), (.7, .1), (0, .14)], m, x=x, y=y, s=s); q(.2, .5, -.42, -.05); q(.2, .5, .42, -.05); q(.27, .82, 0, .12); box(.6 * s, .2 * s, .34 * s, m, x=x, y=y - .08 * s, r=.02); plate([(-.09, 0), (.09, 0), (.09, .13), (.05, .2), (-.05, .2), (-.09, .13)], .03, matte('#a9793f'), b=.005, x=x, y=y - .19 * s, z=.03, s=s)
    tube([(x, y + .12 * s, .8 * s), (x, y + .12 * s, 1.25 * s)], .016 * s, matte('#fff6e6')); plate([(0, 0), (.3, .1), (0, .2)], .025, mat('#f0523f', .6), b=.005, x=x + .01, y=y + .12 * s, z=1.03 * s, s=s)
def shell(x, y, c, s=.1, r=0): [put(sph(s * .5, matte(c), s=(.42, .5, 1.1)), x + math.sin(k * .42 + r) * s * .5, y + math.cos(k * .42 + r) * s * .5, .03, rx=-pi / 2.3, rz=-k * .42 - r) for k in (-2, -1, 0, 1, 2)]

def beach(s):
    sky(s, '#cfeaff', .8); sun('#fff1d6', 3.6, (.7, -.5, 0)); q = rnd(12); SAND = two('#f7dfa6', '#f1d394', .7, .95, (45, .45)); ground(SAND, -30, 9.7)
    # the sea in bands, foam where it meets the sand, sky, islands and a sail
    for k, (a, b, c) in enumerate(((9.1, 11, '#7fe0d8'), (10.4, 13.2, '#45c8d2'), (12.6, 24, '#25a4c6'))):
        v = [(-7 + i * .25, a + .16 * math.sin(i * .5 + k * 2) + .08 * math.sin(i * 1.1 + k), 0) for i in range(57)]; me = bpy.data.meshes.new('w'); me.from_pydata(v + [(x, b + 1, 0) for x, _, _ in v], [], [(i, i + 1, i + 58, i + 57) for i in range(56)]); put(_obj(me, mat(c, .22, coat=.6, bump=(3, .25)), 0), z=.004 + k * .004)
        tube([(x, y, .015 + k * .004) for x, y, _ in v], [.075, .035, .03][k], mat('#ffffff', .8))
    for i in range(26): x, y = (q.random() - .5) * 9, 11.4 + q.random() * 4.6; tube([(x - .22, y, .02), (x, y + .07, .03), (x + .22, y, .02)], .022, mat('#d8fbfa', .6), curve=True)
    box(20, .1, 9, mat('#a9e2fb', .9, coat=0, glow=.35), y=16.8, z=0, r=0)
    for x, y, r, h in ((-3.3, 16.2, 1.5, .85), (-1.9, 16.4, .9, .5), (3.9, 16.3, 1.2, .6)): leafy(x, y, -.1, r, [('#4fae7c', '#66c08a')], round(r * 9), 18, (1, .5, h))
    plate([(-.5, 0), (.5, 0), (.36, -.2), (-.36, -.2)], .3, matte('#e2574c'), x=1.6, y=14.8, z=.3); plate([(-.04, .1), (-.04, 1.25), (-.5, .1)], .04, matte('#fffaf0'), b=.01, x=1.6, y=14.8, z=.25); plate([(.05, .1), (.05, 1.4), (.62, .1)], .04, matte('#ffcf4a'), b=.01, x=1.6, y=14.8, z=.25)
    palm(-3.65, 9.0, 3.3, .9, 3); palm(3.75, 9.2, 3.8, -.75, 5); palm(4.6, 8.7, 2.7, -.3, 8, False)
    for x, y, a in ((-4.1, 8.6, 1), (4.2, 8.5, 2), (-4.45, 3.7, 3), (4.4, 1.6, 4)): [tuft(x + (q.random() - .5) * .7, y + (q.random() - .5) * .5, .3, '#6cbf62') for _ in range(5)]
    # mats under the benches, a boardwalk in front where the guests wait
    for y, cs in ((.0, ('#ff9c7a', '#fff3dc')), (3.56, ('#58c2c0', '#fff3dc')), (7.12, ('#ffcb52', '#fff3dc'))): stripes(4.75, 2.1, cs, 0, y - .1, 0)
    planks(-6, 6, -20, -2.55, ['#e8c493', '#deb682', '#efcfa1', '#d9ae78'], .5, 4, z=.05); [cyl(.09, .42, matte('#b98552'), x=x, y=-2.45) for x in (-4.2, -2.1, 2.1, 4.2)]; [tube([(x + 2.1 * i / 12, -2.45, .37 - .16 * math.sin(pi * i / 12)) for i in range(13)], .03, matte('#fff0d2')) for x in (-6.3, -4.2, 2.1, 4.2)]
    castle(-3.55, -1.75, .85); castle(3.6, -1.7, .7)
    for x, y, c in ((-2.5, -1.75, '#3f9fd0'), (2.6, -1.85, '#f0523f')): lathe([(.0, 0), (.14, 0), (.2, .3), (.17, .3), (.12, .05)], mat(c, .35, coat=.5), x=x, y=y, close=False); tor(.18, .014, mat('#ffffff', .4), x, y, .3, arc=pi)
    for i in range(46):
        x, y = (q.random() - .5) * 8.8, q.random() * 11 - 2.2
        if abs(x) > 2.55: shell(x, y, q.choice(['#ff9fa8', '#fff4e4', '#ffc58a']), .12, q.random() * 6) if i % 3 == 0 else sph(.035 + q.random() * .03, matte(q.choice(['#d9b67a', '#fff2d8', '#cfa368'])), x, y, .01, s=(1, 1, .5))
    for x, y, c, d in ((-3.75, 5.3, '#ff6f61', .4), (3.8, 5.0, '#3f9fd0', -.3)): stripes(1.05, 1.9, (c, '#fff8ea'), x, y, 0, rz=d); sph(.3, mat('#ffffff', .3, coat=.6), x + (.2 if d > 0 else -.1), y - 1.7, .28); [put(tor(.24, .075, mat(k, .3, coat=.6)), x + (.2 if d > 0 else -.1), y - 1.7, .28, rz=e, rx=.3) for k, e in (('#ffb52e', .5), ('#2fa8c0', 2))]

def theatre(s):
    sky(s, '#e8c8ff', .3); area((-3, -7, 9), (5, 5), 900, '#ffe6c8', (0, 3, 0)); area((4, 2, 9), (4, 4), 480, '#ffd0c0', (0, 5, 0)); q = rnd(6); GOLD = metal('#e8b44a', .28); WOOD = mat('#6b3350', .5, coat=.3)
    ground(two('#7a3a78', '#6d3070', 1.2, .95, (60, .5)), -2.6, 9.4)
    for i in range(-5, 6): # a pattern of golden diamonds woven into the carpet
        for j in range(13): o = box(.13, .13, .012, mat('#c98a5a', .9, coat=0), r=0); put(o, i * .9 + (j % 2) * .45, -2 + j * .9, .0, rz=pi / 4)
    box(1.0, 12, .02, mat('#b3365a', .95, coat=0, sheen=.6, bump=(60, .4)), x=0, y=3.4, r=.008); [box(.06, 12, .024, mat('#f0c060', .8, coat=0), x=d, y=3.4, r=.005) for d in (-.46, .46)]
    # the wall at the back: panels, a curtain on either side of the popcorn stand, a balcony above
    Y = 9.4; box(11, .3, 7, mat('#8f3557', .8, coat=0, sheen=.4), y=Y, r=0); box(11, .16, .9, WOOD, y=Y - .2, r=.02); box(11, .22, .09, GOLD, y=Y - .24, z=.9, r=.03)
    for i in range(9): x = -4.4 + i * 1.1; box(.8, .05, .56, mat('#7d3e5e', .5, coat=.3), x=x, y=Y - .29, z=.17, r=.04)
    for i in range(24): x, z = -4.6 + (i % 12) * .84, 1.45 + (i // 12) * .75; o = box(.16, .03, .16, GOLD, r=.01); put(o, x + (i // 12) * .42, Y - .17, z, ry=pi / 4)
    box(11, 1.1, .5, mat('#f3e2c4', .5, coat=.3), y=Y - .3, z=2.95, r=.06); box(11.1, 1.2, .1, GOLD, y=Y - .3, z=3.42, r=.04); box(11.1, 1.16, .08, GOLD, y=Y - .3, z=2.92, r=.03)
    for i in range(12): x = -4.4 + i * .8; put(tor(.15, .025, GOLD), x, Y - .87, 3.2); sph(.055, mat('#d9405f', .4), x, Y - .88, 3.2)
    for x in (-3.3, -1.1, 1.1, 3.3): sph(.13, mat('#fff0c0', .4, glow=3), x, Y - 1.05, 2.8); cyl(.05, .12, GOLD, x=x, y=Y - .98, z=2.86); bulb(x, Y - 1.3, 2.5, 22, '#ffd08a')
    def drape(X, w, z0, z1, c, y, k=16):
        n = 60; v = []; f = []
        for j in range(12):
            t = j / 11; a = w * (1 - .3 * math.sin(pi * t) ** 2)
            for i in range(n): u = i / (n - 1) - .5; v.append((X + u * a, y - .09 * math.sin(u * k * 2), z1 + (z0 - z1) * t))
        for j in range(11): [f.append((j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i)) for i in range(n - 1)]
        me = bpy.data.meshes.new('c'); me.from_pydata(v, [], f); _obj(me, mat(c, .8, coat=0, sheen=.6), 80); tor(w * .35, .045, GOLD, X, y - .02, (z0 + z1) / 2, rx=pi / 2, s=(1, .4, 1))
    drape(-3.75, 1.3, .02, 2.95, '#d2304e', Y - .5); drape(3.75, 1.3, .02, 2.95, '#d2304e', Y - .5)
    X = 0; box(1.9, .7, .95, mat('#e2404f', .35, coat=.6), x=X, y=8.75, r=.05); [box(.17, .03, .86, mat('#fff6e6', .4, coat=.4), x=X - .76 + i * .38, y=8.39, z=.04, r=.01) for i in range(5)]; box(2.05, .85, .1, GOLD, x=X, y=8.75, z=.95, r=.03)
    for x in (-.9, .9): cyl(.035, 1.15, GOLD, x=X + x, y=8.5, z=1.0)
    for i in range(8): box(.27, .95, .1, mat('#e2404f' if i % 2 else '#fff6e6', .4, coat=.4), x=X - .945 + i * .27, y=8.7, z=2.12, r=.03), put(cyl(.135, .1, mat('#e2404f' if i % 2 else '#fff6e6', .4, coat=.4), b=.01), X - .945 + i * .27, 8.27, 2.12, rx=pi / 2)
    for i in range(3): bucket(X - .55 + i * .55, 8.55, 1.05, .33)
    # wall lamps and pots at the sides
    for x, y in ((-4.0, 5.4), (4.0, 5.4)): cyl(.17, .08, GOLD, x=x, y=y); cyl(.035, 1.3, GOLD, x=x, y=y); sph(.2, mat('#fff0c0', .4, glow=2.2), x, y, 1.45); bulb(x, y, 1.6, 40, '#ffd08a', .2)
    for x, y in ((-3.75, .2), (3.75, .2)): pot(x, y, 1.25, '#e8b44a', round(x + 9), ('#ff8fb0', '#fff1e0'))
    # the stage in front, with footlights: here the guests wait
    planks(-6, 6, -20, -2.9, ['#c98a52', '#bd7d47', '#d4975e', '#b8763f'], .42, 9, z=.28, across=True); box(12, .3, .3, WOOD, y=-2.72, r=.03); box(12, .1, .06, GOLD, y=-2.6, z=.27, r=.02)
    for i in range(12): x = -4.4 + i * .8; put(cyl(.12, .14, GOLD, b=.02), x, -2.75, .3); sph(.09, mat('#fff4cc', .4, glow=3.5), x, -2.78, .45)
def bucket(x, y, z, s=1, n=22): # popcorn
    q = rnd(4); lathe([(0, 0), (.3, 0), (.42, .7), (.38, .7), (.3, .1)], mat('#fff6e6', .4, coat=.4), x=x, y=y, z=z, s=s, close=False)
    for i in range(9): a = -pi + i * pi / 8; o = plate([(-.036, 0), (.036, 0), (.05, .7), (-.05, .7)], .02, mat('#e2352f', .4, coat=.4), b=.004); put(o, 0, 0, 0, rx=.17); put(o, 0, -.312, 0); put(o, rz=a + pi / 2); put(o, x, y, z, s=s)
    for i in range(n): a = i * 2.4; r = .36 * math.sqrt((i + .5) / n); [sph(.075 * s, matte(c), x + (r * math.cos(a) + dx) * s, y + (r * math.sin(a) - .02) * s, z + (.74 + .16 * (1 - r / .36) + dz) * s) for dx, dz, c in ((0, 0, '#fff3cf'), (.06, .03, '#ffe08a'), (-.04, .05, '#fffaf0'))]
def fish(x, y, z, s, c, d, flip=1): # looks to the side
    m, f = mat(c, .3, coat=.6), mat(d, .35, coat=.5); L_ = [sph(.3, m, s=(1.25, .55, .85)), sph(.16, f, -.05, -.13, 0, s=(.5, .5, 1.75))]
    L_ += [plate([(-.3, 0), (-.62, .24), (-.54, 0), (-.62, -.24)], .08, f, b=.03), plate([(-.16, .2), (.14, .22), (-.1, .4), (-.24, .36)], .07, f, b=.025), sph(.062, mat('#ffffff', .2), .21, -.12, .07), sph(.034, mat('#1c1420', .1, coat=1), .225, -.165, .075)]
    for o in L_: put(o, s=(s * flip, s, s)); put(o, x, y, z)
def weed(x, y, z, h, c, k=0): [tube([(x + d + .09 * math.sin(t * 5 + k + d * 9), y - abs(d), z + h * e * t) for t in [i / 12 for i in range(13)]], .055, matte(c), radii=lambda t: 1.1 - .75 * t) for d, e in ((-.13, .75), (0, 1), (.14, .6))]
def coral(x, y, z, s, c, seed=0):
    q = rnd(seed); m = mat(c, .5, coat=.2)
    def grow(p, a, l, r, n): e = (p[0] + math.sin(a) * l, p[1] - .02, p[2] + math.cos(a) * l); tube([p, e], r, m, radii=lambda t: 1 - .2 * t); n and [grow(e, a + d + q.random() * .2, l * .76, r * .8, n - 1) for d in (-.48, .42)]
    [grow((x + d * s, y, z), d * 1.5, .3 * s, .062 * s, 3) for d in (-.16, .16)]
def turtle(x, y, z=0, s=1, rz=0):
    g, d = mat('#7cc56a', .45, coat=.3), mat('#3f9160', .4, coat=.5); L_ = [sph(.36, d, 0, 0, .2, s=(1, .95, .62)), lathe([(0, 0), (.38, 0), (.4, .04), (.36, .08), (0, .08)], mat('#f2d795', .5), z=.1)]
    L_ += [sph(.075, mat('#69b878', .4, coat=.5), .22 * math.cos(a), .2 * math.sin(a), .345, s=(1, 1, .4)) for a in [k * TAU / 6 for k in range(6)]] + [sph(.09, mat('#69b878', .4, coat=.5), 0, 0, .42, s=(1, 1, .35))]
    L_ += [sph(.15, g, 0, -.42, .25)] + [sph(.026, mat('#1c1420', .1, coat=1), k * .062, -.55, .29) for k in (-1, 1)] + [sph(.11, g, a, b, .08, s=(1, 1.3, .55)) for a, b in ((-.3, -.22), (.3, -.22), (-.27, .25), (.27, .25))]
    for o in L_: put(o, s=s); put(o, x, y, z, rz=rz)
def aquarium(s):
    sky(s, '#9fc8ff', .34); area((-3, -7, 9), (6, 5), 640, '#e4efff', (0, 2, 0)); area((0, 6.2, 7), (8, 1.5), 420, '#7fd8ff', (0, 4, 0)); q = rnd(21); FR = mat('#f3f7fb', .35, coat=.5); NAVY = mat('#24508a', .4, coat=.4)
    ground(two('#2f6da8', '#2a6299', .8, .35, None), -2.6, 9.6)
    for i in range(34): # light that ripples over the floor
        x, y = (q.random() - .5) * 9, q.random() * 11 - 2; r = .22 + q.random() * .3; tube([(x + r * math.cos(a) * (1 + .18 * math.sin(a * 3 + i)), y + r * 1.3 * math.sin(a), .0) for a in [k * TAU / 22 for k in range(22)]], .017, mat('#79c4ee', .6, glow=.35), closed=True)
    # the tank fills the wall behind
    Y = 9.5; box(11, .3, .78, FR, y=Y - .1, r=.05); box(11, .42, .12, NAVY, y=Y - .12, z=.76, r=.04); box(12, .1, 9, mat('#1583c4', .9, coat=0, glow=.62), y=Y + 3.2, z=-1, r=0); box(12, 3.2, .1, two('#f1dca4', '#e4c988', 3, .9), y=Y + 1.6, z=.8, r=0)
    for i in range(7): o = plate([(-.22, 0), (.22, 0), (.75, 7), (.1, 7)], .01, mat('#8fe0ff', .9, coat=0, glow=.9), b=.002, x=-4.4 + i * 1.45 + q.random() * .5, y=Y + 3 - i * .02, z=.9, ry=.16); o.visible_shadow = False; m = o.active_material.copy(); m.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = .16; o.data.materials.clear(); o.data.materials.append(m)
    for i in range(9): x = -4.4 + i * 1.1 + q.random() * .3; sph(.3 + q.random() * .3, two('#7d8fb0', '#66789b', 2, .9), x, Y + 1.1 + q.random(), .85, s=(1.3, 1, .75))
    for i, (x, c) in enumerate(((-3.9, '#ff7d8d'), (-2.3, '#ffb14a'), (-.6, '#c58bff'), (1.0, '#ff8a5c'), (2.6, '#ff7fb8'), (4.0, '#ffc04a'))): coral(x, Y + .55, .85, 1.0 + .25 * (i % 3), c, i)
    for x, h, c in ((-4.5, 2.6, '#3fb573'), (-3.1, 1.7, '#59c66d'), (-1.4, 2.1, '#37a56f'), (.3, 1.4, '#59c66d'), (1.8, 2.3, '#3fb573'), (3.3, 1.8, '#37a56f'), (4.6, 2.7, '#59c66d')): weed(x, Y + .9, .85, h, c, x)
    for x, z, k, c, d, f in ((-3.2, 3.3, 1.15, '#ff8b2e', '#fff3e0', 1), (-1.5, 2.5, .8, '#ffd23f', '#ff9a3c', -1), (.2, 3.6, 1, '#ff6f8f', '#ffd0da', 1), (1.7, 2.8, .85, '#ffd23f', '#ff9a3c', -1), (3.3, 3.5, 1.2, '#7a6cf0', '#ffcf4a', -1), (-.7, 1.9, .55, '#5fe0d0', '#2f9fc0', 1), (2.6, 2.0, .6, '#ff8b2e', '#fff3e0', 1), (-4.2, 2.1, .6, '#ff6f8f', '#ffd0da', -1), (4.3, 2.3, .55, '#5fe0d0', '#2f9fc0', -1)): fish(x, Y + .5, z + .3, k, c, d, f)
    for i in range(46): sph(.03 + q.random() * .05, mat('#dff6ff', .1, glow=.5), -4.6 + q.random() * 9.2, Y + .2, 1.2 + q.random() * 4)
    for x in (-2.3, 2.3): box(.2, .2, 5, FR, x=x, y=Y - .1, z=.8, r=.05)
    # columns full of bubbles at the sides, pools with turtles in front
    for x, y in ((-4.0, 5.6), (4.0, 5.6), (-4.1, 2.0), (4.1, 2.0)):
        cyl(.36, .3, FR, x=x, y=y, b=.06); cyl(.29, 1.5, mat('#4cc3ee', .15, coat=1, glow=.5), x=x, y=y, z=.28); cyl(.36, .2, FR, x=x, y=y, z=1.75, b=.06); [sph(.03 + q.random() * .045, mat('#ecfbff', .1, glow=1), x + (q.random() - .5) * .38, y - .27, .4 + q.random() * 1.25) for _ in range(15)]
    for x in (-3.65, 3.65):
        cyl(.95, .3, two('#e9d3a2', '#dcc18a', 3, .9), x=x, y=-1.6, b=.1); cyl(.8, .02, mat('#46c6e0', .1, coat=1), x=x, y=-1.6, z=.3, b=.008); turtle(x - .12, -1.55, .2, .8, .5 if x < 0 else -.5); [sph(.12 + q.random() * .06, two('#93a3bd', '#7d8dab', 3, .9), x + .92 * math.cos(a), -1.6 + .92 * math.sin(a), .27) for a in [k * TAU / 11 + x for k in range(11)]]; coral(x + (.45 if x < 0 else -.45), -1.25, .3, .55, '#ff8a7a', 4)
    # tiles of the hall in front, with stars and shells
    for j in range(13):
        for i in range(-5, 6): box(.98, .98, .05, two(*[('#d9ebf5', '#cbe2ef'), ('#c3dfee', '#b7d6e8')][(i + j) % 2], 2, .4), x=i * 1.0, y=-3.15 - j * 1.0, z=-.03, r=.02)
    box(11, .16, .09, NAVY, y=-2.6, z=-.03, r=.03)
    for x, y, c in ((-3.7, -4.2, '#ffb14a'), (3.6, -4.6, '#ff8a7a'), (-4.1, -7.2, '#ff8a7a'), (4, -8, '#ffb14a')): o = plate([((.42 if i % 2 == 0 else .2) * math.sin(i * pi / 5), (.42 if i % 2 == 0 else .2) * math.cos(i * pi / 5)) for i in range(10)], .1, mat(c, .6), b=.045); put(o, rx=-pi / 2, rz=x); put(o, x, y, .06)
def chick(x, y, s=1, rz=0):
    c = soft('#ffd84a'); L_ = [sph(.2, c, 0, 0, .22, s=(1, 1.05, .95)), sph(.14, c, 0, -.1, .45), sph(.05, soft('#ffc52e'), 0, .2, .3, s=(1, 1.6, 1))] + [sph(.09, soft('#ffc52e'), k * .18, .02, .24, s=(.4, 1.1, .8)) for k in (-1, 1)] + [sph(.02, mat('#1c1420', .1, coat=1), k * .055, -.225, .48) for k in (-1, 1)] + [lathe([(.04, 0), (0, .08)], mat('#ff8a2e', .4), y=-.22, z=.435, rx=pi / 2 + .1)] + [sph(.045, mat('#ff8a2e', .4), k * .08, -.04, .02, s=(1, 1.6, .5)) for k in (-1, 1)]
    for o in L_: put(o, s=s); put(o, x, y)
def bale(x, y, z=0, w=1.1, d=.7, h=.55, rz=0):
    old = set(bpy.data.objects); m = two('#ecc65a', '#d9ab3c', 9, .95, (60, 1)); o = box(w, d, h, m, r=.07); L_ = [o] + [box(.05, d + .02, h + .02, matte('#b5572f'), x=k * w * .27, z=-.01, r=.02) for k in (-1, 1)]; q = rnd(round(x * 7 + y * 3)); L_ += [tube([(a, -d / 2 - .01, b), (a + (q.random() - .5) * .22, -d / 2 - .05, b + (q.random() - .5) * .18)], .011, matte('#f7dc85')) for a, b in [((q.random() - .5) * w * .9, .08 + q.random() * h * .8) for _ in range(26)]]
    for o in set(bpy.data.objects) - old: put(o, x, y, z, rz=rz)
def sunflower(x, y, h, seed=0):
    tube([(x, y, 0), (x + .04, y, h)], .035, matte('#4d9a45')); [put(sph(.15, matte('#5fb04f'), s=(1.2, .4, .6)), x + k * .14, y, h * e, ry=-k * .5) for k, e in ((-1, .4), (1, .58))]; [put(sph(.1, matte('#ffc72e'), s=(1.2, .4, .55)), x + .04 + math.cos(a) * .19, y - .05, h + math.sin(a) * .19, ry=-a) for a in [k * TAU / 11 for k in range(11)]]; sph(.13, matte('#7a4a26'), x + .04, y - .08, h, s=(1, .5, 1))
def farm(s):
    sky(s, '#cfe8ff', .8); sun('#ffefd0', 3.7, (.74, -.5, 0)); q = rnd(15); ground(two('#9ccf57', '#b3da68', .9, .9, (30, .35))); RED = mat('#cf4438', .55, coat=.15, bump=(8, .2)); WH = mat('#fff6e6', .5, coat=.2)
    box(4.9, 10.9, .03, two('#e2bf85', '#d6af72', 1.2, .95, (40, .5)), y=3.3, z=-.01, r=.01)
    # fields and hills behind, the big barn
    for i in range(7): box(11, .5, .16, two(*[('#f0cf62', '#e2bb49'), ('#7fbd4e', '#8fca5b')][i % 2], 5, .95), y=11.3 + i * .62, z=-.02, r=.08)
    for x, y, r, c in ((-3.4, 17, 2.6, '#8ccb62'), (3.2, 17.4, 3, '#7cbf5b'), (0, 18, 2.6, '#9ad46d')): sph(r, matte(c), x, y, -.6, s=(1.5, .6, .8))
    Y = 9.6; H = 2.35; box(4.6, 1.2, H, RED, y=Y + .4, r=.03); plate([(-2.3, 0), (2.3, 0), (1.75, .95), (0, 1.75), (-1.75, .95)], 1.2, RED, b=.02, y=Y + .4, z=H)
    for i in range(16): box(.02, .02, H, mat('#a93329', .6), x=-2.2 + i * .293, y=Y - .21, r=0)
    for a, b in (((-2.5, -.12), (-1.85, 1.05)), ((-1.85, 1.05), (0, 1.95)), ((0, 1.95), (1.85, 1.05)), ((1.85, 1.05), (2.5, -.12))): L_ = math.dist(a, b); o = box(L_ + .14, 1.6, .17, mat('#6a4a4a', .6), z=-.08, r=.04); put(o, (a[0] + b[0]) / 2, Y + .3 + (abs(a[0] + b[0]) > 3) * .012, H + (a[1] + b[1]) / 2, ry=-math.atan2(b[1] - a[1], b[0] - a[0])); o = box(L_, .08, .13, WH, z=-.2, r=.02); put(o, (a[0] + b[0]) / 2, Y - .52 - (abs(a[0] + b[0]) > 3) * .012, H + (a[1] + b[1]) / 2, ry=-math.atan2(b[1] - a[1], b[0] - a[0]))
    for k in (-1, 1): # the door
        box(.88, .06, 1.7, mat('#b9382e', .55), x=k * .46, y=Y - .25, r=.01); [box(.875, .06, .1, WH, x=k * .46, y=Y - .31, z=z + .004, r=.015) for z in (0, 1.592)]; [box(.1, .06, 1.7, WH, x=k * .46 + d, y=Y - .3, r=.015) for d in (-.39, .39)]; [put(box(.09, .05, 1.76, WH, z=-.88, r=.015), k * .46, Y - .28 - (e > 0) * .008, .85, ry=e) for e in (-.42, .42)]
    cyl(.42, .1, WH, y=Y - .2, z=H + .62, rx=pi / 2, b=.03); cyl(.32, .1, mat('#5a3a34', .7), y=Y - .25, z=H + .62, rx=pi / 2, b=.02)
    for x in (-1.6, 1.6): box(.6, .06, .6, WH, x=x, y=Y - .22, z=1.05, r=.02); box(.46, .06, .46, mat('#8fcff0', .2, glow=.15), x=x, y=Y - .25, z=1.12, r=.01); box(.46, .05, .05, WH, x=x, y=Y - .28, z=1.32, r=.01); box(.05, .05, .46, WH, x=x, y=Y - .28, z=1.12, r=.01)
    cyl(.72, 3.1, mat('#cdd6dd', .35, metal=.4), x=3.75, y=10.2); sph(.73, mat('#e06a4a', .4, coat=.4), 3.75, 10.2, 3.1, s=(1, 1, .8)); [tor(.73, .03, mat('#aeb9c2', .4), 3.75, 10.2, z, rx=pi / 2) for z in (.6, 1.3, 2.0, 2.7)]
    leafy(-3.8, 10, 1.75, 1.05, [('#5fb04f', '#86cd5c'), ('#54a34c', '#78c258')], 4, 26); cyl(.17, 1.2, matte('#8a5b3d'), x=-3.8, y=10); [sph(.09, mat('#e8463a', .3), -3.8 + math.cos(a) * .8, 9.15 + (k % 2) * .12, 1.7 + math.sin(a) * .7) for k, a in enumerate([.3, 1.2, 2.2, 3.4, 4.3, 5.3])]
    # bales, a fence on both sides, sunflowers, a cart wheel
    bale(-3.55, 6.6, 0, 1.3, .8, .6, .12); bale(-3.75, 6.75, .6, 1.0, .7, .5, -.1); bale(3.7, 6.2, 0, 1.3, .8, .6, -.15); bale(3.75, 2.7, 0, 1.2, .8, .55, .2); bale(-3.7, 3.0, 0, 1.2, .8, .55, -.1)
    for k in (-1, 1): [box(.14, .14, .85, WH, x=k * 4.35, y=y, r=.04) for y in (-1.4, .6, 4.6, 8.4)]; [box(.07, 10.2, .13, WH, x=k * 4.35, y=3.5, z=z, r=.02) for z in (.3, .6)]
    for x, y, h in ((-3.2, 8.7, 1.5), (-2.75, 8.75, 1.15), (2.8, 8.7, 1.45), (3.2, 8.75, 1.1), (-4.0, .9, 1.2), (4.0, .4, 1.25)): sunflower(x, y, h)
    for i in range(80): x, y = (q.random() - .5) * 8.8, q.random() * 11 - 1.8; abs(x) > 2.6 and (tuft(x, y, .13, q.choice(['#84c04a', '#92cc55'])) if i % 3 else flower(x, y, q.choice(['#ffffff', '#ff8f7a', '#ffe27a']), .13, .05, i))
    # the front: chicks, eggs in a nest, the yard with its fence
    for x, y, k in ((-3.75, -1.35, 1), (-3.1, -1.75, .8), (-2.45, -1.45, .7), (3.7, -1.4, 1), (3.0, -1.7, .85), (2.4, -1.5, .65)): chick(x, y, k)
    for x in (-4.2, 4.15): lathe([(0, 0), (.3, .02), (.38, .14), (.33, .18), (.2, .08), (0, .07)], two('#e2b850', '#c99a38', 9, .95, (60, 1)), x=x, y=-1.9); [sph(.09, mat('#fff3e0', .4), x + d, -1.93 + e, .17, s=(.85, .85, 1.15)) for d, e in ((-.1, 0), (.09, .05), (.02, -.1))]
    ground(two('#dcb57a', '#cfa467', .9, .95, (45, .5)), -30, -2.5, z=.03)
    for i in range(60): x, y = (q.random() - .5) * 9, -2.8 - q.random() * 13; tube([(x, y, .05), (x + (q.random() - .5) * .3, y + (q.random() - .5) * .3, .06)], .013, matte('#f0d078')) if i % 3 else sph(.05 + q.random() * .05, matte(q.choice(['#c39a63', '#e8cc98'])), x, y, .04, s=(1, 1, .5))
def snowman(x, y, s=1, c='#e0453c', hat='#3b3f63'):
    old = set(bpy.data.objects); w = mat('#f7fbff', .7, sss=.1, bump=(30, .15)); L_ = [sph(.42, w, z=.36, s=(1, 1, .92)), sph(.31, w, z=.92), sph(.23, w, z=1.36), tor(.215, .07, knit_(c), 0, 0, 1.16, rx=pi / 2), lathe([(.09, 0), (0, .3)], mat('#ff8a2e', .5), y=-.2, z=1.37, rx=pi / 2 + .1), cyl(.29, .04, mat(hat, .6), z=1.52), cyl(.19, .28, mat(hat, .6), z=1.54), tor(.192, .03, mat(c, .6), 0, 0, 1.6, rx=pi / 2)]
    L_ += [sph(.03, mat('#1c1420', .2), k * .085, -.215, 1.43) for k in (-1, 1)] + [sph(.032, mat('#1c1420', .2), 0, -.3 - .012 * i, .8 + .13 * i) for i in range(3)] + [tube([(k * .27, 0, 1), (k * .55, -.08, 1.22), (k * .66, -.1, 1.36)], .025, matte('#7a5238')) for k in (-1, 1)]
    for o in set(bpy.data.objects) - old: put(o, s=s); put(o, x, y)
def knit_(c): return mat(c, .85, coat=0, sheen=.5, bump=(40, .5))
def market(s):
    sky(s, '#5f78c8', .5); sun('#a9bcff', 1.0, (.7, -.5, 0)); area((0, -7, 9), (7, 5), 560, '#ffe2bd', (0, 2, 0)); area((-3, 4, 8), (4, 4), 260, '#ffcf96', (0, 5, 0)); q = rnd(33); SN = two('#e9f0ff', '#d6e2f8', .8, .9, (8, .25)); ground(SN)
    box(5.1, 10.9, .03, two('#b9c6e2', '#aabada', 1.2, .9, (20, .3)), y=3.3, z=-.01, r=.01); box(24, .1, 12, mat('#22356e', .9, coat=0, glow=.5), y=16, r=0)
    for i in range(70): sph(.025 + q.random() * .025, mat('#ffffff', .5, glow=1.6), -5 + q.random() * 10, 15.8, .5 + q.random() * 6)
    # little houses with lit windows behind the stalls
    for i, (x, w, h, c) in enumerate(((-4.1, 1.7, 2.6, '#d98a5a'), (-2.35, 1.6, 3.1, '#e8c07a'), (-.6, 1.7, 2.7, '#8fb0c8'), (1.15, 1.6, 3.2, '#d97a6a'), (2.85, 1.6, 2.7, '#a9c08a'), (4.5, 1.6, 3.0, '#e0a060'))):
        box(w, 1, h, matte(c), x=x, y=12.6, r=.03); plate([(-w / 2 - .12, 0), (w / 2 + .12, 0), (0, 1.05)], 1.1, mat('#f3f8ff', .8), b=.05, x=x, y=12.6, z=h - .03); [box(.3, .05, .42, mat('#ffd27a', .4, glow=1.7), x=x + d, y=12.08, z=z, r=.02) for d in (-.36, .36) for z in (h - .75, h - 1.5)]
    for x, a, b in ((-2.95, '#d8403a', '#fff4e2'), (0, '#2f8f63', '#fff4e2'), (2.95, '#d8403a', '#fff4e2')): # the stalls
        w = 2.35; WD = mat('#a5683d', .6, coat=.1, bump=(8, .3)); box(w, .9, .95, WD, x=x, y=9.5, r=.03); [box(.02, .02, .9, mat('#7d4b2a', .7), x=x - w / 2 + .2 + i * .28, y=9.04, r=0) for i in range(8)]; box(w + .12, 1.1, .09, mat('#c98a55', .5, coat=.3), x=x, y=9.45, z=.95, r=.03); box(w, .1, 2.1, mat('#8a5432', .7), x=x, y=9.95, r=.02)
        [box(.1, .1, 2.2, WD, x=x + k * (w / 2 - .04), y=9.05, r=.02) for k in (-1, 1)]; n = 8
        for i in range(n): u = x - w / 2 - .06 + (i + .5) * (w + .12) / n; c = mat(b if i % 2 else a, .7, coat=0, sheen=.3); o = box((w + .12) / n, 1.35, .05, c, r=.015); put(o, u, 9.4, 2.35, rx=.3); plate([(math.cos(t) * (w + .12) / n / 2, math.sin(t) * .13) for t in [pi + pi * k / 10 for k in range(11)]], .04, c, b=.01, x=u, y=8.74, z=2.17)
        o = lathe([(0, 0), (.8, 0), (.78, .1), (.5, .17), (0, .2)], mat('#ffffff', .8), s=(1.6, .62, 1)); put(o, x, 9.5, 2.5, rx=.3); bulb(x, 8.9, 1.9, 60, '#ffc476', .15); sph(.1, mat('#fff0c0', .4, glow=4), x, 9.0, 2.02)
        for i in range(5):
            u = x - .88 + i * .44; H = [(u + .062 * .15 * 16 * math.sin(t) ** 3, .062 * .15 * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))) for t in [k * TAU / 40 for k in range(40)]]
            if i % 2: sph(.15, mat(['#d8403a', '#ffc23a', '#3f9fd0'][i % 3], .2, coat=.8), u, 9.2, 1.2)
            else: plate(H, .06, mat('#b06a34', .6), b=.02, y=9.15, z=1.24); plate([(u + (a - u) * .75, c_ * .75) for a, c_ in H], .02, mat('#fff4ea', .5), b=.006, y=9.1, z=1.24)
    for p_, r_ in (((-4.7, 6.9, 3.3), (0, 7.1, 3.75)), ((0, 7.1, 3.75), (4.7, 6.9, 3.3))): string(p_, r_, .38, 7, ['#ffd27a', '#ff7a5a', '#8fe08a', '#ffd27a', '#7fc4ff'], 3, 7, .085)
    for x, y, h in ((-4.0, 6.0, 2.5), (4.05, 5.3, 2.7), (-4.1, 2.3, 2.3), (4.1, 1.8, 2.2)): pine(x, y, h, True, round(y)); [sph(.075, mat(q.choice(['#ff5a4a', '#ffd23f', '#6fc3ff']), .25, glow=1), x + math.cos(a) * r, y - math.sin(abs(a)) * r * .9 - .1, z) for a, r, z in ((.5, .5, .55), (1.4, .55, .7), (2.4, .5, .5), (.9, .42, 1.05), (2.0, .42, 1.1), (1.5, .28, 1.6))]
    snowman(-3.6, -1.35, .95); snowman(3.6, -1.4, .85, '#2f8f63', '#7a3b52')
    for x in (-2.6, 2.6): cyl(.13, .12, mat('#3b3f63', .4), x=x, y=-1.9); box(.24, .24, .34, mat('#ffcf7a', .3, glow=2.2), x=x, y=-1.9, z=.12, r=.03); lathe([(.2, 0), (.04, .14), (0, .14)], mat('#3b3f63', .4), x=x, y=-1.9, z=.46); bulb(x, -2.1, .5, 16, '#ffb86a')
    for i in range(40): x, y = (q.random() - .5) * 8.8, q.random() * 10.5 - 1.6; abs(x) > 2.7 and sph(.08 + q.random() * .14, mat('#f7fbff', .8), x, y, 0, s=(1.3, 1, .5))
    # cobbles in front, with snow in between
    ground(two('#c9d5ee', '#b6c5e4', 1, .9), -30, -2.45, z=.02)
    for j in range(30):
        for i in range(-9, 10): box(.46, .36, .09, two(*[('#8f8fb4', '#8080a6'), ('#a09cbc', '#908cb0'), ('#8791b8', '#7883ab')][q.randrange(3)], 3, .7), x=i * .52 + (j % 2) * .26, y=-2.75 - j * .43, z=-.02, r=.06)
def globe(x, y, s=1):
    G = metal('#e0ab45', .28); L_ = [lathe(smooth([(0, 0), (.3, 0), (.28, .07), (.07, .14), (.05, .5), (.09, .56), (0, .58)], 5), mat('#7a4428', .4, coat=.5)), sph(.4, mat('#4aa3d8', .25, coat=.8), z=1.02), tor(.45, .024, G, 0, 0, 1.02, ry=.0, rx=0, rz=.0), sph(.05, G, z=1.49)]
    for a, b, r, e in ((-.35, .35, .19, 1.2), (.15, .1, .15, .9), (-.1, -.35, .16, .8), (.75, .5, .15, 1.1), (.7, -.25, .13, 1.2), (-.95, -.05, .14, 1)): L_.append(put(sph(r, mat('#7cc56a', .5), s=(1, .25, e)), .355 * math.sin(a) * math.cos(b), -.355 * math.cos(a) * math.cos(b), 1.02 + .355 * math.sin(b), rz=a, rx=0))
    for o in L_: put(o, s=s); put(o, x, y)
def library(s):
    sky(s, '#ffe0bd', .42); area((-3, -7, 9), (5, 5), 880, '#ffe6c6', (0, 3, 0)); area((4, 2, 8), (4, 4), 420, '#ffd8a8', (0, 5, 0)); q = rnd(44); W = mat('#8a4f2f', .45, coat=.3, bump=(7, .2)); D = mat('#6b3a24', .5, coat=.3, bump=(7, .2)); G = metal('#e0ab45', .28); COL = ['#c9473f', '#2f7f8f', '#e0a63a', '#4f8f56', '#7a4f8f', '#d9743a', '#3a5f98', '#efe0c0', '#a83a55']
    planks(-5, 5, -2.6, 9.5, ['#c08a56', '#b47e4c', '#ca9560', '#ab7546'], .4, 6); Y = 9.5; box(11, .2, 7, D, y=Y + .4, r=0)
    for k, X in enumerate((-3.72, -1.24, 1.24, 3.72)): # shelves up to the ceiling, an arched window between them
        [box(.13, .62, 4.7, W, x=X + d, y=Y + .05, r=.03) for d in (-1.22, 1.22)]; box(2.5, .7, .24, W, x=X, y=Y, z=0, r=.03); box(2.62, .8, .2, W, x=X, y=Y, z=4.62, r=.05)
        for r in range(6):
            z = .24 + r * .73; box(2.4, .6, .07, W, x=X, y=Y + .05, z=z, r=.015); u = X - 1.13
            while u < X + 1.06:
                w = .085 + q.random() * .09; h = .42 + q.random() * .18
                if q.random() < .07 and u < X + .7: (sph(.14, mat(q.choice(['#4b89a6', '#e8b45a']), .3, coat=.6), u + .16, Y - .05, z + .2), cyl(.07, .1, mat('#4b89a6', .3, coat=.6), x=u + .16, y=Y - .05, z=z + .3)) if r % 2 else leafy(u + .17, Y - .06, z + .3, .15, [('#5fb04f', '#7cc558')], r, 10); u += .4; continue
                o = box(w - .008, .36, h, mat(q.choice(COL), .55, coat=.15), r=.016); lean = .16 if q.random() < .08 else 0; put(o, u + w / 2 + lean * .15, Y - .02, z + .07, ry=-lean); h > .5 and box(w - .002, .02, .035, G, x=u + w / 2, y=Y - .2, z=z + .07 + h * .74, r=.004) if not lean else None; u += w + (.07 if lean else 0)
    for x in (-2.3, 2.1): # ladders on wheels
        [tube([(x + d, 8.35, 0), (x + d, 9.0, 3.9)], .045, mat('#c98a4e', .4, coat=.5)) for d in (-.26, .26)]; [tube([(x - .26, 8.35 + .65 * t, 3.9 * t), (x + .26, 8.35 + .65 * t, 3.9 * t)], .03, mat('#c98a4e', .4, coat=.5)) for t in [.08 + .12 * i for i in range(8)]]
    tube([(-5, 9.03, 3.88), (5, 9.03, 3.88)], .035, G)
    for x in (-2.48, 0, 2.48): lathe([(.03, .24), (.1, .22), (.22, .02), (.2, .02), (.08, .18)], mat('#2f8f63', .3, coat=.6), x=x, y=8.95, z=3.95, close=False); sph(.09, mat('#fff0c4', .4, glow=3), x, 8.95, 3.98); bulb(x, 8.6, 3.7, 40, '#ffcf8a', .15)
    # rugs with a border, reading lamps beside the middle row, piles of books
    for y, a, b, c in ((-.35, '#2f6f5c', '#f0d69a', '#235546'), (3.2, '#a83f45', '#f0d69a', '#83303a'), (6.75, '#2f6f5c', '#f0d69a', '#235546')): box(4.8, 2.35, .03, mat(a, .95, coat=0, sheen=.5, bump=(60, .4)), y=y, r=.012); [box(4.5, .07, .036, mat(b, .95, coat=0), y=y + k * .98, r=.005) for k in (-1, 1)]; [box(.07, 2.03, .036, mat(b, .95, coat=0), x=k * 2.22, y=y, r=.005) for k in (-1, 1)]; [box(4.2, .1, .035, mat(c, .95, coat=0), y=y + k * .82, r=.005) for k in (-1, 1)]
    for x in (-3.3, 3.3): lathe([(0, 0), (.26, 0), (.24, .06), (.05, .1), (0, .1)], G, x=x, y=3.9); cyl(.032, 1.55, G, x=x, y=3.9); lathe([(.2, .42), (.4, 0), (.38, 0), (.18, .42)], mat('#ffdc94', .7, glow=1.1), x=x, y=3.9, z=1.4, close=False); sph(.12, mat('#fff0c4', .4, glow=3), x, 3.9, 1.55); bulb(x, 3.7, 1.35, 46, '#ffcf8a', .2)
    for x, y, n in ((-3.9, 6.2, 5), (3.95, 6.0, 6), (-4.15, 1.0, 4), (4.15, .9, 5)):
        for i in range(n): box(.62 - q.random() * .12, .46, .13, mat(COL[(i * 2 + n) % 8], .5, coat=.2), x=x + (q.random() - .5) * .1, y=y, z=i * .135, r=.03, rz=(q.random() - .5) * .5)
    globe(-3.55, -1.5, .95); globe(3.55, -1.5, .95)
    # the hall in front: stone in two colours
    box(11, .14, .1, G, y=-2.62, z=-.05, r=.02)
    for j in range(14):
        for i in range(-6, 7): o = box(.98, .98, .05, two(*[('#f0dfc2', '#e6d2b0'), ('#c98f6a', '#bd835e')][(i + j) % 2], 2, .35), r=.012); put(o, i * .98, -3.18 - j * .98, -.03)
def star5(x, z, R, k=.46): return [((R if i % 2 == 0 else R * k) * math.sin(i * pi / 5) + x, (R if i % 2 == 0 else R * k) * math.cos(i * pi / 5) + z) for i in range(10)]
def balloon(x, y, z, r, c, foot): sph(r, mat(c, .18, coat=1), x, y, z, s=(1, 1, 1.18)); lathe([(.03, .1), (.075, 0), (0, .02)], mat(c, .3, coat=.6), x=x, y=y, z=z - r * 1.3); tube([foot, ((foot[0] + x) / 2 + .06, y, (foot[2] + z) / 2), (x, y, z - r * 1.25)], .014, matte('#fff6e6'), curve=True)
def ball(x, y, z, r, cs, rz=0):
    for i in range(8):
        n = 7; k = 20; v = []; f = []
        for j in range(k + 1):
            for a in range(n + 1): t = pi * j / k; u = (i + a / n) * TAU / 8; v.append((r * math.sin(t) * math.cos(u), r * math.sin(t) * math.sin(u), r * math.cos(t)))
        for j in range(k):
            for a in range(n): b = j * (n + 1) + a; f.append((b, b + n + 1, b + n + 2, b + 1))
        me = bpy.data.meshes.new('b'); me.from_pydata(v, [], f); put(_obj(me, mat(cs[i % len(cs)], .25, coat=.9), 80), x, y, z, rx=-.75, rz=rz)
    e = sph(r * .2, mat('#ffffff', .25, coat=.9), 0, 0, 0); e.data.transform(__import__('mathutils').Matrix.Translation((0, 0, r * .84))); put(e, x, y, z, rx=-.75, rz=rz)
def circus(s):
    sky(s, '#ffd9b8', .42); area((-3, -7, 9), (5, 5), 860, '#ffeccf', (0, 3, 0)); area((4, 2, 9), (4, 4), 430, '#ffd6b0', (0, 5, 0)); q = rnd(8); RED, CR, GOLD, BL = mat('#dc3b40', .7, coat=.05, sheen=.4), mat('#fff0d6', .7, coat=.05, sheen=.4), metal('#e8b44a', .28), mat('#2c56a8', .45, coat=.4)
    ground(two('#e2b271', '#d6a261', 1.1, .95, (50, .5)), -2.6, 9.6)
    for i in range(170): sph(.02 + q.random() * .025, matte(q.choice(['#f3cf95', '#c48f50'])), (q.random() - .5) * 9, q.random() * 11 - 1.9, .01, s=(1.6, 1, .5))
    # the tent: broad folds from the top down, a dark way in with a gathered curtain on both sides
    Y = 9.7; n = 22
    for i in range(n):
        a = i / n * 11 - 5.5; o = plate([(a, 0), (a + .5, 0), (a * .62 + .31, 7), (a * .62, 7)], .16, RED if i % 2 else CR, b=.05); put(o, 0, Y + .12 * math.sin(i * 1.7), 0)
    for i in range(23): x = -4.6 + i * .42; plate([(x - .2, 3.2), (x + .2, 3.2), (x + .2, 2.92), (x + .12, 2.76), (x, 2.7), (x - .12, 2.76), (x - .2, 2.92)], .08, BL if i % 2 else mat('#ffc93a', .5, coat=.3), b=.02, y=Y - .55)
    box(10, .14, .12, GOLD, y=Y - .52, z=3.17, r=.05)
    plate([(-1.15, 0), (1.15, 0), (1.15, 1.7), (.8, 2.25), (0, 2.5), (-.8, 2.25), (-1.15, 1.7)], .1, mat('#3a1c3f', .9, coat=0), b=.02, y=Y - .32); tube([(-1.2, Y - .42, 0), (-1.2, Y - .42, 1.7), (-.82, Y - .42, 2.3), (0, Y - .42, 2.56), (.82, Y - .42, 2.3), (1.2, Y - .42, 1.7), (1.2, Y - .42, 0)], .075, GOLD)
    for k in (-1, 1):
        for i in range(5): tube([(k * (.2 + i * .2), Y - .42, 2.35 - i * .07), (k * (.62 + i * .1), Y - .45, 1.5), (k * 1.03, Y - .48, .95)], .11, BL, curve=True, radii=lambda t: 1.1 - .5 * t); tube([(k * 1.03, Y - .48, .95), (k * (.8 + i * .08), Y - .46, .05)], .1, BL, radii=lambda t: .6 + .5 * t)
        sph(.12, GOLD, k * 1.05, Y - .55, .95)
    plate(star5(0, 2.72, .42), .14, mat('#ffcb3a', .3, coat=.8, glow=.25), b=.05, y=Y - .62)
    for x in (-2.6, 2.6): cyl(.09, 3.3, GOLD, x=x, y=Y - .5); bulb(x, Y - 1.6, 2.6, 36, '#ffd08a')
    string((-4.8, Y - .8, 2.5), (0, Y - .8, 2.35), .3, 8, ['#ffd98a', '#ff8a7a', '#9fe08a', '#8fd0ff'], 2.4, r=.085); string((0, Y - .8, 2.35), (4.8, Y - .8, 2.5), .3, 8, ['#ffd98a', '#8fd0ff', '#ff8a7a', '#9fe08a'], 2.4, r=.085)
    for k in (-1, 1): # balloons, a drum to stand on, balls to juggle with
        box(.36, .36, .3, mat('#ffc93a', .35, coat=.6), x=k * 3.55, y=8.1, r=.05)
        for dx, z, r_, c in ((-.42, 2.1, .33, '#ff5a5f'), (.4, 2.25, .33, '#3fa0e8'), (0, 2.65, .35, '#ffc93a'), (-.1, 1.75, .28, '#6fcf6a'), (.62, 1.65, .27, '#b06be0')): balloon(k * 3.55 + dx, 8.1, z, r_, c, (k * 3.55, 8.1, .3))
        for y in (5.6, 1.7):
            lathe([(0, 0), (.62, 0), (.5, .62), (0, .62)], mat('#2f63b8', .4, coat=.5), x=k * 3.95, y=y); tor(.62, .045, GOLD, k * 3.95, y, .04, rx=pi / 2); cyl(.55, .08, mat('#ffcb3a', .4, coat=.5), x=k * 3.95, y=y, z=.6)
            for i in range(3): a = -pi / 2 + (i - 1) * .75; o = plate(star5(0, 0, .17), .04, mat('#fff0d6', .4), b=.012); put(o, k * 3.95 + math.cos(a) * .585, y + math.sin(a) * .585, .32, rz=a + pi / 2, rx=-.19)
        ball(k * 3.95, 5.6, 1.12, .44, ['#ff5a5f', '#fff6e6', '#3fa0e8', '#fff6e6'], k * .5)
        for x, y, r_, c in ((3.5, -1.55, .42, ['#3fa0e8', '#fff6e6', '#ffc93a', '#fff6e6']), (4.25, -1.1, .3, ['#ff5a5f', '#fff6e6']), (2.75, -1.85, .2, ['#6fcf6a', '#fff6e6'])): ball(k * x, y, r_, r_, c, k * .4)
        [ball(k * 3.95 + d, 1.6, .84, .16, [c, '#fff6e6'], d) for d, c in ((-.3, '#ff5a5f'), (.03, '#ffc93a'), (.35, '#3fa0e8'))]
    # the edge of the ring, in front of it a blue floor with stars
    for i in range(12): box(.8, .42, .3, RED if i % 2 else mat('#fff0d6', .5, coat=.3), x=-4.4 + i * .8, y=-2.65, r=.07)
    box(11, .5, .06, GOLD, y=-2.65, z=.29, r=.02); ground(two('#3463b4', '#2d59a6', 1, .6), -30, -2.85, z=.02)
    for j in range(13):
        for i in range(-3, 4): o = plate(star5(0, 0, .2 if (i + j) % 2 else .12), .02, mat('#ffd45a' if (i + j) % 2 else '#8fb4ea', .6), b=.004); put(o, i * 1.45 + (j % 2) * .72, -3.5 - j * .95, .03, rx=-pi / 2)
def blossom_(x, y, z, r, seed): leafy(x, y, z, r, [('#ff9fc0', '#ffc4d8'), ('#ffb2cc', '#ffd6e4'), ('#f58ab0', '#ffb0ca')], seed, 26)
def lantern(x, y, z, s=1, c='#e8443c'):
    m = mat(c, .5, coat=.2, glow=.55); d = mat('#a82a2a', .5); k = mat('#3a2a30', .4, coat=.5); lathe([(a * s, b * s) for a, b in smooth([(.2, 0), (.34, .1), (.4, .3), (.34, .5), (.2, .6)], 5)], m, x=x, y=y, z=z, close=False)
    for e, w in ((.345, .1), (.39, .2), (.402, .3), (.39, .4), (.345, .5)): tor(e * s, .014 * s, d, x, y, z + w * s, rx=pi / 2)
    cyl(.21 * s, .06 * s, k, x=x, y=y, z=z - .05 * s); cyl(.21 * s, .06 * s, k, x=x, y=y, z=z + .59 * s); tor(.09 * s, .016 * s, metal('#e8b44a', .3), x, y, z + .73 * s); cyl(.035 * s, .2 * s, mat('#ffd45a', .6), x=x, y=y, z=z - .25 * s)
def blossom(s):
    sky(s, '#d6ecff', .75); sun('#fff0e2', 3.5, (.74, -.5, 0)); q = rnd(12); ground(two('#a8d86c', '#bce480', .9, .9, (30, .35))); R = mat('#d23c34', .4, coat=.5); TR = two('#7a4a3a', '#633a2e', 4, .9, (12, .8))
    box(5.0, 11.3, .03, two('#efe3cc', '#e4d4b6', 1.4, .95, (70, .4)), y=3.4, z=-.01, r=.01)
    for i in range(9): tube([(-2.4 + k * .3, -1.7 + i * 1.28 + .12 * math.sin(k * .8 + i), .022) for k in range(17)], .016, matte('#cdb98f'))
    # a pond at the back with a red bridge over it, hills and a mountain with snow
    box(11, 3.2, .04, mat('#4fb6d6', .12, coat=1), y=10.6, z=.0, r=.01); [tube([(x, y, .05), (x + .3, y - .03, .05), (x + .6, y, .05)], .014, mat('#d8f4ff', .4, glow=.3), curve=True) for x, y in ((-4.2, 9.5), (-2.9, 10.3), (2.6, 9.45), (3.6, 10.4), (-.3, 9.3))]
    lathe([(0, 3.4), (.35, 3.3), (1.1, 2.1), (2.9, 0)], two('#8fb0e0', '#7f9fd4', 1, .9), y=17, x=-.3, close=False); lathe([(0, 3.46), (.4, 3.34), (.98, 2.42), (.8, 2.36), (.5, 2.55), (.2, 2.4)], mat('#ffffff', .8), y=16.9, x=-.3, close=False)
    for x, r_, c in ((-3.6, 2.2, '#9fd58a'), (3.4, 2.4, '#8fcb7c')): sph(r_, matte(c), x, 15.5, -.4, s=(1.5, .6, .75))
    B = lambda x: .3 + .85 * (1 - (x / 2.1) ** 2)
    for i in range(22): x = -2.05 + i * .195; put(box(.21, .95, .08, mat('#b9372f', .5, coat=.3), r=.015), x, 9.9, B(x) - .02, ry=math.atan(.85 * 2 * x / 2.1 ** 2))
    for y in (9.42, 10.38):
        tube([(-2.1 + i * .21, y, B(-2.1 + i * .21) + .5) for i in range(21)], .055, R); tube([(-2.1 + i * .21, y, B(-2.1 + i * .21) + .26) for i in range(21)], .03, R)
        for x in (-2.1, -1.4, -.7, 0, .7, 1.4, 2.1): cyl(.06, .66, R, x=x, y=y, z=B(x) - .05); sph(.085, metal('#e8b44a', .3), x, y, B(x) + .66)
    for x, y in ((-2.7, 9.2), (-3.4, 9.0), (2.8, 9.2), (3.5, 9.05), (-4.2, 9.1), (4.2, 9.1), (2.4, 8.95), (-2.35, 8.95)): sph(.2 + q.random() * .12, two('#a3a9b5', '#8d94a3', 3, .9), x, y, .05, s=(1.3, 1, .75))
    # two old cherry trees that lean over the last row
    for k in (-1, 1):
        tube([(k * 3.7, 8.3, -.1), (k * 3.55, 8.3, 1.0), (k * 3.1, 8.2, 2.0), (k * 2.4, 8.1, 2.8)], .26, TR, curve=True, radii=lambda t: 1.25 - .6 * t); tube([(k * 3.45, 8.3, 1.4), (k * 4.0, 8.2, 2.2), (k * 4.3, 8.1, 2.7)], .15, TR, curve=True)
        for i, (x, y, z, r_) in enumerate(((2.2, 8.2, 3.3, .95), (3.3, 8.0, 3.2, 1.1), (4.4, 8.0, 3.0, 1.0), (1.3, 8.4, 3.75, .75), (2.9, 8.2, 4.2, 1.15), (4.1, 8.2, 4.1, 1.1))): blossom_(k * x, y, z, r_, 40 + i + k * 9)
    # stone lamps, round bushes at the sides, petals everywhere
    for x, y in ((-3.75, 5.9), (3.75, 5.9), (-3.8, 1.4), (3.8, 1.4)):
        g = two('#c3c7d0', '#aeb3bf', 4, .9); [cyl(r_, h, g, x=x, y=y, z=z, b=.03) for r_, h, z in ((.36, .16, 0), (.15, .62, .14), (.34, .12, .74))]; box(.4, .4, .34, g, x=x, y=y, z=.86, r=.04); box(.24, .42, .22, mat('#ffd98a', .4, glow=2), x=x, y=y, z=.92, r=.02); lathe([(.5, 0), (.46, .08), (.12, .3), (0, .32)], g, x=x, y=y, z=1.18); sph(.09, g, x, y, 1.54)
    for x, y, r_ in ((-3.6, 4.2, .5), (3.65, 4.0, .55), (-4.1, 7.3, .5), (4.1, 7.2, .5), (-3.7, -.2, .45), (3.75, -.3, .5)): leafy(x, y, r_ * .7, r_, [('#5fb365', '#86d07e'), ('#55a65f', '#79c675')], round(y * 3 + 30), 16)
    for i in range(170): x, y = (q.random() - .5) * 9, q.random() * 11.3 - 2.1; sph(.05, matte(q.choice(['#ff9fc0', '#ffc4d8', '#ffe0ea'])), x, y, .035, s=(1.2, .75, .22), rz=q.random() * 3)
    for k in (-1, 1): # paper lanterns by the first row
        tube([(k * 3.75, -1.5, 0), (k * 3.75, -1.5, 1.75)], .055, TR); tube([(k * 4.35, -1.5, 1.62), (k * 3.0, -1.5, 1.78)], .045, TR); lantern(k * 3.2, -1.55, .95, .95); lantern(k * 4.2, -1.55, .9, .8, '#ffb23a'); bulb(k * 3.2, -1.9, 1.1, 14, '#ff9a6a')
    # a wooden deck in front
    planks(-6, 6, -20, -2.5, ['#c98f62', '#bd8255', '#d59d70', '#b87c50'], .46, 14, z=.06, across=True); box(12, .16, .2, mat('#8a5238', .5, coat=.3), y=-2.45, r=.03)
    for i in range(60): sph(.055, matte(q.choice(['#ff9fc0', '#ffc4d8', '#ffe0ea'])), (q.random() - .5) * 9, -2.8 - q.random() * 13, .12, s=(1.2, .75, .22), rz=q.random() * 3)
PLACES = dict(garden=garden, cabin=cabin, ship=ship, inn=inn, beach=beach, theatre=theatre, aquarium=aquarium, farm=farm, market=market, library=library, circus=circus, blossom=blossom)

# --- benches: n places of 1, the guests sit at y = 0
def seat(p, n):
    L_ = n - .06; hw = L_ / 2
    if p == 'garden':
        w = [mat(c, .5, coat=.25, bump=(7, .15)) for c in ('#c98a55', '#d39761')]; iron = mat('#3f7a5c', .35, coat=.6)
        for i in range(3): box(L_, .16, .05, w[i % 2], y=-.17 + i * .19, z=.22, r=.02)
        for i in range(3): o = box(L_, .05, .15, w[(i + 1) % 2], r=.02); put(o, 0, .31 + i * .035, .36 + i * .18, rx=-.18)
        for x in [-hw + .1, hw - .1] + ([0] if n > 2 else []): tube([(x, -.22, 0), (x, -.2, .2), (x, .28, .22), (x, .44, .9)], .035, iron); tube([(x, .3, .22), (x, .38, 0)], .035, iron)
        for x in (-hw + .06, hw - .06): tube([(x, .33, .55), (x, .1, .58), (x, -.2, .54), (x, -.24, .42), (x, -.18, .24)], .032, iron, curve=True)
        for i in range(n): box(.8, .5, .09, soft(['#f2cf5b', '#ef8f7e'][i % 2]), x=i - (n - 1) / 2, y=.02, z=.265, r=.045)
    if p == 'cabin':
        blue = mat('#2f6f9f', .55, coat=.15, sheen=.3); lt = mat('#3f86b8', .55, coat=.15, sheen=.3); st = metal('#cfd6df', .3)
        box(L_, .56, .14, mat('#e9dcc3', .5), y=.05, z=.12, r=.04); box(L_, .1, .82, mat('#e9dcc3', .5), y=.4, z=.12, r=.04)
        for i in range(n): x = i - (n - 1) / 2; box(.94, .56, .15, lt, x=x, y=.02, z=.23, r=.065); o = box(.94, .15, .52, blue, r=.07); put(o, x, .31, .37, rx=-.1); [sph(.025, st, x + d, .22 + .04, .64, s=(1, .5, 1)) for d in (-.22, .22)]
        tube([(-hw + .04, .4, .97), (hw - .04, .4, .97)], .035, st); [tube([(x, -.18, 0), (x, -.18, .15)], .04, st) for x in (-hw + .12, hw - .12)]
    if p == 'ship':
        w = mat('#fdf8ec', .4, coat=.4); nv = mat('#25507f', .4, coat=.4)
        for i in range(4): box(L_, .125, .05, w, y=-.19 + i * .145, z=.22, r=.018)
        for i in range(4): o = box(L_, .045, .115, w if i < 3 else nv, r=.018); put(o, 0, .32 + i * .022, .34 + i * .14, rx=-.15)
        for x in [-hw + .07, hw - .07] + ([0] if n > 2 else []): box(.07, .56, .2, nv, x=x, y=.05, z=0, r=.02); o = box(.07, .06, .72, nv, r=.02); put(o, x, .36, .18, rx=-.15)
        for x in (-hw + .05, hw - .05): box(.09, .55, .05, mat('#b8713f', .4, coat=.5), x=x, y=.05, z=.52, r=.022); tube([(x, -.18, .2), (x, -.18, .53)], .03, nv)
        for i in range(n): box(.78, .5, .08, soft('#e2574c' if i % 2 else '#4a9fc4'), x=i - (n - 1) / 2, y=.02, z=.265, r=.04)
    if p == 'inn':
        w = mat('#9a5d38', .45, coat=.3, bump=(7, .2)); d = mat('#7a452a', .45, coat=.3, bump=(7, .2)); box(L_, .58, .08, w, y=.05, z=.19, r=.03); box(L_ - .1, .06, .5, w, y=.37, z=.25, r=.02); box(L_ + .02, .1, .11, d, y=.37, z=.74, r=.045)
        for x in (-hw + .05, hw - .05): box(.1, .1, .88, d, x=x, y=.37, z=0, r=.035); sph(.075, d, x, .37, .92); box(.1, .1, .5, d, x=x, y=-.18, z=0, r=.03); box(.12, .6, .07, d, x=x, y=.06, z=.5, r=.03)
        for i in range(n):
            x = i - (n - 1) / 2; pts = [(x + .062 * .16 * 16 * math.sin(t) ** 3, .52 + .062 * .16 * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))) for t in [k * TAU / 50 for k in range(50)]]; plate(pts, .03, mat('#d2453f', .5), b=.008, y=.33)
            box(.82, .52, .1, mat(['#c9484a', '#3f7f8f'][i % 2], .85, coat=0, sheen=.5, bump=(50, .3)), x=x, y=.02, z=.255, r=.05)
    if p == 'beach':
        w = [mat(c, .5, coat=.3, bump=(7, .15)) for c in ('#fdf3dd', '#f4e4c4')]; t = mat('#2fa7a6', .4, coat=.5)
        for i in range(3): box(L_, .17, .05, w[i % 2], y=-.17 + i * .19, z=.22, r=.022)
        for i in range(n * 4): x = -hw + .09 + i * (L_ - .18) / (n * 4 - 1); h = .5 + (.07 if i % 4 in (1, 2) else 0); o = box(.17, .045, h, w[i % 2], r=.022); put(o, x, .32, .34, rx=-.17)
        for z, y in ((.44, .3), (.68, .345)): box(L_ - .02, .05, .07, t, y=y + .05, z=z, r=.02)
        for x in [-hw + .08, hw - .08] + ([0] if n > 2 else []): box(.08, .56, .2, t, x=x, y=.05, z=0, r=.02)
        for x in (-hw + .05, hw - .05): box(.1, .56, .05, t, x=x, y=.05, z=.52, r=.022); tube([(x, -.18, .2), (x, -.18, .53)], .032, t)
        for i in range(n): box(.8, .5, .09, soft(['#ff8a6b', '#ffcb52'][i % 2]), x=i - (n - 1) / 2, y=.02, z=.265, r=.045)
    if p == 'theatre':
        v = mat('#c2314f', .75, coat=0, sheen=.7, bump=(50, .25)); v2 = mat('#d8435f', .75, coat=0, sheen=.7, bump=(50, .25)); g = metal('#e8b44a', .28); d = mat('#5a2a48', .45, coat=.4)
        for i in range(n):
            x = i - (n - 1) / 2; box(.84, .54, .16, v2, x=x, y=.02, z=.2, r=.07); o = plate(rrect(.86, .74, .2), .15, v, b=.06); put(o, x, .33, .3, rx=-.12); o = plate(rrect(.93, .8, .23), .08, g, b=.03); put(o, x, .4, .29, rx=-.12)
            for a, b in ((-.17, .2), (.17, .2), (0, .42)): sph(.022, g, x + a, .27, .42 + b, s=(1, .6, 1))
        for i in range(n + 1): x = (i - n / 2) * L_ / n; box(.1, .5, .46, d, x=x, y=.08, z=0, r=.03); box(.13, .54, .07, v, x=x, y=.06, z=.45, r=.03)
    if p == 'aquarium': # a wave of white, cushions like the sea
        w = mat('#f6fbff', .3, coat=.6); b = mat('#2b79bd', .35, coat=.5); box(L_, .56, .09, w, y=.04, z=.18, r=.04); N = 60; top = lambda x: .8 + .06 * math.sin((x + hw) / 1.0 * TAU + pi / 2)
        X = [-hw + L_ * i / N for i in range(N + 1)]; o = plate([(x, .3) for x in X[::-1]] + [(x, top(x)) for x in X], .1, w, b=.035); put(o, 0, .36, 0, rx=-.1); o = plate([(x * .985, top(x) - .2) for x in X[::-1]] + [(x * .985, top(x) - .1) for x in X], .04, b, b=.012); put(o, 0, .3, 0, rx=-.1)
        for x in [-hw + .14, hw - .14] + ([0] if n > 2 else []): lathe([(.1, 0), (.12, .02), (.06, .09), (.09, .19)], b, x=x, y=.05)
        for i in range(n): box(.84, .52, .11, soft(['#4cc0d8', '#ff9a76'][i % 2]), x=i - (n - 1) / 2, y=.0, z=.255, r=.05)
    if p == 'farm':
        w = [mat(c, .65, coat=.1, bump=(6, .35)) for c in ('#a8693d', '#b87848')]; d = mat('#6f4329', .7, bump=(6, .3))
        for i in range(2): box(L_, .27, .08, w[i], y=-.11 + i * .29, z=.2, r=.03)
        for i in range(2): o = box(L_, .06, .19, w[1 - i], r=.03); put(o, 0, .34 + i * .025, .42 + i * .25, rx=-.1)
        for x in [-hw + .12, hw - .12] + ([0] if n > 2 else []): cyl(.075, .2, d, x=x, y=-.12, b=.015); cyl(.07, .93, d, x=x, y=.43, b=.02)
        im = lambda c: tex(lambda q: [q.rect(i / 6, 0, 1 / 12, 1, c) for i in range(6)] + [q.rect(0, i / 6, 1, 1 / 12, c) for i in range(6)] + [q.rect(i / 6, j / 6, 1 / 12, 1 / 12, '#b5302c' if c == '#ee7a6c' else '#2f6a9a') for i in range(6) for j in range(6)], 1, 1, 256)
        for i in range(n):
            o = box(.82, .52, .1, mat(im(['#ee7a6c', '#7db4dc'][i % 2]), .85, coat=0, sheen=.4), r=.045); me = o.data; uv = me.uv_layers[0]
            for l in me.loops: v = me.vertices[l.vertex_index].co; uv.data[l.index].uv = (v.x / .82 + .5, v.y / .82 + v.z * 1.2 + .5)
            put(o, i - (n - 1) / 2, .02, .28)
    if p == 'market': # a sledge with fur
        w = mat('#c98a4e', .45, coat=.3, bump=(7, .15)); r_ = mat('#c93a36', .35, coat=.6)
        for i in range(3): box(L_, .17, .05, w, y=-.17 + i * .19, z=.22, r=.022)
        for i in range(3): o = box(L_ - .04, .05, .15, r_ if i == 2 else w, r=.022); put(o, 0, .33 + i * .03, .38 + i * .18, rx=-.16)
        for x in [-hw + .1, hw - .1]: tube([(x, .5, .035), (x, -.1, .035), (x, -.36, .05), (x, -.5, .17), (x, -.46, .3), (x, -.36, .3)], .035, r_, curve=True); [tube([(x, y, .04), (x, y, .22)], .03, r_) for y in (-.15, .25)]; tube([(x, .3, .22), (x, .42, .9)], .035, r_); sph(.055, metal('#ffc93a', .2), x, .425, .93)
        if n > 2: box(.07, .5, .2, r_, y=.05, r=.02)
        for i in range(n): o = box(.84, .53, .12, soft(['#fbf4e8', '#8fb7dc'][i % 2]), x=i - (n - 1) / 2, y=.01, z=.265, r=.055); [sph(.055, soft(['#fffaf2', '#a5c8e8'][i % 2]), i - (n - 1) / 2 - .38 + k * .095, -.26, .3 + .015 * (k % 2)) for k in range(9)]
    if p == 'library': # a sofa of green leather with buttons
        g = mat('#2f7a5e', .35, coat=.45, bump=(24, .08)); g2 = mat('#3a8f6e', .35, coat=.45, bump=(24, .08)); br = metal('#e0ab45', .28); wd = mat('#6b3a24', .4, coat=.5)
        box(L_, .6, .16, g, y=.05, z=.1, r=.05); o = box(L_ - .1, .17, .56, g, r=.07); put(o, 0, .37, .24, rx=-.08); put(cyl(.105, L_, g2, b=.05), -hw, .43, .8, ry=pi / 2)
        for x in (-hw + .06, hw - .06): box(.13, .56, .36, g, x=x, y=.06, z=.14, r=.05); put(cyl(.085, .6, g2, b=.04), x, .35, .52, rx=pi / 2); sph(.05, br, x, -.25, .52, s=(1, .4, 1))
        for i in range(n): x = i - (n - 1) / 2; box(.9 if 0 < i < n - 1 else .86, .54, .15, g2, x=x + (.02 if i == 0 else -.02 if i == n - 1 else 0), y=.0, z=.22, r=.06); [sph(.02, br, x + d, .255, z, s=(1, .6, 1)) for d, z in ((-.25, .64), (.25, .64), (0, .5))]
        for x in (-hw + .12, hw - .12): sph(.06, wd, x, -.16, .05); sph(.06, wd, x, .28, .05)
    if p == 'circus':
        b = mat('#2f63b8', .4, coat=.5); g = metal('#e8b44a', .28); box(L_, .52, .22, b, y=.05, z=.03, r=.04); box(L_ + .02, .56, .05, g, y=.05, z=.22, r=.02)
        for i in range(n * 2): w = L_ / (n * 2); x = -hw + (i + .5) * w; o = plate([(-w / 2, 0), (w / 2, 0)] + [(w / 2 * math.cos(t), .42 + .15 * math.sin(t)) for t in [pi * k / 10 for k in range(11)]], .1, mat(['#dc3b40', '#fff0d6'][i % 2], .4, coat=.5), b=.03); put(o, x, .34, .3, rx=-.12)
        for i in range(n): x = i - (n - 1) / 2; box(.84, .5, .11, soft(['#ffc93a', '#ff7a6a'][i % 2]), x=x, y=.0, z=.26, r=.05); o = plate(star5(0, .13, .085), .03, mat('#ffd45a', .4), b=.008); put(o, x, -.225, 0)
    if p == 'blossom':
        w = mat('#c5362f', .35, coat=.6); d = mat('#8f2622', .4, coat=.5); box(L_, .56, .07, w, y=.03, z=.2, r=.025)
        for x in [-hw + .13, hw - .13] + ([0] if n > 2 else []): box(.1, .5, .19, d, x=x, y=.04, z=.01, r=.02); cyl(.045, .74, w, x=x, y=.37, z=.22, b=.015); sph(.06, metal('#e8b44a', .3), x, .37, .98)
        for z in (.46, .84): box(L_ + .04, .06, .07, w, y=.37, z=z, r=.02)
        for i in range(round(L_ / .17)): x = -hw + .13 + i * (L_ - .26) / (round(L_ / .17) - 1); box(.035, .035, .34, w, x=x, y=.37, z=.51, r=.01)
        for i in range(n): box(.82, .5, .11, soft(['#ffb8d0', '#f4ead2'][i % 2]), x=i - (n - 1) / 2, y=.0, z=.27, r=.05)

# --- things: what guests carry (held in front, as in people.py), and the pictures of the wishes (around the origin)
def dog():
    c, d, l = soft('#d08e50'), soft('#8a5230'), soft('#f7e4c8'); y = -.44; sph(.17, c, 0, y + .04, .52, s=(1, .85, 1.05)); sph(.1, l, 0, y - .07, .5, s=(1, .6, 1.1)); sph(.155, c, 0, y - .06, .78, s=(1.08, .95, .95)); sph(.075, l, 0, y - .19, .735, s=(1.15, .85, .8)); sph(.03, mat('#2a1820', .15, coat=1), 0, y - .255, .76, s=(1.2, .8, .85))
    for q in (-1, 1): sph(.025, mat('#2a1820', .1, coat=1), q * .062, y - .195, .82, s=(1, .6, 1.2)); sph(.008, mat('#fff', .2, glow=1) if 0 else mat('#ffffff', .2, glow=1), q * .062 - .007, y - .211, .832); put(sph(.075, d, s=(.62, .5, 1.25)), q * .155, y - .05, .765, ry=q * -.3); sph(.055, l, q * .1, y - .1, .4, s=(1, 1.1, .8))
    tor(.115, .022, mat('#e0483f', .4, coat=.5), 0, y - .03, .655, rx=pi / 2 + .25); sph(.028, metal('#ffc93a', .2), 0, y - .16, .625)
def horn():
    g = metal('#ffc13a', .16); y = -.46; tor(.17, .042, g, .0, y, .56); tube([(.17, y - .02, .56), (.2, y - .03, .72), (.1, y - .04, .8), (-.12, y - .05, .8)], .038, g, curve=True); lathe(smooth([(.035, 0), (.045, .1), (.08, .2), (.18, .3), (.2, .305)], 5), g, x=-.1, y=y - .05, z=.8, ry=-pi / 2 + .25, close=False); tor(.2, .016, g, -.395, y - .05, .875, ry=0, rz=pi / 2 - .0)
    sph(.1, mat('#7a4a12', .6), -.37, y - .05, .868, s=(.2, 1.3, 1.3)); [cyl(.028, .1, g, x=-.07 + i * .07, y=y - .07, z=.62, b=.01) for i in range(3)]; [cyl(.036, .03, mat('#fff6e0', .3), x=-.07 + i * .07, y=y - .07, z=.715, b=.01) for i in range(3)]
def cheese():
    c, r = mat('#ffcf45', .4, coat=.3, sss=.15), mat('#f0a326', .4, coat=.4); y = -.44; b = bmesh.new(); pts = [(-.24, .1), (.24, .16), (.16, -.2)]; o = bm(lambda b: (lambda lo, hi: (b.faces.new(lo[::-1]), b.faces.new(hi), [b.faces.new((lo[i], lo[(i + 1) % 3], hi[(i + 1) % 3], hi[i])) for i in range(3)]))([b.verts.new((x, z, 0)) for x, z in pts], [b.verts.new((x, z, .24)) for x, z in pts]), c, 0); bev(o, .02); put(o, 0, y, .44)
    for x, yy, z, k in ((-.1, y - .02, .55, .042), (.03, y - .1, .49, .03), (.05, y - .115, .61, .04), (-.02, y - .06, .682, .035), (.1, y - .01, .682, .045), (-.12, y + .05, .682, .03)): sph(k, r, x, yy, z, s=(1, .5 if z < .65 else 1, 1 if z < .65 else .25))
    for i, x in enumerate((-.13, .02, .16)): tube([(x + .035 * math.sin(t * 2.6 + i), y, .76 + t * .1) for t in [k / 5 for k in range(16)]], .016, mat('#a6cf5a', .8, coat=0, glow=.25), radii=lambda t: math.sin(pi * (t * .9 + .05)))
def i_tree(): cyl(.075, .36, matte('#8a5b3d'), z=-.5); leafy(0, 0, .1, .4, [('#5fb04f', '#86cd5c'), ('#54a34c', '#78c258')], 3, 20); [sph(.055, mat('#f0453a', .25), x, -.36, z) for x, z in ((-.18, .05), (.12, .22), (.16, -.06))]
def i_flower():
    tube([(0, .05, -.5), (.02, .05, 0)], .035, matte('#4d9a45')); put(sph(.13, matte('#5fb04f'), s=(1.2, .4, .55)), .15, .03, -.3, ry=-.5)
    for i in range(6): a = i * TAU / 6 + .3; put(sph(.165, mat('#ff6f8f', .5), s=(1, .5, .8)), math.cos(a) * .22, 0, .12 + math.sin(a) * .22, ry=-a)
    sph(.13, mat('#ffcf3f', .5), 0, -.06, .12, s=(1, .7, 1))
def i_window(): 
    box(.86, .1, .92, mat('#dc3b33', .3, coat=.6), z=-.46, r=.06); box(.68, .06, .74, mat('#8fd0fa', .3, glow=.25), y=-.04, z=-.37, r=.01); plate([(-.34, -.37), (.34, -.37), (.34, -.12), (.14, .06), (0, -.1), (-.16, .16), (-.34, -.08)], .03, mat('#ffffff', .6), b=.008, y=-.07); [box(w, .06, h, mat('#dc3b33', .3, coat=.6), z=z, y=-.09, r=.015) for w, h, z in ((.07, .74, -.37), (.7, .07, -.035))]
def i_door(): box(.7, .08, 1.0, mat('#7a452a', .4, coat=.4), z=-.5, r=.05); box(.54, .07, .88, mat('#e8963a', .4, coat=.4), y=-.04, z=-.5, r=.03); [box(.36, .04, .28, mat('#f6b25a', .4, coat=.4), y=-.085, z=z, r=.03) for z in (-.4, -.02)]; sph(.05, metal('#ffd45a', .2), .19, -.11, -.07)
def i_shade():
    n = 8; tube([(0, 0, .3), (0, 0, -.42), (.06, 0, -.5), (.15, 0, -.46)], .032, matte('#8a5b3d'), curve=True)
    for i in range(n): c = mat('#e2473d' if i % 2 else '#fff6e6', .5, coat=.2); a0 = i * TAU / n; v = []; f = []; [v.append((.52 * math.sin(e) * math.cos(a0 + j * TAU / n / 6), .52 * math.sin(e) * math.sin(a0 + j * TAU / n / 6), .46 * math.cos(e) - .04)) for e in [k * pi / 2.1 / 10 for k in range(11)] for j in range(7)]; [f.append((k * 7 + j, k * 7 + j + 1, k * 7 + j + 8, k * 7 + j + 7)) for k in range(10) for j in range(6)]; me = bpy.data.meshes.new('u'); me.from_pydata(v, [], f); o = _obj(me, c, 60); q = o.modifiers.new('s', 'SOLIDIFY'); q.thickness = .03
    sph(.05, metal('#ffc93a', .2), 0, 0, .44)
def i_wave(): # a life belt, as they hang at the bow
    tor(.33, .135, mat('#ffffff', .35, coat=.5)); [tor(.33, .14, mat('#e2352f', .35, coat=.5), arc=.62, ry=j * pi / 2) for j in range(4)]
def i_stove():
    for d, y, k, c, g in ((0, .06, 1.12, '#ff5a1f', .5), (0, -.02, .8, '#ff9d2a', .7), (0, -.1, .48, '#ffe27a', 1)): o = lathe(smooth([(0, 0), (.24, .06), (.33, .24), (.24, .5), (.1, .72), (0, .95)], 6), mat(c, .4, glow=g), y=y, z=-.52, s=(k, .4 * k, k)); 
def i_palm():
    f = lambda t: (-.12 + .22 * t * t, 0, -.52 + .72 * t); tube([f(i / 10) for i in range(11)], .062, matte('#b07a48'), radii=lambda t: 1.2 - .45 * t); g = [matte('#3fa65a'), matte('#63c466')]
    for i, a in enumerate((-.15, .55, 1.15, 1.95, 2.6, 3.3)): L_ = .5; pts = [(.1 + math.cos(a) * L_ * t, -.05 - .02 * (i % 2), .2 + math.sin(a) * L_ * t * .9 + .16 * t - .42 * t * t) for t in [k / 10 for k in range(11)]]; tube(pts, .095, g[i % 2], radii=lambda t: math.sin(pi * (.12 + .86 * t)))
    [sph(.08, matte('#7a4f30'), x, -.13, z) for x, z in ((.02, .16), (.17, .15))]
def i_castle(): castle(0, 0, .72); [put(o, z=-.5) for o in bpy.context.scene.objects if o.type in ('MESH', 'CURVE')]
def i_popcorn(): bucket(0, 0, -.5, .98)
def i_star():
    pts = [((.5 if i % 2 == 0 else .25) * math.sin(i * pi / 5), (.5 if i % 2 == 0 else .25) * math.cos(i * pi / 5)) for i in range(10)]; plate(pts, .24, mat('#ffc22e', .25, coat=.7), b=.07, z=-.03)
def i_end(): # a bench seen from the front, its last seat is lit and an arrow points at it
    w = matte('#c98a55'); box(1.06, .2, .09, w, z=-.27, r=.03); box(1.06, .07, .26, w, y=.12, z=-.12, r=.04); [box(.09, .2, .2, matte('#6e4a30'), x=x, z=-.46, r=.02) for x in (-.44, .44)]
    [box(.3, .2, .1, mat(c, .5), x=x, y=-.04, z=-.18, r=.045) for x, c in ((-.345, '#b9c4d6'), (0, '#b9c4d6'), (.345, '#ffb52e'))]; plate([(.345, -.02), (.6, .22), (.43, .22), (.43, .5), (.26, .5), (.26, .22), (.09, .22)], .12, mat('#ff7a2e', .35, coat=.5), b=.035, y=-.2)
def t_cat(): # asleep on a seat, which is taken by that: curled up, the head on its paws
    c, d, l = soft('#f0a04b'), soft('#d67d2c'), soft('#fff0dc'); ink = mat('#4a2a20', .4); z = .355
    sph(.3, c, .05, .02, z + .17, s=(1.16, .8, .68)); [put(sph(.1, d, s=(.34, 1.9, 1.5)), x, -.02, z + .285 - abs(x - .08) * .22, ry=(x - .08) * 1.1) for x in (-.05, .09, .23)]
    tube([(.33, .02, z + .1), (.36, -.16, z + .08), (.2, -.27, z + .07), (0, -.3, z + .065), (-.1, -.3, z + .07)], .062, c, curve=True, radii=lambda t: 1 - .2 * t); sph(.058, l, -.1, -.3, z + .07)
    h = (-.2, -.2, z + .2); sph(.185, c, *h, s=(1.1, .92, .92)); sph(.08, l, h[0], h[1] - .13, h[2] - .055, s=(1.25, .7, .75)); sph(.022, mat('#e8747a', .3, coat=.6), h[0], h[1] - .19, h[2] - .025, s=(1.3, .7, .8))
    for q in (-1, 1):
        o = lathe([(0, 0), (.075, 0), (.05, .07), (.012, .13), (0, .13)], c); put(o, s=(1, .6, 1)); put(o, h[0] + q * .115, h[1] - .01, h[2] + .1, ry=q * .32); o = lathe([(0, 0), (.045, 0), (.008, .08), (0, .08)], mat('#ffb3a8', .7)); put(o, s=(1, .4, 1)); put(o, h[0] + q * .117, h[1] - .045, h[2] + .115, ry=q * .32)
        tube([(h[0] + q * .085 + .042 * math.cos(t), h[1] - .165 + .02 * abs(math.cos(t)), h[2] + .02 - .026 * math.sin(t)) for t in [pi * k / 8 for k in range(9)]], .0085, ink); [tube([(h[0] + q * .1, h[1] - .15, h[2] - .05 + e), (h[0] + q * .22, h[1] - .13, h[2] - .055 + e * 2.2)], .0045, l) for e in (-.012, .014)]
        put(sph(.028, d, s=(.5, .5, 1.5)), h[0] + q * .05, h[1] - .115, h[2] + .125, rx=.5)
    put(sph(.028, d, s=(.5, .5, 1.7)), h[0], h[1] - .115, h[2] + .13, rx=.5)
def cactus():
    y = -.44; g = matte('#4fa65c'); rib = lambda a, z: 1 + .07 * math.cos(a * 9); lathe([(0, 0), (.13, 0), (.17, .2), (.19, .2), (.19, .27), (.15, .27), (0, .25)], mat('#d9693f', .4, coat=.4), y=y, z=.36); lathe(smooth([(.09, 0), (.15, .08), (.155, .25), (.1, .38), (0, .42)], 5), g, y=y, z=.6, rib=rib, seg=108)
    for k, z in ((-1, .74), (1, .8)): tube([(k * .1, y, z), (k * .235, y, z + .015), (k * .25, y, z + .15)], .052, g, curve=True)
    q = rnd(2); [tube([(p[0], p[1], p[2]), (p[0] * 1.22, p[1] - .035, p[2] + .01)], .005, matte('#fff6e0')) for p in [(.15 * math.sin(a), y - .15 * math.cos(a), z) for a in (-1, -.5, 0, .5, 1) for z in (.68, .78, .88)]]; [sph(.045, mat('#ff6f9a', .5), .05 * math.cos(a), y + .05 * math.sin(a) - .02, 1.03, s=(1, 1, .7)) for a in [k * TAU / 5 for k in range(5)]]; sph(.03, mat('#ffd23f', .5), 0, y - .03, 1.06)
def parrot():
    y = -.44; r, b, w = soft('#e8463a'), soft('#2f86d0'), soft('#fff6e8'); sph(.17, r, 0, y, .6, s=(.92, .85, 1.25)); sph(.14, r, 0, y - .03, .86); [put(sph(.13, b, s=(.4, .75, 1.35)), k * .155, y + .02, .58, ry=k * -.12) for k in (-1, 1)]; [put(sph(.08, soft('#ffcf3a'), s=(.45, .8, .9)), k * .165, y - .01, .7, ry=k * -.12) for k in (-1, 1)]
    for k in (-1, 1): sph(.062, w, k * .07, y - .125, .885, s=(1, .5, 1.05)); sph(.027, mat('#1c1420', .1, coat=1), k * .072, y - .158, .89); sph(.009, mat('#ffffff', .2, glow=1), k * .072 - .008, y - .182, .902); sph(.04, mat('#6a5a58', .5), k * .06, y - .1, .4, s=(1, 1.4, .7))
    tube([(0, y - .14, .87), (0, y - .22, .85), (0, y - .225, .785)], .045, mat('#ffb52e', .35, coat=.6), curve=True, radii=lambda t: 1.15 - .8 * t); [put(sph(.06, c, s=(.45, .5, 1.5)), d, y + .02, 1.0, ry=d * 5) for d, c in ((-.05, b), (0, r), (.05, soft('#ffcf3a')))]; [put(sph(.07, c, s=(.6, .4, 2)), d, y + .09, .36, ry=d * -2) for d, c in ((-.06, b), (.06, b), (0, r))]
def cake():
    y = -.44; lathe([(0, 0), (.1, 0), (.12, .02), (.29, .06), (.3, .08), (0, .08)], mat('#ffffff', .2, coat=.8), y=y, z=.4); lathe([(0, 0), (.225, 0), (.23, .02), (.23, .1), (.225, .12), (0, .12)], mat('#a8643a', .6), y=y, z=.48); lathe([(0, 0), (.23, 0), (.235, .02), (.23, .05), (0, .05)], mat('#ffe9d2', .5), y=y, z=.58); lathe([(0, 0), (.228, 0), (.228, .1), (0, .1)], mat('#a8643a', .6), y=y, z=.62)
    pk = mat('#ff9ab5', .3, coat=.5); lathe([(0, 0), (.24, 0), (.25, .04), (.22, .075), (0, .085)], pk, y=y, z=.71); [sph(.045, pk, .235 * math.sin(a), y - .235 * math.cos(a), .7 - .03 * (k % 3), s=(1, .6, 1.5)) for k, a in enumerate([j * TAU / 14 for j in range(14)])]; [sph(.045, mat('#fffaf2', .4), .16 * math.sin(a), y - .16 * math.cos(a), .81) for a in [j * TAU / 8 for j in range(8)]]; sph(.07, mat('#e2303a', .15, coat=1), 0, y, .86); tube([(0, y, .9), (.03, y, 1.0)], .009, matte('#5fa04c'))
def i_fish(): fish(.1, 0, 0, 1.0, '#ff8b2e', '#2f86d0')
def i_turtle(): turtle(0, .12, -.28, 1.05, .45)
def i_barn():
    r, w = mat('#d8463a', .4, coat=.4), mat('#fff6e6', .4, coat=.3); plate([(-.42, -.45), (.42, -.45), (.42, .12), (.3, .32), (0, .48), (-.3, .32), (-.42, .12)], .2, r, b=.02); [tube([a, b], .045, mat('#6a4a4a', .5)) for a, b in (((-.48, -.02, .08), (-.32, -.02, .34)), ((-.32, -.02, .34), (0, -.02, .52)), ((0, -.02, .52), (.32, -.02, .34)), ((.32, -.02, .34), (.48, -.02, .08)))]
    box(.44, .05, .48, w, y=-.11, z=-.45, r=.01); box(.36, .05, .41, r, y=-.13, z=-.45, r=.01); [put(box(.05, .03, .52, w, z=-.26, r=.01), 0, -.165, -.245, ry=k * .72) for k in (-1, 1)]; cyl(.085, .05, w, y=-.1, z=.2, rx=pi / 2)
def i_hay(): bale(0, 0, -.36, 1.0, .6, .66)
def i_chick():
    old = set(bpy.data.objects); chick(0, 0, 1.55); [put(o, z=-.47) for o in bpy.data.objects if o not in old]
def i_heart(): # gingerbread
    H = lambda k: [(.062 * k * 16 * math.sin(t) ** 3, .062 * k * (13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t))) for t in [j * TAU / 70 for j in range(70)]]; plate([(x, max(z, -.485)) for x, z in H(.52)], .16, mat('#b56c36', .55, coat=.2), b=.03); l = H(.42)
    [sph(.034, mat('#fffaf2', .4), x, -.1, z) for i, (x, z) in enumerate(l) if i % 4 == 3 and z > -.37]; plate([(x, z + .02) for x, z in H(.2)], .06, mat('#f04a5a', .35, coat=.5), b=.02, y=-.1)
def i_snowman():
    old = set(bpy.data.objects); snowman(0, 0, .56); [put(o, z=-.5) for o in bpy.data.objects if o not in old]
def i_books(): # four of them side by side, the last one leans
    for x, w, h, c, e in ((-.34, .21, .84, '#c9473f', 0), (-.12, .17, .7, '#e0a63a', 0), (.07, .2, .9, '#2f7f8f', 0), (.37, .19, .78, '#7a4f8f', -.2)): L_ = [box(w, .4, h, mat(c, .4, coat=.4), r=.03)] + [box(w + .006, .41, .06, mat('#ffe39a', .4), z=h * k, r=.005) for k in (.14, .78)]; [put(o, x, 0, -.45, ry=e) for o in L_]
def i_lamp(): G = metal('#ffc13a', .2); lathe([(0, 0), (.26, 0), (.25, .05), (.05, .1), (0, .1)], G, z=-.5); cyl(.035, .6, G, z=-.45); lathe([(.17, .42), (.4, 0), (.38, 0), (.15, .42)], mat('#ffd98a', .6, glow=.45), z=.05, close=False); sph(.13, mat('#fff6d8', .4, glow=1.2), 0, 0, .1)
def i_balloon(): [balloon(x, y, z, .24, c, (0, 0, -.62)) for x, y, z, c in ((-.25, 0, .12, '#ff5a5f'), (.25, 0, .16, '#3fa0e8'), (0, -.08, .3, '#ffc93a'))]
def i_ball(): ball(0, 0, 0, .46, ['#3fa0e8', '#fff6e6', '#ff5a5f', '#ffc93a'], .4)
def i_blossom():
    for k in range(5): a = k * TAU / 5; sph(.23, mat('#ff9cc0', .45, coat=.3), math.sin(a) * .25, 0, math.cos(a) * .25, s=(.95, .32, 1.2), ry=a)
    sph(.12, mat('#e8447a', .4, coat=.3), 0, -.05, 0, s=(1, .6, 1)); [sph(.035, mat('#ffd84a', .4), math.sin(a) * .17, -.12, math.cos(a) * .17) for a in [k * TAU / 7 for k in range(7)]]
def i_lantern(): lantern(0, 0, -.38, 1.12)
def i_hat(): # somebody with something on their head
    lathe([(a * .92, b * .92) for a, b in smooth([(0, .5), (.2, .5), (.27, .44), (.3, .1), (.34, .03), (.52, .0), (.55, -.03), (.52, -.05), (.3, -.03), (0, -.03)], 4)], mat('#7a4aa8', .7, sheen=.4), z=-.2); cyl(.29, .12, mat('#ffc23a', .5), z=-.16, r2=.281)
def i_glasses(): m = mat('#d9365a', .25, coat=.8); [tor(.2, .05, m, k * .26, 0, 0) for k in (-1, 1)]; [cyl(.19, .02, mat('#bfe6ff', .1, coat=1), x=k * .26, y=.01, rx=pi / 2, b=.005) for k in (-1, 1)]; tube([(-.08, 0, .05), (0, -.02, .1), (.08, 0, .05)], .04, m, curve=True); [tube([(k * .45, 0, .06), (k * .56, .05, .1)], .045, m) for k in (-1, 1)]
def i_beard(): # a moustache over a beard
    m = mat('#8a5230', .6, coat=.15); b = mat('#a8683c', .7, coat=.1); [tube([(0, -.14, .2), (k * .16, -.2, .16), (k * .34, -.14, .13), (k * .48, -.06, .27)], .12, m, curve=True, radii=lambda t: 1.1 - .85 * t) for k in (-1, 1)]
    sph(.4, b, 0, 0, -.12, s=(1, .5, .95)); [tube([(x, -.16, -.02), (x * .85, -.2, -.25), (x * .5, -.12, -.5 + abs(x) * .5)], .075, b, curve=True, radii=lambda t: 1.1 - .7 * t) for x in (-.3, -.18, -.06, .06, .18, .3)]
def i_globe():
    old = set(bpy.data.objects); globe(0, 0, .66); [put(o, z=-.5) for o in bpy.data.objects if o not in old]
def peg(x, y, c, s=1): m = mat(c, .3, coat=.6); lathe(smooth([(0, 0), (.17, 0), (.18, .04), (.13, .16), (.085, .34), (.1, .38), (0, .4)], 5), m, x=x, y=y, z=-.45, s=s); sph(.135 * s, m, x, y, -.45 + .5 * s)
def i_two(): peg(-.32, .1, '#4a9fdc', .95); peg(.32, .1, '#4a9fdc', .95); peg(0, -.1, '#ffb52e', 1.2)
def i_alone():
    peg(-.08, 0, '#ffb52e', 1.3)
    for x, z, k in ((.2, .18, .7), (.38, .38, 1)): tube([(x - .1 * k, -.1, z + .1 * k), (x + .1 * k, -.1, z + .1 * k), (x - .1 * k, -.1, z - .1 * k), (x + .1 * k, -.1, z - .1 * k)], .032 * k, mat('#6a5acd', .4))
def p_tip(): 
    m = metal('#ffc93a', .2); lathe(smooth([(0, .3), (.06, .3), (.1, .24), (.13, .05), (.24, -.12), (.26, -.18), (0, -.18)], 6), m, z=-.06, s=1.5); sph(.1, mat('#d9433c', .3, coat=.6), 0, -.05, -.38); tor(.065, .024, m, 0, 0, .43)
def p_flowers():
    q = rnd(3); lathe([(.02, -.62), (.06, -.6), (.3, 0), (.36, .08), (.3, .04), (0, -.4)], mat('#fff0dc', .7), rib=lambda a, z: 1 + .06 * math.sin(a * 10), close=False); 
    for i, (x, y, z, c) in enumerate(((-.2, -.12, .16, '#ff6f8f'), (.06, -.22, .12, '#ffcf3f'), (.25, -.05, .2, '#b98cf2'), (-.06, 0, .34, '#ff8a4a'), (.16, .02, .4, '#ff6f8f'), (-.27, .05, .32, '#ffffff'))):
        [put(sph(.085, mat(c, .55), s=(1, .5, .8)), x + math.cos(a) * .1, y - .05, z + math.sin(a) * .1, ry=-a) for a in [k * TAU / 6 for k in range(6)]]; sph(.058, mat('#ffe27a' if c != '#ffcf3f' else '#c9762a', .5), x, y - .1, z)
    [put(sph(.1, matte('#5fb04f'), s=(.5, .3, 1.4)), x, -.02, z, ry=r) for x, z, r in ((-.33, .1, -.8), (.36, .1, .8), (.02, .5, 0))]; [put(sph(.075, mat('#e0483f', .4), s=(1.3, .6, .8)), k * .08, -.16, -.3, ry=k * .4) for k in (-1, 1)]; sph(.045, mat('#e0483f', .4), 0, -.2, -.3)
THINGS = dict(dog=(dog, 1), horn=(horn, 1), cheese=(cheese, 1), tree=(i_tree, 0), flower=(i_flower, 0), window=(i_window, 0), door=(i_door, 0), shade=(i_shade, 0), wave=(i_wave, 0), stove=(i_stove, 0), two=(i_two, 0), alone=(i_alone, 0), palm=(i_palm, 0), castle=(i_castle, 0), popcorn=(i_popcorn, 0), star=(i_star, 0), end=(i_end, 0), cat=(t_cat, 1), cactus=(cactus, 1), parrot=(parrot, 1), cake=(cake, 1), fish=(i_fish, 0), turtle=(i_turtle, 0), barn=(i_barn, 0), hay=(i_hay, 0), chick=(i_chick, 0), heart=(i_heart, 0), snowman=(i_snowman, 0), books=(i_books, 0), lamp=(i_lamp, 0), globe=(i_globe, 0), balloon=(i_balloon, 0), ball=(i_ball, 0), blossom=(i_blossom, 0), lantern=(i_lantern, 0), hat=(i_hat, 0), glasses=(i_glasses, 0), beard=(i_beard, 0), tip=(p_tip, 0), bouquet=(p_flowers, 0))
