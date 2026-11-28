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
// The guide map and a campus visitor place the low dining volume directly
// against the Hall. Use the slopes of both actual façades; the end returns,
// roof pitch and flashing are fits, not a survey or an interior connection.
const diningWallZ=x=>320.301+(x+4.356)*(319.624-320.301)/(26.347+4.356);
const hallWallZ=x=>324.443+(x-.461)*(320.168-324.443)/(81.757-.461);
// North-west, north-east, south-east, south-west. Edges 0 and 2 abut
// the dining hall and the theatre respectively. Only the two ends are exposed.
const contactRing=[[.40,diningWallZ(.40)-.15],[26.07,diningWallZ(26.07)-.15],
 [26.28,hallWallZ(26.28)+.045],[.63,hallWallZ(.63)+.045]];
contactRing.push(contactRing[0]);
const capKey='062-face-south-box',railKey='062-face-south-cyl8_1';
function handles(key){return key===capKey||key===railKey;}
function fit(key,source,spatial,geometry){
 if(!handles(key))return null;
 const out=[],start=contactRing[0][0],end=contactRing[1][0];
 let changed=false;
 for(let i=0;i<source.length;i+=28){
  const row=source.subarray(i,i+28);
  if(row[21]!==196){out.push(...row);continue;}
  const cap=key===capKey&&(row[20]===24||row[20]===25)&&row[0]>30&&row[5]<=.31;
  const wire=key===railKey&&row[4]>30&&Math.abs(row[5])<.001;
  if(cap||wire){
   // A box is centred on the origin; the old horizontal guard wire uses
   // a unit cylinder whose longitudinal axis runs from zero to one.
   const axis=cap?0:4,offset=cap?.5:0,span=row[axis],x=row[12]-offset*span;
   for(const [l,r] of [[x,start],[end,x+span]]){
    if(r<=l)continue;
    const fragment=new Float32Array(row),scale=(r-l)/span;
    const shift=(l+(r-l)*offset-row[12])/span;
    for(let j=0;j<3;j++){
     fragment[axis+j]=row[axis+j]*scale;
     fragment[12+j]=row[12+j]+row[axis+j]*shift;
    }
    out.push(...fragment);
   }
   changed=true;continue;
  }
  if(key===railKey&&row[20]===9&&row[5]>.25&&row[5]<.31&&row[12]>start&&row[12]<end){
   changed=true;continue;
  }
  out.push(...row);
 }
 if(!changed)return null;
 const data=Float32Array.from(out);
 return {data,spatial:Y.Visibility.prepare(data,geometry),geometry,count:data.length/28};
}
function emitContact(engine){
 const brick=new G.Geometry(),roof=new G.Geometry(),stone=new G.Geometry();
 const matrix=M.transform([13.4,0,322]);
 const point=(p,y)=>[p[0]-13.4,y,p[1]-322];
 // Continue the dining hall's flat roof at its existing height. The
 // shallow fall reaches the Hall wall below its second row of windows.
 const deck=p=>7.386-.066*(p[1]-diningWallZ(p[0]));
 const face=(g,a,b,la,lb,ha,hb)=>g.quad(point(a,la),point(a,ha),point(b,hb),point(b,lb));
 const corners=contactRing.slice(0,4);
 const underside=-.75,base=.42;
 for(let i=0;i<4;i++){
  const a=corners[i],b=corners[(i+1)%4];
  face(stone,a,b,underside,underside,base,base);
  face(brick,a,b,base,base,deck(a)-.14,deck(b)-.14);
  face(stone,a,b,deck(a)-.14,deck(b)-.14,deck(a),deck(b));
 }
 const [nw,ne,se,sw]=corners;
 roof.quad(...[nw,sw,se,ne].map(p=>point(p,deck(p))));
 brick.quad(...corners.map(p=>point(p,underside)));
 // A shallow folded return meets the taller Hall. The old roof now runs
 // directly onto the addition on its north side, without an internal parapet.
 const toward=(a,b,d)=>{
  const k=d/Math.hypot(b[0]-a[0],b[1]-a[1]);
  return [a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k];
 };
 const east=toward(se,ne,.20),west=toward(sw,nw,.20);
 roof.quad(point(se,deck(se)+.035),point(east,deck(east)),point(west,deck(west)),point(sw,deck(sw)+.035));
 for(const [name,g,color,material] of [['masonry',brick,'#a8aea7',30],['roof',roof,'#929b91',25],['stone',stone,'#bdbfb3',24]]){
  engine.add('yannan196-hall-contact-'+name,g,matrix,color,[material,196,0,0]);
 }
}
function emit(engine){
 emitContact(engine);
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
Y.YannanHallCourt={approach,world,ring,wallRings,contactRing,heightAt,cutGround,handles,fit,emit};
})(YY);
