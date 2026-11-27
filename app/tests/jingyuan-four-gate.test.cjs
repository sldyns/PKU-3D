const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const campus=require('../data/campus.json'),scope=vm.createContext({YY:{CAMPUS:campus},Float32Array});
for(const file of ['math','geometry','jingyuan-four-gate']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',file+'.js'),'utf8'),scope);
}
const {JingyuanFourGate:gate,M}=scope.YY,parts=new Map();
gate.emit({add(key,g,m,color,params){parts.set(key.slice('jingyuan-four-gate-'.length),{key,g,m,params});}});
const feature=id=>campus.features.find(f=>f.properties.pickId===id);
function bounds(name){
 const {g}=parts.get(name);
 return [0,1,2].map(axis=>{const v=g.v.filter((_,i)=>i%8===axis);return [Math.min(...v),Math.max(...v)];});
}
test('the photographed Four gate is on its own west wing line and mapped east-road spur',()=>{
 const outer=feature(168).geometry.coordinates[0],line=campus.features.find(f=>f.properties.id==='way/1192032414').geometry.coordinates;
 const {m}=parts.get('sill'),p=[m[12],m[14]],d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 const on=(a,b)=>d(a,p)+d(p,b)-d(a,b);
 assert(Math.abs(on(...line))<.001);
 const west=outer.filter(v=>d(v,p)<8.2&&Math.abs(v[0]-p[0])<.08);
 assert(west.some(a=>west.some(b=>d(a,b)>15&&Math.abs(on(a,b))<.001)));
 assert(m[8]<-.999&&m[2]>.999);
 for(const {g,params} of parts.values()){assert.equal(params[1],168);assert(g.v.every(Number.isFinite));}
 const nameplate=M.apply(m,[1.64,2.49,.566,1]);assert(nameplate[2]>p[1]);
 assert.equal(feature(168).properties.references.at(-1).url,'https://yenchingacademy.pku.edu.cn/info/1040/4633.htm');
});
test('the threshold accepts feet while both solid side assemblies leave the photographed centre open',()=>{
 assert.equal(gate.collisionPart(parts.get('sill').key),'stair');
 for(const name of ['piers','pillows','timber']){
  const {key,g}=parts.get(name);assert.equal(gate.collisionPart(key),'wall');
  for(let k=0;k<g.v.length;k+=24){
   const x=[g.v[k],g.v[k+8],g.v[k+16]];
   assert(Math.max(...x)<-.61||Math.min(...x)>.61);
  }
 }
 assert.deepEqual(bounds('sill')[0],[-.97,.97]);assert(bounds('sill')[1][1]>.20);
 assert(bounds('beam')[1][0]>2.9&&bounds('roof')[1][0]>=4);
 assert(bounds('letters')[0][0]>1.44&&bounds('letters')[2][0]>bounds('board')[2][1]);
 assert.equal(gate.collisionPart(parts.get('beam').key),null);
});

test('rooted growth follows each outside pier, clearing the name boards and the centre opening',()=>{
 const stems=parts.get('vine-stems'),leafNames=['vine-light','vine-shade'];
 assert.equal(stems.g.plantSeasons,15);
 const base=stems.g.v.filter((_,i)=>i%8===1);assert(Math.min(...base)<-.08);
 const signRange=bounds('board')[0];
 const stemsAndLeaves=[stems,...leafNames.map(k=>parts.get(k))];
 for(const {key,g} of stemsAndLeaves){
  assert.equal(gate.collisionPart(key),null);
  for(let i=0;i<g.v.length;i+=8){
   const [x,y,z]=g.v.slice(i,i+3);
   assert(Math.abs(x)>1.66&&Math.abs(x)<2.8);
   if(y>2.05&&y<2.92&&z>.54)assert(Math.abs(x)>signRange[1]+.008);
  }
 }
 for(const n of leafNames){assert.equal(parts.get(n).g.plantSeasons,7);assert.equal(parts.get(n).params[0],45);}
 assert(bounds('patina')[1][1]<2&&bounds('paint-dark')[1][0]>3.62);
});
