"""Turns tools/capture-app.mjs's PNGs in public/app into the WebP files the site uses (full size + 1200 px)."""
import glob
import os

from PIL import Image

for path in sorted(glob.glob(os.path.join(os.path.dirname(__file__), "..", "public", "app", "*.png"))):
    image = Image.open(path)
    base = path[:-4]
    if image.mode == "RGBA":
        image.save(base + ".webp", "WEBP", quality=90, method=6)
    else:
        image = image.convert("RGB")
        image.save(base + ".webp", "WEBP", quality=80, method=6)
        small = image.copy()
        small.thumbnail((1200, 750), Image.LANCZOS)
        small.save(base + "-1200.webp", "WEBP", quality=80, method=6)
    os.remove(path)
    print("optimised", os.path.basename(path))
