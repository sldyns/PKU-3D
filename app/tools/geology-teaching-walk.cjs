'use strict';
// The unchanged #185 landing and three treads are cubes grouped with the much
// higher canopy fittings. Collect their real top triangles after terrain fit.
const owner=185;
const entrances=new Map([
 ['056-face-0-056-single-entry-provisional-north-box',4.2],
 ['056-face-2-056-three-part-entry-provisional-south-box',6.5]
]);
function collect(key,geometry,rows,Y,floor){
 const width=entrances.get(key);
 if(!width)return;
 const v=geometry().v;
 for(let i=0;i<rows.length;i+=28){
  if(rows[i+21]!==owner)continue;
  const m=rows.subarray(i,i+16);
  if(Math.abs(Math.hypot(m[0],m[2])-width)>.002||m[5]>.541)continue;
  const depth=Math.hypot(m[8],m[10]);
  if(Math.abs(depth-.58)>.002&&Math.abs(depth-.37)>.002)continue;
  for(let j=0;j<v.length;j+=24){
   if(v[j+4]<.99)continue;
   const tri=[0,8,16].map(k=>Y.M.apply(m,[v[j+k],v[j+k+1],v[j+k+2],1]).slice(0,3));
   floor(owner,tri);
  }
 }
}
function areas(){
 const r=Math.atan2(3.453,62.874),c=Math.cos(r),s=Math.sin(r);
 const world=(u,v)=>[116.841+(31.487+u)*c+v*s,166.352-(31.487+u)*s+v*c];
 // The navigation index admits one contour per owner. Join the two stair
 // ends through the solid interior. Only the exterior treads have support
 // triangles, so neither the closed doorway nor indoor space can be entered.
 // Stay just inside the top triangles at the perimeter to absorb float error.
 const narrow=2.095,broad=3.245,nEdge=.8-1.585,sEdge=18.06-.8+1.585;
 const ring=[world(-narrow,nEdge),world(narrow,nEdge),world(narrow,.8),world(broad,17.26),
             world(broad,sEdge),world(-broad,sEdge),world(-broad,17.26),world(-narrow,.8)];
 return [{pickId:owner,ring:[...ring,ring[0]]}];
}
module.exports={collect,areas};
