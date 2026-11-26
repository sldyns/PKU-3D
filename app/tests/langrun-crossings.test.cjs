const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = process.env.PKU_APP_ROOT || path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const ctx = vm.createContext({YY:{},Float32Array,Set,Map,atob});
for (const file of ['data','math','geometry','models','footprints','architecture-v30','landscape-v42','visibility','campus-terrain','langrun-crossings'])
 vm.runInContext(read('src/'+file+'.js'), ctx, {filename:file});
const Y=ctx.YY,T=Y.CampusTerrain,bridges=Y.LangrunCrossings;
T.configure(JSON.parse(read('data/campus-relief.json')));
const fit = key => T.warp(key, {v:[]}).v;

test('the west bridge has five open bays and four masonry piers on the wet span',()=>{
 const p=bridges.plans.get(710),v=fit('langrun-crossing-710-masonry');
 const ranges=[];
 // Intersect each flush pier face with a horizontal line well above water and
 // below the soffit. Only finite exposed widths contribute to a real pier.
 for(let i=0;i<v.length;i+=24){
  const pts=[0,8,16].map(k=>[...p.local(v[i+k],v[i+k+2]),v[i+k+1]]);
  if(Math.max(...pts.map(q=>q[2]))<=.78||Math.min(...pts.map(q=>q[2]))>.78)continue;
  const ts=pts.map(q=>q[0]);if(Math.max(...ts)-Math.min(...ts)>.02)ranges.push([Math.min(...ts),Math.max(...ts)]);
 }
 ranges.sort((a,b)=>a[0]-b[0]);const spans=[];
 for(const [a,b] of ranges){const last=spans.at(-1);if(last&&a<last[1]+.025)last[1]=Math.max(last[1],b);else spans.push([a,b]);}
 assert.equal(spans.length,6); // Includes the two shore abutments.
 for(const [i,[a,b]] of spans.slice(1,-1).entries()){
  assert.ok(b-a>.85&&b-a<1.32);
  assert.ok(a-spans[i][1]>.95);
 }
 for(const [lo,hi] of spans.slice(1).map(([a],i)=>[spans[i][1],a])){
  const t=(lo+hi)/2;assert.ok(bridges.height(p,t,0,T.height)-.20-.50>.56);
 }
});
test('both banks meet their mapped roads and the southern gate meets two distinct treads',()=>{
 for(const [id,ends] of [[710,[0,1]],[528,[0]],[529,[1]]]){
  const p=bridges.plans.get(id);
  for(const end of ends)for(const s of [-.95,0,.95]){
   const t=p.L*end,[x,,z]=p.point(t,s,0);
   assert.ok(Math.abs(bridges.height(p,t,s,T.height)-T.height(x,z)-.12)<1e-6);
  }
 }
 const p=bridges.plans.get(527),level=d=>bridges.height(p,p.L-d,0,T.height);
 assert.equal(level(.40),T.objectHeight(1120,0,0));
 assert.ok(Math.abs(level(1.25)-level(.72)-.12)<1e-8);
 assert.ok(Math.abs(level(1.75)-level(1.25)-.12)<1e-8);
 assert.equal(level(.8),level(.25));assert.equal(level(1.68),level(1.76));
 assert.ok(bridges.height(p,p.L*.49,0,T.height)>2.13);
 for(const [other,a,b] of [[528,0,1],[529,1,0]]){
  const q=bridges.plans.get(other);
  assert.equal(bridges.height(p,a*p.L,0,T.height),bridges.height(q,b*q.L,0,T.height));
 }
 const top=fit('water3-bridge309-top-527'),shell=fit('water3-bridge309-shell-527');
 for(let k=0;k<top.length;k+=8)assert.ok(top[k+4]>.94);
 const risers=[];
 for(let k=0;k<shell.length;k+=24){
  const loc=[0,8,16].map(j=>p.local(shell[k+j],shell[k+j+2]));
  if(Math.max(...loc.map(q=>q[0]))-Math.min(...loc.map(q=>q[0]))>.0001)continue;
  const d=p.L-loc[0][0];if([1,1.48].some(t=>Math.abs(d-t)<.0001))risers.push(shell[k+1],shell[k+9],shell[k+17]);
 }
 assert.ok(risers.length>=24&&Math.max(...risers)>1.67);
});
test('the guided ribbon follows every section, including both tops at a stair edge',()=>{
 const p=bridges.plans.get(527),q=(t,s)=>p.point(t,s,.32),r=new Y.Geo.Geometry();
 r.quad(q(0,-.9),q(0,.9),q(p.L,.9),q(p.L,-.9));
 const d=T.warp('route-illustration',r).v;
 for(const t of [p.L-1,p.L-1.48]){
  const heights=[];
  for(let i=0;i<d.length;i+=8)if(Math.abs(p.local(d[i],d[i+2])[0]-t)<.0001)heights.push(d[i+1]);
  assert.ok(Math.abs(Math.max(...heights)-Math.min(...heights)-.12)<.0001);
 }
});

test('the Economics Bridge walk starts at the south approach junction and faces the gate',()=>{
 const p=bridges.plans.get(529),road=p.point(p.L,0,0),start=bridges.approach(527);
 assert.deepEqual(Array.from(start.p),[road[0],road[2]]);
 assert.deepEqual(Array.from(bridges.approach(1120).p),Array.from(start.p));
 const gate=p.point(0,0,0),dx=gate[0]-start.p[0],dz=gate[2]-start.p[1];
 assert.ok(dx*Math.sin(start.yaw)-dz*Math.cos(start.yaw)>.99*Math.hypot(dx,dz));
});

test('baked bridge surfaces carry a stone material and the bank stone sits in the soil',()=>{
 for(const [id,role] of [[527,'top'],[710,'shell'],[528,'top'],[529,'shell']]){
  const key='water3-bridge309-'+role+'-'+id,g=T.warp(key,{v:[]});
  const data=new Float32Array(28);data.set(Y.M.identity());data.set([7,id,0,0],20);
  T.place(key,data,new Float32Array(5),g,true);
  assert.equal(data[20],24);
 }
 assert.equal(bridges.bankMargin(0,0),0);
 const approach=bridges.plans.get(710),q=approach.point(0,0,0);
 assert.equal(bridges.bankMargin(q[0],q[2]),.31);
 const margin=T.warp('water-edge',Y.Geo.ribbon([[q[0],q[2]],[q[0]+1,q[2]]],1.1,.25)).v;
 for(let i=0;i<margin.length;i+=8)assert.ok(Math.abs(margin[i+1]-T.height(margin[i],margin[i+2])+.06)<.001);
 const stone=new Float32Array(28);stone.set(Y.M.transform([-167.13,.065,-478.97],[1,1.1,1]));
 stone[21]=710;
 T.place('langrun-bank-stone-2',stone,new Float32Array(5),null,false);
 const soil=T.height(stone[12],stone[14]);
 assert.ok(Math.abs(stone[13]-.065-soil)<1e-5);
 assert.ok(stone[13]-.39*stone[5]<soil&&stone[13]+.46*stone[5]>soil);
});
