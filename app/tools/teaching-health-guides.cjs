'use strict';
const {bounds,overlaps,partition,emit,pavingFaces}=require('./red-lake-guides.cjs').surfaceGeometry;

// Route highlights use the same finished paving triangles as the visitor.
// Overlaps here are coplanar materials or the higher pedestrian paving over
// a road. Sort by local lift, independently of the site's southward slope.
module.exports=function healthGuides(Y,graph,walkways,gradedRoute){
 const guides={};
 for(const edge of graph.edges){
  if(!edge.healthWalk)continue;
  const mesh=gradedRoute(edge.id),xyz=[];
  for(let i=0;i<mesh.length;i+=8)xyz.push([mesh[i],mesh[i+1],mesh[i+2]]);
  const box=bounds(xyz),faces=pavingFaces(walkways,box);
  // The east approach joins the established exterior porch of Science One.
  // Its support belongs to court 15 in the walking packet.
  const porch=edge.via!=null&&Y.ScienceOneForecourt?.passage(graph.edges[edge.via]);
  if(porch?.jointNode===edge.a){
   const top=walkways.courts.get(15);
   if(top)faces.push(...pavingFaces({points:walkways.points,paving:top},box));
  }
  const lift=face=>face.tri.reduce((n,[x,y,z])=>n+y-Y.CampusTerrain.height(x,z),0);
  faces.sort((a,b)=>lift(b)-lift(a));
  guides[edge.id]=onFinishedPaving(xyz,faces);
 }
 return guides;
};

function onFinishedPaving(xyz,faces,emitSurface=emit){
 const out=[];
 for(let i=0;i<xyz.length;i+=3){
  const tri=xyz.slice(i,i+3),box=bounds(tri);
  let free=[tri];
  for(const face of faces){
   if(!overlaps(face.box,box))continue;
   const next=[];
   for(const poly of free){
    const {inside,outside}=partition(poly,face.tri);
    if(inside)emitSurface(out,inside,face.height);
    next.push(...outside);
   }
   free=next;if(!free.length)break;
  }
  // Beyond the pavement lip, each verified arm continues on an existing
  // mapped road. Its guide mesh already carries the normal 0.20 m lift.
  for(const poly of free)emit(out,poly,p=>p[1]-.20);
 }
 return out;
}
module.exports.onFinishedPaving=onFinishedPaving;
