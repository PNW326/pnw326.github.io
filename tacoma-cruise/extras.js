"use strict";
/* Tacoma Cruise extras: street furniture, people, train, ships, police, story, damage and gas, race extras, photo mode, daily challenge.
   Uses the globals from game.js. */
if(st.fuel==null)st.fuel=100;if(st.dmg==null)st.dmg=0;if(!st.ghost)st.ghost={};if(!st.medal)st.medal={};if(st.story==null)st.story=0;if(!st.daily)st.daily={day:'',streak:0};
const LMid=id=>LM.find(l=>l.id===id);
const rnd=a=>a[Math.random()*a.length|0];
function inst(geo,m,list){byCell(list,p=>p).forEach((l,k)=>addChunk(inst1(geo,m,l),k,850))}
function inst1(geo,m,list){const im=new THREE.InstancedMesh(geo,m,list.length),M=new THREE.Matrix4(),q=new THREE.Quaternion(),Y=new THREE.Vector3(0,1,0),P=new THREE.Vector3(),O=new THREE.Vector3(1,1,1);
 list.forEach((p,i)=>{q.setFromAxisAngle(Y,p[2]||0);P.set(p[0],hAt(p[0],p[1]),p[1]);M.compose(P,q,O);im.setMatrixAt(i,M)});im.frustumCulled=false;scene.add(im);return im}

const cutG=(w,h,ox)=>{const g=new THREE.PlaneGeometry(w,h).translate(ox||0,h/2,0);g.setAttribute('normal',new THREE.Float32BufferAttribute([0,1,0,0,1,0,0,1,0,0,1,0],3));g.setIndex(Array.from(g.index.array).concat([1,2,0,1,3,2]));return g};
const cutM=(n,c,at)=>new THREE.MeshLambertMaterial({color:c||0xb8b8b8,map:new THREE.TextureLoader().load('art/'+n+'.webp'),alphaTest:at||.45});

/* ---------- street furniture ---------- */
let lampMat,glow,sigMat;
EXT.loaded.push(()=>{const lamps=[],poles=[],stops=[],sigs=[],gp=[];
 SEGS.forEach(s=>{if(s.k===2)return;const ux=(s.x2-s.x1)/s.len,uz=(s.z2-s.z1)/s.len,w=(s.k?15:8.5)/2+1.6;
  for(let d=(s.i*37)%90,i=s.i;d<s.len-4&&lamps.length<8000;d+=90,i++){const sd=i%2?1:-1,x=s.x1+ux*d-uz*w*sd,z=s.z1+uz*d+ux*w*sd;if(solidAt(x,z)||roadGap(x,z)<.7)continue;const a=Math.atan2(ux*sd,uz*sd);lamps.push([x,z,a]);gp.push(x+Math.cos(a)*2.75,hAt(x,z)+8.5,z-Math.sin(a)*2.75)}
  for(let d=(s.i*53)%170;d<s.len-4&&poles.length<3500;d+=170){const x=s.x1+ux*d+uz*(w+1.5),z=s.z1+uz*d-ux*(w+1.5);if(!solidAt(x,z)&&roadGap(x,z)>2.6)poles.push([x,z,Math.atan2(-uz,ux)])}
  s.cross.forEach(c=>{if(c.sig&&s.i<c.o.i){const rk=sigNear(s.x1+(s.x2-s.x1)*c.t,s.z1+(s.z2-s.z1)*c.t);if(rk.used)return;rk.used=1;const x=s.x1+(s.x2-s.x1)*c.t,z=s.z1+(s.z2-s.z1)*c.t;for(const w of [9,11,13,15]){const q=[[1,1],[-1,1],[1,-1],[-1,-1]].find(q=>roadGap(x-uz*w*q[0]+ux*w*q[1],z+ux*w*q[0]+uz*w*q[1])>.7);if(q){sigs.push([x-uz*w*q[0]+ux*w*q[1],z+ux*w*q[0]+uz*w*q[1],Math.atan2(-uz,ux),c.g]);break}}}})});
 REAL.stop.forEach(p=>{const x=wx(p[0]),z=wz(p[1]),q=nearSeg(x,z,12);if(!q)return;const ux=(q.x2-q.x1)/q.len,uz=(q.z2-q.z1)/q.len,near1=Math.hypot(x-q.x1,z-q.z1)<Math.hypot(x-q.x2,z-q.z2)?-1:1,w=(q.k?7:4.3)+1.5;stops.push([x-uz*w*near1,z+ux*w*near1,Math.atan2(ux,uz)+(near1>0?Math.PI:0)])});
 const hyd=[],shel=[];SEGS.forEach(s=>{if(s.k===2||s.i%3)return;const ux=(s.x2-s.x1)/s.len,uz=(s.z2-s.z1)/s.len,w=(s.k?(s.ow?10:14):8.5)/2+2.3;for(let d=20+(s.i*29)%120;d<s.len-6&&hyd.length<2500;d+=230){const x=s.x1+ux*d-uz*w,z=s.z1+uz*d+ux*w;if(!solidAt(x,z)&&roadGap(x,z)>.8)hyd.push([x,z,Math.atan2(ux,uz)],[x,z,Math.atan2(ux,uz)+Math.PI/2])}});
 REAL.shel.forEach(p=>{const x=wx(p[0]),z=wz(p[1]),q=nearSeg(x,z,30);if(!q||q.k===2)return;const ux=(q.x2-q.x1)/q.len,uz=(q.z2-q.z1)/q.len,t=clamp(((x-q.x1)*ux+(z-q.z1)*uz),0,q.len),px=q.x1+ux*t,pz=q.z1+uz*t,sd=-(x-px)*uz+(z-pz)*ux>=0?1:-1,w=((q.k?(q.ow?10:14):8.5)/2+3.4)*sd,X=px-uz*w,Z=pz+ux*w;if(!solidAt(X,Z)&&roadGap(X,Z)>1.6)shel.push([X,Z,Math.atan2(-uz,ux)+Math.PI/2])});
 // benches by the parks and along the Ruston Way waterfront
 const ben=[],bench=(q,t,sd,turn)=>{const ux=(q.x2-q.x1)/q.len,uz=(q.z2-q.z1)/q.len,w=(HW(q)+2.7)*sd,x=q.x1+(q.x2-q.x1)*t-uz*w,z=q.z1+(q.z2-q.z1)*t+ux*w;if(!solidAt(x,z)&&roadGap(x,z)>1.2)ben.push([x,z,Math.atan2(-uz,ux)+(sd>0?Math.PI:0)+(turn?Math.PI:0)])};
 REAL.places.forEach(p=>{if(p[3]!=='park')return;const x=wx(p[0]),z=wz(p[1]),q=nearSeg(x,z,80);if(!q||q.k===2||q.len<14)return;const ux=(q.x2-q.x1)/q.len,uz=(q.z2-q.z1)/q.len,sd=-(x-q.mx)*uz+(z-q.mz)*ux>=0?1:-1;bench(q,.3,sd);bench(q,.7,sd)});
 SEGS.forEach(q=>{if(!/Ruston Way/.test(q.nm)||q.len<16||q.i%2)return;const ux=(q.x2-q.x1)/q.len,uz=(q.z2-q.z1)/q.len;[-1,1].forEach(sd=>{if(isWater(q.mx-uz*45*sd,q.mz+ux*45*sd))bench(q,.5,sd,1)})});
 const along=(l,w)=>[].concat(...l.map(p=>[-1,-.66,-.33,0,.33,.66,1].map(k=>[p[0]+Math.cos(p[2])*w*k,p[1]-Math.sin(p[2])*w*k])));
 inst(cutG(2.5,1.34),cutM('bench',0xc2c2c2),ben);addPosts(along(ben,1.05),.2,'bench');window.__ben=ben;
 // mailboxes and garbage bins along the neighbourhood streets
 const mail=[],bins=[];SEGS.forEach(q=>{if(q.k!==0||q.i%2||q.len<24)return;const ux=(q.x2-q.x1)/q.len,uz=(q.z2-q.z1)/q.len,a=Math.atan2(-uz,ux);
  for(let d=10+(q.i*17)%40,n=q.i;d<q.len-8&&mail.length<5200;d+=58,n++){const sd=n%2?1:-1,w=(HW(q)+2)*sd,x=q.x1+ux*d-uz*w,z=q.z1+uz*d+ux*w;if(!solidAt(x,z)&&roadGap(x,z)>1.4)mail.push([x,z,a+(sd>0?Math.PI:0)],[x,z,a+Math.PI/2])}
  for(let d=30+(q.i*31)%90,n=q.i;d<q.len-8&&bins.length<1500;d+=170,n++){const sd=n%2?-1:1,w=(HW(q)+2.3)*sd,x=q.x1+ux*d-uz*w,z=q.z1+uz*d+ux*w;if(!solidAt(x,z)&&roadGap(x,z)>1.6)bins.push([x,z,a+(sd>0?Math.PI:0)])}});
 inst(cutG(.43,1.06),cutM('mailbox',0xc8c8c8),mail);inst(cutG(1.55,.88),cutM('bins',0xc4c4c4),bins);window.__yard=[mail,bins];addPosts(mail.filter((p,i)=>!(i%2)),.1,'mailbox');addPosts(along(bins,.5),.25,'bin');
 inst(cutG(.5,.87),cutM('hydrant'),hyd);shel.splice(0,shel.length,...shel.filter(p=>[-2.2,0,2.2].every(o=>!hitLM(p[0]+Math.sin(p[2])*o,p[1]+Math.cos(p[2])*o)&&!hitLM(p[0]+Math.cos(p[2])*o,p[1]-Math.sin(p[2])*o))));inst(cutG(4.2,2.72),cutM('shelter'),shel);addPosts(hyd.filter((p,i)=>!(i%2)),.18,'hydrant');addPosts(along(shel,1.95),.2,'shelter');addPosts(lamps,.16,'lamp');addPosts(poles,.18,'pole');addPosts(sigs,.24,'signal');stops.splice(0,stops.length,...stops.filter(p=>roadGap(p[0],p[1])>.3));addPosts(stops,.08,'stop');BR.T.forEach(t=>{const L=Math.hypot(BR.ux,BR.uz),nx=-BR.uz/L,nz=BR.ux/L;[-31,-11,11,31].forEach(o=>{const x=wx(t[0])+nx*o,z=wz(t[1])+nz*o;if(roadGap(x,z)>1.6)postPut(postG,x,z,1.7,'tower')})});window.__posts={lamps,poles,sigs,stops,hyd,shel,ben,mail,bins};
 const steel=mat(0x6d7378),wood=mat(0x5a4632);
 inst(cutG(3.92,9,3.92*.357),cutM('lamp',0,.3),lamps);inst(new THREE.CylinderGeometry(.05,.13,7.4,5).translate(0,3.7,0),steel,lamps);
 lampMat=new THREE.MeshBasicMaterial({color:0x9aa0a4});inst(new THREE.BoxGeometry(.7,.06,.3).translate(2.75,8.55,0),lampMat,lamps);
 const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,236,170,1)');gr.addColorStop(.3,'rgba(255,220,130,.45)');gr.addColorStop(1,'rgba(255,210,110,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);
 const gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.Float32BufferAttribute(gp,3));
 glow=new THREE.Points(gg,new THREE.PointsMaterial({map:new THREE.CanvasTexture(c),size:26,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,fog:false}));glow.frustumCulled=false;glow.visible=false;scene.add(glow);
 inst(cutG(4.4,11),cutM('upole',0,.3),poles);inst(new THREE.CylinderGeometry(.08,.14,10.8,5).translate(0,5.4,0),wood,poles);
 const sg=cutG(.975,3.2);sg.setIndex(Array.from(sg.index.array).slice(0,6));inst(sg,cutM('stop',0xc4c4c4,.3),stops);inst(new THREE.CylinderGeometry(.5,.5,.03,8).rotateY(Math.PI/8).rotateX(Math.PI/2).translate(0,2.73,-.04),steel,stops);inst(new THREE.CylinderGeometry(.04,.04,2.4,5).translate(0,1.2,-.05),steel,stops);
 inst(new THREE.CylinderGeometry(.16,.22,5.6,8).translate(0,2.8,0),steel,sigs);inst(new THREE.BoxGeometry(.85,2.6,.85).translate(0,6.4,0),new THREE.MeshLambertMaterial({color:0xd8d8d8,map:new THREE.TextureLoader().load('art/signal.jpg')}),sigs);
 // two sets of lenses, one for each street; green, then yellow, then red
 const face=k=>[].concat(...sigs.map(q=>(q[3]===k?[Math.PI/2,-Math.PI/2]:[0,Math.PI]).map(r=>[q[0],q[1],q[2]+r])));
 sigMat=[0,1].map(k=>[[0x2cf07a,-.335],[0xffc02e,0],[0xff3328,.335]].map(c=>{const m=new THREE.MeshBasicMaterial({color:c[0]});inst(new THREE.CircleGeometry(.29,14).translate(0,6.4+c[1]*2.6,.45),m,face(k));return m}))});
EXT.step.push(()=>{if(sigMat){const t=time/9,p=(t|0)%2,late=t%1>.84;sigMat.forEach((m,k)=>{m[0].visible=p===k&&!late;m[1].visible=p===k&&late;m[2].visible=p!==k})}});
EXT.env.push(e=>{if(lampMat){lampMat.color.setHex(e.night>.5?0xffe9a8:0x9aa0a4);glow.visible=e.night>.5&&!st.slow}});

/* ---------- people on the sidewalks ---------- */
const SKIN=[0xf1c9a5,0xd9a57b,0xa6754f,0x6b4a35],CLOTH=[0x2d6fb0,0xb23a2e,0x2f8a55,0xd9a22b,0x6a4c93,0x8a8f96,0xe07a5f,0x3d405b];
const WALKERS=[[.342,1.8],[.297,1.7],[.312,1.8],[.296,1.68],[.34,1.76],[.283,1.78]].map((q,k)=>({g:cutG(q[0]*q[1]*1.08,q[1]*1.08),m:cutM('walk'+k),b:cutM('walkb'+k)}));let pedN=0;
function pedModel(){const w=WALKERS[pedN++%6],g=new THREE.Group();g.add(new THREE.Mesh(w.g,w.m));const bk=new THREE.Mesh(w.g,w.b);bk.visible=false;g.add(bk);const sh=new THREE.Mesh(new THREE.CircleGeometry(.34,12).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.3,depthWrite:false}));sh.position.y=.31;sh.renderOrder=3;g.add(sh);g.visible=false;scene.add(g);return g}
function pedModelOld(){const g=new THREE.Group();box(g,.42,.82,.26,rnd([0x2b2f3a,0x3b4252,0x5a4a3c]),0,0,0);box(g,.5,.72,.3,rnd(CLOTH),0,.82,0);const h=new THREE.Mesh(new THREE.SphereGeometry(.17,8,6),mat(rnd(SKIN)));h.position.y=1.74;g.add(h);g.visible=false;scene.add(g);return g}
const peds=[];let waiter=null;const dtArea=(x,z)=>{x=x/S+W/2;z=z/S+H/2;return x>1615&&x<1810&&z>1290&&z<1740};
const fillPeds=n=>{while(peds.length<n)peds.push({g:pedModel(),seg:null})};
EXT.step.push((dt,live)=>{if(!live||!SEGS.length)return;const want=st.slow?8:[44,34,22,8][st.lv];fillPeds(44);if(!waiter)waiter=pedModel();
 peds.forEach((p,i)=>{if(i>=want){p.g.visible=false;return}
  if(!p.seg){if(Math.random()>dt*3)return;const near=SEGS.filter(s=>s.k<2&&Math.hypot(s.mx-car.x,s.mz-car.z)<260+s.len/2);if(!near.length)return;{const dt_=near.filter(s=>s.k&&dtArea(s.mx,s.mz));p.seg=dt_.length&&Math.random()<.65?rnd(dt_):rnd(near)}p.t=Math.random();p.still=i%5===4;p.dir=Math.random()<.5?1:-1;p.sd=Math.random()<.5?1:-1;p.sp=p.still?0:1.5+Math.random();p.ph=Math.random()*6}
  const s=p.seg;p.t+=p.dir*p.sp*dt/s.len;if(p.t<0||p.t>1){p.dir=-p.dir;p.t=clamp(p.t,0,1)}
  const ux=(s.x2-s.x1)/s.len,uz=(s.z2-s.z1)/s.len,w=((s.k?15:8.5)/2+2.8)*p.sd,x=s.x1+(s.x2-s.x1)*p.t-uz*w,z=s.z1+(s.z2-s.z1)*p.t+ux*w;
  if(Math.hypot(x-car.x,z-car.z)>340||solidAt(x,z)){p.seg=null;p.g.visible=false;return}
  p.g.visible=true;const away=((camera.position.x-x)*ux+(camera.position.z-z)*uz)*p.dir<0;p.g.children[0].visible=!away;p.g.children[1].visible=away;
  p.g.position.set(x,hAt(x,z)+.26+(p.still?0:Math.abs(Math.sin(time*5+p.ph))*.05),z);p.g.rotation.y=Math.atan2(camera.position.x-x,camera.position.z-z);p.g.children[away?1:0].rotation.z=p.still?0:Math.sin(time*5+p.ph)*.025});
 if(job&&job.ride&&!job.stage){if(!job.wp)job.wp=freeSpot(job.a.x+12,job.a.z+12);waiter.visible=true;waiter.position.set(job.wp[0],hAt(job.wp[0],job.wp[1])+Math.abs(Math.sin(time*5))*.25,job.wp[1]);waiter.rotation.y=Math.atan2(camera.position.x-job.wp[0],camera.position.z-job.wp[1])}else waiter.visible=false});

/* ---------- freight train on the waterfront, ships in the bay ---------- */
const train={pts:[],len:0,s:175,dir:1,cars:[],hit:[],wait:0};
EXT.loaded.push(()=>{REAL.train.forEach(p=>{const x=wx(p[0]),z=wz(p[1]),n=train.pts.length;if(n)train.len+=Math.hypot(x-train.pts[n-1][0],z-train.pts[n-1][1]);train.pts.push([x,z,train.len])});
 const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.fillStyle='rgba(104,98,90,.9)';g.fillRect(4,0,56,64);g.fillStyle='#4a3a2c';g.fillRect(10,6,44,14);g.fillRect(10,38,44,14);g.fillStyle='#b9bdc2';g.fillRect(17,0,4,64);g.fillRect(43,0,4,64);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;
 ribbon(REAL.rail.map(r=>[wx(r[0]),wz(r[1]),wx(r[2]),wz(r[3])]),3.4,t,2.6);
 const cols=[0x7a3b2e,0x2f5d7a,0x5a5f66,0x8a6d2f,0x3f6b4a];
 const tankM=cutM('tank'),flatM=cutM('flat'),locoM=cutM('loco',0xc4c4c4),boxM=cutM('boxcar',0xc4c4c4),side=(g,m,L,H,x)=>[-1,1].forEach(k=>{const p=new THREE.Mesh(cutG(L,H),m);p.scale.x=k;p.position.set(k*x,.05,0);p.rotation.y=k*Math.PI/2;g.add(p)});for(let i=0;i<10;i++){const g=new THREE.Group();if(i===0){side(g,locoM,17,17/4.2667,1.3);box(g,2.5,3,15.6,0x2b2f34,0,.75,0);box(g,2.3,.5,3.4,0x2b2f34,0,3.75,-5.4);box(g,1,.2,.3,0xfff2b0,0,3.5,-8.45)}else if(i%3!==0){const tk=i%3===2,L=15,H=tk?4.9:5.6,m=tk?tankM:flatM;[-1,1].forEach(q=>{const p=new THREE.Mesh(cutG(L,H),m);p.position.x=q*(tk?.95:1.42);p.position.y=.05;p.rotation.y=q*Math.PI/2;g.add(p)});if(tk){const c=new THREE.Mesh(new THREE.CylinderGeometry(1.42,1.42,12.6,18).rotateX(Math.PI/2),mat(0x24272a));c.position.y=2.9;g.add(c)}else{box(g,2.8,2.3,13,0x1f5d9c,0,1.05,0);box(g,2.8,2.2,13,0xe07818,0,3.35,0)}}else{side(g,boxM,15.2,15.2/4.2845,1.42);box(g,2.8,2.75,14.2,0x94493a,0,.75,0)}
  [-5,5].forEach(z=>box(g,2.4,.8,2.6,0x151515,0,0,z));scene.add(g);train.cars.push(g)}
 EXT.blocked.push((x,z)=>{for(const h of train.hit)if(Math.abs(x-h[0])<4.6&&Math.abs(z-h[1])<4.6)return true;return false})});
function trainAt(s){const P=train.pts;s=clamp(s,0,train.len-.01);let i=1;while(P[i][2]<s)i++;const a=P[i-1],b=P[i],u=(s-a[2])/(b[2]-a[2]);return[a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,Math.atan2(-(b[0]-a[0]),-(b[1]-a[1]))]}
const ships=[],shipM=cutM('ship',0xcccccc);
EXT.loaded.push(()=>{[[[1150,560],[1800,1000],0x7a1f1f],[[1000,360],[1500,300],0x1f3f6a]].forEach(d=>{const g=new THREE.Group(),L=132,H=L/4.4304;[-1,1].forEach(k=>{const p=new THREE.Mesh(cutG(L,H),shipM);p.scale.x=k;p.position.set(k*11.2,-3.6,0);p.rotation.y=k*Math.PI/2;g.add(p)});
  box(g,22,9,122,0x6e1c1c,0,-3,0);box(g,21,9.5,86,0x4d5f70,0,6,-8);box(g,20,15,10,0xf2f2f2,0,6,52);box(g,3,5,3,0xc8372d,0,21,54);scene.add(g);
  ships.push({g,a:[wx(d[0][0]),wz(d[0][1])],b:[wx(d[1][0]),wz(d[1][1])],u:Math.random()})})});
EXT.step.push((dt,live)=>{if(!train.cars.length)return;
 if(live){const hx=trainAt(train.s+(train.dir>0?0:-9*17.5)),ahead=trainAt(train.s+train.dir*14+(train.dir>0?0:-9*17.5));
  if(Math.hypot(ahead[0]-car.x,ahead[1]-car.z)<12){}else if(train.wait>0)train.wait-=dt;else{train.s+=train.dir*13*dt;if(train.s>train.len-2||train.s<9*17.5+2){train.dir=-train.dir;train.wait=6}}
  if(Math.hypot(hx[0]-car.x,hx[1]-car.z)<90&&Math.random()<dt*.6)beep(330,.5)}
 train.hit.length=0;train.cars.forEach((g,i)=>{const p=trainAt(train.s-i*17.5);const f=trainAt(train.s-i*17.5+5),b=trainAt(train.s-i*17.5-5);g.rotation.order='YXZ';g.position.set(p[0],hAt(p[0],p[1])+.35,p[1]);g.rotation.y=p[2];g.rotation.x=Math.atan2(hAt(f[0],f[1])-hAt(b[0],b[1]),10);[-4.8,0,4.8].forEach(o=>train.hit.push([p[0]-Math.sin(p[2])*o,p[1]-Math.cos(p[2])*o]))});
 ships.forEach(s=>{s.u+=dt*.0022;const k=s.u%2,e=k<1?k:2-k;s.g.position.set(s.a[0]+(s.b[0]-s.a[0])*e,0,s.a[1]+(s.b[1]-s.a[1])*e);s.g.rotation.y=Math.atan2(-(s.b[0]-s.a[0]),-(s.b[1]-s.a[1]))+(k<1?0:Math.PI)})});

/* ---------- port cranes, church steeples, a tug and sailboats ---------- */
const boats=[];
EXT.loaded.push(()=>{const pg=LMid('port').g,cm=cutM('crane',0xc4c4c4,.22);for(let i=0;i<3;i++){const z=i*46-46;[-8,8].forEach(o=>{const p=new THREE.Mesh(cutG(120,56.6),cm);p.scale.x=-1;p.position.set(-16.6,0,z+o);pg.add(p)});[[-16,0],[16,0],[-16,31],[16,31],[-30,33],[-60,33]].forEach(q=>box(pg,1.6,1.6,16,0xd4572a,q[0],q[1]||10,z))}
 if(window.STEEPLE&&STEEPLE.length)STEEPLE.forEach(q=>{const g=new THREE.Group();box(g,3.4,5,3.4,0xe9e9e4,0,-.5,0);const c=new THREE.Mesh(new THREE.ConeGeometry(2.7,7,4).rotateY(Math.PI/4),mat(0x3d4650));c.position.y=8;g.add(c);g.position.set(q[0],q[2],q[1]);scene.add(g);addChunk(g,Math.floor(q[0]/900)+','+Math.floor(q[1]/900),2200)});
 const spot=(px,py,r)=>{for(let k=0;k<400;k++){const a=k*2.4,d=k*3,x=wx(px)+Math.cos(a)*d,z=wz(py)+Math.sin(a)*d;let ok=isWater(x,z);for(let q=0;q<16&&ok;q++)for(const f of[.5,1,1.25])if(!isWater(x+Math.cos(q*.393)*r*f,z+Math.sin(q*.393)*r*f))ok=false;if(ok)return[x,z]}return null};
 // two salmon boats work the bay and the Narrows
 const fm=cutM('fboat',0xcccccc,.35);[[1240,760,110],[455,1560,70]].forEach((q,i)=>{const s=spot(...q);if(!s)return;const L=22,H=L/2.0642,g=new THREE.Group();[-1,1].forEach(k=>{const p=new THREE.Mesh(cutG(L,H),fm);p.scale.x=k;p.position.set(k*2.5,-.9,0);p.rotation.y=k*Math.PI/2;g.add(p)});box(g,4.8,2.1,17,0xe8eaec,0,-.2,.6);box(g,3.4,2,4,0xf2f2f2,0,2,-2);scene.add(g);boats.push({g,x:s[0],z:s[1],r:q[2],a:i*2+1,v:5,roll:.03})});
 // drive-through coffee stands on the street by real coffee places
 const cw=new THREE.TextureLoader().load('art/tx/coffee_w.jpg'),cr=new THREE.TextureLoader().load('art/tx/coffee_r.jpg'),wm=new THREE.MeshLambertMaterial({map:cw}),rm=new THREE.MeshLambertMaterial({map:cr});window.__cof=[];
 REAL.places.forEach(p=>{if(__cof.length>=16||p[3]!=='cafe'||/bikini/i.test(p[2])||!/espresso|java|gravity|cutter|drive|coffee co/i.test(p[2]))return;const x=wx(p[0]),z=wz(p[1]),q=nearSeg(x,z,90);if(!q||q.k===2||q.len<16)return;const ux=(q.x2-q.x1)/q.len,uz=(q.z2-q.z1)/q.len,sd0=-(x-q.mx)*uz+(z-q.mz)*ux>=0?1:-1;
  for(const sd of[sd0,-sd0])for(const t of[.5,.3,.7,.15,.85]){const w=(HW(q)+6.4)*sd,X=q.x1+(q.x2-q.x1)*t-uz*w,Z=q.z1+(q.z2-q.z1)*t+ux*w;let ok=roadGap(X,Z)>5;for(let a=0;a<6.3&&ok;a+=.7)if(solidAt(X+Math.cos(a)*4.6,Z+Math.sin(a)*4.6))ok=false;if(!ok)continue;
   const g=new THREE.Group(),b=new THREE.Mesh(new THREE.BoxGeometry(5.2,3.9,4.4),[wm,wm,rm,rm,wm,wm]);b.position.y=1.75;g.add(b);const a=Math.atan2(-uz,ux);g.rotation.y=a;g.position.set(X,hAt(X,Z),Z);const l=label(String(p[2]).slice(0,22).toUpperCase(),'#0f6d6d');l.position.set(0,6.4,0);l.scale.set(12,2.26,1);g.add(l);scene.add(g);addChunk(g,Math.floor(X/900)+','+Math.floor(Z/900),700);
   const o={x:X,z:Z,w:5.2,d:4.4,a:-a,h:4};o.c=Math.cos(o.a);o.s=Math.sin(o.a);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const k=(Math.floor(X/CELL)+i)+','+(Math.floor(Z/CELL)+j);(bGrid.get(k)||bGrid.set(k,[]).get(k)).push(o)}__cof.push([X,Z,a,p[2]]);return}});
 const sm=cutM('sail',0xd0d0d0,.3),tm=cutM('tug',0xd0d0d0);
 [[1180,820,70],[1060,690,60],[1330,960,60],[470,1420,60],[760,520,60],[1560,1080,70]].forEach((q,i)=>{const s=spot(...q);if(!s)return;const g=new THREE.Group(),p=new THREE.Mesh(cutG(11,19.4),sm);p.position.y=-1.8;p.rotation.y=Math.PI/2;g.add(p);box(g,2.6,1.3,8,0x16263f,0,-.4,.3);scene.add(g);boats.push({g,x:s[0],z:s[1],r:q[2],a:i*1.7,v:3.2,roll:.05})});
 [[1650,1010,170],[1450,900,150]].forEach((q,i)=>{const s=spot(...q);if(!s)return;const g=new THREE.Group();[-1,1].forEach(k=>{const p=new THREE.Mesh(cutG(32,14.9),tm);p.scale.x=k;p.position.set(k*3.6,-1.5,0);p.rotation.y=k*Math.PI/2;g.add(p)});box(g,7,3.6,25,0x1b1c1e,0,-.6,0);box(g,6,2,12,0x9c2f22,0,3,-1);box(g,5,3.4,5,0xd8b98c,0,5,-4);scene.add(g);boats.push({g,x:s[0],z:s[1],r:q[2],a:i*3,v:7,roll:.015})})});
EXT.step.push(dt=>boats.forEach((b,i)=>{b.a+=b.v*dt/b.r;const x=b.x+Math.cos(b.a)*b.r,z=b.z+Math.sin(b.a)*b.r;b.g.position.set(x,hAt(x,z)+Math.sin(time*.9+i)*.15,z);b.g.rotation.order='YXZ';b.g.rotation.y=Math.atan2(Math.sin(b.a),-Math.cos(b.a));b.g.rotation.z=Math.sin(time*.8+i*2)*b.roll}));

/* ---------- police ---------- */
let chase=null,copCool=12,sir=null;
/* the chase itself lives in stunt.js */

/* ---------- damage, gas stations and repair shops ---------- */
const pumpG=(()=>{const g=cutG(1.36,2.2);g.setIndex(Array.from(g.index.array).slice(0,6));return g})(),pumpM=cutM('pump',0xc8c8c8);
const SHOPS=[];let shopCool=0,gasWarn=false;
EXT.loaded.push(()=>{REAL.fuel.map(f=>[f[0],f[1],0,f[2]]).concat([[1300,1442,1],[1790,1700,1],[815,1000,1],[1480,1810,1]]).forEach(d=>{// the whole lot has to sit clear of pavement and buildings, close to where the real one is
  const X0=wx(d[0]),Z0=wz(d[1]),fx=d[2]?[-9,0,9]:[-9.5,0,9.5],fz=d[2]?[-19,-12,-5,0]:[-7,0,7],fits=(x,z,g)=>fx.every(i=>fz.every(j=>roadGap(x+i,z+j)>g&&!solidAt(x+i,z+j)));let p=null;
  for(let r=0;r<260&&!p;r+=5)for(let a=0;a<6.28;a+=r?Math.min(.5,6/r):7){const x=X0+Math.cos(a)*r,z=Z0+Math.sin(a)*r;if(fits(x,z,1)){p=[x,z];break}}p=p||freeSpot(X0,Z0);d.moved=Math.hypot(p[0]-X0,p[1]-Z0);d.ok=fits(p[0],p[1],.3);(window.__shp=window.__shp||[]).push([d[3]||'repair',d.moved|0,d.ok]);const g=new THREE.Group();g.position.set(p[0],hAt(p[0],p[1]),p[1]);
  if(d[2]){box(g,16,7,12,0x9aa3ab,0,0,-12)}else{[[-7,-4],[7,-4],[-7,4],[7,4]].forEach(q=>cyl(g,.3,.3,6,0xdddddd,q[0],0,q[1],6));box(g,17,1,11,0xf2f2f2,0,6,0);box(g,17.2,.5,11.2,0xc4161c,0,6.2,0);[-3,3].forEach(x=>{box(g,.95,1.95,.5,0xe4e6e8,x,.2,0);[-.27,.27].forEach(o=>{const m=new THREE.Mesh(pumpG,pumpM);m.position.set(x,.2,o);m.rotation.y=o<0?Math.PI:0;g.add(m)})});box(g,9,.2,1.8,0xb9bbb8,0,0,0)}
  skin(g,d[2]?'repair':'gas');const l=label(d[2]?'REPAIR SHOP':String(d[3]).slice(0,22).toUpperCase(),d[2]?'#1d4f91':'#b3261e');l.position.set(0,16,0);l.scale.set(34,6.4,1);g.add(l);scene.add(g);SHOPS.push({x:p[0],z:p[1],fix:d[2]});if(d[2]){for(let i=-8;i<=8;i+=1.6)for(let j=-18;j<=-6;j+=1.5)if(Math.abs(i)>6||j<-16.5||j>-7.5)postPut(postG,p[0]+i,p[1]+j,.8,'shop')}else{[[-7,-4],[7,-4],[-7,4],[7,4]].forEach(q=>postPut(postG,p[0]+q[0],p[1]+q[1],.3,'canopy'));[-3.3,-2.7,2.7,3.3].forEach(q=>postPut(postG,p[0]+q,p[1],.35,'pump'))}
  // clear any house standing on the lot
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const l=bGrid.get((Math.floor(p[0]/CELL)+i)+','+(Math.floor(p[1]/CELL)+j));if(l)l.forEach(o=>{const r=Math.max(o.w,o.d)/2;if(o.hs&&(Math.hypot(o.x-p[0],o.z-p[1])<r+13||d[2]&&Math.hypot(o.x-p[0],o.z-p[1]+12)<r+11)){o.hs=0;o.w=o.d=-99}})}hCx=1e9;chunks.push({m:g,x:p[0],z:p[1],far:900})})});
EXT.crash.push(v=>{const add=clamp((v-14)*(ARC.on()?.26:.5),0,ARC.on()?9:16);if(add>0){const was=st.dmg;st.dmg=Math.min(100,st.dmg+add);if(was<=45&&st.dmg>45)toast('The car is taking a beating. Find a repair shop.');if(was<=75&&st.dmg>75)toast('Heavy damage. Top speed is down.')}});
EXT.step.push((dt,live)=>{if(live){if(!act&&!auto&&!st.easy)st.fuel=Math.max(0,st.fuel-Math.abs(car.v)*dt*.0026);shopCool-=dt;
  if(st.fuel<=0&&!act&&!auto){vmul=.14;if(!gasWarn){gasWarn=true;toast('Out of gas. Open ☰ Settings for a tow.')}}else{gasWarn=false;vmul=st.dmg>75?.6:st.dmg>45?.82:1}
  if(Math.abs(car.v)<4&&shopCool<=0)for(const s of SHOPS){if(Math.hypot(s.x-car.x,s.z-car.z)>30)continue;
   if(!s.fix&&st.fuel<96){const cost=Math.round((100-st.fuel)*.35),pay=Math.min(cost,st.cash);st.cash-=pay;st.fuel=100;toast('Filled up: $'+pay+(pay<cost?'. The rest is on the house.':''));beep(700,.2);shopCool=4;save()}
   else if(s.fix&&st.dmg>1){const cost=Math.round(st.dmg*1.1);if(st.cash>=cost){st.cash-=cost;st.dmg=0;toast('Good as new: $'+cost)}else if(st.cash>0){st.dmg=Math.max(0,st.dmg-st.cash/1.1);toast('Patched up what $'+st.cash+' covers.');st.cash=0}else toast('No cash for repairs yet.');beep(700,.2);shopCool=4;save()}}}
 $('fuelB').firstChild.style.width=st.fuel+'%';$('dmgB').firstChild.style.width=st.dmg+'%'});

/* ---------- story ---------- */
const STORY=[
 {t:'First Day',who:'Dan',a:'port',b:'airport',item:'a stack of airway bills',x:"“First day on the driving desk, Zach. These airway bills have to be at the Narrows Airport before the cargo flight leaves. Don't dent the car.”"},
 {t:'Rush Order',who:'Skyler',a:'airport',b:'ruston',item:'a rush part',x:"“Customer at Point Ruston says the line is down until this part shows up. No pressure. Okay, some pressure.”"},
 {t:'First Pitch',who:'Brian',a:'ruston',b:'cheney',ride:1,x:"“My car's dead and the Rainiers start in a few minutes. You drive, I'll talk. I'm good at the talking part.”"},
 {t:'Handle With Care',who:'Jamar',a:'cheney',b:'glass',item:'a crate marked FRAGILE',x:"“This crate goes to the Museum of Glass. If you hear a tinkling sound, just keep driving and never tell me.”"},
 {t:'Tee Time',who:'Mark',a:'glass',b:'titlow',ride:1,x:"“I told everyone I'd be at Titlow by now. Take the scenic way, but take it fast.”"},
 {t:'The Contract',who:'Bill',a:'titlow',b:'union',item:'signed contract papers',x:"“Biggest client of the year is waiting at Union Station. Papers, pen, deadline. Go.”"},
 {t:'Keys to the Truck',who:'Andrew',a:'union',b:'dome',item:'the boss’s paperwork',x:"“One last run to the Dome. Get it there on time and the boss says the company truck is yours.”"}];
// story cards are a small banner in the message stack; the game keeps running and the chapter starts by itself
let stAuto=0,stFn=null,stLbl='';
function storyPanel(img,title,text,go,fn){$('stI').src=img;$('stT').textContent=title;$('stP').textContent=text;stLbl=go;stFn=fn;stAuto=12;$('stGo').textContent=go;$('storyO').style.display='grid'}
$('stGo').onclick=()=>{if(!stFn)return;const f=stFn;stFn=null;stAuto=0;$('storyO').style.display='none';f()};
EXT.step.push((dt,live)=>{if(!stFn||!live)return;stAuto-=dt;$('stGo').textContent=stLbl+' · '+Math.max(0,Math.ceil(stAuto));if(stAuto<=0)$('stGo').onclick()});
function storyNext(){if(mode!=='story'||!playing)return;
 if(st.story>=STORY.length){storyPanel('art/poster.jpg','The End… for now','Zach finished his first week. The company truck is in your garage and the whole city is open.','Keep cruising',()=>{mode='free'});return}
 const c=STORY[st.story],A=LMid(c.a),B=LMid(c.b),d=Math.hypot(A.x-B.x,A.z-B.z);
 storyPanel(B.img,'Chapter '+(st.story+1)+': '+c.t,c.who+': '+c.x,"Let's go",()=>{job={a:A,b:B,d,ride:!!c.ride,who:c.who,item:c.item||'',pay:60+st.story*15,time:Math.round(d/24+40),stage:0,story:true};job.left=job.time;race=null;guide=null;placeTgt()})}
$('mStory').onclick=()=>{start('story');storyNext()};
$('stQuit').onclick=()=>{stFn=null;$('storyO').style.display='none';$('toTitle').onclick()};
EXT.jobDone.push(j=>{if(!j.story)return;st.story++;if(st.story>=STORY.length){st.cash+=300;if(!st.own.c.includes(1))st.own.c.push(1);toast('Story complete! +$300 and the company truck.')}setTimeout(storyNext,2800)});
EXT.jobFail.push(j=>{if(j.story)setTimeout(storyNext,2200)});

/* ---------- daily challenge ---------- */
const dayStr=o=>{const d=new Date(Date.now()-(o||0)*864e5);return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()};
EXT.offers.push(of=>{if(st.daily.day===dayStr())return;const t=dayStr().split('-').map(Number),h1=hash(t[0]*400+t[1]*31+t[2],17),h2=hash(t[2]*7+t[1],t[0]);
 const a=LM[h1*LM.length|0];let b=LM[h2*LM.length|0];if(b===a||Math.hypot(a.x-b.x,a.z-b.z)<900)b=LM.slice().sort((p,q)=>Math.hypot(q.x-a.x,q.z-a.z)-Math.hypot(p.x-a.x,p.z-a.z))[0];
 const d=Math.hypot(a.x-b.x,a.z-b.z),s=st.daily.day===dayStr(1)?st.daily.streak:0;of.unshift({a,b,d,ride:false,item:ITEMS[b.id],pay:120+10*Math.min(s,10),time:Math.round(d/31+20),tag:'⭐ Daily: ',daily:true})});
EXT.jobDone.push(j=>{if(!j.daily)return;st.daily.streak=st.daily.day===dayStr(1)?st.daily.streak+1:1;st.daily.day=dayStr();setTimeout(()=>toast('Daily challenge done. Streak: '+st.daily.streak+(st.daily.streak===1?' day':' days')),3300)});

/* ---------- race extras: medals, ghost of your best run, pass-and-play ---------- */
let ghostCar=null,pp=null,recT=0;
const courseLen=r=>r.pts.reduce((s,p,i)=>i?s+Math.hypot(p[0]-r.pts[i-1][0],p[1]-r.pts[i-1][1]):0,0);
EXT.step.push((dt,live)=>{if(!ghostCar&&SEGS.length){ghostCar=vehModel('car');ghostCar.traverse(o=>{if(o.material){const f=m=>{m=m.clone();m.transparent=true;m.opacity=.32;m.depthWrite=false;return m};o.material=Array.isArray(o.material)?o.material.map(f):f(o.material)}});ghostCar.visible=false}
 if(!race||race.go>0||!live){if(ghostCar&&!race)ghostCar.visible=false;return}
 if(!race.rec){race.rec=[];recT=0}if((recT-=dt)<=0){recT=.3;if(race.rec.length<900)race.rec.push([car.x|0,car.z|0,car.h*100|0])}
 const G=st.ghost[race.r.id];if(G&&ghostCar){const f=race.t/.3,i=f|0;if(i<G.length-1){const a=G[i],b=G[i+1],u=f-i,x=a[0]+(b[0]-a[0])*u,z=a[1]+(b[1]-a[1])*u;ghostCar.visible=true;ghostCar.position.set(x,hAt(x,z),z);ghostCar.rotation.y=-a[2]/100}else ghostCar.visible=false}});
EXT.raceDone.push((rr,win)=>{const id=rr.r.id,L=PAR[id],m=rr.t<L*.97?3:rr.t<L*1.15?2:rr.t<L*1.45?1:0,name=['','Bronze','Silver','Gold'][m];
 if(win&&rr.rec)st.ghost[id]=rr.rec;if(m>(st.medal[id]||0))st.medal[id]=m;if(ghostCar)ghostCar.visible=false;
 let msg=rr.r.n+': '+rr.t.toFixed(1)+' s'+(name?' · '+name+' medal':'')+(win?' · new best':'');
 if(pp&&pp.id===id){if(pp.t1==null){pp.t1=rr.t;msg='Player 1: '+rr.t.toFixed(1)+' s. Hand the phone to Player 2.';setTimeout(()=>{if(pp)startRace(rr.r)},3500)}else{msg='Player 1 '+pp.t1.toFixed(1)+' s, Player 2 '+rr.t.toFixed(1)+' s. '+(rr.t<pp.t1?'Player 2 wins!':rr.t>pp.t1?'Player 1 wins!':'Dead heat!');pp=null}}
 if(window.raceCard)raceCard(rr,win,m,msg);else setTimeout(()=>toast(msg),50)});
EXT.menu.push(()=>{const R=$('races');[...R.children].forEach((d,i)=>{const r=RACES[i],m=st.medal[r.id]||0;const sm=d.querySelector('small');if(sm)sm.textContent+=' · '+(m?['','🥉','🥈','🥇'][m]:'no medal yet')+(st.ghost[r.id]?' · ghost on':'');
   const b=document.createElement('button');b.className='x';b.textContent='2P';b.onclick=()=>{pp={id:r.id,t1:null};toast('Pass-and-play: Player 1 goes first.');startRace(r)};d.appendChild(b)});
 // tow truck, shops on the map
 $('settings').appendChild(row('<b>Call a tow</b><br><small>To the nearest gas station, $30 if you have it</small>','Tow',()=>{const g=SHOPS.filter(s=>!s.fix).sort((a,b)=>Math.hypot(a.x-car.x,a.z-car.z)-Math.hypot(b.x-car.x,b.z-car.z))[0];if(!g)return;st.cash-=Math.min(30,st.cash);putCar(g.x,g.z);st.fuel=Math.max(st.fuel,30);$('mapO').style.display='none';toast('Towed to the gas station.');save()}));
 const c=$('bigmap').getContext('2d'),k=$('bigmap').width/W;SHOPS.forEach(s=>{c.fillStyle=s.fix?'#4aa3ff':'#e5484d';c.strokeStyle='#fff';c.lineWidth=2;const x=(s.x/S+W/2)*k,y=(s.z/S+H/2)*k;c.fillRect(x-6,y-6,12,12);c.strokeRect(x-6,y-6,12,12)})});

/* ---------- photo mode ---------- */
let ph=null;
$('bPhoto').onclick=()=>{if(!playing||ph)return;ph={a:car.h+2.5};paused=true;document.body.classList.add('photo');carG.visible=true;
 camOverride=()=>{ph.a+=inp.look;inp.look=0;const d=+$('phD').value,y=+$('phY').value,cy=hAt(car.x,car.z),x=car.x+Math.sin(ph.a)*d,z=car.z-Math.cos(ph.a)*d;camera.position.set(x,Math.max(hAt(x,z)+1,cy+y),z);camera.lookAt(car.x,cy+1,car.z)}};
$('phDone').onclick=()=>{ph=null;paused=false;camOverride=null;document.body.classList.remove('photo');carG.visible=st.view===3};
$('phSnap').onclick=()=>{renderer.render(scene,camera);const src=$('c'),c=document.createElement('canvas');c.width=src.width;c.height=src.height;const g=c.getContext('2d');g.drawImage(src,0,0);
 const near=LM.slice().sort((a,b)=>Math.hypot(a.x-car.x,a.z-car.z)-Math.hypot(b.x-car.x,b.z-car.z))[0],u=Math.min(c.height/360,c.width/420);g.fillStyle='rgba(8,12,16,.55)';g.fillRect(0,c.height-46*u,c.width,46*u);
 g.fillStyle='#f4f1e8';g.font='bold '+(20*u)+'px Helvetica,Arial,sans-serif';g.fillText('Greetings from Tacoma',14*u,c.height-24*u);g.font=(12*u)+'px Helvetica,Arial,sans-serif';g.fillText('Near '+near.n+' · Tacoma Cruise',14*u,c.height-8*u);
 $('shotI').src=c.toDataURL('image/jpeg',.92);$('shotO').style.display='grid'};
$('shotX').onclick=()=>$('shotO').style.display='none';

// a street sign pops up for a moment each time the car turns onto a new street
let stT=0,stName='',stSeen='',stShow=0;
EXT.step.push((dt,live)=>{const e=$('street');if(stShow>0){stShow-=dt;e.style.opacity=clamp(Math.min((2.6-stShow)*6,stShow*3),0,1);if(stShow<=0)e.style.display='none'}
 if(!live||(stT-=dt)>0)return;stT=.25;const s=nearSeg(car.x,car.z,HW({k:1})+3),n=s&&s.nm&&roadGap(car.x,car.z)<1?s.nm:'';
 if(n&&n===stSeen&&n!==stName&&Math.abs(car.v)>2){stName=n;e.textContent=shortName(n);e.style.opacity=0;e.style.display='block';stShow=2.6}stSeen=n});
EXT.loaded.push(()=>{$('mStory').disabled=false;if(!st.pos){const p=nearestRoad(car.x,car.z);car.x=p[0];car.z=p[1];car.h=p[2]}setTimeout(()=>{if(st.daily.streak&&(st.daily.day===dayStr()||st.daily.day===dayStr(1)))$('load').textContent+=' Daily streak: '+st.daily.streak+'.'},0)});
window.__x={train,boats,get deer(){return deer},SHOPS,peds,ships,STORY,storyNext,get chase(){return chase},get pp(){return pp}};

/* ---------- landmark wall and roof textures from the Muse sheets ---------- */
const TXIDS=['pagoda','ferry','murray','glass','cityhall','ruston','waterfront','stadium','titlow','wright','cheney','airport','port','dome','union'];
const glowSkins=[];
const skinM={};
function skin(group,id){if(skinM[id]){skinApply(group,id,skinM[id][0],skinM[id][1]);return}const tl=new THREE.TextureLoader(),wt=tl.load('art/tx/'+id+'_w.jpg'),rt=tl.load('art/tx/'+id+'_r.jpg'),wm=new THREE.MeshLambertMaterial({map:wt,emissive:0xffffff,emissiveMap:wt,emissiveIntensity:0}),rm=new THREE.MeshLambertMaterial({map:rt});
 glowSkins.push(wm);
 if(id==='wright'){wm.transparent=rm.transparent=true;wm.opacity=rm.opacity=.9}
 skinM[id]=[wm,rm];skinApply(group,id,wm,rm)}
function skinApply(group,id,wm,rm){
 group.traverse(o=>{if(!o.isMesh||o.isSprite)return;const p=o.geometry.parameters||{},ty=o.geometry.type;
  if(Array.isArray(o.material)){o.material=[wm,wm,rm,rm,wm,wm];return}
  if(o.material.type==='MeshBasicMaterial')return;
  if(ty==='SphereGeometry'||(ty==='CylinderGeometry'&&p.radiusTop===0)){o.material=rm;return}
  if(ty==='CylinderGeometry'){if(Math.max(p.radiusTop,p.radiusBottom)>=3)o.material=(p.height<3&&id!=='dome')?rm:wm;return}
  if(ty==='BoxGeometry'){const dims=[p.width,p.height,p.depth].sort((a,b)=>a-b);if(dims[1]<2.5)return;if(id==='port'&&p.width!==24)return;
   o.material=(p.height<=2.5&&id!=='murray')?rm:wm}})}
EXT.loaded.push(()=>{TXIDS.forEach(id=>{if(id==='ferry')skin(ferry,id);else skin(LMid(id).g,id)});(BR.parts||[]).forEach(g=>skin(g,'narrows'))});

/* ---------- vehicles built from the Muse four-view photos ---------- */
const VP={ready:false,info:{},img:{}},texCache={};
function tintTex(key,img,paint,mode){const ck=key+paint+mode;if(texCache[ck])return texCache[ck];const c=document.createElement('canvas');c.width=img.width;c.height=img.height;const g=c.getContext('2d');g.drawImage(img,0,0);
 if(paint!=null&&mode){const d=g.getImageData(0,0,c.width,c.height),a=d.data,pr=paint>>16&255,pg=paint>>8&255,pb=paint&255,mx=Math.max(pr,pg,pb,40);
  for(let i=0;i<a.length;i+=4){const r=a[i],gg=a[i+1],b=a[i+2],hi=Math.max(r,gg,b),lo=Math.min(r,gg,b);let l=-1;
   if(mode==='green'){if(gg>r+5&&gg>=b&&gg<200)l=(r+gg+b)/3/42*150/mx}else if(mode==='red'){if(r>70&&r>gg*1.7&&r>b*1.7)l=(r*.62+gg*.6+b*.6)/150*150/mx}else if(mode==='satin'){/* even, matte-looking paint for the SUV */if(b>r+11&&b>=gg)l=.4+Math.min((r+gg+b)/3,120)/120*.95}else if(mode==='blue'){if(b>r+5&&b>=gg)l=(r+gg+b)/3/46*150/mx}else if(hi-lo<26&&lo>(mode==='white'?165:95))l=(r+gg+b)/3/(mode==='white'?238:175);
   if(l>=0){a[i]=Math.min(255,pr*l);a[i+1]=Math.min(255,pg*l);a[i+2]=Math.min(255,pb*l)}}g.putImageData(d,0,0)}
 // seen from above a car has round corners; the body is square there, so the paint is carried out to the edge instead of leaving black gaps
 if(key.endsWith('t')){const d=g.getImageData(0,0,c.width,c.height),a=d.data,w=c.width,h=c.height,ok=(x,y)=>a[(y*w+x)*4+3]>235;let lastA=-1,lastB=-1;const cp=(x,y,X,Y)=>{const i=(y*w+x)*4,j=(Y*w+X)*4;a[i]=a[j];a[i+1]=a[j+1];a[i+2]=a[j+2];a[i+3]=255};const top=new Int32Array(w).fill(-1),bot=new Int32Array(w).fill(-1);
  for(let x=0;x<w;x++){let t0=0;while(t0<h&&!ok(x,t0))t0++;if(t0>=h)continue;let b0=h-1;while(b0>t0&&!ok(x,b0))b0--;top[x]=Math.min(h-1,t0+3);bot[x]=Math.max(0,b0-3)}
  const nz=x=>{for(let q=0;q<w;q++){if(x-q>=0&&top[x-q]>=0)return x-q;if(x+q<w&&top[x+q]>=0)return x+q}return -1};
  // near the bumpers use the last full-width column, so the corner takes the colour of the fender beside it
  const f0=w*.07|0,f1=w*.93|0;for(let x=0;x<w;x++){const X=nz(x);if(X<0)continue;for(let y=0;y<h;y++){if(ok(x,y)&&y>=top[X]&&y<=bot[X])continue;const S=x<f0?nz(f0):x>f1?nz(f1):X;cp(x,y,S,Math.max(top[S],Math.min(bot[S],y)))}}g.putImageData(d,0,0)}
 const t=new THREE.CanvasTexture(c);t.anisotropy=4;/* the side picture is read again for tinted glass and wheel wells; the other views are only needed until the chip has them */if(!key.endsWith('s'))t.onUpdate=()=>{t.onUpdate=null;setTimeout(()=>{c.width=c.height=1},0)};return texCache[ck]=t}
let shM=null;function shMat(){if(shM)return shM;const c=document.createElement('canvas');c.width=64;c.height=128;const g=c.getContext('2d');g.filter='blur(6px)';g.fillStyle='#000';g.beginPath();g.roundRect?g.roundRect(11,13,42,102,9):g.rect(11,13,42,102);g.fill();return shM=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,opacity:.62,depthWrite:false})}
// the wheels in the side picture become the real wheels; the picture keeps dark empty wheel wells
function wellTex(key,img,paint,mode,I,rf){const ck='well'+key+paint+mode;if(texCache[ck])return texCache[ck];const s=tintTex(key+'s',img,paint,mode).image,c=document.createElement('canvas');c.width=s.width;c.height=s.height;const g=c.getContext('2d');g.drawImage(s,0,0);I.wheels.forEach(f=>{g.fillStyle='#0b0c0d';g.beginPath();g.arc(f*c.width,c.height-rf*c.width,rf*c.width*1.07,0,7);g.fill()});const t=new THREE.CanvasTexture(c);t.anisotropy=4;return texCache[ck]=t}
function rimTex(key,img,I,rf){const ck='rim'+key;if(texCache[ck])return texCache[ck];const c=document.createElement('canvas');c.width=c.height=192;const r=rf*img.width,x=I.wheels[1]*img.width,g=c.getContext('2d');g.fillStyle='#111';g.fillRect(0,0,192,192);g.drawImage(img,x-r,img.height-2*r,2*r,2*r,0,0,192,192);const t=new THREE.CanvasTexture(c);t.anisotropy=4;return texCache[ck]=t}
function photoCar(key,L,paint,mode,o){o=o||{};const I0=VP.info[key],turn=o.wheel!=null,rf=(o.wr||.345)/L,I=turn?Object.assign({},I0,{poly:I0.poly.map(p=>[p[0],Math.max(p[1],(o.sill||.044))])}):I0,im=VP.img[key],Hh=I.hOverL*L,Wt=I.wOverL*L,Wd=Wt*(o.body||.9),g=new THREE.Group();g.rotation.order='YXZ';
 const sh=new THREE.Shape();I.poly.forEach((p,i)=>{const x=(p[0]-.5)*L,y=p[1]*L;i?sh.lineTo(x,y):sh.moveTo(x,y)});
 const geo=new THREE.ExtrudeGeometry(sh,{depth:Wd,bevelEnabled:false});geo.translate(0,0,-Wd/2);
 const pos=geo.attributes.position,uv=geo.attributes.uv,side=geo.groups[1];
 for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);if(i>=side.start&&i<side.start+side.count)uv.setXY(i,x/L+.5,z/Wt+.5);else uv.setXY(i,x/L+.5,y/Hh)}
 geo.rotateY(Math.PI/2);
 g.add(new THREE.Mesh(geo,[new THREE.MeshPhongMaterial({map:turn?wellTex(key,im.side,paint,mode,I,rf):tintTex(key+'s',im.side,paint,mode),shininess:70,specular:0x555555,alphaTest:.4}),new THREE.MeshPhongMaterial({map:tintTex(key+'t',im.top,paint,mode),shininess:26,specular:0x1c1c1c})]));
 // front and rear pictures wrap onto the body's own outline, so nothing hangs off the ends
 const PL=I.poly.map(p=>[(p[0]-.5)*L,p[1]*L]),edge=(y,s)=>{let m=-1e9;for(let i=0;i<PL.length;i++){const p=PL[i],q=PL[(i+1)%PL.length];if((p[1]<=y)!==(q[1]<=y)){const x=(p[0]+(q[0]-p[0])*(y-p[1])/(q[1]-p[1]))*s;if(x>m)m=x}}return m};
 const fascia=(k,img,z,rot,crop)=>{const s=k==='f'?1:-1,N=16,h=Hh*crop,full=o.flat;let y0=0;if(!full)while(y0<h*.45&&edge(y0+.02,s)<L*.462)y0+=.02;
  const pg=new THREE.PlaneGeometry(full?Wt*1.02:Wd+.03,h-y0,8,N),u=pg.attributes.uv,p=pg.attributes.position,hw=(Wd+.03)/2;let last=L/2;
  for(let i=p.count-1;i>=0;i--){const y=p.getY(i)+(h+y0)/2;if(i%9===8){const q=edge(clamp(y,.03,Hh-.01),s);last=full||q<L*.2?L/2:Math.max(q,last-.35)}p.setY(i,y);p.setZ(i,last+.025);u.setY(i,y/Hh)}
  const m=new THREE.Mesh(pg,new THREE.MeshPhongMaterial({map:tintTex(key+k,img,paint,mode),alphaTest:.5,shininess:30,specular:0x222222}));m.rotation.y=rot;g.add(m)};
 fascia('f',im.front,-L/2-.03,Math.PI,o.fc||.56);fascia('r',im.rear,L/2+.03,0,o.rc||.7);
 const br=new THREE.MeshBasicMaterial({color:0x7a0d0d,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false});[-.62,.62].forEach(x=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(.55,.14),br);if(o.brY)m.scale.set(.3,3.4,1);m.position.set(o.brY?Math.sign(x)*Wd*.47:Math.sign(x)*(Wd/2-.3),Hh*(o.brY||.62),L/2+.05);g.add(m)});
 const wr=o.wr||.345,wheels=[],pivots=[];
 if(o.wheel!=null)[[-1,I.wheels[1]],[1,I.wheels[1]],[-1,I.wheels[0]],[1,I.wheels[0]]].forEach((p,i)=>{const pv=new THREE.Group();pv.position.set(p[0]*(Wd/2-.08),wr,-(p[1]-.5)*L);
  const w=new THREE.Group(),ty=new THREE.Mesh(new THREE.CylinderGeometry(wr,wr,.25,20),new THREE.MeshLambertMaterial({color:0x141414,transparent:true}));ty.rotation.z=Math.PI/2;ty.renderOrder=4;w.add(ty);const stock=o.wheel===WHEELS[0][1],rm=new THREE.MeshPhongMaterial({transparent:true,map:rimTex(key,im.side,I,rf),shininess:60,specular:0x444444,color:stock?0xffffff:o.wheel===WHEELS[1][1]?0x5a5d62:0xf0b848}),rim=new THREE.Mesh(new THREE.CircleGeometry(wr*1.004,28),rm);rim.rotation.y=p[0]*Math.PI/2;rim.position.x=p[0]*.127;rim.renderOrder=4;w.add(rim);pv.add(w);g.add(pv);wheels.push(w);if(i<2)pivots.push(pv)});
 if(o.lift)g.traverse(m=>{if(m.isMesh)(Array.isArray(m.material)?m.material:[m.material]).forEach(q=>{if(q.isMeshPhongMaterial){q.emissive.setHex(0x3c3f42);q.emissiveMap=q.map}})});const sdw=new THREE.Mesh(new THREE.PlaneGeometry(Wt+1.1,L+1.5).rotateX(-Math.PI/2),shMat());sdw.position.y=.13;sdw.renderOrder=3;g.add(sdw);
 g.userData={PL,Wd,L,Hh,br,wheels,pivots,pass:new THREE.Group(),eye:o.eye||1.5,wr,lr:new THREE.MeshBasicMaterial({color:0x551111}),lb:new THREE.MeshBasicMaterial({color:0x111155})};
 if(key==='police'){[[-.4,'lr'],[.4,'lb']].forEach(q=>{const m=new THREE.Mesh(new THREE.BoxGeometry(.6,.2,.35),g.userData[q[1]]);m.position.set(q[0],Hh+.05,0);g.add(m)})}
 return g}
const makeCarOld=makeCar,vehModelOld=vehModel,VSPEC={car:['sedan',4.8,2.4],cop:['police',5.1,2.6],bus:['bus',12,6.2],truck:['truck',16.5,8.4],fire:['fire',9.6,4.9],sbus:['sbus',9.4,4.8],amb:['amb',7.4,3.8]};
makeCar=function(type,paint,wheel){if(!VP.ready)return makeCarOld(type,paint,wheel);if(type>2&&window.newCar)return newCar(type,paint,wheel);if(type>2)type=type===3?1:2;
 return type===0?photoCar('cascade',4.9,paint,paint===PAINTS[0][1]?null:'green',{wheel}):type===2?photoCar('sport',4.7,paint,paint===PAINTS[0][1]?null:'red',{wheel,wr:.35,fc:.6,rc:.72,eye:1.25,body:.92}):photoCar('pickup',5.9,paint,paint===PAINTS[0][1]?null:'white',{wheel,wr:.42,fc:.62,rc:.62,eye:1.85,body:.88})};
let carN=0;const hfOf=c=>c.g.userData.hf||VSPEC[c.type][2];
vehModel=function(type){if(!VP.ready)return vehModelOld(type);const big=type==='bus'||type==='truck'||type==='fire'||type==='sbus'||type==='amb';let sp=VSPEC[type],paint=type==='car'?rnd(TCOL):null,mode=type==='car'?'silver':null,o=type==='amb'?{fc:.5,rc:1,body:.9,lift:1,brY:.42}:type==='sbus'?{fc:.52,rc:1,body:.96}:big?{fc:1,rc:1,body:.96}:type==='cop'?{fc:.6,rc:.95}:{};
 if(type==='car'){const k=carN++%5;if(k===1||k===3){sp=['suv',4.9,2.5];mode='blue';if(k===3)paint=null;o={fc:.6,rc:.9}}else if(k===2){sp=['van',6,3];paint=mode=null;o={fc:.52,rc:1,body:.86,brY:.3,lift:1}}else if(k===4){sp=['sport',4.7,2.4];mode='red';if(carN%10<5)paint=null;o={fc:.6,rc:.72,body:.92}}}
 const g=photoCar(sp[0],sp[1],paint,mode,o);g.userData.hf=sp[2];if(type==='fire'||type==='amb'){const f=[0xff2020,0x2f6bff].map(c=>new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.9})),am=type==='amb',top=am?VP.info.amb.hOverL*7.4*.86:VP.info.fire.hOverL*9.6;[[-.6,0],[.6,1]].forEach(q=>{const m=new THREE.Mesh(new THREE.BoxGeometry(am?.6:.8,.2,.34),f[q[1]]);m.position.set(q[0]*(am?.75:1),top+.08,am?-.55:-3.1);g.add(m)});g.userData.flash=f}scene.add(g);return g};
const LI=n=>loadImg(n);
Promise.all([fetch('art/car.json').then(r=>r.json()),fetch('art/vehicles.json').then(r=>r.json())]).then(([acc,veh])=>{VP.info=Object.assign({cascade:acc},veh);
 const keys=Object.keys(VP.info);return Promise.all(keys.map(k=>Promise.all(['side','top','front','rear'].map(v=>LI(k==='cascade'?'art/car_'+v+'.webp':'art/v_'+k+'_'+v+'.webp'))).then(a=>{VP.img[k]={side:a[0],top:a[1],front:a[2],rear:a[3]}})))}).then(()=>{VP.ready=true;buildCar();
 traffic.forEach(c=>{scene.remove(c.g);c.g=vehModel(c.type);c.half=hfOf(c);c.g.visible=!!c.seg});if(ghostCar){scene.remove(ghostCar);ghostCar=null}}).catch(e=>console.warn('vehicle art',e));
const newVehOld=newVeh;newVeh=function(type){const v=newVehOld(type);if(VP.ready)v.half=hfOf(v);return v};

/* ---------- steering wheel option and emergency brake ---------- */
if(st.wheelCtl==null)st.wheelCtl=false;
(()=>{const el=$('wheelC');let id=null,last=0,rot=0;const ang=e=>{const r=el.getBoundingClientRect();return Math.atan2(e.clientY-(r.top+r.height/2),e.clientX-(r.left+r.width/2))};
 const set=()=>{inp.steer=clamp(rot/1.9,-1,1);el.style.transform='rotate('+rot+'rad)'};
 el.addEventListener('pointerdown',e=>{e.preventDefault();id=e.pointerId;cap(el,id);last=ang(e)});
 el.addEventListener('pointermove',e=>{if(e.pointerId!==id)return;const a=ang(e);let d=a-last;if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;last=a;rot=clamp(rot+d,-2.2,2.2);set()});
 const up=e=>{if(e.pointerId===id){id=null;rot=0;set()}};el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
 document.body.classList.toggle('wheel',!!st.wheelCtl)})();
hold($('ebrake'),()=>inp.eb=1,()=>inp.eb=0);
EXT.step.push((dt,live)=>{if(!live)return;if(inp.eb||keys.Space){const v=car.v,s=Math.abs(car.steer),big=tempCar?.45:1;/* locked back wheels: straight it stops hard, turned it lets go and whips around */car.v-=Math.sign(v)*Math.min(Math.abs(v),(s>.12&&Math.abs(v)>9?15:40)*dt);car.h+=car.steer*2.7*big*clamp(v/16,-1,1)*dt;car.braking=true}});
EXT.menu.push(()=>{$('settings').insertBefore(row('<b>Steering</b><br><small>Slider, or a wheel you turn with your thumb</small>',st.wheelCtl?'Wheel':'Slider',()=>{st.wheelCtl=!st.wheelCtl;document.body.classList.toggle('wheel',st.wheelCtl);inp.steer=0;save();drawMenu()},st.wheelCtl),$('settings').firstChild)});

/* ---------- multi-touch: a second finger can press any button while another holds the gas or the wheel ---------- */
// Phones only send "click" for a lone finger, so the buttons also answer the moment a finger lands on them.
['bView','bEnv','bRadio','bPhoto','bMenu'].forEach(id=>{const el=$(id),f=el.onclick;let last=0;const g=()=>{const n=performance.now();if(n-last<350)return;last=n;f()};el.onclick=g;
 el.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();g()})});
document.querySelectorAll('.hud').forEach(el=>el.style.touchAction='none');
['gesturestart','gesturechange'].forEach(n=>document.addEventListener(n,e=>e.preventDefault()));

/* ---------- fire engine lights, airport planes and gulls ---------- */
let fireT=0,fireN=0;
EXT.step.push((dt,live)=>{traffic.forEach(c=>{const f=c.g.userData.flash;if(!f||!c.g.visible)return;const on=(time*5|0)%2;f[0].color.setHex(on?0xff3030:0x4a0c0c);f[1].color.setHex(on?0x0c1c4a:0x4a86ff);
  const near=Math.hypot(c.x-car.x,c.z-car.z)<110;if(!near)fireN=0;else if(live&&fireN<14&&(fireT-=dt)<=0){fireT=.42;fireN++;beepSoft(fireN%2?660:880)}})});
const planeM=cutM('plane',0xd2d2d2,.4);
function planeModel(){const g=new THREE.Group(),L=8.6,H=L/3.01;[-1,1].forEach(k=>{const p=new THREE.Mesh(cutG(L,H),planeM);p.scale.x=k;p.position.x=k*.3;p.rotation.y=k*(Math.PI/2-.056);g.add(p)});const w=mat(0xf0f1f2);box(g,11,.16,1.45,w,0,2.36,-.95);box(g,3.4,.1,.9,w,0,1.32,3.75);box(g,.5,.75,3.4,w,0,.95,-.6);[-5.5,5.5].forEach(x=>box(g,.1,.2,1.45,mat(0x1d3f7a),x,2.34,-.95));return g}
let flyer=null;const gulls=[];
EXT.loaded.push(()=>{const a=LMid('airport');[[-34,14,.7],[-52,26,.4],[-20,30,.9],[-66,8,.5]].forEach(q=>{const p=planeModel();p.scale.setScalar(1.5);p.position.set(q[0],hAt(a.x+q[0],a.z+q[1])-a.g.position.y,q[1]);p.rotation.y=q[2];a.g.add(p)});
 flyer=planeModel();flyer.scale.setScalar(2);scene.add(flyer);
 const gm=cutM('gull',0xe0e0e0,.4),gg=cutG(2.2,.84);for(let i=0;i<9;i++){const m=new THREE.Mesh(gg,gm);m.visible=false;scene.add(m);gulls.push({m,on:false,a:Math.random()*6,r:14+Math.random()*30,h:9+Math.random()*16,v:7+Math.random()*4,t:Math.random()*2})}});
EXT.step.push(dt=>{if(!flyer)return;const a=LMid('airport'),k=time*.055,r=900,x=a.x+420+Math.cos(k)*r,z=a.z+Math.sin(k)*r*.75;flyer.position.set(x,190+Math.sin(k*2)*25,z);flyer.rotation.order='YXZ';flyer.rotation.y=Math.atan2(Math.sin(k)*r,-Math.cos(k)*r*.75);flyer.rotation.z=.28;
 // gulls keep to the water's edge near the car
 gulls.forEach((b,i)=>{b.t-=dt;if(b.on&&Math.hypot(b.x-car.x,b.z-car.z)>420)b.on=false;if(!b.on){b.m.visible=false;if(b.t>0)return;b.t=.6;const q=Math.random()*6.28,d=70+Math.random()*260,X=car.x+Math.cos(q)*d,Z=car.z+Math.sin(q)*d;if(st.slow&&i>3||!isWater(X,Z))return;b.x=X;b.z=Z;b.on=true}
  b.a+=b.v*dt/b.r;const X=b.x+Math.cos(b.a)*b.r,Z=b.z+Math.sin(b.a)*b.r;b.m.visible=true;b.m.position.set(X,b.h+Math.sin(time*.7+i)*1.5,Z);b.m.rotation.y=Math.atan2(camera.position.x-X,camera.position.z-Z);const side=-Math.sin(b.a)*Math.cos(b.m.rotation.y)-Math.cos(b.a)*Math.sin(b.m.rotation.y);b.m.scale.set(side<0?-1:1,1+.18*Math.sin(time*5+i*2),1)})});

/* ---------- deer in the woods at Point Defiance ---------- */
const deer=[];
EXT.loaded.push(()=>{const m=cutM('deer',0xbcbcbc),g=cutG(1.7,1.82);let k=0;for(let t=0;t<4000&&deer.length<12;t++){const px=600+hash(t,7)*330,py=400+hash(t+3,11)*300,x=wx(px),z=wz(py),gap=roadGap(x,z);if(gap<5||gap>26||isWater(x,z)||hitBuilding(x,z)||mask(x,z,2)<120||deer.some(d=>Math.hypot(d.x-x,d.z-z)<60))continue;
  const me=new THREE.Mesh(g,m);me.position.set(x,hAt(x,z)-.05,z);me.visible=false;scene.add(me);deer.push({m:me,x,z,f:hash(t,3)<.5?1:-1})}});
EXT.step.push(()=>deer.forEach(d=>{const on=Math.hypot(d.x-car.x,d.z-car.z)<520;d.m.visible=on;if(on){d.m.rotation.y=Math.atan2(camera.position.x-d.x,camera.position.z-d.z);d.m.scale.x=d.f}}));
