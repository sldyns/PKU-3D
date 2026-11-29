'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),read=name=>fs.readFileSync(path.join(app,name),'utf8');
const ctx=vm.createContext({YY:{},Float32Array,Set,Map});
for(const name of ['data','math','geometry','models','footprints','network','visibility','architecture-adapter','architecture-v30','landscape-v42','trees-v46','campus-terrain','ciji-gate','ciji-willow-bank','willow-west-shore','site-fabric']){
 vm.runInContext(read('src/'+name+'.js'),ctx,{filename:name});
}
const Y=ctx.YY,S=Y.SiteFabric,F=Y.Footprints,T=Y.CampusTerrain,fit=JSON.parse(read('data/site-survey.json'));
const sources=fit.willowRoots.filter(r=>[800011,800422].includes(r[0]));
const subjects=[[800249,-197.28434303155728,-147.23113510295565,15.25],[850252,-193,-173,18]];
const rows=[...subjects,...sources].map(([id,x,z,height])=>({id,point:[x,z],height}));
const lake=Y.CAMPUS.features.find(f=>f.properties.pickId===252);
const routes=Y.CAMPUS.features.filter(f=>f.properties.kind==='road'&&f.geometry.type==='LineString').flatMap(f=>{
 const points=f.geometry.coordinates;
 return points.slice(1).map((b,i)=>({a:points[i],b,r:f.properties.width/2+.35})).filter(s=>[s.a,s.b].some(([x,z])=>x>-235&&x<-150&&z>-200&&z<-120));
});
Y.CAMPUS.features=Y.CAMPUS.features.filter(f=>f===lake||f.properties.id==='precinct/531');
S.configure({willows:rows.map(t=>t.id),willowRoots:sources,court:fit.court,roofFactors:[],pavements:[],stepRuns:[],curbs:[]},{});
T.configure(JSON.parse(read('data/campus-relief.json')));
const native=new Map();
S.emit({add(key,geometry,matrix,col,meta){
 if(!key.startsWith('site-willow-'))return;
 const parts=native.get(meta[1])||[];parts.push({key,geometry,matrix,colour:col});native.set(meta[1],parts);
}},rows,[]);
test('the two stone-bank willows reuse complete existing three-tier trees about their original collars',()=>{
 const desc=S.treesWithForms(rows);
 for(const [id,donor] of [[800249,800422],[850252,800011]]){
  const target=native.get(id),original=native.get(donor),row=rows.find(t=>t.id===id),registered=desc.find(t=>t.id===id);
  assert.equal(target.length,3);assert.deepEqual(target.map(t=>t.key),original.map(t=>t.key));
  assert.ok(target.every((t,i)=>t.geometry===original[i].geometry&&t.geometry.qualityLods.length===2));
  assert.deepEqual(registered.point,row.point);assert.equal(registered.height,row.height);
  assert.equal(registered.type,'willow');assert.ok(registered.crownRadius>15);
  for(const {matrix:m} of target){
   assert.equal(m[12],Math.fround(row.point[0]));assert.equal(m[14],Math.fround(row.point[1]));
   assert.equal(m[13],Math.fround(Y.Landscape42.elevation(...row.point)));assert.equal(m[5],row.height);
  }
 }
});

test('only the autumn foliage of the two inlet willows uses the observed inner and outer colours',()=>{
 for(const [id] of subjects){
  const foliage=native.get(id).filter(part=>!part.key.endsWith('-wood'));
  assert.deepEqual(foliage.map(part=>part.colour),['#6a874d','#809b59']);
 }
 const renderer=read('src/engine.js'),guard='if(vId==800249.||vId==850252.)';
 assert.equal(renderer.split(guard).length,2);
 const autumn=renderer.split('if(mat==45.){if(uSeason>1.5&&uSeason<2.5){')[1].split('if(vId==800011.)')[0];
 assert.ok(autumn.indexOf('if(form==6.)')>=0&&autumn.indexOf(guard)>autumn.indexOf('if(form==6.)'));
 const inlet=autumn.split(guard)[1].split('}')[0];
 for(const rgb of ['101.,116.,73.','146.,146.,80.','106.,120.,80.','141.,145.,84.','106.,135.,77.','128.,155.,89.']){
  assert.ok(inlet.includes('vec3('+rgb+')'));
 }
 assert.ok(inlet.includes('inner=vColor.b<72./255.'));
 const crownRamp=renderer.match(/vColor\.rgb\*=mix\(vec3\([^,]+,[^,]+,([.\d]+)\),vec3\([^,]+,[^,]+,([.\d]+)\),crown\)/);
 assert.ok(crownRamp,'vertex colour variation must preserve the leaf-layer discriminator');
 const endpoints=crownRamp.slice(1).map(Number);
 assert.ok(77*Math.max(...endpoints)<72&&89*Math.min(...endpoints)>72);
});
test('water-facing ends span several heights while all three detail levels clear the adjacent walking strip',()=>{
 const water=T.objectHeight(252,...lake.properties.centre)+.5;
 for(const [id] of subjects){
  const part=native.get(id).find(p=>p.key.endsWith('-light')),m=part.matrix,ground=T.objectHeight(id,m[12],m[14]);
  for(const layer of [part.geometry,...part.geometry.qualityLods]){
   const wet=[],dry=[];const v=layer.v;
   for(let i=0;i<v.length;i+=8){
    if(v[i+7]!==-7)continue;
    const [x,y,z]=Y.M.apply(m,[v[i],v[i+1],v[i+2],1]),p=[x,z];
    if(F.inside(p,lake.geometry))wet.push(ground+y-water);
    if(routes.some(({a,b,r})=>F.distSegment(p,a,b)<r))dry.push(ground+y-T.ground(x,z));
   }
   assert.ok(wet.length>10);assert.ok(Math.min(...wet)>.03&&Math.min(...wet)<.65,'water height '+id+' '+Math.min(...wet));
   assert.ok(Math.max(...wet)-Math.min(...wet)>1.2);
   assert.ok(dry.length>0&&Math.min(...dry)>2.05,'walking clearance '+id+' '+Math.min(...dry));
  }
 }
});

test('the prepared visibility sphere encloses each branch and leaf in all three detail levels',()=>{
 for(const [id] of subjects)for(const part of native.get(id)){
  const row=new Float32Array(28);row.set(part.matrix);
  const [x,y,z,r]=Y.Visibility.prepare(row,part.geometry);
  for(const layer of [part.geometry,...part.geometry.qualityLods]){
   let farthest=0;
   for(let i=0;i<layer.v.length;i+=8){
    const p=Y.M.apply(part.matrix,[layer.v[i],layer.v[i+1],layer.v[i+2],1]);
    farthest=Math.max(farthest,Math.hypot(p[0]-x,p[1]-y,p[2]-z));
   }
   assert.ok(r-farthest>1,'visible sphere margin '+id+' '+part.key+': '+(r-farthest));
  }
 }
});
