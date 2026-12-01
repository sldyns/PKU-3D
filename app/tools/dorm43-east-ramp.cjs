'use strict';
// Feature 182 is building 055 in the model catalogue. Its first-floor east
// entrance is documented, while the two runs, landing sizes and door axis are fitted.
const prefix = '055-face-1-055-east-entry-photo-association-provisional-';
const upper = prefix + '055-ramp-3.3-0.2', lower = prefix + '055-ramp-3.3-1.96';
const box = prefix + 'box', rail = prefix + 'cyl8_1';
const porchFaces = new Map();
const near = (a, b) => Math.abs(a - b) < .002;

// Retained base packages have .30 m of level slab projecting onto the upper
// run. Keep the opposite edge and bring its right edge to the head of the slope.
function fitLanding(key, rows) {
  if (key !== box) return false;
  for (let i = 0; i < rows.length; i += 28) {
    const m = rows.subarray(i, i + 16), w = Math.hypot(m[0], m[2]);
    if (rows[i+21] !== 182 || !near(w, 6.4) || !near(m[5], .72) || !near(Math.hypot(m[8], m[10]), 1.64)) continue;
    for (const j of [0, 2]) {
      m[12+j] -= .15 * m[j] / w;
      m[j] *= 6.1 / w;
    }
    return true;
  }
  return false;
}

function collect(key, geometry, rows, Y, court, wall, paving) {
  if (key !== upper && key !== lower && key !== box && key !== rail) return;
  const v = geometry().v;
  for (let i = 0; i < rows.length; i += 28) {
    if (rows[i+21] !== 182) continue;
    const m = rows.subarray(i, i+16);
    // The two canopy panels share this stone box batch. Register only boxes
    // sitting on the building datum. The continuous top rails cover all posts.
    if (key === box && !near(m[13]-m[5]/2, Y.CampusTerrain.objectHeight(182, m[12], m[14]))) continue;
    if (key === rail && near(m[5], 1)) continue;
    const depth = Math.hypot(m[8], m[10]);
    const porch = key === upper ? 'upper' : key === box && near(depth, 1.64) ? 'landing'
                : key === box && near(depth, 3.06) ? 'turn' : null;
    const corners = new Map();
    for (let j = 0; j < v.length; j += 24) {
      const tri = [0,8,16].map(k => Y.M.apply(m, [v[j+k],v[j+k+1],v[j+k+2],1]).slice(0,3));
      if (key === rail) { wall(182, tri); continue; }
      const n = Y.M.cross(Y.M.sub(tri[1],tri[0]),Y.M.sub(tri[2],tri[0])), len = Math.hypot(...n);
      if (!len) continue;
      if (n[1] > .98*len) {
        if (porch) {
          court(182, tri);
          for (const [x,,z] of tri) corners.set(x+','+z, [x,z]);
        }
        paving(tri);
      } else if (Math.abs(n[1]) < .01*len) wall(182, tri);
    }
    if (corners.size) {
      const ring = [...corners.values()];
      const x = ring.reduce((sum, p) => sum+p[0], 0)/ring.length;
      const z = ring.reduce((sum, p) => sum+p[1], 0)/ring.length;
      ring.sort((a,b) => Math.atan2(a[1]-z,a[0]-x)-Math.atan2(b[1]-z,b[0]-x));
      porchFaces.set(porch, {pickId:182, ring:[...ring, ring[0]]});
    }
  }
}

// The source polygon follows the eave, .55 m beyond the wall. Restrict the
// exception to the exterior landing and the wall-side run and turn, backed
// entirely by their registered tops. It stops outside the closed east wall.
function areas() { return [...porchFaces.values()]; }
module.exports = {prefix, fitLanding, collect, areas};
