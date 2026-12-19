#!/bin/bash
# ZachsApps.org: makes the 30-minute auto-sync cover every game on the site,
# then runs it once and shows what it published.
# Changes only /etc/zachsapps/autosync.conf (backed up first). It doesn't change
# who can download what, and it never makes a GitHub repo public.
# Run as root:  bash market-autosync-games.sh        (safe to run again)
set -uo pipefail
CONF=/etc/zachsapps/autosync.conf; KEYF=/etc/zachsapps/github-read.key; BIN=/usr/local/bin/zachsapps-autosync
LOG=/var/log/zachsapps-autosync.log
say(){ printf '\n\033[1;36m== %s\033[0m\n' "$*"; }
die(){ printf '\n\033[1;31m%s\033[0m\n' "$*"; exit 1; }
[ "$(id -u)" = 0 ] || die "Run as root."
[ -x "$BIN" ] && [ -s "$KEYF" ] || die "The auto-sync isn't installed yet (run market-autosync-setup.sh first). Nothing was changed."

# GitHub repo | APK name in its releases | game file name in the market
WANT='PNW326/aero-controls-knockout|SuperAeroBowl.apk|SuperAeroBowl.apk
PNW326/aero-arena-royale|AeroArenaRoyale.apk|AeroArenaRoyale.apk
PNW326/legend-of-zippy|LegendOfZippy.apk|LegendOfZippy.apk
PNW326/aero-controls-knockout|AeroControlsKnockoutRetro.apk|AeroKnockout.apk
PNW326/aero-controls-knockout|HomeRunDerby.apk|AndrewSHomerunDerby.apk
PNW326/aero-controls-knockout|GolfWithMark.apk|GolfWithMark.apk
PNW326/aero-controls-knockout|JamminWithDan.apk|JamminWithDan.apk
PNW326/aero-controls-knockout|ForkliftShift.apk|ForkliftShift.apk
PNW326/aero-controls-knockout|HitOrMiss.apk|HitOrMiss.apk'

say "1. Games on the market right now"
C=$(docker ps --format '{{.Names}}' | grep -- '-market-1$' | head -1); [ -n "$C" ] || die "The market isn't running. Nothing was changed."
HAVE=$(docker exec "$C" python3 -c 'import sys;sys.path.insert(0,"/app");from common import load;print("\n".join(sorted(load())))' 2>/dev/null) || die "Couldn't read the market's game list. Nothing was changed."
printf '%s\n' "$HAVE" | sed 's/^/  /'

say "2. Updating the auto-sync list"
mkdir -p /root/market-backups; [ -f "$CONF" ] && cp -p "$CONF" "/root/market-backups/autosync.conf.$(date +%Y%m%d%H%M%S)"
NEW=$(mktemp); { echo "# GitHub repo | APK name in its releases | game file name in the market"; printf '%s\n' "$WANT"; } > "$NEW"
# keep any other lines already there for games not listed above
if [ -f "$CONF" ]; then
  grep -v '^\s*#' "$CONF" | while IFS='|' read -r r a g; do
    [ -n "${g:-}" ] || continue
    printf '%s\n' "$WANT" | cut -d'|' -f3 | grep -qx "$g" || echo "$r|$a|$g"
  done >> "$NEW"
fi
install -m 600 "$NEW" "$CONF"; rm -f "$NEW"
grep -v '^\s*#' "$CONF" | while IFS='|' read -r r a g; do
  [ -n "${g:-}" ] || continue
  if printf '%s\n' "$HAVE" | grep -qx "$g"; then echo "  $g  <-  $r ($a)"
  else echo "  $g  <-  $r ($a)   NOT on the market yet: add it on the admin page once"; fi
done

say "3. Can the read-only key see each repo?"
KEY=$(cat "$KEYF")
for r in $(grep -v '^\s*#' "$CONF" | cut -d'|' -f1 | sort -u); do
  if curl -fsS -o /dev/null -H "Authorization: Bearer $KEY" "https://api.github.com/repos/$r"; then echo "  yes: $r"
  else echo "  NO:  $r   (add it to the key's repositories on GitHub, or that game won't update)"; fi
done
unset KEY

say "4. Running the sync now (a minute or two)"
$BIN 2>&1 | tee -a "$LOG"
say "Done"
echo "Lines that say PUBLISHED went live. 'already up to date' means the site has that build."
echo "From now on, new builds on GitHub reach zachsapps.org within 30 minutes."
