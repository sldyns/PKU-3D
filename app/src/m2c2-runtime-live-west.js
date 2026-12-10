/* M2c2 Runtime Live-West: CORE & LIVE_REF modules loaded before dining-focus.js. */
(function (Y){'use strict';const M=Y.M,G=Y.Geo,K=Y.M2c2RuntimeKit;{const id=1347,centre=[-505.415545,-272.245439],width=4.23603,length=12.70237;const sourceId=
'697abb7a-6758-4369-be56-0fcf08e520ca',eave=3,ridge=3.8,overhang=.18;const road=Y.CAMPUS.features.find(f=>f.properties.id==='way/1150087265');const points=road.geometry.coordinates,
a=points[points.length-1],b=points[points.length-2];const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),s=dx/len,c=dz/len;const station=Math.max(0,Math.min(
len,(centre[0]-a[0])*s+(centre[1]-a[1])*c));const approach=[a[0]+s*station,a[1]+c*station];const world=(u,v)=>[centre[0]+u*c+v*s,centre[1]-u*s+v*c];const poly=
inset=>{const u=width/2-inset,v=length/2-inset;return {type:'Polygon',coordinates:[[world(-u,-v),world(-u,v),world(u,v),world(u,-v),world(-u,-v)]]};};const geometry=
poly(0),wallGeometry=poly(overhang),ring=geometry.coordinates[0];const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);const refs=[{title:'东亚建筑轮廓数据 · Shi 等',url:
'https://doi.org/10.5281/zenodo.8174931'},{title:'北京大学 · 蔚秀园园史',url:'https://news.pku.edu.cn/info/2901/819941.htm'}];const feature={type:'Feature',geometry,
properties:{id:'site/weixiu-east-range',pickId:id,sourceId,kind:'building',category:'园林',name:'蔚秀园东岸长屋',label:'蔚秀园东岸长屋',aliases:['蔚秀园长屋','东岸长屋'],centre,bounds:[
Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],height:ridge,displayRadius:9,walkApproach:{p:approach,yaw:Math.atan2(centre[0]-approach[0],
approach[1]-centre[1]),pitch:.05},routeApproach:a,localOrigin:{id:road.properties.pickId,label:'蔚秀园东岸园路南端',p:points[0]},summary:
'这座灰色双坡长屋在蔚秀园东岸，沿东岸园路从南向北走，经过长屋后到达园路北端。',scopeNote:'开放建筑面约长12.7米、宽4.2米。2020、2022、2025及2026年的影像均可见双坡屋盖。模型檐高3.0米、脊高3.8米，墙位按低层体量估计。单栋旧称和用途未查明。',heightSource:
'按低层体量估计，檐高3.0米、脊高3.8米',source:'East Asian Buildings，经 Overture Maps 2026-11-18 发布；北京大学园史',envelopeMetres:[length,width],footprintSource:
'东亚建筑开放数据（Overture Maps）',tags:{building:'yes'},publicReferences:refs,references:refs}};const existing=Y.CAMPUS.features.find(f=>f.properties.id===feature.properties.id);
if(!existing){if(Y.CAMPUS.features.some(f=>f.properties.pickId===id))throw Error('Weixiu east range picking identifier already in use');Y.CAMPUS={...Y.CAMPUS,
features:[...Y.CAMPUS.features,feature]};}
function emit(engine){const roof=new G.Geometry(),wall=new G.Geometry(),w=width/2,l=length/2,north=[0,ridge,-l],south=[0,ridge,l];roof.quad([-w,eave,-l],[-w,
eave,l],south,north);roof.quad(north,south,[w,eave,l],[w,eave,-l]);const u=w-overhang,v=l-overhang,top=eave+(ridge-eave)*overhang/w,corners=[[-u,-v],[-u,v],[u,v],
[u,-v]];for(let i=0;i<4;i++){const [x,z]=corners[i],[x1,z1]=corners[(i+1)%4];wall.quad([x,-.04,z],[x1,-.04,z1],[x1,top,z1],[x,top,z]);}
wall.tri([-u,top,v],[u,top,v],[0,ridge,v]);wall.tri([u,top,-v],[-u,top,-v],[0,ridge,-v]);const m=M.transform([centre[0],.08,centre[1]],[1,1,1],Math.atan2(s,c));
engine.add('weixiu-east-range-roof',roof,m,'#65635e',[2,id,0,.77]);engine.add('weixiu-east-range-envelope',wall,m,'#928c81',[1,id,0,.8]);}
Y.WeixiuEastRange={feature:existing||feature,wallGeometry,emit};}
{const north={source:814000,west:1.50,east:1.31,along:1.47,radius:.640};const middle={source:815247,west:1.84,east:1.40,along:1.76,radius:.667};const south={
source:815010,west:1.71,east:1.62,along:1.83,radius:.643};const eastern=new Map([[850456,north],[850517,north],[850467,middle],[850518,middle],[850468,middle],[
850519,middle],[850470,south]]);const profiles=new Map([...eastern,[850520,north],[850521,middle],[850522,middle]]);const entrancePit={id:850521,u:65.32,v:16.50,
halfU:.80,halfV:.96,rim:.065};const point=t=>t.id===entrancePit.id?Y.StudentCenterSouth46.world([entrancePit.u,entrancePit.v]):t.point;const smooth=t=>{t=Math.max(
0,Math.min(1,t));return t*t*(3-2*t);};function fit(type,profile,yaw){const stock=Y.Trees46.geometry(type,profile.source%6);const cos=Math.fround(Math.cos(yaw)),
sin=Math.fround(Math.sin(yaw));function bough(x,y,z){if(y<=.24)return [x,y,z];const shoulder=smooth((y-.24)/.39),east=cos*x+sin*z,along=-sin*x+cos*z;const dx=
east*shoulder*((east<0?profile.west:profile.east)-1),dz=along*shoulder*(profile.along-1);const drop=.135*shoulder*(1-smooth((y-.68)/.34))*smooth(Math.hypot(x,z)/
.26);return [x+cos*dx-sin*dz,y-drop,z+sin*dx+cos*dz];}
function wood(mesh){const v=new Float32Array(mesh.v);for(let i=0;i<v.length;i+=24){if(Math.max(v[i+1],v[i+9],v[i+17])<=.24)continue;const p=bough(v[i],v[i+1],v[
i+2]),q=bough(v[i+8],v[i+9],v[i+10]),r=bough(v[i+16],v[i+17],v[i+18]);const n=M.norm(M.cross(M.sub(q,p),M.sub(r,p)));v.set(p,i);v.set(q,i+8);v.set(r,i+16);for(
const k of [i,i+8,i+16])v.set(n,k+3);}
for(let i=0;i<v.length;i+=8)for(let k=3;k<6;k++)if(Math.abs(v[i+k])<1e-12)v[i+k]=0;return {v};}
function foliage(mesh){const v=new Float32Array(mesh.v),g=new G.Geometry();for(let i=0;i<v.length;i+=48){const x=(v[i]+v[i+16])/2,y=(v[i+1]+v[i+17])/2,z=(v[i+2]+
v[i+18])/2,p=bough(x,y,z);for(let j=i;j<i+48;j+=8)g.vertex([v[j]+p[0]-x,v[j+1]+p[1]-y,v[j+2]+p[2]-z],v.subarray(j+3,j+6),v.subarray(j+6,j+8));if(i%96||y>.95)continue;
const side=i%192?1:-1,turn=side*.57,cs=Math.cos(turn),sn=Math.sin(turn);const centre=[p[0]*.86-p[2]*.14*side,p[1]-.027,p[2]*.86+p[0]*.14*side];for(let j=i;j<i+
48;j+=8){const dx=v[j]-x,dz=v[j+2]-z,nx=v[j+3],nz=v[j+5];g.vertex([centre[0]+.88*(cs*dx+sn*dz),centre[1]+.88*(v[j+1]-y),centre[2]+.88*(cs*dz-sn*dx)],[cs*nx+sn*
nz,v[j+4],cs*nz-sn*nx],v.subarray(j+6,j+8));}}
return {v:new Float32Array(g.v)};}
for(const part of ['wood','shade','light']){const orig=stock[part],sculpt=part==='wood'?wood:foliage,mesh=sculpt(orig);mesh.qualityRole='tree';mesh.qualityLods=
orig.qualityLods.map(sculpt);stock[part]=mesh;}
return stock;}
function emit(engine,trees,elevation){const meshes=new Map();for(const t of trees){const profile=profiles.get(t.id);if(!profile)continue;const yaw=M.rng(Y.Trees46.seedOf(
profile.source))()*Math.PI*2;let g=meshes.get(profile);if(!g){g=fit(t.type,profile,yaw);meshes.set(profile,g);}
const [x,z]=point(t),m=M.transform([x,elevation(x,z),z],[t.height,t.height,t.height],yaw),key='site-wusi-'+t.type+'-'+profile.source%6+'-';engine.add(key+'wood',
g.wood,m,'#766f60',[6,t.id,0,0]);engine.add(key+'shade',g.shade,m,'#526b40',[45,t.id,1,0]);engine.add(key+'light',g.light,m,t.id%2?'#718548':'#647e49',[45,t.id,
1,0]);}}
Y.WusiCrowns={profiles,eastern,entrancePit,point,emit};}
{const sourceKey='footpaths-pond-ground-cut-6',key='footpaths-pond-yannan-south-brick',retainedKey='footpaths-pond-yannan-south-retained';const road=Y.CAMPUS.features.find(
f=>f.properties.pickId===465),[north,bend]=road.geometry.coordinates;const union=Y.CAMPUS.features.find(f=>f.properties.pickId===1339),endZ=union.properties.bounds[
1]-2.4;const length=Math.hypot(bend[0]-north[0],bend[1]-north[1]),ux=(north[0]-bend[0])/length,uz=(north[1]-bend[1])/length,reach=(endZ-bend[1])/uz;const station=
p=>(p[0]-bend[0])*ux+(p[2]-bend[1])*uz,across=p=>(p[0]-bend[0])*(-uz)+(p[2]-bend[1])*ux;const quad=Float32Array.from(G.ribbon(road.geometry.coordinates,road.properties.width,
.12).v.slice(0,48));const ribbon=id=>{const f=Y.CAMPUS.features.find(q=>q.properties.pickId===id);return Float32Array.from(G.ribbon(f.geometry.coordinates,f.properties.width,
.12).v);};const junction=(id,end,asphalt,keepInner=false)=>{const v=ribbon(id),i=end?v.length-48:0;return {span:v.slice(i,i+48),masks:asphalt.map(([rId,seg])=>{
const r=ribbon(rId),at=seg*48;return [0,8,16,40].map(k=>[r[at+k],r[at+k+2]]);}),keepInner};};const junctions=[junction(234,true,[[122,0],[446,3]],true),junction(
234,false,[[122,1],[122,2],[161,6]]),junction(465,true,[[77,7],[77,8]])];function outsideCap(a,b,inner){const side=([x,z])=>(b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-
a[0]),sign=Math.sign(side(inner));return point=>sign*side(point)<0;}
const [southRoad,eastRoad]=junctions[0].masks;const beyondSouthRoad=outsideCap(southRoad[0],southRoad[3],southRoad[1]),beyondEastRoad=outsideCap(eastRoad[1],
eastRoad[2],eastRoad[0]);const beyondNorthMouth=point=>beyondSouthRoad(point)&&beyondEastRoad(point);const signatures=new Map();for(const source of [quad,...
junctions.map(j=>j.span)]){const first=source[0],shapes=signatures.get(first)||[];shapes.push(source);signatures.set(first,shapes);}
const matches=(v,at,source,offset)=>[0,8,16].every(k=>[0,1,2].every(ax=>Math.abs(v[at+k+ax]-source[offset+k+ax])<=.0001));const float=new Float32Array(1),bits=
new Uint32Array(float.buffer);function nextFloat(x,dir){float[0]=x;if(x===0)return Math.sign(dir)*1.401298464324817e-45;bits[0]+=(x>0)===(dir>0)?1:-1;return float[
0];}
function packOutside(point,edges){const p=point.map(Math.fround);for(let pass=0;pass<4;pass++){let moved=false;for(const ring of edges){const d=ring.map(e=>(p[0]-
e.x)*e.nx+(p[1]-e.z)*e.nz),min=Math.min(...d);if(min<=0)continue;const e=ring[d.indexOf(min)],axis=Math.abs(e.nx)>=Math.abs(e.nz)?0:1;p[axis]=nextFloat(p[axis],
axis===0?-e.nx:-e.nz);moved=true;}
if(!moved)break;}
return p;}
function sharesEdge(poly,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),eps=1e-7;if(len<=eps)return false;const side=p=>((p[0]-a[0])*dz-(p[1]-a[1])*
dx)/len,along=p=>((p[0]-a[0])*dx+(p[1]-a[1])*dz)/len;return poly.some((p,i)=>{const q=poly[(i+1)%poly.length];if(Math.abs(side(p))>eps||Math.abs(side(q))>eps)return false;
const u=along(p),v=along(q);return Math.min(len,Math.max(u,v))-Math.max(0,Math.min(u,v))>eps;});}
function fromInnerEdge(parts,edge){const edges=[edge],kept=new Set();for(let i=0;i<edges.length;i++){const [a,b]=edges[i];for(const part of parts)if(!kept.has(
part)&&sharesEdge(part.p,a,b)){kept.add(part);part.p.forEach((q,j)=>edges.push([q,part.p[(j+1)%part.p.length]]));}}
return parts.filter(part=>kept.has(part));}
function emitJunctions(mesh){const outside=Y.WestGateRoad?.outside||K.polyOutside,face=Y.WestGateRoad?.face||K.polyFace;for(const {span,masks,keepInner}of junctions){
const edges=masks.map(ring=>{const side=Math.sign(ring.reduce((s,[x,z],i)=>{const q=ring[(i+1)%ring.length];return s+x*q[1]-z*q[0];},0));return ring.map(([x,z],
i)=>{const q=ring[(i+1)%ring.length],dx=q[0]-x,dz=q[1]-z,len=Math.hypot(dx,dz);return {x,z,nx:-side*dz/len,nz:side*dx/len};});});const clipped=[];for(const i of [
0,24]){const source=[0,8,16].map(k=>[span[i+k],span[i+k+2]]);let parts=[source];for(const mask of masks)parts=parts.flatMap(p=>outside(p,mask));for(const p of parts)clipped.push(
{p,source});}
const inner=[0,40].map(k=>[span[k],span[k+2]]);for(const {source,p}of keepInner?fromInnerEdge(clipped,inner):clipped){const start=mesh.v.length;face(mesh,p.map(
q=>packOutside(q,edges)));const [a,b,c]=source,ux=b[0]-a[0],uz=b[1]-a[1],vx=c[0]-a[0],vz=c[1]-a[1],det=ux*vz-uz*vx;for(let k=start;k<mesh.v.length;k+=8){const x=
mesh.v[k]-a[0],z=mesh.v[k+2]-a[1];mesh.v[k+6]=(x*vz-z*vx)/det+(ux*z-uz*x)/det;mesh.v[k+7]=(ux*z-uz*x)/det;}}}}
function part(v,offset,inside){const poly=[];for(let i=0;i<24;i+=8){const a=v.slice(offset+i,offset+i+8),b=v.slice(offset+(i+8)%24,offset+(i+8)%24+8),da=reach-
station(a),db=reach-station(b);if(inside?da>=0:da<=0)poly.push(a);if((da>0)!==(db>0)){const l=da<db?a:b,r=da<db?b:a,t=Math.min(da,db)/(Math.min(da,db)-Math.max(
da,db));poly.push(Array.from(l,(x,k)=>x+(r[k]-x)*t));}}
const out=[];for(let i=1;i+1<poly.length;i++)out.push(...poly[0],...poly[i],...poly[i+1]);return out;}
function fit(name,rows,g,spatial){if(name!==sourceKey||rows.length!==28||rows[20]!==7||rows[21]!==0)return null;const v=g.v,found=[];for(let i=0;i<v.length;i+=
24){const cand=signatures.get(Math.fround(v[i]));if(cand?.some(s=>matches(v,i,s,0)||matches(v,i,s,24)))found.push(i);}
if(!found.length)return null;if(found.length!==8)throw Error('Incomplete Yannan approach and junction quads');const updated=new Float32Array(v.length-24*found.length);
let start=0,write=0;for(const i of found){updated.set(v.subarray?v.subarray(start,i):v.slice(start,i),write);write+=i-start;start=i+24;}
updated.set(v.subarray?v.subarray(start):v.slice(start),write);const geometry={v:updated,detailWidth:g.detailWidth||0};return {geometry,data:rows,count:1,
spatial:spatial||Y.Visibility.prepare(rows,geometry),removedTriangles:found.map(i=>i/24)};}
function emit(engine){const brick=new G.Geometry(),kept=new G.Geometry();for(const offset of [0,24]){const orig=quad.slice(offset,offset+24);for(let i=0;i<3;i++){
orig[i*8+6]=i===0?0:1;orig[i*8+7]=i===2?1:0;}
kept.v.push(...part(orig,0,false));const v=part(orig,0,true);for(let i=0;i<v.length;i+=8){const p=v.slice(i,i+3);brick.vertex(p,v.slice(i+3,i+6),[3*station(p),3*
across(p)]);}}
emitJunctions(kept);engine.add(retainedKey,kept,M.identity(),'#cbc7b7',[7,0,0,0]);engine.add(key,brick,M.identity(),'#92938e',[55,465,0,0]);}
Y.YannanSouthPaving={sourceKey,key,retainedKey,fit,emit,beyondNorthMouth};}
{const seg=()=>Y.YannanPerimeter319.input.segments.find(c=>c.id==='south-east-mapped-adjusted-display').localXZ;function layout(){const road=Y.CAMPUS.features.find(
f=>f.properties.pickId===77),dorm=Y.CAMPUS.features.find(f=>f.properties.pickId===130);const [start,end]=seg(),line=road.geometry.coordinates,half=road.properties.width/
2;const edge=line.map((p,i)=>{const a=line[Math.max(0,i-1)],b=line[Math.min(line.length-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);return [p[0]+
half*dz/len,p[1]-half*dx/len];});const interp=(a,b,x)=>a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]);function kerb(x){const j=edge.findIndex((q,i)=>i+1<edge.length&&q[0]<=
x&&edge[i+1][0]>=x);if(j<0)throw Error('Yannan Road no longer spans the southern garden frontage');return interp(edge[j],edge[j+1],x);}
const first=start[0],last=end[0],seatOrigin=dorm.properties.bounds[0]+1.6;return {first,last,seatOrigin,kerb,span:x=>kerb(x)-interp(start,end,x)-.21,stations:[
first,first+1.8,...edge.map(p=>p[0]).filter(x=>x>first&&x<last),last-1.8,last].sort((a,b)=>a-b)};}
function approach(){const {seatOrigin,kerb}=layout(),x=seatOrigin+7.2,p=[x,kerb(x)-.64],t=[x+8.8,kerb(x+8.8)-3.5];return {p,yaw:Math.atan2(t[0]-p[0],p[1]-t[1]),
pitch:-.086};}
const title={w:129,h:44,xy:[110,35,108,35,108,32,115,33,115,36,110,36,12,41,8,42,8,38,9,37,8,37,8,35,6,35,6,32,13,30,10,30,12,29,9,43,10,32,12,25,9,27,10,24,9,
24,5,28,8,28,7,29,5,26,5,22,2,25,2,22,6,23,4,15,0,15,1,13,3,13,6,15,8,13,9,20,9,21,11,20,12,22,15,25,15,26,14,18,12,15,14,16,18,22,21,18,21,22,22,22,22,25,24,20,
22,18,25,18,32,19,27,14,32,14,33,13,35,15,34,21,32,21,27,25,32,26,30,29,28,29,24,31,26,30,25,31,24,27,21,28,21,29,19,29,20,32,21,32,21,34,23,34,23,33,28,33,29,
34,28,37,24,37,23,36,24,42,21,44,10,28,6,20,13,21,18,26,26,19,26,21,26,25,8,21,23,26,17,21,24,26,17,29,108,9,104,10,104,8,108,8,121,8,121,12,107,12,107,11,101,
19,100,19,100,12,99,12,100,6,102,20,103,20,103,25,108,22,107,22,107,19,106,19,105,15,110,20,110,24,111,24,110,27,113,23,112,26,112,23,115,19,113,18,114,18,118,
18,115,15,121,14,121,20,123,16,123,19,121,23,120,23,121,30,121,27,122,28,115,27,111,30,106,29,106,28,102,29,103,29,103,37,102,6,113,27,120,20,102,27,101,37,111,
29,108,26,24,10,19,8,21,6,24,6,19,11,11,11,10,8,11,8,12,5,14,5,15,10,12,10,35,6,28,8,34,2,35,3,36,6,35,9,32,11,28,11,33,9,3,8,2,8,2,2,3,1,6,3,6,9,9,8,9,10,6,11,
4,11,6,6,105,38,104,41,103,38,107,40,110,40,110,41,121,42,120,40,123,39,120,5,117,7,117,6,123,6,123,1,125,1,124,7,128,4,128,6,129,6,129,16,128,38,129,39,127,41,
121,43,108,43,108,42,128,16,120,41,57,33,56,35,56,34,53,31,53,34,52,33,55,31,62,30,61,30,61,27,61,24,65,24,59,27,54,22,53,24,52,22,51,19,50,22,50,19,53,10,54,6,
54,10,61,19,58,16,62,17,62,12,57,14,57,12,61,11,62,10,62,7,64,7,70,16,67,12,70,12,71,13,66,18,70,18,67,21,76,9,75,9,74,6,75,1,69,6,75,0,78,2,78,4,81,7,83,23,76,
23,80,25,73,26,68,27,72,29,69,29,65,28,67,29,67,32,80,33,78,31,80,31,81,33,76,33,79,36,68,36,68,42,64,44,65,27,58,25,51,7,62,15,66,13,61,35,57,22,53,21,66,16,70,
24,62,33,68,33,77,22,80,24,59,20,62,19,65,22],tri:[0,1,2,0,3,4,4,5,0,3,0,2,6,7,8,9,10,11,11,12,13,14,15,16,9,14,6,7,6,17,11,13,18,15,14,18,6,8,9,9,11,18,14,9,18,
19,20,21,20,22,21,23,24,25,24,23,26,27,28,29,28,27,30,31,32,33,33,34,31,35,36,37,38,39,40,19,41,42,21,40,19,43,44,45,46,47,48,48,49,50,51,52,53,54,55,56,56,57,
58,54,59,60,61,62,63,63,64,61,65,66,67,66,65,68,69,70,71,72,73,74,75,76,77,77,78,79,75,80,81,81,82,83,20,19,84,30,24,26,28,30,26,32,31,85,85,35,37,86,40,39,44,
43,39,87,48,50,88,51,53,54,56,58,59,54,58,62,61,89,66,68,90,80,77,79,24,30,91,35,85,31,43,86,39,69,50,92,55,54,88,89,61,90,92,68,69,77,80,75,91,30,85,86,43,93,
55,88,53,87,69,71,75,81,74,37,91,85,47,93,43,89,51,88,74,81,83,91,37,38,47,46,93,51,89,94,95,74,83,39,38,37,48,87,46,94,89,90,74,95,72,38,40,21,68,94,90,72,95,
71,42,84,19,68,92,94,84,42,95,69,87,50,87,95,42,95,87,71,96,97,98,98,99,96,96,100,101,96,102,103,97,96,103,102,96,101,104,105,106,106,107,108,106,109,104,109,
110,111,112,113,114,114,115,116,112,117,118,118,119,120,121,122,123,124,125,126,127,128,129,130,131,132,130,133,134,135,136,137,138,135,139,120,140,141,142,143,
144,145,106,108,117,114,116,122,121,146,127,130,147,130,134,147,136,135,138,111,141,148,142,144,149,109,106,145,117,112,114,125,124,121,130,127,131,146,139,150,
148,142,149,148,104,109,151,112,118,131,127,129,104,148,149,151,118,120,128,127,126,148,109,111,140,120,150,126,127,124,151,141,111,138,121,124,120,141,151,121,
138,146,150,120,146,139,146,138,152,153,154,154,155,152,153,152,156,157,158,159,159,160,161,159,162,163,163,157,159,162,159,161,164,165,166,166,167,164,164,168,
169,165,170,171,172,165,164,164,169,172,170,165,172,173,174,175,175,176,177,178,179,180,178,181,182,183,173,175,175,177,183,179,178,183,173,178,182,173,183,178,
184,185,186,185,184,187,187,188,189,190,191,192,193,194,195,196,197,198,199,200,201,201,202,203,204,205,206,189,207,208,185,187,209,194,193,196,196,198,200,201,
203,210,192,204,206,189,208,209,209,187,189,197,196,193,204,192,210,211,207,189,207,211,190,200,199,196,191,190,211,210,199,201,190,192,206,199,210,192,212,213,
214,215,216,217,216,215,218,219,220,221,221,222,223,222,221,224,225,226,227,228,229,230,231,232,233,234,235,236,237,238,239,237,240,241,241,242,243,244,245,246,
246,247,244,248,249,250,251,252,253,254,255,256,254,257,258,251,259,260,261,262,263,264,265,266,267,268,269,270,271,272,272,273,270,274,275,276,276,277,278,216,
218,214,214,218,212,279,221,223,280,222,224,229,228,227,232,231,281,238,237,282,283,241,243,245,244,283,255,254,253,259,251,258,223,264,279,265,264,263,271,270,
274,276,278,284,213,212,284,267,221,279,285,222,280,231,228,281,228,231,286,241,283,237,283,244,287,258,253,254,264,288,263,275,274,270,289,284,212,228,286,227,
237,283,282,282,283,287,253,258,251,261,263,288,290,274,276,284,289,276,227,286,225,282,287,236,291,251,260,269,290,276,285,226,225,248,236,287,292,291,260,289,
269,276,226,285,280,291,292,261,219,269,289,293,222,285,262,261,292,269,219,267,222,293,234,223,288,264,221,267,219,235,234,293,288,223,250,236,294,234,295,250,
223,236,248,294,250,295,248,294,248,295]};function entranceFrame(){const [a,b]=seg(),r=Math.atan2(a[1]-b[1],b[0]-a[0]),fr=K.yawFrame(a,r);return {origin:a,r,
world:fr.world};}
const innerPostStation=()=>Y.CAMPUS.features.find(f=>f.properties.pickId===1339).properties.bounds[1]-2.4;function entrance(engine){const frame=entranceFrame(),
GG=G.Geometry;const draw=(name,g,u,v,color,mat)=>{const [x,z]=frame.world(u,v);engine.add('yannan838-south-guide-'+name,g,M.transform([x,0,z],[1,1,1],frame.r),
color,[mat,838,0,0]);};const box=(g,l,r,b,t,back,front)=>K.unitBox(g,l,r,b,t,back,front);const face=(g,l,r,b,t,z)=>g.quad([l,b,z],[r,b,z],[r,t,z],[l,t,z]);const rule=
(g,l,r,b,t,z,w)=>{face(g,l,r,b,b+w,z);face(g,l,r,t-w,t,z);face(g,l,l+w,b+w,t-w,z);face(g,r-w,r,b+w,t-w,z);};const returnU=.17,near=-.20,far=(innerPostStation()-
frame.world(returnU,0)[1])/Math.cos(frame.r),bays=5,bayLength=(near-far)/bays,half=bayLength/2,shoulder=-half+.27;const brick=new GG(),dress=new GG();box(brick,
-.165,.165,.285,1.825,shoulder,half);box(brick,-.213,.213,.285,1.856,-half,shoulder);box(dress,-.172,.172,-.24,.285,shoulder,half);box(dress,-.22,.22,-.24,.285,
-half,shoulder);box(dress,-.184,.184,1.825,1.895,shoulder,half);box(dress,-.234,.234,1.856,1.936,-half,shoulder);for(let i=0;i<bays;i++){const c=near-(i+.5)*
bayLength;draw('return-brick',brick,returnU,c,'#73736c',27);draw('return-stone',dress,returnU,c,'#939185',24);}
const bronze=new GG();box(bronze,-.235,.235,1.248,1.559,-.021,.013);draw('plaque',bronze,.43,.218,'#827050',6);const u=1.69,v=.365,red=new GG(),dark=new GG(),
print=new GG(),map=new GG(),diagram=new GG(),start=.113,top=1.58,z=.082;box(red,-.52,-.125,start,top,-.084,.078);box(dark,-.125,.52,start,top,-.084,.078);rule(
print,-.479,-.166,.76,1.427,z,.0055);rule(print,-.084,.483,.76,1.427,z,.0055);face(map,-.077,.476,.766,1.421,z-.001);const lp=i=>[-.448+title.xy[2*i]/title.w*
.242,1.469+title.xy[2*i+1]/title.h*.079,z+.001];for(let i=0;i<title.tri.length;i+=3)print.tri(lp(title.tri[i]),lp(title.tri[i+1]),lp(title.tri[i+2]));const px=x=>
-.062+(x+225)/220*.522,py=y=>.829+(496-y)/203*.498;const line=(g,a,b,thick)=>{const dx=b[0]-a[0],dy=b[1]-a[1],n=thick/(2*Math.hypot(dx,dy)),off=[dy*n,-dx*n],z0=
z+.001;g.quad([a[0]+off[0],a[1]+off[1],z0],[b[0]+off[0],b[1]+off[1],z0],[b[0]-off[0],b[1]-off[1],z0],[a[0]-off[0],a[1]-off[1],z0]);};const footprint=Y.CAMPUS.features.find(
f=>f.properties.pickId===838).geometry.coordinates[0];for(let i=1;i<footprint.length;i++)line(diagram,[px(footprint[i-1][0]),py(footprint[i-1][1])],[px(
footprint[i][0]),py(footprint[i][1])],.0026);for(const f of Y.CAMPUS.features){const p=f.properties;if(![258,259,260,262,263,264,265,266,267,268,269,801,802,803,
804].includes(p.pickId))continue;const [x0,z0,x1,z1]=p.bounds;face(diagram,px(x0),px(x1),py(z1),py(z0),z+.002);}
const x=px(frame.origin[0]),y=py(frame.origin[1]);red.tri([x,y+.010,z+.003],[x-.010,y-.007,z+.003],[x+.010,y-.007,z+.003]);draw('red',red,u,v,'#9e2830',24);draw(
'charcoal',dark,u,v,'#303637',24);draw('map-ground',map,u,v,'#282e30',24);draw('lettering',print,u,v,'#c8b595',24);draw('map-ink',diagram,u,v,'#9aa7a0',24);}
const whiteTrunks=new Set([850426,800706]);function westGarden(engine,{twigs,leaves}){for(const [x,z,w,h,yaw]of [[-56.02,336.05,1.47,1.41,.27],[-53.64,333.30,
.93,1.19,2.12],[-55.05,327.71,1.68,1.88,4.20],[-54.74,322.42,1.16,1.59,1.11],[-46.61,333.30,.94,1.24,5.02]]){const m=M.transform([x,Y.Landscape42.elevation(x,z)+
.032,z],[w,h,w],yaw);engine.add('yannan53-shrub-stems',twigs,m,'#695d50',[6,0,0,0],[0,-2,1,1]);engine.add('yannan53-shrub-leaves',leaves,m,'#526d44',[45,0,0,0],
[0,-2,1,1]);}}
function entrancePosts(engine){const path=Y.CAMPUS.features.find(f=>f.properties.pickId===465).geometry.coordinates,z=innerPostStation(),[a,b]=path;const t=(z-a[
1])/(b[1]-a[1]),x=a[0]+t*(b[0]-a[0]),len=Math.hypot(b[0]-a[0],b[1]-a[1]),nx=(b[1]-a[1])/len,nz=(a[0]-b[0])/len;const blue=new G.Geometry(),band=new G.Geometry(),
shoe=new G.Geometry(),N=16;const ring=(i,y,r)=>[r*Math.cos(i*2*Math.PI/N),y,r*Math.sin(i*2*Math.PI/N)];const sides=(g,lo,hi,r,u)=>{for(let i=0;i<N;i++)g.quad(
ring(i+1,lo,r),ring(i,lo,r),ring(i,hi,u),ring(i+1,hi,u));};sides(shoe,.115,.143,.089,.089);sides(blue,.143,.495,.085,.082);sides(band,.495,.597,.082,.082);sides(
blue,.597,.637,.082,.083);sides(blue,.637,.649,.083,.075);for(let i=0;i<N;i++)blue.tri([0,.649,0],ring(i+1,.649,.075),ring(i,.649,.075));for(const side of [-1,1]){
const m=M.transform([x+side*.77*nx,0,z+side*.77*nz],[1,1,1],0);for(const [name,g,c]of [['post-blue',blue,'#68acb8'],['post-band',band,'#633246'],['post-shoe',
shoe,'#4a5455']])engine.add('yannan838-south-guide-'+name,g,m,c,[24,838,0,0]);}}
function emit(engine){const {first,last,seatOrigin,kerb,span,stations}=layout(),GG=G.Geometry;const path=new GG(),guide=new GG(),verge=new GG(),base=new GG(),
edge=new GG(),wood=new GG();const transition=x=>Math.min(1,(x-first)/1.8,(last-x)/1.8),level=(x,d)=>.124+Math.min(1,d/2.2)*.035*transition(x);const point=(x,d,y)=>
{const z=kerb(x)-d;return [x,Y.Landscape42.elevation(x,z)+y,z];};const bedFront=x=>span(x)-1.40*Math.min(1,Math.max(0,(x-first-2.40)/.76));function sheet(g,a,b,
from,to,h,uvO=0){const loc=[[a,from(a)],[b,from(b)],[b,to(b)],[a,to(a)]],ps=loc.map(([x,d])=>point(x,d,h(x,d))),uv=loc.map(([x,d])=>[x-first,d-uvO]);g.tri(ps[0],
ps[1],ps[2],uv.slice(0,3));if(from(a)!==to(a))g.tri(ps[0],ps[2],ps[3],[uv[0],uv[2],uv[3]]);}
const zero=()=>0,gN=()=>.80,gF=()=>1.10;for(let j=1;j<stations.length;j++){const a=stations[j-1],b=stations[j];sheet(path,a,b,zero,gN,level);sheet(guide,a,b,gN,
gF,level,.80);const parts=[a,...[first+2.4,first+3.16].filter(x=>x>a&&x<b),b];for(let k=1;k<parts.length;k++){const l=parts[k-1],r=parts[k],dl=bedFront(l),dr=
bedFront(r);sheet(path,l,r,gF,bedFront,level);if(r<=first+2.4)continue;sheet(verge,l,r,bedFront,span,()=>.102);path.quad(point(l,dl,level(l,dl)),point(r,dr,
level(r,dr)),point(r,dr,.102),point(l,dl,.102));}}
function block(g,a,b,near,far,bottom,top){const [l,r]=[a,b].map(x=>{const d=bedFront(x),h=level(x,d);return [point(x,d+near,h+bottom),point(x,d+far,h+bottom),
point(x,d+near,h+top),point(x,d+far,h+top)];});g.quad(l[2],r[2],r[3],l[3]);g.quad(l[0],r[0],r[2],l[2]);g.quad(r[1],l[1],l[3],r[3]);g.quad(l[1],l[0],l[2],l[3]);g.quad(
r[0],r[1],r[3],r[2]);}
for(const [start,len]of [[seatOrigin+4.8,10.1],[seatOrigin+22.0,12.2],[seatOrigin+43.6,13.1]]){const stop=start+len;block(base,start,stop,.025,.59,-.07,.344);
for(const x of [start,stop-.68])block(edge,x,x+.68,0,.61,.344,.45);const inner=start+.69,n=Math.ceil((len-1.38)/2.5);for(let j=0;j<n;j++){const a=inner+j*(len-
1.38)/n+.004,b=inner+(j+1)*(len-1.38)/n-.004;for(let k=0;k<7;k++)block(wood,a,b,.007+k*.087,.085+k*.087,.342,.443);}}
K.addParts(engine,'site-walk-yannan-',{paving:path,guide,grass:verge,'seat-base':base,'seat-caps':edge,'seat-wood':wood},{paving:['#a3a49d',55],guide:['#ae995f',
55],grass:['#708462',23],'seat-base':['#b5b2a5',24],'seat-caps':['#5b5f5a',24],'seat-wood':['#907753',6]},M.identity(),77);entrance(engine);entrancePosts(engine);
}
Y.YannanRoadside={layout,approach,emit,entranceFrame,westGarden,whiteTrunks};}
{const O=[-11.0855,-166.313],angle=Math.atan2(.068,23.583),fr=K.yawFrame(O,angle),{c,s,world,local,at:xyz}=fr;const width=v=>2.965-.25*Math.pow(Math.abs(v)/11,4),
lift=v=>Math.pow(Math.max(0,(Math.abs(v)-6.8)/4.2),1.65)*(v<0?.41:.29);const deck=v=>1.29+lift(v),faceInset=y=>Math.max(0,1.26-y)*.23;const colours={hull:
'#c1bbab',deck:'#b8b6ad',rim:'#b6b4a7',cap:'#cbc7bb','rounded-coping':'#c3bcaa',approach:'#b4afa1',joints:'#8d897e','bank-contact':'#9a9c85'};let stored=null;
function build(){const g=Object.fromEntries(Object.keys(colours).map(k=>[k,new G.Geometry()]));const top=(mesh,u0,u1,v0,v1,y)=>mesh.quad(xyz(u0(v0),y(v0),v0),
xyz(u0(v1),y(v1),v1),xyz(u1(v1),y(v1),v1),xyz(u1(v0),y(v0),v0));function block(mesh,point,a,b,loY,hiY){const inset=.013,edge=.021,lo=a+inset,hi=b-inset;const corners=
(l,r,by,ty,d)=>[point(l,loY(l)+by,d),point(r,loY(r)+by,d),point(r,hiY(r)-ty,d),point(l,hiY(l)-ty,d)];const base=corners(lo,hi,.008,.008,0),face=corners(lo+edge,
hi-edge,.023,.023,.021);mesh.quad(...face);for(let j=0;j<4;j++){const k=(j+1)%4;mesh.quad(base[j],base[k],face[k],face[j]);}}
function northHeader(point,a,b,loY,hiY){const lo=a+.013,hi=b-.013,cuts=[[lo+.021,0],[-1.04,0],[-.92,.057],[-.80,.202],[-.66,.232],[-.52,.163],[-.39,.182],[-.30,
.069],[-.24,0],[hi-.021,0]];const rings=cuts.map(([u,loss])=>[point(u,loY+.008,0),point(u,loY+.023+.35*loss,.021-.21*loss),point(u,loY+.023+loss,.021),point(u,
hiY-.023,.021),point(u,hiY-.008,0)]);for(let i=1;i<rings.length;i++){const L=rings[i-1],R=rings[i];g.hull.quad(L[2],R[2],R[3],L[3]);g.hull.quad(L[3],R[3],R[4],L[
4]);g.hull.quad(L[0],R[0],R[1],L[1]);if(cuts[i-1][1]>0||cuts[i][1]>0){if(cuts[i-1][1]>0)g.rim.tri(L[1],R[2],L[2]);if(cuts[i][1]>0)g.rim.tri(L[1],R[1],R[2]);}}
for(const [edge,cut]of [[lo,rings[0]],[hi,rings.at(-1)]])g.hull.quad(point(edge,loY+.008,0),cut[2],cut[3],point(edge,hiY-.008,0));}
const levels=[v=>.16,v=>.57+.35*lift(v),v=>.96+.70*lift(v),deck],knots=[-11,-10,-9,-8,-7,-6,0,6,7,8,9,10,11];for(const side of [-1,1]){const point=(v,y,d)=>xyz(
side*(width(v)-faceInset(y)+d),y,v);for(let j=1;j<knots.length;j++){const a=knots[j-1],b=knots[j];g.joints.quad(point(a,.16,-.022),point(b,.16,-.022),point(b,
deck(b),-.022),point(a,deck(a),-.022));}
for(let h=0;h<3;h++){const cuts=[-11,11];for(let a=-11+1.54+h*.68;a<10.65;a+=2.43)cuts.push(a);cuts.sort((a,b)=>a-b);for(let j=1;j<cuts.length;j++)block(g.hull,
point,cuts[j-1],cuts[j],levels[h],levels[h+1]);}}
for(const end of [-1,1]){const v=end*11,w=width(v),point=(u,y,d)=>xyz(u*(w-faceInset(y))/w,y,end*(10.965-faceInset(y)+d));const breaks=[[-w,-.99,-.41,.41,1.70,w],
[-w,-1.53,.83,w],[-w,-.96,1.37,w]];for(let h=0;h<3;h++){const ys=levels[h](v),ye=levels[h+1](v),cuts=breaks[h];for(let j=1;j<cuts.length;j++){const a=cuts[j-1],
b=cuts[j];if(end<0&&h===0&&a===-.41)continue;g.joints.quad(point(a,ys,-.035),point(b,ys,-.035),point(b,ye,-.035),point(a,ye,-.035));if(end<0&&h===1&&a<0&&b>0)northHeader(
point,a,b,ys,ye);else block(g.hull,point,a,b,()=>ys,()=>ye);}}
if(end<0){for(const u of [-.41,.41])g.joints.quad(point(u,.16,-.028),point(u,.57+.35*lift(v),-.028),point(u,.57+.35*lift(v),-.52),point(u,.16,-.52));g.joints.quad(
point(-.41,.57+.35*lift(v),-.028),point(.41,.57+.35*lift(v),-.028),point(.41,.57+.35*lift(v),-.52),point(-.41,.57+.35*lift(v),-.52));g.joints.quad(point(-.41,
.16,-.54),point(.41,.16,-.54),point(.41,.57+.35*lift(v),-.54),point(-.41,.57+.35*lift(v),-.54));}}
const strips=[-1,-.77,-.49,-.24,0,.24,.49,.77,1];for(let j=0;j<20;j++){const a=-11+j*1.1,b=a+1.1;top(g.joints,v=>-width(v),width,a,b,deck);for(let k=1;k<strips.length;
k++)top(g.deck,v=>strips[k-1]*width(v)+.008,v=>strips[k]*width(v)-.008,a+.008,b-.008,v=>deck(v)+.014);}
function sweep(mesh,path,depth,breadth=depth){const rings=path.map((p,i)=>{const axis=M.norm(M.sub(path[Math.min(i+1,path.length-1)],path[Math.max(i-1,0)]));
const up=breadth===depth?(Math.abs(axis[1])>.94?[0,0,1]:[0,1,0]):M.cross([s,0,c],axis);const b=M.norm(M.cross(axis,up)),n=M.cross(b,axis);return Array.from({
length:6},(_,j)=>{const a=j*Math.PI/3;return M.add(p,M.add(M.mul(b,depth(i)*Math.cos(a)),M.mul(n,breadth(i)*Math.sin(a))));});});for(let i=1;i<rings.length;i++)for(
let j=0;j<6;j++){const k=(j+1)%6;mesh.quad(rings[i-1][j],rings[i][j],rings[i][k],rings[i-1][k]);}}
for(const side of [-1,1])for(let j=0;j<20;j++){const a=-11+j*1.1,b=a+1.1;if(side<0&&a>=-2.20001&&b<=2.20001)continue;const rimY=v=>deck(v)+.073+.11*Math.pow(
Math.abs(v)/11,5),p=(v,d,h)=>xyz(side*(width(v)+d),h,v);const sec=v=>[p(v,-.25,deck(v)+.012),p(v,-.25,rimY(v)-.021),p(v,-.22,rimY(v)),p(v,-.02,rimY(v)),p(v,.014,
rimY(v)-.041),p(v,.014,deck(v)-.018)];const left=sec(j===0?-10.60:a+.006),right=sec(b-.006);for(let k=1;k<left.length;k++)g.rim.quad(left[k-1],right[k-1],right[
k],left[k]);const normal=[-side*s,0,-side*c];for(const face of [left,right])for(let k=2;k<face.length;k++)g.rim.tri(face[0],face[k-1],face[k],undefined,[normal,
normal,normal]);}
{const v=11,w=width(v),cy=deck(v);for(const [a,b]of [[-w,-.71],[-.71,1.24],[1.24,w]]){const lo=cy-.015,hi=cy+.167,sec=u=>[xyz(u,lo,10.985),xyz(u,hi-.045,10.994),
xyz(u,hi,10.953),xyz(u,hi,10.64),xyz(u,cy+.01,10.60)];const l=sec(a+.006),r=sec(b-.006);for(let j=1;j<l.length;j++)g.cap.quad(l[j-1],r[j-1],r[j],l[j]);}}
const endY=deck(-11),w=width(-11);const scrolls=[[[-.94,.03],[-.80,.10],[-.69,.08],[-.63,-.04],[-.52,-.07],[-.42,.03],[-.32,.05],[-.23,-.04],[-.16,-.02]],[[-.52,
-.07],[-.49,-.17],[-.41,-.19],[-.33,-.13],[-.34,-.08],[-.39,-.07]],[[.02,-.02],[.11,.02],[.21,.13],[.33,.15],[.44,.07],[.53,-.02],[.63,-.04],[.75,.02],[.82,.10],
[.93,.10]],[[.22,.12],[.29,.05],[.31,-.03],[.27,-.09],[.21,-.10]],[[-.88,-.49],[-.80,-.42],[-.70,-.43],[-.61,-.50],[-.50,-.49],[-.41,-.40],[-.31,-.39]],[[.35,-
.44],[.43,-.36],[.55,-.34],[.66,-.42],[.74,-.48],[.84,-.46],[.92,-.39]]];const stations=[.01,.12,.34,.59,.81,.985],widths=[[.020,.051,.074,.094,.067,.015],null,
[.013,.061,.088,.073,.070,.016],null,[.013,.046,.067,.078,.061,.015],[.011,.047,.069,.076,.065,.014]],depths=[.008,.022,.024,.024,.024,.006];const fitted=(vals,
t)=>{for(let i=1;i<stations.length;i++)if(t<=stations[i]){const f=Math.max(0,(t-stations[i-1])/(stations[i]-stations[i-1]));return (vals[i-1]+f*(vals[i]-vals[i-
1]))*.5;}return vals.at(-1)*.5;};for(const [idx,line]of scrolls.entries()){const pts=[],span=[];for(let i=1;i<line.length;i++){const a=line[Math.max(0,i-2)],b=
line[i-1],d=line[i],e=line[Math.min(line.length-1,i+1)];for(let j=i===1?0:1;j<=5;j++){const t=j/5,t2=t*t,t3=t2*t,at=k=>.5*(2*b[k]+(-a[k]+d[k])*t+(2*a[k]-5*b[k]+
4*d[k]-e[k])*t2+(-a[k]+3*b[k]-3*d[k]+e[k])*t3);const x=at(0),y=endY-.29+at(1);span.push((x-line[0][0])/(line.at(-1)[0]-line[0][0]));pts.push(xyz(x*w,y,-(10.965-
faceInset(y)+(widths[idx]?.023:.026))));}}
if(widths[idx])sweep(g['rounded-coping'],pts,i=>fitted(depths,span[i]),i=>fitted(widths[idx],span[i]));else sweep(g['rounded-coping'],pts,i=>(i===0||i===pts.length-
1)?.010:.026);}
{const y=deck(-11),w=width(-11),west=-w+.67,east=w-.075,seam=.51,n=16;const sec=(u,roll,wear)=>{const exp=.24+.76*roll,cV=-10.79-.024*roll;return Array.from({
length:n},(_,i)=>{const a=2*Math.PI*i/n,co=Math.cos(a),si=Math.sin(a),f=Math.sign(co)*Math.abs(co)**exp,up=Math.sign(si)*Math.abs(si)**exp,chip=wear*Math.max(f,
0)*Math.max(up,0);return xyz(u,y+.064+.018*roll+(.117+.048*roll)*up-.076*chip,cV-(.195-.022*roll)*f+.061*chip);});};const join=(m,l,r,rev=false,wear=0)=>{for(
let i=0;i<n;i++){const j=(i+1)%n,t=wear>.26&&i<3?g.rim:m;if(rev)t.quad(r[i],r[j],l[j],l[i]);else t.quad(l[i],l[j],r[j],r[i]);}};const close=(m,ring,rev)=>{for(
let i=1;i+1<n;i++)if(rev)m.tri(ring[0],ring[i+1],ring[i]);else m.tri(ring[0],ring[i],ring[i+1]);};for(const stones of [[[west,1,0],[west+.11,.55,0],[west+.29,0,
0],[seam-.43,0,0],[seam-.24,0,.38],[seam-.095,0,1],[seam-.014,0,.74]],[[seam+.014,0,.32],[seam+.14,0,0],[east-.29,0,0],[east-.11,.55,0],[east,1,0]]]){const rings=
stones.map(q=>sec(...q));for(let i=1;i<rings.length;i++)join(g.cap,rings[i-1],rings[i],false,Math.max(stones[i-1][2],stones[i][2]));if(stones[0][0]>0)close(g.cap,
rings[0],true);else close(g.cap,rings.at(-1),false);}
for(const side of [-1,1]){const u=side<0?west:east,outer=sec(u,1,0),centre=xyz(u,y+.082,-10.814);let prev;for(const r of [.17,.32,.46,.60,.74,.88,1]){const ring=
outer.map((edge,i)=>{const t=i/n,groove=Math.exp(-((r-(.22+.56*t))**2)/.007)*Math.sin(Math.PI*t),d=r===1?0:.010*(1-r*r)-.019*groove;return [centre[0]+(edge[0]-
centre[0])*r+side*c*d,centre[1]+(edge[1]-centre[1])*r,centre[2]+(edge[2]-centre[2])*r-side*s*d];});if(prev)join(g.cap,prev,ring,side>0);else for(let i=0;i<n;i++){
const j=(i+1)%n;g.cap.tri(centre,side>0?ring[i]:ring[j],side>0?ring[j]:ring[i]);}
prev=ring;}
const cheeks=[[0,.04,.105,.145,-10.732],[.24,-.001,.085,.169,-10.745],[.74,.005,.084,.185,-10.757],[1,.035,.101,.186,-10.772]];const rings=cheeks.map(([t,h,ry,
rv,v])=>Array.from({length:n},(_,i)=>{const a=2*Math.PI*i/n;return xyz(u+(side*(w+.014)-u)*t,y+h+ry*Math.sin(a),v-rv*Math.cos(a));}));for(let i=1;i<rings.length;
i++)join(g.rim,rings[i-1],rings[i],side<0);close(g.rim,rings.at(-1),side<0);}}
for(const u of [-1.67,1.67]){const v=9.08,y=deck(v)+.014,prof=[[.155,0],[.17,.036],[.145,.093],[.138,.247],[.104,.287],[.147,.31],[.163,.378],[.17,.408],[.17,
.449],[.163,.474],[.139,.495],[.115,.51]];const pt=(i,j)=>xyz(u+Math.cos(i*Math.PI/6)*prof[j][0],y+prof[j][1],v+Math.sin(i*Math.PI/6)*prof[j][0]);for(let j=1;j<
prof.length;j++)for(let a=0;a<12;a++)g.cap.quad(pt(a,j-1),pt(a,j),pt(a+1,j),pt(a+1,j-1));for(let a=1;a<11;a++)g.cap.tri(pt(0,prof.length-1),pt(a+1,prof.length-1),
pt(a,prof.length-1));}
const road=Y.CAMPUS.features.find(f=>f.properties.id==='way/304218700'),shore=Y.CAMPUS.features.find(f=>f.properties.id==='precinct/531').geometry.coordinates[0];
const eastEdge=(line,v)=>{const hits=[];for(let i=1;i<line.length;i++){const a=local(...line[i-1]),b=local(...line[i]);if((a[1]<=v)===(b[1]<=v))continue;hits.push(
a[0]+(b[0]-a[0])*(v-a[1])/(b[1]-a[1]));}return Math.max(...hits);};const half=1.62,roadAt=v=>eastEdge(road.geometry.coordinates,v),roadY=(u,v)=>Y.Landscape42.elevation(
...world(u,v))+.149;const cross=(f,v,h=0)=>{const a=roadAt(v),u=a+(-width(v)+.032-a)*f;return xyz(u,roadY(a,v)*(1-f)+(deck(v)+.014)*f+h,v);};for(let j=0;j<6;j++){
const a=j/6,b=(j+1)/6;g.approach.quad(cross(a,-half),cross(a,half),cross(b,half),cross(b,-half));for(const v of [-half,half])g.approach.quad(cross(a,v,-.13),
cross(b,v,-.13),cross(b,v),cross(a,v));}
for(let j=1;j<knots.length;j++)top(g['bank-contact'],v=>Math.min(-width(v)-.02,eastEdge(shore,v)-.06),v=>-width(v)+.022,knots[j-1],knots[j],()=>.93);for(const geom of Object.values(
g))geom.v=new Float32Array(geom.v);return g;}
Y.StoneBoat={fit:(key,rows)=>{if(!key.startsWith('047-')||rows.length!==28||rows[21]!==143)return null;const name=key.slice(4);if(!Object.hasOwn(colours,name))return null;
stored||=build();const geometry=stored[name],data=new Float32Array(rows);data.set(M.color(colours[name]),16);return {geometry,data,spatial:Y.Visibility.prepare(
data,geometry),count:1};},world,local,approach:()=>{const p=world(-8.25,-3.45),q=world(-.55,.95);return {p,yaw:Math.atan2(q[0]-p[0],p[1]-q[1]),pitch:-.12};},
length:22,width:6};}
{const prefix='shaoyuan125-south-',level=.475,outer=-17,inner=-8,segments=12,scale=.70;const wall=[-324.1845,298.894],north=[-.03835699,-.99926410],east=[
.99926410,-.03835699];const world=([u,v])=>{const n=1+scale*u,e=9.4+scale*(v-3.1);return [wall[0]+n*north[0]+e*east[0],wall[1]+n*north[1]+e*east[1]];};const local=
([x,z])=>{const a=x-wall[0],b=z-wall[1];return [(a*north[0]+b*north[1]-1)/scale,(a*east[0]+b*east[1]-9.4)/scale+3.1];};const origin=world([0,0]),yaw=Math.atan2(
east[0],east[1]),frame=M.transform([origin[0],0,origin[1]],[scale,1,scale],yaw);const oldFrame=M.transform([-320.2,0,324],[1,1,1],Math.PI/2),relocate=M.multiply(
frame,M.inverse(oldFrame));const screen='shaoyuan125-entry164-',fret='shaoyuan7-125-fretwork';const screenKeys=new Set([fret,...['stone-screen','screen-grille',
'door-frame','pulls','glass','return','floor','north-ramp','cut-1','cut-2','cut-3','cut-5','cut-6'].map(k=>screen+k)]);const treadSetback=.80,head=4.14,doorV=-
9.70,eave={left:-8.50,right:5.56,back:doorV-.55,front:3.64,top:4.83};const piers=[[-1.29,-.71],[.20,1.20],[2.19,3.60],[4.26,5.48]],gaps=piers.slice(1).map((p,i)=>
[piers[i][1],p[0]]),limits=[[-8,doorV-.10],[-1.29,doorV-.10]];const addBox=(mesh,x,y,z,w,h,d)=>K.centerBox(mesh,x,y,z,w,h,d);const face=(g,a,b,c,d)=>{if(M.cross(
M.sub(b,a),M.sub(c,a))[1]<0)g.quad(d,c,b,a);else g.quad(a,b,c,d);};const lane=t=>{const x=outer+(inner-outer)*t,bend=(1-t)*(1-t);return [x,-2.18+3.68*bend,1.12+
4.38*bend];};function ring(){const low=[],high=[];for(let j=0;j<=segments;j++){const [x,a,b]=lane(j/segments);low.push([x,a]);high.push([x,b]);}
return [...limits,[-1.29,3.41],[3.89,3.41],[3.89,doorV-.10],[9.9,doorV-.10],[9.9,6.5],[8.5,6.5],[8.5,5.52-treadSetback],[-8.5,5.52-treadSetback],[-8.5,3.41],[-8,
3.41],...high.reverse(),...low,[-8,-2.18]];}
const rangeOutline=[[-343.486,279.596],[-329.428,279.185],[-324.765,283.771],[-323.604,314.017],[-342.18,314.53],[-343.486,279.596]];const roofLevel=14.78,
upperY=11.48,windowCentres=[-11.58,-5.82,-.04,5.72,11.49],wallPoint=(u,e)=>[wall[0]+u*north[0]+e*east[0],wall[1]+u*north[1]+e*east[1]];function fitRangeRow(r,i){
const x=r[i+12],z=r[i+14],h=r[i+13],mat=r[i+20],a=x-wall[0],b=z-wall[1],u=a*north[0]+b*north[1],e=a*east[0]+b*east[1];if(z<277||z>316||x<-345||x>-322)return false;
if(h>12.4&&h<12.8&&(mat===24||mat===29)&&M.pointInPoly([x,z],rangeOutline)){r[i+13]+=roofLevel-12.82;return true;}
if(Math.abs(u)>15.15||e<.055||e>.23||h<9.38||h>11.05||![24,28,29].includes(mat))return false;const spacing=Math.hypot(1.161,30.246)/5,j=Math.round(u/spacing)+2;
if(j<0||j>4)return false;const offset=u-(j-2)*spacing,target=windowCentres[j];if(Math.abs(offset)>1.24)return false;let along=target+offset,lift=upperY-
10.635333;const height=r[i+5],w=Math.hypot(r[i],r[i+2]);if(mat===29&&Math.abs(w-.06)<.002&&Math.abs(height-2.25)<.002)along=target+Math.sign(offset)*4.7/3;else if(
mat===29&&Math.abs(w-4.7)<.002&&Math.abs(height-.055)<.002){along=target-4.7/4;r[i]*=1/6;r[i+2]*=1/6;}
const p=wallPoint(along,e);r[i+12]=p[0];r[i+14]=p[1];r[i+13]+=lift;return true;}
const beds=[[[21.96,6.36],[23.99,12.99],[10.95,12.82],[10.87,6.26]],[[9.57,6.21],[9.63,13.09],[-6.35,13.13],[-6.40,5.93]],[[-7.39,6.22],[-7.00,13.11],[-20.73,
13.89],[-19.14,6.42]]];let road=null;function kerb(u){road??=Y.CAMPUS.features.find(f=>f.properties.id==='way/240825492');const p=world([u,0]),line=road.geometry.coordinates;
for(let i=1;i<line.length;i++){const a=line[i-1],b=line[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);if(!len)continue;const sign=dz<0?-1:1,kx=a[0]-sign*dz/
len*road.properties.width/2,kz=a[1]+sign*dx/len*road.properties.width/2,det=east[0]*dz-east[1]*dx;if(Math.abs(det)<.0001)continue;const d=((kx-p[0])*dz-(kz-p[1])*
dx)/det,t=((kx-p[0])*east[1]-(kz-p[1])*east[0])/det;if(t>=0&&t<=1&&d>0&&d<40)return d/scale;}
throw Error('Shaoyuan Road no longer spans the portico');}
const forecourtBed=(u,v)=>.04+.08*M.clamp((v-13)/(kerb(u)-13),0,1);function forecourtBoundary(){const loop=[[-23.5,1.35],[-17,1.35],[-17,5.5]];for(let i=1;i<=
segments;i++){const [u,,v]=lane(i/segments);loop.push([u,v]);}
loop.push([-8,3.41],[9.9,3.41],[9.9,1.65],[25,1.65]);for(const u of [25,12,0,-12,-23.5])loop.push([u,kerb(u)]);return loop;}
const forecourtHeight=(u,v)=>(!M.pointInPoly([u,v],forecourtBoundary())||beds.some(r=>M.pointInPoly([u,v],r)))?null:forecourtBed(u,v);function emitCourt(engine){
const paving=new G.Geometry(),stone=new G.Geometry(),lawn=new G.Geometry(),outer=forecourtBoundary(),closed=r=>[...r,r[0]];const point=([u,v],lift=0)=>{const [x,
z]=world([u,v]);return [x,forecourtBed(u,v)+lift,z];};const sheet=(m,rings,lift=0)=>{for(const t of Y.Footprints.capTriangles(rings.map(closed)))m.tri(...t.map(
q=>point(q,lift)));};sheet(paving,[outer,...beds]);for(const bed of beds){const inset=bed.map((p,i)=>{const prev=bed[(i+3)%4],next=bed[(i+1)%4],a=M.norm([prev[0]-
p[0],0,prev[1]-p[1]]),b=M.norm([next[0]-p[0],0,next[1]-p[1]]),k=.14/scale/(1+M.dot(a,b));return [p[0]+k*(a[0]+b[0]),p[1]+k*(a[2]+b[2])];});sheet(stone,[bed,
inset],.27);sheet(lawn,[inset],.245);for(let i=0;i<4;i++){const a=bed[i],b=bed[(i+1)%4];stone.quad(point(a),point(b),point(b,.27),point(a,.27));}}
engine.add('site-walk-shaoyuan-paving',paving,M.identity(),'#c1bfb6',[55,125,0,0]);engine.add('site-walk-shaoyuan-bed-stone',stone,M.identity(),'#494947',[24,
125,0,0]);engine.add('site-walk-shaoyuan-bed-lawn',lawn,M.identity(),'#77845d',[0,125,0,0]);return paving;}
const roofUV=[.125,.65625,.125,.03125];function roofCharacter(idx){const p=wallPoint(idx===0?-3.07:4.20,.08);return {matrix:M.transform([p[0],roofLevel+.75,p[1]],
[5.94,2.97,1],yaw),uv:[roofUV[0]+idx*roofUV[2]/2,roofUV[1],roofUV[2]/2,roofUV[3]]};}
function emitRange(engine){const roof={type:'Polygon',coordinates:[rangeOutline]},identity=M.identity(),second=roofCharacter(1);engine.add(
'shaoyuan125-range-roof-yuan',G.plane(),second.matrix,'#ffffff',[8,125,0,.85],second.uv);const add=(k,g,m,c,mat)=>engine.add('shaoyuan125-range-'+k,g,m,c,[mat,
125,0,.7]);add('upper-wall',Y.Footprints.walls(roof,12.20,roofLevel),identity,'#d2cbb6',24);add('roof',Y.Footprints.surface(roof,roofLevel),identity,'#909b91',
22);const mullions=new G.Geometry();for(const u of windowCentres){for(const delta of [-4.7/6,0,4.7/6])addBox(mullions,u+delta,upperY,.175,.06,2.25,.055);addBox(
mullions,u+4.7/4,upperY+.405,.185,4.7/6,.055,.04);}
add('upper-casements',mullions,M.transform([wall[0],0,wall[1]],[1,1,1],yaw),'#d9e0d5',29);add('restaurant-mullion',G.box(),M.transform([-320.36536,2.502,
317.00540],[.06,2.25,.055],2.356639),'#d9e0d5',29);}
const moveRow=(rows,i)=>rows.set(M.multiply(relocate,rows.subarray(i,i+16)),i);function isTread(r,i){if(r[i+21]!==125||r[i+20]!==10||Math.abs(r[i+5]-.16)>.001)return-
1;const w=Math.hypot(r[i],r[i+2]),moved=Math.abs(w-17*scale)<.001;if(!moved&&Math.abs(w-17)>.001)return-1;const [u,v]=moved?local([r[i+12],r[i+14]]):[324-r[i+14],
r[i+12]+320.2],first=5.02-(moved?treadSetback:0),k=Math.round((first-v)/.37);return Math.abs(u)<.002&&k>=0&&k<4&&Math.abs(v-first+k*.37)<.002?Math.max(0,k):-1;}
const isPier=(key,r,i)=>key==='box'&&r[i+21]===125&&r[i+20]===24&&Math.abs(r[i+5]-head)<.002&&Math.abs(Math.hypot(r[i],r[i+2])-.58*scale)<.002;function fitRow(
key,r,i){if(r[i+21]!==125)return false;if(key==='plane'&&r[i+20]===8&&Math.abs(r[i+12]+322.5)<.002&&Math.abs(r[i+13]-13.95)<.002&&Math.abs(r[i+14]-324)<.002){
const f=roofCharacter(0);r.set(f.matrix,i);r.set(f.uv,i+24);return true;}
if(key!=='box')return false;const mat=r[i+20],u=324-r[i+14],v=r[i+12]+320.2,y=r[i+13],h=r[i+5],near=(a,b)=>Math.abs(a-b)<.002,tread=isTread(r,i);if(tread>=0){if(
!near(Math.hypot(r[i],r[i+2]),17))return false;const toe=world([0,5.52-treadSetback+.01]),T=Y.CampusTerrain,bed=T?.ready?T.height(...toe)+.04-T.objectHeight(125,
...toe):level-.60;r[i+13]=bed+(level-bed)*(tread+1)/4-r[i+5]/2;r[i+12]-=treadSetback;moveRow(r,i);return true;}
if(mat===29&&near(u,0)&&near(v,1.8)&&(near(y,4.8)&&near(h,.4)||near(y,5.03)&&near(h,.1))){const lip=h<.2,mg=lip?.07:0;r[i+2]=-(eave.right-eave.left+2*mg);r[i+8]=
eave.front-eave.back+2*mg;r[i+12]=-320.2+(eave.back+eave.front)/2;r[i+14]=324-(eave.left+eave.right)/2;const lo=lip?eave.top-.085:head,hi=lip?eave.top:eave.top-
.07;r[i+5]=hi-lo;r[i+13]=(hi+lo)/2;moveRow(r,i);return true;}
if(mat===24&&near(h,4.6)&&near(v,3.10)&&[-8,-3.6,3.6,8].some(x=>near(u,x))){if(near(u,-3.6)){r[i+12]=-319.08;r[i+14]=332;}if(near(u,3.6))r[i+14]=325;r[i+5]=head;
r[i+13]=head/2;moveRow(r,i);return true;}
return fitRangeRow(r,i);}
function fit(key,rows,geometry){if(!screenKeys.has(key))return null;let g=geometry,data=rows;if(key===fret){data=new Float32Array(rows);for(let i=0;i<data.length;
i+=28){const u=324-data[i+14];if(data[i+21]!==125||Math.abs(Math.abs(u)-5.8)>.001)throw Error('Review the Shaoyuan grille source');data.set(M.multiply(frame,u<0?
M.transform([-8,0,2.11],[1.98/3.82,head/4.6,1],Math.PI/2):M.transform([(5.48+7.71)/2,0,3.05],[(7.71-5.48)/3.82,head/4.6,1])),i);}}else if(key.startsWith(screen+
'cut-')){g=key===screen+'cut-1'?Y.Footprints.walls(Y.CAMPUS.features.find(f=>f.properties.pickId===125).geometry,.25,12.2):G.box();}else if(key===screen+
'stone-screen'){g=new G.Geometry();for(const [a,b]of piers.slice(1))addBox(g,(a+b)/2,head/2,3.10,b-a,head,.65);data=new Float32Array(rows);moveRow(data,0);}else if(
key!==screen+'screen-grille'){data=new Float32Array(rows);moveRow(data,0);if(key===screen+'floor'){g=new G.Geometry();addBox(g,(3.89+9.9)/2,level/2,(doorV-.10+
3.41)/2,9.9-3.89,level,3.41-doorV+.10);}else if(key!==screen+'north-ramp'){g={...geometry,v:new Float32Array(geometry.v)};for(let i=0;i<g.v.length;i+=8){g.v[i+2]+=
doorV-1.8;if(g.v[i+1]>4.05)g.v[i+1]=4.05+(g.v[i+1]-4.05)*(head-4.05)/.55;}}}else {data=new Float32Array(rows);moveRow(data,0);const v=new Float32Array(geometry.v),
left=-3.31,period=6.62/3,slot=.52;for(let i=0;i<v.length;i+=8){const idx=Math.min(2,Math.max(0,Math.floor((v[i]-left+.0001)/period))),[a,b]=gaps[idx],f=(v[i]-
left-idx*period)/slot;v[i]=a+(b-a)*f;v[i+1]*=head/4.6;}
g={...geometry,v};}
return {geometry:g,data,count:data.length/28,spatial:Y.Visibility.prepare(data,g)};}
function emit(engine){const floor=new G.Geometry(),doors=new G.Geometry(),glass=new G.Geometry(),back=new G.Geometry(),ramp=new G.Geometry();for(let j=1;j<
limits.length;j++){const [a,z]=limits[j-1],[b,w]=limits[j];face(floor,[a,level,z],[b,level,w],[b,level,3.41],[a,level,3.41]);}
const rear=[[-7.64,doorV],[-6.85,doorV],[-4.12,doorV],[-2.82,doorV],[-1.30,doorV]];for(let j=1;j<rear.length;j++){const [x0,z0]=rear[j-1],[x1,z1]=rear[j],count=
j===2?3:2,p=(t,y,off)=>[x0+(x1-x0)*t,y,z0+(z1-z0)*t+off];back.quad(p(0,level,-.04),p(1,level,-.04),p(1,head,-.04),p(0,head,-.04));glass.quad(p(0,level+.07,.015),
p(1,level+.07,.015),p(1,3.83,.015),p(0,3.83,.015));for(let k=0;k<=count;k++){const [x,y,z]=p(k/count,(level+3.95)/2,.045);addBox(doors,x,y,z,.085,3.95-level,
.105);}
for(const [a,b]of [[level,level+.085],[2.08,2.15],[3.79,head]])doors.quad(p(0,a,.09),p(1,a,.09),p(1,b,.09),p(0,b,.09));}
for(let j=0;j<segments;j++){const t=j/segments,v=(j+1)/segments,[a,lo,hi]=lane(t),[b,p,q]=lane(v);face(ramp,[a,level*t,lo],[a,level*t,hi],[b,level*v,q],[b,level*
v,p]);for(const [side,next]of [[lo,p],[hi,q]])ramp.quad([a,level*t,side],[b,level*v,next],[b,-.08,next],[a,-.08,side]);}
emitRange(engine);addBox(doors,6.92,head+.14,(eave.back+2.15)/2,2.85,.28,2.15-eave.back);K.addParts(engine,prefix,{landing:floor,ramp,glass,frames:doors,return:
back},{landing:['#c5c4b9',10],ramp:['#c1c3b9',10],glass:['#465953',28],frames:['#624b40',29],return:['#393b33',24]},frame,125,[0,.7]);}
function fitRamp(key,g,row,height,anchor){if(key!==prefix+'ramp')return null;const v=new Float32Array(g.v);for(let i=0;i<v.length;i+=24){for(let j=i;j<i+24;j+=8){
const t=M.clamp((v[j]-outer)/(inner-outer),0,1),p=world([v[j],v[j+2]]),bed=height(...p)+.04-anchor;v[j+1]+=v[j+1]<-.01?bed:(1-t)*bed;}
const e=j=>[v[i+j]-v[i],v[i+j+1]-v[i+1],v[i+j+2]-v[i+2]],n=M.norm(M.cross(e(8),e(16)));for(let j=i;j<i+24;j+=8)v.set(n,j+3);}
return {...g,v};}
const collision=key=>key===prefix+'ramp'||key===prefix+'landing'?'solid':[prefix+'return',prefix+'glass',prefix+'frames'].includes(key)?'wall':null;Y.ShaoyuanEastPortico=
{screenKeys,fit,fitRow,emit,fitRamp,collision,ring,world,local,scale,emitCourt,forecourtHeight,isTread,isPier,moveRow,rampKey:prefix+'ramp',approach:{p:world([-
2,18.5]),q:world([1.8,3.35]),pitch:.17}};}
{const contours=[[[35,138,36,138,36,135,38,132,39,124,41,122,42,123,42,136,41,136,41,141,40,141,40,144,38,147,36,147,36,145,35,145],[36,115,39,112,41,112,43,109,
43,103,41,105,39,105,39,104,37,104,37,100,40,99,41,97,43,97,42,85,44,85,47,89,47,118,44,119,44,115,43,115,41,121,39,121,37,119],[38,71,48,69,48,64,47,64,47,60,
45,57,45,53,49,53,52,55,52,68,56,67,56,64,57,64,56,46,59,46,59,48,62,50,62,53,63,53,61,65,64,63,69,63,69,65,71,66,70,72,66,72,66,71,60,72,59,81,62,80,66,85,65,
94,67,92,68,87,72,91,72,95,64,100,65,108,68,108,69,104,70,104,70,98,72,98,72,106,73,106,73,114,72,115,70,115,70,116,63,115,62,110,61,110,61,101,60,101,59,114,52,
115,52,118,50,118,48,95,53,96,56,93,58,93,60,98,61,98,61,85,59,87,52,88,52,91,50,92,48,75,45,77,41,77,38,74],[38,163,41,163,45,177,46,177,49,163,52,163,52,167,
51,167,49,177,48,177,48,180,46,183,46,199,44,199,44,183,42,180,42,176,40,173],[46,123,49,124,52,128,52,131,53,131,52,141,48,137,48,133,46,130],[50,198,51,198,56,
163,59,163,64,193,65,193,65,199,62,199,61,188,55,188,54,197,53,197,53,199,50,199],[52,73,52,82,54,82,55,78,56,78,56,73],[52,101,52,110,54,110,56,100],[55,122,57,
122,62,127,62,131,63,131,62,139,59,139,59,137,58,137,58,134,57,134,57,131,55,128],[56,178,56,184,60,184,58,171,57,171,57,178],[65,121,67,121,73,127,73,129,75,
131,75,134,76,134,76,144,75,145,73,145,71,142,71,139,69,137,69,134,68,134,66,126,65,126],[66,163,69,163,69,165,70,165,76,187,77,187,77,163,79,163,79,199,76,199,
75,192,74,192,72,182,70,179,70,175,69,175,69,199,66,199],[85,87,87,86,89,88,92,88,92,87,99,85,99,75,95,75,93,71,95,69,100,68,100,64,101,64,100,44,102,44,107,49,
105,64,107,64,108,62,111,62,113,65,109,71,104,73,102,84,111,82,117,78,117,79,119,79,119,81,121,82,121,84,123,86,122,93,121,93,120,132,119,132,119,138,118,138,
116,145,113,144,112,136,111,136,111,133,109,130,109,127,111,127,111,128,115,127,115,119,116,119,116,89,115,89,115,87,108,88,109,95,107,96,106,100,110,100,111,
105,104,107,104,112,111,111,113,117,104,119,102,139,100,138,100,121,94,122,92,117,100,114,100,109,95,109,94,106,102,103,104,90,98,92,100,94,100,102,99,103,96,99,
96,93,91,94,91,134,88,135,87,131,86,131,87,102,86,102],[88,163,91,163,97,187,98,187,98,163,101,163,101,199,97,198,97,194,95,191,95,187,93,184,91,174,90,174,90,
199,88,199],[102,194,103,194,103,188,104,188,104,182,105,182,107,163,110,163,117,199,114,199,114,197,113,197,112,188,106,188,105,199,102,199],[107,179,107,184,
111,184,110,173,108,173,108,179],[118,163,121,163,127,187,128,187,128,163,131,163,131,199,127,198,127,194,125,191,125,187,123,184,121,174,120,174,120,199,118,
199],[133,96,138,96,138,95,150,93,150,87,144,86,145,82,150,81,150,77,149,77,149,75,142,74,142,70,147,70,147,69,151,69,157,65,162,65,163,71,154,74,154,79,160,79,
160,81,161,81,161,83,159,85,154,86,154,92,168,88,172,93,172,97,171,98,166,98,166,97,152,98,154,100,154,106,161,104,165,108,165,112,163,112,163,113,162,112,154,
112,154,115,155,115,160,127,162,128,162,130,166,133,166,135,168,135,173,140,172,144,162,145,160,143,153,119,151,120,149,130,148,130,146,136,144,137,144,139,138,
143,135,143,135,140,141,134,141,132,145,126,147,117,148,117,148,114,145,116,141,116,139,113,139,110,149,108,149,101,147,99,147,100,143,100,143,101,136,103,133,
100],[139,163,143,163,146,188,148,188,151,163,155,163,155,199,152,199,152,177,151,177,148,199,145,198,145,191,144,191,144,184,143,184,143,177,142,177,142,199,
139,199],[143,51,146,50,150,54,150,64,149,65,147,65,147,63,146,63],[153,61,154,61,154,58,156,55,157,45,160,45,163,48,164,53,161,55,161,57,158,59,158,61,156,62,
155,65,153,65],[157,163,169,163,168,168,160,168,160,178,168,178,168,183,160,183,160,194,169,194,169,199,157,199],[172,163,175,163,175,199,172,199],[181,96,184,
93,184,91,185,91,185,89,186,89,186,87,191,79,191,76,192,76,192,73,193,73,193,70,195,67,196,59,197,59,197,54,198,54,198,43,200,43,204,48,203,56,204,56,206,62,208,
63,210,69,212,70,212,72,214,73,216,78,225,85,225,89,223,89,223,90,215,91,213,89,211,82,209,80,209,77,207,75,207,72,205,70,205,67,203,65,203,62,201,60,199,70,203,
71,203,73,204,73,204,81,203,82,201,81,199,74,197,73,197,76,196,76,196,79,195,79,193,85,200,86,205,81,208,81,209,84,211,85,211,92,209,95,207,113,205,114,203,111,
197,113,197,130,199,130,202,126,204,126,201,123,201,121,198,119,198,117,200,116,202,118,205,118,207,113,208,113,209,106,212,105,215,109,215,112,209,117,209,119,
207,121,209,121,216,129,216,132,217,132,217,140,216,141,213,140,212,136,210,135,210,133,208,132,208,130,204,126,204,129,203,129,203,131,202,131,202,133,201,133,
201,135,196,143,196,146,193,146,192,134,193,134,193,122,194,122,194,103,193,103,193,90,192,90,192,88,189,91,189,93,182,100,181,100],[183,187,186,187,187,194,189,
194,189,195,192,194,193,186,192,186,192,184,187,182,184,178,184,166,186,163,191,162,195,167,195,174,193,174,191,167,187,168,186,174,188,177,193,179,195,182,196,
191,195,191,195,196,193,199,188,200,185,198,184,192,183,192],[197,91,197,97,199,97,200,95,204,96,204,100,202,102,197,102,197,108,199,108,201,106,204,106,205,89,
203,89,201,91],[198,163,201,163,201,177,208,177,208,163,211,163,211,199,208,199,208,182,201,182,201,199,198,199],[214,163,216,163,216,199,214,199]],[[61,210,76,
206,78,204,81,204,81,203,93,198,94,196,96,196,97,194,99,194,102,191,102,186,108,186,108,187,115,188,116,191,114,191,114,192,131,197,131,198,134,198,134,199,137,
199,137,200,167,205,167,207,161,207,161,208,140,208,140,207,137,207,129,202,126,202,126,201,124,201,124,200,122,200,122,199,120,199,112,194,109,194,104,198,115,
199,116,200,115,204,125,203,125,204,132,205,133,208,129,209,127,211,127,213,122,218,116,218,116,217,99,218,99,226,106,225,106,224,112,224,112,222,103,221,103,
219,119,220,119,219,122,219,122,218,129,216,130,214,137,214,137,215,141,215,142,217,127,220,127,221,143,224,147,227,147,229,146,230,138,230,138,229,135,229,132,
227,128,227,128,226,124,226,124,225,120,225,120,224,115,223,114,226,102,229,96,233,91,233,87,230,87,228,91,226,91,221,92,221,91,210,88,206,80,208,80,209,76,209,
76,210,66,211,66,212,61,212],[64,52,71,49,74,46,73,44,67,43,67,41,79,40,79,39,84,38,83,36,82,37,69,37,68,35,83,33,80,30,80,28,86,28,86,29,90,29,93,31,92,35,91,
35,92,42,90,44,87,44,85,42,81,42,81,43,76,44,76,45,79,45,80,49,76,54,74,54,72,56,66,56,64,54],[64,151,104,150,104,147,89,146,89,145,104,144,103,142,88,142,88,
141,85,141,85,139,112,138,113,135,115,135,121,131,121,128,134,129,134,130,136,130,135,133,130,133,130,134,114,137,114,138,119,138,119,137,133,137,133,138,135,
138,135,140,130,140,130,141,115,141,114,142,114,144,115,143,128,143,129,146,112,147,112,149,152,148,152,149,155,149,156,152,112,152,112,153,114,153,112,156,136,
155,136,156,139,156,140,158,138,158,138,159,115,159,115,160,120,161,120,162,125,163,125,164,128,164,128,165,132,165,132,166,136,166,136,167,140,167,140,168,145,
168,145,169,158,170,160,172,158,172,158,173,130,173,130,172,124,170,123,168,115,165,114,163,112,163,110,161,108,161,104,165,102,165,98,168,92,169,92,170,82,171,
82,172,68,172,70,170,75,170,75,169,89,166,89,165,98,161,98,160,81,160,81,159,79,159,79,157,99,157,99,156,102,156,102,154,101,153,67,154,67,153,64,153],[67,88,99,
87,101,83,89,83,89,82,87,82,87,80,103,79,104,72,102,71,102,69,110,69,110,70,118,71,118,74,116,74,113,78,130,77,131,79,125,80,125,81,110,82,107,87,146,84,146,85,
153,86,156,89,153,90,151,93,151,100,150,100,149,108,141,114,134,114,131,110,125,108,124,106,133,106,134,107,134,106,137,106,139,104,140,97,141,97,140,89,137,89,
137,88,122,89,123,91,119,92,117,94,127,94,128,96,111,97,111,99,130,99,131,102,112,102,112,103,110,103,109,109,106,112,104,112,102,110,101,103,98,103,98,104,84,
103,84,101,101,100,101,98,88,98,88,96,98,96,98,95,94,94,92,91,80,91,79,92,79,98,80,98,79,109,73,110,73,109,69,108,68,105,71,102,71,98,70,98,70,94,69,94],[71,22,
95,21,94,18,92,18,91,16,88,15,89,13,104,15,104,17,103,17,104,21,105,20,115,20,116,19,116,14,114,13,115,10,129,13,129,15,125,19,145,18,145,19,150,20,150,22,126,
22,126,23,121,24,123,29,111,29,111,30,104,30,104,31,98,31,96,24,76,25,76,24,73,24],[89,130,101,131,104,133,104,136,103,137,96,137,93,134,91,134,89,132],[90,45,
103,47,103,48,105,48,106,52,105,53,98,53,98,52,94,51,92,48,90,48],[91,204,91,205,96,205,96,206,114,205,114,204,110,204,110,203,105,202,103,199],[94,33,121,32,
125,35,122,36,120,38,121,41,118,41,118,42,99,43,99,41,98,41,97,37,94,35],[99,90,102,92,102,95,106,95,111,91,111,90],[99,209,100,211,101,210,116,210,116,212,113,
212,113,213,100,213,99,215,112,215,112,214,117,214,119,211,119,207,100,208],[104,23,104,27,110,27,110,26,113,26,113,24,114,24,114,23],[104,36,105,39,113,38,113,
35,105,35],[112,45,120,45,120,46,128,47,129,51,127,53,120,52,120,51,114,49,112,47],[124,26,135,27,136,30,134,31,134,33,139,32,142,29,150,30,150,31,152,31,152,33,
134,35,134,38,138,38,138,39,146,38,148,36,148,34,152,34,152,37,155,40,152,42,131,42,131,41,127,40,127,30,124,28],[135,44,152,46,152,47,160,49,162,53,161,53,161,
55,153,55,149,52,146,52,146,51,138,48,137,46,135,46],[177,49,178,49,180,41,182,40,186,50,184,50,183,47,180,47,179,50,177,50],[177,102,178,102,180,94,182,93,186,
103,184,103,183,100,180,100,179,103,177,103],[177,128,179,128,181,135,183,133,184,128,186,128,186,138,184,138,184,134,183,134,183,137,180,138,179,132,178,132,
178,138,177,138],[178,23,180,24,181,27,185,24,185,26,182,29,182,33,181,33,180,27,178,26],[178,58,180,59,180,61,182,62,183,65,184,65,184,58,185,58,185,68,183,68,
183,66,181,65,180,62,179,62,179,68,178,68],[178,75,180,76,180,78,182,79,183,82,184,82,184,75,185,75,185,85,183,85,183,83,181,82,180,79,179,79,179,85,178,85],[
178,110,180,111,180,113,182,114,183,117,184,117,184,110,185,110,185,120,183,120,183,118,181,117,180,114,179,114,179,120,178,120],[178,146,185,145,185,147,180,
147,180,149,185,150,185,151,180,151,180,154,185,154,185,155,178,155],[178,182,180,180,183,180,185,182,185,184,183,182,180,182,180,184,185,185,184,190,178,189,
178,187,181,189,184,188,183,186,180,186,178,184],[178,198,179,198,179,202,184,202,184,198,185,198,185,208,184,208,184,204,179,204,179,208,178,208],[180,45,180,
46,183,46,182,43],[180,98,180,99,183,99,182,96],[181,163,182,163,182,173,181,173],[181,215,182,215,182,225,181,225]]];const origin=[-5.731,0,297.939],rotation=
Math.atan2(.911,30.925),wallWidth=Math.hypot(.911,30.925);const sides=[{name:'north',start:[0,0],end:[wallWidth,0],door:wallWidth/2-5.35,width:6.05,depth:2.65,
sign:[wallWidth/2-5.35,4.96,2.82,6.05*.94,2.45]},{name:'east',start:[wallWidth,0],end:[31.426,22.62],door:-2.7,width:10.50,depth:1.90,sign:[8.37,5,.19,1.43,3.30]}
];const endPane='062-face-east-062-east-vestibule-062-clear-pane-24',sideDoorPane='062-face-north-062-north-vestibule-062-clear-pane-14';const handles=key=>key===
endPane||key===sideDoorPane;function fit(key,source,spatial,geometry){if(!handles(key)||source.length!==28||source[21]!==196)return null;if(key===sideDoorPane){
if(source[20]!==44||Math.abs(source[5]-2.66)>.001)return null;const data=new Float32Array(source);data[5]+=.07;data[13]-=.035;return {data,count:1,geometry,
spatial:Y.Visibility.prepare(data,geometry)};}
if(source[20]!==44)return null;const data=new Float32Array(source);data.set(M.color('#aaada9'),16);data[20]=24;return {data,count:1,geometry,spatial};}
const northVestibule=sides[0],rampEnd=5.9,toeLevel=.035;function sidePoint(out,across){const u=wallWidth/2-northVestibule.door+northVestibule.width/2+out,v=-
northVestibule.depth/2-across,c=Math.cos(rotation),s=Math.sin(rotation);return [origin[0]+c*u+s*v,origin[2]-s*u+c*v];}
function passage(edge){if(edge.source!=='way/1192032389')return null;const s=edge.points[0],l=edge.points.at(-1),sf=s[1]<l[1];const path=[sf?s:l,sidePoint(2.17,
2.08),sidePoint(rampEnd+1.1,2.08),sidePoint(rampEnd+1.1,0),sidePoint(.44,0)];return sf?path:path.reverse();}
function northSideDoor(side,draw,cube){const frame=M.transform([side.door-side.width/2,0,side.depth/2],[1,1,1],-Math.PI/2);const add=(key,mesh,mat,tone,local)=>
draw('side-'+key,mesh,mat,tone,M.multiply(frame,local));const trim=(x,y,z,w,h,d,tone)=>add('door-frame',cube,29,tone,M.transform([x,y,z],[w,h,d]));const top=
3.18,sill=.45,head=2.71,doorHalf=.81,skin='#a9b2b1',stile='#c3cac2';for(const sign of [-1,1]){const edge=side.depth/2,mid=sign*(edge+doorHalf)/2;for(const [lo,
hi]of [[sill,1.30],[1.312,2.19],[2.202,top]])trim(mid,(hi+lo)/2,.065,edge-doorHalf,hi-lo,.12,skin);trim(sign*doorHalf,(sill+top)/2,.086,.092,top-sill,.125,stile);
const leaf=doorHalf-.055;for(const [y,h]of [[sill+.071,.142],[1.58,.092],[head,.092]])trim(sign*leaf/2,y,.09,leaf-.014,h,.102,stile);trim(sign*.033,(sill+head)/
2,.084,.050,head-sill,.13,stile);}
const start=.22,landing=1.48,end=rampEnd,halfWidth=1.12,stations=[[start,sill],[landing,sill],[end,toeLevel]],deck=new G.Geometry(),bottom=-.04;for(let i=1;i<
stations.length;i++){const [z0,h0]=stations[i-1],[z1,h1]=stations[i],w=halfWidth,a=[-w,h0,z0],b=[-w,h1,z1],c=[w,h1,z1],d=[w,h0,z0];deck.quad(a,b,c,d);deck.quad(
[-w,bottom,z0],[-w,bottom,z1],b,a);deck.quad([w,bottom,z1],[w,bottom,z0],d,c);}
deck.quad([-halfWidth,bottom,end],[halfWidth,bottom,end],[halfWidth,toeLevel,end],[-halfWidth,toeLevel,end]);const outer=3.04,turn=end+1.95;deck.quad([halfWidth,
.091,3.1635],[halfWidth,toeLevel,turn],[outer,toeLevel,turn],[outer,.053,3.1596]);deck.quad([-halfWidth,toeLevel,end],[-halfWidth,toeLevel,turn],[halfWidth,
toeLevel,turn],[halfWidth,toeLevel,end]);add('paving',deck,21,'#c3c0b3',M.identity());const cylinder=G.cylinder(8);const tube=(a,b,radius)=>{const delta=M.sub(b,
a),axis=M.norm(delta),ref=Math.abs(axis[1])>.9?[1,0,0]:[0,1,0],right=M.mul(M.norm(M.cross(axis,ref)),radius),fwd=M.cross(right,axis);add('handrail',cylinder,9,
'#a3aaa5',[...right,0,...delta,0,...fwd,0,...a,1]);};for(const sign of [-1,1]){const x=sign*(halfWidth-.075),tip=end-.12,level=z=>sill-(sill-toeLevel)*Math.max(
0,z-landing)/(end-landing);for(const lift of [.52,.94])for(const [a,b]of [[start,landing],[landing,tip]])tube([x,level(a)+lift,a],[x,level(b)+lift,b],lift>.6?.025:
.018);for(const z of [start+.04,landing,landing+(tip-landing)/3,landing+2*(tip-landing)/3,tip])tube([x,level(z),z],[x,level(z)+.94,z],.022);}}
function emit(engine){const root=M.transform(origin,[1,1,1],rotation),cube=G.box();for(const [index,side]of sides.entries()){const [x0,z0]=side.start,[x1,z1]=
side.end,yaw=Math.atan2(z1-z0,x0-x1),frame=M.multiply(root,M.transform([(x0+x1)/2,0,(z0+z1)/2],[1,1,1],yaw));const draw=(key,g,mat,tone,local=M.identity())=>
engine.add('yannan196-focus-'+side.name+'-'+key,g,M.multiply(frame,local),tone,[mat,196,0,0]);if(side.name==='north')northSideDoor(side,draw,cube);const casing=
new G.Geometry(),groove=new G.Geometry();const profile=[[3.185,.175],[3.225,.222],[3.29,.242],[3.34,.207],[3.76,.207],[3.82,.267],[3.875,.314],[3.968,.314],[
3.986,.276],[4.067,.276],[4.069,.338],[4.194,.338],[4.209,.302],[4.209,-.025]];const half=side.width/2,front=side.depth;for(const face of ['front','left',
'right']){const len=face==='front'?side.width:front,bays=face==='front'?Math.round(side.width/.91):Math.max(2,Math.round(front/.91));const point=(t,p)=>{const [
y,out]=p;if(face==='front')return [side.door+(2*t-1)*(half+out),y,front+out];return [side.door+(face==='left'?-1:1)*(half+out),y,face==='left'?t*(front+out):(1-
t)*(front+out)];};for(let bay=0;bay<bays;bay++){const lo=bay/bays+(bay?.009/len:0),hi=(bay+1)/bays-(bay+1<bays?.009/len:0);for(let j=1;j<profile.length;j++){
const g=j===9?groove:casing;g.quad(point(lo,profile[j-1]),point(hi,profile[j-1]),point(hi,profile[j]),point(lo,profile[j]));}}}
draw('recess',groove,24,'#566365');const [cx,cy,cz,w,h]=side.sign,cheeks=new G.Geometry(),depth=index===0?.082:.071;for(const ring of contours[index]){const pts=
[];for(let i=0;i<ring.length;i+=2)pts.push([(ring[i]/256-.5)*w,(.5-ring[i+1]/256)*h]);const n=pts.length,normals=pts.map((p,i)=>{const q=pts[(i+1)%n],dx=q[0]-p[
0],dy=q[1]-p[1],l=Math.hypot(dx,dy);return [-dy/l,dx/l];});const rimPts=index===0?pts.map((p,i)=>{const prev=normals[(i+n-1)%n],next=normals[i],x=prev[0]+next[0],
y=prev[1]+next[1],am=.011/Math.max(.74,x*next[0]+y*next[1]);return [p[0]+x*am,p[1]+y*am];}):pts;for(let i=0;i<n;i++){const j=(i+1)%n,a=pts[i],b=pts[j],u=rimPts[
i],v=rimPts[j];cheeks.quad([a[0],a[1],0],[b[0],b[1],0],[v[0],v[1],-depth],[u[0],u[1],-depth]);}}
draw('letter-returns',cheeks,24,index===0?'#dbcfaa':'#a58e67',M.transform([cx,cy,cz]));if(index===0)for(const off of [-1.88,-1.51,-.71,-.35,.37,.74,1.66,1.98])K.centerBox(
casing,cx+off,4.36,cz-depth-.043,.028,.32,.060);draw('folded-fascia',casing,24,'#b7bdba');}}
Y.YannanFocus={emit,handles,fit,passage,sidePoint};}
{const model=Y.Building053,face='053-face-2-box',portal='053-face-2-053-south-glazed-portal-',eastLabels='053-east-transom-labels-plane';const sources=new Map([
[face,[315,2520714963,83377396]],[portal+'box',[46,3365513457,1653704461]],[portal+'plane',[2,298152833,3172953421]],[eastLabels,[2,1207979354,1253541259]]]);
function fingerprint(data){const words=new Uint32Array(data.buffer,data.byteOffset,data.length);let hash=2166136261;for(let r=0;r<words.length;r+=28)for(let j=0;
j<24;j++)hash=Math.imul(hash^words[r+j],16777619);return hash>>>0;}
const centre=model.W/2,front=model.D-model.I,windowX=centre-32.20,a=model.world(0,0),b=model.world(1,0),angle=Math.atan2(a[1]-b[1],b[0]-a[0]);const south=(x,y,z,
w,h,d)=>{const p=model.world(centre+x,front+z);return M.transform([p[0],y,p[1]],[w,h,d],angle);};const east=(x,y,z,w,h,d)=>{const p=model.world(model.W-model.I+
z,model.D/2-x);return M.transform([p[0],y,p[1]],[w,h,d],angle+Math.PI/2);};const letters=[[[14,32,15,32,18,24,23,26,23,25,34,25,34,24,37,24,38,20,39,20,39,17,40,
17,39,13,43,13,43,14,46,15,46,18,41,22,41,24,42,23,50,23,54,27,54,30,49,30,49,31,46,31,46,32,43,32,44,29,45,29,45,26,22,28,21,32,19,33,18,36,15,35],[15,41,31,39,
30,36,32,35,33,36,35,34,35,32,31,33,31,34,25,34,23,31,29,31,29,30,34,30,34,29,39,29,42,32,41,35,38,35,37,37,35,37,36,39,45,38,45,37,51,37,51,38,54,39,53,42,43,
41,43,42,37,42,37,54,36,54,34,59,31,59,30,56,26,53,26,51,31,52,32,51,32,42,24,43,24,44,17,44,17,43,15,43],[22,16,25,16,25,17,28,18,28,24,24,23,23,19,22,19],[30,
14,34,15,35,18,36,18,34,23,30,19],[76,35,101,33,101,32,106,32,106,31,115,31,115,32,118,33,117,37,102,36,102,37,92,37,92,38,86,38,86,39,78,39,76,37],[138,36,141,
33,143,33,151,25,151,23,153,22,155,16,156,16,155,13,156,12,159,12,160,14,162,14,161,18,164,19,167,23,169,23,170,25,172,25,172,26,184,31,183,33,171,33,165,27,165,
25,159,20,157,22,157,24,161,24,162,25,162,29,167,29,169,31,169,34,167,35,167,38,166,38,165,42,168,39,171,39,173,41,173,43,167,45,167,47,172,48,175,51,175,55,171,
55,167,51,162,49,153,58,151,58,150,55,149,55,150,51,151,51,151,34,150,34,150,32,148,32,147,34,141,36,141,37,138,37],[152,29,152,31,161,30,161,29,157,28,156,25],
[155,34,155,36,156,35,162,35,163,36,163,33],[155,38,155,41,156,41,156,40,161,40,162,37,161,38],[155,43,155,50,160,49,160,47,157,47,156,44,163,45,164,44,164,43,
161,43,161,42],[202,32,203,32,205,26,216,27,216,26,219,26,219,18,216,15,216,13,222,13,224,15,223,23,228,19,228,16,232,16,234,18,233,21,231,21,228,24,225,24,225,
25,240,24,244,28,243,31,238,31,236,33,233,33,235,28,223,28,223,29,208,30,208,34,207,34,207,36,205,38,202,37],[204,53,218,52,218,48,212,48,211,47,213,45,218,45,
218,41,215,42,214,41,211,32,220,32,220,31,223,31,223,30,229,30,230,32,232,32,232,34,229,36,228,40,223,40,224,42,223,42,223,44,229,43,230,46,223,48,223,51,235,50,
235,51,238,52,238,55,223,54,223,55,213,55,213,56,209,56,208,57,208,56,204,55],[210,19,213,19,213,20,216,21,216,25,215,26,210,22],[217,34,217,38,221,38,221,37,
225,36,225,34]],[[4,42,5,42,5,40,6,40,7,36,8,36,8,34,10,33,10,31,11,31,11,29,10,29,9,25,8,25,8,23,7,23,7,21,5,20,5,17,10,17,10,18,11,18,11,20,12,20,12,22,13,22,
13,24,15,25,15,23,16,23,17,19,19,18,19,17,23,17,24,19,22,20,22,22,21,22,20,26,19,26,19,28,18,28,18,32,19,32,20,36,22,37,22,39,23,39,24,43,18,43,18,41,17,41,16,
37,15,37,15,35,13,36,13,38,12,38,12,40,11,40,11,42,10,42,10,43,4,43],[26,18,27,18,27,17,31,17,31,36,32,36,32,38,38,38,38,36,39,36,39,17,43,17,43,18,44,18,44,37,
43,37,43,40,40,42,40,43,36,43,36,44,34,44,34,43,30,43,28,40,27,40,27,38,26,38],[48,17,64,17,64,22,53,22,53,27,63,27,63,32,53,32,53,38,64,38,64,39,65,39,65,43,48,
43],[74,17,79,17,80,19,81,19,81,21,82,21,82,23,83,23,83,25,85,26,85,24,86,24,86,22,87,22,87,20,88,20,88,18,89,18,89,17,94,17,94,20,93,20,92,24,90,25,90,27,89,27,
88,31,87,31,87,43,82,43,82,32,81,32,81,30,80,30,79,26,77,25,77,23,76,23,75,19,74,19],[96,17,100,17,100,18,101,18,101,43,96,43],[112,22,113,22,113,20,115,19,115,
18,117,18,117,17,124,17,124,18,126,18,127,20,128,20,129,25,124,25,124,24,123,24,123,22,118,22,118,23,117,23,117,25,118,25,118,26,124,27,124,28,126,28,128,31,129,
31,130,36,129,36,129,40,126,42,126,43,122,43,122,44,120,44,120,43,116,43,116,42,114,42,114,40,113,40,113,39,112,39,112,34,117,34,117,37,118,37,118,38,122,39,122,
38,124,38,124,34,123,34,123,33,118,32,118,31,116,31,116,30,114,30,113,26,112,26],[133,17,137,17,137,18,138,18,138,27,145,27,145,18,146,18,146,17,150,17,150,43,
145,43,145,32,138,32,138,43,133,43],[154,18,155,18,155,17,159,17,159,43,154,43],[169,18,170,18,170,17,186,17,186,18,187,18,187,22,181,22,181,43,176,43,176,22,
169,22],[185,41,186,41,186,38,187,38,187,35,188,35,188,32,189,32,189,29,190,29,190,26,191,26,191,23,192,23,193,18,194,18,194,17,198,17,198,18,199,18,199,20,200,
20,200,23,201,23,201,26,202,26,202,29,203,29,203,32,204,32,204,35,205,35,205,38,206,38,207,43,202,43,202,42,201,42,200,37,192,37,192,39,191,39,191,42,190,42,190,
43,185,43],[194,29,194,33,198,33,198,30,197,30,197,27,196,27,196,26,195,26,195,29],[209,17,213,17,214,19,215,19,215,21,216,21,217,25,218,25,218,27,219,27,219,29,
220,29,220,31,222,32,222,17,226,17,226,43,221,43,221,41,219,40,219,38,218,38,217,34,216,34,216,32,215,32,215,30,213,29,213,43,209,43],[230,25,231,25,231,22,235,
19,235,18,237,18,237,17,244,17,244,18,246,18,248,21,249,21,250,25,245,26,243,22,238,22,237,24,236,24,236,26,235,26,235,34,236,34,236,36,238,37,238,38,244,38,244,
37,245,37,245,34,240,34,240,29,250,29,250,40,248,41,248,42,246,42,246,43,242,43,242,44,234,42,233,40,232,40,232,38,231,38,231,36,230,36]]];const signs=[{y:4.28,
z:.385,w:6.62,h:.91},{y:3.63,z:.395,w:6.12,h:.73}];function letterReturns(){const g=new G.Geometry();for(let j=0;j<letters.length;j++){const {y,z,w,h}=signs[j];
for(const path of letters[j])for(let i=0;i<path.length;i+=2){const k=(i+2)%path.length,x1=(path[i]/256-.5)*w,y1=y+(.5-path[i+1]/64)*h,x2=(path[k]/256-.5)*w,y2=y+
(.5-path[k+1]/64)*h;g.quad([x1,y1,z-.001],[x2,y2,z-.001],[x2,y2,z-.069],[x1,y1,z-.069]);}}
return g;}
function emit(engine,cube=G.box()){const key='xueyi179-focus-cladding-box';const box=(x,y,z,w,h,d,c,mat=24)=>engine.add(key,cube,south(x,y,z,w,h,d),c,[mat,179,0,
0]);const ebox=(x,y,z,w,h,d,c)=>engine.add(key,cube,east(x,y,z,w,h,d),c,[24,179,0,0]);const sheet=['#d4d4cd','#cccdc8','#d0d1cd','#cbccc7'];const panels=(l,r,lv,
v=0)=>{for(let i=1;i<lv.length;i++)box((l+r)/2,(lv[i]+lv[i-1])/2,.096,r-l-.014,lv[i]-lv[i-1]-.012,.13,sheet[(i+v)%sheet.length]);};const sideLv=[.85,1.58,2.18,
2.86,3.52,4.10,4.72,5.37,5.83];for(const side of [-1,1]){const strip=(l,r,lv,v=0)=>panels(side<0?-r:l,side<0?-l:r,lv,v);strip(2.88,windowX-.93,sideLv);strip(
windowX+.93,8.01,sideLv,2);strip(windowX-.93,windowX+.93,[.85,1.37,1.77],1);strip(windowX-.93,windowX+.93,[3.28,3.56],1);strip(windowX-.93,windowX+.93,[5.12,
5.53,5.83],1);for(let i=1;i<sideLv.length;i++)box(side*8.45,(sideLv[i-1]+sideLv[i])/2,.44,1.09,sideLv[i]-sideLv[i-1]-.016,1.01,sheet[i%4]);box(side*9.004,6.27,
.65,.010,.022,1.625,'#b0b2ad');}
panels(-2.90,2.90,[5.12,5.82],2);box(0,6.27,1.466,18,.022,.013,'#b0b2ad');for(const y of [3.50,3.72,4.45])box(0,y,.283,6.02,.038,.065,'#9b9e98');box(0,4.61,.074,
5.80,.075,.11,'#c6c8be');box(0,3.39,.077,5.80,.11,.11,'#c6c8be');for(const x of [-.91,.91])box(x,3.04,.065,.055,.65,.095,'#c1c4ba');for(const x of [-1.91,1.91])box(
x,1.79,.066,.064,1.87,.095,'#c8c9c0');box(3.96,2.51,.650,.75,.40,.030,'#c3b999');box(3.96,2.62,.671,.73,.115,.020,'#a7473d');box(3.96,2.12,.650,.70,.18,.030,
'#9ba78d');for(const y of [5.69,5.96])ebox(0,y,1.55,5.63,.046,.072,'#61695f');for(const x of [-2.27,-.77,.77,2.27])ebox(x,5.78,1.55,.048,.44,.072,'#626a61');
engine.add('xueyi179-focus-letter-returns',letterReturns(),south(0,0,0,1,1,1),'#993b35',[24,179,0,0]);}
function fit(key,source,spatial,geometry){if(!sources.has(key))return null;const [initial,oldHash,newHash]=sources.get(key),input=fingerprint(source),count=
source.length/28;if(input===newHash&&count===initial+(key===eastLabels?2:0))return null;if(input!==oldHash||count!==initial)throw Error(
'Unexpected Xueyi frontage rows in '+key);const data=new Float32Array(source.length+(key===eastLabels?56:0));data.set(source);const assign=(i,tr)=>data.set(tr,i*
28);const row=i=>{const r=source.subarray(i*28,i*28+28),p=model.local([r[12],r[14]]);return [p[0]-centre,r[13],p[1]-front,Math.hypot(r[0],r[2]),r[5],Math.hypot(
r[8],r[10])];};if(key===face){for(const [a,b,cx,lo,hi,nLo,nHi]of [[147,155,-windowX,1.26,3.26,1.77,3.28],[156,163,-windowX,3.65,5.47,3.56,5.12],[164,172,windowX,
1.26,3.26,1.77,3.28],[173,180,windowX,3.65,5.47,3.56,5.12]]){const sx=1.86/2.60,sy=(nHi-nLo)/(hi-lo);for(let i=a;i<=b;i++){const [x,y,z,w,h,d]=row(i);assign(i,
south(cx+(x-cx)*sx,nLo+(y-lo)*sy,z,w*sx,h*sy,d));}}
for(const i of [307,308]){const [x,y,z,w,h,d]=row(i);assign(i,south(x,3.42,z,1.85,.24,d));}
for(let i=294;i<=296;i++)assign(i,south((i-295)*1.93,4.255,-.08,.046,1.73,.085));assign(297,south(0,2.71,-.045,5.77,.077,.10));}else if(key===portal+'box'){for(
let i=0;i<24;i++){const [x,y,z,w,h,d]=row(i);assign(i,south(Math.sign(x)*(Math.abs(x)>5?7.53:3.96),y,z,w,h,d));}
assign(24,south(0,5.48,.13,5.83,.70,.30));assign(25,south(-2.88,2.985,.054,.065,4.27,.11));assign(26,south(0,1.78,.059,.062,1.86,.11));assign(27,south(2.88,
2.985,.054,.065,4.27,.11));assign(28,south(0,2.71,.063,5.80,.078,.12));assign(29,south(0,6.41,.65,18,1.18,1.62));assign(30,south(0,7.025,.65,18.04,.052,1.66));
for(let i=31;i<=37;i++)assign(i,south((i-34)*2,6.41,1.463,.016,1.18,.008));}else if(key===portal+'plane'){for(const [i,{y,z,w,h}]of signs.entries())assign(i,
south(0,y,z,w,h,1));}else {for(const [t,sRow,x]of [[2,1,-1.90],[3,0,1.89]]){data.set(source.subarray(sRow*28,(sRow+1)*28),t*28);assign(t,south(x,2.92,.114,.88,
.23,1));}}
if(fingerprint(data)!==newHash)throw Error('Incomplete Xueyi frontage fit in '+key);return {data,count:data.length/28,geometry,spatial:Y.Visibility.prepare(data,
geometry)};}
Y.XueyiFocus={emit,handles:key=>sources.has(key),fit};}
{const owner=128,sourceKey='035-east-main-box',prefix='xuewu128-focus-',widths=[.165,.356,.451,.547,.640,.827],opening=.081,sill=.53,head=3.93;function eastFrame(
){const ring=Y.Footprints.polygons(Y.CAMPUS.features.find(f=>f.properties.pickId===owner).geometry)[0][0];const end=ring.findIndex((pt,i)=>i>0&&pt[0]>-252&&ring[
i-1][0]>-252);if(end<1)throw Error('Missing Xuewu east edge');const [a,b]=[ring[end-1],ring[end]].sort((p,q)=>q[1]-p[1]);return {length:Math.hypot(b[0]-a[0],b[1]-
a[1]),root:M.transform([a[0],0,a[1]],[1,1,1],Math.atan2(a[1]-b[1],b[0]-a[0]))};}
function emit(engine){const {length,root}=eastFrame(),cube=G.box();const draw=(key,geom,x,y,z,w,h,d,c,mat)=>engine.add(prefix+key,geom,M.multiply(root,M.transform(
[x,y,z],[w,h,d],0)),c,[mat,owner,0,0]);const box=(x,y,z,w,h,d,c,mat=24,key='fittings')=>draw(key,cube,x,y,z,w,h,d,c,mat),bayWidth=length*.10;for(let i=0;i<=4;i++)box(
length*.30+i*bayWidth,2.1625,-.13,.53,3.925,.46,'#b4b5ac',24,'door-pier');for(let i=0;i<4;i++){const x=length*(.35+.10*i),clear=bayWidth-.53;box(x,2.53,-.202,
clear,.085,.15,'#74807b');box(x,3.53,-.202,clear,.10,.15,'#74807b');if(i===1||i===2){box(x,3.035,-.162,clear-.13,.86,.12,'#656d67');box(x,3.035,-.092,clear-.21,
.73,.033,'#d0af66',12);}else box(x,3.035,-.204,clear-.15,.86,.052,'#536265',5);}
for(const ratio of [widths[0],widths[5]]){const x=length*ratio,w=length*opening,h=head-sill;box(x,(sill+head)/2,-.265,w-.08,h-.08,.055,'#566b70',5);for(const side of [
-1,1])box(x+side*(w-.06)/2,(head+sill)/2,-.115,.082,h,.24,'#67756e');for(const y of [sill,1.28,2.19,3.08,head])box(x,y,-.11,w,.078,.24,'#838d85');}
for(const ratio of widths)box(ratio*length,5.06,.026,.077*length,1.20,.035,'#526265',5);const panel=new G.Geometry(),half=.44,metal=.035,R=.407,front=.045,
frameHalf=.048*length;const rect=(x0,y0,x1,y1)=>panel.quad([x0,y0,front],[x1,y0,front],[x1,y1,front],[x0,y1,front]);const ring=(rx,ry)=>{const p=(i,h)=>{const a=
i*Math.PI/16;return [(rx+h)*Math.cos(a),(ry+h)*Math.sin(a),front];};for(let i=0;i<32;i++)panel.quad(p(i,metal/2),p(i+1,metal/2),p(i+1,-metal/2),p(i,-metal/2));};
ring(.57/frameHalf,R);for(const y of [-.30,-.12,.12,.30]){const edge=.57/frameHalf*Math.sqrt(1-(y/R)**2);rect(-.97,y-metal/2,-edge,y+metal/2);rect(edge,y-metal/
2,.97,y+metal/2);}
for(const x of [-.97,0,.97])rect(x-.016,-half,x+.016,half);for(const r of [.165,.260,.356,.451,.547,.640,.734,.827])draw('ring-panels',panel,r*length,5.235,.31,
frameHalf,1,1,'#414c47',9);const chars=[[[[21,7],[29,19]],[[44,4],[51,18]],[[77,4],[66,22]],[[13,37],[16,25],[85,25],[81,39]],[[30,44],[69,42],[52,57]],[[51,55],
[52,82],[48,91],[35,88]],[[11,65],[88,62]]],[[[15,17],[83,13]],[[48,16],[42,38],[34,76]],[[20,44],[68,39],[65,77]],[[8,84],[89,78]]],[[[50,4],[39,19],[22,33],[7,
40]],[[48,9],[62,22],[76,30],[91,33]],[[49,25],[54,34]],[[31,35],[30,86],[47,77]],[[32,37],[70,34],[68,60],[31,63]],[[32,48],[67,46]],[[48,63],[57,73],[66,80],[
85,89]],[[76,60],[61,72]]],[[[25,10],[34,22]],[[50,3],[50,23]],[[78,9],[68,22]],[[11,37],[15,25],[86,25],[82,38]],[[33,38],[34,55]],[[34,38],[67,38],[66,55],[34,
55]],[[50,56],[50,83]],[[23,69],[78,67]],[[10,87],[89,84]]]];const lettering=new G.Geometry(),unit=.0125;chars.forEach((strokes,i)=>{const cx=widths[i+1]*length,
cy=5.47;for(const pts of strokes){const edges=pts.map(([x,y],j)=>{const prev=pts[Math.max(0,j-1)],next=pts[Math.min(pts.length-1,j+1)],dx=next[0]-prev[0],dy=
prev[1]-next[1],n=Math.hypot(dx,dy),th=j===pts.length-1?.029:.049,ox=-dy/n*th,oy=dx/n*th,px=cx+(x-50)*unit,py=cy+(50-y)*unit;return [[px+ox,py+oy,.403],[px-ox,
py-oy,.403]];});for(let j=1;j<edges.length;j++){const [a,b]=edges[j-1],[c,d]=edges[j];lettering.quad(b,d,c,a);}}});engine.add(prefix+'name',lettering,root,
'#983e38',[24,owner,0,0]);}
function signature(data){const w=new Uint32Array(data.buffer,data.byteOffset,data.length);let h=2166136261;for(const x of w)h=Math.imul(h^x,16777619);return h>>>0;
}
function fit(key,data,spatial,geometry){if(key!==sourceKey)return null;const rows=data.length/28,hash=signature(data);if((rows===129&&hash===1002552109)||(rows===
104&&hash===953289126))return null;const hasJoints=rows===171&&hash===364833957;if(!hasJoints&&!(rows===146&&hash===2520381182))throw Error(
'Unexpected Xuewu east facade rows');const offset=hasJoints?25:0,sidePanels=91+offset,firstPicket=96+offset,lastPicket=143+offset,{length}=eastFrame(),out=[];
for(let i=0;i<rows;i++){const row=data.subarray(i*28,(i+1)*28);if(row[21]!==owner)throw Error('Unexpected Xuewu facade owner');if(i>=firstPicket&&i<=lastPicket)continue;
if(i!==sidePanels&&i!==sidePanels+1){out.push(...row);continue;}
const left=i===sidePanels,oldW=length*.30,center=(left?.15:.85)*length,win=(left?widths[0]:widths[5])*length;const min=center-oldW/2,max=center+oldW/2,l=win-
length*opening/2,r=win+length*opening/2;for(const [a,b,lo,hi]of [[min,l,0,4.25],[r,max,0,4.25],[l,r,0,sill],[l,r,head,4.25]]){const sub=M.transform([((a+b)/2-
center)/oldW,((lo+hi)/2-2.125)/4.25,0],[(b-a)/oldW,(hi-lo)/4.25,1],0);out.push(...M.multiply(row.subarray(0,16),sub),...row.subarray(16));}}
const output=new Float32Array(out);return {data:output,count:output.length/28,geometry,spatial:Y.Visibility.prepare(output,geometry)};}
Y.XuewuFocus={emit,handles:key=>key===sourceKey,fit};}
{const seam=[-210.90,479.8],angle=.026,fr=K.yawFrame(seam,angle),grassW=6.0,deckW=7.25,halfD=4.40;function emit(engine){const apron=new G.Geometry(),grass=new G.Geometry(
),stone=new G.Geometry(),metal=new G.Geometry(),outlet=new G.Geometry(),level=.072,edging=.19;const rect=(mesh,x0,z0,x1,z1,y=level)=>mesh.quad(fr.at(x0,y,z0),fr.at(
x0,y,z1),fr.at(x1,y,z1),fr.at(x1,y,z0));const west=-11.9,east=deckW+.48,oN=-halfD-1.70,oS=halfD+1.72;rect(apron,west,oN,east,-halfD);rect(apron,west,halfD,east,
oS);rect(apron,west,-halfD,-grassW,halfD);rect(apron,deckW,-halfD,east,halfD);rect(apron,-grassW,-halfD,0,-halfD+edging);rect(apron,-grassW,halfD-edging,0,halfD);
rect(apron,-grassW,-halfD+edging,-grassW+edging,halfD-edging);rect(apron,-edging,-halfD+edging,0,halfD-edging);rect(grass,-grassW+edging,-halfD+edging,-edging,
halfD-edging,level-.011);const cols=4,rows=5,halfP=.19,bore=.065;for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){const l=i*deckW/cols,r=(i+1)*deckW/cols,n=-halfD+
2*halfD*j/rows,s=-halfD+2*halfD*(j+1)/rows,x=(l+r)/2,z=(n+s)/2;rect(stone,l,n,r,z-halfP);rect(stone,l,z+halfP,r,s);rect(stone,l,z-halfP,x-halfP,z+halfP);rect(
stone,x+halfP,z-halfP,r,z+halfP);const ringPt=(k,sq)=>{const a=Math.PI/4-k*Math.PI/8,dx=Math.cos(a),dz=Math.sin(a),rad=sq?halfP/Math.max(Math.abs(dx),Math.abs(
dz)):bore;return fr.at(x+dx*rad,level,z+dz*rad);};const center=fr.at(x,level-.006,z);for(let k=0;k<16;k++){const a=ringPt(k,true),b=ringPt(k+1,true),c=ringPt(k+
1,false),d=ringPt(k,false);metal.quad(a,b,c,d);outlet.tri(center,d,c);}}
K.addParts(engine,'site-walk-xuewu128-east-',{paths:apron,lawn:grass,'spray-deck':stone,inserts:metal,outlets:outlet},{paths:['#b9b8ab',26],lawn:['#839268',0],
'spray-deck':['#aaa99f',26],inserts:['#797e78',9],outlets:['#404641',9]},M.identity(),128);}
Y.XuewuEastCourt={emit,approach:()=>({p:[-184.0,502.2755],yaw:-1.158,pitch:-.018})};}})(YY);
