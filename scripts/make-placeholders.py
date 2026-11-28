"""Create 24 placeholder photos in data/<calendar-id>/ (default: test).
Usage: python3 scripts/make-placeholders.py [calendar-id]"""
import colorsys, os, random, sys
from PIL import Image, ImageDraw, ImageFont

cal = sys.argv[1] if len(sys.argv) > 1 else "test"
out = os.path.join(os.path.dirname(__file__), "..", "data", cal)
os.makedirs(out, exist_ok=True)
random.seed(24)
try:
    font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 360)
except OSError:
    font = ImageFont.load_default()
for day in range(1, 25):
    w, h = (1600, 1200) if day % 3 else (1200, 1600)  # mix of landscape and portrait
    hue = day / 24
    top = tuple(int(c * 255) for c in colorsys.hsv_to_rgb(hue, .55, .95))
    bottom = tuple(int(c * 255) for c in colorsys.hsv_to_rgb((hue + .15) % 1, .7, .45))
    img = Image.new("RGB", (w, h))
    d = ImageDraw.Draw(img)
    for y in range(h):
        t = y / h
        d.line([(0, y), (w, y)], fill=tuple(int(a + (b - a) * t) for a, b in zip(top, bottom)))
    for _ in range(40):
        x, y, r = random.randint(0, w), random.randint(0, h), random.randint(10, 90)
        d.ellipse([x - r, y - r, x + r, y + r], outline=(255, 255, 255), width=4)
    d.text((w / 2, h / 2), str(day), font=font, anchor="mm", fill=(255, 255, 255), stroke_width=12, stroke_fill=(30, 30, 60))
    img.save(os.path.join(out, f"{day:02d}.jpg"), quality=85)
print("24 placeholders in", os.path.abspath(out))
