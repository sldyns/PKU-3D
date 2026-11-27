'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const c=vm.createContext({YY:{},Float32Array});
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
