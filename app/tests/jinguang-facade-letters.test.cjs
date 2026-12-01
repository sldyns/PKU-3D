const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const context = vm.createContext({YY: {}, Float32Array});
for (const name of ['math', 'geometry', 'footprints', 'jinguang-facade-letters']) {
  const source = path.join(__dirname, '../src', name + '.js');
  vm.runInContext(fs.readFileSync(source, 'utf8'), context, {filename: source});
}
const letters = context.YY.JinguangFacadeLetters;
const parts = {};
letters.emit({add(key, geometry, transform, colour, parameters) {
  const points = [];
  for (let i = 0; i < geometry.v.length; i += 8) points.push(geometry.v.slice(i, i + 6));
  parts[key.slice('jinguang16-'.length)] = {points, transform, colour, parameters};
}});

function range(points, axis) {
  const values = points.map(point => point[axis]);
  return [Math.min(...values), Math.max(...values)];
}

test('only the two original material-8 planes are retired, with spatial rows kept aligned', () => {
  const placements = [
    [408.29041, 121.07188, 16, 8],
    [408.29041, 121.07188, 17, 8],
    [380, 132, 16, 8],
    [370.90839, 128.6198, 16, 29],
    [370.90839, 128.6198, 16, 8],
  ];
  const data = new Float32Array(placements.length * 28);
  const spatial = Float32Array.from({length: placements.length * 5}, (_, i) => i + .25);
  placements.forEach(([x, z, id, material], i) => {
    const row = data.subarray(28 * i, 28 * (i + 1));
    row.fill(i + .5);
    row[12] = x;
    row[14] = z;
    row[20] = material;
    row[21] = id;
  });
  assert.equal(letters.handles('plane'), true);
  assert.equal(letters.handles('box'), false);
  const geometry = {};
  const result = letters.fit('plane', data, spatial, geometry);
  assert.equal(result.count, 3);
  assert.equal(result.geometry, geometry);
  assert.deepEqual(result.data, data.slice(28, 112));
  assert.deepEqual(result.spatial, spatial.slice(5, 20));
  assert.equal(letters.fit('plane', result.data, result.spatial, geometry), null);
  assert.equal(letters.fit('box', data, spatial, geometry), null);
});

test('east relief is on the masonry, south of the first miniature-window frame', () => {
  const silver = parts.silver.points;
  const returns = parts.returns.points;
  const [left, right] = range(silver, 0);
  const [bottom, top] = range(silver, 1);
  // The as-built mesh has three frame centres at 6.188, 7.138 and 8.088 m.
  assert.ok(left > .90 && 6.188 - .61 / 2 - right > .70);
  assert.ok(bottom > 12 && top < 12.70);
  assert.ok(silver.every(p => p[5] > .999));
  const [back, face] = range(returns, 2);
  assert.ok(back > .0205 && face - back > .05);
  assert.ok(silver.every(p => Math.abs(p[2] - face) < 1e-6));
  // All eight letters occupy their respective columns, with open brick between.
  const triangles = [];
  for (let i = 0; i < silver.length; i += 3) triangles.push(range(silver.slice(i, i + 3), 0));
  const spans = [];
  for (const [min, max] of triangles.sort((a,b) => a[0] - b[0])) {
    const preceding = spans.at(-1);
    if (!preceding || min - preceding[1] > .015) spans.push([min, max]);
    else preceding[1] = Math.max(preceding[1], max);
  }
  assert.equal(spans.length, 8);
});

test('south fascia carries a separate roundel and two lines of open relief lettering', () => {
  const metal = parts.bronze.points;
  const enamel = parts.enamel.points;
  const ink = parts.seal.points;
  const lower = metal.filter(p => p[1] < 7);
  const upper = metal.filter(p => p[1] >= 7);
  assert.ok(lower.length && upper.length);
  assert.ok(range(upper, 1)[0] - range(lower, 1)[1] > .03);
  for (const points of [metal, enamel, ink]) {
    const [bottom, top] = range(points, 1);
    assert.ok(bottom > 6.75 && top < 7.75);
    assert.ok(range(points, 2)[0] > 2.70);
  }
  assert.ok(range(metal, 0)[0] - range(enamel, 0)[1] > .23);
  assert.ok(range(ink, 2)[0] > range(enamel, 2)[1]);
  assert.ok(range(lower, 0)[1] - range(lower, 0)[0] > 4);
  assert.equal(Object.keys(parts).length, 5);
  for (const part of Object.values(parts)) {
    assert.deepEqual(Array.from(part.parameters), [29,16,0,0]);
    assert.ok(part.points.every(p => p.every(Number.isFinite)));
  }
});
