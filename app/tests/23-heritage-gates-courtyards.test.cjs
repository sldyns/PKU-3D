'use strict';
const { test, assert, fs, path, vm, crypto, zlib, ...H } = require('./helpers/vm-harness.cjs');
// === bell-pavilion ===
{ const ctx = H.createContext(); H.loadScripts(ctx, ['data', 'math', 'geometry', 'footprints', 'visibility', 'm2c1-runtime-core', 'm2b-monuments-pavilion']); const Y = ctx.YY, T = Y.CampusTerrain, B = Y.BellPavilion;
T.configure(H.readJSON('data/campus-relief.json')); const centre = Y.CAMPUS.features.find(f => f.properties.pickId === 1109).properties.centre, groups = new Map();
B.emit({ add(key, g, m, c, meta) { if (!groups.has(key)) groups.set(key, []); groups.get(key).push({ g, m, meta }); } }, centre); const apothem = (4.37 + .033) * Math.sqrt(3) / 2, datum = T.objectHeight(1109, ...centre);
const point = v => [centre[0] + (apothem + v) * Math.sqrt(3) / 2, centre[1] - (apothem + v) / 2]; const highest = (mesh, p) => { let high = null; for (let i = 0; i < mesh.length; i += 24) {
const x = mesh[i], z = mesh[i + 2], dx = mesh[i + 8] - x, dz = mesh[i + 10] - z, ex = mesh[i + 16] - x, ez = mesh[i + 18] - z, det = dx * ez - dz * ex; if (det >= -1e-9) continue;
const s = ((p[0] - x) * ez - (p[1] - z) * ex) / det, t = (dx * (p[1] - z) - dz * (p[0] - x)) / det; if (Math.min(s, t, 1 - s - t) < -1e-6) continue;
high = Math.max(high ?? -Infinity, mesh[i + 1] + s * (mesh[i + 9] - mesh[i + 1]) + t * (mesh[i + 17] - mesh[i + 1])); }
return high; };
test('graded masonry supplies two physical treads between the sloping walk and retained deck', () => { const warp = key => T.warp(key, groups.get(key)[0].g).v;
const apron = warp('site-walk-bell-apron'), stairs = warp('site-steps-bell-entrance'); const h = [highest(apron, point(.91)), highest(stairs, point(.60)), highest(stairs, point(.19)), datum + .83]; assert.ok(h.every(Number.isFinite));
for (let i = 1; i < h.length; i++) assert.ok(h[i] - h[i - 1] > .18 && h[i] - h[i - 1] < .21, 'rise ' + i); const edge = point(3.375); assert.ok(Math.abs(highest(apron, edge) - T.ground(...edge) - .065) < .012);
assert.equal(highest(stairs, point(.80)), null); const south = [centre[0], centre[1] + apothem + .20]; assert.equal(highest(stairs, south), null); });
test('bronze shell and repeated relief keep the same ownership, transform and registered surfaces', () => { const row = new Float32Array(28); row.set(Y.M.transform([centre[0], 2.16, centre[1]])); row.set([1, 1, 1, 1, 22, 1109], 16);
const original = row.slice(), shell = Y.Geo.cylinder(8), cast = B.fit('v10-hollow-bell', row, shell); assert.equal(cast.geometry, shell); assert.equal(cast.count, 1); assert.equal(cast.data[20], 37);
const upper = B.fit('bell1109-fitted-relief', row, shell), lower = groups.get('bell-wave-panels'); assert.equal(upper.count, 6); assert.equal(lower.length, 8); assert.ok(lower.every(p => p.g === lower[0].g));
assert.equal(upper.spatial.length, 5 * upper.count); assert.deepEqual(row, original);
for (let i = 0; i < upper.data.length; i += 28) { assert.deepEqual(upper.data.slice(i + 12, i + 16), row.slice(12, 16)); assert.equal(upper.data[i + 21], 1109); }
const v = upper.geometry.v; for (let i = 0; i < v.length; i += 8) { assert.ok(v[i + 1] > 1.20 && v[i + 1] < 2.23); assert.ok(Math.abs(Math.hypot(...v.subarray(i + 3, i + 6)) - 1) < 2e-6);
assert.ok(v[i] * v[i + 3] + v[i + 2] * v[i + 5] > 0); }
for (const group of [...lower, ...groups.get('bell-cast-signs')]) assert.equal(group.m[13], row[13]); });
test('adjacent cast and stone triangles can share every common position and normal in the lossless index', () => { const row = new Float32Array(28); row.set(Y.M.identity()); row[21] = 1109;
const meshes = [B.fit('bell1109-fitted-relief', row, Y.Geo.box()).geometry, ...['bell-wave-panels', 'bell-cast-signs', 'site-walk-bell-apron', 'site-steps-bell-entrance'].map(k => groups.get(k)[0].g)]; for (const g of meshes) {
const vertices = new Float32Array(g.v), attributes = new Map(); for (let i = 0; i < vertices.length; i += 8) { const point = vertices.subarray(i, i + 6).join(','), uv = vertices.subarray(i + 6, i + 8).join(',');
if (attributes.has(point)) assert.equal(attributes.get(point), uv); attributes.set(point, uv); }
assert.ok(attributes.size < vertices.length / 8 * .9); } });
test('both public approaches face the opening and adapt the viewing distance for portrait', () => { const distance = a => Math.hypot(a.p[0] - centre[0], a.p[1] - centre[1]); for (const aspect of [1.45, 390 / 844]) {
const entry = B.approach(false, aspect), bell = B.approach(true, aspect); assert.ok(distance(entry) > distance(bell) + 2 && distance(bell) > 1.6);
for (const q of [entry, bell]) { assert.ok(Number.isFinite(q.pitch)); assert.ok(Math.abs(q.yaw + 2 * Math.PI / 3) < 1e-6); } }
assert.ok(distance(B.approach(true, 390 / 844)) > distance(B.approach(true, 1.45)) + .8); }); }
// === building110-details ===
{ function render110(source) { const ctx = H.createContext();
H.loadScripts(ctx, ['data', 'math', 'geometry', 'footprints', 'core/builder-kit', 'models', 'legacy/landmarks', 'heritage-data', 'm2c1-bake-core', 'architecture-v30', 'm2c1-bake-heritage', 'm2c1-bake-adapters', 'engine']);
vm.runInContext(source, ctx, { filename: 'src/m2b-buildings-east-south.js' }); const Y = ctx.YY, out = [], feature = Y.CAMPUS.features.find(f => f.properties.id === 'way/1009052003'), engine = Object.create(Y.Engine.prototype);
engine.buckets = new Map(); engine.stats = { instances: 0 }; const b = new Y.Builder({ add(k, g, m, c, p, uv) { out.push({ k, v: Array.from(g.v), m: Array.from(m), c, p, uv }); Y.Engine.prototype.add.call(engine, k, g, m, c, p, uv); } });
const result = Y.Architecture30.render(b, feature, (k, g, c, mat, id) => b.e.add(k, g, Y.M.identity(), c, [mat, id, 0, 0])); return { Y, out, feature, engine, result }; }
const source110 = H.readSrc('m2b-buildings-east-south'); const current = render110(source110), added = r => r.k.includes('south-window-inner-frames'), hash = rows => crypto.createHash('sha256').update(JSON.stringify(rows)).digest('hex');
test('south nested frames remain inside tall glass lights and close all four corners', () => { const { Y, out, feature } = current, rows = out.filter(added); assert.equal(rows.length, 48);
const p = feature.geometry.coordinates[0], a = p[1], c = p[2], width = Math.hypot(c[0] - a[0], c[1] - a[1]), u = [(c[0] - a[0]) / width, (c[1] - a[1]) / width], n = [-u[1], u[0]], eps = 5e-5; const bounds = r => {
const ps = []; for (let i = 0; i < r.v.length; i += 8) { const q = Y.M.apply(r.m, [...r.v.slice(i, i + 3), 1]); ps.push([(q[0] - a[0]) * u[0] + (q[2] - a[1]) * u[1], q[1], (q[0] - a[0]) * n[0] + (q[2] - a[1]) * n[1]]); }
return [0, 1, 2].map(j => [Math.min(...ps.map(p => p[j])), Math.max(...ps.map(p => p[j]))]); }; const glass = out.filter(r => r.k.includes('south-photo-windows') && r.p[0] === 5).map(bounds); assert.equal(glass.length, 4);
for (let group = 0; group < 12; group++) {
const floor = Math.floor(group / 6), bay = Math.floor(group / 3) % 2, pane = group % 3, lo = floor ? 4.2 : 1.05, hi = floor ? 6.5 : 3.08, h = hi - lo, x = width * (bay ? .75 : .25) - 1.26 + .84 * (pane + .5), b = rows.slice(group * 4, group * 4 + 4).map(bounds);
for (const v of b) { assert.ok(v[0][0] > x - .42 + .0375 && v[0][1] < x + .42 - .0375, 'inner frame must not intersect primary stiles'); assert.ok(v[1][0] > lo + h * .25 + .0375 && v[1][1] < hi - .0375, 'must not cover transom or head'); assert.ok(Math.abs(v[2][0] + .0495) < eps && Math.abs(v[2][1] + .0045) < eps); }
for (const v of b) assert.ok(glass.some(g => [0, 1].every(j => v[j][0] >= g[j][0] - eps && v[j][1] <= g[j][1] + eps) && Math.min(v[2][1], g[2][1]) - Math.max(v[2][0], g[2][0]) > .0019), 'beading must physically overlap its original glass');
for (const v of b.slice(0, 2)) for (const h of b.slice(2)) for (let j = 0; j < 3; j++) assert.ok(Math.min(v[j][1], h[j][1]) - Math.max(v[j][0], h[j][0]) > 0, 'corner joint must overlap'); } });
const retained = rows => { const doors = rows.filter(r => r.k === '110-east-photo-doors-box'); return rows.filter(r => !added(r) && !r.k.includes('east-threshold') && (r.k !== '110-east-photo-doors-box' || r === doors[5])); };
test('real first-key Engine.add and unaffected original records are preserved', () => { const { out, engine } = current; assert.equal(engine.stats.instances, out.length);
for (const r of out) assert.deepEqual(Array.from(engine.buckets.get(r.k).geometry.v), Array.from(new Float32Array(r.v))); const marker = 'const bottom=Math.abs(lo-H.base)<1e-8?-.01:lo,'; assert.ok(source110.includes(marker));
const control = retained(render110(source110.replace(marker, 'const bottom=lo,')).out), actual = retained(out);
assert.equal(control.length, 243); assert.equal(hash(control), 'df5df18773ffdf8827bd90c5b64fd92c620fd2916e2ae4bb52365d7f4f55b5bb'); let grounded = 0; assert.equal(actual.length, control.length);
const host = r => ({ ...r, p: Array.from(r.p), uv: r.uv && Array.from(r.uv) }); for (let i = 0; i < actual.length; i++) { const a = host(actual[i]), c = host(control[i]);
if (a.k.endsWith('-wall-box') && Math.abs(c.m[13] - c.m[5] / 2 - .12) < 1e-7) { grounded++; assert.ok(Math.abs(a.m[13] - a.m[5] / 2 + .01) < 1e-7); assert.ok(Math.abs(a.m[13] + a.m[5] / 2 - c.m[13] - c.m[5] / 2) < 1e-7);
const m = a.m.slice(); m[5] = c.m[5]; m[13] = c.m[13]; assert.deepEqual({ ...a, m }, c); } else assert.deepEqual(a, c); }
assert.ok(grounded > 0); assert.ok(out.every(r => r.p[1] === current.feature.properties.pickId)); }); }
// === building111-details ===
{ const ctx = H.createContext(); H.loadScripts(ctx, ['data', 'math', 'geometry', 'footprints', 'core/builder-kit', 'engine', 'models', 'architecture-v30', 'm2b-buildings-east-south']);
const Y = ctx.YY, B = Y.Building111, f = Y.CAMPUS.features.find(f => f.properties.id === B.id), out = [], engine = { buckets: new Map(), stats: { instances: 0 }, invalidateBucketIndex: Y.Engine.prototype.invalidateBucketIndex };
engine.add = function (k, g, m, c, p) { Y.Engine.prototype.add.call(this, k, g, m, c, p); out.push({ k, v: Array.from(this.buckets.get(k).geometry.v), m: Array.from(m), c, p }); }; B.render(new Y.Builder(engine), f);
const pick = f.properties.pickId, south = out.filter(c => c.k === '111-south-windows-box'), branches = south.filter(c => Math.abs(Math.hypot(c.m[0], c.m[2]) - .025) < 1e-6);
const bounds111 = c => { const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity]; for (let i = 0; i < c.v.length; i += 8) for (let a = 0; a < 3; a++) { const q = c.m[a] * c.v[i] + c.m[4 + a] * c.v[i + 1] + c.m[8 + a] * c.v[i + 2] + c.m[12 + a]; min[a] = Math.min(min[a], q); max[a] = Math.max(max[a], q); } return { min, max }; };
test('south plinth spans footprint below first windows and retained lattice joins inner rails', () => { const base = out.filter(c => c.k === '111-south-wall-box' && c.m[13] < 1);
assert.equal(base.length, 1); assert.equal(base[0].c, '#a5afa6'); assert.ok(Math.abs(base[0].m[13] - base[0].m[5] / 2 + .01) < 1e-6); assert.ok(Math.abs(base[0].m[13] + base[0].m[5] / 2 - 1.01) < 1e-6);
assert.ok(Math.abs(Math.hypot(base[0].m[0], base[0].m[2]) - Math.hypot(23.785, -.089)) < 1e-5); assert.equal(branches.length, 48); for (const c of branches) {
const floor = c.m[13] < 4 ? 0 : 1, lo = 1.36 + 3.35 * floor, hi = 2.73 + 3.35 * floor; assert.ok(Math.abs(c.m[13] - c.m[5] / 2 - lo) < 1e-6); assert.ok(Math.abs(c.m[13] + c.m[5] / 2 - hi) < 1e-6);
const rails = south.filter(r => r.c === '#914938' && Math.abs(r.m[5] - .065) < 1e-6); assert.ok(rails.some(r => Math.abs(r.m[13] - lo) < 1e-6)); assert.ok(rails.some(r => Math.abs(r.m[13] - hi) < 1e-6)); }
assert.ok(out.every(c => c.p[1] === pick)); });
test('actual Engine.add first-key box cache preserves distinct south lattice placement', () => { assert.deepEqual(branches[0].v, branches.at(-1).v); assert.equal(new Set(branches.map(c => JSON.stringify(c.m))).size, 48);
assert.ok(branches[0].v.every(Number.isFinite)); });
test('Float32 cached mesh corners embed both lattice ends in their actual transom bounds', () => { const rails = south.filter(r => r.c === '#914938' && Math.abs(r.m[5] - .065) < 1e-6).map(bounds111); for (const c of branches) {
const b = bounds111(c);
for (const end of [b.min[1], b.max[1]]) assert.ok(rails.some(r => end >= r.min[1] && end <= r.max[1] && b.min[0] >= r.min[0] - 1e-6 && b.max[0] <= r.max[0] + 1e-6 && b.min[2] >= r.min[2] - 1e-6 && b.max[2] <= r.max[2] + 1e-6), 'branch end must intersect a real cached rail with depth contained');
} }); }
// === dorm45-basement-region338 ===
{ function loadDorm() { const nodes = [], ctx = H.createContext({ document: { createElement: tag => ({ tag, style: {}, hidden: false, children: [], setAttribute(k, v) { this[k] = v; }, append(n) { this.children.push(n); } }) } });
H.loadScripts(ctx, ['data', 'math', 'geometry', 'footprints', 'm2c1-bake-core']); return { api: ctx.YY.Dorm45Basement338, nodes, container: { append: n => nodes.push(n) } }; }
test('region annotation is visible only for selected45A environment and is not an exact doorway', () => {
const { api, nodes, container } = loadDorm(), args = { engine: { project: p => ({ x: p[0] + 700, y: p[2], visible: true }) }, state: { labels: true, isolate: 0 }, selected: 139, ready: true, mode: '3d', container, viewport: { width: 1200, height: 900 } };
api.draw3D(args); assert.equal(nodes.length, 1); assert.equal(nodes[0].hidden, false); assert.match(nodes[0].children[0].textContent, /45甲地下空间.*区域待细核/);
assert.equal(api.region.exactDoor, false); assert.equal(nodes[0].style.width, '20px'); assert.equal(nodes[0].style.height, '23px');
for (const changes of [{ selected: 140 }, { selected: 0 }, { mode: 'plan' }, { state: { labels: false } }, { state: { labels: true, isolate: 139 } }]) { api.draw3D({ ...args, ...changes }); assert.equal(nodes[0].hidden, true); }
api.draw3D(args); assert.equal(nodes.length, 1); });
test('2D marker is an explicitly dashed area and has no interaction or route', () => { const { api } = loadDorm(), els = [], el = (tag, attrs) => { const e = { tag, attrs }; els.push(e); return e; };
api.drawPlan({ el, selected: 139, state: { labels: true }, show: true, metresPerPixel: .2 }); assert.equal(els.length, 2); assert.equal(els[0].tag, 'rect'); assert.equal(els[0].attrs.fill, 'none');
assert.equal(els[0].attrs['pointer-events'], 'none'); assert.ok(els[0].attrs['stroke-dasharray']); assert.match(els[1].textContent, /区域待细核/); }); }
// === dorm45-canopy338 ===
{ const lateSrc = H.readSrc('m2c1-bake-late'), MODULE = 'src/m2c1-bake-late.js'; const dormSection = lateSrc.slice(lateSrc.indexOf('// --- 6. Dorm45 Canopy338'), lateSrc.indexOf('// --- 7. EastField338'));
const loadChain = skip => H.loadIndexChain({ until: 'src/scene-v29.js', transform: (file, code) => (skip && file === MODULE) ? code.replace(dormSection, '') : code });
test('45 south shelter loads in the real chain, is grounded, open and covered by picking bounds', () => { const base = loadChain(true), current = loadChain(false); assert.ok(current.loaded.includes(MODULE));
const a = H.captureModel(base, 141), b = H.captureModel(current, 141), added = b.out.filter(q => q.k.startsWith('d45-338')); assert.deepEqual(b.out.filter(q => !q.k.startsWith('d45-338')), a.out); assert.equal(added.length, 29);
for (const q of added) { assert.equal(q.p[1], 141); assert.ok(q.v.every(Number.isFinite)); assert.ok(q.m.every(Number.isFinite)); }
const bounds = b.f.properties.renderBounds46; assert.ok(bounds && bounds.length === 4); for (const p of added.filter(q => q.k.includes('support'))) {
assert.ok(Math.abs(p.m[13] - p.m[5] / 2) < 1e-6); assert.ok(p.m[5] > 2.6); assert.ok(p.m[14] > 482);
assert.ok(!current.Y.CAMPUS.features.some(f => f.properties.kind === 'building' && current.Y.Footprints.inside([p.m[12], p.m[14]], f.geometry))); }
for (const u of [0, .5, 1]) for (const v of [0, .5, 1]) { const p = current.Y.Dorm45Canopy338.point(u, v); assert.ok(p[1] > 482);
assert.ok(p[0] >= bounds[0] && p[0] <= bounds[2] && p[1] >= bounds[1] && p[1] <= bounds[3], 'shelter inside picking bounds'); } });
test('45A, 45B and existing double shelter geometry remain unchanged', () => { const base = loadChain(true), current = loadChain(false);
for (const pick of [139, 140, 489]) assert.deepEqual(H.captureModel(current, pick).out, H.captureModel(base, pick).out); }); }
// === haiyantang-display ===
{ const c = H.createContext(); H.loadScripts(c, ['data', 'math', 'geometry', 'm2c1-bake-late', 'm2c1-runtime-site']); const { HaiyantangDisplay: HD, Heritage1121Fit311: original, M } = c.YY, bins = new Map();
HD.emit({ add(key, g, m, col, meta) { assert(!bins.has(key)); bins.set(key, { g, m, meta }); } }); const mapPt = (p, u, v) => [p.x + u * Math.cos(p.yaw) + v * Math.sin(p.yaw), p.z - u * Math.sin(p.yaw) + v * Math.cos(p.yaw)];
test('the two original stones, all four independent shields and their foundations use distinct local ground contacts', () => { const beds = [], terrain = (x, z) => .57 - .062 * (x + 452) + .012 * (z + 79);
for (const [i, p] of HD.pieces.entries()) { const old = original.pieces[i]; assert.deepEqual([p.x, p.z, p.length, p.width, p.height], [old.x, old.z, old.L, old.D, old.H]); assert(Math.abs(old.r - p.yaw) < 1e-9);
const seat = HD.support(p, terrain), r = p.length / 2 + .145, w = p.width / 2 + .097;
for (const u of [-r, 0, r]) for (const z of [-w, 0, w]) { const soil = terrain(...mapPt(p, u, z)) + .02; assert(seat.top >= soil + .07299 && seat.bottom < soil); }
for (const part of ['311-root315', 'carving315--1', 'carving315-1']) { const key = 'haiyantang1121-' + p.name + '-' + part, m = new Float32Array(28); m.set(M.transform([p.x, 0, p.z], [1, 1, 1], p.yaw));
const before = m.slice(); assert.equal(HD.place(key, m, 0, terrain), seat.top); assert.deepEqual(m, before); }
for (const side of [-1, 1]) { const [x, z] = mapPt(p, side * (p.length / 2 - .05), 0), rows = new Float32Array(28); rows.set(M.transform([x, p.height * .93, z], [.1, p.height * .14, p.width * .96], p.yaw));
const dy = HD.place('box', rows, 0, terrain); assert(Math.abs(dy + rows[13] + rows[5] / 2 - seat.top) < .00001); assert(Math.abs(dy + rows[13] - rows[5] / 2 - seat.bottom) < .00001);
assert(Math.abs(Math.hypot(rows[0], rows[2]) - r) < .00001); const [cx, cz] = mapPt(p, side * r / 2, 0); assert(Math.hypot(rows[12] - cx, rows[14] - cz) < .00004); }
beds.push(seat.top); }
assert(Math.abs(beds[0] - beds[1]) > .25); });
test('one uncapped ventilated hood covers each gutter, with no doubled panes or collision across the road', () => {
const road = H.readJSON('data/campus.json').features.find(f => f.properties.id === 'way/240825496'), axis = road.geometry.coordinates;
const nearest = p => Math.min(...axis.slice(1).map((b, i) => { const a = axis[i], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dz); }));
for (const p of HD.pieces) { const panes = [...bins].filter(([k, b]) => k.includes(p.name) && b.meta[0] === 44); assert.equal(panes.length, 3); let count = 0; const faces = new Set(); for (const [key, { g, m, meta }] of panes) {
assert.equal(meta[1], 1121); assert.equal(HD.wall(key), !key.endsWith('roof')); for (let i = 0; i < g.v.length; i += 24) { const tri = [0, 8, 16].map(j => g.v.slice(i + j, i + j + 3)), sig = tri.map(v => v.join(',')).sort().join(';');
assert(!faces.has(sig)); faces.add(sig); assert(Math.max(...tri.map(v => v[0])) - Math.min(...tri.map(v => v[0])) > p.length);
for (const v of tri) { const [x, , z] = M.apply(m, [...v, 1]); assert(nearest([x, z]) > road.properties.width / 2); }
count++; } }
assert.equal(count, 22); assert(HD.wall('haiyantang1121-' + p.name + '-311-root315')); const carved = bins.get('haiyantang-display-' + p.name + '-leaf-ends'); assert.equal(carved.meta[0], 10); assert(carved.g.v.length > 0);
let attached = false, raised = false; for (let i = 0; i < carved.g.v.length; i += 8) { const depth = Math.abs(carved.g.v[i]) - p.length / 2; attached ||= depth < 0; raised ||= depth > .015;
assert(depth > -.002); assert(Math.abs(carved.g.v[i + 2]) > p.width * .2); assert(carved.g.v[i + 1] < p.height * .5); }
assert(attached && raised); } }); }
// === jian-east-approach ===
test('Jian Hall visitors can follow the graded stone from the north lake road up every tread and back', () => { const ctx = H.createContext();
H.loadScripts(ctx, ['data', 'math', 'geometry', 'models', 'visibility', 'footprints', 'm2c1-bake-core', 'm2c1-bake-adapters', 'architecture-v30', 'landscape-v42', 'm2c1-runtime-core', 'walk-network']); H.loadAppSlice(ctx);
const Y = ctx.YY, T = Y.CampusTerrain, id = 200; Y.Architecture30.render = () => ({ strategy: 'jian', frame: { r: .09927785542711298, centre: [-52.848, -278.8075] }, scale: [.6212800346295095, 1.0068476066617453, .34012399434419577] });
const lateSrc = H.readSrc('m2c1-bake-late'), jianSlice = lateSrc.slice(lateSrc.indexOf('// --- 3. Jianzhai200'), lateSrc.indexOf('// --- 4. Gutters1121-311'));
vm.runInContext('(function(Y){const P=Y.Builder.prototype,A=Y.Architecture30,G=Y.Geo,M=Y.M,F=Y.Footprints,PI=Math.PI;\n' + jianSlice + '\n})(YY);', ctx, { filename: 'jianzhai200-slice.js' }); H.loadScripts(ctx, ['m2c1-runtime-site']);
T.configure(H.readJSON('data/campus-relief.json'));
const entry = Y.JianEastGround, mesh = { points: [], vertices: new Map(), courts: new Map([[id, []]]), crossings: [], paving: [] }, walls = { points: [], vertices: new Map(), courts: new Map(), crossings: [], paving: [] };
const bake = fs.readFileSync(path.join(H.APP, 'tools/bake-campus-relief.cjs'), 'utf8');
const { packWalkways, walkVertex } = vm.runInNewContext('(function(){' + bake.slice(bake.indexOf('function packWalkways('), bake.indexOf('function tileWalkways(')) + 'return {packWalkways,walkVertex};})()', { Buffer, Float32Array, Uint32Array });
const append = (m, arr, tri) => arr.push(...tri.map(p => walkVertex(m, p))), drawn = []; const builder = new Y.Builder({ add(key, g, m, c, meta) {
const surface = T.warp(key, g), row = Float32Array.from([...m, ...Y.M.color(c), 1, ...meta, 0, 0, 1, 1]); if (!surface) row[13] += T.objectHeight(id, m[12], m[14]);
entry.collect(key, () => surface || g, row, Y, (_, t) => { append(mesh, mesh.courts.get(id), t); drawn.push(t); }, (_, t) => append(walls, walls.paving, t), t => { append(mesh, mesh.paving, t); drawn.push(t); }); } });
Y.Architecture30.render(builder, { properties: { pickId: id } });
T.registerDecks({ ...packWalkways(mesh), buildingPorches: [entry.walkArea()], obstacles: { version: 2, regions: [{ owner: id, bounds: [-50, -280, -33, -268], mesh: packWalkways(walls) }] } });
const route = [[-35.37, -252.95], [-35.423, -255.055], [-35.120, -262.928], [-35.817, -270.800], [-36.397, -276.621], [-36.476, -277.416]];
const campus = { network: { nodes: [{}, {}], edges: [{ id: 0, a: 0, b: 1, w: 4, points: [route[0], [-36.169, -253.036]] }] } }; const walker = Y.WalkNetwork.createWalker(Y.CAMPUS, campus); const visible = (x, z) => { let y = -Infinity;
for (const [a, b, c] of drawn) { const bx = b[0] - a[0], bz = b[2] - a[2], cx = c[0] - a[0], cz = c[2] - a[2], det = bx * cz - bz * cx; const u = ((x - a[0]) * cz - (z - a[2]) * cx) / det, v = ((z - a[2]) * bx - (x - a[0]) * bz) / det;
if (u >= 0 && v >= 0 && u + v <= 1) y = Math.max(y, a[1] + u * (b[1] - a[1]) + v * (c[1] - a[1])); }
return y; }; for (const offset of [-.50, 0, .50]) { const points = route.map(([x, z]) => [x + offset, z - offset * .0996]), visited = [points[0]]; assert.ok(walker.enterNearby(points[0]));
for (let i = 1; i < points.length; i++) { const a = points[i - 1], b = points[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .07); for (let j = 1; j <= n; j++) visited.push(a.map((v, k) => v + (b[k] - v) * j / n)); }
const walk = p => { assert.ok(walker.tryStep(p), 'blocked at ' + p + ' from ' + walker.position + ' on ' + walker.supportHeight()); const face = visible(...p), shoe = walker.supportHeight();
if (Number.isFinite(face)) assert.ok(Math.abs(face - shoe) < .001, 'visible ' + face + ' vs shoe ' + shoe + ' at ' + p); else assert.ok(Math.abs(shoe - T.height(...p) - .12) < .001, 'expected street at ' + p); };
visited.slice(1).forEach(walk); assert.ok(Math.abs(walker.supportHeight() - 3.46) < .001); assert.equal(walker.allowed([points.at(-1)[0] - .10, points.at(-1)[1] - 1]), false, 'closed facade'); visited.slice(0, -1).reverse().forEach(walk); }
const y = T.objectHeight(id, 0, 0); assert.ok(T.wallHits(-34.93, -272.0, y + .92, y + 2.10, .22), 'green rail'); for (const x of [-36.20, -35.90, -35.45, -35.10, -34.65]) { const edge = -255.05466 + (x + 35.41802) * (-2.554 / 101.990);
assert.equal(visible(x, edge + .002), -Infinity, 'no second paving on the street'); assert.ok(Math.abs(visible(x, edge - .002) - T.height(x, edge) - .12) < .001, 'flush road joint'); } });
// === jianzhai200-details ===
{ const adaptersSrc = H.readSrc('m2c1-bake-adapters'); const jianDetailSection = adaptersSrc.slice(adaptersSrc.indexOf('// --- 3. Jianzhai200 Details'), adaptersSrc.indexOf('// --- 4. Gates'));
function capture200(fixed, instrument = true, pick = 200) { const ctx = H.createContext(); let root; ctx.captureRoot = r => { root = Array.from(r); };
const legacy = H.indexScripts(null).filter(s => /^src\/(?:legacy\/|clusters\/zone-01-legacy)/.test(s)).map(s => s.replace(/^src\//, '').replace(/\.js$/, ''));
H.loadScripts(ctx, ['data', 'math', 'geometry', 'footprints', 'core/builder-kit', 'engine', 'models', 'scan1119-resources315', 'architecture-data', ...legacy, 'heritage-data']); let coreCode = H.readSrc('m2c1-bake-core');
if (instrument) coreCode = coreCode.replace('const edges=boundary(g),shape=', 'captureRoot(root);const edges=boundary(g),shape='); vm.runInContext(coreCode, ctx, { filename: 'src/m2c1-bake-core.js' });
H.loadScripts(ctx, ['architecture-v30', 'm2c1-bake-heritage', 'm2c2-bake-early']); const code = fixed ? adaptersSrc : adaptersSrc.replace(jianDetailSection, ''); vm.runInContext(code, ctx, { filename: 'src/m2c1-bake-adapters.js' });
const Y = ctx.YY, out = [], engine = Object.create(Y.Engine.prototype); engine.buckets = new Map(); engine.stats = { instances: 0 };
const b = new Y.Builder({ add(k, g, m, c, p, uv) { Y.Engine.prototype.add.call(engine, k, g, m, c, p, uv); const actual = engine.buckets.get(k).geometry; assert.deepEqual(Array.from(actual.v), Array.from(new Float32Array(g.v)), `Engine first-key collision ${k}`); out.push({ k, v: Array.from(actual.v), m: Array.from(m), c, p: Array.from(p), uv: uv && Array.from(uv) }); } });
const f = Y.CAMPUS.features.find(f => f.properties.pickId === pick); const result = Y.Architecture30.render(b, f, (k, g, c, mat, id) => b.e.add(k, g, Y.M.identity(), c, [mat, id, 0, 0])); return { out, result, root, Y }; }
const before = capture200(false), after = capture200(true);
const triangles = c => { const inv = c.Y.M.inverse(c.root), ts = []; for (const r of c.out) { const m = c.Y.M.multiply(inv, r.m); for (let i = 0; i < r.v.length; i += 24) ts.push([0, 8, 16].map(k => Array.from(c.Y.M.apply(m, [...r.v.slice(i + k, i + k + 3), 1])).slice(0, 3))); } return ts; };
const intersections = (ts, x, y, lo, hi, side = false) => { let n = 0; for (let t of ts) { if (side) t = t.map(p => [p[2], p[1], p[0]]); const [a, b, c] = t, det = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]); if (Math.abs(det) < 1e-9) continue; const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / det, v = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / det; if (u >= -1e-5 && v >= -1e-5 && u + v <= 1.00001) { const z = u * a[2] + v * b[2] + (1 - u - v) * c[2]; if (z > lo && z < hi) n++; } } return n; };
test('actual clipped wall has a gap before and meets the plinth after', () => { const old = triangles(before), next = triangles(after);
for (const x of [-20, 0, 20]) { assert.equal(intersections(old, x, .765, -9.04, -8.96), 0); assert.ok(intersections(next, x, .765, -9.04, -8.96) > 0); } });
test('only the original clipped plaster bucket and label translation change', () => { assert.equal(after.out.length, before.out.length); let changes = 0; for (let i = 0; i < before.out.length; i++) {
const a = before.out[i], b = after.out[i]; if (JSON.stringify(a) === JSON.stringify(b)) continue; changes++; if (a.k === 'v30-plane') {
assert.deepEqual({ ...b, m: a.m }, a); for (let j = 0; j < 12; j++) assert.equal(a.m[j], b.m[j]); assert.equal(a.m[13], b.m[13]);
const inv = after.Y.M.inverse(after.root), ma = after.Y.M.multiply(inv, a.m), mb = after.Y.M.multiply(inv, b.m); assert.ok(Math.abs(mb[14] - ma[14] - .08) < 1e-4); continue; }
assert.equal(a.k, 'v30-clipped-200-jian-#d9d7c9|24|0'); assert.deepEqual({ ...b, v: a.v }, a); assert.equal(a.v.length, b.v.length); for (let j = 0; j < a.v.length; j++) if (j % 8 !== 1) assert.equal(a.v[j], b.v[j]); }
assert.equal(changes, 2); });
test('other halls and uninstrumented actual Engine output remain exact', () => { for (const pick of [108, 189, 201]) assert.deepEqual(capture200(true, true, pick).out, capture200(false, true, pick).out);
assert.deepEqual(capture200(true, false).out, after.out); });
test('retained opaque geometry clears front and oblique label sightlines after the old centre-column intersection', () => {
const sub = (a, b) => a.map((v, i) => v - b[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const hit = (t, o, d, max) => { const [a, b, c] = t, e1 = sub(b, a), e2 = sub(c, a), h = cross(d, e2), det = dot(e1, h); if (Math.abs(det) < 1e-9) return false; const s = sub(o, a), u = dot(s, h) / det, q = cross(s, e1), v = dot(d, q) / det, dist = dot(e2, q) / det; return u >= 0 && v >= 0 && u + v <= 1 && dist > 1e-6 && dist < max - 1e-6; };
const occluded = state => { const sign = state.out.find(r => r.k === 'v30-plane'), m = sign.m, n = m.slice(8, 11), nl = Math.hypot(...n), normal = n.map(v => v / nl), tangent = m.slice(0, 3), tl = Math.hypot(...tangent);
const ts = state.out.filter(r => r !== sign && r.p[0] !== 5 && r.p[0] !== 8).flatMap(r => { const out = []; for (let i = 0; i < r.v.length; i += 24) out.push([0, 8, 16].map(k => Array.from(state.Y.M.apply(r.m, [...r.v.slice(i + k, i + k + 3), 1])).slice(0, 3))); return out; });
let count = 0; for (const angle of [0, -.66, .66]) for (const x of [-.49, -.3, -.1, 0, .1, .3, .49]) for (const y of [-.49, 0, .49]) {
const q = Array.from(state.Y.M.apply(m, [x, y, 0, 1])).slice(0, 3), direction = normal.map((v, i) => v * Math.cos(angle) + tangent[i] / tl * Math.sin(angle)), origin = q.map((v, i) => v + direction[i] * 8);
if (ts.some(t => hit(t, origin, direction.map(v => -v), 8))) count++; }
return count; }; assert.ok(occluded(before) > 0); assert.equal(occluded(after), 0); }); }
// === jingyuan-four-gate ===
{ const scope = H.createContext(); H.loadScripts(scope, ['data', 'math', 'geometry', 'footprints', 'm2c1-runtime-site']); const { JingyuanFourGate: gate, M, CAMPUS: campus } = scope.YY, parts = new Map();
gate.emit({ add(key, g, m, color, params) { parts.set(key.slice('jingyuan-four-gate-'.length), { key, g, m, params }); } }); const feature = id => campus.features.find(f => f.properties.pickId === id);
const bounds = name => { const { g } = parts.get(name); return [0, 1, 2].map(axis => { const v = g.v.filter((_, i) => i % 8 === axis); return [Math.min(...v), Math.max(...v)]; }); };
test('the photographed Four gate is on its own west wing line and mapped east-road spur', () => {
const outer = feature(168).geometry.coordinates[0], line = campus.features.find(f => f.properties.id === 'way/1192032414').geometry.coordinates;
const { m } = parts.get('sill'), p = [m[12], m[14]], d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), on = (a, b) => d(a, p) + d(p, b) - d(a, b); assert(Math.abs(on(...line)) < .001);
const west = outer.filter(v => d(v, p) < 8.2 && Math.abs(v[0] - p[0]) < .08); assert(west.some(a => west.some(b => d(a, b) > 15 && Math.abs(on(a, b)) < .001))); assert(m[8] < -.999 && m[2] > .999);
for (const { g, params } of parts.values()) { assert.equal(params[1], 168); assert(g.v.every(Number.isFinite)); }
const nameplate = M.apply(m, [1.64, 2.49, .566, 1]); assert(nameplate[2] > p[1]); assert.equal(feature(168).properties.references.at(-1).url, 'https://yenchingacademy.pku.edu.cn/info/1040/4633.htm'); });
test('the threshold accepts feet while both solid side assemblies leave the photographed centre open', () => { assert.equal(gate.collisionPart(parts.get('sill').key), 'stair'); for (const name of ['piers', 'pillows', 'timber']) {
const { key, g } = parts.get(name); assert.equal(gate.collisionPart(key), 'wall'); for (let k = 0; k < g.v.length; k += 24) { const x = [g.v[k], g.v[k + 8], g.v[k + 16]]; assert(Math.max(...x) < -.61 || Math.min(...x) > .61); } }
assert.deepEqual(bounds('sill')[0], [-.97, .97]); assert(bounds('sill')[1][1] > .20); assert(bounds('beam')[1][0] > 2.9 && bounds('roof')[1][0] >= 4);
assert(bounds('letters')[0][0] > 1.44 && bounds('letters')[2][0] > bounds('board')[2][1]); assert.equal(gate.collisionPart(parts.get('beam').key), null); });
test('rooted growth follows each outside pier, clearing the name boards and the centre opening', () => { const stems = parts.get('vine-stems'), leafNames = ['vine-light', 'vine-shade']; assert.equal(stems.g.plantSeasons, 15);
const base = stems.g.v.filter((_, i) => i % 8 === 1); assert(Math.min(...base) < -.08); const signRange = bounds('board')[0], stemsAndLeaves = [stems, ...leafNames.map(k => parts.get(k))]; for (const { key, g } of stemsAndLeaves) {
assert.equal(gate.collisionPart(key), null);
for (let i = 0; i < g.v.length; i += 8) { const [x, y, z] = g.v.slice(i, i + 3); assert(Math.abs(x) > 1.66 && Math.abs(x) < 2.8); if (y > 2.05 && y < 2.92 && z > .54) assert(Math.abs(x) > signRange[1] + .008); } }
for (const n of leafNames) { assert.equal(parts.get(n).g.plantSeasons, 7); assert.equal(parts.get(n).params[0], 45); }
assert(bounds('patina')[1][1] < 2 && bounds('paint-dark')[1][0] > 3.62); }); }
// === jingyuan-three-entry ===
{ const scope = H.createContext(); H.loadScripts(scope, ['data', 'math', 'geometry', 'footprints', 'm2c1-runtime-site']); const Y = scope.YY, items = new Map(), rows = new Float32Array(28); rows[21] = 167;
Y.JingyuanThreeEntry.emit({ add(key, mesh, matrix, color, params) { items.set(key.slice('jingyuan-three-entry-'.length), { key, mesh, matrix, color, params }); } });
const triangles = name => { const data = items.get(name).mesh.v, out = []; for (let n = 0; n < data.length; n += 24) out.push([0, 8, 16].map(i => data.slice(n + i, n + i + 3))); return out; }; const cuts = (name, x, y) => {
const values = []; for (const [a, b, c] of triangles(name)) { const e = Y.M.sub(b, a), f = Y.M.sub(c, a), d = e[0] * f[1] - e[1] * f[0]; if (Math.abs(d) < 1e-9) continue;
const u = ((x - a[0]) * f[1] - (y - a[1]) * f[0]) / d, v = (e[0] * (y - a[1]) - e[1] * (x - a[0])) / d; if (u >= 0 && v >= 0 && u + v <= 1) values.push(a[2] + u * e[2] + v * f[2]); }
return values; };
test('Courtyard Three east gateway retains two leaves in the photographed pose and a central clear slit', () => { assert.equal(items.get('doors').params[1], 167); const front = items.get('doors').matrix;
assert.ok(Math.abs(front[12] + 200.442) < .01 && Math.abs(front[14] - 232.422) < .01 && front[8] > .99); assert.ok(cuts('doors', .58, 1.5).some(z => Math.abs(z + .145) < .001));
assert.ok(cuts('doors', -.85, 1.5).every(z => z < -.6) && cuts('doors', -.85, 1.5).length > 0); assert.equal(cuts('doors', -.4, 1.5).length, 0);
for (const item of items.values()) { assert.ok(item.mesh.v.every(Number.isFinite)); assert.equal(item.params[1], 167); assert.equal(Y.JingyuanThreeEntry.collisionPart(item.key, new Float32Array(28), 0), null); } });
test('Sill, paired stone pillows and door leaf geometry supply collision; the sign mounts on masonry', () => {
for (const [name, kind] of Object.entries({ doors: 'wall', stone: 'wall', brick: 'wall', threshold: 'stair', board: null, lettering: null, iron: null, patina: null, pull: null }))
assert.equal(Y.JingyuanThreeEntry.collisionPart(items.get(name).key, rows, 0), kind); const ys = triangles('threshold').flat().map(p => p[1]); assert.ok(Math.abs(Math.min(...ys) - .278) < 1e-7 && Math.abs(Math.max(...ys) - .453) < 1e-7);
assert.ok(cuts('stone', 1.25, .6).length && cuts('stone', -1.25, .6).length); assert.ok(Math.abs(Math.max(...cuts('brick', 2.475, 2.22)) - Math.min(...cuts('board', 2.475, 2.22))) < .001);
for (const name of ['iron', 'patina', 'pull']) assert.ok(triangles(name).flat().some(p => p[0] < -.55) && triangles(name).flat().some(p => p[0] > 0)); });
test('Only the retained landing and four upright gate members add contacts from the original shared box bucket', () => { const facade = 'jingyuan167-gate-box', entry = Y.JingyuanThreeEntry;
assert.ok(entry.handles(facade) && entry.handles('jingyuan-three-entry-doors')); assert.ok(!entry.handles('jingyuan170-gate-box'));
for (const [material, height, expected] of [[21, .278143, 'stair'], [18, 3.562184, 'wall'], [20, 2.766792, 'wall'], [20, .253745, null], [20, .683159, null]]) {
const row = new Float32Array(56); row[28 + 21] = 167; row[28 + 20] = material; row[28 + 5] = height; assert.equal(entry.collisionPart(facade, row, 28), expected); row[28 + 21] = 166; assert.equal(entry.collisionPart(facade, row, 28), null);
} }); }
// === kaiyuan-xiezhi ===
test('the Kaiyuan west-gate sculpture has one picking record and its four feet meet a solid cap', () => { const context = H.createContext(); H.loadScripts(context, ['data', 'math', 'geometry', 'footprints', 'm2c1-runtime-landmarks']);
const Y = context.YY, old = Y.CAMPUS; assert.equal(old.features.some(f => f.properties.pickId === 1346), false); const siteSrc = H.readSrc('m2c1-runtime-site');
const kStart = siteSrc.indexOf('const id=1346,point=[267.15'), kEnd = siteSrc.indexOf('Y.NewSunTablet={'); const kaiSlice = '(function(Y){const {M,Geo:G,Footprints:F}=Y;{\n' + siteSrc.slice(kStart, kEnd) + '\n})(YY);';
vm.runInContext(kaiSlice, context); vm.runInContext(kaiSlice, context); assert.equal(Y.CAMPUS.features.length, old.features.length + 1); const properties = Y.KaiyuanXiezhi.feature.properties, [x, z] = properties.centre;
const building = old.features.find(f => f.properties.pickId === 102); assert.ok(x < building.properties.bounds[0] - 8 && z < building.properties.centre[1] - 20);
const roadway = old.features.find(f => f.properties.id === 'way/33278312'), road = roadway.geometry.coordinates, [sx, sz] = properties.walkApproach.p;
assert.ok(road.slice(1).some(([bx, bz], i) => { const [ax, az] = road[i], dx = bx - ax, dz = bz - az; return Math.abs(dx * (sz - az) - dz * (sx - ax)) < 1e-5 && (sx - ax) * (sx - bx) + (sz - az) * (sz - bz) <= 0; }));
assert.ok(x - sx > 4.5 && x - sx < 8); const rows = new Map(), plantRows = []; Y.Landscape42 = { elevation: () => .14 };
Y.KaiyuanXiezhi.emit({ add: (key, geometry, matrix, colour, flags) => { if (key === 'kaiyuan-xiezhi-planting') plantRows.push({ geometry, matrix, flags }); else rows.set(key, { geometry, matrix, flags }); } });
assert.equal(plantRows.length, 16); const planting = plantRows[0].geometry; assert.equal(planting.v.length / 24, 320); assert.equal(new Set(plantRows.map(row => [row.matrix[12], row.matrix[14]].join(','))).size, 16);
const segment = road.findIndex((point, i) => i + 1 < road.length && point[1] >= sz && road[i + 1][1] <= sz); assert.ok(segment >= 0); const ribbon = Y.Geo.ribbon(road, roadway.properties.width, .12).v, offset = segment * 6 * 8;
const ax = ribbon[offset], az = ribbon[offset + 2], bx = ribbon[offset + 8], bz = ribbon[offset + 10]; assert.ok(ax > road[segment][0] && bx > road[segment + 1][0]);
const dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz); let clearance = Infinity; for (const row of plantRows) { assert.equal(row.geometry, planting); assert.equal(row.flags[1], 1346); for (let i = 0; i < planting.v.length; i += 8) {
const [vx, , vz] = Y.M.apply(row.matrix, [planting.v[i], planting.v[i + 1], planting.v[i + 2], 1]); const along = ((vx - ax) * dx + (vz - az) * dz) / (len * len); assert.ok(along >= 0 && along <= 1);
clearance = Math.min(clearance, (dx * (vz - az) - dz * (vx - ax)) / len); } }
assert.ok(clearance > 1.20, 'planting entered the road shoulder: ' + clearance); assert.equal(rows.size, 2); const base = rows.get('kaiyuan-xiezhi-plinth'), animal = rows.get('kaiyuan-xiezhi-animal');
for (const row of [base, animal]) { assert.equal(row.flags[1], 1346); assert.deepEqual(Array.from(row.matrix).slice(12, 15).map(k => Math.round(100 * k)), [Math.round(100 * x), -6, Math.round(100 * z)]); }
assert.deepEqual(Array.from(animal.matrix), Array.from(base.matrix)); assert.equal(animal.geometry.v.length / 24, 1200);
const xyz = g => { const result = []; for (let i = 0; i < g.v.length; i += 8) result.push(g.v.slice(i, i + 3)); return result; };
const feet = xyz(animal.geometry), basePoints = xyz(base.geometry), cap = Math.max(...basePoints.map(p => p[1]));
assert.ok(Math.abs(Math.min(...feet.map(p => p[1])) - cap) < .001); assert.ok(Math.abs(Math.max(...feet.map(p => p[1])) - cap - 2.14) < .002);
for (const u of [-1, 1]) for (const v of [-1, 1]) { const foot = feet.filter(p => u * p[0] > .18 && v * p[2] > .25); assert.ok(foot.length > 0 && Math.min(...foot.map(p => p[1])) < cap + .003); }
assert.ok(feet.filter(p => p[1] < cap + .105).every(p => Math.abs(p[0]) < 1.07 && Math.abs(p[2]) < 1.43)); assert.equal(Y.KaiyuanXiezhiShape(), Y.KaiyuanXiezhiShape()); });
// === linhu-court ===
{ const c = H.createContext(); H.loadScripts(c, ['data', 'math', 'geometry', 'models', 'footprints', 'm2c1-bake-adapters', 'architecture-v30', 'm2b-buildings-east-south', 'landscape-v42', 'visibility', 'm2c1-runtime-site']);
const Y = c.YY, L = Y.LinhuCourt;
test('the footpath curves between the two wings and ends at a level basin and usable treads', () => {
const line = L.stations(), first = line[0], last = line.at(-1), length = line.slice(1).reduce((n, p, i) => n + Math.hypot(p.u - line[i].u, p.v - line[i].v), 0);
assert.ok(first.u < 0 && length > 22 && length < 35 && Math.abs(last.u - 15.2) < .001 && last.v < 8.35); const road = Y.CAMPUS.features.find(f => f.properties.pickId === 159).geometry.coordinates;
assert.ok(Math.hypot(...L.world(first.u, first.v).map((n, i) => n - road.at(-1)[i])) < .04); const roadY = L.floorHeight(...L.world(first.u, first.v), 2.36, 2.34); assert.ok(Math.abs(roadY - 2.48) < .0001);
for (const du of [-.73, .73]) for (const dv of [-.47, .47]) assert.ok(Math.abs(L.floorHeight(...L.world(15.2 + du, 10.18 + dv), 2.46, 2.34) - 2.578) < .00001); const frames = new Map();
L.emit({ add(name, mesh, m, col, meta) { assert.ok(mesh.v.length > 0 && mesh.v.length % 24 === 0); assert.equal(meta[1], 154); if (!frames.has(name)) frames.set(name, []); frames.get(name).push({ mesh, m }); } });
const pathMesh = frames.get('site-walk-linhu-pebbles')[0].mesh; for (let i = 0; i < pathMesh.v.length; i += 8) assert.ok(pathMesh.v[i + 4] > .99);
const kerb = frames.get('site-walk-linhu-edging')[0].mesh.v; let buried = 0; for (let i = 0; i < kerb.length; i += 8) if (kerb[i + 1] < -.30 && Math.abs(kerb[i + 4]) < .001) buried++;
assert.ok(buried > 100); assert.ok(frames.get('linhu-door-lattice')[0].mesh.v.length > 40 * 24); const panel = frames.get('linhu-garden-verge-panel')[0], mark = frames.get('linhu-garden-verge-mark')[0];
assert.ok(panel.mesh.v.length > 24 && mark.mesh.v.length === 17 * 6 * 8); assert.deepEqual(Array.from(panel.m), Array.from(mark.m));
const [smallU, smallV] = L.local(panel.m[12], panel.m[14]), [nearU, nearV] = L.local(...[12, 14].map(i => frames.get('linhu-garden-enamel')[0].m[i])); assert.ok(smallU > 15.2 && nearU < 15.2 && smallV < nearV);
assert.ok(frames.get('linhu-bamboo-shade').length >= 10 && frames.get('linhu-column-bases').length === 2); });
test('steps and the separate stone basin move in their existing building frame', () => { const rows = new Float32Array(6 * 28), before = [.48, .48, .32, .16, .1, .025];
for (const [i, v] of [6.82, 7.52, 7.85, 8.18, 10.18, 10.18].entries()) { const [x, z] = L.world(15.2, v); rows.set(Y.M.transform([x, i === 5 ? .685 : before[i] / 2, z], [1, before[i], 1]), i * 28); rows[i * 28 + 21] = 154; }
const g = Y.Geo.box(), out = L.fit(L.stepKey, rows, g); assert.equal(out.count, 6); assert.equal(out.geometry, g);
for (const [i, y] of [.48, .48, .361, .242, .338, .9355].entries()) assert.ok(Math.abs(out.data[i * 28 + 13] + out.data[i * 28 + 5] / 2 - y) < .0001); assert.equal(L.fit('other', rows, g), null);
const p = L.approach().p; assert.ok(Math.hypot(...L.pinePoint().map((v, i) => v - p[i])) > 5); });
test('mapped gate routes continue along the pebble paving and pass the basin on its west side', () => { H.loadScripts(c, ['m2c1-bake-core', 'walk-route-search', 'walk-network', 'm2c1-runtime-core']);
const roads = Y.CAMPUS.features.filter(f => f.properties.kind === 'road' && f.geometry.type === 'LineString');
const network = H.buildRawNetwork(roads.map(f => ({ points: f.geometry.coordinates, w: f.properties.width, source: f.properties.id })));
const end = roads.find(f => f.properties.id === 'way/272355335').geometry.coordinates.at(-1), points = L.visitorPath(end), distance = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
const length = points.slice(1).reduce((d, p, i) => d + distance(points[i], p), 0); assert.ok(length > 27 && length < 29); assert.ok(distance(points.at(-1), L.world(13.62, 8.61)) < .001);
for (const p of points) { const [u, v] = L.local(...p); if (v < 10.8 && v > 9.55) assert.ok(u < 13.66); assert.ok(distance(p, L.world(14.55, 18.8)) > .70); }
for (const gate of Y.CAMPUS.features.filter(f => f.properties.kind === 'gate')) { const arrival = Y.CampusArrivals.plan({ network }, gate.properties.centre, 154), ordinary = Y.WalkNetwork.plan({ network }, gate.properties.centre, end);
if (!ordinary) { assert.equal(arrival, null); continue; }
assert.equal(arrival.arrivalKind, 'garden'); assert.equal(arrival.arrivalOverlay, 9154); assert.deepEqual(Array.from(arrival.points.slice(-points.length), p => Array.from(p)), Array.from(points, p => Array.from(p)));
const sum = arrival.points.slice(1).reduce((d, p, i) => d + distance(arrival.points[i], p), 0); assert.ok(Math.abs(arrival.length - sum) < 1e-6); }
const existing = Y.CampusArrivals.approach({ network }, 154); assert.deepEqual(Array.from(existing.p), Array.from(L.approach().p));
let guide; Y.CampusArrivals.emit({ add(key, g, m, col, meta) { if (key === 'route-9154') { guide = g; assert.equal(meta[1], 959154); } } }, network); assert(guide.v.length > 120 * 24); assert.equal(L.guideHeight(...end, 2, 2.34), 2.32);
const last = points.at(-1); assert.ok(Math.abs(L.guideHeight(...last, 2, 2.34) - L.floorHeight(...last, 2, 2.34) - .032) < 1e-8); });
test('the original bamboo poles, branches and leaf sprays retreat together from the basin paving', () => { const woodKey = '050-bamboo-entry-provisional-cyl8_1', wood = [], patches = []; let woodMesh, leaves;
const engine = { add(key, g, m, col, meta) { if (key === woodKey) { woodMesh = g; wood.push(...m, 0, 0, 0, 1, ...meta, 0, 0, 1, 1); } if (key === L.bambooLeafKey) leaves = g; } };
const builder = Object.assign(Object.create(Y.Builder.prototype), { e: engine, origin: [0, 0, 0], rotation: 0, cache: {}, anim: 0 }); const feature = Y.CAMPUS.features.find(f => f.properties.id === Y.Building050.id);
Y.Building050.render(builder, feature, (k, g, col, mat, id) => engine.add(k, g, Y.M.identity(), col, [mat, id, 0, 0]));
const rows = new Float32Array(wood), single = new Float32Array([...Y.M.identity(), 0, 0, 0, 1, 3, 154, 0, 0, 0, 0, 1, 1]); const fitted = L.fit(woodKey, rows, woodMesh), foliage = L.fit(L.bambooLeafKey, single, leaves);
assert.equal(fitted.geometry, woodMesh); assert.equal(fitted.count, 180); assert.equal(foliage.data, single); assert.equal(foliage.geometry.v.length, leaves.v.length); assert.equal(leaves.v.length, 30 * 70 * 6 * 8);
const stations = L.stations(), edges = [-1, 1].map(side => stations.map(s => [s.u + side * s.nx * (s.r + .093), s.v + side * s.nz * (s.r + .093)])); const onPaving = (u, v) => {
const limits = edges.map(line => { for (let i = line.length - 1; i > 0; i--) { const a = line[i], b = line[i - 1]; if (v >= Math.min(a[1], b[1]) && v <= Math.max(a[1], b[1])) return a[0] + (v - a[1]) * (b[0] - a[0]) / (b[1] - a[1]); } });
return limits.every(Number.isFinite) && u >= Math.min(...limits) && u <= Math.max(...limits); }; const boundary = [...edges[0], ...edges[1].slice().reverse()];
const worldRing = (points, m) => points.map(([x, y, z]) => L.local(m[0] * x + m[4] * y + m[8] * z + m[12], m[2] * x + m[6] * y + m[10] * z + m[14])); const clearance = ring => {
const center = ring.reduce((a, p) => [a[0] + p[0] / ring.length, a[1] + p[1] / ring.length], [0, 0]); ring.sort((a, b) => Math.atan2(a[1] - center[1], a[0] - center[0]) - Math.atan2(b[1] - center[1], b[0] - center[0]));
if (ring.some(p => onPaving(...p))) return 0; const cross = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
const distance = (p, a, b) => { const x = b[0] - a[0], z = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * z) / (x * x + z * z || 1))); return Math.hypot(p[0] - a[0] - t * x, p[1] - a[1] - t * z); };
let net = Infinity;
for (const [i, a] of ring.entries()) for (const [j, cd] of boundary.entries()) { const b = ring[(i + 1) % ring.length], d = boundary[(j + 1) % boundary.length]; if (cross(a, b, cd) * cross(a, b, d) < 0 && cross(cd, d, a) * cross(cd, d, b) < 0) return 0; net = Math.min(net, distance(a, cd, d), distance(cd, a, b)); }
return net; };
const baseVertices = (g, accept) => { const points = new Map(); for (let i = 0; i < g.v.length; i += 8) { const v = g.v.slice(i, i + 3); if (accept(...v)) points.set(v.map(p => p.toFixed(6)).join(','), v); } return [...points.values()]; };
const poleRing = baseVertices(woodMesh, (x, y, z) => y === 0 && Math.hypot(x, z) > .9); let oldOnPaving = 0, oldRingHits = 0, moved = 0, checked = 0; for (let i = 0; i < 30; i++) {
const root = i * 6 * 28, dx = fitted.data[root + 12] - rows[root + 12], dz = fitted.data[root + 14] - rows[root + 14];
const original = L.local(rows[root + 12], rows[root + 14]), placed = L.local(fitted.data[root + 12], fitted.data[root + 14]); oldOnPaving += Number(onPaving(...original)); assert.equal(onPaving(...placed), false);
oldRingHits += Number(clearance(worldRing(poleRing, rows.subarray(root, root + 16))) === 0); assert.ok(clearance(worldRing(poleRing, fitted.data.subarray(root, root + 16))) > .045); checked++; if (Math.hypot(dx, dz) > .01) moved++;
for (let j = 0; j < 6 * 28; j++) { const k = j % 28, expected = k === 12 ? dx : k === 14 ? dz : 0; assert.ok(Math.abs(fitted.data[root + j] - rows[root + j] - expected) < .00002); }
const start = i * 70 * 6 * 8; for (let j = 0; j < 70 * 6 * 8; j++) { const expected = j % 8 === 0 ? dx : j % 8 === 2 ? dz : 0; assert.ok(Math.abs(foliage.geometry.v[start + j] - leaves.v[start + j] - expected) < .00002); } }
assert.equal(oldOnPaving, 8); assert.equal(oldRingHits, 10); assert.equal(moved, 10); L.emit({ add(k, g, m) { if (k.startsWith('linhu-bamboo-')) patches.push({ k, g, m }); } });
const clumps = patches.filter(p => p.k === 'linhu-bamboo-culms'); assert.equal(clumps.length, 12); const first = clumps[0].m, uv = L.local(first[12], first[14]); assert.ok(Math.hypot(uv[0] - 12.502, uv[1] - 8.351) < .00002);
const oldGaps = [.010969, .024774, .014528, .015266, .011485, .010686, .005644, .008147, .008078, .007669, .022205, .016652]; for (const [i, { m }] of clumps.entries()) {
const authored = Y.Landscape42.elevation(m[12], m[14]) + .012, minBurial = authored - m[13] - oldGaps[i]; assert.ok(minBurial >= .005 && minBurial <= .008);
for (const p of patches.slice(i * 4, i * 4 + 4)) assert.deepEqual(Array.from(p.m), Array.from(m)); }
const shoots = []; for (const point of baseVertices(clumps[0].g, (x, y, z) => Math.abs(y) < .008)) {
const group = shoots.find(g => Math.hypot(g[0][0] - point[0], g[0][2] - point[2]) < .051); if (group) group.push(point); else shoots.push([point]); }
assert.equal(shoots.length, 4); for (const { m } of clumps) for (const ring of shoots) { assert.ok(clearance(worldRing(ring, m)) > .045); checked++; }
assert.equal(checked, 78); });
test('stone insets follow the finished courtyard gravel and leave both planting beds open', () => { H.loadScripts(c, ['m2c1-runtime-core']);
const T = Y.CampusTerrain; T.configure(H.readJSON('data/campus-relief.json'), H.readJSON('data/terrain-ground-faces.json')); let raw; L.emit({ add(key, g) { if (key === 'site-walk-linhu-pebbles') raw = g; } });
const pebble = T.warp('site-walk-linhu-pebbles', raw).v, inset = T.warp(L.oldCourtKey, {}).v; assert(inset.length > 24);
const height = (v, x, z) => { for (let i = 0; i < v.length; i += 24) { const dx = v[i + 8] - v[i], dz = v[i + 10] - v[i + 2], ex = v[i + 16] - v[i], ez = v[i + 18] - v[i + 2], det = dx * ez - dz * ex; if (Math.abs(det) < 1e-9) continue; const a = ((x - v[i]) * ez - (z - v[i + 2]) * ex) / det, b = ((z - v[i + 2]) * dx - (x - v[i]) * dz) / det; if (a >= -1e-7 && b >= -1e-7 && a + b <= 1 + 1e-7) return v[i + 1] + a * (v[i + 9] - v[i + 1]) + b * (v[i + 17] - v[i + 1]); } return null; };
const sides = new Set(); for (let i = 0; i < inset.length; i += 24) {
const x = (inset[i] + inset[i + 8] + inset[i + 16]) / 3, z = (inset[i + 2] + inset[i + 10] + inset[i + 18]) / 3, [u, v] = L.local(x, z), y = (inset[i + 1] + inset[i + 9] + inset[i + 17]) / 3, bed = height(pebble, x, z);
assert.notEqual(bed, null); assert(Math.abs(y - bed - .009) < .00005); sides.add(Math.sign(u - 15.2)); assert(v > 10.6 && v < 11.5); }
assert.equal(sides.size, 2); for (const [u, v] of [[12.335, 9.1], [18.065, 9.1], [11.7, 13.4], [18.5, 14.1], [10.2, 14.6], [21, 15]]) { assert.equal(height(inset, ...L.world(u, v)), null);
assert.equal(height(pebble, ...L.world(u, v)), null, 'soil stays accessible to planted roots'); } }); const packet = process.env.PKU_LINHU_WALK_PACKET || path.join(H.APP, 'assets/runtime-v46/scene/relief-walkways.json');
test('the three approach treads reach the front leaves while the two porch columns stop the walker', { skip: !fs.existsSync(packet) }, () => { H.loadScripts(c, ['m2c1-bake-core', 'walk-route-search', 'walk-network', 'm2c1-runtime-core']);
H.loadAppSlice(c); const T = Y.CampusTerrain; T.configure(H.readJSON('data/campus-relief.json')); T.registerDecks(JSON.parse(fs.readFileSync(packet, 'utf8'))); for (const off of [0, -.58, .58, -1.54, 1.54]) {
const at = v => L.world(15.2 + off, v), net = { nodes: [{}, {}], edges: [{ id: 0, a: 0, b: 1, points: [at(9), at(8.5)], w: 3 }] }; const w = Y.WalkNetwork.createWalker(Y.CAMPUS, { network: net }); w.position = at(8.58);
const forward = []; let stop = null; for (let v = 8.57; v > 6.05; v -= .014) { const p = at(v); if (!w.tryStep(p)) { stop = v; break; } forward.push([p, w.supportHeight()]); }
const atColumn = Math.abs(off) > 1; assert(stop != null && T.wallHits(...at(stop), w.supportHeight() + .23, w.supportHeight() + 1.68, .22)); assert(atColumn ? stop > 7.03 && stop < 7.08 : stop > 6.65 && stop < 6.71);
assert(!w.allowed(at(5.9)), 'the building stays enclosed'); for (const [p, y] of forward.slice(0, -1).reverse()) { assert(w.tryStep(p)); assert(Math.abs(w.supportHeight() - y) < .001); } } }); }
// === liushui-south-forecourt ===
{
test('Liu Shui asphalt, connector, lawn cut and walking up the south access road', () => { const { Y, T } = H.loadWalkEnv(['m2b-buildings-west-central', 'm2c1-runtime-site']);
const B = Y.Building004, G = Y.LiushuiSouthGround, building = Y.CAMPUS.features.find(f => f.properties.pickId === 7); const road = Y.CAMPUS.features.find(f => f.properties.id === 'way/1111656405'), layout = B.southApproach(road);
const meshes = new Map(), floors = [], courts = [], walls = []; const b = new Y.Builder({ add(key, g, m, col, props) { const row = new Float32Array(28); row.set(m); row.set(props, 20); let geom = { v: new Float32Array(g.v) };
if (T.isSurface(key)) { geom = T.warp(key, geom); meshes.set(key, geom.v); }
else row[13] += T.objectHeight(7, row[12], row[14]); G.collect(key, () => geom, row, Y, (_, t) => courts.push(...t.flat()), (_, t) => walls.push(...t.flat()), t => floors.push(...t.flat())); } }); b.lettering = () => {};
B.render(b, building, (key, g, col, mat, id) => b.e.add(key, g, Y.M.identity(), col, [mat, id, 0, 0])); const deck = floors.concat(courts); deck.crossingEnd = 0; deck.courts = [[7, floors.length / 3, deck.length / 3]];
deck.buildingPorches = [G.porch]; deck.obstacles = { version: 2, regions: [{ bounds: building.properties.bounds, mesh: walls }] }; T.registerDecks(deck);
const at = (a, c, t) => a.map((p, i) => p + t * (c[i] - p)), near = (a, c, tol = .001) => assert(Math.abs(a - c) < tol, `${a} and ${c}`), rawGround = T.height; const top = (v, [x, z]) => { let y = -Infinity;
for (let i = 0; i < v.length; i += 24) { const a = i, b = i + 8, c = i + 16, dx = x - v[a], dz = z - v[a + 2], ux = v[b] - v[a], uz = v[b + 2] - v[a + 2], vx = v[c] - v[a], vz = v[c + 2] - v[a + 2], det = ux * vz - uz * vx;
if (Math.abs(det) < 1e-10) continue; const u = (dx * vz - dz * vx) / det, t = (ux * dz - uz * dx) / det; if (Math.min(u, t, 1 - u - t) > -1e-7) y = Math.max(y, v[a + 1] + u * (v[b + 1] - v[a + 1]) + t * (v[c + 1] - v[a + 1])); }
return y; }; const asphalt = meshes.get(G.forecourtKey), link = meshes.get(G.approachKey), pad = T.objectHeight(7, 0, 0); for (let i = 0; i <= 100; i++) {
const t = .0001 + .9998 * i / 100, roadRim = at(...layout.roadEdge, t), front = at(layout.walk[1], layout.walk[2], t), rear = at(layout.walk[0], layout.walk[3], t);
near(top(asphalt, [roadRim[0] - .0001, roadRim[1]]), rawGround(...roadRim) + .12, .001); if (t < .01 || t > .99) continue; near(top(asphalt, at(front, rear, -.0001)), top(link, at(front, rear, .0001)), .001);
near(top(link, at(front, rear, .9999)), pad + .20); }
assert.ok(asphalt.length > 4 * 24); const geom = Y.Footprints.surface({ type: 'Polygon', coordinates: [[[380, -102], [425, -102], [425, -82], [380, -82], [380, -102]]] }, .08);
const original = new Float32Array(geom.v), cut = T.warp('lawn-385', { v: original }).v; for (const p of [[407.884, -91.469], [396.273, -90.196], at(layout.walk[0], layout.walk[2], .5)]) assert.equal(top(cut, p), -Infinity);
for (const p of [[394.3, -94.89], [404, -95.1], [391, -86]]) near(top(cut, p), rawGround(...p) + .08);
const roadStart = at(...road.geometry.coordinates.slice(0, 2), 3 / Math.hypot(...road.geometry.coordinates[1].map((p, i) => p - road.geometry.coordinates[0][i])));
const front = at(layout.walk[1], layout.walk[2], .5), lip = at(layout.walk[0], layout.walk[3], .5); const line = [roadStart, at(...layout.roadEdge, .5), at(front, lip, -.55), front, lip, at(front, lip, 1.88)];
const w = Y.WalkNetwork.createWalker(Y.CAMPUS, { network: { nodes: [{}, {}], edges: [{ id: 0, a: 0, b: 1, points: road.geometry.coordinates, w: road.properties.width }] } });
assert(w.enterNearby(roadStart)); near(Math.hypot(...w.position.map((p, i) => p - roadStart[i])), 0); for (const pts of [line, line.slice().reverse()]) for (let i = 1; i < pts.length; i++) {
const a = pts[i - 1], c = pts[i], n = Math.ceil(Math.hypot(...a.map((v, k) => v - c[k])) / .04); for (let j = 1; j <= n; j++) { const p = at(a, c, j / n); assert(w.tryStep(p), 'accepted ground at ' + p);
const heights = [top(meshes.get(G.forecourtKey), p), top(meshes.get(G.approachKey), p)]; if (Y.Footprints.insideRing(p, G.porch.ring) && B.southCoord(p)[1] >= 0) heights.push(T.objectHeight(7, ...p) + .20);
if (Number.isFinite(Math.max(...heights))) near(w.supportHeight(), Math.max(...heights), .001); } }
w.position = line.at(-1); let stopped; for (let t = 1.885; t < 2.2; t += .005) { const p = at(front, lip, t); if (!w.tryStep(p)) { stopped = B.southCoord(p)[1]; break; } }
assert(stopped > 3.2 && stopped < 3.6, 'closed door hardware stops the body'); assert(!w.allowed(at(front, lip, 2.2))); }); }
// === office-qilin ===
{ const model = () => { const c = H.createContext(); H.loadScripts(c, ['data', 'math', 'geometry', 'footprints', 'office-qilin-carving', 'm2b-monuments-pavilion']); return c.YY; };
test('office qilin flank the danchi at the measured interval with west-facing hooves and turned heads', () => { const Y = model(), parts = []; Y.OfficeQilinFinish.emit({ add(key, g, m, col, p) { parts.push({ key, g, m, p, col }); } });
assert.equal(parts.length, 6); const [baseN, reliefN, n, baseS, reliefS, s] = parts, dist = Math.hypot(n.m[12] - s.m[12], n.m[14] - s.m[14]); assert.ok(dist > 17.09 && dist < 17.12);
assert.equal(baseN.g, baseS.g); assert.notDeepEqual(reliefN.g.v, reliefS.g.v); for (const row of parts) { assert.equal(row.p[1], 105); assert.equal(row.p[0], 22); assert.equal(row.m[13], 0); assert.ok(row.m[8] < -.999); }
const bounds = (g, axis, ylo = -Infinity) => { let lo = Infinity, hi = -Infinity; for (let i = 0; i < g.v.length; i += 8) if (g.v[i + 1] > ylo) { lo = Math.min(lo, g.v[i + axis]); hi = Math.max(hi, g.v[i + axis]); } return [lo, hi]; };
assert.equal(bounds(baseN.g, 1)[1], .98); const y = bounds(n.g, 1); assert.ok(y[0] >= .94 && y[0] < 1.02 && y[1] > 2.68 && y[1] < 2.75);
const a = bounds(n.g, 0, 2.45), b = bounds(s.g, 0, 2.45); assert.ok(a[0] + a[1] > 0 && b[0] + b[1] < 0); assert.equal(baseN.col, reliefN.col); assert.equal(baseS.col, reliefS.col);
assert.equal(n.col, '#bfc2c0'); assert.equal(s.col, '#c4c2bb'); for (const base of [baseN, reliefN, baseS, reliefS]) for (let i = 7; i < base.g.v.length; i += 8) assert.notEqual(base.g.v[i], -105); const decorations = [];
for (const { g } of [n, s]) { assert.ok(g.v.length / 24 <= 55000 && g.v.every(Number.isFinite)); const deep = [], exposed = [], prep = [], toe = [[], []]; for (let i = 0; i < g.v.length; i += 8) {
const [x, y, z, nx, ny, nz, light, mark] = g.v.slice(i, i + 8), h = y - .98; assert.equal(mark, -105); assert.ok(light >= 0 && light <= 1); assert.ok(Math.abs(Math.hypot(nx, ny, nz) - 1) < 1e-5);
if (h > 1 && h < 1.12 && z > .50 && ny < -.35) deep.push(light); if (h > 1.44 && ny > .5) exposed.push(light); if (Math.abs(x) < .166 && z > .61 && h < .19) prep.push([x, h, z]);
if (h < .025 && Math.abs(x) > .18 && Math.abs(x) < .44 && z > .38) toe[x < 0 ? 0 : 1].push(z); }
const median = xs => xs.sort((a, b) => a - b)[Math.floor(xs.length / 2)]; assert.ok(deep.length > 80 && exposed.length > 100); assert.ok(median(deep) < .65 && median(exposed) > .92);
for (const half of toe) { assert.ok(half.length > 30); assert.ok(median(half) < .665); }
const top = prep.reduce((a, b) => b[1] > a[1] ? b : a); assert.ok(top[1] > .168 && top[1] < .180 && Math.abs(top[2] - .757) < .015); assert.ok(prep.some(q => q[1] < 0) && prep.some(q => q[1] > .13));
decorations.push(prep.filter(q => q[1] > .029 && q[1] < .046 && q[2] > .79).map(q => q[2])); }
assert.notDeepEqual(decorations[0], decorations[1]); });
test('legacy removal is restricted to the old pair and leaves neighbouring instance rows bit-exact', () => { const Y = model(), geometry = {}, key = 'v30-box', rows = new Float32Array(8 * 28), sp = new Float32Array(8 * 5);
for (let i = 0; i < 8; i++) { const k = i * 28; rows[k] = i; rows[k + 12] = i % 2 ? -317.497 : -317.927; rows[k + 14] = i % 2 ? -132.869 : -160.622; rows.set([178 / 255, 181 / 255, 168 / 255], k + 16); rows[k + 20] = 10; rows[k + 21] = 105; sp[i * 5] = i; }
rows[21] = 54; rows[7 * 28 + 12] += 7; const fit = Y.OfficeQilinFinish.fit(key, rows, sp, geometry); assert.equal(fit.count, 2); assert.equal(fit.geometry, geometry);
assert.deepEqual(Array.from(fit.data), [...rows.slice(0, 28), ...rows.slice(-28)]); assert.deepEqual(Array.from(fit.spatial), [...sp.slice(0, 5), ...sp.slice(-5)]);
assert.equal(Y.OfficeQilinFinish.fit(key, fit.data, fit.spatial, geometry), null); assert.equal(Y.OfficeQilinFinish.handles('010-forecourt-lion-core'), false); }); }
// === old-biology-entry ===
{ const ctx = H.createContext(); H.loadScripts(ctx, ['data', 'math', 'geometry', 'footprints', 'visibility', 'm2c1-runtime-site']); const Y = ctx.YY, E = Y.OldBiologyEntry, parts = new Map();
E.emit({ add(k, g, m, c, props) { parts.set(k, { g, m, props }); } }); const heights = (g, x, z) => { const h = []; for (let k = 0; k < g.v.length; k += 24) {
const a = g.v.slice(k, k + 3), b = Y.M.sub(g.v.slice(k + 8, k + 11), a), c = Y.M.sub(g.v.slice(k + 16, k + 19), a), den = b[2] * c[0] - b[0] * c[2]; if (den <= 1e-8) continue;
const u = ((z - a[2]) * c[0] - (x - a[0]) * c[2]) / den, v = (b[2] * (x - a[0]) - b[0] * (z - a[2])) / den; if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) h.push(a[1] + b[1] * u + c[1] * v); }
return h; }; const eq = (a, b) => assert.ok(Math.abs(a - b) < 1e-5, `${a} versus ${b}`);
const row = (w, h, d, id = 188, mat = 24) => { const r = new Float32Array(28); r.set(Y.M.transform([0, h / 2, 0], [w, h, d], .039)); r[20] = mat; r[21] = id; return r; };
test('Three flights and two continuous stone strips share the retained platform edge', () => { const stair = parts.get('old-biology-entry-treads'), band = parts.get('old-biology-entry-inclined-stone');
assert.equal(stair.props[1], 188); assert.equal(band.props[1], 188);
for (const x of [-5, 0, 5]) for (const [z, y] of [[4.24, .68], [4.75, .48], [5.2, .28]]) { eq(heights(stair.g, x, z)[0], y); assert.equal(heights(band.g, x, z).length, 0); }
for (const x of [-2.76, 2.76]) for (let n = 0; n <= 28; n++) { const z = 4 + 1.47 * n / 28; eq(heights(band.g, x, z)[0], .68 - .60 * n / 28); assert.equal(heights(stair.g, x, z).length, 0); }
const p = Y.M.apply(stair.m, [0, 0, 5.47, 1]), toe = E.point(0, 5.47); eq(p[0], toe[0]); eq(p[2], toe[1]); });
test('Only the four legacy tread rows are removed, and the remaining box instances retain order', () => { const key = '058-south-porch-provisional-box', pl = row(16.1, .68, 4), other = row(15.74, .17, .38, 187), post = row(.98, 3.55, .98);
const orig = Float32Array.from([pl, row(15.74, .68, .38), row(15.74, .51, .38), other, row(15.74, .34, .38), row(15.74, .17, .38), post].flatMap(r => [...r])); const result = E.fit(key, orig, Y.Geo.box()); assert.equal(result.count, 3);
assert.deepEqual([...result.data], [...pl, ...other, ...post]); assert.equal(E.fit(key, result.data, result.geometry), null);
assert.equal(E.collisionPart(key, result.data, 0), 'stair'); assert.equal(E.collisionPart(key, result.data, 28), null);
assert.equal(E.collisionPart(key, result.data, 56), 'wall'); assert.equal(E.collisionPart(key, row(16.36, .32, 4.12), 0), null); });
test('The existing western inclined slab has an upward top; glazing and handrails register as obstacles', () => {
const base = '058-south-porch-provisional-', key = base + 'west-along-wall-ramp', r = row(1, 1, 1), a = E.fit(key, r, Y.Geo.box());
assert.strictEqual(a.data, r); for (const [x, h] of [[-16.2, .03], [-12.125, .355], [-8.05, .68]]) eq(heights(a.geometry, x, 1.9)[0], h);
assert.equal(E.collisionPart(key, r, 0), 'stair'); assert.equal(E.collisionPart(base + 'cyl8_1', r, 0), 'wall');
assert.equal(E.collisionPart('058-main-058-face-2-058-window-0-058-photo-entrance-infill-box', row(.39, 2.39, .045, 188, 5), 0), 'wall'); });
test('The real 1.8 m south route clears each tread and retains the normal approach height', () => { const a = [144.802, 107.359], osm = [143.905, 83.143], length = Math.hypot(osm[0] - a[0], osm[1] - a[1]);
const b = a.map((v, i) => v + (osm[i] - v) * 22.95 / length), r = E.routeRibbon(a, b), stairs = parts.get('old-biology-entry-treads').g; const angle = Math.atan2(3.62, 92.808), origin = E.point(0, 0);
const local = ([x, z]) => [(x - origin[0]) * Math.cos(angle) - (z - origin[1]) * Math.sin(angle), (x - origin[0]) * Math.sin(angle) + (z - origin[1]) * Math.cos(angle)];
for (const [z, h] of [[6, .08], [5.469, .28], [4.979, .48], [4.489, .68], [2, .68]]) { const t = (z - local(a)[1]) / (local(b)[1] - local(a)[1]), centreX = local(a)[0] + (local(b)[0] - local(a)[0]) * t;
for (const d of [-.89, 0, .89]) { const x = centreX + d, p = E.point(x, z), y = heights(r, ...p); assert.ok(y.length); eq(y[0], .32 + h - .08); if (z >= 4 && z <= 5.47) eq(y[0] - heights(stairs, x, z)[0], .24); } }
assert.equal(r.v.length / 24, 14); });
test('The dark forecourt runs across the three stair toes and meets only the existing south path', () => { const pad = parts.get('site-walk-old-biology-forecourt'); assert.equal(pad.props[0], 15); assert.equal(pad.props[1], 188);
for (const x of [-7.86, -2.76, 0, 1.25, 2.76, 7.86]) { eq(heights(pad.g, ...E.point(x, 5.471))[0], .026); eq(heights(pad.g, ...E.point(x, 6.47))[0], .026);
assert.equal(heights(pad.g, ...E.point(x, 5.46)).length, 0); assert.equal(heights(pad.g, ...E.point(x, 7.98)).length, 0); }
const a = [144.802, 107.359], b = [143.905, 83.143], dx = b[0] - a[0], dz = b[1] - a[1], d = Math.hypot(dx, dz), normal = [-dz / d, dx / d]; const e = E.point(0, 7.97), u = E.point(1, 7.97).map((v, i) => v - e[i]), south = [-u[1], u[0]];
const pathEnd = off => { const p = a.map((v, i) => v + off * normal[i]), t = ((e[0] - p[0]) * south[0] + (e[1] - p[1]) * south[1]) / (dx * south[0] + dz * south[1]); return [p[0] + dx * t, p[1] + dz * t]; };
const mouth = parts.get('site-walk-old-biology-path-mouth'); for (const off of [-.999, 0, .999]) { const p = pathEnd(off); eq(heights(pad.g, ...p)[0], .026); eq(heights(mouth.g, ...p)[0], .026);
const scale = 1.4 / (dx * south[0] + dz * south[1]); eq(heights(mouth.g, p[0] + dx * scale, p[1] + dz * scale)[0], .12); }
for (const off of [-1.05, 1.05]) eq(heights(pad.g, ...pathEnd(off))[0], .026); for (const u of [-.1, 0, .18, .30, 1.25, 2.2, 2.4]) for (let s = 6.47; s < 7.97; s += .04) eq(heights(pad.g, ...E.point(u, s))[0], .026);
H.loadScripts(ctx, ['m2c1-runtime-core']); const road = Y.Geo.ribbon([a, b], 2, .12), cut = { v: Y.CampusTerrain.cutFootprint(new Float32Array(road.v), E.apronCut) };
assert.ok(heights(road, ...E.point(1.2, 6)).length); assert.equal(heights(cut, ...E.point(1.2, 6)).length, 0); for (const s of [7.98, 9.36]) assert.equal(heights(cut, ...E.point(1.2, s)).length, 0);
for (const s of [5.46, 9.38, 9.5]) eq(heights(cut, ...E.point(1.2, s))[0], .12); }); }
// === research-entrance338 ===
{ const target = 'src/m2c2-bake-early.js'; function disableEntrance(file, code) { if (file !== target) return code; const replacements = [['b.id=f.properties.pickId;courtyardEntry(b);', 'b.id=f.properties.pickId;'],
["key.startsWith('v30-walls-4-')?cutEntry(g):g", 'g'], ['north&&Math.abs(t-ENTRY.u)<ENTRY.w/2+.18?ENTRY.top:.30', '.30'], ['if(north&&floor===0&&\nMath.abs(t-ENTRY.u)<ENTRY.w/2+ww/2)continue;', '']];
for (const [from, to] of replacements) { assert.ok(code.includes(from), `counterfactual anchor exists: ${from}`); code = code.replace(from, to); }
return code; }
const state = H.loadIndexChain({ until: 'src/scene-v29.js' }), baseState = H.loadIndexChain({ until: 'src/scene-v29.js', transform: disableEntrance }); const current = H.captureModel(state, 4), base = H.captureModel(baseState, 4);
const hash = x => crypto.createHash('sha256').update(JSON.stringify(x)).digest('hex');
const triContains = (p, a, b, c) => { const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (Math.abs(cross(a, b, c)) < 1e-10) return false; const q = [cross(a, b, p), cross(b, c, p), cross(c, a, p)]; return q.every(x => x >= -1e-7) || q.every(x => x <= 1e-7); };
const wallHits = (record, E, u, y) => { for (let i = 0; i < record.v.length; i += 24) { const tri = [0, 8, 16].map(k => Array.from(E.entryCoord(record.v.slice(i + k, i + k + 3)))); if (tri.some(p => Math.abs(p[2]) > .01)) continue; if (triContains([u, y], ...tri.map(p => p.slice(0, 2)))) return true; } return false; };
test('research entrance runs through maintained index order and retains fit limits', () => { assert.deepEqual(state.loaded, baseState.loaded); assert.equal(state.loaded.filter(x => x === target).length, 1);
assert.ok(current.out.some(r => r.k.startsWith('research1-main-entry338-'))); assert.equal(current.result.mainEntrancesVerified, false); assert.equal(current.result.mainEntrance338.wallBasis, 'user-located-courtyard-face');
assert.equal(current.result.mainEntrance338.axis, 'display-fit'); assert.equal(current.result.mainEntrance338.dimensionsMeasured, false); });
test('counterfactual preserves all low-wing and rooftop records, and the independent No. 2 building', () => {
for (const prefix of ['research1-north-', 'v30-roof-', 'v30-roof-ends-']) { const a = current.out.filter(r => r.k.startsWith(prefix)), b = base.out.filter(r => r.k.startsWith(prefix)); assert.ok(b.length, prefix); assert.equal(hash(a), hash(b), prefix); }
assert.equal(hash(H.captureModel(state, 253).out), hash(H.captureModel(baseState, 253).out)); const windows = x => x.out.filter(r => r.k.startsWith('research1-main-courtyard-') && r.p[0] === 5);
assert.equal(windows(current).length, windows(base).length - 1, 'only the entrance bay window is removed'); });
test('real main-wall triangles are cut across the door, not covered by decorative glass', () => {
const E = state.Y.Research1Details, a = current.out.find(r => r.k.startsWith('v30-walls-4-')), b = base.out.find(r => r.k.startsWith('v30-walls-4-')); assert.ok(a && b);
for (const offset of [-2.9, -2, -1, 0, 1, 2, 2.9]) for (const y of [.6, 1.5, 2.7, 3.6]) {
const u = E.ENTRY.u + offset; assert.ok(wallHits(b, E, u, y), 'counterfactual proves previous solid wall'); assert.ok(!wallHits(a, E, u, y), 'new aperture must be genuinely clear'); }
assert.equal(current.out.filter(r => r.k.startsWith('research1-main-entry338-') && r.p[0] === 5).length, 12, 'six lower panels and six transoms'); });
test('complete model is finite, changed geometry has unit normals, and first-key reuse is consistent', () => { const keys = new Map(); for (const r of current.out) {
assert.equal(r.p[1], 4); assert.ok(r.m.every(Number.isFinite)); assert.equal(r.v.length % 24, 0); assert.ok(r.v.every(Number.isFinite));
if (r.k.startsWith('research1-main-entry338-') || r.k.startsWith('v30-walls-4-')) for (let i = 0; i < r.v.length; i += 8) assert.ok(Math.abs(Math.hypot(...r.v.slice(i + 3, i + 6)) - 1) < 2e-5, `unit normal in ${r.k}`);
const h = hash(r.v.map(Math.fround)); if (keys.has(r.k)) assert.equal(h, keys.get(r.k), `same geometry key cannot carry a different mesh: ${r.k}`); else keys.set(r.k, h); } }); }
// === research2-atrium338 ===
{ const target = 'src/m2b-buildings-east-south.js'; const records = state => { const Y = state.Y, f = Y.CAMPUS.features.find(f => f.properties.pickId === 253), out = [];
const b = new Y.Builder({ add(k, g, m, c, p, uv) { out.push({ k, v: Array.from(g.v), m: Array.from(m), c, p: Array.from(p), detailWidth: g.detailWidth, uv: uv && Array.from(uv) }); } });
Y.Architecture30.render(b, f, (k, g, c, mat, id) => b.e.add(k, g, Y.M.identity(), c, [mat, id, 0, 0])); return out; }; const state = H.loadIndexChain({ until: 'src/scene-v29.js' }), out = records(state);
const grid = out.find(x => x.k.includes('atrium-grid')), glass = out.find(x => x.k === '070-atrium-glass');
const bucket = row => { const data = new Float32Array(28); data.set(row.m); data.set([1, 1, 1, 1], 16); data.set(row.p, 20); const b = { data, detailWidth: row.detailWidth }; b.spatial = state.Y.Visibility.prepare(data, { v: row.v }); state.Y.Visibility.compile(b); return b; };
test('structural glazing grid survives the actual aerial visibility selector', () => { assert.ok(grid && glass); const b = bucket(grid), old = bucket({ ...grid, detailWidth: .12 }), s = b.spatial;
const eye = [s[0], s[1] + 180, s[2]], options = { selected: 253, vegetation: true, detail: true }; assert.equal(state.Y.Visibility.select(old, [], eye, 700, options).count, 0, 'counterfactual reproduces whole-grid disappearance');
assert.equal(state.Y.Visibility.select(b, [], eye, 700, options).count, 1, 'structural grid stays visible with unchanged global policy'); });
test('glazing and every grid triangle face upward, with finite unit normals', () => {
for (const r of [glass, grid]) for (let i = 0; i < r.v.length; i += 8) { assert.ok(r.v.slice(i, i + 8).every(Number.isFinite)); assert.ok(r.v[i + 4] > .99); assert.ok(Math.abs(Math.hypot(...r.v.slice(i + 3, i + 6)) - 1) < 2e-5); }
assert.equal(glass.p[0], 44); assert.equal(grid.p[0], 9); });
test('only visibility metadata changes: all geometry transforms and materials are retained', () => {
const before = H.loadIndexChain({ until: 'src/scene-v29.js', transform(file, code) { if (file === target) { assert.ok(code.includes("mesh('atrium-grid',grid,C.frame,9);")); code = code.replace("mesh('atrium-grid',grid,C.frame,9);", "grid.detailWidth=.12;mesh('atrium-grid',grid,C.frame,9);"); } return code; } });
const withoutWidth = rows => rows.map(({ detailWidth, ...r }) => r); assert.deepEqual(withoutWidth(out), withoutWidth(records(before))); }); }
// === resource-hotel338 ===
{ const MODULE = 'src/m2c2-bake-late.js', lateSrc = H.readSrc('m2c2-bake-late'), ID = 'way/240825484'; const hotelSlice = lateSrc.slice(lateSrc.indexOf("(function (){const ID='way/240825484'"), lateSrc.indexOf('// --- water280'));
const loadChain = ({ skip = false, transform } = {}) => H.loadIndexChain({ until: 'src/scene-v29.js', transform: (file, code) => { if (file === MODULE && skip) return code.replace(hotelSlice, '');
return transform ? transform(file, code) : code; } }); const hotelOpaqueBoxContains = (point, r) => { if (!r.k.endsWith('-box') || r.p[0] === 5) return false; const d = point.map((v, i) => v - r.m[12 + i]);
for (let j = 0; j < 3; j++) { const v = r.m.slice(j * 4, j * 4 + 3), sq = v.reduce((s, x) => s + x * x, 0), u = v.reduce((s, x, i) => s + x * d[i], 0) / sq; if (Math.abs(u) > .5 - 1e-5) return false; }
return true; }; const assertHotelOpenings = state => { const { out } = H.captureModel(state, 1338);
for (const [x, y, z, label] of [[-.17, 1.2, 67.7, 'door below former window sill'], [-.17, .30, 67.7, 'waist band at door'], [1.13, 22.15, 10.8, 'small west tower window'], [1.83, 22.1, 85.1, 'lower lantern window'], [1.83, 25.0, 85.1, 'upper lantern window']]) {
const q = state.Y.ResourceHotel338.world(x, z), point = [q[0], y, q[1]]; assert.equal(out.filter(r => hotelOpaqueBoxContains(point, r)).length, 0, label + ' remains an actual opening'); } }; const assertHotelFrameDepth = state => {
const { out } = H.captureModel(state, 1338), panes = out.filter(r => r.k.endsWith('-box') && r.p[0] === 5), frames = out.filter(r => r.k.endsWith('-box') && r.p[0] === 29);
assert.ok(panes.length > 200, 'checks the full emitted hotel, including door and towers'); for (const pane of panes) {
const axes = [0, 1, 2].map(j => pane.m.slice(j * 4, j * 4 + 3)), size = axes.map(v => Math.hypot(...v)), basis = axes.map((v, j) => v.map(x => x / size[j])); const bars = frames.filter(frame => {
const delta = [0, 1, 2].map(i => frame.m[12 + i] - pane.m[12 + i]), along = basis.map(v => v.reduce((s, x, i) => s + x * delta[i], 0)); if (Math.abs(along[0]) > .035 || Math.abs(along[1]) > .035) return false;
const normalRadius = [0, 1, 2].reduce((s, j) => s + Math.abs(basis[2].reduce((a, x, i) => a + x * frame.m[j * 4 + i], 0)) * .5, 0); return along[2] + normalRadius > size[2] / 2 + .015 && along[2] + normalRadius < .18; });
assert.ok(bars.length > 0, `pane at ${pane.m.slice(12, 15).join(',')} retains a visible front mullion`); }
const world = state.Y.ResourceHotel338.world;
for (const side of [-1, 1]) for (const y of [22.1, 25]) for (let j = -3; j <= 3; j++) { const q = world(7 + j * 1.2, 84.8 + side * (5.5 + .28)); assert.ok(frames.some(r => Math.hypot(r.m[12] - q[0], r.m[13] - y, r.m[14] - q[1]) < .025), `lantern mullion ${side}/${y}/${j} retained`); }
for (const y of [22.1, 25]) for (let j = -3; j <= 3; j++) { const q = world(7 - 5 - .28, 84.8 + j * 1.2); assert.ok(frames.some(r => Math.hypot(r.m[12] - q[0], r.m[13] - y, r.m[14] - q[1]) < .025), `west lantern mullion ${y}/${j} retained in front of glazing`); }
};
test('resource hotel is registered before scene construction with its real label and unique pick', () => { const base = loadChain({ skip: true }), current = loadChain(), { Y } = current;
assert.equal(current.scripts.filter(s => s === MODULE).length, 1); assert.ok(current.loaded.includes(MODULE)); assert.ok(current.loaded.indexOf(MODULE) > current.loaded.indexOf('src/architecture-v30.js'));
const added = Y.CAMPUS.features.filter(f => f.properties.id === ID); assert.equal(added.length, 1); const f = added[0]; assert.equal(f.properties.pickId, 1338); assert.equal(f.properties.label, '资源宾馆');
assert.equal(Y.CAMPUS.features.filter(f => f.properties.pickId === 1338).length, 1); assert.equal(JSON.stringify(Y.CAMPUS.features), JSON.stringify(base.Y.CAMPUS.features), 'renderer loading preserves all public source records');
assert.equal(Y.CAMPUS.features.length, base.Y.CAMPUS.features.length); assert.ok(base.Y.CAMPUS.features.some(q => q.properties.id === ID && q.properties.pickId === 1338), 'hotel source exists without its renderer wrapper');
assert.equal(Y.ResourceHotel338.feature, f); assert.equal(f.properties.kind, 'building'); assert.ok(f.properties.aliases.includes('Resource Hotel')); assert.equal(f.geometry.type, 'Polygon'); });
test('hotel renderer emits finite selectable geometry and preserves other renderer delegation', () => { const base = loadChain({ skip: true }), current = loadChain(), hotel = H.captureModel(current, 1338);
assert.equal(hotel.result.sourceOutlinePreserved, true); assert.ok(hotel.out.length > 500); assert.ok(hotel.out.some(r => r.k.endsWith('flat-roof')));
for (const r of hotel.out) { assert.equal(r.p[1], 1338); assert.ok(r.v.every(Number.isFinite)); assert.ok(r.m.every(Number.isFinite)); }
for (const pick of [137, 139]) { const a = H.captureModel(base, pick), b = H.captureModel(current, pick); assert.deepEqual(b.out, a.out); assert.equal(JSON.stringify(b.result), JSON.stringify(a.result)); } });
test('hotel doors and roof tower windows remain true openings', () => assertHotelOpenings(loadChain()));
test('hotel window frames remain in front of glazing and retain lantern subdivisions', () => assertHotelFrameDepth(loadChain()));
test('hotel geometry checks reject a filled entry and frames moved behind glass', () => {
const blocked = loadChain({ transform: (file, code) => file === MODULE ? code.replace('if(i===0)holes.push({x:68.5', 'if(false)holes.push({x:68.5') : code });
assert.throws(() => assertHotelOpenings(blocked), /door below former window sill/);
const hidden = loadChain({ transform: (file, code) => file === MODULE ? code.replaceAll('(h.lo+h.hi)/2,.28,.06', '(h.lo+h.hi)/2,.02,.06').replaceAll('h.x,yy,.28,h.w', 'h.x,yy,.02,h.w').replaceAll('width/2+j*1.2,y,.28,.065', 'width/2+j*1.2,y,.02,.065') : code });
assert.throws(() => assertHotelFrameDepth(hidden), /visible front mullion/); }); }
// === stone-boat ===
{ const scope = H.createContext(); H.loadScripts(scope, ['data', 'math', 'geometry', 'models', 'footprints', 'architecture-v30', 'landscape-v42', 'visibility', 'm2c2-runtime-live-west']);
const Y = scope.YY, boat = Y.StoneBoat, row = new Float32Array(28); row.set(Y.M.identity()); row[20] = 10; row[21] = 143; const mesh = key => boat.fit('047-' + key, row).geometry.v;
test('the stone boat fits the recorded hull size, the northern reveal and the southern pair of deck posts', () => { const points = [], posts = [[], []]; for (const key of ['hull', 'deck', 'rim', 'cap', 'rounded-coping']) {
const v = mesh(key);
for (let i = 0; i < v.length; i += 8) { const [u, s] = boat.local(v[i], v[i + 2]); points.push([u, s]); assert.ok(Number.isFinite(v[i + 1]) && Math.abs(Math.hypot(...v.slice(i + 3, i + 6)) - 1) < .001); if (key === 'cap' && s > 8.8 && s < 9.4 && v[i + 1] > 1.8) posts[+(u > 0)].push(u); }
}
const span = k => Math.max(...points.map(p => p[k])) - Math.min(...points.map(p => p[k])); assert.ok(Math.abs(span(0) - 6) < .07); assert.ok(Math.abs(span(1) - 22) < .07); assert.ok(posts.every(p => p.length > 12));
let upper = false, opening = false; const v = mesh('hull'); for (let i = 0; i < v.length; i += 24) { const tri = [i, i + 8, i + 16].map(k => { const [u, s] = boat.local(v[k], v[k + 2]); return [u, v[k + 1], s]; });
if (tri.every(p => p[2] < -10.6) && Math.min(...tri.map(p => p[0])) <= 0 && Math.max(...tri.map(p => p[0])) >= 0) { if (tri.every(p => p[1] > .7)) upper = true; if (tri.every(p => p[1] < .72)) opening = true; } }
assert.ok(upper); assert.equal(opening, false); assert.equal(boat.fit('047-hull', new Float32Array(28)), null); });
test('the landing meets the mapped island road and the upper deck in their shared local datum', () => { const road = Y.CAMPUS.features.find(f => f.properties.id === 'way/304218700').geometry.coordinates, ends = [], v = mesh('approach');
for (let i = 0; i < v.length; i += 8) { const [u, s] = boat.local(v[i], v[i + 2]); if (v[i + 4] < .8) continue;
if (u < -8) ends.push([Math.min(...road.slice(1).map((b, j) => Y.Footprints.distSegment([v[i], v[i + 2]], road[j], b))), Math.abs(v[i + 1] - Y.Landscape42.elevation(v[i], v[i + 2]) - .149)]);
if (u > -3) assert.ok(Math.abs(v[i + 1] - 1.304) < .00002 && Math.abs(s) <= 1.621); }
assert.ok(ends.length >= 2 && ends.every(([distance, height]) => distance < .001 && height < .001), JSON.stringify(ends)); });
test('both stern posts have broad closed stone tops and the bow relief tapers into the masonry', () => { const stone = mesh('cap'), rings = [[], []];
for (let i = 0; i < stone.length; i += 24) { if (stone[i + 4] < .9999) continue; const tri = [0, 8, 16].map(j => boat.local(stone[i + j], stone[i + j + 2])); if (tri.every(p => p[1] > 8.8 && p[1] < 9.4)) rings[+(tri[0][0] > 0)].push(...tri); }
for (const top of rings) { assert.equal(top.length, 30); const u = top.map(p => p[0]); assert(Math.abs(Math.max(...u) - Math.min(...u) - .23) < .0001); }
const wave = mesh('rounded-coping'), section = i => Array.from({ length: 6 }, (_, j) => { const k = (i * 6 + j) * 48; return [wave[k], wave[k + 1], wave[k + 2]]; });
const reach = (ring, k) => Math.max(...ring.map(p => p[k])) - Math.min(...ring.map(p => p[k])), tip = section(0), crest = section(18); assert(reach(crest, 1) > 2.7 * reach(tip, 1)); assert(reach(crest, 2) < .033 && reach(crest, 1) > .056);
});
test('the two solid rolled ends face the sides and retain their incised spiral', () => { const cap = mesh('cap'); for (const end of [-2.045, 2.64]) { const face = [];
for (let i = 0; i < cap.length; i += 24) { const p = [0, 8, 16].map(j => { const [u, v] = boat.local(cap[i + j], cap[i + j + 2]); return [u, cap[i + j + 1], v]; }); if (p.every(([u, , v]) => Math.abs(u - end) < .023 && v < -10.5) && Math.sign(end) * cap[i + 3] > .65) face.push(...p); }
const span = k => Math.max(...face.map(p => p[k])) - Math.min(...face.map(p => p[k]));
assert.ok(face.length > 200, 'closed longitudinal end faces'); assert.ok(span(0) > .016 && span(0) < .025, 'incised relief depth'); assert.ok(span(1) > .32 && span(2) > .34, 'visible roll section'); } });
test('the spalled header above the opening exposes a recessed stone surface', () => { const rim = mesh('rim'), depths = [];
for (let i = 0; i < rim.length; i += 8) { const [u, v] = boat.local(rim[i], rim[i + 2]), y = rim[i + 1]; if (u > -.97 && u < -.24 && y > .72 && y < 1.1 && v < -10.8) { const dressed = 10.965 - Math.max(0, 1.26 - y) * .23; depths.push(-v - dressed); } }
assert.ok(depths.length >= 12); assert.ok(Math.min(...depths) < -.023 && Math.max(...depths) > .019); }); }
// === union-east-entry ===
test('the Union east steps meet the alley grade and stop at the closed leaves', () => { const { Y, T } = H.loadWalkEnv(); T.registerDecks(H.readJSON('assets/runtime-v46/scene/relief-walkways.json'));
const datum = T.objectHeight(1339, -139.57, 481.4); for (const side of [-.44, 0, .44]) { const w = Y.WalkNetwork.createWalker(Y.CAMPUS, { network: { nodes: [], edges: [] }, trees: [], fenceRuns: [] }), z = 481.4 + side;
w.position = [-135.4, z]; const start = w.position.slice(); for (let i = 1; i <= 153; i++) assert.ok(w.tryStep([start[0] - i * .025, z]), 'continuous entrance approach'); assert.ok(Math.abs(w.supportHeight() - datum - .415) < .001);
for (const [depth, h] of [[1.03, .275], [.72, .415], [.43, .415]]) assert.ok(Math.abs(T.walkFloor(-139.57 + depth, z) - datum - h) < .001); const near = w.position.slice(); let hit = false;
for (let i = 1; i < 18; i++) if (!w.tryStep([near[0] - i * .02, z])) { hit = true; break; }
assert.ok(hit && Math.abs(w.position[0] - (-139.57 + .044)) >= .22 && Math.abs(w.position[0] - (-139.57 + .044)) < .32, 'stop ahead of photographed door'); const stop = w.position.slice(), n = Math.ceil((start[0] - stop[0]) / .025);
for (let i = 1; i <= n; i++) assert.ok(w.tryStep([stop[0] + (start[0] - stop[0]) * i / n, z])); } });
// === union-north-court ===
{ const context = H.createContext({ YY: { Fences35: {} } });
H.loadScripts(context, ['data', 'math', 'geometry', 'footprints', 'm2c2-runtime-live-east', 'm2c1-runtime-core', 'yannan-perimeter319', 'm2c2-runtime-live-west', 'm2c2-runtime-offline-east']);
const Y = context.YY, T = Y.CampusTerrain; T.configure(H.readJSON('data/campus-relief.json')); const surfaces = {};
Y.UnionNorthCourt.emit({ add(key, g, m, c, meta) { assert.equal(meta[1], 1339); assert.deepEqual(Array.from(m), Array.from(Y.M.identity())); surfaces[key.replace('site-walk-union-north-', '')] = T.warp(key, g).v; } });
const hits = (v, x, z) => { const out = []; for (let i = 0; i < v.length; i += 24) { const dx = x - v[i], dz = z - v[i + 2], a = v[i + 8] - v[i], b = v[i + 10] - v[i + 2], c = v[i + 16] - v[i], d = v[i + 18] - v[i + 2], det = a * d - b * c;
if (Math.abs(det) < 1e-8) continue; const u = (dx * d - dz * c) / det, w = (a * dz - b * dx) / det; if (u >= -1e-7 && w >= -1e-7 && u + w <= 1.0000001) out.push(v[i + 1] + u * (v[i + 9] - v[i + 1]) + w * (v[i + 17] - v[i + 1])); }
return out; }; const top = (v, x, z) => Math.max(...hits(v, x, z)), near = (a, b, eps = .0001) => assert.ok(Math.abs(a - b) < eps, a + ' should meet ' + b);
const paths = [257, 465].map(id => { const f = Y.CAMPUS.features.find(q => q.properties.pickId === id); return T.warp('footpaths-pond-check', Y.Geo.ribbon(f.geometry.coordinates, 2, .12)).v; });
test('both door toes and the walk from the alley into the north court share one paved grade', () => {
for (const [x, z] of [[-138.52, 481.40], [-139.5, 481.40], [-163.1, 473.85]]) near(Math.max(...[surfaces.paving, ...paths].map(v => top(v, x, z))), T.height(x, z) + .12);
for (const [z, x0, x1] of [[481.37, -139.54, -133.52], [473.46, -167.65, -133.55]]) { for (let x = x0; x < x1; x += .071) { const own = top(surfaces.paving, x, z), road = Math.max(...paths.map(v => top(v, x, z)));
near(Math.max(own, road), T.height(x, z) + .12); assert.ok(!Number.isFinite(own) || !Number.isFinite(road), 'overlapping road at ' + x + ',' + z); } } });
test('the planted pocket, coping and open approach are separate surfaces', () => { const x = -138.63, z = 470.86; assert.equal(top(surfaces.paving, x, z), -Infinity); near(top(surfaces['bed-soil'], x, z), T.height(x, z) + .221);
near(top(surfaces['bed-rim'], x, 472.0), T.height(x, 472.0) + .268); assert.equal(top(surfaces['bed-soil'], x, 472.0), -Infinity); near(top(surfaces.paving, x, 472.2), T.height(x, 472.2) + .12);
for (const p of [[-155, 465], [-173, 475], [-135, 489], [-130.5, 476]]) assert.equal(top(surfaces.paving, ...p), -Infinity); });
test('three shallow treads reach the upper planting without draping their faces down the bank', () => { const v = surfaces['bank-stone'], x = -157.75, front = 470.62; let prev = T.height(x, front) + .12; for (let i = 0; i < 3; i++) {
const start = front - i * .5, end = start - .5, h = top(v, x, start - .25); near(h, T.height(x, end) + .12); near(top(v, x, start - .03), top(v, x, end + .03), .0003);
assert.ok(h - prev > .07 && h - prev < .14, 'riser ' + (h - prev)); prev = h; }
near(top(surfaces['bank-earth'], -160.4, 468.621), T.height(-160.4, 468.621) + .035, .0003); assert.equal(top(surfaces['bank-earth'], x, 469.99), -Infinity); });
test('paired ramp walls retain the shoulders while the bollard lane and upper fork stay open', () => {
const [a, b] = Y.CAMPUS.features.find(f => f.properties.pickId === 465).geometry.coordinates, axisX = z => a[0] + (z - a[1]) * (b[0] - a[0]) / (b[1] - a[1]);
const coping = surfaces['bank-stone'], soil = surfaces['bank-earth'], masonry = surfaces['bank-ramp-masonry']; for (const hand of [-1, 1]) { let prev = Infinity; for (let z = 471.8; z >= 463.36; z -= .16) {
const x = axisX(z) + hand * 1.17, cap = top(coping, x, z); near(cap, T.height(axisX(463.35) + hand * 1.17, 463.35) + .198, .002); const exposed = cap - (T.height(axisX(z), z) + .12); assert.ok(exposed <= prev + .003 && exposed > .065);
if (z > 471.7) assert.ok(exposed > .46); if (z < 463.5) assert.ok(exposed < .115); prev = exposed;
for (const offset of [.01, .98]) { const p = axisX(z) + hand * offset; for (const surface of [coping, soil, masonry]) assert.equal(top(surface, p, z), -Infinity); near(top(paths[1], p, z), T.height(p, z) + .12); } }
const x = axisX(466) + hand * 1.325, earth = top(soil, x, 466); assert.ok(earth > T.height(x, 466) + .18 && earth < top(coping, x, 466)); }
for (const [x, z] of [[-138.65, 470.2], [-137.98, 463.0], [-137.55, 462.0]]) for (const mesh of [coping, masonry, soil]) assert.equal(top(mesh, x, z), -Infinity);
for (let z = 461.5; z <= 469; z += .14) for (let x = -146; x < axisX(z) - 1; x += .093) { if (!Number.isFinite(top(paths[0], x, z))) continue; for (const mesh of [coping, masonry, soil]) assert.equal(top(mesh, x, z), -Infinity); }
for (let i = 0; i < masonry.length; i += 24) { const n = masonry.slice(i + 3, i + 6); near(Math.hypot(...n), 1, .0001); if (Math.abs(n[1]) < .1) for (let j = i; j < i + 24; j += 8) near(masonry[j + 7], masonry[j + 1]); } }); }
// === union-north-front ===
{ const context = H.createContext(); H.loadScripts(context, ['data', 'math', 'geometry', 'footprints', 'm2c2-runtime-offline-east']); const Y = context.YY, front = Y.UnionNorthFront, parts = new Map();
front.emit({ add(key, g, m, color, meta) { parts.set(key.replace('union-north-', ''), { key, g, m, meta }); } });
const triangles = name => { const { g } = parts.get(name), out = []; for (let i = 0; i < g.v.length; i += 24) out.push([0, 8, 16].map(j => g.v.slice(i + j, i + j + 3))); return out; }; const depth = (name, x, h) => { let z = -Infinity;
for (const tri of triangles(name)) { if (!tri.every(v => Math.abs(v[2] - tri[0][2]) < 1e-8)) continue; const d = tri.map(([u, y], i) => { const [v, t] = tri[(i + 1) % 3]; return (v - u) * (h - y) - (t - y) * (x - u); });
if (d.every(n => n >= -1e-8) || d.every(n => n <= 1e-8)) z = Math.max(z, tri[0][2]); }
return z; };
test('north masonry has recessed glazing and a projecting upper wing beneath the recorded roof', () => { assert.equal(parts.size, 7);
for (const [key, { g, meta }] of parts) { assert.equal(meta[1], 1339, key); assert(g.v.every(Number.isFinite), key); for (const [a, b, c] of triangles(key)) assert(Math.hypot(...Y.M.cross(Y.M.sub(b, a), Y.M.sub(c, a))) > 1e-8, key); }
for (const [x, h] of [[1.49, 4.82], [9.59, 4.82], [26.92, 4.82], [4.19, 2.18], [9.86, 2.18], [27.08, 2.18]]) { assert.equal(depth('plaster', x, h), -Infinity); assert(depth('glass', x, h) > 0); }
const lower = depth('plaster', 17, 2.13), east = depth('plaster', 1.0, 3.8), upper = depth('plaster', 17, 3.8); assert(upper > east && east > lower && upper < .30);
assert.equal(depth('glass', 19.45, 4.80), -Infinity); assert.equal(depth('glass', 19.45, 2.18), -Infinity); assert(depth('plinth', 1, .4) > .1); });
test('north doorway meets a single pale stone landing and stops travel through either leaf', () => { const rows = new Float32Array(28), courts = [], walls = [], paving = []; rows.set(parts.get('door').m); rows[13] = 4.47;
for (const { key, g } of parts.values()) front.collect(key, () => g, rows, Y, (id, t) => { assert.equal(id, 1339); courts.push(t); }, (id, t) => { assert.equal(id, 1339); walls.push(t); }, t => paving.push(t));
assert.equal(courts.length, 2); assert.equal(walls.length, 2); assert.deepEqual(courts, paving);
const step = courts.flat(), door = walls.flat(), min = (points, i) => Math.min(...points.map(p => p[i])), max = (points, i) => Math.max(...points.map(p => p[i]));
assert(Math.abs(min(step, 2) - 473.84) < .0001); assert(step.every(p => Math.abs(p[1] - 4.695) < .0001)); assert(door.every(p => Math.abs(p[2] - 474.615) < .0001)); assert(min(door, 0) < -163.89 && max(door, 0) > -162.31);
assert(Math.abs(min(door, 1) - max(step, 1)) < 1e-7); assert.equal(depth('plinth', 23.53, .4), -Infinity); assert.equal(depth('plaster', 23.53, 1.87), -Infinity);
assert.equal(front.area.pickId, 1339); const [a, b] = front.area.ring; assert(Math.abs(a[0] - min(door, 0)) < .0001 && Math.abs(b[0] - max(door, 0)) < .0001); }); }
// === union338 ===
{ const preState = H.loadIndexChain({ until: 'src/m2c2-bake-late.js' }); const before62 = JSON.stringify(preState.Y.CAMPUS.features.find(f => f.properties.pickId === 266));
const beforeIds = preState.Y.CAMPUS.features.map(f => f.properties.pickId);
const lateSrc = H.readSrc('m2c2-bake-late'), unionSlice = lateSrc.slice(lateSrc.indexOf('// 10. union338'), lateSrc.indexOf("(function (){const ID='way/240825484'"));
const { Y, ctx } = H.loadIndexChain({ until: 'src/scene-v29.js' }), f = Y.Union338.feature;
test('actual index dependency chain accepts unique union feature and preserves historic 62', () => { assert(beforeIds.includes(1339), 'source feature must exist before renderer loads');
assert.equal(Y.CAMPUS.features.filter(f => f.properties.pickId === 1339).length, 1); assert.equal(JSON.stringify(Y.CAMPUS.features.find(f => f.properties.pickId === 266)), before62);
for (const q of ['北京大学工会', '校工会', '小白楼']) assert(f.properties.aliases.includes(q)); assert(!f.properties.aliases.includes('老生物楼')); assert.equal(f.properties.union338.entranceVerified, false); const count = Y.CAMPUS.features.length;
ctx.Y = Y; ctx.A = Y.Architecture30; ctx.G = Y.Geo; ctx.F = Y.Footprints; ctx.K = Y.M2c2BakeKit; ctx.features = Y.CAMPUS.features; vm.runInContext(unionSlice, ctx, { filename: 'union338-replay.js' });
assert.equal(Y.CAMPUS.features.length, count); });
test('real Builder produces finite grounded two-storey white-wall building with fenestration, parapet and N/W entries inside registered roof footprint', () => {
const rows = [], e = { buckets: new Map(), stats: { instances: 0 }, invalidateBucketIndex: Y.Engine.prototype.invalidateBucketIndex };
const b = new Y.Builder({ add(k, g, m, c, p, uv) { Y.Engine.prototype.add.call(e, k, g, m, c, p, uv); const v = e.buckets.get(k).geometry.v, points = []; for (let i = 0; i < v.length; i += 8) points.push(Y.M.apply(m, [...v.slice(i, i + 3), 1]).slice(0, 3)); rows.push({ k, mat: p[0], pick: p[1], points }); } });
b.id = 17; Y.Architecture30.render(b, f, () => { throw Error('unexpected generic footprint'); }); assert.equal(b.id, 17); assert(rows.length >= 15);
const bb = rows.map(r => { assert.equal(r.pick, 1339); assert(r.points.every(p => p.every(Number.isFinite))); return [0, 1, 2].map(a => [Math.min(...r.points.map(p => p[a])), Math.max(...r.points.map(p => p[a]))]); });
assert(bb[0][1][0] < 0); assert(bb[0][1][1] > bb[1][1][0]); assert(bb[0][1][1] > bb[2][1][0]); assert(rows.some(r => r.k.includes('window-glass') && r.mat === 28)); assert(rows.some(r => r.k.includes('window-frames') && r.mat === 29));
const copingIdx = rows.findIndex((_, idx) => Math.abs(bb[idx][1][1] - 7) < 1e-5 && Math.abs(bb[idx][0][0] + 169.05) < 1e-5); assert(copingIdx >= 0, 'parapet coping row must match registered roof envelope'); const coping = bb[copingIdx];
for (const [actual, want] of [[coping[0][0], -169.05], [coping[0][1], -139.27], [coping[2][0], 474.44], [coping[2][1], 488.36], [coping[1][1], 7]]) assert(Math.abs(actual - want) < 2e-5);
const maxX = Math.max(...bb.map(x => x[0][1])), historic = Y.CAMPUS.features.find(g => g.properties.pickId === 266).properties.bounds; assert(maxX < historic[0]); }); }
// === yiyuan-east-windows ===
{
test('Yiyuan glazed bays replace the local wall and the two prior panes with recessed lights', () => { const ctx = H.createContext();
const legacy = H.indexScripts(null).filter(s => /^src\/(?:legacy\/|clusters\/zone-01-legacy)/.test(s)).map(s => s.replace(/^src\//, '').replace(/\.js$/, ''));
H.loadScripts(ctx, ['data', 'math', 'geometry', 'models', 'footprints', 'core/builder-kit', 'architecture-data', ...legacy, 'heritage-data', 'm2c1-bake-core', 'architecture-v30', 'm2c1-bake-heritage', 'm2c1-bake-adapters', 'visibility', 'yiyuan46-details', 'm2c2-runtime-offline-west']);
const Y = ctx.YY, part = Y.YiyuanEastWindows, groups = new Map(); const builder = new Y.Builder({ add(key, g, m, col, meta, uv = [0, 0, 1, 1]) { if (!part.handles(key)) return;
const bucket = groups.get(key) || { rows: [], g }; groups.set(key, bucket); bucket.rows.push(...m, ...Y.M.color(col), 1, ...meta, ...uv); } }); const f = Y.CAMPUS.features.find(f => f.properties.pickId === 46);
Y.Architecture30.render(builder, f, (k, g, col, mat, id) => builder.e.add(k, g, Y.M.identity(), col, [mat, id, 0, 0])); const hit = (g, x, y, world) => { for (let i = 0; i < g.v.length; i += 24) {
const tri = [0, 8, 16].map(n => Array.from(g.v.slice(i + n, i + n + 3))).map(p => world ? Y.Yiyuan46.local(p) : p); if (tri.some(p => Math.abs(p[2]) > .3)) continue;
const [a, b, c] = tri, det = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]), area = det(a, b, c); if (Math.abs(area) < 1e-8) continue;
if ([det(a, b, [x, y]), det(b, c, [x, y]), det(c, a, [x, y])].every(d => d * Math.sign(area) >= -1e-8)) return true; }
return false; }; const report = {}; for (const [k, { rows, g }] of groups) { const data = Float32Array.from(rows), sp = Y.Visibility.prepare(data, g), r = part.fit(k, data, sp, g);
assert.equal(part.fit(k, r.data, r.spatial, r.geometry), null); if (k === 'box' || k === 'recessFrametrue') { assert.equal(r.count, data.length / 28 - 2); continue; }
report.wall = r.geometry; for (const x of [-5.9, -3.64, -1.64, .31, 2.38, 4.37, 5.7]) for (const y of [4.49, 5.61, 6.2, 7.9]) { assert.ok(hit(g, x, y, true)); assert.equal(hit(r.geometry, x, y, true), Math.abs(x) > 5.12); } }
assert.ok(report.wall); const pieces = {}; part.emit({ add(k, g, m, c, p) { pieces[k.split('-').at(-1)] = g; assert.equal(p[1], 46); } }); for (let i = 0; i < 5; i++) for (const y of [4.36, 5.64, 6.22, 7.66, 8.48]) {
const x = -5.12 + (i + .5) * 2.048 + .22; assert.ok(hit(pieces.glass, x, y, false)); assert.ok(!hit(pieces.stone, x, y, false)); }
assert.ok(hit(pieces.stone, .24, 6.94, false)); });
test('Yi Yuan east landing faces a door leaf and replaces the old stone spur with one paved frontage', () => { const c = H.createContext(); H.loadScripts(c, ['data', 'math', 'geometry', 'footprints', 'm2c2-runtime-live-east']);
const Y = c.YY, E = Y.YiyuanEntrance, feature = Y.CAMPUS.features.find(f => f.properties.id === E.source); const line = feature.geometry.coordinates, p = E.passage(E.source, line); assert.deepEqual(Array.from(p[0]), Array.from(line[0]));
assert.deepEqual(Array.from(p.at(-1)), Array.from(E.point(1.73, .50))); assert.deepEqual(Array.from(E.passage(E.source, [...line].reverse()), q => Array.from(q)), Array.from(p, q => Array.from(q)).reverse());
assert.equal(E.passage(E.source, [line[0], [0, 0]]), null); const original = Float32Array.from(Y.Geo.ribbon(line, feature.properties.width, .12).v), neighbor = Float32Array.from(Y.Geo.ribbon([[0, 0], [2, 3]], 2, .12).v);
const group = new Float32Array(original.length + neighbor.length); group.set(original); group.set(neighbor, original.length); assert.deepEqual(Array.from(E.paving(E.stoneKey, group)), Array.from(neighbor));
const surface = E.paving(E.roadKey, neighbor); assert.deepEqual(Array.from(surface.slice(0, neighbor.length)), Array.from(neighbor)); const faces = surface.subarray(neighbor.length); assert.equal(faces.length, 96);
for (let i = 0; i < faces.length; i += 24) { const [ax, ay, az] = faces.slice(i, i + 3), [bx, , bz] = faces.slice(i + 8, i + 11), [cx, , cz] = faces.slice(i + 16, i + 19);
assert((bz - az) * (cx - ax) - (bx - ax) * (cz - az) > 0); assert(Math.abs(ay - .12) < 1e-7); }
const parts = {}; E.emit({ add: (key, g, m, color, meta) => { assert.equal(meta[1], 46); parts[key] = { g, m }; } }); const stair = parts['yiyuan46-lower-tread']; assert(Math.abs(stair.m[13] + stair.m[5] / 2 - .225) < 1e-6);
const guards = parts['yiyuan46-porch-guards'].g.v; for (let i = 0; i < guards.length; i += 8) { assert(Math.abs(guards[i]) > 3.17); assert(guards[i + 1] >= .29999); } }); }
