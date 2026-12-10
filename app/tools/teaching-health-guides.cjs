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
function clipPoly(poly,dist){
 if(!poly.length)return [];
 const out=[];let a=poly.at(-1),da=dist(a);
 for(const b of poly){
  const db=dist(b);
  if((da<0)!==(db<0)){const t=da/(da-db);out.push(a.map((v,i)=>v+t*(b[i]-v)));}
  if(db>=0)out.push(b);
  a=b;da=db;
 }
 return out;
}
function eachTri(m,v,Y,fn){
 for(let j=0;j<v.length;j+=24){
  const tri=[0,8,16].map(k=>Y.M.apply(m,[v[j+k],v[j+k+1],v[j+k+2],1]).slice(0,3));
  const n=Y.M.cross(Y.M.sub(tri[1],tri[0]),Y.M.sub(tri[2],tri[0]));
  fn(tri,n,Math.hypot(...n),j);
 }
}
function porchApproachGuide(Y,site,graph,walkways){
 const faces=site.owner==null?walkways.paving:walkways.courts.get(site.owner);if(!faces)return {};
 const graphEdges=Y.WalkNetwork.walkingGraph(graph).edges;
 const edges=site.matches?graphEdges.filter(edge=>site.matches(edge)):[graphEdges.find(edge=>edge.source===site.source)].filter(Boolean);
 const guides={};
 for(const edge of edges){
  const strip=Y.Landscape42.warp(Y.Geo.ribbon(edge.points,site.guideWidth||1.8,.32));
  const v=Y.CampusTerrain.warp('route-'+edge.id,strip).v,xyz=[];
  for(let j=0;j<v.length;j+=8)xyz.push([v[j],v[j+1],v[j+2]]);
  const paving=pavingFaces({points:walkways.points,paving:faces},bounds(xyz));
  paving.sort((a,b)=>b.tri[0][1]-a.tri[0][1]);
  guides[edge.id]=onFinishedPaving(xyz,paving);
 }
 return guides;
}
function ribbonGuide(Y,edge,width,walkways,courtId,warp42=true){
 const strip=Y.Geo.ribbon(edge.points,width,.32);
 const v=Y.CampusTerrain.warp('route-'+edge.id,warp42?Y.Landscape42.warp(strip):strip).v,xyz=[];
 for(let j=0;j<v.length;j+=8)xyz.push([v[j],v[j+1],v[j+2]]);
 const src=courtId!=null?{points:walkways.points,paving:walkways.courts.get(courtId)}:walkways;
 const faces=pavingFaces(src,bounds(xyz)).sort((a,b)=>b.tri[0][1]-a.tri[0][1]);
 return onFinishedPaving(xyz,faces);
}
Object.assign(module.exports,{onFinishedPaving,porchApproachGuide,clipPoly,eachTri,ribbonGuide});
