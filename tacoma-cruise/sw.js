/* the game is not here any more: clear its saved files. The player's progress is kept apart from these and is not touched */
self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('tacoma-cruise'))await caches.delete(k);await self.clients.claim();await self.registration.unregister()})()));
