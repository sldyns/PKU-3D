'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const app = path.join(__dirname, '..');
const read = name => fs.readFileSync(path.join(app, 'src', name + '.js'), 'utf8');
const ctx = vm.createContext({YY: {}, Float32Array, atob, performance});
for (const module of ['math', 'geometry', 'footprints', 'network', 'walk-network', 'wusi-field-entry']) {
 vm.runInContext(read(module), ctx, {filename: module});
}
const source = read('app-v29');
vm.runInContext(source.slice(0, source.indexOf('/* Time-based orbit transitions')), ctx);
const Y = ctx.YY, entry = Y.WusiFieldEntry, campus = require('../data/campus.json');
const byId = id => campus.features.find(f => f.properties.pickId === id);
function walk(points, runs) {
 const world = {network: Y.Network.build([{points, w: 2}]), fenceRuns: runs};
 const walker = Y.WalkNetwork.createWalker(campus, world);
 assert(walker.enterNearby(points[0]));
 for (let i = 1; i < points.length; i++) {
  const a = points[i - 1], b = points[i], dx = b[0] - a[0], dz = b[1] - a[1];
  const n = Math.ceil(Math.hypot(dx, dz) / .10);
  for (let j = 1; j <= n; j++) {
   if (!walker.tryStep([a[0] + dx*j/n, a[1] + dz*j/n])) return false;
  }
 }
 return true;
}

test('both Nongyuan footways and the adjoining street are open to a walking visitor', () => {
 const runs = entry.align([]);
 for (const id of [553, 554, 206]) {
  assert(walk(byId(id).geometry.coordinates, runs), 'mapped approach ' + id);
  assert(walk(byId(id).geometry.coordinates.toReversed(), runs), 'return via ' + id);
 }
 assert.equal(walk([[212.6, 551], [217, 551]], runs), false, 'west screen stops cross-field shortcuts');
});

test('the west enclosure meets the existing basketball corner and never closes the track curve', () => {
 const west = byId(289).geometry.coordinates[0][0], end = [228.848,543.627];
 const bays = Math.ceil(Math.hypot(end[0]-west[0], end[1]-west[1])/2.4);
 const existing = {a: west, c: west.map((v, i) => v + (end[i] - v) * (bays-3)/bays),
                   source: 'way/880624094', pickId: 289};
 const adjusted = entry.align([existing]);
 assert.equal(adjusted[0], existing);
 assert.equal(entry.align(adjusted), adjusted);
 const walls = adjusted.slice(1).filter(r => r.style === 'masonry');
 assert(walls.some(r => Math.hypot(r.a[0]-existing.c[0],r.a[1]-existing.c[1])<1e-6));
 const ring = byId(248).geometry.coordinates[0];
 // The sports parcel also includes the corner apron beside the track.
 // Bound the actual northern curve between the two straight-lane mouths.
 const arc = ring.slice(ring.findIndex(([x])=>x===297.812), ring.findIndex(([x])=>x===228.088)+1);
 for (const wall of walls) for (const p of [wall.a, wall.c]) {
  assert(arc.slice(1).every((c, i) => Y.Footprints.distSegment(p,arc[i],c)>8));
 }
 const east = adjusted.find(r => r.pickId === 287);
 assert(Math.abs(east.a[0] - 326.790) < .001 && Math.abs(east.a[1] - 698.412) < .001);
 assert(east.c[1] === 703.89 && Math.hypot(east.c[0]-east.a[0],east.c[1]-east.a[1]) < 5.5);
});

test('the gate leaves follow the collision runs and all visible meshes follow the terrain', () => {
 const records = new Map();
 entry.emit({add(key, g, pose, colour, meta) {
  assert(entry.handles(key)); assert.equal(meta[1], key.endsWith('tennis-end') ? 287 : key.endsWith('asphalt') ? 0 : 248); records.set(key, g.v);
 }});
 assert.equal(records.size, 10);
 const slope = (x, z) => 6 + x*.004 - z*.002;
 for (const [key, flat] of records) {
  const graded = entry.shape(key, slope).v;
  assert.equal(flat.length, graded.length); assert(flat.length > 0);
  for (let i = 0; i < flat.length; i += 8) {
   assert(Math.abs(graded[i]-flat[i])<.001); assert(Math.abs(graded[i+2]-flat[i+2])<.001);
   assert(Math.abs(graded[i+1]-flat[i+1]-slope(flat[i],flat[i+2]))<.001);
   assert(Math.abs(Math.hypot(...graded.slice(i+3,i+6))-1)<1e-6);
  }
 }
 const leaves = entry.align([]).filter(r => r.source.endsWith('open-leaf')), vertices = records.get('wusi-field-entry-gate');
 for (let i = 0; i < vertices.length; i += 8) {
  const p = [vertices[i], vertices[i+2]];
  assert(leaves.some(r => Y.Footprints.distSegment(p,r.a,r.c)<.115));
 }
});

test('the prepared asphalt and footways give way to a single paved approach at each threshold', () => {
 vm.runInContext(read('campus-terrain'),ctx);
 const terrain=Y.CampusTerrain;
 for(const id of [553,554]){
  const road=byId(id);
  const native=Float32Array.from(Y.Geo.ribbon(road.geometry.coordinates,road.properties.width,.12).v);
  assert.equal(terrain.cutFootprint(native,entry.apronCut).length,0);
 }
 function triangles(part){
  const v=entry.shape('wusi-field-entry-'+part).v,faces=[];
  for(let i=0;i<v.length;i+=24)faces.push([0,8,16,0].map(k=>[v[i+k],v[i+k+2]]));
  return faces;
 }
 const surfaces=['asphalt','threshold','apron'].map(triangles);
 const inSurface=(p,faces)=>faces.some(r=>Y.Footprints.insideRing(p,r));
 for(const id of [553,554]){
  const line=byId(id).geometry.coordinates;
  for(let j=1;j<line.length;j++){
   const a=line[j-1],b=line[j], n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.08);
   for(let i=0;i<n;i++){
    const p=a.map((v,k)=>v+(b[k]-v)*(i+.5)/n);
    const hits=surfaces.filter(faces=>inSurface(p,faces));
    assert.equal(hits.length,1,'single visible floor on '+id+' at '+p);
   }
  }
 }
 const original=byId(206),native=Float32Array.from(Y.Geo.ribbon(original.geometry.coordinates,original.properties.width,.12).v);
 const clipped=terrain.cutFootprint(native,entry.streetCut);
 for(let i=0;i<clipped.length;i+=24){
  const p=[(clipped[i]+clipped[i+8]+clipped[i+16])/3,(clipped[i+2]+clipped[i+10]+clipped[i+18])/3];
  assert(!surfaces.slice(0,2).some(f=>inSurface(p,f)));
 }
 const runs=entry.align([]);
 assert.equal(walk([[221.4,541.1],[221.4,544.5]],runs),false,'adjacent broad gate is closed');
});

test('the gate forecourt follows the native terrain triangles through the bend in Nongyuan South Road', () => {
 vm.runInContext(read('campus-terrain'),ctx);
 const terrain=Y.CampusTerrain;
 terrain.configure(require('../data/campus-relief.json'));
 const key='wusi-field-entry-asphalt';
 const warped=terrain.warp(key,entry.shape(key)).v;
 const cross=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
 function floor(p) {
  for(let i=0;i<warped.length;i+=24){
   const [a,b,c]=[0,8,16].map(j=>[warped[i+j],warped[i+j+2],warped[i+j+1]]);
   const area=cross(a,b,c);
   if(Math.abs(area)<1e-8)continue;
   const u=cross(b,c,p)/area,v=cross(c,a,p)/area,w=cross(a,b,p)/area;
   if(Math.min(u,v,w)>-.00001)return u*a[2]+v*b[2]+w*c[2];
  }
 }
 for(let x=215;x<=223.5;x+=.17)for(let z=536.6;z<542;z+=.17) {
  const actual=floor([x,z]);
  assert(Number.isFinite(actual),'a continuous road surface at '+[x,z]);
  assert(Math.abs(actual-terrain.height(x,z)-.12)<.0001,'road datum at '+[x,z]);
 }
});

test('the shared north apron joins both pitch datums and presents an upper walking face along its entire length', () => {
 const bed=(x,z)=>6.12+.0004*x+.0002*(z-540);
 const pitch=id=>({288:6.33,289:6.26})[id];
 const v=entry.courtApron(bed,pitch).v;
 let lastX=228.848, crossedGate=false;
 for(let i=0;i<v.length;i+=48){
  const [x,y,z]=v.subarray(i,i+3), [sx,sy,sz]=v.subarray(i+8,i+11);
  const nextX=v[i+16];
  assert.ok(Math.abs(x-lastX)<.0001 && nextX>x && nextX-x<2.001);
  assert.ok(Math.abs(y-6.46)<.00001 && Math.abs(sx-x)<.00001 && sz>z);
  for(let j=i;j<i+48;j+=8)assert.ok(v[j+4]>.95,'triangle must face upward');
  if(x>=321.93){
   assert.ok(Math.abs(sz-(538.018+(x-321.93)*(535.375-538.018)/(363.795-321.93)))<.0001);
   assert.ok(Math.abs(sy-6.53)<.00001);
  }else if(x>270 && x<317)assert.ok(Math.abs(sy-bed(x,sz)-.02)<.00001);
  if(x<=361.7 && nextX>=361.7)crossedGate=true;
  lastX=nextX;
 }
 assert.ok(crossedGate && Math.abs(lastX-363.795)<.0001);
});

test('the northwest wicket reaches the green track surround above the native ground in both directions',()=>{
 vm.runInContext(read('campus-terrain'),ctx);
 const T=Y.CampusTerrain;T.configure(require('../data/campus-relief.json'));
 const floors=[],tops={};
 for(const name of ['asphalt','threshold','apron']){
  const key='wusi-field-entry-'+name,v=T.warp(key,entry.shape(key)).v;
  const tris=tops[name]=[];
  for(let i=0;i<v.length;i+=24){
   const t=[0,8,16].map(k=>Array.from(v.subarray(i+k,i+k+3)));
   const [a,b,c]=t,n=Y.M.cross(Y.M.sub(b,a),Y.M.sub(c,a));
   assert.ok(n[1]>0,'the walk surface is the upward face');
   tris.push(t);floors.push(...t.flat());
  }
 }
 T.registerDecks(floors);
 function at(part,x,z){
  for(const [a,b,c] of tops[part]){
   const bx=b[0]-a[0],bz=b[2]-a[2],cx=c[0]-a[0],cz=c[2]-a[2],det=bx*cz-bz*cx;
   const u=((x-a[0])*cz-(z-a[2])*cx)/det,v=(bx*(z-a[2])-bz*(x-a[0]))/det;
   if(u>=-1e-5&&v>=-1e-5&&u+v<=1.00001)return a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]);
  }
 }
 const line=byId(553).geometry.coordinates,world={network:Y.Network.build([{points:line,w:2}]),fenceRuns:entry.align([])};
 for(const dx of [-.65,0,.65]){
  const w=Y.WalkNetwork.createWalker(campus,world);
  const path=[...line.slice(0,2),...line.slice(2).map(p=>[p[0]+dx,p[1]])];
  assert.ok(w.enterNearby(path[0]));
  for(const route of [path,path.slice().reverse()]){
   let previousGreen=null;
   for(let k=1;k<route.length;k++){
    const a=route[k-1],b=route[k],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.025);
    for(let j=1;j<=n;j++){
     const p=a.map((v,i)=>v+(b[i]-v)*j/n);
     assert.ok(w.tryStep(p),'mapped turn at '+p);
     const top=at('apron',...p);
     if(top==null){previousGreen=null;continue;}
     if(previousGreen!==null)assert.ok(Math.abs(top-previousGreen)<.003,'abrupt change within the green approach at '+p);
     previousGreen=top;
     assert.ok(top>T.height(...p)+.02,'green apron is buried at '+p);
     assert.ok(Math.abs(w.supportFloor()-top)<.001,'feet should be on the green finish at '+p);
    }
   }
  }
 }
 // Independently triangulated brick and green polygons share this entire edge.
 for(let i=1;i<50;i++){
  const x=224.17+(228.848-224.17)*i/50,z=542.302+(543.627-542.302)*i/50;
  assert.ok(Math.abs(at('threshold',x,z)-at('apron',x,z))<.001,'brick seam at '+[x,z]);
 }
 for(const [x,z] of [[262.156,542.537],[239.225,550.065],[228.088,560.613]]){
  assert.ok(Math.abs(at('apron',Math.fround(x),Math.fround(z))-(T.objectHeight(248,x,z)+.15))<.001,'retain the rigid track edge '+[x,z]);
 }
 // The guide is clipped to the same green apron and brick the visitor stands on.
 const edges=line.slice(1).map((b,id)=>({id,source:byId(553).properties.id,points:[line[id],b]}));
 const guides=require('../tools/wusi-field-guides.cjs')(Y,{edges});
 assert.equal(Object.keys(guides).length,3);
 vm.runInContext(read('bridge-guides'),ctx);
 floors.bridgeGuides=guides;T.registerDecks(floors);
 const walker=Y.WalkNetwork.createWalker(campus,world);
 // At the exact midpoint two separately rounded cuts in the previous strip
 // left a slit between triangles, sending the browsing camera down to soil.
 const gateMid=[223.3225,538.0065],midFloor=Y.BridgeGuides.floor(edges[0].id,...gateMid);
 assert.notEqual(midFloor,null);
 assert.ok(Math.abs(midFloor-walker.surface(...gateMid))<.00001);
 for(const edge of edges){
  const [a,b]=edge.points,dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
  for(const across of [-.899,-.55,0,.55,.899])for(let d=.012;d<len-.01;d+=.041){
   const x=a[0]+(d*dx-across*dz)/len,z=a[1]+(d*dz+across*dx)/len;
   const support=Y.BridgeGuides.floor(edge.id,x,z);
   if(T.walkFloor(x,z)==null){
    assert.equal(support,null,'guide ends at the inside corner of the paving');
   }else{
    assert.notEqual(support,null,'missing guide surface '+[edge.id,x,z]);
    assert.ok(Math.abs(support-walker.surface(x,z))<.001,'finished surface at '+[edge.id,x,z]);
   }
  }
  for(const sign of [-1,1]){
   const off=sign*.901,s=len*.5;
   assert.equal(Y.BridgeGuides.floor(edge.id,a[0]+(s*dx-off*dz)/len,a[1]+(s*dz+off*dx)/len),null);
  }
 }
});

test('the north service court, green surround and track-side passage join at walking height',()=>{
 vm.runInContext(read('campus-terrain'),ctx);vm.runInContext(read('wusi-running-hall'),ctx);
 const T=Y.CampusTerrain,H=Y.WusiRunningHall;T.configure(require('../data/campus-relief.json'));
 const surface=key=>T.warp(key,entry.shape(key)).v;
 const stone=surface(entry.serviceKey),green=surface(entry.apronKey),track=T.objectHeight(248,215,565)+.15;
 const stand=H.apron(T.objectHeight,T.height).v;
 function top(v,x,z){
  let best=-Infinity;
  for(let i=0;i<v.length;i+=24){
   const ax=v[i],az=v[i+2],bx=v[i+8]-ax,bz=v[i+10]-az,cx=v[i+16]-ax,cz=v[i+18]-az,det=bx*cz-bz*cx;
   if(det>=-1e-9)continue;
   const u=((x-ax)*cz-(z-az)*cx)/det,w=(bx*(z-az)-bz*(x-ax))/det;
   if(Math.min(u,w,1-u-w)>=-.0005)best=Math.max(best,v[i+1]+u*(v[i+9]-v[i+1])+w*(v[i+17]-v[i+1]));
  }
  return best;
 }
 for(const [x,z] of [[184.5,565],[195,566],[205,569],[210,562]])assert(Number.isFinite(top(stone,x,z)));
 for(let j=1;j<40;j++){
  const [x,z]=H.world(26.48+j*(H.trackEdge(0)-26.48)/40,0);
  assert.ok(Math.abs(top(stand,x,z)-top(green,x,z))<.003,'stand frontage '+[x,z,top(stand,x,z),top(green,x,z)]);
  const p=[211.716+(208.775616-211.716)*j/40,567.875+(571.353747-567.875)*j/40];
  assert.ok(Math.abs(top(stone,...p)-top(green,...p))<.003,'service court edge '+p);
  const t=j/40,q=[214.509+(215.035390-214.509)*t,561.368+(571.039120-561.368)*t];
  assert.ok(Math.abs(top(green,...q)-track)<.001,'track edge '+q);
 }
 const walls=entry.align([]).filter(r=>r.source==='wusi-field-entry-enclosure'&&r.a[1]>559&&r.c[1]>561);
 assert(walls.length>=2);
 for(const r of walls)for(let j=0;j<=10;j++){
  const [x,z]=r.a.map((n,k)=>n+(r.c[k]-n)*j/10);
  if(z<561.368)continue;
  assert(x+.195<214.509+(z-561.368)*(222.374-214.509)/(705.868-561.368));
 }
});
