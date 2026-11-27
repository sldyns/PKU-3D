'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const packet='assets/runtime-v46/scene/relief-walkways.json';

test('Xueyi south steps carry the visitor up and back, with level-dependent side access',{skip:!fs.existsSync(path.join(root,packet))},()=>{
 const context=vm.createContext({YY:{},atob,Float32Array,performance});
 for(const name of ['data','math','geometry','models','footprints','network','architecture-adapter','architecture-v30','landscape-v42','campus-terrain','building053-v46','walk-network']){
  vm.runInContext(read('src/'+name+'.js'),context,{filename:name});
 }
 const code=read('src/app-v29.js');
 vm.runInContext(code.slice(0,code.indexOf('/* Time-based orbit transitions')),context);
 const Y=context.YY,T=Y.CampusTerrain,B=Y.Building053;
 T.configure(JSON.parse(read('data/campus-relief.json')));
 T.registerDecks(JSON.parse(read(packet)));
 const point=(x,z)=>B.world(B.W/2+x,B.D-B.I+z);
 const datum=T.objectHeight(179,...point(0,.87));
 const graph={nodes:[{},{}],edges:[{a:0,b:1,points:[point(-5,4.1),point(5,4.1)],w:2}]};
 function start(x,z){
  const w=Y.WalkNetwork.createWalker(Y.CAMPUS,{network:graph});
  const p=point(x,z);assert(w.enterNearby(p));assert(Math.hypot(w.position[0]-p[0],w.position[1]-p[1])<.001);return w;
 }
 function walk(w,to){
  const a=w.position,dx=to[0]-a[0],dz=to[1]-a[1],length=Math.hypot(dx,dz),n=Math.ceil(length/.05);
  const heights=[w.supportHeight()];w.yaw=Math.atan2(dx,-dz);
  for(let i=0;i<n;i++){w.move(1,0,length/n/2.1);heights.push(w.supportHeight());}
  return {heights,gap:Math.hypot(w.position[0]-to[0],w.position[1]-to[1])};
 }
 const w=start(0,4.03),up=walk(w,point(0,.87)),down=walk(w,point(0,4.03));
 assert(up.gap<.001&&down.gap<.001);
 for(let i=0;i<5;i++){
  const expected=datum+.17*(5-i);
  assert(Math.abs(T.walkFloor(...point(0,1.91+i*.33))-expected)<.001);
  for(const leg of [up,down])assert(leg.heights.some(y=>Math.abs(y-expected)<.001));
 }
 assert(Math.abs(T.walkFloor(...point(0,.87))-datum-.85)<.001);
 const low=walk(start(3.3,3.23),point(4.55,3.23));
 assert(low.gap<.001&&low.heights.at(-1)<datum+.17);
 const highVisitor=start(3.2,4.03);assert(walk(highVisitor,point(3.2,.87)).gap<.001);
 const high=walk(highVisitor,point(4.6,.87));
 assert(high.gap>.5&&high.heights.every(y=>Math.abs(y-datum-.85)<.001));
 const outside=start(4.4,4.03);assert(walk(outside,point(4.4,.87)).gap<.001);
 const side=walk(outside,point(3.0,.87));
 assert(side.gap>.5&&side.heights.every(y=>y<datum+.17));
});
