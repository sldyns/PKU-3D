'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(app,p),'utf8');
const c=vm.createContext({YY:{},atob,Float32Array,performance});
for(const name of ['data','math','geometry','models','footprints','network','architecture-adapter','architecture-v30','landscape-v42','campus-terrain','walk-network','campus-arrivals'])vm.runInContext(read('src/'+name+'.js'),c);
const appCode=read('src/app-v29.js');vm.runInContext(appCode.slice(0,appCode.indexOf('/* Time-based orbit transitions')),c);
const Y=c.YY,T=Y.CampusTerrain,road=Y.CAMPUS.features.find(f=>f.properties.pickId===330),museum=Y.CAMPUS.features.find(f=>f.properties.pickId===106);
const [a,b]=road.geometry.coordinates,source=road.properties.id;
const graph={nodes:[{id:0,p:a,links:[{edge:0,to:1}]},{id:1,p:b,links:[{edge:0,to:0}]}],edges:[{id:0,a:0,b:1,source,w:2,points:[a,b]}]},campus={network:graph};
T.configure(JSON.parse(read('data/campus-relief.json')));
const packet='assets/runtime-v46/scene/relief-walkways.json',make=()=>Y.WalkNetwork.createWalker(Y.CAMPUS,campus);
const point=(u,z)=>[-357.550018+.677645683*u+.025399778*z,-244.334274-.014605567*u+1.17845821*z];
const wrap=(w,to)=>{
 const [x,z]=w.position,d=Math.hypot(to[0]-x,to[1]-z),n=Math.ceil(d/.025),y=[];
 w.yaw=Math.atan2(to[0]-x,z-to[1]);
 for(let i=0;i<n;i++){w.move(1,0,d/n/2.1);y.push(w.supportHeight());}
 return {y,gap:Math.hypot(w.position[0]-to[0],w.position[1]-to[1])};
};
test('the museum arrival uses the registered southern footway and both camera poses stand on it',()=>{
 for(const aspect of [.46,1.7]){
  const q=Y.CampusArrivals.approach(campus,106,aspect);
  assert(Y.Footprints.distSegment(q.p,a,b)<.002);
  assert(Math.abs(q.yaw-Math.atan2(-357.55-q.p[0],q.p[1]+244.33))<.002);
 }
});
test('walk the five native south treads from the mapped footway and back; the inner glass and side walls stop the capsule',{skip:!fs.existsSync(path.join(app,packet))},()=>{
 T.registerDecks(JSON.parse(read(packet)));assert(T.hasCourt(106));
 const origin=Y.CampusArrivals.approach(campus,106).p,levels=[1.077369,1.294739,1.512109,1.729479,1.946849];
 const riseProfile=trace=>{for(const expected of levels)assert(trace.some(h=>Math.abs(h-expected)<.002),'walking height '+expected);};
 for(const side of [-2.1,0,2.1]){
  const w=make();assert(w.enterNearby(origin));assert(wrap(w,b).gap<.001);
  assert(Math.abs(w.supportHeight()-.980241)<.002);assert(wrap(w,point(side,4.13)).gap<.001);
  const landing=point(side,1.61);
  assert(Y.Footprints.inside(landing,museum.geometry));
  const up=wrap(w,landing);assert(up.gap<.001);riseProfile(up.y);
  if(!side){
   const door=wrap(w,point(0,-1.45));assert(door.gap>.65&&door.gap<1.1);
   assert(wrap(w,landing).gap<.001);
   const cheek=wrap(w,point(5.3,1.61));assert(cheek.gap>1);
   assert(wrap(w,landing).gap<.001);
  }
  const down=wrap(w,point(side,4.13));assert(down.gap<.001);riseProfile(down.y);
  assert(wrap(w,b).gap<.001);assert(wrap(w,origin).gap<.001);
 }
 assert.equal(T.courtFloor(106,...point(0,-2.3)),null);
 assert(!make().allowed(point(0,-2.3)));
});
