const test=require('node:test'), assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const src=path.join(__dirname,'../src');
test('Weixiu east range shares its source footprint, gable and visitor approach',()=>{
 const ctx=vm.createContext({YY:{}});
 const load=name=>vm.runInContext(fs.readFileSync(path.join(src,name+'.js'),'utf8'),ctx);
 for(const name of ['data','math','geometry','footprints'])load(name);
 const Y=ctx.YY,base=Y.CAMPUS;load('weixiu-east-range');load('weixiu-east-range');
 const {feature,wallGeometry,emit}=Y.WeixiuEastRange,p=feature.properties;
 assert.equal(Y.CAMPUS.features.length,base.features.length+1);
 assert.equal(Y.CAMPUS.features.filter(f=>f.properties.pickId===1347).length,1);
 assert.ok(p.publicReferences.every(ref=>ref.url.startsWith('https://')));
 assert.ok(p.scopeNote.includes('估计'));assert.ok(p.footprintSource.includes('Overture'));
 const road=base.features.find(f=>f.properties.pickId===917).geometry.coordinates;
 assert.equal(p.localOrigin.id,917);
 assert.deepEqual(p.localOrigin.p,road[0]);assert.deepEqual(p.routeApproach,road.at(-1));
 assert.ok(Y.Footprints.distSegment(p.walkApproach.p,...road.slice(-2))<1e-6);
 assert.ok(Math.hypot(...p.centre.map((x,i)=>x-p.routeApproach[i]))<15);
 assert.ok(!Y.Footprints.inside(p.routeApproach,feature.geometry));
 const drawn=new Map();emit({add:(key,mesh,m,_,props)=>{
  assert.equal(props[1],1347);const positions=[];
  for(let i=0;i<mesh.v.length;i+=8){assert.ok(mesh.v.slice(i,i+8).every(Number.isFinite));positions.push(Y.M.apply(m,[...mesh.v.slice(i,i+3),1]));}
  drawn.set(key,positions);
 }});
 const roof=drawn.get('weixiu-east-range-roof'),wall=drawn.get('weixiu-east-range-envelope');
 assert.equal(roof.length,12);assert.equal(wall.length,30);
 for(const [x,z] of feature.geometry.coordinates[0])assert.ok(roof.some(v=>Math.hypot(v[0]-x,v[2]-z)<.0001));
 for(const [x,z] of wallGeometry.coordinates[0])assert.ok(wall.some(v=>Math.hypot(v[0]-x,v[2]-z)<.0001&&v[1]<.08));
 assert.ok(Math.abs(Math.max(...roof.map(p=>p[1]))-3.88)<1e-6);
});


test('the east-bank local origin exists only for that destination and preserves the visitor’s previous origin',()=>{
 const source=fs.readFileSync(path.join(src,'app-v29.js'),'utf8');
 function body(name){const start=source.indexOf('function '+name+'(');assert.ok(start>=0);return source.slice(start,source.indexOf('\n}',start)+2);}
 const from={value:'761',dataset:{},options:[],append(option){
  this.options.push(option);option.remove=()=>this.options.splice(this.options.indexOf(option),1);
 },querySelector(){return this.options[0];}};
 const to={value:'761'},by=new Map([[1347,{properties:{localOrigin:{id:917,label:'蔚秀园东岸园路南端'}}}],[921,{properties:{pairedBridge:943}}]]);
 const ctx=vm.createContext({$:id=>id==='route-to'?to:from,by,route:null,document:{createElement:()=>({dataset:{}})}});
 vm.runInContext(['restorePairedOrigin','offerPairedOrigin','setRouteDestination'].map(body).join('\n'),ctx);
 ctx.setRouteDestination(1347);ctx.offerPairedOrigin(1347);ctx.offerPairedOrigin(1347);
 assert.equal(from.value,'917');assert.equal(from.options.length,1);
 ctx.setRouteDestination(921);assert.equal(from.value,'761');assert.equal(from.options.length,0);
 ctx.offerPairedOrigin(921);assert.equal(from.value,'943');
 ctx.setRouteDestination(1347);ctx.offerPairedOrigin(1347);from.value='765';ctx.restorePairedOrigin();
 assert.equal(from.value,'765');assert.equal(from.options.length,0);
});
