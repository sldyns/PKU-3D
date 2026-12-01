const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const src=path.join(__dirname,'../src');
const ctx=vm.createContext({});
for(const file of [path.join(src,'math.js'),path.join(src,'geometry.js'),path.join(src,'island-entry-lamps.js')]){
 vm.runInContext(fs.readFileSync(file,'utf8'),ctx);
}
const emit=ctx.YY.IslandEntryLamps.emit;
test('two independent placements reuse the frame and the existing daylight-responsive diffuser material',()=>{
 const rows=[],sites=[{x:1,z:2,groundY:.3,shaftHeight:3.1,yaw:Math.PI/2,reliefOffset:-.75},
  {x:-2,z:5,groundY:.21,shaftHeight:2.9,yaw:.1,reliefOffset:-1.15}];
 emit({add:(...args)=>rows.push(args)},sites);
 assert.equal(rows.length,4);
 for(let i=0;i<2;i++){
  const [frame,lens]=rows.slice(i*2,i*2+2),site=sites[i],mat=frame[2];
  assert.equal(frame[1],rows[0][1]);assert.equal(lens[1],rows[1][1]);assert.equal(mat,lens[2]);
  assert.deepEqual(Array.from(frame[4]),[9,0,0,0]);assert.deepEqual(Array.from(lens[4]),[12,0,0,0]);
  assert.equal(mat[12],site.x);assert.equal(mat[14],site.z);
  assert.ok(Math.abs(mat[13]+site.reliefOffset-site.groundY)<1e-6);
  assert.ok(Math.abs(mat[0]-site.shaftHeight*Math.cos(site.yaw))<1e-6);
  assert.ok(Math.abs(mat[2]+site.shaftHeight*Math.sin(site.yaw))<1e-6);
 }
 for(const [,mesh] of rows.slice(0,2)){
  for(let i=0;i<mesh.v.length;i+=24){
   const v=mesh.v.slice(i,i+24);assert.ok(v.every(Number.isFinite));
   assert.ok(Math.abs(Math.hypot(...v.slice(3,6))-1)<1e-6);
  }
 }
 const heights=rows[0][1].v.filter((_,i)=>i%8===1);
 assert.equal(Math.min(...heights),-.035);assert.equal(Math.max(...heights),1.026);
 const glass=rows[1][1].v;const xs=glass.filter((_,i)=>i%8===0);
 assert.ok(Math.min(...xs)>.019);assert.ok(Math.max(...xs)<.167);
});
test('an unused lamp module adds no geometry',()=>emit({add(){assert.fail('unexpected geometry')}},[]));

test('default sites inherit the local island landform and keep their surveyed shoulder positions',()=>{
 const rows=[],terrain=(x,z)=>.8+(x+80)*.003+(z+183)*.01;
 ctx.YY.Landscape42={elevation:terrain};
 emit({add:(...a)=>rows.push(a)});
 assert.equal(rows.length,4);
 for(const [i,x,z,top] of [[0,-76.8670,-182.3367,.12],[2,-84.5083,-184.9382,.04]]){
  const m=rows[i][2];assert.ok(Math.abs(m[12]-x)<1e-5&&Math.abs(m[14]-z)<1e-5);
  assert.ok(Math.abs(m[13]-terrain(x,z)-top)<1e-6);
 }
});
test('the two boot and shaft walls stop a capsule while the east rim path centre remains open',()=>{
 const scope=vm.createContext({YY:{},Float32Array,atob});
 for(const f of ['data','math','geometry','models','footprints','architecture-v30','landscape-v42','campus-terrain']){
  vm.runInContext(fs.readFileSync(path.join(src,f+'.js'),'utf8'),scope);
 }
 const T=scope.YY.CampusTerrain,actual=scope.YY.Landscape42;
 ctx.YY.Landscape42=actual;
 const walls=[],sites=[];
 emit({add(k,g,m){
  if(k!=='island-entry-lamp-frame')return;
  sites.push([m[12],m[14],m[13]]);
  for(let i=0;i<g.v.length;i+=24){
   if(Math.min(g.v[i+1],g.v[i+9],g.v[i+17])>.24||Math.abs(g.v[i+4])>.5)continue;
   for(const j of [0,8,16])walls.push(...scope.YY.M.apply(m,[...g.v.slice(i+j,i+j+3),1]).slice(0,3));
  }
 }});
 assert.equal(walls.length/9,48);
 const floor=[];floor.crossingEnd=0;floor.obstacles=walls;T.registerDecks(floor);
 for(const [x,z,y] of sites){
  assert.equal(T.wallHits(x,z,y+.23,y+1.68,.22),true);
  assert.equal(T.wallHits(x+.4,z,y+.23,y+1.68,.22),false);
 }
 const origin=[-80.664,-184.673],d=[17.064,12.303],length=Math.hypot(...d);
 for(let s=0;s<9;s+=.05){
  const x=origin[0]+s*d[0]/length,z=origin[1]+s*d[1]/length;
  assert.equal(T.wallHits(x,z,sites[0][2]+.23,sites[0][2]+1.68,.22),false);
 }
});
