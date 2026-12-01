'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const entries=require('../tools/campus-front-steps.cjs');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const context=vm.createContext({YY:{},performance,atob,Float32Array});
for(const key of ['data','math','geometry','models','footprints','network','architecture-adapter',
 'architecture-v30','landscape-v42','campus-terrain','building043-v46','walk-network']){
 vm.runInContext(read('src/'+key+'.js'),context,{filename:key});
}
const viewer=read('src/app-v29.js');
vm.runInContext(viewer.slice(0,viewer.indexOf('/* Time-based orbit transitions')),context);
const Y=context.YY,T=Y.CampusTerrain,B=Y.Building043;
T.configure(JSON.parse(read('data/campus-relief.json')));
const feature=Y.CAMPUS.features.find(f=>f.properties.id===B.id),owner=feature.properties.pickId;
const floors=[],walls=[],rampKey='043-west-entry-apron-043-west-ramp-slope';
let sourceSlope,slope;
const engine={add(key,mesh,matrix,color,props){
 if(!key.startsWith('043-west-entry-apron-')&&key!=='043-road-entry-paving')return;
 const row=new Float32Array(28);row.set(matrix);row.set(props,20);
 let geom={v:Float32Array.from(mesh.v)};
 if(key===rampKey){
  sourceSlope=geom;
  slope=entries.correctedIncline(key,row,()=>sourceSlope);
  geom=slope;
 }
 if(T.isSurface(key))geom=T.warp(key,geom);
 else row[13]+=T.objectHeight(owner,row[12],row[14]);
 entries.collect(key,()=>geom,row,Y,()=>assert.fail('public paving outside the building'),
  (_,tri)=>walls.push(...tri.flat()),tri=>floors.push(...tri.flat()));
}};
const builder=Object.assign(Object.create(Y.Builder.prototype),{e:engine,cache:{},origin:[0,0,0],rotation:0,anim:0,lettering(){}});
B.render(builder,feature,(key,mesh,color,material,id)=>engine.add(key,mesh,Y.M.identity(),color,[material,id,0,0]));
floors.crossingEnd=0;
floors.obstacles={version:2,regions:[{bounds:[176,659,187,677],mesh:walls}]};
T.registerDecks(floors);
const world=([u,v])=>B.world(u,v),datum=T.objectHeight(owner,...B.world(-4.4,91.686));
const network={nodes:[],edges:[{a:0,b:1,w:4,points:[world([-10.8,89]),world([-10.8,103])]}]};
function walk(route,inspect=()=>{}){
 const walker=Y.WalkNetwork.createWalker(Y.CAMPUS,{network});
 walker.position=world(route[0]);
 for(let i=1;i<route.length;i++){
  const [a,b]=route.slice(i-1,i+1),n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.05);
  for(let j=1;j<=n;j++){
   const local=a.map((u,k)=>u+(b[k]-u)*j/n),p=world(local);
   if(!walker.tryStep(p))return local;
   inspect(local,walker.supportFloor());
  }
 }
 return null;
}
test('Wusi west entrance joins the street, ramp, door landing and stair in both directions',()=>{
 const route=[[-10.8,102],[-4.4,102],[-4.4,91.686],[-3.75,91.686],[-10.8,91.686],[-10.8,102]];
 for(const line of [route,route.slice().reverse()]){
  const stairHeights=new Set();
  assert.equal(walk(line,([u,v],y)=>{
   if(u===-4.4&&v>93.986&&v<101.5){
    const expected=datum+.45-(v-93.986)*.42/(101.5-93.986);
    assert.ok(Math.abs(y-expected)<.001,'feet on inclined mesh');
   }
   if(v===91.686&&u>=-6.59&&u< -5.4)stairHeights.add(Math.round((y-datum)*100));
   if(v===91.686&&u>=-5.38&&u<=-3.75)assert.ok(Math.abs(y-datum-.45)<.001);
  }),null);
  assert.deepEqual([...stairHeights].sort((a,b)=>a-b),[15,30,45]);
 }
 const road=B.roadApron(Y.CAMPUS.features.find(f=>f.properties.id==='way/1101754965'));
 for(let k=1;k<80;k++){
  const p=world(road[0].map((u,j)=>u+(road[3][j]-u)*k/80));
  // Test just inside the float-stored outer rim along its full length.
  p[0]+=.0001;
  assert.ok(Math.abs(T.walkFloor(...p)-T.height(...p)-.12)<.001);
 }
});
test('the two ramp rails and the closed west entrance stop a walking visitor',()=>{
 for(const side of [-5.5,-3.3]){
  const blocked=walk([[-4.4,97],[side,97]]);
  assert.ok(blocked&&Math.abs(blocked[0]+4.4)<.64,'stop against the rail before reaching masonry');
 }
 assert.ok(walk([[-4.4,91.686],[-3.1,91.686]]));
 assert.ok(walk([[-4.4,90],[-3.1,90]]));
 assert.ok(slope.v[4]>.99&&slope.v[28]>.99);
});

test('retained tread meshes keep their UVs and diagonal when their upper faces are restored',()=>{
 assert.ok(sourceSlope.v[4]<-.99&&sourceSlope.v[28]<-.99);
 const rows=new Float32Array(28);rows[21]=owner;
 for(let i=0;i<48;i+=24)for(const [to,from] of [[0,0],[8,16],[16,8]]){
  for(const k of [0,1,2,6,7])assert.equal(slope.v[i+to+k],sourceSlope.v[i+from+k]);
  for(const k of [3,4,5])assert.equal(slope.v[i+to+k],-sourceSlope.v[i+from+k]);
 }
 assert.equal(entries.correctedIncline(rampKey,rows,()=>slope),null);
 rows[21]=43;
 assert.equal(entries.correctedIncline(rampKey,rows,()=>sourceSlope),null);
});
