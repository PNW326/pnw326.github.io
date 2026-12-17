#!/bin/bash
# Read-only, part 4: where the market keeps its APKs, and why it stopped. Changes nothing.
MD=/home/marketdeploy/Zachs_App_Market_HTTPS_Ready
C=$(docker ps --format '{{.Names}}' | grep -- '-market-1$' | head -1)
echo "== Big files (APKs) on the server"; find "$MD" /root -xdev -size +20M -printf '%s  %p\n' 2>/dev/null | sed "s#$MD/##" | head -20
echo; echo "== private-apks"; ls -la "$MD/private-apks" 2>&1 | head
echo; echo "== Folders the market container uses"
docker inspect "$C" --format '{{range .Mounts}}{{.Source}} -> {{.Destination}} {{if .RW}}rw{{else}}ro{{end}}{{"\n"}}{{end}}' | sed "s#$MD/##"
echo "== What it runs"; docker inspect "$C" --format '{{.Config.Cmd}} {{.Config.Entrypoint}} workdir={{.Config.WorkingDir}}'
echo; echo "== Errors from the failed start (last 30 min)"
docker logs --since 30m "$C" 2>&1 | grep -i -E "error|exception|traceback|mismatch|missing|refus|denied" | cut -c1-220 | tail -15
echo; echo "Screenshot everything above for Claude."
