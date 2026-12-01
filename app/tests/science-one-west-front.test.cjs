'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.join(__dirname,'..'),Y={Architecture30:{}},env=vm.createContext({YY:Y,Float32Array});
for(const file of ['data','math','geometry','network','science1-west-entry15','science-one-forecourt',
                  'science-one-west-front','walk-network']){
 vm.runInContext(fs.readFileSync(path.join(root,'src',file+'.js'),'utf8'),env,{filename:file});
}
const model=Y.ScienceOneWestFront,parts=new Map();
model.emit({add(k,g,m,c,meta){parts.set(k.slice('s15-west-north-'.length),{v:g.v,m,meta});}});
const {m}=parts.get('piers');
function local(x,z){const a=x-m[12],b=z-m[14];return [a*m[0]+b*m[2],a*m[8]+b*m[10]];}
test('north entrance has its own five continuous treads, twin supports and overhanging fascia',()=>{
 const tops=new Set(),piers=new Set(),s=parts.get('stair').v,p=parts.get('piers').v;
 for(let i=0;i<s.length;i+=8)if(s[i+4]>.99)tops.add(s[i+1].toFixed(2));
 assert.deepEqual([...tops].sort(),['0.16','0.32','0.48','0.64','0.80']);
 for(let i=0;i<p.length;i+=8)if(p[i+2]>2)piers.add(Math.sign(p[i]));
 assert.equal(piers.size,2);assert.equal(model.walkArea.pickId,15);
 for(const {v,meta} of parts.values()){assert.equal(meta[1],15);assert(v.every(Number.isFinite));}
 for(const [name,role] of [['apron','apron'],['stair','solid'],['piers','wall'],['doors','wall'],['facing',null],['soffit',null]]){
  assert.equal(model.part('s15-west-north-'+name),role);
 }
 assert(Math.hypot(m[12]-235.604,m[14]-310.5)>42);
});
test('west passage joins at the two moved nodes and all prepared ribbons stay outside the north stair',()=>{
 const ways=Y.CAMPUS.features.filter(f=>[321,322].includes(f.properties.pickId));
 const graph=Y.Network.build(ways.map(f=>({points:f.geometry.coordinates,w:f.properties.width,source:f.properties.id})));
 vm.runInContext(fs.readFileSync(path.join(root,'src/water392-road316.js'),'utf8'),env);
 const walk=Y.WalkNetwork.walkingGraph(graph);let affected=0;
 for(const e of graph.edges){
  const south=Y.ScienceOneForecourt.passage(e),route=model.route(e,south?.points||e.points);if(!route)continue;
  affected++;const w=walk.edges[e.id],near=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<.0001;
  assert(near(w.points[0],walk.nodes[e.a].p));assert(near(w.points.at(-1),walk.nodes[e.b].p));
  assert.equal(JSON.stringify(w.points),JSON.stringify(route.points));
  const strip=model.guide(e,Y.ScienceOneForecourt.guide(e)).v;
  for(let i=0;i<strip.length;i+=24){
   const tri=[0,8,16].map(k=>local(strip[i+k],strip[i+k+2]));
   for(let a=0;a<=10;a++)for(let b=0;b<=10-a;b++){
    const q=[0,1].map(k=>(tri[0][k]*a+tri[1][k]*b+tri[2][k]*(10-a-b))/10);
    assert(Math.abs(q[0])>=4.55||q[1]>3.93,'ribbon overlaps the north stair at '+q);
   }
  }
 }
 assert.equal(affected,3);
});
