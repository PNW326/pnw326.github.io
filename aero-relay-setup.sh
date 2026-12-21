#!/bin/bash
# ZachsApps.org: online relay for Aero Knockout (a TURN server, so two phones can always reach each other).
# Installs coturn, limits it to small game traffic, and opens its ports. Safe to run again.
# Run as root:  curl -fsSL https://pnw326.github.io/aero-relay-setup.sh | bash
set -uo pipefail
say(){ printf '\n\033[1;36m== %s\033[0m\n' "$*"; }
die(){ printf '\n\033[1;31m%s\033[0m\n' "$*"; exit 1; }
[ "$(id -u)" = 0 ] || die "Run as root."

say "1. Installing the relay (coturn)"
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq >/dev/null 2>&1; apt-get install -y -qq coturn >/dev/null 2>&1 || die "Couldn't install coturn. Nothing else was changed."
[ -f /etc/turnserver.conf.before-aero ] || cp /etc/turnserver.conf /etc/turnserver.conf.before-aero 2>/dev/null || true

say "2. Settings: game traffic only, small and capped"
cat > /etc/turnserver.conf <<'CONF'
# Aero Knockout relay. Game messages are tiny, so every session is capped low.
listening-port=3478
fingerprint
lt-cred-mech
user=aeroko:4fLThKjmd2s0SFYc2kJIx1
realm=zachsapps.org
min-port=49160
max-port=49260
total-quota=60
user-quota=60
max-bps=96000
stale-nonce=600
no-multicast-peers
no-cli
no-tls
no-dtls
no-tcp-relay
# never relay into this server or any private network
denied-peer-ip=0.0.0.0-0.255.255.255
denied-peer-ip=10.0.0.0-10.255.255.255
denied-peer-ip=100.64.0.0-100.127.255.255
denied-peer-ip=127.0.0.0-127.255.255.255
denied-peer-ip=169.254.0.0-169.254.255.255
denied-peer-ip=172.16.0.0-172.31.255.255
denied-peer-ip=192.168.0.0-192.168.255.255
denied-peer-ip=::1
denied-peer-ip=fc00::-fdff:ffff:ffff:ffff:ffff:ffff:ffff:ffff
denied-peer-ip=fe80::-febf:ffff:ffff:ffff:ffff:ffff:ffff:ffff
log-file=/var/log/turnserver.log
simple-log
CONF
ME=$(curl -fsS -4 https://api.ipify.org 2>/dev/null || true)
[ -n "$ME" ] && printf 'denied-peer-ip=%s\n' "$ME" >> /etc/turnserver.conf
if [ -f /etc/default/coturn ]; then sed -i 's/^#*\s*TURNSERVER_ENABLED=.*/TURNSERVER_ENABLED=1/' /etc/default/coturn; grep -q '^TURNSERVER_ENABLED=1' /etc/default/coturn || echo TURNSERVER_ENABLED=1 >> /etc/default/coturn; fi

say "3. Opening the relay's ports"
if command -v ufw >/dev/null 2>&1 && ufw status 2>/dev/null | grep -q "Status: active"; then
  ufw allow 3478/udp >/dev/null; ufw allow 3478/tcp >/dev/null; ufw allow 49160:49260/udp >/dev/null; echo "  firewall: opened 3478 and 49160-49260"
else echo "  no active ufw firewall on this server"; fi

say "4. Starting it"
systemctl enable coturn >/dev/null 2>&1; systemctl restart coturn
sleep 3
if systemctl is-active --quiet coturn && ss -lun | grep -q ':3478 '; then
  printf '\n\033[1;32mThe Aero Knockout relay is running. Online fights will use it when two phones can'"'"'t connect directly.\033[0m\n'
  echo "If DigitalOcean has a Cloud Firewall on this droplet, also allow UDP 3478 and UDP 49160-49260 there."
else
  tail -20 /var/log/turnserver.log 2>/dev/null; die "The relay didn't start. Send Claude a screenshot of this screen."
fi
