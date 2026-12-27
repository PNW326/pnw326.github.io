"use strict";
/* Tacoma Cruise features: GPS route, speed limits, blinkers, shifter, cruise, tilt, mirror, auto-drive,
   seasons, night lights, corner signs, street-corner jobs, parking, bus route, container haul, guided tour. */
if(st.season==null)st.season=0;if(st.tilt==null)st.tilt=false;if(st.gears==null)st.gears=false;if(!st.park)st.park={};
let auto=false;const INAPP=!!window.TacomaApp;
const shortName=n=>n.replace(/\bNorth\b/,'N').replace(/\bSouth\b/,'S').replace(/\bEast\b/,'E').replace(/\bWest\b/,'W').replace(/\bStreet\b/,'St').replace(/\bAvenue\b/,'Ave').replace(/\bBoulevard\b/,'Blvd').replace(/\bDrive\b/,'Dr').replace(/\bRoad\b/,'Rd').replace(/\bPlace\b/,'Pl').replace(/\bHighway\b/,'Hwy');
let limOf=s=>!s?25:s.mph?s.mph:s.k===2?60:s.k===1?35:s.ow?35:25;
let hereSeg=null,limT=0;
function limitHere(){return limOf(hereSeg)}

/* ---------- road network for routing ---------- */
const NAV={n:0,seg:[],x:[],z:[],adj:[],bySeg:[]};
EXT.loaded.push(()=>{SEGS.forEach(s=>{const l=[{t:0},{t:1}];s.cross.forEach(c=>{c.id=-1;l.push({t:c.t,c})});l.sort((a,b)=>a.t-b.t);
  l.forEach(p=>{p.id=NAV.n++;NAV.seg.push(s);NAV.x.push(s.x1+(s.x2-s.x1)*p.t);NAV.z.push(s.z1+(s.z2-s.z1)*p.t);NAV.adj.push([]);if(p.c)p.c.id=p.id});
  s.idA=l.find(p=>!p.c&&p.t===0).id;s.idB=l.find(p=>!p.c&&p.t===1).id;NAV.bySeg[s.i]=l;
  const sp=s.k===2?1:s.k===1?.62:.42;for(let i=1;i<l.length;i++){const w=(l[i].t-l[i-1].t)*s.len/sp;NAV.adj[l[i-1].id].push(l[i].id,w);if(!s.ow)NAV.adj[l[i].id].push(l[i-1].id,w)}});
 SEGS.forEach(s=>{s.cross.forEach(c=>{let b=null,bd=9;c.o.cross.forEach(q=>{if(q.o===s){const d=Math.abs(q.t-c.to);if(d<bd){bd=d;b=q}}});if(b)NAV.adj[c.id].push(b.id,7)});
  s.n1.forEach(n=>NAV.adj[s.idA].push(n.end?n.o.idB:n.o.idA,1));s.n2.forEach(n=>NAV.adj[s.idB].push(n.end?n.o.idB:n.o.idA,1))});
 // keep to streets that connect both ways with the rest of town, so a route always exists
 const seed=nearSeg(wx(1300),wz(1500),80).idA,rev=NAV.adj.map(()=>[]);NAV.adj.forEach((a,i)=>{for(let q=0;q<a.length;q+=2)rev[a[q]].push(i,0)});
 const reach=adj=>{const v=new Uint8Array(NAV.n),st=[seed];v[seed]=1;while(st.length){const a=adj[st.pop()];for(let q=0;q<a.length;q+=2)if(!v[a[q]]){v[a[q]]=1;st.push(a[q])}}return v};const f=reach(NAV.adj),b=reach(rev);SEGS.forEach(s=>{s.main=!!(f[s.idA]&&b[s.idA]&&f[s.idB]&&b[s.idB])})});
function nearestSeg(x,z){let b=nearSeg(x,z,40);if(b&&b.main)return b;b=null;let bd=1e9;for(const s of SEGS){if(!s.main)continue;const t=clamp(((x-s.x1)*(s.x2-s.x1)+(z-s.z1)*(s.z2-s.z1))/(s.len*s.len),0,1),d=Math.hypot(x-(s.x1+(s.x2-s.x1)*t),z-(s.z1+(s.z2-s.z1)*t));if(d<bd){bd=d;b=s}}return b}
const projT=(s,x,z)=>clamp(((x-s.x1)*(s.x2-s.x1)+(z-s.z1)*(s.z2-s.z1))/(s.len*s.len),0,1);
/* A* over the streets, respecting one-way roads. Returns [{x,z,s}] or null */
const FRB={};// one set of work arrays, reused by every route
function findRoute(x0,z0,x1,z1){const a=nearestSeg(x0,z0),b=nearestSeg(x1,z1);if(!a||!b)return null;const ta=projT(a,x0,z0),tb=projT(b,x1,z1);
 const P=(s,t)=>({x:s.x1+(s.x2-s.x1)*t,z:s.z1+(s.z2-s.z1)*t,s});if(a===b&&(!a.ow||tb>=ta))return[P(a,ta),P(b,tb)];
 const N=NAV.n,B=FRB.g?FRB:Object.assign(FRB,{g:new Float64Array(N),from:new Int32Array(N),done:new Uint8Array(N),HX:new Float32Array(N),HZ:new Float32Array(N)}),g=B.g.fill(1e18),from=B.from.fill(-1),done=B.done.fill(0),heap=[];
 const hpush=(f,i)=>{let k=heap.length;heap.push([f,i]);while(k){const p=(k-1)>>1;if(heap[p][0]<=heap[k][0])break;const t=heap[p];heap[p]=heap[k];heap[k]=t;k=p}};
 const hpop=()=>{const r=heap[0],l=heap.pop();if(heap.length){heap[0]=l;let k=0;for(;;){let c=2*k+1;if(c>=heap.length)break;if(c+1<heap.length&&heap[c+1][0]<heap[c][0])c++;if(heap[k][0]<=heap[c][0])break;const t=heap[c];heap[c]=heap[k];heap[k]=t;k=c}}return r};
 const H=i=>Math.hypot(NAV.x[i]-x1,NAV.z[i]-z1),goal=new Set();NAV.bySeg[b.i].forEach(p=>{if(!b.ow||p.t<=tb+1e-6)goal.add(p.id)});
 const near0=Math.hypot(x0-car.x,z0-car.z)<14,hs=near0?Math.sin(car.h):0,hc=near0?-Math.cos(car.h):0,HX=B.HX.fill(0),HZ=B.HZ.fill(0);
 NAV.bySeg[a.i].forEach(p=>{if(a.ow&&p.t<ta-1e-6)return;const dx=NAV.x[p.id]-x0,dz=NAV.z[p.id]-z0,back=(dx*hs+dz*hc)<-6?2200:0,dl=Math.hypot(dx,dz);if(dl>1){HX[p.id]=dx/dl;HZ[p.id]=dz/dl}else{HX[p.id]=hs;HZ[p.id]=hc}g[p.id]=Math.abs(p.t-ta)*a.len/.42+back;hpush(g[p.id]+H(p.id),p.id)});
 let end=-1;while(heap.length){const i=hpop()[1];if(done[i])continue;done[i]=1;if(goal.has(i)){end=i;break}const A=NAV.adj[i];for(let q=0;q<A.length;q+=2){const j=A[q],ex=NAV.x[j]-NAV.x[i],ez=NAV.z[j]-NAV.z[i],el=Math.hypot(ex,ez),w=g[i]+A[q+1]+(el>2&&(ex*HX[i]+ez*HZ[i])/el<-.8?2200:0);if(w<g[j]){g[j]=w;if(el>2){HX[j]=ex/el;HZ[j]=ez/el}else{HX[j]=HX[i];HZ[j]=HZ[i]}from[j]=i;hpush(w+H(j),j)}}}
 if(end<0)return null;const out=[P(b,tb)];for(let i=end;i>=0;i=from[i])out.push({x:NAV.x[i],z:NAV.z[i],s:NAV.seg[i]});out.push(P(a,ta));out.reverse();
 return out.filter((p,i)=>!i||Math.hypot(p.x-out[i-1].x,p.z-out[i-1].z)>.4)}

/* ---------- GPS line and turn prompts ---------- */
const route={pts:null,tx:0,tz:0,i:0,mesh:null,mat:null,t:0,len:0,cum:[]};
(()=>{const c=document.createElement('canvas');c.width=32;c.height=64;const g=c.getContext('2d');g.fillStyle='rgba(40,140,255,.85)';g.fillRect(4,0,24,64);g.strokeStyle='rgba(255,255,255,.95)';g.lineWidth=4;g.beginPath();g.moveTo(8,34);g.lineTo(16,22);g.lineTo(24,34);g.stroke();
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;route.mat=new THREE.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-9,polygonOffsetUnits:-9})})();
function clearRoute(){if(route.mesh){scene.remove(route.mesh);route.mesh.geometry.dispose();route.mesh=null}route.pts=null}
function setRoute(x,z){const pts=findRoute(car.x,car.z,x,z);clearRoute();route.tx=x;route.tz=z;route.i=0;route.t=0;if(!pts||pts.length<2)return;route.pts=pts;route.cum=[0];for(let i=1;i<pts.length;i++)route.cum[i]=route.cum[i-1]+Math.hypot(pts[i].x-pts[i-1].x,pts[i].z-pts[i-1].z);route.len=route.cum[pts.length-1];
 // one smooth thin band: corners are rounded, then the whole line is laid over the hills
 const P=[];pts.forEach(p=>{const l=P[P.length-1];if(!l||Math.hypot(p.x-l[0],p.z-l[1])>1.5)P.push([p.x,p.z])});if(P.length<2)return;const C=[P[0]];
 for(let i=1;i<P.length-1;i++){const a=P[i-1],b=P[i],c=P[i+1],l1=Math.hypot(b[0]-a[0],b[1]-a[1]),l2=Math.hypot(c[0]-b[0],c[1]-b[1]),r=Math.min(7,l1*.45,l2*.45),p=[b[0]+(a[0]-b[0])*r/l1,b[1]+(a[1]-b[1])*r/l1],q=[b[0]+(c[0]-b[0])*r/l2,b[1]+(c[1]-b[1])*r/l2],turn=Math.abs((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0]))/(l1*l2),k=turn>.08?7:1;for(let t=0;t<=k;t++){const u=t/k;C.push([(1-u)*(1-u)*p[0]+2*u*(1-u)*b[0]+u*u*q[0],(1-u)*(1-u)*p[1]+2*u*(1-u)*b[1]+u*u*q[1]])}}C.push(P[P.length-1]);
 const D=[C[0]];for(let i=1;i<C.length;i++){const a=C[i-1],b=C[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.05)continue;const T=L>4?hillRows(a[0],a[1],b[0]-a[0],b[1]-a[1],L,0,0):[0,1];for(let q=1;q<T.length;q++)D.push([a[0]+(b[0]-a[0])*T[q],a[1]+(b[1]-a[1])*T[q]])}
 const pos=[],uv=[],ix=[],w=.72;let run=0;for(let i=0;i<D.length;i++){const a=D[Math.max(0,i-1)],b=D[Math.min(D.length-1,i+1)],L=Math.hypot(b[0]-a[0],b[1]-a[1])||1,nx=-(b[1]-a[1])/L*w,nz=(b[0]-a[0])/L*w,x=D[i][0],z=D[i][1];if(i)run+=Math.hypot(x-D[i-1][0],z-D[i-1][1]);pos.push(x-nx,hAt(x-nx,z-nz)+.42,z-nz,x+nx,hAt(x+nx,z+nz)+.42,z+nz);uv.push(0,run/5,1,run/5);if(i){const o=(i-1)*2;ix.push(o,o+3,o+1,o,o+2,o+3)}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);route.mesh=new THREE.Mesh(g,route.mat);route.mesh.frustumCulled=false;route.mesh.renderOrder=3;scene.add(route.mesh)}
let offRoute=0,turnSide=0,turnDist=1e9;
function routeStep(dt){if(!navT){if(route.pts)clearRoute();turnSide=0;return}
 route.t+=dt;if(!route.pts?route.t>2.5||route.tx!==navT.x:Math.hypot(route.tx-navT.x,route.tz-navT.z)>3){setRoute(navT.x,navT.z);if(!route.pts){route.tx=navT.x;route.tz=navT.z;route.t=0}}
 const P=route.pts;turnSide=0;turnDist=1e9;if(!P)return;
 let bi=route.i,bd=1e9;for(let i=Math.max(0,route.i-2);i<Math.min(P.length-1,route.i+14);i++){const a=P[i],b=P[i+1],L2=(b.x-a.x)**2+(b.z-a.z)**2||1,t=clamp(((car.x-a.x)*(b.x-a.x)+(car.z-a.z)*(b.z-a.z))/L2,0,1),d=Math.hypot(car.x-a.x-(b.x-a.x)*t,car.z-a.z-(b.z-a.z)*t);if(d<bd-.01){bd=d;bi=i;route.f=t}}
 route.i=bi;offRoute=bd>26?offRoute+dt:0;if(offRoute>1.4){offRoute=0;setRoute(navT.x,navT.z);return}
 const at=route.cum[bi]+(route.cum[bi+1]-route.cum[bi])*(route.f||0);route.at=at;let txt='';
 for(let i=bi+1;i<P.length-1;i++){const dist=route.cum[i]-at;if(dist>900)break;const p=dirAt(i,-9),q=dirAt(i,9);let d=Math.atan2(q[0],-q[1])-Math.atan2(p[0],-p[1]);while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;
  if(Math.abs(d)>.6){turnSide=d>0?1:-1;turnDist=dist;let nm='';for(let k=i+1;k<Math.min(P.length,i+5);k++)if(P[k].s.nm){nm=P[k].s.nm;break}
   txt=(Math.abs(d)>2.4?'⮌':d>0?'↱':'↰')+' '+(dist<30?'now':dist<180?Math.round(dist*4.2/50)*50+' ft':MI(dist).toFixed(1)+' mi')+(nm?' · '+shortName(nm):'');break}}
 if(cardT<=0&&$('sign').style.display!=='none'){$('signS').textContent=(txt||'Straight ahead')+' · '+$('signS').textContent}}
function dirAt(i,off){const P=route.pts,c=route.cum,g=c[i]+off;let k=i;if(off<0){while(k>0&&c[k-1]>g)k--;k=Math.max(1,k);return[P[i].x-P[k-1].x,P[i].z-P[k-1].z]}while(k<P.length-1&&c[k+1]<g)k++;k=Math.min(P.length-1,k+1);return[P[k].x-P[i].x,P[k].z-P[i].z]}
function ptOnRoute(d){const P=route.pts,c=route.cum;let i=route.i;while(i<P.length-2&&c[i+1]<d)i++;const t=clamp((d-c[i])/((c[i+1]-c[i])||1),0,1);return[P[i].x+(P[i+1].x-P[i].x)*t,P[i].z+(P[i+1].z-P[i].z)*t]}
EXT.mini=(g,f)=>{if(!route.pts||roam)return;g.beginPath();for(let i=route.i;i<route.pts.length;i++){const q=f(route.pts[i].x,route.pts[i].z);i===route.i?g.moveTo(q[0],q[1]):g.lineTo(q[0],q[1])}g.strokeStyle='#2f9bff';g.lineWidth=6;g.stroke()};
EXT.menu.push(()=>{if(!route.pts)return;const c=$('bigmap'),g=c.getContext('2d'),k=c.width/W;g.beginPath();route.pts.forEach((p,i)=>{const x=(p.x/S+W/2)*k,y=(p.z/S+H/2)*k;i?g.lineTo(x,y):g.moveTo(x,y)});g.strokeStyle='#2f9bff';g.lineWidth=5;g.stroke()});

/* ---------- vehicles for jobs: your car, the bus, the container truck ---------- */
let tempCar=null;
vehSpec=()=>tempCar==='bus'?{v:.74,a:.6,t:.72,cam:22,camY:8.5,front:6.3}:tempCar==='truck'?{v:.74,a:.5,t:.66,cam:27,camY:9.5,front:8.6}:st.car===2?{v:1.18,a:1.35,t:1.08,cam:11.5,camY:4.6}:st.car>2?[{v:.97,a:1.12,t:.95,cam:14,camY:6.5,off:1},{v:1.12,a:1.22,t:1.02,cam:12.9,camY:5.6},{v:1.15,a:1.46,t:.98,cam:12,camY:4.9},{v:1.3,a:1.65,t:1.12,cam:11.6,camY:4.7},{v:1.02,a:1.06,t:1.03,cam:12.8,camY:5.7,off:1}][st.car-3]:{v:st.car===1?.92:1,a:1,t:1,cam:12.5,camY:5.4};
let blinkL=null,blinkR=null;
buildCar=function(){if(carG)scene.remove(carG);
 if(tempCar&&VP.ready){const sp=VSPEC[tempCar];carG=photoCar(sp[0],sp[1],null,null,{fc:1,rc:1,body:.96,eye:tempCar==='bus'?2.5:2.7})}else carG=makeCar(st.car,PAINTS[st.paint][1],WHEELS[st.wheel][1]);
 const hf=tempCar?VSPEC[tempCar][1]/2:[2.48,2.98,2.38,2.98,2.58,2.52,2.38,2.38][st.car],hw=tempCar?1.2:.78;blinkL=new THREE.MeshBasicMaterial({color:0xff9a1f});blinkR=blinkL.clone();[[-1,blinkL],[1,blinkR]].forEach(q=>[-1,1].forEach(e=>{const m=new THREE.Mesh(new THREE.BoxGeometry(tempCar?.2:.13,tempCar?.12:.06,.04),q[1]);m.position.set(q[0]*(tempCar?hw:.7),tempCar?1.1:.72,e*(hf+(tempCar?.03:0)));carG.add(m)}));
 // the body tilts on its springs while the wheels and shadow stay on the road
 if(!tempCar&&VP.ready){const u=carG.userData,b=new THREE.Group(),sh=carG.children.find(m=>m.renderOrder===3),keep=new Set(u.wheels.map(w=>w.parent));keep.add(sh);b.position.y=.4;[...carG.children].forEach(m=>{if(!keep.has(m)){m.position.y-=.4;b.add(m)}});carG.add(b);u.body=b}
 blinkL.visible=blinkR.visible=false;carG.visible=st.view===3;scene.add(carG);if(typeof setDash==='function')setDash()};
buildCar();
// each vehicle has its own driver's seat picture; the pickup's and the sedan's have a working mirror
function setDash(){const D=$('dash'),im=D.firstElementChild,pk=!tempCar&&(st.car===1||st.car===3),src=tempCar?'art/dash_'+tempCar+'.webp':pk?'art/dash_pickup.webp':'art/dash.webp';D.style.opacity=1;D.classList.toggle('bus',!!tempCar||pk);if(!im.src.endsWith(src))im.src=src}
function useVehicle(v){tempCar=v;buildCar()}

/* ---------- HUD: limit sign, gear, cruise, look back ---------- */
(()=>{const d=document.createElement('div');d.innerHTML='<div id="limit" class="hud">SPEED<br>LIMIT<b>25</b></div><div id="aux" class="hud"><button id="bBack" title="Look back">⟲</button><button id="bCru" title="Cruise control">CRUISE</button><button id="bAuto" title="Auto-drive">AUTO</button><button id="bGear" title="Gear">D</button></div>';
 while(d.firstChild)document.body.insertBefore(d.firstChild,$('title'));
 const c=document.createElement('style');c.textContent='#limit{left:112px;top:10px;background:#fff;color:#111;border:2px solid #111;border-radius:5px;padding:2px 5px;text-align:center;font:700 7.5px/1.05 Helvetica,Arial,sans-serif}#limit b{display:block;font-size:19px;line-height:1}#limit.fast{background:#ffd8d5;border-color:#c4161c;color:#c4161c}'+
 '#aux{left:10px;top:136px;display:flex;gap:5px}#aux button{height:calc(34px*var(--k));min-width:calc(34px*var(--k));padding:0 8px;border-radius:8px;background:var(--glass);font-weight:700;font-size:11px}#aux button.on{background:var(--sign)}#bGear{display:none;font-size:16px!important}body.gears #bGear{display:block}'+
 '@media (max-height:330px){#aux{top:116px}}';document.head.appendChild(c)})();
hold($('bBack'),()=>{inp.back=1},()=>{inp.back=0;inp.look=0;inp.lookHeld=false;camInit=false});
const tapBtn=(id,f)=>$(id).addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();f()});
tapBtn('bCru',()=>{if(cruise)cruise=0;else if(car.v>8){cruise=car.v;toast('Cruise set at '+Math.round(car.v*1.1)+' mph')}else toast('Get moving first, then set cruise.')});
tapBtn('bAuto',()=>setAuto(!auto));
tapBtn('bGear',()=>{if(Math.abs(car.v)>4){toast('Stop before you shift.');return}gear={P:'R',R:'D',D:'P'}[gear];toast({P:'Park',R:'Reverse',D:'Drive'}[gear])});
function setAuto(on){if(on&&race){toast('No auto-drive in races.');return}auto=on;cruise=0;if(on){gear='D';toast('Auto-drive on. Touch any control to take over.')}}
function applyGears(){document.body.classList.toggle('gears',!!st.gears);if(!st.gears)gear='D'}applyGears();

/* auto-drive follows the blue line */
let autoStuck=0,spinT=0,autoBlk=0;
function autoStep(dt){if(!auto)return;if(inp.gas||inp.brake||inp.eb||Math.abs(inp.steerUser||0)>.15||keys.ArrowUp||keys.ArrowDown||keys.ArrowLeft||keys.ArrowRight){auto=false;inp.steer=0;toast('You have the wheel.');return}
 if(!route.pts){inp.steer=0;car.v*=Math.max(0,1-dt*2);return}
 const left=route.len-route.at,look=clamp(6+Math.abs(car.v)*.32,6,22),p=ptOnRoute(Math.min(route.len,route.at+look));let a=Math.atan2(p[0]-car.x,-(p[1]-car.z))-car.h;while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;
 inp.steer=clamp(a*2.6,-1,1);let want=Math.min(58,limOf(hereSeg)/1.1*(act&&act.t==='tour'?1.6:1.15));const slow=tempCar?.72:1;
 for(let d=6;d<70;d+=8){if(route.at+d+8>=route.len)break;const u=ptOnRoute(route.at+d),v=ptOnRoute(route.at+d+8),w=ptOnRoute(Math.max(0,route.at+d-8));let q=Math.atan2(v[0]-u[0],-(v[1]-u[1]))-Math.atan2(u[0]-w[0],-(u[1]-w[1]));while(q>Math.PI)q-=2*Math.PI;while(q<-Math.PI)q+=2*Math.PI;const c=Math.abs(q);if(c>.25){const vc=clamp(15/c,8,40);want=Math.min(want,Math.sqrt(vc*vc+2*20*Math.max(0,d-8)))}}
 {/* auto-drive keeps a gap to whoever is ahead in its lane, and a car left sitting in the lane after a bump is cleared away */const sh=Math.sin(car.h),ch=Math.cos(car.h);let lead=null,ld=90;for(const c of traffic){if(!c.g.visible||c.chase||!c.seg&&!c.kn)continue;const dx=c.x-car.x,dz=c.z-car.z,f=dx*sh-dz*ch;if(f>0&&f<ld&&Math.abs(dx*ch+dz*sh)<2.1+f*.03){ld=f;lead=c}}
  if(lead){const gap=ld-lead.half-3.2,lv=lead.kn?0:Math.max(0,(lead.cv||0)*((lead.hx||0)*sh-(lead.hz||0)*ch));want=Math.min(want,Math.sqrt(lv*lv+2*15*Math.max(0,gap-3.5)));autoBlk=gap<7&&lv<1.5?autoBlk+dt:0;if(autoBlk>(lead.kn?1.6:14)){autoBlk=0;lead.kn=null;lead.kn0=0;lead.yaw=null;respawn(lead)}}else autoBlk=0}
 if(Math.abs(a)>1)want=Math.min(want,8);spinT=Math.abs(a)>.8?spinT+dt:0;if(spinT>2.5)car.h+=a*Math.min(1,dt*1.6);want=Math.min(want*slow,Math.sqrt(9+2*14*Math.max(0,left-8)));if(left<9)want=0;
 car.v+=clamp(want-car.v,-34*dt,17*vehSpec().a*dt);autoStuck=Math.abs(car.v)<.6&&left>30?autoStuck+dt:0;if(autoStuck>2.5){autoStuck=0;/* wedged on a corner: ease back onto the line */const u=ptOnRoute(route.at),w=ptOnRoute(Math.min(route.len,route.at+9));car.x=u[0];car.z=u[1];car.h=Math.atan2(w[0]-u[0],-(w[1]-u[1]));car.v=0;postOff=2;setRoute(navT.x,navT.z)}}

/* limits, blinkers and the rest of the per-frame driving extras */
let blinkT=0,wasBlink=false,lastSteer=0;
EXT.step.push((dt,live)=>{if((limT-=dt)<=0){limT=.25;hereSeg=nearSeg(car.x,car.z,18)||(hereSeg&&Math.hypot(hereSeg.mx-car.x,hereSeg.mz-car.z)<90?hereSeg:null);const L=limitHere(),e=$('limit');e.lastChild.textContent=L;e.classList.toggle('fast',Math.abs(car.v)*1.1>L+5);$('limit').style.display=playing?'block':'none';$('aux').style.display=playing?'flex':'none';$('bCru').classList.toggle('on',!!cruise);$('bAuto').classList.toggle('on',auto);$('bGear').textContent=gear}
 if(!live)return;if(inp.back){inp.look=Math.PI;inp.lookHeld=true}
 routeStep(dt);if(route.mesh)route.mesh.visible=!roam;if(roam)turnSide=0;autoStep(dt);
 const sd=turnSide&&turnDist<55?turnSide:Math.abs(car.steer)>.45&&Math.abs(car.v)<30&&Math.abs(car.v)>2?Math.sign(car.steer):0;blinkT+=dt;const on=sd&&(blinkT%.8)<.4;blinkL.visible=on&&sd<0;blinkR.visible=on&&sd>0;if(on&&!wasBlink)beepSoft(1500);wasBlink=!!on});
function beepSoft(f){if(!ac||!sndOn)return;try{const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;g.gain.value=.012;g.gain.exponentialRampToValueAtTime(.0005,ac.currentTime+.03);o.connect(g);g.connect(OUT());o.start();o.stop(ac.currentTime+.04)}catch(e){}}
['steer','wheelC'].forEach(id=>{$(id).addEventListener('pointerdown',()=>{if(auto){auto=false;toast('You have the wheel.')}},true)});

/* ---------- tilt steering: only where the phone lets the game read it (the Android app) ---------- */
let tiltOK=false;addEventListener('deviceorientation',e=>{if(e.beta==null)return;tiltOK=true;if(!st.tilt||auto||!playing)return;const ang=(screen.orientation&&screen.orientation.angle)||0,v=ang===90?e.beta:ang===270?-e.beta:e.gamma;const d=Math.abs(v)<2.5?0:v-Math.sign(v)*2.5;inp.steer=clamp(d/24,-1,1)});

/* ---------- working mirror in Driver view ---------- */
const mir=new THREE.WebGLRenderTarget(384,112),mirCam=new THREE.PerspectiveCamera(24,384/112,1,12000),mirSc=new THREE.Scene(),mirO=new THREE.OrthographicCamera(0,1,1,0,-1,1);
// the glass of every mirror in the cab pictures, traced from the pictures themselves (1600 x 900), so the reflection fills its frame exactly
const MIRP={"dash":[[846,227,846,243,851,271,867,285,973,292,1124,290,1133,280,1137,235,1128,227,1041,216,919,217,848,222]],"dash_pickup":[[832,242,831,265,832,271,837,277,903,287,957,291,1069,288,1115,282,1119,279,1122,271,1121,245,1116,222,1108,216,1080,212,994,207,930,207,851,211,839,216]],"dash_bus":[[28,211,23,218,26,289,34,339,47,384,58,389,140,388,147,386,150,380,149,360,131,238,126,219,120,214,105,211,72,209],[145,396,115,395,56,399,53,402,54,426,65,457,75,465,93,468,127,468,155,463,158,459,158,447,146,419],[1275,262,1268,271,1256,369,1266,373,1305,376,1315,284,1315,265,1299,262],[1257,372,1253,379,1250,413,1254,416,1265,417,1297,416,1304,402,1305,373,1287,371]],"dash_truck":[[1504,342,1501,344,1498,354,1486,468,1484,520,1490,524,1556,528,1576,527,1579,522,1587,446,1589,352,1585,347,1571,343,1546,341],[1488,526,1486,528,1486,550,1482,582,1483,608,1499,613,1542,613,1563,608,1570,596,1574,577,1574,540,1568,531]]};
const mirM=new THREE.MeshBasicMaterial({map:mir.texture,color:0xe6ebee,depthTest:false,side:THREE.DoubleSide,fog:false}),mirM0=new THREE.MeshBasicMaterial({color:0x8fa1ad,depthTest:false,side:THREE.DoubleSide,fog:false}),mirG={};
for(const k in MIRP){const G=new THREE.Group();MIRP[k].forEach(p=>{const V=[];for(let i=0;i<p.length;i+=2)V.push(new THREE.Vector2(p[i]/1600,p[i+1]/900));const g=new THREE.ShapeGeometry(new THREE.Shape(V)),P=g.attributes.position,X=V.map(v=>v.x),Y=V.map(v=>v.y),x0=Math.min(...X),x1=Math.max(...X),y0=Math.min(...Y),y1=Math.max(...Y);
  // a tall side mirror shows its own side of the road behind; the wide one shows all of it
  const w=Math.min(1,(x1-x0)*1600/((y1-y0)*900)/(384/112)*1.15),c=w>.7?.5:(x0+x1)/2<.5?.36:.64,u0=c-w/2,uv=new Float32Array(P.count*2);for(let i=0;i<P.count;i++){uv[i*2]=1-(u0+w*(P.getX(i)-x0)/(x1-x0));uv[i*2+1]=1-(P.getY(i)-y0)/(y1-y0)}g.setAttribute('uv',new THREE.BufferAttribute(uv,2));const m=new THREE.Mesh(g,mirM);m.frustumCulled=false;G.add(m)});G.userData.n=G.children.length;if(k==='dash'||k==='dash_pickup'){/* held upright the cab roof is out of view, so the mirror gets a frame of its own at the top */const b=new THREE.Box3().setFromObject(G),f=new THREE.Mesh(G.children[0].geometry,new THREE.MeshBasicMaterial({color:0x0c1012,depthTest:false,side:THREE.DoubleSide,fog:false}));const cx=(b.min.x+b.max.x)/2,cy=(b.min.y+b.max.y)/2;f.scale.set(1.05,1.16,1);f.position.set(cx*(1-1.05),cy*(1-1.16),0);f.renderOrder=-1;f.frustumCulled=false;G.add(f);G.userData.f=f;G.userData.b=b}G.visible=false;mirSc.add(G);mirG[k]=G}
/* The mirror only shows what is close behind, and anything it has not drawn before is let in a few pieces a frame. Drawing the whole city behind the car at once used to lock the phone up. */
let mirTry=0,mirN=0,mirWait=20,mirOK=false;const mirSeen=new WeakSet(),mirHid=[],mirP=new THREE.Vector3(),mirFr=new THREE.Frustum(),mirM4=new THREE.Matrix4(),mirS=new THREE.Sphere(),mirCl=new THREE.Color();mirCam.far=240;mirCam.updateProjectionMatrix();
function drawMirror(){mirCam.position.copy(camera.position);mirCam.position.y+=.35;mirCam.lookAt(car.x-Math.sin(car.h)*40,hAt(car.x,car.z)+1.6,car.z+Math.cos(car.h)*40);mirCam.updateMatrixWorld();mirFr.setFromProjectionMatrix(mirM4.multiplyMatrices(mirCam.projectionMatrix,mirCam.matrixWorldInverse.copy(mirCam.matrixWorld).invert()));
 let n=5,v=50000,miss=0;mirHid.length=0;const hide=o=>{o.visible=false;mirHid.push(o)};
 const walk=o=>{if(!o.visible)return;if(o.isSprite){hide(o);return}const g=o.geometry;if(g&&(o.isMesh||o.isLine||o.isPoints)){let on=true;if(o.frustumCulled){if(!g.boundingSphere)g.computeBoundingSphere();mirS.copy(g.boundingSphere).applyMatrix4(o.matrixWorld);on=mirFr.intersectsSphere(mirS)}if(on&&!mirSeen.has(g)){const c=g.attributes.position?g.attributes.position.count:0;if(n>0&&(v>0||n===5)){n--;v-=c;mirSeen.add(g)}else if(!o.children.length){miss++;hide(o);return}}}for(const c of o.children)walk(c)};
 walk(scene);const ca=renderer.getClearAlpha();renderer.getClearColor(mirCl);try{renderer.setClearColor(FOG,1);renderer.setRenderTarget(mir);renderer.clear();renderer.render(scene,mirCam)}finally{renderer.setRenderTarget(null);renderer.setClearColor(mirCl,ca);for(const o of mirHid)o.visible=true}if(!miss||++mirTry>45)mirOK=true}
const mirKey=()=>{const u=$('dash').firstElementChild.getAttribute('src')||'';return u.split('/').pop().replace('.webp','')};
EXT.after=()=>{if(st.view!==1||!playing||document.body.classList.contains('photo'))return;const k=mirKey(),G=mirG[k];if(!G)return;const r=$('dash').firstElementChild.getBoundingClientRect();if(!r.width)return;
 // lighter graphics refresh the mirror less often and look less far back, but it is never switched off
 if(mirWait>0)mirWait--;else if((mirN++)%(mirOK?[3,6,10,16][st.lv|0]:2)===0){const f=st.slow?130:240;if(mirCam.far!==f){mirCam.far=f;mirCam.updateProjectionMatrix()}drawMirror()}
 for(const q in mirG)mirG[q].visible=q===k;const M=mirOK?mirM:mirM0;mirM0.color.set(FOG).multiplyScalar(.85);for(let i=0;i<G.userData.n;i++)G.children[i].material=M;const U=G.userData,up=U.f&&innerHeight>innerWidth;let L=r.left,T=r.top,RW=r.width,RH=r.height;if(up){const b=U.b,bb=$('bView').getBoundingClientRect();RW=Math.min(innerWidth*.46,210)/(b.max.x-b.min.x);RH=RW*9/16;L=innerWidth/2-RW*(b.min.x+b.max.x)/2;T=bb.bottom+10-RH*b.min.y}if(U.f)U.f.visible=!!up;G.position.set(L,innerHeight-T,0);G.scale.set(RW,-RH,1);mirO.right=innerWidth;mirO.top=innerHeight;mirO.updateProjectionMatrix();
 renderer.autoClear=false;try{renderer.render(mirSc,mirO)}finally{renderer.autoClear=true}};
EXT.mirWarm=()=>{const G=mirG.dash;G.visible=true;for(const M of[mirM,mirM0]){G.children[0].material=M;renderer.render(mirSc,mirO)}};
// the car cab sits just high enough that the row of buttons never covers the mirror
function fitDash(){const im=$('dash').firstElementChild,b=$('bView'),k=mirKey();im.style.bottom='';if(k!=='dash'||!b||innerHeight>innerWidth)return;const r=im.getBoundingClientRect(),q=b.getBoundingClientRect();if(!r.width||!q.width)return;const y=r.top+r.height*.328,over=y-(q.top-3);if(over>0)im.style.bottom=(innerHeight-r.bottom+Math.min(over,innerHeight*.13))+'px'}
addEventListener('resize',()=>setTimeout(fitDash,80));setInterval(()=>{if(playing&&st.view===1)fitDash()},1200);

/* ---------- seasons ---------- */
const SEAS=['Summer','Fall','Winter snow','Spring blossoms'];
const snowG=new THREE.BufferGeometry(),snowN=900,snowP=new Float32Array(snowN*3);for(let i=0;i<snowN;i++)snowP.set([(Math.random()-.5)*90,Math.random()*40,(Math.random()-.5)*90],i*3);snowG.setAttribute('position',new THREE.BufferAttribute(snowP,3));
const snow=new THREE.Points(snowG,new THREE.PointsMaterial({color:0xffffff,size:.28,transparent:true,opacity:.85,fog:false}));snow.frustumCulled=false;snow.visible=false;scene.add(snow);
const seaTx={};function setSeason(k){st.season=k;if(k===1||k===2){const n=k===2?'snowg':'leafg';shared.seaT.value=seaTx[n]||(seaTx[n]=tile('art/'+n+'.jpg'))}seasonTrees(k);shared.season.value=k===3?0:k;tCx=hCx=1e9;snow.visible=k===2;HS.snow.value=k===2?1:0;paintMats.forEach(m=>{m.emissive=new THREE.Color(k===2?0x2c2f33:0)})}
const calSeason=()=>[2,2,3,3,3,0,0,0,1,1,1,2][new Date().getMonth()];EXT.loaded.push(()=>setSeason(st.cal?calSeason():st.season));
EXT.step.push((dt)=>{if(!snow.visible)return;const cp=camera.position;snow.position.set(cp.x,cp.y-12,cp.z);const a=snowG.attributes.position;for(let i=0;i<snowN;i++){let y=a.array[i*3+1]-5*dt;if(y<0)y+=40;a.array[i*3+1]=y;a.array[i*3]+=Math.sin(time+i)*dt*.8}a.needsUpdate=true});

/* ---------- night lights on the bridge, port and landmarks ---------- */
let cityGlow=null;
EXT.loaded.push(()=>{const p=[],c=[],put=(x,y,z,col)=>{p.push(x,y,z);const k=new THREE.Color(col);c.push(k.r,k.g,k.b)};
 const A=BR.A,B=BR.B,L=Math.hypot(B[0]-A[0],B[1]-A[1]),nx=-(B[1]-A[1])/L,nz=(B[0]-A[0])/L;
 for(let i=0;i<=60;i++){const t=i/60,m=Math.abs(((t*2.2+.62)%1.1)/1.1-.5)*2,y=14+62*m*m;[-31,31].forEach(o=>put(wx(A[0]+(B[0]-A[0])*t)+nx*o,y+brG.position.y,wz(A[1]+(B[1]-A[1])*t)+nz*o,0xcfe8ff))}
 BR.T.forEach(t=>[-31,31].forEach(o=>put(wx(t[0])+nx*o,82+brG.position.y,wz(t[1])+nz*o,0xff3322)));
 const port=LMid('port'),h0=hAt(port.x,port.z);for(let i=0;i<3;i++)for(let j=0;j<4;j++)put(port.x-60+j*26,h0+57,port.z+i*46-46,j===0?0xff3322:0xffe2a0);
 LM.forEach(l=>{if(l.id==='narrows'||l.id==='port')return;const h=hAt(l.x,l.z);if(l.nu)return;for(let i=0;i<8;i++){const a=i*Math.PI/4,r=(SOLID[l.id]||22)+4;put(l.x+Math.cos(a)*r,h+3,l.z+Math.sin(a)*r,0xffd98a)}put(l.x,h+l.h+3,l.z,0xfff0c0)});
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));cityGlow=new THREE.Points(g,new THREE.PointsMaterial({map:glow.material.map,size:20,vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));cityGlow.frustumCulled=false;cityGlow.visible=false;scene.add(cityGlow)});
EXT.env.push(e=>{glowSkins.forEach(m=>m.emissiveIntensity=e.night>.9?.5:e.night*.3);if(cityGlow)cityGlow.visible=e.night>.5});

/* ---------- street-name blades on the corners near you ---------- */
const blades=[],bladeTex=new Map();
function nameTex(n){if(bladeTex.has(n))return bladeTex.get(n);if(bladeTex.size>70){const k=bladeTex.keys().next().value;bladeTex.get(k).dispose();bladeTex.delete(k)}const c=document.createElement('canvas');c.width=256;c.height=48;const g=c.getContext('2d');g.fillStyle='#0b6b3a';g.fillRect(0,0,256,48);g.strokeStyle='#fff';g.lineWidth=3;g.strokeRect(3,3,250,42);g.fillStyle='#fff';g.textAlign='center';g.textBaseline='middle';let f=30;do{g.font='bold '+f+'px Helvetica,Arial,sans-serif';f-=2}while(g.measureText(n).width>232&&f>12);g.fillText(n,128,25);const t=new THREE.CanvasTexture(c);bladeTex.set(n,t);return t}
let blT=0;
// how crowded a corner is with light, power and signal poles, so the sign goes on the clearest one
function poleNear(q){let n=0;const cx=Math.floor(q[0]/PCELL),cz=Math.floor(q[1]/PCELL);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const p of postG.get((cx+i)+','+(cz+j))||[])if(p[3]==='lamp'||p[3]==='pole'||p[3]==='signal'){const d=Math.hypot(p[0]-q[0],p[1]-q[1]);if(d<9)n+=9-d}return n}
EXT.step.push((dt,live)=>{if(!live||(blT-=dt)>0)return;blT=.8;while(blades.length<14){const g=new THREE.Group();cyl(g,.07,.07,3.6,0x8a9096,0,0,0,6);g.b=[0,1].map(i=>{const p=new THREE.Group(),m=new THREE.MeshBasicMaterial();[0,Math.PI].forEach(r=>{const q=new THREE.Mesh(new THREE.PlaneGeometry(2.7,.5),m);q.rotation.y=r;q.position.z=r?-.09:.09;p.add(q)});p.position.y=3.35+i*.55;p.m=m;g.add(p);return p});g.visible=false;scene.add(g);blades.push(g)}
 const found=[],seen=new Set();for(let gx=-1;gx<=1;gx++)for(let gz=-1;gz<=1;gz++){const l=SG.get((Math.floor(car.x/SGC)+gx)+','+(Math.floor(car.z/SGC)+gz));if(l)for(const s of l){if(s.k===2||!s.nm)continue;for(const c of s.cross){if(!c.o.nm||c.o.nm===s.nm||c.o.k===2)continue;const x=s.x1+(s.x2-s.x1)*c.t,z=s.z1+(s.z2-s.z1)*c.t,k=Math.round(x/14)+','+Math.round(z/14);if(seen.has(k))continue;seen.add(k);found.push({x,z,s,o:c.o,d:Math.hypot(x-car.x,z-car.z)})}}}
 found.sort((a,b)=>a.d-b.d);signG.clear();blades.forEach((g,i)=>{const f=found[i];if(!f||f.d>190){g.visible=false;return}const ux=(f.s.x2-f.s.x1)/f.s.len,uz=(f.s.z2-f.s.z1)/f.s.len,vx=(f.o.x2-f.o.x1)/f.o.len,vz=(f.o.z2-f.o.z1)/f.o.len,ws=(f.s.k?7:4.3)+1.6,wo=(f.o.k?7:4.3)+1.6,C=[[1,1],[-1,1],[1,-1],[-1,-1]].map(q=>[f.x-uz*ws*q[0]+ux*wo*q[1],f.z+ux*ws*q[0]+uz*wo*q[1]]).filter(q=>roadGap(q[0],q[1])>.5&&!hitBuilding(q[0],q[1])).sort((a,b)=>poleNear(a)-poleNear(b))[0];if(!C){g.visible=false;return}const x=C[0],z=C[1];postPut(signG,x,z,.09,'sign');
  g.visible=true;g.position.set(x,hAt(x,z),z);[[f.s,ux,uz],[f.o,vx,vz]].forEach((q,j)=>{const t=nameTex(shortName(q[0].nm));if(g.b[j].m.map!==t){g.b[j].m.map=t;g.b[j].m.needsUpdate=true}g.b[j].rotation.y=Math.atan2(-q[2],q[1])})})});

/* ---------- jobs at real street corners ---------- */
const CORN=[];const FOOD=['a stack of pizzas','a teriyaki order','birthday cake','two dozen donuts','a bag of burgers','fresh pho','a coffee run','a toolbox','a guitar amp','a box of records'];
EXT.loaded.push(()=>{const seen=new Set();SEGS.forEach(s=>{if(s.k===2||!s.nm||!s.main)return;s.cross.forEach(c=>{const o=c.o;if(!o.main||!o.nm||o.nm===s.nm||o.k===2||(s.k===0&&o.k===0))return;const k=[s.nm,o.nm].sort().join('|');if(seen.has(k))return;const x=s.x1+(s.x2-s.x1)*c.t,z=s.z1+(s.z2-s.z1)*c.t;if(x<wx(380)||x>wx(1880)||z<wz(620)||z>wz(1800))return;seen.add(k);CORN.push({id:'c'+CORN.length,n:shortName(s.k?s.nm:o.nm)+' & '+shortName(s.k?o.nm:s.nm),x,z,img:'art/ruston.jpg',a:s.nm,b:o.nm})})})});
const GOODS={restaurant:['a takeout order','dinner for four','a catering tray'],cafe:['a coffee run','a box of pastries'],fast_food:['a bag of burgers','a stack of pizzas'],bar:['a keg','a case of glasses'],supermarket:['a grocery order','party supplies'],library:['a box of books'],museum:['a crated exhibit'],theatre:['a rack of costumes'],school:['school supplies'],hospital:['medical supplies']};
const PLACE=[];EXT.loaded.push(()=>REAL.places.forEach((p,i)=>{const x=wx(p[0]),z=wz(p[1]),s=nearSeg(x,z,60);if(s&&s.main&&!LM.some(l=>Math.hypot(l.x-x,l.z-z)<70)){const t=projT(s,x,z);PLACE.push({id:'p'+i,n:p[2],ty:p[3],ad:p[4],x:s.x1+(s.x2-s.x1)*t,z:s.z1+(s.z2-s.z1)*t,img:'art/ruston.jpg'})}}));
EXT.offers.push(of=>{if(CORN.length<10)return;for(let t=0;t<30;t++){const a=Math.random()<.7&&PLACE.length?rnd(PLACE):rnd(CORN),b=PLACE.length?rnd(PLACE):rnd(CORN),d=Math.hypot(a.x-b.x,a.z-b.z);if(d<500||d>2600)continue;const o={a,b:b.ad?Object.assign({},b,{n:b.n+', '+shortName(b.ad)}):b,d,ride:false,item:GOODS[a.ty]?rnd(GOODS[a.ty]):rnd(FOOD),pay:Math.round(18+d*.03),time:Math.round(d/20+35),tag:'📍 '};of.splice(1,1,o);break}
 of.forEach(o=>{const r=Math.abs(o.a.x-o.b.x)+Math.abs(o.a.z-o.b.z);o.time=Math.max(o.time,Math.round(r/23+30))})});

/* ---------- activities: parking, bus, containers, tour ---------- */
function endAct(msg){act=null;auto=false;tgt.visible=false;parkG.visible=false;if(tempCar)useVehicle(null);if(msg)toast(msg);if(mode==='jobs')boardWait=6;if(mode==='story'&&msg)setTimeout(storyNext,2600);save()}
function begin(a){$('jobChip').style.display='none';race=null;job=null;guide=null;carG.userData.pass.visible=false;act=a;$('mapO').style.display='none';$('jobO').style.display='none'}
function mark(x,z,c){tgt.position.x=x;tgt.position.z=z;tgt.material.color.setHex(c||0x3dff9a);tgt.visible=true}
/* ---------- where the car is put down: always in a driving lane, facing along it, clear of everything. The only other places are your own driveway and the drift lot ---------- */
const SPAWN={keep:null};
const postNear=(x,z,m)=>{for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const G of[postG,treeG,signG])for(const e of G.get((Math.floor(x/PCELL)+i)+','+(Math.floor(z/PCELL)+j))||[])if(Math.hypot(e[0]-x,e[1]-z)<e[2]+m)return true;return false};
const carFits=(x,z,h)=>{if(isWater(x,z)||bodyHit(x,z,h)||onRail(x,z,6))return false;const s=Math.sin(h),c=-Math.cos(h);return[-1.8,0,1.8].every(a=>!postNear(x+s*a,z+c*a,1.05))};
const laneOK=(x,z,h)=>{const L=tempCar==='bus'?6:tempCar==='truck'?8.2:2.4,s=Math.sin(h),c=-Math.cos(h);return roadGap(x,z)<-1&&roadGap(x+s*L,z+c*L)<-.5&&roadGap(x-s*L,z-c*L)<-.5&&carFits(x,z,h)};
function laneSpot(x,z,h){const L=[];for(const s of SEGS){if(s.len<12)continue;const t=projT(s,x,z),px=s.x1+(s.x2-s.x1)*t,pz=s.z1+(s.z2-s.z1)*t,d=Math.hypot(px-x,pz-z);/* a freeway only if you were on it */if(s.k===2&&d>7)continue;L.push([d,s,t])}L.sort((a,b)=>a[0]-b[0]);
 for(const [,s,t] of L.slice(0,400)){const ux=(s.x2-s.x1)/s.len,uz=(s.z2-s.z1)/s.len,off=s.ow?0:s.k?3:2.1,side=-(x-s.x1)*uz+(z-s.z1)*ux;let dirs=s.ow?[1]:h!=null?[ux*Math.sin(h)-uz*Math.cos(h)>=0?1:-1]:[side>=0?1:-1];if(!s.ow)dirs.push(-dirs[0]);
  for(const g of[0,4,-4,9,-9,15,-15,24,-24,40,-40]){const a=t*s.len+g;if(a<Math.min(7,s.len/2)||a>s.len-Math.min(7,s.len/2))continue;if((s.cross||[]).some(k=>Math.abs(k.t*s.len-a)<10))continue;for(const q of dirs){const X=s.x1+ux*a-uz*off*q,Z=s.z1+uz*a+ux*off*q,H=Math.atan2(ux*q,-uz*q);if(laneOK(X,Z,H))return[X,Z,H]}}}
 return[wx(585),wz(1376),-1.13]}
nearestRoad=function(x,z,h){return laneSpot(x,z,h)};
const clearSpot=()=>traffic.forEach(c=>{if(c.g.visible&&Math.hypot(c.g.position.x-car.x,c.g.position.z-car.z)<c.half+12){c.seg=null;c.kn=null;c.kn0=0;c.yaw=null;c.g.visible=false}});
// raw: this exact spot is meant (your driveway, the drift lot, a race grid)
function putCar(x,z,h,raw){if(!raw){const p=laneSpot(x,z,h);x=p[0];z=p[1];h=p[2]}car.x=x;car.z=z;car.v=0;car.sl=car.drift=car.w=0;car.air=car.vy=0;car.steer=0;if(h!=null)car.h=h;car.ph=car.h;camInit=false;SPAWN.keep=raw?[x,z]:null;clearSpot()}
EXT.settle=()=>{const k=SPAWN.keep;if(k&&Math.hypot(k[0]-car.x,k[1]-car.z)<1&&!bodyHit(car.x,car.z,car.h)){clearSpot();return}putCar(car.x,car.z,car.h)};
const parkG=new THREE.Group();(()=>{const w=new THREE.MeshBasicMaterial({color:0xffffff,polygonOffset:true,polygonOffsetFactor:-9,polygonOffsetUnits:-9}),f=(a,b,x,z)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(a,b).rotateX(-Math.PI/2),w);m.position.set(x,.22,z);parkG.add(m)};f(.16,7,-1.6,0);f(.16,7,1.6,0);f(3.2,.16,0,-3.5);f(3.2,.16,0,3.5);
 [[-1.9,-3.9],[1.9,-3.9],[-1.9,3.9],[1.9,3.9]].forEach(p=>{const c=new THREE.Mesh(new THREE.ConeGeometry(.28,.8,10),mat(0xf26a1b));c.position.set(p[0],.55,p[1]);parkG.add(c)});parkG.visible=false;scene.add(parkG)})();
const PARKS=[{id:'dt',n:'Downtown parallel',d:'Tuck in along the curb near Union Station',at:'union',back:0},{id:'dome',n:'Dome back-in',d:'Back into the spot by the Tacoma Dome',at:'dome',back:1},{id:'rus',n:'Point Ruston squeeze',d:'Parallel park by the promenade',at:'ruston',back:0}];
function startPark(p){const l=LMid(p.at);let s=null,bd=1e9;SEGS.forEach(q=>{if(q.k!==0||q.len<26)return;const d=Math.hypot(q.mx-l.x,q.mz-l.z);if(d<bd&&!isWater(q.mx,q.mz)){bd=d;s=q}});const ux=(s.x2-s.x1)/s.len,uz=(s.z2-s.z1)/s.len,h=Math.atan2(ux,-uz),off=6.2,px=s.mx-uz*off,pz=s.mz+ux*off;
 parkG.position.set(px,hAt(px,pz),pz);parkG.rotation.y=p.back?-(h+Math.PI/2):-h;parkG.visible=true;putCar(s.mx-ux*24-uz*1.8,s.mz-uz*24+ux*1.8,h);let t=0,still=0;const ph=p.back?h+Math.PI/2:h;toast(p.back?'Back in between the cones.':'Park between the cones, straight.');
 begin({t:'park',update(dt){t+=dt;const d=Math.hypot(car.x-px,car.z-pz);let a=Math.abs(((car.h-ph)%(2*Math.PI)+3*Math.PI)%(2*Math.PI)-Math.PI);const flip=Math.min(a,Math.PI-a),good=d<1.1&&(p.back?Math.PI-a:flip)<.2;still=good&&Math.abs(car.v)<.4?still+dt:0;mark(px,pz,0xffc531);
  if(still>1){const best=st.park[p.id],win=!best||t<best;if(win)st.park[p.id]=t;const pay=30+Math.max(0,Math.round(40-t))+(d<.5?15:0);st.cash+=pay;beep(990,.2);endAct('Parked in '+t.toFixed(1)+' s'+(win?', your best':'')+'. +$'+pay)}else if(t>120)endAct('Time is up on that one.');
  return{t:{x:px,z:pz},tt:p.n,ts:t.toFixed(0)+' s · '+(good?'Hold it…':d<4?'Straighten up':'Get in the box')}}})}
/* bus: the real Pierce Transit routes and stops */
let BUSR=null;
function busRoutes(){if(BUSR)return BUSR;return BUSR=REAL.bus.map(r=>{const o=[];r.s.forEach(q=>{const x=wx(q[0]),z=wz(q[1]);let b=null,bd=1e9;for(const s of SEGS){if(!s.main||s.k===2||Math.abs(s.mx-x)>160||Math.abs(s.mz-z)>160)continue;const t=projT(s,x,z),d=Math.hypot(s.x1+(s.x2-s.x1)*t-x,s.z1+(s.z2-s.z1)*t-z);if(d<bd){bd=d;b={x:s.x1+(s.x2-s.x1)*t,z:s.z1+(s.z2-s.z1)*t}}}
 if(!b||bd>45)return;const l=o[o.length-1];if(l&&Math.hypot(l.x-b.x,l.z-b.z)<120)return;b.n=q[2].replace(/ Street| Avenue/g,m=>m===' Street'?' St':' Ave').replace(/ (North|South)(?= |$)/g,'').replace(/ - Zone \w$| Zone \w$| \[\w+\]$/,'');o.push(b)});return{n:r.n.split(' ').slice(0,2).join(' '),to:r.n.split(' ').slice(2).join(' ').replace(/ TC$/,'').replace('Terminal','Dock'),s:o}})}
function startBus(k){const RT=busRoutes()[k||0],stops=RT.s;useVehicle('bus');const p1=stops[1];putCar(stops[0].x,stops[0].z,Math.atan2(p1.x-stops[0].x,-(p1.z-stops[0].z)));const rt=findRoute(stops[0].x,stops[0].z,p1.x,p1.z);if(rt){const q=rt.find(e=>Math.hypot(e.x-car.x,e.z-car.z)>6);if(q)car.h=Math.atan2(q.x-car.x,-(q.z-car.z))}let i=1,on=6+(Math.random()*8|0),wait=0,earned=0,t=0;toast(on+' riders aboard. Next stop: '+p1.n);
 begin({t:'bus',update(dt){t+=dt;const s=stops[i],d=Math.hypot(s.x-car.x,s.z-car.z);mark(s.x,s.z,0x4aa3ff);if(d<45&&Math.abs(car.v)<2){wait+=dt;if(wait>1.8){wait=0;const off=i===stops.length-1?on:Math.min(on,1+(Math.random()*5|0)),up=i===stops.length-1?0:(Math.random()*7|0);on+=up-off;const f=off*3;earned+=f;st.cash+=f;beep(880,.15);i++;if(i>=stops.length){st.done++;st.cash+=60;endAct('End of the line. You made $'+(earned+60)+'.');return null}toast(off+' off, '+up+' on. Next: '+stops[i].n)}}else wait=0;
  return{t:s,tt:RT.n+': '+s.n,ts:(d<45?wait>0?'Doors open…':'Stop here':MI(d).toFixed(1)+' mi')+' · '+on+' riders · $'+earned}}})}
/* container haul from the port */
function startHaul(){useVehicle('truck');const P=LMid('port'),D=rnd([LMid('airport'),LMid('cheney'),LMid('dome'),LMid('titlow')]),s=nearestSeg(P.x,P.z),p=[s.mx,s.mz];putCar(p[0],p[1],Math.atan2(s.x2-s.x1,-(s.z2-s.z1)));const d0=Math.hypot(D.x-p[0],D.z-p[1]),pay=Math.round(120+d0*.045);const rt=findRoute(p[0],p[1],D.x,D.z)||[];let rl=0;for(let i=1;i<rt.length;i++)rl+=Math.hypot(rt[i].x-rt[i-1].x,rt[i].z-rt[i-1].z);let left=Math.round((rl||d0*1.4)/15+45),dm=st.dmg;toast('Container loaded at the Port. Easy on the corners.');
 begin({t:'haul',update(dt){left-=dt;const d=Math.hypot(D.x-car.x,D.z-car.z);mark(D.x,D.z);if(d<Math.max(110,nearestSegD(D)+30)&&Math.abs(car.v)<12){const cut=st.dmg>dm+5?.7:1,g=Math.round(pay*cut);st.cash+=g;st.done++;beep(990,.2);endAct('Container delivered: $'+g+(cut<1?' after damage':''));return null}if(left<=0){endAct('The dock closed. No pay.');return null}
  return{t:D,tt:'Haul to '+D.n,ts:MI(d).toFixed(1)+' mi · '+fmt(left)+' left · $'+pay}}})}
/* guided tour with the facts read aloud where a voice is available */
let ttsNS=null;if(window.claude&&claude.use)claude.use('tts').then(t=>ttsNS=t).catch(()=>{});
function speak(t){if(!sndOn)return;if(ttsNS){ttsNS.speak(t,{language:'en'}).catch(()=>{});return}if(INAPP&&TacomaApp.speak){TacomaApp.speak(t);return}try{if(window.speechSynthesis){speechSynthesis.cancel();speechSynthesis.speak(new SpeechSynthesisUtterance(t))}}catch(e){}}
function startTour(){const todo=LM.slice(),order=[];let x=car.x,z=car.z;while(todo.length){todo.sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z));const l=todo.shift();order.push(l);x=l.x;z=l.z}let i=0,pause=0;
 begin({t:'tour',update(dt){const l=order[i];if(pause>0){pause-=dt;car.v*=Math.max(0,1-dt*3);if(pause<=0){i++;if(i>=order.length){st.cash+=100;endAct('Tour complete. All '+LM.length+' landmarks, +$100.');return null}}return{t:order[Math.min(i,order.length-1)],tt:l.n,ts:'Stop '+(i+1)+' of 16'}}
  const d=Math.hypot(l.x-car.x,l.z-car.z),near=nearestSegD(l);mark(l.x,l.z,0xffc531);if(d<Math.max(95,near+25)){if(!st.found.includes(l.id)){st.found.push(l.id);l.beacon.visible=false}showCard(l,10);speak(l.n+'. '+l.t);pause=10}
  return{t:l,tt:'Tour: '+l.n,ts:'Stop '+(i+1)+' of '+LM.length+' · '+MI(d).toFixed(1)+' mi'}}});toast('City tour. Tap AUTO and the car drives itself.')}
const nsd=new Map();function nearestSegD(l){if(nsd.has(l.id))return nsd.get(l.id);const s=nearestSeg(l.x,l.z),t=projT(s,l.x,l.z),d=Math.hypot(l.x-(s.x1+(s.x2-s.x1)*t),l.z-(s.z1+(s.z2-s.z1)*t));nsd.set(l.id,d);return d}
const startRace0=startRace;startRace=function(r){if(act)endAct();auto=false;cruise=0;startRace0(r)};
const start0=start;start=function(m){if(act)endAct();auto=false;cruise=0;start0(m)};
$('mFree').onclick=()=>start('free');$('mJobs').onclick=()=>start('jobs');

/* ---------- menu additions ---------- */
(()=>{const b=document.createElement('button');b.className='x';b.dataset.t='tFun';b.textContent='Activities';$('tabs').insertBefore(b,$('tabs').children[2]);const d=document.createElement('div');d.className='tab';d.id='tFun';d.innerHTML='<div id="fun"></div>';$('tSet').parentNode.appendChild(d);
 document.querySelectorAll('#tabs .x').forEach(q=>q.onclick=()=>{document.querySelectorAll('#tabs .x').forEach(x=>x.classList.toggle('on',x===q));document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('on',t.id===q.dataset.t))})})();
EXT.menu.push(()=>{const F=$('fun');F.innerHTML='';if(act)F.appendChild(row('<b>Activity running</b>','Quit it',()=>{endAct('Activity ended.');drawMenu()}));
 F.appendChild(row('<b>City tour</b><br><small>All '+LM.length+' landmarks, with the story of each. AUTO drives for you.</small>','Start',startTour));busRoutes().forEach((r,k)=>F.appendChild(row('<b>Bus '+r.n+'</b><br><small>To '+r.to+', '+r.s.length+' real stops. Fares are yours.</small>','Start',()=>startBus(k))));F.appendChild(row('<b>Haul a container</b><br><small>From the Port, against the clock</small>','Start',startHaul));
 const h=document.createElement('h4');h.textContent='Parking';F.appendChild(h);PARKS.forEach(p=>F.appendChild(row('<b>'+p.n+'</b><br><small>'+p.d+' · best '+(st.park[p.id]?st.park[p.id].toFixed(1)+' s':'none yet')+'</small>','Park',()=>startPark(p))));
 const Z=$('settings'),add=(a,b,c,d)=>Z.insertBefore(row(a,b,c,d),Z.children[1]||null);
 add('<b>Season</b>'+(st.cal?'<br><small>Follows the real calendar</small>':''),st.cal?'Calendar: '+SEAS[st.season]:SEAS[st.season],()=>{if(st.cal){st.cal=0;setSeason(0)}else if(st.season===3){st.cal=1;setSeason(calSeason())}else setSeason(st.season+1);save();drawMenu()},!!st.cal);add('<b>Gear shifter</b><br><small>Park, reverse and drive on a button by the limit sign</small>',st.gears?'On':'Off',()=>{st.gears=!st.gears;applyGears();save();drawMenu()},st.gears);
 add('<b>Extra-sharp streets</b><br><small>Closest satellite pictures downtown, North End, 6th Ave and the bridge</small>',st.mid?'Off':'On',()=>{st.mid=!st.mid;save();drawMenu()},!st.mid);
 if(tiltOK||INAPP||IOS)add('<b>Tilt steering</b><br><small>Steer by tilting the phone</small>',st.tilt?'On':'Off',()=>{st.tilt=!st.tilt;inp.steer=0;save();drawMenu()},st.tilt);
 Z.appendChild(row('<b>Police</b>',st.nocop?'Off':'On',()=>{st.nocop=!st.nocop;save();drawMenu()},!st.nocop))});

/* ---------- photo save ---------- */
let dlNS=null;if(window.claude&&claude.use)claude.use('downloads').then(d=>{dlNS=d;if(d)$('shotS').style.display='inline-block'}).catch(()=>{});
(()=>{const b=document.createElement('button');b.id='shotS';b.className='x on';b.textContent='Save postcard';b.style.cssText='display:none;margin-right:8px';$('shotX').parentNode.insertBefore(b,$('shotX'));if(INAPP)b.style.display='inline-block';
 b.onclick=async()=>{const src=$('shotI').src;try{if(INAPP){TacomaApp.save(src.split(',')[1]);toast('Saved to your photos.')}else{const blob=new Blob([Uint8Array.from(atob(src.split(',')[1]),c=>c.charCodeAt(0))],{type:'image/jpeg'});await dlNS.save({filename:'tacoma-postcard.jpg',data:blob})}}catch(e){toast('The picture was not saved.')}}})();

/* ---------- skid marks, tire smoke, dust and squeal ---------- */
const SK={n:2600,i:0,last:[null,null],amt:0};
SK.m=new THREE.InstancedMesh(new THREE.PlaneGeometry(.24,1).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x08090a,transparent:true,opacity:.42,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-9,polygonOffsetUnits:-9}),SK.n);SK.m.count=0;SK.m.frustumCulled=false;SK.m.renderOrder=5;scene.add(SK.m);
const PUFF=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),r=g.createRadialGradient(32,32,2,32,32,31);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.5,'rgba(255,255,255,.55)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64);const t=new THREE.CanvasTexture(c),L=[];for(let i=0;i<84;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false,opacity:0}));s.visible=false;s.t=9;s.renderOrder=7;scene.add(s);L.push(s)}return L})();
let puffT=0,sqO=null,sqG=null;
EXT.step.push((dt,live)=>{PUFF.forEach(s=>{if(!s.visible)return;s.t+=dt;const k=s.t/s.life;if(k>=1){s.visible=false;return}s.position.y+=dt*.7;s.scale.setScalar(s.sz*(.5+k*1.6));s.material.opacity=s.op*(1-k)*Math.min(1,k*8)});
 const v=Math.abs(car.v),sl=Math.abs(car.sl||0),eb=(inp.eb||keys.Space)&&v>6,off=live&&roadGap(car.x,car.z)>.5&&!onPad(car.x,car.z),slick=env.wet||st.season===2,hard=car.braking&&v>26;let a=0;if(live&&!off)a=Math.max(eb?1:0,sl>.085?clamp((sl-.085)*12,0,1):0,hard?.45:0);SK.amt+=(a-SK.amt)*Math.min(1,dt*9);
 const sn=Math.sin(car.h),cs=Math.cos(car.h),hw=tempCar?1.05:.76,bk=tempCar?3.2:1.5;
 [-1,1].forEach((q,i)=>{const x=car.x-sn*bk+cs*q*hw,z=car.z+cs*bk+sn*q*hw,L=SK.last[i];if(a<.3||slick){SK.last[i]=null;return}if(!L){SK.last[i]=[x,z];return}const d=Math.hypot(x-L[0],z-L[1]);if(d<.55)return;if(d<5){const M=new THREE.Matrix4(),mx=(x+L[0])/2,mz=(z+L[1])/2,y0=hAt(L[0],L[1]),y1=hAt(x,z);const E=new THREE.Euler(Math.atan2(y1-y0,d),Math.atan2(-(x-L[0]),-(z-L[1])),0,'YXZ');M.compose(new THREE.Vector3(mx,(y0+y1)/2+.38,mz),new THREE.Quaternion().setFromEuler(E),new THREE.Vector3(1,1,d*1.005));SK.m.setMatrixAt(SK.i,M);SK.i=(SK.i+1)%SK.n;SK.m.count=Math.max(SK.m.count,Math.min(SK.n,SK.i||SK.n));SK.m.instanceMatrix.needsUpdate=true}SK.last[i]=[x,z]});
 const dust=off&&v>11,want=live&&!st.slow&&(a>.42||dust);if(want&&(puffT-=dt)<=0){puffT=dust?.07:st.lv?.026:.013;const s=PUFF.find(s=>!s.visible);if(s){const q=Math.random()<.5?-1:1;s.position.set(car.x-sn*(bk+.4)+cs*q*hw,hAt(car.x,car.z)+.45,car.z+cs*(bk+.4)+sn*q*hw);s.t=0;s.life=dust?1:1.05+a*.7;s.sz=dust?2.1:2.3+a*1.1;s.op=dust?.5:.5*a+.3;s.material.color.setHex(st.season===2?0xf4f8fc:dust?0xa8946e:env.wet?0xc4d2dc:0xdedede);s.scale.setScalar(.6);s.visible=true}}
 if(ac){if(!sqO){sqG=ac.createGain();sqG.gain.value=0;const f=ac.createBiquadFilter();f.type='bandpass';f.frequency.value=1150;f.Q.value=3;const nz=ac.createBufferSource();nz.buffer=nBuf();nz.loop=true;nz.start();sqO=[0,1].map(i=>{const o=ac.createBiquadFilter();o.type='bandpass';o.Q.value=i?26:17;o.frequency.value=i?1010:845;nz.connect(o);o.connect(f);return o});f.Q.value=.5;f.connect(sqG);sqG.connect(OUT())}
  sqG.gain.value=sndOn&&live&&!slick&&!$('mapO').offsetParent?SK.amt*.27:0;sqO[0].frequency.value=800+v*2+Math.sin(time*31)*22;sqO[1].frequency.value=955+v*2.6+Math.sin(time*23)*26}});

