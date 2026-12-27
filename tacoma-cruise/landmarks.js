'use strict';
/* Old City Hall, Union Station and Stadium High, put together piece by piece at their true footprints.
   Each one is merged into a few meshes, one per material, so the detail costs next to nothing to draw. */
const LMK=(()=>{const L=new THREE.TextureLoader(),tex=n=>{const t=L.load('art/tx/'+n+'.jpg');t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t};
 // walls whose panes light up after dark: the dark glass in the picture is found once and glows on its own
 const wall=n=>{const m=new THREE.MeshLambertMaterial({map:tex(n),emissive:0xffffff,emissiveIntensity:0});m.dim=.75;const im=new Image();im.onload=()=>{const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d');g.drawImage(im,0,0,256,256);const d=g.getImageData(0,0,256,256),a=d.data;
   for(let i=0;i<a.length;i+=4){const x=i/4%256,y=i/1024|0,r=a[i],b=a[i+2],l=(r+a[i+1]+b)/3,on=b>=r-6&&l>42&&l<150&&hrnd((x>>6)*7+(y>>7)*3+n.length,5)<.75;a[i]=on?255:0;a[i+1]=on?196:0;a[i+2]=on?112:0}g.putImageData(d,0,0);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;m.emissiveMap=t;m.needsUpdate=true};im.src='art/tx/'+n+'.jpg';glowMats.push(m);return m};
 const cv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.anisotropy=8;return t};
 const brickT=(base,mort)=>{const t=cv(256,256,(g)=>{g.fillStyle=mort;g.fillRect(0,0,256,256);for(let r=0;r<32;r++)for(let q=-1;q<17;q++){const v=.84+hrnd(r*31+q,3)*.3,c=base.map(e=>clamp(e*v,0,255)|0);g.fillStyle='rgb('+c+')';g.fillRect(q*16+(r%2?8:0)+.6,r*8+.6,14.8,6.8)}});t.wrapS=t.wrapT=THREE.RepeatWrapping;return t};
 const lam=(c,o)=>new THREE.MeshLambertMaterial(Object.assign({color:c},o||{}));
 const glassT=cv(256,256,(g)=>{g.fillStyle='#d5cbb4';g.fillRect(0,0,256,256);const G=g.createLinearGradient(0,0,0,256);G.addColorStop(0,'#7f95a6');G.addColorStop(.5,'#3c4c59');G.addColorStop(1,'#26313a');g.fillStyle=G;g.beginPath();g.moveTo(0,256);g.lineTo(0,128);g.arc(128,128,128,Math.PI,0);g.lineTo(256,256);g.fill();g.strokeStyle='#1c2226';g.lineWidth=4;for(let r of[44,86])g.beginPath(),g.arc(128,128,r,Math.PI,0),g.stroke();for(let i=1;i<8;i++){const a=Math.PI+i*Math.PI/8;g.beginPath();g.moveTo(128+44*Math.cos(a),128+44*Math.sin(a));g.lineTo(128+128*Math.cos(a),128+128*Math.sin(a));g.stroke()}g.lineWidth=7;g.beginPath();g.moveTo(0,128);g.lineTo(256,128);g.stroke();g.lineWidth=4;for(let i=1;i<8;i++){g.beginPath();g.moveTo(i*32,128);g.lineTo(i*32,256);g.stroke()}[170,212].forEach(y=>{g.beginPath();g.moveTo(0,y);g.lineTo(256,y);g.stroke()})});
 const clockT=cv(256,256,(g)=>{g.fillStyle='#f4efdc';g.beginPath();g.arc(128,128,128,0,7);g.fill();g.strokeStyle='#3b2f24';g.lineWidth=9;g.beginPath();g.arc(128,128,122,0,7);g.stroke();g.lineWidth=3;g.beginPath();g.arc(128,128,86,0,7);g.stroke();g.lineWidth=9;for(let i=0;i<12;i++){const a=i*Math.PI/6;g.beginPath();g.moveTo(128+92*Math.sin(a),128-92*Math.cos(a));g.lineTo(128+112*Math.sin(a),128-112*Math.cos(a));g.stroke()}g.lineCap='round';g.lineWidth=11;g.beginPath();g.moveTo(128,128);g.lineTo(82,102);g.stroke();g.lineWidth=8;g.beginPath();g.moveTo(128,128);g.lineTo(170,58);g.stroke()});
 const glow=m=>{m.dim=.8;glowMats.push(m);return m};
 const M={city:wall('cityhall_w'),stad:wall('stadium_w'),brick:lam(0xffffff,{map:brickT([146,74,52],'#8d7a6b')}),ubrick:lam(0xffffff,{map:brickT([139,62,48],'#8a7568')}),buff:lam(0xffffff,{map:brickT([204,166,112],'#b9a88c')}),stone:lam(0xd9c9a4),pale:lam(0xe6dfcd),base:lam(0x9b9282),slate:lam(0xffffff,{map:tex('stadium_r')}),copper:lam(0xffffff,{map:tex('union_r')}),cop:lam(0x5f9c86),dark:lam(0x2a3036),door:lam(0x3a2a1e),tar:lam(0xffffff,{map:tex('cityhall_r')}),
  glass:glow(lam(0xffffff,{map:glassT,emissive:0xffc070,emissiveMap:glassT,emissiveIntensity:0})),clock:glow(lam(0xffffff,{map:clockT,emissive:0xfff0c8,emissiveMap:clockT,emissiveIntensity:0}))};
 function Bag(){const B=new Map(),X=new THREE.Matrix4(),Q=new THREE.Quaternion(),E=new THREE.Euler(),P=new THREE.Vector3(),S1=new THREE.Vector3(1,1,1);
  const add=(m,g,x,y,z,ry,rx,rz)=>{g=g.index?g.toNonIndexed():g;X.compose(P.set(x||0,y||0,z||0),Q.setFromEuler(E.set(rx||0,ry||0,rz||0,'YXZ')),S1);g.applyMatrix4(X);let b=B.get(m);if(!b)B.set(m,b={p:[],n:[],u:[]});const A=g.attributes;for(const e of A.position.array)b.p.push(e);for(const e of A.normal.array)b.n.push(e);for(const e of A.uv.array)b.u.push(e)};
  // box standing on y; tw, th: how many metres one picture covers, always a whole number of repeats
  const box=(m,w,h,d,x,y,z,tw,th,ry)=>{const g=new THREE.BoxGeometry(w,h,d),u=g.attributes.uv;if(tw){const ny=Math.max(th>3.9?1:.1,th>3.9?Math.round(h/th):h/th),nx=s=>tw>3.9?Math.max(1,Math.round(s*4/tw)/4):s/tw;for(let i=0;i<24;i++){const f=i>>2,s=f<2?d:w;u.setXY(i,u.getX(i)*nx(s),f===2||f===3?u.getY(i)*d/tw:u.getY(i)*ny)}}add(m,g,x,y+h/2,z,ry)};
  const cyl=(m,r1,r2,h,x,y,z,n,ru,rv)=>{const g=new THREE.CylinderGeometry(r1,r2,h,n||16),u=g.attributes.uv;if(ru)for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*ru,u.getY(i)*rv);add(m,g,x,y+h/2,z)};
  const shape=(m,pts,depth,x,y,z,ry,holes,fit)=>{const s=pts instanceof THREE.Shape?pts:new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0],p[1])));(holes||[]).forEach(h=>s.holes.push(h));const g=depth?new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:false,curveSegments:20}):new THREE.ShapeGeometry(s,24),u=g.attributes.uv;for(let i=0;i<u.count;i++)fit?u.setXY(i,(u.getX(i)-fit[0])/fit[2],(u.getY(i)-fit[1])/fit[3]):u.setXY(i,u.getX(i)/2.6,u.getY(i)/2.6);add(m,g,x,y,z,ry)};
  // pitched roof. hip=0 gives plain gables (their walls in material gm), 1 slopes all four sides
  const roof=(m,w,d,h,x,y,z,hip,gm,ry,t)=>{t=t||6;const a=w/2,b=d/2,i=hip?Math.min(a,b*hip):0,p=[],u=[],n=[],q=(v,U)=>{const e1=v[1].map((c,k)=>c-v[0][k]),e2=v[2].map((c,k)=>c-v[0][k]),N=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]],l=Math.hypot(...N);v.forEach((c,k)=>{p.push(...c);n.push(N[0]/l,N[1]/l,N[2]/l);u.push(U[k][0]/t,U[k][1]/t)})},s=Math.hypot(h,b),s2=Math.hypot(h,i);
   [1,-1].forEach(k=>{const A=[-a*k,0,b*k],B=[a*k,0,b*k],C=[(a-i)*k,h,0],D=[-(a-i)*k,h,0];q([A,B,C],[[0,0],[2*a,0],[2*a-i,s]]);q([A,C,D],[[0,0],[2*a-i,s],[i,s]]);const T=[[a*k,0,b*k],[a*k,0,-b*k],[(a-i)*k,h,0]];
    if(hip)q(T,[[0,0],[2*b,0],[b,s2]]);else{const gg=new THREE.BufferGeometry();gg.setAttribute('position',new THREE.Float32BufferAttribute(T.flat(),3));gg.setAttribute('normal',new THREE.Float32BufferAttribute([k,0,0,k,0,0,k,0,0],3));gg.setAttribute('uv',new THREE.Float32BufferAttribute([0,0,2*b/2.6,0,b/2.6,h/2.6],2));add(gm,gg,x,y,z,ry)}});
   const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));add(m,g,x,y,z,ry)};
  const done=g=>B.forEach((b,m)=>{const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));q.setAttribute('normal',new THREE.Float32BufferAttribute(b.n,3));q.setAttribute('uv',new THREE.Float32BufferAttribute(b.u,2));const o=new THREE.Mesh(q,m);o.castShadow=o.receiveShadow=true;g.add(o)});
  return{add,box,cyl,shape,roof,done}}
 const arch=(w,h)=>{const s=new THREE.Shape(),r=w/2;s.moveTo(-r,0);s.lineTo(r,0);s.lineTo(r,h-r);s.absarc(0,h-r,r,0,Math.PI,false);s.lineTo(-r,0);return s};
 const hole=(w,h)=>{const s=new THREE.Path(),r=w/2;s.moveTo(-r,0);s.lineTo(r,0);s.lineTo(r,h-r);s.absarc(0,h-r,r,0,Math.PI,false);s.lineTo(-r,0);return s};
 // a side of a square block: turns "across, out" into x, z and the matching angle
 const side=(k,a,o,cx,cz)=>k===0?[cx+a,cz+o,0]:k===1?[cx+o,cz-a,Math.PI/2]:k===2?[cx-a,cz-o,Math.PI]:[cx-o,cz+a,-Math.PI/2];
 // unseen blocks that make the building solid
 const solid=(g,L)=>L.forEach(q=>{const m=q.length>4?new THREE.Mesh(new THREE.BoxGeometry(q[0],q[4],q[1])):new THREE.Mesh(new THREE.CylinderGeometry(q[0],q[0],20,14));if(q.length>4)m.position.set(q[2],q[4]/2,q[3]);else m.position.set(q[1],10,q[2]);m.visible=false;g.add(m)});
 return{M,Bag,arch,hole,side,solid,lam,cv}})();

const STM=[0xa9a698,0x5d6f60,0x8d8a7e].map(c=>new THREE.MeshLambertMaterial({color:c,side:THREE.DoubleSide}));
const NEWLM={
 cityhall(g){g.scale.set(.83,.92,.83);g.rotation.y=-Math.PI/4;const {M,Bag,arch,hole,side,solid}=LMK,B=Bag();
  // street floor of rusticated stone with round-headed doorways, then four brick floors
  B.box(M.base,36.2,1.4,30.2,0,-2,0);B.box(M.base,36.2,2.2,30.2,0,-.6,0);B.box(M.city,36,24,30,0,1.6,0,12,8);
  [6.6,9.6,17.6].forEach(y=>B.box(M.stone,36.5,.35,30.5,0,y,0));
  for(let k=0;k<4;k++){const w=k%2?30:36,o=(k%2?36:30)/2,n=k%2?5:6;for(let i=0;i<n;i++){const a=(i-(n-1)/2)*(w-3)/n,[x,z,r]=side(k,a,o,0,0);B.shape(M.stone,arch(4.2,5.6),.32,x,.2,z,r,[hole(2.9,4.7)]);const [X,Z]=side(k,a,o+.07,0,0);B.shape(M.glass,arch(2.95,4.72),0,X,.2,Z,r,null,[-1.5,0,3,4.8])}}
  // deep bracketed cornice under a low tiled roof
  B.box(M.stone,37,.8,31,0,25.6,0);B.box(M.stone,38.6,.7,32.6,0,27,0);for(let k=0;k<4;k++){const w=k%2?31:37,o=(k%2?37:31)/2;for(let a=-w/2+.6;a<w/2;a+=1.5){const [x,z,r]=side(k,a,o+.3,0,0);B.box(M.stone,.42,.7,.8,x,26.35,z,0,0,r)}}
  B.roof(M.slate,38.2,32.2,4.6,0,27.7,0,1);[[9,8],[10,-7],[-2,9]].forEach(p=>{B.box(M.brick,1.5,4.4,1.1,p[0],29.2,p[1],2,2);B.box(M.stone,1.9,.4,1.5,p[0],33.6,p[1])});
  // the clock tower
  const x=-13,z=-10;B.box(M.brick,9,44,9,x,0,z,2.1,2.1);[[-1,-1],[1,-1],[1,1],[-1,1]].forEach(q=>B.box(M.brick,1.5,40,1.5,x+q[0]*4,4,z+q[1]*4,2.1,2.1));
  [27.6,43,45.2].forEach((y,i)=>B.box(M.stone,9.9+i*.3,.7,9.9+i*.3,x,y,z));
  for(let k=0;k<4;k++){[31.5,35].forEach(y=>[-1.5,1.5].forEach(a=>{const [X,Z,r]=side(k,a,4.62,x,z);B.shape(M.dark,arch(1.1,2.6),0,X,y-1.4,Z,r)}));
   const [cx,cz,r]=side(k,0,4.95,x,z),[sx,sz]=side(k,0,4.5,x,z);B.shape(M.stone,(()=>{const s=new THREE.Shape();s.absarc(0,0,2.75,0,Math.PI*2,false);return s})(),.42,sx,40.2,sz,r);B.shape(M.clock,(()=>{const s=new THREE.Shape();s.absarc(0,0,2.35,0,Math.PI*2,false);return s})(),0,cx,40.2,cz,r,null,[-2.35,-2.35,4.7,4.7])}
  // belfry: brick corners, twin arches on every side, a dark bell room inside
  B.box(M.dark,7,8,7,x,45.9,z);for(let k=0;k<4;k++){const [X,Z,r]=side(k,0,3.9,x,z),H=[-2,2].map(a=>{const p=hole(2.7,6.4),q=new THREE.Path();q.setFromPoints(p.getPoints(12).map(v=>new THREE.Vector2(v.x+a,v.y+.6)));return q});B.shape(M.brick,[[-4.5,0],[4.5,0],[4.5,8],[-4.5,8]],.6,X,45.9,Z,r,H);const [c,d]=side(k,0,4.55,x,z);B.box(M.stone,.5,6,.5,c,46.3,d)}
  B.box(M.stone,10.4,.7,10.4,x,53.9,z);B.box(M.stone,11.4,.6,11.4,x,54.6,z);for(let k=0;k<4;k++)for(let a=-4.6;a<5;a+=1.15){const [X,Z,r]=side(k,a,5.1,x,z);B.box(M.stone,.34,.6,.7,X,54.1,Z,0,0,r)}
  B.roof(M.slate,11.2,11.2,4,x,55.2,z,1);B.cyl(M.cop,1.5,1.7,2.6,x,58,z,8);B.add(M.cop,new THREE.SphereGeometry(1.75,12,6,0,Math.PI*2,0,Math.PI/2),x,60.6,z);B.cyl(M.cop,.06,.18,2.6,x,62.2,z,6);
  B.done(g);solid(g,[[36,30,0,0,26]])},

 union(g){const {M,Bag,arch,hole,side,solid}=LMK,B=Bag();
  // two-storey wings, lower at the ends
  [-1,1].forEach(s=>{B.box(M.base,16.4,2,27,s*20.8,-1.2,0);B.box(M.city,16,9.4,26,s*21,.8,0,12,9.4);B.box(M.pale,16.8,.7,26.8,s*21,10.2,0);B.box(M.ubrick,16.2,1.1,26.2,s*21,10.9,0,2.1,2.1);B.box(M.pale,16.8,.35,26.8,s*21,12,0);B.roof(M.copper,15.4,25,2.2,s*21,12,0,.9);
   [-1,1].forEach(q=>{B.box(M.ubrick,7,12.6,33.6,s*16.2,0,0,2.1,2.1);B.box(M.pale,7.6,.6,34.2,s*16.2,12.6,0)});B.roof(M.copper,7.4,34,2.4,s*16.2,13.2,0,1);
   for(const q of[1,-1]){const Z=q*16.86,r=q>0?0:Math.PI;[2.2,7.4].forEach((y,i)=>[-1.5,1.5].forEach(a=>{const X=s*16.6+a;B.shape(M.pale,arch(2.1,i?3.6:4),.2,X,y-.2,Z-(q>0?.05:-.05),r);B.shape(M.glass,arch(1.6,i?3.1:3.5),0,X,y,Z+q*.2,r,null,[-.8,0,1.6,3.5])}))}});
  // the great hall: four gabled fronts, each with one enormous arched window between paired columns
  B.box(M.ubrick,26,18.5,34,0,0,0,2.1,2.1);B.box(M.base,26.6,1.4,35.2,0,-.9,0);
  [0,2].forEach(k=>{const [x,z,r]=side(k,0,17,0,0),q=k?-1:1;B.shape(M.pale,arch(16.4,17.6),1,x,.4,z,r,[hole(13,15.6)]);B.shape(M.glass,arch(13,15.6),0,0,.4,q*17.35,r,null,[-6.5,0,13,15.6]);
   B.shape(M.pale,[[-1,0],[1,0],[1.35,2.4],[-1.35,2.4]],1.3,0,16.2,q*17,r);// keystone
   [-1,1].forEach(s=>[9.3,11.6].forEach(a=>{B.box(M.pale,1.9,1.6,1.7,s*a,.2,q*17.6);B.cyl(M.pale,.62,.74,13,s*a,1.8,q*17.6,14);B.box(M.pale,1.8,.8,1.7,s*a,14.8,q*17.6)}));
   B.box(M.pale,27.6,1.2,2.2,0,17.4+.6,q*17.2);B.shape(M.pale,[[-14.2,0],[14.2,0],[0,5.6]],1.1,0,19.2,q*17,r);B.shape(M.ubrick,[[-11.4,.5],[11.4,.5],[0,4.9]],0,0,19.2,q*18.14,r);
   [-3.6,0,3.6].forEach(a=>{B.box(M.pale,2.9,4.6,.5,a,.4,q*17.5);B.box(M.door,2.1,3.9,.5,a,.4,q*17.6)});B.box(M.pale,12,.5,.9,0,5,q*17.6)});
  for(let i=0;i<4;i++)B.box(M.base,24-i*1.2,.3,1.9-i*.42,0,-.6+i*.3,18+.95-(1.9-i*.42)/2-.9,0,0);
  B.roof(M.copper,34.6,28,5.6,0,19.2,0,0,M.ubrick,Math.PI/2);B.roof(M.copper,26.6,20,4.4,0,19.2,0,0,M.ubrick);
  // drum, ribbed copper dome and lantern
  B.box(M.pale,25,2.2,25,0,19,0);B.cyl(M.pale,12.6,12.9,1.2,0,21.2,0,40);B.cyl(M.ubrick,12,12,3.8,0,22.4,0,40,30,1.8);for(let i=0;i<20;i++){const a=i*Math.PI/10;B.box(M.pale,.7,3.8,.6,Math.sin(a)*12.1,22.4,Math.cos(a)*12.1,0,0,a);const b=a+Math.PI/20;B.box(M.dark,1.6,2.2,.3,Math.sin(b)*11.95,23.2,Math.cos(b)*11.95,0,0,b)}
  B.cyl(M.pale,13,12.6,.9,0,26.2,0,40);{const s=new THREE.SphereGeometry(12.2,40,14,0,Math.PI*2,0,Math.PI/2),u=s.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)*6,u.getY(i)*3);s.scale(1,.86,1);B.add(M.copper,s,0,27.1,0)}
  for(let i=0;i<20;i++){const a=i*Math.PI/10,t=new THREE.TorusGeometry(12.28,.17,4,14,Math.PI/2);t.scale(1,.86,1);B.add(M.cop,t,0,27.1,0,a)}
  B.cyl(M.pale,2.6,3,1,0,37.2,0,16);for(let i=0;i<8;i++){const a=i*Math.PI/4;B.cyl(M.cop,.22,.22,3,Math.sin(a)*1.9,38.2,Math.cos(a)*1.9,6)}B.cyl(M.dark,1.4,1.4,3,0,38.2,0,8);B.cyl(M.cop,2.5,2.5,.4,0,41.2,0,16);B.add(M.cop,new THREE.SphereGeometry(2.1,14,7,0,Math.PI*2,0,Math.PI/2),0,41.6,0);B.cyl(M.cop,.05,.16,3,0,43.5,0,6);
  B.done(g);solid(g,[[58,27,0,0,12],[39.4,34,0,0,12],[26,36,0,0,18]])},

 stadium(g){const {M,Bag,arch,hole,side,solid,cv}=LMK,B=Bag();
  // long château body: stone base, three floors of buff brick, steep slate roof with dormers
  B.box(M.base,74.4,3.4,22.4,0,-3,0);B.box(M.stad,74,18,22,0,.4,0,10,6);[6.3,12.3].forEach(y=>B.box(M.stone,74.4,.3,22.4,0,y,0));B.box(M.stone,75,.8,23,0,18.4,0);
  B.roof(M.slate,74.6,22.6,12.5,0,19.2,0,.8);B.box(M.cop,56,.5,.5,0,31.4,0);
  const dorm=(x,q,w,h,y)=>{const r=q>0?0:Math.PI,Z=q*(11.3-y*.52);B.box(M.buff,w,h,3.4,x,19+y,Z-q*1.6,2.6,2.6);B.shape(M.stone,[[-w/2-.25,0],[w/2+.25,0],[0,w*.95]],.35,x,19+y+h,Z-(q>0?0:0),r);B.roof(M.slate,5,w+.3,w*.9,x,19+y+h,Z-q*2.5,0,M.buff,Math.PI/2);B.shape(M.glass,arch(w*.55,h*.82),0,x,19+y+.3,Z+q*.13,r,null,[-w*.28,0,w*.56,h*.9]);B.cyl(M.cop,.03,.12,1.4,x,19+y+h+w*.9,Z,5)};
  for(const q of[1,-1])for(let i=0;i<9;i++){const x=-29+i*7.25;if(Math.abs(x)<8&&q<0||Math.abs(x)<9)continue;dorm(x,q,2.7,3,i%2?.6:1.4)}
  // wall gables that break the roof line
  for(const q of[1,-1])[-20,20].forEach(x=>{const r=q>0?0:Math.PI,Z=q*11.35;B.shape(M.buff,[[-5,0],[5,0],[5,3],[0,11.5],[-5,3]],.7,x,18.6,Z-q*.35,r);B.shape(M.stone,[[-5.3,2.8],[0,12],[5.3,2.8],[5.3,3.6],[0,12.9],[-5.3,3.6]],.95,x,18.6,Z-q*.4,r);B.roof(M.slate,9,9.6,8.6,x,21.6,Z-q*4.6,0,M.buff,Math.PI/2);[-1.6,1.6].forEach(a=>B.shape(M.glass,arch(1.7,3.8),0,x+a,20,Z+q*.42,r,null,[-.85,0,1.7,3.8]))});
  // round corner towers under candle-snuffer roofs
  const tower=(x,z,r,h,c,n)=>{B.cyl(M.base,r+.3,r+.5,3.6,x,-3,z,20);B.cyl(M.buff,r,r,h,x,.4,z,20,r*2.4,h/2.6);B.cyl(M.stone,r+.25,r+.05,.5,x,h*.5,z,20);B.cyl(M.stone,r+.7,r+.1,1.3,x,h-.4,z,20);B.cyl(M.slate,.05,r+1,c,x,h+.9,z,20,3,c/6);B.cyl(M.cop,.04,.2,2.4,x,h+c+.4,z,5);
   for(let f=0;f<3;f++)for(let i=0;i<n;i++){const a=i*Math.PI*2/n+.4;B.shape(M.glass,arch(1.1,2.5),0,x+Math.sin(a)*(r+.06),3+f*(h-5)/3,z+Math.cos(a)*(r+.06),a,null,[-.55,0,1.1,2.6])}};
  [[-37,-11],[37,-11],[-37,11],[37,11]].forEach(p=>tower(p[0],p[1],5,25,17,8));[[-14,-11],[14,-11],[-13,11],[13,11]].forEach(p=>tower(p[0],p[1],2.6,27,11.5,5));
  // middle: tall tower on the field side, the grand entrance gable on the street side
  B.box(M.stad,12,31,12,0,0,-6,10,6);B.box(M.stone,12.9,1,12.9,0,31,-6);[[-1,-1],[1,-1],[1,1],[-1,1]].forEach(q=>{B.cyl(M.buff,1.35,1.35,9,q[0]*6,25,-6+q[1]*6,12,3,3.4);B.cyl(M.slate,.03,1.8,6.5,q[0]*6,34,-6+q[1]*6,12,1,1)});
  B.box(M.buff,10,5.4,10,0,32,-6,2.6,2.6);for(let k=0;k<4;k++)[-2.4,0,2.4].forEach(a=>{const [x,z,r]=side(k,a,5.06,0,-6);B.shape(M.glass,arch(1.5,3.9),0,x,32.6,z,r,null,[-.75,0,1.5,3.9])});B.box(M.stone,11,.7,11,0,37.4,-6);B.roof(M.slate,10.8,10.8,15,0,38.1,-6,1);B.cyl(M.cop,.05,.25,4,0,52.6,-6,6);
  B.box(M.buff,11,20,3,0,0,10.6,2.6,2.6);B.shape(M.buff,[[-5.5,0],[5.5,0],[0,10]],1,0,20,11.1,0);B.shape(M.stone,[[-5.9,-.3],[0,10.6],[5.9,-.3],[5.9,.6],[0,11.5],[-5.9,.6]],1.2,0,20,11.1,0);B.roof(M.slate,11,10.6,9.6,0,20,6.6,0,M.buff,Math.PI/2);
  B.shape(M.stone,arch(6.6,8.8),.35,0,.3,12.05,0,[hole(4.6,7.4)]);B.shape(M.door,arch(4.6,7.4),0,0,.3,12.16,0);[-2.6,0,2.6].forEach(a=>{B.shape(M.stone,arch(2.2,6.2),.15,a,10.6,12.06,0);B.shape(M.glass,arch(1.6,5.4),0,a,10.9,12.24,0,null,[-.8,0,1.6,5.4])});
  [-30,-24,-9,9,24,30].forEach((x,i)=>{const z=i%2?3.2:-3.2;B.box(M.buff,2.4,9,1.5,x,24,z,2.6,2.6);B.box(M.stone,2.9,.5,2,x,33,z);[-.6,.6].forEach(a=>B.cyl(M.base,.3,.35,1,x+a,33.5,z,8))});
  B.done(g);
  // the Bowl, with real lanes and yard lines on its floor
  const T=cv(1024,1024,(c)=>{c.fillStyle='#4c7a41';c.fillRect(0,0,1024,1024);c.save();c.translate(512,512);const el=(a,b,f)=>{c.beginPath();const h=b;c.moveTo(-(a-h),-h);c.lineTo(a-h,-h);c.arc(a-h,0,h,-Math.PI/2,Math.PI/2);c.lineTo(-(a-h),h);c.arc(-(a-h),0,h,Math.PI/2,-Math.PI/2);c.closePath();if(f){c.fillStyle=f;c.fill()}else c.stroke()};el(452,330,'#9c4632');c.strokeStyle='rgba(255,255,255,.75)';c.lineWidth=2.5;for(let i=0;i<7;i++)el(446-i*13,324-i*13);el(362,240,'#3c8a40');for(let i=0;i<12;i+=2){c.fillStyle='rgba(255,255,255,.07)';c.fillRect(-300+i*50,-190,50,380)}c.strokeStyle='#fff';c.lineWidth=4;c.strokeRect(-300,-190,600,380);c.lineWidth=2.5;for(let i=1;i<12;i++){c.beginPath();c.moveTo(-300+i*50,-190);c.lineTo(-300+i*50,190);c.stroke()}c.fillStyle='#fff';c.font='bold 34px Helvetica,Arial,sans-serif';c.textAlign='center';[10,20,30,40,50,40,30,20,10].forEach((n,i)=>{c.fillText(n,-200+i*50,165);c.fillText(n,-200+i*50,-140)});c.fillStyle='#1c3f7a';c.fillRect(-298,-188,48,376);c.fillRect(250,-188,48,376);c.restore()});
  const b=cyl(g,60,48,2,0x8f9187,0,-1.85,-78,40);b.scale.z=.7;b.material=[mat(0x9a9c92),new THREE.MeshLambertMaterial({map:T,color:0xb8b8b8}),mat(0x777777)];b.receiveShadow=true;
  {const P=[[51,-1.6],[51,.35]];for(let i=0;i<7;i++){P.push([51+i*2,.35+i*.8]);P.push([53+i*2,.35+i*.8])}P.push([65,-3]);const p=[],q=[];
   // each step gets its own flat shade: pale treads, darker risers
   const n=44,A0=-Math.PI*.4,A1=Math.PI*.4,N=LMK.Bag();for(let j=1;j<P.length;j++){const a=P[j-1],c=P[j],up=a[0]===c[0],v=[],nn=[],u=[];for(let i=0;i<n;i++){const t0=A0+(A1-A0)*i/n,t1=A0+(A1-A0)*(i+1)/n,V=(e,t)=>[Math.sin(t)*e[0],e[1],Math.cos(t)*e[0]*.7],Q=[V(a,t0),V(a,t1),V(c,t1),V(c,t0)],m=(t0+t1)/2,nr=up?[-Math.sin(m),0,-Math.cos(m)]:j===P.length-1?[Math.sin(m),.3,Math.cos(m)]:[0,1,0];[0,1,2,0,2,3].forEach(k=>{v.push(...Q[k]);nn.push(...nr);u.push(0,0)})}
    const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(v,3));G.setAttribute('normal',new THREE.Float32BufferAttribute(nn,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));N.add(j===P.length-1?STM[2]:up?STM[1]:STM[0],G,0,0,-78)}
   N.done(g)}
  solid(g,[[74,22,0,0,18],[5,-37,-11],[5,37,-11],[5,-37,11],[5,37,11],[12,12,0,-6,20],[2.6,-14,-11],[2.6,14,-11],[2.6,-13,11],[2.6,13,11],[11,3,0,10.6,18]])}
};

/* ---------- the Tacoma Dome, the Museum of Glass and the Point Defiance Pagoda ---------- */
const LM3=(()=>{const L=new THREE.TextureLoader(),tx=(n,o)=>{const t=L.load('art/tx/'+n+'.jpg');t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=8;return t},lam=(n,o)=>new THREE.MeshLambertMaterial(Object.assign({map:tx(n)},o||{})),cv=LMK.cv;
 const txt=(T,bg,fg)=>{const t=cv(1024,128,(g)=>{g.fillStyle=bg;g.fillRect(0,0,1024,128);g.fillStyle=fg;g.font='bold 92px Helvetica,Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(T,512,68)}),m=new THREE.MeshLambertMaterial({map:t,emissive:0xffffff,emissiveMap:t,emissiveIntensity:0});m.dim=.9;glowMats.push(m);return m};
 const pane=cv(256,256,(g)=>{const G=g.createLinearGradient(0,0,0,256);G.addColorStop(0,'#9dbccb');G.addColorStop(.45,'#4d6b7a');G.addColorStop(1,'#2b3f49');g.fillStyle=G;g.fillRect(0,0,256,256);g.fillStyle='rgba(255,255,255,.12)';g.fillRect(20,0,40,256);g.fillRect(150,0,24,256);g.strokeStyle='#d5dade';g.lineWidth=6;for(let i=0;i<=4;i++){g.beginPath();g.moveTo(i*64,0);g.lineTo(i*64,256);g.stroke()}[0,86,256].forEach(y=>{g.beginPath();g.moveTo(0,y);g.lineTo(256,y);g.stroke()})});pane.wrapS=pane.wrapT=THREE.RepeatWrapping;
 const conc=cv(256,256,(g)=>{g.fillStyle='#c3c1ba';g.fillRect(0,0,256,256);for(let i=0;i<900;i++){g.fillStyle='rgba('+(hrnd(i,1)<.5?'90,88,82':'240,238,232')+',.06)';g.fillRect(hrnd(i,2)*256,hrnd(i,3)*256,3+hrnd(i,4)*20,2+hrnd(i,5)*5)}g.strokeStyle='rgba(70,70,66,.55)';g.lineWidth=2;g.strokeRect(0,0,256,256);g.beginPath();g.moveTo(128,0);g.lineTo(128,256);g.stroke();g.fillStyle='rgba(60,60,58,.5)';[[24,24],[104,24],[152,24],[232,24],[24,232],[104,232],[152,232],[232,232]].forEach(p=>{g.beginPath();g.arc(p[0],p[1],3,0,7);g.fill()})});conc.wrapS=conc.wrapT=THREE.RepeatWrapping;
 const gl=new THREE.MeshPhongMaterial({map:pane,shininess:90,specular:0x8899aa,emissive:0xffd9a0,emissiveMap:pane,emissiveIntensity:0});gl.dim=.55;glowMats.push(gl);
 const M={dw:lam('dome_w'),dr:new THREE.MeshLambertMaterial({map:tx('dome_r'),flatShading:true,vertexColors:true}),steel:new THREE.MeshPhongMaterial({map:tx('glass_w'),shininess:70,specular:0x99a4ad}),pool:new THREE.MeshPhongMaterial({color:0x6f97a8,shininess:120,specular:0xffffff}),pw:lam('pagoda_w'),pr:lam('pagoda_r',{side:THREE.DoubleSide}),conc:new THREE.MeshLambertMaterial({map:conc}),gl,blue:LMK.lam(0x2f659c),white:LMK.lam(0xe9ecee),wood:LMK.lam(0x3a241b),red:LMK.lam(0x7d2c22),gold:LMK.lam(0xc9a349),stone:LMK.lam(0xa7a59c),dsign:txt('TACOMA DOME','#1f4f86','#ffffff'),gsign:txt('MUSEUM OF GLASS','#b9b7b0','#2c3135'),cry:new THREE.MeshPhongMaterial({color:0x4fb4dc,shininess:110,specular:0xffffff,flatShading:true})};
 const geo=(p,u,c)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));if(c)g.setAttribute('color',new THREE.Float32BufferAttribute(c,3));g.computeVertexNormals();return g};
 return{M,geo}})();
NEWLM.dome=function(g){const {M,geo}=LM3,B=LMK.Bag(),{solid}=LMK,N=36;
 // drum: doors all the way around below, blue and white panels above, concrete fins between
 {const w=new THREE.CylinderGeometry(58,58,12.5,72,1,true),u=w.attributes.uv;for(let i=0;i<u.count;i++)u.setX(i,u.getX(i)*18);B.add(M.dw,w,0,5.4,0)}B.cyl(M.conc,60,60.4,1.3,0,-1.1,0,72,40,.3);
 for(let i=0;i<N;i++){const a=i*Math.PI*2/N;B.box(M.conc,1.1,11.4,1.9,Math.sin(a)*58.6,0,Math.cos(a)*58.6,4,4,a)}
 B.cyl(M.blue,60.4,60,1.3,0,11,0,72);B.cyl(M.white,61,60.6,.5,0,12.3,0,72);
 // the roof: flat triangles, ring over ring, each catching the light a little differently
 {const R=60.6,H=30,K=8,y=t=>H*Math.sqrt(Math.max(0,1-(t*.985)**2))*1.0-H*Math.sqrt(1-.985**2),P=(k,j)=>{const t=1-k/K,a=(j+(k%2)*.5)*Math.PI*2/N;return[Math.sin(a)*R*t,12.6+y(t),Math.cos(a)*R*t]},p=[],u=[],c=[],tri=(a,b,d,s)=>{for(const v of[a,b,d]){p.push(...v);u.push(.5+v[0]/R*.49,.5-v[2]/R*.49)}const q=.86+hrnd(s,77)*.2,bl=hrnd(s,78)<.3;for(let i=0;i<3;i++)c.push(q*(bl?.84:1),q*(bl?.93:1),q)};
  for(let k=0;k<K;k++)for(let j=0;j<N;j++){const o=k%2,a=P(k,j),b=P(k,j+1);if(k===K-1){tri(a,b,[0,12.6+y(0),0],k*99+j);continue}const m=P(k+1,j+o),n=P(k+1,j+o-1+(o?0:0)),n2=P(k+1,j+o+(o?0:0));tri(a,b,o?P(k+1,j+1):P(k+1,j),k*99+j);tri(a,o?P(k+1,j+1):P(k+1,j),o?P(k+1,j):P(k+1,j-1),k*99+j+50)}
  const G=geo(p,u,c),q=new THREE.Mesh(G,M.dr);q.castShadow=q.receiveShadow=true;q.userData.live=1;g.add(q)}
 B.cyl(M.white,3.4,3.8,1.3,0,36.7,0,20);B.cyl(M.steel,.08,.14,7,0,38,0,6);
 // four entrances under wide canopies, with the name over each
 for(let k=0;k<4;k++){const a=k*Math.PI/2+.35,s=Math.sin(a),c=Math.cos(a),at=(m,w,h,d,x,y,o)=>B.box(m,w,h,d,c*x+s*o,y,-s*x+c*o,m===M.gl?6:0,4,a);at(M.gl,19,5.2,1.2,0,0,59);at(M.white,22,.7,4.6,0,5.4,60.2);at(M.blue,22.4,.35,4.9,0,6.1,60.2);[-10,10].forEach(x=>at(M.conc,.9,5.4,.9,x,0,61.4));const sg=new THREE.PlaneGeometry(19,2.4);B.add(M.dsign,sg,s*62.2,8.1,c*62.2,a);at(M.blue,19.6,2.8,.4,0,6.7,61.9)}
 B.done(g);solid(g,[[60,0,0]])};
NEWLM.glass=function(g){g.rotation.y=.15;const {M,geo}=LM3,B=LMK.Bag(),{solid}=LMK;
 // concrete galleries with long glass walls, stepped roof terraces
 B.box(M.conc,48.6,1.6,34.6,0,-1.2,0,4,4);B.box(M.conc,48,8.6,34,0,.4,0,6,4.3);B.box(M.conc,30,3.2,18,-6,9,-5,6,3.2);[[0,17.08,22,-8],[Math.PI,17.08,34,0]].forEach(q=>{const s=q[0]?-1:1;B.box(M.gl,q[2],6,.3,q[3],1,s*17.05,6,6);B.box(M.white,q[2]+1.4,.45,1.8,q[3],7.1,s*17.6)});
 [-1,1].forEach(s=>B.box(M.gl,.3,5.6,20,s*24.05,1,-2,6,5.6));B.box(M.gl,24,2.3,.25,-6,9.6,4.1,6,2.3);
 B.box(M.white,48.8,.5,34.8,0,9,0);for(const s of[-1,1]){B.box(M.gl,48,1,.08,0,9.5,s*17,4,1);B.box(M.gl,.08,1,34,s*24,9.5,0,4,1)}
 B.add(M.gsign,new THREE.PlaneGeometry(15,1.9),13,8,17.35);
 // the great leaning cone, wrapped in diamond steel, cut at a slant on top
 {const n=48,K=14,p=[],u=[],P=(k,j)=>{const t=k/K,a=j/n*Math.PI*2,r=15.2-8.2*Math.pow(t,.9),h=37*t+Math.cos(a)*3.2*t*t;return[9-13*t+Math.cos(a)*r,h,1+Math.sin(a)*r]};for(let k=0;k<K;k++)for(let j=0;j<n;j++){const a=P(k,j),b=P(k,j+1),c=P(k+1,j+1),d=P(k+1,j),U=(x,y)=>[x/n*10,y/K*5];[[a,j,k],[c,j+1,k+1],[b,j+1,k],[a,j,k],[d,j,k+1],[c,j+1,k+1]].forEach(e=>{p.push(...e[0]);u.push(...U(e[1],e[2]))})}
  let G=geo(p,u);{const N=G.attributes.normal,Q=G.attributes.position;for(let i=0;i<N.count;i++){const t=Math.min(1,Q.getY(i)/37),x=Q.getX(i)-(9-13*t),z=Q.getZ(i)-1,l=Math.hypot(x,z)||1;N.setXYZ(i,x/l*.97,.2,z/l*.97)}}B.add(M.steel,G,0,0,0);const cp=[],cu=[];for(let j=0;j<n;j++){cp.push(-4,37,1,...P(K,j+1),...P(K,j));cu.push(.5,.5,0,0,1,0)}B.add(M.blue,geo(cp,cu),0,-.4,0)}
 // reflecting pool with glass shapes standing in it
 B.box(M.conc,22,.7,7,-12,9.5,12,4,4);B.box(M.pool,20.6,.12,5.8,-12,10.1,12);[[-19,0xe0673a],[-15,0x57b7d9],[-11,0xf0c33c],[-7,0xb24a9a]].forEach((q,i)=>{const m=new THREE.MeshPhongMaterial({color:q[1],shininess:110,specular:0xffffff,flatShading:true});B.cyl(m,.1,.75,3.2+i%2,q[0],10.2,12+(i%2?1:-1),6);B.add(m,new THREE.IcosahedronGeometry(.75,0),q[0]+1.3,10.9,12-(i%2?1:-1))});
 // the Bridge of Glass and its two crystal towers
 B.box(M.conc,80,1.2,5,-58,8.3,10,6,4);[-1,1].forEach(s=>{B.box(M.gl,80,1.1,.08,-58,9.5,10+s*2.4,4,1.1);B.box(M.white,80,.1,.16,-58,10.6,10+s*2.4)});[-50,-66].forEach((x,i)=>{for(let k=0;k<26;k++){const y=9.6+k*.52,r=1.35-k*.035+hrnd(k+i*40,6)*.35;B.add(M.cry,new THREE.IcosahedronGeometry(r*.62,0),x+Math.cos(k*2.4)*r*.55,y,10+Math.sin(k*2.4)*r*.55)}});
 // wide stairs down to the water
 for(let i=0;i<6;i++)B.box(M.conc,9,.95*(6-i),1.1,18.5,-.2,17.6+i*1.05,4,4);
 B.done(g);solid(g,[[48,34,0,0,9],[9,6.4,18.5,20.2,3]])};
NEWLM.pagoda=function(g){const {M,geo}=LM3,B=LMK.Bag(),{solid}=LMK;
 // a tiled roof with a hollow curve and lifted corners. a,b half sizes at the eaves, r half length of the ridge
 const flare=(a,b,r,h,y0,lift,cut)=>{const n=16,K=8,T=cut||1,p=[],u=[],Y=(s,t)=>y0+h*Math.pow(t,1.5)+lift*Math.pow(Math.abs(s),3.2)*(1-t)*(1-t);[0,1,2,3].forEach(k=>{const P=(s,t)=>{const x=a+(r-a)*t,z=b*(1-t);return k===0?[s*x,Y(s,t),z]:k===1?[x,Y(s,t),-s*z]:k===2?[-s*x,Y(s,t),-z]:[-x,Y(s,t),s*z]},W_=k%2?b:a;for(let i=0;i<K;i++)for(let j=0;j<n;j++){const t0=i/K*T,t1=(i+1)/K*T,s0=j/n*2-1,s1=(j+1)/n*2-1,A=[P(s0,t0),P(s1,t0),P(s1,t1),P(s0,t1)],U=[[t0*(k%2?a-r:b)/3.4,s0*W_/3.4],[t0*(k%2?a-r:b)/3.4,s1*W_/3.4],[t1*(k%2?a-r:b)/3.4,s1*W_/3.4],[t1*(k%2?a-r:b)/3.4,s0*W_/3.4]];[0,1,2,0,2,3].forEach(e=>{p.push(...A[e]);u.push(...U[e])})}});B.add(M.pr,geo(p,u),0,0,0);
  // gilded eave edge
  [[a,b,0],[a,b,1]].forEach(q=>{for(const s of[-1,1])for(let j=0;j<12;j++){const c=((j+.5)/6-1),l=(q[2]?b:a)/6,yy=y0+lift*Math.pow(Math.abs(c),3.2)-.22;q[2]?B.box(M.gold,.16,.22,l*1.04,s*a,yy,c*b):B.box(M.gold,l*1.04,.22,.16,c*a,yy,s*b)}})};
 B.box(M.stone,32,2,24,0,0,0);B.box(M.stone,33,.9,25,0,-.9,0);for(const s of[-1,1])for(let i=0;i<4;i++)B.box(M.stone,8,.5*(4-i),.7,0,0,s*(12.3+i*.7));
 // brick rooms, timber frame, a deep porch on red posts
 B.box(M.pw,22,7.6,14,0,2,0,7.4,7.6);for(let i=0;i<=6;i++)for(const s of[-1,1])B.box(M.wood,.5,7.7,.5,-11+i*22/6,2,s*7.05);B.box(M.wood,22.6,.6,14.6,0,9,0);
 for(const s of[-1,1]){B.box(M.wood,3.4,5,.3,0,2,s*7.12);B.box(M.gold,3.8,.25,.4,0,7,s*7.14);for(let i=0;i<=5;i++){const x=-14+i*5.6;if(Math.abs(x)<2)continue;B.cyl(M.red,.34,.38,6.6,x,2,s*10.4,12);B.box(M.wood,1.5,.4,.5,x,8.4,s*10.4)}B.box(M.wood,29.4,.5,.5,0,8.8,s*10.4);B.box(M.red,29,.16,.16,0,3.2,s*10.4)}for(const s of[-1,1])for(const z of[-5,0,5]){B.cyl(M.red,.34,.38,6.6,s*14,2,z,12);B.box(M.wood,.5,.4,1.5,s*14,8.4,z)}for(const s of[-1,1])B.box(M.wood,.5,.5,21,s*14,8.8,0);
 B.box(M.wood,32,.2,23.6,0,9.25,0);flare(17.4,13,9.6,5.6,9.5,1.5,.62);
 // upper storey and the big roof with its ridge and gables
 B.box(M.pw,17,3.4,9,0,11.6,0,7.4,3.4);for(let i=0;i<=4;i++)for(const s of[-1,1])B.box(M.wood,.4,3.4,.4,-8.5+i*4.25,11.6,s*4.55);B.box(M.wood,20.5,.2,12,0,14.7,0);flare(12.4,8.2,7.4,6.6,14.9,1.35);
 B.box(M.pr,15.6,.8,.8,0,21.2,0,3,3);[-1,1].forEach(s=>{B.box(M.gold,.5,1.6,.7,s*7.8,21.2,0);B.cyl(M.gold,.05,.35,1.5,s*7.8,22.6,0,8)});B.cyl(M.gold,.12,.5,1.8,0,22,0,8);
 // curved porch gable over the front steps, both sides
 for(const s of[-1,1]){const S=new THREE.Shape();S.moveTo(-5.2,0);S.bezierCurveTo(-3.4,.2,-2.6,2.7,0,2.8);S.bezierCurveTo(2.6,2.7,3.4,.2,5.2,0);S.lineTo(4.9,-.5);S.bezierCurveTo(3.2,-.2,2.3,2.1,0,2.2);S.bezierCurveTo(-2.3,2.1,-3.2,-.2,-4.9,-.5);S.lineTo(-5.2,0);const G=new THREE.ExtrudeGeometry(S,{depth:4,bevelEnabled:false,curveSegments:14}),u=G.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getY(i)/3,u.getX(i)/3);B.add(M.pr,G,0,8.9,s>0?9.6:-13.6);B.box(M.gold,.5,.7,.3,0,11.2,s*13.7);[-4.4,4.4].forEach(x=>B.cyl(M.red,.34,.38,6.6,x,2,s*11.4,12))}
 // lanterns by the steps and azaleas along the base
 for(const s of[-1,1])for(const x of[-6,6]){B.cyl(M.stone,.3,.45,1.5,x,0,s*13.4,8);B.box(M.stone,1,.8,1,x,1.5,s*13.4);B.cyl(M.stone,.1,.95,.6,x,2.3,s*13.4,4)}
 const AZ=[0xd1477c,0xe77fa6,0x8b4fae,0xf0ece4,0x3f7a3a].map(c=>LMK.lam(c));for(let i=0;i<44;i++){const s=i%2?1:-1,x=(i<32?-15.5+(i>>1)*2.05:s*17),z=i<32?s*(13+hrnd(i,2)*.6):-9+(i-32>>1)*3.4;if(Math.abs(x)<7.4&&i<32)continue;const q=new THREE.IcosahedronGeometry(.7+hrnd(i,3)*.45,1);q.scale(1,.8,1);B.add(AZ[hrnd(i,4)*5|0],q,x,.35,z)}
 B.done(g);solid(g,[[32,24,0,0,9]])};
Object.keys(NEWLM).forEach(id=>{const l=LM.find(q=>q.id===id),g=l.g;while(g.children.length)g.remove(g.children[0]);g.scale.set(1,1,1);g.rotation.set(0,0,0);NEWLM[id](g)});
TXIDS.splice(0,TXIDS.length,...TXIDS.filter(id=>!NEWLM[id]));
