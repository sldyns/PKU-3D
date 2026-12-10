'use strict';
const { test, assert, fs, path, vm, crypto, zlib, ...H } = require('./helpers/vm-harness.cjs'); const { Y, ctx } = H.loadIndexChain({ until: 'src/scene-v29.js' }); H.loadScripts(ctx, [
'm2c2-runtime-offline-west', 'm2c2-runtime-offline-east', 'm2b-monuments-pavilion', 'm2c2-runtime-live-east', 'm2b-signs-inscriptions', 'm2c1-runtime-site', 'm2c1-runtime-signs']); const { M, Geo, Visibility } = Y;
const collectMap = mod => { const m = new Map(); mod.emit({ add(k, g, mx, c, meta) { assert.ok(!m.has(k)); m.set(k, { g, mesh: g, m: mx, matrix: mx, c, color: c, meta, props: meta, p: meta }); } }); return m; };
const collectArr = mod => { const a = []; mod.emit({ add(k, g, m, c, meta) { a.push({ k, key: k, g, v: g.v, m, c, color: c, meta, props: meta }); } }); return a; };
const extent = (v, axis) => { let lo = Infinity, hi = -Infinity; for (let i = axis; i < v.length; i += 8) { lo = Math.min(lo, v[i]); hi = Math.max(hi, v[i]); } return [lo, hi]; };
const bounds3 = g => { const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < g.v.length; i += 8) for (let a = 0; a < 3; a++) { min[a] = Math.min(min[a], g.v[i + a]); max[a] = Math.max(max[a], g.v[i + a]); } return { min, max }; };
// --- AcademicFacadeInscriptions & LauHingWestInscription ---
const afModel = Y.AcademicFacadeInscriptions, afRecords = collectMap(afModel);
test('the two west door inscriptions carry the photographed two lines on their own stone fascia', () => { const wording = [['对外汉语学院', 'SCHOOL OF CHINESE AS A SECOND LANGUAGE'], ['新闻与传播学院', 'SCHOOL OF JOURNALISM & COMMUNICATION']];
for (const [i, f] of afModel.facades.entries()) { assert.equal(f.cn, wording[i][0]); assert.equal(f.en, wording[i][1]);
const name = 'academic-entrance-' + f.key + '-', cn = afRecords.get(name + 'title'), en = afRecords.get(name + 'subline'), board = afRecords.get(name + 'fascia'); assert.ok(board && cn && en); let lowest = Infinity, highest = -Infinity;
for (const [row, language] of [[cn, 'cn'], [en, 'en']]) { assert.equal(row.meta[1], f.owner); assert.equal(board.meta[1], f.owner); assert.ok(row.matrix[8] < -.99); for (let j = 0; j < row.mesh.v.length; j += 8) {
const [x, y, z, nx, ny, nz] = row.mesh.v.slice(j, j + 6); assert.ok(Math.abs(x) < f.width / 2 && Math.abs(y) < f.height / 2 && z > 0 && z < .01); assert.ok(Math.abs(nx) + Math.abs(ny) < 1e-7 && nz > .99);
if (language === 'cn') lowest = Math.min(lowest, y); else highest = Math.max(highest, y); } }
assert.ok(lowest > highest, 'the small English row must clear the Chinese brushwork'); } });
test('the end-wall name and turned English line project from the southwest wing only', () => { const r = afRecords.get('academic-entrance-meng-endwall'); assert.equal(r.meta[1], 136); assert.equal(afRecords.size, 12);
assert.ok(r.matrix[12] > 139 && r.matrix[12] < 140 && r.matrix[14] > 725 && r.matrix[14] < 727); const v = r.mesh.v; let top = 0, left = false, right = false;
for (let i = 0; i < v.length; i += 8) { assert.ok(v.slice(i, i + 8).every(Number.isFinite)); top = Math.max(top, v[i + 2]); if (v[i] < -.28) left = true; if (v[i] > .12) right = true; }
assert.ok(top > .02 && top < .05 && left && right); });
test('only the high southwest accent is refitted clear of the two vertical names', () => {
const f = afModel.facades[1], angle = f.angle, c = Math.cos(angle), s = Math.sin(angle), before = new Float32Array(56), v = 56.052 + 14.909 / 2 + 5.5, u = 1.176;
for (const [i, y] of [[0, 11.08], [28, 4.68]]) { before.set(M.transform([f.origin[0] + u * c + v * s, y, f.origin[1] - u * s + v * c], [.18, .16, 1.5], angle), i); before[i + 21] = 136; }
const geometry = Geo.box(), spatial = Visibility.prepare(before, geometry), fit = afModel.fit(afModel.trimKey, before, spatial, geometry);
assert.ok(fit); assert.deepEqual(Array.from(fit.data.slice(28)), Array.from(before.slice(28))); assert.equal(fit.count, 2);
const right = (fit.data[12] - f.origin[0]) * s + (fit.data[14] - f.origin[1]) * c + Math.hypot(fit.data[8], fit.data[10]) / 2;
assert.ok(right < 69 && 69.89 - .91 / 2 - right > .45); assert.equal(afModel.fit(afModel.trimKey, fit.data, fit.spatial, geometry), null); });
test('Lau Hing has one west-facing donor name and removes only the two old atlas placements', () => { const west = Y.LauHingWestInscription, emitted = [];
west.emit({ add(key, g, m, c, p) { emitted.push({ key, g, m }); assert.equal(p[1], 91); } }); const [name] = emitted.filter(r => r.key.endsWith('bilingual-name'));
assert.equal(emitted.length, 6); assert.equal(name.m[12].toFixed(2), '300.70'); assert.ok(name.m[8] < -.999);
for (let i = 0; i < name.g.v.length; i += 8) { assert.ok(name.g.v[i] > -5.1 && name.g.v[i] < -1.6 && name.g.v[i + 1] > 10 && name.g.v[i + 1] < 11.2 && name.g.v[i + 2] > .10 && name.g.v[i + 5] > .99); }
const rows = new Float32Array(84), spatial = new Float32Array(15); for (let i = 0; i < 84; i += 28) { rows[i + 12] = 327.54547; rows[i + 14] = 479.38229; rows[i + 20] = 8; rows[i + 21] = 91; }
rows[28 + 21] = 92; rows[56 + 12] += 3; const fit = west.fit('v30-plane', rows, spatial, {}); assert.equal(fit.count, 2); assert.deepEqual(Array.from(fit.data), Array.from(rows.slice(28)));
assert.equal(west.fit('v30-plane', fit.data, fit.spatial, {}), null); assert.equal(west.fit('v30-clipped-91-teaching3-#ffffff|8|0', rows.subarray(0, 28), spatial.subarray(0, 5), {}).count, 0); });
test('Yingjie has six spaced silver characters projecting from the south entrance glass', () => { const faces = [...afRecords.values()].filter(r => r.meta[1] === 184); assert.equal(faces.length, 1);
const [{ mesh, matrix, meta, color }] = faces; assert.equal(meta[0], 29); assert.equal(color, '#d6d8dc'); assert.ok(matrix[10] > .998 && matrix[8] > .05 && matrix[8] < .051); assert.ok(Math.abs(matrix[13] - 4.04) < .001);
const offset = (matrix[12] - 322.7987) * matrix[8] + (matrix[14] - 287.6693) * matrix[10]; assert.ok(offset > .17 && offset < .21, 'all strokes clear the frontmost glazing bar');
const spans = [[-6.30, -5.24], [-3.95, -2.95], [-1.65, -.65], [.65, 1.71], [2.95, 4.01], [5.24, 6.30]], areas = Array(6).fill(0); for (let i = 0; i < mesh.v.length; i += 24) {
const a = mesh.v.slice(i, i + 3), b = mesh.v.slice(i + 8, i + 11), c = mesh.v.slice(i + 16, i + 19); const n = spans.findIndex(([lo, hi]) => [a, b, c].every(p => p[0] >= lo && p[0] <= hi));
assert.ok(n >= 0, 'no signboard bridges the six silhouettes'); for (const p of [a, b, c]) assert.ok(Math.abs(p[1]) <= .432 && p[2] >= 0 && p[2] < .043);
if (mesh.v[i + 5] > .99) areas[n] += Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2; }
assert.ok(areas.every(area => area > .13 && area < .58), 'each glyph has a filled front, with open glass around its strokes'); });
test('the legacy Yingjie sign is removed from the plane bucket independently of neighbouring labels', () => { const rows = new Float32Array(5 * 28), bounds = Float32Array.from({ length: 25 }, (_, i) => i + .5);
for (const [i, owner, material, y, x] of [[0, 25, 8, 6.11, 322.8093], [1, 184, 8, 6.11, 322.8093], [2, 184, 8, 5.20, 322.8093], [3, 184, 28, 6.11, 322.8093], [4, 184, 8, 6.11, 320.8093]]) {
const at = i * 28; rows[at + 12] = x; rows[at + 13] = y; rows[at + 14] = 287.879; rows[at + 20] = material; rows[at + 21] = owner; }
assert.equal(afModel.handles('plane'), true); const fit = afModel.fit('plane', rows, bounds, {}); assert.equal(fit.count, 4); assert.deepEqual(Array.from(fit.data), [...rows.slice(0, 28), ...rows.slice(56)]);
assert.deepEqual(Array.from(fit.spatial), [...bounds.slice(0, 5), ...bounds.slice(10)]); assert.equal(afModel.fit('plane', fit.data, fit.spatial, fit.geometry), null); assert.equal(afModel.fit('box', rows, bounds, {}), null); });
test('Meng west inner brick piers fit the frontal photograph without shifting their centres or changing their depth', () => {
const f = afModel.facades[1], piers = afModel.mengPiers, c = Math.cos(f.angle), s = Math.sin(f.angle), key = '041-west-portico-box', rows = []; for (const v of [-7.2, -3.6, 3.6, 7.2]) for (const [span, h] of [[.78, 7.6], [.86, 1]]) {
const p = [f.origin[0] + 6.61 * c + (f.v + v) * s, h / 2, f.origin[1] - 6.61 * s + (f.v + v) * c]; rows.push(...M.transform(p, [span, h, span], f.angle), .5, .5, .5, 1, 24, 136, 0, 0, 0, 0, 1, 1); }
const source = new Float32Array(rows), geometry = Geo.box(), spatial = Visibility.prepare(source, geometry); const fitted = piers.fit(key, source, spatial, geometry), out = fitted.data; assert.equal(fitted.count, 8);
for (let j = 0; j < 8; j++) { const i = j * 28; if (j < 2 || j > 5) { assert.deepEqual(Array.from(out.subarray(i, i + 28)), rows.slice(i, i + 28).map(Math.fround)); continue; }
assert.deepEqual(Array.from(out.subarray(i, i + 3)), Array.from(source.subarray(i, i + 3))); assert.deepEqual([out[i + 12], out[i + 14], out[i + 21]], [source[i + 12], source[i + 14], 136]);
assert.ok(Math.abs(Math.hypot(out[i + 8], out[i + 10]) / 7.2 - .254) < .002); if (j % 2) assert.ok(Math.abs(out[i + 13] + out[i + 5] / 2 - .52) < .0001); else assert.equal(out[i + 20], 18); }
assert.equal(piers.fit(key, out, fitted.spatial, geometry), null); assert.equal(piers.fit('041-west-portico-041-pier-lanterns-box', source, spatial, geometry), null);
assert.ok(Math.abs(f.width - (7.2 - 1.82)) < .03 && Math.abs(f.y - f.height / 2 - 3.34) < .001); const art = new Map();
piers.emit({ add(k, g, m, _col, meta) { assert.equal(meta[1], 136); assert.ok(g.v.every(Number.isFinite)); art.set(k, { g, m }); } }); assert.equal(art.size, 7); for (const [tag, dx] of [['red', -3.64], ['gold', -3.05], ['orange', 3.63]]) {
const base = 'academic-entrance-meng-pier-' + tag, b = art.get(base + '-board').m, x = b[12] - f.origin[0], z = b[14] - f.origin[1];
assert.ok(Math.abs(x * s + z * c - f.v - dx) < .001 && Math.abs(x * c - z * s - (6.61 - .39 - .018)) < .001);
assert.ok(Math.abs(b[13] - b[5] / 2 - 1) < .001 && Math.abs(b[13] + b[5] / 2 - 3.02) < .001 && art.get(base + '-ink').g.v.length > 2400); } });
test('the west lintel returns behind the inner brick faces while the three exposed bays retain its original depth', () => {
const f = afModel.facades[1], key = '041-west-portico-box', g = Geo.box(), c = Math.cos(f.angle), s = Math.sin(f.angle), u = 6.61 - .08; const centre = [f.origin[0] + u * c + f.v * s, 3.52, f.origin[1] - u * s + f.v * c];
const row = new Float32Array([...M.transform(centre, [.98, .36, 18], f.angle), .8, .8, .8, 1, 24, 136, 0, 0, 0, 0, 1, 1]); const fit = afModel.mengPiers.fit(key, row, Visibility.prepare(row, g), g), r = fit.data; assert.equal(fit.count, 5);
let edge = -9; for (let n = 0; n < 5; n++) { const i = n * 28, x = r[i + 12] - centre[0], z = r[i + 14] - centre[2], mid = x * s + z * c, half = Math.hypot(r[i + 8], r[i + 10]) / 2, depth = Math.hypot(r[i], r[i + 2]);
assert.ok(Math.abs(mid - half - edge) < .001); edge = mid + half; assert.ok(Math.abs(depth - (n % 2 ? .795 : .98)) < .001 && Math.abs(u + x * c - z * s - depth / 2 - (6.61 - (n % 2 ? .385 : .57))) < .001); }
assert.ok(Math.abs(edge - 9) < .001); assert.equal(afModel.mengPiers.fit(key, r, fit.spatial, g), null); });
// --- AcademicWingInscriptions ---
const awRecords = collectMap(Y.AcademicWingInscriptions);
test('the 2026 signs occupy separate upper and lower portions of the east entrance cladding', () => {
const cn = awRecords.get('academic22-chinese-wall-name'), en = awRecords.get('academic22-english-wall-name'), g = bounds3(awRecords.get('academic22-cladding-slabs').g), a = bounds3(cn.g), b = bounds3(en.g);
assert.equal(cn.props[1], 22); assert.equal(en.props[1], 22); assert.ok(cn.m[8] > .95 && cn.m[10] < 0);
for (const r of [a, b]) assert.ok(g.min[0] < r.min[0] && g.max[0] > r.max[0] && g.min[1] < r.min[1] && g.max[1] > r.max[1] && g.max[2] < r.min[2]); assert.ok(a.max[0] < b.min[0] && a.min[1] > b.max[1]); });
test('the freestanding park marker has one east-facing inscription and is owned by the rendered building', () => {
const body = awRecords.get('academic502-park-marker-granite'), ink = awRecords.get('academic502-park-marker-inscription'), a = bounds3(body.g), b = bounds3(ink.g); assert.equal(body.props[1], 286); assert.equal(ink.props[1], 286);
assert.ok(Math.abs(ink.m[12] - 412.01) < .001 && Math.abs(ink.m[14] + 489.54) < .001 && ink.m[8] > .995 && ink.m[10] < 0);
assert.ok(a.max[2] < b.min[2] && b.max[2] - a.max[2] < .01 && b.min[0] > a.min[0] && b.max[0] < a.max[0] && b.min[1] > a.min[1] && b.max[1] < a.max[1]); for (let i = 0; i < ink.g.v.length; i += 8) assert.ok(ink.g.v[i + 5] > .9999); });
// --- ArtsAndFoundationSigns ---
const artsPart = Y.ArtsAndFoundationSigns;
test('only the two obsolete letter planes and foundation backplate are retired', () => { for (const [key, id, mat, x, z, xx, xz, h] of [['030-south-photo-facade-plane', 113, 8, -122.828918, -251.575058, 4.959147, -.031654, .65],
['plane', 24, 8, 32.392567, -372.254181, .747030, -.106093, .188632], ['box', 24, 9, 32.383427, -372.318512, .643542, -.091396, .26]]) {
const row = new Float32Array(28); row[0] = xx; row[2] = xz; row[5] = h; row[12] = x; row[14] = z; row[20] = mat; row[21] = id; const data = new Float32Array(3 * 28), bounds = Float32Array.from({ length: 15 }, (_, i) => i), geom = {};
for (let i = 0; i < 3; i++) data.set(row, i * 28); data[21] = 999; data[56 + 12] += .05; const out = artsPart.fit(key, data, bounds, geom); assert.equal(out.count, 2); assert.equal(out.geometry, geom);
assert.deepEqual([...out.data], [...data.slice(0, 28), ...data.slice(56)]); assert.deepEqual([...out.spatial], [...bounds.slice(0, 5), ...bounds.slice(10)]); assert.equal(artsPart.fit(key, out.data, out.spatial, geom), null); }
assert.equal(artsPart.handles('030-south-photo-facade-box'), false); });
test('the Arts brushwork has eight separated character cells on the south lintel', () => { const rows = collectArr(artsPart), arts = rows.find(r => r.key.startsWith('red6-'));
assert.equal(arts.meta[1], 113); assert.ok(Math.abs(arts.m[13] - 3.48) < .001 && arts.m[10] > .99); const counts = Array(8).fill(0); for (let i = 0; i < arts.v.length; i += 8) {
assert.ok(arts.v[i + 5] > .99 && Math.abs(arts.v[i + 1]) < .35); counts[Math.max(0, Math.min(7, Math.floor(((arts.v[i] / 5.095 + .5) - .045) / .1135)))]++; }
assert.ok(counts.every(n => n >= 30)); });
test('the small house number is to the left and above the institutional plate, with two separate ink lines per plate', () => { const boxes = {}, inks = {};
artsPart.emit({ add: (key, g, m, _c, meta) => { if (meta[1] === 24) { const [, name, type] = key.split('-'); (type === 'brass' ? boxes : inks)[name] = { v: g.v, m }; } } }); const left = boxes.address, right = boxes.foundation;
assert.ok(left.m[12] < right.m[12] && left.m[13] > right.m[13] && Math.hypot(left.m[0], left.m[2]) < .55 * Math.hypot(right.m[0], right.m[2])); for (const name of ['address', 'foundation']) {
const { v, m } = inks[name], board = boxes[name].m; const front = (m[12] - board[12]) * m[8] + (m[14] - board[14]) * m[10]; assert.ok(front > Math.hypot(board[8], board[10]) * .5 && front < .02); let lo = 0, hi = 0;
for (let i = 0; i < v.length; i += 8) { assert.ok(v[i + 5] > .99 && Math.abs(v[i + 1]) < board[5] / 2 && Math.abs(v[i + 1]) > .002); if (v[i + 1] > 0) hi++; else lo++; }
assert.ok(lo > 12 && hi > 12); } });
// --- ChangchunDiningSigns ---
const cdPart = Y.ChangchunDiningSigns, cdXyz = Y.ChangchunDiningWest.coordinate; function cdSource(specs, mat) { const rows = [], bounds = []; for (const [u, v, owner = 854] of specs) {
const [x, y, z] = cdXyz(u, v === -.85 ? 4.50 : 5.45, v); rows.push(...M.transform([x, y, z]), .9, .8, .7, 1, mat, owner, 0, 0, .125, .125, .25, .25); bounds.push(x + .1, y, z - .1, 2, 1); }
return [Float32Array.from(rows), Float32Array.from(bounds), {}]; }
test('all six photographed faces move to the lip and retain UVs, source rows and bounds', () => { const specs = [40.4, 33.3, 26.2].flatMap(u => [[u, -.82], [u, -.85]]).concat([[33.3, -.85, 853], [40.4, 0]]);
const [rows, spatial, geometry] = cdSource(specs, 8), res = cdPart.fit('854-detail-plane', rows, spatial, geometry); assert.equal(res.count, 8); assert.equal(res.geometry, geometry); for (let i = 0; i < specs.length; i++) {
const row = Array.from(rows.subarray(i * 28, i * 28 + 28)), next = Array.from(res.data.subarray(i * 28, i * 28 + 28)); for (let k = 0; k < 28; k++) if (k !== 12 && k !== 14) assert.equal(next[k], row[k]);
for (const [dim, k] of [[0, 12], [2, 14]]) { const expected = i < 6 ? cdXyz(specs[i][0], 0, -2.44)[dim] : row[k];
assert.ok(Math.abs(next[k] - expected) < .0001 && Math.abs((res.spatial[i * 5 + dim] - spatial[i * 5 + dim]) - (next[k] - row[k])) < .0001); } }
assert.equal(cdPart.fit('854-detail-plane', res.data, res.spatial, geometry), null); });
test('only the old three central rods are replaced; canopy steel and other owners are retained', () => { const specs = [[19.5, .12], [26.2, -1.05], [33.3, -1.05], [40.4, -1.05], [40.4, -1.05, 853]];
const input = cdSource(specs, 9), res = cdPart.fit('854-detail-cyl8_1', ...input); assert.equal(res.count, 2); assert.deepEqual(Array.from(res.data), [...input[0].subarray(0, 28), ...input[0].subarray(112)]);
assert.equal(cdPart.fit('854-detail-cyl8_1', res.data, res.spatial, res.geometry), null); });
test('three open frames stand on the existing canopy and terminate behind their original letter faces', () => { const emitted = collectArr(cdPart); assert.equal(emitted.length, 1);
const { key, g, meta } = emitted[0]; assert.equal(key, 'changchun854-east-name-frames'); assert.equal(meta[1], 854); const o = cdXyz(0, 0, 0), v = cdXyz(0, 0, 1), u = cdXyz(1, 0, 0), points = [];
for (let i = 0; i < g.v.length; i += 8) { const x = g.v[i] - o[0], z = g.v[i + 2] - o[2]; points.push([x * (u[0] - o[0]) + z * (u[2] - o[2]), g.v[i + 1], x * (v[0] - o[0]) + z * (v[2] - o[2])]); }
for (const mid of [40.4, 33.3, 26.2]) { const vs = points.filter(p => Math.abs(p[0] - mid) < 1); assert.ok(vs.length >= 300 && vs.every(p => p[2] >= -2.440001 && p[2] < -.99) && vs.some(p => p[1] < 4.30) && vs.some(p => p[1] > 6.09)); } });
// --- ChengzeFacadeLetters ---
const czRows = collectArr(Y.ChengzeFacadeLetters);
test('both photograph-traced inscriptions read towards the west on the brick over the respective outside window', () => { assert.deepEqual(czRows.map(r => r.meta[1]), [981, 983]); for (const r of czRows) {
const owner = r.meta[1], tencent = owner === 981, feature = Y.CAMPUS.features.find(f => f.properties.pickId === owner);
const ring = feature.geometry.coordinates[0], a = ring[0], b = ring[tencent ? 1 : 2], length = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / length, uz = (b[1] - a[1]) / length, m = r.m;
assert.ok(m[0] * ux + m[2] * uz < -.999 && m[8] * uz - m[10] * ux > .999); const stations = [], heights = [], offsets = []; for (let i = 0; i < r.g.v.length; i += 8) {
const [x, y, z] = r.g.v.slice(i, i + 3), east = m[12] + m[0] * x + m[8] * z - a[0], south = m[14] + m[2] * x + m[10] * z - a[1]; stations.push(east * ux + south * uz); heights.push(m[13] + y); offsets.push(east * uz - south * ux); }
assert.ok(stations.length > 300 && Math.min(...stations) > (tencent ? 1 : 33.7) && Math.max(...stations) < (tencent ? 3.8 : 36.5));
assert.ok(Math.min(...heights) > (tencent ? 9.815 : 11.055) && Math.max(...heights) < (tencent ? 11.045 : 12.024)); const masonry = tencent ? 0 : .065;
assert.ok(Math.abs(Math.min(...offsets) - masonry - .002) < .0001 && Math.abs(Math.max(...offsets) - masonry - .038) < .0001 && r.meta[0] === 29); } });
// --- ClimbingWallInscription ---
const cwF = Y.ClimbingWallInscription, cwR = .24012303081, cwC = Math.cos(cwR), cwS = Math.sin(cwR);
const cwRec = (u, z, y, scale, id = 177) => [...M.transform([114.5 + cwC * u + cwS * z, y, -291 - cwS * u + cwC * z], scale, cwR), .3, .4, .5, 1, 29, id, 0, 0, 0, 0, 1, 1];
test('four photo-traced columns run down the east face and the four eagle forms retain their separate ink', () => {
const meshes = {}; cwF.emit({ add(k, g, _m, _c, meta) { assert.equal(meta[1], 177); assert.ok(g.v.every(Number.isFinite)); meshes[k.split('-').pop()] = g; } }); const occupied = { ink: new Set(), eagles: new Set() };
for (const k of ['ink', 'eagles']) { const g = meshes[k]; for (let i = 0; i < g.v.length; i += 8) { const [u, y, z, n] = g.v.slice(i, i + 4); if (Math.abs(u - (k === 'eagles' ? .133 : .13)) > 1e-6) continue;
assert.ok(n > .999); const col = Math.floor((4.70 - z) * 4 / 2.92), row = Math.floor((12.45 - y) * 7 / 5.11); assert.ok(col >= 0 && col < 4 && row >= 0 && row < 7); occupied[k].add(4 * row + col); } }
assert.equal(occupied.ink.size, 24); assert.deepEqual([...occupied.eagles].sort(), [4, 5, 6, 7]);
assert.ok(meshes.traces.v.length && meshes.pigment.v.length && Math.min(...meshes.traces.v.filter((_, i) => i % 8 === 0)) < Math.min(...meshes.pigment.v.filter((_, i) => i % 8 === 0)));
for (let i = 0; i < meshes.seal.v.length; i += 8) assert.ok(meshes.seal.v[i + 5] > .999); });
test('only native climbing holds in the inscription cells and the one intersecting rope are adjusted', () => { const sphere = Geo.sphere(), beam = Geo.cylinder(), holds = [];
for (const [z, w, h] of [[-9.5, 9, 12.8], [0, 10, 15], [9.5, 9, 12.8]]) for (let row = 0; row < Math.ceil(h / 2); row++) for (let col = 0; col < 3; col++) for (let j = 0; j < 5; j++) {
const hh = Math.min(2, h - row * 2), u = .20 + (col === 1 && row > 2 ? .42 : 0), v = z + (col - 1) * w / 3 + Math.sin(row * 9 + col * 7 + j) * w * .105;
holds.push(cwRec(u, v, 1.26 + .42 + row * 2 + j * (hh - .35) / 5, [.10, .10 + j * .016, .13])); }
holds.push(holds[160].slice()); holds.at(-1)[21] = 768; const a = new Float32Array(holds.flat()), sp = Visibility.prepare(a, sphere), g = cwF.fit('crown', a, sp, sphere);
assert.equal(g.count, holds.length - 13); assert.equal(g.data.at(-7), 768); assert.equal(cwF.fit('crown', g.data, g.spatial, sphere), null); assert.deepEqual(g.spatial, Visibility.prepare(g.data, sphere));
const rods = new Float32Array([cwRec(.3, 2.8, 1.54, [.016, 14.57, .016]), cwRec(.3, -2.8, 1.54, [.016, 14.57, .016])].flat());
const f = cwF.fit('cyl8_1', rods, Visibility.prepare(rods, beam), beam); assert.equal(f.count, 2); assert.deepEqual(f.data.slice(28), rods.slice(28));
const b = Visibility.prepare(f.data, beam); assert.ok(f.spatial.every((v, i) => Math.abs(v - b[i]) < .00004)); assert.equal(cwF.fit('cyl8_1', f.data, f.spatial, beam), null); });
// --- DayaHallInscriptions ---
const dhH = Y.DayaHallInscriptions, dhYaw = Math.PI - Math.atan2(.244, 59.775); const dhRow = (scale, mat, id = 55, uv = [0, 0, 1, 1]) => [...M.transform([-355.556, 5.46, -110.55], scale, dhYaw), .8, .8, .8, 1, mat, id, 0, 0, ...uv];
test('only Daya’s gilt dashes and old three-character texture are replaced', () => { const geometry = Geo.box(), k = '016-daya-signs-box';
const src = new Float32Array([dhRow([2.7, .64, .10], 6), dhRow([.35, 3, .08], 6), dhRow([.105, .055, .025], 9), dhRow([.105, .055, .025], 9, 54), dhRow([.18, .055, .025], 9)].flat());
const before = src.slice(), sp = Visibility.prepare(src, geometry), fit = dhH.fit(k, src, sp, geometry); assert.equal(fit.count, 4); assert.deepEqual(src, before);
assert.ok(Math.abs(Math.hypot(fit.data[0], fit.data[2]) - 2.06) < .00001 && Math.abs(fit.data[5] - .79) < .00001 && Math.abs(Math.hypot(fit.data[28], fit.data[30]) - .45) < .00001);
assert.deepEqual(fit.spatial, Visibility.prepare(fit.data, geometry)); assert.deepEqual(fit.data.slice(56), src.slice(84));
assert.equal(dhH.fit(k, fit.data, fit.spatial, geometry), null); assert.equal(dhH.fit('box', src, sp, geometry), null);
const planes = new Float32Array([dhRow([3, .758, 1], 8, 55, [0, .78125, .125, .03125]), dhRow([3, .758, 1], 8, 55, [0, .5, .125, .03125])].flat());
const pg = Geo.plane(), pf = dhH.fit('016-daya-signs-plane', planes, Visibility.prepare(planes, pg), pg); assert.equal(pf.count, 1); assert.deepEqual(pf.data, planes.slice(28)); });
test('individual gilt forms lie within the north-facing black board boundaries', () => { const items = collectArr(dhH); assert.equal(items.length, 1);
const { g, m, meta } = items[0]; assert.equal(meta[1], 55); assert.ok(m[10] < -.999 && m[0] < -.999); const vs = [[], [], []]; for (let i = 0; i < g.v.length; i += 8) {
const [x, y, z] = g.v.slice(i, i + 3); assert.ok(g.v[i + 5] > .9999); const board = x < -1.6 ? 0 : x > 1.6 ? 2 : 1; if (board === 1) assert.ok(Math.abs(x) < 1.03 && Math.abs(y - 4.49) < .395 && z > .24);
else assert.ok(Math.abs(Math.abs(x) - 1.94) < .225 && Math.abs(y - 2.41) < 1.5 && z > .19); vs[board].push([x, y]); }
const occupied = (values, key, tol) => { const spans = []; for (let i = 0; i < values.length; i += 3) { const t = values.slice(i, i + 3).map(v => v[key]); spans.push([Math.min(...t), Math.max(...t)]); }
spans.sort((a, b) => a[0] - b[0]); let right = -Infinity, count = 0; for (const [lo, hi] of spans) { if (lo > right + tol) count++; right = Math.max(right, hi); }
return count; }; assert.equal(occupied(vs[1], 0, .05), 3); assert.equal(occupied(vs[0], 1, .018), 9); assert.equal(occupied(vs[2], 1, .018), 9); });
// --- DormitoryNumberDiscs ---
const discRows = []; Y.DormitoryNumberDiscs.emit({ add(key, geo, m, color, meta) { discRows.push({ key, geo, m, color, id: meta[1], material: meta[0] }); } }); const discs = discRows.filter(r => r.key === 'dormitory-number-rim');
test('four discs face the photographed walls and stay with the correct wing owners', () => { assert.deepEqual(discs.map(r => r.id), [85, 131, 80, 80]);
for (const [i, [x, y, z, nx, nz, d]] of [[10.62, 4.98, 600.42, -.04, -1, .42], [-24.56, 5.55, 580.99, 1, -.04, .42], [-189.76, 5.38, 677.00, -1, .04, .54], [-132.62, 5.12, 674.48, 1, -.04, .54]].entries()) {
const m = discs[i].m; assert.ok(Math.hypot(m[12] - x, m[13] - y, m[14] - z) < .015 && Math.abs(m[5] - d) < .001 && m[8] * nx + m[10] * nz > .99 * d); }
for (const key of new Set(discRows.map(r => r.key))) { const members = discRows.filter(r => r.key === key); assert.ok(members.every(r => r.geo === members[0].geo), key + ' shares its immutable mesh'); } });
test('the numeral fronts are solid, outward-facing and keep the counters of 30 and 38 open', () => { const inside = (x, y, g) => { for (let i = 0; i < g.v.length; i += 24) {
const a = g.v.slice(i, i + 2), b = g.v.slice(i + 8, i + 10), c = g.v.slice(i + 16, i + 18), cr = (p, q) => (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]); if (Math.min(cr(a, b), cr(b, c), cr(c, a)) >= -1e-8) return true; }
return false; }; for (const r of discRows.filter(r => /number-\d+$/.test(r.key))) { const v = r.geo.v; assert.ok(v.length > 0 && v.every(Number.isFinite));
for (let i = 0; i < v.length; i += 8) assert.ok(v[i + 5] > .999 && Math.hypot(v[i], v[i + 1]) < .44 && v[i + 2] > .051 && v[i + 2] < .058); assert.ok(inside(-.188, .23, r.geo));
if (r.key.endsWith('30')) { assert.ok(!inside(.188, 0, r.geo)); assert.ok(inside(.05, 0, r.geo)); }
if (r.key.endsWith('38')) { assert.ok(!inside(.188, .12, r.geo) && !inside(.188, -.115, r.geo)); assert.ok(inside(.188, 0, r.geo)); } } });
test('each disc bears directly against opaque facade geometry across its diameter', () => { const walls = [...discRows.filter(r => r.key === 'dormitory38-number-pier')];
const builder = new Y.Builder({ add(key, _g, m, _c, p) { if (key.endsWith('-box') && [18, 24].includes(p[0])) walls.push({ id: p[1], m }); } });
for (const f of Y.CAMPUS.features.filter(f => discs.some(r => r.id === f.properties.pickId))) Y.Architecture30.render(builder, f, () => {}); const inverse = walls.map(w => ({ id: w.id, m: M.inverse(w.m) })); for (const disc of discs) {
const near = inverse.filter(w => w.id === disc.id); const supported = (x, y, depth) => { const pt = M.apply(disc.m, [x, y, depth, 1]); return near.some(w => M.apply(w.m, pt).slice(0, 3).every(q => Math.abs(q) <= .5001)); };
for (const [x, y] of [[0, 0], [-.45, 0], [.45, 0], [0, -.45], [0, .45]]) { assert.ok(supported(x, y, -.023), 'unbacked ' + disc.id + ' at ' + [x, y]); assert.ok(!supported(x, y, .09), 'occluded ' + disc.id + ' at ' + [x, y]); } } });
// --- FacultyCanteenSigns ---
const fcS = Y.FacultyCanteenSigns, fcParts = collectArr(fcS);
test('the Faculty House English runs down the left of the eight photo-traced characters on the west wall', () => {
const item = fcParts.find(p => p.key === 'faculty405-west-english'), rightSide = extent(item.g.v, 0)[1], ys = extent(item.g.v, 1), ds = extent(item.g.v, 2); assert.ok(rightSide < -.25 && item.m[8] < -.999);
H.approx(ys[0], 4.24 - 4.33 / 2); H.approx(ys[1], 4.24 + 4.33 / 2); H.approx(ds[0], .297); H.approx(ds[1], .34); H.approx(item.m[12], 199.55); H.approx(item.m[14], -102); const cn = fcParts.find(p => p.key === 'faculty405-west-chinese');
assert.ok(rightSide < extent(cn.g.v, 0)[0]); assert.deepEqual(extent(cn.g.v, 1), ys); assert.equal(cn.g.v.some((v, i) => i % 8 === 5 && v > .999), true); });
test('Shaoyuan five-letter fascia faces east from the protruding short bay south of the hotel screen', () => { const item = fcParts.find(p => p.key === 'shaoyuan125-restaurant-silver-name'), r = item.m;
H.approx(r[12], (-319.103 - 318.701) / 2); H.approx(r[14], (318.514 + 326.863) / 2); assert.ok(r[8] > .998 && r[10] < 0 && r[14] - 297.53 > 24);
const inv = M.inverse(r), panels = fcParts.filter(p => p.key === 'shaoyuan125-restaurant-joinery').map(p => ({ ...p, local: M.multiply(inv, p.m) })); const back = panels.find(p => p.color === '#423037').local;
const [left, right] = extent(item.g.v, 0), [bottom, top] = extent(item.g.v, 1), [d, f] = extent(item.g.v, 2);
assert.ok(left > back[12] - back[0] / 2 && right < back[12] + back[0] / 2 && bottom > back[13] - back[5] / 2 && top < back[13] + back[5] / 2); H.approx(d - (back[14] + back[10] / 2), .002);
assert.ok(f > d && panels.filter(p => p.color === '#764e46').every(p => p.local[13] > top)); assert.equal(panels.filter(p => p.meta[0] === 28).length, 4); });
test('only the generic windows on the restaurant entrance bay are removed and neighboring row bounds stay paired', () => { const face = fcParts.find(p => p.key === 'shaoyuan125-restaurant-silver-name').m;
const mk = (u, y, n, s, id = 125, mat = 29) => [...M.multiply(face, M.transform([u, y, n], s)), 1, 1, 1, 1, mat, id, 0, 0, 0, 0, 1, 1];
const a = mk(4.2, 2.502, .15, [4.7, 2.25, .03], 125, 28), rem = mk(0, 2.502, .15, [4.7, 2.25, .03], 125, 28), b = mk(0, 2.502, .15, [4.7, 2.25, .03], 124, 28), c = mk(0, 2.502, .33, [4.7, 2.25, .03], 125, 28), d = mk(0, 2.502, .15, [.10, 2.25, .06]);
const r = new Float32Array([a, rem, b, c, d].flat()), sp = Float32Array.from({ length: 25 }, (_, i) => i), fit = fcS.fit('box', r, sp, Geo.box());
assert.equal(fit.count, 4); assert.deepEqual([...fit.data], Array.from(new Float32Array([...a, ...b, ...c, ...d])));
assert.deepEqual([...fit.spatial], [...sp.slice(0, 5), ...sp.slice(10)]); assert.equal(fcS.fit('box', fit.data, fit.spatial, Geo.box()), null); });
test('the eight Faculty House atlas cells are replaced without disturbing any other lettering', () => { const mk = (u, v, owner) => [...M.transform([199.22, 4, -101.9934]), 1, 1, 1, 1, 8, owner, 0, 0, u, v, .125, .03125];
const legacy = Array.from({ length: 8 }, (_, j) => mk(((j + 4) % 8) * .125, j < 4 ? .375 : .34375, 405)), other = mk(.25, .375, 405), neighbour = mk(.5, .375, 406);
const rows = new Float32Array([...legacy, other, neighbour].flat()), bounds = new Float32Array(50), result = fcS.fit('plane', rows, bounds, Geo.plane());
assert.equal(result.count, 2); assert.deepEqual([...result.data], [...new Float32Array([...other, ...neighbour])]); assert.equal(fcS.fit('plane', result.data, result.spatial, Geo.plane()), null); });
// --- GardenCourtInscriptions ---
const gcSigns = Y.GardenCourtInscriptions, gcParts = collectMap(gcSigns); const gcRow = (x, y, z, id, material) => { const r = new Float32Array(28); r.set(M.transform([x, y, z])); r[20] = material; r[21] = id; return r; };
test('only the two registered printed atlas faces give way to their photographed names', () => { const shape = Geo.plane(); for (const [key, x, z, id] of [['plane', -18.96278, -357.68317, 23], ['v30-plane', -18.33580, -526.18347, 355]]) {
const rows = [gcRow(x, 3.8, z, id, 8), gcRow(x, 3.8, z, 7, 8), gcRow(x + .03, 3.8, z, id, 8), gcRow(x, 3.8, z, id, 6)];
const data = Float32Array.from(rows.flatMap(r => [...r])), bounds = Visibility.prepare(data, shape), fit = gcSigns.fit(key, data, bounds, shape);
assert.equal(fit.geometry, shape); assert.equal(fit.count, 3); assert.deepEqual(fit.data, data.slice(28)); assert.deepEqual(fit.spatial, bounds.slice(5)); assert.equal(gcSigns.fit(key, fit.data, fit.spatial, shape), null); } });
test('Zhifuxuan keeps the transom contact as the wide generic backing is resized to the photographed board', () => { const geo = Geo.box(), rows = gcRow(-18.348684, 3.74, -526.27759, 355, 6);
rows.set(M.transform([-18.348684, 3.74, -526.27759], [1.7, .44, .18], .13605)); const fit = gcSigns.fit('v30-langrun355-sign-backing', rows, Visibility.prepare(rows, geo), geo);
assert.ok(Math.abs(Math.hypot(fit.data[0], fit.data[2]) - 1.29) < .0001 && Math.abs(fit.data[5] - .574) < .0001);
assert.deepEqual(fit.data.slice(8, 16), rows.slice(8, 16)); assert.equal(gcSigns.fit('v30-langrun355-sign-backing', fit.data, fit.spatial, geo), null);
const board = gcParts.get('zhifu355-hall-board').m, reach = Math.hypot(board[12] - rows[12], board[14] - rows[14]); assert.ok(reach < .0951 && reach > .086 && Math.abs(board[13] - rows[13]) < .001); });
test('courtyard-facing gold contours retain islands, inter-character space, and the Huai Xin signature and seal', () => {
for (const [prefix, id, width, separators] of [['huaixin23-gate', 23, 3.7, [.36, .62, .797]], ['zhifu355-hall', 355, 1.29, [.35, .637]]]) { const sign = gcParts.get(prefix + '-inscription'), front = []; assert.equal(sign.p[1], id);
for (let j = 0; j < sign.g.v.length; j += 8) if (sign.g.v[j + 5] > .99) front.push(sign.g.v[j] / width + .5); assert.ok(front.length > 650); for (const gap of separators) assert.ok(front.every(u => Math.abs(u - gap) > .005));
const limits = [0, ...separators, 1]; for (let i = 1; i < limits.length; i++) assert.ok(front.some(u => u > limits[i - 1] && u < limits[i]));
for (let j = 0; j < gcParts.get(prefix + '-gilded-frame').g.v.length; j += 8) assert.ok(gcParts.get(prefix + '-gilded-frame').g.v[j + 5] > .99); }
const seal = gcParts.get('huaixin23-gate-signature-seal'); assert.equal(seal.p[1], 23); for (let i = 0; i < seal.g.v.length; i += 8) assert.ok(seal.g.v[i] > 1.1 && seal.g.v[i + 1] < -.10);
const board = gcParts.get('huaixin23-gate-board').m; assert.ok(board[13] + board[5] / 2 > 4.14); });
// --- HeritageSigns ---
const hModel = Y.HeritageSigns;
test('the correction removes only the two known title planes and preserves neighbouring atlas records', () => {
for (const [key, id, x, y, z] of [['v30-plane', 1, 30.255161, 23.639078, 152.5], ['plane', 760, 125.591003, 6.02, 734.354004]]) { const rows = new Float32Array(84), bounds = new Float32Array(15).map((_, i) => i), g = {};
for (let i = 0; i < 3; i++) { const j = i * 28; rows.set([x, y, z, 1], j + 12); rows[j + 20] = 8; rows[j + 21] = id; }
rows[12] += .35; rows[77] = id + 1; const result = hModel.fit(key, rows, bounds, g); assert.equal(result.count, 2); assert.equal(result.geometry, g);
assert.deepEqual(result.data, Float32Array.from([...rows.subarray(0, 28), ...rows.subarray(56)])); assert.deepEqual(result.spatial, Float32Array.from([...bounds.subarray(0, 5), ...bounds.subarray(10)])); } });
test('the library and south titles have solid relief, outward faces and stable campus axes', () => { const groups = collectMap(hModel); assert.equal(groups.size, 6);
for (const key of ['library-east-cast-calligraphy', 'south-gate-gilt-calligraphy']) { const { v, m, meta } = { v: groups.get(key).g.v, m: groups.get(key).m, meta: groups.get(key).meta }, library = meta[1] === 1;
assert.equal(meta[0], 9); assert.ok(v.length > 12000 && v.length % 24 === 0 && v.every(Number.isFinite) && Math.abs((library ? m[8] : m[10]) - 1) < 1e-7); let maxArea = 0, count = 0, min = Infinity, max = -Infinity;
for (let i = 0; i < v.length; i += 24) { min = Math.min(min, v[i], v[i + 8], v[i + 16]); max = Math.max(max, v[i], v[i + 8], v[i + 16]); if (v[i + 2] !== v[i + 10] || v[i + 2] !== v[i + 18]) continue;
const area = (v[i + 8] - v[i]) * (v[i + 17] - v[i + 1]) - (v[i + 16] - v[i]) * (v[i + 9] - v[i + 1]); assert.ok(area >= -1e-8); maxArea = Math.max(maxArea, area); count++; }
assert.ok(count > 500 && maxArea > .0001 && (library ? max - min > 4.9 && max - min < 5.4 : max - min > 4.0 && max - min < 4.8)); }
assert.ok(Math.max(...groups.get('library-east-bronze-plaque').g.v.filter((_, i) => i % 8 === 0)) < 3, 'the board fits one central bay'); });
test('the volunteer terrace tracing fits the original 2.40 m wood plate', () => { const row = new Float32Array(28); row[20] = 8; row[21] = 57; const fit = hModel.fit('history321-terrace-plaque-plane', row, new Float32Array(5), {});
assert.equal(fit.data[20], 29); assert.equal(fit.data[21], 57); assert.ok(fit.geometry.v instanceof Float32Array && fit.spatial.every(Number.isFinite));
const xs = fit.geometry.v.filter((_, i) => i % 8 === 0), ys = fit.geometry.v.filter((_, i) => i % 8 === 1);
assert.ok(Math.max(...xs) < 1.2 && Math.min(...xs) > -1.2 && Math.max(...ys) < .45 && Math.min(...ys) > -.45 && Math.abs(fit.data[12] + 327.14624) < .001); });
// --- HonghuPortalPlaques ---
const hhRows = collectArr(Y.HonghuPortalPlaques), hhEdge = hhRows.find(r => r.key.endsWith('edge')), hhFaces = hhRows.filter(r => r.key.includes('-face-'));
const hhTris = g => { const out = []; for (let i = 0; i < g.v.length; i += 24) out.push([0, 8, 16].map(j => g.v.slice(i + j, i + j + 3))); return out; };
test('both thin bevelled rims bear on the photographed white pier and stop short of the hexagonal cutout', () => { assert.ok(hhRows.every(r => r.meta[1] === 338 && r.meta[0] === 29)); assert.equal(hhEdge.m[8], -1);
const cutoutLeft = (-362.19 - 360.32) / 2 - .4, depths = new Set(), centres = [2.10, 1.745]; for (const tri of hhTris(hhEdge.g)) for (const [x, y, z] of tri) { const p = M.apply(hhEdge.m, [x, y, z, 1]);
assert.ok(p[2] > -362.19 && p[2] < cutoutLeft && centres.some(cy => Math.abs(y - cy) < .171) && Math.abs(p[0] + 316.74 + z) < .00003); depths.add(z); }
assert.deepEqual([...depths].sort((a, b) => a - b), [0, .0064, .0085]); assert.ok(hhEdge.g.v.some((n, i) => i % 8 === 5 && n > .2 && n < .95), 'inclined rim catches light'); });
test('the photographs cover two complete metal faces in adjacent, non-overlapping shades', () => { const centres = [2.10, 1.745], width = .455, height = .335, area = [0, 0];
const sample = (x, y) => hhFaces.filter(row => hhTris(row.g).some(([a, b, c]) => { const side = (p, q) => (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]); return Math.min(side(a, b), side(b, c), side(c, a)) > 1e-10; }));
let vertexCount = 0; for (const row of hhFaces) { const g = row.g; assert.ok(g.v.length > 0 && g.v.every(Number.isFinite)); vertexCount += g.v.length / 8; for (const [a, b, c] of hhTris(g)) {
for (const p of [a, b, c]) { assert.ok(Math.abs(p[0]) <= width / 2 + .00001 && centres.some(y => Math.abs(y - p[1]) <= height / 2 + .00001)); assert.equal(p[2], .0085); }
const signed = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); assert.ok(signed > 0); area[a[1] > 1.92 ? 0 : 1] += signed / 2; } }
assert.ok(vertexCount < 5000); for (const a of area) assert.ok(Math.abs(a - width * height) < 1e-7); for (const cy of centres) {
for (const x of [-.187, -.113, .041, .193]) for (const y of [-.133, -.041, .021, .143]) assert.equal(sample(x, cy + y).length, 1); assert.ok(sample(-.168, cy + .066)[0].color.slice(1, 3) > sample(.17, cy + .064)[0].color.slice(1, 3)); }
assert.ok(hhFaces.length >= 6 && hhFaces.length <= 10); for (let i = 1; i < hhFaces.length; i++) { const prev = M.color(hhFaces[i - 1].color), cur = M.color(hhFaces[i].color);
assert.ok(cur.every((v, k) => v > prev[k] && v - prev[k] < .023), 'subtle adjacent tones'); } });
// --- InternationalStudiesSigns ---
const sisS = Y.InternationalStudiesSigns, sisParts = collectArr(sisS);
test('three SIS wings have registered west-facing titles and B has a separate north-facing bilingual name', () => { assert.equal(sisParts.length, 8);
for (const [suffix, [x, z]] of Object.entries({ chen: [-296.04, 116.2], valori: [-303.54, 141.55], 'sun-hung-kai': [-300.1, 218.42], school: [-302.7, 136.47] })) {
const part = sisParts.find(p => p.key === 'sis-west-inscriptions-' + suffix); assert.equal(part.meta[1], 120);
const vertices = []; for (let i = 0; i < part.g.v.length; i += 8) vertices.push(M.apply(part.m, [...part.g.v.slice(i, i + 3), 1])); for (const axis of [0, 1, 2]) assert.ok(vertices.every(p => Number.isFinite(p[axis])));
assert.ok(vertices.some(p => Math.hypot(p[0] - x, p[2] - z) < .48) && (suffix === 'school' ? part.m[10] < -.99 : part.m[8] < -.99)); } });
test('only the west A pier and the third window band beneath the B name lose generic assemblies', () => {
const row = (x, y, z, owner = 120, mat = 5) => { const v = new Float32Array(28); v.set(M.transform([x, y, z])); v[20] = mat; v[21] = owner; return Array.from(v); };
const inputs = [row(-296.02, 2.48, 115.42), row(-303.47, 10.54, 143.47), row(-303.47, 6.58, 143.47), row(-303.47, 10.54, 143.47, 119), row(-303.36, 10.54, 148.09), row(-296.02, 2.48, 115.42, 120, 28)];
const rows = new Float32Array(inputs.flat()), bounds = Float32Array.from({ length: 30 }, (_, i) => i), geometry = Geo.box(), out = sisS.fit('box', rows, bounds, geometry); assert.equal(out.count, 4); assert.equal(out.geometry, geometry);
assert.deepEqual(Array.from(out.data), inputs.slice(2).flat()); assert.deepEqual(Array.from(out.spatial), Array.from(bounds.slice(10)));
assert.deepEqual(Array.from(rows), inputs.flat()); assert.equal(sisS.fit('box', out.data, out.spatial, geometry), null); assert.equal(sisS.fit('plane', rows, bounds, geometry), null); });
test('the south stone facing leaves the central glazed entry open', () => { const stone = sisParts.find(p => p.key.endsWith('south-stone'))?.g, grout = sisParts.find(p => p.key.endsWith('south-grout'))?.g; for (const g of [stone, grout]) {
assert.ok(g); let spansLintel = false; for (let i = 0; i < g.v.length; i += 24) { const xs = [g.v[i], g.v[i + 8], g.v[i + 16]], ys = [g.v[i + 1], g.v[i + 9], g.v[i + 17]];
if (Math.min(...xs) < 20 && Math.max(...xs) > 17) { assert.ok(Math.min(...ys) >= 7.77); spansLintel = true; } }
assert.ok(spansLintel); } });
// --- JinguangFacadeLetters ---
const jgLetters = Y.JinguangFacadeLetters, jgParts = {};
jgLetters.emit({ add(key, geometry, transform, colour, parameters) { const points = []; for (let i = 0; i < geometry.v.length; i += 8) points.push(geometry.v.slice(i, i + 6)); jgParts[key.slice('jinguang16-'.length)] = { points, transform, colour, parameters }; } });
const jgRange = (points, axis) => { const values = points.map(p => p[axis]); return [Math.min(...values), Math.max(...values)]; };
test('only the two original material-8 planes are retired, with spatial rows kept aligned', () => {
const placements = [[408.29041, 121.07188, 16, 8], [408.29041, 121.07188, 17, 8], [380, 132, 16, 8], [370.90839, 128.6198, 16, 29], [370.90839, 128.6198, 16, 8]];
const data = new Float32Array(placements.length * 28), spatial = Float32Array.from({ length: placements.length * 5 }, (_, i) => i + .25);
placements.forEach(([x, z, id, material], i) => { const r = data.subarray(28 * i, 28 * (i + 1)); r.fill(i + .5); r[12] = x; r[14] = z; r[20] = material; r[21] = id; });
assert.equal(jgLetters.handles('plane'), true); assert.equal(jgLetters.handles('box'), false); const geometry = {}, result = jgLetters.fit('plane', data, spatial, geometry);
assert.equal(result.count, 3); assert.equal(result.geometry, geometry); assert.deepEqual(result.data, data.slice(28, 112)); assert.deepEqual(result.spatial, spatial.slice(5, 20));
assert.equal(jgLetters.fit('plane', result.data, result.spatial, geometry), null); assert.equal(jgLetters.fit('box', data, spatial, geometry), null); });
test('east relief is on the masonry, south of the first miniature-window frame', () => {
const silver = jgParts.silver.points, returns = jgParts.returns.points, [left, right] = jgRange(silver, 0), [bottom, top] = jgRange(silver, 1), [back, face] = jgRange(returns, 2);
assert.ok(left > .90 && 6.188 - .61 / 2 - right > .70 && bottom > 12 && top < 12.70 && silver.every(p => p[5] > .999)); assert.ok(back > .0205 && face - back > .05 && silver.every(p => Math.abs(p[2] - face) < 1e-6));
const triangles = []; for (let i = 0; i < silver.length; i += 3) triangles.push(jgRange(silver.slice(i, i + 3), 0)); const spans = [];
for (const [min, max] of triangles.sort((a, b) => a[0] - b[0])) { const prev = spans.at(-1); if (!prev || min - prev[1] > .015) spans.push([min, max]); else prev[1] = Math.max(prev[1], max); }
assert.equal(spans.length, 8); });
test('south fascia carries a separate roundel and two lines of open relief lettering', () => {
const metal = jgParts.bronze.points, enamel = jgParts.enamel.points, ink = jgParts.seal.points, lower = metal.filter(p => p[1] < 7), upper = metal.filter(p => p[1] >= 7);
assert.ok(lower.length && upper.length && jgRange(upper, 1)[0] - jgRange(lower, 1)[1] > .03); for (const pts of [metal, enamel, ink]) { const [b, t] = jgRange(pts, 1); assert.ok(b > 6.75 && t < 7.75 && jgRange(pts, 2)[0] > 2.70); }
assert.ok(jgRange(metal, 0)[0] - jgRange(enamel, 0)[1] > .23 && jgRange(ink, 2)[0] > jgRange(enamel, 2)[1] && jgRange(lower, 0)[1] - jgRange(lower, 0)[0] > 4); assert.equal(Object.keys(jgParts).length, 5);
for (const part of Object.values(jgParts)) { assert.deepEqual(Array.from(part.parameters), [29, 16, 0, 0]); assert.ok(part.points.every(p => p.every(Number.isFinite))); } });
// --- JingyuanLibrarySigns ---
const jlSigns = Y.JingyuanLibrarySigns, jlParts = collectMap(jlSigns);
test('the courtyard imprints lie outside their original pier plates and read from the road', () => { const r = 4.730007344283843, c = Math.cos(r), s = Math.sin(r);
for (const [base, art, x, y] of [['jingyuan-six-laboratory-brass', 'jingyuan-six-laboratory-bilingual', -1.43, 2.86], ['jingyuan-six-court-wood', 'jingyuan-six-name', 1.42, 2.66]]) {
const { m: board } = jlParts.get(base), { m, g, meta } = jlParts.get(art), z = (m[12] + 126.7305) * s + (m[14] - 126.4015) * c; assert.equal(meta[1], 170);
assert.ok(Math.abs((m[12] + 126.7305) * c - (m[14] - 126.4015) * s - x) < .00002 && Math.abs(m[13] - y) < .00001 && z > .487); assert.ok((m[12] - board[12]) * s + (m[14] - board[14]) * c > .002 && m[8] < -.99 && g.v.length >= 24 * 80); }
});
test('library foundation stone occupies the first window bay east of the revolving door under the portico', () => {
const title = jlParts.get('ancient-library-foundation-title'), stone = jlParts.get('ancient-library-foundation-stone'), lintel = jlParts.get('ancient-library-lintel-inscription');
assert.equal(title.meta[1], 224); assert.equal(lintel.meta[1], 224); assert.ok(Math.abs(title.m[12] - lintel.m[12] - 6.45) < .018 && title.m[13] < 1.1 && lintel.m[13] > 3.5 && title.m[10] > .99); const [xmin, xmax] = extent(title.g.v, 0);
assert.ok(xmax - xmin < 1.48 && xmax - xmin > .65 && lintel.g.v.length > 24 * 1200 && title.m[14] - stone.m[14] > .012); });
test('all ink faces wind towards the photographed exterior', () => { for (const [key, { g }] of jlParts) { if (!/(?:bilingual$|name$|carved-edge|cloud|inscription|title|lines)/.test(key)) continue; for (let i = 0; i < g.v.length; i += 24) {
const area = (g.v[i + 8] - g.v[i]) * (g.v[i + 17] - g.v[i + 1]) - (g.v[i + 16] - g.v[i]) * (g.v[i + 9] - g.v[i + 1]); assert.ok(Number.isFinite(area) && area >= -1e-6, key); } } });
test('the actual crown profile clears the lintel across the forecourt approach and preserves the attached rotating glass', () => {
const source = (y, height, mat = 9) => { const a = new Float32Array(28); a[0] = 1; a[5] = height; a[10] = 1; a[13] = y; a[15] = 1; a[20] = mat; a[21] = 224; return a; };
const g = { v: [0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0] }, fit = (key, v) => jlSigns.fit('064-revolving-' + key, v, new Float32Array(5), g).data;
const cap = fit('entrance-cyl36_1', source(3.22, .23)), top = cap[13] + cap[5], leaf = fit('entrance-064-revolving-clear-0', source(1.96, 2.67, 44)), transom = fit('entrance-box', source(3.78, .47, 5));
assert.ok(top < 2.83 && cap[13] - .58 > 2.04 && leaf[13] + leaf[5] / 2 > cap[13] - .03 && leaf[13] + leaf[5] / 2 < top && Math.abs(transom[13] + transom[5] / 2 - 3.466) < .001);
for (const distance of [6.5, 8.8, 10]) assert.ok(3.466 - (3.466 - 1.82) * 1.73 / distance - top > .19, 'the complete lower text row is visible from the front approach'); });
test('bronze lettering faces past the continuous stone course and transom mullions stop at its head rail', () => { const sign = jlParts.get('ancient-library-lintel-inscription'), r = Math.atan2(2.232, 57.204);
assert.ok((sign.m[12] + 82.065) * Math.sin(r) + (sign.m[14] - 41.549) * Math.cos(r) - 24.724 > .265 + .02); for (const [y, h] of [[2.12, 3], [2.22, 3.3]]) {
const rows = new Float32Array(28); rows[0] = .08; rows[5] = h; rows[10] = .18; rows[13] = y; rows[15] = 1; rows[20] = 6; rows[21] = 224;
const out = jlSigns.fit('064-revolving-entrance-box', rows, new Float32Array(5), { v: [0, 0, 0, 0, 1, 0, 0, 0] }).data; assert.ok(Math.abs(out[13] - out[5] / 2 - (y - h / 2)) < .00001 && Math.abs(out[13] + out[5] / 2 - 3.411) < .00001); }
});
// --- LangrunCourtPlaques ---
test('Lee Jung Sen Building has its four gilt characters above the south entry and plates to either side', () => {
const meshes = collectMap(Y.LangrunCourtPlaques), back = meshes.get('langrun374-lee-entrance-plaque'), letters = meshes.get('langrun374-lee-entrance-gilding'), frame = Y.Langrun374Porch321.fit;
assert.equal(meshes.size, 4); assert.ok(back.m[10] > .98 && back.m[8] > .1); const x = back.m[12] - frame.origin[0], z = back.m[14] - frame.origin[1];
assert.ok(Math.abs(x * Math.cos(frame.rotation) - z * Math.sin(frame.rotation) - frame.openings.door[0]) < .0001 && x * Math.sin(frame.rotation) + z * Math.cos(frame.rotation) > frame.body.centralFront + .29);
const marked = [false, false, false, false]; for (let i = 0; i < letters.g.v.length; i += 8) { assert.ok(letters.g.v[i + 5] > .99); if (letters.g.v[i + 2] > .005) marked[Math.floor((letters.g.v[i] / 1.40 + .5) * 4)] = true; }
assert.deepEqual(marked, [true, true, true, true]);
for (let i = 0; i < meshes.get('langrun374-lee-jamb-plates').g.v.length; i += 8) assert.ok(Math.abs(meshes.get('langrun374-lee-jamb-plates').g.v[i]) > .9 && meshes.get('langrun374-lee-jamb-plates').g.v[i + 2] < 0); });
// --- LangrunOfficeCouplets ---
const lcPieces = collectArr(Y.LangrunOfficeCouplets), lcGet = suffix => lcPieces.filter(p => p.key.endsWith('-' + suffix));
test('the two couplets occupy the third court south-facing entrance posts', () => { const posts = lcGet('columns'), boards = lcGet('boards')[0], door = lcGet('door')[0];
assert.equal(posts.length, 2); assert.ok(lcPieces.every(p => p.props[1] === 354) && boards.m[10] > .99 && boards.m[8] > .11); for (const [i, x] of [-1.81, 1.81].entries()) { const pt = M.apply(boards.m, [x, 0, 4.33, 1]);
assert.ok(Math.hypot(pt[0] - posts[i].m[12], pt[2] - posts[i].m[14]) < .001 && posts[i].m[13] < 1.06 && posts[i].m[13] + posts[i].m[5] > 4.27); }
assert.equal(door.g.v[2], 4.325); });
test('each gilt inscription stays within its own board from the first to tenth character', () => { const ink = lcGet('calligraphy')[0].g.v, front = Math.max(...lcGet('boards')[0].g.v.filter((_, i) => i % 8 === 2));
for (const center of [-1.81, 1.81]) { const occupied = new Array(10).fill(false); for (let i = 0; i < ink.length; i += 8) { const [x, y, z] = ink.slice(i, i + 3); if (x * center < 0) continue;
assert.ok(Math.abs(x - center) < .141 && y > 1.06 && y < 4.27 && z > front && z < front + .003 && ink[i + 5] > .99); occupied[Math.floor((4.27 - y) / 3.21 * 10)] = true; }
assert.ok(occupied.every(Boolean)); } });
test('the office door and transom use facade glass and stay outside the water pass', () => { const glazing = lcGet('glazing'); assert.equal(glazing.length, 1); assert.equal(glazing[0].props[0], 5);
assert.equal(glazing[0].g.v.length / 24, 10); assert.ok(lcPieces.every(p => p.props[0] !== 4)); });
// --- LiandaInscription ---
const ldPart = Y.LiandaInscription, ldX = -411.3987485, ldZ = -42.5373088;
test('the west-facing title, shaft, joint and stone plinth share one pose', () => { const drawn = []; const engine = { add: (key, g, m, _c, meta) => drawn.push({ key, g, m, meta }) };
Y.LiandaSteleSeat.emit(engine); ldPart.emit(engine); assert.equal(drawn.length, 4); for (const { key, g, m, meta } of drawn) { assert.equal(meta[1], 1115); assert.equal(m[8], -1); assert.ok(Math.abs(m[14] - ldZ) < .0001);
if (key.includes('seat')) continue; assert.ok(g.v.length > 0); for (let i = 0; i < g.v.length; i += 8) { assert.ok(Math.abs(g.v[i]) < .54 && g.v[i + 2] > .19 && g.v[i + 2] < .195 && g.v[i + 5] > .99);
if (key.includes('seal')) assert.ok(g.v[i + 1] > 2.84 && g.v[i + 1] < 3.51); else assert.ok(g.v[i + 1] > .56 && g.v[i + 1] < 2.84); } }
for (const key of ['southwest33-stele', 'southwest1115-seated-joint']) { const rows = new Float32Array(28), bounds = Float32Array.from([ldX, 2, ldZ, 2.8, 1.4]);
rows.set(M.transform([ldX, .1, ldZ])); rows[20] = 10; rows[21] = 1115; const fit = ldPart.fit(key, rows, bounds, {});
assert.equal(fit.data[8], -1); assert.deepEqual(fit.spatial, bounds); assert.equal(ldPart.fit(key, fit.data, bounds, {}), null); } });
test('retires only the complete set of horizontal marks, preserving other rows and their bounds', () => { const rows = new Float32Array(28 * 24), bounds = Float32Array.from({ length: 120 }, (_, i) => i);
for (let j = 0; j < 24; j++) { const n = j * 28; rows.set(M.transform([ldX, .94 + j * .053, ldZ + .196], [.69, .012, .004]), n); rows[n + 20] = 10; rows[n + 21] = j < 22 ? 1115 : 17; }
const result = ldPart.fit('box', rows, bounds, {}); assert.equal(result.count, 2); assert.deepEqual(result.data, rows.slice(22 * 28)); assert.deepEqual(result.spatial, bounds.slice(22 * 5));
assert.equal(ldPart.fit('box', rows.subarray(28), bounds.subarray(5), {}), null); });
// --- LuceWindowNotice ---
test('the pavilion warning fits the photographed sill with outward-facing ink', () => { const batches = collectArr(Y.LuceWindowNotice); assert.equal(batches.length, 3); for (const { v, m, meta } of batches) {
assert.equal(meta[1], 144); assert.ok(m[8] < -.69 && m[10] < -.71); for (let i = 0; i < v.length; i += 8) assert.ok(Math.abs(v[i]) <= .146 && Math.abs(v[i + 1]) <= .085 && v[i + 5] > .99); } });
