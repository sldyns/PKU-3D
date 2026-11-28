'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const local=path.resolve(__dirname,'..');
const context=vm.createContext({YY:{Architecture30:{render(){}}},Float32Array});
for(const file of ['math','geometry','footprints','visibility','building032-v46','building032-restaurant323',
                  'shaoyuan-restaurant-front','chengfu-entrance-letters']){
 const source='src/'+file+'.js';
 vm.runInContext(fs.readFileSync(fs.existsSync(path.join(local,source))?path.join(local,source):path.join(app,source),'utf8'),context);
}
const walk=require(path.join(local,'tools/shaoyuan-restaurant-walk.cjs'));
const Y=context.YY,rows=(m,owner,mat)=>new Float32Array([...m,1,1,1,1,mat,owner,0,0,0,0,1,1]);
const almost=(a,b)=>Math.abs(a-b)<.0001;
test('four Shaoyuan restaurant nosings clear the sloped arrival and the visible runner carries feet',()=>{
 const plan=Y.Building032RestaurantCandidate,front=Y.ShaoyuanRestaurantFront;
 const data=rows(Y.M.identity(),124,24),floors=new Map(),walls=new Map();
 function check(key,g,matrix){
  const next=front.fit(key,matrix,null,g),actual=next?.geometry||g;
  if(next)assert.equal(front.fit(key,matrix,next.spatial,actual),null);
  walk.collect(key,()=>actual,matrix,Y,()=>assert.fail('ordinary exterior paving'),(owner,t)=>{
   assert.equal(owner,124);walls.set(key,(walls.get(key)||0)+1);
  },t=>{
   const hs=floors.get(key)||new Set();hs.add(+t[0][1].toFixed(3));floors.set(key,hs);
  });
 }
 plan.annex(plan.frame(),(key,g)=>check('032-restaurant-candidate-'+key,g,data));
 front.emit({add(key,g,m,c,meta){check(key,g,rows(m,meta[1],meta[0]));}});
 assert.deepEqual([...floors.get('032-restaurant-candidate-steps')],[.424,.496,.568,.64]);
 assert.deepEqual([...floors.get('032-restaurant-candidate-runner')],[.44,.512,.584,.656]);
 assert.deepEqual([...floors.get('032-restaurant-candidate-landing')],[.64]);
 assert(walls.has('032-restaurant-candidate-glass'));assert.equal(walls.get('shaoyuan124-planter'),16);
});
test('the five Chengfuyuan letter faces turn around the canopy and stand on the canopy cap',()=>{
 const title='hospital17-canteen-title',model=Y.ChengfuEntranceLetters;
 const matrix=Y.M.transform([353.486,4,-406.764],[5,.64,1],-2.39);
 const source=rows(matrix,17,8),f=model.fit(title,source,null,Y.Geo.plane());
 assert.equal(f.data[21],17);assert.equal(f.data[20],29);assert(almost(f.data[13],0));
 assert.equal(model.fit(title,f.data,f.spatial,f.geometry),null);
 const vertices=f.geometry.v,centres=[-1.98,-.99,0,.99,1.98],hits=centres.map(()=>[]);
 for(let i=0;i<vertices.length;i+=8){
  const x=vertices[i],j=Math.round(x/.99)+2;assert(j>=0&&j<5);
  const y=vertices[i+1],z=vertices[i+2];
  assert(y>=3.589&&y<=4.251);hits[j].push(z);
 }
 assert(hits.every(v=>v.length>30));assert(Math.max(...hits[2])>Math.max(...hits[0])+.1);
 const feet=[];model.emit({add(key,g,m){if(key==='chengfu17-letter-feet')feet.push(m);}});
 assert.equal(feet.length,5);assert(feet.every(m=>almost(m[13]-m[5]/2,3.487)));
});
