'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),scene=path.join(root,'assets/runtime-v46/scene');
const read=file=>JSON.parse(fs.readFileSync(file,'utf8'));
const survey=read(path.join(root,'data/weixiu-canopy.json'));
const ctx=vm.createContext({YY:{},Float32Array,Map,Set});
vm.runInContext(fs.readFileSync(path.join(root,'src/canopy-survey.js'),'utf8'),ctx);
const originals=read(path.join(scene,'manifest.json')).campus.trees;
const layout=weixiu=>ctx.YY.CanopySurvey.layout({heights:[],crowns:[],weixiu},originals,()=>0);
test('six registered Weixiu crown groups retain their evidence, unknown species and independent IDs',()=>{
 const result=layout(survey),groups=result.trees.filter(tree=>tree.zone==='weixiu-observed');
 assert.equal(groups.length,6);
 for(const row of survey.trees){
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
 for(const row of survey.trees){
  assert.ok(trees.some(tree=>tree.id===row.id&&tree.observationKey===row.observationKey));
  const owned=walls.filter(region=>region.owner===row.id);
  assert.equal(owned.length,1);assert.ok(owned[0].mesh.indexCount>=3);
  assert.ok(fits.some(fit=>fit[0]===row.id));
 }
});
