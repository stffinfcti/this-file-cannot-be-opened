#!/bin/zsh
# blend.sh script.py [args]   runs one of these scripts in Blender. Pictures land in out/.
# A film has 143 frames, and each takes a graphics card some seconds: when there is a far.sh beside this file (it is not in the repository), another computer does it.
cd ${0:A:h}; [ -x far.sh ] && exec ./far.sh "$@"
mkdir -p out && exec blender -b --factory-startup -P $1 -- ${@:2}
