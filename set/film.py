# film.py NAME COLOUR LABEL SHAPE WIDTH SPP FROM TO STEP   the computer comes together around the disk; the last frame is the near still
import sys, time; sys.path.insert(0, "."); t0 = time.time()
from room import *
name, colour, lab, shape, width, spp, a, b, step = sys.argv[sys.argv.index("--") + 1:]; W = int(width); H = round(W / 1.6) if shape == "wide" else round(W * 1.9); FPS = 24; END = 142
OLD = name == "donkey"          # the game of 1981 gets the computer of 1981
if OLD: import c81 as pc
else: import c95 as pc
IN, OUT, LAMP = ((1.7, 7.95, 7.97), (1.7, -7, .02), "redled") if OLD else ((13.9, 5.6, 3.62), (13.9, -4, .02), "amber")      # the disk: in its drive, and on the ground before that
s = start(W, H, int(spp)); s.render.fps = FPS; M = pc.mats(True) if name == "song" else pc.mats(); cove(colour); pc.case(M); pc.monitor(M, 15.4); pc.keyboard(M, (-3, -21, 0) if OLD else (-2, -20, 0)); pc.mouse(M, (30, -20, 0)); pc.disk(M, IN, lab); light(); P = pc.P
s.render.use_motion_blur = True; s.render.motion_blur_shutter = .45
def ease(x): x = min(max(x, 0), 1); return 1 - (1 - x) ** 3.4
def land(x):      # arrives fast, goes a hair too far, sits
    if x <= 0: return 0
    if x < .62: return 1.012 * ease(x / .62)
    if x < 1: k = (x - .62) / .38; return 1 + .012 * math.cos(k * math.pi * 1.5) * (1 - k) ** 1.6
    return 1
def smooth(x): x = min(max(x, 0), 1); return x * x * x * (x * (6 * x - 15) + 10)
# part: starts at, takes, comes from (x, y, z), turned by (x, y, z)
COME = dict(tray=(0.85, .55, (110, 24, 0), (0, 0, 14)), board=(1.17, .5, (-10, -8, 75), (16, -10, -20)), power=(1.37, .5, (70, 60, 30), (0, 0, -40)), drives=(1.49, .5, (30, -20, 70), (-20, 0, 24)), card0=(1.67, .36, (0, 0, 62), (0, 14, 0)), card1=(1.77, .36, (0, 6, 62), (0, -12, 0)),
    cover=(2.05, .52, (-14, 30, 80), (-14, 8, -10)), front=(2.35, .44, (0, -72, 8), (12, 0, 5)), cdrom=(2.63, .3, (10, -60, 6), (0, 0, 0)), blank=(2.73, .3, (12, -60, -2), (0, 0, 0)), floppy=(2.83, .3, (8, -60, -4), (0, 0, 0)), foot=(2.93, .36, (-60, 0, 26), (0, 0, 70)), monitor=(3.11, .62, (-26, 14, 86), (10, -9, -26)), keyboard=(3.57, .5, (-96, -34, 0), (0, 0, 16)), mouse=(3.73, .42, (80, -20, 0), (0, 0, -50)))
if OLD: COME = dict(tray=(0.85, .55, (110, 24, 0), (0, 0, 14)), board=(1.17, .5, (-10, -8, 75), (16, -10, -20)), power=(1.37, .5, (70, 60, 30), (0, 0, -40)), card0=(1.55, .36, (0, 0, 62), (0, 14, 0)), card1=(1.67, .36, (0, 6, 62), (0, -12, 0)), drives=(1.85, .5, (30, 50, 70), (-20, 0, 24)),
    cover=(2.2, .52, (-14, 30, 80), (-14, 8, -10)), front=(2.5, .44, (0, -72, 8), (12, 0, 5)), blank=(2.76, .3, (14, -60, -2), (0, 0, 0)), floppy=(2.9, .3, (4, -60, -4), (0, 0, 0)), monitor=(3.11, .62, (-26, 14, 86), (10, -9, -26)), keyboard=(3.62, .5, (-96, -34, 0), (0, 0, 16)))
rest = {k: (P[k].location.copy(), P[k].rotation_euler.copy()) for k in P}
CAM = dict(wide=[((9.4, -56, 34), (8.3, -4.2, .6), 85), ((-44, -270, 66), (-16, 0, 22), 82), ((-31, -204, 53), (-9.8, 0, 31.4), 102)], tall=[((14.4, -66, 40), (13.9, -1, 5.2), 82), ((-22, -330, 84), (0, 0, 24), 82), ((-14, -262, 58), (0, 0, 27), 82)])[shape]
if OLD: CAM[0] = dict(wide=((-4.6, -84, 50), (-7, -7, 1), 85), tall=((2.4, -96, 58), (1.7, -4, 6), 82))[shape]
cam = camera(*CAM[0]); mix = lambda p, q, k: tuple(x + (y - x) * k for x, y in zip(p, q))
def pose(f):
    t = f / FPS
    for k, (t1, d, fr, tu) in COME.items():
        if k not in P: continue
        g = P[k]; e = land((t - t1) / d); g.location = rest[k][0] + Vector(fr) * S * (1 - e); r = rest[k][1]; g.rotation_euler = (r[0] + math.radians(tu[0]) * (1 - e), r[1] + math.radians(tu[1]) * (1 - e), r[2] + math.radians(tu[2]) * (1 - e))
    k = smooth((t - .06) / 1.3); d = P["disk"]; hover = math.sin(min(t, 1.5) / 1.5 * math.pi) * 3.4
    d.location = Vector(mix(OUT, IN, k)) * S + Vector((0, 0, hover * S * (1 if t < 1.5 else 0))); d.rotation_euler = (math.radians(9 * math.sin(k * math.pi)), math.radians(5 * math.sin(k * math.pi)), math.radians(9 * (1 - k)))
    u = smooth((t - .05) / 1.8); v = smooth((t - 3.78) / 2.05); p, q, mm = (mix(CAM[0][i], CAM[1][i], u) if i < 2 else CAM[0][2] + (CAM[1][2] - CAM[0][2]) * u for i in range(3)); p, q, mm = mix(p, CAM[2][0], v), mix(q, CAM[2][1], v), mm + (CAM[2][2] - mm) * v
    j = max(0, 1 - abs(t - 3.55) / .1) * .25; cam.location = (Vector(p) + Vector((0, 0, j))) * S; cam.data.lens = mm; cam.rotation_euler = (Vector(q) * S - cam.location).to_track_quat("-Z", "Y").to_euler()
    on = 1 if t > 4.48 else 0; MATS["led"].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 6 * on; MATS[LAMP].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 5 * on
# nothing waits in the picture: every part starts outside of it, and does not exist before its turn
from bpy_extras.object_utils import world_to_camera_view as wc
def outside(g):
    p = [wc(s, cam, o.matrix_world @ Vector(c)) for o in g.children if not o.hide_render for c in o.bound_box]
    return all(q.z < .1 for q in p) or any(all(t(q) for q in p) for t in (lambda q: q.x < -.03, lambda q: q.x > 1.03, lambda q: q.y < -.03, lambda q: q.y > 1.03))
for k, (t1, d, fr, tu) in list(COME.items()):
    if k not in P: continue
    f1 = int(t1 * FPS)
    for m in (.8, 1, 1.2, 1.45, 1.75, 2.1, 2.5, 3, 3.6, 4.4, 5.4, 6.6):
        COME[k] = (t1, d, tuple(x * m for x in fr), tu); pose(f1); bpy.context.view_layer.update()
        if outside(P[k]): break
    print(k, "comes from", m, "times as far", "" if outside(P[k]) else "STILL IN SIGHT")
    for o in P[k].children:
        if o.hide_render: continue
        for f, v in ((-1, True), (f1, False)): o.hide_render = v; o.keyframe_insert("hide_render", frame=f)
# motion blur needs real keys: write them for every frame, straight between
for f in range(-1, END + 2):
    pose(f)
    for o in [P[k] for k in list(COME) + ["disk"] if k in P] + [cam]: o.keyframe_insert("location", frame=f); o.keyframe_insert("rotation_euler", frame=f)
    cam.data.keyframe_insert("lens", frame=f)
for m in ("led", LAMP):
    i = MATS[m].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"]
    for f, v in ((0, 0), (107, 0), (108, 6)): i.default_value = v; i.keyframe_insert("default_value", frame=f)
def curves(ad):
    if hasattr(ad.action, "fcurves") and len(getattr(ad.action, "fcurves", [])): return ad.action.fcurves
    return [c for l in ad.action.layers for st in l.strips for bag in st.channelbags for c in bag.fcurves]
for o in [x for x in D.objects if x.animation_data] + [cam.data] + [MATS[m].node_tree for m in ("led", LAMP)]:
    for c in curves(o.animation_data):
        for k in c.keyframe_points: k.interpolation = "CONSTANT" if c.data_path == "hide_render" else "LINEAR"
s.render.use_persistent_data = True; print("built", round(time.time() - t0, 1)); s.render.image_settings.file_format = "JPEG"; s.render.image_settings.quality = 95
for f in range(int(a), min(int(b), END) + 1, int(step)): s.frame_set(f); s.render.filepath = os.path.join(HERE, "out", f"{name}-{shape}-f", f"{f:04d}.jpg"); bpy.ops.render.render(write_still=True)
print("frames done", round(time.time() - t0, 1))
