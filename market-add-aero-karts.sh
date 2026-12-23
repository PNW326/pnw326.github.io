#!/bin/bash
# Adds Aero Karts to the ZachsApps.org market as a new game, then puts it on the 30-minute auto-sync.
# It uses the market's own release code (the same steps as the dashboard's "Add a new game"),
# the saved read-only GitHub key (nothing to paste) and one short restart of the market.
# Backs up the game lists first and puts them back by itself if the site doesn't come back healthy.
# Changes no other game. Safe to run again.
set -uo pipefail
MD=/home/marketdeploy/Zachs_App_Market_HTTPS_Ready; ST="$MD/market-plus/state"
RAW=https://raw.githubusercontent.com/PNW326/pnw326.github.io/53f946930dc6f07d2e6fbc84727f08b8239ac1de
REPO=PNW326/aero-controls-knockout; ASSET=930456850
FILE=AeroKarts.apk; SIZE=34840582; SHA=e76f3186faf71e265c4744aaab628b573cc179000dd8a3d99102c0329a4d6a5e
LINE="PNW326/aero-controls-knockout|AeroKarts.apk|AeroKarts.apk"
CONF=/etc/zachsapps/autosync.conf; BIN=/usr/local/bin/zachsapps-autosync; LOG=/var/log/zachsapps-autosync.log
say(){ printf '\n\033[1;36m== %s\033[0m\n' "$*"; }
die(){ printf '\n\033[1;31m%s\033[0m\n' "$*"; exit 1; }
[ "$(id -u)" = 0 ] || die "Run as root."
[ -d "$ST" ] || die "Can't find $ST. Nothing was changed."
C=$(docker ps --format '{{.Names}}' | grep -- '-market-1$' | head -1); [ -n "$C" ] || die "Can't find the market container. Nothing was changed."
W=$(mktemp -d); TS=$(date +%Y%m%d%H%M%S); BK=/root/aero-karts-backup-$TS

if docker exec "$C" python3 -c 'import sys;sys.path.insert(0,"/app");from common import load;sys.exit(0 if "AeroKarts.apk" in load() else 1)' 2>/dev/null; then
  say "Aero Karts is already on the market"; ADDED=0
else
  say "1. Getting Aero Karts (35 MB)"
  KEY=$(cat /etc/zachsapps/github-read.key 2>/dev/null) || die "No saved GitHub key found. Nothing was changed."
  curl -fsSL -H "Authorization: Bearer $KEY" -H "Accept: application/octet-stream" -o "$W/$FILE" "https://api.github.com/repos/$REPO/releases/assets/$ASSET" || { unset KEY; die "Couldn't download the game. Nothing was changed."; }
  unset KEY
  [ "$(stat -c %s "$W/$FILE")" = "$SIZE" ] && [ "$(sha256sum "$W/$FILE" | cut -d' ' -f1)" = "$SHA" ] || die "The download didn't match. Nothing was changed."
  curl -fsSL -o "$W/cover.jpg" "$RAW/market/aero-karts-cover.jpg" && curl -fsSL -o "$W/add.py" "$RAW/market/add-aero-karts.py" || die "Couldn't download the cover. Nothing was changed."
  [ -s "$W/cover.jpg" ] && grep -q "AeroKarts.apk" "$W/add.py" || die "Wrong files downloaded. Nothing was changed."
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
    docker restart "$C" >/dev/null; sleep 8; rm -rf "$W" "$ST/.add-karts"
    die "The site is as it was. Send Claude a screenshot of this screen."
  }

  say "3. Adding Aero Karts to the market"
  rm -rf "$ST/.add-karts"; mkdir -p "$ST/.add-karts"
  cp "$W/$FILE" "$W/cover.jpg" "$W/add.py" "$ST/.add-karts/" && chown -R --reference="$ST" "$ST/.add-karts" || { rm -rf "$ST/.add-karts" "$W"; die "Couldn't copy the files. Nothing was changed."; }
  OUT=$(docker exec "$C" python3 /state/.add-karts/add.py 2>&1); rc=$?
  rm -rf "$ST/.add-karts"; printf '%s\n' "$OUT" | sed 's/^/  /'
  [ $rc = 0 ] || putback

  say "4. Restarting the market so the new game shows (a few seconds)"
  docker restart "$C" >/dev/null || putback
  ok=0
  for i in $(seq 1 25); do sleep 3
    code=$(curl -s -o /dev/null -w '%{http_code}' https://zachsapps.org/)
    rel=$(curl -s https://zachsapps.org/api/releases || true)
    if [ "$code" = 200 ] && printf '%s' "$rel" | grep -q "$FILE"; then ok=1; break; fi
  done
  [ $ok = 1 ] || { echo "  homepage: ${code:-none}; Aero Karts in the list: $(printf '%s' "${rel:-}" | grep -c "$FILE")"; putback; }
  echo "  the site is up and lists Aero Karts"; ADDED=1
fi

say "5. Putting Aero Karts on the auto-sync"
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
  $BIN 2>&1 | tee -a "$LOG" | grep -i "AeroKarts" | sed 's/^/  /'
fi
rm -rf "$W"

say "6. Checking the download"
dl=$(curl -s -o /dev/null -r 0-99 -w '%{http_code}' "https://zachsapps.org/download/$FILE")
echo "  download check: $dl (200 or 206 is good)"
case "$dl" in 200|206) echo; echo "  AERO KARTS: OK";; *) echo "  NOTE: the download didn't answer as expected. Send Claude a screenshot of this screen.";; esac
say "Done! Open https://zachsapps.org"
