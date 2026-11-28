'use strict';
// All support and collision triangles come from the actual placed objects.
// Each footprint exception is limited to a publicly visible exterior landing.
const id=48,angle=Math.atan2(3.831,60.474),c=Math.cos(angle),s=Math.sin(angle);
function world(u,v){return [-1.981+c*u+s*v,42.582-s*u+c*v];}
function areas(){
 const south=[[23.7,24.145],[36.9,24.145],[36.9,18.96],[31.78,18.96],
              [31.78,17.88],[28.82,17.88],[28.82,18.96],[23.7,18.96]];
 const north=[[28.8,-1.71],[38,-1.71],[38,-.16],[31.80,-.16],[31.80,.36],[28.8,.36]];
 return [north,south].map(points=>({pickId:id,ring:[...points,points[0]].map(([u,v])=>world(u,v))}));
}
const prefix='teaching-one-north-',stairs='015-south-front-stairs-box',porch='015-south-three-bay-porch-box',door='015-south-door-box';
const floorKeys=new Set([prefix+'ramp',prefix+'threshold',stairs]);
const wallKeys=new Set([prefix+'door-glass',prefix+'reveal',prefix+'rail-post',prefix+'rail']);
function collect(key,geometry,rows,Y,floor,wall){
 if(!floorKeys.has(key)&&!wallKeys.has(key)&&key!==porch&&key!==door)return;
 const v=geometry().v;
 for(let i=0;i<rows.length;i+=28){
  if(rows[i+21]!==id)continue;
  const m=rows.subarray(i,i+16);
  const plinth=Math.abs(m[5]-.6)<.005;
  const up=floorKeys.has(key)||((key===porch||key===door)&&plinth);
  const barrier=wallKeys.has(key)||(key===porch&&Math.abs(m[5]-3.12)<.005)||
                (key===door&&rows[i+20]===5&&Math.abs(m[5]-2.73)<.005);
  if(!up&&!barrier)continue;
  for(let j=0;j<v.length;j+=24){
   const tri=[0,8,16].map(k=>Y.M.apply(m,[v[j+k],v[j+k+1],v[j+k+2],1]).slice(0,3));
   const n=Y.M.cross(Y.M.sub(tri[1],tri[0]),Y.M.sub(tri[2],tri[0])),len=Math.hypot(...n);
   if(up&&n[1]>.90*len)floor(id,tri);
   if(barrier&&Math.abs(n[1])<.25*len)wall(id,tri);
  }
 }
}
module.exports={areas,collect};
