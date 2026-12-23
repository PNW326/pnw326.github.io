#!/bin/bash
# Play Online: swipe up for full screen on every game (only arcade-controls.js and .css change).
# Safe to run twice. Uses the saved read-only key in /etc/zachsapps/github-read.key, so there is nothing to paste.
# The code comes from the PRIVATE repo PNW326/zachs-market at one fixed commit.
# Backs up first and puts everything back by itself if the site doesn't come back healthy.
set -uo pipefail
MD=/home/marketdeploy/Zachs_App_Market_HTTPS_Ready; MP="$MD/market-plus"
REPO=PNW326/zachs-market; COMMIT=083ff5c677c847c55e61c8b97fcb0dd84c3a0b51
FILES="market-plus/web/arcade/arcade-controls.js market-plus/web/arcade/arcade-controls.css"
say(){ printf '\n\033[1;36m== %s\033[0m\n' "$*"; }
die(){ printf '\n\033[1;31m%s\033[0m\n' "$*"; exit 1; }
[ "$(id -u)" = 0 ] || die "Run as root."
[ -d "$MP" ] || die "Can't find $MP"
for f in $FILES; do [ -e "$MD/$f" ] || die "Can't find $f on the server. Nothing was changed. Tell Claude."; done
swipecheck(){
  n=$(curl -s -m 30 'https://zachsapps.org/play/super-aero-bowl/arcade-controls.js' | grep -c 'za-swipe')
  c=$(curl -s -m 30 'https://zachsapps.org/play/super-aero-bowl/arcade-controls.css' | grep -c 'za-swipe')
  if [ "${n:-0}" -ge 1 ] && [ "${c:-0}" -ge 1 ]; then echo "  SWIPE UP FULL SCREEN: OK"; return 0; fi
  echo "  NOTE: the site isn't sending the new swipe code yet. Send Claude a screenshot."; return 1
}
C0=$(docker ps --format '{{.Names}}' | grep -- '-market-1$' | head -1)
if [ -n "$C0" ] && docker exec "$C0" grep -q "za-swipe" /app/web/arcade/arcade-controls.js 2>/dev/null; then
  say "This update is already on the server, so nothing was changed. Checking:"
  swipecheck; exit 0
fi
TS=$(date +%Y%m%d%H%M%S); BK=/root/market-swipe-backup-$TS; mkdir -p "$BK"; W=$(mktemp -d)

say "1. Getting the update from $REPO"
KEY=$(cat /etc/zachsapps/github-read.key 2>/dev/null) || die "No saved key found. Nothing was changed."
curl -fsSL -H "Authorization: Bearer $KEY" -o "$W/code.tgz" "https://api.github.com/repos/$REPO/tarball/$COMMIT" || die "Couldn't download the update. Check the key. Nothing was changed."
unset KEY
mkdir "$W/src" && tar -xzf "$W/code.tgz" -C "$W/src" --strip-components=1 || die "Download was damaged. Nothing was changed."
for f in $FILES; do [ -s "$W/src/$f" ] || die "The update is missing $f. Nothing was changed."; done
grep -q "za-swipe" "$W/src/market-plus/web/arcade/arcade-controls.js" || die "Wrong version downloaded. Nothing was changed."
echo "  OK (commit ${COMMIT:0:7})"

say "2. Backing up the old files (to $BK)"
tar -czf "$BK/code.tgz" -C "$MD" $FILES || die "Backup failed. Nothing was changed."
echo "  saved"

C=$(docker ps --format '{{.Names}}' | grep -- '-market-1$' | head -1); [ -n "$C" ] || die "Can't find the market container. Nothing was changed."
IMG=$(docker inspect "$C" --format '{{.Config.Image}}')
PROJ=$(docker inspect "$C" --format '{{index .Config.Labels "com.docker.compose.project"}}')
SVC=$(docker inspect "$C" --format '{{index .Config.Labels "com.docker.compose.service"}}')
CWD=$(docker inspect "$C" --format '{{index .Config.Labels "com.docker.compose.project.working_dir"}}')
CFS=$(docker inspect "$C" --format '{{index .Config.Labels "com.docker.compose.project.config_files"}}')
[ -n "$PROJ" ] && [ -n "$SVC" ] && [ -n "$CFS" ] || die "Couldn't find how the market was started. Nothing was changed."
DC="docker compose"; $DC version >/dev/null 2>&1 || DC="docker-compose"
FARGS=""; IFS=',' read -ra CF <<< "$CFS"; for f in "${CF[@]}"; do FARGS="$FARGS -f $f"; done
OLDIMG="${IMG%%:*}:before-swipe-fullscreen"

rollback(){
  say "Something went wrong: putting everything back"
  tar -xzf "$BK/code.tgz" -C "$MD"
  if [ -n "${REBUILT:-}" ]; then
    docker tag "$OLDIMG" "$IMG"
    ( cd "$CWD" && $DC -p "$PROJ" $FARGS up -d --no-build "$SVC" ) >/dev/null 2>&1
  fi
  sleep 8
  die "Restored the backup. The site is as it was. Send Claude a screenshot of this screen."
}

say "3. Copying the new files"
for f in $FILES; do
  cp "$W/src/$f" "$MD/$f.new" && chown --reference="$MD/$f" "$MD/$f.new" && chmod --reference="$MD/$f" "$MD/$f.new" && mv "$MD/$f.new" "$MD/$f" || rollback
  echo "  $f"
done

say "4. Rebuilding the market (a few minutes)"
docker tag "$IMG" "$OLDIMG" && echo "  old version kept as $OLDIMG"
REBUILT=1
( cd "$CWD" && $DC -p "$PROJ" $FARGS build "$SVC" ) > "$W/build.log" 2>&1 || { tail -15 "$W/build.log"; rollback; }
( cd "$CWD" && $DC -p "$PROJ" $FARGS up -d "$SVC" ) > "$W/up.log" 2>&1 || { tail -15 "$W/up.log"; rollback; }
C=$(docker ps --format '{{.Names}}' | grep -- '-market-1$' | head -1)
docker exec "$C" grep -q "za-swipe" /app/web/arcade/arcade-controls.js && echo "  running the new code" || { echo "  the rebuilt market doesn't have the new code"; rollback; }
sleep 4

say "5. Checking the site"
ok=0
for i in $(seq 1 20); do sleep 3
  home=$(curl -s -o /dev/null -w '%{http_code}' https://zachsapps.org/)
  admin=$(curl -s -o /dev/null -w '%{http_code}' https://zachsapps.org/admin)
  album=$(curl -s 'https://zachsapps.org/api/arcade?play=1' | python3 -c 'import json,sys;print(len(json.load(sys.stdin)["games"]))' 2>/dev/null)
  play=$(curl -s -m 60 -o /dev/null -w '%{http_code}' 'https://zachsapps.org/play/super-aero-bowl/?guest=1')
  if [ "$home" = 200 ] && [ "$admin" = 200 ] && [ "${album:-0}" -ge 3 ] && [ "$play" = 200 ] && swipecheck >/dev/null; then ok=1; break; fi
done
[ $ok = 1 ] || { echo "  homepage: $home, admin: $admin, games in album: ${album:-none}, Play Online page: ${play:-none}"; docker logs --tail 15 "$C" 2>&1; rollback; }
echo "  homepage OK, admin OK, album shows $album games, Play Online page OK"
swipecheck
echo "Backup kept at $BK (old market image: $OLDIMG)."
rm -rf "$W"
echo
echo "Done. Open any game's Play Online page on your phone and swipe up."
