#!/bin/bash
# Adds Aero Fighter X to the ZachsApps.org market as a new game, then puts it on the 30-minute auto-sync.
# It uses the market's own release code (the same steps as the dashboard's "Add a new game"),
# the saved read-only GitHub key (nothing to paste) and one short restart of the market.
# Backs up the game lists first and puts them back by itself if the site doesn't come back healthy.
# Changes no other game. Safe to run again.
set -uo pipefail
MD=/home/marketdeploy/Zachs_App_Market_HTTPS_Ready; ST="$MD/market-plus/state"
RAW=https://raw.githubusercontent.com/PNW326/pnw326.github.io/e5c335fd7c95bb29da1588fcd109d2f9774c947b
REPO=PNW326/aero-controls-knockout; ASSET=956897458
FILE=AeroFighterX.apk; SIZE=60809934; SHA=1196b10915cac0472b3be36a7af7e8702e13027d1386a66c27451fd55cc03d3d
LINE="PNW326/aero-controls-knockout|AeroFighterX.apk|AeroFighterX.apk"
CONF=/etc/zachsapps/autosync.conf; BIN=/usr/local/bin/zachsapps-autosync; LOG=/var/log/zachsapps-autosync.log
say(){ printf '\n\033[1;36m== %s\033[0m\n' "$*"; }
die(){ printf '\n\033[1;31m%s\033[0m\n' "$*"; exit 1; }
[ "$(id -u)" = 0 ] || die "Run as root."
[ -d "$ST" ] || die "Can't find $ST. Nothing was changed."
C=$(docker ps --format '{{.Names}}' | grep -- '-market-1$' | head -1); [ -n "$C" ] || die "Can't find the market container. Nothing was changed."
W=$(mktemp -d); TS=$(date +%Y%m%d%H%M%S); BK=/root/aero-fighter-x-backup-$TS

if docker exec "$C" python3 -c 'import sys;sys.path.insert(0,"/app");from common import load;sys.exit(0 if "AeroFighterX.apk" in load() else 1)' 2>/dev/null; then
  say "Aero Fighter X is already on the market"; ADDED=0
  if [ -x "$BIN" ]; then echo "  getting the newest build first (a minute or two)..."; $BIN 2>&1 | tee -a "$LOG" | grep -i "AeroFighterX" | sed 's/^/  /'; fi
else
  say "1. Getting Aero Fighter X (61 MB)"
  KEY=$(cat /etc/zachsapps/github-read.key 2>/dev/null) || die "No saved GitHub key found. Nothing was changed."
  curl -fsSL -H "Authorization: Bearer $KEY" -H "Accept: application/octet-stream" -o "$W/$FILE" "https://api.github.com/repos/$REPO/releases/assets/$ASSET" || { unset KEY; die "Couldn't download the game. Nothing was changed."; }
  unset KEY
  [ "$(stat -c %s "$W/$FILE")" = "$SIZE" ] && [ "$(sha256sum "$W/$FILE" | cut -d' ' -f1)" = "$SHA" ] || die "The download didn't match. Nothing was changed."
  curl -fsSL -o "$W/cover.jpg" "$RAW/market/aero-fighter-x-cover.jpg" && curl -fsSL -o "$W/add.py" "$RAW/market/add-aero-fighter-x.py" || die "Couldn't download the cover. Nothing was changed."
  [ -s "$W/cover.jpg" ] && grep -q "AeroFighterX.apk" "$W/add.py" || die "Wrong files downloaded. Nothing was changed."
  echo "  OK"

  say "2. Backing up the game lists (to $BK)"
  mkdir -p "$BK"
  cp -p "$ST/releases.json" "$BK/" || die "Backup failed. Nothing was changed."
  for f in added-games.json publish.json; do [ -f "$ST/arcade-deluxe/$f" ] && cp -p "$ST/arcade-deluxe/$f" "$BK/"; done
  [ -f "$CONF" ] && cp -p "$CONF" "$BK/autosync.conf"
  echo "  saved"
  putback(){
    say "Something went wrong: putting the game lists back"
    cp -p "$BK/releases.json" "$ST/releases.json"
    if [ -f "$BK/added-games.json" ]; then cp -p "$BK/added-games.json" "$ST/arcade-deluxe/added-games.json"; else rm -f "$ST/arcade-deluxe/added-games.json"; fi
    [ -f "$BK/publish.json" ] && cp -p "$BK/publish.json" "$ST/arcade-deluxe/publish.json"
    docker restart "$C" >/dev/null; sleep 8; rm -rf "$W" "$ST/.add-afx"
    die "The site is as it was. Send Claude a screenshot of this screen."
  }

  say "3. Adding Aero Fighter X to the market"
  rm -rf "$ST/.add-afx"; mkdir -p "$ST/.add-afx"
  cp "$W/$FILE" "$W/cover.jpg" "$W/add.py" "$ST/.add-afx/" && chown -R --reference="$ST" "$ST/.add-afx" || { rm -rf "$ST/.add-afx" "$W"; die "Couldn't copy the files. Nothing was changed."; }
  OUT=$(docker exec "$C" python3 /state/.add-afx/add.py 2>&1); rc=$?
  rm -rf "$ST/.add-afx"; printf '%s\n' "$OUT" | sed 's/^/  /'
  [ $rc = 0 ] || putback

  say "4. Restarting the market so the new game shows (a few seconds)"
  docker restart "$C" >/dev/null || putback
  ok=0
  for i in $(seq 1 25); do sleep 3
    code=$(curl -s -o /dev/null -w '%{http_code}' https://zachsapps.org/)
    rel=$(curl -s https://zachsapps.org/api/releases || true)
    if [ "$code" = 200 ] && printf '%s' "$rel" | grep -q "$FILE"; then ok=1; break; fi
  done
  [ $ok = 1 ] || { echo "  homepage: ${code:-none}; Aero Fighter X in the list: $(printf '%s' "${rel:-}" | grep -c "$FILE")"; putback; }
  echo "  the site is up and lists Aero Fighter X"; ADDED=1
fi

say "5. Putting the trailer and screenshots on its page"
MREPO=PNW326/zachs-market; MCOMMIT=932a65427072a272618e46b0f1de9d0492801b75; GID=aero-fighter-x
TSHA=6149b879e3778bfb64e4dd7c222db5b597ba84bfb8f86c3838d7e79923830204; MEDIA=no
KEY=$(cat /etc/zachsapps/github-read.key 2>/dev/null)
if curl -fsSL -H "Authorization: Bearer $KEY" -o "$W/code.tgz" "https://api.github.com/repos/$MREPO/tarball/$MCOMMIT" && mkdir -p "$W/src" && tar -xzf "$W/code.tgz" -C "$W/src" --strip-components=1 \
  && [ "$(sha256sum "$W/src/market-plus/media-drop/$GID/trailer.mp4" | cut -d' ' -f1)" = "$TSHA" ]; then
  mkdir -p "$BK"; cp -p "$ST/arcade-deluxe/publish.json" "$BK/publish-before-media.json" 2>/dev/null
  rm -rf "$ST/.game-media"; mkdir -p "$ST/.game-media"
  cp "$W/src/market-plus/game-media.py" "$ST/.game-media/" && cp -r "$W/src/market-plus/media-drop/$GID" "$ST/.game-media/$GID" && chown -R --reference="$ST" "$ST/.game-media" \
    && docker exec "$C" python3 /state/.game-media/game-media.py "/state/.game-media/$GID" "" && docker exec "$C" python3 "/state/.game-media/$GID/notes.py" && MEDIA=yes
  rm -rf "$ST/.game-media"
  if [ $MEDIA = no ] && [ -f "$BK/publish-before-media.json" ]; then cp -p "$BK/publish-before-media.json" "$ST/arcade-deluxe/publish.json"; echo "  The page settings were put back."; fi
else echo "  Couldn't get the trailer. The game itself is fine."; fi
unset KEY

say "6. Putting Aero Fighter X on the auto-sync"
if [ ! -x "$BIN" ] || [ ! -f "$CONF" ]; then
  echo "  The auto-sync isn't installed here, so the site keeps the build it has. Tell Claude."
elif grep -v '^\s*#' "$CONF" | cut -d'|' -f3 | grep -qx "$FILE"; then
  echo "  already on it"
else
  [ -n "$(tail -c1 "$CONF")" ] && echo >> "$CONF"
  printf '%s\n' "$LINE" >> "$CONF" && echo "  added" || echo "  Couldn't add it. Tell Claude."
fi
if [ -x "$BIN" ]; then
  echo "  checking GitHub for newer builds now (a minute or two)..."
  $BIN 2>&1 | tee -a "$LOG" | grep -i "AeroFighterX" | sed 's/^/  /'
fi
rm -rf "$W"

say "7. Checking the site"
dl=$(curl -s -o /dev/null -r 0-99 -w '%{http_code}' "https://zachsapps.org/download/$FILE")
echo "  download check: $dl (200 or 206 is good)"
R=no
for i in $(seq 1 10); do sleep 2
  R=$(curl -s 'https://zachsapps.org/api/arcade?play=1' | python3 -c 'import json,sys
g=[g for g in json.load(sys.stdin)["games"] if g["id"]=="aero-fighter-x"]
print("yes" if g and "'"$TSHA"'" in str(g[0].get("trailer")) else "no")' 2>/dev/null)
  [ "${R:-no}" = yes ] && break
done
echo "  trailer on the page: ${R:-no}"
case "$dl-${R:-no}" in 200-yes|206-yes) echo; echo "  AERO FIGHTER X: OK";; *) echo "  NOTE: something didn't answer as expected. Send Claude a screenshot of this screen.";; esac
say "Done! Open https://zachsapps.org/games/aero-fighter-x"
