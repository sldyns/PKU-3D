'use strict';

// Navigation on the two Jingchun pond paths. The public scan fits the paving;
// the walking graph adds three dry-shoulder bends around the modeled stems.
const pathSources=new Set(['way/679485578','way/1101010420']);
const cross=(a,b,p)=>(b[0]-a[0])*(p[2]-a[2])-(b[2]-a[2])*(p[0]-a[0]);
function bounds(poly){
 const x=poly.map(p=>p[0]),z=poly.map(p=>p[2]);
 return [Math.min(...x),Math.min(...z),Math.max(...x),Math.max(...z)];
}
function overlaps(a,b){
 return a[0]<=b[2]&&a[2]>=b[0]&&a[1]<=b[3]&&a[3]>=b[1];
}
function clip(poly,signed){
 const out=[];
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],da=signed(a),db=signed(b);
  if(da>=0)out.push(a);
  if(da*db<0){
   const t=da/(da-db);
   out.push(a.map((n,k)=>n+t*(b[k]-n)));
  }
 }
 return out;
}
function substantial(poly){
 if(poly.length<3)return false;
 let area=0;
 for(let j=2;j<poly.length;j++)area+=cross(poly[0],poly[j-1],poly[j]);
 return Math.abs(area)>1e-9;
}
// Split a terrain triangle on the exact edges of a finished paving triangle.
// At the pavement lip both heights have vertices at identical XZ.
function partition(poly,face){
 const sign=Math.sign(cross(...face));
 const distances=face.map((a,i)=>p=>sign*cross(a,face[(i+1)%3],p));
 let inside=poly;
 for(const distance of distances)inside=clip(inside,distance);
 if(!substantial(inside))return {outside:[poly]};
 const outside=[];
 let remainder=poly;
 for(const distance of distances){
  const next=clip(remainder,p=>-distance(p));
  if(substantial(next))outside.push(next);
  remainder=clip(remainder,distance);
 }
 return {inside,outside};
}
function emit(out,poly,height){
 for(let i=2;i<poly.length;i++){
  const a=poly[0],b=poly[i-1],c=poly[i],area=cross(a,b,c);
  if(Math.abs(area)<1e-9)continue;
  for(const p of area<0?[a,b,c]:[a,c,b])
   out.push(Math.fround(p[0]),Math.fround(height?height(p):p[1]),Math.fround(p[2]));
 }
}
// A fitted path is a constant lift on each campus terrain face. When its
// footprint fills this whole guide triangle, native diagonal seams can be
// removed without changing its plane or silhouette.
function principalHeight(tri,faces){
 if(!faces.length)return null;
 const area=Math.abs(cross(...tri));
 let coverage=0,lift=null;
 for(const face of faces){
  const {inside}=partition(tri,face.tri);
  if(!inside)continue;
  for(const p of inside){
   const offset=face.height(p)-p[1];
   if(lift===null)lift=offset;
   else if(Math.abs(offset-lift)>1e-5)return null;
  }
  for(let j=2;j<inside.length;j++)coverage+=Math.abs(cross(inside[0],inside[j-1],inside[j]));
 }
 return Math.abs(coverage-area)<1e-8?lift:null;
}
function pavingFaces(walkways,box){
 const p=walkways.points,indices=walkways.paving,faces=[];
 for(let i=0;i<indices.length;i+=3){
  const offsets=[indices[i]*3,indices[i+1]*3,indices[i+2]*3];
  if(offsets.every(k=>p[k]<box[0])||offsets.every(k=>p[k]>box[2])||
     offsets.every(k=>p[k+2]<box[1])||offsets.every(k=>p[k+2]>box[3]))continue;
  const tri=offsets.map(k=>[p[k],p[k+1],p[k+2]]);
  const [a,b,c]=tri,det=cross(a,b,c);
  if(Math.abs(det)<1e-9)continue;
  faces.push({tri,box:bounds(tri),height:q=>a[1]+
   (b[1]-a[1])*cross(a,q,c)/det+(c[1]-a[1])*cross(a,b,q)/det});
 }
 return faces;
}
// Offset the two parallel edges explicitly: averaging tangents without
// adjusting the offset pinches the guide at the sharp east-side tree bend.
function corridor(Y,points,width){
 const normals=points.slice(1).map((b,i)=>{
  const a=points[i],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
  return [-dz/length,dx/length];
 });
 const pairs=points.map(([x,z],i)=>{
  const a=normals[Math.max(0,i-1)],b=normals[Math.min(i,normals.length-1)];
  const k=width*.5/(1+a[0]*b[0]+a[1]*b[1]);
  const dx=(a[0]+b[0])*k,dz=(a[1]+b[1])*k;
  return [[x+dx,.02,z+dz],[x-dx,.02,z-dz]];
 });
 const g=new Y.Geo.Geometry();
 for(let i=1;i<pairs.length;i++){
  const [a,b]=pairs[i-1],[c,d]=pairs[i];
  g.quad(a,c,d,b,[0,1,0]);
 }
 return g;
}
function joinedFootprint(Y,edge,ribbon,previous){
 const g=new Y.Geo.Geometry(),occupied=[];
 function add(poly){
  for(let j=2;j<poly.length;j++){
   const tri=[poly[0],poly[j-1],poly[j]],box=bounds(tri);
   if(!substantial(tri))continue;
   let free=[tri];
   for(const other of occupied){
    if(!overlaps(box,other.box))continue;
    free=free.flatMap(piece=>partition(piece,other.tri).outside);
    if(!free.length)break;
   }
   for(const piece of free){
    const xyz=[];emit(xyz,piece,()=>.02);
    for(let i=0;i<xyz.length;i+=9)g.tri(xyz.slice(i,i+3),xyz.slice(i+3,i+6),xyz.slice(i+6,i+9));
   }
   occupied.push({box,tri});
  }
 }
 for(let i=0;i<ribbon.v.length;i+=24)add([0,8,16].map(k=>ribbon.v.slice(i+k,i+k+3)));
 // The previous renderer assigned a half-wedge to each arm of a junction.
 // Keep its original footprint within a metre of the end
 // section, including the old side of a connector whose last tangent changed.
 if(previous)for(const [x,z] of [edge.points[0],edge.points.at(-1)]){
  const r=1,box=[x-r,z-r,x+r,z+r];
  for(let i=0;i<previous.length;i+=24){
   let poly=[0,8,16].map(k=>[previous[i+k],.02,previous[i+k+2]]);
   if(!overlaps(box,bounds(poly)))continue;
   for(const side of [p=>p[0]-box[0],p=>box[2]-p[0],p=>p[2]-box[1],p=>box[3]-p[2]])poly=clip(poly,side);
   if(substantial(poly))add(poly);
  }
 }
 return g;
}
function compile(Y,graph,walkways,readGuide){
 const walking=Y.WalkNetwork.walkingGraph(graph),guides={};
 for(const edge of walking.edges){
  if(!pathSources.has(edge.source)||edge.points===graph.edges[edge.id].points)continue;
  // Use the existing widths, including the narrower west path. The two shared
  // end spans keep their original visual aliases and never acquire extra strips.
  const width=edge.source==='way/679485578'?1.6:1.8;
  const ribbon=joinedFootprint(Y,edge,corridor(Y,edge.points,width),readGuide?.(edge.id));
  const soil=Y.CampusTerrain.warp('site-walk-red-lake-shoulder',ribbon).v;
  const corners=[];
  for(let k=0;k<soil.length;k+=8)corners.push([soil[k],soil[k+1],soil[k+2]]);
  const faces=pavingFaces(walkways,bounds(corners)),out=[];
  for(let i=0;i<corners.length;i+=3){
   const tri=corners.slice(i,i+3),box=bounds(tri);
   const nearby=faces.filter(f=>overlaps(box,f.box)),lift=principalHeight(tri,nearby);
   if(lift!=null){emit(out,tri,p=>p[1]+lift);continue;}
   let uncovered=[tri];
   for(const face of nearby){
    const next=[];
    for(const piece of uncovered){
     const {inside,outside}=partition(piece,face.tri);
     if(inside)emit(out,inside,face.height);
     next.push(...outside);
    }
    uncovered=next;
    if(!uncovered.length)break;
   }
   for(const piece of uncovered)emit(out,piece);
  }
  if(out.length)guides[edge.id]=out;
 }
 return guides;
}
module.exports=compile;
module.exports.surfaceGeometry={bounds,overlaps,partition,clip,emit,pavingFaces,corridor};
