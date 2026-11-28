'use strict';
// Project only the west door's published tread tops, landing and closed
// glazing. The independent sunken court uses the same building pick ID.
const owner=92,centre=[251.06569778,425.90320950];
const along=[.04749,.998872],rims={};
function collect(key,geometry,rows,Y,floor,wall){
 if(key!=='box')return;
 let vertices;
 for(let i=0;i<rows.length;i+=28){
  if(rows[i+21]!==owner)continue;
  const r=rows.subarray(i,i+16),dx=r[12]-centre[0],dz=r[14]-centre[1];
  const across=dx*along[0]+dz*along[1],out=-dx*along[1]+dz*along[0];
  if(Math.abs(across)>5.2||out< -3.92||out>2.12)continue;
  const width=Math.hypot(r[0],r[2]),depth=Math.hypot(r[8],r[10]),height=r[5],mat=rows[i+20];
  const tread=mat===10&&Math.abs(width-11.347)<.003&&Math.abs(depth-.33)<.002;
  const landing=mat===10&&Math.abs(width-11.347)<.003&&Math.abs(depth-4.236)<.003;
  const glazing=mat===28&&Math.abs(depth-.14)<.002&&Math.abs(height-2.39)<.002&&out< -3.58;
  const stile=mat===29&&Math.abs(depth-.09)<.002&&Math.abs(height-3.17)<.002&&out< -3.58;
  if(!tread&&!landing&&!glazing&&!stile)continue;
  if(tread&&Math.abs(height-.136)<.002)rims.first=Array.from(r);
  if(landing)rims.landing=Array.from(r);
  vertices??=geometry().v;
  for(let j=0;j<vertices.length;j+=24){
   const ny=vertices[j+4];
   if(tread||landing){if(ny<.99)continue;}
   else if(Math.abs(ny)>.01)continue;
   const tri=[0,8,16].map(k=>Y.M.apply(r,[vertices[j+k],vertices[j+k+1],vertices[j+k+2],1]).slice(0,3));
   if(tread||landing)floor(owner,tri);else wall(owner,tri);
  }
 }
}
function areas(){
 const {first,landing}=rims;
 if(!first||!landing)throw Error('Missing second teaching building west steps or landing');
 const point=(m,x,z)=>[0,2].map(i=>m[12+i]+x*m[i]+z*m[8+i]);
 // Stop at the outer face of the closed glass. The outer edge lies just
 // inside the native Float32 tread, preserving support on the contour.
 const p=[point(first,-.499,.49),point(first,.499,.49),point(landing,.499,-.478),point(landing,-.499,-.478)];
 return [{pickId:owner,ring:[...p,p[0]]}];
}
module.exports={collect,areas};
