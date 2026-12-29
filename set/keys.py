# Draws the tops of the keys as one flat picture and writes down where every key sits (runs on the Mac, needs PIL).
import json
from PIL import Image, ImageDraw, ImageFont
U = 100; F = "/System/Library/Fonts/Helvetica.ttc"
W, G = (222, 214, 192), (163, 157, 143); INK = (45, 44, 42)
def rows95():
    k = []; a = lambda t, x, y, w=1, h=1, c=W: k.append((t, x, y, w, h, c))
    a("Esc", 0, 0, c=G)
    for i in range(12): a(f"F{i+1}", 2 + i + (i // 4) * .5, 0, c=G if 4 <= i < 8 else W)
    for i, t in enumerate(["Print\nScreen", "Scroll\nLock", "Pause"]): a(t, 15.25 + i, 0, c=G)
    y = 1.35
    for i, t in enumerate(["~\n`", "!\n1", "@\n2", "#\n3", "$\n4", "%\n5", "^\n6", "&\n7", "*\n8", "(\n9", ")\n0", "_\n-", "+\n="]): a(t, i, y)
    a("← Backspace", 13, y, 2, c=G)
    for r, (first, w, keys, last, lw) in enumerate([("Tab", 1.5, list("QWERTYUIOP") + ["{\n[", "}\n]"], "|\n\\", 1.5), ("Caps Lock", 1.75, list("ASDFGHJKL") + [":\n;", "\"\n'"], "Enter", 2.25), ("Shift", 2.25, list("ZXCVBNM") + ["<\n,", ">\n.", "?\n/"], "Shift", 2.75)]):
        yy = y + 1 + r; a(first, 0, yy, w, c=G); x = w
        for t in keys: a(t, x, yy); x += 1
        a(last, x, yy, lw, c=W if r == 0 else G)
    yy = y + 4; a("Ctrl", 0, yy, 1.5, c=G); a("Alt", 2.5, yy, 1.5, c=G); a("", 4, yy, 7); a("Alt", 11, yy, 1.5, c=G); a("Ctrl", 13.5, yy, 1.5, c=G)
    for i, t in enumerate(["Insert", "Home", "Page\nUp", "Delete", "End", "Page\nDown"]): a(t, 15.25 + i % 3, y + i // 3, c=G)
    a("↑", 16.25, y + 3, c=G)
    for i, t in enumerate("←↓→"): a(t, 15.25 + i, y + 4, c=G)
    for i, t in enumerate(["Num\nLock", "/", "*", "-"]): a(t, 18.5 + i, y, c=G)
    for i, t in enumerate(["7\nHome", "8\n↑", "9\nPgUp", "4\n←", "5", "6\n→", "1\nEnd", "2\n↓", "3\nPgDn"]): a(t, 18.5 + i % 3, y + 1 + i // 3)
    a("+", 21.5, y + 1, 1, 2, G); a("Enter", 21.5, y + 3, 1, 2, G); a("0\nIns", 18.5, y + 4, 2); a(".\nDel", 20.5, y + 4)
    return k, 22.5, 6.35
def rows81():
    k = []; a = lambda t, x, y, w=1, h=1, c=W: k.append((t, x, y, w, h, c))
    for i in range(10): a(f"F{i+1}", i % 2, i // 2, c=G)
    x0 = 2.4
    for i, t in enumerate(["Esc", "!\n1", "@\n2", "#\n3", "$\n4", "%\n5", "^\n6", "&\n7", "*\n8", "(\n9", ")\n0", "_\n-", "+\n="]): a(t, x0 + i, 0, c=G if i == 0 else W)
    a("←", x0 + 13, 0, 1.6, c=G); a("⇥", x0, 1, 1.5, c=G)
    for i, t in enumerate(list("QWERTYUIOP") + ["{\n[", "}\n]"]): a(t, x0 + 1.5 + i, 1)
    a("↵", x0 + 13.6, 1, 1, 2, G); a("Ctrl", x0, 2, 1.75, c=G)
    for i, t in enumerate(list("ASDFGHJKL") + [":\n;", "\"\n'", "~\n`"]): a(t, x0 + 1.75 + i, 2)
    a("⇧", x0, 3, 1.25, c=G); a("|\n\\", x0 + 1.25, 3)
    for i, t in enumerate(list("ZXCVBNM") + ["<\n,", ">\n.", "?\n/"]): a(t, x0 + 2.25 + i, 3)
    a("⇧", x0 + 12.25, 3, 1.35, c=G); a("PrtSc\n*", x0 + 13.6, 3, c=G); a("Alt", x0, 4, 2.25, c=G); a("", x0 + 2.25, 4, 9.35); a("Caps\nLock", x0 + 11.6, 4, 2, c=G)
    n = x0 + 14.8; a("Num\nLock", n, 0, 2, c=G); a("Scroll\nLock", n + 2, 0, 2, c=G)
    for i, t in enumerate(["7\nHome", "8\n↑", "9\nPgUp", "4\n←", "5", "6\n→", "1\nEnd", "2\n↓", "3\nPgDn"]): a(t, n + i % 3, 1 + i // 3)
    a("-", n + 3, 1, c=G); a("+", n + 3, 2, 1, 3, G); a("0\nIns", n, 4, 2); a(".\nDel", n + 2, 4)
    return k, n + 4, 5
def draw(name, keys, w, h):
    im = Image.new("RGB", (round(w * U), round(h * U)), (90, 88, 82)); d = ImageDraw.Draw(im)
    for t, x, y, kw, kh, c in keys:
        d.rectangle([x * U, y * U, (x + kw) * U, (y + kh) * U], fill=c)
        for ar in "←→↑↓⇥↵⇧":          # arrows are drawn, the font has none
            if ar in t:
                i = t.split("\n").index(ar) if ar in t.split("\n") else 0; ax, ay = x * U + 38, y * U + 33 + i * 34; r = 11
                dx, dy = {"←": (-1, 0), "→": (1, 0), "↑": (0, -1), "↓": (0, 1), "⇥": (1, 0), "↵": (-1, 0), "⇧": (0, -1)}[ar]
                d.line([ax - dx * r, ay - dy * r, ax + dx * r, ay + dy * r], fill=INK, width=3); d.polygon([(ax + dx * r * 1.5, ay + dy * r * 1.5), (ax + dx * 2 - dy * 7, ay + dy * 2 - dx * 7), (ax + dx * 2 + dy * 7, ay + dy * 2 + dx * 7)], fill=INK)
                if ar == "↵": d.line([ax + r, ay, ax + r, ay - 16], fill=INK, width=3)
                t = t.replace(ar, "    " if len(t) > 3 and "\n" not in t else "")
        L = t.split("\n"); long = max(map(len, L)); s = 30 if long == 1 else 19 if long <= 5 else 17
        f = ImageFont.truetype(F, s)
        ty = y * U + 21
        for ln in L: d.text((x * U + 25, ty), ln, font=f, fill=INK); ty += s + (6 if s == 30 else 3)
    im.save(name + ".png"); json.dump(dict(keys=[(x, y, kw, kh, c == G) for t, x, y, kw, kh, c in keys], w=w, h=h), open(name + ".json", "w")); print(name, im.size, len(keys))
draw("keys95", *rows95()); draw("keys81", *rows81())
