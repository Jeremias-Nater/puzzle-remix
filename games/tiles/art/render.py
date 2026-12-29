# Draws the pictures on the tiles: python render.py <folder> [names...]   needs `pip install bpy pillow` (Blender as a module)
import sys, os, math, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy; from mathutils import Vector; import kitb
TILT = math.radians(12); SIZE, PX = 1.24, 300
def light(loc, size, power, color='#ffffff', aim=(0, 0, 0)):
    l = bpy.data.lights.new('l', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = size; l.energy = power; l.color = kitb.lin(color)[:3]; o = bpy.data.objects.new('l', l); bpy.context.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector(aim) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o
def begin(w, h, samples, threads=0, clear=True, sky='#dbe4f6', power=.55, bounces=8):
    bpy.ops.wm.read_factory_settings(use_empty=True); kitb._mats.clear(); s = bpy.context.scene; s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = samples; s.cycles.use_denoising = True; s.cycles.max_bounces = bounces; s.cycles.caustics_reflective = s.cycles.caustics_refractive = False
    s.render.film_transparent = clear; s.render.resolution_x, s.render.resolution_y = w, h; s.view_settings.view_transform = 'Standard'; s.view_settings.look = 'None'; s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'
    if threads: s.render.threads_mode = 'FIXED'; s.render.threads = threads
    wo = bpy.data.worlds.new('w'); s.world = wo; wo.use_nodes = True; b = wo.node_tree.nodes['Background']; b.inputs[0].default_value = kitb.lin(sky); b.inputs[1].default_value = power; return s
def eye(s, tilt, scale, target=(0, 0, 0)):
    c = bpy.data.cameras.new('c'); c.type = 'ORTHO'; c.ortho_scale = scale; o = bpy.data.objects.new('c', c); bpy.context.collection.objects.link(o); s.camera = o; o.location = Vector(target) + Vector((0, -math.cos(tilt), math.sin(tilt))) * 12; o.rotation_euler = (math.pi / 2 - tilt, 0, 0)
def stage(samples=128, threads=1):
    s = begin(round(SIZE * PX), round(SIZE * PX), samples, threads); eye(s, TILT, SIZE); light((-2.6, -4, 3.8), (2, 2), 230, '#fff4e4'); light((3.6, -4, .6), (2.5, 3), 80, '#dfe9ff'); light((2.2, 3, 2.6), (2, 2), 130); light((0, -6, .4), (3, 3), 60); return s
def shoot(s, f): s.render.filepath = f; bpy.ops.render.render(write_still=True)
if __name__ == '__main__':
    import icons
    out, names = sys.argv[1], sys.argv[2:] or icons.ORDER; os.makedirs(out, exist_ok=True)
    for n in names:
        t = time.time(); s = stage()
        try: icons.G[n]()
        except Exception: import traceback; print('FAILED', n); traceback.print_exc(); continue
        shoot(s, f'{out}/{n}.png'); print(n, round(time.time() - t, 1), flush=True)
