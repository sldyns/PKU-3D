/* At subpixel pitch, join the tops of consecutive ceramic courses along their
 * existing crest and pan rails. Every corner still uses its original vertex and
 * normal. The first and last courses, clipped hips and other passes stay native. */
(function(Y){'use strict';
const {meshes,columns,patterns}=Y.DistantRoofData;
const byHash=new Map(meshes.map(row=>[row[0],row]));
function describe(key){
 const entry=Object.hasOwn(columns,key)&&columns[key];
 return entry?{mesh:meshes[entry[0]],owner:entry[1]}:null;
}
function indices(mesh,original){
 const [, , ,faces,courses,,,,,patternIds]=mesh,stride=3*faces,n=courses*stride;
 if(n>65535||original&&(!(original instanceof Uint16Array)||original.length!==n))return null;
 let count=2*stride;
 for(const i of patternIds)count+=patterns[i].length;
 const out=new Uint16Array(count);let j=0;
 const copy=k=>{out[j++]=original?original[k]:k;};
 for(let k=0;k<stride;k++)copy(k);
 for(let n=0;n<patternIds.length;n++){
  const a=1+n*4,z=Math.min(courses-2,a+3);
  for(const k of patterns[patternIds[n]])copy(k>0?a*stride+k-1:z*stride-k-1);
 }
 for(let k=(courses-1)*stride;k<courses*stride;k++)copy(k);
 return out;
}
function geometryState(resource){return resource.roofColumnState||= {vertex:null,index:null,buffer:null,views:new Map()};}
function clearBindings(gl,state){
 for(const view of state.views.values())for(const pass of view.passes.values())gl.deleteVertexArray(pass.vao);
 state.views.clear();
 if(state.buffer){gl.deleteBuffer(state.buffer);state.buffer=null;}
}
function release(gl,resource){
 const state=resource.roofColumnState;
 if(state){clearBindings(gl,state);resource.roofColumnState=null;}
}
function authenticate(view,hash,accept){
 if(!globalThis.crypto?.subtle)return;
 let pending;try{pending=globalThis.crypto.subtle.digest('SHA-256',view);}catch{return;}
 return pending.then(value=>{
  const bytes=new Uint8Array(value);
  for(let i=0;i<bytes.length;i++)if(bytes[i]!==parseInt(hash.slice(2*i,2*i+2),16))return;
  accept();
 },()=>{});
}
function published(gl,resource,kind,data){
 const mesh=byHash.get(resource.hash);
 if(!mesh||resource.page208)return;
 const state=geometryState(resource),token={ready:false};
 clearBindings(gl,state);state[kind]=token;
 const index=kind==='index',hash=mesh[index?2:1];
 if(index&&(!(data instanceof Uint16Array)||data.length!==3*mesh[3]*mesh[4]))return;
 if(!index&&(!(data instanceof Float32Array)||data.length!==resource.uniqueVertexCount*8))return;
 // Decoded chunk storage can be transferred back to the worker as soon as this publication returns.
 const reduced=index?indices(mesh,data):null;
 if(index&&!reduced)return;
 return authenticate(data,hash,()=>{
  if(resource.roofColumnState!==state||state[kind]!==token)return;
  if(index)token.indices=reduced;
  token.ready=true;
 });
}
function native(gl,key,resource,vertices,original){
 const spec=describe(key);
 if(!spec||resource.page208||resource.vertexCount!==spec.mesh[3]*spec.mesh[4]*3)return;
 if(original&&(!(original instanceof Uint16Array)||original.length!==resource.vertexCount))return;
 let expanded=vertices;
 if(original){
  expanded=new Float32Array(8*original.length);
  for(let i=0;i<original.length;i++){
   const offset=original[i]*8;
   if(offset+8>vertices.length)return;
   expanded.set(vertices.subarray(offset,offset+8),i*8);
  }
 }else if(vertices.length!==resource.vertexCount*8)return;
 release(gl,resource);
 const state=geometryState(resource);
 return authenticate(expanded,spec.mesh[0],()=>{
  if(resource.roofColumnState!==state)return;
  state.vertex={ready:true};state.index={ready:true,indices:indices(spec.mesh,original)};
 });
}
function fit(bucket){
 const spec=describe(bucket.qualityKey||bucket.roofColumnKey),m=bucket.data;
 if(!spec||!m||!bucket.resource||m.length!==28*bucket.count||!bucket.count||bucket.resource.page208||
    bucket.resource.hash&&bucket.resource.hash!==spec.mesh[0])return null;
 const local=spec.mesh[8],box=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
 let scale=0,slope=0;
 for(let i=0;i<m.length;i+=28){
  if(m[i+20]!==25||m[i+21]!==spec.owner||m[i+22]||m[i+23]||m[i+1]||m[i+3]||m[i+4]||m[i+6]||m[i+7]||m[i+9]||m[i+11]||
     m[i+15]!==1||!(m[i+5]>0))return null;
  const a=m[i],b=m[i+2],c=m[i+8],d=m[i+10],det=a*d-b*c;
  if(!(det>0))return null;
  const dot=Math.abs(a*c+b*d),horizontal=Math.sqrt(Math.max(a*a+b*b+dot,c*c+d*d+dot));
  scale=Math.max(scale,horizontal,m[i+5]);slope=Math.max(slope,spec.mesh[7]*m[i+5]*horizontal/det);
  for(let k=0;k<3;k++){
   let lo=m[i+12+k],hi=lo;
   for(let j=0;j<3;j++){
    const l=m[i+4*j+k]*local[j],h=m[i+4*j+k]*local[j+3];lo+=Math.min(l,h);hi+=Math.max(l,h);
   }
   box[k]=Math.min(box[k],lo-.002);box[k+3]=Math.max(box[k+3],hi+.002);
  }
 }
 if(!box.every(Number.isFinite)||!Number.isFinite(scale+slope))return null;
 return {box,scale,slope,mesh:spec.mesh};
}
function subpixel(fit,eye,vp,focal){
 const {box:x,scale,slope,mesh}=fit;
 const dx=Math.max(Math.abs(eye[0]-x[0]),Math.abs(eye[0]-x[3])),dz=Math.max(Math.abs(eye[2]-x[2]),Math.abs(eye[2]-x[5]));
 if(!(eye[1]-x[4]>Math.max(.65,slope+.1)*Math.hypot(dx,dz)+1))return false;
 const near=vp[15]+Math.min(vp[3]*x[0],vp[3]*x[3])+Math.min(vp[7]*x[1],vp[7]*x[4])+Math.min(vp[11]*x[2],vp[11]*x[5]);
 if(!(near>1)||!(focal>0))return false;
 const dy=Math.max(Math.abs(eye[1]-x[1]),Math.abs(eye[1]-x[4]));
 // The perspective Jacobian is bounded by focal * |point-eye| / depth²,
 // including the corners of an asymmetric or off-centre view frustum.
 const px=scale*focal*Math.hypot(dx,dy,dz)/(near*near);
 return mesh[6]*px<=1&&mesh[5]*px<=.20;
}
function draw(e,b,record,vp,eye,ranges,runs){
 const model=b.distantRoofFit,resource=b.resource,state=resource.roofColumnState,s=e.state;
 if(!model||!state?.vertex?.ready||!state.index?.indices||!state.index.ready||resource.page208||
    e.qualityPreset!=='high'||s.detailLOD===false||s.selected>0||s.isolate||s.explode||s.inspectionMask?.objectId||
    ranges&&(ranges.length!==1||ranges[0][0]!==0||ranges[0][1]!==b.vertexCount))return false;
 // Ordinary High uses the certified course indices only from a clear aerial view.
 // fit() bounds every transformed instance; box[4] is the highest world-space Y.
 if(s.distantDetail!==true&&(s.distantDetail!==false||s.weather!==0||s.firstPerson||
    !eye||!(eye[1]-model.box[4]>180)))return false;
 const focal=e.canvas.height/(2*Math.tan(e.camera.fov*.5));
 if(!subpixel(model,eye,vp,focal))return false;
 const g=e.gl,stream=e.instanceStreams.get(0),corners=state.index.indices;
 if(!stream||!resource.vertexBuffer)return false;
 if(!state.buffer){
  const buffer=g.createBuffer();if(!buffer)return false;
  g.bindVertexArray(null);g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,buffer);g.bufferData(g.ELEMENT_ARRAY_BUFFER,corners,g.STATIC_DRAW);
  state.buffer=buffer;
 }
 let view=state.views.get(b);
 if(!view){
  const alt=Object.assign(Object.create(resource),{indexBuffer:state.buffer,indexType:'uint16',indexByteOffset:0});
  view={resource:alt,count:b.count,passes:new Map()};state.views.set(b,view);
 }
 function range(first,count){
  const vao=e.instanceVAO(view,0,stream,record.offset+28*first,count).vao;
  g.bindVertexArray(vao);g.drawElementsInstanced(g.TRIANGLES,corners.length,g.UNSIGNED_SHORT,0,count);
 }
 if(!runs){range(0,record.count);return record.count;}
 let drawn=0;for(const [first,count] of runs){range(first,count);drawn+=count;}return drawn;
}
Y.DistantRoofs={describe,indices,published,native,fit,subpixel,draw,release};
})(YY);
