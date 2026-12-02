'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const env=vm.createContext({YY:{},Float32Array,Map,Set});
for(const file of ['data','math','geometry','models','footprints','architecture-adapter','architecture-v30','visibility','science-two-upper-eaves','science-court-roofs']){
 vm.runInContext(fs.readFileSync(path.join(root,'src',file+'.js'),'utf8'),env,{filename:file});
}
const Y=env.YY,model=Y.ScienceCourtRoofs,parts=new Map();
model.emit({add(k,g,m,c,meta){parts.set(k,{v:g.v,id:meta[1]});}});
function faces(key){
 const {v}=parts.get(key),out=[];
 for(let i=0;i<v.length;i+=24)out.push([0,8,16].map(j=>v.slice(i+j,i+j+8)));
 return out;
}
test('street-facing science roof profiles retain distinct wings, two low bays and open court terraces',()=>{
 for(const id of [15,25,26]){
  const name='science-court-'+id+'-glass',tri=faces(name);
  assert.equal(parts.get(name).id,id);
  assert.ok(tri.every(t=>t.every(p=>p.every(Number.isFinite))));
  const slopes=tri.filter(t=>t[0][4]>.01);
  assert.ok(slopes.every(t=>t[0][4]<.85));
  if(id!==26)assert.equal(slopes.length,tri.length);
  if(id===26){
   assert.equal(slopes.filter(t=>t[0][5]>.65).length,22,'eleven observed south-facing window stacks');
   assert.equal(slopes.filter(t=>t[0][3]>.65).length,26,'thirteen east-facing roof lights in the 2023 street view');
   assert.equal(slopes.filter(t=>t[0][3]<-.65).length,0,'no second parallel roof facing the western return');
  }
  if(id===25)assert.ok(tri.every(t=>t[0][3]<-.65&&t[0][0]<360));
  if(id===15){
   assert.ok(tri.some(t=>t[0][3]>.65&&t[0][1]<19&&t[0][2]>300));
   assert.ok(tri.some(t=>t[0][3]<-.65&&t[0][1]<19&&t[0][2]>300));
   assert.ok(tri.some(t=>t[0][5]>.65&&t[0][2]>290&&t[0][2]<299));
  }
 }
 assert.ok(faces('science-court-15-lower-decks').every(t=>t.every(p=>p[4]>.99&&Math.abs(p[1]-13.55)<.001)));
});
test('the projecting east and south eaves meet at a continuous pair of end cheeks',()=>{
 const [south,east]=Y.ScienceTwoUpperEaves.runs;
 function back(run,first){
  const [,name,a,b]=run,d=Y.ScienceTwoUpperEaves.depth(name);
  const len=Math.hypot(b[0]-a[0],b[1]-a[1]),end=first?a:b;
  return [end[0]+(b[1]-a[1])*d/len,end[1]-(b[0]-a[0])*d/len];
 }
 const ends=[back(south,false),back(east,true)],corner=ends[0];
 assert.ok(Math.hypot(ends[1][0]-corner[0],ends[1][1]-corner[1])<.001);
 const cheeks=faces('science-court-26-cheeks').flat().filter(p=>Math.hypot(p[0]-corner[0],p[2]-corner[1])<.01);
 assert.ok(cheeks.some(p=>p[1]>34)&&cheeks.some(p=>p[1]<26.1));
 const underside=faces('science-court-26-soffit').filter(t=>t[0][4]<-.99);
 for(const [,name,a,b,eave,,,bays] of [south,east]){
  const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const local=p=>[((p[0]-a[0])*(b[0]-a[0])+(p[2]-a[1])*(b[1]-a[1]))/length,
   ((p[0]-a[0])*(b[1]-a[1])-(p[2]-a[1])*(b[0]-a[0]))/length];
  const ribs=underside.filter(t=>Math.abs(t[0][1]-(eave-.59))<.001&&t.every(p=>{
   const [x,v]=local(p);return x>0&&x<length&&v>.17&&v<3.6;
  }));
  assert.equal(ribs.length,2*(2*bays-1),name+' exposed beam soffits');
 }
});
test('the east return has two and three window levels, separate from the tall science blocks',()=>{
 const windows=faces('science-court-link-window');
 assert.equal(windows.length,(2*2+3*4)*2);
 assert.ok(windows.every(t=>t.every(p=>p[3]>.99&&p[0]>400.7)));
 const ys=new Set(faces('science-court-link-deck').flat().map(p=>p[1]));
 assert.deepEqual([...ys].sort((a,b)=>a-b),[7.85,11.55]);
});
test('roof replacement keeps other owners and the five short southern eaves',()=>{
 const g=Y.Geo.box(),rows=new Float32Array(5*28);
 for(const [i,id] of [15,25,26,184,8].entries()){
  rows.set(Y.M.transform([0,26,0]),i*28);rows[i*28+21]=id;
 }
 const fit=model.fit('v19-slope-glass',rows,Y.Visibility.prepare(rows,g),g);
 assert.equal(fit.count,3);assert.deepEqual([fit.data[21],fit.data[49],fit.data[77]],[15,184,8]);
 assert.equal(model.handles('science2-continuous-step-body'),false);
 assert.equal(model.handles('s15-west-canopy'),false);
});
test('the southwest end steps down across the existing solid, without lowering the north end of that wing',()=>{
 const cube=Y.Geo.box(),row=new Float32Array(28);
 row.set(Y.M.transform([358.5,11.25,285.8],[40,22.2,11.2],Math.PI/2+.0482));row[21]=25;
 const fit=model.fit('v19-pale-tile-body',row,Y.Visibility.prepare(row,cube),cube);
 assert.ok(fit.count>4);const top=new Set(),cos=Math.cos(.0482),sin=Math.sin(.0482);
 for(let i=0;i<fit.data.length;i+=28){
  const r=fit.data.subarray(i,i+28),v=sin*(r[12]-358.5)+cos*(r[14]-285.8);
  const cap=Number((r[13]+r[5]/2).toFixed(2));
  if(v<4.5)assert.equal(cap,22.35);else top.add(cap);
 }
 assert.deepEqual([...top].sort((a,b)=>a-b),[8.95,13.15,17.45,21.55]);
});
test('the southwest terrace also retires projections beyond the old west wall',()=>{
 const g=Y.Geo.box(),r=new Float32Array(28);
 r.set(Y.M.transform([353.36,18.85,304.16],[2.8,.16,.49],Math.PI/2+.0482));r[21]=25;
 const fit=model.fit('v19-window-sill',r,Y.Visibility.prepare(r,g),g);
 assert.equal(fit.count,0);
});
