#!/bin/bash
# Puts Forklift Shift's new trailer, 4 screenshots and blurb on ZachsApps.org. Changes no other game.
# Uses the saved read-only key, so there is nothing to paste. No rebuild, the site stays up.
# Backs up the page settings first; the dashboard's Restore can also undo it.
set -uo pipefail
MD=/home/marketdeploy/Zachs_App_Market_HTTPS_Ready; ST="$MD/market-plus/state"
REPO=PNW326/zachs-market; COMMIT=b7376af7e224c8c37bd8cc358cc9184b9d659fcc
GID=forklift-shift
BLURB="Drive a forklift through 24 career shifts at three sites: the main warehouse, a cold store and a lumber yard. Your crew talks back, asks favors and remembers how you drive."
say(){ printf '\n\033[1;36m== %s\033[0m\n' "$*"; }
die(){ printf '\n\033[1;31m%s\033[0m\n' "$*"; exit 1; }
[ "$(id -u)" = 0 ] || die "Run as root."
[ -d "$ST" ] || die "Can't find $ST. Nothing was changed."
W=$(mktemp -d)
say "1. Getting the Forklift Shift media"
KEY=$(cat /etc/zachsapps/github-read.key 2>/dev/null) || die "No saved key found. Nothing was changed."
curl -fsSL -H "Authorization: Bearer $KEY" -o "$W/code.tgz" "https://api.github.com/repos/$REPO/tarball/$COMMIT" || die "Couldn't download. Check the key. Nothing was changed."
unset KEY
mkdir "$W/src" && tar -xzf "$W/code.tgz" -C "$W/src" --strip-components=1 || die "Download was damaged. Nothing was changed."
[ -s "$W/src/market-plus/game-media.py" ] && [ -s "$W/src/market-plus/media-drop/$GID/trailer.mp4" ] || die "Wrong version downloaded. Nothing was changed."
echo "  OK"
say "2. Backing up the page settings"
BK=/root/forklift-media-backup-$(date +%Y%m%d%H%M%S); mkdir -p "$BK"
tar -czf "$BK/content.tgz" -C "$ST" arcade-deluxe/publish.json 2>/dev/null && echo "  saved to $BK" || echo "  (no page settings file yet)"
C=$(docker ps --format '{{.Names}}' | grep -- '-market-1$' | head -1); [ -n "$C" ] || die "Can't find the market container. Nothing was changed."
say "3. Adding the trailer, screenshots and blurb"
rm -rf "$ST/.game-media"; mkdir -p "$ST/.game-media"
cp "$W/src/market-plus/game-media.py" "$ST/.game-media/" && cp -r "$W/src/market-plus/media-drop/$GID" "$ST/.game-media/$GID" && chown -R --reference="$ST" "$ST/.game-media" || die "Couldn't copy the files. Nothing was changed."
docker exec "$C" python3 /state/.game-media/game-media.py "/state/.game-media/$GID" "$BLURB"; rc=$?
rm -rf "$ST/.game-media" "$W"
[ $rc = 0 ] || die "The update stopped (code $rc). Send Claude a screenshot of this screen."
say "4. Checking the site"
for i in $(seq 1 10); do sleep 2
  n=$(curl -s 'https://zachsapps.org/api/arcade?play=1' | python3 -c 'import json,sys;g=[g for g in json.load(sys.stdin)["games"] if g["id"]=="forklift-shift"];print(len(g[0].get("shots",[])) if g else -1)' 2>/dev/null)
  [ "${n:-0}" -ge 4 ] && break
done
[ "${n:-0}" -ge 4 ] && echo "  Forklift Shift shows $n screenshots" || echo "  Couldn't confirm the screenshots yet (got ${n:-nothing}). Send Claude a screenshot."
say "Done!"
