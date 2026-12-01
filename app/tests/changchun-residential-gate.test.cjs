'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=path.resolve(__dirname,'..'),data=name=>JSON.parse(fs.readFileSync(path.join(app,'data',name)));
const c=vm.createContext({YY:{CAMPUS:data('campus.json')},Float32Array});
for(const name of ['math','geometry','campus-terrain','changchun-residential-gate'])
  vm.runInContext(fs.readFileSync(path.join(app,'src',name+'.js'),'utf8'),c);
const Y=c.YY,rows=[],t=Y.CampusTerrain;
Y.ChangchunResidentialGate.emit({add:(key,g,m,color,meta)=>rows.push({key,g,m,color,meta})});
const get=name=>rows.find(r=>r.key.endsWith('-'+name));
function points(row){const p=[];for(let i=0;i<row.g.v.length;i+=8)p.push(row.g.v.slice(i,i+3));return p;}
test('one plaque faces Changchun Road from the updated west pier, within its footprint',()=>{
  assert.equal(rows.filter(r=>r.key.endsWith('-plate')).length,1);
  assert(rows.every(r=>r.meta[1]===851));
  assert.equal(get('window').meta[0],5);assert.equal(get('plate').meta[0],9);
  const plate=get('plate'),m=plate.m,p=points(plate),piers=points(get('piers'));
  assert(Math.abs(m[12]+587.70)<.01&&Math.abs(m[14]-66.16)<.01);
  assert(m[10]>.995&&m[8]>.05&&m[8]<.07);
  assert(p.every(([x,y,z])=>x> -2.42&&x< -1.74&&y>0&&y<2.68&&z>=.36));
  assert(piers.some(([x,y,z])=>x===-2.08+.34&&y===2.68&&z===.36));
  const v=get('relief').g.v,zmax=Math.max(...p.map(v=>v[2]));
  const runs=new Set();
  for(let i=0;i<v.length;i+=8){
    assert(v[i]> -2.24&&v[i]< -1.92&&v[i+1]>.78&&v[i+1]<2.07);
    assert(v[i+2]>zmax&&v[i+2]-zmax<.004&&v[i+5]>.99);
    runs.add(Math.floor((2.07-v[i+1])/1.29*4));
  }
  assert.equal(runs.size,4);
});
test('all rows remain registered together through both native grade configurations',()=>{
  for(const relief of [null,data('campus-relief.json')]){
    if(relief)t.configure(relief);
    for(const r of rows){
      const d=new Float32Array(28),s=new Float32Array(5);d.set(r.m);d[21]=851;
      t.place(r.key,d,s,r.g,false);
      assert(Math.abs(d[13]-t.height(d[12],d[14]))<1e-5);
      if(relief)assert(d[13]>1.8&&d[13]<1.9);
    }
  }
});
