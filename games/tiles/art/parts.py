# Draws the tiles themselves, the tray and the signs of the power-ups: python parts.py <folder>
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kitb import *; import render
T = math.radians(68); PX = 300 # seen nearly from above, so that a little of the front edge shows
def slab(m, w=.985, d=1.0, h=.34, r=.11, bv=.075): # a tile lying flat
    o = plate(rrect(w, d, r * 1.6, z=-d / 2, n=10), h, m, bv); put(o, rx=-pi / 2, z=h / 2); return o
def stage(w, h, look=(0, 0)):
    s = render.begin(round(w * PX), round(h * PX), 96, 1, sky='#e4ebf8', power=.62); render.eye(s, T, max(w, h), (look[0], 0, look[1])); render.light((-1.8, 1.6, 4.2), (2.5, 2.5), 62, '#fff8ec'); render.light((2.6, -2.5, 3), (3, 3), 26, '#e8f0ff'); render.light((0, -4, 1.2), (4, 2), 14); return s
def tile(): slab(mat('#a9b8ea', .3, coat=.6), h=.2, bv=.06); put(slab(mat('#fffefb', .25, coat=.7), h=.24, bv=.07), z=.13)
def back(): # a tile that keeps its picture for itself
    slab(mat('#5a6ff0', .2, coat=.9)); d = plate(rrect(.74, .76, .12, z=-.38), .03, mat('#7f92ff', .22, coat=.8), .012); put(d, rx=-pi / 2, z=.345); old = set(bpy.context.collection.objects); P = mat('#ffffff', .2, coat=.9)
    a = [(.17 * math.cos(t), .13 + .16 * math.sin(t)) for t in [pi * 1.02 - i * pi * 1.45 / 16 for i in range(17)]] + [(0, -.05), (0, -.1)]; q = tube([(x, 0, z) for x, z in a], .052, P); b = sph(.066, P, 0, 0, -.25); [put(o, rx=-pi / 2, z=.37) for o in bpy.context.collection.objects if o.type in ('MESH', 'CURVE') and o not in old]
def ice():
    slab(mat('#bfeaff', .1, coat=1, bump=(4, .5)), h=.4); W = mat('#ffffff', .2, glow=.4)
    for l in ([(-.36, .3), (-.2, .16), (-.24, .02), (-.08, -.08)], [(-.2, .16), (-.04, .22), (.06, .36)], [(.38, -.34), (.24, -.2), (.28, -.04), (.16, .06)], [(.24, -.2), (.08, -.28), (.0, -.4)]): tube([(x, z, .405) for x, z in l], .008, W)
    [sph(r, mat('#ffffff', .15, coat=1), x, y, .39, s=(1.2, 1, .35)) for x, y, r in ((-.4, .43, .09), (-.27, .46, .07), (.42, -.42, .09), (.3, -.46, .07), (.43, -.28, .06))]
def tray():
    n = 7; w = n + .44; F = mat('#f4f1ff', .2, coat=.9); D = mat('#2b3566', .7, coat=0); plate_ = lambda W_, H_, r, h, m, z, b: put(plate(rrect(W_, H_, r, z=-H_ / 2, n=10), h, m, b), rx=-pi / 2, z=z)
    put(plate(rrect(w, 1.42, .3, z=-.71, n=12), .34, F, .07, holes=(rrect(w - .28, 1.14, .2, z=-.57, n=12),)), rx=-pi / 2, z=.17); plate_(w - .16, 1.26, .22, .06, D, .06, .01)
    for i in range(n): plate_(.9, .98, .13, .03, mat('#3a4680', .7, coat=0), .1, .012).location.x += i - (n - 1) / 2
def sign(f):
    s = render.stage(96); f(); return s
def arrow(pts, m, r=.075): tube(pts, r, m, curve=True)
def head(x, z, a, m, k=1): plate([(q[0] * k, q[1] * k) for q in ((-.2, 0), (.2, 0), (0, .25))], .16, m, .035, x=x, z=z, ry=a)
def undo(): m = mat('#3fa9ff', .12, coat=1); arrow([(.33 * math.sin(a), 0, .33 * math.cos(a) - .06) for a in [-.75 + i * .26 for i in range(17)]], m, .085); head(-.2, .2, -2.25, m, 1.15)
def wand():
    tube([(-.36, 0, -.42), (.06, 0, .06)], .055, mat('#6a3fd8', .15, coat=1)); tube([(-.41, 0, -.476), (-.33, 0, -.385)], .066, mat('#ffc22e', .2, coat=1)); st = lambda r: [(r * (1 if i % 2 == 0 else .5) * math.sin(i * pi / 5), r * (1 if i % 2 == 0 else .5) * math.cos(i * pi / 5)) for i in range(10)]
    plate(st(.33), .2, mat('#ffcb20', .15, coat=1, glow=.2), .06, x=.16, z=.17, ry=.3, y=-.05); [plate(st(r), .1, mat(c, .15, coat=1, glow=.15), .02, x=x, z=z, ry=a) for x, z, r, a, c in ((-.3, .28, .13, .2, '#ff7ac0'), (.38, -.26, .12, .5, '#6fd0ff'), (-.12, .47, .08, 0, '#ffffff'))]
def mix():
    A, B = mat('#37c86a', .12, coat=1), mat('#ff9a2a', .12, coat=1); arrow([(-.42, .06, .22), (-.2, .06, .2), (.0, .06, 0), (.18, .06, -.2), (.26, .06, -.21)], A, .08); head(.24, -.21, pi / 2, A, 1.05); arrow([(-.42, -.06, -.22), (-.2, -.06, -.2), (.0, -.06, 0), (.18, -.06, .2), (.26, -.06, .21)], B, .08); head(.24, .21, pi / 2, B, 1.05)
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True); only = sys.argv[2:]
    for f, w, h in ((tile, 1.04, 1.12), (back, 1.04, 1.12), (ice, 1.1, 1.2), (tray, 7.6, 1.64)):
        if only and f.__name__ not in only: continue
        s = stage(w, h, (0, .15)); f(); render.shoot(s, f'{out}/{f.__name__}.png')
    for f in (undo, wand, mix):
        if only and f.__name__ not in only: continue
        render.shoot(sign(f), f'{out}/{f.__name__}.png')
