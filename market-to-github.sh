#!/bin/bash
# Copies the ZachsApps.org market's CODE (no APKs, no passwords, no saved state)
# into a PRIVATE GitHub repo so Claude can work on it. Changes nothing on the site.
# Run as root:  bash market-to-github.sh
set -uo pipefail
MD=/home/marketdeploy/Zachs_App_Market_HTTPS_Ready
REPO=${REPO:-PNW326/zachs-market}
die(){ printf '\n\033[1;31m%s\033[0m\n' "$*"; exit 1; }
[ -d "$MD" ] || die "Can't find $MD"
echo "Paste the GitHub key for $REPO (it won't show), then press Enter:"
read -rs KEY; KEY=$(printf '%s' "$KEY" | tr -d '[:space:]'); echo
case "$KEY" in github_pat_*|ghp_*) ;; *) die "That doesn't look like a GitHub key.";; esac
priv=$(curl -fsS -H "Authorization: Bearer $KEY" "https://api.github.com/repos/$REPO" | python3 -I -c 'import json,sys;print(json.load(sys.stdin).get("private"))') || die "GitHub didn't accept the key for $REPO."
[ "$priv" = "True" ] || die "$REPO must be PRIVATE. Nothing was uploaded."
W=$(mktemp -d); mkdir "$W/m"
# code only: skip APKs, zips, saved state (passwords, sessions), secrets, big media and backups
rsync -a --exclude '.git' --exclude 'node_modules' --exclude 'private-apks' --exclude '*.apk' --exclude '*.aab' --exclude '*.zip' \
  --exclude 'state' --exclude '.env' --exclude '*.env' --exclude '*.pem' --exclude '*.key' --exclude 'caddy_data' --exclude 'caddy_config' \
  --exclude '*.mp3' --exclude '*.mp4' --exclude '*.backup*' --exclude '*-backup*' --exclude '*.before-*' --exclude '*.jks' \
  --max-size=5m "$MD/" "$W/m/" || die "Copy failed."
if grep -rIl -E "github_pat_|ghp_[A-Za-z0-9]{20}|BEGIN (RSA|OPENSSH|EC) PRIVATE" "$W/m" >/dev/null 2>&1; then
  grep -rIl -E "github_pat_|ghp_[A-Za-z0-9]{20}|BEGIN (RSA|OPENSSH|EC) PRIVATE" "$W/m"; die "Those files look like they hold a key. Nothing was uploaded; send Claude a screenshot."
fi
cd "$W/m" && git init -q -b main && git add -A && git -c user.name="ZachsApps droplet" -c user.email="droplet@zachsapps.org" commit -qm "Market code from the droplet ($(date +%F))"
git push -q "https://x-access-token:$KEY@github.com/$REPO.git" main 2>&1 | sed "s/$KEY/***/g" || die "Push failed."
echo; echo "Done: $(git ls-files | wc -l) files uploaded to $REPO (code only)."
cd /; rm -rf "$W"; unset KEY
