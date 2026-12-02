'use strict';
const {bounds,pavingFaces}=require('./red-lake-guides.cjs').surfaceGeometry;
const {onFinishedPaving}=require('./teaching-health-guides.cjs');

module.exports=function porchApproachGuide(Y,site,graph,walkways){
  const faces=site.owner==null?walkways.paving:walkways.courts.get(site.owner);if(!faces)return {};
  const graphEdges=Y.WalkNetwork.walkingGraph(graph).edges;
  const edges=site.matches?graphEdges.filter(edge=>site.matches(edge)):[graphEdges.find(edge=>edge.source===site.source)].filter(Boolean);
  const guides={};
  for(const edge of edges){
    const strip=Y.Landscape42.warp(Y.Geo.ribbon(edge.points,site.guideWidth||1.8,.32));
    const v=Y.CampusTerrain.warp('route-'+edge.id,strip).v,xyz=[];
    for(let j=0;j<v.length;j+=8)xyz.push([v[j],v[j+1],v[j+2]]);
    const paving=pavingFaces({points:walkways.points,paving:faces},bounds(xyz));
    paving.sort((a,b)=>b.tri[0][1]-a.tri[0][1]);
    guides[edge.id]=onFinishedPaving(xyz,paving);
  }
  return guides;
};
