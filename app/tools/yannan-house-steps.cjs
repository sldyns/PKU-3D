'use strict';
// Use the finished, terrain-placed stone at houses 51 and 52. The porch cuts
// end at their existing platforms; closed door leaves and piers bound them.
const floorParts=new Map([
 ['v30-yannan258-porch-approach-step',258],['v30-yannan258-porch-floor',258],
 ['yannan259-entry-step',259],['yannan259-door-threshold',259]
]);
const wallParts=new Map([
 ...['porch-stone-base','porch-base-cap','porch-brick-pier','door-reveal','leaf-glass','leaf-stile','lower-panel']
  .map(part=>['v30-yannan258-'+part,258]),
 ...['door-leaf','door-jamb','door-glass','door-panel','porch-pier'].map(part=>['yannan259-'+part,259])
]);
const landings=new Map();
function collect(key,geometry,rows,Y,floor,wall,paving){
 const isFloor=floorParts.has(key),owner=isFloor?floorParts.get(key):wallParts.get(key);
 if(!owner)return;
 const vertices=geometry().v;
 for(let i=0;i<rows.length;i+=28){
  const m=rows.subarray(i,i+28);if(m[21]!==owner)continue;
  // The tallest of the three overlapping stone slabs at 52 is the porch
  // landing. Use its real four corners even when the building datum changes.
  if(key==='v30-yannan258-porch-floor'||key==='yannan259-entry-step'&&Math.abs(m[5]-.36)<.002){
   const ring=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5],[-.5,-.5]].map(([x,z])=>
    [m[12]+x*m[0]+z*m[8],m[14]+x*m[2]+z*m[10]]);
   landings.set(owner,{pickId:owner,ring});
  }
  for(let j=0;j<vertices.length;j+=24){
   const tri=[0,8,16].map(k=>Y.M.apply(m,[vertices[j+k],vertices[j+k+1],vertices[j+k+2],1]).slice(0,3));
   const n=Y.M.cross(Y.M.sub(tri[1],tri[0]),Y.M.sub(tri[2],tri[0])),length=Math.hypot(...n);
   if(isFloor&&n[1]>.999*length){
    floor(owner,tri);paving(tri);
   }else if(!isFloor&&Math.abs(n[1])<.01*length)wall(owner,tri);
  }
 }
}
module.exports={collect,areas:()=>Array.from(landings.values())};
