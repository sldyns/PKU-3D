'use strict';

// The school film and the September 2024 renovation photographs locate a
// rubble facing below the grey brick on hall 291's west gable. The courses
// and individual stones are estimated. Keep the grey end piers exposed.
module.exports = function addGableFoot(Y, groups, buildingRow) {
  if (buildingRow.length !== 28 || buildingRow[21] !== 291) {
    throw Error('The signed west-gable wall of hall 291 moved');
  }
  const hall = Y.CAMPUS.features.find(f => f.properties.id === 'way/880624096');
  if (hall?.properties.pickId !== 291) throw Error('Missing Zhibeizi hall 291');
  const [north, south] = hall.geometry.coordinates[0];
  const length = Math.hypot(south[0] - north[0], south[1] - north[1]);
  const dx = (south[0] - north[0]) / length, dz = (south[1] - north[1]) / length;
  if (Math.abs(length - 6.98) > .05 || dz < .99) throw Error('Review the west gable footprint');
  const left = .48, right = length - .43, foot = .32, top = 2.20;
  const columns = 14, courses = 7;
  const shades = [
    {key:'291-west-gable-rubble-warm', colour:'#ad9e83', g:new Y.Geo.Geometry()},
    {key:'291-west-gable-rubble-grey', colour:'#a39885', g:new Y.Geo.Geometry()}
  ];
  let seed = 291;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  function world(s, y, relief) {
    return [north[0] + dx*s - dz*relief, y, north[1] + dz*s + dx*relief];
  }
  // Intersect each stone with the half-plane nearer its irregular centre.
  function clip(poly, nx, ny, k) {
    const result = [];
    for (let i = 0; i < poly.length; i++) {
      const p = poly[i], q = poly[(i+1) % poly.length];
      const a = p[0]*nx + p[1]*ny - k, b = q[0]*nx + q[1]*ny - k;
      if (a <= 0) result.push(p);
      if ((a < 0) !== (b < 0)) {
        const t = a/(a-b);
        result.push([p[0]+(q[0]-p[0])*t, p[1]+(q[1]-p[1])*t]);
      }
    }
    return result;
  }
  const cells = [];
  for (let j = 0; j < courses; j++) {
    for (let i = 0; i < columns; i++) {
      const x = left + (i+.50+(random()-.5)*.76)*(right-left)/columns;
      const y = foot + (j+.50+(random()-.5)*.82)*(top-foot)/courses;
      cells.push({x, y, colour:random() > .52 ? 0 : 1, relief:.011+random()*.018});
    }
  }
  for (const cell of cells) {
    let poly = [[left,foot], [right,foot], [right,top], [left,top]];
    for (const other of cells) {
      if (cell === other) continue;
      const nx = other.x-cell.x, ny = other.y-cell.y;
      // The horizontal beds are longer than they are tall.
      const nyScaled = ny*1.40;
      poly = clip(poly, nx, nyScaled, (nx*(cell.x+other.x)+nyScaled*(cell.y+other.y))*.5);
    }
    const edge = poly.map(([x,y]) => world(cell.x+(x-cell.x)*.94, cell.y+(y-cell.y)*.94, .0035));
    const crown = world(cell.x, cell.y, cell.relief), g = shades[cell.colour].g;
    for (let i = 0; i < edge.length; i++) g.tri(crown,edge[i],edge[(i+1)%edge.length]);
  }
  for (const {key,colour,g} of shades) {
    if (groups.has(key)) throw Error('Duplicate west gable rubble group');
    const row = Array.from(buildingRow);
    row.splice(16,3,...Y.M.color(colour)); row[20] = 21;
    groups.set(key,{g,rows:row});
  }
};
