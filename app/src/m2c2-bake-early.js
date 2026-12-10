/* Consolidated early Stage-1 bake builders (shared Y.M2c2BakeKit + gates, entries, perimeter N/W/S, vegetation, roof tiles). */
(function (Y){'use strict';const {Geo:G,M,Footprints:F,BuilderKit:BK}=Y;const K=Y.M2c2BakeKit=(function (){function restoreDesc(o,k,d){if(d)Object.defineProperty(
o,k,d);else delete o[k];}
function withProp(obj,name,makeFn,body){const d=Object.getOwnPropertyDescriptor(obj,name);const prev=obj[name];obj[name]=makeFn(prev);try{return body(prev);}finally{
restoreDesc(obj,name,d);}}
function withProps(entries,body){const saved=entries.map(([o,k])=>[o,k,Object.getOwnPropertyDescriptor(o,k)]);for(const [o,k,fn]of entries)o[k]=typeof fn===
'function'?fn(o[k]):fn;try{return body();}finally{for(let i=saved.length-1;i>=0;i--)restoreDesc(...saved[i]);}}
function wrapRender(target,prop,match,handler){const prior=target[prop];target[prop]=function (b,f,add){return match(f)?handler.call(this,b,f,add,prior):prior.call(
this,b,f,add);};return prior;}
function addBox(b,key,x,y,z,w,h,d,col,mat,bias=0){const geo=b.geo(key+'-box',G.box);b.mesh(key,geo,x,y,z,w,h,d,col,mat,bias);}
function mergeBuilder(draw){const g=new G.Geometry();const q=new Y.Builder({add(key,mesh,m){const axes=[0,4,8].map(k=>m[k]*m[k]+m[k+1]*m[k+1]+m[k+2]*m[k+2]);for(
let i=0;i<mesh.v.length;i+=8){const v=mesh.v,n=v.slice(i+3,i+6);const normal=[0,1,2].map(k=>m[k]*n[0]/axes[0]+m[k+4]*n[1]/axes[1]+m[k+8]*n[2]/axes[2]);g.vertex(
M.apply(m,[v[i],v[i+1],v[i+2],1]).slice(0,3),M.norm(normal),v.slice(i+6,i+8));}}});draw(q);return g;}
function worldMesh(g,m){const out=new G.Geometry(),inv=M.inverse(m);for(let i=0;i<g.v.length;i+=8){const p=M.apply(m,[...g.v.slice(i,i+3),1]),n=g.v.slice(i+3,i+
6);const normal=M.norm([0,1,2].map(j=>inv[j*4]*n[0]+inv[j*4+1]*n[1]+inv[j*4+2]*n[2]));out.v.push(...p.slice(0,3),...normal,...g.v.slice(i+6,i+8));}
if(g.detailWidth!==undefined)out.detailWidth=g.detailWidth;return out;}
function polyClipFn(poly,dist,eps=0){const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];const da=dist(a),db=dist(b),ia=da>=-
eps,ib=db>=-eps;if(ia)out.push(a);if(ia!==ib){const t=da/(da-db);out.push(a.map((v,k)=>v+(b[k]-v)*t));}}
return out;}
function trisOf(g){return Array.from({length:g.v.length/24},(_,i)=>[0,8,16].map(k=>g.v.slice(i*24+k,i*24+k+8)));}
function clipHalfF32(poly,dist,nudge){const result=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=dist(a),db=dist(b);if(da>=0)result.push(
a);if((da>=0)!==(db>=0)){const t=da/(da-db),p=a.map((v,k)=>v+(b[k]-v)*t);if(nudge){p[0]=Math.fround(p[0]);p[2]=Math.fround(p[2]);if(dist(p)<0){const bits=new Uint32Array(
new Float32Array([p[0]]).buffer);bits[0]+=nudge;p[0]=new Float32Array(bits.buffer)[0];}}
result.push(p);}}
return result;}
function southRoof(b,prefix,C,x,z,w,d,y,rise,key,mainW){const main=new G.Geometry(),ribs=new G.Geometry(),end=new G.Geometry(),cap=new G.Geometry(),N=32;const profile=
v=>y+rise*Math.pow(Math.max(0,1-Math.abs(v)/(d/2)),1.43);for(let j=0;j<N;j++){const a=-d/2+d*j/N,c=-d/2+d*(j+1)/N,pa=profile(a),pc=profile(c);main.quad([x-w/2,
pa,z+a],[x-w/2,pc,z+c],[x+w/2,pc,z+c],[x+w/2,pa,z+a]);for(let u=-w/2+.10;u<w/2;u+=.24){ribs.quad([x+u-.023,pa+.027,z+a],[x+u-.023,pc+.027,z+c],[x+u+.023,pc+.027,
z+c],[x+u+.023,pa+.027,z+a]);}
if(mainW!==null){for(const side of [-1,1]){const wallX=x+side*(key==='main'?mainW/2:w/2);const q=[[wallX,y,z+a],[wallX,y,z+c],[wallX,pc,z+c],[wallX,pa,z+a]];if(
side>0)q.reverse();end.quad(...q);cap.quad([x+side*w/2-.075,pa+.08,z+a],[x+side*w/2-.075,pc+.08,z+c],[x+side*w/2+.075,pc+.08,z+c],[x+side*w/2+.075,pa+.08,z+a]);
}}}
const m=(name,g,col,mat)=>b.mesh(prefix+key+'-'+name,g,0,0,0,1,1,1,col,mat);m('two-slopes',main,C.roof,2);ribs.detailWidth=.046;m('tile-rows',ribs,C.tile,2);if(
mainW!==null){m('hard-gable',end,C.brick,30);m('gable-coping',cap,C.tile,2);}
b.box(x,y+rise+.055,z,w,.16,.23,C.tile,2);for(const s of [-1,1]){b.box(x,y-.12,z+s*d/2,w,.24,.19,C.red,6);for(let u=-w/2+.12;u<w/2;u+=.29)b.box(x+u,y-.11,z+s*(d/
2-.17),.085,.12,.49,C.green,6);}}
function southWindow(b,C,x,y,z,w=1.9,h=1.98){b.box(x,y,z,w+.14,h+.16,.10,C.red,6);b.box(x,y,z+.065,w,h,.040,C.glass,5);for(const q of [-1/6,1/6])b.box(x+q*w,y+h*
.12,z+.099,.052,h*.73,.04,C.red,6);b.box(x,y-h*.245,z+.100,w,.055,.05,C.red,6);b.box(x,y-h*.375,z+.103,.052,h*.25,.04,C.red,6);b.box(x,y+h*.55,z-.010,w+.32,.20,
.18,C.stone,10);b.box(x,y-h*.54,z+.11,w+.24,.15,.28,C.stone,10);}
function southArchedDoor(b,prefix,C){const door=new G.Geometry(),rim=new G.Geometry(),half=.87,spring=2.2,base=.36;const pts=[[-half,base,0],[half,base,0],[half,
spring,0]];for(let j=1;j<=24;j++){const a=j/24*Math.PI;pts.push([half*Math.cos(a),spring+half*Math.sin(a),0]);}
pts.push([-half,base,0]);for(let j=0;j+1<pts.length;j++)door.tri([0,1.6,.045],pts[j],pts[j+1]);for(let j=0;j<24;j++){const a=j/24*Math.PI,c=(j+1)/24*Math.PI;rim.quad(
[Math.cos(a)*half,spring+Math.sin(a)*half,.07],[Math.cos(a)*(half+.16),spring+Math.sin(a)*(half+.16),.07],[Math.cos(c)*(half+.16),spring+Math.sin(c)*(half+.16),
.07],[Math.cos(c)*half,spring+Math.sin(c)*half,.07]);}
b.mesh(prefix+'gable-arched-door',door,0,0,0,1,1,1,C.red,6);b.mesh(prefix+'gable-arch-stone',rim,0,0,0,1,1,1,C.stone,10);for(const x of [-.91,.91])b.box(x,1.3,
.065,.16,2.3,.14,C.stone,10);for(const s of [-1,1])b.box(s*.43,1.67,.11,.69,.91,.035,C.glass,5);b.box(0,1.38,.14,.085,2.0,.06,C.red,6);b.box(0,2.23,.14,1.7,.075,
.06,C.red,6);}
return {BK,restoreDesc,withProp,withProps,wrapRender,addBox,mergeBuilder,worldMesh,polyClipFn,trisOf,clipHalfF32,southRoof,southWindow,southArchedDoor};})();
const P=Y.Builder.prototype,A=Y.Architecture30;
// --- westgate-details ---
(function westgateDetails(){function paramGrid(n,m,pt,norm){const g=new G.Geometry();for(let i=0;i<n;i++)for(let j=0;j<m;j++){const u=i*2*Math.PI/n,w=(i+1)*2*
Math.PI/n,v=j*Math.PI/m,t=(j+1)*Math.PI/m;const A=pt(u,v),B=pt(w,v),C=pt(w,t),D=pt(u,t);const na=norm(u,v),nb=norm(w,v),nc=norm(w,t),nd=norm(u,t);if(j)g.tri(A,C,
B,undefined,[na,nc,nb]);if(j<m-1)g.tri(A,D,C,undefined,[na,nd,nc]);}
return g;}
const paramNorm=pt=>(u,v)=>{if(v<1e-6)return [0,0,1];if(v>Math.PI-1e-6)return [0,0,-1];const e=.00001;return M.norm(M.cross(M.sub(pt(u,v+e),pt(u,v-e)),M.sub(pt(
u+e,v),pt(u-e,v))));};function carvedFace(){const g=new G.Geometry();const parts=[[0,2.56,-.015,.53,.31,.29],[0,2.69,.18,.48,.13,.23],[0,2.38,.36,.35,.115,.23],
[0,2.445,.53,.145,.078,.08],[0,2.55,.315,.15,.185,.205,.075],[-.15,2.355,.49,.18,.065,.105],[.15,2.355,.49,.18,.065,.105],[-.26,2.59,.265,.205,.092,.085,.065],[
.26,2.59,.265,.205,.092,.085,.065]];for(const s of [-1,1])parts.push([s*.33,2.39,.235,.16,.145,.17,.055]);const ell=(p,o)=>(Math.hypot((p[0]-o[0])/o[3],(p[1]-o[
1])/o[4],(p[2]-o[2])/o[5])-1)*Math.min(o[3],o[4],o[5]);const blend=(a,b,k)=>{const h=Math.max(0,k-Math.abs(a-b))/k;return Math.min(a,b)-h*h*k*.25;};const cheek=
[];for(const s of [-1,1])for(let i=0;i<=14;i++){const t=i/14,u=1-t;cheek.push([s*(u*u*.16+2*u*t*.36+t*t*.43),u*u*2.35+2*u*t*2.28+t*t*2.49,u*u*.475+2*u*t*.34+t*t*
.145,.035+.018*Math.sin(t*Math.PI)]);}
const cheekD=p=>{let d=Infinity;for(let i=0;i<cheek.length-1;i++){if(i===14)continue;const a=cheek[i],b=cheek[i+1],dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];const t=
Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy+(p[2]-a[2])*dz)/(dx*dx+dy*dy+dz*dz)));d=Math.min(d,Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy,p[2]-a[2]-t*dz)-
(a[3]+t*(b[3]-a[3])));}
return d;};const field=p=>{let d=Infinity;for(const o of parts)d=blend(d,ell(p,o),o[6]||.025);if(Math.abs(p[0])>.10&&p[1]<2.56&&p[1]>2.26&&p[2]>.075)d=blend(d,
cheekD(p),.035);for(const s of [-1,1])d=Math.max(d,-ell(p,[s*.25,2.505,.32,.10,.067,.077]));return Math.max(d,-ell(p,[0,2.245,.48,.29,.045,.22]));};const normal=
p=>{const e=.0008;return M.norm([0,1,2].map(k=>{const a=p.slice(),b=p.slice();a[k]+=e;b[k]-=e;return field(a)-field(b);}));};const lo=[-.58,2.19,-.38],hi=[.58,
2.93,.71],n=lo.map((v,i)=>Math.ceil((hi[i]-v)/.022)),step=lo.map((v,i)=>(hi[i]-v)/n[i]);const idx=(x,y,z)=>(z*(n[1]+1)+y)*(n[0]+1)+x,vals=new Float64Array((n[0]+
1)*(n[1]+1)*(n[2]+1));const pt=(x,y,z)=>[lo[0]+x*step[0],lo[1]+y*step[1],lo[2]+z*step[2]];for(let z=0;z<=n[2];z++)for(let y=0;y<=n[1];y++)for(let x=0;x<=n[0];x++)vals[
idx(x,y,z)]=field(pt(x,y,z));const corners=[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]];const tets=[[0,1,2,6],[0,2,3,6],[0,3,7,6],[0,7,4,6],
[0,4,5,6],[0,5,1,6]];const emit=(a,b,c)=>{let ns=[normal(a),normal(b),normal(c)],cr=M.cross(M.sub(b,a),M.sub(c,a));if(Math.hypot(...cr)<1e-12)return;if(cr.reduce(
(v,q,i)=>v+q*(ns[0][i]+ns[1][i]+ns[2][i]),0)<0){[b,c]=[c,b];[ns[1],ns[2]]=[ns[2],ns[1]];}
g.tri(a,b,c,undefined,ns);};for(let z=0;z<n[2];z++)for(let y=0;y<n[1];y++)for(let x=0;x<n[0];x++){const ds=corners.map(c=>vals[idx(x+c[0],y+c[1],z+c[2])]);if(ds.every(
d=>d>=0)||ds.every(d=>d<0))continue;const ps=corners.map(c=>pt(x+c[0],y+c[1],z+c[2]));const edge=(a,b)=>{const t=ds[a]/(ds[a]-ds[b]);return ps[a].map((v,i)=>v+(
ps[b][i]-v)*t);};for(const tet of tets){const ins=tet.filter(i=>ds[i]<0),out=tet.filter(i=>ds[i]>=0);if(ins.length===1||ins.length===3){const a=(ins.length===1?
ins:out)[0],o=ins.length===1?out:ins;emit(...o.map(b=>edge(a,b)));}else if(ins.length===2){const [a,b]=ins,[c,d]=out,ac=edge(a,c),ad=edge(a,d),bc=edge(b,c),bd=
edge(b,d);emit(ac,ad,bc);emit(bc,ad,bd);}}}
return g;}
const lockPt=(u,v)=>{const r=Math.sin(v),ph=Math.atan2(Math.sin(u-3*Math.PI*(1-r/.84)),Math.cos(u-3*Math.PI*(1-r/.84)));const taper=Math.min(1,r/.15)*Math.max(0,
Math.min(1,(.96-r)/.13));const cut=v<Math.PI/2?.04*Math.exp(-Math.pow(ph*Math.max(r,.16)/.13,2))*taper*Math.cos(v):0;return [.12*r*Math.cos(u),.145*r*Math.sin(u),
.115*Math.cos(v)-cut];};const earPt=(u,v)=>{const r=Math.sin(v),f=v<Math.PI/2;return [.10*r*Math.cos(u)*(1+.38*r*Math.sin(u)),.125*r*Math.sin(u),.085*Math.cos(v)+
.025*r*r*Math.sin(u)-(f?.067*Math.pow(1-r*r,2):0)];};function shapedTempleLock(shape,tier){const g=new G.Geometry(),h=.145,stretch=tier===2?1.18:1.23,depth=tier===
2?1:.80,fold=tier===2?.15:.11;for(let i=0;i<shape.v.length;i+=8){const q=shape.v,x=q[i],y=q[i+1],z=q[i+2],w=1+.22*y/h,t=(1-y/h)/2;const bend=tier===2?t*t*t*t:t*
t,slope=tier===2?2*fold*t*t*t/h:fold*t/h;const nx=q[i+3]/w,nz=q[i+5]/depth,ny=(q[i+4]-(.22/h)*x*nx-slope*nz)/stretch;g.vertex([x*w,y*stretch,tier===2?z*depth-
fold*bend:z*depth-fold*t*t],M.norm([nx,ny,nz]),q.slice(i+6,i+8));}
return g;}
function carvedCollar(){const g=new G.Geometry(),n=96,m=16,r=.038;const rings=Array.from({length:n},(_,i)=>{const a=i*2*Math.PI/n,c=Math.cos(a),s=Math.sin(a),
out=M.norm([c/.51,0,s/.45]);return Array.from({length:m},(_,j)=>{const t=j*2*Math.PI/m,ct=Math.cos(t),st=Math.sin(t),normal=[out[0]*ct,st,out[2]*ct];return {p:[
.51*c+r*normal[0],2.065+r*normal[1],.065+.45*s+r*normal[2]],normal};});});for(let i=0;i<n;i++)for(let j=0;j<m;j++){const A=rings[i][j],B=rings[(i+1)%n][j],C=
rings[(i+1)%n][(j+1)%m],D=rings[i][(j+1)%m];g.tri(A.p,C.p,B.p,undefined,[A.normal,C.normal,B.normal]);g.tri(A.p,D.p,C.p,undefined,[A.normal,D.normal,C.normal]);
}
return g;}
function sculpture(limb=0,lift=0){const g=new G.Geometry();function ell(x,y,z,a,b,c,n=24,m=16){const p=(u,v)=>[x+a*Math.sin(v)*Math.cos(u),y+b*Math.cos(v),z+c*
Math.sin(v)*Math.sin(u)];const norm=q=>M.norm([(q[0]-x)/(a*a),(q[1]-y)/(b*b),(q[2]-z)/(c*c)]);for(let i=0;i<n;i++)for(let j=0;j<m;j++){const A=p(i*2*Math.PI/n,j*
Math.PI/m),B=p((i+1)*2*Math.PI/n,j*Math.PI/m);const C=p((i+1)*2*Math.PI/n,(j+1)*Math.PI/m),D=p(i*2*Math.PI/n,(j+1)*Math.PI/m);if(j)g.tri(A,B,C,undefined,[norm(A),
norm(B),norm(C)]);if(j<m-1)g.tri(A,C,D,undefined,[norm(A),norm(C),norm(D)]);}}
function tube(pts,r,sides=8){const rings=pts.map((p,i)=>{const d=M.norm(M.sub(pts[Math.min(i+1,pts.length-1)],pts[Math.max(i-1,0)]));const a=M.norm(M.cross(d,
Math.abs(d[2])>.9?[0,1,0]:[0,0,1])),b=M.cross(d,a);return Array.from({length:sides},(_,k)=>{const t=k*2*Math.PI/sides;return p.map((v,j)=>v+r*(a[j]*Math.cos(t)+
b[j]*Math.sin(t)));});});for(let i=1;i<rings.length;i++)for(let k=0;k<sides;k++){const q=(k+1)%sides;g.quad(rings[i-1][k],rings[i-1][q],rings[i][q],rings[i][k]);
}}
function loft(x,z,rings,n=40){const pt=(j,a)=>{const [y,rx,rz,oz=0]=rings[j];return [x+rx*Math.cos(a),y,z+oz+rz*Math.sin(a)];};const norm=(j,a)=>M.norm(M.cross(
M.sub(pt(Math.min(rings.length-1,j+1),a),pt(Math.max(0,j-1),a)),[-rings[j][1]*Math.sin(a),0,rings[j][2]*Math.cos(a)]));for(let j=0;j<rings.length-1;j++)for(let k=
0;k<n;k++){const a=k*2*Math.PI/n,c=(k+1)*2*Math.PI/n,A=pt(j,a),B=pt(j+1,a),C=pt(j+1,c),D=pt(j,c);g.tri(A,B,C,undefined,[norm(j,a),norm(j+1,a),norm(j+1,c)]);g.tri(
A,C,D,undefined,[norm(j,a),norm(j+1,c),norm(j,c)]);}}
if(limb){const s=limb;loft(s*.39,.34,[[1.08+lift,.14,.16],[1.22+lift*.7,.155,.18],[1.43+lift*.3,.16,.19,-.015],[1.60,.18,.215,-.035],[1.76,.215,.245,-.075],[
1.89,.235,.26,-.15],[2.015,.20,.225,-.22]]);ell(s*.37,1.12+lift,.48,.23,.13,.26);for(let k=0;k<4;k++)ell(s*.37+(k-1.5)*.10,1.075+lift,.65,.053,.085,.10,16,10);
return g;}
loft(0,-.10,[[1.01,.24,.28],[1.18,.35,.37],[1.38,.425,.42],[1.57,.50,.47,.035],[1.76,.565,.51,.075],[1.91,.57,.515,.09],[2.04,.52,.44,.12],[2.065,.50,.45,.135],
[2.095,.46,.40,.155],[2.13,.425,.355,.175],[2.16,.40,.34,.17],[2.22,.37,.29,.11],[2.28,.34,.27,.07],[2.4,.22,.20]]);for(const s of [-1,1])ell(s*.35,1.32,-.26,
.30,.34,.39);ell(0,2.33,-.11,.43,.32,.24);g.v.push(...carvedFace().v);ell(0,2.16,.33,.32,.065,.24);for(const s of [-1,1]){ell(s*.25,2.50,.285,.055,.035,.028);
ell(s*.23,2.255,.46,.033,.059,.033,16,10);}
const lock=paramGrid(80,48,lockPt,paramNorm(lockPt));const placeLock=(x,y,z,a,sx=1,sy=1,sz=1,shape=lock)=>{const sn=Math.sin(a),cs=Math.cos(a);for(let i=0;i<
shape.v.length;i+=8){const q=shape.v,px=q[i]*sx,py=q[i+1]*sy,pz=q[i+2]*sz,nx=q[i+3]/sx,ny=q[i+4]/sy,nz=q[i+5]/sz;g.vertex([x+cs*px+sn*pz,y+py,z-sn*px+cs*pz],M.norm(
[cs*nx+sn*nz,ny,-sn*nx+cs*nz]),q.slice(i+6,i+8));}};const ear=paramGrid(48,32,earPt,paramNorm(earPt));for(const side of [-1,1])placeLock(side*.49,2.69,.035,side*
1.10,1,1,1,ear);for(let row=0;row<3;row++)for(let k=0;k<11;k++){const a=(k/10*1.72-.86)*Math.PI,r=.44+row*.012;placeLock(Math.sin(a)*r,2.69-row*.19,-.07-Math.cos(
a)*.30,Math.atan2(Math.sin(a),-Math.cos(a)));}
const t2=shapedTempleLock(lock,2),t3=shapedTempleLock(lock,3);for(const side of [-1,1])for(let k=0;k<5;k++){placeLock(side*(.41+.055*Math.sin(k*.8)),2.71-k*.14,
.16-k*.025,side*.70,.115/.12,.10/.145,1,k===2?t2:k===3?t3:lock);}
for(let k=-2;k<=2;k++)placeLock(k*.17,2.855-.015*Math.abs(k)-.015*k*k,.18+.02*Math.abs(k),k*.18,.105/.12,.105/.145,.095/.115);g.v.push(...carvedCollar().v);tube(
[[0,2.06,.525],[0,2.005,.508],[0,1.97,.510]],.025);const pendantStart=g.v.length;ell(0,1.865,.601,.112,.145,.037);tube([[-.085,1.965,.624],[.085,1.965,.624],[
.095,1.76,.624],[-.095,1.76,.624],[-.085,1.965,.624]],.017);for(const s of [-1,1])ell(s*.043,1.90,.642,.032,.018,.016,16,10);ell(0,1.845,.644,.064,.028,.022,20,
12);tube([[-.06,1.795,.643],[0,1.78,.652],[.06,1.795,.643]],.015);for(let i=pendantStart;i<g.v.length;i+=8){const dy=g.v[i+1]-1.865,slope=-.08*dy/(.145*.145);g.v[
i+2]-=.075+.04*dy*dy/(.145*.145);const n=M.norm([g.v[i+3],g.v[i+4]-slope*g.v[i+5],g.v[i+5]]);g.v[i+3]=n[0];g.v[i+4]=n[1];g.v[i+5]=n[2];}
tube(Array.from({length:25},(_,i)=>{const a=i/24*Math.PI*1.6;return [.34*Math.sin(a),1.35+i*.026,-.47-.07*Math.cos(a)];}),.065);return g;}
function plinth(){const g=new G.Geometry();const rings=[[0,1.69,1.83],[.13,1.69,1.83],[.18,1.60,1.74],[.24,1.60,1.74],[.29,1.44,1.59],[.36,1.44,1.59],[.41,1.30,
1.45],[.71,1.30,1.45],[.76,1.49,1.63],[.81,1.49,1.63],[.85,1.67,1.80],[.93,1.67,1.80],[.96,1.63,1.76],[.995,1.63,1.76]];const ring=([y,w,d])=>[[-w/2,y,-d/2],[-w/
2,y,d/2],[w/2,y,d/2],[w/2,y,-d/2]];for(let i=1;i<rings.length;i++){const a=ring(rings[i-1]),b=ring(rings[i]);for(let j=0;j<4;j++){const k=(j+1)%4;g.quad(a[j],a[
k],b[k],b[j]);}}
const a=ring(rings[0]),b=ring(rings.at(-1));g.quad(a[3],a[2],a[1],a[0]);g.quad(b[0],b[1],b[2],b[3]);return g;}
function plinthCarving(){const g=new G.Geometry(),box=G.box();const bar=(x,y,z,w,h,d)=>{for(let i=0;i<box.v.length;i+=8)g.vertex([x+box.v[i]*w,y+box.v[i+1]*h,z+
box.v[i+2]*d],box.v.slice(i+3,i+6),box.v.slice(i+6,i+8));};for(let i=-4;i<=4;i++){const x=i*.166,pts=[[-.071,-.023],[-.071,.025],[.067,.025],[.067,-.020],[-.019,
-.020],[-.019,.004],[.038,.004]];for(let j=1;j<pts.length;j++){const a=pts[j-1],b=pts[j];bar(x+(a[0]+b[0])/2,.961+(a[1]+b[1])/2,.886,Math.max(.009,Math.abs(b[0]-
a[0])),Math.max(.009,Math.abs(b[1]-a[1])),.012);}}
for(const side of [-1,1])for(let i=-4;i<=4;i++){const x=i*.16,f=side*.815,tip=[x,.734,side*.80],ridge=[x,.796,side*.855];const outline=[[x-.074,.820,f],[x-.078,
.783,f],[x-.043,.750,f],tip,[x+.043,.750,f],[x+.078,.783,f],[x+.074,.820,f]];for(let j=1;j<=outline.length;j++){const a=outline[j-1],b=outline[j%outline.length];
if(side>0)g.tri(a,b,ridge);else g.tri(b,a,ridge);}}
return g;}
P.westGateLion=function (x,z,s=1){this.local(x,0,z,0,()=>{const stone='#b8b7aa';this.mesh('westgate-plinth-profile',this.geo('westgate-plinth-profile',plinth),0,
0,0,s,s,s,stone,10,.2);this.mesh('westgate-plinth-carving',this.geo('westgate-plinth-carving',plinthCarving),0,0,0,s,s,s,stone,10,.24);for(const side of [-1,1]){
this.box(side*.66*s,.56*s,0,.018*s,.24*s,1.12*s,'#a5a699',10,.22);this.box(0,.56*s,side*.735*s,1.06*s,.24*s,.018*s,'#a5a699',10,.22);}
this.mesh('westgate-carved-lion',this.geo('westgate-carved-lion',()=>sculpture()),0,0,0,1.23*s,s,s,stone,10,.6);for(const side of [-1,1]){const lift=x>0&&side===
-1?.23:0,key='westgate-lion-foreleg-'+side+'-'+lift;this.mesh(key,this.geo(key,()=>sculpture(side,lift)),0,0,0,1.23*s,s,s,stone,10,.6);}
if(x>0){this.sphere(-.47*s,1.17*s,.49*s,.19*s,.19*s,.19*s,stone,10,.6,true);for(let i=0;i<8;i++){const a=i*Math.PI/4;this.sphere((-.47+Math.cos(a)*.15)*s,(1.17+
Math.sin(a)*.15)*s,.61*s,.036*s,.036*s,.024*s,stone,10,.62,true);}}});};P.westGateDoor=function (x,y,z,w,h,side,angle){this.local(x,y,z,angle,()=>{const wood=
'#81372c',edge='#a4523a';this.box(side*w/2,h/2,0,w,h,.15,wood,20,.85);for(let i=1;i<6;i++)this.box(side*w*i/6,h/2,.079,.014,h-.12,.012,'#713127',20,.86);for(
const yy of [.13,h-.14])this.box(side*w/2,yy,0,w-.08,.18,.22,edge,20,.88);for(const xx of [side*.09,side*(w-.09)])this.box(xx,h/2,0,.12,h,.21,edge,20,.88);for(
let r=1;r<=8;r++)for(let c=1;c<=4;c++)this.sphere(side*w*c/5,h*r/9,.105,.043,.043,.037,'#ae9562',9,.9,true);const handle=side*w*.78;this.cyl(0,-.04,0,.10,h+.22,
wood,16,1,20,.87);this.box(handle,h*.47,.10,.15,.20,.045,'#9b845b',9,.92);this.mesh('westgate-door-ring',this.geo('westgate-door-ring',()=>G.torus(32,10)),
handle,h*.44,.15,.10,.12,.12,'#b5a16b',9,.93);for(const yy of [.52,h*.48,h-.5])this.box(side*w/2,yy,-.115,w-.10,.13,.13,'#7c4430',20,.89);});};})();
// --- science1-west-entry15 ---
(function science1WestEntry15(){const ID='relation/13059307';const frame=()=>{const centre=[235.604,310.5],r=-Math.PI/2+Math.atan2(.854,15.411),c=Math.cos(r),s=
Math.sin(r);return {centre,r,local:p=>[(p[0]-centre[0])*c-(p[2]-centre[1])*s,p[1],(p[0]-centre[0])*s+(p[2]-centre[1])*c],world:(u,y,v)=>[centre[0]+c*u+s*v,y,
centre[1]-s*u+c*v]};};const cuts=[{min:[-5.35,.53,-3],max:[5.35,4.06,.65]}];function split(poly,axis,value,sign){const inside=[],outside=[],d=v=>sign*(v.q[axis]-
value);for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=d(a),db=d(b);(da>=0?inside:outside).push(a);if((da>0&&db<0)||(da<0&&db>0)){
const t=da/(da-db),mix=k=>a[k].map((v,j)=>v+(b[k][j]-v)*t);const v={q:mix('q'),p:mix('p'),n:mix('n'),uv:mix('uv')};inside.push(v);outside.push(v);}}
return {inside,outside};}
function difference(poly,box){if([0,1,2].some(i=>Math.max(...poly.map(v=>v.q[i]))<=box.min[i]||Math.min(...poly.map(v=>v.q[i]))>=box.max[i]))return {parts:[poly],
changed:false};let rest=poly,parts=[];for(let i=0;i<3;i++)for(const [v,sign]of [[box.min[i],1],[box.max[i],-1]]){const q=split(rest,i,v,sign);if(q.outside.length>=
3)parts.push(q.outside);rest=q.inside;if(rest.length<3)return {parts:[poly],changed:false};}
return {parts,changed:true};}
function cutRecord(r,fr){const v=r.g.v,inv=M.inverse(r.m),tris=[],g=new G.Geometry();let changed=false;for(let i=0;i<v.length;i+=24){let polys=[[]];for(let j=0;
j<3;j++){const k=i+j*8,p=M.apply(r.m,[v[k],v[k+1],v[k+2],1]).slice(0,3);const n=M.norm([inv[0]*v[k+3]+inv[1]*v[k+4]+inv[2]*v[k+5],inv[4]*v[k+3]+inv[5]*v[k+4]+
inv[6]*v[k+5],inv[8]*v[k+3]+inv[9]*v[k+4]+inv[10]*v[k+5]]);polys[0].push({p,n,q:fr.local(p),uv:[v[k+6],v[k+7]]});}
for(const bx of cuts){const next=[];for(const p of polys){const q=difference(p,bx);changed||=q.changed;next.push(...q.parts);}polys=next;}
tris.push(...polys);}
if(!changed)return null;for(const p of tris)for(let j=1;j+1<p.length;j++){const t=[p[0],p[j],p[j+1]],a=M.sub(t[1].p,t[0].p),b=M.sub(t[2].p,t[0].p);if(Math.hypot(
...M.cross(a,b))<1e-9)continue;for(const vt of t)g.vertex(vt.p,M.norm(vt.n),vt.uv);}
if(r.g.detailWidth)g.detailWidth=r.g.detailWidth;return g;}
function entry(b,fr){const old=b.id;b.id=15;const box=(key,x,y,z,w,h,d,c='#c8c9c1',mat=24)=>b.mesh('s15-west-'+key,b.geo('s15-west-box',G.box),x,y,z,w,h,d,c,mat);
try{b.local(fr.centre[0],0,fr.centre[1],fr.r,()=>{box('landing',0,.27,.5,12.0,.54,2.2);for(let i=0;i<3;i++){const h=.54-i*.18;box('step-'+i,0,h/2,1.75+i*.38,
12.0,h,.4);}
box('canopy',0,4.25,1.1,12.1,.42,3.3);box('canopy-fascia',0,4.25,2.77,12.15,.5,.12,'#b9bcb6');for(const s of [-1,1])box('pier-'+s,s*3.75,2.3,1.45,.64,3.54,.72);
box('recess-floor',0,.27,-1.42,10.7,.54,2.85);box('recess-ceiling',0,4.1,-1.45,10.7,.10,3.1);for(const s of [-1,1])box('reveal-'+s,s*5.39,2.3,-1.45,.08,3.54,3.1);
box('recess-back',0,2.3,-2.91,10.7,3.54,.08,'#343e3d',20);for(const x of [-1.7,0,1.7])box('door-upright-'+x,x,1.89,-.735,.075,2.65,.10,'#a4aaa6',29);box(
'central-glass',0,2.20,-.82,6.8,3.3,.045,'#435b61',5);for(const s of [-1,1]){box('stone-jamb-'+s,s*3.58,2.30,-.75,.36,3.54,.28);box('side-glass-'+s,s*4.63,2.20,
-.82,1.60,3.3,.045,'#435b61',5);for(const x of [s*3.43,s*5.30])box('side-frame-'+x,x,2.2,-.77,.07,3.3,.08,'#a4aaa6',29);}
for(const y of [.59,3.22,3.83])box('central-horizontal-'+y,0,y,-.765,6.85,.075,.09,'#a4aaa6',29);for(const s of [-1,1])box('central-jamb-'+s,s*3.39,2.2,-.765,
.07,3.3,.09,'#a4aaa6',29);});}finally{b.id=old;}}
K.wrapRender(A,'render',f=>f.properties.id===ID,function (b,f,add,prev){const old=b.e.add,oldEntry=b.entry,oldAdapter=Y.ArchitectureAdapter.render,rows=[];Y.ArchitectureAdapter.render=
(bb,ff,method,src,opts)=>oldAdapter(bb,ff,method,src,ff.properties.id===ID?{...opts,sourceFrame:{w:115.93600010871887,d:115.93600010871887,centre:[0,0]}}:opts);
b.e.add=function (k,g,m,c,p,uv){rows.push({k,g,m,c,p,uv});};b.entry=function (){};let result;try{result=prev.call(this,b,f,add);}finally{b.e.add=old;b.entry=
oldEntry;Y.ArchitectureAdapter.render=oldAdapter;}
const fr=frame();let changed=0;for(let i=0;i<rows.length;i++){const r=rows[i],g=cutRecord(r,fr);if(g){changed++;if(g.v.length)old.call(b.e,'s15-west-cut-'+i,g,M.identity(
),r.c,r.p,r.uv);}else old.call(b.e,r.k,r.g,r.m,r.c,r.p,r.uv);}
entry(b,fr);return {...result,westSouthEntryPhotoFitted:true,entryCutRecords:changed,doorLeavesUnverified:true,wholeBuildingComplete:false};});Y.Science1WestEntry15=
{id:ID,frame,cuts,registration:'Baidu 20130920 continuous positions and 2023 PKU photo; edge 3 to 4',wholeBuildingComplete:false};const feature=Y.CAMPUS?.features.find(
f=>f.properties.id===ID);if(feature){const fr=frame();feature.properties.frontObservation46={target:[235.604,2.5,310.5],bounds:[234.4,.45,306.8,236.8,4.55,314.2],
yaw:fr.r,elevation:.16};}})();
// --- yanyuan247-east62 ---
(function yanyuan247East(){const ID='way/680594294';K.wrapRender(A,'render',f=>f.properties.id===ID,function (b,f,add,prev){const old=b.e.add,rows=[];b.e.add=
function (k,g,m,c,p,uv){rows.push({k,g,m:new Float32Array(m),c,p:[...p],uv});};let result;try{result=prev.call(this,b,f,add);}finally{b.e.add=old;}
const tower=rows.find(r=>r.k==='v30-yanyuan26-tower');if(!tower){for(const r of rows)old.call(b.e,r.k,r.g,r.m,r.c,r.p,r.uv);return result;}
const src=Y.ARCHIVE.legacy['26001'],w=src.modelSize?.[0]||src.w*2.5,d=src.modelSize?.[1]||src.d*2.5,h=src.h,cw=w*.92,cd=d*.68;const root=M.multiply(tower.m,M.inverse(
M.transform([0,9+(h-9)/2,-d*.06],[cw,h-9,cd],0))),inv=M.inverse(root);let removed=0;for(const r of rows){const q=M.apply(inv,[r.m[12],r.m[13],r.m[14],1]);if(r.k===
'v30-yanyuan26-side-window'&&q[0]>0){removed++;continue;}
old.call(b.e,r.k,r.g,r.m,r.c,r.p,r.uv);}
const geo=G.box(),x=cw/2+.16,zc=-d*.06,glass='#506f7c',stone='#c5c5b8',metal='#aeb9b9';const box=(key,X,y,z,dx,dy,dz,c=stone,mat=24)=>old.call(b.e,'yy247-east-'+
key,geo,M.multiply(root,M.transform([X,y,z],[dx,dy,dz],0)),c,[mat,247,0,.8]);const bottom=10,top=h-1.4,cw2=cd*.55;box('central-glass',x,(bottom+top)/2,zc,.13,
top-bottom,cw2,glass,28);for(const q of [-1,1])box('central-stone-edge-'+q,x+.10,(bottom+top)/2,zc+q*(cw2/2+.20),.16,top-bottom,.40);
for(const q of [-1,1])box('central-vertical-'+q,x+.15,(bottom+top)/2,zc+q*cw2/6,.16,top-bottom,.25,metal,29);
for(let j=0;j<11;j++){const y=bottom+1.0+j*(top-bottom-2)/11;box('central-floor-'+j,x+.13,y,zc,.16,.50,cw2,metal,29);for(const side of [-1,1])for(let col=0;col<
2;col++){const z=zc+side*(cd*.34+col*cd*.09),yy=y+.55;box('narrow-frame-'+side+'-'+col+'-'+j,x,yy,z,.15,2.00,cd*.066,'#a9afaa');box('narrow-glass-'+side+'-'+col+
'-'+j,x+.10,yy,z,.09,1.50,cd*.048,glass,28);}}
box('top-shade',cw/2+.50,h+.75,zc,2.2,.35,cd+1.0,'#bfc5bd');for(const z of [-cd*.4,0,cd*.4])box('top-support-'+z,cw/2+.10,h+.20,zc+z,.30,.80,.30,'#a3aaa4',29);
return {...result,eastFacadePhotoFitted:true,eastOldWindowsRemoved:removed,entranceUnresolved:true};});Y.Yanyuan247East={id:ID,entryUnresolved:true};})();
// --- zhihua-v38 ---
(function zhihua38(){const PI=Math.PI,R=.0467;const C={wall:'#e8ddc6',pier:'#eee3ce',frame:'#706052',glass:'#8a9da3',roof:'#a7aaa1',stone:'#c7c7bb',white:
'#e2e6df'};const box=(b,key,x,y,z,w,h,d,col=C.wall,mat=24)=>b.mesh('zh38-'+key,b.geo('zh38-box',G.box),x,y,z,w,h,d,col,mat);const parts=Y.Districts37.zhihuaParts.map(
p=>({...p,rect:[...p.rect],h:p.key==='auditorium'?11.1:p.key==='east-foyer'?10.9:p.h}));parts.push({key:'east-north-connection',rect:[17.4,-24.5,25.55,-17.65],h:
8.15,base:3.95},{key:'east-south-connection',rect:[17.4,11.75,20.1,22.2],h:8.15});function win(b,x,y,z,w,h,r=0,{narrow=false,tall=false,blind=false,door=false}=
{}){b.local(x,y,z,r,()=>{box(b,'window-reveal',0,0,.025,w+.15,h+.15,.12,'#9a9282');box(b,'window-glass',0,0,.103,w-.13,h-.13,.045,C.glass,28);for(const q of [-1,
1]){box(b,'window-frame',q*(w/2-.04),0,.16,.08,h,.12,C.frame,29);box(b,'window-frame',0,q*(h/2-.04),.16,w,.08,.12,C.frame,29);}
if(!narrow&&!tall){for(const x of [-w*.32,w*.32])box(b,'window-mullion',x,0,.17,.06,h-.12,.11,C.frame,29);box(b,'window-transom',0,h*.24,.17,w-.10,.06,.12,C.frame,
29);}else if(door){box(b,'door-centre-mullion',0,0,.17,.06,h,.12,C.frame,29);box(b,'door-toplight',0,h*.27,.17,w,.06,.12,C.frame,29);}else {box(b,
'window-transom',0,-h*.22,.17,w-.10,.055,.11,C.frame,29);if(narrow)box(b,'window-mullion',0,h*.15,.17,.055,h*.67,.10,C.frame,29);}
if(blind)for(let i=0;i<7;i++)box(b,'interior-blind',0,h*.11-i*.085,.133,w*.53,.015,.012,'#a7afa7',24);box(b,'window-sill',0,-h/2-.045,.13,w+.18,.085,.31,
'#d7cfbc');});}
function grid(b,x,z,r,w,h,floors,bays,{first=2.2,fh=3.9,piers=true,ww,wh=1.9,skipGroundCentre=false}={}){b.local(x,0,z,r,()=>{const step=w/bays;for(let i=0;i<
bays;i++)for(let f=0;f<floors;f++)if(!(skipGroundCentre&&f===0&&i===Math.floor(bays/2)))win(b,-w/2+(i+.5)*step,first+f*fh,.055,ww||step*.68,wh,0,{blind:(i+f)%4===
1});if(piers){for(let i=0;i<=bays;i++)box(b,'facade-pier',-w/2+i*step,h/2,.30,.40,h,.62,C.pier);box(b,'facade-head',0,h-.37,.31,w+.40,.74,.65,C.pier);}});}
const letters=(b,text,x,y,z,size=.94,r=0)=>b.local(x,0,z,r,()=>{for(const [i,ch]of [...text].entries())b.lettering(ch,0,y-i*size*1.32,.08,size,size,0,'#8b8c82');
});function flight(b,key,x,z,start,dir){const run=7.8,rise=2.48,w=1.72,n=16;b.local(x,.16+start*rise,z,dir,()=>{for(let i=0;i<n;i++)box(b,key+'-tread',0,rise*(i+
.5)/n,run/2-(i+.5)*run/n,w,.18,run/n+.02,C.stone);b.mesh(key+'-slab',b.geo(key+'-slab',()=>{const g=new G.Geometry();for(const xx of [-w/2,w/2])g.quad([xx,-.15,
run/2],[xx,.03,run/2],[xx,rise+.03,-run/2],[xx,rise-.15,-run/2]);g.quad([-w/2,-.15,run/2],[-w/2,rise-.15,-run/2],[w/2,rise-.15,-run/2],[w/2,-.15,run/2]);return g;
}),0,0,0,1,1,1,C.wall,24);for(const side of [-1,1]){const xx=side*(w/2+.055),t=.11;b.mesh(key+'-parapet-'+side,b.geo(key+'-parapet-'+side,()=>{const g=new G.Geometry(
);for(const dx of [-t,t])g.quad([xx+dx,.01,run/2],[xx+dx,.9,run/2],[xx+dx,rise+.9,-run/2],[xx+dx,rise+.01,-run/2]);g.quad([xx-t,.9,run/2],[xx+t,.9,run/2],[xx+t,
rise+.9,-run/2],[xx-t,rise+.9,-run/2]);return g;}),0,0,0,1,1,1,C.wall,24);}});}
function model(b){for(const p of parts){const [x0,z0,x1,z1]=p.rect,x=(x0+x1)/2,z=(z0+z1)/2,w=x1-x0,d=z1-z0,h=p.h,tone=p.key==='east-foyer'?C.white:C.wall,base=p.base||
.15;box(b,p.key+'-wall',x,(h+base)/2,z,w,h-base,d,tone,p.key==='east-foyer'?36:35);box(b,p.key+'-flat-roof',x,h+.025,z,w-.18,.08,d-.18,C.roof);for(const s of [-
1,1]){box(b,p.key+'-parapet',x+s*(w/2-.12),h+.14,z,.24,.30,d,tone);box(b,p.key+'-parapet',x,h+.14,z+s*(d/2-.12),w,.30,.24,tone);}
if(!p.base)box(b,p.key+'-plinth',x,.20,z,w+.06,.22,d+.06,'#c3c3b5');}
for(const [z,r,w,x]of [[-36.68,PI,42.7,-1.85],[-21.60,0,41.35,-.38],[36.48,0,48.3,.05],[20.91,PI,44.3,1.95]])grid(b,x,z,r,w,16.45,4,10);for(const [x,z,w,r]of [[
-30.7,-23.35,15,0],[-30.9,22.54,14.4,PI],[26.95,-24.28,15,0],[31.15,20.82,14.3,PI]])grid(b,x,z,r,w,16.45,4,3,{ww:3.0});for(const [x,z,w,r]of [[-30.7,-34.59,15,
PI],[-30.9,34.86,14.4,0],[26.95,-34.25,15,PI],[31.15,33.66,14.3,0]])grid(b,x,z,r,w,16.45,4,3,{ww:2.8,skipGroundCentre:x===26.95});b.local(-28.4,0,-19.45,-PI/2,(
)=>{for(let f=0;f<4;f++)for(const e of [-3.15,3.15])win(b,e,2.2+f*3.9,.02,1.12,1.9,0,{narrow:true});});b.local(-28.3,0,17.72,-PI/2,()=>{for(let f=0;f<4;f++)for(
const e of [-4.02,4.02])win(b,e,2.2+f*3.9,.02,1.10,1.9,0,{narrow:true});});b.local(-29.60,0,-1.275,-PI/2,()=>{grid(b,0,0,0,28.35,20.5,4,7,{first:6.15,fh:3.85,ww:
3.12,wh:2.05});for(let i=0;i<7;i++)win(b,-12.15+i*4.05,2.51,.13,3.55,3.15,0,{door:true});box(b,'west-canopy',0,4.27,1.55,29.55,.28,3.45,'#ddd6c5');for(const x of [
-12.12,-8.08,-4.04,0,4.04,8.08,12.12])box(b,'west-entry-column',x,2.42,2.81,.27,3.0,.35,C.pier);box(b,'west-entry-platform',0,.45,2.2,29.55,.9,4.4,C.stone);for(
let i=0;i<6;i++)box(b,'west-long-stair',0,.075*(i+1),6.18-i*.34,29.55,.15*(i+1),.37,C.stone);for(const x of [-9.3,9.3]){box(b,'west-planter',x,.99,4.2,7.7,.58,
1.05,C.white);box(b,'west-planter-foliage',x,1.38,4.2,7.55,.37,.95,'#6e8651',3);}});grid(b,-20.95,-1.275,PI/2,28.35,20.28,4,7,{first:6.15,fh:3.85,ww:3.12,wh:
2.05,piers:false});letters(b,'智华楼',-28.49,13.65,-20.35,1.08,-PI/2);letters(b,'数学科学学院',-38.63,14.5,27.25,.76,-PI/2);b.local(25.67,0,-2.95,PI/2,()=>{for(const [i,
x]of [-12.3,-8.8,-5.3,-1.8,1.8,5.3,8.8,12.3].entries()){if(i>=2&&i<=5){win(b,x,4.15,.085,1.91,6.65,0,{tall:true});box(b,'east-window-spandrel',x,4.08,.27,1.79,
.55,.08,'#53655f',28);}else for(const y of [2.36,6.02])win(b,x,y,.085,1.83,2.92,0,{narrow:true});}
box(b,'east-upper-sign-band',0,9.54,.065,29.4,2.69,.20,C.white,36);for(const x of [-12.4,-8.9,8.9,12.4])win(b,x,9.72,.21,1.60,.73,0,{tall:true});b.lettering(
'数学科学学院',0,9.44,.34,12.8,1.18,0,'#777e77');});b.local(25.69,0,-21.075,PI/2,()=>{for(const x of [-1.7,1.7])win(b,x,6.15,.075,2.5,3.05,0,{narrow:true});});b.local(
20.22,0,16.97,PI/2,()=>{for(const y of [2.38,6.15])for(const x of [-2.61,2.61])win(b,x,y,.075,3.86,3.05,0,{door:y<3,narrow:true});});const smallDoor=(key,x,z,r,
w=1.55)=>b.local(x,0,z,r,()=>{box(b,key+'-door-reveal',0,1.42,.065,w+.25,2.74,.14,'#706b60');win(b,0,1.42,.15,w,2.64,0,{door:true,narrow:true});box(b,key+
'-threshold',0,.13,.36,w+.36,.15,.72,C.stone);});smallDoor('south-hall-side',23.0,11.79,0,1.75);smallDoor('south-wing-side',23.0,20.86,PI,1.75);smallDoor(
'north-annex-entry',26.95,-34.31,PI,1.85);smallDoor('north-court-rear',-21.00,-19.45,PI/2);smallDoor('south-court-rear',-20.15,17.72,PI/2);letters(b,'智华楼',34.86,
14.8,-26.55,.88,PI/2);for(const [ex,ez,side]of [[35.1,-29.2,-1],[38.85,27.0,1]]){for(let k=0;k<3;k++){const xx=ex+(k%2===0?2.0:.15),r=(k%2===0?side:-side)>0?0:
PI;flight(b,'escape-'+side+'-'+k,xx,ez,k,r);const zz=ez+(r===0?-1:1)*4.6,lv=.16+(k+1)*2.48;box(b,'escape-landing',ex+1.05,lv-.03,zz,4.0,.24,1.5,C.wall);box(b,
'escape-landing-parapet',ex+3.08,lv+.43,zz,.20,.93,1.7,C.wall);}}
for(const z of [-10,8]){box(b,'east-lawn',35.4,.13,z,14.2,.07,13.5,'#91ab66',0);box(b,'east-low-retaining-wall',29.3,.35,z,.23,.50,13.5,C.white);}
box(b,'east-deck',36,.21,-2.1,13.2,.10,3.2,'#bca383',20);for(const z of [-18.8,17.1])box(b,'east-path',36,.14,z,16,.1,2.8,'#c9c5b7',26);for(const z of [-21.4,
20.0])box(b,'east-hedge',31.3,.45,z,9.7,.65,.85,'#71894d',3);for(const [x,z,h,wide]of [[42,-13.5,12.4,1],[43,-3.2,15,.6],[43,12.3,13.8,1.05],[32.8,-15.4,9.3,.65]]){
b.local(x,0,z,0,()=>{b.mesh('zh38-tree-trunk',b.geo('zh38-trunk',()=>G.cylinder(10,.63)),0,.17,0,.16,h*.85,.16,'#92907a',6);for(let k=0;k<10;k++){const y=h*(.33+
k*.059),a=k*2.399,rr=wide*(.8+Math.sin(k/10*PI)*1.3);b.beam([0,y-.5,0],[Math.cos(a)*rr,y+.7,Math.sin(a)*rr],.065,'#8c8870',6);}
for(let tone=0;tone<3;tone++){const key='zh38-leaves-'+h+'-'+wide+'-'+tone;b.mesh(key,b.geo(key,()=>{const g=new G.Geometry(),rnd=M.rng(Math.round(h*311+tone*93));
for(let j=0;j<180;j++){const t=rnd(),y=h*(.34+t*.64),rad=wide*(.3+2.8*Math.pow(Math.sin(t*PI),.60)),a=rnd()*PI*2,rr=rad*Math.sqrt(rnd()),lx=Math.cos(a)*rr,lz=
Math.sin(a)*rr,ang=rnd()*PI*2,sz=.47+rnd()*.34,dx=Math.cos(ang)*sz,dz=Math.sin(ang)*sz;g.quad([lx-dx,y-sz*.63,lz-dz],[lx+dx,y-sz*.63,lz+dz],[lx+dx,y+sz*.63,lz+
dz],[lx-dx,y+sz*.63,lz-dz]);}
return g;}),0,0,0,1,1,1,['#799551','#8fa760','#648542'][tone],16);}});}
for(const z of [-24,25]){box(b,'flower-box',43,.38,z,2.6,.6,.8,'#805d43',20);box(b,'flower-box-leaves',43,.79,z,2.5,.35,.76,'#7d9a55',3);}
return {parts:parts.length,westFloors:5,wingFloors:4,eastHallFloors:2,eastConnections:2,flatAuditorium:true,escapeFlights:6,forecourtTrees:4};}
function render(b,f){if(f.properties.id!=='way/445012606')return null;const old=[b.origin,b.rotation,b.id,b.anim],p=f.properties;b.origin=[p.centre[0],0,p.centre[
1]];b.rotation=R;b.id=p.pickId;b.anim=0;try{return {id:p.id,strategy:'zhihua38-photo-model',...model(b)};}finally{[b.origin,b.rotation,b.id,b.anim]=old;}}
Y.Zhihua38={render,parts,window:win};})();
// --- vegetation-v33 ---
(function vegetation33(){const zones=[{id:'way/876533967',label:'未名湖周边树群',spacing:12,height:[7,12],limit:460},{id:'way/1101205978',label:'镜春园树群',spacing:13,
height:[6,10],limit:260},{id:'way/531129099',label:'燕南园树群',spacing:12,height:[6,10],limit:180},{id:'way/1100981080',label:'静园东侧院落树荫',spacing:10,height:[8,13],
limit:70},{id:'way/1100981081',label:'静园西侧院落树荫',spacing:10,height:[8,13],limit:70},{id:'way/1100981088',label:'理科一号楼西侧北段树荫',spacing:10,height:[7,11],limit:16},{
id:'way/1100981089',label:'理科一号楼西侧南段树荫',spacing:10,height:[7,11],limit:16}];const belts=[{id:'way/1099363914',label:'图书馆东侧北段树带',spacing:8.5,height:[10,14]},{id:
'way/1099363915',label:'图书馆东侧中段树带',spacing:8.5,height:[10,14]},{id:'way/1099363916',label:'图书馆东南路旁树群',spacing:9,height:[9,13]},{id:'way/1100981083',label:
'图书馆东前庭北侧树带',spacing:11,height:[9,13]},{id:'way/1100981084',label:'图书馆东前庭南侧树带',spacing:11,height:[9,13]},{id:'way/1100981086',label:'图书馆东邻北列院边树带',spacing:9,
height:[8,12]},{id:'way/1100981087',label:'图书馆东邻南列院边树带',spacing:9,height:[8,12]},{id:'way/1111656413',label:'二教西侧树带',spacing:9,height:[9,13]},{id:
'way/1111656414',label:'二教西侧中段树带',spacing:9,height:[9,12]},{id:'way/1111656415',label:'二教西侧南段树带',spacing:9,height:[9,12]},{id:'way/1100981090',label:
'南区宿舍东侧院落树群',spacing:10,height:[8,13]},{id:'way/1101754964',label:'南区操场西侧院落树群',spacing:10,height:[8,13]},{id:'way/1101490163',label:'南区宿舍北庭西树群',spacing:10,
height:[8,12]},{id:'way/1101490164',label:'南区宿舍北庭东树群',spacing:10,height:[8,12]},{id:'way/1101490165',label:'南区宿舍南庭西树群',spacing:10,height:[8,12]},{id:
'way/1101490166',label:'南区宿舍南庭东树群',spacing:10,height:[8,12]},{id:'way/226703004',label:'静园北端纪念碑旁树群',spacing:13,height:[10,14],clip:[-193,99,-135,138],limit:7,
type:'pine'}];const distToRing=(p,r)=>Math.min(...r.slice(1).map((q,i)=>F.distSegment(p,r[i],q)));const within=(p,r)=>p[0]>=r[0]&&p[0]<=r[2]&&p[1]>=r[1]&&p[1]<=
r[3];function originalPoints(D){const random=M.rng(330909),trees=[],solids=D.features.filter(f=>['building','sport','water','pier','heritage','gate'].includes(f.properties.kind)),
roads=D.features.filter(f=>f.properties.kind==='road');const clear=p=>{for(const f of solids){const b=f.properties.bounds;if(f.geometry.type==='Point'){const r=
f.properties.kind==='gate'?Math.max(9,(f.properties.displayRadius||18)*.55):Math.max(5,...(f.properties.envelopeMetres||[5]));if(Math.hypot(p[0]-f.properties.centre[
0],p[1]-f.properties.centre[1])<r)return false;}else if(p[0]>b[0]-5&&p[0]<b[2]+5&&p[1]>b[1]-5&&p[1]<b[3]+5){if(F.inside(p,f.geometry)||F.polygons(f.geometry).some(
pg=>pg.some(r=>distToRing(p,r)<5)))return false;}}
for(const f of roads){const b=f.properties.bounds,w=(f.properties.width||3)/2+4;if(p[0]<b[0]-w||p[0]>b[2]+w||p[1]<b[1]-w||p[1]>b[3]+w)continue;if(f.geometry.type===
'LineString'){const r=f.geometry.coordinates;if(r.slice(1).some((q,i)=>F.distSegment(p,r[i],q)<w))return false;}else if(F.inside(p,f.geometry)||F.polygons(f.geometry).some(
pg=>pg.some(r=>distToRing(p,r)<4)))return false;}
return true;};for(const zone of zones){const f=D.landcover.find(f=>f.id===zone.id);if(!f)continue;const r=f.ring,xs=r.map(p=>p[0]),zs=r.map(p=>p[1]),candidates=
[];const left=Math.min(...xs),top=Math.min(...zs),width=Math.max(...xs)-left,depth=Math.max(...zs)-top,minGap=zone.spacing*.73;for(let attempt=0;attempt<Math.ceil(
width*depth/zone.spacing**2)*10;attempt++){const p=[left+random()*width,top+random()*depth];if(!F.insideRing(p,r)||!clear(p)||candidates.some(t=>Math.hypot(t.point[
0]-p[0],t.point[1]-p[1])<minGap))continue;candidates.push({point:p,height:zone.height[0]+random()*(zone.height[1]-zone.height[0]),zone:zone.id,rank:random()});}
candidates.sort((a,b)=>a.rank-b.rank);trees.push(...candidates.slice(0,zone.limit));}
return trees.map((t,i)=>({...t,id:800000+i}));}
function makeClear(D){const boundary=D.features.find(f=>f.properties.kind==='boundary'),solids=D.features.filter(f=>['building','water','sport','pier',
'heritage','gate'].includes(f.properties.kind)),roads=D.features.filter(f=>f.properties.kind==='road');const edge=(p,g)=>{let d=Infinity;for(const poly of F.polygons(
g))for(const r of poly)for(let i=1;i<r.length;i++)d=Math.min(d,F.distSegment(p,r[i-1],r[i]));return d;};return function clear(p,radius=4){if(boundary&&!F.inside(
p,boundary.geometry))return false;if(Y.Building010?.excludeGeneratedTree(p))return false;if(Y.Landscape42?.officeTrees.some(t=>Math.hypot(p[0]-t.point[0],p[1]-t.point[
1])<8))return false;for(const f of solids){const q=f.properties,g=f.geometry,k=q.kind,margin=k==='building'?radius+.55:k==='water'?2.0:k==='sport'?3:4;if(g.type===
'Point'){const r=k==='gate'?Math.max(9,(q.displayRadius||18)*.55):Math.max(5,...(q.envelopeMetres||[5]));if(Math.hypot(p[0]-q.centre[0],p[1]-q.centre[1])<r+1)return false;
continue;}
const b=q.bounds;if(p[0]<b[0]-margin||p[0]>b[2]+margin||p[1]<b[1]-margin||p[1]>b[3]+margin)continue;if(F.inside(p,g)||edge(p,g)<margin)return false;}
for(const f of roads){const q=f.properties,g=f.geometry,margin=(q.width||3)/2+1.05,b=q.bounds;if(p[0]<b[0]-margin||p[0]>b[2]+margin||p[1]<b[1]-margin||p[1]>b[3]+
margin)continue;if(g.type==='LineString'){const r=g.coordinates;for(let i=1;i<r.length;i++)if(F.distSegment(p,r[i-1],r[i])<margin)return false;}else if(F.inside(
p,g)||edge(p,g)<1.2)return false;}
return true;};}
function describe(t){const R=M.rng(Math.imul(t.id,2654435761)),p=t.point;let type=t.type||(['broad','spreading','upright'][Math.floor(R()*3)]),height=t.height;
if(t.zone==='way/876533967'){height*=.93+.21*(.5+.5*Math.sin(p[0]*.037+p[1]*.021));if(within(p,[-94,-194,-19,-133]))type=t.id%4===0?'cypress':t.id%4===1?'broad':
'pine';else if(within(p,[-110,-54,-26,14])||within(p,[-235,-70,-180,-26]))type=t.id%3===0?'broad':'pine';}
const radius=height*(type==='cypress'?.245:type==='upright'?.41:type==='spreading'||type==='willow'?.58:.50);return {...t,type,height,crownRadius:radius,
trunkRadius:.027*height,zoneLabel:t.zoneLabel||Y.Vegetation33.zones.find(z=>z.id===t.zone)?.label||t.zone,basis:'树群/树带：原生航片人工判读；种类仅到景观形态，落点和树高近似'};}
function generate(D){const clear=makeClear(D),out=[];for(const raw of originalPoints(D)){const t=describe(raw);if(clear(t.point,t.crownRadius))out.push(t);}
for(let bi=0;bi<belts.length;bi++){const z=belts[bi],f=D.landcover.find(f=>f.id===z.id);if(!f)continue;const xs=f.ring.map(p=>p[0]),zs=f.ring.map(p=>p[1]),bb=z.clip||
[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],R=M.rng(460913+bi*907),trials=Math.min(480,Math.ceil((bb[2]-bb[0])*(bb[3]-bb[1])/z.spacing**2)*
18);for(let a=0;a<trials;a++){const point=[bb[0]+R()*(bb[2]-bb[0]),bb[1]+R()*(bb[3]-bb[1])],height=z.height[0]+R()*(z.height[1]-z.height[0]);if(!F.insideRing(
point,f.ring))continue;const t=describe({id:810000+bi*500+a,point,height,type:z.type,zone:z.id,zoneLabel:z.label});if(!clear(point,t.crownRadius)||out.some(q=>
Math.hypot(q.point[0]-point[0],q.point[1]-point[1])<Math.max(z.spacing*.85,(q.crownRadius+t.crownRadius)*.67)))continue;out.push(t);if(z.limit&&out.filter(q=>q.zone===
z.id).length>=z.limit)break;}}
return out;}
Y.Vegetation33={generate,zones,belts,makeClear,describe};})();
// --- perimeter335 ---
(function perimeter335(){const gateId='node/10076453368',point=[389.698,742.254],rotation=Math.atan2(5.008,265.307),westPoint=[-457.901,33.777];const style=q=>{
if(q[0]<-300&&q[1]>=-427.982&&q[1]<=622.903)return 'rubble';if(q[1]<740)return null;if(q[0]>=140.6&&q[0]<=386.563&&q[1]>741)return 'building-frontage';if(q[0]>=
-302.184&&q[0]<124.391)return 'masonry';return null;};const clearance=g=>g.properties.id===gateId?3.1:g.properties.id==='node/380721886'?6:null;const pick=pref=>
Y.CAMPUS.features.some(f=>f.properties.pickId===pref)?Math.max(...Y.CAMPUS.features.map(f=>f.properties.pickId||0))+1:pref;const pushGate=(id,pref,pt,name,specs)=>
{if(Y.CAMPUS.features.some(f=>f.properties.id===id))return;Y.CAMPUS.features.push({type:'Feature',geometry:{type:'Point',coordinates:pt.slice()},properties:{id,
pickId:pick(pref),kind:'gate',name,label:name,category:'校门',...specs}});};pushGate(gateId,1340,point,'资源楼出入口',{tags:{barrier:'border_control',ref:'资源楼出入口'},
source:'OpenStreetMap / registered street panorama',url:'https://www.openstreetmap.org/node/10076453368',centre:point.slice(),bounds:[...point,...point],height:
2.6,heightSource:'2023街景比例拟合，非实测',width:4,displayRadius:9,rotation,gate33:true,reviewed:false,confidence:'coordinate-reference-not-survey',aliases:['邱德拔路南端出入口'],
architecture:{summary:'资源楼东端与高层楼之间的门控通道',limits:'点位由地图门控节点确定；围挡、栏杆尺寸据2023街景拟合，当前门禁状态未核。'},scopeNote:'原始地图以ref记录的门控点；2023街景可见侧向金属围挡和低栏杆。仅恢复入口关系，不表示当前对外开放。'});
pushGate('node/380721886',1341,westPoint,'西侧门',{aliases:['勺园北路西侧门'],tags:{barrier:'border_control',access:'permissive',motor_vehicle:'yes',bicycle:'no',foot:
'no'},source:'OpenStreetMap / registered street panorama',url:'https://www.openstreetmap.org/node/380721886',centre:westPoint.slice(),bounds:[...westPoint,...
westPoint],height:2.5,width:9.6,displayRadius:16,rotation:-Math.PI/2,gate33:true,reviewed:false,confidence:'coordinate-reference-not-survey',heightSource:
'2023街景比例拟合，非实测',architecture:{summary:'勺园北路西端车行门，与西校门及西南门分别表示'},scopeNote:'恢复原始地图西侧门节点；2023街景可见金属门扇和车行门控。模型表示入口关系和示意开启姿态，非当前通行安排。'});const resource=Y.CAMPUS.features.find(
f=>f.properties.id==='way/240832252');if(resource){const p=resource.properties,u=-9.05,r=Math.atan2(7.606,222.494),x=164.069+u*Math.cos(r),z=740.678-u*Math.sin(
r);p.aliases=[...new Set([...(p.aliases||[]),'南门驿站','资源西配楼'])];p.architecture={...p.architecture,summary:'西端一层配楼为南门驿站；向东为主楼及低连接'};p.scopeNote=
'南门驿站设于楼组最西端的一层西配楼，南侧面向校外、北侧面向校内。沿街建筑承担校园边界，楼前不再附加连续校园围栏。主楼高度、未见细部和精确门前配准仍为参考拟合。';p.frontObservation46={target:[x,2.15,z+.65],bounds:[x-3.1,0,z-1.1,x+3.1,4.5,z+
2.5],yaw:r,elevation:.16};}
const prevGate=Y.Gates33.render;function render(b,f){if(f.properties.id==='node/380721886'){const old=[b.origin,b.rotation,b.id,b.anim];b.origin=[westPoint[0],
.12,westPoint[1]];b.rotation=-Math.PI/2;b.id=f.properties.pickId;b.anim=0;try{for(const side of [-1,1]){b.box(side*4.9,1.22,0,.16,2.44,.16,'#3d4f44',29);b.local(
side*4.9,0,0,side*Math.PI/2,()=>{for(const y of [.24,2.3])b.box(side*1.9,y,0,3.8,.075,.075,'#3d4f44',29);for(let j=0;j<=19;j++)b.box(side*j*.2,1.27,0,.035,2.06,
.04,'#3d4f44',29);});}
b.box(0,.32,-3,.75,.64,3.2,'#abae9f',10);b.box(0,1.05,-3,.42,1.45,.45,'#aea48a',29);b.beam([0,1.72,-3],[2.5,3.8,-3],.075,'#e0ded0',29);}finally{[b.origin,b.rotation,
b.id,b.anim]=old;}
return {profile:'west-side-vehicle-gate-street2023',currentAccessVerified:false};}
if(f.properties.id!==gateId)return prevGate(b,f);const old=[b.origin,b.rotation,b.id,b.anim];b.origin=[point[0],.12,point[1]];b.rotation=rotation;b.id=f.properties.pickId;
b.anim=0;try{for(const side of [-1,1]){const x=side*2.45;for(const e of [-.5,.5])b.box(x+e,1.22,0,.07,2.44,.09,'#40584d',29);for(const y of [.18,2.38])b.box(x,y,
0,1.05,.07,.09,'#40584d',29);b.box(x,1.28,.01,.92,1.96,.035,'#b4b9b1',29);for(let i=1;i<8;i++)b.box(x-.46+i*.115,1.28,.036,.015,1.96,.018,'#969f96',29);}
for(const x of [-1.9,.6])b.box(x,.57,0,.07,1.14,.07,'#c5cac2',29);for(const y of [.22,1.08])b.box(-.65,y,0,2.5,.055,.065,'#c5cac2',29);for(let i=1;i<10;i++)b.box(
-1.9+i*.25,.65,0,.032,.86,.035,'#c5cac2',29);}finally{[b.origin,b.rotation,b.id,b.anim]=old;}
return {profile:'resource-checkpoint-street2023',currentAccessVerified:false};}
function rubbleMeshes(variant){let seed=1777+variant*107;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};const meshes=
Array.from({length:4},()=>new G.Geometry()),sites=[],W=2.4,H=2.03;for(let row=0;row<7;row++)for(let col=0;col<8;col++)sites.push([(col+.5+(random()-.5)*.75)*W/8,
(row+.5+(random()-.5)*.75)*H/7]);const clip=(poly,nx,ny,lim)=>K.polyClipFn(poly,a=>lim-(a[0]*nx+a[1]*ny));for(const side of [-1,1])for(let i=0;i<sites.length;i++){
const center=sites[i];let shape=[[.008,.01],[W-.008,.01],[W-.008,H-.01],[.008,H-.01]];for(let j=0;j<sites.length;j++){if(i===j)continue;const p=sites[j],nx=p[0]-
center[0],ny=p[1]-center[1];if(Math.hypot(nx,ny)>1)continue;shape=clip(shape,nx,ny,(p[0]*p[0]+p[1]*p[1]-center[0]*center[0]-center[1]*center[1])/2-.009*Math.hypot(
nx,ny));}
if(shape.length<3)continue;const cx=shape.reduce((s,p)=>s+p[0],0)/shape.length,cy=shape.reduce((s,p)=>s+p[1],0)/shape.length,outline=[];for(let j=0;j<shape.length;
j++){const a=shape[j],c=shape[(j+1)%shape.length],t=.08+random()*.12;outline.push([a[0]+(c[0]-a[0])*t,a[1]+(c[1]-a[1])*t]);const mx=(a[0]+c[0])/2,my=(a[1]+c[1])/
2;outline.push([mx+(cx-mx)*.03,my+(cy-my)*.03]);}
const g=meshes[Math.floor(random()*4)],crown=[cx-W/2,cy,side*(.221+random()*.015)],rim=outline.map(p=>[p[0]-W/2,p[1],side*.212]);for(let j=0;j<rim.length;j++){
const k=(j+1)%rim.length;g.tri(crown,...(side>0?[rim[j],rim[k]]:[rim[k],rim[j]]));}}
return meshes;}
function rubble(b,len,s){b.box(0,1.01,0,len,2.02,.42,'#9d9e94',10);b.box(0,2.09,0,len,.14,.55,'#a2a69b',10);const variant=Math.abs(Math.floor((s.a[0]+s.a[1])/
2.4))%4,key='perimeter335-rubble-'+variant;if(!b.cache[key+'-0']){const gs=rubbleMeshes(variant);for(let i=0;i<4;i++)b.geo(key+'-'+i,()=>gs[i]);}
for(let i=0;i<4;i++)b.mesh(key+'-'+i,b.cache[key+'-'+i],0,0,0,len/2.4,1,1,['#ada995','#b8b09a','#9d9e91','#bbb8a8'][i],21);}
function planConnections(D,runs){const ends=runs.filter(s=>s.campus).flatMap(s=>[s.a,s.c]),links=[];const nearest=(target,accept)=>ends.filter(accept).sort((a,c)=>
Math.hypot(a[0]-target[0],a[1]-target[1])-Math.hypot(c[0]-target[0],c[1]-target[1]))[0];const join=(name,c,accept,st)=>{const a=nearest(c,accept);if(a&&Math.hypot(
a[0]-c[0],a[1]-c[1])<15)links.push({name,a,c,style:st});};join('south-west',[110.541,741.262],p=>p[1]>740&&p[0]<110.541,'masonry');links.push({name:'south-east',
a:[140.641,741.262],c:[148.078,741.225],style:'masonry'});const at=x=>[point[0]+x*Math.cos(rotation),point[1]-x*Math.sin(rotation)];join('resource-east',at(2.95),
p=>p[1]>735&&p[0]>392.6,'screen');links.push({name:'resource-building-return',a:[386.563,733.072],c:at(-2.95),style:'screen'});join('west-side-left',[westPoint[
0],westPoint[1]-4.9],p=>p[0]<-440&&p[1]<westPoint[1]-4.9,'rubble');join('west-side-right',[westPoint[0],westPoint[1]+4.9],p=>p[0]<-440&&p[1]>westPoint[1]+4.9,
'rubble');return links;}
function masonry(b,len){b.box(0,.14,0,len,.28,.52,'#969a91',10);b.box(0,1.04,0,len,1.8,.40,'#b7b7ad',24);b.box(0,1.99,0,len,.20,.43,'#7a8179',18);b.box(0,2.13,0,
len,.08,.52,'#8f958b',10);}
function renderConnections(b,D,runs){const old=[b.origin,b.rotation,b.id,b.anim];b.origin=[0,0,0];b.rotation=0;b.id=0;b.anim=0;try{for(const s of planConnections(
D,runs)){const len=Math.hypot(s.c[0]-s.a[0],s.c[1]-s.a[1]),r=Math.atan2(-(s.c[1]-s.a[1]),s.c[0]-s.a[0]);b.local((s.a[0]+s.c[0])/2,.16,(s.a[1]+s.c[1])/2,r,()=>{
if(s.style==='rubble')return rubble(b,len,s);if(s.style==='masonry')return masonry(b,len);const n=Math.ceil(len/1.2),w=len/n;for(let i=0;i<=n;i++)b.box(-len/2+i*
w,1.2,0,.07,2.4,.09,'#40584d',29);for(const y of [.18,2.36])b.box(0,y,0,len,.07,.09,'#40584d',29);for(let i=0;i<n;i++)b.box(-len/2+(i+.5)*w,1.27,0,w-.06,1.95,
.035,'#b4b9b1',29);});}}finally{[b.origin,b.rotation,b.id,b.anim]=old;}}
Y.Gates33.render=render;Y.Perimeter335={style,clearance,gateId,point,render,rubble,rubbleMeshes,planConnections,renderConnections,masonry};})();
// --- perimeter336-north ---
(function perimeter336North(){if(Y.Perimeter336North)return;const campusId='way/1330709889',iron='#394c43';const small=[256.98863924520197,-422.8303988802362],
northEast=[421.7838531918162,-428.93729521693496],langrun=[182.48234537693372,-553.6401184050657];const smallRotation=Math.atan2(1.69882752641945,
6.4394481403424);const oldNorth=[[-479.021,-427.982],[-269.116,-465.334],[-242.35,-471.908],[-227.755,-481.468],[-206.028,-506.606],[-179.792,-538.961],[-
132.991,-596.688],[-102.066,-618.407],[-63.515,-639.259],[-16.09,-652.194],[117.832,-688.702],[143.128,-692.256],[156.229,-692.555],[170.628,-692.877],[188.76,-
559.07],[231.906,-564.366],[250.822,-417.912],[421.562,-433.257]];const wall=[[-480.319632442,-429.836674496],[-446.679067156,-435.044191553],[-394.531493755,-
446.425225635],[-284.625315879,-462.991569877],[-246.185055827,-472.762604016],[-226.567798031,-486.031224238],[-185.650827155,-535.219498365],[-137.70512177,-
593.823496298],[-115.918606908,-610.945012936],[-79.109559846,-633.618253515],[-63.514822042,-639.258805041],[-16.090079969,-652.194321826],[88.452737917,-
680.696872545],[117.83165251,-688.702458469],[143.128264434,-692.255561792],[156.229210651,-692.555354885],[175.812306919,-567.41949723],[178.750198379,-
553.429152895],langrun,[197.692765984,-555.705359711]];const foreignRail=[[197.692765984,-555.705359711],[237.226194952,-559.935773355],[249.959904736,-
452.243432326],[253.879940143,-421.986536841],[260.319388283,-423.685364368]];const hospitalRail=[[260.319388283,-423.685364368],[417.189127595,-438.219777648]];
const openings=[{id:'node/10768889221',point:langrun,radius:1.1},{id:'node/10080038172',point:small,radius:3},{id:'node/10709402503',point:northEast,radius:4.5}];
const lines=[{source:'way/1101490170',style:'rubble',height:2.1,points:wall},{source:'way/1101490171',style:'north-rail',height:1.8,points:foreignRail},{source:
'way/638620294',style:'north-rail',height:1.8,points:hospitalRail}];const originalNorth=s=>s.campus&&s.source===campusId&&oldNorth.slice(1).some((c,i)=>F.distSegment(
s.a,oldNorth[i],c)<.002&&F.distSegment(s.c,oldNorth[i],c)<.002);function clipped(a,c){const dx=c[0]-a[0],dz=c[1]-a[1],L=dx*dx+dz*dz,cuts=[0,1];if(L<1e-14)return [
];for(const g of openings){const x=a[0]-g.point[0],z=a[1]-g.point[1],B=2*(x*dx+z*dz),C=x*x+z*z-g.radius*g.radius,d=B*B-4*L*C;if(d<=0)continue;for(const t of [(-
B-Math.sqrt(d))/(2*L),(-B+Math.sqrt(d))/(2*L)])if(t>0&&t<1)cuts.push(t);}
cuts.sort((x,y)=>x-y);const at=t=>[a[0]+dx*t,a[1]+dz*t],out=[];for(let i=1;i<cuts.length;i++){if(cuts[i]-cuts[i-1]<1e-10)continue;const p=at((cuts[i]+cuts[i-1])/
2);if(openings.some(g=>Math.hypot(p[0]-g.point[0],p[1]-g.point[1])<g.radius-1e-8))continue;out.push([at(cuts[i-1]),at(cuts[i])]);}
return out;}
const append=(out,a,c,line)=>{for(const [start,end]of clipped(a,c)){const n=Math.max(1,Math.ceil(Math.hypot(end[0]-start[0],end[1]-start[1])/2.4)),at=t=>start.map(
(v,i)=>v+(end[i]-v)*t);for(let j=0;j<n;j++)out.push({a:at(j/n),c:at((j+1)/n),height:line.height,mesh:false,source:line.source,pickId:0,campus:true,style:line.style,
north336:true});}};function replaceRuns(runs,D){if(!D.features.some(f=>f.properties.id===campusId&&f.properties.kind==='boundary'))return runs;const keep=runs.filter(
s=>!s.north336&&!originalNorth(s)),out=keep.slice();for(const line of lines)for(let i=1;i<line.points.length;i++)append(out,line.points[i-1],line.points[i],line);
append(out,oldNorth[0],wall[0],{source:'north336-west-join',style:'rubble',height:2.1});append(out,hospitalRail[1],[northEast[0],northEast[1]-4.5],{source:
'north336-ne-return',style:'north-rail',height:1.8});const south=[northEast[0],northEast[1]+4.5],near=keep.filter(s=>s.campus).flatMap(s=>[s.a,s.c]).filter(p=>p[
0]>419&&p[0]<431&&p[1]>=south[1]&&p[1]<-408).sort((a,c)=>Math.hypot(a[0]-south[0],a[1]-south[1])-Math.hypot(c[0]-south[0],c[1]-south[1]))[0];if(near)append(out,
south,near,{source:'north336-ne-south-join',style:'north-rail',height:1.8});return out;}
const railPanel=()=>K.mergeBuilder(q=>{q.box(0,.20,0,2.28,.045,.05,iron,29);q.box(0,1.60,0,1.94,.052,.065,iron,29);for(const side of [-1,1])q.beam([side*.97,
1.60,0],[side*1.14,1.77,0],.025,iron,29);for(let j=0;j<13;j++)q.box(-1.08+j*.18,.895,0,.022,1.39,.027,iron,29);for(let j=0;j<6;j++){const x=-.9+j*.36,r=.057;for(
const side of [-1,1])q.box(x+side*r,1.16,.02,.013,.87,.016,iron,29);for(let k=0;k<10;k++){const a=Math.PI+k*Math.PI/10,c=a+Math.PI/10;q.beam([x+r*Math.cos(a),
.725+r*Math.sin(a),.02],[x+r*Math.cos(c),.725+r*Math.sin(c),.02],.008,iron,29);}}});const railPost=()=>K.mergeBuilder(q=>{q.box(0,.94,0,.095,1.88,.095,iron,29);
q.box(0,1.88,0,.15,.075,.15,iron,29);q.box(0,.10,0,.16,.20,.16,iron,29);});function renderRail(b,len,s){const h=(s?.height||1.8)/1.8;b.box(0,.10,0,len,.20,.26,
'#92998c',10);b.mesh('north336-rail-panel',b.geo('north336-rail-panel',railPanel),0,0,0,len/2.4,h,1,iron,29);const post=b.geo('north336-rail-post',railPost);for(
const x of [-len/2,len/2])b.mesh('north336-rail-post',post,x,0,0,1,h,1,iron,29);}
function archShell(){const g=new G.Geometry(),h=x=>2.63+.34*Math.cos(x/1.15*Math.PI/2),N=24;for(let i=0;i<N;i++){const a=-1.15+i*2.3/N,c=a+2.3/N,ya=h(a),yc=h(c);
g.quad([a,ya,-1.20],[a,ya,1.20],[c,yc,1.20],[c,yc,-1.20]);g.quad([c,yc-.035,-1.20],[c,yc-.035,1.20],[a,ya-.035,1.20],[a,ya-.035,-1.20]);for(const z of [-1.20,
1.20]){const p=[[a,ya,z],[c,yc,z],[c,yc-.035,z],[a,ya-.035,z]];if(z>0)p.reverse();g.quad(...p);}}
return g;}
const archFrame=()=>K.mergeBuilder(q=>{const h=x=>2.63+.34*Math.cos(x/1.15*Math.PI/2);for(const x of [-1.15,1.15])for(const z of [-1.12,1.12])q.box(x,1.305,z,
.072,2.71,.072,iron,29);for(const z of [-1.20,0,1.20])for(let i=0;i<24;i++){const a=-1.15+i*2.3/24,c=a+2.3/24;q.beam([a,h(a)+.014,z],[c,h(c)+.014,z],.027,iron,
29);}
for(const x of [-1.15,-.58,0,.58,1.15])q.box(x,h(x)+.014,0,.048,.048,2.46,iron,29);});function screen(b,x,w,h=2.35){for(const e of [-1,1])b.box(x+e*w/2,h/2,0,
.075,h,.075,iron,29);for(const y of [.18,h-.10])b.box(x,y,0,w,.055,.06,iron,29);for(let i=1,n=Math.ceil(w/.15);i<n;i++)b.box(x-w/2+w*i/n,h/2,0,.025,h-.20,.032,
iron,29);}
function smallGate(b){b.mesh('north336-small-arch-shell',b.geo('north336-small-arch-shell',archShell),-1.8,0,0,1,1,1,'#a4b3b3',28);b.mesh(
'north336-small-arch-frame',b.geo('north336-small-arch-frame',archFrame),-1.8,0,0,1,1,1,iron,29);for(const x of [-2.68,-.92]){b.box(x,.51,0,.28,1.02,1.24,
'#adb8b4',29);b.box(x,1.04,-.12,.22,.075,.36,'#4b5856',28);}
screen(b,-2.98,.12);screen(b,2.98,.12);for(const x of [-.48,2.90])b.box(x,.57,0,.07,1.14,.075,'#c5cac3',29);for(const y of [.21,1.03])b.box(1.21,y,0,3.38,.055,
.065,'#c5cac3',29);for(let i=1;i<13;i++)b.box(-.48+i*3.38/13,.62,0,.025,.80,.033,'#c5cac3',29);}
function northEastGate(b){const silver='#b3bbb3';for(const x of [-4.5,4.5])b.box(x,.61,0,.19,1.22,.24,silver,29);for(const side of [-1,1]){b.box(side*2.60,1.04,
0,3.55,.085,.075,'#deded1',29);for(let i=0;i<4;i++)b.box(side*(1.13+i*.75),1.04,.043,.28,.086,.018,'#a16a59',29);}
for(const z of [-2.6,-1.0,.6])b.box(0,.48,z,.05,.96,.05,silver,29);for(const y of [.20,.86])b.box(0,y,-1,.05,.05,3.2,silver,29);for(let z=-2.4;z<.6;z+=.23)b.box(
0,.53,z,.025,.63,.025,silver,29);b.box(5.45,.41,-.85,1.32,.82,1.65,'#b3b5a5',29);for(const x of [4.79,6.11])for(const z of [-1.675,-.025])b.box(x,1.14,z,.055,
2.28,.055,silver,29);for(const z of [-1.66,-.04])b.box(5.45,1.55,z,1.23,1.34,.025,'#738781',28);for(const x of [4.8,6.10])b.box(x,1.55,-.85,.025,1.34,1.55,
'#738781',28);b.box(5.45,2.28,-.85,1.48,.10,1.81,'#cacbc0',29);}
const specs=[{id:'node/10080038172',pickId:1336,point:small,rotation:smallRotation,name:'小东门',height:3.1,width:6,summary:'医院西端与经济学院之间的入口；2024深色金属框、弧形雨棚和低门控。',
limits:'点位来自地图，门廊按2024官方图拟合；2026报道确认东侧闸机和道路再次改造，其精确位置、数量和快递柜区尚未据图定位。尺寸非实测，当前通行规则未核。',references:[{title:'总务部2024小东门改造记录',url:
'https://zwb.pku.edu.cn/zwdt/xwdt/50120zwb383579.htm'},{title:'2026东侧闸机与快递外卖区调整',url:'https://news.pku.edu.cn/info/7921/3209371.htm'}]},{id:'node/10709402503',
pickId:1337,point:northEast,rotation:Math.PI/2,name:'东北侧通道（地图门点）',height:2.5,width:9,summary:'医院与博雅、科技园相关楼群之间接近道路的车行门控；与小东门分别表示。',limits:
'源地图未命名。低道杆、分隔栏与北侧小岗亭按2023注册街景拟合；不据此认定为校医院便民通道或公开校门，尺寸及当前通行规则未核。',references:[{title:'2023西向注册街景',url:
'https://mapsv0.bdimg.com/?qt=pr3d&fovy=40&quality=100&width=1024&height=768&panoid=0900220012230110131741490AP&heading=266.3&pitch=0'}]}];for(const s of specs){
if(Y.CAMPUS.features.some(f=>f.properties.id===s.id))continue;if(Y.CAMPUS.features.some(f=>f.properties.pickId===s.pickId))throw Error(
'Reserved north gate pick ID is already used: '+s.pickId);const p=s.point;Y.CAMPUS.features.push({type:'Feature',geometry:{type:'Point',coordinates:p.slice()},
properties:{id:s.id,pickId:s.pickId,kind:'gate',name:s.name,label:s.name,category:'校门',tags:{barrier:s.id==='node/10080038172'?'border_control':'gate',...(s.id===
'node/10080038172'?{name:'小东门'}:{})},source:'OpenStreetMap / registered photographs',url:'https://www.openstreetmap.org/'+s.id,centre:p.slice(),bounds:[...p,...
p],height:s.height,width:s.width,displayRadius:12,rotation:s.rotation,gate33:true,reviewed:false,confidence:'coordinate-reference-not-survey',heightSource:
'定向影像比例拟合，非实测',architecture:{summary:s.summary,limits:s.limits},scopeNote:s.limits,references:s.references,frontObservation46:{target:[p[0],1.45,p[1]],bounds:s.id===
'node/10080038172'?[253.7,.02,-424.9,260.3,3.2,-420.7]:[p[0]-6,.02,p[1]-7,p[0]+6,3.2,p[1]+7],yaw:s.id==='node/10080038172'?Math.PI+.06:s.rotation,elevation:.15}
}});}
const previous=Y.Gates33.render;function render(b,f){const s=specs.find(s=>s.id===f.properties.id);if(!s)return previous.call(this,b,f);const old=[b.origin,b.rotation,
b.id,b.anim],p=f.geometry.coordinates;b.origin=[p[0],.12,p[1]];b.rotation=s.rotation;b.id=f.properties.pickId;b.anim=0;try{if(s.id==='node/10080038172')smallGate(
b);else northEastGate(b);}finally{[b.origin,b.rotation,b.id,b.anim]=old;}
return {profile:s.id==='node/10080038172'?'small-east-official2024-outline':'northeast-vehicle-control-street2023',currentAccessVerified:false,
east2026PlacementVerified:false};}
Y.Gates33.render=render;Y.Perimeter336North={replaceRuns,renderRail,lines,openings,render};})();
// --- science-link35-data ---
Y.SCIENCE_LINK35={source:'relation/14962080',excluded:['relation/14962081','relation/11975585','relation/13059307','way/444991873'],originalArea:10255.2832935,
renderArea:3625.367623,geometry:{type:'MultiPolygon',coordinates:[[[[339.378,228.009],[332.281,235.082],[318.881,235.571],[320.555,265.661],[348.695,263.907],[
350.13,292.176],[350.95,308.265],[366.844,307.466],[366.417,298.76],[360.285,299.06],[357.868,250.449],[369.781,249.861],[369.414,242.466],[401.97,240.867],[
400.715,213.786],[356.305,215.74],[355.997,208.712],[348.337,209.045],[347.858,198.396],[345.091,198.53],[337.823,205.769],[339.378,228.009]]],[[[412.765,
307.554],[395.206,308.409],[395.625,316.881],[405.711,316.382],[413.192,316.015],[412.765,307.554]]]]},note:
'Rendering-only difference. Raw map features and positions are unchanged.'};
// --- research1-details ---
(function research1Details(){const ID='relation/11823277',feature=Y.CAMPUS.features.find(f=>f.properties.id===ID);feature.properties.scopeNote=
'内院主楼门面依据使用者标注与2025年校方门照拟合：玻璃门、实体雨篷、短阶和坡道。精确门轴、尺寸及其他立面入口未核准；北侧低翼保留独立门窗。';feature.properties.architecture.summary='灰砖楼群 · 内院玻璃门、雨篷与坡道 · 北侧低翼';feature.properties.frontObservation46=
{target:[-275.5,3.4,354.4],bounds:[-284,0,347,-266,8,357],yaw:Math.PI-.0595,elevation:.18};const H={floor:.54,wall:3.92,eave:4.12,ridge:5.55};const doors=[{u:
6.1,w:1.05,type:'panel'},{u:17.0,w:2.20,type:'double-panel'},{u:25.0,w:1.05,type:'glazed'}];const windows=[1.8,3.9,8.4,11.6,13.9,20.4,22.7,27.0];const frame=f=>
{const ring=f.geometry.coordinates[1][0],a=ring[3],c=ring[2],w=Math.hypot(c[0]-a[0],c[1]-a[1]),r=Math.atan2(a[1]-c[1],c[0]-a[0]);return {ring,a,c,w,r,point:(u,z)=>
[a[0]+u*Math.cos(r)+z*Math.sin(r),a[1]-u*Math.sin(r)+z*Math.cos(r)]};};const ENTRY={a:[-292.843,355.786],c:[-246.879,353.049],u:20.72,w:6.2,bottom:.54,top:3.72};
ENTRY.len=Math.hypot(ENTRY.c[0]-ENTRY.a[0],ENTRY.c[1]-ENTRY.a[1]);ENTRY.ux=(ENTRY.c[0]-ENTRY.a[0])/ENTRY.len;ENTRY.uz=(ENTRY.c[1]-ENTRY.a[1])/ENTRY.len;ENTRY.r=
Math.atan2(ENTRY.uz,-ENTRY.ux);const entryCoord=p=>{const x=p[0]-ENTRY.a[0],z=p[2]-ENTRY.a[1];return [x*ENTRY.ux+z*ENTRY.uz,p[1],x*ENTRY.uz-z*ENTRY.ux];};
function cutEntry(g){const out=new G.Geometry(),lo=ENTRY.u-ENTRY.w/2,hi=ENTRY.u+ENTRY.w/2;const sides=[v=>entryCoord(v)[0]-lo,v=>hi-entryCoord(v)[0],v=>v[1]-.30,
v=>ENTRY.top-v[1],v=>entryCoord(v)[2]+.42,v=>.42-entryCoord(v)[2]];const split=(p,side,inside)=>K.polyClipFn(p,v=>inside?side(v):-side(v));for(let i=0;i<g.v.length;
i+=24){let carry=[0,8,16].map(j=>g.v.slice(i+j,i+j+8)),pieces=[];if(sides.some(side=>carry.every(v=>side(v)<-1e-7))){out.v.push(...g.v.slice(i,i+24));continue;}
for(const side of sides){if(carry.length<3)break;const p=split(carry,side,false);if(p.length>=3)pieces.push(p);carry=split(carry,side,true);}
for(const p of pieces)for(let j=1;j<p.length-1;j++)out.v.push(...p[0],...p[j],...p[j+1]);}
return out;}
function courtyardEntry(b){const x=ENTRY.a[0]+ENTRY.ux*ENTRY.u,z=ENTRY.a[1]+ENTRY.uz*ENTRY.u;K.withProp(b.e,'add',old=>function (k,...args){return old.call(this,
'research1-main-entry338-'+k,...args);},()=>{b.local(x,0,z,ENTRY.r,()=>{const half=ENTRY.w/2,fr='#465653',gl='#587479',st='#c8c9bb';b.box(3.35,.025,2.30,15.10,
.04,5.0,'#b5b6aa',7);for(const side of [-1,1])b.box(side*(half+.11),(ENTRY.top+.30)/2,-.24,.22,ENTRY.top-.30,.48,'#9a9c92',30);b.box(0,ENTRY.top+.11,-.24,ENTRY.w+
.44,.22,.48,'#9a9c92',30);b.box(0,.315,-.31,ENTRY.w,.45,.62,st,21);const step=ENTRY.w/6,glassZ=-.19;for(let i=0;i<6;i++){const cx=-half+(i+.5)*step;b.box(cx,
1.835,glassZ,step-.075,2.59,.035,gl,5);b.box(cx,3.405,glassZ,step-.075,.555,.035,gl,5);}
for(let i=0;i<=6;i++)b.box(-half+i*step,2.13,-.105,.07,3.18,.16,fr,9);for(const y of [.575,3.10,3.685])b.box(0,y,-.105,ENTRY.w,.07,.16,fr,9);for(const cx of [-
1.5*step,-.5*step,.5*step,1.5*step]){const hx=cx+(cx<0?1:-1)*(step*.5-.12);b.beam([hx,1.32,.015],[hx,1.82,.015],.017,'#bbc3bd',9);for(const y of [1.37,1.77])b.beam(
[hx,y,-.17],[hx,y,.015],.013,'#bbc3bd',9);}
b.box(0,4.015,.73,8.10,.22,1.86,st,24);b.box(0,4.28,.73,7.72,.31,1.68,'#d5d5c9',24);b.box(0,3.82,1.48,7.54,.20,.26,'#e0e1d8',24);for(const side of [-1,1])b.box(
side*3.48,3.76,.63,.17,.32,1.72,'#dedfd5',24);b.box(0,.27,.525,7.08,.54,1.75,st,21);for(let i=0;i<2;i++){const h=.18*(2-i);b.box(0,h/2,1.57+i*.34,7.08,h,.34,st,
21);}
const ramp=new G.Geometry(),a=3.54,c=10.04,near=.02,far=1.40;ramp.quad([a,.54,near],[a,.54,far],[c,.06,far],[c,.06,near]);ramp.quad([a,0,far],[a,.54,far],[c,.06,
far],[c,0,far]);ramp.quad([c,0,near],[c,.06,near],[a,.54,near],[a,0,near]);ramp.quad([c,0,far],[c,.06,far],[c,.06,near],[c,0,near]);b.mesh('ramp',ramp,0,0,0,1,1,
1,st,21);for(const zz of [near+.08,far-.08]){for(let i=0;i<=4;i++){const xx=a+(c-a)*i/4,base=.54-.48*i/4;b.beam([xx,base,zz],[xx,base+.92,zz],.022,'#adb6ad',9);
}
for(const y of [.48,.92])b.beam([a,.54+y,zz],[c,.06+y,zz],.024,'#adb6ad',9);}});});}
function mainFacade(b,e,q){const north=e.a[0]===-292.843&&e.a[1]===355.786&&e.c[0]===-246.879;const west=e.a[0]===-246.879&&e.a[1]===353.049&&e.c[0]===-247.628;
if(!north&&!west)return false;const {body,floors,fh,count,stride,ww,r}=q;K.withProp(b.e,'add',old=>function (k,...args){return old.call(this,
'research1-main-courtyard-'+k,...args);},()=>{for(let k=0;k<=count;k++){const t=Math.max(.18,Math.min(e.len-.18,k*stride)),x=e.a[0]+e.ux*t,z=e.a[1]+e.uz*t;const lower=
north&&Math.abs(t-ENTRY.u)<ENTRY.w/2+.18?ENTRY.top:.30;b.local(x,0,z,r,()=>b.box(0,(body+lower)/2,.11,.36,body-lower,.22,'#9a9c92',30));}
for(let floor=0;floor<floors;floor++)for(let k=0;k<count;k++){const t=(k+.5)*stride,x=e.a[0]+e.ux*t+e.nx*.045,z=e.a[1]+e.uz*t+e.nz*.045;if(north&&floor===0&&
Math.abs(t-ENTRY.u)<ENTRY.w/2+ww/2)continue;const h=Math.min(2.75,fh*.72),y=.55+fh*(floor+.52),top=h/2,bottom=-h/2,trans=top-.48;b.local(x,y,z,r,()=>{b.box(0,0,
.028,ww-.10,h-.10,.035,'#587479',5);for(const u of [-ww/2,ww/2])b.box(u,0,.075,.065,h,.13,'#465653',9);for(const v of [bottom,top,trans])b.box(0,v,.075,ww,.065,
.13,'#465653',9);b.box(0,(bottom+trans)/2,.075,.055,trans-bottom,.13,'#465653',9);b.box(0,(trans+top)/2,.075,.055,top-trans,.13,'#465653',9);b.box(0,top+.10,.08,
ww+.16,.20,.22,'#d3d3c7',24);b.box(0,bottom-.055,.075,ww+.10,.11,.24,'#929b93',24);});}});return true;}
function render(b,f,add){const fr=frame(f),ring=fr.ring,low={type:'Polygon',coordinates:[ring]};A.footprint(b,{...f,geometry:{type:'MultiPolygon',coordinates:[f.geometry.coordinates[
0]]}},(key,g,...args)=>add(key,key.startsWith('v30-walls-4-')?cutEntry(g):g,...args),{palette:{wall:'#9a9c92',mat:30,frame:'#465653'},renderFacade:mainFacade});
b.id=f.properties.pickId;courtyardEntry(b);const col={brick:'#9a9c92',trim:'#d3d3c7',frame:'#465653',glass:'#557276',door:'#69736e',step:'#b4b7ac',roof:
'#aaa28d'};K.withProp(b.e,'add',old=>function (k,...args){return old.call(this,'research1-north-'+k,...args);},()=>{for(const [i,j]of [[0,1],[1,2],[3,0]]){const a=
ring[i],c=ring[j],len=Math.hypot(c[0]-a[0],c[1]-a[1]),r=Math.atan2(a[1]-c[1],c[0]-a[0]);b.local(a[0],0,a[1],r,()=>b.box(len/2,H.wall/2,0,len,H.wall,.22,col.brick,
30));}
const roofY=p=>H.eave+(H.ridge-H.eave)*Math.min(1,Math.min(...ring.slice(1).map((q,i)=>F.distSegment(p,ring[i],q)))/4.25);b.mesh('hip-roof',F.profiledSurface(
low,p=>roofY(p),.65),0,0,0,1,1,1,col.roof,19);for(let i=0;i<4;i++){const a=ring[i],c=ring[i+1],len=Math.hypot(c[0]-a[0],c[1]-a[1]),r=Math.atan2(a[1]-c[1],c[0]-a[
0]);b.local(a[0],0,a[1],r,()=>b.box(len/2,H.eave-.10,0,len+.18,.20,.60,col.trim,24));}
b.local(fr.a[0],0,fr.a[1],fr.r,()=>{const openings=[...windows.map(u=>({u,w:.98,bottom:1.02,top:3.46,type:'window'})),...doors.map(d=>({...d,bottom:H.floor,top:
3.46}))].sort((a,c)=>a.u-c.u);const wall=(a,c,lo,hi)=>{if(c>a&&hi>lo)b.box((a+c)/2,(lo+hi)/2,-.11,c-a,hi-lo,.22,col.brick,30);};let cursor=0;for(const q of openings){
const left=q.u-q.w/2,right=q.u+q.w/2,mid=(q.bottom+q.top)/2,height=q.top-q.bottom;wall(cursor,left,0,H.wall);wall(left,right,0,q.bottom);wall(left,right,q.top,H.wall);
cursor=right;for(const x of [left+.025,right-.025])b.box(x,mid,-.025,.05,height,.21,col.frame,9);b.box(q.u,q.top-.025,-.025,q.w,.05,.21,col.frame,9);b.box(q.u,q.top+
.085,.035,q.w+.12,.17,.30,col.trim,24);if(q.type==='window'){b.box(q.u,mid,-.13,q.w-.10,height-.10,.025,col.glass,5);b.box(q.u,mid,-.065,.045,height-.10,.06,col.frame,
9);b.box(q.u,q.bottom+.025,-.025,q.w,.05,.21,col.frame,9);b.box(q.u,q.bottom-.04,.02,q.w+.10,.08,.27,col.trim,24);}else {const leafTop=2.98,leafHeight=leafTop-H.floor,
leafCount=q.type==='double-panel'?2:1,leafWidth=q.w/leafCount;b.box(q.u,(leafTop+q.top)/2,-.105,q.w-.08,q.top-leafTop-.045,.07,col.door,24);b.box(q.u,leafTop,-
.035,q.w,.06,.17,col.frame,9);for(let n=0;n<leafCount;n++){const lx=left+(n+.5)*leafWidth,lw=leafWidth-.065;if(q.type==='glazed'){b.box(lx,(H.floor+leafTop)/2,-
.105,lw,leafHeight,.035,col.glass,5);for(const dx of [-lw/2,lw/2])b.box(lx+dx,(H.floor+leafTop)/2,-.065,.05,leafHeight,.07,col.frame,9);for(const y of [H.floor+
.04,1.50,leafTop-.04])b.box(lx,y,-.065,lw,.06,.07,col.frame,9);}else {b.box(lx,(H.floor+leafTop)/2,-.16,lw,leafHeight,.08,col.door,24);for(const dx of [-lw/2+
.025,0,lw/2-.025])b.box(lx+dx,(H.floor+leafTop)/2,-.075,.05,leafHeight,.09,col.door,24);for(let row=0;row<=4;row++)b.box(lx,H.floor+.03+row*.54,-.075,lw,.10,.09,
col.door,24);b.box(lx,leafTop-.07,-.075,lw,.14,.09,col.door,24);for(const dx of [-lw*.23,lw*.23])for(let row=0;row<4;row++){const yy=H.floor+.30+row*.54;b.box(
lx+dx,yy,-.105,lw*.35,.41,.024,'#59655f',24);for(const dy of [-.207,.207])b.box(lx+dx,yy+dy,-.065,lw*.36,.023,.035,'#808a81',24);for(const s of [-1,1])b.box(lx+
dx+s*lw*.18,yy,-.065,.023,.41,.035,'#808a81',24);}}
const hx=leafCount===2?lx+(n===0?1:-1)*(lw/2-.13):lx+lw/2-.13;b.beam([hx,1.36,.015],[hx,1.62,.015],.018,'#c3cac0',9);for(const y of [1.38,1.60])b.beam([hx,y,-
.07],[hx,y,.015],.014,'#c3cac0',9);}
for(let step=0;step<3;step++){const height=.18*(step+1),depth=1.82-step*.32;b.box(q.u,height/2,depth/2-.18,q.w+.96,height,depth,col.step,21);}
for(const s of [-1,1])b.box(q.u+s*(q.w/2+.55),.32,.60,.20,.64,1.56,col.trim,24);}}
wall(cursor,fr.w,0,H.wall);b.box(fr.w/2,.075,1.25,fr.w,.09,2.72,'#aaa99b',7);for(const x of [5.15,23.95]){b.beam([x,.18,.20],[x,3.78,.20],.038,col.trim,24);b.beam(
[x,3.78,.20],[x,4.01,-.05],.038,col.trim,24);}});});return {strategy:'research1-north-refined',sourceOutline:true,northWingFloors:1,mainWingMassPreserved:true,
mainCourtyardFacade:'photo-fitted',mainEntrancesVerified:false,mainEntrance338:{wallBasis:'user-located-courtyard-face',vocabulary:'official-photo-2025-06-19',
axis:'display-fit',dimensionsMeasured:false},entranceVerified:false,registration:'photo-and-plan-fit',unseenElevationsVerified:false,dimensionsMeasured:false};}
K.wrapRender(A,'render',f=>f.properties.id===ID,render);Y.Research1Details={id:ID,render,frame,H,doors,windows,mainFacade,ENTRY,entryCoord,cutEntry,
courtyardEntry};})();
// --- roof-tiles ---
(function roofTiles(){const clip=BK.clip;function render(b,q,{origin:O,rotation:R,key,color,eaveHigh=false,offset=.13}){const axis=q.axis,lo=Math.min(...q.p.map(
p=>p[axis])),hi=Math.max(...q.p.map(p=>p[axis])),across=1-axis,a=Math.min(...q.p.map(p=>p[across])),c=Math.max(...q.p.map(p=>p[across]));const eave=eaveHigh?hi:
lo,dir=eave===lo?1:-1,courses=Math.ceil((hi-lo)/.36),course=(hi-lo)/courses,radius=.075;const height=t=>{const p=[0,0];p[axis]=t;return q.y(p);};const deriv=t=>
(height(t+.0001)-height(t-.0001))/.0002;const roofPoly={type:'Polygon',coordinates:[[...q.p,q.p[0]]]};const inRoof=p=>F.inside(p,roofPoly)||q.p.some((a,i)=>F.distSegment(
p,a,q.p[(i+1)%q.p.length])<1e-7);function column(s,clipped,lod=0){const segs=lod===1?4:lod===2?2:8,long=lod?1:2,pans=lod===1?2:lod===2?1:4,g=new G.Geometry();
let rowStart,rowEnd;function patch(x0,x1,t0,t1,prof,normFn){let poly=clipped?q.p:[[s+x0,t0],[s+x1,t0],[s+x1,t1],[s+x0,t1]].map(p=>axis===1?p:[p[1],p[0]]);if(
clipped)for(const [ax,k,gr]of [[across,s+x0,true],[across,s+x1,false],[axis,Math.min(t0,t1),true],[axis,Math.max(t0,t1),false]])if(poly.length)poly=clip(poly,ax,
k,gr);if(poly.length<3)return;const point=p=>{const x=p[across]-s,t=p[axis],f=(t-rowStart)/(rowEnd-rowStart);return {p:axis===1?[x,height(t)+prof(x)+.008*(1-f),
t]:[t,height(t)+prof(x)+.008*(1-f),x],n:normFn(x,deriv(t)-.008/(rowEnd-rowStart))};};if(F.area([...poly,poly[0]])>0)poly.reverse();const v=poly.map(point);for(
let i=1;i<v.length-1;i++)g.tri(v[0].p,v[i].p,v[i+1].p,undefined,[v[0].n,v[i].n,v[i+1].n]);}
const norm=(dx,dt)=>M.norm(axis===1?[-dx,1,-dt]:[-dt,1,-dx]);for(let j=0;j<courses;j++){const t0=eave+dir*j*course,t1=eave+dir*(j+1)*course;rowStart=t0;rowEnd=
t1;for(let k=0;k<segs;k++){const x0=-radius*Math.cos(k*Math.PI/segs),x1=-radius*Math.cos((k+1)*Math.PI/segs);const shape=x=>.016+Math.sqrt(Math.max(0,radius*
radius-x*x)),nFn=(x,dt)=>norm(-x/Math.sqrt(Math.max(.0000001,radius*radius-x*x)),dt);for(let h=0;h<long;h++)patch(x0,x1,t0+(t1-t0)*h/long,t0+(t1-t0)*(h+1)/long,
shape,nFn);const rim=[];for(const [r,ang]of [[radius,k*Math.PI/segs],[radius,(k+1)*Math.PI/segs],[radius-.013,(k+1)*Math.PI/segs],[radius-.013,k*Math.PI/segs]]){
const x=-r*Math.cos(ang);rim.push({p:axis===1?[s+x,t0]:[t0,s+x],x,y:height(t0)+.024+r*Math.sin(ang)});}
if(!clipped||rim.every(v=>inRoof(v.p))){const v=rim.map(v=>axis===1?[v.x,v.y,t0]:[t0,v.y,v.x]);g.quad(...((axis===1?dir>0:dir<0)?v:v.reverse()));}}
for(let k=0;k<pans;k++){const x0=radius+(.31-2*radius)*k/pans,x1=radius+(.31-2*radius)*(k+1)/pans;patch(x0,x1,t0,t1,x=>.008+.008*Math.pow((x-.155)/.08,2),(x,dt)=>
norm(.016*(x-.155)/(.08*.08),dt));}}
for(let i=0;i<g.v.length;i+=8){g.v[i+6]=g.v[i];g.v[i+7]=g.v[i+2];}
if(!lod){g.qualityRole='roof';g.qualityMetric=.31;g.qualityLods=[column(s,clipped,1),column(s,clipped,2)];}
return g;}
const edgeTiles=new G.Geometry();edgeTiles.qualityRole='roof';edgeTiles.qualityMetric=.31;edgeTiles.qualityLods=[new G.Geometry(),new G.Geometry()];let shared=
null;b.local(O[0],0,O[1],R,()=>{for(let s=a+offset;s<c;s+=.31){const full=[lo,hi].every(t=>[-radius,.31-radius].every(x=>inRoof(axis===1?[s+x,t]:[t,s+x])));if(
full){if(!shared)shared=column(s,false);b.mesh(key+'-tile-column-'+q.name,shared,axis===1?s:0,0,axis===0?s:0,1,1,1,color,25);}else {const g=column(s,true);for(
let i=0;i<g.v.length;i+=8){const v=g.v.slice(i,i+8);v[axis===1?0:2]+=s;edgeTiles.v.push(...v);}
for(let l=0;l<2;l++)for(let i=0;i<g.qualityLods[l].v.length;i+=8){const v=g.qualityLods[l].v.slice(i,i+8);v[axis===1?0:2]+=s;edgeTiles.qualityLods[l].v.push(...
v);}}}
b.mesh(key+'-tile-hip-cuts-'+q.name,edgeTiles,0,0,0,1,1,1,color,25);});}
Y.RoofTiles={render};})();})(YY);
