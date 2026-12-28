"use strict";
/* Tacoma Cruise 6.1: a garage at every home you own, sightseeing voice, holiday lights, the ferry ride, car washes, drive-through orders, the phone check panel */

/* ---------- sightseeing: on a Sunday drive each landmark you pass gets one short line, written and spoken ---------- */
const SEE={seen:new Set(),cool:0,r:null};
EXT.step.push((dt,live)=>{if(!SUN.r){SEE.r=null;return}if(SEE.r!==SUN.r){SEE.r=SUN.r;SEE.seen.clear();SEE.cool=7}if(!live||st.nosee)return;SEE.cool-=dt;if(SEE.cool>0)return;
 let b=null,bd=235;for(const l of LM){if(!l.t||SEE.seen.has(l.id))continue;const d=Math.hypot(l.x-car.x,l.z-car.z);if(d<bd){bd=d;b=l}}if(!b)return;
 SEE.seen.add(b.id);SEE.cool=10;const dx=b.x-car.x,dz=b.z-car.z,f=dx*Math.sin(car.h)-dz*Math.cos(car.h),s=dx*Math.cos(car.h)+dz*Math.sin(car.h),w=Math.abs(s)<Math.abs(f)*.45?(f>0?'ahead':'behind you'):s>0?'on your right':'on your left';
 toast(b.n+', '+w+'. '+b.t);toastT=7.5;speak(b.n+', '+w+'. '+b.t)});

/* ---------- holiday lights: strings of coloured bulbs along the eaves and the shop roofs around you ---------- */
const HOL={P:null,x:1e9,z:1e9,on:null,N:5200};
const holWant=()=>{const m=st.hol|0;if(m)return m===1;const d=new Date(),M=d.getMonth();return M===11||M===0&&d.getDate()<=6};
const HOLC=[[1,.16,.12],[.2,.95,.3],[1,.78,.2],[.25,.5,1],[1,.96,.86]],holHt=k=>k==='F'||k==='V'?5.5:k==='S'?5.3:k==='C'?2.7:k==='M'?5.6:2.5;
function holBuild(){const P=[],C=[],N=HOL.N,cx=car.x,cz=car.z;let n=0;const pt=(x,y,z,c)=>{if(n>=N)return;P.push(x,y,z);C.push(c[0],c[1],c[2]);n++};
 for(const o of HOMES){if(Math.abs(o.x-cx)>190||Math.abs(o.z-cz)>190||!(o.w>0&&o.d>0))continue;const hk=hrnd(o.k,77);if(hk>.62)continue;const L=o.L||(o.L=layoutHouse(o));if(L.kind==='G')continue;
  const y=L.fl+holHt(L.kind)-.08,z=L.D/2+.22,warm=hk<.2,m=Math.max(4,Math.round(L.W/.42));for(let i=0;i<=m;i++){const X=-L.W/2+L.W*i/m;pt(o.x+L.r[0]*X+L.f[0]*z,y,o.z+L.r[1]*X+L.f[1]*z,warm?HOLC[4]:HOLC[(i+(o.k|0))%4])}}
 for(const b of BL){if(Math.abs(b.x-cx)>260||Math.abs(b.z-cz)>260||!b.pts||b.h<6||b.h>60)continue;const c=HOLC[b.q%3===0?4:b.q%5],y=b.top+.12,p=b.pts;for(let i=0;i<p.length;i++){const a=p[i],e=p[(i+1)%p.length],l=Math.hypot(e.x-a.x,e.y-a.y),m=Math.max(1,Math.round(l/1.1));for(let k=0;k<m;k++)pt(a.x+(e.x-a.x)*k/m,y,a.y+(e.y-a.y)*k/m,b.q%3===0?c:HOLC[(k+b.q)%4])}}
 if(!HOL.P){const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.BufferAttribute(new Float32Array(N*3),3));G.setAttribute('color',new THREE.BufferAttribute(new Float32Array(N*3),3));HOL.P=new THREE.Points(G,new THREE.PointsMaterial({size:.5,vertexColors:true,sizeAttenuation:true,transparent:true,depthWrite:false,fog:true}));HOL.P.frustumCulled=false;HOL.P.renderOrder=3;scene.add(HOL.P)}
 const G=HOL.P.geometry;G.attributes.position.array.set(P);G.attributes.color.array.set(C);G.attributes.position.needsUpdate=G.attributes.color.needsUpdate=true;G.setDrawRange(0,n);HOL.x=cx;HOL.z=cz}
EXT.step.push(()=>{const on=holWant()&&playing&&!st.slow;if(!on){if(HOL.P)HOL.P.visible=false;HOL.on=false;return}if(!HOL.on||Math.hypot(car.x-HOL.x,car.z-HOL.z)>55){try{holBuild()}catch(e){st.hol=2;return}}HOL.on=true;HOL.P.visible=true;const n=env.night||0;HOL.P.material.size=.42+.4*n;HOL.P.material.opacity=.7+.3*n});

/* ---------- places with a lane to drive through: car washes ---------- */
const WSL=[[793.5,1505.45,-1,.007,-1,7,'North 21st Street'],[3432.98,4361.69,-.864,.504,-1,7,'South Tacoma Way'],[-900.26,-460.02,-.009,1,1,7,'North Pearl Street'],[-526.56,2986.36,1,-.018,-1,7,'South 12th Street'],[4594.49,3724.68,.987,-.159,1,7,'Puyallup Avenue']],WSH=[];
WSL.forEach(d=>{const vx=-d[3]*d[4],vz=d[2]*d[4],fx=-vz,fz=vx,X=d[0]+vx*(d[5]+12),Z=d[1]+vz*(d[5]+12),at=(a,b)=>[X+fx*a-fz*b,Z+fz*a+fx*b];WSH.push({x:X,z:Z,fx,fz,at,st:d[6],n:'Narrows Suds Car Wash',in:0,t:0,br:[]})});
{const onW=(x,z)=>{for(const d of WSH){const dx=x-d.x,dz=z-d.z;if(Math.abs(dx)<21&&Math.abs(dz)<21&&Math.abs(dx*d.fx+dz*d.fz)<14&&Math.abs(-dx*d.fz+dz*d.fx)<13.5)return true}return false},p0=onPad;onPad=(x,z)=>p0(x,z)||onW(x,z)}
EXT.loaded.push(()=>{const sg=lazyTex(512,128,(g,w,h)=>{g.fillStyle='#1668b8';g.fillRect(0,0,w,h);g.strokeStyle='#fff';g.lineWidth=8;g.strokeRect(8,8,w-16,h-16);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';g.font='bold 74px "Trebuchet MS",Verdana,sans-serif';g.fillText('CAR WASH  $5',w/2,h/2+4)}),sm=new THREE.MeshLambertMaterial({map:sg,emissive:0xffffff,emissiveMap:sg,emissiveIntensity:.15});sm.dim=.8;glowMats.push(sm);
 const pm=new THREE.MeshLambertMaterial({color:0x4b4f54,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6}),bm=[0x2f7fd6,0xe23b3b].map(c=>new THREE.MeshLambertMaterial({color:c}));
 WSH.forEach(d=>{const g=new THREE.Group(),lane=[-6,-3,0,3,6].map(a=>hAt(...d.at(a,5.5))),y=Math.max(...lane);g.position.set(d.x,y,d.z);g.rotation.y=Math.atan2(-d.fz,d.fx);d.y=y;
  const pl=(w,h,m,x,yy,z,r)=>{const q=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m);q.position.set(x,yy,z);q.rotation.y=r;g.add(q)};
  // two walls with a blue stripe, a flat roof, a sign over each end and one on a pole by the road
  [2.9,8.1].forEach(z=>{box(g,12,5,.4,0xf1f3f4,0,-1.6,z);box(g,12.04,.5,.46,0x1668b8,0,2.1,z)});box(g,12.6,.32,6.2,0xdfe3e6,0,3.4,5.5);box(g,12.7,.5,6.3,0x1668b8,0,3.72,5.5);
  pl(5.2,1.1,sm,-6.38,4.35,5.5,-Math.PI/2);pl(5.2,1.1,sm,6.38,4.35,5.5,Math.PI/2);box(g,.1,1.2,5.4,0x0f4f90,-6.3,3.8,5.5);box(g,.1,1.2,5.4,0x0f4f90,6.3,3.8,5.5);
  box(g,.36,6.4,.36,0x54585c,-11.6,-.8,10.6);box(g,.3,1.5,5.6,0x0f4f90,-11.6,5.2,10.6);pl(5.2,1.1,sm,-11.43,5.95,10.6,Math.PI/2);pl(5.2,1.1,sm,-11.77,5.95,10.6,-Math.PI/2);
  scene.add(g);weld(g);chunks.push({m:g,x:d.x,z:d.z,far:800,r:18});
  // the brushes turn on their own, so they stay out of the welded block
  const B=new THREE.Group();B.position.copy(g.position);B.rotation.y=g.rotation.y;[[-2,3.75],[-2,7.25],[2.6,3.75],[2.6,7.25]].forEach((q,i)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(.55,.55,2.7,7),bm[i%2]);m.position.set(q[0],1.5,q[1]);B.add(m);d.br.push(m)});
  {const m=new THREE.Mesh(new THREE.CylinderGeometry(.45,.45,4.4,7),bm[1]);m.rotation.x=Math.PI/2;m.position.set(.3,2.95,5.5);B.add(m);d.top=m}scene.add(B);chunks.push({m:B,x:d.x,z:d.z,far:260,r:14});
  const p=[],ix=[],A=13,Q=9;for(let j=0;j<=Q;j++)for(let i=0;i<=A;i++){const a=-13+26*i/A,b=-5.5+18*j/Q,q=d.at(a,b);p.push(q[0],hAt(q[0],q[1])+.17,q[1]);if(i&&j){const k=j*(A+1)+i,l=k-A-1;ix.push(l-1,k-1,k,l-1,k,l)}}
  const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(p,3));G.setIndex(ix);G.computeVertexNormals();const m=new THREE.Mesh(G,pm);m.receiveShadow=true;scene.add(m);chunks.push({m,x:d.x,z:d.z,far:700,r:20});
  [2.9,8.1].forEach(b=>{const c=d.at(0,b),o={x:c[0],z:c[1],w:12,d:.5,a:Math.atan2(d.fz,d.fx),h:3.4};o.c=Math.cos(o.a);o.s=Math.sin(o.a);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const k=(Math.floor(c[0]/CELL)+i)+','+(Math.floor(c[1]/CELL)+j);(bGrid.get(k)||bGrid.set(k,[]).get(k)).push(o)}});
  postPut(postG,...d.at(-11.6,10.6),.35,'sign')})});
EXT.step.push((dt,live)=>{if(!live)return;for(const d of WSH){const dx=car.x-d.x,dz=car.z-d.z;if(Math.abs(dx)>40||Math.abs(dz)>40){d.in=0;continue}const a=dx*d.fx+dz*d.fz,b=-dx*d.fz+dz*d.fx,inside=Math.abs(a)<6.6&&Math.abs(b-5.5)<2.3;
  if(inside){if(!d.in){d.in=1;d.t=0;d.a0=a;if(!race)toast('Roll through slowly.')}d.t+=dt;d.pf=(d.pf||0)-dt;if(Math.abs(car.v)>9)car.v*=Math.exp(-2.4*dt);d.br.forEach((m,i)=>m.rotation.y+=dt*(i%2?9:-9));if(d.top)d.top.rotation.y+=dt*8;if(d.pf<=0){d.pf=.16;puffAt(car.x+(Math.random()-.5)*2,car.z+(Math.random()-.5)*2,2,0xffffff,1.5)}}
  else if(d.in){d.in=0;if(d.t>.8&&Math.abs(a)>6&&a*d.a0<0&&!race){const pay=st.cash>=5?5:0;st.cash-=pay;BF.shine=time+480;st.sc.wash=(st.sc.wash||0)+1;beep(990,.2);toast('Sparkling clean. '+(pay?'$5.':'This one is on the house.')+' Clean driving pays double for 8 minutes.');toastT=5;save()}}}});

/* ---------- drive-through orders any time, not only in the Dash ---------- */
const DTF={d:null,stage:0,hold:0,food:'',cost:0};
EXT.step.push((dt,live)=>{if(!live||act||race||job){DTF.d=null;return}let D=DTF.d;if(!D||Math.hypot(D.x-car.x,D.z-car.z)>46){D=null;for(const d of DT)if(Math.hypot(d.x-car.x,d.z-car.z)<34){D=d;break}if(D!==DTF.d){DTF.d=D;DTF.stage=0;DTF.hold=0}if(!D)return}
 const slow=Math.abs(car.v)<3.5;if(DTF.stage===0){if(Math.hypot(D.board.x-car.x,D.board.z-car.z)<4.6&&slow){DTF.hold+=dt;if(DTF.hold>.6){DTF.hold=0;DTF.stage=1;DTF.food=rnd(D.B[3]);DTF.cost=6+((Math.random()*6)|0);beep(660,.12);toast('"'+DTF.food[0].toUpperCase()+DTF.food.slice(1)+'? That is $'+DTF.cost+'. Pull forward to the window."');toastT=5}}else DTF.hold=0}
 else if(DTF.stage===1){if(Math.hypot(D.win.x-car.x,D.win.z-car.z)<3.6&&slow){DTF.hold+=dt;if(DTF.hold>.8){DTF.hold=0;DTF.stage=2;const pay=Math.min(DTF.cost,Math.max(0,st.cash|0));st.cash-=pay;BF.fed=time+300;st.sc.dthru=(st.sc.dthru||0)+1;beep(990,.18);toast('"Here is your '+DTF.food.replace(/^(a|an|two|four|six) /,m=>m==='a '||m==='an '?'':m)+'. Enjoy!" '+(pay?'$'+pay+'.':'No charge today.'));toastT=4.5;save()}}else DTF.hold=0}});

/* ---------- the ferry: stop at the end of Pearl Street and ride to Vashon and back ---------- */
const FER={on:0,t:0,x:wx(832),z:wz(561),hold:0,cool:0,sv:null,told:0,cam:null,fade:null};
{const m0=moveFerry;moveFerry=function(t){m0(FER.on?FER.t:t)}}
function ferFade(k){if(!FER.fade){const d=el('div','');d.style.cssText='position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;transition:opacity .45s;z-index:40';document.body.appendChild(d);FER.fade=d}FER.fade.style.opacity=k}
function ferBoard(){FER.on=1;FER.t=0;FER.sv=[car.x,car.z,car.h,st.view];car.v=0;auto=false;ferFade(1);setTimeout(()=>{if(!FER.on)return;FER.on=2;st.view=3;carG.visible=true;$('dash').style.display='none';camOverride=FER.cam;camInit=false;ferFade(0);toast('Point Defiance to Tahlequah. Slide the view to look around. Hold BRAKE to get off.');toastT=6;speak('All aboard for Vashon Island.')},480)}
function ferOff(){if(!FER.on)return;const s=FER.sv;FER.on=0;FER.cool=8;if(camOverride===FER.cam)camOverride=null;camInit=false;if(s){car.x=s[0];car.z=s[1];car.h=car.ph=s[2]+Math.PI;st.view=s[3];putCar(s[0],s[1],s[2]+Math.PI)}car.v=0;carG.visible=st.view===3;$('dash').style.display=st.view===1&&playing?'block':'none';ferFade(0)}
const ferP=(X,Y,Z)=>{const f=ferry,c=Math.cos(f.rotation.y),s=Math.sin(f.rotation.y);return[f.position.x+c*X+s*Z,f.position.y+Y,f.position.z-s*X+c*Z]};
// the car rides on the open deck at the outer end; the view is from above the wheelhouse, facing the way the boat is going
FER.cam=()=>{moveFerry(0);const f=ferry,back=FER.t>150,q=ferP(0,5.42,29.5);car.x=q[0];car.z=q[2];car.h=car.ph=Math.PI-f.rotation.y;carG.position.set(q[0],q[1]+.3,q[2]);carG.rotation.set(0,f.rotation.y-Math.PI,0);
 const e=ferP(0,17.2,back?-8:8),a=f.rotation.y+(back?Math.PI:0)+(inp.look||0)*.8;camera.position.set(e[0],e[1],e[2]);camera.lookAt(e[0]+Math.sin(a)*40,e[1]-15,e[2]+Math.cos(a)*40)};
{const h0=EXT.hold;EXT.hold=dt=>{if(!FER.on)return h0?h0(dt):false;car.v=0;car.sl=car.w=car.steer=0;if(FER.on===2){FER.t+=dt*3.6;FER.hold=inp.brake?FER.hold+dt:0;
   if(FER.t>135&&FER.told<1){FER.told=1;toast('Tahlequah, Vashon Island. Turning back for Tacoma.');toastT=5}
   if(FER.t>=299||FER.hold>.9){if(FER.on===2){FER.on=3;ferFade(1);setTimeout(ferOff,460);if(FER.t>=299)setTimeout(()=>toast('Back at Point Defiance.'),700)}}}return true}}
EXT.step.push((dt,live)=>{if(FER.on){if(!playing){FER.on=0;if(camOverride===FER.cam)camOverride=null;ferFade(0)}return}if(!live)return;FER.cool-=dt;const d=Math.hypot(car.x-FER.x,car.z-FER.z);if(d>120||race||act||job||tempCar||(typeof chase!=='undefined'&&chase)){FER.hold=0;FER.near=0;return}
 if(d<34){if(!FER.near&&FER.cool<=0){FER.near=1;toast('Ferry dock. Stop here to ride to Vashon Island and back.');toastT=4.5}if(Math.abs(car.v)<1.2&&FER.cool<=0){FER.hold+=dt;if(FER.hold>1.1){FER.hold=0;FER.told=0;FER.near=0;ferBoard()}}else FER.hold=0}else if(d>60)FER.near=0});

/* ---------- places card: the nearest wash, drive-through and the ferry, one tap to set the line ---------- */
{const f0=drawFun;drawFun=function(){f0();const F=$('fun'),h=el('h4','','Places to drive through'),G=F;F.appendChild(h);const near=L=>L.map(d=>[Math.hypot(d.x-car.x,d.z-car.z),d]).sort((a,b)=>a[0]-b[0])[0][1],set=(n,addr,x,z)=>go(()=>{if(race||act)return toast('Finish what you are doing first.');guide={n,addr,x,z};placeTgt();closeSheet();toast('Blue line set: '+n+'.')});
  G.appendChild(row('<b>Car wash</b><br><small>Roll through the tunnel. $5, and clean driving pays double for 8 minutes</small>','Go',()=>{const d=near(WSH),q=d.at(-10,5.5);set(d.n,d.st,q[0],q[1])()}));
  G.appendChild(row('<b>Drive-through</b><br><small>Stop at the menu board, then pull forward to the window</small>','Go',()=>{const d=near(DT);set(d.n,'Drive-through',d.board.x,d.board.z)()}));
  G.appendChild(row('<b>Ferry ride</b><br><small>Stop at the end of Pearl Street and ride to Vashon Island and back</small>','Go',()=>set('Point Defiance Ferry','End of North Pearl Street',FER.x,FER.z+12)()))}}

/* ---------- options: holiday lights, sightseeing voice, the phone check panel ---------- */
const CHK={el:null,t:0,n:0,lo:1e9,acc:0,gpu:null};
function chkToggle(){if(CHK.el){CHK.el.remove();CHK.el=null;return}const d=el('div','');d.id='chk';d.style.cssText='position:fixed;left:50%;top:8px;transform:translateX(-50%);z-index:60;background:rgba(10,12,14,.86);color:#e9f1ee;font:600 12px/1.45 ui-monospace,Menlo,Consolas,monospace;padding:8px 12px;border-radius:10px;border:1px solid #3dff9a;white-space:pre;pointer-events:auto;max-width:94vw';d.onclick=chkToggle;document.body.appendChild(d);CHK.el=d;CHK.t=0;CHK.n=0;CHK.lo=1e9;CHK.acc=0;
 if(CHK.gpu===null){CHK.gpu='?';try{const gl=renderer.getContext(),x=gl.getExtension('WEBGL_debug_renderer_info');CHK.gpu=String(x?gl.getParameter(x.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)).replace(/ANGLE \(|\)$/g,'').slice(0,46)}catch(e){}}}
{let last=performance.now();EXT.step.push(()=>{const now=performance.now(),ms=now-last;last=now;if(!CHK.el)return;CHK.n++;CHK.acc+=ms;if(ms>0)CHK.lo=Math.min(CHK.lo,1000/ms);if(CHK.acc<600)return;const fps=CHK.n*1000/CHK.acc,I=renderer.info,pm=performance.memory,mb=v=>(v/1048576).toFixed(0)+' MB';
  CHK.el.textContent='TACOMA CRUISE 7.0 CHECK   (tap to close)\nframes per second  '+fps.toFixed(0)+'   slowest '+CHK.lo.toFixed(0)+'\ndraw calls '+I.render.calls+'   triangles '+(I.render.triangles/1000).toFixed(0)+'k\ntextures '+I.memory.textures+'   shapes '+I.memory.geometries+'\nmemory  '+(pm?mb(pm.usedJSHeapSize)+' of '+mb(pm.jsHeapSizeLimit):'not reported by this browser')+(navigator.deviceMemory?'   phone '+navigator.deviceMemory+' GB':'')+'\nscreen '+innerWidth+'x'+innerHeight+' @'+(window.devicePixelRatio||1).toFixed(1)+'   detail '+(st.slow?'light':'level '+(st.lv|0))+'\ngraphics  '+CHK.gpu+'\nerrors '+GE.n+(GE.last?'  '+String(GE.last).slice(0,60):'')+(typeof IOS!=='undefined'&&IOS?'\niPhone or iPad: yes':'');CHK.n=0;CHK.acc=0;CHK.lo=1e9})}
{const d0=drawMenu;drawMenu=function(){d0();const Z=$('settings');if(!Z)return;const HN=['Auto (December)','On','Off'];
  Z.appendChild(row('<b>Holiday lights</b><br><small>Coloured bulbs on houses and shop roofs</small>',HN[st.hol|0],()=>{st.hol=((st.hol|0)+1)%3;HOL.on=false;save();drawMenu()},holWant()));
  Z.appendChild(row('<b>Sightseeing voice</b><br><small>On a Sunday drive, a line about each landmark you pass</small>',st.nosee?'Off':'On',()=>{st.nosee=!st.nosee;save();drawMenu()},!st.nosee));
  Z.appendChild(row('<b>Phone check</b><br><small>Shows speed and memory numbers over the game. Screenshot it and send it if the game runs badly</small>',CHK.el?'Hide':'Show',()=>{chkToggle();drawMenu()},!!CHK.el))}}

/* ---------- a garage of its own for a home you own that was built without one: three walls, a roof, a door that is open while you are near ---------- */
const GDET=[];
function garBuild(G){const o=G.o,L=G.L,g=new THREE.Group(),inn=Math.abs(G.det)===4,c=G.at(G.gx,G.zf-(inn?0:3)),col=a=>a&&a.length===3?new THREE.Color(a[0],a[1],a[2]).getHex():0xd9d4c7,wc=col(L.wc),tc=col(L.tc),rc=L.rc&&L.rc.length===3?col(L.rc):0x3a3c40,y=G.gf;
 g.position.set(c[0],y,c[1]);g.rotation.y=Math.atan2(L.f[0],L.f[1]);const W=3.9,D=6,H=2.55;
 if(!inn){box(g,.18,H+1.6,D,wc,-W/2+.09,-1.6,0);box(g,.18,H+1.6,D,wc,W/2-.09,-1.6,0);box(g,W,H+1.6,.18,wc,0,-1.6,-D/2+.09);box(g,W,.4,.18,wc,0,2.15,D/2-.09);[-1,1].forEach(q=>box(g,(W-2.6)/2,H+1.6,.18,wc,q*(W/2-(W-2.6)/4),-1.6,D/2-.09));
 box(g,W-.3,.08,D-.3,0x8d8f90,0,-.02,0);box(g,2.2,.42,D+.1,wc,0,H,0);[-1,1].forEach(q=>{const m=box(g,2.35,.12,D+.6,rc,q*1.02,H+.34,0);m.rotation.z=-q*.42});box(g,W+.16,.1,.12,tc,0,H-.02,D/2+.02);}
 else{box(g,3,.14,.1,tc,0,2.15,.03);[-1,1].forEach(q=>box(g,.14,2.2,.1,tc,q*1.4,0,.03))}
 const door=new THREE.Mesh(new THREE.PlaneGeometry(2.6,2.15),new THREE.MeshLambertMaterial({map:garTex}));door.position.set(0,1.075,inn?.08:D/2+.02);g.add(door);scene.add(g);
 // the strip of concrete from the door to the street
 {const E=L.road[0]-L.road[1],p=[],ix=[],n=Math.max(2,Math.ceil((E-G.zf)/1.2));for(let i=0;i<=n;i++){const z=G.zf+(E-G.zf)*i/n;for(const sx of[-1.45,1.45]){const q=G.at(G.gx+sx,z);p.push(q[0],hAt(q[0],q[1])+.13,q[1])}if(i){const k=i*2;ix.push(k-2,k,k-1,k-1,k,k+1)}}
  const B=new THREE.BufferGeometry();B.setAttribute('position',new THREE.Float32BufferAttribute(p,3));B.setIndex(ix);B.computeVertexNormals();const m=new THREE.Mesh(B,new THREE.MeshLambertMaterial({color:0xb9b7b0,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-5}));m.receiveShadow=true;scene.add(m);G.strip=m}
 const add=(X,Z,w,d)=>{const q=G.at(G.gx+X,G.zf-3+Z),b={x:q[0],z:q[1],w,d,a:Math.atan2(L.r[1],L.r[0]),h:3};b.c=Math.cos(b.a);b.s=Math.sin(b.a);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const k=(Math.floor(q[0]/CELL)+i)+','+(Math.floor(q[1]/CELL)+j);(bGrid.get(k)||bGrid.set(k,[]).get(k)).push(b)}};
 if(!inn){add(-W/2+.1,0,.3,D);add(W/2-.1,0,.3,D);add(0,-D/2+.1,W,.3)}o.gdet=G;G.mesh=g;G.doorM=door;GDET.push(G);tCx=1e9}
{let t=0;EXT.step.push(dt=>{t-=dt;if(t<=0){t=1.5;if(HOMES.length&&st.own&&st.own.h)for(const q of st.own.h){try{const G=garageOf(q);if(G&&G.det&&!G.mesh)garBuild(G)}catch(e){}}}
 for(const G of GDET){const p=G.at(G.gx,G.zf-1);G.doorM.visible=!(Math.hypot(car.x-p[0],car.z-p[1])<11||GRG.on&&GRG.G===G)}})}
