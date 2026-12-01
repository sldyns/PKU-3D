/* The registered September 2013 views from the west, north and south show
 * grey facing below the Second Gym tennis fence and a narrow projecting cap.
 * Dimensions are visual fits. The playing surface keeps its laser datum. */
(function(Y){
'use strict';
const owner=50,source='way/226702940';
function emit(engine,fences,terrain=Y.CampusTerrain){
 if(!terrain?.ready)return;
 const feature=Y.CAMPUS.features.find(f=>f.properties.id===source&&f.properties.pickId===owner);
 if(!feature)return;
 const ring=feature.geometry.coordinates[0],datum=terrain.objectHeight(owner,...feature.properties.centre);
 const faces=new Y.Geo.Geometry(),caps=new Y.Geo.Geometry();
 const edges=ring.slice(1).map((b,index)=>{
  const a=ring[index],length=Math.hypot(b[0]-a[0],b[1]-a[1]);
  return {a,b,length,n:[(b[1]-a[1])/length,(a[0]-b[0])/length]};
 });
 const runs=fences.filter(r=>r.pickId===owner&&r.source===source).map(r=>{
  const mid=r.a.map((x,i)=>(x+r.c[i])/2);
  return {...r,edge:edges.findIndex(e=>Y.Footprints.distSegment(mid,e.a,e.b)<.001)};
 }).filter(r=>r.edge===0||r.edge===2||r.edge===3);
 const tag=p=>p.join(','),starts=new Map(runs.map(r=>[tag(r.a),r])),ends=new Map(runs.map(r=>[tag(r.c),r]));
 // A miter gives the two adjoining runs identical vertices at the SW corner.
 function offset(p,edge,neighbor){
  const n=edges[edge].n,m=neighbor?edges[neighbor.edge].n:n,scale=1/(1+n[0]*m[0]+n[1]*m[1]);
  return [(n[0]+m[0])*scale,(n[1]+m[1])*scale];
 }
 for(const run of runs){
  const prev=ends.get(tag(run.a)),next=starts.get(tag(run.c));
  const na=offset(run.a,run.edge,prev),nb=offset(run.c,run.edge,next);
  const sections=Math.ceil(Math.hypot(run.c[0]-run.a[0],run.c[1]-run.a[1])/.50);
  function section(t){
   const x=run.a[0]+(run.c[0]-run.a[0])*t,z=run.a[1]+(run.c[1]-run.a[1])*t;
   const nx=na[0]+(nb[0]-na[0])*t,nz=na[1]+(nb[1]-na[1])*t;
   const at=(width,y)=>[x+nx*width,y,z+nz*width];
   // campus-land is 20 mm above this TIN along the observed edges. Embed
   // the face below it to cover the small bends between sampled stations.
   const outer=at(.105,0),foot=terrain.height(outer[0],outer[2])-datum-.01;
   return [at(0,.20),at(.125,.20),at(.125,.155),at(.105,.155),at(.105,foot),at(0,foot)];
  }
  // Material 31 filters its joint profile in authored UVs. Restarting the
  // U phase on alternate courses gives the photographed aligned square tiles.
  const tile=.14,edge=edges[run.edge];
  function wallFace(a,b){
   const depth=Math.max(.155-a[4][1],.155-b[4][1]);
   const distance=p=>(p[0]-edge.a[0])*(-edge.n[1])+(p[2]-edge.a[1])*edge.n[0];
   for(let row=0;row*tile<depth;row++){
    const at=(s,y)=>[s[3][0],Math.max(s[4][1],y),s[3][2]];
    const hi=.155-row*tile,lo=hi-tile;
    const p=[at(a,hi),at(b,hi),at(b,lo),at(a,lo)];
    const uv=p.map(v=>[.24*(distance(v)/tile-(row%2)/2),.060*(.155-v[1])/tile]);
    if(p[1][1]>p[2][1])faces.tri(p[0],p[1],p[2],[uv[0],uv[1],uv[2]]);
    if(p[0][1]>p[3][1])faces.tri(p[0],p[2],p[3],[uv[0],uv[2],uv[3]]);
   }
  }
  function end(s,reverse){
   const quad=(g,a,b,c,d)=>reverse?g.quad(d,c,b,a):g.quad(a,b,c,d);
   const back=[s[0][0],s[2][1],s[0][2]];
   quad(caps,s[0],back,s[2],s[1]);quad(faces,back,s[5],s[4],s[3]);
  }
  let a=section(0);if(!prev)end(a,true);
  for(let k=1;k<=sections;k++){
   const b=section(k/sections);
   for(let i=0;i<3;i++)caps.quad(a[i],b[i],b[i+1],a[i+1]);
   wallFace(a,b);
   a=b;
  }
  if(!next)end(a,false);
 }
 // The fence and sport-50 are placed against this same rigid owner datum.
 for(const [suffix,mesh,color] of [['face',faces,'#92948a'],['cap',caps,'#aba99e']]){
  if(mesh.v.length)engine.add('second-tennis-boundary-'+suffix,mesh,Y.M.identity(),color,[suffix==='face'?31:24,owner,0,0]);
 }
}
Y.SecondTennisBoundary={emit};
})(YY);
