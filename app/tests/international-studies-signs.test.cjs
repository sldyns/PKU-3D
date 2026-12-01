const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');

function setup(){
 const context=vm.createContext({YY:{},Float32Array,Uint16Array,atob});
 for(const file of ['math','geometry','international-studies-signs']){
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',file+'.js'),'utf8'),context);
 }
 return context.YY;
}

test('three SIS wings have registered west-facing titles and B has a separate north-facing bilingual name',()=>{
 const Y=setup(),parts=[];
 Y.InternationalStudiesSigns.emit({add:(key,g,m,colour,meta)=>parts.push({key,g,m,meta})});
 assert.equal(parts.length,8);
 const targets={chen:[-296.04,116.2],valori:[-303.54,141.55],'sun-hung-kai':[-300.1,218.42],school:[-302.7,136.47]};
 for(const [suffix,[x,z]] of Object.entries(targets)){
  const part=parts.find(p=>p.key==='sis-west-inscriptions-'+suffix);
  assert.equal(part.meta[1],120);
  const vertices=[];
  for(let i=0;i<part.g.v.length;i+=8){
   vertices.push(Y.M.apply(part.m,[...part.g.v.slice(i,i+3),1]));
  }
  for(const axis of [0,1,2])assert.ok(vertices.every(p=>Number.isFinite(p[axis])));
  assert.ok(vertices.some(p=>Math.hypot(p[0]-x,p[2]-z)<.48));
  assert.ok(suffix==='school'?part.m[10]<-.99:part.m[8]<-.99);
 }
});

test('only the west A pier and the third window band beneath the B name lose generic assemblies',()=>{
 const Y=setup(),S=Y.InternationalStudiesSigns,row=(x,y,z,owner=120,mat=5)=>{
  const values=new Float32Array(28);values.set(Y.M.transform([x,y,z]));values[20]=mat;values[21]=owner;return Array.from(values);
 };
 const inputs=[row(-296.02,2.48,115.42),row(-303.47,10.54,143.47),row(-303.47,6.58,143.47),
  row(-303.47,10.54,143.47,119),row(-303.36,10.54,148.09),row(-296.02,2.48,115.42,120,28)];
 const rows=new Float32Array(inputs.flat()),bounds=Float32Array.from({length:30},(_,i)=>i),geometry=Y.Geo.box();
 const out=S.fit('box',rows,bounds,geometry);
 assert.equal(out.count,4);assert.equal(out.geometry,geometry);
 assert.deepEqual(Array.from(out.data),inputs.slice(2).flat());assert.deepEqual(Array.from(out.spatial),Array.from(bounds.slice(10)));
 assert.deepEqual(Array.from(rows),inputs.flat());
 assert.equal(S.fit('box',out.data,out.spatial,geometry),null);
 assert.equal(S.fit('plane',rows,bounds,geometry),null);
});

test('the south stone facing leaves the central glazed entry open',()=>{
 const Y=setup();let stone,grout;
 Y.InternationalStudiesSigns.emit({add:(key,geometry)=>{
  if(key.endsWith('south-stone'))stone=geometry;
  if(key.endsWith('south-grout'))grout=geometry;
 }});
 for(const g of [stone,grout]){
  assert.ok(g);
  let spansLintel=false;
  for(let i=0;i<g.v.length;i+=24){
   const xs=[g.v[i],g.v[i+8],g.v[i+16]],ys=[g.v[i+1],g.v[i+9],g.v[i+17]];
   if(Math.min(...xs)<20&&Math.max(...xs)>17){
    assert.ok(Math.min(...ys)>=7.77);
    spansLintel=true;
   }
  }
  assert.ok(spansLintel);
 }
});
