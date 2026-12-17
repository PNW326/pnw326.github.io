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
  if [ -n "${REBUILT:-}" ]; then
    docker tag "${IMG%%:*}:before-aero-knockout" "$IMG"
    ( cd "$CWD" && $DC -p "$PROJ" $FARGS up -d --no-build "$SVC" ) >/dev/null 2>&1
  else docker restart "$C" >/dev/null; fi
  sleep 8
  die "Restored the backup and restarted. The site is as it was. Send Claude a screenshot of this screen."
}

say "3. Copying the APK, cover and trailer next to the other games"
ZAPK=$(ls "$MP"/state/apks/*.apk 2>/dev/null | head -1); [ -n "$ZAPK" ] || rollback
cp "$W/$FILE" "$MP/state/apks/$SHA.apk" && echo "$MP/state/apks/$SHA.apk" >> "$NEWFILES"
chown --reference="$ZAPK" "$MP/state/apks/$SHA.apk"; chmod --reference="$ZAPK" "$MP/state/apks/$SHA.apk"
echo "  + market-plus/state/apks/$SHA.apk"
ZC=$(find "$MD/site" -name zippy-cover.jpg 2>/dev/null | head -1)
if [ -n "$ZC" ] && [ ! -f "$(dirname "$ZC")/aero-knockout-cover.jpg" ]; then
  cp "$W/aero-knockout-cover.jpg" "$(dirname "$ZC")/" && echo "$(dirname "$ZC")/aero-knockout-cover.jpg" >> "$NEWFILES"
  chown --reference="$ZC" "$(dirname "$ZC")/aero-knockout-cover.jpg"; echo "  + cover"; fi
ZT=$(find "$MP/web" -name zippy.mp4 2>/dev/null | head -1)
if [ -n "$ZT" ] && [ ! -f "$(dirname "$ZT")/aero-knockout.mp4" ]; then
  cp "$W/aero-knockout.mp4" "$(dirname "$ZT")/" && echo "$(dirname "$ZT")/aero-knockout.mp4" >> "$NEWFILES"; echo "  + trailer"; fi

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
for root,dirs,files in os.walk(os.path.join(md,'market-plus','state')):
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
# 3) deluxe.py / server.py: built-in lists that name each game (catalog check, trailer whitelist)
import ast
def rep(t):
    for a,b in (('The Legend of Zippy',title),('LegendOfZippy',file[:-4]),('legend-of-zippy','aero-knockout'),('Legend of Zippy',title),('Zippy',title),('zippy','aero-knockout')): t=t.replace(a,b)
    return t
for name in ('deluxe.py','server.py'):
    p=os.path.join(md,'market-plus',name)
    if not os.path.exists(p): continue
    src=open(p).read()
    if file in src: continue
    lines=src.splitlines(True);starts=[0]
    for l in lines: starts.append(starts[-1]+len(l))
    off=lambda ln,col: starts[ln-1]+len(lines[ln-1].encode()[:col].decode('utf-8','ignore'))
    ins=[]
    for n in ast.walk(ast.parse(src)):
        if isinstance(n,ast.Dict):
            for k,v in zip(n.keys,n.values):
                if isinstance(k,ast.Constant) and k.value==Z:
                    vs=ast.get_source_segment(src,v)
                    ins.append((off(n.end_lineno,n.end_col_offset)-1,",'%s':%s"%(file,rep(vs))))
        elif isinstance(n,(ast.Tuple,ast.List,ast.Set)):
            for e in n.elts:
                if isinstance(e,ast.Constant) and isinstance(e.value,str) and e.value in (Z,'zippy.mp4'):
                    end=off(n.end_lineno,n.end_col_offset)-(0 if isinstance(n,ast.Tuple) and src[off(n.end_lineno,n.end_col_offset)-1] not in ')' else 1)
                    ins.append((end,",'%s'"%rep(e.value)))
    if not ins: continue
    for pos,t in sorted(set(ins),reverse=True):
        body=src[:pos].rstrip()
        t=t[1:] if body.endswith(',') else t
        src=src[:pos]+t+src[pos:]
    compile(src,p,'exec')
    st=os.stat(p);open(p,'w').write(src);os.chown(p,st.st_uid,st.st_gid)
    print('  %s: %d added'%(name,len(set(ins))))
PY

say "5. Stopping the 30-minute sync from overwriting this APK"
if [ -f /etc/zachsapps/market-games.conf ]; then sed -i "/|$FILE|/d" /etc/zachsapps/market-games.conf; echo "  done (update this game from the admin page from now on)"; fi

say "6. Rebuilding the market with the updated code (a few minutes)"
IMG=$(docker inspect "$C" --format '{{.Config.Image}}')
PROJ=$(docker inspect "$C" --format '{{index .Config.Labels "com.docker.compose.project"}}')
SVC=$(docker inspect "$C" --format '{{index .Config.Labels "com.docker.compose.service"}}')
CWD=$(docker inspect "$C" --format '{{index .Config.Labels "com.docker.compose.project.working_dir"}}')
CFS=$(docker inspect "$C" --format '{{index .Config.Labels "com.docker.compose.project.config_files"}}')
[ -n "$PROJ" ] && [ -n "$SVC" ] && [ -n "$CFS" ] || { echo "  couldn't find how the market was started"; rollback; }
DC="docker compose"; $DC version >/dev/null 2>&1 || DC="docker-compose"
FARGS=""; IFS=',' read -ra CF <<< "$CFS"; for f in "${CF[@]}"; do FARGS="$FARGS -f $f"; done
echo "  $IMG (service $SVC)"
docker tag "$IMG" "${IMG%%:*}:before-aero-knockout" && echo "  old version kept as ${IMG%%:*}:before-aero-knockout"
REBUILT=1
( cd "$CWD" && $DC -p "$PROJ" $FARGS build "$SVC" ) > "$W/build.log" 2>&1 || { tail -15 "$W/build.log"; rollback; }
( cd "$CWD" && $DC -p "$PROJ" $FARGS up -d "$SVC" ) > "$W/up.log" 2>&1 || { tail -15 "$W/up.log"; rollback; }
C=$(docker ps --format '{{.Names}}' | grep -- '-market-1$' | head -1)
docker exec "$C" grep -q "$FILE" /app/common.py && echo "  rebuilt and running with Aero Knockout" || { echo "  the rebuilt market doesn't have the new code"; rollback; }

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
echo "Backup kept at $BK (old market image: ${IMG%%:*}:before-aero-knockout)."
