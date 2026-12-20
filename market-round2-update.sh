#!/bin/bash
# Installs round 2 of the ZachsApps.org improvements Zach picked (Dec 20): grouped categories, Aero Knockout and
# Zippy in Multiplayer, the arcade opens on the newest game, automatic What's new notes from each build, Golf with
# Mark and Hit or Miss boards in the Hall of Fame, likes, install help on the first download, a Google Play button
# (Dashboard > Google Play), and screenshots and trailers for Forklift Shift and Super Aero Bowl. Safe to run twice.
# Uses the saved read-only key in /etc/zachsapps/github-read.key, so there is nothing to paste.
# The code comes from the PRIVATE repo PNW326/zachs-market at one fixed commit.
# Backs up first and puts everything back by itself if the site doesn't come back healthy.
# Run as root:  bash market-round2-update.sh
set -uo pipefail
MD=/home/marketdeploy/Zachs_App_Market_HTTPS_Ready; MP="$MD/market-plus"
REPO=PNW326/zachs-market; COMMIT=d47ccfef81292ecfd52099f366512d4bf06fd9f5
FILES="market-plus/pages.py market-plus/server.py market-plus/scores.py market-plus/extras.py market-plus/content-update.py market-plus/notes-update.py market-plus/Dockerfile market-plus/web/arcade/index.html market-plus/web/arcade/main.css market-plus/web/arcade/arcade.js market-plus/web/arcade/admin.js market-plus/web/arcade/admin.html"
DIRS=""
OLDF=""; for f in $FILES; do [ -e "$MD/$f" ] && OLDF="$OLDF $f"; done
say(){ printf '\n\033[1;36m== %s\033[0m\n' "$*"; }
die(){ printf '\n\033[1;31m%s\033[0m\n' "$*"; exit 1; }
[ "$(id -u)" = 0 ] || die "Run as root."
[ -d "$MP" ] || die "Can't find $MP"
TS=$(date +%Y%m%d%H%M%S); BK=/root/market-round2-backup-$TS; mkdir -p "$BK"; W=$(mktemp -d)

say "1. Getting the update from $REPO"
KEY=$(cat /etc/zachsapps/github-read.key 2>/dev/null) || die "No saved key found. Nothing was changed."
curl -fsSL -H "Authorization: Bearer $KEY" -o "$W/code.tgz" "https://api.github.com/repos/$REPO/tarball/$COMMIT" || die "Couldn't download the update. Check the key. Nothing was changed."
unset KEY
mkdir "$W/src" && tar -xzf "$W/code.tgz" -C "$W/src" --strip-components=1 || die "Download was damaged. Nothing was changed."
for f in $FILES; do [ -s "$W/src/$f" ] || die "The update is missing $f. Nothing was changed."; done
grep -q "extras.like" "$W/src/market-plus/server.py" && [ -s "$W/src/market-plus/host/zachsapps-notes.py" ] && [ -d "$W/src/market-plus/media-drop" ] || die "Wrong version downloaded. Nothing was changed."
echo "  OK (commit ${COMMIT:0:7})"

say "2. Backing up the market code (to $BK)"
OLDD=""; for d in $DIRS; do [ -e "$MD/$d" ] && OLDD="$OLDD $d"; done
tar -czf "$BK/code.tgz" -C "$MD" $OLDF $OLDD || die "Backup failed. Nothing was changed."
ST="$MD/market-plus/state"; [ -d "$ST" ] || die "Can't find $ST. Nothing was changed."
tar -czf "$BK/content.tgz" -C "$ST" arcade-deluxe/publish.json arcade-deluxe/added-games.json 2>/dev/null || true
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
OLDIMG="${IMG%%:*}:before-round2"

rollback(){
  say "Something went wrong: putting everything back"
  for d in $DIRS; do rm -rf "$MD/$d"; done
  for f in $FILES; do case " $OLDF " in *" $f "*) ;; *) rm -f "$MD/$f";; esac; done
  tar -xzf "$BK/code.tgz" -C "$MD"
  [ -n "${CONTENT:-}" ] && [ -s "$BK/content.tgz" ] && tar -xzf "$BK/content.tgz" -C "$ST"
  if [ -n "${REBUILT:-}" ]; then
    docker tag "$OLDIMG" "$IMG"
    ( cd "$CWD" && $DC -p "$PROJ" $FARGS up -d --no-build "$SVC" ) >/dev/null 2>&1
  fi
  sleep 8
  die "Restored the backup. The site is as it was. Send Claude a screenshot of this screen."
}

say "3. Copying the new code"
for f in $FILES; do
  REF="$MD/$f"; [ -e "$REF" ] || REF="$MD/market-plus/server.py"; mkdir -p "$(dirname "$MD/$f")"
  cp "$W/src/$f" "$MD/$f.new" && chown --reference="$REF" "$MD/$f.new" && chmod --reference="$REF" "$MD/$f.new" && mv "$MD/$f.new" "$MD/$f" || rollback
  echo "  $f"
done
for d in $DIRS; do rm -rf "$MD/$d.new" && cp -r "$W/src/$d" "$MD/$d.new" && chown -R --reference="$MD/market-plus/server.py" "$MD/$d.new" && rm -rf "$MD/$d" && mv "$MD/$d.new" "$MD/$d" || rollback; echo "  $d/"; done

say "4. Rebuilding the market (a few minutes)"
docker tag "$IMG" "$OLDIMG" && echo "  old version kept as $OLDIMG"
REBUILT=1
( cd "$CWD" && $DC -p "$PROJ" $FARGS build "$SVC" ) > "$W/build.log" 2>&1 || { tail -15 "$W/build.log"; rollback; }
( cd "$CWD" && $DC -p "$PROJ" $FARGS up -d "$SVC" ) > "$W/up.log" 2>&1 || { tail -15 "$W/up.log"; rollback; }
C=$(docker ps --format '{{.Names}}' | grep -- '-market-1$' | head -1)
docker exec "$C" grep -q "def like" /app/extras.py && echo "  running the new code" || { echo "  the rebuilt market doesn't have the new code"; rollback; }
sleep 4

say "4b. Screenshots and trailers for Forklift Shift and Super Aero Bowl"
CONTENT=1
rm -rf "$ST/.content-drop" && cp -r "$W/src/market-plus/media-drop" "$ST/.content-drop" && chown -R --reference="$ST" "$ST/.content-drop" || rollback
docker exec "$C" python3 /app/content-update.py /state/.content-drop --media-only || { rm -rf "$ST/.content-drop"; rollback; }
rm -rf "$ST/.content-drop"

say "4c. Automatic What's new notes (every 30 minutes)"
install -m 700 "$W/src/market-plus/host/zachsapps-notes.py" /usr/local/bin/zachsapps-notes || rollback
( crontab -l 2>/dev/null | grep -v zachsapps-notes; echo "15,45 * * * * /usr/local/bin/zachsapps-notes >> /var/log/zachsapps-notes.log 2>&1" ) | crontab -
/usr/local/bin/zachsapps-notes 2>&1 | tail -3 | sed 's/^/  /' || true

say "5. Checking the site"
ok=0
for i in $(seq 1 20); do sleep 3
  home=$(curl -s -o /dev/null -w '%{http_code}' https://zachsapps.org/)
  admin=$(curl -s -o /dev/null -w '%{http_code}' https://zachsapps.org/admin)
  album=$(curl -s 'https://zachsapps.org/api/arcade?play=1' | python3 -c 'import json,sys;print(len(json.load(sys.stdin)["games"]))' 2>/dev/null)
  board=$(curl -s https://zachsapps.org/api/scores/derby | python3 -c 'import json,sys;print(json.load(sys.stdin)["game"])' 2>/dev/null)
  ko=$(curl -s https://zachsapps.org/api/scores/ko | python3 -c 'import json,sys;print(json.load(sys.stdin)["game"])' 2>/dev/null)
  page=$(curl -s -o /dev/null -w '%{http_code}' https://zachsapps.org/ranked)
  hof=$(curl -s -o /dev/null -w '%{http_code}' https://zachsapps.org/scores)
  gp=$(curl -s -o /dev/null -w '%{http_code}' https://zachsapps.org/games/super-aero-bowl)
  og=$(curl -s https://zachsapps.org/ | grep -c 'og:image')
  latest=$(curl -s https://zachsapps.org/api/latest | python3 -c 'import json,sys;print(len(json.load(sys.stdin)["apps"]))' 2>/dev/null)
  qr=$(curl -s -o /dev/null -w '%{http_code}' https://zachsapps.org/qr/super-aero-bowl.svg)
  shots=$(curl -s 'https://zachsapps.org/api/arcade?play=1' | python3 -c 'import json,sys;print(sum(len(g.get("shots",[])) for g in json.load(sys.stdin)["games"]))' 2>/dev/null)
  cats=$(curl -s 'https://zachsapps.org/api/arcade?play=1' | python3 -c 'import json,sys;print(len({g.get("category") for g in json.load(sys.stdin)["games"]} - {None}))' 2>/dev/null)
  golf=$(curl -s https://zachsapps.org/api/scores/golf | python3 -c 'import json,sys;print(json.load(sys.stdin)["game"])' 2>/dev/null)
  if [ "$home" = 200 ] && [ "$admin" = 200 ] && [ "${album:-0}" -ge 3 ] && [ "$board" = "Home Run Derby" ] && [ "$ko" = "Aero Knockout" ] && [ "$page" = 200 ] && [ "$hof" = 200 ] && [ "$gp" = 200 ] && [ "${og:-0}" -ge 1 ] && [ "${latest:-0}" -ge 3 ] && [ "$qr" = 200 ] && [ "${shots:-0}" -ge 1 ] && [ "${cats:-0}" -ge 2 ] && [ "$golf" = "Golf with Mark" ]; then ok=1; break; fi
done
[ $ok = 1 ] || { echo "  homepage: $home, admin: $admin, games in album: ${album:-none}, derby board: ${board:-none}, ranked: ${ko:-none}, ranked page: ${page:-none}, hall of fame: ${hof:-none}, game page: ${gp:-none}, preview tags: ${og:-0}, update check: ${latest:-none}, QR: ${qr:-none}, screenshots: ${shots:-0}, categories: ${cats:-none}, golf board: ${golf:-none}"; docker logs --tail 15 "$C" 2>&1; rollback; }
echo "  homepage OK, admin OK, album shows $album games in $cats categories, $shots screenshots, Golf board OK"
rm -rf "$W"
say "Done! Open zachsapps.org on your phone: new categories, likes, Multiplayer and Hall of Fame boards."
echo "Google Play links: Dashboard > Games > Google Play  ·  What's new notes appear by themselves within 30 minutes."
echo "Backup kept at $BK (old market image: $OLDIMG)."
