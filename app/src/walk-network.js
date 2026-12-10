/* The scene packer and the visitor use the same collision geometry. */
(function(Y){'use strict';
// Where modelled stems intersect a fitted paving ribbon, the route can use
// the adjoining dry shoulder. Keep the survey, paving and map edge IDs intact.
const gardenPassages=[
 [243,[-248.3,-370],[[-247.5,-371.6],[-247,-369.2],[-247.3,-367.4]]],
 [481,[-244.2,-393],[[-247.25,-392.05],[-246.25,-390.95],[-244.65,-390.9],[-243.65,-391.25],[-243.35,-391.75]]],
 [481,[-241.6,-359],[[-242.65,-358.9],[-243.2,-357.4]]]
];
// Red Lake's west footway shares a narrow paved ledge with the projecting
// east wing of the Archaeology building. Keep the survey for the map and fit
// the pedestrian centre between the masonry corner and the waterside rail.
const honghuWestWalk={
 source:'way/595764197',guideWidth:.70,
 matches(edge){
  return edge.source===this.source&&edge.points.every(([x,z])=>x< -290&&z>=-403.49&&z<=-367.11);
 },
 passage(edge){
  if(!this.matches(edge))return null;
  const [a,b]=edge.points;
  const corner=[-293.73,-385.50],lowZ=Math.min(a[1],b[1]),highZ=Math.max(a[1],b[1]);
  // Take only the bend alongside the projecting wing and the next narrow
  // stretch beside the inset wing. The ends remain on the surveyed path.
  function centre(p){
   if(Math.abs(p[1]+388.821)<.002)return [-298.57,p[1]];
   if(Math.abs(p[1]+391.330)<.002)return [-298.66,p[1]];
   return p;
  }
  let bends=[];
  if(lowZ<corner[1]&&highZ>corner[1])bends=[[-293.52,-384.48],corner,[-293.88,-385.94]];
  else if(lowZ< -395&&highZ> -395)bends=[[-298.50,-395],[-298.30,-398]];
  const start=centre(a),end=centre(b);
  if(start===a&&end===b&&!bends.length)return null;
  return [start,...(a[1]>b[1]?bends:bends.reverse()),end];
 }
};
Y.HonghuWestWalk=honghuWestWalk;
// Read the actual lower ironwork from the frozen checkpoint builder. The same
// gap locates the capsule, its shared route node and both coloured strip ends.
let resourcePlan;
function resourceScreen(){
 if(resourcePlan||!Y.Perimeter335)return resourcePlan;
 const spans=[],rings=[];
 let co,si;
 const model=Y.Perimeter335,p=model.point;
 const builder={box(x,y,z,width,h,depth){
  if(y-h/2>.22)return;
  co=Math.cos(this.rotation);si=Math.sin(this.rotation);
  const ring=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([u,v])=>{
   const px=x+u*width/2,pz=z+v*depth/2;
   return [p[0]+co*px+si*pz,p[1]-si*px+co*pz];
  });
  ring.push(ring[0]);rings.push(ring);spans.push([x-width/2,x+width/2]);
 }};
 model.render(builder,{properties:{id:model.gateId}});
 const occupied=[];
 for(const span of spans.sort((a,b)=>a[0]-b[0])){
  const last=occupied.at(-1);
  if(last&&span[0]<=last[1]+.001)last[1]=Math.max(last[1],span[1]);
  else occupied.push(span.slice());
 }
 const openings=occupied.slice(1).map(([end],i)=>[occupied[i][1],end]).filter(([a,b])=>b-a>.56);
 if(openings.length!==1)throw Error('Expected one walking opening in the Resources checkpoint');
 const [left,right]=openings[0],centre=(left+right)/2;
 return resourcePlan={p,centre:[p[0]+co*centre,p[1]-si*centre],co,si,half:(right-left)/2,rings};
}
function resourceRibbon(g){
 const v=g.v,plan=resourceScreen();
 if(!plan||v.length!==6*8||Math.hypot(v[0]-plan.p[0],v[2]-plan.p[1])>20)return g;
 // Each original two-node edge ends in two opposite corners 0.9 m from the
 // map node. Identify that exact section; unrelated highlight geometry stays intact.
 const ends=[],signs=new Set();
 for(let i=0;i<v.length;i+=8){
  const x=v[i]-plan.p[0],z=v[i+2]-plan.p[1];
  if(Math.abs(Math.hypot(x,z)-.9)>.001)continue;
  const side=Math.sign(x*plan.co-z*plan.si);ends.push([i,side]);signs.add(side);
 }
 if(signs.size!==2)return g;
 const out=new Float32Array(v);
 for(const [i,side] of ends){
  const half=Math.min(.9,plan.half-.03);
  out[i]=plan.centre[0]+side*half*plan.co;out[i+2]=plan.centre[1]-side*half*plan.si;
 }
 return {v:out,detailWidth:g.detailWidth||0};
}
// The short west path at Beigong Hall joins two existing junctions. Its
// paving, plan and route highlights all use the same photographed door axis.
let officeSourcePath;
function beigongGuide(geometry){
 const v=geometry.v,path=Y.BeigongGarden?.path68;
 if(!path||v.length!==48)return null;
 // Every connected guide is contained in the west forecourt.
 if(v[0]<-362||v[0]>-323||v[2]<-182||v[2]>-119)return null;
 // The source ribbon is a single quad. Read its two centre points from
 // opposite corners, so adjacent guides follow the junction even if their
 // generated edge IDs change on the next map bake.
 const ends=[[0,40],[8,16]].map(([a,b])=>[(v[a]+v[b])/2,(v[a+2]+v[b+2])/2]);
 if(!officeSourcePath)officeSourcePath=Y.CAMPUS.features.find(f=>f.properties.id==='way/240825508')?.geometry.coordinates;
 if(!officeSourcePath)return null;
 let moved=false;
 for(let i=0;i<2;i++){
  const joint=officeSourcePath.findIndex(p=>Math.abs(p[0]-ends[i][0])<.001&&Math.abs(p[1]-ends[i][1])<.001);
  if(joint>=0){ends[i]=path.points[joint];moved=true;}
 }
 return moved?Y.Landscape42.warp(Y.Geo.ribbon(ends,1.8,.32)):null;
}
// The public footway turns along the library's north annex. Its mapped
// northeast bend puts the south edge of the paving through the stone plinth.
// Fit the two turns outside the wall visible in the winter aerial. Individual
// kerbs are in shade, so these small offsets are display estimates.
const libraryPathId='way/1099363912';
const libraryFootway=Y.CAMPUS?.features?.find(f=>f.properties.id===libraryPathId);
function libraryBend(p){
 if(Math.abs(p[0]-61.875)<.001&&Math.abs(p[1]-88.050)<.001)return [61.875,86.50];
 if(Math.abs(p[0]-31.172)<.001&&Math.abs(p[1]-89.716)<.001)return [31.172,88.916];
 return p;
}
function libraryPassage(points){
 const line=points.map(libraryBend);
 return line.some((p,i)=>p!==points[i])?line:null;
}
if(libraryFootway){
 const line=libraryPassage(libraryFootway.geometry.coordinates);
 if(line)libraryFootway.properties.modelPlan={type:'LineString',coordinates:line};
}
// Across the lane the ancient-books branch has a glazed revolving door;
// the opposite way runs into the main library's north wing. The original
// survey endpoints stay in the source. Street paving continues under the incline to the porch lip or
// facade, while the visitor stops clear of the actual door leaves and wall.
const libraryArrivals=new Map([
 ['way/1165051997',{mapped:[-53.915,65.199],paving:[-53.85819,68.69390],stop:[-53.8620,68.46]}],
 ['way/1165051998',{mapped:[-47.442,113.066],paving:[-47.68528,107.29912],stop:[-47.70001,106.95]}]
]);
const libraryArrivalWays=(Y.CAMPUS?.features||[]).filter(f=>libraryArrivals.has(f.properties.id));
function libraryArrival(source,points,paving=false){
 const site=libraryArrivals.get(source);
 if(!site||points.length!==2)return null;
 const index=points.findIndex(p=>Math.hypot(p[0]-site.mapped[0],p[1]-site.mapped[1])<.002);
 if(index<0)return null;
 const line=points.slice();
 line[index]=paving?site.paving:site.stop;
 return line;
}
// At No.64 the original two-metre ribbon overlaps the southwest plinth.
// This display bend clears that corner and meets both original road nodes.
const yannan64Way='way/1153752221',yannan53Way='way/1192032419',yannanLane='way/866277590';
const yannanFrontWays=(Y.CAMPUS?.features||[]).filter(f=>[yannan64Way,yannan53Way,yannanLane].includes(f.properties.id));
// The 2026 walking footage shows the No.53 branch crossing the south lawn
// to the porch. Fit its curve between the existing lane and the built steps.
// The centre of the lowest tread and its local axes come from the placed box.
const yannan53Tread=[-37.35298,337.30798],treadAngle=.027003;
function yannan53Stone(across,depth){
 const c=Math.cos(treadAngle),s=Math.sin(treadAngle);
 return [yannan53Tread[0]+across*c-depth*s,yannan53Tread[1]+across*s+depth*c];
}
const yannanLaneDx=.273/Math.hypot(.273,31.234),yannanLaneDz=31.234/Math.hypot(.273,31.234);
const yannanJunction=[-62.029+3.9*yannanLaneDx,334.958+3.9*yannanLaneDz];
const acrossLane=d=>[yannanJunction[0]+d*yannanLaneDz,yannanJunction[1]-d*yannanLaneDx];
const yannan53Curve=[acrossLane(2),[-57.4,339.15],[-54.15,339.64],[-50.60,339.83],
 [-46.75,339.83],[-42.9,339.91],[-40.63,339.94],[-39.19,339.71],[-38.43,339.24],
 yannan53Stone(-.90,1.36)];
const yannan53Porch={source:yannan53Way,owner:263,guideWidth:1.1,
 paving:[acrossLane(1),...yannan53Curve,yannan53Stone(-.90,.155)],
 route:[yannanJunction,...yannan53Curve,yannan53Stone(-.90,-2.16)]};
function yannanFrontPassage(source,points){
 if(source===yannan64Way&&points.length===2)return [points[0],[-164.1,416.18],points[1]];
 if(source===yannan53Way&&points.length===2)return points[0][0]<points[1][0]?yannan53Porch.route:yannan53Porch.route.slice().reverse();
 if(source!==yannanLane||!points.some(p=>Math.hypot(p[0]+62.029,p[1]-334.958)<.001))return null;
 return points.map(p=>Math.hypot(p[0]+62.029,p[1]-334.958)<.001?yannanJunction:p);
}
for(const f of yannanFrontWays){
 const q=f.properties,coordinates=q.id===yannan53Way?yannan53Porch.paving:
  yannanFrontPassage(q.id,f.geometry.coordinates);
 q.modelPlan={type:'LineString',coordinates};
 if(q.id===yannan53Way)q.modelPlanWidth=1.40;
 const xs=coordinates.map(p=>p[0]),zs=coordinates.map(p=>p[1]);
 q.modelPlanBounds=[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)];
}
// The original paths end at footprint vertices. The photographed entries are
// offset along their walls. The toe, threshold and transverse axis below are
// registered to the placed stone courses. The short approach alignments are fitted.
function humanitiesDoor(id,source,origin,out,toe,stop,back,half) {
 const length=Math.hypot(...out),dx=out[0]/length,dz=out[1]/length;
 const point=(u,d)=>[origin[0]+u*dz+d*dx,origin[1]-u*dx+d*dz];
 return {id,source,toe,stop,back,half,point};
}
const humanitiesDoors=new Map([
 humanitiesDoor(296,'way/1151417003',[154.13942,-459.87405],[-3.478228,.389778],3.02,-3.35,-4,3.5),
 humanitiesDoor(308,'way/1151417004',[109.34214,-456.90756],[3.465010,-.493665],3.02,-3.35,-4,3.5),
 humanitiesDoor(312,'way/1151417005',[138.19588,-366.93304],[.043234,.317066],.64,-.25,-.80,2.375),
 humanitiesDoor(397,'way/1151417006',[124.42404,-350.57571],[.655695,-.075257],.33,-.90,-1.46,1.85)
].map(s=>[s.source,s]));
const humanitiesWays=(Y.CAMPUS?.features||[]).filter(f=>humanitiesDoors.has(f.properties.id));
function humanitiesPassage(source,points,pavement=false) {
 const site=humanitiesDoors.get(source);
 if(!site||points.length!==2)return null;
 const toe=site.point(0,site.toe),dist=p=>Math.hypot(p[0]-toe[0],p[1]-toe[1]);
 const reverse=dist(points[0])<dist(points[1]),start=points[reverse?1:0];
 // Run the final metre square to the nosings. The public way and its node
 // stay in the survey archive; only the visitor path reaches the threshold.
 const path=[start,site.point(0,site.toe+1),pavement?toe:site.point(0,site.stop)];
 return reverse?path.reverse():path;
}
for(const way of [...humanitiesWays,...libraryArrivalWays]){
 const q=way.properties,line=libraryArrival(way.properties.id,way.geometry.coordinates,true)||humanitiesPassage(q.id,way.geometry.coordinates,true);
 if(!line)continue;
 q.modelPlan={type:'LineString',coordinates:line};
 const xs=line.map(p=>p[0]),zs=line.map(p=>p[1]);
 q.modelPlanBounds=[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)];
}
// The survey line enters the partly closed north bay. The middle bay is
// open in the placed gate. Use its axis for the connected road and graph.
const gateWays=(Y.CAMPUS?.features||[]).filter(f=>['way/240825501','way/970687426'].includes(f.properties.id));
const gateWay=gateWays.find(f=>f.properties.id==='way/240825501');
const westGateBuilding=Y.CAMPUS?.features?.find(f=>f.properties.id==='way/226703926');
const gateNodes=new Map();
let gateEastJoin;
function westGateLine(source,points){
 const line=points.map(p=>gateNodes.get(p.join(','))||p);
 if(!line.some((p,i)=>p!==points[i]))return null;
 if(source==='way/970687426'&&gateEastJoin){
  if(line[0]!==points[0])line.splice(1,0,...gateEastJoin);
  else line.splice(line.length-1,0,...[...gateEastJoin].reverse());
 }
 return line;
}
if(gateWay&&westGateBuilding&&Y.ArchitectureAdapter){
 const frame=Y.ArchitectureAdapter.frame(westGateBuilding.geometry,-Math.PI/2);
 const dx=Math.sin(frame.r),dz=Math.cos(frame.r),[x,z]=frame.centre;
 for(const p of gateWay.geometry.coordinates){
  const d=(p[0]-x)*dx+(p[1]-z)*dz;
  gateNodes.set(p.join(','),[x+d*dx,z+d*dz]);
 }
 const approach=gateWays.find(f=>f!==gateWay);
 if(approach){
  const [a,b,c]=approach.geometry.coordinates,exit=gateNodes.get(a.join(','));
  // Smooth cubic Hermite S-curve leaving the West Gate bay along (-dx, -dz)
  // and merging cleanly into the continuation tangent at node b.
  const start=[exit[0]-dx*.65,exit[1]-dz*.65];
  const endTx=c?c[0]-b[0]:(b[0]-start[0]),endTz=c?c[1]-b[1]:(b[1]-start[1]);
  const endL=Math.hypot(endTx,endTz)||1,span=Math.hypot(b[0]-start[0],b[1]-start[1]);
  const m0=[-dx*span*.48,-dz*span*.48],m1=[endTx/endL*span*.48,endTz/endL*span*.48];
  gateEastJoin=[];
  for(let k=0;k<=5;k++){
   const t=k/6,t2=t*t,t3=t2*t;
   const h00=2*t3-3*t2+1,h10=t3-2*t2+t,h01=-2*t3+3*t2,h11=t3-t2;
   gateEastJoin.push([h00*start[0]+h10*m0[0]+h01*b[0]+h11*m1[0],h00*start[1]+h10*m0[1]+h01*b[1]+h11*m1[1]]);
  }
 }
 for(const f of gateWays){
  const points=westGateLine(f.properties.id,f.geometry.coordinates);
  f.properties.modelPlan={type:'LineString',coordinates:points};
  const xs=points.map(p=>p[0]),zs=points.map(p=>p[1]);
  f.properties.modelPlanBounds=[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)];
 }
}
// The lawn spurs end on the mapped hall walls. At these four open gates the
// walk can continue through the outdoor court, with standing room at its end.
// At Three the 2017 east-gate photo shows the left leaf opening inward.
const jingyuanCourts=new Map([
 ['way/1192032411',{owner:165,west:true,width:1.4}],
 ['way/1192032413',{owner:167,west:true,width:.40}],
 ['way/1192032414',{owner:168,west:false,width:1.2}],
 ['way/1192032415',{owner:169,west:false,width:1.4}]
]);
function jingyuanPassage(source,points,pavement=false){
 const court=jingyuanCourts.get(source);
 if(!court||points.length!==2)return null;
 const [a,b]=points,reverse=court.west?a[0]<b[0]:a[0]>b[0];
 const [road,wall]=reverse?[b,a]:[a,b];
 const dx=wall[0]-road[0],dz=wall[1]-road[1],length=Math.hypot(dx,dz);
 // Keep the hall entrance and its forecourt visible at portrait walking FOV.
 const setback=5.4;
 const stop=pavement?wall:[wall[0]-setback*dx/length,wall[1]-setback*dz/length];
 const path=[road];
 if(court.owner===167){
  // Gate frame registered to the two standing red jambs. Approach the open
  // half of the threshold, then turn around the inward-projecting leaf.
  const angle=1.58390175,c=Math.cos(angle),s=Math.sin(angle);
  const point=(u,d)=>[-200.44177+c*u+s*d,232.42163-s*u+c*d];
  path.push(point(-.55,1.35),point(-.55,-.25),point(-.30,-1.45),
   point(-.30,-2.30),[road[0]+dx*.29,road[1]+dz*.29]);
 }
 path.push(stop);
 return reverse?path.reverse():path;
}
const jingyuanWays=(Y.CAMPUS?.features||[]).filter(f=>jingyuanCourts.has(f.properties.id));
for(const way of jingyuanWays){
 const q=way.properties,points=way.geometry.coordinates,coordinates=jingyuanPassage(q.id,points,true);
 q.modelPlan={type:'LineString',coordinates};
 const xs=coordinates.map(p=>p[0]),zs=coordinates.map(p=>p[1]);
 q.modelPlanBounds=[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)];
}
function fittedPassage(source,points){
 if(jingyuanCourts.has(source))return jingyuanPassage(source,points);
 if(source===yannan64Way||source===yannan53Way||source===yannanLane)return yannanFrontPassage(source,points);
 if(source==='way/240825501'||source==='way/970687426'){
  return westGateLine(source,points);
 }
 if(humanitiesDoors.has(source))return humanitiesPassage(source,points);
 const westEntrance=Y.FangWestEntrance?.passage(source,points)||Y.MengWestEntrance?.passage(source,points);
 if(westEntrance)return westEntrance;
 const westRestaurant=Y.ShaoyuanRestaurantApproach?.passage(source,points);
 if(westRestaurant)return westRestaurant;
 if(libraryArrivals.has(source))return libraryArrival(source,points);
 if(source===libraryPathId)return libraryPassage(points);
 return points.length===2&&Y.QiuNorthPlaza?.westPassage?.(source,...points);
}
function fittedWays(){
 return [libraryFootway,...libraryArrivalWays,...yannanFrontWays,...humanitiesWays,...jingyuanWays,Y.FangWestEntrance?.way,Y.MengWestEntrance?.way,Y.ShaoyuanRestaurantApproach?.way,...(Y.QiuNorthPlaza?.westWays||[])].filter(f=>f?.properties.modelPlan);
}
function footwayGuide(g){
 const v=g.v;
 if(v.length!==48)return null;
 for(const f of fittedWays()){
  const [xmin,zmin,xmax,zmax]=f.properties.bounds;
  if(v[0]<xmin-1||v[0]>xmax+1||v[2]<zmin-1||v[2]>zmax+1)continue;
  const ends=[[0,40],[8,16]].map(([a,b])=>[(v[a]+v[b])/2,(v[a+2]+v[b+2])/2]);
  // Several guide ribbons can start at one junction. The bounding box
  // only narrows the search; both ends must identify this source segment.
  const points=f.geometry.coordinates;
  const same=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<.002;
  const owns=points.slice(1).some((b,i)=>same(points[i],ends[0])&&same(b,ends[1])||
   same(points[i],ends[1])&&same(b,ends[0]));
  if(!owns)continue;
  const line=fittedPassage(f.properties.id,ends);
  if(line)return Y.Landscape42.warp(Y.Geo.ribbon(line,f.properties.id===yannan53Way?yannan53Porch.guideWidth:jingyuanCourts.get(f.properties.id)?.width||1.8,.32));
 }
 return null;
}
// Match both triangles of each original segment before replacing it. Building
// a ribbon for the whole way keeps neighbouring mitres identical, including
// when a single route edge gains bends beside the arena booth.
function fitPavedWays(src,roads=false){
 const starts=new Map();
 for(const f of roads?gateWays.filter(f=>f.properties.modelPlan):fittedWays()){
  const {width,modelPlan,id}=f.properties,points=f.geometry.coordinates;
  const ribbon=(line,w=width)=>Float32Array.from(Y.Geo.ribbon(line,w,.12).v);
  const entrance=[Y.ShaoyuanRestaurantApproach,Y.FangWestEntrance,Y.MengWestEntrance].find(site=>site?.source===id);
  const pavement=entrance?.paving||modelPlan.coordinates;
  const original=ribbon(points),fitted=ribbon(pavement,f.properties.modelPlanWidth||width);
  let offset=0;
  for(let j=1;j<points.length;j++){
   const count=fittedPassage(id,[points[j-1],points[j]])?.length||2;
   const old=original.subarray((j-1)*48,j*48),end=offset+(count-1)*48;
   const next=fitted.subarray(offset,end);offset=end;
   if(next.length===48&&old.every((n,i)=>n===next[i]))continue;
   if(!starts.has(old[0]))starts.set(old[0],[]);
   starts.get(old[0]).push({old,next});
  }
 }
 const parts=[];let from=0;
 for(let i=0;i<src.length;i+=24){
  const match=starts.get(src[i])?.find(({old})=>old.every((n,k)=>k%8>2||n===src[i+k]));
  if(!match)continue;
  const replacement=new Float32Array(match.next.length);
  for(let j=0;j<replacement.length;j+=48){
   replacement.set(src.subarray(i,i+48),j);
   for(let k=j;k<j+48;k+=8){
    replacement[k]=match.next[k];replacement[k+2]=match.next[k+2];
   }
  }
  parts.push(src.subarray(from,i),replacement);from=i+48;i+=24;
 }
 if(!parts.length)return src;
 parts.push(src.subarray(from));
 const result=new Float32Array(parts.reduce((n,p)=>n+p.length,0));
 let offset=0;for(const part of parts){result.set(part,offset);offset+=part.length;}
 return result;
}
// The west entrance to Centennial Hall plaza crosses from a narrow footway
// onto the existing flagstones. Guide pedestrians along the open side of
// the stone planter; its walls and the surveyed OSM line remain independent.
const hallPathId='way/1098564182',hallStart=[43.095,429.282],hallEnd=[51.405,419.111];
const hallBends=[[47.524,423.861],[49.768,423.564],[50.408,422.860]];
const sameHallPoint=(a,b)=>Math.abs(a[0]-b[0])<.001&&Math.abs(a[1]-b[1])<.001;
function hallPassage(a,b){
 if(sameHallPoint(a,hallStart)&&sameHallPoint(b,hallEnd))return [a,...hallBends,b];
 if(sameHallPoint(a,hallEnd)&&sameHallPoint(b,hallStart))return [a,...hallBends.slice().reverse(),b];
 return null;
}
const hallFootpath=Y.CAMPUS?.features?.find(f=>f.properties.id===hallPathId);
if(hallFootpath){
 const original=hallFootpath.geometry.coordinates,points=[original[0]];
 for(let i=1;i<original.length;i++){
  const line=hallPassage(original[i-1],original[i]);
  points.push(...(line?line.slice(1):[original[i]]));
 }
 hallFootpath.properties.modelPlan={type:'LineString',coordinates:points};
}
function hallGuide(g){
 const v=g.v;
 if(v.length!==48||v[0]<41||v[0]>53||v[2]<417||v[2]>431)return null;
 const centre=(a,b)=>[(v[a]+v[b])*.5,(v[a+2]+v[b+2])*.5];
 const points=hallPassage(centre(0,40),centre(8,16));
 if(!points)return null;
 const strip=Y.Geo.ribbon(points,1.8,.32);
 // Only the active route indicator narrows on the bend. Its ends join the
 // unchanged neighbouring strips, and the complete plaza remains visible.
 const corner=[0,1,1,0,1,0];
 for(let i=0;i<strip.v.length;i+=8){
  const index=Math.floor(i/48)+corner[(i/8)%6];
  if(index===0||index===points.length-1)continue;
  const [x,z]=points[index];
  strip.v[i]=x+(strip.v[i]-x)*.60;
  strip.v[i+2]=z+(strip.v[i+2]-z)*.60;
 }
 return Y.Landscape42.warp(strip);
}
// The south broad stair continues west onto the court paving. Its mapped
// endpoints already fall on the upper landing and beyond the final riser.
function newSunSouthPassage(edge){
 if(edge.source!=='way/1157605809'||!Y.NewSunNorthCourt)return null;
 const model=Y.StudentCenterSouth46,flight=Y.NewSunNorthCourt.southUpper;
 const a=edge.points[0],b=edge.points.at(-1),forward=model.local(a)[0]>model.local(b)[0];
 const [street,court]=forward?[a,b]:[b,a];
 const v=model.local(street)[1];
 const line=[street,model.world([flight.end-.50,v]),court];
 return forward?line:line.reverse();
}
// The public way still ends at the cadastral wall. In the east courtyard
// its walking line follows the paved aisle to the photographed glass doors.
function huangEastPassage(edge){
 const steps=Y.ScienceTeachingEastSteps;
 if(edge.source!=='way/1159305375'||!steps?.visitorStop||!steps.approachTurn)return null;
 const path=Y.ScienceTeachingEastYard?.approachPoints||[];
 const points=edge.points.slice(),same=(p,x,z)=>Math.abs(p[0]-x)<.001&&Math.abs(p[1]-z)<.001;
 if(points.some(p=>same(p,297.274,180.020)))return points.map(p=>same(p,297.274,180.020)?steps.visitorStop:steps.approachTurn);
 if(same(points[points.length-1],303.158,180.031))return [points[0],...path,steps.approachTurn];
 if(same(points[0],303.158,180.031))return [steps.approachTurn,...Array.from(path).reverse(),points.at(-1)];
 return null;
}
// A mapped footway ends on the wall line. Finish on the last stone surface
// with room for a standing visitor, leaving the closed door in front of them.
const herenCourt=[81.971318467,598.854808781],southCourt=[87.812,699.684];
const academicDoors=new Map([
 [10,{door:[81.202,574.209],court:herenCourt,stop:.70,road:'way/1153752222'}],
 [13,{door:[61.495,600.508],court:herenCourt,stop:.70,road:'way/1153752224'}],
 [9,{door:[82.748,623.7365],court:herenCourt,stop:.70,road:'way/1153752223'}],
 [11,{door:[86.992,680.541],court:southCourt,stop:.83,road:'way/1160812188'}],
 [14,{door:[66.649,700.483],court:southCourt,stop:.70,road:'way/1160812187'}],
 [12,{door:[89.665,725.71],court:southCourt,stop:.83,road:'way/1160812189'}]
]);
const academicRoads=new Map(Array.from(academicDoors,([id,s])=>[s.road,id]));
academicRoads.set('way/1160812190',12);
function academicEdgeOwner(source){return academicRoads.get(source);}
function academicEndpoint(p,s){
 const fork=s===academicDoors.get(12)&&sameHallPoint(p,[89.563,724.3]);
 if(!fork&&!sameHallPoint(p,s.door))return null;
 const [x,z]=s.door,dx=s.court[0]-x,dz=s.court[1]-z,len=Math.hypot(dx,dz);
 // No.24's side lane joins on the pavement just in front of its lowest
 // nosing. The last short edge ascends all three steps on the north axis.
 const offset=fork?2.18:s.stop;
 return [x+dx*offset/len,z+dz*offset/len];
}
// Both mapped Xueyi spurs end at a closed doorway. Their last half metre
// is still on the rendered exterior landing. Leave space to stand and turn.
const xueyiLandings=new Map([
 ['way/1159305405',{wall:[-196.027,646.820],landing:[-196.008,647.320]}],
 ['way/1159305412',{wall:[-158.894,636.416],landing:[-158.395,636.393]}]
]);
const walkingGraphs=new WeakMap();
function walkingGraph(graph){
 const fitted=Y.Water392Road316;
 if(!fitted||!graph||graph.polylineEdges)return graph;
 if(walkingGraphs.has(graph))return walkingGraphs.get(graph);
 const edges=graph.edges.slice(),costs=new Map(),polylineEdges=new Set(),movedNodes=new Map();
 const checkpoint=resourceScreen();
 // The mapped gate way identifies its topological node. Move all incident
 // endpoints by node ID; distinct nodes may legitimately share coordinates.
 if(checkpoint)for(const e of graph.edges){
  if(e.source!=='way/595592769')continue;
  for(const [id,p] of [[e.a,e.points[0]],[e.b,e.points.at(-1)]]){
   if(Math.hypot(p[0]-checkpoint.p[0],p[1]-checkpoint.p[1])<.001)movedNodes.set(id,checkpoint.centre);
  }
 }
 // Fit the shared bridge nodes before updating any incident edge, including
 // the closed indoor approach. Keep source geometries and edge IDs for the map.
 const entrancePath=Y.BeigongGarden?.path68;
 if(entrancePath)for(const edge of graph.edges){
  if(edge.source!=='way/240825508')continue;
  const [west,east]=entrancePath.points;
  const westFirst=edge.points[0][0]<edge.points.at(-1)[0];
  movedNodes.set(edge.a,westFirst?west:east);
  movedNodes.set(edge.b,westFirst?east:west);
 }
 for(const edge of graph.edges){
  const dining=xueyiLandings.get(edge.source);
  if(dining){
   for(const [id,p] of [[edge.a,edge.points[0]],[edge.b,edge.points.at(-1)]]){
    if(sameHallPoint(p,dining.wall))movedNodes.set(id,dining.landing);
   }
  }
  const s=academicDoors.get(academicEdgeOwner(edge.source));
  if(!s)continue;
  for(const [node,p] of [[edge.a,edge.points[0]],[edge.b,edge.points.at(-1)]]){
   const q=academicEndpoint(p,s);
   if(q)movedNodes.set(node,q);
  }
 }
 const courtPaths=new Map();
 for(const edge of graph.edges){
  const line=honghuWestWalk.passage(edge)||Y.LiMemorialWalk?.passage(edge)||Y.CentennialPorch?.passage?.(edge.source,edge.points)||fittedPassage(edge.source,edge.points)||Y.YiyuanEntrance?.passage(edge.source,edge.points)||Y.JiayuanNorthTerrace?.passage(edge)||Y.YannanFocus?.passage(edge)||huangEastPassage(edge)||Y.TeachingCourtyard?.passage(edge)||Y.CijiGate?.passage(edge)||Y.NewSunNorthCourt?.passage(edge.source,edge.points)||newSunSouthPassage(edge);if(!line)continue;
  courtPaths.set(edge.id,line);polylineEdges.add(edge.id);
  if(line[0]!==edge.points[0])movedNodes.set(edge.a,line[0]);
  if(line.at(-1)!==edge.points.at(-1))movedNodes.set(edge.b,line.at(-1));
 }
 for(const edge of graph.edges){
  // A route ending on the Qiu terrace must retain the fitted bends of its
  // entire approach, so its final sample and deck span end at the same metre.
  if(edge.qiuLanding||edge.healthWalk||edge.xiaoyunBends)polylineEdges.add(edge.id);
  if(edge.source===hallPathId&&edge.points.length===2){
   const points=hallPassage(edge.points[0],edge.points[1]);
   if(points){
    const length=points.slice(1).reduce((n,p,i)=>n+Math.hypot(p[0]-points[i][0],p[1]-points[i][1]),0);
    edges[edge.id]={...edge,points,length};costs.set(edge.id,length);polylineEdges.add(edge.id);
   }
  }
  const porch=Y.ScienceOneForecourt?.passage(edge);
  if(porch){
   const points=porch.points,length=points.slice(1).reduce((n,p,i)=>n+Math.hypot(p[0]-points[i][0],p[1]-points[i][1]),0);
   edges[edge.id]={...edge,points,length};costs.set(edge.id,length);movedNodes.set(porch.jointNode,Y.ScienceOneForecourt.joint);
   continue;
  }
  if(courtPaths.has(edge.id)||movedNodes.has(edge.a)||movedNodes.has(edge.b)){
   const points=courtPaths.get(edge.id)||edge.points.slice();
   if(movedNodes.has(edge.a))points[0]=movedNodes.get(edge.a);
   if(movedNodes.has(edge.b))points[points.length-1]=movedNodes.get(edge.b);
   const length=points.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p[0]-points[i][0],p[1]-points[i][1]),0);
   edges[edge.id]={...edge,points,length};costs.set(edge.id,length);
  }
  if(edge.source!==fitted.source.get(243)&&edge.source!==fitted.source.get(481))continue;
  polylineEdges.add(edge.id);
  for(const [id,centre,pass] of gardenPassages){
   if(fitted.source.get(id)!==edge.source)continue;
   const k=edge.points.findIndex(p=>Math.hypot(p[0]-centre[0],p[1]-centre[1])<.00001);
   if(k<1||k>=edge.points.length-1)continue;
   const points=[...edge.points.slice(0,k),...pass,...edge.points.slice(k+1)];
   const length=points.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p[0]-points[i][0],p[1]-points[i][1]),0);
   edges[edge.id]={...edge,points,length};costs.set(edge.id,length);
  }
 }
 if(Y.ScienceOneWestFront)for(const edge of graph.edges){
  const path=Y.ScienceOneWestFront.route(edge,edges[edge.id].points);if(!path)continue;
  const points=path.points,length=points.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p[0]-points[i][0],p[1]-points[i][1]),0);
  edges[edge.id]={...edges[edge.id],points,length};costs.set(edge.id,length);
  for(const [id,p] of path.nodes)movedNodes.set(id,p);
 }
 // Playback and the access bake must travel the same centre line, including
 // bends supplied by the prepared graph or inserted by an entrance fitting.
 for(const edge of edges)if(edge.points.length>2)polylineEdges.add(edge.id);
 if(!costs.size){
  const result=polylineEdges.size?{...graph,polylineEdges}:graph;
  walkingGraphs.set(graph,result);return result;
 }
 const nodes=graph.nodes.map(n=>n.links.some(l=>costs.has(l.edge))?
  {...n,p:movedNodes.get(n.id)||n.p,links:n.links.map(l=>costs.has(l.edge)?{...l,cost:costs.get(l.edge)}:l)}:n);
 // A shared physical fork has two logical graph nodes for the two routes.
 const forks=new Map();
 for(const p of [fitted.paths.branch481[0],fitted.paths.branch481.at(-1)]){
  const same=nodes.filter(n=>Math.hypot(n.p[0]-p[0],n.p[1]-p[1])<.00001);
  if(same.length>1)for(const n of same)forks.set(n.id,same);
 }
 const result={...graph,nodes,edges,polylineEdges,forks};walkingGraphs.set(graph,result);return result;
}
// The west Weiming bridge (146) and its approach (147) meet on the same
// source node. Independent Float32 triangulations leave a few micrometres
// between their cap and the existing joint fan. Sample the crossing on both
// sides only inside that cap; neither a lone floor nor the lake is a donor.
function westLakeBridgeJoint(features){
 const bridge=features.find(f=>f.properties.id==='way/272351545');
 const approach=features.find(f=>f.properties.id==='way/272351547');
 if(!bridge||!approach)return null;
 const line=bridge.geometry.coordinates,p=line.at(-1),a=line.at(-2),start=approach.geometry.coordinates[0];
 if(!a||p[0]!==start[0]||p[1]!==start[1])return null;
 const dx=p[0]-a[0],dz=p[1]-a[1],len=Math.hypot(dx,dz);
 if(!len)return null;
 const unit=2**(Math.floor(Math.log2(Math.max(Math.abs(p[0]),Math.abs(p[1]))))-23);
 return {x:p[0],z:p[1],nx:dx/len,nz:dz/len,half:bridge.properties.width/2,probe:4*unit};
}
function jointFloor(j,terrain,x,z,ceiling){
 const dx=x-j.x,dz=z-j.z,normal=dx*j.nx+dz*j.nz,tangent=dz*j.nx-dx*j.nz;
 if(Math.abs(normal)>j.probe/2||Math.abs(tangent)>=j.half-j.probe)return null;
 // A dry bank can also sit under the slit. Compare the two adjacent caps
 // even when the center ray hits that lower surface. The caller keeps the
 // higher reachable layer; both probes still obey the visitor's ceiling.
 const a=terrain.walkFloor(x-j.nx*j.probe,z-j.nz*j.probe,true,ceiling);
 if(a==null)return null;
 const b=terrain.walkFloor(x+j.nx*j.probe,z+j.nz*j.probe,true,ceiling);
 return b!=null&&Math.abs(a-b)<=j.probe?(a+b)/2:null;
}
// Carry a standing visitor along the modeled up escalator. Both the upper
// landing and the ground underneath it may support a walker at the same X/Z.
function attachNongyuanEscalator(walker,features,terrain,{canRide,escalatorTime}){
 const site=Y.NongyuanFocus?.escalator;
 if(!site||!terrain?.hasCourt?.(133))return;
 const hall=features.find(f=>f.properties.pickId===133);
 if(!hall)return;
 const [cx,cz]=hall.properties.centre,co=Math.cos(site.rotation),si=Math.sin(site.rotation);
 const datum=terrain.objectHeight(133,cx,cz);
 function beltCoordinate(x,z){
  const dx=x-cx,dz=z-cz,along=dx*co-dz*si;
  if(along<site.boardingX||along>=site.exitX-1e-7)return null;
  const across=dx*si+dz*co-site.z;
  return Math.abs(across)<=site.width/2?along:null;
 }
 function onTread(x,z,along,feet){
  const run=site.riseEndX-site.riseStartX;
  const fraction=Math.max(0,Math.min(1,(along-site.riseStartX)/run));
  const expected=datum+site.low+(site.high-site.low)*fraction;
  // The level of a horizontal tread differs from the slope by up to half
  // a riser. The current feet must match that actual prepared triangle.
  const tread=terrain.courtFloor(133,x,z,expected+.10);
  return tread!=null&&Math.abs(tread-expected)<=.10&&Math.abs(tread-feet)<=.012;
 }
 if(escalatorTime&&Y.NongyuanTreads){
  walker.visibleFootHeight=(x,z,feet)=>{
   const along=beltCoordinate(x,z);
   if(along==null||!onTread(x,z,along,feet))return feet;
   return datum+Y.NongyuanTreads.supportHeight(site,along,escalatorTime());
  };
 }
 walker.rideEscalator=seconds=>{
  const [x,z]=walker.position,along=beltCoordinate(x,z);
  if(along==null||canRide&&!canRide()||!onTread(x,z,along,walker.supportFloor()))return false;
  const advance=Math.min(site.horizontalSpeed*Math.min(.16,seconds),site.exitX-along);
  if(!(advance>0))return false;
  // The existing swept walking clearance covers this < 0.08 m step. Do not
  // advance the visitor's walking gait while they are standing on the belt.
  return walker.tryStep([x+advance*co,z-advance*si]);
 };
}
function createWalker(D,campus,options={}){
 const F=Y.Footprints;
 // Local queries retain the original footprint predicates. A bounded grid
 // avoids rescanning the whole campus at every movement/boom substep.
 const spatial=(items,bounds)=>{
  const cells=new Map(),wide=[];let lx,ly,rx,ry,last=[];
  for(const f of items){const b=bounds(f),x0=Math.floor(b[0]/24),z0=Math.floor(b[1]/24),x1=Math.floor(b[2]/24),z1=Math.floor(b[3]/24);
   if((x1-x0+1)*(z1-z0+1)>4096){wide.push(f);continue;}
   for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){const key=x+','+z;if(!cells.has(key))cells.set(key,[]);cells.get(key).push(f);}
  }
  return(x0,z0,x1=x0,z1=z0)=>{
   x0=Math.floor(x0/24);z0=Math.floor(z0/24);x1=Math.floor(x1/24);z1=Math.floor(z1/24);
   if((x1-x0+1)*(z1-z0+1)>64)return items;
   if(x0===lx&&z0===ly&&x1===rx&&z1===ry)return last;
   lx=x0;ly=z0;rx=x1;ry=z1;
   if(x0===x1&&z0===z1){const group=cells.get(x0+','+z0);return last=group?(wide.length?wide.concat(group):group):wide;}
   const set=new Set(wide);for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++)for(const f of cells.get(x+','+z)||[])set.add(f);
   return last=[...set];
  };
 };
 // The prepared upper and lower slabs, four columns and north rail replace
 // the solid envelope of this open pavilion when their walk mesh is available.
 const openPavilion=Y.CampusTerrain?.openXiaojingPavilion?D.features.find(f=>f.properties.pickId===390):null;
 const solids=D.features.filter(f=>f.properties.kind==='building'&&f!==openPavilion&&!f.properties.supersededBy43&&!f.properties.precinct32&&f.geometry.type!=='Point');
 // Same excavations that scene-v29.js cuts from its ground plates and ribbons.
 // They include elevated decks; Landscape42.elevation alone is not their floor.
 const terrain=Y.CampusTerrain,westJoint=westLakeBridgeJoint(D.features);
 // A prepared entrance can also correct a mapped building envelope to its
 // surveyed exterior plinth. Older packets retain their own solid footprint.
 for(const entrance of terrain?.buildingPorches||[]){
  if(!entrance.collisionGeometry)continue;
  const index=solids.findIndex(f=>f.properties.pickId===entrance.pickId);
  if(index>=0)solids[index]={...solids[index],geometry:entrance.collisionGeometry};
 }
 const range=Y.WeixiuEastRange;
 if(range){
  const index=solids.indexOf(range.feature);
  if(index>=0)solids[index]={...range.feature,geometry:range.wallGeometry};
 }
 const footprintObstacle=(geometry,kind)=>{
  const points=F.polygons(geometry).flat(2),xs=points.map(p=>p[0]),zs=points.map(p=>p[1]);
  return {geometry,properties:{kind,bounds:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)]}};
 };
 // Use the final placed leaves, hinge stones, posts and masonry for this
 // three-bay gate. Legacy packets retain the mapped building footprint.
 const westGate=terrain?.westGate;
 if(westGate){
  const index=solids.findIndex(f=>f.properties.id==='way/226703926');
  if(index>=0)solids.splice(index,1,...westGate.rings.map(ring=>footprintObstacle({type:'Polygon',coordinates:[ring]},'building')));
 }
 const northAnnex=Y.TeachingFourCourt?.northAnnexFootprint;
 if(northAnnex)solids.push(footprintObstacle({type:'Polygon',coordinates:[[...northAnnex,northAnnex[0]]]},'building'));
 // The physical wall/rail ends come from the same clipped runs as the draw.
 // Open metalwork blocks feet and the camera boom, but admits a sight line.
 if(Y.HuabiaoEnclosures)for(const f of D.features){
  if(f.properties.pickId!==1106&&f.properties.pickId!==1107)continue;
  solids.push(footprintObstacle(Y.HuabiaoEnclosures.footprint(f.properties.pickId,f.properties.centre),'open fence'));
 }
 // The shallow stone lip is below knee height. The planted bed behind it
 // occupies the entire strip between the kerb and the teaching wing.
 for(const ring of Y.ScienceTeachingEastPlanting?.footprints()||[])solids.push(footprintObstacle({type:'Polygon',coordinates:[ring]},'planter'));
 for(const ring of Y.JiayuanNorthPlanting?.footprints()||[])solids.push(footprintObstacle({type:'Polygon',coordinates:[ring]},'planter'));
 for(const geometry of Y.YannanFlowerSteles?.footprints||[])solids.push(footprintObstacle(geometry,'open fence'));
 for(const geometry of Y.YannanFlowerSteles?.retainingFootprints||[])solids.push(footprintObstacle(geometry,'wall'));
 if(Y.LaoziWestGate)solids.push(footprintObstacle(Y.LaoziWestGate.footprint,'monument'));
 const wallWidths={rubble:.42,masonry:.40,'tiled-wall':.36,screen:.09};
 for(const rail of Y.WeimingStoneCrossings?.footprints()||[])solids.push(footprintObstacle(rail.geometry,'open fence'));
 const qiuGate=Y.QiuPlazaRoutes?.gateFootprint();
 if(qiuGate)solids.push(footprintObstacle(qiuGate,'open fence'));
 const checkpoint=D.features.some(f=>f.properties.id===Y.Perimeter335?.gateId)&&resourceScreen();
 if(checkpoint)for(const ring of checkpoint.rings)solids.push(footprintObstacle({type:'Polygon',coordinates:[ring]},'open fence'));
 const fenceRuns=campus.fenceRuns||[];
 const returns=fenceRuns.some(run=>run.campus)&&Y.Perimeter335?.planConnections?Y.Perimeter335.planConnections(D,fenceRuns):[];
 for(const run of [...fenceRuns,...returns]){
  const {a,c,style}=run,opaque=wallWidths[style];
  const width=opaque||(style==='north-rail' ? .26 : run.campus ? .34 : .09);
  const dx=c[0]-a[0],dz=c[1]-a[1],length=Math.hypot(dx,dz);if(!length)continue;
  const nx=-dz*width/(2*length),nz=dx*width/(2*length);
  const ring=[[a[0]+nx,a[1]+nz],[c[0]+nx,c[1]+nz],[c[0]-nx,c[1]-nz],[a[0]-nx,a[1]-nz]];
  ring.push(ring[0]);
  const obstacle=footprintObstacle({type:'Polygon',coordinates:[ring]},opaque?'wall':'open fence');
  if(run.campus&&run.style==='rubble'&&Y.ChangchunFootbridge?.near(...a))obstacle.bridgeWallHeight=run.height;
  solids.push(obstacle);
 }
 // The solid core also keeps a procedural visitor or a graph snap out of
 // these trunks when the prepared root and stem triangles are unavailable.
 for(const tree of campus.trees||[]){
  const officeTrunk=tree.zone==='office-photo42'&&(tree.id===805420||tree.id===805421)&&tree.trunkRadius>0;
  if(!terrain?.fittedPathTrunks?.has(tree.id)&&tree.zone!=='weixiu-observed'&&tree.zone!=='changchun-observed'&&!officeTrunk)continue;
  const [x,z]=tree.point,ring=[];
  for(let i=0;i<10;i++){
   const a=i*Math.PI/5;
   ring.push([x+tree.trunkRadius*Math.cos(a),z+tree.trunkRadius*Math.sin(a)]);
  }
  ring.push(ring[0]);solids.push(footprintObstacle({type:'Polygon',coordinates:[ring]},'trunk'));
 }
 if(Y.StudentCenterSouth46&&Y.NewSunTablet){
  for(const site of [Y.NewSunTablet,Y.NewSunTablet.north]){
   solids.push(footprintObstacle({type:'Polygon',coordinates:[Y.NewSunTablet.bedRing(site)]},'planter'));
  }
 }
 const yannanCourt=Y.YannanHallCourt;
 if(yannanCourt?.contactRing){
  const serviceWing=footprintObstacle({type:'Polygon',coordinates:[yannanCourt.contactRing]},'building');
  serviceWing.properties.pickId=196;solids.push(serviceWing);
 }
 for(const ring of yannanCourt?.wallRings||[]){
  solids.push(footprintObstacle({type:'Polygon',coordinates:[ring]},'retaining wall'));
 }
 const cuts=[Y.Building008,Y.Building080,Y.StudentCenterSouth46,Y.TeachingCourtyard,Y.CentennialPorch,Y.ShaoyuanPortico,Y.LibraryEastEntry,Y.ScienceTwoSouthPorch,Y.NongyuanSouthPorch,Y.NongyuanRoofVolumes,Y.WusiRunningHall].map(q=>q?.walkArea||q?.groundCut).concat(Y.NongyuanSouthPorch?.counterArea||[],terrain?.buildingPorches||[]).filter(Boolean).map(c=>{
  const cut=footprintObstacle({type:'Polygon',coordinates:[c.excavationRing||c.ring]},'excavation');
  cut.owner=c.pickId;return cut;
 });
 const cutByOwner=new Map(),cutsNear=spatial(cuts,c=>c.properties.bounds);
 // A building may have two disjoint public openings, such as the west steps
 // and the east sunken court of Teaching Two. Keep each excavation indexed
 // separately, and admit the building footprint at any of its own openings.
 for(const cut of cuts){
  const existing=cutByOwner.get(cut.owner);
  cutByOwner.set(cut.owner,existing?{owner:cut.owner,geometry:{type:'MultiPolygon',
   coordinates:[...F.polygons(existing.geometry),cut.geometry.coordinates]}}:cut);
 }
 const near=(p,r,g)=>F.inside(p,g)||F.polygons(g).some(poly=>poly.some(ring=>ring.some((a,i)=>F.distSegment(p,a,ring[(i+1)%ring.length])<=r)));
 const inBounds=(x,z,r,b)=>x>=b[0]-r&&z>=b[1]-r&&x<=b[2]+r&&z<=b[3]+r;
 const courtAt=(x,z,r=0)=>cutsNear(x-r,z-r,x+r,z+r).find(c=>inBounds(x,z,r,c.properties.bounds)&&near([x,z],r,c.geometry));
 function courtFloor(c,x,z,ceiling){
  const floor=terrain?.courtFloor?.(c.owner,x,z,ceiling);
  if(floor!=null||!terrain?.hasCourt?.(c.owner)||!F.inside([x,z],c.geometry))return floor;
  // The double-precision cut and its Float32 floor can differ at their shared
  // rim. Only borrow a face inside this same cut, within two coordinate ULPs.
  const pad=2**(Math.floor(Math.log2(Math.max(1,Math.abs(x),Math.abs(z))))-22);
  for(const poly of F.polygons(c.geometry))for(const ring of poly)for(let i=1;i<ring.length;i++){
   const a=ring[i-1],b=ring[i];
   if(F.distSegment([x,z],a,b)>pad)continue;
   const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
   if(!length)continue;
   for(const step of [pad,-pad]){
    const px=x-dz/length*step,pz=z+dx/length*step;
    if(!F.inside([px,pz],c.geometry))continue;
    const h=terrain.courtFloor(c.owner,px,pz,ceiling);
    if(h!=null)return h;
   }
  }
  return floor;
 }
 const supported=(c,x,z)=>{
  // The closed ground-floor entrance is directly under Nongyuan's gallery.
  // A nearby capsule needs support on the visitor's reachable level.
  const nearFeet=c.owner===133&&walker.supportPoint===walker.position&&Math.abs(x-walker.position[0])<1.6&&Math.abs(z-walker.position[1])<1.6;
  return courtFloor(c,x,z,nearFeet?walker.supportY+.32:Infinity)!=null;
 };
 const footprintSamples=(p,r,check)=>check(...p)&&(!r||check(p[0]+r,p[1])&&check(p[0]-r,p[1])&&check(p[0],p[1]+r)&&check(p[0],p[1]-r));
 const cutClear=(c,p,r)=>!!terrain?.hasCourt?.(c.owner)&&footprintSamples(p,r,(x,z)=>!F.inside([x,z],c.geometry)||supported(c,x,z));
 const groundClear=(p,r=0)=>{const c=courtAt(...p,r);return !c||cutClear(c,p,r);};
 const entryRadius=p=>Math.max(12,...cuts.filter(c=>near(p,1.2,c.geometry)).map(c=>Math.max(...c.geometry.coordinates[0].map(q=>Math.hypot(q[0]-p[0],q[1]-p[1])))+12));
 const waters=D.features.filter(f=>f.properties.kind==='water'&&!f.properties.supersededBy43&&f.geometry.type!=='Point');
 // Use the same two wet pockets as the rendered surface without introducing
 // an internal obstacle seam along the former water boundary.
 const lakeIndex=waters.findIndex(f=>f.properties.pickId===252);
 if(lakeIndex>=0&&Y.FishInletWater){
  const lake=waters[lakeIndex],rings=lake.geometry.coordinates;
  waters[lakeIndex]={...lake,geometry:{...lake.geometry,coordinates:[Y.FishInletWater.outline(rings[0]),...rings.slice(1)]}};
 }
 // The model cuts this channel through the mapped island and renders open water there.
 if(Y.Landscape42?.channel)waters.push(footprintObstacle(Y.Landscape42.channel,'water'));
 const channel=Y.KangqiaoChannel;
 if(channel)waters.push(footprintObstacle(channel.bedArea,'water'));
 const obstacles=[...solids,...waters,...cuts];
 const onBridge=(x,z)=>terrain?.walkFloor(x,z,true)!=null||channel?.onDeck(x,z)||Y.LangrunNorthFootbridge?.onDeck(x,z);
 const obstacleQuery=spatial(obstacles,f=>f.properties.bounds),world=D.displayScope45?.bounds;
 let walker;
 function aboveBoundary(obstacle,x,z){
  if(!obstacle.bridgeWallHeight||!walker||!Y.ChangchunFootbridge.near(x,z))return false;
  const deck=terrain?.walkFloor(x,z,true);
  return deck!=null&&deck>terrain.ground(x,z)+obstacle.bridgeWallHeight+.25&&Math.abs(walker.supportFloor()-deck)<.32;
 }
 function clear(p,r=0){
  if(world&&!inBounds(...p,-r,world))return false;
  return !obstacleQuery(p[0]-r,p[1]-r,p[0]+r,p[1]+r).some(f=>{
   if(!inBounds(...p,r,f.properties.bounds)||!near(p,r,f.geometry))return false;
   if(aboveBoundary(f,...p))return false;
   if(f.properties.kind==='excavation')return !cutClear(f,p,r);
   if(f.properties.kind==='water'){const h=Y.YanyuanCore?.Hooks?.isWaterLandingClear;return h?h(f,p,r,F,onBridge,footprintSamples):(!onBridge(...p)||!footprintSamples(p,r,(x,z)=>!F.inside([x,z],f.geometry)||onBridge(x,z)));}
   // Only the building that owns a registered open court can admit its own
   // undercroft. All other building envelopes retain their original clearance.
   const c=cutByOwner.get(f.properties.pickId);
   return !c||!terrain?.hasCourt?.(c.owner)||!near(p,r,c.geometry)||!footprintSamples(p,r,(x,z)=>
    !F.inside([x,z],f.geometry)||supported(c,x,z));
  });
 }
 function crosses(a,b,sight=false){
  const dx=b[0]-a[0],dz=b[1]-a[1],x0=Math.min(a[0],b[0]),x1=Math.max(a[0],b[0]),z0=Math.min(a[1],b[1]),z1=Math.max(a[1],b[1]);
  return obstacleQuery(x0,z0,x1,z1).some(f=>{
   if(sight&&f.properties.kind==='open fence')return false;
   const box=f.properties.bounds;if(x1<box[0]||x0>box[2]||z1<box[1]||z0>box[3])return false;
   return F.polygons(f.geometry).some(poly=>poly.some(ring=>ring.some((c,i)=>{
    const d=ring[(i+1)%ring.length],ex=d[0]-c[0],ez=d[1]-c[1],den=dx*ez-dz*ex;if(Math.abs(den)<1e-10)return false;
    const qx=c[0]-a[0],qz=c[1]-a[1],t=(qx*ez-qz*ex)/den,u=(qx*dz-qz*dx)/den;
    if(t<=1e-7||t>1||u<0||u>1)return false;
    const x=a[0]+t*dx,z=a[1]+t*dz;if(aboveBoundary(f,x,z))return false;
    if(f.properties.kind==='water')return !onBridge(x,z);
    const cut=f.properties.kind==='excavation'?f:cutByOwner.get(f.properties.pickId);
    if(!cut||!terrain?.hasCourt?.(cut.owner)||!near([x,z],.025,cut.geometry))return true;
    // Packed float vertices may miss the exact geographic rim by micrometres.
    const pad=.02/(Math.hypot(dx,dz)||1);
    return !supported(cut,x,z)&&!supported(cut,x+dx*pad,z+dz*pad)&&!supported(cut,x-dx*pad,z-dz*pad);
   })));
  });
 }
 const solidSet=new Set(solids),snapBlocked=p=>obstacleQuery(...p).some(f=>{
  if(!solidSet.has(f)||!inBounds(...p,0,f.properties.bounds)||!F.inside(p,f.geometry))return false;
  const c=cutByOwner.get(f.properties.pickId);return !c||!F.inside(p,c.geometry)||!supported(c,...p);
 });
 const sampleHeight=terrain?.walkHeight||terrain?.height;
 const ground=(x,z)=>(Y.Landscape42?.elevation(x,z)||0)+(sampleHeight?.(x,z)||0);
 const zhihuaBedding=Y.ZhihuaWestPaving?.cut;
 const beddingEdge=zhihuaBedding?.cutPolygons[0],beddingRing=beddingEdge&&[...beddingEdge,beddingEdge[0]];
 // Match the maintained scene's road, lawn and sports surface heights so shoes
 // meet the ground after leaving a road. This adds no geometry to the scene.
 const surfaces=[],fitted=Y.Water392Road316;
 function addPavedFace(ring){
  const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
  const bounds=[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)];
  surfaces.push({properties:{bounds},geometry:{type:'Polygon',coordinates:[[...ring,ring[0]]]},walkOffset:.12});
 }
 if(Y.MengWestEntrance)addPavedFace(Y.MengWestEntrance.apron);
 for(const ring of Y.HumanitiesCourt?.cutPolygons||[])addPavedFace(ring);
 for(const ring of Y.QiuNorthPlaza?.westApron||[])addPavedFace(ring);
 if(fitted&&terrain?.hasFittedPath?.(fitted.source.get(243))){
  // Float32 cap edges on the shared 215/216/243 node miss the logical
  // waypoint by a micrometre. Cover one coordinate ULP when stopping on it.
  const [x,z]=fitted.paths.west243.at(-1),pad=Math.max(Math.abs(x),Math.abs(z))*2**-23;
  addPavedFace([[x-pad,z-pad],[x+pad,z-pad],[x+pad,z+pad],[x-pad,z+pad]]);
 }
 for(const f of D.features){
  const q=f.properties;
  const overpass=Y.ChangchunFootbridge;
  if(overpass&&(q.id===overpass.source||q.id===overpass.teachingLink))continue;
  if(!['road','landscape','sport'].includes(q.kind)||q.supersededBy43||terrain?.hasFittedPath?.(q.id))continue;
  let mesh=Y.ShaoyuanRestaurantApproach&&q.id===Y.ShaoyuanRestaurantApproach.source?
   Y.Geo.ribbon(Y.ShaoyuanRestaurantApproach.paving,q.width,.12):Y.XiaoyunPaths?.walkGeometry(f);
  const northPath=q.id==='way/595764205'&&Y.LangrunNorthPath?.plan(f);
  if(northPath)mesh=Y.Geo.ribbon(northPath.coordinates,q.width,.12);
  if(q.pickId===482&&q.id==='way/1101010421'&&f.geometry.type==='LineString'){
   // Red Lake Road links two garden junctions. Its drawn bends join the
   // neighbouring ribbon edges directly; a round distance cap covers soil.
   mesh=Y.Geo.ribbon(f.geometry.coordinates,q.width,.12);
  }else if(fitted&&fitted.source.has(q.pickId)&&fitted.source.get(q.pickId)===q.id){
   // Older walk packets and procedural scenes use the same fitted ribbons
   // as the renderer. The west perimeter also passes the Red Lake ground cut.
   mesh=fitted.roadGeometry(f);
   if(Y.Honghu242)mesh=Y.Honghu242.descriptor.clip(mesh);
  }
  if(mesh){
   for(let i=0;i<mesh.v.length;i+=24){
    const ring=[0,8,16].map(j=>[mesh.v[i+j],mesh.v[i+j+2]]);
    addPavedFace(ring);
   }
  }else{
   const walkOffset=q.kind==='landscape'?.08:q.kind==='road'?.10:q.tags?.leisure==='track'||/体育场/.test(q.label)?.15:.20;
   const fittedPlan=jingyuanCourts.has(q.id)||gateWays.includes(f)||humanitiesDoors.has(q.id)||libraryArrivals.has(q.id)||q.id===libraryPathId||yannanFrontWays.includes(f)||Y.QiuNorthPlaza?.westWays?.includes(f);
   const porch=Y.FangWestEntrance?.way===f?Y.FangWestEntrance:Y.MengWestEntrance?.way===f?Y.MengWestEntrance:null;
   const geometry=porch?{type:'LineString',coordinates:porch.paving}:fittedPlan&&q.modelPlan?q.modelPlan:f.geometry;
   const properties=(porch||fittedPlan)&&q.modelPlanBounds?{...q,bounds:q.modelPlanBounds,width:q.modelPlanWidth||q.width}:q;
   surfaces.push({properties,geometry,walkOffset});
  }
 }
 const surfaceQuery=spatial(surfaces,f=>{const q=f.properties,b=q.bounds,w=q.kind==='road'?(q.width||3)/2:0;return[b[0]-w,b[1]-w,b[2]+w,b[3]+w];});
 const coverQuery=spatial(D.landcover||[],f=>[Math.min(...f.ring.map(p=>p[0])),Math.min(...f.ring.map(p=>p[1])),Math.max(...f.ring.map(p=>p[0])),Math.max(...f.ring.map(p=>p[1]))]);
 // The drawn ribbon uses a single shoulder pair at each waypoint. Its
 // slanted ends at bends leave wedges of bare earth inside a round road buffer.
 const roadEdges=new WeakMap();
 function onRoad(p,feature,width){
  if(feature.properties.pickId===234&&Y.YannanSouthPaving?.beyondNorthMouth(p))return false;
  const points=feature.geometry.coordinates;
  let pairs=roadEdges.get(feature);
  if(!pairs){
   // Same centred tangent, finite ends and Float32 corners as Geo.ribbon.
   pairs=new Float32Array(points.length*4);
   for(let i=0;i<points.length;i++){
    const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)];
    const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz)||1;
    const ox=dz/length*width/2,oz=dx/length*width/2,[x,z]=points[i];
    pairs.set([x-ox,z+oz,x+ox,z-oz],i*4);
   }
   roadEdges.set(feature,pairs);
  }
  const [x,z]=p;
  const cross=(i,j)=>(pairs[j]-pairs[i])*(z-pairs[i+1])-(pairs[j+1]-pairs[i+1])*(x-pairs[i]);
  function inside(i,j,k){
   const a=cross(i,j),b=cross(j,k),c=cross(k,i);
   return (a!==0||b!==0||c!==0)&&(a>=0&&b>=0&&c>=0||a<=0&&b<=0&&c<=0);
  }
  for(let i=0;i+7<pairs.length;i+=4){
   const a=i,b=i+4,c=i+6,d=i+2;
   if(x<Math.min(pairs[a],pairs[b],pairs[c],pairs[d])||x>Math.max(pairs[a],pairs[b],pairs[c],pairs[d])||
      z<Math.min(pairs[a+1],pairs[b+1],pairs[c+1],pairs[d+1])||z>Math.max(pairs[a+1],pairs[b+1],pairs[c+1],pairs[d+1]))continue;
   if(inside(a,b,c)||inside(a,c,d))return true;
  }
  // At joined road ends, both independently rounded caps can miss their
  // shared double-precision node. Keep the logical tip on the pavement;
  // the rest of each finite shoulder still follows the actual triangles.
  const pad=Math.max(1,Math.abs(x),Math.abs(z))*2**-23;
  const atTip=tip=>Math.abs(x-tip[0])<=pad&&Math.abs(z-tip[1])<=pad;
  return points.length>=2&&(atTip(points[0])||atTip(points[points.length-1]));
 }
 const surface=(x,z,ceiling=Infinity)=>{
  if(Y.LangrunNorthFootbridge?.onDeck(x,z)){
   const top=Y.LangrunNorthFootbridge.deckHeight;
   return top<=ceiling?top:-Infinity;
  }
  const landing=yannanCourt?.heightAt(x,z);
  if(landing!=null)return landing<=ceiling?landing:-Infinity;
  if(channel?.contains(x,z)){
   const floor=terrain?.walkFloor(x,z,false,ceiling);
   if(floor!=null)return floor;
   if(channel.onDeck(x,z))return ground(x,z)+channel.deckOffset(x,z);
   const bank=channel.sectionAt(x,z);
   if(bank!=null)return bank<=ceiling?bank:-Infinity;
  }
  const cut=courtAt(x,z,.55);
  if(cut&&terrain?.hasCourt?.(cut.owner)){
   const local=courtFloor(cut,x,z,ceiling);
   if(F.inside([x,z],cut.geometry))return local??-Infinity;
   if(local!=null)return Math.max(local,ground(x,z)+.02);
  }
  // At a fresh street position the road continues under this overpass.
  // Once on either ramp, swept steps retain their previous reachable level.
  if(ceiling===Infinity&&Y.ChangchunFootbridge?.near(x,z))ceiling=ground(x,z)+.28;
  let floor=terrain?.walkFloor(x,z,false,ceiling);
  if(westJoint&&terrain?.walkFloor&&Math.abs(x-westJoint.x)<westJoint.half&&Math.abs(z-westJoint.z)<westJoint.half){
   const seam=jointFloor(westJoint,terrain,x,z,ceiling);if(seam!=null)floor=Math.max(floor??-Infinity,seam);
  }
  const court=Y.SiteFabric?.courtHeight?.(x,z);
  // At the two hand-sculpted hills the draw surface has its own triangulation
  // and datum. Keep the registered treads and the low campus base underneath.
  const soil=terrain?.sculptedFloor?.(x,z);
  if(soil!=null&&soil<=ceiling)return Math.max(soil,(sampleHeight?.(x,z)||0)+.02,floor??-Infinity,court??-Infinity);
  if(floor!=null&&Y.MinghePond?.contains(x,z))return floor;
  // The two campus ground skins were excavated here. Only the published
  // stone surface or tread can support a foot inside the bedding polygon.
  if(floor!=null&&zhihuaBedding&&inBounds(x,z,0,zhihuaBedding.bounds)&&
     F.insideRing([x,z],beddingRing))return floor;
  if(floor!=null||court!=null)return Math.max(ground(x,z)+.02,floor??-Infinity,court??-Infinity);
  const p=[x,z];let y=.02;for(const f of coverQuery(x,z))if(F.insideRing(p,f.ring))y=.035;for(const f of surfaceQuery(x,z)){const q=f.properties,b=q.bounds,w=q.kind==='road'?(q.width||3)/2:0;if(x<b[0]-w||x>b[2]+w||z<b[1]-w||z>b[3]+w)continue;if(f.geometry.type==='LineString'){if(onRoad(p,f,w*2))y=Math.max(y,.12);}else if(F.inside(p,f.geometry))y=Math.max(y,f.walkOffset);}return ground(x,z)+y;};
 const cameraGround=(x,z,y)=>{
  if(westGate&&inBounds(x,z,0,westGate.bounds))return surface(x,z);
  const landing=yannanCourt?.heightAt(x,z);
  if(landing!=null)return landing;
  if(channel?.contains(x,z))return surface(x,z,y);
  const c=courtAt(x,z);
  if(c&&terrain?.hasCourt?.(c.owner))return courtFloor(c,x,z,y)??-Infinity;
  const soil=terrain?.sculptedFloor?.(x,z);
  return soil==null?ground(x,z):Math.max(soil,(sampleHeight?.(x,z)||0)+.02);
 };
 // The north approach meets the middle of Nongyuan's level stone apron.
 // At its exposed outer margins, keep feet on the slab above the soil.
 const nongyuanApron=(x,z)=>{
  if(x<156||x>187||z<443||z>449)return false;
  const dx=x-168.451,dz=z-458.596,u=-.998910*dx+.046681*dz,d=-.046681*dx-.998910*dz;
  return u>=-18.10&&u<=11.05&&d>=11.77&&d<=13.77;
 };
 const stepFloor=(walker,q)=>{
  const pavilionStep=openPavilion&&inBounds(...q,0,openPavilion.properties.bounds);
  const rim=Y.HonghuMarker?.stepBounds;
  const southStair=rim&&(inBounds(...q,.20,rim)||inBounds(...walker.position,.20,rim));
  const yannanFlight=yannanCourt&&(yannanCourt.heightAt(...q)!=null||yannanCourt.heightAt(...walker.position)!=null);
  if(!pavilionStep&&!southStair&&!yannanFlight&&!Y.ChangchunFootbridge?.near(...q)&&!Y.ChangchunFootbridge?.near(...walker.position)&&!terrain?.hasWalkWalls(...q)&&!terrain?.hasWalkWalls(...walker.position)&&!courtAt(...q,.55)&&!courtAt(...walker.position,.55))return;
  if(!terrain)return;
  const from=walker.supportFloor(),flight=Y.NewSunBridge?.inFlight(...q);
  // The hillside continues under the exposed stone waist. Test the finished
  // tread before a sideways step so the hidden soil cannot carry the feet.
  let apronTop=null;
  if(nongyuanApron(...q)&&terrain.hasCourt?.(133)){
   const top=terrain.objectHeight(133,...q)+.12;
   const stone=terrain.courtFloor(133,...q,top+.002);
   if(stone!=null&&Math.abs(stone-top)<.002)apronTop=stone;
  }
  const gateStep=westGate&&inBounds(...q,.32,westGate.bounds);
  const next=surface(...q,southStair||pavilionStep||gateStep?Infinity:from+(flight ? .32 : apronTop!=null ? .30 : .26));
  if(apronTop!=null&&next<apronTop-.002)return null;
  if(!Number.isFinite(next)||southStair&&next-from>.26||Math.abs(next-from)>.32||terrain.wallHits(q[0],q[1],next+(flight ? .30 : .23),next+1.68,.22))return null;
  return next;
 };
 const cameraBlocked=(q,y)=>terrain?.wallHits(q[0],q[1],y-.10,y+.10,.14);
 const canStand=(p,feet)=>{
  if(!terrain?.hasWalkWalls(...p))return true;
  feet??=surface(...p);return Number.isFinite(feet)&&!terrain.wallHits(p[0],p[1],feet+(Y.NewSunBridge?.inFlight(...p) ? .30 : .23),feet+1.68,.22);
 };
 walker=new Y.FirstPerson(walkingGraph(campus.network),{ground,surface,cameraGround,stepFloor,cameraBlocked,canStand,blocked:p=>!clear(p,.28)||!groundClear(p,.3),snapBlocked,clear,crosses,groundClear,entryRadius,...options});
 attachNongyuanEscalator(walker,D.features,terrain,options);
 return walker;
}
// Search from the original road junction, along its mapped links. A substitute
// endpoint may move by at most one 24 m campus grid cell along that same graph.
const endpointReach=24, cachedFlags=new WeakMap(), establishedNodes=new WeakMap();
function arrivalNode(graph,p){
 const node=Y.Network.nearest(graph,p);
 // A new point on red paving is an arrival only when explicitly requested.
 // Other campus cards retain their established street junction.
 if(!node||(!node.healthWalk&&!node.mapOnly)||Math.hypot(node.p[0]-p[0],node.p[1]-p[1])<.001)return node;
 if(!establishedNodes.has(graph))establishedNodes.set(graph,{nodes:graph.nodes.filter(n=>!n.healthWalk&&!n.mapOnly)});
 return Y.Network.nearest(establishedNodes.get(graph),p);
}
function nearby(graph,node,position){
 const distances=new Map([[node.id,0]]),pending=[node.id];
 while(pending.length){
  const id=pending.pop(),d=distances.get(id);
  for(const link of graph.nodes[id].links){
   if(graph.nodes[link.to].healthWalk&&!node.healthWalk)continue;
   const next=d+link.cost;
   if(next<=endpointReach&&next<(distances.get(link.to)??Infinity)){
    distances.set(link.to,next);pending.push(link.to);
   }
  }
 }
 return Array.from(distances,([id,along])=>{
  const n=graph.nodes[id];
  return {n,along,gap:Math.hypot(n.p[0]-position[0],n.p[1]-position[1])};
 });
}
function plan(campus,start,end){
 const g=walkingGraph(campus.network),N=Y.Network,a=arrivalNode(g,start),b=arrivalNode(g,end);
 if(!a||!b)return null;
 const routeBetween=(s,t,allowed)=>{
  if(!N.routeNodes)return N.route(g,s.p,t.p,allowed);
  // The ground and upper nodes at a crossing can share X/Z. Retain the
  // chosen storey when trying an alternative endpoint from its own links.
  if(!g.forks?.has(s.id)&&!g.forks?.has(t.id))return N.routeNodes(g,s,t,allowed);
  let best=null;
  for(const from of g.forks.get(s.id)||[s])for(const to of g.forks.get(t.id)||[t]){
   const r=N.routeNodes(g,from,to,allowed);
   if(r&&(!best||r.length<best.length))best=r;
  }
  return best;
 };
 const original=routeBetween(a,b);
 if(!original||!original.length)return original;
 if(!campus.walkAccess){
  if(a.mapOnly||b.mapOnly)original.mapOnly=true;
  return original;
 }
 let flags=cachedFlags.get(campus.walkAccess);
 if(!flags){
  flags=new Uint8Array(g.edges.length);
  for(const code of campus.walkAccess)flags[code>>>2]=code&3;
  cachedFlags.set(campus.walkAccess,flags);
 }
 const allowed=(edge,from)=>(flags[edge]&(g.edges[edge].a===from?1:2))===0;
 if(N.pathEdges(g,original.nodeIds).every((edge,i)=>allowed(edge,original.nodeIds[i])))return original;
 const starts=nearby(g,a,start).filter(({n})=>n.links.some(l=>allowed(l.edge,n.id)));
 const ends=nearby(g,b,end).filter(({n})=>n.links.some(l=>allowed(l.edge,l.to)));
 const pairs=[];
 for(const s of starts)for(const t of ends)pairs.push({s,t,gap:s.gap+t.gap});
 pairs.sort((a,b)=>a.gap-b.gap||a.s.along+a.t.along-b.s.along-b.t.along||a.s.n.id-b.s.n.id||a.t.n.id-b.t.n.id);
 for(const {s,t} of pairs){
  if(s.n===t.n)continue;
  const route=routeBetween(s.n,t.n,allowed);
  if(route)return route;
 }
 // Keep the public map for inspection if none of its local alternatives can
 // carry a pedestrian. The viewer keeps playback disabled for this route.
 original.mapOnly=true;
 return original;
}
Y.WalkNetwork={jingyuanCourts,jingyuanPassage,yannan53Porch,humanitiesDoors,xueyiLandings,academicDoors,academicEdgeOwner,createWalker,plan,walkingGraph,resourceRibbon,beigongGuide,hallGuide,footwayGuide,fitPavedWays};
})(YY);
