/* Continuous opaque ground can hide a roof from the eye below a reflecting
   lake. Use only depth already written in this pass by the certified mesh. */
(function(Y){'use strict';
const grids=new WeakMap();
function grid(spec){
 const cached=grids.get(spec);if(cached)return cached;
 const bytes=atob(spec.grid),out=new Uint16Array(spec.width*spec.height);
 let i=0,pos=0;
 function word(){
  let n=0;for(let shift=0;i<bytes.length&&shift<=21;shift+=7){const b=bytes.charCodeAt(i++);n|=(b&127)<<shift;if(b<128)return n;}
  throw Error('Invalid ground reflection data');
 }
 while(i<bytes.length){const count=word(),code=word();if(!count||code>spec.labels.length||pos+count>out.length)throw Error('Invalid ground reflection span');out.fill(code,pos,pos+count);pos+=count;}
 if(pos!==out.length)throw Error('Incomplete ground reflection data');
 const stride=spec.width+1,holes=new Uint32Array(stride*(spec.height+1));
 for(let y=0;y<spec.height;y++){
  let count=0;for(let x=0;x<spec.width;x++){
   if(!out[y*spec.width+x])count++;
   holes[(y+1)*stride+x+1]=holes[y*stride+x+1]+count;
  }
 }
 const cells={codes:out,holes,stride,coverage:null};grids.set(spec,cells);return cells;
}
// Only the two authenticated uploads may contribute the second depth surface.
function publication(resource,kind){
 const indexed=kind==='index',field=indexed?'landIndexProof':'landVertexProof';
 const spec=Y.CampusLandReflectionCells;
 if(!spec||resource.hash!==spec.source){if(resource[field])resource[field]=null;return null;}
 const expected=indexed?spec.indexHash:spec.vertexHash;
 if(!expected){resource[field]=null;return null;}
 const stamp={spec,ready:false};resource[field]=stamp;
 return data=>{
  if(!globalThis.crypto?.subtle)return;
  if(indexed){
   const Type=resource.indexType==='uint16'?Uint16Array:resource.indexType==='uint32'?Uint32Array:null;
   if(!Type||!(data instanceof Type)||data.length!==spec.count)return;
  }else if(!(data instanceof Float32Array))return;
  const buffer=indexed?resource.indexBuffer:resource.vertexBuffer;
  if(!buffer)return;
  stamp.offset=indexed?resource.indexByteOffset:resource.vertexByteOffset;
  stamp.format=indexed?resource.indexType:resource.vertexByteStride;
  let digest;
  try{digest=globalThis.crypto.subtle.digest('SHA-256',data);}catch{return;}
  return digest.then(hash=>{
   if(resource[field]!==stamp)return;
   stamp.buffer=buffer;
   stamp.ready=Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('')===expected;
  },()=>{});
 };
}
function witness(item,stream,ranges,eye,vp,level,target,previous=null){
 const b=item.b,r=b.resource,land=b.qualityKey==='campus-land-pond-ground-cut-2';
 const spec=land?Y.CampusLandReflectionCells:Y.GroundReflectionCells;
 if(land&&(!r.landVertexProof?.ready||!r.landIndexProof?.ready||r.landVertexProof.spec!==spec||r.landIndexProof.spec!==spec||
    r.landVertexProof.buffer!==r.vertexBuffer||r.landIndexProof.buffer!==r.indexBuffer||
    r.landVertexProof.offset!==r.vertexByteOffset||r.landIndexProof.offset!==r.indexByteOffset||
    r.landVertexProof.format!==r.vertexByteStride||r.landIndexProof.format!==r.indexType))return null;
 if(!spec||r.hash!==spec.source||b.qualityKey!==spec.key||b.vertexCount!==spec.count||r.page208||b.count!==1||item.record.count!==1||
    item.combinedBuckets||item.pageRange208||eye[1]>level-18||Math.min(target.w,target.h)<128)return null;
 const a=stream?.data,at=item.record.offset;
 if(!a||!Number.isInteger(at)||at<0||at+28>stream.used||a[at+20]!==(land?0:13)||a[at+21]!==(land?0:999999)||a[at+22]!==0)return null;
 for(let i=0;i<16;i++)if(a[at+i]!==+(i%5===0))return null;
 const available=new Uint8Array(Math.ceil(spec.count/spec.stride));
 if(ranges)for(const [start,length] of ranges){
  for(let j=Math.ceil(start/spec.stride);j<available.length&&Math.min((j+1)*spec.stride,spec.count)<=start+length;j++)available[j]=1;
 }else available.fill(1);
 const ew=vp[3]*eye[0]+vp[7]*eye[1]+vp[11]*eye[2]+vp[15],ez=vp[2]*eye[0]+vp[6]*eye[1]+vp[10]*eye[2]+vp[14];
 if(!Number.isFinite(ew+ez)||Math.abs(ew)>.02||ez>=-.1)return null;
 const mesh=grid(spec);
 if(!mesh.coverage||!available.every((value,i)=>value===mesh.coverage.available[i]))mesh.coverage={available,checked:new Int8Array(spec.labels.length+1)};
 return {spec,mesh,...mesh.coverage,eye,vp,previous,
  eyeClipW:Math.abs(ew),eyeClipZ:ez,floor:level-.025+.035,pixels:Math.min(target.w,target.h)};
}
function insideDepth(p,bounds){
 const {vp}=p,[x0,y0,z0,x1,y1,z1]=bounds;
 const nx=vp[2]+vp[3],ny=vp[6]+vp[7],nz=vp[10]+vp[11];
 return nx*(nx>0?x0:x1)+ny*(ny>0?y0:y1)+nz*(nz>0?z0:z1)+vp[14]+vp[15]>.5;
}
function hides(p,box){
 if(box)for(let w=p;w;w=w.previous)if(hiddenBySurface(w,box))return true;
 return false;
}
function hiddenBySurface(p,box){
 const {eye,spec,vp}=p,[x,y,z,rx,ry,rz]=box,dx=x-eye[0],dz=z-eye[2],dy=y-eye[1],bottom=y-ry-.06;
 const horizontal=Math.max(Math.abs(dx)+rx,Math.abs(dz)+rz),near=dy-ry;
 if(!(near>0&&horizontal<3*near&&bottom>p.floor+.6))return false;
 // Bound both crossings (below and above the continuous surface), for every
 // point in the target. The intervening projected segment stays in this rectangle.
 const high=Math.min(12,bottom-.50),t0=(p.floor-eye[1])/(dy+ry+.06),t1=(high-eye[1])/near;
 if(!(high>p.floor&&t0>0&&t0<t1&&t1<1))return false;
 const maxW=vp[3]*x+vp[7]*y+vp[11]*z+vp[15]+Math.abs(vp[3])*rx+Math.abs(vp[7])*ry+Math.abs(vp[11])*rz;
 // Perspective depth separation along the same sample ray, including 24-bit
 // quantization and rounding of the matrix at the virtual eye.
 if(!(maxW>0&&(1-t1)*(-p.eyeClipZ-p.eyeClipW)>4e-6*(t1*maxW+p.eyeClipW)))return false;
 const pad=.16+4*Math.max(horizontal,dy+ry)/p.pixels;
 const x0=eye[0]+Math.min((dx-rx)*t0,(dx-rx)*t1)-pad,x1=eye[0]+Math.max((dx+rx)*t0,(dx+rx)*t1)+pad;
 const z0=eye[2]+Math.min((dz-rz)*t0,(dz-rz)*t1)-pad,z1=eye[2]+Math.max((dz+rz)*t0,(dz+rz)*t1)+pad;
 if(!insideDepth(p,[x0,p.floor,z0,x1,high,z1]))return false;
 const a=Math.floor((x0-spec.x)/spec.cell),b=Math.floor((x1-spec.x)/spec.cell),c=Math.floor((z0-spec.z)/spec.cell),d=Math.floor((z1-spec.z)/spec.cell);
 if(a<0||c<0||b>=spec.width||d>=spec.height||(b-a+1)*(d-c+1)>512)return false;
 const {codes,holes,stride}=p.mesh;
 if(holes[(d+1)*stride+b+1]-holes[c*stride+b+1]-holes[(d+1)*stride+a]+holes[c*stride+a])return false;
 for(let j=c;j<=d;j++)for(let i=a;i<=b;i++){
  const code=codes[j*spec.width+i];
  const label=spec.labels[code-1];if(label[0]*.125<=p.floor||label[1]*.125>=high)return false;
  let ok=p.checked[code];
  if(!ok){ok=1;for(let k=2;k<label.length;k++)if(!p.available[label[k]]){ok=-1;break;}p.checked[code]=ok;}
  if(ok<0)return false;
 }
 return true;
}
// Adjacent index ranges share an outward box. Keeping the groups in index
// order lets the draw reuse partial frustum and water-mask spans verbatim.
function rangeGroups(b){
 if(b.groundRangeSource===b.worldRanges)return b.groundRangeGroups;
 const groups=[];let low,high,first=0,end=0,n=0;
 for(const r of b.worldRanges){
  if(r[0]!==end||r[1]<=0||r[1]%3!==0||!r.every(Number.isFinite)||r.slice(5,8).some(v=>v<0))return null;
  if(n===0){low=[Infinity,Infinity,Infinity];high=[-Infinity,-Infinity,-Infinity];first=end;}
  for(let j=0;j<3;j++){low[j]=Math.min(low[j],r[j+2]-r[j+5]);high[j]=Math.max(high[j],r[j+2]+r[j+5]);}
  end+=r[1];n++;
  if(n===6||end===b.vertexCount){
   groups.push({first,end,box:[...low.map((v,j)=>(v+high[j])*.5),...low.map((v,j)=>(high[j]-v)*.5+.001)]});
   n=0;
  }
 }
 if(end!==b.vertexCount||n!==0)return null;
 b.groundRangeSource=b.worldRanges;b.groundRangeGroups=groups;return groups;
}
function visibleRanges(p,b,spans){
 if(!b.worldRanges||b.count!==1)return null;
 const groups=rangeGroups(b);if(!groups)return null;
 const input=spans||[[0,b.vertexCount]],kept=[];let removed=0,covered=0,j=0;
 for(const group of groups){
  while(j<input.length&&input[j][0]+input[j][1]<=group.first)j++;
  if(j===input.length)break;
  if(input[j][0]>=group.end)continue;
  const hidden=hides(p,group.box);
  for(let k=j;k<input.length&&input[k][0]<group.end;k++){
   const a=Math.max(group.first,input[k][0]),z=Math.min(group.end,input[k][0]+input[k][1]);
   if(z<=a)continue;covered+=z-a;
   if(hidden){removed+=z-a;continue;}
   const last=kept[kept.length-1];
   if(last&&last[0]+last[1]===a)last[1]+=z-a;else kept.push([a,z-a]);
  }
 }
 if(removed<9216||kept.length>input.length+4||covered!==input.reduce((sum,r)=>sum+r[1],0))return null;
 return {kept,removed};
}
// The reflection mask may already have removed instance spans. Compare only
// the runs that survived it, retaining their original draw and instance order.
function visibleInstances(proof,blocks,count,prior,vertices){
 if(!proof||!blocks?.length)return null;
 const input=prior||[[0,count]],kept=[];
 let cursor=0,position=0,covered=0,removed=0;
 for(const part of blocks){
  if(part.first!==position||!Number.isInteger(part.count)||part.count<1)return null;
  position+=part.count;
  while(cursor<input.length&&input[cursor][0]+input[cursor][1]<=part.first)cursor++;
  if(cursor===input.length||input[cursor][0]>=position)continue;
  const hidden=hides(proof,part.bounds);
  for(let i=cursor;i<input.length&&input[i][0]<position;i++){
   const start=Math.max(input[i][0],part.first),length=Math.min(input[i][0]+input[i][1],position)-start;
   if(length<=0)continue;covered+=length;
   if(hidden){removed+=length;continue;}
   const last=kept[kept.length-1];
   if(last&&last[0]+last[1]===start)last[1]+=length;else kept.push([start,length]);
  }
 }
 if(position!==count||covered!==input.reduce((n,r)=>n+r[1],0)||removed*vertices<12000)return null;
 if(kept.length<=input.length+2)return {kept,removed};
 // Fragmented crowns can straddle the shoreline many times. Redraw the
 // smallest hidden gaps until the survivors fit the existing draw-call limit.
 // A gap in an earlier visibility pass is outside the input and stays open.
 const gaps=[];
 for(let i=1,j=0;i<kept.length;i++){
  const end=kept[i-1][0]+kept[i-1][1],start=kept[i][0];
  while(j<input.length&&end>=input[j][0]+input[j][1])j++;
  if(j<input.length&&end>=input[j][0]&&start<input[j][0]+input[j][1])gaps.push({i,length:start-end});
 }
 const fill=kept.length-input.length-2;
 if(gaps.length<fill)return null;
 gaps.sort((a,b)=>a.length-b.length);
 const join=new Set();
 for(let j=0;j<fill;j++){removed-=gaps[j].length;join.add(gaps[j].i);}
 if(removed*vertices<12000)return null;
 const runs=[];
 for(let i=0;i<kept.length;i++){
  const r=kept[i];
  if(join.has(i))runs[runs.length-1][1]=r[0]+r[1]-runs[runs.length-1][0];
  else runs.push(r);
 }
 return {kept:runs,removed};
}
Y.GroundReflection={publication,witness,hides,visibleRanges,visibleInstances};
})(YY);
