const {test}=require('node:test');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=path.resolve(__dirname,'..'),context=vm.createContext({YY:{},Float32Array,Uint32Array});
const read=name=>fs.readFileSync(path.join(app,name),'utf8');
for(const module of ['data','math','geometry','models','footprints','architecture-v30','landscape-v42','visibility','site-fabric','canopy-branches'])
 vm.runInContext(read('src/'+module+'.js'),context);
const {CAMPUS,Footprints,SiteFabric,CanopyBranches,Visibility,Geo,M}=context.YY;
SiteFabric.configure(JSON.parse(read('data/site-survey.json')),JSON.parse(read('data/facade-finishes.json')));
const placements=[[816011,'broad'],[816000,'broad'],[817001,'broad'],[817010,'upright']];
const byId=id=>CAMPUS.features.find(f=>f.properties.pickId===id);
const distanceToLine=(p,line)=>Math.min(...line.slice(1).map((b,i)=>Footprints.distSegment(p,line[i],b)));

test('31 Hall ginkgos flank the mapped road and leave its door and the sculpture approaches clear',()=>{
 const road=byId(201),points=road.geometry.coordinates,branches=[432,734].map(id=>byId(id).geometry.coordinates);
 const buildings=[129,130,131,132].map(id=>byId(id).geometry),arms=new Set();
 for(const [id] of placements){
  const p=SiteFabric.dormGinkgoRoots.get(id);
  const i=p[1]<points[1][1]?0:1,[ax,az]=points[i],[bx,bz]=points[i+1];
  const side=Math.sign(p[0]-(ax+(bx-ax)*(p[1]-az)/(bz-az)));
  arms.add(i+':'+side);
  const clearance=distanceToLine(p,points)-road.properties.width/2;
  assert.ok(clearance>1.5&&clearance<4.5);
  for(const branch of branches)assert.ok(distanceToLine(p,branch)>7);
  for(const g of buildings)assert.ok(!Footprints.inside(p,g)&&distanceToLine(p,g.coordinates[0])>5);
 }
 assert.equal(arms.size,4);
});

test('the four wood and leaf fits agree with the tree catalogue and leave other courtyard trees mixed',()=>{
 const mesh=Geo.box(),source=[-90,543],other=816002;
 const neighbour={id:other,point:source};
 for(const [id,type] of placements){
  const raw={id,type,point:source,height:10};
  const [entry,unchanged]=SiteFabric.treesWithForms([raw,neighbour]);
  assert.equal(entry.zone,'dorm31-frontage');
  assert.equal(unchanged,neighbour);
  for(const part of ['wood','light','shade']){
   const key='tree46-'+type+'-'+(id%6)+'-'+part,rows=new Float32Array(56);
   rows.set(M.transform([source[0],0,source[1]],[10,10,10],.6));rows[21]=id;
   rows.set(rows.slice(0,28),28);rows[49]=other;
   const spatial=Visibility.prepare(rows,mesh),fit=SiteFabric.fitCrowns(key,rows,spatial,mesh);
   assert.equal(fit.count,2);
   assert.deepEqual([fit.data[12],fit.data[14]],Array.from(entry.point,Math.fround));
   assert.deepEqual(fit.spatial,Visibility.prepare(fit.data,mesh));
   assert.deepEqual(fit.data.slice(28),rows.slice(28));
   CanopyBranches.appearance(key,fit.data);
   if(part!=='wood'){
    assert.equal(fit.data[24],16);
    assert.notEqual(fit.data[52],16);
   }
  }
 }
});
