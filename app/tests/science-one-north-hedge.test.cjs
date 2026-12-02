'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');

test('Science One keeps the north lawn hedge inside the grass and clear of the west entrance turn',()=>{
 const Y={Architecture30:{}},env=vm.createContext({YY:Y,Float32Array});
 for(const file of ['data','math','geometry','footprints','network','science1-west-entry15',
                    'science-one-forecourt','science-one-west-front','beigong-garden','science-one-north-hedge']){
  vm.runInContext(fs.readFileSync(path.join(root,'src',file+'.js'),'utf8'),env,{filename:file});
 }
 const lawn=Y.CAMPUS.landcover.find(f=>f.id==='way/1100981088');
 const way=Y.CAMPUS.features.find(f=>f.properties.id==='way/993418137');
 const graph=Y.Network.build([{points:way.geometry.coordinates,w:way.properties.width,source:way.properties.id}]);
 const turns=graph.edges.map(e=>Y.ScienceOneWestFront.route(e)).filter(Boolean);
 const northern=turns.flatMap(r=>r.points.slice(1).map((b,i)=>[r.points[i],b]))
  .filter(([a,b])=>Math.max(a[1],b[1])<280);
 assert(northern.some(([a,b])=>Math.abs(b[0]-a[0])<.5&&Math.abs(b[1]-a[1])>5));
 const reused=new Map();
 Y.BeigongGarden.emit({add(k,g){reused.set(k,g);}});
 let stems=0,foliage=0,caps=0,min=Infinity;
 Y.ScienceOneNorthHedge.emit({add(key,g,m){
  assert.equal(g,reused.get(key),'uses the existing mesh and draw bucket');
  if(key.includes('hedge-end'))caps++;
  else if(key.includes('leaves'))foliage++;
  else stems++;
  for(let i=0;i<g.v.length;i+=8){
   const p=Y.M.apply(m,[g.v[i],g.v[i+1],g.v[i+2],1]),xz=[p[0],p[2]];
   assert(Y.Footprints.inside(xz,{type:'Polygon',coordinates:[lawn.ring]}));
   for(const [a,b] of northern)min=Math.min(min,Y.Footprints.distSegment(xz,a,b));
  }
 }});
 assert.equal(stems,9);assert.equal(foliage,stems);assert.equal(caps,2);
 assert(min-.90>1.30,'existing 1.8 m highlight and the foliage have separate footprints');
});
