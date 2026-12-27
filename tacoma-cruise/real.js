"use strict";
/* Tacoma Cruise 6.2: real 3D car bodies. Each vehicle keeps its old photo body until its model has arrived, then the body is swapped in place. */
const C3={lo:{},hi:{},want:{},reg:[],map:{cascade:'sedan'},keys:['suv','sedan','pickup','sport','muscle','police','van','bus','sbus','truck','fire','amb'],have:null,n:0,done:false};
const c3key=k=>C3.map[k]||k;
function c3load(k,hi,cb){const S=hi?C3.hi:C3.lo,id=k+(hi?'h':'l');if(S[k]){cb&&cb(S[k]);return}if(C3.want[id]){cb&&C3.want[id].push(cb);return}C3.want[id]=cb?[cb]:[];
 try{new THREE.GLTFLoader().load('art/m_'+k+(hi?'':'_lo')+'.glb',g=>{let m=null;g.scene.traverse(o=>{if(o.isMesh&&!m)m=o});if(!m)return;const t=m.material.map;if(t){t.anisotropy=4;t.encoding=THREE.LinearEncoding}S[k]={geo:m.geometry,tex:t};C3.want[id].forEach(f=>{try{f(S[k])}catch(e){}});C3.want[id]=[]},undefined,()=>{C3.want[id]=null;S[k]=null})}catch(e){}}
// the colour a white body is painted; the SUV model is already dark grey, so it only takes a tint when another paint was picked
function c3tint(k,paint){if(paint==null)return 0xffffff;const c=new THREE.Color(paint);if(k==='suv'){if(typeof SUVG!=='undefined'&&paint===SUVG)return 0xffffff;const m=Math.max(c.r,c.g,c.b,.2);c.multiplyScalar(Math.min(2.6,1.15/m))}else if(k==='police'||k==='sbus'||k==='fire'||k==='amb'||k==='bus'||k==='truck')return 0xffffff;return c.getHex()}
function c3apply(g,key,L,paint,o){const k=c3key(key),pl=!!(o&&o.wheel!=null),M=pl&&C3.hi[k]||C3.lo[k];if(!M||!g||g.userData.c3===M)return false;const u=g.userData;
 if(u.c3m){g.remove(u.c3m);u.c3m.material.dispose()}
 // the photo body, its end plates and its flat wheels go; the shadow, the brake glow and the light bar stay
 for(const c of g.children.slice()){if(c===u.pass)continue;if(c.isMesh){const m=c.material;if(Array.isArray(m)||m.isMeshPhongMaterial&&m.map)g.remove(c)}else if(c.isGroup&&u.pivots&&(u.pivots.includes(c)||c.children.some(w=>u.wheels.includes(w))))g.remove(c)}
 const mesh=new THREE.Mesh(M.geo,new THREE.MeshPhongMaterial({map:M.tex,color:c3tint(k,paint),shininess:pl?70:40,specular:pl?0x666666:0x333333}));mesh.scale.setScalar(L);/* the city's shadow picture is only redrawn every few metres, so a moving car must not be in it; the soft shadow under the car stays */mesh.castShadow=false;g.add(mesh);u.c3=M;u.c3m=mesh;
 if(o&&o.lift){mesh.material.emissive.setHex(0x3c3f42);mesh.material.emissiveMap=M.tex}return true}
{const p0=photoCar;photoCar=function(key,L,paint,mode,o){const g=p0(key,L,paint,mode,o);try{const k=c3key(key),pl=!!(o&&o.wheel!=null);if(C3.keys.includes(k)){if(!c3apply(g,key,L,paint,o)||pl&&!C3.hi[k])C3.reg.push([g,key,L,paint,o]);if(pl)c3load(k,true,()=>{if(g===carG)c3apply(g,key,L,paint,o)})}}catch(e){}return g}}
// all the light models are fetched once at the start; when the last one is in, every car already on the road and every parked car is swapped
function c3all(){C3.done=true;const R=C3.reg;C3.reg=[];for(const r of R){try{if(r[0].parent||r[0]===carG)c3apply(...r)}catch(e){}}
 try{if(typeof PK!=='undefined'&&PK.protos){PK.protos.forEach(t=>t.forEach(L=>L.forEach(I=>{scene.remove(I);I.dispose&&I.dispose()})));PK.protos=null;PK.cx=1e9}}catch(e){}}
if(!st.oldcars&&THREE.GLTFLoader)C3.keys.forEach(k=>c3load(k,false,()=>{}));
EXT.step.push(()=>{if(C3.done||st.oldcars)return;let n=0;for(const k of C3.keys)if(C3.lo[k]!==undefined)n++;if(n===C3.keys.length)c3all()});
{const d0=drawMenu;drawMenu=function(){d0();const Z=$('settings');if(!Z)return;Z.appendChild(row('<b>3D car bodies</b><br><small>Full 3D models in place of the photo cars. Turn off if the game runs slowly. Takes effect the next time the game opens</small>',st.oldcars?'Off':'On',()=>{st.oldcars=!st.oldcars;save();drawMenu()},!st.oldcars))}}
