'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const packet='assets/runtime-v46/scene/relief-walkways.json';

test('Jiayuan north flights meet their raised porch and closed roadside railing',{skip:!fs.existsSync(path.join(root,packet))},()=>{
 const env=vm.createContext({YY:{},performance,Float32Array,atob});
 for(const name of ['data','math','geometry','models','footprints','network','architecture-adapter','architecture-v30','landscape-v42','campus-terrain','walk-network','jiayuan-north-terrace','water392-road316'])
  vm.runInContext(read('src/'+name+'.js'),env,{filename:name});
 const shell=read('src/app-v29.js');
 vm.runInContext(shell.slice(0,shell.indexOf('/* Time-based orbit transitions')),env);
 const Y=env.YY,t=Y.CampusTerrain,p=Y.JiayuanNorthTerrace.point;
 t.configure(JSON.parse(read('data/campus-relief.json')));t.registerDecks(JSON.parse(read(packet)));
 const datum=t.objectHeight(181,...p(0,0)),top=datum+2.20;
 const campus={network:{nodes:[{},{}],edges:[{a:0,b:1,points:[p(-2,-7),p(70,-7)],w:4}]},fenceRuns:[],trees:[]};
 const walker=Y.WalkNetwork.createWalker(Y.CAMPUS,campus);
 const routes=[
  [[0,-7.3],[0,0],[31.4,0],[31.4,5.10]],
  [[9.9,-7.2],[9.9,-3.60],[16,-3.60],[16,0],[31.4,0],[31.4,5.10]],
  [[77.35,1.8],[77.35,-1.88],[76.40,-1.88],[72.34,0],[70.78,0],[31.4,0],[31.4,5.10]],
  [[70.78,-7.7],[70.78,0],[31.4,0],[31.4,5.10]]
 ];
 for(const route of routes){
  const start=p(...route[0]);assert(walker.enterNearby(start));
  assert(Math.hypot(...walker.position.map((v,i)=>v-start[i]))<.01);
  const visited=[start];
  for(let i=1;i<route.length;i++){
   const a=route[i-1],b=route[i],count=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.065);
   for(let j=1;j<=count;j++){
    const point=p(...a.map((v,k)=>v+(b[k]-v)*j/count));
    assert(walker.tryStep(point),'can move from '+a+' to '+b);
    visited.push(point);
   }
  }
  assert(Math.abs(walker.supportHeight()-top)<.002);
  assert(!walker.tryStep(p(31.4,5.48)),'door stops the visitor');
  for(const q of visited.slice(0,-1).reverse())assert(walker.tryStep(q),'can retrace the same route');
 }
 for(const [count,x,z,du,dv,shelf] of [[15,0,-4.55,0,3.43,.47],[13,10.85,-3.60,4.20,0,0],[13,70.78,-4.90,0,3.78,0],[13,76.40,-1.88,-4.06,1.88,0]]){
  const length=du?Math.abs(du):dv,going=(length-shelf)/count;
  for(let i=0;i<count;i++){
   const fraction=((i+.5)*going+(i>=Math.ceil(count/2)?shelf:0))/length;
   const pt=p(x+fraction*du,z+fraction*dv),floor=t.walkFloor(...pt),toe=x===10.85?-.075:0;
   assert(floor!=null&&Math.abs(floor-(datum+toe+(2.2-toe)*(i+1)/count))<.002,'baked tread '+[count,x,i]);
  }
 }
 for(const u of [20.593,29.236,46.522,55.166]){
  assert(t.wallHits(...p(u,2.10),top+.20,top+.77,.14),'column foot is solid');
  assert(t.wallHits(...p(u,5.67),top+.22,top+.85,.22),'rear wall closes between bays');
 }
 const edge=p(26,-1.12);
 assert(t.wallHits(...edge,top+.25,top+.70,.12),'balustrade closes the terrace');
 assert(t.wallHits(...edge,datum+.25,datum+.9,.12),'retaining wall closes it from below');
 assert(!t.wallHits(...p(16,-3.60),top+.25,top+.70,.12),'side flight can turn onto its rectangular landing');
 for(const v of [-.90,-.45,0,.50,1,1.60,2.10,2.70]){
  assert(t.wallHits(...p(-2.48,v),top+.25,top+.80,.12),'west return guards the service-side drop');
  assert(!t.wallHits(...p(-1.85,v),top+.25,top+.80,.12),'paved side of the west landing stays clear');
 }
 for(const u of [-1.29,0,1.29]){
  for(let i=0;i<15;i++){
   const v=-4.55+(i+.5)*(3.43-.47)/15+(i>=8?.47:0);
   for(const offset of [-.03,0,.03]){
    const stone=t.walkFloor(...p(u+offset,v));
    assert(stone!=null&&Math.abs(stone-datum-2.20*(i+1)/15)<.002,'stone and flush joint support the same tread');
   }
  }
 }
 // The east lane and the cross street must stay connected when the middle
 // stair nodes move to their photographed locations. Exercise the real
 // network in both directions, including the streets beside the stair feet.
 const built=JSON.parse(read('assets/runtime-v46/scene/relief-effective.json')).campus;
 const graph=Y.WalkNetwork.walkingGraph(built.network);
 const visitor=Y.WalkNetwork.createWalker(Y.CAMPUS,built);
 const lanes=graph.edges.filter(e=>Y.JiayuanNorthTerrace.walkWays.has(e.source)||
  e.source==='way/240825533'&&e.points.some(([x,z])=>x>-232&&x<-152&&z>498&&z<507));
 assert(lanes.length>=15);
 for(const e of lanes){
  for(const reverse of [false,true]){
   const points=reverse?e.points.slice().reverse():e.points;
   const route={points,length:e.length};
   const entry=points[0];visitor.position=entry;visitor.supportPoint=null;
   assert(visitor.allowed(entry),'street or landing at '+e.id);
   for(let n=1,steps=Math.ceil(e.length/.10);n<=steps;n++){
    const before=visitor.supportFloor();
    assert(visitor.follow(route,e.length*n/steps,.05),'guide stalls on '+e.id+' reverse='+reverse);
    assert(Math.abs(visitor.supportFloor()-before)<.22,'unexpected step on '+e.id);
   }
  }
 }

});

test('photo-fitted stairs replace only their original street-level treads and backing lines',()=>{
 const env=vm.createContext({YY:{},performance,Float32Array,atob});
 for(const name of ['data','math','geometry','models','footprints','architecture-v30','landscape-v42','jiayuan-north-terrace','site-fabric','campus-terrain'])
  vm.runInContext(read('src/'+name+'.js'),env,{filename:name});
 const Y=env.YY,survey=JSON.parse(read('data/site-survey.json')),t=Y.CampusTerrain;
 t.configure(JSON.parse(read('data/campus-relief.json')));Y.SiteFabric.configure(survey,{});
 for(const id of Y.JiayuanNorthTerrace.stairIds){
  const run=survey.stepRuns.findIndex(q=>q[0]===id);assert(run>=0);
  assert.equal(Y.SiteFabric.gradedSteps('site-steps-'+run,t.height),null);
 }
 const ribbon=id=>{
  const foot=Y.CAMPUS.features.find(f=>f.properties.pickId===id);
  return Y.Geo.ribbon(foot.geometry.coordinates,foot.properties.width,.12).v;
 };
 const key='footpaths-pond-ground-cut-6',eastLane=ribbon(620);
 const reference=t.warp(key,{v:eastLane}).v;
 assert(reference.length>0,'the east lane remains outside the new north frontage');
 const joined=eastLane.concat(...Y.JiayuanNorthTerrace.backingIds.map(ribbon));
 assert.deepEqual(t.warp(key,{v:joined}).v,reference,'only the superseded backing stripes disappear');

});

test('the west stair handrail meets its final upright at the landing',()=>{
 const env=vm.createContext({YY:{}});
 for(const name of ['math','geometry','jiayuan-north-terrace'])
  vm.runInContext(read('src/'+name+'.js'),env,{filename:name});
 const peaks=[];
 env.YY.JiayuanNorthTerrace.emit({add(key,g){
  if(key!=='jiayuan181-north-terrace-handrail')return;
  for(const u of [-2.47,2.47]){
   const heights=[];
   for(let i=0;i<g.v.length;i+=8){
    if(Math.abs(g.v[i]-u)<.032&&g.v[i+2]>-1.35&&g.v[i+2]<-1.12)heights.push(g.v[i+1]);
   }
   peaks.push(Math.max(...heights));
  }
 }});
 assert.equal(peaks.length,2);
 for(const h of peaks)assert(h>=3.06&&h<=3.09,'top upright stays inside the 28 mm rail at 2.20 + 0.86 m');
});
