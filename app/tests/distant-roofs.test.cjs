'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {webcrypto,createHash}=require('node:crypto');
const app=process.env.PKU_APP_ROOT||path.join(__dirname,'..'),read=name=>fs.readFileSync(path.join(app,'src',name+'.js'),'utf8');
function load(){
 const scope=vm.createContext({YY:{},Float32Array,Uint8Array,Uint16Array,Map,Set,crypto:webcrypto});
 for(const n of ['distant-roof-data','distant-roofs'])vm.runInContext(read(n),scope);
 return scope.YY;
}
function setup(){
 const Y=load(),D=Y.DistantRoofs,key='016-tile-column-north',spec=D.describe(key),m=new Float32Array(28);
 for(const i of [0,5,10,15])m[i]=1;m[20]=25;m[21]=spec.owner;
 const b={qualityKey:key,resource:{hash:spec.mesh[0],vertexBuffer:{}},data:m,count:1};
 return {Y,D,b,spec,fit:D.fit(b)};
}
test('only certified original ceramic columns have a drawable recipe',()=>{
 const {D,Y,b,spec,fit}=setup();assert.ok(fit);assert.equal(Y.DistantRoofData.meshes.length,86);
 assert.equal(Object.keys(Y.DistantRoofData.columns).length,106);assert.equal(Y.DistantRoofData.patterns.length,6);
 assert.equal(D.describe('016-tile-hip-cuts-north'),null);assert.equal(D.describe('__proto__'),null);
 for(const mesh of Y.DistantRoofData.meshes){
  const n=mesh[3]*mesh[4]*3,original=Uint16Array.from({length:n},(_,i)=>n-i-1),reduced=D.indices(mesh,original),stride=mesh[3]*3;
  assert.ok(reduced.length<n&&reduced.every(x=>x<n));assert.deepEqual(reduced.slice(0,stride),original.slice(0,stride));
  assert.deepEqual(reduced.slice(-stride),original.slice(-stride));assert.equal(D.indices(mesh,new Uint16Array(n-1)),null);
  assert.deepEqual(D.indices(mesh,null),Uint16Array.from(reduced,i=>n-i-1));
 }
 for(const [i,value] of [[20,6],[21,1],[22,1],[23,1],[1,.1],[5,-1],[10,-1],[11,.1],[12,Infinity]]){
  const saved=b.data[i];b.data[i]=value;assert.equal(D.fit(b),null);b.data[i]=saved;
 }
 b.resource.hash='changed';assert.equal(D.fit(b),null);delete b.resource.hash;b.roofColumnKey=b.qualityKey;delete b.qualityKey;assert.equal(D.fit(b).mesh,spec.mesh);
});
test('off-axis perspective, oblique incidence, near clipping and model scale protect visible tile profiles',()=>{
 const {D,b,fit}=setup();const vp=new Float32Array(16);vp[15]=800;
 assert.equal(D.subpixel(fit,[0,800,0],vp,1000),true);
 assert.equal(D.subpixel(fit,[2600,800,0],vp,1000),false);
 assert.equal(D.subpixel(fit,[1000,200,0],vp,200),false);
 assert.equal(D.subpixel(fit,[0,13,0],vp,100),false);
 vp[15]=.5;assert.equal(D.subpixel(fit,[0,800,0],vp,1000),false);
 vp[15]=800;b.data[0]=4;assert.equal(D.subpixel(D.fit(b),[0,800,0],vp,1000),false);
 const larger={...fit,mesh:fit.mesh.slice()};larger.mesh[5]=.5;assert.equal(D.subpixel(larger,[0,800,0],vp,1000),false);
});
function fakeGL(){let i=0;return {removed:[],vaos:[],calls:[],createBuffer:()=>({number:++i}),deleteBuffer(v){this.removed.push(v);},deleteVertexArray(v){this.vaos.push(v);},bindVertexArray(){},bindBuffer(){},bufferData(){},drawElementsInstanced(...args){this.calls.push(args);}};}
const hex=a=>createHash('sha256').update(new Uint8Array(a.buffer,a.byteOffset,a.byteLength)).digest('hex');
test('republication and disposal retire custom handles and stale asynchronous proofs',async()=>{
 const {D,b,spec}=setup(),r=b.resource,gl=fakeGL(),v=new Float32Array(8),ix=new Uint16Array(spec.mesh[3]*spec.mesh[4]*3).fill(0);r.uniqueVertexCount=1;
 spec.mesh[1]=hex(v);spec.mesh[2]=hex(ix);
 await Promise.all([D.published(gl,r,'vertex',v),D.published(gl,r,'index',ix)]);
 const state=r.roofColumnState;assert.ok(state.vertex.ready&&state.index.indices.length>0);
 const transferred=ix.slice(),beforeTransfer=D.published(gl,r,'index',transferred);structuredClone(transferred.buffer,{transfer:[transferred.buffer]});
 await beforeTransfer;assert.ok(state.index.ready&&state.index.indices.length>0);
 state.buffer='element';state.views.set(b,{passes:new Map([[0,{vao:'vao'}]])});
 const bad=new Float32Array(v);bad[0]=1;
 const one=D.published(gl,r,'vertex',v),two=D.published(gl,r,'vertex',bad);await Promise.all([one,two]);
 assert.equal(state.vertex.ready,false);assert.deepEqual(gl.removed,['element']);assert.deepEqual(gl.vaos,['vao']);
 const late=D.published(gl,r,'index',ix);D.release(gl,r);await late;assert.equal(r.roofColumnState,null);
});
test('native upload can use a verified expanded stream; modified native geometry keeps the original',async()=>{
 const {D,b,spec}=setup(),gl=fakeGL(),r={vertexCount:spec.mesh[3]*spec.mesh[4]*3},v=new Float32Array(r.vertexCount*8);
 spec.mesh[0]=hex(v);await D.native(gl,b.qualityKey,r,v,null);assert.ok(r.roofColumnState.index.ready);
 v[0]=1;await D.native(gl,b.qualityKey,r,v,null);assert.ok(!r.roofColumnState.index?.ready);
});
test('the main ceramic route replaces only a complete draw or its original instance runs',()=>{
 const {D,b,fit}=setup(),g=fakeGL(),vp=new Float32Array(16);vp[15]=800;
 const offsets=[],e={gl:g,qualityPreset:'high',state:{distantDetail:true},canvas:{height:1000},camera:{fov:1},instanceStreams:new Map([[0,{}]]),
  instanceVAO(view,pass,stream,offset,count){offsets.push([offset,count]);return {vao:1};}};
 b.distantRoofFit=fit;b.vertexCount=2000;b.resource.roofColumnState={vertex:{ready:true},index:{ready:true,indices:new Uint16Array(24)},views:new Map()};
 const draw=(ranges=null,runs=null)=>D.draw(e,b,{count:3,offset:56},vp,[0,800,0],ranges,runs);
 assert.equal(draw(null,[[1,1],[2,1]]),2);assert.deepEqual(offsets,[[84,1],[112,1]]);
 assert.equal(draw([[3,18]]),false);assert.equal(draw([[0,2000]]),3);
 for(const k of ['selected','isolate','explode','inspectionMask']){e.state[k]=k==='inspectionMask'?{objectId:7}:1;assert.equal(draw(),false);delete e.state[k];}
 for(const preset of ['low','medium']){e.qualityPreset=preset;assert.equal(draw(),false);}
 e.qualityPreset='high';e.state.detailLOD=false;assert.equal(draw(),false);delete e.state.detailLOD;
 e.state.distantDetail=false;assert.equal(draw(),false);
 assert.match(read('engine'),/pass===0&&active===this\.distantCeramic&&this\.distantCeramic&&!combinedBuckets&&!pageRange208&&b\.distantRoofFit/);
});

test('ordinary High accepts only clear aerial views above the entire authenticated tile column',()=>{
 const {D,b,spec}=setup(),g=fakeGL(),M=require(path.join(app,'src','math.js'));
 const rows=new Float32Array(56);rows.set(b.data);rows.set(b.data,28);
 rows[13]=24;rows[28+13]=92;rows[28+5]=1.5;
 b.count=2;b.data=rows;b.distantRoofFit=D.fit(b);b.vertexCount=3*spec.mesh[3]*spec.mesh[4];
 const top=92+1.5*spec.mesh[8][4];
 assert.ok(Math.abs(b.distantRoofFit.box[4]-(top+.002))<1e-7);
 const native=Uint16Array.from({length:b.vertexCount},(_,i)=>i),indices=D.indices(spec.mesh,native);
 b.resource.roofColumnState={vertex:{ready:true},index:{indices,ready:true},views:new Map()};
 const s={distantDetail:false,detailLOD:true,weather:0},e={gl:g,qualityPreset:'high',state:s,canvas:{height:120},
  camera:{fov:.8},instanceStreams:new Map([[0,{}]]),instanceVAO:()=>({vao:{}})};
 function draw(y=top+181,x=0){
  const eye=[x,y,1],vp=M.multiply(M.perspective(e.camera.fov,1.5,.25,5000),M.lookAt(eye,[0,top,0],[0,0,-1]));
  return D.draw(e,b,{offset:0,count:2},vp,eye,null,null);
 }
 assert.equal(draw(),2);assert.equal(g.calls[0][1],indices.length);assert.ok(indices.length<native.length);
 assert.equal(draw(top+180),false);assert.equal(draw(24+181),false);
 assert.equal(draw(top+200,1400),false);
 e.canvas.height=8000;assert.equal(draw(),false);e.canvas.height=120;
 for(const [key,value] of [['firstPerson',true],['weather',1],['weather',2],['weather',3],['weather',undefined],
  ['distantDetail',undefined],['selected',4],['isolate',5],['explode',1],['inspectionMask',{objectId:3}],['detailLOD',false]]){
  const original=s[key];s[key]=value;assert.equal(draw(),false,key);s[key]=original;
 }
 b.resource.roofColumnState.vertex.ready=false;assert.equal(draw(),false);b.resource.roofColumnState.vertex.ready=true;
 s.distantDetail=true;s.weather=1;assert.equal(draw(top+170),2);
});
