const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync('app/src/app-v29.js','utf8');
function setup(roads=[{points:[[0,30],[0,-30]],w:6}],options={}){
 const c=vm.createContext({YY:{}});vm.runInContext(fs.readFileSync('app/src/network.js','utf8'),c);vm.runInContext(source.split('/* Campus viewer */')[0],c);
 const graph=c.YY.Network.build(roads),walk=new c.YY.FirstPerson(graph,options);assert(walk.enter([0,0]));return{walk,graph,Y:c.YY};
}
const near=(a,b,tolerance=1e-7)=>assert(Math.abs(a-b)<tolerance,`${a} != ${b}`);
test('eye remains at pedestrian height above terrain and dragging cannot invert camera',()=>{
 const {walk}=setup(undefined,{ground:(x,z)=>3+x*.1+z*.2});near(walk.camera().eye[1],4.80);walk.move(1,0,.1);near(walk.camera().eye[1],4.80+walk.position[1]*.2);walk.look(100,1e6);assert.equal(walk.pitch,-1.1);walk.look(0,-1e6);assert.equal(walk.pitch,1.1);assert(walk.camera().target.every(Number.isFinite));
});
test('movement is frame-time based, diagonal speed normalized and long pauses bounded',()=>{
 const a=setup([{points:[[0,100],[0,-100]],w:100}]).walk,b=setup([{points:[[0,100],[0,-100]],w:100}]).walk;
 for(let i=0;i<60;i++)a.move(1,0,1/60);for(let i=0;i<30;i++)b.move(1,1,1/30);near(Math.hypot(...a.position),2.1);near(Math.hypot(...b.position),2.1);
 const before=a.position.slice();a.move(1,0,120,true);assert(Math.hypot(a.position[0]-before[0],a.position[1]-before[1])<=.16*8.4+1e-8);
});
test('manual walking leaves road margins and crosses open ground without snapping or changing the route graph',()=>{
 const {walk}=setup([{points:[[0,20],[0,-20]],w:2},{points:[[2,20],[2,-20]],w:2}]);
 const before=JSON.stringify(walk.segments);for(let i=0;i<100;i++)walk.move(0,1,.1);near(walk.position[0],21);assert(walk.allowed([2,0]));assert.equal(JSON.stringify(walk.segments),before);
});
test('Shift is exactly twice the original fast speed, with unchanged ordinary pace',()=>{
 const a=setup().walk,b=setup().walk;for(let i=0;i<60;i++){a.move(1,0,1/60);b.move(1,0,1/60,true);}near(-a.position[1],2.1);near(-b.position[1],8.4);near(b.travel,8.4);
});
test('free entry starts on open ground without snapping to a road',()=>{
 const {walk}=setup();assert(walk.enterNearby([12,4]));near(walk.position[0],12);near(walk.position[1],4);
});
test('thin barriers cannot be crossed at doubled sprint speed',()=>{
 const {walk}=setup(undefined,{crosses:(a,b)=>a[1]>=-.025&&b[1]<-.025});walk.move(1,0,.16,true);near(walk.position[1],0);
});
test('third-person camera follows terrain, rotates and retracts before a wall',()=>{
 const {walk}=setup(undefined,{ground:()=>2,clear:(p,r)=>p[1]+r<2});const before=walk.position.slice(),first=walk.camera(),third=walk.thirdCamera();near(first.eye[1],3.80);assert(third.eye[2]>0&&third.eye[2]<1.8);near(third.target[1],3.47);assert(third.eye.every(Number.isFinite));assert.deepEqual(walk.position,before);
 walk.yaw=Math.PI/2;const turned=walk.thirdCamera();assert(turned.eye[0]<-4);near(turned.eye[2],0);walk.look(0,1e6);assert(walk.thirdCamera().eye.every(Number.isFinite));
});
test('existing intersections remain walkable in both directions',()=>{
 const {walk}=setup([{points:[[0,20],[0,-20]],w:4},{points:[[-20,0],[20,0]],w:4}]);
 for(let i=0;i<40;i++)walk.move(0,1,.1);near(walk.position[0],8.4);walk.yaw=-Math.PI/2;for(let i=0;i<40;i++)walk.move(1,0,.1);near(walk.position[0],0);
});
test('both views follow the actual road or sports surface under the player',()=>{
 const {walk}=setup(undefined,{ground:()=>2,surface:(x,z)=>2.2+x*.04});
 near(walk.camera().eye[1],3.88);near(walk.thirdCamera().target[1],3.55);
 walk.position[0]=4;near(walk.camera().eye[1],4.04);near(walk.thirdCamera().target[1],3.71);
});
const boom=view=>Math.hypot(...view.eye.map((v,i)=>v-view.target[i]));
test('small paving height changes settle while feet stay grounded; large changes and reduced motion snap safely',()=>{
 let now=0,y=.12,reduced=false;const {walk}=setup(undefined,{surface:()=>y,clock:()=>now,immediate:()=>reduced});near(walk.camera().eye[1],1.80);
 y=.20;near(walk.camera().eye[1],1.80);now=70;const eye=walk.camera().eye[1];assert(eye>1.80&&eye<1.88);near(walk.surface(...walk.position),.20);
 now=500;near(walk.camera().eye[1],1.88,.001);y=3;near(walk.camera().eye[1],4.68);
 reduced=true;y=3.12;near(walk.camera().eye[1],4.80);
});
test('both walking cameras ease a sequence of reached risers while the feet take the full step',()=>{
 for(const direction of [-1,1]){
  let now=0,level=2;
  const {walk}=setup(undefined,{clock:()=>now,stepFloor:()=>level,surface:()=>level,canStand:()=>true});
  let filtered=level;near(walk.floorHeight(),filtered);
  for(let i=1;i<=4;i++){
   now+=16;level+=direction*.285;
   assert(walk.tryStep([0,-i*.1]));near(walk.supportFloor(),level);
   filtered+=(level-filtered)*(-Math.expm1(-.016/.07));
   near(walk.camera().eye[1],filtered+1.68);near(walk.thirdCamera().target[1],filtered+1.35);
  }
  // An explicit change of level still places the camera on the new floor.
  now+=16;level+=2;assert(walk.enterFloor([1,0],level));near(walk.floorHeight(),level);
 }
});
test('follow distance reaches the requested value without twelve-centimetre quantization',()=>{
 const {walk}=setup();for(const d of [2,2.035,4.5,7.999,8]){walk.thirdDistance=d;near(boom(walk.thirdCamera()),d);}
});
test('wall contact is continuous to a millimetre while a nearby wall moves',()=>{
 let wall=2;const {walk}=setup(undefined,{clear:(p,r)=>p[1]+r<wall});let previous=0;
 for(let i=0;i<20;i++){wall=2+i*.01;const view=walk.thirdCamera(),length=boom(view);assert(view.eye[2]+.22<wall);near(length,(wall-.22)/Math.cos(.24),.001);if(i)assert(length-previous<.012);previous=length;}
});
test('swept boom stops before a thin edge even if its endpoints are clear',()=>{
 const {walk}=setup(undefined,{crosses:(a,b)=>a[1]<.8&&b[1]>=.8});const view=walk.thirdCamera();assert(view.eye[2]<.8);near(view.eye[2],.8,.001);
});
test('close wall raises the view over the backpack without moving or hiding the player',()=>{
 const {walk}=setup(undefined,{clear:(p,r)=>p[1]+r<.9}),position=walk.position.slice(),view=walk.thirdCamera();
 assert(view.target[1]>walk.surface(...position)+2);assert(view.eye[2]+.22<.9);assert.deepEqual(walk.position,position);
 walk.yaw=Math.PI;near(walk.thirdCamera().target[1],walk.surface(...position)+1.35);
});
test('obstruction clamps immediately and outward recovery follows elapsed time at 10 and 60 Hz',()=>{
 const lengths=[];
 for(const hz of [10,60]){
  let now=0,wall=Infinity;const {walk}=setup(undefined,{clock:()=>now,clear:(p,r)=>p[1]+r<wall});near(boom(walk.thirdCamera()),4.5);
  wall=1;const blocked=boom(walk.thirdCamera());assert(blocked<.81);wall=Infinity;near(boom(walk.thirdCamera()),blocked);
  now=100;const eased=boom(walk.thirdCamera());assert(eased>blocked&&eased<4.5);
  for(let i=1;i<=hz;i++){now=100+i*1000/hz;walk.thirdCamera();}lengths.push(boom(walk.thirdCamera()));
 }
 near(lengths[0],lengths[1]);assert(lengths[0]>4.49);
});
test('wheel distance eases safely and reduced motion or re-entry settles immediately',()=>{
 let now=0,reduced=false;const {walk}=setup(undefined,{clock:()=>now,immediate:()=>reduced});near(boom(walk.thirdCamera()),4.5);
 walk.thirdDistance=2;near(boom(walk.thirdCamera()),4.5);now=100;const middle=boom(walk.thirdCamera());assert(middle>2&&middle<4.5);
 reduced=true;near(boom(walk.thirdCamera()),2);walk.thirdDistance=8;near(boom(walk.thirdCamera()),8);
 reduced=false;walk.thirdDistance=3;walk.enter([0,0]);near(boom(walk.thirdCamera()),3);
});
test('substeps stop at building barriers and route playback refuses blocked ground',()=>{
 const {walk}=setup(undefined,{blocked:p=>p[1]<-1});for(let i=0;i<20;i++)walk.move(1,0,.16,true);assert(walk.position[1]>=-1);
 const r={points:[[0,0],[0,-10]],length:10};assert.equal(walk.follow(r,2),false);assert(walk.position[1]>=-1);
});
test('route follows both legs of a bend exactly and turns by shortest angle',()=>{
 const {walk}=setup([{points:[[0,0],[0,-10],[10,-10]],w:4}]);const r={points:[[0,0],[0,-10],[10,-10]],length:20};assert(walk.follow(r,15));near(walk.position[0],5);near(walk.position[1],-10);near(walk.yaw,Math.PI/2);
 assert(walk.follow(r,25));near(walk.position[0],10);near(walk.position[1],-10);assert.equal(walk.follow({points:[[0,0]],length:0},0),false);
 walk.yaw=Math.PI-.02;walk.follow({points:[[0,0],[-.02,10]],length:10},1,.1);assert(Math.abs(walk.yaw-Math.PI)<.05);
});
test('enter uses nearest road projection, skips blocked road segments and handles empty network',()=>{
 const {walk,Y}=setup([{points:[[0,0],[0,-10]],w:3},{points:[[20,0],[20,-10]],w:3}],{blocked:p=>p[0]<10});near(walk.position[0],20);assert(walk.enter([21,-4]));near(walk.position[1],-4);assert.equal(new Y.FirstPerson({nodes:[],edges:[]}).enter([0,0]),false);
});
test('route scrub captures requested progress before pause updates the controls',()=>{
 const node={value:'999'},route={length:200};let handler;
 const assignment=source.match(/\$\('route-progress'\)\.oninput=([^\n]*?);\n/)[1];
 const c=vm.createContext({$:()=>node,route,routeDistance:40,pauseTravel:()=>{node.value='200'},moveAlong:()=>{},syncWalkUI:()=>{}});
 vm.runInContext('handler='+assignment,c);c.handler();near(c.routeDistance,199.8);
});

// Execute the maintained tick and event handlers with a real walker and GPU gate;
// only DOM, rAF scheduling and GL fence completion are simulated.
const engineSource=fs.readFileSync('app/src/engine.js','utf8');
function navigationClock({gpuBusy=false}={}){
 const {walk}=setup(),events=new Map();let renders=0;
 const line=prefix=>{const found=source.split('\n').find(s=>s.startsWith(prefix));assert(found,`Missing viewer hook: ${prefix}`);return found;};
 const engine={software:false,shadowDirty:false,frameFences:[],
  gl:{TIMEOUT_EXPIRED:1,clientWaitSync:f=>f.ready?2:1,deleteSync(){}},
  render(){renders++;this.frameFences.push({ready:!gpuBusy});assert(this.frameFences.length<=2,'GPU queue must remain bounded');}};
 const context=vm.createContext({
  YY:{},qualityPreset:'high',performance,innerWidth:800,innerHeight:600,browseMotion:{matches:false},lastLabelCameraKey:'',
  ready:true,mode:'3d',animation:true,last:0,lastDraw:0,lastInput:null,labelTick:0,frameRequest:0,lastVisualKey:'',labelsPending:false,
  state:{firstPerson:true,time:0,routeEdges:new Set()},keys:new Set(),pointers:new Map(),gesture:null,walker:walk,engine,noWalkRoute:new Set(),
  route:null,routePlaying:false,routeDistance:0,walkDetached:false,
  document:{hidden:false,querySelectorAll:()=>[],addEventListener:(name,callback)=>events.set(name,callback)},
  window:{addEventListener:(name,callback)=>events.set(name,callback)},root:{querySelector:()=>null,classList:{contains:()=>true,remove(){}}},canvas:{width:800,height:600},
  requestAnimationFrame:()=>1,camera:()=>walk.camera(),$:()=>({hidden:true}),browseCamera:{step(){},cancel(){}},
  syncWalkUI(){},syncWalkProgress(){},syncWalkPosition(){},drawLabels(){},moveAlong(){},say(){}
 });
 const helperStart=source.indexOf('/* Time-based orbit transitions.'),helperEnd=source.indexOf('/* Campus viewer */',helperStart);assert(helperStart>=0&&helperEnd>helperStart);
 vm.runInContext(source.slice(helperStart,helperEnd),context);
 vm.runInContext(line('function panelLayoutOffset(')+'\n'+line('function finishPanelOffset('),context);
 context.panelOffset=new context.YY.PanelOffset(context.panelLayoutOffset());
 const gate=engineSource.match(/ frameAvailable\(\)\{[\s\S]*?\n \}/);assert(gate,'Missing GPU frame gate');
 engine.frameAvailable=vm.runInContext('({'+gate[0]+'}).frameAvailable',context);
 const start=source.indexOf('function tick(now){'),end=source.indexOf('\nasync function loadRenderResources',start);assert(start>=0&&end>start);
 vm.runInContext([
  line('function resetMapPointers(){'),line('function pauseTravel(){'),line('function detachFromRoute(){'),line('function stopWalkInput(){'),
  line("window.addEventListener('blur'"),line("window.addEventListener('focus'"),line("document.addEventListener('visibilitychange'"),source.slice(start,end)
 ].join('\n'),context);
 return {context,walk,step:now=>context.tick(now),emit:name=>events.get(name)(),get renders(){return renders;}};
}

test('sustained manual walking detaches from a route and updates its controls only once',()=>{
 const f=navigationClock();let updates=0;
 f.context.syncWalkUI=()=>{updates++;};
 f.context.routePlaying=true;f.context.keys.add('KeyW');
 for(let i=0;i<=60;i++)f.step(100+i*1000/60);
 assert.equal(f.context.walkDetached,true);assert.equal(f.context.routePlaying,false);assert.equal(updates,1);
});

test('viewer navigation preserves one-second walking distance at 10, 15, 20 and 60 Hz',()=>{
 for(const hz of [10,15,20,60]){
  const f=navigationClock();f.context.keys.add('KeyW');
  for(let i=0;i<=hz;i++)f.step(100+i*1000/hz);
  near(-f.walk.position[1],2.1);
 }
});

test('blur and hidden events discard held input and elapsed time even without a hidden rAF',()=>{
 for(const event of ['blur','visibilitychange']){
  const f=navigationClock();f.context.keys.add('KeyW');f.step(100);f.step(110);near(-f.walk.position[1],.021);
  f.context.routePlaying=true;f.context.pointers.set(7,{x:32,y:12});f.context.gesture={moved:true};
  if(event==='visibilitychange')f.context.document.hidden=true;
  f.emit(event);assert.equal(f.context.pointers.size,0);assert.equal(f.context.gesture,null);assert.equal(f.context.keys.size,0);assert.equal(f.context.routePlaying,false);
  // No background rAF is delivered. A fresh press before the first resumed tick
  // must not inherit the interval before blur/hidden; the next tick moves normally.
  f.context.document.hidden=false;f.context.keys.add('KeyW');f.step(10000);near(-f.walk.position[1],.021);
  f.step(10010);near(-f.walk.position[1],.042);
 }
});

test('two in-flight GPU frames do not stop navigation or accumulate a recovery jump',()=>{
 const f=navigationClock({gpuBusy:true});f.context.keys.add('KeyW');
 for(let i=0;i<=60;i++)f.step(100+i*1000/60);
 assert.equal(f.renders,2);assert.equal(f.context.engine.frameFences.length,2);near(-f.walk.position[1],2.1);
 for(const fence of f.context.engine.frameFences)fence.ready=true;
 f.step(1120);assert.equal(f.renders,3);near(-f.walk.position[1],2.142);
});
test('the approached level survives camera switches under a landing and resets on a new entry',()=>{
 const surface=(x,z,ceiling=Infinity)=>z<-.45&&ceiling>=3.1?3.1:.12;
 const {walk}=setup(undefined,{surface,stepFloor:(w,p)=>surface(...p,w.supportHeight()+.26)});
 for(let i=0;i<10;i++)walk.move(1,0,.08);
 assert.ok(walk.position[1]<-.45);near(walk.camera().eye[1],1.8);
 walk.resetCamera();near(walk.camera().eye[1],1.8);near(walk.thirdCamera().target[1],1.47);near(walk.footSurface(...walk.position),.12);
 assert.ok(walk.enterNearby([0,-1]));near(walk.camera().eye[1],4.78);
});

test('hands-free carriage uses visible navigation time even with a full GPU queue',()=>{
 for(const hz of [10,15,60]){
  const f=navigationClock({gpuBusy:true});f.context.walkDetached=true;
  f.walk.rideEscalator=dt=>f.walk.tryStep([f.walk.position[0]+.45*dt,f.walk.position[1]]);
  for(let i=0;i<=hz;i++)f.step(100+i*1000/hz);
  near(f.walk.position[0],.45);assert.equal(f.renders,2);assert.equal(f.walk.moving,false);
  f.context.document.hidden=true;f.emit('visibilitychange');f.step(4000);
  f.context.document.hidden=false;f.step(8400);near(f.walk.position[0],.45);
  f.step(8500);near(f.walk.position[0],.495);
  f.context.animation=false;f.step(8600);near(f.walk.position[0],.495);near(f.context.state.escalatorTime,1.1);
  f.context.animation=true;f.emit('blur');f.step(8700);f.step(8800);near(f.walk.position[0],.495);
  f.emit('focus');f.step(9100);near(f.walk.position[0],.495);f.step(9200);near(f.walk.position[0],.54);
  f.context.routePlaying=true;f.step(9300);near(f.walk.position[0],.54);
 }
});
