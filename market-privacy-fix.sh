#!/bin/bash
# Aero Karts privacy page: corrects one line (the ZachsApps.org version checks for newer builds; the Google Play version doesn't).
# Keeps your email. Backs up first and puts everything back by itself if the site doesn't come back healthy.
set -uo pipefail
MD=/home/marketdeploy/Zachs_App_Market_HTTPS_Ready; MP="$MD/market-plus"; ST="$MP/state"
FILES="market-plus/pages.py"; URL=https://zachsapps.org/privacy/aero-karts
say(){ printf '\n\033[1;36m== %s\033[0m\n' "$*"; }
die(){ printf '\n\033[1;31m%s\033[0m\n' "$*"; exit 1; }
[ "$(id -u)" = 0 ] || die "Run as root."
[ -s "$MP/pages.py" ] && [ -d "$ST" ] || die "Can't find the market files. Nothing was changed."

MAIL=$(cat "$ST/contact-email.txt" 2>/dev/null); [ -n "$MAIL" ] || die "The privacy page isn't set up yet. Nothing was changed."
if curl -s "$URL" | grep -q "The Google Play version works offline"; then say "Already done. Nothing to change."; exit 0; fi

TS=$(date +%Y%m%d%H%M%S); BK=/root/market-privacy-fix-backup-$TS; mkdir -p "$BK"; W=$(mktemp -d)
say "2. Backing up the market code (to $BK)"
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
OLDIMG="${IMG%%:*}:before-privacy2"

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

say "3. Correcting the page"
cat > "$W/patch.py" <<'PYEOF'
import sys
p=sys.argv[1]; s=open(p,encoding='utf-8').read(); a='<li>The Android app works offline and sends nothing over the internet.</li>'; b='<li>The Google Play version works offline and sends nothing over the internet.</li><li>The version from ZachsApps.org checks this site for newer builds when it starts. It sends no personal information.</li>'
if s.count(a)!=1: print('line not found'); sys.exit(2)
s=s.replace(a,b); compile(s,p,'exec'); open(p,'w',encoding='utf-8').write(s); print('  corrected')
PYEOF
cp "$MP/pages.py" "$W/pages.py" && python3 "$W/patch.py" "$W/pages.py" || die "The site's code isn't what I expected. Nothing was changed. Send Claude a screenshot of this screen."
cp "$W/pages.py" "$MP/pages.py.new" && chown --reference="$MP/pages.py" "$MP/pages.py.new" && chmod --reference="$MP/pages.py" "$MP/pages.py.new" && mv "$MP/pages.py.new" "$MP/pages.py" || rollback

say "4. Rebuilding the market (a few minutes)"
docker tag "$IMG" "$OLDIMG" && echo "  old version kept as $OLDIMG"
REBUILT=1
( cd "$CWD" && $DC -p "$PROJ" $FARGS build "$SVC" ) > "$W/build.log" 2>&1 || { tail -15 "$W/build.log"; rollback; }
( cd "$CWD" && $DC -p "$PROJ" $FARGS up -d "$SVC" ) > "$W/up.log" 2>&1 || { tail -15 "$W/up.log"; rollback; }
C=$(docker ps --format '{{.Names}}' | grep -- '-market-1$' | head -1)
docker exec "$C" grep -q "The Google Play version works offline" /app/pages.py && echo "  running the new code" || { echo "  the rebuilt market doesn't have the new code"; rollback; }

say "5. Checking the site"
ok=0
for i in $(seq 1 20); do sleep 3
  home=$(curl -s -o /dev/null -w '%{http_code}' https://zachsapps.org/)
  admin=$(curl -s -o /dev/null -w '%{http_code}' https://zachsapps.org/admin)
  album=$(curl -s 'https://zachsapps.org/api/arcade?play=1' | python3 -c 'import json,sys;print(len(json.load(sys.stdin)["games"]))' 2>/dev/null)
  page=$(curl -s "$URL" | grep -c "The Google Play version works offline")
  if [ "$home" = 200 ] && [ "$admin" = 200 ] && [ "${page:-0}" -ge 1 ] && [ "${album:-0}" -ge 3 ]; then ok=1; break; fi
done
[ $ok = 1 ] || { echo "  homepage: $home, admin: $admin, games in album: ${album:-none}, privacy page: ${page:-0}"; docker logs --tail 15 "$C" 2>&1; rollback; }
echo "  homepage OK, admin OK, album shows $album games"
rm -rf "$W"
say "Done! PRIVACY PAGE: OK"
echo "  $URL"
echo "Backup kept at $BK (old market image: $OLDIMG)."
