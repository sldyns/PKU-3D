'use strict';
const { test }=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=path.resolve(__dirname,'..'),c=vm.createContext({YY:{},Float32Array});
for(const k of ['math','geometry','campus-terrain','zhibeizi-wall-fields','zhibeizi-west-frontage'])
  vm.runInContext(fs.readFileSync(path.join(app,'src',k+'.js'),'utf8'),c,{filename:k+'.js'});
const Y=c.YY,T=Y.CampusTerrain,west=Y.ZhibeiziWestFrontage;
T.configure(JSON.parse(fs.readFileSync(path.join(app,'data/campus-relief.json'))));
const {rows,datum}=west.build(T),find=k=>rows.find(r=>r.key==='zhibeizi-west-'+k);
function points(row) {
  const m=Float32Array.from(row.matrix);m[13]+=T.objectHeight(847,m[12],m[14]);
  const a=[];for(let i=0;i<row.g.v.length;i+=8)a.push(Y.M.apply(m,[...row.g.v.slice(i,i+3),1]).slice(0,3));
  return a;
}
test('West garden wall has three grounded bays on each side and a separate gate',()=>{
  const body=find('wall-body'),v=body.g.v;
  assert.equal(v.length/24,6*12);
  const ranges=[],lower=[];
  for(let k=0;k<v.length;k+=12*24){
    const pos=[];for(let j=k;j<k+12*24;j+=8)pos.push([v[j],v[j+1],v[j+2]]);
    const xs=pos.map(p=>p[0]);ranges.push([Math.min(...xs),Math.max(...xs)]);
    for(const [u,y,d]of pos)if(y<.4){
      const expected=T.height(...west.point(u,d))+.02;
      assert(Math.abs(datum+y+.035-expected)<2e-5);
      lower.push(expected);
    }
  }
  assert(Math.max(...lower)-Math.min(...lower)>.49);
  for(const i of [0,1,3,4])assert(Math.abs(ranges[i][1]-ranges[i+1][0])<1e-4);
  assert(Math.abs(ranges[3][0]-ranges[2][1]-2.94)<.002);
  assert(Math.abs(datum-6.007)<.005);
});
test('Threshold treads reach the common pedestrian pavement and closed leaves and piers stop a body',()=>{
  const floor=find('gate-treads'),door=find('gate-closed'),pil=find('gate-piers');
  assert.equal(west.contactRole(floor.key),'apron');
  for(const r of [door,pil,find('wall-body'),find('gate-pillows')])assert.equal(west.contactRole(r.key),'wall');
  assert.equal(west.contactRole(find('gate-clay').key),null);
  const ys=points(floor).map(p=>p[1]);for(const y of [.108,.218,.277])assert(ys.some(n=>Math.abs(n-datum-y)<.001));
  const v=door.g.v;assert(v.some((n,i)=>i%8===1 && n===2.64));assert(v.some((n,i)=>i%8===2 && n===-.222));
});
test('Fine roof courses share two native shapes with correctly registered owner and materials',()=>{
  const roofs=rows.filter(r=>r.key==='zhibeizi-west-wall-tile-roll');
  assert.equal(roofs.length,153);assert(roofs.every(r=>r.g===roofs[0].g));
  const mouths=rows.filter(r=>r.key==='zhibeizi-west-wall-tile-mouth');
  assert.equal(mouths.length,153);assert(mouths.every(r=>r.g===mouths[0].g));
  assert(points(roofs[0]).every(p=>p.every(Number.isFinite)));
  let count=0;west.emit({add(key,g,mat,color,meta){assert(g.v.length>0 && mat.length===16);assert.equal(meta[1],847);count++;}},T);
  assert.equal(count,rows.length);
});
