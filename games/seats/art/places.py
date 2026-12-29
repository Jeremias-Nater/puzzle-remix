# The four places, their benches, and small things. Rows of benches stand at y = 0, ROW and 2 * ROW; the guests wait in front, y < -2.5.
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
PLACES = dict(garden=garden, cabin=cabin, ship=ship, inn=inn)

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
THINGS = dict(dog=(dog, 1), horn=(horn, 1), cheese=(cheese, 1), tree=(i_tree, 0), flower=(i_flower, 0), window=(i_window, 0), door=(i_door, 0), shade=(i_shade, 0), wave=(i_wave, 0), stove=(i_stove, 0), two=(i_two, 0), alone=(i_alone, 0), tip=(p_tip, 0), bouquet=(p_flowers, 0))
