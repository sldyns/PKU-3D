const test=require('node:test'), assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
const ctx=vm.createContext({YY:{},Float32Array,Set,Map,atob});
for(const file of ['data','math','geometry','models','footprints','architecture-v30','landscape-v42',
 'weiming-bridges310','visibility','campus-terrain','water-crossing-contact'])
 vm.runInContext(read('src/'+file+'.js'),ctx,{filename:file});
const Y=ctx.YY,T=Y.CampusTerrain,C=Y.WaterCrossingContact,W=Y.WeimingBridges310;
T.configure(JSON.parse(read('data/campus-relief.json')));

test('the flat beam, shallow crown and pitched deck span the lake bed and carry their guides',()=>{
 const waterY=T.objectHeight(252,0,0)+.5;
 for(const [id,edge] of [[146,393],[276,714],[440,1014]]){
  const f=C.frame(id),top=C.fit('weiming310-deck-'+id,null,T.height).v;
  const guide=C.fit('route-'+edge,null,T.height).v;
  const shell=C.fit('weiming310-shell-'+id,null,T.height).v;
  const level=t=>C.deckHeight(id,t*f.L,T.height);
  assert.ok(top.length&&guide.length===top.length&&shell.length>top.length);
  for(let i=0;i<top.length;i+=8){
   const [t,s]=f.local(top[i],top[i+2]);
   assert.ok(Math.abs(Math.abs(s)-f.widthAt(t)/2)<.0001);
   assert.ok(Math.abs(top[i+1]-C.deckHeight(id,t,T.height))<.00001);
   assert.ok(Math.abs(guide[i+1]-top[i+1]-.2)<.00001);
   assert.ok(top[i+4]>.9);
  }
  for(let i=0;i<shell.length;i+=8){
   const [t]=f.local(shell[i],shell[i+2]);
   const drop=C.deckHeight(id,t,T.height)-shell[i+1];
   assert.ok(Math.min(Math.abs(drop),Math.abs(drop-.08))<.00001);
  }
  assert.ok(Math.abs(level(0)-level(1))<.00001);
  if(id===146)assert.equal(level(0),level(.5));
  if(id===276)assert.ok(level(.5)-level(0)>.35&&level(.5)-level(0)<.65);
  if(id===440)assert.ok(level(.5)-level(0)>1.2);
  assert.ok(level(.5)-waterY>(id===146?.8:id===276?1.3:2));
 }
});

test('every signed approach and shell meets the crossing apron and the unchanged shore pavement',()=>{
 for(const [id,plans] of W.approaches)for(const p of plans){
  const raw=W.split(p.raw,p).top,key='weiming310-approach-',src=T.warp('site-walk-test-bridge',raw);
  const top=C.fit(key+id+'-'+p.segment,src,T.height).v;
  const shell=C.fit(key+'shell-'+id+'-'+p.segment,T.warp('site-walk-test-bridge',W.shell(raw)),T.height).v;
  const frame=C.frame(p.node.bridge),lip=C.deckHeight(p.node.bridge,p.node.end*frame.L,T.height);
  for(const [v,closed] of [[top,false],[shell,true]]){
   let atToe=false,atLip=false;
   for(let i=0;i<v.length;i+=8){
    const x=v[i],z=v[i+2],t=p.t([x,0,z]);
    let level;
    if(t<p.flat-.00015){level=lip;atLip=true;}
    else if(t>p.end-.00015){level=T.height(x,z)+.12;atToe=true;}
    else continue;
    const d=level-v[i+1];
    assert.ok(closed?d>=-.00015&&d<=.08015:Math.abs(d)<.00015,
     JSON.stringify({id,segment:p.segment,t,level,d,closed}));
   }
   assert.ok(atToe&&atLip);
  }
 }
 assert.equal(C.fit('route-9000',{},T.height),null);
});

test('both shoulders of the north-going Erfen fork have paving at the height of the original apron',()=>{
 const p=W.approaches.get(103).find(p=>p.segment===9),src=W.split(p.raw,p).top;
 const mesh=C.fit('weiming310-approach-103-9',T.warp('site-walk-test-bridge',src),T.height).v;
 function faceAt(x,z){
  for(let i=0;i<mesh.length;i+=24){
   const ax=mesh[i],az=mesh[i+2],bx=mesh[i+8]-ax,bz=mesh[i+10]-az,cx=mesh[i+16]-ax,cz=mesh[i+18]-az;
   const den=bx*cz-bz*cx;if(Math.abs(den)<1e-10)continue;
   const u=((x-ax)*cz-(z-az)*cx)/den,v=(bx*(z-az)-bz*(x-ax))/den;
   if(u>=0&&v>=0&&u+v<=1)return mesh[i+1]+u*(mesh[i+9]-mesh[i+1])+v*(mesh[i+17]-mesh[i+1]);
  }
  return null;
 }
 for(const [x,z] of [[-35.742,-62.334],[-36.883,-61.945]]){
  const h=faceAt(x,z);assert.notEqual(h,null);
  assert.ok(Math.abs(h-C.deckHeight(276,0,T.height))<.012);
 }
});

test('the width through the stone rail returns to the mapped approach on dry ground',()=>{
 for(const [id,width] of [[146,2.5],[276,2.95],[440,3]]){
  const f=C.frame(id);assert.equal(f.width,width);
  assert.equal(f.widthAt(f.L/2),width);
  if(id!==440){
   assert.equal(f.widthAt(0),f.pathWidth);assert.equal(f.widthAt(f.L),f.pathWidth);
  }
 }
 for(const id of [441,442]){
  const p=W.approaches.get(id)[0];
  assert.equal(C.approachWidth(p,0),3);
  assert.ok(Math.abs(C.approachWidth(p,p.end)-p.f.properties.width)<.00001);
 }
});

test('baked walking support follows the rendered paving through nine shore seams and refuses the adjacent lake',
 {skip:!fs.existsSync(path.join(root,'assets/runtime-v46/scene/relief-walkways.json'))},()=>{
 const scene=path.join(root,'assets/runtime-v46/scene');
 // A source-only checkout can run the geometry tests above. The production
 // relief bake writes these two files together before the release test suite.
 const manifest=JSON.parse(fs.readFileSync(path.join(scene,'relief-effective.json')));
 T.registerDecks(JSON.parse(fs.readFileSync(path.join(scene,'relief-walkways.json'))));
 for(const file of ['network','walk-route-search','walk-network','weiming-stone-crossings'])
  vm.runInContext(read('src/'+file+'.js'),ctx,{filename:file});
 const viewer=read('src/app-v29.js');
 vm.runInContext(viewer.slice(0,viewer.indexOf('/* Time-based orbit transitions')),ctx);
 const walker=Y.WalkNetwork.createWalker(Y.CAMPUS,manifest.campus);
 const chunks=new Map();
 function view(ref,Type){
  const c=manifest.chunks[ref.chunk];
  if(!chunks.has(c.file)){
   const data=require('node:zlib').gunzipSync(fs.readFileSync(path.join(scene,c.file)));
   let bytes=data;
   if(c.shuffle){
    bytes=Buffer.allocUnsafe(data.length);
    let j=0;
    for(let k=0;k<c.shuffle;k++)for(let i=k;i<data.length;i+=c.shuffle)bytes[i]=data[j++];
   }
   chunks.set(c.file,bytes);
  }
  const bytes=chunks.get(c.file);
  return new Type(bytes.buffer,bytes.byteOffset+ref.offset,ref.length*4/Type.BYTES_PER_ELEMENT);
 }
 // These two effective buckets contain the original paving and the one
 // adjacent apron touched by the sampled steps. Their coordinates are world metres.
 const surfaces=['footpaths-pond-ground-cut-6','weiming310-approach-176-0'].map(key=>{
  const bucket=manifest.buckets.find(b=>b.key===key),m=manifest.meshes[bucket.mesh];
  const row=view(bucket.data,Float32Array);
  assert.equal(bucket.count,1);
  assert.deepEqual(Array.from(row.slice(0,16)),[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
  const v=view(m.buffer,Float32Array);
  const indices=m.indices?view(m.indices,m.indexType==='uint16'?Uint16Array:Uint32Array):null;
  return {v,indices,count:indices?.length??v.length/8};
 });
 function rendered(x,z){
  let top=-Infinity;
  for(const {v,indices,count} of surfaces)for(let i=0;i<count;i+=3){
   const a=8*(indices?indices[i]:i),b=8*(indices?indices[i+1]:i+1),c=8*(indices?indices[i+2]:i+2);
   if(x<Math.min(v[a],v[b],v[c])||x>Math.max(v[a],v[b],v[c])||
      z<Math.min(v[a+2],v[b+2],v[c+2])||z>Math.max(v[a+2],v[b+2],v[c+2]))continue;
   const bx=v[b]-v[a],bz=v[b+2]-v[a+2],cx=v[c]-v[a],cz=v[c+2]-v[a+2],det=bx*cz-bz*cx;
   if(Math.abs(det)<1e-9)continue;
   const u=((x-v[a])*cz-(z-v[a+2])*cx)/det,s=(bx*(z-v[a+2])-bz*(x-v[a]))/det;
   if(u>=0&&s>=0&&u+s<=1)top=Math.max(top,v[a+1]+u*(v[b+1]-v[a+1])+s*(v[c+1]-v[a+1]));
  }
  return top;
 }
 // Consecutive 8 cm inputs on each of nine independent approaches or forks.
 // The last coordinate is the original rendered height, independently raycast
 // from the published drawing before changing the walking packet.
 const pairs=[
  [[-200.105960,-154.281432,-.176790],[-200.176599,-154.243881,-.174764]],
  [[-184.088171,-172.286309,-.168039],[-184.159783,-172.253076,-.169604]],
  [[-184.263070,-167.472425,-.523861],[-184.334216,-167.509007,-.518739]],
  [[-32.558235,-64.753167,-.126880],[-32.631897,-64.721960,-.133563]],
  [[-52.457460,-56.553428,-.393950],[-52.458556,-56.473435,-.395015]],
  [[-56.527866,-62.060112,-.064930],[-56.605844,-62.077982,-.059868]],
  [[-35.482027,-58.693170,-.391101],[-35.500517,-58.769921,-.392885]],
  [[95.984482,-253.116806,-.113597],[95.910431,-253.144178,-.114853]],
  [[74.926838,-260.891392,-.363935],[74.853081,-260.920054,-.359821]]
 ];
 const errors=[];
 for(const pair of pairs){
  for(const [x,z,original] of pair){
   const visible=rendered(x,z),feet=walker.surface(x,z),support=T.walkFloor(x,z);
   if(Math.abs(visible-original)>.00003||support==null||Math.abs(support-visible)>.0001||Math.abs(feet-visible)>.0001)
    errors.push({x,z,original,visible,support,feet});
  }
 }
 const water=Y.CAMPUS.features.find(f=>f.properties.pickId===252);
 for(const id of [146,276,440]){
  const f=C.frame(id),mid=f.L/2;
  const offBridge=[-1,1].map(sign=>f.point(mid,sign*4,0)).map(([x,,z])=>[x,z])
   .filter(q=>Y.Footprints.inside(q,water.geometry));
  assert.ok(offBridge.length,'water beside bridge '+id);
  for(const q of offBridge){
   assert.equal(T.walkFloor(...q,true),null);
   assert.equal(walker.allowed(q),false);
  }
 }
 assert.deepEqual(errors,[]);
});
