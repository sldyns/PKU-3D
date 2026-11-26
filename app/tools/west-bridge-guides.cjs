'use strict';
/* At the three West Gate crossings the shoreline mask cuts through the road
 * guide. Rebuild its footprint from the same finished stone tops as walking. */
const sources=new Set(['way/835960151','way/970687416','way/1192032408']);
function clip(points,side){
 const out=[];
 for(let i=0;i<points.length;i++){
  const a=points[i],b=points[(i+1)%points.length],da=side(a),db=side(b);
  if(da>=0)out.push(a);
  if(da*db<0){const t=da/(da-db);out.push(a.map((v,k)=>v+t*(b[k]-v)));}
 }
 return out;
}
function compile(graph,walkways){
 const guides={},p=walkways.points,indices=walkways.crossings;
 for(const edge of graph.edges){
  if(!sources.has(edge.source))continue;
  const [a,b]=edge.points;
  const length=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/length,dz=(b[1]-a[1])/length;
  const half=.9,x0=Math.min(a[0],b[0])-half,x1=Math.max(a[0],b[0])+half;
  const z0=Math.min(a[1],b[1])-half,z1=Math.max(a[1],b[1])+half;
  const along=v=>(v[0]-a[0])*dx+(v[2]-a[1])*dz,across=v=>(v[2]-a[1])*dx-(v[0]-a[0])*dz;
  const points=[];
  for(let i=0;i<indices.length;i+=3){
   const tri=[indices[i]*3,indices[i+1]*3,indices[i+2]*3];
   if(tri.every(k=>p[k]<x0)||tri.every(k=>p[k]>x1)||tri.every(k=>p[k+2]<z0)||tri.every(k=>p[k+2]>z1))continue;
   let poly=tri.map(k=>[p[k],p[k+1],p[k+2]]);
   for(const side of [along,v=>length-along(v),v=>half-across(v),v=>half+across(v)])poly=clip(poly,side);
   for(let j=2;j<poly.length;j++){
    const [u,v,w]=[poly[0],poly[j-1],poly[j]];
    const area=(v[2]-u[2])*(w[0]-u[0])-(v[0]-u[0])*(w[2]-u[2]);
    if(area>1e-9)for(const q of [u,v,w])points.push(...q.map(Math.fround));
   }
  }
  if(points.length)guides[edge.id]=points;
 }
 return guides;
}
module.exports=compile;
