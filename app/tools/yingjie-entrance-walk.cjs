'use strict';
// Harvest only the finished tops and upright barriers after terrain placement.
// The central door bank remains closed, with open space under the glazed head.
const floorKeys=new Set(['v19-forecourt','v19-entry-step','yingjie-front-recess','yingjie-front-apron']);
const wallKeys=new Set(['yingjie-front-doors','yingjie-front-recess','v19-entrance-pier','v19-planter-edge','v19-low-hedge']);
function collect(key,geometry,rows,Y,court,wall,paving){
 const floor=floorKeys.has(key)||Y.YingjiePlazaGround?.handles(key),barrier=wallKeys.has(key);
 if(!floor&&!barrier)return;
 const v=geometry().v;
 for(let i=0;i<rows.length;i+=28){
  if(rows[i+21]!==184)continue;
  const m=rows.subarray(i,i+16);
  for(let j=0;j<v.length;j+=24){
   const tri=[0,8,16].map(k=>Y.M.apply(m,[v[j+k],v[j+k+1],v[j+k+2],1]).slice(0,3));
   const n=Y.M.cross(Y.M.sub(tri[1],tri[0]),Y.M.sub(tri[2],tri[0])),len=Math.hypot(...n);
   if(floor&&n[1]>.97*len){court(184,tri);paving(tri);}
   if(barrier&&Math.abs(n[1])<.05*len)wall(184,tri);
  }
 }
}
module.exports={collect};
