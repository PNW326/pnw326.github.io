#!/bin/bash
# Adds a "Golf boards" tab to the ZachsApps.org dashboard: see who posted to the Golf with Mark boards,
# review reported players, remove entries and block a phone. Also lets the boards keep hole records.
# Applies one small change on top of whatever code the site has now. Safe to run twice.
# Uses the saved read-only key in /etc/zachsapps/github-read.key, so there is nothing to paste.
# Backs up first and puts everything back by itself if the site doesn't come back healthy.
# Run as root:  bash market-golf-admin-update.sh
set -uo pipefail
MD=/home/marketdeploy/Zachs_App_Market_HTTPS_Ready; MP="$MD/market-plus"
REPO=PNW326/zachs-market; COMMIT=503298b46d5d5e18587f281b264b181bd25bd210
FILES="market-plus/golfdb.py market-plus/server.py market-plus/web/arcade/admin.html market-plus/web/arcade/admin.js market-plus/web/arcade/admin.css"
OLDF=""; for f in $FILES; do [ -e "$MD/$f" ] && OLDF="$OLDF $f"; done
say(){ printf '\n\033[1;36m== %s\033[0m\n' "$*"; }
die(){ printf '\n\033[1;31m%s\033[0m\n' "$*"; exit 1; }
[ "$(id -u)" = 0 ] || die "Run as root."
[ -d "$MP" ] || die "Can't find $MP"
TS=$(date +%Y%m%d%H%M%S); BK=/root/market-golf-admin-backup-$TS; mkdir -p "$BK"; W=$(mktemp -d)

[ -s "$MP/golfdb.py" ] || die "The Golf with Mark online boards aren't on this server yet. Nothing was changed. Tell Claude."
live(){ [ "$(curl -s -o /dev/null -w '%{http_code}' https://zachsapps.org/api/admin/golf)" = 401 ] && curl -s https://zachsapps.org/arcade/admin.js | grep -q golfList; }
if live; then say "Done! The Golf boards tab is already on the dashboard."; exit 0; fi

say "1. Getting the update from $REPO"
if grep -q "def admin_post" "$MP/golfdb.py" && grep -q golfList "$MP/web/arcade/admin.js"; then echo "  the code is already here, it just needs the rebuild"; mkdir -p "$W/market-plus/web/arcade"; for f in $FILES; do cp "$MD/$f" "$W/$f" || die "Missing $f. Nothing was changed."; done
else
  KEY=$(cat /etc/zachsapps/github-read.key 2>/dev/null) || die "No saved key found. Nothing was changed."
  curl -fsSL -H "Authorization: Bearer $KEY" -H "Accept: application/vnd.github.diff" -o "$W/u.diff" "https://api.github.com/repos/$REPO/commits/$COMMIT" || die "Couldn't download the update. Nothing was changed."
  unset KEY
  mkdir -p "$W/market-plus/web/arcade"; for f in $FILES; do cp "$MD/$f" "$W/$f" || die "Missing $f. Nothing was changed."; done
  command -v patch >/dev/null || command -v git >/dev/null || die "This server has no patch tool. Nothing was changed."
  if command -v patch >/dev/null; then ( cd "$W" && patch -p1 --no-backup-if-mismatch < u.diff ); else ( cd "$W" && git apply u.diff ); fi || die "The site's code is different than expected. Nothing was changed. Send Claude a screenshot."
fi
python3 - "$W" <<'PY' || die "The updated code has an error. Nothing was changed."
import ast,sys
for n in ('golfdb','server'): ast.parse(open(sys.argv[1]+'/market-plus/'+n+'.py').read())
PY
grep -q "def admin_post" "$W/market-plus/golfdb.py" && grep -q "api/admin/golf" "$W/market-plus/server.py" && grep -q golfList "$W/market-plus/web/arcade/admin.js" && grep -q golfList "$W/market-plus/web/arcade/admin.html" || die "Wrong update downloaded. Nothing was changed."
echo "  OK"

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
OLDIMG="${IMG%%:*}:before-golf-admin"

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
  cp "$W/$f" "$MD/$f.new" && chown --reference="$REF" "$MD/$f.new" && chmod --reference="$REF" "$MD/$f.new" && mv "$MD/$f.new" "$MD/$f" || rollback
  echo "  $f"
done

say "4. Rebuilding the market (a few minutes)"
docker tag "$IMG" "$OLDIMG" && echo "  old version kept as $OLDIMG"
REBUILT=1
( cd "$CWD" && $DC -p "$PROJ" $FARGS build "$SVC" ) > "$W/build.log" 2>&1 || { tail -15 "$W/build.log"; rollback; }
( cd "$CWD" && $DC -p "$PROJ" $FARGS up -d "$SVC" ) > "$W/up.log" 2>&1 || { tail -15 "$W/up.log"; rollback; }
C=$(docker ps --format '{{.Names}}' | grep -- '-market-1$' | head -1)
docker exec "$C" grep -q "def admin_post" /app/golfdb.py && echo "  running the new code" || { echo "  the rebuilt market doesn't have the new code"; rollback; }

say "5. Checking the site"
ok=0
for i in $(seq 1 20); do sleep 3
  home=$(curl -s -o /dev/null -w '%{http_code}' https://zachsapps.org/)
  admin=$(curl -s -o /dev/null -w '%{http_code}' https://zachsapps.org/admin)
  album=$(curl -s 'https://zachsapps.org/api/arcade?play=1' | python3 -c 'import json,sys;print(len(json.load(sys.stdin)["games"]))' 2>/dev/null)
  hof=$(curl -s -o /dev/null -w '%{http_code}' https://zachsapps.org/scores)
  net=$(curl -s https://zachsapps.org/api/golfdb | python3 -c 'import json,sys;print(len(json.load(sys.stdin)["c"]))' 2>/dev/null)
  golf=0; live && golf=1
  if [ "$home" = 200 ] && [ "$admin" = 200 ] && [ "${album:-0}" -ge 3 ] && [ "$hof" = 200 ] && [ "${net:-0}" = 7 ] && [ "$golf" = 1 ]; then ok=1; break; fi
done
[ $ok = 1 ] || { echo "  homepage: $home, admin: $admin, games: ${album:-none}, hall of fame: $hof, golf boards: ${net:-none}, golf tab: $golf"; docker logs --tail 15 "$C" 2>&1; rollback; }
echo "  homepage OK, admin OK, $album games, Hall of Fame OK, golf boards OK, Golf boards tab OK"
rm -rf "$W"
say "Done! Open zachsapps.org/admin, sign in and tap Golf boards."
echo "Backup kept at $BK (old market image: $OLDIMG)."
