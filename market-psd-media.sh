#!/bin/bash
# Puget Sound Derby on ZachsApps.org: adds its 6 screenshots and gameplay preview video,
# and puts it on the 30-minute auto-sync so the newest build from GitHub replaces the one on the site.
# Keeps Zach's own blurb. Changes no other game. No rebuild, the site stays up.
# Uses the saved read-only key, so there is nothing to paste.
# Backs up the page settings and the auto-sync list first; the dashboard's Restore can also undo the media.
set -uo pipefail
MD=/home/marketdeploy/Zachs_App_Market_HTTPS_Ready; ST="$MD/market-plus/state"
REPO=PNW326/zachs-market; COMMIT=1834a8a85ac8550674de4c7f4e0392d1a02a2271
GID=puget-sound-derby; GAME=PugetSoundDerby.apk
LINE="PNW326/aero-controls-knockout|PugetSoundDerby.apk|PugetSoundDerby.apk"
CONF=/etc/zachsapps/autosync.conf; BIN=/usr/local/bin/zachsapps-autosync; LOG=/var/log/zachsapps-autosync.log
say(){ printf '\n\033[1;36m== %s\033[0m\n' "$*"; }
die(){ printf '\n\033[1;31m%s\033[0m\n' "$*"; exit 1; }
[ "$(id -u)" = 0 ] || die "Run as root."
[ -d "$ST" ] || die "Can't find $ST. Nothing was changed."
C=$(docker ps --format '{{.Names}}' | grep -- '-market-1$' | head -1); [ -n "$C" ] || die "Can't find the market container. Nothing was changed."
docker exec "$C" python3 -c 'import sys;sys.path.insert(0,"/app");from common import load;sys.exit(0 if "PugetSoundDerby.apk" in load() else 1)' 2>/dev/null \
  || die "Puget Sound Derby isn't on the market yet. Nothing was changed. Tell Claude."
W=$(mktemp -d); TS=$(date +%Y%m%d%H%M%S); BK=/root/psd-media-backup-$TS; mkdir -p "$BK"

say "1. Getting the Puget Sound Derby media"
KEY=$(cat /etc/zachsapps/github-read.key 2>/dev/null) || die "No saved key found. Nothing was changed."
curl -fsSL -H "Authorization: Bearer $KEY" -o "$W/code.tgz" "https://api.github.com/repos/$REPO/tarball/$COMMIT" || die "Couldn't download. Check the key. Nothing was changed."
unset KEY
mkdir "$W/src" && tar -xzf "$W/code.tgz" -C "$W/src" --strip-components=1 || die "Download was damaged. Nothing was changed."
[ -s "$W/src/market-plus/game-media.py" ] && [ -s "$W/src/market-plus/media-drop/$GID/trailer.mp4" ] && [ -s "$W/src/market-plus/media-drop/$GID/shot-6.webp" ] || die "Wrong version downloaded. Nothing was changed."
echo "  OK (commit ${COMMIT:0:7})"

say "2. Backing up"
tar -czf "$BK/content.tgz" -C "$ST" arcade-deluxe/publish.json 2>/dev/null && echo "  page settings saved" || echo "  (no page settings file yet)"
[ -f "$CONF" ] && cp -p "$CONF" "$BK/autosync.conf" && echo "  auto-sync list saved"
echo "  backups in $BK"

say "3. Adding the screenshots and gameplay preview"
rm -rf "$ST/.game-media"; mkdir -p "$ST/.game-media"
cp "$W/src/market-plus/game-media.py" "$ST/.game-media/" && cp -r "$W/src/market-plus/media-drop/$GID" "$ST/.game-media/$GID" && chown -R --reference="$ST" "$ST/.game-media" || { rm -rf "$ST/.game-media"; die "Couldn't copy the files. Nothing was changed."; }
docker exec "$C" python3 /state/.game-media/game-media.py "/state/.game-media/$GID" ""; rc=$?
rm -rf "$ST/.game-media"
if [ $rc != 0 ]; then
  [ -s "$BK/content.tgz" ] && tar -xzf "$BK/content.tgz" -C "$ST"
  rm -rf "$W"; die "The media update stopped (code $rc), so the page settings were put back. Send Claude a screenshot of this screen."
fi

say "4. Putting Puget Sound Derby on the auto-sync"
if [ ! -x "$BIN" ] || [ ! -f "$CONF" ]; then
  echo "  The auto-sync isn't installed here, so the site keeps the build it has. Tell Claude."
elif grep -v '^\s*#' "$CONF" | cut -d'|' -f3 | grep -qx "$GAME"; then
  echo "  already on it"
else
  [ -n "$(tail -c1 "$CONF")" ] && echo >> "$CONF"
  printf '%s\n' "$LINE" >> "$CONF" && echo "  added" || echo "  Couldn't add it. Tell Claude."
fi
if [ -x "$BIN" ]; then
  echo "  checking GitHub for newer builds now (a minute or two)..."
  $BIN 2>&1 | tee -a "$LOG" | grep -i "PugetSoundDerby" | sed 's/^/  /'
fi
rm -rf "$W"

say "5. Checking the site"
for i in $(seq 1 10); do sleep 2
  R=$(curl -s 'https://zachsapps.org/api/arcade?play=1' | python3 -c 'import json,sys
g=[g for g in json.load(sys.stdin)["games"] if g["id"]=="puget-sound-derby"]
print("%d %s %s"%(len(g[0].get("shots",[])),"yes" if g[0].get("trailer") else "no",g[0].get("versionCode","?")) if g else "-1 no ?")' 2>/dev/null)
  set -- ${R:-0 no ?}; [ "$1" -ge 6 ] && [ "$2" = yes ] && break
done
echo "  screenshots: $1, preview video: $2, build on the site: $3"
if [ "$1" -ge 6 ] && [ "$2" = yes ]; then echo; echo "  PUGET SOUND DERBY MEDIA: OK"
else echo "  NOTE: the page doesn't show everything yet. Send Claude a screenshot of this screen."; fi
say "Done!"
