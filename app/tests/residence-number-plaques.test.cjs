'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),vm=require('node:vm');
const c=vm.createContext({YY:{},Float32Array});
for(const file of ['math','geometry','footprints','visibility','residence-number-plaques']){
 vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../src',file+'.js'),'utf8'),c,{filename:file});
}
const Y=c.YY,part=Y.ResidenceNumberPlaques;
function records(){
 const out=new Map();
 part.emit({add(k,g,m,color,meta){out.set(k,{v:g.v,m,color,meta});}});
 return out;
}
const near=(a,b,eps=.0001)=>Math.abs(a-b)<eps;
test('Two original numbered walls, the Shaoyuan balcony and both northern Nongyuan signs use their photographed surfaces',()=>{
 const rows=records();
 assert.deepEqual([...rows.values()].map(r=>r.meta[1]),[82,82,898,194,194,194,194,133,133]);
 const painted=rows.get('residence898-127-painted-number');
 assert(painted.m[8]<-.99);
 assert(painted.v.every((v,i)=>i%8!==2||near(v,.004)));
 for(const [k,{v}] of rows){
  assert(v.length>0&&v.length%24===0&&v.every(Number.isFinite));
  if(k.includes('stands')||k.includes('roundel')||k.endsWith('field'))continue;
  for(let i=0;i<v.length;i+=24){
   if(k.startsWith('nongyuan133'))assert(v[i+5]<-.88,k);
   else assert(v[i+5]>.99,k);
  }
 }
 const cup=rows.get('nongyuan133-cafe-window-name');
 for(let i=0;i<cup.v.length;i+=8){
  const t=(cup.v[i+1]-.553)/5.1;
  assert(t>.32&&t<.41);
  assert(near(cup.v[i+2],-49.508+2.65*t));
  assert(cup.v[i]>4.7+9*18.1/11&&cup.v[i]<4.7+10*18.1/11);
 }
 const bronze=rows.get('residence82-36-roundel'),numbers=rows.get('residence82-36-numerals');
 assert(bronze.m[8]>.99&&near(bronze.m[13],4.94));
 for(let i=0;i<numbers.v.length;i+=8)assert(Math.hypot(numbers.v[i],numbers.v[i+1])<.273);
});
test('Replacement of the Shaoyuan balcony label preserves adjacent rows and allocates independent geometry',()=>{
 const data=new Float32Array(3*28),g=Y.Geo.plane();
 for(let i=0;i<3;i++){
  data.set(Y.M.transform([-350.14,4.30,176.1],[4.8,.55,1],Math.PI/2),i*28);
  data.set([8,i===1?194:125+i,0,0],i*28+20);
 }
 const before=data.slice(),fit=part.fit('plane',data,null,g);
 assert.deepEqual(data,before);assert.equal(fit.count,2);
 assert.deepEqual(fit.data,new Float32Array([...before.slice(0,28),...before.slice(56)]));
 assert.deepEqual(fit.spatial,Y.Visibility.prepare(fit.data,g));assert.equal(part.fit('plane',fit.data,null,g),null);
});
test('Only the north-facing tower window gives up its eastmost metre to the inscription',()=>{
 const g=Y.Geo.box(),rotation=.0467,co=Math.cos(rotation),si=Math.sin(rotation);
 function row(x,z,w,id){
  return [...Y.M.transform([184.545+x*co+z*si,5,497.6675-x*si+z*co],[w,9,.12],Math.PI+rotation),1,1,1,1,29,id,0,0,0,0,1,1];
 }
 for(const [k,u,w,du,dw] of [['recess',-19,4.57,-.5,-1],['glass',-19,4.32,-.5,-1],['transom',-19,4.38,-.5,-1],['head',-19,4.45,-.5,-1],['mullion',-19,.055,-.5,0],['jamb',-16.81,.07,-1,0]]){
  const key='v37-window-'+k,d=new Float32Array([...row(u,-47.6,w,133),...row(u,-46.1,w,133),...row(u,-47.6,w,134),...row(-21.19,-47.6,.07,133)]);
  const before=d.slice(),fit=part.fit(key,d,null,g);
  assert(part.handles(key));assert.equal(fit.count,4);assert.deepEqual(d,before);
  assert(near(Math.hypot(fit.data[0],fit.data[2]),w+dw));
  assert(near(fit.data[12]-d[12],du*co));assert(near(fit.data[14]-d[14],-du*si));
  assert.deepEqual(fit.data.slice(28),d.slice(28));assert.equal(part.fit(key,fit.data,null,g),null);
 }
});
