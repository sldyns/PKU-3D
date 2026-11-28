const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..'),Y={CAMPUS:require('../data/campus.json')};
const context=vm.createContext({YY:Y,Float32Array});
for(const name of ['math','geometry','west-gate-road','yannan-south-paving'])vm.runInContext(fs.readFileSync(path.join(root,'src',name+'.js'),'utf8'),context);
const paving=Y.YannanSouthPaving,road=Y.CAMPUS.features.find(f=>f.properties.pickId===465);
function ribbon(id){const f=Y.CAMPUS.features.find(f=>f.properties.pickId===id);return Y.Geo.ribbon(f.geometry.coordinates,f.properties.width,.12).v;}
const north=ribbon(234),south=ribbon(465),merged=Float32Array.from([...north,...south]);

const source=new Float32Array(28);source.set(Y.M.identity());source[20]=7;
const spatial=new Float32Array(5),geometry={v:merged},fit=paving.fit(paving.sourceKey,source,geometry,spatial);
const emitted={};paving.emit({add(key,g,m,tint,meta){emitted[key]={key,v:g.v,m,tint,meta};}});
const patch=emitted[paving.key],kept=emitted[paving.retainedKey];
function area(v){let a=0;for(let i=0;i<v.length;i+=24)a+=Math.abs((v[i+8]-v[i])*(v[i+18]-v[i+2])-(v[i+10]-v[i+2])*(v[i+16]-v[i]))/2;return a;}

test('three overlapped mouths and the photographed alley are the only completed source spans removed',()=>{
 assert.equal(fit.data,source);assert.equal(fit.spatial,spatial);
 assert.deepEqual(fit.geometry.v,Float32Array.from(north.slice(48,-48)));assert.equal(paving.fit(paving.sourceKey,source,fit.geometry,spatial),null);
 assert.equal(paving.fit('route-1098',source,geometry,spatial),null);
 assert.deepEqual(Array.from(fit.removedTriangles),[0,1,8,9,10,11,12,13]);
 assert.deepEqual(Array.from(kept.meta),[7,0,0,0]);assert.equal(kept.tint,'#cbc7b7');
 const recovered=area(merged)-area(fit.geometry.v)-area(kept.v)-area(patch.v);
 assert(Math.abs(recovered-(5.97554+8.55172+4.00340+.252562))<.001);
 assert(area(patch.v)>46.5&&area(patch.v)<46.7);
 const zs=patch.v.filter((_,i)=>i%8===2);
 assert(Math.min(...zs)>471.9&&Math.max(...zs)<495.36);
});

test('the alley material uses the existing running bond with long bricks parallel to the walked lane',()=>{
 assert.equal(patch.key,'footpaths-pond-yannan-south-brick');assert.deepEqual(Array.from(patch.meta),[55,465,0,0]);
 const [a,b]=road.geometry.coordinates,dx=a[0]-b[0],dz=a[1]-b[1],length=Math.hypot(dx,dz);
 for(let i=0;i<patch.v.length;i+=8){
  const x=patch.v[i]-b[0],z=patch.v[i+2]-b[1];
  assert(Math.abs(patch.v[i+6]-3*(x*dx+z*dz)/length)<.00001);
  assert(Math.abs(patch.v[i+7]-3*(-x*dz+z*dx)/length)<.00001);
  assert.equal(patch.v[i+4],1);
 }
});

// The northeast footway ends at the same node as its two carriageways. The
// opposite-side triangle is disconnected from the path inside the garden.
const orphan=[[-44.50341796875,305.5101013183594],[-44.96500015258789,304.6230010986328],[-44.95208045659211,305.74216442731426]].flatMap(([x,z])=>[x,0,z,0,1,0,0,0]);
function count(v,x,z){
 let n=0;
 for(let i=0;i<v.length;i+=24){
  const dx=x-v[i],dz=z-v[i+2],ux=v[i+8]-v[i],uz=v[i+10]-v[i+2],vx=v[i+16]-v[i],vz=v[i+18]-v[i+2],det=ux*vz-uz*vx;
  if(Math.abs(det)<1e-11)continue;
  const u=(dx*vz-dz*vx)/det,w=(ux*dz-uz*dx)/det;
  if(u>=0&&w>=0&&u+w<=1)n++;
 }
 return n;
}
test('each road edge has one visible material wherever the terminal path and carriageway used to coincide',()=>{
 const entries=[[234,0,[[122,1],[122,2],[161,6]]],[234,4,[[122,0],[446,3]]],[465,1,[[77,7],[77,8]]]];
 for(const [id,seg,roads] of entries){
  const v=ribbon(id).slice(seg*48,(seg+1)*48),road=roads.flatMap(([id,segment])=>ribbon(id).slice(segment*48,(segment+1)*48));
  const xs=v.filter((_,i)=>i%8===0),zs=v.filter((_,i)=>i%8===2);
  let contact=0;
  for(let x=Math.min(...xs)+.024;x<Math.max(...xs);x+=.09)for(let z=Math.min(...zs)+.039;z<Math.max(...zs);z+=.09){
   const onRoad=count(road,x,z)>0,onOld=count(v,x,z)>0;
   if(!onOld)continue;
   const onNew=count(kept.v,x,z);
   assert.equal(onNew,onRoad||count(orphan,x,z)>0?0:1);
   if(onRoad)contact++;
  }
  assert(contact>350);
 }
});

test('only the disconnected corner beyond the northeast asphalt gives way to the grass shoulder',()=>{
 assert.equal(count(kept.v,-44.847,305.067),0);
 assert.equal(count(kept.v,-54.618,309.651),1);
 assert(Math.abs(area(orphan)-.2525624)<.000001);
});
