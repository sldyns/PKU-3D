'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),crypto=require('node:crypto'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const read=n=>fs.readFileSync(path.join(root,'src',n+'.js'),'utf8');
const hash=v=>crypto.createHash('sha256').update(Buffer.from(v.buffer,v.byteOffset,v.byteLength)).digest('hex');

test('four photographed dining facades preserve cube streams, pick owners and spatial bounds',()=>{
 const canvas=()=>({getContext:()=>new Proxy({measureText:t=>({width:t.length*55})},{get:(o,k)=>k in o?o[k]:()=>{}})});
 const c=vm.createContext({YY:{},document:{createElement:canvas},atob,Float32Array});
 for(const n of ['data','math','geometry','models','footprints','architecture-adapter','architecture-v30','visibility'])vm.runInContext(read(n),c);
 const Y=c.YY;Y.Architecture30.render=()=>({});
 for(const n of ['building035-v46','building053-v46','building054-v46','yiyuan46-details','dining-south-facades'])vm.runInContext(read(n),c);
 const groups=new Map(),fits=Y.DiningSouthFacades;
 for(const id of [46,128,179,180]){
  const f=Y.CAMPUS.features.find(f=>f.properties.pickId===id);
  const b=new Y.Builder({add(key,g,m,col,meta,uv=[0,0,1,1]){
   if(!fits.groups.has(key))return;
   const group=groups.get(key)||{rows:[],geometry:g};groups.set(key,group);
   group.rows.push(...m,...Y.M.color(col),1,...meta,...uv);
  }});
  Y.Architecture30.render(b,f,()=>{});
 }
 const hashes={
  "yiyuan46-pier-inlay-box": "7e90c5552c6f16aab758857890230add81873d3f09b40ea5efc2e78ccb069984",
  "yiyuan46-canopy-box": "8e6c917f9734ea9be5876053703b33266d9f7cda8d90adcc98687d04698f4838",
  "035-east-main-box": "3403ddc1c6c23ccd31de94271ec59d2d2a5485c6dc2b1fdbbf7ba06f68810cb4",
  "053-face-2-box": "0551fa874abf5f693c32069c100447307cee9c4a04016e72c2d343cfa552a8e8",
  "054-hanging-garden-sign-box": "8743234f550c5c1993a53bd9bd0712964dc703c3eb109e21bb10d4e2dff20e1d"
};
 assert.equal(groups.size,Object.keys(hashes).length);
 for(const [key,{rows,geometry}] of groups){
  const original=Float32Array.from(rows),fit=fits.fit(key,original,geometry);
  assert.equal(hash(fit.data),hashes[key],key+' native candidate readback');
  assert.equal(fit.geometry,geometry);assert.equal(fit.count*28,fit.data.length);
  assert.deepEqual(fit.spatial,Y.Visibility.prepare(fit.data,geometry));
  assert.equal(fits.fit(key,fit.data,geometry),null);
  const owner=original[21];for(let n=21;n<fit.data.length;n+=28)assert.equal(fit.data[n],owner);
  original[0]+=.25;assert.throws(()=>fits.fit(key,original,geometry),/Unexpected source/);
 }
});
