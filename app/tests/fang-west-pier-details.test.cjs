'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const ctx=vm.createContext({YY:{},Float32Array,atob,performance});
for(const name of ['data','math','geometry','footprints','visibility','models','network','architecture-adapter','architecture-v30',
 'building040-v46','fang-west-entrance','academic-facade-inscriptions','fang-west-pier-details']){
 vm.runInContext(fs.readFileSync(path.join(app,'src',name+'.js'),'utf8'),ctx,{filename:name});
}
const Y=ctx.YY,F=Y.FangWestPierDetails,geometry=Y.Geo.box(),owner=135;
const rows=new Map(),building=Y.CAMPUS.features.find(f=>f.properties.pickId===owner);
const b=Object.assign(Object.create(Y.Builder.prototype),{e:{add(key,geo,m,c,meta){
 if(!rows.has(key))rows.set(key,[]);
 rows.get(key).push(...m,...Y.M.color(c),1,...meta,0,0,1,1);
}},cache:{},origin:[0,0,0],rotation:0,id:owner,anim:0,lettering(){}});
Y.Building040.render(b,building);
const near=(a,b,tol=.001)=>assert(Math.abs(a-b)<tol,a+' compared with '+b);
function fit(key){
 const source=Float32Array.from(rows.get(key)),spatial=Y.Visibility.prepare(source,geometry);
 const fitted=F.fit(key,source,spatial,geometry);
 assert(fitted&&fitted.count===source.length/28+(key==='040-west-portico-box'?2:0));
 assert.equal(F.fit(key,fitted.data,fitted.spatial,geometry),null);
 return {source,data:fitted.data};
}
test('the two photographed west piers widen to 1.56 m and flank the opening used by the walker',()=>{
 const {source,data}=fit('040-west-portico-box'),centres=[];
 const before=Array.from({length:source.length/28},(_,n)=>source.slice(n*28,n*28+28));
 const after=Array.from({length:data.length/28},(_,n)=>data.slice(n*28,n*28+28));
 const wide=r=>Math.hypot(r[0],r[2]);
 for(const row of after.filter(r=>Math.abs(r[5]-3.93)<.001)){
  const old=before.find(r=>Math.hypot(r[12]-row[12],r[14]-row[14])<.001&&Math.abs(wide(r)-.68)<.001);
  assert(old);assert.equal(row[20],18);near(wide(old),.68);near(wide(row),1.56);
  near(row[13]-row[5]/2,old[13]-old[5]/2);near(Math.hypot(row[8],row[10]),.72);
  centres.push(Array.from(row.slice(12,15)));
 }
 const beams=after.filter(r=>Math.abs(r[5]-.36)<.001);
 assert.deepEqual(beams.map(r=>+wide(r).toFixed(2)),[2.62,4.64,2.62]);
 assert.equal(before.filter(r=>after.some(t=>t.every((n,i)=>n===r[i]))).length,before.length-3);
 assert.equal(centres.length,2);near(Math.hypot(...centres[0].map((v,i)=>v-centres[1][i]))-1.56,4.64);
 const ring=Y.FangWestEntrance.area.ring;near(Math.hypot(ring[1][0]-ring[0][0],ring[1][1]-ring[0][1]),4.64);
 const fascia=fit('040-west-portico-040-sign-fascia-box').data;near(Math.hypot(fascia[0],fascia[2]),4.64);
 for(const key of rows.keys())if(key!=='040-west-portico-box'&&!key.includes('sign-fascia')&&!key.includes('lanterns'))assert.equal(F.handles(key),false,key);
 const foreign=source.slice();for(let i=21;i<foreign.length;i+=28)foreign[i]=136;
 assert.equal(F.fit('040-west-portico-box',foreign,Y.Visibility.prepare(foreign,geometry),geometry),null);
});
test('both existing lanterns clear the six signed boards and stay seated on the brick piers',()=>{
 const {source,data}=fit('040-west-portico-040-lanterns-box');
 assert.equal(data.length,16*28);let low=Infinity;
 for(let i=0;i<data.length;i+=28){
  assert.deepEqual(data.slice(i,i+12),source.slice(i,i+12));
  assert.deepEqual(data.slice(i+15,i+28),source.slice(i+15,i+28));
  near(data[i+13]-source[i+13],.75);low=Math.min(low,data[i+13]-data[i+5]/2);
 }
 const mounts=[];
 for(let i=0;i<data.length;i+=28){
  if(Math.abs(data[i+5]-.57)>.001)continue;
  const u=Y.Building040.local([data[i+12],data[i+14]])[0],depth=4.94-u;
  const rear=depth-Math.hypot(data[i+8],data[i+10])/2;
  assert(rear<.34&&rear>.33);
  assert(data[i+13]+data[i+5]/2<3.93);
  mounts.push(rear);
 }
 assert.equal(mounts.length,2);
 const byKey=new Map();
 F.emit({add(key,g,m,color,meta){
  assert.equal(meta[1],owner);
  if(!byKey.has(key))byKey.set(key,[]);
  byKey.get(key).push({g,m,color});
 }});
 const red=byKey.get('academic-entrance-fang-pier-red-boards'),gold=byKey.get('academic-entrance-fang-pier-brass-boards');
 assert.equal(red.length,3);assert.equal(gold.length,3);
 const plate=(r,x,w,top)=>{
  const m=r.m,p=Y.FangWestEntrance.point(x,.34+Math.hypot(m[8],m[10])/2);
  near(m[12],p[0]);near(m[14],p[1]);near(Math.hypot(m[0],m[2]),w);
  near(m[13]+m[5]/2,top);assert(low-top>.28);
 };
 [-3.54,-3.10,-2.66].forEach((x,i)=>plate(red[i],x,.36,2.73));
 plate(gold[0],3.10,.88,2.77);plate(gold[1],2.72,.66,1.795);plate(gold[2],3.48,.66,1.795);
 for(const name of ['gold-lettering','dark-lettering']){
  const [ink]=byKey.get('academic-entrance-fang-pier-'+name);
  assert(ink.g.v.length>240);
  for(let i=0;i<ink.g.v.length;i+=8){
   const [x,y,z,nx,ny,nz]=ink.g.v.slice(i,i+6);assert(z>.357&&nz>.99&&Math.abs(nx)+Math.abs(ny)<.001);
   const within=(name==='gold-lettering'?red:gold.slice(0,2)).some(({m})=>{
    const v=Y.Building040.local([m[12],m[14]])[1]-35.7;
    return Math.abs(x-v)<Math.hypot(m[0],m[2])/2+.001&&Math.abs(y-m[13])<m[5]/2+.001;
   });
   assert(within,'observed strokes remain on the sourced boards');
  }
 }
});
