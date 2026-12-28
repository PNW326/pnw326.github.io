#!/bin/bash
# ZachsApps.org: new gameplay trailer for The Legend of Zippy (the new Zippy model, the prologue, combat).
# Changes only Zippy's trailer. Screenshots, blurb and every other game stay as they are. No rebuild, the site stays up. Uses the saved read-only key, so there is nothing to paste.
# Backs up the page settings first; the dashboard's Restore can also undo it.
set -uo pipefail
MD=/home/marketdeploy/Zachs_App_Market_HTTPS_Ready; ST="$MD/market-plus/state"
REPO=PNW326/zachs-market; COMMIT=67d3e3e6a962ebcbb997749d55e3f9a94f68179d
# game id | folder in the repo | sha256 of its trailer
LIST="legend-of-zippy|trailer-drop|5d401ba0bec08807354e6aa7d5e69ea97f47d82e52d07339bfb8551218cf3c3d"
say(){ printf '\n\033[1;36m== %s\033[0m\n' "$*"; }
die(){ printf '\n\033[1;31m%s\033[0m\n' "$*"; exit 1; }
[ "$(id -u)" = 0 ] || die "Run as root."
[ -d "$ST" ] || die "Can't find $ST. Nothing was changed."
C=$(docker ps --format '{{.Names}}' | grep -- '-market-1$' | head -1); [ -n "$C" ] || die "Can't find the market container. Nothing was changed."
W=$(mktemp -d); BK=/root/zippy-trailer-backup-$(date +%Y%m%d%H%M%S); mkdir -p "$BK"

say "1. Getting the trailer"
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

say "3. Putting the trailer on the page"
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
if [ "$live" = 1 ]; then echo; echo "  ZIPPY TRAILER: OK"
else echo "  NOTE: the new trailer is not showing yet. Send Claude a screenshot of this screen."; fi
say "Done!"
