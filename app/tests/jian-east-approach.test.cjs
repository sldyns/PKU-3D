'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(app,f),'utf8');
test('Jian Hall visitors can follow the graded stone from the north lake road up every tread and back',()=>{
 const ctx=vm.createContext({YY:{},Float32Array,atob,performance});
 for(const name of ['data','math','geometry','models','visibility','footprints','network','architecture-adapter','architecture-v30','landscape-v42','campus-terrain','walk-network','jianzhai200-facade238','jianzhai200-stair238']){
  vm.runInContext(read('src/'+name+'.js'),ctx,{filename:name});
 }
 ctx.document={createElement:()=>({getContext:()=>({scale(){}})})};
 const Y=ctx.YY,T=Y.CampusTerrain,id=200;
 const viewer=read('src/app-v29.js');
 vm.runInContext(viewer.slice(0,viewer.indexOf('/* Time-based orbit transitions')),ctx);
 Y.Architecture30.render=()=>({strategy:'jian',frame:{r:.09927785542711298,centre:[-52.848,-278.8075]},scale:[.6212800346295095,1.0068476066617453,.34012399434419577]});
 vm.runInContext(read('src/jianzhai200-entry238.js'),ctx);
 vm.runInContext(read('src/jianzhai-east-ground.js'),ctx);
 T.configure(JSON.parse(read('data/campus-relief.json')));
 const entry=Y.JianEastGround,mesh={points:[],vertices:new Map(),courts:new Map([[id,[]]]),crossings:[],paving:[]},walls={points:[],vertices:new Map(),courts:new Map(),crossings:[],paving:[]};
 const bake=read('tools/bake-campus-relief.cjs');
 const {packWalkways,walkVertex}=vm.runInNewContext('(function(){'+bake.slice(bake.indexOf('function packWalkways('),bake.indexOf('function tileWalkways('))+'return {packWalkways,walkVertex};})()',{Buffer,Float32Array,Uint32Array});
 const append=(m,arr,tri)=>arr.push(...tri.map(p=>walkVertex(m,p)));
 const drawn=[];
 const builder=new Y.Builder({add(key,g,m,c,meta){
  const surface=T.warp(key,g),row=Float32Array.from([...m,...Y.M.color(c),1,...meta,0,0,1,1]);
  if(!surface)row[13]+=T.objectHeight(id,m[12],m[14]);
  entry.collect(key,()=>surface||g,row,Y,(_,t)=>{append(mesh,mesh.courts.get(id),t);drawn.push(t);},(_,t)=>append(walls,walls.paving,t),t=>{append(mesh,mesh.paving,t);drawn.push(t);});
 }});
 Y.Architecture30.render(builder,{properties:{pickId:id}});
 T.registerDecks({...packWalkways(mesh),buildingPorches:[entry.walkArea()],obstacles:{version:2,regions:[{owner:id,bounds:[-50,-280,-33,-268],mesh:packWalkways(walls)}]}});
 const route=[[-35.37,-252.95],[-35.423,-255.055],[-35.120,-262.928],[-35.817,-270.800],[-36.397,-276.621],[-36.476,-277.416]];
 const campus={network:{nodes:[{},{}],edges:[{a:0,b:1,w:4,points:[route[0],[-36.169,-253.036]]}]}};
 const walker=Y.WalkNetwork.createWalker(Y.CAMPUS,campus);
 function visible(x,z){
  let y=-Infinity;
  for(const [a,b,c] of drawn){
   const bx=b[0]-a[0],bz=b[2]-a[2],cx=c[0]-a[0],cz=c[2]-a[2],det=bx*cz-bz*cx;
   const u=((x-a[0])*cz-(z-a[2])*cx)/det,v=((z-a[2])*bx-(x-a[0])*bz)/det;
   if(u>=0&&v>=0&&u+v<=1)y=Math.max(y,a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]));
  }
  return y;
 }
 for(const offset of [-.50,0,.50]){
  const points=route.map(([x,z])=>[x+offset,z-offset*.0996]),visited=[points[0]];
  assert.ok(walker.enterNearby(points[0]));
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.07);
   for(let j=1;j<=n;j++)visited.push(a.map((v,k)=>v+(b[k]-v)*j/n));
  }
  const walk=p=>{
   assert.ok(walker.tryStep(p),'blocked at '+p+' from '+walker.position+' on '+walker.supportHeight());
   const face=visible(...p),shoe=walker.supportHeight();
   if(Number.isFinite(face))assert.ok(Math.abs(face-shoe)<.001,'visible '+face+' vs shoe '+shoe+' at '+p);
   else assert.ok(Math.abs(shoe-T.height(...p)-.12)<.001,'expected street at '+p);
  };
  visited.slice(1).forEach(walk);
  assert.ok(Math.abs(walker.supportHeight()-3.46)<.001);
  assert.equal(walker.allowed([points.at(-1)[0]-.10,points.at(-1)[1]-1]),false,'closed facade');
  visited.slice(0,-1).reverse().forEach(walk);
 }
 const y=T.objectHeight(id,0,0);
 assert.ok(T.wallHits(-34.93,-272.0,y+.92,y+2.10,.22),'green rail');
 // The terminal section follows the drawn street edge across its full width.
 for(const x of [-36.20,-35.90,-35.45,-35.10,-34.65]){
  const edge=-255.05466+(x+35.41802)*(-2.554/101.990);
  assert.equal(visible(x,edge+.002),-Infinity,'no second paving on the street');
  assert.ok(Math.abs(visible(x,edge-.002)-T.height(x,edge)-.12)<.001,'flush road joint');
 }
});
