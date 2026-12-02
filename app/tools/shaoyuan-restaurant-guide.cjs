'use strict';
const {bounds,pavingFaces}=require('./red-lake-guides.cjs').surfaceGeometry;
const {onFinishedPaving}=require('./teaching-health-guides.cjs');
// Follow each top face of the actual runner and stone, including the small
// carpet overhang. Their level steps otherwise sink into a terrain-only guide.
module.exports=function restaurantGuide(Y,graph,walkways,gradedRoute){
 const edge=graph.edges.find(e=>e.source===Y.ShaoyuanRestaurantApproach.source);
 if(!edge)return {};
 const graded=gradedRoute(edge.id),xyz=[];
 for(let i=0;i<graded.length;i+=8)xyz.push([graded[i],graded[i+1],graded[i+2]]);
 const faces=pavingFaces(walkways,bounds(xyz));
 // The flat steps overlap in plan, and the carpet is a second flat face
 // 16 mm above each stone. Rank these by surveyed top height.
 const top=({tri})=>tri.every(p=>Math.abs(p[1]-tri[0][1])<1e-6)?tri[0][1]:-Infinity;
 faces.sort((a,b)=>top(b)-top(a));
 return {[edge.id]:onFinishedPaving(xyz,faces)};
};
