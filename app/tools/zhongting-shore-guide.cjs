'use strict';
const {bounds,pavingFaces}=require('./red-lake-guides.cjs').surfaceGeometry;
const {onFinishedPaving}=require('./teaching-health-guides.cjs');

module.exports=function zhongtingShoreGuide(Y,graph,walkways,gradedRoute){
 const stele=Y.QianlongStele,foot=stele.world(...stele.stations[0]);
 const route=graph.edges.find(e=>e.source==='way/240825571'&&e.points.slice(1).some((q,i)=>
  Y.Footprints.distSegment(foot,e.points[i],q)<.01));
 if(!route)return {};
 const v=gradedRoute(route.id),xyz=[];
 for(let i=0;i<v.length;i+=8)xyz.push([v[i],v[i+1],v[i+2]]);
 // Sort by lift over the local hillside: the bell apron and poem-stele treads
 // sit above the older uphill path, whose absolute elevation varies by metres.
 const faces=pavingFaces(walkways,bounds(xyz));
 for(const face of faces)face.lift=face.tri.reduce((sum,[x,y,z])=>sum+y-Y.CampusTerrain.ground(x,z),0);
 faces.sort((a,b)=>b.lift-a.lift);
 return {[route.id]:onFinishedPaving(xyz,faces)};
};
