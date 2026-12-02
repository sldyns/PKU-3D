'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),path=require('node:path'),fs=require('node:fs');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
test('Yiyuan glazed bays replace the local wall and the two prior panes with recessed lights',()=>{
 const canvas=()=>({getContext:()=>new Proxy({measureText:t=>({width:t.length*55})},{get:(o,k)=>k in o?o[k]:()=>{}})});
 const ctx=vm.createContext({YY:{},document:{createElement:canvas},Float32Array,atob});
 for(const s of ['data','math','geometry','models','footprints','architecture-data','architecture-adapter','architecture-v30','legacy/landmarks','visibility','yiyuan46-details','yiyuan-east-windows'])vm.runInContext(fs.readFileSync(path.join(root,'src',s+'.js'),'utf8'),ctx);
 const Y=ctx.YY,part=Y.YiyuanEastWindows,groups=new Map();
 const builder=new Y.Builder({add(key,g,m,col,meta,uv=[0,0,1,1]){
  if(!part.handles(key))return;
  const bucket=groups.get(key)||{rows:[],g};groups.set(key,bucket);
  bucket.rows.push(...m,...Y.M.color(col),1,...meta,...uv);
 }});
 const f=Y.CAMPUS.features.find(f=>f.properties.pickId===46);
 Y.Architecture30.render(builder,f,(k,g,col,mat,id)=>builder.e.add(k,g,Y.M.identity(),col,[mat,id,0,0]));
 function hit(g,x,y,world){
  for(let i=0;i<g.v.length;i+=24){
   const tri=[0,8,16].map(n=>Array.from(g.v.slice(i+n,i+n+3))).map(p=>world?Y.Yiyuan46.local(p):p);
   if(tri.some(p=>Math.abs(p[2])>.3))continue;
   const [a,b,c]=tri;
   const det=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);
   const area=det(a,b,c);if(Math.abs(area)<1e-8)continue;
   if([det(a,b,[x,y]),det(b,c,[x,y]),det(c,a,[x,y])].every(d=>d*Math.sign(area)>=-1e-8))return true;
  }return false;
 }
 const report={};
 for(const [k,{rows,g}] of groups){
  const data=Float32Array.from(rows),sp=Y.Visibility.prepare(data,g),r=part.fit(k,data,sp,g);
  assert.equal(part.fit(k,r.data,r.spatial,r.geometry),null);
  if(k==='box'||k==='recessFrametrue'){assert.equal(r.count,data.length/28-2);continue;}
  report.wall=r.geometry;
  for(const x of [-5.9,-3.64,-1.64,.31,2.38,4.37,5.7])for(const y of [4.49,5.61,6.2,7.9]){
   assert.ok(hit(g,x,y,true));
   assert.equal(hit(r.geometry,x,y,true),Math.abs(x)>5.12);
  }
 }
 assert.ok(report.wall);
 const pieces={};part.emit({add(k,g,m,c,p){pieces[k.split('-').at(-1)]=g;assert.equal(p[1],46);}});
 for(let i=0;i<5;i++)for(const y of [4.36,5.64,6.22,7.66,8.48]){
  const x=-5.12+(i+.5)*2.048+.22;
  assert.ok(hit(pieces.glass,x,y,false));assert.ok(!hit(pieces.stone,x,y,false));
 }
 assert.ok(hit(pieces.stone,.24,6.94,false));
});

test('Yi Yuan east landing faces a door leaf and replaces the old stone spur with one paved frontage',()=>{
 const c=vm.createContext({YY:{},Float32Array});
 for(const name of ['data','math','geometry','yiyuan-entrance'])vm.runInContext(fs.readFileSync(path.join(root,'src',name+'.js'),'utf8'),c);
 const Y=c.YY,E=Y.YiyuanEntrance,feature=Y.CAMPUS.features.find(f=>f.properties.id===E.source);
 const line=feature.geometry.coordinates,p=E.passage(E.source,line);
 assert.deepEqual(Array.from(p[0]),Array.from(line[0]));
 assert.deepEqual(Array.from(p.at(-1)),Array.from(E.point(1.73,.50)));
 assert.deepEqual(Array.from(E.passage(E.source,[...line].reverse()),q=>Array.from(q)),Array.from(p,q=>Array.from(q)).reverse());
 assert.equal(E.passage(E.source,[line[0],[0,0]]),null);
 const original=Float32Array.from(Y.Geo.ribbon(line,feature.properties.width,.12).v);
 const neighbor=Float32Array.from(Y.Geo.ribbon([[0,0],[2,3]],2,.12).v);
 const group=new Float32Array(original.length+neighbor.length);group.set(original);group.set(neighbor,original.length);
 assert.deepEqual(Array.from(E.paving(E.stoneKey,group)),Array.from(neighbor));
 const surface=E.paving(E.roadKey,neighbor);
 assert.deepEqual(Array.from(surface.slice(0,neighbor.length)),Array.from(neighbor));
 const faces=surface.subarray(neighbor.length);assert.equal(faces.length,96);
 for(let i=0;i<faces.length;i+=24){
  const [ax,ay,az]=faces.slice(i,i+3),[bx,,bz]=faces.slice(i+8,i+11),[cx,,cz]=faces.slice(i+16,i+19);
  assert((bz-az)*(cx-ax)-(bx-ax)*(cz-az)>0);
  assert(Math.abs(ay-.12)<1e-7);
 }
 const parts={};E.emit({add:(key,g,m,color,meta)=>{assert.equal(meta[1],46);parts[key]={g,m};}});
 const stair=parts['yiyuan46-lower-tread'];assert(Math.abs(stair.m[13]+stair.m[5]/2-.225)<1e-6);
 const guards=parts['yiyuan46-porch-guards'].g.v;
 for(let i=0;i<guards.length;i+=8){assert(Math.abs(guards[i])>3.17);assert(guards[i+1]>=.29999);}
});
