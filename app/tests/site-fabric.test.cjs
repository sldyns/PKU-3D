const {test}=require('node:test');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=path.resolve(__dirname,'..'),c=vm.createContext({YY:{},Float32Array,Uint32Array,Map,Set});
const read=name=>fs.readFileSync(path.join(app,name),'utf8');
for(const f of ['math','geometry','visibility','site-fabric'])vm.runInContext(read('src/'+f+'.js'),c);
const S=c.YY.SiteFabric,fit=JSON.parse(read('data/site-survey.json')),finishes=JSON.parse(read('data/facade-finishes.json'));
const record=(id,mat,hex)=>{const a=new Float32Array(28);a[0]=a[5]=a[10]=a[15]=1;a.set([...c.YY.M.color(hex),1,mat,id],16);return a;};
test('the middle West Gate hinge stones alone leave the shared box stream',()=>{
 const positions=[7,-1,4,-7,1,-4];
 const rows=new Float32Array(28*positions.length);
 const spatial=new Float32Array(5*positions.length);
 for(const [i,x] of positions.entries()){
  const row=record(54,10,'aaa79a');
  row[0]=.43*.62689834;row[5]=.43*.96902876;row[10]=.67*.84859166;row[12]=x;
  rows.set(row,i*28);spatial.fill(i,i*5,i*5+5);
 }
 const fit=S.fitWestGateStones(rows,{v:[]},spatial);
 assert.equal(fit.count,4);
 assert.deepEqual(Array.from({length:4},(_,i)=>fit.data[i*28+12]),[7,4,-7,-4]);
 assert.deepEqual(Array.from({length:4},(_,i)=>fit.spatial[i*5]),[0,2,3,5]);
});
test('only the two photographed west-facing fields replace their diamonds and centre marks',()=>{
 const mesh=c.YY.Geo.box(),row=(x,z,part,id=54)=>{
  const m=record(id,20,'888888');
  m[0]=.013;m[2]=1;m[8]=-1;m[10]=.013;m[12]=x;m[13]=3.9246;m[14]=z;m[23]=part;
  return m;
 };
 const passage=[-464.66,-138.51],window=[-464.61,-134.88],back=[-457.82,-138.60],next=[-464.64,-136.70];
 const pack=rows=>Float32Array.from(rows.flatMap(r=>Array.from(r)));
 const kept=[row(...back,1.48),row(...next,1.49),row(...passage,1.48,55)];
 const diamonds=pack([kept[0],row(...passage,1.48),row(...passage,1.49),kept[1],row(...window,1.48),row(...window,1.49),kept[2]]);
 const fit=S.fitCourtyard('v30-v9-painted-diamond',diamonds,mesh);
 assert.deepEqual(fit.data,pack(kept));assert.equal(fit.count,3);
 const gold=[row(...passage,1.50),row(...window,1.50)],other=[row(...back,1.50),row(...next,1.50),row(...passage,1.46)];
 const source=pack([other[0],gold[0],other[1],gold[1],other[2]]);
 const bounds=Float32Array.from({length:25},(_,i)=>i);
 const boxes=S.fitSharedBoxes(source,mesh,bounds);
 assert.deepEqual(boxes.data,pack(other));assert.deepEqual([...boxes.spatial],[...bounds.slice(0,5),...bounds.slice(10,15),...bounds.slice(20)]);
 function fields(rows){
  const out=[];S.emitWestGateFields({add(key,g,m,colour,meta){out.push({key,g,m,colour,meta});}},rows);return out;
 }
 const out=fields(source);
 assert.equal(out.length,4);assert.equal(new Set(out.map(r=>r.key)).size,1);assert.equal(new Set(out.map(r=>r.g)).size,1);
 assert.deepEqual(out.map(r=>Array.from(r.m)),fields(Array.from(source)).map(r=>Array.from(r.m)));
 assert.ok(out.every(r=>r.meta[1]===54&&r.m[8]<-.99));assert.equal(fields(pack(other)).length,0);
 for(const [rim,face] of [[out[0],out[1]],[out[2],out[3]]]){
  assert.ok(face.m[12]<rim.m[12]);assert.ok(Math.abs(face.m[13]-3.9246)<1e-5);
  const v=face.g.v;assert.equal(v.length/24,20);
  const rowWidth=y=>{const xs=[];for(let i=0;i<v.length;i+=8){assert.equal(v[i+2],0);assert.ok(v[i+5]>.999);if(v[i+1]===y)xs.push(v[i]);}return Math.max(...xs)-Math.min(...xs);};
  assert.ok(Math.abs(rowWidth(.25)/rowWidth(0)-.95)<1e-6);
  assert.ok(Math.abs(rowWidth(-.25)/rowWidth(0)-.95)<1e-6);
 }
});
test('separate West Gate paintings keep their left-right order, normal and colours in one shared bucket',()=>{
 const passage=record(54,20,'888888'),lattice=passage.slice();
 for(const [r,x,z] of [[passage,-464.66,-138.51],[lattice,-464.61,-134.88]]){
  r[0]=0;r[2]=1;r[8]=-1;r[10]=0;r[12]=x;r[13]=3.9246;r[14]=z;r[23]=1.5;
 }
 const out=[],data=Float32Array.from([...passage,...lattice]);
 const fields={passage:{background:'#727a70',layers:[{color:'#183535',triangles:[[.1,.2,.6,.22,.4,.5]]}]},
  lattice:{background:'#948366',layers:[{color:'#796440',triangles:[[.7,.2,.6,.6,.8,.45]]}]}};
 c.YY.WestGatePaintedScenes={fields};
 try{S.emitWestGateFields({add(key,g,m,colour){out.push({key,g,m,colour});}},data);}
 finally{delete c.YY.WestGatePaintedScenes;}
 const art=out.filter(r=>r.key==='west-gate-painted-scenes');
 assert.deepEqual(art.map(r=>r.colour),['#183535','#796440']);assert.equal(art[0].g,art[1].g);
 assert.equal(art[0].g.v.length,24);
 for(const [i,field] of Object.values(fields).entries()){
  const face=out.find(r=>r.colour===field.background).m,m=art[i].m,t=field.layers[0].triangles[0];
  const at=(x,y)=>[0,1,2].map(k=>face[k+12]+face[k]*(x-.5)+face[k+4]*(y-.5)+.002*face[k+8]);
  const expected=[at(t[0],t[1]),at(t[2],t[3]),at(t[4],t[5])];
  for(const [x,y] of [[0,0],[1,0],[0,1]]){
   const p=[0,1,2].map(k=>m[k+12]+x*m[k]+y*m[k+4]);
   assert.ok(expected.some(q=>q.every((v,k)=>Math.abs(v-p[k])<4e-5)));
  }
  const normal=[m[1]*m[6]-m[2]*m[5],m[2]*m[4]-m[0]*m[6],m[0]*m[5]-m[1]*m[4]];
  assert.ok(normal[0]<0&&m[8]===-1);
 }
});
test('both photographed paint fields stay inside their own gilt rims',()=>{
 const fields=JSON.parse(read('data/west-gate-painted-scenes.json')).fields;
 const edge=[[0,.431],[.07,.453],[.17,.460],[.25,.475],[.37,.495],[.50,.50]];
 assert.deepEqual(Object.keys(fields).sort(),['lattice','passage']);
 assert.notEqual(fields.lattice.source,fields.passage.source);
 for(const field of Object.values(fields)){
  assert.match(field.background,/^#[a-f0-9]{6}$/i);assert.ok(field.layers.length);
  for(const layer of field.layers){
   assert.match(layer.color,/^#[a-f0-9]{6}$/i);assert.ok(layer.triangles.length);
   for(const t of layer.triangles){
    assert.equal(t.length,6);
    for(let i=0;i<6;i+=2){
     const x=t[i],y=t[i+1],h=Math.min(y,1-y);assert.ok(Number.isFinite(x)&&h>=0);
     const j=edge.findIndex(([height])=>height>=h),[a,w]=edge[Math.max(0,j-1)],[b,W]=edge[j];
     assert.ok(Math.abs(x-.5)<=w+(W-w)*(b===a?0:(h-a)/(b-a)),'paint must remain inside the field');
    }
   }
  }
 }
});
test('the six East Gate piers share a stone cap with a raised corner and recessed collar',()=>{
 const piers=new Float32Array(6*28);
 for(let i=0;i<6;i++)piers.set(record(764,10,'d0d1c6'),i*28);
 const result=S.fitCourtyard('gate40-cap',piers,{v:[]}),v=result.geometry.v;
 assert.equal(result.data,piers);assert.equal(result.count,6);assert.equal(result.spatial.length,30);
 const at=(x,z,y)=>{for(let i=0;i<v.length;i+=8)if(Math.abs(v[i]-x)<1e-5&&Math.abs(v[i+2]-z)<1e-5&&Math.abs(v[i+1]-y)<1e-5)return true;return false;};
 assert.ok(at(0,-.50,0)&&at(.50,-.50,.046),'the photographed eave tips rise above the centre of each side');
 const collar=Array.from({length:v.length/8},(_,i)=>v[8*i+1]).filter(y=>y>1.1);
 assert.ok(Math.abs(Math.max(...collar)-1.21)<1e-5);
 const other=piers.slice();other[21]=765;assert.throws(()=>S.fitCourtyard('gate40-cap',other,{v:[]}),/east gate/);
});
test('the stadium tint reaches the track and both grass surfaces while retaining lines and the shot-put sector',()=>{
 S.configure(fit,finishes);
 for(const [key,id,mat,before,after] of [
  ['sport-248',248,22,'b79078','b45556'],['track40-infield',248,0,'88a58a','6c9657'],
  ['sport-488',488,0,'91aa93','6c9657'],['sport-759',759,0,'91aa93','91aa93'],
  ['track40-lanes',248,10,'ece9d9','ece9d9']
 ]){
  const row=record(id,mat,before),expected=record(id,mat,after);
  S.paint(key,row);assert.deepEqual(row,expected);
 }
});
test('calibration is per owner, original pigment and material, and safe under repeated publication',()=>{
 S.configure(fit,finishes);
 const arr=new Float32Array(84);arr.set(record(44,5,'526e67'));arr.set(record(244,5,'526e67'),28);arr.set(record(44,5,'020304'),56);
 const untouched=arr.slice(28,56);S.paint('013-east-windows-box',arr);
 assert.deepEqual([...arr.slice(16,19)],Array.from(new Float32Array(c.YY.M.color('506978'))));
 assert.equal(arr[19],6);assert.deepEqual(arr.slice(28,56),untouched);assert.equal(arr[72],Math.fround(2/255));
 const once=arr.slice();S.paint('013-east-windows-box',arr);assert.deepEqual(arr,once);
});
test('northern common posts require identical 28-word transform and finish, ID and five bounds words',()=>{
 const a=record(67,9,'696969'),rows=new Float32Array(4*28);for(let i=0;i<4;i++)rows.set(a,i*28);
 rows[2*28+21]=68;const sp=new Float32Array(20);sp[15]=-0;
 const fit=S.filterPosts('north336-rail-post',rows,sp);
 assert.equal(fit.count,3);assert.deepEqual([...fit.data.filter((_,i)=>i%28===21)],[67,68,67]);
 assert(Object.is(fit.spatial[10],-0));assert.equal(S.filterPosts('other',rows,sp),null);
});
test('profiled original boxes retain outside extents and outward winding',()=>{
 const rows=record(44,5,'526e67');rows[0]=.08;rows[5]=3;rows[10]=3.8;
 const spec=S.bevelSpec('013-east-windows-box',rows);assert(spec&&spec[2]<=.012/3.8+1e-8);
 assert.equal(S.bevelSpec('013-east-windows-box',record(48,5,'526e67')),null);
 const v=S.bevelBox(spec).v;for(let axis=0;axis<3;axis++){const pts=v.filter((_,i)=>i%8===axis);assert.equal(Math.min(...pts),-.5);assert.equal(Math.max(...pts),.5);}
 for(let i=0;i<v.length;i+=24){const center=[0,1,2].map(k=>(v[i+k]+v[i+8+k]+v[i+16+k])/3);assert(c.YY.M.dot(center,v.slice(i+3,i+6))>0);}
});
test('the two adjoining mapped roads, outdoor stair segments, selected crowns and conservative roof samples are registered separately',()=>{
 assert.deepEqual([...new Set(fit.pavements.map(s=>s[0]))].sort((a,b)=>a-b),[36,88]);
 assert.deepEqual([...new Set(fit.curbs.map(s=>s[0]))].sort((a,b)=>a-b),[36,88]);
 assert.equal(new Set(fit.stepRuns.map(a=>a[0])).size,34);
 assert.deepEqual(fit.willows,[800011,800153,800200,800249,800366,800422,800504,850209,850210,850240,850243,850247,850248,850252,850260,850292,800583,800574]);
 assert.equal(new Set(fit.roofFactors.map(a=>a[0])).size,127);
 for(const row of fit.roofFactors)assert(row.slice(1).every(n=>Number.isInteger(n)&&n>=890&&n<=1160));
});
test('a fitted canopy keeps its root and measured height across wood and leaves, with new native bounds',()=>{
 vm.runInContext(read('src/visibility.js'),c);
 S.configure(fit,finishes,[[812345,2048,860,1219]]);
 const a=record(812345,45,'64804d');a[0]=a[5]=a[10]=10;a.set([25,1,11],12);
 const geom=c.YY.Geo.box(),sp=c.YY.Visibility.prepare(a,geom),f=S.fitCrowns('tree46-broad-1-light',a,sp,geom);
 assert.equal(f.data[5],10);assert.deepEqual(f.data.slice(12,16),a.slice(12,16));
 assert.deepEqual(f.spatial,c.YY.Visibility.prepare(f.data,geom));assert.equal(f.data[19],7);assert.equal(a[19],1);
 assert(Math.abs(Math.hypot(f.data[0],f.data[2])-10*860/1024)<.00001);
});
test('ordered group compaction preserves full source words, LOD counts, selection and tangent plane cases',()=>{
 vm.runInContext(read('src/visibility.js'),c);
 const src=read('src/engine.js'),f=src.slice(src.indexOf('function groupRunProof'),src.indexOf('const HighVisibilityBatch='));
 vm.runInContext('(function(Y){'+f+';YY.groupTest={groupRunProof,gatherGroups};})(YY)',c);
 const n=608,rows=new Float32Array(n*28),sp=new Float32Array(n*5);
 for(let k=0;k<n;k++){
  const a=record(k%19===0?0:12, k%8===0?38:k%5===0?21:18,'82957d');
  a[12]=(k%64)*.4+Math.floor(k/64)*18;a[13]=k%3;a[14]=k%13;rows.set(a,k*28);
  sp.set([a[12],a[13],a[14],1+k%6,.05+(k%9)*.46],k*5);
 }
 const b={count:n,data:rows,spatial:sp,detailWidth:0};c.YY.Visibility.compile(b);assert(c.YY.groupTest.groupRunProof(b));
 for(const d of [1,7.9999,24,31.9999,78,193]){
  const planes=[[1,0,0,-d],[-1,0,0,d+64],[0,0,1,-5]],eye=[d+10,4,280];
  for(const selected of [0,12])for(const focal of [72,360]){
   const s={explode:0,isolate:0,selected,vegetation:true,detailLOD:true},a={data:new Float32Array(84),used:28},z={data:new Float32Array(84),used:28};
   const orig=c.YY.Visibility.select(b,planes,eye,focal,s,a,true,true),result={};
   assert.equal(c.YY.groupTest.gatherGroups(b,planes,eye,focal,s,z,result,[]),result);
   assert.equal(orig.count,result.count);assert.equal(orig.culled,result.culled);
   const length=28+orig.count*28;assert.deepEqual(z.data.slice(0,length),a.data.slice(0,length));
  }
 }
 rows[21]=950035;assert.equal(c.YY.groupTest.groupRunProof(b),false);
});

test('the science east entrance retains the open portal and a continuous walkable forecourt',()=>{
 const scope=vm.createContext({YY:{},Float32Array,Uint32Array,Map,Set});
 for(const name of ['math','geometry','site-fabric','campus-terrain'])vm.runInContext(read('src/'+name+'.js'),scope);
 const y=scope.YY;
 y.CAMPUS={features:[]};
 y.Landscape42={elevation:()=>0};
 y.Science3EastLettering=JSON.parse(read('data/science3-east-lettering.json'));
 assert.equal(y.Science3EastLettering.text,'地球与空间科学学院');
 y.SiteFabric.configure({roofFactors:[],pavements:[],stepRuns:[],curbs:[],willows:[]},{});
 const rows=[];
 y.SiteFabric.emit({add:(key,g,m,colour,meta)=>rows.push({key,g,m,meta})},[],[]);
 const name=rows.find(r=>r.key==='site-science3-name');
 assert.ok(name&&name.g.v.length>2400&&rows.every(r=>r.meta[1]===8));
 for(let j=0;j<name.g.v.length;j+=8)assert.ok(name.g.v[j+1]>4.85&&name.g.v[j+1]<5.45);
 const paving=rows.filter(r=>r.key.startsWith('site-walk-science3-'));
 assert.equal(paving.length,2);
 let area=0;
 for(const {key,g} of paving){
  assert.ok(y.CampusTerrain.deckTop(key)&&y.CampusTerrain.isSurface(key));
  for(let j=0;j<g.v.length;j+=24){
   const [a,b,c]=[0,8,16].map(k=>g.v.slice(j+k,j+k+3));
   const normal=y.M.cross(y.M.sub(b,a),y.M.sub(c,a));
   assert.ok(normal[1]>0);area+=normal[1]/2;
  }
 }
 assert.ok(Math.abs(area-17.3*(14.25-4))<.001);
});
test('the island footbridge has five open lintels, six coursed supports and adjoining banks',()=>{
 const scope=vm.createContext({YY:{},Float32Array,Set,Map});
 for(const f of ['math','geometry','visibility','island-bridge-stonework','site-fabric'])vm.runInContext(read('src/'+f+'.js'),scope);
 const y=scope.YY,rows=[];
 y.CAMPUS={features:[{properties:{id:'heritage/lake-flat-bridge',pickId:1110,centre:[-80.775,-194.399]}}]};
 y.Landscape42={elevation:()=>0};
 y.SiteFabric.configure({roofFactors:[],pavements:[],stepRuns:[],curbs:[],willows:[]},{});
 y.SiteFabric.emit({add:(key,g,m,col,meta)=>rows.push({key,g,m,id:meta[1]})},[],[]);
 const lintels=rows.filter(r=>r.key==='site-flat-bridge-lintel');
 assert.equal(lintels.length,5);assert.equal(rows.filter(r=>r.key==='site-flat-bridge-scroll').length,5);
 assert.equal(rows.filter(r=>r.key==='site-flat-bridge-pier-course').length,18);
 assert.ok(rows.some(r=>r.key==='site-walk-island-abutments')&&rows.some(r=>r.key==='site-flat-bridge-banks'));
 assert.ok(rows.every(r=>r.id===1110));
 for(let i=1;i<5;i++)assert.ok(Math.abs(lintels[i].m[14]-lintels[i-1].m[14]-1.43)<.0001);
 for(const {g} of lintels)for(let i=1;i<g.v.length;i+=8)assert.ok(g.v[i]>.94&&g.v[i]<1.3);
});
test('the bridge-side forsythia grows on island land and opens its flowers before its leaves',()=>{
 const scope=vm.createContext({YY:{},Float32Array,Set,Map});
 for(const name of ['data','math','geometry','models','footprints','architecture-v30','landscape-v42','site-fabric'])vm.runInContext(read('src/'+name+'.js'),scope);
 const y=scope.YY,island=y.CAMPUS.features.find(f=>f.properties.id==='precinct/531');
 const bridge=y.CAMPUS.features.find(f=>f.properties.id==='heritage/lake-flat-bridge');
 const path=y.CAMPUS.features.find(f=>f.properties.id==='way/304218700');
 y.CAMPUS={features:[island,bridge]};y.SiteFabric.configure({roofFactors:[],pavements:[],stepRuns:[],curbs:[],willows:[]},{});
 const groups=new Map();
 y.SiteFabric.emit({add:(key,g,m,col,meta)=>{
  if(!key.startsWith('site-forsythia-'))return;
  assert.equal(meta[1],island.properties.pickId);
  assert.ok(y.Footprints.inside([m[12],m[14]],island.geometry));assert.ok(m[12]>bridge.properties.centre[0]);
  assert.ok(Math.abs(m[13]-y.Landscape42.elevation(m[12],m[14])-.018)<.0001);
  const line=path.geometry.coordinates,p=[m[12],m[14]];
  assert.ok(Math.min(...line.slice(1).map((b,i)=>y.Footprints.distSegment(p,line[i],b)))>path.properties.width/2);
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push([m[12],m[14],g.plantSeasons]);
 }},[],[]);
 const parts=['canes','flowers','leaves'].map(k=>groups.get('site-forsythia-'+k));
 assert.ok(parts.every(p=>p.length===5));
 for(let i=0;i<5;i++){
  assert.deepEqual(parts.map(p=>p[i].slice(0,2)),[parts[0][i].slice(0,2),parts[0][i].slice(0,2),parts[0][i].slice(0,2)]);
  assert.deepEqual(parts.map(p=>p[i][2]),[15,1,6]);
 }
});
test('the registered island willow has low, over-water shoots in each canopy detail level',()=>{
 const scope=vm.createContext({YY:{},Float32Array,Set,Map});
 for(const name of ['data','math','geometry','models','footprints','trees-v46','site-fabric'])vm.runInContext(read('src/'+name+'.js'),scope);
 const y=scope.YY,island=y.CAMPUS.features.find(f=>f.properties.id==='precinct/531');
 y.CAMPUS={features:[island]};y.Landscape42={elevation:()=>.8};
 y.SiteFabric.configure({roofFactors:[],pavements:[],stepRuns:[],curbs:[],willows:[800011],willowRoots:[[800011,-17.84,-188.16,11.8]]},{});
 const entry={id:800011,height:12.3,point:[-17.84,-188.16],type:'broad'},rows=[];
 y.SiteFabric.emit({add:(key,g,m,col,meta)=>rows.push({key,g,m,meta})},[entry],[]);
 const leaf=rows.find(r=>r.key==='site-willow-3-light');assert.equal(leaf.meta[1],800011);
 assert.equal(rows.filter(r=>r.key.startsWith('site-willow-')).length,3);
 assert.ok(y.Footprints.inside([leaf.m[12],leaf.m[14]],island.geometry));
 for(const g of [leaf.g,...leaf.g.qualityLods]){
  let low=Infinity,landward=0;
  for(let i=0;i<g.v.length;i+=8){
   if(g.v[i+7]>-6||g.v[i+1]>.3)continue;
   const q=y.M.apply(leaf.m,[g.v[i],g.v[i+1],g.v[i+2],1]);
   if(y.Footprints.inside([q[0],q[2]],island.geometry))landward++;
   else low=Math.min(low,q[1]-.5);
  }
  assert.ok(low>.015&&low<.35,'water clearance '+low);assert.ok(landward>0);
 }
});
test('north-bank reed roots stay inside the lake below water with stable wind anchors',()=>{
 const scope=vm.createContext({YY:{},Float32Array,Set,Map});
 for(const name of ['data','math','geometry','models','footprints','site-fabric'])vm.runInContext(read('src/'+name+'.js'),scope);
 const y=scope.YY,lake=y.CAMPUS.features.find(f=>f.properties.id==='way/838526031');
 y.CAMPUS={features:[lake]};y.Landscape42={elevation:()=>0};
 y.SiteFabric.configure({roofFactors:[],pavements:[],stepRuns:[],curbs:[],willows:[]},{});
 const rows=[];
 y.SiteFabric.emit({add:(key,g,m,col,meta)=>rows.push({key,g,m,meta})},[],[]);
 assert.ok(rows.length>20&&rows.every(r=>r.key.startsWith('site-north-reeds-')));
 assert.equal(new Set(rows.map(r=>r.g)).size,3);
 for(const {g,m,meta} of rows){
  assert.deepEqual([...meta],[3,252,1,0]);assert.ok(y.Footprints.inside([m[12],m[14]],lake.geometry));
  assert.ok(m[14]<-240&&m[14]>-248&&m[12]>-21&&m[12]<20);
  assert.ok(Math.abs(m[13]-.5*m[5]-.16)<1e-5);
 }
 for(const g of new Set(rows.map(r=>r.g))){
  const bands=new Set();let lo=Infinity,hi=-Infinity;
  for(let i=0;i<g.v.length;i+=8){bands.add(g.v[i+7]);lo=Math.min(lo,g.v[i+1]);hi=Math.max(hi,g.v[i+1]);}
  assert.deepEqual([...bands].sort((a,b)=>a-b),[-12,-8,-5,-4.7,-4]);assert.equal(lo,-.5);assert.ok(hi>.6);
 }
});
test('irregular flagstones stay on the mapped eastern island path and leave open joints',()=>{
 const scope=vm.createContext({YY:{},Float32Array,Set,Map});
 for(const name of ['math','geometry','visibility','site-fabric'])vm.runInContext(read('src/'+name+'.js'),scope);
 const y=scope.YY,road=JSON.parse(read('data/campus.json')).features.find(f=>f.properties.id==='way/304218700');
 y.CAMPUS={features:[road]};y.Landscape42={elevation:()=>.8};
 y.SiteFabric.configure({roofFactors:[],pavements:[],stepRuns:[],curbs:[],willows:[]},{});
 const collect=()=>{const groups=[];y.SiteFabric.emit({add:(key,g,m,col,meta)=>groups.push({key,g,id:meta[1]})},[],[]);return groups;};
 const groups=collect();assert.equal(groups.length,4);assert.ok(groups.every(r=>r.id===175));
 const area=rows=>rows.reduce((sum,{g})=>{
  for(let i=0;i<g.v.length;i+=24){
   const [a,b,c]=[0,8,16].map(k=>g.v.slice(i+k,i+k+3));
   // Only level faces count as the exposed interior of the fitted slabs.
   if(a[1]!==b[1]||a[1]!==c[1])continue;
   sum+=y.M.cross(y.M.sub(b,a),y.M.sub(c,a))[1]/2;
  }
  return sum;
 },0);
 const bed=area(groups.slice(0,1)),paved=area(groups.slice(1));assert.ok(bed>59&&bed<61&&paved/bed>.85&&paved/bed<.95);
 road.geometry.coordinates.reverse();assert.equal(area(collect()),area(groups));
});
test('the island crown keeps one root, tilt and picking location for every original wood and foliage part',()=>{
 const scope=vm.createContext({YY:{},Float32Array,Set,Map});
 for(const name of ['math','geometry','visibility','site-fabric'])vm.runInContext(read('src/'+name+'.js'),scope);
 const y=scope.YY,s=y.SiteFabric,land=(x,z)=>1+.01*(x-z);
 y.Landscape42={elevation:land};s.configure(fit,finishes,[]);
 const old={id:800001,height:10.89,type:'broad',point:[-30.3,-166.13],crownRadius:5.3};
 const [mapped]=s.treesWithForms([old]),[x,z]=mapped.point;assert.notDeepEqual([...mapped.point],old.point);
 const records=[];
 for(const [part,material] of [['wood',6],['light',45],['shade',45]]){
  const row=record(old.id,material,'789460');row.set(y.M.transform([old.point[0],land(...old.point),old.point[1]],[old.height,old.height,old.height],.42));
  const mesh=y.Geo.box(),sp=y.Visibility.prepare(row,mesh),out=s.fitCrowns('tree46-broad-3-'+part,row,sp,mesh);
  const m=out.data;records.push([...m.subarray(0,16)]);
  assert.ok(Math.abs(m[12]-x)<1e-5&&Math.abs(m[14]-z)<1e-5&&Math.abs(m[13]-land(x,z))<1e-5);
  assert.ok(m[4]>3.5&&m[5]>9);assert.ok(Math.abs(Math.hypot(m[4],m[5],m[6])-old.height)<1e-5);
  assert.ok(Math.abs(m[0]*m[4]+m[1]*m[5]+m[2]*m[6])<1e-4);
  assert.deepEqual([...out.spatial],[...y.Visibility.prepare(m,mesh)]);assert.equal(m[21],old.id);
 }
 assert.deepEqual(records[0],records[1]);assert.deepEqual(records[1],records[2]);assert.deepEqual(old.point,[-30.3,-166.13]);
});

test('the island verge stays on land beside the mapped path and leaves the boat landing open',()=>{
 const scope=vm.createContext({YY:{},Float32Array,Set,Map});
 for(const name of ['data','math','geometry','models','footprints','architecture-v30','landscape-v42','site-fabric'])vm.runInContext(read('src/'+name+'.js'),scope);
 const y=scope.YY,island=y.CAMPUS.features.find(f=>f.properties.id==='precinct/531'),boat=y.CAMPUS.features.find(f=>f.properties.pickId===143);
 const road=y.CAMPUS.features.find(f=>f.properties.id==='way/304218700'),line=road.geometry.coordinates;
 y.CAMPUS={features:[island,road,boat]};y.SiteFabric.configure({roofFactors:[],pavements:[],stepRuns:[],curbs:[],willows:[]},{});
 const rows=[];y.SiteFabric.emit({add:(key,g,m,col,meta,uv)=>{if(/^site-(island-|verge-)/.test(key))rows.push({key,g,m,meta,uv});}},[{id:800001,height:10.89}],[]);
 const ground=rows.find(r=>r.key==='site-verge-island-soil');assert.equal(ground.meta[1],849);assert.equal(ground.uv[1],-16);
 assert.ok(ground.g.v.some((n,i)=>i%8===6&&n===0)&&ground.g.v.some((n,i)=>i%8===6&&n===1));
 const plants=rows.filter(r=>r.key.startsWith('site-island-shore-'));assert.ok(plants.length>20);
 for(const r of rows.filter(r=>r!==ground&&r.meta[1]===849)){
  const p=[r.m[12],r.m[14]];assert.ok(y.Footprints.inside(p,island.geometry));assert.equal(r.meta[1],849);
  const distance=Math.min(...line.slice(1).map((b,i)=>y.Footprints.distSegment(p,line[i],b)));
  assert.ok(distance>road.properties.width/2);
  if(p[0]>-19.7)assert.ok(Math.abs(p[1]-boat.properties.centre[1])>2.44);
 }
 for(const r of plants.filter(r=>r.key.includes('shore-leaves'))){
  assert.equal(r.meta[0],45);
  assert.ok(plants.some(q=>q.key===r.key.replace('shore-leaves','shore-twigs')&&q.m.every((n,i)=>n===r.m[i])));
 }
 const folded=plants.find(r=>r.key.includes('shore-leaves')).g.v;
 const vertices=[];
 for(let i=0;i<18*8;i+=8)vertices.push(folded.slice(i,i+8).join(','));
 assert.equal(new Set(vertices).size,7);assert.equal(folded.length%(18*8),0);
 const bough=rows.find(r=>r.key==='site-island-bank-bough'),sprays=rows.find(r=>r.key==='site-island-bank-sprays');
 assert.equal(bough.meta[1],800001);assert.equal(sprays.meta[1],800001);assert.equal(sprays.meta[0],45);
 assert.deepEqual([...bough.m],[...sprays.m]);assert.ok(bough.g.v.every(Number.isFinite)&&sprays.g.v.every(Number.isFinite));
 const east=[];for(let i=0;i<bough.g.v.length;i+=8)if(bough.g.v[i]>4)east.push(bough.g.v[i+1]);
 assert.ok(east.length>0&&Math.min(...east)>3.5);
 const rocks=rows.filter(r=>r.key.includes('outcrop'));
 assert.ok(rocks.length>15);assert.equal(new Set(rocks.map(r=>r.g)).size,3);
});

test('the Wusi approach keeps each surveyed stem, its root flares and both distance meshes',()=>{
 const ctx=vm.createContext({YY:{},Float32Array,Map,Set});
 for(const module of ['math','geometry','models','trees-v46','wusi-crowns','site-fabric','canopy-branches'])vm.runInContext(read('src/'+module+'.js'),ctx);
 const y=ctx.YY,W=y.WusiCrowns,B=y.CanopyBranches,canopy=JSON.parse(read('data/campus-canopy.json'));
 y.StudentCenterSouth46={world:point=>point};
 y.SiteFabric.configure(fit,finishes);
 const trees=Array.from(W.profiles,([id,profile])=>{
  const [source,x,z,height]=canopy.crowns[id-850000];assert.equal(profile.source,source);
  return {id,type:source===814000?'broad':'upright',point:[x,z],height:height/4};
 });
 const meshes=new Map(),parts=new Map(),radii=new Map();
 W.emit({add(key,mesh,matrix,colour,meta){
  const id=meta[1],tree=trees.find(t=>t.id===id),info=B.keyForm(key);assert.ok(tree&&info);
  const seen=parts.get(id)||new Set();assert.ok(!seen.has(info.part));seen.add(info.part);parts.set(id,seen);
  assert.deepEqual([matrix[12],matrix[14]],Array.from(W.point(tree),Math.fround));assert.equal(matrix[5],tree.height);
  if(meshes.has(key)){assert.equal(mesh,meshes.get(key));return;}
  meshes.set(key,mesh);assert.equal(mesh.qualityRole,'tree');assert.equal(mesh.qualityLods.length,2);
  const profile=W.profiles.get(id);
  for(const [lod,g] of [mesh,...mesh.qualityLods].entries()){
   if(info.part==='wood'){assert.equal(B.rootRings(g,lod).length,5);continue;}
   for(let i=0;i<g.v.length;i+=8)assert.ok(Number.isFinite(g.v[i+1])&&g.v[i+6]>=0&&g.v[i+6]<=1);
   if(lod===0){let radius=0;for(let i=0;i<g.v.length;i+=8)radius=Math.max(radius,Math.hypot(g.v[i],g.v[i+2]));
    assert.ok(radius<=profile.radius);radii.set(profile,Math.max(radius,radii.get(profile)||0));}
  }
 }},trees,()=>0);
 for(const [profile,radius] of radii)assert.ok(profile.radius-radius<.001);
 assert.equal(W.eastern.size,7);assert.equal(parts.size,10);assert.equal(meshes.size,9);
 for(const seen of parts.values())assert.equal(seen.size,3);
 assert.deepEqual(Array.from(W.point(trees.find(t=>t.id===W.entrancePit.id))),[65.32,16.5]);
});
test('the exposed History Museum paving edges reach the sloping TIN and keep the apron join open',()=>{
 const scope=vm.createContext({YY:{},Float32Array,Set,Map,Math,atob});
 for(const n of ['data','math','geometry','models','footprints','architecture-adapter','architecture-v30','landscape-v42','site-fabric','campus-terrain'])vm.runInContext(read('src/'+n+'.js'),scope);
 const y=scope.YY,terrain=y.CampusTerrain;
 terrain.configure(JSON.parse(read('data/campus-relief.json')));
 y.CAMPUS={features:y.CAMPUS.features.filter(f=>f.properties.pickId===57)};
 y.SiteFabric.configure({roofFactors:[],pavements:[],stepRuns:[],curbs:[],willows:[]},{});
 const cap='site-walk-museum-plaza',side='museum-plaza-bedding',out=new Map();
 y.SiteFabric.emit({add(key,g){if(key===cap||key===side)out.set(key,terrain.warp(key,g).v);}},[],[]);
 const top=out.get(cap),wall=out.get(side),capEdges=new Set();
 function point(v,i){return [v[i],v[i+1],v[i+2]];}
 function edge(a,b){return [a.join(','),b.join(',')].sort().join('|');}
 for(let i=0;i<top.length;i+=24)for(let k=0;k<3;k++){
  capEdges.add(edge(point(top,i+8*k),point(top,i+8*((k+1)%3))));
 }
 let upperLength=0,lowerLength=0,min=Infinity,max=-Infinity;
 for(let i=0;i<wall.length;i+=24)for(let k=0;k<3;k++){
  const j=i+8*k,next=i+8*((k+1)%3),a=point(wall,j),b=point(wall,next);
  assert.equal(wall[j+4],0,'vertical surface normal');
  const length=Math.hypot(b[0]-a[0],b[2]-a[2]);
  if(capEdges.has(edge(a,b)))upperLength+=length;
  const buried=p=>Math.abs(p[1]-terrain.height(p[0],p[2])+.01)<.00002;
  if(!buried(a)||!buried(b))continue;
  lowerLength+=length;
  for(const t of [0,.25,.5,.75,1]){
   const x=a[0]+(b[0]-a[0])*t,h=a[1]+(b[1]-a[1])*t,z=a[2]+(b[2]-a[2])*t;
   assert.ok(Math.abs(h-terrain.height(x,z)+.01)<.00002);
   min=Math.min(min,h);max=Math.max(max,h);
  }
 }
 assert.ok(Math.abs(upperLength-71.344)<.002,'the complete exposed upper edge follows existing rendered cap edges');
 assert.ok(Math.abs(lowerLength-71.344)<.002,'only the sixteen garden-facing edges have sidewalls');
 assert.ok(max-min>1,'ground under the perimeter varies by more than one metre');
});

test('the Li Dazhao forecourt has two broad stone shoulders seated between the path and the original plinth',()=>{
 const ctx=vm.createContext({YY:{},Float32Array,atob});
 for(const name of ['data','math','geometry','models','footprints','architecture-v30','landscape-v42','campus-terrain','li-memorial-court']){
  vm.runInContext(read('src/'+name+'.js'),ctx);
 }
 const y=ctx.YY,terrain=y.CampusTerrain,feature=y.CAMPUS.features.find(f=>f.properties.pickId===1111);
 terrain.configure(JSON.parse(read('data/campus-relief.json')),JSON.parse(read('data/terrain-ground-faces.json')));
 const {centre:[cx,cz],rotation}=feature.properties,c=Math.cos(rotation),s=Math.sin(rotation);
 const paving=[],spans=new Map();
 y.LiMemorialCourt.emit({add(key,geometry){
  if(!key.startsWith('site-walk-')&&!key.startsWith('site-steps-'))return;
  const v=terrain.warp(key,geometry).v,u=[],z=[];
  for(let i=0;i<v.length;i+=8){
   const dx=v[i]-cx,dz=v[i+2]-cz;
   u.push(c*dx-s*dz);z.push(s*dx+c*dz);
  }
  for(let i=0;i<v.length;i+=24){
   const face=[0,8,16].map(k=>Array.from(v.subarray(i+k,i+k+3)));
   const normal=y.M.cross(y.M.sub(face[1],face[0]),y.M.sub(face[2],face[0]));
   if(normal[1]>.25*Math.hypot(...normal))paving.push(...face.flat());
  }
  spans.set(key,[Math.min(...u),Math.max(...u),Math.min(...z),Math.max(...z)]);
 }});
 for(const [name,width,depth] of [['outer',3.62,3.44],['inner',2.82,2.54]]){
  const bounds=spans.get('site-steps-li1111-'+name);
  [-width/2,width/2,-depth/2,depth/2].forEach((n,i)=>assert.ok(Math.abs(bounds[i]-n)<.01));
 }
 terrain.registerDecks(paving);
 const world=v=>[cx+s*v,cz+c*v],floor=v=>terrain.walkFloor(...world(v));
 const path=floor(3.1),outer=floor(1.58),inner=floor(1.12);
 const aboveRoad=path-terrain.ground(...world(3.1))-.12;
 assert.ok(aboveRoad>.003&&aboveRoad<.02,'paving covers the road crown without a ledge or coplanar faces');
 assert.ok(outer-path>.07&&outer-path<.11&&inner-outer>.09&&inner-outer<.12);
 const oldToe=terrain.objectHeight(1111,cx,cz)+.12+.20;
 assert.ok(floor(0)>oldToe&&floor(0)<oldToe+.04,'upper shoulder covers the old bottom slab and leaves the plinth foot visible');
});

test('the ringed office ginkgo alone has two low forks and retains its root and distal rings at every quality',()=>{
 const ctx=vm.createContext({YY:{},Float32Array,Uint32Array,Map,Set});
 for(const name of ['math','geometry','models','trees-v46','site-fabric','canopy-branches'])vm.runInContext(read('src/'+name+'.js'),ctx);
 const {SiteFabric:S,Trees46:T,CanopyBranches:B}=ctx.YY;
 const key='tree46-broad-3-wood',privateKey='office-ginkgo-broad-3-wood';
 S.configure(fit,finishes,[[850266,-14476,1219,1024]]);
 const rows=new Float32Array(56);rows[21]=850266;rows[49]=850265;
 assert.equal(S.filterTrees(key,rows,new Float32Array(10)).data[21],850265);
 assert.equal(S.filterTrees('tree46-broad-3-light',rows,new Float32Array(10)),null);
 assert.equal(S.filterTrees('tree46-broad-3-shade',rows,new Float32Array(10)),null);
 const original=T.geometry('broad',3).wood;
 for(const [lod,src] of [original,...original.qualityLods].entries()){
  const base=B.wood(key,src,lod).v,wood=B.wood(privateKey,src,lod).v;
  const n=[8,6,4][lod],t=lod?n:10,len=n=>(3*n-2)*3*8;
  let oldCut=0,newCut=0;
  for(const [limb,expected] of [1.59,1.785].entries()){
   const start=5*(len(t)+len(n))+limb*4*len(n),extra=[8,6,4][lod],offset=extra*6*n*8;
   const first=start+limb*offset;
   assert.deepEqual(wood.subarray(newCut,first),base.subarray(oldCut,start));
   const y=Array.from({length:n},(_,i)=>wood[first+i*6*8+1]).reduce((a,b)=>a+b)/n;
   assert.ok(Math.abs(15*y-expected)<.001);
   for(let i=0;i<n;i++){
    const after=first+(extra*6*n+6*i+5)*8,before=start+(6*i+5)*8;
    assert.deepEqual(wood.slice(after,after+3),base.slice(before,before+3));
   }
   oldCut=start+6*n*8;newCut=oldCut+(limb+1)*offset;
  }
  assert.deepEqual(wood.subarray(newCut),base.subarray(oldCut));
 }
});

test('Weixiu No. 29 has a terrain-following public parking surface east of the annex',()=>{
 const scope=vm.createContext({YY:{},Float32Array,Set,Map,Math});
 for(const file of ['math','geometry','site-fabric','campus-terrain'])vm.runInContext(read('src/'+file+'.js'),scope);
 const y=scope.YY,t=y.CampusTerrain,campus=JSON.parse(read('data/campus.json'));
 y.CAMPUS={features:campus.features.filter(f=>f.properties.pickId===864)};
 y.Landscape42={elevation:()=>0};
 t.configure(JSON.parse(read('data/campus-relief.json')));
 y.SiteFabric.configure({roofFactors:[],pavements:[],stepRuns:[],curbs:[],willows:[]},{});
 const contacts=[];let draws=0,area=0;
 y.SiteFabric.emit({add(key,g,matrix,colour,meta){
  if(key!=='site-walk-weixiu29-parking')return;
  draws++;
  assert.equal(meta[0],55);
  assert.equal(meta[1],0,'the shared parking surface must not select the apartment');
  const v=t.warp(key,g).v;
  for(let i=0;i<v.length;i+=24){
   const dx=v[i+8]-v[i],dz=v[i+10]-v[i+2],ex=v[i+16]-v[i],ez=v[i+18]-v[i+2];
   const faceArea=(dz*ex-dx*ez)/2;assert.ok(faceArea>0);area+=faceArea;
   for(const j of [i,i+8,i+16]){
    assert.ok(v[j]>-539&&v[j]<-525&&v[j+2]>=-335&&v[j+2]<-311);
    assert.ok(Math.abs(v[j+1]-t.height(v[j],v[j+2])-.092)<.0001);
    contacts.push(v[j],v[j+1],v[j+2]);
   }
  }
 }},[],[]);
 assert.equal(draws,1);
 assert.ok(area>230&&area<235);
 // Use the walking plane queries on the emitted triangles, including near
 // both ends and the cut into the eastern side of the court.
 contacts.crossingEnd=0;t.registerDecks(contacts);
 for(const [x,z] of [[-533,-333],[-529,-325],[-534,-314]]){
  assert.ok(Math.abs(t.walkFloor(x,z)-(t.height(x,z)+.092))<.0001);
  assert.equal(t.walkFloor(x,z,true),null);
 }
 assert.equal(t.walkFloor(-526,-314),null);
});

test('the short southwest Shaohai planting pairs four low crowns with twig bases in dry soil',()=>{
 const scope=vm.createContext({YY:{},Float32Array,Set,Map,Math});
 for(const file of ['math','geometry','visibility','campus-terrain','site-fabric'])vm.runInContext(read('src/'+file+'.js'),scope);
 const y=scope.YY,t=y.CampusTerrain;
 y.CAMPUS={features:JSON.parse(read('data/campus.json')).features.filter(f=>f.properties.pickId===246)};
 y.Landscape42={elevation:()=>0};
 t.configure(JSON.parse(read('data/campus-relief.json')));
 y.SiteFabric.configure({roofFactors:[],pavements:[],stepRuns:[],curbs:[],willows:[]},{});
 const wood=[],leaves=[];
 y.SiteFabric.emit({add(key,g,matrix,colour,meta,uv){
  if(!key.startsWith('site-island-shore-')||meta[1]!==0)return;
  const woodKey=key==='site-island-shore-twigs-0';
  assert.ok(woodKey||key==='site-island-shore-leaves-0');
  assert.equal(meta[0],woodKey?6:45);
  if(!woodKey)assert.deepEqual(Array.from(uv),[2,-2,1,1]);
  const row=new Float32Array(28);row.set(matrix);row[20]=meta[0];
  t.place(key,row,y.Visibility.prepare(row,g),g);
  const [x,,z]=row.slice(12,15);
  assert.ok(x>=-426&&x<=-420&&z>=92&&z<=97);
  (woodKey?wood:leaves).push(Array.from(row.slice(0,16)));
  if(!woodKey)return;
  const foot=new Set();
  for(let i=0;i<g.v.length;i+=8)if(g.v[i+1]<.03){
   const [wx,wy,wz]=y.M.apply(row,[g.v[i],g.v[i+1],g.v[i+2],1]);
   const cover=t.height(wx,wz)+.02-wy;
   assert.ok(cover>0&&cover<.065);
   foot.add([g.v[i],g.v[i+1],g.v[i+2]].join(','));
  }
  assert.equal(foot.size,44);
 }},[],[]);
 assert.equal(wood.length,4);
 assert.deepEqual(leaves,wood);
});

test('the east straight flag platform carries three concentric pole shoes on one level surface',()=>{
 const scope=vm.createContext({YY:{},Float32Array,Set,Map,Math}),y=scope.YY;
 for(const file of ['math','geometry','visibility','wusi-track-apron','campus-terrain','site-fabric'])vm.runInContext(read('src/'+file+'.js'),scope);
 y.CAMPUS={features:JSON.parse(read('data/campus.json')).features.filter(f=>f.properties.pickId===248)};
 y.Landscape42={elevation:()=>0};
 const centre=[320.8,628.6];
 const t=y.CampusTerrain;t.configure(JSON.parse(read('data/campus-relief.json')));
 const surfaceHeight=y.WusiTrackApron.heightAt;
 const grade=surfaceHeight(...centre,t.objectHeight);
 assert.ok(Math.abs(grade-6.4576)<.0001);
 y.WusiTrackApron.heightAt=(x,z,getHeight)=>{
  assert.ok(Math.hypot(x-centre[0],z-centre[1])<.0001);
  assert.equal(getHeight,t.objectHeight);return surfaceHeight(x,z,getHeight);
 };
 y.SiteFabric.configure({roofFactors:[],pavements:[],stepRuns:[],curbs:[],willows:[]},{});
 const pieces=new Map();
 y.SiteFabric.emit({add(key,g,matrix,colour,meta){
  if(!key.startsWith('wusi248-flag-'))return;
  assert.equal(meta[1],248);
  assert.equal(meta[0],key.endsWith('metal')?29:10);
  const row=new Float32Array(28);row.set(matrix);row.set(meta,20);
  t.place(key,row,y.Visibility.prepare(row,g),g);
  const xyz=[];
  for(let i=0;i<g.v.length;i+=8)xyz.push(y.M.apply(row,[...g.v.slice(i,i+3),1]).slice(0,3));
  pieces.set(key.slice('wusi248-flag-'.length),{v:g.v,row,xyz});
 }},[],[]);
 assert.equal(pieces.size,3);
 const cap=pieces.get('cap'),metal=pieces.get('metal'),top=grade+.40;
 assert.equal(cap.xyz.length,6);
 assert.ok(cap.xyz.every(p=>Math.abs(p[1]-top)<.00001));
 const dx=cap.xyz[1][0]-cap.xyz[0][0],dz=cap.xyz[1][2]-cap.xyz[0][2];
 assert.ok(Math.abs(Math.hypot(dx,dz)-11.4)<.00001&&Math.abs(dx/dz-.05/.99875)<1e-7);
 assert.ok(Math.abs(Math.hypot(cap.xyz[2][0]-cap.xyz[1][0],cap.xyz[2][2]-cap.xyz[1][2])-2.4)<.00001);
 const at=(depth,along)=>y.M.apply(cap.row,[depth,0,along,1]);
 const surfaces=cap.xyz.flat();
 surfaces.obstacles=[...pieces.get('sides').xyz,...metal.xyz].flat();
 t.registerDecks(surfaces);
 for(const [along,h] of [[-4.07,11.3],[0,12.2],[4.07,11.3]]){
  const [x,,z]=at(0,along),rings=new Map();
  for(let i=0;i<metal.v.length;i+=8){
   const radius=Math.hypot(metal.v[i],metal.v[i+2]-along);
   if(radius>.319)continue;
   const key=metal.v[i+1]-.40;rings.set(key,Math.max(radius,rings.get(key)||0));
  }
  assert.ok(Math.abs(Math.max(...rings.keys())-h)<.00001);
  assert.deepEqual([...new Set([...rings.values()].map(r=>Math.round(r*1000)))].sort((a,b)=>a-b),[34,165,315]);
  assert.ok(Math.abs(t.walkFloor(x,z)-top)<.00001);
  assert.ok(t.wallHits(x,z,top+.23,top+1.68,.22));
 }
 const testHit=(d,s,feet)=>{const [x,,z]=at(d,s);return t.wallHits(x,z,feet+.23,feet+1.68,.22);};
 for(const side of [-1,1]){
  assert.ok(testHit(side*1.25,1,grade));
  assert.ok(testHit(.6,side*5.76,grade));
  assert.equal(testHit(side*1.55,1,grade),false);
  assert.equal(testHit(.6,side*6.04,grade),false);
 }
 assert.equal(testHit(.65,1,top),false);
});
