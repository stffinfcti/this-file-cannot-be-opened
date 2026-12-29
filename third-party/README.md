# What is not ours, and where it comes from

| Part | Where it lies here | Licence | From |
|---|---|---|---|
| v86, the PC in JavaScript and WebAssembly | `web/lib/libv86.mjs`, `v86.js`, `v86.wasm`, `pc/v86.mjs` | BSD-2 | [github.com/copy/v86](https://github.com/copy/v86), commit d7a5364, with [v86.patch](v86.patch): it lets a program read the screen without a browser |
| SeaBIOS 1.16.2 and its VGA BIOS | `web/lib/seabios.bin`, `vgabios.bin` | [LGPL-3](COPYING.LESSER) | [seabios.org](https://www.seabios.org), as v86 ships them (its script `bios/fetch-and-build-seabios.sh` builds them) |
| FreeDOS kernel 2043, FreeCOM 0.85a, FDAPM, CuteMouse 2.1b4, MODE | `web/lib/dos`, `pc/dos` | GPL-2 | the packages of the [FreeDOS project](https://www.freedos.org), complete and with their sources, in [freedos/](freedos) |
| HimemX 3.38 | the same | GPL, Artistic, public domain | the same |
| JemmEx 5.84 | the same | Artistic | the same |
| Redaction, made for an exhibition of Titus Kaphar and Reginald Dwayne Betts at MoMA PS1 | `web/type` | OFL-1.1 | [redaction.us](https://www.redaction.us), [github.com/jeremymickel/Redaction](https://github.com/jeremymickel/Redaction) |
| The sounds of the building: a filing cabinet, a suitcase, a seat belt, a floppy disk | `set/sound` | CC0 | recorded by Joseph Sardin, [bigsoundbank.com](https://bigsoundbank.com) |
| Libre Franklin | `web/type` | OFL-1.1 | [github.com/googlefonts/Libre-Franklin](https://github.com/googlefonts/Libre-Franklin) |

## The programs on the kept disks

| Disk | Program | Why it may lie here |
|---|---|---|
| `web/disks/donkey.img.gz` | GW-BASIC, from Microsoft's own source, built by TK Chia | MIT |
| `web/disks/doom19.img.gz` | Doom 1.9, the free first episode, by id Software | its licence says: "you may make copies of the Software to give to other persons" ([the whole text, as Debian keeps it](https://sources.debian.org/data/non-free/d/doom-wad-shareware/1.9.fixed-2/debian/copyright)). We added one file to what the agent built: `files/doom-sound/DEFAULT.CFG` tells Doom that there is a sound card |
| `web/disks/doom12.img.gz` | Doom 1.2, the same free episode, to show what the wrong version does | `LICENSE.DOC` in the package says the same sentence |
| `web/disks/song.img.gz` | Cubic Player 1.7, by Niklas Beisert | its manual says: "You are allowed to copy it without restrictions for non-commercial use." |

Word 5.5 is on no disk here. Microsoft still gives it away, so the visitor's browser gets it there and builds the disk by itself.

## The old files

| File | From |
|---|---|
| `DONKEY.BAS` | Microsoft's [MS-DOS repository](https://github.com/microsoft/MS-DOS), MIT |
| `MUSIC1.S3M` | the [source of Second Reality](https://github.com/mtuomi/SecondReality) by Future Crew, public domain (Unlicense). The song itself is by Purple Motion. In the source its notes are locked; `tools/unlock.mjs` takes the lock off |
| `E1M1-010.LMP` | a recording that a player gave to the public Doom archive in June 1995. Their name is not repeated here |
| `OCTOBER.DOC` | a sample letter in Microsoft's Word 5.5 package. It is taken out of the package in the browser, there is no copy here |

The computers, the disks and the films on the page are our own models, made in Blender (`set/`).
