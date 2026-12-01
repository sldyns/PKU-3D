'use strict';

const owner = 876;
const boxes = '151-west-exterior-stair-box';
const rails = '151-west-exterior-stair-cyl8_1';
const headWall = '151-body-14-box';

// The 2017 west view shows a solid red flight beside the two-storey wall.
// In the registered model the .12 m building plinth is counted again in the
// first riser. Fit the sixteen rises between the drawn lawn and the unchanged
// top. The last box also carries the short landing to the facade return.
function fitSteps(key, rows, Y) {
  if (key !== boxes) return false;
  const treads = [];
  for (let i = 0; i < rows.length; i += 28) {
    if (rows[i+21] === owner && rows[i+20] === 24) treads.push(rows.subarray(i, i+16));
  }
  if (treads.length !== 16) return false;
  treads.sort((a, b) => a[5] - b[5]);
  const first = treads[0], last = treads.at(-1);
  const depth = Math.hypot(last[8], last[10]);
  if (Math.abs(depth - (7 / 16 + .015)) > .001) return false;
  const toeX = first[12] - first[8] / 2, toeZ = first[14] - first[10] / 2;
  const terrain = Y.CampusTerrain;
  // Lawn 851 is .08 m above its terrain mesh at the foot of the flight.
  const toe = terrain.ground(toeX, toeZ) + .08 - terrain.objectHeight(owner, toeX, toeZ);
  const top = last[13] + last[5] / 2;
  for (let i = 0; i < treads.length - 1; i++) {
    const m = treads[i], bottom = m[13] - m[5] / 2;
    const height = toe + (top - toe) * (i + 1) / treads.length - bottom;
    m[5] = height;
    m[13] = bottom + height / 2;
  }
  // The native west return (segment 14) crosses local z=11.192 at the
  // stair centre. Abut it with 4 mm of overlap across the width of the slab.
  const extension = 11.196 - (3.65 + 7 + .015 / 2);
  for (const j of [8, 10]) {
    const along = last[j] / depth;
    last[j+4] += along * extension / 2;
    last[j] += along * extension;
  }
  return true;
}

function collect(key, geometry, rows, Y, court, wall, paving) {
  if (key !== boxes && key !== rails && key !== headWall) return;
  const v = geometry().v;
  for (let i = 0; i < rows.length; i += 28) {
    if (rows[i+21] !== owner) continue;
    const tread = key === boxes && rows[i+20] === 24;
    const m = rows.subarray(i, i+16);
    for (let j = 0; j < v.length; j += 24) {
      const tri = [0,8,16].map(k => Y.M.apply(m, [v[j+k],v[j+k+1],v[j+k+2],1]).slice(0,3));
      if (tread) {
        // Unit box faces carry the same normal on all three vertices. Use
        // native tops as floors and the four closed vertical sides as walls.
        if (v[j+4] > .99) paving(tri);
        else if (Math.abs(v[j+4]) < .01) wall(owner, tri);
      } else {
        // Includes both sloping handrails, their eighteen posts and the
        // opaque or glazed facade directly ahead of the last step.
        wall(owner, tri);
      }
    }
  }
}

// All sixteen floors are outside the mapped building envelope.
function areas() { return []; }
module.exports = {fitSteps, collect, areas};
