'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const addFoot = require('../tools/zhibeizi-gable-foot.cjs');

test('the west gable facing inherits hall 291’s placement and leaves its grey corner piers visible', () => {
  const root = path.resolve(__dirname, '..'), context = vm.createContext({YY:{}});
  for (const name of ['math','geometry']) {
    vm.runInContext(fs.readFileSync(path.join(root,'src',name+'.js'),'utf8'), context);
  }
  const Y = context.YY;
  Y.CAMPUS = JSON.parse(fs.readFileSync(path.join(root,'data/campus.json'),'utf8'));
  const row = [1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1,.64,.63,.58,1,18,291,0,0,0,0,1,1];
  const groups = new Map(), original = row.slice();
  addFoot(Y,groups,row);
  assert.deepEqual(row,original);
  const ring = Y.CAMPUS.features.find(f=>f.properties.pickId===291).geometry.coordinates[0];
  const [north,south] = ring, span = Math.hypot(south[0]-north[0],south[1]-north[1]);
  const dx = (south[0]-north[0])/span, dz = (south[1]-north[1])/span;
  let triangles = 0;
  assert.deepEqual([...groups.keys()],['291-west-gable-rubble-warm','291-west-gable-rubble-grey']);
  for (const {rows,g} of groups.values()) {
    assert.deepEqual(rows.slice(0,16),row.slice(0,16));
    assert.deepEqual(rows.slice(21),row.slice(21));
    assert.equal(rows[20],21);
    for (let i=0; i<g.v.length; i+=8) {
      const [x,y,z,nx,,nz] = g.v.slice(i,i+6);
      const distance = (x-north[0])*dx + (z-north[1])*dz;
      const relief = -(x-north[0])*dz + (z-north[1])*dx;
      assert(distance>.47 && distance<span-.42);
      assert(y>.31 && y<=2.201 && relief>.003 && relief<.030);
      assert(-nx*dz + nz*dx > 0);
    }
    triangles += g.v.length/24;
  }
  assert.equal(triangles,550);
});
