'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.join(__dirname,'..','src'),read=name=>fs.readFileSync(path.join(root,name+'.js'),'utf8');
const ctx=vm.createContext({YY:{},Float32Array,atob,performance});
for(const f of ['math','geometry','footprints','visibility','network','walk-network','fences-v35','wusi-court-fence','wusi-field-entry','athletic-field-access'])vm.runInContext(read(f),ctx);
const app=read('app-v29');vm.runInContext(app.slice(0,app.indexOf('/* Time-based orbit transitions')),ctx);
const Y=ctx.YY,field=Y.AthleticFieldAccess,D=require('../data/campus.json');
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
test('the original high wire is removed at the north gate without trimming the shared eastern enclosure',()=>{
 const m=Y.M.transform,beam=Y.Geo.box(),yaw=Math.atan2(z(0)-z(1),1);
 const record=(x,id,scale,offset=0)=>[...m([x,2,z(x)+offset],scale,yaw),.4,.5,.4,1,29,id,0,0,0,0,1,1];
 const rows=new Float32Array([record(307.3,288,[.018,3.64,.018]),record(307.1,288,[2.36,.065,.065]),record(307.2,288,[.09,3.8,.09]),record(322,288,[.018,3.64,.018]),record(307.3,289,[.018,3.64,.018]),record(307.3,288,[.018,3.64,.018],.4)].flat());
 const r=field.fit('box',rows,Y.Visibility.prepare(rows,beam),beam);assert.equal(r.count,3);assert.deepEqual(r.data,rows.slice(3*28));assert.deepEqual(r.spatial,Y.Visibility.prepare(r.data,beam));assert.equal(field.fit('box',r.data,r.spatial,beam),null);
 const found=new Map();
 field.emit({add(k,g,matrix,color,meta){assert([49,288].includes(meta[1]));assert(g.v.length&&g.v.every(Number.isFinite));if(found.has(k))assert.equal(found.get(k),g);found.set(k,g);}});
 assert(found.has('athletic-field-access-field-transom-wire'));assert(found.has('athletic-field-access-track-panel-base'));
});
