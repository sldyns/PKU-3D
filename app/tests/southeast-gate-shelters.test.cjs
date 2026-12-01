const test=require('node:test');
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const app=path.resolve(__dirname,'..');
const ctx=vm.createContext({YY:{},document:{createElement:()=>({getContext:()=>({scale(){}})})}});
const Y=ctx.YY;
Y.CAMPUS=JSON.parse(readFileSync(path.join(app,'data/campus.json'),'utf8'));
for(const name of ['math','geometry','models','visibility','gates-v33','gate766-details','southeast-gate-shelters']){
 vm.runInContext(readFileSync(path.join(app,'src',name+'.js'),'utf8'),ctx,{filename:name});
}
const gate=Y.CAMPUS.features.find(f=>f.properties.pickId===766),original=new Map();
Y.Gates33.render(new Y.Builder({add(key,g,m,c,meta,uv=[0,0,1,1]){
 if(!original.has(key))original.set(key,{g,rows:[]});
 original.get(key).rows.push(...m,...Y.M.color(c),1,...meta,...uv);
}}),gate);
function fitted(key){
 const {g,rows}=original.get(key),raw=new Float32Array(rows),bounds=Y.Visibility.prepare(raw,g);
 return Y.SoutheastGateShelters.fit(key,raw,bounds,g);
}
function checkTriangles(geom){
 assert.ok(geom.v.every(Number.isFinite));
 for(let i=0;i<geom.v.length;i+=24){
  const [a,b,c]=[0,8,16].map(k=>geom.v.slice(i+k,i+k+3));
  const normal=Y.M.cross(Y.M.sub(b,a),Y.M.sub(c,a));
  assert.ok(Math.hypot(...normal)>1e-10,`collapsed triangle ${i/24}`);
 }
}
test('the paired roof sheets and fluted faces share an arc and retain both source transforms',()=>{
 const roof=fitted('southeast33-blue-canopy'),face=fitted('gate766-east-arched-end');
 for(const [fit,key] of [[roof,'southeast33-blue-canopy'],[face,'gate766-east-arched-end']]){
  assert.equal(fit.count,2);checkTriangles(fit.geometry);
  assert.deepEqual([...fit.data.slice(0,16)],[...new Float32Array(original.get(key).rows.slice(0,16))]);
  assert.ok(fit.spatial.every(Number.isFinite));
 }
 const vertices=face.geometry.v.filter((_,i)=>i%8===2);
 assert.ok(new Set(vertices.map(z=>z.toFixed(5))).size>8,'flutes have physical depth');
 const roofVertices=roof.geometry.v;
 for(let i=0;i<roofVertices.length;i+=8){
  if(roofVertices[i+4]<=.75)continue;
  assert.ok(roofVertices[i+1]>2.98&&roofVertices[i+1]<3.79);
 }
});
test('only original shelter frames are replaced in both shared tables',()=>{
 for(const [key,removed] of [['box',16],['cyl8_1',144]]){
  const {rows,g}=original.get(key),neighbour=rows.slice(0,28);neighbour[21]=765;
  const data=new Float32Array([...neighbour,...rows,...neighbour]),bounds=Y.Visibility.prepare(data,g);
  const fit=Y.SoutheastGateShelters.fit(key,data,bounds,g);
  assert.equal(fit.count,data.length/28-removed);
  const kept=[];
  for(let i=0;i<data.length;i+=28){
   if(data[i+21]!==766||data[i+20]!==29||Math.abs(data[i+16]-(key==='box'?163:193)/255)>1e-6)kept.push(i/28);
  }
  for(const [to,from] of kept.entries()){
   assert.deepEqual([...fit.data.slice(to*28,to*28+28)],[...data.slice(from*28,from*28+28)]);
   assert.deepEqual([...fit.spatial.slice(to*5,to*5+5)],[...bounds.slice(from*5,from*5+5)]);
  }
 }
});
test('posts, frame and fascia divisions reuse two assembly meshes across both groups',()=>{
 const groups=new Map();Y.SoutheastGateShelters.emit({add(key,g,m,col,meta){
  assert.equal(meta[1],766);assert.ok(m.every(Number.isFinite));
  if(!groups.has(key)){checkTriangles(g);groups.set(key,[]);}
  groups.get(key).push({g,m});
 }});
 assert.equal(groups.size,2);
 for(const [a,b] of groups.values()){
  assert.equal(a.g,b.g);assert.ok(Math.abs(Math.abs(a.m[14]-b.m[14])-16.4)<1e-4);
  assert.ok(Math.abs(a.m[12]-gate.geometry.coordinates[0])<1e-4);
 }
});
