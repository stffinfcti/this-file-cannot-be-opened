#!/bin/sh
# start.sh FILE [NOTE]   one night in the background, its words in nights/
cd "$(dirname "$0")/.." && mkdir -p nights && n=$(basename "$1" | tr 'A-Z.' 'a-z-') && nohup node agent/night.mjs "$@" > "nights/$n.txt" 2>&1 &
