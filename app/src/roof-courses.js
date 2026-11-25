/* Sightlines through the two opaque hipped roof bodies at Lui Che Woo Building.
 * A course is retained unless its complete submitted extent lies behind a
 * closed roof in this pass. The cone uses the real eye, including its mirror. */
(function(Y){'use strict';
const M=Y.M,roles=new Map([['box','slab']]),wings=['north','south'],stride=204;
for(const wing of wings){
 roles.set('008-hip-'+wing,'hip');
 for(const slope of wings)roles.set('008-tiles176-'+wing+'-'+slope+'-column','tiles');
}
const ridge=Math.fround(.36),points=[[-.5,0,-.5],[.5,0,-.5],[.5,0,.5],[-.5,0,.5],[-ridge,1,0],[ridge,1,0]];
const faces=[[4,5,1,0],[5,2,1],[5,4,3,2],[4,0,3],[1,2,3,0]];
const hipTriangles=[4,5,1,4,1,0,5,2,1,5,4,3,5,3,2,4,0,3];
function tag(b,key){
 const role=roles.get(key);
 if(role){b.roofRole=role;b.resource.roofSource=true;}
}
function readMesh(resource,role){
 const v=resource.roofVertices,ix=resource.roofIndices;
 if(!v||((resource.originalIndexed208??!!resource.indexType)&&!ix))return null;
 const last=resource.roofProof;
 if(last&&last.v===v&&last.ix===ix&&last.role===role)return last.proof;
 const n=resource.vertexCount,at=j=>(ix?ix[j]:j)*8;
 let proof=null;
 if(role==='tiles'&&n===34*stride){
  proof=[];
  for(let start=0;start<n;start+=stride){
   const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
   for(let j=start;j<start+stride;j++){
    const p=at(j);
    for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],v[p+k]);hi[k]=Math.max(hi[k],v[p+k]);}
   }
   if(!lo.concat(hi).every(Number.isFinite)){proof=null;break;}
   proof.push([...lo,...hi]);
  }
 }else if(role==='hip'&&n===18){
  proof=hipTriangles.every((p,j)=>points[p].every((x,k)=>x===v[at(j)+k]));
 }else if(role==='slab'&&n===36){
  const cube=Y.Geo.box().v;
  proof=Array.from({length:n},(_,j)=>j).every(j=>[0,1,2].every(k=>v[at(j)+k]===cube[j*8+k]));
 }
 resource.roofProof={v,ix,role,proof};return proof;
}
function transforms(b){
 if(b.roofStream?.source===b.data)return b.roofStream.extent;
 const a=b.data;
 if(!a||a.length!==28*b.count||!b.count)return null;
 const first=[a[12],a[13],a[14]],end=28*(b.count-1),line=M.sub([a[end+12],a[end+13],a[end+14]],first),axis=M.norm(line);
 let lo=0,hi=0,radius=0;
 for(let i=0;i<a.length;i+=28){
  if(a[i+21]!==19||a[i+22]!==0||a[i+20]!==25)return null;
  for(let k=0;k<12;k++)if(a[i+k]!==a[k])return null;
  const delta=M.sub([a[i+12],a[i+13],a[i+14]],first),t=M.dot(delta,axis);
  lo=Math.min(lo,t);hi=Math.max(hi,t);radius=Math.max(radius,Math.hypot(...M.sub(delta,M.mul(axis,t))));
 }
 const extent={basis:[0,4,8].map(k=>[a[k],a[k+1],a[k+2]]),a:M.add(first,M.mul(axis,lo)),b:M.add(first,M.mul(axis,hi)),radius:radius+.008};
 b.roofStream={source:a,extent};return extent;
}
function roofCone(item,eye,vp,clipFloor){
 const b=item.b,m=b.data;
 if(item.ranges||item.record.count!==1||b.count!==1||!b.primaryOpaque||b.uniformId!==19||b.uniformMaterial!==2||
    !m||m[22]||m[1]||m[2]*m[8]>=m[0]*m[10]||m[4]||m[6]||m[9]||m[5]<=0||!readMesh(b.resource,'hip'))return null;
 const p=points.map(q=>M.apply(m,[...q,1]).slice(0,3));
 // Include the maximum allowed depth of the real eave slab in clip checks.
 const safe=q=>q[1]>clipFloor+.10&&
  (vp[2]+vp[3])*q[0]+(vp[6]+vp[7])*q[1]+(vp[10]+vp[11])*q[2]+vp[14]+vp[15]>.35;
 if(!p.every(safe)||!p.slice(0,4).every(q=>safe([q[0],q[1]-.55,q[2]])))return null;
 if(eye[1]>=m[13]-.60&&eye[1]<=m[13]+m[5]+.60&&[0,2].every(k=>Math.abs(eye[k]-m[12+k])<.60+(Math.abs(m[k])+Math.abs(m[8+k]))*.5))return null;
 const planes=[],edges=new Map();
 for(const face of faces){
  const [a,c,d]=face.map(i=>p[i]),n=M.norm(M.cross(M.sub(c,a),M.sub(d,a))),side=M.dot(n,M.sub(eye,a));
  if(Math.abs(side)<.12)return null;
  if(side<0)continue;
  planes.push([...M.mul(n,-1),M.dot(n,a)-.065]);
  for(let j=0;j<face.length;j++){
   const u=face[j],v=face[(j+1)%face.length],key=Math.min(u,v)*8+Math.max(u,v);
   if(edges.has(key))edges.delete(key);else edges.set(key,[u,v]);
  }
 }
 if(!planes.length)return null;
 const inside=M.mul(p.reduce((q,v)=>M.add(q,v),[0,0,0]),1/p.length);
 for(const [u,v] of edges.values()){
  const cross=M.cross(M.sub(p[u],eye),M.sub(p[v],eye));
  if(Math.hypot(...cross)<1e-8)return null;
  let n=M.norm(cross);if(M.dot(n,M.sub(inside,eye))<0)n=M.mul(n,-1);
  planes.push([...n,-M.dot(n,eye)-.07]);
 }
 return planes;
}
function hiddenRun(item,cone){
 const b=item.b,rows=readMesh(b.resource,'tiles'),s=transforms(b);
 if(!rows||!s)return null;
 // Minimise each plane over all translations, then over the actual indexed
 // vertices' row box in the common instance basis. Rounding expands the bound.
 const local=cone.map(([x,y,z,d])=>{
  const n=[x,y,z];
  return [...s.basis.map(a=>M.dot(a,n)),d+Math.min(M.dot(s.a,n),M.dot(s.b,n))-s.radius];
 });
 let first=0,best=0,start=1;
 for(let i=1;i<rows.length;i++){
  const row=rows[i];
  if(i<rows.length-1&&local.every(([x,y,z,d])=>
    x*row[x<0?3:0]+y*row[y<0?4:1]+z*row[z<0?5:2]+d>.003))continue;
  if(i-start>best){first=start;best=i-start;}
  start=i+1;
 }
 return best?{ranges:[[0,first*stride],[(first+best)*stride,(rows.length-first-best)*stride]],indices:best*stride}:null;
}
function slabMatches(a,i,m){
 if(a[i+20]!==24||a[i+21]!==19||a[i+22]||a[i+5]<=0||a[i+5]>.54)return false;
 for(const k of [0,1,2,3,4,6,7,8,9,10,11,12,14,15])if(a[i+k]!==m[k])return false;
 // The faced slab physically overlaps the roof at the eaves. An actual gap,
 // missing instance or different horizontal footprint invalidates the hull.
 const top=a[i+13]+a[i+5]/2;
 return a[i+13]<m[13]&&top>=m[13]&&top<m[13]+.002;
}
function apply(parts,stream,eye,vp,clipFloor){
 const slab=parts.get('box');if(!slab||slab.ranges||!readMesh(slab.b.resource,'slab'))return 0;
 let removed=0;
 for(const wing of wings){
  const hip=parts.get('008-hip-'+wing);if(!hip)continue;
  const cone=roofCone(hip,eye,vp,clipFloor);if(!cone)continue;
  const affected=[];
  for(const slope of wings){
   const item=parts.get('008-tiles176-'+wing+'-'+slope+'-column');if(!item||item.ranges)continue;
   const run=hiddenRun(item,cone);if(run)affected.push([item,run]);
  }
  if(!affected.length)continue;
  const {offset,count}=slab.record;
  let drawn=false;
  for(let i=offset;i<offset+28*count;i+=28)if(slabMatches(stream.data,i,hip.b.data)){drawn=true;break;}
  if(!drawn)continue;
  for(const [item,run] of affected){
   item.ranges=run.ranges;item.roofIndices=item.b.vertexCount-run.indices;
   removed+=run.indices*item.record.count/3;
  }
 }
 return removed;
}
// A ceramic shadow consumes only the transformed position. Reuse the first
// identical position in the existing vertex buffer without changing any
// triangle, its winding, or any colour-pass attribute.
function shadowIndices(vertices,indices){
 if(!vertices||vertices.length%8||!indices||indices.BYTES_PER_ELEMENT!==2)return null;
 const words=new Uint32Array(vertices.buffer,vertices.byteOffset,vertices.length),count=words.length/8;
 if(!count||count>65536)return null;
 const remap=new Uint16Array(count),seen=new Map();
 for(let j=0;j<count;j++){
  const i=j*8,key=words[i]+','+words[i+1]+','+words[i+2];
  let prior=seen.get(key);
  if(prior===undefined){prior=j;seen.set(key,j);}remap[j]=prior;
 }
 if(seen.size===count)return null;
 const result=new Uint16Array(indices.length);
 for(let i=0;i<indices.length;i++){
  if(indices[i]>=count)return null;
  result[i]=remap[indices[i]];
 }
 return result;
}
function releaseShadow(gl,resource){
 const job=resource.roofShadow;if(!job)return;
 if(job.idle!=null&&typeof cancelIdleCallback==='function')cancelIdleCallback(job.idle);
 if(job.buffer)gl.deleteBuffer(job.buffer);
 delete resource.roofShadow;
}
function shadowBinding(engine,m){
 const {roofVertices:v,roofIndices:ix}=m,g=engine.gl;
 if(!v||!ix||m.page208||m.indexType!=='uint16'||!m.indexBuffer||typeof requestIdleCallback!=='function')return null;
 const prev=m.roofShadow;
 if(prev&&prev.vertices===v&&prev.indices===ix)return prev.buffer;
 releaseShadow(g,m);
 const job=m.roofShadow={vertices:v,indices:ix,buffer:null,idle:null};
 // Leave the first shadow on the original stream. In a later idle slice the
 // four certified column meshes can share positions on each subsequent draw.
 job.idle=requestIdleCallback(()=>{
  job.idle=null;
  if(engine.disposed||g.isContextLost()||m.roofShadow!==job||m.roofVertices!==v||m.roofIndices!==ix)return;
  const indices=shadowIndices(v,ix);if(!indices)return;
  const buffer=g.createBuffer();if(!buffer)return;
  g.bindVertexArray(null);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,buffer);
  try{
   g.bufferData(g.ELEMENT_ARRAY_BUFFER,indices,g.STATIC_DRAW);
   if(g.getBufferParameter(g.ELEMENT_ARRAY_BUFFER,g.BUFFER_SIZE)===indices.byteLength)job.buffer=buffer;
  }finally{
   g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,null);
   if(!job.buffer)g.deleteBuffer(buffer);
  }
 });
 return null;
}
Y.RoofCourses={roles,tag,apply,shadowIndices,shadowBinding,releaseShadow,closedCube:resource=>readMesh(resource,'slab')};
})(YY);
