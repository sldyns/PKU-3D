'use strict';
// Fit only the public plaza, flights and exterior stop. The full mapped
// continuation through the glass retains its original closed access.
const source='way/1157605799',plaza=[426.601,436.388],lastPublic=[427.754,455.674];
const halfWidth=.9,clearance=.20;
function clip(poly,side){
 const out=[];
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],sa=side(a),sb=side(b);
  if(sa>=0)out.push(a);
  if(sa*sb<0){const t=sa/(sa-sb);out.push(a.map((n,j)=>n+t*(b[j]-n)));}
 }
 return out;
}
function fan(out,poly,h){
 for(let i=2;i<poly.length;i++){
  const a=poly[0],b=poly[i-1],c=poly[i];
  if((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])<=1e-10)continue;
  for(const p of [a,b,c])out.push(p[0],h??p[1],p[2]);
 }
}
function compile(graph,treads,gradedGuide,point){
 const origin=point(0,0),forward=point(0,1).map((n,i)=>n-origin[i]);
 const station=(x,z)=>(x-origin[0])*forward[0]+(z-origin[1])*forward[1];
 const across=(x,z)=>(x-origin[0])*forward[1]-(z-origin[1])*forward[0];
 const first=station(...plaza),last=station(...lastPublic);
 const edges=graph.edges.filter(e=>e.source===source&&e.points.length===2&&(e.qiuLanding||e.points.every(p=>{
  const s=station(...p);return s>=first-.005&&s<=last+.005;
 }))).map(e=>{
  const [a,b]=e.points.slice().sort((a,b)=>station(...a)-station(...b)),dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
  return {id:e.id,landing:!!e.qiuLanding,a,b,n:[-dz/len,dx/len]};
 }).sort((u,v)=>station(...u.a)-station(...v.a));
 if(!edges.length)return {};
 if(!treads?.length)throw Error('Missing north stair support for Qiu Gymnasium');
 // The north stair beds are full-width rectangles with level tops. Both top
 // triangles span the whole public strip. Preserve the actual transformed
 // nosings and take the upper tread in their narrow overlaps.
 const results={};
 for(const [i,e] of edges.entries()){
  function end(p,other){
   let [nx,nz]=e.n;
   if(other){nx+=other.n[0];nz+=other.n[1];}
   const factor=halfWidth/(nx*e.n[0]+nz*e.n[1]);
   return [[p[0]+nx*factor,0,p[1]+nz*factor],[p[0]-nx*factor,0,p[1]-nz*factor]];
  }
  // Preserve the existing strip and its original end cap at the old last
  // public junction. Begin the extension at that exact same pair of vertices.
  const prev=i&&edges[i-1],next=edges[i+1];
  const near=e.landing&&prev?[[e.a[0]+prev.n[0]*halfWidth,0,e.a[1]+prev.n[1]*halfWidth],
   [e.a[0]-prev.n[0]*halfWidth,0,e.a[1]-prev.n[1]*halfWidth]]:end(e.a,prev);
  const far=end(e.b,next?.landing?null:next);
  const strip=[near[0],far[0],far[1],near[1]],cross=strip.map(p=>across(p[0],p[2]));
  const minX=Math.min(...cross),maxX=Math.max(...cross);
  const along=p=>station(p[0],p[2]),starts=strip.map(along),low=Math.min(...starts),high=Math.max(...starts);
  const spans=[];
  for(const tri of treads){
   if(Math.max(...tri.map(p=>p[1]))-Math.min(...tri.map(p=>p[1]))>1e-4)continue;
   const us=tri.map(p=>across(p[0],p[2])),ss=tri.map(along),lo=Math.min(...ss),hi=Math.max(...ss);
   if(Math.min(...us)>minX||Math.max(...us)<maxX||lo>=high||hi<=low)continue;
   spans.push({lo,hi,y:tri[0][1]});
  }
  if(!spans.length)throw Error('North stair route does not meet its registered treads');
  const cuts=[low,high,...spans.flatMap(s=>[Math.max(low,s.lo),Math.min(high,s.hi)])].sort((a,b)=>a-b);
  const bands=[];
  for(let j=1;j<cuts.length;j++){
   const lo=cuts[j-1],hi=cuts[j];if(hi-lo<1e-9)continue;
   const mid=(lo+hi)/2,y=Math.max(...spans.filter(s=>s.lo<=mid&&mid<s.hi).map(s=>s.y));
   const prev=bands.at(-1);
   if(prev&&prev.y===y)prev.hi=hi;else bands.push({lo,hi,y});
  }
  const raw=gradedGuide(e.id),out=[];
  for(const band of bands){
   const crop=poly=>clip(clip(poly,p=>along(p)-band.lo),p=>band.hi-along(p));
   if(Number.isFinite(band.y))fan(out,crop(strip),band.y);
   else for(let j=0;j<raw.length;j+=24){
    const tri=[j,j+8,j+16].map(k=>[raw[k],raw[k+1]-clearance,raw[k+2]]);
    fan(out,crop(tri));
   }
  }
  results[e.id]=out;
 }
 return results;
}
module.exports=compile;
