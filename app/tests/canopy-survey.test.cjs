const {test}=require('node:test');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=path.resolve(__dirname,'..'),ctx=vm.createContext({YY:{},Float32Array,Map,Set});
vm.runInContext(fs.readFileSync(path.join(app,'src/canopy-survey.js'),'utf8'),ctx);
const api=ctx.YY.CanopySurvey;
const originals=[{id:81,point:[3,4],height:8,crownRadius:4,trunkRadius:.2,type:'broad'}];
const survey={heights:[[81,48]],crowns:[[81,18,12,64]]};
const elevation=(x,z)=>x===18&&z===12?3:0;
const plan=api.layout(survey,originals,elevation);
test('height fits and new groups preserve the complete template transform, tree IDs and conservative wind bounds',()=>{
 const data=new Float32Array(28);data[0]=data[5]=data[10]=8;data[15]=1;data.set([3,0,4],12);data.set([.23,.54,.18,1,45,81,1,0,0,0,1,1],16);
 const bounds=Float32Array.of(3,4,4,7.2,8);
 assert.equal(api.fitBucket(plan,'building',data,bounds),null);
 const result=api.fitBucket(plan,'tree46-broad-3-light',data,bounds);
 assert.equal(result.count,2);assert.deepEqual([...result.data.slice(12,16)],[3,0,4,1]);assert.deepEqual([...result.data.slice(40,44)],[18,3,12,1]);
 assert.equal(result.data[0],12);assert.equal(result.data[28],16);assert.equal(result.data[49],850000);
 const expected=new Float32Array(data);expected[21]=850000;
 assert.deepEqual([...result.data.slice(44,56)],[...expected.slice(16)]);
 assert.deepEqual([...result.spatial.slice(5,8)],[18,11,12]);assert.ok(result.spatial[8]>=13.2);assert.equal(result.spatial[9],16);
 assert.equal(data[0],8);assert.equal(originals[0].height,8);assert.equal(plan.trees[1].crownRadius,8);
});
test('procedural fallback fits once before publishing and restores upload after a failure',()=>{
 ctx.YY.Landscape42={elevation};api.survey=survey;
 const engine={calls:0,upload(){this.calls++;assert.equal(this.canopyPlan.trees.length,2)}};
 const originalUpload=engine.upload;
 const result=api.buildFallback(engine,e=>{e.upload();return {trees:originals,treeCount:1}});
 assert.equal(engine.calls,1);assert.equal(result.treeCount,2);assert.equal(engine.upload,originalUpload);assert.equal('canopyPlan' in engine,false);
 assert.throws(()=>api.buildFallback(engine,()=>{throw Error('cancelled')}),/cancelled/);assert.equal(engine.upload,originalUpload);
});
test('baked overlay rejects another source or bucket and applies to its own manifest once',()=>{
 const base={sourceHash:'base',chunks:[{}],buckets:[{key:'tree',mesh:2}],campus:{trees:originals},stats:{instances:42,triangles:100},packedStats:{compressedBytes:10}};
 const ext={parent:'base',sourceHash:'grove',chunkIndex:1,chunk:{bytes:8},instances:3,triangles:22,buckets:[[0,{key:'tree',count:2}]]};
 const applied=api.applyPackage(base,ext,survey,elevation);
 assert.equal(applied.chunks.length,2);assert.equal(applied.buckets[0].mesh,2);assert.equal(applied.campus.treeCount,2);
 assert.equal(applied.stats.instances,45);assert.equal(applied.stats.triangles,122);assert.equal(applied.packedStats.compressedBytes,18);
 assert.equal(api.applyPackage(applied,ext,survey,elevation),applied);
 assert.throws(()=>api.applyPackage(base,{...ext,parent:'another'},survey,elevation),/does not match/);
 assert.throws(()=>api.applyPackage(base,{...ext,buckets:[[0,{key:'roof'}]]},survey,elevation),/bucket mismatch/);
});
test('lake bookmark reconstructs a north-bank path eye near the surface with an unobstructed water crossing',()=>{
 const src=fs.readFileSync(path.join(app,'src/app-v29.js'),'utf8');
 const pose=vm.runInNewContext(src.slice(src.indexOf('function bankView('),src.indexOf('function openScenicView('))+'scenicViews.lake');
 const {target,distance,elevation,yaw,fov}=pose,eye=[target[0]+Math.sin(yaw)*Math.cos(elevation)*distance,target[1]+Math.sin(elevation)*distance,target[2]+Math.cos(yaw)*Math.cos(elevation)*distance];
 const d=JSON.parse(fs.readFileSync(path.join(app,'data/campus.json'))),pathLine=d.features.find(f=>f.properties.pickId===114).geometry.coordinates;
 const distanceTo=(a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.min(1,Math.max(0,((eye[0]-a[0])*dx+(eye[2]-a[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(eye[0]-a[0]-t*dx,eye[2]-a[1]-t*dz)};
 assert.ok(Math.min(...pathLine.slice(1).map((b,i)=>distanceTo(pathLine[i],b)))<.1);
 assert.ok(eye[1]>=1.65&&eye[1]<=2.3);assert.ok(fov>.45&&fov<.65);assert.ok(elevation<0);
});

test('the western island shoulder uses one local eight-metre crown clear of the shore path',()=>{
 const survey=JSON.parse(fs.readFileSync(path.join(app,'data/campus-canopy.json'),'utf8'));
 const target=[-89.5924,-168.1319];
 const nearby=survey.crowns.filter(([,x,z])=>Math.hypot(x-target[0],z-target[1])<4);
 assert.deepEqual(nearby,[[800017,-89,-167,32]]);
 // Survey IDs are positional. The new island crown follows the retained grove.
 assert.deepEqual(survey.crowns[544],[800001,-53,-174,48]);
 assert.equal(survey.crowns.indexOf(nearby[0]),545);
 const [,x,z]=nearby[0];
 const campus=JSON.parse(fs.readFileSync(path.join(app,'data/campus.json'),'utf8'));
 const pathFeature=campus.features.find(f=>f.properties.id==='way/304218700');
 const points=pathFeature.geometry.coordinates;
 let edgeDistance=Infinity;
 for(let i=1;i<points.length;i++){
  const [ax,az]=points[i-1],[bx,bz]=points[i],dx=bx-ax,dz=bz-az;
  const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)));
  edgeDistance=Math.min(edgeDistance,Math.hypot(x-ax-t*dx,z-az-t*dz)-Math.max(1.5,pathFeature.properties.width/2));
 }
 assert.ok(edgeDistance>2.7);
});

test('the Four courtyard crown crosses the high western sightline and keeps its roots off the paved axis',()=>{
 const data=JSON.parse(fs.readFileSync(path.join(app,'data/campus.json')));
 const survey=JSON.parse(fs.readFileSync(path.join(app,'data/campus-canopy.json')));
 const near=survey.crowns.filter(([,x,z])=>x>-124&&x< -100&&z>224&&z<239);
 assert.equal(near.length,1);
 const [template,x,z,quarters]=near[0],h=quarters/4;
 assert.equal(template,800747);
 assert.equal(850000+survey.crowns.indexOf(near[0]),850546);
 assert(x>=-115&&x<=-110&&z>=226&&z<=231);
 assert.equal(h,7);
 const c=vm.createContext({YY:{Builder:function(){}},Float32Array});
 for(const n of ['math','geometry','trees-v46','footprints'])
  vm.runInContext(fs.readFileSync(path.join(app,'src',n+'.js'),'utf8'),c);
 const {Trees46:T,M,Footprints:F}=c.YY;
 const stem=T.geometry('spreading',template%6),angle=M.rng(T.seedOf(template))()*Math.PI*2;
 const m=M.transform([x,3.18,z],[h,h,h],angle);
 const pathFeature=data.features.find(f=>f.properties.id==='way/1192032414');
 assert.equal(pathFeature.properties.width,2);
 const line=pathFeature.geometry.coordinates,edgeClearance=p=>Math.min(...line.slice(1).map((b,i)=>F.distSegment(p,line[i],b)))-pathFeature.properties.width/2;
 assert(edgeClearance([x,z])>1.6);
 for(let i=0;i<stem.wood.v.length;i+=8){
  const v=stem.wood.v;if(v[i+1]*h>2.3)continue;
  const [xx,,zz]=M.apply(m,[v[i],v[i+1],v[i+2],1]);
  assert(edgeClearance([xx,zz])>1);
 }
 // Project both high-detail leaf meshes onto the central clear opening. The
 // registered visitor sees foliage above the red doors and none over the sill.
 let upper=0;
 for(const g of [stem.light,stem.shade]){
  for(let i=0;i<g.v.length;i+=8){
   const [xx,yy,zz]=M.apply(m,[g.v[i],g.v[i+1],g.v[i+2],1]);
   const k=(-124.941+131.12)/(xx+131.12);
   const lateral=231.94+k*(zz-231.94)-231.910,vertical=4.897+k*(yy-4.897)-3.18;
   if(Math.abs(lateral)>.60)continue;
   assert(vertical>1.95);
   if(vertical>2.35&&vertical<2.96)upper++;
  }
 }
 assert(upper>100);
});
test('Changchun adds one recorded west-verge tree after the existing rows',()=>{
 const source=JSON.parse(fs.readFileSync(path.join(app,'data/changchun-dining-tree.json'),'utf8'));
 const row=source.trees[0],template={id:row.template,point:[0,0],height:7,crownRadius:4,trunkRadius:.189,type:'spreading'};
 const layout=api.layout({heights:[],crowns:[],changchun:source},[template],()=>.015);
 assert.equal(layout.trees.length,2);
 const tree=layout.trees[1];assert.equal(tree.id,871000);assert.equal(tree.zone,'changchun-observed');
 assert.equal(tree.species,null);assert.equal(tree.rootUncertaintyM,3);assert.equal(tree.crownRadius,2.65);
 // Double-check the fitted collar stays outside the 2.4 m wide public footpath.
 const [x,z]=tree.point,dx=5.423,dz=37.307;
 const distance=Math.abs(dx*(z+85.130)-dz*(x+560.531))/Math.hypot(dx,dz);
 assert.ok(distance-1.2-tree.trunkRadius>.8);
 const data=new Float32Array(28);for(const i of [0,5,10])data[i]=7;data[15]=1;data[21]=template.id;
 const spatial=Float32Array.from([0,4,0,7,3]);
 for(const label of ['wood','shade','light']){
  const moved=api.fitBucket(layout,'tree46-spreading-1-'+label,data,spatial);
  assert.deepEqual(Array.from(moved.data.subarray(0,28)),Array.from(data));
  assert.equal(moved.data[49],tree.id);assert.equal(moved.data[28],5);
  assert.ok(Math.abs(moved.data[40]-x)<.0001&&Math.abs(moved.data[42]-z)<.0001);
 }
});

test('the northwest Heren verge gains one supported crown in the existing broadleaf bucket',()=>{
 const load=name=>JSON.parse(fs.readFileSync(path.join(app,name),'utf8'));
 const original=load('assets/runtime-v46/scene/manifest.json').campus.trees;
 const input={...load('data/campus-canopy.json'),weixiu:load('data/weixiu-canopy.json'),
  changchun:load('data/changchun-dining-tree.json')};
 const prior=api.layout(input,original,()=>0);
 const observation=load('data/academic-yard-tree.json');
 const next=api.layout({...input,academicYard:observation},original,()=>0);
 assert.equal(next.trees.length,prior.trees.length+1);
 assert.deepEqual(next.trees.slice(0,-1),prior.trees);
 const tree=next.trees.at(-1);
 assert.equal(tree.id,871001);assert.equal(tree.type,'broad');assert.equal(tree.species,null);
 assert.deepEqual(Array.from(tree.point),[38.5,556.5]);assert.equal(tree.height,10);
 assert.equal(tree.rootUncertaintyM,3);assert.equal(tree.zone,'heren-west-verge');
 const nearestCrown=Math.min(...prior.trees.map(t=>Math.hypot(t.point[0]-tree.point[0],t.point[1]-tree.point[1])-(t.crownRadius??t.height*.5)));
 assert(nearestCrown>30);
 const template=original.find(t=>t.id===815158),row=new Float32Array(28),bounds=new Float32Array(5);
 row[0]=row[5]=row[10]=template.height;row[15]=1;row[21]=template.id;
 for(const part of ['wood','shade','light']){
  const key='tree46-broad-4-'+part,before=api.fitBucket(prior,key,row,bounds),after=api.fitBucket(next,key,row,bounds);
  const count=before?.count??1;
  assert.equal(after.count,count+1);
  assert.deepEqual(after.data.slice(0,count*28),before?.data??row);
  assert.deepEqual(after.spatial.slice(0,count*5),before?.spatial??bounds);
  assert.deepEqual(Array.from(after.data.slice(count*28+12,count*28+15)),[38.5,0,556.5]);
  assert.equal(after.data[count*28+21],871001);
 }
});

test('two southeast planting strips append independent native trees to the surveyed campus',()=>{
 const load=name=>JSON.parse(fs.readFileSync(path.join(app,name),'utf8'));
 const originals=load('assets/runtime-v46/scene/manifest.json').campus.trees;
 const input={...load('data/campus-canopy.json'),weixiu:load('data/weixiu-canopy.json'),
  changchun:load('data/changchun-dining-tree.json'),academicYard:load('data/academic-yard-tree.json')};
 const prior=api.layout(input,originals,()=>0);
 const observation=load('data/southeast-frontage-trees.json');
 const next=api.layout({...input,southeastFrontage:observation},originals,()=>0);
 assert.equal(next.trees.length,prior.trees.length+2);assert.deepEqual(next.trees.slice(0,-2),prior.trees);
 for(const [i,[id,x,z,h]] of [[871002,463,336,10],[871003,469,376,7]].entries()){
  const tree=next.trees[next.trees.length-2+i],row=observation.trees[i];
  assert.equal(tree.id,id);assert.equal(tree.type,'broad');assert.equal(tree.species,null);
  assert.deepEqual([...tree.point],[x,z]);assert.equal(tree.height,h);assert.equal(tree.crownRadius,h/2);
  assert.equal(tree.rootUncertaintyM,3);
  assert.deepEqual([...tree.rootEvidence],['street2023','canopy2019','orthophoto']);
  const priorDistance=Math.min(...prior.trees.map(t=>Math.hypot(t.point[0]-x,t.point[1]-z)-(t.crownRadius??t.height*.5)));
  assert.ok(priorDistance>25);
  const donor=originals.find(t=>t.id===row.template),wood=new Float32Array(28),sphere=new Float32Array(5);
  wood[0]=wood[5]=wood[10]=donor.height;wood[15]=1;wood[21]=donor.id;
  for(const part of ['wood','shade','light']){
   const key='tree46-broad-'+(donor.id%6)+'-'+part;
   const before=api.fitBucket(prior,key,wood,sphere),after=api.fitBucket(next,key,wood,sphere);
   const count=before?.count??1;assert.equal(after.count,count+1);
   assert.deepEqual(after.data.slice(0,count*28),before?.data??wood);
   assert.deepEqual(after.spatial.slice(0,count*5),before?.spatial??sphere);
   assert.deepEqual(Array.from(after.data.slice(count*28+12,count*28+15)),[x,0,z]);
   assert.equal(after.data[count*28+21],id);
  }
 }
});

test('nine separated street crowns retain native height, narrower frontage width and foliage normals',()=>{
 const load=name=>JSON.parse(fs.readFileSync(path.join(app,name),'utf8'));
 const original=load('assets/runtime-v46/scene/manifest.json').campus.trees;
 const area=load('data/northeast-frontage-trees.json'),input={heights:[],crowns:[],northeastFrontage:area};
 const plan=api.layout(input,original,()=>0),added=plan.trees.slice(original.length);
 assert.deepEqual(Array.from(added,t=>t.id),[871004,871005,871006,871007,871008,871009,871010,871011,871012]);
 assert.deepEqual(Array.from(added,t=>t.height),[9,6,4,5,8,7,6,6,8]);
 assert.deepEqual(Array.from(added,t=>Math.round(t.crownRadius*100)),[190,160,180,180,220,200,180,165,195]);
 for(const [i,tree] of added.entries()){
  const row=area.trees[i],donor=original.find(t=>t.id===row.template);
  assert.equal(tree.species,null);assert.equal(tree.type,'upright');assert.equal(tree.rootUncertaintyM,2);
  assert.equal(tree.zone,'northeast-frontage');
  const raw=new Float32Array(28),sphere=Float32Array.from([0,5,0,9,4]);raw[0]=raw[5]=raw[10]=donor.height;
  raw[15]=1;raw[21]=donor.id;
  for(const part of ['wood','shade','light']){
   const packet=api.fitBucket(plan,'tree46-upright-'+(donor.id%6)+'-'+part,raw,sphere);
   const index=Array.from({length:packet.count},(_,j)=>j).find(j=>packet.data[j*28+21]===tree.id);
   assert.ok(index>0);
   const pose=packet.data.subarray(index*28,(index+1)*28),radial=tree.crownRadius/donor.crownRadius;
   assert.equal(pose[0],Math.fround(raw[0]*radial));assert.equal(pose[10],pose[0]);
   assert.equal(pose[5],Math.fround(raw[5]*row.height/donor.height));
   assert.equal(pose[19],part==='wood'?0:7);
   const span=Math.max(radial,row.height/donor.height);
   assert.equal(packet.spatial[index*5+3],Math.fround((sphere[3]-1.2)*span+1.201));
  }
 }
});

test('the west steps reuse the two office trees, keeping the taller southern crown and an open central axis',()=>{
 const survey=JSON.parse(fs.readFileSync(path.join(app,'data/campus-canopy.json'),'utf8'));
 const src=JSON.parse(fs.readFileSync(path.join(app,'assets/runtime-v46/scene/manifest.json'),'utf8')).campus.trees;
 const originals=src.filter(t=>t.zone==='office-photo42');
 const officePlan=api.layout({...survey,heights:[],crowns:[]},originals,()=>0);
 assert.equal(officePlan.trees.length,4);
 assert.deepEqual(officePlan.trees.slice(2),originals.slice(2));
 const [south,north]=officePlan.trees;
 assert(south.point[1]>-146.8&&north.point[1]<-146.8&&south.height>north.height);
 for(const tree of [north,south]){
  const old=originals.find(t=>t.id===tree.id),rows=new Float32Array(56),bounds=new Float32Array(10);
  rows[0]=rows[5]=rows[10]=old.height;rows[15]=1;
  rows.set([old.point[0],0,old.point[1]],12);rows.set([46,tree.id,1,0],20);
  rows.set(rows.subarray(0,28),28);rows[49]=805422;bounds.set([old.point[0],6,old.point[1],8,4]);
  bounds.set([10,11,12,13,14],5);
  for(const key of ['cyl8_1','cyl10_0.45','conifer42-needles-'+tree.id]){
   assert.equal(api.handles(key),true);
   const f=api.fitBucket(officePlan,key,rows,bounds);
   assert.equal(f.count,2);assert.deepEqual(f.data.subarray(28),rows.subarray(28));assert.deepEqual(f.spatial.subarray(5),bounds.subarray(5));
   assert.equal(f.data[21],tree.id);assert.equal(f.data[22],1);
   assert(Math.abs(f.data[12]-tree.point[0])<.0001);
   assert(Math.abs(f.data[14]-tree.point[1]-f.data[13]*tree.tipOffsetZ/tree.height)<.0001);
   if(key.startsWith('conifer42')){
    assert(Math.abs(f.data[13]+.134*f.data[5]-tree.crownBase)<.0001);
    assert(Math.abs(f.data[13]+1.057*f.data[5]-tree.height)<.0001);
   }
  }
  assert(Math.abs(tree.point[1]+146.8)-tree.trunkRadius>4);
  assert(Math.abs(tree.point[1]+146.8)-tree.crownRadius>1);
 }
});
