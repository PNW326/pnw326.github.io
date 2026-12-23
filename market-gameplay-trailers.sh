#!/bin/bash
# ZachsApps.org: new trailers with real recorded gameplay for Hit or Miss, The Legend of Zippy and Forklift Shift,
# plus the new Puget Sound Derby trailer. Changes only these four trailers. Screenshots, blurbs and every other game
# stay as they are. No rebuild, the site stays up. Uses the saved read-only key, so there is nothing to paste.
# Backs up the page settings first; the dashboard's Restore can also undo it.
set -uo pipefail
MD=/home/marketdeploy/Zachs_App_Market_HTTPS_Ready; ST="$MD/market-plus/state"
REPO=PNW326/zachs-market; COMMIT=65364f054d916075f3960aa56f34c27baf1a9adb
# game id | folder in the repo | sha256 of its trailer
LIST="hit-or-miss|trailer-drop|691486b729c0516d4c8464da5875a82e6b9c823f0669264a6fdada4a14c01fda
legend-of-zippy|trailer-drop|f40c306fcee625826b2ec309bb60b65a3a609135ceabd7f4a25b1117b4003a20
forklift-shift|media-drop|ce54ef87bf50008616439294c9aa1731273627f3e701e470a28a26d08f71e5b1
puget-sound-derby|media-drop|d7e9c046b72af68d4a11470e5d0e5b47ef345f67dd4d4f4fba3b99aeb2b91764"
say(){ printf '\n\033[1;36m== %s\033[0m\n' "$*"; }
die(){ printf '\n\033[1;31m%s\033[0m\n' "$*"; exit 1; }
[ "$(id -u)" = 0 ] || die "Run as root."
[ -d "$ST" ] || die "Can't find $ST. Nothing was changed."
C=$(docker ps --format '{{.Names}}' | grep -- '-market-1$' | head -1); [ -n "$C" ] || die "Can't find the market container. Nothing was changed."
W=$(mktemp -d); BK=/root/gameplay-trailers-backup-$(date +%Y%m%d%H%M%S); mkdir -p "$BK"

say "1. Getting the trailers"
KEY=$(cat /etc/zachsapps/github-read.key 2>/dev/null) || die "No saved key found. Nothing was changed."
curl -fsSL -H "Authorization: Bearer $KEY" -o "$W/code.tgz" "https://api.github.com/repos/$REPO/tarball/$COMMIT" || die "Couldn't download. Check the key. Nothing was changed."
unset KEY
mkdir "$W/src" && tar -xzf "$W/code.tgz" -C "$W/src" --strip-components=1 || die "Download was damaged. Nothing was changed."
[ -s "$W/src/market-plus/game-media.py" ] || die "Wrong version downloaded. Nothing was changed."
while IFS='|' read -r g d s; do
  T="$W/src/market-plus/$d/$g/trailer.mp4"
  [ -s "$T" ] && [ "$(sha256sum "$T" | cut -d' ' -f1)" = "$s" ] || die "The $g trailer doesn't match. Nothing was changed."
done <<< "$LIST"
echo "  OK (commit ${COMMIT:0:7})"

say "2. Backing up the page settings"
tar -czf "$BK/content.tgz" -C "$ST" arcade-deluxe/publish.json 2>/dev/null && echo "  saved to $BK" || echo "  (no page settings file yet)"

say "3. Putting the trailers on the pages"
rm -rf "$ST/.game-media"; mkdir -p "$ST/.game-media"
cp "$W/src/market-plus/game-media.py" "$ST/.game-media/" || { rm -rf "$ST/.game-media" "$W"; die "Couldn't copy the files. Nothing was changed."; }
ok=0; bad=""
while IFS='|' read -r g d s; do
  mkdir -p "$ST/.game-media/$g" && cp "$W/src/market-plus/$d/$g/trailer.mp4" "$ST/.game-media/$g/trailer.mp4" && chown -R --reference="$ST" "$ST/.game-media"
  if docker exec "$C" python3 /state/.game-media/game-media.py "/state/.game-media/$g" "" </dev/null; then ok=$((ok+1)); else bad="$bad $g"; fi
done <<< "$LIST"
rm -rf "$ST/.game-media" "$W"

say "4. Checking the site"
sleep 4
J=$(curl -s 'https://zachsapps.org/api/arcade?play=1'); live=0
while IFS='|' read -r g d s; do
  r=$(printf '%s' "$J" | python3 -c 'import json,sys
g=[g for g in json.load(sys.stdin)["games"] if g["id"]==sys.argv[1]]
print("yes" if g and sys.argv[2] in str(g[0].get("trailer")) else "no")' "$g" "$s" 2>/dev/null)
  echo "  $g: ${r:-no}"; [ "${r:-no}" = yes ] && live=$((live+1))
done <<< "$LIST"
[ -z "$bad" ] || echo "  not added:$bad"
if [ "$live" = 4 ]; then echo; echo "  GAMEPLAY TRAILERS: OK (4 of 4)"
else echo "  NOTE: only $live of 4 show the new trailer. Send Claude a screenshot of this screen."; fi
say "Done!"
