"use strict";
/* Tacoma Cruise 6.0: your own garage, easy mode, Sunday drives */

/* ---------- your own garage: the drive starts inside, the door rolls up and the car comes out on its own ---------- */
const GRG={on:0,t:0,s:0,v:0,g:null,door:null,view:3};
// the garage of a home you own, with the way out: straight down the driveway, then a turn into the lane. null if anything is in the way
function garageFor(o){if(!o||!(o.w>0&&o.d>0))return null;const L=o.L||(o.L=layoutHouse(o));if(!L.road)return null;const w2=L.W/2,d2=L.D/2,at0=(X,Z)=>[o.x+L.r[0]*X+L.f[0]*Z,o.z+L.r[1]*X+L.f[1]*Z];
 const tryG=(gx,zf,dw,dh,det,gf)=>{
 const E=L.road[0]-L.road[1],at=(X,Z)=>[o.x+L.r[0]*X+L.f[0]*Z,o.z+L.r[1]*X+L.f[1]*Z],hf=Math.atan2(L.f[0],-L.f[1]),z0=zf-2.8;if(E-zf<2.2||E-zf>(det?58:34))return null;
 for(let z=zf+.3;z<E+.5;z+=.7){const p=at(gx,z);if(z>zf+1&&wall(p[0],p[1])||postNear(p[0],p[1],1.05)||hitPark(p[0],p[1]))return null}
 for(const sd of[1,-1]){const hr=hf+sd*Math.PI/2,rx=Math.sin(hr),rz=-Math.cos(hr),c=at(gx,L.road[0]),want=[c[0]+rx*8,c[1]+rz*8],ls=laneSpot(want[0],want[1],hr);
  if(Math.hypot(ls[0]-want[0],ls[1]-want[1])>(det?13:9)||Math.abs(wrapA(ls[2]-hr))>.6)continue;
  const P0=at(gx,E-.3),t=Math.max(1.5,(ls[0]-P0[0])*L.f[0]+(ls[1]-P0[1])*L.f[1]),P1=[P0[0]+L.f[0]*t,P0[1]+L.f[1]*t],pts=[];
  for(let z=z0;z<E-.3;z+=.4)pts.push(at(gx,z));for(let k=0;k<=18;k++){const u=k/18;pts.push([(1-u)*(1-u)*P0[0]+2*u*(1-u)*P1[0]+u*u*ls[0],(1-u)*(1-u)*P0[1]+2*u*(1-u)*P1[1]+u*u*ls[1]])}
  const cum=[0];for(let k=1;k<pts.length;k++)cum[k]=cum[k-1]+Math.hypot(pts[k][0]-pts[k-1][0],pts[k][1]-pts[k-1][1]);
  let ok=true;for(let k=pts.length-18;k<pts.length&&ok;k+=2){const a=pts[k-1],b=pts[k];if(!carFits(b[0],b[1],Math.atan2(b[0]-a[0],-(b[1]-a[1]))))ok=false}if(!ok)continue;
  /* on a slope the door reaches down to the driveway */const dp=at(gx,zf+.4),y=Math.min(gf+.05,hAt(dp[0],dp[1])+.12);return{o,L,gx,zf,dw,dh:gf+.05+dh-y,det,gf,at,h:hf,a:pts[0],pts,cum,len:cum[cum.length-1],end:ls,y}}
 return null};
 if(L.kind==='S'){const gw=clamp(L.W*.45,3.4,6),r=tryG(L.sx*(w2-gw/2),d2,gw>4.6?4.8:2.7,2.25,0,L.gf);if(r)return r}
 else if(L.kind==='R'&&L.gar){const gw=clamp(L.W*.3,3.1,5.4),r=tryG(L.sx*(w2-gw/2),d2-.5,gw>4.6?4.7:2.6,2.15,0,L.gf);if(r)return r}
 // any other home gets a small garage of its own beside the house, where the side yard is clear
 for(const sd of L.pad?[L.pad,-L.pad]:[1,-1])for(const back of[.6,3.2,-1.4,6]){const X=sd*(w2+2.15),zf=d2-back;let ok=true;for(const dx of[-1.4*sd,0,1.95*sd])for(const dz of[.2,-2,-4,-6.1]){const p=at0(X+dx,zf+dz);if(hitBuilding(p[0],p[1])||roadGap(p[0],p[1])<1.2||isWater(p[0],p[1])||onPad(p[0],p[1])||postNear(p[0],p[1],.6))ok=false}if(!ok)continue;
  const c=at0(X,zf-3),dp=at0(X,zf),gf=Math.max(hAt(c[0],c[1]),hAt(dp[0],dp[1]))+.05,r=tryG(X,zf,2.6,2.15,sd,gf);if(r)return r}
 // no room at the side: the garage stands in front of one end of the house, the way many Tacoma garages do
 for(const sd of[L.sx||1,-(L.sx||1)])for(const X of[sd*(w2-1.95),sd*(w2+.4),sd*Math.max(0,w2-4.6)]){const zf=d2+6.25;let ok=true;for(const dx of[-1.95,0,1.95])for(const dz of[.2,-2,-4,-5.4]){const p=at0(X+dx,zf+dz);if(hitBuilding(p[0],p[1])||roadGap(p[0],p[1])<1.2||isWater(p[0],p[1])||onPad(p[0],p[1])||postNear(p[0],p[1],.6))ok=false}if(!ok)continue;
  const c=at0(X,zf-3),dp=at0(X,zf),gf=Math.max(hAt(c[0],c[1]),hAt(dp[0],dp[1]))+.05,r=tryG(X,zf,2.6,2.15,3*sd,gf);if(r)return r}
 // no room anywhere in the yard: the garage is built into one end of the house front
 for(const sd of[L.sx||1,-(L.sx||1)]){const r=tryG(sd*(w2-1.7),d2,2.6,2.15,4*sd,L.gf);if(r)return r}
 return null}
const GARC=new Map();function garageOf(q){const o0=HOMES.find(o=>o.k===q.k);if(o0&&o0.gdet)return o0.gdet;const id=q.k+':'+(q.k2||'')+':'+(st.homes[q.k]&&st.homes[q.k].k);if(GARC.has(id))return GARC.get(id);const G=garageFor(HOMES.find(o=>o.k===q.k));if(HOMES.length)GARC.set(id,G);return G}
// cars you own are never parked in the way of the garage door
window.garKeep=(k,X,t)=>{const q=st.own.h.find(q=>q.k===k);if(!q||k!==st.homeK)return false;const G=garageOf(q);return!!G&&Math.abs(X-G.gx)<(t?3.7:2.2)};
const garTex=lazyTex(128,128,g=>{g.fillStyle='#f3f2ec';g.fillRect(0,0,128,128);for(let r=0;r<4;r++){g.fillStyle='#d9d7cf';g.fillRect(0,r*32,128,2);g.strokeStyle='#e4e2da';g.lineWidth=2;for(let c=0;c<4;c++)g.strokeRect(c*32+5,r*32+7,22,20)}});
function garDoor(k){const G=GRG.G,d=GRG.door;if(!d)return;const s=Math.max(.04,1-k);d.scale.y=s;d.position.y=G.dh-G.dh*s/2}
function garBegin(G){GRG.G=G;GRG.on=1;GRG.t=GRG.s=0;GRG.v=.5;const g=new THREE.Group(),p=G.at(G.gx,G.zf);g.position.set(p[0],G.y,p[1]);g.rotation.y=Math.atan2(G.L.f[0],G.L.f[1]);
 const hole=new THREE.Mesh(new THREE.PlaneGeometry(G.dw,G.dh),new THREE.MeshBasicMaterial({color:0x08090a}));hole.position.set(0,G.dh/2,.11);g.add(hole);
 const door=new THREE.Mesh(new THREE.PlaneGeometry(G.dw,G.dh),new THREE.MeshLambertMaterial({map:garTex}));door.position.set(0,G.dh/2,.15);g.add(door);scene.add(g);GRG.g=g;GRG.door=door;
 car.x=G.a[0];car.z=G.a[1];car.h=car.ph=G.h;car.v=0;car.sl=car.w=car.steer=0;SPAWN.keep=[car.x,car.z];
 // watched from the front yard until the car is out
 let c=null;for(const d of[12.5,10,8,6])for(const sx of[-G.L.sx*4.2,0]){const q=G.at(G.gx+sx,G.zf+d);if(!c&&!hitBuilding(q[0],q[1])&&!wall(q[0],q[1]))c=q}if(!c)c=G.at(G.gx,G.zf+9);
 GRG.view=st.view;st.view=3;carG.visible=true;$('dash').style.display='none';const dc=G.at(G.gx,G.zf);
 GRG.cam=()=>{const u=clamp(GRG.s/4,0,1),tx=dc[0]+(car.x-dc[0])*u,tz=dc[1]+(car.z-dc[1])*u;camera.position.set(c[0],Math.max(hAt(c[0],c[1])+1.9,G.y+2.2),c[1]);camera.lookAt(tx,G.y+.95,tz)};camOverride=GRG.cam;camInit=false}
function garEnd(){GRG.on=3;GRG.t=0;if(camOverride===GRG.cam)camOverride=null;camInit=false;st.view=GRG.view;carG.visible=st.view===3;$('dash').style.display=st.view===1&&playing?'block':'none';car.v=Math.min(GRG.v,3.2)}
function garDrop(){if(GRG.g){scene.remove(GRG.g);GRG.g.traverse(m=>m.geometry&&m.geometry.dispose());GRG.g=GRG.door=null}if(camOverride===GRG.cam){camOverride=null;camInit=false}if(GRG.on&&GRG.on<3){st.view=GRG.view}GRG.on=0}
// while the car is coming out it is on rails: no steering, no bumps
EXT.hold=dt=>{if(GRG.on!==1&&GRG.on!==2)return false;const G=GRG.G;GRG.t+=dt;
 // nobody drives past the driveway while you pull out
 for(const c of traffic)if(c.g.visible&&!c.chase&&Math.min(Math.hypot(c.g.position.x-car.x,c.g.position.z-car.z),Math.hypot(c.g.position.x-G.end[0],c.g.position.z-G.end[1]))<c.half+24){c.seg=null;c.kn=null;c.kn0=0;c.yaw=null;c.g.visible=false}
 if(GRG.on===1){garDoor(Math.min(1,GRG.t/1.1));car.v=0;if(GRG.t>1.2){GRG.on=2;GRG.s=0}}
 else{GRG.v=Math.min(inp.gas?7:4.6,GRG.v+3.4*dt);GRG.s+=GRG.v*dt;car.v=GRG.v;if(GRG.s>=G.len){car.x=G.end[0];car.z=G.end[1];car.h=car.ph=G.end[2];garEnd();return false}}
 let k=1;while(k<G.cum.length-1&&G.cum[k]<GRG.s)k++;const a=G.pts[k-1],b=G.pts[k],u=clamp((GRG.s-G.cum[k-1])/((G.cum[k]-G.cum[k-1])||1),0,1);car.x=a[0]+(b[0]-a[0])*u;car.z=a[1]+(b[1]-a[1])*u;
 {const n=G.pts[Math.min(G.pts.length-1,k+1)],p=G.pts[Math.max(0,k-1)];car.h=car.ph=GRG.on===1?G.h:Math.atan2(n[0]-p[0],-(n[1]-p[1]))}car.sl=car.w=car.steer=0;car.drift=0;return true};
EXT.step.push(dt=>{if(GRG.on===3){GRG.t+=dt;garDoor(Math.max(0,1-GRG.t/1.3));if(GRG.t>1.5)garDrop()}else if(GRG.on&&!playing)garDrop()});
{const s0=start;start=function(m){garDrop();s0(m);try{const q=st.own.h.find(q=>q.k===st.homeK);if(!q||tempCar||act||race)return;const P=homePos(q);if(Math.hypot(P[0]-car.x,P[1]-car.z)>2)return;const G=garageOf(q);if(G&&G.len>5&&G.len<60)garBegin(G)}catch(e){garDrop()}}}

/* ---------- easy mode: one switch for a calm drive ---------- */
const applyEasy=()=>{document.body.classList.toggle('bigui',!!(st.big||st.easy));document.body.classList.toggle('easy',!!st.easy)};
function setEasy(on){st.easy=on?1:0;if(on){st.easyWas=[!!st.nocop,!!st.big];st.nocop=true;st.big=true;st.fuel=100;st.dmg=0;if(typeof chase!=='undefined'&&chase)endChase()}else if(st.easyWas){st.nocop=st.easyWas[0];st.big=st.easyWas[1];delete st.easyWas}applyUI();applyEasy();save()}
{const a0=applyUI;applyUI=function(){a0();applyEasy()};applyEasy();
 const d0=drawMenu;drawMenu=function(){d0();const Z=$('settings');if(!Z)return;const r=row('<b>Easy mode</b><br><small>Big buttons, light and slower traffic, no police, no fuel, no dents</small>',st.easy?'On':'Off',()=>{setEasy(!st.easy);toast(st.easy?'Easy mode on. Just cruise.':'Easy mode off.');drawMenu()},!!st.easy);r.style.gridColumn='1/-1';Z.insertBefore(r,Z.firstChild)};
 EXT.step.push((dt,live)=>{if(st.easy&&live){st.fuel=100;if(st.dmg)st.dmg=0}})}

/* ---------- Sunday drives: a scenic route with a line on the road and no clock ---------- */
const SUN={r:null,i:0,pts:null};
const DRIVES=[{id:'fmd',n:'Five Mile Drive',d:'The loop through the old trees of Point Defiance',img:'art/pagoda.jpg'},{id:'wf',n:'Ruston Way',d:'Along the bay from Point Ruston to Old City Hall',img:'art/ruston.jpg'},{id:'six',n:'Sixth Avenue',d:'From Titlow Beach across town to Wright Park',img:'art/wright.jpg'},{id:'b2d',n:'Bridge to the Dome',d:'Over the Narrows and down Highway 16',img:'art/narrows.jpg'},
 {id:'owen',n:'Point Defiance to Owen Beach',d:'In past the ferry dock and the Pagoda, then down through the firs to the beach',img:'art/owen.jpg',p:[[822,660],[805,600],[720,560],[664,457],[635,505]]},
 {id:'slope',n:'Stadium and the North Slope',d:'A loop from Stadium High past Wright Park and the old houses of the North Slope',img:'art/stadium.jpg',p:[[1600,1262],[1573,1224],[1525,1168],[1475,1166],[1444,1205],[1379,1212],[1375,1230],[1471,1275],[1566,1321],[1606,1283]]},
 {id:'sunset',n:'Sunset over the Narrows',d:'West across the bridge with the sun going down over the water',img:'art/narrows.jpg',env:'sunset',p:[[650,1385],[475,1300],[330,1120]]}];
function sunStop(){SUN.r=null;SUN.pts=null}
function sunNext(){const p=SUN.pts[SUN.i],n=SUN.pts.length-1;guide={n:'Sunday drive: '+SUN.r.n,addr:SUN.i>=n?'last stretch':'part '+SUN.i+' of '+n,x:p[0],z:p[1],sun:1};placeTgt()}
function startSunday(d){const r=d.p?d:RACES.find(r=>r.id===d.id);if(!r)return;if(d.env&&st.env!==d.env)setEnv(d.env);closeSheet();if(act)endAct();race=null;job=null;$('jobChip').style.display='none';const pts=racePts(r).map(p=>p.slice());garDrop();putCar(pts[0][0],pts[0][1]);
 {const f=findRoute(car.x,car.z,pts[1][0],pts[1][1]);if(f&&f.length>2){const q=f.find(e=>Math.hypot(e.x-car.x,e.z-car.z)>14)||f[1],h=Math.atan2(q.x-car.x,-(q.z-car.z));putCar(car.x,car.z,h)}}
 SUN.r=d;SUN.pts=pts;SUN.i=1;sunNext();toast(d.n+'. No clock. Follow the blue line, or tap AUTO and enjoy the view.')}
EXT.step.push((dt,live)=>{if(!SUN.r)return;if(!playing||race||job||act||!guide||!guide.sun){if(guide&&guide.sun){guide=null;placeTgt()}sunStop();return}
 if(!live)return;const d=Math.hypot(guide.x-car.x,guide.z-car.z),last=SUN.i>=SUN.pts.length-1;
 // every stop but the last is only a bend in the route: move on to the next one a little early
 if(!last&&d<75){SUN.i++;sunNext()}else if(last&&d<46){toast('That was '+SUN.r.n+'. Lovely drive.');beep(880,.2);guide=null;placeTgt();sunStop()}});
{const f0=drawFun;drawFun=function(){f0();const F=$('fun'),h=el('h4','','Sunday drives'),G=el('div','grid'),top=F.querySelector('.grid');F.insertBefore(G,top);F.insertBefore(h,G);DRIVES.forEach(d=>G.appendChild(card(d.img,d.n,'',d.d+'. No clock, no rival.',[['DRIVE','gold',go(()=>startSunday(d))]])))}}
