const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {APP,load}=require('./campus338-model-helper.cjs');
const {Y}=load();
vm.runInNewContext(fs.readFileSync(path.join(APP,'src/arts-and-foundation-signs.js'),'utf8'),{YY:Y,Float32Array});
const part=Y.ArtsAndFoundationSigns;

test('only the two obsolete letter planes and foundation backplate are retired',()=>{
 const cases=[
  ['030-south-photo-facade-plane',113,8,-122.828918,-251.575058,4.959147,-.031654,.65],
  ['plane',24,8,32.392567,-372.254181,.747030,-.106093,.188632],
  ['box',24,9,32.383427,-372.318512,.643542,-.091396,.26]
 ];
 for(const [key,id,mat,x,z,xx,xz,h] of cases){
  const row=new Float32Array(28);row[0]=xx;row[2]=xz;row[5]=h;row[12]=x;row[14]=z;row[20]=mat;row[21]=id;
  const data=new Float32Array(3*28),bounds=Float32Array.from({length:15},(_,i)=>i);
  for(let i=0;i<3;i++)data.set(row,i*28);
  data[21]=999;data[56+12]+=.05;
  const geom={},out=part.fit(key,data,bounds,geom);
  assert.equal(out.count,2);assert.equal(out.geometry,geom);
  assert.deepEqual([...out.data],[...data.slice(0,28),...data.slice(56)]);
  assert.deepEqual([...out.spatial],[...bounds.slice(0,5),...bounds.slice(10)]);
  assert.equal(part.fit(key,out.data,out.spatial,geom),null);
 }
 assert.equal(part.handles('030-south-photo-facade-box'),false);
});
test('the Arts brushwork has eight separated character cells on the south lintel',()=>{
 const rows=[];part.emit({add:(key,g,m,c,meta)=>rows.push({key,v:g.v,m,meta})});
 const arts=rows.find(r=>r.key.startsWith('red6-'));assert.equal(arts.meta[1],113);
 assert.ok(Math.abs(arts.m[13]-3.48)<.001&&arts.m[10]>.99);
 const counts=Array(8).fill(0);
 for(let i=0;i<arts.v.length;i+=8){
  const x=arts.v[i],y=arts.v[i+1];assert.ok(arts.v[i+5]>.99&&Math.abs(y)<.35);
  const u=x/5.095+.5;counts[Math.max(0,Math.min(7,Math.floor((u-.045)/.1135)))]++;
 }
 assert.ok(counts.every(n=>n>=30));
});
test('the small house number is to the left and above the institutional plate, with two separate ink lines per plate',()=>{
 const boxes={},inks={};part.emit({add:(key,g,m,c,meta)=>{
  if(meta[1]!==24)return;
  const [,name,type]=key.split('-');(type==='brass'?boxes:inks)[name]={v:g.v,m};
 }});
 const left=boxes.address,right=boxes.foundation;
 assert.ok(left.m[12]<right.m[12]&&left.m[13]>right.m[13]);
 assert.ok(Math.hypot(left.m[0],left.m[2])<.55*Math.hypot(right.m[0],right.m[2]));
 for(const name of ['address','foundation']){
  const {v,m}=inks[name],board=boxes[name].m;
  const front=(m[12]-board[12])*m[8]+(m[14]-board[14])*m[10];
  assert.ok(front>Math.hypot(board[8],board[10])*.5&&front<.02);
  let lo=0,hi=0;
  for(let i=0;i<v.length;i+=8){
   assert.ok(v[i+5]>.99&&Math.abs(v[i+1])<board[5]/2);
   assert.ok(Math.abs(v[i+1])>.002);
   if(v[i+1]>0)hi++;else lo++;
  }
  assert.ok(lo>12&&hi>12);
 }
});
