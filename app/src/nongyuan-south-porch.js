/* The west-facing staple-food counter and the south stair share a small court.
 * The southwest panoramas register the ground doors and the returning gallery.
 * The southern stair serves the upper western hall. Its dimensions are fitted. */
(function(Y){
'use strict';
const M=Y.M,angle=.0467,c=Math.cos(angle),s=Math.sin(angle);
const centre=()=>Y.CAMPUS.features.find(f=>f.properties.pickId===133).properties.centre;
function world(x,y,z){const [cx,cz]=centre();return [cx+c*x+s*z,y,cz-s*x+c*z];}
function matrix(x,y,z,w,h,d){return M.transform(world(x,y,z),[w,h,d],angle);}
const windowKeys=new Set(['v37-window-recess','v37-window-glass','v37-window-head','v37-window-jamb','v37-window-mullion','v37-window-transom']);
const portalKeys=new Set(['nong37-south-strip-curtain','v37-nong-south-entry-canopy','v37-nong-south-entry-column','v37-nong-south-entry-step']);
const shells=new Set(['v37-nong-south-wing-wall','v37-nong-main-wall','v37-nong-main-wall-head','v37-nong-main-wall-rear']);
function handles(key){return shells.has(key)||portalKeys.has(key)||windowKeys.has(key)||key==='plane'||key==='v37-nong-brick-course';}
// Cut the real body, retaining the grey brick above the openings and the
// backing behind both vestibules. The existing roof and north lobby stay put.
function subtract(box,cut){
 const lo=box.slice(0,3).map((v,i)=>Math.max(v,cut[i]));
 const hi=box.slice(3).map((v,i)=>Math.min(v,cut[i+3]));
 if(lo.some((v,i)=>hi[i]-v<.005))return [box];
 const core=box.slice(),pieces=[];
 for(let i=0;i<3;i++){
  if(lo[i]-core[i]>.005){const slab=core.slice();slab[i+3]=lo[i];pieces.push(slab);core[i]=lo[i];}
  if(core[i+3]-hi[i]>.005){const slab=core.slice();slab[i]=hi[i];pieces.push(slab);core[i+3]=hi[i];}
 }
 return pieces;
}
const southHall=[-22.2,-1,13.4,-7.12,8.9,19.68];
const counter=[-7.17,-1,29.25,-3.75,10.08,39.38];
const eastDoor=[20.75,-1,-37.65,23.58,7.35,-25.15];
function fit(key,source,spatial,geometry){
 if(!handles(key))return null;
 const [cx,cz]=centre(),rows=[];
 let changed=false;
 function relocated(row,m){const copy=row.slice();copy.set(m,0);rows.push(copy);changed=true;}
 for(let i=0;i<source.length;i+=28){
  const row=source.subarray(i,i+28);
  if(row[21]!==133){rows.push(row);continue;}
  const dx=row[12]-cx,dz=row[14]-cz,x=dx*c-dz*s,z=dx*s+dz*c,y=row[13];
  if(shells.has(key)){
   const w=Math.hypot(row[0],row[2]),h=row[5],d=Math.hypot(row[8],row[10]);
   const box=[x-w/2,y-h/2,z-d/2,x+w/2,y+h/2,z+d/2];
   let pieces=[box];
   for(const cut of key==='v37-nong-south-wing-wall'?[counter]:[southHall,eastDoor])pieces=pieces.flatMap(b=>subtract(b,cut));
   if(pieces.length===1&&pieces[0]===box){rows.push(row);continue;}
   for(const [a,b,n,e,f,t] of pieces)relocated(row,matrix((a+e)/2,(b+f)/2,(n+t)/2,e-a,f-b,t-n));
   changed=true;continue;
  }
  // The old five slits and portico were drawn facing south. Two photographs
  // and the east-side panorama register them immediately beside the cafe end wall.
  if(x>-22.6&&x<-8.2&&z>19.68&&z<24.1){
   if(key==='plane'){changed=true;continue;} // No horizontal name is legible on the east lintel.
   if(windowKeys.has(key)||portalKeys.has(key)){
    const sign=windowKeys.has(key)&&y>8;
    const outside=portalKeys.has(key)&&key!=='nong37-south-strip-curtain';
    const east=sign?23.55:outside?23.55:20.80;
    const target=world(east+z-19.79,y,-31.40-(x+15.42));
    const m=M.multiply(M.transform([0,0,0],[1,1,1],Math.PI/2),row);
    m.set(target,12);relocated(row,m);continue;
   }
  }
  // Remove only the previous generic windows behind the east entrance.
  const genericZ=key==='v37-window-jamb'?[-38.222,-35.642,-31.786,-29.206]:[-36.932,-30.496];
  if(windowKeys.has(key)&&x>23.6&&x<23.95&&genericZ.some(v=>Math.abs(z-v)<.006)&&Math.abs(row[0])<Math.abs(row[2])){
   changed=true;continue;
  }
  if(key==='v37-nong-brick-course'&&x>23.6&&x<23.8&&Math.hypot(row[0],row[2])>88){
   const half=Math.hypot(row[0],row[2])/2;
   for(const [a,b] of [[z-half,-37.66],[-25.14,z+half]]){
    const m=M.transform(world(x,y,(a+b)/2),[b-a,row[5],Math.hypot(row[8],row[10])],angle+Math.PI/2);
    relocated(row,m);
   }
   continue;
  }
  rows.push(row);
 }
 if(!changed)return null;
 const data=new Float32Array(rows.length*28);rows.forEach((r,i)=>data.set(r,i*28));
 return {data,geometry,spatial:Y.Visibility.prepare(data,geometry),count:rows.length};
}
// The stone yard in the southwest street views meets the east edge of
// Nongyuan West Road. Resolve that edge in the hall's local coordinates.
function westRoadEdge(){
 const road=Y.CAMPUS.features.find(f=>f.properties.id==='way/595764178');
 const [a,b]=road.geometry.coordinates,dx=b[0]-a[0],dz=b[1]-a[1];
 const half=road.properties.width/(2*Math.hypot(dx,dz)),[cx,cz]=centre();
 const endpoints=[a,b].map(([x,z])=>{
  x+=dz*half-cx;z-=dx*half+cz;
  return [c*x-s*z,s*x+c*z];
 });
 const [start,end]=endpoints;
 return z=>start[0]+(end[0]-start[0])*(z-start[1])/(end[1]-start[1]);
}
function paveWestCourt(apron,terrain,bottom){
 const street=westRoadEdge(),landingX=-22.12,north=19.70,corner=28.60,south=31.85;
 const datum=terrain?.ready?terrain.objectHeight(133,...centre()):0;
 function ground(x,z,offset){
  const p=world(x,0,z);
  return (terrain?.height(p[0],p[2])||0)+offset-datum;
 }
 const southHeight=x=>ground(x,south,.02);
 // The short southern apron drops from the level lobby toward open ground.
 // The west apron shares its entire return edge, including the corner vertex.
 const endX=-7.12;
 apron.quad([landingX,bottom,corner],[landingX,southHeight(landingX),south],
            [endX,southHeight(endX),south],[endX,bottom,corner]);
 const inner=z=>z<=corner?bottom:bottom+(southHeight(landingX)-bottom)*(z-corner)/(south-corner);
 function section(z){
  const x=street(z);
  return [[x,ground(x,z,.12),z],[landingX,inner(z),z]];
 }
 for(const [a,b] of [[north,corner],[corner,south]]){
  const count=Math.ceil((b-a)/.5);
  let [road,door]=section(a);
  for(let i=1;i<=count;i++){
   const [nextRoad,nextDoor]=section(a+(b-a)*i/count);
   apron.quad(road,nextRoad,nextDoor,door);
   road=nextRoad;door=nextDoor;
  }
 }
 // The counter steps and the south door meet the same paved yard in both
 // southwest panoramas. Its inner edge turns around the planted corner.
 // Match the two existing edges at the first section and the stone at the last.
 const endOfPaving=-15.8,firstZ=32.98,lastZ=38.18;
 const southAt=x=>southHeight(landingX)+(southHeight(endX)-southHeight(landingX))*(x-landingX)/(endX-landingX);
 function yardSection(z,t){
  const road=street(z),edge=-17.75+(endOfPaving+17.75)*t;
  const h=ground(landingX,z,.035);
  return [[road,ground(road,z,.12),z],[landingX,h+(southHeight(landingX)-h)*(1-t),z],
   [edge,southAt(-17.75)*(1-t)+bottom*t,z]];
 }
 const sections=[yardSection(south,0),yardSection(firstZ,1),yardSection(lastZ,1)];
 for(let i=1;i<sections.length;i++){
  const a=sections[i-1],b=sections[i];
  for(let j=0;j<2;j++)apron.quad(a[j],b[j],b[j+1],a[j+1]);
 }
 const outside=sections[2];
 for(let i=0;i<2;i++){
  const a=outside[i],b=outside[i+1];
  apron.quad(a,[a[0],ground(a[0],lastZ,-.025),lastZ],[b[0],ground(b[0],lastZ,-.025),lastZ],b);
 }
 const a=sections[0][2],b=sections[1][2];
 apron.quad(a,b,[b[0],ground(b[0],b[2],-.025),b[2]],[a[0],ground(a[0],a[2],-.025),a[2]]);
 // Close the two exposed cross sections down to the sloping soil. Without
 // the pavement bed the outermost visitor can see under the top triangles.
 for(const z of [north,south]){
  const [road,door]=section(z);
  const top=t=>[road[0]+(door[0]-road[0])*t,road[1]+(door[1]-road[1])*t,z];
  const toe=p=>[p[0],ground(p[0],z,-.025),z];
  const spans=Math.ceil(door[0]-road[0]);
  for(let i=0;i<spans;i++){
   const a=top(i/spans),b=top((i+1)/spans);
   if(z===north)apron.quad(toe(a),a,b,toe(b));
   else apron.quad(toe(b),b,a,toe(a));
  }
 }
}
function emit(engine){
 const G=Y.Geo;
 const frame=matrix(0,0,0,1,1,1);
 const parts={};
 function mesh(key,color,material){const part=parts[key]||(parts[key]={g:new G.Geometry(),color,material});return part.g;}
 const stone=mesh('steps','#bbbaae',24),brick=mesh('masonry','#a79d90',24);
 const frames=mesh('frames','#76817e',29),glass=mesh('glass','#688385',28);
 const rail=mesh('guards','#a4afac',29),white=mesh('stair-stringer','#e7e6db',24);
 const high=5.38,bottom=.18,counterTop=1.98;
 function box(g,a,y,n,b,h,t){
  const p=[a,y,n],q=[b,y,n],r=[b,y,t],v=[a,y,t],A=[a,h,n],B=[b,h,n],C=[b,h,t],D=[a,h,t];
  g.quad(D,C,B,A);g.quad(p,q,r,v);g.quad(p,A,B,q);g.quad(q,B,C,r);g.quad(r,C,D,v);g.quad(v,D,A,p);
 }
 function beam(g,a,b,r,vertical=[0,1,0]){
  const axis=M.norm(M.sub(b,a)),u=M.mul(M.norm(M.cross(axis,vertical)),r),v=M.mul(M.norm(M.cross(axis,u)),r);
  const cross=p=>[M.add(M.add(p,u),v),M.add(M.sub(p,u),v),M.sub(M.sub(p,u),v),M.add(M.sub(p,v),u)];
  const f=cross(a),t=cross(b);for(let i=0;i<4;i++){const j=(i+1)%4;g.quad(f[i],f[j],t[j],t[i]);}g.quad(...f.slice().reverse());g.quad(...t);
 }
 function handrail(a,b,spacing=1.3){
  const length=Math.hypot(b[0]-a[0],b[2]-a[2]),count=Math.ceil(length/spacing);
  for(const h of [.50,.97])beam(rail,[a[0],a[1]+h,a[2]],[b[0],b[1]+h,b[2]],.027);
  for(let i=0;i<=count;i++){const t=i/count,p=a.map((x,j)=>x+(b[j]-x)*t);
   box(rail,p[0]-.025,p[1],p[2]-.025,p[0]+.025,p[1]+.97,p[2]+.025);}
 }
 // West-facing portal on the south wing. Three broad starter steps lead to
 // a narrower straight flight. The left-hand landing overlooks the planted bed.
 const apron=mesh('court-paving','#aca99f',24);
 // The yard grade falls to the west. Meet the existing terrain at three open
 // edges instead of leaving the raised interior and counter landings as cliffs.
 paveWestCourt(apron,engine.terrain||Y.CampusTerrain,bottom);
 const z=35.58;
 box(stone,-15.8,.025,z-2.6,-10.79,bottom,z+2.60);
 // The three lower stone noses wrap round both front corners of one landing.
 // Build only their exposed annuli so the walk picker also sees a single top.
 function outline(x,half,r){
  const p=[[-10.79,z-half],[x+r,z-half]];
  for(const sign of [-1,1])for(let i=0;i<=8;i++){
   const angle=Math.PI/2*i/8,u=sign<0?angle:Math.PI/2-angle;
   const q=[x+r-r*Math.sin(u),z+sign*(half-r+r*Math.cos(u))];
   if(i||sign===1)p.push(q);
  }
  p.push([-10.79,z+half]);return p;
 }
 const stepEdges=Array.from({length:3},(_,i)=>outline(-12.72+i*.33,2.28-i*.18,.74-i*.17));
 for(let i=0;i<3;i++){
  const edge=stepEdges[i],next=stepEdges[i+1],lo=bottom+i*.15,hi=lo+.15;
  const point=([x,zz],y)=>[x,y,zz];
  for(let j=0;j<edge.length-1;j++){
   const a=edge[j],b=edge[j+1];
   stone.quad(point(a,hi),point(a,lo),point(b,lo),point(b,hi));
   if(next)stone.quad(point(a,hi),point(b,hi),point(next[j+1],hi),point(next[j],hi));
   else stone.tri([-11.2,hi,z],point(a,hi),point(b,hi));
  }
  if(!next)stone.tri([-11.2,hi,z],point(edge.at(-1),hi),point(edge[0],hi));
 }
 for(let i=0;i<9;i++){
  const x=-10.79+i*.30;box(stone,x,.035,z-1.42,x+.30,.63+(i+1)*.15,z+1.42);
 }
 box(stone,-8.09,.035,30.08,-3.77,counterTop,37.10);
 for(const side of [-1,1]){
  const zz=z+side*1.50;
  // The steel rails stand on continuous stone cheeks with level returns
  // at either end of the sloping flight, as seen from the southwest road.
  const profile=[[-11.63,.63],[-10.79,.63],[-8.09,counterTop],[-7.87,counterTop]];
  for(let i=1;i<profile.length;i++){
   const [xa,ya]=profile[i-1],[xb,yb]=profile[i],half=.085;
   const A=[xa,ya+.41,zz-half],B=[xb,yb+.41,zz-half],C=[xb,yb+.41,zz+half],D=[xa,ya+.41,zz+half];
   const foot=p=>[p[0],.06,p[2]];
   brick.quad(D,C,B,A);brick.quad(A,B,foot(B),foot(A));brick.quad(D,foot(D),foot(C),C);
   if(i===1)brick.quad(D,A,foot(A),foot(D));
   if(i===profile.length-1)brick.quad(B,C,foot(C),foot(B));
   handrail([xa,ya,zz],[xb,yb,zz]);
  }
  handrail([-7.87,counterTop,zz],[-6.94,counterTop,zz]);
 }
 handrail([-8.09,counterTop,30.10],[-8.09,counterTop,z-1.51]);
 // Sheet-metal visor and a single concrete round column through its middle.
 box(frames,-7.56,7.88,29.30,-3.77,8.07,39.32);
 box(frames,-8.12,8.12,34.08,-3.77,8.30,39.32);
 const cylinder=G.cylinder(18);
 engine.add('nongyuan133-south-column',cylinder,matrix(-6.98,counterTop,34.12,.36,6.12,.36),'#bebcb0',[24,133,0,0]);
 function glazing(g,axis,face,lo,hi,y,h,bays){
  const rect=(mesh,deep,a,b,bottom,top,thick)=>axis==='x'?box(mesh,face+deep,bottom,a,face+deep+thick,top,b):box(mesh,a,bottom,face+deep,b,top,face+deep+thick);
  const step=(hi-lo)/bays;
  for(let i=0;i<bays;i++){
   const a=lo+i*step+.035,b=lo+(i+1)*step-.035;
   if(axis==='z'&&face>19)g.quad([a,y+.06,face+.02],[b,y+.06,face+.02],[b,h-.07,face+.02],[a,h-.07,face+.02]);
   else rect(g,.02,a,b,y+.06,h-.07,.025);
  }
  for(let i=0;i<=bays;i++)rect(frames,0,lo+i*step-.028,lo+i*step+.028,y,h,.08);
  for(const level of [y+.035,h-.56,h-.035])rect(frames,0,lo,hi,level-.03,level+.03,.08);
 }
 glazing(glass,'x',-3.98,30.05,37.65,counterTop,4.92,6);
 // Inside the L, the shallow glass-roofed gallery returns round the corner.
 // The open portal is on the south face of the main hall, towards the counter.
 box(stone,-22.12,.025,13.48,-7.12,bottom,28.60);
 const stairWest=-9.67,stairEast=-7.20,topZ=19.70,footZ=29.16;
 // Give the stair its own opening in the gallery floor. The narrow side
 // passage connects the gallery's two arms beside the flight.
 box(stone,-21.94,high-.20,13.48,-7.16,high,topZ);
 box(stone,-21.94,high-.20,topZ,stairWest,high,22.35);
 box(stone,-11.18,high-.20,22.35,stairWest,high,28.55);
 handrail([-21.83,high,22.30],[-11.18,high,22.30]);
 handrail([-11.14,high,22.32],[-11.14,high,28.51]);
 handrail([-11.14,high,28.51],[stairWest-.04,high,28.51]);
 handrail([stairWest-.04,high,28.51],[stairWest-.04,high,topZ+.05]);
 box(white,-22.08,8.70,13.44,-7.15,8.9,19.65);
 // The southwest street view and the pre-renovation winter photograph show
 // silver cladding below the two court-facing edges. Its top follows the
 // standing person's feet and leaves the rails visible. The depth is fitted
 // to the photographed 53:70 ratio between the fascia and the guard height.
 const fascia=mesh('gallery-fascia','#adb1b1',29);
 const skirtBottom=high-.73,front=.034,rear=.002;
 const northEnd=[-21.94,22.35],bend=[-11.18,22.35],southEnd=[-11.18,28.55];
 // Offset the common corner along both normals for a closed mitred fold.
 // Shallow recessed seams approximate the visible joints in the metal sheets.
 function clad(a,b,normalA,normalB,panels,first,last){
  const len=Math.hypot(b[0]-a[0],b[1]-a[1]),halfJoint=.009/len;
  const point=(t,offset,y)=>[
   a[0]+(b[0]-a[0])*t+offset*(normalA[0]+(normalB[0]-normalA[0])*t),
   y,
   a[1]+(b[1]-a[1])*t+offset*(normalA[1]+(normalB[1]-normalA[1])*t)
  ];
  const profile=[[0,front]];
  for(let i=1;i<panels;i++){
   const t=i/panels;
   profile.push([t-halfJoint,front],[t,front-.010],[t+halfJoint,front]);
  }
  profile.push([1,front]);
  for(let i=1;i<profile.length;i++){
   const [lo,d0]=profile[i-1],[hi,d1]=profile[i];
   const A=point(lo,d0,skirtBottom),B=point(hi,d1,skirtBottom);
   const C=point(hi,d1,high),D=point(lo,d0,high);
   fascia.quad(A,B,C,D);
   fascia.quad(D,C,point(hi,rear,high),point(lo,rear,high));
   fascia.quad(B,A,point(lo,rear,skirtBottom),point(hi,rear,skirtBottom));
  }
  fascia.quad(point(1,rear,skirtBottom),point(0,rear,skirtBottom),point(0,rear,high),point(1,rear,high));
  if(first)fascia.quad(point(0,rear,skirtBottom),point(0,front,skirtBottom),point(0,front,high),point(0,rear,high));
  if(last)fascia.quad(point(1,front,skirtBottom),point(1,rear,skirtBottom),point(1,rear,high),point(1,front,high));
 }
 clad(northEnd,bend,[0,1],[-1,1],8,true,false);
 clad(bend,southEnd,[-1,1],[-1,0],5,false,true);
 // Metal roof runners and narrow translucent roof lights stay beside the old brick.
 const canopy=mesh('gallery-glass','#a1b6b5',44);
 box(canopy,-21.93,8.35,19.65,-7.16,8.40,22.42);
 box(canopy,-11.18,8.35,22.42,-7.16,8.40,28.55);
 for(let x=-21.9;x<-7.19;x+=2.05)box(frames,x,8.28,19.54,x+.07,8.35,22.44);
 for(let zz=22.45;zz<28.55;zz+=1.86)box(frames,-11.18,8.28,zz,-7.16,8.35,zz+.07);
 // Southwest road views show the glazed ground entrance beneath the
 // cross-gallery. Keep the middle bay open from the yard to the threshold.
 const face=19.54,doorLeft=-16.18,doorRight=-13.18,head=2.85;
 const lintel=bottom+head;
 for(const [lo,hi] of [[-21.96,-21.39],[-7.87,-7.22]]){
  box(brick,lo,bottom,face-.30,hi,high-.20,face+.08);
 }
 glazing(glass,'z',face,-21.39,doorLeft,bottom,lintel,3);
 glazing(glass,'z',face,doorRight,-7.87,bottom,lintel,3);
 glazing(glass,'z',face,-21.39,-7.87,lintel,high-.20,8);
 // The open leaves sit behind the sidelights. A projecting head and the
 // two metal pulls mark the unobstructed doorway beneath the transom.
 for(const [a,b] of [[doorLeft-1.45,doorLeft],[doorRight,doorRight+1.45]]){
  glazing(glass,'z',face-.14,a,b,bottom,lintel,1);
  const x=b===doorLeft?b-.12:a+.12;
  box(frames,x-.023,bottom+.76,face+.015,x+.023,bottom+1.27,face+.13);
 }
 box(frames,doorLeft-.07,lintel-.10,face-.03,doorRight+.07,lintel+.02,face+.15);
 glazing(glass,'z',13.58,-20.9,-8.25,high+.09,8.50,7);
 // Stop at the surveyed shell behind the short threshold at both levels.
 box(brick,-22.10,bottom,13.46,-7.14,8.72,13.55);
 box(brick,-22.10,bottom,13.48,-21.98,8.72,19.58);
 box(brick,-7.24,bottom,13.48,-7.13,8.72,19.58);
 // A single exterior flight follows the projecting wing. Build its actual
 // horizontal treads, upright risers and the underside of the concrete waist.
 const count=30,depth=(footZ-topZ)/count,rise=(high-bottom)/count;
 box(stone,stairWest,.025,footZ,stairEast,bottom,footZ+.83);
 const waist=.22;
 for(let i=0;i<count;i++){
  const front=footZ-i*depth,back=footZ-(i+1)*depth,low=bottom+i*rise,top=low+rise;
  const a=[stairWest,top,front],b=[stairEast,top,front],d=[stairWest,top,back],e=[stairEast,top,back];
  stone.quad(a,b,e,d);
  stone.quad([stairWest,low,front],[stairEast,low,front],b,a);
  // Both flanks meet the inclined soffit with no visible gaps at nosings.
  for(const x of [stairWest,stairEast]){
   const side=[[x,low-waist,front],[x,top-waist,back],[x,top,back],[x,top,front]];
   if(x===stairWest)side.reverse();
   white.quad(...side);
  }
 }
 const a=[stairWest,bottom-waist,footZ],b=[stairEast,bottom-waist,footZ];
 const d=[stairWest,high-waist,topZ],e=[stairEast,high-waist,topZ];
 white.quad(a,d,e,b);
 for(const x of [stairWest+.075,stairEast-.075]){
  handrail([x,bottom,footZ],[x,high,topZ]);
 }
 // Deep recess of the east entrance, where the relocated glazed screen sits.
 box(stone,20.76,.04,-37.62,23.58,.60,-25.18);

 for(const [key,{g,color,material}] of Object.entries(parts)){
  engine.add('nongyuan133-south-'+key,g,frame,color,[material,133,0,0]);
 }
}
function ring(rect){const [a,n,b,t]=rect;return [[a,n],[a,t],[b,t],[b,n],[a,n]].map(([x,z])=>{const p=world(x,0,z);return [p[0],p[2]];});}
const site={fit,handles,emit,subtractBox:subtract};
Object.defineProperty(site,'walkArea',{get:()=>({pickId:133,ring:ring([-22.05,13.49,-7.13,31.83])})});
Object.defineProperty(site,'counterArea',{get:()=>({pickId:133,ring:ring([-18,32.99,-3.76,38.17])})});
Y.NongyuanSouthPorch=site;
})(YY);
