'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const c=vm.createContext({YY:{},Float32Array,atob,performance});
for(const name of ['data','math','geometry','models','footprints','architecture-v30','building050-v46','landscape-v42','visibility','linhu-court']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',name+'.js'),'utf8'),c);
}
const Y=c.YY,L=Y.LinhuCourt;
test('the footpath curves between the two wings and ends at a level basin and usable treads',()=>{
 const line=L.stations(),first=line[0],last=line.at(-1),length=line.slice(1).reduce((n,p,i)=>n+Math.hypot(p.u-line[i].u,p.v-line[i].v),0);
 assert.ok(first.u<0&&length>22&&length<35&&Math.abs(last.u-15.2)<.001&&last.v<8.35);
 const road=Y.CAMPUS.features.find(f=>f.properties.pickId===159).geometry.coordinates;
 assert.ok(Math.hypot(...L.world(first.u,first.v).map((n,i)=>n-road.at(-1)[i]))<.04);
 const roadY=L.floorHeight(...L.world(first.u,first.v),2.36,2.34);
 assert.ok(Math.abs(roadY-2.48)<.0001);
 for(const du of [-.73,.73])for(const dv of [-.47,.47])assert.ok(Math.abs(L.floorHeight(...L.world(15.2+du,10.18+dv),2.46,2.34)-2.578)<.00001);
 const frames=new Map();L.emit({add(name,mesh,m,c,meta){
  assert.ok(mesh.v.length>0&&mesh.v.length%24===0);assert.equal(meta[1],154);
  if(!frames.has(name))frames.set(name,[]);frames.get(name).push({mesh,m});
 }});
 const path=frames.get('site-walk-linhu-pebbles')[0].mesh;
 for(let i=0;i<path.v.length;i+=8)assert.ok(path.v[i+4]>.99);
 const kerb=frames.get('site-walk-linhu-edging')[0].mesh.v;
 let buried=0;for(let i=0;i<kerb.length;i+=8)if(kerb[i+1]<-.30&&Math.abs(kerb[i+4])<.001)buried++;
 assert.ok(buried>100);
 assert.ok(frames.get('linhu-door-lattice')[0].mesh.v.length>40*24);
 const panel=frames.get('linhu-garden-verge-panel')[0],mark=frames.get('linhu-garden-verge-mark')[0];
 assert.ok(panel.mesh.v.length>24&&mark.mesh.v.length===17*6*8);
 assert.deepEqual(Array.from(panel.m),Array.from(mark.m));
 const [smallU,smallV]=L.local(panel.m[12],panel.m[14]);
 const [nearU,nearV]=L.local(...[12,14].map(i=>frames.get('linhu-garden-enamel')[0].m[i]));
 assert.ok(smallU>15.2&&nearU<15.2&&smallV<nearV);
 assert.ok(frames.get('linhu-bamboo-shade').length>=10&&frames.get('linhu-column-bases').length===2);
});
test('steps and the separate stone basin move in their existing building frame',()=>{
 const rows=new Float32Array(6*28),before=[.48,.48,.32,.16,.1,.025];
 for(const [i,v] of [6.82,7.52,7.85,8.18,10.18,10.18].entries()){
  const [x,z]=L.world(15.2,v);rows.set(Y.M.transform([x,i===5?.685:before[i]/2,z],[1,before[i],1]),i*28);rows[i*28+21]=154;
 }
 const g=Y.Geo.box(),out=L.fit(L.stepKey,rows,g);
 assert.equal(out.count,6);assert.equal(out.geometry,g);
 for(const [i,y] of [.48,.48,.361,.242,.338,.9355].entries())assert.ok(Math.abs(out.data[i*28+13]+out.data[i*28+5]/2-y)<.0001);
 assert.equal(L.fit('other',rows,g),null);
 const p=L.approach().p;assert.ok(Math.hypot(...L.pinePoint().map((v,i)=>v-p[i]))>5);
});

test('mapped gate routes continue along the pebble paving and pass the basin on its west side',()=>{
 for(const module of ['network','walk-route-search','walk-network','campus-arrivals']){
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',module+'.js'),'utf8'),c);
 }
 const roads=Y.CAMPUS.features.filter(f=>f.properties.kind==='road'&&f.geometry.type==='LineString');
 const network=Y.Network.build(roads.map(f=>({points:f.geometry.coordinates,w:f.properties.width,source:f.properties.id})));
 const end=roads.find(f=>f.properties.id==='way/272355335').geometry.coordinates.at(-1);
 const points=L.visitorPath(end),distance=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1]);
 const length=points.slice(1).reduce((d,p,i)=>d+distance(points[i],p),0);
 assert.ok(length>27&&length<29);
 assert.ok(distance(points.at(-1),L.world(13.62,8.61))<.001);
 for(const p of points){
  const [u,v]=L.local(...p);
  if(v<10.8&&v>9.55)assert.ok(u<13.66);
  assert.ok(distance(p,L.world(14.55,18.8))>.70);
 }
 for(const gate of Y.CAMPUS.features.filter(f=>f.properties.kind==='gate')){
  const arrival=Y.CampusArrivals.plan({network},gate.properties.centre,154);
  const ordinary=Y.WalkNetwork.plan({network},gate.properties.centre,end);
  if(!ordinary){assert.equal(arrival,null);continue;}
  assert.equal(arrival.arrivalKind,'garden');assert.equal(arrival.arrivalOverlay,9154);
  assert.deepEqual(Array.from(arrival.points.slice(-points.length),p=>Array.from(p)),Array.from(points,p=>Array.from(p)));
  const sum=arrival.points.slice(1).reduce((d,p,i)=>d+distance(arrival.points[i],p),0);
  assert.ok(Math.abs(arrival.length-sum)<1e-6);
 }
 const existing=Y.CampusArrivals.approach({network},154);
 assert.deepEqual(Array.from(existing.p),Array.from(L.approach().p));
 let guide;Y.CampusArrivals.emit({add(key,g,m,col,meta){if(key==='route-9154'){guide=g;assert.equal(meta[1],959154);}}},network);
 assert(guide.v.length>120*24);
 assert.equal(L.guideHeight(...end,2,2.34),2.32);
 const last=points.at(-1);assert.ok(Math.abs(L.guideHeight(...last,2,2.34)-L.floorHeight(...last,2,2.34)-.032)<1e-8);
});

test('the original bamboo poles, branches and leaf sprays retreat together from the basin paving',()=>{
 const woodKey='050-bamboo-entry-provisional-cyl8_1',wood=[],patches=[];
 let woodMesh,leaves;
 const engine={add(key,g,m,col,meta){
  if(key===woodKey){woodMesh=g;wood.push(...m,0,0,0,1,...meta,0,0,1,1);}
  if(key===L.bambooLeafKey)leaves=g;
 }};
 const builder=Object.assign(Object.create(Y.Builder.prototype),{e:engine,origin:[0,0,0],rotation:0,cache:{},anim:0});
 const feature=Y.CAMPUS.features.find(f=>f.properties.id===Y.Building050.id);
 Y.Building050.render(builder,feature,(k,g,col,mat,id)=>engine.add(k,g,Y.M.identity(),col,[mat,id,0,0]));
 const rows=new Float32Array(wood),single=new Float32Array([...Y.M.identity(),0,0,0,1,3,154,0,0,0,0,1,1]);
 const fitted=L.fit(woodKey,rows,woodMesh),foliage=L.fit(L.bambooLeafKey,single,leaves);
 assert.equal(fitted.geometry,woodMesh);assert.equal(fitted.count,180);assert.equal(foliage.data,single);
 assert.equal(foliage.geometry.v.length,leaves.v.length);assert.equal(leaves.v.length,30*70*6*8);
 const stations=L.stations();
 const edges=[-1,1].map(side=>stations.map(s=>[s.u+side*s.nx*(s.r+.093),s.v+side*s.nz*(s.r+.093)]));
 // The apron is monotone in v at these stations. Intersect the outer kerb at the root's v.
 const onPaving=(u,v)=>{
  const limits=edges.map(line=>{
   for(let i=line.length-1;i>0;i--){
    const a=line[i],b=line[i-1];
    if(v>=Math.min(a[1],b[1])&&v<=Math.max(a[1],b[1]))return a[0]+(v-a[1])*(b[0]-a[0])/(b[1]-a[1]);
   }
  });
  return limits.every(Number.isFinite)&&u>=Math.min(...limits)&&u<=Math.max(...limits);
 };
 // Retain the entire base polygon, including the side of the pole closest to stone.
 const boundary=[...edges[0],...edges[1].slice().reverse()];
 function worldRing(points,m){
  return points.map(([x,y,z])=>L.local(m[0]*x+m[4]*y+m[8]*z+m[12],m[2]*x+m[6]*y+m[10]*z+m[14]));
 }
 function clearance(ring){
  const center=ring.reduce((a,p)=>[a[0]+p[0]/ring.length,a[1]+p[1]/ring.length],[0,0]);
  ring.sort((a,b)=>Math.atan2(a[1]-center[1],a[0]-center[0])-Math.atan2(b[1]-center[1],b[0]-center[0]));
  if(ring.some(p=>onPaving(...p)))return 0;
  const cross=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
  const distance=(p,a,b)=>{
   const x=b[0]-a[0],z=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*x+(p[1]-a[1])*z)/(x*x+z*z||1)));
   return Math.hypot(p[0]-a[0]-t*x,p[1]-a[1]-t*z);
  };
  let net=Infinity;
  for(const [i,a] of ring.entries())for(const [j,c] of boundary.entries()){
   const b=ring[(i+1)%ring.length],d=boundary[(j+1)%boundary.length];
   if(cross(a,b,c)*cross(a,b,d)<0&&cross(c,d,a)*cross(c,d,b)<0)return 0;
   net=Math.min(net,distance(a,c,d),distance(c,a,b));
  }
  return net;
 }
 function baseVertices(g,accept){
  const points=new Map();
  for(let i=0;i<g.v.length;i+=8){
   const v=g.v.slice(i,i+3);if(accept(...v))points.set(v.map(p=>p.toFixed(6)).join(','),v);
  }
  return [...points.values()];
 }
 const poleRing=baseVertices(woodMesh,(x,y,z)=>y===0&&Math.hypot(x,z)>.9);
 let oldOnPaving=0,oldRingHits=0,moved=0,checked=0;
 for(let i=0;i<30;i++){
  const root=i*6*28,dx=fitted.data[root+12]-rows[root+12],dz=fitted.data[root+14]-rows[root+14];
  const original=L.local(rows[root+12],rows[root+14]),placed=L.local(fitted.data[root+12],fitted.data[root+14]);
  oldOnPaving+=Number(onPaving(...original));assert.equal(onPaving(...placed),false);
  oldRingHits+=Number(clearance(worldRing(poleRing,rows.subarray(root,root+16)))===0);
  assert.ok(clearance(worldRing(poleRing,fitted.data.subarray(root,root+16)))>.045);checked++;
  if(Math.hypot(dx,dz)>.01)moved++;
  for(let j=0;j<6*28;j++){
   const k=j%28,expected=k===12?dx:k===14?dz:0;
   assert.ok(Math.abs(fitted.data[root+j]-rows[root+j]-expected)<.00002);
  }
  const start=i*70*6*8;
  for(let j=0;j<70*6*8;j++){
   const expected=j%8===0?dx:j%8===2?dz:0;
   assert.ok(Math.abs(foliage.geometry.v[start+j]-leaves.v[start+j]-expected)<.00002);
  }
 }
 assert.equal(oldOnPaving,8);assert.equal(oldRingHits,10);assert.equal(moved,10);
 L.emit({add(k,g,m){if(k.startsWith('linhu-bamboo-'))patches.push({k,g,m});}});
 const clumps=patches.filter(p=>p.k==='linhu-bamboo-culms');
 assert.equal(clumps.length,12);
 const first=clumps[0].m,uv=L.local(first[12],first[14]);
 assert.ok(Math.hypot(uv[0]-12.502,uv[1]-8.351)<.00002);
 // Maximum bare-soil gap at a clipped foot polygon of each four-culm patch, in metres.
 const oldGaps=[.010969,.024774,.014528,.015266,.011485,.010686,.005644,.008147,.008078,.007669,.022205,.016652];
 for(const [i,{m}] of clumps.entries()){
  const authored=Y.Landscape42.elevation(m[12],m[14])+.012;
  const minBurial=authored-m[13]-oldGaps[i];
  assert.ok(minBurial>=.005&&minBurial<=.008);
  // Stems, nodes and both leaf surfaces retain exactly one common terrain transform.
  for(const p of patches.slice(i*4,i*4+4))assert.deepEqual(Array.from(p.m),Array.from(m));
 }
 const shoots=[];
 for(const point of baseVertices(clumps[0].g,(x,y,z)=>Math.abs(y)<.008)){
  const group=shoots.find(g=>Math.hypot(g[0][0]-point[0],g[0][2]-point[2])<.051);
  if(group)group.push(point);else shoots.push([point]);
 }
 assert.equal(shoots.length,4);
 for(const {m} of clumps)for(const ring of shoots){
  assert.ok(clearance(worldRing(ring,m))>.045);checked++;
 }
 assert.equal(checked,78);
});

test('stone insets follow the finished courtyard gravel and leave both planting beds open',()=>{
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../src/campus-terrain.js'),'utf8'),c);
 const T=Y.CampusTerrain,read=name=>JSON.parse(fs.readFileSync(path.join(__dirname,'../data',name)));
 T.configure(read('campus-relief.json'),read('terrain-ground-faces.json'));
 let raw;
 L.emit({add(key,g){if(key==='site-walk-linhu-pebbles')raw=g;}});
 const pebble=T.warp('site-walk-linhu-pebbles',raw).v;
 const inset=T.warp(L.oldCourtKey,{}).v;
 assert(inset.length>24);
 function height(v,x,z){
  for(let i=0;i<v.length;i+=24){
   const dx=v[i+8]-v[i],dz=v[i+10]-v[i+2],ex=v[i+16]-v[i],ez=v[i+18]-v[i+2];
   const det=dx*ez-dz*ex;if(Math.abs(det)<1e-9)continue;
   const a=((x-v[i])*ez-(z-v[i+2])*ex)/det,b=((z-v[i+2])*dx-(x-v[i])*dz)/det;
   if(a>=-1e-7&&b>=-1e-7&&a+b<=1+1e-7)return v[i+1]+a*(v[i+9]-v[i+1])+b*(v[i+17]-v[i+1]);
  }
  return null;
 }
 const sides=new Set();
 for(let i=0;i<inset.length;i+=24){
  const x=(inset[i]+inset[i+8]+inset[i+16])/3,z=(inset[i+2]+inset[i+10]+inset[i+18])/3;
  const [u,v]=L.local(x,z),y=(inset[i+1]+inset[i+9]+inset[i+17])/3,bed=height(pebble,x,z);
  assert.notEqual(bed,null);assert(Math.abs(y-bed-.009)<.00005);
  sides.add(Math.sign(u-15.2));assert(v>10.6&&v<11.5);
 }
 assert.equal(sides.size,2);
 for(const [u,v] of [[12.335,9.1],[18.065,9.1],[11.7,13.4],[18.5,14.1],[10.2,14.6],[21,15]]){
  assert.equal(height(inset,...L.world(u,v)),null);
  assert.equal(height(pebble,...L.world(u,v)),null,'soil stays accessible to planted roots');
 }
});

const packet=process.env.PKU_LINHU_WALK_PACKET||path.resolve(__dirname,'../assets/runtime-v46/scene/relief-walkways.json');
test('the three approach treads reach the front leaves while the two porch columns stop the walker',{skip:!fs.existsSync(packet)},()=>{
 for(const name of ['network','walk-route-search','walk-network'])vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../src',name+'.js'),'utf8'),c);
 const appSource=fs.readFileSync(path.resolve(__dirname,'../src/app-v29.js'),'utf8');
 vm.runInContext(appSource.slice(0,appSource.indexOf('/* Time-based orbit transitions')),c);
 vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../src/campus-terrain.js'),'utf8'),c);
 const T=Y.CampusTerrain;T.configure(JSON.parse(fs.readFileSync(path.resolve(__dirname,'../data/campus-relief.json'))));
 T.registerDecks(JSON.parse(fs.readFileSync(packet)));
 for(const off of [0,-.58,.58,-1.54,1.54]){
  const at=v=>L.world(15.2+off,v),net={nodes:[{},{}],edges:[{a:0,b:1,points:[at(9),at(8.5)],w:3}]};
  const w=Y.WalkNetwork.createWalker(Y.CAMPUS,{network:net});
  w.position=at(8.58);
  const forward=[];let stop=null;
  for(let v=8.57;v>6.05;v-=.014){
   const p=at(v);if(!w.tryStep(p)){stop=v;break;}
   forward.push([p,w.supportHeight()]);
  }
  const atColumn=Math.abs(off)>1;
  assert(stop!=null&&T.wallHits(...at(stop),w.supportHeight()+.23,w.supportHeight()+1.68,.22));
  assert(atColumn?stop>7.03&&stop<7.08:stop>6.65&&stop<6.71);
  assert(!w.allowed(at(5.9)),'the building stays enclosed');
  for(const [p,y] of forward.slice(0,-1).reverse()){
   assert(w.tryStep(p));assert(Math.abs(w.supportHeight()-y)<.001);
  }
 }
});
