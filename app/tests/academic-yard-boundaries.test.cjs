const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ctx=vm.createContext({YY:{}}),src=path.join(__dirname,'../src');
for(const name of ['math','geometry','academic-yard-plaque','academic-yard-boundaries']){
 vm.runInContext(fs.readFileSync(path.join(src,name+'.js'),'utf8'),ctx,{filename:name});
}
const {AcademicYardBoundaries:yard}=ctx.YY,batches=new Map();
yard.emit({add:(key,mesh,matrix,colour,meta)=>batches.set(key,{mesh,matrix,colour,meta})});
function contains(mesh,x,z){
 const {v}=mesh;
 for(let i=0;i<v.length;i+=24){
  const p=[0,8,16].map(offset=>[v[i+offset],v[i+offset+2]]);
  const sides=p.map(([a,b],k)=>(p[(k+1)%3][0]-a)*(z-b)-(p[(k+1)%3][1]-b)*(x-a));
  if(sides.every(v=>v<=1e-6)||sides.every(v=>v>=-1e-6))return true;
 }
 return false;
}
function crosses(a,b,c,d){
 const side=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);
 return side(a,b,c)*side(a,b,d)<0&&side(c,d,a)*side(c,d,b)<0;
}
test('both yards have independently graded grass, road shoulders and open gates',()=>{
 for(const [name,centre,east,north,south,planting] of [
  ['heren',[81.9713,598.8548],[110,596.42],[81.35,578],[82.65,620],[99,612]],
  ['south',[87.812,699.684],[115.4,698.63],[87.2,683.2],[89.35,720.9],[99,709]]
 ]){
  const mesh=part=>batches.get('academic-yard-'+name+'-'+part).mesh;
  for(const p of [centre,east,north,south])assert.ok(contains(mesh('asphalt'),...p),name+' axis at '+p);
  assert.ok(contains(mesh('grass'),...planting));
  assert.ok(!contains(mesh('asphalt'),...planting));
  assert.ok(contains(mesh('paving'),east[0],east[1]+3.15));
  assert.ok(!contains(mesh('grass'),...centre));
  assert.ok(!contains(mesh('paving'),75,652));
 }
 const grade=(x,z)=>x*.012-z*.006;
 for(const [key,{mesh}] of batches){
  assert.ok(yard.handles(key));
  const v=yard.shape(key,grade).v;
  assert.equal(v.length,mesh.v.length);
  for(let i=0;i<v.length;i+=8){
   assert.ok(Math.abs(v[i+1]-mesh.v[i+1]-grade(v[i],v[i+2]))<1e-9);
   assert.ok(v.slice(i,i+8).every(Number.isFinite));
  }
 }
});
test('verified short walls participate in walking while all mapped approaches stay clear',()=>{
 const old={source:'existing-campus-perimeter',a:[0,0],c:[0,1]},runs=yard.align([old]);
 assert.strictEqual(runs[0],old);assert.equal(runs.length,6);assert.strictEqual(yard.align(runs),runs);
 const approaches=[
  [[115.421,595.933],[81.971,598.855],[61.495,600.508]],
  [[81.202,574.209],[81.971,598.855],[82.748,623.737]],
  [[121.376,698.407],[87.812,699.684],[66.649,700.483]],
  [[86.992,680.541],[87.812,699.684],[89.665,725.710]],
  [[37.202,738.668],[61.012,738.013],[60.637,726.077],[71.645,725.377]],
  [[33.828,653.926],[118.472,651.428]]
 ];
 for(const {a,c} of yard.barriers){
  for(const pts of approaches){
   for(let i=1;i<pts.length;i++)assert.ok(!crosses(a,c,pts[i-1],pts[i]));
  }
 }
 assert.ok(yard.isWall('academic-yard-south-brick'));assert.ok(!yard.isWall('academic-yard-south-paving'));
 assert.ok(batches.has('academic-yard-south-plaque'));assert.ok(!batches.has('academic-yard-heren-plaque'));
});
// Intersect a horizontal ray with the wall face. Centre rays through a cell
// must see the garden behind it in both rendering directions.
test('open brick cells and solid bases are actual geometry in both walls',()=>{
 for(const [i,name] of ['heren','south'].entries()){
  const {a,c}=yard.barriers[i*2],len=Math.hypot(c[0]-a[0],c[1]-a[1]),dx=(c[0]-a[0])/len,dz=(c[1]-a[1])/len;
  const v=batches.get('academic-yard-'+name+'-brick').mesh.v;
  const profile={v:[]};
  for(let k=0;k<v.length;k+=24){
   const triangle=[0,8,16].map(t=>[(v[k+t]-a[0])*dx+(v[k+t+2]-a[1])*dz,v[k+t+1],
    -(v[k+t]-a[0])*dz+(v[k+t+2]-a[1])*dx]);
   if(triangle.every(p=>Math.abs(p[2]-.145)<1e-6)){
    for(const [s,h] of triangle)profile.v.push(s,0,h,0,0,0,0,0);
   }
  }
  const pitch=len/Math.round(len/(i?.59:.44)),mid=(i?.69:.62)+(i?(1.74-.69)/3:(1.72-.62)/4)*.5;
  assert.ok(!contains(profile,pitch*2.5,mid));
  assert.ok(contains(profile,pitch*2.02,mid));assert.ok(contains(profile,pitch*2.5,.43));
 }
});
test('both mouths have facing jambs and the public cross street and west carriageway keep their surfaces',()=>{
 for(const [index,axis] of [[0,[107.48,596.72]],[2,[114.52,698.64]]]){
  const a=yard.barriers[index].c,b=yard.barriers[index+1].c;
  assert.ok(Math.hypot(...a.map((p,i)=>(p+b[i])/2-axis[i]))<.2);
  assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])>4.8);
 }
 const grass=batches.get('academic-yard-heren-grass').mesh,pavers=batches.get('academic-yard-heren-setts').mesh;
 for(const p of [[31.04,594.90],[34.0,653.92],[91,652.18],[108,650.86]]){
  assert.ok(!contains(grass,...p));assert.ok(!contains(pavers,...p));
 }
 for(const p of [[108.2724,565.5425],[108.4436,568.3973]])assert.ok(contains(pavers,...p));
 for(const p of [[92.33,714.68],[71,703]]){
  assert.ok(!contains(batches.get('academic-yard-south-paving').mesh,...p));
  assert.ok(contains(batches.get('academic-yard-south-soil').mesh,...p));
 }
 // Across the old gap, look for one shared triangle edge for every interior
 // edge in the west grass strip. Exterior edges border road, house or lawn.
 const edgeCounts=new Map(),v=grass.v;
 const key=p=>p.map(n=>n.toFixed(5)).join(',');
 for(let i=0;i<v.length;i+=24){
  const points=[0,8,16].map(k=>[v[i+k],v[i+k+1],v[i+k+2]]);
  for(let k=0;k<3;k++){
   const a=points[k],b=points[(k+1)%3],x=(a[0]+b[0])/2,z=(a[2]+b[2])/2;
   if(x<36.5||x>45||z<558||z>575)continue;
   const pair=[key(a),key(b)].sort().join('/');
   edgeCounts.set(pair,(edgeCounts.get(pair)||0)+1);
  }
 }
 for(const [id,p] of [[850472,[109.8,563.5]],[815010,[108.2,573]]]){
  assert.deepEqual(Array.from(yard.treeRoots.get(id)),p);
  assert.ok(!contains(pavers,...p));assert.ok(contains(batches.get('academic-yard-heren-soil').mesh,...p));
 }
 assert.deepEqual(Array.from(yard.treeRoots.get(815503)),[83,695]);
 assert.ok(contains(batches.get('academic-yard-south-grass').mesh,83,695));
 assert.ok(!contains(batches.get('academic-yard-south-soil').mesh,85.49,697.70));
 assert.ok(yard.isWalkSurface('academic-yard-heren-setts'));
 assert.ok(!yard.isWalkSurface('academic-yard-south-stone'));
 assert.ok(edgeCounts.size>10);assert.ok([...edgeCounts.values()].every(n=>n===2));
});
test('historic courtyard lettering faces the street on the single photographed group plaque',()=>{
 const key='academic-yard-south-inscription',v=batches.get(key).mesh.v;
 const {a,c}=yard.barriers[2],length=Math.hypot(c[0]-a[0],c[1]-a[1]);
 const dx=(c[0]-a[0])/length,dz=(c[1]-a[1])/length;
 assert.ok(v.length>2400);
 for(let i=0;i<v.length;i+=8){
  const x=v[i]-c[0],z=v[i+2]-c[1],s=dx*x+dz*z,normal=-dz*x+dx*z;
  assert.ok(s>=-1.60&&s<=-.67&&v[i+1]>=.97&&v[i+1]<=1.54);
  assert.ok(Math.abs(normal+.1865)<1e-8&&v[i+3]*dz-v[i+5]*dx>.99);
 }
 assert.ok(!yard.isWalkSurface(key)&&!yard.isWall(key));
 assert.ok(!batches.has('academic-yard-heren-inscription'));
});
test('west gallery stepping stones retain grass joints and the two stands clear the path',()=>{
 const setts=batches.get('academic-yard-heren-setts').mesh.v;
 const tops={v:[]};
 for(let i=0;i<setts.length;i+=24){
  if(setts[i]<54&&setts[i+2]>628&&setts[i+4]>.99)tops.v.push(...setts.slice(i,i+24));
 }
 assert.equal(tops.v.length,12*2*24);
 const grass=batches.get('academic-yard-heren-grass').mesh;
 for(let i=0;i<12;i++){
  const centre=idx=>[0,8,16,40].reduce((p,k)=>[p[0]+tops.v[idx*48+k]/4,p[1]+tops.v[idx*48+k+2]/4],[0,0]);
  const p=centre(i);assert.ok(contains(grass,...p));assert.ok(contains(tops,...p));
  if(i<11){
   const q=centre(i+1),joint=p.map((n,j)=>(n+q[j])/2);
   assert.ok(contains(grass,...joint));assert.ok(!contains(tops,...joint));
  }
 }
 for(const f of ['data','footprints','teaching-courtyard','campus-terrain']){
  vm.runInContext(fs.readFileSync(path.join(src,f+'.js'),'utf8'),ctx,{filename:f});
 }
 const t=ctx.YY.CampusTerrain,plants=[],model=ctx.YY.TeachingCourtModel.bambooGeometry();
 t.configure(JSON.parse(fs.readFileSync(path.join(src,'../data/campus-relief.json'))));
 yard.emit({add(key,g,m,colour,props){
  if(!key.startsWith('heren-west-gallery-'))return;
  const row=new Float32Array(28);row.set(m);row.set(props,20);
  t.place(key,row,new Float32Array(5),g);
  plants.push([key,g,row]);
 }});
 assert.equal(plants.length,46);
 for(let i=0;i<plants.length;i+=2){
  const [,culms,row]=plants[i],[,leaves,paired]=plants[i+1],x=row[12],z=row[14];
  assert.strictEqual(culms,model.wood);assert.strictEqual(leaves,model.leaf);
  assert.deepEqual(row.subarray(0,16),paired.subarray(0,16));
  assert.ok(contains(grass,x,z));assert.ok(!contains(tops,x,z));
  assert.ok(Math.abs(row[13]-t.height(x,z)-.05)<1e-5);
 }
});
