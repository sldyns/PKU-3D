/* A separate instance cache fits mature grove structure to satellite canopy heights.
   Each new group reuses the complete wood, light and shade meshes of a local tree. */
(function(Y){'use strict';
// Four native components make up the two older office conifers: shared
// branch cylinders, shared tapered trunks and one seeded crown per tree.
const officeKeys=new Set(['cyl8_1','cyl10_0.45','conifer42-needles-805420','conifer42-needles-805421']);
function handles(key){return key.startsWith('tree46-')||officeKeys.has(key);}
function layout(survey,trees,elevation){
 const byId=new Map(trees.map(t=>[t.id,t])),fits=new Map();
 function original(id){const t=byId.get(id);if(!t||!(t.height>0))throw Error('Unknown canopy template');let f=fits.get(id);if(!f){f={source:t,height:t.height,extra:[]};fits.set(id,f);}return f;}
 for(const [id,quarters] of survey.heights)original(id).height=quarters/4;
 const added=survey.crowns.map(([template,x,z,quarters,observation],i)=>{
  const f=original(template),height=quarters/4,id=850000+i;
  if(byId.has(id))throw Error('Canopy identifier collision');
  const t={id,point:[x,z],height,type:f.source.type,crownRadius:(f.source.crownRadius??f.source.height*.5)*height/f.source.height,trunkRadius:(f.source.trunkRadius||f.source.height*.027)*height/f.source.height,
   zone:'canopy-survey',zoneLabel:'卫星树冠覆盖区',basis:observation||'2019 年卫星树冠高度推断的冠群，树干位置与树种为景观近似'};
  const group={id,x,y:elevation(x,z),z,height};
  if(observation)group.registrationOrder=id;
  f.extra.push(group);return t;
 });
 // Repeat-imagery crowns outside the campus CHM window retain independent IDs
 // and optical canopy-height estimates. The template is a shape, not a species record.
 const observedIds=new Set(added.map(t=>t.id));
 for(const area of [survey.weixiu,survey.changchun,survey.academicYard,survey.southeastFrontage,survey.northeastFrontage])for(const row of area?.trees||[]){
  const {id,template,point,height,templateScale,crownDiameter,evidence,rootUncertainty}=row;
  if(!Number.isInteger(id)||id<870000||id>=880000||byId.has(id)||observedIds.has(id))
   throw Error('Invalid observed canopy identifier');
  if(!Array.isArray(point)||point.length!==2||!point.every(Number.isFinite)||
     !(height>0&&templateScale>0&&crownDiameter>0&&rootUncertainty>0)||
     !Array.isArray(evidence)||!evidence.length||evidence.some(key=>!area.sources[key]))
   throw Error('Invalid observed canopy evidence');
  const f=original(template),[x,z]=point;
  if(!['broad','spreading'].includes(f.source.type)&&!(area.fitCrownDiameter&&f.source.type==='upright'))throw Error('Unexpected observed canopy form');
  observedIds.add(id);
  const group={id,x,y:elevation(x,z),z,height:templateScale};
  if(area.fitCrownDiameter)group.radial=crownDiameter/(2*f.source.crownRadius);
  if(row.siteObservation)group.registrationOrder=added.length;
  f.extra.push(group);
  added.push({id,point,height,type:f.source.type,crownRadius:crownDiameter/2,
   trunkRadius:area.fitCrownDiameter?(f.source.trunkRadius||f.source.height*.027)*group.radial:
    (f.source.trunkRadius||f.source.height*.027)*templateScale/f.source.height,
   species:null,rootUncertaintyM:rootUncertainty,observationKey:row.observationKey,
   zone:area.zone||'weixiu-observed',zoneLabel:row.siteObservation?(area.zoneLabel||'蔚秀园')+row.siteObservation.name:'蔚秀园池岸树冠',rootEvidence:evidence,
   basis:row.siteObservation?row.siteObservation.interpretation+row.siteObservation.rootBasis:
    '多季影像支持阔叶冠域，树高取自光学冠高模型。树根位置按冠域拟合，单株树种未定。'});
 }
 const office=new Map();
 for(const observed of survey.officeFront?.trees||[]){
  const source=byId.get(observed.id);
  if(!source||source.zone!=='office-photo42'||source.type!=='conifer')throw Error('Unknown office conifer');
  office.set(observed.id,{source,observed,fromY:elevation(...source.point),toY:elevation(...observed.point)});
 }
 const adjusted=trees.map(t=>{
  const observation=office.get(t.id);
  if(observation)return {...t,...observation.observed,basis:survey.officeFront.basis,source:survey.officeFront.source};
  const f=fits.get(t.id);if(!f||f.height===t.height)return t;const scale=f.height/t.height;return {...t,height:f.height,crownRadius:(t.crownRadius??t.height*.5)*scale,trunkRadius:(t.trunkRadius||t.height*.027)*scale,basis:'原有树带落点，冠层高度参考 2019 年卫星估计；单株树高与树种为景观近似'};});
 return {fits,office,trees:adjusted.concat(added)};
}
function fitOfficeTrees(plan,key,data,spatial){
 let rows=null,bounds;
 for(let i=0;i<data.length;i+=28){
  const f=plan.office.get(data[i+21]);if(!f)continue;
  if(!rows){rows=new Float32Array(data);bounds=new Float32Array(spatial);}
  const {source,observed}=f,h=source.height,trunk=key==='cyl10_0.45';
  // The existing seeded foliage spans about .134–1.057 of its nominal
  // height and .435 across. Move low branches with those same needles.
  const vertical=trunk?observed.height/(1.057*h):(observed.height-observed.crownBase)/(.923*h);
  const radial=trunk?observed.trunkRadius/(.25+h*.012):2*observed.crownRadius/(.435*h);
  const lift=trunk?0:observed.crownBase-.134*h*vertical;
  const from=[source.point[0],f.fromY,source.point[1]],to=[observed.point[0],f.toY+lift,observed.point[1]];
  const j=i/28*5,scale=[radial,vertical,radial];
  for(let k=0;k<3;k++){
   for(const col of [0,4,8])rows[i+col+k]*=scale[k];
   rows[i+12+k]=to[k]+(data[i+12+k]-from[k])*scale[k];
   bounds[j+k]=to[k]+(spatial[j+k]-from[k])*scale[k];
  }
  // The north leader leans towards the door in the unmirrored works photo.
  // Apply the same lean to wood and needles, rotating neither tree around the axis.
  const shear=observed.tipOffsetZ/observed.height;
  for(const col of [0,4,8])rows[i+col+2]+=shear*rows[i+col+1];
  rows[i+14]+=shear*(rows[i+13]-f.toY);
  bounds[j+2]+=shear*(bounds[j+1]-f.toY);
  const stretch=Math.max(radial,vertical)*(1+Math.abs(shear));
  bounds[j+3]=(spatial[j+3]-1.2)*stretch+1.201;
  bounds[j+4]=spatial[j+4]*stretch;
 }
 return rows?{data:rows,spatial:bounds,count:rows.length/28}:null;
}
function fitBucket(plan,key,data,spatial){
 if(plan?.office?.size&&officeKeys.has(key))return fitOfficeTrees(plan,key,data,spatial);
 if(!plan||!key.startsWith('tree46-'))return null;
 let extra=0,changed=false;for(let i=0;i<data.length;i+=28){const fit=plan.fits.get(data[i+21]);if(fit){extra+=fit.extra.length;changed=changed||fit.height!==fit.source.height||fit.extra.length>0;}}
 if(!changed)return null;
 const count=data.length/28,instances=new Float32Array((count+extra)*28),bounds=new Float32Array((count+extra)*5);instances.set(data);bounds.set(spatial);
 let tail=count;
 // Later bank observations must append after every previously registered instance,
 // including groups whose template occurs later in this same draw bucket.
 const later=[];
 function write(index,at,scale,x,y,z,id,radial=scale){
  const src=index*28,dst=at*28,s=index*5,b=at*5;
  if(index!==at)instances.set(data.subarray(src,src+28),dst);
  for(let col=0;col<12;col++)instances[dst+col]=data[src+col]*(col%4===0||col%4===2?radial:scale);
  if(radial!==scale&&!key.endsWith('-wood'))instances[dst+19]=7; // inverse-transpose foliage normals
  instances[dst+12]=x;instances[dst+13]=y;instances[dst+14]=z;instances[dst+21]=id;
  for(let j=0;j<3;j++)bounds[b+j]=instances[dst+12+j]+(spatial[s+j]-data[src+12+j])*(j===1?scale:radial);
  // Visibility.prepare adds a fixed wind allowance after transforming the box.
  bounds[b+3]=(spatial[s+3]-1.2)*Math.max(scale,radial)+1.201;bounds[b+4]=spatial[s+4]*Math.max(scale,radial);
 }
 for(let i=0;i<count;i++){const at=i*28,id=data[at+21],f=plan.fits.get(id);if(!f)continue;
  if(f.height!==f.source.height)write(i,i,f.height/f.source.height,data[at+12],data[at+13],data[at+14],id);
  for(const t of f.extra){
   if(t.registrationOrder!==undefined)later.push({index:i,tree:t,scale:t.height/f.source.height});
   else write(i,tail++,t.height/f.source.height,t.x,t.y,t.z,t.id);
  }
 }
 later.sort((a,b)=>a.tree.registrationOrder-b.tree.registrationOrder);
 for(const {index,tree,scale} of later)write(index,tail++,scale,tree.x,tree.y,tree.z,tree.id,tree.radial);
 return {data:instances,spatial:bounds,count:tail};
}
function applyPackage(base,patch,survey,elevation){
 if(base.canopySource===patch.sourceHash)return base;
 if(base.sourceHash!==patch.parent||patch.chunkIndex!==base.chunks.length)throw Error('Canopy cache does not match the campus scene');
 const plan=layout(survey,base.campus.trees,elevation),buckets=base.buckets.slice();
 for(const [i,record] of patch.buckets){if(buckets[i].key!==record.key)throw Error('Canopy cache bucket mismatch');buckets[i]={...buckets[i],...record};}
 return {...base,sourceHash:patch.sourceHash,canopySource:patch.sourceHash,buckets,chunks:[...base.chunks,patch.chunk],campus:{...base.campus,trees:plan.trees,treeCount:plan.trees.length},stats:{instances:base.stats.instances+patch.instances,triangles:base.stats.triangles+patch.triangles},packedStats:{...base.packedStats,compressedBytes:base.packedStats.compressedBytes+patch.chunk.bytes}};
}
function buildFallback(engine,build){
 if(!Y.CanopySurvey.survey)return build(engine);
 // The source builder supplies the same original tree list as the frozen base.
 // Collect once, then publish the fitted instances in the normal upload pass.
 const upload=engine.upload,own=Object.hasOwn(engine,'upload');let campus;
 engine.upload=()=>{};
 try{campus=build(engine);}finally{if(own)engine.upload=upload;else delete engine.upload;}
 const plan=layout(Y.CanopySurvey.survey,campus.trees,Y.Landscape42.elevation);
 const network=Y.SiteFabric?.walkNetwork(campus.network)??Y.QiuPlazaRoutes?.extend(campus.network)??campus.network;
 if(Y.SiteFabric)Y.SiteFabric.emit(engine,plan.trees,campus.fenceRuns,undefined,undefined,undefined,network);
 Y.ZhibeiziWestFrontage?.emit(engine);
 for(const site of [Y.SacklerSundial,Y.AlumniSpring,Y.QianlongStele,Y.KaiyuanXiezhi,Y.WeixiuEastRange])if(site)campus.registry.set(site.feature.properties.pickId,site.feature);
 const trees=Y.SiteFabric?Y.SiteFabric.treesWithForms(plan.trees):plan.trees;
 if(Y.SiteFabric&&Y.ScienceTwoLawnTrees)trees.push(...Y.ScienceTwoLawnTrees.records());
 if(Y.SiteFabric&&Y.YingjiePlazaTrees)trees.push(...Y.YingjiePlazaTrees.records());
 if(Y.SiteFabric&&Y.JiayuanStreetTrees)trees.push(...Y.JiayuanStreetTrees.records());
 if(Y.SiteFabric&&Y.QiudebaLawnTree)trees.push(...Y.QiudebaLawnTree.records());
 Y.CanopyBranches?.configure(trees,Y.CAMPUS.features.find(f=>f.properties.id==='precinct/531'));
 engine.canopyPlan={...plan,fenceRuns:campus.fenceRuns};
 try{upload.call(engine);}finally{delete engine.canopyPlan;}
 const runs=Y.WusiCourtFence?.align(campus.fenceRuns)??campus.fenceRuns;
 return {...campus,fenceRuns:Y.SiteFabric?.alignYardBoundaries?.(runs)??runs,network,trees,treeCount:trees.length};
}
Y.CanopySurvey={layout,handles,fitBucket,applyPackage,buildFallback};
})(YY);
