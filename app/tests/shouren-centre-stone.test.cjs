'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const data=file=>JSON.parse(fs.readFileSync(path.join(root,'data',file),'utf8'));
function load(){
 const c=vm.createContext({YY:{CAMPUS:data('campus.json')},atob});
 for(const mod of ['math','geometry','campus-terrain','shouren-centre-stone'])
  vm.runInContext(fs.readFileSync(path.join(root,'src',mod+'.js'),'utf8'),c);
 const Y=c.YY,rows=[];
 Y.ShourenCentreStone.emit({add:(key,g,m,colour,meta)=>rows.push({key,g,m,colour,meta})});
 return {Y,rows};
}
test('a single freestanding three-line sign faces southwest between the south colonnade and the through path',()=>{
 const {Y,rows}=load(),sign=Y.ShourenCentreStone;
 assert.deepEqual(Array.from(sign.inscription),['北京大学','陈守仁国际研究中心','Tan Siu Lin Center for International Studies']);
 assert.deepEqual(rows.map(r=>r.key.split('-').at(-1)),['base','block','panel','letters']);
 const [base,block,panel,letters]=rows;
 const westRoad=Y.CAMPUS.features.find(f=>f.properties.pickId===209);
 const [a,b]=westRoad.geometry.coordinates,len=Math.hypot(b[0]-a[0],b[1]-a[1]);
 const offsets=[];
 for(const r of rows){
  assert.equal(r.meta[1],414);assert.deepEqual(Array.from(r.m),Array.from(base.m));
  assert.ok(r.m[8]<-.60&&r.m[10]>.7);
  assert.ok(r.g.v.every(Number.isFinite));
  for(let i=0;i<r.g.v.length;i+=8){
   const x=r.m[12]+r.g.v[i]*r.m[0]+r.g.v[i+2]*r.m[8];
   const z=r.m[14]+r.g.v[i]*r.m[2]+r.g.v[i+2]*r.m[10];
   offsets.push(((b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0]))/len);
  }
 }
 assert.ok(Math.max(...offsets)<-westRoad.properties.width/2);
 assert.ok(block.g.v.length/24>180&&base.g.v.length/24>200);
 assert.equal(panel.g.v.length/24,2);
 const levels=new Set();
 for(let i=0;i<letters.g.v.length;i+=8){
  const x=letters.g.v[i],y=letters.g.v[i+1],z=letters.g.v[i+2];
  assert.ok(Math.abs(x)<=.522&&y>=.59&&y<1.015);
  assert.ok(z>panel.g.v[2]&&z-panel.g.v[2]<.005);
  assert.ok(letters.g.v[i+5]>.999);levels.add(y>.84?'title':y>.68?'centre':'english');
 }
 assert.equal(levels.size,3);
});
test('all sign parts take one local ground height in flat and graded packages, preserving the hall footing',()=>{
 for(const reliefShift of [null,0,.62]){
  const {Y,rows}=load(),t=Y.CampusTerrain,sign=Y.ShourenCentreStone,[x,,z]=sign.origin;
  Y.Landscape42={elevation:()=>.08};
  const d=data('campus-relief.json');
  if(reliefShift!==null){
   for(let i=2;i<d.vertices.length;i+=3)d.vertices[i]+=Math.round(reliefShift*100);
   t.configure(d);
  }
  const positioned=(r,key=r.key,id=414)=>{
   const row=new Float32Array(28),spatial=new Float32Array(5);row.set(r.m);row[21]=id;
   t.place(key,row,spatial,r.g,false);
   assert.equal(spatial[1],row[13]);return row[13];
  };
  const expected=reliefShift===null?0:t.height(x,z)+.08;
  for(const r of rows)assert.ok(Math.abs(positioned(r)-expected)<1e-5);
  const hall=positioned(rows[1],'414-porch110-south-brick');
  if(reliefShift===null)assert.equal(hall,0);
  else{
   assert.ok(Math.abs(hall-.91)<1e-5);assert.ok(Math.abs(expected-hall)>.20);
   assert.ok(Math.abs(positioned(rows[1],rows[1].key,199)-t.objectHeight(199,x,z))<1e-5);
  }
 }
});
