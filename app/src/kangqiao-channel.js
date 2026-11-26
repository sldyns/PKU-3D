/* Short fitted swale between the two mapped West Gate pools. The 2017 side
   photograph establishes an opening under the stone lintel. Mouths and deck
   follow their mapped geometry; internal widths, bed levels and wetted reach
   are illustrative. The two existing pool levels are retained. */
(function(Y){'use strict';
const bankKey='site-walk-kang741-bank',northKey='kang741-channel-north-water',southKey='kang741-channel-south-water';
const deckKey='site-walk-kang741-deck';
const by=id=>Y.CAMPUS.features.find(f=>f.properties.pickId===id);
const [a,b]=by(741).geometry.coordinates,length=Math.hypot(b[0]-a[0],b[1]-a[1]),ux=(b[0]-a[0])/length,uz=(b[1]-a[1])/length;
const ring=id=>by(id).geometry.coordinates[0];
function portal(id,start,end){
 const r=ring(id),k=r.findIndex(p=>p[0]===start&&p[1]===end),p=r[k],q=r[k+1],d=Math.hypot(q[0]-p[0],q[1]-p[1]);
 return [(p[0]+q[0])/2,(p[1]+q[1])/2,(q[0]-p[0])/d,(q[1]-p[1])/d];
}
const n=portal(280,-441.76,-66.276),s=portal(278,-434.637,-29.802);
const mid=[(a[0]+b[0])/2,(a[1]+b[1])/2];
// x,z, rim half-width, wetted half-width, protected bed half-width, bed,
// shore level, pool, rim base height, rim's terrain weight, cross direction.
const rows=[
 [n[0],n[1],1.09,.82,.82,-1.05,-.55,280,.02,1,n[2],n[3]],
 [-441.15,-64.6,1.48,.93,.93,-.87,-.55,280],
 [-442.55,-61.1,1.85,1.02,1.02,-.79,-.55,280],
 [mid[0]+1.5*uz,mid[1]-1.5*ux,2.07,1.05,1.05,-.79,-.55,280,.02,1,ux,uz],
 [mid[0]-1.5*uz,mid[1]+1.5*ux,2.07,1.05,1.05,-.79,-.55,280,.02,1,ux,uz],
 [-443.35,-51.1,1.9,.95,.95,-.76,-.55,280],
 [-442.55,-47.4,1.85,.79,.86,-.70,-.55,280],
 [-441.32,-44.2,1.78,.52,.78,-.62,-.55,280],
 [-440.55,-42.1,1.74,0,.69,-.55,-.55,280],
 [-439.92,-40.4,1.68,0,.67,-.42,-.42,0],
 [-439.43,-39.15,1.67,0,.67,-.45,-.45,278],
 [-438.52,-36.3,1.65,.58,.72,-.59,-.45,278],
 [-437.47,-33.2,1.60,.83,.83,-.67,-.45,278],
 [s[0],-30.702,1.32,.82,.82,-.77,-.45,278],
 [s[0],s[1],1.29,1.03,1.03,-.95,-.45,278,-.45,1]
].map(([x,z,r,w,core,bed,level,pool,top=.02,weight=1,dx=1,dz=0])=>({x,z,r,w,core,bed,level,pool,top,weight,dx,dz}));
const offset=(q,w)=>[q.x+q.dx*w,q.z+q.dz*w];
const shape=field=>[...rows.map(q=>offset(q,-q[field])),...rows.slice().reverse().map(q=>offset(q,q[field]))];
const polygon=points=>({type:'Polygon',coordinates:[[...points,points[0]]]});
const corridor=polygon(shape('r')),bedArea=polygon(shape('core'));
const bounds=[-447,-68,-433,-29],inside=(x,z)=>x>bounds[0]&&x<bounds[2]&&z>bounds[1]&&z<bounds[3];
const contains=(x,z)=>inside(x,z)&&Y.Footprints.inside([x,z],corridor);
const rimCuts=rows.slice(1).map((q,i)=>[offset(rows[i],-rows[i].r),offset(rows[i],rows[i].r),offset(q,q.r),offset(q,-q.r)]);
// Sub-millimetre closure crosses the original Float32 bank wall at each mouth.
const northCollar=rimCuts[0].map(p=>p.slice()),southCollar=rimCuts.at(-1).map(p=>p.slice());
northCollar[0][1]-=.001;northCollar[1][1]-=.001;southCollar[2][1]+=.001;southCollar[3][1]+=.001;
const cuts={bounds,cutPolygons:rimCuts};
const oldShore=key=>key==='water280-ground-section-280'||key==='water278-natural-bank'||key==='water278-submerged-side';
function trimShore(key,vertices){
 // These walls can project to a line. Clip in 3D so the portions next to the
 // opening retain their original normals and UVs, including submerged faces.
 const q=key==='water280-ground-section-280'?northCollar:southCollar;
 const clip=Y.Water244.createClip([...q,q[0]]);
 return new Float32Array(clip({v:vertices}).v);
}
function deckLocal(x,z){return [(x-a[0])*ux+(z-a[1])*uz,-(x-a[0])*uz+(z-a[1])*ux];}
function onDeck(x,z){if(!inside(x,z))return false;const [s,t]=deckLocal(x,z);return s>=0&&s<=length&&Math.abs(t)<=1;}
function deckOffset(x,z){const s=deckLocal(x,z)[0];return .12+.07*Math.max(0,Math.min(1,s/.72,(length-s)/.72));}
const vertex=(q,t,h,w=0)=>[q.x+t*q.dx,h,q.z+t*q.dz,w];
const mix=(a,b,t)=>a+(b-a)*t;
function sourceSection(q){
 const toe=q.pool?q.w:q.core*.70;
 return [vertex(q,-q.r,q.top,q.weight),vertex(q,-toe,q.level),vertex(q,0,q.bed),vertex(q,toe,q.level),vertex(q,q.r,q.top,q.weight)];
}
function section(p,q,u){
 // Always interpolate the two surveyed portal directions and the cut and wet
 // boundaries as segments. Shape and sod vary only between those boundaries.
 const [left,lowL,bed,lowR,right]=p.map((v,j)=>v.map((x,k)=>mix(x,q[j][k],u)));
 function side(toe,rim,sign){
  const phase=bed[2]*.81+sign*1.45,splay=Math.sin(phase)*.055;
  const bearing=Math.max(0,1-Math.abs(deckLocal(bed[0],bed[2])[1])/2.8);
  return [0,.23+splay,.63+.7*splay,.85-.45*splay,1].map(t=>{
   const envelope=4*t*(1-t),f=t*t*(3-2*t);
   // A fuller earth shoulder at the beam seats. The centimetre-scale
   // irregularity and shoulder widths describe soil, not surveyed contours.
   const relief=envelope*(.024*Math.sin(phase+3*t)+.012*Math.sin(1.7*phase-t)+.045*bearing);
   const cover=Math.max(0,Math.min(1,1-t+.19*envelope*Math.sin(.57*phase+sign)));
   return [mix(toe[0],rim[0],t),mix(toe[1],rim[1],f)+relief,mix(toe[2],rim[2],t),rim[3]*f,cover];
  });
 }
 return [...side(lowL,left,-1).reverse(),[...bed,1],...side(lowR,right,1)];
}
const faces=[],waters=new Map([[280,[]],[278,[]]]);
function tri(out,a,b,c){
 if(Math.abs((b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]))>1e-8)out.push([a,b,c]);
}
for(let i=1;i<rows.length;i++){
 const a=rows[i-1],b=rows[i],pa=sourceSection(a),pb=sourceSection(b);
 const steps=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/1.4);
 let p=section(pa,pb,0);
 for(let k=1;k<=steps;k++){
  const q=section(pa,pb,k/steps);
  for(let j=1;j<p.length;j++){tri(faces,p[j-1],q[j-1],q[j]);tri(faces,p[j-1],q[j],p[j]);}
  p=q;
 }
 if(a.pool&&a.pool===b.pool){
  const wet=waters.get(a.pool),v=(r,side)=>vertex(r,side*r.w,r.level);
  tri(wet,v(a,-1),v(b,-1),v(b,1));tri(wet,v(a,-1),v(b,1),v(a,1));
 }
}
// Join the cut faces of the old pools at their actual bed elevations. The
// central point meets each original bed, leaving the submerged channel open.
for(const [q,north] of [[rows[0],true],[rows.at(-1),false]]){
 const source=sourceSection(q),profile=section(source,source,0),ordered=north?profile.reverse():profile;
 for(let i=1;i<ordered.length;i++){
  const a=ordered[i-1],b=ordered[i],loA=[a[0],q.bed,a[2],0],loB=[b[0],q.bed,b[2],0];
  if(a[1]>q.bed)faces.push([a,loA,b]);
  if(b[1]>q.bed)faces.push([loA,loB,b]);
 }
}
function geometry(faces,water=false){
 const mesh=new Y.Geo.Geometry();
 for(const f of faces)mesh.tri(...f.map(p=>p.slice(0,3)),water?[[0,0],[1,0],[1,1]]:f.map(p=>[p[4]??1,p[3]]));
 return mesh;
}
function finishBank(v,height){
 // Weld normals at the graded triangle corners. Keep vertical portal caps
 // separate. At the outer lip use the adjoining TIN's own surface normal.
 const normals=new Map(),ids=[];
 for(let i=0;i<v.length;i+=24){
  if(v[i+4]<=.02)continue;
  for(let k=0;k<3;k++){
   const j=i+k*8,other=i+(k+1)%3*8,last=i+(k+2)%3*8;
   const id=[v[j],v[j+1],v[j+2]].map(x=>Math.round(x*10000)).join(',');
   const a=Y.M.sub(v.subarray(other,other+3),v.subarray(j,j+3)),b=Y.M.sub(v.subarray(last,last+3),v.subarray(j,j+3));
   const angle=Math.atan2(Math.hypot(...Y.M.cross(a,b)),Y.M.dot(a,b));
   const sum=normals.get(id)||[0,0,0];
   for(let n=0;n<3;n++)sum[n]+=v[i+3+n]*angle;
   normals.set(id,sum);ids.push([j,id]);
  }
 }
 for(const [i,id] of ids){
  let normal=Y.M.norm(normals.get(id));
  const blend=Math.max(0,(v[i+7]-.84)/.16);
  if(blend>0&&v[i+2]<-30.75){
   const x=v[i],z=v[i+2],r=.04;
   const adjoining=Y.M.norm([height(x-r,z)-height(x+r,z),2*r,height(x,z-r)-height(x,z+r)]);
   normal=Y.M.norm(normal.map((y,k)=>mix(y,adjoining[k],Math.min(1,blend))));
  }
  v.set(normal,i+3);
 }
 // Material 0 already carries a branched soil/grass cover mask. The reserved
 // UV tag keeps this unpickable ground on the same seasonal shader and draw.
 for(let i=7;i<v.length;i+=8)v[i]=-16384;
}
function emit(engine){
 const add=(key,mesh,colour,mat,id)=>engine.add(key,mesh,Y.M.identity(),colour,[mat,id,0,0]);
 add(bankKey,geometry(faces),'#c6d3b4',0,0);
 for(const [id,wet] of waters)add(id===280?northKey:southKey,geometry(wet,true),'#689a91',4,id);
}
let cachedSoil=null;
function reset(){cachedSoil=null;}
function sectionAt(x,z){
 if(!contains(x,z))return null;
 if(!cachedSoil){
  const mesh=geometry(faces),terrain=Y.CampusTerrain;
  cachedSoil=terrain?.ready?terrain.warp(bankKey,mesh).v:mesh.v;
 }
 let top=null;
 for(let i=0;i<cachedSoil.length;i+=24){
  const p=cachedSoil,dx=x-p[i],dz=z-p[i+2],ux=p[i+8]-p[i],uz=p[i+10]-p[i+2],vx=p[i+16]-p[i],vz=p[i+18]-p[i+2],det=ux*vz-uz*vx;
  if(Math.abs(det)<1e-9)continue;
  const u=(dx*vz-dz*vx)/det,v=(ux*dz-uz*dx)/det;
  if(u>=-1e-7&&v>=-1e-7&&u+v<=1.0000001){
   const y=p[i+1]+u*(p[i+9]-p[i+1])+v*(p[i+17]-p[i+1]);top=Math.max(top??-Infinity,y);
  }
 }
 return top;
}
Y.KangqiaoChannel={reset,finishBank,bankKey,deckKey,northKey,southKey,cuts,bedArea,contains,sectionAt,onDeck,deckOffset,oldShore,trimShore,emit};
})(YY);
