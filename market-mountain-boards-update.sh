#!/bin/bash
# Adds the St. Helens, Olympics and tuna contest leaderboards for Puget Sound Derby to ZachsApps.org (and the Rainier and river ones, if they are not there yet).
# Applies one small change on top of whatever code the site has now. Safe to run twice.
# Uses the saved read-only key in /etc/zachsapps/github-read.key, so there is nothing to paste.
# Backs up first and puts everything back by itself if the site doesn't come back healthy.
# Run as root:  bash market-mountain-boards-update.sh
set -uo pipefail
MD=/home/marketdeploy/Zachs_App_Market_HTTPS_Ready; MP="$MD/market-plus"
REPO=PNW326/zachs-market; RIVER=0bfec2808f6084bd043ea8f39cb63c67c1b5a2a0; RAIN=75e19d73e785540f1d50c6c3480c6257cd6a65e6; COMMIT=c775f5f469620b69dc748dec6f7143464dff4a58
FILES="market-plus/scores.py market-plus/pages.py market-plus/deluxe.py"
OLDF=""; for f in $FILES; do [ -e "$MD/$f" ] && OLDF="$OLDF $f"; done
say(){ printf '\n\033[1;36m== %s\033[0m\n' "$*"; }
die(){ printf '\n\033[1;31m%s\033[0m\n' "$*"; exit 1; }
[ "$(id -u)" = 0 ] || die "Run as root."
[ -d "$MP" ] || die "Can't find $MP"
TS=$(date +%Y%m%d%H%M%S); BK=/root/market-mountain-backup-$TS; mkdir -p "$BK"; W=$(mktemp -d)

board(){ curl -s "https://zachsapps.org/api/scores/$1" | python3 -c 'import json,sys;print(json.load(sys.stdin).get("game",""))' 2>/dev/null; }
if [ -n "$(board psdtuna)" ] && [ -n "$(board psdrain)" ] && [ -n "$(board psdnisq)" ]; then say "Done! The mountain and tuna leaderboards are already on the site."; exit 0; fi

grep -q psdweek "$MP/scores.py" || die "The site does not have the weekly leaderboard yet. Nothing was changed. Send Claude a screenshot."
say "1. Getting the update from $REPO"
if grep -q psdtuna "$MP/scores.py"; then echo "  the code is already here, it just needs the rebuild"; mkdir "$W/market-plus"; for f in $FILES; do cp "$MD/$f" "$W/$f" || die "Missing $f. Nothing was changed."; done
else
  KEY=$(cat /etc/zachsapps/github-read.key 2>/dev/null) || die "No saved key found. Nothing was changed."
  WANT="$COMMIT"; grep -q psdrain "$MP/scores.py" || WANT="$RAIN $WANT"; grep -q psdnisq "$MP/scores.py" || WANT="$RIVER $WANT"
  for c in $WANT; do curl -fsSL -H "Authorization: Bearer $KEY" -H "Accept: application/vnd.github.diff" -o "$W/$c.diff" "https://api.github.com/repos/$REPO/commits/$c" || die "Couldn't download the update. Nothing was changed."; done
  unset KEY
  mkdir "$W/market-plus"; for f in $FILES; do cp "$MD/$f" "$W/$f" || die "Missing $f. Nothing was changed."; done
  command -v patch >/dev/null || command -v git >/dev/null || die "This server has no patch tool. Nothing was changed."
  for c in $WANT; do
    if command -v patch >/dev/null; then ( cd "$W" && patch -p1 --no-backup-if-mismatch < "$c.diff" ); else ( cd "$W" && git apply "$c.diff" ); fi || die "The site's code is different than expected. Nothing was changed. Send Claude a screenshot."
  done
fi
python3 - "$W" <<'PY' || die "The updated code has an error. Nothing was changed."
import ast,sys
for n in ('scores','pages','deluxe'): ast.parse(open(sys.argv[1]+'/market-plus/'+n+'.py').read())
PY
grep -q psdtuna "$W/market-plus/scores.py" || die "Wrong update downloaded. Nothing was changed."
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
OLDIMG="${IMG%%:*}:before-mountain"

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
docker exec "$C" grep -q psdtuna /app/scores.py && echo "  running the new code" || { echo "  the rebuilt market doesn't have the new code"; rollback; }

say "5. Checking the site"
ok=0
for i in $(seq 1 20); do sleep 3
  home=$(curl -s -o /dev/null -w '%{http_code}' https://zachsapps.org/)
  admin=$(curl -s -o /dev/null -w '%{http_code}' https://zachsapps.org/admin)
  album=$(curl -s 'https://zachsapps.org/api/arcade?play=1' | python3 -c 'import json,sys;print(len(json.load(sys.stdin)["games"]))' 2>/dev/null)
  hof=$(curl -s -o /dev/null -w '%{http_code}' https://zachsapps.org/scores)
  derby=$(board derby); fish=$(board psdfish); sprint=$(board psdriver); vashon=$(board psdnisq); rain=$(board psdrain); hel=$(board psdhel); oly=$(board psdoly); tuna=$(board psdtuna)
  if [ "$home" = 200 ] && [ "$admin" = 200 ] && [ "${album:-0}" -ge 3 ] && [ "$hof" = 200 ] && [ -n "$derby" ] && [ -n "$fish" ] && [ -n "$sprint" ] && [ -n "$vashon" ] && [ -n "$rain" ] && [ -n "$hel" ] && [ -n "$oly" ] && [ -n "$tuna" ]; then ok=1; break; fi
done
[ $ok = 1 ] || { echo "  homepage: $home, admin: $admin, games: ${album:-none}, hall of fame: $hof, derby: ${derby:-none}, fish: ${fish:-none}, Puyallup run: ${sprint:-none}, Nisqually run: ${vashon:-none}, Around Rainier: ${rain:-none}, St. Helens: ${hel:-none}, Olympics: ${oly:-none}, tuna: ${tuna:-none}"; docker logs --tail 15 "$C" 2>&1; rollback; }
echo "  homepage OK, admin OK, $album games, Hall of Fame OK, river races OK, Around Rainier OK, 3 new leaderboards OK"
rm -rf "$W"
say "Done! The mountain and tuna leaderboards are live."
echo "Backup kept at $BK (old market image: $OLDIMG)."
