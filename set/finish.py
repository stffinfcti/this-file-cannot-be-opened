# finish.py NAME wide|tall ...   takes what the render computer brought back and lays it where the page looks for it (runs on the Mac)
import json, os, subprocess, sys
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, "out"); WEB = os.path.join(HERE, "..", "web")
name = sys.argv[1]
for shape in sys.argv[2:]:
    base = f"{name}-{shape}"; src = lambda s: os.path.join(OUT, base + s); to = lambda d, s: os.path.join(WEB, d, base + s)
    if os.path.exists(src(".png")):
        g = json.load(open(src(".json"))); im = Image.open(src(".png")).convert("RGB"); W, H = im.size; im.save(to("pic", ".jpg"), quality=86, optimize=True, progressive=True)
        # the light of the screen belongs on the plastic, not on its own glass: the glass is kept dark in the light pass
        rows = g["grid"]; edge = rows[0] + [r[-1] for r in rows] + rows[-1][::-1] + [r[0] for r in rows][::-1]; cx = sum(p[0] for p in edge) / len(edge); cy = sum(p[1] for p in edge) / len(edge)
        grow = lambda p: ((cx + (p[0] - cx) * 1.022) * W, (cy + (p[1] - cy) * 1.024) * H)
        glow = Image.open(src("-glow.png")).convert("RGB"); mask = Image.new("L", (W, H), 0); ImageDraw.Draw(mask).polygon([grow(p) for p in edge], fill=255); mask = mask.filter(ImageFilter.GaussianBlur(W / (260 if name == "donkey" else 55))).point(lambda v: 255 if v > 127 else 0).filter(ImageFilter.GaussianBlur(W / 1200))      # the big blur rounds the corners, as far as those of the glass are round
        glow.paste((0, 0, 0), (0, 0), mask); glow.resize((W // 2, H // 2), Image.LANCZOS).save(to("pic", "-glow.jpg"), quality=84, optimize=True)
        json.dump(dict(w=W, h=H, grid=g["grid"]), open(to("pic", ".json"), "w"), separators=(",", ":")); print(base, "photograph", W, H)
    f = os.path.join(OUT, base + "-f")
    if os.path.exists(os.path.join(f, "0000.jpg")): Image.open(os.path.join(f, "0000.jpg")).save(to("pic", "-disk.jpg"), quality=88, optimize=True, progressive=True)
    n = len([x for x in os.listdir(f) if x.endswith(".jpg")]) if os.path.isdir(f) else 0
    if n > 100:
        subprocess.run(["/opt/homebrew/bin/ffmpeg", "-loglevel", "error", "-y", "-framerate", "24", "-i", os.path.join(f, "%04d.jpg"), "-c:v", "libx264", "-preset", "slow", "-crf", "20", "-pix_fmt", "yuv420p", "-movflags", "+faststart", to("film", ".mp4")], check=True); print(base, "film", n, "frames", os.path.getsize(to("film", ".mp4")) // 1024, "KB")
