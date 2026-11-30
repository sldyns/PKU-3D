const test=require('node:test'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),read=n=>fs.readFileSync(path.join(root,n),'utf8');
const c=vm.createContext({YY:{},Math,Float32Array,Map,Set,atob});
for(const s of ['data','math','geometry','campus-terrain','west-shore-footpath'])
 vm.runInContext(read('src/'+s+'.js'),c);
const Y=c.YY,W=Y.WestShoreFootpath,T=Y.CampusTerrain;
const f=Y.CAMPUS.features.find(f=>f.properties.pickId===687),line=f.geometry.coordinates;
const ribbon=Float32Array.from(Y.Geo.ribbon(line,f.properties.width,.12).v);
const original=ribbon.subarray(6*48,9*48),rows=new Float32Array(28);rows[20]=7;
const rendered=new Map();W.emit({add(k,g,m,tint,meta){rendered.set(k,{g,tint,meta});}});
T.configure(JSON.parse(read('data/campus-relief.json')));
function area(v){
 let sum=0;
 for(let i=0;i<v.length;i+=24)sum+=Math.abs((v[i+8]-v[i])*(v[i+18]-v[i+2])-(v[i+10]-v[i+2])*(v[i+16]-v[i]))/2;
 return sum;
}
function tops(v,x,z){
 const h=[];
 for(let i=0;i<v.length;i+=24){
  const ax=v[i+8]-v[i],az=v[i+10]-v[i+2],bx=v[i+16]-v[i],bz=v[i+18]-v[i+2],det=ax*bz-az*bx;
  const s=((x-v[i])*bz-(z-v[i+2])*bx)/det,t=(ax*(z-v[i+2])-az*(x-v[i]))/det;
  if(Math.min(s,t,1-s-t)>=-1e-8)h.push(v[i+1]+s*(v[i+9]-v[i+1])+t*(v[i+17]-v[i+1]));
 }
 return h;
}
test('only the six witnessed ribbon faces leave the common footway batch',()=>{
 const geometry={v:ribbon,detailWidth:0},spatial=new Float32Array(5),fit=W.fit(W.sourceKey,rows,spatial,geometry);
 assert.deepEqual(Array.from(fit.removedTriangles),[12,13,14,15,16,17]);
 assert.deepEqual(fit.geometry.v,Float32Array.from([...ribbon.slice(0,6*48),...ribbon.slice(9*48)]));
 assert.deepEqual(W.fit(W.sourceKey,rows,spatial,{v:Array.from(ribbon)}).geometry.v,fit.geometry.v);
 assert.equal(fit.data,rows);assert.equal(fit.spatial,spatial);
 assert.equal(W.fit(W.sourceKey,rows,spatial,fit.geometry),null);
 assert.equal(W.fit('roads-pond-ground-cut-5',rows,spatial,geometry),null);
 const raised=ribbon.slice();for(let i=1;i<raised.length;i+=8)raised[i]+=.1;
 assert.equal(W.fit(W.sourceKey,rows,spatial,{v:raised}),null);
});
test('cross flags, pebble shoulders and narrow edging partition the same sloping surface',()=>{
 assert.equal(rendered.size,3);
 assert.ok(Math.abs([...rendered.values()].reduce((n,p)=>n+area(p.g.v),0)-area(original))<1e-8);
 // The photographed flags fill about half the ribbon across their width,
 // separated lengthwise by pebble bands. Read the exact first cross-section.
 const flag=rendered.get('site-walk-west-shore-flags').g.v;
 const fraction=Math.hypot(flag[16]-flag[8],flag[18]-flag[10])/f.properties.width;
 assert.ok(fraction>.475&&fraction<.525);
 const base=T.warp(W.sourceKey,{v:original}).v,parts=[...rendered].map(([key,{g,meta}])=>{
  assert.equal(meta[1],687);assert.equal(meta[0],key.endsWith('pebbles')?55:21);
  return T.warp(key,g).v;
 });
 for(let n=6;n<9;n++){
  const a=line[n],b=line[n+1],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
  for(let along=.022;along<len-.03;along+=.168)for(let d=-.917;d<=.92;d+=.129){
   const x=a[0]+(dx*along-dz*d)/len,z=a[1]+(dz*along+dx*d)/len,h=tops(base,x,z);
   if(!h.length)continue;
   const top=parts.flatMap(v=>tops(v,x,z));
   assert.equal(top.length,1,'one visible finish at '+[x,z]);
   assert.ok(Math.abs(top[0]-h[0])<.00005);
  }
 }
});
test('only the two witnessed pebble beds request the full pebble program',()=>{
 const context=vm.createContext({YY:{M:{},Visibility:{prepareSingle(){}}},clearTimeout});
 for(const src of ['material-detail','engine'])vm.runInContext(read('src/'+src+'.js'),context);
 const e=Object.create(context.YY.Engine.prototype);
 for(const [material,owner,plain] of [[55,154,false],[55,687,false],[55,686,true],[21,687,true]]){
  const data=new Float32Array(28);data[20]=material;data[21]=owner;
  const bucket={data,count:1,uniformMaterial:material,materials:new Set([material]),vertexCount:3,resource:{}};
  e.compileBucket(bucket,{});
  assert.equal(bucket.primaryOpaque,plain);
 }
});
test('soil margins follow the three mapped sections of the photographed two-metre path',()=>{
 const shader=read('src/material-detail.js');
 const body=shader.split('void westShoreSoil(')[1].split('\n}')[0];
 const points=Array.from(body.matchAll(/\b[abcd]=vec2\(([-.\d]+),([-.\d]+)\)/g),m=>[+m[1],+m[2]]);
 assert.deepEqual(points,Array.from(line.slice(6,10),p=>Array.from(p)));
 assert.equal(f.properties.width,2);
});
