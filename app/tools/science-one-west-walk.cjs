'use strict';
// The fitted west porch consists of five cuboid treads, a front landing and
// an inset floor. Only their exterior portion, up to the glazing, is visited.
const prefix='s15-west-';
function part(key,owner){
 if(owner!==15||!key.startsWith(prefix))return null;
 const name=key.slice(prefix.length);
 if(/^(?:step-[0-4]|landing|recess-floor)$/.test(name))return 'solid';
 if(/^(?:pier-|stone-jamb-|side-glass-|side-frame-|central-jamb-|door-upright-|reveal-)/.test(name)||name==='central-glass')return 'wall';
 return null;
}
function record(parts,key,m){
 if(!['s15-west-step-4','s15-west-step-2','s15-west-landing','s15-west-recess-floor','s15-west-central-glass'].includes(key))return;
 parts[key.slice(prefix.length)]=Array.from(m);
}
function area(parts){
 const bottom=parts['step-4']||parts['step-2'],landing=parts.landing,recess=parts['recess-floor'],glass=parts['central-glass'];
 if(!bottom||!landing||!recess||!glass)return null;
 // All four sources share their local cross-porch and outward axes. Sample
 // the depth of each actual front face with the width of its supporting slab.
 const edge=(width,depth,side)=>[depth[12]+depth[8]/2+side*width[0]/2,depth[14]+depth[10]/2+side*width[2]/2];
 const ring=[edge(bottom,bottom,-1),edge(bottom,bottom,1),edge(landing,landing,1),edge(recess,landing,1),
             edge(recess,glass,1),edge(recess,glass,-1),edge(recess,landing,-1),edge(landing,landing,-1)];
 return {pickId:15,ring:[...ring,ring[0]]};
}
// The fitted strips retain their photographed turns and taper beside the
// risers. The packet stores only the supporting surface, before highlight lift.
function guides(Y,graph,walkways){
 const {bounds,pavingFaces}=require('./red-lake-guides.cjs').surfaceGeometry;
 const {onFinishedPaving}=require('./teaching-health-guides.cjs');
 const result={};
 for(const edge of graph.edges){
  const south=Y.ScienceOneForecourt?.guide(edge);
  const strip=Y.ScienceOneWestFront?.guide(edge,south)||south;
  if(!strip)continue;
  // Outside the two flagstone aprons the mapped footway is 12 cm above
  // the TIN. Warp it before clipping so it follows every terrain break.
  for(let i=1;i<strip.v.length;i+=8)strip.v[i]=.32;
  const v=Y.CampusTerrain.warp('route-'+edge.id,strip).v,xyz=[];
  for(let i=0;i<v.length;i+=8)xyz.push([v[i],v[i+1],v[i+2]]);
  const faces=pavingFaces(walkways,bounds(xyz));
  const lift=f=>f.tri.reduce((h,[x,y,z])=>h+y-Y.CampusTerrain.height(x,z),0);
  faces.sort((a,b)=>lift(b)-lift(a));
  result[edge.id]=onFinishedPaving(xyz,faces);
 }
 return result;
}
module.exports={part,record,area,guides};
