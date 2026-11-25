'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'../src'),scope=vm.createContext({YY:{},Float32Array});
for(const file of ['data','math','geometry','visibility','west-lake-fish'])vm.runInContext(fs.readFileSync(path.join(root,file+'.js'),'utf8'),scope);
const Y=scope.YY,fish=Y.WestLakeFish;
function record(material,id){
 const row=new Float32Array(28);row.set(Y.M.identity());row[20]=material;row[21]=id;return row;
}
test('mouth rim is 42 cm wide and its independent bore has a floor below the lip',()=>{
 const geometry=fish.fit('v10-fish-open-mouth',record(22,1102),null).geometry;
 assert.ok(geometry.v instanceof Float32Array);
 assert.ok(fish.fit('v10-fish-shore-rock',record(22,1102),null).geometry.v instanceof Float32Array);
 const rim=[],floor=[];for(let i=0;i<geometry.v.length;i+=8){
  const [x,y,z,nx,ny,nz,u,v]=geometry.v.slice(i,i+8);
  assert.ok([x,y,z,nx,ny,nz,u,v].every(Number.isFinite));
  assert.ok(Math.abs(Math.hypot(nx,ny,nz)-1)<.0001);
  assert.ok(Math.abs(v-y-.03)<.000001);
  if(Math.abs(x+.604)<.00001&&Math.abs(y-.63484)<.00001)rim.push(z);
  if(Math.abs(x+.591)<.00001&&Math.abs(z)<.00001)floor.push(y);
 }
 assert.ok(Math.abs(Math.max(...rim)-Math.min(...rim)-.42)<.00001);
 assert.ok(floor.some(y=>y<.27));
 assert.equal(fish.fit('v10-fish-open-mouth',record(22,92),null),null);
});
test('the original lake ribbon is opened at the western bend and other shorelines remain exact',()=>{
 const lake=Y.CAMPUS.features.find(f=>f.properties.pickId===252),ring=lake.geometry.coordinates[0];
 const old=Y.Geo.ribbon(ring,1.1,.25,false),other=Y.Geo.ribbon([[1000,1200],[1020,1220]],1.1,.25,false);
 const v=new Float32Array([...old.v,...other.v]),out=fish.fit('water-edge',record(10,0),{v}).geometry.v;
 const [x,z]=ring.reduce((a,b)=>Math.hypot(a[0]+141.7618,a[1]+136.41696)<Math.hypot(b[0]+141.7618,b[1]+136.41696)?a:b);
 function nearCorner(array){let count=0;for(let i=0;i<array.length;i+=8)if(Math.hypot(array[i]-x,array[i+2]-z)<.56)count++;return count;}
 assert.ok(nearCorner(v)>0);assert.equal(nearCorner(out),0);
 assert.deepEqual(out.slice(-other.v.length),new Float32Array(other.v));
 const strokes=new Float32Array([...record(22,1102),...record(22,195),...record(22,1102),...record(22,45)]);
 const rows=fish.fit('cyl8_1',strokes,other);assert.equal(rows.count,2);assert.deepEqual([rows.data[21],rows.data[49]],[195,45]);
});
