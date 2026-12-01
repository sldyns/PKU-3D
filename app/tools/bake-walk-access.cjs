'use strict';
const fs = require('node:fs');
const vm = require('node:vm');

// Run the same prepared data, release modules and ground walker that file://
// uses. The viewer UI never starts and no scene geometry goes to a GPU.
const env = vm.createContext({URL, performance, atob, TextDecoder, setTimeout, clearTimeout,
  document:{baseURI:'file:///index.html'}, location:{href:'file:///index.html', protocol:'file:'}});
env.window = env;
env.self = env;
for (const file of process.argv.slice(2)) vm.runInContext(fs.readFileSync(file, 'utf8'), env);
vm.runInContext(fs.readFileSync(0, 'utf8'), env);
const Y = env.YY, campus = Y.SCENE_PACKAGE46.campus, graph = Y.WalkNetwork.walkingGraph(campus.network);
const walker = Y.WalkNetwork.createWalker(Y.CAMPUS, campus);
function canTraverse(points) {
  walker.position = points[0];
  walker.supportPoint = null;
  if (!walker.allowed(points[0]) || !walker.canStand(points[0])) return false;
  for (let i = 1; i < points.length; i++) {
    const a = points[i-1], b = points[i], dx = b[0]-a[0], dz = b[1]-a[1];
    const n = Math.ceil(Math.hypot(dx,dz)/.16);
    for (let j = 1; j <= n; j++) {
      if (!walker.tryStep([a[0]+dx*j/n,a[1]+dz*j/n])) return false;
    }
  }
  // A graph node has one starting floor. Passing beneath a bridge at the
  // same XZ cannot join an outgoing route that starts on the deck above.
  const end=points.at(-1);
  return Math.abs(walker.supportFloor()-walker.surface(...end))<=.32;
}
const blocked = [];
for (const edge of graph.edges) {
  const flags = (canTraverse(edge.points) ? 0 : 1) | (canTraverse(edge.points.slice().reverse()) ? 0 : 2);
  if (flags) blocked.push(edge.id*4+flags);
}
process.stdout.write(JSON.stringify(blocked));
