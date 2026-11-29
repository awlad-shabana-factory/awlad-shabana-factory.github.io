"""Generate the Celia Games PWA icons (paw print on a pink-violet-teal gradient)."""
from PIL import Image, ImageDraw, ImageFilter
import math, os

S = 4
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'celia-games')


def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def grad(size):
    img = Image.new('RGB', (size, size))
    px = img.load()
    c1, c2, c3 = (255, 138, 188), (158, 120, 255), (60, 201, 192)
    for y in range(size):
        for x in range(size):
            t = (x + y) / (2 * (size - 1))
            c = lerp(c1, c2, t * 2) if t < 0.5 else lerp(c2, c3, (t - 0.5) * 2)
            px[x, y] = c
    return img


def rot_ellipse(d, cx, cy, w, h, deg, fill):
    pts = []
    a = math.radians(deg)
    for i in range(72):
        th = 2 * math.pi * i / 72
        x = (w / 2) * math.cos(th)
        y = (h / 2) * math.sin(th)
        pts.append((cx + x * math.cos(a) - y * math.sin(a), cy + x * math.sin(a) + y * math.cos(a)))
    d.polygon(pts, fill=fill)


def paw_layer(size, scale, color=(255, 255, 255, 240)):
    lay = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(lay)
    u = size * scale
    cx = cy = size / 2
    rot_ellipse(d, cx, cy + 0.135 * u, 0.50 * u, 0.42 * u, 0, color)
    r = 0.30 * u
    for ang, tw, th, rot in [(-58, .135, .175, -22), (-19, .125, .165, -8), (19, .125, .165, 8), (58, .135, .175, 22)]:
        a = math.radians(ang)
        rot_ellipse(d, cx + r * math.sin(a), cy + 0.135 * u - r * math.cos(a) - 0.04 * u, tw * u, th * u, rot, color)
    return lay


def build(px, maskable=False):
    size = px * S
    bg = grad(size).convert('RGBA')
    light = Image.new('L', (size, size), 0)
    ImageDraw.Draw(light).ellipse([size * .10, size * .02, size * .90, size * .82], fill=90)
    light = light.filter(ImageFilter.GaussianBlur(size * .14))
    bg = Image.composite(Image.new('RGBA', (size, size), (255, 255, 255, 255)), bg, light.point(lambda v: int(v * .45)))
    lay = paw_layer(size, .60 if maskable else .70)
    sh = lay.split()[3].filter(ImageFilter.GaussianBlur(size * .014)).point(lambda v: int(v * .5))
    shadow = Image.new('RGBA', (size, size), (60, 20, 90, 0))
    shadow.putalpha(sh)
    bg.alpha_composite(shadow, (0, int(size * .008)))
    bg.alpha_composite(lay)
    d = ImageDraw.Draw(bg)

    def star(cx, cy, r, alpha=205):
        pts = []
        for i in range(8):
            ang = math.pi / 4 * i
            rr = r if i % 2 == 0 else r * .34
            pts.append((cx + rr * math.cos(ang), cy + rr * math.sin(ang)))
        d.polygon(pts, fill=(255, 255, 255, alpha))

    if maskable:
        star(size * .245, size * .255, size * .036, 185)
        star(size * .765, size * .30, size * .026, 160)
    else:
        star(size * .185, size * .20, size * .042, 205)
        star(size * .825, size * .28, size * .030, 175)
    return bg.resize((px, px), Image.LANCZOS)


def save(name, px, maskable=False):
    path = os.path.join(OUT, name)
    im = build(px, maskable)
    im.convert('RGB').quantize(colors=160, method=Image.MEDIANCUT, dither=Image.FLOYDSTEINBERG).save(path, optimize=True)
    print('wrote', path, os.path.getsize(path), 'bytes')


os.makedirs(OUT, exist_ok=True)
save('icon-192.png', 192)
save('icon-512.png', 512)
save('icon-maskable-512.png', 512, True)
save('apple-touch-icon.png', 180)
