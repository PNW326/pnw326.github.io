const CACHE='aero-arena-v98';
const CORE=["./", "./index.html", "./manifest.json", "./peerjs.min.js", "./img/atlas0.webp", "./img/atlas1.webp", "./img/atlas10.webp", "./img/atlas11.webp", "./img/atlas12.webp", "./img/atlas2.webp", "./img/atlas3.webp", "./img/atlas4.webp", "./img/atlas5.webp", "./img/atlas6.webp", "./img/atlas7.webp", "./img/atlas8.webp", "./img/atlas9.webp", "./img/nc67.webp", "./img/nc79.webp", "./img/bg.webp", "./img/bg_bay.webp", "./img/bg_brk.webp", "./img/bg_class.webp", "./img/bg_dark.webp", "./img/bg_dock.webp", "./img/bg_doors.webp", "./img/bg_elev.webp", "./img/bg_foot.webp", "./img/bg_gift.webp", "./img/bg_hangar.webp", "./img/bg_ice.webp", "./img/bg_insp.webp", "./img/bg_jet.webp", "./img/bg_lost.webp", "./img/bg_lot.webp", "./img/bg_maze.webp", "./img/bg_night.webp", "./img/bg_obst.webp", "./img/bg_paint.webp", "./img/bg_pay.webp", "./img/bg_ramp.webp", "./img/bg_roof.webp", "./img/bg_rwy.webp", "./img/bg_storm.webp", "./img/bghi.webp", "./img/bnwar.webp", "./img/boss.mp3", "./img/break.mp3", "./img/chip.mp3", "./img/clockin.mp3", "./img/crowd.webp", "./img/holiday.mp3", "./img/apple-touch-icon.png", "./img/zbd/crz_closed.webp", "./img/zbd/crz_crack.webp", "./img/zbd/crz_open.webp", "./img/zbd/crz_coins.webp", "./img/skins/gfork.webp", "./img/cards/arcf.webp", "./img/cards/quake.webp", "./img/cards/ncrew.webp", "./img/cards/phx.webp", "./img/cards/rcr.webp", "./img/cards/sfcap.webp", "./img/cards/shld.webp", "./img/cards/spark.webp", "./img/cards/stech.webp", "./img/cards/tsa.webp", "./img/skins/gfork_card.webp", "./img/skins/hload.webp", "./img/skins/hload_card.webp", "./img/skins/nninja.webp", "./img/skins/nninja_card.webp", "./img/icon-192.png", "./img/icon-512.png", "./img/loading.webp", "./img/logo.webp", "./img/logox.webp", "./img/nightshift.mp3", "./img/poster.webp", "./img/title.mp4"];


self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== location.origin) return;
  e.respondWith(
    caches.match(e.request).then(cached => {
      const fetched = fetch(e.request).then(res => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then(c => c.put(e.request, copy));
        }
        return res;
      }).catch(() => cached);
      return cached || fetched;
    })
  );
});
