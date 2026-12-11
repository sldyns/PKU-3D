/* Main-colour aerial stems from Trees46.geometry and CanopyBranches.wood.
   The five bole/collar sections and five buttresses retain all native facets.
   Every other certified ring keeps the authored rim vertices, UVs, normals and
   original cap. Opposite rim pairs form longitudinal sections through the twig.
   The supported 18 relief-effective meshes have 28 capped eight-sided limbs
   and a variable number of open four-sided twigs. The calibrated camera limit
   is 44 physical pixels per tree scale. The largest native limb radius is
   0.01151 tree scale. Silhouette coverage and visible depth can differ.
   OpticalCrowns supplies the original site, water and view certificates. */
(function(Y){'use strict';
 // Each row pins the relief-effective mesh hash, bucket key, FNV-1a vertex-word
 // fingerprint, authored twig count, root packing, owner count and ordered owner IDs.
 const models=new Map([
  ["d24b1287ff118a65a35baffdc1414b351fbda785d1d08448d77ed4d3bc404474","tree46-broad-0-wood",3673421928,90,true,87,1680545816],
  ["02148f21e1e4017abd2718572807fb3122b059cc82b31d02292cdfff0e97c971","tree46-broad-1-wood",1194508466,72,false,76,2585862025],
  ["35e1974af2b52525a91a82b54bbbfdf333ea2e2bf91c243b3e7a45de4a3de27b","tree46-broad-2-wood",1729436308,96,false,91,3582795080],
  ["b54254f06eaf13021a1a4517181c93e98f82555a65688ef0dd0a1a3e747b6aa9","tree46-broad-3-wood",4008807679,102,false,73,3629169555],
  ["a2c29b5d361f6f59f0e55bb90d9458abd6a5d221da31b474d010a642881ed9ca","tree46-broad-4-wood",489818451,90,false,61,1444473564],
  ["06e767dcf3042df484f56927802014065e5a8e255ae6a3440c31db2b21233a53","tree46-broad-5-wood",1813784803,108,false,85,3237032911],
  ["1e03223096ad1b6b897ef86f90b30c190d27385b4c7d1e0e630536952f8f07b9","tree46-spreading-0-wood",2495035708,96,true,52,2444375502],
  ["5d07a81e8b04d89ebea6158ea4e932d292715b75a4d90f3ebc073ff0ecee0cd3","tree46-spreading-1-wood",630541382,96,false,51,666733518],
  ["799cc5a02b38cfb499c1e15d56f9964e5fddff3e32d93058abc4f529d1e4f42d","tree46-spreading-2-wood",955042128,84,false,51,1746295582],
  ["6c7985fc9ffcd7c60cdacadb3a692b32e5693ae1c785520f0990c79c386b306a","tree46-spreading-3-wood",1512920420,84,false,77,2769467931],
  ["811884cf7f9168d98ed09521ac63dd07c60b34679aecdf330c6767418917e653","tree46-spreading-4-wood",3611654552,102,false,67,3866764714],
  ["50025f8389a495f7b0b95193bc9e0397594250af1ab55b7d2bf2434a8e577f74","tree46-spreading-5-wood",3609137171,102,false,57,967795984],
  ["0d5269393f9f70547846b842d9f48ba7405174fc5404df492312810e18ac5be2","tree46-upright-0-wood",1091392496,90,true,71,1239118864],
  ["20c39584f5e61b5af114bde35f15e18fc72618c055e015993af40afa24d97176","tree46-upright-1-wood",1286468644,102,false,96,2270003784],
  ["8755156a5d79e51919008969948b2b18d484fdeddb1a624a34feb7b7d1521c47","tree46-upright-2-wood",4211275043,96,false,94,3083602901],
  ["acf913c3d2673c7d046e561df6d57edfb82f5d650889fd1e3e29560fdd74bfa8","tree46-upright-3-wood",2907642360,90,false,72,2686327426],
  ["4fb46f51aac9f20887a42b74bb625d2e3b55381539cf78cfb31fd1ca13c5a5a3","tree46-upright-4-wood",1430189138,108,false,93,3646993819],
  ["535897fbadd61e043e230d87b7e20a26fbbda1eb39ab223a084103beaf5c6a53","tree46-upright-5-wood",2675914383,108,false,109,3430370811]
 ].map(([hash,key,vertexWords,twigs,splitRootCap,ownerCount,ownerHash])=>[hash,{key,vertexWords,twigs,splitRootCap,ownerCount,ownerHash}]));

 // The frontage plantings insert one consecutive block into each of these
 // native draws. Their row numbers come from the baked survey, including an
 // existing upright tree after the insertion in variant 0. Only the original
 // ordered owners contribute to the certificate and enter the alternate draw.
 const frontageInsertions=new Map([
  ['tree46-broad-0-wood',{first:87,ids:[871003]}],
  ['tree46-broad-2-wood',{first:91,ids:[871002]}],
  ['tree46-upright-0-wood',{first:70,ids:[871005,871008]}],
  ['tree46-upright-1-wood',{first:96,ids:[871004,871009,871012]}],
  ['tree46-upright-3-wood',{first:72,ids:[871010]}],
  ['tree46-upright-4-wood',{first:93,ids:[871006,871007]}],
  ['tree46-upright-5-wood',{first:109,ids:[871011]}]
 ]);

 // The four surveyed street trees are appended after the earlier layout.
 // Keep each new stem native while validating every original owner in order.
 const streetTreeTails=new Map([
  ['tree46-upright-0-wood',839280],['tree46-upright-1-wood',839281],
  ['tree46-upright-2-wood',839282],['tree46-broad-3-wood',839283]
 ]);

 // Source EBO packing. Capped stems have separate normals on each side and
 // cap. Smooth twigs share rim vertices. Three first buttresses have split
 // cap normals after ground fitting. Compare every original uint16.
 function cappedRing(sides,splitCap=false){
  const native=[];
  for(let j=0;j<sides;j++){
   const a=4*j;native.push(a,a+1,a+2,a,a+2,a+3);
  }
  const cap=4*sides;
  if(splitCap)native.push(32,33,34,35,36,37,38,39,40,38,40,41,42,43,44,45,46,47);
  else for(let j=1;j<sides-1;j++)native.push(cap,cap+j,cap+j+1);
  return {sides,native,unique:splitCap?48:5*sides};
 }
 const trunk=cappedRing(10),limb=cappedRing(8),fittedRoot=cappedRing(8,true);
 const twig={sides:4,native:[0,1,2,0,2,3,1,4,5,1,5,2,4,6,7,4,7,5,6,0,3,6,3,7],unique:8};

 function planFor(r){
  const p=models.get(r.hash);
  if(!p||r.page208||r.indexType!=='uint16'||r.ranges||r.detailWidth)return null;
  const count=5*trunk.native.length+33*limb.native.length+p.twigs*twig.native.length;
  const unique=5*trunk.unique+33*limb.unique+(p.splitRootCap?8:0)+p.twigs*twig.unique;
  return r.vertexCount===count&&r.uniqueVertexCount===unique?p:null;
 }
 function sections(input,p){
  if(Object.prototype.toString.call(input)!=='[object Uint16Array]')return null;
  const pieces=38+p.twigs,output=new Uint16Array(250*3+28*42+p.twigs*12);
  let source=0,written=0,base=0;
  for(let k=0;k<pieces;k++){
   const ring=k<5?trunk:k===5&&p.splitRootCap?fittedRoot:k<38?limb:twig;
   for(let j=0;j<ring.native.length;j++)if(input[source+j]!==base+ring.native[j])return null;
   if(k<10){
    output.set(input.subarray(source,source+ring.native.length),written);
    written+=ring.native.length;
   }else{
    // The first side index is its lower rim, and the sixth is its upper rim.
    const half=ring.sides/2;
    for(let j=0;j<half;j++){
     const a=source+6*j,b=source+6*(j+half);
     output[written++]=input[a];output[written++]=input[b];output[written++]=input[b+5];
     output[written++]=input[a];output[written++]=input[b+5];output[written++]=input[a+5];
    }
    const cap=source+ring.sides*6;
    output.set(input.subarray(cap,source+ring.native.length),written);
    written+=ring.native.length-ring.sides*6;
   }
   source+=ring.native.length;base+=ring.unique;
  }
  return source===input.length&&written===output.length?output:null;
 }
 function invalidate(e){e.visibilityCaches?.clear();e.cancelInitialVisibility?.(true);}
 function clearViews(e,s){
  for(const views of s.byBucket.values())for(const view of views)for(const record of view.passes.values())e.gl.deleteVertexArray(record.vao);
  s.byBucket.clear();
 }
 function release(e,r){
  const s=r.opticalStems;if(!s)return;
  clearViews(e,s);if(s.indices)e.gl.deleteBuffer(s.indices);
  r.opticalStems=null;invalidate(e);
 }
 function publication(e,r){
  const p=planFor(r);
  if(r.opticalStems&&r.opticalStems.plan!==p)release(e,r);
  if(!p)return null;
  return r.opticalStems||={plan:p,vertexReady:false,indices:null,byBucket:new Map(),ranges:[]};
 }
 function certifiedOwners(p,b){
  if(b.data?.length!==28*b.count)return null;
  const tail=streetTreeTails.get(p.key);
  const previousCount=tail!==undefined&&b.data[(b.count-1)*28+21]===tail?b.count-1:b.count;
  const added=previousCount===p.ownerCount?null:frontageInsertions.get(p.key);
  if(previousCount!==p.ownerCount+(added?.ids.length||0))return null;
  const owners=new Set();let hash=2166136261;
  for(let row=0;row<previousCount;row++){
   const id=b.data[28*row+21];
   if(!Number.isInteger(id)||id<=0)return null;
   if(added&&row>=added.first&&row<added.first+added.ids.length){
    if(id!==added.ids[row-added.first])return null;
    continue;
   }
   owners.add(id);hash=Math.imul(hash^id,16777619)>>>0;
  }
  return owners.size===p.ownerCount&&hash===p.ownerHash?owners:null;
 }
 function instances(e,key,b){
  const p=planFor(b.resource);
  if(!p&&!b.stemOwners)return;
  const previous=b.stemOwners;b.stemOwners=p&&p.key===key?certifiedOwners(p,b):null;
  if(previous||b.stemOwners)invalidate(e);
 }
 function vertices(e,r,input){
  const s=publication(e,r);if(!s)return;
  // A repeated publication can replace the original VBO or its byte offset.
  const before=s.vertexReady;clearViews(e,s);s.vertexReady=false;
  if(Object.prototype.toString.call(input)==='[object Float32Array]'&&input.length===r.uniqueVertexCount*8){
   let hash=2166136261;
   for(const word of new Uint32Array(input.buffer,input.byteOffset,input.length))hash=Math.imul(hash^word,16777619)>>>0;
   s.vertexReady=hash===s.plan.vertexWords;
  }
  if(s.indices&&(before||s.vertexReady))invalidate(e);
 }
 function indices(e,r,input){
  const s=publication(e,r);if(!s)return;
  const gl=e.gl;
  if(s.indices){
   clearViews(e,s);gl.deleteBuffer(s.indices);s.indices=null;s.ranges=[];invalidate(e);
  }
  if(input.length!==r.vertexCount)return;
  const data=sections(input,s.plan);if(!data)return;
  let buffer,ready=false;
  try{
   gl.bindVertexArray(null);buffer=gl.createBuffer();if(!buffer)return;
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buffer);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,data,gl.STATIC_DRAW);
   ready=(typeof WebGL2RenderingContext==='function'&&gl instanceof WebGL2RenderingContext)?!gl.isContextLost?.():gl.getBufferParameter(gl.ELEMENT_ARRAY_BUFFER,gl.BUFFER_SIZE)===data.byteLength;
  }catch{ready=false;}finally{
   gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,null);if(buffer&&!ready)gl.deleteBuffer(buffer);
  }
  if(!ready)return;
  s.indices=buffer;
  s.ranges=[Object.assign(Object.create(r),{indexBuffer:buffer,indexByteOffset:0,indexByteOffset208:0,vertexCount:data.length})];
  if(s.vertexReady)invalidate(e);
 }
 Y.OpticalStems={vertices,indices,instances,release};
})(YY);
