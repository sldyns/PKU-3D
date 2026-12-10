/* M2c2 Runtime Offline-West: 24 offline-eligible builders (Zhibeizi..PerimeterPolish). */
(function (Y){'use strict';const M=Y.M,G=Y.Geo,K=Y.M2c2RuntimeKit;{const defaults={pitch:2.50,pier:.50,eave:2.20,insetBottom:.86,insetTop:1.83,ridgeDepth:2.01,
ridgeRise:.66,tileCount:22,seed:1,leftExtra:0,rightExtra:0,closeEave:false};const surfaces={greyBrick:['#c5cbcc',24],greyBrickCool:['#bec5c6',24],joints:[
'#9da5a6',24],lowerBrick:['#a6adae',24],stoneFoot:['#798385',21],bed:['#666665',21],sand:['#b9b8b5',21],ash:['#a8adb2',21],pink:['#b4adb0',21],cream:['#c9c8c5',
21],smoke:['#969ba1',21],clay:['#4f5c65',25],cap:['#9ba5ad',25],lip:['#7f8a91',25]};function build(options={}){const cfg={...defaults,...options},{pitch,pier,
eave,insetBottom,insetTop,ridgeDepth,ridgeRise,tileCount,seed,leftExtra,rightExtra}=cfg;if(![pitch,pier,eave,insetBottom,insetTop,ridgeDepth,ridgeRise,leftExtra,
rightExtra].every(Number.isFinite)||!(pitch>pier&&pier>0&&insetBottom>0&&insetTop>insetBottom&&eave>insetTop&&leftExtra>=0&&rightExtra>=0&&ridgeDepth>0&&
ridgeRise>0&&Number.isInteger(seed)&&Number.isInteger(tileCount)&&tileCount>3))
throw Error('Invalid exterior bay dimensions');const groups=Object.fromEntries(Object.keys(surfaces).map(k=>[k,new G.Geometry()])),half=pitch/2,heightScale=eave/
2.2,frontL=-half-leftExtra,frontR=half+rightExtra,random=K.lcg(seed);const lo=-half+pier/2,hi=half-pier/2,box=(k,x0,x1,y0,y1,z0,z1)=>K.quadBox(groups[k],x0,x1,
y0,y1,z0,z1);box('joints',frontL,frontR,0,eave,-.32,-.022);box('stoneFoot',frontL,frontR,0,.23*heightScale,-.35,.014);box('lowerBrick',frontL,frontR,.23*
heightScale,.61*heightScale,-.328,.002);box('bed',lo,hi,insetBottom,insetTop,-.022,-.003);for(let row=0;row<4;row++){const h=.086*heightScale,y=.257*heightScale+
row*h,w=.37*heightScale;for(let x=frontL-(row%2)*w*.5;x<frontR;x+=w){const l=Math.max(frontL,x+.003),r=Math.min(frontR,x+w-.003);if(r-l>=.008&&random()>=.35)groups[
random()<.17?'stoneFoot':'lowerBrick'].quad([l,y,.006],[r,y,.006],[r,y+h-.004,.006],[l,y+h-.004,.006]);}}
const brickH=.068*heightScale,joint=.0035*heightScale;const courses=(x0,x1,y0,y1)=>{for(let row=0;y0+row*brickH<y1-.003;row++){const lower=y0+row*brickH,upper=
Math.min(lower+brickH-joint,y1),brickW=.26*heightScale,start=x0-(row%2)*brickW/2;for(let x=start;x<x1;x+=brickW){const l=Math.max(x0,x+joint/2),r=Math.min(x1,x+
brickW-joint/2);if(r-l>.004)groups[(row+Math.round(x/brickW)*3)%7===0?'greyBrickCool':'greyBrick'].quad([l,lower,0],[r,lower,0],[r,upper,0],[l,upper,0]);}}};
courses(frontL,frontR,.61*heightScale,insetBottom);courses(frontL,lo,insetBottom,insetTop);courses(hi,frontR,insetBottom,insetTop);courses(frontL,frontR,
insetTop,eave-.06*heightScale);const stoneKeys=['sand','ash','pink','cream','smoke'],points=[];for(let row=0;row<6;row++){const cols=[9,10,8,9,10,9][row];for(
let i=0;i<cols;i++)points.push([lo+(i+.04+.92*random())/cols*(hi-lo),insetBottom+(row+.04+.92*random())/6*(insetTop-insetBottom),(random()-.5)*.018*heightScale**2]);
}
const clip=(poly,nx,ny,bound)=>{const res=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=a[0]*nx+a[1]*ny-bound,db=b[0]*nx+b[1]*
ny-bound;if(da<=0)res.push(a);if((da<0)!==(db<0)){const t=da/(da-db);res.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);}}return res;};let stones=0;const blend=(
a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],area2=poly=>Math.abs(poly.reduce((n,a,i)=>{const b=poly[(i+1)%poly.length];return n+a[0]*b[1]-a[1]*b[0];},0));
const placeStone=(poly,isWedge)=>{if(poly.length<3||area2(poly)<.0004*heightScale**2)return;const mid=poly.reduce((sum,v)=>[sum[0]+v[0]/poly.length,sum[1]+v[1]/
poly.length],[0,0]),chipped=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length];chipped.push(a);if(Math.hypot(a[0]-b[0],a[1]-b[1])>.13*
heightScale&&random()<.86)chipped.push(blend(blend(a,b,.28+.4*random()),mid,.012+.055*random()));}
const baseDepth=isWedge?.003+.012*random():.007+.018*random(),stone=groups[stoneKeys[Math.floor(random()*stoneKeys.length)]];const edge=chipped.map(p=>[...blend(
p,mid,.025+.075*random()),-.002]),face=edge.map(p=>[...blend(p,mid,(isWedge?.09:.06)+.12*random()),baseDepth+random()*.006]);const centre=[...blend(mid,poly[
Math.floor(random()*poly.length)],.12),baseDepth+.003+.010*random()],mineralRing=face.map(v=>[...blend(v,centre,.40+.22*random()),baseDepth+.014*(random()-.42)]);
for(let i=0;i<face.length;i++){const j=(i+1)%face.length;stone.quad(edge[i],edge[j],face[j],face[i]);if(isWedge)stone.tri(face[i],face[j],centre);else {stone.quad(
face[i],face[j],mineralRing[j],mineralRing[i]);stone.tri(mineralRing[i],mineralRing[j],centre);}}
stones++;};for(const a of points){let poly=[[lo,insetBottom],[hi,insetBottom],[hi,insetTop],[lo,insetTop]];for(const b of points)if(a!==b&&poly.length)poly=clip(
poly,2*(b[0]-a[0]),2*(b[1]-a[1]),b[0]**2+b[1]**2-b[2]-a[0]**2-a[1]**2+a[2]);if(poly.length<3)continue;const main=[],offcuts=[];for(let i=0;i<poly.length;i++){
const prev=poly[(i+poly.length-1)%poly.length],p=poly[i],next=poly[(i+1)%poly.length],aa=blend(p,prev,.22+.22*random()),bb=blend(p,next,.22+.22*random());if(
random()<.41&&area2([aa,p,bb])>.0021*heightScale**2){main.push(aa,bb);if(random()<.89)offcuts.push([aa,p,bb]);}else main.push(p);}
placeStone(main,false);for(const joint of offcuts)placeStone(joint,true);}
const pitchZ=ridgeDepth+.15;for(let row=0;row<8;row++){const f=t=>[eave+.045*heightScale+ridgeRise*(.78*t+.22*t*t),.15-t*pitchZ],a=f(row/8),b=f((row+1)/8);
groups.clay.quad([frontL,...a],[frontR,...a],[frontR,...b],[frontL,...b]);}
box('lowerBrick',frontL,frontR,eave-.066*heightScale,eave+.012*heightScale,-.32,.075);box('lip',frontL,frontR,eave+.010*heightScale,eave+.047*heightScale,-.32,
.15);const ridge=eave+.045*heightScale+ridgeRise;box('lip',frontL,frontR,ridge-.007,ridge+.067,-ridgeDepth-.055,-ridgeDepth+.055);return {groups,frontL,frontR,
stoneCount:stones};}
Y.ZhibeiziWallFields={build,surfaces};}
{const owner=847,prefix='zhibeizi-west-',origin=[367.57146,475.56357],axis=[.050284,.998735],normal=[-.998735,.050284],yaw=Math.atan2(-axis[1],axis[0]);const bays=
[[-8.38173,2.60055,.51610,.25805,0,25,21],[-5.78118,2.60055,.51610,0,0,23,20],[-3.18064,2.60055,.51610,0,.28179,25,19],[3.02458,2.90181,.62455,.23201,0,27,29],[
5.92639,2.90181,.62455,0,0,25,30],[8.82821,2.90181,.62455,0,.24839,28,31]];const point=(u,d)=>[origin[0]+axis[0]*u+normal[0]*d,origin[1]+axis[1]*u+normal[1]*d];
const contactRole=key=>key===prefix+'wall-body'||key===prefix+'gate-closed'||key===prefix+'gate-piers'||key===prefix+'gate-pillows'?'wall':key===prefix+
'gate-treads'?'apron':null;function build(terrain=Y.CampusTerrain){const fields=Y.ZhibeiziWallFields,batches=new Map(),partRows=[];const foot=(u,d)=>terrain.height(
...point(u,d))+.02,datum=foot(0,0),anchor=(x,z)=>terrain.objectHeight(owner,x,z),frame=M.transform([origin[0],datum-anchor(...origin),origin[1]],[1,1,1],yaw);
const batch=(key,color,material)=>{if(!batches.has(key))batches.set(key,{g:new G.Geometry(),color,material});return batches.get(key).g;};const box=(g,x0,x1,y0,
y1,z0,z1)=>K.quadBox(g,x0,x1,y0,y1,z0,z1);const addInstance=(key,geo,u,d,y,scale,color,material)=>{const [x,z]=point(u,d);partRows.push({key:prefix+key,g:geo,
matrix:M.transform([x,datum+y-anchor(x,z),z],scale,yaw),color,material});};const tile={top:new G.Geometry(),lip:new G.Geometry()};{const width=.114*.33,depth=
2.16,rise=.66,lipProjection=.055,steps=8,curves=6,base=t=>[rise*(.78*t+.22*t*t),-depth*t],arc=(a,r,k)=>[width*r*Math.cos(k*Math.PI/curves),a[0]+width*r*.86*Math.sin(
k*Math.PI/curves),a[1]];for(let j=0;j<steps;j++){const near=base(j/steps),far=base((j+1)/steps);for(let k=0;k<curves;k++){const a=arc(near,1,k),b=arc(near,1,k+1),
c=arc(far,.89,k+1),d=arc(far,.89,k);tile.top.quad(b,a,d,c);if(j===0){const end=[near[0]-.008,near[1]+lipProjection],ea=arc(end,1.08,k),eb=arc(end,1.08,k+1);tile.lip.quad(
eb,ea,a,b);tile.lip.tri([0,end[0],end[1]],ea,eb);}else tile.lip.quad(a,b,arc(near,.89,k+1),arc(near,.89,k));}}}
for(const [u,pitch,pier,leftExtra,rightExtra,tileCount,seed]of bays){const bay=fields.build({pitch,pier,leftExtra,rightExtra,tileCount,seed,insetBottom:.77,
insetTop:1.92});for(const [finish,mesh]of Object.entries(bay.groups)){if(!mesh.v.length)continue;const [color,material]=fields.surfaces[finish],g=batch(finish===
'joints'?'wall-body':'wall-'+finish,color,material),v=mesh.v;for(let k=0;k<v.length;k+=24){const pts=[],uv=[];for(let j=k;j<k+24;j+=8){const x=v[j]+u,y=v[j+1],z=
v[j+2],dy=y<.77?(foot(x,z)-datum-.035)*(1-Math.max(y,0)/.77):0;pts.push([x,y+dy,z]);uv.push([v[j+6],v[j+7]]);}
g.tri(pts[0],pts[1],pts[2],uv);}}
const cell=(bay.frontR-bay.frontL)/tileCount;for(let i=0;i<tileCount;i++){const cx=u+bay.frontL+(i+.5)*cell,sc=[cell/.114,1,1];addInstance('wall-tile-roll',tile.top,
cx,.15,2.245,sc,i%5===0?'#929ca4':'#9ba5ad',25);addInstance('wall-tile-mouth',tile.lip,cx,.15,2.245,sc,'#7f8a91',25);}}
const tread=batch('gate-treads','#a7a49a',18),closed=batch('gate-closed','#a53a2b',20),piers=batch('gate-piers','#344d43',20),timber=batch('gate-timber',
'#84382e',20);const painted=batch('gate-paint','#3c6c70',20),blue=batch('gate-blue','#384d68',20),trim=batch('gate-trim','#b6a57c',20),pillows=batch(
'gate-pillows','#bbb9ad',18);const plank=batch('gate-recess','#762d27',20),roof=batch('gate-clay','#697076',25),caps=batch('gate-roll','#9a9fa0',25),cheeks=
batch('gate-gable','#a34235',20);const step=(x0,x1,d0,d1,top)=>{const loop=[[x0,d1],[x1,d1],[x1,d0],[x0,d0]],low=loop.map(([x,z])=>[x,foot(x,z)-datum-.035,z]),
hi=loop.map(([x,z])=>[x,top,z]);tread.quad(...hi);for(let i=0;i<4;i++){const j=(i+1)%4;tread.quad(low[i],low[j],hi[j],hi[i]);}};step(-1.45,1.27,.61,1.14,.108);
step(-1.60,1.34,-.43,.615,.218);box(tread,-.74,.74,.218,.277,-.33,-.065);box(closed,-1.53,1.285,.218,2.69,-.37,-.278);for(const [a,b]of [[-.664,-.006],[.006,
.664]])box(closed,a,b,.277,2.64,-.278,-.222);box(plank,-.006,.006,.277,2.64,-.278,-.247);for(const [a,b]of [[-1.31,-.677],[.678,1.19]]){box(closed,a,b,.218,2.65,
-.279,-.21);box(plank,a+.06,b-.06,.56,1.78,-.212,-.198);box(closed,a+.086,b-.086,.588,1.751,-.2,-.185);}
for(const [cx,outer]of [[-1.29,-1.61],[1.20,1.34]]){const lo=cx-.122,hi=cx+.122;box(piers,Math.min(outer,lo),Math.max(outer,hi),.19,2.67,-.31,.095);box(piers,lo,
hi,.218,3.07,.075,.345);box(timber,lo+.032,hi-.032,.41,2.73,.346,.359);for(const y of [2.41,2.77,2.995]){box(painted,lo-.016,hi+.016,y,y+.125,.342,.377);box(
trim,lo+.04,hi-.04,y+.032,y+.084,.377,.388);}}
box(timber,-1.52,1.43,2.58,3.22,-.34,.24);box(painted,-1.48,1.39,2.68,3.105,.241,.255);box(timber,-1.31,1.22,2.73,3.04,.255,.267);for(const x of [-.92,0,.9]){
box(blue,x-.245,x+.245,2.805,2.985,.267,.276);box(trim,x-.207,x+.207,2.822,2.969,.276,.284);box(timber,x-.176,x+.176,2.836,2.955,.284,.292);}
const band=(g,a,b,w,d)=>{const x=b[0]-a[0],y=b[1]-a[1],sc=w/(2*Math.hypot(x,y)),nx=-y*sc,ny=x*sc;g.quad([a[0]-nx,a[1]-ny,d],[b[0]-nx,b[1]-ny,d],[b[0]+nx,b[1]+ny,
d],[a[0]+nx,a[1]+ny,d]);};for(const side of [-1,1])for(const dx of [-.055,.055]){const cx=side*.90+dx,cy=2.896,nodes=[[cx-.06,cy],[cx,cy-.049],[cx+.06,cy],[cx,
cy+.049]];for(let i=0;i<4;i++)band(trim,nodes[i],nodes[(i+1)%4],.012,.295);}
for(const sign of [-1,1]){const cx=sign<0?-1.29:1.2,q=[[cx-sign*.52,2.66],[cx-sign*.36,2.54],[cx-sign*.22,2.48],[cx+.066*sign,2.48],[cx+.066*sign,2.68]];if(sign<
0)q.reverse();for(let i=1;i+1<q.length;i++)painted.tri([...q[0],.35],[...q[i],.35],[...q[i+1],.35]);for(const dx of [0,.12,.24])box(blue,cx-sign*dx-.087,cx-sign*
dx+.087,2.99+dx,3.10+dx,.28,.46+dx*.38);}
for(const cx of [-.83,.81]){box(pillows,cx-.15,cx+.15,.218,.32,.23,.62);box(pillows,cx-.125,cx+.125,.32,.55,.267,.55);const outline=[];for(let i=0;i<=10;i++){
const a=i*Math.PI/10;outline.push([cx+.126*Math.cos(a),.56+.16*Math.sin(a)]);}
const f=outline.map(([x,y])=>[x,y,.548]),b=outline.map(([x,y])=>[x,y,.275]);for(let i=0;i+1<f.length;i++){pillows.tri([cx,.54,.548],f[i],f[i+1]);pillows.tri([cx,
.54,.275],b[i+1],b[i]);pillows.quad(f[i],b[i],b[i+1],f[i+1]);}}
const half=2.2,center=-.08,depth=1.82,front=.87,back=front-2*depth,nx=24,nt=8;const roofPt=(u,t,side)=>[u,3.22+.79*(.66*t+.34*t*t)+.22*Math.pow(Math.abs((u-
center)/half),5)*(.7+.3*(1-t)),side===1?front-depth*t:back+depth*t];for(const side of [1,-1])for(let i=0;i<nx;i++)for(let j=0;j<nt;j++){const a=center-half+2*
half*i/nx,b=center-half+2*half*(i+1)/nx,u0=j/nt,v0=(j+1)/nt,face=[roofPt(a,u0,side),roofPt(b,u0,side),roofPt(b,v0,side),roofPt(a,v0,side)];roof.quad(...(side===
1?face:face.reverse()));}
for(const side of [1,-1])for(let i=0;i<nx;i++){const x0=center-half+2*half*i/nx,x1=center-half+2*half*(i+1)/nx,a=roofPt(x0,0,side),b=roofPt(x1,0,side),d=a[2]-
.055*side,face=[[x0,3.125,d],[x1,3.125,d],[x1,b[1]-.022,d],[x0,a[1]-.022,d]];timber.quad(...(side===1?face:face.reverse()));}
box(timber,center-half+.06,center+half-.06,3.12,3.235,-.91,.833);for(let i=0;i<nx;i++){const cx=center-half+(i+.5)*2*half/nx,y=roofPt(cx,0,1)[1];box(timber,cx-
.04,cx+.04,y-.085,y-.018,.72,.856);}
const ridgeTube=(a,b,r,g,sides=9)=>{const line=M.norm(M.sub(b,a)),v=M.norm(M.cross(Math.abs(line[1])>.9?[1,0,0]:[0,1,0],line)),w=M.cross(line,v),p=(q,k)=>q.map(
(n,i)=>n+r*(v[i]*Math.cos(k*2*Math.PI/sides)+w[i]*Math.sin(k*2*Math.PI/sides)));for(let k=0;k<sides;k++)g.quad(p(a,k),p(a,k+1),p(b,k+1),p(b,k));};for(const side of [
1,-1])for(let i=0;i<nx;i++){const cx=center-half+(i+.5)*2*half/nx,r=.055;for(let j=0;j<nt;j++){const a=roofPt(cx,j/nt,side),b=roofPt(cx,(j+1)/nt,side),crest=(p,
k,t)=>[p[0]+r*t*Math.cos(k*Math.PI/6),p[1]+r*t*Math.sin(k*Math.PI/6),p[2]];for(let k=0;k<6;k++){const q=[crest(a,k+1,1),crest(a,k,1),crest(b,k,.88),crest(b,k+1,
.88)];caps.quad(...(side===1?q:q.reverse()));if(j===0){const a0=crest(a,k,1),b0=crest(a,k+1,1),d=[0,0,.035*side];caps.quad(...(side===1?[M.add(b0,d),M.add(a0,d),
a0,b0]:[M.add(a0,d),M.add(b0,d),b0,a0]));const disk=[M.add(a,d),M.add(a0,d),M.add(b0,d)];if(side<0)disk.reverse();caps.tri(...disk);}}}}
for(const sign of [-1,1]){const x=center+sign*(half-.055);for(const side of [1,-1])for(let j=0;j<nt;j++){const a=roofPt(x,j/nt,side),b=roofPt(x,(j+1)/nt,side);
ridgeTube(a,b,.081,caps);const face=[[a[0],3.11,a[2]],[b[0],3.11,b[2]],b,a];cheeks.quad(...(sign*side>0?face:face.reverse()));}}
for(let i=0;i<nx;i++)ridgeTube(roofPt(center-half+2*half*i/nx,1,1),roofPt(center-half+2*half*(i+1)/nx,1,1),.075,caps);const rows=[...batches].map(([key,{g,color,
material}])=>({key:prefix+key,g,matrix:frame,color,material})).concat(partRows);return {rows,datum,point,bays};}
function emit(engine,terrain=Y.CampusTerrain){const scene=build(terrain);for(const row of scene.rows)engine.add(row.key,row.g,row.matrix,row.color,[row.material,
owner,0,0]);}
Y.ZhibeiziWestFrontage={build,emit,contactRole,point,bays,origin};}
{const owner=178,keys=new Set(['052-face-2-052-painted-eave-box','052-face-2-052-painted-eave-cyl8_1']),angle=Math.atan2(3.497,66.282),c=Math.cos(angle),s=Math.sin(
angle);const origin=[114.689+1.65*c+17.99*s,114.665-1.65*s+17.99*c],stations=[1.55,4.73,8.00,11.79,15.42,18.77,22.30];const frame=(u,y,v)=>M.transform([origin[0]+
u*c+v*s,y,origin[1]-u*s+v*c],[1,1,1],angle);function fit(key,source,g){if(!keys.has(key))return null;const data=new Float32Array(source.length);let n=0;for(let i=
0;i<source.length;i+=28){const st=(source[i+12]-origin[0])*c-(source[i+14]-origin[1])*s,h=source[i+13],brace=Math.abs(h-10.84)<.001,block=[10.90,11.06,10.99].some(
y=>Math.abs(y-h)<.001);if(source[i+21]===owner&&st>1&&st<23.8&&(key.endsWith('-box')?block:brace))continue;data.set(source.subarray(i,i+28),n);n+=28;}
if(n===source.length)return null;const kept=data.subarray(0,n);return {geometry:g,data:kept,count:n/28,spatial:Y.Visibility.prepare(kept,g)};}
const sections=[[-.06,.00,.32],[.03,-.035,.34],[.15,-.043,.36],[.24,-.036,.38],[.30,-.008,.39],[.34,.038,.40],[.35,.09,.405],[.41,.102,.41],[.58,.126,.42],[.70,
.147,.438],[.77,.177,.49],[.82,.225,.53],[.855,.30,.53],[.875,.41,.50],[.88,.462,.479]];function corbel(){const g=new G.Geometry(),hw=.14;for(let i=1;i<sections.length;
i++){const [a,lo,hi]=sections[i-1],[b,l,h]=sections[i];for(const x of [-hw,hw]){const p=[[x,lo,a],[x,hi,a],[x,h,b],[x,l,b]];g.quad(...(x>0?p:p.reverse()));}g.quad(
[-hw,lo,a],[hw,lo,a],[hw,l,b],[-hw,l,b]);g.quad([-hw,hi,a],[-hw,h,b],[hw,h,b],[hw,hi,a]);}
for(const [z,l,h]of [sections[0],sections.at(-1)]){const p=[[-hw,l,z],[-hw,h,z],[hw,h,z],[hw,l,z]];g.quad(...(z<0?p:p.reverse()));}
return g;}
function linework(bands){const g=new G.Geometry();for(const [line,width,offset=0]of bands)for(const x of [-.141,.141]){const sides=line.map(([z,y],i)=>{const prev=
line[Math.max(0,i-1)],next=line[Math.min(line.length-1,i+1)],dz=next[0]-prev[0],dy=next[1]-prev[1],d=Math.hypot(dz,dy);return [offset+width,offset-width].map(t=>
[x,y+dz*t/d,z-dy*t/d]);});for(let j=1;j<sides.length;j++){const p=[sides[j-1][0],sides[j-1][1],sides[j][1],sides[j][0]];g.quad(...(x>0?p.reverse():p));}}
return g;}
function purlin(end){const g=new G.Geometry(),rad=.095;for(let i=0;i<16;i++){const a=i*Math.PI/8,b=(i+1)*Math.PI/8,p=(x,t)=>[x,.505+rad*Math.cos(t),.525+rad*
Math.sin(t)];g.quad(p(0,a),p(0,b),p(end,b),p(end,a));g.tri([0,.505,.525],p(0,b),p(0,a));g.tri([end,.505,.525],p(end,a),p(end,b));}
return g;}
function emit(engine){const body=corbel(),lower=[[-0.0155,0.0344],[0.0092,0.0238],[0.0349,0.0149],[0.0613,0.0078],[0.0885,0.0025],[0.1162,-0.0006],[0.1442,-
0.0016],[0.1726,-0.0003],[0.2011,0.0036],[0.223,0.009],[0.2426,0.0165],[0.2601,0.026],[0.2753,0.0375],[0.2881,0.0511],[0.2986,0.0669],[0.3158,0.1384],[0.3614,
0.1472],[0.5609,0.1745],[0.6271,0.1855],[0.6681,0.1947],[0.7073,0.2075],[0.7254,0.2156],[0.7419,0.2251],[0.7566,0.2362],[0.7692,0.249],[0.7776,0.2621],[0.7837,
0.277],[0.7876,0.2936],[0.7896,0.3115],[0.7898,0.3307],[0.7885,0.3509],[0.7821,0.3935]];const scroll=[[-0.0168,0.1995],[0.3404,0.2483],[0.5048,0.2683],[0.5206,
0.3924],[0.6498,0.4134],[0.6789,0.3953],[0.6678,0.3344],[0.6282,0.3397],[0.6269,0.3649]];const cream=linework([[lower,.024]]),gold=linework([[lower,.009,.035],[
scroll,.011]]),add=(key,mesh,m,col)=>engine.add('wenshi-south-eave-'+key,mesh,m,col,[24,owner,0,0]);for(const u of stations){const m=frame(u,10.76,0);add(
'corbel',body,m,'#3f7061');add('edge',cream,m,'#a9bcb2');add('line',gold,m,'#c0ae79');}
add('purlin',purlin(stations.at(-1)),frame(0,10.76,0),'#84443b');}
Y.WenshiEave={keys,fit,emit,stations};}
{const baseKey='snow1105-hewn-base',stoneColour='#d8d5c6',width=1.24,height=.70,depth=.24,tabletZ=-.62,seat=.42,inkScaleX=width/2.1;const frame=()=>Y.CAMPUS.features.find(
f=>f.properties.pickId===1105).properties.centre;function greyStone(){const g=new G.Geometry(),outline=[[-.46,-.32],[-.32,-.46],[.12,-.49],[.41,-.42],[.49,-.22],
[.48,.07],[.50,.27],[.42,.43],[.22,.48],[.06,.46],[-.11,.50],[-.30,.46],[-.46,.34],[-.50,.13],[-.48,-.09]];const front=[[.405,.414,.386,.334,.01,.19],[.451,.460,
.435,.397,-.10,.22],[.464,.479,.444,.414,-.21,.13],[.479,.493,.461,.433,-.19,.26],[.477,.495,.475,.448,-.16,.18],[.472,.489,.487,.434,-.10,.30],[.466,.489,.481,
.393,-.13,.15],[.479,.494,.456,.394,-.10,.22],[.480,.491,.440,.399,-.09,.14],[.469,.472,.427,.399,-.13,.13],[.456,.457,.428,.400,-.06,.32],[.401,.418,.396,.370,
.02,.22],[.340,.356,.343,.298,.00,.17]];const rings=[[],[],[],[],[]],section=pts=>pts.forEach((p,k)=>rings[k].push(p));const orig=i=>{const [x,z]=outline[i],low=
[x*.91,-.5,z*.90],hip=[x*(.96+.035*Math.sin(i*1.7)),-.08+.16*Math.sin(i*2.19),z*(.98+.025*Math.cos(i*2))];section([low,low.map((v,k)=>(v+hip[k])/2),hip,[x*.89,
.32+.10*Math.sin(i*1.83),z*.81],[x*.78,.5,z*.66]]);};for(let i=0;i<=6;i++)orig(i);for(let j=front.length-1;j>=0;j--){const x=(j-6)/15,[foot,knee,lip,crest,lipY,
crestY]=front[j];section([[x*.91,-.5,foot*.92],[x*.98,-.29,knee],[x,lipY,lip],[x*.96,crestY,crest],[x*.78,.5,crest*.80]]);}
for(let i=12;i<outline.length;i++)orig(i);const bottom=rings[0],table=rings[4];for(let i=0;i<bottom.length;i++){const j=(i+1)%bottom.length;for(let k=0;k<rings.length-
1;k++){const lo=rings[k],hi=rings[k+1];g.tri(lo[i],hi[i],lo[j]);g.tri(lo[j],hi[i],hi[j]);}g.tri([0,.5,0],table[j],table[i]);g.tri([0,-.5,0],bottom[i],bottom[j]);
}
return g;}
function stoneParts(){const [cx,cz]=frame(),at=(x,y,z,sz)=>M.transform([cx-x,y,cz-z],sz,Math.PI);return [[at(0,seat+height/2,tabletZ,[width,height,depth]),
stoneColour],[at(.005,.135,.65,[1.37,.024,.72]),'#a9a69c'],[at(-.005,.135,1.327,[1.37,.024,.606]),'#a9a69c']];}
function emit(engine){const [cx,cz]=frame(),h=.34,add=(k,g,m,c,mat)=>engine.add(k,g,m,c,[mat,1105,0,0]);add(baseKey,greyStone(),M.transform([cx,seat-h/2,cz+.48],
[2.18,h,1.21],Math.PI),'#86847d',22);const outline=[[-.86,-1.22],[.85,-1.22],[1.28,-.91],[1.39,-.29],[1.32,.27],[1.14,.75],[.97,1.55],[.72,1.67],[-.75,1.65],[-
1.03,1.48],[-1.18,.79],[-1.35,.30],[-1.39,-.37],[-1.24,-.94]];const soil=new G.Geometry(),inner=[],outer=[],buried=[];for(const [u,v]of outline){inner.push([cx-
u*.81,.13,cz-v*.81]);outer.push([cx-u,Math.abs(u)>1.07?.04:.126,cz-v]);buried.push([cx-u,.026,cz-v]);}
for(let i=0;i<inner.length;i++){const j=(i+1)%inner.length;soil.tri([cx,.13,cz],inner[j],inner[i]);soil.quad(inner[i],inner[j],outer[j],outer[i]);soil.quad(
outer[i],outer[j],buried[j],buried[i]);}
add('site-walk-snow-earth',soil,M.identity(),'#877666',24);}
function fitLegacyBox(row,i){const d=Math.hypot(row[i+8],row[i+10]),idx=Math.abs(d-.24)<.001&&Math.abs(row[i+5]-1)<.001?0:Math.abs(d-3.4)<.001?1:Math.abs(d-1.65)<
.001?2:-1;if(idx<0)return;const [m,c]=stoneParts()[idx];row.set(m,i);row.set(M.color(c),i+16);}
function fitLegacyLabel(rows,i){if(rows[i+21]!==1105||rows[i+20]!==8)return false;const [cx,cz]=frame();if(Math.abs(rows[i+14]-(cz+.603))>.001)return false;rows[
i]*=inkScaleX;rows[i+5]*=height;rows[i+12]=cx+(rows[i+12]-cx)*inkScaleX;rows[i+13]=seat+height*(rows[i+13]-.40);rows[i+14]=cz-tabletZ-depth/2-.003;return true;}
Y.SnowMemorial={emit,baseKey,fitLegacyBox,fitLegacyLabel};}
{const green='site-walk-wusi-track-apron',red='site-walk-wusi-track-insets',west=[[309.512,555.150],[317.847,698.840]];const east=[[321.930,538.018],[325.619,
615.975],[327.788,664.697],[329.590,698.263]],courts=[288,198,287],runs=[[557,623],[637,693]],north=west[0][1],south=east[3][1],clamp=t=>Math.max(0,Math.min(1,t));
const lineX=(a,b,z)=>a[0]+(b[0]-a[0])*((z-a[1])/(b[1]-a[1])),courtSeg=z=>z<east[1][1]?0:z<east[2][1]?1:2;const section=z=>{const i=courtSeg(z),inset=312.85+
.0548*(z-569);return [lineX(...west,z),inset,inset+4,lineX(east[i],east[i+1],z)];};function courtHeight(z,oh){const i=courtSeg(z),at=k=>oh(courts[k],lineX(east[
k],east[k+1],z),z)+.20;for(let k=1;k<east.length-1;k++){const t=z-east[k][1]+.5;if(t>=0&&t<=1)return at(k-1)*(1-t)+at(k)*t;}
return at(i);}
function heightAt(x,z,oh){const [l,,,r]=section(z),tr=oh(248,l,z)+.15;return tr+(courtHeight(z,oh)-tr)*clamp((x-l)/(r-l));}
const breaks=[north,...runs.flat(),south];for(const [,z]of east.slice(1,-1))breaks.push(z-.5,z,z+.5);breaks.sort((a,b)=>a-b);const stations=[north];for(let i=1;
i<breaks.length;i++){const sp=breaks[i]-breaks[i-1],steps=Math.ceil(sp/4);for(let j=1;j<=steps;j++)stations.push(breaks[i-1]+sp*j/steps);}
function surface(key,oh){const mesh=new G.Geometry(),corners=z=>section(z).map(x=>[x,heightAt(x,z,oh),z]);let prev=corners(north);for(let i=1;i<stations.length;
i++){const z=stations[i],cur=corners(z),mid=(z+stations[i-1])/2,hasInset=runs.some(([a,b])=>a<mid&&mid<b);for(let j=0;j<3;j++)if((hasInset&&j===1)===(key===red))mesh.quad(
prev[j],cur[j],cur[j+1],prev[j+1]);prev=cur;}
return mesh;}
function emit(engine){const h=Y.CampusTerrain?.ready?Y.CampusTerrain.objectHeight:()=>0;for(const [key,c]of [[green,'#7c9d8b'],[red,'#b57264']])engine.add(key,
surface(key,h),M.identity(),c,[11,248,0,0]);}
Y.WusiTrackApron={heightAt,surface,handles:k=>k===green||k===red,emit};}
{const edges=[[321.930,538.018],[325.619,615.975],[327.788,664.697],[329.590,698.263]],owners=[288,198,287],transverse=[-.06313,-.05395,-.05325,-.05325],shift=-
2.8,prefix='wusi-track-fence-';function station(p,id){const k=owners.indexOf(id);if(k<0)return null;const [a,b]=edges.slice(k,k+2),t=(p[1]-a[1])/(b[1]-a[1]);
return (t<-.00003||t>1.00003||Math.abs(a[0]+t*(b[0]-a[0])-p[0])>.003)?null:{k,t};}
const move=(p,{k,t})=>[p[0]+shift,p[1]+shift*(transverse[k]+t*(transverse[k+1]-transverse[k]))];const adjusted=edges.map((p,i)=>[p[0]+shift,p[1]+shift*
transverse[i]]),source=['way/880624093','way/531129100','way/880624092'];function align(runs){if(!runs||runs.some(s=>s.source==='wusi-track-court-return'))return runs;
const present=new Set(),out=runs.map(s=>{const k=owners.indexOf(s.pickId);if(k<0||s.source!==source[k])return s;const a=station(s.a,s.pickId),c=station(s.c,s.pickId);
if(!a||!c)return s;present.add(k);return {...s,a:move(s.a,a),c:move(s.c,c),height:k===1?2.545:s.height};});if(!present.size)return runs;for(let i=1;i<edges.length;
i++)if(present.has(i-1))out.push({a:adjusted[i],c:edges[i],height:3.8,mesh:true,source:'wusi-track-court-return',pickId:i===1?288:287,campus:false});return out;
}
function fitBoxes(key,data,spatial,geometry){if(key!=='box')return null;const removed=[],moved=[];for(let i=0;i<data.length;i+=28){if(data[i+20]!==29||!owners.includes(
data[i+21])||Math.abs(data[i])>.065*Math.hypot(data[i],data[i+2]))continue;const st=station([data[i+12],data[i+14]],data[i+21]);if(!st)continue;const sx=Math.hypot(
data[i],data[i+2]),sy=data[i+5],sz=Math.hypot(data[i+8],data[i+10]),upright=sy>3&&sx<.1&&sz<.1,bar=sx>2.1&&sx<2.45&&sy>0&&sy<.07&&sz<.07;if(!upright&&!bar)continue;
if(st.k===1)removed.push(i/28);else moved.push([i/28,move([data[i+12],data[i+14]],st)]);}
if(!removed.length&&!moved.length)return null;const rows=data.slice(),bounds=spatial.slice();for(const [r,p]of moved){const i=r*28,j=r*5;bounds[j]+=p[0]-rows[i+
12];bounds[j+2]+=p[1]-rows[i+14];rows[i+12]=p[0];rows[i+14]=p[1];}
if(!removed.length)return {data:rows,spatial:bounds,count:rows.length/28,geometry};return K.filterRows(rows,bounds,removed,geometry);}
function wireField(g,a,b,lo,hi){const w=b-a,h=hi-lo;for(const sign of [-1,1]){const slope=sign*.095/.085,low=Math.min(0,-slope*w),high=h+Math.max(0,-slope*w);
for(let j=Math.ceil(low/.095);j<=Math.floor(high/.095);j++){const y=j*.095,x0=Math.max(0,Math.min(-y/slope,(h-y)/slope)),x1=Math.min(w,Math.max(-y/slope,(h-y)/
slope));if(x1-x0>=.0001)K.tube(g,[a+x0,lo+y+x0*slope,sign*.0009],[a+x1,lo+y+x1*slope,sign*.0009],.0018,3);}}}
function panel(g,start,end,hasPost){const a=start+.103,b=end-.103,lo=.11,hi=2.468,r=.055,pts=[];if(hasPost)K.tube(g,[start,-.018,0],[start,2.545,0],.039,8);for(
const [x,y,ang]of [[b-r,lo+r,-90],[b-r,hi-r,0],[a+r,hi-r,90],[a+r,lo+r,180]])for(let j=0;j<=3;j++){const t=(ang+j*30)*Math.PI/180;pts.push([x+r*Math.cos(t),y+r*
Math.sin(t),0]);}
for(let i=0;i<pts.length;i++)K.tube(g,pts[i],pts[(i+1)%pts.length],.0175,6);for(const [p,q]of [[start,a],[b,end]])for(const y of [lo+.16,hi-.16])K.tube(g,[p,y,0],
[q,y,0],.012,4);wireField(g,a+.022,b-.022,lo+.022,hi-.022);}
function emit(engine){const [north,south]=adjusted.slice(1,3),len=Math.hypot(south[0]-north[0],south[1]-north[1]),point=s=>north.map((v,k)=>v+(south[k]-v)*s/len),
shade='#456c69',start=6.97,finish=start+11.612;const add=(k,g,a,b,id,sc=1)=>engine.add(prefix+k,g,M.transform([a[0],0,a[1]],[sc,1,1],Math.atan2(a[1]-b[1],b[0]-a[
0])),shade,[29,id,0,0]);for(const [group,[a,b,n]]of [[0,start,2],[start,finish,[56,36,57,56]],[finish,len,9]].entries()){const weights=Array.isArray(n)?n:Array(
n).fill(1),sum=weights.reduce((p,q)=>p+q,0),g=new G.Geometry();let x=0;for(let i=0;i<weights.length;i++){const next=x+(b-a)*weights[i]/sum;panel(g,x,next,group!==
0||i!==0);x=next;}
add(group,g,point(a),point(b),198);}
for(let i=1;i<edges.length;i++){const a=adjusted[i],b=edges[i],length=-shift,g=new G.Geometry();for(let j=1;j<Math.ceil(length/.22);j++){const x=length*j/Math.ceil(
length/.22);K.tube(g,[x,.08,0],[x,3.72,0],.009,4);}
for(let y=.44;y<3.67;y+=.25)K.tube(g,[0,y,0],[length,y,0],.0075,4);for(const y of [.22,3.72])K.tube(g,[0,y,0],[length,y,0],.0325,6);add('return',g,a,b,i===1?288:
287,Math.hypot(b[0]-a[0],b[1]-a[1])/length);}}
const bed=(x,z,h,oh)=>!Y.WusiTrackApron?h(x,z)+.02:(z>=555.150&&z<=699.0)?Y.WusiTrackApron.heightAt(x,Math.min(z,698.263),oh):(z>=537.5&&z<555.150&&x>=318&&x<=
327)?(()=>{const s=Y.WusiTrackApron.heightAt(x,555.150,oh),n=oh(288,x,z)+.20,t=Math.max(0,Math.min(1,(z-538.018)/(555.150-538.018)));return n+(s-n)*t;})():h(x,z)+
.02;function placement(key,row,i,h,oh){const x=row[i+12],z=row[i+14];if(key.startsWith(prefix)){const y=bed(x,z,h,oh),ux=row[i],uz=row[i+2],gs={0:6.97,1:11.612,
2:30.18}[key.slice(prefix.length)]||-shift;row[i+1]=(bed(x+ux*gs,z+uz*gs,h,oh)-y)/gs;return y;}
if(key!=='box'||row[i+20]!==29||![287,288].includes(row[i+21]))return;const k=owners.indexOf(row[i+21]),a=adjusted[k],b=adjusted[k+1],t=(z-a[1])/(b[1]-a[1]);if(
t<-.00003||t>1.00003||Math.abs(x-a[0]-t*(b[0]-a[0]))>.003||Math.abs(row[i])>.065*Math.hypot(row[i],row[i+2]))return;return bed(x,z,h,oh)-.16;}
Y.WusiCourtFence={align,fitBoxes,emit,placement};}
{const owner=117,body='031-single-storey-south-lobby-box',detail='031-single-storey-south-lobby-031-lobby-door-detail-box',prefix='shaoyuan4-lobby-';const yaw=
Math.atan2(1.599,48.654),root=M.transform([-426.643,0,225.422],[1,1,1],yaw),west=28.81,east=35.61,north=11.732,south=17.30,door=14.85,sill=.53;const metal=
'#404643',glass='#788782',base='#a57f68',stone='#a9a59a',handles=key=>key===body||key===detail,tr=(u,y,v,w,h,d)=>M.multiply(root,M.transform([u,y,v],[w,h,d],0));
function shell(box){const width=east-west,middle=(west+east)/2,bay=width/6;box(middle,.17,south,width,.72,.12,base,24);for(let i=0;i<6;i++){const x=west+(i+.5)*
bay,low=i===1?1.34:sill;box(x,(low+2.94)/2,south,bay,2.94-low,.042,['#8a9387','#67736e','#8b9384','#75827e','#70807e','#80908c'][i],28);if(i===1)box(x,(sill+low)/
2,south,bay,low-sill,.075,'#c6baa2',24);}
for(let i=0;i<=6;i++)box(west+i*bay,1.74,south,width*.007,2.45,.085,metal,29);for(const y of [sill,1.34,2.14,2.94])box(middle,y,south,width,.046,.086,metal,29);
box(middle,3.065,south,width,.23,.14,'#a69d8c',24);for(const [start,end]of [[north,door-.90],[door+.90,south]]){const v=(start+end)/2;box(east,1.74,v,.050,2.42,
end-start,glass,28);for(const z of [start,v,end])box(east,1.74,z,.090,2.42,.046,metal,29);for(const y of [sill,1.34,2.14,2.94])box(east,y,v,.09,.046,end-start,
metal,29);box(east,.17,v,.12,.72,end-start,base,24);}
box(east,3.065,(north+south)/2,.14,.23,south-north,'#a69d8c',24);}
function leaves(box){const plane=east-.18;for(const z of [door-.45,door+.45])box(plane,1.60,z,.045,2.14,.85,'#536866',28);for(const z of [door-.90,door+.90])box(
east-.09,1.735,z,.21,2.41,.055,metal,29);box(plane,1.60,door,.07,2.14,.045,metal,29);box(plane,2.805,door,.045,.27,1.79,glass,28);for(const y of [sill,2.67,2.94])box(
plane,y,door,.095,.047,1.80,metal,29);for(const z of [door-.12,door+.12])box(plane+.06,1.54,z,.055,.29,.027,'#9daba4',29);}
function fit(key,rows,spatial,geometry){if(!handles(key))return null;const bodyBucket=key===body,legacy=i=>rows[i+21]===owner&&(bodyBucket?Math.abs(Math.hypot(
rows[i],rows[i+2])-6.80)<.001&&Math.abs(rows[i+5]-3.10)<.001:Math.abs(rows[i+5]-.15)<.001);let found=false;for(let i=0;i<rows.length;i+=28)if(legacy(i)){found=
true;break;}
if(!found)return null;const out=[];for(let i=0;i<rows.length;i+=28){const r=rows.subarray(i,i+28);if(r[21]!==owner||bodyBucket&&(Math.abs(r[5]-.16)<.001||Math.abs(
Math.hypot(r[0],r[2])-.10)<.001&&Math.abs(Math.hypot(r[8],r[10])-(south-north))<.001))out.push(...r);}
(bodyBucket?shell:leaves)((u,y,v,w,h,d,tone,mat)=>out.push(...tr(u,y,v,w,h,d),...M.color(tone),1,mat,owner,0,0,0,0,1,1));const data=new Float32Array(out);return {
data,geometry,spatial:Y.Visibility.prepare(data,geometry),count:data.length/28};}
function emit(engine){const cube=G.box(),terrain=engine.terrain||Y.CampusTerrain,box=(k,u,y,v,w,h,d,t,m)=>engine.add(prefix+k,cube,tr(u,y,v,w,h,d),t,[m,owner,0,
0]);const landing=east+1.86,flightEnd=landing+1.02,rampEnd=45.60,split=13.24,apron=.010;const ground=(u,v)=>{const p=M.apply(root,[u,0,v,1]);return terrain?.ready?
terrain.height(p[0],p[2])-terrain.objectHeight(owner,p[0],p[2]):0;};const strip=(k,u0,u1,v0,v1,y0,y1)=>{const g=new G.Geometry(),p=[[u0,y0[0],v0],[u0,y0[1],v1],
[u1,y1[1],v1],[u1,y1[0],v0]];g.quad(...p);for(let i=0;i<4;i++){const a=p[i],b=p[(i+1)%4];g.quad(b,a,[a[0],-.40,a[2]],[b[0],-.40,b[2]]);}engine.add(prefix+k,g,
root,stone,[24,owner,0,0]);};for(let i=0;i<4;i++){const inner=i===3?east-.205:flightEnd-(i+1)*.34-.001,outer=flightEnd-i*.34,top=apron+(sill-apron)*(i+1)/4;box(
'steps',(inner+outer)/2,(top-.36)/2,(split+south)/2,outer-inner,top+.36,south-split,stone,24);}
box('steps',(east-.205+landing)/2,(sill-.36)/2,(north+split)/2,landing-(east-.205),sill+.36,split-north,stone,24);const road=Y.CAMPUS.features.find(f=>f.properties.id===
'way/240832230'),ribbon=G.ribbon(road.geometry.coordinates,road.properties.width,.12).v;const toLocal=(x,z)=>[(x+426.643)*Math.cos(yaw)-(z-225.422)*Math.sin(yaw),
(x+426.643)*Math.sin(yaw)+(z-225.422)*Math.cos(yaw)],edge=[];for(let j=0;j<ribbon.length;j+=48)edge.push(toLocal(ribbon[j],ribbon[j+2]));edge.push(toLocal(
ribbon.at(-40),ribbon.at(-38)));edge.sort((a,b)=>a[0]-b[0]);const streetV=u=>{const i=edge.findIndex(p=>p[0]>=u),a=edge[i-1],b=edge[i];return a[1]+(b[1]-a[1])*(
u-a[0])/(b[0]-a[0]);};const end=rampEnd+1.42,clamp=t=>Math.max(0,Math.min(1,t)),rampPaving=(u,v)=>ground(u,v)+.14,ends=[rampPaving(rampEnd,north),rampPaving(
rampEnd,split)];const paving=new G.Geometry(),curb=new G.Geometry(),joints=new G.Geometry();const top=(u,v)=>{const r=streetV(u),h=ground(u,v),toe=clamp(1-Math.max(
0,u-flightEnd,west+3.4-u)/2.05),wk=h+.14+(apron-(h+.14))*toe*clamp(1-Math.max(0,v-south)/(r-south-.16)),ct=h+.12+.082*Math.min(clamp((u-west)/1.3),clamp((end-u)/
1.3));return wk+(ct-wk)*clamp((v-r+.85)/.69);};const stops=[west,east,flightEnd,rampEnd,end,...edge.map(p=>p[0]).filter(u=>u>west&&u<end)].sort((a,b)=>a-b),
stations=[west];for(let i=1;i<stops.length;i++){const a=stops[i-1],b=stops[i],n=Math.ceil((b-a)/1.12);for(let j=1;j<=n;j++)stations.push(a+(b-a)*j/n);}
const patch=(g,a,b,v0,v1)=>{const vx=(u,v)=>[u,top(u,v),v];g.quad(vx(a,v0(a)),vx(a,v1(a)),vx(b,v1(b)),vx(b,v0(b)));};for(let i=1;i<stations.length;i++){const a=
stations[i-1],b=stations[i],rd=u=>streetV(u)-.16,rows=[];if(a>=rampEnd-.0001)rows.push(()=>north);if(a>=flightEnd-.0001)rows.push(()=>split,()=>15.27);for(let k=
0;k<=4;k++)rows.push(u=>south+(rd(u)-south)*k/4);for(let j=1;j<rows.length;j++){const lo=rows[j-1],hi=rows[j],seam=u=>hi(u)-.013;patch(paving,a,b-.014,lo,seam);
patch(joints,b-.014,b,lo,hi);patch(joints,a,b-.014,seam,hi);}
patch(curb,a,b,rd,streetV);const outer=u=>[u,top(u,streetV(u)),streetV(u)],A=outer(a),B=outer(b);curb.quad(B,A,[a,ground(a,A[2])-.04,A[2]],[b,ground(b,B[2])-.04,
B[2]]);}
K.addParts(engine,prefix,{apron:paving,'paving-joints':joints,kerb:curb},{apron:['#aea99d',24],'paving-joints':['#817f75',24],kerb:['#c6c1b3',24]},root,owner);
strip('ramp',landing,rampEnd,north,split,[sill,sill],ends);const rail='#9ba39d';for(const [j,v]of [north+.10,split-.10].entries()){const len=rampEnd-landing,
delta=ends[j]-sill;for(let i=0;i<=5;i++)box('metal',landing+len*i/5,sill+delta*i/5+.425,v,.047,.85,.047,rail,29);for(const h of [.49,.85]){const m=tr((landing+
rampEnd)/2,sill+delta/2+h,v,len,.037,.037);m[1]=delta;engine.add(prefix+'metal',cube,m,rail,[29,owner,0,0]);}}
for(const z of [door-1.45,door,door+1.45])box('metal',east+.77,2.84,z,1.62,.105,.075,rail,29);box('canopy',east+.77,2.918,door,1.64,.045,3.22,'#879a96',28);}
function collect(key,geometry,rows,Y,court,wall,paving){const floor=key===prefix+'steps'||key===prefix+'ramp'||key===prefix+'apron'||key===prefix+
'paving-joints'||key===prefix+'kerb';if(!floor&&!handles(key)&&key!==prefix+'metal')return;const v=geometry().v;for(let i=0;i<rows.length;i+=28){if(rows[i+21]!==
owner)continue;const m=rows.subarray(i,i+16);for(let j=0;j<v.length;j+=24){const tri=[0,8,16].map(k=>M.apply(m,[v[j+k],v[j+k+1],v[j+k+2],1]).slice(0,3)),normal=
M.cross(M.sub(tri[1],tri[0]),M.sub(tri[2],tri[0])),len=Math.hypot(...normal);if(floor){if(normal[1]>.95*len)paving(tri);}else if(Math.abs(normal[1])<.10*len)wall(
owner,tri);}}}
Y.ShaoyuanFourLobby={handles,fit,emit,collect};}
{const prefix='wusi-field-entry-',materials=new Map([['plinth',['#c4c2b6',24]],['frame',['#46594f',29]],['mesh',['#54695b',29]],['gate',['#52665b',29]],[
'tennis-end',['#49675c',29]],['service-gate',['#424e46',29]],['asphalt',['#9a9f96',15]],['threshold',['#b8917e',30]],['apron',['#7c9d8b',11]],['service-paving',
['#97958d',55]]]);const southEnd=[211.716,567.875],turn=[214.38,564.966],trackNose=[214.22,561.384],corner=[214.244,542.936],returnEnd=[224.17,542.302],courtEnd=
[228.46523529411766,536.5491176470588];const tennisPost=[329.590-2.8,698.263+2.8*.05325],tennisEnd=[tennisPost[0]+(325.90-324.94)/(703.89-683.79)*(703.89-
tennisPost[1]),703.89];const gates=[{centre:[223.963,537.984],along:[.051,.9987],half:1.08},{centre:[214.970,558.470],along:[.0467,.9989],half:1.19}];const offset=
(p,dir,d)=>[p[0]+dir[0]*d,p[1]+dir[1]*d];for(const g of gates){g.north=offset(g.centre,g.along,-g.half);g.south=offset(g.centre,g.along,g.half);}
const [main,side]=gates,trackWest=[230.3,538.018+(230.3-321.93)*(535.375-538.018)/(363.795-321.93)],frontageLen=Math.hypot(trackWest[0]-returnEnd[0],trackWest[1]-
returnEnd[1]);const trackCheek=returnEnd.map((v,k)=>v+3.46*(trackWest[k]-v)/frontageLen),northCheek=[223.78,534.44],serviceWest=[218.66,542.654],service=[
returnEnd,serviceWest];const screens=[[courtEnd,northCheek],[northCheek,main.north],[main.south,returnEnd],[serviceWest,corner],[corner,side.north],[side.south,
trackNose],[trackNose,turn],[turn,southEnd],[trackCheek,trackWest]];const leaves=gates.flatMap(g=>[g.north,g.south].map(p=>[p,offset(p,[g.along[1],-g.along[0]],
g.half-.09)]));function align(runs){if(!runs||runs.some(r=>r.source===prefix+'enclosure'))return runs;const add=(pairs,wall)=>pairs.map(([a,c])=>({a,c,source:
prefix+(wall?'enclosure':'open-leaf'),pickId:248,campus:false,mesh:true,height:wall?2.56:1.89,...(wall?{style:'masonry'}:{})}));return runs.concat(add(screens,
true),add(leaves,false),[{a:service[0],c:service[1],source:prefix+'closed-leaf',pickId:248,campus:false,mesh:false,height:2.17},{a:tennisPost,c:tennisEnd,source:
prefix+'tennis-end',pickId:287,campus:false,mesh:true,height:3.8}]);}
const sideInnerN=offset(side.north,[.9989,-.0467],2.53),sideInnerS=offset(side.south,[.9989,-.0467],2.53);const asphalt=[[[211.95,536.49],[223.84,535.76],main.north,
main.south,returnEnd,corner,[212.28,543.04]],[[212.06,555.03],[214.76,554.99],side.north,side.south,[212.18,559.78]]];const threshold=[[main.north,[228.848,
537.807],[228.848,543.627],returnEnd,main.south],[side.north,sideInnerN,sideInnerS,side.south]];const curve=[[266.041,542.248],[262.156,542.537],[258.406,
542.925],[255.101,543.492],[251.924,544.28],[248.875,545.435],[245.485,546.689],[242.274,548.322],[239.225,550.065],[236.406,551.841],[234.126,553.651],[231.948,
555.617],[229.796,558.115],[228.088,560.613],[224.979,560.791],[216.678,561.246],[214.509,561.368]];const standWest=[182.329,572.683],standFront=[208.775616,
571.353747],standMiddle=[210.773094,571.253351],standTrack=[215.035390,571.039120];const streetSouth=x=>559.380+(x-171.418)*(557.3332-559.380)/(214.0564-171.418),
serviceCourt=[[182,streetSouth(182)],[212.12,streetSouth(212.12)],[212.18,559.78],side.south,trackNose,turn,southEnd,standFront,standWest];const serviceKey=
prefix+'service-paving',courtSW=[228.848,543.627],courtNW=[228.848,537.807],apronTip=[266.041,543.627+(535.375-543.627)*(266.041-228.848)/(363.795-228.848)];
function courtApron(height,oh){const g=new G.Geometry(),east=363.795,footballWest=321.930;const edge=x=>{const u=(x-courtNW[0])/(east-courtNW[0]),north=courtNW[
1]+(530.290-courtNW[1])*u;let south=courtSW[1]+(535.375-courtSW[1])*u;const pw=Math.max(0,Math.min(1,(x-(footballWest-4))/4));south+=(538.018+(x-footballWest)*(
535.375-538.018)/(east-footballWest)-south)*pw;const ww=Math.max(0,Math.min(1,(apronTip[0]+3-x)/3)),sr=height(x,south)+.02+.17*ww,sy=sr+(oh(288,x,south)+.20-sr)*
pw;return [[x,oh(289,x,north)+.20,north],[x,sy,south]];};const breaks=[courtNW[0],apronTip[0],apronTip[0]+3,footballWest-4,footballWest,east];let prev=edge(
breaks[0]);for(let j=1;j<breaks.length;j++){const start=breaks[j-1],sp=breaks[j]-start,n=Math.ceil(sp/2);for(let i=1;i<=n;i++){const next=edge(start+sp*i/n);g.quad(
prev[0],prev[1],next[1],next[0]);prev=next;}}
return {v:Float32Array.from(g.v),detailWidth:0};}
const apron=[[corner,returnEnd,courtSW,apronTip,...curve,trackNose,side.south,sideInnerS,sideInnerN,side.north],[trackNose,curve.at(-1),standTrack,standMiddle,
standFront,southEnd,turn]];const caps=ring=>Y.Footprints.capTriangles([[...ring,ring[0]]]),westWeight=p=>(p[0]-returnEnd[0])/(courtSW[0]-returnEnd[0]),
northWeight=p=>1-(p[1]-(courtSW[1]+(p[0]-courtSW[0])*(apronTip[1]-courtSW[1])/(apronTip[0]-courtSW[0])))/2;function apronFaces(ring){let faces=caps(ring);for(
const cut of [westWeight,p=>westWeight(p)-1,northWeight,p=>northWeight(p)-1,p=>westWeight(p)-northWeight(p)]){const next=[];for(const poly of faces){const vals=
poly.map(cut);if(Math.min(...vals)>=-1e-9||Math.max(...vals)<=1e-9){next.push(poly);continue;}
const l=[],r=[];for(let i=0;i<poly.length;i++){const j=(i+1)%poly.length,a=poly[i],b=poly[j],u=vals[i],v=vals[j];if(u>=-1e-9)l.push(a);if(u<=1e-9)r.push(a);if((
u>1e-9&&v<-1e-9)||(u<-1e-9&&v>1e-9)){const p=a.map((n,k)=>n+(b[k]-n)*u/(u-v));l.push(p);r.push(p);}}
next.push(l,r);}
faces=next;}
return faces.flatMap(p=>p.slice(2).map((c,i)=>[p[0],p[i+1],c]));}
const streetCut={bounds:[211.9,535.7,228.9,559.9],cutPolygons:[...asphalt,...threshold].flatMap(ring=>caps(ring).map(t=>t.reverse()))};const apronCut={bounds:[
211.6,535.6,229.2,562.8],cutPolygons:[[[211.6,535.6],[229.2,535.6],[229.2,562.8],[211.6,562.8]]]};function shape(key,height=()=>0){const g=new G.Geometry(),part=
key.slice(prefix.length),surface={asphalt,threshold,apron,'service-paving':[serviceCourt]}[part];if(surface){for(const ring of surface)for(const tri of (part===
'apron'?apronFaces(ring):caps(ring))){g.tri(...tri.map(p=>{const [x,z]=p;let y=height(x,z)+.12;if(part==='threshold'){const c=Math.min(Y.Footprints.distSegment(
p,courtSW,courtNW),Y.Footprints.distSegment(p,courtSW,apronTip));y+=.07*Math.max(0,1-c/.70);}else if(part==='apron')y+=.07*Math.max(0,Math.min(1,westWeight(p),
northWeight(p)));return [x,y,z];}),tri);}
return g;}
const tube=(a,b,r,sides=6)=>{const ax=M.norm(M.sub(b,a));K.tube(g,a,b,r,sides,Math.abs(ax[1])<.9?[0,1,0]:[1,0,0]);};const strip=(a,c)=>{const dx=c[0]-a[0],dz=c[
1]-a[1],length=Math.hypot(dx,dz),ux=dx/length,uz=dz/length;const block=(lo,hi,bot,top,w)=>{const end=s=>{const x=a[0]+ux*s,z=a[1]+uz*s,bed=height(x,z),vx=-uz*w/
2,vz=ux*w/2;return [[x+vx,bed+bot,z+vz],[x-vx,bed+bot,z-vz],[x-vx,bed+top,z-vz],[x+vx,bed+top,z+vz]];};const l=end(lo),r=end(hi);g.quad(l[3],l[2],l[1],l[0]);g.quad(
...r);for(let i=0;i<4;i++){const j=(i+1)%4;g.quad(l[j],r[j],r[i],l[i]);}};return {block,length,point:(s,h,t=0)=>{const x=a[0]+ux*s,z=a[1]+uz*s;return [x-uz*t,
height(x,z)+h,z+ux*t];}};};if(part==='tennis-end'){const {block,length}=strip(tennisPost,tennisEnd),bays=Math.ceil(length/2.4);for(let i=0;i<bays;i++){const a=
length*i/bays,b=length*(i+1)/bays;block(b-.045,b+.045,.02,3.82,.09);for(const y of [.24,3.74])block(a,b,y-.0325,y+.0325,.065);for(let y=.46;y<3.69;y+=.25)block(
a,b,y-.0075,y+.0075,.015);const wires=Math.ceil((b-a)/.22);for(let j=1;j<wires;j++){const x=a+(b-a)*j/wires;block(x-.009,x+.009,.10,3.74,.018);}}
return g;}
if(part==='service-gate'){const {block,length,point}=strip(...service),bay=length/4;for(let i=0;i<4;i++){const a=i*bay+.018,b=(i+1)*bay-.018;for(const x of [a,b])block(
x-.03,x+.03,.13,2.15,.07);for(const y of [.13,1.04,2.09])block(a,b,y,y+.047,.063);const n=Math.round(bay/.15),pitch=(b-a)/n;for(let j=1;j<n;j++){const x=a+j*
pitch;block(x-.0085,x+.0085,.165,2.095,.017);}
for(let j=0;j<n;j++){const x=a+(j+.5)*pitch,r=pitch*.38,path=[point(x-r,.45)];for(let k=0;k<=6;k++){const ang=Math.PI*k/6;path.push(point(x-r*Math.cos(ang),.36-
r*Math.sin(ang)));}path.push(point(x+r,.45));for(let k=1;k<path.length;k++)tube(path[k-1],path[k],.007,4);}}
return g;}
const placed=new Set([courtEnd,...gates.flatMap(g=>[g.north,g.south])]);for(const [a,c]of screens){const {block,length,point}=strip(a,c),bays=Math.max(1,Math.round(
length/2.65));for(let i=0;i<bays;i++){const start=length*i/bays,end=length*(i+1)/bays,left=start+.081,right=end-.081,lo=.42,hi=2.48;if(part==='plinth'){block(
start,end,-.035,.285,.34);block(start+.006,end-.006,.285,.335,.39);}
if(part==='frame'){if(i||!placed.has(a))tube(point(start,.28),point(start,2.56),.041,8);if(i===bays-1&&!placed.has(c))tube(point(end,.28),point(end,2.56),.041,8);
const ol=[],r=.084;for(const [x,y,ang]of [[right-r,lo+r,-90],[right-r,hi-r,0],[left+r,hi-r,90],[left+r,lo+r,180]])for(let k=0;k<=3;k++){const t=(ang+k*30)*Math.PI/
180;ol.push(point(x+r*Math.cos(t),y+r*Math.sin(t)));}for(let k=0;k<ol.length;k++)tube(ol[k],ol[(k+1)%ol.length],.022);for(const y of [.63,2.22]){block(start,
left,y,y+.024,.025);block(right,end,y,y+.024,.025);}}
if(part==='mesh'){const x0=left+.035,x1=right-.035,y0=lo+.04,y1=hi-.04;for(const sign of [-1,1]){const sl=sign*1.28,w=x1-x0,lower=y0-Math.max(0,sl*w),upper=y1-
Math.min(0,sl*w);for(let j=Math.ceil(lower/.145);j<=Math.floor(upper/.145);j++){const cv=j*.145,pa=(y0-cv)/sl,pb=(y1-cv)/sl,l=Math.max(0,Math.min(pa,pb)),r=Math.min(
w,Math.max(pa,pb));if(r-l>.002)tube(point(x0+l,cv+sl*l,sign*.0015),point(x0+r,cv+sl*r,sign*.0015),.0034,3);}}}}
placed.add(a);placed.add(c);}
if(part==='gate')for(const [a,c]of leaves){const {block,length}=strip(a,c);block(-.066,.066,-.015,2.30,.132);block(-.077,.077,2.30,2.33,.154);block(length-.045,
length,.19,1.89,.048);for(const y of [.19,.84,1.84])block(.065,length,y,y+.05,.053);const div=Math.ceil(length/.125);for(let j=1;j<div;j++){const x=length*j/div;
block(x-.009,x+.009,.24,1.84,.018);}}
return g;}
function emit(engine){for(const [part,[colour,mat]]of materials){const key=prefix+part;engine.add(key,shape(key),M.identity(),colour,[mat,part==='tennis-end'?
287:part==='asphalt'?0:248,0,0]);}}
const apronKey=prefix+'apron';function apronHeight(x,z,graded,oh,h){if(z>561.3&&x<=standTrack[0]+.001){const stations=[standFront,standMiddle,standTrack],ez=
standFront[1]+(x-standFront[0])*(standTrack[1]-standFront[1])/(standTrack[0]-standFront[0]),ew=Math.max(0,1-Math.hypot(Math.max(0,standFront[0]-x,x-standTrack[0]),
z-ez)/3);if(ew>0){const ey=p=>Math.max(h(...p)+.025,oh(138,...p)+.15+(oh(248,...p)-oh(138,...p))*(p[0]-standFront[0])/(standTrack[0]-standFront[0])),j=x<
standMiddle[0]?0:1,a=stations[j],b=stations[j+1],t=Math.max(0,Math.min(1,(x-a[0])/(b[0]-a[0])));graded+=(ey(a)+(ey(b)-ey(a))*t-graded)*ew;}}
const gap=Math.min(...curve.slice(1).map((c,i)=>Y.Footprints.distSegment([x,z],curve[i],c)),Y.Footprints.distSegment([x,z],curve.at(-1),standTrack));if(gap>=.65)return graded;
const tr=oh(248,x,z)+.15;return tr+(graded-tr)*gap/.65;}
const usesTerrainFaces=key=>key===prefix+'asphalt'||key===prefix+'threshold'||key===apronKey||key===serviceKey;Y.WusiFieldEntry={align,shape,emit,courtApron,
apronCut,streetCut,apronKey,serviceKey,apronHeight,usesTerrainFaces,handles:k=>k.startsWith(prefix)&&materials.has(k.slice(prefix.length))};}
{const sourceId='node/14285776653',walkId='way/876533969',latitude=39.9940324*Math.PI/180,baseTurn=(5+49/60)*Math.PI/180,sin=Math.sin,cos=Math.cos,tau=2*Math.PI;
const frame=Y.CAMPUS.frame,decimals=n=>Math.round(n*1000)/1000,centre=[decimals((116.2998381-frame.origin[0])*frame.metresPerLongitudeDegree),decimals((frame.origin[
1]-39.9940324)*frame.metresPerLatitudeDegree)],[east,south]=centre;const ring=Y.CAMPUS.features.find(f=>f.properties.id===walkId),west=ring?.geometry.coordinates.reduce(
(a,b)=>a[0]<b[0]?a:b),walkApproach=west?{p:west,yaw:Math.atan2(east-west[0],west[1]-south)}:null;const feature={type:'Feature',properties:{id:sourceId,name:'日晷',
label:'日晷',kind:'heritage',pickId:1342,tags:{tourism:'artwork',artwork_type:'installation','name:zh':'日晷'},centre,bounds:[east-.75,south-.75,east+.75,south+.75],
height:2.98,floors:0,displayRadius:3.4,frontAngle46:-1.63,category:'园林',walkApproach,source:'OpenStreetMap 具名点位、北京大学文物档案与 2026 年 11 月现场照片',url:
'https://zys.pku.edu.cn/wwbh/wwxx/6bazys376.htm',heightSource:'校方记载高近三米，各部件比例按照片拟合',scopeNote:
'赛克勒博物馆与外文楼之间的汉白玉赤道式日晷。2026 年 11 月照片可见穿盘的金属晷针。台座、晷盘、西面刻线和修剪绿篱依照片拟合。',confidence:'mapped-point-and-contemporary-photo'},geometry:{type:'Point',coordinates:centre}};
const previouslyMapped=Y.CAMPUS.features.find(f=>f.properties.id===sourceId);if(!previouslyMapped){if(Y.CAMPUS.features.some(f=>f.properties.pickId===feature.properties.pickId))throw Error(
'Sundial picking identifier is already in use');Y.CAMPUS={...Y.CAMPUS,features:[...Y.CAMPUS.features,feature]};}
const registered=previouslyMapped||feature,stoneTop=2.337,axis=[0,sin(latitude),-cos(latitude)],back=[0,-axis[1],-axis[2]],diskCentre=[0,2.587,.045];const baseProfile=
[[-.055,.587,.025],[.069,.587,.025],[.105,.545,.022],[.122,.476,.021],[.404,.476,.025],[.451,.458,.031],[.486,.417,.026],[.513,.368,.017],[.550,.315,.012],[.578,
.278,.009],[2.028,.218,.007],[2.051,.229,.009],[2.087,.272,.013],[2.155,.296,.013],[2.188,.302,.010],[2.267,.303,.009],[2.284,.319,.008],[stoneTop,.319,.008]];
const squareRing=(y,r,b)=>[[-r+b,-r],[r-b,-r],[r,-r+b],[r,r-b],[r-b,r],[-r+b,r],[-r,r-b],[-r,-r+b]].map(([x,z])=>[x,y,z]);function pedestal(){const g=new G.Geometry(
),rings=baseProfile.map(r=>squareRing(...r));for(let j=1;j<rings.length;j++)for(let i=0;i<8;i++){const k=(i+1)%8;g.quad(rings[j-1][i],rings[j][i],rings[j][k],
rings[j-1][k]);}const r=rings.at(-1);for(let i=0;i<8;i++)g.tri([0,stoneTop,0],r[(i+1)%8],r[i]);return g;}
function lotusBand(){const g=new G.Geometry();for(const [base,h,r,width,n]of [[.404,.093,.465,.840,7],[2.062,.089,.279,.527,7]])for(let side=0;side<4;side++){
const a=side*Math.PI/2,pt=(u,y,d)=>[u*cos(a)+d*sin(a),y,-u*sin(a)+d*cos(a)];for(let j=0;j<n;j++){const cen=width*((j+.5)/n-.5),w=width/n*.48;let prev;for(let k=
0;k<=10;k++){const q=k/10*2-1,lobe=Math.sqrt(Math.max(0,1-q*q)),u=cen+w*q,ring=[pt(u,base+h*(1-.89*lobe),r+.002),pt(u,base+h*(1-.49*lobe),r+.019*lobe),pt(u,base+
h,r-.018)];if(prev){g.quad(prev[0],ring[0],ring[1],prev[1]);g.quad(prev[1],ring[1],ring[2],prev[2]);}prev=ring;}}}
return g;}
const dialPoint=(x,rise,n)=>[diskCentre[0]+x,diskCentre[1]+cos(latitude)*rise+axis[1]*n,diskCentre[2]+sin(latitude)*rise+axis[2]*n];function radial(g,profile,
sides,caps=false){const rings=profile.map(([off,r])=>Array.from({length:sides},(_,i)=>{const a=tau*i/sides;return dialPoint(r*cos(a),r*sin(a),off);}));for(let k=
1;k<rings.length;k++){const [z,r]=profile[k],[pz,pr]=profile[k-1],n=z===pz?(r>pr?back:axis):undefined;for(let i=0;i<sides;i++){const j=(i+1)%sides;g.quad(rings[
k-1][i],rings[k][i],rings[k][j],rings[k-1][j],n);}}
if(caps)for(const k of [0,rings.length-1]){const cen=dialPoint(0,0,profile[k][0]),n=k===0?back:axis;for(let i=0;i<sides;i++){const j=(i+1)%sides;g.tri(cen,rings[
k][k===0?i:j],rings[k][k===0?j:i],undefined,[n,n,n]);}}}
function dial(){const stone=new G.Geometry(),bronze=new G.Geometry(),marks=new G.Geometry();radial(stone,[[-.043,.009],[-.043,.320],[-.040,.335],[-.032,.344],[
.029,.344],[.039,.337],[.042,.322],[.042,.009],[-.043,.009]],96);const top=[[-.100,-.304],[.100,-.304],[.100,-.176],[-.100,-.176]].map(([x,r])=>dialPoint(x,r,-
.033)),foot=top.map(q=>[q[0],stoneTop-.008,q[2]-.022]);for(let i=0;i<4;i++){const j=(i+1)%4;stone.quad(foot[i],foot[j],top[j],top[i]);}stone.quad(...top);radial(
bronze,[[-.61,.001],[-.55,.005],[-.31,.008],[.30,.008],[.53,.0052],[.64,.0006]],18,true);for(const side of [-1,1])for(let i=0;i<48;i++){const a=tau*i/48,start=i%
2?.297:.275,end=.317,w=i%2?.0020:.0028,p=(r,u)=>dialPoint(r*cos(a)-u*sin(a),r*sin(a)+u*cos(a),side*.043);if(side<0)marks.quad(p(start,-w),p(end,-w),p(end,w),p(
start,w),back);else marks.quad(p(start,-w),p(start,w),p(end,w),p(end,-w),axis);}
return {stone,bronze,marks};}
const westLines=[[[73,638],[76,201],[80,77],[82,69],[97,68],[98,58],[104,54],[190,54],[199,59],[199,65],[209,68],[212,75],[215,371],[219,667]],[[101,136],[115,
131],[122,126],[122,116]],[[101,151],[117,144],[123,140]],[[100,163],[115,157],[123,153]],[[104,168],[105,187],[111,195],[117,196],[123,190],[125,173]],[[137,
128],[151,132],[181,128],[182,143],[153,145]],[[137,129],[139,155],[137,188],[134,202]],[[151,160],[150,185],[144,203]],[[154,161],[166,157],[176,159],[190,165]],
[[167,166],[167,187],[165,209]],[[112,233],[126,229],[149,230],[177,230]],[[117,245],[130,241],[138,244],[136,262],[129,266],[115,266]],[[113,249],[110,263],[
107,282],[112,286],[129,276]],[[135,268],[134,286],[136,310]],[[146,245],[151,263],[159,270],[169,273]],[[167,244],[175,247],[181,256]],[[173,270],[178,279],[
178,309]],[[110,339],[133,339]],[[106,351],[117,351],[124,355],[135,354]],[[104,370],[115,378]],[[126,376],[135,369]],[[107,386],[108,403],[114,411],[126,411],[
132,403],[133,386]],[[110,391],[128,392]],[[148,336],[148,350],[151,359]],[[159,334],[157,351],[160,361]],[[177,335],[174,353],[167,360]],[[140,366],[151,364],[
174,364]],[[152,361],[148,375],[140,383]],[[177,362],[168,375],[159,380]],[[147,386],[146,406],[150,414],[167,414],[174,407],[173,388]],[[149,392],[170,392]],[[
120,430],[133,430],[150,435],[156,441]],[[113,448],[128,446],[143,440]],[[121,466],[127,458],[143,457]],[[119,474],[137,473],[145,474]],[[120,469],[121,485],[
128,491],[143,489]],[[152,444],[151,474],[153,500],[153,531]],[[176,453],[174,473],[170,482],[158,486]],[[147,491],[139,499],[120,508],[98,525]]];function panel(
){const g=new G.Geometry(),p=([x,v],bias)=>{const t=Math.max(0,Math.min(1,1-v/760)),r=.278+(.218-.278)*t;return [-r-bias,.578+(2.028-.578)*t,(x/288-.5)*2*r];};
for(const [num,line]of westLines.entries())for(let j=1;j<line.length;j++){const a=p(line[j-1],.0011),b=p(line[j],.0011),dy=b[1]-a[1],dz=b[2]-a[2],len=Math.hypot(
dy,dz),w=num===0?.00115:.0018,up=-dz/len*w,ac=dy/len*w;g.quad([a[0],a[1]-up,a[2]-ac],[b[0],b[1]-up,b[2]-ac],[b[0],b[1]+up,b[2]+ac],[a[0],a[1]+up,a[2]+ac],[-1,0,
0]);}
return g;}
function hedgeSpray(seed){const g=new G.Geometry(),r=M.rng(seed);for(let k=0;k<85;k++){const face=k%4,x=r()-.5,y=face<2?.49+(r()-.5)*.025:.105+r()*.36,z=face<2?
-.51+r()*.48:face===2?.002:-.552,a=r()*tau,w=.009+r()*.009,len=.021+r()*.017,tilt=(r()-.46)*.72,dx=cos(a)*w/.26,dz=sin(a)*w,ux=-sin(a)*len/.26,uz=cos(a)*len,p=(
u,v,h)=>[x+u*dx+v*ux,y+h+v*len*tilt,z+u*dz+v*uz],tip=p(0,1,0),foot=p(0,-.83,0),mid=p(0,0,.004),left=p(-1,.03,0),right=p(1,-.01,0);g.tri(foot,mid,left);g.tri(
left,mid,tip);g.tri(tip,mid,right);g.tri(right,mid,foot);}
return g;}
function garden(engine,walk,cen,ori,id){const body=new G.Geometry(),twigs=new G.Geometry(),pts=walk.geometry.coordinates.slice(0,-1),sprays=[124,620,937].map(
hedgeSpray),random=M.rng(142857),sections=[];for(let i=0;i<pts.length;i++){const a=pts[i],b=pts[(i+1)%pts.length],n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/
.26);for(let j=0;j<n;j++){const t=j/n,x=a[0]+(b[0]-a[0])*t-cen[0],z=a[1]+(b[1]-a[1])*t-cen[1],r=Math.hypot(x,z),ext=r-(walk.properties.width||2)/2-.19,dx=x/r,dz=
z/r,inn=ext-.56,h=.48+.032*sin(x*2.9+z*.64)+.018*sin(z*4.7)+.01*random(),foot=.068+.036*random();sections.push({x:dx*ext,z:dz*ext,dx,dz,h,points:[[inn+.07,foot],
[inn+.018,.20],[inn+.025,h-.06],[inn+.074,h-.013],[ext-.45,h+.004],[ext-.29,h+.015],[ext-.13,h+.009],[ext-.050,h-.023],[ext-.012,h-.075],[ext-.011,.22],[ext-
.054,foot]].map(([rad,y])=>[dx*rad,y,dz*rad])});}}
for(let i=0;i<sections.length;i++){const a=sections[i],b=sections[(i+1)%sections.length];for(let k=1;k<a.points.length;k++)body.quad(a.points[k-1],a.points[k],b.points[
k],b.points[k-1]);const x=(a.x+b.x)/2,z=(a.z+b.z)/2,dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz),yaw=Math.atan2(a.dx+b.dx,a.dz+b.dz),m=M.transform([ori[0]+x,ori[
1],ori[2]+z],[len,(a.h+b.h)/.98,1],yaw),v=i%3;engine.add('sackler-sundial-spray-'+v,sprays[v],m,['#718a4e','#879957','#657e48'][v],[3,id,0,0]);const p=(u,y,d)=>
[x+u*dx-a.dx*d,y,z+u*dz-a.dz*d];for(let tw=0;tw<2;tw++){const u=random()-.5,d=.13+random()*.31,w=.012,top=p(u+.08,.24,d-.02),l=p(u-w/len,-.055,d),r=p(u+w/len,-
.055,d),bk=p(u,-.055,d+.018);twigs.tri(l,top,r);twigs.tri(r,top,bk);twigs.tri(bk,top,l);}}
return {body,twigs};}
function emit(engine){const features=Y.CAMPUS.features,landmark=features.find(f=>f.properties.id===sourceId),walk=features.find(f=>f.properties.id===walkId);if(
!landmark||!walk)throw Error('Missing the mapped sundial or its circular walk');const {centre:c0,pickId}=landmark.properties,ori=[c0[0],Y.Landscape42?.elevation(
...c0)||0,c0[1]],df=M.transform(ori),pf=M.transform(ori,[1,1,1],baseTurn);const add=(n,g,m,col,mat)=>engine.add('sackler-sundial-'+n,g,m,col,[mat,pickId,0,0]),
head=dial(),hedge=garden(engine,walk,c0,ori,pickId);add('stele',pedestal(),pf,'#c8c4ab',21);add('lotus',lotusBand(),pf,'#c2bfa6',21);add('west-engraving',panel(
),pf,'#aba78f',21);add('disk',head.stone,df,'#d3d0bc',21);add('hour-lines',head.marks,df,'#aca991',21);add('through-pin',head.bronze,df,'#6e5a44',11);add(
'garden',hedge.body,df,'#455e39',3);add('garden-twigs',hedge.twigs,df,'#6a6252',6);}
Y.SacklerSundial={emit,feature:registered};}
{const owner=258,x0=-125.702515,z0=330.905396,cos=.99990563,sin=.01373785,face=.757,mid=.40,half=6.55,eave=6.73,rise=3.21;const roofY=u=>eave+rise*(1-Math.abs(u-
mid)/half),existingY=u=>7.695-.16275*Math.abs(u),toWorld=(u,y,v)=>[x0+u*sin-v*cos,y,z0+u*cos+v*sin],mount=M.transform([x0,0,z0],[1,1,1],Math.atan2(-cos,sin));
function emit(engine){const mesh=(n,g,c,mat)=>engine.add('yannan51-west-'+n,g,mount,c,[mat,owner,0,0]);const brick=new G.Geometry(),sash=new G.Geometry(),glass=
new G.Geometry(),sills=new G.Geometry(),tile=new G.Geometry(),verge=new G.Geometry(),drain=new G.Geometry();const faceQuad=(g,l,r,b,t,d)=>g.quad([l,b,d],[r,b,d],
[r,t,d],[l,t,d]),box=(g,l,r,b,t,bk,fr)=>K.quadBox(g,l,r,b,t,bk,fr);const low=mid-half,high=mid+half;function windowBand(openings,b,t){let last=low;for(const [u,
width,lower]of openings){const l=u-width/2,r=u+width/2;faceQuad(brick,last,l,b,t,face);last=r;brick.quad([l,b,face],[l,b,face-.135],[l,t,face-.135],[l,t,face]);
brick.quad([r,b,face-.135],[r,b,face],[r,t,face],[r,t,face-.135]);brick.quad([l,t,face-.135],[r,t,face-.135],[r,t,face],[l,t,face]);box(sills,l-.055,r+.055,b-
.079,b+.015,face-.143,face+.080);const depth=face-.086;for(const x of [l+.028,r-.028])box(sash,x-.028,x+.028,b,t,depth-.05,depth+.025);for(const y of [b+.035,t-
.040])box(sash,l,r,y-.035,y+.035,depth-.05,depth+.025);const transom=t-(lower?.48:.43);box(sash,l+.035,r-.035,transom-.022,transom+.022,depth-.04,depth+.02);if(
lower){box(sash,u-.049,u+.049,b,t,depth-.025,depth+.029);for(const x of [u-width*.25,u+width*.25])box(sash,x-.016,x+.016,b+.04,t-.04,depth-.042,depth-.012);}
faceQuad(glass,l+.025,r-.025,b+.032,t-.038,depth-.045);}
faceQuad(brick,last,high,b,t,face);}
faceQuad(brick,low,high,.01,1.02,face);windowBand([[mid-2.78,2.45,true],[mid+2.78,2.45,true]],1.02,2.87);faceQuad(brick,low,high,2.87,3.73,face);windowBand([-
4.54,-2.27,0,2.27,4.54].map(u=>[mid+u,.88,false]),3.73,5.50);faceQuad(brick,low,high,5.50,eave,face);for(const y of [3.20,5.86])box(brick,low,high,y,y+.075,face-
.012,face+.047);brick.tri([low,eave,face],[high,eave,face],[mid,eave+rise,face]);for(const u of [low,high]){const a=[u,.01,face],b=[u,.01,-.06],c=[u,eave,-.06],
d=[u,eave,face];if(u===low)brick.quad(b,a,d,c);else brick.quad(a,b,c,d);}
const stations=[low-.24,low,0,mid,high,high+.24].sort((a,b)=>a-b),sections=[[1.03,1],[-1.20,1],[-4.45,0]],height=(u,t)=>existingY(u)+.014+t*(roofY(u)-existingY(
u));for(let s=1;s<stations.length;s++){const a=stations[s-1],b=stations[s],ya=roofY(a),yb=roofY(b);for(let i=1;i<sections.length;i++){const [fr,t]=sections[i-1],
[bk,q]=sections[i];tile.quad([a,height(a,t),fr],[b,height(b,t),fr],[b,height(b,q),bk],[a,height(a,q),bk]);}
verge.quad([a,ya-.16,1.041],[b,yb-.16,1.041],[b,yb+.028,1.041],[a,ya+.028,1.041]);verge.quad([a,ya+.028,1.055],[b,yb+.028,1.055],[b,yb+.028,.97],[a,ya+.028,.97]);
verge.quad([a,ya-.16,face],[b,yb-.16,face],[b,yb-.16,1.041],[a,ya-.16,1.041]);}
const pipe=(pts,rad)=>{const rings=pts.map((p,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],t=M.norm(M.sub(b,a)),x=M.norm(M.cross(t,[0,0,1])),
q=M.cross(t,x);return Array.from({length:14},(_,j)=>p.map((v,k)=>v+rad*(Math.cos(2*Math.PI*j/14)*x[k]+Math.sin(2*Math.PI*j/14)*q[k])));});for(let i=1;i<rings.length;
i++)for(let j=0;j<14;j++){const k=(j+1)%14;drain.quad(rings[i-1][j],rings[i-1][k],rings[i][k],rings[i][j]);}};for(const [u,sgn]of [[low+.13,-1],[high-.13,1]]){
const v=face+.086;pipe([[u+sgn*.22,eave+.02,.65],[u+sgn*.18,eave-.13,.83],[u,eave-.32,v],[u,.45,v],[u+sgn*.045,.31,v+.035],[u+sgn*.25,.28,v+.095]],.060);for(
const h of [.99,3.13,5.39])box(drain,u-.079,u+.079,h-.032,h+.032,face-.004,v+.063);}
const plaque=new G.Geometry(),digits=new G.Geometry(),pY=eave+.52,rad=.246,depth=face+.038;for(let i=0;i<40;i++){const a=i*Math.PI/20,b=(i+1)*Math.PI/20,pt=(ang,
z)=>[mid+rad*Math.cos(ang),pY+rad*Math.sin(ang),z];plaque.tri([mid,pY,depth],pt(a,depth),pt(b,depth));plaque.quad(pt(a,face),pt(b,face),pt(b,depth),pt(a,depth));
}
const stroke=path=>{for(let i=1;i<path.length;i++){const [p,q]=[path[i-1],path[i]],dx=q[0]-p[0],dy=q[1]-p[1],k=.0115/Math.hypot(dx,dy),at=(pt,s)=>[mid+pt[0]-s*
dy*k,pY+pt[1]+s*dx*k,depth+.004];digits.quad(at(p,-1),at(q,-1),at(q,1),at(p,1));}};stroke([[-.010,.103],[-.103,.103],[-.107,.011],[-.061,.023],[-.020,.008],[-
.010,-.030],[-.017,-.065],[-.051,-.092],[-.092,-.088],[-.112,-.067]]);stroke([[.021,.066],[.069,.105],[.069,-.096]]);stroke([[.035,-.096],[.104,-.096]]);mesh(
'gable-brick',brick,'#9c9c91',30);mesh('red-sash',sash,'#713e33',20);mesh('glass',glass,'#5b6b68',5);mesh('stone-sills',sills,'#adac9d',24);mesh('return-roof',
tile,'#966c51',19);mesh('red-verge',verge,'#83483c',20);mesh('green-drains',drain,'#487151',29);mesh('number-disc',plaque,'#873f3d',24);mesh('number-51',digits,
'#ddd6bd',24);}
Y.Yannan51WestGable={emit,toWorld};}
{const profiles=new Map([[800249,{variant:5,gateTree:800422,yaw:-.806,width:.86,reach:1.28,water:[.5483,-.8363],rise:.04,radius:16.85}],[850252,{variant:3,yaw:-
2.318,width:.86,reach:.85,water:[-.5207,.8538],rise:.055,radius:16.37}]]);function matrix(p,pt,base,h){const m=M.transform([pt[0],base,pt[1]],[h*p.width,h,h*p.reach],
p.yaw),[x,z]=p.water;m[1]=(m[0]*x+m[2]*z)*p.rise;m[9]=(m[8]*x+m[10]*z)*p.rise;return m;}
function describe(tree){const p=profiles.get(tree.id);if(!p)return tree;return {...tree,type:'willow',crownRadius:p.radius,basis:tree.id===800249?
'未名湖石近景与隔汊反拍可辨向水面探出的垂柳，枝幅按题石、石岸及既有树位拟合。':'题石对岸的现有树位代表窄汊分岔旁的岸柳。照片可辨枝群，单株树根与枝幅是景观拟合。'};}
Y.WillowWestShore={profile:id=>profiles.get(id),matrix,describe};}
{const width=46,light=width/24,landing=6.4,doorHeight=2.30,opening=15.25*light;let louverBays,canopyGirder;function louverGeometry(key){if(key!==
'v30-qiu36-front-louver'&&key!=='v30-qiu36-louver-shadow')return null;if(louverBays)return louverBays;const count=8,gap=.12,pitch=1/(count-gap),w=pitch*(1-gap),
cube=G.box().v,g=new G.Geometry();for(let bay=0;bay<count;bay++){const left=-.5+bay*pitch;for(let i=0;i<cube.length;i+=8)g.v.push(left+(cube[i]+.5)*w,...cube.slice(
i+1,i+8));}
return louverBays=g;}
function upperGlass(add,door){const glass='qiu-north-upper-glass',joints='qiu-north-glazing-joints',bottom=11.26,height=4.74,central=20*light,darkHeight=height*
.59,head=bottom+height,div=bottom+darkHeight;const pane=(x,y,w,h,c)=>add(glass,x,door-.01,y,w,h,.14,c,28),bar=(x,y,w,h,d,f,c)=>add(joints,x,door-f,y,w,h,d,c,37);
pane(0,(div+head)/2,width,head-div,'#718993');pane(0,bottom+darkHeight/2,central,darkHeight,'#445d66');for(const side of [-1,1])pane(side*(width/2-light),bottom+
darkHeight/2,2*light,darkHeight,'#87928e');for(let i=1;i<24;i++)bar(-width/2+i*light,bottom+height/2,.047,height,.07,.10,'#797f7e');for(let course=0;course<=3;
course++){const y=bottom+course*darkHeight/3;bar(0,y,central,.075,.20,.17,'#b6bdb6');for(const side of [-1,1])bar(side*(width/2-light),y,2*light,.045,.065,.125,
'#838e8d');}
bar(0,head,width,.065,.08,.115,'#bfc9c7');}
function girder(){if(canopyGirder)return canopyGirder;const g=new G.Geometry(),plate=(l,r,lr,hr,ln,hn)=>{const sec=(z,lo,hi)=>[[l,lo,z],[r,lo,z],[r,hi,z],[l,hi,
z]],root=sec(-.5,lr,hr),nose=sec(.5,ln,hn);g.quad(...root.slice().reverse());g.quad(...nose);for(let i=0;i<4;i++){const j=(i+1)%4;g.quad(root[i],root[j],nose[j],
nose[i]);}};plate(-.50,.50,.35,.50,.35,.50);plate(-.075,.075,-1.23,.35,-.20,.35);plate(-.46,.46,-1.38,-1.23,-.35,-.20);return canopyGirder=g;}
function fitEntrance(key,data,i,m,across,frame){const finish=c=>data.set(M.color(c),i+16);if(key==='v30-qiu36-entry-surround')m.set(frame(0,.934,11.4,Math.hypot(
m[0],m[2]),m[5],Math.hypot(m[8],m[10])));else if(key==='v30-qiu36-entry-glazing'){m.set(frame(0,.35,landing+doorHeight/2,opening,doorHeight,.11));finish(
'#47565c');}else if(key==='v30-qiu36-entry-mullion'){const u=Math.round((across-.303)/1.9674)*light,sill=Math.abs(u)<opening/2?landing+doorHeight:landing;m.set(
frame(u,-.105,(11.26+sill)/2,.055,11.26-sill,.072));finish('#626e73');}else if(key==='v30-qiu36-entry-transom'){const b=m[13]<7?0:m[13]<10?1:2;m.set(frame(0,
.235,landing+[.095,1.76,doorHeight][b],opening,b===2?.14:.055,.085));finish('#39454b');}else if(key==='v30-qiu36-canopy-glass'||key===
'v30-qiu36-canopy-crossbar')m[13]-=1.75;else if(key==='v30-qiu36-canopy-rib'){const st=Math.round(across/(46*16/24*60/61/12));if(Math.abs(st)>4)return false;m.set(
frame(st*(46*16/24*60/61/8),-1.153,9.90,-.22,.24,-3.378));finish('#717c7c');}else if(key==='v30-cyl8_1'&&data[i+20]===37&&Math.abs(data[i+23]-1.2)<.00001)return false;
return true;}
function lowerGlass(add,door){const head=landing+doorHeight,jamb=opening/2,top=11.26,panel=(u,z,y,w,h,d,c,mat)=>add('qiu-north-entry-panels',u,door+z,y,w,h,d,c,
mat),bar=(u,z,y,w,h,d,c)=>add('qiu-north-entry-framing',u,door+z,y,w,h,d,c,37),wing=(width-opening)/2;for(const sign of [-1,1]){const u=sign*(jamb+wing/2);panel(
u,-.01,(landing+top)/2,wing,top-landing,.14,'#8d9ea4',28);bar(sign*jamb,.105,landing+doorHeight/2,.092,doorHeight,.41,'#859194');}
panel(0,-.01,(head+top)/2,opening,top-head,.14,'#72878d',28);for(const y of [landing+.42,head,9.56,10.40]){if(y>head)bar(0,-.105,y,width,.045,.065,'#6b7678');
else for(const sign of [-1,1])bar(sign*(jamb+wing/2),-.105,y,wing,.045,.065,'#6b7678');}
bar(0,.105,head+.03,opening,.10,.41,'#69777d');for(const n of [-6,-2,2,6]){const u=n*light,w=1.84*light;panel(u,.257,landing+.90,w,1.78,.038,'#38484f',28);for(
const x of [u-w/2,u,u+w/2])bar(x,.213,landing+.90,.052,1.80,.046,'#434c50');bar(u,.205,landing+1.77,w,.072,.052,'#8a9495');}
for(const n of [-4,0,4])bar(n*light,.229,landing+doorHeight/2,.047,doorHeight,.056,'#414d53');}
Y.QiuNorthFacade={louverGeometry,girder,upperGlass,lowerGlass,fitEntrance};}
{const prefix='qiu-west-ramp-',west=-11.75,east=0,turn=1.55,left=west+turn,right=east-turn,bay=1.65,first=1.5,entry=.08,lowerRise=(4.30-entry)/6;const runs=
Array.from({length:6},(_,i)=>{const low=entry+i*lowerRise,high=i===5?4.30:entry+(i+1)*lowerRise;return {near:first+i*bay,far:first+(i+1)*bay,l:i%2?low:high,r:i%
2?high:low};}).concat([{near:11.4,far:13.05,l:5.00,r:4.30},{near:13.05,far:14.70,l:5.00,r:5.70},{near:14.70,far:16.35,l:6.40,r:5.70},{near:16.35,far:18.45,l:
6.40,r:6.40}]);const collisionPart=(key,rows,i)=>(rows[i+21]!==40||!key.startsWith(prefix))?null:key===prefix+'deck'?'stair':'wall';function emit(engine){const deck=
new G.Geometry(),piers=new G.Geometry(),rails=new G.Geometry(),thickness=.27,edge=.085;const prism=(m,x0,x1,z0,z1,b0,b1,h0,h1)=>{const a=[x0,h0,z0],b=[x1,h1,z0],
c=[x1,h1,z1],d=[x0,h0,z1],e=[x0,b0,z0],f=[x1,b1,z0],g=[x1,b1,z1],h=[x0,b0,z1];m.quad(a,d,c,b);m.quad(e,f,g,h);m.quad(a,b,f,e);m.quad(b,c,g,f);m.quad(c,d,h,g);m.quad(
d,a,e,h);};const slab=(x0,x1,z0,z1,h0,h1)=>prism(deck,x0,x1,z0,z1,h0-thickness,h1-thickness,h0,h1);const tube=(a,b,r)=>{const ax=M.norm(M.sub(b,a));K.tube(rails,
a,b,r,6,Math.abs(ax[1])>.9?[1,0,0]:[0,1,0]);};const guard=(x0,z0,h0,x1,z1,h1)=>{const hw=.054;if(x0===x1)prism(piers,x0-hw,x0+hw,z0,z1,h0-.012,h0-.012,h0+.085,
h0+.085);else prism(piers,x0,x1,z0-hw,z0+hw,h0-.012,h1-.012,h0+.085,h1+.085);for(const [dy,r]of [[.57,.024],[.93,.031]])tube([x0,h0+dy,z0],[x1,h1+dy,z1],r);
const n=Math.ceil(Math.hypot(x1-x0,z1-z0)/1.75);for(let j=0;j<=n;j++){const f=j/n,x=x0+(x1-x0)*f,z=z0+(z1-z0)*f,y=h0+(h1-h0)*f;tube([x,y,z],[x,y+.93,z],.032);}};
const lowest=runs[0],highest=runs.at(-1);for(const run of runs){slab(left,right,run.near,run.far,run.l,run.r);for(const z of [run.near+edge,run.far-edge])guard(
left,z,run.l,right,z,run.r);const x=(left+right)/2,z=(run.near+run.far)/2,h=(run.l+run.r)/2;if(h>thickness){const hw=.20,sof=h-thickness,er=hw*(run.r-run.l)/(
right-left);prism(piers,x-hw,x+hw,z-.22,z+.22,-.28,-.28,sof-er,sof+er);}}
for(const [side,x0,x1]of [['l',west,left],['r',right,east]]){const outside=side==='l'?x0+edge:x1-edge;for(let i=0;i<runs.length;i++){const a=runs[i],next=runs[i+
1],h=a[side],matched=next&&Math.abs(h-next[side])<1e-6,end=matched?runs[++i]:a;slab(x0,x1,a.near,end.far,h,h);if(h>thickness){const x=(x0+x1)/2,z=(a.near+end.far)/
2,sof=h-thickness;prism(piers,x-.30,x+.30,a.near+.06,end.far-.06,sof-.16,sof-.16,sof,sof);prism(piers,x-.25,x+.25,z-.29,z+.29,-.28,-.28,sof-.16,sof-.16);}
if(!(side==='r'&&a===highest))guard(outside,a.near+edge,h,outside,end.far-edge,h);const start=side==='l'?outside:x0,stop=side==='l'?x1:outside;if(!(a===lowest&&
side==='r'))guard(start,a.near+edge,h,stop,a.near+edge,h);guard(start,end.far-edge,h,stop,end.far-edge,h);if(matched){const x=side==='l'?x1:x0,sgn=side==='l'?-1:
1;for(const [dy,rad]of [[.57,.024],[.93,.031]]){let last=[x,h+dy,a.far-edge];for(let j=1;j<=6;j++){const ang=j*Math.PI/6,p=[x+sgn*edge*Math.sin(ang),h+dy,a.far-
edge*Math.cos(ang)];tube(last,p,rad);last=p;}}}}}
slab(right,east,0,first,entry,entry);for(const [k,m,col,mat]of [['deck',deck,'#ae9e94',10],['piers',piers,'#a6988c',24],['guard',rails,'#a4abaa',37]])engine.add(
prefix+k,m,Y.QiuNorthSteps.westFrame(),col,[mat,40,0,.8]);}
Y.QiuWestRamp={emit,collisionPart};}
{const angle=Math.atan2(3.831,60.474),c=Math.cos(angle),s=Math.sin(angle),origin=[-1.981,42.582],mid=30.3,back=.40,roofHalf=2.14,stem='teaching-one-north-',
owner=48;const {world,local}=K.yawFrame(origin,angle),keys=new Set(['015-door-back-body','015-long-windows-box','015-waist-and-panels-box']);function fit(key,
rows,spatial,geometry){if(!keys.has(key))return null;const result=[];let changed=0;for(let i=0;i<rows.length;i+=28){const row=rows.slice(i,i+28),[u,v]=local(row[
12],row[14]);if(row[21]===owner){if(key==='015-door-back-body'&&Math.abs(row[0]-1)<1e-5&&Math.abs(row[2])<1e-5){const n=back/17.8,m=M.identity();m[0]-=n*s*s;m[2]=
-n*s*c;m[8]=-n*s*c;m[10]-=n*c*c;const off=back+n*(origin[0]*s+origin[1]*c);m[12]=s*off;m[14]=c*off;row.set(M.multiply(m,row.subarray(0,16)));changed++;}
if(key==='015-long-windows-box'&&Math.abs(u-mid)<1.3&&v>-.2&&v<0&&row[13]<3.5){changed++;continue;}
if(key==='015-long-windows-box'&&Math.abs(v+.10)<.015&&Math.abs(row[5]-2.70)<.005&&[3.6,8.5,13.4,18.3,23.2,37.4,42.3,47.2,52.1,57].some(x=>Math.abs(x-u)<.015)){
for(const dx of [-.88,.88]){const bar=row.slice(),p=world(u+dx,v);bar[12]=p[0];bar[14]=p[1];result.push(...bar);}changed++;continue;}
if(key==='015-waist-and-panels-box'&&Math.abs(v+.025)<.01&&row[13]<.6&&Math.hypot(row[0],row[2])>60){for(const cx of [(mid-1.5)/2,(mid+1.5+60.6)/2]){const hf=
row.slice(),p=world(cx,v),ratio=(mid-1.5)/60.6;hf[0]*=ratio;hf[2]*=ratio;hf[12]=p[0];hf[14]=p[1];result.push(...hf);}changed++;continue;}}
result.push(...row);}
if(!changed)return null;const data=new Float32Array(result);return {data,geometry,spatial:Y.Visibility.prepare(data,geometry),count:data.length/28};}
function emit(engine){const center=world(mid,0),frame=M.transform([center[0],0,center[1]],[1,1,1],angle),cube=G.box(),metal='#8c928b',stone='#aaa99b',wood=
'#854536',dark='#59392f';const draw=(k,sh,col,mat,m=M.identity())=>engine.add(stem+k,sh,M.multiply(frame,m),col,[mat,owner,0,0]);const box=(k,x,y,z,w,h,d,col,
mat)=>draw(k,cube,col,mat,M.transform([x,y,z],[w,h,d]));const seg=(k,a,b,w,d,col,mat)=>{const dir=M.sub(b,a),unit=M.norm(dir),ac=M.norm(M.cross([0,0,1],unit)),n=
M.cross(ac,unit);draw(k,cube,col,mat,new Float32Array([...M.mul(ac,w),0,...dir,0,...M.mul(n,d),0,...M.mul(M.add(a,b),.5),1]));};for(const sgn of [-1,1])box(
'reveal',sgn*1.37,1.70,back/2,.26,3.40,back,'#92958d',30);box('lintel',0,(10.65+3.40)/2,back/2,3,10.65-3.40,back,'#92958d',30);box('threshold',0,.155,-.67,3,.31,
2.08,stone,24);const upper=3.38,transom=2.38,base=.31,glass='#686c61';box('door-glass',0,(base+upper)/2,.285,2.48,upper-base,.065,glass,5);for(const x of [-1.20,
0,1.20])box('frame',x,(base+upper)/2,.215,.075,upper-base,.10,wood,20);for(const h of [base+.07,transom,upper-.05])box('frame',0,h,.21,2.44,.11,.12,dark,20);
const disc=M.identity();disc[0]=.31;disc[5]=0;disc[6]=-.052;disc[9]=.31;disc[10]=0;disc[13]=1.24;disc[14]=.175;draw('door-roundel',G.cylinder(24),'#95714d',20,
disc);box('frame',0,1.24,.11,.034,.61,.04,dark,20);for(const h of [2.61,2.83,3.05])box('frame',0,h,.19,2.36,.035,.06,wood,20);for(const x of [-1.11,1.11])box(
'frame',x,2.87,.15,.07,.90,.06,wood,20);for(const x of [-1.47,1.47]){box('bracket',x,3.43,-.58,.18,.18,1.27,wood,20);seg('bracket',[x,2.97,-.05],[x,3.43,-.98],
.16,.15,wood,20);}
box('bracket',0,3.49,-1.23,3.96,.18,.19,dark,20);const height=t=>3.99-.56*t+.11*t*t,at=(x,t,dy)=>[x,height(t)+dy,-.02-1.62*t],cover=new G.Geometry(),rib=new G.Geometry(
),tileRadius=.075;for(let j=0;j<8;j++){const a=j/8,b=(j+1)/8;cover.quad(at(-roofHalf,a,0),at(roofHalf,a,0),at(roofHalf,b,0),at(-roofHalf,b,0));cover.quad(at(-
roofHalf,b,-.08),at(roofHalf,b,-.08),at(roofHalf,a,-.08),at(-roofHalf,a,-.08));for(const x of [-roofHalf,roofHalf])cover.quad(at(x,a,0),at(x,b,0),at(x,b,-.08),
at(x,a,-.08));for(let k=0;k<8;k++){const p=k*Math.PI/8,q=(k+1)*Math.PI/8,pr=(t,ph)=>at(tileRadius*Math.cos(ph),t,tileRadius*Math.sin(ph));rib.quad(pr(a,p),pr(b,
p),pr(b,q),pr(a,q));if(j===7)rib.tri(at(0,1,0),pr(1,q),pr(1,p));}}
cover.quad(at(-roofHalf,1,0),at(roofHalf,1,0),at(roofHalf,1,-.08),at(-roofHalf,1,-.08));draw('canopy',cover,'#757b78',25);for(let i=-10;i<=10;i++)draw(
'tile-roll',rib,'#89908a',25,M.transform([i*.204,0,0]));const lo=1.5,hi=7.7,top=x=>.31-(x-lo)/(hi-lo)*.285,surf=new G.Geometry(),point=(x,z)=>[x,top(x),z],outer=
-1.69,inner=-.16;surf.quad(point(lo,outer),point(lo,inner),point(hi,inner),point(hi,outer));surf.quad([lo,0,outer],point(lo,outer),point(hi,outer),[hi,0,outer]);
surf.quad([hi,0,inner],point(hi,inner),point(lo,inner),[lo,0,inner]);draw('ramp',surf,stone,24);for(const x of [lo,3.5,5.6,hi])box('rail-post',x,top(x)+.39,-
1.58,.048,.78,.048,metal,29);for(const h of [.30,.78])seg('rail',[lo,top(lo)+h,-1.58],[hi,top(hi)+h,-1.58],.046,.048,metal,29);}
Y.TeachingOneNorth={emit,handles:k=>keys.has(k),fit,world,local};}
{const owner=92,ring=Y.CAMPUS.features.find(f=>f.properties.pickId===owner).geometry.coordinates[0],start=ring[0],end=ring[5],length=Math.hypot(end[0]-start[0],
end[1]-start[1]);const along=[(end[0]-start[0])/length,(end[1]-start[1])/length],out=[-along[1],along[0]],street=M.transform([start[0],0,start[1]],[1,1,1],-Math.atan2(
along[1],along[0]));const joints=Y.Building026?.plan?.({geometry:{coordinates:[ring]}})?.west,corner=joints?.[0]||[250.30421321879362,409.88693176246267];const joint=
(corner[0]-start[0])*along[0]+(corner[1]-start[1])*along[1],station=t=>joint+(length-joint)*t,lo=station(.36),hi=station(.88);const local=(x,z)=>[(x-start[0])*
along[0]+(z-start[1])*along[1],(x-start[0])*out[0]+(z-start[1])*out[1]],ne=ring[1],se=ring[2];const edgeFrame=(a,b)=>{const len=Math.hypot(b[0]-a[0],b[1]-a[1]),
dx=(b[0]-a[0])/len,dz=(b[1]-a[1])/len;return {len,pose:M.transform([a[0],0,a[1]],[1,1,1],-Math.atan2(dz,dx)),local:(x,z)=>[(x-a[0])*dx+(z-a[1])*dz,-(x-a[0])*dz+
(z-a[1])*dx]};};const northFace=edgeFrame(ne,start),eastFace=edgeFrame(se,ne),handles=k=>k==='box';function replace(row,i){if(row[i+21]!==owner||(row[i+20]!==28&&
row[i+20]!==29))return false;const x=row[i+12],z=row[i+14],y=row[i+13],[ns,nd]=northFace.local(x,z),[es,ed]=eastFace.local(x,z);if(ns>.05&&ns<11.5&&Math.abs(nd)<
.23&&y<14)return true;const fromNE=eastFace.len-es;if(Math.abs(ed)<.23&&((fromNE>.05&&fromNE<5.6&&y<3.6)||(fromNE>11.6&&fromNE<16.9&&y>3.5&&y<14)))return true;
const [s,d]=local(x,z);if(d<-.19||d>1.13||s<.60||s>hi)return false;return s<16.6||(s>lo&&s<hi);}
function fit(key,source,spatial,geometry){if(!handles(key))return null;const removed=[];for(let i=0;i<source.length;i+=28)if(replace(source,i))removed.push(i/28);
return K.filterRows(source,spatial,removed,geometry);}
const nameOutlineMM=[[3982,235],[3935,170],[3948,165],[4017,135],[3969,105],[3999,80],[4017,170],[4047,115],[4077,95],[4068,125],[3973,20],[4017,60],[3969,65],[
3961,40],[4038,40],[3999,5],[4068,0],[4081,70],[4133,25],[4146,50],[4128,245],[4081,165],[4146,235],[4068,235],[4038,200],[4029,250],[4038,80],[4060,40],[4150,
95],[4060,200],[3797,185],[3728,80],[3793,80],[3909,80],[3844,85],[3853,75],[3849,190],[3918,215],[3823,205],[3900,240],[3797,235],[3788,250],[3724,235],[3668,
80],[3608,230],[3608,80],[3681,240],[3672,250],[3616,245],[3203,250],[3130,100],[3199,90],[3143,85],[3134,250],[3194,260],[2966,150],[2893,155],[2906,110],[2966,
85],[2979,135],[3013,165],[3026,85],[3078,90],[3013,250],[3087,250],[3078,260],[3005,230],[2893,230],[2966,255],[2914,260],[3005,105],[2992,135],[2923,90],[2385,
160],[2312,150],[2333,115],[2406,125],[2385,90],[2458,95],[2505,130],[2501,140],[2445,140],[2441,200],[2514,170],[2501,230],[2419,230],[2484,250],[2432,270],[
2381,210],[2389,270],[2351,255],[2402,230],[2307,195],[2385,140],[2432,190],[2389,190],[1528,100],[1571,160],[1507,130],[1584,145],[1584,95],[1688,105],[1636,95],
[1679,95],[1627,180],[1688,265],[1649,270],[1623,240],[1619,210],[1502,215],[1571,265],[1524,265],[1614,115],[1606,145],[2144,150],[2071,165],[2079,140],[2105,
110],[2140,95],[2260,140],[2208,95],[2264,125],[2161,130],[2144,200],[2152,165],[2269,235],[2269,165],[2277,175],[2208,205],[2230,265],[2191,230],[2148,220],[
2170,275],[2084,230],[2187,190],[2170,235],[1274,235],[1274,220],[1330,215],[1330,140],[1296,185],[1266,130],[1279,105],[1296,95],[1339,165],[1347,125],[1382,
110],[1382,135],[1395,150],[1459,100],[1459,230],[1391,220],[1446,255],[1352,235],[1391,275],[1317,270],[1356,95],[1412,95],[1373,200],[1373,235],[1386,175],[
530,160],[465,140],[495,105],[547,130],[512,95],[581,95],[594,145],[646,125],[650,145],[564,125],[538,195],[530,205],[590,215],[659,170],[659,205],[598,270],[
568,235],[551,235],[538,275],[499,260],[456,180],[538,170],[577,195],[641,250],[297,155],[224,175],[237,140],[319,130],[284,100],[362,100],[418,135],[409,150],[
362,150],[232,210],[306,200],[297,220],[357,210],[430,175],[418,240],[336,240],[370,275],[310,280],[310,175],[258,250],[323,195],[319,240],[3603,275],[3629,315],
[3603,295],[3672,270],[3681,275],[3676,320],[3556,315],[3534,320],[3513,310],[3392,240],[3435,190],[3431,255],[3366,195],[3431,175],[3366,140],[3435,130],[3397,
90],[3414,80],[3448,115],[3487,95],[3478,125],[3491,140],[3500,80],[3552,80],[3491,185],[3461,210],[3474,255],[3457,80],[3289,315],[3272,320],[3255,290],[3323,
100],[3259,85],[3319,85],[3323,325],[3164,325],[3134,280],[3199,275],[3207,285],[3203,325],[3134,305],[2708,270],[2630,205],[2639,200],[2639,140],[2626,115],[
2630,90],[2781,155],[2790,90],[2824,100],[2850,125],[2854,175],[2772,265],[2846,280],[2828,310],[2803,325],[2716,280],[2725,330],[2652,330],[2716,190],[2708,240],
[2708,180],[2635,320],[2716,135],[2781,170],[2824,215],[2846,250],[2738,320],[2729,225],[2708,145],[2772,245],[2751,280],[2759,190],[2751,130],[1886,155],[1804,
255],[1808,100],[1881,100],[2053,115],[1976,95],[2058,95],[1980,230],[1980,335],[2058,320],[2058,335],[1980,245],[1894,255],[1886,265],[1886,335],[1817,330],[
1907,180],[1924,185],[1102,190],[1038,255],[1038,105],[1102,105],[1167,200],[1154,100],[1218,100],[1227,185],[1218,250],[1137,225],[1115,260],[1119,220],[1046,
335],[1115,315],[1106,340],[1046,275],[1180,275],[870,295],[930,340],[822,320],[861,270],[788,250],[822,210],[809,110],[844,175],[818,180],[779,150],[977,125],[
913,145],[926,95],[921,160],[994,165],[994,190],[982,215],[908,185],[943,240],[878,255],[973,315],[921,265],[986,265],[990,285],[861,145],[883,135],[844,95],[
900,295],[60,330],[26,320],[9,265],[90,155],[0,105],[189,100],[189,155],[86,330],[82,340],[39,335],[9,125],[82,165],[1881,871],[1890,981],[1834,906],[1799,876],
[1799,861],[1847,826],[1860,826],[1937,931],[1903,981],[1507,986],[1451,946],[1502,846],[1515,841],[1567,871],[1571,886],[3031,996],[3022,986],[3031,981],[3026,
881],[2992,941],[2962,896],[2962,881],[2983,656],[2962,721],[2970,656],[3026,706],[3100,515],[3026,510],[3091,505],[3035,701],[3100,731],[3168,741],[3125,721],[
3143,716],[3190,721],[3143,671],[3216,671],[3259,576],[3199,626],[3194,606],[3151,505],[3143,556],[3138,546],[3250,566],[3285,510],[3500,515],[3470,495],[3483,
495],[3509,566],[3517,556],[3444,571],[3474,716],[3513,666],[3513,726],[3444,666],[3470,726],[3410,726],[3483,821],[3474,756],[3491,761],[3517,806],[3509,821],[
3457,956],[3504,891],[3504,946],[3483,1006],[3470,1031],[3448,1041],[3422,1031],[3388,986],[3392,956],[3375,951],[3366,1051],[3341,1046],[3319,1056],[3298,1021],
[3289,1026],[3280,1016],[3224,961],[3255,1041],[3194,1021],[3113,941],[3104,951],[3104,871],[3113,881],[3156,881],[3164,906],[3177,936],[3246,891],[3194,776],[
3168,826],[3164,811],[3207,776],[3267,726],[3315,671],[3289,746],[3293,641],[3121,811],[3177,766],[3147,821],[3108,1056],[3087,1056],[3031,1026],[3018,941],[
3001,771],[3224,661],[3384,716],[3427,886],[3237,861],[3358,731],[3358,671],[3108,746],[3031,956],[3371,541],[3444,846],[3293,831],[3104,821],[3035,871],[3345,
541],[3414,596],[3366,661],[3375,826],[3250,876],[3358,771],[3336,611],[3358,631],[3414,611],[3422,876],[3177,891],[3302,821],[3302,796],[1731,1051],[1700,1031],
[1713,946],[1726,530],[1778,606],[1705,566],[1761,520],[1898,616],[1933,536],[1959,576],[1972,621],[1967,646],[1907,666],[1894,636],[1924,716],[1877,666],[1886,
666],[1804,746],[1830,811],[1787,1046],[1774,1056],[1700,656],[1868,586],[1778,796],[1873,515],[1804,786],[1799,581],[1782,756],[2307,1006],[2243,981],[2243,951],
[2406,871],[2342,841],[2406,811],[2415,796],[2406,741],[2505,736],[2458,731],[2497,726],[2445,706],[2437,716],[2333,816],[2295,741],[2226,801],[2221,781],[2204,
766],[2204,741],[2286,691],[2204,641],[2243,596],[2376,661],[2346,616],[2428,616],[2394,566],[2359,576],[2338,566],[2260,520],[2286,571],[2260,536],[2561,571],[
2682,515],[2639,561],[2682,571],[2523,566],[2600,651],[2587,611],[2600,621],[2686,671],[2712,591],[2734,661],[2747,641],[2716,801],[2734,736],[2734,791],[2665,
791],[2622,946],[2704,941],[2712,976],[2708,1006],[2622,1006],[2613,1016],[2617,1056],[2609,1061],[2553,1046],[2531,1011],[2338,1036],[2415,1011],[2372,1061],[
2351,906],[2419,926],[2411,941],[2329,951],[2329,1016],[2264,1011],[2342,891],[2514,671],[2338,661],[2579,671],[2669,611],[2652,736],[2406,1061],[2415,881],[
2415,861],[2419,821],[2540,801],[2441,691],[2307,726],[2312,801],[2587,681],[2609,661],[2622,796],[2613,936],[2536,946],[2514,1006],[2531,881],[2553,736],[2411,
666],[2639,726],[2536,926],[2359,681],[2432,586],[2544,936],[2501,601],[2501,586],[2609,836],[2540,866],[2531,816],[2514,616],[1593,996],[1606,1061],[1580,1026],
[1657,751],[1584,971],[1580,796],[1446,681],[1472,766],[1434,726],[1502,766],[1576,726],[1442,520],[1446,591],[1425,576],[1502,530],[1576,656],[1593,581],[1640,
651],[1589,701],[1662,1061],[1494,596],[1550,626],[1558,556],[973,1021],[960,1066],[917,1066],[956,836],[913,841],[947,771],[1007,826],[951,756],[900,886],[956,
916],[672,956],[684,1021],[667,971],[801,956],[710,866],[654,851],[693,796],[784,911],[788,846],[874,921],[895,846],[878,826],[788,831],[796,816],[788,786],[792,
771],[835,706],[788,711],[779,701],[654,651],[745,716],[689,711],[654,676],[891,581],[857,576],[848,561],[848,525],[865,515],[917,601],[969,546],[982,576],[921,
616],[982,646],[1197,656],[1192,721],[1171,711],[1063,716],[1050,706],[1042,841],[1076,791],[1081,826],[1197,836],[1149,791],[1167,791],[1119,876],[1197,861],[
1180,1021],[1180,956],[1188,1011],[1046,956],[878,1021],[887,766],[934,525],[1012,721],[809,946],[904,651],[930,746],[990,656],[973,921],[917,766],[1042,941],[
857,721],[891,916]];const nameFaces=[0,1,2,3,4,5,2,6,0,7,8,9,10,11,12,12,13,10,14,15,16,17,18,19,20,21,22,21,20,23,24,25,0,3,2,4,26,3,5,15,11,10,27,18,17,22,21,
28,6,2,3,3,26,7,11,15,14,0,6,24,8,7,26,14,16,27,25,24,23,28,9,8,18,27,16,23,24,29,28,17,19,23,29,21,17,28,8,9,28,21,30,31,32,33,34,35,36,33,37,38,39,40,40,41,42,
31,30,42,34,33,36,30,40,42,40,30,38,39,36,37,36,39,38,43,44,45,44,43,46,44,47,48,47,44,46,49,50,51,50,52,51,53,49,54,50,49,53,55,56,57,55,58,59,60,61,62,63,64,
65,64,63,66,67,68,69,55,67,56,59,70,71,60,62,64,64,66,60,68,67,55,61,60,70,72,55,57,70,60,71,58,55,72,70,59,58,73,74,75,76,77,78,78,79,80,78,81,76,82,83,84,85,
86,87,88,89,90,89,88,91,92,88,90,73,92,74,81,78,80,89,91,87,87,91,85,92,73,88,93,77,76,86,85,82,77,93,75,86,82,84,75,93,73,83,82,94,88,73,95,83,94,73,94,95,73,
96,97,98,99,96,100,101,102,103,104,101,105,105,106,107,105,108,104,109,110,111,98,97,109,104,102,101,108,105,107,110,109,97,102,104,112,112,104,113,96,99,97,99,
112,113,112,99,100,114,115,116,114,117,118,119,120,121,120,119,122,123,114,124,125,126,127,128,129,130,131,132,133,114,116,117,120,122,118,134,123,124,118,122,
114,126,134,124,115,114,123,134,126,128,115,123,133,126,125,128,133,123,131,129,128,125,132,131,135,132,130,129,130,132,135,136,137,138,139,140,141,139,142,143,
140,139,144,145,139,143,145,146,147,148,149,150,151,150,152,153,154,155,155,136,138,142,139,141,156,145,143,149,148,157,155,138,153,140,144,158,146,145,156,159,
154,153,158,144,160,157,147,146,151,154,159,151,158,160,147,157,148,154,151,152,150,160,148,150,151,160,161,162,163,164,165,166,167,168,169,166,167,170,171,172,
161,173,174,175,173,176,177,178,179,180,162,161,181,167,166,168,171,161,182,177,176,179,164,166,170,183,171,182,161,165,164,174,183,182,165,161,163,174,173,183,
172,181,161,184,173,175,181,172,180,176,173,184,180,172,178,179,178,177,185,186,187,188,189,190,190,191,192,190,193,188,194,195,196,197,198,199,200,201,202,185,
194,186,193,190,192,195,185,203,194,196,204,185,189,188,205,195,203,189,185,187,197,205,203,194,185,195,198,197,203,204,196,202,201,197,199,202,196,206,197,201,
200,202,206,200,207,208,209,208,207,210,210,211,212,208,210,212,213,214,215,216,217,218,219,217,216,220,219,221,222,223,224,225,226,227,228,229,230,231,213,215,
232,218,217,217,219,220,223,222,221,213,231,230,218,232,233,221,222,220,231,233,232,225,222,224,233,231,215,234,225,224,230,231,228,226,225,234,229,228,226,228,
227,226,235,236,237,238,239,240,235,238,241,238,235,237,239,238,237,242,243,244,244,245,246,243,242,247,242,244,246,248,249,250,251,252,253,254,255,256,254,257,
258,259,260,261,259,261,262,263,264,265,265,248,263,266,267,268,269,248,265,249,248,269,270,253,255,271,258,272,260,259,273,264,263,274,267,266,275,248,250,267,
268,251,276,277,273,259,278,274,263,279,275,266,267,250,268,274,278,262,275,279,277,251,268,250,262,278,259,272,279,271,253,276,251,273,277,272,279,272,277,276,
253,270,258,271,254,255,280,270,257,254,256,255,254,280,281,282,283,283,284,281,285,286,287,286,285,288,289,290,291,292,289,293,294,295,296,293,281,297,286,288,
298,290,289,292,282,294,296,281,293,282,293,298,288,288,292,293,282,293,294,298,293,297,299,300,301,301,302,299,303,304,305,303,306,307,308,309,310,311,312,313,
312,311,314,310,300,299,306,303,305,312,314,309,309,300,310,315,303,307,300,309,314,303,315,308,309,308,315,316,317,318,319,320,321,322,323,324,324,325,322,326,
327,328,329,326,330,329,331,332,333,334,335,336,337,338,338,339,336,335,321,333,323,322,340,341,328,327,333,332,334,317,337,336,342,340,322,337,317,343,340,342,
341,343,317,316,328,341,342,319,316,318,326,329,327,320,319,318,331,329,330,321,335,319,329,332,333,344,345,346,347,348,349,349,350,347,344,351,352,345,344,353,
348,347,354,346,351,344,355,346,354,354,347,355,351,346,355,356,357,358,358,359,360,356,361,362,357,363,364,361,358,360,358,361,356,363,357,356,365,366,367,367,
368,369,367,370,365,370,367,369,371,372,373,374,375,376,376,377,374,378,379,380,379,378,381,382,383,384,385,382,386,387,388,389,390,391,392,393,394,395,396,397,
398,399,396,400,401,402,403,404,401,405,401,406,402,407,408,409,410,411,412,413,414,415,413,416,417,418,419,420,418,421,422,422,423,424,418,425,426,427,428,429,
429,430,431,431,432,433,434,435,436,437,438,439,440,441,442,443,444,434,445,446,447,446,445,448,449,450,451,450,449,452,453,454,455,438,456,457,457,458,371,375,
374,459,379,381,460,383,382,385,391,390,389,394,393,461,397,396,399,406,401,404,408,407,410,410,412,462,416,413,415,419,418,463,418,422,424,427,429,431,435,434,
433,437,439,440,446,448,464,465,450,466,392,449,390,467,454,453,371,438,457,438,371,373,468,459,374,386,460,381,381,385,386,393,399,400,402,406,469,411,410,407,
470,414,413,425,418,424,427,431,433,442,437,440,471,464,448,450,465,451,467,453,472,473,438,468,438,373,468,468,374,473,467,460,386,393,400,474,475,469,406,476,
410,462,414,470,477,418,426,463,444,433,434,437,442,443,464,471,478,479,451,465,438,473,439,460,472,473,480,393,474,481,475,482,410,476,482,477,470,483,427,463,
426,484,443,442,427,478,471,462,466,476,439,473,472,393,480,452,475,481,469,463,427,483,444,443,484,477,471,485,460,467,472,483,427,477,433,444,427,454,467,387,
471,477,427,478,427,444,388,387,467,477,485,479,387,389,390,486,479,485,461,449,392,451,479,486,449,461,452,466,462,465,393,452,461,481,482,476,469,480,474,480,
469,481,487,488,489,490,491,492,491,490,493,494,495,496,494,496,497,494,498,499,499,500,494,501,502,503,504,501,505,487,506,507,506,487,489,492,491,508,495,494,
509,498,494,497,501,504,502,506,489,510,495,509,511,512,504,505,508,510,489,513,511,509,504,512,514,511,513,493,514,512,510,493,513,491,508,514,510,514,508,491,
515,516,517,518,519,520,521,520,522,523,524,525,526,525,524,524,527,526,528,522,520,529,530,531,531,532,533,534,535,536,537,538,539,540,541,542,543,544,545,546,
547,548,547,549,548,547,546,550,551,552,553,554,555,556,555,557,556,558,559,560,559,558,561,562,563,564,564,565,566,567,568,569,567,570,571,572,573,574,575,576,
577,578,573,579,573,572,579,516,515,580,519,518,581,524,521,522,521,524,523,525,526,582,528,520,519,529,531,533,583,534,536,544,543,542,547,550,543,584,552,551,
555,554,585,559,561,586,562,564,566,570,567,569,574,573,587,575,588,576,573,578,577,578,515,517,589,520,590,521,523,591,582,526,592,593,528,594,530,529,594,534,
583,593,542,543,540,595,551,596,585,554,596,597,586,561,598,562,566,599,567,571,600,573,577,601,576,588,515,578,579,520,589,518,591,523,602,539,592,603,528,593,
522,594,529,593,543,550,540,596,554,604,586,597,604,567,598,566,599,600,577,576,601,605,575,577,578,604,602,595,539,603,537,522,593,606,607,540,550,602,604,597,
567,608,598,600,599,571,608,605,601,588,575,518,609,592,539,583,606,593,610,607,550,591,597,611,567,599,608,608,601,612,581,518,575,606,583,537,609,607,610,612,
598,608,613,589,590,538,537,583,607,609,539,598,612,611,589,613,612,592,609,582,582,609,614,591,611,612,612,613,591,582,614,584,597,591,602,552,584,614,604,595,
596,551,595,584,615,616,617,618,619,620,621,622,623,624,621,625,626,627,628,627,626,629,630,631,632,633,632,618,616,615,634,622,621,624,627,629,635,636,631,630,
619,634,615,624,625,620,637,635,629,634,619,618,618,625,633,635,637,636,625,618,620,631,636,637,632,633,630,638,639,640,641,642,643,644,643,645,646,641,647,648,
649,650,649,648,651,652,653,654,655,656,657,646,658,642,659,660,661,661,662,663,664,665,666,667,668,669,669,670,667,671,672,673,673,674,675,676,677,678,679,678,
680,681,682,683,681,684,685,686,687,688,689,690,691,692,689,693,694,695,696,697,694,638,698,647,638,643,644,641,649,651,698,656,652,654,699,661,663,668,667,666,
671,673,675,677,676,700,684,681,683,689,692,690,695,694,697,698,638,640,701,644,645,698,651,702,652,656,655,661,699,659,703,666,667,700,671,675,704,680,705,681,
685,705,690,692,688,706,697,638,638,647,706,657,702,655,707,659,699,666,703,664,671,700,676,705,685,701,686,692,708,697,706,708,702,657,698,709,664,703,678,679,
676,686,708,706,710,698,657,704,709,703,680,703,679,692,686,688,647,698,710,704,699,709,645,705,701,644,687,686,647,710,646,687,644,701,641,646,642,705,645,704,
643,642,707,680,704,703,659,707,642,699,704,707];const nameRims=[[0,1,2,4,5,26,8,17,27,14,11,12,13,10,15,16,18,19,28,22,20,23,25],[24,29,21,9,7,3,6],[42,31,32,
30,38,36,34,35,33,37,39,40,41],[48,44,45,43,46,47],[54,53,50,52,51,49],[67,56,57,72,58,70,61,62,64,65,63,66,60,71,59,55,68,69],[92,74,75,77,78,79,80,81,76,93,73,
83,84,86,87,89,90],[88,91,85,82,94,95],[111,109,98,96,100,112,102,103,101,105,106,107,108,104,113,99,97,110],[133,115,116,117,118,120,121,119,122,114,124,126,
127,125,129,132],[123,131,135,130,128,134],[136,137,138,153,159,151,158,140,141,142,143,156,146,157,149,150,152,154,155],[160,148,147,145,139,144],[181,162,163,
165,166,168,169,167,170,164,161,182,174,175,184,176,179,180],[172,178,177,173,183,171],[194,186,187,189,190,191,192,193,188,185,203,198,199,201,202,204],[196,
206,200,197,205,195],[212,208,209,207,210,211],[213,214,215,233,218,216,219,221,223,224,234,226,229,230],[232,231,228,227,225,222,220,217],[241,235,236,237,239,
240,238],[247,243,244,245,246,242],[269,249,250,251,252,253,255,256,257,258,272,273,260,261,262,274,264,265],[268,266,279,271,254,280,270,276],[248,263,278,259,
277,275,267],[296,282,283,284,281,297,298,286,287,285,288,292,290,291,289,293,294,295],[311,314,300,301,302,299,310,308,303,304,305,306,307,315,309,312,313],[
336,317,318,320,321,333,329,327,341,340,323,324,325,322,342,328,326,330,331,332,334,335,319,316,343,337,338,339],[353,345,346,354,348,349,350,347,355,351,352,
344],[364,357,358,359,360,361,362,356,363],[365,366,367,368,369,370],[458,371,372,373,468,459,375,376,377,374,473,460,379,380,378,381,385,383,384,382,386,467,
388,389,391,392,461,394,395,393,399,397,398,396,400,474,469,402,403,401,405,404,406,475,482,410,408,409,407,411,412,462,465,479,477,414,415,416,417,413,470,483,
463,419,420,418,421,422,423,424,425,426,427,428,429,430,431,432,433,435,436,434,443,437,438,456,457],[452,450,466,476,481,480],[439,440,441,442,484,444,478,464,
446,447,445,448,471,485,486,451,449,390,387,454,455,453,472],[487,488,489,508,492,490,493,511,495,496,497,498,499,500,494,509,513,491,514,504,502,503,501,505,
512,510,506,507],[580,516,517,578,575,581,519,528,594,530,531,532,533,529,593,534,535,536,583,538,539,607,540,541,542,544,545,543,547,549,548,546,550,610,609,
614,552,553,551,596,585,555,557,556,554,604,586,559,560,558,561,597,611,598,562,563,564,565,566,567,568,569,570,571,600,573,587,574,572,579,515],[525,523,602,
595,584,582],[524,527,526,592,603,537,606,522],[520,590,613,591,521],[518,588,601,612,589],[577,599,608,605,576],[634,616,617,615,619,620,624,622,623,621,625,
633,630,636,635,627,628,626,629,637,631,632,618],[694,638,639,640,698,649,650,648,651,702,655,652,653,654,656,657,710,646,658,642,659,660,661,662,663,699,709,
664,665,666,668,669,670,667,703,679,676,671,672,673,674,675,700,677,678,680,705,681,682,683,684,685,701,687,688,690,691,689,693,692,708,697,695,696],[707,643,
645,704],[647,706,686,644,641]];function emit(engine){const cube=G.box(),front='#475354',glass='#77888a',stone='#a8a297',cap='#646866';const box=(k,x,y,z,w,h,d,
col,mat,fr=street)=>{const pose=M.multiply(fr,M.transform([x,y,z],[w,h,d],0));engine.add((fr===street?'teaching92-west-':fr===northFace.pose?'teaching92-north-':
'teaching92-east-')+k,cube,pose,col,[mat,owner,0,0]);};const pane=(x,w,y0,y1,z,tr,mul=0,fr=street)=>{const y=(y0+y1)/2,h=y1-y0;box('glass',x,y,z,w,h,.055,glass,
28,fr);const j=t=>box('frame',x+t,y,z+.053,.080,h+.09,.075,front,29,fr);j(-w/2);j(w/2);for(let i=1;i<=mul;i++)j(w*(i/(mul+1)-.5));for(const yy of [y0,...tr,y1])box(
'frame',x,yy,z+.054,w+.09,.078,.079,front,29,fr);};const span=hi-lo,first=lo+.19*span,pp=.235*span,lw=.066*span;for(let i=0;i<3;i++){const x=first+i*pp;for(
const cen of [x,x+lw+.64])pane(cen,lw,1.14,8.88,.13,[2.40,3.68,5.00,6.32,7.67],1);if(i<2)pane(x+pp*.77,.38,1.02,9.14,.13,[3.71,6.41]);}
for(const y of [2.0,5.30,8.58])pane(lo+span*.066,.79,y-.18,y+.18,.13,[]);const backAt=t=>{const w0=ring[3],w1=ring[4];return .15*local(w0[0]+(w1[0]-w0[0])*t,w0[
1]+(w1[1]-w0[1])*t)[1];};for(let i=0;i<10;i++){const t=.36+.52*(i+.5)/10,x=station(t);if(x<=hi-5.25)pane(x,1.74,10.78,13.16,backAt(t)+.12,[11.21,12.62],1);}
const shaft=(x,z,w,b,t,fr)=>{const cr=[];for(let y=b+1.42;y<t-.45;y+=1.42)cr.push(y);pane(x,w,b,t,z,cr,2,fr);for(const sgn of [-1,1]){box('shaft-return',x+sgn*w/
2,(b+t)/2,z-.47,.07,t-b,.94,glass,28,fr);for(const y of [b,...cr,t])box('frame',x+sgn*w/2,y,z-.47,.09,.073,1.01,front,29,fr);}box('shaft-cap',x,t+.045,z-.44,w+
.14,.10,1.04,cap,29,fr);};shaft(hi-2.9,backAt(.84)+1.02,3.5,10.57,17.04,street);for(const [x,w]of [[2.02,2.75],[5.79,2.84],[9.63,2.95],[14.38,3.18]])pane(x,w,
.92,8.74,.13,[2.16,3.47,4.79,6.11,7.42],1);for(const x of [3.38,5.96,8.73,14.49])pane(x,1.65,10.58,12.77,.13,[11.52],1);pane(4.54,8.64,.20,3.34,.052,[2.46],4,
northFace.pose);box('corner-cap',4.55,3.50,.25,9.15,.15,.65,stone,24,northFace.pose);pane(9.88,.62,3.76,9.49,.064,[5.10,7.58],0,northFace.pose);pane(9.88,.62,
10.56,12.98,.064,[11.12],0,northFace.pose);pane(eastFace.len-2.41,4.50,.20,3.34,.052,[2.46],2,eastFace.pose);box('corner-cap',eastFace.len-2.43,3.50,.25,4.97,
.15,.65,stone,24,eastFace.pose);shaft(eastFace.len-14.16,1.03,4.20,3.62,14.24,eastFace.pose);const letters=new G.Geometry(),fp=nameOutlineMM.map(([x,y])=>[1.79+
x*(5.40/4150),10.11+y*(5.40/4150),.046]),bp=fp.map(([x,y])=>[x,y,.009]);for(let i=0;i<nameFaces.length;i+=3)letters.tri(fp[nameFaces[i]],fp[nameFaces[i+1]],fp[
nameFaces[i+2]]);for(const rm of nameRims)for(let i=0;i<rm.length;i++){const a=rm[i],b=rm[(i+1)%rm.length];letters.quad(bp[a],bp[b],fp[b],fp[a]);}
engine.add('teaching92-north-raised-name',letters,northFace.pose,'#d6d8d5',[24,owner,0,0]);const rail=(a,b,y,z)=>{box('rail',(a+b)/2,y+.54,z,b-a,.044,.05,cap,29);
const n=Math.ceil((b-a)/1.9);for(let j=0;j<=n;j++)box('rail',a+(b-a)*j/n,y+.27,z,.047,.54,.049,cap,29);};rail(.26,station(.16)-.16,14.08,-.12);rail(lo+.16,hi-
.16,10.56,-.12);const eaves=Y.Building026?.inset?.(ring,3.5),w=eaves?[local(...eaves[0])[0],local(...eaves[5])[0]]:[3.49,length-3.50];box('roof-soffit',(w[0]+w[
1])/2,17.435,-3.79,w[1]-w[0],.12,.59,'#c5bdab',24);box('roof-fascia',(w[0]+w[1])/2,17.445,-3.505,w[1]-w[0],.115,.072,cap,29);}
Y.TeachingTwoWest={handles,fit,emit};}
{const prefix='032-restaurant-candidate-',root=M.transform([-392.448,0,256.756],[1,1,1],Math.atan2(2.676,53.096)),sill=.64,approach=.352,rise=(sill-approach)/4;
const handles=k=>k===prefix+'steps'||k===prefix+'runner';function fit(key,data,spatial,geometry){if(!handles(key)||data.length!==28||data[21]!==124){if(handles(
key)&&(data.length!==28||data[21]!==124))throw Error('Unexpected Shaoyuan west restaurant owner');return null;}
const runner=key===prefix+'runner',out=new Float32Array(geometry.v),firstLevel=runner?Math.min(...out.filter((_,i)=>i%8===1)):Math.min(...out.filter((y,i)=>i%8===
1&&y>.001));if(Math.abs(firstLevel-(approach+rise))<.0001)return null;if(Math.abs(firstLevel-.16)>.0001)throw Error(
'Unexpected Shaoyuan west restaurant tread height');for(let j=1;j<out.length;j+=8){const y=out[j];if(!y)continue;const t=Math.round(y/.16);out[j]=approach+rise*
t+(y-t*.16);}
const g={...geometry,v:out};return {geometry:g,data,count:1,spatial:Y.Visibility.prepare(data,g)};}
function emit(engine){const box=G.box(),crown=G.sphere(16,10,.035),sprays=(()=>{const mesh=new G.Geometry(),rng=M.rng(124032);for(let i=0;i<430;i++){const up=
rng()*1.86-.86,a=rng()*Math.PI*2,s=Math.sqrt(1-up*up),n=[s*Math.cos(a),up,s*Math.sin(a)],t=[-Math.sin(a),0,Math.cos(a)],b=M.cross(t,n),cen=M.mul(n,.91+rng()*.11),
at=(u,v,h)=>M.add(cen,M.add(M.mul(t,u),M.add(M.mul(b,v),M.mul(n,h)))),w=.022+rng()*.035,l=.055+rng()*.046,lo=at(0,-l,0),hi=at(0,l,.017),left=at(-w,0,.035),right=
at(w,0,.035);mesh.tri(lo,left,hi);mesh.tri(lo,hi,right);}return mesh;})();const branch=G.cylinder(8,.68),draw=(k,mesh,p,sc,c,mat,turn=0)=>engine.add(
'shaoyuan124-'+k,mesh,M.multiply(root,M.transform(p,sc,turn)),c,[mat,124,0,0]);for(const [u,turn]of [[2.40,.65],[8.90,3.12]]){const z=-4.72,top=1.06;draw(
'planter',box,[u,.64,z],[1.0,.84,.90],'#363937',29);draw('soil',box,[u,top+.006,z],[.92,.012,.82],'#494438',24);draw('stem',branch,[u,top+.012,z],[.045,.47,.045],
'#665948',6);draw('foliage',crown,[u,1.64,z],[.63,.43,.51],'#405a38',3,turn);draw('sprays',sprays,[u,1.64,z],[.66,.47,.54],'#5b7546',3,turn);}
for(let i=0;i<4;i++){const top=approach+(i+1)*rise+.016,bot=i===0?.264:approach+i*rise+.015;draw('carpet-riser',box,[5.65,(top+bot)/2,-5.15+i*.34-.004],[4.9*
2.95/5.5,top-bot,.012],'#b73536',24);}}
Y.ShaoyuanRestaurantFront={emit,handles,fit};}
{const wall='yiyuan46-source-cut-0-v30-walls-46-undefined',edge=5.12,bottom=4.035,top=8.64,local=v=>Y.Yiyuan46.local(v),handles=k=>k===wall||k==='box'||k===
'recessFrametrue';function meshWindow(){const stone=new G.Geometry(),trim=new G.Geometry(),frame=new G.Geometry(),glass=new G.Geometry(),bays=5,w=2*edge/bays,
pier=.285;const blk=(g,l,r,b,c,bk,fr)=>K.unitBox(g,l,r,b,c,bk,fr);for(let i=0;i<=bays;i++){const x=-edge+i*w;blk(stone,Math.max(-edge,x-pier/2),Math.min(edge,x+
pier/2),bottom,top,-.23,.038);}
blk(stone,-edge,edge,6.43,7.36,-.23,.038);blk(trim,-edge,edge,6.43,6.58,.039,.135);blk(trim,-edge,edge,6.58,6.625,.035,.165);blk(trim,-edge,edge,bottom,4.115,-
.23,.050);blk(trim,-edge,edge,7.32,7.37,.039,.087);for(let j=0;j<bays;j++){const a=-edge+j*w+pier/2,b=-edge+(j+1)*w-pier/2,c=(a+b)/2;for(const [lo,hi,tr]of [[
4.115,6.43,5.985],[7.36,top,8.34]]){const s=.032;for(const x of [a,c,b])blk(frame,Math.max(a,x-s),Math.min(b,x+s),lo,hi,-.195,-.074);for(const y of [lo,tr,hi])blk(
frame,a,b,Math.max(lo,y-s),Math.min(hi,y+s),-.195,-.065);for(const [x0,x1]of [[a+s,c-s],[c+s,b-s]])for(const [y0,y1]of [[lo+s,tr-s],[tr+s,hi-s]])blk(glass,x0,x1,
y0,y1,-.196,-.177);}}
return {stone,trim,frame,glass};}
function emit(engine){const door=Y.Yiyuan46,m=M.transform([door.origin[0],0,door.origin[1]],[1,1,1],door.rotation),p=meshWindow();K.addParts(engine,
'yiyuan46-window-',p,{stone:['#c5c3b6',24],trim:['#d2d3c9',24],frame:['#8f9e9c',24],glass:['#718b91',5]},m,46);}
function cutWall(v){const out=new G.Geometry(),planes=[[0,-edge,1],[0,edge,-1],[1,bottom,1],[1,top,-1]];const clip=(poly,ax,at,sgn)=>{const r=[];for(let j=0;j<
poly.length;j++){const a=poly[j],b=poly[(j+1)%poly.length],da=(local(a)[ax]-at)*sgn,db=(local(b)[ax]-at)*sgn;if(da>=0)r.push(a);if((da>=0)!==(db>=0))r.push(a.map(
(v,k)=>v+(b[k]-v)*da/(da-db)));}return r;};const append=poly=>{for(let j=1;j+1<poly.length;j++){const a=poly[0],b=poly[j],c=poly[j+1];if(Math.hypot(...M.cross(M.sub(
b.slice(0,3),a.slice(0,3)),M.sub(c.slice(0,3),a.slice(0,3))))>1e-7)out.v.push(...a,...b,...c);}};for(let i=0;i<v.length;i+=24){const tri=[0,8,16].map(n=>Array.from(
v.slice(i+n,i+n+8)));if(tri.some(p=>Math.abs(local(p)[2])>.060)){append(tri);continue;}let inn=tri;for(const [ax,at,sd]of planes){append(clip(inn,ax,at,-sd));
inn=clip(inn,ax,at,sd);if(!inn.length)break;}}
return out;}
function fit(key,source,spatial,geometry){if(key===wall){const words=new Uint32Array(Float32Array.from(geometry.v).buffer);let h=2166136261;for(const w of words)h=
Math.imul(h^w,16777619);h>>>=0;if(h===3843653748)return null;if(h!==1992839887||source.length!==28||source[21]!==46)throw Error(
'Unrecognized Yiyuan entrance wall '+h);const g=cutWall(Float32Array.from(geometry.v));return {data:source,geometry:g,spatial:Y.Visibility.prepare(source,g),
count:1};}
if(!handles(key))return null;const removed=new Set(),updates=new Map();for(let i=0;i<source.length;i+=28){if(source[i+21]!==46)continue;const row=source.subarray(
i,i+28),p=local([row[12],0,row[14]]),w=Math.hypot(...row.slice(0,3));if(Math.abs(p[2])>.11)continue;const ht=Math.hypot(...row.slice(4,7)),mat=row[20];if((Math.abs(
p[0]+2.314)<.005||Math.abs(p[0]-2.508)<.005)&&Math.abs(w-2.75)<.002&&((key==='box'&&mat===5&&Math.abs(ht-2.624)<.004)||(key==='recessFrametrue'&&mat===9&&Math.abs(
ht-2.65)<.004)))removed.add(i/28);if(key!=='box'||mat!==24||Math.abs(ht-.13)>.001||(Math.abs(p[0]+11.571)>.005&&Math.abs(p[0]-7.523)>.005)||Math.abs(w-(p[0]<0?
23.141:15.046))>.005)continue;const am=row.slice(),dir=p[0]<0?-1:1,wa=Y.Yiyuan46.world(1,0,0),bs=Y.Yiyuan46.world(0,0,0);for(const ax of [0,1,2])am[ax]*=(w-edge)/
w;am[12]+=dir*(wa[0]-bs[0])*edge/2;am[14]+=dir*(wa[2]-bs[2])*edge/2;updates.set(i/28,am);}
if(!removed.size&&!updates.size)return null;if(removed.size!==2||updates.size!==(key==='box'?2:0))throw Error('Partial old Yiyuan window assembly '+key);const count=
source.length/28-removed.size,data=new Float32Array(count*28),bounds=new Float32Array(count*5);let write=0;for(let i=0;i<source.length/28;i++){if(removed.has(i))continue;
const ch=updates.get(i);data.set(ch||source.subarray(i*28,i*28+28),write*28);bounds.set(ch?Y.Visibility.prepare(ch,geometry):spatial.subarray(i*5,i*5+5),write*5);
write++;}
return {data,spatial:bounds,geometry,count};}
Y.YiyuanEastWindows={emit,fit,handles};}
{const chineseFaces=[[[143,145,145,150,176,158,182,150,179,144,166,140,147,138],[7],[1,0,6,1,6,5,1,5,4,1,4,3,1,3,2]],[[122,147,115,138,85,147,92,158,118,151],[5],
[1,0,4,1,4,3,1,3,2]],[[214,42,212,44,213,53,229,57,219,79,220,93,222,95,237,94,241,98,240,113,236,117,231,113,225,101,223,100,218,104,231,131,222,144,228,155,
231,156,239,146,245,145,251,150,265,155,321,156,325,149,322,139,270,142,257,139,247,132,250,115,249,83,233,79,245,54,243,42],[34],[1,0,33,1,33,32,31,30,29,26,25,
24,26,24,23,26,23,22,26,22,21,26,21,20,19,18,17,19,17,16,19,16,15,19,15,14,19,14,13,19,13,12,19,12,11,19,11,10,19,10,9,19,9,8,7,6,5,7,5,4,3,2,1,3,1,32,3,32,31,
27,26,20,27,20,19,4,3,31,28,27,19,28,19,8,7,4,31,29,28,8,8,7,31,8,31,29]],[[302,38,257,42,252,45,256,56,272,55,276,59,277,72,274,75,258,78,260,88,279,91,282,108,
278,114,261,114,259,124,262,128,319,127,321,125,320,115,317,112,296,113,293,110,290,93,294,89,306,89,310,94,316,92,309,89,307,76,292,75,286,63,286,57,289,54,308,
50,308,46],[35],[1,0,34,1,34,33,1,33,32,1,32,31,1,31,30,29,28,27,27,26,25,27,25,24,20,19,18,20,18,17,20,17,16,20,16,15,20,15,14,14,13,12,10,9,8,10,8,7,10,7,6,10,
6,5,4,3,2,4,2,1,4,1,30,29,27,24,29,24,23,29,23,22,21,20,14,21,14,12,21,12,11,21,11,10,21,10,5,5,4,30,5,30,29,5,29,22,5,22,21]],[[167,46,149,45,144,34,136,34,134,
36,135,42,130,46,112,46,109,43,110,37,108,35,99,35,98,43,95,46,83,46,77,49,80,57,97,57,101,61,97,67,78,67,76,71,79,77,119,77,122,80,118,86,91,86,89,88,94,133,
169,133,171,131,166,86,164,84,134,86,131,83,136,77,174,76,175,69,172,66,151,66,147,62,151,56,165,56,168,52,101,118,105,114,123,114,126,120,122,124,105,124,135,
117,138,114,154,113,159,119,155,123,140,124,135,120,133,99,137,95,153,95,157,101,153,105,136,105,100,99,106,95,120,95,125,101,121,105,103,105,111,60,115,56,133,
56,137,59,137,63,134,66,114,66],[44,6,7,6,6,7],[46,50,56,46,56,55,51,50,46,44,27,63,44,63,68,65,57,62,58,57,65,64,63,27,64,27,26,64,26,25,23,22,21,23,21,20,23,
20,19,23,19,18,17,69,75,70,69,17,70,17,16,70,16,15,70,15,14,70,14,13,70,13,12,70,12,11,11,10,9,11,9,8,11,8,7,5,4,3,5,3,2,5,2,1,1,0,43,1,43,42,1,42,41,1,41,40,39,
38,37,39,37,36,39,36,35,33,32,31,31,30,29,28,27,44,28,44,49,28,49,48,52,51,46,52,46,45,45,44,68,45,68,67,65,64,25,65,25,24,23,18,17,23,17,75,23,75,74,70,11,7,70,
7,6,6,5,1,6,1,40,6,40,39,29,28,48,29,48,47,47,46,55,52,45,67,52,67,66,66,65,62,58,65,24,24,23,74,24,74,73,71,70,6,71,6,39,29,47,55,29,55,54,29,54,53,52,66,62,52,
62,61,52,61,60,72,71,39,31,29,53,31,53,52,31,52,60,31,60,59,31,59,58,73,72,39,73,39,35,73,35,34,33,31,58,33,58,24,24,73,34,24,34,33]],[[354,51,354,59,357,65,377,
65,380,68,383,83,384,109,375,130,365,142,372,152,377,156,388,142,396,126,396,103,399,99,431,98,435,106,437,132,428,139,413,138,411,140,412,146,417,155,444,154,
451,147,452,138,447,86,444,83,437,82,397,83,394,80,393,69,397,65,453,64,455,62,453,51,451,49,417,50,407,35,402,32,392,37,396,45,393,50],[43],[1,0,42,41,40,39,41,
39,38,41,38,37,37,36,35,37,35,34,37,34,33,37,33,32,29,28,27,29,27,26,26,25,24,26,24,23,23,22,21,23,21,20,23,20,19,23,19,18,23,18,17,23,17,16,13,12,11,13,11,10,
13,10,9,9,8,7,9,7,6,3,2,1,3,1,42,42,41,37,42,37,32,42,32,31,26,23,16,26,16,15,26,15,14,13,9,6,13,6,5,13,5,4,4,3,42,4,42,31,4,31,30,4,30,29,29,26,14,29,14,13,29,
13,4]],[[508,29,506,31,508,52,505,55,499,55,497,62,500,68,506,68,509,71,503,107,506,116,509,115,510,108,513,105,517,107,523,152,525,154,532,153,525,98,538,91,
546,95,560,79,563,79,566,90,554,102,541,102,539,104,540,112,551,117,547,125,564,135,560,139,542,144,547,153,550,155,557,154,586,143,608,154,614,144,593,131,597,
118,601,114,610,112,607,102,575,102,570,96,576,91,575,84,579,80,599,95,606,88,605,84,583,72,585,69,594,69,601,66,600,57,588,53,590,46,596,40,587,34,578,45,583,
54,575,57,570,51,569,31,559,29,557,33,561,52,557,56,550,57,548,55,551,49,550,43,543,36,539,36,537,42,547,53,543,57,537,58,538,67,540,69,551,69,553,72,540,83,532,
84,522,76,522,71,530,66,530,58,518,51,517,31,562,120,567,114,581,114,584,117,582,123,576,127,566,124],[92,7],[29,92,98,29,98,97,93,92,29,93,29,28,93,28,27,93,27,
26,93,26,25,93,25,24,93,24,23,21,20,19,21,19,18,18,17,16,18,16,15,18,15,14,18,14,13,12,11,10,12,10,9,12,9,8,7,6,5,7,5,4,7,4,3,7,3,2,2,1,0,2,0,91,2,91,90,2,90,89,
2,89,88,2,88,87,2,87,86,82,81,80,82,80,79,82,79,78,82,78,77,77,76,75,77,75,74,77,74,73,77,73,72,77,72,71,68,67,66,68,66,65,68,65,64,68,64,63,62,61,60,60,59,58,
60,58,57,57,56,55,57,55,54,57,54,53,57,53,52,52,51,50,52,50,49,52,49,48,52,48,47,47,46,45,44,43,42,44,42,41,44,41,40,44,40,39,39,38,37,39,37,36,39,36,35,39,35,
34,39,34,33,39,33,32,39,32,31,39,31,30,39,30,29,39,29,97,39,97,96,39,96,95,94,93,23,13,12,8,8,7,2,8,2,86,8,86,85,83,82,77,83,77,71,83,71,70,83,70,69,83,69,68,83,
68,63,83,63,62,62,60,57,62,57,52,62,52,47,62,47,45,44,39,95,44,95,94,18,13,8,18,8,85,18,85,84,18,84,83,18,83,62,45,44,94,45,94,23,45,23,22,21,18,62,62,45,22,62,
22,21]]];const capitals={O:[[[29,96,22,87,2,69,0,55,1,34,9,16,21,4,34,0,47,1,55,5,63,13,67,22,70,39,68,65,64,77,52,91,40,96,28,87,41,87,49,82,56,74,62,61,63,38,
61,27,57,21,50,14,42,9,29,10,21,15,11,30,11,37,8,42,8,57,11,70,15,76,22,83],[17,19],[3,32,31,3,31,30,3,30,29,33,32,3,33,3,2,1,0,16,1,16,15,15,14,13,15,13,12,12,
11,10,12,10,9,12,9,8,8,7,6,8,6,5,5,4,3,5,3,29,5,29,28,5,28,27,34,33,2,34,2,1,8,5,27,8,27,26,8,26,25,8,25,24,35,34,1,12,8,24,12,24,23,12,23,22,12,22,21,17,35,1,
17,1,15,15,12,21,15,21,20,15,20,19,15,19,18,15,18,17]]],N:[[[55,96,52,94,56,20,53,17,45,28,24,69,17,78,16,85,10,93,3,94,0,92,2,64,1,49,5,0,11,1,6,73,8,75,14,73,
53,3,56,0,62,0,64,2,59,79,62,87],[24],[1,0,23,1,23,22,1,22,21,1,21,20,20,19,18,20,18,17,15,14,13,15,13,12,15,12,11,15,11,10,15,10,9,15,9,8,15,8,7,6,5,4,2,1,20,
16,15,7,16,7,6,3,2,20,17,16,6,17,6,4,4,3,20,4,20,17]]],G:[[[26,95,19,92,11,85,2,69,0,57,2,37,9,19,15,11,24,4,37,0,56,2,66,9,62,48,60,50,42,50,37,48,38,41,52,41,
55,38,57,16,47,9,28,11,19,18,13,27,13,33,9,40,9,55,11,58,10,66,15,76,25,84,33,86,45,85,52,82,57,83,55,88,47,94,37,96,32,94],[39],[1,0,38,38,37,36,38,36,35,38,35,
34,38,34,33,38,33,32,38,32,31,38,31,30,38,30,29,28,27,26,25,24,23,17,16,15,17,15,14,17,14,13,17,13,12,12,11,10,10,9,8,10,8,7,7,6,5,7,5,4,7,4,3,3,2,1,3,1,38,3,38,
29,3,29,28,3,28,26,3,26,25,18,17,12,7,3,25,7,25,23,7,23,22,7,22,21,7,21,20,19,18,12,19,12,10,10,7,20,10,20,19]]],B:[[[4,95,0,93,0,80,2,71,5,2,7,0,37,1,45,7,50,
22,46,39,40,47,35,50,41,58,43,74,41,85,30,94,20,96,13,44,32,44,41,37,43,28,42,18,35,11,26,8,15,8,13,11,13,23,11,26,9,41,11,85,25,85,34,80,37,68,36,62,32,57,21,
53,15,53,11,56,7,71,7,82],[17,12,11],[3,28,27,27,26,25,17,28,3,17,3,2,17,2,1,1,39,38,1,38,37,29,39,1,29,1,0,29,0,16,29,16,15,15,14,13,15,13,12,11,10,9,11,9,8,8,
7,6,6,5,4,4,3,27,4,27,25,4,25,24,4,24,23,4,23,22,17,1,37,17,37,36,17,36,35,17,35,34,30,29,15,6,4,22,6,22,21,18,17,34,18,34,33,31,30,15,31,15,12,8,6,21,8,21,20,8,
20,19,32,31,12,32,12,11,11,8,19,11,19,18,11,18,33,11,33,32]]],U:[[[0,96,4,56,4,31,10,12,15,6,28,0,40,0,48,3,55,9,58,23,53,91,50,92,48,90,52,24,49,17,43,11,30,8,
20,13,14,23,12,29,13,36,11,39,12,44,10,52,8,93,5,96],[26],[1,0,25,1,25,24,1,24,23,1,23,22,1,22,21,21,20,19,13,12,11,13,11,10,13,10,9,13,9,8,13,8,7,7,6,5,7,5,4,7,
4,3,3,2,1,3,1,21,3,21,19,3,19,18,3,18,17,3,17,16,14,13,7,7,3,16,7,16,15,7,15,14]]],I:[[[4,96,0,94,0,90,8,84,9,56,14,12,6,7,6,1,25,0,27,2,27,7,20,12,15,81,18,87,
22,88,23,95],[16],[1,0,15,1,15,14,1,14,13,1,13,12,11,10,9,11,9,8,11,8,7,11,7,6,11,6,5,11,5,4,11,4,3,3,2,1,3,1,12,3,12,11]]],L:[[[2,96,0,94,2,78,6,0,43,0,45,2,44,
7,17,9,13,12,14,19,12,25,13,33,10,54,11,71,7,83,7,95],[16],[1,0,15,1,15,14,1,14,13,1,13,12,1,12,11,1,11,10,10,9,8,7,6,5,7,5,4,7,4,3,2,1,10,2,10,8,8,7,3,8,3,2]]],
D:[[[1,96,0,89,6,0,36,0,51,5,61,18,65,38,64,57,58,75,47,87,36,93,25,96,11,86,35,85,51,73,55,64,58,33,53,22,45,14,38,11,15,9,12,12,12,49,10,52,12,60,9,65,10,70,7,
74,7,83],[12,17],[1,28,27,27,26,25,25,24,23,23,22,21,12,28,1,12,1,0,12,0,11,12,11,10,12,10,9,9,8,7,9,7,6,6,5,4,4,3,2,2,1,27,2,27,25,2,25,23,2,23,21,2,21,20,2,20,
19,13,12,9,4,2,19,4,19,18,4,18,17,4,17,16,14,13,9,6,4,16,6,16,15,15,14,9,15,9,6]]],T:[[[0,96,53,96,53,86,32,86,32,0,22,0,22,86,0,86],[8],[1,0,7,1,7,6,6,5,4,6,4,
3,3,2,1,3,1,6]]],E:[[[0,96,41,96,41,86,10,86,10,54,36,54,36,44,10,44,10,10,41,10,41,0,0,0],[12],[11,10,9,11,9,8,11,8,7,7,6,5,7,5,4,3,2,1,3,1,0,3,0,11,11,7,4,11,
4,3]]],F:[[[0,96,42,96,42,86,10,86,10,54,37,54,37,44,10,44,10,0,0,0],[10],[0,9,8,0,8,7,7,6,5,7,5,4,3,2,1,3,1,0,0,7,4,0,4,3]]]};function addLetter(mesh,parts,
point){for(const [xy,rls,tris]of parts){const face=[];for(let i=0;i<xy.length;i+=2)face.push(point(xy[i],xy[i+1]));const turn=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(
b[1]-a[1])*(c[0]-a[0]);for(let i=0;i<tris.length;i+=3){const a=face[tris[i]],b=face[tris[i+1]],c=face[tris[i+2]],area=turn(a,b,c);if(Math.abs(area)>1e-8)mesh.tri(
a,area>0?b:c,area>0?c:b);}
let beg=0;for(let ring=0;ring<rls.length;ring++){const loop=face.slice(beg,beg+rls[ring]);beg+=rls[ring];let area=0;for(let i=0;i<loop.length;i++){const a=loop[
i],b=loop[(i+1)%loop.length];area+=a[0]*b[1]-b[0]*a[1];}if((area>0)!==(ring===0))loop.reverse();for(let i=0;i<loop.length;i++){const a=loop[i],b=loop[(i+1)%loop.length];
mesh.quad([a[0],a[1],2.064],[b[0],b[1],2.064],b,a);}}}}
function buildingName(){const mesh=new G.Geometry(),end=2.138;addLetter(mesh,chineseFaces,(x,y)=>[-9.52+x/120,19.18-y/120,end]);const text='NGTENGFONGBUILDING',
starts=[340,414,503,568,620,695,795,844,926,1002,1104,1160,1231,1267,1318,1386,1424,1502];for(let i=0;i<text.length;i++){const left=-21.6+starts[i]/138;
addLetter(mesh,capitals[text[i]],(x,y)=>[left+x*.0070,17.87+y*.0070,end]);}
addLetter(mesh,[[[[-9.79,17.54],[-9.72,17.54],[-9.72,18.98],[-9.79,18.98]].flat(),[4],[0,1,2,0,2,3]]],(u,y)=>[u,y,end]);return mesh;}
const beltKeys=new Set(['052-face-2-box','052-face-3-box']);function fit(key,rows,spatial,geometry){if(!beltKeys.has(key))return null;const brick=Float32Array.from(
M.color('#858985'));let result;for(let i=0;i<rows.length;i+=28){if(rows[i+21]!==178||Math.abs(rows[i+13]-4.36)>.001||Math.abs(rows[i+5]-.18)>.001||brick.every((
v,j)=>rows[i+16+j]===v))continue;if(!result)result=new Float32Array(rows);result.set(brick,i+16);}
return result?{geometry,data:result,spatial,count:result.length/28}:null;}
function dentils(){const mesh=new G.Geometry(),lo=4.14,hi=4.275,course=(len,pt)=>{for(let u=.11;u<len;u+=.355){const a=pt(u-.087,lo,.005),b=pt(u+.087,lo,.005),c=
pt(u+.087,lo,.145),d=pt(u-.087,lo,.145),tp=p=>[p[0],hi,p[2]];mesh.quad(a,b,c,d);mesh.quad(a,d,tp(d),tp(a));mesh.quad(d,c,tp(c),tp(d));mesh.quad(c,b,tp(b),tp(c));
}};course(36.3,(u,y,v)=>[u,y,v]);course(7.7,(u,y,v)=>[-v,y,u-7.7]);return mesh;}
function emit(engine){engine.add('science183-west-raised-name',buildingName(),M.transform([232.781,0,182.885],[1,1,1],-Math.atan2(8.128,.368)),'#dfdfd8',[29,183,
0,0]);const angle=Math.atan2(3.497,66.282),c=Math.cos(angle),s=Math.sin(angle);engine.add('wenshi178-southwest-brick-dentils',dentils(),M.transform([114.689+
1.65*c+17.99*s,0,114.665-1.65*s+17.99*c],[1,1,1],angle),'#858985',[30,178,0,0]);}
Y.TeachingStreetDetails={emit,handles:k=>beltKeys.has(k),fit};}
{Y.ScienceOneNorthHedge={emit(engine){const lawn=Y.CAMPUS.landcover.find(f=>f.id==='way/1100981088'),[a,b]=lawn.ring,dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,
dz),at=d=>[a[0]+(dx*d-dz*.62)/len,a[1]+(dz*d+dx*.62)/len];Y.BeigongGarden.plantLine(engine,at(.75),at(len-4.35),.92,.73);}};}
{const sourceKey='footpaths-pond-ground-cut-6',owner=687,first=6,last=8,keys=['site-walk-west-shore-pebbles','site-walk-west-shore-flags',
'site-walk-west-shore-edging'];function selected(){const f=Y.CAMPUS.features.find(f=>f.properties.id==='way/1165051996'&&f.properties.pickId===owner);if(!f)return null;
const line=f.geometry.coordinates;if(line[first]?.[0]!==-150.259||line[last+1]?.[0]!==-130.48)return null;return {line,width:f.properties.width,ribbon:
Float32Array.from(G.ribbon(line,f.properties.width,.12).v)};}
function fit(key,rows,spatial,geometry){if(key!==sourceKey||rows.length!==28||rows[20]!==7||rows[21]!==0)return null;const road=selected();if(!road)return null;
const v=geometry.v instanceof Float32Array?geometry.v:Float32Array.from(geometry.v),offsets=[];for(let j=first*48;j<(last+1)*48;j+=24)offsets.push(j);const removed=
[];for(let i=0;i<v.length;i+=24)if(offsets.some(j=>v[i]===road.ribbon[j]&&[1,2,8,9,10,16,17,18].every(k=>v[i+k]===road.ribbon[j+k])))removed.push(i/24);if(!removed.length)return null;
if(removed.length!==offsets.length)throw Error('Review the west shore footpath source triangles');const next=new Float32Array(v.length-removed.length*24);let from=
0,write=0;for(const id of removed){const at=id*24;next.set(v.subarray(from,at),write);write+=at-from;from=at+24;}next.set(v.subarray(from),write);return {data:
rows,spatial:spatial||Y.Visibility.prepare(rows,{v:next}),geometry:{...geometry,v:next},count:1,removedTriangles:removed};}
function emit(engine){const road=selected();if(!road)return;const {line,ribbon,width}=road,bed=new G.Geometry(),flag=new G.Geometry(),edge=new G.Geometry();let station=
0,count=0,nextStart=.18,nextEnd=.60,half=.25,shift=0;const advance=()=>{count++;nextStart=nextEnd+.25+.045*(count%3);nextEnd=nextStart+.395+.031*(count%4);half=
.243+.006*(count%4);shift=.012*((count%3)-1);};for(let n=first;n<=last;n++){const j=n*48,seg=Math.hypot(line[n+1][0]-line[n][0],line[n+1][1]-line[n][1]),corners=
[0,8,16,40].map(k=>[ribbon[j+k],ribbon[j+k+1],ribbon[j+k+2]]);const point=(s,u)=>{const t=(s-station)/seg;return [0,1,2].map(k=>(corners[0][k]+(corners[1][k]-
corners[0][k])*t)*(1-u)+(corners[3][k]+(corners[2][k]-corners[3][k])*t)*u);};const surface=(m,a,b,l,r)=>{const verts=[point(a,l),point(b,l),point(b,r),point(a,r)];
for(const tri of [[0,1,2],[0,2,3]]){const p=tri.map(i=>verts[i]);m.tri(...p,p.map(q=>[q[0],q[2]]),[[0,1,0],[0,1,0],[0,1,0]]);}};const kerb=.075/width,end=
station+seg;surface(edge,station,end,0,kerb);surface(edge,station,end,1-kerb,1);let a=station;while(a<end-1e-8){if(a>=nextEnd-1e-8)advance();const inset=a>=
nextStart-1e-8,b=Math.min(end,inset?nextEnd:nextStart);if(inset){const l=.5-half+shift,r=.5+half+shift;surface(bed,a,b,kerb,l);surface(flag,a,b,l,r);surface(bed,
a,b,r,1-kerb);}else surface(bed,a,b,kerb,1-kerb);a=b;}
station=end;}
for(const [i,g,col,mat]of [[0,bed,'#756963',55],[1,flag,'#8a8883',21],[2,edge,'#8b7d75',21]])engine.add(keys[i],g,M.identity(),col,[mat,owner,0,0]);}
Y.WestShoreFootpath={sourceKey,handles:k=>k===sourceKey,fit,emit};}
{const isPavement=(rib,x,z)=>{for(let j=5*48;j<10*48;j+=24){const ax=rib[j],az=rib[j+2],dx=rib[j+8]-ax,dz=rib[j+10]-az,ex=rib[j+16]-ax,ez=rib[j+18]-az,det=dx*ez-
dz*ex,u=((x-ax)*ez-(z-az)*ex)/det,v=(dx*(z-az)-dz*(x-ax))/det;if(Math.min(u,v,1-u-v)>=0)return true;}return false;};function emit(engine,terrain=Y.CampusTerrain){
if(!terrain?.ready)return;const feature=Y.CAMPUS.features.find(f=>f.properties.id==='way/1165051996'&&f.properties.pickId===687);if(!feature)return;const line=
feature.geometry.coordinates,path=line.slice(6,10),ribbon=G.ribbon(line,2,0).v,spans=[],ends=[],sample=(x,z)=>terrain.height(x,z)+(isPavement(ribbon,x,z)?.12:
.035),random=K.lcg(6871165);let length=0;for(let j=0;j+1<path.length;j++){const [x,z]=path[j],dx=path[j+1][0]-x,dz=path[j+1][1]-z,l=Math.hypot(dx,dz);spans.push(
{x,z,dx:dx/l,dz:dz/l,s:length,l});length+=l;ends.push(length);}
const names=['west-shore-litter-willow','west-shore-litter-broad'],leaves=[[[-.52,0],[-.22,.46],[.16,.32],[.5,.09],[.14,-.24],[-.20,-.39]],[[-.52,0],[-.21,.40],
[.13,.47],[.50,-.02],[.17,-.38],[-.20,-.45]]];const meshes=leaves.map(r=>{const g=new G.Geometry(),p=r.map(([x,z],i)=>[x,i===3?.12:0,z]);g.plantSeasons=4;for(
let j=0;j<6;j++)g.tri([0,.39,.03],p[j],p[(j+1)%6]);return g;});const leaf=(s,side,d)=>{if(s<.2||s>length-.2)return;const i=ends.findIndex(e=>s<=e),g=spans[i],j=
(i+6)*48,t=(s-g.s)/g.l,cx=g.x+g.dx*(s-g.s),cz=g.z+g.dz*(s-g.s),edg=side<0?0:40,end=side<0?8:16;const ex=ribbon[j+edg]+(ribbon[j+end]-ribbon[j+edg])*t,ez=ribbon[
j+edg+2]+(ribbon[j+end+2]-ribbon[j+edg+2])*t,ed=Math.hypot(ex-cx,ez-cz),x=ex+d*(ex-cx)/ed,z=ez+d*(ez-cz)/ed;const broad=random()>.67,k=broad?1:0,angle=random()*
2*Math.PI,l=broad?.048+.039*random():.070+.050*random(),w=broad?.027+.030*random():.011+.009*random();const ax=Math.cos(angle)*l,az=Math.sin(angle)*l,bx=-Math.sin(
angle)*w,bz=Math.cos(angle)*w,sy=sample(x,z),dhx=(sample(x+.026,z)-sample(x-.026,z))/.052,dhz=(sample(x,z+.026)-sample(x,z-.026))/.052;if(![sy,dhx,dhz].every(
Number.isFinite))return;const dy=dhx*ax+dhz*az,dv=dhx*bx+dhz*bz;let offset=.0025;const heights=leaves[k].map(([q,v])=>sample(x+ax*q+bx*v,z+az*q+bz*v));if(!heights.every(
Number.isFinite)||Math.max(...heights)-Math.min(...heights)>.018)return;for(let q=0;q<6;q++){const [u,v]=leaves[k][q];offset=Math.max(offset,heights[q]-sy-dy*u-
dv*v+.002);}if(offset>.009)return;const pale=random(),gold=random(),rgb=broad?[130+pale*38,105+gold*30,62+pale*20]:[146+pale*37,133+gold*29,61+pale*20];engine.add(
names[k],meshes[k],[ax,dy,az,0,0,.0075,0,0,bx,dv,bz,0,x,sy-terrain.height(x,z)+offset,z,1],'#'+rgb.map(n=>Math.round(n).toString(16).padStart(2,'0')).join(''),[
38,0,0,0]);};for(let i=0;i<34;i++){const s=.48+random()*(length-.96),side=random()>.5?1:-1,n=8+Math.floor(random()*17),lat=.16+.85*random(),sp=.22+.79*random();
for(let j=0;j<n;j++)leaf(s+(random()+random()+random()-1.5)*sp,side,.06+Math.abs(lat+(random()+random()-1)*.64));}
for(let i=0;i<170;i++)leaf(.25+random()*(length-.5),random()>.5?1:-1,random()<.13?-.08-.23*random():.06+1.52*random());const cube=G.box();for(const [x,z,yaw]of [
[-139.796,-181.576,.76],[-132.893,-187.646,1.13]]){const co=Math.cos(yaw),si=Math.sin(yaw);engine.add('west-shore-low-posts',cube,[.112*co,0,-.112*si,0,0,.75,0,
0,si*.127,0,co*.127,0,x,.035+.375,z,1],'#1d2224',[38,0,0,0]);}}
Y.WestShoreLitter={emit};}
{const owner=50,source='way/226702940';function emit(engine,fences,terrain=Y.CampusTerrain){if(!terrain?.ready)return;const feature=Y.CAMPUS.features.find(f=>f.properties.id===
source&&f.properties.pickId===owner);if(!feature)return;const ring=feature.geometry.coordinates[0],datum=terrain.objectHeight(owner,...feature.properties.centre),
faces=new G.Geometry(),caps=new G.Geometry();const edges=ring.slice(1).map((b,i)=>{const a=ring[i],l=Math.hypot(b[0]-a[0],b[1]-a[1]);return {a,b,length:l,n:[(b[
1]-a[1])/l,(a[0]-b[0])/l]};});const runs=fences.filter(r=>r.pickId===owner&&r.source===source).map(r=>{const mid=r.a.map((x,i)=>(x+r.c[i])/2);return {...r,edge:
edges.findIndex(e=>Y.Footprints.distSegment(mid,e.a,e.b)<.001)};}).filter(r=>r.edge===0||r.edge===2||r.edge===3);const tag=p=>p.join(','),starts=new Map(runs.map(
r=>[tag(r.a),r])),ends=new Map(runs.map(r=>[tag(r.c),r])),off=(e,nb)=>{const n=edges[e].n,m=nb?edges[nb.edge].n:n,s=1/(1+n[0]*m[0]+n[1]*m[1]);return [(n[0]+m[0])*
s,(n[1]+m[1])*s];};for(const run of runs){const prev=ends.get(tag(run.a)),next=starts.get(tag(run.c)),na=off(run.edge,prev),nb=off(run.edge,next),secs=Math.ceil(
Math.hypot(run.c[0]-run.a[0],run.c[1]-run.a[1])/.50);const sec=t=>{const x=run.a[0]+(run.c[0]-run.a[0])*t,z=run.a[1]+(run.c[1]-run.a[1])*t,nx=na[0]+(nb[0]-na[0])*
t,nz=na[1]+(nb[1]-na[1])*t,at=(w,y)=>[x+nx*w,y,z+nz*w],out=at(.105,0),ft=terrain.height(out[0],out[2])-datum-.01;return [at(0,.20),at(.125,.20),at(.125,.155),at(
.105,.155),at(.105,ft),at(0,ft)];};const tile=.14,edge=edges[run.edge];const wallFace=(a,b)=>{const dp=Math.max(.155-a[4][1],.155-b[4][1]),dist=p=>(p[0]-edge.a[
0])*(-edge.n[1])+(p[2]-edge.a[1])*edge.n[0];for(let row=0;row*tile<dp;row++){const at=(s,y)=>[s[3][0],Math.max(s[4][1],y),s[3][2]],hi=.155-row*tile,lo=hi-tile,p=
[at(a,hi),at(b,hi),at(b,lo),at(a,lo)],uv=p.map(v=>[.24*(dist(v)/tile-(row%2)/2),.060*(.155-v[1])/tile]);if(p[1][1]>p[2][1])faces.tri(p[0],p[1],p[2],[uv[0],uv[1],
uv[2]]);if(p[0][1]>p[3][1])faces.tri(p[0],p[2],p[3],[uv[0],uv[2],uv[3]]);}};const end=(s,rev)=>{const q=(g,a,b,c,d)=>rev?g.quad(d,c,b,a):g.quad(a,b,c,d),bk=[s[0][
0],s[2][1],s[0][2]];q(caps,s[0],bk,s[2],s[1]);q(faces,bk,s[5],s[4],s[3]);};let a=sec(0);if(!prev)end(a,true);for(let k=1;k<=secs;k++){const b=sec(k/secs);for(
let i=0;i<3;i++)caps.quad(a[i],b[i],b[i+1],a[i+1]);wallFace(a,b);a=b;}if(!next)end(a,false);}
for(const [sf,m,c]of [['face',faces,'#92948a'],['cap',caps,'#aba99e']])if(m.v.length)engine.add('second-tennis-boundary-'+sf,m,M.identity(),c,[sf==='face'?31:24,
owner,0,0]);}
Y.SecondTennisBoundary={emit};}
{const wings=[{id:369,x:-67.063,z:-501.7596,yaw:.13727375,front:2.50325,door:-1.53045,width:1.06},{id:371,x:-39.5674,z:-505.6895,yaw:.1484331,front:2.45373,door:
1.60545,width:1.11}];function emit(engine){const box=G.box();for(const {id,x,z,yaw,front,door,width}of wings){const cos=Math.cos(yaw),sin=Math.sin(yaw),part=(k,
u,y,dp,w,h,d,c,mat)=>engine.add('stanford-north-'+k,box,M.transform([x+cos*u+sin*(front+dp),y,z-sin*u+cos*(front+dp)],[w,h,d],yaw),c,[mat,id,0,0]);const foot=
.622,rail=1.445,h=rail-foot,cen=(rail+foot)/2;part('door',door,cen,.145,width,h,.085,'#713d32',6);for(const s of [-1,1]){part('door',door+s*width/4,cen,.191,
width/2-.08,h-.14,.035,'#854434',6);part('door',door+s*(width/2-.022),cen,.202,.044,h,.082,'#854434',6);}
part('room-plate',door/2,2.052,.008,.15,.27,.016,'#9f7c54',29);part('room-plate',door/2,2.052-.043,.0175,.14,.173,.003,'#deddd7',29);}}
Y.StanfordNorthRoomPlates={emit};}
{const copingHeights={rubble:2.665,masonry:2.677},rubbleKey=/^perimeter335-rubble-\d-([0-3])$/,northRailKey=/^north336-rail-(panel|post)$/,v17Key=
/^v30-v17-(glass|window-frame|lattice)$/,clippedBarcodeKey=/^v30-clipped-(?:354|359|362)-historic-segment-(?:#496164\|5\|0|#854434\|6\|0)$/,BARCODE_IDS=new Set(
[354,356,357,359,360,361,362]);const SW_A=[-310.212,621.726],SW_B=[-302.184,757.355],YANYUAN_A=[476.364,572.78],YANYUAN_B=[474.444,577.363];let barcodePlans=
null;const near=(a,b,e=.002)=>Math.abs(a-b)<e,distSeg=(px,pz,a,b)=>{const vx=b[0]-a[0],vz=b[1]-a[1],l2=vx*vx+vz*vz,t=l2>0?Math.max(0,Math.min(1,((px-a[0])*vx+(
pz-a[1])*vz)/l2)):0;return Math.hypot(px-a[0]-t*vx,pz-a[1]-t*vz);};const handles=key=>key==='box'||key==='v30-box'||key==='perimeter-south-cap-moulding'||key===
'langrun345-roof-inner-skin'||key==='langrun345-wall-roof-closure'||rubbleKey.test(key)||northRailKey.test(key)||v17Key.test(key)||clippedBarcodeKey.test(key);
const rebuild=(out,g)=>({data:out,geometry:g,spatial:Y.Visibility.prepare(out,g),count:out.length/28});function scaleMeshY(g,remap){const v=new Float32Array(g.v);
for(let k=0;k<v.length;k+=8){const [y,sy]=remap(v[k+1]);v[k+1]=y;if(sy!==1){const ny=v[k+4]/sy,n=Math.hypot(v[k+3],ny,v[k+5]);if(n>0){v[k+3]/=n;v[k+4]=ny/n;v[k+
5]/=n;}}}return {v,detailWidth:g.detailWidth||0};}
function fitInnerRoof(g){const v=new Float32Array(g.v);for(let i=0;i<v.length;i+=24){for(let o=0;o<24;o+=8)v[i+o+1]=Math.max(8.20,v[i+o+1]-.22);const ux=v[i+8]-
v[i],uz=v[i+10]-v[i+2],vx=v[i+16]-v[i],vz=v[i+18]-v[i+2];if(uz*vx-ux*vz>0){for(let c=0;c<8;c++){const t=v[i+8+c];v[i+8+c]=v[i+16+c];v[i+16+c]=t;}for(let o=0;o<
24;o+=8){v[i+o+3]=-v[i+o+3];v[i+o+4]=-v[i+o+4];v[i+o+5]=-v[i+o+5];}}}return {v,detailWidth:g.detailWidth||0};}
function fitClosureRoof(g){const v=new Float32Array(g.v);for(let k=1;k<v.length;k+=8)if(v[k]>8.18)v[k]=Math.max(8.17,v[k]-.12);return {v,detailWidth:g.detailWidth||
0};}
function sliceBox(row,t0,t1,yLo,yHi){const r=row.slice(),ax=r[0],ay=r[1],az=r[2],len=Math.hypot(ax,az),ux=ax/len,uz=az/len,mid=(t0+t1)/2,span=t1-t0;r[0]=ux*span;
r[2]=uz*span;r[1]=len>0?ay*(span/len):0;r[12]+=ux*mid;r[14]+=uz*mid;if(yHi!==undefined){r[5]=yHi-yLo;r[13]=(yLo+yHi)/2;}return r;}
function fit355(rows,spatial,geometry){const px=-18.867,pz=-530.06,len=Math.hypot(10.077,-1.38),ux=10.077/len,uz=-1.38/len,keep=[],extra=[];let dirty=false;for(
let i=0;i<rows.length;i+=28){if(rows[i+21]!==355){keep.push(i);continue;}
const x=rows[i+12],y=rows[i+13],z=rows[i+14],h=rows[i+5],mat=rows[i+20],w=Math.hypot(rows[i],rows[i+2]),d=Math.hypot(rows[i+8],rows[i+10]),top=y+h/2,lo=y-h/2;if(
mat===6&&h<.12&&w>8&&d>8){dirty=true;continue;}
if(top>4.26&&z>-535.2&&z<-531&&w>1.2){const proj=(x-px)*ux+(z-pz)*uz,step=(rows[i]*ux+rows[i+2]*uz)>=0?1:-1,hf=w/2,a=proj-hf,b=proj+hf,clipLo=-5.12,clipHi=5.12;
if(b>clipLo&&a<clipHi){const isWall=mat===24&&near(lo,.48,.05),or=rows.slice(i,i+28);if(step<0){or[0]=-or[0];or[1]=-or[1];or[2]=-or[2];}const add=(u0,u1,y0,y1)=>
{if(u1-u0>.04)extra.push(sliceBox(or,u0-proj,u1-proj,y0,y1));};dirty=true;if(a<clipLo)add(a,Math.min(b,clipLo),lo,top);if(isWall)add(Math.max(a,clipLo),Math.min(
b,clipHi),lo,4.25);if(b>clipHi)add(Math.max(a,clipHi),b,lo,top);continue;}}
keep.push(i);}
if(!dirty)return null;const out=new Float32Array(keep.length*28+extra.length*28);let p=0;for(const i of keep){out.set(rows.subarray(i,i+28),p);p+=28;}for(const r of extra){
out.set(r,p);p+=28;}return rebuild(out,geometry);}
function buildBarcodePlans(rows,seedTest){const seeds=new Map();for(let i=0;i<rows.length;i+=28){const pid=rows[i+21];if(!BARCODE_IDS.has(pid)||!seedTest(rows,i))continue;
const x=rows[i+12],z=rows[i+14],w=Math.hypot(rows[i],rows[i+2]),ux=rows[i]/w,uz=rows[i+2]/w,nx=-uz,nz=ux,gk=pid+'|'+Math.atan2(uz,ux).toFixed(2)+'|'+Math.round(
(x*nx+z*nz)*4);if(!seeds.has(gk))seeds.set(gk,[]);seeds.get(gk).push({i,pid,cx:x,cz:z,ux,uz,nx,nz,gw:w,s:x*ux+z*uz,n:x*nx+z*nz});}
const byPid=new Map();for(const list of seeds.values()){list.sort((a,b)=>a.s-b.s);const runs=[];let cur=[list[0]];for(let j=1;j<list.length;j++){if(list[j].s-
list[j-1].s>.8){runs.push(cur);cur=[list[j]];}else cur.push(list[j]);}runs.push(cur);for(const run of runs){const sMin=run[0].s-run[0].gw/2,sMax=run.at(-1).s+
run.at(-1).gw/2,L=sMax-sMin;if(L<.5)continue;const count=Math.max(1,Math.floor((L-.5)/2.6)),pitch=L/count,baseTarget=Math.min(1.22,pitch*.50),pid=run[0].pid,
used=new Set();if(!byPid.has(pid))byPid.set(pid,[]);for(let k=0;k<count;k++){const goal=sMin+(k+.5)*pitch;let best=null,bestD=Infinity;for(const p of run){if(
used.has(p.i))continue;const d=Math.abs(p.s-goal);if(d<bestD){bestD=d;best=p;}}if(!best)continue;used.add(best.i);best.kept=true;best.scaleX=Math.max(.55,Math.min(
baseTarget,2*Math.max(.28,Math.min(best.s-sMin,sMax-best.s)-.18)))/best.gw;}
for(const p of run)byPid.get(pid).push(p);}}
return byPid;}
function scaleRowAlong(out,p,cx,cz,ux,uz,s){const f=s-1;for(const o of [0,8]){const dx=out[p+o],dz=out[p+o+2],dot=dx*ux+dz*uz;out[p+o]+=f*dot*ux;out[p+o+2]+=f*
dot*uz;}const ds=(out[p+12]-cx)*ux+(out[p+14]-cz)*uz;out[p+12]+=f*ds*ux;out[p+14]+=f*ds*uz;}
function fitBarcode(key,rows,spatial,geometry){const kind=v17Key.exec(key)[1];let plans=barcodePlans;if(kind==='glass'){plans=buildBarcodePlans(rows,()=>true);
barcodePlans=plans;}else if(!plans)plans=buildBarcodePlans(rows,(r,i)=>kind==='window-frame'?(r[i+5]<.2&&(r[i+13]<1.6||r[i+13]>3.0)):(r[i+5]>1.7));const keep=[];
let dirty=false;for(let i=0;i<rows.length;i+=28){const pid=rows[i+21];if(!BARCODE_IDS.has(pid)){keep.push(rows.subarray(i,i+28));continue;}dirty=true;const all=
plans.get(pid);if(!all)continue;let hit=null;if(kind==='glass')hit=all.find(w=>w.kept&&w.i===i);else {const x=rows[i+12],z=rows[i+14];let bestD=.25;for(const w of all){
if(Math.abs((x-w.cx)*w.nx+(z-w.cz)*w.nz)>.10)continue;const d=Math.abs((x-w.cx)*w.ux+(z-w.cz)*w.uz);if(d<bestD){bestD=d;hit=w;}}}
if(!hit||!hit.kept)continue;const r=rows.slice(i,i+28);scaleRowAlong(r,0,hit.cx,hit.cz,hit.ux,hit.uz,hit.scaleX);keep.push(r);}
if(!dirty)return null;const out=new Float32Array(keep.length*28);for(let k=0;k<keep.length;k++)out.set(keep[k],k*28);return rebuild(out,geometry);}
function fitBoxes(rows,spatial,geometry){let out=null,bounds=null;const isPost=(m,w,h,d,y)=>m===29&&near(h,2.1)&&near(w,.09)&&near(d,.09)&&near(y,1.21),isRail=(
m,h,d,y)=>m===29&&near(h,.065)&&near(d,.065)&&(near(y,.38)||near(y,2.18)),isPlinth=(m,h,d,y)=>m===10&&near(h,.26)&&near(d,.34)&&near(y,.29),isPick=(m,w,h,d,y)=>
m===29&&near(h,1.94)&&near(w,.035)&&near(d,.035)&&near(y,1.21);for(let i=0;i<rows.length;i+=28){if(rows[i+21]!==0)continue;const x=rows[i+12],y=rows[i+13],z=
rows[i+14],h=rows[i+5],m=rows[i+20],w=Math.hypot(rows[i],rows[i+2]),dp=Math.hypot(rows[i+8],rows[i+10]);const fp=isPost(m,w,h,dp,y)||isRail(m,h,dp,y)||isPlinth(
m,h,dp,y)||isPick(m,w,h,dp,y);if(fp&&distSeg(x,z,SW_A,SW_B)<1){out??=rows.slice();bounds??=spatial.slice();for(let k=0;k<12;k++)out[i+k]=0;out[i+13]=-999;bounds.fill(
0,i/28*5,i/28*5+5);continue;}
let ny=y,nh=h,ch=false;if(m===10&&near(y,1.17)&&near(h,2.02)&&near(dp,.42)){ny=1.275;nh=2.49;ch=true;}else if(m===10&&near(y,2.25)&&near(h,.14)&&near(dp,.55)){
ny=2.59;ch=true;}else if(z>740&&x>=-304&&x<=152){if(m===24&&near(y,1.20)&&near(h,1.80)&&near(dp,.40)){ny=1.37;nh=2.14;ch=true;}else if(m===18&&near(y,2.15)&&
near(h,.20)&&near(dp,.43)){ny=2.49;ch=true;}else if(m===10&&near(y,2.29)&&near(h,.08)&&near(dp,.52)){ny=2.63;ch=true;}}else if(m===10&&near(y,.26)&&near(h,.20)&&
near(dp,.26)){ny=.21;nh=.42;ch=true;}
if(!ch&&fp){if(isPost(m,w,h,dp,y)){ny=1.33;nh=2.34;ch=true;}else if(m===29&&near(h,.065)&&near(dp,.065)){ny=near(y,.38)?.48:2.41;ch=true;}else if(isPick(m,w,h,
dp,y)){ny=1.45;ch=true;}}
if(ch){out??=rows.slice();out[i+13]=ny;out[i+5]=nh;bounds??=spatial.slice();bounds.set(Y.Visibility.prepare(out.subarray(i,i+28),geometry),i/28*5);}}
return out?{data:out,geometry,spatial:bounds||spatial,count:out.length/28}:null;}
function fit(key,rows,spatial,geometry){if(!handles(key))return null;if(key==='box')return fitBoxes(rows,spatial,geometry);if(key==='v30-box')return fit355(rows,
spatial,geometry);if(key==='perimeter-south-cap-moulding')return rebuild(rows.slice(),scaleMeshY(geometry,y=>[y+.34,1]));if(key==='langrun345-roof-inner-skin')return rebuild(
rows.slice(),fitInnerRoof(geometry));if(key==='langrun345-wall-roof-closure')return rebuild(rows.slice(),fitClosureRoof(geometry));if(rubbleKey.test(key)){const s=
2.52/2.01;return rebuild(rows.slice(),scaleMeshY(geometry,y=>[-.16+(y-.01)*s,s]));}
const rail=northRailKey.exec(key);if(rail)return rebuild(rows.slice(),scaleMeshY(geometry,rail[1]==='panel'?y=>{const s=(2.22-.2375)/(1.7877-.1775);return [
.2375+(y-.1775)*s,s];}:y=>{if(y<=.001)return [-.16,1];const s=(2.32-.26)/(1.9175-.20);return [.26+(y-.20)*s,s];}));if(v17Key.test(key))return fitBarcode(key,
rows,spatial,geometry);if(clippedBarcodeKey.test(key))return {data:new Float32Array(0),geometry,spatial:new Float32Array(0),count:0};return null;}
const addBox=(eng,cube,x,y,z,w,h,d,yaw,col,mat)=>eng.add('perimeter335-polish-box',cube,M.transform([x,y,z],[w,h,d],yaw),col,[mat,0,0,0]);const addCoping=(eng,
cg,a,c,y,w,col)=>{const dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz);if(len<.04)return;const n=Math.max(1,Math.ceil(len/1.15)),yaw=Math.atan2(-dz,dx);for(let j=
0;j<n;j++){const t=(j+.5)/n;eng.add('site-wall-coping',cg,M.transform([a[0]+dx*t,y,a[1]+dz*t],[Math.max(.02,len/n-.012),.036,w],yaw),col,[21,0,0,0]);}};const addPilaster=
(eng,cube,x,z,yaw)=>{const top=Y.CampusWallUpgrade?.heights?.pilasterTop??2.68;addBox(eng,cube,x,.22,z,.54,.44,.58,yaw,'#969a91',10);addBox(eng,cube,x,(top-.10)/
2,z,.46,top-.10,.50,yaw,'#8b897e',21);addBox(eng,cube,x,top-.05,z,.54,.10,.58,yaw,'#b1a593',21);};function emit(engine){if(!Y.CAMPUS||!Y.Fences35)return;const cube=
G.box(),copingGeo=Y.PerimeterMasonryDetails?.coping()||cube,runs=Y.Fences35.plan(Y.CAMPUS),U=Y.CampusWallUpgrade,uh=U?.heights,uc=U?.copingHeights;const swDx=
SW_B[0]-SW_A[0],swDz=SW_B[1]-SW_A[1],swLen=Math.hypot(swDx,swDz),swYaw=Math.atan2(-swDz,swDx),swN=Math.ceil(swLen/2.4),bT=uh?.masonryBodyTop??2.44,bY=uh?.masonryBandY??
2.49,cY=uh?.masonryCapY??2.63;for(let j=0;j<swN;j++){const t=(j+.5)/swN,x=SW_A[0]+swDx*t,z=SW_A[1]+swDz*t,w=swLen/swN;addBox(engine,cube,x,.22,z,w,.44,.52,swYaw,
'#969a91',10);addBox(engine,cube,x,(.30+bT)/2,z,w,bT-.30,.40,swYaw,'#b7b7ad',24);addBox(engine,cube,x,bY,z,w,.20,.43,swYaw,'#9b9181',18);addBox(engine,cube,x,cY,
z,w,.08,.52,swYaw,'#b1a593',10);}
addCoping(engine,copingGeo,SW_A,SW_B,uc?.masonry??2.677,.535,'#908c82');const pilasters=(pts,skip)=>{let tot=0;const segs=[];for(let i=1;i<pts.length;i++){const d=
Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);segs.push({a:pts[i-1],b:pts[i],d,s0:tot,s1:tot+d});tot+=d;}if(tot<3)return;const n=Math.max(1,Math.round(
tot/7.2));for(let k=skip?1:0;k<=(skip?n-1:n);k++){const s=tot*k/n,seg=segs.find(g=>s<=g.s1+1e-6)||segs.at(-1),t=(s-seg.s0)/Math.max(1e-6,seg.d),dx=seg.b[0]-seg.a[
0],dz=seg.b[1]-seg.a[1];addPilaster(engine,cube,seg.a[0]+dx*t,seg.a[1]+dz*t,Math.atan2(-dz,dx));}};pilasters([SW_A,SW_B],true);const links=Y.Perimeter335?.planConnections?.(
Y.CAMPUS,runs)||[],masonry=runs.filter(r=>r.campus&&r.style==='masonry').concat(links.filter(l=>l.style==='masonry')),chains=[];for(const s of masonry){const cur=
chains.at(-1),last=cur?.at(-1);if(last&&Math.hypot(last[0]-s.a[0],last[1]-s.a[1])<.05)cur.push(s.c);else chains.push([s.a,s.c]);}
for(const pts of chains)pilasters(pts,false);for(const l of [...links.filter(l=>l.style==='rubble'),...(Y.Perimeter337Southwest?.plan?.(Y.CAMPUS,runs)||[])])addCoping(
engine,copingGeo,l.a,l.c,uc?.rubble??copingHeights.rubble,.565,'#a6a195');const yDx=YANYUAN_B[0]-YANYUAN_A[0],yDz=YANYUAN_B[1]-YANYUAN_A[1],yLen=Math.hypot(yDx,
yDz),yYaw=Math.atan2(-yDz,yDx),yBays=Math.ceil(yLen/2.4),ySpan=yLen/yBays,yCount=Math.ceil(ySpan/.18),metal='#4b5b51',yPT=uh?.fencePlinthTop??.42,yBR=uh?.fenceBotRail??
.48,yTR=uh?.fenceTopRail??2.41,yPoT=uh?.fencePostTop??2.50;for(let bay=0;bay<yBays;bay++){const fMid=(bay+.5)/yBays,bx=YANYUAN_A[0]+yDx*fMid,bz=YANYUAN_A[1]+yDz*
fMid;addBox(engine,cube,bx,(yPT-.16)/2,bz,ySpan,yPT+.16,U?.heights?.fencePlinthTop?.toFixed?.()?0.40:.34,yYaw,'#a8aca0',10);for(const ry of [yBR,yTR])addBox(
engine,cube,bx,ry,bz,ySpan,.065,.065,yYaw,metal,29);if(bay)addBox(engine,cube,YANYUAN_A[0]+yDx*(bay/yBays),(.16+yPoT)/2,YANYUAN_A[1]+yDz*(bay/yBays),.09,yPoT-
.16,.09,yYaw,metal,29);for(let j=1;j<yCount;j++){const f=(bay+j/yCount)/yBays;addBox(engine,cube,YANYUAN_A[0]+yDx*f,(yBR+yTR)/2,YANYUAN_A[1]+yDz*f,.035,yTR-yBR,
.035,yYaw,metal,29);}}}
Y.PerimeterPolish={copingHeights,handles,fit,emit};}})(YY);
