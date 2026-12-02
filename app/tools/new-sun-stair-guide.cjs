'use strict';
const {bounds,corridor,pavingFaces}=require('./red-lake-guides.cjs').surfaceGeometry;
const {onFinishedPaving}=require('./teaching-health-guides.cjs');

function treadFaces(Y,box,datum,south){
 const treads={points:[],paving:[]};
 for(const quad of Y.NewSunNorthCourt.guideFaces(south)){
  const start=treads.points.length/3;
  for(const [u,h,v] of quad){
   const [x,z]=Y.StudentCenterSouth46.world([u,v]);
   treads.points.push(Math.fround(x),Math.fround(h+datum),Math.fround(z));
  }
  treads.paving.push(start,start+1,start+2,start,start+2,start+3);
 }
 return pavingFaces(treads,box);
}

// The route crosses two landings and two flights over a planted light well.
// Register its narrow strip to the same finished triangles under the walker.
module.exports=function newSunStairGuide(Y,graph,walkways){
 const court=Y.NewSunNorthCourt,edge=graph.edges.find(e=>e.source===court.stairWay);
 if(!edge)return {};
 const line=court.passage(edge.source,edge.points);
 const strip=corridor(Y,line,.86),xyz=[];
 const terrain=Y.CampusTerrain;
 for(let i=0;i<strip.v.length;i+=8){
  const x=strip.v[i],z=strip.v[i+2];
  xyz.push([x,terrain.height(x,z)+.20,z]);
 }
 const box=bounds(xyz),tops=walkways.courts.get(195);
 if(!tops?.length)throw Error('Missing New Sun stone stair surfaces');
 const ceiling=terrain.objectHeight(195,...line[0])+court.top+.01;
 const faces=pavingFaces({points:walkways.points,paving:tops},box)
  .filter(f=>f.tri.every(p=>p[1]<=ceiling));
 const mean=f=>f.tri.reduce((v,p)=>v+p[1],0)/3;
 faces.sort((a,b)=>mean(b)-mean(a));
 const wearing=treadFaces(Y,box,terrain.objectHeight(195,...line[0]),false);
 const supports=[...wearing,...faces,...pavingFaces(walkways,box)];
 return {[edge.id]:onFinishedPaving(xyz,supports)};
};
module.exports.treadFaces=treadFaces;
