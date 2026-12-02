'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const ctx=vm.createContext({YY:{},Float32Array});
for(const name of ['data','math','geometry','models','footprints','visibility','architecture-v30',
 'landscape-v42','trees-v46','campus-terrain','qiu-north-plaza','qiudeba-lawn-tree']){
 vm.runInContext(fs.readFileSync(path.join(app,'src',name+'.js'),'utf8'),ctx,{filename:name});
}
const Y=ctx.YY,tree=Y.QiudebaLawnTree.records()[0],T=Y.CampusTerrain;
T.configure(JSON.parse(fs.readFileSync(path.join(app,'data/campus-relief.json'),'utf8')));
test('the Qiu canopy lawn root registers to two ground photographs and clears the building and stone paving',()=>{
 assert.equal(tree.id,839283);assert.equal(tree.species,null);
 const sight=[425.909,421.967];
 assert(Math.hypot(tree.point[0]-sight[0],tree.point[1]-sight[1])<tree.rootUncertaintyM);
 for(const [cx,cz,yaw,pixel] of [[423.6626,436.4658,5.681,555],[430.2450,435.8236,343.934,494]]){
  const angle=Math.atan2(sight[0]-cx,cz-sight[1])-yaw*Math.PI/180;
  const imageX=512+384/Math.tan(26*Math.PI/180)*Math.tan(angle);
  assert(Math.abs(imageX-pixel)<3);
 }
 // Use the complete mapped ribbon, including its corner mitres, regardless
 // of which edges a navigation graph exposes. Buttresses are wider than
 // the collision radius and must all finish on the grass side of the walk.
 const way=Y.CAMPUS.features.find(f=>f.properties.id==='way/1149802302');
 const pathMesh=Y.Geo.ribbon(way.geometry.coordinates,way.properties.width,.12);
 const wood=Y.Trees46.geometry(tree.type,tree.id%6).wood;
 let rootReach=0;
 for(let i=0;i<wood.v.length;i+=8)if(wood.v[i+1]<.08)
  rootReach=Math.max(rootReach,Math.hypot(wood.v[i],wood.v[i+2])*tree.crownRadius/.48418317);
 let oldOnPath=false;
 for(let i=0;i<pathMesh.v.length;i+=24){
  const tri=[0,8,16].map(j=>[pathMesh.v[i+j],pathMesh.v[i+j+2]]);
  const ring=[...tri,tri[0]];
  oldOnPath||=Y.Footprints.insideRing(sight,ring);
  assert(!Y.Footprints.insideRing(tree.point,ring));
  for(let j=1;j<ring.length;j++)assert(Y.Footprints.distSegment(tree.point,ring[j-1],ring[j])>rootReach+.07);
 }
 assert(oldOnPath);
 const building=Y.CAMPUS.features.find(f=>f.properties.pickId===2);
 const rings=[...Y.Footprints.polygons(building.geometry).flat(),...Y.QiuNorthPlaza.cutPolygons];
 for(const ring of rings){
  assert(!Y.Footprints.insideRing(tree.point,[...ring,ring[0]]));
  for(let i=0;i<ring.length;i++)assert(Y.Footprints.distSegment(tree.point,ring[i],ring[(i+1)%ring.length])>tree.crownRadius);
 }
});
test('the one canopy and its low forks share a rooted transform, crown envelope and original distance meshes',()=>{
 const api=Y.QiudebaLawnTree,treeMesh=Y.Trees46.geometry('broad',3);
 const xyz=(m,v,i)=>Y.M.apply(m,[v[i],v[i+1],v[i+2],1]);
 let top=0,radius=0,wood,woodMatrix;
 for(const part of ['wood','shade','light']){
  const geo=treeMesh[part],key='tree46-broad-3-'+part,base=new Float32Array(28);
  base.set(Y.M.identity());base.set([.45,.42,.38,1,part==='wood'?6:45,800007,0,0,0,0,1,1],16);
  const spatial=Y.Visibility.prepare(base,geo),result=api.fit(key,base,spatial,geo),added=result.data.subarray(28);
  assert.deepEqual(result.data.subarray(0,28),base);assert.deepEqual(result.spatial.subarray(0,5),spatial);
  assert.equal(added[21],tree.id);assert.equal(added[19],part==='wood'?1:7);
  assert.deepEqual(result.spatial.subarray(5),Y.Visibility.prepare(added,geo));assert.equal(geo.qualityLods.length,2);
  assert.equal(api.fit(key,result.data,result.spatial,geo),null);
  assert.equal(api.fit(key.replace('broad','spreading'),base,spatial,geo),null);
  T.place(key,result.data,result.spatial,geo,false);
  assert(Math.abs(added[13]-T.ground(...tree.point))<.001);
  if(part==='wood'){wood=geo;woodMatrix=added;continue;}
  for(let i=0;i<geo.v.length;i+=8){const p=xyz(added,geo.v,i);
   top=Math.max(top,p[1]-added[13]);radius=Math.max(radius,Math.hypot(p[0]-added[12],p[2]-added[14]));}
 }
 assert(Math.abs(top-tree.height)<.001&&Math.abs(radius-tree.crownRadius)<.001);
 api.emit({add(key,g,matrix,colour,props){
  assert.equal(key,'qiu-visitor-lawn-low-forks');assert.equal(props[1],tree.id);assert.equal(g.v.length/24,96);
  const row=new Float32Array(28);row.set(matrix);row.set(props,20);T.place(key,row,Y.Visibility.prepare(row,g),g,false);
  assert(Math.abs(row[13]-woodMatrix[13])<.001);
  const vertices=[];for(let i=0;i<wood.v.length;i+=8)vertices.push(xyz(woodMatrix,wood.v,i));
  for(const branch of [0,1]){
   const ends=g.v.slice(branch*48*24,(branch+1)*48*24),heights=ends.filter((_,i)=>i%8===1);
   for(const y of [Math.min(...heights),Math.max(...heights)]){
    const joint=[];for(let i=0;i<ends.length;i+=8)if(ends[i+1]===y)joint.push(xyz(row,ends,i));
    const distance=Math.min(...joint.map(p=>Math.min(...vertices.map(v=>Math.hypot(p[0]-v[0],p[1]-v[1],p[2]-v[2])))));
    assert(distance<(y>1?.05:.30),'low forks meet the native wood at both ends');
   }
  }
 }});
});
