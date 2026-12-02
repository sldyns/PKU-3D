'use strict';
const {bounds,pavingFaces}=require('./red-lake-guides.cjs').surfaceGeometry;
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
