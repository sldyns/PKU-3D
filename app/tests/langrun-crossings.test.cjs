const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const root = process.env.PKU_APP_ROOT || path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const ctx = vm.createContext({YY:{},Float32Array,Set,Map,atob});
for (const file of ['data','math','geometry','models','footprints','architecture-v30','landscape-v42','water3-bridges309','weiming-bridges310','visibility','campus-terrain','langrun-crossings'])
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
test('the two portal jambs and their feet meet the actual south-landing faces',()=>{
 const env=vm.createContext({YY:{...Y},Float32Array,Set,Map,atob});
 for(const name of ['heritage-data','legacy/landmarks','heritage-v31','heritage-v33','stone1120-details'])
  vm.runInContext(read('src/'+name+'.js'),env,{filename:name});
 const scene=env.YY,emitted=[];
 const b=Object.assign(Object.create(scene.Builder.prototype),{
  cache:{},origin:[0,0,0],rotation:0,id:0,anim:0,
  signs:new Map([['letters_断桥残雪#716c59',[0,0,1,1]]]),
  e:{add(key,geom,m,colour,meta){
   const row=new Float32Array(28);row.set(m);row.set(meta,20);
   const bounds=Y.Visibility.prepare(row,geom);
   T.place(key,row,bounds,geom,false);
   assert.ok(Math.abs(bounds[1]-Y.Visibility.prepare(row,geom)[1])<1e-6);
   emitted.push({key,m:row});
  }}
 });
 const feature=scene.CAMPUS.features.find(f=>f.properties.pickId===1120);
 scene.Heritage31.render(b,feature);
 const dy=T.objectHeight(1120,...feature.properties.centre);
 const boxes=emitted.filter(r=>r.key==='box');
 const bottom=boxes.filter(({m})=>Math.abs(m[5]-3.50)<.001||Math.abs(m[5]-.24)<.001);
 assert.equal(bottom.length,4);
 const faces=['water3-bridge309-top-527','water3-bridge309-top-529','water3-bridge309-joint-529-1'].map(fit);
 for(const {m} of bottom){
  for(const u of [-.5,0,.5])for(const v of [-.5,0,.5]){
   const [x,y,z]=Y.M.apply(m,[u,-.5,v,1]),hits=[];
   for(const tri of faces)for(let k=0;k<tri.length;k+=24){
    const ax=tri[k],az=tri[k+2],ux=tri[k+8]-ax,uz=tri[k+10]-az,vx=tri[k+16]-ax,vz=tri[k+18]-az,det=ux*vz-vx*uz;
    if(Math.abs(det)<1e-7)continue;
    const s=((x-ax)*vz-(z-az)*vx)/det,t=(ux*(z-az)-uz*(x-ax))/det;
    if(s>=-1e-5&&t>=-1e-5&&s+t<=1.00001)hits.push(tri[k+1]+s*(tri[k+9]-tri[k+1])+t*(tri[k+17]-tri[k+1]));
   }
   assert.ok(hits.length&&Math.abs(y-Math.max(...hits))<.0001,'the rendered foot meets its support triangle');
  }
 }
 assert.equal(emitted.length,13);
 const label=emitted.find(r=>r.key==='plane'),lintel=emitted.find(r=>r.key==='snow1120-lintel-infill');
 assert.ok(label&&lintel);
 assert.ok(Math.abs(label.m[13]-dy-3.16)<1e-6);
 assert.ok(Math.abs(lintel.m[13]-label.m[13]-.1775)<1e-6);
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

test('published route 1290 covers its source ribbon and both joint stones at deck height',()=>{
 const f=Y.CAMPUS.features.find(f=>f.properties.pickId===527);
 const edge={id:1290,source:f.properties.id,points:f.geometry.coordinates};
 const ribbon=Y.Landscape42.warp(Y.Geo.ribbon(edge.points,1.8,.32));
 const raw=new Float32Array(Y.WeimingBridges310.route(Y.Water3Bridges309.route(ribbon,edge),edge).v);
 // Reproduce the complete four-triangle frozen input, including UVs and both
 // short wedges. An isolated rectangular ribbon misses this regression.
 const digest=require('node:crypto').createHash('sha256').update(Buffer.from(raw.buffer)).digest('hex');
 assert.equal(digest,'61986daba290a57de3afd1547e3528a9f8d816c498ef30dd27bcfdf029b1c831');
 const triangles=v=>Array.from({length:v.length/24},(_,i)=>[0,8,16].map(k=>v.slice(i*24+k,i*24+k+8)));
 const cross=(ax,az,bx,bz)=>ax*bz-az*bx;
 const twiceArea=([a,b,c])=>cross(b[0]-a[0],b[2]-a[2],c[0]-a[0],c[2]-a[2]);
 function weights(tri,x,z){
  const [a,b,c]=tri,area=twiceArea(tri);
  if(Math.abs(area)<1e-10)return null;
  const u=cross(x-a[0],z-a[2],c[0]-a[0],c[2]-a[2])/area;
  const v=cross(b[0]-a[0],b[2]-a[2],x-a[0],z-a[2])/area;
  return Math.min(1-u-v,u,v)>=-1e-5?[1-u-v,u,v]:null;
 }
 const source=triangles(raw),covered=[0,0,0,0];
 const stone=['water3-bridge309-top-527','water3-bridge309-joint-528-1','water3-bridge309-joint-529-1']
  .flatMap(k=>triangles(fit(k))).filter(tri=>tri[0][4]>.9);
 const result=triangles(T.warp('route-1290',{v:raw}).v);
 for(const tri of result){
  const centre=i=>tri.reduce((n,v)=>n+v[i]/3,0),x=centre(0),z=centre(2);
  const owner=source.findIndex(t=>weights(t,x,z));
  assert(owner>=0,'every output triangle stays on the original route');
  covered[owner]+=Math.abs(twiceArea(tri));
  const w=weights(source[owner],x,z);
  for(const k of [6,7])assert(Math.abs(centre(k)-w.reduce((sum,n,j)=>sum+n*source[owner][j][k],0))<.0001);
  const top=stone.find(t=>weights(t,x,z));
  assert(top,'the guide is physically supported by the deck or joint stone');
  const support=weights(top,x,z).reduce((sum,n,j)=>sum+n*top[j][1],0);
  assert(Math.abs(centre(1)-support-.20)<.0001,'retain the same offset over every tread and both landings');
 }
 source.forEach((tri,i)=>assert(Math.abs(covered[i]-Math.abs(twiceArea(tri)))<.00015,'retain each original triangle footprint'));
 const altered=raw.slice();altered[2*24+2]-=.10;
 assert.equal(bridges.fit('route-1290',{v:altered},T.height),null,'an unrelated extension is not a registered joint');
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
