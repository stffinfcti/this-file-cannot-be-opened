import sys, time; sys.path.insert(0, "."); t = time.time()
from room import *; import c81
s = start(960, 600, 24); M = c81.mats(); cove("0b5d33"); c81.case(M); c81.monitor(M, 15.4); c81.keyboard(M, (-3, -21, 0)); c81.disk(M, (31, -14, .02), "lab-donkey.png", (0, 0, -14)); light()
camera((-44, -270, 66), (-6, 0, 21), 88); shoot("81-wide.jpg"); print(round(time.time() - t, 1))
s.camera = camera((-31, -204, 53), (-9.8, 0, 31.4), 102); shoot("81-near.jpg")
for k in ("cover", "front", "floppy", "blank", "monitor"): 
    for o in c81.P[k].children: o.hide_render = True
s.camera = camera((-60, -120, 90), (0, 14, 6), 70); shoot("81-open.jpg"); print(round(time.time() - t, 1))
