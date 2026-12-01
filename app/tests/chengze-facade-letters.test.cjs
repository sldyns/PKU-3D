const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const app = process.env.PKU_APP_ROOT || path.resolve(__dirname,'..');
const scope = vm.createContext({YY:{},Float32Array});
for (const module of ['math','geometry','footprints','chengze-facade-letters','data']) {
  const filename = path.join(app,'src',module+'.js');
  vm.runInContext(fs.readFileSync(filename,'utf8'),scope,{filename});
}
const {YY} = scope;
const rows = [];
YY.ChengzeFacadeLetters.emit({add(key,geometry,matrix,colour,meta) {
  rows.push({key,geometry,matrix,colour,meta});
}});

test('both photograph-traced inscriptions read towards the west on the brick over the respective outside window',()=>{
  assert.deepEqual(rows.map(r=>r.meta[1]),[981,983]);
  for(const r of rows){
    const owner=r.meta[1], tencent=owner===981;
    const feature=YY.CAMPUS.features.find(f=>f.properties.pickId===owner);
    const ring=feature.geometry.coordinates[0], a=ring[0], b=ring[tencent?1:2];
    const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const ux=(b[0]-a[0])/length, uz=(b[1]-a[1])/length;
    const m=r.matrix;
    assert.ok(m[0]*ux+m[2]*uz < -.999 && m[8]*uz-m[10]*ux>.999);
    const stations=[], heights=[], offsets=[];
    for(let i=0;i<r.geometry.v.length;i+=8){
      const [x,y,z]=r.geometry.v.slice(i,i+3);
      const east=m[12]+m[0]*x+m[8]*z-a[0], south=m[14]+m[2]*x+m[10]*z-a[1];
      stations.push(east*ux+south*uz); heights.push(m[13]+y); offsets.push(east*uz-south*ux);
    }
    assert.ok(stations.length>300);
    assert.ok(Math.min(...stations)>(tencent?1:33.7) && Math.max(...stations)<(tencent?3.8:36.5));
    // Window-head and upper opening/brick top measured in the actual north facade mesh.
    assert.ok(Math.min(...heights)>(tencent?9.815:11.055));
    assert.ok(Math.max(...heights)<(tencent?11.045:12.024));
    const masonry=tencent?0:.065;
    assert.ok(Math.abs(Math.min(...offsets)-masonry-.002)<.0001);
    assert.ok(Math.abs(Math.max(...offsets)-masonry-.038)<.0001);
    assert.equal(r.meta[0],29);
  }
});
