# still.py NAME COLOUR LABEL [spp] [width]   the finished computer, close, twice: as it stands, and lit only by its own screen
import sys, time; sys.path.insert(0, "."); t = time.time()
from room import *
name, colour, spp, width, shape = (sys.argv[sys.argv.index("--") + 1:] + ["96", "1600", "wide"])[:5] if len(sys.argv[sys.argv.index("--") + 1:]) < 5 else sys.argv[sys.argv.index("--") + 1:][:5]
W = int(width); H = round(W / 1.6) if shape == "wide" else round(W * 1.9)
if name == "donkey": import c81 as pc
else: import c95 as pc
s = start(W, H, int(spp)); M = pc.mats(True) if name == "song" else pc.mats(); cove(colour); pc.case(M); pc.monitor(M, 15.4); pc.keyboard(M, (-3, -21, 0) if name == "donkey" else (-2, -20, 0)); pc.mouse(M, (30, -20, 0)); light()
NEAR = dict(wide=((-31, -204, 53), (-9.8, 0, 31.4), 102), tall=((-14, -250, 56), (0, 0, 27), 82))
camera(*NEAR[shape]); json.dump(dict(w=W, h=H, grid=where(pc.TUBE["grid"])), open(f"out/{name}-{shape}.json", "w")); shoot(f"{name}-{shape}.png"); print("still", round(time.time() - t, 1))
light("none"); s.world.node_tree.nodes["Background"].inputs[0].default_value = (0, 0, 0, 1)
for m in ("led", "amber", "redled"):
    if m in MATS: MATS[m].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 0
l = pc.TUBE["lit"]; l.hide_render = False; l.visible_camera = False; MATS["lit"].node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 3.2
shoot(f"{name}-{shape}-glow.png"); print("glow", round(time.time() - t, 1))
