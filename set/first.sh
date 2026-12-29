#!/bin/zsh
# first.sh   only the first picture of every film: the disk alone on the ground, before anything is built
{
cd ${0:A:h}; typeset -A C=(doom a3240f donkey 0b5d33 song d98e00 word 0d2f9e)
one() { [ -s out/$1-$2-f/0000.jpg ] || ./blend.sh film.py $1 $C[$1] lab-$1.png $2 $3 $4 0 0 1 > out/first-$1-$2.log 2>&1; /usr/bin/python3 finish.py $1 $2; echo "$1 $2 $(date +%H:%M:%S)" }
for n in word donkey; do one $n wide 1600 32; done
for n in doom donkey song word; do one $n tall 900 32; done
exit
}
