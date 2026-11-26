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
// Every pass transforms these static ceramic tile normals through the same
// finite basis. A zero component contributes zero with either IEEE sign.
// Positions, UVs, nonzero normal words and ordered triangle corners stay exact.
// An individually swept tile at the end of the eave can still be flat.
// Use the stored mesh identity in a package and the original Float32 corners
// when rebuilding directly from geometry. Curved columns keep their own mesh.
function sharedColumnKeys(buckets){
 const shared=new Set();
 for(const [key,b] of buckets){
  const match=/^(.*tile.*column.*)-swept-\d+$/.exec(key);
  if(!match||b.qualityRole)continue;
  const main=buckets.get(match[1]);
  if(main?.qualityRole!=='roof')continue;
  if(b.mesh!==undefined){if(b.mesh===main.mesh)shared.add(key);continue;}
  const a=b.geometry.v,c=main.geometry.v;
  if(a.length===c.length&&a.every((x,i)=>Object.is(Math.fround(x),Math.fround(c[i]))))shared.add(key);
 }
 return shared;
}
function ceramicColumn(key,role,rows,shared){
 if((role!=='roof'&&!shared?.has(key))||!/tile.*column/.test(key)||!rows.length||rows.length%28)return false;
 for(let i=0;i<rows.length;i+=28)if(rows[i+20]!==25||rows[i+22]!==0)return false;
 return true;
}
function tileNormals(geometry){
 const src=geometry.v,v=new Float32Array(src);
 let changed=false;
 for(let j=0;j<v.length;j+=8)for(let k=j+3;k<j+6;k++)if(Object.is(v[k],-0)){v[k]=0;changed=true;}
 return changed?{...geometry,v}:null;
}
// The procedural failover uploads these same first-seen, eight-word vertices.
// The packed scene performs the corresponding indexing once during the build.
function indexColumn(geometry){
 const normalised=tileNormals(geometry);
 return normalised?indexDrawCorners(normalised.v):null;
}
function indexDrawCorners(source){
 const words=new Uint32Array(source.buffer,source.byteOffset,source.length),indices=[],first=new Map(),vertices=[];
 for(let j=0;j<words.length;j+=8){
  const key=words.subarray(j,j+8).join(','),previous=first.get(key);
  if(previous!==undefined){indices.push(previous);continue;}
  const i=vertices.length/8;first.set(key,i);indices.push(i);vertices.push(...source.subarray(j,j+8));
 }
 const Type=first.size<=65535?Uint16Array:Uint32Array;
 if(vertices.length*4+indices.length*Type.BYTES_PER_ELEMENT>=source.byteLength*.95)return {vertices:source,indices:null,indexType:null};
 return {vertices:new Float32Array(vertices),indices:new Type(indices),indexType:Type===Uint16Array?'uint16':'uint32'};
}
Y.RoofCourses={roles,tag,apply,sharedColumnKeys,ceramicColumn,tileNormals,indexColumn,indexDrawCorners,closedCube:resource=>readMesh(resource,'slab')};
})(YY);
