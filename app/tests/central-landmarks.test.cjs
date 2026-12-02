const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=path.resolve(__dirname,'..'),ctx=vm.createContext({YY:{},Float32Array,Map,Set});
for(const file of ['data','math','geometry','models','footprints','visibility','architecture-adapter','architecture-v30','hall45-entry','south-studentcenter46','new-sun-north-court','new-sun-court','studentcenter195-side-stairs','campus-terrain','central-landmarks','hall-stage-roof','hall-court-roof','site-fabric']){
 vm.runInContext(fs.readFileSync(path.join(app,'src',file+'.js'),'utf8'),ctx,{filename:file});
}
const Y=ctx.YY,ink=Y.NewSunInscription=JSON.parse(fs.readFileSync(path.join(app,'data/new-sun-inscription.json')));
Y.NewSunNorthInscription=JSON.parse(fs.readFileSync(path.join(app,'data/new-sun-north-inscription.json')));
Y.NewSunEntranceSigns=JSON.parse(fs.readFileSync(path.join(app,'data/new-sun-entrance-signs.json')));
const {frame,sourceFrame}=Y.Hall45Entry,root=Y.M.multiply(Y.M.transform([frame.centre[0],0,frame.centre[1]],[(frame.w-.15)/sourceFrame.w,1,(frame.d-.15)/sourceFrame.d],frame.r),Y.M.transform([0,0,-sourceFrame.centre[1]],[1,1,1],0));
const rows=new Map();
Y.CentralLandmarks.emit({add(key,g,m,c,meta){if(!rows.has(key))rows.set(key,[]);rows.get(key).push({g,m,meta});}},root);
test('Centennial Hall exposes its metric hipped roof from both photographed plaza positions',()=>{
 const bed=rows.get('centennial-stage-tile-beds')[0],hips=rows.get('centennial-stage-hip-caps')[0].g.v;
 const vs=bed.g.v,verts=Array.from({length:vs.length/8},(_,i)=>vs.slice(8*i,8*i+3));
 assert.equal(verts.length,12);assert.equal(Math.max(...verts.map(v=>v[0]))-Math.min(...verts.map(v=>v[0])),23.84);
 assert.equal(Math.max(...verts.map(v=>v[2]))-Math.min(...verts.map(v=>v[2])),26.87);
 const peak=verts.find(v=>v[1]===34.70),front=26.87/2;
 assert.ok(Math.abs(front-peak[2]-10.8)<1e-6);
 assert.ok(Math.abs(Math.max(...hips.filter((_,i)=>i%8===1))-34.8)<1e-6);
 assert.equal(rows.get('centennial-stage-tile-ribs')[0].g.v.length/24,12*(2*Math.round(23.84/.30)+2*Math.round(26.87/.30)));
 const at=q=>{const v=Y.M.apply(bed.m,[...q,1]);return [v[0],v[1]+4.42,v[2]];};
 const target=[42.58069,28.26929,380.63831];
 for(const [eye,observed]of [[[84.21766,6.73663,415.76244],.05556],[[77.57514,6.73487,408.66857],.03096]]){
  const view=Y.M.lookAt(eye,target),proj=q=>{const p=Y.M.apply(view,[...at(q),1]);return [p[0]/-p[2],p[1]/-p[2]];};
  const width=proj([11.92,28.01,front])[0]-proj([-11.92,28.01,front])[0];
  const rise=(proj(peak)[1]-proj([0,28.01,front])[1])/width;
  assert.ok(rise>0&&Math.abs(rise-observed)<.012);
 }
});
test('the west stage return clears the roof light, and the entry landing stays level',()=>{
 const ret=rows.get('centennial-stage-return-walls')[0],light=Y.HallCourtRoof.survey();
 const m=Y.M.multiply(Y.M.inverse(light.matrix),ret.m);
 for(let i=0;i<ret.g.v.length;i+=8){
  if(ret.g.v[i]>=0)continue;
  const q=Y.M.apply(m,[...ret.g.v.slice(i,i+3),1]);
  assert.ok(q[0]>light.rimRadius+.17);
 }
 const entry=new Float32Array(28);entry.set(Y.M.transform([0,.6586,0],[2,8,1]));
 assert.equal(Y.HallStageRoof.fitFrame('hall45-band151-stone',entry,0),true);
 assert.ok(Math.abs(entry[13]-.6586)<1e-5&&entry[5]<8);
 const wing=new Float32Array(28);wing.set(Y.M.transform([0,.3,0],[2,.6,1]));const original=wing.slice();
 assert.equal(Y.HallStageRoof.fitFrame('hall45-entry-box',wing,0),false);assert.deepEqual(wing,original);
 const fixture=rows.get('centennial-tower-window-reveal')[0],testRow=new Float32Array(28);
 testRow.set(fixture.m);assert(Y.HallStageRoof.fitFrame('centennial-tower-window-reveal',testRow,0));
 const xRatio=Math.hypot(testRow[0],testRow[2])/Math.hypot(fixture.m[0],fixture.m[2]);
 assert.ok(Math.abs(xRatio-testRow[5]/fixture.m[5])<1e-6);
});
test('the two lower tablet windows meet the sill and sit behind the central brick pier',()=>{
 const geometry=part=>rows.get('new-sun-tablet-wing-'+part)[0].g.v;
 const values=(part,k)=>Array.from(geometry(part)).filter((_,i)=>i%8===k);
 const front=Math.max(...values('brick',0)),pane=Math.max(...values('glass',0));
 const sill=Y.NewSunTablet.bottom+Y.NewSunTablet.height+.014;
 assert.ok(front-pane>.57&&front-pane<.62);
 assert.ok(values('sill',1).some(y=>Math.abs(y-sill)<1e-7));
 assert.ok(Math.abs(Math.min(...values('glass',1))-sill-.035)<1e-7);
 assert.equal(rows.get('centennial-pier-courses').length,16);
 const faces=rows.get('centennial-pier-courses')[0].g.v;
 assert.ok(faces.some((v,i)=>i%8===1&&Math.abs(v-9.536)<1e-6));
});
test('the Centennial inscription is one outward-facing relief inside its stone surround',()=>{
 const [{g,m,meta}]=rows.get('centennial-carved-stone'),[{g:frameMesh}]=rows.get('centennial-plaque-frame');
 const width=Math.hypot(m[0],m[1],m[2]),height=m[5];
 assert.ok(width/height>1.70&&width/height<1.80);
 assert.deepEqual(Array.from(meta.slice(0,2)),[59,45]);
 assert.equal(g.v.length,6*8);assert.equal(frameMesh.v.length,12*6*8);
 for(let i=0;i<g.v.length;i+=8){
  assert.equal(g.v[i+5],1);assert.equal(g.v[i+6],g.v[i]+.5);assert.equal(g.v[i+7],g.v[i+1]+.5);
 }
});
test('the photographed inscription has three body lines and a right-aligned signature facing the visitor',()=>{
 const {g,m,meta}=rows.get('new-sun-stele-inscription')[0],lines=[0,0,0,0];
 for(let i=0;i<ink.points.length;i+=2){
  const x=ink.points[i],y=ink.points[i+1],line=y<94?0:y<147?1:y<198?2:3;lines[line]++;
  if(line===3)assert.ok(x>ink.size[0]*.7,'signature belongs on the right');
 }
 assert.ok(lines.every(n=>n>80));assert.equal(g.v.length/24,ink.triangles.length/3);
 for(let i=0;i<g.v.length;i+=8)assert.ok(g.v[i+5]>.999,'front face has consistent winding');
 const front=Y.M.apply(m,[0,0,.1,1]),at=Y.StudentCenterSouth46.local([m[12],m[14]]),toward=Y.StudentCenterSouth46.local([front[0],front[2]]);
 assert.ok(toward[0]>at[0]);assert.equal(meta[1],195);
});
test('separate street-facing tablet stations rest on raised platforms and keep their viewing points outside the beds',()=>{
 const p=Y.NewSunTablet,local=Y.StudentCenterSouth46.local,stone=rows.get('new-sun-stele-stone');
 const platforms=rows.get('new-sun-tablet-platform'),ink=Y.NewSunNorthInscription;
 assert.equal(platforms.length,2);
 assert.ok(p.v-p.north.v>50);
 const bands=[0,0,0];
 for(let i=0;i<ink.points.length;i+=2){
  const x=ink.points[i],y=ink.points[i+1],line=y<106?0:y<180?1:2;
  if(line===2)assert.ok(x>ink.size[0]*.7);
  bands[line]++;
 }
 assert.ok(bands.every(n=>n>80));
 for(const [i,site] of [p,p.north].entries()){
  const [cap,tablet]=stone.slice(2*i,2*i+2);
  assert.ok(Math.abs(cap.m[13]+cap.m[5]/2-p.bottom)<1e-4);
  assert.ok(Math.abs(tablet.m[13]-tablet.m[5]/2-p.bottom)<1e-4);
  const base=platforms[i].m;
  assert.ok(Math.abs(base[13]+base[5]/2-p.bed.top)<1e-4&&p.bed.top>.158+.3);
  const ring=p.bedRing(site).map(local);
  assert.ok(ring.every(([u,v])=>Math.abs(Math.abs(v-site.v)-p.bed.half)<1e-5));
  const relief=rows.get(i?'new-sun-north-inscription':'new-sun-stele-inscription')[0];
  assert.equal(relief.meta[1],195);
  assert.ok(relief.g.v.every((x,j)=>j%8!==5||x>.999));
  const letterCentre=local([relief.m[12],relief.m[14]]);
  assert.ok(Math.abs(letterCentre[1]-site.v)<.001);
  for(const aspect of [1.5,.5]){
   const view=p.approach(i===1,aspect),[u,v]=local(view.p);
   assert.ok(u>site.u+p.bed.front+.3&&Math.abs(v-site.v)<1e-5);
   const d=u-letterCentre[0],x=view.p[0]+Math.sin(view.yaw)*d,z=view.p[1]-Math.cos(view.yaw)*d;
   assert.ok(Math.hypot(x-relief.m[12],z-relief.m[14])<.001);
   assert.ok(Math.abs(.158+1.68+d*Math.tan(view.pitch)-relief.m[13])<.001);
  }
 }
});
test('the west cornice meets its photo profile with the same roof pitch, atrium sill and stone base',()=>{
 const profile=JSON.parse(fs.readFileSync(path.join(app,'data/new-sun-west-profile.json')));
 const geometry=Y.Geo.box(),heights=Y.StudentCenterSouth46.heights;
 function span(key,lo,hi){
  const original=new Float32Array(28);
  original.set(Y.M.transform([5,(lo+hi)/2,12],[2,hi-lo,3],.4));
  const fit=Y.CentralLandmarks.fitWestWing('studentcenter46-west-'+key,original,geometry,profile);
  assert.equal(fit.count,1);assert.equal(fit.geometry,geometry);
  assert.ok(fit.spatial.every(Number.isFinite));
  for(const i of [0,2,8,10,12,14])assert.equal(fit.data[i],original[i]);
  return [fit.data[13]-fit.data[5]/2,fit.data[13]+fit.data[5]/2];
 }
 const match=(pair,a,b)=>assert.ok(Math.abs(pair[0]-a)<1e-5&&Math.abs(pair[1]-b)<1e-5);
 match(span('hip',heights.westEave,heights.westRidge),profile.westEave,profile.westRidge);
 match(span('outside-masonry-box',-.1,heights.entrance),-.1,heights.entrance);
 match(span('above-atrium-masonry-box',heights.glass,heights.westEave),heights.glass,profile.westEave);
 match(span('northeast-upper-masonry-box',heights.wingEave,heights.westEave),heights.wingEave,profile.westEave);
 assert.equal(profile.westRidge-profile.westEave,heights.westRidge-heights.westEave);
});
test('the two tapered street posts leave the centre of the main stair open',()=>{
 const posts=rows.get('new-sun-entrance-bollards');assert.equal(posts.length,2);
 const at=posts.map(({m})=>Y.StudentCenterSouth46.local([m[12],m[14]]));
 assert.ok(at.every(([u,v])=>u>63&&Math.abs(v-28.713)>5.9));
 assert.ok(Math.abs(at[0][1]-at[1][1])>12);
 const mesh=posts[0].g;assert.equal(posts[1].g,mesh);
 const foot=new Set(),caps=new Set();
 for(let i=0;i<mesh.v.length;i+=8){
  const [x,y,z]=mesh.v.slice(i,i+3);
  if(y===0)foot.add(x+','+z);
  if(y>1.2)caps.add(x+','+z);
 }
 assert.equal(foot.size,8);assert.equal(caps.size,1);
 const metal=rows.get('new-sun-bollard-hardware');assert.equal(metal.length,posts.length);
 assert.equal(metal[0].g,metal[1].g);
 metal.forEach((part,i)=>assert.deepEqual(part.m,posts[i].m));
 const points=metal[0].g.v,contact=new Set();
 for(let i=0;i<points.length;i+=8){
  const [x,y,z]=points.slice(i,i+3);
  if(y===0&&(x||z))contact.add(x+','+z);
 }
 assert.deepEqual(contact,foot);
 // The centre of the hanging eye has daylight in a street-facing projection.
 let opening=true;
 for(let i=0;i<points.length;i+=24){
  const tri=[0,8,16].map(offset=>points.slice(i+offset,i+offset+3));
  if(tri.some(v=>v[1]<.83||v[1]>1.01))continue;
  const edges=tri.map((a,k)=>{const b=tri[(k+1)%3];return (b[1]-a[1])*(-a[2])-(b[2]-a[2])*(.924-a[1]);});
  if(edges.every(n=>n>1e-10)||edges.every(n=>n< -1e-10))opening=false;
 }
 assert.equal(opening,true);
});
test('both angled galleries meet the mapped front and their stone pavement faces up',()=>{
 const glass=rows.get('centennial-return-glazing');assert.equal(glass.length,12);
 assert.equal(rows.get('centennial-shoulder-glass').length,2);
 const recesses=rows.get('centennial-tower-recess');assert.equal(recesses.length,6);
 for(const {m} of recesses)assert.ok(Math.abs(Y.M.multiply(Y.M.inverse(root),m)[12])>6,'tower window remains open');
 const ring=Y.CAMPUS.features.find(f=>f.properties.pickId===45).geometry.coordinates[0],edges=[[ring[4],ring[3]],[ring[6],ring[8]]];
 const count=[0,0];for(const {m,meta} of glass){
  const d=edges.map(([a,b])=>Y.Footprints.distSegment([m[12],m[14]],a,b)),side=d[0]<d[1]?0:1;
  assert.ok(Math.abs(d[side]-.45)<.01);count[side]++;assert.equal(meta[1],45);
 }
 assert.deepEqual(count,[5,7]);
 for(const key of ['site-walk-hall-galleries','site-walk-hall-stone-0','site-walk-hall-stone-1']){
  const {g}=rows.get(key)[0];for(let i=0;i<g.v.length;i+=8)assert.ok(g.v[i+4]>.999);
 }
});
test('polished plaza courses turn with the inkstone and each inset has one continuous face',()=>{
 const finishes=[12,10,12,11],directions=new Set(),insets=new Set();
 Y.SiteFabric.configure({roofFactors:[],pavements:[],stepRuns:[],curbs:[],willows:[]},{});
 for(let i=0;i<4;i++){
  const key='site-walk-hall-stone-'+i,[{g,meta}]=rows.get(key);
  const instance=new Float32Array(28);instance.set(meta,20);Y.SiteFabric.paint(key,instance);
  assert.equal(instance[19],finishes[i]);assert.equal(meta[0],i===1||i===3?24:55);
  const v=g.v;
  for(let k=0;k<v.length;k+=24){
   if(i===1){
    for(const [a,b] of [[k,k+8],[k+8,k+16],[k+16,k]]){
     const dx=v[b]-v[a],dz=v[b+2]-v[a+2],du=v[b+6]-v[a+6],dv=v[b+7]-v[a+7];
     assert.ok(Math.abs(Math.hypot(dx,dz)-Math.hypot(du,dv))<.06);
     if(Math.abs(dv)<1e-5&&Math.abs(du)>.2)directions.add(Math.round(Math.atan2(dz,dx)*4/Math.PI+8)%4);
    }
   }else if(i===3){
    const plate=Math.floor((v[k+6]+.25)/2);insets.add(plate);
    for(const n of [k,k+8,k+16]){
     assert.ok(v[n+6]-2*plate>=-1e-5&&v[n+6]-2*plate<=1.00001);
     assert.ok(v[n+7]>=-1e-5&&v[n+7]<=1.00001);
    }
   }
  }
 }
 assert.equal(directions.size,4);assert.deepEqual([...insets].sort((a,b)=>a-b),Array.from({length:12},(_,i)=>i));
});
test('the Alumni Spring has a square wet surface and an open oval basin with a low round outlet',()=>{
 const site=Y.AlumniSpring,f=site.feature,ring=f.geometry.coordinates[0];
 assert.equal(f.properties.id,'way/1157945333');
 assert.equal(ring.length,9);assert.deepEqual(ring[0],ring.at(-1));
 assert.equal(Y.CAMPUS.features.filter(p=>p.properties.pickId===1343).length,1);
 const [{g:water,m,meta}]=rows.get('alumni-spring-water'),dish=rows.get('alumni-spring-dish')[0].g;
 assert.deepEqual(Array.from(meta.slice(0,2)),[4,1343]);assert.equal(water.v.length,6*8);
 const c=f.properties.centre,old=Mpoint(0,45);assert.ok(Math.hypot(c[0]-old[0],c[1]-old[1])>25);
 function Mpoint(x,z){const p=Y.M.apply(root,[x,0,z,1]);return [p[0],p[2]];}
 assert.ok(Math.hypot(c[0]-m[12],c[1]-m[14])<.001);
 let rim=-Infinity,foot=Infinity,halfWidth=0,halfDepth=0;
 for(let i=0;i<dish.v.length;i+=8){
  const [x,y,z]=dish.v.slice(i,i+3);rim=Math.max(rim,y);foot=Math.min(foot,y);
  halfWidth=Math.max(halfWidth,Math.abs(x));halfDepth=Math.max(halfDepth,Math.abs(z));
  assert.ok(Math.hypot(x,z)<=site.radius+.031);
 }
 assert.ok(rim-foot>.32);assert.ok(water.v[1]>rim&&water.v[1]-rim<.005);
 assert.ok(halfWidth>1.78&&halfWidth<1.82&&halfDepth>1.42&&halfDepth<1.47);
 const outlet=rows.get('alumni-spring-nozzle')[0].g.v,extent=[0,0];let outletTop=0;
 for(let i=0;i<outlet.length;i+=8){
  extent[0]=Math.max(extent[0],Math.abs(outlet[i]));extent[1]=Math.max(extent[1],Math.abs(outlet[i+2]));
  outletTop=Math.max(outletTop,outlet[i+1]);
 }
 assert.equal(extent[0],extent[1]);assert.ok(outletTop>foot&&outletTop-foot<.015);
 for(const k of ['skirt','lip','dish','nozzle'])assert.equal(rows.get('alumni-spring-'+k)[0].meta[1],f.properties.pickId);
 assert.equal(rows.has('centennial-plaza-light'),false);assert.equal(rows.get('centennial-planter-lamp-metal').length,2);
 assert.equal(rows.get('centennial-planter-back').length,8);
});
test('four exposed street risers connect the New Sun sill to the established bridge landing',()=>{
 const s=Y.NewSunBridge,{g,meta}=rows.get('new-sun-main-treads')[0],surface=new Set();
 for(let i=0;i<g.v.length;i+=8){assert.ok(g.v[i+4]>.999);surface.add(Math.round(g.v[i+1]*1000));}
 assert.deepEqual([...surface].sort((a,b)=>a-b),[485,770,1055,1340]);assert.equal(meta[1],195);
 for(let j=0;j<4;j++){
  const u=s.front-j*s.going-.15,p=Y.StudentCenterSouth46.world([u,s.centre]);
  assert.ok(s.inFlight(...p));assert.ok(Math.abs(s.topAt(u)-s.floor-(j+1)*s.rise)<1e-6);
 }
 const off=Y.StudentCenterSouth46.world([s.front-.3,s.centre+7]);assert.equal(s.inFlight(...off),false);
 const inner=rows.get('new-sun-inner-treads')[0].g,levels=new Set();
 for(let i=0;i<inner.v.length;i+=8)levels.add(Math.round(inner.v[i+1]*1000));
 assert.deepEqual([...levels].sort((a,b)=>a-b),[1595,1850]);
 assert.ok(s.inFlight(...Y.StudentCenterSouth46.world([s.inner.front-.3,s.centre])));
});
test('the straight hall parapet has a continuous upper edge and eight fittings over its paired piers',()=>{
 const {g,meta}=rows.get('centennial-fascia-insets')[0],panels=rows.get('centennial-fascia-stone')[0].g;
 assert.equal(g.v.length,8*6*8);assert.equal(meta[1],45);
 for(let j=0;j<8;j++){
  const xs=[];for(let i=j*48;i<(j+1)*48;i+=8)xs.push(g.v[i]);
  assert.ok(Math.abs((Math.min(...xs)+Math.max(...xs))/2-[-32,-24,-16,-8,8,16,24,32][j])<1e-6);
 }
 const heights=panels.v.filter((_,i)=>i%8===1);
 assert.ok(Math.min(...heights)>11.91&&Math.max(...heights)===14.28);
});

test('the old wing roof clears the full arcade and retains the surface behind and beside it',()=>{
 const world=(x,z)=>Array.from(Y.AlumniSpring.world(x,z));
 const old=Y.Footprints.surface({type:'Polygon',coordinates:[[
  world(-40,18),world(-40,34),world(40,34),world(40,18),world(-40,18)
 ]]},10.50);
 const row=new Float32Array(28);row.set(Y.M.identity());row[20]=25;row[21]=45;
 const v=Y.CentralLandmarks.fitHall('v30-flat-roof-45-hall-wings',row,old).geometry.v;
 function covered(x,z){
  const [px,pz]=world(x,z);
  for(let i=0;i<v.length;i+=24){
   const side=(a,b)=>(v[b]-v[a])*(pz-v[a+2])-(v[b+2]-v[a+2])*(px-v[a]);
   const edges=[side(i,i+8),side(i+8,i+16),side(i+16,i)];
   if(edges.every(e=>e>=-.0001)||edges.every(e=>e<=.0001))return true;
  }
  return false;
 }
 for(const x of [-30,-12,0,12,30]){
  assert.equal(covered(x,25.4),true);
  assert.equal(covered(x,25.9),false);assert.equal(covered(x,28.7),false);
  assert.equal(covered(x,32.3),true);
 }
 for(const x of [-37,37])assert.equal(covered(x,28.7),true);
});

test('both end pavilions carry the image-registered hipped roofs and paired high windows',()=>{
 const roofs=rows.get('centennial-pavilion-roof'),tiles=rows.get('centennial-pavilion-tile');
 assert.equal(roofs.length,2);assert.equal(roofs[0].g,roofs[1].g);
 assert.equal(tiles.length,8);assert.ok(tiles.every(t=>t.g===tiles[0].g));assert.equal(rows.get('centennial-octagonal-pane').length,2);
 for(const {g,m} of roofs){
  assert.equal(g.v.length,4*3*8);
  const ys=[];for(let i=0;i<g.v.length;i+=8){assert.ok(g.v[i+4]>.95);ys.push(g.v[i+1]+m[13]);}
  assert.ok(Math.abs(Math.min(...ys)-20.8)<.01&&Math.abs(Math.max(...ys)-22.3)<.01);
 }
 const {g}=tiles[0];let roofFace=0;for(let i=0;i<g.v.length;i+=8)if(g.v[i+4]>.2)roofFace++;
 assert.ok(roofFace>g.v.length/8*.8,'tile surfaces face the sky');
});

test('the New Sun upper sash is behind the soffit and has six lights between the brick reveals',()=>{
 const shape=k=>rows.get('new-sun-portal-'+k)[0].g.v,cubeFloats=Y.Geo.box().v.length;
 const windows=shape('rear-glass'),bars=shape('upper-sash'),soffit=shape('plaster'),jamb=shape('jamb');
 assert.equal(windows.length/cubeFloats,6);assert.equal(bars.length/cubeFloats,12);
 function extent(v,axis){const a=[];for(let i=axis;i<v.length;i+=8)a.push(v[i]);return [Math.min(...a),Math.max(...a)];}
 const [left,right]=extent(bars,2),[bottom,head]=extent(bars,1);
 assert.ok(right-left>5.0&&right-left<5.19&&head>9.20&&head<9.25&&bottom<5.91);
 assert.ok(extent(soffit,0)[1]-extent(bars,0)[1]>1.50&&extent(bars,0)[0]-extent(windows,0)[1]>1.8);
 assert.ok(extent(jamb,2)[0]<-3.24&&extent(jamb,2)[1]>3.24);
 const model=Y.StudentCenterSouth46,cube=Y.Geo.box(),input=new Float32Array(12*28);
 for(let i=0;i<12;i++){
  const [x,z]=model.world([40.74,28.713+(i===0?-5.65:i===11?5.65:(i-5.5)*.55)]);
  const at=i*28;input.set(Y.M.transform([x,7.9,z],[1,1,1],0),at);input[at+20]=i%3?6:5;input[at+21]=195;
 }
 const fitted=Y.CentralLandmarks.fitSunEntrance('studentcenter46-east-front-upper-box',input,cube);
 assert.equal(fitted.count,2);
 for(const [i,original] of [[0,0],[28,11*28]]){
  const [u,v]=model.local([fitted.data[i+12],fitted.data[i+14]]);
  assert.ok(Math.abs(u-36.09)<.001&&Math.abs(Math.abs(v-28.713)-5.65)<.001);
  for(let j=0;j<28;j++)if(j!==12&&j!==14)assert.equal(fitted.data[i+j],input[original+j]);
 }
});
test('eight lights sit behind two rows of masonry and show a different reveal at each bay',()=>{
 const v=rows.get('new-sun-portal-bay-brick')[0].g.v,stride=Y.Geo.box().v.length,boxes=[];
 for(let start=0;start<v.length;start+=stride){
  const u=[],s=[];for(let i=start;i<start+stride;i+=8){u.push(v[i]);s.push(v[i+2]);}
  boxes.push([Math.min(...u),Math.max(...u),Math.min(...s),Math.max(...s)]);
 }
 const blocked=(u,s)=>boxes.some(([u0,u1,s0,s1])=>u>=u0&&u<=u1&&s>=s0&&s<=s1);
 for(const sign of [-1,1])for(const s of [5.65,9.25,12.85,16.45]){
  assert.equal(blocked(41.65,sign*s),false);
  assert.equal(blocked(41.65,sign*(s+.96)),true);
  assert.equal(blocked(36.09,sign*s),false);
  assert.equal(blocked(36.09,sign*(s+1.08)),true);
 }
 // Sight through the centre of an outer aperture reaches brick at the
 // rear, while the same sight through the innermost aperture reaches glass.
 const rearSight=s=>s*(76.5-36.09)/(76.5-41.69);
 for(const side of [-1,1]){
  assert.equal(blocked(36.09,rearSight(side*5.65)),false);
  assert.equal(blocked(36.09,rearSight(side*16.45)),true);
 }
});
test('the tower stone courses line up across the centre panel and the fluted frontage',()=>{
 const fields=['centennial-tower-window-stone','centennial-tower-stone'].map(k=>rows.get(k)[0]);
 const joints=[];
 for(const {g,meta} of fields){
  assert.equal(meta[0],60);
  const edge=new Map();
  for(let i=0;i<g.v.length;i+=8){
   const [x,y,,nx,ny,nz,u,v]=g.v.slice(i,i+8);
   assert.ok(nz>.999&&Math.abs(nx)+Math.abs(ny)<1e-6);
   if(Math.abs(x-5.45)<1e-5)edge.set(y.toFixed(3),[u,v]);
  }
  joints.push(edge);
 }
 for(const y of ['20.280','21.380','21.680','22.470','23.330']){
  const a=joints[0].get(y),b=joints[1].get(y);assert.ok(a&&b);
  assert.ok(a.every((x,i)=>Math.abs(x-b[i])<1e-6));
 }
 assert.ok(Math.abs(joints[0].get('21.680')[1]-joints[0].get('21.380')[1]-.30)<1e-6);
 const v=fields[0].g.v,frame=fields[0].m;
 const aspect=Math.hypot(frame[4],frame[5],frame[6])/Math.hypot(frame[0],frame[1],frame[2]);
 let area=0;
 for(let i=0;i<v.length;i+=24){
  area+=((v[i+8]-v[i])*(v[i+17]-v[i+1])-(v[i+16]-v[i])*(v[i+9]-v[i+1]))*.5;
 }
 const opening=4*2.67**2*Math.sin(Math.PI/4)*aspect;
 assert.ok(Math.abs(area-(10.90*(26.81-14.20)-opening))<1e-5,'the dressed centre panel tiles the wall once and leaves the octagon open');
});
test('the Centennial tower has an open octagonal stone surround in front of the sash',()=>{
 const front=rows.get('centennial-tower-window-stone')[0].g.v,bevel=rows.get('centennial-tower-window-reveal')[0].g.v;
 const covers=(x,y)=>{
  for(let i=0;i<front.length;i+=24){
   const cross=(a,b)=>(front[b]-front[a])*(y-front[a+1])-(front[b+1]-front[a+1])*(x-front[a]);
   if(cross(i,i+8)>=0&&cross(i+8,i+16)>=0&&cross(i+16,i)>=0)return true;
  }
  return false;
 };
 assert.equal(covers(0,22.20),false);assert.equal(covers(0,26.4),true);
 assert.ok(bevel.length===3*8*6*8);
 const depths=[];for(let i=2;i<bevel.length;i+=8)depths.push(bevel[i]);
 assert.ok(Math.max(...depths)-Math.min(...depths)>.47&&Math.min(...depths)>14.58);
 const points=Array.from({length:8},(_,i)=>[2.4*Math.sin((i+.5)*Math.PI/4),22.2+2.4*Math.cos((i+.5)*Math.PI/4),14.58]);
 const old=new Y.Geo.Geometry();
 for(let i=1;i<7;i++)old.tri(points[0],points[i],points[i+1],undefined,[[0,0,1],[0,0,1],[0,0,1]]);
 const row=new Float32Array(28);row.set(Y.M.identity());row[20]=5;row[21]=45;
 const band=Y.CentralLandmarks.fitHall('hall-octagon-proportion178-glass',row,old).geometry.v;
 let area=0;
 for(let i=0;i<band.length;i+=24){
  const cross=(band[i+8]-band[i])*(band[i+17]-band[i+1])-(band[i+9]-band[i+1])*(band[i+16]-band[i]);
  assert.ok(cross>0&&band[i+5]>.999,'the glass normal and winding face the plaza');area+=cross/2;
 }
 assert.ok(Math.abs(area+2.4**2-4*2.4**2*Math.sin(Math.PI/4))<.00003,'the centre and perimeter fill the original opening once');
});

test('the terrace pavers cover the court once up to the lower light well and the slot drains',()=>{
 const court=Y.NewSunCourt,model=Y.StudentCenterSouth46,parts=new Map(),src=new Float32Array(28);
 src.set(Y.M.transform([0,0,0],[1,1,1],0));src[21]=195;
 const {geometry,data}=court.fit('studentcenter46-sunken-court-floor',src,Y.Geo.box());
 court.emit({add(k,g,m,col,meta){assert.equal(meta[1],195);parts.set(k,g);}});
 const sum=g=>{let area=0;for(let i=0;i<g.v.length;i+=24){
  const x=g.v[i+8]-g.v[i],z=g.v[i+10]-g.v[i+2],X=g.v[i+16]-g.v[i],Z=g.v[i+18]-g.v[i+2];
  assert(Math.abs(g.v[i+1]-model.heights.court)<1e-6);assert(z*X-x*Z>0);area+=(z*X-x*Z)/2;
 }return area;};
 assert(geometry.v instanceof Float32Array);
 const coverage=[geometry,...['paving-joints','paving','paving-warm'].map(k=>parts.get('new-sun-court-'+k))].reduce((a,g)=>a+sum(g),0);
 const voidArea=Y.NewSunNorthCourt.pavingCuts.reduce((n,[a,b,c,d])=>n+(b-a)*(d-c),0);
 assert(Math.abs(coverage+voidArea-(61.18-41.43)*(2*(20.819-.12)))<.001);
 assert.equal(data[20],26);
 for(let i=0;i<geometry.v.length;i+=8){
  assert(Math.abs(geometry.v[i+6]-(geometry.v[i]-43.84))<1e-5);
  assert(Math.abs(geometry.v[i+7]-(geometry.v[i+2]+18.579))<1e-5);
 }
 const expected=model.world([0,28.713]);assert(Math.hypot(data[12]-expected[0],data[14]-expected[1])<.0001);
});

test('both street flights mirror each stone tread about the bridge and the north return reaches the light well',()=>{
 const court=Y.NewSunNorthCourt,site=Y.StudentCenterSouth46,centre=Y.NewSunBridge.centre;
 const row=new Float32Array(28);row.set(Y.M.identity());row[20]=24;row[21]=195;
 const faces=[];
 function addHorizontal(g,m){
  for(let i=0;i<g.v.length;i+=24){
   if(Math.abs(g.v[i+4]-1)>.00001||Math.abs(g.v[i+1]-g.v[i+9])>.00001||Math.abs(g.v[i+1]-g.v[i+17])>.00001)continue;
   const vertices=[0,8,16].map(offset=>Y.M.apply(m,[...g.v.slice(i+offset,i+offset+3),1]));
   const points=vertices.map(([x,,z])=>site.local([x,z]));
   faces.push({points,y:vertices[0][1]});
  }
 }
 for(const side of ['north','south']){
  const key='studentcenter195-side-stairs-'+side+'-box';
  const part=court.fit(key,row,Y.Geo.box());
  assert.equal(part.count,1);
  addHorizontal(part.geometry,part.data);
 }
 court.emit({add(key,g,m){if(key.includes('tread-joints'))addHorizontal(g,m);}});
 function topAt(u,v){
  let height=-Infinity;
  for(const {points:[[x,z],[bx,bz],[cx,cz]],y} of faces){
   const det=(bx-x)*(cz-z)-(bz-z)*(cx-x);
   if(Math.abs(det)<1e-8)continue;
   const a=((u-x)*(cz-z)-(v-z)*(cx-x))/det,b=((bx-x)*(v-z)-(bz-z)*(u-x))/det;
   if(a>=-1e-6&&b>=-1e-6&&a+b<=1.000001)height=Math.max(height,y);
  }
  return height;
 }
 const {upper,inner,top,landing,lower}=court;
 for(let i=0;i<upper.steps;i++)for(const f of [.04,.27,.5,.74,.96]){
  const u=upper.start-(i+.5)*upper.tread,v=upper.v0+(upper.v1-upper.v0)*f;
  const expected=top+i*(landing-top)/upper.steps;
  for(const z of [v,2*centre-v])assert.ok(Math.abs(topAt(u,z)-expected)<1e-5,`wearing surface at ${u}, ${z}`);
 }
 for(let i=0;i<inner.steps;i++)for(const f of [.08,.5,.92]){
  const u=inner.u0+(inner.u1-inner.u0)*f;
  assert.ok(Math.abs(topAt(u,inner.start+(i+.5)*inner.tread)-(landing+i*(lower-landing)/inner.steps))<1e-5);
 }
 assert.equal(topAt((court.well.u0+inner.u0)*.5,15),-Infinity);
 assert.ok(lower<landing&&landing<top);
 assert.ok(!rows.has('new-sun-stair-edges'),'former transverse south nosings must clear the new flight');
});

test('the lower return keeps its corridor and descends three equal risers to the light-well floor',()=>{
 const n=Y.NewSunNorthCourt,parts={};
 n.emit({add(key,g){parts[key]=g.v;}});
 const tops=[];
 for(const name of ['floor','well-surface']){
  const v=parts['new-sun-court-north-'+name];
  for(let i=0;i<v.length;i+=24){
   if(v[i+4]<.999)continue;
   tops.push({x:[v[i],v[i+8],v[i+16]],z:[v[i+2],v[i+10],v[i+18]],h:v[i+1]});
  }
 }
 const z=(n.garden.start+n.garden.end)/2;
 const top=x=>Math.max(...tops.filter(p=>x>=Math.min(...p.x)&&x<=Math.max(...p.x)&&z>=Math.min(...p.z)&&z<=Math.max(...p.z)).map(p=>p.h));
 for(let i=0;i<4;i++)assert.ok(Math.abs(top(n.garden.edge+(.5-i)*n.garden.step)-(n.lower-i*.15))<1e-5);
 const entry=Y.StudentCenterSouth46.local(n.wellApproach().p);
 assert(entry[0]>n.garden.edge&&entry[0]<n.well.u1&&entry[1]>n.inner.end&&entry[1]<n.well.v1);
});
test('the three stair signs face the public flight with every printed corner on its own panel',()=>{
 const pieces={};Y.NewSunNorthCourt.emit({add(key,g){if(key.includes('north-sign-'))pieces[key.split('north-sign-')[1]]=g.v;}});
 const panels=[];
 for(let first=0;first<pieces.enamel.length;first+=36*8){
  const p=pieces.enamel.slice(first,first+36*8),axis=k=>p.filter((_,i)=>i%8===k);
  panels.push([Math.min(...axis(0)),Math.max(...axis(0)),Math.min(...axis(1)),Math.max(...axis(1)),Math.min(...axis(2))]);
 }
 assert.equal(panels.length,3);assert.equal(panels[1][0],panels[2][0]);assert(panels[0][0]>panels[1][1]&&panels[2][3]<panels[1][2]);
 const hits=panels.map(()=>0),v=pieces.lettering;
 for(let i=0;i<v.length;i+=8){
  const index=panels.findIndex(([l,r,b,t,face])=>v[i]>l&&v[i]<r&&v[i+1]>b&&v[i+1]<t&&Math.abs(face-v[i+2]-.002)<1e-6);
  assert(index>=0&&v[i+5]<-.999);hits[index]++;
 }
 assert(hits.every(x=>x>100));
});

test('the New Sun shop artwork includes the photographed English lines, studio stamp and direction arrow',()=>{
 const {points,triangles}=Y.NewSunEntranceSigns;
 const centres=[];
 for(let i=0;i<triangles.length;i+=3){
  const vertices=triangles.slice(i,i+3).map(vertex=>points.slice(2*vertex,2*vertex+2));
  centres.push([0,1].map(axis=>vertices.reduce((sum,p)=>sum+p[axis],0)/3));
 }
 const count=(x0,y0,x1,y1)=>centres.filter(([x,y])=>x>x0&&x<x1&&y>y0&&y<y1).length;
 assert(count(658,87,882,112)>60,'PKU BOOKSTORE beneath the brush lettering');
 assert(count(686,216,902,232)>65,'English studio subtitle beneath the Chinese name');
 assert(count(551,172,646,235)>100,'studio logotype on the lower left');
 assert(count(904,248,948,269)>5,'direction and diagonal arrow toward the lower right');
 assert.equal(count(488,134,968,140),0,'enamel panels are separated by a gap');
});

test('the four recesses pass through the old soil face while the intervening wall stays closed',()=>{
 const m=Y.StudentCenterSouth46,c=Y.NewSunCourt,g=new Y.Geo.Geometry(),mid=28.713,edge=20.819-.12;
 const point=(s,h)=>{const [x,z]=m.world([41.43,mid+s]);return [x,h,z];};
 g.quad(point(-edge,-2),point(edge,-2),point(edge,-.2),point(-edge,-.2));
 const cut=c.trimPlateWalls(new Float32Array(g.v)),spans=[];
 for(let i=0;i<cut.length;i+=24){
  const dz=[0,8,16].map(j=>m.local([cut[i+j],cut[i+j+2]])[1]-mid);
  spans.push([Math.min(...dz),Math.max(...dz)]);
 }
 const solid=s=>spans.some(([lo,hi])=>s>lo+1e-4&&s<hi-1e-4);
 for(const sign of [-1,1]){
  for(const [s,half]of [[16.45,.79],[19.77,.88]]){
   assert(!solid(sign*s));assert(!solid(sign*(s+half-.02)));assert(solid(sign*(s-half-.08)));
   const door=m.world([41.11,mid+sign*s]);
   assert(Y.Footprints.inside(door,{type:'Polygon',coordinates:[m.walkArea.ring]}));
  }
  assert(solid(sign*18.0));
 }
 assert(solid(0));assert.equal(c.cutPolygons.length,6);
});
function faceHeights(geometry,x,z){
 const hits=[];
 for(let i=0;i<geometry.v.length;i+=24){
  const v=geometry.v,dx=v[i+8]-v[i],dz=v[i+10]-v[i+2],ex=v[i+16]-v[i],ez=v[i+18]-v[i+2];
  const det=dx*ez-dz*ex;if(Math.abs(det)<1e-8)continue;
  const a=((x-v[i])*ez-(z-v[i+2])*ex)/det,b=(dx*(z-v[i+2])-dz*(x-v[i]))/det;
  if(a>=0&&b>=0&&a+b<=1)hits.push(v[i+1]+a*(v[i+9]-v[i+1])+b*(v[i+17]-v[i+1]));
 }
 return hits;
}
test('the court roof light covers its opening once, with a raised octagonal centre',()=>{
 const glass=rows.get('centennial-court-glazing')[0],lantern=rows.get('centennial-court-lantern')[0];
 assert.equal(glass.meta[1],45);assert.deepEqual(Array.from(glass.m),Array.from(lantern.m));
 let flat=0,raised=0;
 for(let z=-5.83;z<5.86;z+=.31)for(let x=-5.81;x<5.86;x+=.33){
  const panels=faceHeights(glass.g,x,z),cap=faceHeights(lantern.g,x,z);
  assert.equal(panels.length+cap.length,1,'one pane at '+[x,z]);
  if(panels.length){flat++;assert.equal(panels[0],11.04);}else{raised++;assert.ok(cap[0]>11.29);}
 }
 assert.ok(flat>900&&raised>200);
});
test('both New Sun bridge landings are covered by dressed stone or a recessed joint',()=>{
 const field=rows.get('new-sun-bridge-paving-field')[0].g,stones=rows.get('new-sun-bridge-paving-stones')[0].g;
 const joints=rows.get('new-sun-bridge-paving-joints')[0].g;
 for(const [back,front,y,count] of [[48.40,58.64,1.34,9],[40.55,47.24,1.85,6]]){
  for(const u of [back+.017,front-.019,back+(front-back)/count])for(const v of [24.213,28.713,30.762]){
   const hits=[...faceHeights(field,u,v),...faceHeights(stones,u,v),...faceHeights(joints,u,v)];
   assert.ok(hits.length>=1);assert.ok(hits.every(h=>h<=y+.00001&&h>=y-.00301));
   assert.equal(new Set(hits.map(h=>Math.round(h*1000))).size,1);
  }
 }
});
test('the baked walking index connects the outer and inner New Sun flights across both stone platforms',t=>{
 const file=path.join(app,'assets/runtime-v46/scene/relief-walkways.json');
 if(!fs.existsSync(file))return t.skip('The packaged walking surface index is generated by the site build');
 ctx.atob=atob;
 const T=Y.CampusTerrain,bridge=Y.NewSunBridge,world=Y.StudentCenterSouth46.world;
 const floor=(u,v)=>T.courtFloor(195,...world([u,v]));
 T.registerDecks(JSON.parse(fs.readFileSync(file,'utf8')));
 try{
  const top=floor(58.8,bridge.centre);
  assert.ok(Number.isFinite(top));
  for(const [a,b,rise] of [[48.42,58.62,0],[41.25,47.22,.51]]){
   for(let u=a;u<b;u+=.17)for(const v of [bridge.centre-2.73,bridge.centre,bridge.centre+3.44]){
    const y=floor(u,v);
    assert.ok(Number.isFinite(y)&&Math.abs(y-top-rise)<.004,'walk support at '+[u,v]);
   }
  }
 }finally{T.registerDecks(null);}
});

test('both street flights and the lower north return support a foot at every staggered stone seam',t=>{
 const file=path.join(app,'assets/runtime-v46/scene/relief-walkways.json');
 if(!fs.existsSync(file))return t.skip('The packaged walking surface index is generated by the site build');
 ctx.atob=atob;
 const terrain=Y.CampusTerrain,model=Y.StudentCenterSouth46,north=Y.NewSunNorthCourt;
 const {upper,inner,top,landing,lower}=north;
 const floor=(u,v)=>terrain.courtFloor(195,...model.world([u,v]));
 terrain.registerDecks(JSON.parse(fs.readFileSync(file,'utf8')));
 try{
  const pad=floor(upper.start+.2,(upper.v0+upper.v1)*.5)-top;
  const flights=[
   [upper,top,landing,(d,f)=>[upper.start-d,upper.v0+(upper.v1-upper.v0)*f]],
   [upper,top,landing,(d,f)=>[upper.start-d,2*Y.NewSunBridge.centre-(upper.v0+(upper.v1-upper.v0)*f)]],
   [inner,landing,lower,(d,f)=>[inner.u0+(inner.u1-inner.u0)*f,inner.start+d]]
  ];
  for(const [flight,from,to,local] of flights){
   const rise=(from-to)/flight.steps;
   for(let i=1;i<flight.steps;i++)for(const f of [.08,.27,.5,.74,.92])for(const margin of [-.00002,0,.00002]){
    const p=local(i*flight.tread+margin,f),h=floor(...p);
    const low=pad+from-i*rise,high=low+rise;
    assert.ok(Number.isFinite(h)&&h>=low-.005&&h<=high+.001,'unsupported step boundary at '+p+': '+h);
   }
  }
 }finally{terrain.registerDecks(null);}
});
test('the library east entrance follows its four stone treads and ends outside the doors',t=>{
 const file=path.join(app,'assets/runtime-v46/scene/relief-walkways.json');
 if(!fs.existsSync(file))return t.skip('The packaged walking surface index is generated by the site build');
 ctx.atob=atob;
 const terrain=Y.CampusTerrain,floor=(x,z)=>terrain.courtFloor(1,x,z);
 terrain.registerDecks(JSON.parse(fs.readFileSync(file,'utf8')));
 try{
  for(const z of [149.2,152.5,155.8]){
   const apron=floor(37.45,z),landing=floor(31,z);
   assert.ok(Number.isFinite(apron)&&Number.isFinite(landing));
   const heights=[36.93,36.58,36.22,35.87].map(x=>floor(x,z));
   for(let i=0;i<4;i++)assert.ok(Math.abs(heights[i]-apron-.08207*(i+1))<.002);
   assert.ok(Math.abs(heights[3]-landing)<.001);
   assert.equal(floor(29.2,z),null);
  }
  for(const z of [147.5,157.5])assert.equal(floor(34,z),null);
 }finally{terrain.registerDecks([]);}
});

test('the plaza path passes the Float32 rim of the Centennial porch without entering unsupported space',t=>{
 const file=path.join(app,'assets/runtime-v46/scene/relief-walkways.json');
 if(!fs.existsSync(file))return t.skip('The packaged walking surface index is generated by the site build');
 ctx.atob=atob;
 for(const file of ['network','walk-network']){
  vm.runInContext(fs.readFileSync(path.join(app,'src',file+'.js'),'utf8'),ctx);
 }
 const viewer=fs.readFileSync(path.join(app,'src/app-v29.js'),'utf8');
 vm.runInContext(viewer.split('/* Time-based orbit transitions')[0],ctx);
 const terrain=Y.CampusTerrain;
 terrain.registerDecks(JSON.parse(fs.readFileSync(file,'utf8')));
 try{
  const road=Y.CAMPUS.features.find(f=>f.properties.id==='way/1160812166');
  const graph=Y.Network.build([{points:road.geometry.coordinates,w:road.properties.width}]);
  const walker=Y.WalkNetwork.createWalker(Y.CAMPUS,{network:graph});
  const p=[67.52374816089701,371.5326402831257],rim=[p[0]-.3,p[1]];
  assert(walker.groundClear(p,.3),'lateral clearance at the edge of the stone');
  const h=walker.surface(...rim);
  assert(Number.isFinite(h));assert.equal(walker.cameraGround(...rim,Infinity),h);
  assert.equal(walker.surface(...rim,h-.01),-Infinity,'a higher floor cannot support a lower layer');
  const closed=Y.CentennialPorch.walkArea.ring[0];
  assert(!walker.allowed(closed),'the glazing and closed porch remain solid');
 }finally{terrain.registerDecks(null);}
});
