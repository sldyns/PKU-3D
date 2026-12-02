'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(root,p),'utf8');
let buildLocalNetwork;
const env=vm.createContext({YY:{Architecture30:{}},Float32Array,atob,performance});
for(const name of ['data','math','geometry','models','footprints','network','water392-road316','walk-route-search','architecture-adapter','architecture-v30','landscape-v42',
 'visibility','campus-terrain','academic-yard-boundaries','heren-east-entry','south-heren46','south22-visual46','south23-visual46','south24-visual46','humanities-court','walk-network','campus-arrivals']){
 vm.runInContext(read('src/'+name+'.js'),env,{filename:name});
 if(name==='network')buildLocalNetwork=env.YY.Network.build;
}
const visitor=read('src/app-v29.js');
vm.runInContext(visitor.slice(0,visitor.indexOf('/* Time-based orbit transitions')),env);
const Y=env.YY,T=Y.CampusTerrain;
T.configure(JSON.parse(read('data/campus-relief.json')));

test('the two east gates connect six graded flights to their closed doors, leaving the west service passage blocked',()=>{
 const entry=require('../tools/academic-yard-walk.cjs')(Y),floors=[],obstacles=[],courts=new Map();
 const roads=Y.CAMPUS.features.filter(f=>f.properties.kind==='road'&&(
  Y.WalkNetwork.academicEdgeOwner(f.properties.id)||f.properties.id==='way/1158387129'));
 const refinements=new Map();
 const collect=(key,g,rows)=>{
  for(let i=0;i<rows.length;i+=28)rows[i+13]+=T.objectHeight(rows[i+21],rows[i+12],rows[i+14]);
  entry.collect(key,()=>g,rows,(id,t)=>{
   if(!courts.has(id))courts.set(id,[]);
   courts.get(id).push(...t.flat());
  },(_id,t)=>obstacles.push(...t.flat()));
 };
 const add=(key,g,m,colour,props,uv=[0,0,1,1])=>{
  const row=new Float32Array(28);row.set(m);row.set(props,20);
  if(!Y.HerenEastEntry.handles(key))return collect(key,g,row);
  const group=refinements.get(key)||{g,rows:[]};
  row.set(Y.M.color(colour),16);row[19]=1;row.set(uv,24);
  group.rows.push(...row);refinements.set(key,group);
 };
 for(const [id] of Y.WalkNetwork.academicDoors){
  const builder=Object.assign(Object.create(Y.Builder.prototype),{e:{add},cache:{},origin:[0,0,0],rotation:0,id,anim:0,lettering(){}});
  Y.Architecture30.render(builder,Y.CAMPUS.features.find(f=>f.properties.pickId===id));
 }
 for(const [key,{g,rows}] of refinements){
  const data=new Float32Array(rows),fit=Y.HerenEastEntry.fit(key,data,Y.Visibility.prepare(data,g),g);
  collect(key,g,fit?.data||data);
 }
 // The twelve stones and their grass gaps use the same graded meshes the
 // relief baker reads. Register their actual upward triangles as ground.
 for(const key of ['academic-yard-heren-grass','academic-yard-heren-setts']){
  const v=Y.AcademicYardBoundaries.shape(key,T.height).v;
  for(let j=0;j<v.length;j+=24){
   if(v[j+4]>.8)for(const k of [0,8,16])floors.push(v[j+k],v[j+k+1],v[j+k+2]);
  }
 }
 floors.crossingEnd=0;floors.courts=[];floors.obstacles=obstacles;floors.buildingPorches=entry.areas();
 for(const [id,tris] of courts){const start=floors.length/3;floors.push(...tris);floors.courts.push([id,start,floors.length/3]);}
 assert.equal(floors.courts.length,6);T.registerDecks(floors);
 const network=buildLocalNetwork(roads.map(f=>({source:f.properties.id,w:f.properties.width,points:f.geometry.coordinates})));
 const campus={network,walkAccess:[],fenceRuns:Y.AcademicYardBoundaries.barriers},w=Y.WalkNetwork.createWalker({...Y.CAMPUS,features:Y.CAMPUS.features.filter(f=>roads.includes(f)||Y.WalkNetwork.academicDoors.has(f.properties.pickId))},campus);
 const g=Y.WalkNetwork.walkingGraph(network);
 function walk(points){
  w.position=points[0];w.supportPoint=null;
  assert(w.allowed(w.position)&&w.canStand(w.position));
  const heights=new Set();
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.08);
   for(let j=1;j<=n;j++){
    const q=a.map((v,k)=>v+(b[k]-v)*j/n),h=w.supportFloor();
    assert(w.tryStep(q),'blocked at '+q);
    assert(Math.abs(w.supportFloor()-h)<=.20,'abrupt rise at '+q);
    heights.add(w.supportFloor().toFixed(2));
   }
  }
  return heights;
 }
 for(const [id,s] of Y.WalkNetwork.academicDoors){
  const street=id===9||id===10||id===13?[115.42122,595.933]:[121.376,698.407];
  const place=Y.CAMPUS.features.find(f=>f.properties.pickId===id);
  const r=Y.CampusArrivals.has(id)?Y.CampusArrivals.plan(campus,street,id):Y.WalkNetwork.plan(campus,street,place.properties.centre);
  const end=r.points.at(-1),d=Math.hypot(end[0]-s.door[0],end[1]-s.door[1]);
  assert(Math.hypot(...r.points[0].map((v,k)=>v-street[k]))<.001,'east street '+id);
  assert(d>.4&&d<1,'landing '+id);
  assert(walk(r.points).size>=3);assert.equal(w.supportFloor(),T.courtFloor(id,...end));
  assert(walk([...r.points].reverse()).size>=3);
  assert(!w.allowed(s.door)||!w.canStand(s.door),'closed leaf '+id);
  // Building cards use their public centre as an origin. It resolves to the
   // same landing a visitor reaches on arrival.
  const departure=Y.WalkNetwork.plan(campus,place.properties.centre,street);
  assert(Math.hypot(...departure.points[0].map((v,k)=>v-end[k]))<.001);
 }
 const curve=t=>[46.45+6.64*t,634.15*(1-t)**3+3*631.62*(1-t)**2*t+3*630.16*(1-t)*t*t+630.98*t**3];
 const stonePath=[[46.1,634.45],...Array.from({length:12},(_,i)=>curve((i+.5)/12)),[53.10,631.02],
  [55.55,630.975],[57.12,630.883]];
 walk(stonePath);
 for(const [depth,offset] of [[2,.20],[1.40,.293333],[1.05,.386667],[.42,.481]]){
  const p=[57.528-depth*.9983,630.859+depth*.05822];
  assert(Math.abs(w.surface(...p)-T.objectHeight(9,...p)-offset)<.003,'west gallery floor at '+depth);
 }
 assert(!w.allowed([57.58,630.859])||!w.canStand([57.58,630.859]),'closed west door');
 assert(!w.canStand([53.07,629.51])||!w.allowed([53.07,629.51]),'west gallery column');
 assert(!w.allowed([55.2,625]),'gallery outside photographed bay');
 walk(stonePath.slice().reverse());
 const closed=g.edges.find(e=>e.source==='way/1158387129'&&e.points.some(p=>Math.abs(p[1]-726.077)<.001));
 assert(closed);assert(!w.allowed([60.637,726.077]));
});

test('the four Humanities Court approaches reach the photographed exterior doors from their street junctions',()=>{
 for(const number of ['087','091','095','120']){
  vm.runInContext(read('src/building'+number+'-v46.js'),env);
 }
 const entrance=require('../tools/humanities-entrance-walk.cjs')(Y);
 const floors=[],courts=new Map(),walls=[];
 function add(key,geometry,matrix,color,props){
  if(!/^(087|091|095|120)-(base|porch|stair|south|east-central)/.test(key))return;
  const row=new Float32Array(28);row.set(matrix);row.set(props,20);
  const refined=entrance.fitGeometry(key,()=>geometry,row);
  entrance.fitRows(key,row);
  row[13]+=T.objectHeight(row[21],row[12],row[14]);
  entrance.collect(key,()=>refined||geometry,row,(id,tri)=>{
   if(!courts.has(id))courts.set(id,[]);
   courts.get(id).push(...tri.flat());
  },(_id,tri)=>walls.push(...tri.flat()));
 }
 const ids=[296,308,312,397];
 for(const id of ids){
  const b=Object.assign(Object.create(Y.Builder.prototype),{e:{add},cache:{},origin:[0,0,0],rotation:0,id,anim:0,ctx:{save(){},restore(){},fillText(){},fillRect(){},clearRect(){}},lettering(){}});
  Y.Architecture30.render(b,Y.CAMPUS.features.find(f=>f.properties.pickId===id));
 }
 floors.crossingEnd=0;floors.obstacles=walls;floors.courts=[];floors.buildingPorches=entrance.areas();
 for(const [id,tri] of courts){
  const first=floors.length/3;floors.push(...tri);floors.courts.push([id,first,floors.length/3]);
 }
 T.registerDecks(floors);
 const roads=Y.CAMPUS.features.filter(f=>Y.WalkNetwork.humanitiesDoors.has(f.properties.id)||f.properties.id==='way/1151417002');
 const network=buildLocalNetwork(roads.map(f=>({source:f.properties.id,w:f.properties.width,points:f.geometry.coordinates})));
 const campus={network,walkAccess:[]},g=Y.WalkNetwork.walkingGraph(network),walker=Y.WalkNetwork.createWalker({...Y.CAMPUS,features:Y.CAMPUS.features.filter(f=>roads.includes(f)||ids.includes(f.properties.pickId))},campus);
 for(const e of g.edges){
  const s=Y.WalkNetwork.humanitiesDoors.get(e.source);if(!s)continue;
  const goal=s.point(0,s.stop),route=Y.CampusArrivals.plan(campus,e.points[0],s.id);
  assert.deepEqual(Array.from(route.points.at(-1)),Array.from(goal));
  assert.equal(route.arrivalKind,'porch');assert(!route.mapOnly);
  for(const points of [route.points,route.points.slice().reverse()]){
   walker.position=points[0];walker.supportPoint=null;
   assert(walker.allowed(points[0])&&walker.canStand(points[0]));
   for(let i=1;i<points.length;i++){
    const a=points[i-1],b=points[i],count=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.045);
    for(let j=1;j<=count;j++){
     const last=walker.supportFloor(),p=a.map((v,k)=>v+(b[k]-v)*j/count);
     assert(walker.tryStep(p),'blocked at '+s.id+' '+p);
     assert(Math.abs(walker.supportFloor()-last)<.20);
    }
   }
  }
  const door=s.point(0,s.back+.01);
  assert(!walker.allowed(door)||!walker.canStand(door),'closed door '+s.id);
 }
 assert(!walker.allowed([116.935,-474.983]),'unverified north wall of the History wing');
 // Walk the broad stone field off the mapped two-metre centreline, then
 // return along both registered edges. Only the stair flight rises above it.
 const plaza=Y.HumanitiesCourt;
 for(const u of [-3.2,2.05]){
  let last;
  for(let d=1.05;d<23;d+=.13){
   const p=plaza.point(u,d);
   if(!last){walker.position=p;walker.supportPoint=null;assert(walker.allowed(p)&&walker.canStand(p),'plaza start '+u);}
   else assert(walker.tryStep(p),'plaza side '+u+' at '+d);
   assert(Math.abs(walker.supportFloor()-T.height(...p)-.12)<.001);
   last=p;
  }
 }
 for(const [u,d] of [[4.77,7.25],[-6.8,21.45]]){
  const p=plaza.point(u,d);
  assert(walker.surface(...p)<T.height(...p)+.10,'lawn beyond the stone edging');
 }
 const centre=Y.WalkNetwork.humanitiesDoors.get('way/1151417005');
 for(const u of [-2.53,2.53])assert(!walker.canStand(centre.point(u,.10))||!walker.allowed(centre.point(u,.10)),'inclined cheek');
});
