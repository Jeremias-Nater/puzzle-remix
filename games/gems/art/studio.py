# The studio all pictures are taken in: camera from the front, soft lights, Cycles. Needs `pip install bpy pillow numpy` (Blender as a module)
import bpy, bmesh, math
from mathutils import Vector
pi = math.pi
def lin(h, a=1):
    h = h.lstrip('#'); c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]; return tuple(v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4 for v in c) + (a,)
def light(loc, size, power, color='#ffffff', aim=(0, 0, 0)):
    l = bpy.data.lights.new('l', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = size; l.energy = power; l.color = lin(color)[:3]
    o = bpy.data.objects.new('l', l); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector(aim) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o
def stage(w, h, px, samples=128, world='#aebcf0', strength=.55, lights=True):
    bpy.ops.wm.read_factory_settings(use_empty=True); s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.device = 'CPU'; c.samples = samples; c.use_denoising = True; c.max_bounces = 14; c.transmission_bounces = 12; c.caustics_reflective = False; c.caustics_refractive = True; c.sample_clamp_indirect = 6
    r = s.render; r.film_transparent = True; r.resolution_x = round(w * px); r.resolution_y = round(h * px); r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'
    wo = bpy.data.worlds.new('w'); s.world = wo; wo.use_nodes = True; b = wo.node_tree.nodes['Background']; b.inputs[0].default_value = lin(world); b.inputs[1].default_value = strength
    k = bpy.data.cameras.new('c'); k.type = 'ORTHO'; k.ortho_scale = max(w, h); o = bpy.data.objects.new('c', k); bpy.context.collection.objects.link(o); s.camera = o; o.location = (0, 0, 12)  # looks down -z: x to the right, y up
    if lights:
        light((-2.2, 3.2, 4.5), (2.2, 1.5), 260, '#fffaf0'); light((3.4, -1.5, 3.5), (1.2, 3), 60, '#cfe0ff'); light((0, -4, 2), (3, 1), 50, '#ffe0f4')
    return s
def shoot(s, f): s.render.filepath = f; bpy.ops.render.render(write_still=True)
def mat(name, color, rough=.25, metal=0, trans=0, ior=1.5, coat=0, glow=None, glows=0, sss=0, bump=None):
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree; b = n.nodes['Principled BSDF']; i = b.inputs
    i['Base Color'].default_value = lin(color); i['Roughness'].default_value = rough; i['Metallic'].default_value = metal; i['Transmission Weight'].default_value = trans; i['IOR'].default_value = ior; i['Coat Weight'].default_value = coat; i['Coat Roughness'].default_value = .04
    if glow: i['Emission Color'].default_value = lin(glow); i['Emission Strength'].default_value = glows
    if sss: i['Subsurface Weight'].default_value = sss; i['Subsurface Radius'].default_value = (.3, .3, .3); i['Subsurface Scale'].default_value = .3
    if bump:
        t = n.nodes.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = bump[0]; t.inputs['Detail'].default_value = 5; u = n.nodes.new('ShaderNodeBump'); u.inputs['Strength'].default_value = bump[1]; u.inputs['Distance'].default_value = .05; n.links.new(t.outputs[0], u.inputs['Height']); n.links.new(u.outputs[0], b.inputs['Normal'])
    return m
def add(name, bm, m, bevel=0, seg=4, smooth=True, sub=0, above=None):  # above: only edges that lie higher than this get round
    if above is not None:
        w = bm.edges.layers.float.new('bevel_weight_edge')
        for e in bm.edges: e[w] = 1.0 if min(v.co.z for v in e.verts) > above else 0.0
    me = bpy.data.meshes.new(name); bm.normal_update(); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o); me.materials.append(m)
    if bevel: b = o.modifiers.new('b', 'BEVEL'); b.width = bevel; b.segments = seg; b.limit_method = 'ANGLE' if above is None else 'WEIGHT'; b.angle_limit = .1; b.harden_normals = False
    if sub: u = o.modifiers.new('s', 'SUBSURF'); u.levels = u.render_levels = sub
    if smooth: me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); 
    if smooth and bevel: o.modifiers.new('w', 'WEIGHTED_NORMAL').keep_sharp = False
    return o
def hull(points):
    b = bmesh.new(); [b.verts.new(p) for p in points]; bmesh.ops.convex_hull(b, input=b.verts); bmesh.ops.dissolve_limit(b, angle_limit=.03, verts=b.verts, edges=b.edges); return b

def sky(s, stops, strength=1, scale=1.0, bands=0):  # surroundings with light and dark parts, for everything that sparkles; stops: (0 to 1 from below left behind to above left in front, grey)
    n = s.world.node_tree; b = n.nodes['Background']; g = n.nodes.new('ShaderNodeTexCoord'); d = n.nodes.new('ShaderNodeVectorMath'); d.operation = 'DOT_PRODUCT'; v = Vector((-.45, .75, .5)).normalized(); d.inputs[1].default_value = v
    n.links.new(g.outputs['Generated'], d.inputs[0]); m = n.nodes.new('ShaderNodeMapRange'); m.inputs[1].default_value = -1; m.inputs[2].default_value = 1; n.links.new(d.outputs['Value'], m.inputs[0])
    r = n.nodes.new('ShaderNodeValToRGB'); e = r.color_ramp.elements
    while len(e) < len(stops): e.new(.5)
    for q, (at, v) in zip(e, stops): q.position = at; q.color = (v, v, v, 1)
    n.links.new(m.outputs[0], r.inputs[0]); n.links.new(r.outputs[0], b.inputs[0]); b.inputs[1].default_value = strength
