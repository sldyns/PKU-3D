/* M2c2 Runtime Live-East: CORE & LIVE_REF modules (TeachingHealthWalk..ShaoyuanRestaurantApproach). */
(function (Y){'use strict';const M=Y.M,G=Y.Geo,K=Y.M2c2RuntimeKit;{const roads=new Map();for(const f of Y.CAMPUS.features){const id=f.properties.pickId;if(id===
36||id===88)roads.set(id,f.geometry.coordinates.slice().sort((a,b)=>a[1]-b[1]));}
const spans=[[36,44.4,142.7],[36,149.1,365.8],[88,372.3,497.3]];const fits=[[44,5.7],[125,5.7],[150,6.1],[186,6.5],[202,7.9],[237,7.9],[247,7.6],[251,5.8],[257,
5.8],[261,7.1],[272,7.1],[276,5.75],[299,5.75],[303,6.75],[305,5.9],[313,5.9],[317,6.6],[339,6.5],[342,5.8],[345.8,5.8],[350,6.3],[366,6.2],[372,4.8],[421,4.8],
[435,5.1],[498,5.1]];const driveways=[57.8,126.3,185.1,269.3,314,428.1];const plantingEdge=[[44,1.22],[272,1.22],[276,.26],[298,.26],[302,1.22],[307,.80],[309,
.80],[313,1.22],[333,1.22],[336,.27],[345.8,.27],[351,1.22]];const width=1.56,inner=2.84;function interpolate(points,z,zi,xi){if(z<=points[0][zi])return points[
0][xi];for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i];if(z<=b[zi])return a[xi]+(b[xi]-a[xi])*(z-a[zi])/(b[zi]-a[zi]);}
return points[points.length-1][xi];}
const roadX=(id,z)=>interpolate(roads.get(id),z,1,0),centre=z=>interpolate(fits,z,0,1);const replaces=(id,ring)=>roads.has(id)&&ring[0][0]>roadX(id,ring[0][1]);
function approach(id){const z=id===88?455:323,target=z-17,p=[roadX(id,z)+centre(z),z];return {p,yaw:Math.atan2(roadX(id,target)+centre(target)-p[0],z-target),
pitch:-.11};}
const courts=[{lo:376.0,hi:409.0,far:18.6,beds:[[10.4,13.1,376.0,378.9],[8.65,11.35,387.5,390.2],[6.96,9.82,397.6,400.2],[14.6,17.7,395.8,398.6],[7.37,10.62,
406.3,409.0],[14.6,17.55,404.5,407.1]]},{lo:433.9,hi:457.1,far:19.5,beds:[[9.35,12.8,441.15,444.85]]}];const courtNear=z=>centre(z)+width/2+1.38;const courtStations=
(lo,hi)=>[...new Set([lo,hi,...roads.get(88).map(p=>p[1]),...fits.map(p=>p[0])].filter(z=>z>=lo&&z<=hi))].sort((a,b)=>a-b);const courtCuts=courts.map(({lo,hi,
far})=>{const zs=courtStations(lo,hi),cutPolygons=[];const limits=z=>[Math.fround(roadX(88,z)+courtNear(z)),Math.fround(roadX(88,z)+far)];for(let i=1;i<zs.length;
i++){const a=zs[i-1],b=zs[i],[left,right]=limits(a),[leftEnd,rightEnd]=limits(b);cutPolygons.push([[left,Math.fround(a)],[right,Math.fround(a)],[rightEnd,Math.fround(
b)],[leftEnd,Math.fround(b)]]);}
const xs=cutPolygons.flat().map(p=>p[0]);return {bounds:[Math.min(...xs),Math.fround(lo),Math.max(...xs),Math.fround(hi)],cutPolygons};});function westCourts(
paving,edges){for(const {lo,hi,far,beds}of courts){const near=courtNear,offsets=Array.from(new Set(beds.flatMap(b=>b.slice(0,2)))).sort((a,b)=>a-b);const zs=[
...new Set([...courtStations(lo,hi),...beds.flatMap(b=>b.slice(2))])].sort((a,b)=>a-b);const row=z=>{const joint=near(z)+(far-near(z))*(.245-.12)/.19;return [
near(z),...offsets.map(d=>Math.max(d,near(z))),joint,far].sort((a,b)=>a-b);};const vertex=(d,z,foot=false)=>[roadX(88,z)+d,foot?.018:Math.max(.12,.245-.19*((d-
near(z))/(far-near(z)))),z];const face=(mesh,points)=>{const uv=points.map(p=>[p[2],p[0]-roadX(88,p[2])]);for(const tri of [[0,1,2],[0,2,3]])mesh.tri(...tri.map(
i=>points[i]),tri.map(i=>uv[i]));};for(let i=1;i<zs.length;i++){const a=zs[i-1],b=zs[i],lower=row(a),upper=row(b),z=(a+b)/2;for(let j=1;j<lower.length;j++){
const l=lower[j-1],r=lower[j],L=upper[j-1],R=upper[j],d=(l+r+L+R)/4;if(Math.max(r-l,R-L)>=.001&&!beds.some(([w,e,n,s])=>w<d&&d<e&&n<z&&z<s))face(paving,[vertex(
l,a),vertex(L,b),vertex(R,b),vertex(r,a)]);}}
const skirt=(d1,z1,d2,z2)=>face(edges,[vertex(d1,z1),vertex(d2,z2),vertex(d2,z2,true),vertex(d1,z1,true)]);for(const z of [lo,hi]){const xx=row(z);for(let j=1;j<
xx.length;j++){const d=(xx[j-1]+xx[j])/2;if(xx[j]-xx[j-1]>.001&&!beds.some(([w,e,n,s])=>w<d&&d<e&&(z===n||z===s)))skirt(z===lo?xx[j-1]:xx[j],z,z===lo?xx[j]:xx[j-
1],z);}}
for(let i=1;i<zs.length;i++)skirt(far,zs[i-1],far,zs[i]);for(const [w,e,n,s]of beds){if(n>lo)skirt(e,n,w,n);if(s<hi)skirt(w,s,e,s);skirt(w,n,w,s);skirt(e,s,e,n);
}}}
function emit(engine,graph){for(const e of graph?.edges||[])if(e.healthWalk){const w=Math.min(.90,e.w);let mesh;if(e.via!=null){const points=e.points.slice(),
mapped=graph.edges[e.via],porch=Y.ScienceOneForecourt?.passage(mapped);if(porch?.jointNode===e.a)points[0]=Y.ScienceOneForecourt.joint;mesh=G.ribbon(points,w,
.32);}else {mesh=new G.Geometry();const pair=([x,z])=>[[x-w/2,.32,z],[x+w/2,.32,z]];for(let i=1;i<e.points.length;i++){const [a,b]=pair(e.points[i-1]),[c,d]=
pair(e.points[i]);mesh.quad(a,c,d,b,[0,1,0]);}}
engine.add('route-'+e.id,Y.Landscape42.warp(mesh),M.identity(),'#3a9a7d',[17,950000+e.id,0,0]);}
const finishes={paving:['#c1c1b9',55],surface:['#ae443a',11],guide:['#91938e',55],line:['#dddacf',11],asphalt:['#777c78',15],edge:['#9b9c95',21]};for(const id of roads.keys(
)){const meshes=Object.fromEntries(Object.keys(finishes).map(name=>[name,new G.Geometry()]));for(const [,north,south]of spans.filter(([owner])=>owner===id)){
const breaks=[north,south,north+1.4,south-1.4,...roads.get(id).map(p=>p[1]),...fits.map(p=>p[0]),...plantingEdge.map(p=>p[0])];for(const z of driveways)for(
const off of [-2.7,-1.3,1.3,2.7])breaks.push(z+off);const stations=Array.from(new Set(breaks.filter(z=>z>=north&&z<=south))).sort((a,b)=>a-b);const section=z=>{
const c=centre(z),l=c-width/2,r=c+width/2,clear=Math.min(z-north,south-z,...driveways.map(d=>Math.max(0,Math.abs(d-z)-1.3))),deck=.145+.10*Math.min(1,clear/1.4);
const outer=id===36?r+interpolate(plantingEdge,z,0,1):r+1.38;const offsets=id===36?[inner,l,r,outer]:[inner,l-.04,l,r,r+.04,r+.52,r+.82,outer];return offsets.map(
d=>({point:[roadX(id,z)+d,deck,z],uv:[z,d-c]}));};for(let i=1;i<stations.length;i++){const za=stations[i-1],zb=stations[i],a=section(za),b=section(zb),driveway=
id===88&&Math.abs((za+zb)/2-428.1)<1.3,flank=driveway?'asphalt':'paving';const names=id===36?['paving','surface','paving']:[flank,driveway?'line':'paving',
'surface',driveway?'line':'paving',flank,driveway?'asphalt':'guide',flank];for(let j=0;j<names.length;){let end=j+1;while(end<names.length&&names[end]===names[j])end++;
const mesh=meshes[names[j]],q=[a[j],b[j],b[end],a[end]];j=end;for(const tri of [[q[0],q[1],q[2]],[q[0],q[2],q[3]]])mesh.tri(tri[0].point,tri[1].point,tri[2].point,
tri.map(v=>v.uv));}}}
if(id===88)westCourts(meshes.paving,meshes.edge);K.addParts(engine,'site-walk-health-'+id+'-',meshes,finishes,M.identity(),id);}}
const mapLines=spans.map(([id,lo,hi])=>{const zs=Array.from(new Set([lo,hi,...roads.get(id).map(p=>p[1]),...fits.map(p=>p[0])].filter(z=>z>=lo&&z<=hi))).sort((a,
b)=>a-b);return {id,geometry:{type:'LineString',coordinates:zs.map(z=>[roadX(id,z)+centre(z),z])}};});const junctionWays=[['way/1151226558','way/1159305382'],[
'way/1159305373','way/993418137','way/993418138'],['way/970687417']],routeSource='survey/teaching-health-walk';function intersection(line,a,b){const dx=b[0]-a[0],
dz=b[1]-a[1];for(let i=1;i<line.length;i++){const p=line[i-1],q=line[i],vx=q[0]-p[0],vz=q[1]-p[1],det=dx*vz-dz*vx;if(Math.abs(det)<1e-10)continue;const x=p[0]-a[
0],z=p[1]-a[1],t=(x*vz-z*vx)/det,u=(x*dz-z*dx)/det;if(t>=0&&t<=1&&u>=0&&u<=1)return [a[0]+t*dx,a[1]+t*dz];}
return null;}
function extend(graph){if(!graph||graph.edges.some(e=>e.source===routeSource))return graph;const sections=mapLines.map(({geometry},i)=>{const line=geometry.coordinates,
joins=[];for(const source of junctionWays[i]){const crossings=[];for(const edge of graph.edges)if(edge.source===source&&edge.points.length===2){const p=
intersection(line,...edge.points);if(p)crossings.push({p,edge});}
if(crossings.length!==1)return null;joins.push(crossings[0]);}
return {line,joins};});if(sections.some(s=>!s))return graph;const nodes=graph.nodes.slice(),edges=graph.edges.slice();const newNode=p=>{const n={id:nodes.length,
p,links:[],healthWalk:true};nodes.push(n);return n;};const link=(a,b,points,arm)=>{const length=points.slice(1).reduce((m,p,k)=>m+Math.hypot(p[0]-points[k][0],p[
1]-points[k][1]),0),id=edges.length;edges.push({id,a:a.id,b:b.id,points,w:arm?Math.min(arm.w,width):width,kind:arm?.kind||'footway',name:arm?.name||'教学区健康步道',
source:routeSource,healthWalk:true,via:arm?.id??null,length});const cost=arm?length+1e-7:length;a.links.push({to:b.id,edge:id,cost});b.links.push({to:a.id,edge:
id,cost});};for(const {line,joins}of sections){let previous=newNode(line[0]);for(const {p,edge}of [...joins,{p:line.at(-1)}]){const joint=newNode(p),between=
line.filter(q=>q[1]>previous.p[1]&&q[1]<p[1]);link(previous,joint,[previous.p,...between,p]);previous=joint;if(!edge)continue;for(const id of [edge.a,edge.b]){
if(edge.source==='way/993418137'&&nodes[id].p[0]>p[0])continue;if(nodes[id]===graph.nodes[id])nodes[id]={...nodes[id],links:nodes[id].links.slice()};const start=
nodes[id].p,points=[start],porch=Y.ScienceOneForecourt?.passage(edge);if(porch?.jointNode===id){const route=edge.a===id?porch.points:porch.points.slice().reverse(
),dx=p[0]-start[0],dz=p[1]-start[1],end=dx*dx+dz*dz;for(const q of route.slice(1,-1)){const station=(q[0]-start[0])*dx+(q[1]-start[1])*dz;if(station>0&&station<
end)points.push(q);}}
link(nodes[id],joint,[...points,p],edge);}}}
return {...graph,nodes,edges};}
function arrival(id){const section=id===88?2:1,line=mapLines[section].geometry.coordinates,source=junctionWays[section].at(-1);const path=Y.CAMPUS.features.find(
f=>f.properties.id===source)?.geometry.coordinates||[];for(let i=1;i<path.length;i++){const p=intersection(line,path[i-1],path[i]);if(p)return p;}
return null;}
function oldChemistryWestEdge(geometry,line){const north=203.44,south=228.79;for(let i=1;i<line.length;i++){const p=line[i-1],q=line[i],[a,b]=p[1]<q[1]?[p,q]:[q,
p],lo=Math.max(north,a[1]),hi=Math.min(south,b[1]);if(hi<=lo)continue;const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),at=(z,offset)=>[a[0]+dx*(z-a[1])/
dz+offset*dz/length,.125,z-offset*dx/length];geometry.quad(at(lo,.09),at(hi,.09),at(hi,.21),at(lo,.21));}}
function emitKerbLines(engine,runs){for(const id of roads.keys()){const geometry=new G.Geometry();for(const [owner,line]of runs){if(owner!==id)continue;if(!replaces(
id,line)){if(id===36)oldChemistryWestEdge(geometry,line);continue;}
const pairs=line.map(([x,z],i)=>{const a=line[Math.max(0,i-1)],b=line[Math.min(line.length-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)||1,nx=-Math.abs(
dz)/len,nz=dx*Math.sign(dz)/len,at=d=>[x+d*nx,.125,z+d*nz];return [at(.30),at(.18)];});for(let i=1;i<pairs.length;i++){const a=pairs[i-1],b=pairs[i];if(a[0][2]<
b[0][2])geometry.quad(a[0],b[0],b[1],a[1]);else geometry.quad(a[1],b[1],b[0],a[0]);}}
if(geometry.v.length)engine.add('site-verge-teaching-kerb-line-'+id,geometry,M.identity(),'#d6a13e',[11,id,0,0]);}}
Y.TeachingHealthWalk={emit,extend,approach,replaces,spans,mapLines,arrival,courtCuts,emitKerbLines};}
{const west=[413.704,441.354],east=[459.060,439.300],width=Math.hypot(east[0]-west[0],east[1]-west[1]);const ux=(east[0]-west[0])/width,uz=(east[1]-west[1])/
width,toe=[(west[0]+east[0])/2,(west[1]+east[1])/2],angle=Math.atan2(-uz,ux);const base=-.28,rise=.16,tread=.4,mid=1.35,top=40*rise,depth=40*tread+mid,door=
26.35;const prefix='v30-qiu36-',clipped='v30-clipped-40-qiu-#beb9ad|10|0',shared=new Set(['v30-box','v30-cyl8_1','v30-plane']);const point=(across,along)=>[toe[
0]+ux*across-uz*along,toe[1]+uz*across+ux*along];function landingOn(points){if(points.length!==2)return null;const station=p=>-(p[0]-toe[0])*uz+(p[1]-toe[1])*ux,
[a,b]=points.map(station),stop=door-1.35;if(Math.min(a,b)>=stop||Math.max(a,b)<=door)return null;const f=(stop-a)/(b-a);return {from:a<b?0:1,p:points[0].map((v,
i)=>v+f*(points[1][i]-v))};}
const frame=(across,along,y,w,h,d)=>{const [x,z]=point(across,along);return M.transform([x,y,z],[w,h,d],angle);};const approach=(aspect=1.5)=>{const p=point(0,
aspect<1?-12:-8),aim=point(0,door);return {p,q:aim,yaw:Math.atan2(aim[0]-p[0],p[1]-aim[1]),pitch:aspect<1?.175:.20};};const handles=key=>key.startsWith(prefix)||
key===clipped||shared.has(key);function sharedPart(key,row,i){if(row[i+21]!==40)return null;if(key==='v30-plane'&&row[i+20]===8)return 'face';const tier=row[i+
23];if(key==='v30-cyl8_1'&&Math.abs(tier-1.2)<.00001)return 'face';if((key==='v30-box'||key==='v30-cyl8_1')&&tier===1)return 'rail';return null;}
const oldToe=[430.55869,469.30011],oldFace=[431.11862,481.26999],oldX=.9989083,oldZ=-.0467147;function alignment(face){const src=face?oldFace:oldToe,dest=face?
point(0,door):toe,lateral=width/47.43367,forward=face?1:.4/.2649718;const tr=(x,z)=>{const a=(x*oldX+z*oldZ)*lateral,b=(-x*oldZ+z*oldX)*forward;return [a*ux-b*
uz,a*uz+b*ux];};const ex=tr(1,0),ez=tr(0,1),p=tr(...src);return new Float32Array([ex[0],0,ex[1],0,0,1,0,0,ez[0],0,ez[1],0,dest[0]-p[0],base,dest[1]-p[1],1]);}
const railMatrix=alignment(false),faceMatrix=alignment(true),canopyWidth=46*16/24,canopyScale=canopyWidth/(width*61/60);function fitCanopy(key,rows,i,matrix){if(
key===prefix+'canopy-glass'||key===prefix+'canopy-crossbar'){matrix[0]*=canopyScale;matrix[2]*=canopyScale;}else if(key===prefix+'canopy-rib'||(key===
'v30-cyl8_1'&&rows[i+20]===37&&sharedPart(key,rows,i)==='face')){const shift=((matrix[12]-toe[0])*ux+(matrix[14]-toe[1])*uz)*(canopyScale-1);matrix[12]+=ux*
shift;matrix[14]+=uz*shift;}}
const entryFrame=(across,offset,y,w,h,d)=>frame(across,door+offset,base+y,w,h,d),stepCentre=n=>(n-.5)*tread+(n>20?mid:0);function lowerFlight(){const box=G.box(
).v,g=new G.Geometry();for(let n=1;n<=9;n++){const h=n*rise;for(let i=0;i<box.length;i+=8)g.v.push(box[i]*width,(box[i+1]+.5)*h,stepCentre(n)+box[i+2]*(tread+
.02),...box.slice(i+3,i+8));}
return g;}
function fit(key,source,geometry,prior){if(!handles(key))return null;const rows=prior?.data||source,facade=Y.QiuNorthFacade,omit=[];let data,mesh=facade?.louverGeometry(
key)||geometry;if(key===prefix+'canopy-rib'&&facade)mesh=facade.girder();for(let i=0;i<rows.length;i+=28){if(rows[i+21]!==40)continue;const part=shared.has(key)?
sharedPart(key,rows,i):'face';if(!part)continue;if(!data)data=new Float32Array(rows);let matrix;if(key===clipped){mesh=lowerFlight();matrix=frame(0,0,base,1,1,1);
}else if(key===prefix+'front-stair'){const n=Math.round(rows[i+5]/rise),h=n*rise;matrix=frame(0,stepCentre(n),base+h/2,width,h,tread+.02);}else if(key===prefix+
'mid-landing')matrix=frame(0,20*tread+mid/2,base+top/4,width,top/2,mid+.015);else if(key===prefix+'top-landing'){const back=door+.24;matrix=frame(0,(back+depth)/
2,base+top/2,width,top,back-depth+.02);}else {matrix=M.multiply(part==='rail'?railMatrix:faceMatrix,rows.subarray(i,i+16));if(part==='face'){fitCanopy(key,rows,
i,matrix);const across=(matrix[12]-toe[0])*ux+(matrix[14]-toe[1])*uz;if(facade&&!facade.fitEntrance(key,data,i,matrix,across,entryFrame))omit.push(i/28);}}
data.set(matrix,i);}
if(!data)return prior||null;const spatial=prior?.spatial?new Float32Array(prior.spatial):Y.Visibility.prepare(data,mesh);if(prior?.spatial)for(let i=0;i<data.length;
i+=28)if(data[i+21]===40&&sharedPart(key,data,i))spatial.set(Y.Visibility.prepare(data.subarray(i,i+28),mesh),i/28*5);return omit.length?{geometry:mesh,...K.filterRows(
data,spatial,omit)}:{geometry:mesh,data,count:data.length/28,spatial};}
function collisionPart(key,rows,i){if(rows[i+21]!==40)return null;if(key===clipped||key===prefix+'front-stair'||key===prefix+'mid-landing'||key===prefix+
'top-landing')return 'stair';if(key===prefix+'entry-glazing'||key===prefix+'entry-surround'||key==='qiu-north-return'||sharedPart(key,rows,i)==='rail')return 'wall';
return null;}
function emit(engine){const colours=['#a5988e','#ada298','#b8aea4','#b1a298','#beb4a8'],groups=colours.map(()=>new G.Geometry()),joint=.013,random=K.lcg(40);for(
let n=1;n<=40;n++){const y=n*rise,z=stepCentre(n)-(tread+.02)/2,profile=[[y-rise+.007,z-.008],[y-.042,z-.008],[y-.031,z-.026],[y,z]];let start=-width/2,first=
true;while(start<width/2-.01){const block=first?.55+random()*.84:1.04+random()*.76;let end=Math.min(width/2,start+block);if(width/2-end<.35)end=width/2;const left=
start+joint/2,right=end-joint/2,g=groups[Math.floor(random()*groups.length)];for(let i=1;i<profile.length;i++){const [bottom,front]=profile[i-1],[upper,back]=
profile[i];g.quad([left,bottom,front],[left,upper,back],[right,upper,back],[right,bottom,front]);}
start=end;first=false;}}
const m=frame(0,0,base,1,1,1);for(let i=0;i<groups.length;i++)engine.add('qiu-north-granite-front-'+i,groups[i],m,colours[i],[10,40,0,.1]);const cube=G.box(),
add=(key,u,s,y,w,h,d,c,mat)=>engine.add(key,cube,frame(u,s,base+y,w,h,d),c,[mat,40,0,.8]),back=43,front=door+.80;add('qiu-north-return',0,(front+back)/2,9.65,49,
19.30,back-front,'#b9bfbb',24);Y.QiuNorthFacade.upperGlass(add,door);Y.QiuNorthFacade.lowerGlass(add,door);}
Y.QiuNorthSteps={approach,point,landingOn,handles,fit,emit,collisionPart,westFrame:()=>frame(-width/2,0,base,1,1,1)};}
{const owner=846,footWest=[413.704,441.354],footEast=[459.060,439.300],width=Math.hypot(footEast[0]-footWest[0],footEast[1]-footWest[1]);const ux=(footEast[0]-
footWest[0])/width,uz=(footEast[1]-footWest[1])/width;const world=(u,v)=>[footWest[0]+u*ux-v*uz,footWest[1]+u*uz+v*ux];const local=([x,z])=>[(x-footWest[0])*ux+
(z-footWest[1])*uz,(z-footWest[1])*ux-(x-footWest[0])*uz];const rows=[[-77,18.3,43.6],[-72,17.0,44.0],[-66,14.8,44.6],[-57,14.7,44.6],[-48,14.9,44.6],[-45,15.4,
44.6],[-44,19.8,44.6],[-28,20.0,44.8],[-26,20.2,44.8],[-17,20.1,45.1],[-13,19.0,45.2],[-10,16.2,45.6],[-8.2,11.7,46.0],[-7.7,6.5,46.8],[-7.6,-19.1,47.0],[-3,-
19.1,48.3],[0,-19.0,49.1]];const cutPolygons=[],surfaces=[];const section=(v0,v1,left0,right0,left1,right1)=>{cutPolygons.push([[left0,v0],[right0,v0],[right1,
v1],[left1,v1]].map(p=>world(...p)));surfaces.push({v0,v1,left0,left1,right0,right1});};for(let i=1;i<rows.length;i++){const [a,l,r]=rows[i-1],[b,m,n]=rows[i];
section(a,b,l,r,m,n);}
const westStart=cutPolygons.length;section(0,3.3,-19.0,-11.75,-19.0,-12.2);section(3.3,10.0,-19.0,-12.2,-19.0,-13.6);section(10.0,12.3,-19.0,-13.6,-19.0,-12.0);
const westApron=cutPolygons.slice(westStart);section(0,7.6,width,49.1,width,50.2);section(7.6,16.0,width,50.2,width,50.6);const street=Y.CAMPUS.features.find(f=>
f.properties.pickId===37),rim=street.geometry.coordinates.map((p,i,line)=>{const a=line[Math.max(i-1,0)],b=line[Math.min(i+1,line.length-1)],dx=b[0]-a[0],dz=b[1]-
a[1],s=street.properties.width/(2*Math.hypot(dx,dz));return local([p[0]-dz*s,p[1]+dx*s]);});const [vEnd,lEnd,rEnd]=rows[0],lStart=17.9,rStart=43.4,threshold=[];
for(let i=1;i<rim.length;i++){const [a,b]=rim[i-1],[c,d]=rim[i],l=Math.max(lStart,a),r=Math.min(rStart,c);if(r<=l)continue;const onStreet=u=>[u,b+(d-b)*(u-a)/(c-
a)],onApron=u=>[lEnd+(rEnd-lEnd)*(u-lStart)/(rStart-lStart),vEnd],chart=[onStreet(l),onStreet(r),onApron(r),onApron(l)];threshold.push(chart);cutPolygons.push(
chart.map(p=>world(...p)));}
const corners=cutPolygons.flat(),bounds=[Math.min(...corners.map(p=>p[0])),Math.min(...corners.map(p=>p[1])),Math.max(...corners.map(p=>p[0])),Math.max(...
corners.map(p=>p[1]))];const inlays=[],band=(l,r,a,b)=>{if(b>-77&&a<-.8)inlays.push([l,r,Math.max(a,-77),Math.min(b,-.8)]);};for(const [l,r]of [[20.45,21.0],[
26.7,27.13],[32.28,32.56],[33.04,33.32],[38.12,38.52],[43.25,43.8]])band(l,r,-77,-.8);for(let v=-70.8;v<0;v+=13.47)for(const [l,r,a,b]of [[30.10,37.54,0,.40],[
37.04,37.54,0,8.5],[30.2,34.92,2.1,2.53],[30.2,30.66,2.1,3.95],[30.2,34.92,5.45,5.91],[34.45,34.92,4.20,5.91],[27.15,27.63,3.30,8.48],[27.15,34.95,8.03,8.48]])band(
l,r,v+a,v+b);const drift=v=>-.012*v,canopyPrefix='qiu-visitor-canopy-',canopyWall=key=>key===canopyPrefix+'sheets'||key===canopyPrefix+'plinths';function emitWestForecourt(
engine){const relief=new G.Geometry(),kerb=new G.Geometry(),leaves=new G.Geometry(),point=(u,v,h)=>{const [x,z]=world(u,v);return [x,Y.Landscape42.elevation(x,z)+
h,z];};const T=(along,across,h)=>point(-18.3+along-.075*across,-2.22+.075*along+across,h);function bar(a,b,offset,branch){const p=(s,t,h)=>branch?T(t,s,h):T(s,t,
h),low=.1205,high=.126,quad=(...v)=>{if(branch)v.reverse();relief.quad(...v);};quad(p(a,offset-.012,high),p(a,offset+.012,high),p(b,offset+.012,high),p(b,offset-
.012,high));for(const side of [-1,1]){const v=[p(a,offset+side*.012,high),p(a,offset+side*.019,low),p(b,offset+side*.019,low),p(b,offset+side*.012,high)];if(
side<0)v.reverse();quad(...v);}}
for(const offset of [-.15,-.075,0,.075,.15]){for(let a=.375;a<4.3;a+=.3)bar(a,Math.min(a+.282,4.3),offset,false);bar(-.70,-.375,offset,false);for(let a=.375;a<
1.94;a+=.3)bar(a,Math.min(a+.282,1.94),offset,true);}
for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){const u=i*.078,v=j*.078,ring=(k,r,h)=>T(u+r*Math.cos(k*Math.PI/3),v+r*Math.sin(k*Math.PI/3),h);for(let k=0;k<6;k++){
const a=ring(k,.016,.126),b=ring(k+1,.016,.126);relief.tri(T(u,v,.126),b,a);relief.quad(a,b,ring(k+1,.022,.1205),ring(k,.022,.1205));}}
const west=-11.68,east=-1.70,front=.035,back=1.42;const edge=(u0,u1,v0,v1)=>{const top=[[u0,v0],[u0,v1],[u1,v1],[u1,v0]];kerb.quad(...top.map(p=>point(...p,.14)));
for(let i=0;i<4;i++){const a=top[i],b=top[(i+1)%4];kerb.quad(point(...b,.14),point(...a,.14),point(...a,.016),point(...b,.016));}};edge(west,east,front,front+
.075);edge(west,west+.075,front+.075,back);const random=K.lcg(13413);for(let i=0;i<128;i++){const u=west+.23+random()*(east-west-.46),v=front+.20+random()*(back-
front-.40);for(let j=0;j<5;j++){const angle=random()*Math.PI*2,dx=Math.cos(angle),dz=Math.sin(angle),w=.013+.012*random(),spread=.03+.095*random(),high=.075+.11*
random(),a=point(u-dz*w,v+dx*w,.019),b=point(u+dz*w,v-dx*w,.019),c=point(u+dx*spread,v+dz*spread,high);leaves.tri(a,b,c);leaves.tri(c,b,a);}}
for(const [name,mesh,color,mat]of [['tactile',relief,'#93948f',24],['kerb',kerb,'#9f9e91',24],['grass',leaves,'#69794c',0]])engine.add(
'site-verge-qiu-forecourt-'+name,mesh,M.identity(),color,[mat,owner,0,0]);}
function emitCanopy(engine){const origin=[429.6,404.5],mouth=[429.8,395.65],angle=.035,run=12.45,radius=3.55,total=run+radius*Math.PI/2,half=3.28,rise=2.69,sill=
.66,charts=20;const sheets=new G.Geometry(),frames=new G.Geometry(),bases=new G.Geometry();const axes=s=>{const turn=Math.max(0,s-run)/radius,theta=angle-turn,
dx=Math.sin(angle)*Math.min(run,s)+radius*(Math.cos(theta)-Math.cos(angle)),dz=Math.cos(angle)*Math.min(run,s)+radius*(Math.sin(angle)-Math.sin(theta));return [
mouth[0]+dx-origin[0],mouth[1]+dz-origin[1],Math.cos(theta),-Math.sin(theta)];};const at=(row,u,y)=>[row[0]+row[2]*u,y,row[1]+row[3]*u],arc=(row,a,offset)=>at(
row,(half+offset)*Math.sin(a),sill+(rise+offset)*Math.cos(a)),normal=(row,a,sign)=>M.norm([sign*row[2]*Math.sin(a)/half,sign*Math.cos(a)/rise,sign*row[3]*Math.sin(
a)/half]);function skin(g,start,end,offset,sign){const a=axes(start),b=axes(end);for(let i=0;i<charts;i++){const lo=Math.PI*(i/charts-.5),hi=Math.PI*((i+1)/
charts-.5),points=[arc(a,lo,offset),arc(b,lo,offset),arc(b,hi,offset),arc(a,hi,offset)],normals=[normal(a,lo,sign),normal(b,lo,sign),normal(b,hi,sign),normal(a,
hi,sign)];for(const t of (sign>0?[[0,1,2],[0,2,3]]:[[0,2,1],[0,3,2]]))g.tri(...t.map(k=>points[k]),[[0,0],[1,0],[1,1]],t.map(k=>normals[k]));}}
const rim=(s,front,outer,inner)=>{const row=axes(s);for(let i=0;i<charts;i++){const a=Math.PI*(i/charts-.5),b=Math.PI*((i+1)/charts-.5),q=[arc(row,a,outer),arc(
row,b,outer),arc(row,b,inner),arc(row,a,inner)];frames.quad(...(front?q:q.reverse()));}};const lengths=new Set([0,run,total]),ribs=[];for(let i=0;i<=10;i++){
const s=i*total/10,w=(i===0||i===10)?.10:.068,a=Math.max(0,s-w/2),b=Math.min(total,s+w/2);ribs.push([a,b]);lengths.add(a);lengths.add(b);}
for(let i=1;i<12;i++)lengths.add(run+(total-run)*i/12);const stations=[...lengths].sort((a,b)=>a-b);for(let i=1;i<stations.length;i++){const a=stations[i-1],b=
stations[i],rib=ribs.some(([l,r])=>(a+b)/2>=l&&(a+b)/2<=r),g=rib?frames:sheets;skin(g,a,b,rib?.045:0,1);skin(g,a,b,rib?-.10:-.045,-1);}
for(const [a,b]of ribs)for(const [s,front]of [[a,true],[b,false]]){if(s===0||s===total)rim(s,front,.045,-.10);else {rim(s,front,.045,0);rim(s,front,-.045,-.10);
}}
const plinthLevels=[0,run,...Array.from({length:12},(_,i)=>run+(total-run)*(i+1)/12)];for(const side of [-1,1]){const edge=s=>{const row=axes(s),outer=side*(
half+.13),inner=side*(half-.10);return [at(row,outer,-.15),at(row,outer,sill),at(row,inner,sill),at(row,inner,-.15)];};for(let i=1;i<plinthLevels.length;i++){
const a=edge(plinthLevels[i-1]),b=edge(plinthLevels[i]);for(let j=0;j<3;j++){const q=[a[j],a[j+1],b[j+1],b[j]];bases.quad(...(side>0?q:q.reverse()));}}
const first=edge(0),last=edge(total);bases.quad(...(side>0?first.reverse():first));bases.quad(...(side<0?last.reverse():last));}
const transform=M.transform([origin[0],0,origin[1]],[1,1,1],0);for(const [key,mesh,col,mat]of [['sheets',sheets,'#abbbc0',28],['frames',frames,'#788483',29],[
'plinths',bases,'#969e9b',24]])engine.add(canopyPrefix+key,mesh,transform,col,[mat,owner,0,0]);}
function emit(engine){const meshes=[new G.Geometry(),new G.Geometry()],panels=[[],[]],ends=new Map();const seam=(m,a,b)=>[m,a[0].toFixed(7),b[0].toFixed(7),a[1].toFixed(
7)].join(','),aligned=(a,b,c)=>Math.abs((b[0]-a[0])*(c[1]-b[1])-(c[0]-b[0])*(b[1]-a[1]))<1e-8;const panel=(m,a,b,c,d)=>{const at=seam(m,a,b),old=ends.get(at);if(
old&&aligned(old[0],old[3],d)&&aligned(old[1],old[2],c)){ends.delete (at);old[2]=c;old[3]=d;ends.set(seam(m,d,c),old);}else {const next=[a,b,c,d];panels[m].push(
next);ends.set(seam(m,d,c),next);}};const quad=(material,chart)=>{const points=chart.map(([u,v])=>{const [x,z]=world(u,v);return [x,Y.Landscape42.elevation(x,z)+
.12,z];}),uv=chart.map(([u,v])=>[(u-drift(v))*.80,v*.60]);for(const ids of [[0,2,1],[0,3,2]]){const [a,b,c]=ids.map(i=>points[i]);if(Math.abs((b[0]-a[0])*(c[2]-
a[2])-(c[0]-a[0])*(b[2]-a[2]))>1e-7)meshes[material].tri(a,b,c,ids.map(i=>uv[i]));}};for(const chart of threshold)quad(0,chart);for(const {v0,v1,left0,left1,
right0,right1}of surfaces){const left=v=>left0+(left1-left0)*(v-v0)/(v1-v0),right=v=>right0+(right1-right0)*(v-v0)/(v1-v0),levels=new Set([v0,v1]),active=inlays.filter(
([,,a,b])=>a<v1&&b>v0);for(const [l,r,a,b]of active){if(a>v0)levels.add(a);if(b<v1)levels.add(b);for(const edge of [left,right])for(const u of [l,r]){const d0=
edge(v0)-drift(v0)-u,d1=edge(v1)-drift(v1)-u;if(d0*d1<0)levels.add(v0+(v1-v0)*d0/(d0-d1));}}
const slices=[...levels].sort((a,b)=>a-b);for(let i=1;i<slices.length;i++){const a=slices[i-1],b=slices[i],mid=(a+b)/2,bands=active.filter(([,,lo,hi])=>mid>=lo&&
mid<hi).sort((p,q)=>p[0]-q[0]),union=[];for(const [l,r]of bands){const prev=union[union.length-1];if(prev&&prev[1]>=l)prev[1]=Math.max(prev[1],r);else union.push(
[l,r]);}
const clip=(u,v)=>Math.max(left(v),Math.min(right(v),u+drift(v))),slab=(m,l,r)=>{if(clip(r,mid)>clip(l,mid))panel(m,[clip(l,a),a],[clip(r,a),a],[clip(r,b),b],[
clip(l,b),b]);};let from=-Infinity;for(const [l,r]of union){slab(0,from,l);slab(1,l,r);from=r;}slab(0,from,Infinity);}}
for(const [i,list]of panels.entries())for(const chart of list)quad(i,chart);emitCanopy(engine);emitWestForecourt(engine);for(const [i,key,colour]of [[0,'field',
'#bcbdb9'],[1,'inlay','#999c9a']])engine.add('site-walk-qiu-plaza-'+key,meshes[i],M.identity(),colour,[55,owner,0,0]);}
function approach(){const p=[440,365],q=world(width/2,0);return {p,q,yaw:Math.atan2(q[0]-p[0],p[1]-q[1]),pitch:.075};}
const wheelKey='perimeter337-qiu-wheels',wheelProfile=[[-1,.206],[-.923,.286],[-.962,.297],[-.962,.979],[-.892,1],[.892,1],[.962,.979],[.962,.297],[.923,.286],[
1,.206]];function separateWheels(points,axis,gap){const groups=[];points.sort((a,b)=>a[axis]-b[axis]);for(let i=0;i<points.length;i++){if(i===0||points[i][axis]-
points[i-1][axis]>gap)groups.push([]);groups[groups.length-1].push(points[i]);}return groups;}
function fitWheels(rows,geometry){if(rows.length!==28||rows[21]!==761)return null;const points=[];for(let i=0;i<geometry.v.length;i+=8)points.push([geometry.v[i],
geometry.v[i+1],geometry.v[i+2]]);const pairs=separateWheels(points,0,.3).map(column=>separateWheels(column,2,.2));if(pairs.length!==17||pairs.some(pair=>pair.length!==
2))return null;const mesh=new G.Geometry(),sides=12,radius=.095,half=.035;const rings=wheelProfile.map(([depth,r])=>Array.from({length:sides},(_,i)=>{const a=2*
Math.PI*i/sides;return [radius*r*Math.cos(a),radius*r*Math.sin(a),half*depth];}));for(let j=0;j<sides;j++){const k=(j+1)%sides,last=rings.length-1;mesh.tri([0,0,
-half],rings[0][k],rings[0][j]);mesh.tri([0,0,half],rings[last][j],rings[last][k]);for(let i=1;i<rings.length;i++)mesh.quad(rings[i-1][j],rings[i-1][k],rings[i][
k],rings[i][j]);}
const wheels=pairs.flat(),data=new Float32Array(wheels.length*28);wheels.forEach((part,index)=>{const lo=part[0].slice(),hi=lo.slice();for(const p of part)for(
let ax=0;ax<3;ax++){lo[ax]=Math.min(lo[ax],p[ax]);hi[ax]=Math.max(hi[ax],p[ax]);}
const c=lo.map((v,i)=>(v+hi[i])*.5),s=lo.map((v,i)=>(hi[i]-v)*.5/(i===2?half:radius));data.set(rows,index*28);data.set(M.multiply(rows.subarray(0,16),M.transform(
c,s,0)),index*28);});return {geometry:mesh,data,count:wheels.length,spatial:Y.Visibility.prepare(data,mesh)};}
const servicePath='way/1149802303',gardenPath='way/1159153754',westWays=Y.CAMPUS.features.filter(f=>f.properties.id===servicePath||f.properties.id===gardenPath);
const north=[394.215,437.82],fork=[396.966,513.09],turn=[397.256,521.151],aisle=[[399.3,442.8],[399.0,448.2],[393.8,469.0]],same=(a,b)=>Math.abs(a[0]-b[0])<.001&&
Math.abs(a[1]-b[1])<.001;function westPassage(id,a,b){if(id!==servicePath&&id!==gardenPath)return null;const fit=p=>same(p,fork)?[395.95,513.09]:same(p,turn)?[
396.65,521.151]:p,start=fit(a),end=fit(b);if(same(a,north)&&same(b,fork))return [a,...aisle,end];if(same(a,fork)&&same(b,north))return [start,...aisle.slice().reverse(
),b];return start!==a||end!==b?[start,end]:null;}
for(const f of westWays){const src=f.geometry.coordinates,line=[src[0]];for(let i=1;i<src.length;i++){const seg=westPassage(f.properties.id,src[i-1],src[i]);
line.push(...(seg?seg.slice(1):[src[i]]));}
f.properties.modelPlan={type:'LineString',coordinates:line};const xs=line.map(p=>p[0]),zs=line.map(p=>p[1]);f.properties.modelPlanBounds=[Math.min(...xs),Math.min(
...zs),Math.max(...xs),Math.max(...zs)];}
Y.QiuNorthPlaza={emit,approach,bounds,cutPolygons,canopyWall,wheelKey,fitWheels,westWays,westPassage,westApron};}
{const x0=39.2,z0=322.3315,rotation=Math.atan2(4.275,81.296),{world,local,mat}=K.yawFrame([x0,z0],rotation);const half=1.95,front=-6.30,steps=10,going=.395,rise=
.162,top=.16,landing=top-steps*rise;const rectangle=(l,s,r,e)=>[[l,s],[r,s],[r,e],[l,e],[l,s]].map(p=>world(...p));const ring=rectangle(-half,front,half,0),bLoX=
Math.min(...ring.map(p=>p[0])),bHiX=Math.max(...ring.map(p=>p[0])),bLoZ=Math.min(...ring.map(p=>p[1])),bHiZ=Math.max(...ring.map(p=>p[1]));const transform=mat(),
treadEdges=Array.from({length:steps},(_,i)=>{const z=Math.fround(front+i*going);return [-half,half].map(u=>{const p=M.apply(transform,[Math.fround(u),0,z,1]);
return [Math.fround(p[0]),Math.fround(p[2])];});});const wallRings=[rectangle(-half-.12,front,-half+.09,0),rectangle(half-.09,front,half+.12,0),rectangle(-half,
-.14,half,.04)];const keys=new Set(['ground-plate-0-top-pond-ground-cut-0','geographic-basemap-pond-ground-cut-1','campus-land-pond-ground-cut-2']);const insideBounds=
(x,z)=>x>bLoX-.12&&x<bHiX+.12&&z>bLoZ-.12&&z<bHiZ+.12;function heightAt(x,z){if(!insideBounds(x,z))return null;const [u,v]=local(x,z);if(Math.abs(u)>half||v<
front||v>0)return null;let i=steps;while(i>0){const [a,b]=treadEdges[i-1];if((b[0]-a[0])*(z-a[1])>=(b[1]-a[1])*(x-a[0]))break;i--;}
return (Y.CampusTerrain?.objectHeight(196,x0,z0)||0)+top-i*rise;}
const approach=(portrait=false)=>{const p=portrait?[40,309]:[42,307],q=portrait?[25.5,324]:[24.5,323.6];return {p,yaw:Math.atan2(q[0]-p[0],p[1]-q[1]),pitch:.045};
};const planes=[[8,-half,1],[8,half,-1],[9,front,1],[9,0,-1]];function split(poly,axis,edge,sign){const keep=[],outside=[];let a=poly.at(-1),da=(a[axis]-edge)*
sign;for(const b of poly){const db=(b[axis]-edge)*sign;if(da*db<0){const k=da/(da-db),cut=a.map((v,i)=>v+(b[i]-v)*k);keep.push(cut);outside.push(cut);}if(db>=0)keep.push(
b);if(db<=0)outside.push(b);a=b;da=db;}
return [keep,outside];}
function area(poly){if(poly.length<3)return 0;let sum=0;const o=poly[0];for(let i=1;i+1<poly.length;i++){const a=poly[i],b=poly[i+1];sum+=(a[8]-o[8])*(b[9]-o[9])-
(a[9]-o[9])*(b[8]-o[8]);}return Math.abs(sum)*.5;}
function cutGround(key,geometry){if(!keys.has(key))return null;const v=geometry.v,out=[],loX=bLoX-.02,hiX=bHiX+.02,loZ=bLoZ-.02,hiZ=bHiZ+.02;let last=0;const append=
(a,b)=>{for(let i=a;i<b;i++)out.push(v[i]);};for(let i=0;i<v.length;i+=24){if(Math.min(v[i],v[i+8],v[i+16])>=hiX||Math.max(v[i],v[i+8],v[i+16])<=loX||Math.min(v[
i+2],v[i+10],v[i+18])>=hiZ||Math.max(v[i+2],v[i+10],v[i+18])<=loZ)continue;const tri=[0,8,16].map(j=>{const p=Array.from(v.slice(i+j,i+j+8));return [...p,...
local(p[0],p[2])];});if(planes.some(([axis,edge,sgn])=>tri.every(p=>(p[axis]-edge)*sgn<=.000025)))continue;let kept=tri;const pieces=[];for(const plane of planes){
if(!kept.length)break;const [next,outer]=split(kept,...plane);if(outer.length>=3)pieces.push(outer);kept=next;}
if(area(kept)<1e-8)continue;append(last,i);last=i+24;for(const poly of pieces)for(let j=1;j+1<poly.length;j++){const tr=[poly[0],poly[j],poly[j+1]];if(area(tr)>=
1e-9)for(const p of tr)for(let k=0;k<8;k++)out.push(p[k]);}}
if(!last)return null;append(last,v.length);return {...geometry,v:Float32Array.from(out)};}
const diningWallZ=x=>320.301+(x+4.356)*(319.624-320.301)/(26.347+4.356),hallWallZ=x=>324.443+(x-.461)*(320.168-324.443)/(81.757-.461);const contactRing=[[.40,
diningWallZ(.40)-.15],[26.07,diningWallZ(26.07)-.15],[26.28,hallWallZ(26.28)+.045],[.63,hallWallZ(.63)+.045]];contactRing.push(contactRing[0]);const capKey=
'062-face-south-box',railKey='062-face-south-cyl8_1',handles=key=>key===capKey||key===railKey;function fit(key,source,spatial,geometry){if(!handles(key))return null;
const out=[],start=contactRing[0][0],end=contactRing[1][0];let changed=false;for(let i=0;i<source.length;i+=28){const row=source.subarray(i,i+28);if(row[21]!==
196){out.push(...row);continue;}
const cap=key===capKey&&(row[20]===24||row[20]===25)&&row[0]>30&&row[5]<=.31,wire=key===railKey&&row[4]>30&&Math.abs(row[5])<.001;if(cap||wire){const axis=cap?0:
4,offset=cap?.5:0,span=row[axis],x=row[12]-offset*span;for(const [l,r]of [[x,start],[end,x+span]]){if(r<=l)continue;const fr=new Float32Array(row),sc=(r-l)/span,
sh=(l+(r-l)*offset-row[12])/span;for(let j=0;j<3;j++){fr[axis+j]=row[axis+j]*sc;fr[12+j]=row[12+j]+row[axis+j]*sh;}out.push(...fr);}
changed=true;continue;}
if(key===railKey&&row[20]===9&&row[5]>.25&&row[5]<.31&&row[12]>start&&row[12]<end){changed=true;continue;}
out.push(...row);}
if(!changed)return null;const data=Float32Array.from(out);return {data,spatial:Y.Visibility.prepare(data,geometry),geometry,count:data.length/28};}
function emitContact(engine){const brick=new G.Geometry(),roof=new G.Geometry(),stone=new G.Geometry(),matrix=M.transform([13.4,0,322]),point=(p,y)=>[p[0]-13.4,
y,p[1]-322],deck=p=>7.386-.066*(p[1]-diningWallZ(p[0])),face=(g,a,b,la,lb,ha,hb)=>g.quad(point(a,la),point(a,ha),point(b,hb),point(b,lb)),corners=contactRing.slice(
0,4),underside=-.75,base=.42;for(let i=0;i<4;i++){const a=corners[i],b=corners[(i+1)%4];face(stone,a,b,underside,underside,base,base);face(brick,a,b,base,base,
deck(a)-.14,deck(b)-.14);face(stone,a,b,deck(a)-.14,deck(b)-.14,deck(a),deck(b));}
const [nw,ne,se,sw]=corners;roof.quad(...[nw,sw,se,ne].map(p=>point(p,deck(p))));brick.quad(...corners.map(p=>point(p,underside)));const toward=(a,b,d)=>{const k=
d/Math.hypot(b[0]-a[0],b[1]-a[1]);return [a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k];},east=toward(se,ne,.20),west=toward(sw,nw,.20);roof.quad(point(se,deck(se)+
.035),point(east,deck(east)),point(west,deck(west)),point(sw,deck(sw)+.035));K.addParts(engine,'yannan196-hall-contact-',{masonry:brick,roof,stone},{masonry:[
'#a8aea7',30],roof:['#929b91',25],stone:['#bdbfb3',24]},matrix,196);}
function emit(engine){emitContact(engine);const stone=new G.Geometry(),treads=new G.Geometry(),edge=new G.Geometry(),steel=new G.Geometry(),frame=new G.Geometry(
),glass=new G.Geometry();const box=(g,x,y,z,w,h,d)=>K.centerBox(g,x,y,z,w,h,d),tube=(g,a,b,r)=>K.tube(g,a,b,r,10,[1,0,0],true);for(let i=0;i<steps;i++){const v=
front+i*going,y=top-(i+1)*rise;treads.quad([-half,y,v],[-half,y,v+going],[half,y,v+going],[half,y,v]);stone.quad([-half,y,v],[half,y,v],[half,y+rise,v],[-half,y+
rise,v]);box(edge,0,y+.002,v+.046,half*2-.12,.004,.040);}
treads.quad([-half,landing,front+steps*going],[-half,landing,0],[half,landing,0],[half,landing,front+steps*going]);for(const sign of [-1,1]){const u=sign*half,
rim=v=>top+.10+.26*(v-front)/(-front);for(const [start,end]of [[front,front+steps*going],[front+steps*going,0]]){const y0=rim(start),y1=rim(end),out=u+sign*.12;
const wall=[[u,landing-.07,start],[u,landing-.07,end],[u,y1,end],[u,y0,start]],cap=[[u,y0,start],[u,y1,end],[out,y1,end],[out,y0,start]],back=[[out,landing-.07,
start],[out,y0,start],[out,y1,end],[out,landing-.07,end]];stone.quad(...(sign>0?wall:wall.reverse()));edge.quad(...(sign>0?cap:cap.reverse()));stone.quad(...(
sign>0?back:back.reverse()));}
const x=u+sign*.045;for(const v of [front+.12,front+2.17,front+4.22,-.16])tube(steel,[x,rim(v)-.015,v],[x,rim(v)+.89,v],.026);for(const h of [.50,.91])tube(
steel,[x,rim(front+.10)+h,front+.10],[x,rim(-.16)+h,-.16],h>.8?.032:.022);const r=u-sign*.11,a=front+.20,b=front+steps*going-.18,midV=(a+b)*.5,midH=(top+.78+
landing+.85)*.5;tube(steel,[r,top+.78,a],[r,landing+.85,b],.030);tube(steel,[r,top,a],[r,top+.78,a],.022);tube(steel,[r,(top+landing)*.5,midV],[r,midH,midV],
.022);tube(steel,[r,landing,b],[r,landing+.85,b],.022);for(const [v,h]of [[a,top+.78],[b,landing+.85]])tube(steel,[r,h,v],[u+sign*.045,h,v],.024);}
const back=-.045,clear=2.02,doorH=2.16;for(const dir of [-1,1]){const full=half-clear/2;box(stone,dir*(clear/2+full/2),landing+1.16,back,full,2.32,.105);const x=
dir*clear/4,w=clear/2;box(glass,x,landing+doorH/2,back-.014,w-.080,doorH-.105,.045);for(const side of [-1,1])box(frame,x+side*(w/2-.020),landing+doorH/2,back-
.052,.040,doorH,.065);for(const y of [.035,1.03,doorH-.035])box(frame,x,landing+y,back-.052,w,.056,.066);const hx=dir*.115;tube(steel,[hx,landing+.82,back-.14],
[hx,landing+1.38,back-.14],.018);for(const y of [.84,1.36])tube(steel,[hx,landing+y,back-.15],[hx,landing+y,back-.065],.019);}
box(stone,0,landing+2.25,back,half*2,.18,.105);K.addParts(engine,'yannan196-hall-court-',{paving:treads,retaining:stone,nosings:edge,rails:steel,'door-frame':
frame,'closed-glass':glass},{paving:['#a5a398',21],retaining:['#b7b3a8',24],nosings:['#99988c',24],rails:['#a6b1ae',9],'door-frame':['#646c69',24],
'closed-glass':['#627c78',5]},transform,196);if(Y.Footprints?.capTriangles){const outer=[[25.2,297.5],[43.2,297.5],[43.2,hallWallZ(43.2)-.05],[26.28,hallWallZ(
26.28)-.05],[25.2,297.5]],hole=ring.slice(0,4).reverse();hole.push(hole[0]);const plaza=new G.Geometry();for(const tri of Y.Footprints.capTriangles([outer,hole]))plaza.tri(
...tri.map(([x,z])=>[x,.09,z]),tri);if(plaza.v.length)engine.add('site-walk-yannan196-east-plaza',plaza,M.identity(),'#c6c4ba',[55,196,0,0]);}}
Y.YannanHallCourt={approach,world,ring,wallRings,contactRing,heightAt,cutGround,handles,fit,emit};}
{const top=14.865875,three={owner:91,start:[313.95676,458.04538],step:[4.0023,-.14433],count:8,angle:Math.atan2(-.03604,-.99935),width:3.52};const four={owner:
90,start:[341.04890,426.42809],step:[.25340,3.40927],count:6,angle:Math.atan2(-.99725,.07413),width:2.72},cube=G.box();function keepOtherRows(source,spatial,
geometry,matches){const removed=[];for(let i=0;i<source.length;i+=28)if(matches(source,i))removed.push(i/28);return K.filterRows(source,spatial,removed,geometry);
}
function oldWindow(spec,key,a,i){if(a[i+21]!==spec.owner)return false;const x=a[i+12],y=a[i+13],z=a[i+14],onSide=spec===three?x>313&&x<343&&z>456&&z<459:x>340&&
x<343&&z>425&&z<445;if(!onSide)return false;if(Math.abs(y-top)<.012)return key==='v30-box'?a[i+20]===5:key===(spec===three?'v30-recessFrametrue':
'v30-recessFramefalse');return spec===four&&key==='v30-box'&&a[i+20]===9&&Math.abs(y-top-.59855)<.012&&Math.abs(a[i+5]-.048)<.003;}
function windowMeshes(width,openSide,style){const glass=new G.Geometry(),metal=new G.Geometry(),sill=-.935,head=.935,bar=.066,side=width*.22,transom=.53;
function box(g,x,y,z,w,h,d,tilt=0){const cs=Math.cos(tilt),sn=Math.sin(tilt);for(let i=0;i<cube.v.length;i+=8){const yy=cube.v[i+1]*h,zz=cube.v[i+2]*d,n=cube.v.slice(
i+3,i+6);g.vertex([x+cube.v[i]*w,y+cs*yy-sn*zz,z+sn*yy+cs*zz],[n[0],cs*n[1]-sn*n[2],sn*n[1]+cs*n[2]],cube.v.slice(i+6,i+8));}}
const outer=width/2;for(const x of [-outer,outer])box(metal,x,0,.025,bar,head-sill,.095);for(const y of [sill,head])box(metal,0,y,.025,width,bar,.095);if(style===
'end'){box(glass,0,0,-.013,width-.035,head-sill-.035,.05);box(metal,0,0,.025,bar,head-sill,.095);box(metal,0,transom,.025,width,bar,.095);return {glass,metal};}
const inner=outer-side;box(glass,0,0,-.025,inner*2,head-sill,.05);for(const sign of [-1,1]){const x=sign*(outer-side/2);box(metal,sign*inner,0,.025,bar,head-
sill,.095);box(metal,x,transom,.025,side,bar,.095);box(glass,x,(head+transom)/2,-.025,side-.03,head-transom-.035,.05);const angle=openSide===sign?-.18:0,span=
transom-sill-.095,y=transom-.045-span/2*Math.cos(angle),z=.018-span/2*Math.sin(angle);box(glass,x,y,z,side-.065,span,.035,angle);for(const j of [-1,1])box(metal,
x+j*(side-.076)/2,y,z+.012,.035,span,.052,angle);box(metal,x,y-span/2*Math.cos(angle),z-span/2*Math.sin(angle),side-.045,.045,.052,angle);}
return {glass,metal};}
function drawWindows(spec,engine){const base='teaching'+spec.owner+'-court-',shapes=new Map();const place=(part,form,frame,open,style)=>{const key=part+'-'+open;
if(!shapes.has(key))shapes.set(key,windowMeshes(form,open,style));const {glass,metal}=shapes.get(key);engine.add(base+key+'-glass',glass,frame,'#7c9294',[5,spec.owner,
0,.7]);engine.add(base+key+'-metal',metal,frame,'#59615c',[9,spec.owner,0,.7]);};for(let i=0;i<spec.count;i++){const x=spec.start[0]+i*spec.step[0],z=spec.start[
1]+i*spec.step[1];place('clerestory',spec.width,M.transform([x,top,z],[1,1,1],spec.angle),spec===four?[0,1,0,-1,1,0][i]:0);}
if(spec===four){place('north-end',1.66,M.transform([346.04,top,424.292],[1,.91,1],spec.angle-Math.PI/2),0,'end');for(let i=0;i<spec.count;i++)for(const y of [
8.302575,11.584225])for(const sign of [-1,1]){const t=i+sign*.18072,x=spec.start[0]+t*spec.step[0]-.037,z=spec.start[1]+t*spec.step[1]+.0028;engine.add(base+
'paired-sash',cube,M.transform([x,y,z],[.042,1.78,.063],spec.angle),'#89918b',[9,90,0,.7]);}}}
function roofThree(engine){const angle=.03604,origin=[328.30,464.10],cs=Math.cos(angle),sn=Math.sin(angle),pos=(x,z)=>[origin[0]+cs*x+sn*z,origin[1]-sn*x+cs*z];
const levels=[[-3.1,16.78],[-1.55,16.89],[0,17.01],[1.55,17.15],[3.1,17.30]],base=new G.Geometry(),half=9.45,pt=(x,z,y)=>{const p=pos(x,z);return [p[0],y,p[1]];
};for(let j=1;j<levels.length;j++){const [a,ay]=levels[j-1],[b,by]=levels[j],h=.16;base.quad(pt(-half,a,ay+h),pt(-half,b,by+h),pt(half,b,by+h),pt(half,a,ay+h));
for(const sign of [-1,1]){const v=[pt(sign*half,a,ay-.04),pt(sign*half,b,by-.04),pt(sign*half,b,by+h),pt(sign*half,a,ay+h)];if(sign===1)v.reverse();base.quad(
...v);}}
for(const [z,y]of [levels[0],levels.at(-1)]){const q=[pt(-half,z,y-.04),pt(-half,z,y+.16),pt(half,z,y+.16),pt(half,z,y-.04)];if(z>0)q.reverse();base.quad(...q);
}
engine.add('teaching91-court-roof-curb',base,M.identity(),'#555956',[29,91,0,0]);for(let i=-2;i<=2;i++){const [x,z]=pos(i*3.89,0);engine.add(
'teaching91-court-roof-upstands',cube,M.transform([x,17.58,z],[1.25,1.02,3.35],angle),'#898a7d',[29,91,0,0]);engine.add('teaching91-court-roof-caps',cube,M.transform(
[x,18.12,z],[1.33,.08,3.45],angle),'#c3c0ae',[29,91,0,0]);}}
const southDoors=[{name:'southwest',foot:[299.904,485.654],head:[299.819,484.355],landing:.64,base:.293,width:2.34,porch:3.70,depth:3.94,canopy:true},{name:
'southeast',foot:[347.799,482.078],head:[347.705,480.790],landing:.15,base:.175,width:2.24,porch:2.86,depth:2.58,canopy:false}];function southwestRamp(engine,
root,s,deck){const west=1.47,east=2.71,turn=.18,end=3.41,foot=.265,stone=new G.Geometry(),rails=new G.Geometry();const slab=(l,r,near,far,up,lo)=>{const a=[l,up,
near],b=[r,up,near],c=[r,lo,far],d=[l,lo,far],bed=p=>[p[0],-.08,p[2]];stone.quad(a,d,c,b);for(const [p,q]of [[a,b],[b,c],[c,d],[d,a]])stone.quad(p,q,bed(q),bed(
p));};slab(s.width/2,east,-s.landing,turn,deck,deck);slab(west,east,turn,end,deck,foot);const railX=west+.035,height=z=>deck+(foot-deck)*(z-turn)/(end-turn);
const pipe=(z0,y0,z1,y1,radius)=>{const dy=y1-y0,dz=z1-z0,len=Math.hypot(dy,dz),rim=(z,y,i)=>{const a=i*Math.PI/4,sd=radius*Math.sin(a);return [railX+radius*
Math.cos(a),y-sd*dz/len,z+sd*dy/len];};for(let i=0;i<8;i++)rails.quad(rim(z0,y0,i+1),rim(z0,y0,i),rim(z1,y1,i),rim(z1,y1,i+1));};const begin=.35,finish=end-.03;
for(const z of [begin,(begin+finish)/2,finish])pipe(z,height(z),z,height(z)+.84,.025);for(const h of [.65,.84])pipe(begin,height(begin)+h,finish,height(finish)+
h,.024);engine.add('teaching91-southwest-ramp',stone,root,'#b7b5ac',[24,91,0,.5]);engine.add('teaching91-southwest-rail',rails,root,'#7e8b87',[9,91,0,.5]);}
function southPorches(engine){const rise=.12;for(const s of southDoors){const dx=s.foot[0]-s.head[0],dz=s.foot[1]-s.head[1],run=Math.hypot(dx,dz),angle=Math.atan2(
dx,dz),root=M.transform([s.head[0],0,s.head[1]],[1,1,1],angle),prefix='teaching91-'+s.name+'-',doorZ=-s.landing,deck=s.base+4*rise;const box=(key,x,y,z,w,h,d,
colour,mat)=>engine.add(prefix+key,cube,M.multiply(root,M.transform([x,y,z],[w,h,d],0)),colour,[mat,91,0,.5]);for(let i=0;i<4;i++){const end=run*(1-i/4),start=
run*(1-(i+1)/4),t=s.base+rise*(i+1);box('step',0,(t-.08)/2,(start+end)/2,s.width,t+.08,end-start,'#b7b5ac',24);}
box('landing',0,(deck-.08)/2,doorZ/2,s.width,deck+.08,s.landing,'#b7b5ac',24);if(s.name==='southwest')southwestRamp(engine,root,s,deck);const clear=s.porch-.38,
head=deck+2.72;box('glazing',0,(deck+head)/2,doorZ-.065,clear,head-deck,.06,'#76888a',5);for(const sc of [-.5,-.31,0,.31,.5])box('sash',sc*clear,(deck+head)/2,
doorZ-.005,.056,head-deck,.10,'#5e6662',9);for(const y of [deck+.038,head-.48,head])box('sash',0,y,doorZ-.005,clear,.062,.10,'#5e6662',9);for(const side of [-1,
1]){box('handle',side*.12,deck+1.15,doorZ+.066,.025,.32,.048,'#676d68',9);box('jamb',side*(s.porch/2-.09),head/2,doorZ-.08,.18,head,.34,'#d0cfc2',10);box(
'return',side*(s.porch/2-.07),head/2,doorZ-s.depth/2,.14,head,s.depth,'#b6b2a6',1);}
box('back',0,head/2,doorZ-s.depth+.06,s.porch,head,.12,'#b6b2a6',1);const over=s.canopy?.56:.16;box('hood',0,head+.103,doorZ+(over-s.depth)/2,s.porch+2*over,.24,
s.depth+over,'#d8d7ca',10);}}
const northHost=[[355.205,423.713],[341.017,424.768]],northDepth=3.65,backOverlap=.08,northLength=Math.hypot(northHost[1][0]-northHost[0][0],northHost[1][1]-
northHost[0][1]);const northAlong=northHost[0].map((v,i)=>(northHost[1][i]-v)/northLength),northOut=[-northAlong[1],northAlong[0]],atDepth=(p,dist)=>p.map((v,i)=>
v+dist*northOut[i]);const northAnnexFootprint=[atDepth(northHost[0],northDepth),atDepth(northHost[1],northDepth),atDepth(northHost[1],-backOverlap),atDepth(
northHost[0],-backOverlap)];const northLettersMM=[[2462,78],[2424,104],[2424,96],[2623,135],[2637,152],[863,204],[863,191],[920,157],[991,152],[982,100],[996,
104],[749,183],[702,174],[745,165],[631,87],[583,83],[583,70],[650,126],[721,209],[735,209],[2694,52],[2666,48],[2680,22],[2694,22],[2817,91],[2874,70],[2855,96],
[2865,222],[2884,191],[2884,204],[2836,178],[2846,222],[2675,183],[2704,174],[2694,196],[2680,222],[2666,222],[2675,87],[2827,204],[2694,165],[2694,87],[2865,
170],[2827,100],[2704,61],[4629,204],[4582,235],[4615,161],[4705,122],[4634,135],[4696,87],[4805,78],[4743,65],[4829,43],[4919,126],[4923,174],[4909,170],[4596,
274],[4582,274],[4914,65],[4990,39],[4506,204],[4487,283],[4468,204],[4459,100],[4416,143],[4416,126],[4435,96],[4492,152],[4511,283],[4454,178],[5075,248],[
4919,296],[5042,204],[5075,196],[4919,309],[2168,300],[2134,330],[2106,309],[1935,265],[1907,291],[1907,283],[2087,287],[2049,235],[2035,248],[2021,248],[2030,
200],[1826,187],[1845,161],[1954,74],[1968,87],[1954,83],[2025,52],[2035,4],[2054,9],[2068,52],[2068,183],[2267,196],[2244,226],[2149,330],[2035,209],[2035,183],
[2044,157],[2063,204],[2092,278],[2054,213],[2035,61],[4810,304],[4691,374],[4772,261],[4791,261],[4810,287],[4710,387],[4691,387],[896,348],[901,391],[873,370],
[735,357],[716,383],[702,378],[740,243],[707,243],[721,222],[735,222],[735,270],[726,109],[740,122],[726,122],[792,91],[802,39],[816,39],[825,57],[920,343],[939,
374],[920,391],[711,339],[773,265],[802,96],[825,248],[740,335],[802,243],[844,257],[911,300],[877,278],[887,287],[925,261],[3809,191],[3752,187],[3785,157],[
3799,157],[4003,9],[3951,43],[3984,9],[3970,83],[4008,200],[3965,200],[4003,230],[4217,243],[4240,213],[4240,226],[4226,378],[4259,343],[4259,357],[4193,330],[
4169,352],[4003,396],[4013,430],[3961,430],[3899,317],[3795,330],[3799,309],[3870,222],[3866,213],[3747,365],[3761,365],[3799,217],[3766,239],[3970,313],[4008,
322],[4169,239],[4231,317],[3970,391],[3965,339],[4008,343],[3965,226],[2637,361],[2661,335],[2723,348],[2751,278],[2647,270],[2666,248],[2879,291],[2898,265],[
2898,278],[2789,278],[2908,391],[2922,361],[2931,374],[2813,357],[2789,374],[2784,452],[2794,478],[2751,478],[2756,374],[2756,343],[2784,348],[2595,452],[2552,
478],[2500,370],[2462,326],[2438,317],[2457,287],[2476,213],[2452,204],[2466,178],[2523,222],[2490,178],[2628,222],[2628,235],[2590,383],[2628,343],[2604,387],[
2561,326],[2585,478],[2500,326],[2552,304],[2509,243],[2519,304],[3221,413],[3140,317],[3154,313],[3325,396],[3306,357],[3320,357],[3306,409],[3368,365],[3353,
374],[3353,365],[3372,357],[3534,404],[3505,374],[3524,365],[3501,422],[3581,461],[3595,435],[3595,448],[3557,461],[3429,439],[3463,483],[3420,483],[3368,448],[
3268,426],[3254,483],[3297,470],[3297,483],[3263,435],[3249,404],[3273,404],[3382,413],[3467,417],[3391,435],[3377,422],[3415,413],[3434,435],[3249,335],[3254,
374],[3240,374],[3282,183],[3268,157],[3278,157],[3287,230],[3444,252],[3425,274],[3410,317],[3439,291],[3444,304],[3292,278],[3282,296],[3249,183],[3292,148],[
3121,135],[3145,109],[3202,9],[3145,9],[3145,0],[3230,48],[3254,35],[3330,130],[3330,157],[3387,135],[3444,4],[3410,30],[3429,4],[3444,130],[3591,178],[3614,148],
[3614,161],[3453,139],[3448,161],[3453,222],[3496,200],[3482,235],[3463,339],[3501,365],[3477,383],[3278,322],[3278,343],[3278,270],[3282,252],[3287,122],[3297,
74],[3410,157],[3415,130],[3453,200],[3486,326],[3273,313],[3278,209],[3268,83],[3301,165],[3334,187],[3448,343],[3444,361],[3415,187],[3444,191],[3297,183],[
3406,196],[3301,204],[1428,309],[1598,361],[1423,335],[1399,404],[1442,478],[1395,483],[1376,304],[1214,317],[1233,291],[1210,43],[1191,52],[1191,43],[1238,83],
[1257,70],[1323,170],[1328,130],[1380,209],[1589,96],[1651,74],[1651,87],[1627,330],[1627,339],[1418,348],[1390,335],[1380,291],[1409,287],[1532,70],[1537,130],
[2272,391],[2239,404],[2225,387],[2144,496],[2187,487],[2187,496],[2149,439],[2087,374],[1878,361],[1874,400],[1859,400],[1850,265],[1826,309],[1836,265],[1874,
330],[2215,357],[2191,309],[2206,304],[2272,370],[1855,357],[2120,387],[1897,339],[2125,378],[2168,361],[2073,422],[2044,409],[2059,404],[2078,452],[2044,496],[
2021,496],[1987,417],[1964,383],[1978,383],[1983,439],[1926,496],[1907,496],[588,413],[621,387],[778,409],[1010,457],[1029,430],[1029,439],[840,435],[811,430],[
844,474],[821,500],[787,500],[588,404],[270,126],[247,109],[261,87],[304,100],[285,78],[379,74],[403,113],[417,200],[403,200],[375,409],[394,357],[389,404],[342,
357],[266,439],[275,496],[237,500],[394,104],[432,83],[270,287],[266,252],[43,287],[33,317],[24,304],[138,326],[152,309],[38,100],[9,130],[0,113],[152,178],[175,
39],[142,78],[161,43],[157,204],[180,448],[147,500],[190,474],[166,500],[157,335],[157,135]];const northLetterFaces=[0,1,2,1,0,3,1,3,4,5,6,7,8,9,10,7,8,5,9,8,7,
11,12,13,14,15,16,17,14,13,18,11,19,15,14,17,12,11,18,12,17,13,20,21,22,22,23,20,24,25,26,27,28,29,30,27,31,32,33,34,32,34,35,35,36,32,21,20,37,27,30,28,38,34,
33,33,32,39,39,37,40,28,30,41,38,33,30,37,39,32,31,38,30,37,20,40,42,41,30,40,20,43,41,42,26,24,40,43,26,42,24,25,24,43,44,45,46,47,48,49,50,51,52,53,54,55,45,
56,57,44,48,47,58,52,59,54,53,59,56,45,44,59,53,58,48,44,46,50,52,58,51,47,49,47,51,50,60,61,62,63,64,65,65,66,63,62,67,60,61,60,68,67,64,63,69,67,62,64,67,69,
70,71,72,72,73,70,71,70,74,75,76,77,78,79,80,79,78,81,82,83,84,85,86,87,88,89,90,91,88,92,91,93,94,95,96,97,76,75,98,79,81,77,82,84,99,85,87,100,89,88,91,101,94,
95,95,97,102,103,77,81,102,99,85,102,85,100,93,91,92,99,102,104,75,77,103,99,104,82,91,94,105,102,100,95,75,103,104,94,101,105,82,104,103,95,100,101,106,107,108,
108,109,110,107,106,111,107,111,112,106,108,110,113,114,115,116,117,118,119,120,121,119,121,122,120,119,123,124,125,126,127,124,128,128,129,130,131,132,133,116,
118,134,120,123,134,135,123,119,125,124,127,136,130,137,113,131,133,138,116,134,134,123,138,139,135,119,130,127,128,116,138,115,137,135,139,127,130,136,115,138,
113,139,136,137,114,113,133,140,135,137,131,113,141,135,140,142,141,113,143,142,140,144,144,141,143,143,142,144,145,146,147,147,148,145,149,150,151,152,149,153,
154,153,155,156,157,158,159,160,161,162,159,163,164,165,166,167,168,169,154,170,171,172,169,168,168,173,172,146,174,175,150,149,152,176,155,177,178,155,153,178,
157,156,160,159,179,180,164,166,168,167,181,175,169,172,153,154,152,157,178,153,164,180,182,181,167,176,169,175,174,162,178,156,182,180,181,146,145,174,162,156,
179,177,182,181,171,174,145,159,162,179,154,171,145,177,162,163,170,154,183,182,177,163,155,183,154,177,181,176,155,176,183,184,185,186,187,188,189,190,191,192,
191,190,193,194,195,196,197,194,198,199,200,201,202,184,186,191,193,189,195,194,197,202,199,201,202,186,203,187,189,193,204,197,198,199,202,198,203,187,193,204,
198,202,204,203,193,203,204,202,205,206,207,208,209,210,211,212,213,214,215,216,216,217,214,218,219,220,219,218,221,206,205,222,223,208,210,215,211,213,211,215,
214,224,219,221,205,207,223,211,214,225,208,223,207,225,214,224,226,223,210,219,224,214,223,226,221,226,224,221,227,228,229,230,231,232,231,230,233,234,235,236,
236,237,234,238,239,240,239,238,241,242,243,244,243,242,245,246,247,248,233,249,250,251,252,253,254,251,227,227,229,255,231,233,256,235,234,257,239,241,258,243,
245,241,246,248,259,252,251,254,250,255,256,249,233,260,257,234,261,262,258,241,241,245,262,261,246,259,255,254,227,250,256,233,259,257,261,258,262,261,249,260,
259,254,255,250,246,261,262,257,259,260,263,264,265,266,267,268,269,270,271,272,273,274,275,272,276,267,266,277,278,279,280,281,282,283,284,281,285,278,286,287,
288,287,286,289,290,291,290,289,292,293,294,295,296,293,297,298,299,300,301,302,303,304,305,263,264,263,305,306,263,277,269,271,307,272,275,273,278,280,308,282,
281,284,286,308,309,287,288,310,290,292,311,294,293,296,299,298,312,302,301,313,305,304,237,263,314,304,315,269,307,306,275,276,286,278,308,316,284,285,317,287,
318,310,288,311,297,292,296,319,237,304,277,307,306,306,276,314,309,316,285,292,310,311,310,292,297,237,319,320,263,306,314,309,308,316,310,297,321,301,320,319,
307,277,315,287,317,278,322,321,297,320,301,303,277,266,315,323,317,318,321,322,324,313,301,300,325,315,266,325,323,318,298,322,312,300,301,298,323,325,266,325,
318,324,322,298,324,325,324,298,326,327,328,329,330,331,332,333,334,335,336,337,338,335,339,340,341,342,343,344,345,327,346,347,330,329,348,333,332,349,335,338,
336,350,342,351,344,343,352,346,327,326,348,329,349,351,332,350,341,338,339,352,343,353,349,328,348,332,326,349,338,341,340,351,352,353,349,326,328,342,350,340,
351,353,326,332,351,326,354,355,356,357,358,359,360,357,361,362,363,364,365,366,367,366,365,368,369,370,371,356,372,354,358,357,360,362,364,373,366,368,373,372,
369,371,374,360,361,368,362,373,362,368,375,372,356,369,376,374,361,362,375,361,369,356,377,377,376,361,377,361,375,376,377,356,378,379,380,379,378,381,381,382,
383,379,381,383,384,385,386,385,384,387,387,388,389,385,387,389,390,391,392,393,394,395,394,393,396,397,398,399,399,400,397,391,390,401,396,392,394,398,397,396,
390,392,397,392,396,397,402,403,404,405,406,407,408,409,410,411,412,413,412,411,414,415,416,417,418,407,419,409,408,419,420,412,414,420,415,417,419,408,418,412,
420,421,405,407,418,421,420,417,406,405,404,403,421,417,404,405,402,421,403,402,422,423,424,425,422,426,427,428,429,428,427,430,431,432,433,434,431,435,436,437,
438,435,436,439,422,425,423,428,430,434,432,431,440,437,436,435,439,425,426,434,430,440,434,439,426,431,434,440,439,434,435];const northLetterRims=[[4,1,2,0,3],
[5,6,7,9,10,8],[19,18,12,17,15,16,14,13,11],[36,32,37,21,22,23,20,43,25,26,41,28,29,27,31,38,34,35],[30,42,24,40,39,33],[57,45,46,48,49,51,52,59,54,55,53,58,50,
47,44,56],[68,61,62,69,64,65,66,63,67,60],[74,71,72,73,70],[98,76,77,79,80,78,81,103,82,83,84,99,85,86,87,100,101,105,91,89,90,88,92,93,94,95,96,97,102,104,75],
[112,107,108,109,110,106,111],[133,114,115,116,117,118,134,120,121,122,119,139,136,127,125,126,124,128,129,130,137,140,144,141,131,132],[113,143,142,135,123,138],
[172,175,146,147,148,145,154,152,150,151,149,153,157,158,156,179,160,161,159,163,182,164,165,166,180,181,168,173],[176,183,170,171,174,169,167],[162,178,155,177],
[184,185,186,203,187,188,189,191,192,190,193,204,197,195,196,194,198,199,200,201,202],[222,206,207,208,209,210,226,224,225,211,212,213,215,216,217,214,219,220,
218,221,223,205],[251,227,228,229,255,256,231,232,230,233,260,257,235,236,237,234,261,258,239,240,238,241,243,244,242,245,262,246,247,248,259,249,250,254,252,
253],[237,305,264,265,263,277,267,268,266,323,317,278,279,280,308,316,284,282,283,281,285,309,286,288,311,290,291,289,292,296,294,295,293,297,322,312,299,300,
313,302,303,320],[301,298,325,315,269,270,271,307,306,275,273,274,272,276,314,304,319],[321,310,287,318,324],[347,327,328,348,330,331,329,349,333,334,332,350,
340,338,336,337,335,339,341,342,351,352,344,345,343,353,326,346],[354,355,356,376,374,360,358,359,357,361,362,363,364,373,366,367,365,368,375,377,369,370,371,
372],[383,379,380,378,381,382],[389,385,386,384,387,388],[401,391,392,394,395,393,396,398,399,400,397,390],[417,403,404,406,407,419,409,410,408,418,405,402,421,
412,413,411,414,420,415,416],[436,439,425,423,424,422,426,434,428,429,427,430,440,432,433,431,435,437,438]];function financeNorth(engine){const [x,z]=
northAnnexFootprint[0],root=M.transform([x,0,z],[1,1,1],-Math.atan2(northAlong[1],northAlong[0])),depth=northDepth+backOverlap,w=northLength,h=4.50,brick=
'#a09a96',coping='#858685',metal='#656763';const box=(a,y,b,v,t,u,colour,mat)=>engine.add('teaching90-north-annex-box',cube,M.multiply(root,M.transform([a,y,b],
[v,t,u],0)),colour,[mat,90,0,0]);box(w/2,(h-.06)/2,-.10,w,h+.06,.20,brick,1);box(w-.10,(h-.06)/2,-(depth+.20)/2,.20,h+.06,depth-.20,brick,1);const start=.60,end=
2.87,sill=1.04,head=2.76,jamb=(b0,b1,y0,y1)=>box(.10,(y0+y1)/2,-(b0+b1)/2,.20,y1-y0,b1-b0,brick,1);jamb(.20,start,-.06,h);jamb(end,depth,-.06,h);jamb(start,end,
-.06,sill);jamb(start,end,head,h);const sw=end-start,sh=head-sill,middle=(start+end)/2,centre=(sill+head)/2;box(.17,centre,-middle,.065,sh,sw,'#69817f',28);for(
const y of [sill,head,head-.38])box(.088,y,-middle,.065,.063,sw+.07,metal,29);for(let i=0;i<=4;i++)box(.087,centre,-start-sw*i/4,.065,sh,.054,metal,29);for(let i=
0;i<=12;i++)box(.01,centre,-start-sw*i/12,.035,sh,.024,metal,29);box(w/2,h+.005,-depth/2,w+.09,.11,depth+.09,coping,24);for(const y of [h+.115,h+.32]){box(w/2,y,
-.09,w-.13,.027,.030,metal,29);box(.085,y,-depth/2,.03,.027,depth-.12,metal,29);}
for(let i=0;i<=9;i++)box(.085+(w-.17)*i/9,h+.19,-.09,.029,.26,.03,metal,29);for(let i=1;i<=3;i++)box(.085,h+.19,-.09-(depth-.18)*i/3,.03,.26,.03,metal,29);const letters=
new G.Geometry(),front=northLettersMM.map(([a,b])=>[.13+a*.001,3.13+b*.001,.036]),back=front.map(([a,b])=>[a,b,.0035]);for(let i=0;i<northLetterFaces.length;i+=
3)letters.tri(front[northLetterFaces[i]],front[northLetterFaces[i+1]],front[northLetterFaces[i+2]]);for(const ring of northLetterRims)for(let i=0;i<ring.length;
i++){const a=ring[i],b=ring[(i+1)%ring.length];letters.quad(back[a],back[b],front[b],front[a]);}
engine.add('teaching90-north-finance-name',letters,root,'#f1ce83',[43,90,0,0]);}
function model(spec){const keys=new Set(['v30-box',spec===three?'v30-recessFrametrue':'v30-recessFramefalse']);return {handles:key=>keys.has(key),fit:(key,data,
spatial,geometry)=>keys.has(key)?keepOtherRows(data,spatial,geometry,(a,i)=>oldWindow(spec,key,a,i)):null,emit(engine){drawWindows(spec,engine);if(spec===three){
roofThree(engine);southPorches(engine);}else financeNorth(engine);}};}
Y.TeachingThreeCourt=model(three);Y.TeachingFourCourt=Object.assign(model(four),{northAnnexFootprint});}
{const original=[-211.332,-98.121],main=[-208.46,-88.75],west=[-212.15,-83.52],east=[-201.99,-80.01],westBends=[[-231.88,-93.05],[-227.05,-91.99]];const sources=
new Map([[149,'way/272351550'],[150,'way/272351551'],[151,'way/272351553'],[156,'way/272355329'],[160,'way/272355339']]),spans=new Map([[149,[3,4]],[150,[0,1]],
[151,[0,2]],[156,[0,2]],[160,[0,1]]]);const pavedKey='site-walk-xiaoyun-footpath',concreteKey='site-walk-xiaoyun-concrete',baseKey='footpaths-pond-ground-cut-6',
fits=new WeakMap();const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]),same=(a,b)=>a&&b&&distance(a,b)<1e-5,mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);const affected=
f=>f?.geometry?.type==='LineString'&&sources.has(f.properties.pickId)&&sources.get(f.properties.pickId)===f.properties.id;function plan(f){if(!affected(f))return null;
if(fits.has(f))return fits.get(f);const id=f.properties.pickId,p=f.geometry.coordinates;if(!same(id===149?p.at(-1):p[0],original))throw Error(
'Review Xiaoyun source endpoint '+id);let line;if(id===149)line=[...p.slice(0,-1),...westBends,west];else if(id===150)line=[main,...p.slice(1)];else if(id===151)line=
[east,mix(east,p[2],.37),...p.slice(2)];else if(id===156)line=[main,west,...p.slice(2)];else line=[main,east,...p.slice(1)];const result={type:'LineString',
coordinates:line};fits.set(f,result);return result;}
const position=(v,i)=>[Math.fround(v[i]),Math.fround(v[i+2])],signature=(v,i)=>[0,8,16].map(k=>position(v,i+k).join(',')).sort().join('/'),quad=(v,i)=>[0,8,16,
40].map(k=>position(v,i+k));const area=p=>p.reduce((s,a,i)=>{const b=p[(i+1)%p.length];return s+(a[0]-p[0][0])*(b[1]-p[0][1])-(a[1]-p[0][1])*(b[0]-p[0][0]);},0)/
2;const half=(poly,a,b,sign)=>K.polyHalf(poly,p=>sign*((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])));function subtract(poly,q){const sign=Math.sign(area(q));
let inside=poly;const out=[];for(let i=0;i<4&&inside.length>=3;i++){const a=q[i],b=q[(i+1)%4];if(inside.every(p=>sign*((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-
a[0]))<=1e-9))return [poly];const outside=half(inside,a,b,-sign);if(outside.length>=3&&Math.abs(area(outside))>1e-8)out.push(outside);inside=half(inside,a,b,
sign);}
return out;}
function append(poly,id,g){if(area(poly)>0)poly=poly.slice().reverse();for(let i=1;i+1<poly.length;i++){const tri=[poly[0],poly[i],poly[i+1]];if(Math.abs(area(
tri))>=1e-8)g.tri(...tri.map(([x,z])=>[x,.12,z]),id===160?[[0,-160],[0,-160],[0,-160]]:undefined);}}
let surfaces;function prepare(){if(surfaces)return surfaces;const features=new Map(Y.CAMPUS.features.filter(affected).map(f=>[f.properties.pickId,f])),removed=
new Set(),mesh=new Map(),walk=new Map(),occupied=[];for(const id of [160,156,150,151,149]){const f=features.get(id),p=f.geometry.coordinates,[lo,hi]=spans.get(
id);if(f.properties.width!==2)throw Error('Review Xiaoyun path width '+id);const source=Float32Array.from(G.ribbon(p,2,.12).v),line=plan(f).coordinates,fit=G.ribbon(
line,2,.12).v,start=id===149?lo:0,end=id===149?line.length-1:hi+line.length-p.length;const part=new G.Geometry(),whole=new G.Geometry();for(let j=0;j<source.length;
j+=24){if(j>=lo*48&&j<hi*48)removed.add(signature(source,j));else whole.v.push(...source.slice(j,j+24));}
for(let segment=start;segment<end;segment++){const ring=quad(fit,segment*48);if(segment===start&&lo>0){const border=quad(source,lo*48);ring[0]=border[0];ring[3]=
border[3];}
if(segment===end-1&&hi<p.length-1){const border=quad(source,(hi-1)*48);ring[1]=border[1];ring[2]=border[2];}
let patches=[ring];for(const q of occupied)patches=patches.flatMap(poly=>subtract(poly,q));for(const polygon of patches)append(polygon,id,part);occupied.push(
ring);}
whole.v.push(...part.v);walk.set(id,whole);mesh.set(id,part);}
return (surfaces={removed,mesh,walk});}
const walkGeometry=f=>affected(f)?prepare().walk.get(f.properties.pickId):null;function fit(key,rows,spatial,g){if(key!==baseKey)return null;const {removed}=
prepare(),v=Float32Array.from(g.v),removedTriangles=[];for(let i=0;i<v.length;i+=24)if(removed.has(signature(v,i)))removedTriangles.push(i/24);if(!removedTriangles.length)return null;
if(removedTriangles.length!==14||removed.size!==14)throw Error('Review Xiaoyun source road triangles');const out=new Float32Array(v.length-14*24);let cursor=0,
target=0;for(const index of removedTriangles){const end=index*24;out.set(v.subarray(cursor,end),target);target+=end-cursor;cursor=end+24;}
out.set(v.subarray(cursor),target);const geometry={v:out,detailWidth:g.detailWidth||0};return {geometry,removedTriangles,data:rows,spatial:Y.Visibility.prepare(
rows,geometry),count:rows.length/28};}
const changes=[[401,149,381,400,[-234.263,-92.869],west,westBends],[402,150,382,383,main,[-214.765,-102.452]],[412,151,-1,392,east,mix(east,[-192.09,-81.355],
.37)],[413,151,392,393,mix(east,[-192.09,-81.355],.37),[-192.09,-81.355]],[421,156,382,400,main,west],[422,156,400,401,west,[-213.279,-70.396]],[442,160,382,-1,
main,east],[-1,160,-1,417,east,[-195.353,-70.374]]];const guidePaths=new Map(changes.slice(0,-1).map(([id,,,,a,b,inner=[]])=>['route-'+id,[a,...inner,b]]));
const guide=(key,g)=>guidePaths.has(key)?Y.Landscape42.warp(G.ribbon(guidePaths.get(key),1.8,.32)):g;function extend(graph){if(!graph||graph.edges.some(e=>e.xiaoyunNew)||
!graph.edges.some(e=>e.source===sources.get(160)))return graph;if(!same(graph.nodes[382]?.p,original)||!same(graph.nodes[400]?.p,[-212.143,-84.952])||!same(
graph.nodes[392]?.p,[-199.145,-81.744]))throw Error('Review Xiaoyun source graph');const newNode=graph.nodes.length,move=new Map([[382,main],[400,west],[392,
changes[2][5]]]),changed=new Set(changes.slice(0,-1).map(c=>c[0])),edges=graph.edges.slice(),nodes=graph.nodes.slice();const touch=new Set(changes.flatMap(c=>c.slice(
2,4)).filter(id=>id>=0));touch.add(382);for(const i of touch){const n=nodes[i];nodes[i]={...n,p:move.get(i)||n.p,links:n.links.filter(l=>!changed.has(l.edge))};
}
nodes.push({id:newNode,p:east,links:[]});for(const [originalId,way,from,to,start,end,inner=[]]of changes){const add=originalId<0,edge=edges[add?442:originalId];
if(edge.source!==sources.get(way))throw Error('Review Xiaoyun edge '+originalId);const id=add?edges.length:originalId,a=from<0?newNode:from,b=to<0?newNode:to;if(
!same(nodes[a].p,start)||!same(nodes[b].p,end))throw Error('Review Xiaoyun path ends');const points=[start,...inner,end],length=points.slice(1).reduce((sum,p,i)=>
sum+distance(points[i],p),0);edges[id]={...edge,id,a,b,points,length,...(inner.length?{xiaoyunBends:true}:{}),...(add?{xiaoyunNew:true}:{})};nodes[a].links.push(
{edge:id,to:b,cost:length});nodes[b].links.push({edge:id,to:a,cost:length});}
return {...graph,nodes,edges};}
function emit(engine,graph){const {mesh}=prepare(),stone=new G.Geometry();for(const [id,g]of mesh)if(id!==160)stone.v.push(...g.v);engine.add(pavedKey,stone,M.identity(
),'#cbc7b7',[7,0,0,0]);engine.add(concreteKey,mesh.get(160),M.identity(),'#cbc7b7',[7,0,0,0]);const e=graph?.edges.find(e=>e.xiaoyunNew);if(e)engine.add(
'route-'+e.id,Y.Landscape42.warp(G.ribbon(e.points,1.8,.32)),M.identity(),'#3a9a7d',[17,950000+e.id,0,0]);}
Y.XiaoyunPaths={handles:key=>key===baseKey,plan,walkGeometry,fit,guide,extend,emit};}
{const origin=[297.274,180.020],angle=Math.atan2(.393,8.839),frame=M.transform([origin[0],0,origin[1]],[1,1,1],angle);const north=-7.02,south=3.52,back=1.71,
going=.30,rise=.127,top=.51,landing=v=>5.09+.34*(v-north)/(south-north),prefix='science183-east-stair-';const point=(out,along)=>[origin[0]+frame[0]*out+frame[8]*
along,origin[1]+frame[2]*out+frame[10]*along];const walkArea={pickId:183,ring:[[back,north],[landing(north)+3*going,north],[landing(south)+3*going,south],[back,
south],[back,north]].map(([u,v])=>point(u,v))};const visitorStop=point(2.14,.40),approachTurn=point(9.9,.40);function handrail(g,path,v,radius){const rings=path.map(
([u,y],i)=>{const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)],len=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(a[1]-b[1])/len,dy=(b[0]-a[0])/len;return Array.from(
{length:8},(_,j)=>{const t=j*Math.PI/4,r=radius*Math.cos(t);return [u+r*dx,y+r*dy,v+radius*Math.sin(t)];});});for(let i=1;i<rings.length;i++)for(let j=0;j<8;j++){
const k=(j+1)%8;g.quad(rings[i-1][j],rings[i-1][k],rings[i][k],rings[i][j]);}
for(let j=1;j<7;j++){g.tri(rings[0][0],rings[0][j+1],rings[0][j]);g.tri(rings.at(-1)[0],rings.at(-1)[j],rings.at(-1)[j+1]);}}
function emit(engine){const stone=new G.Geometry(),side=new G.Geometry(),rail=new G.Geometry(),bottom=-.24,cap=.055;for(let i=0;i<4;i++){const start=v=>i?
landing(v)+(i-1)*going:back,end=v=>landing(v)+i*going,y=top-i*rise,lower=i===3?bottom:y-rise;stone.quad([start(north),y,north],[start(south),y,south],[end(south),
y,south],[end(north),y,north]);stone.quad([end(north),lower,north],[end(north),y,north],[end(south),y,south],[end(south),lower,south]);for(const v of [north,
south]){const edge=(g,lo,hi)=>{const face=[[start(v),lo,v],[end(v),lo,v],[end(v),hi,v],[start(v),hi,v]];if(v===north)face.reverse();g.quad(...face);};edge(stone,
y-cap,y);edge(side,bottom,y-cap);}}
for(const v of [north+.12,south-.12]){const front=landing(v)+3*going-.06,bend=landing(v)-.025,rear=back+.24;for(const [h,r]of [[.86,.025],[.44,.017]])handrail(
rail,[[rear,top+h],[bend,top+h],[front,top-3*rise+h]],v,r);for(const [u,y]of [[rear,top],[(rear+bend)/2,top],[bend,top],[front,top-3*rise]])handrail(rail,[[u,y],
[u,y+.86]],v,.021);}
K.addParts(engine,prefix,{stone,side,rail},{stone:['#c6c5b8',24,[0,.58]],side:['#777b78',24,[0,.52]],rail:['#a1a7a4',29,[0,.72]]},frame,183);}
Y.ScienceTeachingEastSteps={emit,point,walkArea,visitorStop,approachTurn};}
{const key='site-walk-science183-east-flags',lawnIds=new Set(['way/1100981092','way/1100981093','way/1100981094','way/1100981095']);const feature=id=>Y.CAMPUS.features.find(
f=>f.properties.pickId===id);function outline(){const point=Y.ScienceTeachingEastSteps.point,wings=Y.ScienceTeachingEastWings,wall=feature(183).geometry.coordinates[
0],street=feature(38);const asphalt=G.ribbon(street.geometry.coordinates,street.properties.width,.12).v,shoulderAt=i=>[asphalt[i*48],asphalt[i*48+2]],atX=(a,b,x)=>
[x,a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])];const shoulder=[atX(shoulderAt(2),shoulderAt(3),289.2),shoulderAt(3),shoulderAt(4),atX(shoulderAt(4),shoulderAt(5),340)];
const north=[point(36.2,-32),point(35.1,-28),point(35.1,-.4)],south=[point(35.1,6.0),point(35.1,27.4)],wall3=feature(8).geometry.coordinates[0][0];const eastAt=
v=>{const [x,z]=point(0,v),[ex,ez]=point(1,v),[a,b]=[wall3[7],wall3[6]],dx=b[0]-a[0],dz=b[1]-a[1];return point(((a[0]-x)*dz-(a[1]-z)*dx)/((ex-x)*dz-(ez-z)*dx),v);
};const wing=feature(25).geometry.coordinates[0][0],southWing=feature(15).geometry.coordinates[0][0],southCorner=southWing.findIndex(p=>p[0]===297.658);const ne=
point(wings.northFront,wings.northStart),se=point(wings.southFront,wings.southEnd),eastWall=Y.ScienceTeachingEastEntry.yardWall.map(([u,v])=>point(u,v));return [
...shoulder,...north,eastAt(-.4),eastAt(6),...south,wing[3],wing[2],wing[1],wing[0],southWing[southCorner+1],atX(southWing[southCorner],southWing[southCorner+1],
se[0]),se,...eastWall,ne,atX(wall[0],ne,289.2),shoulder[0]];}
function emit(engine){const court=outline(),lawns=Y.CAMPUS.landcover.filter(f=>lawnIds.has(f.id)).map(f=>f.ring),mesh=new G.Geometry(),origin=Y.ScienceTeachingEastSteps.point(
0,0),axis=Y.ScienceTeachingEastSteps.point(1,0),c=axis[0]-origin[0],s=axis[1]-origin[1];const uv=([x,z])=>[(x-origin[0])*c+(z-origin[1])*s,(-(x-origin[0])*s+(z-
origin[1])*c)*.62];for(const tri of Y.Footprints.capTriangles([court,...lawns]))mesh.tri(...tri.map(([x,z])=>[x,.12,z]),tri.map(uv));for(const ring of lawns)for(
let i=1;i<ring.length;i++){const [a,b]=[ring[i-1],ring[i]];mesh.quad([a[0],.035,a[1]],[a[0],.12,a[1]],[b[0],.12,b[1]],[b[0],.035,b[1]]);}
const flight=Y.ScienceTeachingEastSteps.walkArea.ring.slice(0,-1),xs=flight.map(p=>p[0]),zs=flight.map(p=>p[1]);mesh.v=Y.CampusTerrain.cutFootprint(Float32Array.from(
mesh.v),{bounds:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],cutPolygons:[flight]});engine.add(key,mesh,M.identity(),'#aaa9a5',[55,183,0,0]);
}
function trimFootway(vertices){const point=Y.ScienceTeachingEastSteps.point,cut=[[-1,-41],[8,-41],[8,2],[-1,2]].map(([u,v])=>point(u,v));return Y.CampusTerrain.cutFootprint(
vertices,{bounds:[293,137,306,183],cutPolygons:[cut]});}
Y.ScienceTeachingEastYard={key,emit,trimFootway,get approachPoints(){const point=Y.ScienceTeachingEastSteps.point;return [point(10.2,-23.8),point(10.35,-6.6)];}};
}
{const prefix='site-verge-science183-east-planter-',stoneKey=prefix+'stone',floor=.10,cap=.34,soil=.295,east=(u,v)=>[[u,v],[u+.80,v]];const north=[[[-.48,-24.66],
[-.48,-25.35]],[[2.085,-24.66],[2.885,-25.35]],[[2.085,-7.94],[2.885,-7.61]]],south=[east(2.29,3.80),east(2.29,32.95)];const point=(section,q,h)=>{const [u,v]=M.lerp(
section[0],section[1],q),[x,z]=Y.ScienceTeachingEastSteps.point(u,v);return [x,h,z];};const footprints=()=>[north,south].map(path=>[...[...path.map(s=>s[0]),...
path.map(s=>s[1]).reverse()],path[0][0]].map(([u,v])=>Y.ScienceTeachingEastSteps.point(u,v)));function bed(stone,earth,path){const faces=[[1,floor,1,cap],[1,cap,
.84,cap],[.84,cap,.84,soil]];for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i];for(const [q,h,r,y]of faces)stone.quad(point(a,q,h),point(a,r,y),point(b,
r,y),point(b,q,h));earth.quad(point(a,.84,soil),point(a,0,soil),point(b,0,soil),point(b,.84,soil));}
for(const [s,start]of [[path[0],true],[path.at(-1),false]]){const end=[point(s,0,floor),point(s,0,soil),point(s,.84,soil),point(s,.84,floor)],rim=[point(s,.84,
floor),point(s,.84,cap),point(s,1,cap),point(s,1,floor)];stone.quad(...(start?end:end.reverse()));stone.quad(...(start?rim:rim.reverse()));}}
function shrubs(mesh,path,rng){const profile=[[.055,0],[.04,.46],[.14,.88],[.36,.98],[.63,1],[.86,.84],[.93,.47],[.9,0]];let prev,first;for(let i=1;i<path.length;
i++){const a=path[i-1],b=path[i],n=Math.ceil(Math.hypot(b[1][0]-a[1][0],b[1][1]-a[1][1])/.28);for(let j=i===1?0:1;j<=n;j++){const mid=a.map((p,k)=>M.lerp(p,b[k],
j/n)),t=mid[1][1],clumps=.12*Math.exp(-((t+15.35)**2)/.43)+.08*Math.exp(-((t+18.6)**2)/.28),h=.515+clumps+.035*Math.sin(j*.54+i)+.052*rng();const section=
profile.map(([q,v])=>point(mid,q+.042*(rng()-.5),soil+.005+h*v+.036*rng()));if(prev)for(let k=1;k<section.length;k++)mesh.quad(prev[k-1],section[k-1],section[k],
prev[k]);if(!first)first=section;prev=section;}}
for(const ring of [first,prev.slice().reverse()])for(let i=2;i<ring.length;i++)mesh.tri(ring[0],ring[i-1],ring[i]);}
function emit(engine){const stone=new G.Geometry(),earth=new G.Geometry(),hedge=new G.Geometry(),rng=M.rng(1830920);for(const path of [north,south])bed(stone,
earth,path);shrubs(hedge,north,rng);for(const [a,b]of [[4.16,20.08],[25.28,31.95]])shrubs(hedge,[east(2.29,a),east(2.29,b)],rng);K.addParts(engine,prefix,{stone,
soil:earth,hedge},{stone:['#c2bead',24],soil:['#766855',38],hedge:['#526442',33]},M.identity(),183);}
Y.ScienceTeachingEastPlanting={emit,stoneKey,footprints};}
{const square='way/1192032410',entrance='survey/yingjie-south-entrance',door=[322.82405,288.16866];function extend(graph){if(!graph||graph.edges.some(e=>e.source===
entrance))return graph;const south=graph.edges.find(e=>e.source==='way/1192032425'),north=graph.edges.find(e=>e.source==='way/1192032426');if(!south||!north)return graph;
const polygon=Y.CAMPUS.features.find(f=>f.properties.id===square)?.geometry.coordinates[0];if(!polygon)return graph;const touches=id=>polygon.some(p=>Math.hypot(
p[0]-graph.nodes[id].p[0],p[1]-graph.nodes[id].p[1])<.02);const a=[south.a,south.b].find(touches),b=[north.a,north.b].find(touches);if(a==null||b==null||a===b)return graph;
const foot=b===north.a?north.b:north.a,nodes=graph.nodes.slice(),edges=graph.edges.slice(),doorId=nodes.length;nodes.push({id:doorId,p:door.slice(),links:[]});
const link=(from,to,source,name)=>{const points=[nodes[from].p,nodes[to].p],length=Math.hypot(points[1][0]-points[0][0],points[1][1]-points[0][1]),edge=edges.length;
edges.push({id:edge,a:from,b:to,points,w:1.8,kind:'footway',name,source,length});for(const [i,j]of [[from,to],[to,from]])nodes[i]={...nodes[i],links:[...nodes[i].links,
{to:j,edge,cost:length}]};};link(a,b,square,'英杰南广场');link(foot,doorId,entrance,'英杰南门前庭');return {...graph,nodes,edges};}
function emit(engine,graph){for(const e of graph?.edges||[])if(e.source===square||e.source===entrance)engine.add('route-'+e.id,Y.Landscape42.warp(G.ribbon(e.points,
e.w,.32)),M.identity(),'#3a9a7d',[17,950000+e.id,0,0]);}
Y.YingjiePlazaRoute={extend,emit,square,entrance,door};}
{const origin=[233.323,268.448],angle=-Math.PI/2+Math.atan2(.359,6.573),frame=M.transform([origin[0],0,origin[1]],[1,1,1],angle);const prefix='s15-west-north-',
half=4.55,door=.24,landing=2.57,rise=.16,going=.34,count=5,point=(u,v)=>{const p=M.apply(frame,[u,0,v,1]);return [p[0],p[2]];};const toe=landing+(count-1)*going,
walkArea={pickId:15,ring:[[-half,door],[-half,toe],[half,toe],[half,door],[-half,door]].map(([u,v])=>point(u,v))};const part=key=>key===prefix+'stair'?'solid':
key===prefix+'apron'?'apron':(key===prefix+'piers'||key===prefix+'doors')?'wall':null;const approach='way/993418137',sideNode=[231.957,271.613],same=(a,b)=>Math.hypot(
a[0]-b[0],a[1]-b[1])<.002,outerCorner=point(5.65,5.10),frontTurn=point(0,5.10);function route(edge,prior=edge.points){if(edge.source!==approach)return null;
const points=prior.slice(),nodes=[];for(const [id,original,first]of [[edge.a,edge.points[0],true],[edge.b,edge.points.at(-1),false]]){const side=same(original,
sideNode);if(!side&&!same(original,origin))continue;const target=side?outerCorner:frontTurn,other=first?edge.points.at(-1):edge.points[0],tail=side&&other[1]>
290?[point(6.35,1.65),point(6.25,3.64),target]:[target];if(first)points.splice(0,1,...tail.reverse());else points.splice(-1,1,...tail);nodes.push([id,target]);}
return nodes.length?{points,nodes}:null;}
function guide(edge,oldStrip){const oldPath=Y.ScienceOneForecourt?.passage(edge)?.points||edge.points,changed=route(edge,oldPath);if(!changed)return null;const strip=
G.ribbon(changed.points,1.8,.32),corners=[0,1,1,0,1,0],key=(p,vertex)=>p[0]+','+p[1]+','+[0,0,1,0,1,1][vertex%6],preserved=new Map();if(oldStrip)for(let i=0;i<
oldStrip.v.length;i+=8){const vertex=i/8,q=oldPath[Math.floor(vertex/6)+corners[vertex%6]];if(q[1]>285)preserved.set(key(q,vertex),oldStrip.v.slice(i,i+8));}
for(let i=0;i<strip.v.length;i+=8){const vertex=i/8,q=changed.points[Math.floor(vertex/6)+corners[vertex%6]],old=preserved.get(key(q,vertex));if(old){for(let j=
0;j<8;j++)strip.v[i+j]=old[j];continue;}
const x=strip.v[i],z=strip.v[i+2],dx=x-origin[0],dz=z-origin[1],u=frame[0]*dx+frame[2]*dz,v=frame[8]*dx+frame[10]*dz,tr=Math.min(1,Math.max(0,Math.abs(u)-7.12,v-
6.2,1.4-v)/2),terrain=Y.CampusTerrain;strip.v[i+1]=(.15+(terrain?.ready?terrain.objectHeight(15,x,z)-terrain.height(x,z):0))*(1-tr)+.32*tr;}
return strip;}
function emit(engine){const partMap=new Map(),get=K.meshMap(['apron','stair']),box=(n,l,r,b,t,bk,fr)=>{let g=partMap.get(n);if(!g){g=new G.Geometry();partMap.set(
n,g);}K.unitBox(g,l,r,b,t,bk,fr);};const apron=get('apron'),stair=get('stair');partMap.set('apron',apron);partMap.set('stair',stair);const nx=18,nz=6,l=-7.12,r=
7.12,back=1.4,front=6.2,flat=(g,a,b,c,d,y)=>g.quad([a,y,c],[a,y,d],[b,y,d],[b,y,c]);flat(apron,l,r,back,front,.102);for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
const a=l+(r-l)*i/nx,b=l+(r-l)*(i+1)/nx,c=back+(front-back)*j/nz,d=back+(front-back)*(j+1)/nz;flat(apron,a+.006,b-.006,c+.006,d-.006,.112);}
const tread=(bk,fr,y,lo)=>{stair.quad([-half,y,bk],[-half,y,fr],[half,y,fr],[half,y,bk]);stair.quad([-half,lo,fr],[half,lo,fr],[half,y,fr],[-half,y,fr]);for(
const x of [-half,half]){const face=[[x,-.1,bk],[x,-.1,fr],[x,y,fr],[x,y,bk]];if(x>0)face.reverse();stair.quad(...face);}};for(let i=0;i<count;i++){const fr=
landing+i*going,y=(count-i)*rise;tread(i===0?door:fr-going,fr,y,i===count-1?-.1:y-rise);}
box('soffit',-5.99,5.99,3.80,3.93,-.48,3.27);box('facing',-6.09,6.09,3.93,4.30,-.44,3.36);box('rim',-6.10,6.10,4.27,4.34,-.47,3.38);box('facing',-5.98,5.98,4.34,
4.90,-.42,3.23);box('rim',-6.01,6.01,4.88,4.94,-.44,3.26);for(let i=1;i<16;i++){const x=-5.98+11.96*i/16;box('joints',x-.011,x+.011,4.345,4.88,3.23,3.239);}
for(const u of [-2.93,2.93])box('piers',u-.33,u+.33,count*rise,3.80,1.77,2.44);box('doors',-4.54,4.54,count*rise,3.80,door-.05,door);for(const s of [-1,1]){
const x=s*2.26;box('piers',x-.23,x+.23,count*rise,3.80,door,door+.22);}
for(const u of [-4.50,-3.36,-1.99,-.99,0,.99,1.99,3.36,4.50])box('frames',u-.036,u+.036,count*rise,3.32,door,door+.047);box('frames',-4.54,4.54,2.89,2.97,door,
door+.052);box('frames',-4.54,4.54,3.29,3.36,door,door+.052);box('soffit',-4.54,4.54,3.36,3.8,door-.03,door+.045);K.addParts(engine,prefix,partMap,{apron:[
'#b6b7b1',24],stair:['#a5a4a0',24],piers:['#c8c5b8',24],soffit:['#adafa6',24],facing:['#bdc2c2',29],rim:['#d0d3cf',29],joints:['#8c9090',29],doors:['#475858',28],
frames:['#90918b',29]},frame,15,[0,.54]);}
Y.ScienceOneWestFront={emit,part,walkArea,route,guide};}
{const owner=138,ox=182.329,oz=572.683,angle=Math.atan2(.989,19.677),{c,s,world,local,mat}=K.yawFrame([ox,oz],angle),roof=19.72,front=26.48;const door=[67.40,
70.60,0,2.54],northBay=[1.8,4.2,0,2.45],northWindows=[],southTerrace=82.5,upperDoor=[92.85,96.15,4.41,7.25],mainEnd=98.283;const podiumFace=25.21,podiumNorth=
55.5,podiumTop=4.96,frontTread=3.05,terraceColor=[131/255,147/255,166/255];for(const [mid,w]of [[17.9,1.0],[12.25,1.65],[8.35,1.65],[4.55,1.65]])for(const [lo,
hi]of [[4.65,6.35],[7.72,9.39]])northWindows.push([mid-w/2,mid+w/2,lo,hi]);const stairTrips=[-1,1].map(dir=>{const toe=69+dir*8.5;return {dir,toe,landing:toe+
dir*(18*.32+.42)};});const mainKeys=new Set(['043-flat-roof-long-main','043-north-end-box','043-south-step-box']),standKeys=new Set([
'043-north-low-stand-closure','043-east-central-terrace-box','043-terrace-front-wall-box']);const keys=new Set([...mainKeys,...standKeys,'043-east-upper-box',
'043-east-seating-box','043-east-under-stands-box']);function warpRow(row,key){let scale=1,start=0,dest=0;if(key==='043-east-seating-box'&&Math.hypot(row[8],row[
10])>2){const center=local(row[12],row[14])[0],w=Math.hypot(row[0],row[2]);if(center<16.5){const extra=center-w/2-15.2;row[0]*=1+extra/w;row[2]*=1+extra/w;row[
12]-=extra*c/2;row[14]+=extra*s/2;}}
if(mainKeys.has(key))scale=roof/15.2;else if(key==='043-east-upper-box')dest=roof-15.2;else if(key==='043-east-under-stands-box')dest=front-19.73;else {start=
15.2;dest=roof;scale=(front-roof)/(19.73-15.2);}
const rigid=key==='043-east-seating-box'&&Math.hypot(row[8],row[10])<2||key==='043-east-central-terrace-box'&&Math.hypot(row[0],row[2])<1;for(const j of [0,4,8,
12]){if(j!==12&&rigid)continue;const u=j===12?local(row[12],row[14])[0]:row[j]*c-row[j+2]*s,delta=(scale-1)*u+(j===12?dest-scale*start:0);row[j]+=delta*c;row[j+
2]-=delta*s;}}
const subtractRect=(a,b)=>{const l=Math.max(a[0],b[0]),r=Math.min(a[1],b[1]),lo=Math.max(a[2],b[2]),hi=Math.min(a[3],b[3]);if(r<=l||hi<=lo)return [a];return [[a[
0],l,a[2],a[3]],[r,a[1],a[2],a[3]],[l,r,a[2],lo],[l,r,hi,a[3]]].filter(q=>q[1]-q[0]>.0001&&q[3]-q[2]>.0001);};function openPanel(row,north,frontFace=false){
const [u,v]=local(row[12],row[14]),center=north?u:v,w=Math.hypot(row[0],row[2]),h=row[5],rect=[center-w/2,center+w/2,row[13]-h/2,row[13]+h/2],upperBay=[
upperDoor[0],mainEnd,upperDoor[2],upperDoor[3]];let panels=[rect];for(const cut of north?northWindows:frontFace?[door,northBay]:[door,upperBay])panels=panels.flatMap(
q=>subtractRect(q,cut));return panels.map(([l,r,lo,hi])=>{const copy=row.slice(),d=(l+r)/2-center;copy[12]+=d*(north?c:s);copy[14]+=d*(north?-s:c);copy[0]*=(r-l)/
w;copy[2]*=(r-l)/w;copy[5]=hi-lo;copy[13]=(lo+hi)/2;return copy;});}
function fit(key,rows,spatial,geometry){if(!keys.has(key))return null;const out=[];for(let i=0;i<rows.length;i+=28){const row=rows.slice(i,i+28);if(row[21]!==
owner)throw Error('Unexpected owner of '+key);warpRow(row,key);if(key==='043-east-seating-box'){const v=local(row[12],row[14])[1],length=Math.hypot(row[8],row[
10]);if(length<2){if(v+length/2<podiumNorth&&!stairTrips.some(({landing})=>Math.abs(v-landing)<.96))out.push(...row);}else {const sections=Math.abs(row[13]+row[
5]/2-frontTread)<.002?[[0,door[0]],[door[0],door[1]],[door[1],southTerrace],[southTerrace,131.8]]:[[0,southTerrace],[southTerrace,131.8]];for(const [start,end]of sections){
const part=row.slice(),d=(start+end)/2-v;part[12]+=s*d;part[14]+=c*d;part[8]*=(end-start)/length;part[10]*=(end-start)/length;if(start===southTerrace)part.set(
terraceColor,16);out.push(...part);}}
continue;}
if(key==='043-east-central-terrace-box'||key==='043-terrace-front-wall-box'){row[12]+=14*s;row[14]+=14*c;if(key==='043-terrace-front-wall-box'){const w=
podiumFace-roof,[x,z]=world((podiumFace+roof)/2,69);row[0]=w*c;row[2]=-w*s;row[5]=podiumTop-frontTread;row[12]=x;row[13]=(podiumTop+frontTread)/2;row[14]=z;row.set(
terraceColor,16);}else {if(Math.abs(row[5]-.24)<.001)continue;if(Math.abs(row[5]-.18)>.001){row[12]-=.84*c;row[14]+=.84*s;}}}
if(key==='043-north-end-box'||key==='043-east-upper-box'||key==='043-east-under-stands-box')for(const part of openPanel(row,key==='043-north-end-box',key===
'043-east-under-stands-box'))out.push(...part);else out.push(...row);if(key==='043-east-under-stands-box'){const v=local(row[12],row[14])[1],w=Math.hypot(row[0],
row[2]),end=Math.min(33.517,v+w/2),start=Math.max(0,v-w/2);if(end-start>.01){const next=row.slice(),d=98.283+(start+end)/2-v;next[12]+=s*d;next[14]+=c*d;next[0]*=
(end-start)/w;next[2]*=(end-start)/w;out.push(...next);}}}
if(key==='043-east-upper-box'){const [,jamb,sill,head]=upperDoor,[x,z]=world(roof-.055,(jamb+mainEnd)/2);out.push(...M.transform([x,(sill+head)/2,z],[mainEnd-
jamb,head-sill,.11],angle+Math.PI/2),...M.color('#dddcd0'),1,24,owner,0,0,0,0,1,1);}
const data=new Float32Array(out);return {data,geometry,spatial:Y.Visibility.prepare(data,geometry),count:data.length/28};}
const entranceRing=[[9.35,1.7],[19.60,1.7],[19.60,67.40],[26.47,67.40],[26.47,70.60],[19.60,70.60],[19.60,115.3],[9.35,115.3],[9.35,1.7]];const walkArea={pickId:
owner,ring:entranceRing.map(([x,z])=>world(x,z))},prefix='wusi-hall-',apronKey='site-walk-wusi-stand-apron';function courtPart(key,row,i=0){if(key===
'043-terrace-front-wall-box')return 'solid';if(key==='043-east-seating-box'){const length=Math.hypot(row[i+8],row[i+10]);if(row[i+5]>.33&&row[i+5]<.35&&length>2)return Math.abs(
length-(door[1]-door[0]))<.002?'deck':'apron';return row[i+5]>.4?'wall':null;}
if(key===prefix+'running-floor')return 'deck';if(key===prefix+'treads'||key===prefix+'south-aisle')return 'apron';return key===prefix+'walls'||key===prefix+
'stair-guards'?'wall':null;}
const edge=[[214.509,561.368],[222.374,705.868]].map(p=>local(...p)),trackEdge=v=>edge[0][0]+(v-edge[0][1])*(edge[1][0]-edge[0][0])/(edge[1][1]-edge[0][1]);
const apronRim=[[front,0],[trackEdge(0),0],[trackEdge(131.8),131.8],[front,131.8]].map(([u,v])=>world(u,v));const apronCut={cutPolygons:[apronRim],bounds:[...[0,
1].map(i=>Math.min(...apronRim.map(p=>p[i]))),...[0,1].map(i=>Math.max(...apronRim.map(p=>p[i])))]};function apron(height,ground=()=>-Infinity){const g=new G.Geometry(
);for(let z=0;z<131.80;){const next=Math.min(131.80,z+4),corners=v=>[[front,0],[front+2,2/(trackEdge(v)-front)],[trackEdge(v),1]].map(([x,t])=>{const [wx,wz]=
world(x,v),inner=height(owner,wx,wz)+.15,outer=height(248,wx,wz)+.15;return [wx,Math.max(inner+(outer-inner)*t,ground(wx,wz)+.025),wz];});const a=corners(z),b=
corners(next);for(let j=0;j<2;j++)g.quad(a[j],b[j],b[j+1],a[j+1]);z=next;}
return g;}
function emit(engine){const style={'walls':['#d8d6c9',24],'running-floor':['#b86c60',11],'lane-mark':['#ece4d5',24],'lining':['#cecec0',24],'metal':['#565e58',
29],'north-glass':['#536a6b',5],'treads':['#c8c6b7',24],'south-aisle':['#8393a6',24],'stair-guards':['#83877d',29]};const groups=new Map(),mesh=k=>{if(!groups.has(
k))groups.set(k,new G.Geometry());return groups.get(k);},horizontal=(k,l,r,a,b,y,up=true)=>{const p=[[l,y,a],[l,y,b],[r,y,b],[r,y,a]];mesh(k).quad(...(up?p:p.reverse(
)));};const cubeV=G.box().v,box=(k,x,y,z,w,h,d)=>{const g=mesh(k),m=M.transform([x,y,z],[w,h,d],0);for(let i=0;i<cubeV.length;i+=24)g.tri(...[0,8,16].map(j=>M.apply(
m,[...cubeV.slice(i+j,i+j+3),1]).slice(0,3)));};const wallU=(x,a,b,h=3.1)=>box('walls',x,h/2,(a+b)/2,.14,h,b-a),wallV=(v,l,r,h=3.1)=>box('walls',(l+r)/2,h/2,v,r-
l,h,.14);horizontal('running-floor',9.22,19.77,1.55,115.45,.15);horizontal('running-floor',19.77,front+.025,door[0],door[1],.15);horizontal('lining',9.22,19.77,
1.55,115.45,3.13,false);horizontal('lining',19.77,front,door[0],door[1],2.66,false);wallU(9.25,1.55,115.45);wallU(19.68,1.55,door[0]);wallU(19.68,door[1],115.45);
wallV(1.63,9.25,19.68);wallV(115.36,9.25,19.68);for(const v of [door[0]-.075,door[1]+.075])wallV(v,19.68,front,frontTread-.34);for(const [a,b]of [[0,door[0]],[
door[1],131.8]])wallU(front-.34,a,b,frontTread-.34);wallV(.07,roof,front);wallV(131.73,roof,front);box('north-glass',front-.13,1.225,3,.06,2.45,2.4);for(const v of [
1.80,3,4.20])box('metal',front-.07,1.225,v,.07,2.45,.055);box('metal',front-.07,2.43,3,.07,.06,2.45);for(let lane=0;lane<=6;lane++){const x=10.80+1.22*lane;
horizontal('lane-mark',x-.023,x+.023,3.55,113.55,.153);}
for(const z of [3.55,113.55])horizontal('lane-mark',10.78,18.14,z-.025,z+.025,.154);for(const v of [door[0]+.035,door[1]-.035])box('metal',front-.08,1.35,v,.15,
2.4,.065);box('metal',front-.08,2.51,69,.15,.065,door[1]-door[0]);for(let v=door[0]+.1;v<door[1];v+=.15)box('metal',front+.04,2.75,v,.04,.35,.025);for(const [l,
r,lo,hi]of northWindows){const x=(l+r)/2,y=(hi+lo)/2;box('north-glass',x,y,.16,r-l,hi-lo,.045);for(const u of [l,x,r])box('metal',u,y,.07,.047,hi-lo,.09);for(
const h of [lo,hi])box('metal',x,h,.07,r-l,.047,.09);}
const [left,right,sill,head]=upperDoor,mid=(left+right)/2;box('north-glass',roof-.12,(sill+head)/2,mid,.05,head-sill,right-left);box('walls',roof-.20,(sill+head)/
2,mid,.07,head-sill,right-left);for(const v of [left,mid,right])box('metal',roof-.04,(sill+head)/2,v,.10,head-sill,.065);for(const h of [head-.42,head])box(
'metal',roof-.04,h,mid,.10,.065,right-left);for(let v=left+.14;v<right;v+=.15)box('metal',roof-.04,head-.21,v,.07,.35,.025);const aisle=(landing,k='treads')=>{
const w=(front-roof)/(19.73-15.2);for(let i=0;i<4;i++){const inner=roof+(19.25-i*.78-.395-15.2)*w;box(k,inner+.25,3.05+i*.34+.085,landing,.50,.17,1.26);}};aisle(
mid,'south-aisle');const guardU=front-.19;for(const [gs,ge]of [[stairTrips[0].landing+.70,stairTrips[1].landing-.70],[stairTrips[1].landing+.70,131.73]]){for(
const h of [.48,.90])box('stair-guards',guardU,3.05+h,(gs+ge)/2,.045,.045,ge-gs);const bays=Math.ceil((ge-gs)/2.1);for(let i=0;i<=bays;i++)box('stair-guards',
guardU,3.50,gs+(ge-gs)*i/bays,.05,.90,.05);}
for(const {dir,toe,landing}of stairTrips){const w=1.28,depth=.32,steps=18,rise=(3.05-.15)/steps;for(let j=0;j<steps;j++){const z=toe+dir*(j+.5)*depth,y=.15+(j+1)*
rise;box('treads',front+w/2,y/2,z,w,y,depth);}
box('treads',front+.52,3.05-.075,landing,1.52,.15,.84);aisle(landing);const hand=mesh('stair-guards'),x=front+w-.025,guard=(z,y)=>[x,y,z];for(const h of [.50,
.94]){const a=.15+rise+h,b=3.05+h,end=toe+dir*steps*depth,p=[guard(toe,a),guard(end,b),guard(end,b+.047),guard(toe,a+.047)];hand.quad(...p);hand.quad(...p.reverse(
));}
for(let j=0;j<=steps;j+=3){const y=.15+Math.max(j,1)*rise;box('stair-guards',x,y+.47,toe+dir*j*depth,.046,.94,.046);}}
K.addParts(engine,prefix,groups,style,mat(),owner);engine.add(apronKey,apron(()=>0),M.identity(),'#819285',[11,owner,0,0]);}
Y.WusiRunningHall={fit,handles:key=>keys.has(key),emit,courtPart,walkArea,apronKey,apronCut,apron,world,local,trackEdge,podiumFace};}
{const src='way/993418137',spur='way/993418138',fork=[234.314,313.173],prefix='site-walk-science-one-',frame=Y.Science1WestEntry15?.frame();if(frame){const point=
(u,v)=>{const [x,,z]=frame.world(u,0,v);return [x,z];},local=p=>{const [u,,v]=frame.local([p[0],0,p[1]]);return [u,v];};const half=7.04,back=1.3,front=6.36,ring=
[[-half,back],[half,back],[half,front],[-half,front]].map(([u,v])=>point(u,v)),xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);const cut={bounds:[Math.min(...xs),Math.min(
...zs),Math.max(...xs),Math.max(...zs)],cutPolygons:[ring]},firstNose=1.95,going=.32,rise=.088;const treadMatrix=i=>{const h=.54-i*rise;return M.transform(frame.world(
0,h/2,firstNose+(i-.5)*going-.005),[12,h,going+.01],frame.r);};const stairFlight={toe:firstNose+4*going,apronLevel:.54-5*rise,handles:key=>key===
's15-west-step-1'||key==='s15-west-step-2',fit(key,rows,bounds,g){if(!this.handles(key))return null;if(rows.length!==28||rows[21]!==15)throw Error(
'Review Science One stair registration');const data=new Float32Array(rows);data.set(treadMatrix(Number(key.at(-1))));return {data,spatial:Y.Visibility.prepare(
data,g),geometry:g,count:1};},emit(engine){const box=G.box();for(const i of [3,4])engine.add('s15-west-step-'+i,box,treadMatrix(i),'#c8c9c1',[24,15,0,0]);}};
const turn=stairFlight.toe+1.10,joint=point(local(fork)[0],turn);const adjacent=e=>(e.source===src||e.source===spur)&&[0,e.points.length-1].some(i=>Math.hypot(e.points[
i][0]-fork[0],e.points[i][1]-fork[1])<.01);function passage(e){if(!adjacent(e))return null;const start=e.points[0],atStart=Math.hypot(start[0]-fork[0],start[1]-
fork[1])<.01,far=atStart?e.points.at(-1):start,points=[joint];if(e.source===src){const [u,v]=local(far),[u0,v0]=local(fork),s=Math.sign(u),station=a=>point(a,v0+
(v-v0)*(a-u0)/(u-u0));points.push(point(6.05*s,turn),point(6.59*s,turn-.47),point(6.62*s,turn-1.24),station(6.80*s),station(10.5*s));}else {const [u,v]=local(
far),[a,b]=local(joint);points.push(point(a+(u-a)*(7.1-b)/(v-b),7.1),point(a+(u-a)*(10.0-b)/(v-b),10));}
points.push(far);if(!atStart)points.reverse();return {points,jointNode:atStart?e.a:e.b};}
function offset(u,v,terrain){const blend=Math.max(0,Math.min(1,(5.60-v)/1.3,(half-Math.abs(u))/.72,(v-back)/1.2)),[x,z]=point(u,v),sill=terrain?.ready?
stairFlight.apronLevel+terrain.objectHeight(15,x,z)-terrain.height(x,z):stairFlight.apronLevel;return .12+(sill-.12)*blend;}
function emit(engine){const groups=Array.from({length:3},()=>new G.Geometry()),bed=new G.Geometry(),vertex=(u,v,drop=0)=>{const [x,z]=point(u,v);return [x,
offset(u,v,engine.terrain||Y.CampusTerrain)+drop,z];};const columns=18,rows=7,w=2*half/columns,h=(front-back)/rows,quad=(g,u,v,x,z,drop)=>g.quad(vertex(u,v,drop),
vertex(u,z,drop),vertex(x,z,drop),vertex(x,v,drop));for(let col=0;col<columns;col++)for(let row=0;row<rows;row++){const x=-half+col*w,z=back+row*h;quad(bed,x,z,
x+w,z+h,-.009);quad(groups[(col+Math.floor(row/2)+col*row)%3],x+.005,z+.005,x+w-.005,z+h-.005,0);}
engine.add(prefix+'bedding',bed,M.identity(),'#8c9089',[10,15,0,.6]);for(const [i,g]of groups.entries())engine.add(prefix+'flags-'+i,g,M.identity(),['#b9bab4',
'#bfc0b9','#b6b8b0'][i],[24,15,0,.78]);}
function guide(e){const path=passage(e);if(!path)return null;const g=G.ribbon(path.points,1.8,.32),corners=[0,1,1,0,1,0];for(let i=0;i<g.v.length;i+=8){const vertex=
i/8,centre=path.points[Math.floor(vertex/6)+corners[vertex%6]],[along,out]=local(centre),near=Math.max(0,Math.min(1,(9.6-Math.abs(along))/2.75,(Math.abs(along)-
4.4)/1.55,(5.5-out)/1.8)),ws=1-.64*near;g.v[i]=centre[0]+(g.v[i]-centre[0])*ws;g.v[i+2]=centre[1]+(g.v[i+2]-centre[1])*ws;const [u,v]=local([g.v[i],g.v[i+2]]),
margin=Math.max(Math.abs(u)-half,v-front,back-v,0),blend=Math.min(1,margin/2.5);g.v[i+1]=(offset(u,v,Y.CampusTerrain)+.035)*(1-blend)+.32*blend;}
return g;}
Y.ScienceOneForecourt={stairFlight,emit,cut,adjacent,passage,guide,prefix,joint};}}
{const owner=26,origin=[404.419627,316.977181],s=.048203398,c=.998837535,prefix='science2-entry299-',half=3.88,toe=.92,outer=4.9,join=2.5,shift=.120,sill=.195,
upper=.15+sill+shift,rise=.136,shellKey='science2-continuous-step-body';const point=(x,z)=>[origin[0]+c*x+s*z,origin[1]-s*x+c*z],along=p=>[(p[0]-origin[0])*c-(p[
1]-origin[1])*s,(p[0]-origin[0])*s+(p[1]-origin[1])*c];const plan=[point(-half,0),point(half,0),point(half,outer),point(-half,outer)],cut={cutPolygons:[plan],
bounds:[Math.min(...plan.map(p=>p[0])),Math.min(...plan.map(p=>p[1])),Math.max(...plan.map(p=>p[0])),Math.max(...plan.map(p=>p[1]))]};const ring=[point(-3.73,-
1.69),point(3.73,-1.69),point(3.73,0),point(half,0),point(half,outer),point(-half,outer),point(-half,0),point(-3.73,0)];ring.push(ring[0]);const walkArea={
pickId:owner,ring};function fitFrame(key,r,i){if(r[i+21]!==owner||!key.startsWith(prefix))return false;const part=key.slice(prefix.length),loc=along([r[i+12],r[
i+14]]),side=Math.sign(loc[0]),nudge=dx=>{r[i+12]+=c*dx;r[i+14]-=s*dx;},widen=w=>{const f=w/Math.hypot(r[i],r[i+2]);r[i]*=f;r[i+2]*=f;};if(part==='jamb'){nudge(
side*.48);return true;}if(part==='soffit'){widen(7.66);return true;}if(part==='floor'){widen(7.66);r[i+5]+=shift;r[i+13]+=shift/2;return true;}
if(part==='rear-side'){widen(.83);nudge(side*.23);}if(part==='coffer-cross'){widen(7.36);return true;}if(part==='coffer-long'){nudge(loc[0]*(7.36/6.4-1));return true;
}
if(['leaf-glass','fixed-glass','bronze-vertical','rear-side'].includes(part)){r[i+5]-=shift;r[i+13]+=shift/2;return true;}
if(part==='bronze-horizontal'&&r[i+13]<.75){r[i+13]+=shift;return true;}
return false;}
function fitShell(key,rows,geometry){if(key!==shellKey)return null;if(rows.length!==28||rows[21]!==owner)throw Error('Review Science Two facade registration');
const v=new Float32Array(geometry.v),m=rows,affected=[];for(let j=0;j<v.length;j+=8){const p=M.apply(m,[v[j],v[j+1],v[j+2],1]),[x,z]=along([p[0],p[2]]);if(Math.abs(
Math.abs(x)-3.25)<=.002&&z>=-.545&&z<=-.519&&v[j+1]<=4.401)affected.push(j);}
if(!affected.length)throw Error('Missing the two original masonry reveals');for(const j of affected){const p=M.apply(m,[v[j],v[j+1],v[j+2],1]),[x]=along([p[0],p[
2]]),dx=Math.sign(x)*.48;v[j]+=dx;v[j+2]-=dx*.001025;}
const g={v};return {geometry:g,data:rows,count:1,spatial:Y.Visibility.prepare(rows,g)};}
const apron='site-walk-science2-apron',strip='site-walk-science2-brick-strip',stairs='science2-south-treads';const courtPart=(key,which)=>which!==owner?null:[
prefix+'floor',stairs,apron,strip].includes(key)?'deck':[prefix+'leaf-glass',prefix+'fixed-glass',prefix+'jamb',prefix+'rear-side'].includes(key)?'wall':null;
const [ax,az]=along([408.128,358.752]),[bx,bz]=along([405.711,316.382]),slope=(ax-bx)/(az-bz),roadHalf=.85*Math.hypot(1,slope);const roadEdges=z=>{const x=bx+
slope*(z-bz);return [x-roadHalf,x+roadHalf];};function emit(engine){const identity=M.transform([0,0,0]),yaw=Math.atan2(s,c),matrix=M.transform([origin[0],0,
origin[1]],[1,1,1],yaw),add=(key,g,m,color,mat)=>engine.add(key,g,m,color,[mat,owner,0,0]);const stair=new G.Geometry(),ends=[0,.22,.57,toe];for(let i=0;i<3;i++){
const a=ends[i],b=ends[i+1],h=upper-i*rise,base=upper-3*rise-.18,tl=[-half,h,a],tr=[half,h,a],bl=[-half,h,b],br=[half,h,b];stair.quad(tl,bl,br,tr);stair.quad([-
half,base,b],[half,base,b],br,bl);stair.quad([-half,base,a],[-half,base,b],bl,tl);stair.quad([half,base,b],[half,base,a],tr,br);if(i===0)for(const [l,r]of [[-
half,-3.83],[3.83,half]])stair.quad([r,base,a],[l,base,a],[l,h,a],[r,h,a]);}
stair.quad([-3.83,upper-.001,-.001],[-3.83,upper-.001,.001],[3.83,upper-.001,.001],[3.83,upper-.001,-.001]);add(stairs,stair,matrix,'#aaa69d',10);const pavers=
new G.Geometry(),brick=new G.Geometry(),zs=[toe-.001,toe+.22,1.65,join,outer];for(let j=0;j<zs.length-1;j++){const row=(z,col)=>{const [l,r]=roadEdges(z),at=[-
half,l,r,half][col],w=Math.min(1,Math.max(0,(z-(toe+.22))/(join-(toe+.22))));return [at,.02+.10*w,z];};for(let k=0;k<3;k++){const shape=j===0?brick:pavers,verts=
[[zs[j],k],[zs[j+1],k],[zs[j+1],k+1],[zs[j],k+1]].map(([z,col])=>{const [x,y]=row(z,col),p=point(x,z);return [p[0],k===1?y:.02,p[1]];}),uv=vertices=>vertices.map(
v=>{const [x,z]=along([v[0],v[2]]),sz=j===0?.11:.22;return [x*.60/sz,(z-toe)*.30/sz];});const uvs=uv(verts);shape.tri(verts[0],verts[1],verts[2],uvs.slice(0,3));
shape.tri(verts[0],verts[2],verts[3],[uvs[0],uvs[2],uvs[3]]);}
if(j>0)for(const k of [1,2]){const [a,b]=zs.slice(j,j+2).map(z=>{const [x,h]=row(z,k),p=point(x,z);return [p[0],h,p[1]];}),l=[a[0],.02,a[2]],r=[b[0],.02,b[2]];
if(k===2){if(a[1]>.02)pavers.tri(l,a,b);if(b[1]>.02)pavers.tri(l,b,r);}else {if(a[1]>.02)pavers.tri(l,b,a);if(b[1]>.02)pavers.tri(l,r,b);}}}
add(apron,pavers,identity,'#afb0a6',55);add(strip,brick,identity,'#95695a',55);const cube=G.box(),box=(key,x,y,z,w,h,d,color,mat)=>{const p=point(x,z);add(key,
cube,M.transform([p[0],y,p[1]],[w,h,d],yaw),color,mat);};for(const side of [-1,1]){const x=side*3.36,w=side<0?.62:.65,h=.378,gap=.012,top=3.40;for(let j=0;j<(
side<0?4:5);j++)box('science2-south-plaques',x,top-h/2-j*(h+gap),-1.694,w,h,.032,'#a08455',29);}}
Y.ScienceTwoSouthPorch={emit,fitFrame,fitShell,shellKey,point,walkArea,cut,courtPart};}
{const owner=294,origin=[170.86269772,-354.35745923],yaw=-Math.atan2(28.702,3.775),{world:point}=K.yawFrame(origin,yaw);const half=3.28,cheek=.61,wing=4.59,top=
.72,flag=.052,rise=(top-flag)/3,landing=3.37,mid=3.78,toe=4.19,end=7.12;const base='085-porch-base-box',left='085-porch-stair-cheeks-085-stair-cheek-left',right=
'085-porch-stair-cheeks-085-stair-cheek-right',names='085-porch-names-plane';const handles=key=>key===base||key===left||key===right||key===names;const collisionPart=
key=>key===base?'stair':(key===left||key===right||key==='085-porch-column-cyl12_1'||key==='085-porch-door-box')?'wall':null;function section(g,l,r,z0,z1,h0,h1,
bottom,back=true){g.quad([l,h0,z0],[l,h1,z1],[r,h1,z1],[r,h0,z0]);g.quad([l,bottom,z1],[r,bottom,z1],[r,h1,z1],[l,h1,z1]);if(back)g.quad([r,bottom,z0],[l,bottom,
z0],[l,h0,z0],[r,h0,z0]);g.quad([l,bottom,z0],[l,bottom,z1],[l,h1,z1],[l,h0,z0]);g.quad([r,bottom,z1],[r,bottom,z0],[r,h0,z0],[r,h1,z1]);}
function bed(){const g=new G.Geometry();section(g,-wing+.065,wing-.065,-.10,landing-.065,.51,.51,0);section(g,-wing,wing,-.10,landing,top,top,.51);section(g,-
half,half,landing,mid,flag+2*rise,flag+2*rise,0,false);section(g,-half,half,mid,toe,flag+rise,flag+rise,0,false);const rows=[toe,4.52,5.38,6.25,end],w=2*half;
for(let j=1;j<rows.length;j++){const a=rows[j-1],b=rows[j],xs=[-half],h=j===1?flag:flag-.014;for(let x=-half+w/5*(j%2?.5:1);x<half-.01;x+=w/5)xs.push(x);xs.push(
half);for(let i=1;i<xs.length;i++){const l=xs[i-1],r=xs[i],e=.004,lo=h-.004,rim=[[l,lo,a],[l,lo,b],[r,lo,b],[r,lo,a]],tile=[[l+e,h,a+e],[l+e,h,b-e],[r-e,h,b-e],
[r-e,h,a+e]];g.quad(...tile);for(let k=0;k<4;k++)g.quad(rim[k],rim[(k+1)%4],tile[(k+1)%4],tile[k]);}}
g.quad([-half,flag-.018,rows[1]],[half,flag-.018,rows[1]],[half,flag-.004,rows[1]],[-half,flag-.004,rows[1]]);for(const side of [-1,1]){const edge=[[half,.034],
[half+.15,.15],[half+.43,.15],[half+.43,0],[half,0]],face=z=>edge.map(([x,h])=>[side*x,h,z]),a=face(rows[1]),b=face(end);for(let i=0;i<4;i++){const q=[a[i],b[i],
b[i+1],a[i+1]];g.quad(...(side>0?q:q.reverse()));}
for(let i=1;i<a.length-1;i++){const near=[a[0],a[i],a[i+1]],far=[b[0],b[i+1],b[i]];g.tri(...(side>0?near:near.reverse()));g.tri(...(side>0?far:far.reverse()));}
}
for(const x of [-half,half]){const quad=[[x,0,toe],[x,0,rows[1]],[x,flag-.004,rows[1]],[x,flag-.004,toe]];g.quad(...(x<0?quad:quad.reverse()));}
g.quad([-half,0,end],[half,0,end],[half,flag-.018,end],[-half,flag-.018,end]);return g;}
const sideStone=side=>{const g=new G.Geometry(),l=side<0?-half-cheek:half;section(g,l,l+cheek,landing,4.52,top,.082,0);return g;};function fitPlaque(source,
geometry){const data=new Float32Array(source);for(let i=0;i<data.length;i+=28){if(data[i+21]!==owner||data[i+20]!==8||data[i+24]!==.625||data[i+26]!==.125)continue;
for(let k=i;k<i+3;k++)data[k]*=.75;data[i+13]+=.12;}
return {data,geometry,count:data.length/28,spatial:Y.Visibility.prepare(data,geometry)};}
function fit(key,source,geometry){if(key===names)return fitPlaque(source,geometry);if(!handles(key))return null;if(source[21]!==owner||source.length!==(key===
base?5:1)*28)throw Error('Review Philosophy porch source rows');const row=new Float32Array(source.subarray(0,28)),nativeY=row[13]-(key===base?row[5]/2:0);row.set(
M.transform([origin[0],nativeY,origin[1]],[1,1,1],yaw));const g=key===base?bed():sideStone(key===left?-1:1);g.v=new Float32Array(g.v);return {data:row,geometry:
g,count:1,spatial:Y.Visibility.prepare(row,g)};}
const approach=aspect=>{const narrow=aspect<.8,p=point(0,6.94),target=point(0,.45);return {p,yaw:Math.atan2(target[0]-p[0],p[1]-target[1]),pitch:narrow?.085:
.105};};Y.PhilosophyPorch={fit,handles,collisionPart,point,approach};}
{const roadKey='roads-pond-ground-cut-5',pathKey='footpaths-pond-ground-cut-6',sourceKeys=new Set([roadKey,pathKey]);const find=id=>Y.CAMPUS.features.find(f=>f.properties.pickId===
id),ribbon=f=>G.ribbon(f.geometry.coordinates,f.properties.width,.12);const lerp=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t],cross=(a,b,p)=>(b[0]-a[0])*(p[
1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);const quads=f=>G.ribbon((f.properties.modelPlan||f.geometry).coordinates,f.properties.width,.12).v.reduce((o,_,i,v)=>(i%48===0&&
o.push([0,8,16,40].map(j=>[v[i+j],v[i+j+2]])),o),[]);const half=K.polyHalf,outside=K.polyOutside,face=K.polyFace;const overlap=(a,b)=>[0,1].every(i=>Math.max(
...a.map(p=>p[i]))>Math.min(...b.map(p=>p[i]))+1e-8&&Math.max(...b.map(p=>p[i]))>Math.min(...a.map(p=>p[i]))+1e-8);const patch=(q,l,r,a=0,b=1)=>{const u=lerp(q[
0],q[1],a),v=lerp(q[3],q[2],a),x=lerp(q[0],q[1],b),z=lerp(q[3],q[2],b);return [lerp(u,v,l),lerp(x,z,l),lerp(x,z,r),lerp(u,v,r)];};const ids=new Map([[roadKey,[
64]],[pathKey,[740,741]]]),signatures=new Map();const triangleKey=(v,i)=>{const keys=[];for(let j=0;j<24;j+=8)keys.push(Math.fround(v[i+j])+','+Math.fround(v[i+
j+2]));return keys.sort().join('/');};function fit(key,data,g){const targets=ids.get(key);if(!targets)return null;let expected=signatures.get(key);if(!expected){
expected=new Set();for(const id of targets){const verts=ribbon(find(id)).v;for(let i=0;i<verts.length;i+=24)expected.add(triangleKey(verts,i));}signatures.set(
key,expected);}
const keep=new G.Geometry(),seen=new Set(),removedTriangles=[];for(let i=0;i<g.v.length;i+=24){const x=g.v[i],z=g.v[i+2];if(x>=-462&&x<=-438&&z>=-150&&z<=41){
const s=triangleKey(g.v,i);if(expected.has(s)){seen.add(s);removedTriangles.push(i/24);continue;}}for(let j=0;j<24;j++)keep.v.push(g.v[i+j]);}
if(seen.size!==expected.size||removedTriangles.length!==expected.size)throw Error('Review the mapped west road surface in '+key);return {geometry:keep,
removedTriangles,data,count:data.length/28,spatial:Y.Visibility.prepare(data,keep)};}
function emitBridge(engine){const [a,b]=find(741).geometry.coordinates,len=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/len,uz=(b[1]-a[1])/len,P=(s,y,t)=>[a[0]+
ux*s-uz*t,y,a[1]+uz*s+ux*t];const deck=new G.Geometry(),bed=new G.Geometry(),rail=new G.Geometry(),trim=new G.Geometry(),top=s=>.12+.07*Math.min(1,s/.72,(len-s)/
.72);const box=(g,s,e,lo,hi,t0,t1)=>{g.quad(P(s,lo,t1),P(e,lo,t1),P(e,hi,t1),P(s,hi,t1));g.quad(P(e,lo,t0),P(s,lo,t0),P(s,hi,t0),P(e,hi,t0));g.quad(P(s,lo,t0),P(
s,lo,t1),P(s,hi,t1),P(s,hi,t0));g.quad(P(e,lo,t1),P(e,lo,t0),P(e,hi,t0),P(e,hi,t1));g.quad(P(s,hi,t1),P(e,hi,t1),P(e,hi,t0),P(s,hi,t0));};const stations=[0,.72,
len-.72,len];for(let i=1;i<stations.length;i++){const s=stations[i-1],e=stations[i],l=top(s),r=top(e);deck.quad(P(s,l,1),P(e,r,1),P(e,r,-1),P(s,l,-1));bed.quad(
P(s,-.07,1),P(e,-.07,1),P(e,r,1),P(s,l,1));bed.quad(P(e,-.07,-1),P(s,-.07,-1),P(s,l,-1),P(e,r,-1));bed.quad(P(s,-.07,-1),P(e,-.07,-1),P(e,-.07,1),P(s,-.07,1));}
const end=.97,panel=(len-2*end)/3,base=.225;for(const side of [-1,1]){const near=side*.85,far=side*.99,t0=Math.min(near,far),t1=Math.max(near,far);box(bed,0,len,
.095,base,t0-.025,t1+.025);const profile=(x0,x1,h0,h1)=>{rail.quad(P(x0,base,t1),P(x1,base,t1),P(x1,h1,t1),P(x0,h0,t1));rail.quad(P(x1,base,t0),P(x0,base,t0),P(
x0,h0,t0),P(x1,h1,t0));rail.quad(P(x0,h0,t1),P(x1,h1,t1),P(x1,h1,t0),P(x0,h0,t0));};for(const reversed of [false,true]){const step=end/3;for(let i=0;i<3;i++){
const lo=base+.020+i*.16,hi=lo+.16;for(let j=0;j<6;j++){const st=k=>i*step+step*(1-Math.cos(k*Math.PI/12)),lv=k=>lo+(hi-lo)*Math.sin(k*Math.PI/12);let s=st(j),e=
st(j+1),l=lv(j),r=lv(j+1);if(reversed)[s,e,l,r]=[len-e,len-s,r,l];profile(s,e,l,r);}}}
for(let i=0;i<3;i++){const s=end+i*panel+.004,e=s+panel-.008,h=base+(i===1?.83:.72);box(rail,s,e,base,h-.020,t0,t1);box(rail,s+.015,e-.015,h-.019,h,t0+.010,t1-
.010);for(const t of [near,far]){const sign=t===t0?-1:1;for(const [left,right,low,high]of [[s+.12,e-.12,base+.12,h-.105],[s+.26,e-.26,base+.23,h-.21]]){const front=
t+sign*.014,back=t+sign*.001,ta=Math.min(front,back),tb=Math.max(front,back),w=.026;box(trim,left,right,low,low+w,ta,tb);box(trim,left,right,high-w,high,ta,tb);
box(trim,left,left+w,low+w,high-w,ta,tb);box(trim,right-w,right,low+w,high-w,ta,tb);}}}}
for(const [key,g,colour]of [['site-walk-kang741-deck',deck,'#b7b4a9'],['site-verge-kang741-bed',bed,'#a39e91'],['site-verge-kang741-parapet',rail,'#c7c4b9'],[
'site-verge-kang741-carving',trim,'#bebbae']])engine.add(key,Y.Landscape42.warp(g),M.identity(),colour,[10,741,0,0]);}
function emit(engine){emitBridge(engine);const mats=new Map(),main=quads(find(64)),ped=quads(find(740))[0],add=(name,color,mat)=>{let a=mats.get(name);if(!a){a=
{g:new G.Geometry(),color,mat};mats.set(name,a);}return a.g;};const asphalt=add('asphalt','#515455',15),curb=add('edge','#bdbeb8',10),joint=add('edge-joints',
'#858983',10);const intersections=[300,451,297].flatMap(id=>quads(find(id))),cut=(mesh,q,masks)=>{let parts=[q];for(const m of masks)parts=parts.flatMap(p=>
outside(p,m));for(const p of parts)face(mesh,p);};for(const [i,q]of main.entries()){const masks=intersections.filter(m=>overlap(q,m));cut(asphalt,patch(q,.0325,
.9675),masks);const centre=lerp(q[0],q[3],.5),next=lerp(q[1],q[2],.5),length=Math.hypot(next[0]-centre[0],next[1]-centre[1]),count=Math.ceil(length/.90);for(
const left of [true,false]){const l=left?0:.9675,r=left?.0325:1;for(let j=0;j<count;j++){const s=j/count,t=(j+1)/count,split=t-.012/length,band=patch(q,l,r,s,
split),gap=patch(q,l,r,split,t);if(!left&&(i===7||i===8)){cut(curb,band,[...masks,ped]);cut(joint,gap,[...masks,ped]);const sign=Math.sign(cross(ped[0],ped[1],
ped[2]));let section=patch(q,l,r,s,t);for(let k=0;k<4;k++)section=half(section,p=>sign*cross(ped[k],ped[(k+1)%4],p));face(asphalt,section);}else {cut(curb,band,
masks);cut(joint,gap,masks);}}}}
const outline=patch(ped,0,1),covers=main.filter(q=>overlap(outline,q)),rim=add('flagstone-edge','#b1b2aa',10),grout=add('flagstone-joints','#777b74',10),shafts=
['#a5a9a5','#b0b3af','#9ca3a0','#b6b7af'].map((c,i)=>add('flagstone-'+i,c,10));cut(rim,patch(ped,0,.055),covers);cut(rim,patch(ped,.945,1),covers);const halfWidth=
.89,line=find(740).geometry.coordinates,dx=line[1][0]-line[0][0],dz=line[1][1]-line[0][1],len=Math.hypot(dx,dz),ux=dx/len,uz=dz/len,world=([u,v])=>[line[0][0]+
ux*u-uz*v,line[0][1]+uz*u+ux*v];const seeds=[],cols=4,rows=15,rand=K.lcg(71406);for(let row=0;row<rows;row++)for(let col=0;col<cols;col++)seeds.push([(row+.18+
.64*rand())*len/rows,-halfWidth+(col+.16+.68*rand())*(2*halfWidth/cols)]);const dx2=(p,s)=>(p[0]-s[0])**2+(p[1]-s[1])**2;for(const [i,s]of seeds.entries()){let poly=
[[0,-halfWidth],[len,-halfWidth],[len,halfWidth],[0,halfWidth]];for(const o of seeds)if(s!==o&&Math.hypot(o[0]-s[0],o[1]-s[1])<1.7)poly=half(poly,p=>dx2(p,o)-
dx2(p,s));const stone=poly.map(p=>lerp(s,p,.954));cut(shafts[i%shafts.length],stone.map(world),covers);for(let j=0;j<poly.length;j++)cut(grout,[poly[j],poly[(j+
1)%poly.length],stone[(j+1)%poly.length],stone[j]].map(world),covers);}
for(const [name,{g,color,mat}]of mats)if(g.v.length)engine.add('site-walk-west-road-'+name,Y.Landscape42.warp(g),M.identity(),color,[mat,0,0,0]);const herbs=new G.Geometry(
);for(const [lo,hi,side,count]of [[-90,-82,1,48],[-76,-69,1,42],[-87,-83,-1,16],[-75,-72,-1,12]])for(let j=0;j<count;j++){const z=lo+(hi-lo)*rand(),points=find(
64).geometry.coordinates,i=points.findIndex(p=>p[1]>=z),a=points[i-1],b=points[i],x=lerp(a,b,(z-a[1])/(b[1]-a[1]))[0]+side*(2.13+.7*rand());for(let k=0;k<6;k++){
const h=.105+.070*rand(),angle=rand()*Math.PI*2,cs=Math.cos(angle),sn=Math.sin(angle),base=.037;herbs.tri([x-.013*sn,base,z+.013*cs],[x+.013*sn,base,z-.013*cs],
[x+cs*h*.65,base+h,z+sn*h*.65]);}}
engine.add('site-verge-west-road-mondo',Y.Landscape42.warp(herbs),M.identity(),'#6b804a',[3,0,0,0]);}
const approach=(stone=false)=>{const p=stone?[-453.55,-53.82]:[-454.25,-71.6],q=stone?[-441.094,-56.683]:[-454.48,-82];return {p,yaw:Math.atan2(q[0]-p[0],p[1]-q[
1]),pitch:stone?-.125:-.105};};Y.WestGateRoad={sourceKeys,fit,emit,approach,outside,face};}
{const source='survey/qiu-north-plaza',gateRoad={source:'way/1175104563',p:[462.633,452.943]},parkingRoad={source:'way/1160812195',p:[441.102,435.966]};const eastSide=
[[461.9,446],[461.6,440.4],[458.2,437.5]],stairWay='way/1157605799',landingCache=new WeakMap();function junction(graph,ref){for(const edge of graph.edges){if(
edge.source!==ref.source)continue;for(const id of [edge.a,edge.b]){const node=graph.nodes[id];if(Math.hypot(node.p[0]-ref.p[0],node.p[1]-ref.p[1])<.05)return node;
}}return null;}
function landing(graph){if(!graph)return null;if(!landingCache.has(graph))landingCache.set(graph,graph.edges.find(e=>e.qiuLanding)?.points.at(-1)||null);return landingCache.get(
graph);}
function extendLanding(graph){const model=Y.QiuNorthSteps;if(!model||landing(graph))return graph;for(const e of graph.edges){if(e.source!==stairWay)continue;
const stop=model.landingOn(e.points);if(!stop)continue;const start=graph.nodes[stop.from===0?e.a:e.b],id=graph.nodes.length,edgeId=graph.edges.length,length=
Math.hypot(start.p[0]-stop.p[0],start.p[1]-stop.p[1]);const link={...e,id:edgeId,a:start.id,b:id,points:[start.p,stop.p],length,qiuLanding:true},nodes=graph.nodes.slice(
);nodes[start.id]={...start,links:[...start.links,{to:id,edge:edgeId,cost:length}]};nodes.push({id,p:stop.p,links:[{to:start.id,edge:edgeId,cost:length}]});
return {...graph,nodes,edges:[...graph.edges,link]};}
return graph;}
function extend(graph){if(!graph)return graph;if(graph.edges.some(e=>e.source===source))return extendLanding(graph);const a=junction(graph,gateRoad),b=junction(
graph,parkingRoad);if(!a||!b)return extendLanding(graph);const nodes=graph.nodes.slice(),edges=graph.edges.slice();for(const n of [a,b])nodes[n.id]={...n,links:
n.links.slice()};let prev=nodes[a.id];for(const p of [...eastSide,b.p]){const next=p===b.p?nodes[b.id]:{id:nodes.length,p:p.slice(),links:[]};if(next.id===nodes.length)nodes.push(
next);const length=Math.hypot(next.p[0]-prev.p[0],next.p[1]-prev.p[1]),edge={id:edges.length,a:prev.id,b:next.id,points:[prev.p,next.p],w:1.8,kind:'footway',
name:'邱德拔北广场东侧铺面',source,length};edges.push(edge);prev.links.push({to:next.id,edge:edge.id,cost:length});next.links.push({to:prev.id,edge:edge.id,cost:length});
prev=next;}
return extendLanding({...graph,nodes,edges});}
function emit(engine,graph){for(const e of graph?.edges||[])if(e.source===source||e.qiuLanding)engine.add('route-'+e.id,Y.Landscape42.warp(G.ribbon(e.points,1.8,
.32)),M.identity(),'#3a9a7d',[17,950000+e.id,0,0]);}
function gateFootprint(){const fit=Y.Perimeter337Qiu?.fit;if(!fit)return null;const [a,b]=[fit.south,fit.north],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),nx=
-dz*.215/l,nz=dx*.215/l,ring=[[a[0]+nx,a[1]+nz],[b[0]+nx,b[1]+nz],[b[0]-nx,b[1]-nz],[a[0]-nx,a[1]-nz]];return {type:'Polygon',coordinates:[[...ring,ring[0]]]};}
const approach=(aspect=1.5)=>{const portrait=aspect<1,p=portrait?[451.8,431]:[461.9,442.5],q=portrait?[471.59,450.99]:[471.59,452.60];return {p,yaw:Math.atan2(q[
0]-p[0],p[1]-q[1]),pitch:portrait?-.055:-.025};};Y.QiuPlazaRoutes={extend,landing,emit,source,gateFootprint,approach,apron:parkingRoad.p,square:[426.601,436.388]};
}
{const {world,local,at}=K.yawFrame([160.307,381.7865],.0467),lawn='zh38-east-lawn',deck='zh38-east-deck',stone='zh38-east-low-retaining-wall';const path=
'zh38-east-path',hedge='zh38-east-hedge',caps='zhihua187-timber-seats',soil='zhihua187-planted-soil';const materials=new Map([[lawn,['#879b60',0,2]],[deck,[
'#ba8769',20,1]],[stone,['#d2d2c9',24,2]],[path,['#c6c6bb',26,2]],[hedge,['#58653b',46,2]],[caps,['#765447',20,0]],[soil,['#66583e',0,0]]]);const north=[26.9,-
17.55,37.7,-12.42],south=[29.05,1.62,40.2,6.52],point=(u,v,y,h)=>{const [x,z]=world(u,v);return [x,h(x,z)+y,z];};function planting(g,height){const rng=M.rng(
1872023),stem=[[0,-2],[0,-2],[0,-2]],uv=[[10.001,.001],[10.999,.001],[10.999,.999],[10.001,.999]];function shrub(u,v,ru,rv,h,ground=.035){const theta=rng()*Math.PI*
2,lean=(rng()-.5)*.18,at=(x,z,y)=>point(u+x*ru,v+z*rv,ground+y,height),low=[],tip=at(lean,(rng()-.5)*.12,.38*h);for(let k=0;k<4;k++){const a=theta+k*Math.PI/2,r=
.86+.18*rng();low.push(at(Math.cos(a)*r*.12,Math.sin(a)*r*.12,0));}
for(let k=0;k<4;k++)g.tri(low[k],tip,low[(k+1)%4],stem);for(const [tier,n]of h<.36?[[0,6],[1,5],[2,3]]:[[-.65,6],[0,8],[1,7],[2,5]])for(let k=0;k<n;k++){const a=
theta+k*2*Math.PI/n+tier*1.37+.24*(rng()-.5),co=Math.cos(a),si=Math.sin(a),w=(.60+.20*rng())*(1-.08*tier),inn=.31-.09*tier,out=.93-.25*tier+.11*rng(),base=h*
Math.max(.015,.07+.24*tier+.06*rng()),top=h*(.44+.21*tier+.13*rng()),bend=(rng()-.5)*.29,fan=(r,t,y)=>at(co*r-si*t,si*r+co*t,y),p=[fan(inn,-w*.69,base),fan(inn,
w*.69,base),fan(out,bend+w,top),fan(out,bend-w,top)];g.tri(p[0],p[1],p[2],[uv[0],uv[1],uv[2]]);g.tri(p[0],p[2],p[3],[uv[0],uv[2],uv[3]]);}}
const row=(a,b,d,e,h,step,ground=.092)=>{const horiz=d-a>=e-b,long=horiz?d-a:e-b,short=horiz?e-b:d-a,n=Math.max(1,Math.round(long/step)),sp=long/n;for(let i=0;i<
n;i++){const al=sp*(i+.5+.15*(rng()-.5)),cr=short*(.5+.20*(rng()-.5)),sz=sp*(.46+.16*rng()),dp=short*(.35+.08*rng());shrub(a+(horiz?al:cr),b+(horiz?cr:al),horiz?
sz:dp,horiz?dp:sz,h*(.80+.21*rng()),ground);}};row(29.04,7.15,34.78,7.93,.55,.39);row(34.90,7.28,35.78,7.79,.18,.29);row(35.98,7.15,38.20,7.93,.55,.37);row(
26.15,9.53,41.20,10.38,.53,.40);row(32.14,-19.42,37.82,-18.18,.57,.40);row(26.04,-13.57,26.63,5.90,.35,.52,.060);for(const [u,v]of [[27.54,-18.48],[28.91,-18.5],
[27.61,-17.04],[29.03,-16.98]])shrub(u,v,.28,.32,.37,.375);}
function shape(key,height=()=>0){const g=new G.Geometry(),corners=(u0,v0,u1,v1,y)=>[[u0,v0],[u0,v1],[u1,v1],[u1,v0]].map(([u,v])=>point(u,v,y,height)),top=(u0,
v0,u1,v1,y)=>g.quad(...corners(u0,v0,u1,v1,y));const sides=(lo,up)=>{for(let i=0;i<4;i++){const j=(i+1)%4;g.quad(lo[i],lo[j],up[j],up[i]);}};const block=(u0,v0,
u1,v1,base,cap,bevel=0)=>{const lo=corners(u0,v0,u1,v1,base),lip=corners(u0,v0,u1,v1,cap-bevel);sides(lo,lip);if(bevel){const face=corners(u0+bevel,v0+bevel,u1-
bevel,v1-bevel,cap);sides(lip,face);g.quad(...face);}else g.quad(...lip);};const planks=(rect,axis,base,cap,width,gap,deckEnds=false)=>{const [u0,v0,u1,v1]=rect,
span=axis==='u'?u1-u0:v1-v0,count=Math.max(1,Math.round(span/width));for(let i=0;i<count;i++){const a=span*i/count+(i?gap/2:0),b=span*(i+1)/count-(i+1<count?gap/
2:0);if(deckEnds){const lo=corners(u0,v0+a,u1,v0+b,base),hi=corners(u0,v0+a,u1,v0+b,cap);g.quad(...hi);for(const k of [1,3]){const j=(k+1)%4;g.quad(lo[k],lo[j],
hi[j],hi[k]);}}else if(axis==='u')block(u0+a,v0,u0+b,v1,base,cap);else block(u0,v0+a,u1,v0+b,base,cap);}};if(key===lawn){const xs=[26.04,north[0],south[0],32.5,
35.4,north[2],south[2],42.05],zs=[-17.55,north[3],-8,-4,0,south[1],south[3]];for(let i=1;i<xs.length;i++)for(let j=1;j<zs.length;j++){const u=(xs[i-1]+xs[i])/2,
v=(zs[j-1]+zs[j])/2;if(![north,south].some(([a,b,c,d])=>u>a&&u<c&&v>b&&v<d))top(xs[i-1],zs[j-1],xs[i],zs[j],.061);}}else if(key===deck)for(const rect of [north,
south]){top(...rect,.067);sides(corners(...rect,.020),corners(...rect,.077));planks(rect,'v',.067,.077,.14,.009,true);}else if(key===stone){block(37.10,-17.55,
37.75,-14.25,.035,.479,.022);block(37.10,-14.25,37.75,-11.05,.035,.515,.022);block(32.15,-18.11,37.75,-17.55,.035,.515,.022);block(33.25,-15.80,34.60,-14.98,
.067,.49,.018);const a=27.00,b=-19.02,d=29.75,e=-16.40,w=.22;block(a,b,d,b+w,.035,.46);block(a,e-w,d,e,.035,.46);block(a,b+w,a+w,e-w,.035,.46);block(d-w,b+w,d,e-
w,.035,.46);block(28.94,.12,29.51,6.54,.035,.515,.022);block(28.94,6.54,31.85,7.09,.035,.515,.022);block(31.85,6.54,35.97,7.09,.035,.479,.022);block(35.97,6.54,
38.26,7.09,.035,.515,.022);}else if(key===caps){planks([37.12,-17.55,37.73,-14.25],'u',.475,.517,.088,.008);planks([31.85,6.555,35.97,7.075],'v',.475,.517,.087,
.008);}else if(key===path){top(28,-20.2,44,-17.55,.068);top(26.04,-20.2,28,-17.55,.068);top(26.04,6.52,43,9.20,.068);top(28,15.70,44,18.50,.068);}else if(key===
soil){top(29.04,7.15,38.20,7.93,.094);top(26.15,9.53,41.20,10.38,.094);top(32.14,-19.42,37.82,-18.18,.094);top(27.22,-18.80,29.53,-16.62,.375);}else if(key===
hedge)planting(g,height);return g;}
function fit(key,source){const mat=materials.get(key);if(!mat||!mat[2])return null;const count=source.length/28;if(count!==mat[2]||Array.from({length:count},(_,
i)=>source[i*28+21]).some(id=>id!==187))throw Error('Unexpected Zhihua east court rows: '+key);const data=new Float32Array(source.subarray(0,28));data.set(M.identity(
));data.set(M.color(mat[0]),16);data[20]=mat[1];const geometry=shape(key);return {geometry,data,count:1,spatial:Y.Visibility.prepare(data,geometry)};}
function emit(engine){for(const key of [caps,soil]){const [colour,mat]=materials.get(key);engine.add(key,shape(key),M.identity(),colour,[mat,187,0,0]);}}
function fitPlant(key,row,i){const foliage=key.startsWith('zh38-leaves-9.3-0.65-');if(!foliage&&key!=='zh38-tree-trunk'&&key!=='cyl8_1')return false;const p=
local(row[i+12],row[i+14]);if(Math.hypot(p[0]-32.8,p[1]+15.4)>.025)return false;const target=world(28.43,-17.71),scale=.16;for(const k of [0,1,2,4,5,6,8,9,10])row[
i+k]*=scale;row[i+12]=target[0];row[i+14]=target[1];row[i+13]=.19+scale*row[i+13];return true;}
Y.ZhihuaEastCourt={handles:key=>materials.has(key),fit,emit,shape,world,local,fitPlant,isSeat:key=>key===stone||key===caps,isHedge:key=>key===hedge};}
{const key='site-walk-zhihua-west-paving',half=29.55/2,toe=6.365,{world,local,at}=K.yawFrame([130.679750447,381.894707672],.0467-Math.PI/2);const runs=[[-half,-
8.8,true],[-8.8,6.5,false],[6.5,half,true]],treeEdge=19.15,ring=[[-half,4.395],[half,4.395],[half,14],[-half,14]].map(q=>world(...q));const cut={cutPolygons:[
ring],bounds:[Math.min(...ring.map(p=>p[0])),Math.min(...ring.map(p=>p[1])),Math.max(...ring.map(p=>p[0])),Math.max(...ring.map(p=>p[1]))]};function curb(){
const road=Y.CAMPUS.features.find(f=>f.properties.pickId===31),v=G.ribbon(road.geometry.coordinates,road.properties.width,.12).v,i=road.geometry.coordinates.findIndex(
p=>Math.abs(p[1]-375.596)<.001);if(i<1)throw Error('Review Wusi Road at the Zhihua forecourt');return [48*i,48*(i-1),48*(i+1)].map(k=>local(v[k],v[k+2]));}
function shape(){const g=new G.Geometry(),edge=curb(),roadV=u=>{const [a,b]=u<edge[0][0]?[edge[0],edge[2]]:[edge[0],edge[1]];return a[1]+(u-a[0])*(b[1]-a[1])/(b[
0]-a[0]);};const face=(a,b,c,d)=>{const uv=[a,b,c,d].map(([u,v])=>[u*.75,v*.50]),p=[a,b,c,d].map(q=>at(q[0],q[2],q[1]));g.tri(p[0],p[1],p[2],uv.slice(0,3));g.tri(
p[0],p[2],p[3],[uv[0],uv[2],uv[3]]);};for(const [lo,hi,opening]of runs){const rows=[lo,...(edge[0][0]>lo&&edge[0][0]<hi?[edge[0][0]]:[]),hi];for(let i=1;i<rows.length;
i++){const a=rows[i-1],b=rows[i],depths=[()=>toe,()=>10,()=>14,()=>treeEdge];if(opening)depths.push(roadV);for(let j=1;j<depths.length;j++){const near=depths[j-
1],far=depths[j];face([a,near(a),.12],[a,far(a),.12],[b,far(b),.12],[b,near(b),.12]);if(a===-half)face([a,near(a),-.20],[a,far(a),-.20],[a,far(a),.12],[a,near(a),
.12]);if(b===half)face([b,far(b),-.20],[b,near(b),-.20],[b,near(b),.12],[b,far(b),.12]);}
if(!opening)face([a,treeEdge,-.20],[b,treeEdge,-.20],[b,treeEdge,.12],[a,treeEdge,.12]);}
if(opening){const u=hi<0?hi:lo,ends=hi<0?[roadV(u),treeEdge]:[treeEdge,roadV(u)];face([u,ends[0],-.20],[u,ends[1],-.20],[u,ends[1],.12],[u,ends[0],.12]);}}
return g;}
function grade(surface,terrain,anchor){const v=surface.v;for(let i=0;i<v.length;i+=24){const p=[];for(let j=i;j<i+24;j+=8){const x=v[j],z=v[j+2],d=local(x,z)[1],
soil=terrain(x,z),road=soil+.12,weight=Math.max(0,Math.min(1,(14-d)/(14-toe))),top=road+weight*(anchor-road),side=Math.max(0,Math.min(1,(road-v[j+1])/.32));v[j+
1]=top+side*(soil+.02-top);p.push([x,v[j+1],z]);}
const normal=M.norm(M.cross(M.sub(p[1],p[0]),M.sub(p[2],p[0])));for(let j=i;j<i+24;j+=8)v.set(normal,j+3);}
return surface;}
Y.ZhihuaWestPaving={key,world,local,cut,grade,emit:engine=>engine.add(key,shape(),M.identity(),'#bcbab6',[55,187,0,0])};}
{const frames=new Map(),bridges=[{id:146,source:'way/272351545',route:393,width:2.50,stoneLength:5.5,landing:.20,rise:0},{id:276,source:'way/873446767',route:
714,width:2.95,stoneLength:9.0,landing:.20,rise:.55},{id:440,source:'way/1098805618',route:1014,width:3.0,stoneLength:12.8,landing:.04,rise:1.46}];const profiles=
{146:[[0,0],[1,0]],276:[[0,0],[.035,0],[.17,.48],[.29,.77],[.42,.93],[.5,1],[.58,.93],[.71,.77],[.83,.48],[.965,0],[1,0]],440:[[0,0],[.025,0],[.12,.13],[.25,.43],
[.39,.76],[.47,.95],[.5,1],[.53,.95],[.61,.76],[.75,.43],[.88,.13],[.975,0],[1,0]]};const deckRoutes=new Map();for(const spec of bridges){const f=Y.CAMPUS.features.find(
f=>f.properties.pickId===spec.id&&f.properties.id===spec.source);if(!f)continue;const [a,b]=f.geometry.coordinates,L=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[
0])/L,uz=(b[1]-a[1])/L,pathWidth=f.properties.width,flare=spec.id===440?0:(L-spec.stoneLength)/2;const knots=[...profiles[spec.id].map(([u])=>u*L),flare,L-flare].sort(
(a,b)=>a-b).filter((t,i,all)=>!i||t-all[i-1]>.00001);const frame={...spec,a,b,L,knots,pathWidth,widthAt:t=>flare?pathWidth+(spec.width-pathWidth)*Math.max(0,
Math.min(1,t/flare,(L-t)/flare)):spec.width,point:(t,s,y)=>[a[0]+ux*t-uz*s,y,a[1]+uz*t+ux*s],local:(x,z)=>[(x-a[0])*ux+(z-a[1])*uz,(z-a[1])*ux-(x-a[0])*uz]};
frames.set(spec.id,frame);deckRoutes.set('route-'+spec.route,frame);}
const approachRoutes=new Map([[392,[145,6]],[394,[147,0]],[488,[176,0]],[1558,[687,0]],[318,[103,8]],[319,[103,9]],[333,[103,23]],[334,[103,24]],[1015,[441,0]],
[1016,[442,0]]].map(([e,r])=>['route-'+e,r]));const landing=(frame,ground)=>Math.max(ground(...frame.a),ground(...frame.b))+.62+frame.landing;function deckHeight(
id,t,ground){const f=frames.get(id),stations=profiles[id],level=landing(f,ground),u=Math.max(0,Math.min(1,t/f.L));for(let i=1;i<stations.length;i++){const [a,h]=
stations[i-1],[b,j]=stations[i];if(u<=b)return level+f.rise*(h+(j-h)*(u-a)/(b-a));}return level;}
function strip(f,ground,part){const g=new G.Geometry(),stations=f.knots,section=t=>{const half=(part==='guide'?1.8:f.widthAt(t))/2,y=deckHeight(f.id,t,ground)+(
part==='guide'?.20:0);return [f.point(t,half,y),f.point(t,-half,y),f.point(t,half,y-.08),f.point(t,-half,y-.08)];};let a=section(stations[0]);for(let i=1;i<
stations.length;i++){const b=section(stations[i]);if(part==='shell'){g.quad(a[3],b[3],b[2],a[2]);g.quad(a[0],a[2],b[2],b[0]);g.quad(a[1],b[1],b[3],a[3]);if(i===
1)g.quad(a[0],a[1],a[3],a[2]);if(i===stations.length-1)g.quad(b[1],b[0],b[2],b[3]);}else g.quad(a[0],b[0],b[1],a[1]);a=b;}
return {v:new Float32Array(g.v)};}
function regrade(surface,move){const v=new Float32Array(surface.v);for(let i=0;i<v.length;i+=24){let changed=false;for(const j of [i,i+8,i+16]){const shifted=
move(v[j],v[j+1],v[j+2]);if(shifted){v.set(shifted,j);changed=true;}}if(!changed)continue;const ab=[v[i+8]-v[i],v[i+9]-v[i+1],v[i+10]-v[i+2]],ac=[v[i+16]-v[i],v[
i+17]-v[i+1],v[i+18]-v[i+2]],n=M.cross(ab,ac),len=Math.hypot(...n);if(len>1e-8)for(const j of [i+3,i+11,i+19])v.set(n.map(k=>k/len),j);}
return {...surface,v};}
const apronWeight=(p,t)=>{const src=Y.WeimingBridges310;return (src.height(p,t)-.12)/(src.H-.12);};const approachWidth=(p,t)=>{const w=p.f.properties.width;
return p.node.bridge===440?w+(frames.get(440).width-w)*apronWeight(p,t):w;};function eastFork(p){if(p.f.properties.pickId!==103||p.segment!==8&&p.segment!==9)return null;
const [first,second]=p.node.plans.slice().sort((a,b)=>a.segment-b.segment),nx1=-(first.b[1]-first.a[1])/first.L,nz1=(first.b[0]-first.a[0])/first.L,nx2=(second.b[
1]-second.a[1])/second.L,nz2=-(second.b[0]-second.a[0])/second.L;const k=p.f.properties.width/(2*(1+nx1*nx2+nz1*nz2)),qx=first.raw.v[16]-p.a[0],qz=first.raw.v[
18]-p.a[1];return {qx,qz,dx:k*(nx1+nx2)-qx,dz:k*(nz1+nz2)-qz};}
function fit(key,surface,ground){const guide=deckRoutes.get(key);if(guide)return strip(guide,ground,'guide');let road=approachRoutes.get(key);if(!road){if(!key.startsWith(
'weiming310-'))return null;const deck=/^weiming310-(deck|shell)-(146|276|440)$/.exec(key);if(deck)return strip(frames.get(+deck[2]),ground,deck[1]);const joint=
/^weiming310-joint-(?:shell-)?(146|276|440)-([01])$/.exec(key);if(joint){const f=frames.get(+joint[1]),target=landing(f,ground),[cx,cz]=+joint[2]?f.b:f.a,scale=
f.widthAt(+joint[2]?f.L:0)/f.pathWidth;return regrade(surface,(x,y,z)=>[cx+(x-cx)*scale,y+target-(ground(x,z)+.62),cz+(z-cz)*scale]);}
const apron=/^weiming310-approach-(?:shell-)?(\d+)-(\d+)$/.exec(key);if(!apron)return null;road=[+apron[1],+apron[2]];}
const src=Y.WeimingBridges310,p=src.approaches.get(road[0])?.find(p=>p.segment===road[1]);if(!p)return null;const target=landing(frames.get(p.node.bridge),
ground),guideOnly=key.startsWith('route-'),fork=guideOnly?null:eastFork(p),ux=(p.b[0]-p.a[0])/p.L,uz=(p.b[1]-p.a[1])/p.L;return regrade(surface,(x,y,z)=>{const t=
p.t([x,0,z]);if(t>=p.end)return null;const weight=apronWeight(p,t),oldGround=ground(x,z);if(!weight)return null;let nx=x,nz=z;if(!guideOnly&&p.node.bridge===440){
const across=(z-p.a[1])*ux-(x-p.a[0])*uz,extra=across*(approachWidth(p,t)/p.f.properties.width-1);nx-=uz*extra;nz+=ux*extra;}else if(fork){const across=((z-p.a[
1])*ux-(x-p.a[0])*uz)/(fork.qz*ux-fork.qx*uz),endBlend=Math.min(1,(p.end-t)/.45),along=fork.dx*ux+fork.dz*uz,blend=Math.max(-1,Math.min(1,across));nx+=blend*((
fork.dx-along*ux)*endBlend+along*ux*weight);nz+=blend*((fork.dz-along*uz)*endBlend+along*uz*weight);}
const newGround=nx===x&&nz===z?oldGround:ground(nx,nz),level=src.height(p,t),nextWeight=fork?apronWeight(p,p.t([nx,0,nz])):weight;return [nx,y-oldGround-level+(
newGround+.12)*(1-nextWeight)+target*nextWeight,nz];});}
Y.WaterCrossingContact={frame:id=>frames.get(id),deckHeight,approachWidth,fit};}
{const designs=[{id:146,length:5.5,inset:.110,guardHalf:.14,rail:'#b4afa1',body:'#928b79'},{id:276,length:9.0,inset:.155,guardHalf:.175,rail:'#c4bfb0',body:
'#a6a08f'},{id:440,length:12.8,inset:.145,guardHalf:.175,rail:'#aea698',body:'#978d7e'}],water=-.63;const site=(d,h)=>{const f=Y.WaterCrossingContact.frame(d.id),
middle=f.L/2,half=Math.min(middle-.1,d.length/2);return {...f,middle,start:middle-half,end:middle+half,level:t=>Y.WaterCrossingContact.deckHeight(f.id,t,h),
ground:h,railAxis:f.width/2-d.inset};};const sweep=(g,rings)=>{for(let k=1;k<rings.length;k++)for(let i=0;i<rings[k].length;i++){const j=(i+1)%rings[k].length,a=
rings[k-1],b=rings[k];g.quad(a[i],b[i],b[j],a[j]);}for(let i=2;i<rings[0].length;i++){const a=rings[0],b=rings[rings.length-1];g.tri(a[0],a[i-1],a[i]);g.tri(b[0],
b[i],b[i-1]);}};const stations=(a,b,sp)=>{const c=Math.max(1,Math.ceil((b-a)/sp));return Array.from({length:c+1},(_,i)=>a+(b-a)*i/c);};const rail=(g,p,ts,s,
width,low,high)=>sweep(g,ts.map((t,i)=>{const a=low(i),b=high(i),r=Math.min(.019,(b-a)*.22,width*.19),w=width/2;return [[-w+r,a],[w-r,a],[w,a+r],[w,b-r],[w-r,b],
[-w+r,b],[-w,b-r],[-w,a+r]].map(([off,y])=>p.point(t,s+off,p.level(t)+y));}));const band=(g,p,a,b,s,width,low,high)=>rail(g,p,[a,...p.knots.filter(t=>t>a+.001&&
t<b-.001),b],s,width,()=>low,()=>high);function post(g,p,t,s,width,height){const ring=(y,w)=>[[-w,-w],[w,-w],[w,w],[-w,w]].map(([dt,ds])=>p.point(t+dt,s+ds,p.level(
t)+y)),w=width/2,secs=[ring(-.035,w),ring(height-.035,w),ring(height,w-.022)];for(let k=1;k<secs.length;k++)for(let i=0;i<4;i++){const j=(i+1)%4;g.quad(secs[k-1][
i],secs[k][i],secs[k][j],secs[k-1][j]);}g.quad(...secs.at(-1).slice().reverse());}
function turned(g,p,t,s,profile,segs,petals=0){const y0=p.level(t),rings=profile.map(([h,r,fl=0])=>Array.from({length:segs},(_,i)=>{const a=i*2*Math.PI/segs,rad=
r+fl*Math.cos(petals*a);return p.point(t+Math.cos(a)*rad,s+Math.sin(a)*rad,y0+h);}));for(let k=1;k<rings.length;k++)for(let i=0;i<segs;i++){const j=(i+1)%segs;g.quad(
rings[k-1][i],rings[k][i],rings[k][j],rings[k-1][j]);}const last=rings.at(-1);for(let i=2;i<segs;i++)g.tri(last[0],last[i],last[i-1]);}
function cheek(g,p,side,end,length,height){const dir=end===p.start?1:-1,s=side*p.railAxis,outline=[[0,.20],[.15,.22],[.23,.35],[.30,.40],[.36,.36],[.46,.59],[
.56,.68],[.67,.63],[.76,.83],[.85,.91],[1,1]],ord=dir===1?outline:outline.slice().reverse();rail(g,p,ord.map(([u])=>end+dir*u*length),s,.22,()=>.045,i=>height*
ord[i][1]+.06);const t=end+dir*.79*length,y=p.level(t)+height*.49+.06,rad=Math.min(.21,height*.35);for(const face of [-1,1]){const rings=[[1,0],[.99,.014],[.90,
.026],[.82,.016]].map(([r,d])=>Array.from({length:18},(_,i)=>{const a=2*Math.PI*i/18;return p.point(t+rad*r*Math.cos(a),s+face*(.109+d),y+rad*r*Math.sin(a));}));
for(let k=1;k<rings.length;k++)for(let i=0;i<18;i++){const j=(i+1)%18,q=[rings[k-1][i],rings[k-1][j],rings[k][j],rings[k][i]];g.quad(...(face>0?q:q.reverse()));
}}}
const erfenCap=[[.95,.15],[.99,.173],[1.03,.13],[1.07,.12],[1.115,.157],[1.18,.166],[1.235,.132],[1.27,.083],[1.315,.045],[1.33,.014]];const erfenBaluster=[[.37,
.113],[.425,.105],[.46,.068],[.49,.074],[.535,.104],[.57,.102],[.602,.069],[.642,.051],[.66,.078]];const hudongCap=[[.79,.14],[.82,.17],[.86,.161,.009],[.90,
.119],[.94,.154,.013],[.98,.155,.012],[1.015,.118],[1.055,.157,.012],[1.09,.153,.013],[1.125,.118],[1.162,.155,.012],[1.20,.148],[1.24,.105],[1.25,.082]];
function balustrade(g,p,s,side){const erfen=p.id===276,ends=erfen?1.44:.77,bays=erfen?3:6,posts=stations(p.start+ends,p.end-ends,(p.end-p.start-2*ends)/bays+
1e-6);for(const end of [p.start,p.end])cheek(g,p,side,end,ends,erfen?.87:.73);for(const t of posts){post(g,p,t,s,erfen?.34:.28,erfen?.965:.805);turned(g,p,t,s,
erfen?erfenCap:hudongCap,erfen?12:16,erfen?0:8);}
for(let i=1;i<posts.length;i++){const a=posts[i-1]+(erfen?.166:.136),b=posts[i]-(erfen?.166:.136);band(g,p,a,b,s,erfen?.196:.15,.06,erfen?.385:.285);band(g,p,a,
b,s,erfen?.206:.157,erfen?.646:.525,erfen?.76:.65);if(erfen)for(const step of [1,2,3])turned(g,p,a+(b-a)*step/4,s,erfenBaluster,8);}}
function archRing(g,p){const mid=p.middle,crown=p.level(mid)-.27,spring=Math.min(water-.055,crown-.26),radius=crown-spring,half=p.width/2;for(const side of [-1,
1]){const count=13,outer=radius+.145,flank=side*(half+.025);for(let i=0;i<count;i++){const a=Math.PI*i/count+.003,b=Math.PI*(i+1)/count-.003,pt=(angle,r,depth)=>
p.point(mid-r*Math.cos(angle),flank+side*depth,spring+r*Math.sin(angle)),q=[pt(a,radius+.004,0),pt(b,radius+.004,0),pt(b,outer,0),pt(a,outer,0)],edge=[pt(a,
outer,0),pt(b,outer,0),pt(b,outer,-.026),pt(a,outer,-.026)];g.quad(...(side>0?q:q.reverse()));g.quad(...(side>0?edge:edge.reverse()));}}}
function rails(p){const g=new G.Geometry();for(const side of [-1,1]){const s=side*p.railAxis;band(g,p,p.start,p.end,s,.265,-.035,.085);if(p.id===146){const sp=p.end-
p.start,sh=sp*.24,a=p.start+sh,b=p.end-sh;for(const end of [p.start,p.end])cheek(g,p,side,end,sh,.56);for(const t of [a+.12,b-.12])band(g,p,t-.14,t+.14,s,.235,
.045,.135);band(g,p,a,b,s,.22,.12,.65);band(g,p,a+.08,b-.08,s,.24,.60,.68);}else balustrade(g,p,s,side);}
if(p.id===276)archRing(g,p);return g;}
function masonry(p){const g=new G.Geometry(),mid=p.middle,crown=p.level(mid)-(p.id===440?.36:p.id===276?.27:.25),spring=Math.min(water-.055,crown-.26),rise=
crown-spring;const radius=p.id===146?.87:p.id===276?rise:Math.min(1.68,rise*.84),offset=p.id===440?(rise*rise-radius*radius)/(2*radius):0,arcRadius=radius+
offset,theta=Math.acos(offset/arcRadius),arch=[];if(p.id===146)arch.push([mid-radius,crown],[mid+radius,crown]);else for(const side of [-1,1])for(let j=0;j<=12;
j++){const step=side<0?j:12-j;if(side>0&&step===12)continue;const a=theta*step/12;arch.push([mid+side*(arcRadius*Math.cos(a)-offset),spring+arcRadius*Math.sin(a)]);
}
const footing=t=>{const [x,,z]=p.point(t,0,0);return Math.min(p.ground(x,z)-.12,water-.30);},lo=mid-radius,hi=mid+radius,face=(t,bottom)=>{const y=p.level(t)-
.068,half=p.widthAt(t)/2;return [p.point(t,-half,bottom),p.point(t,half,bottom),p.point(t,half,y),p.point(t,-half,y)];};for(const [a,b]of [[0,lo],[hi,p.L]]){
const cuts=[...stations(a,b,.55),...p.knots.filter(t=>t>a+.001&&t<b-.001)].sort((x,y)=>x-y);sweep(g,cuts.filter((t,i)=>!i||t-cuts[i-1]>.0001).map(t=>face(t,
footing(t))));}
for(let k=1;k<arch.length;k++){const a=face(...arch[k-1]),b=face(...arch[k]);g.quad(a[0],b[0],b[1],a[1]);g.quad(a[1],b[1],b[2],a[2]);g.quad(a[3],b[3],b[0],a[0]);
}
const across=[...stations(p.start,lo,.60),...arch.slice(1,-1).map(([t])=>t),...stations(hi,p.end,.60)],intrados=t=>t<=lo||t>=hi?footing(t):p.id===146?crown:
spring+Math.sqrt(Math.max(0,arcRadius**2-(Math.abs(t-mid)+offset)**2));for(const side of [-1,1]){const joint=(a,b,ya,yb,vertical=false)=>{const d=.012,pt=(t,y,k)=>
p.point(t,side*(p.widthAt(t)/2+.006+k),y),ends=[[a,ya],[b,yb]],near=ends.map(([t,y])=>pt(t,y,0)),rim=ends.map(([t,y])=>vertical?pt(t+d,y,.012):pt(t,y+d,.012)),
far=ends.map(([t,y])=>vertical?pt(t+d*2,y,0):pt(t,y+d*2,0));for(const [lower,upper]of [[near,rim],[rim,far]]){const q=[lower[0],lower[1],upper[1],upper[0]];g.quad(
...((side>0)!==vertical?q:q.reverse()));}};const course=p.id===146?.34:.39,block=p.id===146?.86:1.10;for(let row=0;water-.08+row*course<p.level(mid)-.15;row++){
const y=water-.08+row*course;for(let i=1;i<across.length;i++){const a=across[i-1],b=across[i];if(Math.min(p.level(a),p.level(b))-.18>=y&&Math.max(intrados(a),
intrados(b),intrados((a+b)/2))+.15<=y)joint(a,b,y,y);}
for(let t=p.start+block*(row%2?.78:.30);t<p.end-.1;t+=block){const l=Math.max(intrados(t)+.15,y+.024),h=Math.min(y+course,p.level(t)-.16);if(h-l>.05)joint(t,t,l,
h,true);}}}
for(const side of [-1,1])band(g,p,p.start,p.end,side*p.width/2,.105,-.16,-.055);return g;}
function emit(engine,height){for(const d of designs){const p=site(d,height);for(const [part,mesh,color]of [['rail',rails(p),d.rail],['masonry',masonry(p),d.body]])engine.add(
'weiming-stone-'+d.id+'-'+part,mesh,M.identity(),color,[24,d.id,0,0]);}}
function footprints(){const items=[];for(const d of designs){const p=site(d,()=>0);for(const side of [-1,1]){const s=side*p.railAxis,w=d.guardHalf,ring=[[p.start,
s-w],[p.end,s-w],[p.end,s+w],[p.start,s+w],[p.start,s-w]].map(([t,l])=>{const [x,,z]=p.point(t,l,0);return [x,z];});items.push({id:p.id,geometry:{type:'Polygon',
coordinates:[ring]}});}}return items;}
Y.WeimingStoneCrossings={emit,footprints};}
{const owner=46,source='way/1159305407',wall=[-256.946,548.255],rotation=Math.atan2(15.045,-.162),c=Math.cos(rotation),s=Math.sin(rotation);const point=(u,v)=>[
wall[0]+u*c+v*s,wall[1]-u*s+v*c],across=([x,z])=>(x-wall[0])*c-(z-wall[1])*s,turn=point(0,1.60),landing=point(1.73,.50);function passage(id,points){if(id!==
source||points.length!==2)return null;const same=p=>Math.hypot(p[0]-wall[0],p[1]-wall[1])<.002;if(same(points[1]))return [points[0],turn,landing];if(same(points[
0]))return [landing,turn,points[1]];return null;}
const width=3.50,lip=2.22;function emit(engine){const m=M.transform([wall[0],0,wall[1]],[1,1,1],rotation),pos=point(0,(1.90+lip)/2),h=.225;engine.add(
'yiyuan46-lower-tread',G.box(),M.transform([pos[0],h-.18,pos[1]],[2*width,.36,lip-1.90],rotation),'#aba99e',[10,owner,0,0]);const guards=new G.Geometry();const tube=
(u,path,radius)=>{const rings=path.map(([v,y],i)=>{const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)],len=Math.hypot(b[0]-a[0],b[1]-a[1]),dv=(b[0]-
a[0])/len,dy=(b[1]-a[1])/len;return Array.from({length:12},(_,k)=>{const t=k*Math.PI/6,r=radius*Math.sin(t);return [u+radius*Math.cos(t),y+r*dv,v-r*dy];});});
for(let j=1;j<rings.length;j++)for(let i=0;i<12;i++){const k=(i+1)%12;guards.quad(rings[j-1][i],rings[j-1][k],rings[j][k],rings[j][i]);}};for(const u of [-3.21,
3.21]){const bend=.095,v=1.62,ht=1.19,path=[[.24,ht],[v-bend,ht]];for(let j=1;j<=5;j++){const t=j*Math.PI/10;path.push([v-bend+bend*Math.sin(t),ht-bend+bend*
Math.cos(t)]);}path.push([v,.30]);tube(u,path,.030);tube(u,[[.24,.91],[v,.91]],.022);}
engine.add('yiyuan46-porch-guards',guards,m,'#a3a5a1',[29,owner,0,0]);}
const street=Y.CAMPUS?.features.find(f=>f.properties.pickId===75),spur=Y.CAMPUS?.features.find(f=>f.properties.id===source),stoneKey=
'footpaths-pond-ground-cut-6',roadKey='roads-pond-ground-cut-5';let apron,oldStrip;if(street&&spur){const g=G.ribbon(street.geometry.coordinates,street.properties.width,
.12).v,edge=[];for(let i=0;i<g.length;i+=48)edge.push([g[i],g[i+2]]);edge.push([g.at(-40),g.at(-38)]);const boundary=u=>{for(let i=1;i<edge.length;i++){const a=
edge[i-1],b=edge[i],l=across(a),r=across(b);if(u>=Math.min(l,r)&&u<=Math.max(l,r))return a.map((n,k)=>n+(b[k]-n)*(u-l)/(r-l));}throw Error(
'Yi Yuan entrance outside its mapped street frontage');};const sections=[-width,...edge.map(across).filter(u=>Math.abs(u)<width),width].sort((a,b)=>a-b),strip=
new G.Geometry();for(let i=1;i<sections.length;i++){const a=sections[i-1],b=sections[i],xyz=p=>[p[0],.12,p[1]];strip.quad(...[point(a,lip),boundary(a),boundary(
b),point(b,lip)].map(xyz));}
apron=Float32Array.from(strip.v);oldStrip=Float32Array.from(G.ribbon(spur.geometry.coordinates,spur.properties.width,.12).v);}
function paving(key,src){if(!apron)return src;if(key===roadKey){const joined=new Float32Array(src.length+apron.length);joined.set(src);joined.set(apron,src.length);
return joined;}
if(key!==stoneKey)return src;for(let i=0;i<=src.length-oldStrip.length;i+=24){if(src[i]!==oldStrip[0]||src[i+2]!==oldStrip[2]||!oldStrip.every((v,j)=>j%8>2||v===
src[i+j]))continue;const out=new Float32Array(src.length-oldStrip.length);out.set(src.subarray(0,i));out.set(src.subarray(i+oldStrip.length),i);return out;}
return src;}
const corners=apron?Array.from({length:apron.length/8},(_,i)=>[apron[i*8],apron[i*8+2]]):[];const bounds=[0,1].map(k=>Math.min(...corners.map(p=>p[k]))).concat(
[0,1].map(k=>Math.max(...corners.map(p=>p[k]))));Y.YiyuanEntrance={source,landing,point,passage,emit,paving,bounds,roadKey,stoneKey};}
{const source='way/1192032420',way=Y.CAMPUS?.features?.find(f=>f.properties.id===source),surveyed=way?.geometry.coordinates;const angle=Math.atan2(2.676,53.096),
cos=Math.cos(angle),sin=Math.sin(angle),centre=v=>[-392.448+5.65*cos+v*sin,256.756-5.65*sin+v*cos];const toeApproach=centre(-6.25),stop=centre(-4.09),matches=(a,
b)=>Math.abs(a[0]-b[0])<.001&&Math.abs(a[1]-b[1])<.001;function passage(id,points){if(id!==source||surveyed?.length!==2||points.length!==2)return null;const [
road,wall]=surveyed,[a,b]=points;if(matches(a,road)&&matches(b,wall))return [a,toeApproach,stop];if(matches(b,road)&&matches(a,wall))return [stop,toeApproach,b];
return null;}
const paving=surveyed&&[surveyed[0],toeApproach,centre(-5.15)];if(way){const coordinates=passage(source,surveyed);if(coordinates){const xs=coordinates.map(p=>p[
0]),zs=coordinates.map(p=>p[1]);way.properties.modelPlan={type:'LineString',coordinates};way.properties.modelPlanBounds=[Math.min(...xs),Math.min(...zs),Math.max(
...xs),Math.max(...zs)];}}
Y.ShaoyuanRestaurantApproach={source,way,passage,paving};}})(YY);
