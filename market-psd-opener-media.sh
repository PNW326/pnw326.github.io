#!/bin/bash
# Puget Sound Derby on ZachsApps.org: swaps in the new 42 s trailer with the cinematic opener and all-new gameplay, plus the American Lake and water skiing screenshots and blurb.
# Changes only this game's trailer, screenshots and blurb. Every other game stays as it is. No rebuild, the site stays up.
# Uses the saved read-only key, so there is nothing to paste. Backs up the page settings first; the dashboard's Restore can also undo it.
set -uo pipefail
MD=/home/marketdeploy/Zachs_App_Market_HTTPS_Ready; ST="$MD/market-plus/state"
REPO=PNW326/zachs-market; COMMIT=596110260a6ef79488ef4772eb539d696c0ae0c2
GID=puget-sound-derby; SHA=e95f486abd3e9e98ab5ececa13a1d18e3266083c092fc5aa64d45c81603fd9db
BLURB="Salmon on Puget Sound, bass and trout on American Lake. Fish, drive the boat, race the crew, water ski and go tubing, all around Tacoma."
say(){ printf '\n\033[1;36m== %s\033[0m\n' "$*"; }
die(){ printf '\n\033[1;31m%s\033[0m\n' "$*"; exit 1; }
[ "$(id -u)" = 0 ] || die "Run as root."
[ -d "$ST" ] || die "Can't find $ST. Nothing was changed."
C=$(docker ps --format '{{.Names}}' | grep -- '-market-1$' | head -1); [ -n "$C" ] || die "Can't find the market container. Nothing was changed."
W=$(mktemp -d); BK=/root/psd-opener-media-backup-$(date +%Y%m%d%H%M%S); mkdir -p "$BK"

say "1. Getting the new trailer and screenshots"
KEY=$(cat /etc/zachsapps/github-read.key 2>/dev/null) || die "No saved key found. Nothing was changed."
curl -fsSL -H "Authorization: Bearer $KEY" -o "$W/code.tgz" "https://api.github.com/repos/$REPO/tarball/$COMMIT" || die "Couldn't download. Check the key. Nothing was changed."
unset KEY
mkdir "$W/src" && tar -xzf "$W/code.tgz" -C "$W/src" --strip-components=1 || die "Download was damaged. Nothing was changed."
T="$W/src/market-plus/media-drop/$GID/trailer.mp4"
[ -s "$W/src/market-plus/game-media.py" ] && [ -s "$T" ] && [ -s "$W/src/market-plus/media-drop/$GID/shot-6.webp" ] || die "Wrong version downloaded. Nothing was changed."
[ "$(sha256sum "$T" | cut -d' ' -f1)" = "$SHA" ] || die "The trailer file doesn't match. Nothing was changed."
echo "  OK (commit ${COMMIT:0:7})"

say "2. Backing up the page settings"
tar -czf "$BK/content.tgz" -C "$ST" arcade-deluxe/publish.json 2>/dev/null && echo "  saved to $BK" || echo "  (no page settings file yet)"

say "3. Putting the trailer and screenshots on the page"
rm -rf "$ST/.game-media"; mkdir -p "$ST/.game-media"
cp "$W/src/market-plus/game-media.py" "$ST/.game-media/" && cp -r "$W/src/market-plus/media-drop/$GID" "$ST/.game-media/$GID" && chown -R --reference="$ST" "$ST/.game-media" || { rm -rf "$ST/.game-media" "$W"; die "Couldn't copy the files. Nothing was changed."; }
docker exec "$C" python3 /state/.game-media/game-media.py "/state/.game-media/$GID" "$BLURB"; rc=$?
rm -rf "$ST/.game-media" "$W"
if [ $rc != 0 ]; then
  [ -s "$BK/content.tgz" ] && tar -xzf "$BK/content.tgz" -C "$ST"
  die "The update stopped (code $rc), so the page settings were put back. Send Claude a screenshot of this screen."
fi

say "4. Checking the site"
R=no
for i in $(seq 1 10); do sleep 2
  R=$(curl -s 'https://zachsapps.org/api/arcade?play=1' | python3 -c 'import json,sys
g=[g for g in json.load(sys.stdin)["games"] if g["id"]=="puget-sound-derby"]
print("yes" if g and "'"$SHA"'" in str(g[0].get("trailer")) else "no")' 2>/dev/null)
  [ "${R:-no}" = yes ] && break
done
if [ "${R:-no}" = yes ]; then echo "  PUGET SOUND DERBY TRAILER AND SCREENSHOTS: OK"
else echo "  NOTE: the page doesn't show the new trailer yet. Send Claude a screenshot of this screen."; fi
say "Done!"
