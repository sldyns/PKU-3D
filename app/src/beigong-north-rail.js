/* The museum's 2023 sony_006 panorama shows a curved curb rail and two
 * independent, shorter planter returns beside the lower stair. The sampled
 * lengths stop at the pedestrian lane or at the last identifiable post. */
(function(Y){
'use strict';
const origin=[-303.98405,-180.6908],angle=.015488602403984619,c=Math.cos(angle),s=Math.sin(angle);
const runs=[
 [[-3.55,5.53],[-2.10,5.76],[-.68,5.95],[.52,6.16],[1.53,6.28]],
 [[3.06,3.02],[3.06,3.95]],[[6.97,3.05],[6.97,3.95]]
];
const panelKey='beigong-north-green-panel',postKey='beigong-north-green-post';
const green='#284936',owner=105;
function point(u,v){return [origin[0]-c*u-s*v,origin[1]+s*u-c*v];}

function ironPanel(){
 const g=new Y.Geo.Geometry(),cube=Y.Geo.box();
 function bar(x0,y0,x1,y1,width,depth=width){
  const dx=x1-x0,dy=y1-y0,len=Math.hypot(dx,dy),cs=dx/len,sn=dy/len;
  for(let i=0;i<cube.v.length;i+=8){
   const [x,y,z,nx,ny,nz,u,v]=cube.v.slice(i,i+8);
   g.v.push((x0+x1)/2+dx*x-sn*width*y,(y0+y1)/2+dy*x+cs*width*y,z*depth,
            cs*nx-sn*ny,sn*nx+cs*ny,nz,u,v);
  }
 }
 for(const h of [.051,.695])bar(-.5,h,.5,h,.033,.040);
 for(const h of [.176,.565])bar(-.45,h,.45,h,.014,.020);
 for(const x of [-.45,.45])bar(x,.051,x,.695,.014,.020);
 bar(0,.176,0,.565,.012,.015);
 bar(-.45,.371,.45,.371,.012,.015);
 for(const side of [-1,1])for(const top of [-1,1]){
  const edge=.371+top*.1945,corner=edge+top*.042;
  bar(side*.45,corner,side*.382,corner,.014,.020);
  bar(side*.382,corner,side*.382,edge,.014,.020);
  // The four curved steel strips meet the central cross at midspan.
  let x0=0,y0=.371+top*.188;
  for(let i=1;i<=5;i++){
   const t=i/5,x=side*(.045*t+.391*t*t),y=.371+top*.188*(1-t)*(1-t);
   bar(x0,y0,x,y,.009,.013);x0=x;y0=y;
  }
 }
 return g;
}
function emit(engine){
 const terrain=engine.terrain||Y.CampusTerrain;
 const g=ironPanel(),cube=Y.Geo.box();
 const post=new Y.Geo.Geometry();
 for(const [bottom,top,width] of [[-.055,.718,.064],[.718,.735,.072],[.735,.752,.052]]){
  for(let i=0;i<cube.v.length;i+=8)
   post.v.push(width*cube.v[i],(top+bottom)/2+(top-bottom)*cube.v[i+1],width*cube.v[i+2],...cube.v.slice(i+3,i+8));
 }
 function add(key,mesh,m,color,mat){engine.add(key,mesh,m,color,[mat,owner,0,0]);}
 runs.forEach((run,index)=>{
  const curb=index===0;
  const points=run.map(([u,v])=>{
   const [x,z]=point(u,v);
   // The planter's outer post stands on way/33278345; the inner end stands
   // in the grass. Heights below are relative to the building's later lift.
   const finish=curb?.115:v>3.5?.12:.053;
   const y=finish+(terrain?.height(x,z)||0)-(terrain?.objectHeight(owner,x,z)||0);
   return [x,y,z];
  });
  for(let i=0;i<points.length;i++){
   const a=points[i],b=points[i+1]||points[i-1],dx=b[0]-a[0],dz=b[2]-a[2],length=Math.hypot(dx,dz);
   const yaw=Math.atan2(-dz,dx);
   add(postKey,post,Y.M.transform(a,[1,1,1],yaw),green,29);
   if(i+1===points.length)break;
   const mid=a.map((p,k)=>(p+b[k])/2),m=Y.M.transform(mid,[length,1,1],yaw);
   m[1]=b[1]-a[1];
   add(panelKey,g,m,green,29);
   if(curb){
    const bed=Y.M.transform([mid[0],mid[1]-.069,mid[2]],[length-.008,.14,.145],yaw);
    bed[1]=(b[1]-a[1])*(length-.008)/length;
    add('beigong-north-curbstone',cube,bed,'#969285',10);
   }
  }
 });
}
// The fitted panel perimeter is continuous at body scale. Only this low
// vertical envelope blocks the walker and camera; the route above stays clear.
function collect(key,geometry,rows,context,court,wall){
 if(key!==panelKey)return;
 for(let i=0;i<rows.length;i+=28){
  const m=rows.subarray(i,i+16);
  const at=(x,y)=>context.M.apply(m,[x,y,0,1]).slice(0,3);
  const a=at(-.5,0),b=at(.5,0),c=at(.5,.752),d=at(-.5,.752);
  wall(owner,[a,b,c]);wall(owner,[a,c,d]);
 }
}
Y.BeigongNorthRail={emit,collect};
})(YY);
