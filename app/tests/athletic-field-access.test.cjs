'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.join(__dirname,'..','src'),read=name=>fs.readFileSync(path.join(root,name+'.js'),'utf8');
const ctx=vm.createContext({YY:{},Float32Array,atob,performance});
for(const f of ['math','geometry','footprints','visibility','network','walk-network','fences-v35','wusi-court-fence','wusi-field-entry','athletic-field-access'])vm.runInContext(read(f),ctx);
const app=read('app-v29');vm.runInContext(app.slice(0,app.indexOf('/* Time-based orbit transitions')),ctx);
const Y=ctx.YY,field=Y.AthleticFieldAccess,D=require('../data/campus.json');
Y.CAMPUS=D;
const old=Y.WusiFieldEntry.align(Y.WusiCourtFence.align(Y.Fences35.plan(D))),next=field.align(old);
const z=x=>538.018+(x-321.93)*(535.375-538.018)/(363.795-321.93);
function walk(runs,a,b){
 const w=Y.WalkNetwork.createWalker(D,{network:Y.Network.build([{points:[a,b],w:2}]),fenceRuns:runs});
 if(!w.enterNearby(a))return false;
 const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.12);
 for(let j=1;j<=n;j++)if(!w.tryStep(a.map((v,i)=>v+(b[i]-v)*j/n)))return false;
 return true;
}
test('walkers enter the May Fourth track through the open half of the observed north gate',()=>{
 const from=x=>[x,z(x)-2.5],to=x=>[x,z(x)+3];
 assert(!walk(old,from(307.85),to(307.85)));
 for(const x of [307.2,307.85,308.52,361.7]){
  assert(walk(next,from(x),to(x)),String(x));assert(walk(next,to(x),from(x)),String(x));
 }
 for(const x of [302.6,305.2,311.0,358.0])assert(!walk(next,from(x),to(x)),String(x));
 assert.equal(field.align(next),next);
});
test('East Playground visitors enter through the wicket, while its street access runs along the outside of the fence',()=>{
 const a=[252.65,-150.70],b=[251.5,-155.20];
 assert(walk(next,a,b));assert(walk(next,b,a));
 const outside=[247.78,-149.63],inside=[246.74,-153.81];
 assert(walk(old,outside,inside));assert(!walk(next,outside,inside));
 assert(walk(next,[241.0,-147.43],[253.4,-150.47]));
 const runs=next.filter(r=>r.pickId===49);
 for(const x of [239.194,252.52]){
  const added=runs.filter(r=>r.source.startsWith('athletic-')).flatMap(r=>[r.a,r.c]).find(p=>Math.abs(p[0]-x)<.001);
  assert(added&&runs.some(r=>r.source==='way/226702532'&&[r.a,r.c].some(p=>Math.hypot(p[0]-added[0],p[1]-added[1])<1e-8)));
 }
});
test('the East Playground wicket paving meets the drawn lane and the level pitch',()=>{
 vm.runInContext(read('campus-terrain'),ctx);
 const T=Y.CampusTerrain,key='site-walk-east-field-wicket';
 T.configure(require('../data/campus-relief.json'));
 let surface;
 field.emit({add(k,g){if(k===key)surface=T.warp(k,g).v;}});
 const road=D.features.find(f=>f.properties.pickId===452);
 const edge=Y.Geo.ribbon(road.geometry.coordinates,road.properties.width,.12).v;
 const lane=[[edge[0],edge[2]],[edge[8],edge[10]]];
 const pitch=D.features.find(f=>f.properties.pickId===49).geometry.coordinates[0].slice(1,3);
 let laneEnd=0,turfEnd=0;
 for(let i=0;i<surface.length;i+=24){
  if(surface[i+4]<.95)continue;
  for(const j of [i,i+8,i+16]){
   const x=surface[j],y=surface[j+1],z=surface[j+2];
   if(Y.Footprints.distSegment([x,z],...lane)<.00002){
    assert(Math.abs(y-T.height(x,z)-.12)<.00001);laneEnd++;
   }
   if(Y.Footprints.distSegment([x,z],...pitch)<.00002){
    assert(Math.abs(y-T.objectHeight(49,x,z)-.20)<.00001);turfEnd++;
   }
  }
 }
 assert(laneEnd>=2&&turfEnd>=2);
});
test('the original high wire is removed at the north gate without trimming the shared eastern enclosure',()=>{
 const m=Y.M.transform,beam=Y.Geo.box(),yaw=Math.atan2(z(0)-z(1),1);
 const record=(x,id,scale,offset=0)=>[...m([x,2,z(x)+offset],scale,yaw),.4,.5,.4,1,29,id,0,0,0,0,1,1];
 const rows=new Float32Array([record(307.3,288,[.018,3.64,.018]),record(307.1,288,[2.36,.065,.065]),record(307.2,288,[.09,3.8,.09]),record(322,288,[.018,3.64,.018]),record(307.3,289,[.018,3.64,.018]),record(307.3,288,[.018,3.64,.018],.4)].flat());
 const r=field.fit('box',rows,Y.Visibility.prepare(rows,beam),beam);assert.equal(r.count,3);assert.deepEqual(r.data,rows.slice(3*28));assert.deepEqual(r.spatial,Y.Visibility.prepare(r.data,beam));assert.equal(field.fit('box',r.data,r.spatial,beam),null);
 const found=new Map();
 field.emit({add(k,g,matrix,color,meta){assert(k.includes('-divider-')?[198,288].includes(meta[1]):[49,288].includes(meta[1]));assert(g.v.length&&g.v.every(Number.isFinite));if(found.has(k))assert.equal(found.get(k),g);found.set(k,g);}});
 assert(found.has('athletic-field-access-field-transom-wire'));assert(found.has('athletic-field-access-track-panel-base'));
});
