'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(app,f),'utf8');
const packet='assets/runtime-v46/scene/relief-walkways.json',present=fs.existsSync(path.join(app,packet));
const env=vm.createContext({YY:{},Float32Array,atob,performance});
for(const n of ['data','math','geometry','models','footprints','architecture-adapter','architecture-v30','landscape-v42','campus-terrain','honghu-marker','walk-network']){
 vm.runInContext(read('src/'+n+'.js'),env,{filename:n});
}
const visitor=read('src/app-v29.js');vm.runInContext(visitor.slice(0,visitor.indexOf('/* Time-based orbit transitions')),env);
const Y=env.YY,H=Y.HonghuMarker,T=Y.CampusTerrain,P=H.point;
T.configure(JSON.parse(read('data/campus-relief.json')));
if(present)T.registerDecks(JSON.parse(read(packet)));
const graph={nodes:[{},{}],edges:[{a:0,b:1,points:[P(-1.4,-2),P(-1.4,2)],w:2}]};
function start(p){
 const w=Y.WalkNetwork.createWalker(Y.CAMPUS,{network:graph});
 assert(w.enterNearby(p));assert(Math.hypot(w.position[0]-p[0],w.position[1]-p[1])<.001);return w;
}
function walk(w,to){
 const p=w.position,dx=to[0]-p[0],dz=to[1]-p[1],d=Math.hypot(dx,dz),n=Math.ceil(d/.024);
 w.yaw=Math.atan2(dx,-dz);const visited=[];
 for(let i=0;i<n;i++){
  const before=w.supportHeight();w.move(1,0,d/n/2.1);
  const h=w.supportHeight();assert(h-before<=.26001&&before-h<=.32001);visited.push(h);
 }
 return {gap:Math.hypot(to[0]-w.position[0],to[1]-w.position[1]),visited};
}
test('the seven south treads join the hill in both directions, including beside both stone edges',{skip:!present},()=>{
 const steps=H.steps(),datum=T.objectHeight(390,...P(0));assert.equal(steps.length,7);
 for(const side of [-.5,0,.5]){
  const a=P(-1.15,side),b=P(5,side),w=start(a);
  const up=walk(w,b),down=walk(w,a);assert(up.gap<.001&&down.gap<.001);
  for(const step of steps){
   const p=P((step.start+step.end)/2,side),height=datum+step.height+.018*side;
   assert(Math.abs(T.walkFloor(...p)-height)<.0001);
   for(const leg of [up,down])assert(leg.visited.some(y=>Math.abs(y-height)<.0002));
  }
 }
});
test('the high outer stone edge rejects an oversize sideways step while the lower edge admits it',{skip:!present},()=>{
 // Near the front of this same slab the hillside is lower, exposing its waist.
 // Both start and target are in unobstructed ground-plan space.
 const a=P(2.20,-.71),b=P(2.20,-.58),w=start(a);
 assert(w.allowed(a)&&w.allowed(b));
 const rise=w.surface(...b)-w.surface(...a);assert(rise>.32&&rise<.36);
 assert.equal(w.tryStep(b),false);assert(Math.hypot(w.position[0]-a[0],w.position[1]-a[1])<.001);
 const reverse=start(b);assert.equal(reverse.tryStep(a),false);
 // At the back of this slab the lower right edge opens onto soil. The
 // trees obstruct the left shoulder here. The next slab clears both sides.
 const lower=[P(2.59,.05),P(2.59,3.35)],across=[P(3.15,-1.65),P(3.15,1.65)];
 const lowRise=w.surface(...P(2.59,.58))-w.surface(...P(2.59,.71));
 assert(lowRise>.10&&lowRise<.15);
 for(const [near,far] of [lower,across]){
  assert(walk(start(near),far).gap<.001);
  assert(walk(start(far),near).gap<.001);
 }
});
test('the stone bearing the lake name stops a visitor from both sides',{skip:!present},()=>{
 const marker=H.footprint(),angle=-Math.PI/12;
 // A 15-degree turn clears both trunks while retaining the 1.8 m approach
 // on each side of the stone. The last attempted step meets its visible face.
 for(const sign of [-1,1]){
  const along=sign*1.8*Math.cos(angle),across=sign*1.8*Math.sin(angle);
  const w=start(P(.69-along,-1.09-across));
  const goal=P(.69+along,-1.09+across),end=walk(w,goal);
  assert(end.gap>1.95&&end.gap<2.6);assert(!Y.Footprints.inside(w.position,marker));
 }
});
test('the two former starting points overlap the measured lower trunk and the visitor chooses clear ground',{skip:!present},()=>{
 const w=Y.WalkNetwork.createWalker(Y.CAMPUS,{network:graph});
 for(const p of [P(2.24,-.71),P(2.49,-1.09)]){
  const feet=w.surface(...p);
  assert(T.wallHits(...p,feet+.23,feet+1.68,.22));
  assert(!Y.Footprints.inside(p,H.footprint()));
  assert(w.enterNearby(p));
  assert(Math.hypot(w.position[0]-p[0],w.position[1]-p[1])>.001);
 }
});
