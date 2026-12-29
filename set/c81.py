# The computer of 1981: a wide steel case, two full-height drives with black faces, a tube set deep in a dark frame, 83 keys.
from kit import *
import c95
P = {}; TUBE = {}
def mats():
    M = c95.mats(); M.update(case=mat("case81", "#d6d2c6", .5, grain=.34, grain_size=420, spot=.16), frame=mat("frame81", "#c4bfb1", .52, grain=.3, grain_size=420, spot=.16), cover=mat("cover81", "#cdc9bd", .52, grain=.5, grain_size=520, spot=.14), inner=mat("inner81", "#2b2927", .55, grain=.2), drv=mat("drv81", "#19191b", .42, grain=.12, coat=.15), lever=mat("lever81", "#2a2a2c", .38, coat=.2), redled=mat("redled", "#ff2a18", .4, emit=5, dim="#2a0d0a"), chrome=mat("chrome", "#d5d7d8", .28, 1), pcb=mat("pcb81", "#7a6420", .5, coat=.3), badge=mat("badge81", "#b9bcbd", .34, .85), redsw=mat("redsw", "#c4241a", .42, coat=.3)); return M
AX, BX, DZ = 1.7, 17.1, 7.7          # the two drives: where their middles are
def case(M, z0=0):
    W, Dp, H = 50, 41, 14.2; f = z0 + 1
    P["tray"] = group("tray"); box("floor", (W - 1.2, Dp - 1, .16), (0, Dp / 2 + 1.4, f), M["zinc"]); box("back", (W - 1.2, .16, H - 1), (0, Dp + .8, f), M["zinc"]); box("lip", (W - 1.2, .16, 1.4), (0, 2.2, f), M["zinc"]); box("rail", (.16, 24, 9), (-6.6, 14.5, f), M["zinc"])
    for x in (-21, 21):
        for y in (5, 36): cyl("foot", 1.4, 1, (x, y, z0), M["black"])
    P["board"] = group("board"); bx = -15.7; box("pcb", (17.6, 37, .18), (bx, 21, f + .7), M["pcb"]); t = f + .88
    for r in range(4):                 # the memory: four rows of nine chips, all of 64 KB
        for i in range(9): box("ram", (.95, 2.3, .42), (bx - 7 + i * 1.72, 5.6 + r * 3.2, t), M["chip"], .03)
    for i in range(5): box("slot", (.95, 8.6, 1.3), (bx - 6.8 + i * 2.6, 33.6, t), M["black"], .08); box("slotin", (.22, 8, .02), (bx - 6.8 + i * 2.6, 33.6, t + 1.3), M["gold"])
    box("cpu", (5.2, 1.7, .5), (bx + 4.6, 24.4, t), M["chip"], .05); box("npu", (5.2, 1.7, .5), (bx + 4.6, 21.6, t), M["black"], .05)
    random.seed(8)
    for i in range(30): w, d = random.choice([(.85, 2.1), (.85, 1.7), (1.2, 2.9)]); box("ic", (w, d, .4), (bx - 7.6 + (i % 10) * 1.55, 18.8 + (i // 10) * 3.3, t), M["chip"], .03)
    for k, i in enumerate((1, 3)):
        P[f"card{k}"] = group(f"card{k}"); x = bx - 6.8 + i * 2.6; box("card", (.16, 33, 9.6), (x, 21.8, t + 1), M["pcb"]); box("bracket", (.12, .1, 11.4), (x + .3, 40.4, t - .4), M["steel"])
        for a in range(14):
            for b in range(3): box("cic", (.34, random.choice([1.5, 2.1]), .85), (x + .2, 7.6 + a * 2.2, t + 2.2 + b * 2.7), M["chip"], .03)
    P["power"] = group("power"); box("psu", (19, 14.6, 11), (13.6, 33.2, f + .3), M["steel"], .12); box("sticker", (11, .02, 6.4), (13, 25.86, f + 2.4), M["white"]); [box("line", (9, .01, .26), (13, 25.84, f + 3.2 + i * .9), M["ink"]) for i in range(6)]; box("switch", (1.2, 2.4, 3), (23.6, 33, f + 5), M["redsw"], .2)
    for i, m in enumerate(("red", "black", "yellow", "yellow", "red", "black")): wire("lead", [(5 + i * .5, 26, f + 8), (1.6 + i * .4, 25 - i * .4, f + 9.6 + (i % 3) * .5), (-7 + i * .5, 26.6, f + 2.4)], .15, M[m])
    P["drives"] = group("drives")
    for x in (AX, BX): box("bay", (14.5, 20, 8.1), (x, 13.4, z0 + DZ - 4.05), M["steel"], .08); cyl("hub", 4.6, .5, (x, 15, z0 + DZ + 4.05), M["zinc"], n=48); box("logic", (12.6, 13, .2), (x, 14.5, z0 + DZ + 4.6), M["pcb"]); [box("dic", (.9, 2, .4), (x - 5 + i * 1.7, 11 + (i % 3) * 3, z0 + DZ + 4.8), M["chip"], .03) for i in range(7)]
    P["cover"] = group("cover"); c = loft("hood", [(W, H, .35, 2.2), (W, H, .35, Dp + 1.6)], M["cover"], (0, 0, z0 + 1 + H / 2), close=(False, False)); s = c.modifiers.new("s", "SOLIDIFY"); s.thickness = .1 * S; s.offset = -1
    P["front"] = group("front"); cz = z0 + 1 + H / 2; o = loft("front", round_edge(W + .5, H + .5, .6, 0, 2.2, .32), M["case"], (0, 0, cz))
    cuts = [((14.7, 5, 8.35), (x, 1.2, z0 + DZ), .1) for x in (AX, BX)] + [((.42, .7, 7.2), (-22.3 + i * .98, 0, z0 + 6.4)) for i in range(16)] + [((W - 1.6, .5, .22), (0, 0, z0 + 13.2))]
    cut(o, cuts); badge81(M, (-20.3, 0, z0 + 12.1), "STILL", "Personal Computer")
    for k, x in (("floppy", AX), ("blank", BX)):
        P[k] = group(k); z = z0 + DZ; b = box("face", (14.5, 1.5, 8.15), (x, .75, z - 4.08), M["drv"], .16); cut(b, [((13.6, 3.4, .5), (x, 0, z + .35)), ((5.4, .9, 3), (x, 0, z + .35), .3), ((13.2, .1, .12), (x, 0, z - 2.5)), ((13.2, .1, .12), (x, 0, z + 3.1))])
        box("mouth", (13.7, .1, .8), (x, 1.4, z), M["dark"]); box("latch", (4.7, .9, 1.55), (x, -.1, z + .75), M["lever"], .22); box("latchline", (3.6, .06, .14), (x, -.56, z + 1.4), M["drv"]); box("dled", (.75, .1, .4), (x - 5.4, -.02, z - 2), M["redled"] if k == "floppy" else M["off"], .04)
def badge81(M, at, a, b):
    box("badge", (7.6, .14, 1.5), (at[0] + 1, at[1], at[2] - .75), M["badge"], .05); text("ba", a, 1.05, (at[0] - 2.5, at[1] - .08, at[2] + .02), M["black"], .02, align="LEFT", space=1.05); text("bb", b, .46, (at[0] + 4.55, at[1] - .08, at[2] - .12), M["black"], .02, align="RIGHT")
def monitor(M, z0):
    P["monitor"] = group("monitor"); W, H = 38.5, 29.4; z = z0 + .5 + H / 2; ox, oz = -2.3, .5; ow, oh, tw, th = 31, 24.4, 26.2, 19.9
    for x in (-15, 15):
        for y in (4, 26): cyl("pad", 1, .5, (x, y, z0), M["black"])
    rings = [(ow - .5, oh - .5, .9, .3, ox, oz), (ow - .1, oh - .1, 1, .06, ox, oz), (ow + .3, oh + .3, 1.1, 0, ox, oz)] + round_edge(W, H, 1.2, 0, 4.2, .5); loft("face", rings, M["case"], (0, 0, z), close=(False, False))
    loft("well", [(tw - .1, th - .1, 1.6, 3.9, ox, oz), (tw + .3, th + .3, 1.6, 3.2, ox, oz), (ow - .4, oh - .4, 1, .3, ox, oz), (ow - .1, oh - .1, 1, .22, ox, oz)], M["inner"], (0, 0, z), close=(False, False))
    b = loft("body", [(W - .3, H - .3, 1.1, 4.15), (W - .3, H - .3, 1.1, 4.4), (W, H, 1.2, 4.45), (W, H, 1.2, 20), (W - .6, H - .6, 1.4, 30), (W - 3, H - 3, 1.6, 34)], M["case"], (0, 0, z), close=(False, True)); cut(b, [((.4, 14, 4), (-15 + i * 1.2, 16, z + H / 2)) for i in range(26)])
    for i, k in enumerate((1.5, -3.1)): cyl("ring", 1.42, .12, (16.3, -.06, z + k + oz), M["inner"], "y", 48); cyl("knob", 1.12, 1.5, (16.3, -1.5, z + k + oz), M["drv"], "y", 48, r2=1.2); box("mark", (.12, .06, .8), (16.3 + (.3 if i else 0), -1.53, z + k + oz + .25), M["white"])
    box("led81", (.7, .1, .34), (16.3, -.02, z - 7.2 + oz), M["led"], .04); badge81(M, (-15.6, 0, z + H / 2 - 1.1 - .55), "STILL", "Color Display") if False else text("mt", "STILL", 1.0, (16.3, -.02, z + 9.6 + oz), M["ink"], .02)
    n, k = 48, 36; v = []; bulge = lambda u, w: 3.7 - 1.55 * (1 - (u * u * .55 + w * w * .45)); pic = (12.35, 9.25)
    for j in range(k + 1):
        for i in range(n + 1): u, w = i / n * 2 - 1, j / k * 2 - 1; v.append((ox + u * (tw / 2 + .3), bulge(u, w), z + oz + w * (th / 2 + .3)))
    TUBE["o"] = put("glass", v, [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(k) for i in range(n)], M["glass"], True)
    TUBE["grid"] = [[(ox + u * pic[0], bulge(u * pic[0] / (tw / 2 + .3), w * pic[1] / (th / 2 + .3)) - .02, z + oz + w * pic[1]) for u in [i / 32 * 2 - 1 for i in range(33)]] for w in [1 - j / 24 * 2 for j in range(25)]]
    gv = [p for r in TUBE["grid"] for p in r]; lit = put("lit", gv, [(j * 33 + i, (j + 1) * 33 + i, (j + 1) * 33 + i + 1, j * 33 + i + 1) for j in range(24) for i in range(32)], mat("lit", "#ffffff", 1, emit=1), True); lit.hide_render = True; TUBE["lit"] = lit
def keyboard(M, at): g = c95.keyboard(M, at, "keys81", 7); P["keyboard"] = g
def mouse(M, at): pass
def disk(M, at, label, rot=(0, 0, 0)):          # 5.25 inches, soft, with its white label
    g = P["disk"] = group("disk"); m = mat("sleeve", "#1a1a1c", .5, grain=.3, grain_size=300); o = loft("d", [(13.3, 13.3, .15, 0), (13.35, 13.35, .15, .03), (13.35, 13.35, .15, .13), (13.3, 13.3, .15, .16)], m, axis="z"); cut_z(o, [((3.3, 3.3), (0, 0), 1.6), ((1.5, 3.9), (0, -4.6), .7), ((.55, .55), (3.1, 1.2), .27), ((.5, .7), (6.6, 3.9), .02)])
    cyl("film", 6, .05, (0, 0, .05), mat("film", "#3a2a22", .3, coat=.5), n=64); cyl("hubring", 1.62, .02, (0, 0, .11), mat("hubring", "#d8d8d8", .5), n=48); cyl("hubhole", 1.42, .025, (0, 0, .112), M["dark"], n=48)
    put("label", [(-5.9, 2.3, .172), (3.5, 2.3, .172), (3.5, 6.1, .172), (-5.9, 6.1, .172)], [(0, 1, 2, 3)], mat("lab", "#ffffff", .7, image=label, edge=0), uv=lambda p, i: ((0, 0), (1, 0), (1, 1), (0, 1))[i]); g.location = Vector(at) * S; g.rotation_euler = [math.radians(a) for a in rot]; return g
def cut_z(o, parts):
    v = []; f = []
    for (w, h), (x, y), r in parts:
        ring = rrect(w, h, r, 10); k = len(ring); b = len(v)
        for z in (-1, 1): v += [(x + a, y + c, z) for a, c in ring]
        f += [(b + j, b + (j + 1) % k, b + k + (j + 1) % k, b + k + j) for j in range(k)] + [tuple(b + j for j in range(k))[::-1], tuple(b + k + j for j in range(k))]
    c = put(o.name + "-cut", v, f, None); c.hide_render = True; b = o.modifiers.new("cut", "BOOLEAN"); b.object = c; b.solver = "EXACT"; b.use_self = True; b.operation = "DIFFERENCE"; o.modifiers.move(len(o.modifiers) - 1, 0)
