'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const context=vm.createContext({YY:{},Float32Array});
for(const file of ['data','math','geometry','teaching-court-facades','teaching-two-west']){
 vm.runInContext(fs.readFileSync(path.join(root,'src',file+'.js'),'utf8'),context,{filename:file});
}
const Y=context.YY;
function groups(module){
 const rows=[];module.emit({add(key,geo,m,color,meta){rows.push({key,geo,m,color,meta});}});
 return rows;
}
function faceInfo(row,frontZ){
 const vertices=new Set(),edges=new Set(),pieces=[];
 const v=row.geo.v;
 for(let j=0;j<v.length;j+=24){
  if(Math.abs(v[j+2]-frontZ)>1e-5||Math.abs(v[j+10]-frontZ)>1e-5||Math.abs(v[j+18]-frontZ)>1e-5)continue;
  const p=[j,j+8,j+16].map(k=>[Math.round(1000*v[k]),Math.round(1000*v[k+1])]);
  assert.ok((p[1][0]-p[0][0])*(p[2][1]-p[0][1])>(p[1][1]-p[0][1])*(p[2][0]-p[0][0]));
  const keys=p.map(t=>t.join(','));
  for(let k=0;k<3;k++){vertices.add(keys[k]);edges.add([keys[k],keys[(k+1)%3]].sort().join('/'));}
  pieces.push(p);
 }
 return {vertices,edges,pieces,euler:vertices.size-edges.size+pieces.length};
}
test('the silver bilingual north wall name has two raised lines, open counters and one material batch',()=>{
 const g=groups(Y.TeachingTwoWest).filter(r=>r.key==='teaching92-north-raised-name');
 assert.equal(g.length,1);
 assert.deepEqual(Array.from(g[0].meta),[24,92,0,0]);
 const info=faceInfo(g[0],.046),all=info.pieces.flat();
 assert.equal(info.euler,9);
 const m=g[0].m,center=[0,1,2].map(i=>4.49*m[i]+10.804*m[i+4]+.046*m[i+8]+m[i+12]);
 assert.ok(Math.abs(center[0]-339.926)<.02&&Math.abs(center[2]-377.373)<.02);
 assert.ok(Math.abs(m[8]+.05208)<.001&&m[10]<-.998);
 assert.ok(info.pieces.length>400&&info.pieces.length<900);
 assert.ok(info.pieces.every(t=>t.every(p=>p[1]<10660)||t.every(p=>p[1]>10730)));
 assert.deepEqual([Math.min(...all.map(p=>p[0])),Math.max(...all.map(p=>p[0])),Math.min(...all.map(p=>p[1])),Math.max(...all.map(p=>p[1]))],[1790,7190,10110,11497]);
 assert.ok(g[0].geo.v.some((v,i)=>i%8===2&&Math.abs(v-.009)<1e-6));
});
test('the gold finance name faces north on the measured low wall and shares its footprint with the walking model',()=>{
 const rows=groups(Y.TeachingFourCourt),g=rows.filter(r=>r.key==='teaching90-north-finance-name');
 assert.equal(g.length,1);assert.deepEqual(Array.from(g[0].meta),[43,90,0,0]);
 const info=faceInfo(g[0],.036);assert.ok(info.pieces.length>300&&info.pieces.length<650);
 assert.equal(info.euler,15);
 const ring=Y.TeachingFourCourt.northAnnexFootprint;
 assert.ok(ring.length===4&&ring.every(p=>p.length===2));
 for(let i=0;i<2;i++)assert.ok(Math.abs(g[0].m[12+i*2]-ring[0][i])<.0001);
 assert.ok(g[0].m[10]<-.99);
 const width=Math.hypot(ring[0][0]-ring[1][0],ring[0][1]-ring[1][1]);
 assert.ok(width>14.1&&width<14.4);
 assert.ok(Math.abs(Math.hypot(ring[0][0]-ring[3][0],ring[0][1]-ring[3][1])-3.73)<.0001);
 const front=rows.find(r=>r.key==='teaching90-north-annex-box'&&r.m[13]>2&&r.m[13]<2.4&&Math.hypot(r.m[0],r.m[2])>14);
 assert.ok(front);
 const m=g[0].m,center=[0,1,2].map(i=>2.67*m[i]+3.38*m[i+4]+.036*m[i+8]+m[i+12]);
 assert.ok(Math.abs(center[0]-352.27)<.02&&Math.abs(center[2]-420.23)<.03);
});
