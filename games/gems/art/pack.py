# Puts the renders together for the game: python pack.py <fruit> <props> <places>   makes ../pictures/*.webp; ../cover.webp is made by cover.py
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from develop import *
FR, PR, PL = sys.argv[1:4]; out = os.path.dirname(os.path.abspath(__file__)) + '/../pictures'; os.makedirs(out, exist_ok=True); S, COLS = 256, 8
FRUIT = ['strawberry', 'orange', 'lemon', 'pear', 'blueberry', 'grape']; ORDER = FRUIT + ['star', 'arrow', 'ring', 'wing', 'rock1', 'rock2', 'rock3', 'ice1', 'ice2', 'slab1', 'slab2', 'jam', 'honey', 'dark1', 'dark2', 'lamp1', 'lamp2', 'bit1', 'bit2', 'chip', 'hammer', 'box', 'hive', 'bee', 'hog1', 'hog2', 'melon1', 'melon2', 'cocoon1', 'cocoon2']  # the same as in game.js
sheet = Image.new('RGBA', (S * COLS, S * -(-len(ORDER) // COLS)))
for i, n in enumerate(ORDER):
    im = finish(Image.open(f'{FR if n in FRUIT else PR}/{n}.png').convert('RGBA'), n); t = Image.new('RGBA', (S, S))
    if n in FRUIT: im = im.crop(im.getbbox()); w, h = im.size; k = min(224 / max(w, h), 206 / (w * h) ** .5)  # so that all fruits look equally large, in the middle of their place
    else: k = S / im.width
    im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS); t.paste(im, ((S - im.width) // 2, (S - im.height) // 2)); sheet.paste(t, (i % COLS * S, i // COLS * S))
    if n in ('hammer', 'star', 'strawberry', 'blueberry'): b = t.getbbox(); t.crop(b).resize([round(q * 96 / max(b[2] - b[0], b[3] - b[1])) for q in (b[2] - b[0], b[3] - b[1])], Image.LANCZOS).save(f'{out}/{n}.webp', quality=88, method=6)
sheet.save(out + '/fruit.webp', quality=90, method=6, alpha_quality=95)
for f in sorted(os.listdir(PL)): Image.open(f'{PL}/{f}').convert('RGB').filter(ImageFilter.GaussianBlur(1)).resize((720, 1280), Image.LANCZOS).save(f'{out}/{f[:-4]}.webp', quality=82, method=6)
print(sum(os.path.getsize(f'{out}/{f}') for f in os.listdir(out)) // 1024, 'KB')
