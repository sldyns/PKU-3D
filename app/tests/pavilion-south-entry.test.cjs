'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(app,f),'utf8');
const packetPath='assets/runtime-v46/scene/relief-walkways.json';
const packet=fs.existsSync(path.join(app,packetPath))&&JSON.parse(read(packetPath));
const context=vm.createContext({YY:{},Float32Array,atob,performance});
for(const n of ['data','math','geometry','models','footprints','network','architecture-adapter','architecture-v30',
 'landscape-v42','campus-terrain','honghu-marker','pavilion-north-terrace','walk-network']){
 vm.runInContext(read('src/'+n+'.js'),context,{filename:n});
}
const viewer=read('src/app-v29.js');vm.runInContext(viewer.slice(0,viewer.indexOf('/* Time-based orbit transitions')),context);
const Y=context.YY,T=Y.CampusTerrain,H=Y.HonghuMarker,centre=Y.CAMPUS.features.find(f=>f.properties.pickId===390).properties.centre;
const terrace=(east,north)=>[centre[0]+Math.cos(.02)*east-Math.sin(.02)*north,centre[1]-Math.sin(.02)*east-Math.cos(.02)*north];
T.configure(JSON.parse(read('data/campus-relief.json')));if(packet)T.registerDecks(packet);
const graph={nodes:[{},{}],edges:[{a:0,b:1,w:2,points:[H.point(-1.4,-2),H.point(-1.4,2)]}]};
function visitor(){return Y.WalkNetwork.createWalker(Y.CAMPUS,{network:graph});}
function walk(points){
 const w=visitor();w.position=points[0];const heights=[w.supportFloor()];
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.025);
  for(let j=1;j<=n;j++){
   const p=[a[0]+(b[0]-a[0])*j/n,a[1]+(b[1]-a[1])*j/n];
   if(!w.tryStep(p))return {blocked:p,heights,feet:w.supportFloor(),position:w.position};
   heights.push(w.supportFloor());
  }
 }
 return {blocked:null,heights,feet:w.supportFloor(),position:w.position};
}
const close=(x,y)=>Math.abs(x-y)<.001;
test('the original seven south stones, upper hillside and both pavilion slabs support the full return walk',{skip:!packet},()=>{
 const south=[H.point(-1.15),H.point(4.54),terrace(0,-4.9),centre];
 for(const route of [south,south.slice().reverse()]){
  const leg=walk(route);assert.equal(leg.blocked,null);
  for(const step of H.steps()){
   const h=T.objectHeight(390,...centre)+step.height;
   assert(leg.heights.some(y=>close(y,h)),'missing originally drawn stone at '+h);
  }
  for(const h of [4.04,4.34,4.48])assert(leg.heights.some(y=>close(y,h)),'missing hill or slab at '+h);
  assert(close(leg.feet,visitor().surface(...route.at(-1))));
 }
 assert(close(walk(south).feet,4.48));
 assert(close(T.walkFloor(...terrace(0,-3.72)),4.34));
 assert(close(T.walkFloor(...centre),4.48));
});
test('the four column bases, north rail and high north terrace face stop a walker',{skip:!packet},()=>{
 for(const u of [-2.58,2.58])for(const n of [-2.58,2.58]){
  assert(walk([terrace(u-Math.sign(u)*1.05,n),terrace(u,n)]).blocked);
 }
 const rail=[terrace(0,1.93),terrace(0,3.16)];
 for(const r of [rail,rail.slice().reverse()])assert(walk(r).blocked);
 assert(walk([terrace(0,6),terrace(0,3.95)]).blocked);
});
test('a walk packet without the pavilion floor registration keeps the original solid footprint',{skip:!packet},()=>{
 const legacy={...packet};delete legacy.openXiaojingPavilion;
 try{
  T.registerDecks(legacy);assert.equal(visitor().allowed(centre),false);
  assert(walk([terrace(0,-5.3),centre]).blocked);
 }finally{T.registerDecks(packet);}
 assert.equal(visitor().allowed(centre),true);
});

test('east stair treads stay above the hill and lead onto the summit in both directions',{skip:!packet},()=>{
 const [cx,cz]=centre;
 for(let j=0;j<14;j++){
  const x=cx+6.3+j*.55;
  for(const dx of [-.236,0,.236])for(const dz of [-.94,0,.94]){
   const q=[x+dx,cz+dz],tread=T.walkFloor(...q),soil=T.sculptedFloor(...q);
   assert(Number.isFinite(tread)&&Number.isFinite(soil));
   assert(tread>soil+.004,'buried tread at '+q);
  }
 }
 const route=[[cx+16,cz],centre];
 for(const pts of [route,route.slice().reverse()])assert.equal(walk(pts).blocked,null);
});
