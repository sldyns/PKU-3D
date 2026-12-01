/* Between the bend at the south wall and the two blue posts, the opposing
 * walks (2025, 08:40 and 2026, 17:21) show grey running-bond paving with its
 * long joints down the alley. Sizes are fitted to the two-metre footway. */
(function(Y){
'use strict';
const sourceKey='footpaths-pond-ground-cut-6',key='footpaths-pond-yannan-south-brick';
const retainedKey='footpaths-pond-yannan-south-retained';
const road=Y.CAMPUS.features.find(f=>f.properties.pickId===465),[north,bend]=road.geometry.coordinates;
const union=Y.CAMPUS.features.find(f=>f.properties.pickId===1339);
const endZ=union.properties.bounds[1]-2.4;
const length=Math.hypot(bend[0]-north[0],bend[1]-north[1]);
const ux=(north[0]-bend[0])/length,uz=(north[1]-bend[1])/length;
const reach=(endZ-bend[1])/uz;
const station=p=>(p[0]-bend[0])*ux+(p[2]-bend[1])*uz;
const across=p=>(p[0]-bend[0])*(-uz)+(p[2]-bend[1])*ux;
// Only the first quad of #465 runs between the union building and the garden.
// Match its actual six positions. An adjoining road shares just a corner.
const quad=Float32Array.from(Y.Geo.ribbon(road.geometry.coordinates,road.properties.width,.12).v.slice(0,48));
// Three actual road mouths show coplanar triangles in the prepared scene.
// Join the original footway to the union of the carriageway quads touching
// its mapped node. The two carriageways meeting a corner have different axes.
function ribbon(id){
 const f=Y.CAMPUS.features.find(q=>q.properties.pickId===id);
 return Float32Array.from(Y.Geo.ribbon(f.geometry.coordinates,f.properties.width,.12).v);
}
function junction(id,end,asphalt,keepInner=false){
 const v=ribbon(id),i=end?v.length-48:0;
 const masks=asphalt.map(([roadId,segment])=>{
  const r=ribbon(roadId),at=segment*48;
  return [0,8,16,40].map(k=>[r[at+k],r[at+k+2]]);
 });
 return {span:v.slice(i,i+48),masks,keepInner};
}
const junctions=[
 junction(234,true,[[122,0],[446,3]],true),
 junction(234,false,[[122,1],[122,2],[161,6]]),
 junction(465,true,[[77,7],[77,8]])
];
// The small corner removed from way 234 is past the end caps of both
// carriageways. Walking can test those same Float32 edges before falling
// back to the unsplit map ribbon. Keep its shared asphalt boundaries paved.
function outsideCap(a,b,inner){
 const side=([x,z])=>(b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0]);
 const sign=Math.sign(side(inner));
 return point=>sign*side(point)<0;
}
const [southRoad,eastRoad]=junctions[0].masks;
const beyondSouthRoad=outsideCap(southRoad[0],southRoad[3],southRoad[1]);
const beyondEastRoad=outsideCap(eastRoad[1],eastRoad[2],eastRoad[0]);
const beyondNorthMouth=point=>beyondSouthRoad(point)&&beyondEastRoad(point);
const signatures=new Map();
for(const source of [quad,...junctions.map(j=>j.span)]){
 const first=source[0];
 const shapes=signatures.get(first)||[];shapes.push(source);signatures.set(first,shapes);
}
function matches(v,at,source,offset){
 for(let k=0;k<24;k+=8){
  for(let axis=0;axis<3;axis++)if(Math.abs(v[at+k+axis]-source[offset+k+axis])>.0001)return false;
 }
 return true;
}
// One Float32 step towards the exterior prevents a packed intersection from
// rounding into a carriageway. An exact shared vertex already on its edge stays.
const float=new Float32Array(1),bits=new Uint32Array(float.buffer);
function nextFloat(x,dir){
 float[0]=x;
 if(x===0)return Math.sign(dir)*1.401298464324817e-45;
 bits[0]+=(x>0)===(dir>0)?1:-1;
 return float[0];
}
function packOutside(point,edges){
 const p=point.map(Math.fround);
 for(let pass=0;pass<4;pass++){
  let moved=false;
  for(const ring of edges){
   const distances=ring.map(e=>(p[0]-e.x)*e.nx+(p[1]-e.z)*e.nz);
   const min=Math.min(...distances);
   if(min<=0)continue;
   const e=ring[distances.indexOf(min)],axis=Math.abs(e.nx)>=Math.abs(e.nz)?0:1;
   p[axis]=nextFloat(p[axis],axis===0?-e.nx:-e.nz);moved=true;
  }
  if(!moved)break;
 }
 return p;
}
// At the northeast corner both carriageways end at the mapped node. Keep
// the connected paving from the inner end of #234. A corner touching at a
// point cannot connect a footway through the intervening asphalt.
function sharesEdge(poly,a,b){
 const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),eps=1e-7;
 if(len<=eps)return false;
 const side=p=>((p[0]-a[0])*dz-(p[1]-a[1])*dx)/len;
 const along=p=>((p[0]-a[0])*dx+(p[1]-a[1])*dz)/len;
 return poly.some((p,i)=>{
  const q=poly[(i+1)%poly.length];
  if(Math.abs(side(p))>eps||Math.abs(side(q))>eps)return false;
  const u=along(p),v=along(q);
  return Math.min(len,Math.max(u,v))-Math.max(0,Math.min(u,v))>eps;
 });
}
function fromInnerEdge(parts,edge){
 const edges=[edge],kept=new Set();
 for(let i=0;i<edges.length;i++){
  const [a,b]=edges[i];
  for(const part of parts)if(!kept.has(part)&&sharesEdge(part.p,a,b)){
   kept.add(part);part.p.forEach((q,j)=>edges.push([q,part.p[(j+1)%part.p.length]]));
  }
 }
 return parts.filter(part=>kept.has(part));
}
function emitJunctions(mesh){
 for(const {span,masks,keepInner} of junctions){
  const edges=masks.map(ring=>{
   const side=Math.sign(ring.reduce((s,[x,z],i)=>{const q=ring[(i+1)%ring.length];return s+x*q[1]-z*q[0];},0));
   return ring.map(([x,z],i)=>{
    const q=ring[(i+1)%ring.length],dx=q[0]-x,dz=q[1]-z,len=Math.hypot(dx,dz);
    return {x,z,nx:-side*dz/len,nz:side*dx/len};
   });
  });
  const clipped=[];
  for(const i of [0,24]){
   const source=[0,8,16].map(k=>[span[i+k],span[i+k+2]]);
   let parts=[source];
   for(const mask of masks)parts=parts.flatMap(p=>Y.WestGateRoad.outside(p,mask));
   for(const p of parts)clipped.push({p,source});
  }
  const inner=[0,40].map(k=>[span[k],span[k+2]]);
  for(const {source,p} of keepInner?fromInnerEdge(clipped,inner):clipped){
   const start=mesh.v.length;
   Y.WestGateRoad.face(mesh,p.map(q=>packOutside(q,edges)));
   // The prepared landscape assigns (0,0),(1,0),(1,1) to each original
   // triangle. Preserve that map at the clipped and packed positions.
   const [a,b,c]=source,ux=b[0]-a[0],uz=b[1]-a[1],vx=c[0]-a[0],vz=c[1]-a[1],det=ux*vz-uz*vx;
   for(let k=start;k<mesh.v.length;k+=8){
    const x=mesh.v[k]-a[0],z=mesh.v[k+2]-a[1],u=(x*vz-z*vx)/det,v=(ux*z-uz*x)/det;
    mesh.v[k+6]=u+v;mesh.v[k+7]=v;
   }
  }
 }
}
function part(v,offset,inside){
 const poly=[];
 for(let i=0;i<24;i+=8){
  const a=v.slice(offset+i,offset+i+8),j=offset+(i+8)%24,b=v.slice(j,j+8);
  const da=reach-station(a),db=reach-station(b);
  if(inside?da>=0:da<=0)poly.push(a);
  if((da>0)!==(db>0)){
   // Use one parameter direction on both faces meeting the original diagonal.
   const l=da<db?a:b,r=da<db?b:a,t=Math.min(da,db)/(Math.min(da,db)-Math.max(da,db));
   poly.push(Array.from(l,(x,k)=>x+(r[k]-x)*t));
  }
 }
 const out=[];
 for(let i=1;i+1<poly.length;i++)out.push(...poly[0],...poly[i],...poly[i+1]);
 return out;
}
function fit(name,rows,g,spatial){
 if(name!==sourceKey||rows.length!==28||rows[20]!==7||rows[21]!==0)return null;
 const v=g.v,found=[];
 for(let i=0;i<v.length;i+=24){
  const candidates=signatures.get(Math.fround(v[i]));
  if(candidates?.some(source=>matches(v,i,source,0)||matches(v,i,source,24)))found.push(i);
 }
 if(!found.length)return null;
 if(found.length!==8)throw Error('Incomplete Yannan approach and junction quads');
 // Remove only the source triangle indices. Keep the original vertex table.
 const updated=new Float32Array(v.length-24*found.length);
 let start=0,write=0;
 for(const i of found){
  updated.set(v.subarray?v.subarray(start,i):v.slice(start,i),write);write+=i-start;start=i+24;
 }
 updated.set(v.subarray?v.subarray(start):v.slice(start),write);
 const geometry={v:updated,detailWidth:g.detailWidth||0};
 return {geometry,data:rows,count:1,spatial:spatial||Y.Visibility.prepare(rows,geometry),removedTriangles:found.map(i=>i/24)};
}
function emit(engine){
 const brick=new Y.Geo.Geometry(),kept=new Y.Geo.Geometry();
 for(const offset of [0,24]){
  const original=quad.slice(offset,offset+24);
  // The source landscape warp feeds independent triangles into the merger.
  for(let i=0;i<3;i++){
   original[i*8+6]=i===0?0:1;original[i*8+7]=i===2?1:0;
  }
  kept.v.push(...part(original,0,false));
  const v=part(original,0,true);
  for(let i=0;i<v.length;i+=8){
   const p=v.slice(i,i+3);
   // Material 55 repeats at 0.60 × 0.30 chart units. Three chart units per
   // metre give a 0.20 × 0.10 m brick while keeping the shared shader intact.
   brick.vertex(p,v.slice(i+3,i+6),[3*station(p),3*across(p)]);
  }
 }
 emitJunctions(kept);
 engine.add(retainedKey,kept,Y.M.identity(),'#cbc7b7',[7,0,0,0]);
 engine.add(key,brick,Y.M.identity(),'#92938e',[55,465,0,0]);
}
Y.YannanSouthPaving={sourceKey,key,retainedKey,fit,emit,beyondNorthMouth};
})(YY);
