/* Aero Fighter X, Android app and browser version: stands in for the web version's live room and picture saving.
   Rooms connect two phones directly (PeerJS), through the ZachsApps.org relay when they can't reach each other. */
'use strict';
window.AFX_APP = true;
const AFX_WEB = !window.AndroidApp;
(() => {
  const ICE = { iceServers: [{ urls: ['turn:zachsapps.org:3478?transport=udp', 'turn:zachsapps.org:3478?transport=tcp'], username: 'aeroko', credential: '4fLThKjmd2s0SFYc2kJIx1' }, { urls: 'stun:zachsapps.org:3478' }, { urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }] };
  const fail = code => Object.assign(new Error(code), { code });
  function join(name) {
    const host = !!window.__afxHost, hid = 'zachsapps-afx-v1-' + name;
    return new Promise((ok, no) => {
      if (!window.Peer) { no(fail('upstream_error')); return; }
      const opts = Object.assign({ config: ICE, debug: 0 }, window.PEER_OPTS || {}), P = host ? new Peer(hid, opts) : new Peer(opts);
      const me = Math.random().toString(36).slice(2, 14), hs = new Set(), es = new Set();
      let conn = null, other = null, mine = {}, seq = 0, got = 0, timer = 0, done = false, over = false, heard = 0, list = Object.freeze([]);
      const rec = (peer, presence) => Object.freeze({ peer, by: null, isMe: peer === me, sameTab: peer === me, kind: 'viewer', guest: false, presence: Object.freeze(presence), updatedAt: Date.now() });
      const fire = () => { list = Object.freeze([rec(me, { ...mine })].concat(other ? [rec(other.id, other.p)] : [])); hs.forEach(h => { try { h({ peers: list, joined: [], left: [], updated: [] }); } catch (e) { console.error(e); } }); };
      const send = () => { timer = 0; if (conn && conn.open) try { conn.send({ q: ++seq, id: me, p: mine }); } catch (e) { } };
      const drop = () => { if (other) { other = null; got = 0; conn = null; fire(); } };
      const end = () => { if (over) return; over = true; clearInterval(beat); clearTimeout(limit); try { P.destroy(); } catch (e) { } };
      const beat = setInterval(() => { send(); if (other && performance.now() - heard > 9000) { try { conn.close(); } catch (e) { } drop(); } }, 1000);
      const limit = setTimeout(() => { if (!done) { end(); no(fail('upstream_error')); } }, 15000);
      const room = {
        name,
        presence(p) { for (const k in p) if (p[k] === null) delete mine[k]; else mine[k] = p[k]; if (!timer) timer = setTimeout(send, 14); return Promise.resolve(); },
        peers: () => list, connected: () => !!(conn && conn.open),
        onPeers(h, e) { hs.add(h); if (e) es.add(e); setTimeout(fire, 0); return () => { hs.delete(h); es.delete(e); }; },
        leave() { end(); return Promise.resolve(); }
      };
      const use = c => {
        if (conn && conn.open && conn !== c) { c.on('open', () => c.close()); return; }
        conn = c;
        c.on('open', () => { heard = performance.now(); send(); if (!done) { done = true; clearTimeout(limit); ok(room); } });
        c.on('data', m => { if (conn !== c || !m || typeof m !== 'object' || typeof m.id !== 'string' || !m.p || typeof m.p !== 'object') return; heard = performance.now(); if (other && other.id === m.id && !(m.q > got)) return; got = +m.q || 0; other = { id: m.id, p: m.p }; fire(); });
        c.on('close', () => { if (conn === c) drop(); });
      };
      P.on('open', () => { if (host) { done = true; clearTimeout(limit); ok(room); } else use(P.connect(hid, { reliable: false, serialization: 'json' })); });
      P.on('connection', c => { if (host) use(c); });
      P.on('disconnected', () => { if (!over) try { P.reconnect(); } catch (e) { } });
      P.on('error', e => { if (done) return; clearTimeout(limit); end(); no(fail(e && e.type === 'peer-unavailable' ? 'no_room' : 'upstream_error')); });
    });
  }
  const downloads = { async save({ filename, data }) { if (AFX_WEB) { const u = URL.createObjectURL(data), l = document.createElement('a'); l.href = u; l.download = filename; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 8000); return; } const b64 = await new Promise((r, x) => { const f = new FileReader(); f.onload = () => r(String(f.result).split(',')[1]); f.onerror = x; f.readAsDataURL(data); }); if (window.AndroidPhoto.save(b64, filename) !== 'ok') throw fail('save_failed'); } };
  window.claude = { use: async n => n === 'room' ? { join } : n === 'downloads' && (window.AndroidPhoto || AFX_WEB) ? downloads : null };
  addEventListener('DOMContentLoaded', () => {
    const x = document.getElementById('xTitle'); if (x && AFX_WEB) { x.href = 'https://zachsapps.org/'; x.removeAttribute('target'); } else if (x) { x.removeAttribute('href'); x.setAttribute('role', 'button'); x.tabIndex = 0; x.setAttribute('aria-label', 'Close the game'); x.onclick = e => { e.preventDefault(); if (window.AndroidApp) AndroidApp.exit(); }; }
    const s = document.createElement('style'); s.textContent = AFX_WEB ? '#recapShare{display:none!important}' : '#fsBtn{display:none!important}#recapShare{display:none!important}'; document.head.appendChild(s);
    const f = document.getElementById('full'); if (!AFX_WEB && f && f.closest('.optionsRow')) f.closest('.optionsRow').style.display = 'none';
    const h = document.getElementById('onHint'), w = document.getElementById('onWeb');
    if (h) h.textContent = 'App players and browser players can fight each other. Give your friend the room code.';
    if (w) w.innerHTML = AFX_WEB ? 'On Android? The free app is at <a href="https://zachsapps.org/games/aero-fighter-x">ZachsApps.org</a>.' : 'Friend without the app? They can play in a browser at <b>pnw326.github.io/play/aero-fighter-x</b>';
    // a link like …/aero-fighter-x/?room=ABCD opens straight into that room
    const code = AFX_WEB && (new URLSearchParams(location.search).get('room') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
    if (code && code.length === 4) setTimeout(() => { const p = document.getElementById('pressStart'), o = document.getElementById('onlineBtn'), i = document.getElementById('onIn'); if (p) p.click(); setTimeout(() => { if (o) o.click(); if (i) i.value = code; }, 500); }, 1200);
  });
})();
