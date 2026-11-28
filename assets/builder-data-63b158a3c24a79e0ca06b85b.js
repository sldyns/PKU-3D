/* The square roof light on Centennial Hall's southwest wing, registered to
 * the January 2026 image. The university's interior photographs show a deep
 * square lattice surrounding a raised, eight-sided glazed opening. */
(function(Y){
'use strict';
const M=Y.M,G=Y.Geo;
const roofKey='v30-flat-roof-45-hall-wings';
const wingSkins=new Set(['v30-clipped-45-hall-#636968|2|0','v30-clipped-45-hall-#bebcaf|10|0','v30-clipped-45-hall-#d3cfc0|14|0']);
const shared=new Set(['v30-box','v30-recessFrametrue']);
const radius=6.32,clear=5.86,deck=10.50,glassY=11.04,pitch=clear/4;
let frame;
function survey(){
 if(frame)return frame;
 const world=Y.AlumniSpring.world,o=world(0,0),a=world(1,0),b=world(0,1);
 const ax=a[0]-o[0],az=a[1]-o[1],bx=b[0]-o[0],bz=b[1]-o[1],det=ax*bz-az*bx;
 const centre=world(-39.25,5.75),yaw=Math.atan2(-az-bz,ax+bx);
 const matrix=M.transform([centre[0],0,centre[1]],[1,1,1],yaw);
 const local=(x,z)=>[((x-o[0])*bz-(z-o[1])*bx)/det,(ax*(z-o[1])-az*(x-o[0]))/det];
 frame={local,ax,az,matrix,rimRadius:radius,ring:[[-clear,-clear],[clear,-clear],[clear,clear],[-clear,clear]].map(([x,z])=>{
  const p=M.apply(matrix,[x,0,z,1]);return [p[0],p[2]];
 })};return frame;
}
// The former continuous pitched side wing ran across the photographed light.
// Keep its two ends, and set the intermediate wall and eave back together.
// Both transitions lie between windows. The returns are a fit to the open
// terrace visible around the glazing, not measured wall corners.
const hinge=-22,stations=[-15.7,-13.3,24.3,26.6];
function inset(x,z){
 const [a,b,c,d]=stations;
 if(x>=hinge||z<=a||z>=d)return 0;
 const weight=z<b?(z-a)/(b-a):z>c?(d-z)/(d-c):1;
 return (hinge-x)*.79*weight;
}
function fitRow(key,data,i){
 const {local,ax,az}=survey(),[x,z]=local(data[i+12],data[i+14]),mat=data[i+20];
 const ridge=key==='v30-box'&&mat===2&&Math.abs(x+28)<.02;
 const side=key==='v30-box'&&mat===14&&Math.abs(x+21.5)<.02&&Math.abs(z-7)<.02;
 const window=Math.abs(x+35.1)<.14&&(key==='v30-recessFrametrue'||mat===5);
 if(!ridge&&!side&&!window)return false;
 const half=side?5.5:ridge?5.78:0;
 const left=inset(x-half,z),right=inset(x+half,z);if(!left&&!right)return false;
 data[i+12]+=(left+right)*.5*ax;data[i+14]+=(left+right)*.5*az;
 if(half){
  const change=(right-left)/(2*half),length2=ax*ax+az*az;
  for(const j of [0,4,8]){
   const delta=(data[i+j]*ax+data[i+j+2]*az)*change/length2;
   data[i+j]+=ax*delta;data[i+j+2]+=az*delta;
  }
 }
 return true;
}
function partition(poly,axis,edge){
 let above=[],below=[],p=poly.at(-1),a=p[axis]-edge;
 if(!poly.some(q=>q[axis]<edge-1e-7)||!poly.some(q=>q[axis]>edge+1e-7))return [poly];
 for(const q of poly){
  const b=q[axis]-edge;
  if(a*b<0){const t=a/(a-b),cut=p.map((n,k)=>n+t*(q[k]-n));above.push(cut);below.push(cut);}
  if(b>=0)above.push(q);if(b<=0)below.push(q);p=q;a=b;
 }
 return [above,below];
}
function fitSkin(rows,geometry){
 const s=survey(),v=geometry.v,faces=new G.Geometry();
 // These are already clipped campus-space meshes with a translation-only
 // instance. Keep the original vertex words outside the fitted side wing.
 if(rows.length!==28||rows[21]!==45||rows[0]!==1||rows[5]!==1||rows[10]!==1)throw Error('Review the Hall roof mesh frame');
 for(let i=0;i<v.length;i+=24){
  const tri=[0,8,16].map(j=>{const p=Array.from(v.subarray(i+j,i+j+8));return [...p,...s.local(p[0]+rows[12],p[2]+rows[14])];});
  if(tri.every(p=>p[8]>=hinge-.0001)||tri.every(p=>p[9]<=stations[0])||tri.every(p=>p[9]>=stations[3])){
   faces.v.push(...v.subarray(i,i+24));continue;
  }
  let pieces=partition(tri,8,hinge);
  for(const z of stations)pieces=pieces.flatMap(poly=>partition(poly,9,z));
  const pos=p=>{const shift=inset(p[8],p[9]);return [p[0]+s.ax*shift,p[1],p[2]+s.az*shift];};
  for(const poly of pieces)for(let j=2;j<poly.length;j++){
   const points=[poly[0],poly[j-1],poly[j]],ps=points.map(pos);
   const n=M.cross(M.sub(ps[1],ps[0]),M.sub(ps[2],ps[0]));if(Math.hypot(...n)<1e-9)continue;
   // Some clipped legacy faces carry explicit normals opposite their winding.
   const old=M.cross(M.sub(points[1],points[0]),M.sub(points[2],points[0]));
   const normal=M.mul(M.norm(n),M.dot(old,points[0].slice(3,6))<0?-1:1);
   faces.tri(...ps,points.map(p=>p.slice(6,8)),[normal,normal,normal]);
  }
 }
 const mesh={...geometry,v:new Float32Array(faces.v)};
 return {geometry:mesh,data:rows,count:1,spatial:Y.Visibility.prepare(rows,mesh)};
}
function aperture(v,rows){
 const inv=M.inverse(rows.subarray(0,16)),ring=survey().ring.map(([x,z])=>{const p=M.apply(inv,[x,0,z,1]);return [p[0],p[2]];});
 const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
 return Y.CampusTerrain.cutFootprint(v,{bounds:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],cutPolygons:[ring]});
}
function emit(engine){
 const geometry={stone:new G.Geometry(),framing:new G.Geometry(),seals:new G.Geometry(),glazing:new G.Geometry(),lantern:new G.Geometry()};
 const {stone,framing,seals,glazing,lantern}=geometry,m=survey().matrix;
 const at=(p,y)=>[p[0],y,p[1]],square=r=>[[-r,-r],[r,-r],[r,r],[-r,r]];
 const oct=[[-1,-2],[1,-2],[2,-1],[2,1],[1,2],[-1,2],[-2,1],[-2,-1]].map(p=>p.map(n=>n*pitch));
 function band(g,outer,outerY,inner,innerY){
  for(let i=0;i<outer.length;i++){const j=(i+1)%outer.length;
   g.quad(at(outer[i],outerY),at(inner[i],innerY),at(inner[j],innerY),at(outer[j],outerY));
  }
 }
 function beam(a,b,width,depth){
  const dx=b[0]-a[0],dz=b[2]-a[2],k=width*.5/Math.hypot(dx,dz),nx=-dz*k,nz=dx*k;
  const ends=[a,b].map(p=>[[p[0]-nx,p[1],p[2]-nz],[p[0]+nx,p[1],p[2]+nz],[p[0]+nx,p[1]-depth,p[2]+nz],[p[0]-nx,p[1]-depth,p[2]-nz]]);
  for(let i=0;i<4;i++){const j=(i+1)%4;framing.quad(ends[0][i],ends[0][j],ends[1][j],ends[1][i]);}
 }
 const rim=square(radius),inner=square(clear);
 band(stone,rim,deck-.065,rim,glassY-.09);band(stone,rim,glassY-.09,square(radius-.09),glassY+.016);
 band(stone,square(radius-.09),glassY+.016,inner,glassY+.016);band(stone,inner,glassY+.016,inner,deck-.24);
 function pane(ps){
  for(let i=2;i<ps.length;i++)glazing.tri(at(ps[0],glassY),at(ps[i],glassY),at(ps[i-1],glassY));
 }
 for(let x=-4;x<4;x++)for(let z=-4;z<4;z++){
  const corners=[[x,z],[x+1,z],[x+1,z+1],[x,z+1]];
  const panel=corners.filter(([a,b])=>Math.abs(a)>=2||Math.abs(b)>=2);
  // A clipped corner cell has three points outside or on the diagonal. Only
  // its triangular half outside the central octagon receives a flat pane.
  if(Math.abs(x+.5)<2&&Math.abs(z+.5)<2){
   const corner=panel.filter(([a,b])=>Math.abs(a)+Math.abs(b)>=3);
   if(corner.length===3)pane(corner.map(p=>p.map(n=>n*pitch)));
  }else pane(corners.map(p=>p.map(n=>n*pitch)));
 }
 const inside=(a,b)=>Math.abs(a)<2&&Math.abs(b)<2&&Math.abs(a)+Math.abs(b)<3;
 for(let i=-4;i<=4;i++)for(let j=-4;j<4;j++){
  for(const turn of [false,true]){
   if(inside(i,j+.5))continue;
   const q=t=>at(turn?[t*pitch,i*pitch]:[i*pitch,t*pitch],glassY+.035);
   const a=q(j),b=q(j+1);
   // The glass meets a dark gasket on each side of the narrow pressure plate.
   // The white beam seen from the room continues below this joint.
   const dx=turn?0:.073,dz=turn?.073:0,lo=glassY+.008;
   const seal=[[a[0]-dx,lo,a[2]-dz],[a[0]+dx,lo,a[2]+dz],
    [b[0]+dx,lo,b[2]+dz],[b[0]-dx,lo,b[2]-dz]];
   if(!turn)seal.reverse();
   seals.quad(...seal,[0,1,0]);
   beam(a,b,.096,.24);
  }
 }
 const seat=glassY+.25,crest=glassY+1.68;
 band(framing,oct,glassY-.14,oct,seat);
 for(let i=0;i<8;i++){
  const a=at(oct[i],seat),b=at(oct[(i+1)%8],seat),top=[0,crest,0];
  lantern.tri(a,top,b);beam(a,b,.11,.13);beam([a[0],seat+.035,a[2]],[0,crest+.035,0],.076,.094);
  const mid=p=>[(p[0]+top[0])/2,(p[1]+crest)/2+.012,(p[2]+top[2])/2];
  beam(mid(a),mid(b),.055,.073);
 }
 const finish={stone:['#b7b3a4',24],framing:['#a9ada3',29],seals:['#606862',29],glazing:['#848a78',28],lantern:['#9a9e8b',28]};
 for(const [name,g] of Object.entries(geometry)){
  const [color,mat]=finish[name];engine.add('centennial-court-'+name,g,m,color,[mat,45,0,0]);
 }
}
Y.HallCourtRoof={roofKey,wingSkins,shared,fitRow,fitSkin,aperture,emit,survey};
})(YY);
