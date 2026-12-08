const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const read=n=>fs.readFileSync(path.join(root,n),'utf8');
const c=vm.createContext({YY:{},Float32Array,Set,Map,Math,atob});
for(const n of ['data','math','geometry','models','footprints','architecture-v30','landscape-v42','visibility','site-fabric','campus-terrain','canopy-branches'])vm.runInContext(read('src/'+n+'.js'),c);
const Y=c.YY,T=Y.CampusTerrain,grid=JSON.parse(read('data/campus-relief.json')),site=JSON.parse(read('data/site-survey.json'));
T.configure(grid);Y.SiteFabric.configure(site,{},[]);
function approx(x,y,epsilon=1e-4){assert.ok(Math.abs(x-y)<epsilon,x+' compared with '+y);}
test('31 Hall facade reveals meet the aperture edges and refresh their visibility bounds exactly once',()=>{
 const document={createElement:()=>({getContext:()=>({scale(){}})})};
 const local=vm.createContext({YY:{M:Y.M,Footprints:Y.Footprints,Geo:Y.Geo,Architecture30:{},Visibility:Y.Visibility},Float32Array,document});
 for(const name of ['models','building036-v46','campus-terrain'])vm.runInContext(read('src/'+name+'.js'),local);
 const {Building036,CampusTerrain}=local.YY,groups=new Map();
 const building=Y.CAMPUS.features.find(f=>f.properties.id===Building036.id);
 const builder=new local.YY.Builder({add(key,mesh,matrix,color,params,uv=[0,0,1,1]){
  if(!key.startsWith('036-facade-')||!key.endsWith('-box'))return;
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push([...matrix,...Y.M.color(color),1,...params,...uv]);
 }});
 Building036.render(builder,building,()=>{});
 // With a level datum, a second placement isolates any repeated frame inset.
 CampusTerrain.configure({version:1,vertices:[0,0,0,1,0,0,0,1,0],triangles:[0,1,2],anchors:[[129,0],[130,0]]});
 const box=Y.Geo.box();let apertures=0,balconyEnds=0;
 for(const [key,source] of groups){
  const data=Float32Array.from(source.flat()),original=data.slice(),spatial=Y.Visibility.prepare(data,box);
  assert.equal(data.length,source.length*28);
  CampusTerrain.place(key,data,spatial,box,false);
  assert.deepEqual(spatial,Y.Visibility.prepare(data,box));
  for(let i=0;i<data.length;i+=28){
   const depth=Math.hypot(original[i+8],original[i+10]);
   // Only the outer end of the short western return meets the west wall.
   if(key==='036-facade-south-court-box'&&data[i+12]!==original[i+12]&&Math.abs(depth-.4)>.0001){
    assert.ok([.22,.94,.06].some(h=>Math.abs(original[i+5]-h)<.0001));
    approx(original[i],1.512);approx(original[i+2],-.055);
    approx(Math.hypot(data[i],data[i+2]),Math.hypot(original[i],original[i+2])-.035);
    for(const axis of [0,2])approx(data[i+12+axis]+data[i+axis]/2,original[i+12+axis]+original[i+axis]/2);
    assert.deepEqual(data.slice(i+16,i+28),original.slice(i+16,i+28));balconyEnds++;continue;
   }
   if(Math.abs(depth-.4)>.0001){assert.deepEqual(data.slice(i,i+28),original.slice(i,i+28));continue;}
   const right=i+28,sill=i+56,head=i+84,span=Math.hypot(original[sill],original[sill+2]);
   for(const axis of [0,2]){
    const along=original[sill+axis]/span;
    approx(data[i+12+axis]-.0275*along,original[i+12+axis]);
    approx(data[right+12+axis]+.0275*along,original[right+12+axis]);
    approx(data[sill+axis],(span-.11)*along);
    approx(data[head+axis],data[sill+axis]);
   }
   approx(data[sill+13]-.0275,original[sill+13]);
   approx(data[head+13]+.0275,original[head+13]);
   for(const row of [i,right,sill,head])assert.deepEqual(data.slice(row+16,row+28),original.slice(row+16,row+28));
   apertures++;i=head;
  }
  const fitted=data.slice();
  CampusTerrain.place(key,data,spatial,box,false);
  assert.deepEqual(data,fitted);
  for(let i=21;i<original.length;i+=28)original[i]=130;
  const other=original.slice();
  CampusTerrain.place(key,other,Y.Visibility.prepare(other,box),box,false);
  assert.deepEqual(other,original);
 }
 assert.equal(apertures,333);
 assert.equal(balconyEnds,18);
});
test('the History Museum approach meets the level forecourt and the pond footpath across its full width',()=>{
 vm.runInContext(read('src/jianzhai200-entry238.js'),c);
 const start=[-350.941,.3945],end=[-360.577,9.331],width=2.2;
 const raw=Y.JianEntry238.pavement([start,end],width),mesh=T.warp('history240-shell-history240-road-connector',raw);
 const dx=end[0]-start[0],dz=end[1]-start[1],length=Math.hypot(dx,dz);
 function top(x,z){
  let h=-Infinity;
  for(let i=0;i<mesh.v.length;i+=24){
   const v=mesh.v;if(v[i+4]<.7)continue;
   const a=v[i+8]-v[i],b=v[i+10]-v[i+2],d=v[i+16]-v[i],e=v[i+18]-v[i+2],det=a*e-b*d;
   const u=((x-v[i])*e-(z-v[i+2])*d)/det,t=(a*(z-v[i+2])-b*(x-v[i]))/det;
   if(u>=-1e-5&&t>=-1e-5&&u+t<1.00001)h=Math.max(h,v[i+1]+u*(v[i+9]-v[i+1])+t*(v[i+17]-v[i+1]));
  }
  return h;
 }
 // Check the complete joint with the 28.5 x 4.3 m apron, including points
 // behind the rectangular ribbon's original end. The two corners below
 // are the transformed vertices of the apron's outer face.
 const eastOfApronEdge=(x,z)=>x>=-351.260884+(z+22.603260)*(.27280742/28.498693);
 for(let lane=-1.099;lane<=1.10;lane+=.025){
  for(let along=-2;along<=1.01;along+=.015){
   const x=start[0]+(along*dx-lane*dz)/length,z=start[1]+(along*dz+lane*dx)/length;
   const apron=eastOfApronEdge(x,z)?T.objectHeight(57,x,z)+.12:-Infinity;
   approx(Math.max(apron,top(x,z)),T.objectHeight(57,x,z)+.122,.0021);
  }
 }
 for(const across of [-1.08,0,1.08]){
  let prev=null;
  for(let i=0;i<=52;i++){
   const t=.0001+i*.9998/52,x=start[0]+dx*t-across*dz/length,z=start[1]+dz*t+across*dx/length;
   const h=top(x,z);assert.ok(Number.isFinite(h),'the closed slab must cover the route to its two edges');
   if(t*length<.96)approx(h,T.objectHeight(57,x,z)+.122,.001);
   if(t*length>4.05)approx(h,T.height(x,z)+.122,.001);
   if(prev!==null)assert.ok(Math.abs(h-prev)<.055,'no isolated ledge across a quarter-metre step');
   prev=h;
  }
 }
});
test('a graded garden stone shares its crown and rim only within its own fan, on both wall faces',()=>{
 const shape=new Y.Geo.Geometry(),rim=[[-71,.3,493],[-70.6,.27,493],[-70.58,.68,493],[-71,.74,493]];
 for(const side of [-1,1]){
  const centre=[-70.8,.51,493+side*.09];
  for(let i=0;i<rim.length;i++){
   const a=rim[i],b=rim[(i+1)%rim.length];shape.tri(centre,side>0?a:b,side>0?b:a);
  }
 }
 const input=Array.from(shape.v),plain=T.warp('yannan319-mortar',shape).v,stone=T.warp('yannan319-stone-0',shape).v;
 assert.deepEqual(Array.from(shape.v),input);
 const crowns=[],stride=8;
 for(let fan=0;fan<2;fan++){
  const shared=new Map();
  for(let j=0;j<rim.length*3;j++){
   const i=(fan*rim.length*3+j)*stride,position=Array.from(stone.slice(i,i+3)),key=position.join(',');
   assert.deepEqual(position,Array.from(plain.slice(i,i+3)));
   const attributes=Array.from(stone.slice(i+3,i+8));
   approx(Math.hypot(...attributes.slice(0,3)),1);
   assert.deepEqual(attributes.slice(3),[j%3===0?0:1,0]);
   if(shared.has(key))assert.deepEqual(attributes,shared.get(key));
   else shared.set(key,attributes);
   if(j===0)crowns.push(attributes);
  }
  assert.equal(shared.size,rim.length+1);
 }
 assert.ok(crowns[0][2]*crowns[1][2]<-.99);
});
test('walking cells retain both grades, the diagonal and clamped edges after a new survey',()=>{
 const local=vm.createContext({YY:{},Math,Float32Array,Set,Map});
 vm.runInContext(read('src/campus-terrain.js'),local);
 const t=local.YY.CampusTerrain,vertices=[0,0,0,8,0,0,0,8,800,8,8,1600];
 for(const offset of [0,100]){
  t.configure({version:1,vertices:vertices.map((v,i)=>i%3===2?v+offset:v),triangles:[0,1,2,1,3,2],anchors:[]});
  for(const [cx,cz] of [[0,0],[4,0],[4,4],[0,4],[-2,8],[8,-2],[0,0]]){
   for(const [dx,dz] of [[0,0],[2,2],[1,3],[3,1],[3.5,1.5],[.5,.25]]){
    const x=Math.max(0,Math.min(8,cx+dx)),z=Math.max(0,Math.min(8,cz+dz));
    approx(t.walkHeight(cx+dx,cz+dz),(x+z<=8?z:x+2*z-8)+offset/100);
    assert.equal(t.walkHeight(cx+dx,cz+dz),t.height(cx+dx,cz+dz));
   }
  }
 }
});
test('the stadium turf stops at the shot-put sector in its rotated local frame',()=>{
 const ring=Y.CAMPUS.features.find(f=>f.properties.pickId===759).geometry.coordinates[0];
 const box=[[230,680],[305,680],[305,715],[230,715],[230,680]],local=([x,z])=>[700-z,x-260];
 const source=Y.Footprints.surface({type:'Polygon',coordinates:[box.map(local)]},.18);
 const row=new Float32Array(28);row.set([0,0,-1,0,0,1,0,0,1,0,0,0,260,0,700,1]);row[21]=248;
 const cut=T.stadiumInfield(source,row).v;
 let area=0;
 for(let j=0;j<cut.length;j+=24){
  const p=[0,8,16].map(i=>[260+cut[j+i+2],700-cut[j+i]]);
  area+=Math.abs(Y.Footprints.area([...p,p[0]]));
  assert(!Y.Footprints.insideRing([p.reduce((s,q)=>s+q[0],0)/3,p.reduce((s,q)=>s+q[1],0)/3],ring));
  approx(cut[j+1],.18);
 }
 approx(area,75*35-Math.abs(Y.Footprints.area(ring)),.002);
});
test('the New Sun map stair lines stay addressable without extra grade-level treads over the entrance court',()=>{
 Y.SiteFabric.configure(site,{},[]);
 for(const [i,run] of site.stepRuns.entries()){
  if(![505,564,565,629].includes(run[0]))continue;
  assert.ok(Y.CAMPUS.features.some(f=>f.properties.pickId===run[0]&&f.properties.tags.highway==='steps'));
  assert.equal(Y.SiteFabric.gradedSteps('site-steps-'+i,T.height),null);
 }
 assert.ok(Y.SiteFabric.gradedSteps('site-steps-31',T.height).v.length>0);
});
test('the published sports slabs agree with the fitted track and the held-out northern court',()=>{
 const controls=JSON.parse(read('data/campus-laser-controls.json')).samples;
 const groups={fit:[],check:[]};
 for(const s of controls){
  if(!groups[s.role])continue;
  const top=grid.datum+T.objectHeight(s.support,s.x,s.z)+s.surfaceOffset;
  groups[s.role].push(top-s.egm2008);
 }
 assert.equal(groups.fit.length,3);assert.equal(groups.check.length,1);
 assert.ok(groups.fit.every(e=>Math.abs(e)<.03));
 assert.ok(Math.abs(groups.check[0])<.09);
});
test('the east pitches, training platform and tennis courts agree with their withheld laser segments',()=>{
 const samples=JSON.parse(read('data/campus-laser-controls.json')).samples.filter(s=>s.role.startsWith('court-'));
 assert.deepEqual([...new Set(samples.map(s=>s.support))].sort((a,b)=>a-b),[49,50,768]);
 assert.equal(samples.filter(s=>s.role==='court-check').length,4);
 for(const s of samples){
  const floor=T.objectHeight(s.support,s.x,s.z);
  approx(grid.datum+floor+s.surfaceOffset,s.egm2008,s.role==='court-fit'?.006:.095);
  assert.ok(T.height(s.x,s.z)<floor+s.surfaceOffset,'the soil must stay beneath the finished surface');
 }
 approx(T.objectHeight(177,114.5,-291),T.objectHeight(768,138,-294));
 const apron=Y.CAMPUS.features.find(f=>f.properties.pickId===177);
 const mesh=T.warp('sport-177',Y.Footprints.surface(apron.geometry,.2)).v,levels=[];
 for(let i=0;i<mesh.length;i+=8){
  approx(mesh[i+1],T.height(mesh[i],mesh[i+2])+.20,.00003);levels.push(mesh[i+1]);
 }
 assert.ok(Math.max(...levels)-Math.min(...levels)>.5,'the outer climbing apron descends toward the lake');
});
test('the path between the First Gym and the East Field follows the two slab edges across grid columns',()=>{
 const path=Y.CAMPUS.features.find(f=>f.properties.pickId===210).geometry.coordinates;
 const [[ax,az],[bx,bz]]=path.slice(1,3),length=Math.hypot(bx-ax,bz-az);
 const floor=s=>T.height(ax+s*(bx-ax)/length,az+s*(bz-az)/length);
 // Both facades flank this stretch. A raster edge used to introduce four
 // successive dips along the path even though the slab edges are straight.
 for(let station=13;station<=66;station++){
  approx(floor(station),(floor(station-7)+floor(station+7))*.5,.025);
 }
});
test('the dated Weiming surface links the island and the hills to the independently fitted plateau',()=>{
 const samples=JSON.parse(read('data/campus-laser-controls.json')).samples.filter(s=>s.role==='seasonal-water'&&s.place===252);
 const date=samples.map(s=>s.granule.slice(6,14)).sort().at(-1),latest=samples.filter(s=>s.granule.slice(6,14)===date);
 const shift=T.objectHeight(252,-109,-107);
 for(const s of latest)approx(grid.datum+shift+s.surfaceOffset,s.egm2008,.03);
 approx(T.shadowFloor,shift+.5-.02);
 for(const id of [143,849,1102,1110])approx(T.objectHeight(id,-80,-194),shift);
 for(const [id,x,z] of [[1109,-192,-125],[96,152.4,-71.4],[154,-81.6,-29.4],[248,266,631]])assert.ok(T.objectHeight(id,x,z)-shift>3);
 assert.ok(T.objectHeight(248,266,631)-T.height(-23,-225)>4);
 for(const f of Y.CAMPUS.features.filter(f=>f.properties.kind==='water'&&f.properties.pickId!==252))assert.equal(T.objectHeight(f.properties.pickId,...f.properties.centre),0);
});
test('building slabs, independent roots and long sloping masonry preserve their individual supports',()=>{
 const geom={v:new Float32Array(Y.Geo.box().v)},rows=new Float32Array(56);
 for(const [i,id] of [[0,1109],[28,800001]]){rows.set(Y.M.transform([-192+i,2,-125],[1,1,1],0),i);rows[i+21]=id;}
 const spatial=Y.Visibility.prepare(rows,geom);T.place('box',rows,spatial,geom,false);
 approx(rows[13],2+T.objectHeight(1109,-192,-125));approx(rows[41],2+T.height(-164,-125));
 const cap=new Float32Array(28);cap.set(Y.M.transform([-170,2,-127],[8,.25,.42],0));const bounds=Y.Visibility.prepare(cap,geom);
 T.place('site-wall-coping',cap,bounds,geom,false);approx(cap[1],T.height(-166,-127)-T.height(-174,-127));assert.ok(Math.abs(cap[1])>.1);
});
test('visible dry surfaces follow independent classified photons at the Hall and Tianyuan lawn',()=>{
 const survey=JSON.parse(read('data/campus-laser-controls.json')).dryGround;
 for(const o of survey.observations){
  assert.equal(o.sourceRows.reduce((n,[first,last])=>n+last-first+1,0),o.photons);
  const visible=grid.datum+T.height(o.x,o.z)+o.surfaceOffset;
  const tolerance=o.area==='west-road'?.25:o.role==='check'?.11:.035;
  assert.ok(Math.abs(visible-o.egm2008)<tolerance,o.area+' '+o.extentSegment+' '+visible);
 }
});
test('the Hall and Tianyuan survey edges preserve the adjacent terrain planes for walking',()=>{
 // Barycentres on the original slopes outside the observed ground. These
 // relative heights come from the parent triangles before the dry-ground fit.
 const stations=[
  [109+1/3,441+1/3,4.7522633745],
  [288+2/3,-97-5/12,1.0846527778],
  [237+1/3,-58,1.4016666667],
  [366+2/3,-74-2/3,1.4385555556],
  [348,50+2/3,2.1743197279],
 ];
 for(const [x,z,h] of stations){
  approx(T.height(x,z),h,1e-8);
  approx(T.walkHeight(x,z),h,1e-8);
 }
});
test('Shaoyuan Road and its west verge share the measured grade with the connected guesthouse entrance',()=>{
 const {observations}=JSON.parse(read('data/campus-laser-controls.json')).shaoyuanRoad;
 for(const point of observations.filter(v=>v.role==='fit')){
  approx(grid.datum+T.height(point.x,point.z)+point.surfaceOffset,point.egm2008,.035);
 }
 const middle=observations.find(v=>v.role==='check');
 approx(grid.datum+T.height(middle.x,middle.z)+.035,middle.egm2008,.21);
 // The connected buildings keep their pre-survey relative floor level.
 approx(T.objectHeight(125,0,0)-T.objectHeight(126,0,0),.22,.001);
 approx(T.objectHeight(50,0,0),2.90,.001);
});
test('the Wusi Road ground track calibrates the visible surface while keeping the neighbouring foundations',()=>{
 const survey=JSON.parse(read('data/campus-laser-controls.json')).wusiRoad;
 const median=a=>{a.sort((a,b)=>a-b);return (a[(a.length-1)>>1]+a[a.length>>1])/2;};
 const limits={fit:.025,check:.23,'short-check':.3,'scatter-check':.3};
 const used=new Set();
 for(const s of survey.observations){
  const residuals=s.points.map(([x,z,h,surf,row])=>{
   assert.ok(!used.has(row));used.add(row);
   return h-(grid.datum+T.height(x,z)+survey.surfaces[surf].offset);
  });
  approx(median(residuals),0,limits[s.role]);
 }
 assert.equal(used.size,40);
 for(const [id,corner,anchor] of [[178,2.6100475,2.64],[185,3.0035625,3.03],[186,3.3660138,3.42],[188,2.301945,2.27]]){
  const f=Y.CAMPUS.features.find(f=>f.properties.pickId===id),[x,z]=f.geometry.coordinates[0][0];
  approx(T.height(x,z),corner,.001);approx(T.objectHeight(id,x,z),anchor,.001);
 }
 const grade=(from,to)=>{
  const dx=(to[0]-from[0])/100,dz=(to[1]-from[1])/100;
  let last=T.height(...from),worst=0;
  for(let i=1;i<=100;i++){const h=T.height(from[0]+i*dx,from[1]+i*dz);worst=Math.max(worst,Math.abs(h-last)/Math.hypot(dx,dz));last=h;}
  return worst;
 };
 assert.ok(grade([88.803,104.55],[94.841,199.04])<.06);
 assert.ok(grade([64,146],[114,146])<.07);
});

test('the Shaoyuan ramp meets the mapped paving across its width and holds the doorway level',()=>{
 const portico=Y.ShaoyuanPortico,frame=new Float32Array(28);
 frame.set([0,0,-1,0,0,1,0,0,1,0,0,0,-320.2,0,324,1]);frame[20]=10;frame[21]=125;
 const G=Y.Geo.Geometry,g=new G();
 g.quad([8.5,.475,3.41],[8.5,0,6.5],[9.9,0,6.5],[9.9,.475,3.41]);
 const mesh=portico.fitRamp('shaoyuan125-entry164-north-ramp',g,frame),anchor=T.objectHeight(125,0,0);
 for(let i=0;i<mesh.v.length;i+=8){
  const x=frame[12]+mesh.v[i+2],z=frame[14]-mesh.v[i];
  if(mesh.v[i+2]>6)approx(anchor+mesh.v[i+1],T.height(x,z)+portico.paving,1e-6);
  else approx(mesh.v[i+1],.475,1e-6);
  approx(Math.hypot(...mesh.v.slice(i+3,i+6)),1,1e-6);
 }
 assert.equal(portico.fitRamp('box',g,frame),null);
});
test('shared railing panels pitch across the full authored width and uprights remain plumb',()=>{
 const x=-170,z=-127,geom={v:new Float32Array(Y.Geo.box().v)};
 for(const key of ['perimeter335-rubble-2-0','north336-rail-panel','perimeter336-east-tile-coping','north336-rail-post']){
  const row=new Float32Array(28);row.set(Y.M.transform([x,.16,z],[.93,1,1],.24));
  const dx=row[0]*1.2,dz=row[2]*1.2,gradient=T.height(x+dx,z+dz)-T.height(x-dx,z-dz);
  assert.ok(Math.abs(gradient)>.005);
  const space=Y.Visibility.prepare(row,geom);T.place(key,row,space,geom,false);
  approx(row[1]*2.4,key.endsWith('post')?0:gradient);
 }
});
test('a wall spanning a grade break carries both its rails and its individual coping stones',()=>{
 const local=vm.createContext({YY:{Visibility:Y.Visibility},Float32Array,Set,Map,Math});
 vm.runInContext(read('src/campus-terrain.js'),local);
 const t=local.YY.CampusTerrain,geom={v:new Float32Array(Y.Geo.box().v)};
 t.configure({version:1,vertices:[0,0,0,4,0,400,8,0,0,0,8,0,4,8,400,8,8,0],
  triangles:[0,1,3,1,4,3,1,2,4,2,5,4],anchors:[]});
 const fences=[{campus:true,style:'masonry',a:[1,4],c:[7,4]}];
 function placed(key,x,length){
  const row=new Float32Array(28);row.set(Y.M.transform([x,2,4],[length,.16,.45],0));
  const bounds=Y.Visibility.prepare(row,geom);t.place(key,row,bounds,geom,false,fences);
  assert.deepEqual(bounds,Y.Visibility.prepare(row,geom));return row;
 }
 const rail=placed('box',4,6);approx(rail[13],3);approx(rail[1],0);
 for(const x of [5.6,2.4,4]){
  const cap=placed('site-wall-coping',x,.92);approx(cap[13],3);approx(cap[1],0);
 }
 const kerb=placed('site-kerb',4,.4);approx(kerb[13],5.8);approx(kerb[1],0);
});
test('foundations meet the rendered slope while their top edges and unrelated cubes retain their heights',()=>{
 const geom={v:new Float32Array(Y.Geo.box().v)},data=new Float32Array(56);
 data.set(Y.M.transform([2,.30,1],[2.35,.28,.52],0));data[20]=10;
 data.set(Y.M.transform([2,2,1],[.1,4,.15],0),28);
 const untouched=data.slice(28),top=data[13]+data[5]/2;
 const floor=x=>.02+.06*x,fit=require('../tools/ground-footings.cjs')((x,z)=>({floor:floor(x)}));
 fit.register('box',data,()=>geom);
 const entries=fit.corrections(),space=Y.Visibility.prepare(data,geom);
 assert.equal(entries.box.length,3);T.fitFootings('box',data,space,geom,entries);
 approx(data[13]+data[5]/2,top);assert.deepEqual(data.slice(28),untouched);
 assert.ok(data[13]-data[5]/2<=floor(2-2.35/2)-.011);
 assert.deepEqual(space,Y.Visibility.prepare(data,geom));
 const sampler=require('../tools/tree-root-support.cjs')();
 assert.equal(sampler.isSoil('route-1489'),false);
 assert.ok(sampler.isSoil('site-walk-student-east-asphalt')&&sampler.isSoil('sport-49'));
});
test('a road crossing the bell hill is split on the same surface used by walkers, with original UVs and area',()=>{
 const g=new Y.Geo.Geometry();for(const tri of [[[-226,-150],[-164,-106],[-164,-150]],[[-226,-150],[-226,-106],[-164,-106]]])g.tri(...tri.map(([x,z])=>[x,.12,z]),tri);
 const {v}=T.warp('route-test',g);let area=0;assert.ok(v.length>g.v.length);
 for(let i=0;i<v.length;i+=24){
  const [a,b,h]=[0,8,16].map(j=>Array.from(v.slice(i+j,i+j+8)));
  for(const p of [a,b,h]){approx(p[1],T.height(p[0],p[2])+.12);approx(p[6],p[0]);approx(p[7],p[2]);}
  area+=Math.abs((b[0]-a[0])*(h[2]-a[2])-(b[2]-a[2])*(h[0]-a[0]))*.5;
 }
 approx(area,62*44,.02);
});
test('temple landing covers the mapped promontory and graded stair treads are level and walkable',()=>{
 approx(Y.SiteFabric.courtHeight(23,-99),T.objectHeight(site.court.id,23,-99)+site.court.surface);
 assert.ok(Y.SiteFabric.courtHeight(23,-99)>(.5+T.objectHeight(252,23,-99))+.1);assert.equal(Y.SiteFabric.courtHeight(23,-112),null);
 const g=Y.SiteFabric.gradedSteps('site-steps-31',T.height);let count=0,apron=0,lo=Infinity,hi=-Infinity;
 for(let i=0;i<g.v.length;i+=24){const a=g.v.slice(i,i+8),b=g.v.slice(i+8,i+16),h=g.v.slice(i+16,i+24);if(Math.abs(a[4])<.99)continue;
  approx((a[1]+b[1]+h[1])/3,Y.SiteFabric.treadHeight((a[0]+b[0]+h[0])/3,(a[2]+b[2]+h[2])/3));
  if(i>=g.v.length-8*48){apron++;continue;} // Final going joins cross-sloped street paving.
  approx(a[1],b[1]);approx(a[1],h[1]);
  count++;lo=Math.min(lo,a[1]);hi=Math.max(hi,a[1]);}
 assert.equal(apron,16);assert.ok(count>30&&hi-lo>.1);
});
test('the scene catalogue retains every primary and quality mesh while excluding superseded geometry',()=>{
 const b=[{key:'dry',mesh:3,lods:[2,0]},{key:'wet',mesh:3}];
 const q=T.liveMeshes({meshes:['low','retired','medium','full'],buckets:b});
 assert.deepEqual(Array.from(q.meshes),['low','medium','full']);assert.deepEqual(Array.from(q.buckets[0].lods),[1,0]);assert.equal(q.buckets[1].mesh,2);assert.equal(b[0].mesh,3);
});
const overlappingWalkFloors='gICAgAyAgID8A4CAgIAMAACAgICADICAgIAMAICAgIAMgICAgAyAgID8BwAAAICAgIAMgICAgAwAgICAgAwAAgICAgI=';
test('walking decodes only visited floor tiles and retains local court and bridge ranges',()=>{
 const packed=overlappingWalkFloors;
 let local=0,distant=0;
 const mesh={version:1,vertices:6,crossingEnd:3,indexCount:6,courts:[[195,3,6]],get payload(){local++;return packed;}};
 const remote={version:1,vertices:0,crossingEnd:0,indexCount:0,get payload(){distant++;return '';}};
 T.registerDecks({version:2,tileSize:32,courtIds:[195],tiles:[[-65537,mesh],[2,remote]]});
 assert.ok(T.hasCourt(195));assert.equal(T.courtFloor(195,33,1),null);
 assert.equal(local+distant,0);
 assert.equal(T.walkFloor(-1.5,-1.5,true),1);
 assert.equal(T.courtFloor(195,-1.5,-1.5),2);
 assert.equal(T.courtFloor(195,-1.5,-1.5,1.5),null);
 assert.equal(T.walkFloor(-1.5,-1.5),1);
 assert.equal(local,1);assert.equal(distant,0);
 assert.equal(T.walkFloor(64,1),null);assert.equal(distant,1);
 T.registerDecks([]);assert.equal(T.hasCourt(195),false);assert.equal(T.walkFloor(-1.5,-1.5),null);
});

test('a quay or path above a crossing cannot open the channel to a walker',()=>{
 // Two overlapping triangles in a negative-coordinate cell at elevations 1 and 2.
 const payload=overlappingWalkFloors;
 T.registerDecks({version:1,vertices:6,crossingEnd:3,indexCount:6,payload});
 assert.equal(T.walkFloor(-1.5,-1.5),2);
 assert.equal(T.walkFloor(-1.5,-1.5,true),1);
 assert.equal(T.walkFloor(-.4,-.4),null);
 T.registerDecks({version:1,vertices:6,crossingEnd:0,indexCount:6,payload});
 assert.equal(T.walkFloor(-1.5,-1.5,true),null);
 assert.equal(T.walkFloor(-1.5,-1.5),2);
 T.registerDecks([]);
 assert.equal(T.walkFloor(-80.775,-194.4),null);
});
test('only the two fixed soil receivers may share vertices across authored UV seams',()=>{
 const rows=new Float32Array(28);rows[21]=849;
 assert.ok(T.metricGround('island42-relief',rows));rows[20]=8;
 assert.equal(T.metricGround('island42-relief',rows),false);rows[20]=0;rows[21]=390;
 assert.ok(T.metricGround('xiaojing42-hill-pond-ground-cut-3',rows));rows[22]=1;
 assert.equal(T.metricGround('xiaojing42-hill-pond-ground-cut-3',rows),false);
 const original={v:new Float32Array([1,2,3,0,1,0,.25,.75])},draw=T.groundDrawMesh(original);
 assert.deepEqual([...draw.v],[1,2,3,0,1,0,0,0]);
 assert.deepEqual([...original.v],[1,2,3,0,1,0,.25,.75]);
});
test('the indexed island profile agrees with the authored profile on shores, paths, the bridge and the hill',()=>{
 const reference=Y.Landscape42.elevation,bridge=Y.Landscape42.walkElevation;
 vm.runInContext(read('src/island-ground.js'),c);
 try{
  const points=[];
  for(let z=-206;z<=-114;z+=1.37)for(let x=-102;x<=-6;x+=1.43)points.push([x,z]);
  const bounds=Y.Landscape42.sourceIsland.coordinates[0];
  for(let i=1;i<bounds.length;i++){
   const a=bounds[i-1],b=bounds[i],dx=b[0]-a[0],dz=b[1]-a[1],d=Math.hypot(dx,dz);
   for(const epsilon of [-.0000011,-.0000009,0,.0000009,.0000011]){
    points.push([(a[0]+b[0])/2-epsilon*dz/d,(a[1]+b[1])/2+epsilon*dx/d]);
   }
  }
  points.push([-80.775,-194.4],[-80.775,-190.75],[-296.4,-330.4],[-312,-328],[18,22]);
  for(const [x,z] of points){
   assert.equal(Y.Landscape42.elevation(x,z),reference(x,z));
   assert.equal(Y.Landscape42.walkElevation(x,z),bridge(x,z));
  }
 }finally{Y.Landscape42.elevation=reference;Y.Landscape42.walkElevation=bridge;}
});
test('Luce west paving and the north boat deck share the measured rise while the bridge keeps its datum',()=>{
 const o=JSON.parse(read('data/island-terrace-observation.json')),p=o.westPaving;
 const north=o.northDeck.reduce((a,b)=>a+b.modelDeckMetres/o.northDeck.length,0);
 const rise=o.metresPerUnit*(p.viewerXYZMedian[1]-o.northDeck[0].viewerXYZ[1]);
 const [x,z]=p.modelXZ,h=Y.Landscape42.elevation(x,z);
 const src=Float32Array.from([x,h+.04,z,0,1,0,.5,.75]);
 const fitted=T.metricDrawMesh({v:src},'island42-relief').v;
 approx(fitted[1]+T.objectHeight(849,x,z),T.ground(x,z)+.04);
 approx(T.ground(x,z)+.04-north,rise,.07);
 approx(T.walkHeight(x,z),T.height(x,z));
 approx(T.objectHeight(144,x,z),T.height(x,z));
 approx(T.height(-80.775,-194.4),grid.islandGrade.baseCM/100);
 approx(T.height(...o.northDeck[0].modelXZ),grid.islandGrade.baseCM/100);
 assert.equal(src[6],.5);assert.equal(src[7],.75);
});
test('the Luce south bank follows its two-metre survey cells across their shared row',()=>{
 // Four existing controls surround the survey-cell break at z=-128. Probe
 // both sides of the old diagonal, which crossed that row on a narrow face.
 const controls=[[-37.4479166666,-127.5625],[-37.8003472222,-128.03125],
                 [-38.0052083333,-128.34375],[-37.7239583333,-128.15625]];
 const datum=grid.islandGrade.baseCM/100,source=new Map();
 function controlHeight(x,z){
  const key=x+','+z;
  if(!source.has(key)){
   const raised=(Y.Landscape42.elevation(x,z)-.80)/3.85;
   source.set(key,datum+Math.round(-110*raised)/100);
  }
  return source.get(key);
 }
 function surveyed(x,z){
  const a=Math.floor(x/2)*2,b=Math.floor(z/2)*2,u=(x-a)/2,v=(z-b)/2;
  return (1-v)*((1-u)*controlHeight(a,b)+u*controlHeight(a+2,b))+
          v*((1-u)*controlHeight(a,b+2)+u*controlHeight(a+2,b+2));
 }
 for(const [a,b,c] of [[0,1,2],[0,2,3]].map(ids=>ids.map(i=>controls[i]))){
  for(let i=0;i<=40;i++)for(let j=0;j<=40-i;j++){
   const u=i/40,v=j/40,x=a[0]+u*(b[0]-a[0])+v*(c[0]-a[0]),z=a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]);
   approx(T.height(x,z),surveyed(x,z),.03001);
   assert.equal(T.walkHeight(x,z),T.height(x,z));
  }
 }
});
test('the procedural west porch uses uploadable meshes, with its door aligned over the approach',()=>{
 const local=vm.createContext({YY:{},Float32Array,Map,Math});
 for(const file of ['math','geometry','visibility','luce-court'])vm.runInContext(read('src/'+file+'.js'),local);
 const {LuceCourt:L,M}=local.YY,rows=new Float32Array(28);
 rows.set(M.identity());rows[20]=10;rows[21]=144;
 for(const key of [...L.plinthKeys.keys(),'v30-footprint-base-144']){
  const f=L.fit(key,rows);
  assert.ok(f.geometry.v instanceof Float32Array);
  assert.ok(f.geometry.v.length>=24&&f.geometry.v.every(Number.isFinite));
  assert.equal(f.data[21],144);assert.equal(f.count,1);
 }
 const door=new Float32Array(rows);door.set(M.transform([-38.78,8.56,-153.30]));
 assert.ok(L.fitFrame('v30-luce297-entry-box',door,0));
 assert.ok(door[12]<-43.8);approx(door[14],-155.09,.1);
 const approach=L.approach(),portrait=L.approach(.46);assert.ok(approach.p[0]<door[12]-7);
 assert.ok(portrait.p[0]<approach.p[0]-3.9);approx(portrait.p[1],-155.29,.01);
});
test('registered island soil normals follow the local TIN and preserve the original corner buffer',()=>{
 const x=-74.625,z=-159.625,y=Y.Landscape42.elevation(x,z)+.04,dx=.002;
 const orig=Float32Array.from([x,y,z,0,1,0,0,0]);
 const draw=T.metricDrawMesh({v:orig},'island42-relief').v;
 const slopeX=(T.height(x+dx,z)-T.height(x-dx,z))/(2*dx);
 const slopeZ=(T.height(x,z+dx)-T.height(x,z-dx))/(2*dx);
 assert.ok(Math.hypot(slopeX,slopeZ)>.001);
 approx(-draw[3]/draw[4],slopeX);approx(-draw[5]/draw[4],slopeZ);
 approx(Math.hypot(...draw.slice(3,6)),1);
 assert.deepEqual(Array.from(orig.slice(3,6)),[0,1,0]);
});
test('island soil weights interpolate across cells without introducing new corner seams',()=>{
 T.configure(grid,{}, {origin:[-80,-165],step:2,columns:2,rows:2,weights:'035c'});
 try{
  const v=Float32Array.from([-79,3,-164,0,1,0,1,0,-79,3,-164,0,1,0,0,1]);
  const draw=T.metricDrawMesh({v},'island42-relief').v;
  assert.deepEqual([...draw.slice(0,8)],[...draw.slice(8)]);
  approx(draw[6],(0+3+5+12)/60);assert.equal(draw[7],-16);
  const other=T.metricDrawMesh({v},'xiaojing42-hill-pond-ground-cut-3').v;
  assert.equal(other[6],0);assert.equal(other[7],0);assert.equal(v[6],1);
 }finally{T.configure(grid);}
});
test('every iron panel must use the static metric finish before corner UVs can be shared',()=>{
 const a=new Float32Array(56),key='north336-rail-panel';a[20]=a[48]=29;
 assert.ok(T.usesMetricCorners(key,a));a[48]=8;assert.equal(T.usesMetricCorners(key,a),false);a[48]=29;
 a[50]=1;assert.equal(T.metricRail(key,a),false);a[50]=0;
 assert.equal(T.metricRail('box',a),false);assert.equal(T.metricRail(key,a.subarray(1)),false);
});
test('only complete bark records opt into the metric projection at every tree quality',()=>{
 const B=Y.CanopyBranches,rows=new Float32Array(56),key='tree46-spreading-2-wood';
 rows[20]=rows[48]=6;
 assert.ok(B.metricBark(key,rows));assert.ok(B.metricBark('site-willow-1-wood',rows));
 assert.equal(B.metricBark(key,rows.subarray(0,45)),false);
 assert.equal(B.metricBark('tree46-spreading-2-light',rows),false);
 rows[48]=45;assert.equal(B.metricBark(key,rows),false);
 const tree={v:new Float32Array(Y.Geo.box().v)};
 for(const lod of [0,1,2]){
  const authored=B.wood(key,tree,lod),draw=T.metricDrawMesh(authored);
  assert.equal(draw.v.length,authored.v.length);
  assert.ok(authored.v.some((value,i)=>i%8>=6&&value!==0));
  assert.ok(draw.v.every((value,i)=>i%8<6?Object.is(value,authored.v[i]):value===0));
 }
});
test('five buttress terminal rings keep their junctions and follow the highest ground triangle under each ring',()=>{
 const B=Y.CanopyBranches;
 vm.runInContext(read('src/trees-v46.js'),c);
 const tree=Y.Trees46.geometry('broad',2).wood;
 const row=new Float32Array(28);row.set(Y.M.transform([-12,0,-9],[12,12,12],.73));row[20]=6;row[21]=850001;
 const sampler=require(path.join(root,'tools/tree-root-support.cjs'))();
 const rings=B.rootRings(tree,0);assert.equal(rings.length,5);
 sampler.register(row,rings,()=>0);
 const face=new Y.Geo.Geometry(),height=(x,z)=>.15+.57*(x+12)-.30*(z+9);
 const vertices=[[-15,-12],[-9,-12],[-9,-6],[-15,-6]].map(([x,z])=>[x,height(x,z),z]);
 face.quad(...vertices);
 const identity=new Float32Array(28);identity.set(Y.M.identity());sampler.sample(identity,face);
 const lower=vertices.map(([x,y,z])=>[x,y-.7,z]);sampler.sample(identity,new Y.Geo.Geometry().quad(...lower));
 const fits=sampler.offsets();assert.equal(fits.length,1);Y.BarkSupport={roots:fits,willowNormals:{}};
 const bounds=Y.Visibility.prepare(row,tree);B.fitRoots(row,bounds);
 for(const [k,ring] of rings.entries()){
  const delta=k===4?row[19]+64:row[24+k];
  const gap=Math.min(...ring.ring.map(([x,y,z])=>{const p=Y.M.apply(row,[x,y,z,1]);return p[1]+delta-height(p[0],p[2]);}));
  assert.ok(gap>=-.0341&&gap<=.0181);
 }
 for(const [level,g] of [tree,...tree.qualityLods].entries()){
  const draw=B.barkDrawMesh(g,level),slots=B.rootRings(g,level);
  assert.equal(slots.length,5);
  for(const [k,slot] of slots.entries()){
   for(let j=0;j<slot.count;j++){
    const a=(slot.first+j)*8;assert.equal(Math.round(draw.v[a+6]),k+1);
    assert.equal(draw.v[a+7]>0,j>=slot.sides*6||j%6===2||j%6>=4);
   }
   assert.equal(draw.v[(slot.first+slot.count-1)*8+7]>0,true);
  }
  assert.ok(draw.v[6]>=16&&draw.v[6]<21);assert.equal(draw.v.at(-2),0);
 }
 delete Y.BarkSupport;
});
test('rotated vertical triangles clip both ends of their projected segment to the body height',()=>{
 const a=[0,0,0],b=[0,2,0],c=[4,4,3];
 for(const order of [[a,b,c],[c,b,a],[b,c,a]]){
  const floor=[];floor.obstacles=order.flat();T.registerDecks(floor);
  // At t=.5 the triangle spans heights 2 to 3. At t=.6 it spans 2.4 to 3.2.
  assert.equal(T.wallHits(2,1.5,2.05,2.95,.14),true);
  assert.equal(T.wallHits(2,1.5,.2,1.6,.14),false);
  assert.equal(T.wallHits(2.4,1.8,3.5,3.7,.14),false);
  assert.equal(T.wallHits(2.4,1.8,3.15,3.25,.14),true);
  assert.equal(T.wallHits(2.2,1.25,1,3,.14),false);
 }
 T.registerDecks([]);
});
test('two entrance levels can share plan coordinates and the wall test follows the height of the body',()=>{
 const patch=h=>[0,h,0,2,h,0,0,h,2];
 const surface=[...patch(.12),...patch(3.1)];
 surface.obstacles=[...patch(2.86),0,0,1,2,0,1,0,2.4,1,2,0,1,2,2.4,1,0,2.4,1];
 T.registerDecks(surface);
 approx(T.walkFloor(.4,.4),3.1);approx(T.walkFloor(.4,.4,false,.38),.12);
 assert.equal(T.wallHits(.4,.4,.35,1.8,.22),false);
 assert.equal(T.wallHits(.4,.4,2.80,3.0,.14),true);
 assert.equal(T.wallHits(.4,.85,.35,1.8,.22),true);
 assert.equal(T.wallHits(.4,.85,3.4,4.8,.22),false);
 T.registerDecks([]);assert.equal(T.wallHits(.4,.85,.35,1.8,.22),false);
});
test('the dense floor index retains negative-cell boundaries, overlapping heights and slivers',()=>{
 const faces=[];
 for(let j=0;j<60;j++){const y=j*.05;faces.push(-3.9999998,y,-3,-1,y,-3,-1,y,-1);}
 T.registerDecks(faces);
 approx(T.walkFloor(-2,-2),2.95);approx(T.walkFloor(-2,-2,false,1.01),1);
 approx(T.walkFloor(-3,-3),2.95);approx(T.walkFloor(-1,-1),2.95);
 assert.equal(T.walkFloor(-3.9,-1.1),null);
 T.registerDecks([]);
});

test('courtyard support separates the basin, deck, open water and ordinary bridge ranges',()=>{
 const tri=(x,y)=>[x,y,0,x+2,y,0,x,y,2];
 const surface=[...tri(10,.2),...tri(0,-2.65),...tri(0,1.34),...tri(3,-3.3),...tri(3,-3.11)];
 surface.crossingEnd=0;surface.courts=[[195,3,9],[286,9,12],[-286,12,15]];
 T.registerDecks(surface);
 assert.equal(T.hasCourt(195),true);assert.equal(T.hasCourt(19),false);
 approx(T.courtFloor(195,.3,.3),1.34);approx(T.courtFloor(195,.3,.3,-2.4),-2.65);
 assert.equal(T.courtFloor(195,.3,.3,-3),null);assert.equal(T.courtFloor(286,3.3,.3),null);
 assert.equal(T.walkFloor(.3,.3),null);assert.equal(T.walkFloor(.3,.3,true),null);
 approx(T.walkFloor(10.3,.3),.2);T.registerDecks([]);
 assert.equal(T.hasCourt(195),false);
});

test('a wall region decodes only when visited and adjacent regions retain independent walls',()=>{
 const wall=x=>[x,0,0,x,2,0,x,0,2];let reads=0;
 const distant=wall(101),first=distant[0];
 Object.defineProperty(distant,0,{get(){reads++;return first;}});
 const surface=[];surface.obstacles={version:2,regions:[
  {owner:195,bounds:[-.3,-.3,.3,2.3],mesh:wall(0)},
  {owner:286,bounds:[100.7,-.3,101.3,2.3],mesh:distant}]};
 T.registerDecks(surface);
 assert.equal(T.hasWalkWalls(50,.4),false);assert.equal(reads,0);
 assert.equal(T.wallHits(.11,.4,.2,1.7,.22),true);assert.equal(reads,0);
 assert.equal(T.wallHits(101.1,.4,.2,1.7,.22),true);const once=reads;assert.ok(once>0);
 assert.equal(T.wallHits(101.1,.4,2.2,3.7,.22),false);assert.equal(reads,once);
 T.registerDecks([]);assert.equal(T.hasWalkWalls(101,.4),false);
});

test('the hotel stair meets its sloping rim and the two garden overflows keep continuous pools',()=>{
 const bits=new Float32Array(28);bits.set(Y.M.identity());bits[21]=286;
 const bank=new Y.Geo.Geometry();bank.quad([57.2,-3.3,101.6],[91.3,-3.3,102.6],[91.3,.12,102.6],[57.2,.12,101.6]);
 const g=Y.SiteFabric.fitCourtyard('080-court-retaining-wall',bits,bank).geometry;
 let landing=0,crossing=0;
 for(let i=0;i<g.v.length;i+=24){
  const x=[g.v[i],g.v[i+8],g.v[i+16]];
  if(Math.min(...x)<81&&Math.max(...x)>81){if(Math.min(g.v[i+1],g.v[i+9],g.v[i+17])<-.1)crossing++;else landing++;}
 }assert.equal(crossing,0);assert.equal(landing,2);
 const pond=Y.Geo.ribbon([[35,80],[42,77],[48,69],[48,60],[46,52],[44,45],[48,39],[55,35],[58,32]],3.5,-3.11);
 const water=Y.SiteFabric.fitCourtyard('080-garden-pool',bits,pond).geometry.v;
 const levels=new Set();let films=0;
 for(let i=0;i<water.length;i+=24){if(Math.abs(water[i+4])>.995)levels.add(water[i+1].toFixed(2));else films++;}
 assert.deepEqual([...levels].sort(),['-2.54','-2.81','-3.11']);assert.ok(films>=12);
});
test('only the three static Huaixin ceramic roofs share unused corner UVs',()=>{
 const rows=new Float32Array(28);rows[20]=25;rows[21]=23;
 for(const key of ['huaixin46-second-through-hall-roof','huaixin46-west-covered-gallery-roof','huaixin46-internal-low-links-roof']){
  assert.equal(T.metricRoof(key,rows),true);
  for(const [at,value] of [[20,22],[21,24],[22,1]]){
   const changed=rows.slice();changed[at]=value;assert.equal(T.metricRoof(key,changed),false);
  }
  assert.equal(T.metricRoof(key,new Float32Array(56)),false);
 }
 assert.equal(T.metricRoof('huaixin46-second-through-hall-wall',rows),false);
});

test('the east lakeside road and its verge meet the registered ground returns across the width of the asphalt',()=>{
 const survey=JSON.parse(read('data/boya-road-survey.json'));
 const road=JSON.parse(read('data/campus.json')).features.find(f=>f.properties.pickId===33);
 const target=survey.laser.find(r=>r.role==='road-fit').egm2008;
 for(const row of survey.laser){
  const y=grid.datum+T.height(row.x,row.z)+(row.surfaceOffset??.12);
  approx(y,row.egm2008,.055);
 }
 for(const [i,a] of road.geometry.coordinates.slice(0,-1).entries()){
  const b=road.geometry.coordinates[i+1],length=Math.hypot(b[0]-a[0],b[1]-a[1]);
  for(let j=0;j<length;j++){
   const u=j/length,x=a[0]+u*(b[0]-a[0]),z=a[1]+u*(b[1]-a[1]);
   if(z< -120||z> -47)continue;
   for(const side of [-1.65,0,1.65]){
    const y=T.height(x-side*(b[1]-a[1])/length,z+side*(b[0]-a[0])/length);
    approx(y+.12+grid.datum,target,.055);
   }
  }
 }
 const plaza=survey.aerial.pavement.find(r=>r.surface==='plaza');
 approx(grid.datum+T.height(...plaza.xzMedian)+.14,target+.30,.05);
 approx(T.height(90,-76),-1.13);approx(T.objectHeight(96,152.42,-71.40),4.52);
});

test('the earthen shoulder lights continuously across a shared grade edge while the paved surface keeps its face normals',()=>{
 const local=vm.createContext({YY:{},Float32Array,Math,Map,Set});
 vm.runInContext(read('src/campus-terrain.js'),local);
 const t=local.YY.CampusTerrain,x=146,z=-75;
 t.configure({version:1,anchors:[],vertices:[x,z,0,x+8,z,0,x,z+8,0,x+8,z+8,400],triangles:[0,1,2,2,1,3]});
 const v=(xx,zz)=>[xx,0,zz,0,1,0,0,0],p=v(x+4,z+4);
 const g={v:new Float32Array([...p,...v(x+2,z+3),...v(x+3,z+2),...p,...v(x+6,z+5),...v(x+5,z+6)])};
 const earth=t.warp('mapped-green',g).v,paving=t.warp('roads-pond',g).v;
 assert.equal(earth.length,paving.length);
 const normals=[];
 for(let k=0;k<earth.length;k+=8){
  assert.deepEqual(Array.from(earth.slice(k,k+3)),Array.from(paving.slice(k,k+3)));
  if(earth[k]===p[0]&&earth[k+2]===p[2])normals.push(k);
 }
 assert.equal(normals.length,2);
 const [i,j]=normals;
 assert.deepEqual(Array.from(earth.slice(i+3,i+6)),Array.from(earth.slice(j+3,j+6)));
 assert.ok(Math.abs(paving[i+3]-paving[j+3])>.2);
 approx(Math.hypot(...earth.slice(i+3,i+6)),1);
});
test('the passage west of Residence 23 fits one pass and retains the independent date and footing checks',()=>{
 const survey=JSON.parse(read('data/campus-laser-controls.json')).courierPassage;
 const expected={fit:.524,'segment-check':.725,'short-check':.401,'date-check':.703};
 assert.equal(survey.passes.length,2);
 assert.notEqual(survey.passes[0].granule,survey.passes[1].granule);
 assert.notEqual(survey.passes[0].beam,survey.passes[1].beam);
 assert.ok(survey.passes[1].observations.every(o=>o.role==='date-check'));
 for(const pass of survey.passes)for(const {role,points} of pass.observations){
  const errors=points.map(([x,z,h,index])=>h-grid.datum-T.height(x,z)-survey.surfaces[index].offset).sort((a,b)=>a-b);
  approx((errors[(errors.length-1)>>1]+errors[errors.length>>1])/2,expected[role],.015);
 }
 // Differences between the original slab datum and the local sloping TIN.
 for(const [id,x,z,clearance] of [[11,83.43268,668.95739,-.0465855],[12,86.2461,737.6424,-.0052962],
                                  [14,54.49233,690.32899,-.0476557],[83,5.51879,684.28375,-.03884],
                                  [760,124.391,747.262,-.0216151]]){
  approx(T.objectHeight(id,x,z)-T.height(x,z),clearance,.00005);
 }
 // The western gate columns and front wing wall extend well outside the map point.
 for(const [x,z,h] of [[117.941,733.087,4.77289724],[133.24,734.64,4.78288571],[110.49,741.79,4.77118571]]){
  approx(T.height(x,z),h,.00005);
 }
 approx(T.height(35,754),4.751583,.00005);
});

test('Hospital service road and rail verge follow ground returns between two fixed aprons',()=>{
 const survey=JSON.parse(read('data/campus-laser-controls.json')).hospitalServiceRoad;
 assert.deepEqual(survey.passes.map(v=>[v.granule.slice(6,14),v.beam,v.observations[0].role,v.observations[0].points.length]),
                  [['20230705','gt1l','fit',7],['20251229','gt1l','date-check',10]]);
 const expected=[.2563,.2858];
 for(const [i,v] of survey.passes.entries()){
  const record=v.observations[0];
  assert.equal(record.extentSegment,779875);
  const errors=record.points.map(([x,z,h,surface])=>h-grid.datum-T.height(x,z)-survey.surfaces[surface].offset).sort((a,b)=>a-b);
  approx((errors[(errors.length-1)>>1]+errors[errors.length>>1])/2,expected[i],.012);
 }
 for(const [x,z,h] of [[313.06,-409.42,.8337167],[343.39,-418,.7678557],
                        [317.36293,-428.97061,.7331474],[310,-438,.7134821],[342.17,-421.509,.7662794]]){
  approx(T.height(x,z),h,.00005);
 }
 const road=Y.CAMPUS.features.find(f=>f.properties.pickId===197),[a,b]=road.geometry.coordinates.slice(7,9);
 const length=Math.hypot(b[0]-a[0],b[1]-a[1]),tx=(b[0]-a[0])/length,tz=(b[1]-a[1])/length;
 const foot=(s,n)=>T.height(a[0]+s*tx-n*tz,a[1]+s*tz+n*tx);
 for(let s=.25;s<length;s+=.25)for(let n=-2;n<2;n+=.25){
  assert(Math.abs(foot(s,n)-foot(s,n+.25))<.25*.031,'crossfall at '+[s,n]);
  assert(Math.abs(foot(s,n)-foot(s-.25,n))<.25*.026,'longitudinal grade at '+[s,n]);
 }
});

test('Southeast Gate junction fits the southern track and preserves the Science 5 apron',()=>{
 const survey=JSON.parse(read('data/campus-laser-controls.json')).southeastJunction;
 assert.deepEqual(survey.observations.map(v=>[v.role,v.extentSegment,v.points.length]),
                  [['fit',221887,5],['along-track-check',221888,5]]);
 for(const [i,v] of survey.observations.entries()){
  const errors=v.points.map(([x,z,h,layer])=>h-grid.datum-T.height(x,z)-survey.surfaces[layer].offset);
  approx(errors.sort((a,b)=>a-b)[2],[.62072,.48015][i],.002);
 }
 for(const [x,z,h] of [[411.24,373.657,4.40438],[418.658,380.937,4.4198433],
                        [405.1,391.11,4.46],[464.315,355.599,4.1670065]]){
  approx(T.height(x,z),h,.00005);
 }
 // The north facade and its fixed apron drain towards the junction.
 for(const x of [414,416,418,420,422,424]){
  const road=T.height(x,356),verge=T.height(x,368),apron=T.height(x,375);
  assert(road<verge&&verge<apron,'northward drainage from the facade at '+x);
 }
});
test('Xiaoping grants water clearance only on its original two-metre slab',()=>{
 for(const file of ['pond-terrain-profile','water244-details','water280-details'])vm.runInContext(read('src/'+file+'.js'),c);
 const W=Y.Water280,[a,b]=W.bridge.geometry.coordinates,length=Math.hypot(b[0]-a[0],b[1]-a[1]);
 const dx=(b[0]-a[0])/length,dz=(b[1]-a[1])/length,point=(s,side)=>[a[0]+dx*s-dz*side,a[1]+dz*s+dx*side];
 const rims=W.features.flatMap(f=>f.geometry.coordinates[0]),xs=rims.map(p=>p[0]),zs=rims.map(p=>p[1]);
 const x0=Math.min(...xs)-1,x1=Math.max(...xs)+1,z0=Math.min(...zs)-1,z1=Math.max(...zs)+1;
 W.descriptors[0].begin();
 W.descriptors[0].observe(new Y.Geo.Geometry().quad([x0,0,z0],[x0,0,z1],[x1,0,z1],[x1,0,z0]));
 W.render(W.features[0],()=>{});W.renderRoad(W.bridge);
 const selected=[],crossing=[];
 W.finish((key,g)=>{
  if(!T.deckTop(key))return;
  selected.push(key);
  for(let k=0;k<g.v.length;k+=8)crossing.push(g.v[k],g.v[k+1],g.v[k+2]);
 });
 assert.deepEqual(selected,['water280-flat-bridge-top']);assert.equal(T.deckTop('water280-flat-bridge-under'),false);
 // Two real mapped footways abut these same endpoints; their paving is dry
 // support. Registering a path as a water crossing would permit standing off the slab.
 const paths=Y.CAMPUS.features.filter(f=>[281,297].includes(f.properties.pickId)),mesh=crossing.slice();
 mesh.crossingEnd=crossing.length/3;
 for(const f of paths){const g=Y.Geo.ribbon(f.geometry.coordinates,f.properties.width,.12);for(let i=0;i<g.v.length;i+=8)mesh.push(...g.v.slice(i,i+3));}
 T.registerDecks(mesh);
 try{
  for(const side of [-.68,0,.68])for(let s=.01;s<length;s+=.21)approx(T.walkFloor(...point(s,side),true),W.H.deck);
  for(const side of [-1.01,1.01])assert.equal(T.walkFloor(...point(length/2,side),true),null);
  for(const s of [-.12,length+.12]){approx(T.walkFloor(...point(s,0)),.12);assert.equal(T.walkFloor(...point(s,0),true),null);}
 }finally{T.registerDecks([]);}
});
test('Xiaoping east paving fills only its dry outside corner and meets its existing slab',()=>{
 const road=Y.CAMPUS.features.find(f=>f.properties.pickId===281),bridge=Y.CAMPUS.features.find(f=>f.properties.pickId===298);
 const lake=Y.CAMPUS.features.filter(f=>[35,280].includes(f.properties.pickId));
 const [a,b]=bridge.geometry.coordinates,from=road.geometry.coordinates.at(-2);
 const norm=(p,q)=>{const dx=q[0]-p[0],dz=q[1]-p[1],l=Math.hypot(dx,dz);return [-dz/l,dx/l];};
 const roadNormal=norm(from,a),boardNormal=norm(a,b),deck=.12+T.objectHeight(298,0,0);
 const roadTip=a.map((v,i)=>v+roadNormal[i]),boardTip=a.map((v,i)=>v+boardNormal[i]);
 const g=T.warp('footpaths-pond-ground-cut-6',Y.Geo.ribbon(road.geometry.coordinates,road.properties.width,.12));
 // The added triangle is bounded by the actual road tip and actual slab tip.
 const vertices=[0,8,16].map(off=>[...g.v.slice(g.v.length-24+off,g.v.length-21+off)]);
 for(const [i,p] of [a,roadTip,boardTip].entries()){
  approx(vertices[i][0],p[0],.00003);approx(vertices[i][1],deck);approx(vertices[i][2],p[1],.00003);
  assert.ok(lake.every(f=>!Y.Footprints.inside(p,f.geometry)));
 }
 const floors=[];for(let i=0;i<g.v.length;i+=8)floors.push(...g.v.slice(i,i+3));floors.crossingEnd=0;T.registerDecks(floors);
 try{
  for(let t=.01;t<1;t+=.005)for(const side of [.02,.35,.60,.75,.95]){
   const p=a.map((v,i)=>v+side*(t*roadNormal[i]+(1-t)*boardNormal[i]));
   approx(T.walkFloor(...p),deck);assert.equal(T.walkFloor(...p,true),null);
  }
  // Paving covering the stone from the inside of the bend would flicker.
  assert.equal(T.walkFloor(a[0]+.1*boardNormal[1]-.7*boardNormal[0],a[1]-.1*boardNormal[0]-.7*boardNormal[1]),null);
 }finally{T.registerDecks([]);}
});

test('Kexue Road follows the screened cross-track photons between two unchanged classroom aprons',()=>{
 const survey=JSON.parse(read('data/campus-laser-controls.json')).scienceRoad;
 assert.deepEqual(survey.observations.map(r=>[r.extentSegment,r.role,r.points.length]),
                  [[779903,'fit',5],[779904,'along-track-check',7]]);
 const errors=survey.observations.map(r=>r.points.map(([x,z,h,layer])=>
   h-grid.datum-T.height(x,z)-survey.surfaces[layer].offset).sort((a,b)=>a-b));
 approx(errors[0][2],.173,.008);
 approx(errors[1][3],-.020,.008);
 for(const [x,z,h] of [[255.588852,123.517222,2.460],[257.297961,157.437715,3.248445],
                        [226.698117,144.596055,2.859261],[286.605193,141.258063,2.841720]]){
  approx(T.height(x,z),h,.00005);
 }
 const centre=[256.651655,142.927059],dir=[.99845127,-.05563321];
 const height=(s,n)=>T.height(centre[0]+s*dir[0]-n*dir[1],centre[1]+s*dir[1]+n*dir[0]);
 for(let s=-25;s<25;s+=.5)for(let n=-2.5;n<2.5;n+=.5){
  assert(Math.abs(height(s+.5,n)-height(s,n))<.5*.054);
  assert(Math.abs(height(s,n+.5)-height(s,n))<.5*.042);
 }
});

test('small floating buttress caps meet planted soil at all three qualities and skip hard surfaces',()=>{
 const makeSampler=require(path.join(root,'tools/tree-root-support.cjs'));
 const ctx=vm.createContext({YY:{Builder:function(){}},Float32Array,Map,Set});
 for(const name of ['math','geometry','trees-v46','canopy-branches'])vm.runInContext(read('src/'+name+'.js'),ctx);
 const {M,Geo,Trees46,CanopyBranches:B}=ctx.YY;
 const tree=Trees46.geometry('broad',1).wood,rings=[tree,...tree.qualityLods].map((g,k)=>B.rootRings(g,k));
 const row=new Float32Array(28);row.set(M.transform([0,0,0],[11,11,11],0));row[21]=850530;
 const soil=new Float32Array(28);soil.set(M.identity());
 const plane=y=>new Geo.Geometry().quad([-3,y,-3],[-3,y,3],[3,y,3],[3,y,-3]);
 function solve(key,mat,guard){
  const s=makeSampler();s.register(row,rings[0],()=>0,[],rings.slice(1));
  soil[20]=mat;s.sample(soil,plane(.040),key);
  if(guard)s.sample(soil,plane(.045),'site-island-outcrop-0');
  return s.offsets();
 }
 const [result]=solve('island42-relief',0,false);
 for(const [i,mm] of result.slice(1).entries())for(const tier of rings){
  const gap=Math.min(...tier[i].ring.map(p=>p[1]*11-.040));
  assert.ok(gap>.001&&mm<0&&gap+mm/1000<-.005&&gap+mm/1000>=-.018);
 }
 assert.equal(solve('footpaths-pond-ground-cut-6',7,false).length,0);
 assert.equal(solve('island42-relief',7,false).length,0);
 assert.equal(solve('island42-relief',0,true).length,0);
 const touching=makeSampler();touching.register(row,rings[0],()=>0,[],rings.slice(1));soil[20]=0;
 touching.sample(soil,plane(.069),'island42-relief');
 assert.equal(touching.offsets().length,0);
});

test('Weixiu pond backing clears both bridge channels while the west plate keeps its surrounding datum',()=>{
 const key='weixiu-west-ground-plate',g=Y.Geo.box();
 const input=new Float32Array(56);input.set(Y.M.transform([-887.5,-1.1,-170],[745,1.8,620],0),28);
 input.set([13,999999,0,0],48);input.set([0,0,1,1],52);input[21]=866;
 assert.equal(T.westPlateRow(input),28);
 const kept=Y.SiteFabric.fitCourtyard('box',input,g);assert.equal(kept.count,1);assert.deepEqual(kept.data,input.slice(0,28));
 let count=0;
 T.emitWestPlate({add(k,geom,m,col,meta){
  assert.equal(k,key);assert.equal(col,'#e2e3d8');assert.equal(meta[1],999999);count++;
  const output=T.warp(k,geom),row=input.slice(28),sp=Y.Visibility.prepare(row,output);
  assert.ok(output.v instanceof Float32Array);assert.equal(Buffer.from(output.v.buffer,output.v.byteOffset,output.v.byteLength).length,output.v.length*4);
  T.place(k,row,sp,output,true);assert.deepEqual(sp,Y.Visibility.prepare(row,output));
  const surface=[];
  for(let i=0;i<output.v.length;i+=24)if(output.v[i+4]>.999){
   surface.push([0,8,16].map(j=>Y.M.apply(row,[...output.v.slice(i+j,i+j+3),1])));
  }
  function height(x,z){
   for(const [a,b,c] of surface){
    const bx=b[0]-a[0],bz=b[2]-a[2],cx=c[0]-a[0],cz=c[2]-a[2],det=bx*cz-bz*cx;
    if(Math.abs(det)<1e-12)continue;
    const u=((x-a[0])*cz-(z-a[2])*cx)/det,v=(bx*(z-a[2])-bz*(x-a[0]))/det;
    if(u>=0&&v>=0&&u+v<=1)return a[1];
   }
   return NaN;
  }
  for(const [x,z] of [[-600,-265],[-541,-199],[-590,-248]])approx(height(x,z),-.20);
  for(const [x,z] of [[-1230,-378],[-700,-280],[-518,44]])approx(height(x,z),T.height(-887.5,-170)-.20);
 }},input);assert.equal(count,1);
 const pond=Y.CAMPUS.features.find(f=>f.properties.pickId===866);
 const source=Y.Footprints.surface(pond.geometry,-.2);
 // Warp a rectangle with an actual outer piece as well as the eastern water edge.
 const patch=Y.Footprints.surface({type:'Polygon',coordinates:[[[-545,-260],[-510,-260],[-510,-160],[-545,-160],[-545,-260]]]},-.2);
 const east=T.warp('ground-plate-0-top-pond-ground-cut-0',patch);
 assert.ok(east.v.length&&source.v.length);
 for(let i=0;i<east.v.length;i+=24){
  const centre=[(east.v[i]+east.v[i+8]+east.v[i+16])/3,(east.v[i+2]+east.v[i+10]+east.v[i+18])/3];
  assert.ok(!Y.Footprints.insideRing(centre,pond.geometry.coordinates[0]));
 }
});

test('Laozi shares one photographed west-wall placement across the plinth, pick shape and culling',()=>{
 const local=vm.createContext({YY:{},Float32Array,Set,Map,Math,atob});
 const load=name=>vm.runInContext(read('src/'+name+'.js'),local);
 for(const name of ['data','math','geometry','footprints','visibility','campus-terrain'])load(name);
 const y=local.YY,terrain=y.CampusTerrain,feature=y.CAMPUS.features.find(f=>f.properties.pickId===1116);
 const original=Array.from(feature.properties.centre),mesh={v:new Float32Array([-0.5,0,-0.5,0,1,0,0,0, .5,1,.5,0,1,0,1,1])};
 terrain.configure(grid);
 const trials=[1116,1104].flatMap(id=>[1.62,0,0,0, 0,.16,0,0, 0,0,1.35,0, ...[original[0],.18,original[1]],1, 1,1,1,1,10,id,0,0,0,0,1,1]);
 function apply(){const data=new Float32Array(trials),spatial=y.Visibility.prepare(data,mesh);terrain.place('box',data,spatial,mesh,false);return{data,spatial};}
 const old=apply();load('laozi-west-gate');
 const placed=apply(),p=feature.properties;
 assert.deepEqual(Array.from(p.centre),[366.258,479.078]);
 assert(p.westRoadView.landscape.p[0]<p.centre[0]&&p.westRoadView.portrait.p[0]<p.centre[0]);
 assert.deepEqual(Array.from(p.westRoadView.portrait.p),[348.168,487]);
 assert(Math.abs(p.westRoadView.portrait.yaw-1.078509)<1e-6);
 assert(p.focusObservation46.bounds[2]<475.564&&p.focusObservation46.bounds[5]>p.centre[1]);
 assert(y.Footprints.inside(p.centre,feature.geometry)&&!y.Footprints.inside(original,feature.geometry));
 approx(placed.data[12],p.centre[0]);approx(placed.data[14],p.centre[1]);
 approx(placed.data[13]-placed.data[5]/2,terrain.objectHeight(1116,...p.centre));
 approx(p.height,3.58);approx(p.width,1.35);
 approx(placed.data[5],1.18);approx(Math.hypot(placed.data[0],placed.data[2]),1.35);
 approx(Math.hypot(placed.data[8],placed.data[10]),.78);assert(placed.data[8]<-.77);
 assert.deepEqual(Array.from(placed.data.slice(28)),Array.from(old.data.slice(28)));
 assert.deepEqual(Array.from(placed.spatial.slice(5)),Array.from(old.spatial.slice(5)));
 assert.deepEqual(Array.from(placed.spatial.slice(0,5)),Array.from(y.Visibility.prepare(placed.data,mesh).slice(0,5)));
 assert(p.bounds[0]<p.centre[0]&&p.bounds[2]>p.centre[0]);
 assert(Math.hypot(p.walkApproach.p[0]-p.centre[0],p.walkApproach.p[1]-p.centre[1])>3);
});

test('west-road statue removes only the historic cylindrical tier and its label',()=>{
 const rows=new Float32Array(3*28),bounds=new Float32Array(3*5);
 for(let i=0;i<3;i++){rows[i*28+21]=[1115,1116,1117][i];bounds[i*5]=i+3;}
 for(const key of ['plane','cyl32_1']){
  const fit=Y.SiteFabric.filterPosts(key,rows,bounds);
  assert.equal(fit.count,2);assert.deepEqual([...fit.data],[...rows.slice(0,28),...rows.slice(56)]);
  assert.deepEqual([...fit.spatial],[...bounds.slice(0,5),...bounds.slice(10)]);
  assert.equal(Y.SiteFabric.filterPosts(key,fit.data,fit.spatial),null);
 }
 assert.equal(Y.SiteFabric.filterPosts('sphereSmooth',rows,bounds),null);
});

test('the Wusi track apron retains its ordered vertices in the native relief bake',()=>{
 vm.runInContext(read('src/wusi-track-apron.js'),c);
 for(const key of ['site-walk-wusi-track-apron','site-walk-wusi-track-insets']){
  const expected=new Float32Array(Y.WusiTrackApron.surface(key,T.objectHeight).v);
  const {v,detailWidth}=T.warp(key,{v:expected});
  assert.ok(v instanceof Float32Array);
  assert.equal(detailWidth,0);
  assert.ok(expected.length>0);
  assert.deepEqual(Buffer.from(v.buffer,v.byteOffset,v.byteLength),Buffer.from(expected.buffer));
 }
});

test('Zhihua east terraces occupy opposite ends of the uninterrupted lawn',()=>{
 vm.runInContext(read('src/zhihua-east-court.js'),c);
 const site=Y.ZhihuaEastCourt;
 const surface=(key,u,v)=>{
  const point=site.world(u,v),mesh=T.warp(key,{v:[]}).v,hits=[];
  for(let i=0;i<mesh.length;i+=24){
   const [a,b,d]=[i,i+8,i+16].map(k=>Array.from(mesh.slice(k,k+3)));
   const ax=b[0]-a[0],az=b[2]-a[2],bx=d[0]-a[0],bz=d[2]-a[2],det=ax*bz-az*bx;
   if(det>=-1e-8)continue;
   const x=point[0]-a[0],z=point[1]-a[2],s=(x*bz-z*bx)/det,t=(ax*z-az*x)/det;
   if(s>=0&&t>=0&&s+t<=1)hits.push(a[1]+s*(b[1]-a[1])+t*(d[1]-a[1])-T.height(...point));
  }
  return hits.length?Math.max(...hits):null;
 };
 assert.equal(surface('zh38-east-deck',35,-2.1),null);
 approx(surface('zh38-east-lawn',35,-2.1),.061,.014);
 for(const [u,v] of [[32,-14.1],[35,3.2]]){
  assert.equal(surface('zh38-east-lawn',u,v),null);
  const top=surface('zh38-east-deck',u,v);
  assert(top>.035&&top<.10,'The planar boards must clear the native ground without creating a step.');
 }
 for(const [key,u,v] of [['zh38-east-low-retaining-wall',29.22,3],['zhihua187-timber-seats',37.44,-15.3],['zhihua187-timber-seats',33.4,6.8]])
  approx(surface(key,u,v),.515,.018);
 assert.equal(surface('zh38-east-low-retaining-wall',31.25,-17.8),null);
 assert.equal(surface('zh38-east-hedge',31.25,-18.7),null);
 const soil='zhihua187-planted-soil',hedge=T.warp('zh38-east-hedge',{v:[]}).v;
 assert.equal(surface(soil,39.5,8.8),null);
 assert.equal(surface(soil,34,8.75),null);
 approx(surface(soil,35.32,7.52),.094,.014);
 approx(surface(soil,28.43,-17.71),.375,.014);
 const peaks=[0,0],types=new Set();
 for(let i=0;i<hedge.length;i+=8){
  const [u,v]=site.local(hedge[i],hedge[i+2]),uv=hedge[i+7];
  types.add(uv<0?'stem':'cutout');
  if(v>7.15&&v<7.94){
   const y=hedge[i+1]-T.height(hedge[i],hedge[i+2]);
   if(u>35.12&&u<35.59)peaks[0]=Math.max(peaks[0],y);
   if(u>32.3&&u<33.8)peaks[1]=Math.max(peaks[1],y);
  }
 }
 assert.deepEqual([...types].sort(),['cutout','stem']);
 assert(peaks[0]>.12&&peaks[0]<.32&&peaks[1]>.47,'The open section of the southern planting stays below its neighbours.');

 for(const [key,count] of [['zh38-east-lawn',2],['zh38-east-deck',1],['zh38-east-path',2],['zh38-east-low-retaining-wall',2],['zh38-east-hedge',2]]){
  const rows=new Float32Array(count*28);
  for(let i=0;i<count;i++)rows[i*28+21]=187;
  const fitted=site.fit(key,rows);
  assert.equal(fitted.count,1);assert.equal(fitted.data[21],187);assert.equal(fitted.spatial.length,5);
  rows[21]=189;assert.throws(()=>site.fit(key,rows),/Unexpected Zhihua/);
 }
});
