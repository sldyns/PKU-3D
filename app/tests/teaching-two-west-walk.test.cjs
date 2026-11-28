'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const packet='assets/runtime-v46/scene/relief-walkways.json';
test('the west five tread tops reach the closed Teaching Two doors and the eastern bridge still enters its recess',{skip:!fs.existsSync(path.join(root,packet))},()=>{
 const c=vm.createContext({YY:{},Float32Array,atob,performance});
 for(const n of ['data','math','geometry','models','footprints','architecture-adapter','architecture-v30','landscape-v42','campus-terrain','teaching-courtyard','walk-network'])
  vm.runInContext(read('src/'+n+'.js'),c,{filename:n});
 const app=read('src/app-v29.js');vm.runInContext(app.slice(0,app.indexOf('/* Time-based orbit transitions')),c);
 const Y=c.YY,T=Y.CampusTerrain,east=Y.TeachingCourtyard;
 T.configure(JSON.parse(read('data/campus-relief.json')));
 T.registerDecks(JSON.parse(read(packet)));
 const graph={nodes:[{},{}],edges:[{a:0,b:1,w:3,points:[[236.492,427.216],[251.066,425.903]]}]};
 const w=Y.WalkNetwork.createWalker(Y.CAMPUS,{network:graph,fenceRuns:[],trees:[]});
 const centre=[251.06569778,425.90320950],ux=.04749,uz=.998872,world=(s,d)=>[centre[0]+ux*s-uz*d,centre[1]+uz*s+ux*d];
 const datum=T.objectHeight(92,...centre);
 for(const lateral of [-2.5,0,2.5]){
  const start=world(lateral,6),visited=[start],levels=new Set();let last=6;
  assert(w.enterNearby(start,Math.atan2(uz,ux)));
  for(let i=1;i<365;i++){
   const d=6-i*.03,q=world(lateral,d);if(!w.tryStep(q))break;
   visited.push(q);last=d;
   if(d<2.09&&d>.46)levels.add(Math.round((w.supportHeight()-datum)*1000));
   if(d<-.15)assert(Math.abs(w.supportHeight()-datum-.68)<.002);
  }
  assert.deepEqual([...levels].sort((a,b)=>a-b),[136,272,408,544,680]);
  assert(last< -3.3&&last> -3.7,'closed west glazing must stop the walking capsule: '+last);
  for(let i=visited.length-2;i>=0;i--)assert(w.tryStep(visited[i]),'descends all five treads');
 }
 const p=east.world(.8,12.5);assert(w.enterNearby(p));
 for(let i=1;i<=80;i++)assert(w.tryStep(east.world(.8-i*.05,12.5)),'east bridge at u='+(.8-i*.05)+' feet='+w.supportHeight()+' p='+east.local(...w.position));
 assert(Math.abs(w.supportHeight()-datum-east.bridge)<.01);
 assert(!w.allowed(world(12,-1)),'the west brick facade still blocks walking');
});
