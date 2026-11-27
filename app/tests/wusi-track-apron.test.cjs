const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const app = path.join(__dirname, '..');
const context = vm.createContext({YY: {}});
for (const name of ['math', 'geometry', 'wusi-track-apron']) {
 vm.runInContext(fs.readFileSync(path.join(app, 'src', name + '.js'), 'utf8'), context);
}
const apron = context.YY.WusiTrackApron;
const anchors = new Map(require('../data/campus-relief.json').anchors);
const datum = id => anchors.get(id) / 100;
function triangles(key) {
 const vertices = apron.surface(key, datum).v, faces = [];
 for (let i = 0; i < vertices.length; i += 24) {
  faces.push([0, 8, 16].map(offset => vertices.slice(i + offset, i + offset + 3)));
 }
 return faces;
}
const green = triangles('site-walk-wusi-track-apron'), red = triangles('site-walk-wusi-track-insets');
const courtEdges = [[321.930,538.018],[325.619,615.975],[327.788,664.697],[329.590,698.263]];
function boundaryX(a, b, z) {
 return a[0] + (b[0] - a[0]) * ((z - a[1]) / (b[1] - a[1]));
}
const near = (a, b, epsilon = 1e-6) => assert.ok(Math.abs(a - b) < epsilon, a + ' vs ' + b);
test('Wusi apron meets the track and all three court slabs along their full edges', () => {
 const track = [[309.512,555.150],[317.847,698.840]];
 const sides = courtEdges;
 vm.runInContext(fs.readFileSync(path.join(app, 'src/data.js'), 'utf8'), context);
 const footprint = id => context.YY.CAMPUS.features.find(f => f.properties.pickId === id).geometry.coordinates[0];
 function contains(id, pair) {
  assert.ok(footprint(id).some((p, i, ring) => {
   const q = ring[(i + 1) % ring.length];
   return pair.every(([x,z]) => (x === p[0] && z === p[1]) || (x === q[0] && z === q[1]));
  }));
 }
 contains(248, track);
 for (let i = 0; i < 3; i++) {
  const court = [288,198,287][i];
  contains(court, [sides[i], sides[i + 1]]);
  for (let z = Math.max(555.150, sides[i][1] + 1); z <= sides[i+1][1] - 1; z += .5) {
   const left = boundaryX(...track, z), right = boundaryX(sides[i], sides[i + 1], z);
   near(apron.heightAt(left, z, datum), datum(248) + .15);
   near(apron.heightAt(right, z, datum), datum(court) + .20);
  }
 }
 near(apron.heightAt(320.8, 628.6, datum), 6.4576, .0001);
});
test('red insets and green apron form one watertight upward-facing surface', () => {
 let redArea = 0, total = 0;
 const edges = new Map();
 for (const [faces, isRed] of [[green, false], [red, true]]) {
  for (const [a,b,c] of faces) {
   const area = ((b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2])) / 2;
   assert.ok(area > 0);
   total += area;
   if (isRed) {
    const z = (a[2] + b[2] + c[2]) / 3;
    assert.ok((z > 557 && z < 623) || (z > 637 && z < 693));
    redArea += area;
   }
   for (const [p,q] of [[a,b],[b,c],[c,a]]) {
    const key = [p.join(','),q.join(',')].sort().join('|');
    if (!edges.has(key)) edges.set(key, []);
    edges.get(key).push([p,q]);
   }
  }
 }
 // A four-metre strip, interrupted under the flag platform.
 near(redArea, 4 * ((623-557) + (693-637)));
 assert.ok(total > 1700 && total < 1900);
 for (const list of edges.values()) {
  if (list.length === 2) continue;
  assert.equal(list.length, 1);
  const [p,q] = list[0], zMid = (p[2] + q[2]) / 2;
  const xMid = (p[0] + q[0]) / 2;
  // Only the exterior ring may have an unpaired edge.
  const atTrack = 309.512 + (317.847-309.512)*(zMid-555.150)/(698.840-555.150);
  const i = zMid < courtEdges[1][1] ? 0 : zMid < courtEdges[2][1] ? 1 : 2;
  const atCourt = boundaryX(courtEdges[i], courtEdges[i+1], zMid);
  assert.ok(Math.abs(zMid-555.150) < 1e-5 || Math.abs(zMid-698.263) < 1e-5 ||
            Math.abs(xMid-atTrack) < 1e-5 || Math.abs(xMid-atCourt) < 1e-5);
 }
});
