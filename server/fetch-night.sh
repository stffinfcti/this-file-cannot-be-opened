#!/bin/zsh
# fetch-night.sh NIGHT NAME   brings one finished night from the Sprite into the page: the notebook and the pictures (not the disk)
export PATH="/opt/homebrew/bin:$PATH"; here=${0:A:h}/..; to=$here/web/nights/$2; mkdir -p $to $here/keep/$2
fly sprites exec -o ORG --no-port-forward -s ${SPRITE:-sprite-gamma} -- sh -c "cd /home/sprite/oldfile/keep/$1 && tar -cz log.json *.png | base64 -w0" | base64 -d | tar -xz -C $to
[ -n "$DISK" ] && fly sprites exec -o ORG --no-port-forward -s ${SPRITE:-sprite-gamma} -- sh -c "base64 -w0 /home/sprite/oldfile/keep/$1/disk.img.gz" | base64 -d > $here/web/disks/$2.img.gz
ls -la $to; ls -la $here/web/disks
