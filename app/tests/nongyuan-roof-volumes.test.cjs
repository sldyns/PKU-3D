'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(app,f),'utf8');
function environment(){
 const ctx=vm.createContext({YY:{},Float32Array,atob,performance});
 for(const name of ['data','math','geometry','visibility','models','footprints','network','architecture-adapter','architecture-v30','landscape-v42','campus-terrain','districts-v37','nongyuan-treads','nongyuan-focus','nongyuan-south-porch','nongyuan-roof-volumes','walk-network'])
  vm.runInContext(read('src/'+name+'.js'),ctx,{filename:name});
 const viewer=read('src/app-v29.js');
 vm.runInContext(viewer.slice(0,viewer.indexOf('/* Time-based orbit transitions')),ctx);
 return ctx.YY;
}

function building(Y){
 const groups=new Map(),builder=Object.assign(Object.create(Y.Builder.prototype),{
  cache:{},origin:[0,0,0],rotation:0,id:0,anim:0,noPlant(){},lettering(){},
  e:{add(key,geometry,matrix,color,meta,uv=[0,0,1,1]){
   if(!groups.has(key))groups.set(key,{geometry,rows:[]});
   groups.get(key).rows.push(...matrix,...Y.M.color(color),1,...meta,...uv);
  }}
 });
 const hall=Y.CAMPUS.features.find(f=>f.properties.pickId===133);
 Y.Districts37.render(builder,hall);
 return key=>{
  const group=groups.get(key),data=Float32Array.from(group.rows);
  return {data,geometry:group.geometry,spatial:Y.Visibility.prepare(data,group.geometry)};
 };
}
function apply(part,key,b){return part.fit(key,b.data,b.spatial,b.geometry)||b;}

test('the two photographed roof ridges are perpendicular and leave both service decks flat',()=>{
 const Y=environment(),get=building(Y),roof=Y.NongyuanRoofVolumes;
 const edges=[];
 for(const key of ['nong37-gable-main','nong37-gable-south']){
  const native=get(key),result=apply(roof,key,native),v=result.geometry.v,pts=[];
  for(let i=0;i<v.length;i+=8){pts.push(v.slice(i,i+3));assert(v[i+4]>.85);}
  const top=Math.max(...pts.map(p=>p[1])),ridge=pts.filter(p=>Math.abs(p[1]-top)<.0001);
  const first=ridge[0],last=ridge.find(p=>Math.abs(p[0]-first[0])+Math.abs(p[2]-first[2])>20);
  assert(last,'ridge spans a full hall');edges.push(Y.M.norm(Y.M.sub(first,last)));
  assert(pts.every(p=>p[2]<17),'the projecting south wing has no gable');
  assert(pts.every(p=>p[2]<-25||p[0]>7),'the central flat plant deck remains exposed');
  assert.equal(roof.fit(key,result.data,result.spatial,result.geometry),null);
 }
 assert(Math.abs(Y.M.dot(edges[0],edges[1]))<.00001);
 for(const key of ['v37-nong-main-roof','v37-nong-south-wing-roof'])assert.equal(roof.handles(key),false);
 const key='cyl8_1',original=apply(Y.NongyuanFocus,key,get(key)),revised=apply(roof,key,original);let moved=0;
 for(let i=0;i<original.data.length;i+=28){
  const before=original.data.subarray(i,i+28),after=revised.data.subarray(i,i+28);
  if(before.every((v,j)=>v===after[j]))continue;
  assert.equal(before[21],133);assert.equal(before[20],38);assert.deepEqual(before.subarray(16),after.subarray(16));moved++;
 }
 assert.equal(moved,252);assert.equal(roof.fit(key,revised.data,revised.spatial,revised.geometry),null);
 assert.equal(Y.NongyuanFocus.fit(key,revised.data,revised.spatial,revised.geometry),null);
});

test('the loading recess and upper opening keep the south wing, east tower and separate western counter intact',()=>{
 const Y=environment(),get=building(Y),roof=Y.NongyuanRoofVolumes,key='v37-nong-south-wing-wall';
 const phase1=apply(Y.NongyuanSouthPorch,key,get(key)),result=apply(roof,key,phase1);
 const [cx,cz]=Y.CAMPUS.features.find(f=>f.properties.pickId===133).properties.centre,co=Math.cos(.0467),si=Math.sin(.0467);
 function occupied(rows,x,y,z){
  for(let i=0;i<rows.length;i+=28){
   const r=rows.subarray(i,i+28),dx=r[12]-cx,dz=r[14]-cz;
   if(Math.abs(x-dx*co+dz*si)<Math.hypot(r[0],r[2])/2&&Math.abs(y-r[13])<r[5]/2&&Math.abs(z-dx*si-dz*co)<Math.hypot(r[8],r[10])/2)return true;
  }return false;
 }
 for(const p of [[0,2,49.7],[10.5,8.2,49.7]]){assert(occupied(phase1.data,...p));assert(!occupied(result.data,...p));}
 for(const p of [[0,6.2,49.7],[15,2,49.7],[10.5,8.2,45.1],[-6,3,42]])assert(occupied(result.data,...p));
 assert(!occupied(result.data,-6,3,35),'the western counter stays open');
 assert.equal(roof.fit(key,result.data,result.spatial,result.geometry),null);
 const windows='v37-window-glass',before=apply(Y.NongyuanSouthPorch,windows,get(windows)),after=apply(roof,windows,before);
 assert.equal((before.data.length-after.data.length)/28,12);
});

test('walk into the Nongyuan south loading recess, up the stairs and down the ramp',()=>{
 const Y=environment(),site=Y.NongyuanRoofVolumes,T=Y.CampusTerrain;
 const floor=[],wall=[],groups=[];
 const c=Math.cos(.0467),s=Math.sin(.0467);
 const [cx,cz]=Y.CAMPUS.features.find(f=>f.properties.pickId===133).properties.centre;
 const world=(x,z)=>[cx+c*x+s*z,cz-s*x+c*z];
 T.configure(JSON.parse(read('data/campus-relief.json')));
 const datum=T.objectHeight(133,cx,cz),collector=require(path.join(app,'tools/dining-focus-nongyuan-walk.cjs'));
 site.emit({add(key,geometry,matrix,tone,meta){
  assert.equal(meta[1],133);
  const row=Float32Array.from([...matrix,...Y.M.color(tone),1,...meta,0,0,1,1]);
  row[13]+=datum;groups.push(key);
  collector.collect(key,()=>geometry,row,Y,(_id,t)=>floor.push(t),(_id,t)=>wall.push(t));
 }});
 assert.ok(groups.includes('nongyuan133-loading-walls')&&floor.length&&wall.length);
 const bake=read('tools/bake-campus-relief.cjs');
 const packer=vm.runInNewContext('(function(){'+bake.slice(bake.indexOf('function packWalkways('),bake.indexOf('function tileWalkways('))+'return {packWalkways,walkVertex};})()',{Buffer,Float32Array,Uint32Array});
 function pack(triangles,obstacles){
  const mesh={points:[],vertices:new Map(),courts:new Map(),crossings:[],paving:[]};
  const ids=triangles.flatMap(tri=>tri.map(p=>packer.walkVertex(mesh,p)));
  if(obstacles)mesh.paving=ids;else mesh.courts.set(133,ids);
  return packer.packWalkways(mesh);
 }
 T.registerDecks({...pack(floor,false),obstacles:{version:2,regions:[{owner:133,bounds:[171,538,215,563],mesh:pack(wall,true)}]}});
 const campus={network:{nodes:[{},{}],edges:[{a:0,b:1,points:[[185,549],[188,558]],w:2}]},trees:[],fenceRuns:[]};
 const walker=Y.WalkNetwork.createWalker(Y.CAMPUS,campus);
 function follow(points){
  const origin=world(...points[0]);
  assert.ok(walker.enterNearby(origin),'enter '+points[0]);
  assert.ok(Math.hypot(...origin.map((v,k)=>v-walker.position[k]))<.02,'exact start');
  const visited=[];
  for(let k=1;k<points.length;k++){
   const a=points[k-1],b=points[k],count=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.055);
   for(let i=1;i<=count;i++){
    const loc=a.map((v,j)=>v+(b[j]-v)*i/count),p=world(...loc),h=walker.supportHeight();
    assert.ok(walker.tryStep(p),'blocked at '+loc+' from '+a+' y='+h);
    assert.ok(Math.abs(walker.supportHeight()-h)<.32);visited.push(p);
   }
  }
  return visited;
 }
 function retrace(points){for(let i=points.length-2;i>=0;i--)assert(walker.tryStep(points[i]));}
 const pathA=[[.93,53.85],[.93,52.05],[.93,50.30],[.93,46.35]];
 const reached=follow(pathA);assert.ok(Math.abs(walker.supportHeight()-datum-.91)<.005);
 retrace(reached);assert.ok(walker.supportHeight()<datum+.31);
 const ramp=follow([[11.91,52.80],[11.91,50.10],[4.44,50.10],[3.4,49.9],[3.4,46.4]]);
 assert.ok(Math.abs(walker.supportHeight()-datum-.91)<.005);retrace(ramp);
 assert.ok(T.wallHits(...world(-1.24,49.34),datum+.7,datum+2.1,.12));
 assert.ok(T.wallHits(...world(.93,44.71),datum+1.12,datum+2.9,.12));
 assert.equal(floor.length,18);assert.ok(wall.length>100);
});
