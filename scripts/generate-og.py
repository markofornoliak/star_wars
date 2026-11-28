from pathlib import Path
import math
import random
from PIL import Image, ImageDraw, ImageFont

WIDTH, HEIGHT = 1200, 630
random.seed(17)
image = Image.new("RGB", (WIDTH, HEIGHT), "#05070c")
pixels = image.load()
for y in range(HEIGHT):
    for x in range(WIDTH):
        glow = max(0.0, 1.0 - math.sqrt(((x - 880) / 820) ** 2 + ((y - 190) / 560) ** 2))
        pixels[x, y] = (5 + int(7 * glow), 8 + int(19 * glow), 15 + int(33 * glow))

draw = ImageDraw.Draw(image, "RGBA")
for _ in range(300):
    x, y = random.randrange(WIDTH), random.randrange(HEIGHT)
    radius = random.choice([1, 1, 1, 2])
    alpha = random.randrange(50, 190)
    draw.ellipse((x-radius, y-radius, x+radius, y+radius), fill=(195, 220, 247, alpha))

draw.ellipse((800, 70, 1270, 540), outline=(113, 197, 250, 90), width=2)
draw.ellipse((860, 130, 1210, 480), fill=(13, 36, 61, 245), outline=(126, 204, 249, 170), width=3)
draw.ellipse((900, 155, 1240, 495), fill=(3, 8, 17, 100))
draw.arc((825, 86, 1240, 500), 200, 320, fill=(116, 202, 255, 170), width=5)
for angle in range(0, 360, 24):
    rad = math.radians(angle)
    cx, cy = 1035, 305
    x1, y1 = cx + math.cos(rad) * 250, cy + math.sin(rad) * 190
    x2, y2 = cx + math.cos(rad) * 275, cy + math.sin(rad) * 208
    draw.line((x1, y1, x2, y2), fill=(116, 202, 255, 85), width=2)

font_dir = Path("/usr/share/fonts/truetype/dejavu")
def font(name, size):
    try:
        return ImageFont.truetype(str(font_dir / name), size)
    except OSError:
        return ImageFont.load_default()

mono = font("DejaVuSansMono.ttf", 17)
display = font("DejaVuSans-Bold.ttf", 66)
body = font("DejaVuSans.ttf", 19)

draw.text((82, 92), "GALACTIC NAVIGATOR   /   FIELD ATLAS", font=mono, fill=(116, 202, 255, 255))
draw.line((82, 131, 650, 131), fill=(116, 202, 255, 100), width=1)
draw.text((76, 195), "BEYOND", font=display, fill=(232, 239, 248, 255))
draw.text((76, 276), "THE KNOWN.", font=display, fill=(5, 7, 12, 0), stroke_width=2, stroke_fill=(190, 215, 238, 230))
draw.text((82, 390), "A cinematic journey through distant systems, worlds", font=body, fill=(160, 177, 198, 255))
draw.text((82, 420), "and the forces that move between them.", font=body, fill=(160, 177, 198, 255))
draw.text((82, 540), "INDEPENDENT TRANSMISSION  /  07 — OUTER RIM", font=mono, fill=(116, 202, 255, 210))
image.save(Path("public/og.png"), "PNG", optimize=True)
