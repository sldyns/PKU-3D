'use strict';
const {bounds,clip,emit,pavingFaces}=require('./red-lake-guides.cjs').surfaceGeometry;
const {onFinishedPaving}=require('./teaching-health-guides.cjs');
const entrances=new Map([['way/1101490161',1],['way/970687417',92],['way/1160812196',92]]);

// These three exterior route segments cross the library's east stonework and
// Teaching Two's west steps. The latter are on the opposite facade from the
// excavated courtyard and its upper bridge, both of which also use owner 92.
module.exports=function libraryTeachingEntranceGuides(graph,walkways,gradedRoute){
 const guides={};
 for(const edge of graph.edges){
  const owner=entrances.get(edge.source);
  if(!owner)continue;
  const strip=gradedRoute(edge.id),xyz=[];
  for(let i=0;i<strip.length;i+=8)xyz.push([strip[i],strip[i+1],strip[i+2]]);
  const floors=walkways.courts.get(owner);
  if(!floors?.length)throw Error('Missing exterior entrance floors for '+owner);
  const faces=pavingFaces({points:walkways.points,paving:floors},bounds(xyz))
   .filter(f=>f.tri.every(p=>Math.abs(p[1]-f.tri[0][1])<1e-6));
  if(!faces.length)continue;
  faces.sort((a,b)=>b.tri[0][1]-a.tri[0][1]);
  guides[edge.id]=onFinishedPaving(xyz,faces);
 }
 return guides;
};

module.exports.ancientBooks=function libraryLaneGuide(Y,graph,walkways){
 const edge=Y.WalkNetwork.walkingGraph(graph).edges.find(e=>e.source==='way/1165051997');
 if(!edge)return {};
 const [a,b]=edge.points,length=Math.hypot(b[0]-a[0],b[1]-a[1]);
 // Rounded mesh vertices must contain both double-precision graph endpoints.
 const cap=.00005/length;
 const points=[a.map((v,k)=>v+(v-b[k])*cap),b.map((v,k)=>v+(v-a[k])*cap)];
 const ribbon=Y.Landscape42.warp(Y.Geo.ribbon(points,1.8,.32));
 const v=Y.CampusTerrain.warp('route-'+edge.id,ribbon).v,xyz=[];
 for(let i=0;i<v.length;i+=8)xyz.push([v[i],v[i+1],v[i+2]]);
 const faces=pavingFaces(walkways,bounds(xyz));
 faces.sort((a,b)=>b.tri[0][1]-a.tri[0][1]);
 // The low toe starts below the road and rises above it. Split their actual
 // intersection so the strip stays on the higher of the two walking surfaces.
 const road=p=>p[1]-.20;
 const visible=(out,poly,stone)=>{
  const rise=p=>stone(p)-road(p);
  if(poly.every(p=>rise(p)<=0))return emit(out,poly,road);
  if(poly.every(p=>rise(p)>=0))return emit(out,poly,stone);
  emit(out,clip(poly,rise),stone);
  emit(out,clip(poly,p=>-rise(p)),road);
 };
 return {[edge.id]:onFinishedPaving(xyz,faces,visible)};
};
