const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

test('the Kaiyuan west-gate sculpture has one picking record and its four feet meet a solid cap', () => {
  const context = vm.createContext({YY:{}, Float32Array, atob});
  function load(name) {
    vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',name+'.js'),'utf8'),context);
  }
  for (const name of ['data','math','geometry']) load(name);
  const Y = context.YY, old = Y.CAMPUS;
  load('kaiyuan-xiezhi');
  load('kaiyuan-xiezhi');
  assert.equal(old.features.some(f=>f.properties.pickId===1346),false);
  assert.equal(Y.CAMPUS.features.length,old.features.length+1);
  const properties = Y.KaiyuanXiezhi.feature.properties;
  const [x,z] = properties.centre;
  const building = old.features.find(f=>f.properties.pickId===102);
  assert.ok(x<building.properties.bounds[0]-8 && z<building.properties.centre[1]-20);
  const roadway = old.features.find(f=>f.properties.id==='way/33278312');
  const road = roadway.geometry.coordinates;
  const [sx,sz] = properties.walkApproach.p;
  assert.ok(road.slice(1).some(([bx,bz],i)=>{
    const [ax,az]=road[i],dx=bx-ax,dz=bz-az;
    return Math.abs(dx*(sz-az)-dz*(sx-ax))<1e-5 && (sx-ax)*(sx-bx)+(sz-az)*(sz-bz)<=0;
  }));
  assert.ok(x-sx>4.5 && x-sx<8);
  const rows=new Map(),plantRows=[];
  Y.Landscape42={elevation:()=>.14};
  Y.KaiyuanXiezhi.emit({add:(key,geometry,matrix,colour,flags)=>{
    if(key==='kaiyuan-xiezhi-planting')plantRows.push({geometry,matrix,flags});
    else rows.set(key,{geometry,matrix,flags});
  }});
  assert.equal(plantRows.length,16);
  const planting=plantRows[0].geometry;
  assert.equal(planting.v.length/24,320);
  assert.equal(new Set(plantRows.map(row=>[row.matrix[12],row.matrix[14]].join(','))).size,16);

  // The visitor's road segment runs northward here. Its east edge is the first
  // side of the rendered ribbon quad, including the mitres at the adjoining bends.
  const segment=road.findIndex((point,i)=>i+1<road.length && point[1]>=sz && road[i+1][1]<=sz);
  assert.ok(segment>=0);
  const ribbon=Y.Geo.ribbon(road,roadway.properties.width,.12).v, offset=segment*6*8;
  const ax=ribbon[offset],az=ribbon[offset+2],bx=ribbon[offset+8],bz=ribbon[offset+10];
  assert.ok(ax>road[segment][0] && bx>road[segment+1][0]);
  const dx=bx-ax,dz=bz-az,len=Math.hypot(dx,dz);
  let clearance=Infinity;
  for(const row of plantRows){
    assert.equal(row.geometry,planting);
    assert.equal(row.flags[1],1346);
    for(let i=0;i<planting.v.length;i+=8){
      const [vx,,vz]=Y.M.apply(row.matrix,[planting.v[i],planting.v[i+1],planting.v[i+2],1]);
      const along=((vx-ax)*dx+(vz-az)*dz)/(len*len);
      assert.ok(along>=0 && along<=1);
      clearance=Math.min(clearance,(dx*(vz-az)-dz*(vx-ax))/len);
    }
  }
  // The baked paving leaves about 1.25 m to the nearest projected crown tip.
  assert.ok(clearance>1.20,'planting entered the road shoulder: '+clearance);
  assert.equal(rows.size,2);
  const base=rows.get('kaiyuan-xiezhi-plinth'),animal=rows.get('kaiyuan-xiezhi-animal');
  for(const row of [base,animal]){
    assert.equal(row.flags[1],1346);
    assert.deepEqual(Array.from(row.matrix).slice(12,15).map(k=>Math.round(100*k)),[Math.round(100*x),-6,Math.round(100*z)]);
  }
  assert.deepEqual(Array.from(animal.matrix),Array.from(base.matrix));
  assert.equal(animal.geometry.v.length/24,1200);
  function xyz(g){const result=[];for(let i=0;i<g.v.length;i+=8)result.push(g.v.slice(i,i+3));return result;}
  const feet=xyz(animal.geometry),basePoints=xyz(base.geometry),cap=Math.max(...basePoints.map(p=>p[1]));
  assert.ok(Math.abs(Math.min(...feet.map(p=>p[1]))-cap)<.001);
  assert.ok(Math.abs(Math.max(...feet.map(p=>p[1]))-cap-2.14)<.002);
  for(const u of [-1,1])for(const v of [-1,1]){
    const foot=feet.filter(p=>u*p[0]>.18 && v*p[2]>.25);
    assert.ok(foot.length>0 && Math.min(...foot.map(p=>p[1]))<cap+.003);
  }
  assert.ok(feet.filter(p=>p[1]<cap+.105).every(p=>Math.abs(p[0])<1.07 && Math.abs(p[2])<1.43));
  assert.equal(Y.KaiyuanXiezhiShape(),Y.KaiyuanXiezhiShape());
});
