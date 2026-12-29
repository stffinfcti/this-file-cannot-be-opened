#!/bin/zsh
# own.sh   the photographs for a visitor's own file: violet, and a disk nobody remembers
{
cd ${0:A:h}
for s in wide:2400:1600 tall:1180:900; do IFS=: read shape big small <<< "$s"
  for go in 1 2 3 4; do [ -s out/own-$shape-glow.png ] && break; ./blend.sh still.py own 5a2384 140 $big $shape > out/still-own-$shape.log 2>&1; done
  for go in 1 2 3 4; do [ -s out/own-$shape-f/0000.jpg ] && break; ./blend.sh film.py own 5a2384 lab-own.png $shape $small 32 0 0 1 > out/first-own-$shape.log 2>&1; done
  /usr/bin/python3 finish.py own $shape; echo "own $shape $(date +%H:%M:%S)"
done
exit
}
