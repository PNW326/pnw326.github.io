#!/bin/bash
# Puts the new trailers for 8 games on ZachsApps.org (Arena, Knockout, Home Run Derby, Golf, Hit or Miss,
# Jammin', Super Aero Bowl, Zippy). Changes only each game's trailer. No rebuild, the site stays up.
# Uses the saved read-only key. Backs up the page settings first; the dashboard's Restore can also undo it.
set -uo pipefail
MD=/home/marketdeploy/Zachs_App_Market_HTTPS_Ready; ST="$MD/market-plus/state"
REPO=PNW326/zachs-market; COMMIT=b2cbc7ec2c4c255c3c66952c7c25f5087d7f125c
GAMES="aero-arena-royale aero-knockout andrew-s-homerun-derby golf-with-mark hit-or-miss jammin-with-dan super-aero-bowl legend-of-zippy"
say(){ printf '\n\033[1;36m== %s\033[0m\n' "$*"; }
die(){ printf '\n\033[1;31m%s\033[0m\n' "$*"; exit 1; }
[ "$(id -u)" = 0 ] || die "Run as root."
[ -d "$ST" ] || die "Can't find $ST. Nothing was changed."
W=$(mktemp -d)
say "1. Getting the trailers"
KEY=$(cat /etc/zachsapps/github-read.key 2>/dev/null) || die "No saved key found. Nothing was changed."
curl -fsSL -H "Authorization: Bearer $KEY" -o "$W/code.tgz" "https://api.github.com/repos/$REPO/tarball/$COMMIT" || die "Couldn't download. Check the key. Nothing was changed."
unset KEY
mkdir "$W/src" && tar -xzf "$W/code.tgz" -C "$W/src" --strip-components=1 || die "Download was damaged. Nothing was changed."
[ -s "$W/src/market-plus/game-media.py" ] || die "Wrong version downloaded. Nothing was changed."
echo "  OK"
say "2. Backing up the page settings"
BK=/root/trailers-backup-$(date +%Y%m%d%H%M%S); mkdir -p "$BK"
tar -czf "$BK/content.tgz" -C "$ST" arcade-deluxe/publish.json 2>/dev/null && echo "  saved to $BK" || echo "  (no page settings file yet)"
C=$(docker ps --format '{{.Names}}' | grep -- '-market-1$' | head -1); [ -n "$C" ] || die "Can't find the market container. Nothing was changed."
say "3. Adding the trailers"
rm -rf "$ST/.game-media"; mkdir -p "$ST/.game-media"
cp "$W/src/market-plus/game-media.py" "$ST/.game-media/" || die "Couldn't copy the files. Nothing was changed."
ok=0; bad=""
for g in $GAMES; do
  cp -r "$W/src/market-plus/trailer-drop/$g" "$ST/.game-media/$g" && chown -R --reference="$ST" "$ST/.game-media"
  if docker exec "$C" python3 /state/.game-media/game-media.py "/state/.game-media/$g" ""; then ok=$((ok+1)); else bad="$bad $g"; fi
done
rm -rf "$ST/.game-media" "$W"
say "4. Checking the site"
home=$(curl -s -o /dev/null -w '%{http_code}' https://zachsapps.org/)
echo "  homepage: $home, trailers added: $ok of 8"
[ -z "$bad" ] || echo "  not added:$bad (send Claude a screenshot)"
say "Done!"
