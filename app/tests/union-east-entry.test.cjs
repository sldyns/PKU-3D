'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
test('the Union east steps meet the alley grade and stop at the closed leaves',()=>{
 const ctx=vm.createContext({YY:{},Float32Array,atob,performance});
 for(const file of ['data','math','geometry','models','footprints','network','architecture-adapter','architecture-v30','landscape-v42','campus-terrain','walk-network'])
  vm.runInContext(read('src/'+file+'.js'),ctx);
 const source=read('src/app-v29.js');
 vm.runInContext(source.slice(0,source.indexOf('/* Time-based orbit transitions')),ctx);
 const Y=ctx.YY,T=Y.CampusTerrain;
 T.configure(JSON.parse(read('data/campus-relief.json')));
 T.registerDecks(JSON.parse(read('assets/runtime-v46/scene/relief-walkways.json')));
 const datum=T.objectHeight(1339,-139.57,481.4);
 for(const side of [-.44,0,.44]){
  const w=Y.WalkNetwork.createWalker(Y.CAMPUS,{network:{nodes:[],edges:[]},trees:[],fenceRuns:[]});
  const z=481.4+side;
  w.position=[-135.4,z];
  const start=w.position.slice();
  for(let i=1;i<=153;i++)assert.ok(w.tryStep([start[0]-i*.025,z]),'continuous entrance approach');
  assert.ok(Math.abs(w.supportHeight()-datum-.415)<.001);
  for(const [depth,h] of [[1.03,.275],[.72,.415],[.43,.415]])assert.ok(Math.abs(T.walkFloor(-139.57+depth,z)-datum-h)<.001);
  const near=w.position.slice();
  let hit=false;
  for(let i=1;i<18;i++)if(!w.tryStep([near[0]-i*.02,z])){hit=true;break;}
  assert.ok(hit && Math.abs(w.position[0]-(-139.57+.044))>=.22 && Math.abs(w.position[0]-(-139.57+.044))<.32,'stop ahead of photographed door');
  const stop=w.position.slice();
  const n=Math.ceil((start[0]-stop[0])/.025);
  for(let i=1;i<=n;i++)assert.ok(w.tryStep([stop[0]+(start[0]-stop[0])*i/n,z]));
 }
});
