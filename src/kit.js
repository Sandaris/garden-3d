import * as THREE from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export {mergeGeometries as merge};
export function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const V=THREE.Vector3;
export function inside(p,x,y){let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){const[a,b]=p[i],[d,e]=p[j];if((b>y)!==(e>y)&&x<(d-a)*(y-b)/(e-b)+a)c=!c}return c}
function h3(x,y,z){let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(z,1274126177)|0;n=Math.imul(n^n>>>13,1274126177);return((n^n>>>16)>>>0)/4294967295}
export function noise(x,y,z){const i=Math.floor(x),j=Math.floor(y),k=Math.floor(z);x-=i;y-=j;z-=k;const s=t=>t*t*(3-2*t),u=s(x),v=s(y),w=s(z),l=(a,b,t)=>a+(b-a)*t;
 return l(l(l(h3(i,j,k),h3(i+1,j,k),u),l(h3(i,j+1,k),h3(i+1,j+1,k),u),v),l(l(h3(i,j,k+1),h3(i+1,j,k+1),u),l(h3(i,j+1,k+1),h3(i+1,j+1,k+1),u),v),w)*2-1}
// Natural stone: a sphere cut by random planes with softened edges, then roughened.
export function stone(r,detail,hx,hy,hz,rot,color,flat){
 const g=new THREE.IcosahedronGeometry(1,detail),p=g.attributes.position,n=p.count,pl=[],sd=r()*99;
 const N=flat?9:13;for(let i=0;i<N;i++){const a=i/N*6.283*(flat?1:2.6)+r()*.5,e=flat?(r()-.35)*.5:(r()*2-1)*.95;pl.push([new V(Math.cos(a)*Math.cos(e),Math.sin(e),Math.sin(a)*Math.cos(e)),.80+r()*.2])}
 pl.push([new V((r()-.5)*.16,1,(r()-.5)*.16).normalize(),flat?.62:.84]);
 const d=new V(),map=new Map(),pos=[];const K=flat?26:20;
 for(let i=0;i<n;i++){d.fromBufferAttribute(p,i).normalize();let s=Math.exp(-K*1.06);for(const[q,h]of pl){const c=d.dot(q);if(c>.05)s+=Math.exp(-K*Math.min(h/c,3))}
  let R=-Math.log(s)/K;R*=1+.045*noise(d.x*2.6+sd,d.y*2.6,d.z*2.6)+.022*noise(d.x*7+sd,d.y*7,d.z*7)+.010*noise(d.x*17,d.y*17+sd,d.z*17);
  pos.push(d.x*R*hx,Math.max(d.y*R*hy,-hy*.55),d.z*R*hz)}
 p.array.set(pos);
 // smooth normals across shared corners
 const key=i=>`${pos[i*3].toFixed(4)},${pos[i*3+1].toFixed(4)},${pos[i*3+2].toFixed(4)}`,a=new V(),b=new V(),c=new V(),uv=g.attributes.uv,col=new Float32Array(n*3),nr=g.attributes.normal,fn=[];
 for(let i=0;i<n;i+=3){a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1);c.fromBufferAttribute(p,i+2);const f=b.clone().sub(a).cross(c.clone().sub(a));fn.push(f);for(let k=0;k<3;k++){const s=key(i+k);const m=map.get(s);m?m.add(f):map.set(s,f.clone())}}
 const T=1/.55,ou=r()*5,ov=r()*5;
 for(let i=0;i<n;i++){const f=fn[i/3|0],m=map.get(key(i)),l=m.length()||1;nr.setXYZ(i,m.x/l,m.y/l,m.z/l);const x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2],ax=Math.abs(f.x),ay=Math.abs(f.y),az=Math.abs(f.z);
  ay>=ax&&ay>=az?uv.setXY(i,x*T+ou,z*T+ov):ax>az?uv.setXY(i,z*T+ou,y*T+ov):uv.setXY(i,x*T+ou,y*T+ov);
  const t=.86+.26*(noise(x*9+sd,y*9,z*9)*.5+.5)-.32*Math.max(0,1-(y/hy+.55)/.55),w=noise(x*5,y*5+sd,z*5)*.5+.5;
  col[i*3]=color.r*t*(1+.12*w);col[i*3+1]=color.g*t;col[i*3+2]=color.b*t*(1-.15*w)}
 g.setAttribute('color',new THREE.BufferAttribute(col,3));g.rotateY(rot);return g}
// Extruded slab from an outline in metres, with small bevels. Top ends at y0+h.
export function ext(poly,y0,h,b=.006,color,swap){
 const s=new THREE.Shape(poly.map(([x,z])=>new THREE.Vector2(x,-z)));
 const g=new THREE.ExtrudeGeometry(s,{depth:Math.max(h-2*b,.001),bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:2,curveSegments:24});
 g.rotateX(-Math.PI/2);g.translate(0,y0+b,0);
 if(swap){const u=g.attributes.uv,q=g.attributes.position;for(let i=0;i<u.count;i++)swap(u,q,i)}
 if(color){const n=g.attributes.position.count,c=new Float32Array(n*3);for(let i=0;i<n;i++){c[i*3]=color.r;c[i*3+1]=color.g;c[i*3+2]=color.b}g.setAttribute('color',new THREE.BufferAttribute(c,3))}
 return g}
export function flat(poly,y){const g=new THREE.ShapeGeometry(new THREE.Shape(poly.map(([x,z])=>new THREE.Vector2(x,-z))));g.rotateX(-Math.PI/2);g.translate(0,y,0);return g}
export function limb(pts,rad,seg=9,vs=.5){
 const c=new THREE.CatmullRomCurve3(pts),N=Math.max(3,pts.length*3),fr=c.computeFrenetFrames(N),P=[],Nn=[],U=[],I=[],len=c.getLength(),v=new V();
 for(let i=0;i<=N;i++){const t=i/N,o=c.getPoint(t),f=t*(rad.length-1),k=Math.min(f|0,rad.length-2),R=rad[k]+(rad[k+1]-rad[k])*(f-k);
  for(let j=0;j<=seg;j++){const a=j/seg*6.2832;v.copy(fr.normals[i]).multiplyScalar(Math.cos(a)).addScaledVector(fr.binormals[i],Math.sin(a));P.push(o.x+v.x*R,o.y+v.y*R,o.z+v.z*R);Nn.push(v.x,v.y,v.z);U.push(j/seg,t*len/vs)}}
 for(let i=0;i<N;i++)for(let j=0;j<seg;j++){const a=i*(seg+1)+j,b=a+seg+1;I.push(a,a+1,b,b,a+1,b+1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(Nn,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));g.setIndex(I);return g}
// One leaf blade along +Y, folded at the midrib. w: half-widths at 38% and 72% of length.
function leaf(L,w1,w2,fold,curl,tone,cheap){const P=[],C=[],q=(x,y,z,c)=>{P.push(x,y,z);C.push(c*tone,c*tone,c*tone)};
 const y1=L*.38,y2=L*.74,z1=curl*.35,z2=curl*.8,o=[0,0,0,.72],a=[-w1,y1,z1+fold*w1,1],m=[0,y1,z1,.84],b=[w1,y1,z1+fold*w1,1],c=[-w2,y2,z2+fold*w2,1.06],n=[0,y2,z2,.9],d=[w2,y2,z2+fold*w2,1.06],t=[0,L,curl*1.2,1.04];
 const F=cheap?[o,b,a,a,b,d,a,d,c,c,d,t]:[o,m,a,o,b,m,a,m,c,m,n,c,m,b,n,b,d,n,c,n,t,n,d,t];for(const v of F)q(...v);return{P,C}}
export function sprig(r,o){const gs=[];for(let i=0;i<o.n;i++){const f=leaf(o.L*(.8+r()*.4),o.w1,o.w2,o.fold??.35,-(o.curl??.2)*o.L*(.5+r()),.88+r()*.24,o.cheap),g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(f.P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(f.C,3));
  const e=i===0&&o.n>4?.15:o.open*(.65+r()*.6);g.rotateX(-e);g.rotateY(i*2.4+r()*.5);g.translate(0,o.stem*(i/o.n),0);gs.push(g)}
 const g=mergeGeometries(gs);g.computeVertexNormals();
 // bend normals towards the growth direction, gives soft crown shading
 const n=g.attributes.normal;const v=new V();for(let i=0;i<n.count;i++){v.fromBufferAttribute(n,i);if(v.y<0)v.negate();v.y+=.5;v.normalize();n.setXYZ(i,v.x,v.y,v.z)}
 return g}
