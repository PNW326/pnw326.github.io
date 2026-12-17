#!/bin/bash
# Read-only, part 3: how the market-plus admin page adds games. Changes nothing.
MP=/home/marketdeploy/Zachs_App_Market_HTTPS_Ready/market-plus
echo "== README"; sed 's/[[:space:]]\+/ /g' "$MP/README.txt" | grep -v '^ *$' | cut -c1-160 | head -45
echo; echo "== Admin page buttons and sections"
grep -o -i -E '<(button|h[1-3]|label|summary)[^>]*>[^<]{1,60}' "$MP/web/admin.html" | sed 's/<[^>]*>//' | tr '\n' '|' | cut -c1-900; echo
echo; echo "== Admin actions"
grep -o -E "fetch\(['\`\"][^'\`\"]{1,60}" "$MP/web/admin.js" | sort -u | head -20
grep -o -E "/api/[a-zA-Z0-9/_-]{1,40}" "$MP/server.py" | sort -u | head -25
echo; echo "Screenshot everything above for Claude."
echo; echo "== Where market-plus lists its games"
grep -n -E "AeroArenaRoyale|allowed|GAMES|games *=" "$MP"/*.py 2>/dev/null | cut -c1-200 | head -30
echo; echo "Screenshot everything above for Claude (scroll up for the start)."
