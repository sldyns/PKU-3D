'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),env=vm.createContext({YY:{},Float32Array,Math,Map,Set});
for(const file of ['data','math','geometry','visibility','campus-road-junctions','campus-terrain']){
 vm.runInContext(fs.readFileSync(path.join(app,'src',file+'.js'),'utf8'),env);
}
const Y=env.YY,R=Y.CampusRoadJunctions,shared='roads-pond-ground-cut-5';
const meshes=new Map();
R.emit({add(key,g,matrix,color,meta){meshes.set(key,{g,color,meta});}});
function triangles(g){
 const faces=[];
 for(let k=0;k<g.v.length;k+=24)faces.push([0,8,16].map(i=>[g.v[k+i],g.v[k+i+2],g.v[k+i+1],g.v[k+i+7]]));
 return faces;
}
const cross=(a,b,q)=>(b[0]-a[0])*(q[1]-a[1])-(b[1]-a[1])*(q[0]-a[0]);
function twiceArea(poly){
 let sum=0;
 for(let i=2;i<poly.length;i++)sum+=cross(poly[0],poly[i-1],poly[i]);
 return sum;
}
function overlap(a,b){
 let p=a;
 for(let i=0;i<3;i++){
  const c=b[i],d=b[(i+1)%3],next=[];
  for(let k=0;k<p.length;k++){
   const q=p[k],s=p[(k+1)%p.length],v=cross(c,d,q),w=cross(c,d,s);
   if(v<=0)next.push(q);
   if(v*w<0)next.push([q[0]+(s[0]-q[0])*v/(v-w),q[1]+(s[1]-q[1])*v/(v-w)]);
  }
  p=next;
 }
 return Math.abs(twiceArea(p))/2;
}
function heightAt(faces,point){
 for(const [a,b,c] of faces){
  const det=cross(a,b,c),weights=[cross(b,c,point)/det,cross(c,a,point)/det,cross(a,b,point)/det];
  if(weights.every(w=>w>=-1e-7))return weights[0]*a[2]+weights[1]*b[2]+weights[2]*c[2];
 }
 return null;
}
const original=new Y.Geo.Geometry();
for(const id of [30,31,36,37,62,87,88,417,75]){
 const f=Y.CAMPUS.features.find(f=>f.properties.pickId===id);
 original.v.push(...Y.Geo.ribbon(f.geometry.coordinates,f.properties.width,.12).v);
}
const rows=Float32Array.from([...Y.M.identity(),1,1,1,1,15,0,0,0,0,0,1,1]),bounds=Y.Visibility.prepare(rows,original);
const fit=R.fit(shared,rows,bounds,original);
const road=triangles(meshes.get('site-walk-campus-road-junctions').g);
const sleeves=triangles(meshes.get('roads-pond-junction-approaches').g);
const links=triangles(meshes.get('site-walk-campus-junction-landings').g);
const old=triangles(original);
test('three mapped junctions replace only the ten matched road segments',()=>{
 assert.equal(fit.removedTriangles.length,20);
 const removed=new Set(fit.removedTriangles),expected=[];
 old.forEach((_,i)=>{if(!removed.has(i))expected.push(...original.v.slice(i*24,i*24+24));});
 assert.deepEqual(fit.geometry.v,new Float32Array(expected));
 assert.equal(R.fit(shared,rows,bounds,fit.geometry),null);
 assert.equal(R.fit('footpaths-pond-ground-cut-6',rows,bounds,original),null);
 for(const [key,{meta}] of meshes)assert.equal(meta[0],key.endsWith('landings')?55:15);
 const academic=road.filter(t=>t.every(p=>p[0]>180));
 assert(academic.length&&academic.every(t=>t.every(p=>p[3]===-36)));
 assert(sleeves.some(t=>t.some(p=>p[3]===-36)&&t.some(p=>p[3]===0)),'the first east branch rejoins the ordinary asphalt');
});
test('there is one surface through each road mouth and the gaps beside the teaching promenade are paved',()=>{
 const surfaces=[...road,...sleeves,...links].filter(t=>Math.abs(twiceArea(t))>1e-9);
 for(let i=0;i<surfaces.length;i++){
  assert(twiceArea(surfaces[i])<0,'walk surfaces face upward');
  for(let j=i+1;j<surfaces.length;j++)assert(overlap(surfaces[i],surfaces[j])<.000002,'a lane or promenade end double-covers its neighbour');
 }
 for(const p of [[218.071,372.086],[103.008,436.968],[-305.012,426.277]]){
  assert.equal(heightAt(old,p),null,'the former square corner exposed grass');
  assert(Math.abs(heightAt(road,p)-.12)<.0001,'the fitted turning apron supports the visitor');
 }
 for(const p of [[220.5,366.0],[220.5,372.10]]){
  assert.equal(heightAt(old,p),null);
  const y=heightAt(links,p);
  assert(y>.12&&y<.145,'the two accessible shoulders descend to the street');
 }
 for(const p of [[215.081,369.356],[106.517913,433.978],[-309.042,419.777]]){
  assert(Math.abs(heightAt(road,p)-.12)<1e-7);
 }
});

Y.CampusTerrain.configure(JSON.parse(fs.readFileSync(path.join(app,'data/campus-relief.json'),'utf8')));
const street='roads-pond-ground-cut-5',control='roads-pond-control';
function roads(ids){
 const g=new Y.Geo.Geometry();
 for(const id of ids){
  const f=Y.CAMPUS.features.find(f=>f.properties.pickId===id);
  g.v.push(...Y.Geo.ribbon(f.geometry.coordinates,f.properties.width,.12).v);
 }
 return g;
}
function localFaces(key,g,[x,z]){
 return triangles(Y.CampusTerrain.warp(key,g)).filter(t=>
  !t.every(p=>p[0]<x-5)&&!t.every(p=>p[0]>x+5)&&!t.every(p=>p[1]<z-5)&&!t.every(p=>p[1]>z+5));
}
function heights(faces,p){
 const hits=[];
 for(const [a,b,c] of faces){
  const signed=cross(a,b,c);
  if(!signed)continue;
  const u=cross(b,c,p)/signed,v=cross(c,a,p)/signed,w=1-u-v;
  if(Math.min(u,v,w)>0)hits.push(a[2]*u+b[2]*v+c[2]*w);
 }
 return hits;
}
test('graded cross streets and T junctions keep their old footprint and have one asphalt surface',()=>{
 for(const [ids,centre] of [
  [[31,59],[118.472,651.428]], // Wusi / Xuesu
  [[62,61],[-308.154,609.335]], // Shaoyuan / Xiaoximen
  [[155,43,161],[-202.006,92.247]], // Jingyuan / Qiuzhi
  [[448,449,27],[222.417,-331.36]], // First Gym / Renwen Xueyuan
  [[97,98],[314.713,-180.431]], // short approach, Chengfuyuan
  [[77,202],[-24.084,496.291]] // Yannan / Xuesu, with an independent footway
 ]){
  const g=roads(ids),before=localFaces(control,g,centre),after=localFaces(street,g,centre);
  let previouslyDoubled=0;
  for(let x=-4.96;x<5;x+=.25)for(let z=-4.91;z<5;z+=.25){
   const p=[centre[0]+x,centre[1]+z],old=heights(before,p),now=heights(after,p);
   if(old.length>1)previouslyDoubled++;
   assert.equal(now.length,old.length?1:0,'preserved edges and single coverage at '+p);
   if(old.length)assert(Math.abs(Math.max(...old)-now[0])<.00001);
  }
  assert(previouslyDoubled>100,'junction originally had overlapping carriageways');
 }
});
test('partially excavated crossings and raised decks retain their source geometry',()=>{
 const g=roads([31,59]),offset=roads([31]).v.length;
 const f=Y.CAMPUS.features.find(f=>f.properties.pickId===59);
 const crossing=f.geometry.coordinates.findIndex(p=>p[0]===118.472&&p[1]===651.428);
 const partial={v:g.v.slice()};partial.v.splice(offset+(crossing-1)*48,24);
 const elevated={v:g.v.map((n,i)=>i%8===1?n+1:n)};
 for(const source of [partial,elevated]){
  const a=Y.CampusTerrain.warp(control,source).v,b=Y.CampusTerrain.warp(street,source).v;
  assert.deepEqual(b,a);
 }
});

test('verified footway ends retain their paving away from the asphalt curb',()=>{
 const pathKey='footpaths-pond-ground-cut-6';
 const cases=[[328,31],[322,36],[321,36],[585,36],[591,36],[587,38],[735,62],[232,62],
  [230,62],[735,75],[499,76],[428,161],[602,447],[476,448],
  [321,37],[578,37],[646,37],[754,37],[642,37],[652,37],[511,37],[668,37]];
 for(const [pathId,roadId] of cases){
  const foot=Y.CAMPUS.features.find(f=>f.properties.pickId===pathId),road=Y.CAMPUS.features.find(f=>f.properties.pickId===roadId);
  const points=foot.geometry.coordinates,roadPoints=road.geometry.coordinates;
  const end=[0,points.length-1].find(i=>roadPoints.some(p=>p[0]===points[i][0]&&p[1]===points[i][1]));
  const q=points[end],next=points[end?end-1:1],length=Math.hypot(next[0]-q[0],next[1]-q[1]);
  const dx=(next[0]-q[0])/length,dz=(next[1]-q[1])/length;
  const src=roads([pathId]),paving=localFaces(pathKey,src,q),asphalt=localFaces(street,roads([roadId]),q);
  // A tagged crossing must keep the same paving across the road as before.
  road.properties.tags.crossing='marked';
  let uncut;
  try{uncut=localFaces(pathKey,src,q);}finally{delete road.properties.tags.crossing;}
  let overlap=0,remaining=0;
  for(let d=.08;d<Math.min(4.5,length);d+=.119)for(const side of [-.65,-.23,.29,.64]){
   const p=[q[0]+d*dx-side*dz,q[1]+d*dz+side*dx],old=heights(uncut,p),now=heights(paving,p),lane=heights(asphalt,p);
   if(!old.length)continue;
   if(lane.length){overlap++;assert.equal(now.length,0,foot.properties.id+' inside the carriageway');}
   else{remaining++;assert.equal(now.length,1,foot.properties.id+' outside the carriageway');assert(Math.abs(now[0]-old[0])<.00002);}
  }
  assert(overlap>8&&remaining>8,foot.properties.id+' samples span the curb');
 }
});

test('the Wusi Road and Centennial Hall footways stop at the photographed carriageway edges',()=>{
 const pathKey='footpaths-pond-ground-cut-6';
 for(const [id,streetIds] of [[327,[31]],[434,[31]],[443,[31]],[596,[31]],[629,[31]],
  [434,[30,457]],[568,[30]],[726,[30,457]]]){
  const lookup=n=>Y.CAMPUS.features.find(f=>f.properties.pickId===n);
  const points=lookup(id).geometry.coordinates,primary=lookup(streetIds[0]).geometry.coordinates;
  const end=[0,points.length-1].find(i=>primary.some(p=>p[0]===points[i][0]&&p[1]===points[i][1]));
  assert.notEqual(end,undefined);
  const q=points[end],other=points[end===0?1:end-1],length=Math.hypot(q[0]-other[0],q[1]-other[1]);
  const dx=(other[0]-q[0])/length,dz=(other[1]-q[1])/length;
  const path=triangles(Y.CampusTerrain.warp(pathKey,roads([id]))),road=triangles(roads(streetIds));
  const native=triangles(roads([id]));let inside=0,outside=0;
  for(let d=.06;d<Math.min(5.8,length-.02);d+=.114)for(const side of [-.49,.17,.42]){
   const p=[q[0]+dx*d-dz*side,q[1]+dz*d+dx*side];
   if(heightAt(native,p)===null)continue;
   if(heightAt(road,p)!==null){inside++;assert.equal(heightAt(path,p),null,'remove duplicate '+id+' at '+p);}
   else{outside++;assert.notEqual(heightAt(path,p),null,'retain paving '+id+' at '+p);}
  }
  assert.ok(inside>12&&outside>5,'sample both sides of the curb '+id);
 }
});

test('Nongyuan West Road retains both ends and meets the separately drawn northern asphalt once',()=>{
 const approaches=meshes.get('roads-pond-junction-approaches').g;
 const source=roads([87,205,207]);
 source.v.splice(0,48); // The fitted Wusi junction has moved this quad to approaches.
 const ref=triangles(Y.CampusTerrain.warp(street,source));
 const fixed=triangles(Y.CampusTerrain.warp(street,source,approaches));
 const sleeve=triangles(Y.CampusTerrain.warp('roads-pond-junction-approaches',approaches));
 const north=[151.634,431.713],south=[156.793,536.918];
 function local(faces,p){
  return faces.filter(t=>!t.every(v=>v[0]<p[0]-6)&&!t.every(v=>v[0]>p[0]+6)
   &&!t.every(v=>v[1]<p[1]-6)&&!t.every(v=>v[1]>p[1]+6));
 }
 for(const centre of [north,south]){
  const old=local([...ref,...sleeve],centre),now=local([...fixed,...sleeve],centre);
  let double=0;
  for(let x=-5.92;x<6;x+=.21)for(let z=-5.87;z<6;z+=.23){
   const p=[centre[0]+x,centre[1]+z],a=heights(old,p),b=heights(now,p);
   if(a.length>1)double++;
   assert.equal(b.length,a.length?1:0,'single surface throughout the original footprint '+p);
   if(a.length)assert(Math.abs(Math.max(...a)-b[0])<.0001);
  }
  if(centre===north)assert(double>100);else assert.equal(double,0);
 }
 for(let t=.05;t<.97;t+=.067){
  for(const offset of [-2.1,-1.8,.13,1.8,2.1]){
   const p=[north[0]+(south[0]-north[0])*t+offset,north[1]+(south[1]-north[1])*t];
   const a=heights(ref,p),b=heights(fixed,p);
   assert.equal(b.length,a.length,'preserve the southern branch and both verges '+p);
   if(a.length)assert(Math.abs(b[0]-a[0])<.00001);
  }
 }
 const west=approaches.v.slice();
 const i=west.findIndex((x,k)=>k%8===0&&x>151.7&&x<151.8);
 assert(i>=8);
 west.splice(i-8,24);
 for(const partial of [{v:west},{v:approaches.v.map((n,i)=>i%8===1?n+1:n)}]){
  assert.deepEqual(Y.CampusTerrain.warp(street,source,partial).v,Y.CampusTerrain.warp(street,source).v);
 }
});
