'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),read=p=>fs.readFileSync(path.join(app,p),'utf8');
const ctx=vm.createContext({YY:{},Float32Array,Set,Map});
for(const module of ['data','math','geometry','models','footprints','trees-v46','campus-terrain','ciji-gate','ciji-willow-bank','site-fabric','canopy-branches'])
 vm.runInContext(read('src/'+module+'.js'),ctx,{filename:module});
const Y=ctx.YY,T=Y.CampusTerrain,B=Y.CijiWillowBank,F=Y.Footprints,gate=Y.CijiGate;
const src=JSON.parse(read('data/site-survey.json')),roots=src.willowRoots.filter(r=>B.profiles.has(r[0])),lake=Y.CAMPUS.features.find(f=>f.properties.pickId===252);
Y.CAMPUS.features=[lake];Y.Landscape42={elevation:()=>0};
Y.SiteFabric.configure({roofFactors:[],pavements:[],stepRuns:[],curbs:[],willows:roots.map(r=>r[0]),willowRoots:roots,court:src.court},{});
T.configure(JSON.parse(read('data/campus-relief.json')));
const items=[],entries=roots.map(([id,x,z,height])=>({id,point:[x,z],height}));
Y.SiteFabric.emit({add:(key,g,m,col,meta)=>items.push({key,g,m,col,meta})},entries,[]);
const water=T.objectHeight(252,...lake.properties.centre)+.5,deck=T.objectHeight(1108,...gate.centre)+src.court.surface;
function grade(v,x,z){
 let best=-Infinity;
 for(let i=0;i<v.length;i+=24){
  const ax=v[i],az=v[i+2],ux=v[i+8]-ax,uz=v[i+10]-az,vx=v[i+16]-ax,vz=v[i+18]-az;
  const det=ux*vz-uz*vx;if(Math.abs(det)<1e-10)continue;
  const u=((x-ax)*vz-(z-az)*vx)/det,w=(ux*(z-az)-uz*(x-ax))/det;
  if(u>=-1e-5&&w>=-1e-5&&u+w<=1.00001)best=Math.max(best,v[i+1]+u*(v[i+9]-v[i+1])+w*(v[i+17]-v[i+1]));
 }
 return best;
}
const paved=items.filter(a=>/^site-walk-willow-(paving|flags)$/.test(a.key)).map(a=>T.warp(a.key,a.g).v);
const courtRing=src.court.edge.concat(src.court.rear,[src.court.edge[0]]);
const floor=(x,z)=>Math.max(F.insideRing([x,z],courtRing)?deck:-Infinity,...paved.map(v=>grade(v,x,z)));
test('both gate-side tree bases meet the raised pavement with independently fitted opposite leans',()=>{
 const register=Y.SiteFabric.treesWithForms(entries);
 for(const [i,[id,x,z]] of roots.entries()){
  const profile=B.profiles.get(id),b=items.find(a=>a.meta[1]===id&&a.key.endsWith('-wood'));
  assert.equal(b.m[5],Math.fround(profile.height));assert.deepEqual(Array.from(register[i].point),[x,z]);
  assert.equal(register[i].height,profile.height);assert.equal(Math.abs(b.m[2]),0);
  assert.ok(Math.abs(b.m[13]+T.objectHeight(id,x,z)-floor(x,z))<.012);
  const rows=new Float32Array(28);rows[21]=id;Y.CanopyBranches.appearance(b.key,rows);assert.equal(rows[22],6);
 }
 assert.ok(B.profiles.get(800200).lean[0]<0&&B.profiles.get(800422).lean[0]>0);
});
test('over-water willow shoots approach the water while landward branches leave the walking aisle open at every mesh detail',()=>{
 for(const [id] of roots){
  const b=items.find(a=>a.meta[1]===id&&a.key.endsWith('-light')),m=b.m;
  for(const mesh of [b.g,...b.g.qualityLods]){
   const wet=[],dry=[];for(let i=0;i<mesh.v.length;i+=8){
    const v=mesh.v;if(v[i+7]!==-7)continue;
    const x=m[12]+m[0]*v[i],z=m[14]+m[10]*v[i+2],y=deck+m[5]*v[i+1];
    if(F.inside([x,z],lake.geometry))wet.push(y-water);
    else if(gate.local(x,z)[1]<6.6)dry.push(y-deck);
   }
   assert.ok(wet.length>=4);assert.ok(Math.min(...wet)>.03&&Math.min(...wet)<.65,'water '+id+' '+Math.min(...wet));
   assert.ok(Math.max(...wet)-Math.min(...wet)>1);
   assert.ok(dry.length>=2&&Math.min(...dry)>1.85,'land '+id+' '+Math.min(...dry));
  }
 }
});
test('the lower-detail crowns retain the same photographed bough groups and physical endpoints',()=>{
 for(const [id] of roots){
  const pieces=items.filter(part=>part.meta[1]===id&&part.key.startsWith('site-willow-'));
  const leaf=pieces.find(part=>part.key.endsWith('-light')).g;
  const layers=[leaf,...leaf.qualityLods],ends=layers.map(({v})=>{
   const points=new Set();for(let i=0;i<v.length;i+=8)if(v[i+7]===-7)
    points.add([v[i],v[i+1],v[i+2]].map(n=>Math.round(n*100000)).join(','));
   return points;
  });
  assert.ok(ends[2].size>=32&&ends[2].size<ends[1].size&&ends[1].size<ends[0].size);
  for(const level of [1,2])for(const p of ends[level])assert.ok(ends[0].has(p));
  const budgets=[5708,2496,1730];
  for(let level=0;level<3;level++){
   const faces=pieces.reduce((n,part)=>n+(level?part.g.qualityLods[level-1]:part.g).v.length/24,0);
   assert.ok(faces<=budgets[level],'three reused draws must fit the existing detail budget');
  }
 }
});
test('the water-facing crown keeps a visible lower fringe at all three detail levels',()=>{
 for(const [id] of roots){
  const profile=B.profiles.get(id),leaf=items.find(part=>part.meta[1]===id&&part.key.endsWith('-light')).g;
  for(const mesh of [leaf,...leaf.qualityLods]){
   const v=mesh.v,h=profile.height;let projectedArea=0;
   for(let i=0;i<v.length;i+=24){
    if(v[i+7]>-6.5)continue;
    const p=[0,8,16].map(k=>[v[i+k]*h,v[i+k+1]*h,v[i+k+2]*h]);
    if(p.reduce((sum,[x,,z])=>sum-.165*x-.986*z,0)<=0)continue;
    const cross=Y.M.cross(Y.M.sub(p[1],p[0]),Y.M.sub(p[2],p[0]));
    const area=Math.abs(-.165*cross[0]-.986*cross[2])/2;
    // The curtain mask has strand ends distributed from 72 to 100 percent
    // of its height. Integrate the surviving fraction in the lower 2 metres.
    for(const a of [.1,.3,.5,.7,.9])for(const b of [.13,.36,.62,.87]){
     const c=1-a-b;if(c<0||a*p[0][1]+b*p[1][1]+c*p[2][1]>=2)continue;
     const t=8+a*v[i+7]+b*v[i+15]+c*v[i+23];
     projectedArea+=area*Y.M.clamp((1-t)/.28,0,1)/10;
    }
   }
   assert.ok(projectedArea>(id===800200?12:8),'lower fringe projected area '+id+' '+projectedArea);
  }
 }
});
test('the benches share their detailed meshes and all four iron shoes stand on the registered paving',()=>{
 const frames=items.filter(q=>q.key==='ciji-bench-iron'),slats=items.filter(q=>q.key==='ciji-bench-slats');
 assert.equal(frames.length,4);assert.equal(slats.length,18);assert.ok(frames.every(r=>r.g===frames[0].g));assert.ok(slats.every(r=>r.g===slats[0].g));
 for(const {m,g} of frames){
  assert.ok(g.v.length/8>300);
  for(const z of [-.279,.25]){
   const p=Y.M.apply(m,[0,0,z,1]),base=p[1]+T.objectHeight(1108,p[0],p[2]);
   assert.ok(Math.abs(floor(p[0],p[2])-base)<.012,'foot '+Array.from(p));
  }
 }
 const p=B.approach().p;assert.ok(!F.inside(p,lake.geometry)&&Number.isFinite(floor(...p)));
});
test('the two paved shoulders join both corners of the existing terrace and meet the original shore grade at the ends',()=>{
 for(const p of [src.court.edge[0],src.court.edge.at(-1),...src.court.rear])assert.ok(Math.abs(grade(paved[0],...p)-deck)<.002);
 const gradeData=paved[0];let ties=0;
 for(let i=0;i<gradeData.length;i+=8){
  if(Math.abs(gradeData[i+1]-T.ground(gradeData[i],gradeData[i+2])-.035)<.001)ties++;
 }
 assert.ok(ties>30);assert.ok(gradeData.length/8<1600);
});
test('the soil and old concrete ribbon end behind the retaining face while mapped open water spans the cleared toe',()=>{
 const cut=B.waterCut(),g=new Y.Geo.Geometry(),at=(x,z)=>[x,0,z];
 g.quad(at(-20,-135),at(-20,-75),at(58,-75),at(58,-135));
 const remaining=T.cutFootprint(new Float32Array(g.v),cut);
 for(const strip of cut.cutPolygons)assert.ok(F.area(strip.concat([strip[0]]))>0);
 for(let i=1;i<src.court.edge.length;i++){
  const a=src.court.edge[i-1],b=src.court.edge[i],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz);
  const p=[(a[0]+b[0])/2+.4*dz/l,(a[1]+b[1])/2-.4*dx/l];
  assert.ok(F.inside(p,lake.geometry));assert.equal(grade(remaining,...p),-Infinity);
 }
 assert.equal(grade(remaining,...gate.centre),0);
});
test('the gate terrace follows the east shore around the bend without crossing open water',()=>{
 const east=gate.local(...src.court.edge.at(-1))[0];
 const shore=F.polygons(lake.geometry)[0][0].map(p=>gate.local(...p));
 const coping=items.find(p=>p.key==='site-walk-willow-coping').g.v;
 const points=[];
 for(let i=0;i<coping.length;i+=8)points.push(gate.local(coping[i],coping[i+2]));
 for(const offset of [8,9,10,11,12]){
  const u=east-offset;
  const crossings=shore.slice(1).flatMap((b,i)=>{
   const a=shore[i];
   return (a[0]<=u)===(b[0]<=u)?[]:[a[1]+(b[1]-a[1])*(u-a[0])/(b[0]-a[0])];
  });
  assert.equal(crossings.length,2);
  const near=Math.min(...crossings);
  assert.ok(points.some(([x,z])=>Math.abs(x-u)<.25&&Math.abs(z-near)<4),
   'missing coping at east bank station '+offset);
 }
 for(const key of ['paving','flags','rock','coping']){
  const v=items.find(p=>p.key==='site-walk-willow-'+key).g.v;
  for(let i=0;i<v.length;i+=8)
   assert.ok(gate.local(v[i],v[i+2])[1]<30,key+' extends beyond the shoreline toe');
 }
});
test('the portrait entry keeps the nearest seat and the west trunk in the horizontal field of view',()=>{
 for(const aspect of [.42,390/844,.72]){
  const a=B.approach(aspect),halfFov=Math.atan(aspect*Math.tan(1.05/2));
  assert.ok(Number.isFinite(floor(...a.p))&&!F.inside(a.p,lake.geometry));
  for(const [u,v] of [[15.25,8.65],[17.25,8.65],gate.local(11,-95)]){
   const q=gate.plan(u,v),yaw=Math.atan2(q[0]-a.p[0],a.p[1]-q[1]);
   assert.ok(Math.abs(Math.atan2(Math.sin(yaw-a.yaw),Math.cos(yaw-a.yaw)))<halfFov*.96);
  }
 }
});
