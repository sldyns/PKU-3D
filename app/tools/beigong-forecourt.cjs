'use strict';
// The mapped roof extends across the paved west forecourt. Follow the emitted
// sill and paired stair flights to the closed door, including the open ground
// beside both outer pedestals. Coordinates are in metres from the door frame.
const origin=[-313.46021,-146.81154],u=[.015488,.999880],v=[-.999880,.015488];
const world=(a,b)=>[origin[0]+a*u[0]+b*v[0],origin[1]+a*u[1]+b*v[1]];
// Include the walking capsule on the ground around both ends of the long platform.
const bounds=[-.12,9.2,-18.2,19.45];
const [back,front,north,south]=bounds;
const ring=[[north,front],[south,front],[south,.52],[1.335,.52],[1.335,back],[-1.335,back],[-1.335,.52],[north,.52],[north,front]].map(([a,b])=>world(a,b));
const extent=[0,1].map(i=>[Math.min(...ring.map(p=>p[i])),Math.max(...ring.map(p=>p[i]))]);
const ranged=(x,z,axis)=>(x-origin[0])*axis[0]+(z-origin[1])*axis[1];
const walls=new Set(['office105-entry163-panels','office105-entry163-frame','office105-entry163-glass','office105-entry163-return']);
const stone=new Set(['v30-office105-stair-landing','office105-entry163-floor','v30-clipped-105-office-#adada2|10|0','v30-clipped-105-office-#c1c0b2|10|0']);
function stairBox(m){
 // The paired tread boxes meet the 1.30 m scan slab on their inner edges.
 const halfWidth=Math.hypot(m[0],m[2])/2;
 const centre=Math.abs(ranged(m[12],m[14],u)),depth=ranged(m[12],m[14],v);
 return depth>2.4&&depth<5.5&&Math.abs(centre-halfWidth-.65)<.025&&Math.abs(Math.hypot(m[8],m[10])-.67)<.03;
}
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
// The render mesh keeps its metre-scale local coordinates until draw time.
// Walk vertices are stored in world Float32. Round the inner arris toward
// its backing tread, so an inward half-ULP cannot erase the visible lip.
function roundToward(value, direction){
 const rounded=Math.fround(value);
 if((rounded-value)*direction>=0)return rounded;
 const spacing=2**(Math.floor(Math.log2(Math.abs(value)))-23);
 return Math.fround(rounded+direction*spacing);
}
function collect(key,geometry,rows,Y,floor,wall){
 if(key==='beigong-garden-rail'){
  // The continuous metal handrail spans every panel. Its two real vertical
  // faces give the visitor the painted rail's thickness on either side.
  const vertices=geometry().v;
  for(let j=0;j<vertices.length;j+=24){
   const heights=[vertices[j+1],vertices[j+9],vertices[j+17]];
   if(Math.min(...heights)<.530||Math.max(...heights)>.562||Math.max(...heights)-Math.min(...heights)<.02)continue;
   for(let i=0;i<rows.length;i+=28){
    const m=rows.subarray(i,i+28);
    wall(105,[0,8,16].map(k=>Y.M.apply(m,[vertices[j+k],vertices[j+k+1],vertices[j+k+2],1]).slice(0,3)));
   }
  }
  return;
 }
 const ground=key==='campus-land-pond-ground-cut-2'||key==='site-walk-beigong-paving',isStone=stone.has(key),isDoor=walls.has(key),boxes=key==='v30-box';
 const nosing=key==='beigong105-step-faces',upperSteps=key==='beigong105-door-steps',column=key==='v30-cyl16_1';
 const protectedPart=key==='v30-office105-scan-dragons318'||key==='beigong105-stair-cheeks'||key==='beigong105-cover-frame'||key.startsWith('beigong105-cover-glass-');
 if(!ground&&!isStone&&!isDoor&&!boxes&&!nosing&&!upperSteps&&!protectedPart&&!column)return;
 let vertices;
 for(let i=0;i<rows.length;i+=28){
  const m=rows.subarray(i,i+28);if(!ground&&m[21]!==105)continue;
  if(column&&(Math.abs(Math.abs(ranged(m[12],m[14],u))-1.58)>.03||Math.abs(ranged(m[12],m[14],v)-.55)>.03))continue;
  const steps=boxes&&stairBox(m);
  const sill=boxes&&Math.abs(ranged(m[12],m[14],u))<.1&&Math.abs(ranged(m[12],m[14],v))<.5&&m[5]<.3&&Math.hypot(m[0],m[2])>2;
  if(boxes&&!steps&&!sill)continue;
  vertices??=geometry().v;
  for(let j=0;j<vertices.length;j+=24){
   const tri=[0,8,16].map(k=>Y.M.apply(m,[vertices[j+k],vertices[j+k+1],vertices[j+k+2],1]).slice(0,3));
   if(tri.every(p=>p[0]<extent[0][0])||tri.every(p=>p[0]>extent[0][1])||tri.every(p=>p[2]<extent[1][0])||tri.every(p=>p[2]>extent[1][1]))continue;
   const normal=Y.M.cross(Y.M.sub(tri[1],tri[0]),Y.M.sub(tri[2],tri[0])),length=Math.hypot(...normal);if(length<1e-9)continue;
   // The sloping side blocks carry the two porch columns. Only the flat
   // treads between them lead up to the door.
   const doorSideBlock=upperSteps&&Math.abs(tri.reduce((sum,p)=>sum+ranged(p[0],p[2],u),0)/3)>1.56;
   // The dressed stone noses project up to 20 mm beyond the original boxes.
   // Follow both upward bevels out to the lip, including the steeper round.
   const top=normal[1]>(nosing?1e-6:.85)*length&&!isDoor&&!protectedPart&&!column&&!doorSideBlock;
   const barrier=protectedPart||doorSideBlock||!nosing&&!ground&&!upperSteps&&!steps&&!sill&&Math.abs(normal[1])<.20*length;
   if(!top&&!barrier)continue;
   if(nosing&&normal[1]>.85*length){
    const rear=Math.min(vertices[j+2],vertices[j+10],vertices[j+18]);
    const high=Math.max(tri[0][1],tri[1][1],tri[2][1]);
    for(let k=0;k<3;k++)if(vertices[j+k*8+2]===rear&&tri[k][1]===high){
     tri[k][0]=roundToward(tri[k][0],-Math.sign(v[0]));
     tri[k][2]=roundToward(tri[k][2],-Math.sign(v[1]));
    }
   }
   const p=section(tri);
   for(let k=2;k<p.length;k++){const face=[p[0],p[k-1],p[k]];if(top)floor(105,face);else wall(105,face);}
  }
 }
}
module.exports={collect,areas:()=>[{pickId:105,ring}]};
