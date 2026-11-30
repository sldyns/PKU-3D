const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
const c=vm.createContext({YY:{},Float32Array,Math,Map,Set,atob});
for(const name of ['data','math','geometry','campus-terrain'])vm.runInContext(read('src/'+name+'.js'),c);
const Y=c.YY,terrain=Y.CampusTerrain;
terrain.configure(JSON.parse(read('data/campus-relief.json')));
function feature(id){return Y.CAMPUS.features.find(f=>f.properties.pickId===id);}
function ribbon(id,y=.12){const f=feature(id);return Y.Geo.ribbon(f.geometry.coordinates,f.properties.width,y);}
function compare(key,id,marker){
 const g=ribbon(id),p=feature(id).properties,setting=id===160?'surface':'highway';
 const classified=terrain.warp(key,g).v,value=p.tags[setting];
 let ordinary;
 try{p.tags[setting]='unclassified';ordinary=terrain.warp(key,g).v;}finally{p.tags[setting]=value;}
 assert.equal(classified.length,ordinary.length);
 assert.ok(classified.length>=g.v.length);
 for(let i=0;i<classified.length;i++){
  if(i%8===7){assert.equal(classified[i],marker);assert.ok(ordinary[i]>=0&&ordinary[i]<=1);}
  else assert.equal(classified[i],ordinary[i]);
 }
 const elevated=terrain.warp(key,ribbon(id,2.12)).v;
 for(let i=7;i<elevated.length;i+=8)assert.ok(elevated[i]>=0);
}
test('the concrete connector and both photographed teaching streets retain their graded geometry and mark only the ground ribbon',()=>{
 compare('footpaths-pond-ground-cut-6',160,-160);
 compare('roads-pond-ground-cut-5',36,-36);
 compare('roads-pond-ground-cut-5',88,-36);
});
test('ordinary carriageways, annotated paved paths and a shifted copy touching the concrete path remain unmarked',()=>{
 for(const id of [31,37,75,585]){
  const key=id===585?'footpaths-pond-ground-cut-6':'roads-pond-ground-cut-5';
  const v=terrain.warp(key,ribbon(id)).v;
  for(let i=7;i<v.length;i+=8)assert.ok(v[i]>=0&&v[i]<=1);
 }
 const src=ribbon(160);for(let i=16;i<src.v.length;i+=24)src.v[i]+=.002;
 const v=terrain.warp('footpaths-pond-ground-cut-6',src).v;
 for(let i=7;i<v.length;i+=8)assert.ok(v[i]>=0);
});

test('road atlas filtering retains the mineral mip and integrates unresolved random paving courses',()=>{
 for(const name of ['material-detail','engine'])vm.runInContext(read('src/'+name+'.js'),c);
 const engine=Object.assign(Object.create(Y.Engine.prototype),{
  gl:{isContextLost:()=>false,getExtension:()=>null},program:(vertex,fragment)=>({vertex,fragment})
 });
 engine.compilePrograms(true);
 const shader=engine.main.fragment.replace(/\/\/[^\n]*/g,'');
 const atlas=shader.slice(shader.indexOf('bool asphalt='),shader.indexOf('campusMaterialDetail(mat,st,dist,base,n,rough);'));
 assert.match(atlas,/base\*=\(asphalt\|\|paving\)\?t\.rgb:mix\(/);
 assert.equal([...atlas.matchAll(/\bmaterial\(layer,uv,offset\)/g)].length,1);
 const pitch=atlas.match(/span=\(abs\(dx\)\+abs\(dy\)\)\/vec2\(([.\d]+),([.\d]+)\)/);
 assert.ok(pitch);assert.deepEqual(pitch.slice(1).map(Number),[2.4/4,2.4/8]);
 // A resolved stone retains the close-up grain. A multi-course sample
 // converges to the measured grayscale mean of the actual 512px atlas tile.
 const mean=atlas.match(/t\.rgb=mix\(t\.rgb,vec3\(([.\d]+)\/255\.\),unresolved\)/);
 assert.ok(mean&&Math.abs(Number(mean[1])-221.61)<1);
 const fade=atlas.match(/covered=smoothstep\(vec2\(([.\d]+)\),vec2\(([.\d]+)\),span\)/);
 assert.ok(fade);const [start,end]=fade.slice(1).map(Number);
 assert.ok(start>=.5&&start<1&&end>=1&&end<=3);
 const edge=atlas.match(/unresolved=mix\(min\(covered.x,covered.y\),max\(covered.x,covered.y\),([.\d]+)\)/);
 assert.ok(edge&&Number(edge[1])>0&&Number(edge[1])<.5,'retain the longitudinal seam at grazing angles');
 const face=atlas.match(/float face=smoothstep\(([.\d]+)\/255\.,([.\d]+)\/255\.,t\.r\)/);
 assert.ok(face);
 const [low,high]=face.slice(1).map(Number);
 assert.ok(157<low&&low<high&&high<204,'joint and stone samples bracket the full relief');
 assert.match(atlas,/t\.a=\.24\*mix\(face,1\.,smoothstep\([^)]*,courses\)\)/);
 const finishes=program=>[
  program.fragment.includes('westShoreSoil(vWorld.xz,dist,base)'),
  program.fragment.includes('chemistryCentreLine(vWorld.xz,dist)'),
  program.fragment.includes('t.rgb=mix(t.rgb,vec3(222./255.),unresolved)')
 ];
 for(const program of [engine.main,engine.primaryOpaque,engine.createMaterialProgram(88)]){
  assert.deepEqual(finishes(program),[true,true,true],'mixed or unregistered material retains all finishes');
 }
 for(const program of [engine.ground,engine.primaryGround])assert.deepEqual(finishes(program),[true,false,false]);
 assert.deepEqual(finishes(engine.createMaterialProgram(7)),[false,false,true]);
 assert.deepEqual(finishes(engine.createMaterialProgram(15)),[false,true,false]);
 const usesCourseChart=p=>p.vertex.includes('aUV.y>2048.)vSurfaceUV=aUV-vec2(0.,4096.)');
 for(const p of [engine.main,engine.primaryOpaque,engine.createMaterialProgram(7)])assert.ok(usesCourseChart(p));
 for(const p of [engine.ground,engine.primaryGround,engine.stone,engine.water,engine.mapped,engine.shadow,
                 engine.createMaterialProgram(15),engine.createMaterialProgram(9)])assert.ok(!usesCourseChart(p));
 for(const program of [engine.water,engine.mapped,engine.stone,engine.glass,engine.createMaterialProgram(9)]){
  assert.deepEqual(finishes(program),[false,false,false]);
 }
});

function contains(v,x,z){
 for(let i=0;i<v.length;i+=24){
  const ax=v[i+8]-v[i],az=v[i+10]-v[i+2],bx=v[i+16]-v[i],bz=v[i+18]-v[i+2],det=ax*bz-az*bx;
  if(Math.abs(det)<1e-9)continue;
  const s=((x-v[i])*bz-(z-v[i+2])*bx)/det,t=(ax*(z-v[i+2])-az*(x-v[i]))/det;
  if(Math.min(s,t,1-s-t)>-1e-8)return true;
 }
 return false;
}
function area(v){
 let n=0;
 for(let i=0;i<v.length;i+=24)n+=Math.abs((v[i+8]-v[i])*(v[i+18]-v[i+2])-(v[i+10]-v[i+2])*(v[i+16]-v[i]))/2;
 return n;
}
test('two ground-level footway mouths end at the asphalt edge, with uninterrupted surface support',()=>{
 const key='footpaths-pond-ground-cut-6';
 for(const [id,roads,probe,expected] of [[299,[87,88],[218.34,428.24],5.5],[619,[75],[-245.20,547.40],4]]){
  const f=feature(id),[start,next]=f.geometry.coordinates,src=ribbon(id);
  const paving=terrain.warp(key,src).v,asphalt=roads.map(n=>terrain.warp('roads-pond-ground-cut-5',ribbon(n)).v);
  assert.ok(Math.abs(area(src.v)-area(paving)-expected)<.03);
  assert.ok(contains(src.v,...probe));assert.ok(!contains(paving,...probe));
  const dx=next[0]-start[0],dz=next[1]-start[1],len=Math.hypot(dx,dz);
  for(let along=.017;along<7;along+=.111)for(let side=-.91;side<.91;side+=.127){
   const x=start[0]+(dx*along-dz*side)/len,z=start[1]+(dz*along+dx*side)/len;
   const hits=Number(contains(paving,x,z))+Number(asphalt.some(v=>contains(v,x,z)));
   assert.equal(hits,1,'support at '+[id,x,z]);
  }
  // A different deck at the same mapped XZ is not the source paving.
  const elevated=terrain.warp(key,ribbon(id,2.12)).v;assert.ok(contains(elevated,...probe));
 }
});

test('complete footways follow the paving atlas in both archived unit-UV formats',()=>{
 const key='footpaths-pond-ground-cut-6',id=220,source=ribbon(id);
 const authored=terrain.warp(key,source).v;
 const cut={v:Float32Array.from(source.v)};
 for(let j=24;j<cut.v.length;j+=48)for(const k of [6,7,14,15,22,23])cut.v[j+k]=cut.v[j-24+k];
 assert.deepEqual(terrain.warp(key,cut).v,authored);
 for(let i=7;i<authored.length;i+=8)assert.ok(authored[i]>2048);
 // The original x/z extent, triangle normals and terrain heights survive.
 const tagged=feature(id).properties.tags,old=tagged.surface;
 let plain;
 try{tagged.surface='gravel';plain=terrain.warp(key,source).v;}
 finally{if(old===undefined)delete tagged.surface;else tagged.surface=old;}
 assert.equal(authored.length,plain.length);
 for(let i=0;i<authored.length;i++)if(i%8<6)assert.equal(authored[i],plain[i]);
 for(const mesh of [{v:source.v.slice(24)},ribbon(id,2.12)]){
  const v=terrain.warp(key,mesh).v;for(let i=7;i<v.length;i+=8)assert.ok(v[i]<=1);
 }
 cut.v[7]=.25;
 const untouched=terrain.warp(key,cut).v;
 for(let i=7;i<untouched.length;i+=8)assert.ok(untouched[i]<=1);
});

test('the chart meets retained paving on the same stone, then turns with the path',()=>{
 const key='footpaths-pond-ground-cut-6';
 function findChart(v,x,z){
  const found=[];
  for(let i=0;i<v.length;i+=8)if(v[i+7]>2048&&Math.hypot(v[i]-x,v[i+2]-z)<.0002)found.push([v[i+6],v[i+7]-4096]);
  assert.ok(found.length);return found;
 }
 for(const [id,join,neighbor] of [[221,8,8],[462,2,1],[476,2,2],[507,2,1],[576,6,5]]){
  const src=ribbon(id),v=terrain.warp(key,src).v;
  const at=neighbor*48,ends=join===neighbor?[0,40]:[8,16];
  for(const k of ends){
   const x=src.v[at+k],z=src.v[at+k+2];
   for(const [u,w] of findChart(v,x,z))assert.ok(Math.hypot(u-x,w-z)<.00035,id+' end must sample the same stone as world XZ');
  }
 }
 // A square bend has a miter between two metric runs. The stone scale and
 // the grain inside each triangle must survive the change of direction.
 const id=587,src=ribbon(id),v=terrain.warp(key,src).v;
 for(let j=0;j<v.length;j+=24){
  assert.ok(v[j+7]>2048);
  for(const [a,b] of [[0,8],[8,16],[16,0]]){
   const plan=Math.hypot(v[j+a]-v[j+b],v[j+a+2]-v[j+b+2]);
   const chart=Math.hypot(v[j+a+6]-v[j+b+6],v[j+a+7]-v[j+b+7]);
   assert.ok(Math.abs(plan-chart)<.0006,'60 by 30 cm atlas stones keep their dimensions');
  }
 }
 assert.ok(src.v.length===96);
});

test('the two mapped campus parking courts reach their source margins without covering the intervening walk',()=>{
 const key='roads-pond-ground-cut-5';
 for(const [street,expectedArea,centre,outside] of [
  [28,885.666,[-267.9,-277.1],[-291,-277]],
  [496,696.112,[414.5,-44.7],[424,-44.7]]
 ]){
  const src=ribbon(street),graded=terrain.warp(key,src).v;
  const original=terrain.warp('roads-pond-control',src).v;
  assert.deepEqual(graded.slice(0,original.length),original,'existing carriageway is unchanged');
  const parking=graded.slice(original.length);
  assert.ok(Math.abs(area(parking)-expectedArea)<.01,'projected OSM polygon area after path subtraction');
  assert.ok(contains(parking,...centre));
  assert.ok(!contains(parking,...outside));
  for(let i=0;i<parking.length;i+=8){
   assert.ok(Math.abs(parking[i+1]-terrain.height(parking[i],parking[i+2])-.055)<.00001);
   assert.ok(parking[i+4]>.94,'terrain-facing normals');
  }
  if(street===496){
   const walk=ribbon(552).v;
   assert.ok(contains(walk,410.3,-34));
   assert.ok(!contains(parking,410.3,-34),'path remains clear at the western edge of the parking strip');
  }
 }
});
