# Puts the drawings together for the game: python pack.py <goods folder> <shop folder>   makes ../pictures/*.webp, ../cover.webp and ../goods.js
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from PIL import Image, ImageEnhance, ImageStat; import re
src, shop = sys.argv[1:3]; here = os.path.dirname(os.path.abspath(__file__)); out = here + '/../pictures'; os.makedirs(out, exist_ok=True)
names = re.findall(r'^@good\ndef (\w+)', open(here + '/models.py').read(), re.M); W, H, COLS = 248, 320, 10
def fill(im): # as large as the place on the shelf allows; the foot stays where it is
    x0, y0, x1, y1 = im.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox(); foot = H - .13 * 200; k = min(1.05 * 200 / (2 * max(W / 2 - x0, x1 - W / 2)), 1.43 * 200 / (foot - y0), 1.28); w, h = round(W * k), round(H * k); big = im.resize((w, h), Image.LANCZOS); out = Image.new('RGBA', (W, H)); out.paste(big, (round((W - w) / 2), round(foot - foot * k))); return out
def vivid(im, sat=1.1, con=1.05): # a little more colour, the edge stays as it is
    a = im.getchannel('A'); rgb = ImageEnhance.Contrast(ImageEnhance.Color(im.convert('RGB')).enhance(sat)).enhance(con); rgb.putalpha(a); return rgb
sheet = Image.new('RGBA', (W * COLS, H * -(-len(names) // COLS))); dots = []
for i, n in enumerate(names):
    im = Image.open(f'{src}/{n}.png').convert('RGBA'); assert im.size == (W, H); im = vivid(fill(im)); sheet.paste(im, (i % COLS * W, i // COLS * H)); q = im.convert('RGB').convert('HSV'); a = im.getchannel('A').point(lambda v: 255 if v > 200 else 0)
    px = [p for p, m in zip(im.convert('RGB').getdata(), a.getdata()) if m]; assert px, n; px.sort(key=lambda p: max(p) - min(p)); px = px[len(px) // 2:]; dots.append('#%02x%02x%02x' % tuple(sum(p[k] for p in px) // len(px) for k in range(3)))
sheet.save(out + '/goods.webp', quality=86, method=6, alpha_quality=90)
for f in sorted(os.listdir(shop)):
    if not f.endswith('.png'): continue
    im = Image.open(f'{shop}/{f}'); n = f[:-4]
    if n == 'cover':
        back = Image.linear_gradient('L').resize(im.size); wall = Image.composite(Image.new('RGBA', im.size, '#ff9d5c'), Image.new('RGBA', im.size, '#ffe3a1'), back); wall.alpha_composite(vivid(im.convert('RGBA'))); wall.convert('RGB').resize((600, 800), Image.LANCZOS).save(here + '/../cover.webp', quality=84, method=6)
    else: vivid(im.convert('RGBA')).save(f'{out}/{n}.webp', quality=84, method=6, alpha_quality=90)
open(here + '/../goods.js', 'w').write('// Made by art/pack.py: the goods in pictures/goods.webp, in the order of ABC in rules.js, and the main colour of each, for the sparks\nexport const SHEET = {w: %d, h: %d, cols: %d}, GOODS = %s, COLORS = %s;\n' % (W, H, COLS, str(names), str(dots)))
print(sum(os.path.getsize(f'{out}/{f}') for f in os.listdir(out)) // 1024, 'KB', os.path.getsize(out + '/goods.webp') // 1024)
