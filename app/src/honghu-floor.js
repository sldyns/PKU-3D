/* Ground visible beside the Red Lake name stone in the November 2026 photograph.
   Use the drawn hill triangles. The surrounding campus soil is a separate, lower surface. */
(function(Y){'use strict';
const hillKey='xiaojing42-hill-pond-ground-cut-3';
const marker=Y.HonghuMarker,origin=marker.point(0),up=marker.point(1),side=marker.point(0,1);
const ux=up[0]-origin[0],uz=up[1]-origin[1],rx=side[0]-origin[0],rz=side[1]-origin[1];
function sampler(vertices,indices){
 if(Y.PavilionNorthTerrace){
  // Match the float32 corners used to bake the walk surface.
  vertices=new Float32Array(vertices);
  const fixed=Y.PavilionNorthTerrace.prepareRoadSupport(vertices,indices);
  for(let i=0;i<vertices.length;i+=8){
   const x=vertices[i],z=vertices[i+2];
   if(!fixed(x,z))vertices[i+1]+=Y.PavilionNorthTerrace.cut(x,z);
  }
 }
 // Index the native faces around both photographs. Retain the upper surface where faces overlap.
 const cells=new Map(),count=indices?.length??vertices.length/8;
 for(let i=0;i<count;i+=3){
  const a=8*(indices?.[i]??i),b=8*(indices?.[i+1]??i+1),c=8*(indices?.[i+2]??i+2);
  const x=vertices[a],z=vertices[a+2],bx=vertices[b]-x,bz=vertices[b+2]-z,cx=vertices[c]-x,cz=vertices[c+2]-z;
  const box=[x+Math.min(0,bx,cx),z+Math.min(0,bz,cz),x+Math.max(0,bx,cx),z+Math.max(0,bz,cz)];
  if(box[2]<-305||box[0]>-287||box[3]<-348||box[1]>-311)continue;
  const det=bx*cz-bz*cx;
  if(Math.abs(det)<=1e-10)continue;
  const f={x,z,y:vertices[a+1],bx,bz,cx,cz,by:vertices[b+1]-vertices[a+1],cy:vertices[c+1]-vertices[a+1],det,box};
  for(let ix=Math.floor(box[0]-1e-7);ix<=Math.floor(box[2]+1e-7);ix++){
   for(let iz=Math.floor(box[1]-1e-7);iz<=Math.floor(box[3]+1e-7);iz++){
    const key=ix+65536*iz;if(!cells.has(key))cells.set(key,[]);cells.get(key).push(f);
   }
  }
 }
 return (x,z)=>{
  let top=null;
  for(const f of cells.get(Math.floor(x)+65536*Math.floor(z))||[]){
   if(x<f.box[0]-1e-7||z<f.box[1]-1e-7||x>f.box[2]+1e-7||z>f.box[3]+1e-7)continue;
   const dx=x-f.x,dz=z-f.z,u=(dx*f.cz-dz*f.cx)/f.det,v=(dz*f.bx-dx*f.bz)/f.det;
   if(u>=-1e-7&&v>=-1e-7&&u+v<=1+1e-7){const y=f.y+u*f.by+v*f.cy;if(top===null||y>top)top=y;}
  }
  return top;
 };
}
function local(x,z){
 const dx=x-origin[0],dz=z-origin[1];return [dx*ux+dz*uz,dx*rx+dz*rz];
}
function cover(x,z){
 // Fit two small, feathered margins. The distant slope is outside the photograph.
 const [t,r]=local(x,z);
 function patch(at,right,length,width){
  const a=(t-at)/length,b=(r-right)/width;
  const k=Math.max(0,Math.min(1,(1-a*a-b*b)*1.85));
  return k*k*(3-2*k);
 }
 return Math.max(patch(1,-1.50,2.65,1.50),.74*patch(2.03,1.04,1.65,.77));
}
function emit(engine,clusters,broad,floor){
 const M=Y.M,point=marker.point;
 const plants=[[-.47,-1.99,.43,.24],[.38,-2.16,.49,.38],[1.32,-1.85,.56,.54],
  [2.04,-1.62,.49,.48],[2.47,-1.97,.59,.66],[2.65,1.31,.49,.48],[3.24,1.47,.59,.62]];
 plants.forEach(([t,r,w,h],i)=>{
  const [x,z]=point(t,r),y=floor(x,z);if(y===null)return;
  const v=i%3,g=clusters[v],m=M.transform([x,y-.018,z],[w,h,w],i*2.4);
  engine.add('site-island-shore-twigs-'+v,g.wood,m,'#675842',[6,390,0,0]);
  engine.add('site-island-shore-leaves-'+v,g.leaves,m,'#758341',[45,390,0,0],[2,-2,1,1]);
  if(broad&&i%2===0)engine.add('langrun-shoulder-broad-leaves',broad,m,'#698141',[45,390,0,0],[2,-2,1,1]);
 });
 const fall={...clusters[0].litter,plantSeasons:4},rng=M.rng(3901116);
 for(let i=0;i<34;i++){
  const right=i%5===4,t=right?1.18+rng()*2.2:-.81+rng()*3.3,r=right?.99+rng()*.49:-1.05-rng()*1.28;
  const [x,z]=point(t,r);if(cover(x,z)<.20)continue;
  const y=floor(x,z),h=.17,samples=[floor(x+h,z),floor(x-h,z),floor(x,z+h),floor(x,z-h)];
  if(y===null||samples.includes(null))continue;
  const size=.50+rng()*.34,m=M.transform([x,y+.004,z],[size,1,size],rng()*Math.PI*2);
  const dx=(samples[0]-samples[1])/(2*h),dz=(samples[2]-samples[3])/(2*h);
  m[1]=dx*m[0]+dz*m[2];m[9]=dx*m[8]+dz*m[10];
  const v=Math.floor(i/3)%3,seasonal=i%3!==0;
  engine.add(seasonal?'honghu-autumn-leaf-fall':'site-island-litter-'+v,seasonal?fall:clusters[v].litter,m,'#8a7553',[3,390,0,0],[0,-8,1,1]);
 }
}
Y.HonghuFloor={hillKey,sampler,local,cover,emit};
})(YY);
