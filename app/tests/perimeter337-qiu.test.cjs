const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const APP=path.resolve(__dirname,'..'),plain=v=>JSON.parse(JSON.stringify(v));
function setup(candidate){
 const ctx=vm.createContext({console,document:{createElement:()=>({getContext:()=>({scale(){}})})}});vm.runInContext('var YY={}',ctx);
 ctx.YY.CAMPUS=JSON.parse(fs.readFileSync(APP+'/data/campus.json','utf8'));
 for(const name of['math','geometry','footprints','models','eastgate-lions'])vm.runInContext(fs.readFileSync(APP+'/src/'+name+'.js','utf8'),ctx,{filename:name});
 const initial=plain(ctx.YY.CAMPUS.features.map(f=>({id:f.properties.id,pickId:f.properties.pickId,geometry:f.geometry}))),loaded=[];
 let inserted=false;
 for(const [,file]of fs.readFileSync(APP+'/index.html','utf8').matchAll(/script src="(src\/[^"]+\.js)"/g)){
  if(file==='src/perimeter337-qiu.js'){if(!candidate)continue;inserted=true;}
  const code=fs.readFileSync(APP+'/'+file,'utf8');
  if(file==='src/gates-v33.js'||/Y\.Gates33\.render/.test(code)){vm.runInContext(code,ctx,{filename:file});loaded.push(file);}
 }
 if(candidate)assert.ok(inserted,'candidate insertion point exists in actual page');
 return {Y:ctx.YY,initial,loaded};
}
function capture(Y,pick){const records=[],b=new Y.Builder({add:(key,g,m,col,meta)=>records.push({key,g,m,col,meta})}),f=Y.CAMPUS.features.find(f=>f.properties.pickId===pick);b.origin=[7,4,9];b.rotation=.3;b.id=55;b.anim=6;const old=[b.origin,b.rotation,b.id,b.anim],result=Y.Gates33.render(b,f);assert.deepEqual([b.origin,b.rotation,b.id,b.anim],old);return {records,b,f,result};}
const base=setup(false),current=setup(true),now=capture(current.Y,761);
function vertices(r){const out=[];for(let i=0;i<r.g.v.length;i+=8)out.push(current.Y.M.apply(r.m,[...r.g.v.slice(i,i+3),1]));return out;}
test('candidate remains active through every actual index gate wrapper and preserves map geometry',()=>{
 assert.equal(now.result.profile,'north-qiu-silver-scissor-extended-photo2023');
 assert.ok(current.loaded.includes('src/gate765-details.js'));assert.ok(current.loaded.includes('src/perimeter336-east.js'));
 assert.deepEqual(plain(current.Y.CAMPUS.features.map(f=>({id:f.properties.id,pickId:f.properties.pickId,geometry:f.geometry}))),plain(base.Y.CAMPUS.features.map(f=>({id:f.properties.id,pickId:f.properties.pickId,geometry:f.geometry}))));
 assert.equal(now.result.fullWidthVerified,false);assert.equal(now.result.currentAccessVerified,false);
 assert.match(now.f.properties.scopeNote,/机头位置和两端回墙未确认/);
});
test('all other gates retain exact rendered geometry and metadata',()=>{
 for(const pick of[763,765,766,767]){
  const a=capture(base.Y,pick),b=capture(current.Y,pick);
  assert.deepEqual(plain(a.records),plain(b.records));assert.deepEqual(plain(a.result),plain(b.result));assert.deepEqual(plain(a.f),plain(b.f));
 }
});
test('extended display joins existing fence ends and spans the mapped road without shifting source',()=>{
 const [x,z]=now.f.geometry.coordinates,vs=now.records.flatMap(vertices),fit=current.Y.Perimeter337Qiu.fit;
 assert.deepEqual(plain(now.f.geometry.coordinates),[470.028,452.521]);
 assert.ok(vs.every(p=>p.every(Number.isFinite)));
 assert.ok(vs.every(p=>p[0]>x+1&&p[0]<x+2.1),'mesh fits streetward existing ring, no extra west setback');
 for(const end of [fit.south,fit.north])assert.ok(vs.some(p=>Math.hypot(p[0]-end[0],p[2]-end[1])<.20),'paired metalwork straddles fitted fence endpoint');
 assert.ok(vs.some(p=>Math.abs(p[2]-z)<.2&&p[1]>.4),'extended photo pose intentionally crosses the road');
 assert.ok(Math.abs(Math.min(...vs.map(p=>p[1]))-.02)<1e-5);
 assert.ok(Math.max(...vs.map(p=>p[1]))<1.85,'no invented tall gatepost or arch');
 const wheels=vertices(now.records.find(r=>r.key.endsWith('wheels'))),onRoad=wheels.filter(p=>Math.abs(p[2]-(z-.09))<1.8);
 assert.ok(onRoad.length>0);assert.ok(Math.abs(Math.min(...onRoad.map(p=>p[1]))-.12)<1e-5,'road-supported wheels contact road surface');
 assert.equal(now.result.widthSource,'existing-fence-opening-fit');
});
test('display endpoints equal the adjacent actual fence-plan endpoints',()=>{
 for(const name of ['footprints','fences-v35']){
  const source=fs.readFileSync(APP+'/src/'+name+'.js','utf8');
  // Use the same namespace and loaded gate/boundary wrappers as real page order.
  vm.runInNewContext(source,{YY:current.Y});
 }
 const fit=current.Y.Perimeter337Qiu.fit,ends=current.Y.Fences35.plan(current.Y.CAMPUS).filter(r=>r.campus).flatMap(r=>[r.a,r.c]);
 for(const endpoint of[fit.south,fit.north])assert.ok(ends.some(p=>Math.hypot(p[0]-endpoint[0],p[1]-endpoint[1])<1e-6));
});
test('merged silver mesh and wheels keep finite unit normals, 761 picks and cached detailed geometry',()=>{
 assert.equal(now.records.length,2,'two material meshes instead of many uploaded tiny pieces');
 for(const r of now.records){assert.equal(r.meta[1],761);assert.ok(r.g.v.length>1000);for(let i=0;i<r.g.v.length;i+=8){assert.ok(r.g.v.slice(i,i+8).every(Number.isFinite));assert.ok(Math.abs(Math.hypot(...r.g.v.slice(i+3,i+6))-1)<1e-6);}}
 const original=now.records.map(r=>r.g);current.Y.Gates33.render(now.b,now.f);assert.equal(now.records[2].g,original[0]);assert.equal(now.records[3].g,original[1]);
});
test('failed emission restores caller transforms and IDs',()=>{
 const b=new current.Y.Builder({add(){throw Error('capture failed')}});b.origin=[3,7,11];b.rotation=.9;b.id=71;b.anim=4;const old=[b.origin,b.rotation,b.id,b.anim];assert.throws(()=>current.Y.Gates33.render(b,now.f),/capture failed/);assert.deepEqual([b.origin,b.rotation,b.id,b.anim],old);
});
test('visitor search distinguishes the two map-named Qiu gates and colours only the southern boom cabinets',()=>{
 const {Y}=setup(true),get=id=>Y.CAMPUS.features.find(f=>f.properties.pickId===id);
 const north=get(761),south=get(767),positions=[north,south].map(f=>plain(f.geometry));
 const script='src/qiu-places.js';
 assert(fs.readFileSync(APP+'/index.html','utf8').includes('<script data-runtime-only src="'+script+'"></script>'));
 vm.runInNewContext(fs.readFileSync(APP+'/'+script,'utf8'),{YY:Y});
 assert.equal(north.properties.label,'邱门（邱德拔北广场东侧）');assert.equal(south.properties.label,'燕园大厦门');
 for(const gate of [north,south])assert(gate.properties.aliases.includes('邱门'));
 assert.deepEqual([north,south].map(f=>plain(f.geometry)),positions);
 const from='#c1c7bf',to='#46525e',southBoxes=capture(Y,767).records.filter(r=>r.key==='box'&&r.col===from&&r.meta[0]===29);
 assert.equal(southBoxes.length,2);
 vm.runInNewContext(fs.readFileSync(APP+'/src/site-fabric.js','utf8'),{YY:Y});
 Y.SiteFabric.configure(JSON.parse(fs.readFileSync(APP+'/data/site-survey.json')),JSON.parse(fs.readFileSync(APP+'/data/facade-finishes.json')));
 const rows=new Float32Array(28*3);
 for(const [i,owner] of [767,761,767].entries()){
  const j=i*28;rows.set(Y.M.color(from),j+16);rows[j+20]=i===2?24:29;rows[j+21]=owner;
 }
 Y.SiteFabric.paint('box',rows);
 const colourAt=i=>Array.from(rows.slice(i*28+16,i*28+19),v=>Math.round(v*255));
 const rgb=h=>Array.from(Y.M.color(h),v=>Math.round(v*255)).slice(0,3);
 assert.deepEqual(colourAt(0),rgb(to));assert.deepEqual(colourAt(1),rgb(from));assert.deepEqual(colourAt(2),rgb(from));
});
test('the live and baked roller fit retains all 34 axle centres, road contact and the two scissor screens',()=>{
 const {Y}=setup(true),records=capture(Y,761).records;
 for(const name of['visibility','qiu-north-plaza','site-fabric']){
  vm.runInNewContext(fs.readFileSync(APP+'/src/'+name+'.js','utf8'),{YY:Y,Float32Array});
 }
 const before=records.find(r=>r.key.endsWith('-wheels')),row=new Float32Array(28);
 row.set(before.m);row.set([29,761,0,0],20);
 const fit=Y.SiteFabric.fitCourtyard(before.key,row,before.g);
 assert.equal(fit.count,34);assert.equal(fit.data.length,34*28);
 assert.equal(Y.SiteFabric.fitCourtyard('perimeter337-qiu-scissors',row,before.g),null);
 const src=before.g.v,out=fit.geometry.v,sides=12,perWheel=20*sides*3*8;
 assert.equal(out.length,perWheel,'all 34 wheels share one mesh of 240 triangles');
 // Compare every original wheel in world coordinates, independently of the
 // fitted row order. The gate has one relief anchor for all 34 instances.
 function extent(v,offset,n,matrix){
  const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
  for(let i=offset;i<offset+n;i+=8){
   const p=Y.M.apply(matrix,[v[i],v[i+1],v[i+2],1]);
   for(let axis=0;axis<3;axis++){lo[axis]=Math.min(lo[axis],p[axis]);hi[axis]=Math.max(hi[axis],p[axis]);}
  }
  return [...lo,...hi];
 }
 const want=Array.from({length:34},(_,i)=>extent(src,i*src.length/34,src.length/34,row));
 const got=Array.from({length:34},(_,i)=>extent(out,0,out.length,fit.data.subarray(i*28,i*28+16)));
 for(const b of want)assert.ok(got.some(g=>g.every((p,k)=>Math.abs(p-b[k])<.00005)),'each original wheel retains its six outer limits');
 for(let i=0;i<fit.data.length;i+=28)assert.deepEqual([...fit.data.subarray(i+16,i+28)],[...row.subarray(16,28)]);
 assert.ok(JSON.parse(fs.readFileSync(APP+'/data/campus-relief.json')).anchors.some(([id])=>id===761));
 const endPlanes=new Set();
 for(let i=0;i<out.length;i+=8){
  endPlanes.add(Math.round(out[i+2]/.035*1000));
  assert.ok(Math.abs(Math.hypot(...out.slice(i+3,i+6))-1)<1e-6);
 }
 assert.deepEqual([...endPlanes].sort((a,b)=>a-b),[-1000,-962,-923,-892,892,923,962,1000]);
 assert.ok(fs.readFileSync(APP+'/tools/bake-site-fabric.cjs','utf8').includes('b.key===Y.QiuNorthPlaza.wheelKey'));
 const wrong=row.slice();wrong[21]=767;
 assert.equal(Y.SiteFabric.fitCourtyard(before.key,wrong,before.g),null);
});
