# Puts the drawings together: python pack.py <people> <seats> <things> <places>   makes ../pictures/*.webp and ../pictures.js
import sys, os, json; from PIL import Image, ImageEnhance
people, seats, things, places = sys.argv[1:5]; here = os.path.dirname(os.path.abspath(__file__)); out = here + '/../pictures'; os.makedirs(out, exist_ok=True)
PARTS = ['stand', 'sit', 'ok', 'blink', 'happy', 'sad']
# sets of sheets: what the first hundred levels need, and what comes later. ending: guests, what they carry, icons, places
SETS = {'': (['rosa', 'kuno', 'hedi', 'anton', 'frieda', 'emil', 'gerda', 'otto', 'selma', 'yusuf', 'mira', 'paul'], ['dog', 'horn', 'cheese'], ['tree', 'flower', 'window', 'door', 'shade', 'wave', 'stove', 'palm', 'castle', 'popcorn', 'star', 'end', 'two', 'alone', 'tip', 'bouquet'], ['garden', 'cabin', 'ship', 'inn', 'beach', 'theatre']),
 '2': (['greta', 'nils', 'yuki', 'hugo', 'amara', 'viktor'], ['cactus', 'cake', 'parrot'], ['fish', 'turtle', 'barn', 'hay', 'chick', 'heart', 'snowman', 'books', 'lamp', 'globe', 'balloon', 'ball', 'blossom', 'lantern', 'hat', 'glasses', 'beard'], ['aquarium', 'farm', 'market', 'library']),
 '3': ([], [], [], ['circus', 'blossom']), # and the single seats of the twelve places up to here
 '4': (['lotte', 'carlos', 'priya', 'finn', 'nadia', 'werner'], ['guitar', 'teddy', 'fishbowl'], ['planet', 'rocket', 'waterfall', 'fire', 'cupcake', 'teapot', 'crown', 'knight', 'train', 'clock', 'slide', 'duck', 'kitty', 'full'], ['space', 'jungle', 'cafe']), '5': ([], [], [], ['hall', 'station', 'pool'])} # with their own single seats
def vivid(im, sat=1.08, con=1.04): a = im.getchannel('A'); rgb = ImageEnhance.Contrast(ImageEnhance.Color(im.convert('RGB')).enhance(sat)).enhance(con); rgb.putalpha(a); return rgb
def cut(im): # without the empty border; where the rest was
    b = im.getchannel('A').point(lambda v: 255 if v > 5 else 0).getbbox(); b = (max(0, b[0] - 1), max(0, b[1] - 1), min(im.width, b[2] + 1), min(im.height, b[3] + 1)); return im.crop(b), b
def sheet(items, width, name, quality=88): # rows of about equal height; items: key, picture, middle x and foot y in it, pixels per unit
    place = {}; x = y = h = 0; put = []
    for key, im, ox, oy, px in sorted(items, key=lambda i: -i[1].height):
        if x + im.width > width: x = 0; y += h + 2; h = 0
        put.append((im, x, y)); place[key] = [x, y, im.width, im.height, round(ox / px, 4), round(oy / px, 4), px]; x += im.width + 2; h = max(h, im.height)
    s = Image.new('RGBA', (width, y + h)); [s.paste(im, (x, y)) for im, x, y in put]; s.save(f'{out}/{name}.webp', quality=quality, method=6, alpha_quality=92); print(name, s.size, os.path.getsize(f'{out}/{name}.webp') // 1024, 'KB'); return place
def load(f, w, up): im = vivid(Image.open(f).convert('RGBA')); px = im.width / w; q, b = cut(im); return q, im.width / 2 - b[0], im.height - up * px - b[1], px
# Without a new drawing of something the one in the pictures so far is taken: so a folder may hold only what is new. A sheet with nothing new stays as it is
OLD = json.loads(open(here + '/../pictures.js').read().split('PICTURES = ')[1].rstrip().rstrip(';')); SH = {}
def kept(name, key): x, y, w, h, ox, oy, px = OLD[name][key]; SH.setdefault(name, Image.open(f'{out}/{name}.webp').convert('RGBA')); return SH[name].crop((x, y, x + w, y + h)), ox * px, oy * px, px
def made(name, width, items): # items: key, file, how to load it
    return sheet([(k, *(load_(f) if os.path.exists(f) else kept(name, k))) for k, f, load_ in items], width, name) if any(os.path.exists(f) for _, f, _ in items) else OLD.get(name) or exit(f'nothing for {name}')
def icon(z, up):
    def go(f): im, *_ = load(f, 1.4, up); k = z / max(im.size); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS); return im, im.width / 2, im.height / 2, 104
    return go
def bench(n): # the soft shadow ends before the edge of the picture
    def go(f): im = Image.open(f).convert('RGBA'); a = im.getchannel('A').point(lambda v: 0 if v < 26 else round((v - 26) * 255 / 229)); im.putalpha(a); px = im.width / (n + .8); q, b = cut(vivid(im)); return q, im.width / 2 - b[0], im.height / 2 + .5 * px - b[1], px
    return go
A = {}
for e, (G, CARRY, ICONS, PL) in SETS.items():
    singles = [(f'{p}1', f'{seats}/{p}1.png', bench(1)) for p in ([p for k in ('', '2', '3') for p in SETS[k][3]] if e == '3' else PL if e in '45' and e else [])]
    if G: A['guests' + e] = made('guests' + e, 2040, [(f'{g}-{p}', f'{people}/{g}-{p}.png', lambda f: load(f, 1.4, .34)) for g in G for p in PARTS] + [(c, f'{things}/{c}.png', lambda f: load(f, 1.4, .08)) for c in CARRY])
    if G: A['icons' + e] = made('icons' + e, 800, [(n, f'{things}/{n}.png', icon(104, .7)) for n in ICONS + CARRY] + [(g, f'{people}/{g}-ok.png', icon(112, .34)) for g in G])
    A['benches' + e] = made('benches' + e, 1740, [(f'{p}{n}', f'{seats}/{p}{n}.png', bench(n)) for p in PL for n in (2, 3, 4)] + singles + ([] if e else [('cat', f'{things}/cat.png', lambda f: load(f, 1.4, .08))]) + ([('suitcase', f'{things}/suitcase.png', lambda f: load(f, 1.4, .08))] if e == '4' else []))
    for p in PL:
        f = f'{places}/{p}.png'
        if os.path.exists(f): vivid(Image.open(f).convert('RGBA')).convert('RGB').resize((1350, 2010), Image.LANCZOS).save(f'{out}/{p}.webp', quality=80, method=6); print(p, os.path.getsize(f'{out}/{p}.webp') // 1024, 'KB')
open(here + '/../pictures.js', 'w').write('// Made by art/pack.py: where everything is in pictures/*.webp: x, y, width, height, the middle of the feet in it (in units; one unit is one seat), pixels per unit\nexport const PICTURES = ' + json.dumps(A).replace('], "', '],\n"') + ';\n')
for n in ('tip', 'bouquet'):
    if not os.path.exists(f'{things}/{n}.png'): continue
    im, *_ = load(f'{things}/{n}.png', 1.4, .7); k = 120 / max(im.size); im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS).save(f'{out}/{n}.webp', quality=88, method=6) # the power-ups
# the cover: three guests on a bench in the garden
if os.path.exists(f'{places}/garden.png'):
    c = Image.open(f'{places}/garden.png').convert('RGBA'); c = vivid(c); k = c.width / 9 ; c = c.crop((round(k * 2.4), round(k * 1.1), round(k * 6.9), round(k * 7.1))).resize((900, 1200), Image.LANCZOS); u = 262
    def lay(im, ox, oy, px, x, y, turn=0): q = u / px; im = im.resize((round(im.width * q), round(im.height * q)), Image.LANCZOS); im = im.rotate(turn, Image.BICUBIC, center=(ox * q, oy * q - .93 * u)) if turn else im; c.alpha_composite(im, (round(x - ox * q), round(y - oy * q)))
    lay(*bench(3)(f'{seats}/garden3.png'), 450, 860)
    for g, x, t in (('rosa', -1, 3), ('kuno', 0, 0), ('hedi', 1, -3)): lay(*load(f'{people}/{g}-sit.png', 1.4, .34), 450 + x * u, 860); g == 'kuno' and lay(*load(f'{things}/dog.png', 1.4, .08), 450, 860); lay(*load(f'{people}/{g}-happy.png', 1.4, .34), 450 + x * u, 860, t)
    c.convert('RGB').resize((600, 800), Image.LANCZOS).save(here + '/../cover.webp', quality=86, method=6)
