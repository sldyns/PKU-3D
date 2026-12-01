'use strict';

// The east arch has one exterior flight, a level landing and a closed recess.
// These coordinates are in the retained arch frame in firstgym-entry161.js.
const prefix = 'firstgym-entry161-';
const stair = prefix + 'stair';
const barriers = new Set(['stone-side', 'recess', 'jamb-0', 'jamb-1'].map(s => prefix + s));
const portalHalf = 1.125, facade = -.07;
let porch;

function collect(key, geometry, rows, Y, court, wall) {
  if (key !== stair && !barriers.has(key)) return;
  const v = geometry().v;
  for (let i = 0; i < rows.length; i += 28) {
    if (rows[i + 21] !== 115) continue;
    const m = rows.subarray(i, i + 16);
    const world = p => Y.M.apply(m, [...p, 1]).slice(0, 3);
    let left = Infinity, right = -Infinity, front = -Infinity;
    let rear = Infinity, landingFront = -Infinity;
    for (let j = 0; j < v.length; j += 24) {
      const tri = [0, 8, 16].map(k => [v[j+k], v[j+k+1], v[j+k+2]]);
      if (key !== stair) {
        wall(115, tri.map(world));
        continue;
      }
      const [a,b,c] = tri;
      const n = Y.M.cross(Y.M.sub(b,a), Y.M.sub(c,a));
      if (n[1] > 0 && a[1] === b[1] && a[1] === c[1]) {
        for (const [x,y,z] of tri) {
          left = Math.min(left,x); right = Math.max(right,x);
          front = Math.max(front,z);
          if (y === 0) {
            rear = Math.min(rear,z);
            landingFront = Math.max(landingFront,z);
          }
        }
        if (a[1] !== 0) court(115, tri.map(world));
      } else if (a[0] === b[0] && a[0] === c[0]) {
        // The outside stair cheeks are solid from the ground to each nosing.
        wall(115, tri.map(world));
      }
    }
    if (key !== stair) continue;
    if (!(rear < facade && facade < landingFront && landingFront < front && left < -portalHalf && right > portalHalf)) {
      throw Error('First Gym east landing no longer matches the retained arch');
    }
    // The stone slab extends under the facade on either side of the arch.
    // Its public top ends at the facade there and reaches the rear only within the recess.
    function landing(l,r,near,far) {
      const quad = [[l,0,near],[l,0,far],[r,0,far],[r,0,near]].map(world);
      court(115,[quad[0],quad[1],quad[2]]);
      court(115,[quad[0],quad[2],quad[3]]);
    }
    landing(left,right,facade,landingFront);
    landing(-portalHalf,portalHalf,rear,facade);
    const ring = [[left,front],[right,front],[right,facade],[portalHalf,facade],
      [portalHalf,rear],[-portalHalf,rear],[-portalHalf,facade],[left,facade],[left,front]];
    porch = {pickId:115, ring:ring.map(([x,z]) => {
      const p = world([x,0,z]); return [p[0],p[2]];
    })};
  }
}

module.exports = {collect, areas:() => porch ? [porch] : []};
