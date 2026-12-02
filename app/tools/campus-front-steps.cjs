'use strict';
const dorm43 = require('./dorm43-east-ramp.cjs');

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
  ['061-entrance-061-entry-steps-box', 193],
  ['061-entrance-approach-paving', 193],
  ['entry83-872-hotwater-east-platform', 872]
]);
// Each flight and its landing are separate named solids in the retained scene.
for (const [prefix, count, owner] of [
  // The west flight climbs straight to the glass doors. The narrow north
  // flight runs along the facade and turns on its landing to face the doors.
  ['f389-', 10, 389], ['f389-n133-', 12, 389],
  ['changchun871-north-', 5, 871], ['changchun871-west-', 5, 871], ['changchun871-east-', 5, 871],
  ['entry83-872-north-lobby-', 3, 872], ['entry83-872-east-corridor-', 3, 872],
  ['entry83-872-north-hotwater-west-', 3, 872]
]) {
  frontSurfaces.set(prefix + 'landing', owner);
  for (let i = 0; i < count; i++) frontSurfaces.set(prefix + 'step-' + i, owner);
}
const foreignBarriers = new Set([
  'f389-door-glass', 'f389-n133-leaf-east', 'f389-n133-leaf-west',
  'f389-n133-east-fixed', 'f389-n133-west-fixed', 'cyl8_1'
]);
// The photographed south doorway of the Foreign Languages Building is recessed
// behind the mapped footprint. Use the centreline and bearing of its fitted
// landing, stopping just outside the existing red door frame.
function areas() {
  const centre = [-355.712, -185.018], angle = Math.atan2(.0686, 3.6255);
  const world = ([x, z]) => [centre[0] + x * Math.cos(angle) + z * Math.sin(angle),
                             centre[1] - x * Math.sin(angle) + z * Math.cos(angle)];
  const ring = [[-1.67, -.33], [1.67, -.33], [1.67, 2.54], [-1.67, 2.54], [-1.67, -.33]];
  // The middle of Weili's landing reaches behind the mapped facade. Only
  // admit the stone threshold between its two fitted door jambs.
  const weili = [[-1.18,-.20],[1.18,-.20],[1.18,.45],[-1.18,.45],[-1.18,-.20]];
  const r = .06522232487687138, c = Math.cos(r), s = Math.sin(r);
  const fittedDoor = weili.map(([x,z]) => [32.876939907591336 + x*c + z*s, -20.645851670175443 - x*s + z*c]);
  return [{pickId: 104, ring: ring.map(world)}, ...dorm43.areas(), {pickId: 199, ring: fittedDoor}];
}
const westRamp = '043-west-entry-apron-043-west-ramp-slope';
const eastDorm = '055-face-1-055-east-entry-photo-association-provisional-055-ramp-3.3-';
const legacyInclines = new Map([
  [westRamp, 138], [eastDorm + '0.2', 182], [eastDorm + '1.96', 182],
  ['064-entry-approach-064-entrance-incline', 224]
]);

// Retained base packets precede the repairs to the source building models.
// Flip only the two sloping tread triangles. Preserve their diagonal, UVs,
// positions and side panels in each building's own coordinate frame.
function correctedIncline(key, rows, geometry) {
  const owner = legacyInclines.get(key);
  if (!owner || rows.length !== 28 || rows[21] !== owner) return null;
  const original = geometry(), src = original.v;
  let v;
  // All four authored meshes start with the tread quad.
  for (let i = 0; i < Math.min(48, src.length); i += 24) {
    const dx = src[i+8] - src[i], dz = src[i+10] - src[i+2];
    const ex = src[i+16] - src[i], ez = src[i+18] - src[i+2];
    if (dz*ex - dx*ez >= 0 || src[i+4] > -.95) continue;
    if (!v) v = Float32Array.from(src);
    for (const [to, from] of [[0,0],[8,16],[16,8]]) {
      for (let k = 0; k < 8; k++) v[i+to+k] = src[i+from+k] * (k >= 3 && k <= 5 ? -1 : 1);
    }
  }
  return v ? {...original, v} : null;
}

const sportsPaving = '043-road-entry-paving';
const sportsBox = '043-west-entry-apron-box';
const sportsRail = '043-west-entry-apron-cyl8_1';
function collectWestSportsEntry(key, geometry, rows, Y, wall, paving) {
  const v = geometry().v;
  for (let i = 0; i < rows.length; i += 28) {
    if (rows[i+21] !== 138) continue;
    const m = rows.subarray(i, i+16);
    const rail = key === sportsRail || key === sportsBox && Math.abs(m[5]-.9) < .001;
    // The over-door canopy is in the same batch as the landing and steps.
    if (key === sportsBox && Math.abs(m[5]-.18) < .001) continue;
    for (let j = 0; j < v.length; j += 24) {
      const tri = [0,8,16].map(k => Y.M.apply(m, [v[j+k],v[j+k+1],v[j+k+2],1]).slice(0,3));
      const normal = Y.M.cross(Y.M.sub(tri[1],tri[0]),Y.M.sub(tri[2],tri[0]));
      if (!rail && normal[1] > .95*Math.hypot(...normal)) paving(tri);
      if (rail || key === sportsBox) wall(138, tri);
    }
  }
}
const ramp = '020-entrance-42-ramp';
const libraryIncline = '064-entry-approach-064-entrance-incline';
const libraryPorch = '064-south-porch-box';
const libraryBarriers = new Set([
  '064-entry-approach-box', '064-entry-approach-cyl8_1',
  '064-revolving-entrance-064-revolving-clear-0', '064-revolving-entrance-064-revolving-clear-1',
  '064-revolving-entrance-064-revolving-clear-2', '064-revolving-fixed-drum-064-fixed-drum-clear-east',
  '064-revolving-fixed-drum-064-fixed-drum-clear-west'
]);
function collect(key, geometry, rows, Y, court, wall, paving) {
  if (key === westRamp || key === sportsPaving || key === sportsBox || key === sportsRail) {
    collectWestSportsEntry(key, geometry, rows, Y, wall, paving);
    return;
  }
  if (key.startsWith(dorm43.prefix)) return dorm43.collect(key, geometry, rows, Y, court, wall, paving);
  const residence = residences.get(key.slice(0, 3));
  const entry = residence && /^(?:\d{3}-entrance-|039-facade-\d+-039-entrance-)/.test(key);
  const box = (entry && key.endsWith('-box')) || key === '025-separate-narrow-stair-box';
  const apron = entry && key.endsWith('-fitted-apron');
  const library = key === libraryIncline || key === libraryPorch || libraryBarriers.has(key);
  const owner = library ? 224 : foreignBarriers.has(key) ? 389 : box || apron || key === ramp ? residence : frontSurfaces.get(key);
  if (!owner) return;
  const v = geometry().v;
  for (let i = 0; i < rows.length; i += 28) {
    if (rows[i + 21] !== owner) continue;
    const m = rows.subarray(i, i + 16);
    let barrier = libraryBarriers.has(key) || foreignBarriers.has(key);
    if (owner === 389 && key === 'cyl8_1') {
      // Only the metal rails of the two entrance flights, below the upper
      // stair bays and roof. Beam origins are the first endpoints.
      const base = Y.CampusTerrain.objectHeight(owner, m[12], m[14]);
      if (rows[i + 20] !== 29 || m[13] - base > 3.56) continue;
    }
    if (key === libraryPorch) {
      const base = Y.CampusTerrain.objectHeight(owner, m[12], m[14]);
      // The single broad slab carries visitors. Only the low masonry piers
      // beside it obstruct the visitor, below the overhead terrace and rail.
      if (m[13] - base > 3.5) continue;
      barrier = Math.abs(Math.hypot(m[0], m[2]) - 23.06) > .002;
    }
    if (box) {
      // A few entrance batches also contain a canopy, metalwork and posts.
      // The stone landings and risers all begin at the building's local datum.
      const base = Y.CampusTerrain.objectHeight(owner, m[12], m[14]);
      if (rows[i + 20] !== 24 || Math.abs(m[13] - m[5] / 2 - base) > .002 || m[5] > .76) continue;
    }
    // Shaoyuan No. 3 has thin joint strips and nosings in the step batch.
    if (key === '061-entrance-061-entry-steps-box' && (rows[i + 20] !== 21 || Math.hypot(m[8], m[10]) < 2)) continue;
    for (let j = 0; j < v.length; j += 24) {
      const tri = [0, 8, 16].map(k => Y.M.apply(m, [v[j+k], v[j+k+1], v[j+k+2], 1]).slice(0, 3));
      const normal = Y.M.cross(Y.M.sub(tri[1], tri[0]), Y.M.sub(tri[2], tri[0]));
      if (barrier || (key === libraryPorch || owner === 389) && Math.abs(normal[1]) < .05 * Math.hypot(...normal)) {
        wall(owner, tri);
        continue;
      }
      if (normal[1] <= .95 * Math.hypot(...normal)) continue;
      if (owner === 104) court(owner, tri);
      paving(tri);
    }
  }
}
// The east and west approaches to Jingyuan Two stop on opposite sides of
// its closed red leaves. The court-side ramp has two differently inclined
// original top triangles, both of which meet the high edge of the landing.
const courtFloors = new Map([
  ['weili199-paved-apron',199], ['weili199-step',199], ['weili199-landing',199], ['weili199-door-threshold',199],
  ['jingyuan166-gate159-step-0',166], ['jingyuan166-gate159-step-1',166], ['jingyuan166-gate159-step-2',166],
  ['jingyuan166-gate159-landing',166], ['jingyuan166-gate159-court-walk',166], ['144-61a-north-steps',869],
  ...['outer-tread','landing','red-sill','inner-paving'].map(k=>['jingyuan-five-'+k,169])
]);
const courtBarriers = new Map([
  ...['door-leaf','door-panel','door-jamb','door-meeting-stile','door-stile','door-rail'].map(k => ['weili199-'+k,199]),
  ...['leaf','lower-rail','jamb','collar','pier','pier-foot','wall','wall-cap','fence','fence-head'].map(k => ['jingyuan166-gate159-'+k,166]),
  ['144-61a-north-entry',869], ['144-61a-entry-divider',869], ['jingyuan-five-stone-pillows',169]
]);
// These two open gateways lie across the gap in their U-shaped building
// footprints. Their dedicated box batches also contain overhead roof trim.
const openGates = new Map([['jingyuan165-gate-box',165], ['jingyuan169-gate-box',169]]);
function collectCourtyardEntries(key, geometry, rows, Y, court, wall, paving) {
  const surface = courtFloors.get(key), gate = openGates.get(key);
  const owner = surface || courtBarriers.get(key) || gate;
  if (!owner) return;
  const v = geometry().v;
  for (let i = 0; i < rows.length; i += 28) {
    if (rows[i+21] !== owner) continue;
    const m = rows.subarray(i,i+16);
    const floor = surface;
    if (gate) {
      const base = Y.CampusTerrain.objectHeight(owner,m[12],m[14]);
      // Both pier assemblies start on the building datum. The brick runs
      // flanking No. 5 sit on 21 cm footings, with 1 cm of overlap.
      if (m[13] - m[5]/2 > base + .201) continue;
      // The former 13 cm sill is enclosed by the new entrance platform.
      if (owner === 169 && rows[i+20] === 10 && Math.abs(m[5]-.13) < .001) continue;
    }
    for (let j = 0; j < v.length; j += 24) {
      const tri = [0,8,16].map(k => {
        const x = v[j+k], z = v[j+k+2];
        const p = Y.M.apply(m,[x,v[j+k+1],z,1]).slice(0,3);
        // Both five-tread runs use adjoining, equal-width boxes. Their
        // separately rounded Float32 centres can leave a micrometre slit
        // exactly on a shared nosing. Use the next tread's actual near edge
        // for the plan seam while keeping each tread's original height.
        if ((key === '144-61a-north-steps' || key === 'weili199-step') && z === .5 &&
            i+28 < rows.length && rows[i+49] === owner) {
          const next = rows.subarray(i+28,i+44);
          p[0] = next[12]+x*next[0]-.5*next[8];
          p[2] = next[14]+x*next[2]-.5*next[10];
        }
        return p;
      });
      const n = Y.M.cross(Y.M.sub(tri[1],tri[0]),Y.M.sub(tri[2],tri[0])), length = Math.hypot(...n);
      if (!length) continue;
      if (floor && n[1] > .85*length) {
        paving(tri);
        if (key === 'weili199-landing' || key === 'weili199-door-threshold') court(owner,tri);
      } else if (Math.abs(n[1]) < .02*length) wall(owner,tri);
    }
  }
}
function fifthGateGuide(graph,walkways,gradedRoute) {
  const edge=graph.edges.find(e=>e.source==='way/1192032415');
  if(!edge) return {};
  const {pavingFaces}=require('./red-lake-guides.cjs').surfaceGeometry;
  const {onFinishedPaving}=require('./teaching-health-guides.cjs');
  // The west entrance is on the straight approach. Limit the support lookup
  // to the gate's step, sill and inner paving, preserving the rest of the road.
  const faces=pavingFaces(walkways,[-127.4,177.1,-123.3,180.7]);
  faces.sort((a,b)=>Math.max(...b.tri.map(p=>p[1]))-Math.max(...a.tri.map(p=>p[1])));
  const mesh=gradedRoute(edge.id),xyz=[];
  for(let i=0;i<mesh.length;i+=8)xyz.push([mesh[i],mesh[i+1],mesh[i+2]]);
  return {[edge.id]:onFinishedPaving(xyz,faces)};
}
module.exports = { collect, areas, correctedIncline, collectCourtyardEntries, fifthGateGuide };
