'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),zlib=require('node:zlib'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'assets/runtime-v46/scene');
const read=n=>fs.readFileSync(path.join(root,n),'utf8'),file=n=>path.join(dir,n);
const hash=a=>crypto.createHash('sha256').update(a).digest('hex'),bytes=v=>Buffer.from(v.buffer,v.byteOffset,v.byteLength);
const manifest=JSON.parse(fs.readFileSync(file('site-effective.json'))),grid=read('data/campus-relief.json'),flat=read('data/terrain-ground-faces.json');
const c=vm.createContext({YY:{},Float32Array,Map,Set,Math,atob});
for(const f of ['data','math','geometry','models','footprints','architecture-adapter','network','teaching-health-walk','water392-road316','weiming-bridges310','water-crossing-contact','humanities-court','shaoyuan-restaurant-approach','districts-v37','nongyuan-north-arrival','fang-west-entrance','meng-west-entrance','walk-network','beigong-garden','yannan-hall-court','yannan-focus','jiayuan-plaza-focus','jiayuan-north-terrace','jiayuan-street-trees','jiayuan-north-planting','wusi-track-apron','wusi-running-hall','zhihua-east-court','honghu-west-rail','beigong-north-rail','zhihua-west-paving','yingjie-entrance-front','yingjie-plaza-route','yingjie-plaza-ground','science-one-west-front','wusi-court-fence','heren-east-entry','yiyuan-entrance','shaoyuan-four-lobby','academic-yard-plaque','academic-yard-boundaries','south-gate-frontage-paving','west-south-street-approaches','east-frontage-paving','wusi-field-entry','honghu-marker','honghu-floor','honghu-woodland','pavilion-north-terrace','pavilion-north-rail','pavilion-eaves','pavilion-north-planting','architecture-v30','building004-v46','liushui-south-ground','building050-v46','jianzhai200-stair238','jianzhai-east-ground','qianlong-poem-stele','yannan-flower-steles','snow-memorial','linhu-court','south-studentcenter46','studentcenter195-side-stairs','new-sun-north-court','new-sun-court','landscape-v42','visibility','vertex-uv','roof-courses','hall-stage-roof','hall45-entry','central-landmarks','hall-court-roof','teaching-courtyard','wusi-crowns','luce-court','bell-pavilion','langrun-garden','langrun-crossings','ciji-gate','ciji-willow-bank','qiu-north-facade','qiu-north-steps','qiu-north-plaza','qiu-west-ramp','jingyuan-three-entry','jingyuan-four-gate','haiyantang-display','old-biology-entry','changchun-dining-west','shaoyuan-east-portico','science1-west-entry15','science-one-forecourt','science-two-south-porch','science-two-east-passage','science-teaching-east-steps','science-teaching-east-yard','philosophy-porch','qiu-plaza-routes','site-fabric','canopy-branches','pond-terrain-profile','water244-details','minghe-pond','kangqiao-channel','bridge-guides','island-entry-steps','lake-island-bridge-guide','laozi-west-gate','xiaoyun-paths','langrun-north-footbridge','langrun-north-path','union-north-court','union-north-front','union-east-entry','changchun-footbridge','campus-terrain'])vm.runInContext(read('src/'+f+'.js'),c,{filename:f});
vm.runInContext(read('src/langrun-west-bank.js'),c);
vm.runInContext(read('src/li-memorial-court.js'),c);
const Y=c.YY,T=Y.CampusTerrain,B=Y.CanopyBranches;
const observedTrunks=new Set(manifest.campus.trees.filter(t=>t.zone==='weixiu-observed').map(t=>t.id));
const historicPorch=require('./historic-porch-walk.cjs');
const teachingPorch=require('./teaching-porch-surfaces.cjs');
const southEntries=require('./south-entry-surfaces.cjs');
const scienceOneWest=require('./science-one-west-walk.cjs');
const scienceTwoEast=require('./science-two-east-walk.cjs')(Y);
const fangWestWalk=require('./fang-west-entrance.cjs')(Y),mengWestWalk=require('./meng-west-entrance.cjs')(Y);
const humanitiesWalk=require('./humanities-entrance-walk.cjs')(Y);
const academicYardWalk=require('./academic-yard-walk.cjs')(Y);
const huangEastWalk=require('./huang-east-walk.cjs')(Y);
const yingjieEntrance=require('./yingjie-entrance-walk.cjs');
const diningEntries=require('./dining-entrance-walk.cjs');
const diningWestWalk=require('./dining-west-walk.cjs');
const diningNorthWalk=require('./dining-north-walk.cjs');
const nongyuanDiningWalk=require('./dining-focus-nongyuan-walk.cjs');
const alumniBank=require('./alumni-bank-contact.cjs')(Y);
const yannanHouseSteps=require('./yannan-house-steps.cjs');
const beigongForecourt=require('./beigong-forecourt.cjs');
const westGatePassage=require('./west-gate-passage.cjs')();
const westGateLionWalls=require('./west-gate-lion-walls.cjs');
const teachingOneWalk=require('./teaching-one-walk.cjs');
const teachingTwoWestWalk=require('./teaching-two-west-walk.cjs');
const teachingEntrancesWalk=require('./teaching-entrances-walk.cjs');
const teachingWestWalk=require('./teaching-west-walk.cjs');
const geologyWalk=require('./geology-teaching-walk.cjs');
const shaoyuanRestaurantWalk=require('./shaoyuan-restaurant-walk.cjs');
const campusFrontSteps=require('./campus-front-steps.cjs');
const pavilionFloorWalk=require('./pavilion-floor-walk.cjs')();
const dorm43=require('./dorm43-east-ramp.cjs');
const marketStair=require('./market-west-stair.cjs');
const beigongEntry=require('./beigong-entrance-walk.cjs');
const firstGymEntry=require('./firstgym-entrance-walk.cjs');
const zhihuaWest=require('./zhihua-west-entrance.cjs');
vm.runInContext(read('src/zhibeizi-west-frontage.js'),c,{filename:'zhibeizi-west-frontage.js'});
// The original gate module also edits display features. Load its renderer in
// isolation to read the checkpoint opening for the two prepared route strips.
const checkpointContext=vm.createContext({YY:{CAMPUS:{features:[]},Gates33:{}}});
vm.runInContext(read('src/perimeter335.js'),checkpointContext);
Y.Perimeter335=checkpointContext.YY.Perimeter335;
const boundsContext=vm.createContext({YY:{}});
vm.runInContext(read('src/engine.js'),boundsContext,{filename:'engine.js'});
const meshBounds=boundsContext.YY.Engine.reflectionMeshBounds;
const groundContours=JSON.parse(flat),terrain=JSON.parse(grid);
for(const [key,fit] of Object.entries(groundContours)){
 const bucket=manifest.buckets.find(b=>b.key===key);
 if(!bucket||manifest.meshes[bucket.mesh].hash!==fit.source)throw Error('Re-derive the ground footprint for '+key);
}
Y.SiteFabric.configure(JSON.parse(read('data/site-survey.json')),{},[]);T.configure(terrain,groundContours,JSON.parse(read('data/campus-canopy.json')).islandFloor);B.configure(manifest.campus.trees,Y.CAMPUS.features.find(f=>f.properties.id==='precinct/531'));
const diningSouthWalk=require('./dining-south-walk.cjs');
const diningPavement=require('./changchun-dining-pavement.cjs');
const inputHash=hash([manifest.sourceHash,read('src/langrun-west-bank.js'),read('src/science-two-east-passage.js'),read('tools/science-two-east-walk.cjs'),read('tools/huang-east-walk.cjs'),read('tools/academic-yard-walk.cjs'),read('tools/humanities-entrance-walk.cjs'),read('src/humanities-court.js'),read('src/science-teaching-east-steps.js'),read('src/science-teaching-east-yard.js'),read('tools/pavilion-floor-walk.cjs'),read('src/wusi-running-hall.js'),read('tools/historic-porch-walk.cjs'),read('tools/teaching-porch-surfaces.cjs'),read('tools/south-entry-surfaces.cjs'),read('src/jianzhai200-stair238.js'),read('src/jianzhai-east-ground.js'),read('src/teaching-health-walk.js'),read('tools/dining-entrance-walk.cjs'),read('tools/dining-west-walk.cjs'),read('tools/dining-north-walk.cjs'),read('src/yannan-focus.js'),read('src/jiayuan-north-terrace.js'),read('src/jiayuan-street-trees.js'),read('src/jiayuan-north-planting.js'),read('tools/dining-focus-nongyuan-walk.cjs'),read('src/yingjie-entrance-front.js'),read('src/yingjie-plaza-route.js'),read('src/yingjie-plaza-ground.js'),read('src/science-one-west-front.js'),read('tools/yingjie-entrance-walk.cjs'),read('tools/alumni-bank-contact.cjs'),read('tools/yannan-house-steps.cjs'),read('tools/beigong-forecourt.cjs'),read('tools/west-gate-lion-walls.cjs'),read('tools/west-gate-passage.cjs'),read('tools/teaching-one-walk.cjs'),read('tools/teaching-two-west-walk.cjs'),read('tools/teaching-entrances-walk.cjs'),read('tools/teaching-west-walk.cjs'),read('tools/geology-teaching-walk.cjs'),read('tools/shaoyuan-restaurant-walk.cjs'),read('tools/campus-front-steps.cjs'),read('tools/market-west-stair.cjs'),read('tools/beigong-entrance-walk.cjs'),read('src/honghu-west-rail.js'),read('src/beigong-north-rail.js'),read('tools/firstgym-entrance-walk.cjs'),read('tools/zhihua-west-entrance.cjs'),read('tools/dorm43-east-ramp.cjs'),read('tools/dining-south-walk.cjs'),read('tools/changchun-dining-pavement.cjs'),read('src/laozi-west-gate.js'),read('src/qiu-north-facade.js'),read('src/qiu-north-steps.js'),read('src/qiu-west-ramp.js'),read('src/jingyuan-three-entry.js'),read('src/jingyuan-four-gate.js'),read('src/haiyantang-display.js'),read('src/old-biology-entry.js'),read('src/changchun-dining-west.js'),read('src/shaoyuan-east-portico.js'),read('src/science1-west-entry15.js'),read('src/science-one-forecourt.js'),read('src/teaching-courtyard.js'),read('tools/teaching-court-guides.cjs'),read('tools/library-teaching-entrance-guides.cjs'),read('tools/teaching-health-guides.cjs'),read('tools/ciji-gate-guides.cjs'),read('tools/zhongting-shore-guide.cjs'),read('tools/weixiu-bridge-surfaces.cjs'),read('src/science-two-south-porch.js'),read('src/philosophy-porch.js'),meshBounds.toString(),grid,flat,read('src/bridge-guides.js'),read('tools/west-bridge-guides.cjs'),read('tools/qiu-stair-guides.cjs'),read('tools/science-two-porch-guide.cjs'),read('tools/science-one-west-walk.cjs'),read('tools/red-lake-guides.cjs'),read('src/walk-network.js'),read('src/shaoyuan-restaurant-approach.js'),read('src/fang-west-entrance.js'),read('src/meng-west-entrance.js'),read('tools/fang-west-entrance.cjs'),read('tools/meng-west-entrance.cjs'),read('tools/porch-approach-guide.cjs'),read('src/districts-v37.js'),read('src/nongyuan-north-arrival.js'),read('tools/wusi-field-guides.cjs'),read('tools/shaoyuan-restaurant-guide.cjs'),read('src/perimeter335.js'),read('src/wusi-track-apron.js'),read('src/zhihua-east-court.js'),read('src/honghu-marker.js'),read('src/honghu-floor.js'),read('src/honghu-woodland.js'),read('src/pavilion-north-terrace.js'),read('src/pavilion-north-rail.js'),read('src/pavilion-eaves.js'),read('src/pavilion-north-planting.js'),read('src/island-entry-steps.js'),read('src/lake-island-bridge-guide.js'),read('src/bell-pavilion.js'),read('src/vertex-uv.js'),read('src/qianlong-poem-stele.js'),read('src/yannan-flower-steles.js'),read('src/snow-memorial.js'),read('src/roof-courses.js'),read('src/hall-stage-roof.js'),read('src/hall45-entry.js'),read('src/central-landmarks.js'),read('src/hall-court-roof.js'),read('src/new-sun-north-court.js'),read('tools/new-sun-stair-guide.cjs'),read('tools/new-sun-south-guides.cjs'),read('tools/centennial-plaza-guides.cjs'),read('src/studentcenter195-side-stairs.js'),read('src/new-sun-court.js'),read('src/pond-terrain-profile.js'),read('src/water244-details.js'),read('src/minghe-pond.js'),read('src/kangqiao-channel.js'),read('src/xiaoyun-paths.js'),read('src/langrun-north-footbridge.js'),read('src/langrun-north-path.js'),read('src/union-north-court.js'),read('src/union-north-front.js'),read('src/union-east-entry.js'),read('src/changchun-footbridge.js'),read('src/building004-v46.js'),read('src/liushui-south-ground.js'),read('src/campus-terrain.js'),read('src/yannan-hall-court.js'),read('src/luce-court.js'),read('src/langrun-garden.js'),read('src/langrun-crossings.js'),read('src/ciji-gate.js'),read('src/ciji-willow-bank.js'),read('src/canopy-branches.js'),read('tools/tree-root-support.cjs'),read('tools/ground-footings.cjs'),read('tools/footprint-contact.cjs'),read('tools/sculpted-ground-contact.cjs'),read('src/weiming-bridges310.js'),read('src/water-crossing-contact.js'),read('src/water392-road316.js'),fs.readFileSync(__filename)].join('\n'));
const codec=require('../../scripts/build-startup-codec.cjs');
const previous=file('relief-build.json');
if(fs.existsSync(previous)){
 const old=JSON.parse(fs.readFileSync(previous));
 if(old.sourceHash===inputHash&&['relief-layout.js','relief-effective.json','relief-walkways.json','relief-tree-roots.json','relief-footings.json',...Object.keys(old.pinned)].every(n=>fs.existsSync(file(n)))&&hash(fs.readFileSync(file('relief-walkways.json')))===old.walkwayHash&&hash(fs.readFileSync(file('relief-tree-roots.json')))===old.rootHash&&hash(fs.readFileSync(file('relief-footings.json')))===old.footingHash&&Object.entries(old.pinned).every(([n,h])=>hash(fs.readFileSync(file(n)))===h)){process.stdout.write(JSON.stringify(old));return;}
}
const raw=new Map(),touched=new Set(),pinned={},added=[],updates=[],changedChunks=[],meshCache=new Map(),meshIds=new Map(manifest.meshes.map((m,i)=>[m.hash,i]));
function chunk(i){
 if(raw.has(i))return raw.get(i);
 const c=manifest.chunks[i],inflated=zlib.gunzipSync(fs.readFileSync(file(c.file)));let b=inflated;
 if(c.shuffle){b=Buffer.allocUnsafe(inflated.length);let n=0;for(let j=0;j<c.shuffle;j++)for(let k=j;k<b.length;k+=c.shuffle)b[k]=inflated[n++];}
 if(hash(b)!==c.sha256)throw Error('Invalid input chunk '+i);raw.set(i,b);return b;
}
function view(ref,type=Float32Array){const b=chunk(ref.chunk);return new type(b.buffer,b.byteOffset+ref.offset,ref.length*4/type.BYTES_PER_ELEMENT);}
function sourceMesh(i){
 if(meshCache.has(i))return meshCache.get(i);
 const m=manifest.meshes[i],unique=view(m.buffer);let v=unique;
 if(m.indices){const idx=view(m.indices,m.indexType==='uint16'?Uint16Array:Uint32Array);v=new Float32Array(idx.length*8);for(let j=0;j<idx.length;j++)v.set(unique.subarray(idx[j]*8,idx[j]*8+8),j*8);}
 const g={v,detailWidth:m.detailWidth||0};meshCache.set(i,g);return g;
}
function seal(b,kind,stride){
 let source=b;
 if(stride){source=Buffer.allocUnsafe(b.length);let n=0;for(let j=0;j<stride;j++)for(let k=j;k<b.length;k+=stride)source[n++]=b[k];}
 const gzip=zlib.gzipSync(source,{level:6}),digest=hash(gzip),key=digest.slice(0,24),name='chunk-'+key+'.bin.gz',fallback='chunk-'+key+'.js';
 fs.writeFileSync(file(name),gzip);fs.writeFileSync(file(fallback),'YY.SceneCache46.receive('+JSON.stringify(key)+','+JSON.stringify(gzip.toString('base64'))+');');pinned[name]=digest;
 return {kind,key,file:name,fallback,bytes:gzip.length,rawBytes:b.length,shuffle:stride,sha256:hash(b)};
}
const newChunks=[],streams=new Map(),derived={};
function preferDelta(index,q,buf){
 const encoding=codec.codecFor(q);
 if(encoding&&buf.length%(q.shuffle||1)===0){
  const bytes=codec.encodeRaw(buf,encoding),z=zlib.gzipSync(bytes,{level:9});
  if(z.length<q.bytes*.95&&Buffer.from(codec.decodeRaw(zlib.gunzipSync(z),encoding)).equals(buf)){
   const digest=hash(z),name='startup-delta-'+digest.slice(0,24)+'.bin.gz';fs.writeFileSync(file(name),z);pinned[name]=digest;
   derived[index]={codec:encoding,file:name,sha256:digest,bytes:z.length,rawSHA256:q.sha256};
  }
 }
}
function flush(s){
 if(!s||!s.length)return;
 const buf=Buffer.concat(s.parts,s.length),q=seal(buf,'mesh',s.stride);newChunks[s.index]=q;
 preferDelta(manifest.chunks.length+s.index,q,buf);
 s.parts=[];s.length=0;s.index=-1;
}
function pack(buf,stride){
 let s=streams.get(stride);if(!s){s={parts:[],length:0,index:-1,stride};streams.set(stride,s);}
 if(s.length&&s.length+buf.length>2*1024*1024)flush(s);
 if(s.index<0){s.index=newChunks.length;newChunks.push(null);}
 const ref={chunk:manifest.chunks.length+s.index,offset:s.length,length:buf.length/4};
 s.parts.push(buf);s.length+=buf.length;
 const pad=(4-s.length%4)%4;if(pad){s.parts.push(Buffer.alloc(pad));s.length+=pad;}return ref;
}
function addMesh(g){
 const src=bytes(g.v),digest=hash(src);if(meshIds.has(digest))return meshIds.get(digest);
 const unique=[],keys=new Map(),ix=[],ranges=g.v.length/8>=6000?[]:null;
 for(let i=0;i<src.length;i+=32){const key=src.toString('hex',i,i+32);let j=keys.get(key);
  if(j===undefined){j=unique.length;unique.push(src.subarray(i,i+32));keys.set(key,j);}ix.push(j);}
 const count=ix.length,small=unique.length<=65535,Type=small?Uint16Array:Uint32Array,compact=unique.length*32+ix.length*Type.BYTES_PER_ELEMENT<src.length*.95;
 if(ranges)for(let start=0;start<count;start+=1536){const n=Math.min(1536,count-start),lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];for(let j=start*8;j<(start+n)*8;j+=8)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],g.v[j+k]);hi[k]=Math.max(hi[k],g.v[j+k]);}ranges.push([start,n,...lo,...hi]);}
 const m={hash:digest,vertexCount:count,uniqueVertexCount:compact?unique.length:count,indexType:compact?(small?'uint16':'uint32'):null,detailWidth:g.detailWidth||0,ranges,buffer:pack(compact?Buffer.concat(unique):src,32)};
 if(compact)m.indices=pack(bytes(new Type(ix)),Type.BYTES_PER_ELEMENT);
 const id=manifest.meshes.length+added.length;added.push(m);meshIds.set(digest,id);return id;
}
const walkways={points:[],crossings:[],paving:[],vertices:new Map(),courts:new Map()};
const qiuNorthTreads=[];
const wallRegions=new Map(),islandEntryWalls=new Map(),islandLampWalls=new Map(),porchWalls=new Map(),redLakeWalls=new Map();
function obstacleRegion(owner,x,z,size=32,regions=wallRegions){
 // A garden perimeter surrounds many empty walk cells. Decode its short
 // stretches on approach, independently of the rest of the enclosure.
 const key=x===undefined?owner:[owner,size,Math.floor(x/size),Math.floor(z/size)].join('/');
 let region=regions.get(key);
 if(!region){
  region={owner,points:[],crossings:[],paving:[],vertices:new Map()};
  regions.set(key,region);
 }
 return region;
}
// Keep all authored corner attributes recoverable from the distributed cache.
// The ordinary triangle UV pattern
// accounts for most corners, including every uncut triangle on the island.
function authoredGroundUV(source,draw,authored,graded){
 const original=new Uint32Array(source.v.buffer,source.v.byteOffset,source.v.length);
 const restored=draw.v.slice(),words=new Uint32Array(restored.buffer);
 const triangle=[0,0,0x3f800000,0,0x3f800000,0x3f800000],exceptions=[];
 for(let i=0;i<authored.vertexCount;i++){
  const a=i*8+6,t=i%3*2;
  words[a]=triangle[t];words[a+1]=triangle[t+1];
  if(original[a]!==words[a]||original[a+1]!==words[a+1])exceptions.push(i,original[a],original[a+1]);
 }
 const encoded=Buffer.alloc(exceptions.length*4);
 for(let i=0;i<exceptions.length;i++)encoded.writeUInt32LE(exceptions[i],i*4);
 for(let i=0;i<encoded.length;i+=12){
  const a=encoded.readUInt32LE(i)*8+6;words[a]=encoded.readUInt32LE(i+4);words[a+1]=encoded.readUInt32LE(i+8);
 }
 const recovery={sha256:authored.hash,triangle,overridesLE:encoded.toString('base64')};
 if(graded){
  // Store only changed position/normal words. This recovery file is outside
  // both the startup stream and the GPU buffers. Indices are delta-coded.
  const changes=[];
  let previous=0;
  for(let i=0;i<words.length;i++)if(words[i]!==original[i]){
   changes.push(i-previous,(words[i]^original[i])>>>0);previous=i;
  }
  if(changes.length){
   const pairs=Buffer.allocUnsafe(changes.length*4);
   changes.forEach((v,i)=>pairs.writeUInt32LE(v,4*i));
   const archive=zlib.gzipSync(pairs,{level:9}),digest=hash(archive);
   const name='island-ground-'+digest.slice(0,24)+'.words.gz';
   fs.writeFileSync(file(name),archive);pinned[name]=digest;
   recovery.grade={file:name,sha256:digest,words:changes.length/2};
   const decoded=zlib.gunzipSync(archive);
   let index=0;
   for(let off=0;off<decoded.length;off+=8){
    index+=decoded.readUInt32LE(off);words[index]^=decoded.readUInt32LE(off+4);
   }
  }
 }
 if(hash(bytes(restored))!==authored.hash)throw Error('Ground corner round trip differs from authored mesh');
 return recovery;
}
// Archive the two original words per corner outside the GPU streams. They
// repeat heavily around the stems. Verify all eight words in original order.
function authoredBarkUV(source,draw){
 const original=bytes(source.v),restored=Buffer.from(bytes(draw.v)),uv=Buffer.alloc(original.length/4);
 for(let i=0;i<original.length;i+=32)original.copy(uv,i/4,i+24,i+32);
 const compressed=zlib.deflateRawSync(uv,{level:9}),recovered=zlib.inflateRawSync(compressed);
 for(let i=0;i<restored.length;i+=32)recovered.copy(restored,i+24,i/4,i/4+8);
 if(!restored.equals(original))throw Error('Bark vertex attributes failed to round trip');
 return {sha256:hash(original),deflateRawLE:compressed.toString('base64')};
}
// Keep the source sign bits off the GPU. Restoring the mask must reproduce
// the immutable input SHA, including every signed zero in original draw order.
function authoredTileNormals(source,draw,expected){
 const count=source.v.length/8,mask=Buffer.alloc(Math.ceil(3*count/8)),out=draw.v.slice();
 for(let i=0;i<count;i++)for(let n=0;n<3;n++){
  const k=i*8+3+n,bit=3*i+n;
  if(Object.is(source.v[k],-0))mask[bit>>>3]|=1<<(bit&7);
 }
 const compressed=zlib.deflateRawSync(mask,{level:9}),restored=zlib.inflateRawSync(compressed);
 for(let bit=0;bit<3*count;bit++)if(restored[bit>>>3]&(1<<(bit&7)))out[Math.floor(bit/3)*8+3+bit%3]=-0;
 if(hash(bytes(out))!==expected)throw Error('Tile normal round trip differs from authored mesh');
 return {sha256:expected,deflateRaw:compressed.toString('base64')};
}
function packWalkways({points,crossings,paving,courts}){
 const bits=new Uint32Array(new Float32Array(points).buffer),bytes=[];
 function word(value){
  value>>>=0;
  while(value>=128){bytes.push((value&127)|128);value>>>=7;}
  bytes.push(value);
 }
 for(let i=0;i<bits.length;i++)word(bits[i]^(i>=3?bits[i-3]:0));
 let previous=0;
 let indexCount=crossings.length+paving.length;const ranges=[];
 const streams=[crossings,paving];
 for(const [id,faces] of courts||[]){ranges.push([id,indexCount,indexCount+faces.length]);indexCount+=faces.length;streams.push(faces);}
 for(const faces of streams)for(const index of faces){
  const delta=index-previous;word((delta<<1)^(delta>>31));previous=index;
 }
 return {version:1,vertices:points.length/3,crossingEnd:crossings.length,indexCount,...(ranges.length?{courts:ranges}:{}),payload:Buffer.from(bytes).toString('base64')};
}
function walkVertex(mesh,p){
 const xyz=p.slice(0,3).map(Math.fround),key=xyz.join(',');
 let index=mesh.vertices.get(key);
 if(index===undefined){index=mesh.points.length/3;mesh.vertices.set(key,index);mesh.points.push(...xyz);}
 return index;
}
// A first step only needs the current district's floors. Triangle coordinates
// and their order within each crossing, paved area and courtyard stay exact.
function tileWalkways(source){
 const tileSize=32,tiles=new Map(),courtIds=Array.from(source.courts.keys());
 const streams=[['crossings',source.crossings],['paving',source.paving],...source.courts];
 for(const [kind,indices] of streams)for(let i=0;i<indices.length;i+=3){
  const corners=indices.slice(i,i+3).map(j=>source.points.slice(j*3,j*3+3));
  const xs=corners.map(v=>Math.floor(v[0]/tileSize)),zs=corners.map(v=>Math.floor(v[2]/tileSize));
  for(let z=Math.min(...zs);z<=Math.max(...zs);z++)for(let x=Math.min(...xs);x<=Math.max(...xs);x++){
   const key=x+65536*z;
   let tile=tiles.get(key);
   if(!tile){tile={points:[],vertices:new Map(),crossings:[],paving:[],courts:new Map()};tiles.set(key,tile);}
   if(typeof kind==='number'&&!tile.courts.has(kind))tile.courts.set(kind,[]);
   const faces=typeof kind==='number'?tile.courts.get(kind):tile[kind];
   for(const q of corners)faces.push(walkVertex(tile,q));
  }
 }
 return {version:2,tileSize,courtIds,indexCount:streams.reduce((count,[,s])=>count+s.length,0),
  tiles:Array.from(tiles,([key,tile])=>[key,packWalkways(tile)])};
}
// The same cube occurs in thresholds, transoms, glass and stair treads. Only
// the load-bearing instances contribute floors; other faces can obstruct a body.
function museumSurface(key,rows,i){
 const width=Math.hypot(rows[i],rows[i+2]),depth=Math.hypot(rows[i+8],rows[i+10]);
 const near=(a,b)=>Math.abs(a-b)<.001;
 if(key==='history240-shell-history240-box')return near(width,.6)&&near(depth,3)||
  near(width,8)&&near(depth,4)||near(width,2.4)&&near(depth,.64);
 if(key==='history240-shell-box')return near(width,.29)&&near(depth,3)||near(width,28.5)&&near(depth,4.3);
 return key==='history240-shell-history240-road-connector';
}
// Identify actual load-bearing instances before transforming their vertices.
// Negative owner ranges describe the garden water masking the lawn beneath it.
function courtyardPart(key,owner,rows,i){
 if(owner===138&&(key.startsWith('wusi-hall-')||key==='043-east-seating-box'||key==='043-terrace-front-wall-box'))return Y.WusiRunningHall.courtPart(key,rows,i);
 if(owner===854&&Y.ChangchunDiningWest.wall(key))return 'wall';
 if(owner===847)return Y.ZhibeiziWestFrontage.contactRole(key);
 if(owner===15&&key.startsWith('s15-west-north-'))return Y.ScienceOneWestFront.part(key);
 if(key.startsWith('s15-west-'))return scienceOneWest.part(key,owner);
 if(owner===106&&key.startsWith('sackler-entry162-')){
  if(key.endsWith('-stair'))return 'solid';
  if(key.endsWith('-road-apron'))return 'apron';
  if(/^sackler-entry162-(?:stone|wood|jamb-wall|outer-glass|inner-(?:frame|glass))$/.test(key))return 'wall';
 }
 if(owner===345){
  if(key==='langrun345-entry-step')return 'solid';
  const ground=T.objectHeight(owner,rows[i+12],rows[i+14]);
  if(key==='langrun345-gallery-slab')return rows[i+13]-ground<1?'solid':null;
  if(key==='langrun345-column'||key==='langrun345-stair-side')return 'wall';
  if(rows[i+13]-ground<3.3&&/^langrun345-(?:jamb|glass|panel-frame|stone-skirt|(?:fixed-sidelight|door-leaf)-(?:stile|wood-skirt))$/.test(key))return 'wall';
 }
 if(owner===374&&key==='box'&&rows[i+20]===10){
  // Only the three stone porch treads. The broader building plinths and
  // interior are not visitor floors.
  const depth=Math.hypot(rows[i+8],rows[i+10]),step=Math.round(depth/.34);
  if(step>=1&&step<=3&&Math.abs(depth-step*.34)<.001&&
     Math.abs(Math.hypot(rows[i],rows[i+2])-3.30)<.001&&
     Math.abs(rows[i+5]-(4-step)*.5370985/3)<.001)return 'solid';
 }
 if(owner===1120&&key==='box')return 'wall';
 if(owner===125){
  const east=Y.ShaoyuanEastPortico.collision(key);if(east)return east;
  if(key==='shaoyuan125-entry164-floor'||key==='shaoyuan125-entry164-north-ramp'||
     key==='box'&&Y.ShaoyuanPortico.tread(rows,i)>=0)return 'solid';
  if(key==='shaoyuan7-125-fretwork'||/^shaoyuan125-entry164-(?:stone-screen|screen-grille|door-frame|glass|return|pulls)$/.test(key))return 'wall';
  if(Y.ShaoyuanEastPortico.isPier(key,rows,i))return 'wall';
  if(key==='box'&&rows[i+20]===24&&Math.abs(rows[i+5]-4.6)<.001&&
     Math.abs(Math.hypot(rows[i],rows[i+2])-.58)<.001)return 'wall';
 }
 if(owner===45){
  if(key==='centennial-porch-paving')return 'sheet';
  if(/^hall45-(?:doors149|side-doors150)-(?:glass|frames)$/.test(key))return 'wall';
  if(key==='hall45-entry-box'){
   const width=Math.hypot(rows[i],rows[i+2])/((52-.15)/73),mat=rows[i+20];
   if(mat===10&&Math.abs(width-69)<.02&&rows[i+5]<.70)return 'solid';
   if(((mat===10||mat===62)&&(Math.abs(width-.84)<.01||Math.abs(width-.44)<.01)&&rows[i+5]>10)||(mat===5&&Math.abs(width-67)<.02))return 'wall';
  }
 }
 if(owner===92&&key.startsWith('teaching-court-')){
  if(key==='teaching-court-bed-soil-upper')return 'apron';
  if(key==='teaching-court-deck'||key==='teaching-court-bridge'||key==='teaching-court-timber-terrace')return 'sheet';
  if(key==='teaching-court-stairs'||key==='teaching-court-steel-stair'||key==='teaching-court-bridge-fascia')return 'solid';
  if(/^teaching-court-(?:retaining|coping|rails|basement|raised-beds|gallery-piers|stair-guard|tree-deck-wood|planter-slats|timber-edges)$/.test(key))return 'wall';
 }
 if(owner===195){
  if(key==='new-sun-court-north-well-foliage')return null;
  if(key==='new-sun-court-south-tread-joints'||/^new-sun-court-north-(?:floor|well-surface|tread-joints|drain-metal|drain-bed)$/.test(key))return 'solid';
  if(key.startsWith('new-sun-court-'))return key.endsWith('-thresholds')||key.startsWith('new-sun-court-paving')?'sheet':'wall';
  if(key==='studentcenter46-sunken-court-floor')return 'sheet';
  if(/^new-sun-portal-(?:jamb|lower-glass|lower-frame|bay-brick|gallery-stone)$/.test(key))return 'wall';
  if(key.startsWith('new-sun-bridge-paving-'))return 'sheet';
  if(key==='studentcenter46-stair-bridge-box')return 'solid';
  if(/^new-sun-(?:main|inner)-/.test(key))return key.endsWith('-sides')?'wall':'solid';
  if(/^studentcenter195-side-stairs-(?:north|south)-box$/.test(key))return rows[i+20]===24?'solid':'wall';
  if(key==='studentcenter195-side-stairs-boundary-box')return Math.abs(Math.hypot(rows[i+8],rows[i+10])-12.8)<.001&&rows[i+5]<.2?'solid':'wall';
  if(/^studentcenter(?:195-(?:side-stairs|rails145|profile146|endcaps181|main-door-bottom)|46-(?:court-stone-walls|east-basement|east-front-(?:masonry|lower)|main-door))/.test(key))return 'wall';
 }
 if(owner===286){
  if(key==='080-garden-pool')return 'water';
  if(['080-court-floor','080-garden-path'].includes(key))return 'sheet';
  if(key==='080-court-retaining-wall'||key==='080-garden-stairs-box'||key==='080-garden-pool-edge')return 'solid';
  if(key==='080-garden-stones-sphereSmooth'||key==='080-garden-trees-cyl7_0.58')return 'wall';
 }
 if(owner===19){
  if(['008-court-grass-floor','008-undercroft-floor','008-court-curved-path'].includes(key))return 'sheet';
  if(/^008-court-(?:west|central)-/.test(key))return 'wall';
  if(key==='box'&&rows[i+20]===6){
   const y=rows[i+13]-T.objectHeight(owner,rows[i+12],rows[i+14]);
   if(y>=-3.72&&y<=-3.60)return 'solid';
  }
 }
 return null;
}
// Finished tops of the stripes, hard courts and climbing mats share the cube
// bucket with nets, lamps and equipment. Only the broad slabs carry a walker.
const playingSurfaces=new Map([[49,.2375],[50,.227],[177,.29],[198,.227],[288,.227],[289,.227],[768,.26]]);
function isCourtSlab(rows,i){
 const owner=rows[i+21],top=playingSurfaces.get(owner);
 return top!==undefined&&Math.hypot(rows[i],rows[i+2])>4&&Math.hypot(rows[i+8],rows[i+10])>4&&
  Math.abs(rows[i+13]+rows[i+5]*.5-T.objectHeight(owner,rows[i+12],rows[i+14])-top)<.002;
}
// The low shoulder on the landward side of the stone fish can sit below the
// modelled lake level without being covered by its finite water surface.
function fishLakeProjection(){
 const bucket=manifest.buckets.find(b=>b.key==='water-252'),rows=view(bucket.data),v=sourceMesh(bucket.mesh).v,faces=[];
 for(let m=0;m<rows.length;m+=28){
  const matrix=rows.subarray(m,m+16);
  for(let i=0;i<v.length;i+=24){
   const ring=[0,8,16].map(k=>{const p=Y.M.apply(matrix,[v[i+k],v[i+k+1],v[i+k+2],1]);return [p[0],p[2]];});
   const [a,b,c]=ring,det=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
   if(Math.abs(det)<1e-8)continue;
   if(det<0)ring.reverse();
   faces.push({ring,x0:Math.min(a[0],b[0],c[0]),x1:Math.max(a[0],b[0],c[0]),z0:Math.min(a[1],b[1],c[1]),z1:Math.max(a[1],b[1],c[1])});
  }
 }
 return faces;
}
let fishLakeFaces;
function collectDryBank(triangle,level){
 const dry=[],low=[];let a=triangle[triangle.length-1];
 for(const b of triangle){
  if((a[1]>level)!==(b[1]>level)){
   const t=(level-a[1])/(b[1]-a[1]),edge=a.map((n,k)=>n+t*(b[k]-n));
   dry.push(edge);low.push(edge);
  }
  (b[1]>level?dry:low).push(b);a=b;
 }
 for(let i=2;i<dry.length;i++)walkways.crossings.push(...[dry[0],dry[i-1],dry[i]].map(v=>walkVertex(walkways,v)));
 if(low.length<3)return;
 // The existing dry crossing stays the sole water exception. Register the
 // rest as ordinary paving only where the rendered water triangles are absent.
 const xs=low.map(p=>p[0]),zs=low.map(p=>p[2]),x0=Math.min(...xs),x1=Math.max(...xs),z0=Math.min(...zs),z1=Math.max(...zs);
 fishLakeFaces??=fishLakeProjection();
 const rings=fishLakeFaces.filter(f=>f.x1>=x0&&f.x0<=x1&&f.z1>=z0&&f.z0<=z1).map(f=>f.ring);
 for(let j=2;j<low.length;j++){
  const tri=[low[0],low[j-1],low[j]];
  if(!rings.length){walkways.paving.push(...tri.map(p=>walkVertex(walkways,p)));continue;}
  const v=new Float32Array(tri.flatMap(([x,y,z])=>[x,y,z,0,1,0,0,0]));
  const land=T.cutFootprint(v,{bounds:[x0,z0,x1,z1],cutPolygons:rings});
  for(let k=0;k<land.length;k+=8)walkways.paving.push(walkVertex(walkways,land.subarray(k,k+3)));
 }
}
// Register the existing eastern apron, stone treads and upper landing. The
// entrance occupies only a small part of the library's mapped building ring.
function collectLibraryEntry(key,geometry,rows){
 const stone=key==='v30-box',apron=key==='library57-entry-apron'||key==='v30-clipped-1-library-east-#b9b7a9|26|0';
 const ground=key==='footpaths-pond-ground-cut-6'||key==='campus-land-pond-ground-cut-2';
 if(!stone&&!apron&&!ground)return;
 const [x0,z0,x1,z1]=Y.LibraryEastEntry.bounds,planes=[[0,x0,1],[0,x1,-1],[2,z0,1],[2,z1,-1]];
 const owner=Y.LibraryEastEntry.walkArea.pickId;
 if(!walkways.courts.has(owner))walkways.courts.set(owner,[]);
 const faces=walkways.courts.get(owner);
 for(let i=0;i<rows.length;i+=28){
  if(!ground&&rows[i+21]!==owner)continue;
  const matrix=rows.subarray(i,i+16);
  if(stone){
   const base=T.objectHeight(owner,matrix[12],matrix[14]);
   if(Math.abs(matrix[13]-matrix[5]/2-base)>.002||matrix[5]>.451)continue;
  }
  const v=geometry().v;
  for(let k=0;k<v.length;k+=24){
   // The two world-space surface buckets have identity plan transforms.
   if(ground&&(Math.max(v[k],v[k+8],v[k+16])<x0||Math.min(v[k],v[k+8],v[k+16])>x1||
    Math.max(v[k+2],v[k+10],v[k+18])<z0||Math.min(v[k+2],v[k+10],v[k+18])>z1))continue;
   let poly=[0,8,16].map(n=>Y.M.apply(matrix,[v[k+n],v[k+n+1],v[k+n+2],1]).slice(0,3));
   const normal=Y.M.cross(Y.M.sub(poly[1],poly[0]),Y.M.sub(poly[2],poly[0]));
   if(normal[1]<=.8*Math.hypot(...normal))continue;
   for(const [axis,limit,side] of planes){
    const next=[];let a=poly[poly.length-1];
    for(const b of poly){
     const da=(a[axis]-limit)*side,db=(b[axis]-limit)*side;
     if((da<0)!==(db<0))next.push(Y.M.lerp(a,b,da/(da-db)));
     if(db>=0)next.push(b);
     a=b;
    }
    poly=next;if(poly.length<3)break;
   }
   for(let j=2;j<poly.length;j++)faces.push(...[poly[0],poly[j-1],poly[j]].map(p=>walkVertex(walkways,p)));
  }
 }
}
// Select the finished footpath triangles after the pond cuts and TIN warp.
// The two fitted paths and their two adjoining ways share these graph sources.
const fittedPaths=new Map(Y.Water392Road316.source);
// The two mapped approaches abut the ends of the existing Xiaoping slab.
// Capture their drawn paving without admitting either approach over water.
fittedPaths.set(281,'way/876428133');fittedPaths.set(297,'way/970687415');
// The two-metre museum footway meets the truncation of the actual stone apron.
fittedPaths.set(330,'way/1009051991');
// The mapped footway overlaps the low end of the ancient books library ramp.
fittedPaths.set(688,'way/1165051997');
// The last metres of the Yingjie approach taper flush with the forecourt.
fittedPaths.set(755,'way/1192032426');
// The east court paving meets the first stone riser of Huang Ting Fang.
fittedPaths.set(587,'way/1159305375');
// The short north footway meets the sidewalk around Yannan’s side entrance.
fittedPaths.set(723,'way/1192032389');
const fittedPathSources=[...fittedPaths.values(),Y.ShaoyuanRestaurantApproach.source];
const fittedPathBoxes=[];
for(const [id,source] of fittedPaths){
 const edges=manifest.campus.network.edges.filter(e=>e.source===source);
 if(!edges.length)throw Error('Missing fitted path in the prepared network: '+source);
 const half=Y.CAMPUS.features.find(f=>f.properties.pickId===id).properties.width/2;
 for(const {points} of edges)for(let i=1;i<points.length;i++){
  const [a,b]=[points[i-1],points[i]];
  fittedPathBoxes.push([Math.min(a[0],b[0])-half,Math.min(a[1],b[1])-half,
                        Math.max(a[0],b[0])+half,Math.max(a[1],b[1])+half]);
 }
}
const restaurant=Y.ShaoyuanRestaurantApproach.way.properties;
fittedPathBoxes.push(restaurant.modelPlanBounds.map((n,i)=>n+(i<2?-1:1)*restaurant.width/2));
const pathBounds=[Math.min(...fittedPathBoxes.map(b=>b[0])),Math.min(...fittedPathBoxes.map(b=>b[1])),
                  Math.max(...fittedPathBoxes.map(b=>b[2])),Math.max(...fittedPathBoxes.map(b=>b[3]))];
// Asphalt and the sloped stone overlap at the two ends of Alumni Bridge.
// Keep the asphalt as ordinary paving so shoes follow the upper surface
// at each joint. Only the existing stone deck admits a walker over water.
const alumniRoad=Y.CAMPUS.features.find(f=>f.properties.id==='way/835960151');
const alumniLandings=alumniRoad.geometry.coordinates.map(([x,z])=>{
 const half=alumniRoad.properties.width/2;
 return [x-half,z-half,x+half,z+half];
});
// The dry banks overlap ordinary paving at the landward ends of the ten
// Weiming ramps. Register the visible road triangles as paving so the lower
// earth cannot take precedence under them. They do not admit water crossings.
const weimingRampToes=[];
for(const plans of Y.WeimingBridges310.approaches.values())for(const p of plans){
 const t=p.end/p.L,x=p.a[0]+(p.b[0]-p.a[0])*t,z=p.a[1]+(p.b[1]-p.a[1])*t;
 const half=p.f.properties.width/2+.65;
 weimingRampToes.push([x-half,z-half,x+half,z+half]);
}
const weixiuBridgeSurface=require('./weixiu-bridge-surfaces.cjs')(Y);
const eastGateCentre=Y.CAMPUS.features.find(f=>f.properties.pickId===764).properties.centre;
const cervantesCentre=Y.CAMPUS.features.find(f=>f.properties.pickId===1112).properties.centre;
// The sculpted figures, gate posts and separate relief plaques share some
// primitive buckets. Only the concentric limestone courses support these statues.
function sculpturePlinthBox(rows,i,owner){
 if(rows[i+20]!==10)return false;
 const x=rows[i+12],z=rows[i+14];
 if(owner===1112)return Math.abs(x-cervantesCentre[0])<.005&&Math.abs(z-cervantesCentre[1])<.005;
 return owner===764&&Math.abs(x-eastGateCentre[0]-2)<.005&&Math.abs(Math.abs(z-eastGateCentre[1])-12.1)<.005;
}
function entranceCourt(owner,tri){
 if(!walkways.courts.has(owner))walkways.courts.set(owner,[]);
 walkways.courts.get(owner).push(...tri.map(p=>walkVertex(walkways,p)));
}
function entranceWall(regions,owner,tri){
 const region=obstacleRegion(owner,undefined,undefined,32,regions);
 region.paving.push(...tri.map(p=>walkVertex(region,p)));
}
const existingEntranceWall=entranceWall.bind(null,wallRegions),porchWall=entranceWall.bind(null,porchWalls);
const redLakeWall=entranceWall.bind(null,redLakeWalls);
function entrancePaving(tri){walkways.paving.push(...tri.map(p=>walkVertex(walkways,p)));}
function collectWalkways(key,geometry,rows){
 Y.NongyuanNorthArrival?.collectPaving(key,geometry,rows,Y,entranceCourt,entrancePaving);
 fangWestWalk.collect(key,geometry,rows,entranceCourt,porchWall);
 mengWestWalk.collect(key,geometry,rows,entranceCourt,porchWall);
 humanitiesWalk.collect(key,geometry,rows,entranceCourt,porchWall);
 academicYardWalk.collect(key,geometry,rows,entranceCourt,porchWall);
 if(scienceTwoEast.collect(key,geometry,rows,entranceCourt,porchWall)||huangEastWalk.collect(key,geometry,rows,entranceCourt,porchWall))return;
 const erfenStart=key==='weiming310-approach-103-8'?walkways.crossings.length:null;
 collectLibraryEntry(key,geometry,rows);
 westGatePassage.collect(key,geometry,rows,Y,entrancePaving);
 pavilionFloorWalk.collect(key,geometry,rows,Y,existingEntranceWall,entrancePaving);
 Y.LiushuiSouthGround?.collect(key,geometry,rows,Y,entranceCourt,porchWall,entrancePaving);
 if(Y.ChangchunFootbridge.isSolid(key)){
  Y.ChangchunFootbridge.collectWalls(geometry(),rows,tri=>{
   const region=obstacleRegion(42,tri[0][0],tri[0][2],32,porchWalls);
   region.paving.push(...tri.map(p=>walkVertex(region,p)));
  });
  return;
 }
 Y.HonghuWestRail.collect(key,geometry,rows,Y,entranceCourt,redLakeWall);
 for(const entrance of [diningEntries,diningWestWalk,diningNorthWalk,nongyuanDiningWalk,yannanHouseSteps,beigongForecourt,westGateLionWalls,teachingOneWalk,teachingTwoWestWalk,teachingEntrancesWalk,teachingWestWalk,geologyWalk,shaoyuanRestaurantWalk,campusFrontSteps,marketStair,Y.BeigongNorthRail,beigongEntry,firstGymEntry,zhihuaWest,yingjieEntrance,Y.JianEastGround,Y.HerenEastEntry,Y.ShaoyuanFourLobby])entrance.collect(key,geometry,rows,Y,entranceCourt,existingEntranceWall,entrancePaving);
 for(const collect of [Y.JiayuanNorthTerrace.collect,Y.JiayuanStreetTrees.collect,Y.LinhuCourt.collectLanding,yannanHouseSteps.collectGardenEntries,Y.UnionNorthFront.collect,Y.UnionEastEntry.collect,historicPorch.collect,teachingPorch.collect,southEntries.collect,campusFrontSteps.collectCourtyardEntries])
  collect(key,geometry,rows,Y,entranceCourt,porchWall,entrancePaving);
 const diningSouth=diningSouthWalk.owners.has(key);
 const xueyiSouth=key==='053-face-2-053-south-glazed-portal-box';
 const qiuKey=Y.QiuNorthSteps.handles(key)||key==='qiu-north-return'||key.startsWith('qiu-west-ramp-');
 const fourGate=Y.JingyuanFourGate.collisionPart(key);
 const jingyuanEntry=fourGate||Y.JingyuanThreeEntry.handles(key),biologyEntry=Y.OldBiologyEntry.handles(key);
 const bridge=T.deckTop(key)&&(!key.startsWith('site-walk-')||key===Y.KangqiaoChannel?.deckKey);
 const honghuSteps=key==='honghu-south-stone-treads';
 const slab=honghuSteps||key.startsWith('landscape42-stone-slab-');
 const dryBank=key==='west-fish-bank-earth'||key==='site-verge-west-fish-soil';
 const islandOutcrop=key.startsWith('site-island-outcrop-');
 const zhihua=Y.ZhihuaEastCourt.handles(key);
 const yardFloor=Y.AcademicYardBoundaries.isWalkSurface(key)||Y.WusiFieldEntry.handles(key)&&
  ['wusi-field-entry-asphalt','wusi-field-entry-threshold','wusi-field-entry-apron','wusi-field-entry-service-paving'].includes(key);
 const paving=key===Y.LinhuCourt.oldCourtKey||yardFloor||zhihua||key!=='site-walk-willow-rock'&&(key===Y.MinghePond?.bankKey||key==='poem-stele-paving'||key==='poem-stele-steps'||key.startsWith('heritage31-stone-paving307-')||/^site-(?:walk|steps)-/.test(key)||key==='site-flat-bridge-banks'||key==='site-verge-island-soil'||islandOutcrop||/^(?:west-fish-bank-(?:earth|ledges|cobbles)|site-verge-west-fish-(?:soil|stones))$/.test(key));
 const path=/^(?:roads-pond|footpaths-pond|road-plazas)/.test(key);
 const field=/^sport-(?:49|50|177|198|248|287|288|289|488|759|768)$/.test(key)||key==='track40-infield'||key==='sports36-apron';
 const museum=/^history240-shell-(?:box|cyl8_1|cyl24_1|history240-(?:box|upper-box|stair-parapet|coping|road-connector))$/.test(key);
 const statuePlinth=key==='office105-qilin-plinth'||key==='cai1104-polished-black-plinth'||key==='cai1104-marble-pedestal';
 const monument=statuePlinth||key==='kaiyuan-xiezhi-plinth'||key==='honghu-marker-stone'||key==='martyrs33-front'||key==='martyrs33-rear'||key==='snow1105-hewn-base'||/^poem-stele-(?:plinth|slab|ironwork|step-stones)$/.test(key)||/^sackler-sundial-(?:garden|stele|disk)$/.test(key)||key==='alumni-spring-skirt'||key==='heritage31-inscription-rock307'||key==='site-walk-shaoyuan-bed-stone';
 const southGardenFixtures=/^yannan838-south-guide-(?:post-blue|return-brick|red|charcoal)$/.test(key);
 const islandLamp=key==='island-entry-lamp-frame';
 const shorePost=key==='west-shore-low-posts'||islandLamp;
 const furniture=shorePost||southGardenFixtures||key==='jiayuan181-leaf-divider-side'||key==='site-verge-jiayuan181-divider-edge'||/^(?:new-sun-(?:stele-stone|entrance-bollards)|centennial-(?:planter-(?:base|stone|back)|return-stone|octagonal-stone))$/.test(key);
 const lucePart=Y.LuceCourt.plinthKeys.get(key);
 const northTerraceCap=key==='pavilion-north-terrace-cap';
 const pavilionDeck=key==='wusi248-flag-cap'||northTerraceCap||key==='ciji-steps'||key==='site-temple-court'||key==='bell-plinth-deck'||lucePart==='deck'||key==='luce-court-steps';
 const gardenWall=key==='alumnibridge1131-stone-parapet'||key==='site-verge-kang741-parapet'||key==='site-verge-li1111-iron'||key==='yannan319-mortar'||key==='yannan319-cap';
 const gardenSeat=key.startsWith('site-walk-yannan-seat-');
 const boatWall=key==='047-cap'||key==='047-rim';
 const westGate=key==='jingyuan170-gate-box'||key==='jingyuan170-gate-plain-door';
 const linhuStep=key===Y.LinhuCourt.stepKey,linhuBasin=key===Y.LinhuCourt.basinKey;
 const langrunWall=key.startsWith('langrun-bank-stone-')||/^langrun-crossing-(?:527|710)-rails$/.test(key)||key===Y.LangrunGarden.railKey||key==='langrun-name-rock'||key.startsWith('langrun-shoulder-ledge-');
 // The Stone Boat willow and the pair at Ciji Gate border walkable shore.
 const willowTrunk=/^site-willow-[345]-wood$/.test(key);
 const honghuWood=key==='honghu-woodland-stems';
 const gardenTree=key.startsWith('tree46-')&&key.endsWith('-wood')||key==='qiu-visitor-lawn-low-forks';
 const officeTrunk=key==='cyl10_0.45';
 const linhuFurniture=/^linhu-garden-(?:sign-frame|enamel|verge-panel|lanterns|lantern-glass)$/.test(key);
 const pavilionWalls=Y.YannanFlowerSteles?.barriers.has(key)||key==='wusi248-flag-sides'||key==='wusi248-flag-metal'||linhuFurniture||Y.HaiyantangDisplay?.wall(key)||key==='pavilion-north-retaining-wall'||honghuWood||key==='site-verge-kang741-parapet'||Y.QiuNorthPlaza?.canopyWall?.(key)||gardenTree||officeTrunk||willowTrunk||key.startsWith('ciji-bench-')||key.startsWith('ciji-rail-')||key.startsWith('ciji-notice-')||langrunWall||lucePart==='wall'||key==='luce-court-gate'||key==='luce-court-bamboo'||/^bell-(?:plinth-(?:wall|coping)|seat-rails|guard-(?:rings|bars))$/.test(key);
 const pavilionPosts=key==='cyl16_1'||key==='cyl18_0.94';
 // The east forecourt's graded flagstones belong to ordinary outdoor paving.
 // The east lawn extension and flags share the outdoor surface index. Its vertical curb has no walkable top.
 const eastCourtGround=key==='site-walk-science2-east-flags'||key==='site-walk-science2-east-lawn';
 const sciencePorch=!eastCourtGround&&/^(?:science2-entry299-|science2-south-|site-walk-science2-)/.test(key);
 const philosophyPart=Y.PhilosophyPorch.collisionPart(key);
 const courtKey=key==='043-east-seating-box'||key==='043-terrace-front-wall-box'||key.startsWith('wusi-hall-')||Y.ChangchunDiningWest.wall(key)||key.startsWith('zhibeizi-west-')||key.startsWith('s15-west-')||sciencePorch||key.startsWith('sackler-entry162-')||key.startsWith('langrun345-')||/^(?:008-|080-(?:garden|court)|studentcenter|new-sun-(?:main|inner|portal|court|bridge-paving)-|teaching-court-|hall45-(?:entry-box|doors149-|side-doors150-)|centennial-porch-paving$|shaoyuan125-(?:entry164|south)-|shaoyuan7-125-fretwork$)/.test(key)||key==='box';
 if(!diningSouth&&!xueyiSouth&&!philosophyPart&&!qiuKey&&!jingyuanEntry&&!biologyEntry&&!bridge&&!slab&&!paving&&!path&&!field&&!museum&&!monument&&!furniture&&!courtKey&&!pavilionDeck&&!pavilionWalls&&!pavilionPosts&&!gardenWall&&!boatWall&&!linhuStep&&!linhuBasin&&!westGate)return;
 const hill=Y.Landscape42.hill;
 for(let i=0;i<rows.length;i+=28){
  const owner=rows[i+21];
  if(officeTrunk&&owner!==805420&&owner!==805421)continue;
  if(pavilionPosts&&owner!==1109||gardenTree&&!T.fittedPathTrunks.has(owner)&&!observedTrunks.has(owner))continue;
  if(philosophyPart&&owner!==294)continue;
  // The dining-hall canopy, piers and glazing share this box bucket. Only
  // its five broad tread slabs and matching deeper landing carry pedestrians.
  if(xueyiSouth){
   const width=Math.hypot(rows[i],rows[i+2]),depth=Math.hypot(rows[i+8],rows[i+10]);
   if(owner!==179||Math.abs(width-7.53)>.002||(Math.abs(depth-.34)>.002&&Math.abs(depth-1.79)>.002))continue;
  }
  const diningPart=diningSouth&&diningSouthWalk.part(key,rows,i);
  if(diningSouth&&!diningPart)continue;
  const entrance=diningPart||(xueyiSouth?'stair':null)||fourGate||philosophyPart|| (biologyEntry?Y.OldBiologyEntry.collisionPart(key,rows,i):jingyuanEntry?Y.JingyuanThreeEntry.collisionPart(key,rows,i):
   qiuKey&&(Y.QiuNorthSteps.collisionPart(key,rows,i)||Y.QiuWestRamp.collisionPart(key,rows,i)));
  if((jingyuanEntry||biologyEntry||qiuKey)&&!entrance)continue;
  const statueStone=key==='box'&&sculpturePlinthBox(rows,i,owner);
  const liBase=key==='box'&&owner===1111;
  const liUpright=liBase&&rows[i+13]>T.objectHeight(owner,rows[i+12],rows[i+14])+.6;
  const grave=key==='box'&&owner===1105,headstone=grave&&rows[i+5]>.30;
  // Sample the closed leaves, jambs, lower piers and both fitted stone treads
  // from the same published instances as the visible west gate.
  const gateHeight=westGate?rows[i+5]:0;
  if(westGate&&(owner!==170||rows[i+13]-gateHeight/2>T.objectHeight(owner,rows[i+12],rows[i+14])+2.5))continue;
  const gateTread=westGate&&((Math.abs(gateHeight-.16)<.001&&Math.abs(Math.hypot(rows[i],rows[i+2])-1.42)<.001)||
   (Math.abs(gateHeight-.32)<.001&&Math.abs(Math.hypot(rows[i],rows[i+2])-2.08)<.001));
  // The long load-bearing slab connects the narrow joints between the smaller
  // dressed stones. The other boxes of this owner are submerged pier work.
  const kind=courtKey&&(sciencePorch?Y.ScienceTwoSouthPorch.courtPart(key,owner):courtyardPart(key,owner,rows,i));
  if(sciencePorch&&!kind)continue;
  if(kind&&owner===15)scienceOneWest.record(walkways.scienceOneWest??={},key,rows.subarray(i,i+16));
  if(key.startsWith('sackler-entry162-')&&!kind)continue;
  if(owner===106&&key==='sackler-entry162-stair'){
   // Only the stone flight and its contiguous landing may open the mapped
   // envelope. Derive the corners from the emitted staircase, including its scale.
   const vertices=geometry().v,x=[],z=[];
   for(let j=0;j<vertices.length;j+=8){x.push(vertices[j]);z.push(vertices[j+2]);}
   const l=Math.min(...x),r=Math.max(...x),a=Math.min(...z),b=Math.max(...z),m=rows.subarray(i,i+16);
   const ring=[[l,a],[r,a],[r,b],[l,b],[l,a]].map(([x,z])=>{const p=Y.M.apply(m,[x,0,z,1]);return [p[0],p[2]];});
   walkways.sacklerPorch={pickId:106,ring};
  }
  if(kind==='solid'&&(owner===374||owner===345)){
   const depth=Math.hypot(rows[i+8],rows[i+10]);
   // Both entries use their drawn coordinates. At Wanzhong the wide terrace
   // and narrow flight form a T; unsupported ground beside it stays open.
   const area=owner===374?(depth>1?'southRange':null):key==='langrun345-gallery-slab'?'gallery':
    rows[i+5]<.20?'bottomStep':rows[i+5]>.48?'upperStep':null;
   if(area){
    const m=rows.subarray(i,i+16),rims=walkways.langrunRims??={};
    rims[area]=[[-.5,-.5],[-.5,.5],[.5,.5],[.5,-.5]].map(([x,z])=>{
     const p=Y.M.apply(m,[x,.5,z,1]);return [p[0],p[2]];
    });
   }
  }
  // The broad, low court slabs share the cube bucket with posts and basketball hoops.
  const courtSlab=key==='box'&&isCourtSlab(rows,i);
  if(courtKey&&!kind&&!courtSlab&&!grave&&!liBase&&!statueStone&&!(key==='box'&&owner===1110&&Math.hypot(rows[i+8],rows[i+10])>=7))continue;
  let target=bridge||owner===1110&&(slab||key==='box')?walkways.crossings:walkways.paving;
  if(kind&&kind!=='wall'&&kind!=='apron'){
   const id=kind==='water'?-owner:owner;
   if(!walkways.courts.has(id))walkways.courts.set(id,[]);
   target=walkways.courts.get(id);
  }
  const basin=linhuBasin||linhuStep&&Y.LinhuCourt.local(rows[i+12],rows[i+14])[1]>9;
  const tiledObstacle=gardenWall||gardenSeat;
  const floor=(!zhihua||!Y.ZhihuaEastCourt.isHedge(key))&&entrance!=='wall'&&!statueStone&&!liUpright&&!headstone&&(!westGate||gateTread)&&!basin&&!boatWall&&!tiledObstacle&&!monument&&!furniture&&!pavilionWalls&&!pavilionPosts&&(kind?kind!=='wall':!museum||museumSurface(key,rows,i));
  const solid=zhihua&&(Y.ZhihuaEastCourt.isSeat(key)||Y.ZhihuaEastCourt.isHedge(key))||northTerraceCap||!!entrance&&entrance!=='landing'||islandOutcrop||statueStone||liUpright||headstone||westGate||basin||boatWall||key==='site-steps-bell-entrance'||tiledObstacle||monument||furniture||pavilionWalls||pavilionPosts||kind==='solid'||kind==='wall'||museum&&!key.endsWith('road-connector');
  // Each rock has a walkable crown and steep sides beside the narrow island path.
  // The lamps belong to the island entry. Keep these small obstacle cells
  // separate from the earlier surveyed shore posts and their stable indices.
  const wallSet=islandLamp?islandLampWalls:key.startsWith('site-island-outcrop-entry-')?islandEntryWalls:wallRegions;
  const localWalls=islandOutcrop||shorePost?obstacleRegion(islandLamp?849:owner,rows[i+12],rows[i+14],4,wallSet):solid&&!tiledObstacle?obstacleRegion(owner):null;
  const maxY=kind?T.objectHeight(owner,rows[i+12],rows[i+14])+(owner===286?.6:owner===138?5.2:4.3):Infinity;
  // Fixed model water plane at 0.50 m plus a dry margin of 3.5 cm.
  const bankLevel=dryBank ? .535+T.objectHeight(252,rows[i+12],rows[i+14]) : 0;
  const mainStair=entrance==='stair'&&owner===40&&Y.QiuNorthSteps.collisionPart(key,rows,i)==='stair';
  const v=geometry().v,matrix=rows.subarray(i,i+16);
  if(owner===195&&/^studentcenter195-side-stairs-(?:north|south)-box$/.test(key)&&floor){
   // Walking only. The visual stream keeps all stone joints and bevels.
   for(const quad of Y.NewSunNorthCourt.treadBeds(key.includes('-south-'))){
    const [a,b,c,d]=quad.map(v=>walkVertex(walkways,Y.M.apply(matrix,[...v,1])));
    target.push(a,b,c,a,c,d);
   }
  }
  for(let k=0;k<v.length;k+=24){
   // The opaque lower crown is the shrub's rooted body. Cut-out sprays
   // and upper shoots have no solid wall across the gaps between leaves.
   if(zhihua&&Y.ZhihuaEastCourt.isHedge(key)&&v[k+7]!==-2)continue;
   // The walking capsule can touch the rooted trunk, well below the crown.
   // Keep actual roots and lower stem at visitor height, below the canopy.
   if(gardenTree&&Math.min(v[k+1],v[k+9],v[k+17])*matrix[5]>2.5)continue;
   // Emit boot, bevel and shaft faces only. The suspended head is above walkers.
   if(islandLamp&&Math.min(v[k+1],v[k+9],v[k+17])>.24)continue;
   if(willowTrunk&&(Math.min(v[k+1],v[k+9],v[k+17])>.225||
      [k,k+8,k+16].every(i=>v[i]*v[i]+v[i+2]*v[i+2]>.01)))continue;
   // Ordinary ribbons elsewhere share the planar campus TIN. At these two
   // older, locally sculpted sites they follow an independently tessellated relief.
   const weixiu=key.startsWith('roads-pond')&&weixiuBridgeSurface(v,k);
   if(path&&!weixiu){
    const overlaps=(x0,z0,x1,z1)=>Math.max(v[k],v[k+8],v[k+16])>=x0&&Math.min(v[k],v[k+8],v[k+16])<=x1&&
     Math.max(v[k+2],v[k+10],v[k+18])>=z0&&Math.min(v[k+2],v[k+10],v[k+18])<=z1;
    if(!(key.startsWith('roads-pond')&&alumniLandings.some(box=>overlaps(...box)))&&
       !(key==='footpaths-pond-ground-cut-6'&&weimingRampToes.some(box=>overlaps(...box)))&&
       !(key===Y.YiyuanEntrance.roadKey&&overlaps(...Y.YiyuanEntrance.bounds))&&
       !(key==='footpaths-pond-ground-cut-6'&&(overlaps(...Y.HumanitiesCourt.bounds)||overlaps(...Y.MengWestEntrance.apronBounds)))&&
       !overlaps(-101,-205,-7,-115)&&!overlaps(hill[0]-19,hill[1]-19,hill[0]+19,hill[1]+19)&&
       !(key.startsWith('footpaths-pond')&&overlaps(...pathBounds)&&fittedPathBoxes.some(b=>overlaps(...b))))continue;
   }
   const p=[0,8,16].map(n=>Y.M.apply(matrix,[...v.subarray(k+n,k+n+3),1]));
   // Only the low, rooted runs impede the body. Keep their actual triangles;
   // foliage and the higher limbs arching towards the stone stay permeable.
   if(honghuWood&&p.every(([x,y,z])=>y>T.ground(x,z)+.76))continue;
   const normal=Y.M.cross(Y.M.sub(p[1],p[0]),Y.M.sub(p[2],p[0]));
   if(kind&&p.every(pt=>pt[1]>maxY))continue;
   // Only the upper mortar bed bridges the narrow deck joints.
   if(key==='047-joints'&&(v[k+1]<1.28||normal[1]<.95*Math.hypot(...normal)))continue;
   if(floor&&(kind==='sheet'||kind==='water'?Math.abs(normal[1]):normal[1])>.25*Math.hypot(...normal)){
    if(mainStair)qiuNorthTreads.push(p);
    // The podium crosses the running-hall portal. Its top carries an outdoor
    // visitor both inside and outside the separately indexed tunnel plan.
    if(key==='043-terrace-front-wall-box'&&kind==='solid')walkways.paving.push(...p.map(pt=>walkVertex(walkways,pt)));
    if(dryBank)collectDryBank(p,bankLevel);
    else (weixiu?walkways.crossings:target).push(...p.map(pt=>walkVertex(walkways,pt)));
   }
   // The north coping carries feet on its top only. Its exposed sides and
   // the masonry below stop the body; they do not form a stair on the bank.
   // The low stair risers can be stepped over. Only the adjacent retaining
   // face reaches the body, and shares the surveyed entrance wall index.
   if((key==='site-walk-union-north-bank-ramp-masonry'||key==='site-walk-union-north-bank-stone'&&
       Math.max(...p.map(v=>v[1]))-Math.min(...p.map(v=>v[1]))>.26)&&
      Math.abs(normal[1])<.01*Math.hypot(...normal))porchWall(owner,p);
   if(solid&&(!(northTerraceCap||shorePost)||Math.abs(normal[1])<=(islandLamp?.5:.25)*Math.hypot(...normal))){
    const walls=localWalls||obstacleRegion(owner,p[0][0],p[0][2]);
    walls.paving.push(...p.map(pt=>walkVertex(walls,pt)));
   }
  }
 }
 // The Ciji shore route meets this specific apron on the east side of Erfen
 // Bridge. Preserve the identity of its final, transformed walking faces.
 if(erfenStart!==null)walkways.erfenEastApron=walkways.crossings.slice(erfenStart);
}
function buildingPorches(walkways){
 const {southRange,gallery,upperStep,bottomStep}=walkways.langrunRims||{},porches=walkways.sacklerPorch?[walkways.sacklerPorch]:[];
 const science=walkways.scienceOneWest&&scienceOneWest.area(walkways.scienceOneWest);
 if(Y.LiushuiSouthGround)porches.push(Y.LiushuiSouthGround.porch);
 if(science)porches.push(science);
 porches.push(...scienceTwoEast.areas(),...huangEastWalk.areas(),...academicYardWalk.areas(),...humanitiesWalk.areas(),...fangWestWalk.areas(),...mengWestWalk.areas());
 if(southRange)porches.push({pickId:374,ring:[...southRange,southRange[0]]});
 if(gallery&&upperStep&&bottomStep){
  const [a,b,c,d]=gallery;
  porches.push({pickId:345,ring:[a,b,upperStep[0],bottomStep[1],bottomStep[2],upperStep[3],c,d,a]});
 }
 return porches.concat(Y.JiayuanNorthTerrace.area,Y.LinhuCourt.landing,Y.UnionNorthFront.area,Y.UnionEastEntry.area,Y.YingjieEntranceFront.walkArea,Y.ScienceOneWestFront.walkArea,Y.JianEastGround.walkArea(),diningEntries.areas(),diningWestWalk.areas(),yannanHouseSteps.areas(),beigongForecourt.areas(),teachingOneWalk.areas(),teachingTwoWestWalk.areas(),teachingEntrancesWalk.areas(),teachingWestWalk.areas(),geologyWalk.areas(),campusFrontSteps.areas(),beigongEntry.areas(),firstGymEntry.areas(),historicPorch.areas(),teachingPorch.areas(),southEntries.areas());
}
let diningAsphalt;
let fitted=0,rowsMoved=0,groundVertices=0;const replacements=new Map();
// Adjacent eave columns can use the same authored mesh as the main roof.
const tileColumns=new Map(),sharedColumns=Y.RoofCourses.sharedColumnKeys(new Map(manifest.buckets.map(b=>[b.key,b])));
const sampleSculptedGround=require('./sculpted-ground-contact.cjs'),sculpted=[];
const rootSupport=require('./tree-root-support.cjs')(),rootBuckets=[],willowNormals={};
const footings=require('./ground-footings.cjs')(rootSupport.probe,Y.ShaoyuanPortico.tread),footingBuckets=[];
const outlineIndex=manifest.buckets.findIndex(b=>b.key==='unverified37-footprint');
const outlineBucket=manifest.buckets[outlineIndex],outlineRow=view(outlineBucket.data);
const outline=require('./footprint-contact.cjs').create(sourceMesh(outlineBucket.mesh),outlineRow);
let outlineDelta;
for(const b of manifest.buckets){
 footings.register(b.key,view(b.data),()=>sourceMesh(b.mesh));
 if(B.keyForm(b.key)?.part!=='wood')continue;
 const rows=view(b.data);
 if(B.metricBark(b.key,rows)){
  const g=sourceMesh(b.mesh),rings=B.rootRings(g);
  const other=(b.key.startsWith('tree46-')||b.key.startsWith('site-willow-'))&&b.lods?.length===2?
   b.lods.map((id,k)=>B.rootRings(sourceMesh(id),k+1)):null;
  rootSupport.register(rows,rings,T.objectHeight,B.collarCorners(g,rings),other);
 }
}
const approachBucket=manifest.buckets.find(b=>b.key==='roads-pond-junction-approaches');
const streetApproaches=approachBucket&&sourceMesh(approachBucket.mesh);
const pathBucket=manifest.buckets.find(b=>b.key===diningPavement.sourceKey);
const gradedPath=T.warp(pathBucket.key,sourceMesh(pathBucket.mesh),streetApproaches);
const pathFinishes=diningPavement.partition(gradedPath,manifest.campus.network);
for(let i=0;i<manifest.buckets.length;i++){
 const b=manifest.buckets[i],d=view(b.data),sp=view(b.spatial),delta={key:b.key};
 const originalGeom={v:view(manifest.meshes[b.mesh].buffer)},surface=T.isSurface(b.key);
 const tree=B.keyForm(b.key);let geom=originalGeom,unsplitWalkway;
 if(T.usesMetricCorners(b.key,d)){
  const original=sourceMesh(b.mesh);
  geom=T.metricDrawMesh(original,b.key);
  const previousMeshCount=added.length;delta.mesh=addMesh(geom);
  if(delta.mesh!==b.mesh){
   const authored=manifest.meshes[b.mesh];
   const graded=b.key==='island42-relief'&&!!terrain.islandGrade||b.key===Y.HonghuFloor.hillKey;
   delta.authoredUV=authoredGroundUV(original,geom,authored,graded);
   if(!graded&&added.length>previousMeshCount)added[previousMeshCount].ranges=authored.ranges;
  }
 }
 if(surface||(tree&&tree.part==='wood')){
  const bark=B.metricBark(b.key,d);
  const make=(index,level)=>{const reuse=b.key+'/'+index+'/'+level;if(replacements.has(reuse))return replacements.get(reuse);
   const src=sourceMesh(index),authored=(b===pathBucket&&!level)?gradedPath:
    surface?T.warp(b.key,src,streetApproaches):B.wood(b.key,src,level);
   if(bark&&level&&b.key.startsWith('site-willow-')){
    const words=new Uint32Array(src.v.buffer,src.v.byteOffset,src.v.length),sparse=[];
    for(let i=0;i<words.length;i+=8)for(let k=3;k<6;k++)if(Math.abs(src.v[i+k])<1e-12&&words[i+k])sparse.push(i+k,words[i+k]);
    willowNormals[b.key+'-'+level]=sparse;
   }
   let g=bark?B.barkDrawMesh(authored,level):authored;
   if(b.key===diningPavement.sourceKey&&!level){
    const split=pathFinishes;
    unsplitWalkway=authored;diningAsphalt=split.asphalt;g=split.path;
   }
   if(b.key==='roads-pond-ground-cut-5'){
    // Walking indexes road and path faces in different regions. Preserve the
    // continuous graded support underneath seams when cutting the draw mesh.
    unsplitWalkway=g;
    g=T.trimAsphalt(g,pathFinishes.path);
   }
   const mesh=addMesh(g);
   const ans={g,index:mesh};
   if(bark)ans.authoredUV=authoredBarkUV(authored,g);
   replacements.set(reuse,ans);return ans;};
  const result=make(b.mesh,0);delta.mesh=result.index;geom=result.g;
  const lods=(b.lods||[]).map((index,j)=>make(index,j+1));
  if(b.lods)delta.lods=lods.map(lod=>lod.index);
  if(bark){delta.authoredBarkUV=[result,...lods].map(lod=>lod.authoredUV);rootBuckets.push({b,delta});}
  if(surface){fitted++;groundVertices+=geom.v.length/8;}
 }
 if(Y.RoofCourses.ceramicColumn(b.key,b.qualityRole,d,sharedColumns)){
  if(!tileColumns.has(b.mesh)){
   const original=sourceMesh(b.mesh),draw=Y.RoofCourses.tileNormals(original),authored=manifest.meshes[b.mesh];
   let result=null;
   if(draw){
    const size=added.length,id=addMesh(draw);
    if(added.length>size)added[size].ranges=authored.ranges;
    result={mesh:id,authoredTileNormals:authoredTileNormals(original,draw,authored.hash)};
   }
   tileColumns.set(b.mesh,result);
  }
  Object.assign(delta,tileColumns.get(b.mesh));
 }
 const infield=b.key==='track40-infield';
 if(infield){geom=T.stadiumInfield(sourceMesh(b.mesh),d);delta.mesh=addMesh(geom);}
 const ramp=campusFrontSteps.correctedIncline(b.key,d,()=>sourceMesh(b.mesh))||
  (b.key==='shaoyuan125-entry164-north-ramp'||b.key===Y.ShaoyuanEastPortico.rampKey)&&Y.ShaoyuanPortico.fitRamp(b.key,sourceMesh(b.mesh),d);
 if(ramp){geom=ramp;delta.mesh=addMesh(geom);}
 const entryGeometry=humanitiesWalk.fitGeometry(b.key,()=>sourceMesh(b.mesh),d)||alumniBank.fitGeometry(b.key,()=>sourceMesh(b.mesh),d)||yannanHouseSteps.fitGeometry(b.key,()=>sourceMesh(b.mesh),d,Y)||historicPorch.fitGeometry(b.key,()=>sourceMesh(b.mesh),d,Y)||zhihuaWest.fit(b.key,()=>sourceMesh(b.mesh),d,Y)||
  beigongEntry.fit(b.key,()=>sourceMesh(b.mesh),d,Y);
 if(entryGeometry){geom=entryGeometry;delta.mesh=addMesh(geom);}
 const alumniRows=alumniBank.fitRows(b.key,d);
 const yannanRows=yannanHouseSteps.fitRows(b.key,d);
 const mengRows=mengWestWalk.fitRows(b.key,d);
 const humanitiesRows=humanitiesWalk.fitRows(b.key,d);
 const historicRows=historicPorch.fitRows(b.key,d,Y);
 const marketFlight=marketStair.fitSteps(b.key,d,Y);
 const dormLanding=dorm43.fitLanding(b.key,d);
 B.appearance(b.key,d);T.place(b.key,d,sp,geom,surface,manifest.campus.fenceRuns);if(infield||ramp||entryGeometry||mengRows||humanitiesRows||historicRows||alumniRows||yannanRows||marketFlight||dormLanding||tree?.part==='wood')sp.set(Y.Visibility.prepare(d,geom));
 if(surface)outline.sample(geom.v,d,sp);
 if(i===outlineIndex)outlineDelta=delta;
 if(T.metricGround(b.key,d))sculpted.push(sampleSculptedGround(geom.v,d));
 if(rootSupport.isSoil(b.key)||rootSupport.isBankGuard(b.key))rootSupport.sample(d,surface||infield||T.metricGround(b.key,d)?geom:sourceMesh(b.mesh),b.key);
 if(b.key==='box')for(let j=0;j<d.length;j+=28){
  if(isCourtSlab(d,j))rootSupport.sample(d.subarray(j,j+28),sourceMesh(b.mesh));
 }
 if(footings.has(b.key))footingBuckets.push({i,b,delta,geom});
 // Named fixtures contribute collision faces after their final placement.
 // The shared cube also carries unrelated courtyard floors and bridge decks.
 if(!footings.has(b.key)||b.key==='box')collectWalkways(b.key,()=>unsplitWalkway||(surface||infield||ramp||entryGeometry||tree?.part==='wood'?geom:sourceMesh(b.mesh)),d);
 const dh=hash(bytes(d)),sh=hash(bytes(sp));
 if(dh!==b.dataHash||sh!==b.spatialHash){touched.add(b.data.chunk);touched.add(b.spatial.chunk);delta.dataHash=dh;delta.spatialHash=sh;rowsMoved+=b.count;}
 if(Object.keys(delta).length>1)updates.push([i,delta]);
}
const outlineMesh=outline.finish(outlineRow),outlineSpatial=view(outlineBucket.spatial);
if(Object.keys(outlineDelta).length===1)updates.push([outlineIndex,outlineDelta]);
outlineDelta.mesh=addMesh(outlineMesh);outlineSpatial.set(Y.Visibility.prepare(outlineRow,outlineMesh));
outlineDelta.spatialHash=hash(bytes(outlineSpatial));touched.add(outlineBucket.spatial.chunk);
const fits=footings.corrections(),footingIndex=JSON.stringify(fits);
fs.writeFileSync(file('relief-footings.json'),footingIndex);
for(const {i,b,delta,geom} of footingBuckets){
 const d=view(b.data),sp=view(b.spatial);
 if(fits[b.key]){
  if(Object.keys(delta).length===1)updates.push([i,delta]);
  T.fitFootings(b.key,d,sp,geom,fits);
  delta.dataHash=hash(bytes(d));delta.spatialHash=hash(bytes(sp));touched.add(b.data.chunk);touched.add(b.spatial.chunk);
 }
 if(b.key!=='box')collectWalkways(b.key,()=>sourceMesh(b.mesh),d);
}
Y.BarkSupport={roots:rootSupport.offsets(),willowNormals};
const rootIndex=JSON.stringify(Y.BarkSupport);fs.writeFileSync(file('relief-tree-roots.json'),rootIndex);
for(const {b,delta} of rootBuckets){
 const d=view(b.data),sp=view(b.spatial);B.fitRoots(d,sp,B.keyForm(b.key).type==='willow');
 delta.dataHash=hash(bytes(d));delta.spatialHash=hash(bytes(sp));
 touched.add(b.data.chunk);touched.add(b.spatial.chunk);
}
// Compound decks have their final transforms now, including ramps and TIN cuts.
const bridgeGuides={};
const graph=manifest.campus.network;
function gradedRoute(id){
 const key='route-'+id,bucket=manifest.buckets.find(b=>b.key===key);
 return T.warp(key,sourceMesh(bucket.mesh)).v;
}
const newSunSouthGuides=require('./new-sun-south-guides.cjs')(Y,graph,walkways);
const guides={
 ...require('./wusi-field-guides.cjs')(Y,graph),
 ...require('./porch-approach-guide.cjs')(Y,Y.LiMemorialWalk,graph,walkways),
 ...require('./porch-approach-guide.cjs')(Y,Y.HonghuWestWalk,graph,walkways),
 ...require('./library-teaching-entrance-guides.cjs').ancientBooks(Y,graph,walkways),
 ...require('./porch-approach-guide.cjs')(Y,Y.WalkNetwork.yannan53Porch,graph,walkways),
 ...require('./porch-approach-guide.cjs')(Y,{owner:184,source:Y.YingjiePlazaRoute.entrance},graph,walkways),
 ...campusFrontSteps.fifthGateGuide(graph,walkways,gradedRoute),
 // The partial-open Three gate and Four's sill follow their own registered
 // paving triangles. Five's stepped approach is handled above.
 ...require('./porch-approach-guide.cjs')(Y,{source:'way/1192032413',guideWidth:Y.WalkNetwork.jingyuanCourts.get('way/1192032413').width},graph,walkways),
 ...require('./porch-approach-guide.cjs')(Y,{source:'way/1192032414',guideWidth:Y.WalkNetwork.jingyuanCourts.get('way/1192032414').width},graph,walkways),
 ...westGatePassage.guides(Y,graph),
 ...scienceOneWest.guides(Y,graph,walkways),
 ...Y.ChangchunFootbridge.guides(graph,T),
 ...Y.LangrunNorthFootbridge.guides(graph),
 ...scienceTwoEast.guides(graph,walkways,gradedRoute),
 ...huangEastWalk.guides(graph,walkways),
 ...teachingWestWalk.guides(Y,graph,walkways),
 ...academicYardWalk.guides(graph,walkways),
 ...humanitiesWalk.guides(graph,walkways),
 ...fangWestWalk.guides(graph,walkways),
 ...mengWestWalk.guides(graph,walkways),
 ...diningNorthWalk.guides(Y,graph,walkways),
 ...diningEntries.songlinGuide(graph,walkways,gradedRoute),
 ...require('./new-sun-stair-guide.cjs')(Y,graph,walkways),
 ...newSunSouthGuides,
 ...require('./centennial-plaza-guides.cjs')(Y,graph,walkways,gradedRoute),
 ...require('./west-bridge-guides.cjs')(graph,walkways),
 ...Y.LakeIslandBridgeGuide.compile(graph,walkways,gradedRoute),
 ...require('./qiu-stair-guides.cjs')(graph,qiuNorthTreads,gradedRoute,Y.QiuNorthSteps.point),
 ...require('./science-two-porch-guide.cjs')(graph,walkways,gradedRoute,Y.ScienceTwoSouthPorch),
 ...require('./red-lake-guides.cjs')(Y,graph,walkways,gradedRoute),
 ...require('./teaching-court-guides.cjs')(Y,graph,walkways),
 ...require('./library-teaching-entrance-guides.cjs')(graph,walkways,gradedRoute),
 ...require('./teaching-health-guides.cjs')(Y,graph,walkways,gradedRoute),
 ...require('./shaoyuan-restaurant-guide.cjs')(Y,graph,walkways,gradedRoute),
 ...require('./zhongting-shore-guide.cjs')(Y,graph,walkways,gradedRoute),
 ...require('./ciji-gate-guides.cjs')(Y,graph,walkways)
};
for(const [id,xyz] of Object.entries(guides)){
 const strip={points:[],crossings:[],paving:[],vertices:new Map()};
 for(let i=0;i<xyz.length;i+=3)strip.crossings.push(walkVertex(strip,xyz.slice(i,i+3)));
 bridgeGuides[id]=packWalkways(strip);
}
// The fitted bank and the two earth approaches are dry supporting ground.
const langrunSoil=Y.LangrunWestBank.surfaces(T);
for(let i=0;i<langrunSoil.length;i+=24)entrancePaving([0,8,16].map(j=>langrunSoil.subarray(i+j,i+j+3)));
const walkTiles=tileWalkways(walkways);
walkTiles.westGate=westGatePassage.packet();
if(pavilionFloorWalk.complete())walkTiles.openXiaojingPavilion=true;
T.registerDecks({...walkTiles,bridgeGuides});
for(const [i,delta] of updates){
 const b=manifest.buckets[i],guide=Y.BridgeGuides.fit(b.key);
 if(!guide)continue;
 const sp=view(b.spatial);
 delta.mesh=addMesh(guide);sp.set(Y.Visibility.prepare(view(b.data),guide));
 delta.spatialHash=hash(bytes(sp));touched.add(b.spatial.chunk);
}
// The split reuses the on-grade source vertex words. The asphalt material
// already has an identity-model row and is lit by the ordinary ground shader.
if(!diningAsphalt)throw Error('Missing Changchun dining asphalt');
const finish=manifest.buckets.find(b=>b.key==='site-walk-west-road-asphalt');
const finishRow=view(finish.data),asphaltSpatial=Y.Visibility.prepare(finishRow,diningAsphalt);
const asphaltMesh=addMesh(diningAsphalt),asphaltChunk=manifest.chunks.length+newChunks.length;
const asphaltBytes=Buffer.concat([bytes(finishRow),bytes(asphaltSpatial)]);
newChunks.push(seal(asphaltBytes,'instances',4));
const newBuckets=[{key:diningPavement.asphaltKey,mesh:asphaltMesh,count:1,
 data:{chunk:asphaltChunk,offset:0,length:finishRow.length},spatial:{chunk:asphaltChunk,offset:finishRow.byteLength,length:asphaltSpatial.length},
 dataHash:hash(bytes(finishRow)),spatialHash:hash(bytes(asphaltSpatial))}];
// Two bridge-top door approaches were completely removed by the old ground
// cut. Restore their route material and pick IDs alongside the surviving strips.
const routeTemplate=manifest.buckets.find(b=>b.key==='route-'+graph.edges.find(e=>e.source==='way/1157605809').id);
for(const id of Object.keys(newSunSouthGuides)){
 const key='route-'+id;
 if(manifest.buckets.some(b=>b.key===key))continue;
 const guide=Y.BridgeGuides.fit(key),mesh=addMesh(guide),row=view(routeTemplate.data).slice();
 row[21]=950000+Number(id);
 const spatial=Y.Visibility.prepare(row,guide),chunkId=manifest.chunks.length+newChunks.length;
 newChunks.push(seal(Buffer.concat([bytes(row),bytes(spatial)]),'instances',4));
 newBuckets.push({key,mesh,count:1,data:{chunk:chunkId,offset:0,length:row.length},
  spatial:{chunk:chunkId,offset:row.byteLength,length:spatial.length},dataHash:hash(bytes(row)),spatialHash:hash(bytes(spatial))});
}
for(const s of streams.values())flush(s);
for(const i of [...touched].sort((a,b)=>a-b)){
 const c=manifest.chunks[i];if(c.kind!=='instances')throw Error('Expected isolated instance chunk');
 changedChunks.push([i,seal(raw.get(i),'instances',c.shuffle||4)]);
}
let effective={...manifest,sourceHash:inputHash,chunks:manifest.chunks.slice().concat(newChunks),meshes:manifest.meshes.concat(added),buckets:manifest.buckets.concat(newBuckets),stats:{...manifest.stats,instances:manifest.stats.instances+newBuckets.length},packedStats:{...manifest.packedStats}};
for(const [i,q] of changedChunks)effective.chunks[i]=q;
for(const [i,q] of updates)effective.buckets[i]={...effective.buckets[i],...q};
effective=T.liveMeshes(effective);
const spans=new Map();
for(const m of effective.meshes)for(const ref of [m.buffer,m.indices])if(ref){
 let ranges=spans.get(ref.chunk);if(!ranges)spans.set(ref.chunk,ranges=[]);
 ranges.push([ref.offset,ref.offset+ref.length*4]);
}
let unusedRaw=0;
for(const [i,c] of manifest.chunks.entries()){
 if(c.kind!=='mesh')continue;
 const ranges=spans.get(i)||[],live=ranges.reduce((n,[a,b])=>n+b-a,0);
 if(live>c.rawBytes*.82)continue;
 const original=chunk(i),last=Math.max(c.shuffle||32,...ranges.map(r=>r[1])),compact=Buffer.alloc(Math.ceil(last/(c.shuffle||32))*(c.shuffle||32));
 for(const [a,b] of ranges)original.copy(compact,a,a,b);
 const q=seal(compact,'mesh',c.shuffle);if(q.bytes>=(c.alternative?.bytes||c.bytes)*.95)continue;
 // All visible ranges are bit-identical; absent offsets are never published.
 changedChunks.push([i,q]);effective.chunks[i]=q;preferDelta(i,q,compact);unusedRaw+=c.rawBytes-live;
}
effective.stats.triangles=effective.buckets.reduce((s,b)=>s+b.count*effective.meshes[b.mesh].vertexCount/3,0);
effective.packedStats.compressedBytes=effective.chunks.reduce((a,c)=>a+c.bytes,0);
// Plan mixed-width uploads from the final live descriptors. Grouping by chunk
// bounds the decoded working set and reads each compressed file once.
const halfUV=[],projectedUV=[],waterBounds=[],layoutByChunk=new Map();
const measuredMeshes=new Set(effective.buckets.filter(b=>b.count===1||b.count>=8&&effective.meshes[b.mesh].vertexCount*b.count>=18000).map(b=>b.mesh));
for(const [i,m] of effective.meshes.entries()){
 const ref=m.buffer;
 if(ref.length<1024||ref.length%8)continue;
 if(!layoutByChunk.has(ref.chunk))layoutByChunk.set(ref.chunk,[]);
 layoutByChunk.get(ref.chunk).push([i,ref]);
}
for(const [part,records] of layoutByChunk){
 const c=effective.chunks[part],inflated=zlib.gunzipSync(fs.readFileSync(file(c.file)));
 let decoded=inflated;
 if(c.shuffle){
  decoded=Buffer.allocUnsafe(inflated.length);let at=0;
  for(let k=0;k<c.shuffle;k++)for(let j=k;j<decoded.length;j+=c.shuffle)decoded[j]=inflated[at++];
 }
 if(hash(decoded)!==c.sha256)throw Error('Incorrect geometry for vertex layout planning');
 for(const [i,ref] of records){
  const vertices=new Float32Array(decoded.buffer,decoded.byteOffset+ref.offset,ref.length);
  if(measuredMeshes.has(i)&&ref.length>=8192*8){
   const measured={},box=meshBounds(vertices,measured);
   // JSON preserves all finite doubles except negative zero.
   if(box&&Number.isFinite(measured.rootWeight)&&box.every(n=>!Object.is(n,-0))){
    const hint=[c.sha256,ref.offset,ref.length,...box,measured.rootWeight];
    effective.meshes[i]={...effective.meshes[i],bakedWaterBounds:hint};waterBounds.push([i,hint]);
   }
  }
  // A fixed tag replaces a pair at every vertex. Skip tiny draws for which
  // setting up another input layout would yield little transfer savings.
  if(ref.length>=4096){
   const mode=Y.VertexUV.projection(vertices);
   if(mode){effective.meshes[i]={...effective.meshes[i],projectedUV:mode};projectedUV.push([i,mode]);}
  }
  if(ref.length>131072)continue;
  const words=new Uint32Array(vertices.buffer,vertices.byteOffset,vertices.length);
  let valid=true;
  for(let j=6;j<words.length&&valid;j+=8)for(let k=j;k<=j+1;k++){
   const word=words[k],magnitude=word&0x7fffffff;
   if(magnitude!==0&&(magnitude<0x38800000||magnitude>0x477fe000||(word&0x1fff)!==0)){valid=false;break;}
  }
  if(valid){effective.meshes[i]={...effective.meshes[i],halfUV:true};halfUV.push(i);}
 }
}
fs.writeFileSync(file('relief-effective.json'),JSON.stringify(effective));
// Append the new stone banks after the established collision regions so existing indices stay stable.
const regions=[...wallRegions.values(),...islandEntryWalls.values(),...islandLampWalls.values(),...porchWalls.values(),...redLakeWalls.values()].map(region=>{
 const bounds=[Infinity,Infinity,-Infinity,-Infinity],v=region.points;
 for(let i=0;i<v.length;i+=3){bounds[0]=Math.min(bounds[0],v[i]-.3);bounds[1]=Math.min(bounds[1],v[i+2]-.3);
  bounds[2]=Math.max(bounds[2],v[i]+.3);bounds[3]=Math.max(bounds[3],v[i+2]+.3);}
 return {owner:region.owner,bounds,mesh:packWalkways(region)};
});
const obstacles={version:2,regions,indexCount:regions.reduce((n,r)=>n+r.mesh.indexCount,0)};
const walkIndex=JSON.stringify({...walkTiles,bridgeGuides,obstacles,sculpted,fittedPathSources,buildingPorches:buildingPorches(walkways)});
fs.writeFileSync(file('relief-walkways.json'),walkIndex);
const init='YY.CampusTerrain.registerDecks('+walkIndex+');YY.CampusTerrain.configure('+grid.trim()+','+flat.trim()+');YY.CanopyBranches.configure(YY.SCENE_PACKAGE46.campus.trees,YY.CAMPUS.features.find(f=>f.properties.id==="precinct/531"));';
const patch={parent:manifest.sourceHash,hash:inputHash,halfUV,projectedUV,waterBounds,meshes:added,chunks:newChunks,replacements:changedChunks,updates,newBuckets,stats:effective.stats,packedStats:effective.packedStats};
fs.writeFileSync(file('relief-layout.js'),init+'\nYY.CampusTerrain.footings='+footingIndex+';\nYY.BarkSupport='+rootIndex+';\nYY.SCENE_PACKAGE46=YY.CampusTerrain.apply(YY.SCENE_PACKAGE46,'+JSON.stringify(patch)+');');
const summary={sourceHash:inputHash,walkwayHash:hash(walkIndex),rootHash:hash(rootIndex),footingHash:hash(footingIndex),pinned,derived,groundBuckets:fitted,groundVertices,rowsUpdated:rowsMoved,meshCount:added.length,chunkCount:newChunks.length,instanceChunks:touched.size,supersededBytes:unusedRaw,stats:effective.stats};
fs.writeFileSync(previous,JSON.stringify(summary));process.stdout.write(JSON.stringify(summary));
