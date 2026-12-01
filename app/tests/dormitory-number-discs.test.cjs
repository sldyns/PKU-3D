'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),ctx=vm.createContext({Float32Array,YY:{},document:{createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>{}})})}});
function load(name){vm.runInContext(fs.readFileSync(path.join(root,'src',name+'.js'),'utf8'),ctx,{filename:name});}
for(const name of ['math','geometry','models','footprints'])load(name);
const Y=ctx.YY;
Y.Architecture30={render(){}};
for(const n of ['019','024','038'])load('building'+n+'-v46');
load('dormitory-number-discs');
const features=JSON.parse(fs.readFileSync(path.join(root,'data/campus.json'))).features;
const rows=[],engine={add(key,geo,m,color,meta){rows.push({key,geo,m,color,id:meta[1],material:meta[0]});}};
Y.DormitoryNumberDiscs.emit(engine);
const discs=rows.filter(r=>r.key==='dormitory-number-rim');

test('four discs face the photographed walls and stay with the correct wing owners',()=>{
 assert.deepEqual(discs.map(r=>r.id),[85,131,80,80]);
 for(const [i,[x,y,z,nx,nz,d]] of [
  [10.62,4.98,600.42,-.04,-1,.42],[-24.56,5.55,580.99,1,-.04,.42],
  [-189.76,5.38,677.00,-1,.04,.54],[-132.62,5.12,674.48,1,-.04,.54]
 ].entries()){
  const m=discs[i].m;
  assert(Math.hypot(m[12]-x,m[13]-y,m[14]-z)<.015);
  assert(Math.abs(m[5]-d)<.001&&m[8]*nx+m[10]*nz>.99*d);
 }
 for(const key of new Set(rows.map(r=>r.key))){
  const members=rows.filter(r=>r.key===key);
  assert(members.every(r=>r.geo===members[0].geo),key+' shares its immutable mesh');
 }
});

test('the numeral fronts are solid, outward-facing and keep the counters of 30 and 38 open',()=>{
 const inside=(x,y,g)=>{
  for(let i=0;i<g.v.length;i+=24){
   const a=g.v.slice(i,i+2),b=g.v.slice(i+8,i+10),c=g.v.slice(i+16,i+18);
   const cross=(p,q)=>(q[0]-p[0])*(y-p[1])-(q[1]-p[1])*(x-p[0]);
   if(Math.min(cross(a,b),cross(b,c),cross(c,a))>=-1e-8)return true;
  }
  return false;
 };
 for(const r of rows.filter(r=>/number-\d+$/.test(r.key))){
  const v=r.geo.v;assert(v.length>0&&v.every(Number.isFinite));
  for(let i=0;i<v.length;i+=8){
   assert(v[i+5]>.999);
   assert(Math.hypot(v[i],v[i+1])<.44);
   assert(v[i+2]>.051&&v[i+2]<.058);
  }
  assert(inside(-.188,.23,r.geo));
  if(r.key.endsWith('30')){
   assert(!inside(.188,0,r.geo));assert(inside(.05,0,r.geo));
  }
  if(r.key.endsWith('38')){
   assert(!inside(.188,.12,r.geo)&&!inside(.188,-.115,r.geo));
   assert(inside(.188,0,r.geo));
  }
 }
});

test('each disc bears directly against opaque facade geometry across its diameter',()=>{
 const walls=[...rows.filter(r=>r.key==='dormitory38-number-pier')];
 const builder=new Y.Builder({add(key,g,m,c,p){
  if(key.endsWith('-box')&&[18,24].includes(p[0]))walls.push({id:p[1],m});
 }});
 for(const f of features.filter(f=>discs.some(r=>r.id===f.properties.pickId))){
  Y.Architecture30.render(builder,f,()=>{});
 }
 const inverse=walls.map(w=>({id:w.id,m:Y.M.inverse(w.m)}));
 for(const disc of discs){
  const near=inverse.filter(w=>w.id===disc.id);
  function supported(x,y,depth){
   const point=Y.M.apply(disc.m,[x,y,depth,1]);
   return near.some(w=>Y.M.apply(w.m,point).slice(0,3).every(q=>Math.abs(q)<=.5001));
  }
  for(const [x,y] of [[0,0],[-.45,0],[.45,0],[0,-.45],[0,.45]]){
   assert(supported(x,y,-.023),'unbacked '+disc.id+' at '+[x,y]);
   assert(!supported(x,y,.09),'occluded '+disc.id+' at '+[x,y]);
  }
 }
});
