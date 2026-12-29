#!/bin/sh
# deploy.sh   puts everything on the Sprite: the page, the bench, the agent. Files left by visitors and finished nights stay there untouched.
#   ORG=... SPRITE=... URL=... server/deploy.sh [service]          or once and for all in a file called .sprite
set -eu
export PATH="/opt/homebrew/bin:$PATH"
cd "$(dirname "$0")/.."
[ -f .sprite ] && . ./.sprite
: "${ORG:?whose Sprite is it?}" "${SPRITE:?which Sprite?}" "${URL:?where will the page be?}"
PLACE=/home/sprite/oldfile
COPYFILE_DISABLE=1 tar --no-xattrs --exclude .DS_Store -cz agent pc web server files tools |
    fly sprites exec -o "$ORG" --stdin --no-port-forward -s "$SPRITE" -- sh -c "mkdir -p $PLACE/new && cd $PLACE && tar -xz --no-same-owner -C new 2>/dev/null; [ -f new/tools/unlock.mjs ] && for d in new/*; do rm -rf \${d#new/}; mv \$d .; done; rmdir new; ls | tr '\n' ' '"
if [ "${1:-}" = service ]; then      # once: the service and the public door
    fly sprites services register -o "$ORG" "$SPRITE" http --port 8080 --cwd "$PLACE" -e PORT=8080 -e HOME_URL="$URL" --description "This file cannot be opened" -- node server/home.mjs
    fly sprites config update -o "$ORG" "$SPRITE" --url-auth public
fi
fly sprites services restart -o "$ORG" "$SPRITE" http
echo "$URL"
