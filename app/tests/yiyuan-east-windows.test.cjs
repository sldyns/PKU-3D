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
