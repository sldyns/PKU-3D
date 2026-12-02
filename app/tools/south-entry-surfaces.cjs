'use strict';

// Read the terrain-placed packets. These batches mix load-bearing stone with
// doors, frames, hidden stair infill and, at Jingchun 81, two side stones.
const stationBoxes = '042-annex-south-entry-box';
const stationFront = '042-west-annex-facade-18-box';
const stationStairs = 'south-gate-station-stairs', stationCheeks = 'south-gate-station-cheeks';
const parts = new Map([
  [stationBoxes, 137], ['south-gate-station-annex-base', 137], [stationFront, 137], [stationStairs, 137], [stationCheeks, 137],
  ['071-stairs-box', 254], ['071-portico-box', 254],
  ['071-portico-071-doorway-glazing-box', 254],
  ['071-stairs-071-stair-cheek--1', 254], ['071-stairs-071-stair-cheek-1', 254],
  ['079-entrance-door-box', 283], ['079-entrance-landing-box', 283],
  ['079-entrance-posts-cyl12_1', 283], ['079-main-west-079-gallery-box', 283],
  ['079-main-west-079-columns-cyl12_1', 283], ['079-main-west-079-columns-box', 283],
  ['079-main-west-079-wall-box', 283], ['079-main-west-north-flank-079-wall-box', 283],
  ['079-main-west-south-flank-079-wall-box', 283],
  ['401-steps-box', 401], ['401-court-wall-box', 401], ['401-jamb-box', 401],
  ['401-door-frame-box', 401], ['401-closed-leaves-box', 401],
  ['huaining79-steps', 402], ['huaining79-threshold', 402], ['huaining79-gate-leaf', 402],
  ['huaining79-jamb', 402], ['huaining79-stone', 402], ['huaining79-step-edging', 402],
  ['huaining79-west-masonry', 402], ['huaining79-east-masonry', 402]
]);
const porches = new Map();

function role(key, m, base) {
  const material = m[20], height = m[5];
  if (key === stationBoxes) {
    const width = Math.hypot(m[0], m[2]), depth = Math.hypot(m[8], m[10]);
    const near = (a, b) => Math.abs(a - b) < .001;
    if (near(width, 3.1) && near(depth, 2.1) && near(height, .45)) return 'porch';
    return height > 2 ? 'wall' : null;
  }
  if (key === stationFront) {
    // Only upright masonry, frames and glazing close this street-facing wall.
    // The thin horizontal sill is level with the recessed landing.
    return height > .5 ? 'wall' : null;
  }
  if (key === stationStairs) return 'paving';
  if (key === stationCheeks) return 'cheek';
  if (key === 'huaining79-step-edging') return 'incline';
  if (key === '071-stairs-box' || key === 'huaining79-steps' || key === 'huaining79-threshold') return 'paving';
  if (key === '071-portico-box' && material === 21) return 'porch';
  if (key === '079-entrance-door-box' && material === 10) return 'paving';
  if (key === '079-entrance-landing-box' && Math.abs(height - .80) < .001) return 'paving';
  if (key === '079-main-west-079-gallery-box') {
    // The same bucket repeats this slab at each storey and includes the rails.
    return material === 24 && Math.abs(m[13] + height/2 - base - .80) < .001 ? 'porch' : null;
  }
  if (key === '401-steps-box' && height <= .321) return 'paving';
  return 'wall';
}

function collect(key, geometry, rows, Y, court, wall, paving) {
  const owner = parts.get(key);
  if (!owner) return;
  const v = geometry().v;
  for (let i = 0; i < rows.length; i += 28) {
    const m = rows.subarray(i, i + 28);
    if (m[21] !== owner) continue;
    const base = Y.CampusTerrain.objectHeight(owner, m[12], m[14]);
    const kind = role(key, m, base);
    if (!kind || m[13] - Math.abs(m[5])/2 > base + 2.9) continue;
    if (kind === 'porch') {
      const ring = [[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5],[-.5,-.5]].map(([x,z]) =>
        [m[12] + x*m[0] + z*m[8], m[14] + x*m[2] + z*m[10]]);
      porches.set(owner, {pickId:owner, ring});
    }
    for (let j = 0; j < v.length; j += 24) {
      const tri = [0,8,16].map(k => Y.M.apply(m, [v[j+k],v[j+k+1],v[j+k+2],1]).slice(0,3));
      const normal = Y.M.cross(Y.M.sub(tri[1],tri[0]), Y.M.sub(tri[2],tri[0]));
      const length = Math.hypot(...normal);
      if (kind !== 'wall' && normal[1] > (kind === 'cheek' ? .90 : kind === 'incline' ? .96 : .999)*length) {
        if (key === stationBoxes && kind === 'porch') {
          // The landing box and stair mesh store their transforms separately.
          // Cover their shared level edge after Float32 packing at campus scale.
          const dz=.0005/Math.hypot(m[8],m[10]);
          for (let k=0;k<3;k++) if (v[j+8*k+2]>0) {
            tri[k][0]+=dz*m[8]; tri[k][2]+=dz*m[10];
          }
        }
        if (kind === 'porch') court(owner, tri);
        paving(tri);
      } else if (Math.abs(normal[1]) < .01*length) {
        wall(owner, tri);
      }
    }
  }
}

module.exports = {collect, areas: () => Array.from(porches.values())};
