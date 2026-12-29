# What is done to the pictures after the studio: fuller colours, a dark soft edge, frost
import numpy as np; from PIL import Image, ImageFilter
def arr(im): return np.asarray(im.convert('RGBA')).astype(np.float32) / 255
def img(a): return Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8), 'RGBA')
def blur(m, r): return np.asarray(Image.fromarray((np.clip(m, 0, 1) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(r))).astype(np.float32) / 255
def rgb(h): return np.array([int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)], np.float32)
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
def rich(im, sat=1.18, con=1.1, edge=.42):  # deeper colours, and a dark soft edge that sets a thing off from what lies behind
    a = arr(punch(im, sat, con)); al = a[..., 3]; c = a[..., :3]; e = np.clip((1 - blur(al, im.width / 26)) * 2, 0, 1)[..., None]; c = c * (1 - e * edge * (1 - c.min(-1, keepdims=True) * .4)); y = np.linspace(.06, -.08, im.height)[:, None, None]; return img(np.concatenate([np.clip(c + y * c, 0, 1), al[..., None]], -1))
def finish(im, n): return ice(im, int(n[3])) if n.startswith('ice') else im if n.startswith('bit') else rich(im, 1.12, 1.12, .3) if n.startswith(('rock', 'slab', 'chip', 'dark')) else rich(im)
