#!/bin/bash
# Puts the ZachsApps.org market back exactly as it was before Aero Knockout was added.
set -uo pipefail
MD=/home/marketdeploy/Zachs_App_Market_HTTPS_Ready
BK=$(ls -d /root/aero-knockout-backup-* 2>/dev/null | sort | tail -1); [ -n "$BK" ] || { echo "No backup found."; exit 1; }
C=$(docker ps -a --format '{{.Names}}' | grep -- '-market-1$' | head -1)
IMG=$(docker inspect "$C" --format '{{.Config.Image}}')
PROJ=$(docker inspect "$C" --format '{{index .Config.Labels "com.docker.compose.project"}}')
SVC=$(docker inspect "$C" --format '{{index .Config.Labels "com.docker.compose.service"}}')
CWD=$(docker inspect "$C" --format '{{index .Config.Labels "com.docker.compose.project.working_dir"}}')
CFS=$(docker inspect "$C" --format '{{index .Config.Labels "com.docker.compose.project.config_files"}}')
DC="docker compose"; $DC version >/dev/null 2>&1 || DC="docker-compose"
FARGS=""; IFS=',' read -ra CF <<< "$CFS"; for f in "${CF[@]}"; do FARGS="$FARGS -f $f"; done
echo "Restoring files from $BK"
tar -xzf "$BK/market.tgz" -C "$MD"
rm -f "$MD"/market-plus/state/apks/06dd239bdf9b2db1b37fcae1c83095306de87ccce71c6070a3c8e7ff5400a45b.apk
find "$MD" -name 'aero-knockout-cover.jpg' -delete; find "$MD/market-plus/web" -name 'aero-knockout.mp4' -delete
docker tag "${IMG%%:*}:before-aero-knockout" "$IMG" && echo "Old market version back"
( cd "$CWD" && $DC -p "$PROJ" $FARGS up -d --no-build "$SVC" )
sleep 10; echo "Homepage: $(curl -s -o /dev/null -w '%{http_code}' https://zachsapps.org/)  Album: $(curl -s -o /dev/null -w '%{http_code}' https://zachsapps.org/api/arcade)"
