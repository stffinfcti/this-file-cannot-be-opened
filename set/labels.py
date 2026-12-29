# Handwriting on the disks (runs on the Mac).
from PIL import Image, ImageDraw, ImageFont
def label(name, lines, stripe, ink=(28, 38, 110)):
    im = Image.new("RGB", (1400, 1080), (244, 241, 230)); d = ImageDraw.Draw(im); d.rectangle([0, 0, 1400, 170], fill=stripe)
    for i in range(4): d.line([90, 420 + i * 170, 1310, 420 + i * 170], fill=(176, 186, 205), width=4)
    f = ImageFont.truetype("/System/Library/Fonts/Supplemental/Bradley Hand Bold.ttf", 150)
    for i, t in enumerate(lines): d.text((110, 262 + i * 170), t, font=f, fill=ink)
    im.save(name + ".png")
label("lab-doom", ["E1M1-010.LMP", "24 June 95", "0:10 !!!"], (196, 40, 28)); label("lab-word", ["OCTOBER.DOC", "Oct 1990", "do not erase"], (24, 72, 168)); label("lab-song", ["2NDREAL.S3M", "Oct 93", "play LOUD"], (214, 150, 16))
def label81(name, lines, stripe, ink=(28, 38, 110)):       # the long label of a 5.25 inch disk
    im = Image.new("RGB", (1880, 760), (246, 243, 233)); d = ImageDraw.Draw(im); d.rectangle([0, 0, 1880, 120], fill=stripe); f = ImageFont.truetype("/System/Library/Fonts/Supplemental/Bradley Hand Bold.ttf", 215)
    for i in range(2): d.line([90, 420 + i * 230, 1790, 420 + i * 230], fill=(176, 186, 205), width=5)
    for i, t in enumerate(lines): d.text((120, 195 + i * 230), t, font=f, fill=ink)
    im.save(name + ".png")
label81("lab-donkey", ["DONKEY.BAS", "watch out for the donkey"], (20, 120, 70))
