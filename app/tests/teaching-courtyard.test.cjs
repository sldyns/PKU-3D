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
test('only the south opening descends from the eastern bridge deck, with the court clear below',()=>{
 const meshes=new Map(),tree=G.box();ctx.YY.Trees46={geometry:()=>({wood:tree,shade:tree,light:tree})};
 ctx.YY.TeachingCourtModel.emit({add(key,g){meshes.set(key,g.v);}});
 const s=c.bridgeStair;
 function surface(key,u,v){
  const mesh=meshes.get('teaching-court-'+key);let highest=-Infinity;
  for(let i=0;i<mesh.length;i+=24){
   const a=mesh.slice(i,i+3),b=mesh.slice(i+8,i+11),d=mesh.slice(i+16,i+19);
   const area=(b[0]-a[0])*(d[2]-a[2])-(b[2]-a[2])*(d[0]-a[0]);
   if(Math.abs(area)<1e-8)continue;
   const dx=u-a[0],dz=v-a[2],f=(dx*(d[2]-a[2])-dz*(d[0]-a[0]))/area,
    g=((b[0]-a[0])*dz-(b[2]-a[2])*dx)/area;
   if(f>=-1e-6&&g>=-1e-6&&f+g<=1+1e-6)highest=Math.max(highest,a[1]+f*(b[1]-a[1])+g*(d[1]-a[1]));
  }
  return highest;
 }
 for(const u of [s.west+.4,(s.west+s.east)/2,s.east-.4]){
  assert.equal(surface('bridge',u,s.head-.1),c.bridge);
  for(let i=0;i<s.count;i++){
   const v=s.head+(i+.5)*s.going;
   assert.equal(surface('bridge',u,v),-Infinity);
   assert.ok(Math.abs(surface('stairs',u,v)-(c.bridge-(c.bridge-c.rim)*(i+1)/s.count))<1e-6);
   assert.equal(surface('deck',u,v),c.floor);
   assert.equal(surface('rails',u,v),-Infinity);
  }
  assert.ok(Math.abs(surface('stairs',u,s.landingEnd+.005)-c.rim)<1e-6);
  assert.ok(surface('retaining',u,s.landingEnd)<c.rim);
 }
 // The close-ended parapet spans the east face; the south parapet west of the opening stays.
 for(const v of [12.2,14.3,16.2])assert.ok(surface('rails',s.east-.07,v)>c.bridge+.4);
 assert.ok(surface('rails',8.5,17.26)>c.bridge+.8);
 assert.equal(surface('stairs',s.east+.2,14.5),-Infinity);
});
test('the outer approach follows stone beside the planting and joins the original cross-path',()=>{
 const patches=new Map(),tree=G.box();ctx.YY.Trees46={geometry:()=>({wood:tree,shade:tree,light:tree})};
 ctx.YY.TeachingCourtModel.emit({add(key,g){
  if(key==='site-walk-teaching-court'||key==='teaching-court-bed-soil-upper')patches.set(key,g.v);
 }});
 const stone=patches.get('site-walk-teaching-court'),soil=patches.get('teaching-court-bed-soil-upper');
 function contains(mesh,u,v){
  const [x,z]=c.world(u,v);
  for(let i=0;i<mesh.length;i+=24){
   const sides=[[0,8],[8,16],[16,0]].map(([a,b])=>(mesh[i+b]-mesh[i+a])*(z-mesh[i+a+2])-(mesh[i+b+2]-mesh[i+a+2])*(x-mesh[i+a]));
   if(Math.min(...sides)>-1e-7||Math.max(...sides)<1e-7)return true;
  }
  return false;
 }
 for(const [u,v] of [[12.125,17.8],[14.3,21],[14.3,26],[14.1,35.5],[13.8,39.11],[9.8,35.5]]){
  assert.ok(contains(stone,u,v));assert.ok(!contains(soil,u,v));
 }
 for(const [u,v] of [[9.7,23],[10.2,29],[9.2,33],[17,15]]){
  assert.ok(contains(soil,u,v));assert.ok(!contains(stone,u,v));
 }
 assert.ok(t.isSurface('teaching-court-bed-soil-upper'));
});

test('the long upper bed carries paired bamboo with closed roots, seated on its own grade',()=>{
 const tree=G.box(),sets=new Map();
 ctx.YY.Trees46={geometry:()=>({wood:tree,shade:tree,light:tree})};
 ctx.YY.TeachingCourtModel.emit({add(key,g,m,col,props){
  if(!key.startsWith('teaching-court-bamboo-upper-'))return;
  const rows=sets.get(key)||[];rows.push({g,m,props});sets.set(key,rows);
 }});
 const culms=sets.get('teaching-court-bamboo-upper-culms'),leaves=sets.get('teaching-court-bamboo-upper-leaves');
 assert.equal(sets.size,2);assert.equal(culms.length,69);assert.equal(leaves.length,culms.length);
 t.configure(JSON.parse(fs.readFileSync(path.join(root,'data/campus-relief.json'))));
 const transform=(m,x,y,z)=>[m[0]*x+m[4]*y+m[8]*z+m[12],m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]];
 for(let j=0;j<culms.length;j++){
  const culm=culms[j],foliage=leaves[j];assert.deepEqual(culm.m,foliage.m);
  for(const [key,part] of [['culms',culm],['leaves',foliage]]){
   assert.equal(part.g,sets.get('teaching-court-bamboo-upper-'+key)[0].g);
   assert.equal(part.g.plantSeasons,15);assert.equal(part.props[1],92);
   const row=new Float32Array(28);row.set(part.m);row.set(part.props,20);
   t.place('teaching-court-bamboo-upper-'+key,row,new Float32Array(5),part.g);
   assert.ok(Math.abs(row[13]-(t.height(row[12],row[14])+.144))<1e-5);
   const vs=part.g.v;
   for(let i=0;i<vs.length;i+=8){
    const [x,y,z]=transform(row,vs[i],vs[i+1],vs[i+2]),[u,v]=c.local(x,z);
    assert.ok(u>8.8&&u<10.9&&v>21.9&&v<33.6,'an upper shoot enters the paving');
    if(key==='culms'&&i<6*24)assert.ok(y<t.height(x,z)+.158-.010,'each foot cap enters the soil');
   }
  }
 }
});

test('only the upper bridge slab receives the diagonal paving finish',()=>{
 vm.runInContext(fs.readFileSync(path.join(root,'src','site-fabric.js'),'utf8'),ctx);
 const site=ctx.YY.SiteFabric;
 site.configure({stepRuns:[],roofFactors:[],willows:[]},{});
 for(const key of ['teaching-court-bridge','teaching-court-stairs','site-walk-teaching-court','teaching-court-bridge-fascia']){
  const rows=new Float32Array(28);rows[19]=1;rows[20]=55;rows[21]=92;
  const original=rows.slice();site.paint(key,rows);
  if(key==='teaching-court-bridge')original[19]=16;
  assert.deepEqual(rows,original);
 }
});
