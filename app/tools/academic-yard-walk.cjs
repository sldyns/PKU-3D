'use strict';
const {bounds,pavingFaces,partition}=require('./red-lake-guides.cjs').surfaceGeometry;
const {onFinishedPaving}=require('./teaching-health-guides.cjs');

// The building polygons include projecting entrance porches. Open only the
// supported stair span and retain the sides, columns and closed door behind it.
module.exports=function academicYardWalk(Y){
 const stations=Y.WalkNetwork.academicDoors,spans=new Map();
 const herenKeys=new Map([[9,'heren-21-long0-porch-box'],[10,'heren-19-long1-porch-box'],[13,'heren-20-long0-porch-box']]);
 const cheeks=new Set(['heren-20-long0-porch-porch-stone-cheeks','heren-21-long0-porch-porch-stone-cheek21','south23-entry-stone-cheek']);
 const near=(a,b)=>Math.abs(a-b)<.002;
 // The photograph shows the final outer bay of the 20–21 gallery opening
 // onto the short stone path. Its plan belongs to No.20, while the three
 // steps in that bay belong to No.21. The separate No.21 wall stays solid.
 const westKeys=new Set(['straight-south20-21-paving','straight-south20-21-box',
  'heren-21-end0-end-entry-box','heren-21-end0-openings-box']);
 const door=[57.528,630.859],len=Math.hypot(.700,12.002),ux=.700/len,uz=12.002/len;
 const outerA=[52.535077153807705,620.35],outerB=[53.24715014164307,632.559];
 const edgeSlope=(outerB[0]-outerA[0])/(outerB[1]-outerA[1]);
 const point=(u,d)=>[door[0]+ux*u-uz*d,door[1]+uz*u+ux*d];
 function lip(u){
  const [x,z]=point(u,0);
  return point(u,(x-outerA[0]-edgeSlope*(z-outerA[1]))/(uz+edgeSlope*ux));
 }
 const half=2.67/2,ring=[lip(-half),lip(half),point(half,-.22),point(-half,-.22)];
 const face=ring.map(([x,z])=>[x,0,z]),cutters=[[face[0],face[1],face[2]],[face[0],face[2],face[3]]];
 let galleryFloor=false;
 function westGallery(key,geometry,rows,court,wall){
  const gallery=key.startsWith('straight-'),paving=key.endsWith('-paving'),stairs=key.endsWith('end-entry-box');
  for(let i=0;i<rows.length;i+=28){
   const m=rows.subarray(i,i+28);
   if(m[21]!== (gallery?13:9))continue;
   if(!gallery&&Math.hypot(m[12]-door[0],m[14]-door[1])>2.8)continue;
   if(stairs&&!near(Math.hypot(m[0],m[2]),2.67))continue;
   if(gallery&&!paving&&!near(m[5],3.14))continue;
   const v=geometry().v;
   for(let j=0;j<v.length;j+=24){
    const tri=[0,8,16].map(k=>Y.M.apply(m,[v[j+k],v[j+k+1],v[j+k+2],1]).slice(0,3));
    const n=Y.M.cross(Y.M.sub(tri[1],tri[0]),Y.M.sub(tri[2],tri[0])),length=Math.hypot(...n);
    if(!length)continue;
    if(!paving&&!stairs){if(Math.abs(n[1])<.01*length)wall(13,tri);continue;}
    if(n[1]<.99*length)continue;
    if(stairs){court(13,tri);continue;}
    for(const cutter of cutters){
     const poly=partition(tri,cutter).inside;
     if(!poly)continue;
     for(let k=2;k<poly.length;k++){court(13,[poly[0],poly[k-1],poly[k]]);galleryFloor=true;}
    }
   }
  }
 }
 function collect(key,geometry,rows,court,wall){
  if(westKeys.has(key))return westGallery(key,geometry,rows,court,wall);
  if(key!=='box'&&![...herenKeys.values()].includes(key)&&!cheeks.has(key))return;
  for(let i=0;i<rows.length;i+=28){
   const id=rows[i+21],station=stations.get(id);
   if(!station)continue;
   const m=rows.subarray(i,i+28),[x,z]=station.door;
   if(Math.abs(m[12]-x)>3.5||Math.abs(m[14]-z)>3.5)continue;
   const width=Math.hypot(m[0],m[2]),depth=Math.hypot(m[8],m[10]),h=m[5];
   let tread=false,barrier=cheeks.has(key);
   if(key===herenKeys.get(id)){
    tread=near(width,4.3)&&(near(depth,.66)||near(depth,1.93));
    barrier=near(width,.59)||near(width,.53);
   }else if(key==='box'&&(id===11||id===12||id===14)){
    if(id===14){
     tread=near(width,4.1)&&near(depth,.65)||near(width,4.74)&&near(depth,.355)||near(width,2.7)&&near(depth,.37);
     barrier=near(width,.37)&&near(depth,.62)||near(width,2.7)&&near(h,2.92);
    }else{
     tread=near(width,4.12)&&near(depth,.64)&&near(h,.16);
     barrier=near(width,.38)&&near(depth,.73)||near(width,2.9)&&near(h,2.8);
    }
   }
   if(!tread&&!barrier)continue;
   const v=geometry().v;
   for(let j=0;j<v.length;j+=24){
    const tri=[0,8,16].map(k=>Y.M.apply(m,[v[j+k],v[j+k+1],v[j+k+2],1]).slice(0,3));
    const n=Y.M.cross(Y.M.sub(tri[1],tri[0]),Y.M.sub(tri[2],tri[0])),length=Math.hypot(...n);
    if(barrier){if(Math.abs(n[1])<.08*length)wall(id,tri);continue;}
    if(n[1]<.99*length||!length)continue;
    court(id,tri);
    // Use the stone's own rotation and extent. The narrowest integral slab
    // governs the opening in the envelope across the full stair flight.
    let s=spans.get(id);
    if(!s){s={x,z,dx:m[8]/depth,dz:m[10]/depth,lo:Infinity,hi:-Infinity,half:Infinity};spans.set(id,s);}
    s.half=Math.min(s.half,width/2);
    for(const [px,,pz] of tri){
     const t=(px-x)*s.dx+(pz-z)*s.dz;
     s.lo=Math.min(s.lo,t);s.hi=Math.max(s.hi,t);
    }
   }
  }
 }
 function areas(){
  const result=[...spans].map(([pickId,{x,z,dx,dz,lo,hi,half}])=>{
   const ring=[[-half,lo],[half,lo],[half,hi],[-half,hi],[-half,lo]].map(([u,v])=>[x+dz*u+dx*v,z-dx*u+dz*v]);
   return {pickId,ring};
  });
  if(galleryFloor)result.push({pickId:13,ring:[...ring,ring[0]]});
  return result;
 }
 function guides(graph,walkways){
  const results={};
  for(const e of Y.WalkNetwork.walkingGraph(graph).edges){
   const id=Y.WalkNetwork.academicEdgeOwner(e.source);
   if(!id||!spans.has(id)||!e.points.some(p=>Math.hypot(p[0]-stations.get(id).door[0],p[1]-stations.get(id).door[1])<4))continue;
   const strip=Y.Geo.ribbon(e.points,1.8,.32),v=Y.CampusTerrain.warp('route-'+e.id,Y.Landscape42.warp(strip)).v,xyz=[];
   for(let k=0;k<v.length;k+=8)xyz.push([v[k],v[k+1],v[k+2]]);
   const faces=pavingFaces({points:walkways.points,paving:walkways.courts.get(id)},bounds(xyz)).sort((a,b)=>b.tri[0][1]-a.tri[0][1]);
   results[e.id]=onFinishedPaving(xyz,faces);
  }
  return results;
 }
 return {collect,areas,guides};
};
