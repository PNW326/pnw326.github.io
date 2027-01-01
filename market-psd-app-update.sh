#!/bin/bash
# Puget Sound Derby on ZachsApps.org: publishes the app file sent from the phone, plus new screenshots, blurb and What's new.
# Same checks as the admin page: same app ID, same signing key, higher build number. Changes only this game.
# Backs up first. Run by psd-phone-update.sh; as root:  bash market-psd-app-update.sh /root/psd-app.apk
set -uo pipefail
APK=${1:-/root/psd-app.apk}; WANT=f2bed008e8f2225d971286d43a114369ea2c1ad3ca4cd57a7cf075a4071a82c7
MD=${MD:-/home/marketdeploy/Zachs_App_Market_HTTPS_Ready}; ST="$MD/market-plus/state"; KEYF=${KEYF:-/etc/zachsapps/github-read.key}; BKD=${BKD:-/root}
REPO=PNW326/zachs-market; COMMIT=f3eca567fe0049a10500cc31afa2968c41a3bf36; GID=puget-sound-derby
BLURB="Salmon on Puget Sound, giant bluefin off Westport, razor clams at Grayland. Fish, run charters, race the crew and fly a seaplane from Mount Rainier to Cape Flattery."
say(){ printf '\n\033[1;36m== %s\033[0m\n' "$*"; }
die(){ [ -n "${TMP:-}" ] && rm -f "$TMP"; printf '\n\033[1;31m%s\033[0m\n' "$*"; exit 1; }
[ "$(id -u)" = 0 ] || die "Run as root."
[ -d "$ST" ] || die "Can't find $ST. Nothing was changed."
[ -s "$APK" ] && [ "$(sha256sum "$APK" | cut -d' ' -f1)" = "$WANT" ] || die "The app file didn't arrive whole. Nothing was changed. Run the same paste again."
C=$(docker ps --format '{{.Names}}' | grep -- '-market-1$' | head -1); [ -n "$C" ] || die "The market isn't running. Nothing was changed."
free=$(df -Pk "$ST" | awk 'NR==2{print $4}'); [ "$free" -gt 400000 ] || die "The server is almost out of space ($((free/1024)) MB left). Nothing was changed."
W=$(mktemp -d); BK=$BKD/psd-app-backup-$(date +%Y%m%d%H%M%S); mkdir -p "$BK"

say "1. Backing up"
tar -czf "$BK/pages.tgz" -C "$ST" releases.json $( [ -f "$ST/arcade-deluxe/publish.json" ] && echo arcade-deluxe/publish.json ) || die "Backup failed. Nothing was changed."
echo "  saved to $BK"

say "2. Publishing the app"
TMP="$ST/.psd-app-$$.apk"; cp "$APK" "$TMP" && chown --reference="$ST/releases.json" "$TMP" && chmod 600 "$TMP" || die "Couldn't copy the app. Nothing was changed."
OUT=$(docker exec -i "$C" python3 - "/state/$(basename "$TMP")" <<'PY' 2>&1
import sys,pathlib;sys.path.insert(0,'/app')
from common import inspect,load,compatibility,release,atomic_json,STATE
p=pathlib.Path(sys.argv[1]);records=load()
names=[k for k in records if k.lower().replace('-','').replace('_','')=='pugetsoundderby.apk']
if len(names)!=1:print('Puget Sound Derby is not in the game list: %s'%sorted(records));sys.exit(3)
name=names[0];meta=inspect(p);old=records[name]
if old['sha256']==meta['sha256']:print('already up to date (build %s)'%meta['versionCode']);sys.exit(0)
compatibility(old,meta)
records[name]=release(name,p,meta,old);atomic_json(STATE/'releases.json',records)
print('PUBLISHED build %s (it was build %s)'%(meta['versionCode'],old['versionCode']))
PY
); rc=$?; rm -f "$TMP"
echo "  $(printf '%s' "$OUT" | tail -1)"
[ $rc = 0 ] || die "The site didn't take the app. Nothing was changed. Send Claude a screenshot of this screen."

say "3. New screenshots and blurb"
KEY=$(cat "$KEYF" 2>/dev/null); G="$ST/.game-media"
if [ -n "$KEY" ] && curl -fsSL -H "Authorization: Bearer $KEY" -o "$W/c.tgz" "https://api.github.com/repos/$REPO/tarball/$COMMIT" && mkdir "$W/src" && tar -xzf "$W/c.tgz" -C "$W/src" --strip-components=1 && [ -s "$W/src/market-plus/media-drop/$GID/shot-8.webp" ]; then
  mkdir -p "$G/$GID"; cp "$W/src/market-plus/game-media.py" "$G/"; cp "$W/src/market-plus/media-drop/$GID/"shot-*.webp "$W/src/market-plus/media-drop/$GID/info.json" "$G/$GID/"; chown -R --reference="$ST" "$G"
  docker exec "$C" python3 /state/.game-media/game-media.py "/state/.game-media/$GID" "$BLURB" || echo "  NOTE: the screenshots didn't go on. The app itself is fine."
  rm -f "$G/$GID/"shot-*.webp "$G/$GID/info.json" "$G/game-media.py"; rmdir "$G/$GID" "$G" 2>/dev/null
else echo "  NOTE: couldn't get the screenshots. The app itself is fine."; fi
unset KEY

say "4. What's new"
docker exec -i "$C" python3 - <<'PY' || echo "  NOTE: the What's new notes didn't go on. The app itself is fine."
import sys,json;sys.path.insert(0,'/app')
import deluxe
from common import atomic_json,load
T="""• Brian H. joins the crew, and his Bigfoot luck brings mystery fish in faster
• Everyone stands inside the boat while fishing
• Everybody has their own hands in Bumper Boats and the seaplane
• Bumper Boats starts right away and runs smoother on phones
• River trips: your crew sit in the bow, and your own arms work the oars
• Westport: run the bar, fight giant bluefin from the chair and weigh them at the dock
• Charter captain: take three of the crew out for tips
• Fly the coast from Tokeland and Grayland to Cape Flattery
• Razor clams at Grayland, and a dig-off against the crew
• Whales, Mount St. Helens, the Olympics and Mount Rainier by seaplane
• Real night shorelines all over the Sound, and a much bigger tackle shop"""
with deluxe.EDIT:
    r=deluxe.published();n=json.loads(json.dumps(r['current']));L=load()
    key=[k for k in L if k.lower().replace('-','').replace('_','')=='pugetsoundderby.apk'][0];b=deluxe.BASE[key];o=n['games'].get(key,{})
    n['games'][key]=dict(cover=o.get('cover',b['cover']),trailer=o.get('trailer',b['trailer']),description=o.get('description',b['description']),notes=T,notesFor=L[key]['sha256'],badge=o.get('badge','auto'))
    if n!=r['current']:atomic_json(deluxe.PAGES,dict(revision=r['revision']+1,current=n,history=r['history']))
print('  added')
PY
rm -f "$APK"

say "5. Checking the site"
R=$(curl -s "${SITE:-https://zachsapps.org}/api/arcade?play=1" | python3 -c 'import json,sys
g=[g for g in json.load(sys.stdin)["games"] if g["id"]=="puget-sound-derby"]
print("yes" if g and "'"$WANT"'" in json.dumps(g[0]) else "no")' 2>/dev/null)
if [ "${R:-no}" = yes ]; then echo "  PUGET SOUND DERBY BUILD 123 IS ON THE SITE"; else echo "  $(printf '%s' "$OUT" | tail -1). Open zachsapps.org to see it."; fi
say "Done!"
