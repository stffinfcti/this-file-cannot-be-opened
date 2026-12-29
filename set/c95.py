# The computer of 1990 to 1995: desktop case, 14 inch monitor, 101 keys. Every loose part is its own group, so it can come together.
from kit import *
P = {}
def mats(black=False):      # black: the machine of somebody who made music at night
    M = dict(case=mat("case", "#dcd5c3", .42, grain=.18, spot=.22), cover=mat("cover", "#d4ccb9", .5, grain=.4, grain_size=500, spot=.18), frame=mat("frame", "#d0c8b4", .46, grain=.18, spot=.2), dark=mat("dark", "#151513", .6),
             grey=mat("grey", "#8f897c", .5, grain=.2), smoke=mat("smoke", "#1b1a19", .22, coat=.6), steel=mat("steel", "#c9cbcc", .5, .55, grain=.12, grain_size=300), zinc=mat("zinc", "#c3c7c6", .5, .5, grain=.25, grain_size=120), pcb=mat("pcb", "#157a3c", .4, coat=.4),
             chip=mat("chip", "#17181a", .55), gold=mat("gold", "#c99a3a", .3, 1), white=mat("white", "#e9e5d8", .5), black=mat("black", "#0c0c0d", .45), ribbon=mat("ribbon", "#a7a49b", .6), red=mat("red", "#a8231b", .5), yellow=mat("yellow", "#d9a514", .55),
             glass=mat("glass", "#060807", .045, spec=.6, edge=0), led=mat("led", "#39e05a", .4, emit=6, dim="#17251a"), amber=mat("amber", "#ff8a12", .4, emit=5, dim="#241a12"), off=mat("off", "#2b3a2d", .35), blue=mat("blue", "#1c3f8f", .5), ink=mat("ink", "#3a3833", .6), badge=mat("badge", "#23262b", .3, coat=.5))
    if black: [MATS.pop(n, 0) for n in ("case", "cover", "frame", "grey", "ink")]; M.update(case=mat("case", "#2b2b2f", .4, grain=.3, spot=.12), cover=mat("cover", "#262629", .48, grain=.45, grain_size=500, spot=.1), frame=mat("frame", "#1f1f22", .42, grain=.25, spot=.12), grey=mat("grey", "#4a4a4f", .5, grain=.2), ink=mat("ink", "#cfcac0", .6))
    return M
def case(M, z0=0):
    W, Dp, H = 42, 39, 14.4; f = z0 + 1
    P["tray"] = group("tray"); box("floor", (W - 1.2, Dp - 1, .15), (0, Dp / 2 + 1.4, f), M["zinc"]); box("back", (W - 1.2, .15, H - 1.2), (0, Dp + .8, f), M["zinc"]); box("lip", (W - 1.2, .15, 1.6), (0, 2.2, f), M["zinc"]); box("rail", (.15, Dp - 2, H - 5), (3.9, Dp / 2 + 1.4, f), M["zinc"])
    for x in (-17, 17):
        for y in (5, 34): cyl("foot", 1.3, 1, (x, y, z0), M["black"])
    P["board"] = group("board"); bx = -8.4; box("pcb", (22, 30, .16), (bx, 22, f + .7), M["pcb"]); t = f + .86
    random.seed(4)
    for i in range(7): x = bx - 9.6 + i * 2.05; box("slot", (.8, 13.8, 1.1), (x, 29, t), M["black"], .08); box("slotin", (.2, 13.2, .02), (x, 29, t + 1.1), M["gold"])
    box("cpu", (4.6, 4.6, .5), (bx + 6.4, 13, t), M["chip"], .05); [box("fin", (4.4, .14, 1.5), (bx + 6.4, 11 + i * .5, t + .5), M["black"]) for i in range(9)]
    for i in range(4): box("simm", (10.8, .18, 2.4), (bx - 3.5, 10.4 + i * 1.15, t), M["pcb"]); [box("ram", (1, .14, 1.9), (bx - 8.3 + j * 1.2, 10.22 + i * 1.15, t + .3), M["chip"]) for j in range(9)]
    for i in range(26): w, d = random.choice([(1.5, 2.9), (2.4, 2.4), (1, 2), (2.8, 1.4)]); box("ic", (w, d, .32), (bx + random.uniform(5, 9.5), 16.5 + i * .72 % 19, t), M["chip"], .03)
    for i in range(22): cyl("cap", .28, .8, (bx + random.uniform(-10, 10), random.uniform(8, 9.4), t), random.choice([M["blue"], M["black"]]), n=14)
    for k, (i, h) in enumerate(((2, 8.6), (4, 9.2))):
        P[f"card{k}"] = group(f"card{k}"); x = bx - 9.6 + i * 2.05; box("card", (.16, 17, h), (x, 27.6, t + .6), M["pcb"]); box("bracket", (.12, .1, 11), (x + .3, 38.6, t - .6), M["steel"])
        for j in range(9): box("cic", (.3, random.choice([1.3, 2.6]), random.choice([1.2, 2.2])), (x + .2, 20.8 + j * 1.75, t + 2 + (j % 3) * 1.9), M["chip"], .03)
    P["power"] = group("power"); o = box("psu", (14.6, 15, 8.6), (12.6, 31.5, f + .3), M["steel"], .12); box("sticker", (9, .02, 5), (12.6, 23.98, f + 2), M["white"]); [box("line", (7.4, .01, .22), (12.6, 23.96, f + 2.6 + i * .7), M["ink"]) for i in range(6)]
    for i, m in enumerate(("red", "black", "yellow", "yellow", "red", "black")): wire("lead", [(7 + i * .5, 24.4, f + 6.4), (5.6 + i * .4, 20 - i * .5, f + 7.6 + (i % 3) * .5), (3 + i * .5, 17, f + 2.2)], .13, M[m])
    P["drives"] = group("drives")
    for z in (5.1, 9.4): box("bay", (14.6, 17, 4), (12.1, 11.4, z0 + z), M["steel"], .08)
    box("fdd", (10.1, 14, 2.4), (13.9, 10, z0 + 2.1), M["steel"], .08); box("hdd", (10, 14.4, 2.5), (-1.4, 11, z0 + 8), M["zinc"], .15)
    for k, (a, b) in enumerate((((9, 20, 11.2), (-3, 20, 2.6)), ((12, 18, 3.6), (0, 24, 2.6)))):
        for i in range(14): wire("rib", [(a[0] + i * .27, a[1], z0 + a[2]), ((a[0] + b[0]) / 2 + i * .27, a[1] + 3.4, z0 + 10.6 + k), (b[0] + i * .27, b[1] + 1.6, z0 + b[2] + 1)], .135, M["red"] if i == 0 else M["ribbon"], 2)
    P["cover"] = group("cover"); c = loft("hood", [(W, H, .5, 2.4), (W, H, .5, Dp + 1.6)], M["cover"], (0, 0, z0 + 1 + H / 2), close=(False, False)); s = c.modifiers.new("s", "SOLIDIFY"); s.thickness = .1 * S; s.offset = -1
    # the front, one piece, with everything cut out of it
    P["front"] = group("front"); cz = z0 + 1 + H / 2; o = loft("front", round_edge(W + .5, H + .5, .9, 0, 2.4, .45), M["case"], (0, 0, cz)); bay = [(12.1, 11.55), (12.1, 7.25)]
    cuts = [((14.95, 5, 4.25), (12.1, 1.2, z0 + z), .06) for _, z in bay] + [((10.35, 5, 2.62), (13.9, 1.2, z0 + 3.35), .06)] + [((21.6, .5, .28), (-9, 0, z0 + 13.7 - i * .72)) for i in range(9)] + [((12.8, .7, 3.1), (-13.4, 0, z0 + 3.7), .5), ((3.3, 6, 2.2), (-.6, 0, z0 + 3.7), .3)]
    cut(o, cuts); g = GROUP[0]
    box("inset", (12.7, .1, 3), (-13.4, .33, z0 + 2.2), M["smoke"]); box("btn", (3.1, 1.1, 2), (-.6, .35, z0 + 2.7), M["frame"], .18)
    for i, (t, on) in enumerate((("POWER", "led"), ("TURBO", "amber"), ("HDD", "off"))): cyl(f"led-{t}", .23, .3, (-18.55 + i * 2.25, .02, z0 + 4.25), M[on], "y", 20); text("t", t, .5, (-18.55 + i * 2.25, .27, z0 + 3.05), M["white"], .01)
    seg(M, "66", (-10.4, .24, z0 + 3.75), 1.5)
    for i in range(2): box("small", (1.05, .7, .62), (-3.7 - i * 1.55 - .3, .1, z0 + 3.4), M["frame"], .12)
    badge(M, (-17.2, 0, z0 + 5.75), "STILL", "486 DX2")
    P["cdrom"] = group("cdrom"); z = z0 + 9.55; b = box("cdf", (14.8, 1.4, 4.1), (12.1, .75, z), M["frame"], .12); cut(b, [((13.3, .3, 1.75), (12.1, 0, z + 2.75), .2), ((.42, 1, .42), (6, 0, z + .75), .2)])
    box("traydoor", (13.1, .2, 1.6), (12.1, .13, z + 1.96), M["frame"], .06); box("ej", (1.5, .4, .5), (18.1, .06, z + .5), M["frame"], .08); cyl("vol", .5, .4, (7.7, -.18, z + .8), M["grey"], "y", 24); cyl("cdled", .13, .2, (9.3, -.03, z + .78), M["off"], "y", 16); text("cdt", "4x  CD-ROM", .55, (13.2, .03, z + .78), M["ink"], .01)
    P["blank"] = group("blank"); z = z0 + 5.25; b = box("blankf", (14.8, 1.4, 4.1), (12.1, .75, z), M["frame"], .12); cut(b, [((13.4, .16, .14), (12.1, 0, z + .8 + i * .62)) for i in range(5)])
    P["floppy"] = group("floppy"); z = z0 + 2.08; b = box("fdf", (10.2, 1.4, 2.5), (13.9, .75, z), M["frame"], .1); cut(b, [((9.2, 3, .42), (13.9, 0, z + 1.6)), ((3.2, .5, .8), (13.9, 0, z + 1.6), .2)]); box("mouth", (9.3, .1, .6), (13.9, 1.3, z + 1.3), M["dark"]); box("eject", (1.5, .55, .62), (17.4, -.1, z + .42), M["grey"], .1); box("fled", (.5, .1, .24), (10.2, .02, z + .6), M["off"])
def seg(M, s, at, h):
    on = {"6": "acdefg", "8": "abcdefg", "3": "abcdg", "5": "acdfg", "0": "abcdef", "2": "abdeg", "1": "bc", "4": "bcfg"}; w = h * .55; t = h * .11
    for i, ch in enumerate(s):
        x = at[0] + i * h * .85
        for k, (a, b, wd, hh) in dict(a=(0, h / 2, w, t), g=(0, 0, w, t), d=(0, -h / 2, w, t), f=(-w / 2, h / 4, t, h * .42), b=(w / 2, h / 4, t, h * .42), e=(-w / 2, -h / 4, t, h * .42), c=(w / 2, -h / 4, t, h * .42)).items():
            box("seg-" + ("on" if k in on[ch] else "no"), (wd * .92, .03, hh), (x + a, at[1], at[2] + b), M["amber"] if k in on[ch] else M["badge"], base=False)
def badge(M, at, a, b):
    box("badge", (5.4, .16, 1.5), (at[0], at[1], at[2] - .1), M["badge"], .06); text("ba", a, 1.02, (at[0] - 2.45, at[1] - .09, at[2] + .66), M["white"], .02, align="LEFT", space=1.05); text("bb", b, .5, (at[0] + 2.45, at[1] - .09, at[2] + .5), M["white"], .02, align="RIGHT")
TUBE = {}
def monitor(M, z0):
    P["foot"] = group("foot"); loft("plate", [(23.4, 21.4, 4, 0), (24, 22, 4.2, .3), (24, 22, 4.2, 1), (23, 21, 4, 1.4)], M["case"], (0, 17, z0), "z"); loft("neck", [(15, 15, 7, 1.4), (14, 14, 6.6, 3.2)], M["frame"], (0, 17, z0), "z")
    P["monitor"] = group("monitor"); W, H = 36.6, 33; z = z0 + 3.2 + H / 2; up = 2.1; ow, oh, tw, th = 29.4, 23.2, 27.2, 20.6
    rings = [(W - 1.4, H - 1.4, 1.2, .16, 0, 0)][:0] + [(tw, th, 1.5, 2.9, 0, up), (tw + .3, th + .3, 1.5, 2.3, 0, up), (ow - .5, oh - .5, 1.5, .28, 0, up), (ow - .1, oh - .1, 1.6, .05, 0, up), (ow + .3, oh + .3, 1.7, 0, 0, up)] + round_edge(W, H, 1.7, 0, 4.6, .7)[0:]
    o = loft("face", rings, M["case"], (0, 0, z), close=(False, False))
    b = loft("body", [(W - .35, H - .35, 1.6, 4.55), (W - .35, H - .35, 1.6, 4.75), (W, H, 1.7, 4.8), (W, H, 1.7, 11), (W - 1, H - 1, 2.2, 13), (27, 24.5, 3, 27, 0, -.6), (25.6, 23, 3, 34.5, 0, -1), (24.8, 22.2, 3, 35, 0, -1)], M["case"], (0, 0, z), close=(False, True))
    cut(b, [((.34, 9, 4), (-9.6 + i * .8, 21.5, z + 13.5)) for i in range(25)])
    # the strip under the picture
    cut(o, [((2.5, .9, 1.35), (14.6, 0, z - 13.35), .3), ((8.6, .24, 2), (5.2, 0, z - 13.35), .25)]); box("mbtn", (2.3, .8, 1.15), (14.6, .25, z - 13.92), M["frame"], .15); cyl("mled", .22, .3, (12.2, -.1, z - 13.35), M["led"], "y", 20); box("flap", (8.4, .2, 1.8), (5.2, .12, z - 14.25), M["case"], .08); badge(M, (-13.6, -.02, z - 13.95), "STILL", "14 VGA")
    # the glass: a shallow bulge. The picture sits a little inside its edge.
    n, k = 48, 36; v = []; f = []; bulge = lambda u, w: 2.75 - 1.15 * (1 - (u * u * .55 + w * w * .45)); pic = (13.05, 9.75)
    for j in range(k + 1):
        for i in range(n + 1): u, w = i / n * 2 - 1, j / k * 2 - 1; v.append((u * (tw / 2 + .3), bulge(u, w), z + up + w * (th / 2 + .3)))
    f = [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(k) for i in range(n)]; g = put("glass", v, f, M["glass"], True); TUBE["o"] = g
    TUBE["grid"] = [[(u * pic[0], bulge(u * pic[0] / (tw / 2 + .3), w * pic[1] / (th / 2 + .3)) - .02, z + up + w * pic[1]) for u in [i / 32 * 2 - 1 for i in range(33)]] for w in [1 - j / 24 * 2 for j in range(25)]]
    # what shines when it is on: the picture itself, a hair in front of the glass (only in the light pass)
    gv = [p for r in TUBE["grid"] for p in r]; lit = put("lit", gv, [(j * 33 + i, (j + 1) * 33 + i, (j + 1) * 33 + i + 1, j * 33 + i + 1) for j in range(24) for i in range(32)], mat("lit", "#ffffff", 1, emit=1), True); lit.hide_render = True; TUBE["lit"] = lit
def keyboard(M, at, which="keys95", tilt=6, name="keyboard"):
    k = json.load(open(os.path.join(HERE, which + ".json"))); U = 1.9; w, h = k["w"] * U, k["h"] * U; g = P[name] = group(name); m = mat(which, "#ffffff", .5, grain=.15, image=which + ".png"); bw, bd = w + 2.6, h + 3.4
    o = loft("kb", [(bw - .4, bd - .4, 1, 0), (bw, bd, 1.1, .3), (bw, bd, 1.1, 1.5), (bw - .5, bd - .5, 1, 1.85), (w + .5, h + .5, .3, 1.85), (w + .4, h + .4, .3, 1.2)], M["case"], (0, 0, 0), "z")
    v = []; f = []; uv = []
    for x, y, kw, kh, grey in k["keys"]:
        x0, x1, y1, y0 = x * U - w / 2 + .08, (x + kw) * U - w / 2 - .08, h / 2 - y * U - .08, h / 2 - (y + kh) * U + .08; b = len(v); a, c = .26, .24
        for px, py, pz in ((x0, y0, 1.2), (x1, y0, 1.2), (x1, y1, 1.2), (x0, y1, 1.2), (x0 + a, y0 + c, 2.55), (x1 - a, y0 + c, 2.55), (x1 - a, y1 - .1, 2.7), (x0 + a, y1 - .1, 2.7)): v.append((px, py, pz)); uv.append(((px + w / 2) / w, (py + h / 2) / h))
        f += [(b + 4, b + 5, b + 6, b + 7), (b, b + 1, b + 5, b + 4), (b + 1, b + 2, b + 6, b + 5), (b + 2, b + 3, b + 7, b + 6), (b + 3, b, b + 4, b + 7)]
    o = put("keys", v, f, m, uv=lambda p, i: uv[i]); e = o.modifiers.new("b", "BEVEL"); e.width = .11 * S; e.segments = 2; o.data.polygons.foreach_set("use_smooth", [True] * len(f)); n = o.modifiers.new("n", "WEIGHTED_NORMAL"); n.keep_sharp = True
    g.location = Vector(at) * S; g.rotation_euler = (math.radians(tilt), 0, 0); return g
def mouse(M, at, turn=-8):
    g = P["mouse"] = group("mouse"); o = loft("m", [(5.4, 9.4, 2, 0), (6.2, 10.4, 2.4, .5), (6.2, 10.4, 2.4, 1.6), (5.6, 9.6, 2.3, 2.5, 0, .1), (4.2, 7.6, 2, 3.1, 0, .3), (2, 4, .9, 3.35, 0, .5)], M["case"], (0, 0, 0), "z"); cut(o, [((.14, 5.2, 1.1), (0, 2.6, 3.1)), ((5.2, .14, 1.1), (0, .1, 3.2))])
    g.location = Vector(at) * S; g.rotation_euler = (0, 0, math.radians(turn))
def disk(M, at, label, color="#22242a", rot=(0, 0, 0)):
    g = P["disk"] = group("disk"); m = mat("disk", color, .42, grain=.2); o = loft("d", [(8.9, 9.3, .25, 0), (9, 9.4, .3, .06), (9, 9.4, .3, .27), (8.9, 9.3, .25, .33)], m, axis="z"); cut(o, [((.4, .4, 2), (3.9, -4.2, .1)), ((5.4, 3.3, .1), (.35, 3.05, .33))]); box("shut", (4.4, 3.1, .36), (-.2, 3.15, -.015), M["steel"], .03); box("hole", (1.1, 2.3, .38), (1, 3.2, -.025), M["dark"])
    put("label", [(-3.5, -4.55, .335), (3.5, -4.55, .335), (3.5, .85, .335), (-3.5, .85, .335)], [(0, 1, 2, 3)], mat("lab", "#ffffff", .7, image=label, edge=0), uv=lambda p, i: ((0, 0), (1, 0), (1, 1), (0, 1))[i]); g.location = Vector(at) * S; g.rotation_euler = [math.radians(a) for a in rot]; return g
