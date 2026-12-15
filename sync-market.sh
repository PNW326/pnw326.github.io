#!/bin/bash
# Keeps the existing ZachsApps market (Docker: market + caddy) stocked with the
# newest game APKs from your PRIVATE GitHub repos. Changes nothing else.
# Run as root:  bash sync-market.sh        (safe to run again)
set -uo pipefail
MD=/home/marketdeploy/Zachs_App_Market_HTTPS_Ready
APKS="$MD/private-apks"; CONF=/etc/zachsapps; KEYF="$CONF/github-key"
say(){ printf '\n\033[1;36m== %s\033[0m\n' "$*"; }
[ "$(id -u)" = 0 ] || { echo "Run as root."; exit 1; }
[ -d "$APKS" ] || { echo "Can't find $APKS"; exit 1; }
mkdir -p "$CONF"; chmod 700 "$CONF"

if [ ! -s "$KEYF" ]; then
  say "GitHub key"
  echo "Paste your read-only GitHub key (starts with github_pat_), then press Enter."
  echo "Paste it, check it appeared, then press Enter."
  read -r KEY; KEY=$(printf '%s' "$KEY" | tr -d '[:space:]'); printf '\033[1A\033[2K'   # hide it again
  case "$KEY" in github_pat_*|ghp_*) ;; *) echo "That doesn't look like a GitHub key. Run again."; exit 1;; esac
  printf '%s' "$KEY" > "$KEYF"; chmod 600 "$KEYF"
fi

# id | repo | APK name in releases
cat > "$CONF/market-games.conf" <<'G'
PNW326/super-aero-bowl|SuperAeroBowl.apk|Super Aero Bowl
PNW326/legend-of-zippy|LegendOfZippy.apk|The Legend of Zippy
PNW326/aero-arena-royale|AeroArenaRoyale.apk|Aero Arena Royale
PNW326/aero-controls-knockout|AeroControlsKnockout.apk|Aero Controls Knockout
PNW326/aero-controls-knockout|AeroControlsKnockoutRetro.apk|AC KO
G

cat > /usr/local/bin/zachsapps-market-sync <<'S'
#!/bin/bash
set -uo pipefail
MD=/home/marketdeploy/Zachs_App_Market_HTTPS_Ready; APKS="$MD/private-apks"; CONF=/etc/zachsapps
KEY=$(cat "$CONF/github-key"); OWN=$(stat -c %u:%g "$APKS"); fail=0
while IFS='|' read -r repo file title; do
  [ -n "$repo" ] || continue
  json=$(curl -fsS -H "Authorization: Bearer $KEY" -H "Accept: application/vnd.github+json" \
         "https://api.github.com/repos/$repo/releases?per_page=30") || { echo "  $title: GitHub said no. Does the key cover $repo?"; fail=1; continue; }
  read -r aid size tag < <(printf '%s' "$json" | python3 -I -c '
import json,sys
n=sys.argv[1]
for r in json.load(sys.stdin):
    if r.get("draft"): continue
    for a in r.get("assets",[]):
        if a.get("name")==n and a.get("state")=="uploaded": print(a["id"],a["size"],r["tag_name"]); sys.exit()
print("- - -")' "$file")
  [ "$aid" != "-" ] || { echo "  $title: no $file in $repo releases."; fail=1; continue; }
  dest="$APKS/$file"; stamp="$CONF/.$file.id"
  if [ -f "$dest" ] && [ "$(cat "$stamp" 2>/dev/null)" = "$aid" ]; then echo "  $title: up to date ($tag)"; continue; fi
  tmp="$APKS/.$file.part"
  if curl -fsSL -H "Authorization: Bearer $KEY" -H "Accept: application/octet-stream" \
       "https://api.github.com/repos/$repo/releases/assets/$aid" -o "$tmp" && [ "$(stat -c %s "$tmp")" = "$size" ]; then
    chown "$OWN" "$tmp"; chmod 600 "$tmp"; mv -f "$tmp" "$dest"; echo "$aid" > "$stamp"
    echo "  $title: updated to $tag ($(( size / 1048576 )) MB)"
  else rm -f "$tmp"; echo "  $title: download failed."; fail=1; fi
done < "$CONF/market-games.conf"
exit $fail
S
chmod 755 /usr/local/bin/zachsapps-market-sync

say "Letting the market serve the two Knockout APKs"
python3 -I - "$MD/server.mjs" <<'P'
import sys,re,shutil,time
p=sys.argv[1];s=open(p).read()
m=re.search(r"const allowedNames=\[([^\]]*)\];",s)
if not m: print("  allowedNames not found; left server.mjs alone."); sys.exit()
names=re.findall(r"'([^']+)'",m.group(1));add=[n for n in ['AeroControlsKnockout.apk','AeroControlsKnockoutRetro.apk'] if n not in names]
if not add: print("  already allowed."); sys.exit()
shutil.copy2(p,p+'.before-knockout-'+time.strftime('%Y%m%d%H%M%S'))
new="const allowedNames=["+",".join("'%s'"%n for n in names+add)+"];"
s=s[:m.start()]+new+s[m.end():]
with open(p,'r+') as f: f.seek(0);f.write(s);f.truncate()   # same file, so Docker still sees it
print("  added:",", ".join(add)); open('/tmp/.zm_restart','w').close()
P

say "Copying the newest APKs from GitHub (a minute or two)"
/usr/local/bin/zachsapps-market-sync; rc=$?

if [ -f /tmp/.zm_restart ]; then rm -f /tmp/.zm_restart
  say "Restarting the market so it picks up the new list"
  c=$(docker ps --format '{{.Names}}' | grep -- '-market-1$' | head -1)
  [ -n "$c" ] && docker restart "$c" >/dev/null && echo "  restarted $c"
fi

( crontab -l 2>/dev/null | grep -v zachsapps-market-sync; echo "*/30 * * * * /usr/local/bin/zachsapps-market-sync >/var/log/zachsapps-market-sync.log 2>&1" ) | crontab -
say "Done"
ls -la "$APKS"
echo; echo "It will check GitHub for new builds every 30 minutes."
[ $rc = 0 ] || echo "Some games didn't copy (see above). Send this to Claude."
