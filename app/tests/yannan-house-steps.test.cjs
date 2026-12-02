'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(app,f),'utf8');
const packet=process.env.PKU_YANNAN_HOUSE_PACKET||path.join(app,'assets/runtime-v46/scene/relief-walkways.json');
function loadTerrain(){
 const env=vm.createContext({YY:{},Float32Array,atob,performance});
 for(const file of ['data','math','geometry','models','footprints','network','architecture-adapter','architecture-v30','landscape-v42','campus-terrain','walk-network']){
  vm.runInContext(read('src/'+file+'.js'),env,{filename:file});
 }
 const source=read('src/app-v29.js');vm.runInContext(source.slice(0,source.indexOf('/* Time-based orbit transitions')),env);
 const Y=env.YY,t=Y.CampusTerrain;t.configure(JSON.parse(read('data/campus-relief.json')));t.registerDecks(JSON.parse(fs.readFileSync(packet,'utf8')));
 return {Y,t};
}
test('Yannan 51 and 52 reach their closed doors over the drawn exterior stone and return', {skip:!fs.existsSync(packet)},()=>{
 const {Y,t}=loadTerrain();
 // Local distances are from the centre of the left closed leaf. Heights are
 // relative to the building's own terrain anchor so a full regrade is exercised.
 for(const [id,leaf,normal,rim,rises,porch,doorFace] of [
  [258,[-117.097672,340.409332],[.013737665,.999905634],3.077736,[[2.965,.159980]],.378489,.019],
  [259,[-84.382324,341.827301],[.002724349,.999996289],2.895012,[[2.785,.12],[2.465,.24],[2.145,.36]],.36,.058]
 ]){
  const at=d=>leaf.map((n,i)=>n+normal[i]*d),w=Y.WalkNetwork.createWalker(Y.CAMPUS,{network:{nodes:[{},{}],edges:[{a:0,b:1,points:[at(9),at(7)],w:2}]}});
  const start=rim+5,base=t.objectHeight(id,...leaf);
  assert(w.enterNearby(at(start)));assert(Math.hypot(...w.position.map((p,i)=>p-at(start)[i]))<.005);
  const trace=[[...w.position]];let last=start,stop=null;
  for(let d=start-.018;d>-.45;d-=.018){
   const q=at(d);
   if(!w.tryStep(q)){stop=q;break;}
   trace.push(q);last=d;
  }
  assert(stop&&last-doorFace>=.215&&last-doorFace<=.245,'stop one body radius before the closed leaf');
  assert(t.wallHits(...stop,w.supportHeight()+.23,w.supportHeight()+1.68,.22));
  assert(Math.abs(w.supportHeight()-base-porch)<.001);
  for(const [d,h] of rises)assert(Math.abs(w.surface(...at(d))-base-h)<.001,'exposed stone supports feet');
  assert(!w.allowed(at(-.85)),'the interior remains enclosed');
  for(const q of trace.slice(0,-1).reverse())assert(w.tryStep(q),'continuous descent');
 }
});

test('No.57 has two grounded exterior stones, a supported sill and solid paired gate piers', {skip:!fs.existsSync(packet)},()=>{
 const {Y,t}=loadTerrain(),centre=-60.216381,base=t.objectHeight(5,centre,470.50);
 for(const offset of [0,-.39,.39,-.83,.83]){
  const x=centre+offset,at=z=>[x,z];
  const network={nodes:[{},{}],edges:[{a:0,b:1,points:[at(476),at(474)],w:2}]};
  const w=Y.WalkNetwork.createWalker(Y.CAMPUS,{network});
  assert(w.enterNearby(at(473.3)));
  assert(Math.hypot(...w.position.map((p,i)=>p-at(473.3)[i]))<.005);
  const trace=[];let blocked;
  for(let z=473.28;z>470.2;z-=.012){
   const q=at(z);
   if(!w.tryStep(q)){blocked=q;break;}
   const y=w.supportHeight();
   if(z<472.05&&z>470.82){
    const h=z>471.31?.073:.155;
    assert(Math.abs(y-base-h)<.001,'feet lie on each exposed tread');
   }
   trace.push([q,y]);
  }
  assert(blocked&&t.wallHits(...blocked,w.supportHeight()+.23,w.supportHeight()+1.68,.22));
  const pier=Math.abs(offset)>.8,stop=blocked[1];
  assert(pier?stop>471.12&&stop<471.15:stop>470.77&&stop<470.80,'correct physical stopping face');
  assert(Math.abs(w.supportHeight()-base-(pier?.155:.165))<.001);
  assert(!w.allowed(at(469.9)),'gate interior stays enclosed');
  for(const [q,y] of trace.slice(0,-1).reverse()){
   assert(w.tryStep(q));
   assert(Math.abs(w.supportHeight()-y)<.001,'descent uses the same stone');
  }
 }
});

test('Wang Li residence climbs the central stair, turns within the south loggia and stops at its closed door', {skip:!fs.existsSync(packet)},()=>{
 const {Y,t}=loadTerrain(),r=.0006574,c=Math.cos(r),s=Math.sin(r);
 const at=(u,v)=>[-80.266502+u*c+v*s,389.681-u*s+v*c];
 const base=t.objectHeight(260,...at(0,0));
 for(const offset of [0,-.43,.43]){
  const path=[at(offset,7.8),at(offset,4.08),at(2.94+offset,4.08),at(2.94+offset,2.75)];
  const network={nodes:[{},{}],edges:[{a:0,b:1,points:[at(offset,11),at(offset,9)],w:2}]};
  const w=Y.WalkNetwork.createWalker(Y.CAMPUS,{network});
  assert(w.enterNearby(path[0]));
  assert(Math.hypot(...w.position.map((n,i)=>n-path[0][i]))<.005);
  const forward=[];let stop=null;
  for(let leg=1;leg<path.length&&!stop;leg++){
   const a=path[leg-1],b=path[leg];
   const steps=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.014);
   for(let j=1;j<=steps;j++){
    const q=a.map((n,i)=>n+(b[i]-n)*j/steps);
    if(!w.tryStep(q)){stop=q;break;}
    forward.push([q,w.supportHeight()]);
   }
  }
  assert(stop&&stop[1]>393.10&&stop[1]<393.13,'cross the central arcade and reach the recessed leaf');
  assert(t.wallHits(...stop,w.supportHeight()+.23,w.supportHeight()+1.68,.22));
  for(const [v,h] of [[6.30,.111],[5.91,.215],[5.52,.32007],[4.12,.32007]]){
   assert(Math.abs(w.surface(...at(offset,v))-base-h)<.001,'registered stone supports the approach');
  }
  assert(!w.allowed(at(2.94,2.60)),'rear rooms stay closed');
  assert(t.wallHits(...at(1.69,5.11),base+.55,base+1.85,.22),'original numbered pier stays solid');
  for(const [q,h] of forward.slice(0,-1).reverse()){
   assert(w.tryStep(q),'continuous return from the door around the corner');
   assert(Math.abs(w.supportHeight()-h)<.001);
  }
 }
});

test('No.53 south porch supports all three treads and blocks both piers and the closed leaves', {skip:!fs.existsSync(packet)},()=>{
 const {Y,t}=loadTerrain(),site=Y.WalkNetwork.yannan53Porch;
 const toe=site.paving.at(-1),stop=site.route.at(-1);
 const w=Y.WalkNetwork.createWalker(Y.CAMPUS,{network:{nodes:[{},{}],edges:[{a:0,b:1,points:[toe,stop],w:1.4}]}});
 const distance=Math.hypot(stop[0]-toe[0],stop[1]-toe[1]);
 const n=stop.map((v,i)=>(v-toe[i])/distance),at=(d,u=0)=>[toe[0]+d*n[0]-u*n[1],toe[1]+d*n[1]+u*n[0]];
 const base=t.objectHeight(263,...stop),top=d=>w.surface(...at(d))-base;
 assert(t.hasCourt(263));
 for(const [d,h] of [[.12,.18],[.43,.32],[.72,.46],[1.55,.46],[distance,.46]]){
  assert(Math.abs(top(d)-h)<.002,'stone height at '+d);
  assert(Math.abs(t.courtFloor(263,...at(d))-base-h)<.002);
 }
 for(const [a,b] of [[-.65,distance],[distance,-.65]]){
  w.position=at(a);w.supportPoint=null;
  const steps=Math.ceil(Math.abs(b-a)/.045);
  for(let i=1;i<=steps;i++)assert(w.tryStep(at(a+(b-a)*i/steps)));
 }
 for(const u of [-2.06+.90,2.06+.90]){
  const p=at(1.21,u);assert(!w.canStand(p,w.surface(...p)),'solid brick pier');
 }
 const closed=at(distance+.47);assert(!w.canStand(closed,w.surface(...closed)),'closed door leaf');
 assert.equal(t.courtFloor(263,...at(1.3,5)),null,'the garden beside the porch remains soil');
});
