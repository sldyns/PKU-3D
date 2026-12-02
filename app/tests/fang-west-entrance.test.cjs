'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),path=require('node:path'),fs=require('node:fs');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const env=vm.createContext({YY:{},Float32Array,atob,performance});
let build;
for(const name of ['data','math','geometry','models','footprints','network','water392-road316','walk-route-search','architecture-adapter',
 'architecture-v30','landscape-v42','campus-terrain','building040-v46','fang-west-entrance','walk-network']){
 vm.runInContext(read('src/'+name+'.js'),env,{filename:name});
 if(name==='network')build=env.YY.Network.build;
}
const visitor=read('src/app-v29.js');
vm.runInContext(visitor.slice(0,visitor.indexOf('/* Time-based orbit transitions')),env);
const Y=env.YY,T=Y.CampusTerrain,F=Y.FangWestEntrance;
T.configure(JSON.parse(read('data/campus-relief.json')));
const same=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]))<.002;
test('the Wusi Road footway joins Fang Libangqin’s photographed west flight and stops outside the bronze leaves',()=>{
 const way=F.way,survey=way.geometry.coordinates,source=JSON.stringify(survey),building=Y.CAMPUS.features.find(f=>f.properties.id===Y.Building040.id);
 const local=Y.Building040.local(survey[1]);assert(Math.abs(local[1]-35.7)>3.9);
 assert(same(F.point(0,0),Y.Building040.world(4.94,35.7)));
 const site=require('../tools/fang-west-entrance.cjs')(Y),floor=[],walls=[],xyz=[],indices=[];
 const e={add(key,g,m,color,props){
  const row=new Float32Array(28);row.set(m);row.set(props,20);row[13]+=T.objectHeight(props[1],m[12],m[14]);
  site.collect(key,()=>g,row,(id,t)=>{assert.equal(id,135);floor.push(...t.flat());for(const p of t){indices.push(xyz.length/3);xyz.push(...p);}},
   (id,t)=>{assert.equal(id,135);walls.push(...t.flat());});
 }};
 const b=Object.assign(Object.create(Y.Builder.prototype),{e,cache:{},origin:[0,0,0],rotation:0,id:135,anim:0,lettering(){}});
 Y.Building040.render(b,building);
 assert.equal(floor.length,8*9);floor.obstacles=walls;floor.courts=[[135,0,floor.length/3]];floor.crossingEnd=0;floor.buildingPorches=site.areas();T.registerDecks(floor);
 const graph=build([{points:survey,w:way.properties.width,source:F.source}]),campus={network:graph,walkAccess:[]};
 const walk=Y.WalkNetwork.createWalker({...Y.CAMPUS,features:[building,way]},campus),edge=Y.WalkNetwork.walkingGraph(graph).edges[0];
 assert(same(edge.points[0],survey[0])&&same(edge.points.at(-1),F.stop));
 assert(!same(F.paving.at(-1),F.stop));
 assert.equal(JSON.stringify(survey),source);
 function travel(points){
  walk.position=points[0];walk.supportPoint=null;assert(walk.allowed(walk.position)&&walk.canStand(walk.position));
  let maxRise=0;
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.06);
   for(let j=1;j<=n;j++){const p=a.map((v,k)=>v+(b[k]-v)*j/n),h=walk.supportFloor();assert(walk.tryStep(p),'obstructed at '+p);
    maxRise=Math.max(maxRise,Math.abs(walk.supportFloor()-h));}
  }
  assert(maxRise>.1&&maxRise<.2,'max step '+maxRise);
 }
 const route=Y.WalkNetwork.plan(campus,survey[0],building.properties.centre);
 travel(route.points);assert.equal(walk.supportFloor(),T.courtFloor(135,...F.stop));travel(route.points.slice().reverse());
 const datum=T.objectHeight(135,...F.stop);
 for(const [d,h] of [[1.42,.126],[1.02,.252],[.62,.378],[-1.55,.38]])assert(Math.abs(walk.surface(...F.point(0,d))-datum-h)<.001);
 assert(T.wallHits(...F.point(0,-2.055),datum+.7,datum+1.7,.22),'bronze meeting stile is registered');
 for(const p of [F.point(0,-2.07),F.point(3.1,-.02),F.point(6.2,-1.02)])assert(!walk.canStand(p)||!walk.allowed(p),'closed surface '+p);
 const guides=site.guides(graph,{points:xyz,courts:new Map([[135,indices]])});
 assert(guides[0]?.length>18);assert(guides[0].every(Number.isFinite));
 const top=guides[0].filter((v,i)=>i%3===1&&Math.abs(v-datum-.38)<.001);
 assert(top.length>=3,'the route highlight continues onto the finished landing');
});
