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

test('entrance guides use only the local library and west teaching landings',()=>{
 const fit=require('../tools/library-teaching-entrance-guides.cjs');
 // Both teaching levels coexist at x=60. The existing bridge guide owns them.
 const points=[],courts=new Map();
 function top(owner,x,y){
  const start=points.length/3;
  points.push(x,y,0,x,y,1,x+1,y,0);
  if(!courts.has(owner))courts.set(owner,[]);
  courts.get(owner).push(start,start+1,start+2);
 }
 top(1,0,2);top(1,0,2.3);top(92,20,3.1);top(92,20,3.4);top(92,60,3.77);top(92,60,0);
 const edges=[['way/1101490161',0],['way/970687417',20],['way/1160812196',20],
  ['way/1101490161',-10],['way/1157605800',60]].map(([source,x],id)=>({source,id,x}));
 const raw=id=>{
  const x=edges[id].x;
  return [[x,1,0],[x,1,1],[x+1,1,0]].flatMap(p=>[...p,0,0,0,0,0]);
 };
 const strips=fit({edges},{points,courts},raw);
 assert.deepEqual(Object.keys(strips),['0','1','2']);
 for(const [id,y] of [[0,2.3],[1,3.4],[2,3.4]]){
  assert.equal(strips[id].length,9);
  for(let i=1;i<9;i+=3)assert(Math.abs(strips[id][i]-y)<1e-6);
 }
});
