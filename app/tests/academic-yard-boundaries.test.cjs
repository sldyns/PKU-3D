const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ctx=vm.createContext({YY:{}}),src=path.join(__dirname,'../src');
for(const name of ['math','geometry','academic-yard-plaque','academic-yard-boundaries','campus-terrain']){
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

test('the entire width of both east entries meets the Wusi Road asphalt at its own grade',()=>{
 const data=require('../data/campus.json'),road=data.features.find(f=>f.properties.pickId===31);
 const roadway=ctx.YY.Geo.ribbon(road.geometry.coordinates,road.properties.width,.12);
 function top(mesh,x,z){
  let best=-Infinity;
  for(let i=0;i<mesh.v.length;i+=24){
   const v=mesh.v,ax=v[i],az=v[i+2],bx=v[i+8]-ax,bz=v[i+10]-az,cx=v[i+16]-ax,cz=v[i+18]-az;
   const det=bx*cz-bz*cx;if(Math.abs(det)<1e-10)continue;
   const u=((x-ax)*cz-(z-az)*cx)/det,w=((z-az)*bx-(x-ax)*bz)/det;
   if(Math.min(u,w,1-u-w)>=-1e-8)best=Math.max(best,v[i+1]+u*(v[i+9]-v[i+1])+w*(v[i+17]-v[i+1]));
  }
  return best;
 }
 for(const [name,x0,z0] of [['heren',115.42122,595.933],['south',121.376,698.407]]){
  const asphalt=batches.get('academic-yard-'+name+'-asphalt').mesh,paving=batches.get('academic-yard-'+name+'-paving').mesh;
  for(let k=-36;k<=36;k++){
   const z=z0+k*.1;let west=x0-4,east=x0;
   for(let i=0;i<25;i++){
    const x=(west+east)/2;
    if(Number.isFinite(top(roadway,x,z)))east=x;else west=x;
   }
   const approach=x=>Math.max(top(asphalt,x,z),top(paving,x,z));
   assert.ok(Math.abs(approach(west-.001)-.12)<.00015,name+' road seam '+z);
   assert.equal(approach(east+.001),-Infinity,name+' clear carriageway '+z);
  }
 }
});

test('footways meeting the two east gates give way to the Wusi Road surface',()=>{
 const data=require('../data/campus.json'),T=ctx.YY.CampusTerrain;
 for(const id of [548,661,731]){
  const f=data.features.find(feature=>feature.properties.pickId===id),coords=f.geometry.coordinates;
  const v=ctx.YY.Geo.ribbon(coords,f.properties.width,.12).v;
  let cut=Float32Array.from(v);
  for(const rim of yard.streetCuts)cut=T.cutFootprint(cut,rim);
  const x=coords[0][0],z=coords[0][1],towards=id===731?1:-1;
  for(const d of [.1,.8,1.9,2.6])assert.equal(contains({v:cut},x+towards*d,z),false,'road overlap '+id);
  assert.ok(contains({v:cut},x+towards*5,z), 'retained footway '+id);
 }
});

test('the photographed street face above the south bronze plate has two coping courses',()=>{
 // Intersect a horizontal ray with the actual stone faces approaching from
 // the street. The frontmost face is the projection measured from wall axis.
 function face(mesh,run,fromPier,y){
  const dx=run.c[0]-run.a[0],dz=run.c[1]-run.a[1],length=Math.hypot(dx,dz);
  const s=length-fromPier,v=mesh.v;let front=Infinity;
  for(let i=0;i<v.length;i+=24){
   const tri=[0,8,16].map(k=>{
    const x=v[i+k]-run.a[0],z=v[i+k+2]-run.a[1];
    return [(x*dx+z*dz)/length,v[i+k+1],(z*dx-x*dz)/length];
   });
   const [a,b,c]=tri,bs=b[0]-a[0],by=b[1]-a[1],cs=c[0]-a[0],cy=c[1]-a[1],det=bs*cy-by*cs;
   if(Math.abs(det)<1e-9)continue;
   const u=((s-a[0])*cy-(y-a[1])*cs)/det,w=(bs*(y-a[1])-by*(s-a[0]))/det;
   if(Math.min(u,w,1-u-w)>=-1e-8)front=Math.min(front,a[2]+u*(b[2]-a[2])+w*(c[2]-a[2]));
  }
  return Math.round(front*1000);
 }
 const mesh=batches.get('academic-yard-south-stone').mesh,wall=yard.barriers[2];
 const levels=[1.751,1.788,1.816,1.851],profile=(m,r,d)=>levels.map(y=>face(m,r,d,y));
 for(const d of [.47,1.14,1.96])assert.deepEqual(profile(mesh,wall,d),[-145,-184,-155,-202]);
 assert.deepEqual(profile(mesh,wall,2.04),[-202,-202,-202,-202]);
 assert.deepEqual(profile(mesh,yard.barriers[3],1.14),[-202,-202,-202,-202]);
 for(const r of yard.barriers.slice(0,2))assert.deepEqual(profile(batches.get('academic-yard-heren-stone').mesh,r,1.14),[-202,-202,-202,-202]);
 assert.ok(profile(mesh,wall,.16).every(n=>n< -202),'gate pier projects beyond both lips');
 assert.equal(face(mesh,wall,1.14,1.90),Infinity,'cap height preserved');
 assert.equal(face(mesh,wall,-.5,1.80),Infinity,'open gate beyond jamb');
});
