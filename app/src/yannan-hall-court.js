/* A student-reported exterior descent between Yannan and the Hall leads to a
 * pair of glass café doors. The location along the northern service wing,
 * steps and rail dimensions are fitted. The landing ends at the closed doors. */
(function(Y){
'use strict';
const M=Y.M,G=Y.Geo;
const x0=32,z0=322.71,rotation=Math.atan2(4.275,81.296),co=Math.cos(rotation),si=Math.sin(rotation);
const half=1.95,front=-6.30,steps=10,going=.395,rise=.162,top=.16,landing=top-steps*rise;
function world(u,v){return [x0+co*u+si*v,z0-si*u+co*v];}
function local(x,z){return [(x-x0)*co-(z-z0)*si,(x-x0)*si+(z-z0)*co];}
function rectangle(left,start,right,end){return [[left,start],[right,start],[right,end],[left,end],[left,start]].map(p=>world(...p));}
const ring=rectangle(-half,front,half,0);
const transform=M.transform([x0,0,z0],[1,1,1],rotation);
// Classify each tread lip by its two uploaded Float32 world corners. This
// avoids choosing the neighbouring tread on the exact diagonal boundary.
const treadEdges=Array.from({length:steps},(_,i)=>{
 const z=Math.fround(front+i*going);
 return [-half,half].map(u=>{
  const p=M.apply(transform,[Math.fround(u),0,z,1]);
  return [Math.fround(p[0]),Math.fround(p[2])];
 });
});
const wallRings=[rectangle(-half-.12,front,-half+.09,0),rectangle(half-.09,front,half+.12,0),rectangle(-half,-.14,half,.04)];
const keys=new Set(['ground-plate-0-top-pond-ground-cut-0','geographic-basemap-pond-ground-cut-1','campus-land-pond-ground-cut-2']);
function insideBounds(x,z){return x>29.60&&x<34.10&&z>316.20&&z<322.91;}
function heightAt(x,z){
 if(!insideBounds(x,z))return null;
 const [u,v]=local(x,z);
 if(Math.abs(u)>half||v<front||v>0)return null;
 let i=steps;
 while(i>0){
  const [a,b]=treadEdges[i-1];
  if((b[0]-a[0])*(z-a[1])>=(b[1]-a[1])*(x-a[0]))break;
  i--;
 }
 return (Y.CampusTerrain?.objectHeight(196,x0,z0)||0)+top-i*rise;
}
function approach(portrait=false){
 const p=portrait?[40,309]:[42,307],q=portrait?[25.5,324]:[24.5,323.6];
 return {p,yaw:Math.atan2(q[0]-p[0],p[1]-q[1]),pitch:.045};
}
// Interpolate all eight original vertex words. Ignore whole triangles which
// miss the hole so clipping does not extend along any of the four cut lines.
const planes=[[8,-half,1],[8,half,-1],[9,front,1],[9,0,-1]];
function split(poly,axis,edge,sign){
 const keep=[],outside=[];
 let a=poly.at(-1),da=(a[axis]-edge)*sign;
 for(const b of poly){
  const db=(b[axis]-edge)*sign;
  if(da*db<0){
   const k=da/(da-db),cut=a.map((v,i)=>v+(b[i]-v)*k);
   keep.push(cut);outside.push(cut);
  }
  if(db>=0)keep.push(b);
  if(db<=0)outside.push(b);
  a=b;da=db;
 }
 return [keep,outside];
}
function area(poly){
 if(poly.length<3)return 0;
 let sum=0;
 const o=poly[0];
 for(let i=1;i+1<poly.length;i++){
  const a=poly[i],b=poly[i+1];sum+=(a[8]-o[8])*(b[9]-o[9])-(a[9]-o[9])*(b[8]-o[8]);
 }
 return Math.abs(sum)*.5;
}
function cutGround(key,geometry){
 if(!keys.has(key))return null;
 const v=geometry.v,out=[],loX=29.70,hiX=33.98,loZ=316.29,hiZ=322.84;
 let last=0;
 function append(a,b){for(let i=a;i<b;i++)out.push(v[i]);}
 for(let i=0;i<v.length;i+=24){
  if(Math.min(v[i],v[i+8],v[i+16])>=hiX||Math.max(v[i],v[i+8],v[i+16])<=loX||
     Math.min(v[i+2],v[i+10],v[i+18])>=hiZ||Math.max(v[i+2],v[i+10],v[i+18])<=loZ)continue;
  const tri=[0,8,16].map(j=>{
   const p=Array.from(v.slice(i+j,i+j+8));return [...p,...local(p[0],p[2])];
  });
  // At this map magnitude a Float32 Z has a 0.031 mm spacing.
  if(planes.some(([axis,edge,sgn])=>tri.every(p=>(p[axis]-edge)*sgn<=.000025)))continue;
  let kept=tri;const pieces=[];
  for(const plane of planes){
   if(!kept.length)break;
   const [next,outer]=split(kept,...plane);
   if(outer.length>=3)pieces.push(outer);
   kept=next;
  }
  if(area(kept)<1e-8)continue;
  append(last,i);last=i+24;
  for(const poly of pieces)for(let j=1;j+1<poly.length;j++){
   const tr=[poly[0],poly[j],poly[j+1]];
   if(area(tr)<1e-9)continue;
   for(const p of tr)for(let k=0;k<8;k++)out.push(p[k]);
  }
 }
 if(!last)return null;
 append(last,v.length);
 return {...geometry,v:Float32Array.from(out)};
}
function emit(engine){
 const stone=new G.Geometry(),treads=new G.Geometry(),edge=new G.Geometry(),steel=new G.Geometry(),frame=new G.Geometry(),glass=new G.Geometry();
 const cube=G.box();
 function box(g,x,y,z,w,h,d){
  for(let i=0;i<cube.v.length;i+=8){const v=cube.v;g.vertex([x+v[i]*w,y+v[i+1]*h,z+v[i+2]*d],v.slice(i+3,i+6),v.slice(i+6,i+8));}
 }
 // Capped posts and rails. Rails run along the outside edge of the cut.
 function tube(g,a,b,r){
  const axis=M.norm(M.sub(b,a)),u=M.norm(M.cross(axis,[1,0,0])),v=M.cross(axis,u),n=10;
  const end=(p,i)=>{const t=2*Math.PI*i/n;return p.map((e,k)=>e+r*(u[k]*Math.cos(t)+v[k]*Math.sin(t)));};
  for(let i=0;i<n;i++)g.quad(end(a,i),end(a,i+1),end(b,i+1),end(b,i));
  for(const [p,flip] of [[a,true],[b,false]])for(let i=1;i<n-1;i++)g.tri(end(p,0),end(p,flip?i+1:i),end(p,flip?i:i+1));
 }
 for(let i=0;i<steps;i++){
  const v=front+i*going,y=top-(i+1)*rise;
  treads.quad([-half,y,v],[-half,y,v+going],[half,y,v+going],[half,y,v]);
  stone.quad([-half,y,v],[half,y,v],[half,y+rise,v],[-half,y+rise,v]);
  box(edge,0,y+.002,v+.046,half*2-.12,.004,.040);
 }
 treads.quad([-half,landing,front+steps*going],[-half,landing,0],[half,landing,0],[half,landing,front+steps*going]);
 for(const sign of [-1,1]){
  const u=sign*half;
  // The head of the retaining wall follows the sloping plaza.
  const rim=v=>top+.10+.26*(v-front)/(-front);
  for(const [start,end] of [[front,front+steps*going],[front+steps*going,0]]){
   const y0=rim(start),y1=rim(end),out=u+sign*.12;
   const wall=[[u,landing-.07,start],[u,landing-.07,end],[u,y1,end],[u,y0,start]];
   stone.quad(...(sign>0?wall:wall.reverse()));
   const cap=[[u,y0,start],[u,y1,end],[out,y1,end],[out,y0,start]];
   edge.quad(...(sign>0?cap:cap.reverse()));
   const back=[[out,landing-.07,start],[out,y0,start],[out,y1,end],[out,landing-.07,end]];
   stone.quad(...(sign>0?back:back.reverse()));
  }
  const x=u+sign*.045;
  for(const v of [front+.12,front+2.17,front+4.22,-.16]){
   tube(steel,[x,rim(v)-.015,v],[x,rim(v)+.89,v],.026);
  }
  for(const h of [.50,.91])tube(steel,[x,rim(front+.10)+h,front+.10],[x,rim(-.16)+h,-.16],h>.8?.032:.022);
  const r=u-sign*.11,a=front+.20,b=front+steps*going-.18;
  tube(steel,[r,top+.78,a],[r,landing+.85,b],.030);
  for(const [v,h] of [[a,top+.78],[b,landing+.85]])tube(steel,[r,h,v],[u,h,v],.024);
 }
 // The hall's north wall remains solid behind the fitted exterior threshold.
 const back=-.045,clear=2.02,doorH=2.16;
 for(const dir of [-1,1]){
  const full=half-clear/2;box(stone,dir*(clear/2+full/2),landing+1.16,back,full,2.32,.105);
  const x=dir*clear/4,w=clear/2;
  box(glass,x,landing+doorH/2,back-.014,w-.080,doorH-.105,.045);
  for(const side of [-1,1])box(frame,x+side*(w/2-.020),landing+doorH/2,back-.052,.040,doorH,.065);
  for(const y of [.035,1.03,doorH-.035])box(frame,x,landing+y,back-.052,w,.056,.066);
  const hx=dir*.115; tube(steel,[hx,landing+.82,back-.14],[hx,landing+1.38,back-.14],.018);
  for(const y of [.84,1.36])tube(steel,[hx,landing+y,back-.15],[hx,landing+y,back-.065],.019);
 }
 box(stone,0,landing+2.25,back,half*2,.18,.105);
 for(const [name,g,col,mat] of [['paving',treads,'#a5a398',21],['retaining',stone,'#b7b3a8',24],['nosings',edge,'#99988c',24],['rails',steel,'#a6b1ae',9],['door-frame',frame,'#646c69',24],['closed-glass',glass,'#627c78',5]]){
  engine.add('yannan196-hall-court-'+name,g,transform,col,[mat,196,0,0]);
 }
}
Y.YannanHallCourt={approach,world,ring,wallRings,heightAt,cutGround,emit};
})(YY);
