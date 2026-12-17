#!/bin/bash
# Read-only, part 2: how market-plus publishes a game. Changes nothing.
MD=/home/marketdeploy/Zachs_App_Market_HTTPS_Ready; MP="$MD/market-plus"
cd "$MD" || exit 1
echo "== market-plus files"; find "$MP" -maxdepth 2 -not -path '*/node_modules*' | sed "s#$MD/##" | head -40
echo; echo "== state files"; for f in "$MP"/state/*.json; do echo "-- $f $(wc -c <"$f") bytes"; head -c 700 "$f" | tr -s ' '; echo; done
echo; echo "== how the server uses them"
grep -n -o -E ".{0,60}(market-plus|releases\.json|asset-manifest|catalog|state/)[^;]{0,80}" server.mjs | head -20
echo; echo "== scripts"; ls "$MP"/*.sh "$MP"/*.mjs "$MP"/*.js "$MP"/package.json 2>/dev/null; grep -A8 '"scripts"' "$MP/package.json" 2>/dev/null
echo; echo "== docker"; docker ps --format '{{.Names}}  {{.Image}}  {{.Status}}'
echo; echo "Screenshot everything above for Claude."
