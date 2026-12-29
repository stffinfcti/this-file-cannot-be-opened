#!/bin/sh
# stop.sh FILE   ends the night of one file, and only that one
cd "$(dirname "$0")/.." && id=$(basename "$1" | tr 'A-Z' 'a-z' | sed 's/[^a-z0-9][^a-z0-9]*/-/g') && [ -f "keep/$id/pid" ] && kill "$(cat "keep/$id/pid")" && echo "stopped $id"
