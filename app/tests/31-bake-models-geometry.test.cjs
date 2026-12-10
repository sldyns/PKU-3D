'use strict';
const { test, assert, fs, path, vm, crypto, zlib, ...H } = require('./helpers/vm-harness.cjs');
// === builder-data318.test.cjs ===
{ const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),path=require('path'); const src=path.join(process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),'src');
function env(protocol='https:',fail=false,incomplete=false){let requests=[];const YY={BUILDER_DATA318:[{key:'WestGateLionSource318',file:'lion.js'},{key:'Office105Dragons318',file:'office.js'}]};const document={currentScript:{src:protocol+'//example.test/site/assets/app.js'},baseURI:protocol+'//example.test/site/index.html',createElement:()=>({remove(){}}),head:{append(s){requests.push(s.src);queueMicrotask(()=>{if(fail){s.onerror();return;}if(!incomplete)YY[s.src.endsWith('lion.js')?'WestGateLionSource318':'Office105Dragons318']={exact:true};s.onload();});}}};vm.runInNewContext(fs.readFileSync(path.join(src,'builder-data318-loader.js'),'utf8'),{YY,document,URL});return {YY,requests,setFail(v){fail=v},setIncomplete(v){incomplete=v}};}
(async()=>{
for(const protocol of ['https:','file:']){const e=env(protocol);assert.equal(e.requests.length,0);const p=e.YY.loadBuilderData318();assert.equal(e.YY.loadBuilderData318(),p);await p;assert.deepEqual(e.requests,[protocol+'//example.test/site/assets/lion.js',protocol+'//example.test/site/assets/office.js']);await e.YY.loadBuilderData318();assert.equal(e.requests.length,2);}
for(const incomplete of [false,true]){const e=env('https:',!incomplete,incomplete);await assert.rejects(e.YY.loadBuilderData318());e.setFail(false);e.setIncomplete(false);await e.YY.loadBuilderData318();assert(e.YY.Office105Dragons318);}
const app=fs.readFileSync(path.join(src,'app-v29.js'),'utf8'); const match=app.match(/async function loadRenderResources\([^)]*\)\{[\s\S]*?\n\}/); assert(match,'production resource loader');const block=match[0];
for(const cached of [true,false]){let calls=[],releasePrograms;const programs=new Promise(resolve=>releasePrograms=resolve);const e=env();e.YY.SceneCache46=cached?{load:async()=>{calls.push('cache');return'cached'}}:null;e.YY.SCENE_PACKAGE46=cached?{}:null;e.YY.createMetricCampus=()=>{assert(e.YY.WestGateLionSource318&&e.YY.Office105Dragons318);calls.push('live');return'live'};const ctx={Y:e.YY};vm.createContext(ctx);vm.runInContext(block,ctx);let settled=false;const ready=ctx.loadRenderResources({loadMaterials:async()=>{},loadScan1119:async()=>{},waitForPrograms:()=>programs},()=>{}).then(value=>{settled=true;return value;});await new Promise(resolve=>setImmediate(resolve));assert.deepEqual(calls,[cached?'cache':'live']);assert.equal(settled,false,'scene construction alone cannot publish readiness');releasePrograms();assert.equal(await ready,cached?'cached':'live');assert.equal(e.requests.length,cached?0:2);await ctx.loadRenderResources({loadMaterials:async()=>{},loadScan1119:async()=>{},waitForPrograms:async()=>{}},()=>{});assert.equal(e.requests.length,cached?0:2);}
// Cache rejection preserves existing rejection policy; never silently live-builds.
const e=env();e.YY.SceneCache46={load:async()=>{throw Error('cache fail')}};e.YY.SCENE_PACKAGE46={};e.YY.createMetricCampus=()=>{throw Error('must not run')};const ctx={Y:e.YY};vm.createContext(ctx);vm.runInContext(block,ctx);await assert.rejects(ctx.loadRenderResources({loadMaterials:async()=>{},loadScan1119:async()=>{},waitForPrograms:async()=>{}},()=>{}),/cache fail/);assert.equal(e.requests.length,0);
console.log('PASS: HTTP/file URLs, no eager load, concurrent once, failure/incomplete retry, cached/live/recovery and cache rejection'); })().catch(e=>{console.error(e);process.exitCode=1}); }
// === canopy-survey.test.cjs ===
{ const app=path.resolve(__dirname,'..'),ctx=vm.createContext({YY:{},Float32Array,Map,Set}); vm.runInContext(fs.readFileSync(path.join(app,'src/canopy-survey.js'),'utf8'),ctx); const api=ctx.YY.CanopySurvey;
const originals=[{id:81,point:[3,4],height:8,crownRadius:4,trunkRadius:.2,type:'broad'}]; const survey={heights:[[81,48]],crowns:[[81,18,12,64]]}; const elevation=(x,z)=>x===18&&z===12?3:0; const plan=api.layout(survey,originals,elevation);
test('height fits and new groups preserve the complete template transform, tree IDs and conservative wind bounds',()=>{
const data=new Float32Array(28);data[0]=data[5]=data[10]=8;data[15]=1;data.set([3,0,4],12);data.set([.23,.54,.18,1,45,81,1,0,0,0,1,1],16); const bounds=Float32Array.of(3,4,4,7.2,8);
assert.equal(api.fitBucket(plan,'building',data,bounds),null); const result=api.fitBucket(plan,'tree46-broad-3-light',data,bounds);
assert.equal(result.count,2);assert.deepEqual([...result.data.slice(12,16)],[3,0,4,1]);assert.deepEqual([...result.data.slice(40,44)],[18,3,12,1]);
assert.equal(result.data[0],12);assert.equal(result.data[28],16);assert.equal(result.data[49],850000); const expected=new Float32Array(data);expected[21]=850000; assert.deepEqual([...result.data.slice(44,56)],[...expected.slice(16)]);
assert.deepEqual([...result.spatial.slice(5,8)],[18,11,12]);assert.ok(result.spatial[8]>=13.2);assert.equal(result.spatial[9],16); assert.equal(data[0],8);assert.equal(originals[0].height,8);assert.equal(plan.trees[1].crownRadius,8); });
test('procedural fallback fits once before publishing and restores upload after a failure',()=>{ ctx.YY.Landscape42={elevation};api.survey=survey; const engine={calls:0,upload(){this.calls++;assert.equal(this.canopyPlan.trees.length,2)}};
const originalUpload=engine.upload; const result=api.buildFallback(engine,e=>{e.upload();return {trees:originals,treeCount:1}});
assert.equal(engine.calls,1);assert.equal(result.treeCount,2);assert.equal(engine.upload,originalUpload);assert.equal('canopyPlan' in engine,false);
assert.throws(()=>api.buildFallback(engine,()=>{throw Error('cancelled')}),/cancelled/);assert.equal(engine.upload,originalUpload); });
test('baked overlay rejects another source or bucket and applies to its own manifest once',()=>{
const base={sourceHash:'base',chunks:[{}],buckets:[{key:'tree',mesh:2}],campus:{trees:originals},stats:{instances:42,triangles:100},packedStats:{compressedBytes:10}};
const ext={parent:'base',sourceHash:'grove',chunkIndex:1,chunk:{bytes:8},instances:3,triangles:22,buckets:[[0,{key:'tree',count:2}]]}; const applied=api.applyPackage(base,ext,survey,elevation);
assert.equal(applied.chunks.length,2);assert.equal(applied.buckets[0].mesh,2);assert.equal(applied.campus.treeCount,2);
assert.equal(applied.stats.instances,45);assert.equal(applied.stats.triangles,122);assert.equal(applied.packedStats.compressedBytes,18); assert.equal(api.applyPackage(applied,ext,survey,elevation),applied);
assert.throws(()=>api.applyPackage(base,{...ext,parent:'another'},survey,elevation),/does not match/); assert.throws(()=>api.applyPackage(base,{...ext,buckets:[[0,{key:'roof'}]]},survey,elevation),/bucket mismatch/); });
test('lake bookmark reconstructs a north-bank path eye near the surface with an unobstructed water crossing',()=>{ const src=fs.readFileSync(path.join(app,'src/app-v29.js'),'utf8');
const pose=vm.runInNewContext(src.slice(src.indexOf('function bankView('),src.indexOf('function openScenicView('))+'scenicViews.lake');
const {target,distance,elevation,yaw,fov}=pose,eye=[target[0]+Math.sin(yaw)*Math.cos(elevation)*distance,target[1]+Math.sin(elevation)*distance,target[2]+Math.cos(yaw)*Math.cos(elevation)*distance];
const d=JSON.parse(fs.readFileSync(path.join(app,'data/campus.json'))),pathLine=d.features.find(f=>f.properties.pickId===114).geometry.coordinates;
const distanceTo=(a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.min(1,Math.max(0,((eye[0]-a[0])*dx+(eye[2]-a[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(eye[0]-a[0]-t*dx,eye[2]-a[1]-t*dz)};
assert.ok(Math.min(...pathLine.slice(1).map((b,i)=>distanceTo(pathLine[i],b)))<.1); assert.ok(eye[1]>=1.65&&eye[1]<=2.3);assert.ok(fov>.45&&fov<.65);assert.ok(elevation<0); });
test('the western island shoulder uses one local eight-metre crown clear of the shore path',()=>{ const survey=JSON.parse(fs.readFileSync(path.join(app,'data/campus-canopy.json'),'utf8')); const target=[-89.5924,-168.1319];
const nearby=survey.crowns.filter(([,x,z])=>Math.hypot(x-target[0],z-target[1])<4); assert.deepEqual(nearby,[[800017,-89,-167,32]]);
// Survey IDs are positional. The new island crown follows the retained grove.
assert.deepEqual(survey.crowns[544],[800001,-53,-174,48]); assert.equal(survey.crowns.indexOf(nearby[0]),545); const [,x,z]=nearby[0]; const campus=JSON.parse(fs.readFileSync(path.join(app,'data/campus.json'),'utf8'));
const pathFeature=campus.features.find(f=>f.properties.id==='way/304218700'); const points=pathFeature.geometry.coordinates; let edgeDistance=Infinity; for(let i=1;i<points.length;i++){
const [ax,az]=points[i-1],[bx,bz]=points[i],dx=bx-ax,dz=bz-az; const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)));
edgeDistance=Math.min(edgeDistance,Math.hypot(x-ax-t*dx,z-az-t*dz)-Math.max(1.5,pathFeature.properties.width/2)); }
assert.ok(edgeDistance>2.7); });
test('the Four courtyard crown crosses the high western sightline and keeps its roots off the paved axis',()=>{ const data=JSON.parse(fs.readFileSync(path.join(app,'data/campus.json')));
const survey=JSON.parse(fs.readFileSync(path.join(app,'data/campus-canopy.json'))); const near=survey.crowns.filter(([,x,z])=>x>-124&&x< -100&&z>224&&z<239); assert.equal(near.length,1); const [template,x,z,quarters]=near[0],h=quarters/4;
assert.equal(template,800747); assert.equal(850000+survey.crowns.indexOf(near[0]),850546); assert(x>=-115&&x<=-110&&z>=226&&z<=231); assert.equal(h,7); const c=H.createContext();
H.loadScripts(c,['math','geometry','m2c2-bake-water','footprints']); const {Trees46:T,M,Footprints:F}=c.YY; const stem=T.geometry('spreading',template%6),angle=M.rng(T.seedOf(template))()*Math.PI*2;
const m=M.transform([x,3.18,z],[h,h,h],angle); const pathFeature=data.features.find(f=>f.properties.id==='way/1192032414'); assert.equal(pathFeature.properties.width,2);
const line=pathFeature.geometry.coordinates,edgeClearance=p=>Math.min(...line.slice(1).map((b,i)=>F.distSegment(p,line[i],b)))-pathFeature.properties.width/2; assert(edgeClearance([x,z])>1.6); for(let i=0;i<stem.wood.v.length;i+=8){
const v=stem.wood.v;if(v[i+1]*h>2.3)continue; const [xx,,zz]=M.apply(m,[v[i],v[i+1],v[i+2],1]); assert(edgeClearance([xx,zz])>1); }
// Project both high-detail leaf meshes onto the central clear opening. The
// registered visitor sees foliage above the red doors and none over the sill.
let upper=0; for(const g of [stem.light,stem.shade]){ for(let i=0;i<g.v.length;i+=8){ const [xx,yy,zz]=M.apply(m,[g.v[i],g.v[i+1],g.v[i+2],1]); const k=(-124.941+131.12)/(xx+131.12);
const lateral=231.94+k*(zz-231.94)-231.910,vertical=4.897+k*(yy-4.897)-3.18; if(Math.abs(lateral)>.60)continue; assert(vertical>1.95); if(vertical>2.35&&vertical<2.96)upper++; } }
assert(upper>100); });
test('Changchun adds one recorded west-verge tree after the existing rows',()=>{ const source=JSON.parse(fs.readFileSync(path.join(app,'data/changchun-dining-tree.json'),'utf8'));
const row=source.trees[0],template={id:row.template,point:[0,0],height:7,crownRadius:4,trunkRadius:.189,type:'spreading'}; const layout=api.layout({heights:[],crowns:[],changchun:source},[template],()=>.015);
assert.equal(layout.trees.length,2); const tree=layout.trees[1];assert.equal(tree.id,871000);assert.equal(tree.zone,'changchun-observed');
assert.equal(tree.species,null);assert.equal(tree.rootUncertaintyM,3);assert.equal(tree.crownRadius,2.65);
// Double-check the fitted collar stays outside the 2.4 m wide public footpath.
const [x,z]=tree.point,dx=5.423,dz=37.307; const distance=Math.abs(dx*(z+85.130)-dz*(x+560.531))/Math.hypot(dx,dz); assert.ok(distance-1.2-tree.trunkRadius>.8);
const data=new Float32Array(28);for(const i of [0,5,10])data[i]=7;data[15]=1;data[21]=template.id; const spatial=Float32Array.from([0,4,0,7,3]); for(const label of ['wood','shade','light']){
const moved=api.fitBucket(layout,'tree46-spreading-1-'+label,data,spatial); assert.deepEqual(Array.from(moved.data.subarray(0,28)),Array.from(data)); assert.equal(moved.data[49],tree.id);assert.equal(moved.data[28],5);
assert.ok(Math.abs(moved.data[40]-x)<.0001&&Math.abs(moved.data[42]-z)<.0001); } });
test('the northwest Heren verge gains one supported crown in the existing broadleaf bucket',()=>{ const load=name=>JSON.parse(fs.readFileSync(path.join(app,name),'utf8'));
const original=load('assets/runtime-v46/scene/manifest.json').campus.trees; const input={...load('data/campus-canopy.json'),weixiu:load('data/weixiu-canopy.json'), changchun:load('data/changchun-dining-tree.json')};
const prior=api.layout(input,original,()=>0); const observation=load('data/academic-yard-tree.json'); const next=api.layout({...input,academicYard:observation},original,()=>0); assert.equal(next.trees.length,prior.trees.length+1);
assert.deepEqual(next.trees.slice(0,-1),prior.trees); const tree=next.trees.at(-1); assert.equal(tree.id,871001);assert.equal(tree.type,'broad');assert.equal(tree.species,null);
assert.deepEqual(Array.from(tree.point),[38.5,556.5]);assert.equal(tree.height,10); assert.equal(tree.rootUncertaintyM,3);assert.equal(tree.zone,'heren-west-verge');
const nearestCrown=Math.min(...prior.trees.map(t=>Math.hypot(t.point[0]-tree.point[0],t.point[1]-tree.point[1])-(t.crownRadius??t.height*.5))); assert(nearestCrown>30);
const template=original.find(t=>t.id===815158),row=new Float32Array(28),bounds=new Float32Array(5); row[0]=row[5]=row[10]=template.height;row[15]=1;row[21]=template.id; for(const part of ['wood','shade','light']){
const key='tree46-broad-4-'+part,before=api.fitBucket(prior,key,row,bounds),after=api.fitBucket(next,key,row,bounds); const count=before?.count??1; assert.equal(after.count,count+1);
assert.deepEqual(after.data.slice(0,count*28),before?.data??row); assert.deepEqual(after.spatial.slice(0,count*5),before?.spatial??bounds); assert.deepEqual(Array.from(after.data.slice(count*28+12,count*28+15)),[38.5,0,556.5]);
assert.equal(after.data[count*28+21],871001); } });
test('two southeast planting strips append independent native trees to the surveyed campus',()=>{ const load=name=>JSON.parse(fs.readFileSync(path.join(app,name),'utf8'));
const originals=load('assets/runtime-v46/scene/manifest.json').campus.trees; const input={...load('data/campus-canopy.json'),weixiu:load('data/weixiu-canopy.json'),
changchun:load('data/changchun-dining-tree.json'),academicYard:load('data/academic-yard-tree.json')}; const prior=api.layout(input,originals,()=>0); const observation=load('data/southeast-frontage-trees.json');
const next=api.layout({...input,southeastFrontage:observation},originals,()=>0); assert.equal(next.trees.length,prior.trees.length+2);assert.deepEqual(next.trees.slice(0,-2),prior.trees);
for(const [i,[id,x,z,h]] of [[871002,463,336,10],[871003,469,376,7]].entries()){ const tree=next.trees[next.trees.length-2+i],row=observation.trees[i];
assert.equal(tree.id,id);assert.equal(tree.type,'broad');assert.equal(tree.species,null); assert.deepEqual([...tree.point],[x,z]);assert.equal(tree.height,h);assert.equal(tree.crownRadius,h/2); assert.equal(tree.rootUncertaintyM,3);
assert.deepEqual([...tree.rootEvidence],['street2023','canopy2019','orthophoto']); const priorDistance=Math.min(...prior.trees.map(t=>Math.hypot(t.point[0]-x,t.point[1]-z)-(t.crownRadius??t.height*.5))); assert.ok(priorDistance>25);
const donor=originals.find(t=>t.id===row.template),wood=new Float32Array(28),sphere=new Float32Array(5); wood[0]=wood[5]=wood[10]=donor.height;wood[15]=1;wood[21]=donor.id; for(const part of ['wood','shade','light']){
const key='tree46-broad-'+(donor.id%6)+'-'+part; const before=api.fitBucket(prior,key,wood,sphere),after=api.fitBucket(next,key,wood,sphere); const count=before?.count??1;assert.equal(after.count,count+1);
assert.deepEqual(after.data.slice(0,count*28),before?.data??wood); assert.deepEqual(after.spatial.slice(0,count*5),before?.spatial??sphere); assert.deepEqual(Array.from(after.data.slice(count*28+12,count*28+15)),[x,0,z]);
assert.equal(after.data[count*28+21],id); } } });
test('nine separated street crowns retain native height, narrower frontage width and foliage normals',()=>{ const load=name=>JSON.parse(fs.readFileSync(path.join(app,name),'utf8'));
const original=load('assets/runtime-v46/scene/manifest.json').campus.trees; const area=load('data/northeast-frontage-trees.json'),input={heights:[],crowns:[],northeastFrontage:area};
const plan=api.layout(input,original,()=>0),added=plan.trees.slice(original.length); assert.deepEqual(Array.from(added,t=>t.id),[871004,871005,871006,871007,871008,871009,871010,871011,871012]);
assert.deepEqual(Array.from(added,t=>t.height),[9,6,4,5,8,7,6,6,8]); assert.deepEqual(Array.from(added,t=>Math.round(t.crownRadius*100)),[190,160,180,180,220,200,180,165,195]); for(const [i,tree] of added.entries()){
const row=area.trees[i],donor=original.find(t=>t.id===row.template); assert.equal(tree.species,null);assert.equal(tree.type,'upright');assert.equal(tree.rootUncertaintyM,2); assert.equal(tree.zone,'northeast-frontage');
const raw=new Float32Array(28),sphere=Float32Array.from([0,5,0,9,4]);raw[0]=raw[5]=raw[10]=donor.height; raw[15]=1;raw[21]=donor.id; for(const part of ['wood','shade','light']){
const packet=api.fitBucket(plan,'tree46-upright-'+(donor.id%6)+'-'+part,raw,sphere); const index=Array.from({length:packet.count},(_,j)=>j).find(j=>packet.data[j*28+21]===tree.id); assert.ok(index>0);
const pose=packet.data.subarray(index*28,(index+1)*28),radial=tree.crownRadius/donor.crownRadius; assert.equal(pose[0],Math.fround(raw[0]*radial));assert.equal(pose[10],pose[0]);
assert.equal(pose[5],Math.fround(raw[5]*row.height/donor.height)); assert.equal(pose[19],part==='wood'?0:7); const span=Math.max(radial,row.height/donor.height);
assert.equal(packet.spatial[index*5+3],Math.fround((sphere[3]-1.2)*span+1.201)); } } });
test('the west steps reuse the two office trees, keeping the taller southern crown and an open central axis',()=>{ const survey=JSON.parse(fs.readFileSync(path.join(app,'data/campus-canopy.json'),'utf8'));
const src=JSON.parse(fs.readFileSync(path.join(app,'assets/runtime-v46/scene/manifest.json'),'utf8')).campus.trees; const originals=src.filter(t=>t.zone==='office-photo42');
const officePlan=api.layout({...survey,heights:[],crowns:[]},originals,()=>0); assert.equal(officePlan.trees.length,4); assert.deepEqual(officePlan.trees.slice(2),originals.slice(2)); const [south,north]=officePlan.trees;
assert(south.point[1]>-146.8&&north.point[1]<-146.8&&south.height>north.height); for(const tree of [north,south]){ const old=originals.find(t=>t.id===tree.id),rows=new Float32Array(56),bounds=new Float32Array(10);
rows[0]=rows[5]=rows[10]=old.height;rows[15]=1; rows.set([old.point[0],0,old.point[1]],12);rows.set([46,tree.id,1,0],20); rows.set(rows.subarray(0,28),28);rows[49]=805422;bounds.set([old.point[0],6,old.point[1],8,4]);
bounds.set([10,11,12,13,14],5); for(const key of ['cyl8_1','cyl10_0.45','conifer42-needles-'+tree.id]){ assert.equal(api.handles(key),true); const f=api.fitBucket(officePlan,key,rows,bounds);
assert.equal(f.count,2);assert.deepEqual(f.data.subarray(28),rows.subarray(28));assert.deepEqual(f.spatial.subarray(5),bounds.subarray(5)); assert.equal(f.data[21],tree.id);assert.equal(f.data[22],1);
assert(Math.abs(f.data[12]-tree.point[0])<.0001); assert(Math.abs(f.data[14]-tree.point[1]-f.data[13]*tree.tipOffsetZ/tree.height)<.0001); if(key.startsWith('conifer42')){ assert(Math.abs(f.data[13]+.134*f.data[5]-tree.crownBase)<.0001);
assert(Math.abs(f.data[13]+1.057*f.data[5]-tree.height)<.0001); } }
assert(Math.abs(tree.point[1]+146.8)-tree.trunkRadius>4); assert(Math.abs(tree.point[1]+146.8)-tree.crownRadius>1); } }); }
// === central-landmarks.test.cjs ===
{ const app = H.APP, ctx = H.createContext();
H.loadScripts(ctx, ['data', 'math', 'geometry', 'models', 'footprints', 'visibility', 'm2c1-bake-core', 'architecture-v30', 'm2c1-bake-hall45', 'm2c1-bake-adapters', 'm2c2-bake-mid', 'm2c2-bake-late', 'm2c1-runtime-core', 'm2c1-runtime-site', 'm2c1-runtime-landmarks', 'site-fabric']);
const Y=ctx.YY,ink=Y.NewSunInscription=JSON.parse(fs.readFileSync(path.join(app,'data/new-sun-inscription.json'))); Y.NewSunNorthInscription=JSON.parse(fs.readFileSync(path.join(app,'data/new-sun-north-inscription.json')));
Y.NewSunEntranceSigns=JSON.parse(fs.readFileSync(path.join(app,'data/new-sun-entrance-signs.json')));
const {frame,sourceFrame}=Y.Hall45Entry,root=Y.M.multiply(Y.M.transform([frame.centre[0],0,frame.centre[1]],[(frame.w-.15)/sourceFrame.w,1,(frame.d-.15)/sourceFrame.d],frame.r),Y.M.transform([0,0,-sourceFrame.centre[1]],[1,1,1],0));
const rows=new Map(); Y.CentralLandmarks.emit({add(key,g,m,c,meta){if(!rows.has(key))rows.set(key,[]);rows.get(key).push({g,m,meta});}},root);
test('Centennial Hall exposes its metric hipped roof from both photographed plaza positions',()=>{ const bed=rows.get('centennial-stage-tile-beds')[0],hips=rows.get('centennial-stage-hip-caps')[0].g.v;
const vs=bed.g.v,verts=Array.from({length:vs.length/8},(_,i)=>vs.slice(8*i,8*i+3)); assert.equal(verts.length,12);assert.equal(Math.max(...verts.map(v=>v[0]))-Math.min(...verts.map(v=>v[0])),23.84);
assert.equal(Math.max(...verts.map(v=>v[2]))-Math.min(...verts.map(v=>v[2])),26.87); const peak=verts.find(v=>v[1]===34.70),front=26.87/2; assert.ok(Math.abs(front-peak[2]-10.8)<1e-6);
assert.ok(Math.abs(Math.max(...hips.filter((_,i)=>i%8===1))-34.8)<1e-6); assert.equal(rows.get('centennial-stage-tile-ribs')[0].g.v.length/24,12*(2*Math.round(23.84/.30)+2*Math.round(26.87/.30)));
const at=q=>{const v=Y.M.apply(bed.m,[...q,1]);return [v[0],v[1]+4.42,v[2]];}; const target=[42.58069,28.26929,380.63831]; for(const [eye,observed]of [[[84.21766,6.73663,415.76244],.05556],[[77.57514,6.73487,408.66857],.03096]]){
const view=Y.M.lookAt(eye,target),proj=q=>{const p=Y.M.apply(view,[...at(q),1]);return [p[0]/-p[2],p[1]/-p[2]];}; const width=proj([11.92,28.01,front])[0]-proj([-11.92,28.01,front])[0];
const rise=(proj(peak)[1]-proj([0,28.01,front])[1])/width; assert.ok(rise>0&&Math.abs(rise-observed)<.012); } });
test('the west stage return clears the roof light, and the entry landing stays level',()=>{ const ret=rows.get('centennial-stage-return-walls')[0],light=Y.HallCourtRoof.survey(); const m=Y.M.multiply(Y.M.inverse(light.matrix),ret.m);
for(let i=0;i<ret.g.v.length;i+=8){ if(ret.g.v[i]>=0)continue; const q=Y.M.apply(m,[...ret.g.v.slice(i,i+3),1]); assert.ok(q[0]>light.rimRadius+.17); }
const entry=new Float32Array(28);entry.set(Y.M.transform([0,.6586,0],[2,8,1])); assert.equal(Y.HallStageRoof.fitFrame('hall45-band151-stone',entry,0),true); assert.ok(Math.abs(entry[13]-.6586)<1e-5&&entry[5]<8);
const wing=new Float32Array(28);wing.set(Y.M.transform([0,.3,0],[2,.6,1]));const original=wing.slice(); assert.equal(Y.HallStageRoof.fitFrame('hall45-entry-box',wing,0),false);assert.deepEqual(wing,original);
const fixture=rows.get('centennial-tower-window-reveal')[0],testRow=new Float32Array(28); testRow.set(fixture.m);assert(Y.HallStageRoof.fitFrame('centennial-tower-window-reveal',testRow,0));
const xRatio=Math.hypot(testRow[0],testRow[2])/Math.hypot(fixture.m[0],fixture.m[2]); assert.ok(Math.abs(xRatio-testRow[5]/fixture.m[5])<1e-6); });
test('the two lower tablet windows meet the sill and sit behind the central brick pier',()=>{ const geometry=part=>rows.get('new-sun-tablet-wing-'+part)[0].g.v; const values=(part,k)=>Array.from(geometry(part)).filter((_,i)=>i%8===k);
const front=Math.max(...values('brick',0)),pane=Math.max(...values('glass',0)); const sill=Y.NewSunTablet.bottom+Y.NewSunTablet.height+.014; assert.ok(front-pane>.57&&front-pane<.62);
assert.ok(values('sill',1).some(y=>Math.abs(y-sill)<1e-7)); assert.ok(Math.abs(Math.min(...values('glass',1))-sill-.035)<1e-7); assert.equal(rows.get('centennial-pier-courses').length,16);
const faces=rows.get('centennial-pier-courses')[0].g.v; assert.ok(faces.some((v,i)=>i%8===1&&Math.abs(v-9.536)<1e-6)); });
test('the Centennial inscription is one outward-facing relief inside its stone surround',()=>{ const [{g,m,meta}]=rows.get('centennial-carved-stone'),[{g:frameMesh}]=rows.get('centennial-plaque-frame');
const width=Math.hypot(m[0],m[1],m[2]),height=m[5]; assert.ok(width/height>1.70&&width/height<1.80); assert.deepEqual(Array.from(meta.slice(0,2)),[59,45]); assert.equal(g.v.length,6*8);assert.equal(frameMesh.v.length,12*6*8);
for(let i=0;i<g.v.length;i+=8){ assert.equal(g.v[i+5],1);assert.equal(g.v[i+6],g.v[i]+.5);assert.equal(g.v[i+7],g.v[i+1]+.5); } });
test('the photographed inscription has three body lines and a right-aligned signature facing the visitor',()=>{ const {g,m,meta}=rows.get('new-sun-stele-inscription')[0],lines=[0,0,0,0]; for(let i=0;i<ink.points.length;i+=2){
const x=ink.points[i],y=ink.points[i+1],line=y<94?0:y<147?1:y<198?2:3;lines[line]++; if(line===3)assert.ok(x>ink.size[0]*.7,'signature belongs on the right'); }
assert.ok(lines.every(n=>n>80));assert.equal(g.v.length/24,ink.triangles.length/3); for(let i=0;i<g.v.length;i+=8)assert.ok(g.v[i+5]>.999,'front face has consistent winding');
const front=Y.M.apply(m,[0,0,.1,1]),at=Y.StudentCenterSouth46.local([m[12],m[14]]),toward=Y.StudentCenterSouth46.local([front[0],front[2]]); assert.ok(toward[0]>at[0]);assert.equal(meta[1],195); });
test('separate street-facing tablet stations rest on raised platforms and keep their viewing points outside the beds',()=>{ const p=Y.NewSunTablet,local=Y.StudentCenterSouth46.local,stone=rows.get('new-sun-stele-stone');
const platforms=rows.get('new-sun-tablet-platform'),ink=Y.NewSunNorthInscription; assert.equal(platforms.length,2); assert.ok(p.v-p.north.v>50); const bands=[0,0,0]; for(let i=0;i<ink.points.length;i+=2){
const x=ink.points[i],y=ink.points[i+1],line=y<106?0:y<180?1:2; if(line===2)assert.ok(x>ink.size[0]*.7); bands[line]++; }
assert.ok(bands.every(n=>n>80)); for(const [i,site] of [p,p.north].entries()){ const [cap,tablet]=stone.slice(2*i,2*i+2); assert.ok(Math.abs(cap.m[13]+cap.m[5]/2-p.bottom)<1e-4);
assert.ok(Math.abs(tablet.m[13]-tablet.m[5]/2-p.bottom)<1e-4); const base=platforms[i].m; assert.ok(Math.abs(base[13]+base[5]/2-p.bed.top)<1e-4&&p.bed.top>.158+.3); const ring=p.bedRing(site).map(local);
assert.ok(ring.every(([u,v])=>Math.abs(Math.abs(v-site.v)-p.bed.half)<1e-5)); const relief=rows.get(i?'new-sun-north-inscription':'new-sun-stele-inscription')[0]; assert.equal(relief.meta[1],195);
assert.ok(relief.g.v.every((x,j)=>j%8!==5||x>.999)); const letterCentre=local([relief.m[12],relief.m[14]]); assert.ok(Math.abs(letterCentre[1]-site.v)<.001); for(const aspect of [1.5,.5]){
const view=p.approach(i===1,aspect),[u,v]=local(view.p); assert.ok(u>site.u+p.bed.front+.3&&Math.abs(v-site.v)<1e-5); const d=u-letterCentre[0],x=view.p[0]+Math.sin(view.yaw)*d,z=view.p[1]-Math.cos(view.yaw)*d;
assert.ok(Math.hypot(x-relief.m[12],z-relief.m[14])<.001); assert.ok(Math.abs(.158+1.68+d*Math.tan(view.pitch)-relief.m[13])<.001); } } });
test('the west cornice meets its photo profile with the same roof pitch, atrium sill and stone base',()=>{ const profile=JSON.parse(fs.readFileSync(path.join(app,'data/new-sun-west-profile.json')));
const geometry=Y.Geo.box(),heights=Y.StudentCenterSouth46.heights; function span(key,lo,hi){ const original=new Float32Array(28); original.set(Y.M.transform([5,(lo+hi)/2,12],[2,hi-lo,3],.4));
const fit=Y.CentralLandmarks.fitWestWing('studentcenter46-west-'+key,original,geometry,profile); assert.equal(fit.count,1);assert.equal(fit.geometry,geometry); assert.ok(fit.spatial.every(Number.isFinite));
for(const i of [0,2,8,10,12,14])assert.equal(fit.data[i],original[i]); return [fit.data[13]-fit.data[5]/2,fit.data[13]+fit.data[5]/2]; }
const match=(pair,a,b)=>assert.ok(Math.abs(pair[0]-a)<1e-5&&Math.abs(pair[1]-b)<1e-5); match(span('hip',heights.westEave,heights.westRidge),profile.westEave,profile.westRidge);
match(span('outside-masonry-box',-.1,heights.entrance),-.1,heights.entrance); match(span('above-atrium-masonry-box',heights.glass,heights.westEave),heights.glass,profile.westEave);
match(span('northeast-upper-masonry-box',heights.wingEave,heights.westEave),heights.wingEave,profile.westEave); assert.equal(profile.westRidge-profile.westEave,heights.westRidge-heights.westEave); });
test('the two tapered street posts leave the centre of the main stair open',()=>{ const posts=rows.get('new-sun-entrance-bollards');assert.equal(posts.length,2); const at=posts.map(({m})=>Y.StudentCenterSouth46.local([m[12],m[14]]));
assert.ok(at.every(([u,v])=>u>63&&Math.abs(v-28.713)>5.9)); assert.ok(Math.abs(at[0][1]-at[1][1])>12); const mesh=posts[0].g;assert.equal(posts[1].g,mesh); const foot=new Set(),caps=new Set(); for(let i=0;i<mesh.v.length;i+=8){
const [x,y,z]=mesh.v.slice(i,i+3); if(y===0)foot.add(x+','+z); if(y>1.2)caps.add(x+','+z); }
assert.equal(foot.size,8);assert.equal(caps.size,1); const metal=rows.get('new-sun-bollard-hardware');assert.equal(metal.length,posts.length); assert.equal(metal[0].g,metal[1].g);
metal.forEach((part,i)=>assert.deepEqual(part.m,posts[i].m)); const points=metal[0].g.v,contact=new Set(); for(let i=0;i<points.length;i+=8){ const [x,y,z]=points.slice(i,i+3); if(y===0&&(x||z))contact.add(x+','+z); }
assert.deepEqual(contact,foot);
// The centre of the hanging eye has daylight in a street-facing projection.
let opening=true; for(let i=0;i<points.length;i+=24){ const tri=[0,8,16].map(offset=>points.slice(i+offset,i+offset+3)); if(tri.some(v=>v[1]<.83||v[1]>1.01))continue;
const edges=tri.map((a,k)=>{const b=tri[(k+1)%3];return (b[1]-a[1])*(-a[2])-(b[2]-a[2])*(.924-a[1]);}); if(edges.every(n=>n>1e-10)||edges.every(n=>n< -1e-10))opening=false; }
assert.equal(opening,true); });
test('both angled galleries meet the mapped front and their stone pavement faces up',()=>{ const glass=rows.get('centennial-return-glazing');assert.equal(glass.length,12); assert.equal(rows.get('centennial-shoulder-glass').length,2);
const recesses=rows.get('centennial-tower-recess');assert.equal(recesses.length,6); for(const {m} of recesses)assert.ok(Math.abs(Y.M.multiply(Y.M.inverse(root),m)[12])>6,'tower window remains open');
const ring=Y.CAMPUS.features.find(f=>f.properties.pickId===45).geometry.coordinates[0],edges=[[ring[4],ring[3]],[ring[6],ring[8]]]; const count=[0,0];for(const {m,meta} of glass){
const d=edges.map(([a,b])=>Y.Footprints.distSegment([m[12],m[14]],a,b)),side=d[0]<d[1]?0:1; assert.ok(Math.abs(d[side]-.45)<.01);count[side]++;assert.equal(meta[1],45); }
assert.deepEqual(count,[5,7]); for(const key of ['site-walk-hall-galleries','site-walk-hall-stone-0','site-walk-hall-stone-1']){ const {g}=rows.get(key)[0];for(let i=0;i<g.v.length;i+=8)assert.ok(g.v[i+4]>.999); } });
test('polished plaza courses turn with the inkstone and each inset has one continuous face',()=>{ const finishes=[12,10,12,11],directions=new Set(),insets=new Set();
Y.SiteFabric.configure({roofFactors:[],pavements:[],stepRuns:[],curbs:[],willows:[]},{}); for(let i=0;i<4;i++){ const key='site-walk-hall-stone-'+i,[{g,meta}]=rows.get(key);
const instance=new Float32Array(28);instance.set(meta,20);Y.SiteFabric.paint(key,instance); assert.equal(instance[19],finishes[i]);assert.equal(meta[0],i===1||i===3?24:55); const v=g.v; for(let k=0;k<v.length;k+=24){ if(i===1){
for(const [a,b] of [[k,k+8],[k+8,k+16],[k+16,k]]){ const dx=v[b]-v[a],dz=v[b+2]-v[a+2],du=v[b+6]-v[a+6],dv=v[b+7]-v[a+7]; assert.ok(Math.abs(Math.hypot(dx,dz)-Math.hypot(du,dv))<.06);
if(Math.abs(dv)<1e-5&&Math.abs(du)>.2)directions.add(Math.round(Math.atan2(dz,dx)*4/Math.PI+8)%4); } }else if(i===3){ const plate=Math.floor((v[k+6]+.25)/2);insets.add(plate); for(const n of [k,k+8,k+16]){
assert.ok(v[n+6]-2*plate>=-1e-5&&v[n+6]-2*plate<=1.00001); assert.ok(v[n+7]>=-1e-5&&v[n+7]<=1.00001); } } } }
assert.equal(directions.size,4);assert.deepEqual([...insets].sort((a,b)=>a-b),Array.from({length:12},(_,i)=>i)); });
test('the Alumni Spring has a square wet surface and an open oval basin with a low round outlet',()=>{ const site=Y.AlumniSpring,f=site.feature,ring=f.geometry.coordinates[0]; assert.equal(f.properties.id,'way/1157945333');
assert.equal(ring.length,9);assert.deepEqual(ring[0],ring.at(-1)); assert.equal(Y.CAMPUS.features.filter(p=>p.properties.pickId===1343).length,1);
const [{g:water,m,meta}]=rows.get('alumni-spring-water'),dish=rows.get('alumni-spring-dish')[0].g; assert.deepEqual(Array.from(meta.slice(0,2)),[4,1343]);assert.equal(water.v.length,6*8);
const c=f.properties.centre,old=Mpoint(0,45);assert.ok(Math.hypot(c[0]-old[0],c[1]-old[1])>25); function Mpoint(x,z){const p=Y.M.apply(root,[x,0,z,1]);return [p[0],p[2]];}
assert.ok(Math.hypot(c[0]-m[12],c[1]-m[14])<.001); let rim=-Infinity,foot=Infinity,halfWidth=0,halfDepth=0; for(let i=0;i<dish.v.length;i+=8){ const [x,y,z]=dish.v.slice(i,i+3);rim=Math.max(rim,y);foot=Math.min(foot,y);
halfWidth=Math.max(halfWidth,Math.abs(x));halfDepth=Math.max(halfDepth,Math.abs(z)); assert.ok(Math.hypot(x,z)<=site.radius+.031); }
assert.ok(rim-foot>.32);assert.ok(water.v[1]>rim&&water.v[1]-rim<.005); assert.ok(halfWidth>1.78&&halfWidth<1.82&&halfDepth>1.42&&halfDepth<1.47); const outlet=rows.get('alumni-spring-nozzle')[0].g.v,extent=[0,0];let outletTop=0;
for(let i=0;i<outlet.length;i+=8){ extent[0]=Math.max(extent[0],Math.abs(outlet[i]));extent[1]=Math.max(extent[1],Math.abs(outlet[i+2])); outletTop=Math.max(outletTop,outlet[i+1]); }
assert.equal(extent[0],extent[1]);assert.ok(outletTop>foot&&outletTop-foot<.015); for(const k of ['skirt','lip','dish','nozzle'])assert.equal(rows.get('alumni-spring-'+k)[0].meta[1],f.properties.pickId);
assert.equal(rows.has('centennial-plaza-light'),false);assert.equal(rows.get('centennial-planter-lamp-metal').length,2); assert.equal(rows.get('centennial-planter-back').length,8); });
test('four exposed street risers connect the New Sun sill to the established bridge landing',()=>{ const s=Y.NewSunBridge,{g,meta}=rows.get('new-sun-main-treads')[0],surface=new Set();
for(let i=0;i<g.v.length;i+=8){assert.ok(g.v[i+4]>.999);surface.add(Math.round(g.v[i+1]*1000));}
assert.deepEqual([...surface].sort((a,b)=>a-b),[485,770,1055,1340]);assert.equal(meta[1],195); for(let j=0;j<4;j++){ const u=s.front-j*s.going-.15,p=Y.StudentCenterSouth46.world([u,s.centre]);
assert.ok(s.inFlight(...p));assert.ok(Math.abs(s.topAt(u)-s.floor-(j+1)*s.rise)<1e-6); }
const off=Y.StudentCenterSouth46.world([s.front-.3,s.centre+7]);assert.equal(s.inFlight(...off),false); const inner=rows.get('new-sun-inner-treads')[0].g,levels=new Set();
for(let i=0;i<inner.v.length;i+=8)levels.add(Math.round(inner.v[i+1]*1000)); assert.deepEqual([...levels].sort((a,b)=>a-b),[1595,1850]); assert.ok(s.inFlight(...Y.StudentCenterSouth46.world([s.inner.front-.3,s.centre]))); });
test('the straight hall parapet has a continuous upper edge and eight fittings over its paired piers',()=>{ const {g,meta}=rows.get('centennial-fascia-insets')[0],panels=rows.get('centennial-fascia-stone')[0].g;
assert.equal(g.v.length,8*6*8);assert.equal(meta[1],45); for(let j=0;j<8;j++){ const xs=[];for(let i=j*48;i<(j+1)*48;i+=8)xs.push(g.v[i]); assert.ok(Math.abs((Math.min(...xs)+Math.max(...xs))/2-[-32,-24,-16,-8,8,16,24,32][j])<1e-6); }
const heights=panels.v.filter((_,i)=>i%8===1); assert.ok(Math.min(...heights)>11.91&&Math.max(...heights)===14.28); });
test('the old wing roof clears the full arcade and retains the surface behind and beside it',()=>{ const world=(x,z)=>Array.from(Y.AlumniSpring.world(x,z)); const old=Y.Footprints.surface({type:'Polygon',coordinates:[[
world(-40,18),world(-40,34),world(40,34),world(40,18),world(-40,18)]]},10.50); const row=new Float32Array(28);row.set(Y.M.identity());row[20]=25;row[21]=45;
const v=Y.CentralLandmarks.fitHall('v30-flat-roof-45-hall-wings',row,old).geometry.v; function covered(x,z){ const [px,pz]=world(x,z); for(let i=0;i<v.length;i+=24){ const side=(a,b)=>(v[b]-v[a])*(pz-v[a+2])-(v[b+2]-v[a+2])*(px-v[a]);
const edges=[side(i,i+8),side(i+8,i+16),side(i+16,i)]; if(edges.every(e=>e>=-.0001)||edges.every(e=>e<=.0001))return true; }
return false; }
for(const x of [-30,-12,0,12,30]){ assert.equal(covered(x,25.4),true); assert.equal(covered(x,25.9),false);assert.equal(covered(x,28.7),false); assert.equal(covered(x,32.3),true); }
for(const x of [-37,37])assert.equal(covered(x,28.7),true); });
test('both end pavilions carry the image-registered hipped roofs and paired high windows',()=>{ const roofs=rows.get('centennial-pavilion-roof'),tiles=rows.get('centennial-pavilion-tile');
assert.equal(roofs.length,2);assert.equal(roofs[0].g,roofs[1].g); assert.equal(tiles.length,8);assert.ok(tiles.every(t=>t.g===tiles[0].g));assert.equal(rows.get('centennial-octagonal-pane').length,2); for(const {g,m} of roofs){
assert.equal(g.v.length,4*3*8); const ys=[];for(let i=0;i<g.v.length;i+=8){assert.ok(g.v[i+4]>.95);ys.push(g.v[i+1]+m[13]);}
assert.ok(Math.abs(Math.min(...ys)-20.8)<.01&&Math.abs(Math.max(...ys)-22.3)<.01); }
const {g}=tiles[0];let roofFace=0;for(let i=0;i<g.v.length;i+=8)if(g.v[i+4]>.2)roofFace++; assert.ok(roofFace>g.v.length/8*.8,'tile surfaces face the sky'); });
test('the New Sun upper sash is behind the soffit and has six lights between the brick reveals',()=>{ const shape=k=>rows.get('new-sun-portal-'+k)[0].g.v,cubeFloats=Y.Geo.box().v.length;
const windows=shape('rear-glass'),bars=shape('upper-sash'),soffit=shape('plaster'),jamb=shape('jamb'); assert.equal(windows.length/cubeFloats,6);assert.equal(bars.length/cubeFloats,12);
function extent(v,axis){const a=[];for(let i=axis;i<v.length;i+=8)a.push(v[i]);return [Math.min(...a),Math.max(...a)];}
const [left,right]=extent(bars,2),[bottom,head]=extent(bars,1); assert.ok(right-left>5.0&&right-left<5.19&&head>9.20&&head<9.25&&bottom<5.91);
assert.ok(extent(soffit,0)[1]-extent(bars,0)[1]>1.50&&extent(bars,0)[0]-extent(windows,0)[1]>1.8); assert.ok(extent(jamb,2)[0]<-3.24&&extent(jamb,2)[1]>3.24);
const model=Y.StudentCenterSouth46,cube=Y.Geo.box(),input=new Float32Array(12*28); for(let i=0;i<12;i++){ const [x,z]=model.world([40.74,28.713+(i===0?-5.65:i===11?5.65:(i-5.5)*.55)]);
const at=i*28;input.set(Y.M.transform([x,7.9,z],[1,1,1],0),at);input[at+20]=i%3?6:5;input[at+21]=195; }
const fitted=Y.CentralLandmarks.fitSunEntrance('studentcenter46-east-front-upper-box',input,cube); assert.equal(fitted.count,2); for(const [i,original] of [[0,0],[28,11*28]]){ const [u,v]=model.local([fitted.data[i+12],fitted.data[i+14]]);
assert.ok(Math.abs(u-36.09)<.001&&Math.abs(Math.abs(v-28.713)-5.65)<.001); for(let j=0;j<28;j++)if(j!==12&&j!==14)assert.equal(fitted.data[i+j],input[original+j]); } });
test('eight lights sit behind two rows of masonry and show a different reveal at each bay',()=>{ const v=rows.get('new-sun-portal-bay-brick')[0].g.v,stride=Y.Geo.box().v.length,boxes=[]; for(let start=0;start<v.length;start+=stride){
const u=[],s=[];for(let i=start;i<start+stride;i+=8){u.push(v[i]);s.push(v[i+2]);}
boxes.push([Math.min(...u),Math.max(...u),Math.min(...s),Math.max(...s)]); }
const blocked=(u,s)=>boxes.some(([u0,u1,s0,s1])=>u>=u0&&u<=u1&&s>=s0&&s<=s1); for(const sign of [-1,1])for(const s of [5.65,9.25,12.85,16.45]){ assert.equal(blocked(41.65,sign*s),false); assert.equal(blocked(41.65,sign*(s+.96)),true);
assert.equal(blocked(36.09,sign*s),false); assert.equal(blocked(36.09,sign*(s+1.08)),true); }
// Sight through the centre of an outer aperture reaches brick at the
// rear, while the same sight through the innermost aperture reaches glass.
const rearSight=s=>s*(76.5-36.09)/(76.5-41.69); for(const side of [-1,1]){ assert.equal(blocked(36.09,rearSight(side*5.65)),false); assert.equal(blocked(36.09,rearSight(side*16.45)),true); } });
test('the tower stone courses line up across the centre panel and the fluted frontage',()=>{ const fields=['centennial-tower-window-stone','centennial-tower-stone'].map(k=>rows.get(k)[0]); const joints=[]; for(const {g,meta} of fields){
assert.equal(meta[0],60); const edge=new Map(); for(let i=0;i<g.v.length;i+=8){ const [x,y,,nx,ny,nz,u,v]=g.v.slice(i,i+8); assert.ok(nz>.999&&Math.abs(nx)+Math.abs(ny)<1e-6); if(Math.abs(x-5.45)<1e-5)edge.set(y.toFixed(3),[u,v]); }
joints.push(edge); }
for(const y of ['20.280','21.380','21.680','22.470','23.330']){ const a=joints[0].get(y),b=joints[1].get(y);assert.ok(a&&b); assert.ok(a.every((x,i)=>Math.abs(x-b[i])<1e-6)); }
assert.ok(Math.abs(joints[0].get('21.680')[1]-joints[0].get('21.380')[1]-.30)<1e-6); const v=fields[0].g.v,frame=fields[0].m; const aspect=Math.hypot(frame[4],frame[5],frame[6])/Math.hypot(frame[0],frame[1],frame[2]); let area=0;
for(let i=0;i<v.length;i+=24){ area+=((v[i+8]-v[i])*(v[i+17]-v[i+1])-(v[i+16]-v[i])*(v[i+9]-v[i+1]))*.5; }
const opening=4*2.67**2*Math.sin(Math.PI/4)*aspect; assert.ok(Math.abs(area-(10.90*(26.81-14.20)-opening))<1e-5,'the dressed centre panel tiles the wall once and leaves the octagon open'); });
test('the Centennial tower has an open octagonal stone surround in front of the sash',()=>{ const front=rows.get('centennial-tower-window-stone')[0].g.v,bevel=rows.get('centennial-tower-window-reveal')[0].g.v; const covers=(x,y)=>{
for(let i=0;i<front.length;i+=24){ const cross=(a,b)=>(front[b]-front[a])*(y-front[a+1])-(front[b+1]-front[a+1])*(x-front[a]); if(cross(i,i+8)>=0&&cross(i+8,i+16)>=0&&cross(i+16,i)>=0)return true; }
return false; }; assert.equal(covers(0,22.20),false);assert.equal(covers(0,26.4),true); assert.ok(bevel.length===3*8*6*8); const depths=[];for(let i=2;i<bevel.length;i+=8)depths.push(bevel[i]);
assert.ok(Math.max(...depths)-Math.min(...depths)>.47&&Math.min(...depths)>14.58); const points=Array.from({length:8},(_,i)=>[2.4*Math.sin((i+.5)*Math.PI/4),22.2+2.4*Math.cos((i+.5)*Math.PI/4),14.58]); const old=new Y.Geo.Geometry();
for(let i=1;i<7;i++)old.tri(points[0],points[i],points[i+1],undefined,[[0,0,1],[0,0,1],[0,0,1]]); const row=new Float32Array(28);row.set(Y.M.identity());row[20]=5;row[21]=45;
const band=Y.CentralLandmarks.fitHall('hall-octagon-proportion178-glass',row,old).geometry.v; let area=0; for(let i=0;i<band.length;i+=24){ const cross=(band[i+8]-band[i])*(band[i+17]-band[i+1])-(band[i+9]-band[i+1])*(band[i+16]-band[i]);
assert.ok(cross>0&&band[i+5]>.999,'the glass normal and winding face the plaza');area+=cross/2; }
assert.ok(Math.abs(area+2.4**2-4*2.4**2*Math.sin(Math.PI/4))<.00003,'the centre and perimeter fill the original opening once'); });
test('the terrace pavers cover the court once up to the lower light well and the slot drains',()=>{ const court=Y.NewSunCourt,model=Y.StudentCenterSouth46,parts=new Map(),src=new Float32Array(28);
src.set(Y.M.transform([0,0,0],[1,1,1],0));src[21]=195; const {geometry,data}=court.fit('studentcenter46-sunken-court-floor',src,Y.Geo.box()); court.emit({add(k,g,m,col,meta){assert.equal(meta[1],195);parts.set(k,g);}});
const sum=g=>{let area=0;for(let i=0;i<g.v.length;i+=24){ const x=g.v[i+8]-g.v[i],z=g.v[i+10]-g.v[i+2],X=g.v[i+16]-g.v[i],Z=g.v[i+18]-g.v[i+2]; assert(Math.abs(g.v[i+1]-model.heights.court)<1e-6);assert(z*X-x*Z>0);area+=(z*X-x*Z)/2;
}return area;}; assert(geometry.v instanceof Float32Array); const coverage=[geometry,...['paving-joints','paving','paving-warm'].map(k=>parts.get('new-sun-court-'+k))].reduce((a,g)=>a+sum(g),0);
const voidArea=Y.NewSunNorthCourt.pavingCuts.reduce((n,[a,b,c,d])=>n+(b-a)*(d-c),0); assert(Math.abs(coverage+voidArea-(61.18-41.43)*(2*(20.819-.12)))<.001); assert.equal(data[20],26); for(let i=0;i<geometry.v.length;i+=8){
assert(Math.abs(geometry.v[i+6]-(geometry.v[i]-43.84))<1e-5); assert(Math.abs(geometry.v[i+7]-(geometry.v[i+2]+18.579))<1e-5); }
const expected=model.world([0,28.713]);assert(Math.hypot(data[12]-expected[0],data[14]-expected[1])<.0001); });
test('both street flights mirror each stone tread about the bridge and the north return reaches the light well',()=>{ const court=Y.NewSunNorthCourt,site=Y.StudentCenterSouth46,centre=Y.NewSunBridge.centre;
const row=new Float32Array(28);row.set(Y.M.identity());row[20]=24;row[21]=195; const faces=[]; function addHorizontal(g,m){ for(let i=0;i<g.v.length;i+=24){
if(Math.abs(g.v[i+4]-1)>.00001||Math.abs(g.v[i+1]-g.v[i+9])>.00001||Math.abs(g.v[i+1]-g.v[i+17])>.00001)continue; const vertices=[0,8,16].map(offset=>Y.M.apply(m,[...g.v.slice(i+offset,i+offset+3),1]));
const points=vertices.map(([x,,z])=>site.local([x,z])); faces.push({points,y:vertices[0][1]}); } }
for(const side of ['north','south']){ const key='studentcenter195-side-stairs-'+side+'-box'; const part=court.fit(key,row,Y.Geo.box()); assert.equal(part.count,1); addHorizontal(part.geometry,part.data); }
court.emit({add(key,g,m){if(key.includes('tread-joints'))addHorizontal(g,m);}}); function topAt(u,v){ let height=-Infinity; for(const {points:[[x,z],[bx,bz],[cx,cz]],y} of faces){ const det=(bx-x)*(cz-z)-(bz-z)*(cx-x);
if(Math.abs(det)<1e-8)continue; const a=((u-x)*(cz-z)-(v-z)*(cx-x))/det,b=((bx-x)*(v-z)-(bz-z)*(u-x))/det; if(a>=-1e-6&&b>=-1e-6&&a+b<=1.000001)height=Math.max(height,y); }
return height; }
const {upper,inner,top,landing,lower}=court; for(let i=0;i<upper.steps;i++)for(const f of [.04,.27,.5,.74,.96]){ const u=upper.start-(i+.5)*upper.tread,v=upper.v0+(upper.v1-upper.v0)*f; const expected=top+i*(landing-top)/upper.steps;
for(const z of [v,2*centre-v])assert.ok(Math.abs(topAt(u,z)-expected)<1e-5,`wearing surface at ${u}, ${z}`); }
for(let i=0;i<inner.steps;i++)for(const f of [.08,.5,.92]){ const u=inner.u0+(inner.u1-inner.u0)*f; assert.ok(Math.abs(topAt(u,inner.start+(i+.5)*inner.tread)-(landing+i*(lower-landing)/inner.steps))<1e-5); }
assert.equal(topAt((court.well.u0+inner.u0)*.5,15),-Infinity); assert.ok(lower<landing&&landing<top); assert.ok(!rows.has('new-sun-stair-edges'),'former transverse south nosings must clear the new flight'); });
test('the lower return keeps its corridor and descends three equal risers to the light-well floor',()=>{ const n=Y.NewSunNorthCourt,parts={}; n.emit({add(key,g){parts[key]=g.v;}}); const tops=[]; for(const name of ['floor','well-surface']){
const v=parts['new-sun-court-north-'+name]; for(let i=0;i<v.length;i+=24){ if(v[i+4]<.999)continue; tops.push({x:[v[i],v[i+8],v[i+16]],z:[v[i+2],v[i+10],v[i+18]],h:v[i+1]}); } }
const z=(n.garden.start+n.garden.end)/2; const top=x=>Math.max(...tops.filter(p=>x>=Math.min(...p.x)&&x<=Math.max(...p.x)&&z>=Math.min(...p.z)&&z<=Math.max(...p.z)).map(p=>p.h));
for(let i=0;i<4;i++)assert.ok(Math.abs(top(n.garden.edge+(.5-i)*n.garden.step)-(n.lower-i*.15))<1e-5); const entry=Y.StudentCenterSouth46.local(n.wellApproach().p);
assert(entry[0]>n.garden.edge&&entry[0]<n.well.u1&&entry[1]>n.inner.end&&entry[1]<n.well.v1); });
test('the three stair signs face the public flight with every printed corner on its own panel',()=>{ const pieces={};Y.NewSunNorthCourt.emit({add(key,g){if(key.includes('north-sign-'))pieces[key.split('north-sign-')[1]]=g.v;}});
const panels=[]; for(let first=0;first<pieces.enamel.length;first+=36*8){ const p=pieces.enamel.slice(first,first+36*8),axis=k=>p.filter((_,i)=>i%8===k);
panels.push([Math.min(...axis(0)),Math.max(...axis(0)),Math.min(...axis(1)),Math.max(...axis(1)),Math.min(...axis(2))]); }
assert.equal(panels.length,3);assert.equal(panels[1][0],panels[2][0]);assert(panels[0][0]>panels[1][1]&&panels[2][3]<panels[1][2]); const hits=panels.map(()=>0),v=pieces.lettering; for(let i=0;i<v.length;i+=8){
const index=panels.findIndex(([l,r,b,t,face])=>v[i]>l&&v[i]<r&&v[i+1]>b&&v[i+1]<t&&Math.abs(face-v[i+2]-.002)<1e-6); assert(index>=0&&v[i+5]<-.999);hits[index]++; }
assert(hits.every(x=>x>100)); });
test('the New Sun shop artwork includes the photographed English lines, studio stamp and direction arrow',()=>{ const {points,triangles}=Y.NewSunEntranceSigns; const centres=[]; for(let i=0;i<triangles.length;i+=3){
const vertices=triangles.slice(i,i+3).map(vertex=>points.slice(2*vertex,2*vertex+2)); centres.push([0,1].map(axis=>vertices.reduce((sum,p)=>sum+p[axis],0)/3)); }
const count=(x0,y0,x1,y1)=>centres.filter(([x,y])=>x>x0&&x<x1&&y>y0&&y<y1).length; assert(count(658,87,882,112)>60,'PKU BOOKSTORE beneath the brush lettering');
assert(count(686,216,902,232)>65,'English studio subtitle beneath the Chinese name'); assert(count(551,172,646,235)>100,'studio logotype on the lower left');
assert(count(904,248,948,269)>5,'direction and diagonal arrow toward the lower right'); assert.equal(count(488,134,968,140),0,'enamel panels are separated by a gap'); });
test('the four recesses pass through the old soil face while the intervening wall stays closed',()=>{ const m=Y.StudentCenterSouth46,c=Y.NewSunCourt,g=new Y.Geo.Geometry(),mid=28.713,edge=20.819-.12;
const point=(s,h)=>{const [x,z]=m.world([41.43,mid+s]);return [x,h,z];}; g.quad(point(-edge,-2),point(edge,-2),point(edge,-.2),point(-edge,-.2)); const cut=c.trimPlateWalls(new Float32Array(g.v)),spans=[]; for(let i=0;i<cut.length;i+=24){
const dz=[0,8,16].map(j=>m.local([cut[i+j],cut[i+j+2]])[1]-mid); spans.push([Math.min(...dz),Math.max(...dz)]); }
const solid=s=>spans.some(([lo,hi])=>s>lo+1e-4&&s<hi-1e-4); for(const sign of [-1,1]){ for(const [s,half]of [[16.45,.79],[19.77,.88]]){ assert(!solid(sign*s));assert(!solid(sign*(s+half-.02)));assert(solid(sign*(s-half-.08)));
const door=m.world([41.11,mid+sign*s]); assert(Y.Footprints.inside(door,{type:'Polygon',coordinates:[m.walkArea.ring]})); }
assert(solid(sign*18.0)); }
assert(solid(0));assert.equal(c.cutPolygons.length,6); }); function faceHeights(geometry,x,z){ const hits=[]; for(let i=0;i<geometry.v.length;i+=24){ const v=geometry.v,dx=v[i+8]-v[i],dz=v[i+10]-v[i+2],ex=v[i+16]-v[i],ez=v[i+18]-v[i+2];
const det=dx*ez-dz*ex;if(Math.abs(det)<1e-8)continue; const a=((x-v[i])*ez-(z-v[i+2])*ex)/det,b=(dx*(z-v[i+2])-dz*(x-v[i]))/det; if(a>=0&&b>=0&&a+b<=1)hits.push(v[i+1]+a*(v[i+9]-v[i+1])+b*(v[i+17]-v[i+1])); }
return hits; }
test('the court roof light covers its opening once, with a raised octagonal centre',()=>{ const glass=rows.get('centennial-court-glazing')[0],lantern=rows.get('centennial-court-lantern')[0];
assert.equal(glass.meta[1],45);assert.deepEqual(Array.from(glass.m),Array.from(lantern.m)); let flat=0,raised=0; for(let z=-5.83;z<5.86;z+=.31)for(let x=-5.81;x<5.86;x+=.33){
const panels=faceHeights(glass.g,x,z),cap=faceHeights(lantern.g,x,z); assert.equal(panels.length+cap.length,1,'one pane at '+[x,z]); if(panels.length){flat++;assert.equal(panels[0],11.04);}else{raised++;assert.ok(cap[0]>11.29);} }
assert.ok(flat>900&&raised>200); });
test('both New Sun bridge landings are covered by dressed stone or a recessed joint',()=>{ const field=rows.get('new-sun-bridge-paving-field')[0].g,stones=rows.get('new-sun-bridge-paving-stones')[0].g;
const joints=rows.get('new-sun-bridge-paving-joints')[0].g; for(const [back,front,y,count] of [[48.40,58.64,1.34,9],[40.55,47.24,1.85,6]]){
for(const u of [back+.017,front-.019,back+(front-back)/count])for(const v of [24.213,28.713,30.762]){ const hits=[...faceHeights(field,u,v),...faceHeights(stones,u,v),...faceHeights(joints,u,v)];
assert.ok(hits.length>=1);assert.ok(hits.every(h=>h<=y+.00001&&h>=y-.00301)); assert.equal(new Set(hits.map(h=>Math.round(h*1000))).size,1); } } });
test('the baked walking index connects the outer and inner New Sun flights across both stone platforms',t=>{ const file=path.join(app,'assets/runtime-v46/scene/relief-walkways.json');
if(!fs.existsSync(file))return t.skip('The packaged walking surface index is generated by the site build'); ctx.atob=atob; const T=Y.CampusTerrain,bridge=Y.NewSunBridge,world=Y.StudentCenterSouth46.world;
const floor=(u,v)=>T.courtFloor(195,...world([u,v])); T.registerDecks(JSON.parse(fs.readFileSync(file,'utf8'))); try{ const top=floor(58.8,bridge.centre); assert.ok(Number.isFinite(top));
for(const [a,b,rise] of [[48.42,58.62,0],[41.25,47.22,.51]]){ for(let u=a;u<b;u+=.17)for(const v of [bridge.centre-2.73,bridge.centre,bridge.centre+3.44]){ const y=floor(u,v);
assert.ok(Number.isFinite(y)&&Math.abs(y-top-rise)<.004,'walk support at '+[u,v]); } } }finally{T.registerDecks(null);} });
test('both street flights and the lower north return support a foot at every staggered stone seam',t=>{ const file=path.join(app,'assets/runtime-v46/scene/relief-walkways.json');
if(!fs.existsSync(file))return t.skip('The packaged walking surface index is generated by the site build'); ctx.atob=atob; const terrain=Y.CampusTerrain,model=Y.StudentCenterSouth46,north=Y.NewSunNorthCourt;
const {upper,inner,top,landing,lower}=north; const floor=(u,v)=>terrain.courtFloor(195,...model.world([u,v])); terrain.registerDecks(JSON.parse(fs.readFileSync(file,'utf8'))); try{ const pad=floor(upper.start+.2,(upper.v0+upper.v1)*.5)-top;
const flights=[[upper,top,landing,(d,f)=>[upper.start-d,upper.v0+(upper.v1-upper.v0)*f]], [upper,top,landing,(d,f)=>[upper.start-d,2*Y.NewSunBridge.centre-(upper.v0+(upper.v1-upper.v0)*f)]],
[inner,landing,lower,(d,f)=>[inner.u0+(inner.u1-inner.u0)*f,inner.start+d]]]; for(const [flight,from,to,local] of flights){ const rise=(from-to)/flight.steps;
for(let i=1;i<flight.steps;i++)for(const f of [.08,.27,.5,.74,.92])for(const margin of [-.00002,0,.00002]){ const p=local(i*flight.tread+margin,f),h=floor(...p); const low=pad+from-i*rise,high=low+rise;
assert.ok(Number.isFinite(h)&&h>=low-.005&&h<=high+.001,'unsupported step boundary at '+p+': '+h); } } }finally{terrain.registerDecks(null);} });
test('the library east entrance follows its four stone treads and ends outside the doors',t=>{ const file=path.join(app,'assets/runtime-v46/scene/relief-walkways.json');
if(!fs.existsSync(file))return t.skip('The packaged walking surface index is generated by the site build'); ctx.atob=atob; const terrain=Y.CampusTerrain,floor=(x,z)=>terrain.courtFloor(1,x,z);
terrain.registerDecks(JSON.parse(fs.readFileSync(file,'utf8'))); try{ for(const z of [149.2,152.5,155.8]){ const apron=floor(37.45,z),landing=floor(31,z); assert.ok(Number.isFinite(apron)&&Number.isFinite(landing));
const heights=[36.93,36.58,36.22,35.87].map(x=>floor(x,z)); for(let i=0;i<4;i++)assert.ok(Math.abs(heights[i]-apron-.08207*(i+1))<.002); assert.ok(Math.abs(heights[3]-landing)<.001); assert.equal(floor(29.2,z),null); }
for(const z of [147.5,157.5])assert.equal(floor(34,z),null); }finally{terrain.registerDecks([]);} });
test('the plaza path passes the Float32 rim of the Centennial porch without entering unsupported space',t=>{ const file=path.join(app,'assets/runtime-v46/scene/relief-walkways.json');
if(!fs.existsSync(file))return t.skip('The packaged walking surface index is generated by the site build'); ctx.atob=H.createContext().atob; H.loadScripts(ctx,['walk-network']);
const viewer=fs.readFileSync(path.join(app,'src/app-v29.js'),'utf8'); vm.runInContext(viewer.split('/* Time-based orbit transitions')[0],ctx); const terrain=Y.CampusTerrain; terrain.registerDecks(JSON.parse(fs.readFileSync(file,'utf8')));
try{ const road=Y.CAMPUS.features.find(f=>f.properties.id==='way/1160812166'); const graph=H.buildRawNetwork([{points:road.geometry.coordinates,w:road.properties.width}]); const walker=Y.WalkNetwork.createWalker(Y.CAMPUS,{network:graph});
const p=[67.52374816089701,371.5326402831257],rim=[p[0]-.3,p[1]]; assert(walker.groundClear(p,.3),'lateral clearance at the edge of the stone'); const h=walker.surface(...rim);
assert(Number.isFinite(h));assert.equal(walker.cameraGround(...rim,Infinity),h); assert.equal(walker.surface(...rim,h-.01),-Infinity,'a higher floor cannot support a lower layer'); const closed=Y.CentennialPorch.walkArea.ring[0];
assert(!walker.allowed(closed),'the glazing and closed porch remain solid'); }finally{terrain.registerDecks(null);} }); }
// === ceramic-uv162.test.cjs ===
{ const crypto = require('node:crypto'), APP = H.APP, _uvChains = new Map(); const lateSrc = H.readSrc('m2c1-bake-late'); const uvStart = lateSrc.indexOf('// --- 2. Ceramic UV162'), uvEnd = lateSrc.indexOf('// --- 3. Jianzhai200');
assert.ok(uvStart >= 0 && uvEnd > uvStart, 'locate ceramic-uv162 block in m2c1-bake-late'); const uvBlock = '(function(Y){const A=Y.Architecture30,G=Y.Geo;\n' + lateSrc.slice(uvStart, uvEnd) + '\n})(YY);'; function capture(candidate,pick){
fs.writeSync(2,'ceramic162 capture '+pick+' '+(candidate?'candidate':'original')+' start\n'); if (!_uvChains.has(candidate)) {
const opts = candidate ? {} : { transform: (file, src) => file === 'src/m2c1-bake-late.js' ? src.slice(0, uvStart) + src.slice(uvEnd) : src }; _uvChains.set(candidate, H.loadIndexChain(opts)); }
const { Y } = _uvChains.get(candidate), f=Y.CAMPUS.features.find(f=>f.properties.pickId===pick),e=Object.create(Y.Engine.prototype),out=[];e.buckets=new Map();e.stats={instances:0};
const geoBufs=new WeakMap(),genBufs=new WeakMap(),checkedG=new Map();
const b=new Y.Builder({add(k,g,m,c,p,uv){Y.Engine.prototype.add.call(e,k,g,m,c,p,uv);const bucket=e.buckets.get(k);let vertices=geoBufs.get(bucket.geometry);if(!vertices){vertices=Buffer.from(bucket.geometry.v.buffer);geoBufs.set(bucket.geometry,vertices);}let seen=checkedG.get(k);if(!seen){seen=new WeakSet();checkedG.set(k,seen);}if(!seen.has(g)){let generated=genBufs.get(g);if(!generated){generated=Buffer.from(new Float32Array(g.v).buffer);genBufs.set(g,generated);}assert.ok(vertices.equals(generated),'same key cannot change cached geometry '+k);seen.add(g);}out.push({key:k,vertices,instance:Buffer.from(new Float32Array(bucket.instances.slice(-28)).buffer)});}});
const run=()=>Y.Landscape42.withElevation(b,f,()=>Y.Architecture30.render(b,f,(k,g,c,mat,id)=>b.e.add(k,g,Y.M.identity(),c,[mat,id,0,0])));run();const first=out.slice();out.length=0;if(pick!==403&&pick!==96){fs.writeSync(2,'ceramic162 capture '+pick+' '+(candidate?'candidate':'original')+' done\n');return first;}run();assert.equal(out.length,first.length);for(let i=0;i<out.length;i++){assert.equal(out[i].key,first[i].key);assert.ok(out[i].vertices.equals(first[i].vertices));assert.ok(out[i].instance.equals(first[i].instance));}fs.writeSync(2,'ceramic162 capture '+pick+' '+(candidate?'candidate':'original')+' done\n');return first;
}
function distinct(v,fields){const seen=new Set();for(let i=0;i<v.length;i+=32)seen.add(v.subarray(i,i+fields*4).toString('hex'));return seen.size;}
const allowed=new Set(['400-wing102-retained-math42-continuous-roof-400','math42-continuous-roof-401','math42-continuous-roof-402','math42-continuous-roof-403','v30-clipped-96-pagoda-#b0aa95|25|0']);
for(const pick of[96,400,401,402,403])test('real building '+pick+' keeps every live vertex bit, primitive order, instance and nonceramic UV; repeated small-case cache is stable',()=>{const old=capture(false,pick),fresh=capture(true,pick),changed=[];assert.equal(old.length,fresh.length);for(let i=0;i<old.length;i++){const a=old[i],b=fresh[i];assert.equal(a.key,b.key);assert.ok(a.instance.equals(b.instance));assert.equal(a.vertices.length,b.vertices.length);if(a.vertices.equals(b.vertices))continue;assert.ok(allowed.has(a.key),'unexpected geometry changed '+a.key);assert.equal(b.instance.readFloatLE(80),25);for(let j=0;j<a.vertices.length;j+=32)assert.ok(a.vertices.subarray(j,j+24).equals(b.vertices.subarray(j,j+24)),'position/normal or triangle order changed '+a.key);const before=distinct(a.vertices,8),after=distinct(b.vertices,8);assert.ok(after<before,'actual indexed reuse must improve');changed.push({key:a.key,triangles:a.vertices.length/96,before,after,rawHash:crypto.createHash('sha256').update(b.vertices).digest('hex')});}assert.equal(changed.length,1);console.log(JSON.stringify({pick,changed}));});
test('untargeted ceramic and other materials keep complete geometry and instance records',()=>{for(const pick of[115,165]){const old=capture(false,pick),fresh=capture(true,pick);assert.deepEqual(fresh,old);}});
test('mat25 producers stay explicit; position or normal one-bit differences are never treated as reusable vertices',()=>{for(const field of[0,3]){const vertices=Buffer.alloc(64);vertices.writeUInt32LE(1,32+field*4);assert.equal(distinct(vertices,6),2);}const vertices=Buffer.alloc(64);vertices.writeFloatLE(1,32+24);assert.equal(distinct(vertices,8),2);assert.equal(distinct(vertices,6),1);});
test('final-key gate preserves other materials, rejects mixed consumers and restores own/inherited emitters on success and failure',()=>{ const source=uvBlock,key='math42-continuous-roof-402';
for(const own of[false,true])for(const kind of['success','mixed','throw']){
const g={v:[1,2,3,0,1,0,.2,.8],detailWidth:.125},records=[],emit=function(...a){records.push(a);if(kind==='throw')throw Error('forced');},e=own?{add:emit}:Object.create({add:emit}),b={e};
const Y={Geo:{Geometry:class{constructor(){this.v=[]}}},Architecture30:{render(builder){builder.e.add('different-key',g,[],null,[31]);builder.e.add(key,g,[],null,[kind==='mixed'?31:25]);return'ok';}}};vm.runInNewContext(source,{YY:Y});
if(kind==='success'){assert.equal(Y.Architecture30.render(b,{properties:{pickId:402}}),'ok');assert.equal(records[0][1],g);assert.deepEqual(Array.from(records[1][1].v),[1,2,3,0,1,0,1,3]);assert.equal(records[1][1].detailWidth,.125);assert.deepEqual(g.v,[1,2,3,0,1,0,.2,.8]);}else assert.throws(()=>Y.Architecture30.render(b,{properties:{pickId:402}}),kind==='mixed'?/requires material25/:/forced/);
assert.equal(e.add,emit);assert.equal(Object.hasOwn(e,'add'),own); } }); }
// === distant-roofs.test.cjs ===
{ const {webcrypto,createHash}=require('node:crypto'); const app=process.env.PKU_APP_ROOT||path.join(__dirname,'..'),read=name=>fs.readFileSync(path.join(app,'src',name+'.js'),'utf8'); function load(){
const scope=vm.createContext({YY:{},Float32Array,Uint8Array,Uint16Array,Map,Set,crypto:webcrypto}); for(const n of ['distant-roof-data','distant-roofs'])vm.runInContext(read(n),scope); return scope.YY; }
function setup(){ const Y=load(),D=Y.DistantRoofs,key='016-tile-column-north',spec=D.describe(key),m=new Float32Array(28); for(const i of [0,5,10,15])m[i]=1;m[20]=25;m[21]=spec.owner;
const b={qualityKey:key,resource:{hash:spec.mesh[0],vertexBuffer:{}},data:m,count:1}; return {Y,D,b,spec,fit:D.fit(b)}; }
test('only certified original ceramic columns have a drawable recipe',()=>{ const {D,Y,b,spec,fit}=setup();assert.ok(fit);assert.equal(Y.DistantRoofData.meshes.length,86);
assert.equal(Object.keys(Y.DistantRoofData.columns).length,106);assert.equal(Y.DistantRoofData.patterns.length,6); assert.equal(D.describe('016-tile-hip-cuts-north'),null);assert.equal(D.describe('__proto__'),null);
for(const mesh of Y.DistantRoofData.meshes){ const n=mesh[3]*mesh[4]*3,original=Uint16Array.from({length:n},(_,i)=>n-i-1),reduced=D.indices(mesh,original),stride=mesh[3]*3;
assert.ok(reduced.length<n&&reduced.every(x=>x<n));assert.deepEqual(reduced.slice(0,stride),original.slice(0,stride)); assert.deepEqual(reduced.slice(-stride),original.slice(-stride));assert.equal(D.indices(mesh,new Uint16Array(n-1)),null);
assert.deepEqual(D.indices(mesh,null),Uint16Array.from(reduced,i=>n-i-1)); }
for(const [i,value] of [[20,6],[21,1],[22,1],[23,1],[1,.1],[5,-1],[10,-1],[11,.1],[12,Infinity]]){ const saved=b.data[i];b.data[i]=value;assert.equal(D.fit(b),null);b.data[i]=saved; }
b.resource.hash='changed';assert.equal(D.fit(b),null);delete b.resource.hash;b.roofColumnKey=b.qualityKey;delete b.qualityKey;assert.equal(D.fit(b).mesh,spec.mesh); });
test('off-axis perspective, oblique incidence, near clipping and model scale protect visible tile profiles',()=>{ const {D,b,fit}=setup();const vp=new Float32Array(16);vp[15]=800; assert.equal(D.subpixel(fit,[0,800,0],vp,1000),true);
assert.equal(D.subpixel(fit,[2600,800,0],vp,1000),false); assert.equal(D.subpixel(fit,[1000,200,0],vp,200),false); assert.equal(D.subpixel(fit,[0,13,0],vp,100),false); vp[15]=.5;assert.equal(D.subpixel(fit,[0,800,0],vp,1000),false);
vp[15]=800;b.data[0]=4;assert.equal(D.subpixel(D.fit(b),[0,800,0],vp,1000),false); const larger={...fit,mesh:fit.mesh.slice()};larger.mesh[5]=.5;assert.equal(D.subpixel(larger,[0,800,0],vp,1000),false); });
function fakeGL(){let i=0;return {removed:[],vaos:[],calls:[],createBuffer:()=>({number:++i}),deleteBuffer(v){this.removed.push(v);},deleteVertexArray(v){this.vaos.push(v);},bindVertexArray(){},bindBuffer(){},bufferData(){},drawElementsInstanced(...args){this.calls.push(args);}};}
const hex=a=>createHash('sha256').update(new Uint8Array(a.buffer,a.byteOffset,a.byteLength)).digest('hex');
test('republication and disposal retire custom handles and stale asynchronous proofs',async()=>{
const {D,b,spec}=setup(),r=b.resource,gl=fakeGL(),v=new Float32Array(8),ix=new Uint16Array(spec.mesh[3]*spec.mesh[4]*3).fill(0);r.uniqueVertexCount=1; spec.mesh[1]=hex(v);spec.mesh[2]=hex(ix);
await Promise.all([D.published(gl,r,'vertex',v),D.published(gl,r,'index',ix)]); const state=r.roofColumnState;assert.ok(state.vertex.ready&&state.index.indices.length>0);
const transferred=ix.slice(),beforeTransfer=D.published(gl,r,'index',transferred);structuredClone(transferred.buffer,{transfer:[transferred.buffer]}); await beforeTransfer;assert.ok(state.index.ready&&state.index.indices.length>0);
state.buffer='element';state.views.set(b,{passes:new Map([[0,{vao:'vao'}]])}); const bad=new Float32Array(v);bad[0]=1; const one=D.published(gl,r,'vertex',v),two=D.published(gl,r,'vertex',bad);await Promise.all([one,two]);
assert.equal(state.vertex.ready,false);assert.deepEqual(gl.removed,['element']);assert.deepEqual(gl.vaos,['vao']); const late=D.published(gl,r,'index',ix);D.release(gl,r);await late;assert.equal(r.roofColumnState,null); });
test('native upload can use a verified expanded stream; modified native geometry keeps the original',async()=>{ const {D,b,spec}=setup(),gl=fakeGL(),r={vertexCount:spec.mesh[3]*spec.mesh[4]*3},v=new Float32Array(r.vertexCount*8);
spec.mesh[0]=hex(v);await D.native(gl,b.qualityKey,r,v,null);assert.ok(r.roofColumnState.index.ready); v[0]=1;await D.native(gl,b.qualityKey,r,v,null);assert.ok(!r.roofColumnState.index?.ready); });
test('the main ceramic route replaces only a complete draw or its original instance runs',()=>{ const {D,b,fit}=setup(),g=fakeGL(),vp=new Float32Array(16);vp[15]=800;
const offsets=[],e={gl:g,qualityPreset:'high',state:{distantDetail:true},canvas:{height:1000},camera:{fov:1},instanceStreams:new Map([[0,{}]]), instanceVAO(view,pass,stream,offset,count){offsets.push([offset,count]);return {vao:1};}};
b.distantRoofFit=fit;b.vertexCount=2000;b.resource.roofColumnState={vertex:{ready:true},index:{ready:true,indices:new Uint16Array(24)},views:new Map()};
const draw=(ranges=null,runs=null)=>D.draw(e,b,{count:3,offset:56},vp,[0,800,0],ranges,runs); assert.equal(draw(null,[[1,1],[2,1]]),2);assert.deepEqual(offsets,[[84,1],[112,1]]);
assert.equal(draw([[3,18]]),false);assert.equal(draw([[0,2000]]),3); for(const k of ['selected','isolate','explode','inspectionMask']){e.state[k]=k==='inspectionMask'?{objectId:7}:1;assert.equal(draw(),false);delete e.state[k];}
for(const preset of ['low','medium']){e.qualityPreset=preset;assert.equal(draw(),false);}
e.qualityPreset='high';e.state.detailLOD=false;assert.equal(draw(),false);delete e.state.detailLOD; e.state.distantDetail=false;assert.equal(draw(),false);
assert.match(read('engine'),/pass===0&&active===this\.distantCeramic&&this\.distantCeramic&&!combinedBuckets&&!pageRange208&&b\.distantRoofFit/); });
test('ordinary High accepts only clear aerial views above the entire authenticated tile column',()=>{ const {D,b,spec}=setup(),g=fakeGL(),M=require(path.join(app,'src','math.js'));
const rows=new Float32Array(56);rows.set(b.data);rows.set(b.data,28); rows[13]=24;rows[28+13]=92;rows[28+5]=1.5; b.count=2;b.data=rows;b.distantRoofFit=D.fit(b);b.vertexCount=3*spec.mesh[3]*spec.mesh[4]; const top=92+1.5*spec.mesh[8][4];
assert.ok(Math.abs(b.distantRoofFit.box[4]-(top+.002))<1e-7); const native=Uint16Array.from({length:b.vertexCount},(_,i)=>i),indices=D.indices(spec.mesh,native);
b.resource.roofColumnState={vertex:{ready:true},index:{indices,ready:true},views:new Map()}; const s={distantDetail:false,detailLOD:true,weather:0},e={gl:g,qualityPreset:'high',state:s,canvas:{height:120},
camera:{fov:.8},instanceStreams:new Map([[0,{}]]),instanceVAO:()=>({vao:{}})}; function draw(y=top+181,x=0){ const eye=[x,y,1],vp=M.multiply(M.perspective(e.camera.fov,1.5,.25,5000),M.lookAt(eye,[0,top,0],[0,0,-1]));
return D.draw(e,b,{offset:0,count:2},vp,eye,null,null); }
assert.equal(draw(),2);assert.equal(g.calls[0][1],indices.length);assert.ok(indices.length<native.length); assert.equal(draw(top+180),false);assert.equal(draw(24+181),false); assert.equal(draw(top+200,1400),false);
e.canvas.height=8000;assert.equal(draw(),false);e.canvas.height=120; for(const [key,value] of [['firstPerson',true],['weather',1],['weather',2],['weather',3],['weather',undefined],
['distantDetail',undefined],['selected',4],['isolate',5],['explode',1],['inspectionMask',{objectId:3}],['detailLOD',false]]){ const original=s[key];s[key]=value;assert.equal(draw(),false,key);s[key]=original; }
b.resource.roofColumnState.vertex.ready=false;assert.equal(draw(),false);b.resource.roofColumnState.vertex.ready=true; s.distantDetail=true;s.weather=1;assert.equal(draw(top+170),2); }); }
// === footprint-contact.test.cjs ===
{ const {create,lift}=require('../tools/footprint-contact.cjs'); const transform=(x=0,y=0,z=0)=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1,0,0,0,1,24,422,0,0,0,0,1,1]); function quad(x0,x1,z0,z1,height){
const v=(x,z)=>[x,height(x,z),z,0,1,0,x/4,z]; const a=v(x0,z0),b=v(x0,z1),c=v(x1,z1),d=v(x1,z0);return [...a,...b,...c,...a,...c,...d]; }
function tris(v){const ls=[];for(let i=0;i<v.length;i+=24)ls.push([0,8,16].map(n=>v.slice(i+n,i+n+8)));return ls;}
test('a narrow mapped outline follows crossings of planes and a raised paving edge without filling its interior',()=>{ const row=transform(100,3,90),src=quad(0,4,0,.07,()=>.025),clip=create({v:src},row);
const ground=[...quad(100,104,90,90.07,x=>2.5+.25*(x-100)),...quad(100,104,90,90.07,()=>3), ...quad(103,104,90,90.07,()=>3.7)]; clip.sample(ground,transform(),[102,3,90,4,0]); const result=tris(clip.finish(row).v);let area=0;
for(const t of result){ const [a,b,c]=t;area+=Math.abs((b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]))/2; for(const p of t){assert.ok(p[2]>=0&&p[2]<.070001);assert.equal(p[6],p[0]/4);assert.equal(p[7],p[2]);}
const x=t.reduce((s,p)=>s+p[0]/3,0),y=t.reduce((s,p)=>s+p[1]/3,0)+3; assert.ok(Math.abs(y-(Math.max(3,2.5+.25*x,x>3?3.7:-Infinity)+lift))<1e-5); assert.ok(!(Math.min(...t.map(p=>p[0]))<2-1e-5&&Math.max(...t.map(p=>p[0]))>2+1e-5)); }
assert.ok(Math.abs(area-4*.07)<1e-6); });
test('an unsupported length is reported and other owners cannot be draped by mistake',()=>{ const source={v:quad(0,4,0,.07,()=>0)},row=transform(); const clip=create(source,row);clip.sample(quad(-1,2,-1,1,()=>0),row,[0,0,0,5,0]);
assert.throws(()=>clip.finish(row),/Missing drawn terrain/); row[21]=421;assert.throws(()=>create(source,row),/transform/); }); }
// === roof-courses.test.cjs ===
{ const context=vm.createContext({YY:{}}); for(const name of ['math','geometry','roof-courses'])
vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../src/'+name+'.js'),'utf8'),context); const {M,Geo:G,RoofCourses:R}=context.YY;
test('a tagged roof and its untagged eave copies keep their shared mesh',()=>{ const key='293-tile-column-main-west',edge=key+'-swept-10',curved=key+'-swept-9';
const aliases=R.sharedColumnKeys(new Map([[edge,{mesh:8}],[curved,{mesh:7}],[key,{mesh:8,qualityRole:'roof'}]]));
const direct=R.sharedColumnKeys(new Map([[edge,{geometry:{v:[1,-0]}}],[curved,{geometry:{v:[1,.01]}}],[key,{geometry:{v:[1,-0]},qualityRole:'roof'}]])); assert.deepEqual([...direct],[...aliases]); const rows=record(M.identity(),25);
assert.ok(R.ceramicColumn(edge,undefined,rows,aliases)); assert.equal(R.ceramicColumn(curved,undefined,rows,aliases),false); rows[20]=6;assert.equal(R.ceramicColumn(edge,undefined,rows,aliases),false); });
test('ceramic column indexing preserves ordered corners and shares opposite signs of zero only in normals',()=>{ const rows=record(M.identity(),25),key='016-tile-column-north'; assert.ok(R.ceramicColumn(key,'roof',rows));
const mixed=new Float32Array([...rows,...rows]);mixed[48]=6;assert.equal(R.ceramicColumn(key,'roof',mixed),false);
rows[22]=1;assert.equal(R.ceramicColumn(key,'roof',rows),false);assert.equal(R.ceramicColumn('016-tile-hip','roof',rows),false); const face=[0,0,0,0,1,-0,-0,0,1,0,0,-0,1,0,.25,0,1,0,1,2**-125,1,-0,.25,1];
const src=new Float32Array([...face,...face,...face,...face]);src[24+3]=-0;src[24+5]=0; const tile=R.indexColumn({v:src});assert.ok(tile);assert.equal(tile.vertices.length/8,3); for(let i=0;i<tile.indices.length;i++)for(let j=0;j<8;j++){
const orig=src[i*8+j],v=tile.vertices[tile.indices[i]*8+j]; assert.ok(Object.is(v,j>=3&&j<=5&&orig===0?0:orig)); }
assert.ok(Object.is(src[5],-0)&&Object.is(src[24+3],-0)); }); function record(m,material){ const a=new Float32Array(28);a.set(m);a[20]=material;a[21]=19;return a; }
function fixture(){ const g=new G.Geometry(),a=[-.5,0,-.5],b=[.5,0,-.5],c=[.5,0,.5],d=[-.5,0,.5],l=[-.36,1,0],r=[.36,1,0]; g.quad(l,r,b,a);g.tri(r,c,b);g.quad(r,l,d,c);g.tri(l,a,d);
const parts=new Map(),stream={data:new Float32Array(3*28)}; function add(key,data,material,v,offset){ const resource={vertexCount:v.length/8,roofVertices:new Float32Array(v)};
const b={count:data.length/28,primaryOpaque:true,uniformId:19,uniformMaterial:material,data,resource,vertexCount:resource.vertexCount}; const item={b,ranges:null,record:{offset,count:b.count}};R.tag(b,key);parts.set(key,item);return item; }
add('008-hip-north',record(M.transform([0,6,0],[30,2,10]),2),2,g.v,28); const slab=record(M.transform([0,5.875,0],[30,.25,10]),24);stream.data.set(slab,0); const cube=add('box',slab,24,G.box().v,0);
const columns=new Float32Array(56);columns.set(record(M.transform([-2,0,0]),25));columns.set(record(M.transform([2,0,0]),25),28); const vertices=new Float32Array(34*204*8); for(let i=0;i<34;i++)for(let k=0;k<204;k++){
const z=5-(i+(k%3===0?1:0))*5/34,p=(i*204+k)*8; vertices[p]=k%2===0?0:.25;vertices[p+1]=6.035+2*(5-z)/5;vertices[p+2]=z; }
const tiles=add('008-tiles176-north-south-column',columns,25,vertices,28); const invoke=(eye=[0,1,-60],floor=-Infinity)=>{ const vp=M.multiply(M.perspective(.8,1,.2,150),M.lookAt(eye,[0,7,0])); return R.apply(parts,stream,eye,vp,floor); };
return {parts,stream,cube,tiles,invoke}; }
test('the complete extent of every submitted tile instance must be behind the opaque hip',()=>{ const {tiles,invoke}=fixture(),hidden=invoke(); assert.ok(hidden>0);assert.equal(tiles.ranges.length,2);
const [[first,prefix],[suffix,tail]]=tiles.ranges; assert.equal(first,0);assert.ok(prefix>=204);assert.ok(tail>=204); assert.equal(suffix+tail,6936);assert.equal((suffix-prefix)*tiles.record.count/3,hidden);
const x=fixture();x.tiles.b.data[28+12]=90;assert.equal(x.invoke(),0); });
test('only the real slab instance in this pass can close a hip roof',()=>{ for(const invalidate of [x=>{x.stream.data[13]-=.002;},x=>{x.stream.data[12]+=.001;}, x=>{x.stream.data[21]=20;},x=>{x.cube.record.offset=28;},
x=>{x.cube.ranges=[[0,6]];},x=>{x.cube.b.resource.roofVertices[0]=0;}, x=>{x.parts.get('008-hip-north').b.resource.roofVertices[0]+=.001;}, x=>{x.tiles.b.resource.indexType='uint16';}]){
const f=fixture();invalidate(f);assert.equal(f.invoke(),0);assert.equal(f.tiles.ranges,null); } });
test('the mirrored clip plane and a camera inside the roof retain the original courses',()=>{ assert.equal(fixture().invoke([0,6.8,0]),0); assert.equal(fixture().invoke([0,1,-60],5.90),0);
const f=fixture();f.tiles.b.data[28+22]=1;assert.equal(f.invoke(),0); }); }
