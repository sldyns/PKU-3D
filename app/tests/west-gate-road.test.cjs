'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..'),context=vm.createContext({YY:{},Float32Array,atob});
for(const name of ['data','math','geometry','models','footprints','architecture-adapter','architecture-v30','landscape-v42','visibility','west-gate-road','kangqiao-bank-plants','kangqiao-channel'])vm.runInContext(fs.readFileSync(path.join(root,'src',name+'.js'),'utf8'),context);
const Y=context.YY,site=Y.WestGateRoad,feature=id=>Y.CAMPUS.features.find(f=>f.properties.pickId===id);
const old=id=>{const f=feature(id);return Y.Geo.ribbon(f.geometry.coordinates,f.properties.width,.12).v;};
const surfaces=[];site.emit({add:(key,g,m,colour,meta)=>surfaces.push({key,g,colour,meta})});
function materials(p){
 const hits=new Set();for(const {key,g} of surfaces){if(!key.startsWith('site-walk-'))continue;
  for(let i=0;i<g.v.length;i+=24){const a=[0,8,16].map(j=>[g.v[i+j],g.v[i+j+2]]);
   const sign=a.map((v,k)=>(a[(k+1)%3][0]-v[0])*(p[1]-v[1])-(a[(k+1)%3][1]-v[1])*(p[0]-v[0]));
   if(sign.every(s=>s>=-1e-9)||sign.every(s=>s<=1e-9))hits.add(key.replace('site-walk-west-road-',''));
  }
 }return [...hits];
}
test('only the surveyed road, approach and bridge faces are removed from the shared batches',()=>{
 const row=new Float32Array(28);row.set(Y.M.identity());
 for(const [key,targets,neighbor] of [['roads-pond-ground-cut-5',[64],451],['footpaths-pond-ground-cut-6',[740,741],739]]){
  const cuts=targets.flatMap(id=>Array.from(old(id))),original=Float32Array.from([...old(neighbor),...cuts]),kept=site.fit(key,row,{v:original});
  assert.deepEqual(Array.from(kept.geometry.v),Array.from(Float32Array.from(old(neighbor))));assert.equal(kept.data,row);assert.equal(kept.count,1);
  const first=old(neighbor).length/24,n=cuts.length/24;
  assert.deepEqual(Array.from(kept.removedTriangles),Array.from({length:n},(_,i)=>first+i));
  assert.throws(()=>site.fit(key,row,{v:[...original,...cuts]}),/Review the mapped west road/);
 }
 assert.equal(site.fit('footpaths-elsewhere',row,{v:old(740)}),null);
});
test('the dark carriageway and separate polygonal flagstones meet at the road edge',()=>{
 assert.deepEqual(materials([-454.36,-70.11]),['asphalt']);
 const stem=feature(740).geometry.coordinates,[a,b]=stem,mid=t=>a.map((v,i)=>v+(b[i]-v)*t);
 assert.deepEqual(materials(mid(.19)),['asphalt']);assert(materials(mid(.73)).some(k=>k.startsWith('flagstone-')));
 assert.deepEqual(materials([-443.32,-56.17]),['site-walk-kang741-deck']);
 assert.deepEqual(materials([-448.9,35.4]),[],'retain Shaoyuan North Road');
 assert.deepEqual(materials([-479,-54.1]),[],'the municipal street is outside the surveyed road');
 assert(surfaces.filter(s=>s.key.includes('west-road-')).every(s=>s.meta[1]===0));
});
test('the two visitor views address the historic stone pair and the stone walk',()=>{
 const west=site.approach(false),stone=site.approach(true);assert(Math.abs(west.yaw)<.05);assert(stone.yaw>1.2&&stone.yaw<1.5);
 assert(west.p[1]>-79&&west.p[1]<-69);assert(stone.p[0]<feature(740).geometry.coordinates[0][0]);
 assert.equal(feature(64).properties.tags.access,'permissive');
});
test('Kang Bridge carries a dressed deck and paired stepped stone parapets under its own map id',()=>{
 const built=surfaces.filter(s=>s.key.includes('kang741-'));assert.equal(built.length,4);assert(built.every(s=>s.meta[1]===741));
 const [a,b]=feature(741).geometry.coordinates,n=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/n,dz=(b[1]-a[1])/n;
 const profile=s=>{const vertices=[];for(let i=0;i<s.g.v.length;i+=8){const x=s.g.v[i]-a[0],z=s.g.v[i+2]-a[1];vertices.push([x*dx+z*dz,s.g.v[i+1],z*dx-x*dz]);}return vertices;};
 const verts=profile(built.find(s=>s.key.endsWith('deck')));
 assert(verts.every(([u,y])=>Math.abs(y-(u<.001||u>n-.001?.12:.19))<1e-7));
 const sides=profile(built.find(s=>s.key.endsWith('parapet')));
 for(const sign of [-1,1]){
  const rail=sides.filter(p=>p[2]*sign>0);assert(rail.every(p=>Math.abs(p[2])>.84));
  assert(Math.max(...rail.filter(p=>p[0]<.06).map(p=>p[1]))<.35);
  assert(Math.max(...rail.map(p=>p[1]))>1);
 }
});

test('the east-bank trunk leans away from the stone path into its retained crown',()=>{
 const plants=Y.KangqiaoBankPlants,tree={id:850298,point:[-437,-65],height:18,crownRadius:7};
 const described=plants.describe(tree),row=new Float32Array(28);
 row.set(Y.M.transform([tree.point[0],0,tree.point[1]],[18,18,18],.63));row[21]=tree.id;
 const leaves=row.slice();leaves[22]=1;
 plants.fitRow('tree46-broad-4-wood',row,0);plants.fitRow('tree46-broad-4-light',leaves,0);
 assert.deepEqual(row.slice(0,16),leaves.slice(0,16));assert.equal(row[21],tree.id);
 assert.equal(row[22],6);assert.equal(leaves[22],1);
 assert(Math.hypot(row[12]-described.point[0],row[14]-described.point[1])<.001);
 assert(Math.hypot(row[12]+row[4]-tree.point[0],row[14]+row[6]-tree.point[1])<.001);
 const [west,east]=feature(741).geometry.coordinates,dx=east[0]-west[0],dz=east[1]-west[1],n=Math.hypot(dx,dz);
 const local=(x,z)=>[((x-west[0])*dx+(z-west[1])*dz)/n,((z-west[1])*dx-(x-west[0])*dz)/n];
 const [station,side]=local(row[12],row[14]);assert(station>n&&side< -1.9&&side> -2.4);
 const kit={twigs:{},bankLeaves:{}},shoulders=new Set();let slopeTufts=0;
 plants.emit({add(key,g,m,colour,meta){
  assert.equal(meta[1],0);
  const [s,t]=local(m[12],m[14]);assert(Math.abs(t)>1.38);
  const soil=Y.KangqiaoChannel.sectionAt(m[12],m[14]);
  if(Number.isFinite(soil)){
   assert.equal(key,'kangqiao-bank-ground-leaves');assert(Math.abs(m[13]-soil+.006)<.0001);
   assert(!Y.Footprints.inside([m[12],m[14]],Y.KangqiaoChannel.bedArea));slopeTufts++;
  }else assert(s<.1||s>n);
  shoulders.add((s<n?'west':'east')+(t<0?'North':'South'));
 }},kit);
 assert.equal(shoulders.size,4);assert(slopeTufts>=32&&slopeTufts<=60);
});
