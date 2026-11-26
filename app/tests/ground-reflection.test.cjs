'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const c=vm.createContext({YY:{},Float32Array,Uint16Array,Uint32Array,atob}),src=path.join(__dirname,'../src');
for(const name of ['math','ground-reflection'])vm.runInContext(fs.readFileSync(path.join(src,name+'.js'),'utf8'),c);
const Y=c.YY,M=Y.M,proof=Y.GroundReflection,eye=[0,-120,10];
const vp=M.multiply(M.perspective(.9,1,.2,1500),M.lookAt(eye,[0,16,0],[0,0,-1]));
function setup(code=1,label=[8,32,0,1]){
 Y.GroundReflectionCells={key:'surface',source:'known',count:18,stride:9,cell:12,x:-240,z:-240,
  width:40,height:40,labels:[label],grid:Buffer.from([192,12,code]).toString('base64')};
 const stream={used:28,data:new Float32Array(28)};stream.data.set(M.identity());stream.data[20]=13;stream.data[21]=999999;
 const item={b:{qualityKey:'surface',count:1,vertexCount:18,resource:{hash:'known'}},record:{offset:0,count:1}};
 return {item,stream,view:(ranges=null,e=eye,plane=0,m=vp)=>proof.witness(item,stream,ranges,e,m,plane,{w:512,h:512})};
}
const roof=[0,18,0,1,1,1];
test('two fully drawn ranges certify an above-ground roof, partial ranges and holes keep it',()=>{
 let fixture=setup();assert.equal(proof.hides(fixture.view(),roof),true);
 assert.equal(proof.hides(fixture.view([[0,9],[9,9]]),roof),true);
 for(const ranges of [[],[[0,9]],[[0,17]],[[1,17]]])assert.equal(proof.hides(fixture.view(ranges),roof),false);
 fixture=setup(0);assert.equal(proof.hides(fixture.view(),roof),false);
 for(const label of [[0,32,0],[8,96,0]])assert.equal(proof.hides(setup(1,label).view(),roof),false);
});
test('the witness binds the submitted identity instance, original resource and actual virtual eye',()=>{
 for(const change of [f=>f.item.b.resource.hash='old',f=>f.item.b.resource.page208=true,
  f=>f.item.combinedBuckets=[{}],f=>f.stream.data[12]=.01,f=>f.stream.data[20]=4,f=>f.stream.data[22]=1,
  f=>f.stream.used=0,f=>f.item.record.count=2]){
  const f=setup();change(f);assert.equal(f.view(),null);
 }
 const f=setup();assert.equal(f.view(null,[0,-.8,10]),null);assert.equal(f.view(null,eye,0,M.identity()),null);
 for(const uncertain of [[0,-2,0,1,1,1],[0,8,0,1,9,1],[650,18,0,1,1,1],[300,30,0,3,1,3]])
  assert.equal(proof.hides(f.view(),uncertain),false);
});

test('partial roof draws preserve original order and only omit the covered portion of a submitted span',()=>{
 const f=setup(),witness=f.view();
 const worldRanges=Array.from({length:18},(_,i)=>[i*3072,3072,i>=6&&i<12?350:0,18,0,1,1,1]);
 const b={count:1,vertexCount:18*3072,worldRanges};
 const input=[[1536,3072*9],[3072*11,3072*6]];
 const result=proof.visibleRanges(witness,b,input);
 assert.deepEqual(Array.from(result.kept,r=>Array.from(r)),[[3072*6,3072*3+1536],[3072*11,3072]]);
 assert.equal(result.removed,input.reduce((n,r)=>n+r[1],0)-result.kept.reduce((n,r)=>n+r[1],0));
 assert.equal(proof.visibleRanges(witness,{...b,count:2},input),null);
 const broken={count:1,vertexCount:b.vertexCount,worldRanges:worldRanges.map(r=>r.slice())};
 broken.worldRanges[2][0]+=3;assert.equal(proof.visibleRanges(witness,broken,input),null);
});

test('instance occlusion intersects submitted runs and keeps partial or unproven coverage',()=>{
 const witness=setup().view(),outside=[350,18,0,1,1,1];
 const blocks=Array.from({length:6},(_,i)=>({first:i*8,count:8,bounds:i===1||i===3?roof:outside}));
 const runs=[[5,12],[23,14],[45,3]],copy=JSON.stringify(runs);
 const result=proof.visibleInstances(witness,blocks,48,runs,3000);
 assert.deepEqual(Array.from(result.kept,r=>Array.from(r)),[[5,3],[16,1],[23,1],[32,5],[45,3]]);
 assert.equal(result.removed,16);assert.equal(JSON.stringify(runs),copy);
 assert.equal(proof.visibleInstances(witness,blocks.slice(1),48,runs,3000),null);
 assert.equal(proof.visibleInstances(witness,blocks,49,runs,3000),null);
 assert.equal(proof.visibleInstances(witness,blocks,48,runs,30),null);
 assert.equal(proof.visibleInstances(null,blocks,48,runs,3000),null);
 const hidden=proof.visibleInstances(witness,blocks.map(b=>({...b,bounds:roof})),48,null,3000);
 assert.equal(hidden.removed,48);assert.equal(hidden.kept.length,0);
});

test('fragmented occlusion retains the largest gaps without restoring earlier masked instances',()=>{
 const witness=setup().view(),outside=[350,18,0,1,1,1],count=31;
 const blocks=Array.from({length:count},(_,i)=>({first:i,count:1,bounds:i%2||i>=18&&i<=21?roof:outside}));
 const input=[[0,11],[14,17]],result=proof.visibleInstances(witness,blocks,count,input,6000);
 assert.ok(result&&result.kept.length<=input.length+2);
 const retained=Array.from(result.kept,([first,n])=>Array.from({length:n},(_,i)=>first+i)).flat();
 const expected=Array.from({length:count},(_,i)=>i).filter(i=>i<=10||i>=14);
 assert.ok(retained.every(i=>expected.includes(i)));
 assert.ok(expected.filter(i=>!retained.includes(i)).every(i=>blocks[i].bounds===roof));
 assert.equal(result.removed,expected.length-retained.length);
 assert.ok([17,18,19,20,21].every(i=>!retained.includes(i)));
});

test('campus land needs both current uploads, its original instance and the actual submitted ranges', async()=>{
 const {createHash,webcrypto}=require('node:crypto');
 c.crypto=webcrypto;
 const f=setup(),base=f.view(),vertices=new Float32Array([1,2,3]),indices=new Uint16Array(18);
 const sha=data=>createHash('sha256').update(new Uint8Array(data.buffer,data.byteOffset,data.byteLength)).digest('hex');
 const spec=Y.CampusLandReflectionCells={...Y.GroundReflectionCells,key:'campus-land-pond-ground-cut-2',
  source:'land',vertexHash:sha(vertices),indexHash:sha(indices)};
 const b=f.item.b,r=b.resource;
 b.qualityKey=spec.key;r.hash=spec.source;r.vertexBuffer={};r.indexBuffer={};r.indexType='uint16';
 f.stream.data[20]=f.stream.data[21]=0;
 const view=(ranges=null,previous=null)=>proof.witness(f.item,f.stream,ranges,eye,vp,0,{w:512,h:512},previous);
 assert.equal(view(),null);
 await proof.publication(r,'vertex')(vertices);
 assert.equal(view(),null);
 r.indexType='uint32';await proof.publication(r,'index')(indices);assert.equal(view(),null);
 r.indexType='uint16';
 await proof.publication(r,'index')(indices);
 assert.equal(proof.hides(view(),roof),true);
 assert.equal(proof.hides(view([[0,9]]),roof),false);
 assert.equal(proof.hides(view([[0,9]],base),roof),true);
 f.stream.data[20]=40;assert.equal(view(),null);f.stream.data[20]=0;
 r.indexByteOffset=2;assert.equal(view(),null);delete r.indexByteOffset;
 r.vertexByteStride=24;assert.equal(view(),null);delete r.vertexByteStride;
 const oldBuffer=r.vertexBuffer;r.vertexBuffer={};assert.equal(view(),null);r.vertexBuffer=oldBuffer;
 assert.ok(view());
 const first=proof.publication(r,'vertex')(vertices);
 const altered=proof.publication(r,'vertex')(new Float32Array([1,2,0]));
 await Promise.all([first,altered]);assert.equal(view(),null);
 await proof.publication(r,'vertex')(vertices);assert.ok(view());
 Y.CampusLandReflectionCells=null;assert.equal(proof.publication(r,'index'),null);
 Y.CampusLandReflectionCells=spec;assert.equal(view(),null);
 delete Y.CampusLandReflectionCells;
});
