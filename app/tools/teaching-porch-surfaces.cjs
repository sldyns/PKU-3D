'use strict';

// Outline the actual public floor through the open south gate of Jingchunyuan
// 75 and up to its middle passage, and the recessed Daya Hall threshold. The
// Guanghua steps already sit outside the mapped glass wall.
function areas() {
  function area(id, origin, rotation, ring) {
    const c = Math.cos(rotation), s = Math.sin(rotation);
    return {pickId: id, ring: [...ring, ring[0]].map(([x,z]) =>
      [origin[0] + c*x + s*z, origin[1] - s*x + c*z])};
  }
  const west = [[17.152,36.482],[17.152,39.548],[17.702,39.548],[17.702,51.698],
    [18.102,51.698],[18.102,59.75],[18.76,59.75],[18.76,61.047]];
  return [
    area(24, [2.391,-429.459], Math.atan2(5.452,38.389),
      [...west, ...west.slice().reverse().map(([x,z]) => [38.8-x,z])]),
    area(55, [-385.445,-110.479], Math.atan2(-.244,59.775),
      [[28.116,-2.193],[31.660,-2.193],[31.660,.618],[31.575,.618],
       [31.575,.984],[28.201,.984],[28.201,.618],[28.116,.618]])
  ];
}

const foundationFloor = new Set(['010-gate-passage-path','010-court-axis-path',
  '010-inner-stair-1','010-inner-stair-2','010-inner-stair-3','010-inner-platform']);
const approach = new Set(['010-approach-bed','010-approach-slabs','010-approach-borders']);
const rail = new Set(['016-small-stairs-cyl8_1','016-small-stairs-016-stair-rail-infill-cyl8_1']);
const close = (a,b) => Math.abs(a-b) < .002;
function collect(key, geometry, rows, Y, floor, wall, paving) {
  const foundation = foundationFloor.has(key), approachFloor = approach.has(key);
  const outerGate = key === 'box', daya = key === '016-north-daya-door-box';
  const dayaStep = key === '016-small-stairs-box', dayaRail = rail.has(key);
  const arc = key === '027-west-lobby-steps-cap', glass = key === '027-west-lobby-glass';
  const arcRail = key === 'cyl8_1';
  if (!(foundation || approachFloor || outerGate || daya || dayaStep || dayaRail || arc || glass || arcRail)) return;
  let vertices;
  for (let i = 0; i < rows.length; i += 28) {
    const owner = rows[i+21], material = rows[i+20];
    let obstacle = dayaRail || glass || arcRail;
    if (outerGate || foundation || approachFloor) {
      if (owner !== 24) continue;
      if (outerGate) {
        if (material !== 20) continue;
        const width = Math.hypot(rows[i],rows[i+2]), height = rows[i+5];
        const sill = close(width,2.75) && close(height,.15);
        const leaf = close(width,.72) && close(height,2.67);
        const panel = close(width,.66) && close(height,3.04);
        if (!(sill || leaf || panel)) continue;
        obstacle = leaf || panel;
      }
    } else if (daya || dayaStep || dayaRail) {
      if (owner !== 55) continue;
      if (daya) {
        // The stone sill and the closed leaves share this box bucket.
        obstacle = material !== 24;
        if (obstacle && (material !== 20 || !close(rows[i+5],.68))) continue;
      }
    } else if (owner !== 100 || (arcRail && rows[i+23] !== 65)) continue;
    vertices ??= geometry().v;
    const m = rows.subarray(i,i+16);
    for (let j = 0; j < vertices.length; j += 24) {
      // Authored arc heights are relative to the common instance datum. Its
      // roof and cap share the stone with the six .14 m risers.
      if (arc && vertices[j+1] > .841) continue;
      const tri = [0,8,16].map(k => Y.M.apply(m,
        [vertices[j+k],vertices[j+k+1],vertices[j+k+2],1]).slice(0,3));
      const n = Y.M.cross(Y.M.sub(tri[1],tri[0]),Y.M.sub(tri[2],tri[0]));
      const length = Math.hypot(...n);
      if (obstacle) {
        if (length && Math.abs(n[1]) < .85*length) wall(owner,tri);
      } else if ((arc || dayaStep || foundation && key.startsWith('010-inner-')) &&
                 length && Math.abs(n[1]) < .01*length) {
        wall(owner,tri);
      } else if (n[1] > .99*length) {
        if (arc || approachFloor) paving(tri);
        else floor(owner,tri);
      }
    }
  }
}
module.exports = {areas, collect};
