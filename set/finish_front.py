# finish_front.py 1995   the lone monitor gets a hole where its picture is, with only the reflections left in front of it (runs on the Mac)
import json, os, sys
from PIL import Image, ImageChops, ImageDraw, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); year = sys.argv[1]; src = lambda s: os.path.join(HERE, "out", f"front{year}{s}"); to = lambda s: os.path.join(HERE, "..", "web", "pic", f"front{year}{s}")
im = Image.open(src(".png")).convert("RGBA"); W, H = im.size; g = json.load(open(src(".json")))["grid"]; edge = [(x * W, y * H) for x, y in g[0] + [r[-1] for r in g] + g[-1][::-1] + [r[0] for r in g][::-1]]
hole = Image.new("L", (W * 2, H * 2), 0); ImageDraw.Draw(hole).polygon([(x * 2, y * 2) for x, y in edge], fill=255)
hole = hole.filter(ImageFilter.GaussianBlur(W / 34)).point(lambda v: 255 if v > 127 else 0).resize((W, H), Image.LANCZOS)
# how bright the glass is decides how much of it stays in front of the picture
light = im.convert("L").point(lambda v: min(255, int(v * 1.5))); keep = ImageChops.composite(light, Image.new("L", (W, H), 255), hole); im.putalpha(ImageChops.multiply(im.getchannel("A"), keep))
# a small shadow under the foot, then everything around the monitor is cut away
x0, y0, x1, y1 = im.getchannel("A").point(lambda v: 255 if v > 200 else 0).getbbox(); k = W / 1000; dark = Image.new("L", (W, H), 0); ImageDraw.Draw(dark).ellipse([W * .285, y1 - 13 * k, W * .715, y1 + 9 * k], fill=150); dark = dark.filter(ImageFilter.GaussianBlur(7 * k))
under = Image.new("RGBA", (W, H), (28, 22, 14, 0)); under.putalpha(dark); under.alpha_composite(im); im = under
side = round((x1 - x0) * 1.04); left = round((x0 + x1 - side) / 2); top = y1 + round(26 * k) - side; im = im.crop((left, top, left + side, top + side)); g = [[[(x * W - left) / side, (y * H - top) / side] for x, y in r] for r in g]; W = H = side; edge = [(x * W, y * H) for x, y in g[0] + [r[-1] for r in g] + g[-1][::-1] + [r[0] for r in g][::-1]]
im.save(to(".webp"), quality=88, method=6); json.dump(dict(w=W, h=H, grid=[[[round(a, 5) for a in p] for p in r] for r in g]), open(to(".json"), "w"), separators=(",", ":")); print(os.path.getsize(to(".webp")) // 1024, "KB")
test = Image.new("RGBA", (W, H), (255, 255, 255, 255)); shot = Image.open(os.path.join(HERE, "..", "web", "files", "doom-proof.png")).convert("RGBA"); xs = [p[0] for p in edge]; ys = [p[1] for p in edge]; b = [int(min(xs)), int(min(ys)), int(max(xs)), int(max(ys))]; test.paste(shot.resize((b[2] - b[0], b[3] - b[1])), (b[0], b[1])); test.alpha_composite(im); test.convert("RGB").save(src("-test.jpg"), quality=90)
