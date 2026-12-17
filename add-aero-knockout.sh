#!/bin/bash
# Adds Aero Knockout to the ZachsApps.org market (market-plus).
# Backs everything up first and puts it all back by itself if the site doesn't come back healthy.
# Run as root:  bash add-aero-knockout.sh
set -uo pipefail
MD=/home/marketdeploy/Zachs_App_Market_HTTPS_Ready; MP="$MD/market-plus"
RAW=https://raw.githubusercontent.com/PNW326/pnw326.github.io/main
FILE=AeroControlsKnockoutRetro.apk; TITLE="Aero Knockout"
SHA=06dd239bdf9b2db1b37fcae1c83095306de87ccce71c6070a3c8e7ff5400a45b; SIZE=79904281
PKG=org.zachsapps.knockoutretro; VCODE=116; VNAME=1.116
SIGNER=dac35960838de106fd59af1ba10e9840039c2fa47fb9d9fb2bcccba6d0070fba
DESC="Retro arcade boxing with the whole Aero crew: painted and photo fighters, prison yard and parking lot rings, a live crowd, and online 1 vs 1."
say(){ printf '\n\033[1;36m== %s\033[0m\n' "$*"; }
die(){ printf '\n\033[1;31m%s\033[0m\n' "$*"; exit 1; }
[ "$(id -u)" = 0 ] || die "Run as root."
[ -d "$MP" ] || die "Can't find $MP"
TS=$(date +%Y%m%d%H%M%S); BK=/root/aero-knockout-backup-$TS; mkdir -p "$BK"; W=$(mktemp -d)

say "1. Backing up the market (to $BK)"
tar -czf "$BK/market.tgz" -C "$MD" --exclude='*.apk' --exclude='*.zip' --exclude='*.mp4' --exclude='*.mp3' --exclude='node_modules' . || die "Backup failed. Nothing was changed."
CRON=$(crontab -l 2>/dev/null); printf '%s\n' "$CRON" > "$BK/crontab.txt"
[ -f /etc/zachsapps/market-games.conf ] && cp -a /etc/zachsapps/market-games.conf "$BK/"
echo "  saved $(du -sh "$BK" | cut -f1)"

say "2. Downloading the game files"
curl -fsSL "$RAW/downloads/AeroKnockout.apk" -o "$W/$FILE" || die "APK download failed. Nothing was changed."
[ "$(stat -c %s "$W/$FILE")" = "$SIZE" ] && [ "$(sha256sum "$W/$FILE" | cut -d' ' -f1)" = "$SHA" ] || die "APK check failed. Nothing was changed."
curl -fsSL "$RAW/market/aero-knockout-cover.jpg" -o "$W/aero-knockout-cover.jpg" || die "Cover download failed. Nothing was changed."
curl -fsSL "$RAW/market/aero-knockout.mp4" -o "$W/aero-knockout.mp4" || die "Trailer download failed. Nothing was changed."
echo "  APK, cover and trailer OK"

C=$(docker ps --format '{{.Names}}' | grep -- '-market-1$' | head -1); [ -n "$C" ] || die "Can't find the market container. Nothing was changed."
NEWFILES="$W/newfiles.txt"; : > "$NEWFILES"
rollback(){
  say "Something went wrong: putting everything back"
  while read -r f; do rm -f "$f"; done < "$NEWFILES"
  tar -xzf "$BK/market.tgz" -C "$MD"
  [ -f "$BK/market-games.conf" ] && cp -a "$BK/market-games.conf" /etc/zachsapps/market-games.conf
  printf '%s\n' "$CRON" | crontab -
  [ -n "${CP:-}" ] && [ -f "$W/oldcommon" ] && docker cp "$W/oldcommon" "$C:$CP"
  docker restart "$C" >/dev/null; sleep 8
  die "Restored the backup and restarted. The site is as it was. Send Claude a screenshot of this screen."
}

say "3. Copying the APK, cover and trailer next to the other games"
python3 -I - "$MD" "$W" "$FILE" "$NEWFILES" <<'PY' || rollback
import os,sys,shutil
md,w,file,log=sys.argv[1:5]
skip=('node_modules','/.git','/payload')
done=set()
def put(src,dst):
    if os.path.exists(dst): return
    shutil.copy2(src,dst); open(log,'a').write(dst+'\n'); print('  +',dst.replace(md+'/',''))
for root,dirs,files in os.walk(md):
    if any(s in root for s in skip): continue
    for f in files:
        p=os.path.join(root,f)
        if f=='LegendOfZippy.apk' and os.path.getsize(p)>1000000: put(os.path.join(w,file),os.path.join(root,file))
        if f=='zippy-cover.jpg': put(os.path.join(w,'aero-knockout-cover.jpg'),os.path.join(root,'aero-knockout-cover.jpg'))
        if f=='zippy.mp4': put(os.path.join(w,'aero-knockout.mp4'),os.path.join(root,'aero-knockout.mp4'))
# same owner and permissions as Zippy's files
for line in open(log).read().split():
    ref=os.path.join(os.path.dirname(line),{'.apk':'LegendOfZippy.apk','.jpg':'zippy-cover.jpg','.mp4':'zippy.mp4'}[os.path.splitext(line)[1]])
    st=os.stat(ref);os.chown(line,st.st_uid,st.st_gid);os.chmod(line,st.st_mode&0o777)
PY

say "4. Adding Aero Knockout to the market's game lists"
python3 -I - "$MD" "$FILE" "$TITLE" "$SHA" "$SIZE" "$PKG" "$VCODE" "$VNAME" "$SIGNER" "$DESC" <<'PY' || rollback
import os,sys,json,re,copy,datetime
md,file,title,sha,size,pkg,vcode,vname,signer,desc=sys.argv[1:11]
size=int(size);vcode=int(vcode)
Z='LegendOfZippy.apk'
# 1) common.py: the names the market knows
p=os.path.join(md,'market-plus','common.py');s=open(p).read()
m=re.search(r"NAMES\s*=\s*\{",s)
if not m: sys.exit('NAMES not found in common.py')
if repr(file) not in s and '"'+file+'"' not in s:
    e=s.index('}',m.end());body=s[m.end():e].rstrip();sep='' if body.endswith(',') else ','
    s=s[:m.end()]+body+sep+"'"+file+"':'"+title+"'"+s[e:];open(p,'w').write(s);print('  common.py: added')
# 2) every JSON that describes Zippy gets a matching entry
now=datetime.datetime.now(datetime.timezone.utc).isoformat()
zsha=None
def fix(o,zinfo):
    if isinstance(o,dict):
        r={}
        for k,v in o.items():
            if k=='sha256' or k=='notesFor': r[k]=sha
            elif k=='bytes': r[k]=size
            elif k=='package': r[k]=pkg
            elif k=='versionCode': r[k]=vcode
            elif k=='versionName': r[k]=vname
            elif k=='signers': r[k]=[signer]
            elif k=='name' and isinstance(v,str): r[k]=file if v==Z else title
            elif k=='filename': r[k]=file
            elif k=='publishedAt': r[k]=now
            elif k=='description': r[k]=desc
            elif k=='notes': r[k]=''
            elif k=='cover' and isinstance(v,str): r[k]=v.replace('zippy-cover.jpg','aero-knockout-cover.jpg')
            elif k=='trailer' and isinstance(v,str): r[k]=v.replace('zippy.mp4','aero-knockout.mp4')
            else: r[k]=fix(v,zinfo)
        return r
    if isinstance(o,str):
        return o.replace(Z,file).replace('The Legend of Zippy',title)
    return o
def walk(o,path=''):
    n=0
    if isinstance(o,dict):
        if Z in o and file not in o and 'history' not in path:
            o[file]=fix(copy.deepcopy(o[Z]),None);n+=1
        for k,v in list(o.items()):
            if k=='history': continue
            n+=walk(v,path+'/'+k)
    elif isinstance(o,list):
        if Z in o and file not in o and 'history' not in path: o.append(file);n+=1
        for v in o: n+=walk(v,path)
    return n
total=0
for root,dirs,files in os.walk(md):
    if any(x in root for x in ('node_modules','/.git','/payload')): continue
    for f in files:
        if not f.endswith('.json'): continue
        p=os.path.join(root,f)
        try: raw=open(p).read()
        except Exception: continue
        if Z not in raw: continue
        try: o=json.loads(raw)
        except Exception: continue
        n=walk(o)
        if n:
            st=os.stat(p);open(p,'w').write(json.dumps(o,indent=2,ensure_ascii=False)+'\n');os.chown(p,st.st_uid,st.st_gid)
            print('  %s: %d added'%(p.replace(md+'/',''),n));total+=n
if not total: sys.exit('No game lists found to update')
PY

say "5. Stopping the 30-minute sync from overwriting this APK"
if [ -f /etc/zachsapps/market-games.conf ]; then sed -i "/|$FILE|/d" /etc/zachsapps/market-games.conf; echo "  done (update this game from the admin page from now on)"; fi

say "6. Making sure the running market sees the new code"
CP=""
for c in $(docker exec "$C" sh -c 'find / -xdev -name common.py -path "*market*" 2>/dev/null' | head -5); do
  if docker exec "$C" grep -q "LegendOfZippy" "$c" 2>/dev/null; then CP=$c; break; fi
done
if [ -n "$CP" ] && ! docker exec "$C" grep -q "$FILE" "$CP"; then
  docker cp "$C:$CP" "$W/oldcommon" && docker cp "$MP/common.py" "$C:$CP" && echo "  copied common.py into the container ($CP)"
else echo "  the container already uses the updated file"; fi
docker restart "$C" >/dev/null || rollback

say "7. Checking the site"
ok=0
for i in $(seq 1 20); do sleep 3
  code=$(curl -s -o /dev/null -w '%{http_code}' https://zachsapps.org/)
  rel=$(curl -s https://zachsapps.org/api/releases || true)
  if [ "$code" = 200 ] && printf '%s' "$rel" | grep -q "$FILE"; then ok=1; break; fi
done
[ $ok = 1 ] || { echo "  homepage: $code; releases list has Aero Knockout: $(printf '%s' "$rel" | grep -c "$FILE")"; rollback; }
dl=$(curl -s -o /dev/null -r 0-99 -w '%{http_code}' "https://zachsapps.org/download/$FILE")
echo "  homepage OK, Aero Knockout listed, download check: $dl"
say "Done! Open https://zachsapps.org"
echo "Backup kept at $BK. To undo: tar -xzf $BK/market.tgz -C $MD && docker restart $C"
