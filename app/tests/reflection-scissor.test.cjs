const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const c=vm.createContext({YY:{}});vm.runInContext(fs.readFileSync('app/src/engine.js','utf8'),c);
const e=Object.create(c.YY.Engine.prototype);e.state={selected:0,explode:0};e.reflectTarget={w:896,h:620};
const vp=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
function bucket(){return{materials:new Set([4]),uniformMaterial:4,count:1,data:new Float32Array(28),waterRanges:[[0,6,0,0,0,.2,.1,.3]]};}
function scene(b){return{items:[{b}]};}
test('water sampling remains inside scissor including maximum ripple and filter footprint',()=>{
 const b=bucket();
 // Sample a volume rather than only the extrema used by the implementation.
 for(const shift of[-2,-.6,0,.6,2])for(const tilt of[-.4,0,.4]){
  const m=vp.slice();m[12]=shift;m[7]=tilt;m[11]=tilt;
  const rect=e.reflectionScissor(scene(b),m);assert.ok(rect);
  for(let i=0;i<100;i++){
   const x=Math.sin(i*1.7)*.2,y=Math.sin(i*2.9)*.1,z=Math.cos(i*.7)*.3,w=m[7]*y+m[11]*z+1;
   for(const sign of[-1,1]){
    const u=Math.max(.001,Math.min(.999,((x+shift)/w*.5+.5)+sign*.002592));
    const v=Math.max(.001,Math.min(.999,(y/w*.5+.5)+sign*.002592));
    assert.ok(Math.max(0,u*896-1)>=rect[0]&&Math.min(896,u*896+1)<=rect[0]+rect[2]);
    assert.ok(Math.max(0,v*620-1)>=rect[1]&&Math.min(620,v*620+1)<=rect[1]+rect[3]);
   }
  }
 }
});
test('eye-plane crossing, mixed materials, missing bounds and diagnostic switch use full reflection',()=>{
 const b=bucket(),m=vp.slice();m[15]=.01;m[11]=1;assert.equal(e.reflectionScissor(scene(b),m),null);
 b.uniformMaterial=null;assert.equal(e.reflectionScissor(scene(b),vp),null);b.uniformMaterial=4;
 delete b.waterRanges;assert.equal(e.reflectionScissor(scene(b),vp),null);
 e.state.reflectionScissor=false;assert.equal(e.reflectionScissor(scene(bucket()),vp),null);delete e.state.reflectionScissor;
});
test('selected exploded water expands in its shifted projection without mutating bounds',()=>{
 const b=bucket();b.data[21]=9;b.data[23]=.2;e.state={selected:9,explode:2};
 const before=JSON.stringify(b.waterRanges),r=e.reflectionScissor(scene(b),vp);assert.ok(r[1]>360);assert.equal(JSON.stringify(b.waterRanges),before);e.state={selected:0,explode:0};
});
test('prepared water bounds include affine rotation, mirrored scale and safety padding',()=>{
 const b=bucket();b.data.set([0,0,-2,0,0,1,0,0,-3,0,0,0,10,-3,20,1]);
 b.resource={waterBounds:[-1,0,-2,1,0,2]};b.vertexCount=6;e.prepareRanges(b);
 const r=b.waterRanges[0];assert.deepEqual(Array.from(r.slice(2,5)),[10,-3,20]);
 assert.ok(Math.abs(r[5]-6.05)<1e-8&&Math.abs(r[6]-.05)<1e-8&&Math.abs(r[7]-2.05)<1e-8);
 assert.equal(b.worldRanges,undefined);
});
test('cropped reflection frustum retains every pixel within the scissor and clips outside geometry',()=>{
 const ctx=vm.createContext({YY:{}});vm.runInContext(fs.readFileSync('app/src/math.js','utf8'),ctx);vm.runInContext(fs.readFileSync('app/src/engine.js','utf8'),ctx);
 const engine=Object.create(ctx.YY.Engine.prototype);engine.state={};engine.reflectTarget={w:100,h:100};
 const rect=[30,20,40,30],planes=engine.reflectionPlanes(vp,rect),visible=(x,y,z)=>ctx.YY.M.sphereVisible(planes,[x,y,z],0);
 for(let x=-.4;x<=.4;x+=.02)for(let y=-.6;y<=0;y+=.02)assert.ok(visible(x,y,0));
 assert.equal(visible(.8,0,0),false);assert.equal(visible(0,.7,0),false);assert.equal(visible(0,-.3,2),false);
 assert.deepEqual(Array.from(vp),[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
 engine.state.reflectionFrustum=false;assert.equal(ctx.YY.M.sphereVisible(engine.reflectionPlanes(vp,rect),[.8,0,0],0),true);
});
test('off-centre perspective crop preserves scissor-interior points across depth',()=>{
 const ctx=vm.createContext({YY:{}});vm.runInContext(fs.readFileSync('app/src/math.js','utf8'),ctx);vm.runInContext(fs.readFileSync('app/src/engine.js','utf8'),ctx);
 const {M}=ctx.YY,engine=Object.create(ctx.YY.Engine.prototype);engine.state={};engine.reflectTarget={w:896,h:620};
 const projection=M.perspective(.8,896/620,.15,6500);projection[8]=.22;projection[9]=-.34;
 const matrix=M.multiply(projection,M.lookAt([300,-160,440],[20,0,-100],[0,-1,0])),inverse=M.inverse(matrix),planes=engine.reflectionPlanes(matrix,[110,90,510,310]);
 for(const u of [110/896,.4,620/896])for(const v of [90/620,.4,400/620])for(const depth of [-.9,0,.9,.999]){
  const q=[u*2-1,v*2-1,depth,1],world=[0,1,2,3].map(i=>q.reduce((s,a,j)=>s+a*inverse[j*4+i],0));
  assert.ok(M.sphereVisible(planes,world.slice(0,3).map(a=>a/world[3]),.0001));
 }
});

const model=vm.createContext({YY:{}});
const engineText=fs.readFileSync('app/src/engine.js','utf8');
vm.runInContext(engineText.replace('Y.Engine=Engine;','Y.TestCoverage=ReflectionCoverage;Y.Engine=Engine;'),model);
const coverage=model.YY.TestCoverage;
function planeWater(x,z){
 const b=bucket(),m=b.data;m[0]=m[5]=m[10]=m[15]=1;m[12]=x;m[14]=z;
 b.resource={reflectionFootprint:{y:0,polygon:[[-5,-5],[5,-5],[5,5],[-5,5]]},waterPatches:[[-5,-5,5,5]]};
 return b;
}
function horizontalCamera(){
 const m=vp.slice();m[0]=.01;m[5]=0;m[9]=.01;m[6]=1;m[10]=0;return m;
}
const canvas={width:1440,height:1000},target={w:896,h:620};
test('a stepped garden keeps every water sample and filter tap inside the marked reflection region',()=>{
 const pool=planeWater(34,-17),matrix=pool.data,mirror=horizontalCamera();
 mirror[4]=.0009;mirror[5]=.0017;
 pool.resource={waterLocalBox:[0,.7,0,3,.42,6]};pool.waterMaterial=true;pool.uniformId=matrix[21]=286;
 const lake=planeWater(-32,8),visible={items:[{b:pool},{b:lake}],drawItems:[{b:pool},{b:lake}],water:[pool,lake]};
 const window=()=>coverage.gardenWindow(visible,mirror,target,{},286),initial=window();
 assert.equal(initial.bucket,pool);
 const mask=coverage.build(visible,mirror,mirror,canvas,target,{}, {},initial);
 assert.ok(mask&&mask.occupied<coverage.columns*coverage.rows/2);
 for(const u of [initial.uv[0],initial.uv[2]])for(const v of [initial.uv[1],initial.uv[3]]){
  for(const dx of [-1,1])for(const dy of [-1,1]){
   const x=(u+dx/target.w-.5)*200,z=(v+dy/target.h-.5)*200;
   assert.equal(coverage.misses(mask,mirror,[x,0,z,0,0,0],new Float64Array(4)),false);
  }
 }
 for(const x of [-3,3])for(const y of [-.42,.42])for(const z of [-6,6]){
  const height=.7+y;
  const u=((matrix[12]+x)*mirror[0]+height*mirror[4])*.5+.5;
  const v=((matrix[14]+z)*mirror[9]+height*mirror[5])*.5+.5;
  assert.ok(u-.003>=initial.uv[0]&&u+.003<=initial.uv[2]&&v-.003>=initial.uv[1]&&v+.003<=initial.uv[3]);
 }
 matrix[12]+=23;assert.ok(window().uv[0]>initial.uv[0]+.1);
 for(const state of [{reflectionCoverage:false},{specializedWater:false},{explode:1},{isolate:286}])
  assert.equal(coverage.gardenWindow(visible,mirror,target,state,286),null);
 visible.drawItems[0].combinedBuckets=true;assert.equal(window(),null);delete visible.drawItems[0].combinedBuckets;
 visible.water.push(pool);assert.equal(window(),null);visible.water.pop();
 matrix[22]=1;assert.equal(window(),null);matrix[22]=0;
 const crossing=mirror.slice();crossing[3]=1;crossing[15]=-matrix[12];
 assert.equal(coverage.gardenWindow(visible,crossing,target,{},286),null);
 assert.equal(coverage.build(visible,mirror,mirror,canvas,target,{}, {}),null);
});
function hardwareMask(water,main=horizontalCamera(),mirror=main,store={},state={}){
 const visible={items:water.map(b=>({b})),water};
 return coverage.build(visible,main,mirror,canvas,target,state,store);
}
test('a later flat pool without a baked hull preserves the lake mask and every pool sample',()=>{
 const lake=planeWater(-55,18),pool=planeWater(51,-27),camera=horizontalCamera();
 pool.waterMaterial=true;pool.data[20]=4;pool.data[0]=0;pool.data[2]=-2;pool.data[8]=1.5;pool.data[10]=0;
 const vertices=new Float32Array([[-3.02,-2.94],[3.02,-2.94],[3.02,2.94],[-3.02,2.94]]
  .flatMap(([x,z])=>[x,.603,z,0,1,0,x,z]));
 const xs=vertices[8],zs=vertices[18],polygon=[[-xs,-zs],[xs,-zs],[xs,zs],[-xs,zs]];
 pool.resource={reflectionFootprint:{y:vertices[1],polygon},waterPatches:[[-xs,-zs,xs,zs]]};
 const visible={items:[{b:lake},{b:pool}],water:[lake,pool]},store={};
 const mask=()=>coverage.build(visible,camera,camera,canvas,target,{},store);
 const expected=mask();assert.ok(expected&&expected.occupied<coverage.columns*coverage.rows/2);
 const expectedField=Array.from(expected.table);
 pool.resource={};e.measureWaterMesh(pool.resource,vertices);
 assert.deepEqual(Array.from(mask().table),expectedField);assert.equal(mask(),mask());
 // Vertex republication with the same transform must move the reflected footprint.
 const shifted=vertices.slice();for(let i=0;i<shifted.length;i+=8)shifted[i+2]-=25;
 e.measureWaterMesh(pool.resource,shifted);assert.notDeepEqual(Array.from(mask().table),expectedField);
 shifted[1]+=.001;e.measureWaterMesh(pool.resource,shifted);assert.equal(mask(),null);
 e.measureWaterMesh(pool.resource,vertices);
 pool.data[1]=.01;assert.equal(mask(),null);pool.data[1]=0;
 pool.data[22]=1;assert.equal(mask(),null);pool.data[22]=0;
 pool.data[20]=8;assert.equal(mask(),null);pool.data[20]=4;
 pool.waterMaterial=false;assert.equal(mask(),null);
});
test('disjoint water samples, ripple offsets and bilinear neighbours survive an off-axis reflection',()=>{
 const b=planeWater(-52,8),c=planeWater(54,-17),main=horizontalCamera(),mirror=main.slice();
 main[3]=.001;main[7]=.001;mirror[11]=-.001;mirror[12]=.18;mirror[13]=-.11;
 const mask=hardwareMask([b,c],main,mirror);assert.ok(mask&&mask.occupied>0&&mask.occupied<coverage.columns*coverage.rows/2);
 for(const body of [b,c])for(let i=0;i<65;i++){
  const x=body.data[12]+5*Math.sin(i*.87),z=body.data[14]+5*Math.cos(i*.69),w=1+mirror[11]*z;
  for(const side of [-1,1]){
   // Map the most distant bilinear tap back into an orthographic target.
   const clipX=(mirror[0]*x+mirror[12])/w+side*(.006+2/target.w);
   const clipY=(mirror[9]*z+mirror[13])/w-side*(.006+2/target.h);
   assert.equal(coverage.misses(mask,horizontalCamera(),[clipX*100,0,clipY*100,0,0,0],new Float64Array(4)),false);
  }
 }
 assert.equal(coverage.misses(mask,mirror,[0,0,0,1,1,1],new Float64Array(4)),true);
 // Every depth-clear pixel belongs exclusively to unoccupied mask cells.
 const raster=coverage.rasterWindow(mask,[11,13,850,590],target);
 assert.ok(raster.rect[2]<850&&raster.holes.length>0);
 for(const [x,y,width,height] of raster.holes)for(let j=y;j<y+height;j++)for(let i=x;i<x+width;i++){
  const col=Math.floor((i+.5)/target.w*coverage.columns),row=Math.floor((j+.5)/target.h*coverage.rows);
  const a=row*(coverage.columns+1)+col,t=mask.table,stride=coverage.columns+1;
  assert.equal(t[a+stride+1]-t[a+stride]-t[a+1]+t[a],0);
 }
});

test('merged and partially visible mesh runs follow the matrices actually submitted in order',()=>{
 const camera=horizontalCamera(),mask=hardwareMask([planeWater(52,0)],camera,camera);
 const stream={data:new Float32Array(7*28),used:7*28},rect=new Float64Array(4);
 for(const [n,x] of [-42,52,-60,51,53,-64,52].entries()){
  stream.data.set([.9,0,.3,0,0,1,0,0,-.3,0,.9,0,x,2,0,1],28*n);
 }
 const mesh={waterLocalBox:[0,0,0,1,1,1]},item={b:{resource:mesh},record:{offset:28,count:5}};
 const use=()=>coverage.submittedRuns(mask,camera,item,stream,rect);
 assert.deepEqual(Array.from(use().kept,r=>Array.from(r)),[[0,1],[2,2]]);
 assert.equal(use().removed,2);
 item.record.offset=56;
 assert.deepEqual(Array.from(use().kept,r=>Array.from(r)),[[1,2],[4,1]]);
 mesh.waterLocalBox=[0,0,0,300,1,1];assert.equal(use(),null);
 mesh.waterLocalBox=[0,0,0,1,1,1];
 stream.data=stream.data.slice();stream.data[2*28+22]=1;assert.equal(use(),null);
 stream.data[2*28+22]=0;stream.data=stream.data.slice();stream.data[2*28+3]=NaN;assert.equal(use(),null);
 item.record.count=9;assert.equal(use(),null);
});

test('a water culling box encloses the displaced root rings and the sunk trunk collar',()=>{
 const b=planeWater(0,0),v=new Float32Array([0,1,0,0,1,0,16.75,1.25,1,2,1,0,1,0,1,2]);
 b.resource={};e.measureWaterMesh(b.resource,v);
 b.spatial=new Float32Array([0,1,0,5,0]);b.data[20]=6;b.data[19]=-64;
 b.data[24]=-1.2;b.data[25]=-.8;b.data[27]=8192*425+4096+350;
 const box=coverage.staticBounds(b),collarY=1+.75*b.data[24]+1.25*b.data[25]-.425;
 assert.ok(box[1]-box[4]<=collarY&&box[1]+box[4]>=2+.350);
 // Replacing the vertex buffer also replaces the interpolation weights.
 v[7]=3;e.measureWaterMesh(b.resource,v);const next=coverage.staticBounds(b);
 assert.ok(next[1]-next[4]<box[1]-box[4]-1);
});
test('mixed, moving, non-planar, degenerate and tiny viewport cases keep the original draws',()=>{
 const b=planeWater(0,0),main=horizontalCamera(),visible={items:[{b}],water:[b]};
 for(const state of [{isolate:1},{explode:1},{reflectionCoverage:false}])assert.equal(hardwareMask([b],main,main,{},state),null);
 assert.equal(coverage.build(visible,main,main,{width:4,height:2},target,{},{}),null);
 assert.equal(hardwareMask([b],new Array(16).fill(0),main),null);
 b.data[22]=1;assert.equal(hardwareMask([b]),null);b.data[22]=0;
 b.data[1]=.1;assert.equal(hardwareMask([b]),null);b.data[1]=0;
 b.uniformMaterial=null;assert.equal(hardwareMask([b]),null);
});
test('water cells accept either publication order and preserve open space between actual triangles',()=>{
 const vertices=new Float32Array(6*8),xz=[[-65,-6],[-55,-6],[-60,7],[56,-4],[66,-4],[61,7]];
 xz.forEach(([x,z],i)=>{vertices[i*8]=x;vertices[i*8+2]=z;});
 const indices=new Uint16Array([0,1,2,3,4,5]);
 for(const indexFirst of [true,false]){
  const m={waterBounds:true,page208:true,originalIndexed208:true,reflectionFootprint:{y:0}};
  const publish=index=>coverage.publish(m,index?null:vertices,index?indices:null);
  publish(indexFirst);assert.equal(m.waterPatches,null);publish(!indexFirst);
  assert.ok(m.waterPatches.length);
  assert.ok(m.waterPatches.every(rect=>rect[2]<0||rect[0]>0));
  const old=m.waterPatches;coverage.publish(m,null,new Uint16Array([0,1,2]));assert.notEqual(m.waterPatches,old);
 }
});
test('cache keys include the source transform and target size; partial ranges retain their original indices',()=>{
 const b=planeWater(-52,0),m=horizontalCamera(),v={items:[{b}],water:[b]},store={};
 const build=t=>coverage.build(v,m,m,canvas,t,{},store),a=build(target);
 assert.equal(build(target),a);assert.notEqual(build({w:512,h:512}),a);
 b.data[12]=52;const mask=build(target);assert.equal(coverage.misses(mask,m,[52,0,0,1,1,1],new Float64Array(4)),false);
 const spans={vertexCount:9000,worldRanges:[[0,6000,-52,0,0,1,1,1],[6000,3000,52,0,0,1,1,1]]};
 const use=coverage.ranges(mask,m,spans,[[1500,6000]],new Float64Array(4));
 assert.equal(use.removed,4500);assert.deepEqual(Array.from(use.kept,r=>Array.from(r)),[[6000,1500]]);
 spans.worldRanges[0][1]=3000;assert.equal(coverage.ranges(mask,m,spans,[[1500,6000]],new Float64Array(4)),null);
});

test('only certified static geometry is rejected at the water plane or outside the camera',()=>{
 const planes=[[1,0,0,5]];
 let selected=0;
 const runtime=vm.createContext({YY:{M:{frustum:()=>planes},Visibility:{
  select(){selected++;return {count:0,culled:0};}
 }}});
 vm.runInContext(fs.readFileSync('app/src/engine.js','utf8'),runtime);
 const engine=Object.assign(Object.create(runtime.YY.Engine.prototype),{
  reflectionPlanes:()=>planes,groupDraws:()=>({})
 });
 function reachesSelector({slot=3,x=0,y=0,animate=0,explode=0,alternative=false,box=true}={}){
  const data=new Float32Array(28);
  data.set([1,0,0,0,0,1,0,0,0,0,1,0,x,y,0,1]);data[22]=animate;
  const b={data,count:1,spatial:new Float32Array([x,y,0,999,0]),resource:{waterLocalBox:box?[0,0,0,1,.01,1]:null},lodViews:alternative?[{}]:null};
  engine.buckets=new Map([['pavement',b]]);engine.qualityPreset=alternative?'medium':'high';
  selected=0;
  engine.buildVisiblePlan({vp,slot,waterLevel:.5,state:{bucketSpatialIndex:false,explode},reflection:{}},{},true).next();
  return selected!==0;
 }
 assert.equal(reachesSelector(),false);
 assert.equal(reachesSelector({slot:2}),false);
 assert.equal(reachesSelector({y:.37}),true); // The padded box straddles the clip plane.
 assert.equal(reachesSelector({slot:0}),true);
 assert.equal(reachesSelector({slot:0,x:-9,y:3}),false);
 assert.equal(reachesSelector({slot:0,x:-5.9,y:3}),true);
 for(const uncertain of [{animate:1},{explode:1},{alternative:true},{box:false}])assert.equal(reachesSelector(uncertain),true);
});

test('landmark occlusion requires a drawn opaque face between the eye and the entire static draw',()=>{
 const c=vm.createContext({YY:{},Float32Array});
 for(const f of ['math','geometry','roof-courses'])vm.runInContext(fs.readFileSync('app/src/'+f+'.js','utf8'),c);
 const Y=c.YY,M=Y.M;
 Y.Visibility={select(b,planes,eye,focal,state,stream){
  const start=stream.used;stream.data.set(b.data,start);stream.used+=b.data.length;
  return {count:b.count,culled:0};
 }};
 vm.runInContext(fs.readFileSync('app/src/engine.js','utf8'),c);
 function run({x=0,material=18,owner=195,changedMesh=false,wallRange=null,explode=0,slot=0,enabled=true,skip=false}={}){
  const eye=[0,4,12],vp=M.multiply(M.perspective(.95,1,.2,900),M.lookAt(eye,[0,4,-20]));
  function bucket(at,scale,mat,id,vertices){
   const data=new Float32Array(28);data.set(M.transform(at,scale));data[20]=mat;data[21]=id;
   return {uniformMaterial:mat,uniformId:id,primaryOpaque:true,count:1,data,spatial:new Float32Array([...at,16,1]),
    vertexCount:vertices,resource:{vertexCount:vertices,waterLocalBox:[0,0,0,.5,.5,.5]}};
  }
  const wall=bucket([0,4,0],[11,11,.5],material,owner,36),roof=bucket([x,4,-20],[2,2,2],25,345,18000);
  wall.landmarkWallOwner=195;wall.resource.roofVertices=new Float32Array(Y.Geo.box().v);
  if(changedMesh)wall.resource.roofVertices[0]+=.03;
  const engine=Object.assign(Object.create(Y.Engine.prototype),{qualityPreset:'high',buckets:new Map([['wall',wall],['roof',roof]]),
   visibleRanges:b=>b===wall?wallRange:null,groupDraws:()=>({}),instanceCache(b,s,n,stream){return {offset:stream.used-28*n,count:n};}});
  const context={vp,slot,waterLevel:0,lodEye:eye,focal:200,hidden:skip?new Set(['wall']):null,
   state:{bucketSpatialIndex:false,compactGroupPlanes:false,explode,isolate:0,landmarkOcclusion:enabled}};
  const plan=engine.buildVisiblePlan(context,{data:new Float32Array(56),used:0},true).next().value;
  return [plan.items.some(i=>i.b===roof),plan.landmarkHidden];
 }
 assert.deepEqual(run(),[false,6000]);
 for(const options of [{x:15.5},{owner:196},{material:44},{changedMesh:true},{wallRange:[[0,12]]},
  {enabled:false},{skip:true},{slot:2},{explode:1}])assert.deepEqual(run(options),[true,0]);
});

test('submitted crown bounds enclose the full wind orbit in world space for every instance',()=>{
 const data=new Float32Array(3*28),local=[0,1,-2,2,3,1],stream={data,used:data.length};
 for(let i=0;i<3;i++){
  data.set([0,0,-2,0,0,.5,0,0,3,0,0,0,30+i,5,-20,1],i*28);
  data[i*28+20]=45+i%2;data[i*28+22]=1;
 }
 const item={b:{resource:{waterLocalBox:local}},record:{offset:28,count:2}};
 assert.equal(coverage.submittedBounds(item,stream),null);
 const measured=coverage.submittedBounds(item,stream,true);
 for(const [i,part] of measured.blocks.entries()){
  const box=part.bounds;
  for(const x of [-2,2])for(const y of [-2,4])for(const z of [-3,-1])for(const phase of [-1,1]){
   const tip=Math.max(0,y+.5),p=[31+i+3*z+phase*.4*tip,5+.5*y,-20-2*x-phase*.25*tip];
   assert.ok(p.every((v,k)=>v>=box[k]-box[k+3]&&v<=box[k]+box[k+3]));
  }
 }
 stream.data=data.slice();stream.data[2*28+22]=5;
 assert.equal(coverage.submittedBounds(item,stream,true),null);
});

test('baked water bounds require a verified vertex range and preserve wall and roof publication',()=>{
 const hash='ab'.repeat(32),v=new Float32Array(new ArrayBuffer(96),32,16);
 v.set([-2,-0,3,0,0,0,16.25,-3,4,+0,-1,0,0,0,1,0]);
 const measured={},box=c.YY.Engine.reflectionMeshBounds(v,measured);
 const hint=[hash,v.byteOffset,v.length,...box,measured.rootWeight];
 const resource={buffer:{offset:v.byteOffset,length:v.length},uniqueVertexCount:2,bakedWaterBounds:hint,roofSource:true,courtWall:true};
 let published=0;const engine=Object.assign(Object.create(c.YY.Engine.prototype),{occluderPublished(){published++;}});
 assert.equal(resource.waterLocalBox,undefined);
 engine.measureWaterMesh(resource,v,hash);
 assert.deepEqual(Array.from(resource.waterLocalBox),Array.from(box));assert.equal(resource.rootWeight,3.25);
 assert.notEqual(resource.wallVertices.buffer,v.buffer);assert.notEqual(resource.roofVertices.buffer,v.buffer);
 assert.deepEqual(resource.wallVertices,v);assert.deepEqual(resource.roofVertices,v);assert.equal(published,2);
 // Direct republication can replace the geometry, even at the same byte offset and length.
 v[0]=-18;v[7]=-5;
 const changed={},expected=c.YY.Engine.reflectionMeshBounds(v,changed),missing=hint.slice();delete missing[4];
 for(const [certificate,digest] of [[hint,undefined],[hint,'cd'.repeat(32)],[null,hash],
  [hint.map((x,i)=>i===1?0:x),hash],[hint.map((x,i)=>i===2?24:x),hash],
  [hint.map((x,i)=>i===3?NaN:x),hash],[hint.map((x,i)=>i===4?null:x),hash],
  [hint.map((x,i)=>i===6?-1:x),hash],[hint.map((x,i)=>i===9?0:x),hash],
  [missing,hash]]){
  resource.bakedWaterBounds=certificate;engine.measureWaterMesh(resource,v,digest);
  assert.deepEqual(Array.from(resource.waterLocalBox),Array.from(expected));assert.equal(resource.rootWeight,5.25);
  assert.deepEqual(resource.wallVertices,v);assert.deepEqual(resource.roofVertices,v);
 }
});

test('fine water patches enclose both banks and leave a narrow dry channel open',()=>{
 const positions=[],indices=[];
 function water(x0,x1,z0,z1){
  const first=positions.length/2;
  positions.push(x0,z0,x1,z0,x1,z1,x0,z1);
  indices.push(first,first+1,first+2,first,first+2,first+3);
 }
 water(0,34,0,147);water(55,141,0,147);
 const patches=coverage.patches(new Float32Array(positions),new Uint16Array(indices));
 const covers=(x,z)=>patches.some(([a,b,c,d])=>x>=a&&x<=c&&z>=b&&z<=d);
 for(const x of [0,13,34,55,121,141])for(const z of [0,35,66,100,147])assert.ok(covers(x,z));
 for(const z of [2,19,65,95,145])assert.ok(!covers(44,z));
 assert.ok(patches.length<30,'broad water is represented by merged rectangles');
 for(let i=0;i<patches.length;i++)for(const p of patches.slice(i+1)){
  const q=patches[i];assert.ok(p[2]<=q[0]||p[0]>=q[2]||p[3]<=q[1]||p[1]>=q[3]);
 }
});
