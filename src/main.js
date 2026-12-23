import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {A,B} from './data.js';import {T,L} from './i18n.js';import {makeMats,buildPlan} from './scene.js';
const $=s=>document.querySelector(s),q=new URLSearchParams(location.search),V=THREE.Vector3;
const coarse=matchMedia('(pointer:coarse)').matches,TIER=q.has('tier')?+q.get('tier'):(coarse||innerWidth<700?0:1);
const st={plan:q.get('plan')==='b'?'b':'a',view:'orbit',lang:q.get('lang')==='zh'?'zh':'en',sp:0};
// ---- interface text
function text(){const t=T[st.lang];document.documentElement.lang=st.lang==='zh'?'zh-Hans':'en';document.title=t.title;
 document.querySelectorAll('[data-t]').forEach(e=>e.textContent=t[e.dataset.t]);document.querySelectorAll('[data-al]').forEach(e=>e.setAttribute('aria-label',t[e.dataset.al]));
 document.querySelectorAll('[data-plan]').forEach(e=>e.setAttribute('aria-pressed',e.dataset.plan===st.plan));document.querySelectorAll('[data-view]').forEach(e=>e.setAttribute('aria-pressed',e.dataset.view===st.view));document.querySelectorAll('[data-sp]').forEach(e=>e.setAttribute('aria-pressed',+e.dataset.sp===st.sp));
 $('#species').hidden=st.plan!=='a'||st.view==='draw';$('#pad').hidden=st.view!=='walk';$('#sheet').hidden=st.view!=='draw';
 $('#sheet img').src=`drawing-${st.plan}.jpg`;$('#sheet img').alt=t.draw+': '+t[st.plan];if(last)label(last)}
let last=null,hintT;
function label(k){last=k;const t=T[st.lang],l=L[k];const zh=st.lang==='zh';$('#name').textContent=zh?l[2]:(l[0]||l[1]);$('#note').textContent=zh?l[3]:(l[0]?l[1]:'');
 $('#src').textContent=l[0]?(zh?`${t.drawn}：“${l[0].replace(/^Tall tree: .*/,'Tall tree')}”`:t.drawn):t.notw;$('#card').hidden=false;$('#hint').classList.add('off')}
function hint(k){const h=$('#hint');h.textContent=T[st.lang][k];h.classList.remove('off');clearTimeout(hintT);hintT=setTimeout(()=>h.classList.add('off'),5200)}
const viewHint=()=>st.view==='orbit'?hint(hinted++?'hintO':'tap'):hint({top:'hintT',walk:'hintW',draw:'hintD'}[st.view]);let hinted=0;
const closeCard=()=>{last=null;$('#card').hidden=true};
// ---- renderer
let R;try{R=new THREE.WebGLRenderer({canvas:$('#c'),antialias:true,powerPreference:'high-performance'})}catch(e){st.view='draw';text();$('#load').remove();$('#hint').textContent=T[st.lang].fail;document.querySelectorAll('[data-view]').forEach(b=>b.disabled=b.dataset.view!=='draw');bindUI();throw e}
const maxPR=Math.min(devicePixelRatio||1,2);let PR=maxPR;R.setPixelRatio(PR);R.shadowMap.enabled=true;R.shadowMap.type=THREE.PCFShadowMap;R.shadowMap.autoUpdate=false;R.toneMapping=THREE.NeutralToneMapping;R.toneMappingExposure=.86;
const sc=new THREE.Scene(),HZ=new THREE.Color(0xc9d3da);sc.fog=new THREE.Fog(HZ,22,72);sc.background=HZ;
const mt=makeMats(TIER,'./');const TL=new THREE.TextureLoader();
const envJob=new Promise(r=>TL.load('./tex/env.jpg',t=>{t.mapping=THREE.EquirectangularReflectionMapping;t.colorSpace=THREE.SRGBColorSpace;const p=new THREE.PMREMGenerator(R);sc.environment=p.fromEquirectangular(t).texture;sc.environmentIntensity=1.15;t.dispose();p.dispose();r()},undefined,r));
const dome=new THREE.Mesh(new THREE.SphereGeometry(85,48,24,0,Math.PI*2,0,Math.PI*1060/2048),new THREE.MeshBasicMaterial({side:THREE.BackSide,fog:false,toneMapped:false,depthWrite:false}));dome.renderOrder=-1;sc.add(dome);
const skyJob=new Promise(r=>TL.load('./tex/sky.jpg',t=>{t.colorSpace=THREE.SRGBColorSpace;dome.material.map=t;dome.material.needsUpdate=true;r()},undefined,r));
const base=new THREE.Mesh(new THREE.CircleGeometry(84,64).rotateX(-Math.PI/2),mt.base);base.position.y=-.012;base.receiveShadow=true;sc.add(base);
const sun=new THREE.DirectionalLight(0xfff0da,3.0);sun.castShadow=true;sun.shadow.mapSize.setScalar(TIER?4096:2048);sun.shadow.bias=-.0004;sun.shadow.normalBias=.018;sun.shadow.radius=TIER?2.5:1.6;sc.add(sun,sun.target);
const cam=new THREE.PerspectiveCamera(42,1,.05,200);
const oc=new OrbitControls(cam,R.domElement);oc.enableDamping=true;oc.dampingFactor=.09;oc.addEventListener('change',()=>dirty=3);
const plans={};let cur,dirty=3,wide=true;
const portrait=()=>innerHeight>innerWidth*1.05;
function getPlan(id){return plans[id]||(plans[id]=(()=>{const p=buildPlan(id==='a'?A:B,mt,TIER);p.g.visible=false;sc.add(p.g);return p})())}
function shadows(){R.shadowMap.needsUpdate=true;dirty=3}
function aimSun(){const P=cur.P,d=new V(...P.sun);if(st.view==='top'){d.x*=.35;d.z*=.35}sun.position.copy(sun.target.position).addScaledVector(d.normalize(),20)}
function setPlan(id){st.plan=id;const p=getPlan(id);if(cur)cur.g.visible=false;cur=p;p.g.visible=true;if(st.sp&&id==='a')p.buildTrees(1);species();
 const[x0,y0,x1,y1]=p.P.box,c=new V(p.X((x0+x1)/2),0,p.Z((y0+y1)/2));sun.target.position.copy(c);const h=Math.hypot(p.X(x1)-p.X(x0),p.Z(y1)-p.Z(y0))/2+.8,s=sun.shadow.camera;s.left=s.bottom=-h;s.right=s.top=h;s.near=4;s.far=36;s.updateProjectionMatrix();closeCard();setView(st.view)}
function species(){const s=st.plan==='a'?st.sp:0;if(s)cur.buildTrees(1);cur.species[0].visible=!s;cur.species[1].visible=!!s;shadows()}
// Closest camera in the given direction that keeps the whole plan inside the area left free by the buttons.
function fitView(dir){text();const bare=q.has('bare'),W0=innerWidth,H0=innerHeight,s=$('#species'),short=H0<=480,mx=portrait()?10:24,top=bare?20:short?12:(s.hidden?$('#top'):s).getBoundingClientRect().bottom+10,bot=bare?H0-20:$('#views').getBoundingClientRect().top-(portrait()?56:14);
 const k=Math.tan(cam.fov*Math.PI/360),a=W0/H0,L0=(mx/W0*2-1)*k*a,R0=-L0,T0=(1-top/H0*2)*k,B0=(1-bot/H0*2)*k;const rt=new V(0,1,0).cross(dir).normalize(),up=dir.clone().cross(rt);
 let r1=-1e9,l1=1e9,t1=-1e9,b1=1e9;for(const v of cur.fit){const x=v.dot(rt),y=v.dot(up),c=v.dot(dir);r1=Math.max(r1,x+R0*c);l1=Math.min(l1,x+L0*c);t1=Math.max(t1,y+T0*c);b1=Math.min(b1,y+B0*c)}
 const d=Math.max((r1-l1)/(R0-L0),(t1-b1)/(T0-B0)),sx=(r1-R0*d+l1-L0*d)/2,sy=(t1-T0*d+b1-B0*d)/2;
 cam.position.copy(rt).multiplyScalar(sx).addScaledVector(up,sy).addScaledVector(dir,d);oc.target.copy(cam.position).addScaledVector(dir,-(cam.position.y-.8)/dir.y);const D=cam.position.distanceTo(oc.target);oc.maxDistance=D*1.35;cam.userData.fit=D}
function setView(v){st.view=v;const p=cur,P=p.P;closeCard();const walk=v==='walk';p.full.visible=walk;p.cut.visible=!walk;oc.enabled=v==='orbit'||v==='top';
 if(v==='orbit'){const c=portrait()?P.camP:P.cam;cam.fov=portrait()?46:38;oc.enableRotate=true;oc.minPolarAngle=.05;oc.maxPolarAngle=1.5;oc.minDistance=1.2;oc.screenSpacePanning=false;fitView(new V(...c.off).normalize());
  oc.touches={ONE:THREE.TOUCH.ROTATE,TWO:THREE.TOUCH.DOLLY_PAN};oc.mouseButtons={LEFT:THREE.MOUSE.ROTATE,MIDDLE:THREE.MOUSE.DOLLY,RIGHT:THREE.MOUSE.PAN}}
 if(v==='top'){const[x0,y0,x1,y1]=P.box,w=(x1-x0)*P.S,h=(y1-y0)*P.S,a=innerWidth/innerHeight,pt=q.has('bare')?0:150,k=1-pt*1.75/innerHeight;cam.fov=3.6;const H=Math.max(h/k,w/a)*1.07,d=H/2/Math.tan(cam.fov*Math.PI/360);oc.enableRotate=false;oc.minDistance=d*.12;oc.maxDistance=d*1.4;oc.screenSpacePanning=true;oc.minPolarAngle=0;oc.target.set(p.X((x0+x1)/2),0,p.Z((y0+y1)/2)+(pt?H*.012:0));cam.position.copy(oc.target).add(new V(0,d,d*.0001));
  oc.touches={ONE:THREE.TOUCH.PAN,TWO:THREE.TOUCH.DOLLY_PAN};oc.mouseButtons={LEFT:THREE.MOUSE.PAN,MIDDLE:THREE.MOUSE.DOLLY,RIGHT:THREE.MOUSE.PAN}}
 cam.userData.top=v==='top';const fd=cam.userData.fit||20;sc.fog.near=v==='top'?1500:v==='orbit'?Math.max(26,fd*1.5):16;sc.fog.far=v==='top'?1900:v==='orbit'?Math.max(74,fd*3.2):74;cam.near=v==='top'?8:v==='orbit'?.4:.05;cam.far=v==='top'?700:200;dome.visible=v!=='top';
 if(walk){cam.fov=portrait()?66:58;const[a,b,c,d]=P.start;W.x=p.X(a);W.z=p.Z(b);W.yaw=Math.atan2(-(c-a),-(d-b));W.pitch=-.12;W.vx=W.vt=0}
 cam.updateProjectionMatrix();if(oc.enabled)oc.update();wallState=null;aimSun();shadows();text();viewHint();if(v==='draw')resetSheet()}
let wallState=null;const tmp=new V();
function wallCut(){const s=cur.walls.map(w=>st.view==='walk'?1:st.view==='top'?0:(tmp.copy(cam.position).sub(w.c).dot(w.n)<0?1:0));const k=s.join();if(k!==wallState){wallState=k;cur.walls.forEach((w,i)=>{w.hi.visible=!!s[i];w.lo.visible=!s[i]});shadows()}}
// ---- walking
const W={x:0,z:0,yaw:0,pitch:0,vx:0,vt:0},keys={};
function step(dt){const f=(keys.f?1:0)-(keys.b?1:0),t=(keys.l?1:0)-(keys.r?1:0);W.vx+=(f*1.25-W.vx)*Math.min(1,dt*7);W.vt+=(t*1.15-W.vt)*Math.min(1,dt*9);W.yaw+=W.vt*dt;
 const dx=-Math.sin(W.yaw)*W.vx*dt,dz=-Math.cos(W.yaw)*W.vx*dt;if(cur.canWalk(W.x+dx,W.z+dz)){W.x+=dx;W.z+=dz}else if(cur.canWalk(W.x+dx,W.z))W.x+=dx;else if(cur.canWalk(W.x,W.z+dz))W.z+=dz;
 if(Math.abs(W.vx)>.004||Math.abs(W.vt)>.004)dirty=2;cam.position.set(W.x,1.55,W.z);cam.rotation.set(W.pitch,W.yaw,0,'YXZ')}
// ---- pointer: tap for a name, drag to look in walk
const pts=new Map();let moved=0,multi=false;const cv=$('#c'),ray=new THREE.Raycaster();
cv.addEventListener('pointerdown',e=>{pts.set(e.pointerId,[e.clientX,e.clientY]);if(pts.size===1){moved=0;multi=false}else multi=true;if(st.view==='walk')cv.setPointerCapture(e.pointerId)});
cv.addEventListener('pointermove',e=>{const p=pts.get(e.pointerId);if(!p)return;const dx=e.clientX-p[0],dy=e.clientY-p[1];moved+=Math.abs(dx)+Math.abs(dy);pts.set(e.pointerId,[e.clientX,e.clientY]);if(st.view==='walk'&&pts.size===1){W.yaw+=dx*.0042;W.pitch=Math.max(-1.2,Math.min(1.1,W.pitch+dy*.0036));dirty=2}});
const up=e=>{if(!pts.delete(e.pointerId))return;if(e.type==='pointerup'&&moved<12&&!multi)tap(e.clientX,e.clientY)};cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
export function what(x,y){ray.setFromCamera(new THREE.Vector2(x/innerWidth*2-1,1-y/innerHeight*2),cam);const h=ray.intersectObjects(cur.pick,false)[0];const o=ray.ray.origin,d=ray.ray.direction,t=d.y<0?-o.y/d.y:1e9;
 const vis=[...cur.walls.map(w=>w.hi.visible?w.hi:w.lo),st.view==='walk'?cur.full.children[0]:cur.cut.children[0]],s=ray.intersectObjects(vis,false)[0];const hd=h?h.distance:1e9,sd=s?s.distance:1e9;
 if(h&&hd<sd&&hd<t+.3){const k=h.object.userData.k;return k==='tree'?`tree${st.plan==='a'&&st.sp?2:1}${st.plan.toUpperCase()}`:k}
 if(s&&sd<t+.01)return s.object===vis[vis.length-1]?'house':'wall';if(t<1e8)return cur.groundAt(o.x+d.x*t,o.z+d.z*t);return null}
function tap(x,y){const k=what(x,y);k?label(k):closeCard()}
// ---- drawing sheet: pinch and drag
const Z={s:1,x:0,y:0},im=$('#sheet img'),zp=new Map();const zset=()=>{const m=Math.max(0,(Z.s-1)*.6);Z.x=Math.max(-innerWidth*m,Math.min(innerWidth*m,Z.x));Z.y=Math.max(-innerHeight*m,Math.min(innerHeight*m,Z.y));im.style.transform=`translate(${Z.x}px,${Z.y}px) scale(${Z.s})`};function resetSheet(){Z.s=1;Z.x=Z.y=0;zset()}
const sh=$('#sheet');sh.addEventListener('pointerdown',e=>{zp.set(e.pointerId,[e.clientX,e.clientY]);sh.setPointerCapture(e.pointerId)});
sh.addEventListener('pointermove',e=>{if(!zp.has(e.pointerId))return;const o=[...zp.values()].map(a=>[...a]),p=zp.get(e.pointerId),dx=e.clientX-p[0],dy=e.clientY-p[1];zp.set(e.pointerId,[e.clientX,e.clientY]);const n=[...zp.values()];if(n.length===2){const D=a=>Math.hypot(a[0][0]-a[1][0],a[0][1]-a[1][1]);Z.s=Math.max(1,Math.min(6,Z.s*D(n)/D(o)));Z.x+=dx/2;Z.y+=dy/2}else{Z.x+=dx;Z.y+=dy}zset()});
for(const t of['pointerup','pointercancel'])sh.addEventListener(t,e=>zp.delete(e.pointerId));sh.addEventListener('wheel',e=>{e.preventDefault();Z.s=Math.max(1,Math.min(6,Z.s*Math.exp(-e.deltaY*.0015)));zset()},{passive:false});sh.addEventListener('dblclick',()=>{Z.s=Z.s>1?1:2.5;zset()});
// ---- buttons
function bindUI(){document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>cur?setView(b.dataset.view):0);
 document.querySelectorAll('[data-plan]').forEach(b=>b.onclick=()=>{if(!cur){st.plan=b.dataset.plan;text();return}if(b.dataset.plan===st.plan)return;if(plans[b.dataset.plan])return setPlan(b.dataset.plan);$('#load').classList.remove('done');setTimeout(()=>{setPlan(b.dataset.plan);R.compile(sc,cam);requestAnimationFrame(()=>requestAnimationFrame(()=>$('#load').classList.add('done')))},60)});
 document.querySelectorAll('[data-sp]').forEach(b=>b.onclick=()=>{st.sp=+b.dataset.sp;species();closeCard();text()});$('#lang').onclick=()=>{st.lang=st.lang==='en'?'zh':'en';text();$('#hint').classList.add('off')};$('#x').onclick=closeCard;
 document.querySelectorAll('[data-k]').forEach(b=>{const k=b.dataset.k,on=e=>{e.preventDefault();keys[k]=1;b.classList.add('dn');try{b.setPointerCapture(e.pointerId)}catch{}},off=()=>{keys[k]=0;b.classList.remove('dn')};b.addEventListener('pointerdown',on);for(const t of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(t,off);b.addEventListener('contextmenu',e=>e.preventDefault())});
 const km={ArrowUp:'f',KeyW:'f',ArrowDown:'b',KeyS:'b',ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r'};addEventListener('keydown',e=>{if(st.view==='walk'&&km[e.code]){keys[km[e.code]]=1;e.preventDefault()}if(e.code==='Escape')closeCard()});addEventListener('keyup',e=>{if(km[e.code])keys[km[e.code]]=0});addEventListener('blur',()=>{for(const k in keys)keys[k]=0})}
function size(){const p=wide;wide=portrait();R.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();dirty=3;if(cur&&p!==wide&&(st.view==='orbit'||st.view==='top'))setView(st.view)}
// ---- loop: draws only when something changes; quality follows the measured frame time
const wind=TIER&&!matchMedia('(prefers-reduced-motion:reduce)').matches&&!q.has('still');let tPrev=0,slow=0,fast=0,frames=0;
function lod(f){for(const id in plans)plans[id].g.traverse(o=>{if(o.userData.lod)o.count=o.userData.full*f|0})}let lodF=1;
function loop(t){requestAnimationFrame(loop);const raw=t-tPrev,dt=Math.min(.05,raw/1000);tPrev=t;if(!cur||document.hidden||st.view==='draw')return;
 if(st.view==='walk')step(dt);else{oc.update()}wallCut();if(wind)mt.uni.time.value=t/1000;
 if(!dirty&&!wind)return;if(dirty)dirty--;mt.uni.sunV.value.copy(sun.position).sub(sun.target.position).normalize().transformDirection(cam.matrixWorldInverse);R.render(sc,cam);frames++;
 if(frames>12&&raw<400){if(raw>36)slow++;else if(raw<24)slow=Math.max(0,slow-1);if(slow>14&&!q.has('still')){slow=0;if(PR>1.01){PR=Math.max(1,PR*.8);R.setPixelRatio(PR);size()}else if(lodF>.45){lodF-=.25;lod(lodF);dirty=3}}}}
bindUI();text();size();addEventListener('resize',size);
if(q.has('bare'))document.body.classList.add('bare');
const v0=q.get('view');
Promise.all([mt.ready,envJob,skyJob]).then(()=>{st.view=['orbit','top','walk','draw'].includes(v0)?v0:'orbit';if(q.get('sp')==='2')st.sp=1;setPlan(st.plan);cam.updateMatrixWorld();requestAnimationFrame(loop);requestAnimationFrame(()=>requestAnimationFrame(()=>{$('#load').classList.add('done');window.__ready=true}))});
window.__g={L,fitPx:()=>{cam.updateMatrixWorld();let r=[1e9,1e9,-1e9,-1e9];for(const v of cur.fit){const p=v.clone().project(cam),x=(p.x+1)/2*innerWidth,y=(1-p.y)/2*innerHeight;r=[Math.min(r[0],x),Math.min(r[1],y),Math.max(r[2],x),Math.max(r[3],y)]}return r.map(Math.round)},st,what,cam,oc,W,R,plans,project(k,i=0){const o=cur.pick.filter(p=>p.userData.k===k)[i];const v=o.position.clone().project(cam);return[(v.x+1)/2*innerWidth,(1-v.y)/2*innerHeight]},info:()=>({tri:R.info.render.triangles,calls:R.info.render.calls,PR,lodF,TIER,frames}),dirty(){dirty=3}};
