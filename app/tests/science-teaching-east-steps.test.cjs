'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=process.env.PKU_APP_ROOT||path.join(__dirname,'..');
const ctx=vm.createContext({YY:{},Float32Array});
for(const name of ['math','geometry','science-teaching-east-steps']){
 vm.runInContext(fs.readFileSync(path.join(app,'src',name+'.js'),'utf8'),ctx,{filename:name});
}
const Y=ctx.YY,steps=Y.ScienceTeachingEastSteps,parts=new Map();
steps.emit({add:(key,mesh,frame,color,params)=>parts.set(key,{mesh,frame,params})});
const campus=JSON.parse(fs.readFileSync(path.join(app,'data/campus.json'),'utf8'));
const feature=id=>campus.features.find(f=>f.properties.id===id);
const stone=parts.get('science183-east-stair-stone');
function close(a,b,tol=1e-5){assert.ok(Math.abs(a-b)<tol,`expected ${b}, got ${a}`);}
function topAt(u,v){
 const heights=[],verts=stone.mesh.v;
 for(let i=0;i<verts.length;i+=24){
  if(verts[i+4]<.99)continue;
  const a=verts.slice(i,i+3),b=verts.slice(i+8,i+11),c=verts.slice(i+16,i+19);
  const signed=(p,q)=>(q[0]-p[0])*(v-p[2])-(q[2]-p[2])*(u-p[0]);
  if([signed(a,b),signed(b,c),signed(c,a)].every(d=>d<1e-8))heights.push(a[1]);
 }
 return heights;
}

test('four exposed stair levels meet the photo-registered entrance and courtyard',()=>{
 const ring=feature('way/444991872').geometry.coordinates[0];
 const line=feature('way/1159305375').geometry.coordinates;
 const threshold=steps.point(0,0);
 close(threshold[0],line.at(-1)[0]);close(threshold[1],line.at(-1)[1]);
 assert.equal(steps.walkArea.pickId,183);
 assert.ok(Y.M.pointInPoly(steps.visitorStop,steps.walkArea.ring));
 assert.ok(!Y.M.pointInPoly(steps.approachTurn,steps.walkArea.ring));
 const [x,z]=steps.point(0,1),length=Math.hypot(ring[5][0]-ring[3][0],ring[5][1]-ring[3][1]);
 close(x-threshold[0],(ring[5][0]-ring[3][0])/length);
 close(z-threshold[1],(ring[5][1]-ring[3][1])/length);
 // Each probe must find a single layer, including near both ends of the flight.
 for(const v of [-6.99,-.45,.40,3.49]){
  const nose=5.09+.34*(v+7.02)/10.54;
  for(const [u,h] of [[1.73,.51],[2.14,.51],[nose-.02,.51],[nose+.02,.383],[nose+.28,.383],
      [nose+.32,.256],[nose+.58,.256],[nose+.62,.129],[nose+.88,.129]]){
   const hits=topAt(u,v);assert.equal(hits.length,1,`tread at ${u}, ${v}`);close(hits[0],h);
  }
  assert.equal(topAt(nose+.92,v).length,0);
  assert.equal(topAt(1.70,v).length,0);
 }
 for(const part of parts.values())assert.equal(part.params[1],183);
});

test('the plinth closes the stepped sides and the thin rails keep the flight open',()=>{
 const sides=parts.get('science183-east-stair-side').mesh.v;
 for(let i=0;i<sides.length;i+=8){
  close(sides[i+2],sides[i+2]<0?-7.02:3.52);
  close(sides[i+5],Math.sign(sides[i+2]));
 }
 const rails=parts.get('science183-east-stair-rail').mesh.v;
 for(let i=0;i<rails.length;i+=8){
  assert.ok(Math.min(Math.abs(rails[i+2]+6.9),Math.abs(rails[i+2]-3.4))<.026);
  assert.ok(rails[i]<6.30&&rails[i]>1.9);
 }
 // Anchor and relief-grade data place the actual centerline pavement within
 // one ordinary riser below the toe, including terrain interpolation.
 const terrainCtx=vm.createContext({YY:{},Float32Array,atob,performance});
 for(const name of ['math','campus-terrain']){
  vm.runInContext(fs.readFileSync(path.join(app,'src',name+'.js'),'utf8'),terrainCtx);
 }
 const T=terrainCtx.YY.CampusTerrain;
 T.configure(JSON.parse(fs.readFileSync(path.join(app,'data/campus-relief.json'),'utf8')));
 const toe=steps.point(6.23,.40);
 const rise=T.objectHeight(183,...toe)+.129-(T.height(...toe)+.12);
 assert.ok(rise>.09&&rise<.17);
});
