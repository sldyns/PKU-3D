'use strict';
const {bounds,pavingFaces}=require('./red-lake-guides.cjs').surfaceGeometry;
const {onFinishedPaving}=require('./teaching-health-guides.cjs');

// The east porch is independent of the west stair already indexed for owner 183.
// Its finished stone meets the mapped courtyard footpath. The closed glass bounds the landing.
const stone='science183-east-stair-stone';
const barriers=new Set(['science183-east-stair-side','science183-east-stair-rail','science-teaching-east-door-glass',
 'science-teaching-east-door-frame','science-teaching-east-door-alloy','science-teaching-east-reveals']);
module.exports=function huangEastWalk(Y){
 const seen=new Set();
 function collect(key,geometry,rows,court,wall){
  const planter=key==='site-verge-science183-east-planter-stone';
  if(key!==stone&&!barriers.has(key)&&!planter)return false;
  const v=geometry().v;
  for(let i=0;i<rows.length;i+=28){
   if(rows[i+21]!==183)throw Error('Unexpected owner for '+key);
   const m=rows.subarray(i,i+16);
   for(let j=0;j<v.length;j+=24){
    const tri=[0,8,16].map(k=>Y.M.apply(m,[v[j+k],v[j+k+1],v[j+k+2],1]).slice(0,3));
    if(key===stone||planter){
     const normal=Y.M.cross(Y.M.sub(tri[1],tri[0]),Y.M.sub(tri[2],tri[0]));
     if(!planter&&normal[1]>.99*Math.hypot(...normal))court(183,tri);
     else if(Math.abs(normal[1])<.01*Math.hypot(...normal))wall(183,tri);
    }else wall(183,tri);
   }
   seen.add(key);
  }
  return true;
 }
 function areas(){
  if(!seen.size)return [];
  for(const key of [stone,...barriers])if(!seen.has(key))throw Error('Missing Huang east entry '+key);
  return [Y.ScienceTeachingEastSteps.walkArea];
 }
 function guides(graph,walkways){
  if(!seen.has(stone))return {};
  const guides={},fitted=Y.WalkNetwork.walkingGraph(graph);
  for(const edge of fitted.edges){
   if(edge.source!=='way/1159305375')continue;
   // Keep the native highlight width. It follows the same revised centreline
   // as guided walking, with each riser cut at its actual world coordinates.
   const strip=Y.Geo.ribbon(edge.points,1.8,.32);
   const v=Y.CampusTerrain.warp('route-'+edge.id,strip).v,xyz=[];
   for(let i=0;i<v.length;i+=8)xyz.push([v[i],v[i+1],v[i+2]]);
   const faces=pavingFaces({points:walkways.points,paving:walkways.courts.get(183)},bounds(xyz));
   faces.sort((a,b)=>b.tri[0][1]-a.tri[0][1]);
   guides[edge.id]=onFinishedPaving(xyz,faces);
  }
  return guides;
 }
 return {collect,areas,guides};
};
