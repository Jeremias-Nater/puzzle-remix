# Draws the landscapes behind the tiles: python land.py <folder> <share of the full size> [names...]   All our own scenes. The eye stands at x = 0, y = 0 and looks along +y; z is up; a unit is about a metre.
import sys, os, math, random, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh; from mathutils import Vector, Matrix, noise; import kitb; from kitb import lin, pi, TAU, smooth; from render import begin, shoot
W, H = 960, 2080
L = {}; R = random.Random(1)
def land(f): L[f.__name__] = f; return f
hazy = {'c': '#cfe6fb', 'a': 60, 'b': 420, 'm': .8}; _m = {}
def paint(c=None, rough=.75, coat=0, glow=0, bump=None, sss=0, metal=0, haze=1): # a colour that fades into the air far away; None: the colours painted on the mesh
    key = (c, rough, coat, glow, bump, sss, metal, haze)
    if key in _m: return _m[key]
    m = bpy.data.materials.new('p'); m.use_nodes = True; t = m.node_tree; N = t.nodes; b = N['Principled BSDF']; i = b.inputs; i['Roughness'].default_value = rough; i['Coat Weight'].default_value = coat; i['Metallic'].default_value = metal
    if c: i['Base Color'].default_value = lin(c)
    else: a = N.new('ShaderNodeVertexColor'); a.layer_name = 'Col'; t.links.new(a.outputs[0], i['Base Color'])
    if glow: i['Emission Color'].default_value = lin(c); i['Emission Strength'].default_value = glow
    if sss: i['Subsurface Weight'].default_value = sss; i['Subsurface Radius'].default_value = (1, 1, 1); i['Subsurface Scale'].default_value = 1
    if bump: n = N.new('ShaderNodeTexNoise'); n.inputs['Scale'].default_value = bump[0]; n.inputs['Detail'].default_value = 5; q = N.new('ShaderNodeBump'); q.inputs['Strength'].default_value = bump[1]; q.inputs['Distance'].default_value = bump[2] if len(bump) > 2 else .3; g = N.new('ShaderNodeNewGeometry'); t.links.new(g.outputs['Position'], n.inputs['Vector']); t.links.new(n.outputs[0], q.inputs['Height']); t.links.new(q.outputs[0], i['Normal'])
    if haze:
        d = N.new('ShaderNodeCameraData'); r = N.new('ShaderNodeMapRange'); r.inputs[1].default_value = hazy['a']; r.inputs[2].default_value = hazy['b']; r.inputs[4].default_value = hazy['m'] * haze; r.interpolation_type = 'SMOOTHSTEP'; e = N.new('ShaderNodeEmission'); e.inputs[0].default_value = lin(hazy['c']); x = N.new('ShaderNodeMixShader'); o = N['Material Output']
        t.links.new(d.outputs['View Distance'], r.inputs[0]); t.links.new(r.outputs[0], x.inputs[0]); t.links.new(b.outputs[0], x.inputs[1]); t.links.new(e.outputs[0], x.inputs[2]); t.links.new(x.outputs[0], o.inputs[0])
    _m[key] = m; return m
def mix(a, b, t): t = max(0, min(1, t)); a, b = [lin(q) if isinstance(q, str) else q for q in (a, b)]; return tuple(a[i] + (b[i] - a[i]) * t for i in range(4))
def sm(a, b, x): t = max(0, min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t)
def fb(x, y, s=1, o=4, z=0): return noise.fractal(Vector((x / s, y / s, z)), 1, 2, o, noise_basis='PERLIN_ORIGINAL')
def add(me, m, at=None): o = bpy.data.objects.new('o', me); bpy.context.collection.objects.link(o); m and me.materials.append(m); o.matrix_world = at or Matrix(); return o
def again(o, x, y, z, s=1, r=0): # another one of the same: costs nothing
    out = []
    for p in (o if isinstance(o, list) else [o]):
        q = bpy.data.objects.new('i', p.data); bpy.context.collection.objects.link(q); q.matrix_world = Matrix.Translation((x, y, z)) @ Matrix.Rotation(r, 4, 'Z') @ Matrix.Scale(s, 4) @ p.matrix_world; out.append(q)
        for mo in p.modifiers: n = q.modifiers.new(mo.name, mo.type); [setattr(n, a, getattr(mo, a)) for a in ('width', 'segments', 'levels', 'render_levels') if hasattr(mo, a)]
    return out
def mould(f): # builds a model once, out of sight; again() puts copies of it
    old = set(bpy.data.objects); f(); l = [o for o in bpy.data.objects if o not in old]; bpy.context.view_layer.update(); 
    for o in l: o.hide_render = True
    return l
def ground(h, col, m=None, y0=8, y1=460, nx=260, ny=420, wide=.42, extra=8, mid=lambda y: 0): # mid: the middle of the grid, to run along a steep edge
    v, f, c = [], [], []
    for j in range(ny + 1):
        y = y0 * (y1 / y0) ** (j / ny); w = wide * y + extra
        for i in range(nx + 1): x = mid(y) + (i / nx * 2 - 1) * w; z = h(x, y); v.append((x, y, z))
    n = nx + 1; f = [(j * n + i, j * n + i + 1, (j + 1) * n + i + 1, (j + 1) * n + i) for j in range(ny) for i in range(nx)]; me = bpy.data.meshes.new('g'); me.from_pydata(v, [], f); me.polygons.foreach_set('use_smooth', [True] * len(f)); me.update(); a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', [q for p, vn in zip(v, me.vertices) for q in col(*p, vn.normal.z)]); return add(me, m or paint(None, .85))
def blob(r, m, n=3, rough=.25, freq=1.4, seed=0, s=(1, 1, 1), at=(0, 0, 0)): # a soft lump: bushes, rocks, crowns of trees
    b = bmesh.new(); bmesh.ops.create_icosphere(b, subdivisions=n, radius=1)
    for v in b.verts: k = 1 + rough * noise.noise(v.co * freq + Vector((seed * 7.3, seed * 3.1, 0))) + rough * .5 * noise.noise(v.co * freq * 2.7 + Vector((seed, 9, 0))); v.co = Vector((v.co.x * k * r * s[0] + at[0], v.co.y * k * r * s[1] + at[1], v.co.z * k * r * s[2] + at[2]))
    me = bpy.data.meshes.new('b'); b.to_mesh(me); b.free(); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); return add(me, m)
def cone(r0, r1, h, m, z=0, x=0, y=0, seg=16, soft=True):
    b = bmesh.new(); bmesh.ops.create_cone(b, cap_ends=True, segments=seg, radius1=r0, radius2=max(r1, .001), depth=h); bmesh.ops.translate(b, vec=(x, y, z + h / 2), verts=b.verts); me = bpy.data.meshes.new('c'); b.to_mesh(me); b.free(); o = add(me, m)
    if soft: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.set_sharp_from_angle(angle=.9)
    return o
def cube(w, d, h, m, x=0, y=0, z=0, r=.08, rz=0):
    b = bmesh.new(); bmesh.ops.create_cube(b, size=1); bmesh.ops.scale(b, vec=(w, d, h), verts=b.verts); bmesh.ops.translate(b, vec=(0, 0, h / 2), verts=b.verts); me = bpy.data.meshes.new('q'); b.to_mesh(me); b.free(); o = add(me, m, Matrix.Translation((x, y, z)) @ Matrix.Rotation(rz, 4, 'Z'))
    if r: q = o.modifiers.new('b', 'BEVEL'); q.width = r; q.segments = 2
    return o
def prism(w, d, h, m, x=0, y=0, z=0, hip=0): # a roof along x
    b = bmesh.new(); p = [b.verts.new(q) for q in ((-w / 2, -d / 2, 0), (w / 2, -d / 2, 0), (w / 2, d / 2, 0), (-w / 2, d / 2, 0), (-w / 2 + hip, 0, h), (w / 2 - hip, 0, h))]; [b.faces.new([p[i] for i in f]) for f in ((0, 1, 5, 4), (2, 3, 4, 5), (1, 2, 5), (3, 0, 4), (3, 2, 1, 0))]; me = bpy.data.meshes.new('r'); b.to_mesh(me); b.free(); o = add(me, m, Matrix.Translation((x, y, z))); q = o.modifiers.new('b', 'BEVEL'); q.width = .07; q.segments = 2; return o
def tree(c1, c2, trunk='#7a5236', seed=0, h=5, spread=1): # a leafy one
    def f():
        q = random.Random(seed); cone(.32, .2, h * .55, paint(trunk), z=-.3); A, B = paint(c1, .8, bump=(3.2, .9, .35), sss=.0), paint(c2, .8, bump=(3.2, .9, .35))
        for i in range(9): a = i * 2.4; r = 1.35 * spread * math.sqrt(i / 9); blob(q.uniform(.95, 1.35), B if i % 3 else A, 4, .38, 2.2, i + seed, (1, 1, .85), (r * math.cos(a), r * math.sin(a), h * .62 + (1.7 - r) * .75 + q.uniform(-.2, .3)))
    return mould(f)
def fir(c, seed=0, snow=None, n=6):
    def f():
        q = random.Random(seed); cone(.22, .16, 1.4, paint('#6b4630'), z=-.4); m = paint(c, .8, bump=(4, .6, .2)); S = snow and paint(snow, .6, bump=(3, .4, .15))
        for i in range(n):
            t = i / n; r = 1.75 * (1 - t) ** .85 + .28; z = .7 + t * 5.0; k = 22; b = bmesh.new(); rings = []
            for a, (rr, zz) in enumerate(((1, 0), (.72, .42), (.36, 1.0), (.02, 1.75))): rings.append([b.verts.new((r * rr * (1 + (.13 if a == 0 else .05) * (-1) ** j + q.uniform(-.05, .05)) * math.cos(j * TAU / k), r * rr * (1 + (.13 if a == 0 else .05) * (-1) ** j + q.uniform(-.05, .05)) * math.sin(j * TAU / k), z + zz - (.14 * (j % 2 == 0) if a == 0 else 0))) for j in range(k)])
            [b.faces.new((A[j], A[(j + 1) % k], B[(j + 1) % k], B[j])) for A, B in zip(rings, rings[1:]) for j in range(k)]; b.faces.new(rings[0][::-1]); me = bpy.data.meshes.new('f'); b.to_mesh(me); b.free(); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); o = add(me, m)
            if S: p = again(o, 0, 0, z * .0 + .13, 1)[0]; p.data = o.data.copy(); p.data.materials.clear(); p.data.materials.append(S); [setattr(v, 'co', Vector((v.co.x * .86, v.co.y * .86, v.co.z + .05))) for v in p.data.vertices]
    return mould(f)
def cypress(seed=0): return mould(lambda: (cone(.12, .1, .8, paint('#6b4630'), z=-.2), blob(1, paint('#2f6b3a', .85, bump=(3, .9, .3)), 4, .22, 2.5, seed, (.62, .62, 3.0), (0, 0, 3.2))))
def palm(seed=0):
    def f():
        q = random.Random(seed); T = paint('#a97b4f', .8, bump=(5, .5, .1)); pts = [(math.sin(t * 1.2) * 1.3, 0, t * 6) for t in [i / 14 for i in range(15)]]; kitb.tube(pts, .2, T, radii=lambda t: 1.25 - .5 * t); top = Vector(pts[-1]); G = [paint('#3fa34a', .55), paint('#58bd4c', .55)]
        for i in range(11):
            a = i * TAU / 11 + q.uniform(-.15, .15); l = q.uniform(2.5, 3.2); up = q.uniform(.15, .75); b = bmesh.new(); n = 14; g = []
            for j in range(n + 1): t = j / n; w = .52 * math.sin(pi * min(.99, t * .9 + .08)) ** .7; r = l * t; z = up * 1.8 * t - 1.9 * t * t; c, s = math.cos(a), math.sin(a); g.append([b.verts.new((c * r - s * u * w, s * r + c * u * w, z - abs(u) * w * .7)) for u in (-1, 0, 1)])
            for j in range(n):
                for k in (0, 1):
                    if j % 2 or True: b.faces.new((g[j][k], g[j][k + 1], g[j + 1][k + 1], g[j + 1][k]))
            me = bpy.data.meshes.new('l'); b.to_mesh(me); b.free(); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); o = add(me, G[i % 2], Matrix.Translation(top)); sfy = o.modifiers.new('t', 'SOLIDIFY'); sfy.thickness = .05
        [blob(.2, paint('#7a4a28'), 2, .1, at=(top.x + .22 * math.cos(a), .22 * math.sin(a), top.z - .2)) for a in (0, 2, 4)]
    return mould(f)
def house(w, d, h, wall, roof, lit=None, seed=0, door='#8a5230', chimney=True):
    def f():
        q = random.Random(seed); cube(w, d, h, paint(wall, .8, bump=(2, .15, .1)), r=.05); prism(w + .6, d + .7, h * .75, paint(roof, .7, bump=(3, .4, .12)), z=h - .05); G = paint(lit, .4, glow=2.2) if lit else paint('#4f7fa8', .15, coat=.6); F = paint('#fff7ea')
        for x in [(-.5 + (i + .5) / max(2, round(w / 1.5))) * w for i in range(max(2, round(w / 1.5)))]:
            for z in ([h * .45] if h < 3.4 else [h * .24, h * .66]): cube(.74, .1, .94, F, x, -d / 2 - .02, z - .1, .02); cube(.56, .12, .74, G, x, -d / 2 - .04, z, .01)
        cube(.75, .12, 1.35, paint(door), 0 if w < 4 else w * .02, -d / 2 - .06, 0, .02)
        for z in (h * .45,): cube(.12, .56, .74, G, -w / 2 - .02, 0, z, .01); cube(.12, .56, .74, G, w / 2 + .02, 0, z, .01)
        if chimney: cube(.5, .5, 1.3, paint('#b5684a'), w * .28, d * .12, h + h * .28, .03)
    return mould(f)
def cloud(x, y, z, s, seed=0, c='#ffffff', n=16, flat=.55, glow=.0):
    q = random.Random(seed); mb = bpy.data.metaballs.new('m'); mb.resolution = mb.render_resolution = .09; mb.threshold = .32; o = bpy.data.objects.new('m', mb); bpy.context.collection.objects.link(o)
    for i in range(n): u = q.uniform(-1, 1); e = mb.elements.new(); r = (1 - abs(u) ** 1.6) * .62 + .3; e.co = (u * 2.3, q.uniform(-.5, .5), q.uniform(0, .95) * (1 - abs(u)) + r * .3); e.radius = r * q.uniform(.9, 1.35)
    bpy.context.view_layer.update(); me = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(o); me.materials.clear()
    for v in me.vertices: d = noise.noise(v.co * 1.5 + Vector((seed, 0, 0))) * .2 + noise.noise(v.co * 3.6) * .1; v.co += v.normal * d; v.co.z = v.co.z * flat * 1.6 if v.co.z > 0 else v.co.z * .35
    me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); o = add(me, paint(c, 1, glow=glow, haze=.35), Matrix.Translation((x, y, z)) @ Matrix.Rotation(q.uniform(-.3, .3), 4, 'Z') @ Matrix.Scale(s, 4)); w = o.modifiers.new('r', 'REMESH'); w.mode = 'VOXEL'; w.voxel_size = .05; w.use_smooth_shade = True; w = o.modifiers.new('s', 'SMOOTH'); w.factor = .5; w.iterations = 6; return o
def water(z, deep, light, m=.02, wave=(.35, .25), y1=600, far=None): # colour goes from light (near the eye) to deep
    b = bmesh.new(); b.faces.new([b.verts.new(p) for p in ((-400, 2, z), (400, 2, z), (400, y1, z), (-400, y1, z))]); me = bpy.data.meshes.new('w'); b.to_mesh(me); b.free(); w = paint(deep, .08, coat=.3, bump=(wave[0], wave[1], .5), haze=.9).copy(); t = w.node_tree; N = t.nodes; g = N.new('ShaderNodeNewGeometry'); s = N.new('ShaderNodeSeparateXYZ'); r = N.new('ShaderNodeMapRange'); r.inputs[1].default_value = 15; r.inputs[2].default_value = far or 130; x = N.new('ShaderNodeValToRGB'); x.color_ramp.elements[0].color = lin(light); x.color_ramp.elements[1].color = lin(deep)
    t.links.new(g.outputs['Position'], s.inputs[0]); t.links.new(s.outputs[1], r.inputs[0]); t.links.new(r.outputs[0], x.inputs[0]); t.links.new(x.outputs[0], N['Principled BSDF'].inputs['Base Color']); N['Principled BSDF'].inputs['Specular IOR Level'].default_value = .35; return add(me, w)
def foam(shore, reach=1.6, n=9, y0=12, y1=130): # lace of foam that thins out from the shore: white with holes, in three waves
    nx, ny = 150, 900; v, f, al = [], [], []
    for j in range(ny + 1):
        y = y0 * (y1 / y0) ** (j / ny)
        for i in range(nx + 1):
            o = i / nx * n - .8; x = shore(y) - o; v.append((x, y, .03)); q = 0; wob = 1.3 * fb(0, y, 7, 3) + .5 * fb(x, y, 2.2, 3, 4); lace = 1 - abs(fb(x, y, .75 + .012 * y, 3, 1)) * 5
            for k, (p, w) in enumerate(((reach, .9), (reach + 2.2, .6), (reach + 4.6, .42))): d = o - p - wob * (1 + .35 * k); q = max(q, (sm(-.12, .05, d + .1) * sm(w * .5, 0, d)) * (1 - .22 * k) * sm(-.35, .15, fb(0, y, 9, 2, k * 7) + .28), sm(0, .1, -d + .02) * 0 + sm(-w * 2.6, 0, d) * sm(.05, -.05, d) * max(0, lace) * .8 * (1 - .25 * k))
            al.append(min(1, q) * sm(n - .8, n - 2.5, o))
    m = nx + 1; f = [(j * m + i, (j + 1) * m + i, (j + 1) * m + i + 1, j * m + i + 1) for j in range(ny) for i in range(nx)]; me = bpy.data.meshes.new('f'); me.from_pydata(v, [], f); me.update(); a = me.color_attributes.new('Foam', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', [q for t in al for q in (t, t, t, 1)])
    w = paint('#ffffff', .7, glow=.12).copy(); t = w.node_tree; c = t.nodes.new('ShaderNodeVertexColor'); c.layer_name = 'Foam'; t.links.new(c.outputs[0], t.nodes['Principled BSDF'].inputs['Alpha']); return add(me, w)
def sky(top, mid, low, power=1.0, stars=False): # what is seen, and what lights the scene
    t = bpy.context.scene.world.node_tree; N = t.nodes; c = N.new('ShaderNodeTexCoord'); s = N.new('ShaderNodeSeparateXYZ'); r = N.new('ShaderNodeValToRGB'); e = r.color_ramp.elements; e[0].position = 0; e[0].color = lin(low); e[1].position = .62; e[1].color = lin(top); x = e.new(.2); x.color = lin(mid); r.color_ramp.interpolation = 'EASE'; b = N['Background']; b.inputs[1].default_value = power
    t.links.new(c.outputs['Generated'], s.inputs[0]); t.links.new(s.outputs[2], r.inputs[0]); t.links.new(r.outputs[0], b.inputs[0])
def sun(power, color, az, el, soft=.05): l = bpy.data.lights.new('s', 'SUN'); l.energy = power; l.color = lin(color)[:3]; l.angle = soft; o = bpy.data.objects.new('s', l); bpy.context.collection.objects.link(o); d = Vector((math.sin(az) * math.cos(el), math.cos(az) * math.cos(el), math.sin(el))); o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler() # az: 0 is straight ahead, behind the scene
def eye(z=13, pitch=-4, fov=54): c = bpy.data.cameras.new('c'); c.sensor_fit = 'VERTICAL'; c.angle = math.radians(fov); c.clip_end = 3000; o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o); o.location = (0, 0, z); o.rotation_euler = (pi / 2 + math.radians(pitch), 0, 0); bpy.context.scene.camera = o
def haze(c, a, b, m=.8): hazy.update(c=c, a=a, b=b, m=m)
def scatter(n, h, ok, kinds, seed=0, y0=18, y1=200, size=(.8, 1.3), gap=2.2, sink=.15): # plants on the ground, where ok(x, y, z) says so
    q = random.Random(seed); at = []
    for _ in range(n * 30):
        if len(at) >= n: break
        y = y0 * (y1 / y0) ** q.random(); x = q.uniform(-1, 1) * (.33 * y + 4); z = h(x, y)
        if not ok(x, y, z) or any((x - a) ** 2 + (y - b) ** 2 < gap * gap for a, b in at): continue
        at.append((x, y)); again(q.choice(kinds), x, y, z - sink, q.uniform(*size), q.uniform(0, TAU))
def mountain(x, y, w, h, c, snow=None, seed=0, line=.55, rough=1, m=None): # a peak, w wide at the foot
    n = 110; v = []; 
    for j in range(n + 1):
        for i in range(n + 1): u, t = i / n * 2 - 1, j / n * 2 - 1; r = math.hypot(u, t); e = max(0, 1 - r); k = e ** 1.15 * (1 + .0 * u); rg = 1 - abs(fb(u * 2.4 + seed, t * 2.4, 1, 5)) * 1.1; z = h * (k * (.62 + .5 * rg * rough) + .1 * fb(u * 6 + seed, t * 6, 1, 4) * sm(0, .3, e)); v.append((x + u * w / 2, y + t * w / 2, z - .02 * h))
    f = [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)]; me = bpy.data.meshes.new('m'); me.from_pydata(v, [], f); me.polygons.foreach_set('use_smooth', [True] * len(f)); me.update(); a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); c0, c1 = c; out = []
    for p, vn in zip(v, me.vertices):
        q = mix(c0, c1, .5 + fb(p[0], p[1], w * .06) * 1.2); 
        if snow: q = mix(q, snow, sm(line - .06, line + .06, p[2] / h + .22 * fb(p[0], p[1], w * .05) + (vn.normal.z - .6) * .35))
        out += q
    a.data.foreach_set('color', out); return add(me, m or paint(None, .85, bump=(.25, .3, 1)))
def boat(hull, sail):
    def f():
        kitb.plate([(-1.5, .55), (1.7, .6), (1.15, -.15), (-1.2, -.15)], .9, paint(hull, .4), .12); cone(.05, .04, 3.4, paint('#8a5a35'), z=.4); 
        for s in (1, -1): b = bmesh.new(); b.faces.new([b.verts.new(p) for p in ((s * .1, 0, 3.6), (s * .1, .02, .9), (s * 1.45, .1, .9))]); me = bpy.data.meshes.new('s'); b.to_mesh(me); b.free(); add(me, paint(sail if s > 0 else '#ffffff', .8))
    return mould(f)
def hotair(a, b):
    def f():
        def d(p): [p.rect(i / 14, 0, 1 / 14 + .002, p.h, [a, b][i % 2]) for i in range(14)]
        o = kitb.lathe(smooth([(.5, 0), (.9, .5), (2.0, 1.9), (2.35, 3.1), (1.95, 4.3), (1.0, 5.0), (0, 5.15)], 7), None, wrap=kitb.tex(d), rib=lambda a, z: 1 + .03 * abs(math.cos(a * 7)), sm=80); cube(.8, .8, .7, paint('#a8713f', .8), 0, 0, -1.7, .1); [kitb.tube([(x * .48, y * .48, .05), (x * .36, y * .36, -1.0)], .025, paint('#6b4630')) for x in (-1, 1) for y in (-1, 1)]
    return mould(f)
def bushes(h, ok, cols, n, seed, y0=16, y1=70, size=(.5, 1.1)): scatter(n, h, ok, [mould(lambda c=c, i=i: blob(1, paint(c, .85, bump=(3, 1, .3)), 3, .4, 2, i, (1.15, 1, .75), (0, 0, .35))) for i, c in enumerate(cols)], seed, y0, y1, size, 1.0)
def flowers(h, ok, cols, n, seed, y0=15, y1=46, size=(.8, 1.4)):
    k = [mould(lambda c=c: (kitb.tube([(0, 0, 0), (0, 0, .42)], .03, paint('#3f8f3a')), [blob(.13, paint(c, .6), 1, .05, at=(.13 * math.cos(a), .13 * math.sin(a), .46)) for a in [i * TAU / 5 for i in range(5)]], blob(.1, paint('#ffd84a', .6), 1, 0, at=(0, 0, .52)))) for c in cols]; scatter(n, h, ok, k, seed, y0, y1, size, .35, 0)

GRASS, GRASS2 = '#79c14a', '#4f9e3c'
@land
def coast():
    haze('#bfe2fa', 70, 420, .75); sky('#1f86e6', '#6fbdf6', '#d3eefc', .9); sun(3.6, '#fff0d2', -2.2, .75); eye(17, -7)
    shore = lambda y: 1.5 - .02 * y + 7 * math.sin(y * .045 + .6) * sm(18, 60, y)
    def h(x, y): d = x - shore(y); e = d - .3 + 1.1 * fb(x, y, 5, 4, 2); c = (.55 * sm(0, 1.6, e) + .45 * sm(1.2, 3.4, e + .5 * fb(x, y, 2.5, 3, 7))) * (4.5 + 5.5 * sm(30, 110, y) + 1.2 * fb(x, y, 14)); return -1.6 + 1.9 * sm(-7, 0, d) + c + .25 * fb(x, y, 3) * sm(0, 3, d)
    def col(x, y, z, n): g = mix(GRASS2, GRASS, .5 + fb(x, y, 9) * 1.3); r = mix('#c98a55', '#e6b780', .5 + .5 * math.sin(z * 2.6 + fb(x, y, 14) * 1.5)); s = mix('#f4dca6', '#ffeec6', .5 + fb(x, y, 3)); q = mix(r, g, sm(.62, .8, n)); return mix(s, q, sm(.6, 1.3, z))
    ground(h, col, paint(None, .85, bump=(1.2, .35, .25)), mid=shore, wide=.55); water(0, '#1568b8', '#35c6cf', wave=(.45, .3), far=90); foam(shore, 1.6)
    def light(): cone(1.5, 1.05, 3, paint('#ffffff'), 0); cone(1.05 * 1.0, .95, 2, paint('#e8404a'), 3); cone(.95, .85, 2, paint('#ffffff'), 5); cone(.85, .78, 1.6, paint('#e8404a'), 7); cone(1.15, 1.15, .25, paint('#39424f'), 8.6); cone(.6, .6, 1.2, paint('#ffe9a0', glow=.8), 8.8); cone(1.0, .05, 1.0, paint('#e8404a'), 10)
    lh = mould(light); y = 74; x = shore(y) + 6.5; again(lh, x, y, h(x, y) - .2, 1.35); hs = house(4.4, 3.4, 2.6, '#fff6e6', '#e2604a'); again(hs, x + 5.6, y - 4, h(x + 5.6, y - 4) - .3, 1.1, .25)
    t = [tree('#5cb244', '#3f9238', seed=i) for i in range(3)]; scatter(46, h, lambda x, y, z: x - shore(y) > 4 and z > 2 and not (66 < y < 80 and x < shore(y) + 15), t, 3, 24, 200, (.5, .85), 3); bushes(h, lambda x, y, z: x - shore(y) > 2.8 and z > 2.5, ['#4f9e3c', '#6cb746', '#3f8a38'], 60, 4); flowers(h, lambda x, y, z: x - shore(y) > 3 and z > 2, ['#ff6fa0', '#ffffff', '#ffb13d'], 90, 5)
    b = boat('#e8404a', '#ffdf8a'); again(b, -8.5, 62, 0, 1.3, .3); again(boat('#2f6fc0', '#ff9c5a'), -17, 98, 0, 1.4, -.3); [blob(1, paint('#b98a62', .9, bump=(1.5, .6, .3)), 3, .45, 1.6, i, (s, s, s * .8), (x, y, 0)) for i, (x, y, s) in enumerate(((-5, 33, 1.0), (-6.4, 34, .6), (-3.6, 52, 1.3), (-9, 120, 5), (-22, 170, 9)))]
    for i, (x, z, s, y) in enumerate(((-34, 62, 11, 260), (30, 84, 13, 300), (-8, 40, 7, 330), (48, 44, 9, 330), (-60, 112, 14, 320))): cloud(x, y, z, s, i + 3)
@land
def alps():
    haze('#cfe4f8', 60, 520, .7); sky('#2f83de', '#86c2f4', '#e4f2fc', .95); sun(3.5, '#fff1d8', -2.3, .7); eye(13, -5)
    lake = lambda x, y: math.hypot((x + 2 + .1 * (y - 60)) / 14, (y - 62) / 27)
    def h(x, y): return -1.4 + 3.4 * sm(.86, 1.5, lake(x, y)) + 1.0 * fb(x, y, 16) + .03 * max(0, y - 95) + 9 * sm(14, 60, abs(x) - .02 * y) 
    def col(x, y, z, n): return mix(mix('#cbb58a', '#e2d3a8', .5 + fb(x, y, 2)), mix(GRASS2, '#8fcf55', .5 + fb(x, y, 8) * 1.3), sm(.05, .5, z))
    ground(h, col, paint(None, .85, bump=(2, .3, .2))); water(-.1, '#1f78b8', '#37b7c9', wave=(.6, .12), far=90)
    mountain(-52, 260, 170, 92, ('#7d8ba3', '#5f6d88'), '#ffffff', 2.2, .4); mountain(58, 300, 210, 118, ('#8593ab', '#66748f'), '#ffffff', 5.1, .38); mountain(4, 380, 240, 104, ('#8f9db5', '#74829c'), '#ffffff', 8.4, .32); mountain(-90, 190, 130, 40, ('#4f8a4a', '#3c7440'), None, 1.2); mountain(80, 200, 140, 46, ('#4f8a4a', '#3c7440'), None, 3.3)
    f = [fir(c, i) for i, c in enumerate(('#2f7a48', '#27693f', '#3b8a4c'))]; scatter(150, h, lambda x, y, z: z > .55 and lake(x, y) > 1.12 and not (74 < y < 92 and 3 < x < 16) and (y > 62 or abs(x) > 5.2 + .05 * y), f, 2, 21, 230, (.7, 1.25), 2.3)
    c = house(5.2, 4.2, 2.6, '#b9794a', '#7b4a30', seed=1); again(c, 9.5, 84, h(9.5, 84) - .3, 1.25, -.3); again(house(3.6, 3, 2.2, '#c98b58', '#8f5636', seed=2), 15.5, 92, h(15.5, 92) - .2, 1.2, .2)
    P = paint('#a9744a', .8); [cube(1.5, .5, .1, P, 6.3 + .1 * i, 40 - .0 * i + i * .56, .35, .03) for i in range(0)]; b = boat('#d8553f', '#ffffff'); again(b, -4, 58, -.1, 1.0, .5)
    bushes(h, lambda x, y, z: z > .5, ['#4f9e3c', '#6cb746'], 46, 7, 17, 60, (.4, .8)); flowers(h, lambda x, y, z: z > .5, ['#ffffff', '#ffd23f', '#b07cf0', '#ff7aa8'], 190, 6, 15, 42); [blob(1, paint('#9aa3b2', .9, bump=(1.5, .6, .3)), 3, .5, 1.5, i, (s, s, s * .7), (x, y, h(x, y))) for i, (x, y, s) in enumerate(((5.5, 27, .9), (-7.5, 31, 1.2), (6.4, 28.4, .5), (9, 45, 1.3)))]
    for i, (x, z, s, y) in enumerate(((-50, 120, 15, 330), (40, 150, 17, 360), (70, 96, 10, 280), (-20, 176, 13, 380))): cloud(x, y, z, s, i + 20)
@land
def canyon():
    haze('#f9d9b8', 70, 460, .7); sky('#2f8fe0', '#8fcdf2', '#fbe6cc', .85); sun(3.8, '#ffe6bd', -2.1, .62); eye(15, -5)
    rv = lambda y: 5 * math.sin(y * .05 + 1.2) - 1
    def h(x, y): d = abs(x - rv(y)); return -1.5 + 2.6 * sm(2.5, 5.5 + .02 * y, d) + .8 * fb(x, y, 10) + 7 * sm(12, 24, d - .06 * y)
    def col(x, y, z, n): s = mix('#e8a565', '#f6c88a', .5 + fb(x, y, 7)); r = mix('#c4603a', '#e58a52', .5 + .5 * math.sin(z * 2.4)); return mix(mix(s, '#a7b552', sm(.05, .35, fb(x, y, 12, 3, 5)) * .75), r, sm(.8, .6, n))
    ground(h, col, paint(None, .9, bump=(1.5, .35, .25))); water(-.2, '#1c86a8', '#3cc5c0', wave=(.7, .15), far=110)
    def mesa(x, y, r, hh, seed):
        n, k = 110, 60; v = []; 
        for j in range(k + 1):
            t = j / k; step = sum(sm(a - .02, a + .02, t) * b for a, b in ((.25, .1), (.5, .08), (.78, .08)))
            for i in range(n): a = i * TAU / n; w = 1 + .28 * fb(math.cos(a) * 1.6 + seed, math.sin(a) * 1.6, 1, 4) + .1 * fb(math.cos(a) * 7, math.sin(a) * 7 + seed, 1, 3); rr = r * w * (1.45 - .55 * sm(0, .3, t) - step * .7) * (1 if t < .97 else .93); v.append((x + rr * math.cos(a), y + rr * math.sin(a), hh * t + .5 * fb(a * 3, t * 5 + seed, 1)))
        v.append((x, y, hh * 1.01)); f = [(j * n + i, j * n + (i + 1) % n, (j + 1) * n + (i + 1) % n, (j + 1) * n + i) for j in range(k) for i in range(n)] + [(k * n + i, k * n + (i + 1) % n, len(v) - 1) for i in range(n)]; me = bpy.data.meshes.new('m'); me.from_pydata(v, [], f); me.polygons.foreach_set('use_smooth', [True] * len(f)); me.update(); a = me.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT'); out = []
        for p in v: q = p[2] / hh; out += mix(mix(mix('#b9502f', '#e07b45', .5 + .5 * math.sin(q * 26 + 2 * fb(p[0], p[1], r))), '#f7b77c', sm(.5, .9, math.sin(q * 17 + seed)) * .7), '#e9a765', sm(.12, .0, q))
        a.data.foreach_set('color', out); add(me, paint(None, .9, bump=(.8, .5, .5)))
    for i, m in enumerate(((-19, 96, 8, 27), (24, 122, 10, 36), (-40, 190, 17, 50), (6, 250, 18, 44), (56, 260, 22, 62), (-14, 340, 26, 58), (17, 66, 3.2, 10))): mesa(*m, i * 3.7)
    cc = mould(lambda: [kitb.tube(p, r, paint('#4c9a50', .7, bump=(4, .4, .1)), curve=True) for p, r in (([(0, 0, -.3), (0, 0, 2), (0, 0, 3.6)], .38), ([(.2, 0, 1.4), (1.0, 0, 1.5), (1.1, 0, 2.6)], .25), ([(-.2, 0, 1.9), (-.9, 0, 2.0), (-1.0, 0, 2.9)], .23))]); scatter(24, h, lambda x, y, z: z > .8 and abs(x - rv(y)) > 5, [cc], 6, 22, 90, (.6, 1.1), 4)
    bushes(h, lambda x, y, z: z > .3 and abs(x - rv(y)) > 3.4, ['#7f9f45', '#a3b552', '#5f8f45'], 80, 3, 16, 100, (.35, .9)); flowers(h, lambda x, y, z: z > .4, ['#ff5f7f', '#ffd23f', '#ffffff'], 70, 5, 15, 36); [blob(1, paint(c, .9, bump=(1.5, .6, .3)), 3, .5, 1.5, i, (s, s, s * .75), (x, y, h(x, y))) for i, (x, y, s, c) in enumerate(((-6, 26, 1.1, '#c9673f'), (-7.6, 27, .7, '#d97b4c'), (7.5, 36, 1.6, '#c9673f'), (6, 25, .5, '#d97b4c')))]
    for i, (a, b, x, y, z, s) in enumerate((('#f0503f', '#ffd76a', -9, 90, 38, 1.5), ('#3f8fe0', '#ffffff', 13, 130, 52, 1.6), ('#8a5cd8', '#ffb0d0', -4, 190, 53, 1.6), ('#ff9a2e', '#fff0c8', 26, 210, 72, 1.7))): again(hotair(a, b), x, y, z, s)
    for i, (x, z, s, y) in enumerate(((-50, 110, 13, 330), (36, 132, 13, 360), (5, 172, 12, 380))): cloud(x, y, z, s, i + 40, '#fffaf2')
@land
def hills():
    haze('#e9e2f2', 70, 420, .75); sky('#3f8ee2', '#9ccbf2', '#fdeed6', .9); sun(3.6, '#ffe7bf', -2.2, .55); eye(14, -5)
    path = lambda y: 6 * math.sin(y * .035 + 2.4) + .03 * y
    def h(x, y): return 3.4 * fb(x + 9, y, 46, 3) * sm(20, 60, y) * 1.6 + .06 * max(0, y - 60) + .5 * fb(x, y, 14)
    field = lambda x, y: x < path(y) - 2 and y < 74
    def col(x, y, z, n):
        g = mix('#7fbd48', '#b9d65a', .5 + fb(x, y, 22) * 1.8); g = mix(g, '#e8cf6a', sm(.12, .2, fb(x + 40, y, 40, 2)) * .9 if y > 62 else 0); d = abs(x - path(y)); g = mix('#edd2a0', g, sm(.9, 1.3, d + .3 * fb(x, y, 2)))
        return mix(g, '#7c9d4c', .8 * sm(1.6, 2.4, path(y) - x) * (y < 74))
    ground(h, col, paint(None, .9, bump=(2, .35, .2))); V = [mould(lambda c=c, i=i: [blob(.3, paint(c, .9, bump=(8, 1, .2)), 2, .35, 3, i + j, (1, 1, 1.25), (.3 * math.cos(j * 2.1), .3 * math.sin(j * 2.1), .42 + .06 * j)) for j in range(4)]) for i, c in enumerate(('#9a68e8', '#b083f4', '#8a58dc', '#c49cfa'))]; q = random.Random(4)
    for k in range(30):
        for j in range(120):
            y = 15 + j * .52; x = path(y) - 2.3 - k * 1.25 + (y - 30) * .0
            if y < 72 and abs(x) < .33 * y + 3: again(V[(k + j) % 4], x + q.uniform(-.1, .1), y, h(x, y) - .05, q.uniform(.95, 1.3), q.random() * 6)
    cy = [cypress(i) for i in range(3)]; [again(cy[i % 3], path(y) + 2.3, y, h(path(y) + 2.3, y) - .1, 1.0 + .1 * (i % 2)) for i, y in enumerate(range(34, 110, 8))]; hx, hy = 13, 118
    again(house(6, 4.6, 4.2, '#f6d9a8', '#c96a3f', seed=3), hx, hy, h(hx, hy) - .4, 1.35, -.25); again(cy[0], hx - 6, hy + 2, h(hx - 6, hy) - .1, 1.6); again(cy[1], hx - 7.8, hy + 3, h(hx - 7.8, hy) - .1, 1.4); again(house(2.6, 2.6, 7, '#f1cd98', '#b95c38', seed=5, chimney=False), hx + 5, hy + 4, h(hx + 5, hy) - .4, 1.3, -.25)
    for i, (x, y, w, wh, r) in enumerate(((-22, 150, 4.4, '#f8e2ba', '#c96a3f'), (-17, 154, 3.4, '#f1cd98', '#b95c38'), (38, 190, 5, '#f8e2ba', '#c96a3f'))): again(house(w, 3.6, 3, wh, r, seed=i), x, y, h(x, y) - .3, 1.4, .2)
    t = [tree('#7fae3f', '#5e9138', seed=i + 5) for i in range(3)]; scatter(80, h, lambda x, y, z: y > 74 and abs(x - path(y)) > 4 and math.hypot(x - hx, y - hy) > 10, t + cy, 8, 74, 300, (.8, 1.3), 5); bushes(h, lambda x, y, z: x > path(y) + 3, ['#6cae42', '#8bbf4a'], 40, 5, 18, 70, (.4, .9)); flowers(h, lambda x, y, z: x > path(y) + 1.6, ['#ff4f4f', '#ff6a50', '#ffffff'], 200, 6, 15, 50)
    mountain(-60, 380, 260, 52, ('#8fa3cc', '#7c90bd'), None, 2.0); mountain(70, 420, 300, 66, ('#93a7d0', '#8296c2'), None, 6.0)
    for i, (x, z, s, y) in enumerate(((-40, 92, 13, 300), (34, 124, 15, 340), (-8, 152, 11, 350), (60, 80, 9, 330))): cloud(x, y, z, s, i + 60, '#fffaf3')
@land
def lagoon():
    haze('#c9f0fa', 80, 460, .7); sky('#1488e8', '#5cc4fa', '#d6f6fc', .95); sun(3.8, '#fff3d6', -2.3, .85); eye(14, -6)
    isl = lambda x, y: math.hypot((x - 17) / 22, (y - 92) / 22)
    def h(x, y): return -1.8 + 3.2 * sm(33, 17, y + 5 * math.sin(x * .22 + .5) + 2 * fb(x, y, 8)) + 5.4 * sm(1.0, .25, isl(x, y)) + .25 * fb(x, y, 5)
    def col(x, y, z, n): return mix(mix('#f8e2ae', '#fff2cf', .5 + fb(x, y, 4)), mix('#5fb548', '#86cc52', .5 + fb(x, y, 6) * 1.3), sm(1.55, 2.1, z + .3 * fb(x, y, 4)))
    ground(h, col, paint(None, .9, bump=(2, .25, .15))); w = water(0, '#1290cf', '#4fe3d6', wave=(.4, .22), far=150); F = paint('#ffffff', .6, glow=.15)
    e = [next(y for y in [16 + j * .1 for j in range(300)] if h(x, y) < -.05) for x in [-15 + i * .2 for i in range(151)]]; e = [sum(e[max(0, i - 9):i + 10]) / len(e[max(0, i - 9):i + 10]) for i in range(151)]; [kitb.tube([(-15 + i * .2, y + k + .25 * math.sin(i * .11 + k * 2), .0) for i, y in enumerate(e)], .13 - .03 * k, F, radii=lambda t: max(.02, .8 + .7 * math.sin(t * 17 + k * 2))) for k in (.1, 1.3, 2.7)]
    p = [palm(i) for i in range(3)]; scatter(26, h, lambda x, y, z: z > 1.7 and y > 60, p, 3, 70, 125, (1.0, 1.6), 3.2); again(p[0], -7.6, 27, h(-7.6, 27) - .2, 1.35, .2); again(p[1], -8.8, 30, h(-8.8, 30) - .3, 1.15, .9); again(p[2], 7.8, 24.5, h(7.8, 24.5) - .2, 1.05, 2.6)
    def hut(): [cone(.1, .1, 2.6, paint('#8a5f3c'), -1.8, x, y) for x in (-1.5, 1.5) for y in (-1.3, 1.3)]; cube(4.2, 3.6, .2, paint('#b98554'), z=.7); cube(3, 2.6, 1.8, paint('#d9ab74', .9, bump=(4, .3, .1)), z=.9); cube(.8, .1, 1.4, paint('#6f4a2e'), 0, -1.32, .9, .02); prism(4.4, 4.0, 2.2, paint('#d8a24a', .95, bump=(5, .9, .3)), z=2.6, hip=1.2)
    u = mould(hut); [again(u, x, y, .5, 1.25, r) for x, y, r in ((-13, 88, .3), (-8, 100, .1), (-16, 104, .3))]; [cube(5.6, 1, .16, paint('#c08e5c'), x, y, 1.1, .04, r) for x, y, r in ((-3.5, 98, -.15), (1.4, 97.4, -.1))]
    bushes(h, lambda x, y, z: z > 1.7, ['#3f9e48', '#5fb84c', '#2f8a45'], 70, 5, 60, 125, (.7, 1.5)); bushes(h, lambda x, y, z: z > .9 and abs(x) > 4.6, ['#3f9e48', '#5fb84c'], 16, 9, 15, 30, (.4, .8)); [again(b, x, y, 0, s, r) for b, x, y, s, r in ((boat('#ff6a4a', '#ffd76a'), 3, 58, 1.2, .3), (boat('#ffffff', '#ff7aa8'), -14, 150, 1.6, -.2))]
    mountain(-46, 300, 150, 44, ('#4f9e5c', '#3b8752'), None, 3.0); mountain(4, 380, 170, 60, ('#5aa566', '#428f5a'), None, 7.1); [blob(1, paint('#fff0dc', .5), 2, .2, 2, i, (s, s, s * .5), (x, y, h(x, y) + .05)) for i, (x, y, s) in enumerate(((3, 20, .22), (-2.2, 22, .16), (4.6, 23, .14)))]
    q = [(.7 * (1 if i % 2 == 0 else .45) * math.sin(i * pi / 5), .7 * (1 if i % 2 == 0 else .45) * math.cos(i * pi / 5)) for i in range(10)]; kitb.plate(q, .16, paint('#ff7f3f', .6), .06, rx=-pi / 2 + .1, x=1.6, y=19, z=h(1.6, 19) + .1)
    for i, (x, z, s, y) in enumerate(((-36, 70, 12, 280), (32, 104, 15, 320), (-20, 140, 14, 350), (54, 58, 9, 330))): cloud(x, y, z, s, i + 80)
@land
def winter():
    haze('#8f9fe0', 50, 420, .75); sky('#1b2a78', '#5a63c8', '#f2a9c4', .85); sun(1.5, '#c9d6ff', -2.4, .6, .2); eye(13, -5)
    rv = lambda y: 4 * math.sin(y * .05 + .4)
    def h(x, y): d = abs(x - rv(y)); return -.9 + 1.7 * sm(1.8, 4.6, d) + 1.3 * fb(x, y, 18) + .04 * max(0, y - 60) + 6 * sm(14, 50, abs(x) - .05 * y)
    ground(h, lambda x, y, z, n: mix('#dfe8ff', '#ffffff', .5 + fb(x, y, 9)), paint(None, .6, bump=(1.2, .3, .3), sss=.0)); water(-.35, '#4f7fd0', '#9fd0f6', wave=(.4, .05), far=80)
    f = [fir(c, i, '#f6f9ff') for i, c in enumerate(('#2c6a5a', '#235a50', '#35786a'))]; hs = [(-9, 62, .3), (9.5, 70, -.35), (-13, 84, .2), (3.5, 96, 0), (15, 92, -.2), (-4, 112, .1), (11, 118, -.1), (-19, 118, .2)]
    for i, (x, y, r) in enumerate(hs): again(house([4.4, 5, 3.8][i % 3], 3.8, [2.6, 3.8, 2.4][i % 3], ['#d98a5a', '#c9655a', '#e2b074', '#8f7ad0'][i % 4], '#ffffff', '#ffc65a', seed=i), x, y, h(x, y) - .3, 1.3, r)
    def church(): cube(3, 3, 7, paint('#e9d2b8')); cone(2.3, .05, 5.5, paint('#4f6fb8', .6), 7, seg=4, soft=False); [cube(.7, .12, 1.4, paint('#ffc65a', glow=2.2), 0, -1.5, z, .02) for z in (1.4, 4.6)]
    again(mould(church), -1, 126, h(-1, 126) - .3, 1.5, .1); scatter(120, h, lambda x, y, z: z > .3 and abs(x - rv(y)) > 4.4 and all(math.hypot(x - a, y - b) > 6.5 for a, b, _ in hs) and (y > 58 or abs(x) > 5.6 + .06 * y), f, 4, 20, 240, (.7, 1.3), 2.4)
    for i, (x, y) in enumerate(((4.6, 29), (-5.0, 39), (6.2, 50))): z = h(x, y); cone(.09, .07, 3, paint('#2b3050'), z, x, y); blob(.36, paint('#ffd98a', glow=5), 2, 0, at=(x, y, z + 3.2)); cone(.42, .05, .35, paint('#2b3050'), z + 3.45, x, y); l = bpy.data.lights.new('p', 'POINT'); l.energy = 420; l.color = lin('#ffb65a')[:3]; l.shadow_soft_size = .4; o = bpy.data.objects.new('p', l); bpy.context.collection.objects.link(o); o.location = (x, y - .5, z + 3)
    def man(): blob(.95, paint('#ffffff', .6), 3, .04, at=(0, 0, .7)); blob(.68, paint('#ffffff', .6), 3, .04, at=(0, 0, 1.95)); blob(.5, paint('#ffffff', .6), 3, .03, at=(0, 0, 2.85)); cone(.5, .5, .1, paint('#2b2c44'), 3.2); cone(.34, .34, .55, paint('#2b2c44'), 3.25); kitb.tube([(0, -.45, 2.85), (0, -.95, 2.8)], .09, paint('#ff8a2e'), radii=lambda t: 1 - .8 * t); [blob(.07, paint('#1c1c2c'), 2, 0, at=(x, y, z)) for x, y, z in ((-.17, -.45, 3.0), (.17, -.45, 3.0), (0, -.68, 2.1), (0, -.68, 1.8))]; kitb.tor(.46, .13, paint('#e8404a'), 0, 0, 2.45, rx=pi / 2)
    again(mould(man), -3.9, 25, h(-3.9, 25) - .1, .95, .25); mountain(-50, 260, 190, 84, ('#6f7fc0', '#5a69ac'), '#f1f3ff', 2.4, .3); mountain(55, 300, 220, 106, ('#7685c6', '#606fb2'), '#f1f3ff', 5.4, .28); q = random.Random(3); S = paint('#ffffff', glow=6, haze=0)
    for i in range(150): a = q.uniform(-.3, .3); e = q.uniform(.12, .5); d = 900; blob(q.uniform(.7, 1.9), S, 1, 0, at=(d * math.sin(a), d * math.cos(a) * math.cos(e), d * math.sin(e)))
    blob(30, paint('#fff3cf', glow=1.6, haze=0), 4, 0, at=(120, 850, 330)); [cloud(x, y, z, s, i + 100, '#d9c9f2') for i, (x, z, s, y) in enumerate(((-44, 104, 11, 320), (46, 92, 9, 330)))]; W_ = paint('#ffffff', glow=.7, haze=0); [blob(q.uniform(.03, .07), W_, 1, 0, at=(q.uniform(-6, 6) * d / 14, d, 13 + q.uniform(-6, 7) * d / 14)) for d in [q.uniform(9, 30) for _ in range(130)]]
@land
def blossom():
    haze('#f3dcea', 60, 420, .75); sky('#4f9fe8', '#a7d3f6', '#ffe7ea', .95); sun(3.4, '#fff0dc', -2.2, .7); eye(13, -5)
    rv = lambda y: 5 * math.sin(y * .045 + 2.6) + .5
    def h(x, y): d = abs(x - rv(y)); return -1.2 + 2.1 * sm(2.4, 4.4, d) + .9 * fb(x, y, 16) + .035 * max(0, y - 70) + 5 * sm(16, 44, abs(x) - .05 * y)
    def col(x, y, z, n): return mix(mix(mix('#6fb84a', '#9bd35c', .5 + fb(x, y, 9) * 1.4), '#ffc4d9', sm(.02, .25, fb(x + 5, y, 6, 3)) * .75), '#b8a58a', sm(.35, -.1, z))
    ground(h, col, paint(None, .85, bump=(2, .3, .2))); water(-.3, '#2f8fc4', '#5fd0d0', wave=(.7, .12), far=90); B = [tree(a, b, '#6b4438', i, 5.2, 1.15) for i, (a, b) in enumerate((('#ffb3d0', '#ff93bd'), ('#ffc9de', '#ffa6c8'), ('#ff9fc4', '#f77fae')))]; px, py = 11, 112
    scatter(70, h, lambda x, y, z: z > .5 and abs(x - rv(y)) > 5 and math.hypot(x - px, y - py) > 9 and not (y < 100 and px - 4 < x * 100 / y < px + 4 and y > 60), B, 6, 24, 190, (.85, 1.4), 3.8)
    def pagoda():
        w = 5.4; z = 0; cube(7, 7, .8, paint('#c9bda8')); z = .8
        for i in range(5):
            cube(w, w, 2.1, paint('#fff3e2'), 0, 0, z, .03); [cube(.28, .28, 2.1, paint('#d8402f'), a * w / 2, b * w / 2, z, .02) for a in (-1, 1) for b in (-1, 1)]; [cube(.24, .24, 2.1, paint('#d8402f'), a * w / 6, -w / 2, z, .02) for a in (-1, 1)]; cube(w * .28, .1, 1.4, paint('#7a3a2a'), 0, -w / 2 - .02, z + .2, .01); z += 2.1; n = 40; b = bmesh.new(); g = []
            for r, zz in ((1.0, 0), (.98, .16), (.72, .5), (.42, 1.15)):
                ring = []
                for k in range(n): t = k / n * 4; s = int(t); u = (t - s) * 2 - 1; c = [(u, -1), (1, u), (-u, 1), (-1, -u)][s]; e = (w / 2 + 1.35) * r; ring.append(b.verts.new((c[0] * e, c[1] * e, z + zz + (.55 * abs(u) ** 3 if r > .9 else 0))))
                g.append(ring)
            [b.faces.new((A[k], A[(k + 1) % n], C[(k + 1) % n], C[k])) for A, C in zip(g, g[1:]) for k in range(n)]; b.faces.new(g[0][::-1]); b.faces.new(g[-1]); me = bpy.data.meshes.new('r'); b.to_mesh(me); b.free(); add(me, paint('#3f5f78', .6, bump=(3, .3, .1))); z += .95; w *= .86
        cone(.16, .05, 3, paint('#ffc94a', .3, metal=.6), z)
    again(mould(pagoda), px, py, h(px, py) - .3, 1.15, .3)
    def bridge():
        P = paint('#e0452f', .5); a = [(-4 + i * .4, .3 + 1.5 * math.cos((-4 + i * .4) / 4.2 * pi / 2)) for i in range(21)]; [cube(.42, 2.2, .16, paint('#b8553a'), x, 0, z, .02) for x, z in a]
        for y in (-1.1, 1.1): kitb.tube([(x, y, z + .95) for x, z in a], .1, P); kitb.tube([(x, y, z + .5) for x, z in a], .06, P); [cone(.1, .1, 1.15, P, z - .1, x, y) for x, z in a[::4]]
    y = 42; again(mould(bridge), rv(y), y, .1, 1.15, .12); bushes(h, lambda x, y, z: z > .4 and abs(x - rv(y)) > 3.6, ['#4f9e3c', '#6cb746', '#ff9fc4'], 60, 7, 16, 90, (.4, .9)); flowers(h, lambda x, y, z: z > .4, ['#ffffff', '#ff7aa8', '#c08cf5'], 160, 6, 15, 42); mountain(-14, 420, 330, 128, ('#7f93c4', '#6b80b4'), '#ffffff', 3.4, .5, .25); mountain(80, 300, 180, 40, ('#6fa86a', '#5b9660'), None, 5.0); mountain(-90, 280, 170, 36, ('#6fa86a', '#5b9660'), None, 1.0)
    [blob(1, paint('#a7a9b0', .9, bump=(1.5, .6, .3)), 3, .4, 1.5, i, (s, s, s * .6), (x, y, -.1)) for i, (x, y, s) in enumerate(((rv(24) + 2.6, 24, .8), (rv(30) - 2.7, 30, .9), (rv(33) + 2.5, 33, .6)))]; q = random.Random(9); K = paint('#ffb9d4', .7, haze=0); [blob(q.uniform(.04, .075), K, 1, 0, s=(1.3, 1, .3), at=(q.uniform(-6, 6) * d / 14, d, 13 + q.uniform(-6, 6) * d / 14)) for d in [q.uniform(9, 26) for _ in range(70)]]
    for i, (x, z, s, y) in enumerate(((-54, 150, 14, 340), (42, 176, 15, 360), (66, 116, 10, 330))): cloud(x, y, z, s, i + 120, '#fff6fa')
@land
def castle():
    haze('#fbe0c2', 60, 420, .7); sky('#4a86d8', '#a9c8ee', '#ffdfb4', .9); sun(3.7, '#ffdca8', -2.0, .5); eye(14, -5)
    path = lambda y: 7 * math.sin(y * .04 + 3.2); cx, cy = 8, 150; hill = lambda x, y: sm(52, 8, math.hypot(x - cx, (y - cy) * .8))
    def h(x, y): return 1.6 * fb(x, y, 26, 3) + 22 * hill(x, y) + .5 * fb(x, y, 9) - .4 * sm(1.6, .8, abs(x - path(y)))
    def col(x, y, z, n): g = mix('#9dbb48', '#d2c552', .5 + fb(x, y, 14) * 1.6); g = mix(g, '#e39a3c', sm(.05, .3, fb(x, y + 30, 8, 3)) * .7); return mix('#e9cfa0', g, sm(.9, 1.4, abs(x - path(y)) + .3 * fb(x, y, 2)))
    ground(h, col, paint(None, .9, bump=(2, .35, .2))); A = [tree(a, b, '#6b4430', i) for i, (a, b) in enumerate((('#f7a531', '#e8842a'), ('#ea5a34', '#cf4530'), ('#f6c63c', '#e5a82c'), ('#d9702c', '#b9552a'), ('#8fae3f', '#6f9238')))]
    scatter(230, h, lambda x, y, z: abs(x - path(y)) > 3.4 and math.hypot(x - cx, y - cy) > 17, A, 5, 25, 280, (.7, 1.3), 3.0); zc = h(cx, cy) - 1.2
    def fort():
        S, S2, Rf = paint('#f1e6d6', .85, bump=(1, .25, .15)), paint('#e2d3be', .85, bump=(1, .25, .15)), paint('#3f6fb8', .6); w = paint('#5a6b88', .3)
        def tower(x, y, r, hh, roof=1): cone(r * 1.08, r, hh, S, 0, x, y, 28); cone(r * 1.22, r * 1.22, .9, S2, hh, x, y, 28); cone(r * 1.35, .03, r * 3.2 * roof, Rf, hh + .9, x, y, 28); cone(.05, .05, 1.6, paint('#c9973f'), hh + .7 + r * 3.2 * roof, x, y); b = bmesh.new(); z = hh + 2.2 + r * 3.2 * roof; b.faces.new([b.verts.new(p) for p in ((x, y, z), (x + 1.7, y, z - .4), (x, y, z - .9))]); me = bpy.data.meshes.new('f'); b.to_mesh(me); b.free(); add(me, paint('#e8404a')); [cube(.45, .3, 1.1, w, x, y - r - .02, q, .05) for q in (hh * .45, hh * .78)]
        cube(13, 10, 7, S); [cube(.9, .6, .9, S2, -6 + i * 1.7, -5, 7, .03) for i in range(8)]; cube(7, 6, 13, S, 0, 2, 0); prism(7.8, 6.8, 4.4, Rf, 0, 2, 13, 1.6); [cube(.8, .3, 1.8, w, x, -1.1, z, .1) for x in (-2, 0, 2) for z in (8.2, 10.6)]
        for a in ((-6.5, -5, 1.7, 9.5), (6.5, -5, 1.7, 9.5), (-6.5, 5, 1.8, 13), (6.8, 4.5, 2.0, 16.5), (-2.4, 4, 1.5, 21), (2.6, -.5, 1.2, 15)): tower(*a)
        cube(2.6, .5, 3.4, paint('#7a4a2e'), 0, -5.1, 0, .1)
    again(mould(fort), cx, cy, zc, 1.15, .2); again(house(4, 3.4, 2.6, '#fbe9c8', '#b8553a', seed=4), -10, 74, h(-10, 74) - .3, 1.2, .3); again(house(3.6, 3.2, 2.4, '#f6dcb4', '#a84b36', seed=6), -14, 80, h(-14, 80) - .3, 1.2, .1)
    bushes(h, lambda x, y, z: abs(x - path(y)) > 2, ['#c9b040', '#e08a34', '#8fa840'], 70, 7, 16, 80, (.4, .9)); flowers(h, lambda x, y, z: abs(x - path(y)) > 1.5, ['#ffffff', '#ffd23f', '#ff7a4a'], 130, 6, 15, 42); P = [mould(lambda i=i: ([blob(.42, paint('#ff8a24', .5, coat=.3), 3, .05, at=(.26 * math.cos(a), .26 * math.sin(a), .36), s=(.8, .8, 1)) for a in [k * TAU / 6 for k in range(6)]], cone(.08, .05, .35, paint('#5f8a3a'), .7))) for i in range(1)]; scatter(16, h, lambda x, y, z: 2 < abs(x - path(y)) < 7, P, 3, 16, 36, (.7, 1.3), 1.0)
    mountain(-60, 340, 250, 74, ('#93a0c8', '#7d8bb8'), '#fff6ec', 2.0, .6); mountain(80, 380, 260, 92, ('#9aa7ce', '#8492bf'), '#fff6ec', 6.0, .55)
    for i, (x, z, s, y) in enumerate(((-44, 100, 13, 320), (56, 134, 14, 350), (-14, 160, 13, 360))): cloud(x, y, z, s, i + 140, '#fff4e6')
@land
def oasis():
    haze('#6a5ab0', 60, 460, .7); sky('#111a55', '#443a9a', '#f59a7a', 1.05); sun(2.6, '#bfc8ff', -2.3, .65, .15); sun(.9, '#ff9a6a', .9, .15, .3); eye(13, -5)
    pd = lambda x, y: math.hypot((x + 2) / 8.5, (y - 43) / 10)
    def h(x, y): r = 5.5 * abs(fb(x + .5 * y, y * .55, 34, 2, 3)) * sm(50, 100, y) * 2.4; return -1.2 + 2.0 * sm(.8, 1.3, pd(x, y)) + r + .5 * fb(x, y, 12) + 4 * sm(12, 36, abs(x) - .05 * y)
    def col(x, y, z, n): return mix(mix('#e8a468', '#f7c78c', .5 + fb(x, y, 14) * 1.4), '#5a9a54', sm(1.7, 1.15, pd(x, y) + .2 * fb(x, y, 3)) * .9)
    ground(h, col, paint(None, .85, bump=(1.5, .3, .15))); water(-.1, '#2a5ac0', '#3fb0d8', wave=(.6, .1), far=70); p = [palm(i) for i in range(3)]; scatter(17, h, lambda x, y, z: 1.15 < pd(x, y) < 1.75 and (y > 50 or abs(x) > 6.8), p, 5, 24, 66, (.8, 1.25), 2.6); bushes(h, lambda x, y, z: 1.05 < pd(x, y) < 1.8, ['#3f8f55', '#55a65a', '#2f7a4c'], 50, 6, 24, 66, (.5, 1.1))
    def pyr(): cone(14, .02, 17, paint('#e9b070', .9, bump=(.9, .5, .4)), 0, seg=4, soft=False)
    P = mould(pyr); [again(P, x, y, h(x, y) - 2, s, r) for x, y, s, r in ((17, 170, 1.55, .3), (-24, 210, 1.3, .5), (-2, 260, 1.1, .4))]
    def tent(c):
        def f(): cone(2.4, .06, 2.9, paint(c, .8), .9, seg=8, soft=False); cone(2.3, 2.4, 1, paint('#fff0d6', .8), 0, seg=8, soft=False); cube(.9, .3, 1.3, paint('#ffc65a', glow=2.5), 0, -2.05, 0, .1); cone(.05, .04, .8, paint('#c9973f'), 3.7)
        return mould(f)
    for c, x, y in (('#e8505a', 9, 58), ('#7a5ce0', 14, 66), ('#ff9a3c', 6.5, 70)): again(tent(c), x, y, h(x, y) - .1, 1.25, -.25)
    x, y = 6.5, 52; z = h(x, y); [blob(.3 - .05 * i, paint('#ff9a3c', glow=5), 2, .3, at=(x, y, z + .3 + .3 * i)) for i in range(3)]; l = bpy.data.lights.new('p', 'POINT'); l.energy = 1400; l.color = lin('#ff9a4a')[:3]; l.shadow_soft_size = .5; o = bpy.data.objects.new('p', l); bpy.context.collection.objects.link(o); o.location = (x, y - .5, z + 1.6)
    q = random.Random(7); S = paint('#ffffff', glow=6, haze=0)
    for i in range(210): a = q.uniform(-.3, .3); e = q.uniform(.1, .5); d = 900; blob(q.uniform(.6, 1.8), S, 1, 0, at=(d * math.sin(a), d * math.cos(a) * math.cos(e), d * math.sin(e)))
    blob(38, paint('#fff0c4', glow=1.7, haze=0), 4, 0, at=(-95, 850, 345)); [cloud(x, y, z, s, i + 160, '#8f7ccc', flat=.35) for i, (x, z, s, y) in enumerate(((-40, 70, 9, 330), (44, 96, 11, 340)))]; [blob(1, paint('#c9855a', .9, bump=(1.5, .6, .3)), 3, .5, 1.5, i, (s, s, s * .7), (x, y, h(x, y))) for i, (x, y, s) in enumerate(((-5.5, 24, .9), (-6.6, 25, .5), (5.8, 27, .7)))]; flowers(h, lambda x, y, z: 1.0 < pd(x, y) < 2.2, ['#ff7aa8', '#ffffff'], 60, 6, 18, 50)
@land
def windmills():
    haze('#cfe8f8', 70, 420, .75); sky('#2a8ae4', '#82c6f6', '#e8f6fc', .95); sun(3.6, '#fff1d6', -2.2, .7); eye(14, -6)
    cn = lambda y: -3.5 + .02 * y
    def h(x, y): d = abs(x - cn(y)); return -1.0 + 1.5 * sm(1.7, 2.6, d) + .25 * fb(x, y, 10)
    C = ['#ff4f5e', '#ffd23f', '#ff8fc0', '#ffffff', '#a86be8', '#ff9438']; row = lambda x: int((x - 1.2) // 2.6)
    ground(h, lambda x, y, z, n: mix(mix('#5faf45', '#8ccb52', .5 + fb(x, y, 8) * 1.3), '#9a7a52', .6 * sm(.2, -.2, z)), paint(None, .85, bump=(2, .35, .2))); water(-.25, '#2f86c4', '#58c4d4', wave=(.6, .1), far=110)
    def tulip(c): return mould(lambda: (kitb.tube([(0, 0, 0), (0, 0, .5)], .035, paint('#3f9a3a')), blob(.2, paint(c, .5), 2, .06, 2, s=(.85, .85, 1.2), at=(0, 0, .66)), blob(.2, paint('#4faa40'), 1, 0, s=(1.1, .4, .5), at=(0, 0, .14))))
    T = [tulip(c) for c in C]; q = random.Random(2)
    for j in range(190):
        y = 14 + 90 * (j / 190) ** 1.35; w = .33 * y + 3; st = max(.36, .0095 * y)
        x = -w
        while x < w:
            d = x - cn(y); a = abs(d) - 3.4; k = int(a // 2.3) if a > 0 else -1
            if a > 0 and a % 2.3 < 1.75 and y < 104: again(T[(k + (0 if d > 0 else 3)) % 6], x + q.uniform(-.08, .08), y + q.uniform(-.1, .1), h(x, y), q.uniform(.85, 1.2) * max(1, y / 55), q.random() * 6)
            x += st
    def mill():
        cone(2.6, 1.7, 6.2, paint('#fff3dc', .85, bump=(1.5, .2, .1)), 0, seg=8, soft=False); cone(2.68, 2.55, 1.1, paint('#b5553f'), 0, seg=8, soft=False); cone(3.2, 3.2, .18, paint('#8a5a3a'), 2.6); cone(1.95, .5, 1.8, paint('#7a4a34', .8, bump=(3, .5, .1)), 6.2, seg=16); cube(.9, .3, 1.6, paint('#3f7a5a'), 0, -2.5, 0, .04); [cube(.6, .3, .8, paint('#4f7fa8', .2), 0, -y_, z, .04) for z, y_ in ((3.4, 2.05), (4.9, 1.85))]; kitb.tube([(0, -1.2, 6.9), (0, -2.6, 6.9)], .16, paint('#6b4430'))
        for k in range(4):
            a = k * pi / 2 + .5; c, s = math.cos(a), math.sin(a); kitb.tube([(0, -2.6, 6.9), (c * 4.6, -2.6, 6.9 + s * 4.6)], .09, paint('#8a5a3a')); b = bmesh.new(); f = lambda u, v: (c * u - s * v, -2.62, 6.9 + s * u + c * v); b.faces.new([b.verts.new(f(*p)) for p in ((.9, .08), (4.5, .08), (4.5, 1.1), (.9, 1.0))]); me = bpy.data.meshes.new('s'); b.to_mesh(me); b.free(); add(me, paint('#ffffff', .8)); [kitb.tube([f(u, .05), f(u, 1.08)], .035, paint('#8a5a3a')) for u in (.9, 1.8, 2.7, 3.6, 4.5)]
    m = mould(mill); [again(m, x, y, h(x, y) - .1, s, r) for x, y, s, r in ((13, 92, 1.7, -.3), (-16, 118, 1.7, .3), (6, 150, 1.6, -.1), (30, 170, 1.7, -.3))]; again(house(5, 3.6, 2.6, '#d9684a', '#8f4a38', seed=2), 5, 108, h(5, 108) - .1, 1.2, -.1); again(house(4.4, 3.6, 2.6, '#f8ecd6', '#c9583f', seed=3), -9, 112, h(-9, 112) - .1, 1.2, .2)
    t = [tree('#6cb746', '#4a9a3c', seed=i + 11) for i in range(3)]; scatter(90, h, lambda x, y, z: y > 106 and abs(x - cn(y)) > 5 and all(math.hypot(x - a, y - b) > 6 for a, b in ((13, 92), (-16, 118), (6, 150), (5, 108), (-9, 112))), t, 3, 106, 300, (.8, 1.4), 4); again(boat('#2f6fc0', '#ffe9c0'), cn(60), 60, -.3, .95, 1.2)
    for i, (x, z, s, y) in enumerate(((-32, 60, 11, 260), (36, 88, 15, 310), (-24, 122, 15, 340), (20, 150, 12, 350), (62, 52, 9, 330))): cloud(x, y, z, s, i + 180)
ORDER = list(L)
if __name__ == '__main__':
    out, k = sys.argv[1], float(sys.argv[2]); names = sys.argv[3:] or ORDER; os.makedirs(out, exist_ok=True)
    for n in names:
        if os.environ.get('SKY'): # the same without clouds, quickly: the bare sky, and where it shows (clouds.py puts the clouds there)
            globals()['cloud'] = lambda *a, **k: None
            for f in ('sky', 'mask'): s = begin(round(W * k), round(H * k), 16 if f == 'mask' else 2, 0, clear=f == 'mask', bounces=0); _m.clear(); L[n](); shoot(s, f'{out}/{n}-{f}.png')
            continue
        t = time.time(); s = begin(round(W * k), round(H * k), 40 if k < .5 else 48, int(os.environ.get('THREADS', 0)), clear=False, bounces=5); _m.clear(); L[n](); a = time.time() - t; shoot(s, f'{out}/{n}.png'); print(n, round(a), round(time.time() - t), flush=True)
