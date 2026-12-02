// OSM way 1568420011, between nodes 5677293528 and 6362807947.
// The October 2026 trace fixes the axis. Both Wayback aerials are tree-covered
// here. The width continues the mapped path's display width; the slab, its
// freeboard above pond 3 (+0.50 m) and buried bearings are model fits.
(function(Y){'use strict';
const source='way/1568420011',deckKey='langrun-north-footbridge-deck';
const ends=[[-130.249,-553.840],[-122.068,-554.828]];
const dx=ends[1][0]-ends[0][0],dz=ends[1][1]-ends[0][1],length=Math.hypot(dx,dz);
const ux=dx/length,uz=dz/length,deckHeight=.76,soffit=.60,approachLength=6.5;
function coordinate(t,side){
 return [ends[0][0]+t*ux-side*uz,ends[0][1]+t*uz+side*ux];
}
// Match Geo.ribbon's first/second edges when progressing west to east.
function section(end){return [coordinate(end*length,1),coordinate(end*length,-1)];}
function onDeck(x,z){
 const rx=x-ends[0][0],rz=z-ends[0][1],t=rx*ux+rz*uz;
 return t>=-1e-6&&t<=length+1e-6&&Math.abs(rz*ux-rx*uz)<=1.000001;
}
// Distance follows the curving approach centreline outwards from its bridge
// end. Both sides of a path section share the station, keeping its seam level.
function approachHeight(distanceFromEnd,x,z,terrain){
 const road=terrain.ground(x,z)+.12;
 const f=Math.min(1,Math.abs(distanceFromEnd)/approachLength);
 return deckHeight+(road-deckHeight)*f;
}
function atHeight([x,z],y){return [x,y,z];}
function emit(engine,terrain){
 const top=new Y.Geo.Geometry(),shell=new Y.Geo.Geometry();
 const west=section(0).map(p=>atHeight(p,deckHeight)),east=section(1).map(p=>atHeight(p,deckHeight));
 top.quad(west[0],east[0],east[1],west[1]);
 // The two short bearings sit on dry land. The whole wetted channel is open
 // under the span. End faces follow the same TIN as the adjoining bank.
 const stations=[0,.48,length-.48,length];
 function row(t,buried){
  return [1,-1].map(s=>{
   const p=coordinate(t,s);
   return atHeight(p,buried?Math.min(soffit,terrain.ground(...p))-.08:soffit);
  });
 }
 for(let i=0;i<stations.length-1;i++){
  const a=stations[i],b=stations[i+1],bearing=i!==1;
  const A=row(a,bearing),B=row(b,bearing);
  const cap=p=>atHeight([p[0],p[2]],deckHeight);
  shell.quad(cap(A[0]),A[0],B[0],cap(B[0]));
  shell.quad(cap(B[1]),B[1],A[1],cap(A[1]));
  shell.quad(A[1],B[1],B[0],A[0]);
  if(bearing){
   const outer=i===0?A:B,inner=i===0?B:A,edge=row(i===0?b:a,false);
   if(i===0){
    shell.quad(cap(outer[1]),outer[1],outer[0],cap(outer[0]));
    shell.quad(edge[0],inner[0],inner[1],edge[1]);
   }else{
    shell.quad(cap(outer[0]),outer[0],outer[1],cap(outer[1]));
    shell.quad(edge[1],inner[1],inner[0],edge[0]);
   }
  }
 }
 engine.add(deckKey,top,Y.M.identity(),'#c4c1b3',[10,218,0,0]);
 engine.add('langrun-north-footbridge-shell',shell,Y.M.identity(),'#a6a497',[10,218,0,0]);
}
function guides(graph){
 const result={};
 for(const edge of graph.edges){
  if(edge.source!==source)continue;
  const limits=[edge.points[0],edge.points[edge.points.length-1]]
   .map(([x,z])=>Math.max(0,Math.min(length,(x-ends[0][0])*ux+(z-ends[0][1])*uz))).sort((a,b)=>a-b);
  const [A,B]=limits.map(t=>[.9,-.9].map(s=>atHeight(coordinate(t,s),deckHeight)));
  result[edge.id]=[A[0],B[0],B[1],A[0],B[1],A[1]].flat();
 }
 return result;
}
Y.LangrunNorthFootbridge={source,deckKey,ends,section,onDeck,deckHeight,approachLength,approachHeight,emit,guides};
})(YY);
