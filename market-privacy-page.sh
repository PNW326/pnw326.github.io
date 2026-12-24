#!/bin/bash
# Adds a privacy policy page to ZachsApps.org: https://zachsapps.org/privacy/aero-karts (Google Play needs one).
# It adds to the code already on the server, so it doesn't undo any other update.
# Asks for the public contact email. Run it again any time to change the email (no rebuild then).
# Backs up first and puts everything back by itself if the site doesn't come back healthy.
set -uo pipefail
MD=/home/marketdeploy/Zachs_App_Market_HTTPS_Ready; MP="$MD/market-plus"; ST="$MP/state"
FILES="market-plus/pages.py"; URL=https://zachsapps.org/privacy/aero-karts
say(){ printf '\n\033[1;36m== %s\033[0m\n' "$*"; }
die(){ printf '\n\033[1;31m%s\033[0m\n' "$*"; exit 1; }
[ "$(id -u)" = 0 ] || die "Run as root."
[ -s "$MP/pages.py" ] && [ -d "$ST" ] || die "Can't find the market files. Nothing was changed."

say "1. Contact email"
OLD=$(cat "$ST/contact-email.txt" 2>/dev/null || true)
echo "  This email will be PUBLIC on the privacy page. Google Play needs one people can write to."
MAIL=""
for i in 1 2 3; do
  if [ -n "$OLD" ]; then read -rp "  Email (Enter keeps $OLD): " MAIL < /dev/tty; MAIL="${MAIL:-$OLD}"; else read -rp "  Type the email and press Enter: " MAIL < /dev/tty; fi
  MAIL=$(printf '%s' "$MAIL" | tr -d '[:space:]')
  printf '%s' "$MAIL" | grep -Eq '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$' && break
  echo "  That doesn't look like an email address."; MAIL=""
done
[ -n "$MAIL" ] || die "No email given. Nothing was changed."
save_mail(){ printf '%s\n' "$MAIL" > "$ST/contact-email.txt" && chown --reference="$ST" "$ST/contact-email.txt" && chmod 644 "$ST/contact-email.txt"; }

if curl -s "$URL" | grep -q "Aero Karts Privacy Policy"; then
  save_mail || die "Couldn't save the email."
  curl -s "$URL" | grep -qF "$MAIL" || die "The page is there but doesn't show the email. Send Claude a screenshot of this screen."
  say "Done! The page now shows $MAIL"; echo "  $URL"; exit 0
fi

TS=$(date +%Y%m%d%H%M%S); BK=/root/market-privacy-backup-$TS; mkdir -p "$BK"; W=$(mktemp -d)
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
OLDIMG="${IMG%%:*}:before-privacy"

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

say "3. Adding the page"
cat > "$W/patch.py" <<'PYEOF'
import sys
p=sys.argv[1]; s=open(p,encoding='utf-8').read()
if 'def privacy(' in s: print('already there'); sys.exit(0)
A="def get(h, path):\n"; B="    if path == '/sitemap.xml':\n"
if s.count(A)!=1 or s.count(B)!=1 or '_shell(' not in s: print('unexpected pages.py'); sys.exit(2)
F='''# ---------- privacy pages (needed by Google Play) ----------
PRIVACY = {'aero-karts': 'Aero Karts'}


def privacy(h, ident):
    name = PRIVACY[ident]
    try: mail = (STATE / 'contact-email.txt').read_text().strip()
    except OSError: mail = ''
    body = ('<main><h1>%s Privacy Policy</h1><p class="note">Last updated: December 23, 2026</p>'
            '<p class="desc">%s does not collect, store or share any personal information.</p>'
            '<ul><li>No account or sign-in.</li><li>No ads and no analytics.</li><li>No purchases.</li>'
            '<li>The Google Play version works offline and sends nothing over the internet.</li><li>The version from ZachsApps.org checks this site for newer builds when it starts. It sends no personal information.</li></ul>'
            '<p>Your settings, records, coins and saved courses are kept on your device. If you have Android backup turned on, '
            'your phone may include them in your own backup. Clearing the app’s storage or uninstalling the app removes them from the device.</p>'
            '<p>Race photos you choose to save go to your device’s Pictures folder and nowhere else.</p>'
            '<h2>Questions</h2><p>%s</p></main>') % (esc(name), esc(name),
            ('Email <a href="mailto:%s">%s</a>.' % (esc(mail), esc(mail))) if mail else 'Contact Zach’s Apps through zachsapps.org.')
    title = name + ' Privacy Policy · Zach’s Apps'
    return h.response(200, _shell(title, meta(title, name + ' does not collect any personal information.', SHARE, ORIGIN + '/privacy/' + ident), body),
                      'text/html; charset=utf-8', {'Content-Security-Policy': PAGE_CSP})


'''
s=s.replace(A,F+A).replace(B,"    if path.startswith('/privacy/') and path[9:].strip('/') in PRIVACY:\n        privacy(h, path[9:].strip('/')); return True\n"+B)
compile(s,p,'exec'); open(p,'w',encoding='utf-8').write(s); print('patched')
PYEOF
cp "$MP/pages.py" "$W/pages.py" && python3 "$W/patch.py" "$W/pages.py" || die "The site's code isn't what I expected. Nothing was changed. Send Claude a screenshot of this screen."
cp "$W/pages.py" "$MP/pages.py.new" && chown --reference="$MP/pages.py" "$MP/pages.py.new" && chmod --reference="$MP/pages.py" "$MP/pages.py.new" && mv "$MP/pages.py.new" "$MP/pages.py" || rollback
save_mail || rollback

say "4. Rebuilding the market (a few minutes)"
docker tag "$IMG" "$OLDIMG" && echo "  old version kept as $OLDIMG"
REBUILT=1
( cd "$CWD" && $DC -p "$PROJ" $FARGS build "$SVC" ) > "$W/build.log" 2>&1 || { tail -15 "$W/build.log"; rollback; }
( cd "$CWD" && $DC -p "$PROJ" $FARGS up -d "$SVC" ) > "$W/up.log" 2>&1 || { tail -15 "$W/up.log"; rollback; }
C=$(docker ps --format '{{.Names}}' | grep -- '-market-1$' | head -1)
docker exec "$C" grep -q "def privacy(" /app/pages.py && echo "  running the new code" || { echo "  the rebuilt market doesn't have the new code"; rollback; }

say "5. Checking the site"
ok=0
for i in $(seq 1 20); do sleep 3
  home=$(curl -s -o /dev/null -w '%{http_code}' https://zachsapps.org/)
  admin=$(curl -s -o /dev/null -w '%{http_code}' https://zachsapps.org/admin)
  album=$(curl -s 'https://zachsapps.org/api/arcade?play=1' | python3 -c 'import json,sys;print(len(json.load(sys.stdin)["games"]))' 2>/dev/null)
  page=$(curl -s "$URL" | grep -cF "$MAIL")
  if [ "$home" = 200 ] && [ "$admin" = 200 ] && [ "${page:-0}" -ge 1 ] && [ "${album:-0}" -ge 3 ]; then ok=1; break; fi
done
[ $ok = 1 ] || { echo "  homepage: $home, admin: $admin, games in album: ${album:-none}, privacy page: ${page:-0}"; docker logs --tail 15 "$C" 2>&1; rollback; }
echo "  homepage OK, admin OK, album shows $album games"
rm -rf "$W"
say "Done! PRIVACY PAGE: OK"
echo "  $URL"
echo "Backup kept at $BK (old market image: $OLDIMG)."
