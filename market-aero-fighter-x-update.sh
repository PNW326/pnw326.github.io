#!/bin/bash
# Aero Fighter X on ZachsApps.org: gets the newest build, then puts up the new trailer, screenshots and What's new.
# Changes no other game. Uses the saved read-only key, so there is nothing to paste. Backs up the page settings first. Safe to run again.
set -uo pipefail
MD=/home/marketdeploy/Zachs_App_Market_HTTPS_Ready; ST="$MD/market-plus/state"
REPO=PNW326/zachs-market; COMMIT=28eebded23c55f2296b690c13e802cf3640c4d84
GID=aero-fighter-x; SHA=995fd0fe22aee08e3626b7834bee06b48e78b4965c5f2f21c0dc3eeb063ce1f6
BIN=/usr/local/bin/zachsapps-autosync; LOG=/var/log/zachsapps-autosync.log
say(){ printf '\n\033[1;36m== %s\033[0m\n' "$*"; }
die(){ printf '\n\033[1;31m%s\033[0m\n' "$*"; exit 1; }
[ "$(id -u)" = 0 ] || die "Run as root."
[ -d "$ST" ] || die "Can't find $ST. Nothing was changed."
C=$(docker ps --format '{{.Names}}' | grep -- '-market-1$' | head -1); [ -n "$C" ] || die "Can't find the market container. Nothing was changed."
W=$(mktemp -d); BK=/root/aero-fighter-x-media-backup-$(date +%Y%m%d%H%M%S); mkdir -p "$BK"

say "1. Getting the newest Aero Fighter X build (a minute or two)"
if [ -x "$BIN" ]; then $BIN 2>&1 | tee -a "$LOG" | grep -i "AeroFighterX" | sed 's/^/  /'; else echo "  The auto-sync isn't installed here. Tell Claude."; fi

say "2. Getting the new trailer and screenshots"
KEY=$(cat /etc/zachsapps/github-read.key 2>/dev/null) || die "No saved key found. The page was not changed."
curl -fsSL -H "Authorization: Bearer $KEY" -o "$W/code.tgz" "https://api.github.com/repos/$REPO/tarball/$COMMIT" || die "Couldn't download. The page was not changed."
unset KEY
mkdir "$W/src" && tar -xzf "$W/code.tgz" -C "$W/src" --strip-components=1 || die "Download was damaged. The page was not changed."
D="$W/src/market-plus/media-drop/$GID"
[ -s "$W/src/market-plus/game-media.py" ] && [ -s "$D/trailer.mp4" ] || die "Wrong version downloaded. The page was not changed."
[ "$(sha256sum "$D/trailer.mp4" | cut -d' ' -f1)" = "$SHA" ] || die "The trailer file doesn't match. The page was not changed."
echo "  OK (commit ${COMMIT:0:7})"

say "3. Backing up the page settings"
cp -p "$ST/arcade-deluxe/publish.json" "$BK/publish.json" 2>/dev/null && echo "  saved to $BK" || echo "  (no page settings file yet)"

say "4. Putting them on the page"
rm -rf "$ST/.game-media"; mkdir -p "$ST/.game-media"
cp "$W/src/market-plus/game-media.py" "$ST/.game-media/" && cp -r "$D" "$ST/.game-media/$GID" && chown -R --reference="$ST" "$ST/.game-media" || { rm -rf "$ST/.game-media" "$W"; die "Couldn't copy the files. The page was not changed."; }
docker exec "$C" python3 /state/.game-media/game-media.py "/state/.game-media/$GID" "" && docker exec "$C" python3 "/state/.game-media/$GID/notes.py"; rc=$?
rm -rf "$ST/.game-media" "$W"
if [ $rc != 0 ]; then
  [ -s "$BK/publish.json" ] && cp -p "$BK/publish.json" "$ST/arcade-deluxe/publish.json"
  die "The update stopped (code $rc), so the page settings were put back. Send Claude a screenshot of this screen."
fi

say "5. Checking the site"
R=no
for i in $(seq 1 10); do sleep 2
  R=$(curl -s 'https://zachsapps.org/api/arcade?play=1' | python3 -c 'import json,sys
g=[g for g in json.load(sys.stdin)["games"] if g["id"]=="aero-fighter-x"]
print("yes" if g and "'"$SHA"'" in str(g[0].get("trailer")) else "no")' 2>/dev/null)
  [ "${R:-no}" = yes ] && break
done
if [ "${R:-no}" = yes ]; then echo "  AERO FIGHTER X TRAILER: OK"
else echo "  NOTE: the page doesn't show the new trailer yet. Send Claude a screenshot of this screen."; fi
say "Done! Open https://zachsapps.org/games/aero-fighter-x"
