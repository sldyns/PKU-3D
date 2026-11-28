'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(app,f),'utf8');
const packet=process.env.PKU_YANNAN_HOUSE_PACKET||path.join(app,'assets/runtime-v46/scene/relief-walkways.json');
test('Yannan 51 and 52 reach their closed doors over the drawn exterior stone and return', {skip:!fs.existsSync(packet)},()=>{
 const env=vm.createContext({YY:{},Float32Array,atob,performance});
 for(const file of ['data','math','geometry','models','footprints','network','architecture-adapter','architecture-v30','landscape-v42','campus-terrain','walk-network']){
  vm.runInContext(read('src/'+file+'.js'),env,{filename:file});
 }
 const source=read('src/app-v29.js');vm.runInContext(source.slice(0,source.indexOf('/* Time-based orbit transitions')),env);
 const Y=env.YY,t=Y.CampusTerrain;t.configure(JSON.parse(read('data/campus-relief.json')));t.registerDecks(JSON.parse(fs.readFileSync(packet,'utf8')));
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
