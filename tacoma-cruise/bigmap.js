"use strict";
/* the big map: pinch, drag, double tap or + and − to zoom. Tap a dot, or any street, to get directions there. */
const BM={z:1,x:W/2,y:H/2,P:new Map(),pick:null,max:16,raf:0};
(()=>{const c=$('bigmap'),g=c.getContext('2d'),K0=c.width/W,CW=c.width,CH=c.height;
 const box=el('div','','<div id="bmB"><button aria-label="Zoom in">+</button><button aria-label="Zoom out">−</button><button aria-label="My car">◎</button></div><div id="bmP"><span></span><button class="btn green sm">GO</button></div>');box.id='bmW';c.parentNode.insertBefore(box,c);box.prepend(c);
 const css=document.createElement('style');css.textContent='#bmW{position:relative;align-self:start;min-width:0}#bigmap{touch-action:none;cursor:grab}#bmB{position:sticky;float:right;top:8px;height:0;margin-right:10px;z-index:2}#bmB button{display:block;width:44px;height:44px;margin-bottom:6px;border-radius:11px;border:2px solid #000;background:#14231df2;color:#fff;font:700 24px/1 Helvetica,Arial,sans-serif;padding:0}#bmB button:active{background:#ffc531;color:#111}#bmP{position:absolute;display:none;align-items:center;gap:9px;transform:translate(-50%,-100%);background:#0c1511f5;border:2px solid #ffc531;border-radius:11px;padding:5px 6px 5px 11px;font-size:14px;line-height:1.15;font-weight:700;max-width:78%;width:max-content;z-index:3}#bmP.on{display:flex}#bmP .btn{flex:none;margin:0}';document.head.appendChild(css);
 // the buttons go first so they can stay in sight while the page scrolls
 box.prepend($('bmB'));c.style.display='block';
 const sc=()=>K0*BM.z,X=v=>(v/S+W/2-BM.x)*sc()+CW/2,Y=v=>(v/S+H/2-BM.y)*sc()+CH/2;
 const fit=()=>{BM.z=clamp(BM.z,1,BM.max);const hw=W/2/BM.z,hh=H/2/BM.z;BM.x=clamp(BM.x,hw,W-hw);BM.y=clamp(BM.y,hh,H-hh)};
 const HOT=[];
 function draw(){fit();const z=BM.z,k=sc(),hw=CW/2/k,hh=CH/2/k,big=Math.min(2.2,1+(z-1)*.14),F=clamp(CW/(c.clientWidth||CW),1,3.2);HOT.length=0;g.save();g.setTransform(1,0,0,1,0,0);g.fillStyle='#1e3a44';g.fillRect(0,0,CW,CH);
  const im=z>1.25&&MAPS.hi||MAPS.lo||miniImg,q=im.width/W;if(im.width)g.drawImage(im,(BM.x-hw)*q,(BM.y-hh)*q,hw*2*q,hh*2*q,0,0,CW,CH);
  const vis=(x,y,m)=>x>-m&&y>-m&&x<CW+m&&y<CH+m;
  if(z>3){const x0=(BM.x-W/2)*S,z0=(BM.y-H/2)*S,rx=hw*S,rz=hh*S,L=SEGS.filter(s=>s.k!==2&&Math.abs(s.mx-x0)<rx+s.len/2&&Math.abs(s.mz-z0)<rz+s.len/2);g.globalAlpha=clamp((z-3)/1.5,0,1);g.lineCap='round';
   for(const [col,e] of[['#20262b',3],['#dfe4e6',0]])for(const b of[0,1]){g.strokeStyle=e?col:b?'#ffd977':col;g.lineWidth=(b?13:7.5)/S*k+e;g.beginPath();for(const s of L)if(!!s.k==b){g.moveTo(X(s.x1),Y(s.z1));g.lineTo(X(s.x2),Y(s.z2))}g.stroke()}
   if(z>5){const N=new Map();for(const s of L){if(!s.nm)continue;const x=X(s.mx),y=Y(s.mz);if(!vis(x,y,-50))continue;const o=N.get(s.nm);const w=s.len*(s.k?2:1)-Math.hypot(x-CW/2,y-CH/2)*.05;if(!o||w>o[1])N.set(s.nm,[s,w])}
    g.font='bold '+Math.round(10*F)+'px Helvetica,Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=2.2*F;g.strokeStyle='#fff';g.fillStyle='#14181b';const put=[];
    for(const [s] of[...N.values()].sort((a,b)=>b[1]-a[1])){if(put.length>20)break;const x=X(s.mx),y=Y(s.mz);if(put.some(p=>Math.hypot(p[0]-x,p[1]-y)<46*F))continue;put.push([x,y]);let t=Math.atan2(s.z2-s.z1,s.x2-s.x1);if(t>Math.PI/2)t-=Math.PI;if(t<=-Math.PI/2)t+=Math.PI;g.save();g.translate(x,y);g.rotate(t);const n=shortName(s.nm);g.strokeText(n,0,0);g.fillText(n,0,0);g.restore()}}
   g.globalAlpha=1}
  if(route.pts&&!roam){g.beginPath();route.pts.forEach((p,i)=>i?g.lineTo(X(p.x),Y(p.z)):g.moveTo(X(p.x),Y(p.z)));g.strokeStyle='#2f9bff';g.lineWidth=5*big;g.lineJoin='round';g.stroke()}
  const taken=[],spot=(n,sub,wx_,wz_,kind,fill,r,line,go)=>{const x=X(wx_),y=Y(wz_);if(!vis(x,y,14))return;r*=big;g.beginPath();if(kind==='sq')g.rect(x-r,y-r,r*2,r*2);else if(kind==='home'){g.moveTo(x,y-r*1.5);g.lineTo(x+r*1.4,y-r*.2);g.lineTo(x+r,y-r*.2);g.lineTo(x+r,y+r);g.lineTo(x-r,y+r);g.lineTo(x-r,y-r*.2);g.lineTo(x-r*1.4,y-r*.2);g.closePath()}else g.arc(x,y,r,0,7);g.fillStyle=fill;g.fill();g.lineWidth=2;g.strokeStyle=line;g.stroke();HOT.push({n,sub,x,y,wx:go?go[0]:wx_,wz:go?go[1]:wz_,r});return[x,y+r+3]};
  const names=[],lab=(p,n,w)=>p&&names.push([p[0],p[1],n,w]);
  if(z>8)STO.forEach(s=>{if(s.big)return;lab(spot(s.n,'Store or restaurant',s.x,s.z,'dot','#c58bff',4,'#fff',[s.rx,s.rz]),s.n,0)});
  SHOPS.forEach(s=>spot(s.fix?'Repair shop':'Gas station',s.fix?'Fixes dents':'Fills the tank',s.x,s.z,'sq',s.fix?'#4aa3ff':'#e5484d',6,'#fff'));
  STO.forEach(s=>{if(s.c==='grocery'&&s.big)lab(spot(s.n,'Groceries',s.x,s.z,'dot','#35c75a',6,'#fff',[s.rx,s.rz]),s.n,1)});
  DT.forEach(d=>lab(spot(d.n,'Drive-through',d.x,d.z,'dot','#ff9a2e',5,'#fff'),d.n,1));
  REA.sale.forEach(q=>spot(q.a.n||'House for sale','For sale · $'+q.p,q.a.x,q.a.z,'home','#e5484d',6,'#fff'));st.own.h.forEach(q=>spot(q.n,'Your house',q.x,q.z,'home','#35c75a',9,'#fff'));
  LM.forEach(l=>{const f=st.found.includes(l.id);lab(spot(l.n,f?'Landmark, found':'Landmark',l.x,l.z,'dot',f?'#ffc531':'#fff',7,'#111'),l.n,2)});
  st.pins.forEach(p=>lab(spot(p.n,'Your pin',p.x,p.z,'dot','#4aa3ff',8,'#fff'),p.n,3));
  if(tgt.visible){g.beginPath();g.arc(X(tgt.position.x),Y(tgt.position.z),13*big,0,7);g.strokeStyle='#3dff9a';g.lineWidth=4;g.stroke()}
  if(z>2.6){g.font='bold '+Math.round(10.5*F)+'px Helvetica,Arial,sans-serif';g.textAlign='center';g.textBaseline='top';g.lineWidth=2.4*F;g.strokeStyle='#0b120f';g.lineJoin='round';names.sort((a,b)=>b[3]-a[3]);for(const [x,y,n,w] of names){if(w<2&&z<6||w<1&&z<11)continue;const h=g.measureText(n).width/2+5;if(taken.some(t=>Math.abs(t[0]-x)<t[2]+h&&Math.abs(t[1]-y)<12*F))continue;taken.push([x,y,h]);g.strokeText(n,x,y);g.fillStyle=w>1?'#ffe08a':'#fff';g.fillText(n,x,y)}}
  g.translate(X(car.x),Y(car.z));g.rotate(car.h);g.scale(big,big);g.beginPath();g.moveTo(0,-14);g.lineTo(9,10);g.lineTo(-9,10);g.closePath();g.fillStyle='#ff3b30';g.fill();g.lineWidth=2;g.strokeStyle='#fff';g.stroke();g.restore();place()}
 function place(){const p=BM.pick,e=$('bmP');if(!p){e.className='';return}const x=X(p.wx0),y=Y(p.wz0);if(x<0||y<0||x>CW||y>CH){e.className='';return}e.className='on';const r=c.getBoundingClientRect(),f=r.width/CW,w=e.offsetWidth/2+4;e.style.left=clamp(x*f,w,Math.max(w,r.width-w))+'px';const up=y*f>e.offsetHeight+22;e.style.top=(up?y*f-14:y*f+e.offsetHeight+16)+'px'}
 const soon=()=>{if(!BM.raf)BM.raf=requestAnimationFrame(()=>{BM.raf=0;draw()})};BM.draw=draw;
 const zoomAt=(z,sx,sy)=>{const px=(sx-CW/2)/sc()+BM.x,py=(sy-CH/2)/sc()+BM.y;BM.z=clamp(z,1,BM.max);BM.x=px-(sx-CW/2)/sc();BM.y=py-(sy-CH/2)/sc();soon()};
 const at=e=>{const r=c.getBoundingClientRect();return[(e.clientX-r.left)*CW/r.width,(e.clientY-r.top)*CH/r.height]};
 let st0=null,moved=false,t0=0,last=0,lx=0,ly=0,multi=false;
 const base=()=>{const p=[...BM.P.values()];if(p.length<2){st0=null;return}st0={d:Math.max(20,Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1])),z:BM.z,mx:((p[0][0]+p[1][0])/2-CW/2)/sc()+BM.x,my:((p[0][1]+p[1][1])/2-CH/2)/sc()+BM.y}};
 c.addEventListener('pointerdown',e=>{e.preventDefault();if(BM.P.size>1)return;try{c.setPointerCapture(e.pointerId)}catch(x){}const p=at(e);BM.P.set(e.pointerId,p);if(BM.P.size===1){moved=multi=false;t0=performance.now();lx=e.clientX;ly=e.clientY}else multi=true;base()});
 c.addEventListener('pointermove',e=>{const o=BM.P.get(e.pointerId);if(!o)return;const p=at(e);if(BM.P.size===2){BM.P.set(e.pointerId,p);const [a,b]=[...BM.P.values()];BM.z=clamp(st0.z*Math.hypot(a[0]-b[0],a[1]-b[1])/st0.d,1,BM.max);BM.x=st0.mx-((a[0]+b[0])/2-CW/2)/sc();BM.y=st0.my-((a[1]+b[1])/2-CH/2)/sc();soon();return}
  if(!moved&&Math.hypot(e.clientX-lx,e.clientY-ly)<9)return;if(!moved){moved=true;ly=e.clientY;BM.P.set(e.pointerId,p);return}
  if(BM.z<=1.02){$('shC').scrollTop-=e.clientY-ly;ly=e.clientY;BM.P.set(e.pointerId,at(e))}else{BM.x-=(p[0]-o[0])/sc();BM.y-=(p[1]-o[1])/sc();BM.P.set(e.pointerId,p);soon()}});
 const up=e=>{if(!BM.P.has(e.pointerId))return;const p=BM.P.get(e.pointerId);BM.P.delete(e.pointerId);base();if(BM.P.size){moved=true;return}if(e.type!=='pointerup'||moved||multi||performance.now()-t0>600)return;
  if(performance.now()-last<330){last=0;BM.pick=null;zoomAt(BM.z*2.2,p[0],p[1]);return}last=performance.now();tapAt(p)};
 c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up);c.addEventListener('wheel',e=>{e.preventDefault();const p=at(e);zoomAt(BM.z*(e.deltaY<0?1.25:.8),p[0],p[1])},{passive:false});
 function tapAt(p){let b=null,bd=34;for(const h of HOT){const d=Math.hypot(h.x-p[0],h.y-p[1])-h.r*.4;if(d<bd){bd=d;b=h}}
  if(b){const w=[(b.x-CW/2)/sc()+BM.x,(b.y-CH/2)/sc()+BM.y];BM.pick={n:b.n,sub:b.sub,x:b.wx,z:b.wz,wx0:wx(w[0]),wz0:wz(w[1])}}
  else if(BM.z>3){const x=wx((p[0]-CW/2)/sc()+BM.x),z=wz((p[1]-CH/2)/sc()+BM.y),s=nearestSeg(x,z),t=s&&projT(s,x,z);if(!s||Math.hypot(s.x1+(s.x2-s.x1)*t-x,s.z1+(s.z2-s.z1)*t-z)>90)BM.pick=null;else BM.pick={n:s.nm?shortName(s.nm):'This street',sub:'Drive here',x:s.x1+(s.x2-s.x1)*t,z:s.z1+(s.z2-s.z1)*t,wx0:s.x1+(s.x2-s.x1)*t,wz0:s.z1+(s.z2-s.z1)*t}}
  else BM.pick=null;
  if(BM.pick){const e=$('bmP').firstChild;e.textContent=BM.pick.n;const m=document.createElement('small');m.style.cssText='display:block;font-weight:400;opacity:.8';m.textContent=BM.pick.sub+' · '+MI(Math.hypot(BM.pick.x-car.x,BM.pick.z-car.z)).toFixed(1)+' mi';e.appendChild(m)}place()}
 $('bmP').lastChild.onclick=()=>{const p=BM.pick;if(!p)return;BM.pick=null;if(!playing)start('free');if(act)endAct();race=null;job=null;const s=nearestSeg(p.x,p.z),t=projT(s,p.x,p.z);guide={n:p.n,addr:p.sub==='Drive here'?'street':'map',x:s.x1+(s.x2-s.x1)*t,z:s.z1+(s.z2-s.z1)*t};placeTgt();closeSheet();toast('Follow the blue line to '+p.n+'.')};
 const B=$('bmB').children;B[0].onclick=()=>zoomAt(BM.z*1.8,CW/2,CH/2);B[1].onclick=()=>zoomAt(BM.z/1.8,CW/2,CH/2);B[2].onclick=()=>{BM.z=Math.max(BM.z,6);BM.x=car.x/S+W/2;BM.y=car.z/S+H/2;soon()};
 const dm=drawMenu;drawMenu=function(){dm();draw()};miniImg.addEventListener('load',()=>{if($('mapO').style.display==='grid')draw()});
 new MutationObserver(()=>{if($('mapO').style.display!=='grid'){BM.pick=null;BM.P.clear()}}).observe($('mapO'),{attributes:true,attributeFilter:['style']});
})();
