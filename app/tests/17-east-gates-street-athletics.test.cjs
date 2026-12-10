'use strict';
const { test, assert, fs, path, vm, crypto, zlib, ...H } = require('./helpers/vm-harness.cjs'); const walkNorth = require('../tools/walk-guides-north.cjs');
// === athletic-field-access ===
{ const { Y } = H.loadWalkEnv(); const field = Y.AthleticFieldAccess, D = H.readJSON('data/campus.json'); Y.CAMPUS = D; const old = Y.WusiFieldEntry.align(Y.WusiCourtFence.align(Y.Fences35.plan(D))), next = field.align(old);
const z = x => 538.018 + (x - 321.93) * (535.375 - 538.018) / (363.795 - 321.93); const walk = (runs, a, b) => { const w = Y.WalkNetwork.createWalker(D, { network: H.buildRawNetwork([{ points: [a, b], w: 2 }]), fenceRuns: runs });
if (!w.enterNearby(a)) return false; const n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .12); for (let j = 1; j <= n; j++) if (!w.tryStep(a.map((v, i) => v + (b[i] - v) * j / n))) return false; return true; };
test('walkers enter the May Fourth track through the open half of the observed north gate', () => { const from = x => [x, z(x) - 2.5], to = x => [x, z(x) + 3]; assert(!walk(old, from(307.85), to(307.85)));
for (const x of [307.2, 307.85, 308.52, 361.7]) { assert(walk(next, from(x), to(x)), String(x)); assert(walk(next, to(x), from(x)), String(x)); }
for (const x of [302.6, 305.2, 311.0, 358.0]) assert(!walk(next, from(x), to(x)), String(x)); assert.equal(field.align(next), next); });
test('East Playground visitors enter through the wicket, while its street access runs along the outside of the fence', () => { const a = [252.65, -150.70], b = [251.5, -155.20]; assert(walk(next, a, b)); assert(walk(next, b, a));
const outside = [247.78, -149.63], inside = [246.74, -153.81]; assert(walk(old, outside, inside)); assert(!walk(next, outside, inside)); assert(walk(next, [241.0, -147.43], [253.4, -150.47])); const runs = next.filter(r => r.pickId === 49);
for (const x of [239.194, 252.52]) { const added = runs.filter(r => r.source.startsWith('athletic-')).flatMap(r => [r.a, r.c]).find(p => Math.abs(p[0] - x) < .001);
assert(added && runs.some(r => r.source === 'way/226702532' && [r.a, r.c].some(p => Math.hypot(p[0] - added[0], p[1] - added[1]) < 1e-8))); } });
test('the East Playground wicket paving meets the drawn lane and the level pitch', () => { const T = Y.CampusTerrain, key = 'site-walk-east-field-wicket'; T.configure(H.readJSON('data/campus-relief.json'));
let surface; field.emit({ add(k, g) { if (k === key) surface = T.warp(k, g).v; } }); const road = D.features.find(f => f.properties.pickId === 452), edge = Y.Geo.ribbon(road.geometry.coordinates, road.properties.width, .12).v;
const lane = [[edge[0], edge[2]], [edge[8], edge[10]]], pitch = D.features.find(f => f.properties.pickId === 49).geometry.coordinates[0].slice(1, 3); let laneEnd = 0, turfEnd = 0; for (let i = 0; i < surface.length; i += 24) {
if (surface[i + 4] < .95) continue; for (const j of [i, i + 8, i + 16]) { const x = surface[j], y = surface[j + 1], Z = surface[j + 2];
if (Y.Footprints.distSegment([x, Z], ...lane) < .00002) { assert(Math.abs(y - T.height(x, Z) - .12) < .00001); laneEnd++; }
if (Y.Footprints.distSegment([x, Z], ...pitch) < .00002) { assert(Math.abs(y - T.objectHeight(49, x, Z) - .20) < .00001); turfEnd++; } } }
assert(laneEnd >= 2 && turfEnd >= 2); });
test('the original high wire is removed at the north gate without trimming the shared eastern enclosure', () => { const m = Y.M.transform, beam = Y.Geo.box(), yaw = Math.atan2(z(0) - z(1), 1);
const record = (x, id, scale, offset = 0) => [...m([x, 2, z(x) + offset], scale, yaw), .4, .5, .4, 1, 29, id, 0, 0, 0, 0, 1, 1];
const rows = new Float32Array([record(307.3, 288, [.018, 3.64, .018]), record(307.1, 288, [2.36, .065, .065]), record(307.2, 288, [.09, 3.8, .09]), record(322, 288, [.018, 3.64, .018]), record(307.3, 289, [.018, 3.64, .018]), record(307.3, 288, [.018, 3.64, .018], .4)].flat());
const r = field.fit('box', rows, Y.Visibility.prepare(rows, beam), beam);
assert.equal(r.count, 3); assert.deepEqual(r.data, rows.slice(3 * 28)); assert.deepEqual(r.spatial, Y.Visibility.prepare(r.data, beam)); assert.equal(field.fit('box', r.data, r.spatial, beam), null); const found = new Map();
field.emit({ add(k, g, matrix, color, meta) { assert(k.includes('-divider-') ? [198, 288].includes(meta[1]) : [49, 288].includes(meta[1])); assert(g.v.length && g.v.every(Number.isFinite)); if (found.has(k)) assert.equal(found.get(k), g); found.set(k, g); } });
assert(found.has('athletic-field-access-field-transom-wire')); assert(found.has('athletic-field-access-track-panel-base')); }); }
// === east-frontage-paving ===
{ const ctx = H.createContext(); H.loadScripts(ctx, ['math', 'geometry', 'm2c1-runtime-site']); const api = ctx.YY.EastFrontagePaving, meshes = new Map();
api.emit({ add: (key, g, m, c, t) => meshes.set(key.replace('site-walk-east-frontage-', ''), { g, t }) });
const inside = (r, x, z) => { const s = r.map(([a, b], i) => { const [c, d] = r[(i + 1) % r.length]; return (c - a) * (z - b) - (d - b) * (x - a); }); return s.every(v => v >= -1e-7) || s.every(v => v <= 1e-7); };
const faces = (part, x, z) => { const { v } = meshes.get(part).g, found = []; for (let i = 0; i < v.length; i += 24) if (inside([0, 8, 16].map(j => [v[i + j], v[i + j + 2]]), x, z)) found.push(i); return found; };
test('frontage cuts correspond to exactly the resurfaced public approach, with continuous asphalt up to the cycleway', () => { for (const [idx, start, z, dx] of [[0, 446.636, 26.204, 12.6], [1, 464.315, 355.599, 21.4]]) {
const cut = api.cuts[idx]; for (const v of [-8.2, .23, 8.2]) for (let u = -1.37; u < dx; u += .31) { const x = start + u, Z = z + v - .058 * u, insideCut = cut.cutPolygons.some(r => inside(r, x, Z));
const asphalt = faces('drive', x, Z).length > 0, paving = faces('paving', x, Z).length > 0; assert.equal(insideCut, asphalt || paving); assert(!(asphalt && paving)); if (insideCut) assert(v === .23 ? asphalt : paving); } }
assert.equal(meshes.get('drive').t[1], 0); });
test('brick surface, tactile guide and planting use disjoint upward faces', () => {
for (const { g } of meshes.values()) for (let i = 0; i < g.v.length; i += 24) { const p = g.v; assert((p[i + 10] - p[i + 2]) * (p[i + 16] - p[i]) - (p[i + 8] - p[i]) * (p[i + 18] - p[i + 2]) > 1e-7); }
for (const z of [-304, -180, -70]) { const x = z < -101.108 ? 426.344 + (z + 342) * 12.623 / 240.892 : 438.967 + (z + 101.108) * 4.9718 / 81.108;
assert(faces('guide', x + 1.37, z).length); assert(!faces('paving', x + 1.37, z).length); assert(faces('paving', x + 2.21, z).length); }
for (const [x, z] of [[463, 336], [469, 376]]) { assert(faces('planting', x, z).length); assert(!faces('paving', x, z).length); } });
test('the east gate forecourt meets both pedestrian thresholds and shares the street edge', () => { const t = ctx.YY; H.loadScripts(ctx, ['m2c1-runtime-core']); t.CampusTerrain.configure(H.readJSON('data/campus-relief.json'));
const mesh = t.CampusTerrain.warp('site-walk-east-frontage-forecourt', meshes.get('forecourt').g); const levels = (x, z) => { const heights = []; for (let i = 0; i < mesh.v.length; i += 24) {
const v = mesh.v, ax = v[i], az = v[i + 2], bx = v[i + 8] - ax, bz = v[i + 10] - az, cx = v[i + 16] - ax, cz = v[i + 18] - az, det = bx * cz - cx * bz; if (Math.abs(det) < 1e-8) continue;
const b = ((x - ax) * cz - (z - az) * cx) / det, c = (bx * (z - az) - bz * (x - ax)) / det; if (b >= -1e-5 && c >= -1e-5 && b + c <= 1.00001) heights.push(v[i + 1] + b * (v[i + 9] - v[i + 1]) + c * (v[i + 17] - v[i + 1])); }
return heights; }; for (const sign of [-1, 1]) for (const u of [-1.85, -.4, .7, 2.15]) for (const lateral of [7.75, 8.9, 10.1]) { const x = 453.289 + u, z = 133.297 + sign * lateral, ys = levels(x, z);
assert.ok(ys.length && ys.every(y => Math.abs(y - 2.66) < .012), `threshold ${x}, ${z}: ${ys}`); assert.ok(api.cuts.at(-1).cutPolygons.some(r => inside(r, x, z))); }
for (const sign of [-1, 1]) for (const u of [1.25, 2.72]) { const ys = levels(453.289 + u, 133.297 + sign * 12.1); assert.ok(ys.length && ys.every(y => Math.abs(y - 2.66) < .026)); }
for (const z of [118.37, 127.2, 141.7, 150.83]) { const x = api.cityCycleEdge(z, -1), ys = levels(x - .002, z); assert.ok(ys.length && ys.every(y => Math.abs(y - t.CampusTerrain.height(x, z) - .094) < .001));
assert.equal(levels(x + .02, z).length, 0); } }); }
// === east-frontage-verge ===
{ const context = H.createContext(); H.loadScripts(context, ['math', 'geometry', 'm2c1-runtime-site', 'm2c1-runtime-core']); const Y = context.YY, terrain = Y.CampusTerrain; terrain.configure(H.readJSON('data/campus-relief.json'));
const collect = mod => { const result = {}; mod.emit({ add(key, mesh, matrix, colour, material) { result[key.split('-').pop()] = { key, v: mesh.v, material }; } }); return result; };
const verge = collect(Y.EastFrontageVerge), frontage = collect(Y.EastFrontagePaving); const sample = (v, x, z) => { for (let i = 0; i < v.length; i += 24) {
const ax = v[i], az = v[i + 2], dx = v[i + 8] - ax, dz = v[i + 10] - az, ex = v[i + 16] - ax, ez = v[i + 18] - az, det = dx * ez - ex * dz; if (Math.abs(det) < 1e-9) continue;
const u = ((x - ax) * ez - (z - az) * ex) / det, t = (dx * (z - az) - dz * (x - ax)) / det; if (Math.min(u, t, 1 - u - t) >= -1e-7) return (1 - u - t) * v[i + 1] + u * v[i + 9] + t * v[i + 17]; } };
test('both observed cross sections meet the existing outer kerb and leave the separated city cycleway untouched', () => { const near = Y.EastFrontagePaving.northWalkEdge;
for (const [z, samples] of [[-327, [['soil', .3], ['hedge', 1.0], ['kerb', 2.12], ['cycle', 3.71]]], [-175, [['cycle', .3], ['kerb', 3.30], ['soil', 5.1], ['hedge', 5.2], ['kerb', 6.74]]]]) {
assert.ok(sample(frontage.paving.v, near(z) - .3, z) > .12 && Math.abs(sample(frontage.kerb.v, near(z), z) - .105) < 1e-6); for (const [part, u] of samples) assert.ok(sample(verge[part].v, near(z) + u, z) > 0, part);
for (const { v } of Object.values(verge)) assert.equal(sample(v, near(z) - .002, z), undefined); }
for (const { v } of Object.values(verge)) for (let i = 0; i < v.length; i += 8) { const z = v[i + 2]; assert.ok(z >= -342.00001 && z <= -305 + .00001 || z >= -212.00001 && z <= -104 + .00001); }
assert.ok(Math.min(...frontage.cycle.v.filter((_, i) => i % 8 === 2)) > -104); });
test('the public planting beds support the native street trees and city surfaces follow the existing terrain', () => { const lo = Y.EastFrontagePaving.northWalkEdge;
for (const [z, u] of [[-327, 1.55], [-318, 1.55], [-206, 5.05], [-194, 4.95], [-171, 5.05], [-162, 5.05], [-146, 5.15], [-135, 5.15], [-119, 5.15]]) {
assert.ok(Math.abs(sample(verge.soil.v, lo(z) + u, z) - .086) < 1e-7); assert.equal(sample(verge.cycle.v, lo(z) + u, z), undefined); }
const rootSupport = require('../tools/tree-root-support.cjs')(); assert.equal(rootSupport.isSoil(verge.hedge.key), false, 'a shrub crown cannot lift a tree root'); assert.equal(rootSupport.isSoil(verge.soil.key), true);
assert.equal(verge.hedge.key.startsWith('site-walk-'), false); assert.equal(verge.soil.key.startsWith('site-walk-'), true); assert.equal(Object.keys(verge).length, 4); assert.equal(verge.cycle.material[0], frontage.cycle.material[0]);
for (const { key, v, material } of Object.values(verge)) { assert.equal(material[1], 0); assert.ok(v.every(Number.isFinite)); const baked = terrain.warp(key, { v }).v; assert.ok(baked.length >= v.length && baked.every(Number.isFinite));
if (key.endsWith('-soil') || key.endsWith('-cycle')) { const lift = key.endsWith('-soil') ? .086 : .094; for (let i = 0; i < baked.length; i += 8) assert.ok(Math.abs(baked[i + 1] - terrain.height(baked[i], baked[i + 2]) - lift) < .00001); }
} }); }
// === east-gate-arch-joins ===
{ const setup = () => { const ctx = H.createContext({ CAMPUS: H.readJSON('data/campus.json'), document: { createElement: () => ({ getContext: () => ({ scale() {} }) }) } });
H.loadScripts(ctx, ['math', 'geometry', 'models', 'visibility', 'm2c1-bake-adapters', 'm2c1-runtime-site', 'site-fabric']); return ctx.YY; };
test('East Gate leaves clear the dressed stone, meet their fixed stiles and retain a small paving clearance', () => { const Y = setup(), gate = Y.CAMPUS.features.find(f => f.properties.pickId === 764), centre = gate.geometry.coordinates;
const { leafKey } = Y.CeremonialGateStonework, source = []; let mesh; const b = new Y.Builder({ add(key, g, m, c, meta, uv = [0, 0, 1, 1]) { if (key === leafKey) { mesh = g; source.push(...m, ...Y.M.color(c), 1, ...meta, ...uv); } } });
b.eastGateLion = () => {}; b.lettering = () => {}; Y.Gates33.render(b, gate); const rows = Float32Array.from(source), fit = Y.SiteFabric.fitCourtyard(leafKey, rows, mesh);
assert.equal(fit.count, 4); assert.equal(fit.geometry, mesh); assert.equal(fit.spatial.length, 20); const stiles = [], pivots = [];
Y.CeremonialGateStonework.emit({ add(key, g, m) { if (key === 'east-gate-arch-end-stile') stiles.push(m); if (key === 'east-gate-leaf-pivot') pivots.push(m); } }); assert.equal(stiles.length, 4); assert.equal(pivots.length, 4);
const near = (a, b) => assert.ok(Math.abs(a - b) < .0001, `${a} versus ${b}`); for (let i = 0; i < rows.length; i += 28) {
const m = fit.data.slice(i, i + 16), x = centre[1] - m[14], side = Math.sign(x), inner = Math.abs(x) < 9, stile = stiles.find(v => Math.abs(v[14] - m[14]) < .001);
assert.ok(stile); near(m[12], stile[12]); assert.ok(pivots.some(v => Math.abs(v[14] - m[14]) < .001)); const towardStone = p => Y.M.apply(stile, [-p, 1.5, 0, 1]), root = centre[1] - towardStone(.275)[2];
assert.ok(inner ? side * root < 7.63 : side * root > 10.375, 'metal back intersects the fixed stone reveal'); let lowest = Infinity, stoneGap = Infinity; for (let j = 0; j < mesh.v.length; j += 8) {
const vx = mesh.v[j], vy = mesh.v[j + 1], vz = mesh.v[j + 2], wx = m[0] * vx + m[8] * vz + m[12], wy = m[5] * vy + m[13], wz = m[2] * vx + m[10] * vz + m[14]; lowest = Math.min(lowest, wy);
if (Math.abs(wx - centre[0]) > (inner ? .69 : .725)) continue; const edge = inner ? (wy < .12 + .54 ? 7.67 : 7.63) : (wy < .12 + .38 ? 10.225 : 10.375), along = side * (centre[1] - wz);
stoneGap = Math.min(stoneGap, inner ? along - edge : edge - along); }
assert.ok(stoneGap > .01 && stoneGap < .04, 'leaf clears the shaft and projecting plinth'); near(lowest - .12, .065); near(m[5] * 4 + m[13], 4.12); near(Math.atan2(m[2], m[0]), Math.atan2(rows[i + 2], rows[i])); }
assert.deepEqual([...rows], source.map(Math.fround)); });
test('East Gate uses the photographed vertical inscription inside the stone reveal', () => { const Y = setup(), plaque = H.readJSON('data/east-gate-plaque.json'); Y.EastGatePlaque = plaque; try { const outputs = new Map();
Y.CeremonialGateStonework.emit({ add(key, g, m, c, meta) { outputs.set(key, { g, m, c, meta }); } }); const board = outputs.get('east-gate-inscribed-tablet'), ink = outputs.get('east-gate-vertical-calligraphy');
assert.equal(ink.meta[1], 764); assert.equal(board.meta[1], 764); assert.deepEqual(board.m, ink.m); assert.equal(plaque.glyphs.map(g => g.character).join(''), '北京大学');
const positions = (mesh, k) => mesh.v.filter((_, i) => i % 8 === k), x = positions(board.g, 0), y = positions(board.g, 1), z = positions(board.g, 2);
assert.ok(Math.min(...x) > 6.4 - .444 && Math.max(...x) < 6.4 + .444 && Math.min(...y) > .97 && Math.max(...y) < 4.88 && Math.max(...z) < 1.016 && Math.max(...z) > .906);
const observed = [[35, 128, 140, 215], [56, 299, 120, 410], [51, 496, 126, 567], [54, 649, 134, 763]]; let first = 0; for (const [i, glyph] of plaque.glyphs.entries()) {
const n = glyph.triangles.length * 8, v = ink.g.v.slice(first, first + n); first += n; assert.ok(v.length > 0); let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity; for (let k = 0; k < v.length; k += 8) {
const u = (.5 + (v[k] - 6.4) / .71) * 164, t = (4.70 - v[k + 1]) / 3.64 * 888; left = Math.min(left, u); right = Math.max(right, u); top = Math.min(top, t); bottom = Math.max(bottom, t);
assert.ok(v[k + 2] > Math.max(...z) && v[k + 2] - Math.max(...z) < .003 && v[k + 5] > .999); }
for (const [j, edge] of [left, top, right, bottom].entries()) assert.ok(Math.abs(edge - observed[i][j]) < 5, 'brush outline retains its measured position'); }
assert.equal(first, ink.g.v.length); const row = (w, h, d, owner, mat) => Float32Array.from([...Y.M.transform([454.289, 4.62, 126.897], [w, h, d], Math.PI / 2), 1, 1, 1, 1, mat, owner, 0, .85, 0, 0, 1, 1]);
const old = row(3.90737, .97684, 1, 764, 8), other = row(3.90737, .97684, 1, 765, 8); assert.deepEqual([...Y.SiteFabric.fitCourtyard('plane', Float32Array.from([...old, ...other, ...old, ...old, ...old]), Y.Geo.plane()).data], [...other]);
const stone = row(.83, 3.9, .08, 764, 10), sameSize = row(.83, 3.9, .08, 765, 10); assert.deepEqual([...Y.SiteFabric.fitCourtyard('box', Float32Array.from([...stone, ...sameSize]), Y.Geo.box()).data], [...sameSize]);
} finally { delete Y.EastGatePlaque; } }); }
// === east-street-approaches ===
{ const c = H.createContext(); H.loadScripts(c, ['data', 'math', 'geometry', 'm2c1-runtime-core', 'm2c1-runtime-site']); const Y = c.YY, T = Y.CampusTerrain; T.configure(H.readJSON('data/campus-relief.json'));
const records = []; Y.EastStreetApproaches.emit({ add(key, g, m, color, meta) { records.push({ key, g, meta, baked: T.warp(key, g).v }); } });
const hit = (v, x, z) => { for (let i = 0; i < v.length; i += 24) { const ax = v[i], az = v[i + 2], dx = v[i + 8] - ax, dz = v[i + 10] - az, ex = v[i + 16] - ax, ez = v[i + 18] - az, det = dx * ez - dz * ex; if (Math.abs(det) < 1e-9) continue; const u = ((x - ax) * ez - (z - az) * ex) / det, t = (dx * (z - az) - dz * (x - ax)) / det; if (Math.min(u, t, 1 - u - t) > 1e-8) return (1 - u - t) * v[i + 1] + u * v[i + 9] + t * v[i + 17]; } };
const xyz = v => { const a = []; for (let i = 0; i < v.length; i += 8) a.push(v[i], v[i + 1], v[i + 2]); return a; };
const oldRoad = id => { const f = Y.CAMPUS.features.find(f => f.properties.pickId === id); return Y.Geo.ribbon(f.geometry.coordinates, f.properties.width, .12); };
test('the mapped northern and plaza roads retain their original paved footprint', () => { for (const [site, id, x, z] of [['plaza', 718, 483, 451.8], ['north', 197, 430, -429.7]]) {
const old = oldRoad(id), newSet = records.filter(r => r.key.includes('-' + site + '-')); let shared = 0, owned = 0;
for (let dx = -5.31; dx < 5; dx += .31) for (let dz = -5.17; dz < 5; dz += .31) { if (hit(old.v, x + dx, z + dz) === undefined) continue; owned++; if (newSet.some(r => hit(r.g.v, x + dx, z + dz) !== undefined)) shared++; }
assert.ok(owned > 200); assert.equal(shared, 0); } });
test('the outer public driveway and both sides of the existing city cycleway meet on terrain', () => { const cycle = Y.EastFrontagePaving.cityCycleEdge, city = [];
Y.EastFrontagePaving.emit({ add(key, g) { if (key.endsWith('-cycle')) city.push(...xyz(T.warp(key, g).v)); } }); const mesh = records.flatMap(r => xyz(r.baked)); mesh.push(...city, ...xyz(T.warp('roads-pond-control', oldRoad(544)).v));
mesh.crossingEnd = 0; T.registerDecks(mesh); const z = 580.71, x0 = cycle(z, -1), x1 = cycle(z, 1); for (const x of [473.9, 474.47, 476, 484, 493, x0 - .002, x0 + .002, (x0 + x1) / 2, x1 - .002, x1 + .002, 509]) {
const floor = T.walkFloor(x, z), height = T.height(x, z); assert.ok(floor !== null && floor - height > .092 && floor - height < .122, 'public surface contact at ' + x); }
for (const [name, x, Z, lift] of [['plaza', 480, 448, .094], ['plaza', 498, 452, .094], ['building', 497, 576, .094], ['north', 423.4, -439, .12], ['north', 432, -437, .12], ['plaza planting', 483.76, 463.01, .052], ['building planting', 488.07, 591.56, .052]]) {
const ground = T.walkFloor(x, Z); assert.ok(ground !== null && Math.abs(ground - T.height(x, Z) - lift) < .001, name); }
T.registerDecks([]); for (const r of records) { assert.equal(r.meta[1], 0); assert.ok(r.baked.every(Number.isFinite)); assert.match(r.key, /^site-walk-east-street-/); } }); }
// === eastfield338 ===
{ const plain = x => JSON.parse(JSON.stringify(x)), MODULE = 'src/m2c1-bake-late.js'; const base = H.loadIndexChain('scene-v29.js', {
transform: (rel, code) => rel === MODULE ? code.slice(0, code.indexOf('// --- 7. EastField338')) + '})(YY);' : code }); const now = H.loadIndexChain('scene-v29.js'); now.before = plain(now.Y.CAMPUS);
assert.equal(now.scripts.filter(s => s === MODULE).length, 1); assert.ok(now.loaded.includes(MODULE)); assert.ok(now.loaded.indexOf(MODULE) > now.loaded.indexOf('src/m2c1-bake-adapters.js'));
const capture = (ctx, id) => { const records = [], b = new ctx.Y.Builder({ add: (key, g, m, col, meta) => records.push({ key, g, m, col, meta }) }), f = ctx.Y.CAMPUS.features.find(f => f.properties.pickId === id); const result = ctx.Y.Sports32.render(b, f); return { records, result, f }; };
const pitches = capture(now, 49);
test('the surveyed training pad covers the actual displayed terrace', () => { const f = now.Y.CAMPUS.features.find(f => f.properties.pickId === 768), survey = H.readJSON('data/campus-laser-controls.json');
assert.deepEqual(plain(now.Y.EastField338.surfaceGeometry(f).coordinates[0]), survey.platformFootprints['768']); });
test('actual index sport wrappers preserve source geometry and unrelated sport records', () => {
assert.deepEqual(plain(now.Y.CAMPUS.features.map(f => [f.properties.id, f.geometry])), plain(base.Y.CAMPUS.features.map(f => [f.properties.id, f.geometry]))); assert.ok(now.loaded.includes('src/m2c1-bake-adapters.js'));
assert.deepEqual(plain(now.Y.CAMPUS), now.before); for (const id of [50, 198]) assert.deepEqual(plain(capture(now, id)), plain(capture(base, id))); });
test('two independent east-west pitches each have complete circle boundary and north-south midline', () => {
const fit = now.Y.EastField338.fit; assert.equal(fit.pitches.length, 2); assert.ok(fit.pitches[0].z + 30 < fit.pitches[1].z - 30); assert.ok(Math.abs(Math.cos(fit.rotation)) > .95);
const lines = pitches.records.filter(r => r.key.startsWith('eastfield338-pitch-')); assert.equal(lines.length, 2);
for (const r of lines) { const v = r.g.v; assert.ok(v.length > 5000); const ps = []; for (let j = 0; j < v.length; j += 8) ps.push(v.slice(j, j + 3)); assert.ok(ps.some(p => Math.abs(p[0]) < .07 && p[2] > 29) && ps.some(p => Math.abs(p[0]) < .07 && p[2] < -29) && ps.some(p => Math.abs(p[0] - 9.15) < .07 && Math.abs(p[2]) < .1) && ps.some(p => Math.abs(p[0] + 9.15) < .07 && Math.abs(p[2]) < .1)); }
});
test('fitted outdoor surface adjoins north field without overlap and preserves source', () => {
assert.match(H.readSrc('scene-v29.js'), /F\.surface\(Y\.EastField338\?\.surfaceGeometry\(f\)\|\|g,/, 'actual scene consumes the display-only surface hook');
const f = now.Y.CAMPUS.features.find(f => f.properties.pickId === 768), g = now.Y.EastField338.surfaceGeometry(f), fit = now.Y.EastField338.fit; assert.notDeepEqual(plain(g), plain(f.geometry));
for (const p of g.coordinates[0]) { const dx = p[0] - fit.centre[0], dz = p[1] - fit.centre[1]; assert.ok(dx * Math.sin(fit.rotation) + dz * Math.cos(fit.rotation) < -67); }
const ps = g.coordinates[0].slice(0, -1).map(p => { const dx = p[0] - fit.centre[0], dz = p[1] - fit.centre[1]; return dx * Math.sin(fit.rotation) + dz * Math.cos(fit.rotation); });
assert.ok(-65 - Math.max(...ps) < 7); assert.deepEqual(plain(now.Y.CAMPUS), now.before); });
test('all generated vertices and normals are finite with unit normals and stable pick identities', () => { for (const id of [49, 177, 768]) for (const r of capture(now, id).records) {
assert.equal(r.meta[1], id); assert.ok([...r.m].every(Number.isFinite));
for (let i = 0; i < r.g.v.length; i += 8) { assert.ok(r.g.v.slice(i, i + 8).every(Number.isFinite)); assert.ok(Math.abs(Math.hypot(...r.g.v.slice(i + 3, i + 6)) - 1) < 1e-5); } } });
test('failed emission restores builder transform and identity', () => { const b = new now.Y.Builder({ add() { throw Error('stop'); } }); b.origin = [3, 4, 5]; b.rotation = .3; b.id = 89;
const old = [b.origin, b.rotation, b.id, b.anim]; assert.throws(() => now.Y.Sports32.render(b, pitches.f), /stop/); assert.deepEqual([b.origin, b.rotation, b.id, b.anim], old); });
test('2025 wall has one long north-south canopy group within source177 envelope', () => {
const cap = capture(now, 177), pts = cap.records.flatMap(r => { const a = []; for (let i = 0; i < r.g.v.length; i += 8) a.push(now.Y.M.apply(r.m, [...r.g.v.slice(i, i + 3), 1])); return a; });
assert.ok(now.Y.EastField338.fit.wallCanopySameObject); assert.equal(now.Y.EastField338.fit.wallReferenceYear, 2025); assert.ok(cap.records.some(r => r.key === 'eastfield338-rock-dark'));
assert.ok(pts.every(p => p[0] > 89 && p[0] < 124 && p[2] > -311 && p[2] < -263)); assert.ok(pts.reduce((a, p) => Math.max(a, p[1]), -Infinity) > 15); });
test('concave color bands stay inside their contours and sit on actual panels behind holds and ropes', () => {
const contours = { 'eastfield338-rock-dark': [[.3, -3.2], [6, -2.4], [10, 0], [14.8, -1.7], [14.8, -.5], [10, 1.2], [6, -1], [.3, -1.8]], 'eastfield338-rock-red': [[.3, -3.7], [6, -2.9], [10, -.5], [14.8, -2.2], [14.8, -1.7], [10, 0], [6, -2.4], [.3, -3.2]] };
for (const r of capture(now, 177).records.filter(r => contours[r.key])) { const ring = [...contours[r.key], contours[r.key][0]], g = { type: 'Polygon', coordinates: [ring] }; let sum = 0; for (let i = 0; i < r.g.v.length; i += 24) {
const ps = [0, 8, 16].map(k => r.g.v.slice(i + k, i + k + 3)), [a, b, c] = ps, cross = (b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]); assert.ok(cross > 0); sum += cross / 2;
const y = (a[1] + b[1] + c[1]) / 3, z = (a[2] + b[2] + c[2]) / 3; assert.ok(now.Y.Footprints.inside([y, z], g)); const surface = Math.abs(z) < 5 / 3 && Math.floor((y - .2) / 2) > 2 ? .54 : .12;
assert.ok(ps.every(p => Math.abs(p[0] - surface - .002) < 1e-8) && surface + .08 > a[0]); if (Math.abs(z) > 5 / 3) assert.ok(.3 - .008 > a[0]); }
const area = Math.abs(now.Y.Footprints.area(ring)); assert.ok(sum <= area + 1e-8 && sum > area * .97); } }); }
// === firstgym-entrance-walk ===
{ const entry = walkNorth.firstgymEntranceWalk; const setup = () => { const state = H.loadIndexChain(), cap = H.captureModel(state, 115), Y = state.Y, context = state.ctx; H.loadScripts(context, ['m2c1-runtime-core', 'walk-network']);
H.loadAppSlice(context); const T = Y.CampusTerrain; T.configure(H.readJSON('data/campus-relief.json')); const floors = [], walls = []; let frame; for (const object of cap.out) { if (!object.k.startsWith('firstgym-entry161-')) continue;
const row = new Float32Array(28); row.set(object.m); row.set(object.p, 20); row[13] += T.objectHeight(115, row[12], row[14]); if (object.k === 'firstgym-entry161-stair') frame = row;
entry.collect(object.k, () => ({ v: Float32Array.from(object.v) }), row, Y, (id, t) => floors.push(...t.flat()), (id, t) => walls.push(...t.flat())); }
floors.crossingEnd = 0; floors.courts = [[115, 0, floors.length / 3]]; floors.buildingPorches = entry.areas(); floors.obstacles = { version: 2, regions: [{ bounds: [121, -246, 128, -239], mesh: walls }] }; T.registerDecks(floors);
const point = (u, d) => { const p = Y.M.apply(frame, [u, 0, d, 1]); return [p[0], p[2]]; };
const newWalker = () => Y.WalkNetwork.createWalker(Y.CAMPUS, { network: { nodes: [{}, {}], edges: [{ id: 0, a: 0, b: 1, w: 2, points: [point(-5, 10), point(5, 10)] }] } });
const walk = (w, from, to, inspect = () => {}) => { const steps = Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) / .045); for (let i = 1; i <= steps; i++) { const local = from.map((p, j) => p + (to[j] - p) * i / steps); if (!w.tryStep(point(...local))) return local; inspect(local, w.supportFloor()); } return null; };
return { Y, T, frame, point, newWalker, walk }; };
test('First Gym east entrance ascends the ten stone treads and returns to the approach', () => { const { frame, point, newWalker, walk } = setup(); for (const u of [-.64, 0, .64]) { const w = newWalker(), outer = [u, 10], inner = [u, -.70];
assert(w.enterNearby(point(...outer))); assert(Math.hypot(...w.position.map((x, i) => x - point(...outer)[i])) < .001); for (const [a, b] of [[outer, inner], [inner, outer]]) { const levels = new Set();
assert.equal(walk(w, a, b, ([, d], feet) => { if (d >= 4.395) return; const level = Math.min(10, 1 + Math.floor((4.395 - d) / .33)), y = frame[13] + frame[5] * (-2.25 + .225 * level); assert(Math.abs(feet - y) < .001, 'contact with real tread ' + level + ' at ' + d); levels.add(level); }), null);
assert.equal(levels.size, 10); } } });
test('stone balustrade, stair cheek, jambs and closed recess stop the walking body', () => { const { T, frame, point, newWalker, walk } = setup();
for (const [from, to, expected] of [[[0, 2.5], [-2.05, 2.5], [-1.32, 2.5]], [[2.5, 3.25], [0, 3.25], [1.93, 3.25]], [[0, -.55], [1.5, -.55], [.75, -.55]], [[0, -.55], [-1.5, -.55], [-.75, -.55]], [[0, -.60], [0, -1.6], [0, -.80]]]) {
const w = newWalker(); w.position = point(...from); assert(w.allowed(w.position), 'route starts on the public side ' + from);
const hit = walk(w, from, to); assert(hit, 'expected stop from ' + from + ' to ' + to); assert(Math.hypot(hit[0] - expected[0], hit[1] - expected[1]) < .1, 'stop at the stone edge'); }
const top = frame[13];
for (const [u, d, low, high] of [[-1.64, 2.5, top - .70, top - .32], [1.61, 3.25, top - 1.98, top - 1.68], [-1.125, -.55, top + .3, top + .9], [1.125, -.55, top + .3, top + .9], [0, -1.20, top + .3, top + .9]]) assert(T.wallHits(...point(u, d), low, high, .04), 'actual wall face at ' + [u, d]);
for (const p of [[-1.4, -.55], [1.4, -.55], [0, -1.55]]) { assert.equal(T.courtFloor(115, ...point(...p)), null); assert(!newWalker().allowed(point(...p))); } }); }
// === heren-east-entry ===
{ const setup = () => { const ctx = H.createContext({ Architecture30: {} }); H.loadScripts(ctx, ['data', 'math', 'geometry', 'models', 'visibility', 'm2c1-runtime-core', 'm2c2-bake-mid', 'm2b-monuments-pavilion', 'm2c1-runtime-site']);
return ctx.YY; }; const row = (Y, m, tone, meta) => [...m, ...Y.M.color(tone), 1, ...meta, 0, 0, 1, 1];
test('only full-width panels across the three photographed No. 19 east apertures are divided', () => { const Y = setup(), entry = Y.HerenEastEntry, key = 'heren-19-end1-wall-box', source = [];
const e = { add(name, g, m, tone, meta) { if (name === key) source.push(...row(Y, m, tone, meta)); } };
const builder = Object.assign(Object.create(Y.Builder.prototype), { e, cache: {}, origin: [0, 0, 0], rotation: 0, id: 10, anim: 0, lettering: null }); Y.SouthHeren46.render(builder, Y.CAMPUS.features.find(f => f.properties.pickId === 10));
const data = new Float32Array(source), g = Y.Geo.box(), spatial = Y.Visibility.prepare(data, g); assert.equal(data.length / 28, 7);
const fit = entry.fit(key, data, spatial, g); assert.equal(fit.geometry, g); assert.equal(entry.fit(key, fit.data, fit.spatial, g), null);
for (const untouched of ['heren-19-end0-wall-box', 'heren-19-end1-frame-box', 'heren-21-end1-wall-box']) assert.equal(entry.handles(untouched), false);
const heights = [1.5, 5.3, 8.5], origin = [106.4215, 567.086], axis = [-.683, -11.392], len = Math.hypot(...axis);
const intersects = (x, h) => { for (let i = 0; i < fit.data.length; i += 28) { const r = fit.data.subarray(i, i + 28), u = ((r[12] - origin[0]) * axis[0] + (r[14] - origin[1]) * axis[1]) / len; if (Math.abs(h - r[13]) < r[5] / 2 && Math.abs(x - u) < Math.hypot(r[0], r[2]) / 2) return true; } return false; };
for (const y of heights) { assert.equal(intersects(0, y), false); assert(intersects(1.04, y)); assert(intersects(-1.04, y)); }
for (const y of [.2, 3.5, 6.9, 10]) assert(intersects(0, y)); });
test('the rigid stone stair has four contiguous walking tops and meets the recessed door', () => { const Y = setup(), entry = Y.HerenEastEntry, floors = [], records = [];
entry.emit({ add(key, g, m, tone, meta) { assert.equal(meta[1], 10); if (key === 'heren19-east-steps') records.push(m); entry.collect(key, () => g, new Float32Array(row(Y, m, tone, meta)), Y, () => assert.fail(), () => assert.fail(), tri => floors.push(tri)); } });
assert.equal(floors.length, 8); assert.equal(records.length, 4);
const extents = records.map(m => { const depth = Math.hypot(m[8], m[10]), out = [m[8] / depth, m[10] / depth], d = (m[12] - 106.4215) * out[0] + (m[14] - 567.086) * out[1]; return [d - depth / 2, d + depth / 2]; });
assert(Math.abs(extents[0][1] - 1.94) < .0001 && Math.abs(extents[3][0] + .32) < .0001); for (let i = 1; i < 4; i++) assert(Math.abs(extents[i][1] - extents[i - 1][0] - .001) < .0001);
const apron = Y.AcademicYardBoundaries.shape('academic-yard-heren-setts', () => 0).v, road = []; for (let i = 0; i < apron.length; i += 8) road.push(apron[i], apron[i + 1], apron[i + 2]); Y.CampusTerrain.registerDecks(road);
const approach = Y.CampusTerrain.walkFloor(108.40, 566.97); assert(approach !== null); const levels = records.map(m => m[13] + m[5] / 2);
for (let i = 0; i < levels.length; i++) { const rise = levels[i] - (i === 0 ? approach : levels[i - 1]); assert(rise > .095 && rise < .103, 'even rises from the actual block paving'); assert(floors.slice(i * 2, i * 2 + 2).every(t => t.every(p => Math.abs(p[1] - levels[i]) < .0001))); }
assert(Math.abs(levels[3] - .56) < .0001, 'landing remains flush with the door'); Y.CampusTerrain.registerDecks(floors.flat(2)); const len = Math.hypot(.683, 11.392);
for (const [i, depth] of [1.61, 1.28, .95].entries()) for (const side of [-1, 0, 1]) assert(Y.CampusTerrain.walkFloor(106.4215 + (depth * 11.392 - side * .683) / len, 567.086 + (-depth * .683 - side * 11.392) / len) >= levels[i] - .00001);
});
test('Building 21 west gallery door has recessed opaque panels and a continuous stone sill', () => { const Y = setup(), entry = Y.HerenEastEntry, parts = [], groups = new Map();
const engine = { add(key, g, m, tone, meta) { if (!['heren-21-end0-openings-box', 'heren-21-end0-end-entry-box'].includes(key)) return; const group = groups.get(key) || []; group.push(...row(Y, m, tone, meta)); groups.set(key, group); } };
const builder = Object.assign(Object.create(Y.Builder.prototype), { e: engine, cache: {}, origin: [0, 0, 0], rotation: 0, id: 9, anim: 0, lettering: null });
Y.SouthHeren46.render(builder, Y.CAMPUS.features.find(f => f.properties.pickId === 9)); for (const [key, values] of groups) {
const data = new Float32Array(values), g = Y.Geo.box(), fit = entry.fit(key, data, Y.Visibility.prepare(data, g), g); assert.equal(entry.fit(key, fit.data, fit.spatial, g), null);
if (key.endsWith('openings-box')) { assert.equal(fit.count, 46); assert.deepEqual(fit.data.subarray(22 * 28), data.subarray(10 * 28), 'upper windows retain every field and their order'); }
else { assert.equal(fit.count, 4); assert.deepEqual(fit.data.subarray(0, 28), data.subarray(0, 28), 'original hood'); }
for (let i = 0; i < fit.data.length; i += 28) parts.push({ key, m: fit.data.subarray(i, i + 16), material: fit.data[i + 20] }); }
const [a, , , b] = Y.SouthHeren46.spec['relation/12815350'].corners, width = Math.hypot(b[0] - a[0], b[1] - a[1]), ux = (b[0] - a[0]) / width, uz = (b[1] - a[1]) / width;
const glass = parts.filter(p => p.key.endsWith('openings-box') && p.m[13] < 3.22 && [5, 28].includes(p.material)); assert.equal(glass.length, 3); assert.ok(glass.every(p => p.m[13] - p.m[5] / 2 >= 1.45 - .0001));
const facing = (u, y) => parts.filter(({ key, m }) => key.endsWith('openings-box') && Math.abs((m[12] - a[0]) * ux + (m[14] - a[1]) * uz - width / 2 - u) < Math.hypot(m[0], m[2]) / 2 && Math.abs(m[13] - y) < m[5] / 2).map(p => p.material);
for (const u of [-.47, .47]) { assert.deepEqual(facing(u, .75), [6]); assert.deepEqual(facing(u, 1.29), [6]); assert.deepEqual(facing(u, 2.03), [28]); assert.deepEqual(facing(u, 2.95), [28]); }
const t = Y.CampusTerrain; t.configure(H.readJSON('data/campus-relief.json'));
const base = t.objectHeight(9, 57.528, 630.859), floor = t.objectHeight(13, 53.1, 630.86) + .14, steps = parts.filter(p => p.key.endsWith('end-entry-box') && p.m[13] < .49);
assert.equal(steps.length, 3); let previousY = floor, previousRear; for (const { m } of steps) { const y = base + m[13] + m[5] / 2; assert.ok(y - previousY > .09 && y - previousY < .096);
const centre = -(m[12] - (a[0] + b[0]) / 2) * uz + (m[14] - (a[1] + b[1]) / 2) * ux, depth = Math.hypot(m[8], m[10]); if (previousRear !== undefined) assert.ok(Math.abs(centre + depth / 2 - previousRear) < .002);
previousY = y; previousRear = centre - depth / 2; }
assert.ok(previousRear < -.21 && Math.abs(previousY - base - .48) < .002); }); }
// === pool239 ===
{ const gpu = (virtual = false) => { let serial = 0, array = null, vao = null, sequence = 0; const stores = new Map(), reads = [], syncs = [], events = [], trace = []; const g = {
ARRAY_BUFFER: 1, ELEMENT_ARRAY_BUFFER: 2, FLOAT: 3, DYNAMIC_DRAW: 4, TRIANGLES: 5, UNSIGNED_SHORT: 6, UNSIGNED_INT: 7, BUFFER_SIZE: 8,
SYNC_GPU_COMMANDS_COMPLETE: 9, ALREADY_SIGNALED: 10, CONDITION_SATISFIED: 11, TIMEOUT_EXPIRED: 12, WAIT_FAILED: 13, lost: false, failData: false, nullFence: false, failWait: false, nullBuffer: false,
createBuffer() { if (g.nullBuffer) return null; const b = { id: ++serial }; events.push(['createBuffer', b]); return b; }, deleteBuffer(b) { events.push(['deleteBuffer', b]); stores.delete(b); },
bindBuffer(target, b) { if (target === 1) array = b; else if (vao) vao.index = b; events.push(['bindBuffer', target, b]); },
bufferData(target, size) { assert.equal(typeof size, 'number'); events.push(['bufferData', array, size]); if (g.failData) { g.failData = false; return; } stores.set(array, { size, bytes: virtual ? null : Buffer.alloc(size) }); },
getBufferParameter() { return stores.get(array)?.size || 0; },
bufferSubData(target, offset, data, start, length) { const store = stores.get(array); assert(store && store.size >= offset + length * 4); assert(!reads.some(r => !r.done && r.store === store), 'write into a store still read by the GPU'); events.push(['bufferSubData', array, length * 4]); if (!virtual) Buffer.from(new Uint8Array(data.buffer, data.byteOffset + start * 4, length * 4)).copy(store.bytes, offset); },
fenceSync(condition, flags) { assert.equal(condition, 9); assert.equal(flags, 0); if (g.nullFence) return null; const f = { id: ++serial, limit: sequence, done: false }; syncs.push(f); events.push(['fence', f]); return f; },
clientWaitSync(f, flags, timeout) { assert.equal(flags, 0); assert.equal(timeout, 0); events.push(['poll', f]); return g.failWait ? g.WAIT_FAILED : f.done ? g.ALREADY_SIGNALED : g.TIMEOUT_EXPIRED; },
deleteSync(f) { assert(!f.deleted, 'sync deleted twice'); f.deleted = true; events.push(['deleteSync', f]); }, isContextLost() { return g.lost; },
createVertexArray() { const v = { id: ++serial, a: {} }; events.push(['createVAO', v]); return v; }, bindVertexArray(v) { vao = v; }, deleteVertexArray(v) { events.push(['deleteVAO', v]); },
vertexAttribPointer(a, n, type, normalized, stride, offset) { assert(vao); vao.a[a] = { buffer: array, stride, offset }; events.push(['pointer', a, array, offset]); },
enableVertexAttribArray() {}, vertexAttribDivisor() {}, useProgram() {}, enable() {}, disable() {}, depthMask() {}, blendFunc() {}, deleteTexture() {}, deleteProgram() {},
drawElementsInstanced(mode, count, type, offset, instances) { g.draw(count, instances); }, drawArraysInstanced(mode, first, count, instances) { g.draw(count, instances); },
draw(count, instances) { const a = vao.a[3], store = stores.get(a.buffer); assert(store); const bytes = Buffer.from(store.bytes.subarray(a.offset, a.offset + instances * 112)); assert.equal(bytes.length, instances * 112); trace.push({ count, instances, bytes }); g.read(a.buffer); },
read(buffer) { const store = stores.get(buffer); assert(store); reads.push({ sequence: ++sequence, store, bytes: store.bytes && Buffer.from(store.bytes), done: false }); },
complete(f) { for (const x of syncs) if (x.limit <= f.limit) x.done = true; for (const r of reads) if (r.sequence <= f.limit && !r.done) { r.result = r.store.bytes && Buffer.from(r.store.bytes); r.done = true; } },
assertOriginalReads() { for (const r of reads) if (r.bytes) assert.deepEqual(r.done ? r.result : r.store.bytes, r.bytes, 'an earlier queued draw changed'); }, stores, reads, syncs, events, trace }; return g; };
const customEngine = process.env.PKU_ENGINE239; const fixture = (quality = 'low', virtual = false) => { const ctx = H.createContext();
if (customEngine) { H.loadScripts(ctx, ['math', 'visibility', ...H.CORE_ENGINE_DEPS]); vm.runInContext(fs.readFileSync(customEngine, 'utf8'), ctx); }
else H.loadScripts(ctx, ['math', 'visibility', 'engine']);
const Y = ctx.YY, gl = gpu(virtual), e = Object.assign(Object.create(Y.Engine.prototype), { gl, qualityPreset: quality, state: { deferredInstanceVAO: true }, stats: { instanceUploadBytes: 0 }, buckets: new Map(), frameFences: [{ originalQueue: true }] });
return { Y, e, gl }; }; const stream = (f, pass = 0, used = 56, seed = 1) => { const s = f.e.instanceStream(pass); if (s.data.length < used) s.data = new Float32Array(used);
const words = new Uint32Array(s.data.buffer, s.data.byteOffset, s.data.length); for (let i = 0; i < used; i++) words[i] = [0x80000000, 0x7fc12355, 0xff800000, (i + seed) >>> 0][i % 4]; s.used = used; return s; };
const prepare = (f, s, pass = 0) => { f.e.prepareInstancePool239(s, pass, f.e.state); f.e.uploadInstances(s); }; const draw = (f, s, pass = 0) => { f.gl.read(s.buffer); f.e.fenceInstancePool239(pass); };
const bytes = s => Buffer.from(new Uint8Array(s.data.buffer, s.data.byteOffset, s.used * 4)); const modelFixture = () => { const f = fixture(), { e, Y } = f;
e.state = { ...e.state, staticInstanceBindings: false, selected: 0, isolate: 0, explode: 0, detailLOD: true, meshCulling: true, vegetation: true, routeEdges: new Set(), specializedCeramic: false, specializedFoliage: false, skyAfterOpaque: false };
Object.assign(e, { camera: { eye: [0, 0, 10], fov: .8 }, canvas: { clientHeight: 1000 }, visibilityCaches: new Map(), stats: { visibilityBuilds: 0, instanceUploadBytes: 0 }, reflectTarget: { w: 100, h: 100, tex: {} }, shadowTarget: { tex: {} }, main: { p: 1 }, glass: { p: 2 }, meshResources: [], uniform() {}, sampler() {}, stateUniforms() {}, disposeTarget() {} });
const resource = { vertexBuffer: { name: 'vertices' }, indexBuffer: { name: 'indices' }, indexType: 'uint16' };
for (let i = 0; i < 5; i++) { const data = new Float32Array(28); data.set(Y.M.identity()); data[20] = i === 4 ? 44 : 24; data[21] = i + 1; data.set([0, 0, 1, 1], 24); const b = { resource, vertexCount: 6, data, count: 1, spatial: new Float32Array([0, 0, 0, 1, 1]), passes: new Map() }; Y.Visibility.compile(b); e.buckets.set('b' + i, b); }
e.visibleRanges = () => null; e.reflectionPlanes = vp => Y.M.frustum(vp); f.vp = Y.M.identity(); return f; }; for (const quality of ['medium', 'low']) test('GPU readers remain immutable while two fenced stores rotate: ' + quality, () => {
const f = fixture(quality), q = f.e.frameFences, s1 = stream(f); prepare(f, s1); const a = s1.buffer; draw(f, s1); const fenceA = s1.poolEntry239.fence;
const s2 = stream(f, 0, 56, 2); prepare(f, s2); const b = s2.buffer; assert.notEqual(a, b); draw(f, s2); const fenceB = s2.poolEntry239.fence;
const s3 = stream(f, 0, 56, 3); prepare(f, s3); assert.equal(s3.buffer, s3.baseBuffer239, 'both busy means original base orphan path'); assert.equal(f.e.instancePoolStatus239().busyFallbacks, 1);
f.gl.complete(fenceA); const dataEvents = f.gl.events.filter(e => e[0] === 'bufferData').length, s4 = stream(f, 0, 56, 4); prepare(f, s4);
assert.equal(s4.buffer, a); assert.equal(f.gl.events.filter(e => e[0] === 'bufferData').length, dataEvents, 'idle store needs no allocation');
assert.deepEqual(f.gl.stores.get(a).bytes.subarray(0, s4.used * 4), bytes(s4)); assert.equal(f.e.frameFences, q); assert.equal(f.e.frameFences.length, 1); f.gl.assertOriginalReads(); assert(!fenceB.done); });
test('cached draws replace the ownership fence, including picking pass1', () => {
const f = fixture(), s = stream(f); prepare(f, s); draw(f, s); const old = s.poolEntry239.fence, buffer = s.buffer; f.gl.read(s.buffer); f.e.fenceInstancePool239(1); const latest = s.poolEntry239.fence;
assert.notEqual(old, latest); assert(old.deleted); assert(!latest.deleted); f.gl.complete(old); const other = stream(f, 0, 56, 2); prepare(f, other);
assert.notEqual(other.buffer, buffer, 'completion of an older draw cannot release a newer cached/pick read'); f.gl.assertOriginalReads(); });
test('WAIT_FAILED never grants reuse of a pending GPU store', () => { const f = fixture(), s = stream(f); prepare(f, s); draw(f, s); const old = s.poolEntry239, buffer = s.buffer; f.gl.failWait = true;
const next = stream(f, 0, 56, 3); prepare(f, next); assert(old.failed); assert.notEqual(next.buffer, buffer); assert.equal(f.e.instancePoolStatus239().fenceFailures, 1); f.gl.assertOriginalReads(); });
test('growth allocates only a completed store; shrinking preserves NaN and signed-zero bits', () => { const f = fixture(), s = stream(f, 0, 56); prepare(f, s); draw(f, s); f.gl.complete(s.poolEntry239.fence);
let next = stream(f, 0, 2800, 7); prepare(f, next); draw(f, next); f.gl.complete(next.poolEntry239.fence); const count = f.gl.events.filter(e => e[0] === 'bufferData').length;
next = stream(f, 0, 28, 9); prepare(f, next); assert.equal(f.gl.events.filter(e => e[0] === 'bufferData').length, count); assert.deepEqual(f.gl.stores.get(next.buffer).bytes.subarray(0, 112), bytes(next)); f.gl.assertOriginalReads(); });
test('empty prefixes allocate and upload no optional storage', () => { const f = fixture(), s = stream(f, 0, 0), count = f.gl.events.length; prepare(f, s);
assert.equal(f.gl.events.length, count); assert.equal(f.e.instancePoolStatus239().buffers, 0); assert.equal(f.e.stats.instanceUploadBytes, 0); });
test('High also rotates fenced stores safely without overwriting in-flight GPU buffers', () => {
const f = fixture('high'), q = f.e.frameFences, s1 = stream(f); prepare(f, s1); const a = s1.buffer; draw(f, s1); const fenceA = s1.poolEntry239.fence;
const s2 = stream(f, 0, 56, 2); prepare(f, s2); const b = s2.buffer; assert.notEqual(a, b); draw(f, s2); const fenceB = s2.poolEntry239.fence;
const sBusy = stream(f, 0, 56, 3); prepare(f, sBusy); assert.equal(sBusy.buffer, sBusy.baseBuffer239); assert.deepEqual(f.gl.stores.get(sBusy.buffer).bytes.subarray(0, sBusy.used * 4), bytes(sBusy));
f.gl.complete(fenceA); const s3 = stream(f, 0, 56, 4); prepare(f, s3); assert.equal(s3.buffer, a); assert.deepEqual(f.gl.stores.get(a).bytes.subarray(0, s3.used * 4), bytes(s3)); assert.equal(q, f.e.frameFences); f.gl.assertOriginalReads(); assert(!fenceB.done); });
test('High after a lower-quality cache rebuild continues safe fenced pooling without corrupting reads', () => {
const f = fixture(), s = stream(f); prepare(f, s); draw(f, s); const pool = s.buffer; f.e.qualityPreset = 'high'; const high = stream(f); prepare(f, high);
assert.notEqual(high.buffer, pool); f.e.fenceInstancePool239(0); f.gl.assertOriginalReads(); });
for (const option of ['nondeferred', 'unknownpass', 'capabilities', 'lost']) test('unsupported path delegates to the original base upload: ' + option, () => {
const f = fixture(), pass = option === 'unknownpass' ? 9 : 0; if (option === 'nondeferred') f.e.state.deferredInstanceVAO = false; if (option === 'capabilities') f.gl.getBufferParameter = undefined; if (option === 'lost') f.gl.lost = true;
const s = stream(f, pass); prepare(f, s, pass); assert.equal(s.buffer, s.baseBuffer239); assert.equal(f.e.instancePoolStatus239().buffers, 0);
assert.deepEqual(f.gl.events.filter(e => ['bufferData', 'bufferSubData'].includes(e[0])).map(e => e[0]), ['bufferData', 'bufferSubData']); });
test('allocation failure retires optional store and uploads correct bytes to base', () => { const f = fixture(), s = stream(f); f.gl.failData = true; prepare(f, s);
assert.equal(s.buffer, s.baseBuffer239); assert.equal(f.e.instancePoolStatus239().allocationFailures, 1); assert.deepEqual(f.gl.stores.get(s.buffer).bytes.subarray(0, s.used * 4), bytes(s)); });
test('a missing new buffer falls back without retaining a phantom entry', () => {
const f = fixture(), s = stream(f); f.gl.nullBuffer = true; prepare(f, s); assert.equal(s.buffer, s.baseBuffer239); assert.equal(f.e.instancePoolStatus239().buffers, 0); });
test('failed fence creation retires the store without unsafe reuse', () => { const f = fixture(), s = stream(f); prepare(f, s); const old = s.buffer; f.gl.nullFence = true; draw(f, s); assert(s.poolEntry239.failed);
const next = stream(f, 0, 56, 4); prepare(f, next); assert.notEqual(next.buffer, old); f.gl.assertOriginalReads(); assert.equal(f.e.instancePoolStatus239().fenceFailures, 1); });
test('the total optional reservation stays within64MiB across all passes and busy fallbacks', () => { const f = fixture('medium', true), data = new Float32Array(4 * 1024 * 1024);
for (let round = 0; round < 3; round++) for (const pass of [0, 2, 3]) { const s = f.e.instanceStream(pass); s.data = data; s.used = data.length; prepare(f, s, pass); draw(f, s, pass); assert(f.e.instancePoolStatus239().reservedBytes <= 64 * 1024 * 1024); assert(f.e.instancePoolStatus239().buffers <= 6); }
assert(f.e.instancePoolStatus239().budgetFallbacks > 0); assert(f.e.instancePoolStatus239().fences <= 6); });
test('release owns every extra object once and leaves original base ownership intact', () => {
const f = fixture(); for (const pass of [0, 2, 3]) for (let i = 0; i < 2; i++) { const s = stream(f, pass, 56, i); prepare(f, s, pass); draw(f, s, pass); }
const pools = [...f.e.instancePool239.passes.values()].flatMap(p => p.entries), bases = [...f.e.instanceStreams.values()].map(s => s.baseBuffer239);
f.e.releaseInstancePool239(); f.e.releaseInstancePool239(); assert.equal(f.e.instancePoolStatus239().reservedBytes, 0); for (const p of pools) assert.equal(f.gl.events.filter(e => e[0] === 'deleteBuffer' && e[1] === p.buffer).length, 1);
for (const b of bases) assert.equal(f.gl.events.filter(e => e[0] === 'deleteBuffer' && e[1] === b).length, 0); for (const s of f.e.instanceStreams.values()) assert.equal(s.buffer, s.baseBuffer239); });
test('actual visibleScene/draw preserve grouped GPU bytes, cached draws and changed membership', () => { const f = modelFixture(); f.e.frameFences.length = 0;
for (const slot of [0, 2, 3]) { f.gl.trace.length = 0; f.e.draw(f.e.main, f.vp, f.e.camera.eye, slot); const st = f.e.instanceStreams.get(slot); assert(st.poolEntry239 && st.poolEntry239.fence); assert.deepEqual(Buffer.concat(f.gl.trace.splice(0).map(t => t.bytes)), bytes(st)); const uploads = f.gl.events.filter(e => e[0] === 'bufferSubData').length; const fence = st.poolEntry239.fence; f.e.draw(f.e.main, f.vp, f.e.camera.eye, slot); assert.equal(f.gl.events.filter(e => e[0] === 'bufferSubData').length, uploads); assert(fence.deleted); }
for (const fence of f.gl.syncs) f.gl.complete(fence); f.gl.trace.length = 0; f.e.buckets.delete('b2'); f.e.visibilityCaches.clear(); f.e.draw(f.e.main, f.vp, f.e.camera.eye, 0);
assert.deepEqual(Buffer.concat(f.gl.trace.map(t => t.bytes)), bytes(f.e.instanceStreams.get(0))); f.gl.assertOriginalReads(); });
test('a CPU stream reset cannot lose ownership of a cached GPU draw', () => { const f = modelFixture(); f.e.draw(f.e.main, f.vp, f.e.camera.eye, 0);
const s = f.e.instanceStreams.get(0), entry = s.poolEntry239, buffer = s.buffer, oldFence = entry.fence; f.e.instanceStream(0); assert.equal(s.poolEntry239, null);
f.e.draw(f.e.main, f.vp, f.e.camera.eye, 0); assert.notEqual(entry.fence, oldFence, 'cached plan retains the actual GPU store owner'); f.gl.complete(oldFence); f.e.visibilityCaches.clear(); f.e.draw(f.e.main, f.vp, f.e.camera.eye, 0);
assert.notEqual(s.buffer, buffer, 'newer cached read still prevents reuse'); f.gl.assertOriginalReads(); });
test('direct external upload rebinds cached dynamic VAOs to base and keeps old GPU readers intact', () => { const f = modelFixture(); f.e.draw(f.e.main, f.vp, f.e.camera.eye, 0); const s = f.e.instanceStreams.get(0), old = s.buffer;
s.data[20] = 23; f.e.uploadInstances(s); assert.equal(s.buffer, s.baseBuffer239); assert.notEqual(s.buffer, old);
for (const b of f.e.buckets.values()) { const record = b.passes.get(0); if (record) assert.equal(record.instanceBuffer, s.baseBuffer239); }
f.gl.assertOriginalReads(); f.e.draw(f.e.main, f.vp, f.e.camera.eye, 0); });
test('borrowed drawing with no optional ownership hooks retains the original base path', () => {
const f = modelFixture(); for (const key of ['prepareInstancePool239', 'recordInstancePoolPlan239', 'fenceInstancePool239', 'releaseInstancePool239']) f.e[key] = undefined;
f.e.draw(f.e.main, f.vp, f.e.camera.eye, 0); const s = f.e.instanceStreams.get(0);
assert.equal(s.buffer, s.baseBuffer239); assert.equal(f.e.instancePoolStatus239().buffers, 0); assert.equal(f.gl.syncs.length, 0); assert.deepEqual(Buffer.concat(f.gl.trace.map(t => t.bytes)), bytes(s)); f.e.dispose(); });
test('a partial prototype adapter cannot enable reuse without its fencing capability', () => {
const f = modelFixture(); f.e.fenceInstancePool239 = undefined; f.e.draw(f.e.main, f.vp, f.e.camera.eye, 0); const s = f.e.instanceStreams.get(0);
assert.equal(s.buffer, s.baseBuffer239); assert.equal(f.e.instancePoolStatus239().reservedBytes, 0); assert.equal(f.gl.syncs.length, 0); });
test('real dispose deletes base, optional stores, VAOs and fences once; fresh engine starts empty', () => { const f = modelFixture(); f.e.draw(f.e.main, f.vp, f.e.camera.eye, 0); const base = f.e.instanceStreams.get(0).baseBuffer239;
f.e.dispose(); f.e.dispose(); assert.equal(f.gl.events.filter(e => e[0] === 'deleteBuffer' && e[1] === base).length, 1); assert.equal(f.e.instancePoolStatus239().buffers, 0); assert.equal(fixture().e.instancePoolStatus239().buffers, 0); });
test('two pending stores for each observed Native lower-tier peak fit without budget fallback', () => { const f = fixture('medium', true), peaks = [[0, 5706400], [2, 6377504], [3, 2583392]]; f.e.frameFences.length = 0;
for (let round = 0; round < 2; round++) for (const [pass, usedBytes] of peaks) { const s = f.e.instanceStream(pass); s.data = new Float32Array(usedBytes / 4); s.used = s.data.length; prepare(f, s, pass); assert.notEqual(s.buffer, s.baseBuffer239); draw(f, s, pass); }
const status = f.e.instancePoolStatus239(); assert.equal(status.buffers, 6); assert.equal(status.fences, 6); assert.equal(status.budgetFallbacks, 0); assert(status.reservedBytes > 32 * 1024 * 1024 && status.reservedBytes <= 64 * 1024 * 1024); f.gl.assertOriginalReads();
});
test('queued shadow storage uses exact base bytes and does not allocate optional memory', () => { const f = fixture(), queue = f.e.frameFences, s = stream(f, 2); prepare(f, s, 2);
assert.equal(s.buffer, s.baseBuffer239); assert.equal(f.e.instancePoolStatus239().allocations, 0); assert.deepEqual(f.gl.stores.get(s.buffer).bytes.subarray(0, s.used * 4), bytes(s));
assert.equal(f.e.frameFences, queue); assert.equal(queue.length, 1); });
test('queued shadow reuses a ready fitted store and keeps an earlier reader immutable', () => {
const f = fixture(); f.e.frameFences.length = 0; const first = stream(f, 2, 56, 1); prepare(f, first, 2); const saved = first.buffer; draw(f, first, 2); const fence = first.poolEntry239.fence;
f.e.frameFences.push({ originalQueue: true }); const busy = stream(f, 2, 56, 2); prepare(f, busy, 2); assert.equal(busy.buffer, busy.baseBuffer239); assert.equal(f.e.instancePoolStatus239().allocations, 1); f.gl.assertOriginalReads();
f.gl.complete(fence); const ready = stream(f, 2, 56, 3); prepare(f, ready, 2); assert.equal(ready.buffer, saved); assert.equal(f.e.instancePoolStatus239().allocations, 1); f.gl.assertOriginalReads(); });
test('queued shadow skips a too-small store and can reuse a later larger fitted store', () => { const f = fixture(); f.e.frameFences.length = 0;
const small = stream(f, 2, 28, 1); prepare(f, small, 2); draw(f, small, 2); const smallBuffer = small.buffer; const large = stream(f, 2, 112, 2); prepare(f, large, 2); draw(f, large, 2); const largeBuffer = large.buffer;
assert.notEqual(largeBuffer, smallBuffer); for (const sync of f.gl.syncs) f.gl.complete(sync); f.e.frameFences.push({ originalQueue: true }); const match = stream(f, 2, 112, 3); prepare(f, match, 2); assert.equal(match.buffer, largeBuffer);
const oversized = stream(f, 2, 224, 4); prepare(f, oversized, 2); assert.equal(oversized.buffer, oversized.baseBuffer239); assert.equal(f.e.instancePoolStatus239().allocations, 2); f.gl.assertOriginalReads(); });
test('queued Medium shadow retains original optional allocation', () => { const f = fixture('medium'), s = stream(f, 2); prepare(f, s, 2); assert.notEqual(s.buffer, s.baseBuffer239); assert.equal(f.e.instancePoolStatus239().allocations, 1);
assert.deepEqual(f.gl.stores.get(s.buffer).bytes.subarray(0, s.used * 4), bytes(s)); }); }
// === south-gate-frontage-paving ===
{ const ctx = H.createContext({ CAMPUS: H.readJSON('data/campus.json') }); H.loadScripts(ctx, ['math', 'geometry', 'm2c1-runtime-core', 'm2c2-runtime-offline-east']);
const Y = ctx.YY; Y.CampusTerrain.configure(H.readJSON('data/campus-relief.json')); const patches = new Map(), fits = new Map();
Y.SouthGateFrontagePaving.emit({ add(key, g) { patches.set(key.slice('site-walk-south-frontage-'.length), g); fits.set(key, Y.CampusTerrain.warp(key, g)); } });
const angle = Math.atan2(7.606, 222.494), c = Math.cos(angle), s = Math.sin(angle), point = (u, v) => [164.069 + u * c + v * s, 740.678 - u * s + v * c];
const hits = (v, x, z) => { const out = []; for (let i = 0; i < v.length; i += 24) { const u = v[i + 8] - v[i], w = v[i + 16] - v[i], h = v[i + 10] - v[i + 2], k = v[i + 18] - v[i + 2], det = u * k - w * h; if (Math.abs(det) < 1e-9) continue; const a = ((x - v[i]) * k - (z - v[i + 2]) * w) / det, b = ((z - v[i + 2]) * u - (x - v[i]) * h) / det; if (Math.min(a, b, 1 - a - b) >= -1e-5) out.push(v[i + 1] + a * (v[i + 9] - v[i + 1]) + b * (v[i + 17] - v[i + 1])); } return out; };
const top = (key, u, v) => { const hs = hits(fits.get('site-walk-south-frontage-' + key).v, ...point(u, v)); assert.ok(hs.length, `${key} at ${u} ${v}`); return Math.max(...hs); };
test('registered station toe meets the actual first tread datum, then grades down to the sidewalk', () => { const datum = Y.CampusTerrain.objectHeight(137, ...point(-9.05, 4.74)); assert.equal(datum, 6.05);
for (const u of [-10.3, -9.0, -7.85]) { assert.ok(Math.abs(top('station', u, 4.744) - (datum - 1.09 + .006)) < .004); const mid = top('station', u, 5.25), edge = top('station', u, 9.4999);
assert.ok(Math.abs(mid - top('station', u, 4.744)) < .10 && Math.abs(edge - mid) < .32 && Math.abs(edge - top('sidewalk', u, 9.5001)) < .002); }
for (const g of fits.values()) for (let i = 0; i < g.v.length; i += 8) assert.ok(Number.isFinite(g.v[i + 1]) && g.v[i + 4] > 0); });
test('broad gate paving covers the registered portal and the former five-four road end once', () => {
const road = Y.CAMPUS.features.find(f => f.properties.pickId === 31), old = Y.CampusTerrain.warp('roads-pond-ground-cut-5', Y.Geo.ribbon(road.geometry.coordinates.slice(0, 2), road.properties.width, .12)).v;
for (const [x, z] of [[123.70, 735.1], [124.08, 742.7], [124.38, 746.80], [124.8, 752.4]]) { assert.equal(hits(old, x, z).length, 0); assert.equal([...patches].flatMap(([key, g]) => hits(g.v, x, z).map(() => key)).length, 1); }
assert.ok(hits(old, 123.41, 730.3).length, 'upstream original road retained');
for (const u of [-43.3, -38.2, -33.8]) { const ys = [...fits].filter(([key]) => key.includes('concrete') || key.endsWith('joint')).flatMap(([, g]) => hits(g.v, ...point(u, 12.6999))); assert.ok(ys.length && Math.abs(ys[0] - top('street', u, 12.7001)) < .002); }
});
test('the existing street tree has an open soil square across its complete root spread', () => { const x = 161, z = 745, u = (x - 164.069) * c - (z - 740.678) * s, v = (x - 164.069) * s + (z - 740.678) * c;
const soft = fits.get('site-walk-south-frontage-bed').v, hard = fits.get('site-walk-south-frontage-station').v;
for (const dx of [-1.02, -.51, 0, .51, 1.02]) for (const dz of [-.85, -.42, 0, .42, .85]) { assert.ok(hits(soft, x + dx, z + dz).length); assert.equal(hits(hard, x + dx, z + dz).length, 0); }
for (const sign of [-1, 1]) for (const [du, dv] of [[sign, 0], [0, sign]]) { const outside = point(u + 1.12 * du, v + 1.12 * dv); assert.ok(hits(hard, ...outside).length); assert.equal(hits(soft, ...outside).length, 0);
assert.ok(Math.abs(Math.max(...hits(hard, ...point(u + 1.101 * du, v + 1.101 * dv))) - Math.max(...hits(soft, ...point(u + 1.099 * du, v + 1.099 * dv)))) < .002); } }); }
// === south-gate-station-windows ===
test('only the two panes beside the South Gate Station door receive the photographed red lattice', () => { const ctx = H.createContext({ document: { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => {} }) }) } });
H.loadScripts(ctx, ['data', 'math', 'geometry', 'models', 'footprints', 'legacy/landmarks', 'm2c1-bake-adapters', 'architecture-v30', 'm2b-buildings-west-central', 'visibility', 'm2c2-runtime-offline-east']);
const Y = ctx.YY, building = Y.CAMPUS.features.find(f => f.properties.pickId === 137), out = []; const builder = new Y.Builder({ add(k, g, m, c, p) { out.push({ k, g, m, c, p }); } });
Y.Architecture30.render(builder, building, (k, g, c, mat, id) => builder.e.add(k, g, Y.M.identity(), c, [mat, id, 0, 0])); const yaw = Math.atan2(7.606, 222.494), co = Math.cos(yaw), si = Math.sin(yaw);
const local = ([x, y, z]) => [(x - 164.069) * co - (z - 740.678) * si, y, (x - 164.069) * si + (z - 740.678) * co];
const part = Y.SouthGateStationEaves.windowLattice, key = '042-west-annex-facade-18-box', windows = out.filter(r => r.k === key), geo = windows[0].g;
const source = Float32Array.from(windows.flatMap(r => [...r.m, ...Y.M.color(r.c), 1, ...r.p, 0, 0, 1, 1])); const bounds = Y.Visibility.prepare(source, geo), fit = part.fit(key, source, bounds, geo);
assert.equal(windows.length, 62); assert.equal(fit.count, 44); const xs = [], unchanged = []; for (let i = 0, next = 0; i < source.length; i += 28) { const row = source.subarray(i, i + 28);
if (next < fit.data.length && row.every((v, j) => v === fit.data[next + j])) { assert.deepEqual(fit.spatial.slice(next / 28 * 5, next / 28 * 5 + 5), bounds.slice(i / 28 * 5, i / 28 * 5 + 5)); unchanged.push(row); next += 28; continue; }
const [u, , v] = local([row[12], row[13], row[14]]); assert(Math.abs(v + .235) < .002); xs.push(u); }
for (const x of [-14.4, -4.8]) assert.equal(xs.filter(u => Math.abs(u - x) < .65).length, 9); assert.equal(unchanged.filter(r => r[20] === 5).length, 4, 'all glazing rows including the door survive exactly');
assert.equal(part.fit(key, fit.data, fit.spatial, geo), null); assert.equal(part.fit(key.replace('18', '17'), source, bounds, geo), null); const foreign = source.slice(); for (let i = 21; i < foreign.length; i += 28) foreign[i] = 136;
assert.equal(part.fit(key, foreign, bounds, geo), null); const detail = []; part.emit({ add: (...args) => detail.push(args) }); assert.equal(detail.length, 1); const [draw, lattice, , color, meta] = detail[0];
assert.equal(draw, 'south-gate-station-window-lattice'); assert.equal(meta[1], 137); assert.equal(color, '#9b3b2d'); const faces = []; for (let i = 0; i < lattice.v.length; i += 24) {
const p = [0, 8, 16].map(j => lattice.v.slice(i + j, i + j + 3)); assert(p.every(([x, y, z]) => (Math.abs(x - (-14.4 + 9.05)) <= .943 || Math.abs(x - (-4.8 + 9.05)) <= .943) && y >= .499 && y <= 3.001 && z >= -.257 && z <= -.209));
if (p.every(v => Math.abs(v[2] + .21) < .0001)) faces.push(p); }
const wood = (x, y, s) => { const px = [-14.4, -4.8][s] + 9.05 + (s ? -1 : 1) * (x / 240 - .5) * 1.884, py = .5 + y / 260 * 2.5; return faces.some(t => { const h = t.map((a, i) => { const b = t[(i + 1) % 3]; return (b[0] - a[0]) * (py - a[1]) - (b[1] - a[1]) * (px - a[0]); }); return h.every(v => v >= -1e-8) || h.every(v => v <= 1e-8); }); };
for (const s of [0, 1]) { for (const [x, y] of [[190, 144], [176, 131], [204, 128], [183, 137], [197, 123], [133, 70], [171, 242], [24, 218], [137, 160], [238, 100]]) assert(wood(x, y, s), 'pictured wood at ' + [x, y, s]);
for (const [x, y] of [[190, 130], [180, 140], [200, 120], [170, 248], [68, 158]]) assert(!wood(x, y, s), 'open glass at ' + [x, y, s]); } });
// === southeast-gate-shelters ===
{ const ctx = H.createContext({ document: { createElement: () => ({ getContext: () => ({ scale() {} }) }) } }); ctx.YY.CAMPUS = H.readJSON('data/campus.json');
ctx.YY.CAMPUS.features.find(f => f.properties.id === 'node/10729924621').properties.references ||= []; ctx.YY.Water280 = {};
H.loadScripts(ctx, ['math', 'geometry', 'models', 'visibility', 'm2c1-bake-core', 'm2c1-bake-adapters', 'm2c2-runtime-offline-east']); const Y = ctx.YY, gate = Y.CAMPUS.features.find(f => f.properties.pickId === 766), original = new Map();
Y.Gates33.render(new Y.Builder({ add(key, g, m, c, meta, uv = [0, 0, 1, 1]) { if (!original.has(key)) original.set(key, { g, rows: [] }); original.get(key).rows.push(...m, ...Y.M.color(c), 1, ...meta, ...uv); } }), gate);
const fitted = key => { const { g, rows } = original.get(key), raw = new Float32Array(rows); return Y.SoutheastGateShelters.fit(key, raw, Y.Visibility.prepare(raw, g), g); };
const checkTriangles = geom => { assert.ok(geom.v.every(Number.isFinite)); for (let i = 0; i < geom.v.length; i += 24) { const [a, b, c] = [0, 8, 16].map(k => geom.v.slice(i + k, i + k + 3)); assert.ok(Math.hypot(...Y.M.cross(Y.M.sub(b, a), Y.M.sub(c, a))) > 1e-10, `collapsed triangle ${i / 24}`); } };
test('the paired roof sheets and fluted faces share an arc and retain both source transforms', () => { const roof = fitted('southeast33-blue-canopy'), face = fitted('gate766-east-arched-end');
for (const [fit, key] of [[roof, 'southeast33-blue-canopy'], [face, 'gate766-east-arched-end']]) { assert.equal(fit.count, 2); checkTriangles(fit.geometry);
assert.deepEqual([...fit.data.slice(0, 16)], [...new Float32Array(original.get(key).rows.slice(0, 16))]); assert.ok(fit.spatial.every(Number.isFinite)); }
assert.ok(new Set(face.geometry.v.filter((_, i) => i % 8 === 2).map(z => z.toFixed(5))).size > 8, 'flutes have physical depth');
for (let i = 0; i < roof.geometry.v.length; i += 8) if (roof.geometry.v[i + 4] > .75) assert.ok(roof.geometry.v[i + 1] > 2.98 && roof.geometry.v[i + 1] < 3.79); });
test('only original shelter frames are replaced in both shared tables', () => { for (const [key, removed] of [['box', 16], ['cyl8_1', 144]]) { const { rows, g } = original.get(key), neighbour = rows.slice(0, 28); neighbour[21] = 765;
const data = new Float32Array([...neighbour, ...rows, ...neighbour]), bounds = Y.Visibility.prepare(data, g), fit = Y.SoutheastGateShelters.fit(key, data, bounds, g); assert.equal(fit.count, data.length / 28 - removed);
const kept = []; for (let i = 0; i < data.length; i += 28) if (data[i + 21] !== 766 || data[i + 20] !== 29 || Math.abs(data[i + 16] - (key === 'box' ? 163 : 193) / 255) > 1e-6) kept.push(i / 28);
for (const [to, from] of kept.entries()) { assert.deepEqual([...fit.data.slice(to * 28, to * 28 + 28)], [...data.slice(from * 28, from * 28 + 28)]); assert.deepEqual([...fit.spatial.slice(to * 5, to * 5 + 5)], [...bounds.slice(from * 5, from * 5 + 5)]); }
} });
test('posts, frame and fascia divisions reuse two assembly meshes across both groups', () => { const groups = new Map();
Y.SoutheastGateShelters.emit({ add(key, g, m, col, meta) { assert.equal(meta[1], 766); assert.ok(m.every(Number.isFinite)); if (!groups.has(key)) { checkTriangles(g); groups.set(key, []); } groups.get(key).push({ g, m }); } });
assert.equal(groups.size, 2); for (const [a, b] of groups.values()) { assert.equal(a.g, b.g); assert.ok(Math.abs(Math.abs(a.m[14] - b.m[14]) - 16.4) < 1e-4 && Math.abs(a.m[12] - gate.geometry.coordinates[0]) < 1e-4); } }); }
// === west-gate-lion-walk ===
{ const packet = process.env.PKU_WEST_LIONS_PACKET || path.join(H.APP, 'assets/runtime-v46/scene/relief-walkways.json');
test('both scanned West Gate lion bases block all four sides and the centre doorway follows the prepared gate', { skip: !fs.existsSync(packet) }, () => {
const { Y } = H.loadWalkEnv(['data', 'math', 'geometry', 'models', 'footprints', 'm2c1-bake-adapters', 'architecture-v30', 'landscape-v42', 'm2c1-runtime-core', 'walk-network']);
const t = Y.CampusTerrain; t.configure(H.readJSON('data/campus-relief.json')); t.registerDecks(JSON.parse(fs.readFileSync(packet, 'utf8'))); const entrance = [-470, -142.335], directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];
const walker = () => Y.WalkNetwork.createWalker(Y.CAMPUS, { network: { nodes: [{}, {}], edges: [{ id: 0, a: 0, b: 1, points: [[-474, -142.335], entrance], w: 3 }] } }); const follow = points => {
const w = walker(); assert(w.enterNearby(points[0])); assert(Math.hypot(...w.position.map((v, i) => v - points[0][i])) < .01); for (let i = 1; i < points.length; i++) {
const a = points[i - 1], b = points[i], n = Math.ceil(Math.hypot(...b.map((v, j) => v - a[j])) / .032);
for (let k = 1; k <= n; k++) { const p = a.map((v, j) => v + (b[j] - v) * k / n), h = w.supportHeight(); if (!w.tryStep(p)) return { p: [...w.position], body: t.wallHits(...p, h + .23, h + 1.68, .22) }; } }
return null; }; for (const c of [[-466.582611, -148.283890], [-466.426636, -136.248444]]) { const h = walker().surface(...c); for (const [dx, dz] of directions) { const at = d => [c[0] + dx * d, c[1] + dz * d], contact = dx ? .90 : .64;
assert(!t.wallHits(...at(contact + .19), h + .23, h + 1.68, .22)); assert(t.wallHits(...at(contact), h + .23, h + 1.68, .22), 'occupies the photographed stone side'); if (dx === 1) continue;
const lead = at(1.85); assert(follow([entrance, [-469.5, lead[1]], lead, c])?.body); } }
assert.equal(follow([entrance, [-470, -151.5], [-470, -133.1], entrance]), null, 'continuous north-south walk in front of the gate'); const crossing = [[-474, -142.335], [-450, -142.335]];
if (!t.westGate) { const west = follow(crossing); assert(west && !west.body && Math.abs(west.p[0] + 466.20) < .06, 'legacy packet retains the original envelope'); return; }
assert.equal(follow(crossing), null); assert.equal(follow([...crossing].reverse()), null); for (const z of [-142.93, -141.75]) assert.equal(follow([entrance, [-470, z], [-453, z]]), null, 'centre doorway admits a lane on each side');
for (const z of [-145.63, -139.03]) { const stopped = follow([entrance, [-470, z], [-450, z]]); assert(stopped && stopped.p[0] > -465 && stopped.p[0] < -463, 'partly closed leaves stop the visitor'); }
assert(Math.abs(walker().surface(-461.159, -142.335) - 1.236173) < .002, 'walk support matches the placed stone slab'); }); }
// === west-gate-road ===
{ const context = H.createContext(); H.loadScripts(context, ['data', 'math', 'geometry', 'models', 'footprints', 'm2c1-bake-adapters', 'architecture-v30', 'landscape-v42', 'visibility', 'm2c2-runtime-live-east', 'm2c1-runtime-site']);
const Y = context.YY, site = Y.WestGateRoad, feature = id => Y.CAMPUS.features.find(f => f.properties.pickId === id); const old = id => { const f = feature(id); return Y.Geo.ribbon(f.geometry.coordinates, f.properties.width, .12).v; };
const surfaces = []; site.emit({ add: (key, g, m, colour, meta) => surfaces.push({ key, g, colour, meta }) }); const materials = p => { const hits = new Set(); for (const { key, g } of surfaces) {
if (!key.startsWith('site-walk-')) continue;
for (let i = 0; i < g.v.length; i += 24) { const a = [0, 8, 16].map(j => [g.v[i + j], g.v[i + j + 2]]), sign = a.map((v, k) => (a[(k + 1) % 3][0] - v[0]) * (p[1] - v[1]) - (a[(k + 1) % 3][1] - v[1]) * (p[0] - v[0])); if (sign.every(s => s >= -1e-9) || sign.every(s => s <= 1e-9)) hits.add(key.replace('site-walk-west-road-', '')); }
}
return [...hits]; };
test('only the surveyed road, approach and bridge faces are removed from the shared batches', () => { const row = new Float32Array(28); row.set(Y.M.identity());
for (const [key, targets, neighbor] of [['roads-pond-ground-cut-5', [64], 451], ['footpaths-pond-ground-cut-6', [740, 741], 739]]) {
const cuts = targets.flatMap(id => Array.from(old(id))), original = Float32Array.from([...old(neighbor), ...cuts]), kept = site.fit(key, row, { v: original });
assert.deepEqual(Array.from(kept.geometry.v), Array.from(Float32Array.from(old(neighbor)))); assert.equal(kept.data, row); assert.equal(kept.count, 1); const first = old(neighbor).length / 24, n = cuts.length / 24;
assert.deepEqual(Array.from(kept.removedTriangles), Array.from({ length: n }, (_, i) => first + i)); assert.throws(() => site.fit(key, row, { v: [...original, ...cuts] }), /Review the mapped west road/); }
assert.equal(site.fit('footpaths-elsewhere', row, { v: old(740) }), null); });
test('the dark carriageway and separate polygonal flagstones meet at the road edge', () => { assert.deepEqual(materials([-454.36, -70.11]), ['asphalt']);
const stem = feature(740).geometry.coordinates, [a, b] = stem, mid = t => a.map((v, i) => v + (b[i] - v) * t); assert.deepEqual(materials(mid(.19)), ['asphalt']); assert(materials(mid(.73)).some(k => k.startsWith('flagstone-')));
assert.deepEqual(materials([-443.32, -56.17]), ['site-walk-kang741-deck']); assert.deepEqual(materials([-448.9, 35.4]), [], 'retain Shaoyuan North Road');
assert.deepEqual(materials([-479, -54.1]), [], 'the municipal street is outside the surveyed road'); assert(surfaces.filter(s => s.key.includes('west-road-')).every(s => s.meta[1] === 0)); });
test('the two visitor views address the historic stone pair and the stone walk', () => { const west = site.approach(false), stone = site.approach(true); assert(Math.abs(west.yaw) < .05 && stone.yaw > 1.2 && stone.yaw < 1.5);
assert(west.p[1] > -79 && west.p[1] < -69 && stone.p[0] < feature(740).geometry.coordinates[0][0]); assert.equal(feature(64).properties.tags.access, 'permissive'); });
test('Kang Bridge carries a dressed deck and paired stepped stone parapets under its own map id', () => {
const built = surfaces.filter(s => s.key.includes('kang741-')); assert.equal(built.length, 4); assert(built.every(s => s.meta[1] === 741));
const [a, b] = feature(741).geometry.coordinates, n = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / n, dz = (b[1] - a[1]) / n;
const profile = s => { const vertices = []; for (let i = 0; i < s.g.v.length; i += 8) { const x = s.g.v[i] - a[0], z = s.g.v[i + 2] - a[1]; vertices.push([x * dx + z * dz, s.g.v[i + 1], z * dx - x * dz]); } return vertices; };
assert(profile(built.find(s => s.key.endsWith('deck'))).every(([u, y]) => Math.abs(y - (u < .001 || u > n - .001 ? .12 : .19)) < 1e-7)); const sides = profile(built.find(s => s.key.endsWith('parapet')));
for (const sign of [-1, 1]) { const rail = sides.filter(p => p[2] * sign > 0); assert(rail.every(p => Math.abs(p[2]) > .84)); assert(Math.max(...rail.filter(p => p[0] < .06).map(p => p[1])) < .35 && Math.max(...rail.map(p => p[1])) > 1); }
});
test('the east-bank trunk leans away from the stone path into its retained crown', () => {
const plants = Y.KangqiaoBankPlants, tree = { id: 850298, point: [-437, -65], height: 18, crownRadius: 7 }, described = plants.describe(tree), row = new Float32Array(28);
row.set(Y.M.transform([tree.point[0], 0, tree.point[1]], [18, 18, 18], .63)); row[21] = tree.id; const leaves = row.slice(); leaves[22] = 1; plants.fitRow('tree46-broad-4-wood', row, 0); plants.fitRow('tree46-broad-4-light', leaves, 0);
assert.deepEqual(row.slice(0, 16), leaves.slice(0, 16)); assert.equal(row[21], tree.id); assert.equal(row[22], 6); assert.equal(leaves[22], 1);
assert(Math.hypot(row[12] - described.point[0], row[14] - described.point[1]) < .001 && Math.hypot(row[12] + row[4] - tree.point[0], row[14] + row[6] - tree.point[1]) < .001);
const [west, east] = feature(741).geometry.coordinates, dx = east[0] - west[0], dz = east[1] - west[1], n = Math.hypot(dx, dz);
const local = (x, z) => [((x - west[0]) * dx + (z - west[1]) * dz) / n, ((z - west[1]) * dx - (x - west[0]) * dz) / n]; const [station, side] = local(row[12], row[14]); assert(station > n && side < -1.9 && side > -2.4);
const kit = { twigs: {}, bankLeaves: {} }, shoulders = new Set(); let slopeTufts = 0; plants.emit({ add(key, g, m, colour, meta) { assert.equal(meta[1], 0); const [s, t] = local(m[12], m[14]); assert(Math.abs(t) > 1.38);
const soil = Y.KangqiaoChannel.sectionAt(m[12], m[14]);
if (Number.isFinite(soil)) { assert.equal(key, 'kangqiao-bank-ground-leaves'); assert(Math.abs(m[13] - soil + .006) < .0001 && !Y.Footprints.inside([m[12], m[14]], Y.KangqiaoChannel.bedArea)); slopeTufts++; }
else assert(s < .1 || s > n); shoulders.add((s < n ? 'west' : 'east') + (t < 0 ? 'North' : 'South')); } }, kit); assert.equal(shoulders.size, 4); assert(slopeTufts >= 32 && slopeTufts <= 60); }); }
// === west-south-street-approaches ===
{ const ctx = H.createContext({ CAMPUS: H.readJSON('data/campus.json') }); H.loadScripts(ctx, ['math', 'geometry', 'm2c1-runtime-core', 'm2c2-runtime-live-east', 'm2c2-runtime-offline-east']);
const Y = ctx.YY; Y.CampusTerrain.configure(H.readJSON('data/campus-relief.json')); const api = Y.WestSouthStreetApproaches, source = new Map(), fitted = new Map();
api.emit({ add(key, g) { const material = key.slice('site-walk-west-south-street-'.length); source.set(material, g.v); fitted.set(material, Y.CampusTerrain.warp(key, g).v); } });
const hits = (v, x, z) => { const out = []; for (let i = 0; i < v.length; i += 24) { const u = v[i + 8] - v[i], w = v[i + 16] - v[i], h = v[i + 10] - v[i + 2], k = v[i + 18] - v[i + 2], det = u * k - w * h; if (Math.abs(det) < 1e-9) continue; const a = ((x - v[i]) * k - (z - v[i + 2]) * w) / det, b = ((z - v[i + 2]) * u - (x - v[i]) * h) / det; if (Math.min(a, b, 1 - a - b) >= -1e-5) out.push(v[i + 1] + a * (v[i + 9] - v[i + 1]) + b * (v[i + 17] - v[i + 1])); } return out; };
const road = (id, key) => { const f = Y.CAMPUS.features.find(f => f.properties.pickId === id); return Y.CampusTerrain.warp(key, Y.Geo.ribbon(f.geometry.coordinates, f.properties.width, .12)).v; };
const materials = (x, z) => [...source].filter(([, v]) => hits(v, x, z).length).map(([k]) => k);
test('the public street joins both native campus road ends with no shared surface', () => { const west = road(451, 'roads-pond-ground-cut-5'), south = road(204, 'roads-pond-ground-cut-5');
for (let x = -463.7; x < -455; x += .13) { const z = x < -457.901 ? 33.777 + (-457.901 - x) * .10475 : 33.777 + (x + 457.901) * .1884, fresh = materials(x, z); assert.equal(Boolean(hits(west, x, z).length) + fresh.length, 1, `west ${x}: ${fresh}`); if (fresh.length) assert.deepEqual(fresh, ['asphalt'], String(x) + ' ' + String(z)); }
for (let z = 739.1; z < 757.50; z += .133) { const x = 389.698 + (z - 742.254) * .079, fresh = materials(x, z); assert.equal(Boolean(hits(south, x, z).length) + fresh.length, 1, `south ${x} ${z}: ${fresh}`); if (fresh.length) assert.deepEqual(fresh, ['asphalt'], String(x) + ' ' + String(z)); }
});
test('southwest dogleg is connected to the avenue with a continuous sidewalk and an open median', () => { const old = road(233, 'footpaths-pond-ground-cut-6');
for (let x = -398; x < -386.18; x += .109) { const z = 622.415 + (x + 393.541) * (1.077 / 7.405), fresh = materials(x, z); assert.equal(Boolean(hits(old, x, z).length) + fresh.length, 1, `${x} ${z}: ${fresh}`); }
assert.deepEqual(materials(-405.3, 621.60), []); assert.deepEqual(materials(-424.5, 622.08), ['asphalt']); });
test('southwest avenue carriageways, kerb and east sidewalk extend continuously past the SW corner at z=757', () => { for (const z of [690, 720, 757, 775]) {
const xEast = -393.061 + (z - 678) * (1.641 / 14.491), xWest = -417.604 + (z - 678) * (3.386 / 28.015); assert.deepEqual(materials(xEast, z), ['asphalt'], `sw asphalt at z=${z}`);
assert.deepEqual(materials(xEast + 5.50, z), ['kerb'], `sw kerb at z=${z}`); assert.deepEqual(materials(xEast + 7.20, z), ['walk'], `sw sidewalk at z=${z}`);
assert.deepEqual(materials(xWest, z), ['asphalt'], `swOpposite asphalt at z=${z}`); } });
test('the existing Haidian Road section and historic gate courtyard retain their edge datums', () => { const oldSurfaces = new Map(); Y.SouthGateFrontagePaving.emit({ add(key, g) { oldSurfaces.set(key, Y.CampusTerrain.warp(key, g).v); } });
const yaw = Math.atan2(7.606, 222.494), cs = Math.cos(yaw), sn = Math.sin(yaw), point = (u, v) => [164.069 + cs * u + sn * v, 740.678 - sn * u + cs * v];
for (const [from, to, v] of [['street', 'asphalt', 17.3], ['sidewalk', 'walk', 10.9], ['kerb', 'kerb', 12.55]]) {
const a = hits(oldSurfaces.get('site-walk-south-frontage-' + from), ...point(46.999, v)), b = hits(fitted.get(to), ...point(47.001, v)); assert.ok(a.length && b.length && Math.abs(a[0] - b[0]) < .001, `${from} ${a[0]} ${b[0]}`); }
assert.deepEqual(materials(-478.74, -145), ['asphalt']); assert.deepEqual(materials(-465.99, -145), []); const p = [-478.74 + 4.05 + 2.35 - .002, -144.933], h = hits(fitted.get('portal'), ...p);
assert.ok(h.length && Math.abs(h[0] - Y.CampusTerrain.height(...p) - .01) < .001); });
test('known tree root envelopes and the station forecourt stay outside the resurfacing', () => {
for (const [x, z] of [[271, 743], [347, 743], [161, 745], [-463, -63], [-461, -41], [-461, -29], [-457, -13], [-457, 3], [-453, 19], [-457, -127]]) {
for (const dx of [-1.1, 0, 1.1]) for (const dz of [-1.1, 0, 1.1]) assert.deepEqual(materials(x + dx, z + dz), [], `${x} ${z} ${dx} ${dz}`); } }); }
