'use strict';
const porchApproachGuide=require('./porch-approach-guide.cjs');
const portico='041-west-portico-box',sideBays='041-west-portico-041-side-portal-glazing-box';
const near=(a,b)=>Math.abs(a-b)<.002;

module.exports=function mengWestWalk(Y){
 const site=Y.MengWestEntrance;
 let floors=0;
 function fitRows(key,rows){
  if(key!==portico)return false;
  // The existing top stone laps the landing by 55 mm at identical height.
  // Move only the landing's front edge to the back of that stone. Its rear
  // edge still supports the full recessed door group at the same level.
  for(let i=0;i<rows.length;i+=28){
   const depth=Math.hypot(rows[i],rows[i+2]);
   if(rows[i+21]!==site.owner||!near(depth,3.1)||!near(rows[i+5],.45))continue;
   const overlap=.055,dx=rows[i]/depth,dz=rows[i+2]/depth;
   rows[i+12]+=dx*overlap/2;rows[i+14]+=dz*overlap/2;
   rows[i]-=dx*overlap;rows[i+2]-=dz*overlap;
   return true;
  }
  return false;
 }
 function collect(key,geometry,rows,court,wall){
  if(key!==portico&&key!==sideBays)return;
  const v=geometry().v;
  for(let i=0;i<rows.length;i+=28){
   const m=rows.subarray(i,i+28);if(m[21]!==site.owner)continue;
   const span=Math.hypot(m[8],m[10]),h=m[5];
   const floor=key===portico&&(near(span,17.6)||near(span,15))&&h<=.451;
   const foot=key===portico&&(near(h,1)||near(h,.52))&&near(Math.hypot(m[0],m[2]),.86);
   const barrier=key===sideBays?h>2.4:near(h,7.6)||foot||near(h,2.95)||near(h,2.62)||near(h,2.66);
   if(!floor&&!barrier)continue;
   if(floor)floors++;
   for(let j=0;j<v.length;j+=24){
    const tri=[0,8,16].map(k=>Y.M.apply(m,[v[j+k],v[j+k+1],v[j+k+2],1]).slice(0,3));
    const n=Y.M.cross(Y.M.sub(tri[1],tri[0]),Y.M.sub(tri[2],tri[0])),len=Math.hypot(...n);
    if(len<1e-8)continue;
    if(floor&&n[1]>.99*len)court(site.owner,tri);
    // The inner and outer stone plinths both lie within a standing body.
    // Its cap also blocks a fresh spawn in the middle of the solid pier.
    if(barrier&&(Math.abs(n[1])<.01*len||foot&&n[1]>.99*len))wall(site.owner,tri);
    // A visitor can arrive within a solid column without crossing its sides.
    // Use an interior section of the shaft at standing-body height. This is
    // collision data only; it must never be registered as a walkable floor.
    if(key===portico&&near(h,7.6)&&near(span,1.82)&&n[1]>.99*len){
     wall(site.owner,tri.map(([x,y,z])=>[x,y-h+1.3,z]));
    }
   }
  }
 }
 function areas(){
  if(floors&&floors!==4)throw Error('Missing Meng Minwei landing or stone tread');
  return floors?[site.area]:[];
 }
 function guides(graph,walkways){
  return porchApproachGuide(Y,site,graph,walkways);
 }
 return {collect,areas,guides,fitRows};
};
