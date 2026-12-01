/* White, side-hung lanterns at the north island landing, from the 45:10 and
   45:25 frames. All dimensions use the local shaft height as their unit. */
(function(Y){'use strict';
const {Geo:G,M}=Y;
const shadeX=.095,shadeY=.905,shadeHeight=.128,shadeRadius=.0406;
const profile=[[-.50,.48],[-.46,.74],[-.35,.94],[-.20,1],[.23,1],[.36,.94],[.46,.73],[.50,.48]];
function model(){
 const frame=new G.Geometry(),glass=new G.Geometry();
 function boxRing(x0,x1,z,y){return [[x0,y,-z],[x1,y,-z],[x1,y,z],[x0,y,z]];}
 function casing(rows){
  const bottom=rows[0],top=rows[rows.length-1];
  frame.quad(...bottom);frame.quad(top[0],top[3],top[2],top[1]);
  for(let j=1;j<rows.length;j++)for(let i=0;i<4;i++){
   const k=(i+1)%4,a=rows[j-1],b=rows[j];frame.quad(a[i],b[i],b[k],a[k]);
  }
 }
 // The photograph shows an integral rectangular boot and a bevel into the
 // shaft. Its concealed toe leaves material below a slightly uneven surface.
 casing([boxRing(-.019,.019,.019,-.035),boxRing(-.019,.019,.019,.216),
         boxRing(-.012,.012,.012,.239),boxRing(-.012,.012,.012,.997)]);
 // Thin hood, narrow raised ridge and projecting ridge cap.
 casing([boxRing(-.044,.167,.051,.994),boxRing(-.044,.167,.051,.998)]);
 casing([boxRing(-.019,.131,.008,.997),boxRing(-.022,.134,.011,1.019)]);
 casing([boxRing(-.021,.133,.012,1.018),boxRing(-.025,.137,.015,1.026)]);
 // A tapered gusset carries the shade from the side of the shaft to the hood.
 casing([boxRing(-.010,.012,.009,.944),boxRing(-.010,.082,.009,.986),
         boxRing(-.010,.103,.010,.995)]);
 function pt(turn,h,r){
  return [shadeX+Math.cos(turn)*r,h,Math.sin(turn)*r];
 }
 function circular(g,levels,segments){
  for(let i=0;i<segments;i++){
   const a=i*2*Math.PI/segments,b=(i+1)*2*Math.PI/segments;
   for(let j=1;j<levels.length;j++){
    const [lo,r]=levels[j-1],[hi,R]=levels[j];
    g.quad(pt(a,lo,r),pt(a,hi,R),pt(b,hi,R),pt(b,lo,r));
   }
   const [lo,r]=levels[0],[hi,R]=levels[levels.length-1];
   g.tri(pt(0,lo,0),pt(a,lo,r),pt(b,lo,r));
   g.tri(pt(0,hi,0),pt(b,hi,R),pt(a,hi,R));
  }
 }
 const levels=profile.map(([dy,r])=>[shadeY+dy*shadeHeight,r*shadeRadius]);
 circular(glass,levels,24);
 circular(frame,[[.831,.005],[.833,.012],[.841,.0198],[.842,.018]],12);
 circular(frame,[[.968,.018],[.974,.016],[.976,.011],[.996,.011]],12);
 // Narrow raised meridians track the rounded ends of the diffuser. Each
 // crosses the glass surface so the two geometries stay joined at all scales.
 for(let i=0;i<8;i++){
  const a=(i+.26)*Math.PI/4;
  for(let j=1;j<levels.length;j++){
   const rib=([y,r])=>[pt(a-.00064/r,y,r),pt(a,y,r+.0007),pt(a+.00064/r,y,r)];
   const lo=rib(levels[j-1]),hi=rib(levels[j]);
   for(let k=0;k<2;k++)frame.quad(lo[k],hi[k],hi[k+1],lo[k+1]);
  }
 }
 return {frame,glass};
}
// groundY is the actual finished surface at the shaft, in the caller's
// vertical coordinate system. For pre-relief rows supply the grade increment
// applied by CampusTerrain.objectHeight; no grade is sampled at runtime.
function measuredFixtures(){
 // Heights are relative to the same pre-relief island landform as the rendered
 // surfaces. The ordinary row-placement pass adds its current objectHeight.
 const locations=[
  [-76.8670,-182.3367,3.1525,1.36136,.12], // east, path wearing surface
  [-84.5083,-184.9382,3.1641,1.20951,.04]  // west, island42-relief soil
 ];
 return locations.map(([x,z,shaftHeight,yaw,surface])=>({
  x,z,shaftHeight,yaw,groundY:Y.Landscape42.elevation(x,z)+surface
 }));
}
function emit(engine,fixtures=measuredFixtures()){
 if(!fixtures.length)return;
 const {frame,glass}=model();
 for(const {x,z,groundY,shaftHeight:h,yaw,reliefOffset=0} of fixtures){
  if(![x,z,groundY,h,yaw,reliefOffset].every(Number.isFinite)||h<=0)throw new RangeError('Invalid island entry lamp placement');
  const m=M.transform([x,groundY-reliefOffset,z],[h,h,h],yaw);
  engine.add('island-entry-lamp-frame',frame,m,'#3b3d3e',[9,0,0,0]);
  engine.add('island-entry-lamp-diffuser',glass,m,'#dcd9cf',[12,0,0,0]);
 }
}
Y.IslandEntryLamps={emit};
})(YY);
