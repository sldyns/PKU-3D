const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=path.resolve(__dirname,'..'),ctx=vm.createContext({YY:{},Float32Array,Map,Set});
for(const f of ['data','math','geometry','footprints','teaching-courtyard','campus-terrain']){
 vm.runInContext(fs.readFileSync(path.join(root,'src',f+'.js'),'utf8'),ctx,{filename:f});
}
const {TeachingCourtyard:c,CampusTerrain:t,Geo:G}=ctx.YY;
test('the two surveyed classroom walls share an invertible metre frame',()=>{
 const r=c.feature.geometry.coordinates[0];
 for(const [u,v,reference] of [[0,0,r[3]],[0,c.length,r[4]],[Math.hypot(r[2][0]-r[3][0],r[2][1]-r[3][1]),0,r[2]]]){
  const p=c.world(u,v),back=c.local(...p);
  assert.ok(Math.hypot(p[0]-reference[0],p[1]-reference[1])<1e-8);
  assert.ok(Math.hypot(back[0]-u,back[1]-v)<1e-8);
 }
});
test('a covering ground triangle loses exactly the stepped well and retains the upper garden',()=>{
 t.configure({version:1,vertices:[0,0,0,2000,0,0,0,2000,0],triangles:[0,1,2],anchors:[]});
 const g=new G.Geometry();g.tri([140,0,300],[220,0,630],[540,0,370]);
 const mesh=t.warp('campus-land-test',g).v;
 const area=(ax,az,bx,bz,cx,cz)=>(bx-ax)*(cz-az)-(bz-az)*(cx-ax);
 function contains(u,v){
  const [x,z]=c.world(u,v);
  for(let i=0;i<mesh.length;i+=24){
   const sides=[[0,8],[8,16],[16,0]].map(([a,b])=>area(mesh[i+a],mesh[i+a+2],mesh[i+b],mesh[i+b+2],x,z));
   if(Math.min(...sides)>-1e-6||Math.max(...sides)<1e-6)return true;
  }
  return false;
 }
 for(const p of [[40,4],[18,10],[12,15],[5,24]])assert.equal(contains(...p),false);
 for(const p of [[40,9],[23,10],[15.5,15],[9,24],[5,29]])assert.equal(contains(...p),true);
 let remaining=0;
 for(let i=0;i<mesh.length;i+=24)remaining+=Math.abs(area(mesh[i],mesh[i+2],mesh[i+8],mesh[i+10],mesh[i+16],mesh[i+18]))/2;
 const original=Math.abs(area(140,300,220,630,540,370))/2;
 const removed=c.strips.reduce((sum,[a,b,d,e])=>sum+(b-a)*(e-d)*c.det,0);
 assert.ok(Math.abs(original-removed-remaining)<.03);
});
