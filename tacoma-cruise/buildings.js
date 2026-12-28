'use strict';
/* Shops, offices, apartments, schools, warehouses. Every one keeps its true Tacoma outline and height; close to you it is
   put together floor by floor from the sharp sheet: ledges, shopfronts, awnings, signs, balconies, roof edges and roof units. */
const BS={"off":[0,612],"lob":[612,330],"bri":[942,404],"sf0":[1346,326],"sf1":[1672,326],"sf2":[1998,326],"cor":[2324,84],"apt":[2408,356],"apt_t":[2764,154],"shop":[2918,420],"stu":[3338,256],"ware":[3594,300],"sch":[3894,326],"sch_t":[4220,170],"hos":[4390,277],"mkt":[4667,256],"brk":[4923,220],"sid":[5143,190],"shi":[5333,262]},BP={"mdoor":[0,5596,512,232],"hdoor":[0,5828,512,180],"sdoor":[512,5596,256,412],"wdoor":[768,5596,256,412],"fdoor":[0,6008,240,412],"pdoor":[240,6008,160,412],"cwin":[400,6008,180,412],"cdoor":[580,6008,220,412],"rail":[800,6008,224,128],"act":[800,6136,224,132],"acs":[800,6268,112,140],"acs2":[912,6268,112,140],"signs":[0,6420,1024,256],"plain":[64,6684,256,48],"conc":[528,6682,480,52]};
const BD={cells:new Map(),near:new Map(),q:[],job:null,N:200,cx:1e9,cz:1e9,ready:false,hi:0};
BD.mat=(()=>{const L=new THREE.TextureLoader(),t=L.load('art/tx/bldg.jpg'),e=L.load('art/tx/bldg_e.png');[t,e].forEach(x=>{x.wrapS=THREE.RepeatWrapping;x.anisotropy=8});
 BD.sharp=()=>{if(BD.hi||!(window.FL&&FL.sharp)||st.lv>1||renderer.capabilities.maxTextureSize<8192)return;BD.hi=1;const im=new Image();im.src='art/tx/bldg_hi.jpg';FL.pic(im,t)};
 const m=new THREE.MeshLambertMaterial({map:t,vertexColors:true,side:THREE.DoubleSide,emissive:0xffffff,emissiveMap:e,emissiveIntensity:0});m.dim=1;m.color.setScalar(1.1);
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,{skyT:skyU.map,skyMu:skyU.mu,skyHz:skyU.hz,skyTint:skyU.tint,ambK:shared.amb,noiT:shared.detail});
  s.vertexShader='attribute vec2 lw;varying vec2 vLw;varying vec3 vWP,vWN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vWP=position;vWN=normal;vLw=lw;');
  s.fragmentShader='uniform float skyMu,skyHz;uniform sampler2D skyT,noiT;uniform vec3 skyTint,ambK;varying vec2 vLw;varying vec3 vWP,vWN;\n'+s.fragmentShader
  .replace('#include <color_fragment>',`#include <color_fragment>
   vec4 em=texture2D(emissiveMap,vUv);if(em.g>.5)discard;float gl=em.r;
   {float a1=texture2D(noiT,vec2(vWP.x+vWP.z,vWP.y)*.017).r,a2=texture2D(noiT,vec2(vWP.x-vWP.z*.7,vWP.y*.3)*.11).g;diffuseColor.rgb*=mix(.86+.2*a1+.1*a2,1.,gl);}`)
  // each window is lit or dark on its own; shopfronts mostly stay on
  .replace('#include <emissivemap_fragment>',`vec2 wc=floor(vLw+.001);float hh=fract(sin(dot(wc,vec2(12.9898,78.233)))*43758.5453),lit=step(vLw.y>500.?.3:.56,hh);
   totalEmissiveRadiance=emissive*gl*lit*mix(vec3(1.,.76,.44),vec3(.86,.94,1.),step(.8,fract(hh*7.3)))*(.38+.75*dot(diffuseColor.rgb,vec3(.33))+.3*texture2D(noiT,vWP.xy*.09+vWP.zz*.09).r);`)
  .replace('#include <envmap_fragment>',`#include <envmap_fragment>
   if(gl>.05){vec3 V=normalize(vWP-cameraPosition),N=normalize(vWN);if(dot(V,N)>0.)N=-N;N=normalize(N+vec3(sin(wc.x*3.1+wc.y)*.018,sin(wc.y*2.3+wc.x*1.7)*.022,sin(wc.x*1.3)*.018));vec3 R=reflect(V,N);
    float az=mod(atan(R.x,-R.z)-2.264+3.14159,6.28318)-3.14159,el=asin(clamp(R.y,-1.,1.));vec3 sk=texture2D(skyT,vec2(clamp(skyMu+az/3.14159,.004,.996),clamp(skyHz+max(el,.02)/.62,.01,.93))).rgb*skyTint;
    float tl=.09+.3*step(.45,texture2D(noiT,vec2(az*.35,.2)).r)*texture2D(noiT,vec2(floor(az*9.)*.13,.6)).g;sk=mix(vec3(.2,.21,.22)*ambK,sk,smoothstep(tl-.01,tl+.015,el));
    float fr=.24+.62*pow(1.-abs(dot(V,N)),2.2);outgoingLight=mix(outgoingLight,sk,gl*fr*(1.-lit*step(.05,dot(emissive,vec3(1.)))));}`)};
 glowMats.push(m);BD.sharp();return m})();
BD.roof=(()=>{const t=new THREE.TextureLoader().load('art/tx/broof.jpg');t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;const m=new THREE.MeshLambertMaterial({map:t,vertexColors:true,side:THREE.DoubleSide});
 m.onBeforeCompile=s=>{s.uniforms.snowK=HS.snow;s.fragmentShader='uniform float snowK;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.95,.98),snowK*.85);')};return m})();
/* what each kind is made of. rw: metres per repeat of a floor strip, fl: height of its two floors (one:1 = a single floor), n: windows across,
   band: roof-edge strip and height, g: street-level strip, gh: its height, gw: its repeat, back: plain strip for walls away from the street */
const KD={0:{f:'apt',rw:17.3,fl:6,n:8,b:4,band:'apt_t',bh:1.5,bw:17.3,back:'stu',gm:2.1},
 1:{f:null,band:null,plain:'ware',pw:12,ph:3.6},
 2:{f:null,band:null,plain:'stu',pw:10,ph:2.5,g:'shop',gh:3.4,gw:10,gn:4},
 3:{f:'off',rw:12.4,fl:7.2,n:4,b:2,band:null,g:'lob',gh:4,gw:11,gn:4,back:'lob',gm:3.2},
 4:{f:'bri',rw:15,fl:6.8,n:5,b:5,band:'cor',bh:1.1,bw:15,g:'sf',gh:4.4,gw:15,gn:2,back:'brk',gm:3.2},
 8:{f:'sch',rw:13.2,fl:4,one:1,n:5,b:5,band:'sch_t',bh:1.8,bw:13.2,back:'sch',gm:2.6},
 9:{f:null,band:null,plain:'sid',pw:5,ph:1.85},
 12:{f:'hos',rw:28,fl:7.6,n:8,b:8,band:null,g:'lob',gh:4,gw:11,gn:4,back:'lob',gm:3.2},
 13:{f:null,band:null,plain:'stu',pw:10,ph:2.5,tint:[1,.9,.76]},
 16:{f:null,band:null,plain:'brk',pw:10,ph:2.3}};
// plain surfaces stay clear of their neighbours on the sheet, or far away their colours would bleed in as thin lines
const PLN={stu:1,brk:1,ware:1,sid:1,mkt:1};
const AWN=[[.86,.83,.74],[.08,.42,.45],[.7,.3,.08],[.05,.32,.24],[.62,.1,.1],[.13,.27,.48],[.78,.64,.42],[.16,.16,.17],[.42,.2,.14]];
// small shop buildings come in six looks: tan stucco, painted stucco, red brick, painted brick, dark brick with a stone cornice, old false front
const PAINT=[[.93,.91,.86],[.55,.66,.62],[.42,.53,.64],[.86,.74,.52],[.72,.43,.36],[.5,.56,.42],[.9,.82,.82],[.36,.4,.45]];
function shopLook(o){const h=n=>hrnd(o.q+4100,n),k=[0,1,2,3,4,5,1,2,4,5][h(1)*10|0],p=PAINT[h(2)*8|0];return k===0?{k,c:o.col,w:'stu'}:k===1?{k,c:p,w:'stu',trim:[.95,.94,.9]}:k===2?{k,c:[1,.92,.88],w:'brk',trim:[.86,.8,.68]}:k===3?{k,c:[p[0]*1.25,p[1]*1.3,p[2]*1.32],w:'brk',trim:[.96,.95,.92]}:k===4?{k,c:[.7,.6,.58],w:'brk',trim:[.88,.84,.74],cor:1}:{k,c:p,w:'sid',trim:[.96,.95,.9],cor:1,ff:1}}
function buildBig(A,R,o,ext){
 const LK=o.kd===2?(o.lk||(o.lk=shopLook(o))):null,K=KD[o.kd],H=n=>hrnd(o.q+90000,n),seed=o.q%97*8,col=o.kd===3?[[1,1,1],[.93,.95,1],[1,.95,.87],[.82,.86,.9]][o.q%4]:o.kd===4?[[1,1,1],[.9,.86,.84],[1,1.02,.92],[.78,.74,.74]][o.q%4]:o.kd===0?[[1,1,1],[.88,.95,1],[.94,1,.93],[1,.94,.9]][o.q%4]:LK?LK.c:K.tint||o.col,top=o.top,pt=(o.kd===9?.0:.75),P=o.pts,hi=ext&&st.lv<2;
 const strip=n=>{const s=BS[n],p=PLN[n]?16:2;return[1-(s[0]+s[1]-p)/8192,1-(s[0]+p)/8192]},pc=n=>{const p=BP[n];return[(p[0]+1.5)/1024,1-(p[1]+p[3]-1.5)/8192,(p[0]+p[2]-1.5)/1024,1-(p[1]+1.5)/8192]};
 const quad=(p,n,u,c,k,l)=>{const ux=p[1][0]-p[0][0],uy=p[1][1]-p[0][1],uz=p[1][2]-p[0][2],vx=p[2][0]-p[0][0],vy=p[2][1]-p[0][1],vz=p[2][2]-p[0][2],f=(uy*vz-uz*vy)*n[0]+(uz*vx-ux*vz)*n[1]+(ux*vy-uy*vx)*n[2]<0;
  for(const i of f?[0,2,1,0,3,2]:[0,1,2,0,2,3]){A.p.push(p[i][0],p[i][1],p[i][2]);A.n.push(n[0],n[1],n[2]);A.u.push(u[i][0],u[i][1]);const s=k?(i<2?k[0]:k[1]):1;A.c.push(c[0]*s,c[1]*s,c[2]*s);A.l.push(l?l[i][0]:0,l?l[i][1]:0)}};
 const PL=pc('plain'),CO=pc('conc'),box4=T=>[[T[0],T[1]],[T[2],T[1]],[T[2],T[3]],[T[0],T[3]]],WT=[.9,.89,.86];let street=0,bestW=null,gm_=1e9,gi=-1;
 // a building set back from the road still faces it: its nearest long wall counts as the front
 P.forEach((_,i)=>{const a=P[i],c=P[(i+1)%P.length],L=Math.hypot(c.x-a.x,c.y-a.y);if(L<6)return;const nx=(c.y-a.y)/L,nz=-(c.x-a.x)/L,x=(a.x+c.x)/2+nx*3,z=(a.y+c.y)/2+nz*3;if(hitBuilding(x,z))return;const g=nearD(x,z)-Math.min(L,40)*.35;if(g<gm_){gm_=g;gi=i}});
 P.forEach((_,i)=>{const a=P[i],c=P[(i+1)%P.length],L=Math.hypot(c.x-a.x,c.y-a.y);if(L<.4)return;const nx=(c.y-a.y)/L,nz=-(c.x-a.x)/L,tx=(a.x-c.x)/L,tz=(a.y-c.y)/L,mx=(a.x+c.x)/2,mz=(a.y+c.y)/2,N=[nx,0,nz],gap=roadGap(mx+nx*3,mz+nz*3),st_=(i===gi)||L>3&&gap<17&&!hitBuilding(mx+nx*3,mz+nz*3);if(st_)street++;
  const at=(s,y,e)=>[c.x+tx*s+nx*e,y,c.y+tz*s+nz*e];
  const wq=(s0,s1,y0,y1,e,U,cc,k,l)=>quad([at(s0,y0,e),at(s1,y0,e),at(s1,y1,e),at(s0,y1,e)],N,U,cc,k,l);
  // a stretch of repeating strip; frac picks the part of its height
  const run=(n,rw,s0,s1,y0,y1,cc,k,lc,f0,f1,e)=>{const V=strip(n),va=V[0]+(V[1]-V[0])*(f0||0),vb=V[0]+(V[1]-V[0])*(f1==null?1:f1);wq(s0,s1,y0,y1,e||0,[[s0/rw,va],[s1/rw,va],[s1/rw,vb],[s0/rw,vb]],cc,k,lc)};
  const plain=(n,rw,rh,s0,s1,y0,y1,cc,k)=>{const m=Math.max(1,Math.ceil((y1-y0)/rh-.05));for(let j=0;j<m;j++){const a0=y0+rh*j,b0=Math.min(y1,a0+rh);if(b0-a0<.02)continue;run(n,rw,s0,s1,a0,b0,cc,k?[k[0]+(k[1]-k[0])*j/m,k[0]+(k[1]-k[0])*(j+1)/m]:null,null,0,(b0-a0)/rh)}};
  // something that stands out from the wall: front, top, underside and both ends
  const out=(s0,s1,y0,y1,e0,e1,T,cc,fu,fc)=>{const F=fu||box4(T),f=box4(PL);wq(s0,s1,y0,y1,e1,F,fc||cc);quad([at(s0,y1,e1),at(s1,y1,e1),at(s1,y1,e0),at(s0,y1,e0)],[0,1,0],f,cc);quad([at(s0,y0,e1),at(s1,y0,e1),at(s1,y0,e0),at(s0,y0,e0)],[0,-1,0],f,cc,[.55,.55]);[[s0,-1],[s1,1]].forEach(q=>quad([at(q[0],y0,e0),at(q[0],y0,e1),at(q[0],y1,e1),at(q[0],y1,e0)],[tx*q[1],0,tz*q[1]],f,cc,[.8,.8]))};
  const mod=(n,sm,y,w,h,cc,e,l)=>wq(sm-w/2,sm+w/2,y,y+h,e||.05,box4(pc(n)),cc||[1,1,1],null,l);
  const fit=(rw,b)=>{const u=rw/b,m=Math.max(1,Math.round(L/u));return L/(m*u)*rw},frw=K.f?fit(K.rw,K.b):0,grw=K.gw?fit(K.gw,K.g==='sf'?1:K.g==='shop'?4:8):0;
  const ns=Math.max(1,Math.ceil(L/14));let seg0=1e9;const segs=[];for(let j=0;j<ns;j++){const s0=L*j/ns,s1=L*(j+1)/ns,g=[s0,(s0+s1)/2,s1].map(s=>hAt(c.x+tx*s+nx*.6,c.y+tz*s+nz*.6));segs.push([s0,s1,Math.max(...g)+.05,Math.min(...g)-1.4])}
  const hasBand=!!K.band,bh=hasBand?(top+pt-segs[0][2]<8&&K.f==='apt'?1.1:K.bh):.9;
  segs.forEach(([s0,s1,gy,gl],j)=>{const Gn=K.g==='sf'?'sf'+(o.q+(i>>1))%3:K.g;wq(s0,s1,gl,gy,.02,[[s0/6,CO[1]],[s1/6,CO[1]],[s1/6,CO[3]],[s0/6,CO[3]]].map(u=>[CO[0]+(CO[2]-CO[0])*((u[0]%1+1)%1),u[1]]),[.62,.61,.59]);
   let y=top+pt;if(y-gy<1.6){return}
   // roof edge
   if(hasBand){if(K.band==='cor'&&hi){const V=strip('cor');out(s0-(j?0:.0),s1,y-bh,y,0,.42,PL,col,[[s0/K.bw,V[0]],[s1/K.bw,V[0]],[s1/K.bw,V[1]],[s0/K.bw,V[1]]]);run('brk',10,s0,s1,y-bh,y,col)}else run(K.band,K.band==='apt_t'?frw:K.bw,s0,s1,y-bh,y,col);y-=bh}
   else if(K.f){wq(s0,s1,y-bh,y,.0,box4(PL),[col[0]*.84,col[1]*.83,col[2]*.8],[.8,1]);y-=bh}
   if(hi&&o.kd!==9){const e=K.band==='cor'?.42:.14;out(s0,s1,top+pt,top+pt+.1,-.42,e+.04,PL,K.f==='apt'?WT:[.62,.62,.62])}
   if(ext&&o.kd!==9)quad([at(s0,top-.05,-.4),at(s1,top-.05,-.4),at(s1,top+pt,-.4),at(s0,top+pt,-.4)],[-nx,0,-nz],box4(CO),[.6,.6,.58]);
   // floors, counted down from the roof
   let fi=0;if(K.f){const two=K.one?1:2,F1=K.fl/two,L_=(n,y0f,y1f)=>[[s0/frw*K.n+seed,y0f],[s1/frw*K.n+seed,y0f],[s1/frw*K.n+seed,y1f],[s0/frw*K.n+seed,y1f]].map(q=>[q[0],q[1]]);
    const low=y-gy;let guard=0;while(y-F1>=gy+K.gm&&guard++<70){const n=y-K.fl>=gy+K.gm?two:1,h=F1*n;run(K.f,frw,s0,s1,y-h,y,col,null,[[s0/frw*K.n+seed,-(fi+n)+60],[s1/frw*K.n+seed,-(fi+n)+60],[s1/frw*K.n+seed,-fi+60],[s0/frw*K.n+seed,-fi+60]],n<two?.5:0,1);
     if(hi&&y-gy<34){if(K.f==='off')for(let q=0;q<n;q++)out(s0,s1,y-F1*q-F1*.02-.12,y-F1*q+.02,0,.16,PL,[col[0]*.8,col[1]*.79,col[2]*.76]);if(K.f==='hos')out(s0,s1,y-.14,y,0,.14,PL,[.86,.78,.62]);
      if(K.f==='sch')out(s0,s1,y-.16,y,0,.1,PL,[.86,.72,.56]);
      if(K.f==='apt')balc(s0,s1,y,n,F1)}
     y-=h;fi+=n}}
   function balc(s0,s1,y,n,F){const T=pc('rail');for(let r=Math.floor(s0/frw);r<=s1/frw;r++)[.171,.393,.613,.825].forEach(q=>{const m=(r+q)*frw,w=.074*frw;if(m-w<s0||m-w>=s1||m+w>L)return;for(let k=0;k<n;k++){const yb=y-F*k-F*.83,yt=yb+1.08,e=1.15;out(m-w,m+w,yb-.16,yb,0,e+.05,PL,[.72,.7,.67]);wq(m-w,m+w,yb,yt,e,box4(T),[.5,.5,.5]);[[m-w,-1],[m+w,1]].forEach(z=>quad([at(z[0],yb,0),at(z[0],yb,e),at(z[0],yt,e),at(z[0],yt,0)],[tx*z[1],0,tz*z[1]],[[T[0],T[1]],[T[0]+(T[2]-T[0])*.45,T[1]],[T[0]+(T[2]-T[0])*.45,T[3]],[T[0],T[3]]],[.45,.45,.45]))}})}
   // street level
   const r=y-gy,G=(Gn&&(st_||K.back===Gn))?Gn:null,lg=e=>[[s0/grw*K.gn+seed,e],[s1/grw*K.gn+seed,e],[s1/grw*K.gn+seed,e+.9],[s0/grw*K.gn+seed,e+.9]];
   if(G){const gh=r<K.gh*1.18?r:K.gh;run(G,grw,s0,s1,gy,gy+gh,K.g==='sf'?[1,1,1]:col,[.86,1],lg(900));if(gh<r)plain(K.f==='bri'?'brk':K.f?'stu':LK?LK.w:K.plain,LK&&LK.w==='sid'?5:10,LK&&LK.w==='sid'?1.85:2.4,s0,s1,gy+gh,y,K.f==='off'?[col[0]*.92,col[1]*.95,col[2]*1.02]:col);
    if(hi&&st_){if(G==='shop')shops(s0,s1,gy,gh,y);else if(K.g==='sf')fronts(s0,s1,gy,gh);else if(G==='lob'&&j===(ns>>1))out(Math.max(s0,(s0+s1)/2-2.6),Math.min(s1,(s0+s1)/2+2.6),gy+gh*.8,gy+gh*.8+.35,0,2,PL,[.35,.36,.38])}}
   else if(K.f==='apt')run('apt',frw,s0,s1,gy,y,col,[.84,1],[[s0/frw*K.n+seed,1],[s1/frw*K.n+seed,1],[s1/frw*K.n+seed,1.9],[s0/frw*K.n+seed,1.9]],.5-.5*Math.min(1,r/3)*0,.5+.5*0+.5);
   else if(K.f==='sch')run('sch',frw,s0,s1,gy,y,col,[.84,1],[[s0/frw*K.n+seed,1],[s1/frw*K.n+seed,1],[s1/frw*K.n+seed,1.9],[s0/frw*K.n+seed,1.9]]);
   else{const n=K.f?K.back:LK?LK.w:K.plain;plain(n,K.f?10:K.pw,K.f?2.4:K.ph,s0,s1,gy,y,col,[.84,1])}
   // coloured fascia on the supermarket
   if(o.kd===13&&st_)run('mkt',14,s0,s1,Math.max(gy+3.6,y-2.4),y,[1,1,1],null,null,0,1,.08);
   if(o.kd===2&&hi&&st_){const T=LK.trim||WT;out(s0,s1,y-.35,y-.1,0,.22,PL,T);
    if(LK.cor){out(s0,s1,y-.1,y+.22,0,.5,PL,T);for(let q=Math.ceil(s0/1.1)*1.1;q<s1-.2;q+=1.1)out(q,q+.22,y-.62,y-.1,0,.34,PL,[T[0]*.9,T[1]*.9,T[2]*.88])}
    if(LK.w==='brk'&&y-gy>3)for(let q=Math.ceil((s0+.01)/5)*5;q<=s1;q+=5){const m=Math.min(L-.35,Math.max(.35,q));out(m-.3,m+.3,gy,y-.35,0,.16,PL,[LK.c[0]*.82,LK.c[1]*.7,LK.c[2]*.64])}}});
  // old main-street fronts rise above the roof in the middle
  if(LK&&LK.cor&&hi&&(i===gi||gap<17&&L>8)&&L>7&&roadGap(mx+nx*3,mz+nz*3)<30){const m=L/2,w=Math.min(5.5,L*.36),y=top+pt,T=LK.trim,b=LK.ff?1.5:1;const V=strip(LK.w);out(m-w,m+w,y,y+b,-.3,.12,PL,LK.c,[[0,V[0]],[w*2/10,V[0]],[w*2/10,V[0]+(V[1]-V[0])*b/2.4],[0,V[0]+(V[1]-V[0])*b/2.4]]);out(m-w-.15,m+w+.15,y+b,y+b+.28,-.4,.42,PL,T);if(LK.ff){out(m-w*.55,m+w*.55,y+b+.28,y+b+1.1,-.3,.12,PL,LK.c);out(m-w*.55-.12,m+w*.55+.12,y+b+1.1,y+b+1.34,-.4,.4,PL,T)}}
  // one striped or plain awning and a sign over most shops
  function shops(s0,s1,gy,gh,y){const u=grw/4;for(let k=Math.ceil(s0/u-.01);(k+1)*u<=s1+.01;k++){const h1=H(k*3+i*41);if(h1<.8)awn(k*u+.12,(k+1)*u-.12,gy+gh+.55,1.15,.95,AWN[H(k*5+i)*AWN.length|0]);if(k%2===0&&(k+2)*u<=L+.01&&y-gy-gh>1.5&&H(k+i*17)<.72)sign((k+1)*u,gy+gh+.72,Math.min(3.2,u*1.6),.8,k+i*7)}}
  function fronts(s0,s1,gy,gh){for(let k=Math.ceil(s0/grw*2-.01);(k+1)*grw/2<=s1+.01;k++){const m=(k+.5)*grw/2,w=Math.min(3,grw*.34);if(H(k+i*17)<.7)sign(m-(k%2?grw*.09:0),gy+gh*.845,w,gh*.13,k+i*7,.2);if(H(k*3+i*41)<.4)awn(m-grw*.2,m+grw*.18,gy+gh*.82,1.25,1,AWN[H(k*5+i)*AWN.length|0])}}
  function awn(a,b,y,h,e,c){const f=box4(PL),d=[c[0]*.82,c[1]*.82,c[2]*.82],n=Math.hypot(h,e);quad([at(a,y-h,e),at(b,y-h,e),at(b,y,.05),at(a,y,.05)],[nx*h/n,e/n,nz*h/n],f,c,[.8,.94]);wq(a,b,y-h-.24,y-h,e,f,d);[[a,-1],[b,1]].forEach(z=>quad([at(z[0],y-h,.05),at(z[0],y-h,e),at(z[0],y,.06),at(z[0],y,.05)],[tx*z[1],0,tz*z[1]],f,d))}
  function sign(m,y,w,h,k,e){if(o.named)return;const p=BP.signs,n=H(k+500)*16|0,x=n%4*256,yy=p[1]+(n>>2)*64;out(m-w/2,m+w/2,y,y+h,0,(e||.0)+.16,PL,[.25,.25,.26],[[(x+1)/1024,1-(yy+63)/8192],[(x+255)/1024,1-(yy+63)/8192],[(x+255)/1024,1-(yy+1)/8192],[(x+1)/1024,1-(yy+1)/8192]],[1,1,1])}
  if(!bestW||(st_&&!bestW.st)||(st_===bestW.st&&L>bestW.L))bestW={L,st:st_,mod,out,at,c,tx,tz,nx,nz,i,WT};
  // loading doors, garage doors, church windows and back doors
  const G0=s=>hAt(c.x+tx*s+nx*.6,c.y+tz*s+nz*.6);
  if(o.kd===1&&L>16&&(st_||H(i)<.5)){const n=Math.min(12,L/7|0);for(let k=0;k<n;k++){if(H(k+i*9)<.22)continue;const s=L*(k+.5)/n,y=Math.max(G0(s-1.8),G0(s+1.8))+.05,h=Math.min(4.2,top-y-.8);if(h<2.2)continue;mod('wdoor',s,y,3.4,h,[1,1,1],.06);if(hi){out(s-1.95,s-1.75,y,y+h+.2,0,.18,PL,[.75,.62,.14]);out(s+1.75,s+1.95,y,y+h+.2,0,.18,PL,[.75,.62,.14]);out(s-1.95,s+1.95,y+h,y+h+.2,0,.5,PL,[.5,.52,.54])}}}
  if(o.kd===16&&st_){const n=Math.min(5,(L-3)/4.4|0);for(let k=0;k<n;k++){const s=L/2+(k-(n-1)/2)*4.4,y=G0(s)+.05;mod('fdoor',s,y,3.7,Math.min(4,top-y-.6),[1,1,1],.06)}}
  if(o.kd===9&&L>5){const n=Math.max(1,L/4.2|0);for(let k=0;k<n;k++){const s=L*(k+.5)/n,y=G0(s)+1,h=Math.min(3.6,top-y-.6);if(h>1.6)mod('cwin',s,y,h*.44,h,[1,1,1],.05,[[k+seed,20],[k+seed,20],[k+seed,20.9],[k+seed,20.9]])}}
  if((o.kd===2||o.kd===4)&&!st_&&L>7){const s=L*(.3+.4*H(i+3)),y=G0(s)+.05;mod('pdoor',s,y,1.05,2.5,[1,1,1],.05)}});
 // the main way in
 if(bestW&&ext){const w=bestW,s=w.L/2,y=hAt(w.c.x+w.tx*s+w.nx*.8,w.c.y+w.tz*s+w.nz*.8)+.06;const m=(n,ww,h,e)=>{if(w.L>ww+.6&&top-y>h)w.mod(n,s,y,ww,h,[1,1,1],e||.09)};
  if(o.kd===13&&!o.named){m('mdoor',9,3.6);if(hi&&w.L>10)w.out(s-5,s+5,y+3.6,y+3.95,0,2.2,PL,[.5,.12,.1])}
  if(o.kd===8)m('sdoor',2.9,4.6,.14);if(o.kd===9)m('cdoor',2.3,4.2,.1);
  if(o.kd===12&&w.L>12){m('hdoor',11,3.9,.12);if(hi)w.out(s-5,s+5,y+2.95,y+3.3,0,3.2,PL,[.8,.8,.8])}
  if(o.kd===0&&w.L>4){m('pdoor',1.1,2.3,.08);if(hi)w.out(s-1.3,s+1.3,y+2.4,y+2.58,0,1.4,PL,WT)}}
 // roof
 const rc=[[.92,.92,.9],[.95,.95,.95],[.62,.62,.62],[.56,.55,.54],[.3,.3,.31]][o.kd]||[.7,.7,.7];THREE.ShapeUtils.triangulateShape(P,[]).forEach(f=>[f[0],f[2],f[1]].forEach(k=>{R.p.push(P[k].x,top,P[k].y);R.n.push(0,1,0);R.u.push(P[k].x/7,P[k].y/7);R.c.push(...rc)}));
 if(ext&&o.kd!==9){let x1=1e9,x2=-1e9,z1=1e9,z2=-1e9;P.forEach(v=>{x1=Math.min(x1,v.x);x2=Math.max(x2,v.x);z1=Math.min(z1,v.y);z2=Math.max(z2,v.y)});const ar=Math.abs(THREE.ShapeUtils.area(P)),n=clamp(ar/380|0,ar>140?1:0,st.lv?3:7),l0=P[0],l1=P[1],an=Math.atan2(l1.y-l0.y,l1.x-l0.x),cs=Math.cos(an),sn=Math.sin(an);
  const unit=(x,z,w,d,h,T,S,c)=>{const p=(a,b,y)=>[x+cs*a*w/2-sn*b*d/2,y,z+sn*a*w/2+cs*b*d/2],y=top,Y=top+h;quad([p(-1,-1,Y),p(1,-1,Y),p(1,1,Y),p(-1,1,Y)],[0,1,0],box4(T),c);[[-1,-1,1,-1,0,-1],[1,-1,1,1,1,0],[1,1,-1,1,0,1],[-1,1,-1,-1,-1,0]].forEach(e=>quad([p(e[0],e[1],y),p(e[2],e[3],y),p(e[2],e[3],Y),p(e[0],e[1],Y)],[cs*e[4]-sn*e[5],0,sn*e[4]+cs*e[5]],box4(S),c,[.75,1]))};
  const ok=(x,z,m)=>[[m,0],[-m,0],[0,m],[0,-m],[0,0]].every(q=>inPoly(P,x+q[0],z+q[1]));
  if(o.h>16&&ok(o.x,o.z,5))unit(o.x,o.z,8,5.5,3.4,CO,PL,o.kd===4?[.5,.3,.25]:[.68,.68,.67]);
  for(let k=0,t=0;k<n&&t<40;t++){const x=x1+(x2-x1)*H(700+t*2),z=z1+(z2-z1)*H(701+t*2);if(!ok(x,z,2.6)||(o.h>16&&Math.hypot(x-o.x,z-o.z)<8))continue;k++;const big=H(800+t)<.55;big?unit(x,z,2.9,1.8,1.5,pc('act'),pc('acs2'),[1,1,1]):unit(x,z,1.4,1.2,1.7,CO,pc('acs'),[1,1,1])}}}
// metres to the closest street, looking up to three blocks away
function nearD(x,z){let b=400;const cx=Math.floor(x/SGC),cz=Math.floor(z/SGC);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const l=SG.get((cx+i)+','+(cz+j));if(l)for(const s of l){if(s.k===2)continue;const t=clamp(((x-s.x1)*(s.x2-s.x1)+(z-s.z1)*(s.z2-s.z1))/(s.len*s.len),0,1),d=Math.hypot(x-(s.x1+(s.x2-s.x1)*t),z-(s.z1+(s.z2-s.z1)*t));if(d<b)b=d}}return b}
function bigMesh(A,m){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(A.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(A.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(A.u,2));g.setAttribute('color',new THREE.Float32BufferAttribute(A.c,3));if(A.l)g.setAttribute('lw',new THREE.Float32BufferAttribute(A.l,2));g.computeBoundingSphere();/* once the chip has the walls, the copy kept here is dropped */for(const k in g.attributes)g.attributes[k].onUpload(dropArr);const o=new THREE.Mesh(g,m);o.castShadow=o.receiveShadow=true;return o}
EXT.loaded.push(()=>{BL.forEach(o=>{if(!KD[o.kd])return;const k=Math.floor(o.x/BD.N)+','+Math.floor(o.z/BD.N);(BD.cells.get(k)||BD.cells.set(k,[]).get(k)).push(o)});BD.ready=true;
 // paving around shops, offices and warehouses instead of lawn
 const t=shared.yardT.value;if(t){const Y=t.image.data;BL.forEach(o=>{if(![1,2,3,4,12,13,16].includes(o.kd))return;const R=o.kd===1?14:11,px=v=>v/S+W/2,pz=v=>v/S+HO;let x1=1e9,x2=-1e9,z1=1e9,z2=-1e9;o.pts.forEach(v=>{x1=Math.min(x1,v.x);x2=Math.max(x2,v.x);z1=Math.min(z1,v.y);z2=Math.max(z2,v.y)});
  for(let y=Math.max(0,Math.floor(pz(z1-R)));y<=pz(z2+R)&&y<H;y++)for(let x=Math.max(0,Math.floor(px(x1-R)));x<=px(x2+R)&&x<W;x++){const X=(x-W/2)*S,Z=(y-HO)*S;const kq=(y*W+x)*2+1;if(Y[kq]===255)continue;let d=1e9;for(let i=0,j=o.pts.length-1;i<o.pts.length;j=i++){const a=o.pts[j],b=o.pts[i],l2=(b.x-a.x)**2+(b.y-a.y)**2||1,u=clamp(((X-a.x)*(b.x-a.x)+(Z-a.y)*(b.y-a.y))/l2,0,1);const ex=X-a.x-(b.x-a.x)*u,ez=Z-a.y-(b.y-a.y)*u,dd=ex*ex+ez*ez;if(dd<d)d=dd}d=Math.sqrt(d);if(d>R-1.6&&inPoly(o.pts,X,Z))d=0;const v=255*clamp((R-d)/3+.5,0,1),k=(y*W+x)*2+1;if(v>Y[k])Y[k]=v}});t.needsUpdate=true}});
function wantBig(x,z){BD.cx=x;BD.cz=z;BD.q=[];const R=[430,340,240,170][st.lv],s=BD.N,k=Math.ceil(R/s),cx=Math.floor(x/s),cz=Math.floor(z/s),dist=(a,b)=>Math.hypot((a+.5)*s-x,(b+.5)*s-z);
 BD.near.forEach((m,key)=>{const q=key.split(',').map(Number);if(dist(q[0],q[1])>R+s*1.2||(m.lv<3)!==(st.lv<3)){scene.remove(m.g);m.g.traverse(e=>e.geometry&&e.geometry.dispose());BD.near.delete(key)}});
 for(let i=-k;i<=k;i++)for(let j=-k;j<=k;j++){const key=(cx+i)+','+(cz+j),d=dist(cx+i,cz+j);if(d<R+s*.6&&BD.cells.has(key)&&!BD.near.has(key))BD.q.push([d,key])}BD.q.sort((a,b)=>a[0]-b[0]);if(BD.job&&!BD.q.some(e=>e[1]===BD.job.key))BD.job=null}
function bigWork(ms){const t=performance.now(),ok=()=>performance.now()-t<ms;while(ok()){let J=BD.job;if(!J){const e=BD.q.shift();if(!e)return;if(BD.near.has(e[1]))continue;J=BD.job={key:e[1],l:BD.cells.get(e[1]),i:0,A:{p:[],n:[],u:[],c:[],l:[]},R:{p:[],n:[],u:[],c:[]}}}
  while(J.i<J.l.length){if(!ok())return;buildBig(J.A,J.R,J.l[J.i++],st.lv<3)}if(!ok())return;BD.job=null;const g=new THREE.Group();g.add(bigMesh(J.A,BD.mat),bigMesh(J.R,BD.roof));scene.add(g);BD.near.set(J.key,{g,lv:st.lv});shAt=null}}
EXT.step.push(()=>{if(!BD.ready)return;const x=camera.position.x,z=camera.position.z,d=Math.hypot(x-BD.cx,z-BD.cz);if(d>45||BD.lv!==st.lv){BD.lv=st.lv;wantBig(x,z);if(d>300&&playing)bigWork(90)}if(BD.q.length||BD.job)bigWork(3.5);if(!BD.hi)BD.sharp()});
