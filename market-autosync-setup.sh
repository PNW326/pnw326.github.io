#!/bin/bash
# ZachsApps.org: (1) installs the Play Online polish, (2) replaces the old 30-minute game sync
# with a new one that uses a READ-ONLY GitHub key and publishes new builds the safe way
# (same signature checks as the admin page), (3) takes the old key out of the old sync files.
# Backs up first and puts the market code back by itself if the site doesn't come back healthy.
# Run as root:  bash market-autosync-setup.sh
set -uo pipefail
MD=/home/marketdeploy/Zachs_App_Market_HTTPS_Ready; MP="$MD/market-plus"
REPO=PNW326/zachs-market; COMMIT=19d011002ccf6474fc2ac9769e79508f390c0db3
FILES="market-plus/deluxe.py market-plus/web/arcade/arcade.js"
KEYF=/etc/zachsapps/github-read.key; CONF=/etc/zachsapps/autosync.conf; BIN=/usr/local/bin/zachsapps-autosync
say(){ printf '\n\033[1;36m== %s\033[0m\n' "$*"; }
die(){ printf '\n\033[1;31m%s\033[0m\n' "$*"; exit 1; }
[ "$(id -u)" = 0 ] || die "Run as root."
[ -d "$MP" ] || die "Can't find $MP"
TS=$(date +%Y%m%d%H%M%S); BK=/root/market-autosync-backup-$TS; mkdir -p "$BK"; W=$(mktemp -d)

say "1. Your new READ-ONLY GitHub key"
echo "Paste the read-only GitHub key (it won't show), then press Enter:"
read -rs KEY; KEY=$(printf '%s' "$KEY" | tr -d '[:space:]'); echo
case "$KEY" in github_pat_*|ghp_*) ;; *) die "That doesn't look like a GitHub key. Nothing was changed.";; esac
gh(){ curl -fsSL -H "Authorization: Bearer $KEY" -H "Accept: application/vnd.github+json" "https://api.github.com/$1"; }
gh "repos/$REPO" >/dev/null || die "The key can't see $REPO. Add zachs-market to the key's repositories. Nothing was changed."
for r in aero-controls-knockout aero-arena-royale; do gh "repos/PNW326/$r" >/dev/null && echo "  sees $r" || echo "  can't see PNW326/$r (that game won't auto-update)"; done

say "2. Play Online polish for the market"
curl -fsSL -H "Authorization: Bearer $KEY" -o "$W/code.tgz" "https://api.github.com/repos/$REPO/tarball/$COMMIT" || die "Couldn't download the update. Nothing was changed."
mkdir "$W/src" && tar -xzf "$W/code.tgz" -C "$W/src" --strip-components=1 || die "Download was damaged. Nothing was changed."
for f in $FILES; do [ -s "$W/src/$f" ] || die "The update is missing $f. Nothing was changed."; done
grep -q "za-rotate" "$W/src/market-plus/deluxe.py" || die "Wrong version downloaded. Nothing was changed."
tar -czf "$BK/code.tgz" -C "$MD" $FILES || die "Backup failed. Nothing was changed."
C=$(docker ps --format '{{.Names}}' | grep -- '-market-1$' | head -1); [ -n "$C" ] || die "Can't find the market container. Nothing was changed."
IMG=$(docker inspect "$C" --format '{{.Config.Image}}')
PROJ=$(docker inspect "$C" --format '{{index .Config.Labels "com.docker.compose.project"}}')
SVC=$(docker inspect "$C" --format '{{index .Config.Labels "com.docker.compose.service"}}')
CWD=$(docker inspect "$C" --format '{{index .Config.Labels "com.docker.compose.project.working_dir"}}')
CFS=$(docker inspect "$C" --format '{{index .Config.Labels "com.docker.compose.project.config_files"}}')
DC="docker compose"; $DC version >/dev/null 2>&1 || DC="docker-compose"
FARGS=""; IFS=',' read -ra CF <<< "$CFS"; for f in "${CF[@]}"; do FARGS="$FARGS -f $f"; done
OLDIMG="${IMG%%:*}:before-autosync"
rollback(){
  say "Something went wrong: putting the market code back"
  tar -xzf "$BK/code.tgz" -C "$MD"
  if [ -n "${REBUILT:-}" ]; then docker tag "$OLDIMG" "$IMG"; ( cd "$CWD" && $DC -p "$PROJ" $FARGS up -d --no-build "$SVC" ) >/dev/null 2>&1; fi
  sleep 8; die "Restored the backup. The site is as it was. Send Claude a screenshot of this screen."
}
for f in $FILES; do cp "$W/src/$f" "$MD/$f.new" && chown --reference="$MD/$f" "$MD/$f.new" && chmod --reference="$MD/$f" "$MD/$f.new" && mv "$MD/$f.new" "$MD/$f" || rollback; done
docker tag "$IMG" "$OLDIMG"; REBUILT=1
( cd "$CWD" && $DC -p "$PROJ" $FARGS build "$SVC" ) > "$W/build.log" 2>&1 || { tail -15 "$W/build.log"; rollback; }
( cd "$CWD" && $DC -p "$PROJ" $FARGS up -d "$SVC" ) > "$W/up.log" 2>&1 || { tail -15 "$W/up.log"; rollback; }
C=$(docker ps --format '{{.Names}}' | grep -- '-market-1$' | head -1)
ok=0; for i in $(seq 1 20); do sleep 3
  home=$(curl -s -o /dev/null -w '%{http_code}' https://zachsapps.org/); admin=$(curl -s -o /dev/null -w '%{http_code}' https://zachsapps.org/admin)
  album=$(curl -s 'https://zachsapps.org/api/arcade?play=1' | python3 -c 'import json,sys;print(len(json.load(sys.stdin)["games"]))' 2>/dev/null)
  if [ "$home" = 200 ] && [ "$admin" = 200 ] && [ "${album:-0}" -ge 3 ]; then ok=1; break; fi; done
[ $ok = 1 ] || { echo "  homepage: $home, admin: $admin, games: ${album:-none}"; rollback; }
docker exec "$C" grep -q za-rotate /app/deluxe.py || rollback
echo "  installed; site OK with $album games"

say "3. Saving the read-only key (only root can read it)"
mkdir -p /etc/zachsapps; chmod 700 /etc/zachsapps; umask 077; printf '%s\n' "$KEY" > "$KEYF"; chmod 600 "$KEYF"; unset KEY; echo "  $KEYF"

say "4. Installing the new 30-minute sync"
[ -f "$CONF" ] || cat > "$CONF" <<'C2'
# GitHub repo | APK name in its releases | game file name in the market
PNW326/aero-controls-knockout|AeroControlsKnockoutRetro.apk|AeroKnockout.apk
PNW326/aero-arena-royale|AeroArenaRoyale.apk|AeroArenaRoyale.apk
PNW326/legend-of-zippy|LegendOfZippy.apk|LegendOfZippy.apk
C2
chmod 600 "$CONF"
cat > "$BIN" <<'S2'
#!/bin/bash
# Checks GitHub for newer game builds and publishes them to ZachsApps.org.
# Same checks as the admin page: same app ID, same signing key, higher build number.
set -uo pipefail
MD=/home/marketdeploy/Zachs_App_Market_HTTPS_Ready; ST="$MD/market-plus/state"
KEY=$(cat /etc/zachsapps/github-read.key 2>/dev/null) || { echo "$(date -Is) no key"; exit 1; }
SEEN=/etc/zachsapps/autosync.seen; touch "$SEEN"
C=$(docker ps --format '{{.Names}}' | grep -- '-market-1$' | head -1); [ -n "$C" ] || { echo "$(date -Is) market not running"; exit 1; }
grep -v '^\s*#' /etc/zachsapps/autosync.conf | while IFS='|' read -r repo asset game; do
  [ -n "${game:-}" ] || continue
  rel=$(curl -fsS -H "Authorization: Bearer $KEY" -H "Accept: application/vnd.github+json" "https://api.github.com/repos/$repo/releases?per_page=30" 2>/dev/null) || { echo "$(date -Is) $game: GitHub said no (check the key covers $repo)"; continue; }
  pick=$(printf '%s' "$rel" | python3 -c '
import json,sys
a=sys.argv[1];best=None
for r in json.load(sys.stdin):
  if r.get("draft") or r.get("prerelease"):continue
  for x in r.get("assets",[]):
    if x["name"]==a and (best is None or r["created_at"]>best[0]):best=(r["created_at"],x["id"],r["tag_name"])
print("%s %s"%(best[1],best[2]) if best else "")' "$asset")
  [ -n "$pick" ] || { echo "$(date -Is) $game: no release has $asset"; continue; }
  id=${pick%% *}; tag=${pick#* }
  grep -qx "$game $id" "$SEEN" && continue
  tmp="$ST/.autosync-$id.apk"
  curl -fsSL -H "Authorization: Bearer $KEY" -H "Accept: application/octet-stream" -o "$tmp" "https://api.github.com/repos/$repo/releases/assets/$id" || { rm -f "$tmp"; echo "$(date -Is) $game: download failed"; continue; }
  chown 10001:10001 "$tmp"; chmod 600 "$tmp"
  out=$(docker exec -i "$C" python3 - "/state/.autosync-$id.apk" "$game" <<'PY' 2>&1
import sys,pathlib;sys.path.insert(0,'/app')
from common import inspect,load,compatibility,release,atomic_json,STATE
p=pathlib.Path(sys.argv[1]);name=sys.argv[2];records=load()
if name not in records:print('not in the market yet (add it on the admin page first)');sys.exit(3)
meta=inspect(p);old=records[name]
if old['sha256']==meta['sha256']:print('already up to date (build %s)'%meta['versionCode']);sys.exit(0)
compatibility(old,meta)
records[name]=release(name,p,meta,old);atomic_json(STATE/'releases.json',records)
print('PUBLISHED v%s build %s'%(meta['versionName'],meta['versionCode']))
PY
); rc=$?
  rm -f "$tmp"
  echo "$(date -Is) $game ($tag): $(printf '%s' "$out" | tail -1)"
  [ $rc = 0 ] || case "$out" in *downgrade*|*"Signing certificate"*|*"Package ID"*|*"must increase"*) ;; *) continue;; esac
  grep -v "^$game " "$SEEN" > "$SEEN.tmp"; echo "$game $id" >> "$SEEN.tmp"; mv "$SEEN.tmp" "$SEEN"
done
L=/var/log/zachsapps-autosync.log; [ -f "$L" ] && tail -n 400 "$L" > "$L.tmp" && mv "$L.tmp" "$L"
exit 0
S2
chmod 700 "$BIN"
( crontab -l 2>/dev/null | grep -v -e zachsapps-market-sync -e zachsapps-autosync; echo "*/30 * * * * $BIN >> /var/log/zachsapps-autosync.log 2>&1" ) | crontab -
echo "  every 30 minutes; log: /var/log/zachsapps-autosync.log"

say "5. Turning off the old sync and removing its saved key"
for f in /usr/local/bin/zachsapps-market-sync "$MD/sync.sh" /root/sync.sh; do
  [ -f "$f" ] || continue
  sed -E 's/(github_pat_|ghp_|gho_)[A-Za-z0-9_]+/KEY-REMOVED/g' "$f" > "$BK/$(basename "$f").no-key"
  sed -i -E 's/(github_pat_|ghp_|gho_)[A-Za-z0-9_]+/KEY-REMOVED/g' "$f" && echo "  key removed from $f"
done
for f in $(grep -rlIE --exclude-dir=state --exclude-dir=.git 'github_pat_|ghp_[A-Za-z0-9]{20}' /etc/zachsapps /usr/local/bin "$MD" 2>/dev/null | grep -v -e "$KEYF"); do sed -i -E 's/(github_pat_|ghp_|gho_)[A-Za-z0-9_]+/KEY-REMOVED/g' "$f" && echo "  key removed from $f"; done
echo "  old sync turned off"

say "6. First check (a minute or two)"
$BIN 2>&1 | tee -a /var/log/zachsapps-autosync.log
rm -rf "$W"
say "Done"
echo "New builds on GitHub now reach zachsapps.org within 30 minutes. Backup: $BK"
