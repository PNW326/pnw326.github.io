#!/bin/bash
# Installs a ZachsApps.org market update: link previews, a page for every game (zachsapps.org/games/...),
# a Hall of Fame (zachsapps.org/scores), sitemap, page visit counts and clearer labels. Safe to run twice.
# Uses the saved read-only key in /etc/zachsapps/github-read.key, so there is nothing to paste.
# The code comes from the PRIVATE repo PNW326/zachs-market at one fixed commit.
# Backs up first and puts everything back by itself if the site doesn't come back healthy.
# Run as root:  bash market-pages-update.sh
set -uo pipefail
MD=/home/marketdeploy/Zachs_App_Market_HTTPS_Ready; MP="$MD/market-plus"
REPO=PNW326/zachs-market; COMMIT=08971dd0ce174a986ac2d3034267a2a4af6d6233
FILES="market-plus/pages.py market-plus/scores.py market-plus/server.py market-plus/deluxe.py market-plus/Dockerfile market-plus/web/arcade/index.html market-plus/web/arcade/main.css market-plus/web/arcade/arcade.js market-plus/web/arcade/music.js market-plus/web/arcade/admin.js market-plus/web/arcade/admin.css market-plus/web/arcade/admin.html market-plus/web/arcade/game.css market-plus/web/arcade/share.jpg"
OLDF=""; for f in $FILES; do [ -e "$MD/$f" ] && OLDF="$OLDF $f"; done
say(){ printf '\n\033[1;36m== %s\033[0m\n' "$*"; }
die(){ printf '\n\033[1;31m%s\033[0m\n' "$*"; exit 1; }
[ "$(id -u)" = 0 ] || die "Run as root."
[ -d "$MP" ] || die "Can't find $MP"
TS=$(date +%Y%m%d%H%M%S); BK=/root/market-ranked-backup-$TS; mkdir -p "$BK"; W=$(mktemp -d)

say "1. Getting the update from $REPO"
KEY=$(cat /etc/zachsapps/github-read.key 2>/dev/null) || die "No saved key found. Nothing was changed."
curl -fsSL -H "Authorization: Bearer $KEY" -o "$W/code.tgz" "https://api.github.com/repos/$REPO/tarball/$COMMIT" || die "Couldn't download the update. Check the key. Nothing was changed."
unset KEY
mkdir "$W/src" && tar -xzf "$W/code.tgz" -C "$W/src" --strip-components=1 || die "Download was damaged. Nothing was changed."
for f in $FILES; do [ -s "$W/src/$f" ] || die "The update is missing $f. Nothing was changed."; done
grep -q "def game_page" "$W/src/market-plus/pages.py" && grep -q "pages.get" "$W/src/market-plus/server.py" || die "Wrong version downloaded. Nothing was changed."
echo "  OK (commit ${COMMIT:0:7})"

say "2. Backing up the market code (to $BK)"
tar -czf "$BK/code.tgz" -C "$MD" $OLDF || die "Backup failed. Nothing was changed."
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
OLDIMG="${IMG%%:*}:before-pages"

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

say "3. Copying the new code"
for f in $FILES; do
  REF="$MD/$f"; [ -e "$REF" ] || REF="$MD/market-plus/server.py"; mkdir -p "$(dirname "$MD/$f")"
  cp "$W/src/$f" "$MD/$f.new" && chown --reference="$REF" "$MD/$f.new" && chmod --reference="$REF" "$MD/$f.new" && mv "$MD/$f.new" "$MD/$f" || rollback
  echo "  $f"
done

say "4. Rebuilding the market (a few minutes)"
docker tag "$IMG" "$OLDIMG" && echo "  old version kept as $OLDIMG"
REBUILT=1
( cd "$CWD" && $DC -p "$PROJ" $FARGS build "$SVC" ) > "$W/build.log" 2>&1 || { tail -15 "$W/build.log"; rollback; }
( cd "$CWD" && $DC -p "$PROJ" $FARGS up -d "$SVC" ) > "$W/up.log" 2>&1 || { tail -15 "$W/up.log"; rollback; }
C=$(docker ps --format '{{.Names}}' | grep -- '-market-1$' | head -1)
docker exec "$C" grep -q game_page /app/pages.py && echo "  running the new code" || { echo "  the rebuilt market doesn't have the new code"; rollback; }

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
  if [ "$home" = 200 ] && [ "$admin" = 200 ] && [ "${album:-0}" -ge 3 ] && [ "$board" = "Home Run Derby" ] && [ "$ko" = "Aero Knockout" ] && [ "$page" = 200 ] && [ "$hof" = 200 ] && [ "$gp" = 200 ] && [ "${og:-0}" -ge 1 ]; then ok=1; break; fi
done
[ $ok = 1 ] || { echo "  homepage: $home, admin: $admin, games in album: ${album:-none}, derby board: ${board:-none}, ranked: ${ko:-none}, ranked page: ${page:-none}, hall of fame: ${hof:-none}, game page: ${gp:-none}, preview tags: ${og:-0}"; docker logs --tail 15 "$C" 2>&1; rollback; }
echo "  homepage OK (with link previews), admin OK, album shows $album games, game pages OK, Hall of Fame OK"
rm -rf "$W"
say "Done! Try zachsapps.org/games/super-aero-bowl and zachsapps.org/scores"
echo "All game pages: zachsapps.org/games  ·  Page visits: Dashboard > Activity"
echo "Backup kept at $BK (old market image: $OLDIMG)."
