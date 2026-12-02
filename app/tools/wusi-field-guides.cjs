'use strict';
const {bounds,overlaps,clip,emit}=require('./red-lake-guides.cjs').surfaceGeometry;

// Through the northwest wicket the mapped walk passes over three contiguous
// finishes. Cut the actual drawn triangles to the 1.8 m guide width so their
// heights and shared edges survive the change from asphalt to brick to apron.
module.exports=function wusiFieldGuides(Y,graph){
 const faces=[];
 for(const part of ['asphalt','threshold','apron']){
  const key='wusi-field-entry-'+part;
  const v=Y.CampusTerrain.warp(key,Y.WusiFieldEntry.shape(key)).v;
  for(let i=0;i<v.length;i+=24){
   const tri=[0,8,16].map(j=>[v[i+j],v[i+j+1],v[i+j+2]]);
   faces.push({tri,box:bounds(tri)});
  }
 }
 const guides={};
 for(const edge of graph.edges){
  if(edge.source!=='way/1157605791')continue;
  const [a,b]=edge.points,length=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const dx=(b[0]-a[0])/length,dz=(b[1]-a[1])/length;
  const along=p=>(p[0]-a[0])*dx+(p[2]-a[1])*dz;
  const across=p=>(p[2]-a[1])*dx-(p[0]-a[0])*dz;
  const half=.9,box=[Math.min(a[0],b[0])-half,Math.min(a[1],b[1])-half,
   Math.max(a[0],b[0])+half,Math.max(a[1],b[1])+half];
  const sides=[along,p=>length-along(p),p=>half-across(p),p=>half+across(p)],out=[];
  for(const face of faces){
   if(!overlaps(box,face.box))continue;
   let poly=face.tri;
   for(const side of sides){
    poly=clip(poly,side);
    if(!poly.length)break;
   }
   emit(out,poly);
  }
  guides[edge.id]=out;
 }
 return guides;
};
