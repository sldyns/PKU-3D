const assert=require('node:assert/strict'),test=require('node:test');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const {APP,load,capture}=require('./campus338-model-helper.cjs');
function setup(){
 const state=load(),Y=state.Y;
 if(!Y.ServiceBuildingSigns)vm.runInNewContext(fs.readFileSync(path.join(APP,'src/service-building-signs.js'),'utf8'),{YY:Y,Float32Array});
 return state;
}
test('five bilingual or Chinese sign lines face the registered street and retain their building owners',()=>{
 const {Y}=setup(),rows=[];
 Y.ServiceBuildingSigns.emit({add:(key,g,m,col,p)=>rows.push({key,g,m,p,col})});
 const words=rows.filter(r=>r.key.endsWith('-letters'));
 assert.equal(words.length,5);
 for(const r of words){
  const [nx,nz]=r.p[1]===17?[.404,.915]:r.p[1]===876?[-.023,-.999]:[-.997,.075];
  assert.ok(r.m[8]*nx+r.m[10]*nz>.999,'text faces the street');
  assert.ok(r.m[0]*nz-r.m[2]*nx>.999,'letters read from left to right');
  assert.ok(r.g.v.length>1000);
  assert.ok(Array.from(r.g.v).every(Number.isFinite));
  let front=0;for(let j=0;j<r.g.v.length;j+=24)if(r.g.v[j+5]>.99)front++;
  assert.ok(front>30,'many outward-facing glyph triangles');
 }
 const group=key=>rows.find(r=>r.key===key);
 const backing=group('service-hotel-red-cladding'),cn=group('service-hotel-letters');
 const depth=Math.hypot(backing.m[8],backing.m[10]);
 const gap=((cn.m[12]-backing.m[12])*backing.m[8]+(cn.m[14]-backing.m[14])*backing.m[10])/depth;
 assert.ok(gap>depth/2+.0005,'hotel letters stand outside their cladding');
});
test('registered supplementary hotel door cuts the original west bay and preserves the northern door',()=>{
 const state=setup(),{Y}=state;const {out}=capture(state,1338),all=out.filter(r=>r.k==='resource-hotel338-box');
 const raw=new Float32Array(all.flatMap(r=>[...r.m,1,1,1,1,...r.p,0,0,0,0]));
 const geo=Y.Geo.box();const services=Y.ServiceBuildingSigns;
 assert.equal(services.handles('resource-hotel338-box'),true);
 assert.equal(services.handles('resource-hotel338-flat-roof'),false);
 const result=services.fit('resource-hotel338-box',raw,null,geo);assert.ok(result);
 const hit=(data,station,y)=>{
  const origin=Y.ResourceHotel338.world(-.17,station),p=[origin[0],y,origin[1]];
  for(let i=0;i<data.length;i+=28){
   const r=data.subarray(i,i+28),v=[p[0]-r[12],p[1]-r[13],p[2]-r[14]];
   if([0,1,2].every(j=>{const ax=[r[4*j],r[4*j+1],r[4*j+2]],dot=ax.reduce((s,a,k)=>s+a*v[k],0);return Math.abs(dot)<ax.reduce((s,a)=>s+a*a,0)*.5-1e-7;}))return true;
  }
  return false;
 };
 assert.ok(hit(raw,83.72,.32),'old panel occupied the new doorway');
 for(const x of [82.03,82.71,83.72,85.35])for(const y of [.16,.3,.8,1.42,2.75,3.12]){
  assert.equal(hit(result.data,x,y),false,'opening clear at '+x+','+y);
 }
 for(const x of [30,67.70,69.15,71.3,93.3,96])for(const y of [.3,1.4,3.34]){
  assert.equal(hit(result.data,x,y),hit(raw,x,y),'other openings and wall remain at '+x+','+y);
 }
});
test('hospital curtain wall replaces exactly three arc spans, with glazed doors, canopy and no residual wall',()=>{
 const state=setup(),{Y}=state,svc=Y.ServiceBuildingSigns,base=capture(state,17).out;
 const row=r=>new Float32Array([...r.m,1,1,1,1,...r.p,0,0,0,0]);
 // The other entrance is on the northwest courtyard. Keep its cut, roof,
 // approach, canopy, floor and door intact while fitting this southeast bay.
 assert.ok(!svc.handles('hospital17-canopy'));
 assert.ok(!svc.handles('hospital17-vestibule-floor'));
 for(const type of ['walls','plinth']){
  const src=base.find(r=>r.k==='v30-'+type+'-17-hospital');
  const ref={v:src.v},fit=svc.fit(src.k,row(src),null,ref);
  assert.ok(fit);assert.equal(src.v.length-fit.geometry.v.length,6*24);
  const remain=new Set();for(let i=0;i<fit.geometry.v.length;i+=24)remain.add(Array.from(fit.geometry.v.slice(i,i+24)).join(','));
  for(let i=0;i<src.v.length;i+=24){
   const tri=src.v.slice(i,i+24),midX=(tri[0]+tri[8]+tri[16])/3,midZ=(tri[2]+tri[10]+tri[18])/3;
   assert.equal(remain.has(tri.join(',')),!(midX>383.369&&midX<391.44&&midZ>-362.218&&midZ<-357.930));
  }
 }
 const skin=new Map();svc.emit({add:(key,g,m,col,p)=>{
  if(p[1]!==17)return;
  if(!skin.has(key))skin.set(key,[]);skin.get(key).push({m,g});
 }});
 assert.equal(skin.get('service-clinic-door-glass').length,4);
 assert.equal(skin.get('service-clinic-upper-glass').length,3);
 const shade=skin.get('service-clinic-curved-canopy')[0].g.v;
 assert.ok(shade.some((v,i)=>i%8===2&&v>1.70));
 for(const part of skin.get('service-clinic-door-glass')){
  assert.ok(Math.abs(part.m[13]-part.m[5]/2-.032)<.0001);
 }
});
test('hotel window and wall bays frame the lettering without glazing behind the red panel',()=>{
 const {Y}=setup(),objects=[];Y.ServiceBuildingSigns.emit({add:(key,g,m,c,p)=>{if(p[1]===1338)objects.push({key,m});}});
 const board=objects.find(r=>r.key==='service-hotel-red-cladding').m;
 const w=Math.hypot(board[0],board[2]),ux=board[0]/w,uz=board[2]/w,lo=board[13]-board[5]/2,hi=board[13]+board[5]/2;
 const adjacent=objects.filter(r=>r.key==='service-hotel-bay-glazing');
 let left=0,right=0,above=0;
 for(const {m} of adjacent){
  const mid=(m[12]-board[12])*ux+(m[14]-board[14])*uz,half=Math.hypot(m[0],m[2])/2;
  if(mid+half < -w/2)left++;
  else if(mid-half > w/2)right++;
  else {assert.ok(m[13]-m[5]/2>=hi-.002||m[13]+m[5]/2<=lo+.002,'every window clears its solid sign field');above++;}
 }
 assert.ok(left>=5&&right>=5&&above===4);
});
