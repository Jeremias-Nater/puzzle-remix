# The cover: python cover.py <places folder> <scratch folder>   fruit and a mole in the orchard; makes ../cover.webp
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from studio import *; import fruit, props; from develop import *
wo, tmp = sys.argv[1:3]; os.makedirs(tmp, exist_ok=True); W, H = 900, 1200; here = os.path.dirname(os.path.abspath(__file__))
#        picture, x, y, size, turn
SCENE = [('grape', 215, 400, 400, 12), ('pear', 685, 390, 380, -8), ('lemon', 455, 285, 350, 6), ('orange', 195, 705, 350, -8), ('blueberry', 715, 715, 350, 8), ('strawberry', 450, 610, 540, -4), ('dark1', 265, 985, 420, 0), ('star', 655, 990, 360, 10)]
if '--again' not in sys.argv:
    for n, *_ in SCENE: s = stage(2.4, 2.4, 230, 64, strength=.75); (fruit.F.get(n) or props.P[n])(); shoot(s, f'{tmp}/{n}.png')
back = Image.open(wo + '/orchard.png').convert('RGB'); k = W / back.width; back = back.resize((W, round(back.height * k)), Image.LANCZOS).crop((0, 30, W, 30 + H)).filter(ImageFilter.GaussianBlur(3)); a = np.asarray(back).astype(np.float32) / 255
y, x = np.mgrid[0:H, 0:W]; r = np.hypot((x - 450) / 620, (y - 620) / 800)[..., None]; a = 1 - (1 - a) * (1 - np.clip(1 - r * 1.1, 0, 1) ** 1.5 * np.array([1.0, .95, .6]) * .75); out = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).convert('RGBA')
for n, cx, cy, size, turn in SCENE:
    im = finish(Image.open(f'{tmp}/{n}.png').convert('RGBA'), n); im = im.resize((round(size * 1.2),) * 2, Image.LANCZOS).rotate(turn, Image.BICUBIC); p = (round(cx - im.width / 2), round(cy - im.height / 2)); al = im.getchannel('A')
    sh = Image.new('RGBA', (W, H)); sh.paste((14, 44, 10, 170), (p[0] + 6, p[1] + 24), al); out.alpha_composite(sh.filter(ImageFilter.GaussianBlur(16))); lay = Image.new('RGBA', (W, H)); lay.paste(im, p, im); out.alpha_composite(lay)
out.convert('RGB').resize((600, 800), Image.LANCZOS).save(here + '/../cover.webp', quality=86, method=6)
