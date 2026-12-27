"use strict";
/* Smooth start. The title does no heavy work at all. The first drive shows a loading screen that prepares everything, and then the road is clear. If a start ever fails to get going, the next one uses lighter graphics by itself. */
const FL=window.FL={at:false,ready:false,sharp:false,k2:0,safe:false,t0:0,seen:new WeakSet(),left:1,n:0,quiet:0,pics:0,worst:0,
 pic(im,t){this.pics++;const go=()=>{t.image=im;t.needsUpdate=true;this.pics--;if(!playing)renderer.initTexture&&renderer.initTexture(t)};(im.decode?im.decode():new Promise((a,b)=>{im.onload=a;im.onerror=b})).then(go,()=>this.pics--)}};
(()=>{const RUN='tacomaRun',get=()=>{try{return localStorage.getItem(RUN)}catch(e){return null}},put=v=>{try{localStorage.setItem(RUN,v)}catch(e){}};
 // "go" still there means the last start never reached ten good seconds
 if(get()==='go'||IOS&&get()==='ok'||window.TacomaApp&&TacomaApp.light&&TacomaApp.light()){FL.safe=true;st.q='auto';st.view=3;st.lv=Math.max(st.lv|0,2);st.slow=true;delete st.cap;st.smooth=0;put('')}
 // versions 4.4 and 4.5 held phones on the light setting; the freeze was never about that, so let Auto choose again
 if(st.cap!=null){delete st.cap;delete st.fell;delete st.proved;if(st.q==='auto'){st.lv=Math.min(st.lv|0,1);st.slow=false}}
 EXT.loaded.push(()=>[HS.cn,HS.cf].forEach(M=>M.forEach((l,k)=>{if(l.some(o=>!(o.w>0&&o.d>0)))M.set(k,l.filter(o=>o.w>0&&o.d>0))})));
 /* on a phone the picture level only ever steps down while you drive. Stepping back up rebuilt things mid-drive, and could go back and forth for ever */
 if(PHONE&&st.q==='auto'){st.lv=Math.max(st.lv|0,1);st.slow=st.lv>1;const s0=AQ.sample;AQ.sample=function(f){return s0.call(this,Math.min(f,54))};const d0=DRS.read;DRS.read=f=>d0(Math.min(f,56))}
 let gpu='';try{const g=renderer.getContext(),e=g.getExtension('WEBGL_debug_renderer_info');gpu=e?String(g.getParameter(e.UNMASKED_RENDERER_WEBGL)):''}catch(e){}
 resize();
 const WS=new THREE.Scene();WS.fog=scene.fog;WS.background=null;const lights=()=>scene.children.filter(o=>o.isLight||o===sun.target);
 const fresh=()=>{const L=[];const px=car.x,pz=car.z,v=new THREE.Vector3();for(const o of scene.children){if(o.isLight||FL.seen.has(o))continue;
   const p=o.position,g=o.geometry,far=(p.x||p.z)&&Math.hypot(p.x-px,p.z-pz)-(g&&g.parameters&&g.parameters.width||0)/2>700;if(far||!o.visible&&!(o.isGroup||o===rain))continue;L.push(o)}return L};
 let Q=[],L=null,scan=0;
 const one=(o,k)=>{if(!k)FL.seen.add(o);crumb('warm '+(++FL.k2)+' '+(o.type||'')+' '+(o.name||(o.material&&o.material.type)||'')+' at '+(o.position.x|0)+','+(o.position.z|0));const back=[],vis=o.visible;o.visible=true;o.traverse(q=>{if(q.isMesh||q.isLine||q.isPoints||q.isSprite){back.push([q,q.frustumCulled]);q.frustumCulled=false}});
  WS.children=L.concat(o);WS.fog=scene.fog;const inst=o.isInstancedMesh&&o.count===0;if(inst)o.count=1;
  try{renderer.render(WS,camera)}catch(e){}
  if(inst)o.count=0;back.forEach(b=>b[0].frustumCulled=b[1]);o.visible=vis;WS.children=[]};
 // things that used to be made the moment they were first needed are made here instead, one small piece a frame
 const EARLY=[...Array(26).keys()].map(i=>()=>fillTraffic(i+1)).concat([...Array(11).keys()].map(i=>()=>fillPeds((i+1)*4)),[()=>TRF.make(),()=>PRD.make(),()=>{const X=EVT.X[0];if(X&&!X.g){gateGroup(X);X.g.visible=false}}]);
 // one of every kind of material in the whole city, so no shader is ever built while driving
 let kinds=null;const KN=new Set();const kindOf=o=>[].concat(o.material).map(m=>[m.type,!!m.map,!!m.emissiveMap,!!m.alphaMap,m.alphaTest>0,m.vertexColors,m.side,m.flatShading,m.fog,m.premultipliedAlpha,m.sizeAttenuation,!!o.isInstancedMesh,!!o.instanceColor,!!o.receiveShadow,String(m.onBeforeCompile).length,m.fragmentShader&&m.fragmentShader.length].join()).join('|');
 const allKinds=()=>{const L=[];scene.traverse(o=>{if(!o.material||o.isLight)return;const k=kindOf(o);if(KN.has(k))return;KN.add(k);L.push(o)});return L};
 // pictures that anything within view distance will ask for and the chip does not have yet
 const owed=()=>{const T=new Set(),add=t=>{if(t&&t.isTexture&&!t.lazy&&!t.isRenderTargetTexture&&t.version>0&&t.image&&(t.image.width||t.image.data)&&renderer.properties.get(t).__version!==t.version)T.add(t)};
  scene.children.forEach(o=>{if(!o.visible&&!o.isGroup)return;const p=o.position;if((p.x||p.z)&&Math.hypot(p.x-car.x,p.z-car.z)>2600)return;o.traverse(q=>{if(!q.material)return;[].concat(q.material).forEach(m=>{add(m.map);add(m.emissiveMap);add(m.alphaMap);if(m.uniforms)for(const k in m.uniforms)add(m.uniforms[k].value)})})});return[...T]};
 let P=null;
 const count=()=>[renderer.info.programs.length,renderer.info.memory.textures,renderer.info.memory.geometries];
 /* the loading screen. It comes up on the first start, does all the heavy work while nothing else is asked of the phone, and then lets you drive.
    called once a frame while it is up; true = the city itself is not drawn yet */
 FL.title=()=>{const t=performance.now(),lim=FL.load?22:8,left=()=>performance.now()-t<lim;if(!L)L=lights();if(!Q.length&&--scan<=0){Q=fresh();scan=5;FL.n+=Q.length}
  const a=count();while(Q.length&&left()){one(Q.shift());const b=count();if(b[0]>a[0]+1||b[1]>a[1]+2)break}
  if(!Q.length&&!TILEQ.length&&LATE.done){if(!P||!P.length&&scan===4)P=owed();let px=0;while(P.length&&px<3e6&&left()){const t2=P.shift(),im=t2.image;px+=im.width*im.height;renderer.initTexture(t2)}}
  while(VP.ready&&EARLY.length&&!Q.length&&left())EARLY.shift()();
  if(!EARLY.length&&LATE.done&&!Q.length&&!TILEQ.length){if(!kinds)kinds=allKinds();const n3=renderer.info.programs.length;while(kinds.length&&left()&&renderer.info.programs.length<n3+2)one(kinds.shift(),1)}
  const busy=HS.gen||EARLY.length||!kinds||kinds.length||Q.length||P&&P.length||!P||TILEQ.length||BD.q.length||BD.job||LATE.q.length||LATE.n||!LATE.done||FL.pics;FL.quiet=busy?0:FL.quiet+1;
  const ms=t-FL.t0,k=(EARLY.length?0:.2)+(kinds?.2+.2*(1-kinds.length/(kinds.n||(kinds.n=Math.max(1,kinds.length)))):0)+(P?.2:0);FL.pc=Math.max(FL.pc||0,Math.min(.98,Math.max(k,ms/20000)));if(FL.load)BOOT.pct(.6+.4*FL.pc,ms>12000?'Almost there':'Putting up the houses');
  FL.worst=Math.max(FL.worst,performance.now()-t);
  if(FL.quiet>4||FL.load&&ms>20000){if(FL.full)done();else{FL.full=1;crumb('first full picture')}return false}return true};
 const done=()=>{if(FL.ready)return;FL.ready=true;FL.px=car.x;FL.pz=car.z;const was=FL.load;FL.load=false;WS.children=[];try{EXT.mirWarm()}catch(e){}camInit=false;crumb('ready');if(was){BOOT.pct(1,'Go');requestAnimationFrame(()=>requestAnimationFrame(()=>BOOT.hide()))}};
 // getting ready ahead of time: only on the title, only while it has been left alone for a moment
 let idleT=0;['pointerdown','touchstart','keydown'].forEach(e=>addEventListener(e,()=>{idleT=performance.now()},{capture:true,passive:true}));
 FL.pre=()=>FL.at&&!FL.ready&&!FL.safe&&!BOOT.on&&!document.hidden&&$('mapO').style.display!=='grid'&&$('jobO').style.display!=='grid'&&performance.now()-idleT>1200&&performance.now()-FL.t0>500;
 const w=setInterval(()=>{if($('mFree').disabled||!SEGS.length)return;clearInterval(w);
  if(!homeOnce&&!window.__resume){const q=st.own.h.find(q=>q.k===st.homeK);if(q)putCar(...homePos(q))}
  if(st.smooth&&!FL.safe&&!st.lv&&!PHONE)FL.sharp=true;FL.at=true;crumb('building streets · level '+st.lv+' view '+st.view+' · '+gpu.slice(0,60)+' · '+(navigator.deviceMemory||'?')+' GB');FL.t0=performance.now();camInit=false;carG.visible=st.view===3},60);
 const v0=EXT.viewed;EXT.viewed=()=>{v0&&v0();crumb('switched to view '+st.view)};
 // watch the first seconds of driving
 let good=0,fine=0,last=0;const s0=start;start=function(m){crumb('start '+m+' view '+st.view+' car '+st.car);put('go');good=0;last=performance.now();carG.visible=st.view===3;s0(m);/* starting somewhere else than what was got ready: a short loading screen instead of streets popping in */if(FL.ready&&Math.hypot(car.x-FL.px,car.z-FL.pz)>260){FL.ready=false;FL.full=0;FL.quiet=0}if(!FL.ready&&!FL.load){FL.load=true;FL.t0=performance.now();setTimeout(()=>done(),24000);const q={free:'CRUISE',jobs:'JOBS',story:'STORY'}[m]||'GET READY';BOOT.show(q+' · '+(CARS[st.car].s||'').toUpperCase());BOOT.pct(.6,'Putting up the houses')}else if(FL.ready)BOOT.hide();if(FL.safe){FL.safe=false;setTimeout(()=>toast('Lighter graphics are on, because the last start stalled.'),900)}};
 EXT.step.push((dt,live)=>{if(!live)return;last=performance.now();if(good<10&&(good+=dt)>=10){put('ok');crumb('driving view '+st.view+' level '+st.lv+' car '+st.car)}
  if(!st.smooth&&!st.lv&&DRS.fps>=52){if((fine+=dt)>40){st.smooth=1;save()}}else fine=0});
 /* black box: every pause longer than half a second is written down with where and what, and can be read in Options */
 let lf=0,lp=0,lt=0,cT=0;const LOG=()=>{try{return JSON.parse(localStorage.getItem('tacomaLog')||'[]')}catch(e){return[]}};
 const watch=t=>{requestAnimationFrame(watch);const n=performance.now(),p=renderer.info.programs?renderer.info.programs.length:0,x=renderer.info.memory.textures;if(lf&&playing&&!FL.load&&!document.hidden&&!paused&&n-lf>500){const L=LOG();L.push([Math.round(n-lf),stName||'',st.lv,st.view,st.env,p-lp,x-lt,Math.round(n/1000),window.__at||'']);while(L.length>12)L.shift();try{localStorage.setItem('tacomaLog',JSON.stringify(L))}catch(e){}}lf=playing&&!document.hidden?n:0;lp=p;lt=x;
  if(playing&&n-cT>2000){cT=n;crumb('driving · '+(stName||'off road')+' · '+(car.x|0)+','+(car.z|0)+' · level '+st.lv+' view '+st.view+' car '+st.car+' '+st.env+' · '+gpu.slice(0,40))}};requestAnimationFrame(watch);
 const dm=drawMenu;drawMenu=function(){dm();const Z=$('settings');if(!Z)return;const L=LOG(),d=el('div','item','<span><b>Pause log</b><br><small></small></span>');d.style.gridColumn='1/-1';const er=(()=>{try{return localStorage.getItem('tacomaErr')||''}catch(e){return''}})();d.querySelector('small').textContent=(er?'⚠ '+er+'  ·  ':'')+(L.length?L.slice(-6).map(q=>(q[0]/1000).toFixed(1)+'s '+q[1]+' L'+q[2]+' v'+q[3]+' '+q[4]+' s'+q[5]+' t'+q[6]).join('  |  ')+'  ·  '+gpu.slice(0,48):'No pauses recorded. '+gpu.slice(0,48));Z.appendChild(d)};
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing&&performance.now()-last<1500&&get()==='go')put('')});
 // iPhone: leaving the game always clears the note. If it is still there next time, the phone ran out of room and shut the game, so the next start is a lighter one
 if(IOS){document.addEventListener('visibilitychange',()=>{if(document.hidden)put('');else if(playing&&good>=10)put('ok')});addEventListener('pagehide',()=>put(''));const t0=$('toTitle').onclick;$('toTitle').onclick=e=>{put('');t0(e)}}
 renderer.domElement.addEventListener('webglcontextlost',()=>{st.smooth=0;try{save()}catch(e){}});
})();

/* ---------- iPhone and iPad (Safari) ---------- */
{// Safari only lets sound start from a finished tap, and stops it again after a call or when the page is left
 const wake=()=>{if(ac&&sndOn&&ac.state!=='running')ac.resume().then(()=>{if(!playing)drawSnd()},()=>{})};['touchend','pointerup','click'].forEach(e=>addEventListener(e,wake,{capture:true,passive:true}));document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(wake,200)});
 if(IOS){// no page zoom, no magnifier, and no sliding back to the last page while a thumb steers at the edge of the screen
  ['gesturestart','gesturechange','dblclick'].forEach(e=>document.addEventListener(e,q=>q.preventDefault(),{passive:false}));
  document.addEventListener('touchstart',e=>{if(playing&&e.target.closest&&e.target.closest('canvas,#steer,#wheelC,#gas,#brake,#ebrake,#horn')&&e.cancelable)e.preventDefault()},{passive:false});
  document.documentElement.style.webkitTouchCallout='none';
  // tilt steering needs the owner's yes, and Safari only asks during a tap
  const D=window.DeviceOrientationEvent;let asked=false;if(D&&D.requestPermission)addEventListener('click',()=>{if(!st.tilt||asked)return;asked=true;D.requestPermission().then(r=>{if(r!=='granted'){st.tilt=0;save();toast('Tilt steering needs motion access. Using the pad instead.')}},()=>{asked=false})});
  // the address bar slides in and out without always telling the page
  if(window.visualViewport)visualViewport.addEventListener('resize',()=>setTimeout(resize,60));addEventListener('orientationchange',()=>{setTimeout(resize,120);setTimeout(resize,500)})}}
