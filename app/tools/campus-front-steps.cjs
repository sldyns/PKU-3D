'use strict';

// These exterior runs already have structural meshes in the scene. Add their
// upward faces to ordinary paving so that the footprint still closes each door.
const residences = new Map([
  ['019', 80], ['020', 81], ['021', 82], ['022', 83], ['023', 84], ['024', 85],
  ['025', 86], ['036', 129], ['037', 130], ['038', 131], ['039', 132],
  ['044', 139], ['045', 140], ['046', 141], ['098', 315]
]);
const frontSurfaces = new Map([
  ['science3-entry8-apron', 8], ['science3-entry8-step', 8], ['science3-entry8-landing', 8],
  ['v30-foreign104-entry-restored-v16-west-flank-step', 104], ['v30-foreign104-entry-landing-box', 104],
  ['v37-nong-south-entry-step', 133],
  ['061-entrance-061-entry-steps-box', 193]
]);
// The photographed south doorway of the Foreign Languages Building is recessed
// behind the mapped footprint. Use the centreline and bearing of its fitted
// landing, stopping just outside the existing red door frame.
function areas() {
  const centre = [-355.712, -185.018], angle = Math.atan2(.0686, 3.6255);
  const world = ([x, z]) => [centre[0] + x * Math.cos(angle) + z * Math.sin(angle),
                             centre[1] - x * Math.sin(angle) + z * Math.cos(angle)];
  const ring = [[-1.67, -.33], [1.67, -.33], [1.67, 2.54], [-1.67, 2.54], [-1.67, -.33]];
  return [{pickId: 104, ring: ring.map(world)}];
}
const ramp = '020-entrance-42-ramp';
function collect(key, geometry, rows, Y, court, _wall, paving) {
  const residence = residences.get(key.slice(0, 3));
  const entry = residence && /^(?:\d{3}-entrance-|039-facade-\d+-039-entrance-)/.test(key);
  const box = (entry && key.endsWith('-box')) || key === '025-separate-narrow-stair-box';
  const apron = entry && key.endsWith('-fitted-apron');
  const owner = box || apron || key === ramp ? residence : frontSurfaces.get(key);
  if (!owner) return;
  const v = geometry().v;
  for (let i = 0; i < rows.length; i += 28) {
    if (rows[i + 21] !== owner) continue;
    const m = rows.subarray(i, i + 16);
    if (box) {
      // A few entrance batches also contain a canopy, metalwork and posts.
      // The stone landings and risers all begin at the building's local datum.
      const base = Y.CampusTerrain.objectHeight(owner, m[12], m[14]);
      if (rows[i + 20] !== 24 || Math.abs(m[13] - m[5] / 2 - base) > .002 || m[5] > .76) continue;
    }
    // Shaoyuan No. 3 has thin joint strips and nosings in the step batch.
    if (owner === 193 && (rows[i + 20] !== 21 || Math.hypot(m[8], m[10]) < 2)) continue;
    for (let j = 0; j < v.length; j += 24) {
      const tri = [0, 8, 16].map(k => Y.M.apply(m, [v[j+k], v[j+k+1], v[j+k+2], 1]).slice(0, 3));
      const normal = Y.M.cross(Y.M.sub(tri[1], tri[0]), Y.M.sub(tri[2], tri[0]));
      if (normal[1] <= .95 * Math.hypot(...normal)) continue;
      if (owner === 104) court(owner, tri);
      paving(tri);
    }
  }
}
module.exports = { collect, areas };
