'use strict';
/* Fewer things to draw: whatever is behind the camera is skipped, and models built from many small parts are welded together. */
(()=>{const R=renderer.render,F=new THREE.Frustum(),M=new THREE.Matrix4(),B=new THREE.Sphere(),off=[];
 renderer.render=function(s,c){if(s!==scene||renderer.shadowMap.needsUpdate&&sun.castShadow)return R.call(this,s,c);
  c.updateMatrixWorld();M.multiplyMatrices(c.projectionMatrix,M.copy(c.matrixWorld).invert());F.setFromProjectionMatrix(M);const y=c.position.y;off.length=0;
  for(const q of CULL){if(!q.m.visible)continue;B.center.set(q.x,y,q.z);B.radius=(q.r||60)+45;if(!F.intersectsSphere(B)){q.m.visible=false;off.push(q.m)}}
  R.call(this,s,c);for(const m of off)m.visible=true}})();
/* weld(group): one mesh per material; plain colours all share a single one */
const WELD=new THREE.MeshLambertMaterial({vertexColors:true});
function weld(g,keep){g.updateMatrixWorld(true);const inv=new THREE.Matrix4().copy(g.matrixWorld).invert(),bags=new Map(),gone=[],X=new THREE.Matrix4(),N=new THREE.Matrix3(),v=new THREE.Vector3(),c=new THREE.Color();
 g.traverse(o=>{if(o===g||!o.isMesh||o.isInstancedMesh||o.isSprite)return;if(!o.visible){if(!o.userData.live)gone.push(o);return}
  const G=o.geometry,A=G&&G.attributes;if(!A||!A.position||!A.normal||o.customDepthMaterial||o.userData.live||(keep&&keep(o)))return;const ms=Array.isArray(o.material)?o.material:[o.material];if(ms.some(m=>!m||m.isShaderMaterial||m.transparent||m.alphaTest||m.wireframe||m.vertexColors))return;
  X.multiplyMatrices(inv,o.matrixWorld);N.getNormalMatrix(X);const flip=X.determinant()<0,ix=G.index,n=ix?ix.count:A.position.count,gs=ms.length>1&&G.groups.length?G.groups:[{start:0,count:n,materialIndex:0}];
  gs.forEach(q=>{const m=ms[q.materialIndex]||ms[0],plain=m.isMeshLambertMaterial&&!m.map&&!m.emissiveMap&&m.side===THREE.FrontSide&&!glowMats.includes(m)&&m.emissive.getHex()===0&&!m.userData.live,k=plain?WELD:m;let b=bags.get(k);if(!b)bags.set(k,b={p:[],n:[],u:[],c:[],s:0});b.s=b.s||o.castShadow;c.copy(m.color||c.setHex(0xffffff));
   const e=Math.min(q.start+q.count,n);for(let i=q.start;i<e;i++){const t=flip?i-(i-q.start)%3+(2-(i-q.start)%3):i,j=ix?ix.getX(t):t;v.fromBufferAttribute(A.position,j).applyMatrix4(X);b.p.push(v.x,v.y,v.z);v.fromBufferAttribute(A.normal,j).applyMatrix3(N).normalize();b.n.push(v.x,v.y,v.z);if(A.uv)b.u.push(A.uv.getX(j),A.uv.getY(j));else b.u.push(0,0);if(plain)b.c.push(c.r,c.g,c.b)}});gone.push(o)});
 gone.forEach(o=>{o.parent.remove(o);if(o.geometry)o.geometry.dispose()});
 bags.forEach((b,m)=>{const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));q.setAttribute('normal',new THREE.Float32BufferAttribute(b.n,3));q.setAttribute('uv',new THREE.Float32BufferAttribute(b.u,2));if(b.c.length)q.setAttribute('color',new THREE.Float32BufferAttribute(b.c,3));const o=new THREE.Mesh(q,m);o.castShadow=!!b.s;o.receiveShadow=true;g.add(o)});return bags.size}
const NOWELD=new Set(['ferry']);
EXT.loaded.push(()=>{setTimeout(()=>{LM.forEach(l=>{if(!NOWELD.has(l.id))weld(l.g)});weld(brG);chunks.forEach(c=>{if(c.m.isGroup)weld(c.m)});
  // small stands and signs that sit in the world as loose groups
  scene.children.slice().forEach(g=>{if(g.isGroup&&!g.userData.live&&g!==carG&&g!==brG&&!LM.some(l=>l.g===g)&&!chunks.some(c=>c.m===g)&&!traffic.some(t=>t.g===g)&&!__x.peds.some(p=>p.g===g)&&!__x.boats.some(b=>b.g===g)&&!__x.ships.some(b=>b.g===g)&&(window.__cof||[]).some(q=>Math.hypot(q[0]-g.position.x,q[1]-g.position.z)<2)){weld(g);chunks.push({m:g,x:g.position.x,z:g.position.z,far:700,r:14})}});
  window.__rdT=performance.now();LATE.on=true;LATE.pump();setTimeout(()=>{LATE.done=true},1500)},60)});
/* far cars keep only their bodies, far walkers lose their shadow, and the boats are welded once */
let lodT=0;EXT.step.push(dt=>{if((lodT-=dt)>0)return;lodT=.3;const p=camera.position,D=[130,100,70,45][st.lv];
 for(const c of traffic){const g=c.g;if(!g.visible)continue;const f=Math.hypot(g.position.x-p.x,g.position.z-p.z)>D&&!c.chase;if(g.userData.far===f)continue;g.userData.far=f;if(!g.userData.sm)g.userData.sm=g.children.filter(o=>o.isMesh&&o.geometry.type==='PlaneGeometry');g.userData.sm.forEach(o=>{o.frustumCulled=true;o.layers.set(f?1:0)})}
 for(const q of __x.peds){const g=q.g;if(!g.visible)continue;const f=Math.hypot(g.position.x-p.x,g.position.z-p.z)>D*.55;if(g.userData.far===f)continue;g.userData.far=f;g.traverse(o=>{if(o.isMesh&&o.geometry.type==='CircleGeometry')o.layers.set(f?1:0)})}});
