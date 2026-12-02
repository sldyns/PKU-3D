'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(app,f),'utf8');
function environment(){
 const ctx=vm.createContext({YY:{},Float32Array,atob,performance});
 for(const name of ['data','math','geometry','visibility','models','footprints','network','architecture-adapter','architecture-v30','landscape-v42','campus-terrain','nongyuan-south-porch','walk-network'])
  vm.runInContext(read('src/'+name+'.js'),ctx,{filename:name});
 const viewer=read('src/app-v29.js');
 vm.runInContext(viewer.slice(0,viewer.indexOf('/* Time-based orbit transitions')),ctx);
 return ctx.YY;
}
test('walk up the south stair into the returning second-floor gallery, and back to the court',()=>{
 const Y=environment(),site=Y.NongyuanSouthPorch,T=Y.CampusTerrain;
 const floor=[],paving=[],wall=[],groups=[];
 const c=Math.cos(.0467),s=Math.sin(.0467);
 const [cx,cz]=Y.CAMPUS.features.find(f=>f.properties.pickId===133).properties.centre;
 const world=(x,z)=>[cx+c*x+s*z,cz-s*x+c*z];
 T.configure(JSON.parse(read('data/campus-relief.json')));
 const datum=T.objectHeight(133,cx,cz),collector=require(path.join(app,'tools/dining-focus-nongyuan-walk.cjs'));
 site.emit({add(key,geometry,matrix,tone,meta){
  assert.equal(meta[1],133);
  const row=Float32Array.from([...matrix,...Y.M.color(tone),1,...meta,0,0,1,1]);
  row[13]+=datum;groups.push(key);
  collector.collect(key,()=>geometry,row,Y,(_id,t)=>floor.push(t),(_id,t)=>wall.push(t),t=>paving.push(t));
 }});
 assert.ok(groups.includes('nongyuan133-south-column')&&floor.length&&wall.length);
 const bake=read('tools/bake-campus-relief.cjs');
 const packer=vm.runInNewContext('(function(){'+bake.slice(bake.indexOf('function packWalkways('),bake.indexOf('function tileWalkways('))+'return {packWalkways,walkVertex};})()',{Buffer,Float32Array,Uint32Array});
 function pack(triangles,obstacles){
  const mesh={points:[],vertices:new Map(),courts:new Map(),crossings:[],paving:[]};
  const ids=triangles.flatMap(tri=>tri.map(p=>packer.walkVertex(mesh,p)));
  if(obstacles)mesh.paving=ids;
  else{
   mesh.courts.set(133,ids);
   mesh.paving=paving.flatMap(tri=>tri.map(p=>packer.walkVertex(mesh,p)));
  }
  return packer.packWalkways(mesh);
 }
 T.registerDecks({...pack(floor,false),obstacles:{version:2,regions:[{owner:133,bounds:[154,505,209,548],mesh:pack(wall,true)}]}});
 const campus={network:{nodes:[{},{}],edges:[{a:0,b:1,points:[[158,525],[158,534]],w:2}]},trees:[],fenceRuns:[]};
 const walker=Y.WalkNetwork.createWalker(Y.CAMPUS,campus);
 function follow(points,sample){
  const origin=world(...points[0]);
  assert.ok(walker.enterNearby(origin),'enter '+points[0]);
  assert.ok(Math.hypot(...origin.map((v,k)=>v-walker.position[k]))<.02,'exact start');
  const visited=[];
  for(let k=1;k<points.length;k++){
   const a=points[k-1],b=points[k],count=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.055);
   for(let i=1;i<=count;i++){
    const loc=a.map((v,j)=>v+(b[j]-v)*i/count),p=world(...loc),h=walker.supportHeight();
    assert.ok(walker.tryStep(p),'blocked at '+loc+' from '+a+' y='+h);
    assert.ok(Math.abs(walker.supportHeight()-h)<.32);visited.push(p);sample?.(p,walker.supportHeight());
   }
  }
  return visited;
 }
 // Walk from Nongyuan West Road over the exposed incline, then descend the
 // same incline without re-entering or snapping the walker onto the upper slab.
 for(const z of [21,24,27.5,30]){
  const points=follow([[-29.58,37.7],[-29.58,z],[-21.1,z]]);
  for(const p of points.slice(0,-1).reverse()){
   assert.ok(walker.tryStep(p),'return to the road '+p);
   const dx=p[0]-cx,dz=p[1]-cz,x=dx*c-dz*s;
   if(x>-27.54&&x<-22.13){
    const draw=T.courtFloor(133,...p,datum+.21);
    assert.ok(Number.isFinite(draw),'visible apron');
    assert.ok(Math.abs(walker.supportHeight()-draw)<.001,'shoes meet the slope');
   }
  }
 }
 // The ground-floor doorway is in the middle of the court. Walk through it
 // at grade, between two collidable sidelights, and stop at the rear shell.
 const doorway=-14.68;
 const entry=follow([[doorway,28.25],[doorway,15.2]],(p,h)=>{
  assert.ok(Math.abs(h-datum-.18)<.003,'level doorway');
  assert.ok(Math.abs(T.courtFloor(133,...p,h+.04)-h)<.003,'drawn entrance floor');
 });
 retrace(entry);
 assert.ok(T.wallHits(...world(-18.4,19.56),datum+.48,datum+1.85,.10));
 assert.ok(T.wallHits(...world(-11.6,19.56),datum+.48,datum+1.85,.10));
 assert.ok(T.wallHits(...world(doorway,13.54),datum+.48,datum+1.85,.10));
 assert.equal(T.wallHits(...world(doorway,19.56),datum+.48,datum+1.85,.10),false);
 const stairs=[[-14.68,29.67],[-8.45,29.67],[-8.45,19.14],[-14.68,19.14],[-14.68,16.8]];
 const levels=new Set();
 const travelled=follow(stairs,(p,h)=>{
  const dx=p[0]-cx,dz=p[1]-cz,z=dx*s+dz*c,x=dx*c-dz*s;
  if(Math.abs(x+8.45)>.1||z>=29.16||z<=19.70)return;
  const level=Math.floor((29.16-z)/(9.46/30))+1;
  const expected=datum+.18+level*(5.38-.18)/30;
  assert.ok(Math.abs(T.courtFloor(133,...p,expected+.03)-expected)<.003,'drawn tread '+level);
  assert.ok(Math.abs(h-expected)<.003,'feet on level '+level);levels.add(level);
 });
 assert.equal(levels.size,30);
 assert.ok(Math.abs(walker.supportHeight()-datum-5.38)<.003);
 function retrace(points){
  for(let i=points.length-2;i>=0;i--)assert.ok(walker.tryStep(points[i]),'descending at '+points[i]);
 }
 retrace(travelled);
 assert.ok(walker.supportHeight()<datum+.28);
 const sales=follow([[-19.2,35.58],[-14.45,35.58],[-6.4,35.58]]);
 assert.ok(Math.abs(walker.supportHeight()-datum-1.98)<.003);retrace(sales);
 // The old model separated the courtyard from the sales steps with turf.
 // Check the continuous marked paving while walking around their outer ends.
 const across=follow([[-20.25,30],[-20.25,36.5],[-13.12,36.5]]);
 for(const p of across){
  const h=T.courtFloor(133,...p,datum+.22);
  assert.ok(Number.isFinite(h)&&h>T.height(...p)-.001,'stone covers the native soil');
 }
 retrace(across);
 for(const sign of [-1,1]){
  const side=35.58+sign*1.585;
  assert.ok(T.wallHits(...world(-10.4,side),datum+1.04,datum+1.13,.03),'solid inclined cheek');
  const nose=world(-12.62,35.58+sign*2.24);
  assert.ok(Math.abs(T.courtFloor(133,...nose,datum+.36)-datum-.18)<.002,'outside rounded lower nose');
 }
 // Glazed panels stop visitors at the back of the counter, and the long
 // guard physically bounds the elevated gallery on the court-facing side.
 assert.ok(T.wallHits(...world(-3.98,35.58),datum+2.25,datum+3.55,.13));
 assert.ok(T.wallHits(...world(-11.14,26),datum+5.64,datum+6.8,.12));
});

test('the fitted camera-facing openings cut only their owner and the old window transform is replay-safe',()=>{
 const Y=environment(),site=Y.NongyuanSouthPorch,G=Y.Geo.box(),c=Math.cos(.0467),s=Math.sin(.0467);
 const [cx,cz]=Y.CAMPUS.features.find(f=>f.properties.pickId===133).properties.centre;
 function row(x,y,z,w,h,d,id=133){
  return Float32Array.from([...Y.M.transform([cx+x*c+z*s,y,cz-x*s+z*c],[w,h,d],.0467),.6,.6,.6,1,24,id,0,0,0,0,1,1]);
 }
 const foreign=row(8.175,6.15,34.975,30.65,12,30.65,12);
 const wing=row(8.175,6.15,34.975,30.65,12,30.65),stream=Float32Array.from([...foreign,...wing]);
 const result=site.fit('v37-nong-south-wing-wall',stream,Y.Visibility.prepare(stream,G),G);
 assert.deepEqual(result.data.slice(0,28),foreign);
 function covered(x,y,z){
  for(let i=28;i<result.data.length;i+=28){
   const r=result.data.subarray(i,i+28),dx=r[12]-cx,dz=r[14]-cz;
   if(Math.abs(x-(dx*c-dz*s))<Math.hypot(r[0],r[2])/2 &&
      Math.abs(z-(dx*s+dz*c))<Math.hypot(r[8],r[10])/2 && Math.abs(y-r[13])<r[5]/2)return true;
  }return false;
 }
 assert.equal(covered(-6,5,34),false);
 for(const xyz of [[-6,11,34],[-2.5,5,34],[-6,5,28],[-6,5,41]])assert.ok(covered(...xyz));
 assert.equal(site.fit('v37-nong-south-wing-wall',result.data,result.spatial,G),null);
 const slit=row(-15.42,9.55,19.935,.25,1.67,.07);
 const relocated=site.fit('v37-window-glass',slit,Y.Visibility.prepare(slit,G),G);
 const dx=relocated.data[12]-cx,dz=relocated.data[14]-cz;
 assert.ok(Math.abs(dx*c-dz*s-23.695)<.002&&Math.abs(dx*s+dz*c+31.40)<.002);
 assert.equal(site.fit('v37-window-glass',relocated.data,relocated.spatial,G),null);
 for(const k of ['v37-nong-main-roof','v37-nong-south-wing-roof','v37-nong37-north-stair-tread'])assert.equal(site.handles(k),false);
});

test('the silver skirt follows only the two court-facing edges below the second-floor rails',()=>{
 const Y=environment(),groups=new Map();
 Y.NongyuanSouthPorch.emit({add(key,geometry,matrix,color,meta){
  groups.set(key,{geometry,matrix,meta});
 }});
 const key='nongyuan133-south-gallery-fascia',trim=groups.get(key);
 assert.equal(trim.meta[1],133);
 const vertices=trim.geometry.v,low=5.38-.73,top=5.38;
 let southFace=false,westFace=false,creases=0;
 const shared=[];
 for(let i=0;i<vertices.length;i+=8){
  const [x,y,z,nx,ny,nz]=vertices.slice(i,i+6);
  assert(Math.abs(y-low)<.0001||Math.abs(y-top)<.0001);
  assert(x<=-11.18&&z<=28.5501&&z>=22.35);
  const cross=x>=-21.9401&&z<=22.3841;
  const back=x>=-11.2141&&x<=-11.18&&z>=22.35;
  assert(cross||back,'between the two photographed outer edges');
  if(Math.abs(z-22.384)<.0001&&nz>.999)southFace=true;
  if(Math.abs(x+11.214)<.0001&&nx<-.999)westFace=true;
  if(Math.abs(z-22.374)<.0001||Math.abs(x+11.204)<.0001)creases++;
  if(Math.abs(x+11.214)<.0001&&Math.abs(z-22.384)<.0001&&y===top)shared.push([nx,ny,nz]);
 }
 assert(southFace&&westFace&&creases);
 assert(shared.some(n=>n[0]<-.999)&&shared.some(n=>n[2]>.999),'both outer faces meet at the mitre');
 const collector=require(path.join(app,'tools/dining-focus-nongyuan-walk.cjs'));
 const row=Float32Array.from([...trim.matrix,1,1,1,1,...trim.meta,0,0,1,1]);
 const unexpected=()=>assert.fail('decorative cladding must not supply a new floor or wall');
 collector.collect(key,()=>trim.geometry,row,Y,unexpected,unexpected,unexpected);
});
