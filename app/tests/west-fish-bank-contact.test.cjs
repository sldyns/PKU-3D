'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(app,f),'utf8');
const packet='assets/runtime-v46/scene/relief-walkways.json',present=fs.existsSync(path.join(app,packet));
const env=vm.createContext({YY:{},Float32Array,atob,performance});
for(const n of ['data','math','geometry','visibility','west-lake-fish','models','footprints','architecture-adapter','architecture-v30','landscape-v42','campus-terrain','walk-network']){
 vm.runInContext(read('src/'+n+'.js'),env,{filename:n});
}
const visitor=read('src/app-v29.js');vm.runInContext(visitor.slice(0,visitor.indexOf('/* Time-based orbit transitions')),env);
const Y=env.YY,T=Y.CampusTerrain;T.configure(JSON.parse(read('data/campus-relief.json')));
if(present)T.registerDecks(JSON.parse(read(packet)));
const road=[-160.60957,-112.32457],shore=[-153.16180,-129.21696],dryTip=[-149.7,-130.8];
function walker(p){
 const graph={nodes:[{},{}],edges:[{a:0,b:1,points:[road,shore],w:2}]};
 const w=Y.WalkNetwork.createWalker(Y.CAMPUS,{network:graph});
 assert(w.enterNearby(p));assert(Math.hypot(w.position[0]-p[0],w.position[1]-p[1])<.001);return w;
}
function move(w,p){
 const dx=p[0]-w.position[0],dz=p[1]-w.position[1],distance=Math.hypot(dx,dz),n=Math.ceil(distance/.026);
 w.yaw=Math.atan2(dx,-dz);
 for(let i=0;i<n;i++)w.move(1,0,distance/n/2.1);
 return Math.hypot(p[0]-w.position[0],p[1]-w.position[1]);
}
test('the dry landward fish-bank soil carries feet below the height of adjacent water',{skip:!present},()=>{
 const w=walker(shore);
 // These original low shoulders lie outside the connected pocket.
 for(const [x,z,y] of [[-153,-137.4,-.65203112],[-151.6,-137.4,-.59512452]]){
  assert(w.allowed([x,z]));assert.equal(T.walkFloor(x,z,true),null);
  assert(Math.abs(T.walkFloor(x,z)-y)<.001);assert(Math.abs(w.surface(x,z)-y)<.001);
 }
});
test('visitors can return to path 103 from the exposed shore and cannot continue into the lake',{skip:!present},()=>{
 const w=walker(road),p=[road,shore,[-151.4,-129.45],[-150.7,-130.3],[-150.2,-130.6],dryTip];
 for(const point of [...p.slice(1),...p.slice(0,-1).reverse()])assert(move(w,point)<.001);
 const u=walker(shore);
 for(const point of p.slice(2))assert(move(u,point)<.001);
 for(const wet of [[-149.8,-129.4],[-148.4,-130.2],[-148.6,-129.8],[-149,-129]]){
  assert.equal(T.walkFloor(...wet),null);assert.equal(u.allowed(wet),false);
 }
 // The crown rises 1.1 cm over the lake but its rim is only 5 cm from water.
 assert(Math.abs(T.walkFloor(-149,-130.4)+.61912522)<.001);assert.equal(u.allowed([-149,-130.4]),false);
 assert(move(u,[-148.4,-130.2])>.10);assert(u.allowed(u.position));
});
function topAt(vertices,x,z){
 let top=null;
 for(let i=0;i<vertices.length;i+=24){
  const dx=x-vertices[i],dz=z-vertices[i+2],ax=vertices[i+8]-vertices[i],az=vertices[i+10]-vertices[i+2];
  const bx=vertices[i+16]-vertices[i],bz=vertices[i+18]-vertices[i+2],det=ax*bz-az*bx;
  if(Math.abs(det)<1e-10)continue;
  const u=(dx*bz-dz*bx)/det,v=(ax*dz-az*dx)/det;
  if(u<-.000001||v<-.000001||u+v>1.000001)continue;
  const h=vertices[i+1]+u*(vertices[i+9]-vertices[i+1])+v*(vertices[i+17]-vertices[i+1]);
  top=Math.max(top??-Infinity,h);
 }
 return top;
}
test('the inlet opposite the fish exposes the original ground and joins both ends of the lake ribbon',()=>{
 const ring=Y.CAMPUS.features.find(f=>f.properties.pickId===252).geometry.coordinates[0];
 const tip=ring.findIndex(([x,z])=>Math.hypot(x+132.615,z+146.810)<.02);assert(tip>=2);
 const original=Y.Geo.ribbon(ring.slice(tip-3,tip+4),1.1,.25),row=new Float32Array(28);row.set(Y.M.identity());row[20]=10;
 const opened=Y.WestLakeFish.fit('water-edge',row,original).geometry;
 const before=T.warp('water-edge',original).v,after=T.warp('water-edge',opened).v;
 let soil;
 Y.WestLakeFish.emit({add(key,g){if(key==='site-verge-west-fish-soil')soil=T.warp(key,g).v;}});
 // Registered rays on the obsolete pale band, including its tip over the drawn water.
 for(const [x,z] of [[-135.1675,-146.4286],[-133.7741,-146.5391],[-132.1109,-146.8349]]){
  const rim=topAt(before,x,z);assert(rim!==null);assert(Math.abs(rim-T.height(x,z)-.25)<.001);
  assert.equal(topAt(after,x,z),null);assert.equal(topAt(soil,x,z),null);
 }
 for(const end of [tip-1,tip+1]){
  const p=ring[end],prev=ring[end-1],next=ring[end+1],t=Y.M.norm([next[0]-prev[0],next[1]-prev[1]]);
  const toward=Y.M.norm([ring[tip][0]-p[0],ring[tip][1]-p[1]]);
  for(const side of [-.54,-.36,0,.36,.54]){
   const x=p[0]-t[1]*side,z=p[1]+t[0]*side;
   const rim=topAt(after,x-.0005*toward[0],z-.0005*toward[1]);
   const earth=topAt(soil,x+.0005*toward[0],z+.0005*toward[1]);
   assert(rim!==null&&earth!==null);assert(Math.abs(earth-rim)<.001);
   // The earthen apron intersects the mapped grassy soil at its landward toe.
   const tx=x+1.28*toward[0],tz=z+1.28*toward[1],toe=topAt(soil,tx,tz);
   assert(toe!==null&&toe<T.height(tx,tz)+.035);
  }
 }
});

test('the mapped lake and the added water meet along the rays that formerly saw the undersides of the shore stones',()=>{
 const lake=Y.CAMPUS.features.find(f=>f.properties.pickId===252),ring=lake.geometry.coordinates[0],row=new Float32Array(28);
 row.set(Y.M.identity());row[20]=4;row[21]=252;
 const original=Y.Footprints.surface(lake.geometry,.5),wet=Y.WestLakeFish.fit('water-252',row,original).geometry.v;
 assert.deepEqual(wet.slice(0,original.v.length),new Float32Array(original.v));
 const added=wet.subarray(original.v.length),outline=Y.FishInletWater.outline(ring);
 for(const p of [[-148.8133,-129.8807],[-148.8953,-129.5567],[-148.937,-129.3323],[-149.8,-129.4]]){
  assert.equal(Y.Footprints.insideRing(p,ring),false);assert(Y.Footprints.insideRing(p,outline));
  assert(Math.abs(topAt(added,...p)-.5)<.000001);
 }
 for(const p of [shore,dryTip,[-149,-130.4]]){assert.equal(Y.Footprints.insideRing(p,outline),false);assert.equal(topAt(added,...p),null);}
});
test('both sides of every added shoreline edge straddle the modeled water surface on the existing bed',()=>{
 const beds=[],datum=T.objectHeight(252,0,0),level=.5+datum;
 Y.WestLakeFish.emit({add(key,g,m){
  if(key==='site-verge-west-fish-soil'||key==='site-verge-west-fish-stones'){
   beds.push(T.warp(key,g).v);return;
  }
  if(!['west-fish-bank-earth','west-fish-bank-ledges','west-fish-bank-cobbles'].includes(key))return;
  const v=new Float32Array(g.v);
  for(let i=0;i<v.length;i+=8){
   const p=Y.M.apply(m,[v[i],v[i+1],v[i+2],1]);v[i]=p[0];v[i+1]=p[1]+datum;v[i+2]=p[2];
  }
  beds.push(v);
 }});
 assert.equal(beds.length,5);
 const height=(x,z)=>Math.max(T.height(x,z)+.035,...beds.map(v=>topAt(v,x,z)??-Infinity));
 for(const ring of Y.FishInletWater.polygons){
  // The closing segment coincides with the former mapped lake edge.
  for(let i=1;i<ring.length-1;i++){
   const a=ring[i-1],b=ring[i],x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;
   const dx=b[0]-a[0],dz=b[1]-a[1],scale=.002/Math.hypot(dx,dz);
   const left=height(x-dz*scale,z+dx*scale),right=height(x+dz*scale,z-dx*scale);
   assert(Math.min(left,right)<=level&&Math.max(left,right)>=level);
  }
 }
});
const crypto=require('node:crypto'),zlib=require('node:zlib'),sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function bakedSurface(file){
 const dir=path.dirname(file),scene=JSON.parse(fs.readFileSync(file)),cache=new Map();
  function bytes(ref){
   const chunk=scene.chunks[ref.chunk];let data=cache.get(ref.chunk);
   if(!data){
    const unpacked=zlib.gunzipSync(fs.readFileSync(path.join(dir,chunk.file)));data=unpacked;
    if(chunk.shuffle){data=Buffer.allocUnsafe(unpacked.length);let src=0;
     for(let lane=0;lane<chunk.shuffle;lane++)for(let i=lane;i<data.length;i+=chunk.shuffle)data[i]=unpacked[src++];}
    assert.equal(sha(data),chunk.sha256);cache.set(ref.chunk,data);
   }
   return data.subarray(ref.offset,ref.offset+ref.length*4);
  }
 return key=>{
  const bucket=scene.buckets.find(b=>b.key===key);assert(bucket,key);
  const mesh=scene.meshes[bucket.mesh];
  assert.equal(mesh.vertexCount%3,0,'incomplete triangles');
  const unique=bytes(mesh.buffer);let stream=unique;
  if(mesh.indices){
   const idx=bytes(mesh.indices),wide=mesh.indexType==='uint32';stream=Buffer.alloc(mesh.vertexCount*32);
   for(let i=0;i<mesh.vertexCount;i++){
    const n=wide?idx.readUInt32LE(i*4):idx.readUInt16LE(i*2);unique.copy(stream,i*32,n*32,(n+1)*32);
   }
  }
  assert.equal(sha(stream),mesh.hash);return {mesh,stream,rows:bytes(bucket.data)};
 };
}

test('the baked lake retains every ordered parent corner and its reflection bounds',t=>{
 const dir=path.join(app,'assets/runtime-v46/scene'),source=path.join(dir,'manifest.json'),fitted=path.join(dir,'site-effective.json');
 if(!fs.existsSync(source)||!fs.existsSync(fitted))return t.skip('prepared scene assets unavailable');
 const old=bakedSurface(source)('water-252'),next=bakedSurface(fitted)('water-252');
 assert(old.mesh.indices,'the losslessly indexed parent is part of this regression');
 assert(next.mesh.vertexCount>old.mesh.vertexCount);
 assert.equal(sha(next.stream.subarray(0,old.stream.length)),old.mesh.hash);
 assert.deepEqual(next.mesh.waterBounds,old.mesh.waterBounds);
 const n=old.mesh.vertexCount;
 let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
 for(let i=n;i<next.mesh.vertexCount;i++){
  const x=next.stream.readFloatLE(i*32),y=next.stream.readFloatLE(i*32+4),z=next.stream.readFloatLE(i*32+8);
  assert.equal(y,.5);x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);
 }
 assert(x0>-152&&x1<-148&&z0>-132&&z1<-124);
});

test('the west bridge cap carries feet across its rounded fan seam without raising the shore below or admitting open water',{skip:!present},()=>{
 const feature=id=>Y.CAMPUS.features.find(f=>f.properties.id===id);
 const bridge=feature('way/272351545').geometry.coordinates,approach=feature('way/272351547').geometry.coordinates;
 const join=bridge.at(-1),dx=bridge[0][0]-join[0],dz=bridge[0][1]-join[1],len=Math.hypot(dx,dz);
 const unit=[dx/len,dz/len],point=(along,across)=>[join[0]+unit[0]*along-unit[1]*across,join[1]+unit[1]*along+unit[0]*across];
 assert.deepEqual(approach[0],join);
 const network={nodes:[{},{},{}],edges:[{a:0,b:1,w:2,points:bridge},{a:1,b:2,w:2,points:approach}]};
 function bridgeWalker(p){
  const walking=Y.WalkNetwork.createWalker(Y.CAMPUS,{network});
  assert(walking.enter(p));assert(Math.hypot(walking.position[0]-p[0],walking.position[1]-p[1])<.000001);return walking;
 }
 const load=bakedSurface(path.join(app,'assets/runtime-v46/scene/relief-effective.json'));
 function rendered(key){
  const {stream,rows}=load(key);
  // These site surfaces have one instance, with vertices in campus X/Z.
  assert.equal(rows.length,28*4);
  const matrix=Array.from({length:16},(_,i)=>rows.readFloatLE(i*4));
  const world=new Float32Array(stream.length/4);
  for(let i=0;i<world.length;i+=8){
   const p=Y.M.apply(matrix,[stream.readFloatLE(i*4),stream.readFloatLE((i+1)*4),stream.readFloatLE((i+2)*4),1]);
   world.set(p.slice(0,3),i);
  }
  return (x,z)=>topAt(world,x,z);
 }
 const caps=['weiming310-deck-146','weiming310-joint-146-1','weiming310-approach-147-0'].map(rendered);
 const bank=rendered('weiming-bridge-bank-146-earth-dry'),lake=rendered('water-252');
 const capTop=(x,z)=>Math.max(...caps.map(cap=>cap(x,z)??-Infinity));
 const w=bridgeWalker(join);
 for(const [x,z] of [join,[-196.28700956,-156.00360200],[-196.09004220,-155.89694694]]){
  const sides=[-1,1].map(k=>{
   const px=x+unit[0]*k*.00006,pz=z+unit[1]*k*.00006;
   return capTop(px,pz);
  });
  assert(sides.every(Number.isFinite));const top=(sides[0]+sides[1])/2;
  assert(Math.abs(w.surface(x,z)-top)<.00001);
  const lower=bank(x,z);assert(Number.isFinite(lower)&&lower<top-.01);
  assert(Math.abs(w.surface(x,z,top-.01)-lower)<.00001,'the ceiling selects the dry bank under the cap');
 }
 const dry=point(3,1.2),dryTop=bank(...dry);
 assert(Number.isFinite(dryTop)&&dryTop>lake(...dry));
 assert(w.allowed(dry));assert(Math.abs(w.surface(...dry)-dryTop)<.00001);
 const water=point(3,3.5);
 assert(Number.isFinite(lake(...water)));assert.equal(bank(...water),null);
 assert.equal(T.walkFloor(...water,true),null);
 assert.equal(w.allowed(water),false);
 for(const destination of [bridge[0],approach[1]]){
  const length=Math.hypot(destination[0]-join[0],destination[1]-join[1]);
  const pts=Array.from({length:17},(_,i)=>join.map((v,k)=>v+(destination[k]-v)*i*.16/length));
  for(const route of [pts,pts.slice().reverse()]){
   const moving=bridgeWalker(route[0]);
   for(const p of route.slice(1)){
    const previous=moving.position.slice(),oldHeight=moving.supportHeight();
    assert(moving.tryStep(p));
    const h=moving.supportHeight(),atJoin=Math.hypot(p[0]-join[0],p[1]-join[1])<.000001;
    const top=atJoin?capTop(p[0]+unit[0]*.00006,p[1]+unit[1]*.00006):capTop(...p);
    assert(Number.isFinite(top)&&Math.abs(h-top)<.00001,'feet follow the rendered ramp and cap');
    // Limit the discontinuity on either side of the fan. Farther down
    // the new landward grade, compare the exact drawn surface at each step.
    if(atJoin||Math.hypot(previous[0]-join[0],previous[1]-join[1])<.000001)assert(Math.abs(h-oldHeight)<.04);
   }
  }
 }
});
