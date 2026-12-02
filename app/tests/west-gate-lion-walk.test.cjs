'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),packet=process.env.PKU_WEST_LIONS_PACKET||path.join(app,'assets/runtime-v46/scene/relief-walkways.json');
test('both scanned West Gate lion bases block all four sides and the centre doorway follows the prepared gate',
 {skip:!fs.existsSync(packet)},()=>{
 const env=vm.createContext({YY:{},Float32Array,atob,performance}),read=f=>fs.readFileSync(path.join(app,f),'utf8');
 for(const name of ['data','math','geometry','models','footprints','network','architecture-adapter','architecture-v30','landscape-v42','campus-terrain','walk-network'])vm.runInContext(read('src/'+name+'.js'),env);
 const src=read('src/app-v29.js');vm.runInContext(src.slice(0,src.indexOf('/* Time-based orbit transitions')),env);
 const Y=env.YY,t=Y.CampusTerrain;t.configure(JSON.parse(read('data/campus-relief.json')));t.registerDecks(JSON.parse(fs.readFileSync(packet)));
 const entrance=[-470,-142.335],directions=[[-1,0],[1,0],[0,-1],[0,1]];
 function walker(){return Y.WalkNetwork.createWalker(Y.CAMPUS,{network:{nodes:[{},{}],edges:[{a:0,b:1,points:[[-474,-142.335],entrance],w:3}]}});}
 function follow(points){
  const w=walker();assert(w.enterNearby(points[0]));assert(Math.hypot(...w.position.map((v,i)=>v-points[0][i]))<.01);
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],n=Math.ceil(Math.hypot(...b.map((v,j)=>v-a[j]))/.032);
   for(let k=1;k<=n;k++){
    const p=a.map((v,j)=>v+(b[j]-v)*k/n),h=w.supportHeight();if(!w.tryStep(p))return {p:[...w.position],body:t.wallHits(...p,h+.23,h+1.68,.22)};
   }
  }
  return null;
 }
 for(const c of [[-466.582611,-148.283890],[-466.426636,-136.248444]]){
  const h=walker().surface(...c);
  for(const [dx,dz] of directions){
   const at=d=>[c[0]+dx*d,c[1]+dz*d],contact=dx?.90:.64;
   assert(!t.wallHits(...at(contact+.19),h+.23,h+1.68,.22));
   assert(t.wallHits(...at(contact),h+.23,h+1.68,.22),'occupies the photographed stone side');
   // A direct approach to the east side from this fixture crosses the lion.
   // Its east face was checked independently above.
   if(dx===1)continue;
   const lead=at(1.85);assert(follow([entrance,[-469.5,lead[1]],lead,c])?.body);
  }
 }
 assert.equal(follow([entrance,[-470,-151.5],[-470,-133.1],entrance]),null,'continuous north-south walk in front of the gate');
 const crossing=[[-474,-142.335],[-450,-142.335]];
 if(!t.westGate){
  const west=follow(crossing);
  assert(west&&!west.body&&Math.abs(west.p[0]+466.20)<.06,'legacy packet retains the original envelope');
  return;
 }
 assert.equal(follow(crossing),null);
 assert.equal(follow([...crossing].reverse()),null);
 for(const z of [-142.93,-141.75])assert.equal(follow([entrance,[-470,z],[-453,z]]),null,'centre doorway admits a lane on each side');
 for(const z of [-145.63,-139.03]){
  const stopped=follow([entrance,[-470,z],[-450,z]]);
  assert(stopped&&stopped.p[0]>-465&&stopped.p[0]<-463,'partly closed leaves stop the visitor');
 }
 assert(Math.abs(walker().surface(-461.159,-142.335)-1.236173)<.002,'walk support matches the placed stone slab');
});
