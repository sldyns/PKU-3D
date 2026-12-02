'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),read=file=>fs.readFileSync(path.join(app,file),'utf8');
const dir='assets/runtime-v46/scene/',skip=!fs.existsSync(path.join(app,dir+'relief-walkways.json'));
test('Nongyuan north route joins the nearer road end and walks both ways on five treads to the ground-floor glass',{skip},()=>{
 const env=vm.createContext({YY:{},performance,Float32Array,atob});
 for(const file of ['data','math','geometry','models','footprints','network','architecture-adapter','architecture-v30','districts-v37','landscape-v42','campus-terrain','walk-route-search','walk-network','nongyuan-north-arrival'])
  vm.runInContext(read('src/'+file+'.js'),env,{filename:file});
 const shell=read('src/app-v29.js');vm.runInContext(shell.slice(0,shell.indexOf('/* Time-based orbit transitions')),env);
 const Y=env.YY,t=Y.CampusTerrain,arrival=Y.NongyuanNorthArrival,campus=JSON.parse(read(dir+'relief-effective.json')).campus;
 t.configure(JSON.parse(read('data/campus-relief.json')));t.registerDecks(JSON.parse(read(dir+'relief-walkways.json')));
 const datum=t.objectHeight(133,168.451,458.596),w=Y.WalkNetwork.createWalker(Y.CAMPUS,campus);
 const frame=Y.M.transform([184.545,0,497.6675],[1,1,1],.0467);
 const at=(u,v)=>{const p=Y.M.apply(frame,[u,0,v,1]);return [p[0],p[2]];};
 // Start on the surfaced lane, walk across the fitted forecourt, and
 // finish on the bottom apron before the first photographed stair riser.
 for(const u of [-20,-17,-14.25,-11.5,-8]){
  const start=at(u,-68),trace=[start];assert(w.enterNearby(start));
  for(let v=-67.945;v<=-52;v+=.055){
   const p=at(u,v),old=w.supportHeight();
   assert(w.tryStep(p),'open hardstanding at '+u+','+v);
   assert(Math.abs(w.supportHeight()-old)<.006,'continuous grade from the road to the apron');
   if(v> -65&&v< -53.60){
    const foot=t.walkFloor(...p);
    assert(foot!=null&&Math.abs(foot-w.supportHeight())<.001,'shoes rest on the drawn paving');
   }
   trace.push(p);
  }
  assert(Math.abs(w.supportHeight()-datum-.12)<.001);
  for(const p of trace.slice(0,-1).reverse())assert(w.tryStep(p),'descend onto the lane again');
 }
 const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 const edge=campus.network.edges.find(e=>e.source==='way/240825552'&&e.points.some(p=>dist(p,[217.848,428.16])<.01));
 for(const [i,start] of edge.points.entries()){
  const route=arrival.plan(campus,start),goal=route.points.at(-1);
  assert.equal(route.arrivalOverlay,[9133,9134][i]);assert.equal(route.arrivalKind,'porch');assert.equal(route.nongyuanApproachStart,0);
  assert(Math.abs(dist(goal,[168.4535,458.5961])-.55)<.005);
  const lines=route.points,visited=[lines[0]],levels=new Set();
  assert(w.enterNearby(start));assert(dist(w.position,start)<.001);
  for(let k=1;k<lines.length;k++){
   const a=lines[k-1],b=lines[k],n=Math.ceil(dist(a,b)/.055);
   for(let j=1;j<=n;j++){
    const p=a.map((v,l)=>v+j/n*(b[l]-v));assert(w.tryStep(p),'road, forecourt, tread or porch '+p);
    const h=w.supportHeight(),floor=arrival.floor(...p,t);
    if(floor!=null){assert(Math.abs(floor-h)<.001,'playback stays below the second storey');levels.add(Math.round((floor-datum)*1000));}
    visited.push(p);
   }
  }
  for(const mm of [261,402,543,684,825])assert(levels.has(mm),'actual tread height '+mm);
  assert(Math.abs(w.supportHeight()-datum-.825)<.001);
  for(const p of visited.slice(0,-1).reverse())assert(w.tryStep(p),'return to road');
  for(const remaining of [1.2,.4,0]){
   const station=route.length-remaining,p=Y.Network.sample(route.points,station).point;
   const seeker=Y.WalkNetwork.createWalker(Y.CAMPUS,campus);
   assert(seeker.enter(p)&&seeker.follow(route,station));
   assert(Math.abs(seeker.supportFloor()-arrival.floor(...p,t))<.001,'a fresh seek stays on the first floor');
  }
  const guide=arrival.guide('route-'+route.arrivalOverlay,t).v;
  const heights=new Set();for(let j=1;j<guide.length;j+=8)heights.add(Math.round(1000*(guide[j]-datum-.026)));
  for(const mm of [261,402,543,684,825])assert(heights.has(mm),'highlight uses the drawn tread');
 }
 const masking={...campus,walkAccess:[edge.id*4+3]};
 assert.equal(arrival.plan(masking,edge.points[0]).arrivalOverlay,undefined);
 assert.equal(arrival.guide('route-288',t),null);
});
