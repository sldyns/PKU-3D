'use strict';
const { test, assert, fs, path, vm, crypto, zlib, ...H } = require('./helpers/vm-harness.cjs');
// --- honghu-floor ---
{ const c = H.createContext(); H.loadScripts(c, ['data', 'math', 'geometry', 'footprints', 'm2c1-runtime-site', 'm2c1-runtime-core']); const Y = c.YY, F = Y.HonghuFloor, point = Y.HonghuMarker.point;
test('Indexed and expanded hill triangles give the same native support, including edges and overlapping faces', () => { const ramp = (x, z) => .38 * (x + 300) - .19 * (z + 317) + 1;
const points = [[-300, -317], [-296, -317], [-300, -313], [-296, -313]], indices = [0, 1, 2, 1, 3, 2]; const vertex = (id, dy = 0) => { const [x, z] = points[id]; return [x, ramp(x, z) + dy, z, 0, 1, 0, 0, 0]; };
const verts = points.flatMap((_, i) => vertex(i)), expanded = indices.flatMap(i => vertex(i)), overlap = indices.slice(0, 3).flatMap(i => vertex(i, .2)); for (const sample of [F.sampler(verts, indices), F.sampler(expanded)]) {
for (const [x, z] of [...points, [-298, -315], [-296.1, -313.2]]) assert(Math.abs(sample(x, z) - ramp(x, z)) < 1e-8); assert.equal(sample(-300.2, -315), null); assert.equal(sample(-298, -312.99), null); }
assert(Math.abs(F.sampler(expanded.concat(overlap))(-299, -316) - ramp(-299, -316) - .2) < 1e-8); });
test('The photographed leaf patch receives soil while the wider hill keeps its original corners', () => { for (const p of [[-297.90, -314.28], [-297.44, -313.96]]) assert(F.cover(...p) > .70);
for (const p of [point(0, 3), point(9, -1.4), point(-4, -1.1), point(2, -5)]) assert.equal(F.cover(...p), 0); const p = point(.65, -1.5), v = new c.Float32Array([p[0], 2, p[1], 0, 1, 0, 8, 9, -79, 2, -160, 0, 1, 0, 8, 9]);
const draw = Y.CampusTerrain.metricDrawMesh({ v }, F.hillKey).v; for (let i = 0; i < v.length; i++) if (i % 8 < 6) assert.equal(draw[i], v[i]); assert(Math.abs(draw[6] - .65) < .00005); assert(Math.abs(draw[7] + 129.5) < .00005);
assert.equal(draw[14], 0); assert.equal(draw[15], 0); });
test('Leaf fall follows the slope on both axes and shrubs leave a continuous open stair', () => { const floor = (x, z) => .24 * (x + 300) - .43 * (z + 316), parts = [];
const clusters = [0, 1, 2].map(i => ({ wood: {}, leaves: {}, litter: { id: i } })); F.emit({ add: (key, g, m, ...rest) => parts.push({ key, g, m, rest }) }, clusters, {}, floor);
assert(parts.some(p => p.key === 'honghu-autumn-leaf-fall' && p.g.plantSeasons === 4)); assert(parts.some(p => p.key.startsWith('site-island-litter-'))); const start = point(0), right = point(0, 1); for (const { key, m, rest } of parts) {
const x = m[12], z = m[14], r = (x - start[0]) * (right[0] - start[0]) + (z - start[1]) * (right[1] - start[1]); assert.equal(rest[1][1], 390); assert(Math.abs(r) > .96); if (key.includes('litter') || key.includes('fall')) {
assert(Math.abs(m[13] - floor(x, z) - .004) < .00003); assert(Math.abs(m[1] - (.24 * m[0] - .43 * m[2])) < 1e-5); assert(Math.abs(m[9] - (.24 * m[8] - .43 * m[10])) < 1e-5); } }
const missing = []; F.emit({ add: key => missing.push(key) }, clusters, {}, () => null); assert.deepEqual(missing, []); }); }
// --- honghu-marker ---
{ const env = H.createContext(); H.loadScripts(env, ['data', 'math', 'geometry', 'models', 'footprints', 'architecture-v30', 'landscape-v42', 'm2c1-runtime-site']); const Y = env.YY, MK = Y.HonghuMarker, parts = new Map();
MK.emit({ add: (name, mesh, matrix, color, p) => parts.set(name, { v: mesh.v, matrix, p }) }); const triangles = part => { const out = [];
for (let i = 0; i < part.v.length; i += 24) out.push([0, 8, 16].map(j => part.v.slice(i + j, i + j + 3))); return out; };
test('The photographed south-facing inscription stays on the stone and the stone clears the south stair', () => { const stone = parts.get('honghu-marker-stone'), ink = parts.get('honghu-marker-inscription');
assert.deepEqual(Array.from(ink.matrix), Array.from(stone.matrix)); const ring = MK.footprint(), inside = p => Y.Footprints.inside(p, ring); assert(inside(MK.point(.69, -1.09)));
for (const step of MK.steps()) for (const x of [-.67, -.3, 0, .3, .63]) assert(!inside(MK.point((step.start + step.end) / 2, x))); const face = triangles(stone).filter(t => Y.M.cross(Y.M.sub(t[1], t[0]), Y.M.sub(t[2], t[0]))[2] > 0);
const cut = face.flat().filter(([x, y]) => y >= 0 && y < .85 && x > -.22 && x < .20); assert(cut.some(([, y, z]) => .166 - .036 * y - z > .019), 'chipped lower face is recessed'); for (const [a, b, c] of triangles(ink)) {
assert(Y.M.cross(Y.M.sub(b, a), Y.M.sub(c, a))[2] > 0); const centre = a.map((v, i) => (v + b[i] + c[i]) / 3); const depths = face.flatMap(([p, q, r]) => {
const ax = q[0] - p[0], ay = q[1] - p[1], bx = r[0] - p[0], by = r[1] - p[1], det = ax * by - ay * bx; if (Math.abs(det) < 1e-12) return [];
const x = centre[0] - p[0], y = centre[1] - p[1], u = (x * by - y * bx) / det, v = (ax * y - ay * x) / det; return u >= 0 && v >= 0 && u + v <= 1 ? [p[2] + u * (q[2] - p[2]) + v * (r[2] - p[2])] : []; });
const gap = centre[2] - Math.max(...depths); assert(gap > .001 && gap < .002, 'paint must follow the visible front face'); }
assert(ink.p[1] === 390 && stone.p[1] === 390); });
test('The lower seven stone treads have uphill landings with continuous centre and side clearance', () => { const mesh = parts.get('honghu-south-stone-treads'), steps = MK.steps();
const vertices = triangles(mesh).flat().map(([x, , z]) => MK.point(-z, x)), xs = vertices.map(p => p[0]), zs = vertices.map(p => p[1]);
assert.deepEqual(Array.from(MK.stepBounds), [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)]); const tops = triangles(mesh).filter(([a, b, c]) => Y.M.norm(Y.M.cross(Y.M.sub(b, a), Y.M.sub(c, a)))[1] > .999);
assert.equal(steps.length, 7); assert.equal(mesh.p[1], 390); for (const [i, step] of steps.entries()) { const faces = tops.filter(t => t.every(([x, y]) => Math.abs(y - step.height - .018 * x) < 1e-6));
assert.equal(faces.length, [12, 10, 11, 6, 6, 6, 6][i]); for (const x of [-.46, 0, .46]) for (const f of [.1, .5, .9]) { const q = [x, -(step.start + (step.end - step.start) * f)];
assert(faces.some(t => { const r = t.map(p => [p[0], p[2]]); return Y.Footprints.insideRing(q, r.concat([r[0]])); })); }
if (i) { assert.equal(step.start, steps[i - 1].end); assert(step.height - steps[i - 1].height < .25); } } });
test('the near treads have individual arrises and the third toe has a sheltered break over two small stones', () => { const mesh = parts.get('honghu-south-stone-treads'), steps = MK.steps(), t = triangles(mesh);
const ids = t.map((_, i) => mesh.v[i * 24 + 7]); for (let i = 0; i < t.length; i++) { const start = i * 24, tag = ids[i]; assert([0, 1, 2].includes(tag));
for (const j of [0, 8, 16]) { assert.equal(mesh.v[start + j + 6], -11); assert.equal(mesh.v[start + j + 7], tag); }
assert(Math.hypot(...Y.M.cross(Y.M.sub(t[i][1], t[i][0]), Y.M.sub(t[i][2], t[i][0]))) > 1e-10); }
const fronts = steps.slice(0, 3).map(step => { const pts = t.flat().filter(([x, y, z]) => Math.abs(y - step.height - .018 * x) < 1e-8 && -z - step.start < .12); return pts.filter(([x]) => x > -.50 && x < .50).map(p => -p[2] - step.start);
}); for (const [i, z] of fronts.entries()) assert(Math.max(...z) - Math.min(...z) > (i === 1 ? .004 : .010), 'the second nose is squarer than its neighbours');
const pockets = t.filter((v, i) => ids[i] === 1 && v.every(([x, y, z]) => x < -.25 && -z > 1.50 && y > steps[1].height - .02));
assert(pockets.some(([a, b, c]) => Y.M.norm(Y.M.cross(Y.M.sub(b, a), Y.M.sub(c, a)))[1] < -.25), 'fracture should turn downward under the left toe'); const seams = t.filter((v, i) => ids[i] === 2).flat();
for (const [x, y] of seams) assert(y - steps[1].height - .018 * x < .013, 'dark seam stays within thirteen millimetres of its bed');
const low = t.filter(v => v.every(([x, y, z]) => -z > 1.44 && -z < 1.54 && y < steps[1].height + .064 && x < .05)).flat();
for (const [min, max] of [[-.52, -.43], [-.38, .04]]) assert(low.some(([x, y]) => x > min && x < max && y - steps[1].height - .018 * x > .02)); }); }
// --- honghu-office-front ---
{ const env = H.createContext(); H.loadScripts(env, ['data', 'math', 'geometry', 'm2c1-runtime-landmarks']); const Y = env.YY, feature = Y.CAMPUS.features.find(f => f.properties.pickId === 337), ring = feature.geometry.coordinates[0];
const groups = new Map(); const builder = { geo() { return 'box'; }, local(x, y, z, yaw, draw) { this.frame = [x, z, yaw]; draw(); },
mesh(key, _g, x, y, z, w, h, d, colour) { if (!groups.has(key)) groups.set(key, []); groups.get(key).push({ frame: this.frame, x, y, z, w, h, d, colour }); } }; Y.HonghuOfficeFront.emit(builder, feature);
const boxes = (wing, leaves = false) => groups.get('105-east-' + wing + '-observed' + (leaves ? '-105-closed-red-leaves' : '') + '-box'); const near = (a, b) => Math.abs(a - b) < 1e-6;
test('the east doorway has its own bay south of five shuttered window pairs', () => { assert.equal(groups.size, 4); const main = boxes('main'), door = main.find(r => r.colour === '#453b34');
const span = Math.hypot(ring[4][0] - ring[3][0], ring[4][1] - ring[3][1]); assert.ok(near(door.x, span / 12)); const upper = main.find(r => r.colour === '#59403b'); assert.ok(near(upper.x, door.x) && upper.y > 4);
assert.ok(door.z + door.d / 2 < 0 && door.w > 3.5); assert.deepEqual(door.frame.slice(0, 2), [ring[4][0], ring[4][1]]); for (const u of [false, true]) { const panels = boxes('main', true).filter(r => (r.y > 4) === u);
assert.equal(panels.length, 10); for (let i = 0; i < 5; i++) assert.ok(near((panels[i * 2].x + panels[i * 2 + 1].x) / 2, (i + 1.5) * span / 6)); }
for (const w of main.filter(r => ['#a5a69d', '#e4e2d8'].includes(r.colour))) { assert.equal(Math.abs(w.x - door.x) < (w.w + door.w) / 2 - 1e-6 && Math.abs(w.y - door.y) < (w.h + door.h) / 2 - 1e-6, false); } });
test('the stone base meets the sills and both floors have a narrow centre window on the projecting wing', () => { for (const wing of ['main', 'transverse']) { const base = boxes(wing).filter(r => r.colour === '#a5a69d');
assert.ok(near(Math.max(...base.map(r => r.y + r.h / 2)), 1.10)); }
const all = boxes('transverse', true); for (const upper of [false, true]) { const panels = all.filter(r => (r.y > 4) === upper); assert.equal(panels.length, 6); assert.ok(near(panels[0].w, panels[5].w));
const ratio = (panels[2].w + .06) / (panels[0].w + .06); assert.ok(ratio > .6 && ratio < .7); } });
test('the 5.927 m return retains both windows and joins the grey wall bases at their common sill', () => { const { returnKey, fitReturnWall } = Y.HonghuOfficeFront; assert.equal(returnKey, '105-face-4-fitted-box');
assert.ok(Math.abs(Math.hypot(ring[4][0] - ring[5][0], ring[4][1] - ring[5][1]) - 5.927) < .001); Y.Architecture30 = { render() {} }; H.loadScripts(env, ['models', 'footprints', 'architecture-v30', 'm2b-buildings-east-south']);
const rows = []; const engine = { add(key, _g, m, c, meta, uv = [0, 0, 1, 1]) { if (key === returnKey) rows.push(...m, ...Y.M.color(c), 1, ...meta, ...uv); } };
const b = Object.assign(Object.create(Y.Builder.prototype), { e: engine, cache: {}, origin: [0, 0, 0], rotation: 0, id: 337, anim: 0 }); Y.Building105.render(b, feature);
const source = new Float32Array(rows), snapshot = source.slice(), out = fitReturnWall(source, feature); assert.equal(source.length, 37 * 28); assert.equal(out.length, 36 * 28);
const grey = Float32Array.from(Y.M.color('#a5a69d')), expected = []; for (let i = 0; i < source.length; i += 28) { const row = source.slice(i, i + 28); if (i === 35 * 28) { assert.ok(near(row[13], .5) && near(row[5], .085)); continue; }
if (i === 0 || i === 28) { assert.ok(near(row[13] + row[5] / 2, i === 0 ? .5 : 1.10)); row.set(grey, 16); }
expected.push(...row); }
assert.deepEqual(Buffer.from(out.buffer, out.byteOffset, out.byteLength), Buffer.from(new Float32Array(expected).buffer)); assert.deepEqual(source, snapshot); assert.equal(fitReturnWall(out, feature), out); }); }
// --- honghu-road-edge ---
{ const env = H.createContext(); H.loadScripts(env, ['data', 'math', 'geometry', 'models', 'footprints', 'm2c1-bake-adapters', 'architecture-v30', 'landscape-v42', 'm2c1-runtime-core', 'walk-network']); H.loadAppSlice(env);
const Y = env.YY, T = Y.CampusTerrain; T.configure(H.readJSON('data/campus-relief.json')); const edges = [[[-302.10636, -310.10304], [-296.62693, -306.21098], 1], [[-300.24764, -313.64496], [-293.37707, -308.54302], -1]];
const pt = ([a, b, sign], along, offset) => { const x = b[0] - a[0], z = b[1] - a[1], len = Math.hypot(x, z); return [a[0] + along * x - offset * sign * z / len, a[1] + along * z + offset * sign * x / len]; }; const routes = () => {
const paths = []; for (const edge of edges) { for (const s of [.42, .56, .72]) paths.push([pt(edge, s, -.21), pt(edge, s, .21), edge]); for (const t of [-.025, .025]) paths.push([pt(edge, .4, t), pt(edge, .75, t), edge]); }
return paths; }; const checkWalker = w => { for (const [p, q, edge] of routes()) { for (const [from, to] of [[p, q], [q, p]]) { assert(w.enterNearby(from)); assert(Math.hypot(w.position[0] - from[0], w.position[1] - from[1]) < .001);
const dx = to[0] - from[0], dz = to[1] - from[1], distance = Math.hypot(dx, dz), n = Math.ceil(distance / .021); w.yaw = Math.atan2(dx, -dz); for (let i = 0; i <= n; i++) { if (i) w.move(1, 0, distance / n / 2.1);
const [x, z] = w.position, [a, b, sign] = edge; const side = sign * ((b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0])) / Math.hypot(b[0] - a[0], b[1] - a[1]); if (Math.abs(side) > .0001) {
const expected = T.height(x, z) + (side > 0 ? .02 : .12); assert(Math.abs(w.supportHeight() - expected) < .001, `wrong road support at ${x},${z}`); } }
assert(Math.hypot(w.position[0] - to[0], w.position[1] - to[1]) < .001); } } }; const graph = { nodes: [{}, {}], edges: [{ id: 0, a: 0, b: 1, points: [[-300, -312], [-295, -308]], w: 4 }] };
test('the Red Lake Road bends end at the drawn edging on both sides in procedural and cooked walks', () => { checkWalker(Y.WalkNetwork.createWalker(Y.CAMPUS, { network: graph }));
const packet = 'assets/runtime-v46/scene/relief-walkways.json'; if (fs.existsSync(path.join(H.APP, packet))) { T.registerDecks(H.readJSON(packet)); checkWalker(Y.WalkNetwork.createWalker(Y.CAMPUS, { network: graph })); } });
test('the western garden bend and its route guide sit on the pavilion mound datum', () => { const way = Y.CAMPUS.features.find(f => f.properties.id === 'way/1100821748');
const [a, b, c] = way.geometry.coordinates, datum = T.objectHeight(390, -296.3645, -330.4495); for (const [key, points, width, offset] of [['footpaths-pond-ground-cut-6', [a, b, c], way.properties.width, .12],
['route-1072', [a, b], 1.8, .32], ['route-1073', [b, c], 1.8, .32]]) { const pathMesh = Y.Landscape42.warp(Y.Geo.ribbon(points, width, offset)); const fitted = T.warp(key, pathMesh).v; let count = 0;
for (let i = 0; i < fitted.length; i += 8) { const x = fitted[i], z = fitted[i + 2]; if (Math.hypot(x - b[0], z - Math.max(b[1], Math.min(b[1] + 8, z))) > 2.4 || T.height(x, z) > datum - .035) continue;
const expected = Y.Landscape42.elevation(x, z) + datum + offset; assert(Math.abs(fitted[i + 1] - expected) < .011); count++; }
assert(count > 8, key); } }); }
// --- honghu-south-steps-walk ---
{ const packet = 'assets/runtime-v46/scene/relief-walkways.json', present = fs.existsSync(path.join(H.APP, packet)); const env = H.createContext();
H.loadScripts(env, ['data', 'math', 'geometry', 'models', 'footprints', 'm2c1-bake-adapters', 'architecture-v30', 'landscape-v42', 'm2c1-runtime-core', 'm2c1-runtime-site', 'walk-network']); H.loadAppSlice(env);
const Y = env.YY, MK = Y.HonghuMarker, T = Y.CampusTerrain, P = MK.point; T.configure(H.readJSON('data/campus-relief.json')); if (present) T.registerDecks(H.readJSON(packet));
const graph = { nodes: [{}, {}], edges: [{ id: 0, a: 0, b: 1, points: [P(-1.4, -2), P(-1.4, 2)], w: 2 }] };
const start = p => { const w = Y.WalkNetwork.createWalker(Y.CAMPUS, { network: graph }); assert(w.enterNearby(p)); assert(Math.hypot(w.position[0] - p[0], w.position[1] - p[1]) < .001); return w; }; const walk = (w, to) => {
const p = w.position, dx = to[0] - p[0], dz = to[1] - p[1], d = Math.hypot(dx, dz), n = Math.ceil(d / .024); w.yaw = Math.atan2(dx, -dz); const visited = [];
for (let i = 0; i < n; i++) { const before = w.supportHeight(); w.move(1, 0, d / n / 2.1); const h = w.supportHeight(); assert(h - before <= .26001 && before - h <= .32001); visited.push(h); }
return { gap: Math.hypot(to[0] - w.position[0], to[1] - w.position[1]), visited }; };
test('the seven south treads join the hill in both directions, including beside both stone edges', { skip: !present }, () => { const steps = MK.steps(), datum = T.objectHeight(390, ...P(0)); assert.equal(steps.length, 7);
for (const side of [-.5, 0, .5]) { const a = P(-1.15, side), b = P(5, side), w = start(a); const up = walk(w, b), down = walk(w, a); assert(up.gap < .001 && down.gap < .001); for (const step of steps) {
const p = P((step.start + step.end) / 2, side), height = datum + step.height + .018 * side; assert(Math.abs(T.walkFloor(...p) - height) < .0001); for (const leg of [up, down]) assert(leg.visited.some(y => Math.abs(y - height) < .0002)); } }
});
test('the high outer stone edge rejects an oversize sideways step while the lower edge admits it', { skip: !present }, () => { const a = P(2.20, -.71), b = P(2.20, -.58), w = start(a); assert(w.allowed(a) && w.allowed(b));
const rise = w.surface(...b) - w.surface(...a); assert(rise > .32 && rise < .36); assert.equal(w.tryStep(b), false); assert(Math.hypot(w.position[0] - a[0], w.position[1] - a[1]) < .001); assert.equal(start(b).tryStep(a), false);
const lower = [P(2.59, .05), P(2.59, 3.35)], across = [P(3.15, -1.65), P(3.15, 1.65)]; const lowRise = w.surface(...P(2.59, .58)) - w.surface(...P(2.59, .71)); assert(lowRise > .10 && lowRise < .15);
for (const [near, far] of [lower, across]) { assert(walk(start(near), far).gap < .001); assert(walk(start(far), near).gap < .001); } });
test('the stone bearing the lake name stops a visitor from both sides', { skip: !present }, () => { const marker = MK.footprint(), angle = -Math.PI / 12; for (const sign of [-1, 1]) {
const along = sign * 1.8 * Math.cos(angle), across = sign * 1.8 * Math.sin(angle); const w = start(P(.69 - along, -1.09 - across)), end = walk(w, P(.69 + along, -1.09 + across));
assert(end.gap > 1.95 && end.gap < 2.6); assert(!Y.Footprints.inside(w.position, marker)); } });
test('the two former starting points overlap the measured lower trunk and the visitor chooses clear ground', { skip: !present }, () => { const w = Y.WalkNetwork.createWalker(Y.CAMPUS, { network: graph });
for (const p of [P(2.24, -.71), P(2.49, -1.09)]) { const feet = w.surface(...p); assert(T.wallHits(...p, feet + .23, feet + 1.68, .22)); assert(!Y.Footprints.inside(p, MK.footprint()));
assert(w.enterNearby(p)); assert(Math.hypot(w.position[0] - p[0], w.position[1] - p[1]) > .001); } }); }
// --- honghu-west-rail ---
{ const env = H.createContext(); H.loadScripts(env, ['data', 'math', 'geometry', 'visibility', 'models', 'footprints', 'm2c1-bake-adapters', 'architecture-v30', 'landscape-v42', 'm2c1-runtime-core', 'walk-network', 'm2c1-runtime-site']);
const Y = env.YY, T = Y.CampusTerrain, groups = new Map(); T.configure(H.readJSON('data/campus-relief.json')); Y.HonghuWestRail.emit({ terrain: T, add(key, geom, m, c, meta) {
const group = groups.get(key) || { geom, rows: [] }; assert.equal(group.geom, geom); group.rows.push(...m, ...Y.M.color(c), 1, ...meta, 0, 0, 1, 1); groups.set(key, group); } }); const walls = []; for (const [key, group] of groups) {
const rows = cFloat32(env, group.rows), g = group.geom; group.fitted = T.isSurface(key) ? T.warp(key, g) : g; T.place(key, rows, Y.Visibility.prepare(rows, group.fitted), group.fitted, group.fitted !== g, []);
group.pos = Array.from({ length: rows.length / 28 }, (_, i) => rows.subarray(i * 28, i * 28 + 16)); Y.HonghuWestRail.collect(key, () => g, rows, Y, assert.fail, (id, triangle) => { assert.equal(id, 337); walls.push(...triangle.flat()); });
}
function cFloat32(c, arr) { return c.Float32Array.from(arr); }
const rails = groups.get('honghu-west-frontage-bars'), posts = groups.get('honghu-west-frontage-posts'); const edge = groups.get('site-walk-honghu-frontage-edge').fitted, at = (m, x, y, z) => Y.M.apply(m, [x, y, z, 1]);
const floorOnStrip = (x, z) => { const v = edge.v; for (let i = 0; i < v.length; i += 24) { const ax = v[i], az = v[i + 2], dx = x - ax, dz = z - az, bx = v[i + 8] - ax, bz = v[i + 10] - az, cx = v[i + 16] - ax, cz = v[i + 18] - az;
const det = bx * cz - bz * cx; if (Math.abs(det) < 1e-8) continue; const u = (dx * cz - dz * cx) / det, w = (bx * dz - bz * dx) / det;
if (Math.min(u, w, 1 - u - w) >= -1e-5) return v[i + 1] + u * (v[i + 9] - v[i + 1]) + w * (v[i + 17] - v[i + 1]); }
return null; }; const packet = path.join(H.APP, 'assets/runtime-v46/scene/relief-walkways.json');
test('every rail span meets consecutive posts, and the short widening follows the original paving grade', () => {
assert.equal(rails.pos.length, 32); assert.equal(posts.pos.length, rails.pos.length + 1); assert.equal(walls.length, 32 * 4 * 9); let lowest = Infinity, highest = -Infinity; for (const [i, m] of posts.pos.entries()) {
const p = at(m, 0, -.5, 0), floor = T.height(p[0], p[2]) + .12; lowest = Math.min(lowest, floor); highest = Math.max(highest, floor); assert(Math.abs(p[1] + .055 - floor) < .0002);
for (const [rail, x] of [[rails.pos[i - 1], .5], [rails.pos[i], -.5]]) { if (!rail) continue; const a = at(rail, x, 0, 0); assert(Math.hypot(a[0] - p[0], a[2] - p[2], a[1] - floor) < .0002); } }
assert(highest - lowest > .10); assert(Math.abs(floorOnStrip(-293.30, -385.50) - T.height(-293.30, -385.50) - .12) < .0002); assert.equal(floorOnStrip(-293.00, -385.50), null);
const a = at(posts.pos[0], 0, 0, 0), b = at(posts.pos.at(-1), 0, 0, 0); assert(Math.hypot(a[0] + 292.224, a[2] + 366.906) < .002); assert(Math.hypot(b[0] + 297.304, b[2] + 402.792) < .002); });
test('each complete post footprint has paving beneath it, including on the outside of the masonry corner', { skip: !fs.existsSync(packet) }, () => { T.registerDecks(JSON.parse(fs.readFileSync(packet, 'utf8')));
for (const m of posts.pos) for (const u of [-.5, 0, .5]) for (const v of [-.5, 0, .5]) { const p = at(m, u, -.5, v), floor = floorOnStrip(p[0], p[2]) ?? T.walkFloor(p[0], p[2]); assert.notEqual(floor, null, 'unseated post ' + p);
assert(Math.abs(floor - p[1] - .055) < .012); } });
test('low barriers follow each fitted span and the passage remains open along both frontages and around the turn', () => { T.registerDecks({ version: 2, tileSize: 32, tiles: [], courtIds: [], obstacles: walls });
const hit = (x, z, lo, hi, r) => T.wallHits(x, z, T.height(x, z) + .12 + lo, T.height(x, z) + .12 + hi, r);
for (const m of rails.pos) { const p = at(m, 0, 0, 0); assert(hit(p[0], p[2], .23, 1.68, .22)); assert(!hit(p[0], p[2], .75, .95, .12)); }
const route = [[-293.106, -367.113], [-292.696, -375.519], [-293.73, -385.50], [-294.156, -386.322], [-296.189, -387.521], [-298.57, -388.821], [-298.66, -391.330], [-298.025, -403.488]]; for (let j = 1; j < route.length; j++) {
const a = route[j - 1], b = route[j], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .05); for (let k = 0; k <= n; k++) assert(!hit(a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n, .23, 1.68, .22)); } }); }
// --- honghu-woodland ---
{ const env = H.createContext(); H.loadScripts(env, ['data', 'math', 'geometry', 'footprints', 'm2c1-runtime-site']); const Y = env.YY, HW = Y.HonghuWoodland, parts = new Map();
const soil = (x, z) => .24 - .28 * (z + 314) + .11 * (x + 298); HW.emit({ add: (k, g, m, c, p, uv) => parts.set(k, { g, m, p, uv }) }, soil); const vertices = ({ g, m }) => { const points = [];
for (let j = 0; j < g.v.length; j += 8) points.push(Y.M.apply(m, [...g.v.slice(j, j + 3), 1]).slice(0, 3)); return points; };
test('Five observed stems make two soil-contact groups beside the marker and leave the south stair clear', () => { const wood = parts.get('honghu-woodland-stems'), v = vertices(wood), feet = HW.footprints();
assert.equal(feet.length, 2); assert.deepEqual(feet.map(f => f.type).join(','), 'Polygon,Polygon'); const contacts = v.filter(([x, y, z]) => Math.abs(y - soil(x, z) + .010) < .0001);
assert.equal(new Set(contacts.map(p => p.map(n => n.toFixed(5)).join(','))).size, 45); for (const poly of feet) for (const [x, z] of poly.coordinates[0]) assert(contacts.some(p => Math.hypot(p[0] - x, p[2] - z) < .0001));
assert(v.every(([x, y, z]) => y >= soil(x, z) - .0101)); for (const [x, z] of [[-298.152, -314.210], [-297.559, -316.206]]) assert(feet.some(poly => Y.Footprints.inside([x + .002, z], poly)));
for (let s = 0; s <= 4.54; s += .13) for (const u of [-.46, 0, .46]) { const p = [-296.30 - Math.sin(Math.PI / 20) * s + Math.cos(Math.PI / 20) * u, -313.95 - Math.cos(Math.PI / 20) * s - Math.sin(Math.PI / 20) * u];
assert(feet.every(poly => !Y.Footprints.inside(p, poly))); } });
test('Late autumn retains sparse leaves on the branches, winter keeps only wood, and all picks still belong to the pavilion', () => {
const wood = parts.get('honghu-woodland-stems'), tips = parts.get('honghu-woodland-leaf-tips'), summer = parts.get('honghu-woodland-leaf-flush');
assert.equal(parts.size, 3); assert.deepEqual([wood.g.plantSeasons, tips.g.plantSeasons, summer.g.plantSeasons], [15, 7, 3]); assert(summer.g.v.length > tips.g.v.length); for (const layer of [tips, summer]) {
assert.equal(layer.p[0], 45); assert.equal(layer.p[2], wood.p[2]); assert.equal(layer.uv[1], -2); assert(vertices(layer).every(([x, y, z]) => y > soil(x, z) + .7)); }
for (const { g, p } of parts.values()) { assert.equal(p[1], 390); for (let j = 0; j < g.v.length; j += 24) { const [a, b, c] = [0, 8, 16].map(k => g.v.slice(j + k, j + k + 3));
assert(Math.hypot(...Y.M.cross(Y.M.sub(b, a), Y.M.sub(c, a))) > 1e-11); } } });
test('Every woody branch begins on a drawn parent axis, including the deflected upper leaders', () => { const wood = parts.get('honghu-woodland-stems'), v = vertices(wood), M = Y.M, runs = [];
const same = (p, q) => p.every((z, j) => z === q[j]); const centre = ring => ring[0].map((_, j) => ring.reduce((sum, p) => sum + p[j], 0) / ring.length); for (let i = 0, previous = null; i < v.length;) {
const lower = [], upper = [], start = v[i]; do { lower.push(v[i]); upper.push(v[i + 1]); i += 6; } while (!same(v[i - 1], start)); if (!previous || !same(previous, start)) runs.push([centre(lower)]);
runs.at(-1).push(centre(upper)); previous = upper[0]; }
const axes = []; let rooted = 0, branches = 0; for (const points of runs) { const base = points[0], [x, y, z] = base; if (Math.abs(y - soil(x, z) + .010) < .0001) rooted++; else { const distance = Math.min(...axes.map(([a, b]) => {
const d = M.sub(b, a), t = M.clamp(M.dot(M.sub(base, a), d) / M.dot(d, d), 0, 1); return Math.hypot(...M.sub(base, M.lerp(a, b, t))); })); assert(distance < 1e-8, 'branch root separated from parent centreline by ' + distance + ' m');
branches++; }
for (let i = 1; i < points.length; i++) axes.push([points[i - 1], points[i]]); }
assert.equal(rooted, 5); assert(branches > 100); }); }
// --- island-bridge-stonework ---
{ const scope = H.createContext(); H.loadScripts(scope, ['data', 'math', 'geometry', 'models', 'footprints', 'architecture-v30', 'landscape-v42', 'm2c1-bake-adapters', 'm2c1-runtime-landmarks']);
const Y = scope.YY, feature = Y.CAMPUS.features.find(f => f.properties.id === 'heritage/lake-flat-bridge'); const [x, z] = feature.properties.centre, parts = [];
Y.IslandBridgeStonework.emit({ add: (key, g, m, c, p) => parts.push({ key, g, m, c, p }) }, x, z, feature.properties.pickId); const group = key => parts.filter(p => p.key === 'site-flat-bridge-' + key); const bounds = (part, axis) => {
const coords = []; for (let i = 0; i < part.g.v.length; i += 8) coords.push(Y.M.apply(part.m, [...part.g.v.slice(i, i + 3), 1])[axis]); return [Math.min(...coords), Math.max(...coords)]; };
test('filter removes only the twelve original pier boxes below the island bridge walking surface', () => {
const items = [], builder = Object.assign(Object.create(Y.Builder.prototype), { origin: [0, 0, 0], rotation: 0, cache: {}, anim: 0, e: { add: (key, g, m, c, p) => items.push({ key, m, p }) } });
assert.ok(Y.Landscape42.bridge(builder, feature)); const boxes = items.filter(p => p.key === 'box'); assert.equal(boxes.length, 13); const source = new Float32Array((boxes.length + 1) * 28);
for (const [n, { m, p }] of boxes.entries()) { source.set(m, n * 28); source.set(p, n * 28 + 20); }
source.set(source.slice(28, 56), 28 * boxes.length); source[28 * boxes.length + 21] = 1131; const removed = Array.from(Y.IslandBridgeStonework.oldBoxRows(source));
assert.equal(removed.length, 12); assert.ok(removed.every(i => source[i + 13] + source[i + 5] * .5 < 1.17)); assert.equal(boxes.filter((_, j) => !removed.includes(j * 28)).length, 1);
assert.equal(items.filter(p => p.key.startsWith('landscape42-stone-slab')).length, 20); });
test('five profiled and carved spans seat on the six piers below the existing dressed deck', () => {
const fascia = group('lintel'), relief = group('scroll'), edge = group('coping'), courses = group('pier-course'), bearings = group('bearing');
assert.deepEqual([fascia.length, relief.length, edge.length, courses.length, bearings.length], [5, 5, 5, 18, 6]); for (const p of parts) { assert.equal(p.p[0], 10); assert.equal(p.p[1], 1110); assert.ok(bounds(p, 1)[1] <= 1.32001); }
for (let i = 0; i < 5; i++) { assert.ok(Math.abs(fascia[i].m[14] - z - (i - 2) * 1.43) < .00002); assert.equal(relief[i].m[14], fascia[i].m[14]); assert.equal(edge[i].m[14], fascia[i].m[14]);
const f = bounds(fascia[i], 0), r = bounds(relief[i], 0), c = bounds(edge[i], 0); assert.ok(r[0] < f[0] - .034 && r[1] > f[1] + .034); assert.ok(c[0] < f[0] && c[1] > f[1]); }
for (let i = 0; i < 6; i++) { const pier = courses.slice(i * 3, i * 3 + 3), bearing = bearings[i], heights = pier.map(p => bounds(p, 1)); for (let k = 1; k < 3; k++) assert.ok(Math.abs(heights[k][0] - heights[k - 1][1]) < .00001);
assert.ok(Math.abs(heights[2][1] - heights[2][0] - .302) < .00001); assert.ok(Math.abs(bounds(bearing, 1)[0] - heights[2][1]) < .00001); assert.ok(bounds(bearing, 1)[1] >= 1.12);
assert.ok(bounds(bearing, 0)[0] > bounds(pier[2], 0)[0] + .06); assert.ok(Math.abs(bearing.m[14] - z - (i - 2.5) * 1.43) < .00002); } }); }
// --- island-entry-lamps ---
{ const ctx = H.createContext(); H.loadScripts(ctx, ['math', 'geometry', 'm2c1-runtime-landmarks']); const emit = ctx.YY.IslandEntryLamps.emit;
test('two independent placements reuse the frame and the existing daylight-responsive diffuser material', () => {
const rows = [], sites = [{ x: 1, z: 2, groundY: .3, shaftHeight: 3.1, yaw: Math.PI / 2, reliefOffset: -.75 }, { x: -2, z: 5, groundY: .21, shaftHeight: 2.9, yaw: .1, reliefOffset: -1.15 }];
emit({ add: (...args) => rows.push(args) }, sites); assert.equal(rows.length, 4); for (let i = 0; i < 2; i++) { const [frame, lens] = rows.slice(i * 2, i * 2 + 2), site = sites[i], mat = frame[2];
assert.equal(frame[1], rows[0][1]); assert.equal(lens[1], rows[1][1]); assert.equal(mat, lens[2]); assert.deepEqual(Array.from(frame[4]), [9, 0, 0, 0]); assert.deepEqual(Array.from(lens[4]), [12, 0, 0, 0]);
assert.equal(mat[12], site.x); assert.equal(mat[14], site.z); assert.ok(Math.abs(mat[13] + site.reliefOffset - site.groundY) < 1e-6); assert.ok(Math.abs(mat[0] - site.shaftHeight * Math.cos(site.yaw)) < 1e-6);
assert.ok(Math.abs(mat[2] + site.shaftHeight * Math.sin(site.yaw)) < 1e-6); }
for (const [, mesh] of rows.slice(0, 2)) for (let i = 0; i < mesh.v.length; i += 24) { const v = mesh.v.slice(i, i + 24); assert.ok(v.every(Number.isFinite)); assert.ok(Math.abs(Math.hypot(...v.slice(3, 6)) - 1) < 1e-6); }
const heights = rows[0][1].v.filter((_, i) => i % 8 === 1); assert.equal(Math.min(...heights), -.035); assert.equal(Math.max(...heights), 1.026); const xs = rows[1][1].v.filter((_, i) => i % 8 === 0);
assert.ok(Math.min(...xs) > .019); assert.ok(Math.max(...xs) < .167); });
test('an unused lamp module adds no geometry', () => emit({ add() { assert.fail('unexpected geometry'); } }, []));
test('default sites inherit the local island landform and keep their surveyed shoulder positions', () => { const rows = [], terrain = (x, z) => .8 + (x + 80) * .003 + (z + 183) * .01;
ctx.YY.Landscape42 = { elevation: terrain }; emit({ add: (...a) => rows.push(a) }); assert.equal(rows.length, 4); for (const [i, x, z, top] of [[0, -76.8670, -182.3367, .12], [2, -84.5083, -184.9382, .04]]) {
const m = rows[i][2]; assert.ok(Math.abs(m[12] - x) < 1e-5 && Math.abs(m[14] - z) < 1e-5); assert.ok(Math.abs(m[13] - terrain(x, z) - top) < 1e-6); } });
test('the two boot and shaft walls stop a capsule while the east rim path centre remains open', () => { const scope = H.createContext();
H.loadScripts(scope, ['data', 'math', 'geometry', 'models', 'footprints', 'architecture-v30', 'landscape-v42', 'm2c1-runtime-core']); const T = scope.YY.CampusTerrain; ctx.YY.Landscape42 = scope.YY.Landscape42; const walls = [], sites = [];
emit({ add(k, g, m) { if (k !== 'island-entry-lamp-frame') return; sites.push([m[12], m[14], m[13]]); for (let i = 0; i < g.v.length; i += 24) { if (Math.min(g.v[i + 1], g.v[i + 9], g.v[i + 17]) > .24 || Math.abs(g.v[i + 4]) > .5) continue;
for (const j of [0, 8, 16]) walls.push(...scope.YY.M.apply(m, [...g.v.slice(i + j, i + j + 3), 1]).slice(0, 3)); } } }); assert.equal(walls.length / 9, 48);
const floor = []; floor.crossingEnd = 0; floor.obstacles = walls; T.registerDecks(floor);
for (const [x, z, y] of sites) { assert.equal(T.wallHits(x, z, y + .23, y + 1.68, .22), true); assert.equal(T.wallHits(x + .4, z, y + .23, y + 1.68, .22), false); }
const origin = [-80.664, -184.673], d = [17.064, 12.303], len = Math.hypot(...d);
for (let s = 0; s < 9; s += .05) assert.equal(T.wallHits(origin[0] + s * d[0] / len, origin[1] + s * d[1] / len, sites[0][2] + .23, sites[0][2] + 1.68, .22), false); }); }
// --- island-entry-steps ---
{ const scope = H.createContext(); H.loadScripts(scope, ['data', 'math', 'geometry', 'models', 'footprints', 'architecture-v30', 'landscape-v42', 'm2c1-runtime-core', 'm2c1-runtime-landmarks']);
const Y = scope.YY, T = Y.CampusTerrain, E = Y.IslandEntrySteps; T.configure(H.readJSON('data/campus-relief.json'));
test('bridge-head ascent has a continuous walking surface, a main flight and two separated low thresholds', () => { const faces = [], materials = new Set(), datum = T.objectHeight(849, -80.783, -190.757); E.emit({ add(key, g, _m, _col, p) {
materials.add(key); assert.equal(p[1], key.endsWith('forecourt') ? 0 : 849); const fitted = E.graded(key, g, T.objectHeight), v = fitted?.v || g.v; for (let i = 0; i < v.length; i += 24) {
const tri = [0, 8, 16].map(j => [v[i + j], v[i + j + 1] + (fitted ? 0 : datum), v[i + j + 2]]); const [a, b, c] = tri, n = Y.M.cross(Y.M.sub(b, a), Y.M.sub(c, a)); if (n[1] > .25 * Math.hypot(...n)) faces.push(...tri.flat()); } } });
faces.crossingEnd = 0; T.registerDecks(faces); assert.ok(materials.has('site-walk-island-entry-shoulders')); const smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const centre = s => .18 + 1.61 * smooth((s - 6.5) / 4) - 2.58 * smooth((s - 15) / 5.8) + .93 * smooth((s - 22.1) / 4.8); for (const offset of [-.50, 0, .50]) { let last = datum + .92; const risers = [];
for (let s = 8.215; s < 27.67; s += .025) { const x = -80.783 + centre(s) + offset, z = -190.757 + s, y = T.walkFloor(x, z); assert.notEqual(y, null, 'missing paving at ' + s); assert.equal(T.walkFloor(x, z, true), null);
if (last !== null) { assert.ok(y - last < .205, 'excessive upward step at ' + s); if (y - last > .09) risers.push([s, y - last]); }
last = y; }
assert.equal(risers.length, 17); assert.ok(risers.slice(0, 15).every(p => p[1] > .16 && p[1] < .20)); assert.ok(risers[15][0] - risers[14][0] > 3); assert.ok(risers[16][0] - risers[15][0] > 3); } });
test('bedding only lowers island soil and retains the two trunk bases and fitted monument footing', () => { for (const [x, z] of [[-81, -179], [-82.43494, -163.55843], [-79.17788, -168.71689]]) {
const v = new Float32Array([x, 4.7, z, 0, 1, 0, .25, -16]), old = v.slice(); E.fitSoil(v); assert.deepEqual(v, old); }
const v = new Float32Array([-79, 4.5, -175.5, 0, 1, 0, .25, -16]), old = v.slice(); E.fitSoil(v); assert.ok(v[1] < old[1]); assert.equal(v[0], old[0]); assert.equal(v[2], old[2]);
assert.equal(v[6], old[6]); assert.equal(v[7], old[7]); assert.ok(Math.abs(Math.hypot(...v.slice(3, 6)) - 1) < .00001); });
test('the stones and their walkable crowns clear the entire two-metre eastern rim path', () => { const junction = [-80.664, -184.673], end = [-63.60, -172.37];
const road = Y.CAMPUS.features.find(f => f.geometry.type === 'LineString' && f.geometry.coordinates.some((p, i, a) => i > 0 && [junction, end].every(q => [a[i - 1], p].some(v => Math.hypot(q[0] - v[0], q[1] - v[1]) < .001))));
assert.ok(road); assert.equal(road.properties.width, 2); const dx = end[0] - junction[0], dz = end[1] - junction[1], len = Math.hypot(dx, dz), walls = [], caps = []; let triangles = 0; E.emit({ add(key, g) {
if (!key.startsWith('site-island-outcrop-entry-')) return; for (let i = 0; i < g.v.length; i += 24) { const p = [0, 8, 16].map(j => [g.v[i + j], g.v[i + j + 1] - 1.13, g.v[i + j + 2]]);
for (const [x, , z] of p) assert.ok((dx * (z - junction[1]) - dz * (x - junction[0])) / len >= road.properties.width / 2 + .0199); walls.push(...p.flat()); triangles++; const n = Y.M.cross(Y.M.sub(p[1], p[0]), Y.M.sub(p[2], p[0]));
if (n[1] > .25 * Math.hypot(...n)) caps.push(...p.flat()); } } }); assert.ok(triangles > 0); caps.crossingEnd = 0; caps.obstacles = walls; T.registerDecks(caps);
for (const offset of [-.70, -.45, 0, .45, .70]) for (let i = 0; i <= 132; i++) { const x = junction[0] + dx * i / 132 - dz * offset / len, z = junction[1] + dz * i / 132 + dx * offset / len;
assert.equal(T.walkFloor(x, z), null); assert.equal(T.wallHits(x, z, .02, 1.47, .22), false); } }); }
// --- island-upper-path ---
{ const scope = H.createContext(); H.loadScripts(scope, ['data', 'math', 'geometry', 'models', 'footprints', 'architecture-v30', 'landscape-v42', 'm2c1-runtime-core', 'm2c1-runtime-landmarks']); const Y = scope.YY, T = Y.CampusTerrain;
T.configure(H.readJSON('data/campus-relief.json')); const walk = [], rows = [], materials = new Set(); Y.IslandUpperPath.emit({ add(key, g, _matrix, colour, meta) { assert.equal(meta[1], 849); assert.equal(T.isSurface(key), true);
const { v } = T.warp(key, g); materials.add(colour); for (let i = 0; i < v.length; i += 24) { const tri = [0, 8, 16].map(j => Array.from(v.slice(i + j, i + j + 3))); walk.push(...tri.flat()); rows.push(tri); } } });
walk.crossingEnd = 0; T.registerDecks(walk);
test('upper flagstones connect the bridge-head paving to the pavilion court at the accepted heights', () => { assert.equal(materials.size, 1);
for (const [x, z] of [[-80.643, -163.05], [-80.57, -162.15], [-78.6, -159.99], [-76.76, -159.84], [-71, -160.08], [-64.1, -160.27], [-60.4, -159.34], [-57.7, -157.93], [-54.9, -156.4], [-52, -155.03]]) {
const h = T.walkFloor(x, z); assert.notEqual(h, null, 'missing flagstone at ' + [x, z]); assert.equal(T.walkFloor(x, z, true), null); assert.ok(Math.abs(h - T.ground(x, z)) < .20); }
assert.ok(Math.abs(T.walkFloor(-80.643, -163.05) - 3.533) < .012); });
test('the existing crossing, forecourt, two sculpture pedestals and mapped trunks retain clear footprints', () => {
for (const [x, z] of [[-59.3, -159.5], [-58.9, -158.55], [-51, -155], [-80.643, -163.10], [-79.17788, -168.71689], [-77.06841, -151.37331], [-82.43494, -163.55843], [-77, -157], [-63, -157], [-53.68348, -158.58897]]) {
assert.equal(T.walkFloor(x, z), null, 'new face intrudes at ' + [x, z]); }
let area = 0; for (const t of rows) { const [a, b, c] = t, q = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]); assert.ok(q >= -1e-9); area += q / 2; }
assert.ok(area > 43.62 && area < 43.65, 'fitted area ' + area); }); }
// --- pavilion-eaves ---
{ const env = H.createContext(); H.loadScripts(env, ['data', 'math', 'geometry', 'visibility', 'models', 'footprints', 'm2c1-bake-adapters', 'architecture-v30', 'landscape-v42', 'm2b-monuments-pavilion']);
const Y = env.YY, E = Y.PavilionEaves, parts = new Map(); E.emit({ add: (key, mesh, m, color, props) => parts.set(key.slice('pavilion390-eaves-'.length), { mesh, m, color, props }) }); const near = (a, b) => Math.abs(a - b) < .00002;
const row = (w, h, mat = 6, id = 390) => { const a = new env.Float32Array(28); a.set(Y.M.transform([-296.3645, 8, -330.4495], [w, h, w], .02)); a[20] = mat; a[21] = id; return a; };
test('only the two broad oak slabs retract to the beam lines without moving their central ceilings', () => { for (const [w, inside] of [[8.25, 5.50], [6.55, 4.15]]) { const r = row(w, .25); assert(E.fitFrame('box', r, 0));
assert(near(Math.hypot(r[0], r[2]), inside) && near(Math.hypot(r[8], r[10]), inside)); assert(near(r[13], 8) && near(r[5], .25)); assert(!E.fitFrame('box', r, 0));
for (const a of [row(w, .25, 6, 345), row(w, .25, 2), row(w, .36)]) assert(!E.fitFrame('box', a, 0)); } });
test('each replacement spans only the overhang and closes against the exact perimeter of the original tiled roof', () => { const tile = parts.get('tile').mesh.v, roof = Y.Geo.roof(.02).v;
for (const [w, h, y, inside] of [[8.25, 1.65, 4.23, 5.50], [6.55, 2.04, 5.69, 4.15]]) { const key = 'pavilion390-eave-seal-' + Math.fround(h), r = row(w, h, 6); assert(E.handles(key)); const v = E.fit(key, r).geometry.v;
for (let j = 0; j < v.length; j += 8) { const rad = w * Math.max(Math.abs(v[j]), Math.abs(v[j + 2])); assert(near(rad, inside / 2) || near(rad, w / 2 - .060)); if (near(rad, inside / 2)) assert(near(v[j + 1] * h, -.335));
const ny = v[j + 4] / h; assert(ny / Math.hypot(v[j + 3] / w, ny, v[j + 5] / w) < -.91); }
const surface = new Set(); for (let i = 0; i < tile.length; i += 8) surface.add([tile[i], tile[i + 1], tile[i + 2]].map(n => Math.round(n * 1e5)).join(',')); for (let i = 0; i < roof.length; i += 8) {
const [x, dy, z] = roof.slice(i, i + 3); if (!near(Math.max(Math.abs(x), Math.abs(z)), .5)) continue; assert(surface.has([x * w, dy * h + y, z * w].map(n => Math.round(n * 1e5)).join(','))); } }
assert(!E.handles('roof0.02') && !E.handles('pavilion390-square-column')); });
test('the two eaves expose actual end grain, projected tile ends and dark rafter returns at walking height', () => { assert.deepEqual([...parts.keys()], ['fascia', 'tile', 'rafter', 'end']);
for (const { mesh, m, props } of parts.values()) { assert.equal(props[1], 390); assert(near(m[13], 3.65)); assert(mesh.v.every(Number.isFinite)); for (let i = 0; i < mesh.v.length; i += 24) {
const [a, b, c] = [0, 8, 16].map(j => mesh.v.slice(i + j, i + j + 3)); assert(Math.hypot(...Y.M.cross(Y.M.sub(b, a), Y.M.sub(c, a))) > 1e-8); } }
assert.equal(parts.get('end').mesh.v.length / 48, 4 * (Math.round((8.25 - .16) / .21) + Math.round((6.55 - .16) / .21))); assert.equal(parts.get('tile').props[0], 2); assert.equal(parts.get('rafter').props[0], 6); });
test('the open fret uses five linked repeats per side and three lights in each upper register', () => { const old = row(1, .045); old.set(Y.M.color('#97b2a0'), 16);
const other = row(1, 1, 29, 54), source = new Float32Array(113 * 28); source.set(other); for (let i = 1; i < 113; i++) source.set(old, 28 * i); const key = 'pavilion390-frieze', fit = E.fit(key, source, Y.Geo.box());
assert.deepEqual(fit.data.slice(0, 28), other); assert.equal(fit.spatial.length, 5 * fit.count); const c = Math.cos(.02), s = Math.sin(.02), [cx, cz] = Y.Landscape42.hill, base = Y.Landscape42.elevation(cx, cz);
const uprights = [], topRails = []; for (let i = 28; i < fit.data.length; i += 28) { const r = fit.data.subarray(i, i + 28), dx = r[12] - cx, dz = r[14] - cz, x = dx * c - dz * s, z = dx * s + dz * c;
if (near(z, 2.64) && near(r[5], .515)) uprights.push(x); if (near(z, 2.079) && near(r[13] - base, 5.205)) topRails.push(x); }
assert.equal(uprights.length, 6); assert.equal(topRails.length, 3); for (let i = 0; i < 6; i++) assert.ok(near(uprights[i], -2.37 + i * 4.74 / 5)); for (let i = 0; i < 3; i++) assert.ok(near(topRails[i], (i - 1) * 1.23));
assert.equal(E.fit(key, fit.data, fit.geometry), null); });
test('only the two original title planes match their surveyed offset and atlas cell', () => { const [cx, cz] = Y.Landscape42.hill, s = Math.sin(.02), c = Math.cos(.02); for (const sign of [-1, 1]) {
const z = 2.79 * sign, r = row(2.1, .46, 8); r[12] = cx + z * s; r[14] = cz + z * c; r[24] = r[25] = .375; assert.ok(E.legacyName('plane', r, 0)); r[25] = .25; assert.equal(E.legacyName('plane', r, 0), false);
r[25] = .375; r[14] += .12; assert.equal(E.legacyName('plane', r, 0), false); } }); }
// --- pavilion-north-planting ---
{ const env = H.createContext(); H.loadScripts(env, ['data', 'math', 'geometry', 'footprints', 'm2b-monuments-pavilion', 'm2c1-runtime-site']); const Y = env.YY, M = Y.M;
const siteSrc = H.readSrc('site-fabric'), sStart = siteSrc.indexOf('function shoreShrub('), sEnd = siteSrc.indexOf('function emitIslandPath(', sStart); assert(sStart >= 0 && sEnd > sStart);
const shoreShrub = vm.runInContext('(()=>{const G=YY.Geo,M=YY.M;' + siteSrc.slice(sStart, sEnd) + ';return shoreShrub})()', env); const cluster = shoreShrub(1), broad = Y.LangrunGarden.broadSprays();
const parts = new Map(), soil = (x, z) => 3.55 + .031 * (x + 297) - .29 * (z + 338); Y.PavilionNorthPlanting.emit({ add: (k, g, m, c, p, uv) => parts.set(k, { g, m, p, uv }) }, [null, cluster], broad, soil);
const fork = parts.get('pavilion-north-fork'), wood = parts.get('pavilion-north-shrub-twigs'), leaves = parts.get('pavilion-north-shrub-leaves');
const point = (v, i) => [v[i], v[i + 1], v[i + 2]], world = (part, i) => M.apply(part.m, [...point(part.g.v, i), 1]);
test('Two soil contacts remain on the pavilion side of path 215; all branches and leaves belong to the pavilion', () => { assert.equal(parts.size, 3); assert.strictEqual(wood.g.v, cluster.wood.v);
assert.deepEqual([fork.g.plantSeasons, wood.g.plantSeasons, leaves.g.plantSeasons], [15, 15, 7]); assert.equal(leaves.uv[0], 12); assert.equal(leaves.uv[1], -2); assert.strictEqual(wood.m, leaves.m); for (const p of parts.values()) {
assert.equal(p.p[1], 390); assert.equal(p.p[2], 0); let contact = 0, peak = -Infinity; for (let j = 0; j < p.g.v.length; j += 8) { const [x, y, z] = world(p, j); assert(1.392 - .42643 * (x + 296.601) + .90452 * (z + 337.836) > 1.0);
peak = Math.max(peak, y - soil(x, z)); if (y < soil(x, z) && y > soil(x, z) - .04) contact++; }
if (p !== leaves) assert(contact > 0); else assert(peak > .49 && peak < .64, 'the yellow-green crown must stay below the wall cap in the reference view'); }
assert(fork.g.v.length / 24 < 1000); assert(leaves.g.v.length / 24 < 2000); });
test('Each folded blade starts on the physical centreline of its shared woody twig', () => { const result = leaves.g.v, frame = wood.g.v; let leaf = 0; for (let i = 0; i < frame.length; i += 192) { if ((i / 192) % 7 < 2) continue;
const a = M.lerp(point(frame, i), point(frame, i + 96), .5), b = M.lerp(point(frame, i + 40), point(frame, i + 136), .5), axis = M.sub(b, a); for (let k = 0; k < 9; k++, leaf++) {
const p = point(result, leaf * 96), delta = M.sub(p, a), t = M.dot(delta, axis) / M.dot(axis, axis); assert(t > 0 && t < 1); assert(Math.hypot(...M.sub(p, M.lerp(a, b, t))) < .000001); } }
assert.equal(leaf, 495); assert.equal(result.length, leaf * 96); }); }
// --- pavilion-north-rail ---
{ const env = H.createContext(); H.loadScripts(env, ['data', 'math', 'geometry', 'models', 'footprints', 'architecture-v30', 'landscape-v42', 'm2b-monuments-pavilion']);
const Y = env.YY, parts = [], centre = Y.Landscape42.hill, ground = Y.Landscape42.elevation(...centre) + .50; Y.PavilionNorthRail.emit({ add(key, mesh, m, color, id) {
const dx = m[12] - centre[0], dz = m[14] - centre[1], c = Math.cos(.02), s = Math.sin(.02); const x = dx * c - dz * s, z = dx * s + dz * c, w = Math.hypot(m[0], m[2]), d = Math.hypot(m[8], m[10]);
parts.push({ key, mesh, color, id, z, d, min: x - w / 2, max: x + w / 2, base: m[13] - ground - m[5] / 2, top: m[13] - ground + m[5] / 2 }); } });
test('the north rail sits on the model deck and occupies only the two observed panel lengths', () => { assert.equal(ground, 4.15);
assert(parts.every(p => p.key === 'pavilion390-north-rail' && p.id[0] === 6 && p.id[1] === 390 && p.mesh === parts[0].mesh)); assert(parts.every(p => Math.abs(p.z + 2.58) < .00005 && p.d <= .151 && p.base > .011 && p.top <= .394));
assert(Math.abs(Math.min(...parts.map(p => p.min)) + 1.57) < .00005); assert(Math.abs(Math.max(...parts.map(p => p.max)) - 2.43) < .00005); assert.equal(new Set(parts.map(p => p.color)).size, 2); });
test('the cap is continuous and the field beneath it remains open fretwork', () => { const woodAt = (x, y) => parts.some(p => p.min <= x && p.max >= x && p.base <= y && p.top >= y);
for (const x of [-1.52, -1.1, 0, 1, 1.62, 1.70, 2.38]) { assert(woodAt(x, .37)); assert(woodAt(x, .025)); assert(!woodAt(x, .42)); }
for (const x of [-2.3, -2, -1.7, 2.50]) assert(!woodAt(x, .37)); let open = 0, total = 0; for (let x = -1.55; x < 2.41; x += .025) for (let y = .052; y < .30; y += .012) { total++; if (!woodAt(x, y)) open++; }
assert(open / total > .70); }); }
// --- pavilion-north-terrace-walk ---
{ const scene = 'assets/runtime-v46/scene/', prepared = fs.existsSync(path.join(H.APP, scene, 'relief-walkways.json')); const env = H.createContext();
H.loadScripts(env, ['data', 'math', 'geometry', 'models', 'footprints', 'architecture-v30', 'landscape-v42', 'm2c1-runtime-core', 'walk-network', 'm2b-monuments-pavilion', 'm2c1-runtime-site']); H.loadAppSlice(env);
const Y = env.YY, T = Y.CampusTerrain, feature = Y.CAMPUS.features.find(f => f.properties.pickId === 390), [cx, cz] = feature.properties.centre;
const pt = (x, n) => [cx + x * Math.cos(.02) - n * Math.sin(.02), cz - x * Math.sin(.02) - n * Math.cos(.02)]; T.configure(H.readJSON('data/campus-relief.json')); if (prepared) T.registerDecks(H.readJSON(scene + 'relief-walkways.json'));
const road = Y.CAMPUS.features.find(f => f.properties.id === 'way/595764197').geometry.coordinates; const graph = { nodes: [{}, {}], edges: [{ id: 0, a: 0, b: 1, points: road, w: 2 }] }; const walk = (a, b) => {
const w = Y.WalkNetwork.createWalker(Y.CAMPUS, { network: graph }), dx = b[0] - a[0], dz = b[1] - a[1], d = Math.hypot(dx, dz), n = Math.ceil(d / .04);
assert(w.enterNearby(a)); assert(Math.hypot(w.position[0] - a[0], w.position[1] - a[1]) < .001); w.yaw = Math.atan2(dx, -dz); for (let i = 0; i < n; i++) w.move(1, 0, d / n / 2.1); return w; };
test('the existing garden path remains open below the north slope along the centre and both edges', { skip: !prepared }, () => { const [a, b] = road.slice(4, 6), dx = b[0] - a[0], dz = b[1] - a[1], len = Math.hypot(dx, dz);
for (const offset of [-.65, 0, .65]) { const p = [a[0] + offset * dz / len, a[1] - offset * dx / len], q = [b[0] + offset * dz / len, b[1] - offset * dx / len]; for (const [start, end] of [[p, q], [q, p]]) { const w = walk(start, end);
assert(Math.hypot(w.position[0] - end[0], w.position[1] - end[1]) < .001); assert(Math.abs(w.supportHeight() - T.walkFloor(...end)) < .002); } } });
test('the northern coping carries an ordinary floor, and the brick facade stops the capsule below it', { skip: !prepared }, () => { const N = Y.PavilionNorthTerrace, worldTop = T.objectHeight(390, cx, cz) + N.capY;
for (const x of [-2.5, -.5, 1.4]) { const top = pt(x, N.face + .035); assert(Math.abs(T.walkFloor(...top) - worldTop) < .002); assert.equal(T.walkFloor(...top, true), null); assert(Number.isFinite(T.sculptedFloor(...top)));
const outside = pt(x, N.face + .16), toe = T.sculptedFloor(...outside); assert(worldTop - toe > .60); assert(T.wallHits(...outside, toe + .23, worldTop - .05, .22)); assert.equal(T.walkFloor(...outside), null);
const visitor = walk(pt(x, N.face + 1.9), pt(x, N.face - .25)); assert(Math.hypot(visitor.position[0] - top[0], visitor.position[1] - top[1]) > .22); assert(visitor.supportHeight() < worldTop - .25); } }); }
// --- pavilion-north-terrace ---
{ const ctx = H.createContext(); H.loadScripts(ctx, ['data', 'math', 'geometry', 'footprints', 'm2b-monuments-pavilion', 'm2c1-runtime-site', 'm2c1-runtime-core']); const Y = ctx.YY, T = Y.PavilionNorthTerrace, HF = Y.HonghuFloor;
test('The north cut stays out of the two-metre garden path, east flight and photograph on the south slope', () => {
const f = Y.CAMPUS.features.find(f => f.properties.pickId === 215), ribbon = Y.Geo.ribbon(f.geometry.coordinates, f.properties.width, .12).v; for (let k = 0; k < ribbon.length; k += 24) {
const a = [ribbon[k], ribbon[k + 2]], b = [ribbon[k + 8], ribbon[k + 10]], c = [ribbon[k + 16], ribbon[k + 18]];
for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8 - i; j++) { const u = i / 8, v = j / 8, w = 1 - u - v; assert(Math.abs(T.cut(u * a[0] + v * b[0] + w * c[0], u * a[1] + v * b[1] + w * c[1])) < 1e-12); } }
const pts = [[-297.0252686, 3.4521384, -338.2897034], [-297.037262, 3.4580994, -338.2643433], [-296.5089111, 3.4644034, -338.2643433], [-296.741577, 3.675692, -337.029877], [-296.751038, 3.673024, -337.056305], [-297.279388, 3.667942, -337.056305]];
const v = new Float32Array(pts.flatMap(p => [...p, 0, 1, 0, 0, 0])), indices = new Uint16Array([0, 1, 2, 3, 4, 5]); assert(T.cut(pts[0][0], pts[0][2]) < -.02); for (const is of [undefined, indices]) {
const draw = Y.CampusTerrain.metricDrawMesh({ v, indices: is }, HF.hillKey).v, soil = HF.sampler(v, is); for (let k = 0; k < 24; k += 8) assert.equal(draw[k + 1], v[k + 1]);
for (let k = 24; k < 48; k += 8) assert(draw[k + 1] < v[k + 1] - .20);
for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8 - i; j++) { const u = i / 8, w = j / 8, t = 1 - u - w, at = axis => u * v[axis] + w * v[8 + axis] + t * v[16 + axis]; assert(Math.abs(soil(at(0), at(2)) - at(1)) < 1e-6); } }
for (let n = -18; n < 1; n += .125) for (let e = -18; e <= 18; e += .25) assert.equal(T.cut(...T.world(e, n)), 0); for (const e of [-2.7, 0, 2.8]) assert(T.cut(...T.world(e, T.face)) < -.8); assert(T.cut(...T.world(7, 7)) === 0); });
test('Baked draw corners and the indexed furnishing sampler interpolate the same north slope', () => { const coords = [T.world(-1, 4.12), T.world(.1, 4.38), T.world(-.65, 5.01)];
const v = new Float32Array(coords.flatMap(([x, z]) => [x, 3.71, z, 0, 1, 0, 0, 0])); const draw = Y.CampusTerrain.metricDrawMesh({ v }, HF.hillKey).v, sample = HF.sampler(v, new Uint16Array([0, 1, 2]));
const x = (v[0] + v[8] + v[16]) / 3, z = (v[2] + v[10] + v[18]) / 3; assert(Math.abs(sample(x, z) - (draw[1] + draw[9] + draw[17]) / 3) < 1e-7); assert(v[1] > 3.7 && draw[1] < 2.8);
for (let k = 0; k < v.length; k += 8) { assert.equal(draw[k], v[k]); assert.equal(draw[k + 2], v[k + 2]); assert(Math.abs(Math.hypot(...draw.subarray(k + 3, k + 6)) - 1) < 1e-6); } });
test('The photographed coping joins the plinth, bears on masonry and preserves an open stone pocket', () => { const rows = new Map(), floor = (x, z) => 3.71 + T.cut(x, z);
T.emit({ add: (key, geo, _m, _color, meta) => { assert.equal(meta[1], 390); rows.set(key, geo.v); } }, floor); const wall = rows.get('pavilion-north-retaining-wall'), cap = rows.get('pavilion-north-terrace-cap');
const corners = (v, tag) => { const pts = []; for (let i = 0; i < v.length; i += 8) if (v[i + 6] === tag) { const [e, n] = T.local(v[i], v[i + 2]); pts.push([e, v[i + 1], n]); } return pts; };
const bricks = corners(wall, -20), stone = corners(wall, -23), bed = corners(wall, -21), lip = corners(cap, -22);
assert(bricks.length > 100 && stone.length > 20); assert(Math.abs(Math.max(...bricks.map(p => p[1])) - (T.capY - .147)) < .0001); assert(lip.some(([e, y, n]) => Math.abs(n - 3.85) < 1e-6 && Math.abs(y - 4.01) < 1e-6));
for (const x of [-3.85, 3.85]) { const side = bed.filter(([e, , n]) => Math.abs(e - x) < .0001 && n > 3.8); assert(side.some(([, y]) => y < floor(...T.world(x, 3.85))) && side.some(([, y]) => y > 3.645)); }
assert(Math.abs(Math.max(...lip.map(p => p[1])) - T.capY) < 1e-6); }); }
// --- pavilion-south-entry ---
{ const packetPath = 'assets/runtime-v46/scene/relief-walkways.json'; const packet = fs.existsSync(path.join(H.APP, packetPath)) && H.readJSON(packetPath); const context = H.createContext();
H.loadScripts(context, ['data', 'math', 'geometry', 'models', 'footprints', 'm2c1-bake-adapters', 'architecture-v30', 'landscape-v42', 'm2c1-runtime-core', 'm2c1-runtime-site', 'walk-network']); H.loadAppSlice(context);
const Y = context.YY, T = Y.CampusTerrain, MK = Y.HonghuMarker, centre = Y.CAMPUS.features.find(f => f.properties.pickId === 390).properties.centre;
const terrace = (east, north) => [centre[0] + Math.cos(.02) * east - Math.sin(.02) * north, centre[1] - Math.sin(.02) * east - Math.cos(.02) * north]; T.configure(H.readJSON('data/campus-relief.json')); if (packet) T.registerDecks(packet);
const graph = { nodes: [{}, {}], edges: [{ id: 0, a: 0, b: 1, w: 2, points: [MK.point(-1.4, -2), MK.point(-1.4, 2)] }] }; const visitor = () => Y.WalkNetwork.createWalker(Y.CAMPUS, { network: graph }); const walk = points => {
const w = visitor(); w.position = points[0]; const heights = [w.supportFloor()]; for (let i = 1; i < points.length; i++) { const a = points[i - 1], b = points[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / .025);
for (let j = 1; j <= n; j++) { const p = [a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n]; if (!w.tryStep(p)) return { blocked: p, heights, feet: w.supportFloor(), position: w.position }; heights.push(w.supportFloor()); } }
return { blocked: null, heights, feet: w.supportFloor(), position: w.position }; }; const close = (x, y) => Math.abs(x - y) < .001;
test('the original seven south stones, upper hillside and both pavilion slabs support the full return walk', { skip: !packet }, () => { const south = [MK.point(-1.15), MK.point(4.54), terrace(0, -4.9), centre];
for (const route of [south, south.slice().reverse()]) { const leg = walk(route); assert.equal(leg.blocked, null);
for (const step of MK.steps()) { const h = T.objectHeight(390, ...centre) + step.height; assert(leg.heights.some(y => close(y, h))); }
for (const h of [4.04, 4.34, 4.48]) assert(leg.heights.some(y => close(y, h))); assert(close(leg.feet, visitor().surface(...route.at(-1)))); }
assert(close(walk(south).feet, 4.48)); assert(close(T.walkFloor(...terrace(0, -3.72)), 4.34)); assert(close(T.walkFloor(...centre), 4.48)); });
test('the four column bases, north rail and high north terrace face stop a walker', { skip: !packet }, () => {
for (const u of [-2.58, 2.58]) for (const n of [-2.58, 2.58]) assert(walk([terrace(u - Math.sign(u) * 1.05, n), terrace(u, n)]).blocked); const rail = [terrace(0, 1.93), terrace(0, 3.16)];
for (const r of [rail, rail.slice().reverse()]) assert(walk(r).blocked); assert(walk([terrace(0, 6), terrace(0, 3.95)]).blocked); });
test('a walk packet without the pavilion floor registration keeps the original solid footprint', { skip: !packet }, () => { const legacy = { ...packet }; delete legacy.openXiaojingPavilion;
try { T.registerDecks(legacy); assert.equal(visitor().allowed(centre), false); assert(walk([terrace(0, -5.3), centre]).blocked); } finally { T.registerDecks(packet); }
assert.equal(visitor().allowed(centre), true); });
test('east stair treads stay above the hill and lead onto the summit in both directions', { skip: !packet }, () => { const [cx, cz] = centre; for (let j = 0; j < 14; j++) { const x = cx + 6.3 + j * .55;
for (const dx of [-.236, 0, .236]) for (const dz of [-.94, 0, .94]) { const q = [x + dx, cz + dz], tread = T.walkFloor(...q), soil = T.sculptedFloor(...q);
assert(Number.isFinite(tread) && Number.isFinite(soil)); assert(tread > soil + .004); } }
const route = [[cx + 16, cz], centre]; for (const pts of [route, route.slice().reverse()]) assert.equal(walk(pts).blocked, null); }); }
// --- red-lake-guides ---
{ const compile = require('../tools/red-lake-guides.cjs'); const ctx = H.createContext(); H.loadScripts(ctx, ['math', 'geometry']); const ground = (x, z) => .02 * x + .03 * z; const at = (xyz, x, z) => { const hits = [];
for (let i = 0; i < xyz.length; i += 9) { const [ax, ay, az, bx, by, bz, cx, cy, cz] = xyz.slice(i, i + 9), det = (bx - ax) * (cz - az) - (bz - az) * (cx - ax); assert(det < 0, 'guide tops must face up');
const u = ((x - ax) * (cz - az) - (z - az) * (cx - ax)) / det, v = ((bx - ax) * (z - az) - (bz - az) * (x - ax)) / det; if (u >= -1e-7 && v >= -1e-7 && u + v <= 1 + 1e-7) hits.push(ay + u * (by - ay) + v * (cy - ay)); }
return hits; }; const fixture = () => { const edge = (id, points, source = 'way/1101010420') => ({ id, points, source });
const graph = { edges: [edge(0, [[0, 0], [7, 0]]), edge(1, [[-3, 0], [0, 0]]), edge(2, [[0, 10], [7, 10]], 'way/other')] }; const detour = [[0, 0], [1, 0], [2, 2], [5, 2], [6, 0], [7, 0]];
const Y = { Geo: ctx.YY.Geo, WalkNetwork: { walkingGraph: () => ({ edges: [edge(0, detour), graph.edges[1], edge(2, [[0, 10], [3, 12], [7, 10]], 'way/other')] }) },
CampusTerrain: { warp: (_key, g) => { const v = new Float32Array(g.v); for (let i = 0; i < v.length; i += 8) v[i + 1] += ground(v[i], v[i + 2]); return { v }; } } };
const points = [[-2, -2], [-2, .6], [9, .6], [9, -2]].flatMap(([x, z]) => [x, ground(x, z) + .12, z]); return { Y, graph, walkways: { points, paving: [0, 1, 2, 0, 2, 3] } }; };
test('only selected-source walking detours produce geometry; shared end paths retain their drawing aliases', () => { const { Y, graph, walkways } = fixture(), strips = compile(Y, graph, walkways);
assert.deepEqual(Object.keys(strips), ['0']); assert.deepEqual(at(strips[0], 3.5, 0), []); for (const [x, z, offset] of [[.5, 0, .12], [1.3, .59, .12], [1.3, .61, .02], [3, 2, .02], [3, 2.61, .02], [3, 1.39, .02]]) {
const hits = at(strips[0], x, z); assert(hits.length > 0); for (const y of hits) assert(Math.abs(y - ground(x, z) - offset) < 1e-6); } });
test('no detour in a legacy graph leaves its prepared routes untouched', () => { const { Y, graph, walkways } = fixture(); Y.WalkNetwork.walkingGraph = () => graph; assert.deepEqual(compile(Y, graph, walkways), {}); });
test('keeps the owned end cap and unions the sharp bend into one drawing surface', () => { const { Y, graph, walkways } = fixture(), cap = new Y.Geo.Geometry(); cap.tri([-.5, 8, 0], [0, 8, .5], [0, 8, -.5]);
const strips = compile(Y, graph, walkways, () => cap.v), end = at(strips[0], -.2, .05); assert.equal(end.length, 1); assert(Math.abs(end[0] - ground(-.2, .05) - .12) < 1e-6);
for (let x = 1.0153; x < 2.85; x += .1617) for (let z = .0504; z < 2.72; z += .2249) assert(at(strips[0], x, z).length <= 1); }); }
