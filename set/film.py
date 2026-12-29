# film.py NAME COLOUR LABEL SHAPE WIDTH SPP FROM TO STEP   the computer comes together around the disk; the last frame is the near still
import sys, time; sys.path.insert(0, "."); t0 = time.time()
from room import *; import c95
name, colour, lab, shape, width, spp, a, b, step = sys.argv[sys.argv.index("--") + 1:]; W = int(width); H = round(W / 1.6) if shape == "wide" else round(W * 1.9); FPS = 24; END = 132
s = start(W, H, int(spp)); s.render.fps = FPS; M = c95.mats(); cove(colour); c95.case(M); c95.monitor(M, 15.4); c95.keyboard(M, (-2, -20, 0)); c95.mouse(M, (30, -20, 0)); c95.disk(M, (13.9, 3.4, 3.62), lab); light(); P = c95.P
s.render.use_motion_blur = True; s.render.motion_blur_shutter = .45
def ease(x): x = min(max(x, 0), 1); return 1 - (1 - x) ** 3.4
def land(x):      # arrives fast, goes a hair too far, sits
    if x <= 0: return 0
    if x < .62: return 1.012 * ease(x / .62)
    if x < 1: k = (x - .62) / .38; return 1 + .012 * math.cos(k * math.pi * 1.5) * (1 - k) ** 1.6
    return 1
def smooth(x): x = min(max(x, 0), 1); return x * x * x * (x * (6 * x - 15) + 10)
# part: starts at, takes, comes from (x, y, z), turned by (x, y, z)
COME = dict(tray=(.42, .55, (110, 24, 0), (0, 0, 14)), board=(.74, .5, (-10, -8, 75), (16, -10, -20)), power=(.94, .5, (70, 60, 30), (0, 0, -40)), drives=(1.06, .5, (30, -20, 70), (-20, 0, 24)), card0=(1.24, .36, (0, 0, 62), (0, 14, 0)), card1=(1.34, .36, (0, 6, 62), (0, -12, 0)),
    cover=(1.62, .52, (-14, 30, 80), (-14, 8, -10)), front=(1.92, .44, (0, -72, 8), (12, 0, 5)), cdrom=(2.2, .3, (10, -60, 6), (0, 0, 0)), blank=(2.3, .3, (12, -60, -2), (0, 0, 0)), floppy=(2.4, .3, (8, -60, -4), (0, 0, 0)), foot=(2.5, .36, (-60, 0, 26), (0, 0, 70)), monitor=(2.68, .62, (-26, 14, 86), (10, -9, -26)), keyboard=(3.14, .5, (-96, -34, 0), (0, 0, 16)), mouse=(3.3, .42, (80, -20, 0), (0, 0, -50)))
rest = {k: (P[k].location.copy(), P[k].rotation_euler.copy()) for k in P}
CAM = dict(wide=[((5.5, -82, 50), (4.6, -4.5, 1), 85), ((-44, -270, 66), (-16, 0, 22), 82), ((-31, -204, 53), (-9.8, 0, 31.4), 102)], tall=[((14.5, -96, 58), (13.7, -1, 6), 82), ((-22, -330, 84), (0, 0, 24), 82), ((-14, -262, 58), (0, 0, 27), 82)])[shape]
cam = camera(*CAM[0]); mix = lambda p, q, k: tuple(x + (y - x) * k for x, y in zip(p, q))
def pose(f):
    t = f / FPS
    for k, (t1, d, fr, tu) in COME.items():
        if k not in P: continue
        g = P[k]; e = land((t - t1) / d); g.location = rest[k][0] + Vector(fr) * S * (1 - e); r = rest[k][1]; g.rotation_euler = (r[0] + math.radians(tu[0]) * (1 - e), r[1] + math.radians(tu[1]) * (1 - e), r[2] + math.radians(tu[2]) * (1 - e))
    k = smooth((t - .06) / .95); d = P["disk"]; hover = math.sin(min(t, 1.2) / 1.2 * math.pi) * 2.6
    d.location = Vector(mix((13.9, -4, .02), (13.9, 3.4, 3.62), k)) * S + Vector((0, 0, hover * S * (1 if t < 1.2 else 0))); d.rotation_euler = (math.radians(9 * math.sin(k * math.pi)), math.radians(5 * math.sin(k * math.pi)), math.radians(9 * (1 - k)))
    u = smooth((t - .1) / 2.5); v = smooth((t - 3.35) / 2.05); p, q, mm = (mix(CAM[0][i], CAM[1][i], u) if i < 2 else CAM[0][2] + (CAM[1][2] - CAM[0][2]) * u for i in range(3)); p, q, mm = mix(p, CAM[2][0], v), mix(q, CAM[2][1], v), mm + (CAM[2][2] - mm) * v
    j = max(0, 1 - abs(t - 3.12) / .1) * .25; cam.location = (Vector(p) + Vector((0, 0, j))) * S; cam.data.lens = mm; cam.rotation_euler = (Vector(q) * S - cam.location).to_track_quat("-Z", "Y").to_euler()
    on = 1 if t > 4.05 else 0; MATS["led"].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 6 * on; MATS["amber"].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 5 * on
# motion blur needs real keys: write them for every frame, straight between
for f in range(-1, END + 2):
    pose(f)
    for o in [P[k] for k in list(COME) + ["disk"] if k in P] + [cam]: o.keyframe_insert("location", frame=f); o.keyframe_insert("rotation_euler", frame=f)
    cam.data.keyframe_insert("lens", frame=f)
for m in ("led", "amber"):
    i = MATS[m].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"]
    for f, v in ((0, 0), (97, 0), (98, 6)): i.default_value = v; i.keyframe_insert("default_value", frame=f)
def curves(ad):
    if hasattr(ad.action, "fcurves") and len(getattr(ad.action, "fcurves", [])): return ad.action.fcurves
    return [c for l in ad.action.layers for st in l.strips for bag in st.channelbags for c in bag.fcurves]
for o in [x for x in D.objects if x.animation_data] + [cam.data] + [MATS[m].node_tree for m in ("led", "amber")]:
    for c in curves(o.animation_data):
        for k in c.keyframe_points: k.interpolation = "LINEAR"
s.render.use_persistent_data = True; print("built", round(time.time() - t0, 1)); s.render.image_settings.file_format = "JPEG"; s.render.image_settings.quality = 95
for f in range(int(a), min(int(b), END) + 1, int(step)): s.frame_set(f); s.render.filepath = os.path.join(HERE, "out", f"{name}-{shape}-f", f"{f:04d}.jpg"); bpy.ops.render.render(write_still=True)
print("frames done", round(time.time() - t0, 1))
