const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const ctx = vm.createContext({YY: {}, Float32Array});
for (const module of ['math', 'geometry', 'footprints', 'science-building-signs']) {
  const file = path.join(__dirname, '../src', module + '.js');
  vm.runInContext(fs.readFileSync(file, 'utf8'), ctx, {filename: file});
}
const signs = ctx.YY.ScienceBuildingSigns;
const meshes = {};
signs.emit({add(key, geometry, matrix, colour, parameters) {
  const points = [];
  for (let i = 0; i < geometry.v.length; i += 8) points.push(geometry.v.slice(i,i+6));
  meshes[key.replace('science-signs-','')] = {points,matrix,colour,owner:parameters[1]};
}});
function span(points,axis) {
  return points.reduce(([lo,hi],p) => [Math.min(lo,p[axis]),Math.max(hi,p[axis])],[Infinity,-Infinity]);
}
function front(part,condition=()=>true) {
  return meshes[part].points.filter(p=>p[5]>.99 && condition(p));
}
test('the raised west signs face the public entrance and fit its existing canopy',()=>{
  const {matrix,owner}=meshes['west-cladding'];
  assert.equal(owner,6); assert.ok(matrix[8]<-.99 && matrix[10]>.13);
  for(const [bottom,top] of [[11,11.53],[11.7,13],[18,19.29]]) {
    const face=front('west-cladding',p=>p[1]>bottom && p[1]<top);
    assert.ok(face.length>150); assert.ok(span(face,2)[0]>.044);
  }
  const school=front('west-fascia'),seal=front('west-roundel');
  assert.ok(span(seal,0)[1]<span(school,0)[0]);
  assert.ok(span(school,0)[0]>39.5 && span(school,0)[1]<45.5);
  assert.ok(span(school,1)[0]>4.285 && span(school,1)[1]<5.235);
  assert.ok(span(school,2)[0]>2.64 && span(seal,2)[0]>2.64);
  assert.ok(span(front('west-emblem'),2)[0]>span(seal,2)[1]);
});
test('east masonry carries two dark lines south and upright characters alongside rotated English north',()=>{
  for(const key of ['south-wing','north-wing','east-roundel','east-emblem']){
    const {owner,matrix,points}=meshes[key];
    assert.equal(owner,7); assert.ok(matrix[8]>.99);
    assert.ok(points.length>150 && points.every(p=>p.every(Number.isFinite)));
  }
  const north=front('north-wing'),cn=north.filter(p=>p[0]>2.4),en=north.filter(p=>p[0]<2.4);
  for(const line of [cn,en]){
    assert.ok(span(line,1)[0]<5.7 && span(line,1)[1]>14.8);
    assert.ok(span(line,0)[1]-span(line,0)[0]<.81);
  }
  assert.ok(span(cn,0)[0]-span(en,0)[1]>.09);
  assert.ok(span(front('east-roundel'),1)[0]>span(cn,1)[1]+.7);
  const south=front('south-wing'),upper=south.filter(p=>p[1]>16),lower=south.filter(p=>p[1]<16);
  assert.ok(span(lower,0)[0]<span(upper,0)[0] && span(lower,0)[1]>span(upper,0)[1]);
  assert.ok(parseInt(meshes['south-wing'].colour.slice(1,3),16)<100);
  assert.equal(Object.keys(meshes).length,8);
});
test('retire exactly the four old west and eleven east atlas rows, preserving other uses of their walls',()=>{
  const rows=[];
  function row(id,material,x,y,z){
    const r=new Float32Array(28);[r[12],r[13],r[14],r[20],r[21]]=[x,y,z,material,id];rows.push(r);
  }
  row(6,8,330.069,12.3,-133.6006);row(6,8,330.069,11.2,-133.6006);
  row(6,8,325.4788,18.8,-167.7939);row(6,8,327.6401,4.76,-132.2656);
  for(const y of [17.65,16.76])row(7,8,417.1955,y,-130.9238);
  for(let k=0;k<9;k++)row(7,8,414.9839,16.8-.63*k,-155.8275);
  row(8,8,330.069,12.3,-133.6006);row(6,2,330.069,12.3,-133.6006);
  row(7,8,414.9839,10,-155.8275);row(6,8,345,12.3,-133.6006);
  const data=Float32Array.from(rows.flatMap(r=>Array.from(r)));
  const sp=Float32Array.from({length:rows.length*5},(_,i)=>i+.25),geometry={};
  const out=signs.fit('plane',data,sp,geometry);
  assert.equal(out.count,4);assert.equal(out.geometry,geometry);
  assert.deepEqual(out.data,data.slice(15*28));assert.deepEqual(out.spatial,sp.slice(15*5));
  assert.equal(signs.fit('plane',out.data,out.spatial,geometry),null);
  assert.equal(signs.fit('box',data,sp,geometry),null);
});
