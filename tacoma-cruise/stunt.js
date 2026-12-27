'use strict';
/* Stunt jumps, combos, things that go flying, cars you can shove, police with a wanted level, rivals that race you back, boost upgrades. */
if(!st.jmp)st.jmp={};if(st.flame==null)st.flame=0;if(!st.own.fl)st.own.fl=[0];['stunts','esc','smash','shoved','combo'].forEach(k=>st.sc[k]=st.sc[k]||0);
const wrapA=a=>{while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;return a};
const puffAt=(x,z,n,c,sz)=>{if(st.slow)return;let k=0;for(const s of PUFF){if(s.visible)continue;const a=k*2.4;s.position.set(x+Math.cos(a)*.8,hAt(x,z)+.4,z+Math.sin(a)*.8);s.t=0;s.life=.8;s.sz=sz||2;s.op=.45;s.material.color.setHex(c||0xdedede);s.scale.setScalar(.6);s.visible=true;if(++k>=n)break}};

/* ---------- combo: chain tricks, cash out when you settle down. Sits at the edge of the screen ---------- */
(()=>{const d=el('div','hud','<b></b><span></span><i></i>');d.id='combo';document.body.appendChild(d);const w=el('div','hud','');w.id='wanted';document.body.appendChild(w)})();
const CB={p:0,n:0,t:0,show:0,last:'',dr:0,safe:0};
const comboOK=()=>playing&&!auto&&!tempCar&&!(act&&act.t==='drift');
EXT.combo=(name,pts)=>{if(!comboOK())return;CB.p+=pts;CB.n++;CB.t=3.2;CB.last=name;CB.show=3.2;drawCombo()};
function drawCombo(end){const d=$('combo'),m=Math.min(10,Math.max(1,CB.n));d.className='hud on'+(end?' '+end:'');d.children[0].textContent=end==='lost'?'COMBO LOST':end?'+$'+CB.pay:Math.round(CB.p)+(m>1?' x'+m:'');d.children[1].textContent=end?'':CB.last}
function comboEnd(lost){if(!CB.n){CB.p=0;return}const m=Math.min(10,CB.n),tot=CB.p*m;CB.pay=lost?0:Math.min(150,Math.floor(tot/110));if(CB.n<2&&CB.p<150)CB.pay=0;
 if(!lost)st.sc.combo=Math.max(st.sc.combo,Math.round(tot));if(CB.pay){st.cash+=CB.pay;beep(880,.1);setTimeout(()=>beep(1320,.2),90)}if(lost&&tot>300||CB.pay){drawCombo(lost?'lost':'paid');CB.show=1.6}else CB.show=0;CB.p=CB.n=CB.t=0}
EXT.crash.push(v=>{if(v>17&&time>CB.safe)comboEnd(true)});
EXT.step.push((dt,live)=>{const d=$('combo');if(!playing||!comboOK()){if(CB.n||CB.show){CB.p=CB.n=CB.show=0}d.className='hud';return}if(!live)return;
 // a slide counts as one trick and keeps paying while it lasts
 const s=Math.abs(car.sl||0);if(car.drift&&s>.25&&car.v>14&&!(car.air>.05)){CB.dr+=dt;if(CB.dr>.45){if(!CB.on){CB.on=1;EXT.combo('DRIFT',30)}CB.p+=dt*Math.min(1.1,s)*car.v*3;CB.t=Math.max(CB.t,2.4);CB.show=2.4;drawCombo()}}else{CB.dr=0;CB.on=0}
 if(CB.n){if(!(car.air>.05))CB.t-=dt;d.children[2].style.width=clamp(CB.t/3.2,0,1)*100+'%';if(CB.t<=0)comboEnd(false)}else if(CB.show>0&&(CB.show-=dt)<=0)d.className='hud'});

/* ---------- flying things ---------- */
const FLY=[],FMAX=36;
function fling(geo,m,x,z,y,push){let o=FLY.find(f=>!f.on);if(!o){if(FLY.length>=FMAX)o=FLY.reduce((a,b)=>a.t>b.t?a:b);else{o={m:new THREE.Mesh(geo,WELD)};o.m.castShadow=true;scene.add(o.m);FLY.push(o)}}
 const v=Math.max(8,Math.abs(car.v)),h=car.h-(car.sl||0)+(car.v<0?Math.PI:0),a=h+(Math.random()-.5)*.9;o.on=true;o.t=0;o.m.geometry=geo;o.m.visible=true;o.m.position.set(x,y+.1,z);m?o.m.quaternion.setFromRotationMatrix(m):o.m.quaternion.set(0,0,0,1);
 o.vx=Math.sin(a)*v*(.75+Math.random()*.5)*(push||1);o.vz=-Math.cos(a)*v*(.75+Math.random()*.5)*(push||1);o.vy=4+Math.random()*4+v*.09;o.ax=new THREE.Vector3(Math.random()-.5,Math.random()-.5,Math.random()-.5).normalize();o.w=5+Math.random()*9}
const FQ=new THREE.Quaternion();
EXT.step.push(dt=>{for(const o of FLY){if(!o.on)continue;o.t+=dt;if(o.t>4.5){o.on=false;o.m.visible=false;continue}const p=o.m.position;if(o.rest)continue;o.vy-=22*dt;const nx=p.x+o.vx*dt,nz=p.z+o.vz*dt;if(solidAt(nx,nz)){o.vx*=-.35;o.vz*=-.35}else{p.x=nx;p.z=nz}p.y+=o.vy*dt;const g=hAt(p.x,p.z)+.25;if(p.y<g){p.y=g;o.vy=Math.abs(o.vy)*.38;o.vx*=.62;o.vz*=.62;o.w*=.55;if(o.vy<1)o.vy=0}o.m.quaternion.premultiply(FQ.setFromAxisAngle(o.ax,o.w*dt))}});
let smT=0,smN=0;
function smashed(name,x,z,pts){st.sc.smash++;car.v*=.985;if(time-smT>.07){smT=time;buzz(12);if(ac&&sndOn)beep(180+Math.random()*160,.06)}puffAt(x,z,2,0xcfc6b4,1.4);EXT.combo(name,pts)}

/* cones, boxes and cans along the curb, never on the pavement */
const SM={C:110,cells:new Map(),near:[],cx:1e9,cz:1e9,k:{}};
(()=>{const mk=(f,n)=>{const g=new THREE.Group();f(g);scene.add(g);weld(g);scene.remove(g);const m=g.children.find(o=>o.isMesh),I=new THREE.InstancedMesh(m.geometry,WELD,n);I.count=0;I.frustumCulled=false;I.castShadow=true;scene.add(I);return{I,geo:m.geometry,n}};
 const cy=(g,a,b,h,c,y,n)=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(a,b,h,n||10),mat(c));m.position.y=y;g.add(m);return m};
 SM.k.cone=mk(g=>{box(g,.62,.06,.62,0x1d1d1f,0,0,0);cy(g,.17,.25,.3,0xf0641e,.2);cy(g,.12,.17,.2,0xf4f4ef,.45);cy(g,.03,.12,.36,0xf0641e,.72)},120);
 SM.k.box=mk(g=>{box(g,.8,.62,.7,0xb98d5a,0,0,0);box(g,.12,.63,.71,0xd9c08e,0,0,0);box(g,.3,.2,.01,0xf1ede2,.2,.3,.355)},70);
 SM.k.can=mk(g=>{cy(g,.33,.27,.85,0x7d858c,.43,12);cy(g,.36,.36,.07,0x656c72,.88,12);cy(g,.06,.06,.06,0x4a5055,.94)},60)})();
function smCell(k){const [X,Z]=k.split(',').map(Number),out=[],C=SM.C;const segs=new Set();for(const [i,j] of [[.5,.5],[0,0],[1,0],[0,1],[1,1],[.5,0],[0,.5]]){const l=SG.get(Math.floor((X+i)*C/SGC)+','+Math.floor((Z+j)*C/SGC));if(l)l.forEach(s=>segs.add(s))}
 for(const s of segs){if(s.k===2||s.len<70)continue;const ux=(s.x2-s.x1)/s.len,uz=(s.z2-s.z1)/s.len;for(let d=26;d<s.len-22;d+=58){const h=hash((s.x1+d)|0,(s.z1+d*1.7)|0);if(h>.36)continue;const mx=s.x1+ux*d,mz=s.z1+uz*d;if(Math.floor(mx/C)!==X||Math.floor(mz/C)!==Z)continue;const sd=h*1000%2<1?1:-1,kind=h<.15?'cone':h<.26?'box':'can',w=(s.k?7:4.25)+(kind==='cone'?.75:1.5);
   const put=(k,a,l,y)=>{const x=mx+ux*a-uz*sd*(w+l),z=mz+uz*a+ux*sd*(w+l);if(roadGap(x,z)<.35||solidAt(x,z)||hitBuilding(x,z)||hitPark(x,z)||isWater(x,z))return;for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(const G of[postG,treeG,signG])for(const e of G.get((Math.floor(x/PCELL)+i)+','+(Math.floor(z/PCELL)+j))||[])if(Math.hypot(e[0]-x,e[1]-z)<e[2]+.5)return;out.push({k,x,z,y:hGround(x,z)+.02+(y||0),r:hash(x|0,z|0)*6})};
   if(kind==='cone')for(let i=0;i<4;i++)put('cone',i*2.6,0);else if(kind==='box'){put('box',0,0);put('box',.95,.1);put('box',.45,.05,.62)}else{put('can',0,0);put('can',.85,.1)}}}
 return out}
const SMm=new THREE.Matrix4();
function smDraw(){for(const k in SM.k)SM.k[k].I.count=0;const f=[1,.8,.6,.4][st.lv]*150;for(const o of SM.near){const K=SM.k[o.k];if(o.gone||K.I.count>=K.n||Math.hypot(o.x-car.x,o.z-car.z)>f)continue;SMm.makeRotationY(o.k==='box'?o.r%.5:o.r);SMm.setPosition(o.x,o.y,o.z);K.I.setMatrixAt(K.I.count++,SMm)}for(const k in SM.k)SM.k[k].I.instanceMatrix.needsUpdate=true}
EXT.step.push(()=>{if(!HS.ready||!SG)return;const X=Math.floor(car.x/SM.C),Z=Math.floor(car.z/SM.C);let made=0;for(let r=0;r<=1&&!made;r++)for(let i=-r;i<=r&&!made;i++)for(let j=-r;j<=r&&!made;j++){const k=(X+i)+','+(Z+j);if(!SM.cells.has(k)){SM.cells.set(k,smCell(k));made=1;SM.cx=1e9}}
 if(Math.hypot(car.x-SM.cx,car.z-SM.cz)>14){SM.cx=car.x;SM.cz=car.z;for(const [k,l] of SM.cells){const [a,b]=k.split(',').map(Number);if(Math.abs(a-X)>5||Math.abs(b-Z)>5)SM.cells.delete(k)}SM.near=[];for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)SM.near.push(...(SM.cells.get((X+i)+','+(Z+j))||[]));smDraw()}});
const SOFT={bin0:'TRASH DAY',bin1:'TRASH DAY',bin2:'TRASH DAY',flam:'FLAMINGO',gnome:'GNOME',bike0:'BIKE',bike1:'BIKE',bike2:'BIKE'};
// runs before the car moves, so soft things are out of the way before they could stop it
const drive1=drive;drive=function(dt){const v=Math.abs(car.v);if(playing&&v>5&&!(car.air>1.2)){const sn=Math.sin(car.h),cs=Math.cos(car.h),L=(tempCar?6:2.5)+v*dt+.5,W=tempCar?1.6:1.25,sg=Math.sign(car.v),mx=-Math.sin(car.h-(car.sl||0))*0,hit=(x,z)=>{const dx=x-car.x,dz=z-car.z,f=(dx*sn-dz*cs)*sg,r=dx*cs+dz*sn;return f<L&&f>-(L-v*dt)&&Math.abs(r)<W+Math.abs(Math.sin(car.sl||0))*1.4};
  let ch=0;for(const o of SM.near)if(!o.gone&&hit(o.x,o.z)){o.gone=1;ch=1;fling(SM.k[o.k].geo,null,o.x,o.z,o.y);smashed({cone:'CONES',box:'BOXES',can:'TRASH CAN'}[o.k],o.x,o.z,12)}if(ch)smDraw();
  if(LIFE.near)for(let i=LIFE.near.length-1;i>=0;i--){const o=LIFE.near[i];if(!SOFT[o.k]||!hit(o.x,o.z))continue;LIFE.near.splice(i,1);for(const l of LIFE.cells.values()){const q=l.indexOf(o);if(q>=0){l.splice(q,1);break}}const c=postG.get(Math.floor(o.x/PCELL)+','+Math.floor(o.z/PCELL));if(c){const q=c.findIndex(e=>e[0]===o.x&&e[1]===o.z&&e[3]==='yard');if(q>=0)c.splice(q,1)}fling(LIFE.kinds[o.k].I.geometry,o.m,o.x,o.z,hAt(o.x,o.z));smashed(SOFT[o.k],o.x,o.z,15);LIFE.cx=1e9}}
 drive1(dt)};

/* ---------- shove other cars: they slide and spin; big rigs barely notice ---------- */
const heavyT=t=>t==='bus'||t==='truck'||t==='fire'||t==='sbus';
function knock(c,dx,dz,d,tvx,tvz){const nx=-dx/(d||1),nz=-dz/(d||1),h=car.h-(car.sl||0),vx=Math.sin(h)*car.v,vz=-Math.cos(h)*car.v,cl=(vx-tvx)*nx+(vz-tvz)*nz;if(cl<9||vx*nx+vz*nz<6)return 0;
 const m=heavyT(c.type)?.22:tempCar?1.35:1,side=nx*Math.cos(car.h)+nz*Math.sin(car.h);c.kn={vx:tvx*.35+(nx*cl*.62+vx*.35)*m,vz:tvz*.35+(nz*cl*.62+vz*.35)*m,w:clamp((side*5+(Math.random()-.5)*3)*cl*.055,-8,8)*m,t:0};if(c.yaw==null||!c.kn0)c.yaw=c.g.rotation.y;c.kn0=1;
 CB.safe=time+.1;TOUCH.t=time-9;c.hitT=time+1.4;const soft=!st.solid&&c.type!=='cop';EXT.crash.forEach(f=>f(soft?Math.min(13,cl*.2+2):cl*.4+3));if(soft)car.v*=heavyT(c.type)?.86:.95;else if(ARC.on())car.v*=heavyT(c.type)?.55:.84;else car.v*=.4;honk(.2);if(!heavyT(c.type)){st.sc.shoved++;EXT.combo('SHOVE',40)}return cl}
EXT.shove=(c,dx,dz,d)=>{const s=c.go?c.sp:0;return knock(c,dx,dz,d,(c.hx||0)*c.sp*.6,(c.hz||0)*c.sp*.6)>0};
// shared by traffic and police: slide until the tires grip
function slideCar(c,dt){const k=c.kn;k.t+=dt;const f=Math.exp(-1.7*dt),nx=c.x+k.vx*dt,nz=c.z+k.vz*dt;if(blocked(nx,nz)){k.vx*=-.35;k.vz*=-.35;k.w*=.6}else{c.x=nx;c.z=nz}k.vx*=f;k.vz*=f;k.w*=Math.exp(-1.9*dt);c.yaw+=k.w*dt;const v=Math.hypot(k.vx,k.vz);if(v>9&&Math.random()<dt*22)puffAt(c.x,c.z,1,0xdedede,1.9);
 const g=c.g;g.rotation.order='YXZ';g.position.set(c.x,hAt(c.x,c.z)+.28,c.z);const sx=-Math.sin(c.yaw)*2,sz=-Math.cos(c.yaw)*2;g.rotation.y=c.yaw;g.rotation.x=Math.atan2(hAt(c.x+sx,c.z+sz)-hAt(c.x-sx,c.z-sz),4);return v}
/* every car is a box with bumpers and sides. boxHit gives how deep two of them overlap and the shortest way out for the first one, or null */
function boxHit(ax,az,ah,aL,aW,bx,bz,bh,bL,bW){const dx=ax-bx,dz=az-bz,R=aL+bL+2;if(dx*dx+dz*dz>R*R)return null;const as=Math.sin(ah),ac=Math.cos(ah),bs=Math.sin(bh),bc=Math.cos(bh);let m=1e9,nx=0,nz=0;
 for(const[x,z]of[[as,-ac],[ac,as],[bs,-bc],[bc,bs]]){const p=dx*x+dz*z,o=aL*Math.abs(as*x-ac*z)+aW*Math.abs(ac*x+as*z)+bL*Math.abs(bs*x-bc*z)+bW*Math.abs(bc*x+bs*z)-Math.abs(p);if(o<=0)return null;if(o<m){m=o;const g=p<0?-1:1;nx=x*g;nz=z*g}}return{x:nx,z:nz,d:m}}
const myL=()=>tempCar==='bus'?6:tempCar==='truck'?8.2:tempCar?3.3:2.35,myW=()=>tempCar?1.2:.95,carW=c=>heavyT(c.type)?1.25:c.type==='amb'?1.1:.95;
// which way a car points, in the same terms as car.h
const carH=c=>c.kn||c.bl?-(c.yaw||0):c.h!=null&&!c.seg?c.h:Math.atan2(c.hx||0,-(c.hz||0));
const hitMe=(x,z,h,L,W)=>boxHit(car.x,car.z,car.h,myL(),myW(),x,z,h,L,W);
// room for a car to be pushed there: its middle and both ends must stay out of walls
const roomFor=(c,x,z)=>{const h=carH(c),s=Math.sin(h)*c.half*.8,k=-Math.cos(h)*c.half*.8;return !blocked(x,z)&&!wall(x+s,z+k)&&!wall(x-s,z-k)};
// move me out of the way if there is room; otherwise I just stop
function backMe(q,d){const x=car.x+q.x*d,z=car.z+q.z*d,n=bodyHit(car.x,car.z,car.h);if(!isWater(x,z)&&bodyHit(x,z,car.h)<=n){car.x=x;car.z=z;return true}return false}
const stopInto=(q,k)=>{const h=car.h-(car.sl||0),p=-(Math.sin(h)*q.x-Math.cos(h)*q.z)*car.v;if(p>0){car.v*=1-Math.min(1,p/Math.max(.1,Math.abs(car.v)))*(1-(k||0));if(!k&&Math.abs(car.v)<.4)car.v=0}return p};
function touchCar(c,r,sh){if(car.air>1.7)return 0;const q=hitMe(c.x,c.z,carH(c),c.half,carW(c));if(!q)return 0;let left=q.d;if(sh){/* the cruiser gives most of the ground */const m=q.d*(1-sh),x=c.x-q.x*m,z=c.z-q.z*m;if(!blocked(x,z)){c.x=x;c.z=z;left-=m}}
 if(!backMe(q,left)){const x=c.x-q.x*left,z=c.z-q.z*left;if(!blocked(x,z)){c.x=x;c.z=z}}return[q.x,q.z,1]}
/* touching another car, at any speed and in any direction. Fast: it is knocked away. Slow, or in reverse: you lean on it and it rolls. If it has nowhere to go, you stop */
EXT.touch=(c,dt)=>{if(car.air>1.7||!c.g.visible)return false;const q=hitMe(c.x,c.z,carH(c),c.half,carW(c));if(!q)return false;
 const h=car.h-(car.sl||0),vx=Math.sin(h)*car.v,vz=-Math.cos(h)*car.v,mine=-(vx*q.x+vz*q.z),big=heavyT(c.type),k=c.kn,ox=k?k.vx:(c.hx||0)*(c.cv||0),oz=k?k.vz:(c.hz||0)*(c.cv||0),fresh=!(c.hitT>time);
 if(!k&&mine<1.2){/* it rolled into me while I was all but standing: it stops and drops back along its lane */c.wait=Math.max(c.wait||0,.9);c.cv=0;const al=-(q.x*c.hx+q.z*c.hz)*c.dir;if(c.seg&&Math.abs(al)>.5){c.t=clamp(c.t+al*q.d/c.seg.len,0,1)}else backMe(q,q.d);if(fresh){c.hitT=time+1.4;thud(8);buzz(18)}return false}
 let hit=0;if(!auto&&fresh)hit=knock(c,q.x,q.z,1,ox,oz);
 if(!hit){const go=Math.max(mine,.8)*(big?.55:1);if(!k){c.kn={vx:ox*.2,vz:oz*.2,w:0,t:0};c.yaw=c.g.rotation.y;c.kn0=1;if(fresh){c.hitT=time+1.2;TOUCH.t=time-9;thud(7+mine);buzz(20);if(Math.random()<.5)honk(.2)}}const K=c.kn,p=-(K.vx*q.x+K.vz*q.z);if(p<go){K.vx-=q.x*(go-p);K.vz-=q.z*(go-p);/* off centre it swings round a little */const s=(car.x-c.x)*q.z-(car.z-c.z)*q.x;K.w=clamp(K.w+s*mine*.012,-1.4,1.4)}
  car.v*=Math.exp(-(st.solid?big?9:4:big?4.5:1.5)*dt)}
 // never leave one inside the other: it gives way first, then me
 let x=c.x-q.x*q.d,z=c.z-q.z*q.d;if(roomFor(c,x,z)){c.x=x;c.z=z}else{const K=c.kn;if(K)K.vx=K.vz=0;backMe(q,q.d);stopInto(q)}return true};
// a pushed car pushes the next one in line
function shoveOn(c){for(const o of traffic){if(o===c||!o.g.visible||o.chase||!o.seg&&!o.kn)continue;const q=boxHit(c.x,c.z,carH(c),c.half,carW(c),o.x,o.z,carH(o),o.half,carW(o));if(!q)continue;const K=c.kn,p=-(K.vx*q.x+K.vz*q.z);if(!o.kn){o.kn={vx:0,vz:0,w:0,t:0};o.yaw=o.g.rotation.y;o.kn0=1}
  const x=o.x-q.x*q.d,z=o.z-q.z*q.d;if(roomFor(o,x,z)){o.x=x;o.z=z;if(p>0){const e=heavyT(o.type)?.3:.7;o.kn.vx-=q.x*p*e;o.kn.vz-=q.z*p*e;K.vx+=q.x*p*.4;K.vz+=q.z*p*.4}}else{c.x+=q.x*q.d;c.z+=q.z*q.d;if(p>0){K.vx+=q.x*p;K.vz+=q.z*p}}}}
// cars that stand still or run on rails of their own (a breakdown, your other cars at home, a rival) hold you off as well
EXT.step.push((dt,live)=>{if(!live||car.air>1.5)return;const f=(x,z,h,L,v)=>{const q=hitMe(x,z,h,L,.92);if(!q)return;const p=v?(Math.sin(car.h)*Math.sin(h)+Math.cos(car.h)*Math.cos(h))*v:0;if(backMe(q,q.d)){if(!v||car.v*Math.sign(p||1)>Math.abs(p))stopInto(q,v?.93:0)}else stopInto(q,.5)};
 if(TOWJ.g&&!TOWJ.on&&TOWJ.g.visible)f(TOWJ.x,TOWJ.z,TOWJ.h,TOWJ.hf,0);for(const g of SHOW.g)f(g.position.x,g.position.z,-g.rotation.y,2.35,0);
 if(rv&&rv.g&&rv.g.visible&&race)f(rv.x,rv.z,rv.h,2.3,rv.done?0:20);const O=EXT.riv;if(O&&O.g.parent&&O.g.visible&&act&&act.t==='street')f(O.x,O.z,O.h,2.3,O.v)});
EXT.slide=(c,dt)=>{const v=slideCar(c,dt),d=Math.hypot(car.x-c.x,car.z-c.z);if(v>.3)shoveOn(c);if(playing)EXT.touch(c,dt);
 const ahead=(c.x-camera.position.x)*Math.sin(car.h)-(c.z-camera.position.z)*Math.cos(car.h);if(c.kn.t>3&&(d>220||d>30&&ahead<-4)||c.kn.t>25&&d>120){c.kn=null;c.kn0=0;c.yaw=null;respawn(c)}};

/* ---------- police: 1 to 4 stars ---------- */
const PC={lv:0,heat:0,cars:[],tr:[],n0:0,bust:0,lost:0,t:0,blk:null,bcool:0,pool:[]};
const copCar=()=>{let c=PC.pool.pop();if(!c){const g=vehModel('cop');c={g,type:'cop',half:2.3}}c.g.visible=true;c.kn=null;c.kn0=0;c.yaw=null;c.bl=0;c.v=20;return c};
const dropCop=c=>{c.g.visible=false;PC.pool.push(c)};
function star(){const w=$('wanted');w.className=PC.lv&&playing?'hud on'+(PC.lost>.5?' cold':''):'hud';w.innerHTML='★'.repeat(PC.lv)+'<i>'+'★'.repeat(Math.max(0,4-PC.lv))+'</i>'}
function lights(c){const f=((time*6+c.off)|0)%2,u=c.g.userData;if(u.lr){u.lr.color.setHex(f?0xff2222:0x551111);u.lb.color.setHex(f?0x111155:0x3366ff)}}
function endChase(msg,kind){PC.cars.forEach(dropCop);PC.cars=[];if(PC.blk){PC.blk.forEach(dropCop);PC.blk=null}PC.lv=PC.heat=PC.lost=PC.bust=0;chase=null;copCool=40;$('cop').style.display='none';star();if(sir)sir.g.gain.value=0;if(msg)toast(msg);EXT.chaseEnd&&EXT.chaseEnd(kind)}
function startChase(c){PC.lv=1;PC.heat=PC.t=PC.lost=PC.bust=0;PC.bcool=6;const p=copCar();p.x=c.x;p.z=c.z;p.off=0;p.h=Math.atan2(car.x-c.x,-(car.z-c.z));p.i=null;PC.cars.push(p);c.seg=null;c.g.visible=false;chase={c:p,t:0};toast('Police! Pull over or lose them.');$('cop').style.display='block';star();
 if(ac&&sndOn&&!sir){const o=ac.createOscillator(),g=ac.createGain();o.type='triangle';g.gain.value=0;o.connect(g);g.connect(OUT());o.start();sir={o,g}}}
function roadblock(){const h=car.h,dx=Math.sin(h),dz=-Math.cos(h);for(let d=300;d>190;d-=18){const px=car.x+dx*d,pz=car.z+dz*d,s=nearSeg(px,pz,40);if(!s||s.k===2||s.len<60)continue;const ux=(s.x2-s.x1)/s.len,uz=(s.z2-s.z1)/s.len;if(Math.abs(ux*dx+uz*dz)<.8)continue;const t=clamp((px-s.x1)*ux+(pz-s.z1)*uz,15,s.len-15),cx=s.x1+ux*t,cz=s.z1+uz*t,w=s.k?5.2:4;
  const L=[-1,1].map(q=>[cx-uz*w*q,cz+ux*w*q]);if(L.some(q=>blocked(q[0],q[1]))||blocked(cx,cz))continue;PC.blk=L.map((q,i)=>{const c=copCar();c.x=q[0];c.z=q[1];c.off=i;c.bl=1;c.v=0;c.yaw=Math.atan2(-ux,-uz)+Math.PI/2+(i?.3:-.3);c.g.rotation.order='YXZ';c.g.rotation.set(0,c.yaw,0);c.g.position.set(c.x,hAt(c.x,c.z)+.28,c.z);return c});PC.blk.p=[cx,cz];PC.blk.d=d;toast('Roadblock ahead! Thread the gap.');return}PC.bcool=5}
const clearLine=(a,b,c,d)=>{for(let i=1;i<5;i++)if(blocked(a+(c-a)*i/5,b+(d-b)*i/5))return false;return true};
function copStep(c,dt){lights(c);if(c.kn){const v=slideCar(c,dt);if(c.kn.t>.25){const q=touchCar(c,3.3);if(q)knock(c,q[0],q[1],q[2],c.kn.vx,c.kn.vz)}if(!c.bl&&(c.kn.t>1.7&&v<6)){c.h=-c.yaw;c.kn=null;c.v=6;c.i=null}return}
 if(c.bl){const q=touchCar(c,3.3);if(q&&!knock(c,q[0],q[1],q[2],0,0)){car.v*=Math.exp(-1.2*dt);if(Math.abs(car.v)>3){/* lean on it and it gives way */c.kn={vx:-q[0]/q[2]*7,vz:-q[1]/q[2]*7,w:(Math.random()-.5)*2,t:0};c.kn0=1}}else if(q)PC.heat+=6;return}
 const dx=car.x-c.x,dz=car.z-c.z,d=Math.hypot(dx,dz)||1,N=PC.n0+PC.tr.length;let tx,tz;
 if(c.i==null||c.i<PC.n0){let b=1e9;PC.tr.forEach((p,k)=>{const q=Math.hypot(p[0]-c.x,p[1]-c.z);if(q<b){b=q;c.i=PC.n0+k}});if(c.i==null)c.i=PC.n0}
 const near=d<30&&clearLine(c.x,c.z,car.x,car.z);if(near){const k=c.off===1?1:c.off===2?-1:0;tx=car.x+Math.cos(car.h)*k*2.6;tz=car.z+Math.sin(car.h)*k*2.6;c.i=N-1}else{while(c.i<N-1){const p=PC.tr[c.i-PC.n0];if(p&&Math.hypot(p[0]-c.x,p[1]-c.z)<5.5)c.i++;else break}const p=PC.tr[c.i-PC.n0]||[car.x,car.z];tx=p[0];tz=p[1]}
 const th=Math.atan2(tx-c.x,-(tz-c.z)),e=wrapA(th-c.h);c.h+=clamp(e,-4.2*dt,4.2*dt);const top=61+PC.lv*3.2,want=Math.min(top,Math.abs(car.v)+(d>60?18:d>16?7:near&&c.off?2:-1))*clamp(1.15-Math.abs(e)*.55,.35,1);c.v+=clamp(want-c.v,-50*dt,34*dt);if(d<9&&Math.abs(car.v)<8)c.v=Math.min(c.v,Math.abs(car.v));c.v=Math.max(0,c.v);
 const L=Math.hypot(tx-c.x,tz-c.z)||1,s=Math.min(L,c.v*dt),nx=c.x+(tx-c.x)/L*s,nz=c.z+(tz-c.z)/L*s;if(!near||!blocked(nx,nz)){c.x=nx;c.z=nz}
 const g=c.g;g.rotation.order='YXZ';const ux=Math.sin(c.h),uz=-Math.cos(c.h);g.position.set(c.x,hAt(c.x,c.z)+.28,c.z);g.rotation.y=-c.h;g.rotation.x=Math.atan2(hAt(c.x+ux*2,c.z+uz*2)-hAt(c.x-ux*2,c.z-uz*2),4);
 for(const o of PC.cars)if(o!==c&&!o.kn){const ax=c.x-o.x,az=c.z-o.z,r=Math.hypot(ax,az);if(r<3.6&&r>.01){const x=c.x+ax/r*(3.6-r)*.5,z=c.z+az/r*(3.6-r)*.5;if(!blocked(x,z)){c.x=x;c.z=z}}}
 const q=touchCar(c,3.1,.12);if(q){const h=c.h,k=knock(c,q[0],q[1],q[2],Math.sin(h)*c.v,-Math.cos(h)*c.v);if(k){PC.heat+=9;EXT.combo('COP DOWN',90)}else if(!(c.bT>time)&&c.v>14){c.bT=time+1.1;const a=wrapA(Math.atan2(car.x-c.x,-(car.z-c.z))-car.h);if(!auto)car.h+=clamp(Math.sin(a),-1,1)*.09;shake=Math.max(shake,.2);thud(9);buzz(25);car.v*=.95}}}
EXT.step.push((dt,live)=>{if(!live){if(!playing&&chase)endChase();return}
 const l=PC.tr[PC.tr.length-1],g=l?Math.hypot(l[0]-car.x,l[1]-car.z):99;if(g>45&&l){PC.tr=[];PC.n0=0;PC.cars.forEach(c=>c.i=null);if(chase&&g>200)endChase()}if(g>4&&!(car.air>.1)){PC.tr.push([car.x,car.z]);if(PC.tr.length>170){PC.tr.shift();PC.n0++}}
 const gw=act&&act.t==='getaway';if(chase&&(race||act&&!gw||st.nocop&&!gw)){endChase();return}
 if(!chase){copCool-=dt;if(copCool<=0&&!race&&!act&&!st.nocop&&!auto){const fast=Math.abs(car.v)*1.1>limitHere()+(st.car===4&&!tempCar?32:10);for(const c of traffic){if(c.type!=='cop'||!c.g.visible)continue;if(c.kn&&c.kn.t<1||fast&&c.seg&&!c.kn&&Math.hypot(c.x-car.x,c.z-car.z)<110){c.kn=null;c.kn0=0;startChase(c);if(!fast)PC.heat=8;break}}}return}
 PC.t+=dt;PC.heat+=dt*(Math.abs(car.v)>20?1:.3);const lv=Math.min(4,1+(PC.heat>14)+(PC.heat>34)+(PC.heat>60));if(lv>PC.lv){PC.lv=lv;star();beep(520,.12);setTimeout(()=>beep(700,.18),130);if(lv>2)PC.bcool=Math.min(PC.bcool,2)}
 // backup joins from the road behind you
 if(PC.cars.length<Math.min(3,PC.lv)){const p=PC.tr[Math.max(0,PC.tr.length-48)];if(p&&Math.hypot(p[0]-car.x,p[1]-car.z)>120){const c=copCar(),used=PC.cars.map(q=>q.off);c.off=[0,1,2].find(o=>!used.includes(o));c.x=p[0];c.z=p[1];c.h=car.h;c.v=50;c.i=null;PC.cars.push(c)}}
 if(PC.lv>=3&&!PC.blk&&(PC.bcool-=dt)<=0&&car.v>28)roadblock();
 let md=1e9;for(const c of PC.cars){copStep(c,dt);md=Math.min(md,Math.hypot(c.x-car.x,c.z-car.z))}
 // after every cruiser has moved, none is left inside your car: it gives way, or you do if it is against a wall
 if(!(car.air>1.7))for(const c of PC.blk?PC.cars.concat(PC.blk):PC.cars){const q=hitMe(c.x,c.z,carH(c),c.half,carW(c));if(!q||q.d<.04)continue;const x=c.x-q.x*q.d,z=c.z-q.z*q.d;if(!blocked(x,z)){c.x=x;c.z=z;c.g.position.x=x;c.g.position.z=z}else backMe(q,q.d)}
 if(PC.blk){const B=PC.blk;B.forEach(c=>copStep(c,dt));const d=Math.hypot(B.p[0]-car.x,B.p[1]-car.z),f=(B.p[0]-car.x)*Math.sin(car.h)-(B.p[1]-car.z)*Math.cos(car.h);if(d<9&&!B.ok){B.ok=1;setTimeout(()=>{if(PC.blk===B&&B.every(c=>!c.kn)&&car.v>20)EXT.combo('THREADED IT',150)},500)}if(f<-60&&d>60||d>420){B.forEach(dropCop);PC.blk=null;PC.bcool=16}}
 if(!chase)return;if(sir&&sndOn){sir.o.frequency.value=700+250*Math.sin(time*5);sir.g.gain.value=clamp(.05-md*.00015,0,.05)}
 PC.bust=md<9&&Math.abs(car.v)<8?PC.bust+dt:Math.max(0,PC.bust-dt*2);const was=PC.lost>.5;PC.lost=md>150?PC.lost+dt:Math.max(0,PC.lost-dt*2);if(was!==PC.lost>.5)star();
 if(PC.bust>1.3){const f=Math.min(st.cash,[0,40,80,140,220][PC.lv]),L=limitHere();st.cash-=f;car.v=0;comboEnd(true);endChase(f?'Pulled over. Ticket: $'+f+'.':'Pulled over. Just a warning this time.','bust');save()}
 else if(PC.lost>4){const w=[0,20,50,100,180][PC.lv];st.cash+=w;st.sc.esc++;st.sc.esc4=Math.max(st.sc.esc4||0,PC.lv);beep(880,.15);endChase('You lost them. +$'+w,'lost');save()}else if(PC.t>150)endChase('They gave up the chase.','lost')});

/* ---------- stunt jumps ---------- */
const JMP=[{id:'j0',n:'N 29th St',x:1558,z:951,h:1.5630,g:520},{id:'j1',n:'N 36th St',x:892,z:379,h:1.5783,g:490},{id:'j2',n:'Dock St',x:3654,z:2317,h:5.8514,g:510},{id:'j3',n:'S Wilkeson St',x:2400,z:4244,h:-3.1387,g:460},{id:'j4',n:'N 11th St',x:2124,z:1547,h:0.4440,g:460},{id:'j5',n:'S 17th St',x:3273,z:3296,h:1.4171,g:450},{id:'j6',n:'S 12th St',x:-2261,z:3001,h:4.7156,g:420},{id:'j7',n:'S 9th St',x:1142,z:2768,h:1.5736,g:460},{id:'j8',n:'S 19th St',x:796,z:3613,h:-1.5615,g:420},{id:'j9',n:'E K St',x:4836,z:4312,h:6.1302,g:410},{id:'j10',n:'N Shirley St',x:-594,z:419,h:6.2832,g:400},{id:'j11',n:'21st Ave NE',x:4693,z:-2570,h:0.0037,g:400},{id:'j12',n:'N 4th St',x:2804,z:1571,h:0.4439,g:390},{id:'j13',n:'N 15th St',x:-2130,z:1829,h:-1.5692,g:390},{id:'j14',n:'S 10th St',x:222,z:2845,h:-1.5654,g:390}];
const JF=4.27,jStars=(j,ft)=>ft>=j.g*1?3:ft>=j.g*.8?2:ft>=j.g*.6?1:0;let jOn=null,jCam=null;
EXT.loaded.push(()=>{const c=document.createElement('canvas');c.width=128;c.height=256;const g=c.getContext('2d');g.clearRect(0,0,128,256);for(let i=0;i<4;i++){g.beginPath();const y=i*64;g.moveTo(6,y+58);g.lineTo(64,y+18);g.lineTo(122,y+58);g.lineTo(122,y+38);g.lineTo(64,y-0);g.lineTo(6,y+38);g.closePath();g.fillStyle=i%2?'#ffc531':'#ff7a1c';g.fill()}
 const t=new THREE.CanvasTexture(c);t.anisotropy=8;const m=new THREE.MeshBasicMaterial({map:t,transparent:true,opacity:.92,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-8,polygonOffsetUnits:-8,side:THREE.DoubleSide});
 JMP.forEach((j,k)=>{const s=Math.sin(j.h),n=-Math.cos(j.h),rx=-n,rz=s,p=[],u=[],ix=[],A=6,B=14;for(let b=0;b<=B;b++)for(let a=0;a<=A;a++){const f=-20*(1-b/B),r=(a/A-.5)*5.6,x=j.x+s*f+Math.cos(j.h)*r,z=j.z+n*f+Math.sin(j.h)*r;p.push(x,hAt(x,z)+.2,z);u.push(a/A,b/B);if(a&&b){const i=b*(A+1)+a,q=i-A-1;ix.push(q-1,i,i-1,q-1,q,i)}}
  const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(p,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));G.setIndex(ix);const M=new THREE.Mesh(G,m);M.renderOrder=4;scene.add(M);chunks.push({m:M,x:j.x,z:j.z,far:420});
  const l=label('STUNT JUMP','#d4570c');l.scale.set(9,1.7,1);const X=j.x-s*4+Math.cos(j.h)*8.6,Z=j.z-n*4+Math.sin(j.h)*8.6;l.position.set(X,hAt(X,Z)+4.6,Z);scene.add(l);chunks.push({m:l,x:j.x,z:j.z,far:300})})});
function stuntCam(j){if(st.view!==3||race||job||camOverride||st.nocam)return;const s=Math.sin(j.h),n=-Math.cos(j.h),D=Math.max(26,car.v*.55);for(const q of[1,-1])for(const w of[17,12,8.5]){const x=j.x+s*D+Math.cos(j.h)*w*q,z=j.z+n*D+Math.sin(j.h)*w*q;if(solidAt(x,z)||hitBuilding(x,z))continue;let ok=1;for(let i=0;i<=8&&ok;i++){const f=D*2*i/8,ax=j.x+s*f,az=j.z+n*f;for(let k=1;k<8;k++)if(hitBuilding(x+(ax-x)*k/8,z+(az-z)*k/8)){ok=0;break}}if(!ok)continue;
  const y=Math.max(hAt(x,z)+2.2,hAt(j.x+s*D,j.z+n*D)+2.2);jCam=()=>{camera.position.set(x,y,z);camera.lookAt(car.x,hAt(car.x,car.z)+(car.air||0)+.8,car.z)};camOverride=jCam;return}}
function camBack(){if(jCam&&camOverride===jCam){camOverride=null;camInit=false}jCam=null}
EXT.step.push((dt,live)=>{if(!live||!ARC.on()||tempCar){if(jOn){jOn=null;ARC.slow=1;camBack()}if(!live)return}
 if(ARC.on()&&!tempCar)for(const j of JMP){const dx=car.x-j.x,dz=car.z-j.z;if(Math.abs(dx)>40||Math.abs(dz)>40){j.f=null;continue}const s=Math.sin(j.h),n=-Math.cos(j.h),f=dx*s+dz*n,r=dx*Math.cos(j.h)+dz*Math.sin(j.h);if(j.f!=null&&j.f<0&&f>=0&&f<9&&Math.abs(r)<5&&Math.cos(car.h-j.h)>.85){if(car.v>30){const g=hAt(car.x,car.z);car.vy=Math.max(-3,ARC.r)+10.5+(car.v-30)*.07;car.y=g+.05;car.air=.05;ARC.air=0;car.v=Math.min(car.v,78);jOn={j,x:car.x,z:car.z,t:0};beep(420,.1);setTimeout(()=>beep(640,.12),70);puffAt(car.x,car.z,3);stuntCam(j)}else toast('Too slow. Hit it at 35 mph or more.')}j.f=f}
 if(jOn){jOn.t+=dt;ARC.slow+=((jOn.t>.12&&!race?.42:1)-ARC.slow)*.3;if(!(car.air>0)&&jOn.t>.2||jOn.t>5){jOn=null;camBack()}}else if(ARC.slow<1)ARC.slow=Math.min(1,ARC.slow+.08)});
EXT.down=(t,hit)=>{if(jOn){const j=jOn.j,ft=Math.round(Math.hypot(car.x-jOn.x,car.z-jOn.z)*JF),s=jStars(j,ft),was=st.jmp[j.id]||0,w0=jStars(j,was);EXT.combo('JUMP '+ft+' FT',150+ft*.5);let pay=0;for(let i=w0;i<s;i++)pay+=[25,40,75][i];if(ft>was)st.jmp[j.id]=ft;if(!w0&&s)st.sc.stunts=JMP.filter(q=>jStars(q,st.jmp[q.id]||0)>0).length;st.cash+=pay;toast(ft+' ft '+('★'.repeat(s)+'☆'.repeat(3-s))+(pay?' +$'+pay:ft>was?' New best':''));if(pay)save();jOn=null;camBack()}else if(t>.55)EXT.combo('AIR',Math.round(t*70))};
{const m0=EXT.mini;EXT.mini=(g,f)=>{m0&&m0(g,f);JMP.forEach(j=>{const q=f(j.x,j.z);if(Math.hypot(q[0]-118,q[1]-118)>112)return;g.beginPath();g.moveTo(q[0],q[1]-9);g.lineTo(q[0]+8,q[1]+6);g.lineTo(q[0]-8,q[1]+6);g.closePath();g.fillStyle=st.jmp[j.id]?'#ffc531':'#ff7a1c';g.fill();g.strokeStyle='#111';g.lineWidth=2;g.stroke()});
 PC.cars.forEach(c=>{const q=f(c.x,c.z);if(Math.hypot(q[0]-118,q[1]-118)>112)return;g.beginPath();g.arc(q[0],q[1],7,0,7);g.fillStyle=(time*5|0)%2?'#ff3030':'#3a78ff';g.fill();g.strokeStyle='#fff';g.lineWidth=2;g.stroke()});if(PC.blk){const q=f(...PC.blk.p);g.fillStyle='#ff3030';g.fillRect(q[0]-9,q[1]-4,18,8)}}}

/* ---------- rivals drift, boost and lean on you ---------- */
const RSK={Dan:[.95,1.12,0],Skyler:[.93,1.24,1],Jamar:[.95,1.32,1]};
let rFl=null;
function myPart(){let p=0;const pts=race.pts;for(let k=1;k<race.i;k++)p+=Math.hypot(pts[k][0]-pts[k-1][0],pts[k][1]-pts[k-1][1]);const a=pts[race.i-1],b=pts[race.i];if(!a||!b)return 0;p+=Math.max(0,Math.hypot(b[0]-a[0],b[1]-a[1])-Math.hypot(b[0]-car.x,b[1]-car.z));return p/courseLen(race)}
function rivalPace(dt){const K=RSK[rv.n]||RSK.Dan,gap=(rv.f||0)-myPart();let k=gap>.05?K[0]-.03:.96;rv.hit=Math.max(0,rv.hit-dt);
 // how sharp is the road ahead
 const L=rv.c[rv.c.length-1],at=clamp(rv.f||0,0,1)*L,pt=d=>{let i=rv.i;while(i<rv.P.length-2&&rv.c[i+1]<d)i++;const u=clamp((d-rv.c[i])/((rv.c[i+1]-rv.c[i])||1),0,1);return[rv.P[i][0]+(rv.P[i+1][0]-rv.P[i][0])*u,rv.P[i][1]+(rv.P[i+1][1]-rv.P[i][1])*u]},a=pt(at),b=pt(at+16),c=pt(at+34),q=wrapA(Math.atan2(c[0]-b[0],-(c[1]-b[1]))-Math.atan2(b[0]-a[0],-(b[1]-a[1])));
 rv.sl+=(clamp(q*.75,-.8,.8)-rv.sl)*Math.min(1,dt*3.5);if(Math.abs(rv.sl)>.22&&Math.random()<dt*26)puffAt(rv.x-Math.sin(rv.h)*1.8,rv.z+Math.cos(rv.h)*1.8,1,0xdedede,2.2);
 rv.bc-=dt;if(rv.bo>0)rv.bo-=dt;else if(rv.bc<=0&&gap<.012&&Math.abs(q)<.2&&!rv.done){rv.bo=2.6;rv.bc=7+Math.random()*4}if(rv.bo>0)k=K[1];if(rv.hit>0)k*=.55;
 if(!rFl){rFl=AF.g.clone();}if(rFl.parent!==rv.g)rv.g.add(rFl);rFl.visible=rv.bo>0;rFl.position.z=2.3;rFl.scale.set(1,1,.8+Math.random()*.4);
 // side by side: Skyler and Jamar lean over, and you can lean back
 const dx=car.x-rv.x,dz=car.z-rv.z,d=Math.hypot(dx,dz),lat=dx*Math.cos(rv.h)+dz*Math.sin(rv.h),al=dx*Math.sin(rv.h)-dz*Math.cos(rv.h);let o=3.4;if(K[2]&&d<15&&Math.abs(al)<7&&rv.hit<=0)o=clamp(rv.o+Math.sign(lat)*4,-3.6,4);rv.o+=clamp(o-rv.o,-3.2*dt,3.2*dt);
 if(d<2.9&&Math.abs(al)<4.2&&rv.hit<=0&&!(car.air>1.5)){const sd=Math.sign(lat)||1,nx=Math.cos(rv.h)*sd*.8,nz=Math.sin(rv.h)*sd*.8,hard=Math.abs(car.v)*Math.abs(Math.sin(car.h-rv.h))+4;if(!bodyHit(car.x+nx,car.z+nz,car.h)){car.x+=nx;car.z+=nz}rv.o=clamp(rv.o-sd*1.8,-4,4);if(!auto)car.h+=sd*.05;const mine=al<-1.5&&car.v>L/rv.T*1.15;rv.hit=mine?.9:.35;car.v*=.96;shake=Math.max(shake,.16);thud(8+hard*.3);buzz(20);EXT.combo('TRADING PAINT',45)}
 return k}

/* ---------- boost upgrades and flame colors ---------- */
const FLAME=[['Blue',0x2f7dff,0xe8f4ff,0],['Orange',0xff6a14,0xfff0c0,60],['Green',0x1fe06a,0xeaffe8,90],['Purple',0xa63cff,0xf6e4ff,120],['Pink',0xff3f9a,0xffe6f2,120],['Gold',0xffc21a,0xffffff,250]];
function setFlame(){const f=FLAME[st.flame]||FLAME[0];AF.g.children.forEach(o=>o.material.color.setHex(o.userData.core?f[2]:f[1]));document.documentElement.style.setProperty('--fl','#'+f[1].toString(16).padStart(6,'0'));ARC.drain=28/(1+.35*(st.up.b||0));ARC.push=1+.22*(st.up.p||0);ARC.vb=24*(1+.15*(st.up.p||0))}
setFlame();
const drawGarage9=drawGarage;drawGarage=function(){drawGarage9();setFlame();const kids=[...document.querySelectorAll('.up')],last=kids[kids.length-1];if(!last)return;const G=last.parentNode;G.appendChild(el('h4','','Boost flames: '+FLAME[st.flame][0]));const W=el('div','sw');FLAME.forEach((f,i)=>{const has=st.own.fl.includes(i),b=el('button',st.flame===i?'on':'',has?'':'<i>$'+f[3]+'</i>');b.style.background='#'+f[1].toString(16).padStart(6,'0');b.title=f[0];b.setAttribute('aria-label',f[0]+(has?'':', $'+f[3]));b.onclick=()=>{if(!has){if(st.cash<f[3]){toast('Run some jobs first.');return}st.cash-=f[3];st.own.fl.push(i);beep(990,.15)}st.flame=i;save();$('garCash').textContent='$'+st.cash;drawGarage()};W.appendChild(b)});G.appendChild(W)};

/* ---------- menu and trophies ---------- */
const drawFun9=drawFun;drawFun=function(){drawFun9();const F=$('fun'),n=JMP.filter(j=>jStars(j,st.jmp[j.id]||0)>0).length;F.appendChild(el('h4','','Stunt jumps · '+n+' of '+JMP.length));const G=el('div','grid jg');F.appendChild(G);
 JMP.map(j=>[Math.hypot(j.x-car.x,j.z-car.z),j]).sort((a,b)=>a[0]-b[0]).forEach(([d,j])=>{const b=st.jmp[j.id]||0,s=jStars(j,b);G.appendChild(row('<b>'+j.n+'</b><br><small>'+(b?'★'.repeat(s)+'☆'.repeat(3-s)+' · best '+b+' ft':'Not jumped yet')+' · 3 stars at '+j.g+' ft</small>','Go',go(()=>{if(!playing)start('free');if(act)endAct();race=null;job=null;const s=Math.sin(j.h),n=-Math.cos(j.h);guide={n:'Stunt jump: '+j.n,addr:'hit the arrows fast',x:j.x-s*70,z:j.z-n*70};placeTgt();toast('Follow the blue line, then floor it over the arrows.')})))})};
TRO.push(['🛹','Hang Time','Land a stunt jump',()=>st.sc.stunts,1],['🚀','Hill Climber','Land all 15 stunt jumps',()=>st.sc.stunts,15],['🔗','Chain Reaction','Score a 10,000 point combo',()=>st.sc.combo,10000],['🗑️','Trash Day','Smash 100 things',()=>st.sc.smash,100],['🚨','Gone','Lose the police at 4 stars',()=>st.sc.esc4||0,4]);
Object.assign(window.__x,{JMP,PC,SM,CB,FLY,startChase,knock,stuntCam,RSK});
