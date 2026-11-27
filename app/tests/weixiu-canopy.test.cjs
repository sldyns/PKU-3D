'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),scene=path.join(root,'assets/runtime-v46/scene');
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'));
const hash=value=>require('node:crypto').createHash('sha256').update(JSON.stringify(value)).digest('hex');
const survey=read(path.join(root,'data/weixiu-canopy.json'));
const ctx=vm.createContext({YY:{},Float32Array,Map,Set});
vm.runInContext(fs.readFileSync(path.join(root,'src/canopy-survey.js'),'utf8'),ctx);
const originals=read(path.join(scene,'manifest.json')).campus.trees;
const layout=weixiu=>ctx.YY.CanopySurvey.layout({heights:[],crowns:[],weixiu},originals,()=>0);
test('six registered Weixiu crown groups retain their evidence, unknown species and independent IDs',()=>{
 const registered=survey.trees.slice(0,6);
 assert.equal(hash(registered),'aae5f80fb7ecfd985227ac13fefc6251d1ae8a2c507c38b4cbcdecf212ac6af8');
 const result=layout({...survey,trees:registered}),groups=result.trees.filter(tree=>tree.zone==='weixiu-observed');
 assert.equal(groups.length,6);
 for(const row of registered){
  const group=groups.find(tree=>tree.observationKey===row.observationKey);
  assert.ok(group);assert.equal(group.id,row.id);assert.equal(group.species,null);
  assert.equal(group.height,row.height);assert.equal(group.rootUncertaintyM,row.rootUncertainty);
  assert.ok(group.crownRadius*2>=row.range[0]&&group.crownRadius*2<=row.range[1]);
  assert.ok(group.rootEvidence.includes('canopy2019'));
  assert.ok(group.rootEvidence.filter(k=>k.startsWith('sat')&&survey.sources[k]?.date).length>=2);
 }
 const first=survey.trees[0];
 assert.throws(()=>layout({...survey,trees:[first,first]}),/identifier/);
 assert.throws(()=>layout({...survey,trees:[{...first,evidence:['missing']}]}),/evidence/);
});
test('every fitted crown has a native lower-wood obstacle and terrain root contact after the relief bake',
 {skip:!fs.existsSync(path.join(scene,'relief-walkways.json'))},()=>{
 const walls=read(path.join(scene,'relief-walkways.json')).obstacles.regions;
 const trees=read(path.join(scene,'relief-effective.json')).campus.trees;
 const fits=read(path.join(scene,'relief-tree-roots.json')).roots;
 const previous=trees.slice(0,1441),previousIds=new Set(previous.map(tree=>tree.id));
 assert.equal(hash(previous),'239816d91d4376c2ac7dcba97c5c9f476746cb626462911ec300bb3c753ac37b');
 assert.equal(hash(fits.filter(fit=>previousIds.has(fit[0]))),'ba2e98234525b529791c894c39a92228554f478a4288e20bd8f8e0cb8fb5193a');
 assert.equal(hash(walls.filter(wall=>previousIds.has(wall.owner))),'ef8bf182bc75ebc14e18a948edeccd2651640309bcb66d9140a756ddd15ba665');
 for(const row of survey.trees){
  assert.ok(trees.some(tree=>tree.id===row.id&&tree.observationKey===row.observationKey));
  const owned=walls.filter(region=>region.owner===row.id);
  assert.equal(owned.length,1);assert.ok(owned[0].mesh.indexCount>=3);
  assert.ok(fits.some(fit=>fit[0]===row.id));
 }
});

test('four source-located bank groups follow the 1,441 registered trees in their original order',()=>{
 const campus=read(path.join(root,'data/campus-canopy.json'));
 const plan=ctx.YY.CanopySurvey.layout({...campus,weixiu:survey},originals,()=>0);
 const registered=plan.trees.slice(0,1441);
 assert.equal(hash(registered),'8a97af5d18bbc6b496d652ba35b3c2667e26bdcedc1ab5817f2ea9a4183080ca');
 const added=Array.from(plan.trees.slice(registered.length));
 const expected=[
  [870671,-591,-164,17,13.868],
  [870672,-573,-168,16,13.359],
  [870673,-588,-300.5,13,10.867],
  [870675,-514,-175,15,12.518],
 ];
 assert.equal(added.length,expected.length);
 for(const [i,[id,x,z,height,diameter]] of expected.entries()){
  const tree=added[i],row=survey.trees[i+6],site=row.siteObservation;
  assert.equal(tree.id,id);assert.equal(row.id,id);assert.deepEqual([...tree.point],[x,z]);
  assert.equal(tree.height,height);assert.ok(Math.abs(tree.crownRadius*2-diameter)<.00051);
  assert.equal(tree.rootUncertaintyM,4);assert.equal(tree.species,null);
  assert.equal(tree.zoneLabel,'蔚秀园'+site.name);assert.equal(tree.basis,site.interpretation+site.rootBasis);
  assert.equal(site.tile.zoom,19);assert.equal(site.heightSourceDate,'2019-10-01');
  assert.equal(site.positionLonLat.length,2);assert.ok(site.interpretation);
  const [lon,lat]=site.positionLonLat,worldPixels=256*2**site.tile.zoom;
  const u=Math.round((lon+180)/360*worldPixels);
  const v=Math.round((1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)/2*worldPixels);
  assert.deepEqual([site.tile.column,site.tile.row,...site.tile.pixel],[Math.floor(u/256),Math.floor(v/256),u%256,v%256]);
  assert.deepEqual(Object.keys(site.imageAbsoluteAccuracyM).sort(),row.evidence.filter(k=>k.startsWith('sat')).sort());
 }
 assert.equal(new Set(survey.trees.slice(6).map(row=>row.template)).size,4);
 assert.ok(!plan.trees.some(tree=>tree.id===870674));
});

for(const [stage,previousHash] of [
 ['canopy','99ca5d4d02e6f7e431a50a63bfda6039158e070874d841d954b6eb484218cc61'],
 ['relief','9c0caf3e8582ed8a4269b3264ffec3c6de00d184bbd83bde8935d73e48080811'],
]){
 const file=path.join(scene,stage+'-effective.json');
 test(stage+' retains the original instance and visibility bytes in all 78 tree buckets',
  {skip:!fs.existsSync(file)},()=>{
   const manifest=read(file),chunks=new Map();
   const digest=bytes=>require('node:crypto').createHash('sha256').update(bytes).digest('hex');
   function bytes(ref){
    const meta=manifest.chunks[ref.chunk];
    if(!chunks.has(ref.chunk)){
     const input=require('node:zlib').gunzipSync(fs.readFileSync(path.join(scene,meta.file)));
     let raw=input;
     if(meta.shuffle){
      raw=Buffer.alloc(input.length);let cursor=0;
      for(let lane=0;lane<meta.shuffle;lane++){
       for(let i=lane;i<raw.length;i+=meta.shuffle)raw[i]=input[cursor++];
      }
     }
     chunks.set(ref.chunk,raw);
    }
    return chunks.get(ref.chunk).subarray(ref.offset,ref.offset+4*ref.length);
   }
   const previous=[],addedParts=new Map();
   for(const bucket of manifest.buckets){
    if(!bucket.key.startsWith('tree46-'))continue;
    const match=/^tree46-broad-(0|5)-(wood|light|shade)$/.exec(bucket.key);
    if(!match){previous.push([bucket.key,bucket.count,bucket.dataHash,bucket.spatialHash]);continue;}
    const expected=match[1]==='0'?[870672,870675]:[870671,870673];
    const count=bucket.count-expected.length,data=bytes(bucket.data),spatial=bytes(bucket.spatial);
    assert.equal(data.length,bucket.count*28*4);assert.equal(spatial.length,bucket.count*5*4);
    for(const [i,id] of expected.entries()){
     assert.equal(data.readFloatLE(4*((count+i)*28+21)),id);
     addedParts.set(id,(addedParts.get(id)||0)+1);
    }
    previous.push([bucket.key,count,digest(data.subarray(0,count*28*4)),digest(spatial.subarray(0,count*5*4))]);
   }
   assert.deepEqual([...addedParts.values()],[3,3,3,3]);
   assert.equal(previous.length,78);assert.equal(hash(previous),previousHash);
  });
}
