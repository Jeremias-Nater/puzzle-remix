# What is done to the gems after the studio: the light and dark of the picture is kept, its colours come from a ramp per gem (deep, full, light, white)
import numpy as np; from PIL import Image, ImageFilter
def arr(im): return np.asarray(im.convert('RGBA')).astype(np.float32) / 255
def img(a): return Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8), 'RGBA')
def blur(m, r): return np.asarray(Image.fromarray((np.clip(m, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32) / 255
def rgb(h): return np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)], np.float32)
RAMPS = {'ruby': ['#4a0018', '#b30022', '#ff1f3d', '#ff7c84', '#fff0ee'], 'amber': ['#6b1c00', '#d44a00', '#ff8412', '#ffbe5c', '#fff6dc'], 'topaz': ['#7a4300', '#e09a00', '#ffd21c', '#ffee7e', '#fffdeb'],
    'emerald': ['#00331c', '#00883a', '#1fce4c', '#86f58e', '#f2fff0'], 'sapphire': ['#04145e', '#0a49cf', '#1f8cff', '#80ccff', '#f2fbff'], 'amethyst': ['#2c0066', '#7412c4', '#b53cff', '#e196ff', '#fdf2ff']}
def develop(im, name, edge=.75, shine=.2, gamma=1.0):
    a = arr(im); c, al = a[..., :3], a[..., 3]; h, w = al.shape; c = c / np.maximum(al[..., None], 1e-3); spec = np.clip((c.min(-1) - .72) / .28, 0, 1)  # the white of real reflections
    l = c.max(-1) * .5 + (c * [.33, .4, .27]).sum(-1) * .5; m = al > .98; lo, hi = np.percentile(l[m], 3), np.percentile(l[m], 97.5); t = np.clip((l - lo) / (hi - lo), 0, 1) ** gamma
    k = np.searchsorted(np.sort(t[m][::23]), t) / len(t[m][::23]); t = t * .6 + k * .4  # every gem uses its whole ramp
    inner = blur(al, w / 24); e = np.clip((1 - inner) * 2, 0, 1); y = np.linspace(1, 0, h)[:, None]; x = np.linspace(1, 0, w)[None]
    t = .17 + .7 * t; t = t * (1 - edge * e * .55) + shine * (y * .75 + x * .25 - .5) * 1.1; t = np.clip(np.maximum(t, spec), 0, 1); R = [rgb(q) for q in RAMPS[name]]; at = [0, .28, .56, .8, 1]
    return img(np.concatenate([np.stack([np.interp(t, at, [q[i] for q in R]) for i in range(3)], -1), al[..., None]], -1))
def punch(im, sat=1.15, con=1.12, dark=0):  # for everything that isn't a gem
    a = arr(im); al = a[..., 3:]; c = a[..., :3]; l = (c * [.3, .59, .11]).sum(-1, keepdims=True); c = np.clip(((l + (c - l) * sat) - .5) * con + .5, 0, 1); return img(np.concatenate([c, al], -1))
def clouds(h, w, seed, cells):  # soft noise, 0 to 1
    r = np.random.default_rng(seed); o = np.zeros((h, w), np.float32); f = 1
    for c in cells: o += np.asarray(Image.fromarray((r.random((c, c)) * 255).astype(np.uint8)).resize((w, h), Image.BICUBIC)).astype(np.float32) / 255 * f; f *= .6
    return (o - o.min()) / (o.max() - o.min())
def ice(im, n):  # frost grows in from the edge with needles, the middle is milky blue glass with a gleam; n: one or two layers
    a = arr(im); al = a[..., 3]; h, w = al.shape; y, x = np.mgrid[0:h, 0:w]; u, v = (x - w / 2) / (w * .425), (y - h / 2) / (h * .425); d = np.clip(1 - (np.abs(u) ** 5 + np.abs(v) ** 5) ** .2, 0, 1); ang = np.arctan2(v, u)
    r = np.random.default_rng(n + 4); k = 120; needle = np.interp((ang + np.pi) / 2 / np.pi * k, np.arange(k + 1), np.append(r.random(k), 0)); reach = (.1 if n == 1 else .17) + (.2 if n == 1 else .26) * needle ** 1.6 + .1 * clouds(h, w, n, (5, 11)); rime = np.clip((reach - d) / .07, 0, 1) * (.72 + .28 * clouds(h, w, n + 9, (24, 60)))
    s = (u + v * .55); gleam = np.exp(-((s + .42) / .1) ** 2) * .5 + np.exp(-((s + .12) / .035) ** 2) * .35; crack = np.zeros((h, w), np.float32)
    if n == 2:
        from PIL import ImageDraw; m = Image.new('L', (w, h)); q = ImageDraw.Draw(m); c = np.array([w * .53, h * .5])
        for i in range(7):
            t = i * 2 * np.pi / 7 + r.uniform(-.3, .3); p = c
            for j in range(4): e = p + np.array([np.cos(t), np.sin(t)]) * w * .1; q.line([*p, *e], fill=255, width=max(1, round(w * (.016 - .003 * j)))); p = e; t += r.uniform(-.55, .55)
        crack = np.asarray(m.filter(ImageFilter.GaussianBlur(w / 300))).astype(np.float32) / 255
    white = np.clip(rime + gleam * .8 + crack * .95, 0, 1); deep = np.clip(1 - d * 3, 0, 1); col = np.array([.66, .9, 1.0]) * (1 - deep[..., None] * .22); col = col + (1 - col) * white[..., None]; low = np.clip(v, 0, 1)[..., None] * np.clip(1 - d * 6, 0, 1)[..., None]; col = col * (1 - low * [.38, .2, .06])
    body = .14 if n == 1 else .24; return img(np.concatenate([col, (al * (body + (1 - body) * np.clip(white * .92 + deep * .25, 0, 1)))[..., None]], -1))
def wing(im):
    a = arr(im); al = a[..., 3]; l = a[..., :3].mean(-1); rim = np.clip((1 - blur(al, 5)) * 2, 0, 1); c = np.stack([.62 + .38 * l, .9 + .1 * l, np.ones_like(l)], -1); return img(np.concatenate([c, (al * np.clip(.45 + l * .4 + rim * .5, 0, 1))[..., None]], -1))
def rainbow(im):  # the star: the hue goes around, the light stays
    import colorsys; a = arr(im); al = a[..., 3]; h, w = al.shape; l = a[..., :3].mean(-1); y, x = np.mgrid[0:h, 0:w]; ang = (np.arctan2(x - w / 2, h / 2 - y) / 2 / np.pi) % 1; r = np.hypot(x - w / 2, y - h / 2) / (w * .44)
    m = al > .98; lo, hi = np.percentile(l[m], 2), np.percentile(l[m], 98); t = np.clip((l - lo) / (hi - lo), 0, 1); hue = (ang + r * .12) % 1; ks = np.arange(7) / 6; cols = np.array([rgb(q) for q in ('#ff2f55', '#ff9a1f', '#ffe02e', '#35e05a', '#2aa8ff', '#b03cff', '#ff2f55')]); full = np.stack([np.interp(hue, ks, cols[:, i]) for i in range(3)], -1)
    T = t[..., None]; edge = np.clip((1 - blur(al, w / 26)) * 2, 0, 1)[..., None]; c = np.where(T < .5, full * (.35 + 1.3 * T), full + (1 - full) * (T - .5) * 1.9); core = np.clip(1 - r / .5, 0, 1)[..., None] ** 1.3; c = c + (1 - c) * core * .75; c = c * (1 - edge * .35); return img(np.concatenate([np.clip(c, 0, 1), al[..., None]], -1))
def finish(im, n): return develop(im, n) if n in RAMPS else rainbow(im) if n == 'star' else wing(im) if n == 'wing' else ice(im, int(n[3])) if n.startswith('ice') else im if n.startswith('bit') else punch(im, 1.2, 1.25) if n.startswith(('rock', 'slab', 'chip')) else punch(im)
if __name__ == '__main__':
    import sys
    for f in sys.argv[2:]: finish(Image.open(f), f.split('/')[-1][:-4]).save(sys.argv[1] + '/' + f.split('/')[-1])
