const assert=require('node:assert/strict'),test=require('node:test');
const {load,capture}=require('./campus338-model-helper.cjs');
function legacyRoofOnly(file,code){
 if(file!=='src/legacy/districts-v16.js')return code;
 // Replace the current roof-coordinate helpers with the old radial sweep.
 // Keep all current non-roof code and wrappers. The tested contract is emitted
 // geometry; this counterfactual does not pin a particular current fit formula.
 const method=code.indexOf('P.qiuGymnasium=function'),start=code.indexOf(' const a0=',method),end=code.indexOf(' const pointCache=',start);
 assert.ok(method>=0&&start>method&&end>start,'roof-coordinate helper boundary exists');
 return code.slice(0,start)+' const a0=Math.atan2(-B,A),twist=t=>2.15*Math.pow(1-t,1.4),fraction=t=>t,inverseFraction=u=>u;\n'+code.slice(end);
}
function direct(state){
 const {Y}=state,f=Y.CAMPUS.features.find(f=>f.properties.pickId===40),out=[];
 const b=new Y.Builder({add(k,g,m,c,p){out.push({k,v:Array.from(g.v),m:Array.from(m),c,p:Array.from(p)});}});b.id=40;
 const source=Y.ARCHIVE.legacy[String(f.properties.legacyId)],w=source.modelSize?.[0]||source.w*2.5,d=source.modelSize?.[1]||source.d*2.5;
 b.qiuGymnasium(source,w,d);return{out,w,d};
}
test('Qiu two leaves retain full tessellation and have finite upward normals and triangle winding',()=>{
 const current=load();assert.ok(current.loaded.includes('src/legacy/districts-v16.js'));
 const {out}=direct(current),roofs=out.filter(r=>/^qiu26-roof-/.test(r.k)&&!/-crest|-seams/.test(r.k));assert.equal(roofs.length,2);
 let triangles=0;
 for(const r of roofs){
  assert.equal(r.v.length,96*48*6*8);assert.ok(r.v.every(Number.isFinite));
  for(let i=0;i<r.v.length;i+=8){assert.ok(Math.abs(Math.hypot(...r.v.slice(i+3,i+6))-1)<1e-5);assert.ok(r.v[i+4]>0);}
  for(let i=0;i<r.v.length;i+=24){const a=r.v.slice(i,i+3),b=r.v.slice(i+8,i+11),c=r.v.slice(i+16,i+19);assert.ok((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])>0,'upward face winding');triangles++;}
 }
 assert.equal(triangles,18432);
});
test('Qiu crest curls across the north side to the east edge with a half-turn opposing leaf',()=>{
 const {out,w,d}=direct(load()),crests=[0,1].map(i=>out.find(r=>r.k.startsWith(`qiu26-roof-${i}-`)&&r.k.endsWith('-crest')));
 assert.ok(crests.every(Boolean));
 const points=r=>{const p=[];for(let i=0;i<r.v.length;i+=48)p.push(r.v.slice(i,i+3));p.push(r.v.slice(r.v.length-48+8,r.v.length-48+11));return p;};
 const a=points(crests[0]),b=points(crests[1]);assert.equal(a.length,97);
 assert.ok(a[0][0]<-14&&Math.abs(a[0][2])<1,'inner crest joins west rim');
 assert.ok(Math.abs(a.at(-1)[0]-w/2)<1e-6,'outer crest ends on east side');
 assert.ok(a.at(-1)[2]<-d*.26&&a.at(-1)[2]>-d*.36,'side endpoint stays away from northeast corner');
 const first=[a[1][0]-a[0][0],a[1][2]-a[0][2]],last=[a.at(-1)[0]-a.at(-2)[0],a.at(-1)[2]-a.at(-2)[2]];
 assert.ok(Math.abs(first[0]/first[1])<.02,'inner tangent follows central rim');
 assert.ok(Math.abs(last[1]/last[0])<.02,'outer tangent reaches side horizontally');
 let maxTurn=0,previousFraction=-1;
 for(let i=0;i<a.length;i++){
  const x=a[i][0],z=a[i][2],angle=Math.atan2(z,x),radius=Math.hypot(x,z),outer=Math.min(w/2/Math.max(1e-9,Math.abs(Math.cos(angle))),d/2/Math.max(1e-9,Math.abs(Math.sin(angle)))),fraction=(radius-16)/(outer-16);
  assert.ok(fraction>previousFraction,'generated normalized radius never folds back');previousFraction=fraction;
  if(i){assert.ok(x>a[i-1][0],'northern crest advances continuously east');assert.ok(z<a[i-1][2],'northern crest advances north without reversal');}
  if(i>0&&i<a.length-1){const u=[x-a[i-1][0],z-a[i-1][2]],v=[a[i+1][0]-x,a[i+1][2]-z],cos=(u[0]*v[0]+u[1]*v[1])/Math.hypot(...u)/Math.hypot(...v);maxTurn=Math.max(maxTurn,Math.acos(Math.min(1,Math.max(-1,cos)))*180/Math.PI);}
 }
 assert.ok(maxTurn<2,'actual crest has continuous curvature, no rectangle-radius corner kink');
 assert.ok(Math.abs(previousFraction-1)<1e-6);
 let sweep=0;
 for(let i=1;i<a.length;i++){let delta=Math.atan2(a[i][2],a[i][0])-Math.atan2(a[i-1][2],a[i-1][0]);while(delta>Math.PI)delta-=2*Math.PI;while(delta< -Math.PI)delta+=2*Math.PI;assert.ok(delta>0,'same handed turn throughout crest');sweep+=delta;}
 assert.ok(sweep>2.3&&sweep<2.7,'reference-supported northern curl rather than old opposite-handed roof');
 for(let i=0;i<a.length;i++){assert.ok(Math.abs(a[i][0]+b[i][0])<1e-5);assert.ok(Math.abs(a[i][2]+b[i][2])<1e-5);assert.ok(Math.abs(a[i][1]-b[i][1])<1e-5);}
});
test('roof parameter change preserves non-roof model records and integrated dome corrections',()=>{
 const base=load({transform:legacyRoofOnly}),current=load(),a=direct(base),b=direct(current);
 const nonRoof=r=>!r.k.startsWith('qiu26-roof-')&&r.p[3]!==2.1;
 assert.deepEqual(b.out.filter(nonRoof),a.out.filter(nonRoof),'body, windows, entry and glazed dome are not roof leaf geometry');
 const ra=capture(base,40),rb=capture(current,40),dome=out=>out.filter(r=>r.k.includes('dome-normal194'));
 assert.equal(dome(rb.out).length,864);assert.deepEqual(dome(rb.out),dome(ra.out));
 assert.equal(JSON.stringify(ra.f.geometry),JSON.stringify(rb.f.geometry));
 for(const r of rb.out){assert.ok(r.v.every(Number.isFinite));assert.ok(r.m.every(Number.isFinite));}
});
test('all forty north treads face the plaza and meet the exterior landing before the closed glass',()=>{
 const state=load(),{Y}=state,{APP}=require('./campus338-model-helper.cjs');
 const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
 const file='src/qiu-north-steps.js';
 assert.ok(state.scripts.includes(file));
 vm.runInNewContext(fs.readFileSync(path.join(APP,file),'utf8'),{YY:Y});
 const q=Y.QiuNorthSteps,levels=new Map();let door,landing;
 for(const r of capture(state,40).out){
  if(!/qiu36-(?:front-stair|entry-glazing|top-landing)$|clipped-40-qiu-#beb9ad/.test(r.k))continue;
  const row=new Float32Array(28);row.set(r.m);row.set(r.p,20);
  const fit=q.fit(r.k,row,{v:r.v}),v=fit.geometry.v,m=fit.data;
  if(r.k.endsWith('entry-glazing')){
   assert.equal(q.collisionPart(r.k,m,0),'wall');door=[m[12],m[14]];continue;
  }
  assert.equal(q.collisionPart(r.k,m,0),'stair');
  if(r.k.endsWith('top-landing')){
   landing=[m[12],m[14]];continue;
  }
  for(let i=0;i<v.length;i+=24){
   const p=[0,8,16].map(k=>Y.M.apply(m,[...v.slice(i+k,i+k+3),1]));
   const n=Y.M.cross(Y.M.sub(p[1],p[0]),Y.M.sub(p[2],p[0]));
   if(n[1]<=.99*Math.hypot(...n))continue;
   const h=+p[0][1].toFixed(3),points=levels.get(h)||[];points.push(...p);levels.set(h,points);
  }
 }
 const sorted=[...levels].sort((a,b)=>a[0]-b[0]);assert.equal(sorted.length,40);
 const centre=points=>[0,2].map(axis=>points.reduce((sum,p)=>sum+p[axis],0)/points.length);
 const near=(p,expected,tol)=>Math.hypot(p[0]-expected[0],p[1]-expected[1])<tol;
 assert.ok(near(centre(sorted[0][1]),[436.39,440.53],.10));
 assert.ok(near(centre(sorted.at(-1)[1]),[437.16,457.46],.10));
 assert.ok(sorted.slice(1).every(([y],i)=>Math.abs(y-sorted[i][0]-.16)<.001));
 assert.ok(near(door,[437.57,466.65],.10));
 assert.ok(landing[1]>457.5&&landing[1]<door[1]);
});
test('each granite riser presents a staggered front and a light-catching edge to the north plaza',()=>{
 const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
 const {APP}=require('./campus338-model-helper.cjs'),ctx=vm.createContext({YY:{}});
 for(const name of ['math','geometry','qiu-north-facade','qiu-north-steps'])vm.runInContext(fs.readFileSync(path.join(APP,'src',name+'.js'),'utf8'),ctx);
 const rows=new Map(),colours=new Set();
 ctx.YY.QiuNorthSteps.emit({add(key,g,m,col,meta){
  if(!key.startsWith('qiu-north-granite-front-'))return;
  assert.equal(meta[0],10);assert.equal(meta[1],40);colours.add(col);
  for(let i=0;i<g.v.length;i+=24){
   const v=g.v,ny=v[i+4],nz=v[i+5];
   if(ny<.5||nz>-.3)continue;
   const top=Math.max(v[i+1],v[i+9],v[i+17]),n=Math.round(top/.16);
   assert.ok(Math.abs(top-n*.16)<.0001);
   const span=Math.max(v[i],v[i+8],v[i+16])-Math.min(v[i],v[i+8],v[i+16]);
   assert.ok(span>.3&&span<2.3,'a dressed stone face, bounded by its joints');
   const joints=rows.get(n)||new Set();joints.add(Math.min(v[i],v[i+8],v[i+16]).toFixed(3));rows.set(n,joints);
  }
 }});
 assert.ok(colours.size>=3);assert.equal(rows.size,40);
 for(let n=1;n<=40;n++){
  assert.ok(rows.get(n).size>20);
  if(n>1)assert.ok([...rows.get(n)].some(x=>!rows.get(n-1).has(x)),'adjacent courses stagger their joints');
 }
});
