'use strict';
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),zlib=require('node:zlib'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'assets/runtime-v46/scene'),read=(name)=>fs.readFileSync(path.join(root,name),'utf8');
const hash=b=>crypto.createHash('sha256').update(b).digest('hex'),base=JSON.parse(fs.readFileSync(path.join(dir,'canopy-effective.json')));
const survey=read('data/site-survey.json'),finishes=read('data/facade-finishes.json'),shapes=read('data/crown-shapes.json'),c=vm.createContext({YY:{},Float32Array,Map,Set,atob});
// Load and fingerprint the same facade builders in the same order.
const facadeSignSources=[
 'tongyuan-inscriptions', 'dormitory-number-discs', 'science-building-signs',
 'science-building-plaques', 'management-facade-signs', 'yannan-door-plaques',
 'wangli-south-porch', 'arts-and-foundation-signs', 'daya-hall-inscriptions', 'changchun-dining-signs',
 'faculty-canteen-signs', 'jingyuan-library-signs', 'shouren-centre-stone',
 'luce-window-notice',
 'wanzhong-plaque',
 'honghu-portal-plaques',
 'lianda-inscription',
 'climbing-wall-inscription',
 'chengze-facade-letters',
 'stone-inscription-faces',
 'international-studies-signs',
 'old-yard-signs',
 'langrun374-porch321',
 'langrun-court-plaques',
 'changchun-residential-gate',
 'second-tennis-inscriptions',
 'academic-wing-inscriptions',
 'langrun-office-couplets',
 'garden-court-inscriptions'
];
for(const file of ['data','math','geometry','network','models','footprints','architecture-adapter','architecture-v30','building004-v46','liushui-south-ground','building008-v46','building026-v46','building050-v46','building080-v46','south-studentcenter46','studentcenter195-side-stairs','landscape-v42','fences-v35','yannan-perimeter319','yannan-roadside','trees-v46','visibility','hall45-entry','kaiyuan-xiezhi','teaching-health-walk','wusi-track-apron','zhihua-east-court','zhihua-west-paving','wusi-court-fence','heren-east-entry','yiyuan-entrance','shaoyuan-four-lobby','academic-yard-plaque','academic-yard-boundaries','wusi-field-entry','weixiu-east-range','sackler-sundial','qianlong-poem-stele','yannan-flower-steles','yannan-south-paving','yannan51-west-gable','hall-stage-roof','central-landmarks','hall-court-roof','new-sun-north-court','new-sun-court','teaching-courtyard','bell-pavilion','luce-court','langrun-garden','langrun-crossings','ciji-gate','ciji-willow-bank','willow-west-shore','wusi-crowns','lianda-stele-seat','stone-boat','west-lake-fish','linhu-court','jingyuan170-details','jingyuan-gate-garden','boya-windows','wenshi-eave','westgate-drums','snow-memorial','li-memorial-court','qiu-north-facade','qiu-north-steps','qiu-north-plaza','qiu-west-ramp','jingyuan-three-entry','jingyuan-four-gate','haiyantang-display','old-biology-entry','changchun-dining-west','dining-hall-frontages','shaoyuan-east-portico','science1-west-entry15','science-one-forecourt','science-two-south-porch','philosophy-porch','west-gate-road','alumni-bridge-site','kangqiao-bank-plants','minghe-pond','kangqiao-channel','jingchun-road-shoulder','honghu-marker','honghu-floor','honghu-woodland','pavilion-north-terrace','pavilion-north-rail','pavilion-eaves','pavilion-north-planting','qiu-plaza-routes','districts-v37','nongyuan-north-arrival','campus-arrivals','weixiu-residence-floors','zhibeizi-wall-fields','zhibeizi-west-frontage','zhai-courtyard-trees','science-two-lawn-trees','yingjie-plaza-trees','jiayuan-street-trees','qiudeba-lawn-tree','xueyi-east-flowers','island-upper-path','island-entry-lamps','island-entry-steps','island-bridge-stonework','site-fabric','campus-terrain'])vm.runInContext(read('src/'+file+'.js'),c,{filename:file});
for(const file of ['building035-v46','building053-v46','building054-v46','yiyuan46-details','dining-south-facades','dining-west-facades','nongyuan-treads','nongyuan-focus','jiayuan-focus','yannan-focus','xueyi-focus','xuewu-focus','jiayuan-plaza-focus','jiayuan-north-terrace','jiayuan-north-planting','xuewu-east-court','dining-focus','yannan-hall-court','teaching-one-north','teaching-two-west','teaching-court-facades','geology-teaching-entry','shaoyuan-restaurant-front','yiyuan-east-windows','canteen-fronts','teaching-street-details','chengfu-entrance-letters','cai-portrait-surface','cai-portrait-finish','li-portrait-finish','office-qilin-carving','office-qilin-finish','cervantes-manuscript','east-lion-collar','beigong-west-stairs','beigong-garden','science-one-north-hedge','campus-road-junctions','xiaoyun-paths','langrun-north-footbridge','langrun-north-path','union-east-plaques','union-north-court','union-north-front','pond-terrain-profile','water244-details','water358-details','jingchun-pond-bank','jingchun-lotus','weiming-bridges310','water-crossing-contact','weiming-stone-crossings','weiming-bridge-banks','union-east-entry','changchun-footbridge','west-shore-litter','second-tennis-boundary','stanford-north-room-plates','nongyuan-south-porch','nongyuan-roof-volumes','science-two-upper-eaves','science-court-roofs','science-two-east-passage','science-two-east-facade','science-teaching-east-steps','science-teaching-east-entry','science-teaching-east-wings','science-teaching-roof','science-teaching-east-yard','science-teaching-east-planting','science-two-east-inscription','science-two-parked-bicycle','science-two-east-forecourt','yingjie-entrance-front','yingjie-plaza-route','yingjie-plaza-ground','science-two-observatory','science-one-west-front','athletic-field-access','west-shore-footpath','west-path-broadleaf','honghu-west-rail','honghu-office-front','beigong-north-rail','beigong-porch','east-frontage-paving','southeast-gate-shelters','south-gate-roundel','south-gate-station-eaves','ceremonial-gate-stonework','campus-perimeter-finishes','perimeter-masonry-details','south-gate-frontage-paving','east-frontage-verge','west-south-street-approaches','east-street-approaches','jinguang-facade-letters','academic-facade-inscriptions','fang-west-pier-details','residence-number-plaques','heritage-signs','sports-venue-signs','wusi-running-hall','service-building-signs','courtyard-building-signs','research-entrance-signs','lau-hing-west-inscription',...facadeSignSources,'public-building-details'])vm.runInContext(read('src/'+file+'.js'),c,{filename:file+'.js'});
const lettering=read('data/science3-east-lettering.json'),museumStrokes=read('data/museum-inscription-strokes.json');
const studentInk=read('data/new-sun-inscription.json'),northInk=read('data/new-sun-north-inscription.json'),entranceSigns=read('data/new-sun-entrance-signs.json'),shoreStone=read('data/weiming-stone-face.json');
const langrunStrokes=read('data/langrun-name-strokes.json'),cijiPlaque=read('data/ciji-plaque.json');
const eastGatePlaque=read('data/east-gate-plaque.json');c.YY.EastGatePlaque=JSON.parse(eastGatePlaque);
const westGatePaint=read('data/west-gate-painted-scenes.json');c.YY.WestGatePaintedScenes=JSON.parse(westGatePaint);
const {westEave,westRidge,heightSource}=JSON.parse(read('data/new-sun-west-profile.json'));
const streetProfile=JSON.stringify({westEave,westRidge,heightSource});
const shoreAnchors=new Map(JSON.parse(read('data/campus-relief.json')).anchors);
const willowWaterOffset=.5+(shoreAnchors.get(252)-shoreAnchors.get(1108))/100-JSON.parse(survey).court.surface;
const Y=c.YY,S=Y.SiteFabric;Y.CijiPlaque=JSON.parse(cijiPlaque);Y.LangrunNameStrokes=JSON.parse(langrunStrokes);Y.NewSunInscription=JSON.parse(studentInk);Y.NewSunNorthInscription=JSON.parse(northInk);Y.NewSunEntranceSigns=JSON.parse(entranceSigns);Y.WeimingStoneFace=JSON.parse(shoreStone);Y.Science3EastLettering=JSON.parse(lettering);Y.MuseumInscriptionStrokes=JSON.parse(museumStrokes);S.configure(JSON.parse(survey),JSON.parse(finishes),JSON.parse(shapes),JSON.parse(streetProfile),willowWaterOffset);
Y.ZhaiCourtyardTrees.configure(base.campus.trees);
const groups=new Map(),meshes=[],buckets=[],updates=[],chunks=[],originals=new Map(),meshIds=new Map(base.meshes.map((m,i)=>[m.hash,i])),pinned={};
const bytes=v=>Buffer.from(v.buffer,v.byteOffset,v.byteLength),pending=[],limit=1536*1024;let length=0,kind='mesh';
function flush(){
 if(!length)return;
 const raw=Buffer.concat(pending,length);let packed=zlib.gzipSync(raw,{level:9}),shuffle=0;
 for(const stride of [4,32]){
  const ordered=Buffer.allocUnsafe(raw.length);let j=0;
  for(let i=0;i<stride;i++)for(let k=i;k<raw.length;k+=stride)ordered[j++]=raw[k];
  const compressed=zlib.gzipSync(ordered,{level:6});if(compressed.length<packed.length){packed=compressed;shuffle=stride;}
 }
 const digest=hash(packed),key=digest.slice(0,24),file='chunk-'+key+'.bin.gz',fallback='chunk-'+key+'.js';
 fs.writeFileSync(path.join(dir,file),packed);
 fs.writeFileSync(path.join(dir,fallback),'YY.SceneCache46.receive('+JSON.stringify(key)+','+JSON.stringify(packed.toString('base64'))+');');
 chunks.push({kind,key,file,fallback,rawBytes:length,bytes:packed.length,shuffle,sha256:hash(raw)});pinned[file]=digest;pending.length=0;length=0;
}
function append(buf,maximum=limit){
 if(buf.length>maximum)throw Error('Oversized site buffer');
 if(length+buf.length+3>limit)flush();
 const ref={chunk:base.chunks.length+chunks.length,offset:length,length:buf.length/4};
 pending.push(buf);length+=buf.length;const pad=(4-length%4)%4;if(pad){pending.push(Buffer.alloc(pad));length+=pad;}
 return ref;
}
function original(ref){
 if(!originals.has(ref.chunk)){const q=base.chunks[ref.chunk]||chunks[ref.chunk-base.chunks.length],inflated=zlib.gunzipSync(fs.readFileSync(path.join(dir,q.file)));let raw=inflated;
  if(q.shuffle){raw=Buffer.allocUnsafe(inflated.length);let n=0;for(let k=0;k<q.shuffle;k++)for(let i=k;i<raw.length;i+=q.shuffle)raw[i]=inflated[n++];}
  if(hash(raw)!==q.sha256)throw Error('Source chunk mismatch');originals.set(ref.chunk,raw);}
 const buf=originals.get(ref.chunk);return new Float32Array(buf.buffer,buf.byteOffset+ref.offset,ref.length);
}
function mesh(g,detailWidth=0){
 if(g.v.length%24)throw Error('Incomplete site triangle stream ('+g.v.length+' vertex components)');
 const f=new Float32Array(g.v),raw=bytes(f),digest=hash(raw);
 if(meshIds.has(digest))return meshIds.get(digest);
 const unique=[],table=new Map(),index=[];
 for(let i=0;i<raw.length;i+=32){const key=raw.toString('hex',i,i+32);let n=table.get(key);
  if(n===undefined){n=unique.length;unique.push(raw.subarray(i,i+32));table.set(key,n);}index.push(n);}
 const small=unique.length<=65535,ix=small?new Uint16Array(index):new Uint32Array(index);
 const compact=unique.length*32+ix.byteLength<raw.length*.95,vertices=compact?Buffer.concat(unique):raw;
 if(compact)for(let i=0;i<ix.length;i++)if(!vertices.subarray(ix[i]*32,ix[i]*32+32).equals(raw.subarray(i*32,i*32+32)))throw Error('Lossless site mesh verification failed');
 const m={hash:digest,vertexCount:f.length/8,uniqueVertexCount:vertices.length/32,indexType:compact?(small?'uint16':'uint32'):null,detailWidth,ranges:null,buffer:append(vertices)};
 if(compact)m.indices=append(bytes(ix));
 const i=base.meshes.length+meshes.length;meshes.push(m);meshIds.set(digest,i);return i;
}
// A small surface cut can share a multi-megabyte source vertex block with the
// other roads. Retain that block and its index format, emitting only new indices.
function meshSubset(source,fit){
 if(!source.indices||!fit.removedTriangles)return mesh(fit.geometry);
 const removed=fit.removedTriangles,n=source.vertexCount;
 const expanded=new Float32Array(fit.geometry.v),digest=hash(bytes(expanded));
 if(meshIds.has(digest))return meshIds.get(digest);
 const buf=original(source.indices),Index=source.indexType==='uint16'?Uint16Array:Uint32Array;
 const old=new Index(buf.buffer,buf.byteOffset,n),kept=new Index(n-removed.length*3);
 const vertices=original(source.buffer),expected=new Uint32Array(expanded.buffer);
 const words=new Uint32Array(vertices.buffer,vertices.byteOffset,vertices.length);
 let drop=0,write=0;
 for(let j=0;j<n;j+=3){
  if(j===removed[drop]*3){drop++;continue;}
  for(let k=j;k<j+3;k++){
   const index=old[k];kept[write]=index;
   for(let u=0;u<8;u++)if(words[index*8+u]!==expected[write*8+u])throw Error('Source index subset changed a vertex');
   write++;
  }
 }
 if(drop!==removed.length||write!==kept.length||write*8!==expanded.length)throw Error('Invalid site triangle subset');
 // Bounds may conservatively include a removed face. The offsets and counts
 // still refer to the surviving contiguous span, in original drawing order.
 const before=k=>removed.reduce((s,t)=>s+(3*t<k?3:0),0);
 const ranges=source.ranges?.map(([start,count,...bounds])=>{
  const first=start-before(start),end=start+count-before(start+count);
  return [first,end-first,...bounds];
 }).filter(r=>r[1]>0)||null;
 const idx=base.meshes.length+meshes.length;
 meshes.push({...source,hash:digest,vertexCount:write,indices:append(bytes(kept)),ranges});
 meshIds.set(digest,idx);return idx;
}
const residenceRows=require('./weixiu-residence-rows.cjs')(Y,read('src/legacy/landmarks.js'));
const revisedTrees=[],revisedPosts=[],siteFits=[];
const gateBoxes=base.buckets.find(b=>b.key==='v30-box'),gateRows=original(gateBoxes.data);
const gateFit=S.fitSharedBoxes(gateRows,{v:original(base.meshes[gateBoxes.mesh].buffer)},original(gateBoxes.spatial));
if(!gateFit||gateFit.count!==gateBoxes.count-4)throw Error('Review the two central West Gate hinges and two west-facing paint fields');
S.registerGardenTrees(original(base.buckets.find(b=>b.key==='080-garden-trees-cyl7_0.58').data));
for(let i=0;i<base.buckets.length;i++){
 const b=base.buckets[i];
 const entrance=Y.ShaoyuanFourLobby.handles(b.key)?Y.ShaoyuanFourLobby:Y.HerenEastEntry;
 if(entrance.handles(b.key)){
  const geometry={v:original(base.meshes[b.mesh].buffer)};
  const fit=entrance.fit(b.key,original(b.data),original(b.spatial),geometry);
  if(fit)siteFits.push([i,b.key,fit,{}]);
  continue;
 }
 if(Y.DiningWestFacades.doorKeys.has(b.key)||b.key===Y.DiningWestFacades.brickKey){
  const source=base.meshes[b.mesh],unique=original(source.buffer);
  let geometry={v:unique};
  if(b.key===Y.DiningWestFacades.brickKey&&source.indices){
   const ref=original(source.indices),Index=source.indexType==='uint16'?Uint16Array:Uint32Array;
   const index=new Index(ref.buffer,ref.byteOffset,source.vertexCount),expanded=new Float32Array(index.length*8);
   for(let j=0;j<index.length;j++)expanded.set(unique.subarray(index[j]*8,index[j]*8+8),j*8);
   geometry={v:expanded};
  }
  const fit=Y.DiningWestFacades.fit(b.key,original(b.data),original(b.spatial),geometry);
  if(fit)siteFits.push([i,b.key,fit,{mesh:fit.geometry===geometry?b.mesh:mesh(fit.geometry)}]);
  continue;
 }
 if(Y.DiningSouthFacades.groups.has(b.key)){
  const m=base.meshes[b.mesh],geometry={v:original(m.buffer)};
  const fit=Y.DiningSouthFacades.fit(b.key,original(b.data),geometry);
  if(fit)siteFits.push([i,b.key,fit,{}]);
  continue;
 }
 if(Y.ZhihuaEastCourt.handles(b.key)){
  const fit=Y.ZhihuaEastCourt.fit(b.key,original(b.data));
  siteFits.push([i,b.key,fit,{mesh:mesh(fit.geometry)}]);continue;
 }
 if(b.key===Y.YannanSouthPaving.sourceKey||b.key==='recessFrametrue'||Y.ShaoyuanEastPortico.screenKeys.has(b.key)||Y.PhilosophyPorch.handles(b.key)||b.key===Y.ScienceTwoSouthPorch.shellKey||Y.PavilionEaves.handles(b.key)||Y.AlumniBridgeSite.body(b.key)||Y.AlumniBridgeSite.shared.has(b.key)||Y.WestGateRoad?.sourceKeys.has(b.key)||Y.OldBiologyEntry.sourceKeys.has(b.key)||(b.key!=='v30-box'&&Y.QiuNorthSteps?.handles(b.key))||b.key==='v30-v9-painted-diamond'||b.key===Y.QiuNorthPlaza.wheelKey||Y.WenshiEave.keys.has(b.key)||b.key===Y.CeremonialGateStonework.leafKey||b.key==='gate40-cap'||Y.CijiGate.warped.has(b.key)||Y.WestLakeFish.accepts(b.key)||Y.LinhuCourt.sourceKeys.has(b.key)||b.key.startsWith('047-')||Y.CentralLandmarks.tabletWingKeys.has(b.key)||b.key==='plane'||b.key==='cyl32_1'||b.key.startsWith('heritage31-stone-paving307-')||b.key==='heritage31-inscription-rock307'||Y.NewSunCourt.sourceKeys.has(b.key)||Y.HallCourtRoof.wingSkins.has(b.key)||Y.BellPavilion.sourceKeys.has(b.key)||Y.LuceCourt.plinthKeys.has(b.key)||b.key==='v30-footprint-base-144'||Y.TeachingCourtModel.sections.has(b.key)||b.key.startsWith('studentcenter46-west-')||b.key==='studentcenter46-east-front-upper-box'||b.key==='studentcenter46-east-front-lower-box'||b.key==='studentcenter46-stair-bridge-box'||b.key.startsWith('studentcenter195-rails145-steel-')||b.key==='hall45-entry-box'||b.key==='hall45-band151-stone'||b.key==='v30-flat-roof-45-hall-wings'||b.key==='hall45-band151-plaque'||b.key==='hall-octagon-proportion178-glass'||/^(?:history240-shell-|080-(?:court|garden)|008-court-grass-floor|studentcenter195-side-stairs-boundary-box|studentcenter46-main-door-box|studentcenter195-main-door-bottom-box)/.test(b.key)){
  const m=base.meshes[b.mesh],unique=original(m.buffer);let v=unique;
  if((b.key===Y.YannanSouthPaving.sourceKey||/^shaoyuan125-entry164-(?:screen-grille|door-frame|glass|pulls|return)$/.test(b.key)||b.key===Y.LinhuCourt.bambooLeafKey||b.key===Y.ScienceTwoSouthPorch.shellKey||Y.AlumniBridgeSite.body(b.key)||Y.WestGateRoad?.sourceKeys.has(b.key)||Y.CijiGate.warped.has(b.key)||b.key==='water-edge'||b.key==='water-252'||Y.WestLakeFish.bodyKeys.has(b.key)||Y.HallCourtRoof.wingSkins.has(b.key)||b.key==='studentcenter46-stair-bridge-box'||b.key==='v30-flat-roof-45-hall-wings'||b.key==='080-court-retaining-wall'||b.key.startsWith('080-garden-pool')||b.key.startsWith('studentcenter195-rails145-steel-'))&&m.indices){
   const buf=original(m.indices),I=m.indexType==='uint16'?Uint16Array:Uint32Array,ix=new I(buf.buffer,buf.byteOffset,m.vertexCount);
   v=new Float32Array(ix.length*8);for(let j=0;j<ix.length;j++)v.set(unique.subarray(ix[j]*8,ix[j]*8+8),j*8);
  }
  const g={v},rows=original(b.data);let fit=Y.CijiGate.fit(b.key,rows,g)||Y.WestLakeFish.fit(b.key,rows,g)||Y.LinhuCourt.fit(b.key,rows,g)||Y.StoneBoat.fit(b.key,rows)||S.fitMuseum(b.key,rows,g)||S.fitCourtyard(b.key,rows,g,b.key==='box'?original(b.spatial):null);
  if(Y.AlumniBridgeSite.shared.has(b.key))fit=Y.AlumniBridgeSite.fitShared(b.key,fit?.data||rows,fit?.spatial||original(b.spatial),fit?.geometry||g)||fit;
  if(b.key==='box'||b.key==='recessFrametrue')fit=residenceRows(b.key,fit?.data||rows,fit?.spatial||original(b.spatial),fit?.geometry||g);
  if(b.key==='box'){
   const west=Y.DiningWestFacades.fit(b.key,fit?.data||rows,fit?.spatial||original(b.spatial),fit?.geometry||g);
   if(west)fit={...fit,...west};
   const fence=Y.WusiCourtFence.fitBoxes(b.key,fit?.data||rows,fit?.spatial||original(b.spatial),fit?.geometry||g);
   if(fence)fit={...fit,...fence};
  }
  if(b.key==='cyl8_1'||b.key==='cyl32_1'||b.key==='plane'){
   const cords=S.filterPosts(b.key,fit?.data||rows,fit?.spatial||original(b.spatial));
   if(cords)fit={...fit,...cords,geometry:fit?.geometry||g};
  }
  if(fit){const info={mesh:fit.geometry===g?b.mesh:meshSubset(m,fit)};
   if(b.key==='water-252'){
    const added=fit.geometry.v.subarray(m.vertexCount*8);
    if(!m.waterBounds||added.length%24||!added.length||hash(bytes(fit.geometry.v.subarray(0,m.vertexCount*8)))!==m.hash)
     throw Error('The inlet must extend the complete original indexed lake');
    const lo=[Infinity,Infinity,Infinity],hi=[-Infinity,-Infinity,-Infinity];
    for(let j=0;j<added.length;j+=8)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],added[j+k]);hi[k]=Math.max(hi[k],added[j+k]);}
    const result=meshes[info.mesh-base.meshes.length];
    result.waterBounds=[...lo.map((x,k)=>Math.min(x,m.waterBounds[k])),...hi.map((x,k)=>Math.max(x,m.waterBounds[k+3]))];
    if(m.ranges)result.ranges=[...m.ranges,[m.vertexCount,added.length/8,...lo,...hi]];
   }
   if(fit.qualityLods){info.lods=fit.qualityLods.map(mesh);info.qualityRole=fit.qualityRole;}
   siteFits.push([i,b.key,fit,info]);
  }
 }
 if(b.key.startsWith('tree46-')){
  const rows=original(b.data),bounds=original(b.spatial),kept=S.filterTrees(b.key,rows,bounds);
  // Unique indexed vertices produce the same axis extrema as the expanded mesh.
  const fit=S.fitCrowns(b.key,kept?.data||rows,kept?.spatial||bounds,{v:original(base.meshes[b.mesh].buffer)})||kept;
  if(fit)revisedTrees.push([i,b.key,fit]);
 }
 if(b.key==='north336-rail-post'){const fit=S.filterPosts(b.key,original(b.data),original(b.spatial));if(fit)revisedPosts.push([i,b.key,fit]);}
 if(S.trimRule(b.key)&&base.meshes[b.mesh].hash===S.cubeKey){
  const spec=S.bevelSpec(b.key,original(b.data));if(spec)updates.push([i,{key:b.key,mesh:mesh(S.bevelBox(spec))}]);
 }
}
const libraryCanopy=base.buckets.find(b=>b.key===S.libraryCanopyKey);
const hillMesh=base.meshes[base.buckets.find(b=>b.key===Y.HonghuFloor.hillKey).mesh];
const hillIx=hillMesh.indices&&original(hillMesh.indices),HillIndex=hillMesh.indexType==='uint16'?Uint16Array:Uint32Array;
const southFloor=Y.HonghuFloor.sampler(original(hillMesh.buffer),
 hillIx&&new HillIndex(hillIx.buffer,hillIx.byteOffset,hillMesh.vertexCount));
// Apply the public building revisions after earlier shared-bucket and facade fits, while the
// coordinates are still in the same frame as the ordinary source-scene upload.
const fittedBuildingBuckets=new Map(siteFits.map(entry=>[entry[0],entry]));
for(let i=0;i<base.buckets.length;i++){
 const bucket=base.buckets[i];
 if(!Y.PublicBuildingDetails.handles(bucket.key))continue;
 const previous=fittedBuildingBuckets.get(i),source=base.meshes[bucket.mesh];
 // v30-box includes the earlier West Gate hinge and paint-panel fit.
 const earlier=bucket===gateBoxes?gateFit:previous?.[2];
 const rows=earlier?.data||original(bucket.data);
 const bounds=earlier?.spatial||original(bucket.spatial);
 let geometry;
 if(previous?.[3].mesh!==undefined&&previous[3].mesh!==bucket.mesh){
  geometry=previous[2].geometry;
 }else{
  const unique=original(source.buffer);
  if(source.indices){
   const ref=original(source.indices),Index=source.indexType==='uint16'?Uint16Array:Uint32Array;
   const index=new Index(ref.buffer,ref.byteOffset,source.vertexCount),v=new Float32Array(index.length*8);
   for(let n=0;n<index.length;n++)v.set(unique.subarray(index[n]*8,index[n]*8+8),n*8);
   geometry={v,detailWidth:source.detailWidth};
  }else geometry={v:unique,detailWidth:source.detailWidth};
 }
 const fit=Y.PublicBuildingDetails.fit(bucket.key,rows,bounds,geometry);
 if(!fit)continue;
 const info={...previous?.[3]};
 if(fit.geometry!==geometry)info.mesh=mesh(fit.geometry);
 if(bucket===gateBoxes){
  if(fit.geometry!==geometry)throw Error('A shared West Gate box fit must preserve the cube mesh');
  Object.assign(gateFit,fit);
 }else if(previous){previous[2]=fit;previous[3]=info;}
 else siteFits.push([i,bucket.key,fit,info]);
}
const westFrontTerrain={YY:{M:Y.M,Geo:Y.Geo}};
vm.runInNewContext(read('src/campus-terrain.js'),westFrontTerrain);
westFrontTerrain.YY.CampusTerrain.configure(JSON.parse(read('data/campus-relief.json')));
const siteCollector={terrain:westFrontTerrain.YY.CampusTerrain,add(key,g,m,colour,meta,uv=[0,0,1,1]){
 let group=groups.get(key);if(!group){group={g,rows:[]};groups.set(key,group);}
 group.rows.push(...m,...Y.M.color(colour),1,...meta,...uv);
}};
S.emit(siteCollector,base.campus.trees,base.campus.fenceRuns,original(base.buckets.find(b=>b.key===Y.CentralLandmarks.hallKey).data),gateRows,original(base.meshes[libraryCanopy.mesh].buffer),S.walkNetwork(base.campus.network),southFloor,original(base.buckets.find(b=>b.key==='box').data));
Y.ZhibeiziWestFrontage.emit(siteCollector,westFrontTerrain.YY.CampusTerrain);
Y.ChangchunFootbridge.emit(siteCollector,westFrontTerrain.YY.CampusTerrain);
Y.WestShoreLitter.emit(siteCollector,westFrontTerrain.YY.CampusTerrain);
Y.StanfordNorthRoomPlates.emit(siteCollector);
Y.SecondTennisBoundary.emit(siteCollector,base.campus.fenceRuns,westFrontTerrain.YY.CampusTerrain);
const gableHall291=base.buckets.find(b=>b.key==='291-source-brick-walls');
require('./zhibeizi-gable-foot.cjs')(Y,groups,original(gableHall291.data));
if(groups.get('boya-first-storey-lattice')?.rows.length!==4*28)throw Error('Missing four first-storey Boya lattice windows');
if(groups.get('west-gate-landscape-reserve')?.rows.length!==4*28)throw Error('Missing the two West Gate painted fields');
if(groups.get(Y.WestGateDrums.key)?.rows.length!==56)throw Error('Missing paired West Gate door drums');
for(const [key,group] of groups){
 const g=group.g,b={key,mesh:mesh(g,key==='wusi-basket-hanging-net'?g.detailWidth:0),count:group.rows.length/28};
 if(g.plantSeasons)b.plantSeasons=g.plantSeasons;
 if(g.qualityLods){b.lods=g.qualityLods.map(mesh);b.qualityRole=g.qualityRole;b.qualityMetric=g.qualityMetric||0;}
 buckets.push(b);
}
flush();kind='instances';
function instanceRefs(rows,spatial){const d=bytes(rows),s=bytes(spatial);return{data:append(d),spatial:append(s),dataHash:hash(d),spatialHash:hash(s)};}
// This one existing 2.63 MB instance stream already exceeds the 1.5 MB
// grouping target. Keep its replacement isolated and bounded by its input size.
flush();
const gateData=bytes(gateFit.data),gateSpatial=bytes(gateFit.spatial);
const gateRef=append(gateData,gateRows.byteLength);flush();
updates.push([base.buckets.indexOf(gateBoxes),{key:gateBoxes.key,count:gateFit.count,
 data:gateRef,spatial:append(gateSpatial),dataHash:hash(gateData),spatialHash:hash(gateSpatial)}]);
for(const [i,key,f,m] of siteFits){
 // The inherited box stream remains larger than the normal grouping limit
 // after removing only the original Alumni Bridge railing instances.
 if(key==='box'&&f.data.byteLength>limit){
  const d=bytes(f.data),s=bytes(f.spatial),source=base.buckets[i];
  flush();const data=append(d,source.data.length*4);flush();
  const spatial=append(s,source.spatial.length*4);flush();
  updates.push([i,{key,...m,count:f.count,data,spatial,dataHash:hash(d),spatialHash:hash(s)}]);
 }else updates.push([i,{key,...m,count:f.count,...instanceRefs(f.data,f.spatial)}]);
}
for(const [i,key,f] of [...revisedTrees,...revisedPosts])updates.push([i,{key,count:f.count,...instanceRefs(f.data,f.spatial)}]);
for(const b of buckets){const v=groups.get(b.key),d=new Float32Array(v.rows);Object.assign(b,instanceRefs(d,Y.Visibility.prepare(d,{v:new Float32Array(v.g.v)})));}
flush();
// Append the four east facade streams and their short return after the
// existing site chunks. All five keep the original shared cube mesh.
const officeRows=S.honghuOfficeFrontRows(key=>original(base.buckets.find(b=>b.key===key).data));
for(const [key,rows] of officeRows){
 const i=base.buckets.findIndex(b=>b.key===key),b=base.buckets[i];
 if(!b||base.meshes[b.mesh].hash!==S.cubeKey||updates.some(([n])=>n===i))throw Error('Unexpected native Red Lake facade '+key);
 const source=original(b.data);
 for(let j=21;j<source.length;j+=28)if(source[j]!==337)throw Error('Unexpected shared Red Lake facade '+key);
 const data=new Float32Array(rows),geometry={v:original(base.meshes[b.mesh].buffer)};
 updates.push([i,{key,count:data.length/28,...instanceRefs(data,Y.Visibility.prepare(data,geometry))}]);
}
flush();
const patch={parent:base.sourceHash,sourceHash:hash([base.sourceHash,eastGatePlaque,read('src/dining-west-facades.js'),read('src/nongyuan-treads.js'),read('src/nongyuan-focus.js'),read('src/jiayuan-focus.js'),read('src/yannan-focus.js'),read('src/xueyi-focus.js'),read('src/xuewu-focus.js'),read('src/jiayuan-plaza-focus.js'),read('src/jiayuan-north-terrace.js'),read('src/jiayuan-north-planting.js'),read('src/xuewu-east-court.js'),read('src/dining-focus.js'),read('src/yannan-hall-court.js'),read('src/teaching-one-north.js'),read('src/teaching-two-west.js'),read('src/teaching-court-facades.js'),read('src/geology-teaching-entry.js'),read('src/shaoyuan-restaurant-front.js'),read('src/yiyuan-east-windows.js'),read('src/canteen-fronts.js'),read('src/teaching-street-details.js'),read('src/chengfu-entrance-letters.js'),read('src/cai-portrait-surface.js'),read('src/cai-portrait-finish.js'),read('src/li-portrait-finish.js'),read('src/office-qilin-carving.js'),read('src/office-qilin-finish.js'),read('src/cervantes-manuscript.js'),read('src/east-lion-collar.js'),read('src/beigong-west-stairs.js'),read('src/zhai-courtyard-trees.js'),read('src/science-two-lawn-trees.js'),read('src/yingjie-plaza-trees.js'),read('src/jiayuan-street-trees.js'),read('src/qiudeba-lawn-tree.js'),read('src/xueyi-east-flowers.js'),read('src/beigong-garden.js'),read('src/science-one-north-hedge.js'),read('src/campus-road-junctions.js'),read('src/xiaoyun-paths.js'),read('src/langrun-north-footbridge.js'),read('src/langrun-north-path.js'),read('src/union-east-plaques.js'),read('src/union-north-court.js'),read('src/union-north-front.js'),read('src/pond-terrain-profile.js'),read('src/water244-details.js'),read('src/water358-details.js'),read('src/jingchun-pond-bank.js'),read('src/jingchun-lotus.js'),read('src/weiming-bridges310.js'),read('src/water-crossing-contact.js'),read('src/weiming-stone-crossings.js'),read('src/weiming-bridge-banks.js'),read('src/union-east-entry.js'),read('src/changchun-footbridge.js'),read('src/west-shore-litter.js'),read('src/second-tennis-boundary.js'),read('src/stanford-north-room-plates.js'),read('src/nongyuan-south-porch.js'),read('src/nongyuan-roof-volumes.js'),read('src/science-two-upper-eaves.js'),read('src/science-court-roofs.js'),read('src/science-two-east-passage.js'),read('src/science-two-east-facade.js'),read('src/science-teaching-east-steps.js'),read('src/science-teaching-east-entry.js'),read('src/science-teaching-east-wings.js'),read('src/science-teaching-roof.js'),read('src/science-teaching-east-yard.js'),read('src/science-teaching-east-planting.js'),read('src/science-two-east-inscription.js'),read('src/science-two-parked-bicycle.js'),read('src/science-two-east-forecourt.js'),read('src/yingjie-entrance-front.js'),read('src/yingjie-plaza-route.js'),read('src/yingjie-plaza-ground.js'),read('src/science-two-observatory.js'),read('src/science-one-west-front.js'),read('src/athletic-field-access.js'),read('src/west-shore-footpath.js'),read('src/west-path-broadleaf.js'),read('src/honghu-west-rail.js'),read('src/honghu-office-front.js'),read('src/beigong-north-rail.js'),read('src/beigong-porch.js'),read('src/east-frontage-paving.js'),read('src/southeast-gate-shelters.js'),read('src/south-gate-roundel.js'),read('src/south-gate-station-eaves.js'),read('src/ceremonial-gate-stonework.js'),read('src/campus-perimeter-finishes.js'),read('src/perimeter-masonry-details.js'),read('src/south-gate-frontage-paving.js'),read('src/east-frontage-verge.js'),read('src/west-south-street-approaches.js'),read('src/east-street-approaches.js'),read('src/jinguang-facade-letters.js'),read('src/academic-facade-inscriptions.js'),read('src/fang-west-pier-details.js'),read('src/residence-number-plaques.js'),read('src/heritage-signs.js'),read('src/sports-venue-signs.js'),read('src/wusi-running-hall.js'),read('src/service-building-signs.js'),read('src/courtyard-building-signs.js'),read('src/research-entrance-signs.js'),read('src/lau-hing-west-inscription.js'),...facadeSignSources.map(name=>read('src/'+name+'.js')),read('src/public-building-details.js'),read('src/dining-south-facades.js'),read('src/zhibeizi-wall-fields.js'),read('src/zhibeizi-west-frontage.js'),read('src/building004-v46.js'),read('src/liushui-south-ground.js'),read('src/campus-terrain.js'),read('data/campus-relief.json'),read('src/weixiu-residence-floors.js'),read('tools/weixiu-residence-rows.cjs'),read('tools/zhibeizi-gable-foot.cjs'),read('src/architecture-v30.js'),read('src/legacy/landmarks.js'),westGatePaint,survey,finishes,shapes,lettering,museumStrokes,studentInk,northInk,entranceSigns,shoreStone,langrunStrokes,cijiPlaque,streetProfile,willowWaterOffset,read('src/qiu-north-facade.js'),read('src/qiu-north-steps.js'),read('src/qiu-west-ramp.js'),read('src/jingyuan-three-entry.js'),read('src/jingyuan-four-gate.js'),read('src/haiyantang-display.js'),read('src/old-biology-entry.js'),read('src/changchun-dining-west.js'),read('src/dining-hall-frontages.js'),read('src/shaoyuan-east-portico.js'),read('src/science1-west-entry15.js'),read('src/science-one-forecourt.js'),read('src/science-two-south-porch.js'),read('src/philosophy-porch.js'),read('src/west-gate-road.js'),read('src/alumni-bridge-site.js'),read('src/kangqiao-bank-plants.js'),read('src/minghe-pond.js'),read('src/kangqiao-channel.js'),read('src/jingchun-road-shoulder.js'),read('src/honghu-marker.js'),read('src/honghu-floor.js'),read('src/honghu-woodland.js'),read('src/pavilion-north-terrace.js'),read('src/pavilion-north-rail.js'),read('src/pavilion-eaves.js'),read('src/pavilion-north-planting.js'),read('src/qiu-north-plaza.js'),read('src/qiu-plaza-routes.js'),read('src/districts-v37.js'),read('src/nongyuan-north-arrival.js'),read('src/campus-arrivals.js'),read('src/boya-windows.js'),read('src/wenshi-eave.js'),read('src/westgate-drums.js'),read('src/snow-memorial.js'),read('src/li-memorial-court.js'),read('src/langrun-garden.js'),read('src/langrun-crossings.js'),read('src/ciji-gate.js'),read('src/ciji-willow-bank.js'),read('src/willow-west-shore.js'),read('src/hall-stage-roof.js'),read('src/hall-court-roof.js'),read('src/hall45-entry.js'),read('src/bell-pavilion.js'),read('src/luce-court.js'),read('src/central-landmarks.js'),read('src/new-sun-north-court.js'),read('src/new-sun-court.js'),read('src/campus-terrain.js'),read('src/teaching-courtyard.js'),read('src/hall45-entry.js'),read('src/kaiyuan-xiezhi.js'),read('src/teaching-health-walk.js'),read('src/wusi-track-apron.js'),read('src/zhihua-east-court.js'),read('src/zhihua-west-paving.js'),read('src/wusi-court-fence.js'),read('src/heren-east-entry.js'),read('src/yiyuan-entrance.js'),read('src/shaoyuan-four-lobby.js'),read('src/academic-yard-plaque.js'),read('src/academic-yard-boundaries.js'),read('src/wusi-field-entry.js'),read('src/weixiu-east-range.js'),read('src/sackler-sundial.js'),read('src/qianlong-poem-stele.js'),read('src/yannan-flower-steles.js'),read('src/yannan-south-paving.js'),read('src/yannan51-west-gable.js'),read('src/wusi-crowns.js'),read('src/yannan-perimeter319.js'),read('src/yannan-roadside.js'),read('src/lianda-stele-seat.js'),read('src/stone-boat.js'),read('src/west-lake-fish.js'),read('src/building050-v46.js'),read('src/linhu-court.js'),read('src/jingyuan170-details.js'),read('src/jingyuan-gate-garden.js'),read('src/island-upper-path.js'),read('src/island-entry-lamps.js'),read('src/island-entry-steps.js'),read('src/island-bridge-stonework.js'),read('src/site-fabric.js'),read('src/trees-v46.js'),fs.readFileSync(__filename,'utf8'),...chunks.map(c=>c.sha256)].join('\n')),
 meshOffset:base.meshes.length,chunkOffset:base.chunks.length,meshes,buckets,updates,chunks,stats:{...base.stats}};
// Bake contiguous material runs once. The two decode workers use a shared small
// palette after verifying the original payload; no live colour matching on startup.
const merged=new Map(updates),colourIds=new Map(),colours=[];
for(let i=0;i<base.buckets.length+buckets.length;i++){
 const b=i<base.buckets.length?{...base.buckets[i],...merged.get(i)}:buckets[i-base.buckets.length];
 const src=original(b.data),display=src.slice();S.paint(b.key,display);
 const a=new Uint32Array(src.buffer,src.byteOffset,src.length),x=new Uint32Array(display.buffer),runs=[];
 let previous=-1,last=-2;
 for(let j=0;j<x.length;j+=28){
  const q=j+16;
  if(a[q]===x[q]&&a[q+1]===x[q+1]&&a[q+2]===x[q+2]&&a[q+3]===x[q+3])continue;
  const colour=[x[q],x[q+1],x[q+2],x[q+3]],key=colour.join(',');
  if(!colourIds.has(key)){colourIds.set(key,colours.length);colours.push(colour);}
  const k=colourIds.get(key),n=j/28;
  if(previous===k&&n===last+1)runs[runs.length-2]++;
  else runs.push(n,1,k);
  previous=k;last=n;
 }
 if(!runs.length)continue;
 if(i>=base.buckets.length)b.finishRuns=runs;
 else if(merged.has(i))merged.get(i).finishRuns=runs;
 else updates.push([i,{key:b.key,finishRuns:runs}]);
}
patch.scienceTwoLawn=true;patch.yingjiePlazaTrees=true;patch.jiayuanStreetTrees=true;patch.qiudebaLawnTree=true;patch.wusiCourtFence=true;patch.yardBoundaries=true;patch.siteColours=colours;patch.heightFits={195:westRidge};
const effective=S.apply(base,patch);
for(const k of ['instances','triangles'])effective.stats[k]=effective.buckets.reduce((sum,b)=>sum+(k==='instances'?b.count:b.count*effective.meshes[b.mesh].vertexCount/3),0);
const lawnTrees=[...Y.ScienceTwoLawnTrees.records(),...Y.YingjiePlazaTrees.records(),...Y.JiayuanStreetTrees.records(),...Y.QiudebaLawnTree.records()];
let lawnRows=0;
for(const tree of lawnTrees){
 if(base.campus.trees.some(t=>t.id===tree.id)||base.campus.registryIds.includes(tree.id))throw Error('Lawn tree identifier collision');
 const prefix='tree46-'+tree.type+'-'+tree.id%6+'-';
 for(const part of (tree.type==='cypress'?['wood']:['wood','light','shade'])){
  const fit=revisedTrees.find(([,key])=>key===prefix+part)?.[2];
  const count=fit?.data.filter((owner,i)=>i%28===21&&owner===tree.id).length;
  if(count!==1)throw Error('Incomplete fitted tree '+tree.id);
  lawnRows+=count;
 }
 if(tree.type==='cypress')for(const part of ['inner','outer']){
  const rows=groups.get('science2-lawn-evergreen-'+part)?.rows;
  if(!rows||rows.filter((owner,i)=>i%28===21&&owner===tree.id).length!==1)throw Error('Missing Science Two evergreen foliage');
 }
}
if(groups.get('office-ginkgo-broad-3-wood')?.rows[21]!==850266||revisedTrees.reduce((s,[i,,f])=>s+base.buckets[i].count-f.count,0)!==(JSON.parse(survey).willows.length+Y.WusiCrowns.profiles.size+1)*3+1-lawnRows)throw Error('Incomplete fitted tree replacement');
for(const part of ['wood','shade','light']){
 const rows=groups.get('tree46-spreading-6-'+part)?.rows;
 if(rows?.length!==28||rows[21]!==850242)throw Error('Missing western footpath tree '+part);
}
fs.writeFileSync(path.join(dir,'site-effective.json'),JSON.stringify(effective));
fs.writeFileSync(path.join(dir,'site-layout.js'),'YY.EastGatePlaque='+eastGatePlaque.trim()+';\nYY.WestGatePaintedScenes='+westGatePaint.trim()+';\nYY.CijiPlaque='+cijiPlaque.trim()+';\nYY.LangrunNameStrokes='+langrunStrokes.trim()+';\nYY.Science3EastLettering='+lettering.trim()+';\nYY.MuseumInscriptionStrokes='+museumStrokes.trim()+';\nYY.NewSunInscription='+studentInk.trim()+';\nYY.NewSunNorthInscription='+northInk.trim()+';\nYY.NewSunEntranceSigns='+entranceSigns.trim()+';\nYY.WeimingStoneFace='+shoreStone.trim()+';\nYY.SiteFabric.configure('+survey.trim()+','+finishes.trim()+','+shapes.trim()+','+streetProfile+','+willowWaterOffset+');\nYY.SCENE_PACKAGE46=YY.SiteFabric.apply(YY.SCENE_PACKAGE46,'+JSON.stringify(patch)+');');
process.stdout.write(JSON.stringify({pinned}));
