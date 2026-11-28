'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
const packet='assets/runtime-v46/scene/relief-walkways.json';
test('Old Geology Hall keeps both stairs continuous to their landings and stops at the closed doors',
 {skip:!fs.existsSync(path.join(root,packet))},()=>{
 const c=vm.createContext({YY:{},performance,Float32Array,atob});
 for(const n of ['data','math','geometry','models','footprints','network','architecture-adapter','architecture-v30','landscape-v42','campus-terrain','walk-network']){
  vm.runInContext(read('src/'+n+'.js'),c,{filename:n});
 }
 const app=read('src/app-v29.js');
 vm.runInContext(app.slice(0,app.indexOf('/* Time-based orbit transitions')),c);
 const Y=c.YY,t=Y.CampusTerrain;
 t.configure(JSON.parse(read('data/campus-relief.json')));
 t.registerDecks(JSON.parse(read(packet)));
 const network={nodes:[{},{}],edges:[{a:0,b:1,points:[[147,154],[148,154]],w:2}]};
 const walker=Y.WalkNetwork.createWalker(Y.CAMPUS,{network,trees:[],fenceRuns:[]});
 assert(t.hasCourt(185));
 for(const [x,z,direction] of [[149.227104515,181.859385445,1],[148.324491984,165.424152236,-1]]){
  const r=Math.atan2(3.453,62.874),ux=Math.sin(r)*direction,uz=Math.cos(r)*direction;
  const at=(d,offset)=>[x+ux*d+uz*offset,z+uz*d-ux*offset];
  const base=t.objectHeight(185,x,z);
  for(const offset of [0,-.8,.8]){
   for(const [d,h] of [[1.45,.18],[1.08,.36],[.76,.54],[.35,.54]]){
    assert(Math.abs(t.courtFloor(185,...at(d,offset))-base-h)<.001,'grounded step '+[d,h]);
   }
   const origin=at(4,offset);
   assert(walker.enterNearby(origin));
   assert(Math.hypot(walker.position[0]-origin[0],walker.position[1]-origin[1])<.01);
   const trace=[origin];
   for(let i=1;i<=61;i++){
    const next=at(4-i*.06,offset);
    assert(walker.tryStep(next),'approach '+[direction,offset,i]);
    trace.push(next);
   }
   for(const q of trace.slice(0,-1).reverse())assert(walker.tryStep(q),'return down three treads');
  }
  assert(!walker.allowed(at(-.35,0)),'closed inner door');
  assert(!walker.allowed(at(.1,4.3)),'solid adjacent wall');
  assert.equal(t.courtFloor(185,...at(-1,0)),null,'no support inside the building');
 }
});
