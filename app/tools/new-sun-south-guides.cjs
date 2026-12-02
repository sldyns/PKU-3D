'use strict';

const {bounds,corridor,pavingFaces}=require('./red-lake-guides.cjs').surfaceGeometry;
const {onFinishedPaving}=require('./teaching-health-guides.cjs');

const {treadFaces}=require('./new-sun-stair-guide.cjs');

const upperWays=new Set(['way/1100981979','way/1119535553']);
const lowerWay='way/1119535554',stairWay='way/1157605809',streetWay='way/1159305417';

// The entrance bridge spans an excavated courtyard. The lower path and its
// side stair use the sunken paving; the two door entrances use the upper deck.
module.exports=function newSunSouthGuides(Y,graph,walkways){
 const site=Y.StudentCenterSouth46,stairs=Y.StudentCenter195SideStairs,terrain=Y.CampusTerrain;
 const tops=walkways.courts.get(195);
 if(!tops?.length)throw Error('Missing New Sun courtyard floors');
 const datum=terrain.objectHeight(195,...site.world([0,0]));
 const routes={};
 for(const edge of Y.WalkNetwork.walkingGraph(graph).edges){
  const way=edge.source;
  const upper=upperWays.has(way)||way===streetWay;
  if(!upper&&way!==lowerWay&&way!==stairWay)continue;
  // This street way has a second, entirely exterior edge beyond the street joint.
  if(way===streetWay&&edge.points.every(p=>site.local(p)[0]>Y.NewSunBridge.front))continue;
  const width=way===stairWay?.86:1.8;
  const strip=corridor(Y,edge.points,width),xyz=[];
  for(let i=0;i<strip.v.length;i+=8){
   const x=strip.v[i],z=strip.v[i+2];
   xyz.push([x,terrain.height(x,z)+.12+.20,z]);
  }
  const box=bounds(xyz),ceiling=datum+(upper?site.heights.entrance:stairs.top)+.01;
  const faces=pavingFaces({points:walkways.points,paving:tops},box)
   .filter(face=>face.tri.every(p=>p[1]<=ceiling));
  const mean=face=>(face.tri[0][1]+face.tri[1][1]+face.tri[2][1])/3;
  faces.sort((a,b)=>mean(b)-mean(a));
  // The excavated cut owns its floors even where a larger street or ground
  // triangle still projects through it. Exterior paving covers the street join.
  const wearing=way===stairWay?treadFaces(Y,box,datum,true):[];
  routes[edge.id]=onFinishedPaving(xyz,[...wearing,...faces,...pavingFaces(walkways,box)]);
 }
 return routes;
};
