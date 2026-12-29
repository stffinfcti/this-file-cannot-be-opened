# sound.py 95|81 OUT.wav [PACE]   what one hears while the computer comes together. Every sound is a real recording by Joseph Sardin
# (bigsoundbank.com, CC0): drawers of a metal cabinet, the lock of a suitcase, a seat belt, a floppy disk going into its drive.
# The moments are those of film.py: a part is heard when it touches.
import subprocess, sys
import numpy as np
SR = 48000; kind, out = sys.argv[1:3]; PACE = float(sys.argv[3]) if len(sys.argv) > 3 else 1.0; HERE = __file__.rsplit("/", 1)[0]; LONG = 6.0
cache = {}
def sound(n):
    if n not in cache: cache[n] = np.frombuffer(subprocess.run(["/opt/homebrew/bin/ffmpeg", "-loglevel", "error", "-i", f"{HERE}/sound/{n}.ogg", "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout, np.float32)
    return cache[n]
mix = np.zeros((int(LONG * SR), 2), np.float64)
# from file n, the hit at second "at": length, loudness of its loudest moment, place from -1 (left) to 1 (right), pitch
def hit(t, n, at, long=.35, loud=.3, pan=0, pitch=1.0, before=.012):
    x = sound(n); a = max(0, int((at - before) * SR)); s = x[a:a + int((long + before) * SR * pitch)].astype(np.float64)
    if pitch != 1: s = np.interp(np.arange(0, len(s) - 1, pitch), np.arange(len(s)), s)
    s = s - s.mean(); s *= loud / (np.abs(s).max() + 1e-9); fade = min(len(s) // 2, int(.6 * len(s))); s[-fade:] *= np.cos(np.linspace(0, np.pi / 2, fade)) ** 2; s[:96] *= np.linspace(0, 1, 96)
    i = int((t * PACE - before / pitch) * SR); j = min(len(mix), i + len(s)); s = s[:j - i]; ang = (pan + 1) * np.pi / 4
    mix[i:j, 0] += s * np.cos(ang) * 1.414; mix[i:j, 1] += s * np.sin(ang) * 1.414
land = lambda t1, d: t1 + d * .6
hit(.10, "1395", .233, .22, .10, .15)                                     # the disk is picked up
hit(land(.85, .55), "0773", 5.865, .5, .52, .25, .92)                     # the tray of the case on the ground
hit(land(1.17, .5), "0801", 11.492, .2, .34, 0)                           # the board
hit(land(1.37, .5), "0772", 12.1, .3, .46, .2)                            # the power supply, heavy
if kind == "95":
    hit(land(1.49, .5), "0792", 12.648, .3, .34, .3)                      # the drives
    hit(land(1.67, .36), "1506", .823, .16, .30, -.1); hit(land(1.77, .36), "0656", 11.0, .16, .26, -.05)      # two cards snap into their slots
    hit(land(2.05, .52), "0773", 1.022, .5, .50, .05)                     # the cover
    hit(land(2.35, .44), "2902", .355, .25, .42, .05)                     # the front
    for t, a, l in ((2.63, 17.685, .24), (2.73, 22.997, .22), (2.83, 26.985, .24)): hit(land(t, .3), "0801", a, .16, l, .25)      # three covers
    hit(land(2.93, .36), "0801", 32.215, .2, .26, -.05)                   # the foot of the monitor
    keys, mouse = 3.57, 3.73
else:
    hit(land(1.55, .36), "1506", .823, .16, .30, -.1); hit(land(1.67, .36), "0656", 11.0, .16, .26, -.05)
    hit(land(1.85, .5), "0792", 12.648, .3, .36, .3, .9)
    hit(land(2.2, .52), "0773", 1.022, .55, .54, .05, .94)
    hit(land(2.5, .44), "2902", .355, .25, .44, .05, .94)
    for t, a, l in ((2.76, 17.685, .24), (2.9, 26.985, .26)): hit(land(t, .3), "0801", a, .16, l, .25)
    keys, mouse = 3.62, None
hit(land(3.11, .62), "1500", .935, .4, .60, .05); hit(land(3.11, .62), "2896", .24, .4, .32, .05)      # the monitor, the heaviest of all
hit(land(keys, .5), "2895", .242, .45, .34, -.1)                          # the keyboard
if mouse: hit(land(mouse, .42), "0801", 10.318, .12, .12, .5)
hit(4.49, "0027", 2.295, .25, .50, .2)                                    # the switch
hit(4.85, "1396", 1.6, 1.12, .10, .2)                                     # the drive looks for the disk
peak = np.abs(mix).max(); mix *= .7 / peak
raw = (np.clip(mix, -1, 1) * 32767).astype("<i2").tobytes()
subprocess.run(["/opt/homebrew/bin/ffmpeg", "-loglevel", "error", "-y", "-f", "s16le", "-ar", str(SR), "-ac", "2", "-i", "-", out], input=raw, check=True); print(out, "peak before", round(peak, 2))
