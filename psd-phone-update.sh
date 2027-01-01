#!/data/data/com.termux/files/usr/bin/bash
# Run in Termux on the phone: finds the downloaded Puget Sound Derby.apk, sends it to the ZachsApps.org server and publishes it.
WANT=f2bed008e8f2225d971286d43a114369ea2c1ad3ca4cd57a7cf075a4071a82c7; SIZE=107959106; H=root@164.92.86.252
SCRIPT=https://raw.githubusercontent.com/PNW326/pnw326.github.io/d3057ef5c5e0b6faca17a357955d14366740fcc3/market-psd-app-update.sh
# the St. Helens, Olympics and tuna leaderboards: skips itself if they are already on the site
BOARDS=https://raw.githubusercontent.com/PNW326/pnw326.github.io/a53ae24c687fa3c697d49fae0e73aeb6fb8b506f/market-mountain-boards-update.sh
SD=${SD:-/sdcard}; KEYP=${KEYP:-$HOME/.ssh/zm}; O="-i $KEYP -o ServerAliveInterval=30"
if ! ls "$SD/Download/" >/dev/null 2>&1; then
  echo "Android will ask to let Termux see your files. Tap ALLOW."; termux-setup-storage
  for i in $(seq 45); do ls "$SD/Download/" >/dev/null 2>&1 && break; sleep 2; done
fi
ls "$SD/Download/" >/dev/null 2>&1 || { echo "Termux still can't see your Downloads. Allow it, then run the same paste again."; exit 1; }
echo "Looking for the app file..."
F=""; while IFS= read -r f; do [ "$(sha256sum "$f" | cut -d' ' -f1)" = "$WANT" ] && { F=$f; break; }; done < <(find "$SD/Download/" "$SD/Documents/" -maxdepth 4 -type f -size ${SIZE}c 2>/dev/null)
[ -n "$F" ] || { echo; echo "I didn't find the newest Puget Sound Derby.apk in your Downloads."; echo "Tap the newest one in the Claude chat to download it, then run the same paste again."; exit 1; }
echo "Found it: $F"; echo "Sending it to your server (106 MB)..."
scp $O "$F" "$H:/root/psd-app.apk" || { echo "The upload stopped. Run the same paste again."; exit 1; }
ssh -t $O "$H" "curl -fsSL $SCRIPT -o /root/x.sh && bash /root/x.sh /root/psd-app.apk && curl -fsSL $BOARDS -o /root/y.sh && bash /root/y.sh"
