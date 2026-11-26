const {test}=require('node:test'),assert=require('node:assert/strict');
const {create,lift}=require('../tools/footprint-contact.cjs');
const transform=(x=0,y=0,z=0)=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,x,y,z,1,0,0,0,1,24,422,0,0,0,0,1,1]);
function quad(x0,x1,z0,z1,height){
 const v=(x,z)=>[x,height(x,z),z,0,1,0,x/4,z];
 const a=v(x0,z0),b=v(x0,z1),c=v(x1,z1),d=v(x1,z0);return [...a,...b,...c,...a,...c,...d];
}
function tris(v){const ls=[];for(let i=0;i<v.length;i+=24)ls.push([0,8,16].map(n=>v.slice(i+n,i+n+8)));return ls;}
test('a narrow mapped outline follows crossings of planes and a raised paving edge without filling its interior',()=>{
 const row=transform(100,3,90),src=quad(0,4,0,.07,()=>.025),clip=create({v:src},row);
 const ground=[...quad(100,104,90,90.07,x=>2.5+.25*(x-100)),...quad(100,104,90,90.07,()=>3),
  ...quad(103,104,90,90.07,()=>3.7)];
 clip.sample(ground,transform(),[102,3,90,4,0]);
 const result=tris(clip.finish(row).v);let area=0;
 for(const t of result){
  const [a,b,c]=t;area+=Math.abs((b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]))/2;
  for(const p of t){assert.ok(p[2]>=0&&p[2]<.070001);assert.equal(p[6],p[0]/4);assert.equal(p[7],p[2]);}
  const x=t.reduce((s,p)=>s+p[0]/3,0),y=t.reduce((s,p)=>s+p[1]/3,0)+3;
  assert.ok(Math.abs(y-(Math.max(3,2.5+.25*x,x>3?3.7:-Infinity)+lift))<1e-5);
  assert.ok(!(Math.min(...t.map(p=>p[0]))<2-1e-5&&Math.max(...t.map(p=>p[0]))>2+1e-5));
 }
 assert.ok(Math.abs(area-4*.07)<1e-6);
});
test('an unsupported length is reported and other owners cannot be draped by mistake',()=>{
 const source={v:quad(0,4,0,.07,()=>0)},row=transform();
 const clip=create(source,row);clip.sample(quad(-1,2,-1,1,()=>0),row,[0,0,0,5,0]);
 assert.throws(()=>clip.finish(row),/Missing drawn terrain/);
 row[21]=421;assert.throws(()=>create(source,row),/transform/);
});
