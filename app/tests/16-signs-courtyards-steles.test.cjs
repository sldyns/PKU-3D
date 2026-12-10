'use strict';
const { test, assert, fs, path, vm, crypto, zlib, ...H } = require('./helpers/vm-harness.cjs');
// === academic-facade-inscriptions ===
{ const ctx = H.createContext(); H.loadScripts(ctx, ['math', 'geometry', 'footprints', 'visibility', 'm2b-signs-inscriptions']); const records = new Map(), model = ctx.YY.AcademicFacadeInscriptions;
model.emit({ add(key, mesh, matrix, color, meta) { assert.ok(!records.has(key)); records.set(key, { mesh, matrix, color, meta }); } });
test('the two west door inscriptions carry the photographed two lines on their own stone fascia', () => { const wording = [['对外汉语学院', 'SCHOOL OF CHINESE AS A SECOND LANGUAGE'], ['新闻与传播学院', 'SCHOOL OF JOURNALISM & COMMUNICATION']];
for (const [i, f] of model.facades.entries()) { assert.equal(f.cn, wording[i][0]); assert.equal(f.en, wording[i][1]);
const name = 'academic-entrance-' + f.key + '-', cn = records.get(name + 'title'), en = records.get(name + 'subline'), board = records.get(name + 'fascia'); assert.ok(board && cn && en); let lowest = Infinity, highest = -Infinity;
for (const [row, language] of [[cn, 'cn'], [en, 'en']]) { assert.equal(row.meta[1], f.owner); assert.equal(board.meta[1], f.owner); assert.ok(row.matrix[8] < -.99); for (let j = 0; j < row.mesh.v.length; j += 8) {
const [x, y, z, nx, ny, nz] = row.mesh.v.slice(j, j + 6); assert.ok(Math.abs(x) < f.width / 2 && Math.abs(y) < f.height / 2); assert.ok(z > 0 && z < .01); assert.ok(Math.abs(nx) + Math.abs(ny) < 1e-7 && nz > .99);
if (language === 'cn') lowest = Math.min(lowest, y); else highest = Math.max(highest, y); } }
assert.ok(lowest > highest, 'the small English row must clear the Chinese brushwork'); } });
test('the end-wall name and turned English line project from the southwest wing only', () => { const r = records.get('academic-entrance-meng-endwall'); assert.equal(r.meta[1], 136); assert.equal(records.size, 12);
assert.ok(r.matrix[12] > 139 && r.matrix[12] < 140 && r.matrix[14] > 725 && r.matrix[14] < 727); const v = r.mesh.v; let top = 0, left = false, right = false;
for (let i = 0; i < v.length; i += 8) { assert.ok(v.slice(i, i + 8).every(Number.isFinite)); top = Math.max(top, v[i + 2]); if (v[i] < -.28) left = true; if (v[i] > .12) right = true; }
assert.ok(top > .02 && top < .05 && left && right); });
test('only the high southwest accent is refitted clear of the two vertical names', () => { const { M, Geo, Visibility } = ctx.YY, f = model.facades[1], angle = f.angle, c = Math.cos(angle), s = Math.sin(angle);
const before = new Float32Array(56), v = 56.052 + 14.909 / 2 + 5.5, u = 1.176;
for (const [i, y] of [[0, 11.08], [28, 4.68]]) { before.set(M.transform([f.origin[0] + u * c + v * s, y, f.origin[1] - u * s + v * c], [.18, .16, 1.5], angle), i); before[i + 21] = 136; }
const geometry = Geo.box(), spatial = Visibility.prepare(before, geometry), fit = model.fit(model.trimKey, before, spatial, geometry);
assert.ok(fit); assert.deepEqual(Array.from(fit.data.slice(28)), Array.from(before.slice(28))); assert.equal(fit.count, 2);
const right = (fit.data[12] - f.origin[0]) * s + (fit.data[14] - f.origin[1]) * c + Math.hypot(fit.data[8], fit.data[10]) / 2;
assert.ok(right < 69); assert.ok(69.89 - .91 / 2 - right > .45); assert.equal(model.fit(model.trimKey, fit.data, fit.spatial, geometry), null); });
test('Lau Hing has one west-facing donor name and removes only the two old atlas placements', () => { const west = ctx.YY.LauHingWestInscription, emitted = [];
west.emit({ add(key, g, m, c, p) { emitted.push({ key, g, m }); assert.equal(p[1], 91); } }); const [name] = emitted.filter(r => r.key.endsWith('bilingual-name'));
assert.equal(emitted.length, 6); assert.equal(name.m[12].toFixed(2), '300.70'); assert.ok(name.m[8] < -.999);
for (let i = 0; i < name.g.v.length; i += 8) { assert.ok(name.g.v[i] > -5.1 && name.g.v[i] < -1.6 && name.g.v[i + 1] > 10 && name.g.v[i + 1] < 11.2 && name.g.v[i + 2] > .10); assert.ok(name.g.v[i + 5] > .99); }
const rows = new Float32Array(84), spatial = new Float32Array(15); for (let i = 0; i < 84; i += 28) { rows[i + 12] = 327.54547; rows[i + 14] = 479.38229; rows[i + 20] = 8; rows[i + 21] = 91; }
rows[28 + 21] = 92; rows[56 + 12] += 3; const fit = west.fit('v30-plane', rows, spatial, {}); assert.equal(fit.count, 2);
assert.deepEqual(Array.from(fit.data), Array.from(rows.slice(28))); assert.equal(west.fit('v30-plane', fit.data, fit.spatial, {}), null);
assert.equal(west.fit('v30-clipped-91-teaching3-#ffffff|8|0', rows.subarray(0, 28), spatial.subarray(0, 5), {}).count, 0); });
test('Yingjie has six spaced silver characters projecting from the south entrance glass', () => { const faces = [...records.values()].filter(r => r.meta[1] === 184); assert.equal(faces.length, 1);
const [{ mesh, matrix, meta, color }] = faces; assert.equal(meta[0], 29); assert.equal(color, '#d6d8dc'); assert.ok(matrix[10] > .998 && matrix[8] > .05 && matrix[8] < .051); assert.ok(Math.abs(matrix[13] - 4.04) < .001);
const offset = (matrix[12] - 322.7987) * matrix[8] + (matrix[14] - 287.6693) * matrix[10]; assert.ok(offset > .17 && offset < .21, 'all strokes clear the frontmost glazing bar');
const spans = [[-6.30, -5.24], [-3.95, -2.95], [-1.65, -.65], [.65, 1.71], [2.95, 4.01], [5.24, 6.30]], areas = Array(6).fill(0); for (let i = 0; i < mesh.v.length; i += 24) {
const a = mesh.v.slice(i, i + 3), b = mesh.v.slice(i + 8, i + 11), c = mesh.v.slice(i + 16, i + 19);
const n = spans.findIndex(([lo, hi]) => [a, b, c].every(p => p[0] >= lo && p[0] <= hi)); assert.ok(n >= 0, 'no signboard bridges the six silhouettes');
for (const p of [a, b, c]) assert.ok(Math.abs(p[1]) <= .432 && p[2] >= 0 && p[2] < .043); if (mesh.v[i + 5] > .99) areas[n] += Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2; }
assert.ok(areas.every(area => area > .13 && area < .58), 'each glyph has a filled front, with open glass around its strokes'); });
test('the legacy Yingjie sign is removed from the plane bucket independently of neighbouring labels', () => { const rows = new Float32Array(5 * 28), bounds = Float32Array.from({ length: 25 }, (_, i) => i + .5);
for (const [i, owner, material, y, x] of [[0, 25, 8, 6.11, 322.8093], [1, 184, 8, 6.11, 322.8093], [2, 184, 8, 5.20, 322.8093], [3, 184, 28, 6.11, 322.8093], [4, 184, 8, 6.11, 320.8093]]) {
const at = i * 28; rows[at + 12] = x; rows[at + 13] = y; rows[at + 14] = 287.879; rows[at + 20] = material; rows[at + 21] = owner; }
assert.equal(model.handles('plane'), true); const fit = model.fit('plane', rows, bounds, {}); assert.equal(fit.count, 4); assert.deepEqual(Array.from(fit.data), [...rows.slice(0, 28), ...rows.slice(56)]);
assert.deepEqual(Array.from(fit.spatial), [...bounds.slice(0, 5), ...bounds.slice(10)]); assert.equal(model.fit('plane', fit.data, fit.spatial, fit.geometry), null); assert.equal(model.fit('box', rows, bounds, {}), null); });
test('Meng west inner brick piers fit the frontal photograph without shifting their centres or changing their depth', () => {
const { M, Geo, Visibility } = ctx.YY, f = model.facades[1], piers = model.mengPiers, c = Math.cos(f.angle), s = Math.sin(f.angle), key = '041-west-portico-box', rows = [];
for (const v of [-7.2, -3.6, 3.6, 7.2]) for (const [span, h] of [[.78, 7.6], [.86, 1]]) { const p = [f.origin[0] + 6.61 * c + (f.v + v) * s, h / 2, f.origin[1] - 6.61 * s + (f.v + v) * c];
rows.push(...M.transform(p, [span, h, span], f.angle), .5, .5, .5, 1, 24, 136, 0, 0, 0, 0, 1, 1); }
const source = new Float32Array(rows), geometry = Geo.box(), spatial = Visibility.prepare(source, geometry); const fitted = piers.fit(key, source, spatial, geometry), out = fitted.data; assert.equal(fitted.count, 8);
for (let j = 0; j < 8; j++) { const i = j * 28; if (j < 2 || j > 5) { assert.deepEqual(Array.from(out.subarray(i, i + 28)), rows.slice(i, i + 28).map(Math.fround)); continue; }
assert.deepEqual(Array.from(out.subarray(i, i + 3)), Array.from(source.subarray(i, i + 3))); assert.deepEqual([out[i + 12], out[i + 14], out[i + 21]], [source[i + 12], source[i + 14], 136]);
assert.ok(Math.abs(Math.hypot(out[i + 8], out[i + 10]) / 7.2 - .254) < .002); if (j % 2) assert.ok(Math.abs(out[i + 13] + out[i + 5] / 2 - .52) < .0001); else assert.equal(out[i + 20], 18); }
assert.equal(piers.fit(key, out, fitted.spatial, geometry), null); assert.equal(piers.fit('041-west-portico-041-pier-lanterns-box', source, spatial, geometry), null);
assert.ok(Math.abs(f.width - (7.2 - 1.82)) < .03); assert.ok(Math.abs(f.y - f.height / 2 - 3.34) < .001);
const art = new Map(); piers.emit({ add(k, g, m, colour, meta) { assert.equal(meta[1], 136); assert(g.v.every(Number.isFinite)); art.set(k, { g, m }); } }); assert.equal(art.size, 7);
for (const [tag, dx] of [['red', -3.64], ['gold', -3.05], ['orange', 3.63]]) { const base = 'academic-entrance-meng-pier-' + tag, b = art.get(base + '-board').m, x = b[12] - f.origin[0], z = b[14] - f.origin[1];
assert.ok(Math.abs(x * s + z * c - f.v - dx) < .001); assert.ok(Math.abs(x * c - z * s - (6.61 - .39 - .018)) < .001);
assert.ok(Math.abs(b[13] - b[5] / 2 - 1) < .001 && Math.abs(b[13] + b[5] / 2 - 3.02) < .001); assert(art.get(base + '-ink').g.v.length > 2400); } });
test('the west lintel returns behind the inner brick faces while the three exposed bays retain its original depth', () => { const { M, Geo, Visibility } = ctx.YY, f = model.facades[1], key = '041-west-portico-box', g = Geo.box();
const c = Math.cos(f.angle), s = Math.sin(f.angle), u = 6.61 - .08, centre = [f.origin[0] + u * c + f.v * s, 3.52, f.origin[1] - u * s + f.v * c];
const row = new Float32Array([...M.transform(centre, [.98, .36, 18], f.angle), .8, .8, .8, 1, 24, 136, 0, 0, 0, 0, 1, 1]); const fit = model.mengPiers.fit(key, row, Visibility.prepare(row, g), g), r = fit.data; assert.equal(fit.count, 5);
let edge = -9; for (let n = 0; n < 5; n++) { const i = n * 28, x = r[i + 12] - centre[0], z = r[i + 14] - centre[2], mid = x * s + z * c; const half = Math.hypot(r[i + 8], r[i + 10]) / 2, depth = Math.hypot(r[i], r[i + 2]);
assert.ok(Math.abs(mid - half - edge) < .001); edge = mid + half; assert.ok(Math.abs(depth - (n % 2 ? .795 : .98)) < .001); assert.ok(Math.abs(u + x * c - z * s - depth / 2 - (6.61 - (n % 2 ? .385 : .57))) < .001); }
assert.ok(Math.abs(edge - 9) < .001); assert.equal(model.mengPiers.fit(key, r, fit.spatial, g), null); }); }
// === academic-wing-inscriptions ===
{ const ctx = H.createContext(); H.loadScripts(ctx, ['math', 'geometry', 'm2b-signs-inscriptions']); const { AcademicWingInscriptions: model } = ctx.YY, records = new Map();
model.emit({ add(k, g, m, color, props) { assert.ok(!records.has(k)); records.set(k, { g, m, color, props }); } });
const bounds = g => { const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < g.v.length; i += 8) for (let a = 0; a < 3; a++) { min[a] = Math.min(min[a], g.v[i + a]); max[a] = Math.max(max[a], g.v[i + a]); } return { min, max }; };
test('the 2026 signs occupy separate upper and lower portions of the east entrance cladding', () => {
const cn = records.get('academic22-chinese-wall-name'), en = records.get('academic22-english-wall-name'), tiles = records.get('academic22-cladding-slabs'), g = bounds(tiles.g), a = bounds(cn.g), b = bounds(en.g);
assert.equal(cn.props[1], 22); assert.equal(en.props[1], 22); assert.ok(cn.m[8] > .95 && cn.m[10] < 0);
for (const r of [a, b]) { assert.ok(g.min[0] < r.min[0] && g.max[0] > r.max[0]); assert.ok(g.min[1] < r.min[1] && g.max[1] > r.max[1] && g.max[2] < r.min[2]); }
assert.ok(a.max[0] < b.min[0] && a.min[1] > b.max[1]); });
test('the freestanding park marker has one east-facing inscription and is owned by the rendered building', () => {
const body = records.get('academic502-park-marker-granite'), ink = records.get('academic502-park-marker-inscription'), a = bounds(body.g), b = bounds(ink.g); assert.equal(body.props[1], 286); assert.equal(ink.props[1], 286);
assert.ok(Math.abs(ink.m[12] - 412.01) < .001 && Math.abs(ink.m[14] + 489.54) < .001); assert.ok(ink.m[8] > .995 && ink.m[10] < 0); assert.ok(a.max[2] < b.min[2] && b.max[2] - a.max[2] < .01);
assert.ok(b.min[0] > a.min[0] && b.max[0] < a.max[0] && b.min[1] > a.min[1] && b.max[1] < a.max[1]); for (let i = 0; i < ink.g.v.length; i += 8) assert.ok(ink.g.v[i + 5] > .9999); }); }
// === arts-and-foundation-signs ===
{ const ctx = H.createContext(); H.loadScripts(ctx, ['math', 'geometry', 'm2b-signs-inscriptions']); const part = ctx.YY.ArtsAndFoundationSigns;
test('only the two obsolete letter planes and foundation backplate are retired', () => { const cases = [['030-south-photo-facade-plane', 113, 8, -122.828918, -251.575058, 4.959147, -.031654, .65],
['plane', 24, 8, 32.392567, -372.254181, .747030, -.106093, .188632], ['box', 24, 9, 32.383427, -372.318512, .643542, -.091396, .26]]; for (const [key, id, mat, x, z, xx, xz, h] of cases) {
const row = new Float32Array(28); row[0] = xx; row[2] = xz; row[5] = h; row[12] = x; row[14] = z; row[20] = mat; row[21] = id; const data = new Float32Array(3 * 28), bounds = Float32Array.from({ length: 15 }, (_, i) => i);
for (let i = 0; i < 3; i++) data.set(row, i * 28); data[21] = 999; data[56 + 12] += .05; const geom = {}, out = part.fit(key, data, bounds, geom); assert.equal(out.count, 2); assert.equal(out.geometry, geom);
assert.deepEqual([...out.data], [...data.slice(0, 28), ...data.slice(56)]); assert.deepEqual([...out.spatial], [...bounds.slice(0, 5), ...bounds.slice(10)]); assert.equal(part.fit(key, out.data, out.spatial, geom), null); }
assert.equal(part.handles('030-south-photo-facade-box'), false); });
test('the Arts brushwork has eight separated character cells on the south lintel', () => { const rows = []; part.emit({ add: (key, g, m, c, meta) => rows.push({ key, v: g.v, m, meta }) });
const arts = rows.find(r => r.key.startsWith('red6-')); assert.equal(arts.meta[1], 113); assert.ok(Math.abs(arts.m[13] - 3.48) < .001 && arts.m[10] > .99); const counts = Array(8).fill(0);
for (let i = 0; i < arts.v.length; i += 8) { const x = arts.v[i], y = arts.v[i + 1]; assert.ok(arts.v[i + 5] > .99 && Math.abs(y) < .35); counts[Math.max(0, Math.min(7, Math.floor((x / 5.095 + .5 - .045) / .1135)))]++; }
assert.ok(counts.every(n => n >= 30)); });
test('the small house number is to the left and above the institutional plate, with two separate ink lines per plate', () => { const boxes = {}, inks = {};
part.emit({ add: (key, g, m, c, meta) => { if (meta[1] !== 24) return; const [, name, type] = key.split('-'); (type === 'brass' ? boxes : inks)[name] = { v: g.v, m }; } }); const left = boxes.address, right = boxes.foundation;
assert.ok(left.m[12] < right.m[12] && left.m[13] > right.m[13]); assert.ok(Math.hypot(left.m[0], left.m[2]) < .55 * Math.hypot(right.m[0], right.m[2])); for (const name of ['address', 'foundation']) {
const { v, m } = inks[name], board = boxes[name].m, front = (m[12] - board[12]) * m[8] + (m[14] - board[14]) * m[10]; assert.ok(front > Math.hypot(board[8], board[10]) * .5 && front < .02); let lo = 0, hi = 0;
for (let i = 0; i < v.length; i += 8) { assert.ok(v[i + 5] > .99 && Math.abs(v[i + 1]) < board[5] / 2 && Math.abs(v[i + 1]) > .002); if (v[i + 1] > 0) hi++; else lo++; }
assert.ok(lo > 12 && hi > 12); } }); }
// === cai-portrait-finish ===
{ const env = H.createContext(); H.loadScripts(env, ['data', 'math', 'geometry', 'visibility', 'cai-portrait-surface', 'm2b-monuments-pavilion']);
const Y = env.YY, finish = Y.CaiPortraitFinish, parts = new Map(), bronze = 'cai1104-registered-bronze'; finish.emit({ add(key, g, m, color, meta) { assert(!parts.has(key)); parts.set(key, { g, m, meta }); } });
const near = (a, b, e = .00001) => assert(Math.abs(a - b) < e, a + ' vs ' + b);
const limits = (g, axis) => { let lo = Infinity, hi = -Infinity; for (let i = axis; i < g.v.length; i += 8) { lo = Math.min(lo, g.v[i]); hi = Math.max(hi, g.v[i]); } return [lo, hi]; };
const record = (id = 1104, scale = [1, 1, 1], mat = 37) => new Float32Array([...Y.M.transform([-211.7673, .10, -151.562], scale), .26, .29, .25, 1, mat, id, 0, 0, 0, 0, 1, 1]);
test('the two marble courses, neck, black paving and gilding share the monument datum and pick owner', () => {
const base = parts.get('cai1104-polished-black-plinth'), stone = parts.get('cai1104-marble-pedestal'), gold = parts.get('cai1104-xu-deheng-gilding'); assert.equal(parts.size, 3); for (const { g, m, meta } of parts.values()) {
assert.equal(meta[1], 1104); near(m[13], .10); near(m[12], -211.76732, .00003); near(m[14], -151.56206, .00003); assert(g.v.every(Number.isFinite));
for (let i = 0; i < g.v.length; i += 24) { const p = g.v.slice(i, i + 3), a = g.v.slice(i + 8, i + 11), b = g.v.slice(i + 16, i + 19); assert(Math.hypot(...Y.M.cross(Y.M.sub(a, p), Y.M.sub(b, p))) > 1e-10); } }
near(limits(base.g, 1)[0], 0); near(limits(base.g, 0)[1] - limits(base.g, 0)[0], 2.54); near(limits(base.g, 1)[1], limits(stone.g, 1)[0]); near(limits(stone.g, 1)[1] - .32, 2.20);
near(limits(stone.g, 2)[1], limits(gold.g, 2)[0]); near(limits(gold.g, 2)[1], .4024); const ink = Array.from({ length: gold.g.v.length / 8 }, (_, j) => gold.g.v[j * 8 + 1]);
for (const [lo, hi] of [[1.592, 1.65], [1.76, 1.86], [1.89, 2.12]]) assert(ink.some(y => y > lo && y < hi), 'all three gilded rows'); });
test('removing the stock label and cuboid preserves neighboring rows, bounds and new furniture', () => { for (const [key, scale, mat] of [['box', [2.7, 2.4, 2.4], 10], ['plane', [2.1, .52, 1], 8]]) {
const rows = [record(198, scale, mat), record(1104, [.20, .1, .35], mat), record(1104, scale, mat), record(1105, scale, mat)];
const data = new Float32Array(rows.flatMap(a => Array.from(a))), bounds = Float32Array.from({ length: 20 }, (_, i) => 12 + i), geometry = Y.Geo.box(); const fixed = finish.fit(key, data, bounds, geometry);
assert.equal(fixed.geometry, geometry); assert.equal(fixed.count, 3); assert.equal(fixed.data.length, 84); assert.deepEqual(Array.from(fixed.data), [...rows[0], ...rows[1], ...rows[3]]);
assert.deepEqual(Array.from(fixed.spatial), [...bounds.slice(0, 10), ...bounds.slice(15)]); assert.equal(finish.fit(key, fixed.data, fixed.spatial, geometry), null); } });
test('the new cast keeps its photo-registered asymmetric face, collar, sleeves and lower casting edge', () => {
const input = record(1104, [.999772, 1, 1.0162003]), f = finish.fit(bronze, input, new Float32Array(5), Y.Geo.box()), g = f.geometry, v = g.v;
assert.equal(v.length / 24, 32000); assert.equal(f.count, 1); assert.equal(f.data[21], 1104); assert.equal(f.data[20], 37); near(limits(g, 0)[1] - limits(g, 0)[0], 1.20); near(limits(g, 1)[1], 1.16); near(limits(g, 1)[0], 0);
near(f.data[13], .10 + .32 + 2.20); near(f.data[0], 1); near(f.data[10], 1); near(f.data[12], input[12]); near(f.data[14], input[14]); assert.equal(finish.fit(bronze, f.data, f.spatial, g), null); const depth = (x, y) => {
let z = -Infinity; for (let i = 0; i < v.length; i += 24) { const dx = x - v[i], dy = y - v[i + 1], sx = v[i + 8] - v[i], sy = v[i + 9] - v[i + 1], tx = v[i + 16] - v[i], ty = v[i + 17] - v[i + 1], det = sx * ty - tx * sy;
if (Math.abs(det) < 1e-9) continue; const a = (dx * ty - dy * tx) / det, b = (sx * dy - sy * dx) / det; if (a >= 0 && b >= 0 && a + b <= 1) z = Math.max(z, v[i + 2] + a * (v[i + 10] - v[i + 2]) + b * (v[i + 18] - v[i + 2])); }
return z; }; for (const [x, y, z] of [[0, .90, .23145], [-.075, .95, .21574], [.075, .95, .19711], [.026, .59, .15155], [-.07, .61, .15810], [-.34, .36, .18700], [.43, .27, .09475], [-.20, .123, .34519]]) near(depth(x, y), z, .00008); });
test('the native untextured surface repacks losslessly within the standard upload bounds', () => { const v = Y.CaiPortraitSurface.geometry().v, raw = Buffer.from(v.buffer, v.byteOffset, v.byteLength), unique = new Set();
for (let i = 0; i < v.length; i += 8) { near(Math.hypot(v[i + 3], v[i + 4], v[i + 5]), 1, .000001); assert.equal(v[i + 6], 0); assert.equal(v[i + 7], 0); unique.add(raw.toString('hex', i * 4, i * 4 + 32)); }
assert.equal(unique.size, 20740); assert.equal(unique.size * 32, 663680); assert.equal(v.length / 8 * 2, 192000);
assert.equal(crypto.createHash('sha256').update(raw).digest('hex'), '6b2ec043935471d6438975e45665e4c959a29fabcdc09ea5bbf718347a7a988e'); }); }
// === changchun-dining-signs ===
{ const ctx = H.createContext(); H.loadScripts(ctx, ['math', 'geometry', 'm2c1-runtime-site', 'm2b-signs-inscriptions']); const Y = ctx.YY, part = Y.ChangchunDiningSigns, xyz = Y.ChangchunDiningWest.coordinate;
const source = (specs, mat) => { const rows = [], bounds = [];
for (const [u, v, owner = 854] of specs) { const [x, y, z] = xyz(u, v === -.85 ? 4.50 : 5.45, v); rows.push(...Y.M.transform([x, y, z]), .9, .8, .7, 1, mat, owner, 0, 0, .125, .125, .25, .25); bounds.push(x + .1, y, z - .1, 2, 1); }
return [Float32Array.from(rows), Float32Array.from(bounds), {}]; };
test('all six photographed faces move to the lip and retain UVs, source rows and bounds', () => { const specs = [40.4, 33.3, 26.2].flatMap(u => [[u, -.82], [u, -.85]]).concat([[33.3, -.85, 853], [40.4, 0]]);
const [rows, spatial, geometry] = source(specs, 8), res = part.fit('854-detail-plane', rows, spatial, geometry); assert.equal(res.count, 8); assert.equal(res.geometry, geometry); for (let i = 0; i < specs.length; i++) {
const row = Array.from(rows.subarray(i * 28, i * 28 + 28)), next = Array.from(res.data.subarray(i * 28, i * 28 + 28)); for (let k = 0; k < 28; k++) if (k !== 12 && k !== 14) assert.equal(next[k], row[k]);
for (const [dim, k] of [[0, 12], [2, 14]]) { const expected = i < 6 ? xyz(specs[i][0], 0, -2.44)[dim] : row[k];
assert(Math.abs(next[k] - expected) < .0001); assert(Math.abs((res.spatial[i * 5 + dim] - spatial[i * 5 + dim]) - (next[k] - row[k])) < .0001); } }
assert.equal(part.fit('854-detail-plane', res.data, res.spatial, geometry), null); });
test('only the old three central rods are replaced; canopy steel and other owners are retained', () => {
const input = source([[19.5, .12], [26.2, -1.05], [33.3, -1.05], [40.4, -1.05], [40.4, -1.05, 853]], 9), res = part.fit('854-detail-cyl8_1', ...input);
assert.equal(res.count, 2); assert.deepEqual(Array.from(res.data), [...input[0].subarray(0, 28), ...input[0].subarray(112)]); assert.equal(part.fit('854-detail-cyl8_1', res.data, res.spatial, res.geometry), null); });
test('three open frames stand on the existing canopy and terminate behind their original letter faces', () => { const emitted = []; part.emit({ add(...a) { emitted.push(a); } }); assert.equal(emitted.length, 1);
const [key, g, , , meta] = emitted[0]; assert.equal(key, 'changchun854-east-name-frames'); assert.equal(meta[1], 854); const o = xyz(0, 0, 0), v = xyz(0, 0, 1), u = xyz(1, 0, 0), points = [];
for (let i = 0; i < g.v.length; i += 8) { const x = g.v[i] - o[0], z = g.v[i + 2] - o[2]; points.push([x * (u[0] - o[0]) + z * (u[2] - o[2]), g.v[i + 1], x * (v[0] - o[0]) + z * (v[2] - o[2])]); }
for (const mid of [40.4, 33.3, 26.2]) { const vs = points.filter(p => Math.abs(p[0] - mid) < 1); assert(vs.length >= 300); assert(vs.every(p => p[2] >= -2.440001 && p[2] < -.99)); assert(vs.some(p => p[1] < 4.30) && vs.some(p => p[1] > 6.09)); }
}); }
// === chengze-facade-letters ===
{ const scope = H.createContext(); H.loadScripts(scope, ['math', 'geometry', 'footprints', 'm2c1-runtime-signs', 'data']); const { YY } = scope, rows = [];
YY.ChengzeFacadeLetters.emit({ add(key, geometry, matrix, colour, meta) { rows.push({ key, geometry, matrix, colour, meta }); } });
test('both photograph-traced inscriptions read towards the west on the brick over the respective outside window', () => { assert.deepEqual(rows.map(r => r.meta[1]), [981, 983]); for (const r of rows) {
const owner = r.meta[1], tencent = owner === 981, ring = YY.CAMPUS.features.find(f => f.properties.pickId === owner).geometry.coordinates[0];
const a = ring[0], b = ring[tencent ? 1 : 2], len = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / len, uz = (b[1] - a[1]) / len, m = r.matrix; assert.ok(m[0] * ux + m[2] * uz < -.999 && m[8] * uz - m[10] * ux > .999);
const stations = [], heights = [], offsets = [];
for (let i = 0; i < r.geometry.v.length; i += 8) { const [x, y, z] = r.geometry.v.slice(i, i + 3), east = m[12] + m[0] * x + m[8] * z - a[0], south = m[14] + m[2] * x + m[10] * z - a[1]; stations.push(east * ux + south * uz); heights.push(m[13] + y); offsets.push(east * uz - south * ux); }
assert.ok(stations.length > 300 && Math.min(...stations) > (tencent ? 1 : 33.7) && Math.max(...stations) < (tencent ? 3.8 : 36.5));
assert.ok(Math.min(...heights) > (tencent ? 9.815 : 11.055) && Math.max(...heights) < (tencent ? 11.045 : 12.024)); const masonry = tencent ? 0 : .065;
assert.ok(Math.abs(Math.min(...offsets) - masonry - .002) < .0001 && Math.abs(Math.max(...offsets) - masonry - .038) < .0001); assert.equal(r.meta[0], 29); } }); }
// === daya-hall-inscriptions ===
{ const ctx = H.createContext(); H.loadScripts(ctx, ['math', 'geometry', 'footprints', 'visibility', 'm2b-signs-inscriptions']); const Y = ctx.YY, DH = Y.DayaHallInscriptions, yaw = Math.PI - Math.atan2(.244, 59.775);
const row = (scale, mat, id = 55, uv = [0, 0, 1, 1]) => [...Y.M.transform([-355.556, 5.46, -110.55], scale, yaw), .8, .8, .8, 1, mat, id, 0, 0, ...uv]; const build = rows => new Float32Array(rows.flat());
test('only Daya’s gilt dashes and old three-character texture are replaced', () => {
const geometry = Y.Geo.box(), k = '016-daya-signs-box', src = build([row([2.7, .64, .10], 6), row([.35, 3, .08], 6), row([.105, .055, .025], 9), row([.105, .055, .025], 9, 54), row([.18, .055, .025], 9)]);
const before = src.slice(), sp = Y.Visibility.prepare(src, geometry), fit = DH.fit(k, src, sp, geometry); assert.equal(fit.count, 4); assert.deepEqual(src, before);
assert(Math.abs(Math.hypot(fit.data[0], fit.data[2]) - 2.06) < .00001 && Math.abs(fit.data[5] - .79) < .00001 && Math.abs(Math.hypot(fit.data[28], fit.data[30]) - .45) < .00001);
assert.deepEqual(fit.spatial, Y.Visibility.prepare(fit.data, geometry)); assert.deepEqual(fit.data.slice(56), src.slice(84));
assert.equal(DH.fit(k, fit.data, fit.spatial, geometry), null); assert.equal(DH.fit('box', src, sp, geometry), null);
const planes = build([row([3, .758, 1], 8, 55, [0, .78125, .125, .03125]), row([3, .758, 1], 8, 55, [0, .5, .125, .03125])]); const pg = Y.Geo.plane(), pf = DH.fit('016-daya-signs-plane', planes, Y.Visibility.prepare(planes, pg), pg);
assert.equal(pf.count, 1); assert.deepEqual(pf.data, planes.slice(28)); });
test('individual gilt forms lie within the north-facing black board boundaries', () => { const items = []; DH.emit({ add(...args) { items.push(args); } }); assert.equal(items.length, 1);
const [, g, m, , meta] = items[0]; assert.equal(meta[1], 55); assert(m[10] < -.999 && m[0] < -.999); const vs = [[], [], []]; for (let i = 0; i < g.v.length; i += 8) { const [x, y, z] = g.v.slice(i, i + 3); assert(g.v[i + 5] > .9999);
const board = x < -1.6 ? 0 : x > 1.6 ? 2 : 1; if (board === 1) assert(Math.abs(x) < 1.03 && Math.abs(y - 4.49) < .395 && z > .24); else assert(Math.abs(Math.abs(x) - 1.94) < .225 && Math.abs(y - 2.41) < 1.5 && z > .19);
vs[board].push([x, y]); }
const occupied = (values, key, tol) => { const spans = []; for (let i = 0; i < values.length; i += 3) { const t = values.slice(i, i + 3).map(v => v[key]); spans.push([Math.min(...t), Math.max(...t)]); } spans.sort((a, b) => a[0] - b[0]); let right = -Infinity, count = 0; for (const [lo, hi] of spans) { if (lo > right + tol) count++; right = Math.max(right, hi); } return count; };
assert.equal(occupied(vs[1], 0, .05), 3); assert.equal(occupied(vs[0], 1, .018), 9); assert.equal(occupied(vs[2], 1, .018), 9); }); }
// === dormitory-number-discs ===
{ const ctx = H.createContext({ document: { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => {} }) }) } });
H.loadScripts(ctx, ['math', 'geometry', 'models', 'footprints', 'm2c2-bake-early', 'clusters/zone-01-legacy', 'clusters/zone-03-dorms-a', 'm2c1-runtime-signs']);
const Y = ctx.YY, features = H.readJSON('data/campus.json').features, rows = []; Y.DormitoryNumberDiscs.emit({ add(key, geo, m, color, meta) { rows.push({ key, geo, m, color, id: meta[1], material: meta[0] }); } });
const discs = rows.filter(r => r.key === 'dormitory-number-rim');
test('four discs face the photographed walls and stay with the correct wing owners', () => { assert.deepEqual(discs.map(r => r.id), [85, 131, 80, 80]);
for (const [i, [x, y, z, nx, nz, d]] of [[10.62, 4.98, 600.42, -.04, -1, .42], [-24.56, 5.55, 580.99, 1, -.04, .42], [-189.76, 5.38, 677.00, -1, .04, .54], [-132.62, 5.12, 674.48, 1, -.04, .54]].entries()) {
const m = discs[i].m; assert(Math.hypot(m[12] - x, m[13] - y, m[14] - z) < .015); assert(Math.abs(m[5] - d) < .001 && m[8] * nx + m[10] * nz > .99 * d); }
for (const key of new Set(rows.map(r => r.key))) { const members = rows.filter(r => r.key === key); assert(members.every(r => r.geo === members[0].geo), key + ' shares its immutable mesh'); } });
test('the numeral fronts are solid, outward-facing and keep the counters of 30 and 38 open', () => {
const inside = (x, y, g) => { for (let i = 0; i < g.v.length; i += 24) { const a = g.v.slice(i, i + 2), b = g.v.slice(i + 8, i + 10), c = g.v.slice(i + 16, i + 18), cross = (p, q) => (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]); if (Math.min(cross(a, b), cross(b, c), cross(c, a)) >= -1e-8) return true; } return false; };
for (const r of rows.filter(r => /number-\d+$/.test(r.key))) { const v = r.geo.v; assert(v.length > 0 && v.every(Number.isFinite));
for (let i = 0; i < v.length; i += 8) { assert(v[i + 5] > .999 && Math.hypot(v[i], v[i + 1]) < .44 && v[i + 2] > .051 && v[i + 2] < .058); }
assert(inside(-.188, .23, r.geo)); if (r.key.endsWith('30')) { assert(!inside(.188, 0, r.geo)); assert(inside(.05, 0, r.geo)); }
if (r.key.endsWith('38')) { assert(!inside(.188, .12, r.geo) && !inside(.188, -.115, r.geo)); assert(inside(.188, 0, r.geo)); } } });
test('each disc bears directly against opaque facade geometry across its diameter', () => { const walls = [...rows.filter(r => r.key === 'dormitory38-number-pier')];
const builder = new Y.Builder({ add(key, g, m, c, p) { if (key.endsWith('-box') && [18, 24].includes(p[0])) walls.push({ id: p[1], m }); } });
for (const f of features.filter(f => discs.some(r => r.id === f.properties.pickId))) Y.Architecture30.render(builder, f, () => {}); const inverse = walls.map(w => ({ id: w.id, m: Y.M.inverse(w.m) })); for (const disc of discs) {
const near = inverse.filter(w => w.id === disc.id); const supported = (x, y, depth) => { const point = Y.M.apply(disc.m, [x, y, depth, 1]); return near.some(w => Y.M.apply(w.m, point).slice(0, 3).every(q => Math.abs(q) <= .5001)); };
for (const [x, y] of [[0, 0], [-.45, 0], [.45, 0], [0, -.45], [0, .45]]) { assert(supported(x, y, -.023), 'unbacked ' + disc.id + ' at ' + [x, y]); assert(!supported(x, y, .09), 'occluded ' + disc.id + ' at ' + [x, y]); } } }); }
// === faculty-canteen-signs ===
{ const ctx = H.createContext(); H.loadScripts(ctx, ['math', 'geometry', 'm2b-signs-inscriptions']); const { M, Geo: G, FacultyCanteenSigns: S } = ctx.YY, parts = [];
S.emit({ add: (key, g, m, colour, meta) => parts.push({ key, g, m, colour, meta }) }); const close = (a, b) => assert.ok(Math.abs(a - b) < .0001, `${a} differs from ${b}`);
const extent = (g, axis) => { const values = g.v.filter((_, i) => i % 8 === axis); return [Math.min(...values), Math.max(...values)]; };
test('the Faculty House English runs down the left of the eight photo-traced characters on the west wall', () => {
const item = parts.find(p => p.key === 'faculty405-west-english'), rightSideOfEnglish = extent(item.g, 0)[1], ys = extent(item.g, 1), ds = extent(item.g, 2);
assert.ok(rightSideOfEnglish < -.25); close(ys[0], 4.24 - 4.33 / 2); close(ys[1], 4.24 + 4.33 / 2); close(ds[0], .297); close(ds[1], .34); assert.ok(item.m[8] < -.999); close(item.m[12], 199.55); close(item.m[14], -102);
const cn = parts.find(p => p.key === 'faculty405-west-chinese'); assert.ok(rightSideOfEnglish < extent(cn.g, 0)[0]); assert.deepEqual(extent(cn.g, 1), ys); assert.equal(cn.g.v.some((v, i) => i % 8 === 5 && v > .999), true); });
test('Shaoyuan five-letter fascia faces east from the protruding short bay south of the hotel screen', () => { const item = parts.find(p => p.key === 'shaoyuan125-restaurant-silver-name'), r = item.m;
close(r[12], (-319.103 - 318.701) / 2); close(r[14], (318.514 + 326.863) / 2); assert.ok(r[8] > .998 && r[10] < 0 && r[14] - 297.53 > 24);
const inv = M.inverse(r), panels = parts.filter(p => p.key === 'shaoyuan125-restaurant-joinery').map(p => ({ ...p, local: M.multiply(inv, p.m) }));
const back = panels.find(p => p.colour === '#423037').local, [left, right] = extent(item.g, 0), [bottom, top] = extent(item.g, 1), [d, f] = extent(item.g, 2);
assert.ok(left > back[12] - back[0] / 2 && right < back[12] + back[0] / 2 && bottom > back[13] - back[5] / 2 && top < back[13] + back[5] / 2);
close(d - (back[14] + back[10] / 2), .002); assert.ok(f > d && panels.filter(p => p.colour === '#764e46').every(p => p.local[13] > top)); assert.equal(panels.filter(p => p.meta[0] === 28).length, 4); });
test('only the generic windows on the restaurant entrance bay are removed and neighboring row bounds stay paired', () => { const face = parts.find(p => p.key === 'shaoyuan125-restaurant-silver-name').m;
const row = (u, y, n, s, id = 125, mat = 29) => [...M.multiply(face, M.transform([u, y, n], s)), 1, 1, 1, 1, mat, id, 0, 0, 0, 0, 1, 1];
const removed = row(0, 2.502, .15, [4.7, 2.25, .03], 125, 28), a = row(4.2, 2.502, .15, [4.7, 2.25, .03], 125, 28), b = row(0, 2.502, .15, [4.7, 2.25, .03], 124, 28), c = row(0, 2.502, .33, [4.7, 2.25, .03], 125, 28), d = row(0, 2.502, .15, [.10, 2.25, .06]);
const r = new Float32Array([a, removed, b, c, d].flat()), sp = Float32Array.from({ length: 25 }, (_, i) => i), fit = S.fit('box', r, sp, G.box());
assert.equal(fit.count, 4); assert.deepEqual([...fit.data], Array.from(new Float32Array([...a, ...b, ...c, ...d])));
assert.deepEqual([...fit.spatial], [...sp.slice(0, 5), ...sp.slice(10)]); assert.equal(S.fit('box', fit.data, fit.spatial, G.box()), null); });
test('the eight Faculty House atlas cells are replaced without disturbing any other lettering', () => { const row = (u, v, owner) => [...M.transform([199.22, 4, -101.9934]), 1, 1, 1, 1, 8, owner, 0, 0, u, v, .125, .03125];
const legacy = Array.from({ length: 8 }, (_, j) => row(((j + 4) % 8) * .125, j < 4 ? .375 : .34375, 405)), other = row(.25, .375, 405), neighbour = row(.5, .375, 406);
const rows = new Float32Array([...legacy, other, neighbour].flat()), result = S.fit('plane', rows, new Float32Array(10 * 5), G.plane());
assert.equal(result.count, 2); assert.deepEqual([...result.data], [...new Float32Array([...other, ...neighbour])]); assert.equal(S.fit('plane', result.data, result.spatial, G.plane()), null); }); }
// === garden-court-inscriptions ===
{ const ctx = H.createContext(); H.loadScripts(ctx, ['math', 'geometry', 'visibility', 'm2b-signs-inscriptions']); const Y = ctx.YY, signs = Y.GardenCourtInscriptions, parts = new Map();
signs.emit({ add: (key, g, m, c, p) => parts.set(key, { g, m, c, p }) }); const makeRow = (x, y, z, id, material) => { const row = new Float32Array(28); row.set(Y.M.transform([x, y, z])); row[20] = material; row[21] = id; return row; };
test('only the two registered printed atlas faces give way to their photographed names', () => { const shape = Y.Geo.plane(); for (const [key, x, z, id] of [['plane', -18.96278, -357.68317, 23], ['v30-plane', -18.33580, -526.18347, 355]]) {
const data = Float32Array.from([makeRow(x, 3.8, z, id, 8), makeRow(x, 3.8, z, 7, 8), makeRow(x + .03, 3.8, z, id, 8), makeRow(x, 3.8, z, id, 6)].flatMap(r => [...r]));
const bounds = Y.Visibility.prepare(data, shape), fit = signs.fit(key, data, bounds, shape);
assert.equal(fit.geometry, shape); assert.equal(fit.count, 3); assert.deepEqual(fit.data, data.slice(28)); assert.deepEqual(fit.spatial, bounds.slice(5)); assert.equal(signs.fit(key, fit.data, fit.spatial, shape), null); } });
test('Zhifuxuan keeps the transom contact as the wide generic backing is resized to the photographed board', () => { const geo = Y.Geo.box(), rows = makeRow(-18.348684, 3.74, -526.27759, 355, 6);
rows.set(Y.M.transform([-18.348684, 3.74, -526.27759], [1.7, .44, .18], .13605)); const fit = signs.fit('v30-langrun355-sign-backing', rows, Y.Visibility.prepare(rows, geo), geo);
assert.ok(Math.abs(Math.hypot(fit.data[0], fit.data[2]) - 1.29) < .0001 && Math.abs(fit.data[5] - .574) < .0001);
assert.deepEqual(fit.data.slice(8, 16), rows.slice(8, 16)); assert.equal(signs.fit('v30-langrun355-sign-backing', fit.data, fit.spatial, geo), null);
const board = parts.get('zhifu355-hall-board').m, reach = Math.hypot(board[12] - rows[12], board[14] - rows[14]); assert.ok(reach < .0951 && reach > .086 && Math.abs(board[13] - rows[13]) < .001); });
test('courtyard-facing gold contours retain islands, inter-character space, and the Huai Xin signature and seal', () => {
for (const [prefix, id, width, separators] of [['huaixin23-gate', 23, 3.7, [.36, .62, .797]], ['zhifu355-hall', 355, 1.29, [.35, .637]]]) { const sign = parts.get(prefix + '-inscription'), front = []; assert.equal(sign.p[1], id);
for (let j = 0; j < sign.g.v.length; j += 8) if (sign.g.v[j + 5] > .99) front.push(sign.g.v[j] / width + .5); assert.ok(front.length > 650); for (const gap of separators) assert.ok(front.every(u => Math.abs(u - gap) > .005));
const limits = [0, ...separators, 1]; for (let i = 1; i < limits.length; i++) assert.ok(front.some(u => u > limits[i - 1] && u < limits[i])); const rim = parts.get(prefix + '-gilded-frame').g.v;
for (let j = 0; j < rim.length; j += 8) assert.ok(rim[j + 5] > .99); }
const seal = parts.get('huaixin23-gate-signature-seal'); assert.equal(seal.p[1], 23); for (let i = 0; i < seal.g.v.length; i += 8) { assert.ok(seal.g.v[i] > 1.1 && seal.g.v[i + 1] < -.10); }
assert.ok(parts.get('huaixin23-gate-board').m[13] + parts.get('huaixin23-gate-board').m[5] / 2 > 4.14); }); }
// === heritage-signs ===
{ const ctx = H.createContext(); H.loadScripts(ctx, ['math', 'geometry', 'visibility', 'm2b-signs-inscriptions']); const model = ctx.YY.HeritageSigns;
test('the correction removes only the two known title planes and preserves neighbouring atlas records', () => {
for (const [key, id, x, y, z] of [['v30-plane', 1, 30.255161, 23.639078, 152.5], ['plane', 760, 125.591003, 6.02, 734.354004]]) { const rows = new Float32Array(84), bounds = new Float32Array(15).map((_, i) => i), g = {};
for (let i = 0; i < 3; i++) { const j = i * 28; rows.set([x, y, z, 1], j + 12); rows[j + 20] = 8; rows[j + 21] = id; }
rows[12] += .35; rows[77] = id + 1; const result = model.fit(key, rows, bounds, g); assert.equal(result.count, 2); assert.equal(result.geometry, g);
assert.deepEqual(result.data, Float32Array.from([...rows.subarray(0, 28), ...rows.subarray(56)])); assert.deepEqual(result.spatial, Float32Array.from([...bounds.subarray(0, 5), ...bounds.subarray(10)])); } });
test('the library and south titles have solid relief, outward faces and stable campus axes', () => { const groups = new Map(); model.emit({ add(k, g, m, c, meta) { groups.set(k, { v: g.v, m, meta }); } }); assert.equal(groups.size, 6);
for (const key of ['library-east-cast-calligraphy', 'south-gate-gilt-calligraphy']) { const { v, m, meta } = groups.get(key), library = meta[1] === 1;
assert.equal(meta[0], 9); assert.ok(v.length > 12000 && v.length % 24 === 0 && v.every(Number.isFinite)); assert.ok(Math.abs((library ? m[8] : m[10]) - 1) < 1e-7); let maxArea = 0, count = 0, min = Infinity, max = -Infinity;
for (let i = 0; i < v.length; i += 24) { min = Math.min(min, v[i], v[i + 8], v[i + 16]); max = Math.max(max, v[i], v[i + 8], v[i + 16]); if (v[i + 2] !== v[i + 10] || v[i + 2] !== v[i + 18]) continue;
const area = (v[i + 8] - v[i]) * (v[i + 17] - v[i + 1]) - (v[i + 16] - v[i]) * (v[i + 9] - v[i + 1]); assert.ok(area >= -1e-8); maxArea = Math.max(maxArea, area); count++; }
assert.ok(count > 500 && maxArea > .0001 && (library ? max - min > 4.9 && max - min < 5.4 : max - min > 4.0 && max - min < 4.8)); }
assert.ok(Math.max(...groups.get('library-east-bronze-plaque').v.filter((_, i) => i % 8 === 0)) < 3, 'the board fits one central bay'); });
test('the volunteer terrace tracing fits the original 2.40 m wood plate', () => { const row = new Float32Array(28); row[20] = 8; row[21] = 57; const fit = model.fit('history321-terrace-plaque-plane', row, new Float32Array(5), {});
assert.equal(fit.data[20], 29); assert.equal(fit.data[21], 57); assert.ok(fit.geometry.v instanceof Float32Array && fit.spatial.every(Number.isFinite));
const xs = fit.geometry.v.filter((_, i) => i % 8 === 0), ys = fit.geometry.v.filter((_, i) => i % 8 === 1);
assert.ok(Math.max(...xs) < 1.2 && Math.min(...xs) > -1.2 && Math.max(...ys) < .45 && Math.min(...ys) > -.45 && Math.abs(fit.data[12] + 327.14624) < .001); }); }
// === honghu-portal-plaques ===
{ const ctx = H.createContext(); H.loadScripts(ctx, ['math', 'geometry', 'm2b-signs-inscriptions']); const Y = ctx.YY, rows = []; Y.HonghuPortalPlaques.emit({ add(key, g, m, color, meta) { rows.push({ key, g, m, color, meta }); } });
const edge = rows.find(r => r.key.endsWith('edge')), faces = rows.filter(r => r.key.includes('-face-'));
const triangles = g => { const out = []; for (let i = 0; i < g.v.length; i += 24) out.push([0, 8, 16].map(j => g.v.slice(i + j, i + j + 3))); return out; }; const centres = [2.10, 1.745], width = .455, height = .335;
test('both thin bevelled rims bear on the photographed white pier and stop short of the hexagonal cutout', () => { assert(rows.every(r => r.meta[1] === 338 && r.meta[0] === 29)); assert.equal(edge.m[8], -1);
const cutoutLeft = (-362.19 - 360.32) / 2 - .4, depths = new Set();
for (const tri of triangles(edge.g)) for (const [x, y, z] of tri) { const p = Y.M.apply(edge.m, [x, y, z, 1]); assert(p[2] > -362.19 && p[2] < cutoutLeft); assert(centres.some(cy => Math.abs(y - cy) < .171)); assert(Math.abs(p[0] + 316.74 + z) < .00003); depths.add(z); }
assert.deepEqual([...depths].sort((a, b) => a - b), [0, .0064, .0085]); assert(edge.g.v.some((n, i) => i % 8 === 5 && n > .2 && n < .95), 'inclined rim catches light'); });
test('the photographs cover two complete metal faces in adjacent, non-overlapping shades', () => {
const area = [0, 0], sample = (x, y) => faces.filter(row => triangles(row.g).some(([a, b, c]) => { const side = (p, q) => (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]); return Math.min(side(a, b), side(b, c), side(c, a)) > 1e-10; }));
let vertexCount = 0; for (const row of faces) { const g = row.g; assert(g.v.length > 0 && g.v.every(Number.isFinite)); vertexCount += g.v.length / 8; for (const [a, b, c] of triangles(g)) {
for (const p of [a, b, c]) { assert(Math.abs(p[0]) <= width / 2 + .00001 && centres.some(y => Math.abs(y - p[1]) <= height / 2 + .00001) && p[2] === .0085); }
const signed = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); assert(signed > 0); area[a[1] > 1.92 ? 0 : 1] += signed / 2; } }
assert(vertexCount < 5000); for (const a of area) assert(Math.abs(a - width * height) < 1e-7); for (const cy of centres) {
for (const x of [-.187, -.113, .041, .193]) for (const y of [-.133, -.041, .021, .143]) assert.equal(sample(x, cy + y).length, 1);
const average = (x, y) => sample(x, cy + y)[0].color.slice(1, 3); assert(average(-.168, .066) > average(.17, .064), 'source shows the brighter reflection at the left'); }
assert(faces.length >= 6 && faces.length <= 10);
for (let i = 1; i < faces.length; i++) { const previous = Y.M.color(faces[i - 1].color), current = Y.M.color(faces[i].color); assert(current.every((v, k) => v > previous[k] && v - previous[k] < .023), 'subtle adjacent tones'); } }); }
// === international-studies-signs ===
{ const setup = () => { const c = H.createContext(); H.loadScripts(c, ['math', 'geometry', 'm2b-signs-inscriptions']); return c.YY; };
test('three SIS wings have registered west-facing titles and B has a separate north-facing bilingual name', () => {
const Y = setup(), parts = []; Y.InternationalStudiesSigns.emit({ add: (key, g, m, colour, meta) => parts.push({ key, g, m, meta }) }); assert.equal(parts.length, 8);
const targets = { chen: [-296.04, 116.2], valori: [-303.54, 141.55], 'sun-hung-kai': [-300.1, 218.42], school: [-302.7, 136.47] }; for (const [suffix, [x, z]] of Object.entries(targets)) {
const part = parts.find(p => p.key === 'sis-west-inscriptions-' + suffix); assert.equal(part.meta[1], 120);
const vertices = []; for (let i = 0; i < part.g.v.length; i += 8) vertices.push(Y.M.apply(part.m, [...part.g.v.slice(i, i + 3), 1])); for (const axis of [0, 1, 2]) assert.ok(vertices.every(p => Number.isFinite(p[axis])));
assert.ok(vertices.some(p => Math.hypot(p[0] - x, p[2] - z) < .48)); assert.ok(suffix === 'school' ? part.m[10] < -.99 : part.m[8] < -.99); } });
test('only the west A pier and the third window band beneath the B name lose generic assemblies', () => {
const Y = setup(), S = Y.InternationalStudiesSigns, row = (x, y, z, owner = 120, mat = 5) => { const v = new Float32Array(28); v.set(Y.M.transform([x, y, z])); v[20] = mat; v[21] = owner; return Array.from(v); };
const inputs = [row(-296.02, 2.48, 115.42), row(-303.47, 10.54, 143.47), row(-303.47, 6.58, 143.47), row(-303.47, 10.54, 143.47, 119), row(-303.36, 10.54, 148.09), row(-296.02, 2.48, 115.42, 120, 28)];
const rows = new Float32Array(inputs.flat()), bounds = Float32Array.from({ length: 30 }, (_, i) => i), geometry = Y.Geo.box(), out = S.fit('box', rows, bounds, geometry);
assert.equal(out.count, 4); assert.equal(out.geometry, geometry); assert.deepEqual(Array.from(out.data), inputs.slice(2).flat()); assert.deepEqual(Array.from(out.spatial), Array.from(bounds.slice(10)));
assert.deepEqual(Array.from(rows), inputs.flat()); assert.equal(S.fit('box', out.data, out.spatial, geometry), null); assert.equal(S.fit('plane', rows, bounds, geometry), null); });
test('the south stone facing leaves the central glazed entry open', () => { const Y = setup(); let stone, grout;
Y.InternationalStudiesSigns.emit({ add: (key, geometry) => { if (key.endsWith('south-stone')) stone = geometry; if (key.endsWith('south-grout')) grout = geometry; } }); for (const g of [stone, grout]) {
assert.ok(g); let spansLintel = false;
for (let i = 0; i < g.v.length; i += 24) { const xs = [g.v[i], g.v[i + 8], g.v[i + 16]], ys = [g.v[i + 1], g.v[i + 9], g.v[i + 17]]; if (Math.min(...xs) < 20 && Math.max(...xs) > 17) { assert.ok(Math.min(...ys) >= 7.77); spansLintel = true; } }
assert.ok(spansLintel); } }); }
// === jinguang-facade-letters ===
{ const context = H.createContext(); H.loadScripts(context, ['math', 'geometry', 'footprints', 'm2c1-runtime-signs']); const letters = context.YY.JinguangFacadeLetters, parts = {};
letters.emit({ add(key, geometry, transform, colour, parameters) { const points = []; for (let i = 0; i < geometry.v.length; i += 8) points.push(geometry.v.slice(i, i + 6)); parts[key.slice('jinguang16-'.length)] = { points, transform, colour, parameters }; } });
const range = (points, axis) => { const values = points.map(point => point[axis]); return [Math.min(...values), Math.max(...values)]; };
test('only the two original material-8 planes are retired, with spatial rows kept aligned', () => {
const placements = [[408.29041, 121.07188, 16, 8], [408.29041, 121.07188, 17, 8], [380, 132, 16, 8], [370.90839, 128.6198, 16, 29], [370.90839, 128.6198, 16, 8]];
const data = new Float32Array(placements.length * 28), spatial = Float32Array.from({ length: placements.length * 5 }, (_, i) => i + .25);
placements.forEach(([x, z, id, material], i) => { const row = data.subarray(28 * i, 28 * (i + 1)); row.fill(i + .5); row[12] = x; row[14] = z; row[20] = material; row[21] = id; });
assert.equal(letters.handles('plane'), true); assert.equal(letters.handles('box'), false); const geometry = {}, result = letters.fit('plane', data, spatial, geometry);
assert.equal(result.count, 3); assert.equal(result.geometry, geometry); assert.deepEqual(result.data, data.slice(28, 112)); assert.deepEqual(result.spatial, spatial.slice(5, 20));
assert.equal(letters.fit('plane', result.data, result.spatial, geometry), null); assert.equal(letters.fit('box', data, spatial, geometry), null); });
test('east relief is on the masonry, south of the first miniature-window frame', () => { const silver = parts.silver.points, returns = parts.returns.points, [left, right] = range(silver, 0), [bottom, top] = range(silver, 1);
assert.ok(left > .90 && 6.188 - .61 / 2 - right > .70 && bottom > 12 && top < 12.70 && silver.every(p => p[5] > .999));
const [back, face] = range(returns, 2); assert.ok(back > .0205 && face - back > .05 && silver.every(p => Math.abs(p[2] - face) < 1e-6));
const triangles = []; for (let i = 0; i < silver.length; i += 3) triangles.push(range(silver.slice(i, i + 3), 0));
const spans = []; for (const [min, max] of triangles.sort((a, b) => a[0] - b[0])) { const preceding = spans.at(-1); if (!preceding || min - preceding[1] > .015) spans.push([min, max]); else preceding[1] = Math.max(preceding[1], max); }
assert.equal(spans.length, 8); });
test('south fascia carries a separate roundel and two lines of open relief lettering', () => {
const metal = parts.bronze.points, enamel = parts.enamel.points, ink = parts.seal.points, lower = metal.filter(p => p[1] < 7), upper = metal.filter(p => p[1] >= 7);
assert.ok(lower.length && upper.length && range(upper, 1)[0] - range(lower, 1)[1] > .03);
for (const points of [metal, enamel, ink]) { const [bottom, top] = range(points, 1); assert.ok(bottom > 6.75 && top < 7.75 && range(points, 2)[0] > 2.70); }
assert.ok(range(metal, 0)[0] - range(enamel, 0)[1] > .23 && range(ink, 2)[0] > range(enamel, 2)[1] && range(lower, 0)[1] - range(lower, 0)[0] > 4); assert.equal(Object.keys(parts).length, 5);
for (const part of Object.values(parts)) { assert.deepEqual(Array.from(part.parameters), [29, 16, 0, 0]); assert.ok(part.points.every(p => p.every(Number.isFinite))); } }); }
// === jingyuan-library-signs ===
{ const ctx = H.createContext(); H.loadScripts(ctx, ['math', 'geometry', 'visibility', 'm2b-signs-inscriptions']); const parts = new Map();
ctx.YY.JingyuanLibrarySigns.emit({ add(key, geometry, matrix, tint, meta) { parts.set(key, { v: geometry.v, m: matrix, owner: meta[1] }); } });
const extent = (v, i) => { let lo = Infinity, hi = -Infinity; for (let j = i; j < v.length; j += 8) { lo = Math.min(lo, v[j]); hi = Math.max(hi, v[j]); } return [lo, hi]; };
test('the courtyard imprints lie outside their original pier plates and read from the road', () => { const r = 4.730007344283843, c = Math.cos(r), s = Math.sin(r);
for (const [base, art, x, y] of [['jingyuan-six-laboratory-brass', 'jingyuan-six-laboratory-bilingual', -1.43, 2.86], ['jingyuan-six-court-wood', 'jingyuan-six-name', 1.42, 2.66]]) {
const { m: board } = parts.get(base), { m, v, owner } = parts.get(art), z = (m[12] + 126.7305) * s + (m[14] - 126.4015) * c; assert.equal(owner, 170); assert.ok(Math.abs((m[12] + 126.7305) * c - (m[14] - 126.4015) * s - x) < .00002);
assert.ok(Math.abs(m[13] - y) < .00001 && z > .487 && (m[12] - board[12]) * s + (m[14] - board[14]) * c > .002); assert.ok(m[8] < -.99 && v.length >= 24 * 80); } });
test('library foundation stone occupies the first window bay east of the revolving door under the portico', () => {
const title = parts.get('ancient-library-foundation-title'), stone = parts.get('ancient-library-foundation-stone'), lintel = parts.get('ancient-library-lintel-inscription'); assert.equal(title.owner, 224); assert.equal(lintel.owner, 224);
assert.ok(Math.abs(title.m[12] - lintel.m[12] - 6.45) < .018 && title.m[13] < 1.1 && lintel.m[13] > 3.5 && title.m[10] > .99); const [xmin, xmax] = extent(title.v, 0);
assert.ok(xmax - xmin < 1.48 && xmax - xmin > .65 && lintel.v.length > 24 * 1200 && title.m[14] - stone.m[14] > .012); });
test('all ink faces wind towards the photographed exterior', () => { for (const [key, { v }] of parts) { if (!/(?:bilingual$|name$|carved-edge|cloud|inscription|title|lines)/.test(key)) continue;
for (let i = 0; i < v.length; i += 24) { const area = (v[i + 8] - v[i]) * (v[i + 17] - v[i + 1]) - (v[i + 16] - v[i]) * (v[i + 9] - v[i + 1]); assert.ok(Number.isFinite(area) && area >= -1e-6, key); } } });
test('the actual crown profile clears the lintel across the forecourt approach and preserves the attached rotating glass', () => {
const signs = ctx.YY.JingyuanLibrarySigns, source = (y, height, mat = 9) => { const a = new Float32Array(28); a[0] = 1; a[5] = height; a[10] = 1; a[13] = y; a[15] = 1; a[20] = mat; a[21] = 224; return a; };
const g = { v: [0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0] }, fit = (key, v) => signs.fit('064-revolving-' + key, v, new Float32Array(5), g).data;
const cap = fit('entrance-cyl36_1', source(3.22, .23)), top = cap[13] + cap[5], leaf = fit('entrance-064-revolving-clear-0', source(1.96, 2.67, 44)), transom = fit('entrance-box', source(3.78, .47, 5));
assert.ok(top < 2.83 && cap[13] - .58 > 2.04 && leaf[13] + leaf[5] / 2 > cap[13] - .03 && leaf[13] + leaf[5] / 2 < top && Math.abs(transom[13] + transom[5] / 2 - 3.466) < .001);
for (const distance of [6.5, 8.8, 10]) assert.ok(3.466 - (3.466 - 1.82) * 1.73 / distance - top > .19, 'the complete lower text row is visible from the front approach'); });
test('bronze lettering faces past the continuous stone course and transom mullions stop at its head rail', () => { const sign = parts.get('ancient-library-lintel-inscription'), r = Math.atan2(2.232, 57.204);
assert.ok((sign.m[12] + 82.065) * Math.sin(r) + (sign.m[14] - 41.549) * Math.cos(r) - 24.724 > .265 + .02); for (const [y, h] of [[2.12, 3], [2.22, 3.3]]) {
const rows = new Float32Array(28); rows[0] = .08; rows[5] = h; rows[10] = .18; rows[13] = y; rows[15] = 1; rows[20] = 6; rows[21] = 224;
const out = ctx.YY.JingyuanLibrarySigns.fit('064-revolving-entrance-box', rows, new Float32Array(5), { v: [0, 0, 0, 0, 1, 0, 0, 0] }).data;
assert.ok(Math.abs(out[13] - out[5] / 2 - (y - h / 2)) < .00001 && Math.abs(out[13] + out[5] / 2 - 3.411) < .00001); } }); }
// === langrun-court-plaques ===
test('Lee Jung Sen Building has its four gilt characters above the south entry and plates to either side', () => { const ctx = H.createContext(); H.loadScripts(ctx, ['math', 'geometry', 'm2c1-bake-late', 'm2b-signs-inscriptions']);
const Y = ctx.YY, meshes = new Map(); Y.LangrunCourtPlaques.emit({ add(key, g, m, color, meta) { assert.equal(meta[1], 374); meshes.set(key, { g, m }); } });
const back = meshes.get('langrun374-lee-entrance-plaque'), letters = meshes.get('langrun374-lee-entrance-gilding'), frame = Y.Langrun374Porch321.fit; assert.equal(meshes.size, 4); assert(back.m[10] > .98 && back.m[8] > .1);
const x = back.m[12] - frame.origin[0], z = back.m[14] - frame.origin[1]; assert(Math.abs(x * Math.cos(frame.rotation) - z * Math.sin(frame.rotation) - frame.openings.door[0]) < .0001);
assert(x * Math.sin(frame.rotation) + z * Math.cos(frame.rotation) > frame.body.centralFront + .29); const marked = [false, false, false, false];
for (let i = 0; i < letters.g.v.length; i += 8) { assert(letters.g.v[i + 5] > .99); if (letters.g.v[i + 2] > .005) marked[Math.floor((letters.g.v[i] / 1.40 + .5) * 4)] = true; }
assert.deepEqual(marked, [true, true, true, true]);
for (let i = 0; i < meshes.get('langrun374-lee-jamb-plates').g.v.length; i += 8) assert(Math.abs(meshes.get('langrun374-lee-jamb-plates').g.v[i]) > .9 && meshes.get('langrun374-lee-jamb-plates').g.v[i + 2] < 0); });
// === langrun-office-couplets ===
{ const ctx = H.createContext(); H.loadScripts(ctx, ['math', 'geometry', 'm2c1-runtime-signs']); const Y = ctx.YY, pieces = []; Y.LangrunOfficeCouplets.emit({ add: (key, g, m, col, props) => pieces.push({ key, g, m, col, props }) });
const get = suffix => pieces.filter(p => p.key.endsWith('-' + suffix));
test('the two couplets occupy the third court south-facing entrance posts', () => { const posts = get('columns'), boards = get('boards')[0], door = get('door')[0];
assert.equal(posts.length, 2); assert.ok(pieces.every(p => p.props[1] === 354) && boards.m[10] > .99 && boards.m[8] > .11);
for (const [i, x] of [-1.81, 1.81].entries()) { const pt = Y.M.apply(boards.m, [x, 0, 4.33, 1]); assert.ok(Math.hypot(pt[0] - posts[i].m[12], pt[2] - posts[i].m[14]) < .001 && posts[i].m[13] < 1.06 && posts[i].m[13] + posts[i].m[5] > 4.27); }
assert.equal(door.g.v[2], 4.325); });
test('each gilt inscription stays within its own board from the first to tenth character', () => { const ink = get('calligraphy')[0].g.v, front = Math.max(...get('boards')[0].g.v.filter((_, i) => i % 8 === 2));
for (const center of [-1.81, 1.81]) { const occupied = new Array(10).fill(false);
for (let i = 0; i < ink.length; i += 8) { const [x, y, z] = ink.slice(i, i + 3); if (x * center < 0) continue; assert.ok(Math.abs(x - center) < .141 && y > 1.06 && y < 4.27 && z > front && z < front + .003 && ink[i + 5] > .99); occupied[Math.floor((4.27 - y) / 3.21 * 10)] = true; }
assert.ok(occupied.every(Boolean)); } });
test('the office door and transom use facade glass and stay outside the water pass', () => {
const glazing = get('glazing'); assert.equal(glazing.length, 1); assert.equal(glazing[0].props[0], 5); assert.equal(glazing[0].g.v.length / 24, 10); assert.ok(pieces.every(p => p.props[0] !== 4)); }); }
// === li-portrait-finish ===
{ const ctx = H.createContext(); H.loadScripts(ctx, ['data', 'math', 'geometry', 'visibility', 'core/builder-kit']); const Y = ctx.YY, meshes = {};
Y.Architecture30 = { render() {} }; Y.Builder = class {}; Y.Heritage31 = { render() {} }; Y.Landscape42 = { elevation: () => 0 }; Y.Builder.prototype.liDazhao33 = function () {}; Y.Builder.prototype.geo = (key, make) => make();
Y.Builder.prototype.mesh = function (k, g, x, y, z, sx, sy, sz, col, mat) { const rows = new Float32Array(28); rows.set(Y.M.transform([x, y + .12, z], [sx, sy, sz])); rows.set(Y.M.color(col), 16); rows.set([1, mat, 1111], 19); meshes[k] = { g, rows }; };
H.loadScripts(ctx, ['m2b-stage1-details', 'm2b-monuments-pavilion']); new Y.Builder().liDazhao33(); const P = Y.LiPortraitFinish, emitted = {}; P.emit({ add: (key, g, m, col, meta) => { emitted[key] = { g, m, col, meta }; } });
const extent = (v, m) => { const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < v.length; i += 8) { const p = Y.M.apply(m, [v[i], v[i + 1], v[i + 2], 1]); for (let j = 0; j < 3; j++) { lo[j] = Math.min(lo[j], p[j]); hi[j] = Math.max(hi[j], p[j]); } } return { lo, hi }; };
const close = (a, b) => assert(Math.abs(a - b) < .00001, `${a} vs ${b}`);
const box = (h, y, id) => { const row = new Float32Array(28); row.set(Y.M.transform([0, y + (id === 1111 ? .12 : 0), 0], [1, h, 1])); row[20] = 10; row[21] = id; return row; };
test('the photographed shoulder tips and crown meet published 1.20 by 1.16 m bronze dimensions', () => { let minY = Infinity, maxY = -Infinity, width = 0, old = 0, now = 0; for (const [key, { rows, g }] of Object.entries(meshes)) {
assert(P.handles(key)); const result = P.fit(key, rows, Y.Visibility.prepare(rows, g), g);
assert(result); assert.equal(result.count, 1); assert.equal(result.data[21], 1111); assert.equal(P.fit(key, result.data, result.spatial, result.geometry), null);
const b = extent(result.geometry.v, result.data); minY = Math.min(minY, b.lo[1]); maxY = Math.max(maxY, b.hi[1]); width = Math.max(width, b.hi[0] - b.lo[0]);
old += g.v.length / 24; now += result.geometry.v.length / 24; assert(result.geometry.v.every(Number.isFinite)); }
close(minY, 2.519); close(maxY - minY, 1.16); close(width, 1.20); assert(now + Object.values(emitted).reduce((n, t) => n + t.g.v.length / 24, 0) < old); });
test('only the four existing Li pedestal rows are considered and its measured seat starts above the terrace', () => {
const g = Y.Geo.box(), keep = box(1.4, 1.07, 1112), rows = Float32Array.from([...keep, ...box(.2, .10, 1111), ...box(.18, .29, 1111), ...box(1.4, 1.07, 1111), ...box(.14, 1.83, 1111)]);
const bounds = Y.Visibility.prepare(rows, g), fit = P.fit('box', rows, bounds, g); assert.deepEqual(fit.data.slice(0, 56), rows.slice(0, 56)); assert.deepEqual(fit.spatial.slice(0, 10), bounds.slice(0, 10));
const foot = extent(g.v, fit.data.subarray(56)), top = extent(g.v, fit.data.subarray(112)), tread = extent(g.v, fit.data.subarray(28)); close(tread.hi[1] - foot.lo[1], .001); close(foot.lo[1], .319); close(top.hi[1] - foot.lo[1], 2.2);
assert.equal(P.fit('box', fit.data, fit.spatial, fit.geometry), null); });
test('only the three-character atlas plane is retired and real gilded letters and wire glasses are native selectable geometry', () => { const g = Y.Geo.box(), rows = Float32Array.from([...box(1, 0, 11), ...box(1, 0, 1111)]); rows[48] = 8;
const fit = P.fit('plane', rows, Y.Visibility.prepare(rows, g), g); assert.deepEqual(fit.data, rows.subarray(0, 28)); assert.equal(P.fit('plane', fit.data, fit.spatial, g), null);
const ink = emitted['li1111-gilded-dedication']; assert.equal(ink.meta[0], 29); const z = extent(ink.g.v, Y.M.identity()); assert(z.lo[2] <= .48 && z.hi[2] > .48 && z.hi[2] - .48 < .003);
for (const part of Object.values(emitted)) { assert.equal(part.meta[1], 1111); assert(part.g.v.every(Number.isFinite)); assert(part.g.v.length > 24); }
assert.equal(P.handles('site-walk-li1111-court'), false); });
test('cast eye slits are narrower than the previous almond and the mouth and nose are sculpted into the retained face', () => {
const g = meshes['li318-eye-volume-1'], r = P.fit('li318-eye-volume-1', g.rows, Y.Visibility.prepare(g.rows, g.g), g.g);
const eye = extent(r.geometry.v, Y.M.identity()), old = extent(g.g.v, Y.M.identity()), ratio = (eye.hi[1] - eye.lo[1]) / (old.hi[1] - old.lo[1]); assert(ratio > .60 && ratio < .68);
const h = meshes['li318-portrait-continuous'], f = P.fit('li318-portrait-continuous', h.rows, Y.Visibility.prepare(h.rows, h.g), h.g);
const near = (v, x, y) => { let best = Infinity, z = 0; for (let i = 0; i < v.length; i += 8) { if (v[i + 2] < .015) continue; const dist = (v[i] - x) ** 2 + (v[i + 1] - y) ** 2; if (dist < best) { best = dist; z = v[i + 2]; } } return z; };
for (const [x, y, sign] of [[.123, .901, 1], [.078, 1.016, 1], [.072, .977, -1], [0, .753, 1], [0, .774, -1]]) assert(sign * (near(f.geometry.v, x, y) - near(h.g.v, x, y)) > .002, 'landmark ' + x + ',' + y); });
test('separately emitted wire rims surround both inherited eyes in the heritage and landscape coordinate systems', () => {
const frame = emitted['li1111-cast-spectacles'], { centre, rotation } = Y.CAMPUS.features.find(q => q.properties.pickId === 1111).properties;
const local = Y.M.multiply(Y.M.inverse(Y.M.transform([centre[0], 0, centre[1]], [1, 1, 1], rotation)), frame.m), rim = extent(frame.g.v, local); for (const key of ['li318-eye-volume--1', 'li318-eye-volume-1']) {
const { g, rows } = meshes[key], eye = extent(P.fit(key, rows, Y.Visibility.prepare(rows, g), g).geometry.v, P.fit(key, rows, Y.Visibility.prepare(rows, g), g).data), y = (eye.lo[1] + eye.hi[1]) / 2;
assert(rim.lo[1] < y - .02 && rim.hi[1] > y + .015 && Math.abs((rim.lo[1] + rim.hi[1]) / 2 - y) < .020); } });
test('the cropped fringe has a visible frontal band and continues down both temples', () => { const key = 'li318-swept-hair', { g, rows } = meshes[key], hair = P.fit(key, rows, Y.Visibility.prepare(rows, g), g).geometry.v;
let front = Infinity, left = Infinity, right = Infinity, top = -Infinity;
for (let i = 0; i < hair.length; i += 8) { const [x, y, z] = hair.slice(i, i + 3); if (z > .03 && Math.abs(x) < .013) front = Math.min(front, y); if (z > 0 && z < .030 && x < 0) left = Math.min(left, y); if (z > 0 && z < .030 && x > 0) right = Math.min(right, y); top = Math.max(top, y); }
const band = (top - front) / (top - .626); assert(band > .115 && band < .16 && left < front - .085 && right < front - .085); });
test('both moustache roots meet beneath the nose and taper to an upturned point', () => { for (const side of [-1, 1]) {
const key = 'li318-moustache-' + side, { g, rows } = meshes[key], v = P.fit(key, rows, Y.Visibility.prepare(rows, g), g).geometry.v;
const section = u => { const target = .001 + .15 * u, ys = []; for (let i = 0; i < v.length; i += 8) if (Math.abs(side * v[i] - target) < .0001) ys.push(v[i + 1]); assert(ys.length); return [Math.min(...ys), Math.max(...ys)]; };
const root = section(0), full = section(6 / 28), curve = section(21 / 28), tip = section(1); assert(root[1] - root[0] > .010 && full[1] - full[0] > .040 && tip[1] - tip[0] < .0001 && tip[0] > (curve[0] + curve[1]) / 2 + .007); } });
test('the bridge, alae and closed lips have distinct side depths and the moustache margins return to skin', () => {
const { g, rows } = meshes['li318-portrait-continuous'], head = P.fit('li318-portrait-continuous', rows, null, g).geometry.v; const depth = (x, y) => { let z = -Infinity; for (let i = 0; i < head.length; i += 24) {
const ax = head[i], ay = head[i + 1], bx = head[i + 8] - ax, by = head[i + 9] - ay, cx = head[i + 16] - ax, cy = head[i + 17] - ay, det = bx * cy - by * cx; if (Math.abs(det) < 1e-12) continue;
const u = ((x - ax) * cy - (y - ay) * cx) / det, v = (bx * (y - ay) - by * (x - ax)) / det;
if (u >= -1e-6 && v >= -1e-6 && u + v <= 1.000001) z = Math.max(z, head[i + 2] + u * (head[i + 10] - head[i + 2]) + v * (head[i + 18] - head[i + 2])); }
assert(Number.isFinite(z)); return z; }; assert(depth(0, .930) - depth(.034, .930) > .035);
for (const side of [-1, 1]) { assert(depth(side * .049, .854) - depth(side * .066, .854) > .035); assert(depth(side * .049, .854) - depth(side * .049, .837) > .030); }
const closure = depth(0, .775), upper = depth(0, .785), lower = depth(0, .765); assert(upper - closure > .008 && lower - closure > .009 && Math.abs(upper - lower) < .012); for (const side of [-1, 1]) {
const key = 'li318-moustache-' + side, m = meshes[key], v = P.fit(key, m.rows, null, m.g).geometry.v; for (const column of [2, 7, 14, 21, 27]) { const ys = new Map(), x = side * (.001 + .150 * column / 28);
for (let i = 0; i < v.length; i += 8) if (Math.abs(v[i] - x) < 1e-6) ys.set(v[i + 1], v[i + 2]); const ends = Array.from(ys.keys()).sort((a, b) => a - b); for (const y of [ends[0], ends.at(-1)]) assert(ys.get(y) - depth(x, y) < .001);
assert(ys.get(ends[Math.floor(ends.length / 2)]) - depth(x, ends[Math.floor(ends.length / 2)]) > 0); } } });
test('the memorial itinerary clears both stone steps and the west rail while retaining both mapped junctions', () => {
const local = H.createContext(); H.loadScripts(local, ['data', 'math', 'geometry', 'landscape-v42', 'm2c1-runtime-site']);
const Y = local.YY, court = Y.LiMemorialWalk, way = Y.CAMPUS.features.find(f => f.properties.id === court.source), bust = Y.CAMPUS.features.find(f => f.properties.pickId === 1111).properties;
const points = way.geometry.coordinates, c = Math.cos(bust.rotation), s = Math.sin(bust.rotation); const forward = court.passage({ source: court.source, points });
assert.equal(forward[0], points[0]); assert.equal(forward.at(-1), points.at(-1)); assert.deepEqual([...court.passage({ source: court.source, points: [...points].reverse() })].reverse(), [...forward]);
assert.equal(court.passage({ source: 'unrelated', points }), null); for (let i = 1; i < forward.length; i++) { const a = forward[i - 1], b = forward[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .04);
for (let j = 0; j <= n; j++) { const [x, z] = a.map((v, k) => v + (b[k] - v) * j / n - bust.centre[k]), u = c * x - s * z, v = s * x + c * z;
assert(Math.min(Math.hypot(Math.max(0, Math.abs(u) - 1.81), Math.max(0, Math.abs(v) - 1.72)), Math.hypot(Math.max(0, -4.74 - u, u + 1.21), v - 5.62)) > court.guideWidth / 2 + .20); } } }); }
// === lianda-inscription ===
{ const ctx = H.createContext(); H.loadScripts(ctx, ['data', 'math', 'geometry', 'm2b-monuments-pavilion', 'm2b-signs-inscriptions']); const Y = ctx.YY, part = Y.LiandaInscription, x = -411.3987485, z = -42.5373088;
test('the west-facing title, shaft, joint and stone plinth share one pose', () => { const drawn = [], engine = { add: (key, g, m, colour, meta) => drawn.push({ key, g, m, meta }) };
Y.LiandaSteleSeat.emit(engine); part.emit(engine); assert.equal(drawn.length, 4); for (const { key, g, m, meta } of drawn) { assert.equal(meta[1], 1115); assert.equal(m[8], -1); assert.ok(Math.abs(m[14] - z) < .0001);
if (key.includes('seat')) continue; assert.ok(g.v.length > 0); for (let i = 0; i < g.v.length; i += 8) { assert.ok(Math.abs(g.v[i]) < .54 && g.v[i + 2] > .19 && g.v[i + 2] < .195 && g.v[i + 5] > .99);
assert.ok(key.includes('seal') ? g.v[i + 1] > 2.84 && g.v[i + 1] < 3.51 : g.v[i + 1] > .56 && g.v[i + 1] < 2.84); } }
for (const key of ['southwest33-stele', 'southwest1115-seated-joint']) { const rows = new Float32Array(28), bounds = Float32Array.from([x, 2, z, 2.8, 1.4]); rows.set(Y.M.transform([x, .1, z])); rows[20] = 10; rows[21] = 1115;
const fit = part.fit(key, rows, bounds, {}); assert.equal(fit.data[8], -1); assert.deepEqual(fit.spatial, bounds); assert.equal(part.fit(key, fit.data, bounds, {}), null); } });
test('retires only the complete set of horizontal marks, preserving other rows and their bounds', () => { const rows = new Float32Array(28 * 24), bounds = Float32Array.from({ length: 120 }, (_, i) => i);
for (let j = 0; j < 24; j++) { const n = j * 28; rows.set(Y.M.transform([x, .94 + j * .053, z + .196], [.69, .012, .004]), n); rows[n + 20] = 10; rows[n + 21] = j < 22 ? 1115 : 17; }
const result = part.fit('box', rows, bounds, {}); assert.equal(result.count, 2); assert.deepEqual(result.data, rows.slice(22 * 28)); assert.deepEqual(result.spatial, bounds.slice(22 * 5));
assert.equal(part.fit('box', rows.subarray(28), bounds.subarray(5), {}), null); }); }
// === luce-window-notice ===
test('the pavilion warning fits the photographed sill with outward-facing ink', () => { const ctx = H.createContext(); H.loadScripts(ctx, ['math', 'geometry', 'footprints', 'm2c1-runtime-signs']);
const batches = []; ctx.YY.LuceWindowNotice.emit({ add: (key, g, m, c, p) => batches.push({ key, v: g.v, m, p }) }); assert.equal(batches.length, 3); for (const { v, m, p } of batches) {
assert.equal(p[1], 144); assert.ok(m[8] < -.69 && m[10] < -.71); for (let i = 0; i < v.length; i += 8) assert.ok(Math.abs(v[i]) <= .146 && Math.abs(v[i + 1]) <= .085 && v[i + 5] > .99); } });
