'use strict';
/* Real-looking houses. Every house keeps its true Tacoma spot, size and roof colour (read from the satellite photos);
   the shape is built to fit: craftsman bungalows, foursquares, Victorians and Tudors in the older neighbourhoods,
   ramblers and two-storey homes with garages farther out. Fronts face their street. */
const HS={near:new Map(),far:new Map(),cn:new Map(),cf:new Map(),q:[],N:120,F:240,cx:1e9,cz:1e9,roof:null,mat:null,ready:false,snow:{value:0}};
fetch('roofs.json').then(r=>r.json()).then(j=>{HS.roof=j}).catch(()=>{});
HS.mat=(()=>{const L=new THREE.TextureLoader(),t=L.load('art/tx/houses.jpg'),e=L.load('art/tx/houses_e.jpg');[t,e].forEach(x=>{x.wrapS=THREE.RepeatWrapping;x.anisotropy=8});HS.sharp=()=>{if(HS.hi||!(window.FL&&FL.sharp)||st.lv>1||renderer.capabilities.maxTextureSize<8192)return;HS.hi=1;const im=new Image();im.src='art/tx/houses_hi.jpg';FL.pic(im,t)};
 const m=new THREE.MeshLambertMaterial({map:t,vertexColors:true,side:THREE.DoubleSide,color:0xf2f2f2,emissive:0xffffff,emissiveMap:e,emissiveIntensity:0});m.dim=.95;m.color.setScalar(1.16);
 // only windows marked as lit (full red) glow; the rest stay dark at night
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,{snowK:HS.snow,skyT:skyU.map,skyMu:skyU.mu,skyHz:skyU.hz,skyTint:skyU.tint,ambK:shared.amb,noiT:shared.detail});
  s.vertexShader='varying vec3 vWP,vWN;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vWP=position;vWN=normal;');
  s.fragmentShader='uniform float snowK,skyMu,skyHz;uniform sampler2D skyT,noiT;uniform vec3 skyTint,ambK;varying vec3 vWP,vWN;\n'+s.fragmentShader
  .replace('#include <color_fragment>',`#include <color_fragment>
   if(vUv.y>.25){float a1=texture2D(noiT,vec2(vWP.x+vWP.z,vWP.y)*.021).r,a2=texture2D(noiT,vec2(vWP.x-vWP.z*.7,vWP.y*.35)*.13).g;diffuseColor.rgb*=.86+.2*a1+.1*a2;} // sun-bleached and rain-streaked, never one flat colour
   if(snowK>.5&&vUv.y>.375&&vUv.y<.5)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.95,.98),.82);`)
  .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n float litW=step(.992,vColor.r);totalEmissiveRadiance*=litW*(1.12-1.0*smoothstep(.2,.55,dot(diffuseColor.rgb,vec3(.33))))*(.62+.5*texture2D(noiT,vec2(vWP.x+vWP.z,vWP.y)*.11).r)*vec3(1.,.93,.82);')
  // window glass mirrors the sky and the dark line of trees across the street
  .replace('#include <envmap_fragment>',`#include <envmap_fragment>
   if(vUv.y<.25){float gl=texture2D(emissiveMap,vUv).r;if(gl>.05){vec3 V=normalize(vWP-cameraPosition),N=normalize(vWN);if(dot(V,N)>0.)N=-N;N=normalize(N+vec3(sin(vWP.y*2.1+vWP.x)*.012,sin(vWP.x*1.7+vWP.z*1.3)*.02,0.));vec3 R=reflect(V,N);
    float az=mod(atan(R.x,-R.z)-2.264+3.14159,6.28318)-3.14159,el=asin(clamp(R.y,-1.,1.));vec3 sk=texture2D(skyT,vec2(clamp(skyMu+az/3.14159,.004,.996),clamp(skyHz+max(el,.02)/.62,.01,.93))).rgb*skyTint;
    float tl=.07+.16*texture2D(noiT,vec2(az*.9,.3)).r+.05*texture2D(noiT,vec2(az*5.,.7)).g;sk=mix(vec3(.16,.19,.15)*ambK,sk,smoothstep(tl-.015,tl+.02,el));
    float fr=.3+.62*pow(1.-abs(dot(V,N)),2.5);outgoingLight=mix(outgoingLight,sk,gl*fr*(1.-litW*step(.05,dot(emissive,vec3(1.)))));}}`)};glowMats.push(m);HS.sharp();return m})();
// driveways and front walks lie on the lawn, so they are pulled forward a touch or the ground would cover them
HS.yard=new THREE.MeshLambertMaterial({map:HS.mat.map,vertexColors:true,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6});
const hrnd=(k,n)=>{let h=Math.imul(k+1,374761393)^Math.imul(n+7,668265263);h=Math.imul(h^(h>>>15),2246822519);h=Math.imul(h^(h>>>13),3266489917);return((h^(h>>>16))>>>0)/4294967296};
const LAP=0,SHAKE=1,BRICK=2,STUCCO=3,SHING=4,TIMBER=5;
const PT=(x,y,w,h)=>[(x+1)/512,1-(y+h-1)/4096,(x+w-1)/512,1-(y+1)/4096];
const WIN=[PT(0,3072,128,256),PT(128,3072,128,256),PT(256,3072,128,256),PT(384,3072,128,256)],DOOR=[PT(0,3328,128,256),PT(128,3328,128,256),PT(256,3328,128,256),PT(384,3328,128,256)],LEAD=PT(0,3584,128,256),ARCH=PT(128,3584,128,256),BIGW=PT(256,3584,256,256),GAR=PT(0,3840,256,256),MDOOR=PT(256,3840,128,256),PLAIN=PT(410,3850,70,90),CONC=PT(392,3974,112,112);
const WALLC=[[.95,.94,.9],[.95,.94,.9],[.86,.85,.79],[.66,.69,.7],[.5,.55,.58],[.55,.62,.51],[.36,.46,.57],[.82,.74,.58],[.88,.8,.56],[.52,.26,.22],[.35,.38,.41],[.6,.5,.41],[.72,.78,.8],[.4,.47,.38],[.78,.77,.74]],TRIM=[[.97,.96,.93],[.97,.96,.93],[.9,.87,.78],[.3,.26,.22]];

/* one house, written into the arrays of A; lo = far version */
function buildHouse(A,o,lo){
 const L=o.L||(o.L=layoutHouse(o)),{W,D,f,r,y0,fl,kind,hh}=L,H=n=>hrnd(o.k,n),wc=L.wc,tc=L.tc,rc=L.rc,ws=L.ws,k=lo?.985:1,dy=lo?-.12:0;
 const V=(x,y,z,n,u,v,c,s)=>{const X=x*k,Z=z*k;A.p.push(o.x+r[0]*X+f[0]*Z,y+dy,o.z+r[1]*X+f[1]*Z);A.n.push(r[0]*n[0]+f[0]*n[2],n[1],r[1]*n[0]+f[1]*n[2]);A.u.push(u,v);A.c.push(c[0]*s,c[1]*s,c[2]*s)};
 const quad=(P,n,U,c,s0,s1)=>{const q=[0,1,2,0,2,3];for(const i of q)V(P[i][0],P[i][1],P[i][2],n,U[i][0],U[i][1],c,i<2?(s0==null?1:s0):(s1==null?1:s1))};
 const tri=(P,n,U,c)=>{for(let i=0;i<3;i++)V(P[i][0],P[i][1],P[i][2],n,U[i][0],U[i][1],c,1)};
 const sv=(st,y)=>(7-st+clamp(y/8,.004,.996))/8,rect=T=>[[T[0],T[1]],[T[2],T[1]],[T[2],T[3]],[T[0],T[3]]];
 // a wall patch: faces 0 front, 1 right, 2 back, 3 left; a runs left to right as seen from outside
 const at=(F,B,a,y,out)=>F===0?[a,y,B.z1+out]:F===2?[-a,y,B.z0-out]:F===1?[B.x1+out,y,-a]:[B.x0-out,y,a],NN=[[0,0,1],[1,0,0],[0,0,-1],[-1,0,0]];
 const span=(F,B)=>F===0?[B.x0,B.x1]:F===2?[-B.x1,-B.x0]:F===1?[-B.z1,-B.z0]:[B.z0,B.z1];
 const wall=(F,B,yb,yt,st,c,sh)=>{const [a0,a1]=span(F,B);const s=sh||1,part=(y,Y,p,q)=>quad([at(F,B,a0,y,0),at(F,B,a1,y,0),at(F,B,a1,Y,0),at(F,B,a0,Y,0)],NN[F],[[a0/8,sv(st,y-fl+.5)],[a1/8,sv(st,y-fl+.5)],[a1/8,sv(st,Y-fl+.5)],[a0/8,sv(st,Y-fl+.5)]],c,s*p,s*q);
  if(lo||yt-yb<1.9){part(yb,yt,.8,.94);return}part(yb,yb+.55,.72,.97);part(yb+.55,yt-.7,.97,1);part(yt-.7,yt,1,.7);
  if((st===LAP||st===SHAKE)&&a1-a0>1.5)[a0+.075,a1-.075].forEach(a=>{const p=(d,y)=>at(F,B,a+d,y,.03);quad([p(-.075,yb),p(.075,yb),p(.075,yt),p(-.075,yt)],NN[F],rect(PLAIN),tc,.8,.8)})};// corner boards
 const box4=(B,yb,yt,st,c,sh)=>[0,1,2,3].forEach(F=>wall(F,B,yb,yt,st,c,sh));
 const bx=(x0,x1,ya,yb,z0,z1,c,T,all)=>{T=rect(T||PLAIN);quad([[x0,ya,z1],[x1,ya,z1],[x1,yb,z1],[x0,yb,z1]],NN[0],T,c);quad([[x1,ya,z1],[x1,ya,z0],[x1,yb,z0],[x1,yb,z1]],NN[1],T,c,.9,.9);quad([[x0,ya,z0],[x0,ya,z1],[x0,yb,z1],[x0,yb,z0]],NN[3],T,c,.9,.9);quad([[x0,yb,z1],[x1,yb,z1],[x1,yb,z0],[x0,yb,z0]],[0,1,0],T,c);if(all)quad([[x1,ya,z0],[x0,ya,z0],[x0,yb,z0],[x1,yb,z0]],NN[2],T,c)};
 // something flat on a wall, standing a little proud with painted edges
 let wn=0;const put=(F,B,a,y,w,h,T,c,d)=>{d=d||.07;const e=lo?.05:d,p=(q,yy,ot)=>at(F,B,a+q*w/2,yy,ot);quad([p(-1,y,e),p(1,y,e),p(1,y+h,e),p(-1,y+h,e)],NN[F],rect(T),c);if(lo)return;const T0=rect(PLAIN);quad([p(-1,y+h,e),p(1,y+h,e),p(1,y+h,0),p(-1,y+h,0)],[0,1,0],T0,tc);[-1,1].forEach(q=>{const s=NN[(F+(q>0?1:3))%4];quad([p(q,y,e),p(q,y,0),p(q,y+h,0),p(q,y+h,e)],s,T0,tc,.8,.8)})};
 const win=(F,B,a,y,w,h,T)=>{const lit=H(200+wn++)<.42;put(F,B,a,y,w||1.05,h||1.45,T||L.wt,lit?[1,1,1]:[.965,.97,1])};
 const row=(F,B,y,skip,w,h)=>{const [a0,a1]=span(F,B),len=a1-a0,n=Math.max(1,Math.floor((len-.6)/(lo?4.2:3.1)));for(let i=0;i<n;i++){const a=a0+len*(i+.5)/n;if(skip&&a>skip[0]-.5&&a<skip[1]+.5)continue;if(len>1.8)win(F,B,a,y,w,h)}};
 const RU=(a,s)=>[a/8,sv(SHING,s)];
 // gable roof over box B; ax 'x' = ridge runs side to side, 'z' = ridge runs front to back
 const gable=(B,y,rise,ax,ov,gs,gc,open)=>{const X=ax==='x',h0=X?B.z0:B.x0,h1=X?B.z1:B.x1,m=(h0+h1)/2,hf=(h1-h0)/2,l0=(X?B.x0:B.z0)-ov*.7,l1=(X?B.x1:B.z1)+ov*.7,sl=rise/hf,yo=y-sl*ov,yr=y+rise,sL=Math.hypot(hf+ov,rise+sl*ov),nl=Math.hypot(1,sl),P=(h,yy,l)=>X?[l,yy,h]:[h,yy,l],t=lo?0:.16;
  [-1,1].forEach(q=>{const e=m+q*(hf+ov),n=X?[0,1/nl,q*sl/nl]:[q*sl/nl,1/nl,0];quad([P(e,yo+t,l0),P(e,yo+t,l1),P(m,yr+t,l1),P(m,yr+t,l0)],n,[RU(l0,0),RU(l1,0),RU(l1,sL),RU(l0,sL)],rc,.93,1);
   if(!lo){quad([P(e,yo-.08,l0),P(e,yo-.08,l1),P(e,yo+t,l1),P(e,yo+t,l0)],X?[0,0,q]:[q,0,0],rect(PLAIN),tc);// gutter board, then the rake boards at both ends
    [l0,l1].forEach((l,i)=>quad([P(e,yo-.1,l),P(m,yr-.1,l),P(m,yr+t,l),P(e,yo+t,l)],X?[i?1:-1,0,0]:[0,0,i?1:-1],rect(PLAIN),tc))}});
  [[X?B.x0:B.z0,-1],[X?B.x1:B.z1,1]].forEach(([l,q])=>{if(open===q)return;tri([P(h0,y,l),P(h1,y,l),P(m,yr,l)],X?[q,0,0]:[0,0,q],[[h0/8,sv(gs,0)],[h1/8,sv(gs,0)],[m/8,sv(gs,rise)]],gc)})};
 const hip=(B,y,rise,ov)=>{const x0=B.x0-ov,x1=B.x1+ov,z0=B.z0-ov,z1=B.z1+ov,w=x1-x0,d=z1-z0,s=Math.min(w,d)/2,yo=y-.12,yr=y+rise,xm=(x0+x1)/2,zm=(z0+z1)/2,ra=w>=d?[x0+s,zm]:[xm,z0+s],rb=w>=d?[x1-s,zm]:[xm,z1-s],sL=Math.hypot(s,rise),g=rise/sL,c=s/sL;
  const Q=(a,b,p,q,n)=>{const len=Math.hypot(b[0]-a[0],b[1]-a[1]),T=(e)=>((e[0]-a[0])*(b[0]-a[0])+(e[1]-a[1])*(b[1]-a[1]))/len;const P=[[a[0],yo,a[1]],[b[0],yo,b[1]],[p[0],yr,p[1]],[q[0],yr,q[1]]];quad(P,n,[RU(0,0),RU(len,0),RU(T(p),sL),RU(T(q),sL)],rc,.93,1)};
  Q([x0,z1],[x1,z1],w>=d?rb:rb,w>=d?ra:rb,[0,c,g]);Q([x1,z0],[x0,z0],ra,w>=d?rb:ra,[0,c,-g]);Q([x1,z1],[x1,z0],w>=d?rb:ra,rb,[g,c,0]);Q([x0,z0],[x0,z1],w>=d?ra:rb,ra,[-g,c,0]);
  if(!lo){const T=rect(PLAIN);[[[x0,z1],[x1,z1],0],[[x1,z1],[x1,z0],1],[[x1,z0],[x0,z0],2],[[x0,z0],[x0,z1],3]].forEach(e=>quad([[e[0][0],yo-.2,e[0][1]],[e[1][0],yo-.2,e[1][1]],[e[1][0],yo,e[1][1]],[e[0][0],yo,e[0][1]]],NN[e[2]],T,tc));quad([[x0,yo-.2,z0],[x1,yo-.2,z0],[x1,yo-.2,z1],[x0,yo-.2,z1]],[0,-1,0],T,tc,.7,.7)}};
 const dormer=(x,zf,y,w,h,depth,T)=>{const B={x0:x-w/2,x1:x+w/2,z0:zf-depth,z1:zf};[0,1,3].forEach(F=>wall(F,B,y,y+h,SHAKE,wc,.95));win(0,B,x,y+.25,Math.min(w-.35,1.5),h-.35,T);gable(B,y+h,w*.28,'z',.22,SHAKE,wc,-1)};
 const chimney=(x,z,yb,yt)=>{const B={x0:x-.34,x1:x+.34,z0:z-.28,z1:z+.28};box4(B,yb,yt,BRICK,[1,1,1]);bx(B.x0-.06,B.x1+.06,yt,yt+.14,B.z0-.06,B.z1+.06,[.62,.6,.57],CONC,1)};
 // porch: floor, ceiling, posts, rail and steps in front of box B
 const porch=(x0,x1,zw,z1,yc,sty,dx)=>{const cc=[.72,.71,.68];bx(x0,x1,y0,fl,zw,z1,cc,CONC);quad([[x0,yc,zw],[x1,yc,zw],[x1,yc,z1],[x0,yc,z1]],[0,-1,0],rect(PLAIN),tc,.55,.7);
  bx(x0-.05,x1+.05,yc-.22,yc+.02,z1-.2,z1,tc);if(lo){[x0+.25,x1-.25].forEach(x=>bx(x-.13,x+.13,fl,yc,z1-.34,z1-.08,tc));return}
  const n=Math.max(2,Math.round((x1-x0)/3.2)+1),ps=[];for(let i=0;i<n;i++)ps.push(x0+.3+(x1-x0-.6)*i/(n-1));ps.forEach(x=>{if(Math.abs(x-dx)<.75&&n>2)return;if(sty===0){const q=L.pier;const B={x0:x-.3,x1:x+.3,z0:z1-.62,z1:z1-.02};box4(B,y0,fl+.95,q?BRICK:SHAKE,q?[1,1,1]:wc);bx(x-.35,x+.35,fl+.95,fl+1.05,z1-.67,z1+.03,tc,PLAIN,1);const a=.21,b=.14,T=rect(PLAIN),ya=fl+1.05,zc=z1-.32;[[0,1],[1,0],[0,-1],[-1,0]].forEach(e=>{const p=(s,w,y)=>[x+e[0]*w-e[1]*s*w*-1,y,zc+e[1]*w-e[0]*s*w];quad([p(-1,a,ya),p(1,a,ya),p(1,b,yc-.2),p(-1,b,yc-.2)],[e[0],0,e[1]],T,tc)})}else bx(x-.1,x+.1,fl,yc-.2,z1-.3,z1-.1,tc,PLAIN,1)});
  const rail=(a,b)=>{if(b-a<.4)return;bx(a,b,fl+.82,fl+.9,z1-.24,z1-.16,tc);bx(a,b,fl+.1,fl+.16,z1-.24,z1-.16,tc);const T=rect(PLAIN);for(let x=a+.1;x<b;x+=.24)quad([[x,fl+.16,z1-.2],[x+.06,fl+.16,z1-.2],[x+.06,fl+.82,z1-.2],[x,fl+.82,z1-.2]],NN[0],T,tc)};rail(x0+.35,dx-.75);rail(dx+.75,x1-.35);steps(dx,z1,1.5)};
 const steps=(x,z,w)=>{const yb=L.gf,n=clamp(Math.round((fl-yb)/.19),1,6);for(let i=0;i<n;i++)bx(x-w/2,x+w/2,y0,fl-(i+1)*(fl-yb)/(n+.0001)+.02,z+i*.3,z+(i+1)*.3,[.74,.73,.7],CONC)};
 const door=(B,x,T,w,h)=>{put(0,B,x,fl,w||1.15,h||2.25,T||L.dt,[.99,.99,.99],.06)};
const spout=(x,z,ya,yb)=>{if(!lo)bx(x-.045,x+.045,ya,yb,z-.045,z+.045,tc,PLAIN,1)},pipe=(x,y,z)=>{if(!lo)bx(x-.05,x+.05,y-.5,y+.38,z-.05,z+.05,[.4,.4,.41],PLAIN,1)};
 if(!lo&&kind!=='G'&&kind!=='M'){const ht=kind==='F'||kind==='V'?5.5:kind==='S'?5.3:kind==='C'?2.7:2.5,sd=H(31)<.5?-1:1;spout(sd*(W/2+.07),-D/2+.35,y0+.8,fl+ht);spout(-sd*(W/2+.07),-D/2+.35,y0+.8,fl+ht);spout(sd*(W/2+.07),D/2-(kind==='R'?.8:kind==='S'?3.2:2.6),y0+.8,fl+ht);const pS=clamp(D*.2,1.4,3),ry=kind==='R'&&!L.v?[fl+2.55+Math.min(D*.19,2.2),-.25]:kind==='C'&&L.v?[fl+2.75+D*.36,0]:kind==='S'?[fl+5.4+Math.min((D-pS)*.3,3),-pS/2]:null;if(ry){pipe(W*.16,ry[0],ry[1]-.12);pipe(-W*.27,ry[0],ry[1]-.12)}}
 const w2=W/2,d2=D/2,fnd=B=>box4(B,y0,fl,STUCCO,[.66,.65,.62],.9);

 if(kind==='G'){const B={x0:-w2,x1:w2,z0:-d2,z1:d2},h=2.5;fnd(B);box4(B,fl,fl+h,ws,wc);const ax=H(4)<.6?'z':'x';gable(B,fl+h,(ax==='z'?W:D)*.24,ax,.3,ws,wc);if(W>2.6&&!lo||W>3.2)put(0,B,0,fl,Math.min(W-.7,W>5.4?4.9:2.7),2.15,GAR,H(8)<.7?[.985,.98,.96]:tc);else door(B,0);return}
 if(kind==='M'){const B={x0:-w2,x1:w2,z0:-d2,z1:d2-.9},h=hh;fnd(B);box4(B,fl,fl+h,STUCCO,wc);const wx1=B.x0+W*.38;const C={x0:B.x0+.02,x1:wx1,z0:B.z0+1,z1:d2-.1};box4(C,fl,fl+h+.35,LAP,[.66,.42,.25]);bx(B.x0-.35,B.x1+.35,fl+h,fl+h+.28,B.z0-.35,B.z1+.8,[.24,.25,.27],PLAIN,1);const xr=(wx1+B.x1)/2,wr=Math.min(3.4,B.x1-wx1-.6);win(0,B,xr,fl+.5,wr,1.9,BIGW);win(0,B,xr,fl+3.3,wr,1.8,BIGW);door(C,(C.x0+C.x1)/2,MDOOR);win(0,C,(C.x0+C.x1)/2,fl+3.4,1.6,1.6,BIGW);[1,2,3].forEach(F=>[.6,3.4].forEach(y=>row(F,B,fl+y,null,1.8,1.4)));steps((C.x0+C.x1)/2,C.z1,1.8);return}
 if(kind==='C'){// craftsman bungalow
  const pd=clamp(D*.2,1.6,2.4),h=2.75,B={x0:-w2,x1:w2,z0:-d2,z1:d2-pd},full={x0:-w2,x1:w2,z0:-d2,z1:d2},dx=L.dx;fnd(B);box4(B,fl,fl+h,ws,wc);door(B,dx);row(0,B,fl+.85,[dx-.6,dx+.6],1.5,1.4);[1,2,3].forEach(F=>row(F,B,fl+.95));
  if(L.v){// side gable sweeping down over the porch, big dormer in front
   const ri=D*.36;gable(full,fl+h,ri,'x',.55,SHAKE,wc);porch(-w2,w2,B.z1,d2,fl+h-.12,0,dx);const dw=clamp(W*.36,2.2,4.2);dormer(L.sx*.0,d2-D*.22,fl+h+ri*.36,dw,1.35,D*.34);chimney(w2-.9,-D*.12,fl+h,fl+h+ri+.7)}
  else{const ri=W*.27;gable(B,fl+h,ri,'z',.6,SHAKE,wc);const pw=L.pw,px=clamp(dx,-w2+pw/2,w2-pw/2),P={x0:px-pw/2,x1:px+pw/2,z0:B.z1-.4,z1:d2};gable(P,fl+h-.18,pw*.2,'z',.4,SHAKE,wc);porch(P.x0,P.x1,B.z1,d2,fl+h-.16,0,dx);win(0,{...B,z1:B.z1},0,fl+h+ri*.18+(pw>W*.8?ri*.22:0),1.3,1.05);chimney(w2-.5,0,fl,fl+h+ri*.75+.9)}return}
 if(kind==='F'){// foursquare
  const pd=clamp(D*.19,1.6,2.3),h=5.5,B={x0:-w2,x1:w2,z0:-d2,z1:d2-pd},dx=L.dx,ri=Math.min(W,D-pd)*.26;fnd(B);box4(B,fl,fl+h,ws,wc);if(!lo){[0,1,2,3].forEach(F=>{const [a0,a1]=span(F,B);put(F,B,(a0+a1)/2,fl+2.78,a1-a0,.22,PLAIN,tc,.05)})}
  door(B,dx);row(0,B,fl+.75,[dx-.6,dx+.6],1.7,1.55);row(0,B,fl+3.5);[1,2,3].forEach(F=>{row(F,B,fl+.85);row(F,B,fl+3.5)});hip(B,fl+h,ri,.65);dormer(0,B.z1-.4,fl+h+.15,clamp(W*.28,1.7,2.8),1.15,1.8);
  const T=[RU(-w2,0),RU(w2,0),RU(w2,pd),RU(-w2,pd)];quad([[-w2-.25,fl+2.62,d2+.3],[w2+.25,fl+2.62,d2+.3],[w2,fl+3.25,B.z1],[-w2,fl+3.25,B.z1]],[0,.95,.3],T,rc);porch(-w2,w2,B.z1,d2,fl+2.6,L.v?0:1,dx);chimney(-w2+.8,-.5,fl+h,fl+h+ri+.6);return}
 if(kind==='V'){// steep front-gabled Victorian
  const pd=clamp(D*.16,1.4,2),h=5.6,B={x0:-w2,x1:w2,z0:-d2,z1:d2-pd},ri=Math.min(W*.52,4.6),dx=L.sx*(w2-1.15),bw=clamp(W*.42,2,3.2),bc=-L.sx*(w2-bw/2-.45);fnd(B);box4(B,fl,fl+h,ws,wc);gable(B,fl+h,ri,'z',.4,SHAKE,L.gc);
  const C={x0:bc-bw/2,x1:bc+bw/2,z0:B.z1-.2,z1:B.z1+.95};fnd(C);box4(C,fl,fl+2.95,ws,wc);win(0,C,bc,fl+.7,bw-.5,1.7,L.wt);[1,3].forEach(F=>win(F,C,F===1?-(C.z0+C.z1)/2:(C.z0+C.z1)/2,fl+.7,.65,1.7));hip(C,fl+2.95,.45,.18);
  door(B,dx);row(0,B,fl+3.45,null,1,1.65);win(0,B,0,fl+h+ri*.2,.95,1.2);[1,2,3].forEach(F=>{row(F,B,fl+.75,null,1,1.6);row(F,B,fl+3.5,null,1,1.6)});
  const px0=L.sx>0?bc+bw/2:-w2,px1=L.sx>0?w2:bc-bw/2;quad([[px0-.1,fl+2.72,d2+.2],[px1+.1,fl+2.72,d2+.2],[px1,fl+3.2,B.z1],[px0,fl+3.2,B.z1]],[0,.95,.3],[RU(0,0),RU(3,0),RU(3,2),RU(0,2)],rc);porch(px0,px1,B.z1,d2,fl+2.7,1,dx);chimney(0,-D*.2,fl+h,fl+h+ri+.7);return}
 if(kind==='T'){// Tudor: steep roof, front gable with timbers, brick below
  const h=2.9,B={x0:-w2,x1:w2,z0:-d2,z1:d2-1},ri=Math.min(D*.46,4.4),gw=clamp(W*.46,3,5.4),gx=L.sx*(w2-gw/2-.2),C={x0:gx-gw/2,x1:gx+gw/2,z0:0,z1:d2};fnd(B);box4(B,fl,fl+h,BRICK,L.bc);gable(B,fl+h,ri,'x',.3,TIMBER,[1,1,1]);fnd(C);[0,1,3].forEach(F=>wall(F,C,fl,fl+h,BRICK,L.bc));gable(C,fl+h,gw*.72,'z',.28,TIMBER,[1,1,1],-1);win(0,C,gx,fl+.8,Math.min(2.2,gw-1),1.5,LEAD);win(0,C,gx,fl+h+.35,1.1,1.25,LEAD);const dx=gx-L.sx*(gw/2+1);door(B,dx,ARCH,1.3,2.35);if(!lo){bx(dx-.9,dx+.9,fl+2.45,fl+2.6,B.z1,B.z1+.8,[.24,.18,.13])}steps(dx,B.z1,1.5);[0,1,2,3].forEach(F=>row(F,B,fl+.85,F===0?[Math.min(dx-.7,C.x0),Math.max(dx+.7,C.x1)]:null,1.3,1.35));if(!lo){dormer(-L.sx*W*.24,d2-1-D*.12,fl+h+ri*.22,1.6,1.1,D*.22,LEAD)}chimney(-L.sx*(w2-.3),.4,fl,fl+h+ri+.8);return}
 if(kind==='S'){// two storeys, garage wing in front
  const h=5.4,gw=clamp(W*.45,3.4,6),pd=clamp(D*.2,1.4,3),B={x0:-w2,x1:w2,z0:-d2,z1:d2-pd},gx=L.sx*(w2-gw/2),C={x0:gx-gw/2,x1:gx+gw/2,z0:0,z1:d2};fnd(B);box4(B,fl,fl+h,ws,wc);const ri=Math.min((D-pd)*.3,3);gable(B,fl+h,ri,'x',.45,ws,wc);const gh=L.v?2.75:5.2;fnd(C);[0,1,3].forEach(F=>wall(F,C,fl,fl+gh,ws,wc));gable(C,fl+gh,gw*.27,'z',.4,SHAKE,L.gc,-1);put(0,C,gx,L.gf+.05,gw>4.6?4.8:2.7,2.25,GAR,[.985,.98,.96]);if(!L.v)win(0,C,gx,fl+3.35,1.9,1.4,BIGW);
  const dx=gx-L.sx*(gw/2+.95);door(B,dx);if(!lo){bx(dx-1,dx+1,fl+2.6,fl+2.78,B.z1,d2-.4,tc);[-.85,.85].forEach(q=>bx(dx+q-.09,dx+q+.09,L.gf,fl+2.6,d2-.65,d2-.47,tc,PLAIN,1))}steps(dx,B.z1,1.6);const rest=L.sx>0?[B.x0,dx-.8]:[dx+.8,B.x1];if(rest[1]-rest[0]>1.8)win(0,B,(rest[0]+rest[1])/2,fl+.6,Math.min(2.2,rest[1]-rest[0]-.4),1.6,BIGW);
  row(0,B,fl+3.4,L.v?null:[C.x0,C.x1],1.3,1.35);[1,2,3].forEach(F=>{row(F,B,fl+.9,null,1.3,1.3);row(F,B,fl+3.4,null,1.3,1.3)});return}
 // rambler
 const h=2.55,gw=L.gar?clamp(W*.3,3.1,5.4):0,B={x0:-w2,x1:w2,z0:-d2,z1:d2-.5},gx=L.sx*(w2-gw/2),dx=L.gar?gx-L.sx*(gw/2+clamp(W*.12,1,1.8)):L.dx;fnd(B);box4(B,fl,fl+h,ws,wc);
 if(L.v)hip(B,fl+h,Math.min(W,D)*.2,.7);else gable(B,fl+h,Math.min(D*.19,2.2),'x',.6,ws,wc);
 if(gw)put(0,B,gx,L.gf+.05,gw>4.6?4.7:2.6,2.15,GAR,[.985,.98,.96]);door(B,dx);if(L.pier&&!lo){const [a0,a1]=[L.sx>0?-w2:dx+.8,L.sx>0?dx-.8:w2];if(a1-a0>1)quad([[a0,fl-.3,B.z1+.04],[a1,fl-.3,B.z1+.04],[a1,fl+.8,B.z1+.04],[a0,fl+.8,B.z1+.04]],NN[0],[[a0/8,sv(BRICK,0)],[a1/8,sv(BRICK,0)],[a1/8,sv(BRICK,1.1)],[a0/8,sv(BRICK,1.1)]],[1,1,1])}
 const fr=L.sx>0||!gw?[-w2,dx-.8]:[dx+.8,w2],mid=(fr[0]+fr[1])/2,fw=fr[1]-fr[0];if(fw>2.6)win(0,B,fw>6?fr[L.sx>0?1:0]-L.sx*1.7:mid,fl+.7,Math.min(2.7,fw-.7),1.45,BIGW);if(fw>6)win(0,B,(L.sx>0?fr[0]:fr[1])+L.sx*1.5,fl+1,1.5,1.1);if(!gw&&w2-dx>2.4)win(0,B,(dx+w2)/2+.3,fl+.85,1.4,1.25);
 steps(dx,B.z1,1.6);[1,2,3].forEach(F=>row(F,B,fl+1,null,1.3,1.15));if(H(12)<.5)chimney(-L.sx*W*.18,0,fl+h,fl+h+D*.19+.7)}

/* what kind of house stands here, which way it faces and how it is painted */
function layoutHouse(o){const H=n=>hrnd(o.k,n),px=o.x/S+994,py=o.z/S+930,U=[o.c,o.s],Vv=[-o.s,o.c];
 let best=null,bd=1e9;const cx=Math.floor(o.x/SGC),cz=Math.floor(o.z/SGC);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const l=SG.get((cx+i)+','+(cz+j));if(l)for(const s of l){if(s.k===2)continue;const t=clamp(((o.x-s.x1)*(s.x2-s.x1)+(o.z-s.z1)*(s.z2-s.z1))/(s.len*s.len),0,1),X=s.x1+(s.x2-s.x1)*t,Z=s.z1+(s.z2-s.z1)*t,d=Math.hypot(X-o.x,Z-o.z)+(s.nm?0:22)+(t<=0||t>=1?6:0);if(d<bd){bd=d;best=[X-o.x,Z-o.z,HW(s)]}}}
 const garage=o.h<=2.85||o.w*o.d<40;let f=null,W,D,m=-1e9;const go=best&&bd<90?best:[Vv[0],Vv[1],0],gl=Math.hypot(go[0],go[1])||1;[[U,o.d,o.w],[[-U[0],-U[1]],o.d,o.w],[Vv,o.w,o.d],[[-Vv[0],-Vv[1]],o.w,o.d]].forEach(e=>{const q=(e[0][0]*go[0]+e[0][1]*go[1])/gl;if(q>m){m=q;f=e[0];W=e[1];D=e[2]}});
 const r=[f[1],-f[0]],cs=[[-1,-1],[1,-1],[1,1],[-1,1]].map(q=>hAt(o.x+r[0]*q[0]*W/2+f[0]*q[1]*D/2,o.z+r[1]*q[0]*W/2+f[1]*q[1]*D/2)),lo=Math.min(...cs),hi=Math.max(...cs),gf=Math.max(cs[2],cs[3]);
 const old=px>1130&&py>880&&py<1760,R=H(1);let kind;if(garage)kind='G';else if(W<5.2||D<5.2)kind=W<5.2&&D>9&&old?'V':'R';else if(old)kind=R<.42?'C':R<.62?'F':R<.75?'V':R<.86?'T':R<.98?'R':'M';else kind=R<.5?'R':R<.78?'S':R<.9?'C':R<.95?'T':R<.98?'F':'M';
 if((kind==='F'||kind==='V')&&(W>13||W*D>190))kind='S';if(kind==='S'&&W<8.5)kind=W<6.5?'V':'F';if(kind==='T'&&W<7.5)kind='C';if(kind==='C'&&W>15)kind='R';if(kind==='F'&&(W<6||D<7))kind='C';if(kind==='M'&&(W<7||D<7))kind='R';
 const pal=WALLC[H(2)*WALLC.length|0],c=HS.roof?HS.roof.c[(HS.roof.r[o.k]==='~'?92:HS.roof.r.charCodeAt(o.k))-48]:null,j=.95+H(3)*.1,cm=c?(c[0]+c[1]+c[2])/3:0,rc=(c?c.map(v=>cm+(v-cm)*.68):[70,68,66]).map(v=>clamp(v/255*1.28,.13,.68)*j),sx=H(5)<.5?-1:1;
 return{W,D,f,r,y0:lo-.8,gf,fl:hi+(kind==='G'?.08:kind==='S'||kind==='R'?.3:.62),kind,hh:5.9,wc:kind==='M'?[[.34,.36,.39],[.93,.93,.92],[.6,.62,.63]][H(6)*3|0]:pal,tc:TRIM[H(7)*4|0],rc,ws:kind==='G'?LAP:[LAP,LAP,LAP,SHAKE,STUCCO][H(8)*5|0],gc:WALLC[H(9)*WALLC.length|0],bc:[[1,1,1],[.86,.82,.8],[.75,.62,.58]][H(10)*3|0],wt:WIN[H(11)*4|0],dt:DOOR[H(13)*4|0],v:H(14)<.5,sx,pier:H(15)<.55,dx:sx*Math.min(W*.24,W/2-1.2),pw:H(16)<.45?W:clamp(W*.55,3.2,6),gar:H(17)<.72&&W>9.5,road:best?[Math.hypot(best[0],best[1])*Math.max(.3,m),best[2]]:null}}

/* driveway from the garage and a path from the front steps to the kerb: [across, width, start] */
function yardPaths(L){const D=L.D,w2=L.W/2,P=[];if(L.kind==='G')return L.W>2.6?[[0,Math.min(L.W-.5,4.6),D/2]]:P;
 let dx=L.dx,z=D/2+.9;if(L.kind==='S'){const gw=clamp(L.W*.45,3.4,6),gx=L.sx*(w2-gw/2);P.push([gx,Math.min(gw-.4,5),D/2]);dx=gx-L.sx*(gw/2+.95);z=D/2-clamp(D*.2,1.4,3)+.9}else if(L.kind==='R'&&L.gar){const gw=clamp(L.W*.3,3.1,5.4),gx=L.sx*(w2-gw/2);P.push([gx,Math.min(gw-.3,4.9),D/2-.5]);dx=gx-L.sx*(gw/2+clamp(L.W*.12,1,1.8));z=D/2+.4}else if(L.kind==='V')dx=L.sx*(w2-1.15);else if(L.kind==='T'){const gw=clamp(L.W*.46,3,5.4);dx=L.sx*(w2-gw/2-.2)-L.sx*(gw/2+1);z=D/2-.4}else if(L.kind==='M')dx=-w2+L.W*.19;
 P.push([dx,1.15,z]);return P}
function buildYard(A,o){const L=o.L;if(!L.road)return;const {f,r}=L,end=L.road[0]-L.road[1]-.1;yardPaths(L).forEach(([x,w,z0])=>{const len=end-z0;if(len<1.2||len>32)return;const n=Math.max(1,Math.ceil(len/4));for(let i=0;i<n;i++){const P=[[-1,i],[1,i],[1,i+1],[-1,i+1]].map(q=>{const X=x+q[0]*w/2,Z=z0+len*q[1]/n,wx_=o.x+r[0]*X+f[0]*Z,wz_=o.z+r[1]*X+f[1]*Z;return[wx_,hAt(wx_,wz_)+.17,wz_]});if(hitBuilding((P[0][0]+P[2][0])/2,(P[0][2]+P[2][2])/2)&&i)return;const U=[[CONC[0],CONC[1]],[CONC[2],CONC[1]],[CONC[2],CONC[3]],[CONC[0],CONC[3]]],g=.6+hrnd(o.k,5)*.16;[0,1,2,0,2,3].forEach(k=>{A.p.push(...P[k]);A.n.push(0,1,0);A.u.push(U[k][0],U[k][1]);A.c.push(g,g,g*.97)})}})}
/* the soft dark rim where a house meets the ground */
function buildRim(A,o){const L=o.L,{f,r,W,D}=L,w=W/2,d=D/2,R=1.25,S1=[[-w,-d],[w,-d],[w,d],[-w,d]],S2=[[-w-R,-d-R],[w+R,-d-R],[w+R,d+R],[-w-R,d+R]];[0,1,2,0,2,3].forEach(k=>{const [X,Z]=S1[k],x=o.x+r[0]*X+f[0]*Z,z=o.z+r[1]*X+f[1]*Z;A.p.push(x,hAt(x,z)+.13,z);A.n.push(0,1,0);A.u.push(0,0);A.c.push(.6,.6,.6)});for(let i=0;i<4;i++){const j=(i+1)%4,n=Math.max(1,Math.round(Math.hypot(S1[j][0]-S1[i][0],S1[j][1]-S1[i][1])/5));for(let q=0;q<n;q++){const m=(P,t)=>[P[i][0]+(P[j][0]-P[i][0])*t,P[i][1]+(P[j][1]-P[i][1])*t],V=[[m(S1,q/n),.6],[m(S1,(q+1)/n),.6],[m(S2,(q+1)/n),1],[m(S2,q/n),1]];[0,1,2,0,2,3].forEach(k=>{const [[X,Z],c]=V[k],x=o.x+r[0]*X+f[0]*Z,z=o.z+r[1]*X+f[1]*Z;A.p.push(x,hAt(x,z)+.13,z);A.n.push(0,1,0);A.u.push(0,0);A.c.push(c,c,c)})}}}
HS.rim=new THREE.MeshBasicMaterial({vertexColors:true,side:THREE.DoubleSide,blending:THREE.MultiplyBlending,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-5,polygonOffsetUnits:-5});

const bag=()=>({p:[],n:[],u:[],c:[]});
function cellStart(key,lo){const l=(lo?HS.cf:HS.cn).get(key);return l?{l,lo,i:0,A:bag(),Y:bag(),Q:bag()}:null}
function cellHouse(J){const o=J.l[J.i++];if(!(o.w>0&&o.d>0))return;buildHouse(J.A,o,J.lo);if(!J.lo){buildYard(J.Y,o);if(st.lv<3)buildRim(J.Q,o)}}
function cellEnd(J){const m=houseMesh(J.A,HS.mat);if(!J.lo){m.castShadow=m.receiveShadow=true;shAt=null}if(J.Y.p.length){const y=houseMesh(J.Y,HS.yard);y.receiveShadow=true;m.add(y)}if(J.Q.p.length){const y=houseMesh(J.Q,HS.rim);y.renderOrder=1;m.add(y)}scene.add(m);return m}
function houseMesh(A,mt){// every triangle has to wind the way it faces, or the light falls on the wrong side
 const p=A.p,m3=(a,i,j)=>{for(let q=0;q<3;q++){const t=a[i*3+q];a[i*3+q]=a[j*3+q];a[j*3+q]=t}};for(let i=0;i<p.length/3;i+=3){const a=i*3,ux=p[a+3]-p[a],uy=p[a+4]-p[a+1],uz=p[a+5]-p[a+2],vx=p[a+6]-p[a],vy=p[a+7]-p[a+1],vz=p[a+8]-p[a+2];if((uy*vz-uz*vy)*A.n[a]+(uz*vx-ux*vz)*A.n[a+1]+(ux*vy-uy*vx)*A.n[a+2]<0){m3(p,i+1,i+2);m3(A.n,i+1,i+2);m3(A.c,i+1,i+2);const u=A.u,b=(i+1)*2,c=(i+2)*2;[0,1].forEach(q=>{const t=u[b+q];u[b+q]=u[c+q];u[c+q]=t})}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(A.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(A.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(A.u,2));g.setAttribute('color',new THREE.Float32BufferAttribute(A.c,3));g.computeBoundingSphere();/* once the chip has the walls, the copy kept here is dropped */for(const k in g.attributes)g.attributes[k].onUpload(dropArr);return new THREE.Mesh(g,mt)}
EXT.loaded.push(()=>{const seen=new Set();bGrid.forEach(l=>l.forEach(o=>{if(!o.hs||seen.has(o))return;seen.add(o);[[HS.cn,HS.N],[HS.cf,HS.F]].forEach(([M,s])=>{const k=Math.floor(o.x/s)+','+Math.floor(o.z/s);(M.get(k)||M.set(k,[]).get(k)).push(o)})}));HS.ready=true;hCx=1e9;
 // which ground is yard: soft spots around every home (one byte per map dot)
 const Y=new Uint8Array(W*H*2);seen.forEach(o=>{if(o.h<=2.85||o.w*o.d<40)return;const px=o.x/S+W/2,py=o.z/S+HO,R=4.6;for(let y=Math.max(0,Math.ceil(py-R));y<=py+R&&y<H;y++)for(let x=Math.max(0,Math.ceil(px-R));x<=px+R&&x<W;x++){const q=(x-px)*(x-px)+(y-py)*(y-py);if(q>=21.16)continue;const k=(y*W+x)*2;if(Y[k]===255)continue;const v=q<=9?255:255*(R-Math.sqrt(q))/1.6;if(v>Y[k])Y[k]=v}});
 const t=new THREE.DataTexture(Y,W,H,THREE.LuminanceAlphaFormat);t.minFilter=t.magFilter=THREE.LinearFilter;t.unpackAlignment=1;t.needsUpdate=true;shared.yardT.value=t;shared.yardK.value=1});
const YT=460;
const shrub=casts(new THREE.InstancedMesh(bush.geometry,new THREE.MeshLambertMaterial({color:0xb0b0b0,map:new THREE.TextureLoader().load('art/shrub.webp'),alphaTest:.45}),900)),yTree=new THREE.InstancedMesh(leaf.geometry,leaf.material,YT),yBir=casts(new THREE.InstancedMesh(birch.geometry,birch.material,200));
for(let i=0;i<YT;i++){const v=.82+hrnd(i,3)*.28;yTree.setColorAt(i,new THREE.Color(v,v,v*.94))}
[shrub,yTree,yBir].forEach(m=>{m.frustumCulled=false;m.count=0;scene.add(m)});[fir,leaf,cedar,birch,bloom,bush,yTree].forEach(casts);
EXT.env.push(()=>{[[leaf,leaf],[yTree,leaf],[fir,fir]].forEach(([m,s])=>{m.customDepthMaterial.map=s.material.map;m.customDepthMaterial.alphaTest=s.material.alphaTest});shAt=null});
EXT.step.push(()=>{updateSun();shared.shT.value=sun.shadow.map?sun.shadow.map.texture:null;shared.shM.value=sun.shadow.matrix;if(!sun.shadow.map)shared.shK.value=0;if(!HS.hi)HS.sharp()});
// nearby blocks get full detail, farther ones a light version; a few blocks are built per frame so driving stays smooth
function wantHouses(x,z){HS.q=[];const jump=Math.hypot(x-HS.cx,z-HS.cz)>260;HS.cx=x;HS.cz=z;[[HS.near,HS.cn,HS.N,st.slow?130:240,0],[HS.far,HS.cf,HS.F,[640,480,300,240][st.lv],1]].forEach(([M,C,s,R,lo])=>{const k=Math.ceil(R/s),cx=Math.floor(x/s),cz=Math.floor(z/s);
  M.forEach((m,key)=>{const q=key.split(',').map(Number);if(Math.hypot((q[0]+.5)*s-x,(q[1]+.5)*s-z)>R+s*1.3){if(m){scene.remove(m);m.traverse(e=>e.geometry.dispose())}M.delete(key)}});
  for(let i=-k;i<=k;i++)for(let j=-k;j<=k;j++){const key=(cx+i)+','+(cz+j),d=Math.hypot((cx+i+.5)*s-x,(cz+j+.5)*s-z);if(d<R+s*.5&&!M.has(key)&&C.has(key))HS.q.push([d+(lo?120:0),M,key,lo])}});HS.q.sort((a,b)=>a[0]-b[0]);if(HS.job&&!HS.q.some(e=>e[1]===HS.job.M&&e[2]===HS.job.key))HS.job=null;if(jump)houseWork(90)}
function houseWork(ms){const t=performance.now(),ok=()=>performance.now()-t<ms;while(ok()){let J=HS.job;if(!J){const e=HS.q.shift();if(!e)return;if(e[1].has(e[2]))continue;J=cellStart(e[2],e[3]);if(!J){e[1].set(e[2],null);continue}J.M=e[1];J.key=e[2];HS.job=J}
  while(J.i<J.l.length){if(!ok())return;cellHouse(J)}if(!ok())return;HS.job=null;if(!J.M.has(J.key))J.M.set(J.key,cellEnd(J))}}
EXT.step.push(()=>{if(HS.q.length||HS.job)houseWork(4)});
updateHouses=function(x,z){if(!HS.ready||Math.hypot(x-hCx,z-hCz)<40)return;hCx=x;hCz=z;wantHouses(x,z);HS.gen=yardWork(x,z)};
// shrubs, trees and fences around you are worked out a few houses a frame into a spare list, then swapped in all at once
const stage_=(m,n,M)=>{if(!m._st)m._st=new Float32Array(m.instanceMatrix.array.length);M.toArray(m._st,n*16)},flush_=(m,n)=>{if(m._st&&n)m.instanceMatrix.array.set(m._st.subarray(0,n*16));m.count=n;m.instanceMatrix.needsUpdate=true};
EXT.step.push(()=>{if(!HS.gen)return;const t=performance.now(),b=window.FL&&FL.load?14:playing?2.5:6;while(performance.now()-t<b)if(HS.gen.next().done){HS.gen=null;break}});
function* yardWork(x,z){
 // shrubs by the front walls and board fences behind
 const M=new THREE.Matrix4(),q=new THREE.Quaternion(),E=new THREE.Euler(),P=new THREE.Vector3(),Sc=new THREE.Vector3();let nb=0,nf=0,ns=0,nt=0,nr=0;const s=HS.N,R=st.slow?1:2,cx=Math.floor(x/s),cz=Math.floor(z/s),C=[];for(let i=-R;i<=R;i++)for(let j=-R;j<=R;j++){const l=HS.cn.get((cx+i)+','+(cz+j));if(l)C.push([Math.hypot((cx+i+.5)*s-x,(cz+j+.5)*s-z),l])}C.sort((a,b)=>a[0]-b[0]);
 for(const [,l] of C)for(const o of l){yield;if(!(o.w>0&&o.d>0))continue;/* a house taken away for a shop lot */const L=o.L||(o.L=layoutHouse(o));if(L.kind==='G')continue;const at=(X,Z)=>[o.x+L.r[0]*X+L.f[0]*Z,o.z+L.r[1]*X+L.f[1]*Z];
  if(!o.pm)o.pm={};const PA=o.pa||(o.pa=yardPaths(L)),free=(X,w)=>PA.every(p=>Math.abs(X-p[0])>p[1]/2+w),put=(m,n,X,Z,s,sy,sink)=>{const c=X.toFixed(2)+Z.toFixed(2);if(o.pm[c]!==undefined){if(!o.pm[c])return 0;stage_(m,n,o.pm[c]);return 1}o.pm[c]=null;const b=at(X,Z);if(isRoad(b[0],b[1])||roadGap(b[0],b[1])<2.6)return 0;E.set(0,hrnd(o.k,X*9|0)*6,0);q.setFromEuler(E);P.set(b[0],hAt(b[0],b[1])-sink,b[1]);Sc.set(s,sy,s);M.compose(P,q,Sc);o.pm[c]=M.clone();stage_(m,n,M);return 1};
  // a planted bed along the front wall, clear of the steps and the driveway
  const n=Math.max(2,L.W/1.7|0);for(let i=0;i<=n;i++){const X=-L.W/2+L.W*i/n,h1=hrnd(o.k,40+i),h2=hrnd(o.k,60+i);if(h1<.3||!free(X,.9))continue;const Z=L.D/2+.55+h2*.35,s=.42+h2*.4,sy=s*(.8+h1*.4);if(h1>.88&&st.season!==2){if(nb<BUSH)nb+=put(bush,nb,X,Z,s*1.15,sy*1.1,.15)}else if(ns<900)ns+=put(shrub,ns,X,Z,s,sy,.12)}
  // trees: a small one in front where there is room, a bigger one out back. They stand clear of streets, walks and walls
  const room=L.road?L.road[0]-L.road[1]-L.D/2:0,tree=(e,X,Z,s)=>{const b=at(X,Z),R=.6+s*1.6;if(o.no&(1<<e))return;if(!(o.tp&(1<<e))&&(EXT.keep&&EXT.keep(b[0],b[1])||roadGap(b[0],b[1])<3.2+s*1.5||isRoad(b[0],b[1])||[[0,0],[R,0],[-R,0],[0,R],[0,-R]].some(q=>hitBuilding(b[0]+q[0],b[1]+q[1])))){o.no|=1<<e;return}let ok=0;if(hrnd(o.k,85+e)<.75){if(nt<YT)nt+=ok=put(yTree,nt,X,Z,s,s*1.08,.1)}else if(st.season!==2&&nr<200)nr+=ok=put(yBir,nr,X,Z,s*1.15,s*1.2,.1);if(ok&&!(o.tp&(1<<e))){o.tp|=1<<e;postPut(postG,b[0],b[1],.2+s*.3,'tree')}};
  if(window.RTon&&RTon())/* real trees are placed from the satellite photo */;else{if(room>6.5&&hrnd(o.k,80)<.5){const X=(hrnd(o.k,81)<.5?-1:1)*(L.W*.5+hrnd(o.k,82)*1.5);if(free(X,1.1))tree(0,X,L.D/2+Math.max(2.4,room-5),.3+hrnd(o.k,84)*.2)}
  if(hrnd(o.k,90)<.55)tree(1,(hrnd(o.k,91)-.5)*L.W*1.3,-L.D/2-3.2-hrnd(o.k,92)*3,.45+hrnd(o.k,93)*.45)}
  if(o.k%2&&nf<FENCE){const w=L.W+5,c=at(0,-L.D/2-3.6),ex=L.r[0]*w/2,ez=L.r[1]*w/2;if([-1,-.5,0,.5,1].every(k=>roadGap(c[0]+ex*k,c[1]+ez*k)>2.5&&!hitBuilding(c[0]+ex*k,c[1]+ez*k))){const y0=hAt(c[0]-ex,c[1]-ez),y1=hAt(c[0]+ex,c[1]+ez);if(Math.abs(y1-y0)<3){E.set(0,Math.atan2(-ez,ex),Math.atan2(y1-y0,w));q.setFromEuler(E);P.set(c[0],(y0+y1)/2-.2,c[1]);Sc.set(w/10,1,1);M.compose(P,q,Sc);stage_(fence,nf++,M);if(!o.fp){o.fp=1;for(let e=-1;e<=1.001;e+=2/Math.max(1,Math.ceil(w/1.2)))postPut(postG,c[0]+ex*e,c[1]+ez*e,.12,'fence')}}}}}
 shAt=null;flush_(shrub,ns);flush_(yTree,nt);flush_(yBir,nr);flush_(bush,nb);flush_(fence,nf)}
