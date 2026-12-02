/* North forecourt and the visitor parking aisle beside Science Building 5.
   The 14 Sep 2023 World Imagery acquisition resolves the grey inlay, the
   planted margin and the foot of the main stair. The university traffic
   guide confirms the stone courses and the transition to asphalt. Dimensions
   and colours are image fits. Removable parking equipment is not surveyed. */
(function(Y){'use strict';
const owner=846,footWest=[413.704,441.354],footEast=[459.060,439.300];
const width=Math.hypot(footEast[0]-footWest[0],footEast[1]-footWest[1]);
const ux=(footEast[0]-footWest[0])/width,uz=(footEast[1]-footWest[1])/width;
const world=(u,v)=>[footWest[0]+u*ux-v*uz,footWest[1]+u*uz+v*ux];
const local=([x,z])=>[(x-footWest[0])*ux+(z-footWest[1])*uz,(z-footWest[1])*ux-(x-footWest[0])*uz];

// Each row records distance south along the aisle and its exposed west/east
// edges. Withdraw the paving around the building's curved entrance and beds.
// The west branch stops at the separate switchback. The east return follows
// the outside of the main flight to the inner end of service way 718.
const rows=[
 [-77,18.3,43.6],[-72,17.0,44.0],[-66,14.8,44.6],[-57,14.7,44.6],
 [-48,14.9,44.6],[-45,15.4,44.6],[-44,19.8,44.6],[-28,20.0,44.8],
 [-26,20.2,44.8],[-17,20.1,45.1],[-13,19.0,45.2],[-10,16.2,45.6],
 [-8.2,11.7,46.0],[-7.7,6.5,46.8],[-7.6,-19.1,47.0],[-3,-19.1,48.3],
 [0,-19.0,49.1]
];
const cutPolygons=[],surfaces=[];
function section(v0,v1,left0,right0,left1,right1){
 const chart=[[left0,v0],[right0,v0],[right1,v1],[left1,v1]];
 cutPolygons.push(chart.map(p=>world(...p)));
 surfaces.push({v0,v1,left0,left1,right0,right1});
}
for(let i=1;i<rows.length;i++){
 const [a,l,r]=rows[i-1],[b,m,n]=rows[i];section(a,b,l,r,m,n);
}
// West of the switchback, the 2023 aerial resolves a stone apron between
// the historic garden and the planting margin. Its southern edge is visible
// where the pale flags meet the darker service passage.
const westStart=cutPolygons.length;
section(0,3.3,-19.0,-11.75,-19.0,-12.2);
section(3.3,10.0,-19.0,-12.2,-19.0,-13.6);
section(10.0,12.3,-19.0,-13.6,-19.0,-12.0);
const westApron=cutPolygons.slice(westStart);
section(0,7.6,width,49.1,width,50.2);
section(7.6,16.0,width,50.2,width,50.6);

// Follow the actual south edge of the existing 5.5 m street ribbon, including
// its intermediate nodes. This gives both materials the identical uphill seam.
const street=Y.CAMPUS.features.find(f=>f.properties.pickId===37);
const rim=street.geometry.coordinates.map((p,i,line)=>{
 const a=line[Math.max(i-1,0)],b=line[Math.min(i+1,line.length-1)];
 const dx=b[0]-a[0],dz=b[1]-a[1],s=street.properties.width/(2*Math.hypot(dx,dz));
 return local([p[0]-dz*s,p[1]+dx*s]);
});
const [vEnd,lEnd,rEnd]=rows[0],lStart=17.9,rStart=43.4;
const threshold=[];
for(let i=1;i<rim.length;i++){
 const [a,b]=rim[i-1],[c,d]=rim[i],l=Math.max(lStart,a),r=Math.min(rStart,c);
 if(r<=l)continue;
 const onStreet=u=>[u,b+(d-b)*(u-a)/(c-a)];
 const onApron=u=>[lEnd+(rEnd-lEnd)*(u-lStart)/(rStart-lStart),vEnd];
 const chart=[onStreet(l),onStreet(r),onApron(r),onApron(l)];
 threshold.push(chart);cutPolygons.push(chart.map(p=>world(...p)));
}
const corners=cutPolygons.flat();
const bounds=[Math.min(...corners.map(p=>p[0])),Math.min(...corners.map(p=>p[1])),
 Math.max(...corners.map(p=>p[0])),Math.max(...corners.map(p=>p[1]))];

// Fitted dark stone courses in the exposed aisle. The two side bands and the
// square turns of the central pattern recur in the aerial, including between
// the winter parking rows. No kerb or separately layered decals are involved.
const inlays=[];
function band(l,r,a,b){
 if(b> -77&&a< -.8)inlays.push([l,r,Math.max(a,-77),Math.min(b,-.8)]);
}
for(const [l,r] of [[20.45,21.0],[26.7,27.13],[32.28,32.56],[33.04,33.32],[38.12,38.52],[43.25,43.8]])band(l,r,-77,-.8);
for(let v=-70.8;v<0;v+=13.47){
 const strips=[
  [30.10,37.54,0,.40],[37.04,37.54,0,8.5],[30.2,34.92,2.1,2.53],
  [30.2,30.66,2.1,3.95],[30.2,34.92,5.45,5.91],[34.45,34.92,4.20,5.91],
  [27.15,27.63,3.30,8.48],[27.15,34.95,8.03,8.48]
 ];
 for(const [l,r,a,b] of strips)band(l,r,v+a,v+b);
}
// The aisle's course direction differs slightly from the gym front.
const drift=v=>-.012*v;
function emit(engine){
 const meshes=[new Y.Geo.Geometry(),new Y.Geo.Geometry()];
 const panels=[[],[]],ends=new Map();
 const seam=(m,a,b)=>[m,a[0].toFixed(7),b[0].toFixed(7),a[1].toFixed(7)].join(',');
 const aligned=(a,b,c)=>Math.abs((b[0]-a[0])*(c[1]-b[1])-(c[0]-b[0])*(b[1]-a[1]))<1e-8;
 // Unrelated corners elsewhere across the aisle need not split this slab.
 // Join adjacent runs before clipping them to the terrain triangulation.
 function panel(m,a,b,c,d){
  const at=seam(m,a,b),old=ends.get(at);
  if(old&&aligned(old[0],old[3],d)&&aligned(old[1],old[2],c)){
   ends.delete(at);old[2]=c;old[3]=d;ends.set(seam(m,d,c),old);
  }else{
   const next=[a,b,c,d];panels[m].push(next);ends.set(seam(m,d,c),next);
  }
 }
 function quad(material,chart){
  const points=chart.map(([u,v])=>{const [x,z]=world(u,v);return [x,Y.Landscape42.elevation(x,z)+.12,z];});
  const uv=chart.map(([u,v])=>[(u-drift(v))*.80,v*.60]);
  // Coordinates above are in positive XZ order. Wind top faces toward the sky.
  for(const ids of [[0,2,1],[0,3,2]]){
   const [a,b,c]=ids.map(i=>points[i]);
   if(Math.abs((b[0]-a[0])*(c[2]-a[2])-(c[0]-a[0])*(b[2]-a[2]))>1e-7)
    meshes[material].tri(a,b,c,ids.map(i=>uv[i]));
  }
 }
 for(const chart of threshold)quad(0,chart);
 for(const {v0,v1,left0,left1,right0,right1} of surfaces){
  const left=v=>left0+(left1-left0)*(v-v0)/(v1-v0);
  const right=v=>right0+(right1-right0)*(v-v0)/(v1-v0);
  const levels=new Set([v0,v1]);
  const active=inlays.filter(([, ,a,b])=>a<v1&&b>v0);
  for(const [l,r,a,b] of active){
   if(a>v0)levels.add(a);if(b<v1)levels.add(b);
   // A stripe can enter or leave the edge between silhouette stations.
   for(const edge of [left,right])for(const u of [l,r]){
    const d0=edge(v0)-drift(v0)-u,d1=edge(v1)-drift(v1)-u;
    if(d0*d1<0)levels.add(v0+(v1-v0)*d0/(d0-d1));
   }
  }
  const slices=[...levels].sort((a,b)=>a-b);
  for(let i=1;i<slices.length;i++){
   const a=slices[i-1],b=slices[i],mid=(a+b)/2;
   const bands=active.filter(([, ,lo,hi])=>mid>=lo&&mid<hi).sort((p,q)=>p[0]-q[0]);
   const union=[];
   for(const [l,r] of bands){
    const prev=union[union.length-1];
    if(prev&&prev[1]>=l)prev[1]=Math.max(prev[1],r);else union.push([l,r]);
   }
   const clip=(u,v)=>Math.max(left(v),Math.min(right(v),u+drift(v)));
   function slab(m,l,r){
    if(clip(r,mid)<=clip(l,mid))return;
    panel(m,[clip(l,a),a],[clip(r,a),a],[clip(r,b),b],[clip(l,b),b]);
   }
   let from=-Infinity;
   for(const [l,r] of union){slab(0,from,l);slab(1,l,r);from=r;}
   slab(0,from,Infinity);
  }
 }
 for(const [i,list] of panels.entries())for(const chart of list)quad(i,chart);
 emitCanopy(engine);
 emitWestForecourt(engine);
 for(const [i,key,colour] of [[0,'field','#bcbdb9'],[1,'inlay','#999c9a']])
  engine.add('site-walk-qiu-plaza-'+key,meshes[i],Y.M.identity(),colour,[55,owner,0,0]);
}
// The 20 September 2013 Baidu view 01002200001309200837556575L shows a
// tactile T west of the switchback, outside the booth. Its centre is fitted
// to the visible turn of the planting kerb, not to the east boarding point.
// The 2023-09-14 World Imagery scene resolves the planted margin only.
function emitWestForecourt(engine){
 const G=Y.Geo.Geometry,relief=new G(),kerb=new G(),leaves=new G();
 const point=(u,v,h)=>{
  const [x,z]=world(u,v);return [x,Y.Landscape42.elevation(x,z)+h,z];
 };
 // The northwest photograph shows grey ribs and a wider warning panel.
 // Restrict the three arms to stone visible in the photo and still paved.
 const T=(along,across,h)=>point(-18.3+along-.075*across,-2.22+.075*along+across,h);
 function bar(a,b,offset,branch){
  const p=(s,t,h)=>branch?T(t,s,h):T(s,t,h);
  const low=.1205,high=.126;
  const quad=(...v)=>{if(branch)v.reverse();relief.quad(...v);};
  quad(p(a,offset-.012,high),p(a,offset+.012,high),p(b,offset+.012,high),p(b,offset-.012,high));
  for(const side of [-1,1]){
   const v=[p(a,offset+side*.012,high),p(a,offset+side*.019,low),
    p(b,offset+side*.019,low),p(b,offset+side*.012,high)];
   if(side<0)v.reverse();quad(...v);
  }
 }
 for(const offset of [-.15,-.075,0,.075,.15]){
  for(let a=.375;a<4.3;a+=.3)bar(a,Math.min(a+.282,4.3),offset,false);
  bar(-.70,-.375,offset,false);
  for(let a=.375;a<1.94;a+=.3)bar(a,Math.min(a+.282,1.94),offset,true);
 }
 for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
  const u=i*.078,v=j*.078;
  const ring=(k,r,h)=>T(u+r*Math.cos(k*Math.PI/3),v+r*Math.sin(k*Math.PI/3),h);
  for(let k=0;k<6;k++){
   const a=ring(k,.016,.126),b=ring(k+1,.016,.126);
   relief.tri(T(u,v,.126),b,a);
   relief.quad(a,b,ring(k+1,.022,.1205),ring(k,.022,.1205));
  }
 }
 // The existing campus lawn supplies the soil. Stone follows the two outer
 // edges of the visible grass, clear of the first turn and the boarding slab.
 const west=-11.68,east=-1.70,front=.035,back=1.42;
 function edge(u0,u1,v0,v1){
  const top=[[u0,v0],[u0,v1],[u1,v1],[u1,v0]];
  kerb.quad(...top.map(p=>point(...p,.14)));
  for(let i=0;i<4;i++){
   const a=top[i],b=top[(i+1)%4];
   kerb.quad(point(...b,.14),point(...a,.14),point(...a,.016),point(...b,.016));
  }
 }
 edge(west,east,front,front+.075);
 edge(west,west+.075,front+.075,back);
 // Low, uneven tufts beneath the nose. Fit the silhouette without assigning
 // a species or increasing the height into the lowest rail or ramp opening.
 let seed=13413;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<128;i++){
  const u=west+.23+random()*(east-west-.46),v=front+.20+random()*(back-front-.40);
  for(let j=0;j<5;j++){
   const angle=random()*Math.PI*2,dx=Math.cos(angle),dz=Math.sin(angle);
   const w=.013+.012*random(),spread=.03+.095*random(),high=.075+.11*random();
   const a=point(u-dz*w,v+dx*w,.019),b=point(u+dz*w,v-dx*w,.019);
   const c=point(u+dx*spread,v+dz*spread,high);
   leaves.tri(a,b,c);leaves.tri(c,b,a);
  }
 }
 for(const [name,mesh,color,mat] of [['tactile',relief,'#93948f',24],['kerb',kerb,'#9f9e91',24],['grass',leaves,'#69794c',0]]){
  engine.add('site-verge-qiu-forecourt-'+name,mesh,Y.M.identity(),color,[mat,owner,0,0]);
 }
}
// In the 2017, 2020, 2023 and January 2026 images the metal-clad
// canopy follows the same line along the building's east side, bending west
// at the far end. The traffic guide shows an open arch, transverse frames
// and low side plinths. Interior levels and the building connection are
// unresolved. Fit the visible shell only, keeping both portals open.
const canopyPrefix='qiu-visitor-canopy-';
const canopyWall=key=>key===canopyPrefix+'sheets'||key===canopyPrefix+'plinths';
function emitCanopy(engine){
 const M=Y.M,G=Y.Geo,origin=[429.6,404.5],mouth=[429.8,395.65],angle=.035;
 const run=12.45,radius=3.55,total=run+radius*Math.PI/2;
 const half=3.28,rise=2.69,sill=.66,charts=20;
 const sheets=new G.Geometry(),frames=new G.Geometry(),bases=new G.Geometry();
 function axes(s){
  const turn=Math.max(0,s-run)/radius,theta=angle-turn;
  const dx=Math.sin(angle)*Math.min(run,s)+radius*(Math.cos(theta)-Math.cos(angle));
  const dz=Math.cos(angle)*Math.min(run,s)+radius*(Math.sin(angle)-Math.sin(theta));
  return [mouth[0]+dx-origin[0],mouth[1]+dz-origin[1],Math.cos(theta),-Math.sin(theta)];
 }
 function at(row,u,y){return [row[0]+row[2]*u,y,row[1]+row[3]*u];}
 function arc(row,a,offset){
  return at(row,(half+offset)*Math.sin(a),sill+(rise+offset)*Math.cos(a));
 }
 function normal(row,a,sign){
  return M.norm([sign*row[2]*Math.sin(a)/half,sign*Math.cos(a)/rise,sign*row[3]*Math.sin(a)/half]);
 }
 // An uninterrupted weather skin, split at the actual metal frame faces.
 // The inner face has its own inward normals for views through either mouth.
 function skin(g,start,end,offset,sign){
  const a=axes(start),b=axes(end);
  for(let i=0;i<charts;i++){
   const lo=Math.PI*(i/charts-.5),hi=Math.PI*((i+1)/charts-.5);
   const points=[arc(a,lo,offset),arc(b,lo,offset),arc(b,hi,offset),arc(a,hi,offset)];
   const normals=[normal(a,lo,sign),normal(b,lo,sign),normal(b,hi,sign),normal(a,hi,sign)];
   for(const t of (sign>0?[[0,1,2],[0,2,3]]:[[0,2,1],[0,3,2]]))
    g.tri(...t.map(k=>points[k]),[[0,0],[1,0],[1,1]],t.map(k=>normals[k]));
  }
 }
 function rim(s,front,outer,inner){
  const row=axes(s);
  for(let i=0;i<charts;i++){
   const a=Math.PI*(i/charts-.5),b=Math.PI*((i+1)/charts-.5);
   const q=[arc(row,a,outer),arc(row,b,outer),arc(row,b,inner),arc(row,a,inner)];
   frames.quad(...(front?q:q.reverse()));
  }
 }
 const lengths=new Set([0,run,total]),ribs=[];
 for(let i=0;i<=10;i++){
  const s=i*total/10,width=(i===0||i===10)?.10:.068;
  const a=Math.max(0,s-width/2),b=Math.min(total,s+width/2);
  ribs.push([a,b]);lengths.add(a);lengths.add(b);
 }
 // A smooth quarter-turn links the straight run to the west-facing end.
 for(let i=1;i<12;i++)lengths.add(run+(total-run)*i/12);
 const stations=[...lengths].sort((a,b)=>a-b);
 for(let i=1;i<stations.length;i++){
  const a=stations[i-1],b=stations[i],rib=ribs.some(([l,r])=>(a+b)/2>=l&&(a+b)/2<=r);
  const g=rib?frames:sheets;skin(g,a,b,rib?.045:0,1);skin(g,a,b,rib?-.10:-.045,-1);
 }
 for(const [a,b] of ribs){
  for(const [s,front] of [[a,true],[b,false]]){
   if(s===0||s===total)rim(s,front,.045,-.10);
   else{rim(s,front,.045,0);rim(s,front,-.045,-.10);}
  }
 }
 const plinthLevels=[0,run,...Array.from({length:12},(_,i)=>run+(total-run)*(i+1)/12)];
 for(const side of [-1,1]){
  function edge(s){
   const row=axes(s),outer=side*(half+.13),inner=side*(half-.10);
   // The shared site terrain rises about 14 cm over this run. The low
   // masonry returns extend below the lowest terrain contact at both ends.
   return [at(row,outer,-.15),at(row,outer,sill),at(row,inner,sill),at(row,inner,-.15)];
  }
  for(let i=1;i<plinthLevels.length;i++){
   const a=edge(plinthLevels[i-1]),b=edge(plinthLevels[i]);
   for(let j=0;j<3;j++){const q=[a[j],a[j+1],b[j+1],b[j]];bases.quad(...(side>0?q:q.reverse()));}
  }
  const first=edge(0),last=edge(total);
  bases.quad(...(side>0?first.reverse():first));bases.quad(...(side<0?last.reverse():last));
 }
 const transform=M.transform([origin[0],0,origin[1]],[1,1,1],0);
 for(const [key,mesh,col,mat] of [['sheets',sheets,'#abbbc0',28],['frames',frames,'#788483',29],['plinths',bases,'#969e9b',24]])
  engine.add(canopyPrefix+key,mesh,transform,col,[mat,owner,0,0]);
}
function approach(){
 const p=[440,365],q=world(width/2,0);
 return {p,q,yaw:Math.atan2(q[0]-p[0],p[1]-q[1]),pitch:.075};
}
// The generated eight-bay reference contains ten identical moulded tyres.
// Their common tread/shoulder/pressed-centre profile is fitted between each
// original axle's end planes. The complete scissor-link mesh stays separate.
const wheelKey='perimeter337-qiu-wheels';
const wheelProfile=[
 [-1,.206],[-.923,.286],[-.962,.297],[-.962,.979],[-.892,1],
 [.892,1],[.962,.979],[.962,.297],[.923,.286],[1,.206]
];
function separateWheels(points,axis,gap){
 const groups=[];
 points.sort((a,b)=>a[axis]-b[axis]);
 for(let i=0;i<points.length;i++){
  if(i===0||points[i][axis]-points[i-1][axis]>gap)groups.push([]);
  groups[groups.length-1].push(points[i]);
 }
 return groups;
}
function fitWheels(rows,geometry){
 if(rows.length!==28||rows[21]!==761)return null;
 const points=[];
 for(let i=0;i<geometry.v.length;i+=8)points.push([geometry.v[i],geometry.v[i+1],geometry.v[i+2]]);
 const pairs=separateWheels(points,0,.3).map(column=>separateWheels(column,2,.2));
 if(pairs.length!==17||pairs.some(pair=>pair.length!==2))return null;
 const mesh=new Y.Geo.Geometry(),sides=12,radius=.095,half=.035;
 const rings=wheelProfile.map(([depth,r])=>Array.from({length:sides},(_,i)=>{
  const a=2*Math.PI*i/sides;
  return [radius*r*Math.cos(a),radius*r*Math.sin(a),half*depth];
 }));
 for(let j=0;j<sides;j++){
  const k=(j+1)%sides,last=rings.length-1;
  mesh.tri([0,0,-half],rings[0][k],rings[0][j]);
  mesh.tri([0,0,half],rings[last][j],rings[last][k]);
  for(let i=1;i<rings.length;i++)mesh.quad(rings[i-1][j],rings[i-1][k],rings[i][k],rings[i][j]);
 }
 // Grounding uses the shared #761 gate foundation for every row. Keeping
 // the source wheel centres preserves its two original road-contact levels.
 const wheels=pairs.flat(),data=new Float32Array(wheels.length*28);
 wheels.forEach((part,index)=>{
  const lo=part[0].slice(),hi=lo.slice();
  for(const p of part)for(let axis=0;axis<3;axis++){
   lo[axis]=Math.min(lo[axis],p[axis]);hi[axis]=Math.max(hi[axis],p[axis]);
  }
  const centre=lo.map((v,i)=>(v+hi[i])*.5),scale=lo.map((v,i)=>(hi[i]-v)*.5/(i===2?half:radius));
  data.set(rows,index*28);
  data.set(Y.M.multiply(rows.subarray(0,16),Y.M.transform(centre,scale,0)),index*28);
 });
 return {geometry:mesh,data,count:wheels.length,spatial:Y.Visibility.prepare(data,mesh)};
}
// The two September 2013 views from the north show the booth on the west
// side of the open aisle. Follow the flags east of it, then turn between
// the garden and the arena. The south forks are display fits to the wall.
const servicePath='way/1149802303',gardenPath='way/1159153754';
const westWays=Y.CAMPUS.features.filter(f=>f.properties.id===servicePath||f.properties.id===gardenPath);
const north=[394.215,437.82],fork=[396.966,513.09],turn=[397.256,521.151];
const aisle=[[399.3,442.8],[399.0,448.2],[393.8,469.0]];
const same=(a,b)=>Math.abs(a[0]-b[0])<.001&&Math.abs(a[1]-b[1])<.001;
function westPassage(id,a,b){
 if(id!==servicePath&&id!==gardenPath)return null;
 const fit=p=>same(p,fork)?[395.95,513.09]:same(p,turn)?[396.65,521.151]:p;
 const start=fit(a),end=fit(b);
 if(same(a,north)&&same(b,fork))return [a,...aisle,end];
 if(same(a,fork)&&same(b,north))return [start,...aisle.slice().reverse(),b];
 return start!==a||end!==b?[start,end]:null;
}
for(const f of westWays){
 const src=f.geometry.coordinates,line=[src[0]];
 for(let i=1;i<src.length;i++){
  const segment=westPassage(f.properties.id,src[i-1],src[i]);
  line.push(...(segment?segment.slice(1):[src[i]]));
 }
 f.properties.modelPlan={type:'LineString',coordinates:line};
 const xs=line.map(p=>p[0]),zs=line.map(p=>p[1]);
 f.properties.modelPlanBounds=[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)];
}
Y.QiuNorthPlaza={emit,approach,bounds,cutPolygons,canopyWall,wheelKey,fitWheels,westWays,westPassage,westApron};
})(YY);
