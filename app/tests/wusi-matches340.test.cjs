const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict'),test=require('node:test');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const moduleFile=process.env.PKU_SPORTS_MODULE||path.join(app,'src/wusi-matches340.js');
function setup(){
 const warnings=[];
 const ctx=vm.createContext({YY:{},atob,matchMedia:()=>({matches:false}),console:{warn:(...v)=>warnings.push(v.map(String).join(' '))}});
 for(const file of ['math.js','geometry.js','data.js','footprints.js','architecture-adapter.js','campus-actor-walk.js','pedestrians-v46.js'])vm.runInContext(fs.readFileSync(path.join(app,'src',file),'utf8'),ctx,{filename:file});
 vm.runInContext(fs.readFileSync(moduleFile,'utf8'),ctx,{filename:'wusi-matches340.js'});
 // The native skin renderer has separate GPU/asset tests. Observe its contract
 // here while exercising real matches, court props and shared instance buffers.
 const draws=[],skinDisposals=new Set(),createdSkins=new Set();
 ctx.YY.CampusActorRenderer={create(){const skin={
  draw(vp,eye,pass,actors,mask,version){
   draws.push({pass,actors,mask,version});
   const instances=actors.filter(p=>mask&(1<<p.ri)).length;
   return {calls:1,shadowCalls:pass===0?1:0,triangles:instances,instances,uploads:0,uploadedBytes:0};
  },
  dispose(){assert(!skinDisposals.has(this),'Each skin renderer is released once');skinDisposals.add(this);}
 };createdSkins.add(skin);return skin;}};
 return{Y:ctx.YY,ctx,warnings,draws,skinDisposals,createdSkins};
}
const identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
function engine(){
 const buffers=new Set(),vaos=new Set(),deletedBuffers=new Set(),deletedVaos=new Set(),programDeletes=[];let id=0;
 const gl={createBuffer(){const b={id:++id};buffers.add(b);return b;},createVertexArray(){const v={id:++id};vaos.add(v);return v;},deleteBuffer(b){assert(buffers.has(b));assert(!deletedBuffers.has(b));deletedBuffers.add(b);},deleteVertexArray(v){assert(vaos.has(v));assert(!deletedVaos.has(v));deletedVaos.add(v);},deleteProgram(p){programDeletes.push(p);}};
 for(const name of ['bindVertexArray','bindBuffer','bufferData','enableVertexAttribArray','vertexAttribPointer','vertexAttribDivisor','bufferSubData','useProgram','enable','blendFunc','depthFunc','depthMask','drawElementsInstanced','disable'])gl[name]=()=>{};
 const e={gl,peopleShadow:{p:{prepared:true}},camera:{eye:[300,50,600]},day:1,sun:[1,1,1],canvas:{width:1680,height:743},hdr:true,main:{},shadowTarget:{tex:{}},reflectTarget:{tex:{}},dummy:{},stateUniforms(){},sampler(){},uniform(){},program(){throw Error('Must reuse the existing pedestrian shadow program');}};
 return{e,buffers,vaos,deletedBuffers,deletedVaos,programDeletes};
}
function finiteUsed(m){for(const v of m.meshes.values()){assert(v.count<=v.cap,'Declared instance capacity must hold the complete model');for(let i=0;i<v.count*28;i++)assert(Number.isFinite(v.data[i]),'Finite instance word');}}
test('sports fields align to the maintained mapped compounds without static scene changes',()=>{
 const{Y}=setup(),fields=Y.WusiMatches340.buildFields();assert.equal(fields.length,7);
 const counts={};for(const f of fields){counts[f.sport]=(counts[f.sport]||0)+1;assert(Number.isFinite(f.c[0])&&Number.isFinite(f.c[1]));assert(Math.abs(Math.hypot(...f.ax)-1)<1e-12);assert(Math.abs(f.ax[0]*f.ay[0]+f.ax[1]*f.ay[1])<1e-12);for(const q of [[0,0],[f.L/2,f.W/2],[-f.L/2,-f.W/2]]){const p=f.toL(...f.toW(...q));assert(Math.abs(p[0]-q[0])<1e-10&&Math.abs(p[1]-q[1])<1e-10);}}
 assert.deepEqual(counts,{football:2,basketball:3,volleyball:2});
 const ids=['way/1101754966','way/880624094','way/531129100','way/880624093'];
 for(const id of ids){const feature=Y.CAMPUS.features.find(f=>f.properties.id===id);assert(feature,id+' exists in maintained data');assert.equal(feature.properties.kind,'sport');}
 const compoundOf=f=>f.id==='football488'?ids[0]:f.sport==='basketball'?ids[1]:f.sport==='volleyball'?ids[2]:ids[3];
 for(const f of fields)assert(Y.Footprints.inside(f.c,Y.CAMPUS.features.find(x=>x.properties.id===compoundOf(f)).geometry),'Field centre stays inside its mapped sports parcel');
 const levels=new Map([[488,6.2],[289,6.26],[198,6.34],[288,6.33]]);
 Y.CampusTerrain={objectHeight:id=>levels.get(id)};
 const raised=Y.WusiMatches340.buildFields();
 for(const [i,f] of raised.entries()){
  const feature=Y.CAMPUS.features.find(x=>x.properties.id===compoundOf(f));
  assert.equal(f.owner,feature.properties.pickId);
  for(const [before,after] of [[fields[i].y,f.y],[fields[i].shadowY,f.shadowY],[fields[i].bound[1],f.bound[1]]]){
   assert(Math.abs(after-before-levels.get(f.owner))<1e-9);
  }
 }
});
test('all seven seeded matches advance for two simulated minutes with finite balls and athletes',()=>{
 const{Y}=setup(),games=Y.WusiMatches340.createGames();assert.equal(games.length,7);assert.equal(games.reduce((n,g)=>n+g.people.length,0),87);
 for(let i=0;i<5400;i++)for(const g of games){g.update(1/45);if(i%90===0){for(const p of g.people)for(const k of ['u','v','vu','vv','h','jumpH','jumpV'])assert(Number.isFinite(p[k]),g.F.id+' player '+k);for(const k of ['u','v','h','vu','vv','vh'])assert(Number.isFinite(g.ball[k]),g.F.id+' ball '+k);}}
 for(const g of games){assert(g.t>119.9);assert(Object.values(g.events).some(x=>x>0),g.F.id+' must progress beyond its initial formation');}
});
test('complete athlete meshes fit capacities; switches pause and hide matches; recovery reuses simulation',()=>{
 const{Y}=setup(),{e}=engine(),state={people:true},matches=new Y.WusiMatches340.Matches(e,{},state);Y.M.sphereVisible=()=>true;
 const add=matches.add;matches.add=function(key,...args){assert(this.meshes.get(key).count<this.meshes.get(key).cap,'Every ball and goal part must fit');return add.call(this,key,...args);};
 matches.setMotion(1,true);matches.prepare(identity,identity,state);assert.equal(matches.mask,127);assert(matches.games.every(g=>g.t>0&&g.t<=.160001));finiteUsed(matches);
 const paused=matches.games.map(g=>g.t);matches.setMotion(.1,false);matches.prepare(identity,identity,state);assert.deepEqual(matches.games.map(g=>g.t),paused);
 const builds=matches.metrics.poseBuilds;matches.setMotion(.1,true);matches.prepare(identity,identity,{...state,people:false});assert.equal(matches.mask,0);assert.equal(matches.metrics.poseBuilds,builds);assert.deepEqual(matches.games.map(g=>g.t),paused);
 matches.setMotion(.1,true);matches.prepare(identity,identity,{...state,isolate:55});assert.equal(matches.mask,0);assert.deepEqual(matches.games.map(g=>g.t),paused);
 assert(!Object.keys(state).includes('wusiMatches340'));assert.deepEqual(structuredClone(state),{people:true});
 const restored=new Y.WusiMatches340.Matches(e,{},state);assert.equal(restored.games,matches.games);restored.dispose();restored.dispose();matches.dispose();
});
test('offscreen courts pause independently and a reflected court resumes from its last tick',()=>{
 const {Y}=setup(),{e}=engine(),state={people:true},matches=new Y.WusiMatches340.Matches(e,{},state);
 const [one,two]=matches.games;
 // The second call per hidden court checks the reflection frustum.
 Y.M.sphereVisible=(planes,centre)=>planes===matches.refPlanes&&centre===two.F.bound;
 matches.setMotion(.10,true);matches.prepare(identity,identity,state);
 assert.equal(matches.mask,2);assert.equal(one.t,0);assert(Math.abs(two.t-.10)<1e-6);
 Y.M.sphereVisible=()=>false;
 matches.setMotion(.14,true);matches.prepare(identity,identity,state);
 assert.equal(matches.mask,0);assert(Math.abs(two.t-.10)<1e-6);
 Y.M.sphereVisible=(planes,centre)=>planes===matches.mainPlanes&&centre===two.F.bound;
 matches.setMotion(.05,true);matches.prepare(identity,identity,state);
 assert.equal(one.t,0);assert(Math.abs(two.t-.15)<1e-6);
 matches.dispose();
});
test('current pedestrian API hosts matches and releases every owned buffer and VAO exactly once',()=>{
 const{Y,warnings,draws,skinDisposals,createdSkins}=setup(),q=engine(),state={people:true};Y.M.sphereVisible=()=>true;
 const walkers=Y.Pedestrians46.create(q.e,{},state);assert.equal(walkers.metrics.people,7);assert.equal(walkers.matches.metrics.people,87);assert.equal(warnings.length,0);
 walkers.setMotion(.02,true);walkers.prepare(identity,identity,state);finiteUsed(walkers.matches);walkers.matches.draw(identity,[300,50,600],0);walkers.matches.draw(identity,[300,50,600],3);
 assert.equal(q.buffers.size,6,'Only the ball and goal use native prop buffers');assert(q.vaos.size>=2);
 assert.deepEqual(draws.map(d=>d.pass),[0,3]);assert(draws.every(d=>d.mask===127&&d.actors===walkers.matches.actors));assert.equal(draws[0].version,draws[1].version);
 assert.equal(skinDisposals.size,0);assert(walkers.matches.metrics.uploadedBytes>0);assert.equal(walkers.matches.metrics.uploads,1,'Main/reflection reuse the same upload');
 walkers.dispose();walkers.dispose();assert.equal(q.deletedBuffers.size,q.buffers.size);assert.equal(q.deletedVaos.size,q.vaos.size);assert.equal(q.programDeletes.length,0,'Shared engine program remains owned by the engine');assert(walkers.matches.disposed);assert.equal(walkers.matches.meshes.size,0);assert.deepEqual(skinDisposals,createdSkins);
});
test('ball coordinates invert scaled leaning bodies and both holding palms meet the actual ball',()=>{
 const{Y}=setup(),{e}=engine(),matches=new Y.WusiMatches340.Matches(e,{},{});
 for(const g of matches.games){const p=g.F.sport==='football'?g.gk(0):g.ball.owner;g.ball.owner=p;assert(p,'Initial paused pose has a holder');
  for(const scale of [.9,1,1.1])for(const heading of [-2.4,.2,2.7]){
   p.scale=scale;p.h=heading;p.speed=5;p.act=null;p.jumpH=.12;p.handT='hold';
   if(g.F.sport==='basketball')g.hold(p,'hold');else if(g.F.sport==='volleyball')g.holdBall(p);else{g.ball.u=p.u+Math.cos(p.h)*.32*scale;g.ball.v=p.v+Math.sin(p.h)*.32*scale;g.ball.h=scale+p.jumpH;}
   for(const m of matches.meshes.values())m.count=0;matches.pose(p,g);
   const loc=matches.toBody(p,g.ball),back=matches.at(p,...loc,{}),ball=g.F.toW(g.ball.u,g.ball.v);
   assert(Math.hypot(back.x-ball[0],back.y-g.F.y-g.ball.h,back.z-ball[1])<1e-9,'Exact scale/shear inverse');
   for(const hand of p.hand){const distance=Math.hypot(hand.x-ball[0],hand.y-.02*scale-g.F.y-g.ball.h,hand.z-ball[1]);assert(Math.abs(distance-g.ball.r-.035*scale)<1e-8,'Palm touches sphere with model-sized contact allowance');}
  }
 }
});
test('dribble returns to the moving hand at its apex and releases toward the floor without overstretching',()=>{
 const{Y}=setup(),{e}=engine(),matches=new Y.WusiMatches340.Matches(e,{},{}),g=matches.games.find(g=>g.F.sport==='basketball'),p=g.team(g.off)[0];g.ball.owner=p;p.act=null;p.h=.7;p.u=2;p.v=1;p.speed=0;p.jumpH=0;
 for(const scale of [.9,1,1.1])for(const phase of [0,.25,.5,.75]){
  p.scale=scale;g.t=(phase-p.role*.27+2)/2.05;g.dribble(p);for(const m of matches.meshes.values())m.count=0;matches.pose(p,g);
  const hand=p.hand[1],shoulder=p.sh[1];assert(Math.hypot(hand.x-shoulder.x,hand.y-shoulder.y,hand.z-shoulder.z)<=.53*scale+.001,'No floor-reaching arm extension');
  assert(g.ball.h>=g.ball.r-1e-9,'Ball stays above the playing surface');
  if(phase===0){const b=g.F.toW(g.ball.u,g.ball.v);assert(Math.abs(Math.hypot(hand.x-b[0],hand.y-.02*scale-g.F.y-g.ball.h,hand.z-b[1])-g.ball.r-.035*scale)<1e-8);}
 }
});
test('owned held balls attach after movement and separation, including paused initial poses',()=>{
 const{Y}=setup(),games=Y.WusiMatches340.createGames();let checks=0;
 for(let i=0;i<450;i++)for(const g of games){g.update(1/45);const p=g.ball.owner;if(!p)continue;
  if(g.F.sport==='basketball'&&['hold','dribble'].includes(p.handT)){
   const expected=p.handT==='hold'?[.36*p.scale,0]:[.34*p.scale,.27*p.scale],f=g.F.dirW(Math.cos(p.h),Math.sin(p.h)),r=[f[1],-f[0]],a=g.F.toW(p.u,p.v),b=g.F.toW(g.ball.u,g.ball.v);
   assert(Math.hypot(b[0]-a[0]-f[0]*expected[0]-r[0]*expected[1],b[1]-a[1]-f[1]*expected[0]-r[1]*expected[1])<1e-9);checks++;
  }else if(g.F.sport==='volleyball'&&g.state==='pre'){assert(Math.abs(g.ball.h-1.05*p.scale-p.jumpH)<1e-9);checks++;}
 }
 assert(checks>50);
});

test('every active player and the referee supply live skin targets, match kit and court shadow planes',()=>{
 const {Y,draws}=setup(),{e}=engine(),matches=new Y.WusiMatches340.Matches(e,{},{people:true});
 Y.M.sphereVisible=()=>true;matches.setMotion(.1,true);matches.prepare(identity,identity);
 matches.draw(identity,[300,50,600],0);
 const actors=draws[0].actors;assert.equal(actors.length,87);assert.equal(new Set(actors).size,87);
 assert.deepEqual(new Set(Array.from(actors,p=>p.model)),new Set(['athlete','classmate']));
 assert.equal(actors.filter(p=>p.role==='REF'&&!p.number).length,1);
 for(const p of actors){
  const g=matches.games[p.ri];assert(g.people.includes(p));assert.strictEqual(p.clip,g.F.clip);assert.equal(p.plane,g.F.shadowY);
  for(const key of ['shirt','shorts','socks','shoe','num'])assert.equal(p.kit[key].length,3);
  for(const joint of ['hip','knee','foot','sh','el','hand'])for(const q of p[joint]){
   assert([q.x,q.y,q.z].every(Number.isFinite));assert(Math.hypot(q.x-p.root.x,q.z-p.root.z)<1.5);
  }
 }
 for(const mesh of matches.meshes.values())for(const [i,r] of mesh.ranges.entries()){
  for(let n=r.start;n<r.start+r.count;n++)assert(Math.abs(mesh.data[n*28+26]-matches.games[i].F.shadowY)<1e-5);
 }
 // The reflected ball can be occluded even when a raised arm remains visible.
 e.activeWaterMask={};e.reflectedActorVisible=()=>false;
 matches.draw(identity,[300,50,600],3);assert.equal(draws.at(-1).mask,127);
 matches.gameCrowd=true;matches.draw(identity,[300,50,600],0);
 assert.equal(draws.length,2,'An external game skin provider receives targets without duplicate bodies');
});

test('skinned fingertips reach the ball surface and shoe soles meet the court at rest',()=>{
 const {ctx,Y}=setup(),{e}=engine();
 ctx.atob=atob;ctx.window=ctx;
 for(const file of ['campus-actor-meshes.js','campus-actor-renderer.js']){
  vm.runInContext(fs.readFileSync(path.join(app,'src',file),'utf8'),ctx,{filename:file});
 }
 const matches=new Y.WusiMatches340.Matches(e,{},{}),game=matches.games[1],player=game.team(game.off)[0];
 const renderer=Y.CampusActorRenderer.create(e);let version=0;
 function posedVertex(mesh,rows,i){
  const result=[0,0,0],v=i*3;
  for(let j=0;j<4;j++){
   const weight=mesh.weights[i*4+j]/255;
   if(!weight)continue;
   const start=mesh.joints[i*4+j]*12;
   for(let axis=0;axis<3;axis++){
    const k=start+axis*4;result[axis]+=weight*(rows[k]*mesh.positions[v]+rows[k+1]*mesh.positions[v+1]+rows[k+2]*mesh.positions[v+2]+rows[k+3]);
   }
  }
  return result;
 }
 for(const model of ['athlete','classmate'])for(const scale of [.9,1.1])for(const mode of ['hold','dribble']){
  player.model=model;player.scale=scale;player.h=.73;player.speed=0;player.jumpH=0;player.act=null;game.ball.owner=player;
  if(mode==='hold')game.hold(player,'hold');else{game.t=(2-player.role*.27)/2.05;game.dribble(player);}
  matches.pose(player,game);
  const {mesh,rows}=renderer.pose(player,++version),ball=game.F.toW(game.ball.u,game.ball.v),by=game.F.y+game.ball.h;
  const gaps=[Infinity,Infinity],sole=[Infinity,Infinity];
  for(let i=0;i<mesh.positions.length/3;i++){
   const x=mesh.positions[i*3],y=mesh.positions[i*3+1],side=x<0?0:1;
   const isHand=Math.abs(x)>Math.abs(mesh.bind[5+5*side].to[0])-.018;
   if(y>.05&&!isHand)continue;
   const world=posedVertex(mesh,rows,i);
   if(isHand)gaps[side]=Math.min(gaps[side],Math.hypot(world[0]-ball[0],world[1]-by,world[2]-ball[1])-game.ball.r);
   if(y<.05)sole[side]=Math.min(sole[side],world[1]-game.F.y);
  }
  for(const gap of mode==='hold'?gaps:[gaps[1]])assert(Math.abs(gap)<.008,model+' '+mode+' fingertip gap '+gap);
  for(const y of sole)assert(Math.abs(y)<.001,model+' standing shoe sole '+y);
 }
 renderer.dispose();matches.dispose();
});
