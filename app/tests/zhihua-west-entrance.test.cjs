'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const entry=require('../tools/zhihua-west-entrance.cjs');
const context=vm.createContext({YY:{},Float32Array}), Y=context.YY;
for(const file of ['math','geometry'])vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../src',file+'.js'),'utf8'),context);
const cube={v:Float32Array.from(Y.Geo.box().v)}, getCube=()=>cube;
function box(x,y,z,w,h,d) {
  const row=new Float32Array(28);row.set([w,0,0,0,0,h,0,0,0,0,d,0,x,y,z,1]);row[21]=187;return row;
}
function floorsAt(faces,x,z) {
  const hits=[];
  for(const [a,b,c] of faces) {
    const det=(b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]);
    const u=((x-a[0])*(c[2]-a[2])-(z-a[2])*(c[0]-a[0]))/det;
    const v=((b[0]-a[0])*(z-a[2])-(b[2]-a[2])*(x-a[0]))/det;
    if(u>=-1e-7 && v>=-1e-7 && u+v<=1+1e-7)hits.push(a[1]);
  }
  return hits;
}
test('Zhihua west steps reach the continuous porch through two separated entrances',()=>{
  const floors=[], forbidden=()=>assert.fail('only the walkable upper faces of these parts are collected');
  const key='zh38-west-long-stair',rows=new Float32Array(6*28);
  for(let i=0;i<6;i++)rows.set(box(0,.075*(i+1),6.18-i*.34,29.55,.15*(i+1),.37),28*i);
  const steps=entry.fit(key,getCube,rows,Y);
  entry.collect(key,()=>steps,rows,Y,forbidden,forbidden,tri=>floors.push(tri));
  entry.collect('zh38-west-entry-platform',getCube,box(0,.45,2.2,29.55,.9,4.4),Y,forbidden,forbidden,tri=>floors.push(tri));
  for(const x of [-10,-7,7,10]){
    for(let i=0;i<6;i++)assert.ok(Math.abs(Math.max(...floorsAt(floors,x,6.18-i*.34))-.15*(i+1))<1e-6);
    assert.ok(Math.abs(Math.max(...floorsAt(floors,x,1))-.90)<1e-6);
  }
  for(const x of [-14,-3,0,3,14])assert.deepEqual(floorsAt(floors,x,5.5),[]);
});
test('the two photographed planting beds at the shoulders and the central bed block entry',()=>{
  const key='zh38-west-planter',rows=Float32Array.from([...box(-9.3,.99,4.2,7.7,.58,1.05),...box(9.3,.99,4.2,7.7,.58,1.05)]);
  const mesh=entry.fit(key,getCube,rows,Y),walls=[],floor=()=>assert.fail('planting beds are not walking surfaces');
  entry.collect(key,()=>mesh,rows,Y,floor,(owner,t)=>{assert.equal(owner,187);walls.push(t)},floor);
  const tops=walls.filter(t=>t.every(p=>Math.abs(p[1]-.91)<1e-5));
  for(const x of [-14,-3,3,14])assert.ok(floorsAt(tops,x,5.38).length);
  for(const x of [-8,8])assert.deepEqual(floorsAt(tops,x,5.38),[]);
  assert.equal(entry.fit('zh38-west-canopy',()=>assert.fail(),rows,Y),null);
});
