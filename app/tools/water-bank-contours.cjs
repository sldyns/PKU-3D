// Extract water and exposed soil from the same geometry used by the scene.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
global.YY = Object.fromEntries(['NongyuanFocus', 'JiayuanFocus', 'YannanFocus', 'XueyiFocus', 'XuewuFocus', 'JiayuanPlazaFocus', 'XuewuEastCourt'].map(k => [k, {handles: () => false}]));
for (const name of ['data', 'math', 'geometry', 'models', 'footprints', 'm2c1-bake-core',
                    'architecture-v30', 'landscape-v42', 'm2c1-runtime-core', 'west-lake-fish']) {
  require('../src/' + name + '.js');
}
const Y = global.YY;
const terrain = Y.CampusTerrain;
terrain.configure(JSON.parse(fs.readFileSync(path.join(__dirname, '../data/campus-relief.json'))));
const lake = Y.CAMPUS.features.find(f => f.properties.id === 'way/838526031');
const lakeId = lake.properties.pickId;
const datum = terrain.objectHeight(lakeId, ...lake.properties.centre);
const waterLevel = .5 + datum;

function contour(vertices, transform, verticalOffset) {
  const boundary = new Map();
  function corner(i) {
    const x = vertices[i], y = vertices[i+1], z = vertices[i+2];
    return [transform[0]*x + transform[4]*y + transform[8]*z + transform[12],
            transform[1]*x + transform[5]*y + transform[9]*z + transform[13] + verticalOffset,
            transform[2]*x + transform[6]*y + transform[10]*z + transform[14]];
  }
  for (let i = 0; i < vertices.length; i += 24) {
    const tri = [corner(i), corner(i+8), corner(i+16)];
    const dry = [];
    for (let j = 0; j < 3; j++) {
      const a = tri[j], b = tri[(j+1)%3];
      if (a[1] >= waterLevel) dry.push([a[0], a[2]]);
      if ((a[1] < waterLevel) !== (b[1] < waterLevel)) {
        const t = (waterLevel-a[1]) / (b[1]-a[1]);
        dry.push([a[0]+t*(b[0]-a[0]), a[2]+t*(b[2]-a[2])]);
      }
    }
    // Vertical faces project to a line. Ignore them instead of cancelling
    // the actual top edge. Match shared cut vertices to ten micrometres.
    let twiceArea = 0;
    for (let j = 1; j+1 < dry.length; j++) {
      const [a,b,c] = [dry[0],dry[j],dry[j+1]];
      twiceArea += (b[0]-a[0])*(c[1]-a[1]) - (b[1]-a[1])*(c[0]-a[0]);
    }
    if (Math.abs(twiceArea) < 1e-10) continue;
    const points = dry.map(p => p.map(x => Number(x.toFixed(5))));
    for (let j = 0; j < points.length; j++) {
      const a = points[j], b = points[(j+1)%points.length];
      const ka = a.join(','), kb = b.join(',');
      if (ka === kb) continue;
      const key = ka < kb ? ka+'/'+kb : kb+'/'+ka;
      if (!boundary.delete(key)) boundary.set(key, [a,b]);
    }
  }
  return [...boundary.values()];
}

const banks = {};
Y.WestLakeFish.emit({add(key, geometry, matrix) {
  if (key === 'west-fish-bank-earth') banks.headland = contour(new Float32Array(geometry.v), matrix, datum);
  if (key === 'site-verge-west-fish-soil') banks.verge = contour(terrain.warp(key, geometry).v, matrix, 0);
}});
if (!banks.headland || !banks.verge) throw Error('Missing west-bank soil contour');
process.stdout.write(JSON.stringify({feature:lake.properties.id, lake:Y.FishInletWater.outline(lake.geometry.coordinates[0]),
  channel:Y.Landscape42.channel.coordinates[0], banks:Object.values(banks)}));
