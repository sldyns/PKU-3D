const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function renderColumns() {
 const context = vm.createContext({YY: {}, Float32Array});
 const names = ['data', 'math', 'geometry', 'models', 'legacy/districts-v9', 'heritage-data',
  'heritage-v31', 'building1107-details', 'southhuabiao1106-details'];
 for (const name of names) {
  const file = path.join(__dirname, '../src', name + '.js');
  vm.runInContext(fs.readFileSync(file, 'utf8'), context, {filename: file});
 }
 const Y = context.YY, rows = new Map();
 const builder = Object.assign(Object.create(Y.Builder.prototype), {cache: {}, origin: [0,0,0],
  rotation: 0, id: 0, anim: 0, solidAreas: [], mapBuildings: [], noPlant() {}, e: {}});
 builder.e.add = (key, g, matrix, color, meta) => {
  const id = meta[1];
  if (!rows.has(id)) rows.set(id, new Map());
  rows.get(id).set(key, {g, matrix, color, material: meta[0]});
 };
 for (const [pickId,id] of [[1107,'node/8074560691'],[1106,'node/4754165059']]) {
  const site = Y.HERITAGE31.find(v => v.id === id);
  Y.Heritage31.render(builder, {properties:{pickId,id,centre:site.centre,rotation:site.rotation}});
 }
 return {Y, rows};
}

test('each huabiao retains its own carving inside a shared guard and four-post stone enclosure', () => {
 const {Y, rows} = renderColumns(), north = rows.get(1107), south = rows.get(1106);
 assert(north.has('northhuabiao1107-dragon-shaft') && north.has('heritage1107-cloud-closed'));
 assert(south.has('v9-huabiao-cloud') && south.has('southhuabiao1106-lotus-band'));
 for (const key of ['huabiao-stone-enclosure','huabiao-twin-guard']) {
  assert.strictEqual(north.get(key).g, south.get(key).g);
  assert.notEqual(north.get(key).matrix[0], south.get(key).matrix[0]);
 }
 for (const [id, group] of rows) {
  assert(group.has('huabiao-west-panel-'+id));
  const guard = group.get('huabiao-twin-guard'), m = guard.matrix;
  const centre = [m[12],m[14]], polygon = Y.HuabiaoEnclosures.footprint(id,centre);
  const coords = guard.g.v.filter((_,i)=>i%8===0);
  const visual = Math.max(...coords) * m[0];
  const collision = Math.max(...polygon.coordinates[0].map(p=>p[0])) - centre[0];
  assert(Math.abs(collision-visual)<1e-5);
  assert.equal(guard.material,9);
  assert.equal(group.get('huabiao-stone-enclosure').material,10);
 }
});
