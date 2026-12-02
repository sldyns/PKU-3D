'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const ctx=vm.createContext({YY:{},Uint16Array,atob});
for(const name of ['math','geometry','old-yard-signs'])vm.runInContext(fs.readFileSync(path.join(__dirname,'../src/'+name+'.js'),'utf8'),ctx);
const result=new Map();
ctx.YY.OldYardSigns.emit({add(key,g,m,col,param){result.set(key,{g,m,id:param[1]});}});
test('each inscription projects beyond the board face and winds outwards',()=>{
 for(const [key,{m,g,id}] of result){
  assert.ok([165,169,269,402].includes(id));if(key.startsWith('huaining79-')||key.endsWith('-plate'))continue;
  const board=result.get(key.slice(0,key.lastIndexOf('-'))+'-plate').m;
  const offset=(m[12]-board[12])*m[8]+(m[14]-board[14])*m[10];
  assert.ok(offset>Math.hypot(board[8],board[10])/2,key);
  assert.ok(g.v.length>=48,key);
  for(let i=0;i<g.v.length;i+=24){
   const v=g.v,a=(v[i+8]-v[i])*(v[i+17]-v[i+1])-(v[i+16]-v[i])*(v[i+9]-v[i+1]);
   assert.ok(a>=-1e-7,key);
  }
 }
});
test('Jingyuan entrance boards face their recorded approaches and lie on the pictured piers',()=>{
 const first=result.get('old-yard-165-court-plate').m,left=result.get('old-yard-165-institute-plate').m;
 assert.ok(first[12]>-201.38&&first[12]<-201.34&&first[14]<127.0&&left[14]>129.97);
 const fifth=result.get('old-yard-169-court-plate').m;
 assert.ok(fifth[8]<0&&fifth[12]<-126.24&&fifth[14]>180.50);
});
test('Yannan 50 occupies the brick between the recessed central doorway and its side windows',()=>{
 const a=result.get('old-yard-269-science-plate').m,b=result.get('old-yard-269-number-plate').m;
 for(const m of [a,b]){
  const dx=m[12]+183.554,dz=m[14]-339.194,r=Math.atan2(.1,7.968);
  const u=Math.abs(dx*Math.cos(r)-dz*Math.sin(r)),d=dx*Math.sin(r)+dz*Math.cos(r);
  assert.ok(u-Math.hypot(m[0],m[2])/2>1.14&&u+Math.hypot(m[0],m[2])/2<1.95);
  assert.ok(d>.011&&d<.018);
 }
 assert.ok(a[12]<b[12]);
});

test('the independent garden plaque and address face the south walk, east of the west range',()=>{
 const sign=result.get('old-yard-402-garden-plate').m,address=result.get('old-yard-402-address-plate').m;
 assert.ok(sign[10]>0&&sign[14]>-347.19&&sign[14]<-347.10);
 assert.ok(address[12]>sign[12]+2.0&&address[13]<sign[13]-1);
 assert.ok(sign[13]-sign[5]/2>2.80&&sign[13]+sign[5]/2<3.55);
});

test('the detached Huaining courtyard gate seats its stone and signs on the path, and closes the courtyard', () => {
 const app=path.resolve(__dirname,'..'),read=file=>fs.readFileSync(path.join(app,file),'utf8');
 const env=vm.createContext({YY:{},Float32Array,atob,performance});
 for(const name of ['data','math','geometry','models','visibility','footprints','network','architecture-adapter','architecture-v30','landscape-v42',
                    'campus-terrain','walk-network','old-yard-signs']){
  vm.runInContext(read('src/'+name+'.js'),env);
 }
 const viewer=read('src/app-v29.js');
 vm.runInContext(viewer.slice(0,viewer.indexOf('/* Time-based orbit transitions')),env);
 const Y=env.YY,T=Y.CampusTerrain,collector=require('../tools/south-entry-surfaces.cjs');
 T.configure(JSON.parse(read('data/campus-relief.json')));
 const paving=[],walls=[],tops={},bounds=[],shifts=[];
 const frame=Math.atan2(2.04,25.49),c=Math.cos(frame),s=Math.sin(frame);
 const at=(u,d)=>[-68.95+c*u+s*d,-347.53-s*u+c*d];
 const toe=at(0,1.11),datum=T.ground(...toe)+.02;
 function place(key,g,m,mat,id){
  const row=new Float32Array(28);row.set(m);row[20]=mat;row[21]=id;
  const spatial=Y.Visibility.prepare(row,g);
  T.place(key,row,spatial,g,false);
  assert.deepEqual([...spatial].map(x=>Math.round(x*1e4)),[...Y.Visibility.prepare(row,g)].map(x=>Math.round(x*1e4)));
  return row;
 }
 Y.OldYardSigns.emit({add(key,g,m,col,[mat,id]){
  if(id!==402)return;
  const row=place(key,g,m,mat,id);
  shifts.push(row[13]+row[5]/2-(m[13]+m[5]/2));
  if(key==='huaining79-threshold'||key==='huaining79-steps')tops[key]=row[13]+row[5]/2;
  if(key.endsWith('-masonry')||key==='huaining79-steps')for(const a of [-.5,.5])for(const b of [-.5,.5]){
   const x=row[12]+a*row[0]+b*row[8],z=row[14]+a*row[2]+b*row[10];
   bounds.push(row[13]-row[5]/2-T.ground(x,z));
  }
  collector.collect(key,()=>g,row,Y,()=>assert.fail('no courtyard opening'),(owner,tri)=>walls.push(...tri.flat()),tri=>paving.push(...tri.flat()));
 }});
 assert(shifts.length>=40 && shifts.every(d=>Math.abs(d-datum)<.0001),'gate body, wall caps, signs and ink move together');
 assert(Math.max(...bounds)<.0001,'stone reaches soil on both flanks and outer nosing');
 const building=T.objectHeight(402,...toe);
 const room=place('math42-wall-402',Y.Geo.box(),Y.M.transform([-80,4,-362],[1,2,1]),24,402);
 assert(Math.abs(room[13]-4-building)<.0001 && datum-building>.1,'original courtyard building retains its own anchor');
 assert.equal(paving.length,8*9);
 paving.crossingEnd=0;paving.obstacles=walls;T.registerDecks(paving);
 const w=Y.WalkNetwork.createWalker(Y.CAMPUS,{network:{nodes:[],edges:[]},trees:[],fenceRuns:[]});
 for(const lateral of [-.48,0,.48]){
  const route=[at(lateral,2)];w.position=route[0];w.supportPoint=null;
  for(let i=1;i<=86;i++){
   const depth=2-i*.02,q=at(lateral,depth);
   assert(w.tryStep(q),'approach at '+depth);route.push(q);
   if(depth>=.62&&depth<=1.09)assert(Math.abs(w.supportHeight()-tops['huaining79-steps'])<.0001);
   if(depth>=.29&&depth<=.57)assert(Math.abs(w.supportHeight()-tops['huaining79-threshold'])<.0001);
  }
  assert(!w.tryStep(at(lateral,.25)),'closed gate leaf blocks the body');
  for(const q of route.slice(0,-1).reverse())assert(w.tryStep(q),'return to the path');
 }
 for(const [u,d] of [[.84,.41],[-.84,.41],[1.70,.067],[-5,.24],[5,.24],[-5,-.24],[5,-.24]]){
  const q=at(u,d);assert(T.wallHits(...q,datum+.164+.23,datum+.164+1.68,.22),'solid gate obstacle '+u);
 }
});

test('Huaining south approach uses jointed stone between the gate and the native lane edge',()=>{
 const Y=ctx.YY,meshes=new Map(),angle=Math.atan2(2.04,25.49),c=Math.cos(angle),s=Math.sin(angle);
 Y.OldYardSigns.emitApproach({add(key,g,m,colour,params){
  assert.equal(params[1],402);
  assert.deepEqual([...m].map(n=>n||0),[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
  meshes.set(key,g.v);
 }});
 assert.equal(meshes.size,4);
 const parts=[...meshes].map(([k,v])=>[k,v]);
 const point=(x,z)=>[-68.95+c*x+s*z,-347.53-s*x+c*z];
 function cover(x,z){
  const [px,pz]=point(x,z);let y=-Infinity,key;
  for(const [name,v] of parts)for(let i=0;i<v.length;i+=24){
   const dx=v[i+8]-v[i],dz=v[i+10]-v[i+2],ex=v[i+16]-v[i],ez=v[i+18]-v[i+2],det=dx*ez-dz*ex;
   if(det>=-1e-9)continue;
   const u=((px-v[i])*ez-(pz-v[i+2])*ex)/det,w=(dx*(pz-v[i+2])-dz*(px-v[i]))/det;
   if(u<0||w<0||u+w>1)continue;
   const h=v[i+1]+u*(v[i+9]-v[i+1])+w*(v[i+17]-v[i+1]);
   if(h>y){y=h;key=name;}
  }
  return {y,key};
 }
 const stone=cover(0,2.25),joint=cover(0,2.13);
 assert(stone.key && !stone.key.endsWith('bed'));
 assert(joint.key.endsWith('bed') && stone.y-joint.y>.005 && stone.y-joint.y<.007);
 for(const x of [-2.13,2.13])assert.equal(cover(x,5).key,undefined,'planting outside the original width');
 for(const x of [-2,0,2]){
  const p=point(x,0),end=(-332.70685-.36992*(p[0]+72)-p[1])/(c+.36992*s);
  assert(cover(x,end-.015).y>.110,'paving meets the elevated lane');
  assert.equal(cover(x,end+.015).key,undefined,'the lane keeps its original surface');
 }
});

test('both stair edging stones share a mesh and lie on opposite sides of the gate',()=>{
 const stones=[];
 ctx.YY.OldYardSigns.emit({add(key,g,m){
  if(key==='huaining79-step-edging')stones.push({g,m});
 }});
 assert.equal(stones.length,2);
 assert.equal(stones[0].g,stones[1].g);
 const gate=result.get('huaining79-steps').m;
 const yaw=Math.atan2(2.04,25.49);
 const x=({m})=>(m[12]-gate[12])*Math.cos(yaw)-(m[14]-gate[14])*Math.sin(yaw);
 assert.ok(Math.abs(x(stones[0])+1.91)<.0001);
 assert.ok(Math.abs(x(stones[1])-1.91)<.0001);
});
