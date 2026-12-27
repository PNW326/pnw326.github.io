"use strict";
/* Tacoma Cruise 6.2: real 3D car bodies. Each vehicle keeps its old photo body until its model has arrived, then the body is swapped in place. */
const C3={lo:{},hi:{},want:{},reg:[],map:{cascade:'sedan'},keys:['suv','sedan','pickup','sport','muscle','police','van','bus','sbus','truck','fire','amb'],have:null,n:0,done:false};
const c3key=k=>C3.map[k]||k;
function c3load(k,hi,cb){const S=hi?C3.hi:C3.lo,id=k+(hi?'h':'l');if(S[k]){cb&&cb(S[k]);return}if(C3.want[id]){cb&&C3.want[id].push(cb);return}C3.want[id]=cb?[cb]:[];
 try{new THREE.GLTFLoader().load('art/m_'+k+(hi?'':'_lo')+'.glb',g=>{let m=null;g.scene.traverse(o=>{if(o.isMesh&&!m)m=o});if(!m)return;const t=m.material.map;if(t){t.anisotropy=4;t.encoding=THREE.LinearEncoding}S[k]={geo:m.geometry,tex:t};C3.want[id].forEach(f=>{try{f(S[k])}catch(e){}});C3.want[id]=[]},undefined,()=>{C3.want[id]=null;S[k]=null})}catch(e){}}
// the colour a white body is painted; the SUV model is already dark grey, so it only takes a tint when another paint was picked
function c3tint(k,paint){if(paint==null)return 0xffffff;const c=new THREE.Color(paint);if(k==='suv'){if(typeof SUVG!=='undefined'&&paint===SUVG)return 0xffffff;const m=Math.max(c.r,c.g,c.b,.2);c.multiplyScalar(Math.min(2.6,1.15/m))}else if(k==='police'||k==='sbus'||k==='fire'||k==='amb'||k==='bus'||k==='truck')return 0xffffff;return c.getHex()}
// tail lights are part of the body now: the red glass on the model (or a painted lamp where it had none) glows, brighter when braking. [x from, x to, y from, y to, use the red paint]
const C3L={suv:[2,3,2,3,1],pickup:[2,3,2,3,1],sport:[2,3,2,3,1],van:[2,3,2,3,1],sedan:[.125,.212,.222,.25,0],muscle:[.085,.195,.172,.205,0],police:[.1,.168,.14,.185,0],bus:[.072,.108,.1,.128,0],sbus:[.115,.15,.168,.192,0],truck:[.072,.1,.056,.074,0],fire:[.1,.138,.088,.118,0],amb:[.165,.205,.086,.112,0]};
function c3lamps(k,u,m){const b=C3L[k];if(!b)return m;m.onBeforeCompile=s=>{s.uniforms.c3b={value:u.br.color};s.uniforms.c3x={value:new THREE.Vector4(b[0],b[1],b[2],b[3])};s.uniforms.c3r={value:b[4]};
 s.vertexShader='varying vec3 vC3p;varying float vC3n;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvC3p=position;vC3n=normal.z;');
 s.fragmentShader='uniform vec3 c3b;uniform vec4 c3x;uniform float c3r;varying vec3 vC3p;varying float vC3n;\n'+s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
 {float ax=abs(vC3p.x),tail=step(.3,vC3p.z),bx=step(c3x.x,ax)*step(ax,c3x.y)*step(c3x.z,vC3p.y)*step(vC3p.y,c3x.w)*tail*step(.25,vC3n);vec3 q=texture2D(map,vUv).rgb;float rd=c3r*smoothstep(.16,.34,q.r-max(q.g,q.b))*tail,l=max(bx,rd);
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.015,.015),l);totalEmissiveRadiance+=vec3(1.,.07,.05)*l*(.06+max(0.,c3b.r-.42)*1.6);}`)};m.customProgramCacheKey=()=>'c3lamp';return m}
function c3apply(g,key,L,paint,o){const k=c3key(key),pl=!!(o&&o.wheel!=null),M=pl&&C3.hi[k]||C3.lo[k];if(!M||!g||g.userData.c3===M)return false;const u=g.userData;
 /* the car you drive keeps its body in a tilting group: the old body has to leave that group and the new one go into it */const B=u.body||g,dy=(u.body?-.4:0)+(u.up||0),all=()=>u.body?g.children.concat(u.body.children):g.children.slice();
 if(u.c3m){u.c3m.parent&&u.c3m.parent.remove(u.c3m);u.c3m.material.dispose()}
 for(const c of all())if(c.isMesh&&c.material===u.br)c.parent.remove(c);/* the old flat brake panels: they hung behind the new bodies like dark stripes */
 // the photo body, its end plates and its flat wheels go; the shadow, the brake glow and the light bar stay
 for(const c of all()){if(c===u.pass||c===u.body)continue;if(c.isMesh){const m=c.material;if(Array.isArray(m)||m.isMeshPhongMaterial&&m.map)c.parent.remove(c)}else if(c.isGroup&&u.pivots&&(u.pivots.includes(c)||c.children.some(w=>u.wheels.includes(w))))c.parent.remove(c)}
 const mesh=new THREE.Mesh(M.geo,c3lamps(k,u,new THREE.MeshPhongMaterial({map:M.tex,color:c3tint(k,paint),shininess:pl?70:40,specular:pl?0x555555:0x333333})));mesh.scale.setScalar(L);/* the city's shadow picture is only redrawn every few metres, so a moving car must not be in it; the soft shadow under the car stays */mesh.castShadow=false;mesh.position.y=dy;B.add(mesh);u.c3=M;u.c3m=mesh;if(k==='police')for(const c of all())if(c.material===u.lr||c.material===u.lb){c.position.set(c.material===u.lr?-.3:.3,.332*L+(c.parent===u.body?dy:0),.012*L);c.scale.set(1,.75,.75)}
 if(o&&o.lift){mesh.material.emissive.setHex(0x3c3f42);mesh.material.emissiveMap=M.tex}return true}
{const p0=photoCar;photoCar=function(key,L,paint,mode,o){const g=p0(key,L,paint,mode,o);try{const k=c3key(key),pl=!!(o&&o.wheel!=null);if(C3.keys.includes(k)){if(!c3apply(g,key,L,paint,o)||pl&&!C3.hi[k])C3.reg.push([g,key,L,paint,o]);if(pl)c3load(k,true,()=>{if(g===carG)c3apply(g,key,L,paint,o)})}}catch(e){}return g}}
// all the light models are fetched once at the start; when the last one is in, every car already on the road and every parked car is swapped
function c3all(){C3.done=true;const R=C3.reg;C3.reg=[];for(const r of R){try{if(r[0].parent||r[0]===carG)c3apply(...r)}catch(e){}}
 try{if(typeof PK!=='undefined'&&PK.protos){PK.protos.forEach(t=>t.forEach(L=>L.forEach(I=>{scene.remove(I);I.dispose&&I.dispose()})));PK.protos=null;PK.cx=1e9}}catch(e){}}
if(!st.oldcars&&THREE.GLTFLoader)C3.keys.forEach(k=>c3load(k,false,()=>{}));
EXT.step.push(()=>{if(C3.done||st.oldcars)return;let n=0;for(const k of C3.keys)if(C3.lo[k]!==undefined)n++;if(n===C3.keys.length)c3all()});
{const d0=drawMenu;drawMenu=function(){d0();const Z=$('settings');if(!Z)return;Z.appendChild(row('<b>3D car bodies</b><br><small>Full 3D models in place of the photo cars. Turn off if the game runs slowly. Takes effect the next time the game opens</small>',st.oldcars?'Off':'On',()=>{st.oldcars=!st.oldcars;save();drawMenu()},!st.oldcars))}}
