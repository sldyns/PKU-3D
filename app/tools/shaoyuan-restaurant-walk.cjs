'use strict';
const prefix='032-restaurant-candidate-';
const floors=new Set(['steps','runner','landing'].map(s=>prefix+s));
const walls=new Set(['side-walls','piers','glass','door-frames'].map(s=>prefix+s));
walls.add('shaoyuan124-planter');
function collect(key,geometry,rows,Y,floor,wall,paving){
 const support=floors.has(key);if(!support&&!walls.has(key))return;
 const v=geometry().v;
 for(let i=0;i<rows.length;i+=28){
  if(rows[i+21]!==124)continue;
  const m=rows.subarray(i,i+16);
  for(let j=0;j<v.length;j+=24){
   const tri=[0,8,16].map(k=>Y.M.apply(m,[v[j+k],v[j+k+1],v[j+k+2],1]).slice(0,3));
   const n=Y.M.cross(Y.M.sub(tri[1],tri[0]),Y.M.sub(tri[2],tri[0])),length=Math.hypot(...n);
   if(!length)continue;
   // The annex stands outside the dorm's footprint. Ordinary paving keeps
   // its stair independent of permissions to enter the dormitory itself.
   if(support&&n[1]>.99*length)paving(tri);
   if(!support&&Math.abs(n[1])<.01*length)wall(124,tri);
  }
 }
}
module.exports={collect};
