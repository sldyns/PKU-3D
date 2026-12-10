'use strict';
const { test, assert, fs, path, vm, crypto, zlib, ...H } = require('./helpers/vm-harness.cjs'); const walkEnv = H.loadWalkEnv(); const { Y, T } = walkEnv; const { M, Geo, Visibility } = Y;
const digest = v => crypto.createHash('sha256').update(Buffer.from(v.buffer, v.byteOffset, v.byteLength)).digest('hex');
// --- BellPavilion ---
const bpCentre = Y.CAMPUS.features.find(f => f.properties.pickId === 1109).properties.centre; const bpGroups = new Map();
Y.BellPavilion.emit({ add(key, g, m, _c, meta) { if (!bpGroups.has(key)) bpGroups.set(key, []); bpGroups.get(key).push({ g, m, meta }); } }, bpCentre);
const bpApothem = (4.37 + .033) * Math.sqrt(3) / 2, bpDatum = T.objectHeight(1109, ...bpCentre); const bpPoint = v => [bpCentre[0] + (bpApothem + v) * Math.sqrt(3) / 2, bpCentre[1] - (bpApothem + v) / 2]; function bpHighest(mesh, p) {
let high = null; for (let i = 0; i < mesh.length; i += 24) { const x = mesh[i], z = mesh[i + 2], dx = mesh[i + 8] - x, dz = mesh[i + 10] - z, ex = mesh[i + 16] - x, ez = mesh[i + 18] - z, det = dx * ez - dz * ex; if (det >= -1e-9) continue;
const s = ((p[0] - x) * ez - (p[1] - z) * ex) / det, t = (dx * (p[1] - z) - dz * (p[0] - x)) / det;
if (Math.min(s, t, 1 - s - t) >= -1e-6) high = Math.max(high ?? -Infinity, mesh[i + 1] + s * (mesh[i + 9] - mesh[i + 1]) + t * (mesh[i + 17] - mesh[i + 1])); }
return high; }
test('graded masonry supplies two physical treads between the sloping walk and retained deck', () => { const warp = key => T.warp(key, bpGroups.get(key)[0].g).v;
const apron = warp('site-walk-bell-apron'), stairs = warp('site-steps-bell-entrance'); const h = [bpHighest(apron, bpPoint(.91)), bpHighest(stairs, bpPoint(.60)), bpHighest(stairs, bpPoint(.19)), bpDatum + .83];
assert.ok(h.every(Number.isFinite)); for (let i = 1; i < h.length; i++) assert.ok(h[i] - h[i - 1] > .18 && h[i] - h[i - 1] < .21, 'rise ' + i);
const edge = bpPoint(3.375); assert.ok(Math.abs(bpHighest(apron, edge) - T.ground(...edge) - .065) < .012); assert.equal(bpHighest(stairs, bpPoint(.80)), null);
assert.equal(bpHighest(stairs, [bpCentre[0], bpCentre[1] + bpApothem + .20]), null); });
test('bronze shell and repeated relief keep the same ownership, transform and registered surfaces', () => { const row = new Float32Array(28); row.set(M.transform([bpCentre[0], 2.16, bpCentre[1]])); row.set([1, 1, 1, 1, 22, 1109], 16);
const original = row.slice(), shell = Geo.cylinder(8), cast = Y.BellPavilion.fit('v10-hollow-bell', row, shell); assert.equal(cast.geometry, shell); assert.equal(cast.count, 1); assert.equal(cast.data[20], 37);
const upper = Y.BellPavilion.fit('bell1109-fitted-relief', row, shell), lower = bpGroups.get('bell-wave-panels'); assert.equal(upper.count, 6); assert.equal(lower.length, 8); assert.ok(lower.every(p => p.g === lower[0].g));
assert.equal(upper.spatial.length, 5 * upper.count); assert.deepEqual(row, original);
for (let i = 0; i < upper.data.length; i += 28) assert.deepEqual(upper.data.slice(i + 12, i + 16), row.slice(12, 16)) || assert.equal(upper.data[i + 21], 1109); const v = upper.geometry.v;
for (let i = 0; i < v.length; i += 8) assert.ok(v[i + 1] > 1.20 && v[i + 1] < 2.23 && Math.abs(Math.hypot(...v.subarray(i + 3, i + 6)) - 1) < 2e-6 && v[i] * v[i + 3] + v[i + 2] * v[i + 5] > 0);
for (const group of [...lower, ...bpGroups.get('bell-cast-signs')]) assert.equal(group.m[13], row[13]); });
test('adjacent cast and stone triangles can share every common position and normal in the lossless index', () => { const row = new Float32Array(28); row.set(M.identity()); row[21] = 1109;
const meshes = [Y.BellPavilion.fit('bell1109-fitted-relief', row, Geo.box()).geometry, ...['bell-wave-panels', 'bell-cast-signs', 'site-walk-bell-apron', 'site-steps-bell-entrance'].map(k => bpGroups.get(k)[0].g)]; for (const g of meshes) {
const vertices = new Float32Array(g.v), attrs = new Map(); for (let i = 0; i < vertices.length; i += 8) { const pt = vertices.subarray(i, i + 6).join(','), uv = vertices.subarray(i + 6, i + 8).join(',');
if (attrs.has(pt)) assert.equal(attrs.get(pt), uv); attrs.set(pt, uv); }
assert.ok(attrs.size < vertices.length / 8 * .9); } });
test('both public approaches face the opening and adapt the viewing distance for portrait', () => { const dist = a => Math.hypot(a.p[0] - bpCentre[0], a.p[1] - bpCentre[1]); for (const aspect of [1.45, 390 / 844]) {
const entry = Y.BellPavilion.approach(false, aspect), bell = Y.BellPavilion.approach(true, aspect); assert.ok(dist(entry) > dist(bell) + 2 && dist(bell) > 1.6);
for (const q of [entry, bell]) assert.ok(Number.isFinite(q.pitch) && Math.abs(q.yaw + 2 * Math.PI / 3) < 1e-6); }
assert.ok(dist(Y.BellPavilion.approach(true, 390 / 844)) > dist(Y.BellPavilion.approach(true, 1.45)) + .8); });
// --- CaiPortraitFinish ---
const caiFinish = Y.CaiPortraitFinish, caiParts = new Map(); caiFinish.emit({ add(key, g, m, _c, meta) { assert.ok(!caiParts.has(key)); caiParts.set(key, { g, m, meta }); } });
const limits = (g, axis) => { let lo = Infinity, hi = -Infinity; for (let i = axis; i < g.v.length; i += 8) { lo = Math.min(lo, g.v[i]); hi = Math.max(hi, g.v[i]); } return [lo, hi]; };
const caiRec = (id = 1104, scale = [1, 1, 1], mat = 37) => new Float32Array([...M.transform([-211.7673, .10, -151.562], scale), .26, .29, .25, 1, mat, id, 0, 0, 0, 0, 1, 1]);
test('the two marble courses, neck, black paving and gilding share the monument datum and pick owner', () => {
const base = caiParts.get('cai1104-polished-black-plinth'), stone = caiParts.get('cai1104-marble-pedestal'), gold = caiParts.get('cai1104-xu-deheng-gilding'); assert.equal(caiParts.size, 3); for (const { g, m, meta } of caiParts.values()) {
assert.equal(meta[1], 1104); H.approx(m[13], .10, 1e-5); H.approx(m[12], -211.76732, 3e-5); H.approx(m[14], -151.56206, 3e-5); assert.ok(g.v.every(Number.isFinite));
for (let i = 0; i < g.v.length; i += 24) assert.ok(Math.hypot(...M.cross(M.sub(g.v.slice(i + 8, i + 11), g.v.slice(i, i + 3)), M.sub(g.v.slice(i + 16, i + 19), g.v.slice(i, i + 3)))) > 1e-10); }
H.approx(limits(base.g, 1)[0], 0, 1e-5); H.approx(limits(base.g, 0)[1] - limits(base.g, 0)[0], 2.54, 1e-5); H.approx(limits(base.g, 1)[1], limits(stone.g, 1)[0], 1e-5); H.approx(limits(stone.g, 1)[1] - .32, 2.20, 1e-5);
H.approx(limits(stone.g, 2)[1], limits(gold.g, 2)[0], 1e-5); H.approx(limits(gold.g, 2)[1], .4024, 1e-5); const ink = Array.from({ length: gold.g.v.length / 8 }, (_, j) => gold.g.v[j * 8 + 1]);
for (const [lo, hi] of [[1.592, 1.65], [1.76, 1.86], [1.89, 2.12]]) assert.ok(ink.some(y => y > lo && y < hi)); });
test('removing the stock label and cuboid preserves neighboring rows, bounds and new furniture', () => { for (const [key, scale, mat] of [['box', [2.7, 2.4, 2.4], 10], ['plane', [2.1, .52, 1], 8]]) {
const rows = [caiRec(198, scale, mat), caiRec(1104, [.20, .1, .35], mat), caiRec(1104, scale, mat), caiRec(1105, scale, mat)];
const data = new Float32Array(rows.flatMap(a => Array.from(a))), bounds = Float32Array.from({ length: 20 }, (_, i) => 12 + i), g = Geo.box(); const fixed = caiFinish.fit(key, data, bounds, g);
assert.equal(fixed.geometry, g); assert.equal(fixed.count, 3); assert.equal(fixed.data.length, 84); assert.deepEqual(Array.from(fixed.data), [...rows[0], ...rows[1], ...rows[3]]);
assert.deepEqual(Array.from(fixed.spatial), [...bounds.slice(0, 10), ...bounds.slice(15)]); assert.equal(caiFinish.fit(key, fixed.data, fixed.spatial, g), null); } });
test('the new cast keeps its photo-registered asymmetric face, collar, sleeves and lower casting edge', () => {
const input = caiRec(1104, [.999772, 1, 1.0162003]), f = caiFinish.fit('cai1104-registered-bronze', input, new Float32Array(5), Geo.box()), g = f.geometry, v = g.v;
assert.equal(v.length / 24, 32000); assert.equal(f.count, 1); assert.equal(f.data[21], 1104); assert.equal(f.data[20], 37);
H.approx(limits(g, 0)[1] - limits(g, 0)[0], 1.20, 1e-5); H.approx(limits(g, 1)[1], 1.16, 1e-5); H.approx(limits(g, 1)[0], 0, 1e-5); H.approx(f.data[13], .10 + .32 + 2.20, 1e-5); H.approx(f.data[0], 1, 1e-5); H.approx(f.data[10], 1, 1e-5);
H.approx(f.data[12], input[12], 1e-5); H.approx(f.data[14], input[14], 1e-5); assert.equal(caiFinish.fit('cai1104-registered-bronze', f.data, f.spatial, g), null); const depth = (x, y) => { let z = -Infinity;
for (let i = 0; i < v.length; i += 24) { const dx = x - v[i], dy = y - v[i + 1], sx = v[i + 8] - v[i], sy = v[i + 9] - v[i + 1], tx = v[i + 16] - v[i], ty = v[i + 17] - v[i + 1], det = sx * ty - tx * sy; if (Math.abs(det) < 1e-9) continue;
const a = (dx * ty - dy * tx) / det, b = (sx * dy - sy * dx) / det; if (a >= 0 && b >= 0 && a + b <= 1) z = Math.max(z, v[i + 2] + a * (v[i + 10] - v[i + 2]) + b * (v[i + 18] - v[i + 2])); }
return z; }; for (const [x, y, z] of [[0, .90, .23145], [-.075, .95, .21574], [.075, .95, .19711], [.026, .59, .15155], [-.07, .61, .15810], [-.34, .36, .18700], [.43, .27, .09475], [-.20, .123, .34519]]) H.approx(depth(x, y), z, .00008);
});
test('the native untextured surface repacks losslessly within the standard upload bounds', () => { const v = Y.CaiPortraitSurface.geometry().v, raw = Buffer.from(v.buffer, v.byteOffset, v.byteLength), unique = new Set();
for (let i = 0; i < v.length; i += 8) { H.approx(Math.hypot(v[i + 3], v[i + 4], v[i + 5]), 1, .000001); assert.equal(v[i + 6], 0); assert.equal(v[i + 7], 0); unique.add(raw.toString('hex', i * 4, i * 4 + 32)); }
assert.equal(unique.size, 20740); assert.equal(unique.size * 32, 663680); assert.equal(v.length / 8 * 2, 192000); assert.equal(digest(raw), '6b2ec043935471d6438975e45665e4c959a29fabcdc09ea5bbf718347a7a988e'); });
// --- HaiyantangDisplay ---
const hyH = Y.HaiyantangDisplay, hyOrig = Y.Heritage1121Fit311, hyBins = new Map(); hyH.emit({ add(key, g, m, _c, meta) { assert.ok(!hyBins.has(key)); hyBins.set(key, { g, m, meta }); } });
const hyMap = (p, u, v) => [p.x + u * Math.cos(p.yaw) + v * Math.sin(p.yaw), p.z - u * Math.sin(p.yaw) + v * Math.cos(p.yaw)];
test('the two original stones, all four independent shields and their foundations use distinct local ground contacts', () => { const beds = [], terrain = (x, z) => .57 - .062 * (x + 452) + .012 * (z + 79);
for (const [i, p] of hyH.pieces.entries()) { const old = hyOrig.pieces[i]; assert.deepEqual([p.x, p.z, p.length, p.width, p.height], [old.x, old.z, old.L, old.D, old.H]); assert.ok(Math.abs(old.r - p.yaw) < 1e-9);
const seat = hyH.support(p, terrain), r = p.length / 2 + .145, w = p.width / 2 + .097;
for (const u of [-r, 0, r]) for (const z of [-w, 0, w]) { const soil = terrain(...hyMap(p, u, z)) + .02; assert.ok(seat.top >= soil + .07299 && seat.bottom < soil); }
for (const part of ['311-root315', 'carving315--1', 'carving315-1']) { const key = 'haiyantang1121-' + p.name + '-' + part, m = new Float32Array(28); m.set(M.transform([p.x, 0, p.z], [1, 1, 1], p.yaw));
const before = m.slice(); assert.equal(hyH.place(key, m, 0, terrain), seat.top); assert.deepEqual(m, before); }
for (const side of [-1, 1]) { const [x, z] = hyMap(p, side * (p.length / 2 - .05), 0), rows = new Float32Array(28); rows.set(M.transform([x, p.height * .93, z], [.1, p.height * .14, p.width * .96], p.yaw));
const dy = hyH.place('box', rows, 0, terrain); assert.ok(Math.abs(dy + rows[13] + rows[5] / 2 - seat.top) < .00001 && Math.abs(dy + rows[13] - rows[5] / 2 - seat.bottom) < .00001 && Math.abs(Math.hypot(rows[0], rows[2]) - r) < .00001);
const [cx, cz] = hyMap(p, side * r / 2, 0); assert.ok(Math.hypot(rows[12] - cx, rows[14] - cz) < .00004); }
beds.push(seat.top); }
assert.ok(Math.abs(beds[0] - beds[1]) > .25); });
test('one uncapped ventilated hood covers each gutter, with no doubled panes or collision across the road', () => {
const road = H.readJSON('data/campus.json').features.find(f => f.properties.id === 'way/240825496'), axis = road.geometry.coordinates;
const nearest = p => Math.min(...axis.slice(1).map((b, i) => { const a = axis[i], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dz); }));
for (const p of hyH.pieces) { const panes = [...hyBins].filter(([k, b]) => k.includes(p.name) && b.meta[0] === 44); assert.equal(panes.length, 3); let count = 0; const faces = new Set(); for (const [key, { g, m, meta }] of panes) {
assert.equal(meta[1], 1121); assert.equal(hyH.wall(key), !key.endsWith('roof')); for (let i = 0; i < g.v.length; i += 24) { const tri = [0, 8, 16].map(j => g.v.slice(i + j, i + j + 3)), sig = tri.map(v => v.join(',')).sort().join(';');
assert.ok(!faces.has(sig)); faces.add(sig); assert.ok(Math.max(...tri.map(v => v[0])) - Math.min(...tri.map(v => v[0])) > p.length);
for (const v of tri) { const [x, , z] = M.apply(m, [...v, 1]); assert.ok(nearest([x, z]) > road.properties.width / 2); }
count++; } }
assert.equal(count, 22); assert.ok(hyH.wall('haiyantang1121-' + p.name + '-311-root315')); const carved = hyBins.get('haiyantang-display-' + p.name + '-leaf-ends'); assert.equal(carved.meta[0], 10); assert.ok(carved.g.v.length > 0);
let attached = false, raised = false; for (let i = 0; i < carved.g.v.length; i += 8) { const d = Math.abs(carved.g.v[i]) - p.length / 2; attached ||= d < 0; raised ||= d > .015;
assert.ok(d > -.002 && Math.abs(carved.g.v[i + 2]) > p.width * .2 && carved.g.v[i + 1] < p.height * .5); }
assert.ok(attached && raised); } });
// --- HuabiaoEnclosures ---
test('each huabiao retains its own carving inside a shared guard and four-post stone enclosure', () => {
const rows = new Map(), builder = Object.assign(Object.create(Y.Builder.prototype), { cache: {}, origin: [0, 0, 0], rotation: 0, id: 0, anim: 0, solidAreas: [], mapBuildings: [], noPlant() {}, e: {
add: (key, g, matrix, color, meta) => { const id = meta[1]; if (!rows.has(id)) rows.set(id, new Map()); rows.get(id).set(key, { g, matrix, color, material: meta[0] }); } } });
for (const [pickId, id] of [[1107, 'node/8074560691'], [1106, 'node/4754165059']]) { const site = Y.HERITAGE31.find(v => v.id === id);
Y.Heritage31.render(builder, { properties: { pickId, id, centre: site.centre, rotation: site.rotation } }); }
const north = rows.get(1107), south = rows.get(1106); assert.ok(north.has('northhuabiao1107-dragon-shaft') && north.has('heritage1107-cloud-closed')); assert.ok(south.has('v9-huabiao-cloud') && south.has('southhuabiao1106-lotus-band'));
for (const key of ['huabiao-stone-enclosure', 'huabiao-twin-guard']) { assert.strictEqual(north.get(key).g, south.get(key).g); assert.notEqual(north.get(key).matrix[0], south.get(key).matrix[0]); }
for (const [id, group] of rows) { assert.ok(group.has('huabiao-west-panel-' + id)); const guard = group.get('huabiao-twin-guard'), m = guard.matrix, centre = [m[12], m[14]], poly = Y.HuabiaoEnclosures.footprint(id, centre);
const visual = Math.max(...guard.g.v.filter((_, i) => i % 8 === 0)) * m[0], collision = Math.max(...poly.coordinates[0].map(p => p[0])) - centre[0];
assert.ok(Math.abs(collision - visual) < 1e-5 && guard.material === 9 && group.get('huabiao-stone-enclosure').material === 10); } });
// --- KaiyuanXiezhi ---
test('the Kaiyuan west-gate sculpture has one picking record and its four feet meet a solid cap', () => { const { ctx, Y: cY } = H.loadIndexChain({ until: 'src/scene-v29.js' }), old = { ...cY.CAMPUS, features: cY.CAMPUS.features.slice() };
H.loadScripts(ctx, ['m2c1-runtime-landmarks', 'm2c1-runtime-site']); assert.equal(old.features.some(f => f.properties.pickId === 1346), false); const added = cY.CAMPUS.features.slice(old.features.length);
assert.equal(added.filter(f => f.properties.pickId === 1346).length, 1); const props = cY.KaiyuanXiezhi.feature.properties, [x, z] = props.centre, bld = old.features.find(f => f.properties.pickId === 102);
assert.ok(x < bld.properties.bounds[0] - 8 && z < bld.properties.centre[1] - 20); const roadway = old.features.find(f => f.properties.id === 'way/33278312'), road = roadway.geometry.coordinates, [sx, sz] = props.walkApproach.p;
assert.ok(road.slice(1).some(([bx, bz], i) => { const [ax, az] = road[i], dx = bx - ax, dz = bz - az; return Math.abs(dx * (sz - az) - dz * (sx - ax)) < 1e-5 && (sx - ax) * (sx - bx) + (sz - az) * (sz - bz) <= 0; }));
assert.ok(x - sx > 4.5 && x - sx < 8); const rows = new Map(), plantRows = []; cY.Landscape42 = { elevation: () => .14 };
cY.KaiyuanXiezhi.emit({ add(key, geometry, matrix, _c, flags) { if (key === 'kaiyuan-xiezhi-planting') plantRows.push({ geometry, matrix, flags }); else rows.set(key, { geometry, matrix, flags }); } });
assert.equal(plantRows.length, 16); const planting = plantRows[0].geometry; assert.equal(planting.v.length / 24, 320); assert.equal(new Set(plantRows.map(r => [r.matrix[12], r.matrix[14]].join(','))).size, 16);
const seg = road.findIndex((pt, i) => i + 1 < road.length && pt[1] >= sz && road[i + 1][1] <= sz); assert.ok(seg >= 0);
const ribbon = cY.Geo.ribbon(road, roadway.properties.width, .12).v, off = seg * 48, ax = ribbon[off], az = ribbon[off + 2], bx = ribbon[off + 8], bz = ribbon[off + 10]; assert.ok(ax > road[seg][0] && bx > road[seg + 1][0]);
const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz); let clearance = Infinity; for (const row of plantRows) { assert.equal(row.geometry, planting); assert.equal(row.flags[1], 1346); for (let i = 0; i < planting.v.length; i += 8) {
const [vx, , vz] = cY.M.apply(row.matrix, [planting.v[i], planting.v[i + 1], planting.v[i + 2], 1]), along = ((vx - ax) * dx + (vz - az) * dz) / (len * len);
assert.ok(along >= 0 && along <= 1); clearance = Math.min(clearance, (dx * (vz - az) - dz * (vx - ax)) / len); } }
assert.ok(clearance > 1.20); assert.equal(rows.size, 2); const base = rows.get('kaiyuan-xiezhi-plinth'), animal = rows.get('kaiyuan-xiezhi-animal');
for (const row of [base, animal]) { assert.equal(row.flags[1], 1346); assert.deepEqual(Array.from(row.matrix).slice(12, 15).map(k => Math.round(100 * k)), [Math.round(100 * x), -6, Math.round(100 * z)]); }
assert.deepEqual(Array.from(animal.matrix), Array.from(base.matrix)); assert.equal(animal.geometry.v.length / 24, 1200); const xyz = g => { const r = []; for (let i = 0; i < g.v.length; i += 8) r.push(g.v.slice(i, i + 3)); return r; };
const feet = xyz(animal.geometry), cap = Math.max(...xyz(base.geometry).map(p => p[1])); assert.ok(Math.abs(Math.min(...feet.map(p => p[1])) - cap) < .001 && Math.abs(Math.max(...feet.map(p => p[1])) - cap - 2.14) < .002);
for (const u of [-1, 1]) for (const v of [-1, 1]) { const foot = feet.filter(p => u * p[0] > .18 && v * p[2] > .25); assert.ok(foot.length > 0 && Math.min(...foot.map(p => p[1])) < cap + .003); }
assert.ok(feet.filter(p => p[1] < cap + .105).every(p => Math.abs(p[0]) < 1.07 && Math.abs(p[2]) < 1.43)); assert.equal(cY.KaiyuanXiezhiShape(), cY.KaiyuanXiezhiShape()); });
// --- LiPortraitFinish ---
const liEnv = (() => { const lY = { CAMPUS: H.readJSON('data/campus.json'), Builder: class {}, Heritage31: { render() {} }, Landscape42: { elevation: () => 0 } }; const lCtx = H.createContext({ YY: lY });
H.loadScripts(lCtx, ['math', 'geometry', 'visibility', 'core/builder-kit', 'heritage-data', 'models']);
// Keep mesh hook for liDazhao33 portrait capture
lY.Architecture30 = { render() {} }; const meshes = {}; lY.Builder.prototype.liDazhao33 = function () {}; lY.Builder.prototype.geo = (_k, make) => make(); lY.Builder.prototype.mesh = function (k, g, x, y, z, sx, sy, sz, col, mat) {
const rows = new Float32Array(28); rows.set(lY.M.transform([x, y + .12, z], [sx, sy, sz])); rows.set(lY.M.color(col), 16); rows.set([1, mat, 1111], 19); meshes[k] = { g, rows }; }; H.loadScripts(lCtx, ['m2c1-bake-heritage']);
lY.Builder.prototype.liDazhao33 = function () {}; H.loadScripts(lCtx, ['m2b-stage1-details', 'm2b-monuments-pavilion']); new lY.Builder().liDazhao33();
const P = lY.LiPortraitFinish, emitted = {}; P.emit({ add: (k, g, m, col, meta) => { emitted[k] = { g, m, col, meta }; } }); return { lY, meshes, P, emitted }; })(); const liExtent = (v, m) => {
const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
for (let i = 0; i < v.length; i += 8) { const p = liEnv.lY.M.apply(m, [v[i], v[i + 1], v[i + 2], 1]); for (let j = 0; j < 3; j++) { lo[j] = Math.min(lo[j], p[j]); hi[j] = Math.max(hi[j], p[j]); } }
return { lo, hi }; };
test('the photographed shoulder tips and crown meet published 1.20 by 1.16 m bronze dimensions', () => { const { lY, meshes, P, emitted } = liEnv; let minY = Infinity, maxY = -Infinity, width = 0, old = 0, now = 0;
for (const [key, { rows, g }] of Object.entries(meshes)) { assert.ok(P.handles(key)); const res = P.fit(key, rows, lY.Visibility.prepare(rows, g), g);
assert.ok(res && res.count === 1 && res.data[21] === 1111 && P.fit(key, res.data, res.spatial, res.geometry) === null && res.geometry.v.every(Number.isFinite));
const b = liExtent(res.geometry.v, res.data); minY = Math.min(minY, b.lo[1]); maxY = Math.max(maxY, b.hi[1]); width = Math.max(width, b.hi[0] - b.lo[0]); old += g.v.length / 24; now += res.geometry.v.length / 24; }
H.approx(minY, 2.519, 1e-5); H.approx(maxY - minY, 1.16, 1e-5); H.approx(width, 1.20, 1e-5); assert.ok(now + Object.values(emitted).reduce((n, t) => n + t.g.v.length / 24, 0) < old); });
test('only the four existing Li pedestal rows are considered and its measured seat starts above the terrace', () => { const { lY, P } = liEnv, g = lY.Geo.box();
const box = (h, y, id) => { const r = new Float32Array(28); r.set(lY.M.transform([0, y + (id === 1111 ? .12 : 0), 0], [1, h, 1])); r[20] = 10; r[21] = id; return r; };
const rows = Float32Array.from([...box(1.4, 1.07, 1112), ...box(.2, .10, 1111), ...box(.18, .29, 1111), ...box(1.4, 1.07, 1111), ...box(.14, 1.83, 1111)]); const bounds = lY.Visibility.prepare(rows, g), fit = P.fit('box', rows, bounds, g);
assert.deepEqual(fit.data.slice(0, 56), rows.slice(0, 56)); assert.deepEqual(fit.spatial.slice(0, 10), bounds.slice(0, 10));
const foot = liExtent(g.v, fit.data.subarray(56)), top = liExtent(g.v, fit.data.subarray(112)), tread = liExtent(g.v, fit.data.subarray(28));
H.approx(tread.hi[1] - foot.lo[1], .001, 1e-5); H.approx(foot.lo[1], .319, 1e-5); H.approx(top.hi[1] - foot.lo[1], 2.2, 1e-5); assert.equal(P.fit('box', fit.data, fit.spatial, fit.geometry), null); });
test('only the three-character atlas plane is retired and real gilded letters and wire glasses are native selectable geometry', () => {
const { lY, P, emitted } = liEnv, g = lY.Geo.box(), box = (h, y, id) => { const r = new Float32Array(28); r.set(lY.M.transform([0, y + (id === 1111 ? .12 : 0), 0], [1, h, 1])); r[20] = 10; r[21] = id; return r; };
const rows = Float32Array.from([...box(1, 0, 11), ...box(1, 0, 1111)]); rows[48] = 8; const fit = P.fit('plane', rows, lY.Visibility.prepare(rows, g), g);
assert.deepEqual(fit.data, rows.subarray(0, 28)); assert.equal(P.fit('plane', fit.data, fit.spatial, g), null); const ink = emitted['li1111-gilded-dedication']; assert.equal(ink.meta[0], 29);
const z = liExtent(ink.g.v, lY.M.identity()); assert.ok(z.lo[2] <= .48 && z.hi[2] > .48 && z.hi[2] - .48 < .003);
for (const part of Object.values(emitted)) assert.ok(part.meta[1] === 1111 && part.g.v.every(Number.isFinite) && part.g.v.length > 24); assert.equal(P.handles('site-walk-li1111-court'), false); });
test('cast eye slits are narrower than the previous almond and the mouth and nose are sculpted into the retained face', () => {
const { lY, P, meshes } = liEnv, g = meshes['li318-eye-volume-1'], r = P.fit('li318-eye-volume-1', g.rows, lY.Visibility.prepare(g.rows, g.g), g.g);
const eye = liExtent(r.geometry.v, lY.M.identity()), old = liExtent(g.g.v, lY.M.identity()), ratio = (eye.hi[1] - eye.lo[1]) / (old.hi[1] - old.lo[1]); assert.ok(ratio > .60 && ratio < .68);
const h = meshes['li318-portrait-continuous'], f = P.fit('li318-portrait-continuous', h.rows, lY.Visibility.prepare(h.rows, h.g), h.g);
const near = (v, x, y) => { let best = Infinity, z = 0; for (let i = 0; i < v.length; i += 8) { if (v[i + 2] < .015) continue; const d = (v[i] - x) ** 2 + (v[i + 1] - y) ** 2; if (d < best) { best = d; z = v[i + 2]; } } return z; };
for (const [x, y, sign] of [[.123, .901, 1], [.078, 1.016, 1], [.072, .977, -1], [0, .753, 1], [0, .774, -1]]) assert.ok(sign * (near(f.geometry.v, x, y) - near(h.g.v, x, y)) > .002); });
test('separately emitted wire rims surround both inherited eyes in the heritage and landscape coordinate systems', () => {
const { lY, P, meshes, emitted } = liEnv, frame = emitted['li1111-cast-spectacles'], { centre, rotation } = lY.CAMPUS.features.find(q => q.properties.pickId === 1111).properties;
const rim = liExtent(frame.g.v, lY.M.multiply(lY.M.inverse(lY.M.transform([centre[0], 0, centre[1]], [1, 1, 1], rotation)), frame.m)); for (const key of ['li318-eye-volume--1', 'li318-eye-volume-1']) {
const { g, rows } = meshes[key], fit = P.fit(key, rows, lY.Visibility.prepare(rows, g), g), eye = liExtent(fit.geometry.v, fit.data), y = (eye.lo[1] + eye.hi[1]) / 2;
assert.ok(rim.lo[1] < y - .02 && rim.hi[1] > y + .015 && Math.abs((rim.lo[1] + rim.hi[1]) / 2 - y) < .020); } });
test('the cropped fringe has a visible frontal band and continues down both temples', () => {
const { lY, P, meshes } = liEnv, { g, rows } = meshes['li318-swept-hair'], hair = P.fit('li318-swept-hair', rows, lY.Visibility.prepare(rows, g), g).geometry.v; let front = Infinity, left = Infinity, right = Infinity, top = -Infinity;
for (let i = 0; i < hair.length; i += 8) { const [x, y, z] = hair.slice(i, i + 3); if (z > .03 && Math.abs(x) < .013) front = Math.min(front, y); if (z > 0 && z < .030 && x < 0) left = Math.min(left, y); if (z > 0 && z < .030 && x > 0) right = Math.min(right, y); top = Math.max(top, y); }
const band = (top - front) / (top - .626); assert.ok(band > .115 && band < .16 && left < front - .085 && right < front - .085); });
test('both moustache roots meet beneath the nose and taper to an upturned point', () => { const { lY, P, meshes } = liEnv; for (const side of [-1, 1]) {
const key = 'li318-moustache-' + side, { g, rows } = meshes[key], v = P.fit(key, rows, lY.Visibility.prepare(rows, g), g).geometry.v;
const section = u => { const target = .001 + .15 * u, ys = []; for (let i = 0; i < v.length; i += 8) if (Math.abs(side * v[i] - target) < .0001) ys.push(v[i + 1]); assert.ok(ys.length); return [Math.min(...ys), Math.max(...ys)]; };
const root = section(0), full = section(6 / 28), curve = section(21 / 28), tip = section(1); assert.ok(root[1] - root[0] > .010 && full[1] - full[0] > .040 && tip[1] - tip[0] < .0001 && tip[0] > (curve[0] + curve[1]) / 2 + .007); } });
test('the bridge, alae and closed lips have distinct side depths and the moustache margins return to skin', () => {
const { P, meshes } = liEnv, { g, rows } = meshes['li318-portrait-continuous'], head = P.fit('li318-portrait-continuous', rows, null, g).geometry.v; const depth = (x, y) => { let z = -Infinity; for (let i = 0; i < head.length; i += 24) {
const ax = head[i], ay = head[i + 1], bx = head[i + 8] - ax, by = head[i + 9] - ay, cx = head[i + 16] - ax, cy = head[i + 17] - ay, det = bx * cy - by * cx; if (Math.abs(det) < 1e-12) continue;
const u = ((x - ax) * cy - (y - ay) * cx) / det, v = (bx * (y - ay) - by * (x - ax)) / det;
if (u >= -1e-6 && v >= -1e-6 && u + v <= 1.000001) z = Math.max(z, head[i + 2] + u * (head[i + 10] - head[i + 2]) + v * (head[i + 18] - head[i + 2])); }
assert.ok(Number.isFinite(z)); return z; }; assert.ok(depth(0, .930) - depth(.034, .930) > .035);
for (const side of [-1, 1]) assert.ok(depth(side * .049, .854) - depth(side * .066, .854) > .035 && depth(side * .049, .854) - depth(side * .049, .837) > .030); const closure = depth(0, .775), upper = depth(0, .785), lower = depth(0, .765);
assert.ok(upper - closure > .008 && lower - closure > .009 && Math.abs(upper - lower) < .012); for (const side of [-1, 1]) { const key = 'li318-moustache-' + side, m = meshes[key], v = P.fit(key, m.rows, null, m.g).geometry.v;
for (const column of [2, 7, 14, 21, 27]) { const ys = new Map(), x = side * (.001 + .150 * column / 28); for (let i = 0; i < v.length; i += 8) if (Math.abs(v[i] - x) < 1e-6) ys.set(v[i + 1], v[i + 2]);
const ends = Array.from(ys.keys()).sort((a, b) => a - b); for (const y of [ends[0], ends.at(-1)]) assert.ok(ys.get(y) - depth(x, y) < .001);
assert.ok(ys.get(ends[Math.floor(ends.length / 2)]) - depth(x, ends[Math.floor(ends.length / 2)]) > 0); } } });
test('the memorial itinerary clears both stone steps and the west rail while retaining both mapped junctions', () => {
const court = Y.LiMemorialWalk, way = Y.CAMPUS.features.find(f => f.properties.id === court.source), bust = Y.CAMPUS.features.find(f => f.properties.pickId === 1111).properties;
const points = way.geometry.coordinates, c = Math.cos(bust.rotation), s = Math.sin(bust.rotation), forward = court.passage({ source: court.source, points }); assert.equal(forward[0], points[0]); assert.equal(forward.at(-1), points.at(-1));
assert.deepEqual([...court.passage({ source: court.source, points: [...points].reverse() })].reverse(), [...forward]); assert.equal(court.passage({ source: 'unrelated', points }), null); for (let i = 1; i < forward.length; i++) {
const a = forward[i - 1], b = forward[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .04); for (let j = 0; j <= n; j++) {
const [x, z] = a.map((v, k) => v + (b[k] - v) * j / n - bust.centre[k]), u = c * x - s * z, v = s * x + c * z;
assert.ok(Math.min(Math.hypot(Math.max(0, Math.abs(u) - 1.81), Math.max(0, Math.abs(v) - 1.72)), Math.hypot(Math.max(0, -4.74 - u, u + 1.21), v - 5.62)) > court.guideWidth / 2 + .20); } } });
// --- LiandaSteleSeat ---
const ldSeat = Y.LiandaSteleSeat;
test('only the three old pedestal stones are retired; inscription strokes and other plinths stay', () => { const row = (id, x, y, z) => { const a = new Float32Array(28); a[0] = x; a[5] = y; a[10] = z; a[20] = 10; a[21] = id; return a; };
const stones = [[1.92, .16, 1.44], [1.43, .28, 1.12], [1.65, .15, 1.26]].map(v => row(1115, ...v)); const mixed = new Float32Array([...stones[0], ...row(1115, .69, .012, .004), ...stones[1], ...row(1117, 1.65, .15, 1.26), ...stones[2]]);
assert.deepEqual(Array.from(ldSeat.oldRows(mixed)), [0, 56, 112]); assert.equal(ldSeat.oldRows(mixed.subarray(0, 112)).length, 0); });
test('the two photo-checked lips enclose a narrower waist at the original seat height and depth', () => { let part; ldSeat.emit({ add: (key, g, m, c, row) => { part = { key, v: g.v, m, c, row }; } });
const { key, v, m, row } = part, f = Y.CAMPUS.features.find(f => f.properties.pickId === 1115); assert.equal(key, 'lianda1115-profiled-seat'); assert.equal(row[0], 10); assert.equal(row[1], 1115);
assert.ok(Math.abs(m[12] - f.properties.centre[0]) < .00003 && Math.abs(m[14] - f.properties.centre[1]) < .00003 && Math.abs(m[13] - .10) < .00001);
const layers = new Map(); for (let i = 0; i < v.length; i += 8) { const a = layers.get(v[i + 1]) || []; a.push([v[i], v[i + 2]]); layers.set(v[i + 1], a); }
const ext = (h, k) => Math.max(...layers.get(h).map(p => p[k])) - Math.min(...layers.get(h).map(p => p[k])); assert.equal(Math.min(...layers.keys()), 0); assert.equal(Math.max(...layers.keys()), .56);
assert.equal(ext(0, 1), 1.44); assert.equal(ext(.209, 1), 1.12); assert.equal(ext(.414, 1), 1.26); assert.ok(Math.abs(ext(0, 0) / ext(.522, 0) - 1.003) < .002 && ext(.209, 0) < .89 * ext(.414, 0) && v.length / 24 < 80); });
// --- OfficeQilinFinish ---
test('office qilin flank the danchi at the measured interval with west-facing hooves and turned heads', () => {
const parts = []; Y.OfficeQilinFinish.emit({ add(key, g, m, col, p) { parts.push({ key, g, m, p, col }); } }); assert.equal(parts.length, 6);
const [baseN, reliefN, n, baseS, reliefS, s] = parts, dist = Math.hypot(n.m[12] - s.m[12], n.m[14] - s.m[14]); assert.ok(dist > 17.09 && dist < 17.12 && baseN.g === baseS.g); assert.notDeepEqual(reliefN.g.v, reliefS.g.v);
for (const row of parts) assert.ok(row.p[1] === 105 && row.p[0] === 22 && row.m[13] === 0 && row.m[8] < -.999);
const bounds = (g, axis, ylo = -Infinity) => { let lo = Infinity, hi = -Infinity; for (let i = 0; i < g.v.length; i += 8) if (g.v[i + 1] > ylo) { lo = Math.min(lo, g.v[i + axis]); hi = Math.max(hi, g.v[i + axis]); } return [lo, hi]; };
assert.equal(bounds(baseN.g, 1)[1], .98); const y = bounds(n.g, 1), a = bounds(n.g, 0, 2.45), b = bounds(s.g, 0, 2.45); assert.ok(y[0] >= .94 && y[0] < 1.02 && y[1] > 2.68 && y[1] < 2.75 && a[0] + a[1] > 0 && b[0] + b[1] < 0);
assert.equal(baseN.col, reliefN.col); assert.equal(baseS.col, reliefS.col); assert.equal(n.col, '#bfc2c0'); assert.equal(s.col, '#c4c2bb');
for (const base of [baseN, reliefN, baseS, reliefS]) for (let i = 7; i < base.g.v.length; i += 8) assert.notEqual(base.g.v[i], -105); const decorations = []; for (const { g } of [n, s]) {
assert.ok(g.v.length / 24 <= 55000 && g.v.every(Number.isFinite)); const deep = [], exposed = [], prep = [], toe = [[], []]; for (let i = 0; i < g.v.length; i += 8) {
const [x, y, z, nx, ny, nz, light, mark] = g.v.slice(i, i + 8), h = y - .98; assert.equal(mark, -105); assert.ok(light >= 0 && light <= 1 && Math.abs(Math.hypot(nx, ny, nz) - 1) < 1e-5);
if (h > 1 && h < 1.12 && z > .50 && ny < -.35) deep.push(light); if (h > 1.44 && ny > .5) exposed.push(light); if (Math.abs(x) < .166 && z > .61 && h < .19) prep.push([x, h, z]);
if (h < .025 && Math.abs(x) > .18 && Math.abs(x) < .44 && z > .38) toe[x < 0 ? 0 : 1].push(z); }
const median = xs => xs.sort((a, b) => a - b)[Math.floor(xs.length / 2)]; assert.ok(deep.length > 80 && exposed.length > 100 && median(deep) < .65 && median(exposed) > .92);
for (const half of toe) assert.ok(half.length > 30 && median(half) < .665); const top = prep.reduce((a, b) => b[1] > a[1] ? b : a);
assert.ok(top[1] > .168 && top[1] < .180 && Math.abs(top[2] - .757) < .015 && prep.some(q => q[1] < 0) && prep.some(q => q[1] > .13)); decorations.push(prep.filter(q => q[1] > .029 && q[1] < .046 && q[2] > .79).map(q => q[2])); }
assert.notDeepEqual(decorations[0], decorations[1]); });
test('legacy removal is restricted to the old pair and leaves neighbouring instance rows bit-exact', () => { const geometry = {}, key = 'v30-box', rows = new Float32Array(8 * 28), sp = new Float32Array(8 * 5);
for (let i = 0; i < 8; i++) { const k = i * 28; rows[k] = i; rows[k + 12] = i % 2 ? -317.497 : -317.927; rows[k + 14] = i % 2 ? -132.869 : -160.622; rows.set([178 / 255, 181 / 255, 168 / 255], k + 16); rows[k + 20] = 10; rows[k + 21] = 105; sp[i * 5] = i; }
rows[21] = 54; rows[7 * 28 + 12] += 7; const fit = Y.OfficeQilinFinish.fit(key, rows, sp, geometry); assert.equal(fit.count, 2); assert.equal(fit.geometry, geometry);
assert.deepEqual(Array.from(fit.data), [...rows.slice(0, 28), ...rows.slice(-28)]); assert.deepEqual(Array.from(fit.spatial), [...sp.slice(0, 5), ...sp.slice(-5)]);
assert.equal(Y.OfficeQilinFinish.fit(key, fit.data, fit.spatial, geometry), null); assert.equal(Y.OfficeQilinFinish.handles('010-forecourt-lion-core'), false); });
// --- QianlongStele ---
const qlSite = Y.QianlongStele, qlRows = new Map(); qlSite.emit({ add(key, geometry, matrix, colour, meta) { qlRows.set(key, { geometry, matrix, colour, meta }); } }); const qlProps = qlSite.feature.properties;
const qlOffsetToWay = (p, id) => { const line = Y.CAMPUS.features.find(f => f.properties.id === id).geometry.coordinates; return Math.min(...line.slice(1).map((q, i) => Y.Footprints.distSegment(p, line[i], q))); };
const qlPlacedY = (key, entry) => { const d = new Float32Array(28); d.set(entry.matrix); d.set(entry.meta, 20); T.place(key, d, Visibility.prepare(d, entry.geometry), entry.geometry, false); return d[13]; };
test('both faces of the imperial stele keep their documented proportions on a single level stone bed', () => {
const qCtx = H.createContext(); H.loadScripts(qCtx, ['data', 'math', 'geometry', 'footprints', 'visibility', 'core/builder-kit']); const acquisition = qCtx.YY.CAMPUS; assert.ok(acquisition.features.every(f => f.properties.pickId !== 1344));
H.loadScripts(qCtx, ['m2b-monuments-pavilion']); qCtx.__loadedScripts.delete('m2b-monuments-pavilion.js'); H.loadScripts(qCtx, ['m2b-monuments-pavilion']);
assert.equal(qCtx.YY.CAMPUS.features.filter(f => f.properties.id === qlProps.id).length, 1); const v = qlRows.get('poem-stele-slab').geometry.v, x = [], y = []; for (let i = 0; i < v.length; i += 8) { x.push(v[i]); y.push(v[i + 1]); }
assert.ok(Math.abs(Math.max(...x) - Math.min(...x) - 2.27) < 1e-6 && Math.abs(Math.max(...y) - Math.min(...y) - 1.10) < 1e-6); const datum = qlSite.stoneDatum(T.height);
for (const part of ['slab', 'plinth', 'relief']) { const key = 'poem-stele-' + part, row = qlRows.get(key); assert.equal(row.meta[1], 1344); assert.ok(Math.abs(qlPlacedY(key, row) - datum) < 1e-6); } });
test('the main plinth scrolls retain their metric relief and a softly rounded crest', () => { const v = qlRows.get('poem-stele-relief').geometry.v; let start = 0; while (start < v.length && v[start + 2] < .35) start += 24;
assert.ok(start < v.length); const station = [v.slice(start + 40, start + 46)]; for (let j = 0; j < 8; j++) station.push(v.slice(start + j * 48, start + j * 48 + 6)); const edge = station[0], middle = station[4], far = station[8];
assert.ok(Math.abs(Math.hypot(edge[0] - far[0], edge[1] - far[1]) - .050) < 1e-6 && Math.abs(middle[2] - edge[2] - .029) < 1e-6 && middle[5] > .999 && Math.abs(edge[5]) < 1e-6);
const profile = station.slice(0, 5).map(p => [(p[2] - edge[2]) / .029, Math.hypot(middle[0] - p[0], middle[1] - p[1])]);
const width = lv => { const i = profile.findIndex(([h]) => h >= lv), [a, wa] = profile[i - 1], [b, wb] = profile[i]; return wa + (wb - wa) * (lv - a) / (b - a); };
assert.ok(Math.abs(width(.8) / width(.5) - .857) < .012); for (const p of station) assert.ok(Math.abs(Math.hypot(...p.slice(3)) - 1) < 1e-6); });
test('the lower flight stays on the climbing footway with level treads and connected risers', () => { const mesh = T.warp('poem-stele-steps', qlRows.get('poem-stele-steps').geometry).v, levels = new Set();
for (let i = 0; i < mesh.length; i += 24) if (mesh[i + 4] >= .999999 && Math.abs(mesh[i + 1] - mesh[i + 9]) <= 1e-6 && Math.abs(mesh[i + 1] - mesh[i + 17]) <= 1e-6) levels.add(mesh[i + 1]);
const h = [...levels].sort((a, b) => a - b); assert.equal(h.length, qlSite.stations.length - 1); for (let i = 1; i < h.length; i++) assert.ok(h[i] - h[i - 1] > .035 && h[i] - h[i - 1] < .25);
for (const [u, v] of qlSite.stations) assert.ok(qlOffsetToWay(qlSite.world(u, v), 'way/240825571') < .001); assert.ok(h[0] - (T.height(...qlSite.world(...qlSite.stations[0].slice(0, 2))) + .12) < .26);
for (const t of [0, 1]) for (const q of qlSite.landingLine(t)) { const [x, z] = qlSite.world(...q), expected = t === 0 ? h.at(-1) : T.height(x, z) + .123; let count = 0;
for (let i = 0; i < mesh.length; i += 8) if (mesh[i + 4] > .65 && Math.hypot(mesh[i] - x, mesh[i + 2] - z) < 2e-5 && Math.abs(mesh[i + 1] - expected) < 1e-5) count++; assert.ok(count >= (t === 0 ? 2 : 1)); } });
test('the portrait and landscape entries both look from the mapped path toward the stone, above their own ground', () => {
const near = qlSite.approach(1.48), far = qlSite.approach(390 / 844), dist = a => Math.hypot(a.p[0] - qlProps.centre[0], a.p[1] - qlProps.centre[1]); assert.ok(dist(far) > dist(near) + 2); for (const a of [near, far]) {
const dx = qlProps.centre[0] - a.p[0], dz = qlProps.centre[1] - a.p[1], q = qlSite.world(-.38, 0), d = Math.hypot(q[0] - a.p[0], q[1] - a.p[1]);
assert.ok(qlOffsetToWay(a.p, 'way/272351551') < 1e-6 && (Math.sin(a.yaw) * dx - Math.cos(a.yaw) * dz) / dist(a) > .99); assert.ok(Math.abs(Math.tan(a.pitch) * d + T.height(...a.p) + .12 + 1.68 - qlSite.stoneDatum(T.height) - .85) < 1e-6); }
});
test('the hillside planting follows each root and keeps the full width of both footpaths clear', () => { const sprig = new Geo.Geometry().tri([-.7, 0, 0], [.7, 1, 0], [0, .7, .9]), plants = [];
qlSite.plantHill({ add(key, geometry, matrix, _c, meta) { if (key.includes('twigs')) plants.push({ key, geometry, matrix, meta }); } }, Array(3).fill({ wood: sprig, leaves: sprig })); assert.ok(plants.length >= 16); const heights = [];
for (const plant of plants) { const { matrix: m, key } = plant, q = [m[12], m[14]], radius = .9 * Math.hypot(m[0], m[2]), y = qlPlacedY(key, plant); heights.push(y); assert.ok(Math.abs(y - T.height(...q) - .055) < 2e-5);
for (const id of ['way/240825571', 'way/272351551']) assert.ok(qlOffsetToWay(q, id) > radius + 1.10); }
assert.ok(Math.max(...heights) - Math.min(...heights) > 1); });
test('the south-shore guide follows the bell apron and horizontal stele treads on the climbing path', () => {
const compile = require('../tools/walk-guides-north.cjs').zhongtingShoreGuide, road = Y.CAMPUS.features.find(f => f.properties.id === 'way/240825571');
const foot = qlSite.world(...qlSite.stations[0]), i = road.geometry.coordinates.findIndex((a, idx, line) => idx && Y.Footprints.distSegment(foot, line[idx - 1], a) < .01);
const edge = { id: 337, source: road.properties.id, points: road.geometry.coordinates.slice(i - 1, i + 1) }, graph = { edges: [{ ...edge, id: 336, points: road.geometry.coordinates.slice(i - 2, i) }, edge] };
const xyz = [], packet = { points: [], paving: [] };
const quad = (x, X, level) => { const s = packet.points.length / 3; for (const [a, z] of [[x, 0], [x, 1], [X, 1], [X, 0]]) packet.points.push(a, level(a), z); packet.paving.push(...[0, 1, 2, 0, 2, 3].map(n => s + n)); };
quad(0, 6, x => 2 - x * .25); quad(2, 3, () => 1.72); quad(3, 4, () => 1.50); for (const [x, z] of [[0, 0], [0, 1], [6, 1], [0, 0], [6, 1], [6, 0]]) xyz.push(x, 2.2 - x * .25, z, 0, 1, 0, 0, 0);
const guides = compile({ ...Y, CampusTerrain: { ...T, ground: x => 1.88 - x * .25 } }, graph, packet, () => xyz); assert.deepEqual(Object.keys(guides), ['337']); const faces = guides[337]; faces.crossingEnd = faces.length / 3;
const t2 = H.loadWalkEnv([], { withAppSlice: false, configureRelief: false }).ctx; t2.YY.CampusTerrain.configure(H.readJSON('data/campus-relief.json')); t2.YY.CampusTerrain.registerDecks(faces);
for (const [x, y] of [[.5, 1.875], [1.99, 1.5025], [2.01, 1.72], [2.99, 1.72], [3.01, 1.50], [3.99, 1.50], [4.01, .9975], [5.9, .525]]) { assert.ok(Math.abs(t2.YY.CampusTerrain.walkFloor(x, .45) - y) < .00001); } });
// --- SacklerSouthSteps ---
const ssRoad = Y.CAMPUS.features.find(f => f.properties.pickId === 330), ssMuseum = Y.CAMPUS.features.find(f => f.properties.pickId === 106);
const [ssA, ssB] = ssRoad.geometry.coordinates, ssCampus = { network: { nodes: [{ id: 0, p: ssA, links: [{ edge: 0, to: 1 }] }, { id: 1, p: ssB, links: [{ edge: 0, to: 0 }] }], edges: [{ id: 0, a: 0, b: 1, source: ssRoad.properties.id, w: 2, points: [ssA, ssB] }] } };
const ssPacket = 'assets/runtime-v46/scene/relief-walkways.json'; const ssPoint = (u, z) => [-357.550018 + .677645683 * u + .025399778 * z, -244.334274 - .014605567 * u + 1.17845821 * z];
const ssWrap = (w, to) => { const [x, z] = w.position, d = Math.hypot(to[0] - x, to[1] - z), n = Math.ceil(d / .025), y = []; w.yaw = Math.atan2(to[0] - x, z - to[1]); for (let i = 0; i < n; i++) { w.move(1, 0, d / n / 2.1); y.push(w.supportHeight()); } return { y, gap: Math.hypot(w.position[0] - to[0], w.position[1] - to[1]) }; };
test('the museum arrival uses the registered southern footway and both camera poses stand on it', () => {
for (const aspect of [.46, 1.7]) { const q = Y.CampusArrivals.approach(ssCampus, 106, aspect); assert.ok(Y.Footprints.distSegment(q.p, ssA, ssB) < .002 && Math.abs(q.yaw - Math.atan2(-357.55 - q.p[0], q.p[1] + 244.33)) < .002); } });
test('walk the five native south treads from the mapped footway and back; the inner glass and side walls stop the capsule', { skip: !fs.existsSync(path.join(H.APP, ssPacket)) }, () => {
const { Y: sY, T: sT } = H.loadWalkEnv(); sT.registerDecks(H.readJSON(ssPacket)); assert.ok(sT.hasCourt(106)); const origin = sY.CampusArrivals.approach(ssCampus, 106).p, levels = [1.077369, 1.294739, 1.512109, 1.729479, 1.946849];
const riseProfile = trace => { for (const exp of levels) assert.ok(trace.some(h => Math.abs(h - exp) < .002), 'walking height ' + exp); }; for (const side of [-2.1, 0, 2.1]) {
const w = sY.WalkNetwork.createWalker(sY.CAMPUS, ssCampus); assert.ok(w.enterNearby(origin)); assert.ok(ssWrap(w, ssB).gap < .001); assert.ok(Math.abs(w.supportHeight() - .980241) < .002 && ssWrap(w, ssPoint(side, 4.13)).gap < .001);
const landing = ssPoint(side, 1.61); assert.ok(sY.Footprints.inside(landing, ssMuseum.geometry)); const up = ssWrap(w, landing); assert.ok(up.gap < .001); riseProfile(up.y);
if (!side) { assert.ok(ssWrap(w, ssPoint(0, -1.45)).gap > .65 && ssWrap(w, ssPoint(0, -1.45)).gap < 1.1 && ssWrap(w, landing).gap < .001); assert.ok(ssWrap(w, ssPoint(5.3, 1.61)).gap > 1 && ssWrap(w, landing).gap < .001); }
const down = ssWrap(w, ssPoint(side, 4.13)); assert.ok(down.gap < .001); riseProfile(down.y); assert.ok(ssWrap(w, ssB).gap < .001 && ssWrap(w, origin).gap < .001); }
assert.equal(sT.courtFloor(106, ...ssPoint(0, -2.3)), null); assert.ok(!sY.WalkNetwork.createWalker(sY.CAMPUS, ssCampus).allowed(ssPoint(0, -2.3))); });
// --- SacklerSundial ---
const _offWest = H.readSrc('m2c2-runtime-offline-west'), _ss = `(function(Y){const M=Y.M,G=Y.Geo;\n${_offWest.slice(_offWest.indexOf("{const sourceId='node/14285776653'"), _offWest.indexOf('Y.SacklerSundial={emit,feature:registered};}') + 'Y.SacklerSundial={emit,feature:registered};}'.length)}\n})(YY);`;
function sundialGarden() { const ctx = H.createContext(); H.loadScripts(ctx, ['data', 'math', 'geometry', 'footprints']); const cY = ctx.YY, survey = cY.CAMPUS, original = survey.features.length;
vm.runInContext(_ss, ctx);
const rows = new Map(); cY.SacklerSundial.emit({ add(name, geometry, matrix, colour, meta) { const key = name.slice('sackler-sundial-'.length); if (!rows.has(key)) rows.set(key, { geometry, matrix, colour, meta, instances: [] }); rows.get(key).instances.push(matrix); } });
return { ctx, cY, survey, original, rows, feature: cY.SacklerSundial.feature }; }
test('the October mapped point is selectable once and its original campus survey remains reusable', () => { const { ctx, cY, original, survey, feature, rows } = sundialGarden();
assert.equal(survey.features.length, original); assert.equal(cY.CAMPUS.features.length, original + 1); assert.deepEqual([...feature.properties.centre], [-355.442, -225.666]); assert.equal(feature.properties.id, 'node/14285776653');
vm.runInContext(_ss, ctx); assert.equal(cY.CAMPUS.features.filter(f => f.properties.pickId === 1342).length, 1);
assert.deepEqual([...rows.keys()].sort(), ['stele', 'lotus', 'west-engraving', 'disk', 'hour-lines', 'through-pin', 'garden', 'garden-twigs', 'spray-0', 'spray-1', 'spray-2'].sort());
for (const [key, { geometry, matrix, meta, instances }] of rows) { assert.ok(geometry.v.length % 24 === 0 && geometry.v.length >= 24 && geometry.v.every(Number.isFinite)); assert.deepEqual([...meta.slice(1)], [1342, 0, 0]);
if (key.startsWith('spray-')) assert.ok(instances.length > 20 && meta[0] === 3); else assert.ok(Math.abs(matrix[12] + 355.442) < .0001 && Math.abs(matrix[14] + 225.666) < .0001); } });
test('the photographed through-pin crosses the dial at Beijing latitude and the garden leaves clear the walking ring', () => { const { cY, rows, feature } = sundialGarden(), pin = rows.get('through-pin').geometry.v, points = [];
for (let i = 0; i < pin.length; i += 8) points.push(pin.slice(i, i + 3)); const lat = 39.9940324 * Math.PI / 180, offset = p => (p[1] - 2.587) * Math.sin(lat) - (p[2] - .045) * Math.cos(lat), along = points.map(offset);
assert.ok(Math.abs(Math.max(...along) - .64) < 1e-6 && Math.abs(Math.min(...along) + .61) < 1e-6 && points.every(p => Math.abs(p[0]) <= .00801)); const marks = rows.get('hour-lines').geometry.v; for (let i = 0; i < marks.length; i += 24) {
const side = Math.sign(offset(marks.slice(i, i + 3))), a = marks.slice(i, i + 3), b = marks.slice(i + 8, i + 11), d = marks.slice(i + 16, i + 19), n = cY.M.cross(cY.M.sub(b, a), cY.M.sub(d, a));
assert.ok(n[1] * marks[i + 4] + n[2] * marks[i + 5] > 0 && marks[i + 3] === 0 && Math.abs(marks[i + 4] - side * Math.sin(lat)) < 1e-7 && Math.abs(marks[i + 5] + side * Math.cos(lat)) < 1e-7); }
assert.ok(Math.abs(Math.atan2(rows.get('stele').matrix[8], rows.get('stele').matrix[0]) * 180 / Math.PI - (5 + 49 / 60)) < 1e-5);
const walk = cY.CAMPUS.features.find(f => f.properties.id === 'way/876533969'), centre = feature.properties.centre, coords = walk.geometry.coordinates;
let clearance = Infinity; const { p, yaw } = feature.properties.walkApproach, dx = centre[0] - p[0], dz = centre[1] - p[1];
assert.ok(coords.includes(p) && p[0] === Math.min(...coords.map(q => q[0])) && Math.hypot(dx, dz) > 4.4 && Math.hypot(dx, dz) < 5.2 && (Math.sin(yaw) * dx - Math.cos(yaw) * dz) / Math.hypot(dx, dz) > .999);
for (const key of ['spray-0', 'spray-1', 'spray-2']) { const { geometry, instances } = rows.get(key), v = geometry.v, pts = new Map(); for (let i = 0; i < v.length; i += 8) pts.set(v[i] + ',' + v[i + 2], [v[i], 0, v[i + 2], 1]);
for (const m of instances) for (const pos of pts.values()) { const pt = cY.M.apply(m, pos), q = [pt[0], pt[2]]; for (let j = 1; j < coords.length; j++) clearance = Math.min(clearance, cY.Footprints.distSegment(q, coords[j - 1], coords[j])); }
}
assert.ok(clearance > walk.properties.width / 2 + .08); });
// --- SculptureManuscriptCollar ---
function readSceneBundle(name) { const sceneDir = path.join(H.APP, 'assets/runtime-v46/scene'), manifest = JSON.parse(fs.readFileSync(path.join(sceneDir, name + '.json'), 'utf8')), cache = new Map();
const view = (ref, Type = Float32Array) => { if (!cache.has(ref.chunk)) { const meta = manifest.chunks[ref.chunk], packed = zlib.gunzipSync(fs.readFileSync(path.join(sceneDir, meta.file))); let raw = packed;
if (meta.shuffle) { raw = Buffer.allocUnsafe(packed.length); let j = 0; for (let lane = 0; lane < meta.shuffle; lane++) for (let i = lane; i < raw.length; i += meta.shuffle) raw[i] = packed[j++]; }
cache.set(ref.chunk, raw); }
const raw = cache.get(ref.chunk); return new Type(raw.buffer, raw.byteOffset + ref.offset, ref.length * 4 / Type.BYTES_PER_ELEMENT); }; return { get(key) {
const bucket = manifest.buckets.find(b => b.key === key), m = manifest.meshes[bucket.mesh], source = view(m.buffer); let v = source;
if (m.indices) { const indices = view(m.indices, m.indexType === 'uint16' ? Uint16Array : Uint32Array); v = new Float32Array(m.vertexCount * 8); for (let i = 0; i < m.vertexCount; i++) v.set(source.subarray(indices[i] * 8, indices[i] * 8 + 8), 8 * i); }
return { data: view(bucket.data), spatial: view(bucket.spatial), geometry: { v } }; } }; }
const smBase = readSceneBundle('canopy-effective'), smRevised = readSceneBundle('site-effective'); for (const [model, key, owner] of [[Y.CervantesManuscript, 'cerv34-left-forearm', 1112], [Y.EastLionCollar, 'east-lion-ball', 764]]) {
test(key + ' preserves its native sculpt, adds an owned relief and refreshes visibility', () => { const b = smBase.get(key), f = model.fit(key, b.data, b.spatial, b.geometry);
assert.equal(f.count, 1); assert.equal(f.data[21], owner); assert.deepEqual(f.geometry.v.slice(0, b.geometry.v.length), b.geometry.v);
const extra = f.geometry.v.subarray(b.geometry.v.length); assert.ok(extra.length > 0 && extra.length % 24 === 0); let minX = Infinity, minY = Infinity, maxY = -Infinity;
for (let i = 0; i < extra.length; i += 8) { minX = Math.min(minX, extra[i]); minY = Math.min(minY, extra[i + 1]); maxY = Math.max(maxY, extra[i + 1]); assert.ok(Math.abs(Math.hypot(extra[i + 3], extra[i + 4], extra[i + 5]) - 1) < .0001); }
if (owner === 1112) assert.ok(minX < -.93 && minY < .91 && maxY > 1.02); else assert.ok(minY > 1.91 && maxY > 2.32 && minX < -.55);
assert.deepEqual(f.spatial, Visibility.prepare(f.data, f.geometry)); assert.equal(model.fit(key, f.data, f.spatial, f.geometry), null);
const packed = smRevised.get(key); assert.equal(digest(packed.geometry.v), digest(f.geometry.v)); assert.deepEqual(packed.spatial, f.spatial); }); }
for (const [key, count] of [['box', 1], ['sphereSmooth', 2]]) {
test('only the superseded Cervantes ' + key + ' props leave the shared native streams', () => { const b = smBase.get(key), f = Y.CervantesManuscript.fit(key, b.data, b.spatial, b.geometry); assert.equal(f.count, b.data.length / 28 - count);
for (let i = 0, j = 0; i < b.data.length / 28; i++) { const row = b.data.slice(i * 28, i * 28 + 28), x = row[12], z = row[14], near = (a, b) => Math.abs(a - b) < .001;
if (row[21] === 1112 && ((key === 'box' && near(x, -354.36868) && near(z, 60.06538)) || (key === 'sphereSmooth' && (near(x, -354.51868) || near(x, -354.21869)) && near(z, 60.07538) && near(row[5], .035)))) continue;
let bounds = b.spatial.subarray(i * 5, i * 5 + 5);
if (key === 'box' && row[21] === 1112 && near(row[0], 1.55) && near(row[5], .18) && near(row[10], 1.30)) { const top = row[13] + row[5] / 2; row[5] += .16; row[13] -= .08; assert.ok(Math.abs(row[13] + row[5] / 2 - top) < 1e-6); bounds = Visibility.prepare(row, b.geometry); }
assert.deepEqual(f.data.subarray(j * 28, j * 28 + 28), row); assert.deepEqual(f.spatial.subarray(j * 5, j * 5 + 5), bounds); j++; }
const owned = d => { const r = []; for (let i = 0; i < d.length; i += 28) if (d[i + 21] === 1112) r.push(d.slice(i, i + 28)); return r; };
assert.deepEqual(owned(smRevised.get(key).data), owned(f.data)); assert.equal(Y.CervantesManuscript.fit(key, f.data, f.spatial, f.geometry), null); }); }
test('only the north East Gate footing extends into the ground, retaining the top and the south plinth', () => { const b = smBase.get('box'), model = Y.EastLionCollar, f = model.fit('box', b.data, b.spatial, b.geometry);
assert.equal(f.count, b.data.length / 28); assert.equal(f.geometry, b.geometry); const changed = []; for (let i = 0; i < b.data.length; i++) if (f.data[i] !== b.data[i]) changed.push(i);
assert.equal(changed.length, 2); const start = changed[0] - 5; assert.equal(changed[1], start + 13); assert.equal(start % 28, 0); assert.equal(f.data[start + 21], 764);
assert.ok(Math.abs(f.data[start + 12] - 455.289) < .0003 && Math.abs(f.data[start + 14] - 121.197) < .0003); const top = d => d[start + 13] + d[start + 5] / 2;
assert.ok(Math.abs(top(f.data) - top(b.data)) < .000001 && Math.abs(f.data[start + 5] - .395) < .000001); const idx = start / 28 * 5;
assert.deepEqual(f.spatial.subarray(0, idx), b.spatial.subarray(0, idx)); assert.deepEqual(f.spatial.subarray(idx + 5), b.spatial.subarray(idx + 5));
assert.deepEqual(f.spatial.subarray(idx, idx + 5), Visibility.prepare(f.data.subarray(start, start + 28), b.geometry)); assert.equal(model.fit('box', f.data, f.spatial, f.geometry), null);
const owned = d => { const a = []; for (let j = 0; j < d.length; j += 28) if (d[j + 21] === 764) a.push(d.slice(j, j + 28)); return a; }; const expected = owned(f.data), former = row => Y.CeremonialGateStonework.isFormerTablet(row, 0);
assert.equal(expected.filter(former).length, 1); assert.deepEqual(owned(smRevised.get('box').data), expected.filter(row => !former(row))); });
// --- StoneBoat ---
const sbBoat = Y.StoneBoat, sbRow = new Float32Array(28); sbRow.set(M.identity()); sbRow[20] = 10; sbRow[21] = 143; const sbMesh = key => sbBoat.fit('047-' + key, sbRow).geometry.v;
test('the stone boat fits the recorded hull size, the northern reveal and the southern pair of deck posts', () => { const points = [], posts = [[], []]; for (const key of ['hull', 'deck', 'rim', 'cap', 'rounded-coping']) {
const v = sbMesh(key); for (let i = 0; i < v.length; i += 8) { const [u, s] = sbBoat.local(v[i], v[i + 2]); points.push([u, s]); assert.ok(Number.isFinite(v[i + 1]) && Math.abs(Math.hypot(...v.slice(i + 3, i + 6)) - 1) < .001);
if (key === 'cap' && s > 8.8 && s < 9.4 && v[i + 1] > 1.8) posts[+(u > 0)].push(u); } }
const span = k => Math.max(...points.map(p => p[k])) - Math.min(...points.map(p => p[k])); assert.ok(Math.abs(span(0) - 6) < .07 && Math.abs(span(1) - 22) < .07 && posts.every(p => p.length > 12));
let upper = false, opening = false; const v = sbMesh('hull'); for (let i = 0; i < v.length; i += 24) { const tri = [i, i + 8, i + 16].map(k => { const [u, s] = sbBoat.local(v[k], v[k + 2]); return [u, v[k + 1], s]; });
if (tri.every(p => p[2] < -10.6) && Math.min(...tri.map(p => p[0])) <= 0 && Math.max(...tri.map(p => p[0])) >= 0) { if (tri.every(p => p[1] > .7)) upper = true; if (tri.every(p => p[1] < .72)) opening = true; } }
assert.ok(upper); assert.equal(opening, false); assert.equal(sbBoat.fit('047-hull', new Float32Array(28)), null); });
test('the landing meets the mapped island road and the upper deck in their shared local datum', () => { const road = Y.CAMPUS.features.find(f => f.properties.id === 'way/304218700').geometry.coordinates, ends = [], v = sbMesh('approach');
for (let i = 0; i < v.length; i += 8) { const [u, s] = sbBoat.local(v[i], v[i + 2]); if (v[i + 4] < .8) continue;
if (u < -8) ends.push([Math.min(...road.slice(1).map((b, j) => Y.Footprints.distSegment([v[i], v[i + 2]], road[j], b))), Math.abs(v[i + 1] - Y.Landscape42.elevation(v[i], v[i + 2]) - .149)]);
if (u > -3) assert.ok(Math.abs(v[i + 1] - 1.304) < .00002 && Math.abs(s) <= 1.621); }
assert.ok(ends.length >= 2 && ends.every(([d, h]) => d < .001 && h < .001), JSON.stringify(ends)); });
test('both stern posts have broad closed stone tops and the bow relief tapers into the masonry', () => { const stone = sbMesh('cap'), rings = [[], []];
for (let i = 0; i < stone.length; i += 24) { if (stone[i + 4] < .9999) continue; const tri = [0, 8, 16].map(j => sbBoat.local(stone[i + j], stone[i + j + 2])); if (tri.every(p => p[1] > 8.8 && p[1] < 9.4)) rings[+(tri[0][0] > 0)].push(...tri); }
for (const top of rings) { assert.equal(top.length, 30); const u = top.map(p => p[0]); assert.ok(Math.abs(Math.max(...u) - Math.min(...u) - .23) < .0001); }
const wave = sbMesh('rounded-coping'), section = i => Array.from({ length: 6 }, (_, j) => { const k = (i * 6 + j) * 48; return [wave[k], wave[k + 1], wave[k + 2]]; }), reach = (ring, k) => Math.max(...ring.map(p => p[k])) - Math.min(...ring.map(p => p[k]));
const tip = section(0), crest = section(18); assert.ok(reach(crest, 1) > 2.7 * reach(tip, 1) && reach(crest, 2) < .033 && reach(crest, 1) > .056); });
test('the two solid rolled ends face the sides and retain their incised spiral', () => { const cap = sbMesh('cap'); for (const end of [-2.045, 2.64]) { const face = [];
for (let i = 0; i < cap.length; i += 24) { const p = [0, 8, 16].map(j => { const [u, v] = sbBoat.local(cap[i + j], cap[i + j + 2]); return [u, cap[i + j + 1], v]; }); if (p.every(([u, , v]) => Math.abs(u - end) < .023 && v < -10.5) && Math.sign(end) * cap[i + 3] > .65) face.push(...p); }
const span = k => Math.max(...face.map(p => p[k])) - Math.min(...face.map(p => p[k])); assert.ok(face.length > 200 && span(0) > .016 && span(0) < .025 && span(1) > .32 && span(2) > .34); } });
test('the spalled header above the opening exposes a recessed stone surface', () => { const rim = sbMesh('rim'), depths = [];
for (let i = 0; i < rim.length; i += 8) { const [u, v] = sbBoat.local(rim[i], rim[i + 2]), y = rim[i + 1]; if (u > -.97 && u < -.24 && y > .72 && y < 1.1 && v < -10.8) depths.push(-v - (10.965 - Math.max(0, 1.26 - y) * .23)); }
assert.ok(depths.length >= 12 && Math.min(...depths) < -.023 && Math.max(...depths) > .019); });
