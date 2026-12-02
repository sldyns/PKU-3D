const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(app,file),'utf8');
const Y={Fences35:{},CAMPUS:JSON.parse(read('data/campus.json'))},context=vm.createContext({YY:Y,Float32Array});
for(const name of ['math','geometry','west-gate-road','campus-terrain','yannan-perimeter319','yannan-roadside','union-north-court']){
 vm.runInContext(read('src/'+name+'.js'),context,{filename:name+'.js'});
}
const T=Y.CampusTerrain;
T.configure(JSON.parse(read('data/campus-relief.json')));
const surfaces={};
Y.UnionNorthCourt.emit({add(key,g,m,c,meta){
 assert.equal(meta[1],1339);assert.deepEqual(Array.from(m),Array.from(Y.M.identity()));
 surfaces[key.replace('site-walk-union-north-','')]=T.warp(key,g).v;
}});
function hits(v,x,z){
 const out=[];
 for(let i=0;i<v.length;i+=24){
  const dx=x-v[i],dz=z-v[i+2],a=v[i+8]-v[i],b=v[i+10]-v[i+2],c=v[i+16]-v[i],d=v[i+18]-v[i+2],det=a*d-b*c;
  if(Math.abs(det)<1e-8)continue;
  const u=(dx*d-dz*c)/det,w=(a*dz-b*dx)/det;
  if(u>=-1e-7&&w>=-1e-7&&u+w<=1.0000001)out.push(v[i+1]+u*(v[i+9]-v[i+1])+w*(v[i+17]-v[i+1]));
 }
 return out;
}
const top=(v,x,z)=>Math.max(...hits(v,x,z));
const near=(a,b,eps=.0001)=>assert.ok(Math.abs(a-b)<eps,a+' should meet '+b);
const paths=[257,465].map(id=>{
 const f=Y.CAMPUS.features.find(q=>q.properties.pickId===id);
 return T.warp('footpaths-pond-check',Y.Geo.ribbon(f.geometry.coordinates,2,.12)).v;
});
test('both door toes and the walk from the alley into the north court share one paved grade',()=>{
 for(const [x,z] of [[-138.52,481.40],[-139.5,481.40],[-163.1,473.85]]){
  near(Math.max(...[surfaces.paving,...paths].map(v=>top(v,x,z))),T.height(x,z)+.12);
 }
 // Ray samples straddle each of the original two-metre footways, including
 // their sloping quad edges. A second coplanar top would flicker here.
 for(const [z,x0,x1] of [[481.37,-139.54,-133.52],[473.46,-167.65,-133.55]]){
  for(let x=x0;x<x1;x+=.071){
   const own=top(surfaces.paving,x,z),road=Math.max(...paths.map(v=>top(v,x,z)));
   near(Math.max(own,road),T.height(x,z)+.12);
   assert.ok(!Number.isFinite(own)||!Number.isFinite(road),'overlapping road at '+x+','+z);
  }
 }
});
test('the planted pocket, coping and open approach are separate surfaces',()=>{
 const x=-138.63,z=470.86;
 assert.equal(top(surfaces.paving,x,z),-Infinity);
 near(top(surfaces['bed-soil'],x,z),T.height(x,z)+.221);
 near(top(surfaces['bed-rim'],x,472.0),T.height(x,472.0)+.268);
 assert.equal(top(surfaces['bed-soil'],x,472.0),-Infinity);
 near(top(surfaces.paving,x,472.2),T.height(x,472.2)+.12);
 for(const p of [[-155,465],[-173,475],[-135,489],[-130.5,476]])assert.equal(top(surfaces.paving,...p),-Infinity);
});
test('three shallow treads reach the upper planting without draping their faces down the bank',()=>{
 const v=surfaces['bank-stone'],x=-157.75,front=470.62;
 let prev=T.height(x,front)+.12;
 for(let i=0;i<3;i++){
  const start=front-i*.5,end=start-.5;
  const h=top(v,x,start-.25);
  near(h,T.height(x,end)+.12);
  near(top(v,x,start-.03),top(v,x,end+.03),.0003);
  assert.ok(h-prev>.07&&h-prev<.14,'riser '+(h-prev));prev=h;
 }
 near(top(surfaces['bank-earth'],-160.4,468.621),T.height(-160.4,468.621)+.035,.0003);
 assert.equal(top(surfaces['bank-earth'],x,469.99),-Infinity);
});

test('paired ramp walls retain the shoulders while the bollard lane and upper fork stay open',()=>{
 const [a,b]=Y.CAMPUS.features.find(f=>f.properties.pickId===465).geometry.coordinates;
 const axisX=z=>a[0]+(z-a[1])*(b[0]-a[0])/(b[1]-a[1]);
 const coping=surfaces['bank-stone'],soil=surfaces['bank-earth'],masonry=surfaces['bank-ramp-masonry'];
 for(const hand of [-1,1]){
  let prev=Infinity;
  for(let z=471.8;z>=463.36;z-=.16){
   const x=axisX(z)+hand*1.17,cap=top(coping,x,z);
   near(cap,T.height(axisX(463.35)+hand*1.17,463.35)+.198,.002);
   const exposed=cap-(T.height(axisX(z),z)+.12);
   assert.ok(exposed<=prev+.003&&exposed>.065);
   if(z>471.7)assert.ok(exposed>.46);
   if(z<463.5)assert.ok(exposed<.115);
   prev=exposed;
   for(const offset of [.01,.98]){
    const p=axisX(z)+hand*offset;
    for(const surface of [coping,soil,masonry])assert.equal(top(surface,p,z),-Infinity);
    near(top(paths[1],p,z),T.height(p,z)+.12);
   }
  }
  const x=axisX(466)+hand*1.325;
  const earth=top(soil,x,466);
  assert.ok(earth>T.height(x,466)+.18&&earth<top(coping,x,466));
 }
 for(const [x,z] of [[-138.65,470.2],[-137.98,463.0],[-137.55,462.0]]){
  for(const mesh of [coping,masonry,soil])assert.equal(top(mesh,x,z),-Infinity);
 }
 // Check both actual path ribbons along the upper return, including their edges.
 for(let z=461.5;z<=469;z+=.14)for(let x=-146;x<axisX(z)-1;x+=.093){
  if(!Number.isFinite(top(paths[0],x,z)))continue;
  for(const mesh of [coping,masonry,soil])assert.equal(top(mesh,x,z),-Infinity);
 }
 for(let i=0;i<masonry.length;i+=24){
  const n=masonry.slice(i+3,i+6);
  near(Math.hypot(...n),1,.0001);
  if(Math.abs(n[1])<.1)for(let j=i;j<i+24;j+=8)near(masonry[j+7],masonry[j+1]);
 }
});
