# front.py WIDTH SPP [1995|1981]   the monitor alone, straight from the front, without a background: it stands in rows on the white part of the page
import sys, time; sys.path.insert(0, "."); t = time.time()
from room import *; import c95
width, spp, year = (sys.argv[sys.argv.index("--") + 1:] + ["1995"])[:3]; W = int(width)
if year == "1981": import c81 as machine
else: machine = c95
s = start(W, round(W * 1.0), int(spp)); s.render.film_transparent = True; M = machine.mats(); machine.monitor(M, 0); light()
for o in LAMPS: o.data.energy *= 1.12
camera((0, -900, 30), (0, 0, 17.6), 640); json.dump(dict(w=W, h=W, grid=where(machine.TUBE["grid"])), open(f"out/front{year}.json", "w")); shoot(f"front{year}.png"); print("front", round(time.time() - t, 1))
