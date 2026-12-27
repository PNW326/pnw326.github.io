"use strict";
/* the installable web app: keeps the game on the phone, and shows how to add it to the home screen */
(()=>{if('serviceWorker'in navigator)addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
 try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch(e){}
 const app=matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches||navigator.standalone;if(app)return;
 const b=document.createElement('div');b.id='addT';b.innerHTML='<span></span><button aria-label="Close">✕</button>';const t=b.firstChild;let ask=null;
 const c=document.createElement('style');c.textContent='#addT{position:absolute;z-index:30;left:50%;bottom:10px;transform:translateX(-50%);display:none;align-items:center;gap:10px;width:max-content;max-width:94vw;background:#f4f1e8;color:#10231a;border:3px solid #000;border-radius:12px;padding:8px 8px 8px 13px;font:600 14.5px/1.3 "Helvetica Neue",Arial,sans-serif}#addT button{border:0;background:#0002;border-radius:8px;min-width:38px;height:38px;font-size:15px;color:inherit}#addT u{font-weight:800;text-decoration:none;color:#0b6b3a}@media(orientation:landscape){#addT{left:10px;transform:none;max-width:50vw}}';document.head.appendChild(c);
 const show=h=>{t.innerHTML=h;b.style.display='flex'};b.lastChild.onclick=e=>{e.stopPropagation();b.remove()};document.getElementById('title').appendChild(b);
 if(IOS)show('Install it: tap <u>Share</u> <svg width="15" height="18" viewBox="0 0 15 18" style="vertical-align:-3px" fill="none" stroke="#0b6b3a" stroke-width="1.8"><path d="M7.500 11V1.500M4 4.800l3.500-3.500L11 4.800M4 7H1.500v9.500h12V7H11"/></svg>, then <u>Add to Home Screen</u>');
 addEventListener('beforeinstallprompt',e=>{e.preventDefault();ask=e;show('<u>Tap here to install the game</u>');t.onclick=()=>{ask.prompt();b.remove()}});addEventListener('appinstalled',()=>b.remove())})();
