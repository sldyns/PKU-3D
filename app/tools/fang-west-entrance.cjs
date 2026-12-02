'use strict';
const porchApproachGuide=require('./porch-approach-guide.cjs');

module.exports=function fangWestEntrance(Y){
 const site=Y.FangWestEntrance,portico='040-west-portico-box',door='040-west-portico-040-door-box';
 let floorCount=0;
 function collect(key,geometry,rows,court,wall){
  if(key!==portico&&key!==door)return;
  const v=geometry().v;
  for(let i=0;i<rows.length;i+=28){
   const m=rows.subarray(i,i+28);
   if(m[21]!==site.owner)continue;
   const width=Math.hypot(m[0],m[2]),height=m[5];
   const floor=key===portico&&Math.abs(width-12.8)<.002&&height<=.381;
   // The central piers and the side returns are solid. The shallow beam
   // above the recess and the rail on its roof are above walking clearance.
   const barrier=key===door||key===portico&&height>2.9;
   if(!floor&&!barrier)continue;
   if(floor)floorCount++;
   for(let j=0;j<v.length;j+=24){
    const tri=[0,8,16].map(k=>Y.M.apply(m,[v[j+k],v[j+k+1],v[j+k+2],1]).slice(0,3));
    const n=Y.M.cross(Y.M.sub(tri[1],tri[0]),Y.M.sub(tri[2],tri[0])),length=Math.hypot(...n);
    if(floor&&n[1]>.99*length)court(site.owner,tri);
    if(barrier&&Math.abs(n[1])<.01*length)wall(site.owner,tri);
   }
  }
 }
 function areas(){
  if(floorCount&&floorCount!==4)throw Error('Expected three west treads and one landing at Fang Libangqin');
  return floorCount?[site.area]:[];
 }
 function guides(graph,walkways){return porchApproachGuide(Y,site,graph,walkways);}
 return {collect,areas,guides};
};
