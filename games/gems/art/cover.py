# The cover: python cover.py <worlds folder> <scratch folder>   gems and a gloomling in front of the crystal cave; makes ../cover.webp
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from studio import *; import gems, props; from develop import *
wo, tmp = sys.argv[1:3]; os.makedirs(tmp, exist_ok=True); W, H = 900, 1200; here = os.path.dirname(os.path.abspath(__file__))
#        picture, x, y, size, turn
SCENE = [('amethyst', 205, 330, 330, 14), ('emerald', 700, 335, 330, -12), ('topaz', 455, 250, 330, 4), ('amber', 165, 640, 350, -10), ('sapphire', 745, 660, 390, 12), ('ruby', 450, 585, 520, -6), ('dark1', 255, 950, 400, 6), ('star', 650, 965, 360, 0)]
if '--again' not in sys.argv:
    for n, *_ in SCENE:
        s = stage(2.4, 2.4, 200, 48); g = n in gems.GEMS; sky(s, gems.SKY if g or n == 'star' else props.MATT, 1 if g else props.DIM.get(n, .7)); gems.gem(n) if g else props.P[n](); shoot(s, f'{tmp}/{n}.png')
back = Image.open(wo + '/crystal.png').convert('RGB'); k = max(W / back.width, H / back.height); back = back.resize((round(back.width * k), round(back.height * k)), Image.LANCZOS); back = back.crop(((back.width - W) // 2, (back.height - H) // 2, (back.width - W) // 2 + W, (back.height - H) // 2 + H)).filter(ImageFilter.GaussianBlur(3)); a = np.asarray(back).astype(np.float32) / 255
y, x = np.mgrid[0:H, 0:W]; r = np.hypot((x - 450) / 620, (y - 590) / 800)[..., None]; a = a ** 1.25 * np.clip(1.25 - r * .8, .3, 1.2); a = 1 - (1 - a) * (1 - np.clip(1 - r * 1.25, 0, 1) ** 1.6 * np.array([.85, .55, 1.0]) * .8); out = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).convert('RGBA')
for n, cx, cy, size, turn in SCENE:
    im = finish(Image.open(f'{tmp}/{n}.png').convert('RGBA'), n); im = im.resize((round(size * 1.2),) * 2, Image.LANCZOS).rotate(turn, Image.BICUBIC); p = (round(cx - im.width / 2), round(cy - im.height / 2)); al = im.getchannel('A')
    sh = Image.new('RGBA', (W, H)); sh.paste((18, 2, 50, 190), (p[0] + 6, p[1] + 24), al); out.alpha_composite(sh.filter(ImageFilter.GaussianBlur(16))); lay = Image.new('RGBA', (W, H)); lay.paste(im, p, im); out.alpha_composite(lay)
def glint(cx, cy, s): # a star of light
    global out; d = np.hypot(x - cx, y - cy); f = np.clip(1 - np.abs(x - cx) / s, 0, 1) ** 2 * np.exp(-((y - cy) / (s * .022)) ** 2) + np.clip(1 - np.abs(y - cy) / s, 0, 1) ** 2 * np.exp(-((x - cx) / (s * .022)) ** 2) + np.exp(-(d / (s * .13)) ** 2) * .9 + np.exp(-(d / (s * .4)) ** 2) * .25; q = np.asarray(out.convert('RGB')).astype(np.float32) / 255; out = Image.fromarray((np.clip(1 - (1 - q) * (1 - np.clip(f, 0, 1)[..., None]), 0, 1) * 255).astype(np.uint8)).convert('RGBA')
for g in ((345, 440, 150), (815, 545, 95), (560, 180, 80), (120, 250, 70), (735, 860, 110)): glint(*g)
out.convert('RGB').resize((600, 800), Image.LANCZOS).save(here + '/../cover.webp', quality=86, method=6)
