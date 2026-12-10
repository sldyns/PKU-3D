'use strict';
const { test, assert, fs, path, vm, crypto, zlib, ...H } = require('./helpers/vm-harness.cjs'); const walkCentral = require('../tools/walk-guides-central.cjs');
// === science-court-roofs ===
{ const ctx = H.createContext(); H.loadScripts(ctx, ['data', 'math', 'geometry', 'models', 'footprints', 'm2c1-bake-adapters', 'architecture-v30', 'visibility', 'm2c2-runtime-offline-east']);
const Y = ctx.YY, model = Y.ScienceCourtRoofs, parts = new Map(); model.emit({ add(k, g, m, c, meta) { parts.set(k, { v: g.v, id: meta[1] }); } });
const faces = key => { const { v } = parts.get(key), out = []; for (let i = 0; i < v.length; i += 24) out.push([0, 8, 16].map(j => v.slice(i + j, i + j + 8))); return out; };
test('street-facing science roof profiles retain distinct wings, two low bays and open court terraces', () => { for (const id of [15, 25, 26]) { const name = 'science-court-' + id + '-glass', tri = faces(name);
assert.equal(parts.get(name).id, id); assert.ok(tri.every(t => t.every(p => p.every(Number.isFinite)))); const slopes = tri.filter(t => t[0][4] > .01); assert.ok(slopes.every(t => t[0][4] < .85));
if (id !== 26) assert.equal(slopes.length, tri.length); if (id === 26) { assert.equal(slopes.filter(t => t[0][5] > .65).length, 22, 'eleven observed south-facing window stacks');
assert.equal(slopes.filter(t => t[0][3] > .65).length, 26, 'thirteen east-facing roof lights in the 2023 street view'); assert.equal(slopes.filter(t => t[0][3] < -.65).length, 0, 'no second parallel roof facing the western return'); }
if (id === 25) assert.ok(tri.every(t => t[0][3] < -.65 && t[0][0] < 360)); if (id === 15) { assert.ok(tri.some(t => t[0][3] > .65 && t[0][1] < 19 && t[0][2] > 300)); assert.ok(tri.some(t => t[0][3] < -.65 && t[0][1] < 19 && t[0][2] > 300));
assert.ok(tri.some(t => t[0][5] > .65 && t[0][2] > 290 && t[0][2] < 299)); } }
assert.ok(faces('science-court-15-lower-decks').every(t => t.every(p => p[4] > .99 && Math.abs(p[1] - 13.55) < .001))); });
test('the projecting east and south eaves meet at a continuous pair of end cheeks', () => { const [south, east] = Y.ScienceTwoUpperEaves.runs; const back = (run, first) => {
const [, name, a, b] = run, d = Y.ScienceTwoUpperEaves.depth(name); const len = Math.hypot(b[0] - a[0], b[1] - a[1]), end = first ? a : b; return [end[0] + (b[1] - a[1]) * d / len, end[1] - (b[0] - a[0]) * d / len]; };
const ends = [back(south, false), back(east, true)], corner = ends[0]; assert.ok(Math.hypot(ends[1][0] - corner[0], ends[1][1] - corner[1]) < .001);
const cheeks = faces('science-court-26-cheeks').flat().filter(p => Math.hypot(p[0] - corner[0], p[2] - corner[1]) < .01); assert.ok(cheeks.some(p => p[1] > 34) && cheeks.some(p => p[1] < 26.1));
const underside = faces('science-court-26-soffit').filter(t => t[0][4] < -.99); for (const [, name, a, b, eave, , , bays] of [south, east]) { const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
const local = p => [((p[0] - a[0]) * (b[0] - a[0]) + (p[2] - a[1]) * (b[1] - a[1])) / length, ((p[0] - a[0]) * (b[1] - a[1]) - (p[2] - a[1]) * (b[0] - a[0])) / length];
const ribs = underside.filter(t => Math.abs(t[0][1] - (eave - .59)) < .001 && t.every(p => { const [x, v] = local(p); return x > 0 && x < length && v > .17 && v < 3.6; }));
assert.equal(ribs.length, 2 * (2 * bays - 1), name + ' exposed beam soffits'); } });
test('the east return has two and three window levels, separate from the tall science blocks', () => { const windows = faces('science-court-link-window'); assert.equal(windows.length, (2 * 2 + 3 * 4) * 2);
assert.ok(windows.every(t => t.every(p => p[3] > .99 && p[0] > 400.7))); const ys = new Set(faces('science-court-link-deck').flat().map(p => p[1])); assert.deepEqual([...ys].sort((a, b) => a - b), [7.85, 11.55]); });
test('roof replacement keeps other owners and the five short southern eaves', () => { const g = Y.Geo.box(), rows = new Float32Array(5 * 28);
for (const [i, id] of [15, 25, 26, 184, 8].entries()) { rows.set(Y.M.transform([0, 26, 0]), i * 28); rows[i * 28 + 21] = id; }
const fit = model.fit('v19-slope-glass', rows, Y.Visibility.prepare(rows, g), g); assert.equal(fit.count, 3); assert.deepEqual([fit.data[21], fit.data[49], fit.data[77]], [15, 184, 8]);
assert.equal(model.handles('science2-continuous-step-body'), false); assert.equal(model.handles('s15-west-canopy'), false); });
test('the southwest end steps down across the existing solid, without lowering the north end of that wing', () => { const cube = Y.Geo.box(), row = new Float32Array(28);
row.set(Y.M.transform([358.5, 11.25, 285.8], [40, 22.2, 11.2], Math.PI / 2 + .0482)); row[21] = 25; const fit = model.fit('v19-pale-tile-body', row, Y.Visibility.prepare(row, cube), cube);
assert.ok(fit.count > 4); const top = new Set(), cos = Math.cos(.0482), sin = Math.sin(.0482); for (let i = 0; i < fit.data.length; i += 28) { const r = fit.data.subarray(i, i + 28), v = sin * (r[12] - 358.5) + cos * (r[14] - 285.8);
const cap = Number((r[13] + r[5] / 2).toFixed(2)); if (v < 4.5) assert.equal(cap, 22.35); else top.add(cap); }
assert.deepEqual([...top].sort((a, b) => a - b), [8.95, 13.15, 17.45, 21.55]); });
test('the southwest terrace also retires projections beyond the old west wall', () => { const g = Y.Geo.box(), r = new Float32Array(28); r.set(Y.M.transform([353.36, 18.85, 304.16], [2.8, .16, .49], Math.PI / 2 + .0482)); r[21] = 25;
const fit = model.fit('v19-window-sill', r, Y.Visibility.prepare(r, g), g); assert.equal(fit.count, 0); }); }
// === science-one-north-hedge ===
test('Science One keeps the north lawn hedge inside the grass and clear of the west entrance turn', () => { const ctx = H.createContext();
H.loadScripts(ctx, ['data', 'math', 'geometry', 'footprints', 'm2c1-bake-core', 'architecture-v30', 'm2c2-bake-early', 'm2c2-runtime-live-east', 'm2c1-runtime-site', 'm2c2-runtime-offline-west']); const Y = ctx.YY;
const lawn = Y.CAMPUS.landcover.find(f => f.id === 'way/1100981088'); const way = Y.CAMPUS.features.find(f => f.properties.id === 'way/993418137');
const graph = H.buildRawNetwork([{ points: way.geometry.coordinates, w: way.properties.width, source: way.properties.id }]); const turns = graph.edges.map(e => Y.ScienceOneWestFront.route(e)).filter(Boolean);
const northern = turns.flatMap(r => r.points.slice(1).map((b, i) => [r.points[i], b])).filter(([a, b]) => Math.max(a[1], b[1]) < 280); assert(northern.some(([a, b]) => Math.abs(b[0] - a[0]) < .5 && Math.abs(b[1] - a[1]) > 5));
const reused = new Map(); Y.BeigongGarden.emit({ add(k, g) { reused.set(k, g); } }); let stems = 0, foliage = 0, caps = 0, min = Infinity; Y.ScienceOneNorthHedge.emit({ add(key, g, m) {
assert.equal(g, reused.get(key), 'uses the existing mesh and draw bucket'); if (key.includes('hedge-end')) caps++; else if (key.includes('leaves')) foliage++; else stems++; for (let i = 0; i < g.v.length; i += 8) {
const p = Y.M.apply(m, [g.v[i], g.v[i + 1], g.v[i + 2], 1]), xz = [p[0], p[2]]; assert(Y.Footprints.inside(xz, { type: 'Polygon', coordinates: [lawn.ring] }));
for (const [a, b] of northern) min = Math.min(min, Y.Footprints.distSegment(xz, a, b)); } } }); assert.equal(stems, 9); assert.equal(foliage, stems); assert.equal(caps, 2);
assert(min - .90 > 1.30, 'existing 1.8 m highlight and the foliage have separate footprints'); });
// === science-one-west-front ===
{ const ctx = H.createContext(); H.loadScripts(ctx, ['data', 'math', 'geometry', 'm2c1-bake-core', 'architecture-v30', 'm2c2-bake-early', 'm2c2-runtime-live-east', 'walk-network']);
const Y = ctx.YY, model = Y.ScienceOneWestFront, parts = new Map(); model.emit({ add(k, g, m, c, meta) { parts.set(k.slice('s15-west-north-'.length), { v: g.v, m, meta }); } }); const { m } = parts.get('piers');
const local = (x, z) => { const a = x - m[12], b = z - m[14]; return [a * m[0] + b * m[2], a * m[8] + b * m[10]]; };
test('north entrance has its own five continuous treads, twin supports and overhanging fascia', () => { const tops = new Set(), piers = new Set(), s = parts.get('stair').v, p = parts.get('piers').v;
for (let i = 0; i < s.length; i += 8) if (s[i + 4] > .99) tops.add(s[i + 1].toFixed(2)); assert.deepEqual([...tops].sort(), ['0.16', '0.32', '0.48', '0.64', '0.80']);
for (let i = 0; i < p.length; i += 8) if (p[i + 2] > 2) piers.add(Math.sign(p[i])); assert.equal(piers.size, 2); assert.equal(model.walkArea.pickId, 15);
for (const { v, meta } of parts.values()) { assert.equal(meta[1], 15); assert(v.every(Number.isFinite)); }
for (const [name, role] of [['apron', 'apron'], ['stair', 'solid'], ['piers', 'wall'], ['doors', 'wall'], ['facing', null], ['soffit', null]]) { assert.equal(model.part('s15-west-north-' + name), role); }
assert(Math.hypot(m[12] - 235.604, m[14] - 310.5) > 42); });
test('west passage joins at the two moved nodes and all prepared ribbons stay outside the north stair', () => { const ways = Y.CAMPUS.features.filter(f => [321, 322].includes(f.properties.pickId));
const graph = H.buildRawNetwork(ways.map(f => ({ points: f.geometry.coordinates, w: f.properties.width, source: f.properties.id }))); const walk = Y.WalkNetwork.walkingGraph(graph); let affected = 0; for (const e of graph.edges) {
const south = Y.ScienceOneForecourt.passage(e), route = model.route(e, south?.points || e.points); if (!route) continue; affected++; const w = walk.edges[e.id], near = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) < .0001;
assert(near(w.points[0], walk.nodes[e.a].p)); assert(near(w.points.at(-1), walk.nodes[e.b].p)); assert.equal(JSON.stringify(w.points), JSON.stringify(route.points)); const strip = model.guide(e, Y.ScienceOneForecourt.guide(e)).v;
for (let i = 0; i < strip.length; i += 24) { const tri = [0, 8, 16].map(k => local(strip[i + k], strip[i + k + 2])); for (let a = 0; a <= 10; a++) for (let b = 0; b <= 10 - a; b++) {
const q = [0, 1].map(k => (tri[0][k] * a + tri[1][k] * b + tri[2][k] * (10 - a - b)) / 10); assert(Math.abs(q[0]) >= 4.55 || q[1] > 3.93, 'ribbon overlaps the north stair at ' + q); } } }
assert.equal(affected, 3); }); }
// === science-one-west-walk ===
{ const ctx = H.createContext(); H.loadScripts(ctx, ['data', 'math', 'geometry', 'visibility', 'm2c1-bake-core', 'architecture-v30', 'm2c2-bake-early', 'm2c2-runtime-live-east', 'walk-route-search', 'walk-network', 'm2c1-runtime-core']);
const Y = ctx.YY; delete Y.ScienceOneWestFront; const S = Y.ScienceOneForecourt, fr = Y.Science1WestEntry15.frame(); const local = p => fr.local([p[0], 0, p[1]]), distance = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
const features = Y.CAMPUS.features, roads = features.filter(f => f.properties.pickId === 321 || f.properties.pickId === 322);
const graph = H.buildRawNetwork(roads.map(f => ({ points: f.geometry.coordinates, w: f.properties.width, name: f.properties.label, kind: f.properties.tags.highway, source: f.properties.id }))); const Hw = walkCentral.scienceOneWestWalk;
test('the real west gate staircase is harvested without the canopy, ceiling or interior', () => { assert.equal(Hw.part('s15-west-step-4', 15), 'solid'); assert.equal(Hw.part('s15-west-central-glass', 15), 'wall');
for (const key of ['s15-west-canopy', 's15-west-recess-ceiling', 's15-west-recess-back']) assert.equal(Hw.part(key, 15), null); assert.equal(Hw.part('s15-west-landing', 16), null);
const parts = {}, register = (part, y, z, w, h, d) => Hw.record(parts, 's15-west-' + part, Y.M.transform(fr.world(0, y, z), [w, h, d], fr.r)); register('landing', .27, .5, 12, .54, 2.2); register('step-2', .09, 2.51, 12, .18, .4);
register('recess-floor', .27, -1.42, 10.7, .54, 2.85); register('central-glass', 2.2, -.82, 6.8, 3.3, .045); assert(Math.abs(Math.max(...Hw.area(parts).ring.map(q => local(q)[2])) - 2.71) < 1e-4);
const flight = Y.ScienceOneForecourt.stairFlight, steps = new Map(); flight.emit({ add(k, g, m) { steps.set(k, m); Hw.record(parts, k, m); } }); const heights = [.54], noses = [1.95]; for (let i = 1; i <= 4; i++) {
const key = 's15-west-step-' + i, orig = new Float32Array(28); orig[21] = 15; const m = steps.get(key) || flight.fit(key, orig, null, Y.Geo.box()).data; assert.equal(Hw.part(key, 15), 'solid'); heights.push(m[13] + m[5] / 2);
noses.push(local([m[12] + m[8] / 2, m[14] + m[10] / 2])[2]); }
for (let i = 1; i <= 4; i++) { assert(Math.abs(noses[i] - noses[i - 1] - .32) < .0001); assert(Math.abs(heights[i - 1] - heights[i] - .088) < 1e-6); }
assert(Math.abs(heights[4] - flight.apronLevel - .088) < 1e-6); const ring = Hw.area(parts).ring.map(local); for (const [u, , v] of ring) { assert(Math.abs(u) <= 6.001); assert(v >= -.799 && v <= 3.231); }
assert(Math.abs(Math.max(...ring.map(p => p[2])) - flight.toe) < 1e-4); assert(Math.abs(Math.min(...ring.map(p => p[2])) + .7975) < 1e-4); assert.equal(Hw.area({}), null); });
test('the paved turn retains its three graph edges and keeps the route strip out of the raised steps', () => { const walking = Y.WalkNetwork.walkingGraph(graph), affected = graph.edges.filter(S.adjacent); assert.equal(affected.length, 3);
for (const e of affected) { const { points, jointNode } = S.passage(e); assert(distance(walking.nodes[jointNode].p, S.joint) < .001); assert.deepEqual(JSON.stringify(walking.edges[e.id].points), JSON.stringify(points));
const v = S.guide(e).v; for (let i = 0; i < v.length; i += 24) { const xyz = [i, i + 8, i + 16].map(j => local([v[j], v[j + 2]])); for (let a = 0; a <= 12; a++) for (let b = 0; b <= 12 - a; b++) {
const u = (a * xyz[0][0] + b * xyz[1][0] + (12 - a - b) * xyz[2][0]) / 12, z = (a * xyz[0][2] + b * xyz[1][2] + (12 - a - b) * xyz[2][2]) / 12;
assert(Math.abs(u) >= 6 || z > Y.ScienceOneForecourt.stairFlight.toe, 'guide overlaps flight at ' + [u, z]); } } }
for (const e of graph.edges.filter(e => e.source === 'way/993418137' && !S.adjacent(e))) assert.equal(walking.edges[e.id], e); });
test('the three connected paths end at the forecourt, and both viewing distances use the mapped approach', () => {
const frontage = roads.find(f => f.properties.pickId === 321).geometry.coordinates, side = roads.find(f => f.properties.pickId === 322).geometry.coordinates; for (const start of [frontage[0], frontage.at(-1), side.at(-1)]) {
const r = Y.CampusArrivals.plan({ network: graph }, start, 15); assert(r && !r.mapOnly); assert.equal(r.arrivalKind, 'porch'); assert(distance(r.points.at(-1), S.joint) < .001); }
for (const aspect of [.46, 1.6]) { const p = Y.CampusArrivals.approach({ network: graph }, 15, aspect).p, [u, , v] = local(p); assert(u > 2.4 && u < 2.52 && v > 8.9 && v < 15.3); } });
test('west frontage guide packets store the road and flagstone elevations before drawing the highlight', () => { const strip = { v: new Float32Array([0, .32, 0, 0, 1, 0, 0, 0, 0, .32, 2, 0, 1, 0, 0, 0, 2, .15, 0, 0, 1, 0, 0, 0]) };
const site = { ScienceOneForecourt: { guide: e => e.id === 9 ? strip : null }, CampusTerrain: { height: () => 3, warp: (_key, g) => ({ v: g.v.map((v, i) => i % 8 === 1 ? v + 3 : v) }) } };
const paving = { points: [0, 3.18, 0, 0, 3.18, 1, 1, 3.18, 0], paving: [0, 1, 2] }; const { 9: xyz, ...rest } = Hw.guides(site, { edges: [{ id: 9 }, { id: 10 }] }, paving); assert.deepEqual(rest, {});
const levels = new Set(xyz.filter((_, i) => i % 3 === 1).map(y => y.toFixed(2))); assert.deepEqual(levels, new Set(['3.12', '3.18'])); });
test('a guide using only the west porch roads follows each fitted bend in both directions', () => { const walking = Y.WalkNetwork.walkingGraph(graph); for (const e of graph.edges.filter(S.adjacent)) {
const points = walking.edges[e.id].points; for (const expected of [points, points.slice().reverse()]) { const route = Y.WalkNetwork.plan({ network: graph }, expected[0], expected.at(-1));
assert.deepEqual(Array.from(route.points, p => Array.from(p)), Array.from(expected, p => Array.from(p))); const length = route.points.slice(1).reduce((sum, p, i) => sum + distance(p, route.points[i]), 0);
assert(Math.abs(route.length - length) < 1e-6); } } });
test('soil beneath the stone apron ends at its perimeter on each terrain layer', () => { const localCtx = H.createContext();
H.loadScripts(localCtx, ['data', 'math', 'geometry', 'footprints', 'architecture-v30', 'm2c2-bake-early', 'm2c2-runtime-live-east', 'm2c1-runtime-core']); const { Geo, CampusTerrain, Footprints } = localCtx.YY;
CampusTerrain.configure(...['campus-relief', 'terrain-ground-faces'].map(name => H.readJSON('data/' + name + '.json'))); const ground = new Geo.Geometry();
ground.quad(...[[-9, 1], [-9, 8], [9, 8], [9, 1]].map(([u, v]) => fr.world(u, .03, v))); for (const key of ['mapped-green-pond-ground-cut-4', 'campus-land-pond-ground-cut-2', 'geographic-basemap-pond-ground-cut-1']) {
const points = CampusTerrain.warp(key, ground).v, triangles = []; for (let i = 0; i < points.length; i += 24) triangles.push([0, 8, 16, 0].map(k => [points[i + k], points[i + k + 2]]));
for (const [u, v, covered] of [[-5.481, 4.196, false], [.57, 3.81, false], [5.64, 4.2, false], [-7.6, 4.11, true], [.62, 6.92, true]]) { const [x, , z] = fr.world(u, 0, v);
assert.equal(triangles.some(t => Footprints.insideRing([x, z], t)), covered, key + ' at ' + [u, v]); } } }); }
// === science-teaching-east-entry ===
{ const scope = H.createContext(); H.loadScripts(scope, ['math', 'geometry', 'visibility', 'm2c2-runtime-offline-east']); const Y = scope.YY, E = Y.ScienceTeachingEastEntry, angle = Math.atan2(.393, 8.839);
const east = Y.M.transform([297.274, 0, 180.020], [1, 1, 1], angle); const row = (matrix, owner = 183) => Float32Array.from([...matrix, 1, 1, 1, 1, 18, owner, 0, .5, 0, 0, 1, 1]);
const fit = (key, geometry, data) => E.fit(key, data, Y.Visibility.prepare(data, geometry), geometry);
test('the extended glass opening removes native masonry inside the near wing only', () => { const wall = new Y.Geo.Geometry(); const face = (u, a, b) => wall.quad([u, .30, b], [u, .30, a], [u, 14.1, a], [u, 14.1, b]);
face(1.79, -11, -4.39); face(0, -4.39, 4.46); face(-65, -11, -4.39); const data = row(east), after = fit('science183-west259-cut-0', wall, data), src = after.geometry.v;
for (let i = 0; i < src.length; i += 8) if (src[i] > 1.7) assert.ok(src[i + 2] <= -7.95); assert.ok(src.some((u, i) => i % 8 === 0 && u === -65)); assert.deepEqual(after.spatial, Y.Visibility.prepare(after.data, after.geometry));
assert.equal(fit('science183-west259-cut-0', wall, row(east, 26)), null); });
test('ordinary inset windows give way without altering neighbours, the west entry or their culling bounds', () => { const cube = Y.Geo.box(), data = new Float32Array(28 * 5);
for (const [i, u, v, owner] of [[0, 0, -2.19, 183], [1, 1.79, -8, 183], [2, 0, 2.23, 183], [3, -64, 0, 183], [4, 0, -2.19, 26]]) { const p = Y.M.apply(east, [u, 2.5, v, 1]), m = Y.M.transform(p.slice(0, 3), [.1, 2.35, 2.75], angle);
data.set(row(m, owner), i * 28); }
const bounds = Y.Visibility.prepare(data, cube); for (const key of ['box', 'recessFrametrue']) { const after = E.fit(key, data, bounds, cube); assert.equal(after.count, 3); [1, 3, 4].forEach((i, j) => {
assert.deepEqual(after.data.subarray(j * 28, j * 28 + 28), data.subarray(i * 28, i * 28 + 28)); assert.deepEqual(after.spatial.subarray(j * 5, j * 5 + 5), bounds.subarray(i * 5, i * 5 + 5)); }); }
assert.equal(E.handles('s183-landing'), false); });
test('the former stone lip stays below the landing and the canopy clears the closed door', () => { const slab = new Y.Geo.Geometry(); slab.quad([0, .70, -7], [0, .70, -6], [2, .70, -6], [2, .70, -7]);
const after = fit('s183-cut-2600', slab, row(east)); for (let j = 0; j < after.geometry.v.length; j += 8) assert.ok(after.geometry.v[j] < 1.51); const parts = new Map();
E.emit({ add(k, g, m, colour, p) { assert.equal(p[1], 183); assert.ok(m.every(Number.isFinite) && g.v.every(Number.isFinite)); parts.set(k.replace('science-teaching-east-', ''), g); } }); const glass = parts.get('door-glass').v;
for (let i = 0; i < glass.length; i += 8) { assert.equal(glass[i], 1.74); assert.ok([.51, E.head].includes(glass[i + 1])); assert.ok([E.north, E.south].includes(glass[i + 2])); assert.ok(glass[i + 3] > .99); }
const values = (name, axis) => parts.get(name).v.filter((_, i) => i % 8 === axis); assert.ok(Math.min(...values('canopy-steel', 1)) > E.head + .20); assert.ok(Math.max(...values('canopy-glass', 0)) > 6.20);
assert.ok(Math.min(...values('canopy-ties', 1)) > E.head + .35 && Math.max(...values('canopy-ties', 1)) > 7.4); assert.ok(Math.min(...values('reveals', 0)) < E.door); assert.ok(Math.max(...values('door-alloy', 0)) < 1.83);
assert.equal(E.yardWall[0][0], 2.29); assert.equal(E.yardWall.at(-1)[1], -7.94); }); }
// === science-teaching-east-planting ===
{ const ctx = H.createContext(); H.loadScripts(ctx, ['math', 'geometry', 'footprints', 'm2c2-runtime-live-east', 'm2c1-runtime-core']);
const { ScienceTeachingEastPlanting: planting, ScienceTeachingEastSteps: steps, CampusTerrain: terrain } = ctx.YY; terrain.configure(H.readJSON('data/campus-relief.json')); const parts = {};
planting.emit({ add(key, mesh, matrix, colour, mat) { assert.equal(mat[1], 183); assert.deepEqual(Array.from(matrix), Array.from(ctx.YY.M.identity())); parts[key.split('-').pop()] = { key, mesh, material: mat[0] }; } });
const topAt = (v, u, t) => { const [x, z] = steps.point(u, t); let top = -Infinity; for (let i = 0; i < v.length; i += 24) { const dx = v[i + 8] - v[i], dz = v[i + 10] - v[i + 2], ex = v[i + 16] - v[i], ez = v[i + 18] - v[i + 2];
const det = dx * ez - dz * ex; if (Math.abs(det) < 1e-9) continue; const px = x - v[i], pz = z - v[i + 2], a = (px * ez - pz * ex) / det, b = (dx * pz - dz * px) / det;
if (Math.min(a, b, 1 - a - b) >= -1e-6) top = Math.max(top, v[i + 1] * (1 - a - b) + v[i + 9] * a + v[i + 17] * b); }
return top; };
test('the trimmed hedge follows the north corner and two photographed southern groups', () => { const { hedge, soil } = parts; assert.equal(hedge.material, 33);
for (const [u, t] of [[.04, -25], [2.50, -19.27], [2.50, -14.38], [2.50, -9.36], [2.70, 8.3], [2.7, 18.6], [2.70, 29.2]]) { const h = topAt(hedge.mesh.v, u, t); assert.ok(h > .77 && h < 1.04, 'crown ' + [u, t, h]); }
assert.equal(topAt(hedge.mesh.v, 2.69, 22.6), -Infinity); assert.ok(Math.abs(topAt(soil.mesh.v, 2.69, 22.6) - .295) < 1e-6);
for (const part of Object.values(parts)) for (const [u, t] of [[-3.86, -25], [2.7, 35.5], [2.68, -7.01], [2.68, 3.52], [5.6, 0], [8, -12], [12, -12], [12, 15]])
assert.equal(topAt(part.mesh.v, u, t), -Infinity); });
test('the planter lips and exposed soil follow the actual courtyard terrain', () => { assert.equal(parts.stone.key, planting.stoneKey); const rings = planting.footprints(); assert.equal(rings.length, 2);
for (const ring of rings) assert.deepEqual(Array.from(ring[0]), Array.from(ring.at(-1))); for (const [name, expected] of [['soil', .295], ['stone', .34]]) { const part = parts[name], v = terrain.warp(part.key, part.mesh).v;
assert.ok(v.length > 0 && v.every(Number.isFinite)); for (const [inner, t] of [[2.085, -21.3], [2.085, -8], [2.29, 18], [2.29, 22.6], [2.29, 31]]) { const u = inner + (name === 'stone' ? .76 : .35), [x, z] = steps.point(u, t);
assert.ok(Math.abs(topAt(v, u, t) - terrain.height(x, z) - expected) < .0001); } }
const crown = terrain.warp(parts.hedge.key, parts.hedge.mesh).v; assert.ok(crown.length > 0 && crown.every(Number.isFinite)); }); }
// === science-teaching-east-steps ===
{ const ctx = H.createContext(); H.loadScripts(ctx, ['math', 'geometry', 'footprints', 'm2c2-runtime-live-east']); const Y = ctx.YY, steps = Y.ScienceTeachingEastSteps, parts = new Map();
steps.emit({ add: (key, mesh, frame, color, params) => parts.set(key, { mesh, frame, params }) }); const campus = H.readJSON('data/campus.json'), feature = id => campus.features.find(f => f.properties.id === id);
const stone = parts.get('science183-east-stair-stone'); const close = (a, b, tol = 1e-5) => assert.ok(Math.abs(a - b) < tol, `expected ${b}, got ${a}`); const topAt = (u, v) => { const heights = [], verts = stone.mesh.v;
for (let i = 0; i < verts.length; i += 24) { if (verts[i + 4] < .99) continue; const a = verts.slice(i, i + 3), b = verts.slice(i + 8, i + 11), c = verts.slice(i + 16, i + 19);
const signed = (p, q) => (q[0] - p[0]) * (v - p[2]) - (q[2] - p[2]) * (u - p[0]); if ([signed(a, b), signed(b, c), signed(c, a)].every(d => d < 1e-8)) heights.push(a[1]); }
return heights; };
test('four exposed stair levels meet the photo-registered entrance and courtyard', () => { const ring = feature('way/444991872').geometry.coordinates[0], line = feature('way/1159305375').geometry.coordinates;
const threshold = steps.point(0, 0); close(threshold[0], line.at(-1)[0]); close(threshold[1], line.at(-1)[1]); assert.equal(steps.walkArea.pickId, 183); assert.ok(Y.M.pointInPoly(steps.visitorStop, steps.walkArea.ring));
assert.ok(!Y.M.pointInPoly(steps.approachTurn, steps.walkArea.ring)); const [x, z] = steps.point(0, 1), length = Math.hypot(ring[5][0] - ring[3][0], ring[5][1] - ring[3][1]); close(x - threshold[0], (ring[5][0] - ring[3][0]) / length);
close(z - threshold[1], (ring[5][1] - ring[3][1]) / length); for (const v of [-6.99, -.45, .40, 3.49]) { const nose = 5.09 + .34 * (v + 7.02) / 10.54;
for (const [u, h] of [[1.73, .51], [2.14, .51], [nose - .02, .51], [nose + .02, .383], [nose + .28, .383], [nose + .32, .256], [nose + .58, .256], [nose + .62, .129], [nose + .88, .129]]) {
const hits = topAt(u, v); assert.equal(hits.length, 1, `tread at ${u}, ${v}`); close(hits[0], h); }
assert.equal(topAt(nose + .92, v).length, 0); assert.equal(topAt(1.70, v).length, 0); }
for (const part of parts.values()) assert.equal(part.params[1], 183); });
test('the plinth closes the stepped sides and the thin rails keep the flight open', () => { const sides = parts.get('science183-east-stair-side').mesh.v;
for (let i = 0; i < sides.length; i += 8) { close(sides[i + 2], sides[i + 2] < 0 ? -7.02 : 3.52); close(sides[i + 5], Math.sign(sides[i + 2])); }
const rails = parts.get('science183-east-stair-rail').mesh.v; for (let i = 0; i < rails.length; i += 8) { assert.ok(Math.min(Math.abs(rails[i + 2] + 6.9), Math.abs(rails[i + 2] - 3.4)) < .026); assert.ok(rails[i] < 6.30 && rails[i] > 1.9);
}
const terrainCtx = H.createContext(); H.loadScripts(terrainCtx, ['math', 'footprints', 'm2c1-runtime-core']); const T = terrainCtx.YY.CampusTerrain; T.configure(H.readJSON('data/campus-relief.json'));
const toe = steps.point(6.23, .40), rise = T.objectHeight(183, ...toe) + .129 - (T.height(...toe) + .12); assert.ok(rise > .09 && rise < .17); }); }
// === science-teaching-east-wings ===
{ const scope = H.createContext(); H.loadScripts(scope, ['math', 'geometry', 'visibility', 'm2c2-runtime-offline-east']); const Y = scope.YY, F = Y.ScienceTeachingEastWings, tri = []; F.emit({ add(key, g, m, color, meta) {
assert.equal(meta[1], 183); const name = key.replace('science-teaching-east-wings-', ''); for (let i = 0; i < g.v.length; i += 24) {
const vertices = [0, 8, 16].map(j => { const [x, y, z] = Y.M.apply(m, [...g.v.slice(i + j, i + j + 3), 1]); return [...F.local(x, z), y]; }); assert.ok(vertices.flat().every(Number.isFinite)); tri.push({ name, vertices }); } } });
const cast = (horizontal, span, y) => { const j = 1 - horizontal, hits = []; for (const { name, vertices: [a, b, c] } of tri) { const ds = b[j] - a[j], dt = c[j] - a[j], dy = b[2] - a[2], dh = c[2] - a[2], det = ds * dh - dt * dy;
if (Math.abs(det) < 1e-9) continue; const u = ((span - a[j]) * dh - (y - a[2]) * dt) / det, v = ((y - a[2]) * ds - (span - a[j]) * dy) / det;
if (u >= -1e-9 && v >= -1e-9 && u + v <= 1 + 1e-9) hits.push({ name, depth: a[horizontal] + u * (b[horizontal] - a[horizontal]) + v * (c[horizontal] - a[horizontal]) }); }
return hits.sort((a, b) => horizontal === 0 ? b.depth - a.depth : a.depth - b.depth)[0]; }; const row = (u, t, y, w, h, d, owner = 183) => { const [x, yy, z] = F.point(u, t, y), angle = Math.atan2(.393, 8.839);
return [...Y.M.transform([x, yy, z], [w, h, d], angle), 1, 1, 1, 1, 18, owner, 0, .5, 0, 0, 1, 1]; };
test('the east faces match the independent short upper lights, two narrow pairs and eight wide axes', () => { for (const at of [-20.33, -18.98, -16.13, -13.35, -11.97]) {
assert.equal(cast(0, at, 2.91).name, 'glass'); assert.equal(cast(0, at, 11.51).name, 'sky'); assert.equal(cast(0, at, 9.72).name, at === -16.13 ? 'sky' : 'brick'); }
for (let i = 0; i < 8; i++) { const at = 8.48 + i * 3.48; assert.equal(cast(0, at, 2.91).name, 'glass'); assert.equal(cast(0, at, 9.72).name, 'brick');
assert.equal(cast(0, at, 11.55).name, 'sky'); assert.equal(cast(0, at + 1.18, 2.91).name, 'brick'); }
for (const at of [4.86, 35.52]) assert.equal(cast(0, at, 9.72).name, 'sky'); assert.ok(Math.abs(cast(0, -20.33, 2.91).depth - 1.87) < 1e-5); assert.ok(Math.abs(cast(0, 8.48, 2.91).depth - 2.075) < 1e-5);
assert.equal(cast(0, 0, 2.91), undefined); });
test('the first four north-facing bays and the set-back gallery meet the projecting roof', () => { for (const at of [-15.89, -11.95, -8.01, -4.07]) {
assert.equal(cast(1, at, 2.91).name, 'glass'); assert.equal(cast(1, at, 9.72).name, 'brick'); assert.equal(cast(1, at, 11.55).name, 'sky'); assert.equal(cast(1, at, 4.83).name, 'spandrel'); }
assert.equal(cast(1, .02, 9.72).name, 'sky'); assert.equal(cast(1, -25.1, 3.76), undefined); for (const [axis, span] of [[0, -11.83], [0, 28.79], [1, -10.12]]) {
const g = cast(axis, span, 15.48), rim = cast(axis, span, axis === 0 && span > 0 ? 17.19 : 16.77); assert.equal(g.name, 'gallery'); assert.equal(rim.name, 'eave');
assert.ok(Math.abs(rim.depth - g.depth - (axis === 1 ? -2.04 : span > 0 ? 1.80 : 2.04)) < 1e-5); }
assert.equal(cast(0, -23.615, 15.43).name, 'eave'); assert.equal(cast(1, 1.04, 15.43).name, 'eave'); });
test('shared native rows preserve the entry notch and the western part of the north belt', () => { const cube = Y.Geo.box(), other = row(1.8, -12, 2.9, .1, 2, 2, 144), east = row(1.8, -12, 2.9, .1, 2, 2);
const central = row(0, -2.1, 2.9, .12, 2, 2), west = row(-65, -12, 2.9, .12, 2, 2), belt = row(-32.4, -24.36, 4.32, 68.36, .13, .12);
const rows = Float32Array.from([...other, ...east, ...central, ...west, ...belt]), bounds = Y.Visibility.prepare(rows, cube); const fit = F.fit('box', rows, bounds, cube); assert.equal(fit.count, 4); assert.equal(fit.geometry, cube);
assert.deepEqual(fit.data.slice(0, 28), rows.slice(0, 28)); assert.deepEqual(fit.data.slice(28, 84), rows.slice(56, 112)); assert.deepEqual(fit.spatial.slice(0, 5), bounds.slice(0, 5));
assert.deepEqual(fit.spatial.slice(5, 15), bounds.slice(10, 20)); const last = fit.data.subarray(84), ends = [-.5, .5].map(x => { const [a, , b] = Y.M.apply(last, [x, 0, 0, 1]); return F.local(a, b)[0]; });
assert.ok(Math.abs(ends[0] + 66.58) < .001 && Math.abs(ends[1] + 17.95) < .001); assert.deepEqual(fit.spatial, Y.Visibility.prepare(fit.data, cube)); assert.equal(F.handles('s183-entry180-glass'), false); });
test('footprint-clipped native roof triangles retract through the gallery with interpolated UVs', () => { const g = new Y.Geo.Geometry(), u = [-73, 2, 2], t = [8, 8, 26], y = 21.91;
g.tri(...u.map((x, i) => F.point(x, t[i], y)), [[0, 0], [1, 0], [1, 1]]); const rows = Float32Array.from([...Y.M.identity(), 1, 1, 1, 1, 24, 183, 0, .5, 0, 0, 1, 1]);
const fit = F.fit('science183-west259-cut-2505', rows, Y.Visibility.prepare(rows, g), g); assert.equal(fit.data, rows); assert.ok(fit.geometry.v.length > 0); for (let i = 0; i < fit.geometry.v.length; i += 8) {
const v = fit.geometry.v.subarray(i, i + 8), [x, z] = F.local(v[0], v[2]); assert.ok(x < -1.5); assert.ok(Math.abs(v[6] - (x + 73) / 75) < .00003); assert.ok(Math.abs(v[7] - (z - 8) / 18) < .00003); }
assert.deepEqual(fit.spatial, Y.Visibility.prepare(rows, fit.geometry)); });
test('the new roof owns every roof upper surface and the fitted wings leave the glazed link clear', () => { assert.ok(tri.every(({ name }) => name !== 'tile'));
for (const v of [-7.4, -6.7, -5.4, 0, 2.8, 3.77]) for (const h of [2.90, 8.89, 13.62]) assert.equal(cast(0, v, h), undefined); for (const u of [-62, -54, -40, -30, -21]) {
const h = Y.ScienceTeachingRoof.height(u, -25.659), backing = cast(1, u, h - .34); assert.equal(backing.name, 'gallery'); assert.ok(Math.abs(backing.depth + 23.62) < .0001); }
for (const u of [1.6, 1.75]) for (const t of [-10.36, 8, 27]) { assert.ok(Y.ScienceTeachingRoof.height(u, t) > 16.2); const h = 16.02, [x, y, z] = F.point(u, t, h);
const rows = Float32Array.from([...Y.M.transform([x, y, z], [.06, .18, .4], Math.atan2(.393, 8.839)), 1, 1, 1, 1, 18, 183, 0, .5, 0, 0, 1, 1]); const g = Y.Geo.box(), bounds = Y.Visibility.prepare(rows, g);
assert.equal(F.fit('box', rows, bounds, g).count, 0); } }); }
// === science-teaching-east-yard ===
{ const context = H.createContext(); H.loadScripts(context, ['data', 'math', 'geometry', 'footprints', 'm2c1-runtime-core', 'm2c2-runtime-live-east', 'm2c2-runtime-offline-east']);
const { CAMPUS, Geo, ScienceTeachingEastSteps: steps, ScienceTeachingEastYard: yard } = context.YY; const feature = id => CAMPUS.features.find(f => f.properties.pickId === id); let paving;
yard.emit({ add(key, g) { assert.equal(key, 'site-walk-science183-east-flags'); paving = g.v; } }); const covers = (x, z) => { for (let i = 0; i < paving.length; i += 24) { if (paving[i + 4] < .9) continue;
const edges = [[0, 8], [8, 16], [16, 0]].map(([a, b]) => (paving[i + b] - paving[i + a]) * (z - paving[i + a + 2]) - (paving[i + b + 2] - paving[i + a + 2]) * (x - paving[i + a])); if (Math.max(...edges) < 1e-7) return true; }
return false; };
test('the east yard meets the road edge, the full-width stair toe and the cross aisle', () => { const street = feature(38), mesh = Geo.ribbon(street.geometry.coordinates, street.properties.width, .12).v;
for (let i = 3; i < 5; i++) { const x = mesh[i * 48], z = mesh[i * 48 + 2]; assert(covers(x, z + .015)); assert(!covers(x, z - .015)); }
const [, northToe, southToe] = steps.walkArea.ring; const dx = steps.point(1, 0)[0] - steps.point(0, 0)[0], dz = steps.point(1, 0)[1] - steps.point(0, 0)[1]; for (const t of [.001, .25, .5, .75, .999]) {
const x = northToe[0] + (southToe[0] - northToe[0]) * t, z = northToe[1] + (southToe[1] - northToe[1]) * t; assert(covers(x + .012 * dx, z + .012 * dz)); assert(!covers(x - .012 * dx, z - .012 * dz)); }
const source = feature(587).geometry.coordinates, lane = [source[0], ...yard.approachPoints, steps.approachTurn]; for (let i = 1; i < lane.length; i++) {
const [a, b] = [lane[i - 1], lane[i]], ldx = b[0] - a[0], ldz = b[1] - a[1], len = Math.hypot(ldx, ldz); for (let length = i === 1 ? 4 : 0; length < len; length += .2) for (const across of [-.99, .99])
assert(covers(a[0] + (ldx * length - ldz * across) / len, a[1] + (ldz * length + ldx * across) / len)); }
for (const u of [7, 17, 26, 36, 48]) assert(covers(...steps.point(u, 2.85))); assert(!covers(...steps.point(51, 2.85))); });
test('four mapped lawns retain their full interiors with paving outside every edge', () => { const lawns = CAMPUS.landcover.filter(f => /^way\/110098109[2-5]$/.test(f.id)); assert.equal(lawns.length, 4); for (const { ring } of lawns) {
const cx = ring.slice(0, -1).reduce((sum, p) => sum + p[0] / 4, 0), cz = ring.slice(0, -1).reduce((sum, p) => sum + p[1] / 4, 0); assert(!covers(cx, cz)); for (let i = 1; i < ring.length; i++) {
const x = (ring[i][0] + ring[i - 1][0]) / 2, z = (ring[i][1] + ring[i - 1][1]) / 2; assert(!covers(x + (cx - x) * .01, z + (cz - z) * .01)); assert(covers(x - (cx - x) * .01, z - (cz - z) * .01)); } } });
test('the redundant mapped strip retires inside the court and distant path data stays intact', () => {
const road = feature(587), old = Geo.ribbon(road.geometry.coordinates, road.properties.width, .12), there = Geo.ribbon([[500, 500], [501, 508]], 2, .12); const rest = yard.trimFootway(Float32Array.from([...old.v, ...there.v]));
assert.deepEqual(Array.from(rest), Array.from(Float32Array.from(there.v))); }); }
// === science-teaching-roof ===
{ const scope = H.createContext(); H.loadScripts(scope, ['math', 'geometry', 'visibility', 'm2c2-runtime-offline-east']); const Y = scope.YY, roof = Y.ScienceTeachingRoof, wings = Y.ScienceTeachingEastWings, triangles = [];
roof.emit({ add(key, g, m, color, meta) { assert.equal(meta[1], 183); const name = key.slice('science-teaching-roof-'.length); for (let i = 0; i < g.v.length; i += 24) {
const tri = [0, 8, 16].map(j => { const [x, y, z] = g.v.slice(i + j, i + j + 3); return [...wings.local(x, z), y]; }); assert.ok(tri.flat().every(Number.isFinite)); triangles.push({ name, tri }); } } });
const tops = new Set(['tile', 'plant-deck', 'link', 'court']); const hits = (p, axis = 2) => { const i = (axis + 1) % 3, j = (axis + 2) % 3, result = []; for (const { name, tri: [a, b, c] } of triangles) {
const x = b[i] - a[i], z = b[j] - a[j], xx = c[i] - a[i], zz = c[j] - a[j], det = x * zz - z * xx; if (Math.abs(det) < 1e-9) continue;
const k = ((p[0] - a[i]) * zz - (p[1] - a[j]) * xx) / det, l = ((p[1] - a[j]) * x - (p[0] - a[i]) * z) / det;
if (k > -1e-8 && l > -1e-8 && k + l < 1 + 1e-8) result.push({ name, v: a[axis] + k * (b[axis] - a[axis]) + l * (c[axis] - a[axis]) }); }
return result; }; const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, `${a} versus ${b}`);
test('the east galleries and western glazed fronts meet the aerial hips at their photographed eaves', () => { for (const u of [-17.95, -12, -6.25, 0, 3.085]) near(roof.height(u, -25.66), 16.945);
for (const t of [2.02, 14.61, 32.12, 44.65]) near(roof.height(3.05, t), 17.365); for (const [u, t] of [[-64.46, -4.01], [-63.65, 46.62]]) assert.ok(roof.height(u, t) > 23.04);
near(roof.height(-67.89, -12), 23.075); near(roof.height(-65, 0), 18.855); near(roof.height(-2.5, 0), 14.085); for (const [u, t] of [[-56.9, 13.45], [-56.68, 36.5]]) near(roof.height(u, t), 25.16);
for (const t of [12.42, 20.63, 34.15]) near(roof.height(-6.72, t), 20.82); for (const [t, y, target] of [[-12., 18.25, -66.62], [.32, 11., -64.47]]) assert.ok(hits([t, y], 0).every(h => h.v > target)); });
test('one upper surface supplies both the native trim and the visible roof over each annotated field', () => { let samples = 0; for (let u = -68.31; u < 4; u += 1.07) for (let t = -26.43; t < 48; t += 1.09) {
const z = roof.height(u, t), skin = hits([u, t]).filter(h => tops.has(h.name)); if (z === null) { assert.equal(skin.length, 0); continue; }
assert.equal(skin.length, 1, `coverage at ${u}, ${t}`); near(skin[0].v, z); samples++; }
assert.ok(samples > 4000); for (const [u, t] of [[-69, 19], [5, -8], [-67, 0], [-2, 47]]) assert.equal(roof.height(u, t), null); });
test('the recessed court has a lower sealed floor, four enclosing edges and a narrow southern link', () => { for (const u of [-44, -35, -23]) for (const t of [14.2, 25.4, 38.7]) {
const h = hits([u, t]); assert.deepEqual(h.map(q => q.name), ['court']); near(h[0].v, 14.25); }
near(roof.height(-36, 12.7), 19.55); near(roof.height(-36, 41), 18.05); const side = hits([23.41, 15.51], 0).filter(q => q.name === 'wall').map(q => q.v); const end = hits([15.51, -33.1], 1).filter(q => q.name === 'wall').map(q => q.v);
for (const u of [-45.7, -21.5]) assert.ok(side.some(v => Math.abs(v - u) < 1e-6)); for (const t of [13.4, 39.3]) assert.ok(end.some(v => Math.abs(v - t) < 1e-6)); });
test('the independently visible northern plant bank, side housings and square covers sit on the equipment deck', () => { for (const [u, t] of [[-47.75, -9.62], [-15.10, -9.62], [-55.25, -1.15], [-19.78, -.75], [-33.35, 8.02]]) {
const skin = hits([u + .07, t]).sort((a, b) => b.v - a.v); assert.equal(skin[0].name, 'plant'); assert.equal(skin.at(-1).name, 'plant-deck'); near(skin.at(-1).v, 19.55); }
for (const [u, t] of [[-53.8, -.83], [-35.7, 8], [-34, 4]]) assert.deepEqual(hits([u, t]).map(q => q.name), ['plant-deck']); });
test('the orbit encloses the new ridges while the west-front view keeps its own framing', () => { const front = { target: [0, 11.5, 0], bounds: [-1, 0, -1, 1, 23.2, 1] };
const properties = { pickId: 183, height: 22, displayBounds46: [230, 0, 154, 300, 23.2, 228], frontObservation46: front }; const src = H.readSrc('m2c2-runtime-offline-east');
const slice = src.slice(src.indexOf('// 17. ScienceTeachingRoof'), src.indexOf('// 18. YingjieEntranceFront'));
const local = vm.createContext({ YY: { CAMPUS: { features: [{ properties }] }, ScienceTeachingEastWings: wings }, G: Y.Geo, M: Y.M, K: Y.M2c2RuntimeKit }); vm.runInContext('const Y=YY;\n' + slice, local);
assert.equal(properties.height, 22); assert.equal(properties.frontObservation46, front); const max = Math.max(...triangles.filter(t => t.name === 'tile').flatMap(t => t.tri.map(p => p[2])));
assert(Math.abs(properties.modelEnvelopeHeight - max) < .001); assert.equal(properties.displayBounds46[4], properties.modelEnvelopeHeight); for (const { name, tri } of triangles) if (name === 'tile') for (const [u, t, h] of tri) {
const [x, , z] = wings.point(u, t, h), b = properties.displayBounds46; assert(x >= b[0] - .001 && x <= b[3] + .001 && z >= b[2] - .001 && z <= b[5] + .001); } }); }
// === science-two-east-facade ===
{ const scope = H.createContext(); H.loadScripts(scope, ['data', 'math', 'geometry', 'footprints', 'visibility', 'm2b-monuments-pavilion', 'm2c2-runtime-offline-east']);
const Y = scope.YY, P = Y.ScienceTwoEastPassage, F = Y.ScienceTwoEastFacade; const yaw = Math.atan2(.048203398, .998837535), cube = Y.Geo.box();
const row = (u, v, y, w, h, d, id = 26, angle = 0) => { const [x, z] = P.point(u, v); return [...Y.M.transform([x, y, z], [w, h, d], yaw + angle), 1, .98, .94, 1, 24, id, 0, .5, 0, 0, 1, 1]; };
const fit = (key, records) => { const data = Float32Array.from(records.flat()), spatial = Y.Visibility.prepare(data, cube); return { orig: data, bounds: spatial, after: F.fit(key, data, spatial, cube) }; };
const contains = (data, u, v, y) => { const [x, z] = P.point(u, v); for (let i = 0; i < data.length; i += 28) { if (data[i + 21] !== 26) continue; const q = Y.M.apply(Y.M.inverse(data.subarray(i, i + 16)), [x, y, z, 1]);
if (q.slice(0, 3).every(t => Math.abs(t) < .49999)) return true; }
return false; }; const parts = new Map(); for (const model of [F, Y.ScienceTwoEastInscription]) model.emit({ add(key, g, m, col, meta) { assert.equal(meta[1], 26); const verts = [];
for (let i = 0; i < g.v.length; i += 8) { const [x, y, z] = Y.M.apply(m, [...g.v.slice(i, i + 3), 1]); const [u, v] = P.local(x, z); verts.push([u, v, y]); }
assert.ok(verts.flat().every(Number.isFinite)); parts.set(key.replace('science2-east-elevation-', ''), verts); } });
test('the original solid retracts to reveal the photo plane, leaving the west and the northern return intact', () => { const other = row(.15, -33.045, 11.25, 15.4, 22.2, 55.15, 25), eastWing = row(.15, -33.045, 11.25, 15.4, 22.2, 55.15);
const r = fit('v19-pale-tile-body', [other, eastWing]); assert.deepEqual(r.after.data.subarray(0, 28), r.orig.subarray(0, 28)); assert.deepEqual(r.after.spatial, Y.Visibility.prepare(r.after.data, cube));
for (const h of [1.5, 6, 11, 19, 22]) { assert.ok(!contains(r.after.data, -3, -31, h)); assert.ok(contains(r.after.data, 3, -31, h)); }
for (const [u, v, h] of [[-7, -46, 2], [-4, -46, 11], [-1, -55, 15]]) assert.ok(contains(r.after.data, u, v, h)); for (const [u, v, h] of [[-7, -46, 11], [-4, -46, 15], [-1, -55, 18]]) assert.ok(!contains(r.after.data, u, v, h));
const west = row(17.84, 2.9, 1.25, .56, .75, .40); assert.equal(fit('v19-ac-body', [west]).after, null); });
test('southern sash, eave and metal tile seams move as a unit while ground-floor passage and south door stay in place', () => { const southSash = row(9, 7.495, 6.41, 3.6, 2.04, .09), sash = fit('v19-facade-glass', [southSash]).after.data;
assert.ok(Math.abs(sash[13] - 10.41) < .0001); assert.ok(Math.abs(P.local(sash[12], sash[14])[1] - 5.145) < .0001); assert.deepEqual([...sash.slice(0, 12)], [...Float32Array.from(southSash.slice(0, 12))]);
const fascia = fit('science2-step-fascia', [row(8.8, 7.50, 7.95, 17.9, .28, .24)]).after.data; assert.ok(Math.abs(fascia[13] - 11.95) < .0001); const beam = row(9, 7.52, 8.115, .025, .72, .025);
assert.ok(Math.abs(fit('cyl8_1', [beam]).after.data[13] - 12.115) < .0001); assert.equal(F.handles('science2-entry299-leaf-glass'), false);
for (const name of ['floor', 'walls', 'soffit', 'piers', 'vents', 'plaques']) assert.equal(F.handles('science2-east-passage-' + name), false);
assert.equal(fit('v19-facade-glass', [row(-.06, 3.1, 5.57, 7.79, 2.02, .09, 26, Math.PI / 2)]).after.count, 0); });
test('six recessed ground-floor bays and seven rows fit the through-passage, stepped tile ends and gallery', () => { const glass = parts.get('shop'), east = parts.get('base'); assert.equal(glass.length, 6 * 5 * 6);
assert.ok(glass.every(([u, v, y]) => Math.abs(u - .23) < 1e-4 && v < -3.86 && v > F.northReturn && y >= .279 && y <= 3.161)); assert.ok(east.filter(([u, v, y]) => y < 3.19 && Math.abs(v) < 3.05).length === 0);
const glassHeights = [...new Set(['pane0', 'pane1', 'pane2'].flatMap(n => parts.get(n)).filter(([u]) => Math.abs(u - (F.front + .22)) < 1e-5).map(p => p[2].toFixed(2)))];
for (const lo of [4.84, 8.48, 12.08, 15.68, 19.28]) assert.ok(glassHeights.includes(lo.toFixed(2))); assert.ok(parts.get('gallery').some(([u, , y]) => Math.abs(u - .84) < 1e-5 && Math.abs(y - 25.83) < 1e-4));
assert.ok(parts.get('wall').some(([u, , y]) => u > 6.34 && Math.abs(y - F.ceiling) < 1e-5)); const letters = parts.get('science2-east-yifu-letters'); for (const { v, y } of F.signs) {
const band = letters.filter(q => Math.abs(q[2] - y) < 1.05); assert.ok(band.length > 20); assert.ok(band.every(q => Math.abs(q[1] - v) < 1.1 && q[0] < F.front + .001 && q[0] > F.front - .078)); } }); }
// === science-two-east-forecourt ===
{ const packet = 'assets/runtime-v46/scene/relief-walkways.json';
test('the prepared outdoor floor follows both sides of the east path up to the road and the threshold', { skip: !fs.existsSync(path.join(H.APP, packet)) }, () => { const { Y } = H.loadWalkEnv(['m2c2-runtime-offline-east']);
const T = Y.CampusTerrain, P = Y.ScienceTwoEastPassage; T.registerDecks(H.readJSON(packet)); const ways = Y.CAMPUS.features.filter(f => [39, 720].includes(f.properties.pickId));
const graph = H.buildRawNetwork(ways.map(f => ({ points: f.geometry.coordinates, w: f.properties.width, source: f.properties.id }))); const walker = Y.WalkNetwork.createWalker(Y.CAMPUS, { network: graph });
const [origin, street] = [P.portal, ways.find(f => f.properties.pickId === 720).geometry.coordinates[0]]; const dx = street[0] - origin[0], dz = street[1] - origin[1], l = Math.hypot(dx, dz);
const point = (a, b) => [origin[0] + (a * dx - b * dz) / l, origin[1] + (a * dz + b * dx) / l]; for (const along of [.7, 2.4, 12.8, 22.8, 28]) { walker.position = point(along, -2.75); walker.supportPoint = null;
for (let i = 1; i <= 24; i++) { const b = -2.75 + i * .25, q = point(along, b); assert(walker.tryStep(q), 'forecourt blocked at ' + q); const rendered = T.height(...q) + .12;
assert(Math.abs(walker.supportFloor() - rendered) < .002, 'foot differs from paving at ' + q); if (Math.abs(b) > .85) assert(Math.abs(T.walkFloor(...q) - rendered) < .002, 'outdoor floor missing at ' + q); } }
for (const b of [-7, 8, 15]) for (const along of [12, 21, 27]) { const q = point(along, b); assert(Math.abs(T.walkFloor(...q) - T.height(...q) - .12) < .002, 'outer apron at ' + q); }
for (const lawn of [point(25, -11), P.point(-5, -25)]) { assert.equal(T.courtFloor(26, ...lawn), null); assert(Math.abs(T.walkFloor(...lawn) - T.height(...lawn) - .035) < .001, 'prepared outdoor turf'); }
const mappedLawn = P.point(-14, -25); assert.equal(T.walkFloor(...mappedLawn), null); assert(Math.abs(walker.surface(...mappedLawn) - T.height(...mappedLawn) - .035) < .001, 'original mapped turf');
for (const b of [-.84, 0, .84]) for (let a = .65; a < 30; a += .25) { const q = point(a, b), h = T.height(...q) + .12; assert(!T.wallHits(...q, h + .23, h + 1.68, .22), 'open approach at ' + q); }
for (const b of [-3.9, 3.15, 8.1, 13.25]) { const slot = point(15.15 - .99, b), h = T.height(...slot) + .12; assert(T.wallHits(...slot, h + .23, h + 1.68, .22), 'low wheel guide');
assert(!T.wallHits(...slot, h + 1.5, h + 1.75, .18), 'view above parked bicycles'); } });
test('the lawn and square flags meet the actual shop plinth and the retained mapped lawn edge', () => { const ctx = H.createContext();
H.loadScripts(ctx, ['data', 'math', 'geometry', 'footprints', 'm2c1-runtime-core', 'm2c2-runtime-offline-east']); const Y = ctx.YY, T = Y.CampusTerrain, P = Y.ScienceTwoEastPassage, flags = [], grass = [], planters = [];
T.configure(H.readJSON('data/campus-relief.json')); Y.ScienceTwoEastForecourt.emit({ terrain: T, add(key, g, m) { if (key === 'science2-east-shop-planter') planters.push(m);
const faces = key === 'site-walk-science2-east-flags' ? flags : key === 'site-walk-science2-east-lawn' ? grass : null; if (!faces) return;
const v = T.warp(key, g).v; for (let j = 0; j < v.length; j += 8) faces.push(v[j], v[j + 1], v[j + 2]); } }); const walls = [];
Y.ScienceTwoEastFacade.emit({ add(key, g) { if (key !== 'science2-east-elevation-base') return; for (let i = 0; i < g.v.length; i += 8) if (g.v[i + 1] < .03) walls.push(P.local(g.v[i], g.v[i + 2])); } });
const face = walls.find(([, v]) => v > -4)?.[0], ret = walls.find(([u]) => u < -7)?.[1]; assert(Number.isFinite(face) && Number.isFinite(ret)); const floor = (u, v) => T.walkFloor(...P.point(u, v));
flags.crossingEnd = 0; T.registerDecks(flags); for (let v = -4; v > Y.ScienceTwoEastFacade.northReturn; v -= .5) { const q = P.point(face - .01, v), edge = v > -17.32 ? -2.4 : -1.28;
assert(Math.abs(floor(face - .01, v) - T.height(...q) - .12) < .0001, 'flush with shop at ' + v); assert.equal(floor(face + .01, v), null, 'no paving behind wall');
if (v < -8.5) { assert(floor(edge + .01, v) != null); assert.equal(floor(edge - .01, v), null); } }
assert(floor(-.72, ret + .01) != null); assert.equal(floor(-.72, ret - .01), null); const oldRing = H.readJSON('data/campus.json').landcover.find(item => item.id === 'way/240832260').ring; grass.crossingEnd = 0; T.registerDecks(grass);
for (const v of [-9, -16, -18, -25, -32, -42, -44.5]) { const edge = v > -17.32 ? -2.4 : -1.28; assert.equal(floor(edge + .01, v), null, 'no turf under the paving'); for (let u = edge - .01; u > -14; u -= .23) {
const q = P.point(u, v); if (Y.Footprints.insideRing(q, oldRing)) { assert.equal(floor(u, v), null); continue; }
assert(Math.abs(floor(u, v) - T.height(...q) - .035) < .0001, 'lawn infill at ' + [u, v]); } }
assert.equal(planters.length, 3); for (const m of planters) { const q = [m[12], m[14]], base = m[13] - m[5] / 2 + T.objectHeight(26, ...q); assert(Math.abs(base - (T.height(...q) + .102)) < .0001, 'bedded planter'); } }); }
// === science-two-east-inscription ===
{ const env = H.createContext(); H.loadScripts(env, ['data', 'math', 'geometry', 'footprints', 'visibility', 'm2b-monuments-pavilion']);
const Y = env.YY, model = Y.ScienceTwoEastInscription, cube = Y.Geo.box(), yaw = .04822, c = Math.cos(yaw), s = Math.sin(yaw);
const row = (v, height, width, owner = 26, u = -.060, angle = Math.PI / 2) => [...Y.M.transform([412.714 - c * u + s * v, height, 306.477 + s * u + c * v], [width, 2.02, .09], yaw + angle), .2, .3, .4, 1, 28, owner, 0, .73, 0, 0, 1, 1];
const vOf = m => s * (m[12] - 412.714) + c * (m[14] - 306.477);
const fitted = (key, records) => { const data = new Float32Array(records.flat()), bounds = Y.Visibility.prepare(data, cube); return { data, bounds, result: model.fit(key, data, bounds, cube) }; };
test('only the exposed portions of the three native east window bands yield to the inscription', () => { const north = -.69, ends = [.736, 2.856, 4.977], heights = [15.77, 12.37, 8.97];
const windows = ends.map((end, i) => row((end + north) / 2, heights[i], end - north)); const unaffected = [row(3.206, 5.57, 7.79), row(1.08, 12.37, .5, 25), row(1.08, 12.37, .5, 26, 17.52, -Math.PI / 2), row(1.08, 12.37, 2, 26, -.06, 0)];
const { data, bounds, result } = fitted('v19-facade-glass', [...windows, ...unaffected]); assert.equal(result.count, 6); for (const [i, end] of [.21, 2.29].entries()) {
const m = result.data.subarray(i * 28, i * 28 + 28), v = vOf(m), half = Math.hypot(m[0], m[2]) / 2; assert.ok(Math.abs(v - half - north) < 1e-4); assert.ok(Math.abs(v + half - end) < 1e-4); }
assert.deepEqual(result.data.subarray(56), data.subarray(84)); assert.deepEqual(result.spatial.subarray(10), bounds.subarray(15)); assert.deepEqual(result.spatial, Y.Visibility.prepare(result.data, cube));
const frame = fitted('v19-facade-frame', [row(4.977, 8.97, .075), row(3.53, 8.97, .075)]).result; assert.equal(frame.count, 1); assert.ok(Math.abs(vOf(frame.data) - 2.29) < 1e-4);
assert.equal(fitted('v19-facade-frame', unaffected).result, null); });
test('three castings are readable from the east, clear of surviving glass, and share one mesh', () => { const added = []; model.emit({ add(key, g, m, color, meta) { added.push({ key, g, m, color, meta }); } });
assert.equal(added.length, 1); const { g, m, meta } = added[0]; assert.equal(meta[1], 26); const byLevel = [[], [], []]; for (let j = 0; j < g.v.length; j += 8) {
const p = Y.M.apply(m, [...g.v.slice(j, j + 3), 1]), x = p[0] - 412.714, z = p[2] - 306.477, u = -c * x + s * z, v = s * x + c * z; assert.ok(u >= -.092 && u < .004); assert.ok(g.v.slice(j, j + 8).every(Number.isFinite));
byLevel[p[1] > 15 ? 0 : p[1] > 12 ? 1 : 2].push([v, p[1]]); }
for (const [i, group] of byLevel.entries()) { const vs = group.map(p => p[0]), ys = group.map(p => p[1]); const extent = [Math.min(...vs), Math.max(...vs), Math.min(...ys), Math.max(...ys)];
const end = [1.086, 3.206, 5.327][i], top = [18.15, 14.75, 11.35][i]; assert.ok(extent[0] > [-.97, .4, 2.5][i] && extent[1] < end); assert.ok(extent[2] > top - 2.3 && extent[3] < top - .6);
assert.ok(extent[1] - extent[0] > 1.48 && extent[3] - extent[2] > 1); }
for (let j = 0; j < g.v.length; j += 24) { const n = g.v.slice(j + 3, j + 6); assert.ok(Math.hypot(...n) > .99); if (Math.abs(n[2]) > .99) assert.ok(n[2] > .99); }
assert.ok(g.v.length / 24 < 900); }); }
// === science-two-east-passage ===
{ const scope = H.createContext(); H.loadScripts(scope, ['math', 'geometry', 'visibility', 'footprints', 'm2c1-runtime-core', 'm2c2-runtime-offline-east']); const Y = scope.YY, model = Y.ScienceTwoEastPassage, T = Y.CampusTerrain;
T.configure(H.readJSON('data/campus-relief.json')); const xyz = (u, y, v) => { const [x, z] = model.point(u, v); return [x, y, z]; }; const local = p => { const [u, v] = model.local(p[0], p[2]); return [u, p[1], v]; };
const row = (m, owner = 26) => { const r = new Float32Array(28); r.set(m); r[21] = owner; return r; }; const parts = new Map(); model.emit({ add(k, g, m, color, meta) { assert.equal(meta[1], 26); parts.set(k, g); } });
const triangles = g => Array.from({ length: g.v.length / 24 }, (_, i) => [0, 8, 16].map(k => Array.from(g.v.slice(i * 24 + k, i * 24 + k + 8))));
test('the paved passage meets the east path and opens west onto the south side of the existing main wall', () => { const street = H.readJSON('data/campus.json').features.find(f => f.properties.id === 'way/1182823482');
assert.deepEqual(Array.from(model.portal), street.geometry.coordinates.at(-1)); const floor = triangles(parts.get('science2-east-passage-floor')).flat(); assert.ok(floor.every(p => p[4] > .999)); for (const p of floor) {
const [u, , v] = local(p); if (u > 0 && u < model.depth - .001) continue; const offset = u < -.001 ? .12 : u < .001 ? .122 : Math.abs(u - model.depth) < .001 && v > 3 ? .023 : .02;
assert.ok(Math.abs(T.objectHeight(26, p[0], p[2]) + p[1] - T.height(p[0], p[2]) - offset) < .00001); }
const min = Math.min(...floor.map(p => p[1])), max = Math.max(...floor.map(p => p[1])); assert.ok(max - min > .075 && max - min < .09); const ring = model.floorRing.map(p => model.local(...p));
assert.ok(ring.some(([u, v]) => u < -.49 && v > 3)); assert.ok(ring.some(([u, v]) => u > 18.1 && v > 3)); assert.ok(ring.every(([u, v]) => u <= model.depth + .001 || v >= -.401));
assert.ok(triangles(parts.get('science2-east-passage-soffit')).flat().every(p => p[4] < -.999 && Math.abs(p[1] - model.floorY - model.height) < .0001)); const walls = triangles(parts.get('science2-east-passage-walls'));
for (const tri of walls) { const v = local(tri[0])[2]; assert.ok(tri.every(p => Math.abs(local(p)[2] - v) < .0001)); assert.ok(Math.abs(Math.abs(v) - model.halfWidth) < .0001); assert.ok(v * tri[0][5] < 0, 'lining faces the passage'); } });
test('cut both mouths of the stepped shell and keep the upper wall and south porch geometry', () => { const shell = new Y.Geo.Geometry(); const panel = (u, v0, v1) => shell.quad(xyz(u, 0, v0), xyz(u, 0, v1), xyz(u, 8, v1), xyz(u, 8, v0));
panel(0, -.97, 9.50); panel(model.depth, -.97, 9.50); const porch = new Y.Geo.Geometry().tri(xyz(3, 0, 9.5), xyz(4, 0, 9.5), xyz(4, 2, 9.5)); shell.v.push(...porch.v);
const r = row(Y.M.identity()), fit = model.fit('science2-continuous-step-body', r, Y.Visibility.prepare(r, shell), shell); assert.equal(fit.count, 1);
assert.deepEqual(Array.from(fit.geometry.v.slice(-24)), Array.from(new Float32Array(porch.v)));
const area = tris => tris.reduce((n, t) => { const [a, b, c] = t; return n + Math.abs((b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1])) / 2; }, 0); const ts = triangles(fit.geometry).slice(0, -1).map(t => t.map(local));
for (const u of [0, model.depth]) { const side = ts.filter(t => Math.abs(t[0][0] - u) < .002); const expected = 8 * (9.50 + .97) - (model.floorY + model.height + .035) * (model.halfWidth + .02 + .97);
assert.ok(Math.abs(area(side) - expected) < .001); } });
test('old main wing and protruding west window sill cannot span the passage; other owners keep their original instance', () => { const cube = Y.Geo.box(), yaw = Math.atan2(.048203398, .998837535);
const main = row(Y.M.transform(xyz(23.25, 11.25, -10.47), [43, 22.2, 19], yaw)); const unrelated = new Float32Array(main); unrelated[21] = 25;
const rr = new Float32Array([...main, ...unrelated]), fit = model.fit('v19-pale-tile-body', rr, Y.Visibility.prepare(rr, cube), cube); assert.deepEqual(Array.from(fit.data.slice(-28)), Array.from(unrelated));
for (let i = 0; i < fit.data.length - 28; i += 28) { const r = fit.data.slice(i, i + 28), q = local(r.slice(12, 15)); for (const p of [xyz(8, 1.7, -1.5), xyz(3.8, 1.1, -2.95), xyz(17.1, 2.8, -2.3)]) {
const t = Y.M.apply(Y.M.inverse(r), [...p, 1]); assert.ok(t.slice(0, 3).some(x => Math.abs(x) > .50001), 'uncut cube across walkway at ' + q.join(',')); } }
const sill = row(Y.M.transform(xyz(17.785, 1.04, 4.265), [10.23, .16, .49], yaw - Math.PI / 2)); const trim = model.fit('v19-window-sill', sill, Y.Visibility.prepare(sill, cube), cube); assert.ok(trim && trim.count > 0);
for (let i = 0; i < trim.data.length; i += 28) { const r = trim.data.slice(i, i + 28), vertices = triangles(cube).flat().map(p => local(Y.M.apply(r, [...p.slice(0, 3), 1])));
assert.ok(Math.min(...vertices.map(p => p[2])) >= model.halfWidth - .002); } }); }
// === science-two-east-walk ===
{ const env = H.createContext();
H.loadScripts(env, ['data', 'math', 'geometry', 'models', 'footprints', 'm2c1-bake-core', 'm2c1-bake-adapters', 'architecture-v30', 'landscape-v42', 'm2c1-runtime-core', 'm2c2-runtime-offline-east', 'walk-network']); H.loadAppSlice(env);
const Y = env.YY, T = Y.CampusTerrain, P = Y.ScienceTwoEastPassage; T.configure(H.readJSON('data/campus-relief.json')); const road = Y.CAMPUS.features.find(f => f.properties.id === 'way/1182823482');
const network = H.buildRawNetwork([{ points: road.geometry.coordinates, w: road.properties.width, source: road.properties.id }]); const entrance = (shops = false) => {
const bake = walkCentral.scienceTwoEastWalk(Y), obstacles = [], courts = new Map(); const add = (key, g, m, color, props) => { const row = new Float32Array(28); row.set(m); row.set(props, 20);
row[13] += T.objectHeight(row[21], row[12], row[14]); bake.collect(key, () => g, row, (id, tri) => { if (!courts.has(id)) courts.set(id, []); courts.get(id).push(...tri.flat()); }, (id, tri) => obstacles.push(...tri.flat())); };
P.emit({ add }); if (shops) { Y.ScienceTwoEastFacade.emit({ add }); Y.ScienceTwoEastForecourt.emit({ terrain: T, add(key, ...args) { if (key === 'science2-east-shop-planter') add(key, ...args); } }); }
const box = (key, u0, u1, v0, v1, y0, y1) => { const p = P.point((u0 + u1) / 2, (v0 + v1) / 2), yaw = Math.atan2(.048203398, .998837535);
add(key, Y.Geo.box(), Y.M.transform([p[0], (y0 + y1) / 2, p[1]], [u1 - u0, y1 - y0, v1 - v0], yaw), '', [0, 26, 0, 0]); }; box('v19-ground-plinth', 17.57, 44.874, -20.095, -.845, .15, .79);
box('v19-ac-body', 20.589, 21.609, -.79, -.310, 1.053, 1.713); const floors = []; floors.crossingEnd = 0; floors.courts = []; floors.obstacles = obstacles; floors.buildingPorches = bake.areas();
for (const [id, xyz] of courts) { const start = floors.length / 3; floors.push(...xyz); floors.courts.push([id, start, floors.length / 3]); }
return { floors, bake, courts }; }; const traverse = (w, points) => { w.position = points[0]; w.supportPoint = null; assert(w.allowed(w.position) && w.canStand(w.position), 'starting position'); for (let i = 1; i < points.length; i++) {
const a = points[i - 1], b = points[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .1); for (let j = 1; j <= n; j++) { const q = a.map((v, k) => v + (b[k] - v) * j / n); assert(w.tryStep(q), 'blocked at ' + q); } } };
test('the mapped road admits both walking directions and both mapped envelopes share the covered floor', () => { const { floors } = entrance(); T.registerDecks(floors);
const w = Y.WalkNetwork.createWalker(Y.CAMPUS, { network }), roadLine = network.edges[0].points; traverse(w, roadLine); traverse(w, [...roadLine].reverse());
const pathPts = [P.point(-1, 0), P.point(0, 0), P.point(8, 0), P.point(12, 1.9), P.point(17.5, 1.9), P.point(19, 2.2), P.point(21, 5)]; traverse(w, pathPts); traverse(w, [...pathPts].reverse()); const axis = u => P.point(u, -.0094 * u);
traverse(w, [axis(-1), axis(17.55), axis(20.25)]); assert(!w.canStand(axis(20.85)), 'the original low condenser blocks further straight walking'); traverse(w, [axis(20.25), P.point(20.3, .3), P.point(22, .3), P.point(24, 1)]);
assert(!w.allowed(P.point(22, -1.1)), 'south exterior plinth'); const middle = P.point(8, 0), floor = T.courtFloor(26, ...middle);
for (const v of [0, 1.9]) { const inside = P.point(18.149, v), outside = P.point(18.151, v); assert(Math.abs(w.surface(...inside) - w.surface(...outside)) < .002, 'west threshold meets the courtyard soil'); }
const east = P.point(-.499, 0); assert(Math.abs(T.courtFloor(26, ...east) - T.height(...east) - .12) < .002, 'east threshold meets the footway');
assert(floor > T.courtFloor(26, ...P.point(17, 0)), 'floor follows the slight fall towards the court'); assert.equal(T.courtFloor(25, ...middle), floor);
assert(!T.wallHits(...middle, floor + .23, floor + 1.68, .22), 'standing head clearance'); assert(T.wallHits(...middle, floor + 2.8, floor + 3.3, .14), 'soffit blocks the camera');
for (const side of [-1, 1]) { assert(T.wallHits(...P.point(8, side * 3.045), floor + .23, floor + 1.68, .22), 'side wall'); assert(!w.allowed(P.point(8, side * 3.55)), 'closed wing'); }
assert(!w.allowed(P.point(19, -2)), 'main building beyond the west opening'); });
test('the passage clearance stays closed with legacy packets', () => { T.registerDecks([]); const w = Y.WalkNetwork.createWalker(Y.CAMPUS, { network });
assert(w.allowed(P.point(-2, 0))); assert(!w.allowed(P.point(5, 0))); assert(!w.allowed(network.edges[0].points.at(-1))); });
test('the mapped guide ends on the threshold and retains its surveyed width and exterior grade', () => { const { bake, courts, floors } = entrance(); T.registerDecks(floors);
const points = courts.get(25), paving = Array.from({ length: points.length / 3 }, (_, i) => i); const edge = network.edges[0], mesh = Y.Geo.ribbon(edge.points, edge.w, .32);
for (let i = 0; i < mesh.v.length; i += 8) mesh.v[i + 1] += T.height(mesh.v[i], mesh.v[i + 2]); const guides = bake.guides(network, { points, courts: new Map([[25, paving]]) }, () => mesh.v);
const strip = guides[edge.id], levels = new Set(); let area = 0; for (let i = 0; i < strip.length; i += 9) { const [x, y, z, ax, ay, az, bx, by, bz] = strip.slice(i, i + 9); area += Math.abs((ax - x) * (bz - z) - (az - z) * (bx - x)) / 2;
const u = P.local((x + ax + bx) / 3, (z + az + bz) / 3)[0], entry = u > -.5; levels.add(entry);
if (entry) { const supported = T.courtFloor(26, (x + ax + bx) / 3, (z + az + bz) / 3); assert(Math.abs((y + ay + by) / 3 - supported) < 1e-5, 'guide stays on native threshold triangles'); } }
assert.equal(levels.size, 2); assert(Math.abs(area - edge.length * edge.w) < .002); });
test('the native shop plinth and northern return enclose the shops while their former footprint carries outdoor feet', () => { const { floors } = entrance(true); T.registerDecks(floors);
const w = Y.WalkNetwork.createWalker(Y.CAMPUS, { network }); for (const u of [-6, -3, -1.6]) { const p = [P.point(u, -43.8), P.point(u, -5.7)]; traverse(w, p); traverse(w, p.reverse()); }
for (const v of [-41, -31.2, -15, -5.9]) { traverse(w, [P.point(-9, v), P.point(-.36, v)]); assert(!w.allowed(P.point(-.16, v)), 'continuous base at ' + v); }
assert(!w.allowed(P.point(-3, -44.85)), 'retained north range'); const turn = P.point(-3, -44.575), datum = T.objectHeight(26, ...turn); assert(T.wallHits(...turn, datum + 1, datum + 1.9, .10), 'native north return');
const glass = P.point(.23, -28); assert(T.wallHits(...glass, datum + 1.3, datum + 1.6, .10), 'closed shop glazing'); for (const v of [-20.79, -27.73, -34.67]) { const stone = P.point(-1.09, v), soil = T.height(...stone);
assert(T.wallHits(...stone, soil + .23, soil + 1.68, .22), 'solid planter toe'); assert(!T.wallHits(...stone, soil + 1.5, soil + 1.7, .10), 'view above the stone'); }
traverse(w, [P.point(-1, -5.7), P.point(-1, 0), P.point(12, 0)]); }); }
// === science-two-observatory ===
{ const env = H.createContext(); H.loadScripts(env, ['math', 'geometry', 'visibility', 'm2c2-runtime-offline-east']); const Y = env.YY, parts = new Map();
Y.ScienceTwoObservatory.emit({ add(key, g, m, color, props) { parts.set(key.split('-').at(-1), { g, m, color, props }); } });
test('the observatory sits on the southwest courtyard wing, with a projecting lip above its windows', () => { const { m, g } = parts.get('masonry');
assert.ok(Math.abs(m[12] - 365.7) < .001 && Math.abs(m[14] - 288.6) < .001 && Math.abs(m[13] - 22.35) < .001); assert.equal(parts.size, 4); const lip = [];
for (let j = 0; j < g.v.length; j += 8) if (Math.hypot(g.v[j], g.v[j + 2]) > 4) lip.push(g.v[j + 1]); assert.ok(lip.length && Math.min(...lip) >= 2.45 && Math.max(...lip) <= 2.94); for (const { g: mg, props } of parts.values()) {
assert.equal(props[1], 26); assert.ok(mg.v.every(Number.isFinite)); for (let j = 0; j < mg.v.length; j += 24) { const points = [0, 8, 16].map(i => mg.v.slice(j + i, j + i + 3));
const face = Y.M.cross(Y.M.sub(points[1], points[0]), Y.M.sub(points[2], points[0])); assert.ok(Math.hypot(...face) > 1e-6); assert.ok(Y.M.dot(face, mg.v.slice(j + 3, j + 6)) > 0); } } });
test('the closed shutter spans the dome crown with two separate rails', () => { const shell = parts.get('shell').g.v, atCrown = [];
for (let j = 0; j < shell.length; j += 8) if (shell[j + 1] > 7.75 && Math.abs(shell[j + 2]) < .16) atCrown.push(shell[j]); assert.ok(atCrown.some(x => x > 1) && atCrown.some(x => x < -1)); const frame = parts.get('seams').g.v;
for (const side of [-1, 1]) { let count = 0; for (let i = 0; i < frame.length; i += 8) if (Math.abs(frame[i] - side * 1.02) < 1e-8 && frame[i + 1] > 6.5) count++; assert.ok(count > 24); } }); }
// === science-two-porch-guide ===
test('1510 retains both ends and follows the actual porch floor triangles, independently of 9026', () => { const compile = walkCentral.scienceTwoPorchGuide; const centre = 405.7, startZ = 316, endZ = 325;
const xyz = (x, z, y) => [centre + x, y, z], quad = (l, r, a, b, y) => [xyz(l, a, y), xyz(l, b, y), xyz(r, b, y), xyz(l, a, y), xyz(r, b, y), xyz(r, a, y)];
const old = quad(-.85, .85, startZ, endZ, 3.992).flatMap(p => [...p, 0, 1, 0, 0, 0]); const levels = [[316, 317, 4.105], [317, 317.35, 3.969], [317.35, 317.70, 3.833], [317.70, 321, 3.792]];
const deck = levels.flatMap(([a, b, y]) => quad(-1.2, 1.2, a, b, y)).flat(), walk = { points: deck, courts: new Map([[26, Array.from({ length: deck.length / 3 }, (_, i) => i)]]) };
const source = { id: 1510, source: 'way/1160812178', points: [[408.128, 358.752], [405.711, 316.382]] }; const porch = { cut: { cutPolygons: [[[404, 316], [407, 316], [407, 321], [404, 321]]] } };
const got = compile({ edges: [source, { id: 9026, source: 'arrival/26', points: source.points }] }, walk, () => old, porch); assert.deepEqual(Object.keys(got), ['1510']); const g = got[1510], extent = [Infinity, -Infinity]; let area = 0;
for (let i = 0; i < g.length; i += 9) { const a = g.slice(i, i + 3), b = g.slice(i + 3, i + 6), c = g.slice(i + 6, i + 9); const signed = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]); assert(signed > 0); area += signed / 2;
for (const p of [a, b, c]) { extent[0] = Math.min(extent[0], p[2]); extent[1] = Math.max(extent[1], p[2]); }
const middle = (a[2] + b[2] + c[2]) / 3, h = levels.find(([l, r]) => middle >= l && middle < r)?.[2] ?? 3.792; assert([a, b, c].every(p => Math.abs(p[1] - h) < 1e-8)); }
assert.equal(extent[0], startZ); assert.equal(extent[1], endZ); assert(Math.abs(area - 1.7 * (endZ - startZ)) < 1e-7); });
// === science-two-south-porch ===
{ const env = H.createContext(); H.loadScripts(env, ['math', 'geometry', 'visibility', 'm2c2-runtime-live-east']); const Y = env.YY, P = Y.ScienceTwoSouthPorch, parts = new Map();
P.emit({ add(k, g, m, color, props) { const group = parts.get(k) || []; group.push({ g, m, color, props }); parts.set(k, group); } }); const eps = (x, y) => Math.abs(x - y) < .00005;
test('three stone noses lead up to the retained glass threshold; the red square paving meets the first stone', () => { const part = parts.get('science2-south-treads')[0], levels = new Set(), v = part.g.v;
for (let i = 0; i < v.length; i += 24) if (v[i + 4] > .99) levels.add(Math.round(v[i + 1] * 1000)); assert.deepEqual([...levels], [465, 329, 193, 464]); assert(eps(part.m[12], P.point(0, 0)[0]));
const band = parts.get('site-walk-science2-brick-strip')[0]; assert.equal(band.props[0], 55); const p = P.point(0, .92), q = P.point(0, 1.14), pitch = .22; assert(eps(Math.hypot(q[0] - p[0], q[1] - p[1]), pitch));
const uv = new Set(); for (let i = 0; i < band.g.v.length; i += 8) uv.add(Math.round(band.g.v[i + 7] / .30)); assert.deepEqual([...uv].sort(), [0, 2]); assert.equal(P.courtPart('science2-south-treads', 26), 'deck'); });
test('a supported brick face continues beneath the first riser across its entire width', () => { const g = parts.get('site-walk-science2-brick-strip')[0].g;
const v = Float32Array.from(g.v), origin = P.point(0, 0), axis = P.point(0, 1), depths = []; for (let i = 0; i < v.length; i += 8) depths.push((v[i] - origin[0]) * (axis[0] - origin[0]) + (v[i + 2] - origin[1]) * (axis[1] - origin[1]));
for (let i = 0; i < depths.length; i += 6) { assert(Math.min(...depths.slice(i, i + 6)) < .9195); assert(Math.abs(Math.max(...depths.slice(i, i + 6)) - 1.14) < .00005); } });
test('the two brass rows belong to the rear pier faces and the four original leaves keep their transom', () => { const items = parts.get('science2-south-plaques'); assert.equal(items.length, 9);
const left = items.filter(p => p.m[12] < P.point(0, -1.694)[0]); assert.equal(left.length, 4); assert(items.every(p => p.props[1] === 26 && p.props[0] === 29)); const r = new Float32Array(28); r[5] = 2.54; r[13] = 1.50; r[21] = 26;
const top = r[13] + r[5] / 2; assert(P.fitFrame('science2-entry299-leaf-glass', r, 0)); assert(eps(r[13] + r[5] / 2, top)); assert(eps(r[5], 2.42)); assert(!P.fitFrame('science2-entry299-transom-glass', r, 0));
assert.equal(P.courtPart('science2-entry299-leaf-glass', 26), 'wall'); }); }
// === xuewu-east-court ===
{ const packet = process.env.PKU_DINING_WALK_PACKET || path.join(H.APP, 'assets/runtime-v46/scene/relief-walkways.json');
test('the dry Xuewu spray deck and its adjoining lawn are fully supported and reachable from the east gate', { skip: !fs.existsSync(packet) }, () => { const { Y, T } = H.loadWalkEnv();
T.registerDecks(JSON.parse(fs.readFileSync(packet, 'utf8'))); const areas = new Map(); Y.XuewuEastCourt.emit({ add(key, g, m, c, meta) {
assert.equal(meta[1], 128); assert.notEqual(meta[0], 4); assert.deepEqual(Array.from(m), Array.from(Y.M.identity())); let area = 0; const vertices = T.warp(key, g).v; for (let i = 0; i < vertices.length; i += 24) {
const [a, b, d] = [0, 8, 16].map(j => vertices.subarray(i + j, i + j + 3)), n = Y.M.cross(Y.M.sub(b, a), Y.M.sub(d, a)); const point = [0, 1, 2].map(k => (a[k] + b[k] + d[k]) / 3); area += n[1] / 2;
assert(n[1] > 0); assert(Math.abs(T.walkFloor(point[0], point[2]) - point[1]) < .001, key + ' must use graded walking triangles'); }
areas.set(key.replace('site-walk-xuewu128-east-', ''), area); } }); assert(Math.abs(areas.get('spray-deck') + areas.get('inserts') + areas.get('outlets') - 7.25 * 8.80) < .01);
const net = H.readJSON('assets/runtime-v46/scene/relief-effective.json').campus.network; const card = Y.XuewuEastCourt.approach(), w = Y.WalkNetwork.createWalker(Y.CAMPUS, { network: net });
assert(w.enterNearby(card.p)); assert(Math.hypot(...card.p.map((p, i) => p - w.position[i])) < .005); const visit = [-239.64267, 483.20451]; assert(w.enterNearby(visit));
for (const dest of [[-224.373, 483.244], [-221.2, 484.75], [-215.2, 485.5], [-207.2, 485.4], [-207.2, 479.8], [-215.3, 479.8], [-221.2, 484.75], [-224.373, 483.244], visit]) {
const dx = dest[0] - w.position[0], dz = dest[1] - w.position[1], l = Math.hypot(dx, dz), n = Math.ceil(l / .055); w.yaw = Math.atan2(dx, -dz);
for (let i = 0; i < n; i++) { const y = w.supportHeight(); w.move(1, 0, l / n / 2.1); assert(Math.abs(w.supportHeight() - y) < .12); }
assert(Math.hypot(w.position[0] - dest[0], w.position[1] - dest[1]) < .002); } }); }
// === xuewu-focus ===
{
test('Xuewu side windows and ring grilles preserve other east facade rows including panel joints', () => { const ctx = H.createContext();
H.loadScripts(ctx, ['data', 'math', 'geometry', 'models', 'footprints', 'm2c1-bake-adapters', 'architecture-v30', 'visibility', 'm2b-buildings-west-central', 'm2c1-runtime-site', 'm2c2-runtime-live-west']);
const Y = ctx.YY, key = '035-east-main-box', rows = [], cube = Y.Geo.box(), f = Y.CAMPUS.features.find(f => f.properties.pickId === 128);
const b = new Y.Builder({ add(k, g, m, color, meta, uv = [0, 0, 1, 1]) { if (k === key) rows.push(...m, ...Y.M.color(color), 1, ...meta, ...uv); } }); Y.Building035.render(b, f, () => {});
const src = new Float32Array(rows), withJoints = Y.DiningSouthFacades.fit(key, src, cube).data; for (const [base, offset] of [[src, 0], [withJoints, 25]]) { const fit = Y.XuewuFocus.fit(key, base, null, cube), unmodified = [];
for (let i = 0; i < base.length / 28; i++) { if (i === 91 + offset || i === 92 + offset || i >= 96 + offset && i <= 143 + offset) continue; unmodified.push(base.subarray(i * 28, i * 28 + 28)); }
const newRows = Array.from({ length: fit.count }, (_, i) => fit.data.subarray(i * 28, (i + 1) * 28)); assert.equal(fit.count, base.length / 28 - 42); let cursor = 0; for (const original of unmodified) {
const found = newRows.findIndex((r, i) => i >= cursor && Buffer.from(r.buffer, r.byteOffset, r.byteLength).equals(Buffer.from(original.buffer, original.byteOffset, original.byteLength)));
assert(found >= cursor, 'retained rows must keep order and Float32 bits'); cursor = found + 1; }
assert(newRows.every(r => r[21] === 128)); assert.equal(Y.XuewuFocus.fit(key, fit.data, null, cube), null); const wrongOwner = base.slice(); wrongOwner[21] = 46; assert.throws(() => Y.XuewuFocus.fit(key, wrongOwner, null, cube));
assert.equal(Y.XuewuFocus.fit('yiyuan46-pier-inlay-box', wrongOwner, null, cube), null); } }); const packet = process.env.PKU_DINING_WALK_PACKET || path.join(H.APP, 'assets/runtime-v46/scene/relief-walkways.json');
test('a walker clears the two inner Xuewu doorways and stops earlier at the central stone pier', { skip: !fs.existsSync(packet) }, () => { const { Y, T } = H.loadWalkEnv(['m2b-buildings-west-central']);
T.registerDecks(JSON.parse(fs.readFileSync(packet, 'utf8'))); const f = Y.CAMPUS.features.find(f => f.properties.pickId === 128), ring = Y.Footprints.polygons(f.geometry)[0][0];
const edge = ring.slice(1).map((v, j) => [ring[j], v]).find(([a, b]) => a[0] > -252 && b[0] > -252).sort((a, b) => b[1] - a[1]);
const [a, b] = edge, length = Math.hypot(b[0] - a[0], b[1] - a[1]), along = [(b[0] - a[0]) / length, (b[1] - a[1]) / length], normal = [-along[1], along[0]];
const mid = a.map((x, i) => (x + b[i]) / 2), point = (u, v) => mid.map((x, i) => x + u * along[i] + v * normal[i]); const graph = { nodes: [{}, {}], edges: [{ id: 0, a: 0, b: 1, points: [point(-7, 5), point(7, 5)], w: 2 }] };
const datum = T.objectHeight(128, ...mid), stops = [], faces = [], stride = .018, radius = .22; const draws = { add(key, g, m, color, meta) { const glass = key === '035-east-main-035-entrance-box' && meta[0] === 5;
if (!glass && key !== 'xuewu128-focus-door-pier') return; let outer = -Infinity, left = Infinity, right = -Infinity; for (let j = 0; j < g.v.length; j += 8) {
const [x, , z] = Y.M.apply(m, [g.v[j], g.v[j + 1], g.v[j + 2], 1]), dx = x - mid[0], dz = z - mid[1]; outer = Math.max(outer, dx * normal[0] + dz * normal[1]);
const u = dx * along[0] + dz * along[1]; left = Math.min(left, u); right = Math.max(right, u); }
faces.push({ glass, left, right, outer }); } }; Y.Building035.render(new Y.Builder(draws), f, () => {}); Y.XuewuFocus.emit(draws); for (const u of [-1.6, 0, 1.6]) { const walker = Y.WalkNetwork.createWalker(Y.CAMPUS, { network: graph });
const approach = v => { const to = point(u, v), dx = to[0] - walker.position[0], dz = to[1] - walker.position[1], d = Math.hypot(dx, dz), n = Math.ceil(d / stride);
walker.yaw = Math.atan2(dx, -dz); for (let j = 0; j < n; j++) walker.move(1, 0, d / n / 2.1); }; assert(walker.enterNearby(point(u, 5))); approach(.75); assert(Math.abs(walker.supportHeight() - datum - .20) < .002);
approach(-.85); stops.push(normal.reduce((s, n, i) => s + n * (walker.position[i] - mid[i]), 0)); const face = faces.filter(f => u >= f.left && u <= f.right).sort((a, b) => b.outer - a.outer)[0];
assert(face && face.glass === (u !== 0), 'two glass doorways flank the central stone pier'); const clearance = stops.at(-1) - face.outer;
assert(clearance >= radius - .001 && clearance <= radius + stride + .001, 'body stops one radius from the visible face'); for (const y of [.6, 1.1, 1.5]) {
assert(T.wallHits(...point(u, face.outer + .01), datum + y - .02, datum + y + .02, .02)); assert(!T.wallHits(...point(u, face.outer + .04), datum + y - .02, datum + y + .02, .02)); }
approach(5); const dest = point(u, 5); assert(Math.hypot(walker.position[0] - dest[0], walker.position[1] - dest[1]) < .001); }
assert(Math.abs(stops[0] - stops[2]) < stride, 'both doors lie in the same recessed plane'); const stone = faces.find(f => !f.glass && f.left < 0 && f.right > 0), glass = faces.find(f => f.glass);
const projection = stone.outer - glass.outer; assert(projection > .35, 'the central pier projects in front of the doors'); assert(stops[1] - Math.max(stops[0], stops[2]) >= projection - stride - .001); }); }
// === xueyi-east-flowers ===
test('Xueyi alliums and feather grass occupy the island clear of all four paved approaches', () => { const ctx = H.createContext(); H.loadScripts(ctx, ['data', 'math', 'geometry', 'footprints', 'visibility', 'm2c2-runtime-offline-east']);
const Y = ctx.YY; const groups = new Map();
Y.XueyiEastFlowers.emit({ add(key, g, m, color, material) { if (!groups.has(key)) groups.set(key, { g, rows: [] }); const out = groups.get(key); assert.equal(out.g, g); out.rows.push({ m, color, material }); } });
const heads = groups.get('xueyi-east-flower-heads').rows, stems = groups.get('xueyi-east-flower-stems').rows; assert.equal(groups.size, 3); assert(heads.length >= 18 && heads.length < 50);
assert(groups.get('xueyi-east-flower-grass').rows.length > heads.length); assert.deepEqual(heads.map(r => r.m), stems.map(r => r.m)); const roads = Y.CAMPUS.features.filter(f => [76, 499, 623, 659, 660].includes(f.properties.pickId));
for (const { rows, g } of groups.values()) for (const { m, material } of rows) { assert.equal(material[0], 3); assert.equal(material[1], 179); for (let j = 0; j < g.v.length; j += 8) {
const p = Y.M.apply(m, [g.v[j], g.v[j + 1], g.v[j + 2], 1]); for (const f of roads) { const line = f.geometry.coordinates; for (let i = 1; i < line.length; i++) {
const a = line[i - 1], b = line[i]; if (p[2] < Math.min(a[1], b[1]) - 8 || p[2] > Math.max(a[1], b[1]) + 8) continue; assert(Y.Footprints.distSegment([p[0], p[2]], a, b) > f.properties.width / 2 + .25); } } } } });
// === xueyi-south-steps-walk ===
{ const packet = process.env.PKU_DINING_WALK_PACKET || path.join(H.APP, 'assets/runtime-v46/scene/relief-walkways.json');
test('Xueyi south steps carry the visitor up and back, with level-dependent side access', { skip: !fs.existsSync(packet) }, () => { const { Y, T } = H.loadWalkEnv(['m2b-buildings-east-south']);
T.registerDecks(JSON.parse(fs.readFileSync(packet, 'utf8'))); const B = Y.Building053, point = (x, z) => B.world(B.W / 2 + x, B.D - B.I + z), datum = T.objectHeight(179, ...point(0, .87));
const graph = { nodes: [{}, {}], edges: [{ id: 0, a: 0, b: 1, points: [point(-5, 4.1), point(5, 4.1)], w: 2 }] };
const start = (x, z) => { const w = Y.WalkNetwork.createWalker(Y.CAMPUS, { network: graph }); const p = point(x, z); assert(w.enterNearby(p)); assert(Math.hypot(w.position[0] - p[0], w.position[1] - p[1]) < .001); return w; };
const walk = (w, to) => { const a = w.position, dx = to[0] - a[0], dz = to[1] - a[1], length = Math.hypot(dx, dz), n = Math.ceil(length / .05); const heights = [w.supportHeight()]; w.yaw = Math.atan2(dx, -dz);
for (let i = 0; i < n; i++) { w.move(1, 0, length / n / 2.1); heights.push(w.supportHeight()); }
return { heights, gap: Math.hypot(w.position[0] - to[0], w.position[1] - to[1]) }; }; const w = start(0, 4.03), up = walk(w, point(0, .87)), down = walk(w, point(0, 4.03)); assert(up.gap < .001 && down.gap < .001);
for (let i = 0; i < 5; i++) { const expected = datum + .17 * (5 - i); assert(Math.abs(T.walkFloor(...point(0, 1.91 + i * .33)) - expected) < .001); for (const leg of [up, down]) assert(leg.heights.some(y => Math.abs(y - expected) < .001));
}
assert(Math.abs(T.walkFloor(...point(0, .87)) - datum - .85) < .001); const low = walk(start(3.3, 3.23), point(4.55, 3.23)); assert(low.gap < .001 && low.heights.at(-1) < datum + .17);
const highVisitor = start(3.2, 4.03); assert(walk(highVisitor, point(3.2, .87)).gap < .001); const high = walk(highVisitor, point(4.6, .87)); assert(high.gap > .5 && high.heights.every(y => Math.abs(y - datum - .85) < .001));
const outside = start(4.4, 4.03); assert(walk(outside, point(4.4, .87)).gap < .001); const side = walk(outside, point(3.0, .87)); assert(side.gap > .5 && side.heights.every(y => y < datum + .17)); }); }
