const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=path.resolve(__dirname,'..'),ctx=vm.createContext({YY:{},Float32Array,Map,Set});
for(const file of ['data','math','geometry','models','footprints','visibility','architecture-adapter','architecture-v30','hall45-entry','south-studentcenter46','studentcenter195-side-stairs','central-landmarks','site-fabric']){
 vm.runInContext(fs.readFileSync(path.join(app,'src',file+'.js'),'utf8'),ctx,{filename:file});
}
const Y=ctx.YY,ink=Y.NewSunInscription=JSON.parse(fs.readFileSync(path.join(app,'data/new-sun-inscription.json')));
const {frame,sourceFrame}=Y.Hall45Entry,root=Y.M.multiply(Y.M.transform([frame.centre[0],0,frame.centre[1]],[(frame.w-.15)/sourceFrame.w,1,(frame.d-.15)/sourceFrame.d],frame.r),Y.M.transform([0,0,-sourceFrame.centre[1]],[1,1,1],0));
const rows=new Map();
Y.CentralLandmarks.emit({add(key,g,m,c,meta){if(!rows.has(key))rows.set(key,[]);rows.get(key).push({g,m,meta});}},root);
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
test('both stair finishes point outward and stay within five millimetres of the load-bearing treads',()=>{
 const {g}=rows.get('new-sun-stair-edges')[0],s=Y.StudentCenter195SideStairs;
 assert.equal(g.v.length/24,s.steps*2*4);
 for(let j=0;j<2*s.steps;j++){
  const offset=j*4*24,y=s.top-(s.top-s.floor)*(j%s.steps+1)/s.steps,side=s.plans[Math.floor(j/s.steps)].side;
  assert.ok(Math.abs(g.v[offset+1]-y-.004)<.00001);
  for(let t=0;t<4;t++){
   const k=offset+t*24,a=g.v.slice(k,k+3),b=g.v.slice(k+8,k+11),c=g.v.slice(k+16,k+19),n=Y.M.norm(Y.M.cross(Y.M.sub(b,a),Y.M.sub(c,a)));
   assert.ok(t<2?n[1]>.999:n[2]*side>.995);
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
});
test('both angled galleries meet the mapped front and their stone pavement faces up',()=>{
 const glass=rows.get('centennial-return-glazing');assert.equal(glass.length,14);
 assert.equal(rows.get('centennial-shoulder-glass').length,2);
 const recesses=rows.get('centennial-tower-recess');assert.equal(recesses.length,6);
 for(const {m} of recesses)assert.ok(Math.abs(Y.M.multiply(Y.M.inverse(root),m)[12])>6,'tower window remains open');
 const ring=Y.CAMPUS.features.find(f=>f.properties.pickId===45).geometry.coordinates[0],edges=[[ring[4],ring[3]],[ring[6],ring[8]]];
 const count=[0,0];for(const {m,meta} of glass){
  const d=edges.map(([a,b])=>Y.Footprints.distSegment([m[12],m[14]],a,b)),side=d[0]<d[1]?0:1;
  assert.ok(Math.abs(d[side]-.45)<.01);count[side]++;assert.equal(meta[1],45);
 }
 assert.deepEqual(count,[6,8]);
 for(const key of ['site-walk-hall-galleries','site-walk-hall-stone-0','site-walk-hall-stone-1']){
  const {g}=rows.get(key)[0];for(let i=0;i<g.v.length;i+=8)assert.ok(g.v[i+4]>.999);
 }
});
