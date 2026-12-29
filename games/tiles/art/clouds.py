# Soft, lit clouds for the landscapes: python clouds.py <landscapes> [names]   needs <name>.png, <name>-sky.png and <name>-mask.png there (see land.py) and writes <name>.png into <landscapes>/../lands
# A cloud is a block of air: how thick it is comes from many balls with noise on them, how bright from how much of it lies towards the sun
import sys, os, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, zoom, map_coordinates
def fbm(shape, q, scale, octaves=5, gain=.55):
    out = np.zeros(shape, np.float32); a = 1; t = 0
    for i in range(octaves):
        s = max(1.5, scale / 2 ** i); g = q.standard_normal([int(np.ceil(n / s)) + 3 for n in shape]).astype(np.float32); c = np.meshgrid(*[np.arange(n, dtype=np.float32) / s + 1 for n in shape], indexing='ij'); n = map_coordinates(g, c, order=1 if s < 3 else 3, mode='nearest', prefilter=False); out += a * n / (n.std() + 1e-6); t += a * a; a *= gain
        if s <= 1.5: break
    return out / t ** .5
def cloud(seed, w=420, h=230, d=110, puffs=46, tall=1.0): # gives (brightness, cover), h by w
    q = np.random.default_rng(seed); z, y, x = np.meshgrid(*[np.arange(n, dtype=np.float32) for n in (d, h, w)], indexing='ij'); f = np.full((d, h, w), -9, np.float32); floor = h * .24
    tops = [(q.uniform(-.55, .55), q.uniform(.55, 1)) for _ in range(3)]
    for i in range(puffs):
        u = np.clip(q.normal(0, .42), -.95, .95); top = max(t * np.exp(-((u - c) / .3) ** 2) for c, t in tops) * tall; v = q.uniform(0, 1) ** .8 * top; r = (.09 + .13 * (1 - abs(u)) * (1 - .45 * v)) * q.uniform(.75, 1.25) * h * 1.15
        cx, cy, cz = w * (.5 + u * .40), floor + v * h * .5 + r * .3, d * (.5 + q.normal(0, .13)); f = np.maximum(f, 1 - np.sqrt((x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2) / r)
    n = fbm((d, h, w), q, 34, 5, .6); bil = 1 - np.abs(fbm((d, h, w), q, 26, 4, .5)); s = f + .10 * n + .16 * (bil - .3); s -= .9 * np.clip((floor - y) / (h * .10), 0, 1) # flat below, but not cut off
    e = np.minimum(np.minimum(x, w - 1 - x) / (w * .06), np.minimum(y, h - 1 - y) / (h * .06)); s -= np.clip(1 - e, 0, 1) * 1.5
    den = np.clip(s / .22, 0, 1) ** 1.3 * .085
    # light from above, the left and the front: the sum of the air along that way
    sl = np.zeros_like(den); acc = np.zeros((d, w), np.float32); sx, sz = -.62, -.55
    for k in range(h - 1, -1, -1): acc = map_coordinates(acc, np.meshgrid(np.arange(d) + sz, np.arange(w) + sx, indexing='ij'), order=1, mode='constant').astype(np.float32); sl[:, k, :] = acc; acc = acc + den[:, k, :] * 1.25
    sl = gaussian_filter(sl, 1.2); lit = .62 * np.exp(-sl * 1.15) + .38 * np.exp(-sl * .22); amb = .35 + .65 * np.clip((y - floor * .7) / (h * .6), 0, 1); L = lit * .78 + amb * .22
    T = np.ones((h, w), np.float32); C = np.zeros((h, w), np.float32)
    for k in range(d): a = 1 - np.exp(-den[k] * 1.5); C += T * a * L[k]; T *= 1 - a
    A = 1 - T; return (C / np.maximum(A, 1e-4))[::-1], A[::-1]
def wisps(seed, w=700, h=150): # thin streaks high up
    q = np.random.default_rng(seed); n = fbm((h, w // 5), q, 22, 5, .6); n = zoom(n, (1, 5), order=1)[:, :w]; e = np.minimum(np.arange(w), np.arange(w)[::-1]) / (w * .25); g = np.sin(np.linspace(0, np.pi, h))[:, None]; return np.ones((h, n.shape[1]), np.float32), np.clip((n - .1) * .4, 0, .55) * g * np.clip(e, 0, 1)[None, :n.shape[1]]
MOON = {'winter': (.812, .033, .079), 'oasis': (.252, .0188, .099)} # where it is, and its radius, as parts of the width (height for the second)
def moon(img, n): # seas and craters on the plain disc, a softer edge, and light in the air around it
    H, W = img.shape[:2]; mx, my, mr = MOON[n]; mx *= W; my *= H; mr *= W; y, x = np.mgrid[0:H, 0:W].astype(np.float32); d = np.hypot(x - mx, y - my) / mr; q = np.random.default_rng(5)
    disc = gaussian_filter(((img.min(2) > .93) & (d < 1.12)).astype(np.float32), .8); k = int(mr * 3); sea = np.clip(fbm((k, k), q, mr * .8, 5, .5) * .5 + .1, 0, 1); f = np.zeros((H, W), np.float32); ox, oy = int(mx - k / 2), int(my - k / 2); a, b = max(0, oy), max(0, ox); part = sea[a - oy:, b - ox:][:H - a, :W - b]; f[a:a + part.shape[0], b:b + part.shape[1]] = part; pit = np.zeros((H, W), np.float32)
    for _ in range(16): r = q.uniform(.05, .17); t = q.uniform(0, 6.28); v = q.uniform(0, .8); e = np.hypot(x - mx - np.cos(t) * v * mr, y - my - np.sin(t) * v * mr) / (r * mr); side = ((x - mx - np.cos(t) * v * mr) + (y - my - np.sin(t) * v * mr)) / (r * mr); pit += np.where(e < 1, -.05 + .07 * side, .05 * np.exp(-((e - 1.08) / .12) ** 2))
    shade = 1 - .16 * f + pit * .8 - .12 * np.clip(d, 0, 1) ** 4; c = np.clip(shade[..., None], 0, 1) * hx('#fff6dc'); img = img * (1 - disc[..., None]) + c * disc[..., None]
    halo = (.42 * np.exp(-np.clip(d - 1, 0, 9) * 2.2) + .22 * np.exp(-np.clip(d - 1, 0, 9) * .7)) * (1 - disc); return 1 - (1 - np.clip(img, 0, 1)) * (1 - halo[..., None] * hx('#ffe9c8'))
hx = lambda c: np.array([int(c[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255
# light and shadow colour, how much of it is there, then the clouds: (which, x, y of the base, width), all as parts of the picture's width and height; from the farthest to the nearest
SKY = {
 'coast': ('#ffffff', '#8fb6e6', 1, [(3, .80, .385, .55), (1, .22, .392, .5), (2, .92, .27, .75), (0, .10, .245, .95), (4, .66, .12, .85)]),
 'canyon': ('#fffaf0', '#c9a7b4', 1, [(3, .52, .27, .5), (1, .05, .19, .8), (2, .88, .165, .85), (4, .35, .06, .8)]),
 'alps': ('#ffffff', '#93b4e4', 1, [(3, .5, .21, .55), (0, .12, .135, .95), (2, .78, .09, .9)]),
 'hills': ('#fffdf5', '#a5b8e0', 1, [(3, .75, .33, .55), (1, .2, .30, .7), (2, .85, .2, .9), (0, .15, .12, .95)]),
 'lagoon': ('#ffffff', '#86bbe8', 1, [(3, .25, .36, .5), (1, .85, .33, .6), (2, .1, .23, .85), (0, .8, .15, 1.0)]),
 'winter': ('#d9c6f5', '#5a5596', .8, [(3, .3, .30, .6), (2, .9, .24, .8), (1, .12, .15, .8)]),
 'blossom': ('#fff8fb', '#b9a9dc', 1, [(3, .7, .27, .5), (1, .15, .2, .8), (2, .88, .12, .9)]),
 'castle': ('#fff6e6', '#c3a3bd', 1, [(3, .22, .3, .5), (1, .85, .26, .7), (2, .08, .17, .85), (0, .75, .09, .95)]),
 'oasis': ('#ffd0a0', '#94609f', .9, [(3, .3, .30, .6), (1, .85, .25, .7), (2, .02, .175, .7)]),
 'windmills': ('#ffffff', '#93b6e6', 1, [(3, .2, .4, .5), (3, .8, .375, .5), (1, .72, .3, .7), (2, .08, .245, .85), (0, .75, .15, 1.05), (4, .2, .07, .8)]),
}
LIB = {}
def lib(i):
    f = f'{sys.argv[1]}/cloud{i}.npy' # made once, kept beside the renders
    if i not in LIB and os.path.exists(f): LIB[i] = tuple(np.load(f))
    if i not in LIB: LIB[i] = cloud([7, 21, 33, 48, 52][i], tall=[1, .8, .95, .5, .85][i], puffs=[60, 46, 52, 40, 48][i]); np.save(f, np.stack(LIB[i]))
    return LIB[i]
def place(img, br, al, cx, base, w, lo, hi, k):
    H, W = img.shape[:2]; w = int(w * W); h = int(br.shape[0] * w / br.shape[1]); b = np.asarray(Image.fromarray(br).resize((w, h), Image.BICUBIC)); a = np.clip(np.asarray(Image.fromarray(al).resize((w, h), Image.BICUBIC)), 0, 1) * k; x0, y0 = int(cx * W - w / 2), int(base * H - h * .78)
    X0, Y0, X1, Y1 = max(0, x0), max(0, y0), min(W, x0 + w), min(H, y0 + h); 
    if X1 <= X0 or Y1 <= Y0: return
    b = b[Y0 - y0:Y1 - y0, X0 - x0:X1 - x0, None]; a = a[Y0 - y0:Y1 - y0, X0 - x0:X1 - x0, None]; t = np.clip((b - .22) / .5, 0, 1); t = t * t * (3 - 2 * t); c = lo + (hi - lo) * t; p = img[Y0:Y1, X0:X1]; far = np.clip(.22 - w / W * .22, 0, .2); c = c * (1 - far) + p * far; p[:] = p * (1 - a) + c * a
def do(d, n):
    rd = lambda s, m: np.asarray(Image.open(f'{d}/{n}{s}.png').convert(m), np.float32) / 255; full = rd('', 'RGB'); sky = rd('-sky', 'RGB').copy(); al = rd('-mask', 'RGBA')[..., 3:]; hi, lo, k, cs = SKY[n]; hi, lo = hx(hi), hx(lo)
    if n == 'oasis': # stars and moon belong behind the clouds
        h = int(.33 * len(al)); al = al.copy(); sky[:h] = full[:h] * al[:h] + sky[:h] * (1 - al[:h]); al[:h] = 0; sky = moon(sky, n).astype(np.float32)
    b, a = wisps(len(n)); place(sky, b, a, .55, .10, 1.5, hi, hi, .8 * k)
    for i, x, y, w in cs: place(sky, *lib(i), x, y, w, lo, hi, k)
    out = np.where(al > .995, full, full * al + sky * (1 - al)); out = moon(out, n) if n == 'winter' else out; o = os.path.dirname(d.rstrip('/')) + '/lands'; os.makedirs(o, exist_ok=True); Image.fromarray((np.clip(out, 0, 1) * 255 + .5).astype(np.uint8)).save(f'{o}/{n}.png')
if __name__ == '__main__':
    for n in sys.argv[2:] or SKY:
        if os.path.exists(f'{sys.argv[1]}/{n}-mask.png'): do(sys.argv[1], n); print(n, flush=True)
