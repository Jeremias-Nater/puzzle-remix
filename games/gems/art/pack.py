# Puts the renders together for the game: python pack.py <gems> <props> <worlds>   makes ../pictures/*.webp, ../cover.webp is made by cover.py
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from develop import *
G, P, WO = sys.argv[1:4]; out = os.path.dirname(os.path.abspath(__file__)) + '/../pictures'; os.makedirs(out, exist_ok=True); S, COLS = 256, 8
ORDER = ['ruby', 'amber', 'topaz', 'emerald', 'sapphire', 'amethyst', 'star', 'arrow', 'ring', 'wing', 'rock1', 'rock2', 'rock3', 'ice1', 'ice2', 'slab1', 'slab2', 'crown', 'goblet', 'dark1', 'dark2', 'lamp1', 'lamp2', 'bit1', 'bit2', 'chip', 'hammer']  # the same as in game.js
SIZE = {'ruby': .94, 'amber': .95, 'topaz': .89, 'emerald': .99, 'sapphire': 1.03, 'amethyst': .97}  # so that all gems look equally large
sheet = Image.new('RGBA', (S * COLS, S * -(-len(ORDER) // COLS)))
for i, n in enumerate(ORDER):
    im = finish(Image.open(f'{G if n in RAMPS else P}/{n}.png').convert('RGBA'), n); k = SIZE.get(n, 1) * S / im.width; box = im.getbbox(); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS)
    if n in RAMPS: b = im.getbbox(); dx, dy = (b[0] + b[2]) / 2, (b[1] + b[3]) / 2  # in the middle of its place
    else: dx = dy = im.width / 2
    t = Image.new('RGBA', (S, S)); t.paste(im, (round(S / 2 - dx), round(S / 2 - dy))); sheet.paste(t, (i % COLS * S, i // COLS * S))
    if n in ('hammer', 'star', 'ruby', 'sapphire'): b = t.getbbox(); t.crop(b).resize([round(q * 96 / max(b[2] - b[0], b[3] - b[1])) for q in (b[2] - b[0], b[3] - b[1])], Image.LANCZOS).save(f'{out}/{n}.webp', quality=88, method=6)
sheet.save(out + '/gems.webp', quality=90, method=6, alpha_quality=95)
for f in sorted(os.listdir(WO)):
    im = Image.open(f'{WO}/{f}').convert('RGB'); a = np.asarray(im).astype(np.float32) / 255; h, w, _ = a.shape; y, x = np.mgrid[0:h, 0:w]; r = np.hypot((x - w / 2) / w * 1.25, (y - h * .48) / h * 1.2); l = a.mean(-1, keepdims=True); a = l + (a - l) * 1.12; a = np.clip(a, 0, 1) ** 1.35 * np.clip(1.12 - r[..., None] ** 2 * 1.3, .35, 1.1)
    Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).resize((720, 1281), Image.LANCZOS).save(f'{out}/{f[:-4]}.webp', quality=80, method=6)
print(sum(os.path.getsize(f'{out}/{f}') for f in os.listdir(out)) // 1024, 'KB')
