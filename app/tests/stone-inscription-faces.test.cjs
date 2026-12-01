const assert=require('node:assert/strict');
const test=require('node:test');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const app=path.resolve(__dirname,'..'),ctx=vm.createContext({YY:{},Float32Array});
for(const name of ['math','geometry','footprints','visibility','stone-inscription-faces']){
  vm.runInContext(fs.readFileSync(path.join(app,'src',name+'.js'),'utf8'),ctx,{filename:name});
}
const Y=ctx.YY,S=Y.StoneInscriptionFaces;
test('rotate the Half-Moon stone and its attachments about the existing centre, including visibility',()=>{
  const c=[-476.493541,-407.096813],g=new Y.Geo.Geometry().tri([-.5,-.5,-.5],[.5,.5,-.5],[.5,-.5,.5]);
  for(const key of ['box','cyl8_1','halfmoon1118-shallow-cloud-relief']){
    assert.ok(S.handles(key));
    const rows=new Float32Array(56);
    rows.set(Y.M.transform([c[0]+.45,1.34,c[1]+.15],[.035,1.84,.027],0));
    rows[20]=10;rows[21]=1118;
    rows.set(rows.slice(0,28),28);rows[49]=1122;
    const old=Y.Visibility.prepare(rows,g),out=S.fit(key,rows,old,g);
    assert.equal(out.count,2);
    assert.ok(out.data[8]>.026&&Math.abs(out.data[10])<.001);
    assert.ok(Math.abs(out.data[12]-(c[0]+.1401))<.001);
    assert.ok(Math.abs(out.data[14]-(c[1]-.4532))<.001);
    assert.deepEqual(out.spatial,Y.Visibility.prepare(out.data,g));
    assert.deepEqual(out.data.slice(28),rows.slice(28));
    assert.equal(S.fit(key,rows.slice(28),old.slice(5),g),null);
  }
  assert.equal(S.handles('poem-stele-steps'),false);
});
test('weathered Plum and Rock marks fit the original stone face and retain the figure and two text fields',()=>{
  const rows=[];S.emit({add:(...args)=>rows.push(args)});assert.equal(rows.length,1);
  const [key,g,m,colour,params]=rows[0];assert.equal(key,'mei1122-weathered-inscription');
  assert.deepEqual(Array.from(params),[10,1122,0,0]);assert.equal(colour,'#aeb1a3');
  assert.ok(Math.abs(m[12]+189.391515)<.001&&Math.abs(m[14]-4.441379)<.001);
  assert.ok(Math.abs(m[13]-.1)<1e-6&&m[10]>.999);
  const field=[0,0,0];
  for(let i=0;i<g.v.length;i+=8){
    const [x,y,z,,ny,nz]=g.v.slice(i,i+6);
    assert.ok(Math.abs(x)<.715&&y>.57&&y<2.53);
    assert.ok(z>.18&&z<.183&&nz>.999&&Math.abs(ny)<.001);
    if(y>2.15)field[0]++;else if(x>.4&&y>1.28&&y<1.65)field[1]++;else if(x<0&&y<1.47)field[2]++;
  }
  assert.ok(field.every(n=>n>120));
  assert.ok(g.v.length/24<20000);
});
test('the Clock Pavilion tablet, pedestal, relief and guarded seating stone share the surveyed east–west face normal',()=>{
  for(const name of ['data','campus-terrain','qianlong-poem-stele']){
    vm.runInContext(fs.readFileSync(path.join(app,'src',name+'.js'),'utf8'),ctx,{filename:name});
  }
  const site=Y.QianlongStele,terrain=Y.CampusTerrain;
  terrain.configure(JSON.parse(fs.readFileSync(path.join(app,'data/campus-relief.json'))));
  const parts=new Map();site.emit({add:(key,g,m)=>parts.set(key,{g,m})});
  for(const key of ['slab','plinth','relief']){
    const m=parts.get('poem-stele-'+key).m;
    assert.ok(m[8]<-.999 && Math.abs(m[10])<.006);
    assert.ok(Math.abs(m[12]+208.8)<.0001&&Math.abs(m[14]+138.5)<.0001);
  }
  // Four corners of the horizontal bearing slab are formed in the same frame.
  const paving=site.fit('poem-stele-paving',terrain.height).v;
  for(const u of [-1.38,1.38])for(const v of [-.49,.49]){
    const [x,z]=site.world(u,v);let supported=false;
    for(let i=0;i<paving.length;i+=8)if(Math.hypot(paving[i]-x,paving[i+2]-z)<.0001&&
      Math.abs(paving[i+1]-site.stoneDatum(terrain.height))<.0001)supported=true;
    assert.ok(supported);
  }
  const [cx,cz]=site.feature.properties.centre;
  for(const aspect of [1.48,390/844]){
    const {p}=site.approach(aspect),distance=Math.hypot(p[0]-cx,p[1]-cz);
    assert.ok(distance>4 && (cx-p[0])/distance>.55);
  }
});
