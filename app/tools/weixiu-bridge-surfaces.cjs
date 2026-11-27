'use strict';

// Identify the authoring facets of the two service bridges and their actual
// adjoining road ends. These footprints only select rendered world triangles.
// Coordinates and elevations emitted for walking come from the signed road mesh.
module.exports=function weixiuBridgeSurfaces(Y){
 const F=Y.Footprints,features=Y.CAMPUS.features;
 const ways=features.filter(f=>f.properties.kind==='road'&&f.geometry.type==='LineString');
 const tags=new Set(['way/1159153756','way/1159153759']);
 const bridges=ways.filter(f=>tags.has(f.properties.id)&&f.properties.tags.bridge==='yes'&&f.properties.tags.layer==='1');
 if(bridges.length!==2)throw Error('The mapped Weixiu service bridges changed');
 const pond=features.find(f=>f.properties.id==='way/1030346272'&&f.properties.pickId===866);
 const ring=pond.geometry.coordinates[0];
 const sign=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
 const same=(a,b)=>a[0]===b[0]&&a[1]===b[1];
 const heads=bridges.flatMap(f=>[f.geometry.coordinates[0],f.geometry.coordinates.at(-1)]);
 const faces=[];
 function add(road,first,last,bridge){
  const vertices=Y.Geo.ribbon(road.geometry.coordinates,road.properties.width,.12,false).v;
  for(let k=48*first;k<48*last;k+=24){
   const tri=[0,8,16].map(n=>[vertices[k+n],vertices[k+n+2]]);
   const winding=Math.sign(sign(...tri));
   const sides=tri.map((a,i)=>{const b=tri[(i+1)%3],length=Math.hypot(b[0]-a[0],b[1]-a[1]);return p=>winding*sign(a,b,p)/length;});
   const xs=tri.map(p=>p[0]),zs=tri.map(p=>p[1]);
   faces.push({bridge,source:road.properties.id,box:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],sides});
  }
 }
 for(const road of bridges)add(road,0,road.geometry.coordinates.length-1,true);
 for(const road of ways){
  if(tags.has(road.properties.id))continue;
  const line=road.geometry.coordinates;
  if(heads.some(p=>same(p,line[0])))add(road,0,1,false);
  if(heads.some(p=>same(p,line.at(-1))))add(road,line.length-2,line.length-1,false);
 }
 // Near a 600 m world coordinate Float32 rounding is at most 31 micrometres.
 // Tolerance compares identity with the original face. It never grows the mesh.
 const epsilon=.00012;
 const west=Math.min(...faces.map(f=>f.box[0]))-epsilon,north=Math.min(...faces.map(f=>f.box[1]))-epsilon;
 const east=Math.max(...faces.map(f=>f.box[2]))+epsilon,south=Math.max(...faces.map(f=>f.box[3]))+epsilon;
 function containsWater(tri){
  if(tri.some(p=>F.insideRing(p,ring)))return true;
  for(let j=1;j<ring.length;j++){
   const a=ring[j-1],b=ring[j];
   if(tri.every((p,i)=>sign(p,tri[(i+1)%3],a)>=0)||tri.every((p,i)=>sign(p,tri[(i+1)%3],a)<=0))return true;
   for(let i=0;i<3;i++){
    const p=tri[i],q=tri[(i+1)%3];
    if(sign(p,q,a)*sign(p,q,b)<0&&sign(a,b,p)*sign(a,b,q)<0)return true;
   }
  }
  return false;
 }
 return function identify(vertices,k){
  const x=vertices[k],z=vertices[k+2];
  // The bridge roads share one world-space material bucket with the campus.
  if(x<west||x>east||z<north||z>south)return null;
  const tri=[0,8,16].map(n=>[vertices[k+n],vertices[k+n+2]]);
  for(const face of faces){
   const [x0,z0,x1,z1]=face.box;
   if(x<x0-epsilon||x>x1+epsilon||z<z0-epsilon||z>z1+epsilon)continue;
   if(!tri.every(p=>face.sides.every(s=>s(p)>=-epsilon)))continue;
   if(face.bridge||containsWater(tri))return face.source;
  }
  return null;
 };
};
