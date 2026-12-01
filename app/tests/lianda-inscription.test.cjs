const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.join(__dirname,'..'),ctx=vm.createContext({YY:{},Float32Array});
for(const k of ['data','math','geometry','lianda-stele-seat','lianda-inscription'])vm.runInContext(fs.readFileSync(path.join(root,'src',k+'.js'),'utf8'),ctx);
const Y=ctx.YY,part=Y.LiandaInscription,x=-411.3987485,z=-42.5373088;
test('the west-facing title, shaft, joint and stone plinth share one pose',()=>{
 const drawn=[];const engine={add:(key,g,m,colour,meta)=>drawn.push({key,g,m,meta})};
 Y.LiandaSteleSeat.emit(engine);part.emit(engine);assert.equal(drawn.length,4);
 for(const {key,g,m,meta} of drawn){
  assert.equal(meta[1],1115);assert.equal(m[8],-1);assert.ok(Math.abs(m[14]-z)<.0001);
  if(key.includes('seat'))continue;
  assert.ok(g.v.length>0);
  for(let i=0;i<g.v.length;i+=8){
   assert.ok(Math.abs(g.v[i])<.54);assert.ok(g.v[i+2]>.19&&g.v[i+2]<.195);assert.ok(g.v[i+5]>.99);
   if(key.includes('seal'))assert.ok(g.v[i+1]>2.84&&g.v[i+1]<3.51);
   else assert.ok(g.v[i+1]>.56&&g.v[i+1]<2.84);
  }
 }
 for(const key of ['southwest33-stele','southwest1115-seated-joint']){
  const rows=new Float32Array(28),bounds=Float32Array.from([x,2,z,2.8,1.4]);
  rows.set(Y.M.transform([x,.1,z]));rows[20]=10;rows[21]=1115;const fit=part.fit(key,rows,bounds,{});
  assert.equal(fit.data[8],-1);assert.deepEqual(fit.spatial,bounds);
  assert.equal(part.fit(key,fit.data,bounds,{}),null);
 }
});
test('retires only the complete set of horizontal marks, preserving other rows and their bounds',()=>{
 const rows=new Float32Array(28*24),bounds=Float32Array.from({length:120},(_,i)=>i);
 for(let j=0;j<24;j++){
  const n=j*28;rows.set(Y.M.transform([x,.94+j*.053,z+.196],[.69,.012,.004]),n);rows[n+20]=10;rows[n+21]=j<22?1115:17;
 }
 const result=part.fit('box',rows,bounds,{});
 assert.equal(result.count,2);assert.deepEqual(result.data,rows.slice(22*28));assert.deepEqual(result.spatial,bounds.slice(22*5));
 assert.equal(part.fit('box',rows.subarray(28),bounds.subarray(5),{}),null);
});
