# The six fruits: python fruit.py <out folder> [names]. All with the same light, leaves and stalks, so that they belong together
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from studio import *
F = {}
def fruit(f): F[f.__name__] = f; return f
LEAF = lambda: skin('#35a83a', '#1f8a34', '#6cc63e', rough=.34, coat=.45, sss=.05); STALK = lambda: skin('#7d5a2a', '#5f8a2e', '#8a5a34', rough=.6, coat=.1, sss=0)
def leaf(a, L=.55, w=.19, at=(0, 0), z=.1, m=None):  # with a vein in the middle, folded a little along it
    d = V((math.sin(a), math.cos(a))); s = V((d.y, -d.x)); c = V(at); m = m or LEAF(); q = lambda u, v: tuple(c + d * L * u + s * w * v)
    pillow(curve([q(0, 0), q(.22, .75), q(.55, 1), q(.85, .5), q(1.04, 0), q(.85, -.5), q(.55, -1), q(.22, -.75)], 6), .08, m, z, .8); pr = [q(.0, 0), q(.35, .06), q(.7, .02), q(.96, 0)]; tube([(x, y, z + h) for (x, y), h in zip(pr, (.05, .085, .085, .03))], .013, gloss('#a8dc62', .4), .006, 8)
def stalk(p, r=.055): tube(p, r, STALK(), r * 1.15)
@fruit
def strawberry():
    lathe([(0, -.98), (.16, -.93), (.45, -.62), (.7, -.15), (.77, .2), (.64, .48), (.3, .58), (0, .56)], skin('#f20f2c', '#d2001e', '#ff3a3a', rough=.16, sss=.15)); R = [.33, .5, .635, .735, .775, .7]; seed = gloss('#ffdc6a', .3); pit = gloss('#b8001c', .35)
    for i in range(6):
        for j in range(11): y = -.76 + i * .225; r = R[i]; a = (j + i % 2 * .5) * 2 * pi / 11; ball(.056, (math.sin(a) * r * .985, y, math.cos(a) * r * .985), pit, (1, 1.45, .55), 2); ball(.036, (math.sin(a) * r * 1.01, y, math.cos(a) * r * 1.01), seed, (.95, 1.5, .8), 2)
    m = LEAF()
    for i in range(8): a = i * 2 * pi / 8; q = pillow(curve([(0, 0), (.15, .22), (.12, .42), (0, .66), (-.12, .42), (-.15, .22)], 6), .05, m, 0, .8); q.matrix_world = Matrix.Translation((0, .57, 0)) @ Matrix.Rotation(a, 4, 'Y') @ Matrix.Rotation(1.25 + .25 * (i % 2), 4, 'X')
    stalk([(0, .55, 0), (.03, .8, .02), (.13, 1.0, .02)]); turnall(rx=.3, rz=-.15)
@fruit
def orange():
    pillow(circle(1), .12, skin('#ff7a00', '#f06400', '#ff9210', rough=.35, bump=(26, .25)), 0, .45, back=5); slab(circle(.905), .05, gloss('#fff0d0', .5), .1, .02); m = mat('pulp', '#ff8412', .12, trans=.25, coat=1, glow='#ff8800', glows=.22, bump=(5, .5)); m2 = mat('sac', '#ffa83a', .12, trans=.3, coat=1, glow='#ff9a10', glows=.25); random.seed(4)
    for i in range(9):
        a = i * 2 * pi / 9; o = [(math.sin(a + t) * r, math.cos(a + t) * r) for t, r in ((0, .1), (-.27, .52), (-.29, .78), (-.15, .83), (0, .845), (.15, .83), (.29, .78), (.27, .52))]; pillow(curve(o, 5), .1, m, .13, .5)
        for _ in range(7): r = random.uniform(.34, .76); t = random.uniform(-.2, .2); x, y = math.sin(a + t) * r, math.cos(a + t) * r; k = .07; tube([(x - math.sin(a) * k, y - math.cos(a) * k, .222), (x, y, .232), (x + math.sin(a) * k, y + math.cos(a) * k, .222)], .012, m2, .022, 8)
@fruit
def lemon(): lathe([(0, -1.06), (.1, -1.03), (.2, -.9), (.5, -.68), (.72, -.3), (.76, 0), (.7, .34), (.48, .68), (.2, .88), (.12, 1.0), (0, 1.03)], skin('#ffd60a', '#f5b800', '#ffe640', rough=.27, sss=.15, bump=(16, .28))); turnall(rz=-.8); stalk([(.6, .6, 0), (.7, .7, 0), (.8, .76, 0)]); leaf(.35, .62, .21, (.68, .58), .1); turnall(s=.9, move=(-.03, -.08, 0))
@fruit
def pear(): lathe([(0, .74), (.15, .8), (.3, .74), (.4, .5), (.52, .2), (.74, -.15), (.82, -.46), (.7, -.78), (.4, -.96), (.12, -.94), (0, -.88)], skin('#74c91c', '#4fae1a', '#b4dc34', '#3f8a14', rough=.2, size=13, spot=.4, sss=.15)); stalk([(0, .7, 0), (.02, .92, 0), (.12, 1.1, 0)]); leaf(1.15, .6, .2, (.06, .86), .05); turnall(rz=.12, rx=.1, move=(0, -.06, 0))
@fruit
def blueberry():
    for x, y, z, r in ((-.42, -.26, 0, .58), (.46, -.34, .1, .54), (.04, .42, .2, .6)):
        n = V((x * .25 + .05, y * .25 + .16, 1)).normalized(); ball(r, (x, y, z), skin('#2a5cf0', '#1a3cc0', '#6a92ff', rough=.34, coat=.45, sss=.1), sub=5); c = V((x, y, z)); M = Matrix.Translation(c + n * r * .93) @ n.to_track_quat('Z', 'Y').to_matrix().to_4x4()
        o = pillow(star(5, r * .5, r * .27), .07, skin('#1c3aa8', '#142c88', '#3a5ed8', rough=.45, coat=.2), 0, .5); o.matrix_world = M; o = torus(r * .2, r * .045, gloss('#16308f', .5)); o.matrix_world = M @ Matrix.Translation((0, 0, .06)); o = ball(r * .19, (0, 0, 0), gloss('#0a1850', .7, coat=.1), (1, 1, .3), 3); o.matrix_world = M @ Matrix.Translation((0, 0, .062))
    stalk([(.2, .8, 0), (.3, .98, 0), (.42, 1.06, 0)], .045); leaf(1.15, .58, .2, (.34, .72), 0)
@fruit
def grape():  # a bunch: few round berries, as large and as shaded as the blueberries; a vine leaf and a woody stalk
    for i, (x, y, z, r) in enumerate(((-.63, .3, -.02, .335), (.64, .27, -.02, .34), (.02, .42, -.02, .33), (-.44, -.2, .02, .335), (.46, -.24, .02, .33), (.0, -.8, .04, .315), (-.31, .1, .3, .34), (.33, .06, .32, .345), (-.2, -.52, .16, .33), (.24, -.55, .12, .325), (.01, -.24, .36, .345))):
        ball(r, (x, y, z), skin('#8d20dc', '#5a0fae', '#c069ff', rough=.2, coat=.7, sss=.2), (1, 1.05, 1), 5); ball(.024, (x + .05, y - r * .72, z + r * .72), gloss('#3a0a5a', .6), (1, 1, .5), 2)
    stalk([(-.02, .4, .1), (.0, .74, .1), (.1, .95, .08), (.26, 1.1, .05)], .06); m = skin('#2f9c38', '#1f8434', '#4fb53e', rough=.42, coat=.3, sss=.05); o = curve([(0, -.1), (.2, -.3), (.42, -.22), (.4, -.02), (.62, .1), (.44, .24), (.42, .46), (.2, .4), (0, .66), (-.2, .4), (-.42, .46), (-.44, .24), (-.62, .1), (-.4, -.02), (-.42, -.22), (-.2, -.3)], 5)
    old = set(bpy.context.collection.objects); T_ = Matrix.Translation((-.3, .68, .34)) @ Matrix.Rotation(.75, 4, 'Z') @ Matrix.Rotation(-.25, 4, 'X') @ Matrix.Scale(.74, 4); q = pillow(o, .07, m, 0, .8, c=(0, .02)); q.matrix_world = T_; vein = gloss('#7ecb4c', .4)
    for x, y in ((0, .54), (.44, .1), (-.44, .1)): tube([(0, -.02, .066), (x * .5, y * .5, .07), (x, y, .045)], .013, vein, .005, 8)
    for o in set(bpy.context.collection.objects) - old: o.matrix_world = T_
    turnall(s=.97, move=(0, -.0, 0))
if __name__ == '__main__':
    out = sys.argv[1]; os.makedirs(out, exist_ok=True)
    for n in sys.argv[2:] or F: s = stage(2.4, 2.4, int(os.environ.get('PX', 130)), int(os.environ.get('S', 96)), strength=.75); s.render.threads_mode = 'FIXED'; s.render.threads = 2; F[n](); shoot(s, f'{out}/{n}.png')
