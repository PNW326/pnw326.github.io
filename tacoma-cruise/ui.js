'use strict';
/* Tacoma Cruise menus: title screen, menu sheets, 3D garage, upgrades, rivals, trophies, daily goals, first lesson, results, controller. */
const FACES=['Zach','Skyler','Dan','Jamar','Brian','Andrew','Mark','Larry'];
const face=n=>{const i=FACES.indexOf(n);return i<0?'<i class="fc" style="background:#ffc531">'+n[0]+'</i>':'<i class="fc" style="background-position:'+(i/7*100)+'% 0"></i>'};
const el=(tag,cls,html)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e};
const click=()=>{beep(520,.05);try{navigator.vibrate&&navigator.vibrate(8)}catch(e){}};
document.addEventListener('click',e=>{if(e.target.closest('.over button'))click()},true);

/* ---------- lifetime numbers ---------- */
const S0={mi:0,top:0,jobs:0,rides:0,earned:0,races:0,wins:0,parks:0,buses:0,hauls:0,tours:0,visits:0,photos:0,tix:0,night:0,snow:0,toll:0,bumps:0};
st.sc=Object.assign({},S0,st.sc);if(!st.tro)st.tro={};if(!st.up)st.up={e:0,g:0,f:0};if(!st.beat)st.beat={};if(st.rival==null)st.rival='Dan';
if(st.vol==null)st.vol=.8;if(st.mute)sndOn=false;
let lastCash=st.cash,lastVis='',uiT=0;

/* ---------- upgrades ---------- */
const UPS=[['e','Engine','Quicker and faster',[150,300,600]],['g','Tires','More grip in turns, rain and snow',[120,240,480]],['f','Fuel tank','Goes farther on a fill-up',[80,160,320]],['b','Boost tank','Boost lasts longer',[100,220,450]],['p','Boost power','Harder kick, higher top speed',[150,320,640]]];['b','p'].forEach(k=>st.up[k]=st.up[k]||0);
const vehSpec0=vehSpec;vehSpec=()=>{const v=vehSpec0();if(tempCar)return v;return{...v,v:v.v*(1+.05*st.up.e),a:v.a*(1+.14*st.up.e),t:v.t*(1+.04*st.up.g),g:1+.07*st.up.g}};
let fuelWas=st.fuel;EXT.step.push((dt,live)=>{if(live&&st.fuel<fuelWas)st.fuel=fuelWas-(fuelWas-st.fuel)/(1+.4*st.up.f);fuelWas=st.fuel});

/* ---------- sheets ---------- */
const TABS=[['tMap','🗺️ MAP'],['tRace','🏁 RACES'],['tFun','🚌 ACTIVITIES'],['tGar','🔧 GARAGE'],['tTro','🏆 TROPHIES'],['tSet','⚙️ OPTIONS'],['tHow','❓ HOW TO']];
TABS.forEach(t=>{const b=el('button','',t[1]);b.dataset.t=t[0];b.onclick=()=>openSheet(t[0]);$('nav').appendChild(b)});
let curTab='tMap';
function openSheet(t){if(!SEGS.length)return;if(t)curTab=t;drawMenu();$('mapO').style.display='grid';document.body.classList.add('menu');document.body.classList.toggle('gar',curTab==='tGar');if(curTab==='tGar')pv={car:st.car,paint:st.paint,wheel:st.wheel};
 document.querySelectorAll('.tab').forEach(e=>e.classList.toggle('on',e.id===curTab));document.querySelectorAll('#nav button').forEach(b=>{b.classList.toggle('on',b.dataset.t===curTab);if(b.dataset.t===curTab&&b.scrollIntoView)b.scrollIntoView({block:'nearest',inline:'center'})});
 $('shT').textContent=TABS.find(q=>q[0]===curTab)[1].replace(/^\S+ /,'');if(t)$('shC').scrollTop=0;if(curTab==='tGar')drawGarage()}
function closeSheet(){$('mapO').style.display='none'}
openMenu=function(){if(playing)openSheet()};$('bMenu').onclick=()=>openMenu();$('mapX').onclick=closeSheet;
$('shGo').onclick=()=>{if(document.body.classList.contains('gar')&&pv&&pv.car!==st.car)toast(CARS[pv.car].s+' is not yours yet. You are in the '+CARS[st.car].s+'.');closeSheet();if(!playing)start('free')};
document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>openSheet(b.dataset.go));
// anything that hides the sheet (starting a race, a tow, a tour) also brings the driving screen back
new MutationObserver(()=>{if($('mapO').style.display!=='grid'){document.body.classList.remove('menu','gar');if(!playing)drawTitle()}}).observe($('mapO'),{attributes:true,attributeFilter:['style']});
const go=f=>()=>{if(!playing)start('free');f()};
const startRaceU=startRace;startRace=function(r){if(!playing)start('free');startRaceU(r)};

const card=(img,title,md,tx,btns,cls)=>{const d=el('div','pc '+(cls||''),'<div class="im"><b></b></div><div class="tx"></div>');d.firstChild.style.backgroundImage='url('+img+')';d.querySelector('b').textContent=title;if(md)d.firstChild.appendChild(el('span','md',md));d.querySelector('.tx').innerHTML=tx;
 if(btns){const f=el('div','fb');btns.forEach(q=>{const b=el('button','btn sm '+q[1],q[0]);b.onclick=q[2];if(q[3])b.classList.add('n');f.appendChild(b)});d.appendChild(f)}return d};
const RIMG={b2d:'narrows',wf:'waterfront',fmd:'pagoda',dtd:'dome',six:'titlow',tide:'port'};
// a clean run by the AUTO driver, in seconds; medals and rivals are set from it
const PAR={b2d:200,wf:126,fmd:185,dtd:80,six:200,tide:158};
if(!st.crs){st.crs=1;st.best={};st.ghost={}} // courses now follow real streets, so old times no longer compare
const RIV={None:['None','Just the clock',0],Dan:['Dan','Easy going',1.3],Skyler:['Skyler','Quick',1.08],Jamar:['Jamar','Hard to catch',.95]};
const drawMenuO=drawMenu;drawMenu=function(){drawMenuO();$('garCash').textContent='$'+st.cash;
 $('mapH').textContent=st.found.length+' of '+LM.length+' landmarks found';$('lmBar').firstChild.style.width=st.found.length/LM.length*100+'%';
 $('toTitle').style.display=$('unstick').style.display=$('pinrow').style.display=playing?'':'none';$('shGo').textContent=playing?'▶ RESUME':'▶ DRIVE';
 const A=$('album');A.innerHTML='';LM.forEach(l=>{const f=st.found.includes(l.id),g=guide&&guide.lm===l.id,d=card(l.img,l.n,f?'⭐':'',f?l.t:MI(Math.hypot(l.x-car.x,l.z-car.z)).toFixed(1)+' miles away. Not found yet.',[[g?'STOP GUIDE':'TAKE ME THERE',g?'red':'blue',()=>{if(g){guide=null;placeTgt();drawMenu();return}if(!playing)start('free');if(act)endAct();race=null;job=null;const s=nearestSeg(l.x,l.z),t=projT(s,l.x,l.z);guide={n:l.n,addr:'landmark',x:s.x1+(s.x2-s.x1)*t,z:s.z1+(s.z2-s.z1)*t,lm:l.id};placeTgt();closeSheet()}]],f?'':'lk');A.appendChild(d)});
 const V=$('rivals');V.innerHTML='';Object.keys(RIV).forEach(k=>{const r=RIV[k],b=el('button','rv'+(st.rival===k?' on':''),(k==='None'?'<i class="fc" style="background:#ccd">⏱</i>':face(k))+'<span><b>'+(k==='None'?'NO RIVAL':'RACE '+r[0].toUpperCase())+'</b>'+r[1]+'</span>');b.onclick=()=>{st.rival=k;save();drawMenu()};V.appendChild(b)});
 const R=$('raceG');R.innerHTML='';RACES.forEach(r=>{const m=st.medal[r.id]||0;R.appendChild(card('art/'+RIMG[r.id]+'.jpg',r.n,['','🥉','🥈','🥇'][m],r.d+'.<br>'+(st.best[r.id]?'Best '+st.best[r.id].toFixed(1)+' s':'No time yet')+' · gold under '+Math.round(PAR[r.id]*.97)+' s',[['RACE','gold',()=>{pp=null;startRace(r)}],['2P','dark',()=>{pp={id:r.id,t1:null};toast('Player 1 goes first. Then pass the phone.');startRace(r)},1]]))});
 drawFun();drawTro();drawHow();groupSettings();if(document.body.classList.contains('gar'))drawGarage()};
// checkpoints sit on the nearest real road
const pathLen=f=>{let l=0;for(let k=1;k<f.length;k++)l+=Math.hypot(f[k].x-f[k-1].x,f[k].z-f[k-1].z);return l};
function racePts(r){if(r._p)return r._p;const out=[];r.p.forEach((p,i)=>{const x=wx(p[0]),z=wz(p[1]),A=out[out.length-1],L=[];for(const s of SEGS){if(!s.main||Math.abs(s.mx-x)>320||Math.abs(s.mz-z)>320)continue;const t=projT(s,x,z),q=[s.x1+(s.x2-s.x1)*t,s.z1+(s.z2-s.z1)*t];L.push([Math.hypot(q[0]-x,q[1]-z),q])}
  L.sort((a,b)=>a[0]-b[0]);let n=0;for(const e of L){if(e[0]>300||n>16)break;const q=e[1];if(solidAt(q[0],q[1]))continue;if(!A){out.push(q);return}const dl=Math.hypot(q[0]-A[0],q[1]-A[1]);if(dl<140)continue;n++;const f=findRoute(A[0],A[1],q[0],q[1]);if(f&&f.length>1&&pathLen(f)<dl*(n<9?1.7:i===r.p.length-1?9:3.2)+120){out.push(q);return}}
  if(!A)out.push(freeSpot(x,z))});return r._p=out}
// the course as driven on real streets: its length sets the medal times, and rivals follow it
function racePath(r){if(r._r)return r._r;const P=[],pts=racePts(r);pts.forEach((p,i)=>{if(!i){P.push(p);return}const a=pts[i-1],f=findRoute(a[0],a[1],p[0],p[1]),dl=Math.hypot(a[0]-p[0],a[1]-p[1]);let l=0;if(f)for(let k=1;k<f.length;k++)l+=Math.hypot(f[k].x-f[k-1].x,f[k].z-f[k-1].z);if(f&&f.length>1&&l<dl*4+200)f.forEach(q=>P.push([q.x,q.z]));P.push(p)});
 const c=[0];for(let i=1;i<P.length;i++)c[i]=c[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);return r._r={P,c,L:c[c.length-1]}}
function drawFun(){const F=$('fun');F.innerHTML='';if(act){const w=el('div','gl','<span><b>Activity running</b></span>');const b=el('button','btn red sm','QUIT IT');b.onclick=()=>{endAct('Activity ended.');drawMenu()};w.appendChild(b);F.appendChild(w)}
 const G=el('div','grid');F.appendChild(G);G.appendChild(card('art/pagoda.jpg','City Tour','','All '+LM.length+' landmarks with the story of each. AUTO drives for you.',[['START','gold',go(startTour)]]));
 G.appendChild(card('art/port.jpg','Container Haul','','Semi truck, a full box and a clock. Every bump costs pay.',[['START','gold',go(startHaul)]]));
 F.appendChild(el('h4','','Drive the bus'));const B=el('div','grid');F.appendChild(B);const bi=['cheney','dome','ferry','stadium','ruston','wright','union'];busRoutes().forEach((r,k)=>B.appendChild(card('art/'+bi[k%7]+'.jpg','Bus '+r.n,'','To '+r.to+', '+r.s.length+' real stops. You keep the fares.',[['DRIVE IT','gold',go(()=>startBus(k))]])));
 F.appendChild(el('h4','','Parking tests'));const P=el('div','grid');F.appendChild(P);PARKS.forEach(p=>P.appendChild(card(LMid(p.at).img,p.n,st.park[p.id]?'✅':'',p.d+'.<br>'+(st.park[p.id]?'Best '+st.park[p.id].toFixed(1)+' s':'No time yet'),[['PARK','gold',go(()=>startPark(p))]])))}

/* settings: same switches as before, sorted under headings */
function groupSettings(){const Z=$('settings'),items=[...Z.children],find=t=>items.find(d=>d.textContent.startsWith(t));Z.innerHTML='';
 const vol=el('div','item','<span><b>Volume</b></span><input type="range" min="0" max="100" aria-label="Volume">'),vi=vol.lastChild;vi.value=st.vol*100;vi.oninput=()=>{st.vol=vi.value/100;if(ac&&ac._o)ac._o.gain.value=st.vol};vi.onchange=()=>{beep(700,.15);save()};
 const cv=row('<b>Crew voices</b>',st.novo?'Off':'On',()=>{st.novo=!st.novo;voStop();save();drawMenu()},!st.novo),mus=row('<b>Menu music</b>',st.nomus?'Off':'On',()=>{st.nomus=!st.nomus;save();drawMenu()},!st.nomus),les=row('<b>First drive lesson</b><br><small>Five quick steps while you drive</small>','Play',go(()=>{closeSheet();lesson(0)}));
 const sets=[['Controls',['Handling','Steering','Tilt steering','Bigger buttons','Left-handed','Gear shifter','Phone buzz',les]],['Sound',['Sound',vol,cv,mus,'Radio']],['City',['Time and weather','Season','Police','Solid traffic']],['Picture',['Extra-sharp','Picture quality','Speed counter','Mission arrow']],['Help',playing?['Call a tow']:[]]];const used=new Set();
 sets.forEach(s=>{const L=s[1].map(q=>typeof q==='string'?find(q):q).filter(Boolean);if(!L.length)return;Z.appendChild(el('h4','',s[0]));L.forEach(d=>{used.add(d);Z.appendChild(d)})});items.forEach(d=>{if(!used.has(d)&&!d.textContent.startsWith('Call a tow'))Z.appendChild(d)});
 const snd=find('Sound');if(snd){const b=snd.querySelector('button'),f=b.onclick;b.onclick=()=>{f();st.mute=!sndOn;save();drawSnd()}}}
function drawHow(){const H=$('howto');if(H.childElementCount)return;H.className='hw';[['👈','Steer','Slide the left pad, or switch to a wheel or tilt in Options.'],['🟩','Gas and brake','Right thumb. Hold BRAKE when stopped to back up.'],['🟥','E-brake','Tap it in a turn to throw the tail out. Hold GAS to keep the drift going.'],['🔥','Boost','Drifts, jumps and close passes fill it. Hold BOOST to use it.'],['👁','Views','Behind the car, driver seat, low road view.'],['👆','Look around','Drag anywhere on the road.'],['🗺️','Mini map','Pinch to zoom in or out. Tap it for the big map.'],['🔵','Blue line','Shows the way on jobs, races and places you pick on the map. Free drive has none.'],['🤖','AUTO and CRUISE','AUTO drives the blue line. CRUISE holds your speed.'],['⛽','Gas and damage','Pull into a gas station or repair shop and stop.'],['🚓','Police','Ten over the limit gets their attention. Stop to pay the ticket, or get far away. More stars bring more cars and roadblocks.'],['🛹','Stunt jumps','Hit the orange arrows at 35 mph or more. There are 15, listed under Activities.'],['🔮','Glass floats','50 glowing balls are hidden around town. Find them all to win The Destiny.'],['🌃','Street races','At night, pull up next to a glowing car and flash your lights.'],['🔧','Quick fix','Roll over the QUICK FIX paint at a repair shop. No need to stop.'],['🔗','Combos','Chain drifts, jumps, close passes and smashes. A hard crash loses it.'],['📷','Photo mode','Circle the car, snap a postcard.'],['🎮','Controller and keys','Stick and triggers, or arrow keys, space, Shift for boost, V, M.'],['💰','Cash','Jobs, races, buses and daily goals pay. Spend it in the garage.']].forEach(q=>H.appendChild(el('div','','<i>'+q[0]+'</i><span><b>'+q[1]+'</b>'+q[2]+'</span>')))}

/* ---------- garage with the car on a turntable ---------- */
let pv=null,gScene=null,gCam=null,gCar=null,gKey='',gA=.6,gDrag=null;
function garStage(){gScene=new THREE.Scene();gScene.background=new THREE.Color(0x0a1712);gCam=new THREE.PerspectiveCamera(34,1,.1,200);gScene.add(new THREE.HemisphereLight(0xeaf4ff,0x4a4438,1.05));const k=new THREE.DirectionalLight(0xfff0d8,.75);k.position.set(5,9,7);gScene.add(k);const r=new THREE.DirectionalLight(0x8fc8ff,.4);r.position.set(-7,4,-6);gScene.add(r);
 const bg=new THREE.TextureLoader().load('art/narrows.jpg'),wall=new THREE.Mesh(new THREE.PlaneGeometry(64,36),new THREE.MeshBasicMaterial({map:bg,color:0x8d8d8d}));wall.position.set(0,11,-26);gScene.add(wall);
 const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d'),q=g.createRadialGradient(256,256,20,256,256,256);q.addColorStop(0,'#59655f');q.addColorStop(.55,'#2a332f');q.addColorStop(1,'rgba(10,20,16,0)');g.fillStyle=q;g.fillRect(0,0,512,512);
 const fl=new THREE.Mesh(new THREE.CircleGeometry(26,48).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true}));fl.position.y=-.02;gScene.add(fl);
 const rg=new THREE.Mesh(new THREE.RingGeometry(3.7,3.85,64).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xffc531}));rg.position.y=.01;gScene.add(rg)}
window.stage=dt=>{const b=document.body.classList;if(!b.contains('menu'))return false;if(!b.contains('gar'))return true;if(!gScene)garStage();
 const key=[pv.car,pv.paint,pv.wheel,VP.ready].join();if(key!==gKey){gKey=key;if(gCar)gScene.remove(gCar);gCar=makeCar(pv.car,PAINTS[pv.paint][1],WHEELS[pv.wheel][1]);gCar.visible=true;gCar.userData.pass.visible=false;gScene.add(gCar)}
 if(!gDrag)gA+=dt*.45;gCar.rotation.y=gA;const w=innerWidth,h=innerHeight,p=h>w;gCam.aspect=w/h;gCam.position.set(0,2.5,p?26:12.5);gCam.lookAt(0,.85,0);if(p)gCam.setViewOffset(w,h,0,h*.2,w,h);else gCam.setViewOffset(w,h,(Math.min(330,w*.43)-122)/2,-h*.04,w,h);gCam.updateProjectionMatrix();renderer.render(gScene,gCam);rideSnap();return true};
$('mapO').addEventListener('pointerdown',e=>{if(document.body.classList.contains('gar')&&!e.target.closest('#shC,#nav,#shH'))gDrag=e.clientX});addEventListener('pointermove',e=>{if(gDrag!=null){gA+=(e.clientX-gDrag)*.012;gDrag=e.clientX}});addEventListener('pointerup',()=>gDrag=null);addEventListener('pointercancel',()=>gDrag=null);
// a tap on something you own is the choice itself: the car, paint or wheels change right then, no second button
function useRide(){const o=st.own;if(!o.c.includes(pv.car)||!o.p.includes(pv.paint)||!o.w.includes(pv.wheel)||pv.car===st.car&&pv.paint===st.paint&&pv.wheel===st.wheel)return;const nc=pv.car!==st.car;st.car=pv.car;st.paint=pv.paint;st.wheel=pv.wheel;if(!tempCar)buildCar();setDash();save();rideTag();beep(660,.1);if(nc)toast('Your ride: '+CARS[st.car].s)}
// the title shows the car you picked, not always the green one
const rideTag=()=>{$('mFree').querySelector('small').textContent='Free drive · '+(CARS[st.car].s||'');const im=$('mFree').querySelector('img');let p='';try{p=JSON.parse(localStorage.getItem('tacomaRide')||'{}')}catch(e){}const k=[st.car,st.paint,st.wheel].join();if(p&&p.k===k)im.src=p.u;else if(st.car===7&&!st.paint)im.src='art/ride7.webp';else if(st.car||st.paint)im.src='';im.style.visibility=im.getAttribute('src')?'':'hidden'};
let snapK='';function rideSnap(){const k=[st.car,st.paint,st.wheel].join();if(k===snapK||!gCar||gKey!==k+','+VP.ready||!VP.ready)return;snapK=k;const w=360,h=140,rt=new THREE.WebGLRenderTarget(w,h,{encoding:renderer.outputEncoding}),cm=new THREE.OrthographicCamera(-3.1,3.1,2.05,-.36,.1,60),bg=gScene.background,off=gScene.children.filter(o=>o.isMesh&&o!==gCar&&o.visible),r0=gCar.rotation.y,b=new Uint8Array(w*h*4),cc=renderer.getClearColor(new THREE.Color()).clone(),ca=renderer.getClearAlpha();
 gScene.background=null;off.forEach(o=>o.visible=false);gCar.rotation.y=0;cm.position.set(20,0,0);cm.lookAt(0,0,0);renderer.setClearColor(0,0);renderer.setRenderTarget(rt);renderer.clear();renderer.render(gScene,cm);renderer.readRenderTargetPixels(rt,0,0,w,h,b);renderer.setRenderTarget(null);renderer.setClearColor(cc,ca);gScene.background=bg;off.forEach(o=>o.visible=true);gCar.rotation.y=r0;rt.dispose();
 const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d'),d=g.createImageData(w,h);for(let y=0;y<h;y++)d.data.set(b.subarray((h-1-y)*w*4,(h-y)*w*4),y*w*4);g.putImageData(d,0,0);try{localStorage.setItem('tacomaRide',JSON.stringify({k,u:c.toDataURL('image/webp',.85)}))}catch(e){}rideTag()}
function drawGarage(){const G=$('garage');G.innerHTML='';if(!pv)pv={car:st.car,paint:st.paint,wheel:st.wheel};
 const C=el('div','cars');CARS.forEach((c,i)=>{const own=st.own.c.includes(i),b=el('button','rv'+(pv.car===i?' on':''),'<b>'+(c.s||c[0].split(' ').slice(-1)[0]).toUpperCase()+'</b><span>'+(own?(st.car===i?'Driving':'Owned'):c[2]?'🔒':'$'+c[1])+'</span>');b.onclick=()=>{pv.car=i;if(own){if(!st.own.p.includes(pv.paint))pv.paint=st.paint;if(!st.own.w.includes(pv.wheel))pv.wheel=st.wheel}useRide();drawGarage()};C.appendChild(b)});G.appendChild(C);
 const was=st.car,tc=tempCar;tempCar=null;st.car=pv.car;const v=vehSpec();st.car=was;tempCar=tc;
 G.appendChild(el('div','stt',[['Speed',v.v/1.42],['Pickup',v.a/2],['Handling',v.t*v.g/1.5]].map(q=>'<span>'+q[0]+'</span><div class="bar"><b style="width:'+Math.min(100,q[1]*100)+'%"></b></div>').join('')));
 const sw=(t,L,own,k)=>{G.appendChild(el('h4','',t));const W=el('div','sw');L.forEach((p,i)=>{const has=own.includes(i),b=el('button',pv[k]===i?'on':'',has?'':'<i>$'+p[2]+'</i>');b.style.background='#'+p[1].toString(16).padStart(6,'0');b.title=p[0];b.setAttribute('aria-label',p[0]);b.onclick=()=>{pv[k]=i;useRide();drawGarage()};W.appendChild(b)});G.appendChild(W)};
 sw('Paint: '+PAINTS[pv.paint][0],PAINTS,st.own.p,'paint');sw('Wheels: '+WHEELS[pv.wheel][0],WHEELS,st.own.w,'wheel');
 const need=[[CARS[pv.car][1],st.own.c,pv.car],[PAINTS[pv.paint][2],st.own.p,pv.paint],[WHEELS[pv.wheel][2],st.own.w,pv.wheel]].filter(q=>!q[1].includes(q[2])),cost=need.reduce((s,q)=>s+q[0],0),same=pv.car===st.car&&pv.paint===st.paint&&pv.wheel===st.wheel;
 const lk=CARS[pv.car][2]&&!st.own.c.includes(pv.car);const b=el('button','btn '+(lk||same?'dark':cost?(st.cash>=cost?'gold':'red'):'green'),lk?'🔒 '+CARS[pv.car][3].toUpperCase():same?'THIS IS YOUR RIDE':cost?(st.cash>=cost?'BUY IT · $'+cost:'NEED $'+(cost-st.cash)+' MORE'):'DRIVE THIS ONE');b.id='garBuy';b.disabled=same||lk;
 b.onclick=()=>{if(st.cash<cost){toast('Run some jobs first.');openSheet('tRace');return}if(cost){st.cash-=cost;need.forEach(q=>q[1].push(q[2]));beep(990,.15);setTimeout(()=>beep(1480,.3),120)}st.car=pv.car;st.paint=pv.paint;st.wheel=pv.wheel;if(!tempCar)buildCar();setDash();save();rideTag();$('garCash').textContent='$'+st.cash;drawGarage()};if(!same)G.insertBefore(b,G.querySelector('.stt'));
 G.appendChild(el('h4','','Upgrades'));UPS.forEach(u=>{const n=st.up[u[0]],p=u[3][n],d=el('div','up','<span><b>'+u[1]+' <span class="pp">'+'●'.repeat(n)+'○'.repeat(3-n)+'</span></b>'+u[2]+'</span>'),q=el('button','btn sm '+(p==null?'dark':st.cash>=p?'gold':'dark'),p==null?'MAX':'$'+p);q.disabled=p==null||st.cash<p;q.onclick=()=>{st.cash-=p;st.up[u[0]]++;beep(990,.2);save();$('garCash').textContent='$'+st.cash;drawGarage()};d.appendChild(q);G.appendChild(d)})}

/* ---------- trophies and today's goals ---------- */
const T=()=>st.sc,TRO=[['📍','First Find','Find a landmark',()=>st.found.length,1],['🧭','Half the Map','Find 24 landmarks',()=>st.found.length,24],['👑','City of Destiny','Find all '+LM.length,()=>st.found.length,LM.length],['📦','On the Clock','Finish a job',()=>T().jobs,1],['🚚','Driving Desk','Finish 10 jobs',()=>T().jobs,10],['💼','Logistics Legend','Finish 50 jobs',()=>T().jobs,50],['🙋','Carpool','Give 5 rides',()=>T().rides,5],['📖','First Week','Finish the story',()=>st.story,7],
['🏁','Green Flag','Finish a race',()=>T().races,1],['🥇','Gold Rush','Win a gold medal',()=>Object.values(st.medal).filter(m=>m===3).length,1],['🏆','Clean Sweep','Gold in every race',()=>Object.values(st.medal).filter(m=>m===3).length,RACES.length],['😎','Sorry, Dan','Beat Dan',()=>st.beat.Dan||0,1],['🧢','Caught Skyler','Beat Skyler',()=>st.beat.Skyler||0,1],['⚡','Smoked Jamar','Beat Jamar',()=>st.beat.Jamar||0,1],
['🚌','Exact Change','Finish a bus route',()=>T().buses,1],['🚛','Big Rig','Deliver a container',()=>T().hauls,1],['🅿️','Curb Master','Pass all 3 parking tests',()=>Object.keys(st.park).length,3],['🎙️','Tour Guide','Finish the city tour',()=>T().tours,1],['📷','Wish You Were Here','Take 3 postcards',()=>T().photos,3],['💨','Foot Down','Hit 65 mph',()=>T().top,65],['🛣️','Road Trip','Drive 50 miles',()=>T().mi,50],['🌎','Tacoma Local','Drive 250 miles',()=>T().mi,250],['🌙','Night Owl','Drive 5 miles at night',()=>T().night,5],['❄️','Snow Day','Drive 5 miles in snow',()=>T().snow,5],['💵','Payday','Earn $1,000 total',()=>T().earned,1000],['🤑','Big Money','Earn $10,000 total',()=>T().earned,10000],['🔑','Full Garage','Own every car',()=>st.own.c.length,CARS.length],['🔥','Three in a Row','Three-day daily streak',()=>st.daily.streak||0,3]];
const GOALS=[['Drive 6 miles',()=>T().mi,6],['Finish 2 jobs',()=>T().jobs,2],['Give someone a ride',()=>T().rides,1],['Finish 2 races',()=>T().races,2],['Beat a rival',()=>T().wins,1],['Visit 4 landmarks',()=>T().visits,4],['Pass a parking test',()=>T().parks,1],['Earn $250',()=>T().earned,250],['Take a postcard',()=>T().photos,1],['Drive 2 miles at night',()=>T().night,2]];
function today(){const d=dayStr();if(!st.dg||st.dg.d!==d){const k=d.split('-').map(Number),g=[],s=GOALS.map((_,i)=>i);for(let i=0;i<3;i++)g.push(s.splice(Math.floor(hash(k[2]*31+i*7,k[1]*12+k[0])*s.length),1)[0]);st.dg={d,g,b:g.map(i=>GOALS[i][1]()),p:[0,0,0]}}return st.dg}
const goalAt=i=>{const D=today(),q=GOALS[D.g[i]];return clamp(q[1]()-D.b[i],0,q[2])};
let troQ=[],troT=0;function pop(ic,a,b){troQ.push([ic,a,b])}
function drawTro(){const Z=$('trophies'),D=today(),s=T();Z.innerHTML='';Z.appendChild(el('h4','','Today’s goals')).style.marginTop='2px';D.g.forEach((g,i)=>Z.appendChild(el('div','gl','<span>'+GOALS[g][0]+'</span><div class="bar"><b style="width:'+goalAt(i)/GOALS[g][2]*100+'%"></b></div><em>'+(D.p[i]?'✓ PAID':'$40')+'</em>')));
 Z.appendChild(el('h4','','Trophies · '+TRO.filter((_,i)=>st.tro[i]).length+' of '+TRO.length));const G=el('div','trs');TRO.forEach((t,i)=>{const v=Math.min(t[4],t[3]());G.appendChild(el('div','tr'+(st.tro[i]?'':' no'),'<i>'+t[0]+'</i><span><b>'+t[1]+'</b>'+t[2]+(st.tro[i]||t[4]===1?'':' ('+Math.floor(v)+'/'+t[4]+')')+'</span>'))});Z.appendChild(G);
 Z.appendChild(el('h4','','Your numbers'));Z.appendChild(el('div','sts',[['Miles',s.mi.toFixed(1)],['Top speed',Math.round(s.top)+' mph'],['Total earned','$'+Math.round(s.earned)],['Jobs',s.jobs],['Rides given',s.rides],['Races',s.races],['Rivals beaten',s.wins],['Postcards',s.photos],['Crashes',s.bumps]].map(q=>'<div><b>'+q[1]+'</b>'+q[0]+'</div>').join('')))}
EXT.jobDone.push(j=>{st.sc.jobs++;if(j.ride)st.sc.rides++});EXT.crash.push(()=>st.sc.bumps++);
const endActU=endAct;endAct=function(m){if(act&&m){const k=act.t;if(k==='park'&&/^Parked/.test(m))st.sc.parks++;if(k==='bus'&&/^End of/.test(m))st.sc.buses++;if(k==='haul'&&/^Container/.test(m))st.sc.hauls++;if(k==='tour'&&/^Tour complete/.test(m))st.sc.tours++}endActU(m)};
{const f=$('phSnap').onclick;$('phSnap').onclick=()=>{f();st.sc.photos++}}
EXT.step.push((dt,live)=>{if(live){const v=Math.abs(car.v),d=MI(v*dt),s=st.sc;s.mi+=d;if(!tempCar)s.top=Math.max(s.top,v*1.1);if(env.night>.9)s.night+=d;if(st.season===2)s.snow+=d;
  $('spB').firstChild.style.width=Math.min(100,v/70*100)+'%'}
 if(st.cash>lastCash)st.sc.earned+=st.cash-lastCash;lastCash=st.cash;
 if((uiT-=dt)<=0){uiT=.5;if(live){for(const l of LM)if(Math.hypot(l.x-car.x,l.z-car.z)<120&&lastVis!==l.id){lastVis=l.id;st.sc.visits++}
   TRO.forEach((t,i)=>{if(!st.tro[i]&&t[3]()>=t[4]){st.tro[i]=1;pop(t[0],'TROPHY: '+t[1].toUpperCase(),t[2]);save()}});
   const D=today();D.g.forEach((g,i)=>{if(!D.p[i]&&goalAt(i)>=GOALS[g][2]){D.p[i]=1;st.cash+=40;pop('🎯','GOAL DONE +$40',GOALS[g][0]);if(D.p.every(Boolean)){st.cash+=100;pop('🎉','ALL GOALS DONE +$100','New ones tomorrow')}save()}})}}
 if(live){if(troT>0&&(troT-=dt)<=0)$('tro').className='';if(troT<=0&&troQ.length&&!$('res').className){const q=troQ.shift();$('tro').innerHTML='<i>'+q[0]+'</i><span><b>'+q[1]+'</b>'+q[2]+'</span>';$('tro').className='on';troT=3.4;beep(784,.15);setTimeout(()=>beep(1047,.15),120);setTimeout(()=>beep(1568,.35),240)}}});

/* ---------- rivals ---------- */
let rv=null;
function rivalOff(){if(rv){scene.remove(rv.g);if(rv.lab)scene.remove(rv.lab);rv=null}}
const startRace2=startRace;startRace=function(r){startRace2(r);rivalOff();$('res').className='';resT=0;const R=RIV[st.rival];if(!race||!R||!R[2]||pp)return;
 const {P,c}=racePath(r);
 const n=st.rival,cl={Dan:[1,0xb4bac0],Skyler:[0,0xa3151c],Jamar:[2,0x1d4f91]}[n],g=makeCar(cl[0],cl[1],0xb9bec4);g.visible=true;g.userData.pass.visible=false;scene.add(g);const lab=label(n.toUpperCase(),'#0a5130',1);scene.add(lab);rv={n,g,lab,P,c,i:0,T:PAR[r.id]*R[2],done:false,h:car.h,o:3.4,sl:0,bo:0,bc:4,hit:0};rivalAt(0)};
function rivalAt(f){const L=rv.c[rv.c.length-1],d=clamp(f,0,1)*L;let i=rv.i;while(i<rv.P.length-2&&rv.c[i+1]<d)i++;rv.i=i;const a=rv.P[i],b=rv.P[i+1],u=(d-rv.c[i])/((rv.c[i+1]-rv.c[i])||1);let j=i;while(j<rv.P.length-1&&rv.c[j]<d+9)j++;const px=a[0]+(b[0]-a[0])*u,pz=a[1]+(b[1]-a[1])*u,h=j>i&&rv.c[j]-d>2?Math.atan2(rv.P[j][0]-px,-(rv.P[j][1]-pz)):rv.h;let q=h-rv.h;while(q>Math.PI)q-=2*Math.PI;while(q<-Math.PI)q+=2*Math.PI;rv.h+=q*.15;const x=a[0]+(b[0]-a[0])*u+Math.cos(rv.h)*rv.o,z=a[1]+(b[1]-a[1])*u+Math.sin(rv.h)*rv.o;rv.x=x;rv.z=z;rv.g.position.set(x,hAt(x,z)+.26,z);rv.g.rotation.y=-(rv.h+(rv.sl||0));rv.lab.position.set(x,hAt(x,z)+4.2,z)}
let cdL='';
EXT.step.push((dt,live)=>{if(race&&live){const t=race.go>0?String(Math.ceil(race.go)):race.t<.8?'GO!':'';if(t!==cdL){cdL=t;const c=$('cd');c.className='';if(t){c.textContent=t;void c.offsetWidth;c.className='on'}}}else if(!race&&cdL){cdL='';$('cd').className=''}
 if(!rv)return;if(!race||race.r===undefined){if(!rv.hold)rivalOff();else if((rv.hold-=dt)<=0)rivalOff();return}
 if(race.go>0){rivalAt(0)}else if(live){// a gentle pull-away, then a steady pace; eases off a little when far ahead
  rv.f=(rv.f||0)+dt/rv.T*Math.min(1,.35+race.t*.16)*rivalPace(dt);rivalAt(rv.f);if(rv.f>=1&&!rv.done){rv.done=race.t;say(rv.n,BRAG[rv.n])}}
 const s=clamp(camera.position.distanceTo(rv.lab.position)*.075,3,70);rv.lab.scale.set(s,s*.1875,1);
 if(race.go<=0&&live){let p=0,pts=race.pts,tot=courseLen(race);for(let k=1;k<race.i;k++)p+=Math.hypot(pts[k][0]-pts[k-1][0],pts[k][1]-pts[k-1][1]);const a=pts[race.i-1],b=pts[race.i],sl=Math.hypot(b[0]-a[0],b[1]-a[1]);p+=Math.max(0,sl-Math.hypot(b[0]-car.x,b[1]-car.z));$('signS').textContent=(p/tot>=(rv.f||0)&&!rv.done?'1st':'2nd')+' · '+$('signS').textContent}});
const BRAG={Dan:"Laurie's gonna love this.",Skyler:"Told you mine's faster.",Jamar:'Smooth. Real smooth.'},SORE={Dan:'I had the parking brake on.',Skyler:'Rematch. Right now.',Jamar:'Okay, okay. You got me.'};

/* ---------- results card ---------- */
let resT=0;
function raceCard(rr,win,m,msg){st.sc.races++;let line='',f='';if(rv){const beat=!rv.done;f=face(rv.n);line='<br>'+(beat?'You beat '+rv.n+'! +$40':rv.n+' got there '+(rr.t-rv.done).toFixed(1)+' s ahead.')+' <i>“'+(beat?SORE:BRAG)[rv.n]+'”</i>';vo(rv.n+(beat?'_sore':'_brag'));if(beat){st.cash+=40;st.sc.wins++;st.beat[rv.n]=(st.beat[rv.n]||0)+1}rv.hold=6}
 const two=msg.startsWith('Player');showRes(['🏁','🥉','🥈','🥇'][m],two?'2-player race':rr.r.n,(two?msg:'<b>'+rr.t.toFixed(1)+' s</b>'+(win?(rr.old?' · new best!':' · first time set'):' · best '+st.best[rr.r.id].toFixed(1)+' s')+' · +$'+rr.pay)+line,f,two?null:()=>startRace(rr.r));save()}
function showRes(ic,t,p,f,again){const e=$('res');e.innerHTML='<div class="h"><i class="m">'+ic+'</i>'+(f||'')+'<div><h3>'+t+'</h3><p>'+p+'</p></div></div>';if(again){const r=el('div','r2');const a=el('button','btn gold sm','RACE AGAIN'),o=el('button','btn dark sm','OK');a.onclick=()=>{hideRes();again()};o.onclick=hideRes;r.append(a,o);e.appendChild(r)}e.className='on';resT=again?10:4}
function hideRes(){$('res').className='';resT=0}
EXT.step.push((dt,live)=>{if(live&&resT>0&&(resT-=dt)<=0)hideRes()});

/* ---------- faces on talk, jobs and story ---------- */
say=function(who,t){const b=$('bal');b.innerHTML=face(who)+'<span><b></b> </span>';b.querySelector('b').textContent=who+':';b.lastChild.appendChild(document.createTextNode(t));b.style.display='flex';balT=5};
const makeOffersU=makeOffers;makeOffers=function(){makeOffersU();[...$('offers').children].forEach((e,i)=>{const o=offers[i],p=el('div','ph');p.appendChild(e.firstChild);if(o.ride)p.insertAdjacentHTML('beforeend',face(o.who));e.insertBefore(p,e.firstChild);e.querySelector('div:not(.ph) span').textContent='From '+o.a.n+' · '+MI(o.d).toFixed(1)+' mi · '+fmt(o.time)+' on the clock';e.appendChild(el('em','cash','$'+o.pay)).style.fontStyle='normal'});$('cashB').textContent='$'+st.cash};
$('jobChip').onclick=()=>{$('cashB').textContent='$'+st.cash;$('jobO').style.display='grid'};
{const f=storyPanel;storyPanel=function(i,t,x,g2,fn){f(i,t,x,g2,fn);const o=$('storyO').querySelector('.fc');if(o)o.remove();$('storyO').insertAdjacentHTML('beforeend',face(x.includes(':')?x.split(':')[0]:'Zach'))}}

/* ---------- recorded crew voices ---------- */
// file name, then the words shown on screen; a missing recording just leaves the text
const LINES={Dan:['Smells like the tideflats today.','Laurie says hi. She also says slow down.',"My back can't take another pothole."],Skyler:['Turn the radio up!','You missed the turn. Kidding. Maybe.','Come on, this thing goes faster than that.'],Jamar:['Nice ride. Is that new paint?','I could go for a burger on 6th Ave after this.','Smooth driving. Keep it up.'],Andrew:['Take Ruston Way if you can. Best view in town.','You ever see the mountain this clear?','Mind the potholes. Grit City, baby.'],Mark:['Watch the speed on the bridge, it gets windy.','Think we have time for nine holes?','Nice and easy through this turn.'],Bill:['My cousin swears he saw an octopus under the Narrows.',"I've got a meeting at three. It's three.","Don't tell the boss we came this way."],Brian:['So anyway, where was I? Oh, right. Everything.','I know a shortcut. I think. Give me a minute.',"Are you listening? Good, because there's more."]};
const VOF={};Object.keys(LINES).forEach(n=>LINES[n].forEach((t,i)=>VOF[n+t]=n+'_'+(i+1)));['Dan','Skyler','Jamar'].forEach(n=>{VOF[n+BRAG[n]]=n+'_brag';VOF[n+SORE[n]]=n+'_sore'});
const VOB={};let voSrc=null,voG=null,voN=0;
function voStop(){voN++;if(voSrc){try{voSrc.stop()}catch(e){}voSrc=null}}
function vo(k){voStop();if(!k||!ac||!sndOn||st.novo)return;const id=voN;(VOB[k]||(VOB[k]=fetch('art/vo/vo_'+k+'.mp3').then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(b=>new Promise((ok,no)=>ac.decodeAudioData(b,ok,no))))).then(b=>{if(id!==voN||!sndOn)return;if(!voG){voG=ac.createGain();voG.gain.value=1.15;voG.connect(OUT())}voSrc=ac.createBufferSource();voSrc.buffer=b;voSrc.connect(voG);voSrc.start();balT=Math.max(balT,b.duration+.6)}).catch(()=>{})}
{const f=say;say=(who,t)=>{f(who,t);vo(VOF[who+t])}}
{const f=storyPanel;storyPanel=(i,t,x,g2,fn)=>{f(i,t,x,g2,fn);const m=/^Chapter (\d+)/.exec(t);vo(m?'story'+(m[1]-1):'')}}
{const f=$('toTitle').onclick;$('toTitle').onclick=()=>{voStop();f()};const q=$('stQuit').onclick;$('stQuit').onclick=()=>{voStop();q()}}
{let last={};window.chatLine=who=>{const L=LINES[who];if(!L)return CHAT[Math.random()*CHAT.length|0];let i;do i=Math.random()*L.length|0;while(i===last[who]);last[who]=i;return L[i]}}

/* ---------- first drive lesson ---------- */
const LES=[['Hold GAS to go',()=>car.v>12],['Slide the left pad to steer',()=>Math.abs(car.steer)>.4],['Hold BRAKE to stop',()=>car.braking||car.v<-1],['Tap 👁 for another view',()=>st.view!==lesV],['Tap AUTO to sit back and ride along',()=>auto||lesT>9]];
let lesI=-1,lesV=0,lesT=0;
function lesson(i){lesI=i;lesT=0;if(i<0||i>=LES.length){$('tut').className='';lesI=-1;if(i>0){st.tut=1;save();pop('🎓','LESSON DONE','The whole city is yours')}return}lesV=st.view;let t=LES[i][0];if(i===1&&st.wheelCtl)t='Turn the wheel to steer';$('tut').firstChild.textContent=(i+1)+'/'+LES.length+'  '+t;$('tut').className='on'}
$('tut').lastChild.onclick=()=>{st.tut=1;save();lesson(-1)};
EXT.step.push((dt,live)=>{if(lesI<0||!live)return;lesT+=dt;if(lesT>.8&&LES[lesI][1]()){beep(900,.12);lesson(lesI+1)}});
const start3=start;start=function(m){start3(m);rivalOff();hideRes();lesson(-1)};
const cruiseGo=()=>{start('free');if(!st.tut&&!st.found.length&&st.sc.mi<1)lesson(0)};
$('mFree').onclick=cruiseGo;$('mJobs').onclick=()=>start('jobs');$('mStory').onclick=()=>{start('story');storyNext()};

/* ---------- title ---------- */
// the poster comes alive once the film is ready; the still stays if it can't play
{const v=document.createElement('video'),go=()=>{const p=v.play();if(p)p.catch(()=>{})};v.muted=true;v.loop=true;v.playsInline=true;v.setAttribute('playsinline','');v.setAttribute('muted','');v.preload='auto';if(INAPP||IOS)fetch('art/title.mp4').then(r=>r.blob()).then(b=>{v.src=URL.createObjectURL(new Blob([b],{type:'video/mp4'}));if(!playing)go()}).catch(()=>{});else v.src='art/title.mp4';v.id='tVid';$('tArt').prepend(v);
 v.addEventListener('playing',()=>$('tArt').classList.add('live'));v.addEventListener('error',()=>v.remove());$('title').addEventListener('pointerdown',()=>{if(v.paused)go()});go();
 let was=true;EXT.step.push(()=>{const on=!playing&&!document.body.classList.contains('menu');if(on!==was){was=on;on?go():v.pause()}})}
function drawSnd(){$('sndBtn').textContent=!sndOn?'🔇 Sound off':ac?'🔊 Sound on':'🔇 Tap for sound'}
$('sndBtn').onclick=e=>{e.stopPropagation();if(!ac){sndOn=true;audio();if(ac)ac.resume()}else sndOn=!sndOn;if(!sndOn&&ac)engG.gain.value=tireG.gain.value=rainSG.gain.value=hornG.gain.value=0;st.mute=!sndOn;save();drawSnd()};
$('title').addEventListener('pointerdown',e=>{if(!ac&&sndOn&&!e.target.closest('#sndBtn')){audio();if(ac)ac.resume();drawSnd()}});
function drawTitle(){$('tCash').textContent='$'+st.cash;drawSnd();if(!SEGS.length)return;const D=today(),i=D.p.findIndex(q=>!q);$('ldBar').style.display='none';
 $('load').textContent=!st.tut&&!st.found.length?'🎓 FIRST DRIVE: learn the controls':i<0?'🎉 Today’s goals are done. '+st.found.length+' of '+LM.length+' landmarks found.':'🎯 TODAY: '+GOALS[D.g[i]][0]+' for $40';$('tStrip').onclick=()=>{!st.tut&&!st.found.length?(start('free'),lesson(0)):openSheet('tTro')};
 // a line of live progress on each plate
 const sm=(e,t)=>{e.querySelector('small').textContent=t},go=n=>$('tMenu').querySelector('[data-go='+n+']'),nR=RACES.filter(r=>st.best[r.id]).length,nT=TRO.filter((t,i)=>st.tro[i]).length;
 rideTag();sm($('mJobs'),st.done?st.done+(st.done===1?' job done':' jobs done'):'Deliver and earn');sm($('mStory'),st.story>=STORY.length?'Finished ✓':'Chapter '+((st.story||0)+1)+' of '+STORY.length);
 sm(go('tRace'),nR+'/'+RACES.length+' raced');sm(go('tFun'),'Bus and haul');sm(go('tMap'),st.found.length+'/'+LM.length+' found');sm(go('tGar'),'Paint and cars');sm(go('tTro'),nT+'/'+TRO.length+' won');sm(go('tSet'),'Your setup')}
{const f=$('toTitle').onclick;$('toTitle').onclick=()=>{if(act)endAct();race=null;job=null;hideRes();lesson(-1);save();f();$('street').style.display='none';drawTitle()}}
const ldT=setInterval(()=>{if(SEGS.length&&!$('mFree').disabled){clearInterval(ldT);$('title').querySelectorAll('.btn,#tCr button').forEach(b=>b.disabled=false);drawTitle();const w=BOOT.want;BOOT.want=null;if(w){if(!['mFree','mJobs','mStory'].includes(w.id))BOOT.hide();w.click()}return}if(BOOT.on)BOOT.pct(.6*(LD.d/Math.max(LD.n,8)*.6+LD.part*.4),'Loading Tacoma');if(/^Could/.test($('load').textContent)&&BOOT.on){BOOT.want=null;BOOT.hide()}if(!/^Could/.test($('load').textContent))$('load').textContent='Loading the city… '+Math.round(LD.d/Math.max(LD.n,8)*60+LD.part*40)+'%';$('ldBar').firstChild.style.width=LD.d/Math.max(LD.n,8)*60+LD.part*40+'%'},120);
$('tCash').textContent='$'+st.cash;

/* ---------- Back button, Escape, controller ---------- */
window.goBack=()=>{if(BOOT.on)return 1;if($('shotO').style.display==='grid'){$('shotX').onclick();return 1}if(ph){$('phDone').onclick();return 1}if($('mapO').style.display==='grid'){closeSheet();return 1}if($('jobO').style.display==='grid'){$('jobX').onclick();return 1}if(playing){openMenu();return 1}return 0};
addEventListener('keydown',e=>{if(e.code==='Escape')goBack()});
let gpOn=false,gpB=[];EXT.step.push(()=>{let g=null;try{g=[...(navigator.getGamepads?navigator.getGamepads():[])].find(q=>q&&q.connected)}catch(e){}if(!g)return;const b=i=>g.buttons[i]&&(g.buttons[i].pressed||g.buttons[i].value>.3),x=Math.abs(g.axes[0]||0)>.12?g.axes[0]:0,any=x||b(7)||b(6)||b(0)||b(1);
 if(any)gpOn=true;if(gpOn){if(!auto||x){inp.steer=x}inp.gas=b(7)||b(0)?1:0;inp.brake=b(6)||b(1)?1:0;inp.eb=b(5)?1:0;if(!any)gpOn=false;}
 [[3,()=>toggleView()],[9,()=>$('mapO').style.display==='grid'?closeSheet():openMenu()],[2,()=>setAuto(!auto)]].forEach(q=>{const d=b(q[0]);if(d&&!gpB[q[0]]&&(playing||q[0]===9))q[1]();gpB[q[0]]=d})});

/* ---------- keep it smooth: picture quality follows how fast this phone can draw ---------- */
const QN=['Best','Balanced','Fast','Fastest'];
function setLv(l){st.lv=l;st.slow=l>1;resize();hCx=tCx=1e9}
const AQ={bad:0,good:0,from:0,lock:0,tries:0,skip:1,
 reset(){this.bad=this.good=this.from=this.lock=this.tries=0;this.skip=1},
 // one reading = average frames a second over about 3 seconds of driving
 sample(fps){if(st.q!=='auto'||this.lock)return;if(this.skip>0){this.skip--;return}
  if(this.from){const f=this.from;this.from=0;if(fps<f*1.12&&fps>=26){/* less detail did not help, so the phone itself holds the speed there: go back and leave it */this.lock=1;setLv(st.lv-1);save();return}}
  if(fps<40){this.good=0;if(++this.bad>=2&&st.lv<3){this.bad=0;if(this.up){this.up=0;this.lock=1}else this.from=fps;this.skip=1;setLv(st.lv+1);save()}return}
  this.bad=0;if(fps>54&&st.lv>0){if(++this.good>=10&&this.tries<2){this.good=0;this.tries++;this.up=1;this.skip=1;setLv(st.lv-1);save()}}else this.good=0}};
if(!navigator.webdriver){let t0=0,n=0,lt=0;const tick=t=>{requestAnimationFrame(tick);if(!playing||document.hidden){t0=0;return}if(!t0||t-lt>700){/* just started, or a one-off hitch such as a menu */t0=lt=t;n=0;return}lt=t;n++;if(t-t0>3000){AQ.sample(n*1000/(t-t0));t0=t;n=0}};requestAnimationFrame(tick)}
document.addEventListener('visibilitychange',()=>{if(!ac)return;if(document.hidden){save();ac.suspend()}else ac.resume()});
$('speed').insertAdjacentHTML('beforeend','<div id="spB"><b></b></div>');
Object.assign(window.__x,{AQ,setLv,get rv(){return rv},TRO,GOALS,today,openSheet,UPS});

/* ---------- the mission tile: next turn on top, distance or clock below. Its full name flashes small at the bottom when a job changes, or on a tap ---------- */
const MIS={l:'M18 20V11a3 3 0 0 0-3-3H5M9 4L5 8l4 4',r:'M6 20V11a3 3 0 0 1 3-3h10M15 4l4 4-4 4',u:'M18 20V9a5 5 0 0 0-10 0v8M4 13l4 4 4-4',s:'M12 21V4M6 10l6-6 6 6',d:'M4 19c0-9 5-5 8-9s1-6 7-6M9 20c0-6 4-4 7-8s1-3 4-3'},mis={k:'',t:''};
function misPop(t){const e=$('street');e.textContent=t;e.style.opacity=0;e.style.display='block';stShow=2.6}
function misDraw(){const on=playing&&!st.nomis&&$('sign').style.display==='block';$('mis').classList.toggle('on',on);if(!playing)mis.t='';if(!on)return;
 let P=$('signS').textContent.split(' · '),pos='',a='',b='',k='s';if(/^(1st|2nd)$/.test(P[0]))pos=P.shift();
 if(/^[↰↱⮌] /.test(P[0])){k={'↰':'l','↱':'r','⮌':'u'}[P[0][0]];a=P.shift().slice(2);if(!/ mi$|^\d.* s$|left$/.test(P[0]||''))P.shift()}else if(P[0]==='Straight ahead')P.shift();
 // facing away from the blue line: say turn around, not straight on
 if(route.pts&&route.pts[route.i+1]){const A=route.pts[route.i],B=route.pts[route.i+1],L=Math.hypot(B.x-A.x,B.z-A.z)||1;if(((B.x-A.x)*Math.sin(car.h)-(B.z-A.z)*Math.cos(car.h))/L<-.5){k='u';a=''}}
 const mi=P.find(p=>/^[\d.]+ mi$/.test(p)),left=P.find(p=>/ left$/.test(p));
 if(race){a=a||mi||'';b=race.go>0?'Get ready':(pos?pos+' ':'')+race.t.toFixed(0)+' s'}
 else if(left){a=a||mi;b='⏱ '+left.replace(' left','')}
 else if(act&&!mi){a=P[0]||a;b=P[1]||''}
 else if(a)b=mi||P[0]||'';else{a=mi||P[0]||'';b=''}
 if(act&&act.icon)k=act.icon;if(k!==mis.k){mis.k=k;$('misP').setAttribute('d',MIS[k])}if($('misA').textContent!==a)$('misA').textContent=a;if($('misB').textContent!==b)$('misB').textContent=b;$('misB').style.display=b?'':'none';
 // say the name once when a job, race or tour sets a new goal; the free-drive landmark hint stays quiet
 const t=$('signT').textContent,q=t.replace(/[\d…]+/g,'');if(q!==mis.t){mis.t=q;if((job||act||guide)&&!race)misPop(t)}}
setInterval(misDraw,150);$('mis').onclick=()=>misPop($('signT').textContent);

/* ---------- title plates: Cruise revs and drives off, the rest click ---------- */
function rev(){if(!ac||!sndOn)return;try{const t=ac.currentTime,o=ac.createOscillator(),o2=ac.createOscillator(),f=ac.createBiquadFilter(),g=ac.createGain();o.type=o2.type='sawtooth';[[o,1],[o2,1.505]].forEach(([q,k])=>{q.frequency.setValueAtTime(52*k,t);q.frequency.exponentialRampToValueAtTime(190*k,t+.34);q.frequency.exponentialRampToValueAtTime(95*k,t+.75);q.connect(f);q.start(t);q.stop(t+.8)});f.type='lowpass';f.frequency.setValueAtTime(380,t);f.frequency.exponentialRampToValueAtTime(1900,t+.34);g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.13,t+.07);g.gain.exponentialRampToValueAtTime(.001,t+.78);f.connect(g);g.connect(OUT())}catch(e){}}
{const b=$('mFree'),f=b.onclick;b.onclick=e=>{if(b.classList.contains('go'))return;if(matchMedia('(prefers-reduced-motion:reduce)').matches){f(e);return}if(!ac&&sndOn){audio();if(ac)ac.resume()}b.classList.add('go');rev();setTimeout(()=>{b.classList.remove('go');f(e)},430)};
 $('tMenu').addEventListener('click',e=>{const q=e.target.closest('.pl');if(q&&q!==b)beep(210,.07)},true);
 const cr=document.querySelector('.p-story .crew'),fit=()=>{const h=cr.clientHeight;if(h)cr.style.setProperty('--cx',-7*h+'px')};addEventListener('resize',()=>setTimeout(fit,60));setTimeout(fit,0);setInterval(()=>{if(!playing)fit()},1500)}
