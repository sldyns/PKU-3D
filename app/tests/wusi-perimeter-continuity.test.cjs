'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const app=path.resolve(__dirname,'..'),read=name=>fs.readFileSync(path.join(app,'src',name+'.js'),'utf8');
const ctx=vm.createContext({YY:{},Float32Array,atob,performance});
for(const name of ['math','geometry','visibility','footprints','network','walk-network','fences-v35',
 'wusi-court-fence','wusi-field-entry','athletic-field-access','campus-terrain'])vm.runInContext(read(name),ctx);
const viewer=read('app-v29');vm.runInContext(viewer.slice(0,viewer.indexOf('/* Time-based orbit transitions')),ctx);
const Y=ctx.YY,T=Y.CampusTerrain,D=Y.CAMPUS=require('../data/campus.json');
const runs=Y.AthleticFieldAccess.align(Y.WusiFieldEntry.align(Y.WusiCourtFence.align(Y.Fences35.plan(D))));
const dividers=runs.filter(r=>r.source==='athletic-field-access-divider-panel');
function walk(a,b){
 const walker=Y.WalkNetwork.createWalker(D,{network:Y.Network.build([{points:[a,b],w:2}]),fenceRuns:runs});
 assert(walker.enterNearby(a));
 const count=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.08);
 for(let i=1;i<=count;i++)if(!walker.tryStep(a.map((v,k)=>v+(b[k]-v)*i/count)))return false;
 return true;
}
function cross(x,z,pass){
 const a=[x,z-1.8],c=[x,z+1.8];assert.equal(walk(a,c),pass,'south '+a);assert.equal(walk(c,a),pass,'north '+c);
}
test('Nongyuan inner wicket joins the service return to the basketball frontage and stays open on footway 553',()=>{
 const cheek=runs.find(r=>r.source==='wusi-field-entry-enclosure'&&r.c[0]===230.3);
 assert(cheek&&runs.some(r=>r.source==='athletic-field-access-track-panel'&&r.a.every((q,k)=>q===cheek.c[k])));
 assert(runs.some(r=>r.source==='wusi-field-entry-open-leaf'&&r.a.every((q,k)=>q===cheek.a[k])));
 cross(226.08,542.78,true);cross(229.55,543.62,false);
 // Both outer wickets must continue to lead through their full mapped bends.
 for(const id of [553,554]){
  const path=D.features.find(f=>f.properties.pickId===id).geometry.coordinates;
  for(let j=1;j<path.length;j++)assert(walk(path[j-1],path[j])&&walk(path[j],path[j-1]));
 }
});
test('three low screens separate adjacent courts and their free ends leave the track-side circulation strip open',()=>{
 assert.deepEqual(Array.from(dividers,r=>r.pickId),[288,288,198]);
 for(const r of dividers){
  const middle=r.a.map((v,k)=>(v+r.c[k])/2);
  cross(...middle,false);cross(r.a[0]-1.4,r.a[1]+.08,true);
  assert(runs.some(s=>s.pickId===r.pickId&&s.source.startsWith('way/')&&Y.Footprints.distSegment(r.c,s.a,s.c)<1e-8));
 }
 for(const [x,z] of [[307.85,538.9],[361.7,535.5]])cross(x,z,true);
 for(const [a,c] of [[[373.46,614.80],[373.31,612.01]],[[373.29,615.75],[376.08,615.57]],
   [[379.15,664.21],[376.35,664.36]],[[365.31,537.68],[362.51,537.82]]])assert(walk(a,c)&&walk(c,a));
});
test('baked divider post feet embed in each actual court slab and tops stay 2.45 m above it',()=>{
 T.configure(require('../data/campus-relief.json'));
 const frames=[];
 Y.AthleticFieldAccess.emit({add(key,g,m,colour,meta){
  if(!key.endsWith('divider-panel-frame'))return;
  const row=new Float32Array([...m,.4,.5,.4,1,...meta,0,0,1,1]);
  T.place(key,row,Y.Visibility.prepare(row,g),g,false,runs);
  let lo=Infinity,hi=-Infinity;
  const top=T.objectHeight(meta[1],row[12],row[14])+.20;
  for(let j=1;j<g.v.length;j+=8){const y=row[13]+g.v[j]-top;lo=Math.min(lo,y);hi=Math.max(hi,y);}
  assert(Math.abs(lo+.006)<.00001);assert(Math.abs(hi-2.45)<.00001);frames.push(g);
 }});
 assert.equal(frames.length,54);assert.equal(new Set(frames).size,1);
});
