'use strict';
const { test, assert, fs, path, vm, crypto, zlib, ...H } = require('./helpers/vm-harness.cjs');
// === campus-perimeter-finishes ===
{ const scope = H.createContext(); H.loadScripts(scope, ['data', 'math', 'geometry', 'visibility', 'm2c1-runtime-site']); const Y = scope.YY, model = Y.CampusPerimeterFinishes, cube = Y.Geo.box();
const line = [[426.320201439, -342.453676259], [426.445417266, -340.064115108]]; const dx = line[1][0] - line[0][0], dz = line[1][1] - line[0][1], yaw = Math.atan2(-dz, dx); function source(n, y, h, d, material, id = 0) {
const x = line[0][0] + (n + .5) * dx, z = line[0][1] + (n + .5) * dz; const m = Y.M.transform([x, y, z], [Math.hypot(dx, dz), h, d], yaw); return [...m, .65, .66, .63, 1, material, id, 0, 1, 0, 0, 1, 1]; }
function fit(key, rows) { const data = Float32Array.from(rows.flat()), spatial = Y.Visibility.prepare(data, cube); return model.fit(key, data, spatial, cube); }
test('the renewal keeps the original footing and makes a low brick sill with alternating solid piers and steel mullions', () => { const plinth = source(0, .30, .28, .44, 10), wall = source(0, 1.26, 1.8, .36, 24);
const belt = n => source(n, 2.10, .11, .46, 10), unrelated = source(0, 2.10, .11, .46, 10, 77); const parts = [plinth, wall, belt(0), belt(1), belt(2), belt(14), unrelated], update = fit('box', parts);
assert.equal(update.count, parts.length); const result = i => update.data.subarray(i * 28, i * 28 + 28); assert.deepEqual(result(0).subarray(0, 16), Float32Array.from(plinth.slice(0, 16))); assert.equal(result(1)[20], 27);
assert.ok(Math.abs(result(1)[13] + result(1)[5] / 2 - .72) < 1e-5); assert.ok(Math.abs(result(1)[13] - result(1)[5] / 2 + .05) < 1e-5); assert.ok(Math.abs(result(2)[13] + result(2)[5] / 2 - 2.58) < 1e-5);
assert.ok(Math.abs(result(3)[13] + result(3)[5] / 2 - 2.42) < 1e-5); assert.deepEqual([2, 3, 4, 5].map(i => result(i)[20]), [27, 29, 27, 27]); assert.deepEqual(result(6), Float32Array.from(unrelated));
assert.deepEqual(update.spatial, Y.Visibility.prepare(update.data, cube)); });
test('the existing eastern tile instance becomes open steel and uses the original alignment including its end support', () => { const row = source(0, .16, 1, 1, 18), update = fit('perimeter336-east-tile-coping', [row]);
assert.deepEqual(update.data.subarray(0, 16), Float32Array.from(row.slice(0, 16))); assert.equal(update.data[20], 29); assert.equal(update.data[19], 3); const v = update.geometry.v; assert.ok(v instanceof Float32Array);
assert.ok(v.every(Number.isFinite)); let sawPicket = false; for (let i = 0; i < v.length; i += 24) { const y = [v[i + 1], v[i + 9], v[i + 17]]; if (Math.min(...y) > 1.4 || Math.max(...y) < 1.1) continue;
const x = [v[i], v[i + 8], v[i + 16]]; assert.ok(Math.max(...x) - Math.min(...x) < .06, 'no continuous solid faces through the middle of the panel'); sawPicket = true; }
assert.ok(sawPicket); const tops = []; for (let i = 1; i < v.length; i += 8) tops.push(v[i]); assert.ok(Math.abs(Math.max(...tops) - 2.2515) < .01); assert.deepEqual(update.spatial, Y.Visibility.prepare(update.data, update.geometry)); });
test('shared rowlock and moulding details follow only their source sections and retain opposite faces', () => { const parts = [], engine = { add: (key, g, m, colour, meta) => parts.push({ key, g, m, meta }) };
const run = { a: line[0], c: line[1], campus: true }; model.emitCourses(engine, [{ ...run, style: 'tiled-wall' }, { ...run, style: 'masonry' }, { ...run, style: 'rubble' }, { ...run, style: 'masonry', campus: false }]);
assert.deepEqual(parts.map(r => r.key), ['perimeter-east-rowlock', 'perimeter-south-cap-moulding']); for (const { g, m, meta } of parts) { assert.equal(meta[1], 0); assert.ok(g.v.every(Number.isFinite));
assert.ok(Math.abs(2.4 * Math.hypot(m[0], m[2]) - Math.hypot(dx, dz)) < .00001); const normals = g.v.filter((_, i) => i % 8 === 5); assert.ok(normals.some(n => n > .5) && normals.some(n => n < -.5)); }
const ys = parts.map(r => Array.from(r.g.v).filter((_, i) => i % 8 === 1)); assert.ok(ys[0].every(y => y > .48 && y < .58), 'rowlock clears raised sill');
assert.ok(Math.min(...ys[1]) > 2.24 && Math.max(...ys[1]) < 2.34, 'moulding rises with south wall'); });
test('six side returns meet the generated rail ends and the outer gate frames on the terrain', () => { const ctx = H.createContext();
const y = H.loadScripts(ctx, ['data', 'math', 'geometry', 'footprints', 'visibility', 'm2c1-bake-heritage', 'm2c1-runtime-core', 'm2c1-runtime-site']); delete y.CampusWallUpgrade;
y.CampusTerrain.configure(H.readJSON('data/campus-relief.json')); const runs = y.Fences35.plan(y.CAMPUS).filter(r => r.campus && r.a[0] > 430 && r.c[0] > 430 && r.a[1] > 0 && r.a[1] < 390);
const records = [], key = 'perimeter335-portal-railing'; y.CampusPerimeterFinishes.emitCourses({ add(k, g, m, c, meta) { if (k === key) records.push({ g, m, c, meta }); } }, runs);
const plinths = records.filter(r => r.meta[0] === 10), steel = records.filter(r => r.meta[0] === 29); assert.equal(plinths.length, 6); assert.ok(steel.length > 6); assert.equal(new Set(records.map(r => r.g)).size, 1);
const originalEnds = runs.flatMap(r => [r.a, r.c]), distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]); const ends = m => [-.5, .5].map(t => [m[12] + t * m[0], m[14] + t * m[2]]); const goals = [];
for (const [id, offsets] of [[764, [[0, -18.825], [0, 18.825]]], [765, [[.2, -10.3975], [1.75, 9.1875]]], [766, [[2.6, -11.6725], [2.6, 11.6725]]]]) {
const [x, z] = y.CAMPUS.features.find(f => f.properties.pickId === id).geometry.coordinates; for (const [dx, dz] of offsets) goals.push({ x, z, point: [x + dx, z + dz] }); }
for (const row of plinths) { const [a, b] = ends(row.m), index = goals.findIndex(g => distance(g.point, b) < .0001); assert.ok(index >= 0); const [goal] = goals.splice(index, 1); assert.ok(originalEnds.some(p => distance(p, a) < .0001));
assert.ok((a[1] - b[1]) * (b[1] - goal.z) > 0, 'the complete segment lies beyond the visible gate face'); const data = Float32Array.from([...row.m, ...y.M.color(row.c), 1, ...row.meta, 0, 0, 1, 1]);
const spatial = y.Visibility.prepare(data, row.g); y.CampusTerrain.place(key, data, spatial, row.g, false, runs); for (const [i, p] of [a, b].entries()) { const h = data[13] + (i - .5) * data[1] - y.CampusTerrain.height(...p);
assert.ok(Math.abs(h + .5 * data[5] - .42) < .0001, 'plinth top follows neighbouring fence datum'); assert.ok(h - .5 * data[5] < 0, 'lower edge reaches beneath the modelled ground'); }
const rails = steel.filter(r => ends(r.m).every((p, k) => distance(p, [a, b][k]) < .0001)); assert.equal(rails.length, 2); const ys = rails.map(r => r.m[13]);
assert.ok(Math.min(...ys) > .47 && Math.max(...ys) > 2.40, 'bottom rail clears plinth and top rail rises with 2.50 m fence'); }
assert.equal(goals.length, 0); });
test('PerimeterPolish raises perimeter heights, seals SW/Yanyuan gaps, and fixes courtyard Z-fighting and barcode facades', () => { const ctx = H.createContext();
const y = H.loadScripts(ctx, ['data', 'math', 'geometry', 'visibility', 'footprints', 'models', 'm2c1-bake-adapters', 'm2c1-bake-heritage',
'm2c1-bake-late', 'm2c2-bake-early', 'm2c2-bake-late', 'm2c1-runtime-core', 'm2c2-runtime-offline-west']); const P = y.PerimeterPolish, M = y.M, mk = (m, mat, id = 0) => [...m, .6, .6, .6, 1, mat, id, 0, 1, 0, 0, 1, 1];
assert.deepEqual(JSON.parse(JSON.stringify(P.copingHeights)), { rubble: 2.665, masonry: 2.677 }); const boxRows = [mk(M.transform([-450, 1.17, 100], [2.4, 2.02, .42], 0), 10), mk(M.transform([-450, 2.25, 100], [2.4, .14, .55], 0), 10),
mk(M.transform([0, 1.20, 750], [2.4, 1.80, .40], 0), 24), mk(M.transform([0, 2.15, 750], [2.4, .20, .43], 0), 18), mk(M.transform([0, 2.29, 750], [2.4, .08, .52], 0), 10), mk(M.transform([180, .26, -420], [2.4, .20, .26], 0), 10),
mk(M.transform([470, 1.21, 550], [.09, 2.1, .09], 0), 29), mk(M.transform([470, .38, 550], [2.4, .065, .065], 0), 29), mk(M.transform([470, 2.18, 550], [2.4, .065, .065], 0), 29),
mk(M.transform([470, 1.21, 550], [.035, 1.94, .035], 0), 29), mk(M.transform([-306.2, 1.21, 690], [.09, 2.1, .09], 0), 29), mk(M.transform([310, 1.94, 590], [.09, 3.88, .09], 0), 29, 753)]; const boxBuf = Float32Array.from(boxRows.flat());
const boxFit = P.fit('box', boxBuf, y.Visibility.prepare(boxBuf, cube), cube); assert.equal(boxFit.count, 12, 'SW corner leg fence post zeroed in-place to keep relief-footings indices invariant');
const at = i => boxFit.data.subarray(i * 28, i * 28 + 28); assert.ok(Math.abs(at(0)[13] - at(0)[5] / 2 - .03) < 1e-5 && Math.abs(at(0)[13] + at(0)[5] / 2 - 2.52) < 1e-5); assert.ok(Math.abs(at(1)[13] - 2.59) < 1e-5);
assert.ok(Math.abs(at(2)[13] - at(2)[5] / 2 - .30) < 1e-5 && Math.abs(at(2)[13] + at(2)[5] / 2 - 2.44) < 1e-5); assert.ok(Math.abs(at(3)[13] - 2.49) < 1e-5 && Math.abs(at(4)[13] - 2.63) < 1e-5);
assert.ok(Math.abs(at(5)[13] + at(5)[5] / 2 - .42) < 1e-5 && Math.abs(at(5)[13] - at(5)[5] / 2) < 1e-5); assert.ok(Math.abs(at(6)[13] + at(6)[5] / 2 - 2.50) < 1e-5);
assert.ok(Math.abs(at(7)[13] - .48) < 1e-5 && Math.abs(at(8)[13] - 2.41) < 1e-5); assert.ok(Math.abs(at(9)[13] + at(9)[5] / 2 - 2.42) < 1e-5); assert.equal(at(10)[0], 0); assert.equal(at(10)[13], -999);
assert.deepEqual(at(11), Float32Array.from(boxRows[11]), '753 sports fence row untouched'); const rub = y.Perimeter335.rubbleMeshes(0)[0], rRow = Float32Array.from(mk(M.transform([-450, .16, 100], [1, 1, 1], 0), 21));
const rubFit = P.fit('perimeter335-rubble-0-0', rRow, y.Visibility.prepare(rRow, rub), rub); const rys = Array.from(rubFit.geometry.v).filter((_, i) => i % 8 === 1);
assert.ok(Math.abs(Math.min(...rys) + .16) < 1e-5 && Math.abs(Math.max(...rys) - 2.36) < 1e-4); assert.equal(P.handles('perimeter-south-cap-moulding'), true); const mRow = Float32Array.from(mk(M.transform([0, .16, 750], [1, 1, 1], 0), 21));
const mFit = P.fit('perimeter-south-cap-moulding', mRow, new Float32Array(5), { v: Float32Array.from([0, 2.244, .2, 0, 1, 0, 0, 0, 1, 2.331, .2, 0, 1, 0, 1, 0, 1, 2.244, -.2, 0, 1, 0, 1, 1]) });
assert.ok(Math.abs(mFit.geometry.v[1] - 2.584) < 1e-5 && Math.abs(mFit.geometry.v[9] - 2.671) < 1e-5, 'south cap moulding raised +0.34m to seat under raised cap');
const rB = [], rE = { add: (k, g, m, c, meta) => rB.push({ k, g, m, meta }) };
y.Perimeter336North.renderRail({ geo: (k, fn) => fn(), mesh: (k, g, x, y0, z, sx, sy, sz) => rE.add(k, g, M.transform([x, .16 + y0, z], [sx, sy, sz], 0), '#000', [29, 0, 0, 0]), box: () => {}, id: 0, origin: [0, 0, 0], rotation: 0, anim: 0 }, 2.4, { height: 1.8 });
const pan = rB.find(r => r.k === 'north336-rail-panel'), pst = rB.find(r => r.k === 'north336-rail-post'); const panRow = Float32Array.from(mk(pan.m, 29)), pstRow = Float32Array.from(mk(pst.m, 29));
const panFit = P.fit('north336-rail-panel', panRow, y.Visibility.prepare(panRow, pan.g), pan.g); const pstFit = P.fit('north336-rail-post', pstRow, y.Visibility.prepare(pstRow, pst.g), pst.g);
const pys = Array.from(panFit.geometry.v).filter((_, i) => i % 8 === 1), qys = Array.from(pstFit.geometry.v).filter((_, i) => i % 8 === 1);
assert.ok(Math.abs(.16 + Math.max(...pys) - 2.38) < 1e-4 && Math.abs(.16 + Math.min(...pys) - .3975) < 1e-4); assert.ok(Math.abs(.16 + Math.max(...qys) - 2.48) < 1e-4 && Math.abs(.16 + Math.min(...qys)) < 1e-4);
const glassRows = Array.from({ length: 20 }, (_, k) => mk(M.transform([-15 + k * .12, 2.33, -566], [.071, 1.826, .004], 0), 5, 357));
const frameRows = glassRows.flatMap((_, k) => { const x = -15 + k * .12; return [mk(M.transform([x - .035, 2.33, -566], [.003, 1.98, .01], 0), 6, 357), mk(M.transform([x + .035, 2.33, -566], [.003, 1.98, .01], 0), 6, 357), mk(M.transform([x, 1.42, -566], [.075, .10, .01], 0), 6, 357), mk(M.transform([x, 3.24, -566], [.075, .10, .01], 0), 6, 357)]; });
const gBuf = Float32Array.from(glassRows.flat()), fBuf = Float32Array.from(frameRows.flat()); const gFit = P.fit('v30-v17-glass', gBuf, y.Visibility.prepare(gBuf, cube), cube);
const fFit = P.fit('v30-v17-window-frame', fBuf, y.Visibility.prepare(fBuf, cube), cube); assert.equal(gFit.count, 1); assert.equal(fFit.count, 4); assert.ok(gFit.data[0] > .5); const slab355 = Float32Array.from([
...mk(M.transform([-20.3, 4.855, -539.12], [24.09, .09, 13.91], -.136), 6, 355), ...mk(M.transform([-24.76, 2.69, -532.24], [2.14, 4.42, .24], -.136), 24, 355)]);
const fit355 = P.fit('v30-box', slab355, y.Visibility.prepare(slab355, cube), cube); assert.equal(fit355.count, 2, '355 flat red-brown slab dropped and wall stepped cleanly at porch junction');
assert.ok(fit355.data.subarray(28, 56)[13] + fit355.data.subarray(28, 56)[5] / 2 < 4.26); const upRoof = { v: Float32Array.from([0, 9, 0, 0, 1, 0, 0, 0, 0, 9, 1, 0, 1, 0, 0, 1, 1, 9, 0, 0, 1, 0, 1, 0]) };
const skinFit = P.fit('langrun345-roof-inner-skin', Float32Array.from(mk(M.identity(), 6, 345)), new Float32Array(5), upRoof);
assert.ok(skinFit.geometry.v[1] < 8.80 && skinFit.geometry.v[4] < 0, '345 inner skin lowered and flipped downward'); const emitted = []; P.emit({ add: (k, g, m, c, meta) => emitted.push({ k, g, m: Array.from(m), c, meta }) });
const swMasonry = emitted.filter(e => e.k === 'perimeter335-polish-box' && e.meta[0] === 24 && e.m[12] < -300 && e.m[14] > 620);
const yanyuanRail = emitted.filter(e => e.k === 'perimeter335-polish-box' && e.meta[0] === 29 && e.m[12] > 473 && e.m[14] > 572); assert.ok(swMasonry.length >= 57, 'SW corner leg emits continuous solid masonry');
assert.ok(yanyuanRail.length >= 10, 'Yanyuan gate north gap sealed with 2.50 m fence'); assert.ok(emitted.some(e => e.k === 'site-wall-coping' && e.m[12] < -375), 'rubble connection coping emitted'); }); }
// === campus-road-curbs ===
{ const campus = H.readJSON('data/campus.json'); function createContext() { const ctx = H.createContext({ YY: { CAMPUS: campus } }); H.loadScripts(ctx, ['math', 'geometry', 'footprints', 'visibility', 'm2c1-runtime-polish']); return ctx.YY;
}
let cachedEmit = null; function getEmit() { if (!cachedEmit) { const Y = createContext(), buckets = {}; Y.CampusRoadVegetationPolish.emit({ add(k, g) { buckets[k] = g; } }); cachedEmit = { Y, buckets }; }
return cachedEmit; }
const cross2 = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
test('CampusRoadVegetationPolish repairs pinched vehicular & footpath corners without mutating Geo.ribbon', () => { const { Y, buckets } = getEmit(); const fillets = buckets['site-verge-campus-road-fillets'];
const footPatches = buckets['site-verge-campus-footpath-patches']; assert.ok(fillets && fillets.v.length > 0, 'expected site-verge-campus-road-fillets');
assert.ok(footPatches && footPatches.v.length > 0, 'expected site-verge-campus-footpath-patches'); for (const bucket of [fillets.v, footPatches.v]) { for (let i = 0; i < bucket.length; i += 8) {
assert.ok(bucket[i + 4] > 0.99, `patch normal must point upward (+Y), saw ${bucket[i + 4]}`); } }
const faces = []; const pushFaces = v => { for (let i = 0; i < v.length; i += 24) faces.push([[v[i], v[i + 2]], [v[i + 8], v[i + 10]], [v[i + 16], v[i + 18]]]); }; pushFaces(fillets.v);
const f457 = campus.features.find(f => f.properties.pickId === 457); const f60 = campus.features.find(f => f.properties.pickId === 60); pushFaces(Y.Geo.ribbon(f457.geometry.coordinates, 4, .12).v);
pushFaces(Y.Geo.ribbon(f60.geometry.coordinates, 4, .12).v); const grid = new Map(); const addTri = (idx, [a, b, c]) => { const minX = Math.floor(Math.min(a[0], b[0], c[0]) / 20), maxX = Math.floor(Math.max(a[0], b[0], c[0]) / 20);
const minZ = Math.floor(Math.min(a[1], b[1], c[1]) / 20), maxZ = Math.floor(Math.max(a[1], b[1], c[1]) / 20); for (let gx = minX; gx <= maxX; gx++) for (let gz = minZ; gz <= maxZ; gz++) {
const k = gx + ',' + gz; if (!grid.has(k)) grid.set(k, []); grid.get(k).push(idx); } }; faces.forEach((f, idx) => addTri(idx, f)); const covered = p => { const list = grid.get(Math.floor(p[0] / 20) + ',' + Math.floor(p[1] / 20)) || [];
return list.some(idx => { const [a, b, c] = faces[idx], det = cross2(a, b, c); if (Math.abs(det) < 1e-8) return false; const u = cross2(b, c, p) / det, v = cross2(c, a, p) / det, w = 1 - u - v; return u >= -1e-5 && v >= -1e-5 && w >= -1e-5;
}); }; const pts457 = f457.geometry.coordinates; for (let seg = 0; seg < pts457.length - 1; seg++) { const a = pts457[seg], b = pts457[seg + 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
const ux = (b[0] - a[0]) / len, uz = (b[1] - a[1]) / len, nx = -uz, nz = ux; for (let d = 0.4; d <= len - 0.4; d += 0.8) { for (const off of [-1.85, 0, 1.85]) { const px = a[0] + ux * d + nx * off, pz = a[1] + uz * d + nz * off;
assert.ok(covered([px, pz]), `Triangle Loop 457 sample [${px.toFixed(2)}, ${pz.toFixed(2)}] must remain full-width paved`); } } } });
test('CampusRoadVegetationPolish emits grounded continuous curbs, 0 X-crossings, and full Triangle Loop junction', () => { const { Y, buckets } = getEmit(); const fillets = buckets['site-verge-campus-road-fillets'];
assert.ok(fillets && fillets.v.length > 0); const curbKeys = Object.keys(buckets).filter(k => k.startsWith('site-verge-campus-road-curbs')); assert.ok(curbKeys.length > 0); let minY = Infinity, maxY = -Infinity; const topSegs = [];
for (const k of curbKeys) { const v = buckets[k].v; for (let i = 0; i < v.length; i += 8) { minY = Math.min(minY, v[i + 1]); maxY = Math.max(maxY, v[i + 1]); }
for (let i = 0; i + 48 <= v.length; i += 48) { if (Math.abs(v[i + 1] - 0.185) < 1e-4 && Math.abs(v[i + 9] - 0.185) < 1e-4 && Math.abs(v[i + 17] - 0.185) < 1e-4 && Math.abs(v[i + 41] - 0.185) < 1e-4) {
assert.ok(v[i + 4] > 0.9, 'curb top normal points upward'); topSegs.push([[(v[i] + v[i + 8]) * 0.5, (v[i + 2] + v[i + 10]) * 0.5], [(v[i + 16] + v[i + 40]) * 0.5, (v[i + 18] + v[i + 42]) * 0.5]]); } } }
assert.ok(minY <= -0.04, `expected grounded curb minY <= -0.04, saw ${minY}`); assert.ok(maxY <= 0.195, `expected low curb maxY <= 0.195, saw ${maxY}`); function segCrossPoint(a, b, c, d) {
const d1 = cross2(c, d, a), d2 = cross2(c, d, b), d3 = cross2(a, b, c), d4 = cross2(a, b, d); if (d1 * d2 >= -1e-6 || d3 * d4 >= -1e-6) return null; const denom = (a[0] - b[0]) * (c[1] - d[1]) - (a[1] - b[1]) * (c[0] - d[0]);
if (Math.abs(denom) < 1e-9) return null; const t = ((a[0] - c[0]) * (c[1] - d[1]) - (a[1] - c[1]) * (c[0] - d[0])) / denom; return [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]; }
const grid = new Map(); for (let i = 0; i < topSegs.length; i++) { const [a, b] = topSegs[i]; const minX = Math.floor(Math.min(a[0], b[0]) / 10), maxX = Math.floor(Math.max(a[0], b[0]) / 10);
const minZ = Math.floor(Math.min(a[1], b[1]) / 10), maxZ = Math.floor(Math.max(a[1], b[1]) / 10); for (let gx = minX; gx <= maxX; gx++) for (let gz = minZ; gz <= maxZ; gz++) { const gk = gx + ',' + gz; if (!grid.has(gk)) grid.set(gk, []);
grid.get(gk).push(i); } }
const seen = new Set(); let trueCrossings = 0; for (const list of grid.values()) { for (let p = 0; p < list.length; p++) for (let q = p + 1; q < list.length; q++) { const i = list[p], j = list[q], pk = i < j ? i + ':' + j : j + ':' + i;
if (seen.has(pk)) continue; seen.add(pk); const [a, b] = topSegs[i], [c, d] = topSegs[j], pt = segCrossPoint(a, b, c, d); if (!pt) continue;
const minEnd = Math.min(Math.hypot(pt[0] - a[0], pt[1] - a[1]), Math.hypot(pt[0] - b[0], pt[1] - b[1]), Math.hypot(pt[0] - c[0], pt[1] - c[1]), Math.hypot(pt[0] - d[0], pt[1] - d[1])); if (minEnd > 0.25) trueCrossings++; } }
assert.equal(trueCrossings, 0, `expected 0 interior curb X-crossings across campus, saw ${trueCrossings}`); const adj = Array.from({ length: topSegs.length }, () => []), ptGrid = new Map(); const addEnd = (idx, pt) => {
const kx = Math.round(pt[0] * 4), kz = Math.round(pt[1] * 4); for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) { const k = (kx + dx) + ',' + (kz + dz);
for (const other of ptGrid.get(k) || []) if (other !== idx) { adj[idx].push(other); adj[other].push(idx); } }
const hk = kx + ',' + kz; if (!ptGrid.has(hk)) ptGrid.set(hk, []); ptGrid.get(hk).push(idx); }; for (let i = 0; i < topSegs.length; i++) { addEnd(i, topSegs[i][0]); addEnd(i, topSegs[i][1]); }
const visited = new Uint8Array(topSegs.length); let shortOrphans = 0; for (let i = 0; i < topSegs.length; i++) { if (visited[i]) continue; const stack = [i]; visited[i] = 1; let compLen = 0; while (stack.length) {
const u = stack.pop(), [a, b] = topSegs[u]; compLen += Math.hypot(b[0] - a[0], b[1] - a[1]); for (const w of adj[u]) if (!visited[w]) { visited[w] = 1; stack.push(w); } }
if (compLen < 2.5) shortOrphans++; }
assert.equal(shortOrphans, 0, `expected 0 isolated curb fragments < 2.5m, saw ${shortOrphans}`); const arcSegCountNear = (x, z, rad) => topSegs.filter(([a, b]) => { const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
return len > 0.15 && len < 1.6 && Math.hypot((a[0] + b[0]) * 0.5 - x, (a[1] + b[1]) * 0.5 - z) < rad; }).length; assert.ok(arcSegCountNear(22.4, 436.8, 10) >= 4, 'expected curved corner curb arcs at Triangle West [22.4,436.8]');
assert.ok(arcSegCountNear(106.5, 434.0, 12) >= 8, 'expected curved corner curb arcs at Wusi/Centennial [106.5,434.0]');
assert.ok(arcSegCountNear(-309.0, 419.8, 16) >= 4, 'expected curved corner curb arcs at Shaoyuan/Yannan [-309.0,419.8]'); for (const [a, b] of topSegs) {
assert.ok(Math.hypot((a[0] + b[0]) * 0.5 + 306.2, (a[1] + b[1]) * 0.5 - 424.2) > 0.8, 'Shaoyuan/Yannan grass island interior must stay free of pointed curbs'); }
assert.ok(arcSegCountNear(-4.1, 417.5, 4) >= 4, 'expected 497<->202 curved curb arc near [-4.1,417.5]'); assert.ok(topSegs.some(([a, b]) => { const minZ = Math.min(a[1], b[1]), maxZ = Math.max(a[1], b[1]), mx = (a[0] + b[0]) * 0.5;
return mx > 21.2 && mx < 22.2 && minZ <= 459.8 && maxZ >= 460.1; }), 'expected continuous bridged West curb across z=459.8..460.1 at [23.8,459.9]');
assert.ok(arcSegCountNear(-304.3, 426.5, 2.5) >= 4, 'expected smooth Y-nose curb hugging [-304.3,426.5]');
assert.equal(topSegs.filter(([a, b]) => Math.hypot((a[0] + b[0]) * 0.5 + 303.5, (a[1] + b[1]) * 0.5 - 428.2) < 1.0).length, 0, 'expected 0 Y-nose curb segments shifted south into grass at [-303.5,428.2]');
const f457 = campus.features.find(f => f.properties.pickId === 457); const f60 = campus.features.find(f => f.properties.pickId === 60); const faces = [];
for (const src of [Y.Geo.ribbon(f457.geometry.coordinates, 4, .12).v, Y.Geo.ribbon(f60.geometry.coordinates, 4, .12).v, fillets.v]) {
for (let i = 0; i < src.length; i += 24) faces.push([[src[i], src[i + 2]], [src[i + 8], src[i + 10]], [src[i + 16], src[i + 18]]]); }
const covered = p => faces.some(([a, b, c]) => { const det = cross2(a, b, c); if (Math.abs(det) < 1e-8) return false; const u = cross2(b, c, p) / det, v = cross2(c, a, p) / det, w = 1 - u - v; return u >= -1e-5 && v >= -1e-5 && w >= -1e-5;
}); for (let z = 457; z <= 463; z += 0.5) for (let x = 22.2; x <= 25.3; x += 0.3) { assert.ok(covered([x, z]), `Triangle Loop junction sample [${x.toFixed(1)}, ${z.toFixed(1)}] must be paved`); } }); }
// === campus-road-junctions ===
{ const env = H.createContext(); H.loadScripts(env, ['data', 'math', 'geometry', 'visibility', 'm2c1-runtime-site', 'm2c1-runtime-core']);
{ const keep = new Set(['CAMPUS', 'M', 'Geo', 'Footprints', 'Visibility', 'CampusRoadJunctions', 'CampusTerrain', 'Landscape42', 'Builder']); for (const k of Object.keys(env.YY)) if (!keep.has(k)) delete env.YY[k]; }
const Y = env.YY, R = Y.CampusRoadJunctions, shared = 'roads-pond-ground-cut-5'; const meshes = new Map(); R.emit({ add(key, g, matrix, color, meta) { meshes.set(key, { g, color, meta }); } }); function triangles(g) { const faces = [];
for (let k = 0; k < g.v.length; k += 24) faces.push([0, 8, 16].map(i => [g.v[k + i], g.v[k + i + 2], g.v[k + i + 1], g.v[k + i + 7]])); return faces; }
const cross = (a, b, q) => (b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0]); function twiceArea(poly) { let sum = 0; for (let i = 2; i < poly.length; i++) sum += cross(poly[0], poly[i - 1], poly[i]); return sum; }
function overlap(a, b) { let p = a; for (let i = 0; i < 3; i++) { const c = b[i], d = b[(i + 1) % 3], next = []; for (let k = 0; k < p.length; k++) { const q = p[k], s = p[(k + 1) % p.length], v = cross(c, d, q), w = cross(c, d, s);
if (v <= 0) next.push(q); if (v * w < 0) next.push([q[0] + (s[0] - q[0]) * v / (v - w), q[1] + (s[1] - q[1]) * v / (v - w)]); }
p = next; }
return Math.abs(twiceArea(p)) / 2; }
function heightAt(faces, point) { for (const [a, b, c] of faces) { const det = cross(a, b, c), weights = [cross(b, c, point) / det, cross(c, a, point) / det, cross(a, b, point) / det];
if (weights.every(w => w >= -1e-7)) return weights[0] * a[2] + weights[1] * b[2] + weights[2] * c[2]; }
return null; }
const original = new Y.Geo.Geometry(); for (const id of [30, 31, 36, 37, 62, 87, 88, 417, 75]) { const f = Y.CAMPUS.features.find(f => f.properties.pickId === id);
original.v.push(...Y.Geo.ribbon(f.geometry.coordinates, f.properties.width, .12).v); }
const rows = Float32Array.from([...Y.M.identity(), 1, 1, 1, 1, 15, 0, 0, 0, 0, 0, 1, 1]), bounds = Y.Visibility.prepare(rows, original); const fit = R.fit(shared, rows, bounds, original);
const road = triangles(meshes.get('site-walk-campus-road-junctions').g); const sleeves = triangles(meshes.get('roads-pond-junction-approaches').g); const links = triangles(meshes.get('site-walk-campus-junction-landings').g);
const old = triangles(original);
test('three mapped junctions replace only the ten matched road segments', () => { assert.equal(fit.removedTriangles.length, 20); const removed = new Set(fit.removedTriangles), expected = [];
old.forEach((_, i) => { if (!removed.has(i)) expected.push(...original.v.slice(i * 24, i * 24 + 24)); }); assert.deepEqual(fit.geometry.v, new Float32Array(expected)); assert.equal(R.fit(shared, rows, bounds, fit.geometry), null);
assert.equal(R.fit('footpaths-pond-ground-cut-6', rows, bounds, original), null); for (const [key, { meta }] of meshes) assert.equal(meta[0], key.endsWith('landings') ? 55 : 15); const academic = road.filter(t => t.every(p => p[0] > 180));
assert(academic.length && academic.every(t => t.every(p => p[3] === -36))); assert(sleeves.some(t => t.some(p => p[3] === -36) && t.some(p => p[3] === 0)), 'the first east branch rejoins the ordinary asphalt'); });
test('there is one surface through each road mouth and the gaps beside the teaching promenade are paved', () => { const surfaces = [...road, ...sleeves, ...links].filter(t => Math.abs(twiceArea(t)) > 1e-9);
for (let i = 0; i < surfaces.length; i++) { assert(twiceArea(surfaces[i]) < 0, 'walk surfaces face upward');
for (let j = i + 1; j < surfaces.length; j++) assert(overlap(surfaces[i], surfaces[j]) < .000002, 'a lane or promenade end double-covers its neighbour'); }
for (const p of [[218.071, 372.086], [103.008, 436.968], [-305.012, 426.277]]) { assert.equal(heightAt(old, p), null, 'the former square corner exposed grass');
assert(Math.abs(heightAt(road, p) - .12) < .0001, 'the fitted turning apron supports the visitor'); }
for (const p of [[220.5, 366.0], [220.5, 372.10]]) { assert.equal(heightAt(old, p), null); const y = heightAt(links, p); assert(y > .12 && y < .145, 'the two accessible shoulders descend to the street'); }
for (const p of [[215.081, 369.356], [106.517913, 433.978], [-309.042, 419.777]]) { assert(Math.abs(heightAt(road, p) - .12) < 1e-7); } }); Y.CampusTerrain.configure(H.readJSON('data/campus-relief.json'));
const street = 'roads-pond-ground-cut-5', control = 'roads-pond-control'; function roads(ids) { const g = new Y.Geo.Geometry(); for (const id of ids) { const f = Y.CAMPUS.features.find(f => f.properties.pickId === id);
g.v.push(...Y.Geo.ribbon(f.geometry.coordinates, f.properties.width, .12).v); }
return g; }
function localFaces(key, g, [x, z]) { return triangles(Y.CampusTerrain.warp(key, g)).filter(t =>
!t.every(p => p[0] < x - 5) && !t.every(p => p[0] > x + 5) && !t.every(p => p[1] < z - 5) && !t.every(p => p[1] > z + 5)); }
function heights(faces, p) { const hits = []; for (const [a, b, c] of faces) { const signed = cross(a, b, c); if (!signed) continue; const u = cross(b, c, p) / signed, v = cross(c, a, p) / signed, w = 1 - u - v;
if (Math.min(u, v, w) > 0) hits.push(a[2] * u + b[2] * v + c[2] * w); }
return hits; }
test('graded cross streets and T junctions keep their old footprint and have one asphalt surface', () => { for (const [ids, centre] of [[[31, 59], [118.472, 651.428]], [[62, 61], [-308.154, 609.335]], [[155, 43, 161], [-202.006, 92.247]],
[[448, 449, 27], [222.417, -331.36]], [[97, 98], [314.713, -180.431]], [[77, 202], [-24.084, 496.291]]]) { const g = roads(ids), before = localFaces(control, g, centre), after = localFaces(street, g, centre); let previouslyDoubled = 0;
for (let x = -4.96; x < 5; x += .25) for (let z = -4.91; z < 5; z += .25) { const p = [centre[0] + x, centre[1] + z], old = heights(before, p), now = heights(after, p); if (old.length > 1) previouslyDoubled++;
assert.equal(now.length, old.length ? 1 : 0, 'preserved edges and single coverage at ' + p); if (old.length) assert(Math.abs(Math.max(...old) - now[0]) < .00001); }
assert(previouslyDoubled > 100, 'junction originally had overlapping carriageways'); } });
test('partially excavated crossings and raised decks retain their source geometry', () => { const g = roads([31, 59]), offset = roads([31]).v.length; const f = Y.CAMPUS.features.find(f => f.properties.pickId === 59);
const crossing = f.geometry.coordinates.findIndex(p => p[0] === 118.472 && p[1] === 651.428); const partial = { v: g.v.slice() }; partial.v.splice(offset + (crossing - 1) * 48, 24);
const elevated = { v: g.v.map((n, i) => i % 8 === 1 ? n + 1 : n) }; for (const source of [partial, elevated]) { const a = Y.CampusTerrain.warp(control, source).v, b = Y.CampusTerrain.warp(street, source).v; assert.deepEqual(b, a); } });
test('verified footway ends retain their paving away from the asphalt curb', () => { const pathKey = 'footpaths-pond-ground-cut-6'; const cases = [[328, 31], [322, 36], [321, 36], [585, 36], [591, 36], [587, 38], [735, 62], [232, 62],
[230, 62], [735, 75], [499, 76], [428, 161], [602, 447], [476, 448], [321, 37], [578, 37], [646, 37], [754, 37], [642, 37], [652, 37], [511, 37], [668, 37]]; for (const [pathId, roadId] of cases) {
const foot = Y.CAMPUS.features.find(f => f.properties.pickId === pathId), road = Y.CAMPUS.features.find(f => f.properties.pickId === roadId); const points = foot.geometry.coordinates, roadPoints = road.geometry.coordinates;
const end = [0, points.length - 1].find(i => roadPoints.some(p => p[0] === points[i][0] && p[1] === points[i][1])); const q = points[end], next = points[end ? end - 1 : 1], length = Math.hypot(next[0] - q[0], next[1] - q[1]);
const dx = (next[0] - q[0]) / length, dz = (next[1] - q[1]) / length; const src = roads([pathId]), paving = localFaces(pathKey, src, q), asphalt = localFaces(street, roads([roadId]), q); road.properties.tags.crossing = 'marked'; let uncut;
try { uncut = localFaces(pathKey, src, q); } finally { delete road.properties.tags.crossing; }
let overlap = 0, remaining = 0; for (let d = .08; d < Math.min(4.5, length); d += .119) for (const side of [-.65, -.23, .29, .64]) {
const p = [q[0] + d * dx - side * dz, q[1] + d * dz + side * dx], old = heights(uncut, p), now = heights(paving, p), lane = heights(asphalt, p); if (!old.length) continue;
if (lane.length) { overlap++; assert.equal(now.length, 0, foot.properties.id + ' inside the carriageway'); }
else { remaining++; assert.equal(now.length, 1, foot.properties.id + ' outside the carriageway'); assert(Math.abs(now[0] - old[0]) < .00002); } }
assert(overlap > 8 && remaining > 8, foot.properties.id + ' samples span the curb'); } });
test('the Wusi Road and Centennial Hall footways stop at the photographed carriageway edges', () => { const pathKey = 'footpaths-pond-ground-cut-6';
for (const [id, streetIds] of [[327, [31]], [434, [31]], [443, [31]], [596, [31]], [629, [31]], [434, [30, 457]], [568, [30]], [726, [30, 457]]]) { const lookup = n => Y.CAMPUS.features.find(f => f.properties.pickId === n);
const points = lookup(id).geometry.coordinates, primary = lookup(streetIds[0]).geometry.coordinates; const end = [0, points.length - 1].find(i => primary.some(p => p[0] === points[i][0] && p[1] === points[i][1]));
assert.notEqual(end, undefined); const q = points[end], other = points[end === 0 ? 1 : end - 1], length = Math.hypot(q[0] - other[0], q[1] - other[1]); const dx = (other[0] - q[0]) / length, dz = (other[1] - q[1]) / length;
const path = triangles(Y.CampusTerrain.warp(pathKey, roads([id]))), road = triangles(roads(streetIds)); const native = triangles(roads([id])); let inside = 0, outside = 0;
for (let d = .06; d < Math.min(5.8, length - .02); d += .114) for (const side of [-.49, .17, .42]) { const p = [q[0] + dx * d - dz * side, q[1] + dz * d + dx * side]; if (heightAt(native, p) === null) continue;
if (heightAt(road, p) !== null) { inside++; assert.equal(heightAt(path, p), null, 'remove duplicate ' + id + ' at ' + p); }
else { outside++; assert.notEqual(heightAt(path, p), null, 'retain paving ' + id + ' at ' + p); } }
assert.ok(inside > 12 && outside > 5, 'sample both sides of the curb ' + id); } });
test('Nongyuan West Road retains both ends and meets the separately drawn northern asphalt once', () => { const approaches = meshes.get('roads-pond-junction-approaches').g; const source = roads([87, 205, 207]); source.v.splice(0, 48);
const ref = triangles(Y.CampusTerrain.warp(street, source)); const fixed = triangles(Y.CampusTerrain.warp(street, source, approaches)); const sleeve = triangles(Y.CampusTerrain.warp('roads-pond-junction-approaches', approaches));
const north = [151.634, 431.713], south = [156.793, 536.918]; function local(faces, p) { return faces.filter(t => !t.every(v => v[0] < p[0] - 6) && !t.every(v => v[0] > p[0] + 6)
&& !t.every(v => v[1] < p[1] - 6) && !t.every(v => v[1] > p[1] + 6)); }
for (const centre of [north, south]) { const old = local([...ref, ...sleeve], centre), now = local([...fixed, ...sleeve], centre); let double = 0; for (let x = -5.92; x < 6; x += .21) for (let z = -5.87; z < 6; z += .23) {
const p = [centre[0] + x, centre[1] + z], a = heights(old, p), b = heights(now, p); if (a.length > 1) double++; assert.equal(b.length, a.length ? 1 : 0, 'single surface throughout the original footprint ' + p);
if (a.length) assert(Math.abs(Math.max(...a) - b[0]) < .0001); }
if (centre === north) assert(double > 100); else assert.equal(double, 0); }
for (let t = .05; t < .97; t += .067) { for (const offset of [-2.1, -1.8, .13, 1.8, 2.1]) { const p = [north[0] + (south[0] - north[0]) * t + offset, north[1] + (south[1] - north[1]) * t]; const a = heights(ref, p), b = heights(fixed, p);
assert.equal(b.length, a.length, 'preserve the southern branch and both verges ' + p); if (a.length) assert(Math.abs(b[0] - a[0]) < .00001); } }
const west = approaches.v.slice(); const i = west.findIndex((x, k) => k % 8 === 0 && x > 151.7 && x < 151.8); assert(i >= 8); west.splice(i - 8, 24);
for (const partial of [{ v: west }, { v: approaches.v.map((n, i) => i % 8 === 1 ? n + 1 : n) }]) { assert.deepEqual(Y.CampusTerrain.warp(street, source, partial).v, Y.CampusTerrain.warp(street, source).v); } }); }
// === campus-wall-upgrade ===
{ function loadContext() { const ctx = H.createContext(); return H.loadScripts(ctx, ['math', 'data', 'geometry', 'visibility', 'footprints', 'models', 'm2c1-bake-heritage', 'm2c2-bake-early', 'm2c2-bake-late',
'm2c1-runtime-site', 'm2c1-runtime-core', 'm2c2-runtime-offline-west', 'm2c1-runtime-polish']); }
test('CampusWallUpgrade raises perimeter walls and Yannan wall cleanly without dropping rows or touching sports fences', () => {
const Y = loadContext(), M = Y.M, U = Y.CampusWallUpgrade, P = Y.PerimeterPolish, F = Y.CampusPerimeterFinishes; const cube = Y.Geo.box(), mk = (m, mat, id = 0) => [...m, .6, .6, .6, 1, mat, id, 0, 1, 0, 0, 1, 1];
assert.deepEqual(JSON.parse(JSON.stringify(U.copingHeights)), { rubble: 3.21, masonry: 3.25 }); const boxRows = [mk(M.transform([-450, 1.17, 100], [2.4, 2.02, .42], 0), 10), mk(M.transform([-450, 2.25, 100], [2.4, .14, .55], 0), 10),
mk(M.transform([0, 1.20, 750], [2.4, 1.80, .40], 0), 24), mk(M.transform([0, 2.15, 750], [2.4, .20, .43], 0), 18), mk(M.transform([0, 2.29, 750], [2.4, .08, .52], 0), 10), mk(M.transform([180, .26, -420], [2.4, .20, .26], 0), 10),
mk(M.transform([470, 1.21, 550], [.09, 2.1, .09], 0), 29), mk(M.transform([470, .38, 550], [2.4, .065, .065], 0), 29), mk(M.transform([470, 2.18, 550], [2.4, .065, .065], 0), 29),
mk(M.transform([470, 1.21, 550], [.035, 1.94, .035], 0), 29), mk(M.transform([470, .29, 550], [2.4, .26, .34], 0), 10), mk(M.transform([435.357, 1.26, -170], [2.4, 1.80, .36], Math.PI / 2), 24),
mk(M.transform([435.357, 2.10, -170], [2.4, .11, .46], Math.PI / 2), 10), mk(M.transform([310, 1.94, 590], [.09, 3.88, .09], 0), 29, 753)]; const raw = Float32Array.from(boxRows.flat()); const sp0 = Y.Visibility.prepare(raw, cube);
const r1 = F.fit('box', raw, sp0, cube); const r2 = P.fit('box', r1?.data || raw, r1?.spatial || sp0, cube); const r3 = U.fit('box', r2?.data || r1?.data || raw, r2?.spatial || r1?.spatial || sp0, cube); assert.equal(r3.count, 14);
const at = i => r3.data.subarray(i * 28, i * 28 + 28); assert.ok(Math.abs(at(0)[13] + at(0)[5] / 2 - 3.05) < 1e-4, 'rubble body top 3.05m'); assert.ok(Math.abs(at(1)[13] - 3.12) < 1e-4, 'rubble cap 3.12m');
assert.ok(Math.abs(at(2)[13] + at(2)[5] / 2 - 3.00) < 1e-4, 'south body top 3.00m'); assert.ok(Math.abs(at(3)[13] - 3.04) < 1e-4, 'south band 3.04m'); assert.ok(Math.abs(at(4)[13] - 3.19) < 1e-4, 'south cap 3.19m');
assert.ok(Math.abs(at(5)[13] + at(5)[5] / 2 - 0.56) < 1e-4, 'north plinth top 0.56m'); assert.ok(Math.abs(at(6)[13] + at(6)[5] / 2 - 2.95) < 1e-4, 'iron post top 2.95m');
assert.ok(Math.abs(at(7)[13] - 0.68) < 1e-4 && Math.abs(at(8)[13] - 2.86) < 1e-4, 'iron rails 0.68/2.86m'); assert.ok(Math.abs(at(9)[13] + at(9)[5] / 2 - 2.86) < 1e-4, 'iron picket top 2.86m');
assert.ok(Math.abs(at(10)[13] + at(10)[5] / 2 - 0.62) < 1e-4, 'iron plinth top 0.62m'); assert.ok(Math.abs(at(11)[13] + at(11)[5] / 2 - 0.85) < 1e-4, 'east sill top 0.85m');
assert.ok(Math.abs(at(12)[13] + at(12)[5] / 2 - 3.00) < 1e-4, 'east pier top 3.00m'); assert.deepEqual(at(13), Float32Array.from(boxRows[13]), 'sports fence row untouched'); assert.equal(U.fit('box', r3.data, r3.spatial, cube), null);
const yv = Float32Array.from([-50, 0, 400, 0, 1, 0, 0, 0, -48, 1.72, 400, 0, 1, 0, 1, 0, -49, -0.07, 400, 0, 1, 0, 0.5, 1]); U.scaleYannanVertices(yv); assert.ok(Math.abs(yv[1]) < 1e-6);
assert.ok(Math.abs(yv[9] - 1.72 * 2.45 / 1.80) < 1e-4); assert.ok(Math.abs(yv[17] + 0.07) < 1e-6, 'buried footing -0.07m preserved'); });
test('Jingyuan continuous walls, perimeter piers, and West Enclave walls are finite, tall, and clear all gates/roads', () => { const Y = loadContext(), records = [];
Y.CampusWallUpgrade.emit({ add(key, g, m, col, meta) { records.push({ key, g, m: Array.from(m), col, meta }); } }); assert.ok(records.length > 300); for (const r of records) { assert.equal(r.meta[1], 0);
assert.ok(r.m.every(Number.isFinite) && r.g.v.every(Number.isFinite)); }
const jyTiles = records.filter(r => r.key === 'perimeter335-jingyuan-tilecap'); assert.ok(jyTiles.length >= 50, 'all 6 courtyards + 4 inter-courtyard links have tiled coping'); const jyYs = [];
for (const r of jyTiles) for (let i = 1; i < r.g.v.length; i += 8) jyYs.push(r.g.v[i]); assert.ok(Math.max(...jyYs) > 2.70, 'Jingyuan courtyard walls reach >=2.70m tiled ridge'); const jyGates = [[-201.891, 127.258, 1.0],
[-202.963, 180.761, 1.0], [-200.442, 232.422, 1.2], [-124.941, 231.910, 1.2], [-125.837, 178.899, 1.2], [-126.731, 126.401, 1.0]]; const jyAll = records.filter(r => r.key.startsWith('perimeter335-jingyuan-'));
for (const [gx, gz, clearR] of jyGates) { for (const r of jyAll) { const d = Math.hypot(r.m[12] - gx, r.m[14] - gz) - Math.hypot(r.m[0], r.m[2]) / 2;
assert.ok(d > clearR, `Jingyuan wall ${r.key} too close to gate (${gx},${gz}): ${d.toFixed(2)}m`); } }
const jyWestZ = jyAll.filter(r => r.m[12] < -160).map(r => r.m[14]); const jyEastZ = jyAll.filter(r => r.m[12] > -160).map(r => r.m[14]);
assert.ok(Math.min(...jyWestZ) <= 111.5 && Math.max(...jyWestZ) >= 249.5, 'West Jingyuan wall spans 165 N wing to 167 S wing');
assert.ok(Math.min(...jyEastZ) <= 109.5 && Math.max(...jyEastZ) >= 247.5, 'East Jingyuan wall spans 170 N wing to 168 S wing'); assert.ok(records.some(r => r.key === 'perimeter335-enclave-body'));
assert.ok(records.some(r => r.key === 'perimeter335-ne-body')); assert.ok(records.some(r => r.key === 'perimeter335-upgrade-rubble-pilaster')); assert.ok(records.some(r => r.key === 'perimeter335-upgrade-iron-pier'));
assert.ok(!records.some(r => r.key === 'perimeter335-upgrade-iron-pier' && r.m[12] > 468 && r.m[14] > 440 && r.m[14] < 466), 'no pier placed on Qiu North Gate ramp');
assert.ok(records.some(r => r.key === 'perimeter335-upgrade-westside-seal')); }); }
// === economics249-perimeter336 ===
{ const { Y } = H.loadIndexChain(); const f = Y.CAMPUS.features.find(f => f.properties.pickId === 249), rows = [], sourceRows = [], adapter = Y.ArchitectureAdapter.render;
Y.ArchitectureAdapter.render = function (b, f, method, source, options) { return adapter(b, f, (b, ...args) => { const emit = b.e.add; b.e.add = (...a) => { sourceRows.push(a); return emit(...a); };
try { return typeof method === 'function' ? method(b, ...args) : b[method](...args); } finally { b.e.add = emit; } }, source, options); };
const b = new Y.Builder({ add(...a) { rows.push(a); } }), result = Y.Architecture30.render(b, f, (key, g, col, mat, id) => b.e.add(key, g, Y.M.identity(), col, [mat, id, 0, 0]));
const hash = a => crypto.createHash('sha256').update(JSON.stringify(a)).digest('hex'), shape = r => [r[0], Array.from(r[1].v), r[3], r[4], r[5]], whole = r => [...shape(r), Array.from(r[2])];
function points(r) { const a = []; for (let i = 0; i < r[1].v.length; i += 8) a.push(Y.M.apply(r[2], [...r[1].v.slice(i, i + 3), 1])); return a; }
function sectionX(z) { const xs = []; for (const r of rows.slice(1)) { const ps = points(r); for (let i = 0; i < ps.length; i += 3) for (let j = 0; j < 3; j++) { const a = ps[i + j], c = ps[i + (j + 1) % 3];
if ((a[2] <= z && c[2] >= z) || (c[2] <= z && a[2] >= z)) { if (Math.abs(c[2] - a[2]) < 1e-9) { if (a[1] > .1) xs.push(a[0]); if (c[1] > .1) xs.push(c[0]); }
else { const t = (z - a[2]) / (c[2] - a[2]); if (a[1] + t * (c[1] - a[1]) > .1) xs.push(a[0] + t * (c[0] - a[0])); } } } }
return xs; }
test('Economics rear facade leaves the registered Small East Gate axis clear', () => { const z = -422.8303988802362, edgeX = 250.003 + (z + 397.537) / (-449.556 + 397.537) * (243.17 - 250.003), xs = sectionX(z);
assert.ok(xs.length > 100, 'the section crosses the complete building facade'); assert.ok(Math.max(...xs) <= edgeX + .015, `rear surface x=${Math.max(...xs)} must stay west of the mapped edge x=${edgeX}`);
assert.ok(Math.max(...xs) > edgeX - .35, `retain the rear wall: actual ${Math.max(...xs)}, edge ${edgeX}`); assert.ok(256.98863924520197 - Math.max(...xs) > 10.25, 'preserve the mapped space between the rear wall and gate'); });
test('rear fitting preserves every shared mesh, glyph, UV and ordered detail record', () => { assert.equal(rows.length, 3264); assert.equal(result.retained, 3263); assert.equal(result.clipped, 0); assert.equal(result.dropped, 0);
assert.equal(hash(rows.map(r => [r[0].split('-rear336-')[0], r[3], r[4], r[5]])), '17529c44f135394cb84d85ad233ace2a6ec4169ae6569540c23e5517a46a6ab1');
const meshes = new Map(); for (const r of rows) { if (meshes.has(r[0])) assert.equal(r[1], meshes.get(r[0]), r[0] + ' keeps shared geometry'); else meshes.set(r[0], r[1]); }
assert.ok(rows.every(r => Array.from(r[2]).every(Number.isFinite))); });
test('original fitting scale and all round-hall and west-entrance records remain at their original coordinates', () => { assert.deepEqual(Array.from(result.scale), [1.4242476841281813, 1.0174216095490511, .4921232907964432]);
const start = rows.findIndex(r => r[0] === 'v30-cyl96_1'), end = rows.findLastIndex(r => r[0] === 'economics249-dome-normal196-cyl8_1') + 1;
assert.equal(end - start, 1764); assert.equal(hash(rows.slice(start, end).map(whole)), '934f531f82b4fd91e9aa32331de455e0fd041679ffd9bfa355dbea054262bfe1');
const west = rows.filter(r => /^(?:v30-(?:economics249-|v14-arc-glass|v14-atrium-|v14-name-pier|v14-facade-character|v14-narrow-slit|v14-front-return-window))/.test(r[0]));
assert.equal(west.length, 518); assert.equal(hash(west.map(whole)), '85164868abb4d7b34ffc91e1802abe8f43752f04309ede3b7c360917e2816a08'); });
test('cross-seam masonry and its roof remain continuous while positive facade vertices stay fixed', () => { const wings = sourceRows.filter(r => r[0].split('-rear336-')[0] === 'v14-brick-wing'); assert.equal(wings.length, 3);
for (const [i, zMax] of [[0, 31.5], [2, 8.5]]) { const zs = points(wings[i]).map(p => p[2]); assert.ok(Math.abs(Math.max(...zs) - zMax) < .00001);
assert.ok(Math.min(...zs) > -14, 'rear ends compress without cutting or discarding their triangles'); }
const rear = points(wings[1]), north = rear.filter(p => p[0] < -34.9), south = rear.filter(p => p[0] > 34.9); assert.ok(north.every(p => p[2] > -14 && p[2] < 0), 'north end leaves the gate corridor clear');
assert.ok(south.some(p => Math.abs(p[2] + 34) < .00001), 'south end retains its original rear wall'); assert.ok(south.some(p => Math.abs(p[2] + 20) < .00001), 'south end retains its original inner wall');
assert.ok(wings[0][1].v.length > 288 && wings[2][1].v.length > 288, 'cross-zero wings split at the fixed facade plane'); });
test('split boxes retain their full UV area and finite outward triangle normals', () => { const warped = sourceRows.filter(r => r[0].includes('-rear336-')); assert.ok(warped.length > 50, 'exercise transition windows and cross-zero walls');
for (const r of warped) { const v = r[1].v; assert.ok(v.every(Number.isFinite)); let uvArea = 0; for (let i = 0; i < v.length; i += 24) {
const a = v.slice(i, i + 3), b = v.slice(i + 8, i + 11), c = v.slice(i + 16, i + 19), n = Y.M.norm(Y.M.cross(Y.M.sub(b, a), Y.M.sub(c, a)));
for (const k of [0, 8, 16]) { const normal = v.slice(i + k + 3, i + k + 6); assert.ok(Math.abs(Math.hypot(...normal) - 1) < 1e-6); assert.ok(n.reduce((s, x, j) => s + x * normal[j], 0) > .999999, 'outward face normal ' + r[0]); }
const u = [0, 8, 16].map(k => v.slice(i + k + 6, i + k + 8)); uvArea += Math.abs((u[1][0] - u[0][0]) * (u[2][1] - u[0][1]) - (u[2][0] - u[0][0]) * (u[1][1] - u[0][1])) / 2; }
assert.ok(Math.abs(uvArea - 6) < 1e-6, 'all six box faces retain original interpolated UV area ' + r[0]); }
const byMesh = new Map(); for (const r of warped) { const n = byMesh.get(r[1]) || new Set(); n.add(r[2][13]); byMesh.set(r[1], n); }
assert.ok([...byMesh.values()].filter(ys => ys.size === 5).length >= 10, 'repeated window floors reuse transition meshes'); });
test('cross-zero facade surfaces retain the exact positive half, including UV interpolation', () => { const r = sourceRows.find(r => r[0].startsWith('v14-brick-wing-rear336-')), v = r[1].v, ps = points(r);
assert.ok(ps.some(p => Math.abs(p[2]) < 1e-6), 'a real split at z=0 prevents positive-side stretch'); for (let i = 0; i < v.length; i += 8) { if (ps[i / 8][2] < -1e-6) continue;
assert.ok(Math.abs(v[i]) <= .5 + 1e-7 && Math.abs(v[i + 2]) <= .5 + 1e-7); const n = v.slice(i + 3, i + 6), uv = v.slice(i + 6, i + 8);
if (n[1] > .999) assert.ok(Math.abs(uv[0] - (v[i] + .5)) < 1e-6 && Math.abs(uv[1] - (.5 - v[i + 2])) < 1e-6, 'positive roof UV stays fixed'); }
const gate = Y.CAMPUS.features.find(q => q.properties.pickId === 1336); assert.deepEqual(Array.from(gate.geometry.coordinates), [256.98863924520197, -422.8303988802362]); }); }
// === perimeter335 ===
{ const { Y, ctx } = H.loadIndexChain(); const runs = Y.Fences35.plan(Y.CAMPUS), mid = r => r.a.map((v, i) => (v + r.c[i]) / 2), plain = v => JSON.parse(JSON.stringify(v));
test('resource street frontage has no campus fence across the station or main-block doors', () => { const extra = runs.filter(r => r.campus && mid(r)[0] > 164.069 && mid(r)[0] < 386.563 && mid(r)[1] > 741);
assert.equal(extra.length, 0, 'frontage belongs to the street-facing building boundary'); });
test('solid south-west wall remains continuous across internal dormitory road ends', () => { for (const x of [-121.436, -41.224, 37.202, 80]) {
const wall = runs.filter(r => r.campus && r.a[1] > 740 && Math.min(r.a[0], r.c[0]) <= x && Math.max(r.a[0], r.c[0]) >= x); assert.equal(wall.length, 1); assert.equal(wall[0].style, 'masonry'); }
assert.ok(runs.filter(r => r.style === 'masonry').every(r => Math.max(r.a[0], r.c[0]) < 110), 'south gate opening is retained'); });
test('omitted ref-only resource checkpoint is selectable at its original map coordinate', () => { const gate = Y.CAMPUS.features.find(f => f.properties.id === 'node/10076453368'); assert.ok(gate);
assert.deepEqual(plain(gate.geometry.coordinates), [389.698, 742.254]); assert.equal(gate.properties.kind, 'gate'); assert.equal(gate.properties.tags.ref, '资源楼出入口'); assert.ok(!gate.properties.reviewed);
const road = Y.CAMPUS.features.find(f => f.properties.pickId === 204); assert.equal(road.geometry.coordinates.length, 14, 'mapped road is not deleted on an unverified no-gate assumption'); });
test('station is discoverable on its fitted west annex, without a duplicate building', () => { const resource = Y.CAMPUS.features.find(f => f.properties.pickId === 137); assert.ok(resource.properties.aliases.includes('南门驿站'));
const obs = resource.properties.frontObservation46; assert.ok(obs); assert.ok(obs.target[0] > 151 && obs.target[0] < 159); assert.ok(obs.target[2] > 739 && obs.target[2] < 745);
assert.equal(Y.CAMPUS.features.filter(f => f.properties.kind === 'building' && f.properties.id === 'way/240832252').length, 1); });
test('west wall continues beneath the mapped elevated bridge and has its own vehicle gate', () => { const bridge = runs.filter(r => r.campus && mid(r)[0] < -410 && mid(r)[0] > -450 && mid(r)[1] > 247 && mid(r)[1] < 275);
assert.ok(bridge.length > 8, 'bridge crossing does not remove the ground wall'); assert.ok(bridge.every(r => r.style === 'rubble')); const gate = Y.CAMPUS.features.find(f => f.properties.id === 'node/380721886'); assert.ok(gate);
assert.equal(gate.properties.tags.motor_vehicle, 'yes'); assert.equal(gate.properties.tags.foot, 'no'); });
test('all sports fence plans remain byte-identical to the preceding scene', () => { const sports = plain(runs.filter(r => !r.campus)); assert.equal(sports.length, 753);
assert.equal(crypto.createHash('sha256').update(JSON.stringify(sports)).digest('hex'), 'f1d47af7dd36ba11a43e2ab7c1591460dac2b81f82912204131f3a7521c45204'); });
test('new gate and rubble emissions are finite and preserve caller transforms', () => {
const records = [], b = new Y.Builder({ add: (key, g, m, col, meta) => records.push({ key, g, m, meta }) }); b.origin = [2, 3, 4]; b.rotation = .4; b.id = 123; b.anim = 7; const old = plain([b.origin, b.rotation, b.id, b.anim]);
for (const id of ['node/10076453368', 'node/380721886']) Y.Gates33.render(b, Y.CAMPUS.features.find(f => f.properties.id === id)); assert.deepEqual(plain([b.origin, b.rotation, b.id, b.anim]), old); assert.ok(records.length > 40);
assert.ok(records.every(r => r.m.every(Number.isFinite) && r.g.v.every(Number.isFinite))); const ids = Y.CAMPUS.features.map(f => f.properties.pickId); assert.equal(ids.length, new Set(ids).size, 'restored gates never reuse a pick ID');
for (let i = 0; i < 4; i++) for (const g of Y.Perimeter335.rubbleMeshes(i)) {
assert.ok(g.v.length > 0); for (let j = 0; j < g.v.length; j += 8) { assert.ok(Math.abs(g.v[j]) <= 1.2); assert.ok(g.v[j + 1] >= 0 && g.v[j + 1] <= 2.03); assert.ok(Math.abs(g.v[j + 2]) < .24); } } });
test('fitted gates connect to their actual boundary endpoints instead of leaving side bypasses', () => { const links = Y.Perimeter335.planConnections(Y.CAMPUS, runs); assert.equal(links.length, 6);
for (const id of ['south-west', 'resource-east', 'west-side-left', 'west-side-right']) { const link = links.find(x => x.name === id); assert.ok(link);
assert.ok(runs.some(r => [r.a, r.c].some(p => Math.hypot(p[0] - link.a[0], p[1] - link.a[1]) < 1e-8)), 'join starts at an actual generated endpoint'); }
const link = links.find(x => x.name === 'resource-building-return'); assert.deepEqual(plain(link.a), [386.563, 733.072]); assert.ok(links.every(l => Math.hypot(l.a[0] - l.c[0], l.a[1] - l.c[1]) < 15)); });
test('Resources checkpoint screen posts reach the ground without lowering their original tops', () => { H.loadScripts(ctx, ['m2c1-runtime-core']);
const boxes = [], gate = Y.CAMPUS.features.find(f => f.properties.id === Y.Perimeter335.gateId); const b = new Y.Builder({ add(key, geometry, matrix, colour, meta) {
if (key === 'box') boxes.push([...matrix, 0, 0, 0, 1, ...meta, 0, 0, 1, 1]); } }); Y.Perimeter335.render(b, gate); Y.Perimeter335.renderConnections(b, Y.CAMPUS, runs);
const post = boxes.find(r => r[21] === 0 && Math.abs(r[5] - 2.4) < .001); const distant = post.slice(); distant[12] += 60; boxes.push(distant); const rows = new Float32Array(boxes.flat()), geometry = { v: new Float32Array(Y.Geo.box().v) };
const fit = require('../tools/ground-footings.cjs')(() => ({ floor: .02 })); fit.register('box', rows, () => geometry); const fits = fit.corrections(), changed = new Set(fits.box.filter((_, i) => i % 3 === 0));
const uprights = boxes.map((r, i) => ({ r, i })).filter(({ r }) => Math.abs(Math.hypot(r[0], r[2]) - .07) < .001 &&
Math.abs(Math.hypot(r[8], r[10]) - .09) < .001 && r[12] < 400 && r[12] > 380 && (Math.abs(r[5] - 2.4) < .001 || Math.abs(r[5] - 2.44) < .001)); assert.equal(uprights.length, 16); assert(!changed.has(boxes.length - 1));
const before = rows.slice(), spatial = Y.Visibility.prepare(rows, geometry); Y.CampusTerrain.fitFootings('box', rows, spatial, geometry, fits); for (const { i } of uprights) { assert(changed.has(i)); const k = i * 28;
assert(rows[k + 13] - rows[k + 5] / 2 < .009); assert(Math.abs((rows[k + 13] + rows[k + 5] / 2) - (before[k + 13] + before[k + 5] / 2)) < 1e-6); }
assert.deepEqual(spatial, Y.Visibility.prepare(rows, geometry)); });
test('the visible Resources checkpoint screens and lower rail stop the walker, with its drawn opening clear', () => { H.loadScripts(ctx, ['m2c1-runtime-core', 'walk-network']); H.loadAppSlice(ctx);
const gate = Y.CAMPUS.features.find(f => f.properties.id === Y.Perimeter335.gateId), r = gate.properties.rotation, [x, z] = gate.geometry.coordinates;
const at = (u, v) => [x + Math.cos(r) * u + Math.sin(r) * v, z - Math.sin(r) * u + Math.cos(r) * v]; const p = at(1.25, -2), q = at(1.25, 2);
const network = { nodes: [{ id: 0, p, links: [] }, { id: 1, p: q, links: [] }], edges: [{ id: 0, a: 0, b: 1, w: 3, points: [p, q] }] }; const walker = Y.WalkNetwork.createWalker({ features: [gate] }, { network, fenceRuns: [] });
for (const u of [-2.45, -.65, 2.45]) assert(!walker.allowed(at(u, 0))); for (const sign of [-1, 1]) { assert(walker.enterNearby(at(1.25, sign), 0)); for (let i = 1; i <= 40; i++) assert(walker.tryStep(at(1.25, sign * (1 - i / 20))));
assert(Math.hypot(walker.position[0] - at(1.25, -sign)[0], walker.position[1] - at(1.25, -sign)[1]) < .001); } });
test('both Resources checkpoint guide ends share the walk opening; neighbouring roads retain their survey line', () => { H.loadScripts(ctx, ['walk-network']);
const gate = Y.CAMPUS.features.find(f => f.properties.id === Y.Perimeter335.gateId), p = gate.geometry.coordinates; const source = 'way/595592769', points = [[388.92, 730.64], p, [390.073, 747.04], [390.85, 760.1]];
const edges = points.slice(1).map((q, id) => { const a = points[id], length = Math.hypot(q[0] - a[0], q[1] - a[1]); return { id, source, w: 4, a: id, b: id + 1, points: [a, q], length }; }); points.push([393, 743], p.slice(), [394, 740]);
for (const [a, b] of [[4, 1], [5, 6]]) { const length = Math.hypot(points[b][0] - points[a][0], points[b][1] - points[a][1]);
edges.push({ id: edges.length, source: 'way/test-connector', a, b, w: 2, points: [points[a], points[b]], length }); }
const nodes = points.map((p, id) => ({ id, p, links: edges.filter(e => e.a === id || e.b === id).map(e => ({ edge: e.id, to: e.a === id ? e.b : e.a, cost: e.length })) }));
const graph = { nodes, edges }; const walk = Y.WalkNetwork.walkingGraph(graph), centre = walk.nodes[1].p; assert.deepEqual(plain(graph.nodes[1].p), plain(p)); assert(Math.hypot(centre[0] - p[0], centre[1] - p[1]) > 1);
assert.equal(walk.edges[2], edges[2]); assert.equal(walk.nodes[3], nodes[3]); assert.equal(walk.edges[4], edges[4]); assert.equal(walk.nodes[5], nodes[5]); for (const e of walk.edges) {
assert.deepEqual(plain(e.points[0]), plain(walk.nodes[e.a].p)); assert.deepEqual(plain(e.points.at(-1)), plain(walk.nodes[e.b].p)); for (const n of [e.a, e.b]) assert.equal(walk.nodes[n].links.find(l => l.edge === e.id).cost, e.length); }
assert.equal(walk.edges[3].points.at(-1), centre); for (const e of edges.slice(0, 2)) { const line = walk.edges[e.id].points;
assert(line.some(v => v === centre)); assert.equal(walk.nodes[1].links.find(l => l.edge === e.id).cost, walk.edges[e.id].length); const original = Y.Geo.ribbon(e.points, 1.8, .32), g = Y.WalkNetwork.resourceRibbon(original);
const corners = []; for (let i = 0; i < g.v.length; i += 8) if (Math.hypot(g.v[i] - centre[0], g.v[i + 2] - centre[1]) < 1) { if (!corners.some(([x, z]) => Math.hypot(x - g.v[i], z - g.v[i + 2]) < .001)) corners.push([g.v[i], g.v[i + 2]]);
}
assert.equal(corners.length, 2); assert(Math.hypot((corners[0][0] + corners[1][0]) / 2 - centre[0], (corners[0][1] + corners[1][1]) / 2 - centre[1]) < .001);
assert(Math.abs(Math.hypot(corners[0][0] - corners[1][0], corners[0][1] - corners[1][1]) - 1.22) < .001); }
const other = Y.Geo.ribbon(edges[2].points, 1.8, .32); assert.equal(Y.WalkNetwork.resourceRibbon(other), other); });
test('fixed shoes at South Gate, Yanyuan Building Gate and the northeast checkpoint meet the paving across their footprints', () => { H.loadScripts(ctx, ['m2c1-runtime-core']); const fixed = new Map([[760, 8], [767, 13], [1337, 10]]);
const boxes = [], builder = new Y.Builder({ add(key, g, m, c, meta) { if (key === 'box') boxes.push([...m, ...Y.M.color(c), 1, ...meta, 0, 0, 1, 1]); } });
for (const id of fixed.keys()) Y.Gates33.render(builder, Y.CAMPUS.features.find(f => f.properties.pickId === id)); const rows = Float32Array.from(boxes.flat()), original = rows.slice(), geometry = Y.Geo.box();
const floor = x => x < 468 ? .086 : -.015; const fit = require('../tools/ground-footings.cjs')((x, z) => ({ floor: floor(x, z) })); fit.register('box', rows); const fits = fit.corrections(), indices = new Set();
const spatial = Y.Visibility.prepare(rows, geometry); Y.CampusTerrain.fitFootings('box', rows, spatial, geometry, fits); for (let n = 0; n < fits.box.length; n += 3) indices.add(fits.box[n]); const hits = new Map();
for (let i = 0; i < rows.length; i += 28) { const id = rows[i + 21]; if (!indices.has(i / 28)) { assert.deepEqual(rows.subarray(i, i + 28), original.subarray(i, i + 28)); continue; }
hits.set(id, 1 + (hits.get(id) || 0)); assert.ok(Math.abs(rows[i + 13] + rows[i + 5] / 2 - original[i + 13] - original[i + 5] / 2) < 1e-6); for (const u of [-.5, 0, .5]) for (const v of [-.5, 0, .5]) {
const x = rows[i + 12] + u * rows[i] + v * rows[i + 8], z = rows[i + 14] + u * rows[i + 2] + v * rows[i + 10]; assert.ok(rows[i + 13] - rows[i + 5] / 2 <= floor(x, z) - .0119); } }
assert.deepEqual(hits, fixed); assert.deepEqual(spatial, Y.Visibility.prepare(rows, geometry)); }); }
// === perimeter336-south ===
{ const { Y } = H.loadIndexChain(), plain = v => JSON.parse(JSON.stringify(v));
const resource = Y.CAMPUS.features.find(f => f.properties.pickId === 137), gate = Y.CAMPUS.features.find(f => f.properties.id === 'node/380722026');
function station() { const records = [], b = new Y.Builder({ add: (key, g, m, col, meta) => records.push({ key, g, m, meta }) }); Y.Building042.render(b, resource, (key, g, col, mat, id) => records.push({ key, g, world: true, id })); return records; }
test('station door and low annex occupy the photographed west extension beside South Gate', () => {
const data = station(), door = data.filter(r => r.key.includes('red-door-jamb'));
assert.equal(door.length, 2); assert.ok(door.every(r => r.m[12] > 151 && r.m[12] < 159), 'the doorway must not remain at the old x=172 location');
const roof = data.find(r => r.key === '042-flat-roof-west-annex'), xs = roof.g.v.filter((_, i) => i % 8 === 0);
assert.ok(Math.min(...xs) < 151 && Math.min(...xs) > 145); assert.ok(Math.max(...xs) < 166, 'annex does not replace the first 16 metres of the main block');
const target = resource.properties.frontObservation46.target; assert.ok(target[0] > 151 && target[0] < 159, 'front view follows the actual moved entrance');
assert.equal(Y.CAMPUS.features.filter(f => f.properties.id === 'way/240832252').length, 1);
assert.deepEqual(plain(resource.geometry.coordinates[0][0]), [163.6, 726.787], 'raw building footprint remains source data'); });
test('South Gate canopy is set back from its mapped outer control point, with wings ahead of the columns', () => {
const records = [], b = new Y.Builder({ add: (key, g, m, col, meta) => records.push({ key, g, m, meta }) }), original = plain(gate.geometry.coordinates);
b.origin = [2, 3, 4]; b.rotation = .4; b.id = 123; b.anim = 7; Y.Gates33.render(b, gate);
const canopy = records.find(r => Math.abs(r.m[0] - 17.2) < .001 && Math.abs(r.m[5] - .66) < .001);
assert.ok(canopy); assert.ok(canopy.m[12] - 17.42 / 2 > 116.1, 'west canopy must clear No.24 east gable'); assert.ok(canopy.m[14] < 737 && canopy.m[14] > 731, 'mapped checkpoint must not be reused as the physical roof anchor');
const wings = records.filter(r => Math.abs(r.m[0] - 7.6) < .001 && Math.abs(r.m[5] - 3.22) < .001);
assert.equal(wings.length, 2); assert.ok(wings.every(r => r.m[14] > canopy.m[14] + 5 && r.m[14] < 744));
assert.deepEqual(plain(gate.geometry.coordinates), original); assert.deepEqual(plain([b.origin, b.rotation, b.id, b.anim]), [[2, 3, 4], .4, 123, 7]);
assert.ok(records.every(r => r.m.every(Number.isFinite) && r.g.v.every(Number.isFinite))); });
test('South Gate east wing joins the station west wall without a leftover fence across its forecourt', () => {
const runs = Y.Fences35.plan(Y.CAMPUS), links = Y.Perimeter335.planConnections(Y.CAMPUS, runs), join = links.find(l => l.name === 'south-east');
assert.ok(join); assert.ok(Math.min(join.a[0], join.c[0]) < 142 && Math.max(join.a[0], join.c[0]) > 147);
assert.ok(join.a[1] < 743 && join.c[1] < 743, 'return meets the actual station wall instead of the administrative ring');
assert.equal(runs.filter(r => r.campus && r.a[0] > 140.7 && r.a[0] < 164 && r.a[1] > 743).length, 0); }); }
// === perimeter336-east ===
{ const plain = v => JSON.parse(JSON.stringify(v)); const lateSrc = H.readSrc('m2c2-bake-late'); const eastStart = lateSrc.indexOf("(function (){const gateId='node/10729924621'"), eastEnd = lateSrc.indexOf('const qiuId=\'node/380742837\'');
const eastBody = '(function(Y){const {Geo:G,M2c2BakeKit:K}=Y,features=Y.CAMPUS.features;\n' + lateSrc.slice(eastStart + '(function (){'.length, eastEnd) + '\n})(YY);'; const ctx = H.createContext();
H.loadScripts(ctx, ['data', 'math', 'geometry', 'models', 'footprints', 'm2c1-bake-core', 'm2c1-bake-adapters', 'architecture-v30', 'm2c1-bake-heritage', 'm2c1-bake-late', 'm2c2-bake-early']);
const Y = ctx.YY, before = plain(Y.CAMPUS.features.map(f => ({ id: f.properties.id, pickId: f.properties.pickId, geometry: f.geometry }))), oldRender = Y.Gates33.render;
vm.runInContext(eastBody, ctx, { filename: 'perimeter336-east-slice.js' }); const eastModule = () => { assert.ok(Y.Perimeter336East, 'east perimeter reference module is installed'); return Y.Perimeter336East; };
function capture() { const records = [], b = new Y.Builder({ add: (key, g, m, col, meta) => records.push({ key, g, m, col, meta }) }); return { records, b }; }
function finite(records) { assert.ok(records.length > 0); assert.ok(records.every(r => r.m.every(Number.isFinite) && r.g.v.every(Number.isFinite))); }
test('east wall follows the photographed stretches while the Law School opening stays clear', () => { const E = eastModule();
for (const q of [[426.344, -342], [430, -275], [433.1561, -212], [438.967, -101.108], [443.9388, -20]]) assert.equal(E.style(q), 'tiled-wall');
for (const q of [[432.1081, -232], [432.632, -222], [433.1561, -212.001]]) assert.equal(E.style(q), 'building-frontage');
for (const q of [[425, -370], [430, -10], [300, -275], [-430, -275], [450, 70], [465, 390], [475, 530], [474.444, 580.943]]) assert.equal(E.style(q), null); });
test('only the evidenced southeast building forecourt suppresses the extra campus fence', () => { const E = eastModule();
for (const q of [[477.356, 589.16], [477.219, 615.231], [476.938, 656.58], [457.09, 697.73], [457.876, 740.511]]) assert.equal(E.style(q), 'building-frontage');
for (const q of [[474.444, 580.943], [430, 651.695], [478, 745], [124.391, 747.262]]) assert.equal(E.style(q), null); });
test('official Yanyuan gate identity keeps original source coordinates and every pick ID', () => { eastModule(); const f = Y.CAMPUS.features.find(f => f.properties.id === 'node/10729924621'), p = f.properties;
assert.equal(p.name, '燕园大厦门'); assert.equal(p.label, '燕园大厦门'); assert.ok(p.aliases.includes('邱门')); assert.ok(p.references.some(r => r.url === 'https://bwb.pku.edu.cn/ywbl/xyjt/65951255933548b2b4586a196bc384d1.htm'));
assert.deepEqual(plain(Y.CAMPUS.features.map(f => ({ id: f.properties.id, pickId: f.properties.pickId, geometry: f.geometry }))), before);
const ids = Y.CAMPUS.features.map(f => f.properties.pickId); assert.equal(ids.length, new Set(ids).size); });
test('tiled wall emits shared three-dimensional coping and preserves caller state', () => {
const E = eastModule(), { b, records } = capture(); b.origin = [17, 4, 9]; b.rotation = .41; b.id = 73; b.anim = 6; const old = plain([b.origin, b.rotation, b.id, b.anim]);
E.tiledWall(b, 2.4, { a: [430, -280], c: [430, -277.6] }); const first = records.slice(); E.tiledWall(b, 1.7, { a: [430, -277.6], c: [430, -275.9] }); assert.deepEqual(plain([b.origin, b.rotation, b.id, b.anim]), old); finite(records);
const tile = first.find(r => r.key.includes('perimeter336-east') && r.key.includes('tile')); assert.ok(tile, 'coping uses shared tile geometry');
assert.ok(records.slice(first.length).some(r => r.g === tile.g), 'adjacent cells reuse geometry'); const vertices = []; for (let i = 0; i < tile.g.v.length; i += 8) vertices.push(tile.g.v.slice(i, i + 3));
assert.ok(new Set(vertices.map(v => v[1].toFixed(4))).size > 8, 'curved relief has many real heights'); assert.ok(Math.max(...vertices.map(v => v[2])) - Math.min(...vertices.map(v => v[2])) > .35, 'both pitched coping faces are present');
});
test('both pitched coping faces expose upward normals for lighting and face culling', () => { const E = eastModule(), { b, records } = capture(); E.tiledWall(b, 2.4, {});
const tile = records.find(r => r.key.includes('tile')); assert.ok(tile); for (let i = 0; i < tile.g.v.length; i += 8) assert.ok(tile.g.v[i + 4] >= -1e-8, 'coping surface faces outward above the wall'); });
test('Yanyuan gate has open iron leaves and finite geometry without leaking transforms', () => {
eastModule(); const f = Y.CAMPUS.features.find(f => f.properties.id === 'node/10729924621'), { b, records } = capture(); b.origin = [7, 3, 11]; b.rotation = .73; b.id = 44; b.anim = 9; const old = plain([b.origin, b.rotation, b.id, b.anim]);
const result = Y.Gates33.render(b, f); assert.equal(result.profile, 'yanyuan-building-gate-official2024'); assert.equal(result.currentAccessVerified, false);
assert.deepEqual(plain([b.origin, b.rotation, b.id, b.anim]), old); finite(records); assert.ok(records.every(r => r.meta[1] === f.properties.pickId));
const leaves = records.filter(r => r.key === 'perimeter336-east-yanyuan-leaf'); assert.equal(leaves.length, 2); assert.equal(leaves[0].g, leaves[1].g);
const booth = records.find(r => r.key === 'perimeter336-east-guard-roof'); assert.ok(booth, 'official view retains a separate blue-roof booth behind the gate');
assert.ok(booth.m[12] < f.geometry.coordinates[0] - 5, 'booth is set inside the gate, not substituted for the southern pedestrian canopy'); assert.ok(leaves.every(r => Math.abs(r.m[0]) > .4), 'leaves are shown partly open');
for (const r of leaves) { const xs = []; for (let i = 0; i < r.g.v.length; i += 8) xs.push(Y.M.apply(r.m, [...r.g.v.slice(i, i + 3), 1])[0]); assert.ok(Math.max(...xs) > f.geometry.coordinates[0] + 2.5, 'free ends open east toward the street'); }
assert.ok(records.some(r => r.key === 'box' && r.col === '#45554c'), 'retain the southern enclosed booth base');
const bounds = leaves.map(r => { const xs = []; for (let i = 0; i < r.g.v.length; i += 8) { const v = Y.M.apply(r.m, [...r.g.v.slice(i, i + 3), 1]); xs.push(v[2]); } return [Math.min(...xs), Math.max(...xs)]; });
assert.ok(Math.max(bounds[0][0], bounds[1][0]) - Math.min(bounds[0][1], bounds[1][1]) > 2, 'leaf geometry leaves the central passage clear'); });
test('gate wrapper restores state when emission fails and preserves existing resource gate', () => {
eastModule(); const f = Y.CAMPUS.features.find(f => f.properties.id === 'node/10729924621'), { b } = capture(); b.origin = [8, 9, 10]; b.rotation = .32; b.id = 13; b.anim = 2; const old = plain([b.origin, b.rotation, b.id, b.anim]);
b.e.add = () => { throw Error('upload rejected'); }; assert.throws(() => Y.Gates33.render(b, f), /upload rejected/); assert.deepEqual(plain([b.origin, b.rotation, b.id, b.anim]), old);
const resource = Y.CAMPUS.features.find(f => f.properties.id === 'node/10076453368'), a = capture(), c = capture(); assert.deepEqual(plain(Y.Gates33.render(a.b, resource)), plain(oldRender(c.b, resource)));
assert.deepEqual(plain(a.records.map(r => [r.key, r.m, r.meta])), plain(c.records.map(r => [r.key, r.m, r.meta]))); });
test('Yanyuan leaf retains the detailed high free end and lower hinge from the registered closed view', () => { eastModule(); const { b } = capture(); Y.Gates33.render(b, Y.CAMPUS.features.find(f => f.properties.id === 'node/10729924621'));
const v = b.cache['perimeter336-east-yanyuan-leaf'].v, outer = [], inner = []; for (let i = 0; i < v.length; i += 8) { if (v[i] < .05) outer.push(v[i + 1]); if (v[i] > 3.35) inner.push(v[i + 1]); }
assert.ok(Math.max(...inner) > Math.max(...outer) + .25, 'do not mistake the nearer free end for the outer hinge');
const original = Y.Gate767Details.leaf().v; assert.equal(v.length, original.length, 'retain pointed finials and lower grille details'); for (let i = 0; i < original.length; i += 24) for (const [j, k] of [[0, 16], [8, 8], [16, 0]]) {
assert.deepEqual(Array.from(v.slice(i + j, i + j + 8)), [3.4 - original[i + k], original[i + k + 1], original[i + k + 2], -original[i + k + 3], ...original.slice(i + k + 4, i + k + 8)], 'reflect the original leaf with corrected winding and unchanged UVs');
} });
test('release script order keeps the 2024 gate renderer and its metadata active', () => { const { Y: c } = H.loadIndexChain(); const f = c.CAMPUS.features.find(f => f.properties.id === 'node/10729924621'), records = [];
const b = new c.Builder({ add: (key, g, m, col, meta) => records.push({ key, g, m, col, meta }) }); assert.equal(c.Gates33.render(b, f).profile, 'yanyuan-building-gate-official2024');
assert.ok(records.some(r => r.key === 'perimeter336-east-yanyuan-leaf')); assert.ok(!records.some(r => r.key === 'gate767-arched-iron-leaf')); assert.match(f.properties.architecture.summary, /南侧带围护/);
assert.match(f.properties.heightSource, /2024/); }); }
// === perimeter336-north ===
{ const plain = x => JSON.parse(JSON.stringify(x)); const earlySrc = H.readSrc('m2c2-bake-early'); const northStart = earlySrc.indexOf('(function perimeter336North()'), northEnd = earlySrc.indexOf('Y.SCIENCE_LINK35=');
const northSlice = '(function(Y){const features=Y.CAMPUS.features,{Geo:G,M2c2BakeKit:K,Builder:Builder}=Y;\n' + earlySrc.slice(northStart, northEnd) + '\n})(YY);'; function load() { const ctx = H.createContext();
const Y = H.loadScripts(ctx, ['math', 'data', 'geometry', 'footprints', 'models', 'm2c1-bake-heritage', 'm2c2-bake-early']);
// Baseline fence plan before perimeter335/336 overrides if needed: Fences35.plan without Perimeter336North
const ctxBase = H.createContext(); const Yb = H.loadScripts(ctxBase, ['math', 'data', 'geometry', 'footprints', 'models', 'm2c1-bake-heritage']); const baseline = Yb.Fences35.plan(Yb.CAMPUS), raw = JSON.stringify(Y.CAMPUS.rawFeatures);
return { Y, ctx, baseline, raw }; }
const { Y, ctx, baseline, raw } = load(), mid = s => s.a.map((x, i) => (x + s.c[i]) / 2);
function plan() { assert.ok(Y.Perimeter336North, 'registered physical north boundary module is missing'); return Y.Perimeter336North.replaceRuns(baseline, Y.CAMPUS); }
function near(p, s) { return Y.Footprints.distSegment(p, s.a, s.c); }
test('physical north wall follows the west side of the Langrun lane, preserving west and sports runs', () => { const runs = plan(), wall = runs.filter(s => s.source === 'way/1101490170'); assert.ok(wall.length > 250);
const lane = wall.filter(s => mid(s)[0] > 100 && Math.min(s.a[1], s.c[1]) <= -640 && Math.max(s.a[1], s.c[1]) >= -640);
assert.equal(lane.length, 1); assert.ok(mid(lane[0])[0] > 163 && mid(lane[0])[0] < 166, 'wall is west of the road, not on the university area edge near x=178'); assert.ok(wall.every(s => s.style === 'rubble'));
const west = baseline.filter(s => s.campus && mid(s)[0] < -300 && mid(s)[1] > -427.9); assert.ok(west.length > 300); assert.ok(west.every(s => runs.includes(s)), 'retained west and south runs keep their geometry and identity');
assert.deepEqual(plain(runs.filter(s => !s.campus)), plain(baseline.filter(s => !s.campus))); assert.ok(!runs.some(s => s.campus && s.source === 'way/1330709889' && mid(s)[0] > 170 && mid(s)[0] < 190 && mid(s)[1] < -570));
assert.ok(runs.filter(s => s.north336).every(s => Math.hypot(s.c[0] - s.a[0], s.c[1] - s.a[1]) <= 2.40000001 && s.pickId === 0 && s.mesh === false));
assert.deepEqual(plain(Y.Perimeter336North.replaceRuns(runs, Y.CAMPUS)), plain(runs), 'replacement does not duplicate physical walls when repeated'); });
test('mapped pedestrian gates get exact gaps without punching holes for unrelated roads', () => { const runs = plan(), own = runs.filter(s => s.north336);
for (const [point, radius] of [[[182.48234537693372, -553.6401184050657], 1.1], [[256.98863924520197, -422.8303988802362], 3]]) { assert.ok(own.every(s => near(point, s) >= radius - 1e-6), 'source gate centre is not blocked');
const ends = own.flatMap(s => [s.a, s.c]).filter(p => Math.abs(Math.hypot(p[0] - point[0], p[1] - point[1]) - radius) < 1e-5); assert.equal(ends.length, 2, 'the two wall endpoints meet the fitted opening exactly'); }
const road = { type: 'Feature', geometry: { type: 'LineString', coordinates: [[-180, -590], [-130, -540]] }, properties: { kind: 'road', width: 30 } }; const extra = { ...Y.CAMPUS, features: [...Y.CAMPUS.features, road] };
assert.deepEqual(plain(Y.Perimeter336North.replaceRuns(baseline, extra)), plain(runs), 'unverified path crossings do not sever the physical wall');
assert.ok(own.some(s => s.source === 'way/638620294' && near([350, -431.994], s) < .03), 'hospital fence uses its independent north line'); });
test('two distinct selectable gate points retain source coordinates and stable pick IDs', () => {
plan(); const ids = ['node/10080038172', 'node/10709402503'], coords = [[256.98863924520197, -422.8303988802362], [421.7838531918162, -428.93729521693496]]; const gates = ids.map(id => Y.CAMPUS.features.find(f => f.properties.id === id));
gates.forEach((f, i) => { assert.ok(f); assert.equal(f.properties.kind, 'gate'); assert.ok(Math.hypot(...f.geometry.coordinates.map((n, k) => n - coords[i][k])) < 1e-6); assert.ok(f.properties.pickId > 0); assert.equal(f.properties.reviewed, false); });
assert.notEqual(gates[0].properties.pickId, gates[1].properties.pickId); assert.ok(Math.abs(gates[0].properties.rotation - .258) < .001); assert.equal(gates[1].properties.rotation, Math.PI / 2);
assert.ok(Math.cos(gates[0].properties.frontObservation46.yaw) < -.9, 'Small East Gate front observation is north of the gate, on the external lane'); assert.equal(gates[1].properties.frontObservation46.yaw, Math.PI / 2);
assert.equal(JSON.stringify(Y.CAMPUS.rawFeatures), raw); const picks = Y.CAMPUS.features.map(f => f.properties.pickId); assert.equal(new Set(picks).size, picks.length);
const before = JSON.stringify(gates); vm.runInContext(northSlice, ctx); assert.equal(JSON.stringify(ids.map(id => Y.CAMPUS.features.find(f => f.properties.id === id))), before);
assert.equal(Y.CAMPUS.features.filter(f => ids.includes(f.properties.id)).length, 2); });
test('decorative rail retains open three-dimensional ironwork in a few reusable meshes', () => {
plan(); const rows = [], b = new Y.Builder({ add: (key, g, m, c, meta) => rows.push({ key, g, m, c, meta }) }); b.origin = [1, 2, 3]; b.rotation = .27; b.id = 17; b.anim = 4;
const initial = plain([b.origin, b.rotation, b.id, b.anim]); Y.Perimeter336North.renderRail(b, 2.4, { height: 1.8 }); const first = rows.slice(); Y.Perimeter336North.renderRail(b, 2.3, { height: 1.8 });
assert.ok(first.length > 0 && first.length <= 5, 'each panel submits a small shared set'); assert.ok(first.every(r => rows.slice(first.length).some(s => s.key === r.key && s.g === r.g)), 'adjacent panels reuse the identical mesh objects');
assert.ok(first.some(r => r.g.v.length > 2000), 'U-shaped and raised bars remain actual geometry'); assert.deepEqual(plain([b.origin, b.rotation, b.id, b.anim]), initial);
assert.ok(rows.every(r => r.m.every(Number.isFinite) && r.g.v.every(Number.isFinite))); assert.equal(b.nSigns, 0, 'boundary detail does not expand the sign atlas'); });
test('gate renderers emit finite local geometry, keep source picks and restore caller state', () => { plan(); const ids = ['node/10080038172', 'node/10709402503']; for (const id of ids) {
const gate = Y.CAMPUS.features.find(f => f.properties.id === id), rows = [], b = new Y.Builder({ add: (key, g, m, c, meta) => rows.push({ key, g, m, c, meta }) });
b.origin = [2, 3, 4]; b.rotation = .4; b.id = 123; b.anim = 7; const old = plain([b.origin, b.rotation, b.id, b.anim]); const result = Y.Gates33.render(b, gate);
assert.equal(result.currentAccessVerified, false); assert.ok(rows.length > 5); assert.ok(rows.every(r => r.meta[1] === gate.properties.pickId));
assert.ok(rows.every(r => r.m.every(Number.isFinite) && r.g.v.every(Number.isFinite))); assert.deepEqual(plain([b.origin, b.rotation, b.id, b.anim]), old); assert.equal(b.nSigns, 0);
const bounds = rows.flatMap(r => Array.from({ length: r.g.v.length / 8 }, (_, i) => Y.M.apply(r.m, [...r.g.v.slice(i * 8, i * 8 + 3), 1]).slice(0, 3)));
assert.ok(bounds.every(p => Math.hypot(p[0] - gate.geometry.coordinates[0], p[2] - gate.geometry.coordinates[1]) < 13 && p[1] < 4), 'no invented monumental gate or displaced source point');
b.e.add = () => { throw Error('upload failure'); }; assert.throws(() => Y.Gates33.render(b, gate), /upload failure/); assert.deepEqual(plain([b.origin, b.rotation, b.id, b.anim]), old); }
const b = new Y.Builder({ add: () => {} }), west = Y.CAMPUS.features.find(f => f.properties.id === 'node/1422005424'); assert.equal(Y.Gates33.render(b, west).profile, 'existing-west-gate-building'); }); }
// === perimeter337-qiu ===
{ const plain = v => JSON.parse(JSON.stringify(v)); function stripQiu(file, code) { if (file !== 'src/m2c2-bake-late.js') return code;
const s = code.indexOf("const qiuId='node/380742837'"), e = code.indexOf("const seKey='perimeter337-se-silver'"); assert.ok(s >= 0 && e > s); return code.slice(0, s) + code.slice(e); }
function setup(candidate) { const state = H.loadIndexChain(candidate ? {} : { transform: stripQiu }); assert.ok(state.loaded.includes('src/m2c2-bake-late.js')); return { Y: state.Y, loaded: state.loaded, ctx: state.ctx }; }
function capture(Y, pick) { const records = [], b = new Y.Builder({ add: (key, g, m, col, meta) => records.push({ key, g, m, col, meta }) }), f = Y.CAMPUS.features.find(f => f.properties.pickId === pick); b.origin = [7, 4, 9]; b.rotation = .3; b.id = 55; b.anim = 6; const old = [b.origin, b.rotation, b.id, b.anim], result = Y.Gates33.render(b, f); assert.deepEqual([b.origin, b.rotation, b.id, b.anim], old); return { records, b, f, result }; }
const base = setup(false), current = setup(true), now = capture(current.Y, 761); function vertices(r) { const out = []; for (let i = 0; i < r.g.v.length; i += 8) out.push(current.Y.M.apply(r.m, [...r.g.v.slice(i, i + 3), 1])); return out; }
test('candidate remains active through every actual index gate wrapper and preserves map geometry', () => { assert.equal(now.result.profile, 'north-qiu-silver-scissor-extended-photo2023');
assert.ok(current.loaded.includes('src/m2c1-bake-late.js')); assert.ok(current.loaded.includes('src/m2c2-bake-late.js'));
assert.deepEqual(plain(current.Y.CAMPUS.features.map(f => ({ id: f.properties.id, pickId: f.properties.pickId, geometry: f.geometry }))), plain(base.Y.CAMPUS.features.map(f => ({ id: f.properties.id, pickId: f.properties.pickId, geometry: f.geometry }))));
assert.equal(now.result.fullWidthVerified, false); assert.equal(now.result.currentAccessVerified, false); assert.match(now.f.properties.scopeNote, /机头位置和两端回墙未确认/); });
test('all other gates retain exact rendered geometry and metadata', () => { for (const pick of [763, 765, 766, 767]) { const a = capture(base.Y, pick), b = capture(current.Y, pick);
assert.deepEqual(plain(a.records), plain(b.records)); assert.deepEqual(plain(a.result), plain(b.result)); assert.deepEqual(plain(a.f), plain(b.f)); } });
test('extended display joins existing fence ends and spans the mapped road without shifting source', () => { const [x, z] = now.f.geometry.coordinates, vs = now.records.flatMap(vertices), fit = current.Y.Perimeter337Qiu.fit;
assert.deepEqual(plain(now.f.geometry.coordinates), [470.028, 452.521]); assert.ok(vs.every(p => p.every(Number.isFinite)));
assert.ok(vs.every(p => p[0] > x + 1 && p[0] < x + 2.1), 'mesh fits streetward existing ring, no extra west setback');
for (const end of [fit.south, fit.north]) assert.ok(vs.some(p => Math.hypot(p[0] - end[0], p[2] - end[1]) < .20), 'paired metalwork straddles fitted fence endpoint');
assert.ok(vs.some(p => Math.abs(p[2] - z) < .2 && p[1] > .4), 'extended photo pose intentionally crosses the road'); assert.ok(Math.abs(Math.min(...vs.map(p => p[1])) - .02) < 1e-5);
assert.ok(Math.max(...vs.map(p => p[1])) < 1.85, 'no invented tall gatepost or arch'); const wheels = vertices(now.records.find(r => r.key.endsWith('wheels'))), onRoad = wheels.filter(p => Math.abs(p[2] - (z - .09)) < 1.8);
assert.ok(onRoad.length > 0); assert.ok(Math.abs(Math.min(...onRoad.map(p => p[1])) - .12) < 1e-5, 'road-supported wheels contact road surface'); assert.equal(now.result.widthSource, 'existing-fence-opening-fit'); });
test('display endpoints equal the adjacent actual fence-plan endpoints', () => { const fit = current.Y.Perimeter337Qiu.fit, ends = current.Y.Fences35.plan(current.Y.CAMPUS).filter(r => r.campus).flatMap(r => [r.a, r.c]);
for (const endpoint of [fit.south, fit.north]) assert.ok(ends.some(p => Math.hypot(p[0] - endpoint[0], p[1] - endpoint[1]) < 1e-6)); });
test('merged silver mesh and wheels keep finite unit normals, 761 picks and cached detailed geometry', () => { assert.equal(now.records.length, 2, 'two material meshes instead of many uploaded tiny pieces');
for (const r of now.records) { assert.equal(r.meta[1], 761); assert.ok(r.g.v.length > 1000); for (let i = 0; i < r.g.v.length; i += 8) { assert.ok(r.g.v.slice(i, i + 8).every(Number.isFinite)); assert.ok(Math.abs(Math.hypot(...r.g.v.slice(i + 3, i + 6)) - 1) < 1e-6); } }
const original = now.records.map(r => r.g); current.Y.Gates33.render(now.b, now.f); assert.equal(now.records[2].g, original[0]); assert.equal(now.records[3].g, original[1]); });
test('failed emission restores caller transforms and IDs', () => {
const b = new current.Y.Builder({ add() { throw Error('capture failed'); } }); b.origin = [3, 7, 11]; b.rotation = .9; b.id = 71; b.anim = 4; const old = [b.origin, b.rotation, b.id, b.anim]; assert.throws(() => current.Y.Gates33.render(b, now.f), /capture failed/); assert.deepEqual([b.origin, b.rotation, b.id, b.anim], old);
});
test('visitor search distinguishes the two map-named Qiu gates and colours only the southern boom cabinets', () => { const { Y, ctx } = setup(true), get = id => Y.CAMPUS.features.find(f => f.properties.pickId === id);
const north = get(761), south = get(767), positions = [north, south].map(f => plain(f.geometry)); const script = 'src/m2c2-runtime-offline-east.js';
assert(H.readApp('index.html').includes('<script data-runtime-only src="' + script + '"></script>')); H.loadScripts(ctx, ['m2c2-runtime-offline-east', 'site-fabric']);
assert.equal(north.properties.label, '邱门（邱德拔北广场东侧）'); assert.equal(south.properties.label, '燕园大厦门'); for (const gate of [north, south]) assert(gate.properties.aliases.includes('邱门'));
assert.deepEqual([north, south].map(f => plain(f.geometry)), positions); const from = '#c1c7bf', to = '#46525e', southBoxes = capture(Y, 767).records.filter(r => r.key === 'box' && r.col === from && r.meta[0] === 29);
assert.equal(southBoxes.length, 2); Y.SiteFabric.configure(H.readJSON('data/site-survey.json'), H.readJSON('data/facade-finishes.json')); const rows = new Float32Array(28 * 3); for (const [i, owner] of [767, 761, 767].entries()) {
const j = i * 28; rows.set(Y.M.color(from), j + 16); rows[j + 20] = i === 2 ? 24 : 29; rows[j + 21] = owner; }
Y.SiteFabric.paint('box', rows); const colourAt = i => Array.from(rows.slice(i * 28 + 16, i * 28 + 19), v => Math.round(v * 255)); const rgb = h => Array.from(Y.M.color(h), v => Math.round(v * 255)).slice(0, 3);
assert.deepEqual(colourAt(0), rgb(to)); assert.deepEqual(colourAt(1), rgb(from)); assert.deepEqual(colourAt(2), rgb(from)); });
test('the live and baked roller fit retains all 34 axle centres, road contact and the two scissor screens', () => { const { Y, ctx } = setup(true), records = capture(Y, 761).records;
H.loadScripts(ctx, ['visibility', 'm2c2-runtime-live-east', 'site-fabric']); const before = records.find(r => r.key.endsWith('-wheels')), row = new Float32Array(28); row.set(before.m); row.set([29, 761, 0, 0], 20);
const fit = Y.SiteFabric.fitCourtyard(before.key, row, before.g); assert.equal(fit.count, 34); assert.equal(fit.data.length, 34 * 28); assert.equal(Y.SiteFabric.fitCourtyard('perimeter337-qiu-scissors', row, before.g), null);
const src = before.g.v, out = fit.geometry.v, sides = 12, perWheel = 20 * sides * 3 * 8; assert.equal(out.length, perWheel, 'all 34 wheels share one mesh of 240 triangles'); function extent(v, offset, n, matrix) {
const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]; for (let i = offset; i < offset + n; i += 8) { const p = Y.M.apply(matrix, [v[i], v[i + 1], v[i + 2], 1]);
for (let axis = 0; axis < 3; axis++) { lo[axis] = Math.min(lo[axis], p[axis]); hi[axis] = Math.max(hi[axis], p[axis]); } }
return [...lo, ...hi]; }
const want = Array.from({ length: 34 }, (_, i) => extent(src, i * src.length / 34, src.length / 34, row)); const got = Array.from({ length: 34 }, (_, i) => extent(out, 0, out.length, fit.data.subarray(i * 28, i * 28 + 16)));
for (const b of want) assert.ok(got.some(g => g.every((p, k) => Math.abs(p - b[k]) < .00005)), 'each original wheel retains its six outer limits');
for (let i = 0; i < fit.data.length; i += 28) assert.deepEqual([...fit.data.subarray(i + 16, i + 28)], [...row.subarray(16, 28)]); assert.ok(H.readJSON('data/campus-relief.json').anchors.some(([id]) => id === 761));
const endPlanes = new Set(); for (let i = 0; i < out.length; i += 8) { endPlanes.add(Math.round(out[i + 2] / .035 * 1000)); assert.ok(Math.abs(Math.hypot(...out.slice(i + 3, i + 6)) - 1) < 1e-6); }
assert.deepEqual([...endPlanes].sort((a, b) => a - b), [-1000, -962, -923, -892, 892, 923, 962, 1000]); assert.ok(H.readApp('tools/bake-site-fabric.cjs').includes('b.key===Y.QiuNorthPlaza.wheelKey'));
const wrong = row.slice(); wrong[21] = 767; assert.equal(Y.SiteFabric.fitCourtyard(before.key, wrong, before.g), null); }); }
// === perimeter337-southwest ===
{ const lateSrc = H.readSrc('m2c2-bake-late');
const swStart = lateSrc.indexOf('const P=Y.Perimeter335,prevConn=P.renderConnections;'), swEnd = lateSrc.indexOf('Y.Perimeter337Southwest={plan};})();') + 'Y.Perimeter337Southwest={plan};})();'.length;
const swBlock = lateSrc.slice(swStart, swEnd); function stripSw(file, code) { if (file !== 'src/m2c2-bake-late.js') return code; assert.ok(swStart >= 0 && swEnd > swStart); return code.slice(0, swStart) + '})();' + code.slice(swEnd); }
const { Y, ctx } = H.loadIndexChain({ transform: stripSw }); const source = JSON.stringify(Y.CAMPUS), runs = Y.Fences35.plan(Y.CAMPUS), priorPlan = JSON.stringify(runs), previous = Y.Perimeter335.renderConnections;
assert.equal(Y.Perimeter337Southwest, undefined, 'baseline must not load candidate twice'); vm.runInContext('(function(Y){' + swBlock.replace(/\}\)\(\);$/, '') + '})(YY);', ctx, { filename: 'perimeter337-southwest-slice.js' });
const plain = x => JSON.parse(JSON.stringify(x)), links = plain(Y.Perimeter337Southwest.plan(Y.CAMPUS, runs)), gate = Y.CAMPUS.features.find(f => f.properties.id === 'node/2485149510'), road = Y.CAMPUS.features.find(f => f.properties.id === 'way/628032111');
const r = Y.Gate763Details.frame(gate), p = gate.geometry.coordinates, world = (x, z) => [p[0] + x * Math.cos(r) + z * Math.sin(r), p[1] - x * Math.sin(r) + z * Math.cos(r)];
const sub = (a, b) => a.map((v, i) => v - b[i]), cross = (a, b) => a[0] * b[1] - a[1] * b[0], dist = (p, a, b) => { const u = sub(b, a), v = sub(p, a), t = Math.max(0, Math.min(1, (u[0] * v[0] + u[1] * v[1]) / (u[0] ** 2 + u[1] ** 2))); return Math.hypot(...p.map((x, i) => x - a[i] - t * u[i])); };
function segmentDistance(a, b, c, d) { const u = sub(b, a), v = sub(d, c), w = sub(c, a), den = cross(u, v); if (Math.abs(den) > 1e-12) { const t = cross(w, v) / den, s = cross(w, u) / den; if (t >= 0 && t <= 1 && s >= 0 && s <= 1) return 0; } return Math.min(dist(a, c, d), dist(b, c, d), dist(c, a, b), dist(d, a, b)); }
function capture(render) { const out = [], b = new Y.Builder({ add(k, g, m, c, meta, uv) { out.push({ k, v: Array.from(g.v), m: Array.from(m), meta: Array.from(meta || []) }); } }); b.origin = [9, 8, 7]; b.rotation = .7; b.id = 121; b.anim = 2; const old = JSON.stringify([b.origin, b.rotation, b.id, b.anim]); render(b, Y.CAMPUS, runs); assert.equal(JSON.stringify([b.origin, b.rotation, b.id, b.anim]), old); return out; }
const before = capture(previous), after = capture(Y.Perimeter335.renderConnections), added = after.slice(before.length);
test('source features, roads, all fence runs and old connection geometry remain unchanged', () => { assert.equal(JSON.stringify(Y.CAMPUS), source); assert.equal(JSON.stringify(Y.Fences35.plan(Y.CAMPUS)), priorPlan); assert.deepEqual(after.slice(0, before.length), before); assert.deepEqual(plain(p), [-382.703, 617.441]); });
test('six finite positive links connect the two original wall endpoints to the existing gate walls', () => {
assert.equal(links.length, 6); for (const l of links) { assert([...l.a, ...l.c].every(Number.isFinite)); assert(Math.hypot(...sub(l.a, l.c)) > .1); assert.equal(l.style, 'rubble'); }
for (const [a, b] of [[0, 1], [1, 2], [2, 3], [4, 5]]) assert.deepEqual(links[a].c, links[b].a);
const ends = runs.filter(s => s.campus).flatMap(s => [plain(s.a), plain(s.c)]); for (const i of [0, 4]) assert(ends.some(e => e.every((v, k) => v === links[i].a[k])));
assert.deepEqual(links[3].c, world(-1.63, 1.92)); assert.deepEqual(links[5].c, world(1.64, 2.325)); });
test('actual shared rubble geometry is finite, grounded and retains state with no extra gate submissions', () => {
assert.equal(added.length, 6 * links.reduce((n, l) => n + Math.ceil(Math.hypot(...sub(l.c, l.a)) / 2.4), 0), 'each un-stretched wall cell retains body/cap and four relief meshes');
for (const rec of added.filter(r => r.k.startsWith('perimeter335-rubble-'))) assert(Math.hypot(rec.m[0], rec.m[1], rec.m[2]) <= 1.000001, 'shared 2.4m stones must not stretch along long links');
for (const rec of added) { assert([...rec.v, ...rec.m, ...rec.meta].every(Number.isFinite)); assert.equal(rec.meta[1], 0); for (let i = 0; i < rec.v.length; i += 8) { const q = Y.M.apply(rec.m, [...rec.v.slice(i, i + 3), 1]); assert(q[1] >= .14999 && q[1] <= 2.32001); } }
});
test('full actual 2m road ribbon clears exact link segments, including the widest cap half-thickness', () => {
assert.equal(road.properties.width, 2, 'use the actual source display width, never a relaxed inferred width'); const roadHalf = road.properties.width / 2, capHalf = .55 / 2;
let minimum = Infinity; for (const l of links) for (let j = 1; j < road.geometry.coordinates.length; j++) minimum = Math.min(minimum, segmentDistance(l.a, l.c, road.geometry.coordinates[j - 1], road.geometry.coordinates[j]));
assert(minimum > roadHalf + capHalf + .30, `road edge allowance ${minimum - roadHalf - capHalf} must exceed .30m`);
let actual = Infinity; for (const rec of added) for (let i = 0; i < rec.v.length; i += 8) { const q = Y.M.apply(rec.m, [...rec.v.slice(i, i + 3), 1]), xz = [q[0], q[2]]; for (let j = 1; j < road.geometry.coordinates.length; j++) actual = Math.min(actual, dist(xz, road.geometry.coordinates[j - 1], road.geometry.coordinates[j])); }
assert(actual > roadHalf + .30, `actual outer mesh to road edge ${actual - roadHalf}`); });
test('the actual page load order retains the southwest connection wrapper', () => { const { Y: cy } = H.loadIndexChain(); assert.ok(cy.Perimeter337Southwest, 'module is wired into the real index');
assert.deepEqual(capture(cy.Perimeter335.renderConnections), after, 'later modules must not replace or double the return-wall emission'); }); }
// === perimeter337-vehicle-gates ===
{ const plain = v => JSON.parse(JSON.stringify(v)); function stripVehicleGates(file, code) { if (file !== 'src/m2c2-bake-late.js') return code;
const s = code.indexOf("const seKey='perimeter337-se-silver'"), e = code.indexOf('const P=Y.Perimeter335,prevConn=P.renderConnections;'); assert.ok(s >= 0 && e > s); return code.slice(0, s) + code.slice(e); }
function load(candidate = false) { const state = H.loadIndexChain(candidate ? {} : { transform: stripVehicleGates }); assert.ok(state.loaded.includes('src/m2c2-bake-late.js')); return state.ctx; }
function capture(Y, f) { const records = [], b = new Y.Builder({ add: (key, g, m, col, meta) => records.push({ key, g, m: Array.from(m), col, meta: Array.from(meta) }) }); b.origin = [4, 5, 6]; b.rotation = .7; b.id = 43; b.anim = 8; const result = Y.Gates33.render(b, f); return { records, b, result }; }
function signature(rs) { return plain(rs.map(r => [r.key, r.g.v, r.m, r.col, r.meta])); }
test('real page chain preserves every original shelter vertex, transform and end panel, appending south-only gate', () => {
const c = load(), Y = c.YY, f = Y.CAMPUS.features.find(f => f.properties.pickId === 766), before = plain(f.geometry), old = capture(Y, f), current = load(true); const now = capture(current.YY, current.YY.CAMPUS.features.find(f => f.properties.pickId === 766)); assert.deepEqual(signature(now.records.slice(0, old.records.length)), signature(old.records)); assert.equal(now.records.filter(r => r.key === 'southeast33-blue-canopy').length, 2); assert.equal(now.records.filter(r => r.key === 'gate766-east-arched-end').length, 2); assert.deepEqual(plain(current.YY.CAMPUS.features.find(f => f.properties.pickId === 766).geometry), before); assert.deepEqual(plain([now.b.origin, now.b.rotation, now.b.id, now.b.anim]), [[4, 5, 6], .7, 43, 8]); const added = now.records.slice(old.records.length); assert.ok(added.length > 0 && added.length <= 8); assert.ok(added.some(r => r.col === '#aeb8b5')); assert.ok(added.some(r => r.col === '#303936')); assert.ok(added.some(r => r.col === '#a33e39')); const pts = []; for (const r of added) { assert.equal(r.meta[1], 766); assert.ok(r.m.every(Number.isFinite) && r.g.v.every(Number.isFinite)); for (let i = 0; i < r.g.v.length; i += 8) pts.push(Y.M.apply(r.m, [...r.g.v.slice(i, i + 3), 1])); } assert.ok(pts.every(p => p[2] > f.geometry.coordinates[1] + 1.5), 'south side only, central and hidden north side remain clear'); assert.ok(Math.max(...pts.map(p => p[1])) < 1.5); assert.equal(now.result.currentAccessVerified, false);
});
test('unrelated gate wrappers and emission failure retain behavior/state', () => {
const c = load(), Y = c.YY, f = Y.CAMPUS.features.find(f => f.properties.pickId === 765), before = capture(Y, f), current = load(true), New = current.YY; assert.deepEqual(signature(capture(New, New.CAMPUS.features.find(f => f.properties.pickId === 765)).records), signature(before.records)); const g = New.CAMPUS.features.find(f => f.properties.pickId === 766), b = new Y.Builder({ add(key) { if (key === 'perimeter337-se-silver') throw Error('rejected'); } }); b.origin = [2, 3, 4]; b.rotation = .4; b.id = 7; b.anim = 9; assert.throws(() => New.Gates33.render(b, g), /rejected/); assert.deepEqual(plain([b.origin, b.rotation, b.id, b.anim]), [[2, 3, 4], .4, 7, 9]);
}); }
// === second-tennis-boundary ===
{ const ctx = H.createContext(); H.loadScripts(ctx, ['math', 'geometry', 'footprints', 'data', 'm2c1-bake-heritage', 'm2c1-runtime-core', 'm2c2-runtime-offline-west']); const Y = ctx.YY, T = Y.CampusTerrain;
T.configure(H.readJSON('data/campus-relief.json')); const runs = Y.Fences35.plan(Y.CAMPUS).filter(r => r.pickId === 50), meshes = new Map();
Y.SecondTennisBoundary.emit({ add(key, g, m, color, meta) { assert.equal(meta[1], 50); meshes.set(key.split('-').pop(), g.v); } }, runs, T);
const datum = T.objectHeight(50, -250, 285), ring = Y.CAMPUS.features.find(f => f.properties.pickId === 50).geometry.coordinates[0]; const gap = [-294.516, 265.845];
function faces(key) { const v = meshes.get(key), result = []; for (let i = 0; i < v.length; i += 24) result.push([0, 8, 16].map(k => Array.from(v.slice(i + k, i + k + 6)))); return result; }
test('tiled sides and coping follow the occupied northern, western and southern fence bays', () => { const edges = new Set(), top = faces('cap').filter(t => t[0][4] > .999); assert.ok(top.length > 500); for (const tri of top) {
for (const [x, y, z] of tri) { assert.ok(Math.abs(y - .20) < 1e-6); assert.ok(Math.hypot(x - gap[0], z - gap[1]) > 2); }
const x = tri.reduce((v, p) => v + p[0] / 3, 0), z = tri.reduce((v, p) => v + p[2] / 3, 0), edge = ring.slice(1).map((p, i) => Y.Footprints.distSegment([x, z], ring[i], p)); edges.add(edge.indexOf(Math.min(...edge))); }
assert.deepEqual([...edges].sort(), [0, 2, 3]); for (const r of runs) { const p = r.a.map((x, i) => (x + r.c[i]) / 2); if (Y.Footprints.distSegment(p, ring[1], ring[2]) < .001) continue;
for (const q of [r.a, r.c]) assert.ok(top.some(tri => tri.some(([x, , z]) => Math.hypot(x - q[0], z - q[1]) < 1e-5))); } });
test('the foreground face meets the relief soil and returns close off all four terminal ends', () => { let toe = 0; const wall = faces('face'); for (const t of wall) for (const [x, h, z] of t) { assert.ok(h <= .155001);
const gap = h + datum - (T.height(x, z) + .02); assert.ok(gap > -.08); if (gap < -.005) toe++; }
assert.ok(toe > 900); const ends = faces('cap').filter(t => Math.abs(t[0][4]) < 1e-6 && t.some(v => runs.some(r => Math.hypot(v[0] - r.a[0], v[2] - r.a[1]) < .0001 || Math.hypot(v[0] - r.c[0], v[2] - r.c[1]) < .0001)));
assert.equal(ends.length, 8); }); }
// === westgate-body327 & westgate-proportion326 ===
{ const candidateSource = H.readSrc('westgate-plaque164'); const begin = candidateSource.indexOf('function rectangles(g)'), end = candidateSource.indexOf('\nconst glyphRects=');
assert.ok(begin >= 0 && end > begin, 'locate production scan'); const lateSrc = H.readSrc('m2c2-bake-late');
const bodyStart = lateSrc.indexOf("const Q=.68,anchorY=.31"), propStart = lateSrc.indexOf('const pCache=new WeakMap()'), wgEnd = lateSrc.indexOf('// 6. water3-bridges309');
assert.ok(bodyStart >= 0 && propStart > bodyStart && wgEnd > propStart); const bodyBlock = '(function(Y){const A=Y.Architecture30,K=Y.M2c2BakeKit,wgMatch=f=>f.properties.pickId===54&&f.properties.id===\'way/226703926\';\n' +
lateSrc.slice(bodyStart, lateSrc.indexOf("if(Y.Engine?.normalProjectionFormat54!==1)")) + '\n})(YY);'; const wgStates = new Map(), wgOutputs = new Map(); function captureWG(source, pick, fit, includeBody) {
const outKey = `${pick}|${fit}|${includeBody}`; if (wgOutputs.has(outKey)) return wgOutputs.get(outKey); const cacheKey = `${fit}|${includeBody}`; let state = wgStates.get(cacheKey); if (!state) { const transform = (file, code) => {
if (file === 'src/westgate-plaque164.js') return source; if (file === 'src/m2c2-bake-late.js') { let out = code; if (!fit) out = out.slice(0, propStart) + '})();' + out.slice(wgEnd);
if (!includeBody) out = out.slice(0, bodyStart) + out.slice(out.indexOf("if(Y.Engine?.normalProjectionFormat54!==1)")); return out; }
return code; }; state = H.loadIndexChain({ transform }); wgStates.set(cacheKey, state); }
const Y = state.Y, f = Y.CAMPUS.features.find(f => f.properties.pickId === pick), e = Object.create(Y.Engine.prototype), out = []; e.buckets = new Map(); e.stats = { instances: 0 };
const seen = new WeakSet(), arrays = new WeakMap(), hashes = new WeakMap(); const b = new Y.Builder({ add(k, g, m, c, p, uv) {
const first = e.buckets.get(k)?.geometry; Y.Engine.prototype.add.call(e, k, g, m, c, p, uv); const cached = e.buckets.get(k).geometry;
if (!seen.has(g)) { assert.deepEqual(Array.from(cached.v), Array.from(g.v, Math.fround), 'first-key Float32 ' + k); seen.add(g); }
if (!arrays.has(cached)) { arrays.set(cached, Array.from(cached.v)); hashes.set(cached, crypto.createHash('sha256').update(Buffer.from(new Float32Array(cached.v).buffer)).digest('hex')); }
if (first) assert.equal(first, cached); out.push({ k: k.replace('v30-', ''), v: arrays.get(cached), vHash: hashes.get(cached), m: Array.from(m), c, p: Array.from(p), uv: uv && Array.from(uv) }); } });
const oldAdapter = Y.ArchitectureAdapter.render; Y.ArchitectureAdapter.render = function (...args) { const result = oldAdapter.apply(this, args); this.lastResult = result; return result; };
const run = () => Y.Landscape42.withElevation(b, f, () => Y.Architecture30.render(b, f, (k, g, c, mat, id) => b.e.add(k, g, Y.M.identity(), c, [mat, id, 0, 0]))); try {
run(); const saved = out.slice(); out.length = 0; run(); assert.deepEqual(saved.map(({ v, ...r }) => r), out.map(({ v, ...r }) => r), 'repeat cache'); } finally { Y.ArchitectureAdapter.render = oldAdapter; }
const res = { out, Y, b }; wgOutputs.set(outKey, res); return res; }
function assertOutEqual(aOut, bOut) { assert.equal(aOut.length, bOut.length); for (let i = 0; i < aOut.length; i++) { const x = aOut[i], y = bOut[i];
assert.equal(x.k, y.k); assert.equal(x.vHash, y.vHash); assert.equal(x.v.length, y.v.length); assert.deepEqual(x.m, y.m); assert.deepEqual(x.c, y.c); assert.deepEqual(x.p, y.p); assert.deepEqual(x.uv, y.uv); } }
test('327 affine lower body, rigid upper assemblies, original plaque geometry, normals and restoration', () => { const near = (a, b, e = 2e-6) => assert.ok(Math.abs(a - b) < e, `${a} != ${b}`);
const before = captureWG(candidateSource, 54, true, false), after = captureWG(candidateSource, 54, true, true), M = after.Y.M;
assert.equal(before.out.length, 709); assert.equal(after.out.length, 709); let minNormalDot = 1, changed = 0, unchanged = 0, plaque = 0, doors = 0;
function shader(r, j) { const cols = [0, 1, 2].map(k => r.m.slice(k * 4, k * 4 + 3)), raw = r.v.slice(j + 3, j + 6); return M.norm([0, 1, 2].map(k => cols.reduce((s, c, i) => s + raw[i] * c[k] / M.dot(c, c), 0))); }
for (let i = 0; i < 709; i++) {
const a = before.out[i], b = after.out[i]; assert.equal(a.v.length, b.v.length); assert.deepEqual(a.c, b.c); assert.deepEqual(a.p, b.p); assert.deepEqual(a.uv, b.uv); for (const j of [0, 2, 4, 6, 8, 10, 12, 14]) assert.equal(a.m[j], b.m[j]); if (JSON.stringify(a) === JSON.stringify(b)) { unchanged++; continue; } changed++;
const q = b.m[5] / a.m[5];
if (a.k.startsWith('west-door-normal186-')) { doors++; for (let j = 0; j < a.v.length; j += 8) { for (const k of [0, 1, 2, 6, 7]) assert.equal(a.v[j + k], b.v[j + k]); const na = shader(a, j), nb = shader(b, j), expected = M.norm([na[0], na[1] / q, na[2]]), dot = M.dot(expected, nb); minNormalDot = Math.min(minNormalDot, dot); assert.ok(dot > .999999, `${i} normal ${dot}`); } if (a.p[0] === 9) assert.deepEqual(a.m.slice(0, 12), b.m.slice(0, 12)); }
else { assert.equal(a.vHash, b.vHash); if (a.k.includes('westgate-windows161-lattice')) for (let j = 0; j < a.v.length; j += 8) { const na = shader(a, j), nb = shader(b, j), expected = M.norm([na[0], na[1] / q, na[2]]), dot = M.dot(expected, nb); assert.ok(dot > .999999, `window ${dot}`); minNormalDot = Math.min(minNormalDot, dot); } }
if (a.k.startsWith('westgate-plaque164-')) { plaque++; assert.deepEqual(a.m.slice(0, 13), b.m.slice(0, 13)); near(b.m[13] - a.m[13], -1.28 * .9690287646522834); }
if (a.k.includes('roof')) { assert.deepEqual(a.m.slice(0, 13), b.m.slice(0, 13)); near(b.m[13] - a.m[13], -1.28 * .9690287646522834); } }
assert.equal(plaque, 18); assert.equal(doors, 288);
const leaves = after.out.filter(r => r.k.startsWith('west-door-normal186-box-') && r.c === '#81372c'); assert.equal(leaves.length, 6); for (const r of leaves) { near(r.m[5], 4 * .9690287646522834 * .68); near(r.m[13] - r.m[5] / 2, .31 * .9690287646522834); }
const lintels = after.out.filter(r => r.k === 'box' && r.p[0] === 20 && Math.abs(r.m[5] - .86 * .9690287646522834) < 1e-5); assert.equal(lintels.length, 3); for (const r of lintels) near(r.m[13] - r.m[5] / 2, leaves[0].m[13] + leaves[0].m[5] / 2);
for (const id of [55, 89]) { const a = captureWG(candidateSource, id, true, false), b = captureWG(candidateSource, id, true, true); assertOutEqual(a.out, b.out); }
for (const own of [false, true]) for (const fail of [false, true]) {
const error = new Error('fixture'); const add = () => {}, historic = function () { this.e.add('box', { v: [0, 0, 0, 0, 1, 0, 0, 0] }, [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 2, 0, 1], '#a', [20]); if (fail) throw error; return 17; }, proto = { historicWestGate: historic, westGateLion() {}, westGateDoor() {}, v9Roof() {}, v9Bracket() {}, v9PaintedBeam() {} }; const b = Object.create(proto); b.e = Object.create({ add }); if (own) { b.historicWestGate = historic; b.e.add = add; for (const k of Object.keys(proto)) b[k] = proto[k]; } const baseline = Object.getOwnPropertyDescriptors(b), eb = Object.getOwnPropertyDescriptors(b.e), c = H.createContext({ YY: { Architecture30: { render: b => b.historicWestGate() } } }); H.loadScripts(c, ['core/builder-kit', 'm2c2-bake-early']); vm.runInContext(bodyBlock, c); try { const r = c.YY.Architecture30.render(b, { properties: { pickId: 54, id: 'way/226703926' } }); assert.equal(r, 17); assert.ok(!fail); } catch (e) { assert.equal(e, error); assert.ok(fail); } assert.deepEqual(Object.getOwnPropertyDescriptors(b), baseline); assert.deepEqual(Object.getOwnPropertyDescriptors(b.e), eb);
}
const fr = after.Y.ArchitectureAdapter.lastResult.frame, sc = after.Y.ArchitectureAdapter.lastResult.scale; let windowRecords = 0; for (let i = 0; i < 709; i++) { const a = before.out[i], b = after.out[i], dx = a.m[12] - fr.centre[0], dz = a.m[14] - fr.centre[1], x = (Math.cos(fr.r) * dx - Math.sin(fr.r) * dz) / sc[0], z = (Math.sin(fr.r) * dx + Math.cos(fr.r) * dz) / sc[2], y = a.m[13] / sc[1]; if (Math.abs(x) > 8.2 && Math.abs(x) < 12.6 && z > 3.9 && y > 1.1 && y < 4.9 && !a.k.includes('roof') && !a.k.includes('lion') && !a.k.includes('plinth')) { if (a.k.startsWith('westgate-windows161-') || a.k === 'box') { for (let j = 0; j < a.v.length; j += 8) { const ay = M.apply(a.m, [...a.v.slice(j, j + 3), 1])[1], by = M.apply(b.m, [...b.v.slice(j, j + 3), 1])[1]; near(by, .31 * sc[1] + .68 * (ay - .31 * sc[1]), 3e-6); } windowRecords++; } } } assert.ok(windowRecords >= 30);
assert.equal(changed, 611); assert.equal(unchanged, 98); assert.equal(windowRecords, 36); });
test('photo-fit geometry preserves native contour topology, alpha, UV, atlas and orthogonal instance matrices; actual shader normals remain correct', () => {
const baseline = captureWG(candidateSource, 54, false, true), candidate = captureWG(candidateSource, 54, true, true), M = candidate.Y.M, changes = [];
assert.equal(baseline.out.length, candidate.out.length); let minDot = 1, checkedTriangles = 0, maxPositionError = 0, maxUVError = 0; const rad = baseline.Y.WestgatePlaque164.leanDegrees * Math.PI / 180, c = Math.cos(rad), s = Math.sin(rad);
for (let i = 0; i < baseline.out.length; i++) { const a = baseline.out[i], b = candidate.out[i]; if (a.k.startsWith('westgate-plaque164-')) {
assert.equal(b.k, a.k); assert.deepEqual(a.m, b.m); assert.deepEqual(a.c, b.c); assert.deepEqual(a.p, b.p); assert.deepEqual(a.uv, b.uv); assert.equal(a.v.length, b.v.length);
const m = a.m, u = Math.hypot(...m.slice(0, 3)), v = Math.hypot(...[0, 1, 2].map(k => c * m[4 + k] + s * m[8 + k])), h = 3.3 / 4.44, t = h * u / v;
for (let j = 0; j < a.v.length; j += 8) { const y = c * a.v[j + 1] + s * a.v[j + 2], z = -s * a.v[j + 1] + c * a.v[j + 2], expected = [h * a.v[j], c * t * y - s * z, s * t * y + c * z]; for (let k = 0; k < 3; k++) maxPositionError = Math.max(maxPositionError, Math.abs(expected[k] - b.v[j + k])); for (let k = 6; k < 8; k++) maxUVError = Math.max(maxUVError, Math.abs(a.v[j + k] - b.v[j + k])); }
const cols = [0, 1, 2].map(k => m.slice(k * 4, k * 4 + 3));
for (let j = 0; j < b.v.length; j += 24) { const ps = [0, 8, 16].map(k => M.apply(m, [...b.v.slice(j + k, j + k + 3), 1]).slice(0, 3)), n = M.norm(M.cross(M.sub(ps[1], ps[0]), M.sub(ps[2], ps[0]))); for (let k = 0; k < 3; k++) { const raw = b.v.slice(j + k * 8 + 3, j + k * 8 + 6), shader = M.norm([0, 1, 2].map(axis => cols.reduce((total, col, j) => total + raw[j] * col[axis] / M.dot(col, col), 0))), dot = M.dot(n, shader); assert.ok(dot > .9999, `${b.k}: ${dot}`); minDot = Math.min(minDot, dot); } checkedTriangles++; }
changes.push(a.k); } else assert.deepEqual(a, b); }
assert.equal(changes.length, 18); assert.ok(maxPositionError < 1e-6); assert.equal(maxUVError, 0); assert.deepEqual(baseline.b.ctx.ops, candidate.b.ctx.ops); assert.equal(JSON.stringify(baseline.Y.WestgatePlaque164), JSON.stringify(candidate.Y.WestgatePlaque164));
});
test('neighbor records unchanged', () => { for (const id of [55, 89]) assertOutEqual(captureWG(candidateSource, id, false, true).out, captureWG(candidateSource, id, true, true).out); }); }
// === wusi-matches340 ===
{ function setup() { const warnings = []; const ctx = H.createContext({ matchMedia: () => ({ matches: false }), console: { warn: (...v) => warnings.push(v.map(String).join(' ')) } });
H.loadScripts(ctx, ['math', 'geometry', 'data', 'footprints', 'm2c1-bake-core', 'campus-actor-walk', 'pedestrians-v46', 'wusi-matches340']); const draws = [], skinDisposals = new Set(), createdSkins = new Set();
ctx.YY.CampusActorRenderer = { create() { const skin = { draw(vp, eye, pass, actors, mask, version) { draws.push({ pass, actors, mask, version }); const instances = actors.filter(p => mask & (1 << p.ri)).length;
return { calls: 1, shadowCalls: pass === 0 ? 1 : 0, triangles: instances, instances, uploads: 0, uploadedBytes: 0 }; }, dispose() { assert(!skinDisposals.has(this), 'Each skin renderer is released once'); skinDisposals.add(this); }
}; createdSkins.add(skin); return skin; } }; return { Y: ctx.YY, ctx, warnings, draws, skinDisposals, createdSkins }; }
const identity = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; function engine() { const buffers = new Set(), vaos = new Set(), deletedBuffers = new Set(), deletedVaos = new Set(), programDeletes = []; let id = 0;
const gl = { createBuffer() { const b = { id: ++id }; buffers.add(b); return b; }, createVertexArray() { const v = { id: ++id }; vaos.add(v); return v; }, deleteBuffer(b) { assert(buffers.has(b)); assert(!deletedBuffers.has(b)); deletedBuffers.add(b); }, deleteVertexArray(v) { assert(vaos.has(v)); assert(!deletedVaos.has(v)); deletedVaos.add(v); }, deleteProgram(p) { programDeletes.push(p); } };
for (const name of ['bindVertexArray', 'bindBuffer', 'bufferData', 'enableVertexAttribArray', 'vertexAttribPointer', 'vertexAttribDivisor', 'bufferSubData', 'useProgram', 'enable', 'blendFunc', 'depthFunc', 'depthMask', 'drawElementsInstanced', 'disable']) gl[name] = () => {};
const e = { gl, peopleShadow: { p: { prepared: true } }, camera: { eye: [300, 50, 600] }, day: 1, sun: [1, 1, 1], canvas: { width: 1680, height: 743 }, hdr: true, main: {}, shadowTarget: { tex: {} }, reflectTarget: { tex: {} }, dummy: {}, stateUniforms() {}, sampler() {}, uniform() {}, program() { throw Error('Must reuse the existing pedestrian shadow program'); } };
return { e, buffers, vaos, deletedBuffers, deletedVaos, programDeletes }; }
function finiteUsed(m) { for (const v of m.meshes.values()) { assert(v.count <= v.cap, 'Declared instance capacity must hold the complete model'); for (let i = 0; i < v.count * 28; i++) assert(Number.isFinite(v.data[i]), 'Finite instance word'); } }
test('sports fields align to the maintained mapped compounds without static scene changes', () => { const { Y } = setup(), fields = Y.WusiMatches340.buildFields(); assert.equal(fields.length, 7);
const counts = {}; for (const f of fields) { counts[f.sport] = (counts[f.sport] || 0) + 1; assert(Number.isFinite(f.c[0]) && Number.isFinite(f.c[1])); assert(Math.abs(Math.hypot(...f.ax) - 1) < 1e-12); assert(Math.abs(f.ax[0] * f.ay[0] + f.ax[1] * f.ay[1]) < 1e-12); for (const q of [[0, 0], [f.L / 2, f.W / 2], [-f.L / 2, -f.W / 2]]) { const p = f.toL(...f.toW(...q)); assert(Math.abs(p[0] - q[0]) < 1e-10 && Math.abs(p[1] - q[1]) < 1e-10); } }
assert.deepEqual(counts, { football: 2, basketball: 3, volleyball: 2 }); const ids = ['way/1101754966', 'way/880624094', 'way/531129100', 'way/880624093'];
for (const id of ids) { const feature = Y.CAMPUS.features.find(f => f.properties.id === id); assert(feature, id + ' exists in maintained data'); assert.equal(feature.properties.kind, 'sport'); }
const compoundOf = f => f.id === 'football488' ? ids[0] : f.sport === 'basketball' ? ids[1] : f.sport === 'volleyball' ? ids[2] : ids[3];
for (const f of fields) assert(Y.Footprints.inside(f.c, Y.CAMPUS.features.find(x => x.properties.id === compoundOf(f)).geometry), 'Field centre stays inside its mapped sports parcel');
const levels = new Map([[488, 6.2], [289, 6.26], [198, 6.34], [288, 6.33]]); Y.CampusTerrain = { objectHeight: id => levels.get(id) }; const raised = Y.WusiMatches340.buildFields(); for (const [i, f] of raised.entries()) {
const feature = Y.CAMPUS.features.find(x => x.properties.id === compoundOf(f)); assert.equal(f.owner, feature.properties.pickId);
for (const [before, after] of [[fields[i].y, f.y], [fields[i].shadowY, f.shadowY], [fields[i].bound[1], f.bound[1]]]) { assert(Math.abs(after - before - levels.get(f.owner)) < 1e-9); } } });
test('all seven seeded matches advance for two simulated minutes with finite balls and athletes', () => {
const { Y } = setup(), games = Y.WusiMatches340.createGames(); assert.equal(games.length, 7); assert.equal(games.reduce((n, g) => n + g.people.length, 0), 87);
for (let i = 0; i < 5400; i++) for (const g of games) { g.update(1 / 45); if (i % 90 === 0) { for (const p of g.people) for (const k of ['u', 'v', 'vu', 'vv', 'h', 'jumpH', 'jumpV']) assert(Number.isFinite(p[k]), g.F.id + ' player ' + k); for (const k of ['u', 'v', 'h', 'vu', 'vv', 'vh']) assert(Number.isFinite(g.ball[k]), g.F.id + ' ball ' + k); } }
for (const g of games) { assert(g.t > 119.9); assert(Object.values(g.events).some(x => x > 0), g.F.id + ' must progress beyond its initial formation'); } });
test('complete athlete meshes fit capacities; switches pause and hide matches; recovery reuses simulation', () => {
const { Y } = setup(), { e } = engine(), state = { people: true }, matches = new Y.WusiMatches340.Matches(e, {}, state); Y.M.sphereVisible = () => true;
const add = matches.add; matches.add = function (key, ...args) { assert(this.meshes.get(key).count < this.meshes.get(key).cap, 'Every ball and goal part must fit'); return add.call(this, key, ...args); };
matches.setMotion(1, true); matches.prepare(identity, identity, state); assert.equal(matches.mask, 127); assert(matches.games.every(g => g.t > 0 && g.t <= .160001)); finiteUsed(matches);
const paused = matches.games.map(g => g.t); matches.setMotion(.1, false); matches.prepare(identity, identity, state); assert.deepEqual(matches.games.map(g => g.t), paused);
const builds = matches.metrics.poseBuilds; matches.setMotion(.1, true); matches.prepare(identity, identity, { ...state, people: false }); assert.equal(matches.mask, 0); assert.equal(matches.metrics.poseBuilds, builds); assert.deepEqual(matches.games.map(g => g.t), paused);
matches.setMotion(.1, true); matches.prepare(identity, identity, { ...state, isolate: 55 }); assert.equal(matches.mask, 0); assert.deepEqual(matches.games.map(g => g.t), paused);
assert(!Object.keys(state).includes('wusiMatches340')); assert.deepEqual(structuredClone(state), { people: true });
const restored = new Y.WusiMatches340.Matches(e, {}, state); assert.equal(restored.games, matches.games); restored.dispose(); restored.dispose(); matches.dispose(); });
test('offscreen courts pause independently and a reflected court resumes from its last tick', () => { const { Y } = setup(), { e } = engine(), state = { people: true }, matches = new Y.WusiMatches340.Matches(e, {}, state);
const [one, two] = matches.games; Y.M.sphereVisible = (planes, centre) => planes === matches.refPlanes && centre === two.F.bound; matches.setMotion(.10, true); matches.prepare(identity, identity, state);
assert.equal(matches.mask, 2); assert.equal(one.t, 0); assert(Math.abs(two.t - .10) < 1e-6); Y.M.sphereVisible = () => false; matches.setMotion(.14, true); matches.prepare(identity, identity, state);
assert.equal(matches.mask, 0); assert(Math.abs(two.t - .10) < 1e-6); Y.M.sphereVisible = (planes, centre) => planes === matches.mainPlanes && centre === two.F.bound; matches.setMotion(.05, true); matches.prepare(identity, identity, state);
assert.equal(one.t, 0); assert(Math.abs(two.t - .15) < 1e-6); matches.dispose(); });
test('current pedestrian API hosts matches and releases every owned buffer and VAO exactly once', () => {
const { Y, warnings, draws, skinDisposals, createdSkins } = setup(), q = engine(), state = { people: true }; Y.M.sphereVisible = () => true;
const walkers = Y.Pedestrians46.create(q.e, {}, state); assert.equal(walkers.metrics.people, 7); assert.equal(walkers.matches.metrics.people, 87); assert.equal(warnings.length, 0);
walkers.setMotion(.02, true); walkers.prepare(identity, identity, state); finiteUsed(walkers.matches); walkers.matches.draw(identity, [300, 50, 600], 0); walkers.matches.draw(identity, [300, 50, 600], 3);
assert.equal(q.buffers.size, 6, 'Only the ball and goal use native prop buffers'); assert(q.vaos.size >= 2);
assert.deepEqual(draws.map(d => d.pass), [0, 3]); assert(draws.every(d => d.mask === 127 && d.actors === walkers.matches.actors)); assert.equal(draws[0].version, draws[1].version);
assert.equal(skinDisposals.size, 0); assert(walkers.matches.metrics.uploadedBytes > 0); assert.equal(walkers.matches.metrics.uploads, 1, 'Main/reflection reuse the same upload');
walkers.dispose(); walkers.dispose(); assert.equal(q.deletedBuffers.size, q.buffers.size); assert.equal(q.deletedVaos.size, q.vaos.size); assert.equal(q.programDeletes.length, 0, 'Shared engine program remains owned by the engine'); assert(walkers.matches.disposed); assert.equal(walkers.matches.meshes.size, 0); assert.deepEqual(skinDisposals, createdSkins);
});
test('ball coordinates invert scaled leaning bodies and both holding palms meet the actual ball', () => { const { Y } = setup(), { e } = engine(), matches = new Y.WusiMatches340.Matches(e, {}, {}); for (const g of matches.games) {
const p = g.F.sport === 'football' ? g.gk(0) : g.ball.owner; g.ball.owner = p; assert(p, 'Initial paused pose has a holder'); for (const scale of [.9, 1, 1.1]) for (const heading of [-2.4, .2, 2.7]) {
p.scale = scale; p.h = heading; p.speed = 5; p.act = null; p.jumpH = .12; p.handT = 'hold';
if (g.F.sport === 'basketball') g.hold(p, 'hold'); else if (g.F.sport === 'volleyball') g.holdBall(p); else { g.ball.u = p.u + Math.cos(p.h) * .32 * scale; g.ball.v = p.v + Math.sin(p.h) * .32 * scale; g.ball.h = scale + p.jumpH; }
for (const m of matches.meshes.values()) m.count = 0; matches.pose(p, g); const loc = matches.toBody(p, g.ball), back = matches.at(p, ...loc, {}), ball = g.F.toW(g.ball.u, g.ball.v);
assert(Math.hypot(back.x - ball[0], back.y - g.F.y - g.ball.h, back.z - ball[1]) < 1e-9, 'Exact scale/shear inverse');
for (const hand of p.hand) { const distance = Math.hypot(hand.x - ball[0], hand.y - .02 * scale - g.F.y - g.ball.h, hand.z - ball[1]); assert(Math.abs(distance - g.ball.r - .035 * scale) < 1e-8, 'Palm touches sphere with model-sized contact allowance'); }
} } });
test('dribble returns to the moving hand at its apex and releases toward the floor without overstretching', () => {
const { Y } = setup(), { e } = engine(), matches = new Y.WusiMatches340.Matches(e, {}, {}), g = matches.games.find(g => g.F.sport === 'basketball'), p = g.team(g.off)[0]; g.ball.owner = p; p.act = null; p.h = .7; p.u = 2; p.v = 1; p.speed = 0; p.jumpH = 0;
for (const scale of [.9, 1, 1.1]) for (const phase of [0, .25, .5, .75]) { p.scale = scale; g.t = (phase - p.role * .27 + 2) / 2.05; g.dribble(p); for (const m of matches.meshes.values()) m.count = 0; matches.pose(p, g);
const hand = p.hand[1], shoulder = p.sh[1]; assert(Math.hypot(hand.x - shoulder.x, hand.y - shoulder.y, hand.z - shoulder.z) <= .53 * scale + .001, 'No floor-reaching arm extension');
assert(g.ball.h >= g.ball.r - 1e-9, 'Ball stays above the playing surface');
if (phase === 0) { const b = g.F.toW(g.ball.u, g.ball.v); assert(Math.abs(Math.hypot(hand.x - b[0], hand.y - .02 * scale - g.F.y - g.ball.h, hand.z - b[1]) - g.ball.r - .035 * scale) < 1e-8); } } });
test('owned held balls attach after movement and separation, including paused initial poses', () => { const { Y } = setup(), games = Y.WusiMatches340.createGames(); let checks = 0; for (let i = 0; i < 450; i++) for (const g of games) {
g.update(1 / 45); const p = g.ball.owner; if (!p) continue; if (g.F.sport === 'basketball' && ['hold', 'dribble'].includes(p.handT)) {
const expected = p.handT === 'hold' ? [.36 * p.scale, 0] : [.34 * p.scale, .27 * p.scale], f = g.F.dirW(Math.cos(p.h), Math.sin(p.h)), r = [f[1], -f[0]], a = g.F.toW(p.u, p.v), b = g.F.toW(g.ball.u, g.ball.v);
assert(Math.hypot(b[0] - a[0] - f[0] * expected[0] - r[0] * expected[1], b[1] - a[1] - f[1] * expected[0] - r[1] * expected[1]) < 1e-9); checks++;
} else if (g.F.sport === 'volleyball' && g.state === 'pre') { assert(Math.abs(g.ball.h - 1.05 * p.scale - p.jumpH) < 1e-9); checks++; } }
assert(checks > 50); });
test('every active player and the referee supply live skin targets, match kit and court shadow planes', () => { const { Y, draws } = setup(), { e } = engine(), matches = new Y.WusiMatches340.Matches(e, {}, { people: true });
Y.M.sphereVisible = () => true; matches.setMotion(.1, true); matches.prepare(identity, identity); matches.draw(identity, [300, 50, 600], 0);
const actors = draws[0].actors; assert.equal(actors.length, 87); assert.equal(new Set(actors).size, 87); assert.deepEqual(new Set(Array.from(actors, p => p.model)), new Set(['athlete', 'classmate']));
assert.equal(actors.filter(p => p.role === 'REF' && !p.number).length, 1); for (const p of actors) { const g = matches.games[p.ri]; assert(g.people.includes(p)); assert.strictEqual(p.clip, g.F.clip); assert.equal(p.plane, g.F.shadowY);
for (const key of ['shirt', 'shorts', 'socks', 'shoe', 'num']) assert.equal(p.kit[key].length, 3); for (const joint of ['hip', 'knee', 'foot', 'sh', 'el', 'hand']) for (const q of p[joint]) {
assert([q.x, q.y, q.z].every(Number.isFinite)); assert(Math.hypot(q.x - p.root.x, q.z - p.root.z) < 1.5); } }
for (const mesh of matches.meshes.values()) for (const [i, r] of mesh.ranges.entries()) { for (let n = r.start; n < r.start + r.count; n++) assert(Math.abs(mesh.data[n * 28 + 26] - matches.games[i].F.shadowY) < 1e-5); }
e.activeWaterMask = {}; e.reflectedActorVisible = () => false; matches.draw(identity, [300, 50, 600], 3); assert.equal(draws.at(-1).mask, 127); matches.gameCrowd = true; matches.draw(identity, [300, 50, 600], 0);
assert.equal(draws.length, 2, 'An external game skin provider receives targets without duplicate bodies'); });
test('skinned fingertips reach the ball surface and shoe soles meet the court at rest', () => { const { ctx, Y } = setup(), { e } = engine(); ctx.window = ctx; H.loadScripts(ctx, ['campus-actor-meshes', 'campus-actor-renderer']);
const matches = new Y.WusiMatches340.Matches(e, {}, {}), game = matches.games[1], player = game.team(game.off)[0]; const renderer = Y.CampusActorRenderer.create(e); let version = 0; function posedVertex(mesh, rows, i) {
const result = [0, 0, 0], v = i * 3; for (let j = 0; j < 4; j++) { const weight = mesh.weights[i * 4 + j] / 255; if (!weight) continue; const start = mesh.joints[i * 4 + j] * 12; for (let axis = 0; axis < 3; axis++) {
const k = start + axis * 4; result[axis] += weight * (rows[k] * mesh.positions[v] + rows[k + 1] * mesh.positions[v + 1] + rows[k + 2] * mesh.positions[v + 2] + rows[k + 3]); } }
return result; }
for (const model of ['athlete', 'classmate']) for (const scale of [.9, 1.1]) for (const mode of ['hold', 'dribble']) {
player.model = model; player.scale = scale; player.h = .73; player.speed = 0; player.jumpH = 0; player.act = null; game.ball.owner = player;
if (mode === 'hold') game.hold(player, 'hold'); else { game.t = (2 - player.role * .27) / 2.05; game.dribble(player); }
matches.pose(player, game); const { mesh, rows } = renderer.pose(player, ++version), ball = game.F.toW(game.ball.u, game.ball.v), by = game.F.y + game.ball.h; const gaps = [Infinity, Infinity], sole = [Infinity, Infinity];
for (let i = 0; i < mesh.positions.length / 3; i++) { const x = mesh.positions[i * 3], y = mesh.positions[i * 3 + 1], side = x < 0 ? 0 : 1; const isHand = Math.abs(x) > Math.abs(mesh.bind[5 + 5 * side].to[0]) - .018;
if (y > .05 && !isHand) continue; const world = posedVertex(mesh, rows, i); if (isHand) gaps[side] = Math.min(gaps[side], Math.hypot(world[0] - ball[0], world[1] - by, world[2] - ball[1]) - game.ball.r);
if (y < .05) sole[side] = Math.min(sole[side], world[1] - game.F.y); }
for (const gap of mode === 'hold' ? gaps : [gaps[1]]) assert(Math.abs(gap) < .008, model + ' ' + mode + ' fingertip gap ' + gap); for (const y of sole) assert(Math.abs(y) < .001, model + ' standing shoe sole ' + y); }
renderer.dispose(); matches.dispose(); }); }
// === wusi-perimeter-continuity ===
{ const ctx = H.createContext(); H.loadScripts(ctx, ['math', 'geometry', 'visibility', 'footprints', 'm2c1-bake-core', 'walk-network', 'm2c1-bake-heritage', 'm2c2-runtime-offline-west', 'm2c1-runtime-site', 'm2c1-runtime-core']);
H.loadAppSlice(ctx); const Y = ctx.YY, T = Y.CampusTerrain, D = Y.CAMPUS = H.readJSON('data/campus.json'); const runs = Y.AthleticFieldAccess.align(Y.WusiFieldEntry.align(Y.WusiCourtFence.align(Y.Fences35.plan(D))));
const dividers = runs.filter(r => r.source === 'athletic-field-access-divider-panel'); function walk(a, b) { const walker = Y.WalkNetwork.createWalker(D, { network: H.buildRawNetwork([{ points: [a, b], w: 2 }]), fenceRuns: runs });
assert(walker.enterNearby(a)); const count = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .08); for (let i = 1; i <= count; i++) if (!walker.tryStep(a.map((v, k) => v + (b[k] - v) * i / count))) return false; return true; }
function cross(x, z, pass) { const a = [x, z - 1.8], c = [x, z + 1.8]; assert.equal(walk(a, c), pass, 'south ' + a); assert.equal(walk(c, a), pass, 'north ' + c); }
test('Nongyuan inner approach opens beside the basketball fence end on footway 553', () => { const cheek = runs.find(r => r.source === 'wusi-field-entry-enclosure' && r.c[0] === 230.3);
assert(cheek && runs.some(r => r.source === 'athletic-field-access-track-panel' && r.a.every((q, k) => q === cheek.c[k]))); assert(!runs.some(r => r.source === 'wusi-field-entry-open-leaf' && r.a.every((q, k) => q === cheek.a[k])));
cross(226.08, 542.78, true); cross(229.55, 543.62, false); for (const id of [553, 554]) { const path = D.features.find(f => f.properties.pickId === id).geometry.coordinates;
for (let j = 1; j < path.length; j++) assert(walk(path[j - 1], path[j]) && walk(path[j], path[j - 1])); } });
test('three low screens separate adjacent courts and their free ends leave the track-side circulation strip open', () => { assert.deepEqual(Array.from(dividers, r => r.pickId), [288, 288, 198]); for (const r of dividers) {
const middle = r.a.map((v, k) => (v + r.c[k]) / 2); cross(...middle, false); cross(r.a[0] - 1.4, r.a[1] + .08, true);
assert(runs.some(s => s.pickId === r.pickId && s.source.startsWith('way/') && Y.Footprints.distSegment(r.c, s.a, s.c) < 1e-8)); }
for (const [x, z] of [[307.85, 538.9], [361.7, 535.5]]) cross(x, z, true); for (const [a, c] of [[[373.46, 614.80], [373.31, 612.01]], [[373.29, 615.75], [376.08, 615.57]],
[[379.15, 664.21], [376.35, 664.36]], [[365.31, 537.68], [362.51, 537.82]]]) assert(walk(a, c) && walk(c, a)); });
test('baked divider post feet embed in each actual court slab and tops stay 2.45 m above it', () => { T.configure(H.readJSON('data/campus-relief.json')); const frames = []; Y.AthleticFieldAccess.emit({ add(key, g, m, colour, meta) {
if (!key.endsWith('divider-panel-frame')) return; const row = new Float32Array([...m, .4, .5, .4, 1, ...meta, 0, 0, 1, 1]); T.place(key, row, Y.Visibility.prepare(row, g), g, false, runs); let lo = Infinity, hi = -Infinity;
const top = T.objectHeight(meta[1], row[12], row[14]) + .20; for (let j = 1; j < g.v.length; j += 8) { const y = row[13] + g.v[j] - top; lo = Math.min(lo, y); hi = Math.max(hi, y); }
assert(Math.abs(lo + .006) < .00001); assert(Math.abs(hi - 2.45) < .00001); frames.push(g); } }); assert.equal(frames.length, 54); assert.equal(new Set(frames).size, 1); }); }
