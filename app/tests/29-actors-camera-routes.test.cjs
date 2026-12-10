'use strict';
const { test, assert, fs, path, vm, crypto, zlib, ...H } = require('./helpers/vm-harness.cjs');
// === actor-reflection-locality.test.cjs ===
{ const appRoot=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'); const file=name=>fs.readFileSync(path.join(appRoot,'src',name),'utf8'); const YY={M:{color:()=>[0,0,0],sphereVisible:(_,p)=>p[0]===0}};
for(const name of ['campus-actor-walk.js','pedestrians-v46.js'])vm.runInNewContext(file(name),{YY,atob,matchMedia:()=>({matches:false})}); const actor=YY.Pedestrians46,identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
test('a pedestrian walking on graded ground shares a finite stance and local plane with its reflection',()=>{ const layer=new actor.Walkers({},null,{}),p=layer.people[0],route=layer.routes[0]; route.floor=(x,z)=>2+.125*x-.25*z;
for(let i=0;i<40;i++){ layer.pose(p,4+i*.03); assert.equal(p.clip,route.clip);assert(Math.abs(p.gx-.125)<1e-10&&Math.abs(p.gz+.25)<1e-10);
for(const f of p.foot){assert([f.x,f.y,f.z,f.pitch].every(Number.isFinite));if(f.stance)assert.equal(f.lift,0);} } });
test('a travelling hidden walker clock advances while pose construction remains offscreen',()=>{ const planes=()=>Array.from({length:6},()=>[0,0,0,0]);
const w={routes:[{bound:[0,0,0],boundRadius:3},{bound:[20,0,0],boundRadius:3}],state:{people:true},mainPlanes:planes(),refPlanes:planes(),pending:.1,animate:true,
people:[{ri:0},{ri:1}],progress:[2,5],mask:1,version:1,metrics:{poseBuilds:0},meshes:new Map(),distance:(_,t)=>t,pose(p,t){this.result=[p.ri,t];}}; actor.Walkers.prototype.prepare.call(w,identity,identity,w.state);
assert.deepEqual(w.progress,[2.1,5.1]);assert.deepEqual(w.result,[0,2.1]);assert.equal(w.mask,1); w.routes[1].bound[0]=0;w.pending=.1;actor.Walkers.prototype.prepare.call(w,identity,identity,w.state);
assert.equal(w.result[0],1);assert.ok(Math.abs(w.result[1]-5.2)<1e-8); });
test('reflection extents contain every transformed vertex and all ranges of an uploaded mesh',()=>{
const mesh={vertices:Float32Array.from([-.5,.6,-.25,0,0,0,0,0,.5,-.25,.75,0,0,0,0,0]),data:new Float32Array(2*28),ranges:[{start:0,count:1},{start:1,count:1}]};
for(let i=0;i<2;i++){mesh.data.set([.78,.04,.39,0,.06,2,.03,0,-.45,.02,.96,0,i*9,3,4,1],i*28);mesh.data[i*28+20]=47;}
const bounds=[];const layer={engine:{activeWaterMask:{},reflectedActorVisible(vp,box){bounds.push(box);return box[0]<5;}},mask:3,version:1,routes:[{},{}],meshes:new Map([['hat',mesh]])};
assert.equal(actor.reflectedRoutes(layer,identity),1); for(let i=0;i<2;i++)for(let v=0;v<mesh.vertices.length;v+=8)for(let k=0;k<3;k++){
const c=i*28+k,value=mesh.data[c+12]+mesh.vertices[v]*mesh.data[c]+mesh.vertices[v+1]*mesh.data[c+4]+mesh.vertices[v+2]*mesh.data[c+8];assert.ok(Math.abs(value-bounds[i][k])<bounds[i][k+3]); }
const original=layer.poseBounds;actor.reflectedRoutes(layer,identity);assert.equal(layer.poseBounds,original);
mesh.data[12]=18;layer.version++;assert.equal(actor.reflectedRoutes(layer,identity),0);assert.notEqual(layer.poseBounds,original); });
test('partial reflection preserves ordered original native instance slices',()=>{ const records=[],draws=[],gl={TRIANGLES:0,UNSIGNED_SHORT:2,bindVertexArray(){},drawElementsInstanced(_,n,__,___,count){draws.push(count);}};
const layer={engine:{gl},mask:31,meshes:new Map([['body',{count:8,indices:[0,1,2],ranges:[{start:0,count:1},{start:1,count:2},{start:3,count:0},{start:3,count:1},{start:4,count:4}]}]]),shadowVAO(m,i,start){records.push([i,start]);}};
assert.equal(actor.drawBodies(layer,19),2);assert.deepEqual(records,[[0,0],[4,4]]);assert.deepEqual(draws,[3,4]);draws.length=0;records.length=0;
assert.equal(actor.drawBodies(layer,31),1);assert.deepEqual(draws,[8]);assert.deepEqual(records,[]); });
test('offscreen matches consume no simulation steps, then resume with only the current frame delta',()=>{ const sandbox={YY};vm.runInNewContext(file('wusi-matches340.js'),sandbox); const blankPlanes=()=>Array.from({length:6},()=>[0,0,0,0]);
const fields=Array.from({length:7},(_,i)=>({bound:[30+i,0,0],boundRadius:3,c:[30+i,0],y:0})); const played=Array(7).fill(0),games=fields.map((F,i)=>({F,people:[],update(dt){played[i]+=dt;}}));
const layer={engine:{},state:{people:true},games,mainPlanes:blankPlanes(),refPlanes:blankPlanes(),mask:0,version:0,animate:true,metrics:{poseBuilds:0},meshes:new Map(),drawBall(){}};
const run=()=>{layer.pending=.1;YY.WusiMatches340.Matches.prototype.prepare.call(layer,identity,identity,layer.state);}; for(let i=0;i<40;i++)run();assert.deepEqual(played,Array(7).fill(0));assert.equal(layer.version,0);
fields[2].bound[0]=0;fields[5].bound[0]=0;run(); for(let i=0;i<7;i++)assert.ok(Math.abs(played[i]-([2,5].includes(i)?.1:0))<1e-12); fields[2].bound[0]=32;for(let i=0;i<10;i++)run();const left=played[2];fields[2].bound[0]=0;run();
assert.ok(Math.abs(played[2]-left-.1)<1e-12); });
test('unsupported animated actor records remain visible',()=>{ const data=new Float32Array(28);data.set(identity);data[20]=47;data[22]=1; const mesh={data,vertices:new Float32Array(8),ranges:[{start:0,count:1}]};
const layer={engine:{activeWaterMask:{},reflectedActorVisible(vp,box){return box===null;}},mask:1,version:1,routes:[{}],meshes:new Map([['actor',mesh]])}; assert.equal(actor.reflectedRoutes(layer,identity),1); }); }
// === browse-camera-input.test.cjs ===
{ const source = fs.readFileSync(path.join(__dirname, '../src/app-v29.js'), 'utf8'); const start = source.indexOf('/* Time-based orbit transitions.'); const end = source.indexOf('/* Campus viewer */', start);
assert(start >= 0 && end > start, 'production camera helper boundaries'); function fixture() { let now = 0, reduced = false; const ctx = { YY: {}, performance: { now: () => now } }; vm.createContext(ctx);
vm.runInContext(source.slice(start, end), ctx); const orbit = { target: [1, 2, 3], distance: 1000, yaw: .2, elevation: .6 }; const camera = new ctx.YY.BrowseCamera(orbit, { clock: () => now, immediate: () => reduced }); return {
orbit, camera, zoom(t, factor) { now = t; camera.zoom(factor); }, step(t) { now = t; camera.step(t); }, focus(t, pose) { now = t; camera.focus(() => Object.assign(orbit, structuredClone(pose))); }, reduced(value) { reduced = value; } }; }
const snapshot = value => JSON.stringify(value); const near = (actual, expected) => assert(Math.abs(actual - expected) < 1e-8, `${actual} != ${expected}`); function sequence(events, renders) { const h = fixture();
const schedule = [...events.map(([t, factor]) => ({ t, factor })), ...renders.map(t => ({ t }))];
// Input precedes a render with the same timestamp.
schedule.sort((a, b) => a.t - b.t || Number(a.factor === undefined) - Number(b.factor === undefined)); for (const event of schedule) { if (event.factor === undefined) h.step(event.t); else h.zoom(event.t, event.factor); }
return h; }
test('same-direction input is independent of accepted-render cadence', () => { for (const sign of [-1, 1]) for (let seed = 1; seed <= 50; seed++) {
const events = Array.from({ length: 20 }, (_, i) => [i * (10 + seed), Math.exp(sign * (.001 + (i % 7) * .004))]); const end = events.at(-1)[0] + 30;
const dense = Array.from({ length: Math.floor(end / 7) }, (_, i) => (i + 1) * 7).concat(end); const a = sequence(events, dense), b = sequence(events, [end]); near(a.orbit.distance, b.orbit.distance);
near(a.camera.goal.distance, b.camera.goal.distance); } });
test('new wheel goal affects only time after its input event', () => { const h = sequence([[0, Math.exp(.1)], [50, Math.exp(.1)]], [100]);
// Independent closed-form step response: each log-distance increment begins at its own event.
const expected = 1000 * Math.exp(.1 * (1 - Math.exp(-100 / 65)) + .1 * (1 - Math.exp(-50 / 65))); near(h.orbit.distance, expected); });
test('reversal immediately moves from the last displayed pose in the new direction', () => { const h = sequence([[0, Math.exp(.2)], [50, Math.exp(-.03)]], [100]); near(h.orbit.distance, 1000 * Math.exp(-.03 * (1 - Math.exp(-50 / 65))));
assert(h.orbit.distance < 1000); });
test('unrendered input leaves orbit untouched and cancel preserves the visible pose', () => { const h = fixture(); h.zoom(0, 1.1); h.step(10); const displayed = snapshot(h.orbit); h.zoom(30, 1.1); h.zoom(50, 1.1);
assert.equal(snapshot(h.orbit), displayed); h.camera.cancel(); h.step(1000); assert.equal(snapshot(h.orbit), displayed); assert.equal(h.camera.goal, null); });
test('reversal discards accumulated invisible interpolation', () => { const h = fixture(); h.zoom(0, 1.2); h.zoom(30, 1.2); h.zoom(50, .97); near(h.camera.goal.distance, 970); near(h.orbit.distance, 1000); h.step(100);
assert(h.orbit.distance < 1000); h.step(3000); near(h.orbit.distance, 970); });
test('isolated zoom retains its 65ms time constant, clamps and exact endpoint', () => { for (const [factor, goal] of [[.0001, 3], [.97, 970], [1, 1000], [1.03, 1030], [100, 10000]]) {
const h = fixture(), original = structuredClone(h.orbit); h.zoom(0, factor); for (const t of [0, 1, 16, 50, 100, 300]) { h.step(t); near(h.orbit.distance, 1000 * (goal / 1000) ** (1 - Math.exp(-t / 65)));
assert.deepEqual(h.orbit.target, original.target); assert.equal(h.orbit.yaw, original.yaw); assert.equal(h.orbit.elevation, original.elevation); }
h.step(3000); assert.equal(h.orbit.distance, goal); assert.equal(h.camera.goal, null); } });
test('focus retains its time constant and retargets from the visible pose', () => { const h = fixture(), pose = { target: [30, 20, 10], distance: 30, yaw: .8, elevation: .2 }; h.focus(0, pose); h.step(95);
near(h.orbit.target[0], 30 - 29 / Math.E); near(h.orbit.distance, 1000 * (.03 ** (1 - 1 / Math.E))); h.zoom(110, .97); h.zoom(150, .97); const visible = snapshot(h.orbit); h.focus(180, pose); assert.equal(snapshot(h.orbit), visible);
h.step(3000); assert.equal(snapshot(h.orbit), snapshot(pose)); });
test('wheel during focus integrates the old focus time constant before switching', () => { const h = fixture(); h.focus(0, { target: [30, 20, 10], distance: 2000, yaw: 1, elevation: .2 }); const visible = snapshot(h.orbit); h.zoom(50, 1.1);
assert.equal(snapshot(h.orbit), visible); h.step(100); near(h.orbit.target[0], 30 - 29 * Math.exp(-50 / 95 - 50 / 65)); h.step(3000); near(h.orbit.distance, 2200); });
test('reduced motion applies wheel and focus immediately; finish cancellation reaches goal', () => { const h = fixture(); h.zoom(0, 1.1); h.zoom(30, 1.1); h.reduced(true); h.zoom(40, 1.1); near(h.orbit.distance, 1331);
assert.equal(h.camera.goal, null); const pose = { target: [3, 4, 5], distance: 500, yaw: 1, elevation: .3 }; h.focus(45, pose); assert.equal(snapshot(h.orbit), snapshot(pose)); h.reduced(false); h.zoom(50, 1.1); h.zoom(70, 1.1);
h.camera.cancel(true); near(h.orbit.distance, 605); assert.equal(h.camera.goal, null); });
test('RAF timestamps preceding the latest input do not replay elapsed time', () => { const h = fixture(); h.zoom(0, 1.1); h.zoom(50, 1.1); h.step(48); near(h.orbit.distance, 1000 * 1.1 ** (1 - Math.exp(-50 / 65))); h.step(60);
near(h.orbit.distance, 1000 * 1.1 ** (2 - Math.exp(-60 / 65) - Math.exp(-10 / 65))); });
test('invalid factors leave input state unchanged and queued interpolation storage stays bounded', () => { const h = fixture(); h.zoom(0, 1.1); const before = snapshot(h.camera);
for (const factor of [0, -1, NaN, Infinity]) h.zoom(50, factor); assert.equal(snapshot(h.camera), before); for (let i = 1; i <= 10000; i++) h.zoom(i, 1.00001);
// A single pose is retained, never a history of wheel events.
assert.equal(h.camera.pending.target.length, 3); assert.equal(Object.keys(h.camera.pending).length, 4); assert(!Object.values(h.camera).some(value => Array.isArray(value))); near(h.orbit.distance, 1000); }); function touchViewer(mode='3d'){
const attrs=new Map(),surface={setPointerCapture(){},setAttribute(){}}; const button={getAttribute:k=>attrs.get(k),setAttribute:(k,v)=>attrs.set(k,v)}; const h=vm.createContext({ mode,gesture:null,innerWidth:390,innerHeight:844,ready:true,
orbit:{target:[10,2,20],yaw:.65,elevation:.9,distance:100,fov:.8},planView:{x:10,z:20,w:200}, panelOffset:{offsetX:0,offsetY:.34},state:{firstPerson:false,isolate:0},
$:()=>button,navigator:{maxTouchPoints:5},canvas:surface,root:{classList:{toggle(){},add(){},remove(){}}}, M:{clamp:(v,a,b)=>Math.max(a,Math.min(v,b))},browseCamera:{cancel(){}},mapFrame45:()=>({x:180,y:425}),
drawPlan(){},finishPanelOffset(){},pauseTravel(){},say(){},engine:{pick:()=>1111},by:new Map([[1111,true]]), select(){h.picks++;},picks:0 });
vm.runInContext(source.slice(source.indexOf('const pointers=new Map();'),source.indexOf('function planPlaceAt('))+
source.slice(source.indexOf('function pointerUp('),source.indexOf('for(const surface of [canvas,svg])')),h);
const send=(type,id,x,y,options={})=>h[{pointerdown:'pointerDown',pointermove:'pointerMove',pointerup:'pointerUp',pointercancel:'pointerUp',lostpointercapture:'pointerUp'}[type]](
{type,pointerType:'touch',pointerId:id,clientX:x,clientY:y,button:0,currentTarget:surface,...options}); return {h,button,send}; }
test('parallel fingers translate the campus without rotating or zooming, and lifting either finger rebases the drag',()=>{ const {h,send}=touchViewer(),before=[...h.orbit.target],yaw=h.orbit.yaw;
send('pointerdown',1,100,300);send('pointerdown',2,220,300); send('pointermove',2,270,300);send('pointermove',1,150,300); near(h.orbit.distance,100);near(h.orbit.yaw,yaw);assert.notDeepEqual([...h.orbit.target],before);
const after=[...h.orbit.target];send('pointerup',1,150,300);send('pointermove',2,270,300); near(h.orbit.yaw,yaw);send('pointermove',2,290,300);near(h.orbit.yaw,yaw-.12);
assert.deepEqual([...h.orbit.target],after);send('pointerup',2,290,300);assert.equal(h.picks,0); send('pointerdown',3,170,300);send('pointerup',3,170,300);assert.equal(h.picks,1); });
test('one-handed pan and pinch pin the same ground point at the new contact, independently of event order',()=>{ function run(reverse){ const {h,send,button}=touchViewer();
button.onclick();send('pointerdown',1,70,520);send('pointermove',1,100,532); assert.notDeepEqual([...h.orbit.target],[10,2,20]);near(h.orbit.yaw,.65); send('pointerdown',2,220,532);
const world=h.touchOffset(160,532,100,null).map((v,i)=>v+h.orbit.target[i]); const moves=[[1,80,560],[2,280,600]];for(const [id,x,y] of (reverse?moves.reverse():moves))send('pointermove',id,x,y);
near(h.orbit.distance,100*120/Math.hypot(200,40));near(h.orbit.elevation,.9); h.touchOffset(180,580,h.orbit.distance,null).forEach((v,i)=>near(v+h.orbit.target[i],world[i])); return [...h.orbit.target,h.orbit.distance]; }
assert.deepEqual(run(false),run(true)); });
test('plan pinch zooms about the fingers, clamps without drift and suppresses selection when cancelled',()=>{ const {h,send}=touchViewer('plan');h.planView.w=55; send('pointerdown',1,80,350);send('pointerdown',2,200,350);
const worldX=10+(140-180)*55/390,worldZ=20+(350-425)*55/390; send('pointermove',1,40,360);send('pointermove',2,260,370); near(h.planView.w,55);near(h.planView.x+(150-180)*55/390,worldX);near(h.planView.z+(365-425)*55/390,worldZ);
send('pointermove',1,100,350);send('pointermove',2,180,350);near(h.planView.w,82.5); send('pointercancel',1,100,350);send('pointerup',2,180,350);assert.equal(h.picks,0); });
test('the touch preference leaves mouse orbit and right-drag pan intact on a hybrid screen',()=>{ const {h,send,button}=touchViewer(),mouse={pointerType:'mouse'};
button.onclick();send('pointerdown',4,150,320,mouse);send('pointermove',4,190,320,mouse);send('pointerup',4,190,320,mouse); near(h.orbit.yaw,.65-.24);assert.deepEqual([...h.orbit.target],[10,2,20]);
const right={...mouse,button:2};send('pointerdown',4,150,320,right);send('pointermove',4,185,324,right); near(h.orbit.yaw,.65-.24);assert.notDeepEqual([...h.orbit.target],[10,2,20]);
send('lostpointercapture',4,185,324,right);send('pointerup',4,185,324,right);assert.equal(h.picks,0); }); }
// === campus-actor-renderer.test.cjs ===
{
// Validate the matrices sent to both GL passes against the actual weighted mesh.
// In particular, an elbow rotation must not let the water-coverage bound cut off
// a hand, and ankle corrections must move the lower-leg endpoint with the shoe.
const ctx=vm.createContext({YY:{},atob}); ctx.window=ctx; for(const name of ['math','campus-actor-meshes','campus-actor-renderer']){ vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',name+'.js'),'utf8'),ctx); }
const Y=ctx.YY; function setup(name){ const mesh=Y.CampusActorMeshes.get(name),p={model:name,scale:.94,root:{x:52,y:3,z:-80,fx:.8,fz:.6},lean:0};
const world=([x,y,z])=>({x:p.root.x+p.scale*(.6*x+.8*z),y:p.root.y+y*p.scale,z:p.root.z+p.scale*(-.8*x+.6*z)});
for(const [joint,id,point] of [['hip',1,'from'],['knee',2,'from'],['foot',3,'from'],['sh',4,'from'],['el',5,'from'],['hand',5,'to']]){ p[joint]=[0,5].map(side=>world(mesh.bind[side+id][point])); }
return {p,mesh,renderer:Y.CampusActorRenderer.create({}),world}; }
function transform(rows,joint,point,axis){ const i=joint*12+axis*4; return rows[i]*point[0]+rows[i+1]*point[1]+rows[i+2]*point[2]+rows[i+3]; }
for(const name of ['visitor','classmate','athlete','student']){
test(name+' preserves bind targets and encloses weighted vertices after joint motion',()=>{ const {p,mesh,renderer,world}=setup(name),slot=renderer.pose(p,0); for(let j=0;j<mesh.bind.length;j++){
const bind=mesh.bind[j],expected=world(bind.from); for(let n=0;n<3;n++)assert.ok(Math.abs(transform(slot.rows,j,bind.from,n)-expected[['x','y','z'][n]])<.0001); }
p.hand[1].y+=.58;p.hand[1].z+=.27;p.knee[0].z+=.12; p.foot[0].pitch=.25;p.lean=.17; const posed=renderer.pose(p,1); assert.equal(posed,slot); let error=0; for(let i=0;i<mesh.positions.length/3;i++){
const point=mesh.positions.subarray(i*3,i*3+3); for(let n=0;n<3;n++){ let value=0; for(let k=0;k<4;k++){const a=i*4+k;value+=mesh.weights[a]/255*transform(posed.rows,mesh.joints[a],point,n);}
error=Math.max(error,Math.abs(value-posed.bounds[n])-posed.bounds[n+3]); } }
assert.equal(error,0,'posed skin exceeds its reflection/camera box'); p.ankleHeight=.093;renderer.pose(p,2); const ankle=mesh.bind[3].from,heelLift=(ankle[1]-mesh.bounds.min[1]-.093)*p.scale;
for(const bone of [2,3])assert.ok(Math.abs(transform(slot.rows,bone,ankle,1)-p.foot[0].y-heelLift)<.00003); renderer.dispose();renderer.dispose(); }); }
test('projected height selects three detail levels',()=>{ const {p,renderer}=setup('visitor'),vp=Y.M.identity();vp[15]=1;assert.equal(renderer.tier(p,vp,300),0); vp[15]=7;assert.equal(renderer.tier(p,vp,300),1);
vp[15]=35;assert.equal(renderer.tier(p,vp,300),2); renderer.dispose(); }); }
// === first-person-ground-entry.test.cjs ===
{ const APP = H.APP, _chain = H.loadIndexChain(), { Y } = _chain, rawCampus = structuredClone(Y.CAMPUS), source = H.readApp('src/app-v29.js');
// Run the maintained navigation and walker factory, without starting the UI.
const nav = H.createContext({ YY: { Footprints: Y.Footprints } }); H.loadScripts(nav, ['m2c1-bake-core', 'walk-route-search']); vm.runInContext(source.split('/* Campus viewer */')[0],nav);
const factoryStart=source.indexOf('function makeWalker(){'),factoryEnd=source.indexOf('function enterFirstPerson('); assert(factoryStart>0&&factoryEnd>factoryStart,'maintained makeWalker boundary exists');
function setup(roads,features=Y.CAMPUS.features,runtime=Y,fenceRuns=[]){
const graph = nav.YY.Network.build(roads), ctx = H.createContext({ Y: { ...runtime, FirstPerson: nav.YY.FirstPerson }, D: { features }, by: new Map(features.map(f => [f.properties.pickId, f])), F: Y.Footprints, campus: { network: graph, fenceRuns }, stoneCrossings: new Map(), engine: { buckets: new Map() } });
ctx.YY=ctx.Y; H.loadScripts(ctx, ['walk-network']); vm.runInContext(source.slice(factoryStart,factoryEnd),ctx); return {walk:ctx.makeWalker(),graph,approach:ctx.landmarkApproach}; }
const cutModules=[['008',Y.Building008],['080',Y.Building080],['195',Y.StudentCenterSouth46]]; function cutFixture(model){ const ring=model.groundCut.excavationRing||model.groundCut.ring;
const inside=ring.slice(0,-1).reduce((p,q)=>[p[0]+q[0]/(ring.length-1),p[1]+q[1]/(ring.length-1)],[0,0]); assert(Y.Footprints.inside(inside,{type:'Polygon',coordinates:[ring]}),'fixture seed lies in actual registered excavation');
const outside=[Math.max(...ring.map(p=>p[0]))+4,inside[1]],far=[outside[0]+15,outside[1]]; return {inside,outside,roads:[{points:[inside,outside,far],w:4}]}; }
for(const [id,model]of cutModules){
test(`free entry excludes actual ${id} excavation; ordinary ground remains usable`,()=>{ const {inside,outside,roads}=cutFixture(model),{walk}=setup(roads,[]);
// Empty building fixtures isolate the real excavation registration as the obstacle.
assert.equal(walk.groundClear(inside),false);assert(walk.enter(inside));const component=walk.component; assert(walk.enterNearby(inside,Math.PI/2));assert.equal(walk.component,component);
assert(walk.groundClear(walk.position,1.2));assert(walk.allowed(walk.position)); assert(walk.enterNearby(outside,Math.PI/2));const before=walk.position.slice(); for(let i=0;i<20;i++)walk.move(1,0,.05);
assert(Math.abs(Math.hypot(walk.position[0]-before[0],walk.position[1]-before[1])-2.1)<1e-7); });
test(`manual walking stops at ${id} excavation; route planning is retained`,()=>{ const {inside,outside,roads}=cutFixture(model),{walk,graph}=setup(roads,[]);
const before=JSON.stringify(graph),route=nav.YY.Network.route(graph,outside,inside);assert(route,'source road through excavation remains routable'); assert(walk.enter(outside,-Math.PI/2)); for(let i=0;i<400;i++)walk.move(1,0,.05);
assert(walk.groundClear(walk.position,.3),'manual movement stops outside unsupported ground'); assert(walk.position[0]<outside[0]-1,'movement reached the boundary rather than being disabled');
const held=walk.position.slice();assert.equal(walk.follow(route,route.length),false); assert.deepEqual(walk.position,held,'rejected route progress holds the last valid view');
assert.equal(JSON.stringify(graph),before,'entry and movement never modify the road graph'); assert.equal(JSON.stringify(nav.YY.Network.route(graph,outside,inside)),JSON.stringify(route),'planner result remains identical'); }); }
test('195 platform entry moves to its real connected ordinary road',()=>{ const ids=new Set(['way/33455720','way/1100981979','way/1159305417']); const roads=Y.CAMPUS.features.filter(f=>ids.has(f.properties.id));assert.equal(roads.length,3);
const {walk,graph}=setup(roads.map(f=>({points:f.geometry.coordinates,w:f.properties.width,source:f.properties.id}))); const selected=Y.CAMPUS.features.find(f=>f.properties.pickId===195),before=JSON.stringify(graph);
assert(walk.enter(selected.properties.centre));const component=walk.component; assert.equal(walk.groundClear(walk.position),false,'mapped entrance starts in the raised bridge/court registration');
assert(walk.enterNearby(selected.properties.centre,-1.627));assert.equal(walk.component,component); const street=roads.find(f=>f.properties.id==='way/33455720').geometry.coordinates;
assert(street.slice(1).some((b,i)=>Y.Footprints.distSegment(walk.position,street[i],b)<1e-6),'free view lands on the actual eastern street centerline'); assert(walk.groundClear(walk.position,1.2));assert(walk.allowed(walk.position));
for(let i=0;i<22;i++)walk.move(1,0,.05); assert(walk.groundClear(walk.position,.3),'1.1 seconds toward the entrance remains on ordinary ground'); assert.equal(JSON.stringify(graph),before); });
test('local collision lookup preserves thin cell-boundary and oversized obstacles',()=>{
const box=(bounds,id)=>({properties:{kind:'building',id,bounds},geometry:{type:'Polygon',coordinates:[[[bounds[0],bounds[1]],[bounds[2],bounds[1]],[bounds[2],bounds[3]],[bounds[0],bounds[3]],[bounds[0],bounds[1]]]]}});
const roads=[{points:[[0,0],[50,0]],w:4}],{walk}=setup(roads,[box([23.95,-1,24.05,1],'thin')]); assert(!walk.clear([23.8,0],.28));assert(walk.clear([24.4,0],.28));assert(walk.crosses([23,0],[25,0]));assert(walk.crosses([-1000,0],[1000,0]));
const wide=setup(roads,[box([-1200,-1200,1200,1200],'wide')]).walk; assert(!wide.clear([0,0],.28));assert(wide.clear([1300,0],.28));assert(wide.snapBlocked([0,0])); });
test('road width and overlapping sport surfaces survive local lookup at a cell boundary',()=>{
const features=[{properties:{kind:'road',width:4,bounds:[24,-10,24,10]},geometry:{type:'LineString',coordinates:[[24,-10],[24,10]]}},{properties:{kind:'sport',bounds:[23,-1,25,1]},geometry:{type:'Polygon',coordinates:[[[23,-1],[25,-1],[25,1],[23,1],[23,-1]]]}}];
const {walk}=setup([{points:[[24,-10],[24,10]],w:4}],features),base=Y.Landscape42?.elevation(25.8,0)||0; assert(Math.abs(walk.surface(25.8,0)-base-.12)<1e-9);assert(Math.abs(walk.surface(24,0)-(Y.Landscape42?.elevation(24,0)||0)-.20)<1e-9);
});
test('visitors can approach either tablet from the street but cannot enter its raised planting bed',()=>{ H.loadScripts(_chain.ctx, ['m2c1-runtime-site', 'm2c1-runtime-landmarks']);
const world=Y.StudentCenterSouth46.world,tablets=Y.NewSunTablet; for(const [i,site] of [tablets,tablets.north].entries()){
const view=tablets.approach(i===1,1.5),rear=world([site.u+.5,site.v]),outer=world([site.u+tablets.bed.front+.36,site.v]); const graph=[{points:[view.p,outer],w:2}]; const {walk}=setup(graph,[]);
assert(walk.clear(view.p,.28)&&walk.clear(outer,.28)); assert.equal(walk.clear(rear,0),false); assert(walk.crosses(view.p,rear)); assert(walk.enterNearby(view.p,view.yaw)); for(let n=0;n<45;n++){ walk.move(1,0,.05);
assert(walk.clear(walk.position,.28)); }
const [u,v]=Y.StudentCenterSouth46.local(walk.position); assert.ok(u>site.u+tablets.bed.front+.275&&u<site.u+tablets.bed.front+.46); assert.ok(Math.abs(v-site.v)<tablets.bed.half); } }); function terrainWalker(ids,t){
const index=path.join(APP,'assets/runtime-v46/scene/relief-walkways.json'); if(!fs.existsSync(index)){t.skip('The packaged walking surface index is generated by the site build');return;}
const local = H.createContext({ YY: { ...Y, CAMPUS: structuredClone(rawCampus) } }); H.loadScripts(local, ['m2c1-runtime-core']); const terrain=local.YY.CampusTerrain;
terrain.configure(JSON.parse(fs.readFileSync(path.join(APP,'data/campus-relief.json'),'utf8'))); terrain.registerDecks(JSON.parse(fs.readFileSync(index,'utf8'))); const roads=Y.CAMPUS.features.filter(f=>ids.includes(f.properties.pickId));
return {terrain,...setup(roads.map(f=>({points:f.geometry.coordinates,w:f.properties.width})),Y.CAMPUS.features,local.YY)}; }
test('the east library porch admits a pedestrian in both directions and stops them at the doors',t=>{ const fixture=terrainWalker([444,625,626,483],t);if(!fixture)return; const {walk}=fixture; assert.ok(walk.enter([46,153.8],-Math.PI/2));
for(let i=0;i<200;i++)walk.move(1,0,.05); assert.ok(walk.position[0]>29.39&&walk.position[0]<30,'reach the outdoor side of the closed door '+walk.position);
assert.ok(!walk.allowed([28.5,153.8])&&!walk.allowed([34,147.5])&&!walk.allowed([34,157.5])); for(let i=0;i<160;i++)walk.move(-1,0,.05); assert.ok(walk.position[0]>45,'descend the same steps and return to the exterior path'); });
test('walking straight from the museum visitor entrance follows the paving to the platform',t=>{ const fixture=terrainWalker([29],t);if(!fixture)return; const {walk,approach}=fixture,entrance=approach(57);
assert.ok(walk.enterNearby(entrance.p,entrance.yaw)); const dt=.030,steps=223; for(const direction of [1,-1]){ for(let i=0;i<steps;i++){ const h=walk.supportHeight(); assert.ok(walk.move(direction,0,dt));
assert.ok(Math.abs(walk.supportHeight()-h)<.025,'the visitor crosses the entrance joint without a ledge'); }
if(direction===1)assert.ok(Math.hypot(walk.position[0]+350.28,walk.position[1]+.22)<.08,'arrive on the museum platform'); }
assert.ok(Math.hypot(...walk.position.map((n,i)=>n-entrance.p[i]))<.001,'return to the pond path'); });
test('the Jingyuan memorial has a four-metre main stone, the original rear peak and an open cobbled side path',t=>{ const fixture=terrainWalker([423],t);if(!fixture)return;
const {terrain,walk}=fixture,[cx,cz]=Y.CAMPUS.features.find(f=>f.properties.pickId===1117).properties.centre;
// Probe the actual baked collision faces just below and above each stone tip.
for(const [u,v,height] of [[-3.75,.785,4],[1.85,-.21,1.954]]){ const x=cx+u,z=cz+v,bed=terrain.walkFloor(x,z); assert.ok(Number.isFinite(bed),'paving directly under the registered peak');
assert.ok(terrain.wallHits(x,z,bed+height-.02,bed+height-.01,.015),'stone reaches its registered height'); assert.equal(terrain.wallHits(x,z,bed+height+.01,bed+height+.02,.015),false); }
const side=[[-7.02,2.22],[-6.38,.90],[-5.06,-.11],[-3.85,-.24],[-1.40,-.42]].map(([u,v])=>[cx+u,cz+v]); assert.ok(walk.enterNearby(side[0],0)); for(const [x,z] of [...side.slice(1),...side.slice(0,-1).reverse()]){
const dx=x-walk.position[0],dz=z-walk.position[1],length=Math.hypot(dx,dz),steps=Math.ceil(length/.08); walk.yaw=Math.atan2(dx,-dz); for(let i=0;i<steps;i++){ const h=walk.supportHeight();assert.ok(walk.move(1,0,length/steps/2.1));
assert.ok(Number.isFinite(terrain.walkFloor(...walk.position)),'continuous cobbled floor between the stones'); assert.ok(Math.abs(walk.supportHeight()-h)<.025,'no ledge at the buried plinth'); }
assert.ok(Math.hypot(walk.position[0]-x,walk.position[1]-z)<.001); } });
test('a generic building visit faces the selected footprint from an open road or an open courtyard',()=>{ for(const [id,roads] of [[48,[{points:[[4,73.5],[55,73.5]],w:3}]], [376,[]]]){
const feature=Y.CAMPUS.features.find(f=>f.properties.pickId===id); const {walk}=setup(roads),view=walk.placeApproach(feature,0); assert.ok(view&&walk.clear(view.p,1.2)&&walk.canStand(view.p));
if(roads.length)assert.ok(Math.abs(view.p[1]-73.5)<1e-8); assert.ok(walk.enterNearby(view.p,view.yaw)); const [x,z]=feature.properties.centre,dx=x-view.p[0],dz=z-view.p[1];
assert.ok((Math.sin(view.yaw)*dx-Math.cos(view.yaw)*dz)/Math.hypot(dx,dz)>.8); for(let i=0;i<20;i++)walk.move(1,0,.05); assert.ok(Math.hypot(walk.position[0]-view.p[0],walk.position[1]-view.p[1])>2); } });
test('opaque perimeter sections block the visitor and sight lines, while a gap stays open',()=>{ const fenceRuns=[{style:'rubble',a:[-10,0],c:[-2,0]},{style:'rubble',a:[2,0],c:[10,0]}]; const {walk}=setup([],[],Y,fenceRuns);
assert.ok(walk.crosses([-5,-3],[-5,3])); assert.ok(!walk.crosses([0,-3],[0,3])); assert.ok(!walk.clear([-5,.3],.28)); assert.ok(walk.clear([0,0],1.2)); assert.ok(walk.enterNearby([-5,3],0)); for(let i=0;i<60;i++)walk.move(1,0,.05);
assert.ok(walk.position[1]>.45&&walk.position[1]<.65); assert.ok(walk.enterNearby([0,3],0)); for(let i=0;i<60;i++)walk.move(1,0,.05); assert.ok(walk.position[1]<-3); });
test('walkers enter the two Wusi courts through the gap in the drawn wire fence',()=>{ const z=x=>538.018+(x-321.93)*(535.375-538.018)/(363.795-321.93); const runs=[[356,360.2],[363.2,363.795]].map(([x,y])=>({
source:'shared-basketball-football-v36',a:[x,z(x)],c:[y,z(y)],height:3.8,mesh:true })); const {walk,approach}=setup([],Y.CAMPUS.features.filter(f=>[288,289].includes(f.properties.pickId)),Y,runs); for(const id of [288,289]){
const view=approach(id);assert.ok(walk.enterNearby(view.p,view.yaw)); assert.deepEqual(Array.from(walk.position),Array.from(view.p)); for(let i=0;i<50;i++)assert.ok(walk.move(1,0,.05));
assert.ok(Math.hypot(walk.position[0]-view.p[0],walk.position[1]-view.p[1])>5); const side=walk.position[1]-z(walk.position[0]);assert.ok(id===288?side>2:side< -2); }
const x=358,from=[x,z(x)-2],to=[x,z(x)+2]; assert.ok(walk.crosses(from,to));assert.ok(!walk.crosses(from,to,true)); assert.ok(walk.enterNearby(from,Math.PI)); for(let i=0;i<45;i++)walk.move(1,0,.05);
assert.ok(walk.position[1]<z(x)-.28&&walk.position[1]>from[1]+1); });
test('a visitor follows the drawn shoulder at curved roads and their square ends',()=>{ const points=[[240,0],[240,22],[260,22]],width=4;
const feature={properties:{kind:'road',width,bounds:[240,0,260,22]},geometry:{type:'LineString',coordinates:points}}; const {walk}=setup([{points,w:width}],[feature]); const v=new Float32Array(Y.Geo.ribbon(points,width,.12).v),faces=[];
for(let i=0;i<v.length;i+=24)faces.push([0,8,16,0].map(j=>[v[i+j],v[i+j+2]])); let hits=0,soil=0; for(let x=237.13;x<263;x+=.47)for(let z=-1.87;z<24;z+=.43){ const p=[x,z],paved=faces.some(ring=>Y.Footprints.insideRing(p,ring));
const base=(Y.CampusTerrain?.height(x,z)||0)+(Y.Landscape42?.elevation(x,z)||0); const expected=paved?.12:.02; assert(Math.abs(walk.surface(x,z)-base-expected)<1e-6,`wrong support at ${p}`); if(paved)hits++;else soil++; }
assert(hits>500&&soil>500); });
test('the Langrun southeast bridge road joint keeps its paved height at the rounded ribbon cap',()=>{ const approach=Y.CAMPUS.features.find(f=>f.properties.id==='way/33457271'); const [tip,next]=approach.geometry.coordinates;
const {walk}=setup([{points:approach.geometry.coordinates,w:approach.properties.width}],[approach]); const len=Math.hypot(next[0]-tip[0],next[1]-tip[1]); const point=metres=>tip.map((v,i)=>v+metres*(next[i]-v)/len);
const offset=p=>walk.surface(...p)-walk.ground(...p); for(const d of [0,.0002,.001])assert(Math.abs(offset(point(d))-.12)<1e-6); assert(offset(point(-.01))<.10); }); }
// === first-person.test.cjs ===
{ const source=fs.readFileSync('app/src/app-v29.js','utf8'); function setup(roads=[{points:[[0,30],[0,-30]],w:6}],options={}){
const c = H.createContext(); H.loadScripts(c, ['m2c1-bake-core']); vm.runInContext(source.split('/* Campus viewer */')[0], c);
const graph=c.YY.Network.build(roads),walk=new c.YY.FirstPerson(graph,options);assert(walk.enter([0,0]));return{walk,graph,Y:c.YY}; }
const near=(a,b,tolerance=1e-7)=>assert(Math.abs(a-b)<tolerance,`${a} != ${b}`);
test('eye remains at pedestrian height above terrain and dragging cannot invert camera',()=>{
const {walk}=setup(undefined,{ground:(x,z)=>3+x*.1+z*.2});near(walk.camera().eye[1],4.80);walk.move(1,0,.1);near(walk.camera().eye[1],4.80+walk.position[1]*.2);walk.look(100,1e6);assert.equal(walk.pitch,-1.1);walk.look(0,-1e6);assert.equal(walk.pitch,1.1);assert(walk.camera().target.every(Number.isFinite));
});
test('movement is frame-time based, diagonal speed normalized and long pauses bounded',()=>{ const a=setup([{points:[[0,100],[0,-100]],w:100}]).walk,b=setup([{points:[[0,100],[0,-100]],w:100}]).walk;
for(let i=0;i<60;i++)a.move(1,0,1/60);for(let i=0;i<30;i++)b.move(1,1,1/30);near(Math.hypot(...a.position),2.1);near(Math.hypot(...b.position),2.1);
const before=a.position.slice();a.move(1,0,120,true);assert(Math.hypot(a.position[0]-before[0],a.position[1]-before[1])<=.16*8.4+1e-8); });
test('manual walking leaves road margins and crosses open ground without snapping or changing the route graph',()=>{ const {walk}=setup([{points:[[0,20],[0,-20]],w:2},{points:[[2,20],[2,-20]],w:2}]);
const before=JSON.stringify(walk.segments);for(let i=0;i<100;i++)walk.move(0,1,.1);near(walk.position[0],21);assert(walk.allowed([2,0]));assert.equal(JSON.stringify(walk.segments),before); });
test('Shift is exactly twice the original fast speed, with unchanged ordinary pace',()=>{
const a=setup().walk,b=setup().walk;for(let i=0;i<60;i++){a.move(1,0,1/60);b.move(1,0,1/60,true);}near(-a.position[1],2.1);near(-b.position[1],8.4);near(b.travel,8.4); });
test('free entry starts on open ground without snapping to a road',()=>{ const {walk}=setup();assert(walk.enterNearby([12,4]));near(walk.position[0],12);near(walk.position[1],4); });
test('thin barriers cannot be crossed at doubled sprint speed',()=>{ const {walk}=setup(undefined,{crosses:(a,b)=>a[1]>=-.025&&b[1]<-.025});walk.move(1,0,.16,true);near(walk.position[1],0); });
test('third-person camera follows terrain, rotates and retracts before a wall',()=>{
const {walk}=setup(undefined,{ground:()=>2,clear:(p,r)=>p[1]+r<2});const before=walk.position.slice(),first=walk.camera(),third=walk.thirdCamera();near(first.eye[1],3.80);assert(third.eye[2]>0&&third.eye[2]<1.8);near(third.target[1],3.47);assert(third.eye.every(Number.isFinite));assert.deepEqual(walk.position,before);
walk.yaw=Math.PI/2;const turned=walk.thirdCamera();assert(turned.eye[0]<-4);near(turned.eye[2],0);walk.look(0,1e6);assert(walk.thirdCamera().eye.every(Number.isFinite)); });
test('existing intersections remain walkable in both directions',()=>{ const {walk}=setup([{points:[[0,20],[0,-20]],w:4},{points:[[-20,0],[20,0]],w:4}]);
for(let i=0;i<40;i++)walk.move(0,1,.1);near(walk.position[0],8.4);walk.yaw=-Math.PI/2;for(let i=0;i<40;i++)walk.move(1,0,.1);near(walk.position[0],0); });
test('both views follow the actual road or sports surface under the player',()=>{ const {walk}=setup(undefined,{ground:()=>2,surface:(x,z)=>2.2+x*.04}); near(walk.camera().eye[1],3.88);near(walk.thirdCamera().target[1],3.55);
walk.position[0]=4;near(walk.camera().eye[1],4.04);near(walk.thirdCamera().target[1],3.71); }); const boom=view=>Math.hypot(...view.eye.map((v,i)=>v-view.target[i]));
test('small paving height changes settle while feet stay grounded; large changes and reduced motion snap safely',()=>{
let now=0,y=.12,reduced=false;const {walk}=setup(undefined,{surface:()=>y,clock:()=>now,immediate:()=>reduced});near(walk.camera().eye[1],1.80);
y=.20;near(walk.camera().eye[1],1.80);now=70;const eye=walk.camera().eye[1];assert(eye>1.80&&eye<1.88);near(walk.surface(...walk.position),.20); now=500;near(walk.camera().eye[1],1.88,.001);y=3;near(walk.camera().eye[1],4.68);
reduced=true;y=3.12;near(walk.camera().eye[1],4.80); });
test('both walking cameras ease a sequence of reached risers while the feet take the full step',()=>{ for(const direction of [-1,1]){ let now=0,level=2;
const {walk}=setup(undefined,{clock:()=>now,stepFloor:()=>level,surface:()=>level,canStand:()=>true}); let filtered=level;near(walk.floorHeight(),filtered); for(let i=1;i<=4;i++){ now+=16;level+=direction*.285;
assert(walk.tryStep([0,-i*.1]));near(walk.supportFloor(),level); filtered+=(level-filtered)*(-Math.expm1(-.016/.07)); near(walk.camera().eye[1],filtered+1.68);near(walk.thirdCamera().target[1],filtered+1.35); }
// An explicit change of level still places the camera on the new floor.
now+=16;level+=2;assert(walk.enterFloor([1,0],level));near(walk.floorHeight(),level); } });
test('follow distance reaches the requested value without twelve-centimetre quantization',()=>{ const {walk}=setup();for(const d of [2,2.035,4.5,7.999,8]){walk.thirdDistance=d;near(boom(walk.thirdCamera()),d);} });
test('wall contact is continuous to a millimetre while a nearby wall moves',()=>{ let wall=2;const {walk}=setup(undefined,{clear:(p,r)=>p[1]+r<wall});let previous=0;
for(let i=0;i<20;i++){wall=2+i*.01;const view=walk.thirdCamera(),length=boom(view);assert(view.eye[2]+.22<wall);near(length,(wall-.22)/Math.cos(.24),.001);if(i)assert(length-previous<.012);previous=length;} });
test('swept boom stops before a thin edge even if its endpoints are clear',()=>{ const {walk}=setup(undefined,{crosses:(a,b)=>a[1]<.8&&b[1]>=.8});const view=walk.thirdCamera();assert(view.eye[2]<.8);near(view.eye[2],.8,.001); });
test('close wall raises the view over the backpack without moving or hiding the player',()=>{ const {walk}=setup(undefined,{clear:(p,r)=>p[1]+r<.9}),position=walk.position.slice(),view=walk.thirdCamera();
assert(view.target[1]>walk.surface(...position)+2);assert(view.eye[2]+.22<.9);assert.deepEqual(walk.position,position); walk.yaw=Math.PI;near(walk.thirdCamera().target[1],walk.surface(...position)+1.35); });
test('obstruction clamps immediately and outward recovery follows elapsed time at 10 and 60 Hz',()=>{ const lengths=[]; for(const hz of [10,60]){
let now=0,wall=Infinity;const {walk}=setup(undefined,{clock:()=>now,clear:(p,r)=>p[1]+r<wall});near(boom(walk.thirdCamera()),4.5);
wall=1;const blocked=boom(walk.thirdCamera());assert(blocked<.81);wall=Infinity;near(boom(walk.thirdCamera()),blocked); now=100;const eased=boom(walk.thirdCamera());assert(eased>blocked&&eased<4.5);
for(let i=1;i<=hz;i++){now=100+i*1000/hz;walk.thirdCamera();}lengths.push(boom(walk.thirdCamera())); }
near(lengths[0],lengths[1]);assert(lengths[0]>4.49); });
test('wheel distance eases safely and reduced motion or re-entry settles immediately',()=>{ let now=0,reduced=false;const {walk}=setup(undefined,{clock:()=>now,immediate:()=>reduced});near(boom(walk.thirdCamera()),4.5);
walk.thirdDistance=2;near(boom(walk.thirdCamera()),4.5);now=100;const middle=boom(walk.thirdCamera());assert(middle>2&&middle<4.5); reduced=true;near(boom(walk.thirdCamera()),2);walk.thirdDistance=8;near(boom(walk.thirdCamera()),8);
reduced=false;walk.thirdDistance=3;walk.enter([0,0]);near(boom(walk.thirdCamera()),3); });
test('substeps stop at building barriers and route playback refuses blocked ground',()=>{ const {walk}=setup(undefined,{blocked:p=>p[1]<-1});for(let i=0;i<20;i++)walk.move(1,0,.16,true);assert(walk.position[1]>=-1);
const r={points:[[0,0],[0,-10]],length:10};assert.equal(walk.follow(r,2),false);assert(walk.position[1]>=-1); });
test('route follows both legs of a bend exactly and turns by shortest angle',()=>{
const {walk}=setup([{points:[[0,0],[0,-10],[10,-10]],w:4}]);const r={points:[[0,0],[0,-10],[10,-10]],length:20};assert(walk.follow(r,15));near(walk.position[0],5);near(walk.position[1],-10);near(walk.yaw,Math.PI/2);
assert(walk.follow(r,25));near(walk.position[0],10);near(walk.position[1],-10);assert.equal(walk.follow({points:[[0,0]],length:0},0),false);
walk.yaw=Math.PI-.02;walk.follow({points:[[0,0],[-.02,10]],length:10},1,.1);assert(Math.abs(walk.yaw-Math.PI)<.05); });
test('enter uses nearest road projection, skips blocked road segments and handles empty network',()=>{
const {walk,Y}=setup([{points:[[0,0],[0,-10]],w:3},{points:[[20,0],[20,-10]],w:3}],{blocked:p=>p[0]<10});near(walk.position[0],20);assert(walk.enter([21,-4]));near(walk.position[1],-4);assert.equal(new Y.FirstPerson({nodes:[],edges:[]}).enter([0,0]),false);
});
test('route scrub captures requested progress before pause updates the controls',()=>{ const node={value:'999'},route={length:200};let handler; const assignment=source.match(/\$\('route-progress'\)\.oninput=([^\n]*?);\n/)[1];
const c=vm.createContext({$:()=>node,route,routeDistance:40,pauseTravel:()=>{node.value='200'},moveAlong:()=>{},syncWalkUI:()=>{}}); vm.runInContext('handler='+assignment,c);c.handler();near(c.routeDistance,199.8); });
// Execute the maintained tick and event handlers with a real walker and GPU gate;
// only DOM, rAF scheduling and GL fence completion are simulated.
const engineSource=fs.readFileSync('app/src/engine.js','utf8'); function navigationClock({gpuBusy=false}={}){ const {walk}=setup(),events=new Map();let renders=0;
const line=prefix=>{const found=source.split('\n').find(s=>s.startsWith(prefix));assert(found,`Missing viewer hook: ${prefix}`);return found;}; const engine={software:false,shadowDirty:false,frameFences:[],
gl:{TIMEOUT_EXPIRED:1,clientWaitSync:f=>f.ready?2:1,deleteSync(){}}, render(){renders++;this.frameFences.push({ready:!gpuBusy});assert(this.frameFences.length<=2,'GPU queue must remain bounded');}}; const context=vm.createContext({
YY:{},qualityPreset:'high',performance,innerWidth:800,innerHeight:600,browseMotion:{matches:false},lastLabelCameraKey:'',
ready:true,mode:'3d',animation:true,last:0,lastDraw:0,lastInput:null,labelTick:0,frameRequest:0,lastVisualKey:'',labelsPending:false,
state:{firstPerson:true,time:0,routeEdges:new Set()},keys:new Set(),pointers:new Map(),gesture:null,walker:walk,engine,noWalkRoute:new Set(),pendingWheelDelta:0,orbitInertia:{vyaw:0,velev:0,lastAt:0},clearOrbitInertia(){},zoom(){},
route:null,routePlaying:false,routeDistance:0,walkDetached:false, document:{hidden:false,querySelectorAll:()=>[],addEventListener:(name,callback)=>events.set(name,callback)},
window:{addEventListener:(name,callback)=>events.set(name,callback)},root:{querySelector:()=>null,classList:{contains:()=>true,remove(){}}},canvas:{width:800,height:600},
requestAnimationFrame:()=>1,camera:()=>walk.camera(),$:()=>({hidden:true}),browseCamera:{step(){},cancel(){}}, syncWalkUI(){},syncWalkProgress(){},syncWalkPosition(){},drawLabels(){},moveAlong(){},say(){} });
const helperStart=source.indexOf('/* Time-based orbit transitions.'),helperEnd=source.indexOf('/* Campus viewer */',helperStart);assert(helperStart>=0&&helperEnd>helperStart); vm.runInContext(source.slice(helperStart,helperEnd),context);
vm.runInContext(line('function panelLayoutOffset(')+'\n'+line('function finishPanelOffset('),context); context.panelOffset=new context.YY.PanelOffset(context.panelLayoutOffset());
const gate=engineSource.match(/ frameAvailable\(\)\{[\s\S]*?\n \}/);assert(gate,'Missing GPU frame gate'); engine.frameAvailable=vm.runInContext('({'+gate[0]+'}).frameAvailable',context);
const start=source.indexOf('function tick(now){'),end=source.indexOf('\nasync function loadRenderResources',start);assert(start>=0&&end>start); vm.runInContext([
line('function resetMapPointers(){'),line('function pauseTravel(){'),line('function detachFromRoute(){'),line('function stopWalkInput(){'),
line("window.addEventListener('blur'"),line("window.addEventListener('focus'"),line("document.addEventListener('visibilitychange'"),source.slice(start,end)].join('\n'),context);
return {context,walk,step:now=>context.tick(now),emit:name=>events.get(name)(),get renders(){return renders;}}; }
test('sustained manual walking detaches from a route and updates its controls only once',()=>{ const f=navigationClock();let updates=0; f.context.syncWalkUI=()=>{updates++;}; f.context.routePlaying=true;f.context.keys.add('KeyW');
for(let i=0;i<=60;i++)f.step(100+i*1000/60); assert.equal(f.context.walkDetached,true);assert.equal(f.context.routePlaying,false);assert.equal(updates,1); });
test('viewer navigation preserves one-second walking distance at 10, 15, 20 and 60 Hz',()=>{ for(const hz of [10,15,20,60]){ const f=navigationClock();f.context.keys.add('KeyW'); for(let i=0;i<=hz;i++)f.step(100+i*1000/hz);
near(-f.walk.position[1],2.1); } });
test('blur and hidden events discard held input and elapsed time even without a hidden rAF',()=>{ for(const event of ['blur','visibilitychange']){
const f=navigationClock();f.context.keys.add('KeyW');f.step(100);f.step(110);near(-f.walk.position[1],.021); f.context.routePlaying=true;f.context.pointers.set(7,{x:32,y:12});f.context.gesture={moved:true};
if(event==='visibilitychange')f.context.document.hidden=true; f.emit(event);assert.equal(f.context.pointers.size,0);assert.equal(f.context.gesture,null);assert.equal(f.context.keys.size,0);assert.equal(f.context.routePlaying,false);
// No background rAF is delivered. A fresh press before the first resumed tick
// must not inherit the interval before blur/hidden; the next tick moves normally.
f.context.document.hidden=false;f.context.keys.add('KeyW');f.step(10000);near(-f.walk.position[1],.021); f.step(10010);near(-f.walk.position[1],.042); } });
test('two in-flight GPU frames do not stop navigation or accumulate a recovery jump',()=>{ const f=navigationClock({gpuBusy:true});f.context.keys.add('KeyW'); for(let i=0;i<=60;i++)f.step(100+i*1000/60);
assert.equal(f.renders,2);assert.equal(f.context.engine.frameFences.length,2);near(-f.walk.position[1],2.1); for(const fence of f.context.engine.frameFences)fence.ready=true;
f.step(1120);assert.equal(f.renders,3);near(-f.walk.position[1],2.142); });
test('the approached level survives camera switches under a landing and resets on a new entry',()=>{ const surface=(x,z,ceiling=Infinity)=>z<-.45&&ceiling>=3.1?3.1:.12;
const {walk}=setup(undefined,{surface,stepFloor:(w,p)=>surface(...p,w.supportHeight()+.26)}); for(let i=0;i<10;i++)walk.move(1,0,.08); assert.ok(walk.position[1]<-.45);near(walk.camera().eye[1],1.8);
walk.resetCamera();near(walk.camera().eye[1],1.8);near(walk.thirdCamera().target[1],1.47);near(walk.footSurface(...walk.position),.12); assert.ok(walk.enterNearby([0,-1]));near(walk.camera().eye[1],4.78); });
test('hands-free carriage uses visible navigation time even with a full GPU queue',()=>{ for(const hz of [10,15,60]){ const f=navigationClock({gpuBusy:true});f.context.walkDetached=true;
f.walk.rideEscalator=dt=>f.walk.tryStep([f.walk.position[0]+.45*dt,f.walk.position[1]]); for(let i=0;i<=hz;i++)f.step(100+i*1000/hz); near(f.walk.position[0],.45);assert.equal(f.renders,2);assert.equal(f.walk.moving,false);
f.context.document.hidden=true;f.emit('visibilitychange');f.step(4000); f.context.document.hidden=false;f.step(8400);near(f.walk.position[0],.45); f.step(8500);near(f.walk.position[0],.495);
f.context.animation=false;f.step(8600);near(f.walk.position[0],.495);near(f.context.state.escalatorTime,1.1); f.context.animation=true;f.emit('blur');f.step(8700);f.step(8800);near(f.walk.position[0],.495);
f.emit('focus');f.step(9100);near(f.walk.position[0],.495);f.step(9200);near(f.walk.position[0],.54); f.context.routePlaying=true;f.step(9300);near(f.walk.position[0],.54); } }); }
// === player-third-person.test.cjs ===
{ function setup(native=false){ const c = H.createContext({ matchMedia: () => ({ matches: false }) }); c.window = c; const files = ['math.js', 'geometry.js', 'campus-actor-walk.js', 'pedestrians-v46.js'];
if (native) files.push('campus-actor-meshes.js', 'campus-actor-renderer.js', 'footprints.js', 'm2c1-runtime-core.js'); H.loadScripts(c, files);
if(native)c.YY.CampusTerrain.configure(JSON.parse(fs.readFileSync('app/data/campus-relief.json')));
const state={people:false,firstPerson:true,walkView:'third'},layer=new c.YY.Pedestrians46.Walkers({},null,state),walker={position:[12,40],ground:()=>3,yaw:.7,travel:0,moving:false};
const vp=c.YY.M.identity();layer.setPlayer(walker);return {layer,walker,state,vp,Y:c.YY}; }
test('player remains visible without ambient people and exposes metre-sized skinning targets',()=>{
const {layer,walker,state,vp,Y}=setup(true);layer.prepare(vp,vp,state);assert(layer.active);assert.equal(layer.mask,8);assert(Math.abs(layer.player.root.x-walker.position[0])<1e-8);assert(Math.abs(layer.player.root.z-walker.position[1])<1e-8);assert.equal(layer.player.root.y,3.12);
const player=layer.player;assert.equal(layer.actorPoses[7],player);assert.equal(player.model,'student');assert(player.pack);
const {mesh}=layer.actorRenderer.pose(player,layer.version);assert.equal(mesh,Y.CampusActorMeshes.get('student'));assert(mesh.indices[0].length>mesh.packStart[0]);
for(const key of ['hip','knee','foot','sh','el','hand'])for(const joint of player[key])
assert([joint.x,joint.y,joint.z].every(Number.isFinite),key); assert(player.sh[0].y-player.foot[0].y>1.20&&player.sh[0].y-player.foot[0].y<1.40); assert(player.foot.every(f=>f.lift===0&&f.stance)); });
test('walking pose updates with ambient animation disabled and rests when movement ends',()=>{
const {layer,walker,state,vp}=setup();layer.prepare(vp,vp,state);const start=layer.version;walker.moving=true;walker.travel=.5;walker.position[0]+=1;layer.setMotion(.1,false);layer.prepare(vp,vp,state);assert(layer.version>start);assert(Math.abs(layer.player.root.x-13)<1e-8);assert(layer.player.feet.some(f=>f.lift>0));
walker.moving=false;layer.prepare(vp,vp,state);assert(layer.player.feet.every(f=>f.lift===0));const idle=layer.version;layer.prepare(vp,vp,state);assert.equal(layer.version,idle); });
test('returning to first-person removes the player; switching back rebuilds it',()=>{
const {layer,walker,state,vp}=setup();layer.prepare(vp,vp,state);state.walkView='first';layer.setPlayer(null);layer.prepare(vp,vp,state);assert(!layer.active);state.walkView='third';layer.setPlayer(walker);layer.prepare(vp,vp,state);assert(layer.active);assert.equal(layer.mask,8);
});
test('third-person sidesteps face the travelled path and hold that direction at rest',()=>{ const {layer,walker,state,vp}=setup();layer.prepare(vp,vp,state); walker.position[0]+=.1;walker.travel+=.1;walker.moving=true;
layer.prepare(vp,vp,state);assert(Math.abs(layer.player.root.fx-1)<1e-10); walker.moving=false;layer.prepare(vp,vp,state); assert(Math.abs(layer.player.root.fx-1)<1e-10);assert(layer.player.foot.every(f=>f.stance)); });
test('all three paths keep anatomical limb lengths through both ends of each route',()=>{ const {layer}=setup(); const length=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
assert.equal(layer.people.length,7);assert.equal(layer.people.filter(p=>p.pack).length,0); assert.deepEqual(Array.from(layer.people,p=>p.model),['visitor','classmate','visitor','classmate','visitor','classmate','visitor']);
for(const p of layer.people){ const r=layer.routes[p.ri]; const lengths=p.model==='classmate'?[.426,.400,.253,.240]:[.399,.397,.286,.271]; for(let step=0;step<240;step++){ layer.pose(p,r.perimeter*step/240); for(let i=0;i<2;i++){
const links=[[p.hip[i],p.knee[i]],[p.knee[i],p.foot[i]],[p.sh[i],p.el[i]],[p.el[i],p.hand[i]]]; links.forEach(([a,b],j)=>assert(Math.abs(length(a,b)/p.scale-lengths[j])<(j<2?.000001:.003),[p.model,j,length(a,b)/p.scale]));
assert(Math.abs(Math.hypot(p.foot[i].fx,p.foot[i].fz)-1)<1e-10); } } } });
test('main, reflection and projected-shadow passes receive the same prepared actor identities and pose generation',()=>{ const {layer,state,vp}=setup(),draws=[];layer.prepare(vp,vp,state);
layer.actorRenderer={draw(vp,eye,pass,actors,mask,version){ draws.push({pass,actors,mask,version}); return {calls:1,triangles:7440,instances:1,uploads:0,uploadedBytes:0,shadowCalls:pass===0?1:0}; }};
layer.draw(vp,[0,1,0],3);layer.draw(vp,[0,1,0],0); assert.deepEqual(draws.map(q=>q.pass),[3,0]); assert(draws.every(q=>q.actors===layer.actorPoses&&q.mask===8&&q.version===layer.version)); assert.equal(layer.metrics.shadowCalls,1); });
test('original skinned shoe vertices meet the mapped path during heel strike, midstance, toe-off and turns',()=>{ const {layer}=setup(true); for(const p of layer.people){ const route=layer.routes[p.ri]; layer.pose(p,0);
const {mesh}=layer.actorRenderer.pose(p,0),soles=[[],[]]; for(let i=0;i<mesh.positions.length;i+=3){ const x=mesh.positions[i],y=mesh.positions[i+1],z=mesh.positions[i+2],side=x<0?0:1; if(y>.055)continue;
// The original outsole weights belong entirely to one foot. Check that
// assumption before using its skinning matrix to measure actual contact.
const bone=side*5+3; let weight=0; for(let j=0;j<4;j++)if(mesh.joints[i/3*4+j]===bone)weight+=mesh.weights[i/3*4+j]; assert.equal(weight,255); soles[side].push([x,y,z]); }
assert(soles.every(points=>points.length>50)); for(let step=1;step<=120;step++){ layer.pose(p,route.length-1.12+step*1.12/50); const {rows}=layer.actorRenderer.pose(p,step); for(let side=0;side<2;side++){ if(!p.foot[side].stance)continue;
const i=(side*5+3)*12; let contact=Infinity; for(const [x,y,z] of soles[side]){ const wx=rows[i]*x+rows[i+1]*y+rows[i+2]*z+rows[i+3]; const wy=rows[i+4]*x+rows[i+5]*y+rows[i+6]*z+rows[i+7];
const wz=rows[i+8]*x+rows[i+9]*y+rows[i+10]*z+rows[i+11]; contact=Math.min(contact,wy-route.floor(wx,wz)); }
assert(Math.abs(contact)<.002, p.model+' sole clearance '+contact); } } } });
test('fast third-person travel lengthens the stride and adds an airborne running phase',()=>{ const {layer,walker,state,vp}=setup();layer.prepare(vp,vp,state); const dt=1/60;walker.moving=true; let airborne=false; for(let i=0;i<90;i++){
walker.position[0]+=8.4*dt;walker.travel+=8.4*dt; layer.setMotion(dt,true);layer.prepare(vp,vp,state); if(i>45&&layer.player.foot.every(f=>!f.stance&&f.lift>0))airborne=true; }
assert(airborne);assert(layer.player.stride>3);assert(layer.player.run>.99); assert(Number.isFinite(layer.player.lean));assert(Math.abs(layer.player.root.fx-1)<1e-10); });
test('shared Walk samples drive the same numbered NPC at the same travelled distance',()=>{ const {layer,Y}=setup(),expected=[[[.62,.76,.85],[.20,.24,.28]],[[.50,.18,.10],[.09,.12,.16]],[[.26,.43,.32],[.37,.31,.22]],
[[.77,.65,.47],[.08,.16,.23]],[[.42,.55,.69],[.18,.19,.23]],[[.40,.17,.24],[.22,.25,.22]],[[.65,.52,.32],[.10,.16,.22]]]; for(const p of layer.people){ assert.deepEqual(Array.from(p.colors.slice(0,2),c=>Array.from(c)),expected[p.id]);
const clip=Y.CampusActorWalk.get(p.model);assert.equal(clip.frames,36); assert(Math.abs(clip.stride-(p.model==='visitor'?1.2502633198:1.4395981845))<1e-8); for(let f=0;f<36;f++){ layer.pose(p,clip.stride*(2+f/36));const q=p.root;
for(let i=0;i<2;i++){ const j=f*42+i*21+9,sh=p.sh[i],hand=p.hand[i],dx=hand.x-sh.x,dz=hand.z-sh.z; const arm=[(q.fz*dx-q.fx*dz)/p.scale,(hand.y-sh.y)/p.scale,(q.fx*dx+q.fz*dz)/p.scale];
arm.forEach((v,k)=>assert(Math.abs(v-(clip.samples[j+6+k]-clip.samples[j+k]))<1e-6)); } } } }); }
// === route-zero-length46.test.cjs ===
{ const src=path.resolve(__dirname,'../src'),appSource=fs.readFileSync(path.join(src,'app-v29.js'),'utf8'); const index=fs.readFileSync(path.join(src,'../index.html'),'utf8');
const networkScripts=[...index.matchAll(/<script (?:data-runtime-only )?src="src\/(m2c1-bake-core|walk-route-search)\.js"><\/script>/g)].map(m=>m[1]+'.js'); assert.deepEqual(networkScripts,['m2c1-bake-core.js','walk-route-search.js']);
assert(index.includes('<script data-runtime-only src="src/walk-route-search.js"></script>')); function loadNetwork(ctx){ H.loadScripts(ctx, ['footprints', 'm2c1-bake-core', 'walk-route-search']); const baseRoute = ctx.YY.Network.route;
H.loadScripts(ctx, ['walk-network']); return baseRoute; }
function appFunction(name){ const start=appSource.indexOf('function '+name+'('),firstEnd=appSource.indexOf('\n',start); const end=appSource.slice(start,firstEnd).endsWith('}')?firstEnd:appSource.indexOf('\n}',firstEnd)+2;
assert(start>=0&&end>start); return appSource.slice(start,end); }
function setup(){ const ctx=H.createContext();loadNetwork(ctx);const Y=ctx.YY;
// Actual Network.build computes intersections, node identities and shortest paths.
const network=Y.Network.build([{points:[[0,0],[10,0],[20,0]],w:3},{points:[[10,-10],[10,10]],w:3},{points:[[100,100],[110,100]],w:3}]);
const feature=(id,centre)=>({properties:{pickId:id,centre}}),features=[feature(1,[.02,.01]),feature(2,[.04,-.03]),feature(3,[19.9,0]),feature(4,[100,100])],by=new Map(features.map(f=>[f.properties.pickId,f]));
const elements={detail:{hidden:true},'route-from':{value:'1'},'route-to':{value:'3'},'route-status':{},'route-progress':{value:0,disabled:true},'route-play':{disabled:true}},orbit={target:[0,0,0],distance:1000,yaw:0,elevation:1};
Object.assign(ctx,{performance,innerWidth:1440,root:{classList:{contains:()=>true}},Y,by,campus:{network},point:f=>f.properties.centre,$:id=>elements[id],state:{routeEdges:new Set()},route:null,routePlaying:false,routeDistance:0,mode:'3d',orbit,drawPlan:()=>{},say:()=>{}});
const helperStart=appSource.indexOf('/* Time-based orbit transitions.'),helperEnd=appSource.indexOf('/* Campus viewer */',helperStart);assert(helperStart>=0&&helperEnd>helperStart);
vm.runInContext(appSource.slice(helperStart,helperEnd),ctx,{filename:'app-v29.js:BrowseCamera'}); vm.runInContext(appFunction('panelLayoutOffset')+'\n'+appFunction('finishPanelOffset'),ctx);
ctx.panelOffset=new Y.PanelOffset(ctx.panelLayoutOffset()); ctx.browseCamera=new Y.BrowseCamera(orbit,{clock:()=>0});
vm.runInContext(appSource.slice(appSource.indexOf('const browseBridgeSources='),appSource.indexOf('function planRoute(')),ctx);
vm.runInContext(appFunction('planRoute')+'\n'+appFunction('moveAlong'),ctx,{filename:'app-v29.js:selected-functions'}); const plan=id=>{elements['route-to'].value=String(id);vm.runInContext('planRoute()',ctx)};
return{ctx,elements,plan,move:()=>vm.runInContext('moveAlong()',ctx),Y,network,by,orbit}; }
test('distinct objects snapped to the same road point have no playable segment',()=>{const h=setup();assert.notDeepEqual(h.by.get(1).properties.centre,h.by.get(2).properties.centre);const a=h.Y.Network.nearest(h.network,h.by.get(1).properties.centre),b=h.Y.Network.nearest(h.network,h.by.get(2).properties.centre);assert.equal(a.id,b.id);assert.equal(h.Y.Network.route(h.network,a.p,b.p).length,0);h.plan(2);assert.equal(h.ctx.route,null);assert.equal(h.elements['route-play'].disabled,true);assert.equal(h.elements['route-progress'].disabled,true);assert.equal(Number(h.elements['route-progress'].value),0);h.move();assert.equal(Number(h.elements['route-progress'].value),0);assert.equal(h.elements['route-status'].textContent,'这两个位置之间没有需要浏览的路段。');});
test('positive route uses the real solver and moveAlong still advances normally',()=>{const h=setup();h.plan(3);assert.equal(h.ctx.route.length,20);const expected=h.Y.Network.route(h.network,[0,0],[20,0]);assert.equal(JSON.stringify(h.ctx.route),JSON.stringify(expected));assert.deepEqual([...h.ctx.state.routeEdges],Array.from(h.Y.Network.routeEdges(h.network,expected)));assert.equal(h.elements['route-play'].disabled,false);h.ctx.routeDistance=7;h.move();assert.equal(h.elements['route-progress'].value,'350');assert.deepEqual(Array.from(h.orbit.target),[7,1,0]);});
test('switching positive to same-point clears playback and edges, and switching back works',()=>{const h=setup();h.plan(3);h.ctx.routeDistance=7;h.ctx.routePlaying=true;h.move();assert(h.ctx.state.routeEdges.size>0);h.plan(2);assert.equal(h.ctx.route,null);assert.equal(h.ctx.routePlaying,false);assert.equal(h.ctx.routeDistance,0);assert.equal(h.ctx.state.routeEdges.size,0);h.move();assert.equal(Number(h.elements['route-progress'].value),0);h.plan(3);assert.equal(h.ctx.route.length,20);assert.equal(h.elements['route-play'].disabled,false);assert.equal(Number(h.elements['route-progress'].value),0);});
test('disconnected target clears old playback and edges and never creates a synthetic connector',()=>{const h=setup();h.plan(3);h.ctx.routePlaying=true;h.ctx.routeDistance=7;h.move();h.plan(4);assert.equal(h.ctx.route,null);assert.equal(h.ctx.routePlaying,false);assert.equal(h.ctx.routeDistance,0);assert.equal(h.ctx.state.routeEdges.size,0);assert.equal(h.elements['route-play'].disabled,true);assert.equal(h.elements['route-progress'].disabled,true);const value=h.elements['route-progress'].value;h.move();assert.equal(h.elements['route-progress'].value,value);assert(Number.isFinite(Number(value)));assert.match(h.elements['route-status'].textContent,/未连通/);h.plan(3);assert.equal(Number(h.elements['route-progress'].value),0);assert.equal(h.elements['route-play'].disabled,false);});
test('route movement cancels a real pending browse transition before applying route pose',()=>{const h=setup();h.ctx.browseCamera.zoom(.5);assert(h.ctx.browseCamera.goal);h.plan(3);h.ctx.routeDistance=7;h.move();assert.equal(h.ctx.browseCamera.goal,null);const pose=JSON.stringify(h.orbit);assert.equal(h.ctx.browseCamera.step(5000),false);assert.equal(JSON.stringify(h.orbit),pose);assert.deepEqual(Array.from(h.orbit.target),[7,1,0]);});
test('route ties follow node order and an allowed direction can differ on the return trip',()=>{ const ctx=H.createContext(),baseRoute=loadNetwork(ctx); const net=ctx.YY.Network,nodes=Array.from({length:6},(_,id)=>({id,p:[id,0],links:[]}));
const edges=[]; function join(a,b,cost){ const edge=edges.length;edges.push({id:edge,a,b,length:cost}); nodes[a].links.push({to:b,edge,cost});nodes[b].links.push({to:a,edge,cost}); return edge; }
join(0,2,1);join(0,1,1); // Larger ID enters the equal-distance queue first.
const restricted=join(1,3,1);join(2,3,1);join(1,2,0); join(0,4,9);join(1,4,2); // Improve a node which is already in the queue.
const g={nodes,edges},unchanged=JSON.stringify(g); const route=(a,b,allowed)=>net.route(g,nodes[a].p,nodes[b].p,allowed); for(const a of nodes)for(const b of nodes)assert.deepEqual(route(a.id,b.id),baseRoute(g,a.p,b.p));
const ids=r=>Array.from(r.nodeIds),allowed=(edge,from)=>edge!==restricted||from!==1; assert.deepEqual(ids(route(0,3)),[0,1,3]); assert.deepEqual(ids(route(0,3,allowed)),[0,2,3]); assert.deepEqual(ids(route(3,0,allowed)),[3,1,0]);
const shorter=route(0,4);assert.deepEqual(ids(shorter),[0,1,4]);assert.equal(shorter.length,3); assert.equal(route(1,2).length,0);assert.deepEqual(ids(route(1,2)),[1,2]);
assert.equal(route(0,5),null);assert.equal(route(0,3,()=>false),null); const isolated=route(5,5,()=>false);assert.deepEqual(ids(isolated),[5]);assert.equal(isolated.length,0); assert.equal(net.route(g,[-.101,0],nodes[1].p),null);
assert.deepEqual(ids(route(0,3)),[0,1,3]);assert.equal(JSON.stringify(g),unchanged); }); function walkPlanFixture(lines){ const ctx=H.createContext();loadNetwork(ctx); const network=ctx.YY.Network.build(lines.map(points=>({points,w:3})));
return {network,plan:(start,end,walkAccess)=>ctx.YY.WalkNetwork.plan({network,walkAccess},start,end)}; }
test('packed directional bits reroute only the prohibited trip',()=>{ const a=[0,0],b=[60,0],upperLeft=[0,30],upperRight=[60,30]; const {network,plan}=walkPlanFixture([[a,upperLeft,upperRight,b],[a,b]]);
const direct=network.edges.find(e=>e.points[0][0]===0&&e.points[0][1]===0&&e.points[1][0]===60&&e.points[1][1]===0); assert(direct.id>0,'exercise both the edge index and the two low direction bits');
const forward=[direct.id*4+1],reverse=[direct.id*4+2]; const samePoints=(r,expected)=>{assert.equal(r.mapOnly,undefined);assert.deepEqual(Array.from(r.points,p=>Array.from(p)),expected);};
samePoints(plan(a,b,forward),[a,upperLeft,upperRight,b]); samePoints(plan(b,a,forward),[b,a]); samePoints(plan(a,b,reverse),[a,b]); samePoints(plan(b,a,reverse),[b,upperRight,upperLeft,a]); samePoints(plan(a,b,[]),[a,b]); });
test('endpoint substitution includes 24 metres along the road and excludes a longer bend',()=>{ for(const leg of [12,12.25]){ const start=[0,0],corner=[0,12],nearby=[leg,12],end=[80,12];
const {plan}=walkPlanFixture([[start,corner,nearby,end]]);
// Two closed links reach the first usable node on this same road.
const packed=[3,7],forward=plan(start,end,packed),reverse=plan(end,start,packed); assert(Math.hypot(...nearby)<24,'both bends fit within the same Euclidean radius'); if(leg===12){
assert.equal(forward.mapOnly,undefined);assert.equal(reverse.mapOnly,undefined); assert.deepEqual(Array.from(forward.points,p=>Array.from(p)),[nearby,end]); assert.deepEqual(Array.from(reverse.points,p=>Array.from(p)),[end,nearby]); }else{
assert.equal(forward.mapOnly,true);assert.equal(reverse.mapOnly,true); assert.deepEqual(Array.from(forward.points,p=>Array.from(p)),[start,corner,nearby,end]);
assert.deepEqual(Array.from(reverse.points,p=>Array.from(p)),[end,nearby,corner,start]); } } });
test('a wall across a mapped road yields mapOnly without jumping to the adjacent clear road',()=>{ const a=[0,0],b=[66,0],c=[0,2],d=[66,2]; const {network,plan}=walkPlanFixture([[a,b],[c,d]]);
// Bake the direction bytes through the same walker, wall geometry and sampler as the site.
const campus={network,fenceRuns:[{a:[33,-.6],c:[33,.6],style:'masonry'}]}; const source=['globalThis.YY={};',fs.readFileSync(path.join(src,'footprints.js'),'utf8'),
fs.readFileSync(path.join(src,'walk-network.js'),'utf8'),appSource.split('/* Campus viewer */')[0], 'YY.CAMPUS={features:[]};YY.SCENE_PACKAGE46='+JSON.stringify({campus})+';'].join('\n;\n');
const packed=JSON.parse(require('node:child_process').execFileSync(process.execPath,[path.join(src,'../tools/bake-walk-access.cjs')],{input:source,encoding:'utf8'}));
assert.deepEqual(packed,[3],'both directions across the masonry wall fail, the parallel road stays open'); const blocked=plan(a,b,packed);assert.equal(blocked.mapOnly,true);assert.equal(blocked.length,66);
assert.deepEqual(Array.from(blocked.points,p=>Array.from(p)),[a,b]); assert.equal(plan(c,d,packed).mapOnly,undefined); assert.equal(plan(a,d,packed),null,'originally disconnected roads stay disconnected');
const zero=plan([.08,0],[.02,0],packed); assert.equal(zero.length,0);assert.equal(zero.mapOnly,undefined); assert.deepEqual(Array.from(zero.points,p=>Array.from(p)),[a]); });
test('Qiu plaza connects the two mapped inner approaches without renumbering roads',()=>{ const ctx=H.createContext();loadNetwork(ctx);
const {Network}=ctx.YY,gate=[470.028,452.521],inside=[462.633,452.943],bend=[441.102,435.966],street=[437.515,357.131]; const base=Network.build([{points:[inside,gate,[493.378,451.2]],w:4,source:'way/1175104563'},
{points:[street,bend,[426.601,436.388]],w:2,source:'way/1160812195'}]); const original=JSON.stringify(base);assert.equal(Network.route(base,gate,street),null); H.loadScripts(ctx,['m2c2-runtime-live-east']);const {QiuPlazaRoutes}=ctx.YY;
const graph=QiuPlazaRoutes.extend(base),route=Network.route(graph,gate,street); assert.equal(JSON.stringify(base),original);assert.equal(QiuPlazaRoutes.extend(graph),graph);
assert.deepEqual(Array.from(graph.edges.slice(0,base.edges.length)),Array.from(base.edges)); assert.deepEqual(Array.from(route.points[1]),inside); assert.deepEqual(Array.from(route.points.at(-2)),bend);
const link=graph.edges.filter(e=>e.source===QiuPlazaRoutes.source); assert.equal(link.length,4); assert.equal(link[0].id,base.edges.length); assert(link.every(e=>e.points.every(p=>p[0]<gate[0])));
assert.deepEqual(Array.from(Network.route(graph,street,gate).nodeIds).reverse(),Array.from(route.nodeIds)); const calls=[]; ctx.YY.Geo={ribbon:(points,w,height)=>({points,w,height})};
ctx.YY.Landscape42={warp:g=>g};ctx.YY.M={identity:()=>[]}; QiuPlazaRoutes.emit({add:(...a)=>calls.push(a)},graph); assert.deepEqual(calls.map(args=>args[4][1]),Array.from(link,e=>950000+e.id)); delete ctx.YY.Perimeter337Qiu;
assert.equal(QiuPlazaRoutes.gateFootprint(),null); ctx.YY.Perimeter337Qiu={fit:{south:[471.4224,460.4978],north:[471.771,444.715]}}; const ring=QiuPlazaRoutes.gateFootprint().coordinates[0];
assert.deepEqual(Array.from(ring[0]),Array.from(ring.at(-1))); assert(ring.every(p=>p[0]>gate[0]&&p[0]<473)); });
test('route scrubbing tracks only the verified bridge span in either direction',()=>{ const h=setup(); h.network.edges.find(e=>e.points[0][0]===10&&e.points[1][0]===20).source='way/835960151'; h.Y.Landscape42={elevation:()=>.5};
let layer=3,calls=0; h.Y.CampusTerrain={height:()=>1,walkFloor:()=>{calls++;return layer;}}; h.plan(3); for(const [distance,height] of [[15,4],[8,2.5],[19,4],[2,2.5]]){ h.ctx.routeDistance=distance;h.move();
assert.equal(h.orbit.target[1],height); }
assert.equal(calls,2,'ordinary roads never query an overhead walk surface'); h.elements['route-from'].value='3';h.plan(1); h.ctx.routeDistance=4;h.move();assert.equal(h.orbit.target[1],4);
h.ctx.routeDistance=15;h.move();assert.equal(h.orbit.target[1],2.5); layer=0;h.ctx.routeDistance=4;h.move();assert.equal(h.orbit.target[1],1); layer=null;h.move();assert.equal(h.orbit.target[1],2.62);
delete h.Y.CampusTerrain.walkFloor;h.move();assert.equal(h.orbit.target[1],2.5); });
test('Langrun north approach preview follows the graded banks on both sides of the footbridge',()=>{ const h=setup(),points=[[-15,0],[-6,0],[-2,2],[0,0],[8,0],[22,0],[32,0]];
h.Y.LangrunNorthFootbridge={ends:[points[3],points[4]],approachLength:6.5}; const edges=points.slice(1).map((end,i)=>({ points:[points[i],end],source:i<3?'way/595764205':i===3?'way/1568420011':'way/1568420010' }));
const graph={nodes:points.map(p=>({p})),edges}; h.Y.CampusTerrain={ready:true,height:()=>0}; h.ctx.walker={surface:(x,z,ceiling)=>ceiling===undefined ? .76 : .12}; for(const reverse of [false,true]){
const ids=points.map((_,i)=>i),order=edges.map((_,i)=>i); if(reverse){ids.reverse();order.reverse();}
const route={nodeIds:ids,points:ids.map(i=>points[i])}; route.browseBridgeSpans=h.ctx.browseBridgeSpans(graph,route,order); let distance=0; for(const i of order){ const [a,b]=edges[i].points,mid=a.map((n,k)=>(n+b[k])/2);
const len=Math.hypot(a[0]-b[0],a[1]-b[1]); if(i!==3)assert.equal(h.ctx.browseRouteFloor(route,distance+len/2,mid),i===5 ? .12 : .76); distance+=len; } } });
test('bent approach distance and a partial final walk stay on their own levels',()=>{ const h=setup(),points=[[0,0],[3,4],[6,0],[8,0],[9,0]]; const graph={nodes:[{p:points[0]},{p:points[2]},{p:points[3]}],
edges:[{source:'way/ordinary'},{source:'way/1098805614'}]}; const route={points,nodeIds:[0,1,2]}; route.browseBridgeSpans=h.ctx.browseBridgeSpans(graph,route,[0,1]); assert.deepEqual(Array.from(route.browseBridgeSpans[0]),[10,12]);
h.Y.CampusTerrain={height:()=>0,walkFloor:()=>6}; assert.equal(h.ctx.browseRouteFloor(route,9.9,[6,0]),0); assert.equal(h.ctx.browseRouteFloor(route,11,[7,0]),6); assert.equal(h.ctx.browseRouteFloor(route,12.1,[8.1,0]),0); });
test('a fitted entrance uses its own paving when a street passes above it',()=>{ const h=setup(),points=[[0,0],[5,0],[10,0]]; const graph={nodes:points.map(p=>({p})),edges:[{source:'street'},{source:'sunken-entry'}]};
h.Y.BridgeGuides={has:id=>id===1,floor:(id,x,z)=>id===1&&z===0&&x<=9?-2:null}; h.Y.CampusTerrain={height:()=>1,walkFloor:()=>8}; for(const ids of [[0,1,2],[2,1,0]]){ const r={points:ids.map(i=>points[i]),nodeIds:ids};
r.browseBridgeSpans=h.ctx.browseBridgeSpans(graph,r,ids[0]===0?[0,1]:[1,0]); for(const [x,height] of [[2,1],[7,-2],[9.5,1]]){ assert.equal(h.ctx.browseRouteFloor(r,ids[0]===0?x:10-x,[x,0]),height); } } });
test('only the island walk section sharing a node with the short bridge uses its reached floor',()=>{ const h=setup(),graph=h.Y.Network.build([{points:[[0,0],[5,0]],source:'way/1098805615'},
{points:[[5,0],[11,0],[23,0]],source:'way/304218700'}]); h.Y.CampusTerrain={walkFloor:()=>1.5,height:()=>0}; for(const reverse of [false,true]){ const path=reverse?[[23,0],[0,0]]:[[0,0],[23,0]]; const r=h.Y.Network.route(graph,...path);
r.browseBridgeSpans=h.ctx.browseBridgeSpans(graph,r,h.Y.Network.routeEdges(graph,r)); for(const [x,ground] of [[1,1.5],[5.01,1.5],[10.99,1.5],[11.01,0],[22,0]]){ assert.equal(h.ctx.browseRouteFloor(r,reverse?23-x:x,[x,0]),ground); } } });
test('Hudong Bridge playback follows both stone approaches down to their dry road endpoints',()=>{ const h=setup(),graph=h.Y.Network.build([{points:[[0,0],[6,0],[12,0]],source:'way/1098805619'},
{points:[[12,0],[26,0]],source:'way/1098805618'}, {points:[[26,0],[32,0],[38,0]],source:'way/1098805620'}]); h.Y.CampusTerrain={height:()=>0,walkFloor:x=>x===6||x===32?null:1.35}; for(const reverse of [false,true]){
const ends=reverse?[[38,0],[0,0]]:[[0,0],[38,0]]; const route=h.Y.Network.route(graph,...ends),ids=h.Y.Network.pathEdges(graph,route.nodeIds); route.browseBridgeSpans=h.ctx.browseBridgeSpans(graph,route,ids);
for(const [x,y] of [[3,0],[6,.12],[9,1.35],[17,1.35],[29,1.35],[32,.12],[36,0]]){ assert.equal(h.ctx.browseRouteFloor(route,reverse?38-x:x,[x,0]),y); } } });
test('both Jingji Bridge approaches follow the stone and leave inland continuations on the bank',()=>{ const h=setup(),graph=h.Y.Network.build([{points:[[0,0],[4,0],[8,0]],source:'way/1151417000'},
{points:[[8,0],[28,0]],source:'way/1151416998'}, {points:[[28,0],[33,0],[39,0]],source:'way/1151417001'}]); h.Y.CampusTerrain={height:()=>0,walkFloor:(x,z)=>x===28&&z===.86?null:1.3+x/100}; h.ctx.walker={surface:()=>.38};
for(const reverse of [false,true]){ const ends=reverse?[[39,0],[0,0]]:[[0,0],[39,0]]; const route=h.Y.Network.route(graph,...ends); const ids=h.Y.Network.pathEdges(graph,route.nodeIds);
route.browseBridgeSpans=h.ctx.browseBridgeSpans(graph,route,ids); for(const x of [1,4.01,7.99,14,28.01,32.99,38]){ assert.equal(h.ctx.browseRouteFloor(route,reverse?39-x:x,[x,0]),x>=4&&x<=33?1.3+x/100:0); }
assert.equal(h.ctx.browseRouteFloor(route,reverse?11:28,[28,.86]),.38); } });
test('shared highlight geometry never contributes a travel step or a directional restriction',()=>{ const h=setup(),N=h.Y.Network,g=h.network; const start=g.edges[0],bridge=g.edges[1],extra=g.edges[2]; bridge.source='way/835960151';
// The two garden entries share their visible strip with a second graph edge.
const ordered=N.routeEdges; N.routeEdges=(graph,route)=>[...ordered(graph,route),extra.id]; h.ctx.campus.walkAccess=[extra.id*4+3]; h.plan(3); assert.deepEqual(Array.from(h.ctx.route.nodeIds),[start.a,start.b,bridge.b]);
assert.deepEqual(Array.from(h.ctx.state.routeEdges),[start.id,bridge.id,extra.id]); assert.deepEqual(Array.from(h.ctx.route.browseBridgeSpans,span=>Array.from(span)),[[10,20]]); assert.equal(h.ctx.route.mapOnly,undefined);
h.elements['route-from'].value='3';h.plan(1); assert.deepEqual(Array.from(h.ctx.route.browseBridgeSpans,span=>Array.from(span)),[[0,10]]); });
test('Qiu north stair camera follows only the registered public part of the flight',()=>{ const h=setup(); for(const edge of h.network.edges)edge.source='way/1157605799'; const fitted=h.network.edges[1].id;
h.Y.BridgeGuides={has:id=>id===fitted}; h.Y.CampusTerrain={height:()=>1,walkFloor:()=>9.77}; h.ctx.walker={surface:()=>9.93}; h.plan(3);
assert.deepEqual(Array.from(h.ctx.route.browseBridgeSpans,span=>Array.from(span)),[[10,20,'entrance']]); for(const [distance,expected] of [[5,2],[15,10.93]]){ h.ctx.routeDistance=distance;h.move();assert.equal(h.orbit.target[1],expected); }
});
test('Weixiu east-bank arrival card gives the distance from the road end to the house',()=>{ const h=setup(); const rawBuild = h.Y.Network.build; H.loadScripts(h.ctx, ['data', 'm2c2-runtime-live-west']);
const site=h.Y.WeixiuEastRange.feature,road=h.Y.CAMPUS.features.find(f=>f.properties.pickId===917); h.by.set(917,road);h.by.set(1347,site);h.elements['route-from'].value='917';
h.ctx.campus.network=rawBuild([{points:road.geometry.coordinates,w:4.5}]); h.plan(1347); const stop=h.ctx.route.points.at(-1),p=site.properties; assert.deepEqual(Array.from(stop),Array.from(p.routeApproach));
const metres=Math.hypot(stop[0]-p.centre[0],stop[1]-p.centre[1]);assert.ok(metres>14.89&&metres<14.91); assert.match(h.elements['route-status'].textContent,/约 144 米，终点在东岸园路北端，距长屋中心约 15 米。/); });
test('browsing an academic courtyard spur follows its last stone tread',()=>{ const h=setup(),points=[[0,0],[3,0],[5,0]]; const graph={nodes:points.map(p=>({p})),edges:[{source:'way/ordinary'},{source:'way/1153752223'}]};
const route={points,nodeIds:[0,1,2]}; route.browseBridgeSpans=h.ctx.browseBridgeSpans(graph,route,[0,1]); h.ctx.walker={surface:(x,z)=>x===5&&z===0?5.24:4.96}; assert.equal(h.ctx.browseRouteFloor(route,2,[2,0]),0);
assert.equal(h.ctx.browseRouteFloor(route,4,[4,0]),4.96); assert.equal(h.ctx.browseRouteFloor(route,5,[5,0]),5.24); });
test('Songlin visits and departures use the last spur node on the public east landing',()=>{ const h=setup(),door=[20,0],photoPoint=[10,0],id=180; h.by.set(id,{properties:{pickId:id,centre:photoPoint,diningCard:{}}});
h.ctx.bySource=new Map([['way/1101754973',{geometry:{coordinates:[photoPoint,door]}}]]); h.ctx.diningApproaches={[id]:{p:photoPoint}}; h.plan(id); assert.deepEqual(Array.from(h.ctx.route.points.at(-1)),door);
assert.match(h.elements['route-status'].textContent,/松林餐厅东门前的台阶平台/); h.elements['route-from'].value=String(id);h.plan(1); assert.deepEqual(Array.from(h.ctx.route.points[0]),door); assert.deepEqual(h.ctx.diningApproaches[id].p,photoPoint);
});
test('Erfen and Naihe shore approaches stop using the raised foot surface at their inland junction',()=>{ const h=setup(); for(const [shore,bridge] of [['way/240825571','way/873446767'],['way/272351547','way/272351545']]){
const graph=h.Y.Network.build([{points:[[0,0],[6,0],[12,0]],source:shore},{points:[[12,0],[18,0]],source:bridge}]); h.Y.CampusTerrain={height:()=>0,walkFloor:()=>.74};h.ctx.walker={surface:()=>.82}; for(const reverse of [false,true]){
const ends=reverse?[[18,0],[0,0]]:[[0,0],[18,0]]; const route=h.Y.Network.route(graph,...ends),ids=h.Y.Network.pathEdges(graph,route.nodeIds); route.browseBridgeSpans=h.ctx.browseBridgeSpans(graph,route,ids);
for(const [x,y] of [[3,0],[9,.82],[15,.74]])assert.equal(h.ctx.browseRouteFloor(route,reverse?18-x:x,[x,0]),y); if(bridge==='way/272351545')assert.equal(h.ctx.browseRouteFloor(route,reverse?0:18,[18,0]),.82); } } });
test('ordinary route previews follow finished paving without switching to an upper floor',()=>{ const h=setup(),p=[3,7],ground=4.5; h.Y.CampusTerrain={ready:true,height:()=>ground}; const layers=[ground+.14,ground+3.8];
h.ctx.walker={surface:(x,z,ceiling)=>{ assert.deepEqual([x,z],p); return Math.max(...layers.filter(y=>y<=ceiling)); }}; assert.equal(h.ctx.browseRouteFloor({},0,p),layers[0]); assert.equal(h.ctx.browseRouteFloor({mapOnly:true},0,p),ground);
layers.shift(); assert.equal(h.ctx.browseRouteFloor({},0,p),ground); });
test('roundoff at a terminal station keeps its bridge deck above the road',()=>{ const h=setup(),route={browseBridgeSpans:[[0,19,'overpass']]}; h.Y.CampusTerrain={ready:true,height:()=>1,walkFloor:()=>4.3}; h.ctx.walker={surface:()=>1.12};
assert.equal(h.ctx.browseRouteFloor(route,19+4e-15,[1,1]),4.3); assert.equal(h.ctx.browseRouteFloor(route,19.001,[1,1]),1.12); }); }
