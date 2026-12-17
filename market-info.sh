#!/bin/bash
# Read-only: shows how the ZachsApps.org market lists its games, so Claude can add one.
# Changes nothing. Run as root:  bash market-info.sh
MD=/home/marketdeploy/Zachs_App_Market_HTTPS_Ready
[ -d "$MD" ] || { echo "Can't find $MD"; exit 1; }
echo "== Files in the market folder"
ls -la "$MD" "$MD/private-apks" 2>/dev/null
echo; echo "== Where the games are listed"
grep -rIl --exclude-dir=node_modules --exclude-dir=private-apks --exclude-dir=.git -e 'LegendOfZippy' "$MD" 2>/dev/null | while read -r f; do
  echo; echo "---- $f"
  grep -n -B3 -A12 'LegendOfZippy' "$f" | cut -c1-300 | head -80
done
echo; echo "== Allowed downloads"
grep -n 'allowedNames' "$MD/server.mjs" | cut -c1-400
echo; echo "Copy everything above and send it to Claude."
