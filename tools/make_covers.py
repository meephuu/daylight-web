"""The three made-up Daylight Sessions covers for the site's record player, drawn like the demo seed's
(tools/seed_site_demo.py), at sleeve size. Prints each cover's accent (its average hue, lightened the way the
app lightens a cover's colour for the sky)."""
import colorsys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

OUT = Path(__file__).resolve().parent.parent / "public" / "covers"
SONGS = [
    ("rooftop-at-1710", ("#2b2f7a", "#c0567a", "#ffb05a")),
    ("night-market", ("#1a1240", "#6b2a7a", "#ff7a9a")),
    ("slow-commute", ("#0f2a44", "#1f7a86", "#9fe6d6")),
]
SKYLINE = "0,84 6,84 6,78 11,78 11,86 16,86 16,72 20,72 20,68 24,68 24,80 30,80 30,75 35,75 35,88 41,88 41,70 44,70 44,64 47,64 47,70 50,70 50,82 56,82 56,77 62,77 62,90 70,90 70,80 75,80 75,74 80,74 80,85 86,85 86,79 92,79 92,87 100,87 100,100 0,100"


def draw(top, mid, low, size=720):
    rgb = lambda h: tuple(int(h[i : i + 2], 16) for i in (1, 3, 5))
    a, b, c = rgb(top), rgb(mid), rgb(low)
    img = Image.new("RGB", (size, size))
    d = ImageDraw.Draw(img)
    for y in range(size):
        t = y / (size - 1)
        if t < 0.62:
            k = t / 0.62
            col = tuple(round(a[i] + (b[i] - a[i]) * k) for i in range(3))
        else:
            k = (t - 0.62) / 0.38
            col = tuple(round(b[i] + (c[i] - b[i]) * k) for i in range(3))
        d.line([(0, y), (size, y)], fill=col)
    glow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    ImageDraw.Draw(glow).ellipse([0.5 * size, 0.52 * size, 0.86 * size, 0.88 * size], fill=c + (200,))
    soft = glow.filter(ImageFilter.GaussianBlur(size * 0.08))
    img.paste(soft, (0, 0), soft)
    d = ImageDraw.Draw(img)
    r = 0.09 * size
    d.ellipse([0.68 * size - r, 0.70 * size - r, 0.68 * size + r, 0.70 * size + r], fill=(255, 244, 220))
    pts = [(float(x) * size / 100, float(y) * size / 100) for x, y in (p.split(",") for p in SKYLINE.split())]
    d.polygon(pts, fill=a)
    return img


for slug, colours in SONGS:
    img = draw(*colours)
    img.save(OUT / f"{slug}.webp", "WEBP", quality=84)
    small = img.resize((1, 1), Image.LANCZOS).getpixel((0, 0))
    h, l, s = colorsys.rgb_to_hls(*(v / 255 for v in small))
    accent = colorsys.hls_to_rgb(h, 0.72, 0.55)
    print(slug, "average", "#%02x%02x%02x" % small, "accent", "#%02x%02x%02x" % tuple(round(v * 255) for v in accent))
