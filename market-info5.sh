#!/bin/bash
# Read-only: shows how the 30-minute game sync works, with every key hidden. Changes nothing.
MD=/home/marketdeploy/Zachs_App_Market_HTTPS_Ready
mask(){ sed -E 's/(github_pat_|ghp_|gho_)[A-Za-z0-9_]+/\1***HIDDEN***/g'; }
echo "== crontab (root)"; crontab -l 2>/dev/null | mask
for u in marketdeploy; do echo "== crontab ($u)"; crontab -u $u -l 2>/dev/null | mask; done
echo "== /etc/cron.d"; grep -rl . /etc/cron.d 2>/dev/null | while read f; do grep -H -v '^#' "$f" | mask; done
echo "== /etc/zachsapps"; ls -la /etc/zachsapps 2>/dev/null
for f in /etc/zachsapps/*.conf; do [ -f "$f" ] && { echo "== $f"; mask < "$f"; }; done
for f in "$MD/sync.sh" $(find / -xdev -name sync.sh -path '*zach*' 2>/dev/null | head -3); do [ -f "$f" ] && { echo "== $f ($(stat -c '%U %a' "$f"))"; mask < "$f"; }; done | awk '!seen[$0]++'
echo "== recent sync log"; ls -t /var/log/*sync* /root/*sync*log* 2>/dev/null | head -3; for f in $(ls -t /var/log/*sync* 2>/dev/null | head -1); do tail -5 "$f" | mask; done
