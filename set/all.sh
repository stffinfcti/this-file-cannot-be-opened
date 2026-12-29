#!/bin/zsh
# all.sh   every photograph and every film of the page, one after the other, in the queue of the render computer. What is there already is not made again.
{
cd ${0:A:h}; typeset -A C=(doom a3240f donkey 0b5d33 song d98e00 word 0d2f9e)
still() { [ -s out/$1-$2.json -a -s out/$1-$2-glow.png -a out/$1-$2-glow.png -nt still.py ] && return
  for go in 1 2 3 4 5 6; do ./far.sh still.py $1 $C[$1] 140 $3 $2 > out/still-$1-$2.log 2>&1; [ -s out/$1-$2-glow.png -a out/$1-$2-glow.png -nt still.py ] && break; sleep 8; done
  /usr/bin/python3 finish.py $1 $2; echo "still $1 $2 $(date +%H:%M:%S)" }
film() { ./film.sh $1 $C[$1] lab-$1.png $2 $3 $4; /usr/bin/python3 finish.py $1 $2; echo "film $1 $2 $(date +%H:%M:%S)" }
for n in donkey song word; do still $n wide 2400; done
film doom wide 1920 40
for n in doom donkey song word; do still $n tall 1180; done
for n in song donkey word; do film $n wide 1600 32; done
for n in doom donkey song word; do film $n tall 900 32; done
exit
}
