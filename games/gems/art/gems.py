# The six gems: python gems.py <out folder> [names]
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from studio import *
def poly(n, r=1, a=0, sx=1, sy=1): return [(math.sin(a + i * 2 * pi / n) * r * sx, math.cos(a + i * 2 * pi / n) * r * sy) for i in range(n)]
def drop(n=16):
    o = []
    for i in range(n):
        t = i * 2 * pi / n; x = math.sin(t) * math.sin(t / 2) ** 1.0; o.append((x * 1.0, -math.cos(t) * 1.0))
    return [(x * .92, y) for x, y in o]
def cutrect(w, h, c): return [(w - c, h), (w, h - c), (w, -h + c), (w - c, -h), (-w + c, -h), (-w, -h + c), (-w, h - c), (-w + c, h)]
def tri(r=1.08, c=.2):  # a triangle with cut corners and slightly round sides
    o = []
    for k in range(3):
        a = k * 2 * pi / 3
        for d, q in ((-c, 1), (c, 1), (pi / 3, .66)): o.append((math.sin(a + d) * r * q, math.cos(a + d) * r * q - .13))
    return o
#        outline, colour, colour of the light inside, size
GEMS = {
    'ruby': (poly(9, .98, 0), '#ff0424', '#ff0020'), 'amber': (poly(6, 1.0, 0, 1.0, 1.02), '#ff5e00', '#ff5000'), 'topaz': (poly(4, 1.12), '#ffc400', '#ffb000'),
    'emerald': (cutrect(.86, .9, .34), '#02c02c', '#00b830'), 'sapphire': (drop(), '#0462ff', '#0a6cff'), 'amethyst': (tri(), '#9a08f8', '#a010ff')}
BEVEL = {'sapphire': .03, 'ruby': .045}
def mids(o, k): return [((o[i][0] + o[(i + 1) % len(o)][0]) / 2 * k, (o[i][1] + o[(i + 1) % len(o)][1]) / 2 * k) for i in range(len(o))]
def cut(o, girdle=.08, top=.5, table=.56, deep=.72, s=1.0):
    cx = sum(p[0] for p in o) / len(o); cy = sum(p[1] for p in o) / len(o); o = [((x - cx) * s, (y - cy) * s) for x, y in o]; k = .885 if len(o) > 4 else .93
    P = [(x, y, z) for x, y in o for z in (-girdle, girdle)] + [(x * table, y * table, top) for x, y in o] + [(x, y, girdle + (top - girdle) * .56) for x, y in mids(o, k)]
    P += [(x, y, -girdle - deep * .4) for x, y in mids(o, .6)] + [(0, 0, -deep * 1.12)]
    return hull([(x + cx, y + cy, z) for x, y, z in P])
def gem(n, s=1):
    o, c, g = GEMS[n]; m = mat(n, c, .02, trans=1, ior=1.62, glow=g, glows=.14); return add(n, cut(o, s=s), m, BEVEL.get(n, .06), 4, above=-.09)
SKY = [(0, .05), (.3, .18), (.42, 1.25), (.5, .12), (.62, .35), (.74, 2.6), (.82, .35), (1, 1.0)]
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for n in sys.argv[2:] or GEMS:
        s = stage(2.4, 2.4, 130, int(os.environ.get('S', 128))); sky(s, SKY); gem(n); shoot(s, f'{out}/{n}.png')
