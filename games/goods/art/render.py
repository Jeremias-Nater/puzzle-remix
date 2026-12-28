# Draws the goods: python render.py <folder> [names...]   needs `pip install bpy pillow` (Blender as a module)
import sys, os, math, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy; from mathutils import Vector; import kitb, models
W, H, PX = 1.24, 1.6, 200; LIFT = .13 # what a picture shows, in slots, at so many pixels each; the floor's middle line is LIFT above the lower edge
TILT = math.radians(13)
def light(name, loc, size, power, color='#ffffff', aim=(0, 0, .6)):
    l = bpy.data.lights.new(name, 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = size; l.energy = power; l.color = kitb.lin(color)[:3]; o = bpy.data.objects.new(name, l); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector(aim) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o
def stage(w, h, px, samples=160, transparent=True, center=(0, 0), engine_threads=0):
    bpy.ops.wm.read_factory_settings(use_empty=True); kitb._mats.clear(); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = samples; s.cycles.use_denoising = True; s.cycles.max_bounces = 8; s.cycles.caustics_reflective = False; s.cycles.caustics_refractive = False
    s.render.film_transparent = transparent; s.render.resolution_x = round(w * px); s.render.resolution_y = round(h * px); s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'
    if engine_threads: s.render.threads_mode = 'FIXED'; s.render.threads = engine_threads
    wo = bpy.data.worlds.new('w'); s.world = wo; wo.use_nodes = True; b = wo.node_tree.nodes['Background']; b.inputs[0].default_value = kitb.lin('#cfd8ee'); b.inputs[1].default_value = .5
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = max(w, h); c.sensor_fit = 'AUTO'; o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o); s.camera = o
    d = Vector((0, -math.cos(TILT), math.sin(TILT))); up = Vector((0, math.sin(TILT), math.cos(TILT))); o.location = d * 12 + up * center[1] + Vector((center[0], 0, 0)); o.rotation_euler = (math.pi / 2 - TILT, 0, 0)
    light('key', (-2.6, -4, 4.4), (2.4, 2.4), 230, '#fff4e4'); light('fill', (3.6, -4, 1.6), (2.5, 3), 70, '#dfe9ff'); light('rim', (2.2, 3, 3.2), (2, 2), 130, '#ffffff'); light('front', (0, -6, 1), (3, 3), 55, '#ffffff'); return s
def shoot(s, f): s.render.filepath = f; bpy.ops.render.render(write_still=True)
if __name__ == '__main__':
    out, names = sys.argv[1], sys.argv[2:] or models.ORDER; os.makedirs(out, exist_ok=True)
    for n in names:
        t = time.time(); s = stage(W, H, PX, center=(0, H / 2 - LIFT), engine_threads=1)
        try: models.G[n]()
        except Exception as e: import traceback; print('FAILED', n); traceback.print_exc(); continue
        shoot(s, f'{out}/{n}.png'); print(n, round(time.time() - t, 1), flush=True)
