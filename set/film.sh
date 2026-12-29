#!/bin/zsh
# film.sh NAME COLOUR LABEL wide|tall WIDTH SPP   renders the film in short pieces, so that others get their turn on the render computer. Pieces that are there already are not made again.
{
cd ${0:A:h}
have() { local n=0 f; for f in $(seq $1 $2); do [ -s out/$name-$shape-f/$(printf %04d $f).jpg ] && n=$((n+1)); done; echo $n }
name=$1 colour=$2 label=$3 shape=$4 width=$5 spp=$6
for a in 0 19 38 57 76 95 114 133; do
  b=$((a+18)); [ $b -gt 142 ] && b=142
  for go in 1 2 3 4 5 6; do
    [ $(have $a $b) -eq $((b-a+1)) ] && break
    [ $go -gt 1 ] && sleep 8
    ./far.sh film.py $name $colour $label $shape $width $spp $a $b 1 > out/film-$name-$shape.log 2>&1
  done
  echo "$name $shape $a-$b: $(have $a $b) frames, $(date +%H:%M:%S)"
done
exit
}
