import * as THREE from 'three';
import {rng,inside,noise,stone,ext,flat,limb,sprig,merge} from './kit.js';
const V=THREE.Vector3,C=(h)=>new THREE.Color(h),M4=THREE.Matrix4,Q=THREE.Quaternion,Y=new V(0,1,0);
export function makeMats(TIER,url){
 const TL=new THREE.TextureLoader(),jobs=[];
 const tex=(n,rep,srgb,ext='jpg')=>{let t;jobs.push(new Promise(r=>{t=TL.load(url+'tex/'+n+'.'+ext,()=>r(),undefined,()=>r())}));t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rep,rep);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=TIER?8:4;return t};
 const std=(o)=>new THREE.MeshStandardMaterial(o);
 const uni={sunV:{value:new V(0,1,0)},time:{value:0}};
 const foliage=(o,trans=.55,sway=1)=>{const m=std({side:THREE.DoubleSide,vertexColors:true,roughness:.5,envMapIntensity:.75,...o});
  m.onBeforeCompile=s=>{s.uniforms.sunV=uni.sunV;s.uniforms.uT=uni.time;
   s.vertexShader='uniform float uT;\n'+s.vertexShader.replace('#include <project_vertex>',`
    #ifdef USE_INSTANCING
     vec4 wp0=instanceMatrix*vec4(transformed,1.);float ph=uT*1.3+wp0.x*1.7+wp0.z*1.3;
     vec3 sw=vec3(sin(ph),.25*sin(ph*1.7),cos(ph*.8))*.012*${sway.toFixed(2)}*clamp(wp0.y*.5,0.,2.);
     vec4 mvPosition=viewMatrix*modelMatrix*vec4(wp0.xyz+sw,1.);
    #else
     vec4 mvPosition=modelViewMatrix*vec4(transformed,1.);
    #endif
    gl_Position=projectionMatrix*mvPosition;`);
   s.fragmentShader='uniform vec3 sunV;\n'+s.fragmentShader.replace('#include <normal_fragment_begin>','vec3 normal=normalize(vNormal);vec3 nonPerturbedNormal=normal;')
    .replace('#include <opaque_fragment>',`{float bk=pow(clamp(dot(normalize(-vViewPosition),sunV)*.5+.5,0.,1.),2.);outgoingLight+=diffuseColor.rgb*vec3(1.05,1.1,.45)*(.12+bk*.6)*${trans.toFixed(2)};}\n#include <opaque_fragment>`)};
  m.customProgramCacheKey=()=>'fol'+trans+sway+(o.map?1:0);return m};
 const m={uni,
  grass:std({map:tex('grass',.8,1),normalMap:tex('grass_n',.8),roughness:.95,color:0xe2ee9e,envMapIntensity:.8}),
  peb:std({map:tex('gravel',1.15,1),normalMap:tex('gravel_n',1.15),roughness:.92,envMapIntensity:.7}),
  soil:std({map:tex('gravel',1.6,1),normalMap:tex('gravel_n',1.6),roughness:1,color:0x7a5c42}),
  conc:std({map:tex('conc',.9,1),normalMap:tex('conc_n',.9),vertexColors:true,roughness:.85,envMapIntensity:.8}),
  rock:std({map:tex('rock',.55,1),normalMap:tex('rock_n',.55),normalScale:new THREE.Vector2(1.1,1.1),vertexColors:true,roughness:.82,envMapIntensity:.8}),
  wood:std({map:tex('wood',1,1),vertexColors:true,roughness:.58,envMapIntensity:.8}),
  plaster:std({color:0xe9e4d9,normalMap:tex('conc_n',.6),normalScale:new THREE.Vector2(.22,.22),roughness:.95,envMapIntensity:.95}),
  house:std({color:0xf3efe6,normalMap:tex('conc_n',.5),normalScale:new THREE.Vector2(.12,.12),roughness:.95,envMapIntensity:1.6}),
  base:std({color:0xcfc8b8,roughness:1,envMapIntensity:.7}),
  bark1:std({map:tex('bark',1,1),normalMap:tex('bark_n',1),color:0xffd9bd,roughness:.85}),
  bark2:std({map:tex('leopard',1,1),roughness:.6}),
  leaf:foliage({}),frond:foliage({map:tex('frond',1,1,'png'),alphaTest:.3,alphaToCoverage:true,roughness:.6},.6),low:foliage({},.45,.35),blade:foliage({roughness:.75},.4,.0),
  chip:std({vertexColors:false,roughness:.8,flatShading:true,envMapIntensity:.8}),
  core:std({color:0x456a24,roughness:1,envMapIntensity:.5}),
  dark:std({color:0x24381a,roughness:1,envMapIntensity:.4}),
 };
 m.frond.map.repeat.set(1,1);
 const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),g=x.createRadialGradient(32,32,6,32,32,32);g.addColorStop(0,'rgba(18,14,8,.75)');g.addColorStop(.55,'rgba(18,14,8,.38)');g.addColorStop(1,'rgba(18,14,8,0)');x.fillStyle=g;x.fillRect(0,0,64,64);
 m.blob=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(c),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 m.ready=Promise.all(jobs);return m}

export function buildPlan(P,mt,TIER){
 const S=P.S,X=x=>(x-P.ox)*S,Z=y=>(y-P.oy)*S,mp=p=>p.map(([x,y])=>[X(x),Z(y)]),isA=P.id==='a',R=rng(isA?7:21);
 const g=new THREE.Group(),pick=[],counts={};
 const full=new THREE.Group(),cut=new THREE.Group(),species=[new THREE.Group(),new THREE.Group()];g.add(full,cut,...species);
 const add=(geo,mat,cast=true,rec=true,par=g)=>{const m=new THREE.Mesh(geo,mat);m.castShadow=cast;m.receiveShadow=rec;par.add(m);return m};
 const proxy=(k,geo,x,y,z,extra)=>{const m=new THREE.Mesh(geo);m.position.set(x,y,z);m.updateMatrixWorld(true);m.userData={k,...extra};pick.push(m)};
 const blobs=[];const blob=(x,z,rx,rz,rot=0)=>blobs.push([x,z,rx,rz,rot]);
 const inst=(geo,mat,list,cast=true,rec=true,par=g)=>{const m=new THREE.InstancedMesh(geo,mat,list.length);list.forEach((o,i)=>{m.setMatrixAt(i,o.m);if(o.c)m.setColorAt(i,o.c)});m.castShadow=cast;m.receiveShadow=rec;m.frustumCulled=false;m.userData.full=list.length;par.add(m);return m};
 const mat4=(p,q,s)=>new M4().compose(p,q,typeof s==='number'?new V(s,s,s):s);
 const aim=(d,spin)=>new Q().setFromUnitVectors(Y,d).multiply(new Q().setFromAxisAngle(Y,spin));
 // ---------- ground
 const holes=[];// [x,y,rx,ry] px discs with no loose pebbles
 const pebTint=isA?0xf7dcc6:0xeec6c0;
 const peb=mt.peb.clone();peb.color=C(pebTint).multiplyScalar(1.22);
 if(P.lawn)add(flat(mp(P.lawn),.012),mt.grass,false);
 P.pebble.forEach(p=>add(flat(mp(p),.004),peb,false));
 (P.soil||[]).forEach(p=>add(flat(mp(p),.006),mt.soil,false));
 // ---------- slabs, pavers
 const cg=[],grey=(b)=>{const v=b*(.95+R()*.1);return new THREE.Color(v,v*.985,v*.955)};
 const slabPx=[];
 P.slabs.forEach(([x,y,w,h,a])=>{const t=a*Math.PI/180,c=Math.cos(t),s=Math.sin(t),q=[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]].map(([u,v])=>[x+u*c-v*s,y+u*s+v*c]);slabPx.push(q);
  cg.push(ext(mp(q),-.02,.075,.008,grey(.72)));proxy('slab',new THREE.BoxGeometry(w*S,.1,h*S),X(x),.03,Z(y));blob(X(x),Z(y),w*S*.62,h*S*.85)});
 (P.pavers||[]).forEach(q=>{slabPx.push(q);cg.push(ext(mp(q),-.03,.06,.006,grey(1.08)));});
 (P.rounds||[]).forEach(([x,y,r,t])=>{const o=[];for(let i=0;i<40;i++)o.push([X(x)+Math.cos(i/40*6.2832)*r*S,Z(y)+Math.sin(i/40*6.2832)*r*S]);
  const c=t?C(0xd2954a):C(0xc79f8c);cg.push(ext(o,-.02,.07,.01,c));holes.push([x,y,r,r]);proxy('round',new THREE.CylinderGeometry(r*S,r*S,.1,20),X(x),.03,Z(y));blob(X(x),Z(y),r*S*1.35,r*S*1.35)});
 const strip=l=>merge(l.map(a=>{const n=a.index?a.toNonIndexed():a;for(const k of Object.keys(n.attributes))if(!['position','normal','uv','color'].includes(k))n.deleteAttribute(k);return n}));
 add(strip(cg),mt.conc);
 if(P.washing){add(flat(mp(P.washing),.02),mt.house.clone(),false).material.color.set(0xd8d3c8);}
 // ---------- decking
 if(P.deck1){const w=[],slant=y=>383+(y-328)*(420-383)/(454-328),top=.13;
  const shades=[0xffd9ae,0xf3bd86,0xffe2bd,0xe0a870,0xfacb98],tint=()=>C(shades[R()*5|0]).multiplyScalar(1.12+R()*.32);
  const d=P.deck1,bh=(d.y1-d.y0)/d.n;for(let i=0;i<d.n;i++){const a=d.y0+i*bh+.25,b=a+bh-.5,o=R()*9,q=R()*9;w.push(ext(mp([[d.x0,a],[slant(a),a],[slant(b),b],[d.x0,b]]),top-.028,.028,.003,tint(),(u,p,k)=>u.setXY(k,p.getX(k)*.55+o,p.getZ(k)*1.1+q)))}
  const e=P.deck2,bw=(e.x1-e.x0)/e.n;for(let i=0;i<e.n;i++){const a=e.x0+i*bw+.25,b=a+bw-.5,o=R()*9,q=R()*9;w.push(ext(mp([[a,e.y0+.4],[b,e.y0+.4],[b,e.y1],[a,e.y1]]),top-.028,.028,.003,tint(),(u,p,k)=>u.setXY(k,p.getZ(k)*.55+o,p.getX(k)*1.1+q)))}
  const dk=C(0x8a5a34);w.push(ext(mp([[e.x0,e.y1-1.4],[e.x1,e.y1-1.4],[e.x1,e.y1-.2],[e.x0,e.y1-.2]]),0,top-.03,.002,dk));w.push(ext(mp([[e.x1-1.4,e.y0],[e.x1-.2,e.y0],[e.x1-.2,e.y1-.2],[e.x1-1.4,e.y1-.2]]),0,top-.03,.002,dk));w.push(ext(mp([[e.x1-1,d.y1-1.4],[slant(d.y1)-1,d.y1-1.4],[slant(d.y1)-1,d.y1-.2],[e.x1-1,d.y1-.2]]),0,top-.03,.002,dk));
  add(strip(w),mt.wood);
  add(flat(mp([[d.x0,d.y0],[slant(d.y0),d.y0],[slant(d.y1),d.y1],[d.x0,d.y1]]),top-.06),mt.dark,false);
  const bx=(x0,y0,x1,y1)=>proxy('deck',new THREE.BoxGeometry((x1-x0)*S,.14,(y1-y0)*S),X((x0+x1)/2),.07,Z((y0+y1)/2));bx(258,329,400,453);bx(258,454,334,549);}
 // ---------- stones
 const st=(l,k,flatTop,cols,hf,det)=>{const gs=l.map(([x,y,a,b,r])=>{const m=Math.min(a,b)*S,h=hf(m),c=C(cols[R()*cols.length|0]).multiplyScalar(flatTop?2.15:1.45);
   const q=stone(R,m<.07?Math.min(det,5):det,a*S*1.06,h,b*S*1.06,-r*Math.PI/180,c,flatTop);q.translate(X(x),h*(flatTop?.30:.38),Z(y));holes.push([x,y,a*.85,b*.85]);blob(X(x),Z(y),a*S*1.45,b*S*1.45,-r*Math.PI/180);
   proxy(k,new THREE.SphereGeometry(1,10,8).scale(a*S*1.1,h*1.1,b*S*1.1).rotateY(-r*Math.PI/180),X(x),h*.4,Z(y));return q});add(merge(gs),mt.rock);counts[k]=l.length};
 st(P.gold,isA?'goldA':'goldB',true,[0xffd878,0xffca5c,0xffe092,0xf4c05a,0xffd06a],m=>isA?.06+m*.42:.06+m*.18,TIER?10:7);
 st(P.brown,'brown',false,[0xe0a070,0xcc8a5c,0xd6986a,0xc08058],m=>m*1.12+.03,TIER?16:11);
 // ---------- loose pebble chips
 {const pal=(isA?[0xf5d9c0,0xecc8aa,0xfaeadb,0xe0b698,0xf7e0ca,0xd6b29a]:[0xecc4be,0xe0b0aa,0xf5dcd7,0xd4a29c,0xeecdc4,0xf8e6e0]).map(C);
  const geo=new THREE.IcosahedronGeometry(1,0),list=[],den=TIER?1050:480,e=new THREE.Euler(),q=new Q();
  const bad=(x,y)=>slabPx.some(p=>inside(p,x,y))||holes.some(([a,b,c,d])=>((x-a)/c)**2+((y-b)/d)**2<1)||(P.deck2&&x<335&&y<550)||(P.cover&&inside(P.cover,x,y));
  for(const p of P.pebble){const xs=p.map(a=>a[0]),ys=p.map(a=>a[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys),n=(x1-x0)*(y1-y0)*S*S*den|0;
   for(let i=0;i<n;i++){const x=x0+R()*(x1-x0),y=y0+R()*(y1-y0);if(!inside(p,x,y)||bad(x,y))continue;const s=(.009+R()*R()*.013)*(TIER?1:1.25);e.set(R()*.8,R()*6.3,R()*.8);
    list.push({m:mat4(new V(X(x),.005+s*.35,Z(y)),q.setFromEuler(e),new V(s*(1+R()*.5),s*(.6+R()*.3),s)),c:pal[R()*pal.length|0].clone().multiplyScalar(.9+R()*.35)})}}
  const m=inst(geo,mt.chip,list,false);m.userData.lod=1}
 // ---------- lawn blades
 if(P.lawn){const gs=[];for(let i=0;i<9;i++){const h=.026+R()*.022,w=.0026+R()*.0014,a=R()*6.28,l=.008+R()*.016,b=new THREE.BufferGeometry();
   b.setAttribute('position',new THREE.Float32BufferAttribute([-w,0,0,w,0,0,w*.7,h*.6,l*.4,-w,0,0,w*.7,h*.6,l*.4,-w*.7,h*.6,l*.4,-w*.7,h*.6,l*.4,w*.7,h*.6,l*.4,0,h,l],3));
   const k=.7,t=1.08;b.setAttribute('color',new THREE.Float32BufferAttribute([k,k,k,k,k,k,.95,.95,.9,k,k,k,.95,.95,.9,.95,.95,.9,.95,.95,.9,.95,.95,.9,t,t,t],3));b.setAttribute('normal',new THREE.Float32BufferAttribute(Array(9).fill([0,1,0]).flat(),3));b.rotateY(a);b.translate((R()-.5)*.05,0,(R()-.5)*.05);gs.push(b)}
  const geo=merge(gs),list=[],den=TIER?1300:560,n=(497-286)*(822-124)*S*S*den|0,q=new Q();
  for(let i=0;i<n;i++){const x=286+R()*212,y=124+R()*698;if(!inside(P.lawn,x,y))continue;const v=noise(x*.035,y*.035,3)*.5+.5,s=(.8+R()*.5)*(TIER?1:1.35);
   list.push({m:mat4(new V(X(x),.008,Z(y)),q.setFromAxisAngle(Y,R()*6.28),s),c:new THREE.Color().setHSL(.217+.014*v+R()*.012,.50,.325+.025*(1-v)+R()*.04)})}
  const m=inst(geo,mt.blade,list,false);m.userData.lod=1}
 // ---------- bushes
 const leafy=(sp,mat,list)=>inst(sp,mat,list);
 {const sp=sprig(R,{n:7,L:.052,w1:.011,w2:.013,open:1.05,stem:.03,curl:.25,cheap:!TIER}),list=[],core=[];
  P.shrubs.forEach(([x,y,r],i)=>{const rr=r*S,cy=rr*.92,cx=X(x),cz=Z(y),n=(TIER?620:380)*(rr/.26)**2|0;const hue=.232+R()*.025;
   core.push(new THREE.IcosahedronGeometry(rr*.74,3).scale(1,1.02,1).translate(cx,cy,cz));
   for(let k=0;k<n;k++){const u=1-2*(k+.5)/n,a=k*2.39996+R()*.3,s=Math.sqrt(1-u*u),d=new V(Math.cos(a)*s,u,Math.sin(a)*s);if(u<-.86)continue;
    const b=noise(d.x*3+i*7,d.y*3,d.z*3),dep=.80+.13*b+R()*.08;const pos=new V(cx+d.x*rr*dep,Math.max(.02,cy+d.y*rr*dep*1.02),cz+d.z*rr*dep);const dd=d.clone().add(new V((R()-.5)*.8,.25+(R()-.5)*.6,(R()-.5)*.8)).normalize();
    list.push({m:mat4(pos,aim(dd,R()*6.3),.85+R()*.4),c:new THREE.Color().setHSL(hue+R()*.02,.62,(.24+.07*(dep-.8)*6+R()*.05)*(.72+.28*(u*.5+.5)))})}
   proxy('shrub',new THREE.SphereGeometry(rr,12,10),cx,cy,cz);blob(cx,cz,rr*1.25,rr*1.25);holes.push([x,y,r*.6,r*.6])});
  leafy(sp,mt.leaf,list);add(strip(core),mt.core,true);counts.shrub=P.shrubs.length}
 if(P.cover){const sp=sprig(R,{n:7,L:.05,w1:.009,w2:.009,open:1.0,stem:.035,curl:.3,cheap:!TIER}),list=[],p=P.cover,cx=382,n=TIER?5200:3000;
  const edge=(x,y)=>{let m=1e9;for(let i=0,j=p.length-1;i<p.length;j=i++){const[a,b]=p[i],[c,d]=p[j],t=Math.max(0,Math.min(1,((x-a)*(c-a)+(y-b)*(d-b))/((c-a)**2+(d-b)**2)));m=Math.min(m,Math.hypot(x-a-t*(c-a),y-b-t*(d-b)))}return m};
  for(let i=0;i<n;i++){const x=358+R()*56,y=606+R()*214;if(!inside(p,x,y))continue;const e=Math.min(1,edge(x,y)/13),h=.05+.17*Math.sqrt(e)+.055*noise(x*.14,y*.14,1);
   const d=new V((x-cx)/22*(1-e)*1.2+(R()-.5)*.9,1,(R()-.5)*.9).normalize();list.push({m:mat4(new V(X(x),h*(.72+R()*.3),Z(y)),aim(d,R()*6.3),.9+R()*.5),c:new THREE.Color().setHSL(.212+R()*.03+.015*noise(x*.06,y*.06,8),.78,.27+.08*e+R()*.09)})}
  // lower tiers: shaded inner leaves, then a skirt that leans out over the pebbles all the way round
  for(let i=0;i<n*.55;i++){const x=358+R()*56,y=606+R()*214;if(!inside(p,x,y))continue;const e=Math.min(1,edge(x,y)/13);list.push({m:mat4(new V(X(x),.01+R()*(.03+.09*e),Z(y)),aim(new V((R()-.5)*1.6,.8,(R()-.5)*1.6).normalize(),R()*6.3),1+R()*.5),c:new THREE.Color().setHSL(.225+R()*.03,.70,.16+R()*.07)})}
  for(let i=0,j=p.length-1;i<p.length;j=i++){const[a,b]=p[j],[c,d]=p[i],l=Math.hypot(c-a,d-b),k=Math.ceil(l*(TIER?9:6));let nx=(d-b)/l,ny=-(c-a)/l;if(inside(p,(a+c)/2+nx*2,(b+d)/2+ny*2)){nx=-nx;ny=-ny}
   for(let q=0;q<k;q++){const t=R(),v=R(),o=-4.5*v+(R()-.5)*1.6,x=a+(c-a)*t+nx*o,y=b+(d-b)*t+ny*o;list.push({m:mat4(new V(X(x),.004+.085*v+R()*.02,Z(y)),aim(new V(nx*(1.1-v*.6)+(R()-.5)*.8,.45+v*.6,ny*(1.1-v*.6)+(R()-.5)*.8).normalize(),R()*6.3),.8+R()*.5),c:new THREE.Color().setHSL(.215+R()*.03,.74,.21+.08*v+R()*.07)})}}
  for(let y=622;y<815;y+=16)blob(X(382),Z(y),.36,.24);
  leafy(sp,mt.low,list);proxy('cover',new THREE.BoxGeometry(44*S,.26,208*S),X(383),.13,Z(714));counts.cover=1}
 if(P.jasmine){const sp=sprig(R,{n:8,L:.066,w1:.012,w2:.0098,open:1.0,stem:.06,curl:.3,fold:.3,cheap:!TIER}),list=[],fl=[];
  const pet=sprig(R,{n:1,L:.021,w1:.006,w2:.009,open:1.25,stem:0,curl:.1,fold:.1}),f=[];for(let i=0;i<5;i++)f.push(pet.clone().rotateX(-1.2).rotateY(i*1.2566));const fg=merge(f);{const n=fg.attributes.normal;for(let i=0;i<n.count;i++)n.setXYZ(i,0,1,0)}
  P.jasmine.forEach(([x,y])=>{const cx=X(x),cz=Z(y);for(let i=0;i<(TIER?130:85);i++){const a=R()*6.28,t=Math.sqrt(R()),h=.10+.36*(1-t*t*.65)*(.45+.55*R()),rr=.112*t,d=new V(Math.cos(a)*t,.75,Math.sin(a)*t).normalize();
    list.push({m:mat4(new V(cx+Math.cos(a)*rr,h,cz+Math.sin(a)*rr),aim(d,R()*6.3),.8+R()*.4),c:new THREE.Color().setHSL(.30+R()*.03,.55,.13+.10*h/.46+R()*.03)});
    if(i%9===0){const o=new V(cx+Math.cos(a)*(rr+.02),.34+.17*(1-t*t)+R()*.03,cz+Math.sin(a)*(rr+.02));fl.push({m:mat4(o,aim(new V(Math.cos(a)*t*.6,1,Math.sin(a)*t*.6).normalize(),R()*6),1.05),c:C(0xffffff)})}}
   proxy('jasmine',new THREE.CylinderGeometry(.18,.16,.5,10),cx,.25,cz);blob(cx,cz,.24,.24)});
  leafy(sp,mt.leaf,list);inst(fg,mt.low,fl,false);counts.jasmine=P.jasmine.length}
 // ---------- trees
 const built=[false,false];
 const buildTrees=sp=>{if(built[sp])return;built[sp]=true;const T=rng(sp?91:33),wood=[],L=[],par=species[sp];
  P.trees.forEach(([x,y,r],ti)=>{const cx=X(x),cz=Z(y),rr=r*S*.80,H=(sp?4.3:4.4)*(.95+T()*.12),tr=.048+T()*.008,at=(a,b,c)=>new V(cx+a,b,cz+c),w=()=>(T()-.5);
   if(!sp){// Tristaniopsis obovata: forking trunk, bushy crown of separate leaf masses (habit checked on NParks Flora & Fauna Web)
    const h=H*[.90,1.0,.84,.95,.80][ti%5],la=T()*6.28,lk=.06+T()*.14,ax=t=>[Math.cos(la)*lk*t*t+Math.sin(t*5+ti)*.025,Math.sin(la)*lk*t*t+Math.cos(t*4+ti)*.025],on=t=>{const q=ax(t),o=ax(0);return at(q[0]-o[0],t*h,q[1]-o[1])};
    const fk=.34+T()*.12,F=on(fk);const base=on(0);base.y=-.03;wood.push(limb([base,on(fk*.33),on(fk*.66),F],[tr*1.5,tr*1.08,tr*.98,tr*.92],14,.55));
    const nl=2+(ti+1)%2,la0=T()*6.28,leads=[];for(let i=0;i<nl;i++){const a=la0+i/nl*6.283+w()*.6,sp0=rr*(.20+T()*.16),top=i?.74+T()*.14:.93,p1=on((fk+top)*.5).add(new V(Math.cos(a)*sp0,0,Math.sin(a)*sp0)),p2=on(top).add(new V(Math.cos(a)*sp0*.9+w()*.08,0,Math.sin(a)*sp0*.9+w()*.08));
     wood.push(limb([F.clone().add(new V(0,-.06,0)),p1,p2],[tr*(i?.66:.80),tr*.44,tr*.13],8,.55));leads.push({c:new THREE.CatmullRomCurve3([F,p1,p2]),top})}
    const nc=19+(T()*5|0),lo=fk+.07;for(let i=0;i<nc;i++){const t=i/(nc-1),last=i===nc-1,env=Math.pow(Math.sin(Math.PI*(.20+.66*t)),.8),a=i*2.4+w()*1.1,rad=last?.04:rr*env*(.30+T()*.50),cr=rr*(.24+T()*.26)*(last?.95:.72+.34*env),yy=h*(lo+(.955-lo)*t)+w()*.34,cen=on(yy/h).add(new V(Math.cos(a)*rad,0,Math.sin(a)*rad));
     const ld=leads.reduce((m,l)=>{const q=l.c.getPoint(Math.max(.04,Math.min(.95,(yy/h-.10-fk)/(l.top-fk))));return !m||q.distanceTo(cen)<m.distanceTo(cen)?q:m},null),mid=ld.clone().lerp(cen,.55);mid.y-=.04;wood.push(limb([ld,mid,cen],[tr*.36,tr*.24,tr*.10],6,.5));
     for(let k=0;k<4;k++){const b=T()*6.28,e=cen.clone().add(new V(Math.cos(b)*cr*.8,cr*(.1+T()*.55),Math.sin(b)*cr*.8));wood.push(limb([cen.clone().lerp(mid,.25),cen.clone().lerp(e,.5),e],[tr*.12,tr*.08,tr*.03],4,.5))}
     const n=(TIER?230:155)*(cr/(rr*.5))**2|0,ph=T()*20;for(let k=0;k<n;k++){const u=1-1.72*Math.pow(T(),.85),b=T()*6.283,q=Math.sqrt(1-u*u),d=new V(Math.cos(b)*q,u,Math.sin(b)*q),z=cr*(.40+.62*Math.sqrt(T())+(T()<.14?.45*T():0)+.42*noise(d.x*2.2+ph,d.y*2.2,d.z*2.2)),p=cen.clone().add(new V(d.x*z,d.y*z*.92,d.z*z)),dx=p.x-cx,dz=p.z-cz,rd=Math.hypot(dx,dz),lim=rr*1.18;if(rd>lim){const f=lim*(.88+T()*.12)/rd;p.x=cx+dx*f;p.z=cz+dz*f}
      const dd=new V(d.x*.9+w()*.8,.35+d.y*.5+w()*.7,d.z*.9+w()*.8).normalize(),young=u>.2&&T()<.05;
      L.push({m:mat4(p,aim(dd,T()*6.3),.82+T()*.4),c:new THREE.Color().setHSL(young?.13+T()*.05:.250+T()*.035,young?.46:.50,(young?.28:.115+.105*(u*.5+.5)+.03*(z/cr)*t+T()*.045))})}}
   }else{// Caesalpinia ferrea: clear mottled trunk, spreading flat-topped feathery crown
    const f0=at(w()*.05,H*.40,w()*.05);wood.push(limb([at(0,-.03,0),at(w()*.03,H*.2,w()*.03),f0],[tr*1.5,tr*1.05,tr*.95],14,.8));
    const nl=5;for(let i=0;i<nl;i++){const a=i/nl*6.283+T()*.5,m=at(Math.cos(a)*rr*(.22+T()*.12),H*(.56+T()*.08),Math.sin(a)*rr*(.22+T()*.12)),e=at(Math.cos(a)*rr*.62,H*(.80+T()*.06),Math.sin(a)*rr*.62);wood.push(limb([f0.clone().add(new V(0,-.05,0)),m,e],[tr*.72,tr*.46,tr*.2],9,.8));
     for(let j=0;j<5;j++){const b=a+(j-2)*.42+w()*.2,rad=rr*(j%2?.96:.55)*(.85+T()*.15),s=m.clone().lerp(e,.35+T()*.6),t=at(Math.cos(b)*rad,H*(.925+T()*.05)-rad*rad*.42,Math.sin(b)*rad);wood.push(limb([s,s.clone().lerp(t,.5).add(new V(0,.03,0)),t],[tr*.22,tr*.13,tr*.05],5,.8));
      const n=TIER?44:26;for(let k=0;k<n;k++){const p=s.clone().lerp(t,.62+.45*T()).add(new V(w()*.36,w()*.13,w()*.36)),dx=p.x-cx,dz=p.z-cz,rd=Math.hypot(dx,dz);if(rd>rr*.93){p.x=cx+dx*rr*.9/rd;p.z=cz+dz*rr*.9/rd}
       const c=T()*6.28,d=new V(Math.cos(c)+dx/rr*.8,.28+w()*.6,Math.sin(c)+dz/rr*.8).normalize();L.push({m:mat4(p,aim(d,T()*6.3),.8+T()*.45),c:new THREE.Color().setHSL(.17,.25,.70+.25*T()+.2*Math.max(0,(p.y/H-.8)*3))})}}}
   }
   proxy('tree',new THREE.CylinderGeometry(rr*.95,rr*.8,H*.62,12),cx,H*.69,cz);proxy('tree',new THREE.CylinderGeometry(.11,.11,H*.4,8),cx,H*.2,cz);blob(cx,cz,.24,.24)});
  add(merge(wood),sp?mt.bark2:mt.bark1,true,true,par);
  let geo;if(!sp)geo=sprig(rng(5),{n:7,L:.088,w1:.0145,w2:.0205,open:1.0,stem:.06,curl:.22,fold:.28,cheap:!TIER});
  else{const a=new THREE.PlaneGeometry(.19,.34,1,3).translate(0,.17,0),p=a.attributes.position;for(let i=0;i<p.count;i++){const y=p.getY(i);p.setZ(i,-y*y*1.1)}const n=a.attributes.normal;for(let i=0;i<n.count;i++)n.setXYZ(i,0,.75,.66);const b=a.clone().rotateX(-.9).rotateY(2.1),c=a.clone().rotateX(-1).rotateY(4.2);a.rotateX(-.35);geo=merge([a,b,c]);geo.setAttribute('color',new THREE.Float32BufferAttribute(Array(geo.attributes.position.count*3).fill(1),3))}
  inst(geo,sp?mt.frond:mt.leaf,L,true,true,par);
 };
 buildTrees(0);counts.tree=P.trees.length;counts.slab=P.slabs.length;if(P.rounds)counts.round=P.rounds.length;if(P.pavers)counts.paver=P.pavers.length;
 // ---------- plain context: house and boundary, full height for walking, low for looking in
 const hs=mp(P.house);add(ext(hs,0,3.1,.01),mt.house,true,true,full);add(ext(hs,0,.16,.01),mt.house,true,true,cut);
 {const c=document.createElement('canvas');c.width=1024;c.height=256;const x=c.getContext('2d');x.fillStyle='#8d877a';x.textAlign='center';x.textBaseline='middle';x.font='600 120px system-ui,sans-serif';
  const dec=(t,cx,cy,w,y,rot,par)=>{x.clearRect(0,0,1024,256);x.fillText(t,512,128,1000);const k=document.createElement('canvas');k.width=1024;k.height=256;k.getContext('2d').drawImage(c,0,0);const tx=new THREE.CanvasTexture(k);tx.colorSpace=THREE.SRGBColorSpace;tx.anisotropy=8;const m=new THREE.Mesh(new THREE.PlaneGeometry(w,w/4).rotateX(-Math.PI/2).rotateY(rot),new THREE.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false,opacity:.8}));m.position.set(X(cx),y,Z(cy));par.add(m)};
  if(isA)dec('House  房屋',775,500,3.4,.165,0,cut);else{dec('House  房屋',209,600,3.2,.165,Math.PI/2,cut);dec('Washing Area',310,292,1.35,.03,0,g)}}
 const walls=P.walls.map(w=>{const q=mp(w.p),n=new V(w.n[0],0,w.n[1]).normalize(),hi=add(ext(q,0,1.6,.012),mt.plaster),lo=add(ext(q,0,.16,.012),mt.plaster);const c=q.reduce((a,b)=>[a[0]+b[0]/4,a[1]+b[1]/4],[0,0]);return{hi,lo,n,c:new V(c[0],0,c[1])}});
 // ---------- contact shade
 {const q=new Q(),fx=new Q().setFromAxisAngle(new V(1,0,0),-Math.PI/2);inst(new THREE.PlaneGeometry(2,2),mt.blob,blobs.map(([x,z,a,b,r])=>({m:mat4(new V(x,.02,z),q.setFromAxisAngle(Y,r).clone().multiply(fx),new V(a,b,1))})),false,false).renderOrder=1}
 const pt=(x,z)=>[x/S+P.ox,z/S+P.oy];
 const groundAt=(x,z)=>{const[a,b]=pt(x,z);if(P.lawn&&inside(P.lawn,a,b))return'lawn';if((P.soil||[]).some(p=>inside(p,a,b)))return'soil';if(P.washing&&inside(P.washing,a,b))return'washing';if(inside(P.house,a,b))return'house';if(P.id==='b'&&b>898&&inside(P.pebble[0],a,b))return'carporch';if(P.pebble.some(p=>inside(p,a,b)))return'pebble';return null};
 const canWalk=(x,z)=>{const[a,b]=pt(x,z);return P.walk.some(p=>inside(p,a,b))&&!P.trees.some(t=>Math.hypot(a-t[0],b-t[1])*S<.2)&&!P.brown.some(t=>Math.hypot(a-t[0],b-t[1])*S<Math.max(t[2],t[3])*S+.12)&&!P.shrubs.some(t=>Math.hypot(a-t[0],b-t[1])*S<t[2]*S+.1)};
 // outline points that the opening 3D view must keep on screen: garden, washing area, house slab and crowns
 const fit=[];for(const[a,b]of[...P.walls.flatMap(w=>w.p),...P.house,...P.pebble.flat(),...(P.lawn||[]),...(P.washing||[])])fit.push(new V(X(a),0,Z(b)));
 for(const w of P.walls)for(const[a,b]of w.p)fit.push(new V(X(a),1.6,Z(b)));
 for(const[a,b,r]of P.trees)for(let i=0;i<8;i++)for(const y of[1.4,4.85])fit.push(new V(X(a)+Math.cos(i*.785)*r*S*1.1,y,Z(b)+Math.sin(i*.785)*r*S*1.1));
 return{fit,P,g,full,cut,walls,species,buildTrees,pick,counts,X,Z,groundAt,canWalk}}
