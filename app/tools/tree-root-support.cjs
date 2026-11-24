'use strict';

// During the terrain bake, intersect ground contacts and tree terminal rings
// with the same ground triangles the GPU receives. Store per-tree offsets in
// millimetres. The ordinary renderer only uploads its prepared instance data.
module.exports=function rootSupport(){
 const cell=8,bins=new Map(),trees=new Map();
 const cellKey=(x,z)=>x+65536*z;
 const soil=/^(?:ground-plate-0-top|geographic-basemap|campus-land-|mapped-green-|roads-pond|footpaths-pond|road-plazas|lawn-|site-verge-island-soil$|site-walk-|site-steps-|sports36-apron$|sport-\d+$|track40-infield$|island42-relief$|xiaojing42-hill-pond-ground-cut-3$)/;
 function probe(x,z){
  const p={x,z,floor:-Infinity},key=cellKey(Math.floor(x/cell),Math.floor(z/cell));
  let bin=bins.get(key);if(!bin)bins.set(key,bin=[]);bin.push(p);return p;
 }
 function register(rows,roots,objectHeight,collar=[]){
  if(roots.length!==5)throw Error('Unexpected buttress geometry');
  for(let i=0;i<rows.length;i+=28){
   const id=rows[i+21],tx=rows[i+12],ty=Math.fround(rows[i+13]+objectHeight(id,tx,rows[i+14])),tz=rows[i+14];
   if(trees.has(id))throw Error('Duplicate tree root record '+id);
   const point=([x,y,z])=>{
    const p=probe(tx+rows[i]*x+rows[i+4]*y+rows[i+8]*z,tz+rows[i+2]*x+rows[i+6]*y+rows[i+10]*z);
    p.y=ty+rows[i+1]*x+rows[i+5]*y+rows[i+9]*z;return p;
   };
   trees.set(id,{rings:roots.map(({ring})=>ring.map(point)),
    collar:collar.filter(c=>c.vertex%6===0).map(({k,u,v,p})=>({k,u,v,p:point(p)}))});
  }
 }
 function triangle(ax,ay,az,bx,by,bz,cx,cy,cz){
  const ux=bx-ax,uz=bz-az,vx=cx-ax,vz=cz-az,det=ux*vz-uz*vx;
  if(Math.abs(det)<1e-8)return;
  const west=Math.floor(Math.min(ax,bx,cx)/cell),east=Math.floor(Math.max(ax,bx,cx)/cell);
  const north=Math.floor(Math.min(az,bz,cz)/cell),south=Math.floor(Math.max(az,bz,cz)/cell);
  for(let z=north;z<=south;z++)for(let x=west;x<=east;x++){
   const bin=bins.get(cellKey(x,z));if(!bin)continue;
   for(const p of bin){
    const dx=p.x-ax,dz=p.z-az,u=(dx*vz-dz*vx)/det,v=(ux*dz-uz*dx)/det;
    if(u>=-1e-7&&v>=-1e-7&&u+v<=1.0000001)p.floor=Math.max(p.floor,ay+u*(by-ay)+v*(cy-ay));
   }
  }
 }
 function sample(rows,geometry){
  const v=geometry.v,face=new Float64Array(9);
  for(let i=0;i<rows.length;i+=28){
   for(let j=0;j<v.length;j+=24){
    for(let k=0;k<3;k++){
     const idx=j+k*8,x=v[idx],y=v[idx+1],z=v[idx+2];
     for(let axis=0;axis<3;axis++)face[k*3+axis]=rows[i+12+axis]+x*rows[i+axis]+y*rows[i+4+axis]+z*rows[i+8+axis];
    }
    triangle(...face);
   }
  }
 }
 function offsets(){
  const result=[];
  for(const [id,{rings,collar}] of trees){
   const gaps=rings.map(ring=>Math.min(...ring.map(p=>p.y-p.floor)));
   // Missing support must leave the source geometry intact.
   if(!gaps.every(Number.isFinite))continue;
   const shifts=gaps.map(g=>g>=-.034&&g<=.018?0:Math.round((-.012-g)*1000));
   let highest=-Infinity;
   for(const {k,u,v,p} of collar)if(Number.isFinite(p.floor)){
    highest=Math.max(highest,p.y-p.floor+(u*shifts[k]+v*shifts[(k+1)%5])/1000);
   }
   const sink=highest>.012?Math.ceil((highest+.007)*1000):0;
   if(sink&&(sink>2047||shifts[3]<-4096||shifts[3]>4095))throw Error('Tree collar exceeds packed millimetre range at '+id);
   if(sink||shifts.some(Boolean))result.push(sink?[id,...shifts,sink]:[id,...shifts]);
  }
  return result;
 }
 return {probe,register,sample,offsets,isSoil:key=>soil.test(key)};
};
