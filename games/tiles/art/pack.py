# Puts the drawings together for the game: python pack.py <icons> <parts> <landscapes>   makes ../pictures/*.webp, ../icons.js and ../cover.webp
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import re; from PIL import Image, ImageEnhance, ImageFilter, ImageDraw; from look import outline
src, parts, lands = sys.argv[1:4]; here = os.path.dirname(os.path.abspath(__file__)); out = here + '/../pictures'; os.makedirs(out, exist_ok=True); names = re.findall(r'^@icon\ndef (\w+)', open(here + '/icons.py').read(), re.M); S, COLS = 200, 8
def vivid(im, sat=1.12, con=1.05, light=1.0): a = im.convert('RGBA').getchannel('A'); q = ImageEnhance.Brightness(ImageEnhance.Contrast(ImageEnhance.Color(im.convert('RGB')).enhance(sat)).enhance(con)).enhance(light); q.putalpha(a); return q
def icon(n): # as large as the tile allows, in the middle
    im = outline(vivid(Image.open(f'{src}/{n}.png').convert('RGBA')), 5); b = im.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox(); im = im.crop(b); k = min((S - 4) / max(im.size), 1.08 * (S - 4) / (im.width * im.height) ** .5 if im.width * im.height > .8 * max(im.size) ** 2 else 9) ; k = min(k, (S - 4) / max(im.size)); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS); o = Image.new('RGBA', (S, S)); o.paste(im, ((S - im.width) // 2, (S - im.height) // 2)); return o
sheet = Image.new('RGBA', (S * COLS, S * -(-len(names) // COLS))); dots = []
for i, n in enumerate(names):
    im = icon(n); sheet.paste(im, (i % COLS * S, i // COLS * S)); px = [p[:3] for p in im.get_flattened_data() if p[3] > 250]; px.sort(key=lambda p: max(p) - min(p)); px = px[len(px) // 2:]; dots.append('#%02x%02x%02x' % tuple(sum(p[k] for p in px) // len(px) for k in range(3)))
sheet.save(out + '/icons.webp', quality=88, method=6, alpha_quality=92); open(here + '/../icons.js', 'w').write('// Made by art/pack.py: the pictures in pictures/icons.webp, in the order of ABC in rules.js, and the main colour of each, for the sparks\nexport const SHEET = {size: %d, cols: %d}, ICONS = %s, COLORS = %s;\n' % (S, COLS, str(names), str(dots)))
def part(n, w, **k): im = Image.open(f'{parts}/{n}.png').convert('RGBA'); im = vivid(im, **k); return im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
TILE = part('tile', 260, light=1.09, sat=1.25); TILE.save(out + '/tile.webp', quality=90, method=6)
for n, w in (('back', 260), ('ice', 275), ('tray', 1330), ('undo', 144), ('wand', 144), ('mix', 144)): part(n, w, light=1.04).save(out + f'/{n}.webp', quality=88, method=6)
for f in sorted(os.listdir(lands)):
    if f.endswith('.png'): vivid(Image.open(f'{lands}/{f}').convert('RGBA'), 1.14, 1.06, 1.02).convert('RGB').save(f'{out}/{f[:-4]}.webp', quality=80, method=6)
# the cover: tiles in front of a landscape
if os.path.exists(f'{lands}/alps.png'):
    W, H = 600, 800; b = vivid(Image.open(f'{lands}/alps.png').convert('RGBA'), 1.14, 1.06); k = W / b.width; b = b.resize((W, round(b.height * k)), Image.LANCZOS); b = b.crop((0, 150, W, 150 + H)).filter(ImageFilter.GaussianBlur(1.2))
    def tile(n, w, a, x, y, dark=0):
        t = TILE.copy(); q = icon(n).resize((196, 196), Image.LANCZOS); t.alpha_composite(q, (32, 24)); 
        if dark: d = Image.new('RGBA', t.size, (22, 26, 58, dark)); d.putalpha(t.getchannel('A').point(lambda v: v * dark // 255)); t.alpha_composite(d)
        t = t.resize((w, round(t.height * w / t.width)), Image.LANCZOS); p = Image.new('RGBA', (w * 2, w * 2)); p.paste(t, (w // 2, w // 2)); p = p.rotate(a, Image.BICUBIC); s = Image.new('RGBA', p.size, (16, 20, 50, 0)); s.putalpha(p.getchannel('A').point(lambda v: v * 120 // 255)); s = s.filter(ImageFilter.GaussianBlur(w / 16)); b.alpha_composite(s, (max(0, x - w), max(0, y - w + w // 14))) if x >= w and y >= w else b.paste(Image.alpha_composite(b.crop((x - w, y - w + w // 14, x + w, y + w + w // 14)), s), (x - w, y - w + w // 14)); c = (x - w, y - w, x + w, y + w); b.paste(Image.alpha_composite(b.crop(c), p), c[:2])
    for n, x, y in (('drop', 160, 285), ('leaf_', 300, 285), ('crown', 440, 285), ('bolt', 160, 435), ('fish', 440, 435), ('sunflower', 160, 585), ('heart', 440, 585), ('acorn', 300, 585)): tile(n, 146, 0, x, y, 110)
    for n, x, y in (('strawberry', 230, 360), ('diamond', 370, 360), ('grapes', 230, 512), ('star', 370, 512)): tile(n, 158, 0, x, y)
    tile('cherry', 218, -8, 300, 440); b.convert('RGB').save(here + '/../cover.webp', quality=86, method=6)
print(sum(os.path.getsize(f'{out}/{f}') for f in os.listdir(out)) // 1024, 'KB')
