const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const context = {YY: {}};
vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../src/campus-terrain.js'), 'utf8'), context);
const {trimAsphalt} = context.YY.CampusTerrain;
function mesh(...points) {
  return {v: Float32Array.from(points.flatMap(([x,z,y=0]) => [x,y,z,0,1,0,2*x+z,z-x])), detailWidth: 5};
}
function triangles(geometry) {
  const v = geometry.v, faces = [];
  for (let i=0; i<v.length; i+=24) faces.push([v.slice(i,i+8),v.slice(i+8,i+16),v.slice(i+16,i+24)]);
  return faces;
}
function area([a,b,c]) {return ((b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]))/2;}

test('stone spanning a grid boundary cuts its footprint once, regardless of face winding', () => {
  const road = mesh([10,0],[18,0],[10,8]);
  const square = [[11,1],[13,1],[13,3],[11,3]];
  for (const indices of [[0,1,2,0,2,3], [2,1,0,3,2,0]]) {
    const stone = mesh(...indices.map(i => square[i]));
    const fitted = trimAsphalt(road, stone);
    assert.equal(fitted.detailWidth, road.detailWidth);
    assert.equal(trimAsphalt(fitted,stone), fitted);
    const faces = triangles(fitted);
    assert.ok(Math.abs(faces.reduce((total,f) => total+area(f),0)-28)<1e-5);
    for (const face of faces) {
      assert.ok(area(face)>0);
      for (const [x,y,z,nx,ny,nz,u,v] of face) {
        assert.deepEqual([y,nx,ny,nz],[0,0,1,0]);
        assert.equal(u,2*x+z); assert.equal(v,z-x);
      }
    }
  }
});

test('only the near-coplanar strip is removed across a grade break', () => {
  const road = mesh([0,0,-.024],[4,0,.024],[0,4,-.024]);
  const cut = trimAsphalt(road, mesh([0,0],[4,0],[0,4]));
  const faces=triangles(cut);
  assert.ok(Math.abs(faces.reduce((total,f) => total+area(f),0)-4)<1e-6);
  for (const f of faces) for (const [x,y] of f) assert.ok(Math.abs(y-(.012*x-.024))<1e-7);
});

test('edge-only contact and a deck above the road preserve the original buffer', () => {
  const road=mesh([0,0],[2,0],[0,2]);
  assert.equal(trimAsphalt(road,mesh([0,2],[2,0],[2,2])),road);
  assert.equal(trimAsphalt(road,mesh([0,0,.5],[2,0,.5],[0,2,.5])),road);
  assert.equal(trimAsphalt(road,road).v.length,0);
});
