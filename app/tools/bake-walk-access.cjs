'use strict';
const fs = require('node:fs');
const vm = require('node:vm');

function bakeWalkAccess(Y, campus) {
  const graph = Y.WalkNetwork.walkingGraph(campus.network);
  const walker = Y.WalkNetwork.createWalker(Y.CAMPUS, campus);
  function canTraverse(points, onOverpass) {
    walker.position = points[0];
    walker.supportPoint = null;
    if (onOverpass) {
      if (!Y.ChangchunFootbridge.enterDeck(walker, points[0], Y.CampusTerrain)) return false;
    } else if (!walker.allowed(points[0]) || !walker.canStand(points[0])) return false;
    for (let i = 1; i < points.length; i++) {
      const a = points[i-1], b = points[i], dx = b[0]-a[0], dz = b[1]-a[1];
      const n = Math.ceil(Math.hypot(dx,dz)/.16);
      for (let j = 1; j <= n; j++) {
        if (!walker.tryStep([a[0]+dx*j/n,a[1]+dz*j/n])) return false;
      }
    }
    // Compare with the destination node's own storey. A street directly
    // below the deck has a distinct node at the same plan coordinates.
    const end=points.at(-1);
    const expected=onOverpass?Y.CampusTerrain.walkFloor(...end,true):walker.surface(...end);
    return Number.isFinite(expected)&&Math.abs(walker.supportFloor()-expected)<=.32;
  }
  const blocked = [];
  for (const edge of graph.edges) {
    if (edge.mapOnly) {
      blocked.push(edge.id*4+3);
      continue;
    }
    const onOverpass = Y.ChangchunFootbridge && edge.source === Y.ChangchunFootbridge.source;
    const flags = (canTraverse(edge.points, onOverpass) ? 0 : 1) | (canTraverse(edge.points.slice().reverse(), onOverpass) ? 0 : 2);
    if (flags) blocked.push(edge.id*4+flags);
  }
  return blocked;
}

if (require.main === module) {
  // Run the same prepared data, release modules and ground walker that file://
  // uses. The viewer UI never starts and no scene geometry goes to a GPU.
  const env = vm.createContext({URL, performance, atob, TextDecoder, setTimeout, clearTimeout,
    document:{baseURI:'file:///index.html'}, location:{href:'file:///index.html', protocol:'file:'}});
  env.window = env;
  env.self = env;
  for (const file of process.argv.slice(2)) vm.runInContext(fs.readFileSync(file, 'utf8'), env);
  vm.runInContext(fs.readFileSync(0, 'utf8'), env);
  process.stdout.write(JSON.stringify(bakeWalkAccess(env.YY, env.YY.SCENE_PACKAGE46.campus)));
}
module.exports = bakeWalkAccess;
