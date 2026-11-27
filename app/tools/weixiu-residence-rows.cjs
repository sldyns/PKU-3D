'use strict';
const vm=require('node:vm');

// Record the same dormitory windows, mullions, parapets and course bands as
// ordinary footprint rendering. Only the two owners' shared instance rows
// are replaced; their existing walls, bases, roof meshes and east wings remain.
module.exports=function residenceRows(Y,legacyWindows){
 const model={...Y,Builder:class extends Y.Builder{}};
 vm.runInNewContext(legacyWindows,{YY:model});
 const owners=Y.WeixiuResidenceFloors.bars;
 const groups=new Map([['box',new Map()],['recessFrametrue',new Map()]]);
 for(const f of Y.CAMPUS.features){
  const p=f.properties;if(owners.get(p.pickId)!==p.id)continue;
  const add=(key,g,m,c,meta,uv=[0,0,1,1])=>{
   const users=groups.get(key);if(!users)throw Error('Unexpected residence facade mesh '+key);
   if(!users.has(p.pickId))users.set(p.pickId,[]);
   users.get(p.pickId).push(...m,...Y.M.color(c),1,...meta,...uv);
  };
  const b=Object.assign(Object.create(model.Builder.prototype),{e:{add},cache:{},origin:[0,0,0],rotation:0,id:p.pickId,anim:0});
  Y.Landscape42.withElevation(b,f,()=>Y.WeixiuResidenceFloors.draw(b,f,()=>{}));
 }
 return function replace(key,rows,spatial,geometry){
  const group=groups.get(key);if(!group)return null;
  const parts=new Map(),existing=new Map();
  for(const [id,values] of group){
   const data=new Float32Array(values);
   parts.set(id,{data,spatial:Y.Visibility.prepare(data,geometry)});
   existing.set(id,0);
  }
  for(let i=21;i<rows.length;i+=28)if(parts.has(rows[i]))existing.set(rows[i],existing.get(rows[i])+1);
  if([...existing.values()].some(n=>!n))throw Error('Missing signed residence rows in '+key);
  const count=rows.length/28+[...parts].reduce((n,[id,p])=>n+p.data.length/28-existing.get(id),0);
  const output=new Float32Array(count*28),bounds=new Float32Array(count*5),written=new Set();let start=0,at=0;
  function copy(end){
   output.set(rows.subarray(start*28,end*28),at*28);
   bounds.set(spatial.subarray(start*5,end*5),at*5);at+=end-start;
  }
  for(let i=0;i<rows.length/28;i++){
   const id=rows[i*28+21],part=parts.get(id);if(!part)continue;
   copy(i);start=i+1;
   if(written.has(id))continue;
   output.set(part.data,at*28);bounds.set(part.spatial,at*5);
   at+=part.data.length/28;written.add(id);
  }
  copy(rows.length/28);
  if(at!==count)throw Error('Incomplete residence facade row update');
  return {data:output,spatial:bounds,geometry,count};
 };
};
