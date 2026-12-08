'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),scene=path.join(root,'assets/runtime-v46/scene');
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'));
const hash=value=>require('node:crypto').createHash('sha256').update(JSON.stringify(value)).digest('hex');
const survey=read(path.join(root,'data/weixiu-canopy.json'));
const ctx=vm.createContext({YY:{},Float32Array,Map,Set});
vm.runInContext(fs.readFileSync(path.join(root,'src/canopy-survey.js'),'utf8'),ctx);
// Reconstruct the signed pre-promenade records while checking the exact
// new values first. All other catalogue fields and native bytes still enter
// the original Weixiu baselines below, including the last seven stands.
const teaching=read(path.join(__dirname,'fixtures/teaching-tree-changes.json'));
// Reconcile the two physical exports at Yiyuan Road before replaying the older
// campus-wide signatures. Only native Y coordinates and hardwood root sectors
// may vary. Reordering records or altering an unlisted byte still fails.
const roadGrade=read(path.join(__dirname,'fixtures/yiyuan-tree-grade.json'));
const roadTin=read(path.join(root,'data/campus-relief.json'));
const graded=hash(roadTin)!==roadGrade.priorTin;
// Frozen parent heights and root fits for the 78 trees whose real relief rows
// changed with the satellite-constrained Yiyuan Road surface.
const satelliteReference=read(path.join(__dirname,'fixtures/yiyuan-satellite-tree-grade.json'));
let terrain,garden,satellite;
function satelliteGrade(){
 return satellite??=require('./yannan-tree-grade.cjs')(root,roadTin,satelliteReference);
}
function gardenGrade(){
 return garden??=require('./yannan-tree-grade.cjs')(root,roadTin,undefined,satelliteGrade());
}
function verifyRoadRows(key,data,spatial){
 const changes=roadGrade.changes[key];
 if(!changes)return;
 if(!terrain){
  const context=vm.createContext({YY:{}});
  vm.runInContext(fs.readFileSync(path.join(root,'src/campus-terrain.js'),'utf8'),context);
  terrain=context.YY.CampusTerrain;
  terrain.configure(roadTin);
 }
 for(const [index,id,fields] of changes){
  const offset=index*112;
  assert.equal(data.readFloatLE(offset+84),id);
  const x=data.readFloatLE(offset+48),z=data.readFloatLE(offset+56);
  assert.equal(data.readFloatLE(offset+52),Math.fround(gardenGrade().previousTree(id)?.old??satelliteGrade().previousTree(id)?.old??terrain.height(x,z)),key+' root '+id);
  for(const [slot,before,after] of fields){
   assert.ok(slot===13||slot===29||(key.endsWith('-wood')&&[19,24,25,26,27].includes(slot)));
   const isSpatial=slot===29,buffer=isSpatial?spatial:data;
   const at=isSpatial?index*20+4:offset+4*slot;
   assert.equal(buffer.readUInt32LE(at),after,key+' ID '+id+' field '+slot);
   buffer.writeUInt32LE(before,at);
  }
 }
}
function previousRoadRoots(fits){
 const changed=new Map(roadGrade.roots.map(([id,before,after])=>[id,{before,after}]));
 const previous=[];
 for(const fit of fits){
  const record=changed.get(fit[0]);
  if(!record){previous.push(fit);continue;}
  assert.deepEqual(fit,record.after);
  changed.delete(fit[0]);
  if(record.before)previous.push(record.before);
 }
 assert.equal(changed.size,0);
 return previous;
}
const dining=read(path.join(__dirname,'fixtures/changchun-tree-rows.json'));
// These two existing native landscape trees were registered to the Beigong stair flanks.
const officeTrees=[
 {id:805420,index:882,point:[-318.24,-142.36],old:[-338,-137],
  tree:'ac95b014548d4194cd65956e9bd8c3693565f7cb522898fd16de7febc1acf6e1',wall:'078f11fff9d8bcb85ec37631720b2d53049aae4e65d0cf4ebbdd364b86501b24'},
 {id:805421,index:883,point:[-318.23,-151.13],old:[-338.3,-154.5],
  tree:'bdfd4f7e769f4901b7938bc88bd2709b7f7155f0ddb7b5bc56364e1f913cd145',wall:'82508cd74ddfa98dd250c095b8460973dd29f70de989f9ad9eebea9fc610b4f5'}
];
const shoreTree=read(path.join(__dirname,'fixtures/shore-tree-850242.json'));
const cijiBank=read(path.join(__dirname,'fixtures/ciji-bank-root-contact.json'));
const shoreWillows=read(path.join(__dirname,'fixtures/west-shore-willow-rows.json'));
// Previously neutral root ends that now meet planted soil at every quality.
const willowTipFits=new Map([
 [800011,[[2,-29],[3,-28],[5,-29]]],
 [850209,[[3,-26]]]
]);
const courtyardConifers=read(path.join(__dirname,'fixtures/zhai-courtyard-tree-rows.json'));
// Verify transferred instance and visibility bytes before replaying their original buckets and order.
function previousTreeParts(fixture,key,data,spatial){
 const splice=(buf,start,size,replacement)=>Buffer.concat([buf.subarray(0,start),replacement,buf.subarray(start+size)]);
 for(const [i,id,digest] of fixture.remove[key]||[]){
  const row=data.subarray(i*112,(i+1)*112),bounds=spatial.subarray(i*20,(i+1)*20);
  assert.equal(row.readFloatLE(84),id);
  assert.equal(require('node:crypto').createHash('sha256').update(row).update(bounds).digest('hex'),digest);
  data=splice(data,i*112,112,Buffer.alloc(0));spatial=splice(spatial,i*20,20,Buffer.alloc(0));
 }
 for(const [i,id,instance,bounds] of fixture.insert[key]||[]){
  const row=Buffer.from(instance,'base64'),sphere=Buffer.from(bounds,'base64');
  assert.equal(row.length,112);assert.equal(sphere.length,20);assert.equal(row.readFloatLE(84),id);
  data=splice(data,i*112,0,row);spatial=splice(spatial,i*20,0,sphere);
 }
 return [data,spatial];
}
const xiaoyunTree=read(path.join(__dirname,'fixtures/xiaoyun-tree-row.json'));
const boyaApronTree=read(path.join(__dirname,'fixtures/boya-apron-tree-row.json'));
const academicYard=read(path.join(__dirname,'fixtures/academic-yard-tree-rows.json'));
// This single east walk root tip meets the new brick surface at all three LODs.
const frontage=read(path.join(__dirname,'fixtures/southeast-frontage-tree-rows.json'));
const previousCanopy='ea342f025e195a7bc46c6165e43e6126866b7423dc0895b040a787f55192c9a4';
const hasFrontageTrees=manifest=>manifest.canopySource!==previousCanopy&&fs.existsSync(path.join(root,'data/southeast-frontage-trees.json'));
const northeast=read(path.join(__dirname,'fixtures/northeast-frontage-tree-rows.json'));
const southeastOnly='150f65e97a7a35df17da35797b559a31a3c3dd775785b9d32fb15ef36f5ce29f';
const hasNortheastTrees=manifest=>hasFrontageTrees(manifest)&&manifest.canopySource!==southeastOnly&&
 fs.existsSync(path.join(root,'data/northeast-frontage-trees.json'));
const eastWalkRoot={
 bucket:'tree46-broad-1-wood',
 row:[69,850193,'36fb2d9723b2da9465817144b80883cfd050aabf0491022a5b503997a1ea046a',[[24,3180423283],[27,3178879779]]],
 before:[850193,-71,-71,-61,-61,-62],after:[850193,52,-71,-61,-61,-62,22]
};
const hasEastWalk=manifest=>manifest.buckets.some(b=>b.key==='site-walk-east-frontage-paving');
const dormGinkgos=read(path.join(__dirname,'fixtures/dorm31-ginkgo-rows.json'));
// Verify the full fitted instance and sphere before replaying changed binary32 words.
function previousFittedRows(key,data,spatial,changes){
 for(const [index,id,fitted,prior] of changes){
  const row=data.subarray(index*112,(index+1)*112),sphere=spatial.subarray(index*20,(index+1)*20);
  assert.equal(row.readFloatLE(84),id);
  const digest=require('node:crypto').createHash('sha256').update(row).update(sphere).digest('hex');
  assert.equal(digest,fitted,key+' '+id);
  for(const [slot,bits] of prior){
   if(slot<28)row.writeUInt32LE(bits,slot*4);
   else sphere.writeUInt32LE(bits,(slot-28)*4);
  }
 }
}
const hasDining=fs.existsSync(path.join(root,'data/changchun-dining-tree.json'));
const scienceLawnIds=[839260,839264,839262];
const isScienceLawn=id=>scienceLawnIds.includes(id);
const streetTrees=read(path.join(__dirname,'fixtures/street-tree-additions.json'));
const streetTreeIds=new Set(streetTrees.trees.map(([,id])=>id));
const hasStreetTrees=manifest=>manifest.buckets.some(b=>b.key==='site-walk-jiayuan-tree-grates');
const langrunBank=read(path.join(__dirname,'fixtures/langrun-bank-tree-rows.json'));
const langrunIds=new Set(langrunBank.trees.map(([,id])=>id));
// The first west-bank package still carried the original grove coordinates.
const beforeBankTrees='d9f17b6642ff4e7840d9d98c17aedb8f2187c13aa62ebabc88e15ad55f401244';
const hasLangrunTrees=m=>m.siteSource!==beforeBankTrees&&m.buckets.some(b=>b.key==='langrun-north-footbridge-deck');
const yingjieId=839273;
const hasYingjiePlaza=manifest=>manifest.buckets.some(b=>b.key==='yingjie-plaza-flags');
// Before removing the grass triangles under the Science One stair, the
// second root tip of its west-verge tree needed no correction.
function hasScienceApronCut(manifest){
 if(!hasYingjiePlaza(manifest))return false;
 const grass=manifest.buckets.find(b=>b.key==='mapped-green-pond-ground-cut-4');
 return manifest.meshes[grass.mesh].hash!=='ae5d9258232b943cc3df5837b87c2a8642c16c579bb3c31e8d6d301f26e84cf1';
}
const yingjieNativeRows={
 'tree46-broad-5-wood':'04befbf78ada60ae8ea78d94be5e9d53358a6b887ca7d742efbeb101279709d2',
 'tree46-broad-5-shade':'6be09bf7c10e6788a86af02232d19b23059b6ba218b16185840e391e44af5816',
 'tree46-broad-5-light':'010ff289d19c0532874e0ee9f73dc6f02bf2b70790a087e236823711a12687be'
};
function historicalTrees(trees,stage,manifest){
 if(manifest&&hasStreetTrees(manifest)){
  const start=trees.length-streetTrees.trees.length;
  assert.deepEqual(trees.slice(start).map((t,i)=>[start+i,t.id,hash(t)]),streetTrees.trees);
  trees=trees.slice(0,start);
 }
 if(manifest&&hasLangrunTrees(manifest)){
  trees=trees.slice();
  for(const [i,id,signature,prior] of langrunBank.trees){
   assert.equal(trees[i].id,id);assert.equal(hash(trees[i]),signature);
   trees[i]={...trees[i],...prior};
  }
 }
 if(manifest&&hasYingjiePlaza(manifest)){
  assert.equal(trees.at(-1).id,yingjieId);
  assert.equal(hash(trees.at(-1)),'e0f3b57de0f4b2d6af8748c23c2ad3fa75400059b36802aa17eefa7c636d334f');
  trees=trees.slice(0,-1);
 }
 if(stage==='relief'){
  assert.deepEqual(trees.slice(-3).map(t=>t.id),scienceLawnIds);
  trees=trees.slice(0,-3);
 }
 for(const [last,count,record] of [[871012,9,northeast[stage]],[871003,2,frontage.stages[stage]]]){
  if(trees.at(-1)?.id!==last)continue;
  assert.equal(record.trees.length,count);
  for(const [index,id,signature] of record.trees){
   assert.equal(trees[index].id,id);assert.equal(hash(trees[index]),signature);
  }
  trees=trees.slice(0,-count);
 }
 const [yardIndex,yardId,yardHash]=academicYard.additions[stage].tree;
 if(trees.at(-1)?.id===yardId){
  assert.equal(trees.length-1,yardIndex);assert.equal(hash(trees.at(-1)),yardHash);
  trees=trees.slice(0,-1);
 }
 if(trees.at(-1)?.id===dining.id){
  assert.equal(trees.length-1,dining.stages[stage].index);
  assert.equal(hash(trees.at(-1)),dining.stages[stage].treeHash);
  trees=trees.slice(0,-1);
 }
 assert.equal(trees.length,1453);
 trees=Array.from(trees);
 for(const office of officeTrees){
  assert.equal(trees[office.index].id,office.id);
  assert.equal(hash(trees[office.index]),office.tree);
  trees[office.index]=originals[office.index];
 }
 if(stage==='relief')for(const [index,id,fitted] of dormGinkgos.trees){
  assert.equal(trees[index].id,id);assert.equal(hash(trees[index]),fitted);
  assert.equal(originals[index].id,id);trees[index]=originals[index];
 }
 if(stage==='relief')for(const [i,id,fitted,before] of [...courtyardConifers.trees,xiaoyunTree.tree,boyaApronTree.tree,...academicYard.trees,...shoreWillows.trees]){
  assert.equal(trees[i].id,id);assert.equal(hash(trees[i]),fitted);trees[i]={...trees[i],...before};
 }
 const tree=trees[teaching.treeIndex],reference=teaching.stages[stage];
 assert.equal(tree.id,teaching.newId);assert.equal(hash(tree),reference.newTree);
 const previous=trees.filter((_,i)=>i!==teaching.treeIndex).map(t=>{
  const fit=stage==='relief'&&teaching.positions[t.id];
  if(!fit)return t;
  assert.deepEqual([...t.point],fit.new);assert.equal(t.basis,teaching.newBasis);
  return {...t,point:fit.old,basis:teaching.oldBasis};
 });
 assert.equal(hash(previous),reference.trees);
 return previous;
}
function historicalRoots(fits,manifest){
 // Verify the three refitted roots against the corrected Ciji shoreline,
 // then compare the rest of the export with the original campus signatures.
 fits=fits.slice();
 for(const [before,after] of cijiBank.roots){
  const i=fits.findIndex(row=>row[0]===after[0]);
  assert.deepEqual(fits[i],after);fits[i]=before;
 }
 if(hasStreetTrees(manifest)){
  const added=fits.flatMap((r,i)=>streetTreeIds.has(r[0])?[[i,r]]:[]);
  assert.deepEqual(added,streetTrees.roots);
  fits=fits.filter(r=>!streetTreeIds.has(r[0]));
 }
 if(hasLangrunTrees(manifest)){
  fits=fits.slice();
  for(const [i,prior,fitted] of langrunBank.roots){
   assert.deepEqual(fits[i],fitted);fits[i]=prior;
  }
 }
 if(hasScienceApronCut(manifest)){
  const i=fits.findIndex(r=>r[0]===800771);
  assert.deepEqual(fits[i],[800771,0,-24,-32,0,0]);
  fits=fits.slice();fits[i]=[800771,0,0,-32,0,0];
 }
 if(hasYingjiePlaza(manifest)){
  assert.deepEqual(fits.filter(r=>r[0]===yingjieId),[[yingjieId,0,0,-14,0,0]]);
  fits=fits.filter(r=>r[0]!==yingjieId);
 }
 assert.deepEqual(fits.filter(r=>isScienceLawn(r[0])).map(r=>r[0]).sort(),scienceLawnIds.slice().sort());
 fits=fits.filter(r=>!isScienceLawn(r[0]));
 fits=fits.map(fit=>{
  const tips=willowTipFits.get(fit[0]);if(!tips)return fit;
  const prior=fit.slice();
  for(const [sector,mm] of tips){assert.equal(fit[sector],mm);prior[sector]=0;}
  return prior;
 });
 fits=satelliteGrade().historicalRoots(fits);
 for(const [active,count,record] of [[hasNortheastTrees(manifest),9,northeast.relief],[hasFrontageTrees(manifest),2,frontage.stages.relief]]){
  if(!active)continue;
  assert.equal(record.roots.length,count);
  for(const [index,root] of record.roots)assert.deepEqual(fits[index],root);
  const ids=new Set(record.trees.map(([,id])=>id));
  fits=fits.filter(row=>!ids.has(row[0]));
 }
 if(manifest.buckets.some(b=>b.key==='site-walk-south-frontage-station')){
  const index=fits.findIndex(row=>row[0]===850503);
  assert.ok(index>=0);assert.deepEqual(fits[index],northeast.station.after);
  fits=fits.slice();fits[index]=northeast.station.before;
 }
 if(hasEastWalk(manifest)){
  const index=fits.findIndex(row=>row[0]===850193);
  assert.ok(index>=0);assert.deepEqual(fits[index],eastWalkRoot.after);
  fits=fits.slice();fits[index]=eastWalkRoot.before;
 }
 const {before,after}=academicYard.roots;
 const yardIds=new Set([...before,...after].map(([,row])=>row[0]));
 for(const [i,row] of after)assert.deepEqual(fits[i],row);
 assert.equal(fits.filter(row=>yardIds.has(row[0])).length,after.length);
 fits=fits.filter(row=>!yardIds.has(row[0]));
 for(const [i,row] of before)fits.splice(i,0,row);
 const [index,prior,currentRoot]=boyaApronTree.root;
 assert.deepEqual(fits[index],currentRoot);
 fits=fits.slice();fits[index]=prior;
 const [oldIndex,newIndex,root]=shoreTree.root;
 assert.deepEqual(fits[newIndex],root);assert.equal(root[0],shoreTree.id);
 fits.splice(newIndex,1);fits.splice(oldIndex,0,root);
 const roots=[...dormGinkgos.roots,...courtyardConifers.roots,...xiaoyunTree.roots,...shoreWillows.roots].sort((a,b)=>a[0]-b[0]);
 const owners=new Set(roots.map(([,prior])=>prior[0]));
 const current=fits.filter(row=>owners.has(row[0]));
 const fitted=roots.filter(r=>r[2]).sort((a,b)=>a[3]-b[3]);
 assert.deepEqual(current,fitted.map(r=>r[2]));
 for(const [,,record,index] of fitted)assert.deepEqual(fits[index],record);
 fits=fits.filter(row=>!owners.has(row[0]));
 for(const [index,prior] of roots)fits.splice(index,0,prior);
 fits=gardenGrade().historicalRoots(fits);
 if(hasDining){
  assert.deepEqual(fits.filter(fit=>fit[0]===dining.id),[dining.fit]);
  fits=fits.filter(fit=>fit[0]!==dining.id);
 }
 if(graded)fits=previousRoadRoots(fits);
 const updates=new Map(teaching.roots.map(r=>[r.id,r]));
 const previous=[];
 for(const fit of fits){
  const update=updates.get(fit[0]);
  if(!update){previous.push(fit);continue;}
  assert.deepEqual(fit,update.new);updates.delete(fit[0]);
  if(update.old)previous.push(update.old);
 }
 assert.equal(updates.size,0);
 return previous;
}
function historicalWalls(walls,manifest){
 if(hasStreetTrees(manifest)){
  const added=walls.flatMap((r,i)=>streetTreeIds.has(r.owner)?[[i,r.owner,hash(r)]]:[]);
  assert.deepEqual(added,streetTrees.walls);
  walls=walls.filter(r=>!streetTreeIds.has(r.owner));
 }
 if(hasLangrunTrees(manifest)){
  const added=walls.flatMap((w,i)=>langrunIds.has(w.owner)?[[i,w.owner,hash(w)]]:[]);
  assert.deepEqual(added,langrunBank.walls);
  walls=walls.filter(w=>!langrunIds.has(w.owner));
 }
 if(hasYingjiePlaza(manifest)){
  const trunk=walls.filter(r=>r.owner===yingjieId);
  assert.deepEqual(trunk.map(hash),['6ba413ee7133e0f5211941393669bcb01c575459e520d1ec2f7a380e436d4856']);
  walls=walls.filter(r=>r.owner!==yingjieId);
 }
 // These five doorways add building walls to the same packed obstacle stream.
 // Verify their order before recovering the shoreline fixture's original indices.
 const courtDoors=[117,296,308,312,397];
 const doorRegions=walls.filter(w=>courtDoors.includes(w.owner));
 if(doorRegions.length){
  assert.deepEqual(doorRegions.map(w=>w.owner),courtDoors);
  walls=walls.filter(w=>!courtDoors.includes(w.owner));
 }
 assert.deepEqual(walls.filter(w=>isScienceLawn(w.owner)).map(w=>w.owner).sort(),scienceLawnIds.slice().sort());
 walls=walls.filter(w=>!isScienceLawn(w.owner));
 // The First Gym stair, Yingjie entrance and market stair insert three
 // building regions before the historically numbered shoreline records.
 const entryOwners=new Set([115,184,876]);
 const laterEntries=walls.filter(w=>entryOwners.has(w.owner));
 if(laterEntries.length){
  assert.deepEqual(laterEntries.map(w=>w.owner),[115,184,876]);
  walls=walls.filter(w=>!entryOwners.has(w.owner));
 }
 // The five earlier entrances contribute architectural collision regions
 // before the retained shoreline rows. Compare indices in the historical stream.
 const entrances=new Set([138,182,200,224,389]);
 const inserted=walls.filter(w=>entrances.has(w.owner));
 if(inserted.length){
  assert.deepEqual(inserted.map(w=>w.owner),[200,389,138,182,224]);
  walls=walls.filter(w=>!entrances.has(w.owner));
 }
 const posts=walls.flatMap((w,i)=>w.owner===0?[[i,hash(w)]]:[]);
 assert.deepEqual(posts,shoreTree.posts);
 const postIndices=new Set(shoreTree.posts.map(([i])=>i));
 walls=walls.filter((_,i)=>!postIndices.has(i));
 const shoreIds=new Set(shoreWillows.walls.map(([,id])=>id));
 const fitted=walls.flatMap((w,i)=>shoreIds.has(w.owner)?[[i,w.owner,hash(w)]]:[]);
 assert.deepEqual(fitted,shoreWillows.walls);
 walls=walls.filter(w=>!shoreIds.has(w.owner));
 const {tree:[,id],wall}=xiaoyunTree;
 assert.deepEqual(walls.filter(w=>w.owner===id).map(hash),[wall]);
 walls=walls.filter(w=>w.owner!==id);
 const targets=new Set(Object.keys(teaching.walls).map(Number));
 const officeTargets=new Map(officeTrees.map(tree=>[tree.id,tree.wall]));
 const previous=walls.filter(wall=>{
  if(officeTargets.has(wall.owner)){
   assert.equal(hash(wall),officeTargets.get(wall.owner));
   officeTargets.delete(wall.owner);
   return false;
  }
  if(!Object.hasOwn(teaching.walls,wall.owner))return true;
  assert.ok(targets.delete(wall.owner));assert.equal(hash(wall),teaching.walls[wall.owner]);
  return false;
 });
 assert.equal(officeTargets.size,0);assert.equal(targets.size,0);
 return previous;
}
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
 const manifest=read(path.join(scene,'relief-effective.json'));
 const walls=historicalWalls(read(path.join(scene,'relief-walkways.json')).obstacles.regions,manifest);
 const trees=historicalTrees(manifest.campus.trees,'relief',manifest);
 const fits=historicalRoots(read(path.join(scene,'relief-tree-roots.json')).roots,manifest);
 const allPrior=trees.slice(0,1445),allPriorIds=new Set(allPrior.map(tree=>tree.id));
 assert.equal(hash(allPrior),'3f4e7ef4be16d7ca95e50262f23355e3263562f66adc88bd62b5ee02a4ae9018');
 assert.equal(hash(fits.filter(fit=>allPriorIds.has(fit[0]))),'2d30e9c89bc44bde9adaa4d8ff6341abb55da5e5520cdcfadf0f154f30a65315');
 assert.equal(hash(walls.filter(wall=>allPriorIds.has(wall.owner))),'bc90992f45b6f9f6fe27088e3c1f6a31132bfbf8d6e058f8d45b4d2f5941e9f9');
 const previous=trees.slice(0,1441),previousIds=new Set(previous.map(tree=>tree.id));
 assert.equal(hash(previous),'239816d91d4376c2ac7dcba97c5c9f476746cb626462911ec300bb3c753ac37b');
 assert.equal(hash(fits.filter(fit=>previousIds.has(fit[0]))),'ba2e98234525b529791c894c39a92228554f478a4288e20bd8f8e0cb8fb5193a');
 assert.equal(hash(walls.filter(wall=>previousIds.has(wall.owner))),'ef8bf182bc75ebc14e18a948edeccd2651640309bcb66d9140a756ddd15ba665');
 for(const row of survey.trees){
  assert.ok(trees.some(tree=>tree.id===row.id&&tree.observationKey===row.observationKey));
  const owned=walls.filter(region=>region.owner===row.id);
  assert.equal(owned.length,1);assert.ok(owned[0].mesh.indexCount>=3);
  const fitted=fits.some(fit=>fit[0]===row.id);
  // The fitter omits a naturally seated root when every sector needs zero shift.
  // The relief mesh test below checks its five terminal rings directly on the soil.
  assert.equal(fitted,row.id!==870684);
 }
});

test('four source-located bank groups follow the 1,441 registered trees in their original order',()=>{
 const campus=read(path.join(root,'data/campus-canopy.json'));
 const plan=ctx.YY.CanopySurvey.layout({...campus,weixiu:survey},originals,()=>0);
 const previous=historicalTrees(plan.trees,'canopy');
 const registered=previous.slice(0,1441);
 assert.equal(hash(registered),'8a97af5d18bbc6b496d652ba35b3c2667e26bdcedc1ab5817f2ea9a4183080ca');
 const added=Array.from(previous.slice(registered.length,1445));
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
 assert.equal(new Set(survey.trees.slice(6,10).map(row=>row.template)).size,4);
 assert.ok(!plan.trees.some(tree=>tree.id===870674));
});

test('seven mature-stand shapes preserve ten existing evidence records and use the same two verified stand boundaries',()=>{
 const additions=survey.trees.slice(10);
 assert.equal(hash(survey.trees.slice(0,10)),'cd0fa1f73271ff6b92381085d7b28e3e84165b7aceaee61a3f8728f50f04a64a');
 assert.deepEqual(additions.map(row=>row.id),[870681,870682,870683,870684,870685,870686,870687]);
 assert.deepEqual(additions.map(row=>row.height),[13,16,15,14,15,16,10]);
 assert.deepEqual(additions.map(row=>row.siteObservation.name),['岛内亭院东侧林分',...Array(6).fill('西南外岸林分')]);
 const groups=layout(survey).trees.slice(-7);
 for(const [i,row] of additions.entries()){
  assert.equal(groups[i].species,null);assert.equal(groups[i].rootUncertaintyM,5);
  assert.equal(groups[i].id,row.id);assert.ok(row.evidence.includes('sat20230914'));
  assert.ok(row.siteObservation.rootBasis);assert.deepEqual([...groups[i].point],row.point);
 }
});

// Compare High root tips with actual support triangles, including packed per-sector offsets.
function assertNaturalRootContact(manifest,wood,instance,bytes,plantedSurface){
 function mesh(bucket){
  const m=manifest.meshes[bucket.mesh],v=bytes(m.buffer),idx=m.indices&&bytes(m.indices);
  const vertex=i=>idx?(m.indexType==='uint16'?idx.readUInt16LE(2*i):idx.readUInt32LE(4*i)):i;
  return {m,v,vertex};
 }
 const pos=(v,i,row)=>[0,1,2].map(axis=>row[12+axis]+[0,1,2].reduce((s,k)=>s+v.readFloatLE(4*(8*i+k))*row[4*k+axis],0));
 const row=b=>Array.from({length:28},(_,k)=>b.readFloatLE(4*k));
 const w=mesh(wood),tree=row(instance),probes=[],seen=new Set();
 const shifts=tree.slice(24,28);
 if(shifts[3]>4095)shifts[3]=(Math.round(shifts[3])%8192-4096)*.001;
 shifts.push(tree[19]+(tree[19]<-96?128:64));
 if(!plantedSurface){assert.equal(tree[21],870684);assert.deepEqual(shifts,[0,0,0,0,0]);}
 for(let i=0;i<w.m.vertexCount;i++){
  const j=w.vertex(i);if(seen.has(j))continue;seen.add(j);
  const tag=w.v.readFloatLE(4*(8*j+6)),tip=w.v.readFloatLE(4*(8*j+7));
  if(tag>.5&&tag<16&&tip>1.5){
   const sector=Math.round(tag)-1,p=pos(w.v,j,tree);p[1]+=shifts[sector];
   probes.push({sector,p,floor:-Infinity});
  }
 }
 const surfaces=[].concat(plantedSurface||['lawn-850-water866-cut','lawn-858-water866-cut','weixiu-west-ground-plate']);
 for(const key of surfaces){
  const b=manifest.buckets.find(v=>v.key===key),ground=mesh(b),data=bytes(b.data);
  for(let n=0;n<b.count;n++){
   const transform=row(data.subarray(112*n));
   for(let i=0;i<ground.m.vertexCount;i+=3){
    const [a,c,d]=[0,1,2].map(k=>pos(ground.v,ground.vertex(i+k),transform));
    const ux=c[0]-a[0],uz=c[2]-a[2],vx=d[0]-a[0],vz=d[2]-a[2],det=ux*vz-uz*vx;
    if(Math.abs(det)<1e-8)continue;
    for(const pt of probes){
     const x=pt.p[0]-a[0],z=pt.p[2]-a[2],u=(x*vz-z*vx)/det,v=(z*ux-x*uz)/det;
     if(u>=0&&v>=0&&u+v<=1)pt.floor=Math.max(pt.floor,a[1]+u*(c[1]-a[1])+v*(d[1]-a[1]));
    }
   }
  }
 }
 assert.ok(probes.length>=15&&probes.every(q=>Number.isFinite(q.floor)));
 for(let k=0;k<5;k++){
  const gap=Math.min(...probes.filter(q=>q.sector===k).map(q=>q.p[1]-q.floor));
  assert.ok(gap>=-.034&&gap<=.018,'terminal sector '+k+' has unsupported clearance '+gap);
 }
}

// Sign every instance and visibility row of the four affected legacy buckets, in place.
function verifyOfficeRows(manifest,bytes,stage){
 const sha=()=>require('node:crypto').createHash('sha256'),other=sha(),fitted=sha(),counts=[[],[]];
 const keys=['cyl8_1','cyl10_0.45','conifer42-needles-805420','conifer42-needles-805421'];
 if(stage==='relief'&&manifest.buckets.some(b=>b.key==='science-court-15-lower-decks')){
  // The three rebuilt roofs shared cyl8_1 with these trees. Removing roof
  // members shifts all following indices. Sign the physical streams in order
  // and compare every unrelated row and sphere to the pre-rebuild stream.
  // The outer stone rings on the rebuilt Alumni Bridge descend with their
  // side vaults. They share the tree cylinder stream. Sign the entire new
  // stream and independently check every other byte against the prior export.
  const deck=manifest.buckets.find(b=>b.key==='alumnibridge1131-deck');
  const fittedArches=deck&&manifest.meshes[deck.mesh].hash==='be72787840faac01257e1ee8618695b3e6b0ebd0f1899d9dbf49ddb26bf15031';
  const scienceFacade=manifest.buckets.some(b=>b.key==='science2-east-elevation-base');
  const yingjie=hasYingjiePlaza(manifest),outsideScience=sha(),outsideYingjie=sha();
  const expected=[
   yingjie?'c279ef7fc6102e9486695f815b4efcbab36446474f3874f62b8af8b8bf0baf0b':scienceFacade?'16464d0b13bd52b67a7f03716475dea9a2a938de32e66705ae31bcfc1850e94b':fittedArches?'f1dd2a0bc163d48c783fb598a85823ab0ced7612d62f3911d571fe6bdadee004':'2d814f0398e949954c75e0970dbf5f1f50804b9e673ee2709d02e3fed81e04e9',
   'b969736ab3e35572cc72a2e6cc397c4943fbe11cabe4a37946af881d7f6be344',
   'a32145c175d4aaabd8cc93b35905dc1d82fbf269e1294463d984a6375301d996',
   '2fd75d68499ad46d80bd02469d583877e7a22d2f83b485d6604b1bad7c12d25a'
  ];
  const roofs=new Set([25,26,133]),unrelated=sha();
  for(const [k,key] of keys.entries()){
   const bucket=manifest.buckets.find(b=>b.key===key),data=bytes(bucket.data),spatial=bytes(bucket.spatial),stream=sha();
   assert.equal(data.length,112*bucket.count);assert.equal(spatial.length,20*bucket.count);
   for(let i=0;i<bucket.count;i++){
    const row=data.subarray(i*112,(i+1)*112),sphere=spatial.subarray(i*20,(i+1)*20);
    stream.update(row).update(sphere);
    // The four extra rows and re-spaced roof members all belong to
    // the Yingjie facade. Sign every other cylinder against the frozen pack.
    if(yingjie&&key==='cyl8_1'){
     if(row.readFloatLE(84)===184)continue;
     outsideYingjie.update(row).update(sphere);
    }
    if(key==='cyl8_1'&&row.readFloatLE(84)!==26)outsideScience.update(row).update(sphere);
    if(key!=='cyl8_1'||roofs.has(row.readFloatLE(84)))continue;
    if(fittedArches&&row.readFloatLE(84)===1131&&Math.abs(row.readFloatLE(92)-.54)<.001){
     const matrix=Buffer.from(row),bounds=Buffer.from(sphere);
     matrix.writeFloatLE(0,52);bounds.writeFloatLE(0,4);
     unrelated.update(matrix).update(bounds);
    }else unrelated.update(row).update(sphere);
   }
   assert.equal(stream.digest('hex'),expected[k],key);
  }
  // Only the 310 Science Two roof-member rows move with the east steps.
  if(yingjie)assert.equal(outsideYingjie.digest('hex'),'5e23fdd8b28786a369676be3d0c0c01ab93c92eb47a3a7ece54a7e2373475358');
  if(scienceFacade)assert.equal(outsideScience.digest('hex'),yingjie?'2587ea1efdc5dcc7b0dc2ca18fe548bc463d032bf23a557b4cae017e134610d5':'0a3113f487bf98f142d25c18ea962759ccf6cc1468e8195b017b97a3067c08ff');
  assert.equal(unrelated.digest('hex'),yingjie?'e68bffd3f15036b5f60de66c40b73fb6defe945ab2fcf741f90d90d7841ecead':fittedArches?'7f24fbd2f78c674c07753b769bff5a92f73ba6b104be8ac1e9c334b12b6a0a5d':'71210bd46ab7d10cd446417fe79432a082c82428ca623ecd35aff81016cc1656');
  return;
 }
 for(const [k,key] of keys.entries()){
  const bucket=manifest.buckets.find(b=>b.key===key),data=bytes(bucket.data),spatial=bytes(bucket.spatial);
  for(const rowCounts of counts)rowCounts[k]=0;
  // The southeast shelter moved its 144 consecutive steel members out of
  // this shared cylinder draw. Replay only those archived rows and spheres.
  const moved=stage==='relief'&&key==='cyl8_1'&&manifest.buckets.some(b=>b.key==='gate766-shelter-frame');
  const archive=frontage.oldGateCylinders;
  const oldRows=moved?require('node:zlib').gunzipSync(Buffer.from(archive.rows,'base64')):null;
  if(moved)assert.equal(oldRows.length,archive.count*132);
  // The climbing rope and one member of the half-moon stele share the
  // cylinder stream with the office trees. Pin their photographed fits, then
  // replay their original rows so the complete legacy digest stays intact.
  const signs=new Map();
  if(stage==='relief'&&key==='cyl8_1'&&manifest.buckets.some(b=>b.key==='one-gym-177-motto-pigment'))
   signs.set(3473,{owner:177,current:'887a9ad837b879bce6aa4de19ff14f938f81e4e98129f0492522baafbc63d2ae',
    original:'bZ9+PAAAAADlX3m7AAAAAAAAAAC4HmlBAAAAAAAAAADlX3k7AAAAAG2ffjwAAAAAI+rmQrgexT8ELZDDAACAP9HQUD/NzEw/ubg4PwAAgD8AAOhBAAAxQwAAAAAAAAAAAAAAAAAAAAAAAIA/AACAPyPq5kIzMw1BBC2Qw8XCB0FvEgM9'});
  if(stage==='relief'&&key==='cyl8_1'&&manifest.buckets.some(b=>b.key==='mei1122-weathered-inscription'))
   signs.set(5665,{owner:1118,current:'d1c085223bedb80c32f47f4374f1fa8ddded41bd58f32c361b8edf15032a389b',
    original:'exzFOtoOQ7wAAAAAAAAAADMzcz+PwvU9AAAAAAAAAAAAAAAAAAAAAKabRDwAAAAAnXzuw/YovD+0ecvDAACAP5STEz+enR0/hoUFPwAAgD8AACBBAMCLRAAAAAAAAAAAAAAAAAAAAAAAAIA/AACAP9A/7sMK18M/tHnLw1lN1z+mm8Q8'});
  for(let i=0,j=0;j<bucket.count+(moved?archive.count:0);j++){
   if(moved&&j>=archive.first&&j<archive.first+archive.count){
    const row=oldRows.subarray((j-archive.first)*132,(j+1-archive.first)*132);
    assert.equal(row.readFloatLE(84),766);other.update(key+'#'+j+':').update(row);continue;
   }
   let row=data.subarray(i*112,(i+1)*112),sphere=spatial.subarray(i*20,(i+1)*20);
   const owner=row.readFloatLE(84);
   if(stage==='relief'&&key==='cyl8_1'&&i===5431){
    // The Democracy and Science sculpture follows its rigid road-side pad.
    row=Buffer.from(row);sphere=Buffer.from(sphere);
    satelliteGrade().historicalPadRow(key,i,1113,4.87,row,sphere);
   }
   const sign=signs.get(i);
   if(sign){
    assert.equal(owner,sign.owner);
    assert.equal(sha().update(row).update(sphere).digest('hex'),sign.current);
    other.update(key+'#'+j+':').update(Buffer.from(sign.original,'base64'));i++;continue;
   }
   const target=officeTrees.findIndex(tree=>owner===tree.id);
   if(target>=0)counts[target][k]++;
   (target>=0?fitted:other).update(key+'#'+j+':').update(row).update(sphere);i++;
  }
 }
 assert.deepEqual(counts,[[54,1,1,0],[54,1,0,1]]);
 assert.equal(other.digest('hex'),stage==='canopy'?'231efed85ae74ca73f21ebc218c84b8edaa1a8303665a8af27e37b2163387eb3':'94a24bd1297188f1d8e1258814f33a39967225601fbecf329f2768974b1192e2');
 assert.equal(fitted.digest('hex'),stage==='canopy'?'60b724d7526b7c8da660d0bfc01bb72adf5db19c1c225d82330dbf883dbca932':'d62c0f5fc9bce2f5805016785fce7fb1785aaa63fb0db1dadf8245847874eec4');
}

test('the Xiaoyun west fork clears the fitted trunk on both path edges',
 {skip:!fs.existsSync(path.join(scene,'relief-walkways.json'))},()=>{
 const context=vm.createContext({YY:{},atob,Float32Array});
 vm.runInContext(fs.readFileSync(path.join(root,'src/campus-terrain.js'),'utf8'),context);
 const terrain=context.YY.CampusTerrain,packet=read(path.join(scene,'relief-walkways.json'));
 const {tree:[i,id,,before]}=xiaoyunTree;
 const tree=read(path.join(scene,'relief-effective.json')).campus.trees[i];
 const regions=packet.obstacles.regions.filter(w=>w.owner===id);
 assert.equal(tree.id,id);assert.equal(tree.height,13);assert.equal(tree.trunkRadius,.351);
 assert.equal(regions.length,1);assert.equal(regions[0].mesh.indexCount,474);
 terrain.configure(roadTin);terrain.registerDecks({obstacles:{version:2,regions}});
 const body=(x,z)=>{const y=terrain.height(x,z);return terrain.wallHits(x,z,y+.23,y+1.68,.22);};
 assert.ok(terrain.fittedPathTrunks.has(id));assert.ok(body(tree.point[0]+.3,tree.point[1]));
 assert.ok(!body(...before.point));
 const a=[-227.05,-91.99],b=[-212.15,-83.52],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
 for(let j=0;j<=86;j++)for(const side of [-1,-.75,-.5,0,.5,.75,1]){
  assert.ok(!body(a[0]+dx*j/86-dz*side/len,a[1]+dz*j/86+dx*side/len));
 }
});

test('Beigong tree owners have native trunk walls at their fitted roots and the former sites are walkable',
 {skip:!fs.existsSync(path.join(scene,'relief-walkways.json'))},()=>{
 const env=vm.createContext({YY:{},Float32Array,atob,performance});
 const source=name=>fs.readFileSync(path.join(root,'src',name+'.js'),'utf8');
 for(const name of ['data','math','geometry','models','footprints','network','architecture-adapter','architecture-v30','landscape-v42','campus-terrain','walk-network'])vm.runInContext(source(name),env);
 const app=source('app-v29');vm.runInContext(app.slice(0,app.indexOf('/* Time-based orbit transitions')),env);
 const Y=env.YY,T=Y.CampusTerrain,packet=read(path.join(scene,'relief-walkways.json'));
 T.configure(roadTin);
 const hit=([x,z])=>{const y=T.height(x,z);return T.wallHits(x+.1,z,y+.23,y+1.68,.22);};
 for(const {id,point,old} of officeTrees){
  const regions=packet.obstacles.regions.filter(r=>r.owner===id);
  assert.equal(regions.length,1);assert.equal(regions[0].mesh.indexCount,120);
  T.registerDecks({obstacles:{version:2,regions}});
  assert.ok(hit(point));assert.ok(!hit(old));assert.ok(!hit([point[0]+1,point[1]]));
 }
 T.registerDecks(packet);
 const walker=Y.WalkNetwork.createWalker(Y.CAMPUS,read(path.join(scene,'relief-effective.json')).campus);
 for(const {point,old} of officeTrees){
  assert.ok(hit(point));assert.ok(!walker.allowed(point));
  assert.ok(!hit(old));assert.ok(walker.allowed(old));assert.ok(walker.enterNearby(old));
  assert.deepEqual([...walker.position],old);
 }
});

for(const [stage,previousHash] of [
 ['canopy','99ca5d4d02e6f7e431a50a63bfda6039158e070874d841d954b6eb484218cc61'],
 ['relief','9c0caf3e8582ed8a4269b3264ffec3c6de00d184bbd83bde8935d73e48080811'],
]){
 const file=path.join(scene,stage+'-effective.json');
 test(stage+' retains the original instance and visibility bytes in all 78 tree buckets',
  {skip:!fs.existsSync(file)},()=>{
   const manifest=read(file),chunks=new Map();
   const newer=hasNortheastTrees(manifest),southern=hasFrontageTrees(manifest),yingjie=hasYingjiePlaza(manifest);
   assert.equal(manifest.campus.trees.length,(hasDining?1455:1454)+(southern?2:0)+(newer?9:0)+(stage==='relief'?scienceLawnIds.length:0)+(yingjie?1:0)+(hasStreetTrees(manifest)?streetTrees.trees.length:0));
   const street=hasStreetTrees(manifest),bank=hasLangrunTrees(manifest),priorTrees=historicalTrees(manifest.campus.trees,stage,manifest);
   assert.equal(hash(priorTrees.slice(0,1445)),stage==='canopy'?'1654cfa2a1143d0039daa870296d695a4eb31432a3caed8169be2fa22db359b9':'3f4e7ef4be16d7ca95e50262f23355e3263562f66adc88bd62b5ee02a4ae9018');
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
     assert.equal(raw.length,meta.rawBytes);assert.equal(digest(raw),meta.sha256);
     chunks.set(ref.chunk,raw);
    }
    return chunks.get(ref.chunk).subarray(ref.offset,ref.offset+4*ref.length);
   }
   verifyOfficeRows(manifest,bytes,stage);
   if(stage==='relief'){
    const willows=manifest.buckets.filter(b=>b.key.startsWith('site-willow-')).map(b=>{
     const rows=Buffer.from(bytes(b.data)),bounds=Buffer.from(bytes(b.spatial));
     previousFittedRows(b.key,rows,bounds,cijiBank.rows[b.key]||[]);
     if(b.key.endsWith('-wood'))for(let i=0;i<b.count;i++){
      const start=i*112,tips=willowTipFits.get(rows.readFloatLE(start+84));
      for(const [sector,mm] of tips||[]){
       const offset=start+4*(sector===5?19:23+sector),tag=sector===5?-128:0;
       assert.equal(rows.readFloatLE(offset),Math.fround(tag+mm/1000));
       rows.writeFloatLE(tag,offset);
      }
     }
     const [data,spatial]=previousTreeParts(shoreWillows,b.key,rows,bounds);
     assert.equal(data.length/112,spatial.length/20);
     return [b.key,data.length/112,digest(data),digest(spatial)];
    });
    assert.equal(willows.length,18);assert.equal(hash(willows),shoreWillows.retained);
   }
   // The fitted shore crown owns three new single-row buckets. Check the
   // physical row, visibility sphere and every LOD before restoring its
   // identical parent instance with the original mesh's visibility sphere.
   const transfers=new Map(),newParts=new Set();
   if(stage==='relief')for(const [prior,key,index,signature,sphere,levels] of shoreTree.parts){
    const b=manifest.buckets.find(item=>item.key===key);assert.equal(b.count,1);
    const row=bytes(b.data),bounds=bytes(b.spatial);assert.equal(row.length,112);assert.equal(bounds.length,20);
    assert.equal(row.readFloatLE(84),shoreTree.id);assert.equal(digest(Buffer.concat([row,bounds])),signature);
    const geometries=[b.mesh,...b.lods].map(i=>{const g=manifest.meshes[i];
     return digest(g.indices?Buffer.concat([bytes(g.buffer),bytes(g.indices)]):bytes(g.buffer));
    });
    assert.deepEqual(geometries,levels);
    transfers.set(prior,{index,row,sphere:Buffer.from(sphere,'base64')});newParts.add(key);
   }
   const previous=[],priorTen=[],full=[],addedParts=new Map(),standParts=[];
   const mature={1:[870681],2:[870683,870684,870686,870687],4:[870685],5:[870682]};
   for(const bucket of manifest.buckets){
    if(!bucket.key.startsWith('tree46-')||newParts.has(bucket.key))continue;
    const type=/^tree46-broad-(\d+)-(wood|light|shade)$/.exec(bucket.key);
    const standIds=(type&&mature[type[1]])||[];
    const bankIds=type?.[1]==='0'?[870672,870675]:type?.[1]==='5'?[870671,870673]:[];
    // Read both physical slices, even for a bucket with no changed trees.
    // The signed whole-table digest also covers all 17 observed Weixiu groups.
    let data=Buffer.from(bytes(bucket.data)),spatial=Buffer.from(bytes(bucket.spatial)),count=bucket.count;
    assert.equal(data.length,count*112);assert.equal(spatial.length,count*20);
    assert.equal(digest(data),bucket.dataHash);assert.equal(digest(spatial),bucket.spatialHash);
    if(stage==='relief')previousFittedRows(bucket.key,data,spatial,cijiBank.rows[bucket.key]||[]);
    if(street&&streetTrees.rows[bucket.key]){
     // Only complete, signed additions at the tail may be removed. The
     // previous bucket enters every historical digest in original order.
     for(const [i,id,signature] of streetTrees.rows[bucket.key].slice().reverse()){
      assert.equal(i,count-1);
      const row=data.subarray(i*112),sphere=spatial.subarray(i*20);
      assert.equal(row.readFloatLE(84),id);
      assert.equal(digest(Buffer.concat([row,sphere])),signature);
      if(bucket.key.endsWith('-wood')){
       const surface=id===839283?'campus-land-pond-ground-cut-2':['site-walk-jiayuan-tree-grates','site-walk-jiayuan-tree-soil'];
       assertNaturalRootContact(manifest,bucket,row,bytes,surface);
      }
      count--;data=data.subarray(0,count*112);spatial=spatial.subarray(0,count*20);
     }
    }
    if(bank&&langrunBank.rows[bucket.key]){
     const changes=langrunBank.rows[bucket.key];
     if(bucket.key.endsWith('-wood')){
      const [index]=changes[0];
      assertNaturalRootContact(manifest,bucket,data.subarray(index*112),bytes,'mapped-green-pond-ground-cut-4');
     }
     previousFittedRows(bucket.key,data,spatial,changes);
    }
    if(bucket.key==='tree46-spreading-5-wood'&&hasScienceApronCut(manifest)){
     previousFittedRows(bucket.key,data,spatial,[[33,800771,'f0b36929337e58fab4bb5a4fceb101e5997910247210c346572c3ad48c1c221c',[[25,0]]]]);
    }
    if(yingjie&&yingjieNativeRows[bucket.key]){
     const tail=data.subarray(-112),sphere=spatial.subarray(-20);
     assert.equal(tail.readFloatLE(84),yingjieId);
     assert.equal(digest(Buffer.concat([tail,sphere])),yingjieNativeRows[bucket.key]);
     count--;data=data.subarray(0,count*112);spatial=spatial.subarray(0,count*20);
    }
    if(stage==='relief'&&bucket.key==='tree46-upright-0-wood'&&manifest.buckets.some(b=>b.key==='yannan53-shrub-stems')){
     // No. 53's two painted boles change only the bark finish. Verify the
     // shipped row identities and finish, then compare the old stream intact.
     for(const [row,id] of [[42,800706],[65,850426]]){
      assert.equal(data.readFloatLE(row*112+84),id);
      assert.equal(data.readFloatLE(row*112+88),6);
      data.writeFloatLE(0,row*112+88);
     }
    }
    if(stage==='relief'){
     // Remove only the photographed lawn additions from the tail of their
     // original native buckets before replaying the older signed streams.
     const id=scienceLawnIds.find(id=>bucket.key.startsWith('tree46-'+(id===839262?'pine':'cypress')+'-'+id%6+'-'));
     if(id!==undefined&&(id===839262||bucket.key.endsWith('-wood'))){
      assert.equal(data.readFloatLE((count-1)*112+84),id);
      count--;data=data.subarray(0,count*112);spatial=spatial.subarray(0,count*20);
     }
    }
    if(stage==='relief'&&newer&&bucket.key.endsWith('-wood')){
     for(const [index] of northeast[stage].rows[bucket.key]||[])
      assertNaturalRootContact(manifest,bucket,data.subarray(index*112),bytes,'site-walk-east-verge-soil');
     for(const [index] of northeast.station.rows[bucket.key]||[])
      assertNaturalRootContact(manifest,bucket,data.subarray(index*112),bytes,'site-walk-south-frontage-bed');
    }
    if(stage==='relief')satelliteGrade().historicalRows(bucket.key,data,spatial);
    for(const [active,record] of [[newer,northeast[stage]],[southern,frontage.stages[stage]]]){
     if(!active)continue;
     [data,spatial]=previousTreeParts({remove:record.rows,insert:{}},bucket.key,data,spatial);
     count=data.length/112;
    }
    if(stage==='relief'&&newer)previousFittedRows(bucket.key,data,spatial,northeast.station.rows[bucket.key]||[]);
    if(stage==='relief'&&bucket.key===eastWalkRoot.bucket&&hasEastWalk(manifest))previousFittedRows(bucket.key,data,spatial,[eastWalkRoot.row]);
    if(stage==='relief')previousFittedRows(bucket.key,data,spatial,academicYard.rows[bucket.key]||[]);
    const transfer=transfers.get(bucket.key);
    if(transfer){
     const {index,row,sphere}=transfer;assert.equal(sphere.length,20);assert.ok(index<=count);
     data=Buffer.concat([data.subarray(0,index*112),row,data.subarray(index*112)]);
     spatial=Buffer.concat([spatial.subarray(0,index*20),sphere,spatial.subarray(index*20)]);
     count++;transfers.delete(bucket.key);
    }
    const yardRow=academicYard.additions[stage].rows[bucket.key];
    if(yardRow){
     const [index,sha]=yardRow;assert.equal(index,count-1);
     assert.equal(data.readFloatLE(112*index+84),871001);
     assert.equal(digest(Buffer.concat([data.subarray(112*index),spatial.subarray(20*index)])),sha);
     data=data.subarray(0,112*index);spatial=spatial.subarray(0,20*index);count--;
    }
    const addition=hasDining&&dining.stages[stage].patches[bucket.key];
    if(addition){
     assert.equal(addition.i,count-1);
     assert.equal(data.readFloatLE(addition.i*112+84),dining.id);
     assert.equal(digest(data.subarray(addition.i*112)),addition.data);
     assert.equal(digest(spatial.subarray(addition.i*20)),addition.spatial);
     data=data.subarray(0,addition.i*112);
     spatial=spatial.subarray(0,addition.i*20);
     count--;
    }
    if(stage==='relief'){
     [data,spatial]=previousTreeParts(courtyardConifers,bucket.key,data,spatial);
     count=data.length/112;
     previousFittedRows(bucket.key,data,spatial,[...(dormGinkgos.rows[bucket.key]||[]),
      ...(xiaoyunTree.rows[bucket.key]||[]),...(boyaApronTree.rows[bucket.key]||[])]);
     gardenGrade().historicalRows(bucket.key,data,spatial);
     if(graded)verifyRoadRows(bucket.key,data,spatial);
    }
    for(const change of teaching.stages[stage].patch[bucket.key]||[]){
     const row=change.index;
     assert.equal(data.readFloatLE(112*row+84),change.id);
     if(change.id===teaching.newId){
      assert.equal(row,count-1);
      assert.equal(digest(data.subarray(112*row)),change.data);
      assert.equal(digest(spatial.subarray(20*row)),change.spatial);
      data=data.subarray(0,112*row);spatial=spatial.subarray(0,20*row);count--;
      continue;
     }
     for(const [slot,prior,current] of change.changes){
      const isSpatial=slot>=28,buf=isSpatial?spatial:data;
      const offset=4*(row*(isSpatial?5:28)+slot-(isSpatial?28:0));
      assert.equal(buf.readFloatLE(offset),current,bucket.key+' ID '+change.id+' field '+slot);
      buf.writeFloatLE(prior,offset);
     }
    }
    const record=n=>[bucket.key,n,digest(data.subarray(0,n*112)),digest(spatial.subarray(0,n*20))];
    full.push(record(count));
    if(!standIds.length&&!bankIds.length){
     previous.push(full.at(-1));priorTen.push(full.at(-1));continue;
    }
    const tenCount=count-standIds.length,olderCount=tenCount-bankIds.length;
    for(const [i,id] of standIds.entries()){
     assert.equal(data.readFloatLE(4*((tenCount+i)*28+21)),id);
     if(stage==='relief'&&id===870684&&type[2]==='wood')assertNaturalRootContact(manifest,bucket,data.subarray((tenCount+i)*112),bytes);
     standParts.push(id);
    }
    for(const [i,id] of bankIds.entries()){
     assert.equal(data.readFloatLE(4*((olderCount+i)*28+21)),id);
     addedParts.set(id,(addedParts.get(id)||0)+1);
    }
    priorTen.push(record(tenCount));previous.push(record(olderCount));
   }
   assert.equal(transfers.size,0);
   assert.equal(hash(full),teaching.stages[stage].retainedBuckets);
   assert.deepEqual([...addedParts.values()],[3,3,3,3]);
   assert.deepEqual(standParts.sort(),survey.trees.slice(10).flatMap(row=>[row.id,row.id,row.id]).sort());
   assert.equal(hash(priorTen),stage==='canopy'?'155e014a2bcd892fb149ecb11f9dc4a6fb5445cbb4688163e9b8829c6fbba88b':'60053feea1e4050598223afda850e59a7db62a28f64ae865bb04dead0474dba3');
   assert.equal(previous.length,78);assert.equal(hash(previous),previousHash);
  });
}
