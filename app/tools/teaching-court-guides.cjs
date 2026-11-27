'use strict';

const {bounds,overlaps,partition,emit,pavingFaces,corridor}=require('./red-lake-guides.cjs').surfaceGeometry;

// Project the joined strip onto the actual upper slabs, individual treads and
// exterior paving. The timber floor of the excavated courtyard is a separate layer.
module.exports=function teachingCourtGuides(Y,graph,walkways){
 const court=Y.TeachingCourtyard,route=[],ranges=[];
 const edges=graph.edges.filter(e=>court.bridgeLeg(e)>=0).sort((a,b)=>court.bridgeLeg(a)-court.bridgeLeg(b));
 if(!edges.length)return {};
 if(edges.length!==5)throw Error('Expected three Teaching Two approach edges and two exterior branches');
 let joint=court.entry;
 for(const edge of edges.slice(0,3)){
  const line=court.passage(edge);
  if(Math.hypot(line[0][0]-joint[0],line[0][1]-joint[1])>.01)line.reverse();
  if(Math.hypot(line[0][0]-joint[0],line[0][1]-joint[1])>.01)throw Error('Disconnected Teaching Two bridge route');
  if(!route.length)route.push(line[0]);
  const start=route.length-1;
  route.push(...line.slice(1));joint=route.at(-1);
  ranges.push({id:edge.id,start,end:route.length-1});
 }
 // Compute the mitres once so adjoining route IDs share both edge vertices.
 const ribbon=corridor(Y,route,1.8);
 const strips=ranges.map(({id,start,end})=>({id,g:{v:ribbon.v.slice(48*start,48*end)}}));
 for(const edge of edges.slice(3))strips.push({id:edge.id,g:corridor(Y,court.passage(edge),1.8)});
 const xyz=[];
 for(const {g} of strips)for(let i=0;i<g.v.length;i+=8)xyz.push(g.v.slice(i,i+3));
 const box=bounds(xyz),t=Y.CampusTerrain,tops=walkways.courts.get(court.owner);
 if(!tops?.length)throw Error('Missing Teaching Two courtyard support');
 const lowerLimit=t.objectHeight(court.owner,...court.entry)+court.rim-.25;
 const upper=pavingFaces({points:walkways.points,paving:tops},box).filter(face=>
  face.tri.every(p=>p[1]>=lowerLimit));
 const faces=upper.concat(pavingFaces(walkways,box));
 const mean=face=>(face.tri[0][1]+face.tri[1][1]+face.tri[2][1])/3;
 faces.sort((a,b)=>mean(b)-mean(a));
 const guides={};
 for(const {id,g} of strips){
  const ground=t.warp('site-walk-teaching-guide',g).v,out=[];
  for(let i=0;i<ground.length;i+=24){
   const tri=[0,8,16].map(k=>[ground[i+k],ground[i+k+1],ground[i+k+2]]);
   const extent=bounds(tri);
   let uncovered=[tri];
   for(const face of faces){
    if(!overlaps(extent,face.box))continue;
    const next=[];
    for(const polygon of uncovered){
     const {inside,outside}=partition(polygon,face.tri);
     if(inside)emit(out,inside,face.height);
     next.push(...outside);
    }
    uncovered=next;if(!uncovered.length)break;
   }
   // The far end meets the original footway outside the custom upper paving.
   for(const polygon of uncovered)emit(out,polygon,p=>p[1]+.10);
  }
  guides[id]=out;
 }
 return guides;
};
