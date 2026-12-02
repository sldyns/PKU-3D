/* Huang Ting Fang east court. The two September 2013 Science Road views show
 * grey flags up to the asphalt, straight turf margins and the cross aisle to
 * the entrance. May 2017 imagery resolves the parking apron and four mapped
 * beds. The adjacent worksite obscures parts of the yard in 2025 and 2026. */
(function(Y){
'use strict';
const key='site-walk-science183-east-flags';
const lawnIds=new Set(['way/1100981092','way/1100981093','way/1100981094','way/1100981095']);
const feature=id=>Y.CAMPUS.features.find(f=>f.properties.pickId===id);
function outline(){
 const point=Y.ScienceTeachingEastSteps.point,wings=Y.ScienceTeachingEastWings;
 const wall=feature(183).geometry.coordinates[0],street=feature(38);
 // Read the same two edge vertices per road section as the asphalt mesh.
 // The northern apron crosses two joints of Science Road.
 const asphalt=Y.Geo.ribbon(street.geometry.coordinates,street.properties.width,.12).v;
 const shoulderAt=i=>[asphalt[i*48],asphalt[i*48+2]];
 const atX=(a,b,x)=>[x,a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0])];
 const shoulder=[atX(shoulderAt(2),shoulderAt(3),289.2),shoulderAt(3),shoulderAt(4),
  atX(shoulderAt(4),shoulderAt(5),340)];
 // The unrecorded east planting edge is visible in the 2017 orthophoto.
 // Keep the central crossing open to the west wall of Science Building 3.
 const north=[point(36.2,-32),point(35.1,-28),point(35.1,-.4)],south=[point(35.1,6.0),point(35.1,27.4)];
 const wall3=feature(8).geometry.coordinates[0][0];
 const eastAt=v=>{
  const [x,z]=point(0,v),[ex,ez]=point(1,v),[a,b]=[wall3[7],wall3[6]];
  const dx=b[0]-a[0],dz=b[1]-a[1];
  return point(((a[0]-x)*dz-(a[1]-z)*dx)/((ex-x)*dz-(ez-z)*dx),v);
 };
 const wing=feature(25).geometry.coordinates[0][0],southWing=feature(15).geometry.coordinates[0][0];
 const southCorner=southWing.findIndex(p=>p[0]===297.658);
 const ne=point(wings.northFront,wings.northStart),se=point(wings.southFront,wings.southEnd);
 const eastWall=Y.ScienceTeachingEastEntry.yardWall.map(([u,v])=>point(u,v));
 // The west wing, south inter-building court and steps each keep their own footprint.
 return [...shoulder,...north,eastAt(-.4),eastAt(6),...south,wing[3],wing[2],wing[1],wing[0],
  southWing[southCorner+1],atX(southWing[southCorner],southWing[southCorner+1],se[0]),
  se,...eastWall,ne,atX(wall[0],ne,289.2),shoulder[0]];
}
function emit(engine){
 const court=outline(),lawns=Y.CAMPUS.landcover.filter(f=>lawnIds.has(f.id)).map(f=>f.ring);
 const mesh=new Y.Geo.Geometry(),origin=Y.ScienceTeachingEastSteps.point(0,0),axis=Y.ScienceTeachingEastSteps.point(1,0);
 const c=axis[0]-origin[0],s=axis[1]-origin[1];
 const uv=([x,z])=>[(x-origin[0])*c+(z-origin[1])*s,(-(x-origin[0])*s+(z-origin[1])*c)*.62];
 for(const tri of Y.Footprints.capTriangles([court,...lawns]))mesh.tri(...tri.map(([x,z])=>[x,.12,z]),tri.map(uv));
 // Close the low stone edge between the pavement and the mapped grass surface.
 for(const ring of lawns)for(let i=1;i<ring.length;i++){
  const [a,b]=[ring[i-1],ring[i]];
  mesh.quad([a[0],.035,a[1]],[a[0],.12,a[1]],[b[0],.12,b[1]],[b[0],.035,b[1]]);
 }
 // The oblique toe crosses the former recess limit. Cut the actual flight
 // after triangulation so both side returns meet exposed stone at their feet.
 const flight=Y.ScienceTeachingEastSteps.walkArea.ring.slice(0,-1);
 const xs=flight.map(p=>p[0]),zs=flight.map(p=>p[1]);
 mesh.v=Y.CampusTerrain.cutFootprint(Float32Array.from(mesh.v),{
  bounds:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],cutPolygons:[flight]
 });
 engine.add(key,mesh,Y.M.identity(),'#aaa9a5',[55,183,0,0]);
}
function trimFootway(vertices){
 // Only way/1159305375 enters this small rectangle, from the Science Road
 // carriageway centre to the east doorway. Retire its old narrow pavement
 // there; the centreline, guide and graph owners are independent.
 const point=Y.ScienceTeachingEastSteps.point;
 const cut=[[-1,-41],[8,-41],[8,2],[-1,2]].map(([u,v])=>point(u,v));
 return Y.CampusTerrain.cutFootprint(vertices,{bounds:[293,137,306,183],cutPolygons:[cut]});
}
Y.ScienceTeachingEastYard={key,emit,trimFootway,get approachPoints(){
 // In the three street panoramas this lane passes between the wall planting
 // and the western edge of the four mapped beds. Recent imagery resolves the
 // light surface here but cannot establish the earlier wall-side grass cover.
 const point=Y.ScienceTeachingEastSteps.point;
 return [point(10.2,-23.8),point(10.35,-6.6)];
}};
})(YY);
