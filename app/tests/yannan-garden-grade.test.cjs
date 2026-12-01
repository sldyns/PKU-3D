const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const app = process.env.PKU_APP_ROOT || path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(app, file), 'utf8');
const context = vm.createContext({ YY: {}, Math, Float32Array, Set, Map });
for (const name of ['math', 'geometry', 'campus-terrain']) {
  vm.runInContext(read('src/' + name + '.js'), context);
}
const { CampusTerrain: terrain, Geo } = context.YY;
const relief = JSON.parse(read('data/campus-relief.json'));
terrain.configure(relief);
const features = JSON.parse(read('data/campus.json')).features;
const feature = id => features.find(f => f.properties.pickId === id);

function near(actual, expected, tolerance = .003) {
  assert.ok(Math.abs(actual - expected) < tolerance, `${actual} should be within ${tolerance} m of ${expected}`);
}

function along(line, station, offset = 0) {
  for (let i = 1; i < line.length; i++) {
    const [x, z] = line[i - 1];
    const dx = line[i][0] - x, dz = line[i][1] - z;
    const length = Math.hypot(dx, dz);
    if (station <= length) return [x + (dx * station - dz * offset) / length, z + (dz * station + dx * offset) / length];
    station -= length;
  }
  return line.at(-1);
}

function renderedTop(vertices, x, z) {
  let top = -Infinity;
  for (let i = 0; i < vertices.length; i += 24) {
    const v = vertices;
    const dx1 = v[i+8]-v[i], dz1 = v[i+10]-v[i+2], dx2 = v[i+16]-v[i], dz2 = v[i+18]-v[i+2];
    const det = dx1*dz2 - dx2*dz1;
    if (Math.abs(det) < 1e-8) continue;
    const dx = x-v[i], dz = z-v[i+2], a = (dx*dz2-dz*dx2)/det, b = (dx1*dz-dz1*dx)/det;
    if (a >= -1e-6 && b >= -1e-6 && a+b <= 1.000001) {
      top = Math.max(top, v[i+1] + a*(v[i+9]-v[i+1]) + b*(v[i+17]-v[i+1]));
    }
  }
  return top;
}

test('all three garden approaches carry the paved surface and walking height through the turn', () => {
  const north = feature(234).geometry.coordinates, south = feature(465).geometry.coordinates;
  for (const [line, length, rise] of [[north, 65, 1.70], [[...north].reverse(), 33, .94], [[...south].reverse(), 46.0, .71]]) {
    const y = .034;
    const pavement = terrain.warp('footpaths-pond-garden', Geo.ribbon(line, 2, y)).v;
    near(terrain.height(...along(line, length)) - terrain.height(...line[0]), rise, .045);
    for (const offset of [-.70, 0, .70]) {
      let previous = terrain.height(...along(line, .25, offset));
      for (let s = .50; s < length; s += .25) {
        const p = along(line, s, offset), h = terrain.walkHeight(...p);
        near(h, terrain.height(...p), 1e-8);
        near(renderedTop(pavement, ...p), h+y, .001);
        // Include both paved lanes at the turn. A change of segment changes
        // the offset direction, so the two successive samples can be >25 cm apart.
        assert.ok(Math.abs(h-previous) < .058, 'a quarter-metre sample crossed a ledge');
        previous = h;
      }
    }
  }
});

test('the residential foundations rise together while the union office remains level with the alley', () => {
  const oldMetres = new Map([[5,4.69],[258,3.85],[259,3.98],[260,4.30],[261,4.21],[262,4.51],
    [263,4.05],[264,4.23],[265,4.45],[266,4.56],[267,4.43],[268,4.50],[269,3.69],
    [801,3.81],[802,3.95],[803,4.18],[804,4.30]]);
  for (const [id, old] of oldMetres) {
    const centre = feature(id).properties.centre;
    near(terrain.objectHeight(id, ...centre), old+.90, .00001);
    near(terrain.height(...centre), old+.90, .060);
  }
  near(terrain.objectHeight(254, -205, 392), 3.97);
  near(terrain.objectHeight(1339, -154.16, 481.4), 4.47);
  near(terrain.height(-139.3, 487.0), 4.48649, .002);
  // The lower passage continues past the office doors before the two
  // bollards at its north end. The stone-edged inner path then climbs.
  near(terrain.height(-134.56, 483.66), 4.50, .01);
  near(terrain.height(-135.23, 472.02), 4.52, .01);
  near(terrain.height(-135.91, 460.37), 5.14, .01);
  near(terrain.height(-128.4, 478.6), 5.41908, .002);
});

test('the outer roads and both faces of the masonry retain the lower soil datum', () => {
  const controls = [
    [-53.94,306.7168], [-195.541,306.511], [-205.0845,392.4015],
    [-133.939,501.11], [-8.7,398], [-30,491], [-120,312], [-184.0,408]
  ];
  const old = [3.72407, 2.90272, 3.96306, 4.61227, 4.44681, 4.83343, 3.76000, 4.05407];
  // Two southern street controls lie in the outer transition of the Yiyuan
  // survey. Interpolate its signed 2 m lattice independently of the baked
  // triangles. All six other controls keep their original absolute datum.
  const field = JSON.parse(read('data/yiyuan-road-survey.json')).boundedRefinement;
  function surveyOffset([x,z], corners) {
    const u = (x-field.origin[0])/field.spacingMetres, v = (z-field.origin[1])/field.spacingMetres;
    const col = Math.floor(u), row = Math.floor(v), dx = u-col, dz = v-row;
    const mm = [row,row+1].flatMap(j => {
      const [first,values] = field.displacementRowsMM[j];
      return [col,col+1].map(i => values[i-first] ?? 0);
    });
    assert.deepEqual(mm, corners);
    return ((1-dz)*((1-dx)*mm[0]+dx*mm[1])+dz*((1-dx)*mm[2]+dx*mm[3]))/1000;
  }
  const shifts = new Map([[3,surveyOffset(controls[3],[25,24,33,31])],
                          [5,surveyOffset(controls[5],[3,3,4,4])]]);
  controls.forEach((p,i) => near(terrain.height(...p), old[i]+(shifts.get(i) ?? 0)));
  // At this uninterrupted east section, inward is west. The existing
  // masonry remains rooted on the street and retains the raised garden soil.
  const wallX = -11.174391 + (385-331.004885)*(-8.822990+11.174391)/(413.502813-331.004885);
  const wall = terrain.height(wallX, 385), street = terrain.height(wallX+.55, 385), garden = terrain.height(wallX-1.25, 385);
  near(wall, street, .06);
  near(garden - wall, .9, .06);
});

test('steep soil remains against the stone enclosure and every garden face keeps its renderer winding', () => {
  context.YY.Fences35 = { render() {} };
  vm.runInContext(read('src/yannan-perimeter319.js'), context);
  const walls = context.YY.YannanPerimeter319.input.segments.flatMap(s =>
    s.localXZ.slice(1).map((end,i) => [s.localXZ[i],end]));
  function wallDistance(x,z) {
    return Math.min(...walls.map(([[ax,az],[bx,bz]]) => {
      const dx=bx-ax, dz=bz-az;
      const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)));
      return Math.hypot(x-ax-t*dx,z-az-t*dz);
    }));
  }
  const v = relief.vertices, indices = relief.triangles;
  for (let i=0; i<indices.length; i+=3) {
    const a=3*indices[i], b=3*indices[i+1], c=3*indices[i+2];
    const x=v[a], z=v[a+1];
    if (x < -201 || x > -7 || z < 294 || z > 496) continue;
    const dx1=v[b]-x, dz1=v[b+1]-z, dx2=v[c]-x, dz2=v[c+1]-z;
    const y1=(v[b+2]-v[a+2])/100, y2=(v[c+2]-v[a+2])/100;
    const area=dx1*dz2-dx2*dz1;
    const f=Math.fround;
    const renderArea=(f(v[b])-f(x))*(f(v[c+1])-f(z))-(f(v[c])-f(x))*(f(v[b+1])-f(z));
    assert.ok(area*renderArea>0, 'a grade break collapsed or reversed at float32 precision');
    const grade = Math.hypot(y1*dz2-y2*dz1, dx1*y2-dx2*y1)/Math.abs(area);
    assert.ok(grade < 8,
      'an almost collinear ground face introduced a spurious near-vertical grade');
    const reliefRange = Math.max(0,y1,y2)-Math.min(0,y1,y2);
    if (grade>1 && reliefRange>.045) {
      assert.ok(wallDistance((x+v[b]+v[c])/3,(z+v[b+1]+v[c+1])/3)<=1.8,
        'a steep new earth face crossed an opening beyond the retaining wall');
    }
  }
});

test('the exposed soil at both forks joins the paved edges without a crease', () => {
  // Probe actual drawn triangles across the free end of the north wall.
  // A collar drawn across the opening used to show two exposed steep faces.
  const forks = [
    { line:[[-61,310.35],[-52,310.35]], width:9,
      sections:[[-60.0,307.0,311.55],[-58.6,307,310.65],[-57.5,307,310.2],[-54.13,307,308.55],[-53.6,307,308.25]] },
    { line:[[-193,311.5],[-169,311.5]], width:12,
      sections:[[-190,309.1,310.6],[-184.18,309,314.7],[-180,309,314.7],[-175,309,314.9],[-171,309,314.7]] }
  ];
  for (const fork of forks) {
    const ground = terrain.warp('campus-land-garden', Geo.ribbon(fork.line, fork.width, .02)).v;
    for (const [x, low, high] of fork.sections) {
      let previous = renderedTop(ground, x, low);
      for (let z=low+.05; z<=high; z+=.05) {
        const h=renderedTop(ground,x,z);
        near(h,terrain.walkHeight(x,z)+.02,.001);
        assert.ok(h-previous < .022 && h >= previous-.002, 'spurious crease across the open soil shoulder');
        previous=h;
      }
    }
  }
});
