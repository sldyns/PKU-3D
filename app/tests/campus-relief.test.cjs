const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const read=n=>fs.readFileSync(path.join(root,n),'utf8');
const c=vm.createContext({YY:{},Float32Array,Set,Map,Math,atob});
for(const n of ['data','math','geometry','models','footprints','architecture-v30','landscape-v42','visibility','site-fabric','campus-terrain','canopy-branches'])vm.runInContext(read('src/'+n+'.js'),c);
const Y=c.YY,T=Y.CampusTerrain,grid=JSON.parse(read('data/campus-relief.json')),site=JSON.parse(read('data/site-survey.json'));
T.configure(grid);Y.SiteFabric.configure(site,{},[]);
function approx(x,y,epsilon=1e-4){assert.ok(Math.abs(x-y)<epsilon,x+' compared with '+y);}
test('the model links the southeast plateau, three heritage shoulders and fourteen level waters',()=>{
 for(const [id,x,z] of [[1109,-192,-125],[96,152.4,-71.4],[154,-81.6,-29.4],[248,266,631]])assert.ok(T.objectHeight(id,x,z)>3);
 assert.ok(T.objectHeight(248,266,631)-T.height(-23,-225)>4);
 for(const f of Y.CAMPUS.features.filter(f=>f.properties.kind==='water'))assert.equal(T.objectHeight(f.properties.pickId,...f.properties.centre),0);
 assert.equal(T.objectHeight(849,-50,-160),0);
});
test('building slabs, independent roots and long sloping masonry preserve their individual supports',()=>{
 const geom={v:new Float32Array(Y.Geo.box().v)},rows=new Float32Array(56);
 for(const [i,id] of [[0,1109],[28,800001]]){rows.set(Y.M.transform([-192+i,2,-125],[1,1,1],0),i);rows[i+21]=id;}
 const spatial=Y.Visibility.prepare(rows,geom);T.place('box',rows,spatial,geom,false);
 approx(rows[13],2+T.objectHeight(1109,-192,-125));approx(rows[41],2+T.height(-164,-125));
 const cap=new Float32Array(28);cap.set(Y.M.transform([-170,2,-127],[8,.25,.42],0));const bounds=Y.Visibility.prepare(cap,geom);
 T.place('site-wall-coping',cap,bounds,geom,false);approx(cap[1],T.height(-166,-127)-T.height(-174,-127));assert.ok(Math.abs(cap[1])>.1);
});
test('a road crossing the bell hill is split on the same surface used by walkers, with original UVs and area',()=>{
 const g=new Y.Geo.Geometry();for(const tri of [[[-226,-150],[-164,-106],[-164,-150]],[[-226,-150],[-226,-106],[-164,-106]]])g.tri(...tri.map(([x,z])=>[x,.12,z]),tri);
 const {v}=T.warp('route-test',g);let area=0;assert.ok(v.length>g.v.length);
 for(let i=0;i<v.length;i+=24){
  const [a,b,h]=[0,8,16].map(j=>Array.from(v.slice(i+j,i+j+8)));
  for(const p of [a,b,h]){approx(p[1],T.height(p[0],p[2])+.12);approx(p[6],p[0]);approx(p[7],p[2]);}
  area+=Math.abs((b[0]-a[0])*(h[2]-a[2])-(b[2]-a[2])*(h[0]-a[0]))*.5;
 }
 approx(area,62*44,.02);
});
test('temple landing covers the mapped promontory and graded stair treads are level and walkable',()=>{
 assert.ok(Y.SiteFabric.courtHeight(23,-99)>.6);assert.equal(Y.SiteFabric.courtHeight(23,-112),null);
 const g=Y.SiteFabric.gradedSteps('site-steps-31',T.height);let count=0,lo=Infinity,hi=-Infinity;
 for(let i=0;i<g.v.length;i+=24){const a=g.v.slice(i,i+8),b=g.v.slice(i+8,i+16),h=g.v.slice(i+16,i+24);if(Math.abs(a[4])<.99)continue;
  approx(a[1],b[1]);approx(a[1],h[1]);approx(a[1],Y.SiteFabric.treadHeight((a[0]+b[0]+h[0])/3,(a[2]+b[2]+h[2])/3));
  count++;lo=Math.min(lo,a[1]);hi=Math.max(hi,a[1]);}
 assert.ok(count>30&&hi-lo>.1);
});
test('the scene catalogue retains every primary and quality mesh while excluding superseded geometry',()=>{
 const b=[{key:'dry',mesh:3,lods:[2,0]},{key:'wet',mesh:3}];
 const q=T.liveMeshes({meshes:['low','retired','medium','full'],buckets:b});
 assert.deepEqual(Array.from(q.meshes),['low','medium','full']);assert.deepEqual(Array.from(q.buckets[0].lods),[1,0]);assert.equal(q.buckets[1].mesh,2);assert.equal(b[0].mesh,3);
});
test('a quay or path above a crossing cannot open the channel to a walker',()=>{
 // Two overlapping triangles in a negative-coordinate cell at elevations 1 and 2.
 const payload='gICAgAyAgID8A4CAgIAMAACAgICADICAgIAMAICAgIAMgICAgAyAgID8BwAAAICAgIAMgICAgAwAgICAgAwAAgICAgI=';
 T.registerDecks({version:1,vertices:6,crossingEnd:3,indexCount:6,payload});
 assert.equal(T.walkFloor(-1.5,-1.5),2);
 assert.equal(T.walkFloor(-1.5,-1.5,true),1);
 assert.equal(T.walkFloor(-.4,-.4),null);
 T.registerDecks({version:1,vertices:6,crossingEnd:0,indexCount:6,payload});
 assert.equal(T.walkFloor(-1.5,-1.5,true),null);
 assert.equal(T.walkFloor(-1.5,-1.5),2);
 T.registerDecks([]);
 assert.equal(T.walkFloor(-80.775,-194.4),null);
});
test('only the two fixed soil receivers may share vertices across authored UV seams',()=>{
 const rows=new Float32Array(28);rows[21]=849;
 assert.ok(T.metricGround('island42-relief',rows));rows[20]=8;
 assert.equal(T.metricGround('island42-relief',rows),false);rows[20]=0;rows[21]=390;
 assert.ok(T.metricGround('xiaojing42-hill-pond-ground-cut-3',rows));rows[22]=1;
 assert.equal(T.metricGround('xiaojing42-hill-pond-ground-cut-3',rows),false);
 const original={v:new Float32Array([1,2,3,0,1,0,.25,.75])},draw=T.groundDrawMesh(original);
 assert.deepEqual([...draw.v],[1,2,3,0,1,0,0,0]);
 assert.deepEqual([...original.v],[1,2,3,0,1,0,.25,.75]);
});
test('two entrance levels can share plan coordinates and the wall test follows the height of the body',()=>{
 const patch=h=>[0,h,0,2,h,0,0,h,2];
 const surface=[...patch(.12),...patch(3.1)];
 surface.obstacles=[...patch(2.86),0,0,1,2,0,1,0,2.4,1,2,0,1,2,2.4,1,0,2.4,1];
 T.registerDecks(surface);
 approx(T.walkFloor(.4,.4),3.1);approx(T.walkFloor(.4,.4,false,.38),.12);
 assert.equal(T.wallHits(.4,.4,.35,1.8,.22),false);
 assert.equal(T.wallHits(.4,.4,2.80,3.0,.14),true);
 assert.equal(T.wallHits(.4,.85,.35,1.8,.22),true);
 assert.equal(T.wallHits(.4,.85,3.4,4.8,.22),false);
 T.registerDecks([]);assert.equal(T.wallHits(.4,.85,.35,1.8,.22),false);
});
test('the dense floor index retains negative-cell boundaries, overlapping heights and slivers',()=>{
 const faces=[];
 for(let j=0;j<60;j++){const y=j*.05;faces.push(-3.9999998,y,-3,-1,y,-3,-1,y,-1);}
 T.registerDecks(faces);
 approx(T.walkFloor(-2,-2),2.95);approx(T.walkFloor(-2,-2,false,1.01),1);
 approx(T.walkFloor(-3,-3),2.95);approx(T.walkFloor(-1,-1),2.95);
 assert.equal(T.walkFloor(-3.9,-1.1),null);
 T.registerDecks([]);
});
