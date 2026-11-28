'use strict';
// Positions below are the existing doorway frames in the registered renderers.
const hospital=[353.486,-406.764,-2.39];
const shao=[-379.475,153.205,Math.atan2(-1.155,-25.723)];
function world([x,z,r],u,v){return [x+u*Math.cos(r)+v*Math.sin(r),z-u*Math.sin(r)+v*Math.cos(r)];}
function local([x,z,r],point){const dx=point[0]-x,dz=point[1]-z;return [dx*Math.cos(r)-dz*Math.sin(r),dx*Math.sin(r)+dz*Math.cos(r)];}
function areas(){
 const p=(x,z)=>world(hospital,x,z),s=(x,z)=>world(shao,x,z);
 // The two remote corners lie on the edge of the existing hospital footway.
 // Stop the recess outside the closed inner leaves; keep the hospital solid.
 const a=[p(-2.48,.14),p(-2.48,1.25),[343.393,-417.97],[343.702,-413.03],p(2.48,1.25),p(2.48,.14)];
 const b=[s(-5.40,1.10),s(-.04,1.10),s(-.04,-7.49),s(-5.40,-7.49)];
 return [{pickId:17,ring:[...a,a[0]]},{pickId:190,ring:[...b,b[0]]}];
}
const floors17=new Set(['hospital17-vestibule-floor','hospital17-entrance-approach']);
const walls17=new Set(['hospital17-vestibule-side','hospital17-door-leaf','site-chengfu17-box']);
function collect(key,geometry,rows,Y,floor,wall){
 const shaoBox=key==='site-shaoyuan190-box';
 if(!shaoBox&&!floors17.has(key)&&!walls17.has(key))return;
 const id=shaoBox?190:17,base=Y.CampusTerrain.objectHeight(id,0,0),v=geometry().v;
 for(let i=0;i<rows.length;i+=28){
  if(rows[i+21]!==id)continue;
  const m=rows.subarray(i,i+16);
  let isFloor=floors17.has(key),isWall=walls17.has(key);
  if(shaoBox){
   const [u,z]=local(shao,[m[12],m[14]]),y=m[13]-base,lo=y-m[5]/2,hi=y+m[5]/2;
   if(u>=0||z< -7.76||z>1.12)continue;
   // Select the four actual arrival treads and their platform. The elevated
   // stair and gallery have no navigable deck in this closed canteen survey.
   isFloor=hi<=.66&&hi>.03&&m[0]*m[0]+m[2]*m[2]>25;
   const upperStairSide=lo>=.63&&lo<.68&&hi>1.16&&u< -3.61;
   const posts=lo>=.63&&lo<.68&&Math.abs(hi-3.98)<.05&&z>-.55;
   const inner=hi>2.90&&z< -7.50&&Math.abs(u+1.99)<1.50;
   isWall=upperStairSide||posts||inner;
  }
  if(!isFloor&&!isWall)continue;
  for(let j=0;j<v.length;j+=24){
   const tri=[0,8,16].map(k=>Y.M.apply(m,[v[j+k],v[j+k+1],v[j+k+2],1]).slice(0,3));
   const n=Y.M.cross(Y.M.sub(tri[1],tri[0]),Y.M.sub(tri[2],tri[0])),length=Math.hypot(...n);
   if(isFloor&&n[1]>.8*length)floor(id,tri);
   if(isWall&&Math.abs(n[1])<.25*length)wall(id,tri);
  }
 }
}
module.exports={areas,collect};
