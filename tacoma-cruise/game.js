"use strict";
/* Tacoma Cruise — all game code. World = the satellite photo; 1 photo pixel = 5 world units. */
/* pictures that nobody can see in the first seconds wait until the city is up, then come in three at a time */
const LATE={q:[],n:0,on:false,low:/^art\/(?!tx\/(cityhall|union|stadium|bldg|broof|houses))(tx\/|(narrows|airport|pagoda|titlow|ruston|ferry|waterfront|stadium|wright|cityhall|union|murray|glass|dome|port|cheney)\.jpg|sky_|dash_|v_(fire|amb|sbus|bus|truck|police|van)_(top|front|rear)|(gull|deer|loco|boxcar|tank|flat|fboat|crane|tug|sail|plane|ship|ferryside|cherry|maple_|fir_)|.*_(winter|fall|snow))/};
/* on a phone, photo textures use half the graphics memory (16-bit colour; grain hides it). Skies and night windows keep full colour */
const IOS=/iPhone|iPad|iPod/i.test(navigator.userAgent)||/Macintosh/.test(navigator.userAgent)&&navigator.maxTouchPoints>1,PHONE=!!window.TacomaApp||IOS||/Android/i.test(navigator.userAgent);
const half=(t,u)=>{if(PHONE&&/jpe?g$/.test(u||'jpg')&&!/_e\.|sky|dash/.test(u||''))t.type=THREE.UnsignedShort565Type;return t};
{const P=THREE.TextureLoader.prototype,L0=P.load;P.load=function(u,f,p,e){return half(L0.call(this,u,f,p,e),u)}}
(()=>{const P=THREE.TextureLoader.prototype,L=P.load;LATE.pump=()=>{while(LATE.on&&LATE.n<3&&LATE.q.length){const [me,u,t,f,p,e]=LATE.q.shift();LATE.n++;const next=()=>{LATE.n--;LATE.pump()};L.call(me,u,x=>{t.image=x.image;t.format=x.format;t.needsUpdate=true;f&&f(t);next()},p,x=>{e&&e(x);next()})}};
 P.load=function(u,f,p,e){if(LATE.done||!LATE.low.test(u))return L.call(this,u,f,p,e);const t=half(new THREE.Texture(),u);t.format=/jpe?g$/.test(u)?THREE.RGBFormat:THREE.RGBAFormat;LATE.q.push([this,u,t,f,p,e]);if(LATE.on)LATE.pump();return t}})();
const S=5, W=1988, H=2896, HO=930, TILE=256;/* the map grew south: HO is the row that sits at world zero, so nothing that was there moved */
const wx=px=>(px-W/2)*S, wz=py=>(py-HO)*S;
const MI=u=>u*1.3/1609;
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const EXT={step:[],loaded:[],crash:[],jobDone:[],jobFail:[],raceDone:[],blocked:[],offers:[],menu:[],env:[]};let vmul=1,paused=false,camOverride=null;
const TILES=new Set("3_0 4_0 1_1 2_1 1_2 2_2 3_2 6_2 7_2 0_3 1_3 2_3 3_3 4_3 0_4 1_4 2_4 3_4 4_4 5_4 6_4 7_4 0_5 1_5 2_5 3_5 4_5 5_5 6_5 7_5 1_6 2_6 3_6 4_6 5_6 6_6 7_6 0_7 1_7 2_7 3_7 4_7 5_7 6_7 7_7 1_8 2_8 3_8 4_8 5_8 6_8 7_8 1_9 2_9 3_9 4_9 5_9 6_9 7_9 1_10 2_10 3_10 4_10 5_10 6_10 7_10 1_11 2_11 3_11 4_11 5_11 6_11 7_11".split(' '));

const LM=[
 {id:'narrows', n:'Tacoma Narrows Bridge', p:[455,1280], h:80, t:"Twin suspension bridges over the Narrows. The first bridge here, “Galloping Gertie”, collapsed in 1940."},
 {id:'airport', n:'Tacoma Narrows Airport', p:[105,1240], h:22, t:"General aviation airport on the Gig Harbor side, across the bridge."},
 {id:'titlow',  n:'Titlow Beach', p:[408,1558], h:14, t:"Beach park on the Narrows with a historic lodge."},
 {id:'pagoda',  n:'Point Defiance Pagoda', p:[795,588], h:22, t:"Built in 1914 as a streetcar station in Point Defiance Park."},
 {id:'ferry',   n:'Point Defiance Ferry Dock', p:[832,568], h:16, t:"Ferries run from here to Tahlequah on Vashon Island."},
 {id:'ruston',  n:'Point Ruston', p:[949.1,682.6], h:34, t:"Waterfront neighborhood built on the old ASARCO smelter site."},
 {id:'waterfront', n:'Ruston Way Waterfront', p:[1393.0,1076.6], h:12, t:"Miles of waterfront path and piers along Commencement Bay."},
 {id:'stadium', n:'Stadium High School', p:[1599.1,1251.0], h:48, t:"Begun as a château-style hotel in the 1890s; it opened as a high school in 1906."},
 {id:'wright',  n:'Wright Park Conservatory', p:[1597.2,1328.0], h:18, t:"The W.W. Seymour Botanical Conservatory opened in 1908."},
 {id:'cityhall',n:'Old City Hall', p:[1708.3,1402.2], h:66, t:"Italianate landmark from 1893 with a tall clock tower."},
 {id:'murray',  n:'Murray Morgan Bridge', p:[1740,1464], h:60, t:"1913 vertical-lift bridge over the Thea Foss Waterway, also called the 11th Street Bridge."},
 {id:'union',   n:'Union Station', p:[1740.6,1588.4], h:36, t:"1911 rail station with a copper dome, now a federal courthouse."},
 {id:'glass',   n:'Museum of Glass', p:[1766.9,1600.2], h:50, t:"Opened in 2002. The tilted steel cone holds the hot shop."},
 {id:'dome',    n:'Tacoma Dome', p:[1851,1760], h:40, t:"Opened in 1983, one of the largest wood-domed arenas in the world."},
 {id:'port',    n:'Port of Tacoma', p:[1962,1328], h:60, t:"Container cranes on the tideflats, one of the busiest ports in the Northwest."},
 {id:'cheney',  n:'Cheney Stadium', p:[1026.0,1736.6], h:26, t:"Home of the Tacoma Rainiers since 1960."},
 {id:"ups", rr:185, n:"University of Puget Sound", p:[1222.0, 1300.0], h:26, nu:1, t:"Founded in 1888. The Tudor Gothic campus opened here in 1924 with Jones Hall. Home of the Loggers."},
 {id:"uwt", n:"UW Tacoma", p:[1722.0, 1622.0], h:22, nu:1, t:"A University of Washington campus set in restored brick warehouses above Pacific Avenue."},
 {id:"history", n:"Washington State History Museum", p:[1742.0, 1618.1], h:26, nu:1, t:"Its brick vaults echo the arches of Union Station next door. It opened in 1996."},
 {id:"tam", n:"Tacoma Art Museum", p:[1736.4, 1569.7], h:18, nu:1, t:"Bands of stainless steel wrap this museum of Northwest art on Pacific Avenue."},
 {id:"lemay", n:"America’s Car Museum", p:[1807.9, 1765.5], h:22, nu:1, t:"The LeMay museum’s long silver building shows off hundreds of classic cars."},
 {id:"pantages", n:"Pantages Theater", p:[1694.5, 1446.2], h:26, nu:1, t:"A 1918 vaudeville house, restored as one of downtown’s main stages."},
 {id:"elks", n:"McMenamins Elks Temple", p:[1685.7, 1390.7], h:26, nu:1, t:"A 1916 lodge that sat empty for decades, reopened in 2019 as a hotel and music hall."},
 {id:"stjoe", n:"St. Joseph Medical Center", p:[1603.2, 1606.2], h:52, nu:1, t:"The curving concrete tower with porthole windows was designed by Bertrand Goldberg and finished in 1974."},
 {id:"rosary", n:"Holy Rosary Church", p:[1697.1, 1816.8], h:56, nu:1, t:"The brick Gothic church by I-5, dedicated in 1921. Its copper spire can be seen for miles."},
 {id:"presby", n:"First Presbyterian Church", p:[1611.5, 1297.3], h:44, nu:1, t:"Ralph Adams Cram designed this 1925 church. The tower is 165 feet tall."},
 {id:"seaport", n:"Foss Waterway Seaport", p:[1730.7, 1394.0], h:22, nu:1, t:"A maritime museum in a huge wooden wharf building from the city’s wheat shipping days."},
 {id:"zoo", n:"Point Defiance Zoo & Aquarium", p:[763.2, 591.4], h:18, nu:1, t:"The zoo began in 1905. Look for the entrance arch and the round aquarium."},
 {id:"nisq", n:"Fort Nisqually", p:[617.5, 609.5], h:18, nu:1, t:"A living history fort in the park, rebuilt from the old Hudson’s Bay Company trading post."},
 {id:"annie", n:"Annie Wright Schools", p:[1469.3, 1200.4], h:24, nu:1, t:"Founded in 1884. These Tudor Gothic brick halls on Tacoma Avenue opened in 1924."},
 {id:"bog", n:"Chihuly Bridge of Glass", p:[1754.4, 1604.2], h:26, nu:1, t:"Opened in 2002. The footbridge crosses I-705 to the Museum of Glass, past two blue crystal towers."},
 {id:"rialto", n:"Rialto Theater", p:[1678.7, 1446.6], h:20, nu:1, t:"A 1918 movie palace on South 9th, now part of the downtown theater district."},
 {id:"temple", n:"Temple Theatre", p:[1631.2, 1310.2], h:26, nu:1, t:"Built in the 1920s as a Masonic hall. Its columns look out over the Stadium District."},
 {id:"armory", n:"Tacoma Armory", p:[1614.7, 1476.9], h:28, nu:1, t:"The National Guard finished this brick castle in 1908."},
 {id:"steps", n:"Spanish Steps", p:[1687.25, 1394.8], h:12, nu:1, t:"White stairs beside the Elks Temple, from Broadway down to Commerce."},
 {id:"fireman", n:"Fireman’s Park", p:[1716.6, 1412.2], h:20, nu:1, t:"A lookout over the port at Ninth and A. A tall pole stood here from 1903 until the city took it down in 2021."},
 {id:"buddhist", n:"Tacoma Buddhist Temple", p:[1684.6, 1594.7], h:20, nu:1, t:"Home to a congregation that goes back more than a century."},
 {id:"fireboat", n:"Fireboat No. 1", p:[1224.3, 974.9], h:16, nu:1, t:"Built in 1929, she guarded the waterfront until the 1980s. Now she rests on shore at Marine Park."},
 {id:"recon", n:"Chinese Reconciliation Park", p:[1473, 1105], h:22, nu:1, t:"It remembers the Chinese community forced out of Tacoma in 1885. The pavilion was a gift from Fuzhou, China."},
 {id:"dune", rr:140, rad:300, n:"Dune Peninsula", p:[890.3, 568], h:22, nu:1, t:"Opened in 2019 and named for the novel by Frank Herbert, who was born in Tacoma."},
 {id:"owen", n:"Owen Beach", p:[664, 451], h:16, nu:1, t:"The beach in Point Defiance Park, with kayaks and driftwood."},
 {id:"mouse", n:"Blue Mouse Theatre", p:[1131.2, 1157.5], h:16, nu:1, t:"Open since 1923. Dale Chihuly designed the neon mice running over the marquee."},
 {id:"freight", rad:130, n:"Freighthouse Square", p:[1856.3, 1703.9], h:18, nu:1, t:"The long old freight house by the tracks is now shops and Tacoma Dome Station."},
 {id:"tcc", rr:140, rad:260, n:"Tacoma Community College", p:[716.0, 1590.0], h:18, nu:1, t:"Low halls among the firs on the west side of town."},
 {id:"browns", n:"Browns Point Lighthouse", p:[1648.4, 569.6], h:16, nu:1, t:"The small concrete light from 1933 marks the north side of Commencement Bay."},
 {id:"java", n:"Bob’s Java Jive", p:[1410.8, 1842.2], h:20, nu:1, t:"A bar inside a 25-foot coffee pot. The Ventures played here early on."},
 {id:"carr", n:"Job Carr Cabin", p:[1361.8, 1107.5], h:12, nu:1, t:"A copy of the cabin Job Carr built in Old Town in the 1860s. It was also the first post office."},
 {id:"jerry", n:"Little Jerry’s", p:[1676.2, 2701.4], h:12, nu:1, t:"A breakfast and burger spot just north of 84th, done up from wall to wall in Seinfeld memorabilia."},
 {id:"mall", n:"Tacoma Mall", p:[1381, 2097.5], h:16, nu:1, t:"The big mall beside I-5. It opened in the mid-1960s with The Bon Marché."},
 {id:"lincoln", n:"Lincoln High School", p:[1658, 1948], h:22, nu:1, t:"The brick high school of the South End, home of the Abes, open since 1914."},
 {id:"wapato", n:"Wapato Park", p:[1511, 2425], h:12, nu:1, t:"A lake with a loop trail in the South End, a short walk from I-5."},
 {id:"bandi", n:"B&I Marketplace", p:[1182.6, 2662], h:14, nu:1, t:"The old circus store on South Tacoma Way. Ivan the gorilla lived here for years and drew crowds from all over."}
];
LM.forEach(l=>{l.x=wx(l.p[0]);l.z=wz(l.p[1]);l.img='art/'+l.id+'.jpg'});
const ITEMS={jerry:"a stack of pancakes",mall:"three shopping bags",lincoln:"a box of trophies",wapato:"a picnic basket",bandi:"a carousel horse",bog:"a box of glass shapes",rialto:"film reels",temple:"a stack of folding chairs",armory:"marching drums",steps:"flower pots",fireman:"fire hoses",buddhist:"paper lanterns",fireboat:"a brass nozzle",recon:"tea and dumplings",dune:"picnic baskets",owen:"a stack of kayak paddles",mouse:"a tub of popcorn",freight:"boxes for the market",tcc:"a stack of notebooks",browns:"a new lamp",ups:"a stack of textbooks",uwt:"a box of lab gear",history:"a crate of old photos",tam:"a wrapped painting",lemay:"a classic hubcap",pantages:"stage costumes",elks:"a keg of root beer",stjoe:"get-well flowers",rosary:"a box of candles",presby:"choir robes",seaport:"a coil of rope",zoo:"a bucket of fish",nisq:"a bundle of furs",annie:'school bells',java:"a sack of coffee beans",carr:"a bag of mail",glass:'a crate of blown glass',dome:'concert gear',port:'a shipping manifest',cheney:'a box of baseballs',ferry:'ferry tickets',airport:'a pilot’s headset',stadium:'band uniforms',wright:'a tray of orchids',union:'court papers',cityhall:'clock parts',pagoda:'wedding flowers',ruston:'a hot pizza order',waterfront:'fresh fish and chips',titlow:'beach chairs',narrows:'toll booth coffee',murray:'bridge paint'};
const RIDERS=['Skyler','Andrew','Jamar','Mark','Dan','Bill','Brian'];
const CHAT=["Take Ruston Way if you can. Best view in town.","You ever see the mountain this clear?","Watch the speed on the bridge, it gets windy.","I could go for a burger on 6th Ave after this.","Smells like the tideflats today.","Nice ride. Is that new paint?","Mind the potholes. Grit City, baby.","My cousin swears he saw an octopus under the Narrows.","Turn the radio up!","You missed the turn. Kidding. Maybe."];
const PAINTS=[['Forest green',0x23493a,0],['Midnight black',0x16181c,60],['Silver',0xb4bac0,60],['Rainier white',0xeef0ee,60],['Cherry red',0xa3151c,90],['Sound blue',0x1d4f91,90],['Sunset orange',0xd9661a,120]];
const WHEELS=[['Stock silver',0xb9bec4,0],['Blackout',0x1b1b1d,80],['Gold',0xc9a23a,150]];
const CARS=[['Cascade sedan',0],['Pickup truck',400],['Sports coupe',1200],['Lifted truck',1800],['Police cruiser',0,()=>(st.sc.esc4||0)>=4,'Lose the police at 4 stars'],['Muscle car',2400],['The Destiny',0,()=>(st.fl||[]).length>=50,'Find all 50 glass floats'],['Evergreen SUV',0]];
const RACES=[
 {id:'b2d',n:'Bridge to Dome',d:'Across the Narrows and down Highway 16',p:[[330,1120],[475,1300],[650,1385],[830,1460],[940,1700],[1150,1803],[1500,1800],[1790,1775]]},
 {id:'wf',n:'Waterfront Run',d:'Point Ruston to Old City Hall along the bay',p:[[925,700],[1010,790],[1140,930],[1290,1014],[1393,1086],[1500,1152],[1600,1268],[1712,1406]]},
 {id:'fmd',n:'Five Mile Drive',d:'A loop through Point Defiance Park',p:[[805,640],[720,600],[640,640],[560,560],[480,420],[520,380],[620,470],[720,540],[805,640]]},
 {id:'dtd',n:'Downtown Dash',d:'Tacoma Dome to Stadium High through downtown',p:[[1851,1760],[1770,1660],[1733,1592],[1712,1500],[1712,1440],[1640,1310],[1600,1260]]},
 {id:'six',n:'Sixth Avenue Run',d:'Titlow Beach across town to Wright Park',p:[[430,1540],[640,1405],[850,1400],[1080,1395],[1300,1385],[1480,1375],[1595,1345]]},
 {id:'tide',n:'Tideflats Sprint',d:'Cheney Stadium to the Port cranes',p:[[1040,1740],[1250,1770],[1480,1800],[1700,1790],[1851,1760],[1900,1600]]}
];
const STREETS=['Gritstone Ave','Destiny Way','Foundry St','Rainier View Dr','Tideflat Ln','Smelter Row','Cedar Fog Ct','Narrows Bluff Rd'];

/* ---------- saved state ---------- */
const KEY='tacomaCruise1';
let st={found:[],cash:0,done:0,pos:null,view:3,env:'day',big:false,left:false,slow:false,paint:0,wheel:0,car:0,own:{p:[0],w:[0],c:[0]},best:{},pins:[],radio:0};
try{Object.assign(st,JSON.parse(localStorage.getItem(KEY)||'{}'))}catch(e){}
const hot=window.claude&&window.claude.hot;
if(hot&&hot.data&&hot.data.found)Object.assign(st,hot.data);
if(!st.own)st.own={p:[0],w:[0],c:[0]};if(!st.best)st.best={};if(!st.pins)st.pins=[];
// picture level: 0 best, 1 balanced, 2 fast, 3 fastest. 'auto' moves between them by itself (see ui.js)
if(!st.q){st.q=st.slow?'fast':'auto';st.lv=st.slow?2:0}st.lv=st.lv|0;st.slow=st.lv>1;
function save(){st.pos=[car.x,car.z,car.h];try{localStorage.setItem(KEY,JSON.stringify(st))}catch(e){}}

/* ---------- renderer & scene ---------- */
const renderer=new THREE.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'});
const scene=new THREE.Scene();
const FOG=new THREE.Color(0x8fb9dc);
const baseFov=62,camera=new THREE.PerspectiveCamera(baseFov,1,0.5,12000);
/* iPhones close a page that uses too much memory. There, large signs, car pictures and photo boards go to the graphics chip at half size; the ground, streets, houses and buildings stay sharp */
if(IOS)try{const G=renderer.getContext(),t0=G.texImage2D.bind(G),box=document.createElement('canvas'),bx=box.getContext('2d');G.texImage2D=function(...q){const m=q[q.length-1];if(q.length===6&&q[1]===0&&m&&(m instanceof HTMLImageElement||m instanceof HTMLCanvasElement)&&Math.max(m.width,m.height)>=600&&Math.max(m.width,m.height)<1900&&!/tacoma|masks|houses|bldg|broof|sky|asphalt/.test(m.src||'')){box.width=Math.max(1,m.width>>1);box.height=Math.max(1,m.height>>1);bx.drawImage(m,0,0,box.width,box.height);q[5]=box;const r=t0(...q);box.width=box.height=1;return r}return t0(...q)}}catch(e){}
function resize(){renderer.setPixelRatio(Math.min(devicePixelRatio||1,[2,1.6,1.25,.9][st.lv||0])*(window.RSCALE||1));renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()}
addEventListener('resize',resize);resize();
const hemi=new THREE.HemisphereLight(0xdfefff,0x56604a,0.95);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff2d8,0.75);sun.position.set(-0.5,1,0.35);scene.add(sun);
/* real sun shadows close to the car. They are drawn again only after moving a little, so they cost almost nothing between updates */
THREE.ShaderChunk.shadowmap_pars_fragment=THREE.ShaderChunk.shadowmap_pars_fragment.replace(/#else\s*shadow = texture2DCompare\( shadowMap, shadowCoord\.xy, shadowCoord\.z \);/,`#else
 vec2 tx=1./shadowMapSize,pu=shadowCoord.xy*shadowMapSize,fu=fract(pu),bu=(floor(pu)+.5)*tx;vec3 wx3=vec3(1.-fu.x,1.,fu.x)*.5,wy3=vec3(1.-fu.y,1.,fu.y)*.5;shadow=0.;
 #define SR(o,w) shadow+=w*(wx3.x*texture2DCompare(shadowMap,bu+tx*vec2(-1.,o),shadowCoord.z)+wx3.y*texture2DCompare(shadowMap,bu+tx*vec2(.0,o),shadowCoord.z)+wx3.z*texture2DCompare(shadowMap,bu+tx*vec2(1.,o),shadowCoord.z));
 SR(-1.,wy3.x)SR(0.,wy3.y)SR(1.,wy3.z)
`);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.BasicShadowMap;renderer.shadowMap.autoUpdate=false;
const SHD=72,sunDir=sun.position.clone().normalize();scene.add(sun.target);sun.shadow.mapSize.set(IOS?1024:2048,IOS?1024:2048);Object.assign(sun.shadow.camera,{left:-SHD,right:SHD,top:SHD,bottom:-SHD,near:20,far:520});sun.shadow.bias=-.0007;sun.shadow.normalBias=.05;
const shX=new THREE.Vector3(0,1,0).cross(sunDir).normalize(),shY=sunDir.clone().cross(shX);let shAt=null,shOn=null;
function updateSun(force){const on=st.lv<2&&env.sun>.3;if(!sun.castShadow)sun.castShadow=true;/* never switched off: that rebuilds every shader in the city at once and locks a phone up for many seconds. To drop shadows the shadow box is parked far away, and nothing falls inside it */
 if(on!==shOn){shOn=on;shAt=null;if(!on){sun.target.position.set(9e4,0,9e4);sun.position.copy(sun.target.position).addScaledVector(sunDir,260);sun.updateMatrixWorld();sun.target.updateMatrixWorld();renderer.shadowMap.needsUpdate=true}}shared.shK.value=on?1:0;if(!on)return;
 const x=camera.position.x*.4+car.x*.6+Math.sin(car.h)*30,z=camera.position.z*.4+car.z*.6-Math.cos(car.h)*30;if(!force&&shAt&&Math.hypot(x-shAt[0],z-shAt[1])<11)return;shAt=[x,z];
 // hold the picture on whole shadow dots, or edges crawl while driving
 const p=new THREE.Vector3(x,hAt(x,z),z),q=2*SHD/2048,a=p.dot(shX),b=p.dot(shY);p.addScaledVector(shX,Math.round(a/q)*q-a).addScaledVector(shY,Math.round(b/q)*q-b);
 sun.target.position.copy(p);sun.position.copy(p).addScaledVector(sunDir,260);sun.updateMatrixWorld();sun.target.updateMatrixWorld();renderer.shadowMap.needsUpdate=true}
const casts=m=>{m.castShadow=true;if(m.material.alphaTest)m.customDepthMaterial=new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,map:m.material.map,alphaTest:m.material.alphaTest,side:THREE.DoubleSide});return m};
const headL=new THREE.PointLight(0xfff0c8,0,62,2);scene.add(headL);

const skyTex=new THREE.TextureLoader().load('art/sky.jpg');skyTex.wrapS=THREE.MirroredRepeatWrapping;skyTex.minFilter=THREE.LinearFilter;skyTex.generateMipmaps=false;
const skyU={map:{value:skyTex},fogColor:{value:FOG},tint:{value:new THREE.Vector3(1,1,1)},flatC:{value:new THREE.Color(0x9aa4ac)},flatMix:{value:0},mu:{value:.507},hz:{value:.135},mz:{value:2.2}};
const SKYS={sky:[skyTex,.507,.135]};
function setSky(n){if(!SKYS[n]){const t=new THREE.TextureLoader().load('art/'+n+'.jpg');t.wrapS=THREE.MirroredRepeatWrapping;t.minFilter=THREE.LinearFilter;t.generateMipmaps=false;SKYS[n]=[t,.497,n==='sky_night'?.1:n==='sky_fog'?.3:.128]}const k=SKYS[n];skyU.map.value=k[0];skyU.mu.value=k[1];skyU.hz.value=k[2];skyU.mz.value=n==='sky'?2.2:1}
const sky=new THREE.Mesh(new THREE.SphereGeometry(10000,48,24),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:skyU,
 vertexShader:'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform sampler2D map;uniform vec3 fogColor,tint,flatC;uniform float flatMix,mu,hz,mz;varying vec3 d;void main(){vec3 n=normalize(d);float az=atan(n.x,-n.z);float el=asin(clamp(n.y,-1.,1.));
 float a=mod(az-2.264+3.14159,6.28318)-3.14159,A=abs(a)/3.14159;float v=clamp(hz+el/.62,.01,.995);
 // on a clear day the mountain stands taller and sharper than the hazy photo has it
 float w=mz>1.01?smoothstep(.78,.52,abs(a))*smoothstep(.32,.19,el):0.;vec2 uv=vec2(clamp(mu+a/3.14159,.004,.996),v);vec3 c=texture2D(map,uv).rgb;
 if(w>0.){vec2 uz=vec2(mu+a/3.14159/1.8,hz+(v-hz)/mz);vec3 m=texture2D(map,uz).rgb,sk=texture2D(map,vec2(uz.x+.22,uz.y)).rgb;float k=smoothstep(.015,.09,m.r-sk.r);m=mix(m,clamp(m+(m-sk)*1.3,0.,1.),k);c=mix(c,m,w);}
 vec3 bk=texture2D(map,vec2(.05+(1.-A)*.5,v)).rgb;c=mix(c,bk,smoothstep(.33,.47,A))*tint;c=mix(c,flatC,flatMix);
 c=mix(fogColor,c,smoothstep(-.01,mix(.06,.012,w),el));gl_FragColor=vec4(c,1.);}`}));
sky.renderOrder=-2;scene.add(sky);

/* ---------- ground: base photo everywhere, sharp close-up tiles near the car ---------- */
function noiseTex(){const c=document.createElement('canvas');c.width=c.height=256;const g=c.getContext('2d'),d=g.createImageData(256,256);
 let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647;
 for(let i=0;i<d.data.length;i+=4){d.data[i]=r()*255;d.data[i+1]=r()*255;d.data[i+2]=r()*255;d.data[i+3]=255}
 g.putImageData(d,0,0);g.globalAlpha=.5;g.filter='blur(2px)';g.drawImage(c,0,0);
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t}
function tile(src){const t=new THREE.TextureLoader().load(src);t.wrapS=t.wrapT=THREE.RepeatWrapping;return t}
let REAL=null,maskData=null,houseOK=null,streetM=null;
function mask(x,z,ch){const px=Math.round(x/S+W/2),py=Math.round(z/S+HO);
 if(px<2||py<2||px>W-3||py>H-3)return ch===1?255:0;return maskData[(py*W+px)*4+ch]}
const onStreet=(x,z)=>{const px=Math.round(x/S+W/2),py=Math.round(z/S+HO);return!!streetM&&px>=0&&py>=0&&px<W&&py<H&&streetM[py*W+px]>100};
const isWater=(x,z)=>mask(x,z,1)>110&&!onStreet(x,z);
/* hills: no elevation data here, so the land rises with distance from the water (bluffs at the shore, a plateau inland) */
const TG=40,TNX=Math.ceil(W*S/TG)+1,TNZ=Math.ceil(H*S/TG)+1;let HT=null;
function hGround(x,z){if(!HT)return 0;const fx=clamp((x-wx(0))/TG,0,TNX-1.001),fz=clamp((z-wz(0))/TG,0,TNZ-1.001),i=fx|0,j=fz|0,u=fx-i,v=fz-j,k=j*TNX+i,a=HT[k],b=HT[k+1],c=HT[k+TNX],d=HT[k+TNX+1];
 return u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v)}
const DECK={ready:false};
function hAt(x,z){if(DECK.ready){const dx=x-DECK.x,dz=z-DECK.z,t=(dx*DECK.ux+dz*DECK.uz)/DECK.L;if(t>=0&&t<=1&&Math.abs(dx*DECK.uz-dz*DECK.ux)<34)return DECK.a+(DECK.b-DECK.a)*t}return hGround(x,z)}
function buildTerrain(e){HT=new Float32Array(e.length);for(let i=0;i<e.length;i++)HT[i]=e[i]/10;
 const x=wx(BR.A[0]),z=wz(BR.A[1]),x2=wx(BR.B[0]),z2=wz(BR.B[1]),L=Math.hypot(x2-x,z2-z);Object.assign(DECK,{x,z,L,ux:(x2-x)/L,uz:(z2-z)/L,a:hGround(x,z)+1,b:hGround(x2,z2)+1,ready:true});
 for(let j=0;j<TNZ;j++)for(let i=0;i<TNX;i++){const dx=wx(0)+i*TG-x,dz=wz(0)+j*TG-z,t=(dx*DECK.ux+dz*DECK.uz)/L,lat=Math.abs(dx*DECK.uz-dz*DECK.ux),k=j*TNX+i;if(lat>110||t<-.3||t>1.3)continue;const w=clamp((110-lat)/45,0,1);
  if(t>=0&&t<=1){const h=DECK.a+(DECK.b-DECK.a)*t,edge=Math.min(t,1-t)*L;if(HT[k]>h-1.5)HT[k]+=((edge<TG*1.5?h-.3:h-2)-HT[k])*w}else{const o=t<0?-t:t-1,h=t<0?DECK.a:DECK.b,q=clamp(1-(o*L-TG*1.5)/(.22*L),0,1);HT[k]+=(h-.25-HT[k])*q*w}}
 brG.position.set(0,(DECK.a+DECK.b)/2,0)}
function buildGround(){const n=TNX*TNZ,pos=new Float32Array(n*3),uv=new Float32Array(n*2),idx=[],X1=wx(W),Z1=wz(H);
 for(let j=0;j<TNZ;j++)for(let i=0;i<TNX;i++){const x=Math.min(wx(0)+i*TG,X1),z=Math.min(wz(0)+j*TG,Z1),k=j*TNX+i;pos[k*3]=x;pos[k*3+1]=HT[k];pos[k*3+2]=z;uv[k*2]=(x-wx(0))/(W*S);uv[k*2+1]=1-(z-wz(0))/(H*S);
  if(i<TNX-1&&j<TNZ-1)idx.push(k,k+TNX,k+1,k+1,k+TNX,k+TNX+1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setAttribute('uv',new THREE.BufferAttribute(uv,2));g.setIndex(idx);const m=new THREE.Mesh(g,groundMat);m.frustumCulled=false;scene.add(m);
 // past the edge of the map the shore, water and land carry on toward the horizon
 const p=[],u=[],ix=[],X0=wx(0),Z0=wz(0),strip=(n,f)=>{const b=p.length/3;for(let i=0;i<n;i++){const [a,c,ox,oz]=f(i),h=HT[c*TNX+a],x=Math.min(X0+a*TG,X1),z=Math.min(Z0+c*TG,Z1);[0,5200].forEach(o=>{p.push(x+ox*o,h,z+oz*o);u.push((x-X0)/(W*S),1-(z-Z0)/(H*S))});if(i){const k=b+i*2;ix.push(k-2,k-1,k,k,k-1,k+1)}}};
 strip(TNZ,j=>[TNX-1,j,1,0]);strip(TNZ,j=>[0,j,-1,0]);strip(TNX,i=>[i,0,0,-1]);strip(TNX,i=>[i,TNZ-1,0,1]);const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.Float32BufferAttribute(p,3));G.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));G.setIndex(ix);const M=groundMat.clone();Object.assign(M.uniforms,shared,{map:groundMat.uniforms.map,hiMode:groundMat.uniforms.hiMode});M.side=THREE.DoubleSide;const e=new THREE.Mesh(G,M);e.frustumCulled=false;scene.add(e)}
const shared={masks:{value:null},detail:{value:noiseTex()},asphT:{value:tile('art/asphalt.jpg')},grassT:{value:tile('art/grass.jpg')},seaT:{value:null},watT:{value:tile('art/water.jpg')},camPos:{value:new THREE.Vector3()},fogColor:{value:FOG},
 amb:{value:new THREE.Vector3(1,1,1)},carPos:{value:new THREE.Vector3()},carDir:{value:new THREE.Vector2(0,-1)},time:{value:0},fogD:{value:9e-8},hl:{value:0},wet:{value:0},season:{value:0},yardT:{value:null},yardK:{value:0},shT:{value:null},shM:{value:null},shK:{value:0}};
const GV=`varying vec2 vUv,vUvG;varying vec3 vW;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vUvG=vec2(w.x/${(W*S).toFixed(1)}+.5,${(1-HO/H).toFixed(6)}-w.z/${(H*S).toFixed(1)});gl_Position=projectionMatrix*viewMatrix*w;}`;
const GF=`precision highp float;uniform sampler2D map,masks,detail,asphT,grassT,seaT,watT;uniform vec3 camPos,fogColor,amb,carPos;uniform vec2 carDir;uniform float time,fogD,hl,wet,hiMode,season,shK,yardK;uniform sampler2D yardT,shT;uniform mat4 shM;
#include <packing>
float shd(vec2 u,float z){return step(unpackRGBAToDepth(texture2D(shT,u)),z);}
varying vec2 vUv,vUvG;varying vec3 vW;
vec3 lawn(float n1,float n3,float d){vec3 l1=texture2D(grassT,vW.xz*.19).rgb,l2=texture2D(grassT,vW.zx*.043+.37).rgb;vec3 lw=mix(l1,l2,.42);float ll=dot(lw,vec3(.33));lw=mix(vec3(ll),lw,.62);lw=mix(lw,ll*vec3(.72,1.12,.5),.45)*(.8+.34*n1)*mix(vec3(1.03,1.,.86),vec3(.9,1.,.9),smoothstep(.3,.7,n3));lw*=1.+(texture2D(detail,vW.xz*1.3).r-.5)*.5*(1.-smoothstep(10.,60.,d));return lw;}
 void main(){vec3 base=texture2D(map,vUv).rgb;vec3 m=texture2D(masks,vUvG).rgb;
 // the causeway's new shoulders: the close-up photos still show open water there
 bool nl=hiMode>.5&&vUvG.x>.972&&vUvG.y>0.5716&&vUvG.y<0.7469&&m.g<.5&&base.b>base.r*.97;if(nl)base=vec3(.33,.38,.21);float d=distance(vW,camPos);
 float near=1.-smoothstep(120.,1100.,d);
 float n1=texture2D(detail,vW.xz*.035).r,n2=texture2D(detail,vW.xz*.45).g,n3=texture2D(detail,vW.xz*.006).b;
 vec3 col;
 if(hiMode>.5){float cl=1.-smoothstep(18.,170.,d);float lum=dot(base,vec3(.33));float gn=smoothstep(.0,.06,base.g-max(base.r,base.b));float n4=texture2D(detail,vW.xz*1.7).r;
  vec3 gd=texture2D(grassT,vW.xz*.16).rgb;gd*=lum/max(.12,dot(gd,vec3(.33)));vec3 cd=base*(.62+.76*dot(texture2D(asphT,vW.xz*.12).rgb,vec3(.33))/.5);
  col=mix(base*1.06*(1.+near*(n2-.5)*.16),mix(cd,gd*.95,gn*.5)*(1.+(n4-.5)*.18),cl*.6);}
 else{base=pow(base,vec3(.9))*1.08;col=base*(1.+near*((n1-.5)*.4+(n2-.5)*.22))*(.94+.12*n3);
  vec3 gr=texture2D(grassT,vW.xz*.03).rgb;float green=smoothstep(.0,.07,base.g-max(base.r,base.b))*near;
  col=mix(col,gr*(.55+.9*dot(base,vec3(.33))),green*.6);
  float road=smoothstep(.28,.5,m.r);vec3 asph=texture2D(asphT,vW.xz*.045).rgb*(.8+.25*n1);col=mix(col,asph,road*(.35+.6*near));}
 float w=smoothstep(.4,.6,m.g);
 // everything else up close: keep the photo's colours but drop its smear, and draw real grass, soil or paving in them
 float pv=yardK*texture2D(yardT,vec2(vUvG.x,1.-vUvG.y)).a;
 {float op=(1.-w)*(1.-smoothstep(120.,300.,d));if(op>.004){vec3 lf=texture2D(map,vUv,hiMode>.5?5.:3.2).rgb*1.06;if(nl)lf=base;float veg=smoothstep(-.004,.03,lf.g-lf.b)*smoothstep(-.09,-.02,lf.g-lf.r)*(1.-pv);lf=mix(lf,vec3(.3+.45*dot(lf,vec3(.33)))*vec3(1.,.99,.96),pv*.85);
  float ll0=dot(lf,vec3(.33)),ll=min(.44,ll0);vec3 gw=lawn(n1,n3,d)*(.5+1.25*ll);float dry=smoothstep(.62,.8,n3+.35*(n1-.5)+.6*max(0.,lf.r-lf.g));
  vec3 wild=mix(gw,gw*vec3(1.32,1.02,.86)+vec3(.05,.035,.01),dry);vec3 pave=lf*min(1.,.5/max(.01,ll0))*(.42+.95*dot(texture2D(asphT,vW.xz*.11).rgb,vec3(.33)))*(.84+.26*n1)*(1.+(texture2D(detail,vW.xz*1.1).r-.5)*.22);
  col=mix(col,mix(pave,wild,veg),op*mix(.72,.95,veg));}}
 // front and back yards: real lawn up close instead of the stretched satellite photo
 float yd=yardK*texture2D(yardT,vec2(vUvG.x,1.-vUvG.y)).r*(1.-pv)*(1.-w)*(1.-smoothstep(150.,340.,d));
 if(yd>.004){vec3 lw=lawn(n1,n3,d);lw*=.72+.7*dot(base,vec3(.33));col=mix(col,lw*1.08,min(1.,yd*1.25)*.94);}
 float gy=dot(col,vec3(.33));
 if(season>1.5){float sn=smoothstep(.25,.6,.55+.5*(n3-.5)+.25*(n1-.5));vec3 sg=mix(vec3(.86,.9,.95),texture2D(seaT,vW.xz*.11).rgb*1.02,1.-smoothstep(30.,260.,d));col=mix(col,sg*(.85+.25*n1),sn*.82*(1.-w));}
 else if(season>.5){float gf=smoothstep(.0,.05,col.g-max(col.r,col.b));col=mix(col,vec3(.62,.38,.14)*(.5+1.3*gy),gf*(.35+.4*step(.62,n2)));col=mix(col,texture2D(seaT,vW.xz*.37).rgb*(.35+1.2*gy),gf*.7*(1.-smoothstep(20.,150.,d)));}
 vec2 u=vW.xz*.012+vec2(time*.02,time*.013);
 float wn=texture2D(detail,u).r*.55+texture2D(detail,u*3.1-time*.03).g*.45;
 vec3 wc=mix(vec3(.05,.17,.24),vec3(.42,.62,.72),smoothstep(.5,.82,wn));
 vec3 wp=(texture2D(watT,vW.xz*.021+vec2(time*.008,time*.005)).rgb+texture2D(watT,vW.zx*.0127-vec2(time*.006,time*.004)).rgb)*1.25;wc=mix(mix(wc,vec3(dot(wc,vec3(.33))),.35),wp*(.7+.5*wn)+vec3(.05,.06,.065),.85)*vec3(.72,.74,.8);
 col=mix(col,mix(base,wc,mix(.6,.85,near)),w);
 col*=mix(1.,.74,wet*(1.-w));
 if(shK>.5){vec4 sc=shM*vec4(vW,1.);vec2 e=abs(sc.xy-.5);if(max(e.x,e.y)<.495&&sc.z<1.){float z=sc.z-.0008,tx=1./2048.;vec2 pu=sc.xy*2048.,fu=fract(pu),bu=(floor(pu)+.5)*tx;vec3 wa=vec3(1.-fu.x,1.,fu.x)*.5,wb=vec3(1.-fu.y,1.,fu.y)*.5;float s=0.;for(int i=0;i<3;i++){float o=float(i)-1.,w3=i==0?wb.x:i==1?wb.y:wb.z;s+=w3*(wa.x*shd(bu+vec2(-tx,o*tx),z)+wa.y*shd(bu+vec2(0.,o*tx),z)+wa.z*shd(bu+vec2(tx,o*tx),z));}col*=mix(vec3(1.),vec3(.5,.54,.62),s*(1.-smoothstep(.4,.495,max(e.x,e.y))));}}
 vec3 lit=col*amb;
 vec2 dd=vW.xz-carPos.xz;float al=dot(dd,carDir);float la=abs(dot(dd,vec2(-carDir.y,carDir.x)));
 float h=hl*smoothstep(1.,6.,al)*exp(-al/60.)*(1.-smoothstep(0.,1.,la/(al*.5+3.)));
 lit+=col*h*1.7+wet*h*vec3(.25);
 float f=1.-exp(-d*d*fogD);
 gl_FragColor=vec4(mix(lit,fogColor,f),1.);}`;
function gMat(tex,hi){return new THREE.ShaderMaterial({uniforms:Object.assign({map:{value:tex},hiMode:{value:hi}},shared),vertexShader:GV,fragmentShader:GF,polygonOffset:!!hi,polygonOffsetFactor:-2,polygonOffsetUnits:-2})}
const groundMat=gMat(null,0);
const T17=new Set("0_0 1_0 5_0 6_0 7_0 8_0 0_1 1_1 7_1 8_1 0_2 1_2 3_2 4_2 14_2 15_2 0_3 1_3 3_3 4_3 5_3 13_3 14_3 15_3 0_4 1_4 2_4 4_4 5_4 6_4 7_4 12_4 13_4 14_4 15_4 0_5 1_5 2_5 4_5 5_5 6_5 7_5 12_5 13_5 14_5 15_5 0_6 1_6 2_6 3_6 5_6 6_6 7_6 8_6 0_7 1_7 2_7 3_7 5_7 6_7 7_7 8_7 9_7 0_8 1_8 2_8 4_8 5_8 6_8 7_8 8_8 9_8 10_8 11_8 14_8 15_8 0_9 1_9 2_9 3_9 4_9 5_9 6_9 7_9 8_9 9_9 10_9 11_9 12_9 14_9 15_9 0_10 1_10 3_10 4_10 5_10 6_10 7_10 8_10 9_10 10_10 11_10 12_10 13_10 14_10 15_10 0_11 2_11 3_11 4_11 5_11 6_11 7_11 8_11 9_11 10_11 11_11 12_11 13_11 14_11 15_11 2_12 3_12 4_12 5_12 6_12 7_12 8_12 9_12 10_12 11_12 12_12 13_12 14_12 15_12 1_13 2_13 3_13 4_13 5_13 6_13 7_13 8_13 9_13 10_13 11_13 12_13 13_13 14_13 15_13 1_14 2_14 3_14 4_14 5_14 6_14 7_14 8_14 9_14 10_14 11_14 12_14 13_14 14_14 15_14 3_15 4_15 5_15 6_15 7_15 8_15 9_15 10_15 11_15 12_15 13_15 14_15 15_15 3_16 4_16 5_16 6_16 7_16 8_16 9_16 10_16 11_16 12_16 13_16 14_16 15_16 3_17 4_17 5_17 6_17 7_17 8_17 9_17 10_17 11_17 12_17 13_17 14_17 15_17 3_18 4_18 5_18 6_18 7_18 8_18 9_18 10_18 11_18 12_18 13_18 14_18 15_18 3_19 4_19 5_19 6_19 7_19 8_19 9_19 10_19 11_19 12_19 13_19 14_19 15_19 3_20 4_20 5_20 6_20 7_20 8_20 9_20 10_20 11_20 12_20 13_20 14_20 15_20 3_21 4_21 5_21 6_21 7_21 8_21 9_21 10_21 11_21 12_21 13_21 14_21 15_21 3_22 4_22 5_22 6_22 7_22 8_22 9_22 10_22 11_22 12_22 13_22 14_22 15_22".split(' '));
// the two sharpest map layers travel in packs of up to four neighbouring tiles
let PACKS=null;const packs=new Map(),packIdx=fetch('packs.json').then(r=>r.json()).then(j=>PACKS=j);
// sharp map squares join the world one at a time (see fluid.js), never a dozen in one frame
const TILEQ=[];function tilePump(n){while(n>0&&TILEQ.length)if(!TILEQ.shift()())n--}
// the picture is decoded off the main thread and handed straight to the graphics chip: no canvas in between, no pause while driving
// some Safari versions take the flip option and quietly ignore it, which would lay the ground upside down. A two-pixel picture tells which kind this is
const FLIPOK=(async()=>{try{const c=document.createElement('canvas');c.width=1;c.height=2;const g=c.getContext('2d',{willReadFrequently:true});g.fillStyle='#f00';g.fillRect(0,0,1,1);g.fillStyle='#00f';g.fillRect(0,1,1,1);const b=await new Promise(r=>c.toBlob(r)),i=await createImageBitmap(b,{imageOrientation:'flipY',premultiplyAlpha:'none'});g.clearRect(0,0,1,2);g.drawImage(i,0,0);return g.getImageData(0,0,1,1).data[2]>128}catch(e){return false}})();
function tileTex(blob){return FLIPOK.then(ok=>ok?createImageBitmap(blob,{imageOrientation:'flipY',premultiplyAlpha:'none'}):Promise.reject()).then(im=>{const t=new THREE.Texture(im);t.flipY=false;t.format=THREE.RGBFormat;t.needsUpdate=true;t.onUpdate=()=>{t.onUpdate=null;setTimeout(()=>im.close(),0)};return t},()=>createImageBitmap(blob).then(im=>{const c=document.createElement('canvas');c.width=im.width;c.height=im.height;c.getContext('2d').drawImage(im,0,0);im.close();return new THREE.CanvasTexture(c)}))}
function loadTile(k,ok0,fail){const ok=t=>{TILEQ.push(()=>ok0(t))};if(!/^t1[78]/.test(k)){fetch(k+'.webp').then(r=>{if(!r.ok)throw r.status;return r.blob()}).then(tileTex).then(ok).catch(fail);return}
 packIdx.then(()=>{const e=PACKS[k];if(!e)throw 0;let p=packs.get(e[0]);if(!p){p=fetch('pk/'+e[0]+'.webp').then(r=>{if(!r.ok)throw r.status;return r.arrayBuffer()});packs.set(e[0],p);p.catch(()=>packs.delete(e[0]));if(packs.size>14)packs.delete(packs.keys().next().value)}
  return p.then(b=>tileTex(new Blob([new Uint8Array(b,e[1],e[2])],{type:'image/webp'})))}).then(ok).catch(fail)}
function tileLayer(dir,TP,set,yoff,pof){const map=new Map();
 const upd=(x,z,on)=>{const cx=Math.floor((x/S+W/2)/TP),cy=Math.floor((z/S+HO)/TP),R=on?1:-9;
  for(const [k,t] of map){if(Math.abs(t.tx-cx)>R+1||Math.abs(t.ty-cy)>R+1){if(t.mesh){scene.remove(t.mesh);t.mesh.geometry.dispose();t.mesh.material.uniforms.map.value.dispose();t.mesh.material.dispose()}t.dead=true;map.delete(k)}}
  for(let ty=cy-R;ty<=cy+R;ty++)for(let tx=cx-R;tx<=cx+R;tx++){const k=tx+'_'+ty;if(!set.has(k)||map.has(k))continue;
   const t={tx,ty,mesh:null,dead:false};map.set(k,t);
   loadTile(dir+k,tex=>{if(t.dead){tex.dispose();if(tex.image&&tex.image.close)tex.image.close();return 1}
    tex.anisotropy=st.slow?1:Math.min(8,renderer.capabilities.getMaxAnisotropy());
    const pw=Math.min(TP,W-tx*TP),ph=Math.min(TP,H-ty*TP),g=new THREE.PlaneGeometry(pw*S,ph*S,Math.ceil(pw*S/TG),Math.ceil(ph*S/TG)).rotateX(-Math.PI/2),ox=wx(tx*TP)+pw*S/2,oz=wz(ty*TP)+ph*S/2,gp=g.attributes.position;for(let i=0;i<gp.count;i++)gp.setY(i,hGround(gp.getX(i)+ox,gp.getZ(i)+oz));
    const uv=g.attributes.uv;for(let i=0;i<uv.count;i++){uv.setX(i,uv.getX(i)*pw/TP);uv.setY(i,1-(1-uv.getY(i))*ph/TP)}
    const m=gMat(tex,1);m.polygonOffsetFactor=m.polygonOffsetUnits=pof;t.mesh=new THREE.Mesh(g,m);t.mesh.frustumCulled=false;t.mesh.position.set(ox,yoff,oz);t.mesh.renderOrder=1;scene.add(t.mesh)},()=>{if(map.get(k)===t)map.delete(k)})}};
 upd.map=map;return upd}
const T18=new Set('16_14 17_14 18_14 16_15 17_15 18_15 19_15 3_16 4_16 5_16 9_16 10_16 16_16 17_16 18_16 19_16 20_16 21_16 3_17 4_17 5_17 9_17 10_17 16_17 17_17 18_17 19_17 20_17 21_17 22_17 23_17 3_18 4_18 5_18 6_18 8_18 9_18 10_18 16_18 17_18 18_18 19_18 20_18 21_18 22_18 23_18 24_18 3_19 6_19 7_19 8_19 9_19 10_19 16_19 17_19 18_19 19_19 20_19 21_19 22_19 23_19 24_19 25_19 3_20 7_20 8_20 9_20 10_20 16_20 17_20 18_20 19_20 20_20 21_20 22_20 23_20 24_20 25_20 6_21 7_21 8_21 9_21 10_21 11_21 12_21 13_21 14_21 15_21 16_21 17_21 18_21 19_21 20_21 21_21 22_21 23_21 24_21 25_21 26_21 27_21 12_22 13_22 14_22 15_22 16_22 17_22 18_22 19_22 20_22 21_22 22_22 23_22 24_22 25_22 26_22 27_22 25_23 26_23 27_23 25_24 26_24 27_24 25_25 26_25 27_25 25_26 26_26 27_26'.split(' ')),tilesC=tileLayer('t18/',64,T18,.09,-6);
const tilesA=tileLayer('tiles/',TILE,TILES,.03,-2),tilesB=tileLayer('t17/',128,T17,.06,-4),tiles=tilesA.map;
function updateTiles(x,z){tilesA(x,z,true);tilesB(x,z,!st.slow);tilesC(x,z,!st.lv&&!st.mid)}

/* ---------- model helpers ---------- */
const mat=c=>new THREE.MeshLambertMaterial({color:c});
function box(g,w,h,d,c,x,y,z){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),typeof c==='number'?mat(c):c);m.position.set(x||0,(y||0)+h/2,z||0);g.add(m);return m}
function cyl(g,rt,rb,h,c,x,y,z,seg,open){const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,seg||16,1,!!open),typeof c==='number'?mat(c):c);m.position.set(x||0,(y||0)+h/2,z||0);g.add(m);return m}
function dome(g,r,sy,c,x,y,z,seg){const m=new THREE.Mesh(new THREE.SphereGeometry(r,seg||24,seg?5:10,0,Math.PI*2,0,Math.PI/2),typeof c==='number'?mat(c):c);m.scale.y=sy;m.position.set(x||0,y||0,z||0);g.add(m);return m}
const glowMats=[];   // materials whose windows light up at night
function facade(wall,win,cols,rows,arch){const c=document.createElement('canvas');c.width=256;c.height=256;const g=c.getContext('2d');g.fillStyle=wall;g.fillRect(0,0,256,256);
 for(let i=0;i<400;i++){g.fillStyle='rgba(0,0,0,'+(Math.random()*.08)+')';g.fillRect(Math.random()*256,Math.random()*256,10,3)}
 const cw=256/cols,rh=256/rows;for(let r=0;r<rows;r++)for(let q=0;q<cols;q++){const x=q*cw+cw*.25,y=r*rh+rh*.2,w=cw*.5,h=rh*.6;g.fillStyle=win;
  if(arch){g.beginPath();g.moveTo(x,y+h);g.lineTo(x,y+w/2);g.arc(x+w/2,y+w/2,w/2,Math.PI,0);g.lineTo(x+w,y+h);g.fill()}else g.fillRect(x,y,w,h);
  g.fillStyle='rgba(255,255,255,.25)';g.fillRect(x,y+h,w,2)}
 const t=new THREE.CanvasTexture(c);const e=document.createElement('canvas');e.width=e.height=256;const eg=e.getContext('2d');eg.fillStyle='#000';eg.fillRect(0,0,256,256);
 for(let r=0;r<rows;r++)for(let q=0;q<cols;q++){if((q*7+r*13)%3===0)continue;eg.fillStyle='#ffd98a';eg.fillRect(q*cw+cw*.25,r*rh+rh*.2,cw*.5,rh*.6)}
 const m=new THREE.MeshLambertMaterial({map:t,emissive:0xffffff,emissiveMap:new THREE.CanvasTexture(e),emissiveIntensity:0});m.dim=.62;glowMats.push(m);return m}
function wallBox(g,w,h,d,fm,roof,x,y,z){const top=mat(roof);const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),[fm,fm,top,top,fm,fm]);m.position.set(x||0,(y||0)+h/2,z||0);g.add(m);return m}

/* ---------- landmark models ---------- */
const BUILD={
 dome(g){cyl(g,58,60,11,0x8fa3b5,0,0,0,40);const r=new THREE.Mesh(new THREE.SphereGeometry(58,20,6,0,Math.PI*2,0,Math.PI/2),new THREE.MeshPhongMaterial({color:0xeef1f3,flatShading:true,shininess:8}));r.scale.y=.5;r.position.y=11;g.add(r);
  cyl(g,59,59,1.6,0x2c5f93,0,10,0,40);cyl(g,3,3,2,0xcfd5da,0,39.5,0,10)},
 stadium(g){const f=facade('#c6a878','#3b3f4a',9,4,true);wallBox(g,74,26,22,f,0x4c4640);[[-37,-11],[37,-11],[-37,11],[37,11],[-14,-11],[14,-11]].forEach(p=>{cyl(g,5,5,36,0xc9ad82,p[0],0,p[1]);cyl(g,0,6.6,15,0x3d4046,p[0],36,p[1])});
  wallBox(g,12,40,12,f,0x4c4640,0,0,-6);cyl(g,0,9.5,16,0x3d4046,0,40,-6,4).rotation.y=Math.PI/4;
  const b=cyl(g,60,48,2,0x4f8a4a,0,-1.85,-78,32);b.scale.z=.7;const tr=cyl(g,52,52,2.02,0x9c4a34,0,-1.85,-78,32);tr.scale.z=.62;const fd=cyl(g,44,44,2.04,0x3f8f43,0,-1.85,-78,32);fd.scale.z=.55},
 cityhall(g){g.scale.set(.83,.92,.83);g.rotation.y=-Math.PI/4;const f=facade('#9a5a3e','#2c2f36',7,5,true);wallBox(g,36,27,30,f,0x6a4a3a);box(g,38,2,32,0xd9c9a6,0,27,0);wallBox(g,9,62,9,f,0x6a4a3a,-13,0,-10);box(g,10.5,7,10.5,0xe8dcc0,-13,47,-10);
  [0,1,2,3].forEach(i=>{const c=cyl(g,2.6,2.6,.5,0xf5f0de,-13+[0,5.4,0,-5.4][i],48,-10+[5.4,0,-5.4,0][i],16);c.rotation.x=i%2?0:Math.PI/2;c.rotation.z=i%2?Math.PI/2:0});
  cyl(g,0,7,12,0x55402e,-13,62,-10,4).rotation.y=Math.PI/4},
 union(g){const f=facade('#a0553c','#30343c',8,2,true);wallBox(g,58,18,34,f,0x7a6a5a);wallBox(g,26,25,36,f,0x7a6a5a);
  const a=box(g,12,15,.6,0x2c3540,0,3,18.2);cyl(g,15.5,15.5,5,0xd8cdb4,0,25,0,24);dome(g,15,.85,0x4f9a86,0,30,0);cyl(g,1.6,2.2,5,0x4f9a86,0,42.5,0,8)},
 glass(g){box(g,48,9,34,0xc9ced3);box(g,49,1,35,0x9fa7ae,0,9,0);const cm=new THREE.MeshPhongMaterial({color:0xc4ced6,flatShading:true,shininess:60});const c=cyl(g,7,17,46,cm,6,6,0,14);c.rotation.z=.26;
  box(g,80,1.2,5,0x9fb6c6,-58,9,10);box(g,30,.4,18,0x5d8fa8,-8,.1,30)},
 murray(g){g.rotation.y=-Math.atan2(-8,65);const stl=0x2a2e31;box(g,335,3,13,stl,152,6,0);[40,272].forEach(x=>{[-7,7].forEach(z=>{box(g,6,60,3,stl,x,0,z);for(let y=8;y<56;y+=12){const b=box(g,8.5,1,1,stl,x,y,z);b.rotation.z=.6}});box(g,9,6,18,stl,x,58,0)});
  for(let x=62;x<262;x+=20){box(g,1.6,17,1,stl,x,9,-6.2);box(g,1.6,17,1,stl,x,9,6.2);const d1=box(g,1.2,26,1,stl,x+10,9,-6.2);d1.rotation.z=.86;const d2=box(g,1.2,26,1,stl,x+10,9,6.2);d2.rotation.z=.86}
  box(g,216,2,14.5,stl,156,26,0)},
 port(g){const cols=[0x2d6fb0,0xb23a2e,0x2f8a55,0xd9a22b,0x8a8f96];for(let i=0;i<26;i++)box(g,24,6+6*(i%3),7,cols[i%5],34+(i%4)*27,0,-80+((i/4)|0)*26)},
 pagoda(g){box(g,32,2,24,0x8b8b84);const f=facade('#a8503a','#3a2a22',5,1,true);wallBox(g,24,9,16,f,0x3f5a4b,0,2,0);const r1=cyl(g,7,26,6,0x356b55,0,11,0,4);r1.rotation.y=Math.PI/4;r1.scale.z=.72;box(g,12,5,8,0xb5472e,0,17,0);const r2=cyl(g,0,15,7,0x356b55,0,22,0,4);r2.rotation.y=Math.PI/4;r2.scale.z=.72;
  [[-11,-7],[11,-7],[-11,7],[11,7]].forEach(p=>cyl(g,.7,.7,9,0x7a2f22,p[0],2,p[1],8))},
 ferry(){},
 ruston(g){const f=[facade('#d8d2c4','#33414d',6,5),facade('#b9c0c7','#2e3944',6,4),facade('#cfb89a','#33414d',6,6),facade('#8c5a44','#2e3944',5,4)];
  [[0,0,30],[38,-22,24],[-36,26,34],[44,28,20]].forEach((p,i)=>{wallBox(g,30,p[2],20,f[i],0x4a4f55,p[0],0,p[1]);box(g,31,1.5,21,0x4a4f55,p[0],p[2],p[1])})},
 waterfront(g){g.rotation.y=-.6;box(g,8,2,90,0x8a7a62,0,0,-50);for(let z=-90;z<0;z+=15){cyl(g,.8,.8,6,0x4d3f30,-4,-3,z,6);cyl(g,.8,.8,6,0x4d3f30,4,-3,z,6)}[[-4,-94],[4,-94]].forEach(p=>cyl(g,.25,.25,5,0x4d3f30,p[0],2,p[1],6));
  const rf=cyl(g,0,11,4,0x6b3b2c,0,7,-90,4);rf.rotation.y=Math.PI/4;box(g,22,8,16,0xe9e2d2,18,0,6);const r=cyl(g,0,17,5,0x8c3b2e,18,8,6,4);r.rotation.y=Math.PI/4},
 wright(g){const gl=new THREE.MeshLambertMaterial({color:0xd8efe6,transparent:true,opacity:.78});box(g,46,7,12,gl);const rr=cyl(g,0,7.6,4,gl,-14,7,0,4);rr.rotation.y=Math.PI/4;rr.scale.x=2.2;const r2=cyl(g,0,7.6,4,gl,14,7,0,4);r2.rotation.y=Math.PI/4;r2.scale.x=2.2;
  cyl(g,10,10,9,gl,0,0,0,12);const d=dome(g,10,1.15,gl,0,9,0,12);cyl(g,0,1.2,5,0xf1f4f0,0,20.5,0,8);box(g,6,4,3,0xf1f4f0,0,0,11)},
 cheney(g){const r=new THREE.Mesh(new THREE.CylinderGeometry(56,32,18,24,1,true,Math.PI*1.0,Math.PI*.9),new THREE.MeshLambertMaterial({color:0x2f4f8a,side:THREE.DoubleSide}));r.position.y=9;g.add(r);
  const rf=new THREE.Mesh(new THREE.CylinderGeometry(58,50,1.2,24,1,true,Math.PI*1.1,Math.PI*.7),new THREE.MeshLambertMaterial({color:0x8e9499,side:THREE.DoubleSide}));rf.position.y=24;g.add(rf);
  [[-50,-40],[50,-40],[-58,34],[58,34],[0,62]].forEach(p=>{cyl(g,.8,.8,38,0x777777,p[0],0,p[1],6);box(g,11,5,1,0xf2f2f2,p[0],38,p[1])})},
 airport(g){const h=new THREE.Mesh(new THREE.CylinderGeometry(14,14,44,16,1,false,0,Math.PI),mat(0xcfd4d8));h.rotation.z=Math.PI/2;h.rotation.y=Math.PI/2;g.add(h);cyl(g,3,4,20,0xe9ecee,34,0,0,10);cyl(g,6,4.5,5,0x34424e,34,20,0,10);
 },
 titlow(g){box(g,30,9,18,0x7a5a3c);const r=cyl(g,0,23,8,0x39473c,0,9,0,4);r.rotation.y=Math.PI/4;r.scale.z=.7;box(g,4,6,.4,0xf1ead6,0,0,9.3);box(g,3,6,3,0x6b5a4a,9,9,2)},
 narrows(){}
};
/* a drawn picture (sign, wall, board) that is only painted when it first comes into view, and let go once the graphics chip has it.
   Nearly all of them are for places far from where you are, so they no longer take up room for the whole drive */
function lazyTex(w,h,f){const t=new THREE.Texture();let c=null;t.lazy=true;Object.defineProperty(t,'image',{configurable:true,set(){},get(){if(!c){c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h)}return c}});
 t.onUpdate=()=>{const k=c;c=null;if(k)setTimeout(()=>{k.width=k.height=1},0)};t.needsUpdate=true;return t}
function label(text,bg,top){ // top: always drawn over the city (your own pins, the rival); every other sign hides behind walls
 const ct=lazyTex(512,96,g=>{g.fillStyle=bg||'#6b4423';g.strokeStyle='#f4f1e8';g.lineWidth=6;g.beginPath();g.rect(4,4,504,88);g.fill();g.stroke();
  g.fillStyle='#f4f1e8';g.textAlign='center';g.textBaseline='middle';let fs=40;g.font='bold 40px Helvetica,Arial,sans-serif';
  while(g.measureText(text).width>480&&fs>20){fs-=2;g.font='bold '+fs+'px Helvetica,Arial,sans-serif'}g.fillText(text,256,50)});
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:ct,depthTest:!top,depthWrite:false,fog:false,transparent:true}));s.renderOrder=10;return s}
const beaconMat=new THREE.MeshBasicMaterial({color:0xffc531,transparent:true,opacity:.28,depthWrite:false,fog:false});
const labels=[];
LM.forEach(l=>{const g=new THREE.Group();g.position.set(l.x,0,l.z);(BUILD[l.id]||(()=>{}))(g);scene.add(g);l.g=g;
 l.lab=label(l.n);l.lab.position.set(l.x,l.h+22,l.z);scene.add(l.lab);labels.push(l.lab);
 l.beacon=new THREE.Mesh(new THREE.CylinderGeometry(5,5,600,10,1,true),beaconMat);l.beacon.position.set(l.x,300,l.z);scene.add(l.beacon);
 l.beacon.visible=!st.found.includes(l.id)});
const SOLID={dome:60,cityhall:20,union:30,glass:24,stadium:40,pagoda:15,wright:13,titlow:16};
/* the real footprints of a landmark's parts, as outlines on the ground (used to make all of it solid) */
function lmShapes(l){const out=[];l.g.updateMatrixWorld(true);const v=new THREE.Vector3();l.g.traverse(m=>{if(!m.isMesh||m.isSprite||!m.geometry)return;const ty=m.geometry.type;if(!/Box|Cylinder|Sphere|Cone/.test(ty))return;const b=new THREE.Box3().setFromObject(m),g=hGround((b.min.x+b.max.x)/2,(b.min.z+b.max.z)/2);if(b.min.y>g+2.4||b.max.y<g+1.2||Math.min(b.max.x-b.min.x,b.max.z-b.min.z)<.5)return;
 if(!m.geometry.boundingBox)m.geometry.computeBoundingBox();const q=m.geometry.boundingBox,P=[];
 if(ty.startsWith('Box'))[[q.min.x,q.min.z],[q.max.x,q.min.z],[q.max.x,q.max.z],[q.min.x,q.max.z]].forEach(e=>{v.set(e[0],q.min.y,e[1]).applyMatrix4(m.matrixWorld);P.push(new THREE.Vector2(v.x,v.z))});
 else{const cx=(b.min.x+b.max.x)/2,cz=(b.min.z+b.max.z)/2,rx=(b.max.x-b.min.x)/2,rz=(b.max.z-b.min.z)/2;for(let i=0;i<16;i++){const a=i*Math.PI/8;P.push(new THREE.Vector2(cx+Math.cos(a)*rx,cz+Math.sin(a)*rz))}}
 if(P.length)out.push(P)});return out}
const LMS=[];// every solid part of every landmark: {pts, box}
function solidLM(){LMS.length=0;LM.forEach(l=>lmShapes(l).forEach(pts=>{let a=1e9,b=-1e9,c=1e9,d=-1e9;pts.forEach(v=>{a=Math.min(a,v.x);b=Math.max(b,v.x);c=Math.min(c,v.y);d=Math.max(d,v.y)});LMS.push({id:l.id,pts,a:a-.3,b:b+.3,c:c-.3,d:d+.3})}))}
const SITES=[];const onSite=(x,z)=>SITES.some(s=>Math.hypot(x-s[0],z-s[1])<s[2]);// open ground that stays clear of trees
function hitLM(x,z){for(const o of LMS)if(x>o.a&&x<o.b&&z>o.c&&z<o.d&&inPoly(o.pts,x,z))return true;return false}

// Narrows Bridge towers, cables, rails and the toll gantry
const brG=new THREE.Group();scene.add(brG);// the deck runs exactly under the two real roads across the Narrows, about 21 m either side of this line
const BR={A:[315.2,1107.2],B:[493.4,1317.3]};BR.at=f=>[BR.A[0]+(BR.B[0]-BR.A[0])*f,BR.A[1]+(BR.B[1]-BR.A[1])*f];BR.T=[BR.at(.27),BR.at(.7635)];
(()=>{const A=BR.A,T1=BR.T[0],T2=BR.T[1],B=BR.B,G=0x7f9c88;
 const dx=T2[0]-T1[0],dz=T2[1]-T1[1],L=Math.hypot(dx,dz),ux=dx/L,uz=dz/L,pxn=-uz,pzn=ux,ang=Math.atan2(dz,dx);
 [T1,T2].forEach(t=>{const g=new THREE.Group();g.position.set(wx(t[0]),0,wz(t[1]));g.rotation.y=-ang;
  [-31,-11,11,31].forEach(o=>box(g,4,86,3.4,G,0,-8,o));[20,48,74].forEach(y=>{box(g,3.4,4,22,G,0,y,-21);box(g,3.4,4,22,G,0,y,21)});[-31,31].forEach(o=>box(g,5,44,5,G,0,-46,o));box(g,18,10,78,0x8d9296,0,-46,0);box(g,4,4,66,G,0,-6,0);brG.add(g);(BR.parts=BR.parts||[]).push(g)});
 [-31,-11,11,31].forEach(o=>{const P=(p,y)=>new THREE.Vector3(wx(p[0])+pxn*o,y,wz(p[1])+pzn*o);
  const mid=[(T1[0]+T2[0])/2,(T1[1]+T2[1])/2];
  const curve=new THREE.CatmullRomCurve3([P(A,3),P(T1,78),P(mid,16),P(T2,78),P(B,3)],false,'catmullrom',.35);
  brG.add(new THREE.Mesh(new THREE.TubeGeometry(curve,60,.55,5),mat(G)));
  curve.getSpacedPoints(40).forEach((p,i)=>{if(i%2===0&&p.y>6){const m=new THREE.Mesh(new THREE.BoxGeometry(.25,p.y-1.2,.25),mat(G));m.position.set(p.x,(p.y+1.2)/2,p.z);brG.add(m)}})});
 {const g=new THREE.Group(),len=Math.hypot(B[0]-A[0],B[1]-A[1])*S;g.position.set(wx((A[0]+B[0])/2),-1.7,wz((A[1]+B[1])/2));g.rotation.y=-ang;[-21,21].forEach(o=>{box(g,len,1.2,19,0x5b6064,0,0,o);box(g,len,4.5,1.2,G,0,-4.5,o-8.5);box(g,len,4.5,1.2,G,0,-4.5,o+8.5)});brG.add(g)}
 [-30,-12,12,30].forEach(o=>{const g=new THREE.Group();const len=Math.hypot(B[0]-A[0],B[1]-A[1])*S;g.position.set(wx((A[0]+B[0])/2)+pxn*o,0,wz((A[1]+B[1])/2)+pzn*o);g.rotation.y=-ang;box(g,len,1.6,.6,0x9aa0a4,0,0,0);brG.add(g)});
 // toll gantry near the west end
 const tg=new THREE.Group(),tp=[A[0]+(B[0]-A[0])*.1,A[1]+(B[1]-A[1])*.1];tg.position.set(wx(tp[0]),0,wz(tp[1]));tg.rotation.y=-ang;
 box(tg,2,14,2,0x8d9296,0,0,-32);box(tg,2,14,2,0x8d9296,0,0,32);box(tg,2.4,3,66,0x8d9296,0,13,0);
 const sg=label('TOLL  $6  EASTBOUND','#0b6b3a');sg.position.set(0,19,0);sg.scale.set(38,7.1,1);tg.add(sg);brG.add(tg);
 BR.ux=(B[0]-A[0])*S;BR.uz=(B[1]-A[1])*S;BR.len2=BR.ux*BR.ux+BR.uz*BR.uz})();

// the Vashon ferry, sailing from the Point Defiance dock
const ferry=new THREE.Group();(()=>{const f=ferry,H=19.1;box(f,16,5,70,0x0f6b47,0,.4,0);box(f,15.6,7,50,0xf3f5f4,0,5.4,0);box(f,7,5,6,0xf3f5f4,0,10,-24);box(f,7,5,6,0xf3f5f4,0,10,24);
 const m=new THREE.MeshLambertMaterial({color:0xc8c8c8,map:new THREE.TextureLoader().load('art/ferryside.webp'),alphaTest:.5});[-1,1].forEach(q=>{const p=new THREE.Mesh(new THREE.PlaneGeometry(84,H),m);p.geometry.setAttribute('normal',new THREE.Float32BufferAttribute([0,1,0,0,1,0,0,1,0,0,1,0],3));p.position.set(q*8.15,H/2,0);p.rotation.y=q*Math.PI/2;f.add(p)});scene.add(f)})();
const FR=[[829,549],[850,330],[880,165]];
function moveFerry(t){const T=150,u=(t%(2*T))/T,k=u<1?u:2-u,e=clamp((k-.06)/.88,0,1),s=e*2;const i=s<1?0:1,q=s<1?s:s-1;
 const a=FR[i],b=FR[i+1];ferry.position.set(wx(a[0]+(b[0]-a[0])*q),-1.2,wz(a[1]+(b[1]-a[1])*q));ferry.rotation.y=Math.atan2((b[0]-a[0]),(b[1]-a[1]))}

/* ---------- buildings from bright rooftops ---------- */
let BL=[],bGrid=new Map();const CELL=80;let bSide;
function addBuildings(H0,BIG){
 const GC=new Map(),put=o=>{o.c=Math.cos(o.a);o.s=Math.sin(o.a);const r=Math.hypot(o.w,o.d)/2+4,x2=Math.floor((o.x+r)/CELL),z1=Math.floor((o.z-r)/CELL),z2=Math.floor((o.z+r)/CELL);for(let gx=Math.floor((o.x-r)/CELL);gx<=x2;gx++)for(let gz=z1;gz<=z2;gz++){const n=(gx+2000)*4096+gz+2000;let l=GC.get(n);if(!l){const k=gx+','+gz;l=bGrid.get(k);if(!l)bGrid.set(k,l=[]);GC.set(n,l)}l.push(o)}};
 const X0=wx(0),Z0=wz(0);
 for(let i=0;i<H0.length;i+=6)if(H0[i+2])put({hs:1,k:(i/6|0),x:H0[i]/4+X0,z:H0[i+1]/4+Z0,w:H0[i+2]/10,d:H0[i+3]/10,a:H0[i+4]*Math.PI/180,h:H0[i+5]/10});
 // larger buildings use their true outline, merged by wall and roof picture
 const bt=n=>{const t=new THREE.TextureLoader().load('art/tx/'+n+'.jpg');t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t};
 // long walls need light worked out at every dot, or headlights on one corner light up the whole side
 const lit=k=>{const m=new THREE.MeshPhongMaterial({shininess:0,specular:0,map:bt(k+'_w'),vertexColors:true,emissive:0xffffff,emissiveMap:bt(k+'_e'),emissiveIntensity:0});m.dim=.62;glowMats.push(m);return m},pic=n=>new THREE.MeshPhongMaterial({shininess:0,specular:0,map:bt(n),vertexColors:true});
 // real schools and churches: the outline nearest each named place
 const SPEC={},ctr=BIG.map(b=>{let x=0,z=0,n=(b.length-2)/2;for(let i=2;i<b.length;i+=2){x+=b[i]/10;z+=b[i+1]/10}return[x/n,z/n]});REAL.places.forEach(p=>{const ch=/church|cathedral|chapel/i.test(p[2]),sc=p[3]==='school'||/school|elementary|academy/i.test(p[2]);const ho=p[3]==='hospital',su=p[3]==='supermarket',fs=/fire station/i.test(p[2]);if(!ch&&!sc&&!ho&&!su&&!fs)return;let b=-1,bd=fs?45:ho?90:su?70:ch?26:60;ctr.forEach((c,q)=>{const d=Math.hypot(c[0]-p[0]*S,c[1]-p[1]*S);if(d<bd){bd=d;b=q}});if(b>=0)SPEC[b]=fs?16:ho?12:su?13:ch?9:8});window.STEEPLE=[];
 // walls: 0 apartments, 1 warehouse, 2 strip mall, 3 office, 4 brick; then roofs
 const MS=[lit('apt'),pic('ware_w'),lit('strip'),lit('office'),lit('brick'),pic('ware_r'),pic('office_r'),pic('brick_r'),pic('school_w'),pic('church_w'),pic('school_r'),pic('church_r'),pic('hosp_w'),pic('market_w'),pic('hosp_r'),pic('market_r'),pic('fires_w'),pic('fires_r')],TW=[15,17,18,15,14,0,0,0,20,13,0,0,26,30,0,0,17],TV=[14.5,0,0,15,0],RF=[6,5,6,6,7,0,0,0,10,11,0,0,14,15,0,0,17],dt=(x,z)=>{x=x/S+W/2;z=z/S+HO;return x>1615&&x<1810&&z>1290&&z<1740};
 const nM=()=>MS.map(m=>({p:[],n:[],u:[],c:[],m})),WC=[[.86,.82,.74],[.66,.42,.34],[.74,.76,.78],[.9,.88,.83],[.58,.5,.44],[.7,.74,.7]],PC=[[.78,.8,.82],[.86,.86,.83],[.62,.68,.72],[.74,.7,.62]];
 byCell(BIG.map((b,q)=>[b,q]).filter(e=>e[0].length>7),e=>[e[0][2]/10+X0,e[0][3]/10+Z0],1800).forEach((cl,ck)=>{const M=nM(),late=[];cl.forEach(([b,q])=>{const h=b[0]/10,pts=[];for(let i=2;i<b.length;i+=2)pts.push(new THREE.Vector2(b[i]/10+X0,b[i+1]/10+Z0));if(THREE.ShapeUtils.area(pts)<0)pts.reverse();
  let lo=1e9,mx=0,mz=0,x1=1e9,x2=-1e9,z1=1e9,z2=-1e9;pts.forEach(v=>{lo=Math.min(lo,hAt(v.x,v.y));mx+=v.x;mz+=v.y;x1=Math.min(x1,v.x);x2=Math.max(x2,v.x);z1=Math.min(z1,v.y);z2=Math.max(z2,v.y)});mx/=pts.length;mz/=pts.length;const base=lo-1.5,top=hAt(mx,mz)+h,DT=dt(mx,mz),kd=b[1]>1?(b[1]===3?13:b[1]):SPEC[q]?SPEC[q]:b[1]?1:h>19||(h>10&&(!DT||q%3===0))?3:DT||(h>8&&q%2)?4:h<8&&q%2?2:0,W0=M[kd],R0=M[RF[kd]],col=[[1,1,1],[.94,.92,.88],[.9,.93,.96],[1,.95,.88]][(q*13)%4],H1=top-base;let run=0;BL.push({q,pts,h,top,kd,x:mx,z:mz,col,r:Math.hypot(x2-x1,z2-z1)/2});
  // this plain far version sits a hand's width inside the detailed one that is built close to you (buildings.js). Its walls are only worked out when you come within sight of the block
  late.push(()=>{
  const ins=pts.map((v,i)=>{const a=pts[(i+pts.length-1)%pts.length],c=pts[(i+1)%pts.length],l1=Math.hypot(v.x-a.x,v.y-a.y)||1,l2=Math.hypot(c.x-v.x,c.y-v.y)||1,nx=(v.y-a.y)/l1+(c.y-v.y)/l2,nz=-(v.x-a.x)/l1-(c.x-v.x)/l2,l=Math.hypot(nx,nz)||1;return new THREE.Vector2(v.x-nx/l*.4,v.y-nz/l*.4)}),tp=top-.35;
  for(let i=0;i<pts.length;i++){const a=ins[i],c=ins[(i+1)%pts.length],L=Math.hypot(c.x-a.x,c.y-a.y);if(L<.2)continue;const nx=(c.y-a.y)/L,nz=-(c.x-a.x)/L,n=Math.max(1,Math.round(L/TW[kd])),u1=Math.max(.25,Math.round(L/TW[kd]*4)/4),v0=0,v1=TV[kd]?Math.max(.2,Math.round(H1/TV[3]*5)/5):1;
   [[a,base,0,v0],[c,tp,u1,v1],[c,base,u1,v0],[a,base,0,v0],[a,tp,0,v1],[c,tp,u1,v1]].forEach(e=>{W0.p.push(e[0].x,e[1],e[0].y);W0.n.push(nx,0,nz);W0.u.push(e[2],e[3]);W0.c.push(...col)})}
  const rc=[1,1,1];THREE.ShapeUtils.triangulateShape(pts,[]).forEach(f=>{const o=[f[0],f[2],f[1]];o.forEach(k=>{R0.p.push(ins[k].x,tp,ins[k].y);R0.n.push(0,1,0);R0.u.push(pts[k].x/22,pts[k].y/22);R0.c.push(...rc)})})});
  if(kd===9)STEEPLE.push([mx,mz,top]);const pb={x:(x1+x2)/2,z:(z1+z2)/2,w:x2-x1,d:z2-z1,a:0,h,poly:pts};put(pb)});
 const cc=ck.split(',');LZR.push({x:(+cc[0]+.5)*1800,z:(+cc[1]+.5)*1800,r:5950,go(){late.forEach(f=>f());late.length=0;M.forEach(o=>{if(!o.p.length)return;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(o.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(o.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(o.u,2));g.setAttribute('color',new THREE.Float32BufferAttribute(o.c,3));o.m.side=THREE.DoubleSide;const m=new THREE.Mesh(g,o.m);scene.add(m);addChunk(m,ck,4600,1800);m.castShadow=false;const q=chunks[chunks.length-1];m.visible=Math.hypot(q.x-camera.position.x,q.z-camera.position.z)<q.far*[1,.8,.55,.42][st.lv|0];if(m.visible)CULL.push(q)})}})})}
const inPoly=(p,x,z)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i].y>z)!==(p[j].y>z)&&x<(p[j].x-p[i].x)*(z-p[i].y)/(p[j].y-p[i].y)+p[i].x)c=!c;return c};
function hitBuilding(x,z){const l=bGrid.get(Math.floor(x/CELL)+','+Math.floor(z/CELL));if(!l)return false;
 for(const o of l){const dx=x-o.x,dz=z-o.z,lx=dx*o.c+dz*o.s,lz=-dx*o.s+dz*o.c;if(Math.abs(lx)<o.w/2+.7&&Math.abs(lz)<o.d/2+.7&&(!o.poly||inPoly(o.poly,x,z)))return true}return false}

/* ---------- houses in the middle of blocks, never on a street ---------- */
function hash(a,b){let h=(a*374761393+b*668265263)|0;h=(h^(h>>13))*1274126177|0;return((h^(h>>16))>>>0)/4294967296}
const HMAX=1500;
const hitHouse=()=>false;
let hCx=1e9,hCz=1e9;
function updateHouses(){} // see houses.js
const solidAt=(x,z)=>isWater(x,z)||hitBuilding(x,z)||hitLM(x,z)||hitHouse(x,z)||EXT.blocked.some(f=>f(x,z));
// buildings and landmarks always stop the car, everywhere (none of them stands on a street: work/fixb.py); traffic and trains follow the setting
let hitPark=()=>false,onPad=()=>false;// parked cars, filled in by more.js
const wall=(x,z)=>hitBuilding(x,z)||hitLM(x,z)||hitPark(x,z);
// the whole outline of the car against the walls: how many of its points are inside one, and which way is out
const HB={n:0,x:0,z:0};
function bodyHit(x,z,h){const L=tempCar==='bus'?6:tempCar==='truck'?8.2:2.3,w=tempCar?1.25:.92,s=Math.sin(h),c=-Math.cos(h),k=Math.ceil(L*2/1.3);HB.n=HB.x=HB.z=0;
 for(let i=0;i<=k;i++){const a=-L+2*L*i/k;for(let q=-1;q<=1;q++){const ox=s*a-c*w*q,oz=c*a+s*w*q;if(wall(x+ox,z+oz)){HB.n++;HB.x-=ox;HB.z-=oz}}}return HB.n}
const blocked=(x,z)=>isWater(x,z)||wall(x,z)||(st.solid&&EXT.blocked.some(f=>f(x,z)));

/* ---------- posts: light poles, signals, signs, hydrants, benches, fences and tree trunks stop the car ---------- */
const PCELL=16,postG=new Map(),treeG=new Map(),signG=new Map();
const postPut=(G,x,z,r,k)=>{const c=Math.floor(x/PCELL)+','+Math.floor(z/PCELL);(G.get(c)||G.set(c,[]).get(c)).push([x,z,r,k])};
const addPosts=(list,r,k)=>list.forEach(p=>postPut(postG,p[0],p[1],r,k));
let postHit='',postOff=0;
// The car is a box against round posts: a graze nudges it aside, a square hit stops it.
function hitPosts(L,Wd,front){const sn=Math.sin(car.h),cs=Math.cos(car.h),R=Math.ceil((L+2)/PCELL),cx=Math.floor(car.x/PCELL),cz=Math.floor(car.z/PCELL);postHit='';
 for(let i=-R;i<=R;i++)for(let j=-R;j<=R;j++)for(const G of [postG,treeG,signG]){const l=G.get((cx+i)+','+(cz+j));if(!l)continue;
  for(const o of l){const dx=o[0]-car.x,dz=o[1]-car.z,f=dx*sn-dz*cs,r=dx*cs+dz*sn,pf=L+o[2]-Math.abs(f),pl=Wd+o[2]-Math.abs(r);if(pf<=0||pl<=0||(front&&car.v>=0&&f<L-5))continue;
   const ahead=f*car.v>0||Math.abs(car.v)<.01,side=pl<.4||pf>2.4||!ahead,sx=side?-Math.sign(r||1)*pl*cs:-Math.sign(f)*pf*sn,sz=side?-Math.sign(r||1)*pl*sn:Math.sign(f)*pf*cs;
   if(!blocked(car.x+sx,car.z+sz)){car.x+=sx;car.z+=sz}postHit=o[3];
   if(side)car.v*=.985;else{const v=Math.abs(car.v);if(v>12){beep(90,.15);EXT.crash.forEach(q=>q(v))}car.v=v>12?-car.v*.2:0}}}}

/* ---------- trees: firs in the woods, leafy street trees in town ---------- */
const TREES=1200;
const firGeo=(()=>{const w=5.2,h=18,g=new THREE.BufferGeometry(),p=[],u=[],n=[],ix=[];[[1,0],[0,1]].forEach((d,q)=>{p.push(-w*d[0],0,-w*d[1],w*d[0],0,w*d[1],w*d[0],h,w*d[1],-w*d[0],h,-w*d[1]);u.push(0,0,1,0,1,1,0,1);n.push(0,1,0,0,1,0,0,1,0,0,1,0);const o=q*4;ix.push(o,o+1,o+2,o,o+2,o+3,o+2,o+1,o,o+3,o+2,o)});
 g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setIndex(ix);return g})();
const fir=new THREE.InstancedMesh(firGeo,new THREE.MeshLambertMaterial({color:0xbdbdbd,map:new THREE.TextureLoader().load('art/fir.webp'),alphaTest:.5}),TREES);
const FENCE=420,fence=(()=>{const g=new THREE.PlaneGeometry(10,1.9).translate(0,.95,0),u=g.attributes.uv;for(let i=0;i<4;i++)u.setX(i,u.getX(i)*3);g.setAttribute('normal',new THREE.Float32BufferAttribute([0,1,0,0,1,0,0,1,0,0,1,0],3));g.setIndex(Array.from(g.index.array).concat([1,2,0,1,3,2]));const t=new THREE.TextureLoader().load('art/fence.jpg');t.wrapS=THREE.RepeatWrapping;t.anisotropy=4;const m=new THREE.InstancedMesh(g,new THREE.MeshLambertMaterial({color:0xa8a8a8,map:t}),FENCE);m.frustumCulled=false;m.count=0;scene.add(m);return m})();
const BUSH=700,bush=new THREE.InstancedMesh(firGeo.clone().scale(1.35/5.2,2.1/18,1.35/5.2),new THREE.MeshLambertMaterial({color:0xb8b8b8,map:new THREE.TextureLoader().load('art/bush.webp'),alphaTest:.45}),BUSH);bush.frustumCulled=false;bush.count=0;scene.add(bush);
const CEDAR=600,cedar=new THREE.InstancedMesh(firGeo.clone().scale(.88,1,.88),new THREE.MeshLambertMaterial({color:0xc4c4c4,map:new THREE.TextureLoader().load('art/cedar.webp'),alphaTest:.45}),CEDAR),birch=new THREE.InstancedMesh(firGeo.clone().scale(.68,.8,.68),new THREE.MeshLambertMaterial({color:0xc4c4c4,map:new THREE.TextureLoader().load('art/birch.webp'),alphaTest:.35}),CEDAR);
[cedar,birch].forEach(m=>{m.frustumCulled=false;m.count=0;scene.add(m)});
const treeT={},treeTex=n=>treeT[n]||(treeT[n]=new THREE.TextureLoader().load('art/'+n+'.webp'));
const leaf=new THREE.InstancedMesh(firGeo.clone().scale(1.2,.7,1.2),new THREE.MeshLambertMaterial({color:0xb4b4b4,map:treeTex('maple'),alphaTest:.45}),TREES);
const BLOOM=500,bloom=new THREE.InstancedMesh(firGeo.clone().scale(1.15,.62,1.15),new THREE.MeshLambertMaterial({color:0xc6c6c6,map:treeTex('cherry'),alphaTest:.4}),BLOOM);bloom.frustumCulled=false;bloom.count=0;scene.add(bloom);
function seasonTrees(k){fir.material.map=treeTex(k===2?'fir_snow':'fir');leaf.material.map=treeTex(['maple','maple_fall','maple_winter','maple'][k]);leaf.material.alphaTest=k===2?.3:.45;fir.material.needsUpdate=leaf.material.needsUpdate=true}
const trunk=new THREE.InstancedMesh(new THREE.CylinderGeometry(.6,.85,5,5).translate(0,2.5,0),mat(0x4b3a2a),TREES*2);
[fir,leaf,trunk].forEach(m=>{m.frustumCulled=false;if(m!==trunk)m.setColorAt(0,new THREE.Color(1,1,1));m.count=0;scene.add(m)});
let tCx=1e9,tCz=1e9;
function updateTrees(x,z){if(Math.hypot(x-tCx,z-tCz)<70||!maskData)return;tCx=x;tCz=z;treeG.clear();
 const G=24,R=st.slow?320:540,M=new THREE.Matrix4(),col=new THREE.Color();let nf=0,nl=0,nt=0,nbl=0,nce=0,nbi=0;const cx=Math.round(x/G),cz=Math.round(z/G),k=Math.ceil(R/G);
 for(let i=-k;i<=k;i++)for(let j=-k;j<=k;j++){if(i*i+j*j>k*k)continue;const gx=cx+i,gz=cz+j,h=hash(gx,gz);if(h>.6)continue;
  const px=gx*G+(hash(gz,gx)-.5)*G*.9,pz=gz*G+(hash(gx+9,gz-4)-.5)*G*.9,tm=mask(px,pz,2);
  const tpx=Math.round(px/S+W/2),tpy=Math.round(pz/S+HO);if(tm<120||mask(px,pz,1)>60||hitBuilding(px,pz)||hitLM(px,pz)||onSite(px,pz)||onPad(px,pz)||(streetM&&streetM[tpy*W+tpx]>100)||isRoad(px,pz))continue;
  const s=.7+h*1.3;if(roadGap(px,pz)<1+s*3.2||EXT.keep&&EXT.keep(px,pz))continue;postPut(treeG,px,pz,.25+s*.22,'tree');M.makeScale(s,s*(.9+hash(gz,gx)*.5),s);M.setPosition(px,hAt(px,pz)-.3,pz);
  if(tm>215||hash(gx,gz+7)>.6){if(nf>=TREES)continue;M.makeRotationY(h*20);M.scale(new THREE.Vector3(s,s*(.9+hash(gz,gx)*.5),s));M.setPosition(px,hAt(px,pz)-.3,pz);if(st.season!==2&&nce<CEDAR&&hash(gx+11,gz+3)<.38){cedar.setMatrixAt(nce++,M);continue}fir.setMatrixAt(nf,M);const cv=.8+hash(gx-3,gz)*.3;col.setRGB(cv,cv,cv);fir.setColorAt(nf,col);nf++;continue}
  else{if(nl>=TREES)continue;M.makeRotationY(h*20);M.scale(new THREE.Vector3(s,s*(.92+hash(gz,gx)*.3),s));M.setPosition(px,hAt(px,pz)-.3,pz);if(st.season===3&&nbl<BLOOM&&hash(gx+5,gz-2)<.5){bloom.setMatrixAt(nbl++,M);continue}if(st.season!==2&&nbi<CEDAR&&hash(gx-7,gz+9)<.2){birch.setMatrixAt(nbi++,M);continue}leaf.setMatrixAt(nl,M);const cv=.82+hash(gx-3,gz)*.3;if(st.season===1)col.setRGB(cv,cv*(.72+h*.6),cv*.9);else col.setRGB(cv,cv,cv*.95);leaf.setColorAt(nl,col);nl++}}
 shAt=null;fir.count=nf;leaf.count=nl;trunk.count=nt;cedar.count=nce;birch.count=nbi;cedar.instanceMatrix.needsUpdate=birch.instanceMatrix.needsUpdate=true;birch.material.color.setHex(st.season===1?0xe8b04a:0xc4c4c4);bloom.count=nbl;bloom.instanceMatrix.needsUpdate=true;[fir,leaf,trunk].forEach(m=>{m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true})}

/* ---------- painted lane lines and crosswalks on the streets found in the close-ups ---------- */
let SEGS=[];const paintMats=[];
function stripeTex(kind){const c=document.createElement('canvas');c.width=128;c.height=128;const g=c.getContext('2d');g.clearRect(0,0,128,128);
 if(kind<2||kind===5){const d=g.createImageData(128,128);let sd=11;const r=()=>(sd=(sd*16807)%2147483647)/2147483647;for(let y=0;y<128;y++)for(let x=0;x<128;x++){const v=98+r()*26,i=(y*128+x)*4,e=Math.min(x,127-x);d.data[i]=v;d.data[i+1]=v+1;d.data[i+2]=v+4;d.data[i+3]=Math.min(1,e/5)*240}g.putImageData(d,0,0)}
 if(kind===0){g.fillStyle='rgba(235,235,225,.8)';g.fillRect(6,0,3,128);g.fillRect(119,0,3,128);g.fillStyle='rgba(240,200,60,.9)';g.fillRect(62,0,4,70)}
 else if(kind===1){g.fillStyle='rgba(235,235,225,.85)';g.fillRect(4,0,3,128);g.fillRect(121,0,3,128);g.fillRect(33,0,3,64);g.fillRect(92,0,3,64);g.fillStyle='rgba(240,200,60,.95)';g.fillRect(60,0,3,128);g.fillRect(65,0,3,128)}
 else if(kind===3){const d=g.createImageData(128,128);let sd=5;const r=()=>(sd=(sd*16807)%2147483647)/2147483647;for(let y=0;y<128;y++)for(let x=0;x<128;x++){const v=98+r()*26,i=(y*128+x)*4,e=Math.min(x,127-x);d.data[i]=v;d.data[i+1]=v+1;d.data[i+2]=v+4;d.data[i+3]=Math.min(1,e/5)*240}g.putImageData(d,0,0);g.fillStyle='rgba(235,235,225,.85)';g.fillRect(5,0,3,128);g.fillRect(120,0,3,128);g.fillRect(62,0,3,60)}
 else if(kind===2){g.fillStyle='rgba(240,240,232,.85)';for(let x=6;x<128;x+=20)g.fillRect(x,0,11,128)}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;return t}
const chunks=[],CULL=[];
function byCell(list,xz,c){c=c||900;const m=new Map();list.forEach(o=>{const p=xz(o),k=Math.floor(p[0]/c)+','+Math.floor(p[1]/c);(m.get(k)||m.set(k,[]).get(k)).push(o)});return m}
function addChunk(mesh,k,far,s){const mt=mesh.material;if(mt&&!mt.isShaderMaterial){mesh.receiveShadow=!mt.alphaTest;if(!mt.transparent&&!mt.alphaTest)mesh.castShadow=true}s=s||900;const c=k.split(',').map(Number);chunks.push({m:mesh,x:(c[0]+.5)*s,z:(c[1]+.5)*s,far:far+s*.71,r:s*.71+14})}
let chT=0;EXT.step.push(dt=>{if((chT-=dt)>0)return;chT=.4;const p=camera.position,k=[1,.8,.55,.42][st.lv];CULL.length=0;for(const c of chunks)if(c.m.visible=Math.hypot(c.x-p.x,c.z-p.z)<c.far*k)CULL.push(c)});
// streets are laid stretch by stretch as you come near them, not all at once before the title answers. Close ones go in right away, far ones a few thousandths of a second per frame
const LZR=[];let lzT=0,lzQ=[];function layRoads(x,z,ms,near){const t=performance.now();if(near||(lzT-=1)<0){lzT=12;lzQ=LZR.filter(o=>!o.on&&Math.hypot(o.x-x,o.z-z)<o.r).sort((a,b)=>Math.hypot(b.x-x,b.z-z)-Math.hypot(a.x-x,a.z-z))}
 while(lzQ.length){const o=lzQ[lzQ.length-1],d=Math.hypot(o.x-x,o.z-z);if(d>1150&&performance.now()-t>ms)break;lzQ.pop();if(!o.on){o.on=1;o.go();o.go=null}}}
function ribbon(list,width,tex,vlen,far,low){const m=new THREE.MeshLambertMaterial({map:tex,transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:low?-4:-6,polygonOffsetUnits:low?-4:-6});m.dim=low?.74:.84;paintMats.push(m);byCell(list,s=>[(s[0]+s[2])/2,(s[1]+s[3])/2]).forEach((l,k)=>{const c=k.split(',');LZR.push({x:(+c[0]+.5)*900,z:(+c[1]+.5)*900,r:(far||2600)+760,go(){const me=ribbon1(l,width,m,vlen);if(low){me.renderOrder=low===2?1.5:1;me.position.y=low===2?.27:.24}addChunk(me,k,far||2600);const q=chunks[chunks.length-1];me.visible=Math.hypot(q.x-camera.position.x,q.z-camera.position.z)<q.far*[1,.8,.55,.42][st.lv|0];if(me.visible)CULL.push(q)}})})}
/* where a strip needs cross-cuts so the ground never pokes through: every 10 m, and closer wherever the hill folds in between */
function hillRows(x0,z0,dx,dz,L,nx,nz){const k=Math.max(1,Math.ceil(L/10)),out=[0],H=(t,e)=>hAt(x0+dx*t+nx*e,z0+dz*t+nz*e),cut=(a,b,n)=>{if(n<4){let bad=0;for(const e of [-1,-.5,0,.5,1]){const ha=H(a,e),hb=H(b,e);for(const f of [.25,.5,.75])if(H(a+(b-a)*f,e)-(ha+(hb-ha)*f)>.06){bad=1;break}if(bad)break}if(bad){const c=(a+b)/2;cut(a,c,n+1);cut(c,b,n+1);return}}out.push(b)};
 for(let q=0;q<k;q++)cut(q/k,(q+1)/k,0);return out}
// a fold can also run along the middle of the strip: lift both edges by what sticks up there
const rowLift=(x,z,nx,nz)=>{const l=hAt(x-nx,z-nz),r=hAt(x+nx,z+nz);let up=0;for(const e of [-.8,-.4,0,.4,.8])up=Math.max(up,hAt(x+nx*e,z+nz*e)-(l+(r-l)*(e+1)/2));return up};
function ribbon1(list,width,m,vlen){const pos=[],uv=[],idx=[];let n=0;
 list.forEach(s=>{const dx=s[2]-s[0],dz=s[3]-s[1],L=Math.hypot(dx,dz);if(L<1)return;const nx=-dz/L*width/2,nz=dx/L*width/2,T=hillRows(s[0],s[1],dx,dz,L,nx,nz),k=T.length-1;
  for(let q=0;q<=k;q++){const x=s[0]+dx*T[q],z=s[1]+dz*T[q],v=vlen?L*T[q]/vlen:T[q],up=Math.min(1.2,rowLift(x,z,nx,nz));pos.push(x-nx,hAt(x-nx,z-nz)+up,z-nz,x+nx,hAt(x+nx,z+nz)+up,z+nz);uv.push(0,v,1,v);if(q){const a=n+(q-1)*2;idx.push(a,a+1,a+3,a,a+3,a+2)}}n+=(k+1)*2});
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(pos.map((v,i)=>i%3===1?1:0),3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);

 const me=new THREE.Mesh(g,m);me.position.y=.3;me.renderOrder=2;scene.add(me);return me}
function addRoads(data){const N=data.names;
 data.segs.forEach(q=>SEGS.push({x1:wx(q[0]),z1:wz(q[1]),x2:wx(q[2]),z2:wz(q[3]),k:q[4],nm:q[5]>=0?N[q[5]]:'',e1:q[6]&1,e2:q[6]&2,ow:q[6]&4,rid:q[7],mph:q[8]||0}));
 SEGS.forEach(s=>{s.len=Math.hypot(s.x2-s.x1,s.z2-s.z1)||.01;s.mx=(s.x1+s.x2)/2;s.mz=(s.z1+s.z2)/2});
 const L=f=>SEGS.filter(f).map(s=>[s.x1,s.z1,s.x2,s.z2]);
 ribbon(L(s=>s.k===0&&!s.ow),8.5,stripeTex(0),14);ribbon(L(s=>s.k===0&&s.ow),7.5,stripeTex(3),16);ribbon(L(s=>s.k===1&&!s.ow),14,stripeTex(1),16);ribbon(L(s=>s.k===1&&s.ow),10,stripeTex(3),16);{const ft=new THREE.TextureLoader().load('art/fwy.webp');ft.wrapS=ft.wrapT=THREE.RepeatWrapping;ft.anisotropy=8;ribbon(L(s=>s.k===2),13,ft,16)}
 // sidewalks: a strip each side, drawn under the streets so crossings stay clear
 const wt=new THREE.TextureLoader().load('art/walk.jpg');wt.wrapS=wt.wrapT=THREE.RepeatWrapping;wt.anisotropy=4;const sw=[];SEGS.forEach(s=>{if(s.k===2||s.len<6)return;const o=(s.k?(s.ow?5:7):(s.ow?3.75:4.25))+1,ux=(s.x2-s.x1)/s.len,uz=(s.z2-s.z1)/s.len;[-1,1].forEach(q=>{const a=-uz*o*q,b=ux*o*q;if(!isWater(s.mx+a,s.mz+b)&&!DECKN(s.mx,s.mz))sw.push([s.x1+a,s.z1+b,s.x2+a,s.z2+b])})});
 ribbon(sw,2,wt,4,1100,1);buildGraph();
 // plain pavement under the joints, so no grass shows in the wedge where a road bends
 {const pt=stripeTex(5);[[0,0,8.5],[0,1,7.5],[1,0,14],[1,1,10],[2,0,13]].forEach(([k,ow,wd])=>{const J=[],e=wd*.36;SEGS.forEach(s=>{if(s.k!==k||(k<2&&!!s.ow!==!!ow))return;const ux=(s.x2-s.x1)/s.len,uz=(s.z2-s.z1)/s.len;if(s.n1.length)J.push([s.x1-ux*e,s.z1-uz*e,s.x1+ux,s.z1+uz]);if(s.n2.length)J.push([s.x2-ux,s.z2-uz,s.x2+ux*e,s.z2+uz*e])});if(J.length)ribbon(J,wd,pt,14,700,2)})}
 const cw=[];SEGS.forEach(s=>{if(s.k||s.len<14)return;const ux=(s.x2-s.x1)/s.len,uz=(s.z2-s.z1)/s.len;if(s.e1&&s.n1.some(n=>n.o.nm!==s.nm))cw.push([s.x1+ux*5,s.z1+uz*5,s.x1+ux*8,s.z1+uz*8]);if(s.e2&&s.n2.some(n=>n.o.nm!==s.nm))cw.push([s.x2-ux*8,s.z2-uz*8,s.x2-ux*5,s.z2-uz*5])});
 ribbon(cw,8.5,stripeTex(2),0,700)}
const DECKN=(x,z)=>{const d=(x-DECK.x)*DECK.ux+(z-DECK.z)*DECK.uz;return d>-20&&d<DECK.L+20&&Math.abs((x-DECK.x)*DECK.uz-(z-DECK.z)*DECK.ux)<30};
const isRoad=(x,z)=>{const px=Math.round(x/S+W/2),py=Math.round(z/S+HO);return!!streetM&&px>=0&&py>=0&&px<W&&py<H&&streetM[py*W+px]>100};

/* ---------- cars ---------- */
const PROF=[{body:[[-2.35,.3],[-2.35,.82],[-2.2,.97],[-1.5,1.02],[1.05,1.02],[2.05,.9],[2.35,.72],[2.35,.3]],glass:[[-1.5,1],[-.92,1.42],[.38,1.45],[1.05,1]],roof:[[-.98,1.4],[-.92,1.48],[.38,1.51],[.44,1.43]],wz:1.45,wr:.36,seat:[.1,1.2]},
 {body:[[-2.7,.42],[-2.7,1.12],[.25,1.12],[1.3,1.1],[2.45,1.0],[2.6,.8],[2.6,.42]],glass:[[-.55,1.1],[-.45,1.68],[.75,1.68],[1.3,1.1]],roof:[[-.5,1.66],[-.45,1.74],[.75,1.74],[.8,1.66]],wz:1.65,wr:.44,seat:[.35,1.42]}];
function ext(pts,depth,m,bev){const sh=new THREE.Shape();pts.forEach((p,i)=>i?sh.lineTo(p[0],p[1]):sh.moveTo(p[0],p[1]));
 const g=new THREE.ExtrudeGeometry(sh,{depth,bevelEnabled:!!bev,bevelSize:bev||0,bevelThickness:bev||0,bevelSegments:2});g.translate(0,0,-depth/2);g.rotateY(Math.PI/2);return new THREE.Mesh(g,m)}
function makeCar(type,paint,wheel){const P=PROF[type]||PROF[type===3?1:0],g=new THREE.Group(),bm=new THREE.MeshPhongMaterial({color:paint,shininess:90,specular:0x777777});g.rotation.order='YXZ';
 g.add(ext(P.body,1.7,bm,.08));g.add(ext(P.glass,1.66,new THREE.MeshLambertMaterial({color:0x10181c,transparent:true,opacity:.62})));g.add(ext(P.roof,1.68,bm));
 const back=P.body[0][0],front=P.body[P.body.length-1][0],bh=P.body[1][1];
 const br=new THREE.MeshBasicMaterial({color:0x7a0d0d});[-.62,.62].forEach(x=>{const m=new THREE.Mesh(new THREE.BoxGeometry(.5,.16,.08),br);m.position.set(x,bh-.1,-back+.06);g.add(m)});
 const hlm=new THREE.MeshBasicMaterial({color:0xfff6c8});[-.62,.62].forEach(x=>{const m=new THREE.Mesh(new THREE.BoxGeometry(.46,.15,.08),hlm);m.position.set(x,.76+(type?.14:0),-front-.06);g.add(m)});
 box(g,1.86,.18,.2,0x222426,0,.3+(type?.1:0),-front-.02);box(g,1.86,.18,.2,0x222426,0,.3+(type?.1:0),-back+.02);
 const wheels=[],pivots=[];[[-1,1],[1,1],[-1,-1],[1,-1]].forEach(p=>{const pv=new THREE.Group();pv.position.set(p[0]*.9,P.wr,-p[1]*P.wz);
  const w=new THREE.Group();const ty=new THREE.Mesh(new THREE.CylinderGeometry(P.wr,P.wr,.26,14),mat(0x141414));ty.rotation.z=Math.PI/2;w.add(ty);
  const rim=new THREE.Mesh(new THREE.CylinderGeometry(P.wr*.62,P.wr*.62,.28,8),mat(wheel));rim.rotation.z=Math.PI/2;w.add(rim);pv.add(w);g.add(pv);wheels.push(w);if(p[1]>0)pivots.push(pv)});
 const hd=new THREE.MeshLambertMaterial({color:0x23262b});const mk=x=>{const p=new THREE.Group();const h=new THREE.Mesh(new THREE.SphereGeometry(.17,10,8),hd);h.position.y=P.seat[1];p.add(h);box(p,.42,.4,.24,hd,0,P.seat[1]-.58,0);p.position.set(x,0,-P.seat[0]);g.add(p);return p};
 mk(-.4);const pass=mk(.4);pass.visible=false;
 const sh=new THREE.Mesh(new THREE.PlaneGeometry(2.5,5.6).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0,transparent:true,opacity:.3,depthWrite:false}));sh.position.y=.13;sh.renderOrder=3;g.add(sh);
 g.userData={br,wheels,pivots,pass,eye:P.seat[1]+.28,wr:P.wr};return g}
const car={x:wx(585),z:wz(1376),h:-1.13,v:0,steer:0,braking:false};
if(st.pos){car.x=st.pos[0];car.z=st.pos[1];car.h=st.pos[2]}
let carG=null;
function buildCar(){if(carG)scene.remove(carG);carG=makeCar(st.car,PAINTS[st.paint][1],WHEELS[st.wheel][1]);carG.visible=st.view===3;scene.add(carG)}
buildCar();
if(hot&&hot.snapshot)hot.snapshot(()=>{st.pos=[car.x,car.z,car.h];return st});

/* ---------- traffic: cars, buses and trucks that follow streets, turn at corners and stop at red lights ---------- */
const TCOL=[0xb4bac0,0x16181c,0xeef0ee,0x8a1f1f,0x2b4f86,0x6d6f72,0xc9b037,0x3a5a40];
const traffic=[];
const SG=new Map(),SGC=160;
const sigNear=(x,z)=>REAL&&REAL.sig.find(p=>Math.abs(wx(p[0])-x)<17&&Math.abs(wz(p[1])-z)<17);
function buildGraph(){const EP=new Map();
 SEGS.forEach((s,i)=>{s.i=i;s.cross=[];s.n1=[];s.n2=[];
  for(let gx=Math.floor(Math.min(s.x1,s.x2)/SGC);gx<=Math.floor(Math.max(s.x1,s.x2)/SGC);gx++)for(let gz=Math.floor(Math.min(s.z1,s.z2)/SGC);gz<=Math.floor(Math.max(s.z1,s.z2)/SGC);gz++){const k=gx+','+gz;(SG.get(k)||SG.set(k,[]).get(k)).push(s)}
  [[s.x1,s.z1,0],[s.x2,s.z2,1]].forEach(e=>{const k=Math.round(e[0]/2)+','+Math.round(e[1]/2);(EP.get(k)||EP.set(k,[]).get(k)).push({o:s,end:e[2]})})});
 for(const l of EP.values())for(const a of l)for(const b of l)if(a.o!==b.o)(a.end?a.o.n2:a.o.n1).push(b);
 // a pair that shares several squares is worked out once, in the first square they share
 const c0=(u,v)=>Math.floor(Math.min(u,v)/SGC);SEGS.forEach(s=>{s.gx=c0(s.x1,s.x2);s.gz=c0(s.z1,s.z2)});
 for(const [gk,list] of SG){const cm=gk.indexOf(','),GX=+gk.slice(0,cm),GZ=+gk.slice(cm+1);for(let p=0;p<list.length;p++){const a=list[p];for(let q=p+1;q<list.length;q++){const b=list[q];if(Math.max(a.gx,b.gx)!==GX||Math.max(a.gz,b.gz)!==GZ||Math.max(a.x1,a.x2)+4<Math.min(b.x1,b.x2)||Math.max(b.x1,b.x2)+4<Math.min(a.x1,a.x2)||Math.max(a.z1,a.z2)+4<Math.min(b.z1,b.z2)||Math.max(b.z1,b.z2)+4<Math.min(a.z1,a.z2))continue;
  const ax=a.x2-a.x1,az=a.z2-a.z1,bx=b.x2-b.x1,bz=b.z2-b.z1,den=ax*bz-az*bx;if(Math.abs(den)<1e-3)continue;
  const t=((b.x1-a.x1)*bz-(b.z1-a.z1)*bx)/den,u=((b.x1-a.x1)*az-(b.z1-a.z1)*ax)/den,ea=2/a.len,eb=2/b.len;
  if(t<-ea||t>1+ea||u<-eb||u>1+eb||a.rid===b.rid)continue;if((a.k===2||b.k===2)&&Math.min(t,1-t)*a.len>4&&Math.min(u,1-u)*b.len>4)continue;const cxx=a.x1+ax*t,czz=a.z1+az*t,sig=a.nm!==b.nm&&!!sigNear(cxx,czz),/* one phase for the whole junction: the more east-west street goes first (a coin toss per pair of streets left some corners red for ever) */ew=q=>Math.abs(q.x2-q.x1)>=Math.abs(q.z2-q.z1)?0:1,ph=ew(a);
  a.cross.push({t:clamp(t,0,1),o:b,to:clamp(u,0,1),sig,g:ph});b.cross.push({t:clamp(u,0,1),o:a,to:clamp(t,0,1),sig,g:ew(b)})}}}
 SEGS.forEach(s=>s.cross.sort((p,q)=>p.t-q.t))}
// how far a spot is from the nearest road edge; below zero means it is on the pavement
const HW=s=>s.k===2?6.5:s.k?(s.ow?5:7):(s.ow?3.75:4.25);
function roadGap(x,z){let b=1e9;const cx=Math.floor(x/SGC),cz=Math.floor(z/SGC);for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){const l=SG.get((cx+i)+','+(cz+j));if(!l)continue;
  for(const s of l){if(x<Math.min(s.x1,s.x2)-30||x>Math.max(s.x1,s.x2)+30||z<Math.min(s.z1,s.z2)-30||z>Math.max(s.z1,s.z2)+30)continue;const t=clamp(((x-s.x1)*(s.x2-s.x1)+(z-s.z1)*(s.z2-s.z1))/(s.len*s.len),0,1),d=Math.hypot(x-(s.x1+(s.x2-s.x1)*t),z-(s.z1+(s.z2-s.z1)*t))-HW(s);if(d<b)b=d}}return b}
function nearSeg(x,z,r){const l=SG.get(Math.floor(x/SGC)+','+Math.floor(z/SGC));let best=null,bd=r||14;if(l)for(const s of l){const t=clamp(((x-s.x1)*(s.x2-s.x1)+(z-s.z1)*(s.z2-s.z1))/(s.len*s.len),0,1),d=Math.hypot(x-(s.x1+(s.x2-s.x1)*t),z-(s.z1+(s.z2-s.z1)*t));if(d<bd){bd=d;best=s}}return best}
const greenFor=c=>(((time/9)|0)%2)===c.g;
function vehModel(type){const g=new THREE.Group(),c=TCOL[Math.random()*TCOL.length|0];let L=4.4,wd=.93,wz_=1.4;
 if(type==='bus'){L=10.5;wd=1.2;wz_=3.6;box(g,2.5,2.7,L,0xf4f4f2,0,.45,0);box(g,2.54,.8,L+.04,0x1d5fa8,0,.5,0);box(g,2.56,.95,L-1,0x1b2a30,0,1.75,0)}
 else if(type==='truck'){L=12;wd=1.2;wz_=4.4;box(g,2.4,2.4,2.4,c,0,.55,-4.7);box(g,2.3,.9,.1,0x1b2a30,0,1.8,-5.9);box(g,2.5,2.9,8.6,[0x2d6fb0,0xb23a2e,0x2f8a55,0xd9a22b][Math.random()*4|0],0,1,1.2);box(g,2.2,.4,9,0x2a2a2a,0,.6,1.2)}
 else{const cop=type==='cop';box(g,1.85,.62,4.4,cop?0x16181c:c,0,.32,0);if(cop){box(g,1.87,.63,1.5,0xf2f2f2,0,.32,.1)}box(g,1.7,.5,2.2,0x1b2a30,0,.94,.2);box(g,1.72,.07,2,cop?0xf2f2f2:c,0,1.44,.2);
  if(cop){g.userData.lr=new THREE.MeshBasicMaterial({color:0x551111});g.userData.lb=new THREE.MeshBasicMaterial({color:0x111155});const a=new THREE.Mesh(new THREE.BoxGeometry(.6,.16,.3),g.userData.lr);a.position.set(-.35,1.6,.2);g.add(a);const b=new THREE.Mesh(new THREE.BoxGeometry(.6,.16,.3),g.userData.lb);b.position.set(.35,1.6,.2);g.add(b)}}
 const hl=new THREE.MeshBasicMaterial({color:0xfff6c8}),tl=new THREE.MeshBasicMaterial({color:0xc41c1c}),hy=type==='bus'||type==='truck'?1:.7;
 [-.6,.6].forEach(x=>{const a=new THREE.Mesh(new THREE.BoxGeometry(.4,.15,.06),hl);a.position.set(x*wd/.93,hy,-L/2-.02);g.add(a);const b=new THREE.Mesh(new THREE.BoxGeometry(.4,.15,.06),tl);b.position.set(x*wd/.93,hy+.04,L/2+.02);g.add(b)});
 [[-wd,wz_],[wd,wz_],[-wd,-wz_],[wd,-wz_]].forEach(p=>{const w=cyl(g,.4,.4,.28,0x141414,p[0],0,p[1],10);w.rotation.z=Math.PI/2;w.position.y=.4});
 scene.add(g);return g}
function newVeh(type){return{g:vehModel(type),type,seg:null,t:0,dir:1,sp:18,wait:0,chase:false,half:type==='bus'||type==='truck'?5.6:2.3,x:0,z:0}}
function respawn(c){const near=SEGS.filter(s=>s.len>140&&Math.hypot(s.mx-car.x,s.mz-car.z)<(c.type==='car'?560:900)&&(c.type==='car'||c.type==='cop'||c.type==='sbus'||c.type==='amb'||s.k>=1||s.len>300));if(!near.length){c.g.visible=false;c.seg=null;return}
 const lit=c.type==='car'&&Math.random()<.5?near.filter(s=>s.k<2&&s.cross.some(q=>q.sig)&&Math.hypot(s.mx-car.x,s.mz-car.z)<520):[];for(let k=0;k<8;k++){const L=lit.length&&k<5?lit:near,s=L[Math.random()*L.length|0],t=Math.random(),x=s.x1+(s.x2-s.x1)*t,z=s.z1+(s.z2-s.z1)*t;
  if(Math.hypot(x-car.x,z-car.z)<140)continue;c.seg=s;c.t=t;c.dir=s.ow||Math.random()<.5?1:-1;c.sp=((s.k===2?28:15)+Math.random()*8)*(c.half>3?.8:1)*(st.easy?.78:1);c.cv=c.sp;c.plan=c.skip=null;c.po=0;c.g.visible=true;return}c.g.visible=false;c.seg=null}
function fillTraffic(n){while(traffic.length<n){const i=traffic.length;traffic.push(newVeh(i===14||i===15?'cop':i>15?'car':i===10?'sbus':i===12?'amb':i%7===3?'bus':i===8?'fire':i%7===5?'truck':'car'))}}
function updateTraffic(dt){fillTraffic(26);
 traffic.forEach((c,i)=>{if((st.slow||st.easy)&&i>=6&&i!==14||i>15&&(st.lv>0||i>25)){c.g.visible=false;c.seg=null;return}if(c.chase)return;if(c.kn){EXT.slide(c,dt);return}
  if(!c.seg){if(Math.random()<dt*2)respawn(c);return}let s=c.seg;
  const ux=(s.x2-s.x1)/s.len*c.dir,uz=(s.z2-s.z1)/s.len*c.dir,off=(s.ow?0:s.k?3:2.1)+(c.po||0);
  const x=s.x1+(s.x2-s.x1)*c.t-uz*off,z=s.z1+(s.z2-s.z1)*c.t+ux*off;c.x=x;c.z=z;
  const dx=car.x-x,dz=car.z-z,d=Math.hypot(dx,dz),ahead=dx*ux+dz*uz;
  const cv=c.cv||0,side=dx*-uz+dz*ux;let go=!(playing&&!(car.air>1.5)&&ahead>0&&ahead<c.half+(st.solid?9:3.6)&&Math.abs(side)<(st.solid?2.4:1.95)),slow=1;const TR=EXT.tr;if(TR&&playing)go=TR.you(c,s,ahead,side,d,dt)&&go;
  if(go)for(const cr of s.cross){if(!cr.sig)continue;const dd=(cr.t-c.t)*c.dir*s.len;if(dd>5&&dd<9+cv*cv/70&&!greenFor(cr)){go=false;break}}
  if(TR){if(go&&TR.gate(c,s))go=false;slow=TR.plan(c,s,ux,uz)}
  // keep a car's length behind whoever is in front, so a line forms at a red light
  if(go)for(const o of traffic){if(o===c||!o.seg||o.chase||!o.g.visible)continue;const ax=o.x-x,az=o.z-z,f=ax*ux+az*uz;if(f>0&&f<c.half+o.half+3.2+cv*cv/90&&Math.abs(ax*-uz+az*ux)<1.7&&(o.seg===s?o.dir===c.dir:o.seg.nm===s.nm&&o.hx*ux+o.hz*uz>.7)){go=false;break}}
  c.hx=ux;c.hz=uz;
  {const w=c.wait>0||!go?0:c.sp*slow;if(c.wait>0)c.wait-=dt;c.cv=cv+clamp(w-cv,-30*dt,9*dt)}
  if(c.cv>.05){const prev=c.t;c.t+=c.dir*c.cv*dt/s.len;
   let moved=false;for(const cr of s.cross){if((cr.t-prev)*c.dir<=0||(cr.t-c.t)*c.dir>0)continue;if(c.plan&&c.plan.cr===cr){c.seg=cr.o;c.t=cr.to;c.dir=c.plan.nd;c.plan=null;moved=true;break}}
   if(!moved&&(c.t<0||c.t>1)){const ns=(c.dir>0?s.n2:s.n1).filter(n=>n.end===0||!n.o.ow);if(ns.length){let best=ns[0],bv=-9;for(const n of ns){const sg=n.end===0?1:-1,v=((n.o.x2-n.o.x1)*ux+(n.o.z2-n.o.z1)*uz)*sg/n.o.len+Math.random()*.5;if(v>bv){bv=v;best=n}}
     c.seg=best.o;c.dir=best.end===0?1:-1;c.t=best.end===0?0:1}else if(s.ow){respawn(c);return}}}
  if(playing&&d<c.half+9&&EXT.touch&&EXT.touch(c,dt))return;
  if(c.t<0||c.t>1){c.dir=-c.dir;c.t=clamp(c.t,0,1)}
  if(d>(c.type==='car'?720:1100)){respawn(c);return}
  c.g.position.set(x,hAt(x,z)+.28,z);c.g.rotation.order='YXZ';c.g.rotation.y=Math.atan2(-ux,-uz);c.g.rotation.x=Math.atan2(hAt(x+ux*2,z+uz*2)-hAt(x-ux*2,z-uz*2),4)})}

/* ---------- markers ---------- */
const tgt=new THREE.Mesh(new THREE.CylinderGeometry(16,16,700,20,1,true),new THREE.MeshBasicMaterial({color:0x3dff9a,transparent:true,opacity:.3,depthWrite:false,fog:false,side:THREE.DoubleSide}));
tgt.position.y=350;tgt.visible=false;scene.add(tgt);
const pinObjs=[];
function drawPins(){pinObjs.forEach(o=>scene.remove(o));pinObjs.length=0;st.pins.forEach(p=>{const l=label(p.n,'#1d4f91',1);l.position.set(p.x,26+hAt(p.x,p.z),p.z);scene.add(l);pinObjs.push(l);l.userData.pin=1;
 const b=new THREE.Mesh(new THREE.CylinderGeometry(2.5,2.5,40,8,1,true),new THREE.MeshBasicMaterial({color:0x4aa3ff,transparent:true,opacity:.35,depthWrite:false,fog:false}));b.position.set(p.x,20+hAt(p.x,p.z),p.z);scene.add(b);pinObjs.push(b)})}
drawPins();

/* ---------- rain ---------- */
const rainN=700,rainG=new THREE.BufferGeometry(),rainP=new Float32Array(rainN*6);
for(let i=0;i<rainN;i++){const x=(Math.random()-.5)*90,y=Math.random()*45,z=(Math.random()-.5)*90;rainP.set([x,y,z,x+.25,y-1.8,z],i*6)}
rainG.setAttribute('position',new THREE.BufferAttribute(rainP,3));
const rain=new THREE.LineSegments(rainG,new THREE.LineBasicMaterial({color:0xcfd8e0,transparent:true,opacity:.45,fog:false}));rain.frustumCulled=false;rain.visible=false;scene.add(rain);

/* ---------- time of day and weather ---------- */
const ENVS={day:{i:'☀️',n:'Day',amb:[1,1,1],fog:0x8fb9dc,fd:9e-8,tint:[1,1,1],flat:0,hemi:.95,sun:.75,sc:0xfff2d8,night:0,wet:0},
 sunset:{i:'🌇',n:'Sunset',amb:[1.0,.86,.74],fog:0xe39a78,fd:1.2e-7,tint:[1,1,1],flat:0,sky:'sky_sunset',hemi:.7,sun:.8,sc:0xffa868,night:.25,wet:0},
 night:{i:'🌙',n:'Night',amb:[.27,.31,.44],fog:0x0f1a2e,fd:1.3e-7,tint:[.85,.85,.85],flat:0,sky:'sky_night',hemi:.3,sun:.09,sc:0x8ea6ff,night:1,wet:0},
 fog:{i:'🌫️',n:'Fog',amb:[.8,.83,.86],fog:0xb9c3c9,fd:4.5e-6,tint:[1,1,1],flat:.15,sky:'sky_fog',hemi:.85,sun:.15,sc:0xe8eef2,night:.35,wet:0},
 rain:{i:'🌧️',n:'Rain',amb:[.62,.66,.7],fog:0xa3aab0,fd:3.2e-7,tint:[.88,.88,.88],flat:0,sky:'sky_rain',hemi:.7,sun:.2,sc:0xdfe6ee,night:.2,wet:1}};
let env=ENVS.day;
function setEnv(k){if(!ENVS[k])k='day';st.env=k;env=ENVS[k];$('bEnv').textContent=env.i;FOG.setHex(env.fog);shared.amb.value.set(...env.amb);shared.fogD.value=env.fd;shared.wet.value=env.wet;shared.hl.value=env.night>.9?1:env.night*.6;
 setSky(env.sky||'sky');skyU.tint.value.set(...env.tint);skyU.flatMix.value=env.flat;hemi.intensity=env.hemi;sun.intensity=env.sun;sun.color.setHex(env.sc);headL.intensity=env.night>.9?.85:0;
 glowMats.forEach(m=>m.emissiveIntensity=(env.night>.9?.95:env.night*.5)*(m.dim||1));paintMats.forEach(m=>m.color.setScalar((env.wet?.7:.88)*(m.dim||1)));
 rain.visible=!!env.wet;scene.fog=null;EXT.env.forEach(f=>f(env))}
$('bEnv').onclick=()=>{const k=Object.keys(ENVS);setEnv(k[(k.indexOf(st.env)+1)%k.length]);toast(env.n);save()};

/* ---------- input ---------- */
function cap(el,id){try{el.setPointerCapture(id)}catch(e){}}
const inp={steer:0,gas:0,brake:0,look:0,lookHeld:false,horn:0};const keys={};
function hold(el,on,off){el.addEventListener('pointerdown',e=>{e.preventDefault();cap(el,e.pointerId);el.classList.add('on');on(e)});
 const up=e=>{el.classList.remove('on');off(e)};el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up)}
hold($('gas'),()=>inp.gas=1,()=>inp.gas=0);hold($('brake'),()=>inp.brake=1,()=>inp.brake=0);hold($('horn'),()=>{inp.horn=1;hornOn(true)},()=>{inp.horn=0;hornOn(false)});
(()=>{const el=$('steer'),k=$('knob');let id=null;
 const set=e=>{const r=el.getBoundingClientRect(),kw=k.offsetWidth/2;let v=(e.clientX-(r.left+r.width/2))/(r.width/2-kw);v=clamp(v,-1,1);inp.steer=v;k.style.transform='translateX('+v*(r.width/2-kw-2)+'px)'};
 el.addEventListener('pointerdown',e=>{e.preventDefault();id=e.pointerId;cap(el,id);set(e)});
 el.addEventListener('pointermove',e=>{if(e.pointerId===id)set(e)});
 const up=e=>{if(e.pointerId===id){id=null;inp.steer=0;k.style.transform=''}};el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up)})();
(()=>{const el=$('c');let id=null,lx=0;
 el.addEventListener('pointerdown',e=>{if(id===null){id=e.pointerId;lx=e.clientX;inp.lookHeld=true;cap(el,id)}});
 el.addEventListener('pointermove',e=>{if(e.pointerId===id){inp.look=clamp(inp.look-(e.clientX-lx)*.008,-3,3);lx=e.clientX}});
 const up=e=>{if(e.pointerId===id){id=null;inp.lookHeld=false}};el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up)})();
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT')return;keys[e.code]=1;if(e.code==='KeyV')toggleView();if(e.code==='KeyM')openMenu();if(e.code==='KeyH'&&!e.repeat){inp.horn=1;hornOn(true)}if(e.code.startsWith('Arrow')||e.code==='Space')e.preventDefault()});
addEventListener('keyup',e=>{keys[e.code]=0;if(e.code==='KeyH'){inp.horn=0;hornOn(false)}});
document.addEventListener('contextmenu',e=>e.preventDefault());

/* ---------- sound: engine, tires, horn, rain, radio ---------- */
let ac=null,sndOn=true,eng,engG,engF,tireG,rainSG,hornG,radioG,nextBeat=0,beat=0;
function OUT(){if(!ac._o){ac._o=ac.createGain();ac._o.gain.value=st.vol==null?.8:st.vol;ac._o.connect(ac.destination)}return ac._o}
function audio(){if(ac)return;try{ac=new (window.AudioContext||window.webkitAudioContext)();
 const o1=ac.createOscillator(),o2=ac.createOscillator();o1.type='sawtooth';o2.type='square';engF=ac.createBiquadFilter();engF.type='lowpass';engF.frequency.value=380;engG=ac.createGain();engG.gain.value=0;
 o1.connect(engF);o2.connect(engF);engF.connect(engG);engG.connect(OUT());o1.start();o2.start();eng=[o1,o2];
 const nb=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 const mk=(type,f,q)=>{const s=ac.createBufferSource();s.buffer=nb;s.loop=true;const fl=ac.createBiquadFilter();fl.type=type;fl.frequency.value=f;fl.Q.value=q;const g=ac.createGain();g.gain.value=0;s.connect(fl);fl.connect(g);g.connect(OUT());s.start();return g};
 tireG=mk('bandpass',900,.6);rainSG=mk('highpass',2500,.3);
 const h1=ac.createOscillator(),h2=ac.createOscillator();h1.type=h2.type='square';h1.frequency.value=392;h2.frequency.value=494;hornG=ac.createGain();hornG.gain.value=0;const hf=ac.createBiquadFilter();hf.type='lowpass';hf.frequency.value=1800;h1.connect(hf);h2.connect(hf);hf.connect(hornG);hornG.connect(OUT());h1.start();h2.start();
 radioG=ac.createGain();radioG.gain.value=.5;radioG.connect(OUT());ac._nb=nb}catch(e){ac=null}}
function hornOn(on){if(ac&&sndOn&&hornG)hornG.gain.setTargetAtTime(on?.07:0,ac.currentTime,.01)}
function honk(d){if(!ac||!sndOn)return;hornG.gain.setTargetAtTime(.06,ac.currentTime,.01);hornG.gain.setTargetAtTime(0,ac.currentTime+d,.02)}
function beep(f,d){if(!ac||!sndOn)return;try{const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=f;g.gain.value=.08;g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+d);o.connect(g);g.connect(OUT());o.start();o.stop(ac.currentTime+d)}catch(e){}}
const STN=[null,{n:'KGRT 98.9 Grit Rock',bpm:124,bass:[40,40,43,40,45,45,43,38],wave:'sawtooth',lead:[64,0,67,0,69,67,0,62]},{n:'Sound Jazz 88.5',bpm:96,bass:[36,40,43,45,46,45,43,40],wave:'triangle',lead:[0,70,0,67,0,65,63,0]},{n:'Tideflat Lo-Fi 101.3',bpm:78,bass:[33,0,40,0,38,0,36,0],wave:'sine',lead:[60,64,0,67,0,64,62,0]}];
const hz=m=>440*Math.pow(2,(m-69)/12);
function note(t,m,type,len,vol,lp){const o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=hz(m);g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+len);
 if(lp){const f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=lp;o.connect(f);f.connect(g)}else o.connect(g);g.connect(radioG);o.start(t);o.stop(t+len+.02)}
function hat(t,vol,len){const s=ac.createBufferSource();s.buffer=ac._nb;const f=ac.createBiquadFilter();f.type='highpass';f.frequency.value=6000;const g=ac.createGain();g.gain.setValueAtTime(vol,t);g.gain.exponentialRampToValueAtTime(.001,t+len);s.connect(f);f.connect(g);g.connect(radioG);s.start(t);s.stop(t+len+.02)}
function kick(t){const o=ac.createOscillator(),g=ac.createGain();o.frequency.setValueAtTime(130,t);o.frequency.exponentialRampToValueAtTime(45,t+.12);g.gain.setValueAtTime(.3,t);g.gain.exponentialRampToValueAtTime(.001,t+.18);o.connect(g);g.connect(radioG);o.start(t);o.stop(t+.2)}
const THEME={bpm:116,bass:[40,40,47,40,43,43,45,47],wave:'sawtooth',lead:[64,67,71,0,69,67,64,0]};
function radio(){if(!ac||!sndOn||(playing?!st.radio:st.nomus))return;const rs=playing?st.radio:1,s=playing?STN[rs]:THEME,step=60/s.bpm/2;if(nextBeat<ac.currentTime)nextBeat=ac.currentTime+.05;
 while(nextBeat<ac.currentTime+.25){const i=beat%8,t=nextBeat,bar=(beat/8|0)%4,tr=[0,0,5,-2][bar];
  if(s.bass[i])note(t,s.bass[i]+tr,s.wave,step*.95,.11,500);if(s.lead[i]&&(beat/16|0)%2)note(t,s.lead[i]+tr,rs===1?'square':'triangle',step*.8,.035,1800);
  if(i%4===0)kick(t);if(rs===1?i%2===1:i%2===0)hat(t,.05,.05);if(rs===2&&i%4===2)hat(t,.07,.18);nextBeat+=step;beat++}}
$('bRadio').onclick=()=>{audio();st.radio=(st.radio+1)%STN.length;toast(st.radio?'📻 '+STN[st.radio].n:'Radio off');save()};

/* ---------- game state ---------- */
let mode=null,playing=false,job=null,race=null,offers=[],cardT=0,toastT=0,balT=0,boardWait=0,guide=null,chatT=0,tollT=0,lastBT=null;
function toggleView(){EXT.viewed&&EXT.viewed();st.view=st.view===3?1:st.view===1?2:3;$('dash').style.display=(st.view===1&&playing)?'block':'none';carG.visible=st.view===3;if(playing)toast(st.view===3?'Chase view':st.view===1?'Driver view':'Road view');save()}
$('bView').onclick=toggleView;
function toast(t){$('toast').textContent=t;$('toast').style.display='block';toastT=2.8}
function say(who,t){const b=$('bal');b.innerHTML='<b></b> ';b.firstChild.textContent=who+':';b.appendChild(document.createTextNode(t));b.style.display='block';balT=5}
function showCard(l,t){$('cardI').src=l.img;$('cardT').textContent=l.n;$('cardP').textContent=l.t;$('card').style.display='grid';cardT=t}
function found(l){if(st.found.includes(l.id))return;st.found.push(l.id);l.beacon.visible=false;showCard(l,4.5);beep(880,.25);setTimeout(()=>beep(1320,.3),130);save();
 if(st.found.length===LM.length)setTimeout(()=>toast('All '+LM.length+' landmarks found. You know this town.'),4700)}
function nearestRoad(x,z){let best=null,bd=1e9;for(const s of SEGS){const d=Math.hypot(s.mx-x,s.mz-z);if(d<bd&&!solidAt(s.mx,s.mz)){bd=d;best=s}}
 if(best&&bd<1500)return[best.mx,best.mz,Math.atan2(best.x2-best.x1,-(best.z2-best.z1))];
 for(let r=0;r<900;r+=10)for(let a=0;a<6.28;a+=.4){const px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r;if(!solidAt(px,pz))return[px,pz,car.h]}return[wx(585),wz(1376),-1.13]}
function freeSpot(x,z){for(let r=0;r<160;r+=6)for(let a=0;a<6.28;a+=.5){const px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r;if(!solidAt(px,pz))return[px,pz]}return[x,z]}
const fmt=s=>Math.floor(s/60)+':'+String(Math.max(0,Math.floor(s%60))).padStart(2,'0');
function makeOffers(){offers=[];const pool=LM.slice();for(let i=0;i<3;i++){
  let a=pool.splice(Math.floor(Math.random()*pool.length),1)[0],b;do{b=LM[Math.floor(Math.random()*LM.length)]}while(b===a||Math.hypot(a.x-b.x,a.z-b.z)<700);
  const d=Math.hypot(a.x-b.x,a.z-b.z),ride=i===2;offers.push({a,b,d,ride,who:RIDERS[Math.random()*RIDERS.length|0],item:ITEMS[b.id],pay:Math.round((ride?25:15)+d*(ride?.028:.022)),time:Math.round(d/26+25)})}
 EXT.offers.forEach(f=>f(offers));$('cashB').textContent='$'+st.cash+' · '+st.done+' done';$('offers').innerHTML='';
 offers.forEach(o=>{const e=document.createElement('button');e.className='offer'+(o.ride?' ride':'');e.innerHTML='<img alt=""><div><b></b><span></span></div>';e.firstChild.src=o.b.img;
  e.querySelector('b').textContent=(o.tag||'')+(o.ride?('Give '+o.who+' a ride to '+o.b.n):('Take '+o.item+' to '+o.b.n));
  e.querySelector('span').textContent='Pick up at '+o.a.n+' · '+MI(o.d).toFixed(1)+' mi · $'+o.pay+' · '+fmt(o.time)+(o.ride?' once aboard':' once loaded');
  e.onclick=()=>{job={...o,stage:0,left:o.time};race=null;guide=null;$('jobO').style.display='none';beep(660,.15);$('jobChip').style.display='none';placeTgt()};$('offers').appendChild(e)});
 // the board waits behind a small button instead of covering the road
 $('jobChip').textContent='📋 '+offers.length+' jobs waiting · tap';$('jobChip').style.display='block'}
$('jobChip').onclick=()=>{$('cashB').textContent='$'+st.cash+' · '+st.done+' done';$('jobO').style.display='grid'};
function placeTgt(){let p=null;if(race)p=race.pts[race.i];else if(job){const l=job.stage?job.b:job.a;p=[l.x,l.z]}else if(guide)p=[guide.x,guide.z];
 if(!p){tgt.visible=false;return}tgt.position.x=p[0];tgt.position.z=p[1];tgt.material.color.setHex(race?0xff8a2a:guide&&!job?0x4aa3ff:0x3dff9a);tgt.visible=true}
$('jobX').onclick=()=>{$('jobO').style.display='none'};
function start(m){$('jobChip').style.display='none';$('jobO').style.display='none';mode=m;playing=true;job=null;race=null;placeTgt();$('title').style.display='none';$('dash').style.display=st.view===1?'block':'none';carG.visible=st.view===3;carG.userData.pass.visible=false;
 EXT.settle();
 audio();if(ac)ac.resume();if(m==='jobs'){makeOffers();$('jobChip').onclick()}}
$('mFree').onclick=()=>start('free');$('mJobs').onclick=()=>start('jobs');
function startRace(r){$('mapO').style.display='none';job=null;guide=null;carG.userData.pass.visible=false;const pts=racePts(r).map(p=>p.slice());
 car.x=pts[0][0];car.z=pts[0][1];car.v=0;car.h=Math.atan2(pts[1][0]-pts[0][0],-(pts[1][1]-pts[0][1]));{const f=findRoute(pts[0][0],pts[0][1],pts[1][0],pts[1][1]);if(f&&f.length>2){const q=f.find(e=>Math.hypot(e.x-pts[0][0],e.z-pts[0][1])>14)||f[1];car.h=Math.atan2(q.x-pts[0][0],-(q.z-pts[0][1]))}}camInit=false;race={r,pts,i:1,t:0,go:3};placeTgt();toast(r.n+': get ready')}

/* ---------- menu: map, races, garage, settings ---------- */
const miniImg=new Image();miniImg.src='mini.jpg';
/* ready-to-draw copies for the maps. Drawing straight from the jpg makes a phone unpack 11 megabytes again whenever it runs short of memory, ten times a second */
const MAPS={lo:null,hi:null};miniImg.addEventListener('load',()=>createImageBitmap(miniImg).then(b=>MAPS.lo=b).catch(()=>{}));
document.querySelectorAll('#tabs .x').forEach(b=>b.onclick=()=>{document.querySelectorAll('#tabs .x').forEach(x=>x.classList.toggle('on',x===b));document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('on',t.id===b.dataset.t))});
function row(html,btn,fn,on){const d=document.createElement('div');d.className='item';d.innerHTML='<span>'+html+'</span>';const b=document.createElement('button');b.className='x'+(on?' on':'');b.textContent=btn;b.onclick=fn;d.appendChild(b);return d}
// a piece of a picture drawn onto a map. Safari draws nothing at all when the piece hangs over the picture's edge, so it is trimmed to the picture first
function drawClip(g,im,sx,sy,sw,sh,dx,dy,dw,dh){const kx=dw/sw,ky=dh/sh,x0=Math.max(0,sx),y0=Math.max(0,sy),x1=Math.min(im.width,sx+sw),y1=Math.min(im.height,sy+sh);if(x1-x0<.5||y1-y0<.5)return;g.drawImage(im,x0,y0,x1-x0,y1-y0,dx+(x0-sx)*kx,dy+(y0-sy)*ky,(x1-x0)*kx,(y1-y0)*ky)}
function drawMenu(){const c=$('bigmap'),g=c.getContext('2d');g.drawImage(MAPS.lo||miniImg,0,0,c.width,c.height);const k=c.width/W;
 LM.forEach(l=>{const f=st.found.includes(l.id);g.beginPath();g.arc(l.p[0]*k,l.p[1]*k,7,0,7);g.fillStyle=f?'#ffc531':'#fff';g.fill();g.lineWidth=2;g.strokeStyle='#111';g.stroke()});
 st.pins.forEach(p=>{g.beginPath();g.arc((p.x/S+W/2)*k,(p.z/S+HO)*k,8,0,7);g.fillStyle='#4aa3ff';g.fill();g.strokeStyle='#fff';g.stroke()});
 if(tgt.visible){g.beginPath();g.arc((tgt.position.x/S+W/2)*k,(tgt.position.z/S+HO)*k,13,0,7);g.strokeStyle='#3dff9a';g.lineWidth=4;g.stroke()}
 const cx=(car.x/S+W/2)*k,cy=(car.z/S+HO)*k;g.save();g.translate(cx,cy);g.rotate(car.h);g.beginPath();g.moveTo(0,-14);g.lineTo(9,10);g.lineTo(-9,10);g.closePath();g.fillStyle='#ff3b30';g.fill();g.lineWidth=2;g.strokeStyle='#fff';g.stroke();g.restore();
 $('mapH').textContent='Landmarks '+st.found.length+' / '+LM.length;
 $('list').innerHTML='';LM.forEach(l=>{const li=document.createElement('li');li.textContent=l.n;if(st.found.includes(l.id)){li.className='f';li.onclick=()=>{$('mapO').style.display='none';showCard(l,8)}}$('list').appendChild(li)});
 const P=$('pins');P.innerHTML='';if(!st.pins.length)P.innerHTML='<div class="item"><small>Drive to your house, work or any favorite spot, then pin it. It gets its street address.</small></div>';
 st.pins.forEach((p,i)=>{const d=row('',guide===p?'Guiding':'Guide me',()=>{guide=guide===p?null:p;placeTgt();drawMenu()},guide===p);d.firstChild.innerHTML='<i style="background:#4aa3ff"></i><b></b> <small></small>';d.querySelector('b').textContent=p.n;d.querySelector('small').textContent=p.addr;
  const x=document.createElement('button');x.className='x';x.textContent='✕';x.onclick=()=>{if(guide===p)guide=null;st.pins.splice(i,1);drawPins();placeTgt();save();drawMenu()};d.appendChild(x);P.appendChild(d)});
 const R=$('races');R.innerHTML='';RACES.forEach(r=>{R.appendChild(row('<b>'+r.n+'</b><br><small>'+r.d+' · best '+(st.best[r.id]?st.best[r.id].toFixed(1)+' s':'none yet')+'</small>','Race',()=>startRace(r)))});
 const G=$('garage');G.innerHTML='';$('garCash').textContent='$'+st.cash;
 const sec=(title,list,own,cur,set)=>{const h=document.createElement('h4');h.textContent=title;G.appendChild(h);list.forEach((it,i)=>{const price=it[it.length-1],has=own.includes(i);
  G.appendChild(row((typeof it[1]==='number'&&list!==CARS?'<i style="background:#'+it[1].toString(16).padStart(6,'0')+'"></i>':'')+it[0],cur()===i?'On':has?'Use':'$'+price,()=>{if(!has){if(st.cash<price){toast('Not enough cash. Run some jobs.');return}st.cash-=price;own.push(i);beep(990,.2)}set(i);buildCar();save();drawMenu()},cur()===i))})};
 sec('Paint',PAINTS,st.own.p,()=>st.paint,i=>st.paint=i);sec('Wheels',WHEELS,st.own.w,()=>st.wheel,i=>st.wheel=i);sec('Cars',CARS,st.own.c,()=>st.car,i=>st.car=i);
 const Z=$('settings');Z.innerHTML='';
 Z.appendChild(row('<b>Mission arrow</b><br><small>Small tile beside the map. The blue line and the map still guide you when it is off</small>',st.nomis?'Off':'On',()=>{st.nomis=!st.nomis;save();drawMenu()},!st.nomis));
 Z.appendChild(row('<b>Bigger buttons</b>',st.big?'On':'Off',()=>{st.big=!st.big;applyUI();save();drawMenu()},st.big));
 Z.appendChild(row('<b>Left-handed layout</b><br><small>Pedals on the left, steering on the right</small>',st.left?'On':'Off',()=>{st.left=!st.left;applyUI();save();drawMenu()},st.left));
 Z.appendChild(row('<b>Picture quality</b><br><small>'+(st.q==='auto'?'Picks itself to keep driving smooth. Now: '+QN[st.lv]:st.q==='best'?'Always the sharpest picture':'Fewer houses, trees and cars; softer picture')+'</small>',{auto:'Auto',best:'Best',fast:'Fast'}[st.q],()=>{st.q={auto:'best',best:'fast',fast:'auto'}[st.q];AQ.reset();setLv(st.q==='fast'?2:0);save();drawMenu()},st.q==='auto'));
 Z.appendChild(row('<b>Sound</b>',sndOn?'On':'Off',()=>{sndOn=!sndOn;if(!sndOn&&ac){engG.gain.value=tireG.gain.value=rainSG.gain.value=hornG.gain.value=0}drawMenu()},sndOn));
 Z.appendChild(row('<b>Time and weather</b>',env.n,()=>{$('bEnv').onclick();drawMenu()}));
 Z.appendChild(row('<b>Radio</b>',st.radio?STN[st.radio].n:'Off',()=>{$('bRadio').onclick();drawMenu()})); Z.appendChild(row('<b>Solid traffic and trains</b><br><small>Off: you push other cars aside and keep rolling. Buildings are always solid.</small>',st.solid?'On':'Off',()=>{st.solid=!st.solid;save();drawMenu()},st.solid));EXT.menu.forEach(f=>f())}
function applyUI(){document.body.classList.toggle('bigui',!!st.big);document.body.classList.toggle('left',!!st.left)}
applyUI();
function openMenu(){if(!playing)return;drawMenu();$('mapO').style.display='grid'}
$('bMenu').onclick=openMenu;$('mapX').onclick=()=>$('mapO').style.display='none';
$('toTitle').onclick=()=>{$('mapO').style.display='none';playing=false;$('title').style.display='grid';$('dash').style.display='none';$('jobChip').style.display='none';$('storyO').style.display='none'};
$('unstick').onclick=()=>{putCar(car.x,car.z,car.h);$('mapO').style.display='none'};
$('pinAdd').onclick=()=>{if(st.pins.length>=6){toast('Six places is the limit. Remove one first.');return}const n=($('pinName').value||'My place').trim().slice(0,18)||'My place';
 const addr=(100+Math.floor(hash(car.x|0,car.z|0)*89)*100+Math.floor(hash(car.z|0,car.x|0)*9)*2+1)+' '+STREETS[Math.floor(hash((car.x*3)|0,(car.z*7)|0)*STREETS.length)];
 st.pins.push({n,addr,x:car.x,z:car.z});$('pinName').value='';drawPins();save();drawMenu()};
const mg=$('mini').getContext('2d');
/* mini map: pinch to zoom, tap to open the big map */
const MZ={near:28,far:620,P:new Map(),d:0,s:0,t:0,x:0,y:0,moved:false,pin:false,L:[],cx:1e9,cy:1e9,cs:0};
{const el=$('mini');el.style.touchAction='none';const gap=()=>{const [a,b]=[...MZ.P.values()];return Math.max(12,Math.hypot(a[0]-b[0],a[1]-b[1]))};
 const down=e=>{const on=e.target===el;if(!on){/* the second finger may land just outside the little circle */if(MZ.P.size!==1)return;const r=el.getBoundingClientRect();if(Math.hypot(e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)>r.width*1.05)return}
  if(MZ.P.size>1)return;e.preventDefault();e.stopPropagation();MZ.P.set(e.pointerId,[e.clientX,e.clientY]);if(MZ.P.size===1){MZ.t=performance.now();MZ.x=e.clientX;MZ.y=e.clientY;MZ.moved=MZ.pin=false}else{MZ.pin=true;MZ.d=gap();MZ.s=st.mz||260}};
 const move=e=>{const p=MZ.P.get(e.pointerId);if(!p)return;p[0]=e.clientX;p[1]=e.clientY;if(Math.hypot(e.clientX-MZ.x,e.clientY-MZ.y)>14)MZ.moved=true;if(MZ.P.size===2){st.mz=clamp(MZ.s*MZ.d/gap(),MZ.near,MZ.far);if(Math.abs(st.mz-260)<14)st.mz=260;drawMini()}};
 const up=e=>{if(!MZ.P.delete(e.pointerId))return;if(MZ.P.size)return;if(MZ.pin)save();else if(e.type==='pointerup'&&!MZ.moved&&performance.now()-MZ.t<600)openMenu()};
 addEventListener('pointerdown',down,true);addEventListener('pointermove',move,true);addEventListener('pointerup',up,true);addEventListener('pointercancel',up,true);
 el.addEventListener('wheel',e=>{e.preventDefault();st.mz=clamp((st.mz||260)*(e.deltaY>0?1.12:.89),MZ.near,MZ.far);drawMini()},{passive:false})}
// close up, the streets are drawn as clean lines with their names, because the photo alone turns to mush
function miniRoads(px,py,span,sc,R){if(Math.hypot(px-MZ.cx,py-MZ.cy)>span*.4||MZ.cs!==span){MZ.cx=px;MZ.cy=py;MZ.cs=span;const r=span*2.1*S,x=(px-W/2)*S,z=(py-HO)*S;MZ.L=SEGS.filter(s=>s.k!==2&&Math.abs(s.mx-x)<r+s.len/2&&Math.abs(s.mz-z)<r+s.len/2)}
 const X=v=>R+(v/S+W/2-px)*sc,Y=v=>R+(v/S+HO-py)*sc,a=clamp((170-span)/60,0,1);mg.globalAlpha=a;mg.lineCap='round';
 for(const [c,e] of[['#20262b',3],['#dfe4e6',0]])for(const big of[0,1]){mg.strokeStyle=c==='#dfe4e6'&&big?'#ffd977':c;mg.lineWidth=(big?13:7.5)/S*sc+e;mg.beginPath();for(const s of MZ.L)if(!!s.k==big){mg.moveTo(X(s.x1),Y(s.z1));mg.lineTo(X(s.x2),Y(s.z2))}mg.stroke()}
 if(span<100){const N=new Map();for(const s of MZ.L){if(!s.nm)continue;const d=Math.hypot(X(s.mx)-R,Y(s.mz)-R);if(d>R*.72||d<24)continue;const o=N.get(s.nm);if(!o||s.len>o.len)N.set(s.nm,s)}
  mg.font='bold 17px Helvetica,Arial,sans-serif';mg.textAlign='center';mg.textBaseline='middle';mg.lineWidth=4;mg.strokeStyle='#fff';mg.fillStyle='#14181b';const put=[];
  for(const s of[...N.values()].sort((a,b)=>b.len-a.len)){if(put.length>5)break;const x=X(s.mx),y=Y(s.mz);if(put.some(p=>Math.hypot(p[0]-x,p[1]-y)<46))continue;put.push([x,y]);let t=Math.atan2(s.z2-s.z1,s.x2-s.x1);if(t>Math.PI/2)t-=Math.PI;if(t<=-Math.PI/2)t+=Math.PI;mg.save();mg.translate(x,y);mg.rotate(t);const n=shortName(s.nm);mg.strokeText(n,0,0);mg.fillText(n,0,0);mg.restore()}}
 mg.globalAlpha=1}
function drawMini(){const R=118,span=st.mz||260;mg.save();mg.clearRect(0,0,236,236);mg.beginPath();mg.arc(R,R,R,0,7);mg.clip();
 const k=miniImg.width/W,px=car.x/S+W/2,py=car.z/S+HO;mg.fillStyle='#1e3a44';mg.fillRect(0,0,236,236);
 const im=span<200&&MAPS.hi||MAPS.lo||miniImg,q=im.width/W;if(im.width)drawClip(mg,im,(px-span)*q,(py-span)*q,span*2*q,span*2*q,0,0,236,236);
 const sc=236/(span*2);const dot=(qx,qy,c,r)=>{let dx=(qx-px)*sc,dy=(qy-py)*sc;const d=Math.hypot(dx,dy);if(d>R-8){dx*=(R-8)/d;dy*=(R-8)/d}mg.beginPath();mg.arc(R+dx,R+dy,r,0,7);mg.fillStyle=c;mg.fill();mg.lineWidth=2;mg.strokeStyle='#111';mg.stroke()};
 if(span<170)miniRoads(px,py,span,sc,R);
 LM.forEach(l=>{if(Math.hypot(l.p[0]-px,l.p[1]-py)<Math.min(span*1.4,900))dot(l.p[0],l.p[1],st.found.includes(l.id)?'#ffc531':'#fff',6)});
 st.pins.forEach(p=>dot(p.x/S+W/2,p.z/S+HO,'#4aa3ff',6));
 EXT.mini&&EXT.mini(mg,(x,z)=>[R+(x/S+W/2-px)*sc,R+(z/S+HO-py)*sc]);
 if(tgt.visible)dot(tgt.position.x/S+W/2,tgt.position.z/S+HO,race?'#ff8a2a':'#3dff9a',10);
 mg.translate(R,R);mg.rotate(car.h);mg.beginPath();mg.moveTo(0,-15);mg.lineTo(10,11);mg.lineTo(-10,11);mg.closePath();mg.fillStyle='#ff3b30';mg.fill();mg.lineWidth=2;mg.strokeStyle='#fff';mg.stroke();mg.restore()}

/* ---------- driving ---------- */
let gear='D',cruise=0,act=null,navT=null;
let vehSpec=()=>({v:st.car===1?.92:1,a:1,t:1,cam:12.5,camY:5.4});
// where the body last touched something, in the car's own frame: across, along
const TOUCH={t:-9,x:0,z:0,v:0};
function touchAt(x,z){const n=bodyHit(x,z,car.h);if(!n)return;const wxx=-HB.x/n,wzz=-HB.z/n,s=Math.sin(car.h),c=Math.cos(car.h);TOUCH.t=time;TOUCH.x=wxx*c+wzz*s;TOUCH.z=-(wxx*s-wzz*c);TOUCH.v=Math.abs(car.v)}
/* Arcade handling (Options > Controls): quick launch, sharp steering, long easy drifts, boost, jumps, and walls you glance off. AUTO always drives the calm way. */
const ARC={on:()=>st.phys!==0&&!(typeof auto!=='undefined'&&auto),nos:60,bst:false,fov:0,dT:0,eb:0,air:0,gy:null,r:0,px:0,pz:0,slow:1,drain:28,push:1,vb:24};
function drive(dt){
 const hold0=race&&race.go>0,A=ARC.on(),fly=A&&car.air>.02;
 let gas=!hold0&&(inp.gas||keys.ArrowUp||keys.KeyW)?1:0,brk=inp.brake||keys.ArrowDown||keys.KeyS?1:0;ARC.bst=A&&!hold0&&!!(inp.bst||keys.ShiftLeft)&&ARC.nos>(ARC.bst?0:10)&&car.v>2;if(ARC.bst){gas=1;ARC.nos=Math.max(0,ARC.nos-ARC.drain*dt)}const G=st.gears?gear:'';if(G==='P'){gas=0;brk=0;car.v*=Math.max(0,1-dt*6)}const revG=G==='R'&&gas;if(revG)gas=0;if(brk)cruise=0;const cru=cruise&&!gas&&!brk&&!hold0;const VH=vehSpec();
 const sIn=clamp(inp.steer+(keys.ArrowRight||keys.KeyD?1:0)-(keys.ArrowLeft||keys.KeyA?1:0),-1,1);
 car.steer+=(sIn-car.steer)*Math.min(1,dt*(A?13:8)/(1+Math.abs(car.v)/(A?140:80)));car.braking=!!brk&&car.v>.5;
 const rough=mask(car.x,car.z,2)>190,vmax=(A?(rough&&!VH.off?46:68)+(ARC.bst?ARC.vb:0):rough?34:58)*VH.v*vmul,grip=(env.wet?.82:1)*(st.season===2?.8:1)*(VH.g||1);
 if(fly);else if(gas)car.v+=(A?car.v>vmax?0:46*(1-.72*clamp(car.v/vmax,0,1))+(ARC.bst?34*ARC.push:0):24)*VH.a*grip*dt;else if(revG)car.v-=(car.v>0?30:A?24:14)*dt;else if(cru)car.v+=clamp(cruise-car.v,-9*dt,14*VH.a*dt);else if(!brk)car.v-=Math.sign(car.v)*Math.min(Math.abs(car.v),7*dt);
 if(brk&&!fly){if(car.v>0.5)car.v-=(A?64:46)*grip*dt;else if(st.gears)car.v=car.v<0?Math.min(0,car.v+40*dt):0;else car.v-=(A?26:14)*dt}
 if(car.v>vmax)car.v-=Math.min(car.v-vmax,(A?20:30)*dt);car.v=Math.max(A?-21:-14,car.v);
 car.h+=car.steer*(A?2.2*VH.t*(.5+.5*grip)*(car.drift?1.32:1)*(fly?.3:1)/(1+Math.abs(car.v)/54):1.7*VH.t*grip/(1+Math.abs(car.v)/38))*clamp(car.v/(A?6:9),-1,1)*dt;
 if(A&&!fly)laneHelp(dt,sIn);
 // the back wheels follow the nose: the car swings around its rear axle, and in hard turns the tires give a little
 const rb=tempCar==='truck'?4.5:tempCar?3:1.35,h0=car.ph==null?car.h:car.ph;let dh=car.h-h0;while(dh>Math.PI)dh-=2*Math.PI;while(dh<-Math.PI)dh+=2*Math.PI;
 if(Math.abs(dh)<.3){const mx=(Math.sin(car.h)-Math.sin(h0))*rb,mz=-(Math.cos(car.h)-Math.cos(h0))*rb;const n0=bodyHit(car.x,car.z,car.h);if(!isWater(car.x+mx+Math.sin(car.h)*2.4,car.z+mz-Math.cos(car.h)*2.4)&&bodyHit(car.x+mx,car.z+mz,car.h)<=n0){car.x+=mx;car.z+=mz}}else dh=0;car.ph=car.h;
 car.w=(car.w||0)+(dh/Math.max(dt,.001)-(car.w||0))*Math.min(1,dt*14);
 // sliding: the car keeps going the way it was going while the body turns; the tires pull it back in line once you let go
 {const eb=(inp.eb||keys.Space)&&car.v>5&&!auto,sT=auto?0:clamp(car.w*car.v*.0032/grip,-.13,.13);let s=car.sl||0;if(eb)car.drift=1;
  if(A&&!fly){// a tap of the e-brake, or the brake while turning hard, throws the tail out; holding GAS keeps the slide going
   if((eb&&!ARC.eb||!car.drift&&brk&&Math.abs(car.steer)>.6&&car.v>24)&&Math.abs(car.steer)>.12){car.drift=1;s+=car.steer*(eb?.36:.24)}
   if(car.drift){const m=Math.abs(s);if(m>.2)ARC.dT+=dt;ARC.nos=Math.min(100,ARC.nos+dt*clamp(m-.12,0,.8)*car.v*.5)}
   else if(ARC.dT>.7){car.v+=Math.min(13,ARC.dT*5);ARC.kick=.5;ARC.dT=0}else ARC.dT=0}ARC.eb=eb;
  if(car.drift&&A){s+=dh*(eb?1:.72);s-=s*Math.min(1,dt*(eb?.4:gas&&Math.abs(car.steer)>.15?1.15:3.6));s=clamp(s,-1.35,1.35);car.v-=car.v*Math.abs(Math.sin(s))*(gas&&!eb?.2:eb?.16:.42)*dt;if(!eb&&(Math.abs(s)<.12||car.v<4))car.drift=0}
  else if(car.drift&&!auto){s+=dh*(eb?.92:.55);s-=s*Math.min(1,dt*(eb?.7:gas&&Math.abs(car.steer)>.2?1.7:3)*grip);s=clamp(s,-1.45,1.45);car.v-=car.v*Math.abs(Math.sin(s))*(gas&&!eb?.22:.5)*dt;if(!eb&&(Math.abs(s)<.14||car.v<4))car.drift=0}
  else s+=(sT-s)*Math.min(1,dt*(Math.abs(sT)>Math.abs(s)?6:3.2));car.sl=s}
 if(G!=='P'&&(gas||revG||Math.abs(car.v)>2))car.v-=9*dt*clamp((hAt(car.x+Math.sin(car.h)*3,car.z-Math.cos(car.h)*3)-hAt(car.x-Math.sin(car.h)*3,car.z+Math.cos(car.h)*3))/6,-.35,.35);
 const sg=Math.sign(car.v||1),dx=Math.sin(car.h-car.sl)*car.v*dt,dz=-Math.cos(car.h-car.sl)*car.v*dt,fx=Math.sin(car.h)*2.4*sg,fz=-Math.cos(car.h)*2.4*sg;
 // a move counts only if the whole car stays clear of walls; a corner swung into a wall is eased back out, and a car that starts inside one can always drive out
 const inW=wall(car.x,car.z);let n0=bodyHit(car.x,car.z,car.h),ux=HB.x,uz=HB.z;
 if(n0&&!inW){const l=Math.hypot(ux,uz);if(l>.01){ux/=l;uz/=l;for(const e of[.12,.35,.8]){const x=car.x+ux*e,z=car.z+uz*e;if(!isWater(x,z)&&bodyHit(x,z,car.h)<n0){car.x=x;car.z=z;n0=bodyHit(x,z,car.h);break}}}}
 const ok=(nx,nz)=>{if(inW)return !isWater(nx+fx,nz+fz);if(isWater(nx+fx,nz+fz)||st.solid&&EXT.blocked.some(f=>f(nx+fx,nz+fz)))return false;const n=bodyHit(nx,nz,car.h);return !n||(n0&&n<=n0&&!wall(nx,nz)&&(nx-car.x)*ux+(nz-car.z)*uz>=0)};
 if(ok(car.x+dx,car.z+dz)){car.x+=dx;car.z+=dz}
 else if(A&&glance(dx,dz,ok,dt));
 else if(ok(car.x+dx,car.z)){touchAt(car.x+dx,car.z+dz);car.x+=dx;car.v*=.92}
 else if(ok(car.x,car.z+dz)){touchAt(car.x+dx,car.z+dz);car.z+=dz;car.v*=.92}
 else{touchAt(car.x+dx,car.z+dz);if(Math.abs(car.v)>12){beep(90,.15);EXT.crash.forEach(f=>f(Math.abs(car.v)))}car.v*=-.25}
 if(postOff>0)postOff-=dt;else hitPosts(tempCar==='bus'?6:tempCar==='truck'?8.2:2.35,tempCar?1.25:.92,!!tempCar);
 // Narrows toll, eastbound only
 const bt=((car.x-wx(BR.A[0]))*BR.ux+(car.z-wz(BR.A[1]))*BR.uz)/BR.len2,off=Math.abs((car.x-wx(BR.A[0]))*BR.uz-(car.z-wz(BR.A[1]))*BR.ux)/Math.sqrt(BR.len2);
 tollT-=dt;if(off<40&&lastBT!==null&&lastBT<.1&&bt>=.1&&bt<.3&&tollT<=0){tollT=20;if(st.cash>=6){st.cash-=6;toast('Narrows Bridge toll: $6');beep(520,.12)}else toast('Toll booth waves you through. No cash yet.')}
 lastBT=off<40?bt:null;if(A)arcAir(dt);else{car.air=car.vy=0;ARC.gy=null}
}
// no thumb on the wheel: the car settles itself along the lane instead of wandering off
function laneHelp(dt,sIn){if(Math.abs(sIn)>.06||Math.abs(car.steer)>.12||car.drift||car.v<12)return;const s=nearSeg(car.x,car.z,HWmax);if(!s||roadGap(car.x,car.z)>0)return;let a=Math.atan2(s.x2-s.x1,-(s.z2-s.z1))-car.h;while(a>Math.PI/2)a-=Math.PI;while(a<-Math.PI/2)a+=Math.PI;if(Math.abs(a)<.24)car.h+=a*Math.min(1,dt*2.1)}
const HWmax=9;
// slide along a wall and turn with it; only a square hit stops the car
function glance(dx,dz,ok,dt){const n=bodyHit(car.x+dx,car.z+dz,car.h),L=Math.hypot(HB.x,HB.z),l=Math.hypot(dx,dz);if(!n||L<.001||l<1e-5)return false;const nx=HB.x/L,nz=HB.z/L,dn=dx*nx+dz*nz;if(dn>=0||-dn/l>.8)return false;const tx=dx-dn*nx,tz=dz-dn*nz;let m=null;for(const o of[.02,.12,.3])if(ok(car.x+tx+nx*o,car.z+tz+nz*o)){m=o;break}if(m===null)return false;
 const v=Math.abs(car.v),hard=v*-dn/l;touchAt(car.x+dx,car.z+dz);car.x+=tx+nx*m;car.z+=tz+nz*m;if(hard>13&&!(ARC.gT>time)){ARC.gT=time+.5;beep(90,.12);EXT.crash.forEach(f=>f(hard));car.v*=.82}
 let a=Math.atan2(tx,-tz)-car.h;if(car.v<0)a+=Math.PI;while(a>Math.PI)a-=2*Math.PI;while(a<-Math.PI)a+=2*Math.PI;const h=car.h+clamp(a,-3*dt,3*dt);if(bodyHit(car.x,car.z,h)<=bodyHit(car.x,car.z,car.h)){car.h=h;car.ph=h}car.sl*=.8;car.v*=Math.pow(hard>8?.45:.72,dt);return true}
// jumps: when the hill drops away faster than the car can fall, it flies
function arcAir(dt){const g=hAt(car.x,car.z),d=Math.hypot(car.x-ARC.px,car.z-ARC.pz);ARC.px=car.x;ARC.pz=car.z;if(ARC.gy===null||d>6){ARC.gy=g;ARC.r=0;car.air=0;car.vy=0;return}
 const lim=Math.abs(car.v)*.42+1,r=clamp((g-ARC.gy)/dt,-lim,lim);ARC.gy=g;
 if(car.air>0){car.vy-=25*dt;car.y+=car.vy*dt;ARC.air+=dt;car.air=car.y-g;if(car.air<=0){const hit=r-car.vy;car.air=0;ARC.r=r;land(hit)}}
 else{const drop=ARC.r-r;if(drop>3&&car.v>24&&ARC.r>-5&&!tempCar){car.vy=Math.min(14,Math.max(2.6,ARC.r*1.4+3.6));car.y=g+.03;car.air=.03;ARC.air=0}ARC.r+=(r-ARC.r)*Math.min(1,dt*30)}}
function land(hit){const t=ARC.air;ARC.air=0;EXT.down&&EXT.down(t,hit);MO.pv-=clamp(hit*.05,0,.8);MO.rv+=(Math.random()-.5)*hit*.05;if(hit>5&&EXT.land)EXT.land(hit,t);ARC.nos=Math.min(100,ARC.nos+t*20)}
const reachR=l=>l.id&&NAV.n?Math.max(l.rr||95,nearestSegD(l)+25):95;
let roam=null;
function logic(dt){
 for(const l of LM){if(!st.found.includes(l.id)&&Math.hypot(l.x-car.x,l.z-car.z)<reachR(l))found(l)}
 let target=null,tt='',ts='';const ax=act&&!race?act.update(dt):null;
 if(ax){target=ax.t;tt=ax.tt;ts=ax.ts}else if(race){const p=race.pts[race.i],d=Math.hypot(p[0]-car.x,p[1]-car.z);target={x:p[0],z:p[1]};
  if(race.go>0){const b=Math.ceil(race.go);race.go-=dt;if(Math.ceil(race.go)!==b)beep(race.go<=0?1200:600,.15);tt=race.go>0?'Ready… '+Math.ceil(race.go):'GO!';ts=race.r.n}
  else{race.t+=dt;tt='Checkpoint '+race.i+' of '+(race.pts.length-1);ts=race.t.toFixed(1)+' s · '+MI(d).toFixed(1)+' mi'+(st.best[race.r.id]?' · best '+st.best[race.r.id].toFixed(1):'');
   if(d<70){race.i++;beep(900,.12);if(race.i>=race.pts.length){const old=st.best[race.r.id],win=!old||race.t<old,pay=old?(win?50:20):60;if(win)st.best[race.r.id]=race.t;st.cash+=pay;
     beep(1320,.4);const rr=race;rr.pay=pay;rr.old=old;race=null;EXT.raceDone.forEach(f=>f(rr,win));save();if(mode==='jobs')boardWait=6}placeTgt()}}}
 else if(job){const l=job.stage?job.b:job.a,d=Math.hypot(l.x-car.x,l.z-car.z);target=l;
   if(job.stage){job.left-=dt;tt=(job.ride?'Drop '+job.who+' at ':'Deliver to ')+l.n;ts=MI(d).toFixed(1)+' mi · '+fmt(job.left)+' left · $'+job.pay;
    if(job.ride&&(chatT-=dt)<=0){chatT=11+Math.random()*8;say(job.who,window.chatLine?chatLine(job.who):CHAT[Math.random()*CHAT.length|0])}
    if(job.left<=0){toast(job.ride?job.who+' got out and walked. No pay.':'Too late. No pay for that one.');beep(160,.4);carG.userData.pass.visible=false;const jf=job;job=null;placeTgt();boardWait=4;EXT.jobFail.forEach(f=>f(jf))}
    else if(d<reachR(l)&&Math.abs(car.v)<20){const bonus=Math.round(job.left*.4);st.cash+=job.pay+bonus;st.done++;if(job.ride)say(job.who,'Thanks, Zach. See you at work.');toast((job.ride?'Dropped off!':'Delivered!')+' +$'+job.pay+(bonus?' and $'+bonus+' speed bonus':''));beep(990,.2);setTimeout(()=>beep(1480,.3),140);carG.userData.pass.visible=false;const jd=job;job=null;placeTgt();boardWait=5;EXT.jobDone.forEach(f=>f(jd));save()}}
   else{tt=(job.ride?'Pick up '+job.who+' at ':'Pick up at ')+l.n;ts=MI(d).toFixed(1)+' mi'+(job.ride?'':' · '+job.item);if(d<reachR(l)&&Math.abs(car.v)<20){job.stage=1;placeTgt();beep(770,.2);
     if(job.ride){carG.userData.pass.visible=true;say(job.who,'Hey Zach! '+job.b.n+', please.');chatT=9}else toast('Loaded. Go!')}}}
 else if(guide){const d=Math.hypot(guide.x-car.x,guide.z-car.z);target=guide;tt=guide.n;ts=MI(d).toFixed(1)+' mi · '+guide.addr;if(d<40){toast('You made it to '+guide.n+'.');guide=null;placeTgt()}}
 else if(mode==='jobs'){boardWait-=dt;if(boardWait<=0&&$('jobO').style.display!=='grid'&&$('jobChip').style.display!=='block')makeOffers()}
 // free drive has no goal: nothing to follow unless you pick a place yourself. AUTO just wanders the streets.
 if(!target&&auto&&!race&&!job&&!act){if(!roam||Math.hypot(roam.x-car.x,roam.z-car.z)<110){roam=null;for(let i=0;i<60&&!roam;i++){const s=SEGS[Math.random()*SEGS.length|0],d=Math.hypot(s.mx-car.x,s.mz-car.z);if(s.main&&s.k!==2&&d>500&&d<2200)roam={x:s.mx,z:s.mz}}}}else roam=null;
 navT=target||roam;
 const free=ax&&ax.free;if((target||free)&&cardT<=0){$('sign').style.display='block';$('signT').textContent=tt;$('signS').textContent=ts;
  if(target)$('arrow').style.transform='rotate('+(Math.atan2(target.x-car.x,-(target.z-car.z))-car.h)+'rad)'}else $('sign').style.display='none';
 $('mph').textContent=Math.round(Math.abs(car.v)*1.1);
 $('stat').textContent='$'+st.cash+' · '+(mode==='jobs'?st.done+(st.done===1?' job':' jobs'):st.found.length+'/'+LM.length+' found');
 if(cardT>0&&(cardT-=dt)<=0)$('card').style.display='none';
 if(toastT>0&&(toastT-=dt)<=0)$('toast').style.display='none';
 if(balT>0&&(balT-=dt)<=0)$('bal').style.display='none';
}

/* ---------- how the body moves: it leans out of turns, dips under braking, squats when it pulls away ---------- */
const MO={r:0,rv:0,p:0,pv:0,v:0,st:0,h:null,x:0,z:0};
function motion(dt,u){if(dt<=0)return;const live=playing&&!paused,lat=live?(car.w||0)*car.v:0,ax=live?clamp((car.v-MO.v)/dt,-60,40):0;MO.v=car.v;const big=u.body?1:.7;
 const am=ARC.on()?1.75:1,rT=clamp(lat*.0024*(am>1?1.3:1)+(am>1&&car.drift?car.sl*.05:0),-.075*am,.075*am)*big,pT=clamp(ax*(ax<0?.001:.0012)*(am>1?1.25:1)+(ARC.bst?.018:0),-.045*am,.034*am)*big,n=Math.max(1,Math.ceil(dt/.017)),d=dt/n;
 for(let i=0;i<n;i++){MO.rv+=((rT-MO.r)*85-MO.rv*11)*d;MO.r+=MO.rv*d;MO.pv+=((pT-MO.p)*85-MO.pv*11)*d;MO.p+=MO.pv*d}
 MO.st+=(car.steer*.52/(1+Math.abs(car.v)/45)-MO.st)*Math.min(1,dt*13);const b=u.body||carG;if(b===carG){carG.rotation.x+=MO.p;carG.rotation.z=MO.r}else{carG.rotation.z=0;b.rotation.set(MO.p,0,MO.r)}}

/* ---------- camera ---------- */
const camP=new THREE.Vector3(),camL=new THREE.Vector3();let camInit=false,tOrbit=0;
function cam(dt){
 {const f=playing&&!camOverride?baseFov+ARC.fov:baseFov;if((st.view!==3||!playing||camOverride)&&camera.fov!==f){camera.fov=f;camera.updateProjectionMatrix()}}
 if(!inp.lookHeld)inp.look*=Math.max(0,1-dt*4);
 // the chase camera swings around a beat behind the car, so you see its side in a turn
 {let q=car.h-(MO.h==null?car.h:MO.h);while(q>Math.PI)q-=2*Math.PI;while(q<-Math.PI)q+=2*Math.PI;if(!camInit||st.view!==3||Math.abs(q)>2.4)q=0;const sd=car.drift?Math.abs(car.sl):0;q=clamp(q*Math.max(0,1-dt*(sd>.2?1.6:4.2)),-.4-sd*.75,.4+sd*.75);MO.h=car.h-q}
 const a=(st.view===3?MO.h:car.h)+inp.look,fx=Math.sin(a),fz=-Math.cos(a);
 if(!playing&&!(window.FL&&FL.at)){tOrbit+=dt*.05;const bx=wx(410),bz=wz(1215);camera.position.set(bx+Math.cos(tOrbit)*520,170,bz+Math.sin(tOrbit)*520);camera.lookAt(bx,30,bz);camInit=false;return}
 if(camOverride){camOverride(dt);return}const cy=hAt(car.x,car.z)+(st.view===3?Math.min(3,car.air||0)*.6+Math.max(0,(car.air||0)-3):car.air||0);
 if(st.view===2){const sx=Math.sin(car.h),sz=-Math.cos(car.h),fo=vehSpec().front||2.7,px=car.x+sx*fo,pz=car.z+sz*fo;camera.position.set(px,hAt(px,pz)+.8+(car.air||0),pz);camera.lookAt(car.x+fx*32,hAt(car.x+fx*32,car.z+fz*32)+.35,car.z+fz*32);camInit=false;return}
 if(st.view===1){const ey=cy+carG.userData.eye;camera.position.set(car.x+Math.sin(car.h)*.3-Math.cos(car.h)*.35,ey,car.z-Math.cos(car.h)*.3-Math.sin(car.h)*.35);camera.lookAt(car.x+fx*30,hAt(car.x+fx*30,car.z+fz*30)+carG.userData.eye-4.7,car.z+fz*30);camera.rotateZ(MO.r*.55);camera.rotateX(MO.p*.5);camInit=false;return}
 const VC=vehSpec();let cd=VC.cam;for(let q=3;q<=VC.cam;q+=1.5)if(hitBuilding(car.x-fx*q,car.z-fz*q)){cd=Math.max(5,q-2);break}const tx=car.x-fx*cd,tz=car.z-fz*cd;
 // a wall close behind: go up and look down instead of crowding the bumper
 const tight=1-cd/VC.cam,tall=camera.aspect<1;const ty=Math.max(hAt(tx,tz)+2.2,cy+VC.camY+tight*VC.cam*.45);{const fv=baseFov+20*tight+ARC.fov;if(Math.abs(camera.fov-fv)>.05){camera.fov+=(fv-camera.fov)*Math.min(1,dt*5);camera.updateProjectionMatrix()}}if(!camInit){camP.set(tx,ty,tz);camInit=true}else{const k=Math.min(1,dt*6),mx=car.x-MO.x,mz=car.z-MO.z;if(Math.hypot(mx,mz)<8){camP.x+=mx*.72;camP.z+=mz*.72}camP.x+=(tx-camP.x)*k;camP.z+=(tz-camP.z)*k;camP.y+=(ty-camP.y)*k}
 MO.x=car.x;MO.z=car.z;camera.position.copy(camP);const ah=8*(1-tight*.5);camL.set(car.x+fx*ah,cy+1.6-(tall?1.5:0),car.z+fz*ah);camera.lookAt(camL)}

/* ---------- main loop ---------- */
let last=0,acc=0,saveT=0,time=0;
// a short note of what the game is doing, kept by the app so a lock-up can be traced
let CITY=false;const crumb=s=>{window.__at=s;try{if(window.TacomaApp&&TacomaApp.mark)TacomaApp.mark(s)}catch(e){}};window.__fr=0;
addEventListener('error',e=>{if(e.message&&!window.__err){window.__err=1;crumb('ERROR '+e.message+' '+(e.filename||'').split('/').pop()+':'+e.lineno)}});addEventListener('unhandledrejection',e=>{if(!window.__err){window.__err=1;crumb('ERROR '+(e.reason&&e.reason.message||e.reason))}});
/* a mistake in one part (a sign, a walker, a surprise) skips that part for one frame. It never stops the picture, the controls or the rest of the city */
const GE={n:0,last:''};function guard(f,a,b){try{return f(a,b)}catch(e){GE.n++;f.__e=(f.__e||0)+1;const m=String(e&&e.message||e)+' @ '+String(e&&e.stack||'').split('\n').slice(1,3).map(q=>q.replace(/.*\//,'').replace(/[)]/g,'')).join(' < ');if(m!==GE.last){GE.last=m;crumb('ERROR '+m);try{localStorage.setItem('tacomaErr',m.slice(0,300))}catch(x){}console.error('guarded',e)}
 if(!Number.isFinite(car.x+car.z+car.h+car.v)){const p=nearestRoad(wx(585),wz(1376));car.x=p?p[0]:0;car.z=p?p[1]:0;car.h=p?p[2]:0;car.v=0;camInit=false}}}
function frame(t){window.__fr++;requestAnimationFrame(frame);const dt=Math.min(.05,(t-last)/1000||0);last=t;step(dt*ARC.slow)}
function step(dt){if(!CITY)return;const FLd=window.FL&&FL.load,PRE=!playing&&!FLd&&window.FL&&FL.pre&&FL.pre();time+=dt;const open=$('mapO').style.display==='grid'||$('jobO').style.display==='grid';
 if(playing&&maskData&&!open&&!paused&&!FLd){let held=false;try{held=!!(EXT.hold&&EXT.hold(dt))}catch(e){EXT.hold=null}if(!held){guard(drive,dt);guard(logic,dt)}guard(updateTraffic,dt)}
 if(CITY){const L=playing&&!open&&!paused&&!FLd;for(const f of EXT.step)guard(f,dt,L)}
 // the title is a picture and buttons. While nobody is touching it, the streets around your car are got ready a sliver at a time; any touch stops that at once
 if(!playing){if(!window.__nr&&window.stage)stage(dt);if(!PRE)return}
 const u=carG.userData;const cyy=hAt(car.x,car.z),sf=Math.sin(car.h)*2.3,cf=-Math.cos(car.h)*2.3;carG.position.set(car.x,cyy+.31+(car.air||0),car.z);carG.rotation.y=-car.h;{const q=Math.atan2(hAt(car.x+sf,car.z+cf)-hAt(car.x-sf,car.z-cf),4.6);car.tp=car.tp===undefined||!playing||!ARC.on()?q:car.tp+((car.air>.05?clamp(car.vy*.028,-.3,.3):q)-car.tp)*Math.min(1,dt*(car.air>.05?4:20));carG.rotation.x=car.tp}motion(dt,u);
 u.wheels.forEach(w=>w.rotation.x-=car.v*dt/u.wr);u.pivots.forEach(p=>p.rotation.y=-MO.st);u.br.color.setHex(car.braking?0xff2a2a:env.night>.9?0xb01818:0x7a0d0d);
 cam(dt);const here=playing||window.FL&&FL.at,fxp=here?car.x:wx(410),fzp=here?car.z:wz(1215);tilePump(FLd?3:1);updateTrees(fxp,fzp);updateHouses(fxp,fzp);if(maskData&&(acc===0||true))updateTiles(fxp,fzp);
 moveFerry(time);if(LZR.length)layRoads(camOverride?camera.position.x:fxp,camOverride?camera.position.z:fzp,3);
 const cp=camera.position;sky.position.copy(cp);shared.camPos.value.copy(cp);shared.time.value=time;shared.carPos.value.set(car.x,0,car.z);shared.carDir.value.set(Math.sin(car.h),-Math.cos(car.h));
 headL.position.set(car.x+Math.sin(car.h)*14,cyy+3,car.z-Math.cos(car.h)*14);
 if(rain.visible){rain.position.set(cp.x,cp.y-12,cp.z);const p=rainG.attributes.position;for(let i=0;i<rainN;i++){let y=p.array[i*6+1]-70*dt;if(y<0)y+=45;p.array[i*6+1]=y;p.array[i*6+4]=y-1.8}p.needsUpdate=true}
 for(const l of LM){const d=cp.distanceTo(l.lab.position),s=clamp(d*.085,26,260);l.lab.scale.set(s,s*.1875,1);l.lab.visible=d<5200}
 for(const o of pinObjs){if(o.userData.pin){const d=cp.distanceTo(o.position),s=clamp(d*.07,18,160);o.scale.set(s,s*.1875,1)}}
 tgt.position.y=350+hAt(tgt.position.x,tgt.position.z);tgt.material.opacity=.22+.1*Math.sin(time*4);
 if(ac&&sndOn){const v=Math.abs(car.v),on=playing&&!open?1:0;if(EXT.engine)EXT.engine(v,on,dt);else{eng[0].frequency.value=46+v*2.4+(inp.gas?8:0);eng[1].frequency.value=23+v*1.2;engF.frequency.value=320+v*14;engG.gain.value=on*(.03+v*.0005)}
  tireG.gain.value=on*Math.min(.05,v*.0009)*(env.wet?1.6:1);rainSG.gain.value=on&&env.wet?.035:0;radio()}
 if((acc+=dt)>.1){acc=0;if(playing)drawMini()}
 if(playing&&(saveT+=dt)>4){saveT=0;save()}
 if(!window.__nr){if(!PRE&&window.stage&&stage(dt))return;if((FLd||PRE)&&guard(FL.title))return;renderer.render(scene,camera);EXT.after&&EXT.after()}}

/* ---------- photo boards beside each landmark ---------- */
const onRail=(x,z,w)=>REAL.rail.some(r=>{const x1=wx(r[0]),z1=wz(r[1]),dx=wx(r[2])-x1,dz=wz(r[3])-z1,t=clamp(((x-x1)*dx+(z-z1)*dz)/(dx*dx+dz*dz||1),0,1);return Math.hypot(x-x1-dx*t,z-z1-dz*t)<w});
function addBoards(){const tl=new THREE.TextureLoader();LM.forEach(l=>{if(l.nu){l.board=[l.x,l.z];return}let bx=l.x,bz=l.z;
 out:for(let r=55;r<300;r+=12)for(let a=.6;a<6.9;a+=.35){const x=l.x+Math.cos(a)*r,z=l.z+Math.sin(a)*r;const ry=Math.atan2(l.x-x,l.z-z)+Math.PI/2,ux=Math.cos(ry),uz=-Math.sin(ry);if([-16,-8,0,8,16].every(o=>{const X=x+ux*o,Z=z+uz*o;return !solidAt(X,Z)&&roadGap(X,Z)>2.2&&!onRail(X,Z,5)})){bx=x;bz=z;break out}}
 l.board=[bx,bz];const g=new THREE.Group();g.position.set(bx,hAt(bx,bz),bz);g.rotation.y=Math.atan2(l.x-bx,l.z-bz)+Math.PI/2;
 const t=tl.load(l.img);t.minFilter=THREE.LinearFilter;t.generateMipmaps=false;
 const bm=new THREE.MeshBasicMaterial({map:t});[1,-1].forEach(sd=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(32,18),bm);m.position.set(0,15,.36*sd);if(sd<0)m.rotation.y=Math.PI;g.add(m)});
 box(g,33.4,19.4,.6,0x3b2a1a,0,5.3,0);box(g,1.2,6,1.2,0x3b2a1a,-12,0,0);box(g,1.2,6,1.2,0x3b2a1a,12,0,0);scene.add(g);const c=Math.cos(g.rotation.y),n=Math.sin(g.rotation.y);[-12,12].forEach(o=>postPut(postG,bx+o*c,bz-o*n,.8,'board'))})}

/* ---------- loading ---------- */
function dropArr(){this.array=null}
const LD={n:0,d:0,part:0};
function loadImg(src){LD.n++;return new Promise((ok,no)=>{const i=new Image();i.onload=()=>{LD.d++;ok(i)};i.onerror=()=>no(new Error(src));i.src=src})}
const J=u=>{LD.n++;return fetch(u).then(r=>r.json()).then(v=>{LD.d++;return v})};
Promise.all([loadImg('tacoma.jpg'),loadImg('masks.png'),loadImg('masks2.png'),J('houses.json'),J('segs.json'),J('big.json'),J('elev.json'),J('real.json'),new Promise(ok=>document.readyState==='loading'?document.addEventListener('DOMContentLoaded',ok,{once:true}):ok())]).then(([a,m,m2,b,sg,big,elev,real])=>{REAL=real;
 const ta=half(new THREE.Texture(a));if(PHONE)ta.format=THREE.RGBFormat;ta.needsUpdate=true;ta.anisotropy=renderer.capabilities.getMaxAnisotropy();
 if(renderer.capabilities.isWebGL2){ta.minFilter=THREE.LinearMipmapLinearFilter;ta.generateMipmaps=true}else{ta.minFilter=THREE.LinearFilter;ta.generateMipmaps=false}
 createImageBitmap(a).then(b=>MAPS.hi=b).catch(()=>{});
 const tm=new THREE.Texture(m);tm.needsUpdate=true;tm.minFilter=THREE.LinearFilter;tm.generateMipmaps=false;
 groundMat.uniforms.map.value=ta;shared.masks.value=tm;
 const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(m,0,0);maskData=g.getImageData(0,0,W,H).data;
 g.drawImage(m2,0,0);const d2=g.getImageData(0,0,W,H).data;houseOK=new Uint8Array(W*H);streetM=new Uint8Array(W*H);for(let i=0;i<W*H;i++){houseOK[i]=d2[i*4];streetM[i]=d2[i*4+1]}
 buildTerrain(elev);buildGround();LM.forEach(l=>{const h=hAt(l.x,l.z);if(l.id!=='narrows')l.g.position.y=h;l.lab.position.y+=h;l.beacon.position.y+=h});solidLM();drawPins();
 addBuildings(b,big);
 // the rest of the city goes up in short steps, so the title keeps moving and taps are never ignored
 const jobs=[()=>addRoads(sg),addBoards,...EXT.loaded],nJ=jobs.length;const nap=()=>new Promise(r=>setTimeout(r,0));return(async()=>{let t=performance.now();await nap();while(jobs.length){crumb('load '+(nJ-jobs.length)+' of '+nJ);jobs.shift()();LD.part=1-jobs.length/nJ;if(performance.now()-t>24){await nap();t=performance.now()}}CITY=true;setEnv(st.env);
 $('load').textContent=st.found.length||st.cash?('Welcome back. '+st.found.length+' of '+LM.length+' landmarks, $'+st.cash+'.'):'Start at the Narrows Bridge. The whole city is open.';
 $('mFree').disabled=$('mJobs').disabled=false;crumb('title')})()
}).catch(e=>{$('load').textContent='Could not load the city ('+e.message+'). Try reopening the page.'});
window.__g={EXT,hAt,inp,car,st,step,start,LM,found,get job(){return job},get race(){return race},isRoad,blocked,startRace,RACES,setEnv,makeOffers,get SEGS(){return SEGS},traffic,tiles,freeSpot,wall,hitBuilding,hitLM,LMS,lmShapes,bodyHit,isWater,bGrid,roadGap};
requestAnimationFrame(frame);
