# finish.py NAME wide|tall ...   takes what the render computer brought back and lays it where the page looks for it (runs on the Mac)
import json, os, subprocess, sys
from PIL import Image, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, "out"); WEB = os.path.join(HERE, "..", "web")
name = sys.argv[1]; STILL = "still" in sys.argv          # "still": only the photographs, the films stay as they are

# the exact shape of the glass, found in the photograph: everything dark that hangs together with the middle of the tube.
# The black computer has the same monitor as the light ones, and there one can see where the glass ends.
def glass(name, shape):
    im = Image.open(os.path.join(OUT, f"{name}-{shape}.png")).convert("L"); W, H = im.size; p = [q for r in json.load(open(os.path.join(OUT, f"{name}-{shape}.json")))["grid"] for q in r]
    dark = im.resize((W // 2, H // 2), Image.BOX).point(lambda v: 0 if v < 33 else 255); ImageDraw.floodfill(dark, (int(sum(q[0] for q in p) / len(p) * W / 2), int(sum(q[1] for q in p) / len(p) * H / 2)), 128); return dark.point(lambda v: 255 if v == 128 else 0)

for shape in [s for s in sys.argv[2:] if s != "still"]:
    base = f"{name}-{shape}"; src = lambda s: os.path.join(OUT, base + s); to = lambda d, s: os.path.join(WEB, d, base + s)
    if os.path.exists(src(".png")):
        g = json.load(open(src(".json"))); im = Image.open(src(".png")).convert("RGB"); W, H = im.size; im.save(to("pic", ".jpg"), quality=86, optimize=True, progressive=True)
        # the light of the screen belongs on the plastic, not on its own glass: the glass is kept dark in the light pass
        glow = Image.open(src("-glow.png")).convert("RGB"); mask = glass("donkey" if name == "donkey" else "doom", shape).resize((W, H), Image.LANCZOS).filter(ImageFilter.GaussianBlur(W / 500)).point(lambda v: 255 if v > 110 else 0).filter(ImageFilter.GaussianBlur(W / 1200))
        glow.paste((0, 0, 0), (0, 0), mask); glow.resize((W // 2, H // 2), Image.LANCZOS).save(to("pic", "-glow.jpg"), quality=84, optimize=True)
        json.dump(dict(w=W, h=H, grid=g["grid"]), open(to("pic", ".json"), "w"), separators=(",", ":")); print(base, "photograph", W, H)
    f = os.path.join(OUT, base + "-f")
    if os.path.exists(os.path.join(f, "0000.jpg")): Image.open(os.path.join(f, "0000.jpg")).save(to("pic", "-disk.jpg"), quality=88, optimize=True, progressive=True)
    n = len([x for x in os.listdir(f) if x.endswith(".jpg")]) if os.path.isdir(f) else 0
    if n > 100 and not STILL:
        kind = "81" if name == "donkey" else "95"; wav = os.path.join(OUT, f"sound-{kind}.wav"); subprocess.run([sys.executable, os.path.join(HERE, "sound.py"), kind, wav], check=True)
        subprocess.run(["/opt/homebrew/bin/ffmpeg", "-loglevel", "error", "-y", "-framerate", "24", "-i", os.path.join(f, "%04d.jpg"), "-i", wav, "-shortest", "-c:a", "aac", "-b:a", "112k", "-c:v", "libx264", "-preset", "slow", "-crf", "20", "-pix_fmt", "yuv420p", "-movflags", "+faststart", to("film", ".mp4")], check=True); print(base, "film", n, "frames", os.path.getsize(to("film", ".mp4")) // 1024, "KB")
