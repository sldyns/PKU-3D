const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const context=vm.createContext({YY:{},Float32Array});
for(const file of ['data','math','geometry','footprints','campus-terrain','science-teaching-east-steps','science-teaching-east-wings','science-teaching-east-entry','science-teaching-east-yard']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',file+'.js'),'utf8'),context,{filename:file});
}
const {CAMPUS,Geo,ScienceTeachingEastSteps:steps,ScienceTeachingEastYard:yard}=context.YY;
const feature=id=>CAMPUS.features.find(f=>f.properties.pickId===id);
let paving;
yard.emit({add(key,g){assert.equal(key,'site-walk-science183-east-flags');paving=g.v;}});
function covers(x,z){
 for(let i=0;i<paving.length;i+=24){
  if(paving[i+4]<.9)continue;
  const edges=[[0,8],[8,16],[16,0]].map(([a,b])=>
   (paving[i+b]-paving[i+a])*(z-paving[i+a+2])-(paving[i+b+2]-paving[i+a+2])*(x-paving[i+a]));
  if(Math.max(...edges)<1e-7)return true;
 }
 return false;
}
test('the east yard meets the road edge, the full-width stair toe and the cross aisle',()=>{
 const street=feature(38),mesh=Geo.ribbon(street.geometry.coordinates,street.properties.width,.12).v;
 for(let i=3;i<5;i++){
  const x=mesh[i*48],z=mesh[i*48+2];
  assert(covers(x,z+.015));assert(!covers(x,z-.015));
 }
 const [,northToe,southToe]=steps.walkArea.ring;
 const dx=steps.point(1,0)[0]-steps.point(0,0)[0],dz=steps.point(1,0)[1]-steps.point(0,0)[1];
 for(const t of [.001,.25,.5,.75,.999]){
  const x=northToe[0]+(southToe[0]-northToe[0])*t,z=northToe[1]+(southToe[1]-northToe[1])*t;
  assert(covers(x+.012*dx,z+.012*dz));assert(!covers(x-.012*dx,z-.012*dz));
 }
 const source=feature(587).geometry.coordinates;
 const lane=[source[0],...yard.approachPoints,steps.approachTurn];
 for(let i=1;i<lane.length;i++){
  const [a,b]=[lane[i-1],lane[i]],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
  // The route starts in the carriageway and enters the persistent two-metre aisle.
  for(let length=i===1?4:0;length<len;length+=.2)for(const across of [-.99,.99]){
   assert(covers(a[0]+(dx*length-dz*across)/len,a[1]+(dz*length+dx*across)/len));
  }
 }
 for(const u of [7,17,26,36,48])assert(covers(...steps.point(u,2.85)));
 assert(!covers(...steps.point(51,2.85)));
});
test('four mapped lawns retain their full interiors with paving outside every edge',()=>{
 const lawns=CAMPUS.landcover.filter(f=>/^way\/110098109[2-5]$/.test(f.id));
 assert.equal(lawns.length,4);
 for(const {ring} of lawns){
  const cx=ring.slice(0,-1).reduce((sum,p)=>sum+p[0]/4,0),cz=ring.slice(0,-1).reduce((sum,p)=>sum+p[1]/4,0);
  assert(!covers(cx,cz));
  for(let i=1;i<ring.length;i++){
   const x=(ring[i][0]+ring[i-1][0])/2,z=(ring[i][1]+ring[i-1][1])/2;
   assert(!covers(x+(cx-x)*.01,z+(cz-z)*.01));
   assert(covers(x-(cx-x)*.01,z-(cz-z)*.01));
  }
 }
});
test('the redundant mapped strip retires inside the court and distant path data stays intact',()=>{
 const road=feature(587),old=Geo.ribbon(road.geometry.coordinates,road.properties.width,.12);
 const there=Geo.ribbon([[500,500],[501,508]],2,.12);
 const rest=yard.trimFootway(Float32Array.from([...old.v,...there.v]));
 assert.deepEqual(Array.from(rest),Array.from(Float32Array.from(there.v)));
});
