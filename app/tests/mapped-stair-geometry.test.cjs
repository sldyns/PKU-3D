const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
const ctx=vm.createContext({YY:{},Float32Array,Map,Set,Math,atob});
for(const name of ['data','math','geometry','models','footprints','architecture-v30','landscape-v42','site-fabric','campus-terrain']){
 vm.runInContext(read('src/'+name+'.js'),ctx);
}
const Y=ctx.YY,site=JSON.parse(read('data/site-survey.json')),T=Y.CampusTerrain;
T.configure(JSON.parse(read('data/campus-relief.json')));
Y.SiteFabric.configure(site,{},[]);
const grade=(x,z)=>Y.Landscape42.walkElevation(x,z)+T.height(x,z);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} vs ${b}`);
function faces(vertices){
 const quads=[];
 for(let i=0;i<vertices.length;i+=48){
  quads.push([0,8,16,40].map(k=>vertices.slice(i+k,i+k+8)));
 }
 return quads;
}

test('mapped stair nosings face the descending side and do not alter the fitted tread levels',()=>{
 let descending=0,rising=0;
 for(const [i,[id,,line]] of site.stepRuns.entries()){
  const mesh=Y.SiteFabric.gradedSteps('site-steps-'+i,T.height);
  if(!mesh)continue;
  const quads=faces(mesh.v);
  for(const q of quads.filter(q=>Math.abs(q[0][4])<.01)){
   for(const p of q)assert.equal(p[7],p[1]===Math.max(...q.map(v=>v[1]))?0:1);
  }
  const tops=quads.filter(q=>q[0][4]>.99);
  let index=0;
  for(let k=1;k<line.length;k++){
   const a=line[k-1],b=line[k],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
   const count=Math.max(1,Math.round(length/(id===438?.60:.34)));
   const endFit=Y.SiteFabric.stairStreetEnd(id);
   const stop=endFit?endFit.stop-1:count;
   for(let j=0;j<stop;j++){
    const q=tops[index++],start=grade(a[0]+dx*j/count,a[1]+dz*j/count);
    const end=grade(a[0]+dx*(j+1)/count,a[1]+dz*(j+1)/count);
    for(const p of q)close(p[1],Math.max(start,end)+.139);
    if(Math.abs(end-start)<1e-9)continue;
    const edge=q.filter(p=>p[7]===0);
    assert.equal(edge.length,2);
    const t=end<start?(j+1)/count:j/count;
    close((edge[0][0]+edge[1][0])/2,a[0]+t*dx);
    close((edge[0][2]+edge[1][2])/2,a[1]+t*dz);
    if(end<start)descending++;else rising++;
   }
  }
  assert.equal(index,tops.length-(Y.SiteFabric.stairStreetEnd(id)?8:0));
 }
 assert.ok(descending>100&&rising>100);
});

test('both outside edges and the walking floor meet at the 28-degree turn west of Lui Che Woo Building',()=>{
 const i=site.stepRuns.findIndex(run=>run[0]===518),[,width,[a,b,c]]=site.stepRuns[i];
 const len=(p,q)=>Math.hypot(q[0]-p[0],q[1]-p[1]);
 const unit=(p,q)=>[(q[0]-p[0])/len(p,q),(q[1]-p[1])/len(p,q)];
 const prev=unit(a,b),next=unit(b,c),dot=prev[0]*next[0]+prev[1]*next[1],half=width/2-.035;
 const miter=[-(prev[1]+next[1])*half/(1+dot),(prev[0]+next[0])*half/(1+dot)];
 const tops=faces(Y.SiteFabric.gradedSteps('site-steps-'+i,T.height).v).filter(q=>q[0][4]>.99);
 const joint=Math.round(len(a,b)/.34);
 for(const sign of [-1,1]){
  const x=b[0]+sign*miter[0],z=b[1]+sign*miter[1];
  for(const q of [tops[joint-1],tops[joint]]){
   assert.ok(q.some(v=>Math.hypot(v[0]-x,v[2]-z)<1e-7),'both flights meet at the same corner');
  }
 }
 // Test on both sides and across the width, including the old open wedge.
 for(let j=-19;j<=19;j++){
  const lateral=j/20;
  for(const [q,d,sign] of [[tops[joint-1],prev,-1],[tops[joint],next,1]]){
   const x=b[0]+lateral*miter[0]+sign*.012*d[0],z=b[1]+lateral*miter[1]+sign*.012*d[1];
   close(Y.SiteFabric.treadHeight(x,z),q[0][1]);
  }
 }
});

test('the three backed flights keep their shoulders outside the level tread edges',()=>{
 function area(mesh){
  let sum=0;
  for(let i=0;i<mesh.v.length;i+=24){
   const v=mesh.v;
   sum+=Math.abs((v[i+8]-v[i])*(v[i+18]-v[i+2])-(v[i+10]-v[i+2])*(v[i+16]-v[i]))/2;
  }
  return sum;
 }
 for(const id of [581,582,590]){
  const f=Y.CAMPUS.features.find(f=>f.properties.pickId===id),[a,b]=f.geometry.coordinates;
  const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),width=f.properties.width;
  const ribbon=Y.Geo.ribbon([a,b],width,.12),key='footpaths-pond-ground-cut-6';
  const sides=T.warp(key,ribbon),triangles=sides.v;
  assert.ok(Math.abs(area(sides)-.07*length)<.002);
  for(let i=0;i<triangles.length;i+=24){
   const offsets=[0,8,16].map(j=>(-dz*(triangles[i+j]-a[0])+dx*(triangles[i+j+2]-a[1]))/length);
   assert.ok(offsets.every(x=>x>=width/2-.0351)||offsets.every(x=>x<=-width/2+.0351));
  }
  // A different sheet sharing the same plan must retain its own face.
  assert.ok(Math.abs(area(T.warp(key,Y.Geo.ribbon([a,b],width,.42)))-width*length)<.002);
 }
});

test('the Faculty Club sidewalk opens onto the tread edge and the mapped upper-level bridge keeps its landing',()=>{
 const feature=id=>Y.CAMPUS.features.find(f=>f.properties.pickId===id);
 const mesh=id=>{
  const f=feature(id);
  return T.warp('footpaths-pond-ground-cut-6',Y.Geo.ribbon(f.geometry.coordinates,f.properties.width,.12));
 };
 function covers(g,x,z){
  for(let i=0;i<g.v.length;i+=24){
   const v=g.v,dx=v[i+8]-v[i],dz=v[i+10]-v[i+2],ex=v[i+16]-v[i],ez=v[i+18]-v[i+2],det=dx*ez-dz*ex;
   if(Math.abs(det)<1e-8)continue;
   const px=x-v[i],pz=z-v[i+2],u=(px*ez-pz*ex)/det,w=(dx*pz-dz*px)/det;
   if(u>=0&&w>=0&&u+w<=1)return true;
  }
  return false;
 }
 const [x,z]=feature(704).geometry.coordinates[0],sidewalk=mesh(551);
 assert.equal(covers(sidewalk,x+.40,z+.60),false);
 assert.equal(covers(sidewalk,x-.40,z+.60),true);
 assert.equal(covers(sidewalk,x+.40,z+1.20),true);
 const bridge=feature(583),[bx,bz]=bridge.geometry.coordinates[0];
 assert.equal(bridge.properties.tags.layer,'1');
 assert.equal(covers(mesh(583),bx-.40,bz+.50),true);
});

test('five mapped stairs meet their paving before the street edge and give the full carriageway to traffic',()=>{
 const key='footpaths-pond-ground-cut-6';
 function height(mesh,x,z){
  let top=null;
  for(let i=0;i<mesh.v.length;i+=24){
   const v=mesh.v,dx=v[i+8]-v[i],dz=v[i+10]-v[i+2],ex=v[i+16]-v[i],ez=v[i+18]-v[i+2],det=dx*ez-dz*ex;
   if(Math.abs(det)<1e-8)continue;
   const px=x-v[i],pz=z-v[i+2],u=(px*ez-pz*ex)/det,w=(dx*pz-dz*px)/det;
   if(u>=-1e-6&&w>=-1e-6&&u+w<=1.000001)top=Math.max(top??-Infinity,v[i+1]+u*(v[i+9]-v[i+1])+w*(v[i+17]-v[i+1]));
  }
  return top;
 }
 for(const [id,roadId] of [[506,205],[513,77],[621,77],[704,27],[714,158]]){
  const get=id=>Y.CAMPUS.features.find(f=>f.properties.pickId===id),f=get(id),road=get(roadId);
  const find=id=>site.stepRuns.findIndex(r=>r[0]===id),index=find(id),[a,b]=site.stepRuns[index][2];
  const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),ux=dx/len,uz=dz/len;
  const point=(s,w)=>[a[0]+ux*s-uz*w,a[1]+uz*s+ux*w];
  const step=Y.SiteFabric.gradedSteps('site-steps-'+index,T.height);
  const path=T.warp(key,Y.Geo.ribbon(f.geometry.coordinates,f.properties.width,.12));
  const street=T.warp('roads-pond-ground-cut-5',Y.Geo.ribbon(road.geometry.coordinates,road.properties.width,.12));
  const total=Math.round(len/.34),end=Y.SiteFabric.stairStreetEnd(id).stop*len/total;
  for(const w of [-.94,-.64,-.3,0,.3,.64,.94]){
   const p=point(end-.0001,w),q=point(end+.0001,w);
   const seam=Math.abs(height(step,...p)-height(path,...q));
   assert.ok(seam<.0015,'step-to-footway seam '+id+' '+seam);
   let previous=null;
   for(let s=end+.002;s<len;s+=.021){
    const p=point(s,w),roadHeight=height(street,...p),walkHeight=height(path,...p);
    assert.equal(height(step,...p),null);
    assert.equal(roadHeight!==null,walkHeight===null,'paving follows the road edge, '+id);
    const now=roadHeight??walkHeight;
    if(previous!==null)assert.ok(Math.abs(now-previous)<.006);
    previous=now;
   }
  }
  if(id===704){
   for(const w of [-.999,-.98,.98,.999]){
    const p=point(end-.70,w);
    assert.notEqual(height(step,...p),null);
    assert.equal(height(path,...p),null);
   }
  }
 }
});
