"""Draws the Saakh brand assets: a bound ledger with a gold tick, on deep indigo."""
import sys
from PIL import Image, ImageDraw, ImageFilter

OUT = sys.argv[1]
SS = 3  # supersampling

def lerp(a, b, t): return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(len(a)))
def rgb(h): return tuple(int(h[i:i + 2], 16) for i in (1, 3, 5))

def gradient(size, top, bottom, diagonal=False):
    w, h = size
    img = Image.new('RGB', size)
    px = img.load()
    a, b = rgb(top), rgb(bottom)
    for y in range(h):
        for x in range(w):
            t = ((x / w) * 0.45 + (y / h) * 0.55) if diagonal else y / h
            px[x, y] = lerp(a, b, t)
    return img

def fast_gradient(size, top, bottom, diagonal=False):
    small = gradient((64, 64), top, bottom, diagonal)
    return small.resize(size, Image.BICUBIC)

def shadow(mask, blur, offset, alpha):
    s = Image.new('L', mask.size, 0)
    s.paste(mask, offset)
    s = s.filter(ImageFilter.GaussianBlur(blur)).point(lambda v: v * alpha // 255)
    layer = Image.new('RGBA', mask.size, (10, 6, 30, 0))
    layer.putalpha(s)
    return layer

def fill(mask, top, bottom):
    layer = fast_gradient(mask.size, top, bottom).convert('RGBA')
    layer.putalpha(mask)
    return layer

def shapes(n, s, cx, cy):
    """Masks for each part of the mark, drawn in a 96-unit box scaled by s around (cx, cy)."""
    def X(v): return cx + (v - 48) * s
    def Y(v): return cy + (v - 49) * s
    def rr(box, r):
        m = Image.new('L', (n, n), 0)
        ImageDraw.Draw(m).rounded_rectangle([X(box[0]), Y(box[1]), X(box[2]), Y(box[3])], radius=r * s, fill=255)
        return m
    def stroke(points, width):
        m = Image.new('L', (n, n), 0)
        d = ImageDraw.Draw(m)
        pts = [(X(x), Y(y)) for x, y in points]
        d.line(pts, fill=255, width=round(width * s), joint='curve')
        r = width * s / 2
        for x, y in pts:
            d.ellipse([x - r, y - r, x + r, y + r], fill=255)
        return m
    return {
        'page': rr((25, 19, 75, 79), 10),
        'spine': rr((21, 19, 34, 79), 6.5),
        'line1': stroke([(44, 35), (64, 35)], 4.6),
        'line2': stroke([(44, 46), (56, 46)], 4.6),
        'tick': stroke([(43, 62), (51.5, 70.5), (70, 50)], 8.6),
    }

def mark(n, s, cx, cy, flat=None):
    """The full-colour mark on transparent, or a one-colour silhouette when `flat` is set."""
    p = shapes(n, s, cx, cy)
    out = Image.new('RGBA', (n, n), (0, 0, 0, 0))
    if flat:
        # Silhouette: the book outline with the lines and tick cut out, so it reads at small sizes.
        body = Image.new('L', (n, n), 0)
        for k in ('page', 'spine'):
            body = Image.composite(Image.new('L', (n, n), 255), body, p[k])
        gap = shapes(n, s, cx, cy)
        for k in ('line1', 'line2'):
            body = Image.composite(Image.new('L', (n, n), 0), body, p[k])
        # A slightly fatter tick is cut out, then the tick itself is drawn back in.
        fat = p['tick'].filter(ImageFilter.MaxFilter(2 * round(1.6 * s) + 1))
        body = Image.composite(Image.new('L', (n, n), 0), body, fat)
        body = Image.composite(Image.new('L', (n, n), 255), body, p['tick'])
        layer = Image.new('RGBA', (n, n), flat + (0,))
        layer.putalpha(body)
        return layer
    out.alpha_composite(shadow(p['page'], 9 * s / 10 * 4, (0, round(3.2 * s)), 120))
    out.alpha_composite(fill(p['page'], '#FFFFFF', '#ECE7DC'))
    out.alpha_composite(shadow(p['spine'], 1.6 * s, (round(1.2 * s), 0), 60))
    out.alpha_composite(fill(p['spine'], '#D6CCFF', '#9F8CEB'))
    for k in ('line1', 'line2'):
        out.alpha_composite(fill(p[k], '#4A3B86', '#352A61'))
    out.alpha_composite(shadow(p['tick'], 1.4 * s, (0, round(1.3 * s)), 110))
    out.alpha_composite(fill(p['tick'], '#FFD98A', '#EFA21E'))
    return out

def background(n):
    bg = fast_gradient((n, n), '#5142A0', '#1E1640', diagonal=True).convert('RGBA')
    # A soft light from the top-left gives the surface some depth.
    glow = Image.new('L', (n, n), 0)
    ImageDraw.Draw(glow).ellipse([-n * 0.35, -n * 0.45, n * 0.75, n * 0.55], fill=70)
    glow = glow.filter(ImageFilter.GaussianBlur(n * 0.12))
    light = Image.new('RGBA', (n, n), (150, 130, 255, 0))
    light.putalpha(glow)
    bg.alpha_composite(light)
    return bg

def save(img, name, size):
    img.resize((size, size), Image.LANCZOS).save(f'{OUT}/{name}', optimize=True)

N = 1024 * SS
# App icon: full-bleed background, the mark at about 62% of the width.
icon = background(N)
icon.alpha_composite(mark(N, N * 0.0098, N / 2, N / 2))
save(icon.convert('RGB'), 'icon.png', 1024)

# Android adaptive icon: the launcher masks and moves the layers, so the mark stays in the inner 60%.
save(background(N).convert('RGB'), 'android-icon-background.png', 1024)
save(mark(N, N * 0.0066, N / 2, N / 2), 'android-icon-foreground.png', 1024)
save(mark(N, N * 0.0066, N / 2, N / 2, flat=(255, 255, 255)), 'android-icon-monochrome.png', 1024)

# Splash: the mark alone; the screen behind it is a flat colour set in app.json.
M = 512 * SS
save(mark(M, M * 0.0125, M / 2, M / 2), 'splash-icon.png', 512)

# Status-bar icon for notifications: Android uses only its shape.
Q = 96 * 8
save(mark(Q, Q * 0.0142, Q / 2, Q / 2, flat=(255, 255, 255)), 'notification-icon.png', 96)

# Browser tab: the app icon with rounded corners.
fav = icon.copy()
corner = Image.new('L', (N, N), 0)
ImageDraw.Draw(corner).rounded_rectangle([0, 0, N, N], radius=N * 0.23, fill=255)
fav.putalpha(corner)
save(fav, 'favicon.png', 96)
