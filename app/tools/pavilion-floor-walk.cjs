'use strict';
// The open timber pavilion on the Honghu hill has two nested stone slabs.
// Register their drawn tops and the actual uprights before admitting its OSM envelope.
module.exports=function pavilionFloorWalk(){
 let lower=0,upper=0,columns=0,rails=0;
 const near=(x,y)=>Math.abs(x-y)<.002;
 function collect(key,geometry,rows,Y,wall,paving){
  if(key!=='box'&&key!=='pavilion390-square-column'&&key!=='pavilion390-north-rail')return;
  for(let i=0;i<rows.length;i+=28){
   if(rows[i+21]!==390)continue;
   const m=rows.subarray(i,i+16);let floor=false;
   if(key==='box'){
    if(rows[i+20]!==10)continue;
    const w=Math.hypot(m[0],m[2]),d=Math.hypot(m[8],m[10]);
    if(near(w,7.7)&&near(d,7.7)&&near(m[5],.36)){floor=true;lower++;}
    else if(near(w,7.25)&&near(d,7.25)&&near(m[5],.16)){floor=true;upper++;}
    else if(!(near(w,.59)&&near(d,.59)&&near(m[5],.24)))continue;
   }else if(key==='pavilion390-square-column')columns++;
   else rails++;
   const v=geometry().v;
   for(let j=0;j<v.length;j+=24){
    const p=[0,8,16].map(k=>Y.M.apply(m,[v[j+k],v[j+k+1],v[j+k+2],1]).slice(0,3));
    const normal=Y.M.cross(Y.M.sub(p[1],p[0]),Y.M.sub(p[2],p[0]));
    const length=Math.hypot(...normal);if(!length)continue;
    if(floor){
     if(normal[1]>.95*length)paving(p);
    }else if(Math.abs(normal[1])<.2*length)wall(390,p);
   }
  }
 }
 return {collect,complete:()=>lower===1&&upper===1&&columns===4&&rails>0};
};
