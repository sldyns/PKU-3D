'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const program=['data','math','geometry','models','footprints','architecture-adapter','architecture-v30','building053-v46',
 'nongyuan-treads','nongyuan-focus','jiayuan-focus','yannan-focus','xueyi-focus','xuewu-focus','jiayuan-plaza-focus','xuewu-east-court','dining-focus'];
const digest=values=>crypto.createHash('sha256').update(Buffer.from(Float32Array.from(values).buffer)).digest('hex');

test('the five dining halls emit the same owned facade and plaza geometry for the fallback and prepared scene',()=>{
 const env=vm.createContext({YY:{},Float32Array,atob});
 for(const name of program){
  vm.runInContext(fs.readFileSync(path.join(app,'src',name+'.js'),'utf8'),env,{filename:name});
 }
 const Y=env.YY,groups=new Map();
 Y.DiningFocus.emit({add(key,geometry,matrix,tone,params,uv=[0,0,1,1]){
  if(!groups.has(key))groups.set(key,{mesh:digest(geometry.v),owner:params[1],rows:[]});
  const group=groups.get(key);
  assert.equal(digest(geometry.v),group.mesh,key);
  assert.equal(params[1],group.owner,key);
  group.rows.push(...matrix,...Y.M.color(tone),1,...params,...uv);
 }});
 const counts=new Map();
 for(const group of groups.values())counts.set(group.owner,(counts.get(group.owner)||0)+1);
 assert.deepEqual([...counts].sort((a,b)=>a[0]-b[0]),[[128,9],[133,14],[179,2],[181,23],[196,9]]);
 const effective=path.join(app,'assets/runtime-v46/scene/site-effective.json');
 if(!fs.existsSync(effective))return;
 const manifest=JSON.parse(fs.readFileSync(effective));
 const prepared=new Map(manifest.buckets.map(b=>[b.key,b]));
 for(const [key,group] of groups){
  const bucket=prepared.get(key);
  assert.ok(bucket,key);
  assert.equal(bucket.count,group.rows.length/28,key);
  assert.equal(bucket.dataHash,digest(group.rows),key);
  assert.equal(manifest.meshes[bucket.mesh].hash,group.mesh,key);
 }
});
