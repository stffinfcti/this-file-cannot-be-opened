#!/bin/zsh
# film.sh NAME COLOUR LABEL wide|tall WIDTH SPP   renders the film in short pieces, so that others get their turn on the render computer
here=${0:A:h}; cd $here
for a in 0 19 38 57 76 95 114 133; do b=$((a+18)); for go in 1 2 3; do ./far.sh film.py $1 $2 $3 $4 $5 $6 $a $b 1 > out/film-$1-$4.log 2>&1; n=$(for f in $(seq $a $((b<142?b:142))); do [ -s out/$1-$4-f/$(printf %04d $f).jpg ] && echo 1; done | wc -l); [ $n -ge $(( (b<142?b:142) - a + 1 )) ] && break; done; echo "$1 $4 $a-$b: $n frames, $(date +%H:%M:%S)"; done
