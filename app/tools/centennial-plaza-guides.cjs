'use strict';
const {bounds,pavingFaces,corridor}=require('./red-lake-guides.cjs').surfaceGeometry;
const {onFinishedPaving}=require('./teaching-health-guides.cjs');

// These joined route strips run on the Hall's finished plaza and gallery,
// or on the street beside the mouth of New Sun's north stair.
const plazaEdges=new Set([997,998,999,1000,1372,1373,1374,1377,1379,1480,1481,1482,1490,1491]);
module.exports=function centennialPlazaGuides(Y,graph,walkways,gradedRoute){
 const terrain=Y.CampusTerrain,routes={},plaza=Y.CentennialPorch.plaza;
 const rim=plaza.boundary.map(p=>{
  const [x,z]=Y.AlumniSpring.world(...p);
  return [Math.fround(x),0,Math.fround(z)];
 });
 const stones=[];
 for(let i=2;i<rim.length;i++){
  const tri=[rim[0],rim[i-1],rim[i]];
  stones.push({tri,box:bounds(tri),height:p=>terrain.height(p[0],p[2])+plaza.height,lift:plaza.height});
 }
 for(const edge of graph.edges){
  const stair=edge.source==='way/1157605811';
  const passage=Y.CentennialPorch.passage?.(edge.source,edge.points);
  if(!stair&&!plazaEdges.has(edge.id)&&!passage)continue;
  let strip;
  if(passage){
   // Make shared mitres on the complete walking polyline, then assign each
   // portion to its original edge material and picking ID.
   const feature=Y.CAMPUS.features.find(f=>f.properties.id===edge.source);
   const line=feature.properties.modelPlan.coordinates;
   const station=p=>line.findIndex(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<.001);
   const first=station(passage[0]),last=station(passage.at(-1));
   if(first<0||last<0||Math.abs(last-first)!==passage.length-1)throw Error('Disconnected Hall plaza passage');
   const width=edge.source==='way/1157945332'?1:.62;
   // Graph nodes use doubles. Keep the terminal section over its shared
   // junction when the native strip's vertices round to campus float32.
   const ends=line.slice();
   for(const [i,j] of [[0,1],[line.length-1,line.length-2]]){
    const [x,z]=line[i],dx=x-line[j][0],dz=z-line[j][1],pad=.0001/Math.hypot(dx,dz);
    ends[i]=[x+pad*dx,z+pad*dz];
   }
   const ribbon=corridor(Y,ends,width);
   const section={v:ribbon.v.slice(48*Math.min(first,last),48*Math.max(first,last))};
   // The base outside any finished slab is the normal paved route floor.
   for(let i=1;i<section.v.length;i+=8)section.v[i]=.32;
   strip=terrain.warp('site-walk-hall-guide',section).v;
  }else strip=gradedRoute(edge.id);
  const xyz=[];
  for(let i=0;i<strip.length;i+=8)xyz.push([strip[i],strip[i+1],strip[i+2]]);
  const box=bounds(xyz),faces=pavingFaces(walkways,box);
  const lift=face=>face.tri.reduce((sum,[x,y,z])=>sum+y-terrain.height(x,z),0)/3;
  for(const face of faces)face.lift=lift(face);
  // The source strip is already split at the campus TIN. Its stone height
  // is constant above each TIN face, irrespective of the plaza's inlay UVs.
  // Process the contiguous stone before the many coplanar material seams.
  if(!stair)faces.unshift(...stones);
  faces.sort((a,b)=>Math.round(b.lift*1e5)-Math.round(a.lift*1e5));
  // At the Hall return, the outer side of the strip already meets the porch
  // stairs. New Sun instead has another storey over its sunken circulation.
  const owner=stair?195:45,top=stair?terrain.objectHeight(195,...edge.points[0])+Y.NewSunNorthCourt.top+.01:Infinity;
  const local=pavingFaces({points:walkways.points,paving:walkways.courts.get(owner)},box)
   .filter(face=>face.tri.every(p=>p[1]<=top));
  local.sort((a,b)=>b.tri[0][1]-a.tri[0][1]);
  faces.unshift(...local);
  routes[edge.id]=onFinishedPaving(xyz,faces);
 }
 return routes;
};
