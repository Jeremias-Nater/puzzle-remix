# Draws everything: python render.py people|seats|things|places <folder> [names...]    needs `pip install bpy pillow` (Blender as a module)
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, kitb; from kitb import *; from mathutils import Vector
TILT = math.radians(24); D = Vector((0, -math.cos(TILT), math.sin(TILT))); UP = Vector((0, math.sin(TILT), math.cos(TILT)))
def light(loc, size, power, color='#ffffff', aim=(0, 0, .7)):
    l = bpy.data.lights.new('l', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = size; l.energy = power; l.color = lin(color)[:3]; o = bpy.data.objects.new('l', l); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector(aim) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o
def stage(w, h, px, at=(0, 0, 0), samples=96, clear=True, world='#cdd6f2', strength=.55, lights=True):
    bpy.ops.wm.read_factory_settings(use_empty=True); kitb._mats.clear(); s = bpy.context.scene; s.render.engine = 'CYCLES'; c = s.cycles; c.device = 'CPU'; c.samples = samples; c.use_denoising = True; c.max_bounces = 7; c.caustics_reflective = c.caustics_refractive = False; c.sample_clamp_indirect = 5
    r = s.render; r.film_transparent = clear; r.resolution_x, r.resolution_y = round(w * px), round(h * px); s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'; r.image_settings.file_format = 'PNG'; r.image_settings.color_mode = 'RGBA'; r.use_persistent_data = True
    wo = bpy.data.worlds.new('w'); s.world = wo; wo.use_nodes = True; b = wo.node_tree.nodes['Background']; b.inputs[0].default_value = lin(world); b.inputs[1].default_value = strength
    k = bpy.data.cameras.new('c'); k.type = 'ORTHO'; k.ortho_scale = max(w, h); k.clip_end = 200; o = bpy.data.objects.new('c', k); bpy.context.collection.objects.link(o); s.camera = o; o.location = Vector(at) + D * 40; o.rotation_euler = (pi / 2 - TILT, 0, 0)
    if lights: light((-2.6, -3.4, 4.6), (2.2, 2.2), 235, '#fff1dc'); light((3.6, -3.6, 1.8), (2.5, 3), 62, '#dbe6ff'); light((2.4, 3, 3.4), (2, 2), 170, '#fff6ea'); light((-3, 2.6, 2), (1.5, 2), 60, '#ffd9c4')
    return s
def shoot(s, f): s.render.filepath = f; bpy.ops.render.render(write_still=True)
def moved(f, z): # what f builds, lifted; returns the new objects
    old = set(bpy.data.objects); f(); new = [o for o in bpy.data.objects if o not in old]; [put(o, z=z) for o in new]; return new
def cam(l, on): [setattr(o, 'visible_camera', on) for o in l]
W, H, FOOT = 1.4, 2.0, .34 # the picture of a guest: the middle of the feet is FOOT above the lower edge
if __name__ == '__main__' and sys.argv[1] == 'people':
    import people as G; out = sys.argv[2]; os.makedirs(out, exist_ok=True); names = sys.argv[3:]; px = int(os.environ.get('PX', 180)); n = int(os.environ.get('SAMPLES', 96)); test = os.environ.get('TEST')
    for p in G.P:
        if names and p['n'] not in names: continue
        for part in (['test'] if test else ['stand', 'sit', 'ok', 'blink', 'happy', 'sad']):
            s = stage(W, H, px, UP * (H / 2 - FOOT), n); sit = part == 'sit' or part == 'test' and test == 'sit'; mood = part if part in ('ok', 'blink', 'happy', 'sad') else os.environ.get('MOOD', 'ok')
            b = moved(lambda: G.body(p, sit), 0); h = moved(lambda: G.head(p, mood), G.NECK + (.03 if sit else 0))
            if part in ('stand', 'sit'): cam(h, False)
            elif part != 'test': cam(b, False)
            shoot(s, f'{out}/{p["n"]}-{part}.png'); print(p['n'], part, flush=True)

if __name__ == '__main__' and sys.argv[1] != 'people':
    import places as L; kind, out, *names = sys.argv[1:]; os.makedirs(out, exist_ok=True); n = int(os.environ.get('SAMPLES', 96)); k = float(os.environ.get('SCALE', 1))
    if kind == 'places':
        for p in names or L.PLACES:
            s = stage(*L.SIZE, 150 * k, UP * L.MID, n, False, lights=False); L.PLACES[p](s); shoot(s, f'{out}/{p}.png'); print(p, flush=True)
    if kind == 'seats':
        for p in names or L.PLACES:
            for m in (1, 2, 3, 4):
                s = stage(m + .8, 1.8, 180 * k, UP * .5, n); g = box(40, 40, .01, matte('#ffffff'), z=-.012, r=0); g.is_shadow_catcher = True; L.seat(p, m); shoot(s, f'{out}/{p}{m}.png')
            print(p, flush=True)
    if kind == 'things':
        for p in names or L.THINGS:
            f, hold = L.THINGS[p]; s = stage(1.4, 1.4, 180 * k, UP * (.62 if hold else .0) + Vector((0, 0, 0)), n, world='#dfe6fa', strength=.7); f(); shoot(s, f'{out}/{p}.png'); print(p, flush=True)
# All pictures anew: render.py people P, seats S, things T, places L (about 10 minutes on 4 processors), then pack.py P S T L
