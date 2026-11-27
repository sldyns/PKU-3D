'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),c=vm.createContext({YY:{},Float32Array});
for(const f of ['math','honghu-marker','honghu-floor','campus-terrain'])vm.runInContext(fs.readFileSync(path.join(root,'src',f+'.js'),'utf8'),c,{filename:f});
const Y=c.YY,F=Y.HonghuFloor,point=Y.HonghuMarker.point;
test('Indexed and expanded hill triangles give the same native support, including edges and overlapping faces',()=>{
 const ramp=(x,z)=>.38*(x+300)-.19*(z+317)+1;
 const points=[[-300,-317],[-296,-317],[-300,-313],[-296,-313]],indices=[0,1,2,1,3,2];
 const vertex=(id,dy=0)=>{const [x,z]=points[id];return [x,ramp(x,z)+dy,z,0,1,0,0,0];};
 const verts=points.flatMap((_,i)=>vertex(i)),expanded=indices.flatMap(i=>vertex(i)),overlap=indices.slice(0,3).flatMap(i=>vertex(i,.2));
 for(const sample of [F.sampler(verts,indices),F.sampler(expanded)]){
  for(const [x,z] of [...points,[-298,-315],[-296.1,-313.2]])assert(Math.abs(sample(x,z)-ramp(x,z))<1e-8);
  assert.equal(sample(-300.2,-315),null);assert.equal(sample(-298,-312.99),null);
 }
 assert(Math.abs(F.sampler(expanded.concat(overlap))(-299,-316)-ramp(-299,-316)-.2)<1e-8);
});
test('The photographed leaf patch receives soil while the wider hill keeps its original corners',()=>{
 for(const p of [[-297.90,-314.28],[-297.44,-313.96]])assert(F.cover(...p)>.70);
 for(const p of [point(0,3),point(9,-1.4),point(-4,-1.1),point(2,-5)])assert.equal(F.cover(...p),0);
 const p=point(.65,-1.5),v=new Float32Array([p[0],2,p[1],0,1,0,8,9,-79,2,-160,0,1,0,8,9]);
 const draw=Y.CampusTerrain.metricDrawMesh({v},F.hillKey).v;
 for(let i=0;i<v.length;i++)if(i%8<6)assert.equal(draw[i],v[i]);
 assert(Math.abs(draw[6]-.65)<.00005);assert(Math.abs(draw[7]+129.5)<.00005);assert.equal(draw[14],0);assert.equal(draw[15],0);
});
test('Leaf fall follows the slope on both axes and shrubs leave a continuous open stair',()=>{
 const floor=(x,z)=>.24*(x+300)-.43*(z+316),parts=[];
 const clusters=[0,1,2].map(i=>({wood:{},leaves:{},litter:{id:i}}));
 F.emit({add:(key,g,m,...rest)=>parts.push({key,g,m,rest})},clusters,{},floor);
 assert(parts.some(p=>p.key==='honghu-autumn-leaf-fall'&&p.g.plantSeasons===4));
 assert(parts.some(p=>p.key.startsWith('site-island-litter-')));
 const start=point(0),right=point(0,1);
 for(const {key,m,rest} of parts){
  const x=m[12],z=m[14],r=(x-start[0])*(right[0]-start[0])+(z-start[1])*(right[1]-start[1]);
  assert.equal(rest[1][1],390);assert(Math.abs(r)>.96);
  if(key.includes('litter')||key.includes('fall')){
   assert(Math.abs(m[13]-floor(x,z)-.004)<.00003);
   assert(Math.abs(m[1]-(.24*m[0]-.43*m[2]))<1e-5);
   assert(Math.abs(m[9]-(.24*m[8]-.43*m[10]))<1e-5);
  }
 }
 const missing=[];F.emit({add:key=>missing.push(key)},clusters,{},()=>null);assert.deepEqual(missing,[]);
});
