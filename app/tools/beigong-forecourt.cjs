'use strict';
// The mapped roof extends across the paved west forecourt. Follow the emitted
// sill and paired stair flights to the closed door, including the open ground
// beside both outer pedestals. Coordinates are in metres from the door frame.
const origin=[-313.46021,-146.81154],u=[.015488,.999880],v=[-.999880,.015488];
const world=(a,b)=>[origin[0]+a*u[0]+b*v[0],origin[1]+a*u[1]+b*v[1]];
const ring=[[-17.5,9.2],[17.5,9.2],[17.5,.52],[2.62,.52],[2.62,-.12],[-2.62,-.12],[-2.62,.52],[-17.5,.52],[-17.5,9.2]].map(([a,b])=>world(a,b));
const bounds=[-.12,9.2,-17.5,17.5];
const ranged=(x,z,axis)=>(x-origin[0])*axis[0]+(z-origin[1])*axis[1];
const walls=new Set(['office105-entry163-panels','office105-entry163-frame','office105-entry163-glass','office105-entry163-return']);
const stone=new Set(['v30-office105-stair-landing','office105-entry163-floor','v30-clipped-105-office-#adada2|10|0','v30-clipped-105-office-#c1c0b2|10|0']);
function clip(poly,axis,edge,sign){
 const out=[];
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],da=(ranged(a[0],a[2],axis)-edge)*sign,db=(ranged(b[0],b[2],axis)-edge)*sign;
  if(da>=0)out.push(a);
  if((da>0&&db<0)||(da<0&&db>0))out.push(a.map((x,k)=>x+(b[k]-x)*da/(da-db)));
 }
 return out;
}
function section(tri){
 let p=tri;
 for(const [axis,edge,sign] of [[v,bounds[0],1],[v,bounds[1],-1],[u,bounds[2],1],[u,bounds[3],-1]])p=clip(p,axis,edge,sign);
 return p;
}
function collect(key,geometry,rows,Y,floor,wall){
 const ground=key==='campus-land-pond-ground-cut-2',isStone=stone.has(key),isDoor=walls.has(key),boxes=key==='v30-box',carving=key==='v30-office105-scan-dragons318';
 if(!ground&&!isStone&&!isDoor&&!boxes&&!carving)return;
 let vertices;
 for(let i=0;i<rows.length;i+=28){
  const m=rows.subarray(i,i+28);if(!ground&&m[21]!==105)continue;
  const steps=boxes&&Math.abs(Math.hypot(m[0],m[2])-5.95)<.04&&Math.abs(m[5]-.24)<.012&&Math.abs(Math.hypot(m[8],m[10])-.67)<.03;
  const sill=boxes&&Math.abs(ranged(m[12],m[14],u))<.1&&Math.abs(ranged(m[12],m[14],v))<.5&&m[5]<.3&&Math.hypot(m[0],m[2])>2;
  if(boxes&&!steps&&!sill)continue;
  vertices??=geometry().v;
  for(let j=0;j<vertices.length;j+=24){
   const tri=[0,8,16].map(k=>Y.M.apply(m,[vertices[j+k],vertices[j+k+1],vertices[j+k+2],1]).slice(0,3));
   if(tri.every(p=>p[0]<-324)||tri.every(p=>p[0]>-312)||tri.every(p=>p[2]<-165)||tri.every(p=>p[2]>-128))continue;
   const normal=Y.M.cross(Y.M.sub(tri[1],tri[0]),Y.M.sub(tri[2],tri[0])),length=Math.hypot(...normal);if(length<1e-9)continue;
   const top=normal[1]>.85*length&&!isDoor&&!carving;
   const barrier=!ground&&!steps&&!sill&&(!carving?Math.abs(normal[1])<.20*length:true);
   if(!top&&!barrier)continue;
   const p=section(tri);
   for(let k=2;k<p.length;k++){const face=[p[0],p[k-1],p[k]];if(top)floor(105,face);else wall(105,face);}
  }
 }
}
module.exports={collect,areas:()=>[{pickId:105,ring}]};
