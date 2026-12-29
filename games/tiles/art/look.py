# A sheet to look at: python look.py <icons folder> <file> [names...]
import sys, os; from PIL import Image, ImageFilter, ImageDraw
def outline(im, r=5, c=(58, 26, 40)): # the dark edge that keeps a picture readable when it is small
    a = im.getchannel('A'); e = a.filter(ImageFilter.GaussianBlur(r * .75)).point(lambda v: max(0, min(255, (v - 14) * 6))); o = Image.new('RGBA', im.size, c + (0,)); 
    d = im.convert('RGB').filter(ImageFilter.GaussianBlur(6)); o = Image.new('RGBA', im.size, c + (255,)); o.putalpha(e); o.alpha_composite(im); return o
if __name__ == '__main__':
    d, f = sys.argv[1:3]; n = sys.argv[3:] or [x[:-4] for x in sorted(os.listdir(d))]; C = 8; S = 200; im = Image.new('RGB', (C * S, -(-len(n) // C) * S), '#fbfaf6'); q = ImageDraw.Draw(im)
    for i, x in enumerate(n): p = outline(Image.open(f'{d}/{x}.png').convert('RGBA')).resize((S, S), Image.LANCZOS); im.paste(p, (i % C * S, i // C * S), p); q.text((i % C * S + 4, i // C * S + 2), x, fill='#888')
    im.save(f)
