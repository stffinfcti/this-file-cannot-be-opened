import sys, time; sys.path.insert(0, "."); t = time.time()
from room import *; import c95
a = sys.argv[sys.argv.index("--") + 1:]; views = a or ["all"]
s = start(1200, 750, 48); M = c95.mats(); cove("#a3240f"); c95.case(M); c95.monitor(M, 15.4); c95.keyboard(M, (-2, -20, 0)); c95.mouse(M, (30, -20, 0)); c95.disk(M, (-32, -24, 0), "lab-doom.png", rot=(0, 0, 14)); light()
print("built", round(time.time() - t, 1))
V = dict(all=((-44, -270, 66), (-16, 0, 22), 82), front=((-10, -110, 14), (0, 0, 9), 75), screen=((-8, -130, 40), (0, 0, 35), 85), keys=((-30, -90, 50), (0, -20, 2), 70), disk=((-34, -70, 42), (-31, -24, 0), 85), inside=((-60, -110, 90), (0, 18, 8), 60))
for v in views:
    if v == "inside":
        for g in ("cover", "front", "monitor", "foot", "cdrom", "blank", "floppy", "keyboard", "mouse", "disk"):
            for o in c95.P[g].children_recursive: o.hide_render = True
    camera(*V[v]); shoot(f"t-{v}.png"); print(v, round(time.time() - t, 1))
