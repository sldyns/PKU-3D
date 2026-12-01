const {test}=require('node:test');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=path.resolve(__dirname,'..'),scope=vm.createContext({YY:{},Float32Array,atob});
for(const f of ['data','math','geometry','models','footprints','architecture-v30','landscape-v42','campus-terrain','island-entry-steps']){
 const file=path.join(app,'src',f+'.js');
 vm.runInContext(fs.readFileSync(file,'utf8'),scope,{filename:file});
}
const Y=scope.YY,T=Y.CampusTerrain,E=Y.IslandEntrySteps;
T.configure(JSON.parse(fs.readFileSync(path.join(app,'data/campus-relief.json'))));
test('bridge-head ascent has a continuous walking surface, a main flight and two separated low thresholds',()=>{
 const faces=[],materials=new Set(),datum=T.objectHeight(849,-80.783,-190.757);
 E.emit({add(key,g,m,col,p){
  materials.add(key);assert.equal(p[1],key.endsWith('forecourt')?0:849);
  const fitted=E.graded(key,g,T.objectHeight),v=fitted?.v||g.v;
  for(let i=0;i<v.length;i+=24){
   const tri=[0,8,16].map(j=>[v[i+j],v[i+j+1]+(fitted?0:datum),v[i+j+2]]);
   const [a,b,c]=tri,n=Y.M.cross(Y.M.sub(b,a),Y.M.sub(c,a));
   if(n[1]>.25*Math.hypot(...n))faces.push(...tri.flat());
  }
 }});
 faces.crossingEnd=0;T.registerDecks(faces);
 assert.ok(materials.has('site-walk-island-entry-shoulders'));
 const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
 const centre=s=>.18+1.61*smooth((s-6.5)/4)-2.58*smooth((s-15)/5.8)+.93*smooth((s-22.1)/4.8);
 for(const offset of [-.50,0,.50]){
  let last=datum+.92;const risers=[];
  for(let s=8.215;s<27.67;s+=.025){
   const x=-80.783+centre(s)+offset,z=-190.757+s;
   const y=T.walkFloor(x,z);
   assert.notEqual(y,null,'missing paving at '+s);assert.equal(T.walkFloor(x,z,true),null);
   if(last!==null){
    assert.ok(y-last<.205,'excessive upward step at '+s);
    if(y-last>.09)risers.push([s,y-last]);
   }
   last=y;
  }
  assert.equal(risers.length,17);
  assert.ok(risers.slice(0,15).every(p=>p[1]>.16&&p[1]<.20));
  assert.ok(risers[15][0]-risers[14][0]>3);
  assert.ok(risers[16][0]-risers[15][0]>3);
 }
});
test('bedding only lowers island soil and retains the two trunk bases and fitted monument footing',()=>{
 const sites=[[-81,-179],[-82.43494,-163.55843],[-79.17788,-168.71689]];
 for(const [x,z] of sites){
  const v=new Float32Array([x,4.7,z,0,1,0,.25,-16]);const old=v.slice();
  E.fitSoil(v);assert.deepEqual(v,old);
 }
 const v=new Float32Array([-79,4.5,-175.5,0,1,0,.25,-16]),old=v.slice();
 E.fitSoil(v);assert.ok(v[1]<old[1]);assert.equal(v[0],old[0]);assert.equal(v[2],old[2]);
 assert.equal(v[6],old[6]);assert.equal(v[7],old[7]);assert.ok(Math.abs(Math.hypot(...v.slice(3,6))-1)<.00001);
});

test('the stones and their walkable crowns clear the entire two-metre eastern rim path',()=>{
 const junction=[-80.664,-184.673],end=[-63.60,-172.37];
 const road=Y.CAMPUS.features.find(f=>f.geometry.type==='LineString'&&f.geometry.coordinates.some((p,i,a)=>
  i>0&&[junction,end].every(q=>[a[i-1],p].some(v=>Math.hypot(q[0]-v[0],q[1]-v[1])<.001))));
 assert.ok(road);assert.equal(road.properties.width,2);
 const dx=end[0]-junction[0],dz=end[1]-junction[1],len=Math.hypot(dx,dz);
 const walls=[],caps=[];let triangles=0;
 E.emit({add(key,g){
  if(!key.startsWith('site-island-outcrop-entry-'))return;
  for(let i=0;i<g.v.length;i+=24){
   const p=[0,8,16].map(j=>[g.v[i+j],g.v[i+j+1]-1.13,g.v[i+j+2]]);
   for(const [x,,z] of p){
    const d=(dx*(z-junction[1])-dz*(x-junction[0]))/len;
    assert.ok(d>=road.properties.width/2+.0199,'island rock extends into the mapped path');
   }
   walls.push(...p.flat());triangles++;
   const n=Y.M.cross(Y.M.sub(p[1],p[0]),Y.M.sub(p[2],p[0]));
   if(n[1]>.25*Math.hypot(...n))caps.push(...p.flat());
  }
 }});
 assert.ok(triangles>0);caps.crossingEnd=0;caps.obstacles=walls;T.registerDecks(caps);
 for(const offset of [-.70,-.45,0,.45,.70])for(let i=0;i<=132;i++){
  const x=junction[0]+dx*i/132-dz*offset/len,z=junction[1]+dz*i/132+dx*offset/len;
  assert.equal(T.walkFloor(x,z),null,'rock crown over walking line');
  assert.equal(T.wallHits(x,z,.02,1.47,.22),false,'rock obstructs the pedestrian capsule');
 }
});
