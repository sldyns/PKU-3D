'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),read=name=>fs.readFileSync(path.join(app,name),'utf8');
const env=vm.createContext({YY:{},Float32Array,atob,performance});
for(const name of ['data','math','geometry','visibility','models','footprints','network','architecture-adapter','architecture-v30','landscape-v42','campus-terrain','walk-network','honghu-west-rail']){
 vm.runInContext(read('src/'+name+'.js'),env,{filename:name});
}
const Y=env.YY,T=Y.CampusTerrain,groups=new Map();
T.configure(JSON.parse(read('data/campus-relief.json')));
Y.HonghuWestRail.emit({terrain:T,add(key,geom,m,c,meta){
 const group=groups.get(key)||{geom,rows:[]};assert.equal(group.geom,geom);
 group.rows.push(...m,...Y.M.color(c),1,...meta,0,0,1,1);groups.set(key,group);
}});
const walls=[];
for(const [key,group] of groups){
 const rows=Float32Array.from(group.rows),g=group.geom;
 group.fitted=T.isSurface(key)?T.warp(key,g):g;
 T.place(key,rows,Y.Visibility.prepare(rows,group.fitted),group.fitted,group.fitted!==g,[]);
 group.pos=Array.from({length:rows.length/28},(_,i)=>rows.subarray(i*28,i*28+16));
 Y.HonghuWestRail.collect(key,()=>g,rows,Y,assert.fail,(id,triangle)=>{
  assert.equal(id,337);walls.push(...triangle.flat());
 });
}
const rails=groups.get('honghu-west-frontage-bars'),posts=groups.get('honghu-west-frontage-posts');
const edge=groups.get('site-walk-honghu-frontage-edge').fitted;
const at=(m,x,y,z)=>Y.M.apply(m,[x,y,z,1]);
function floorOnStrip(x,z){
 const v=edge.v;
 for(let i=0;i<v.length;i+=24){
  const ax=v[i],az=v[i+2],dx=x-ax,dz=z-az,bx=v[i+8]-ax,bz=v[i+10]-az,cx=v[i+16]-ax,cz=v[i+18]-az;
  const det=bx*cz-bz*cx;if(Math.abs(det)<1e-8)continue;
  const u=(dx*cz-dz*cx)/det,w=(bx*dz-bz*dx)/det;
  if(Math.min(u,w,1-u-w)>=-1e-5)return v[i+1]+u*(v[i+9]-v[i+1])+w*(v[i+17]-v[i+1]);
 }
 return null;
}
const packet=path.join(app,'assets/runtime-v46/scene/relief-walkways.json');
test('every rail span meets consecutive posts, and the short widening follows the original paving grade',()=>{
 assert.equal(rails.pos.length,32);
 assert.equal(posts.pos.length,rails.pos.length+1);
 assert.equal(walls.length,32*4*9);
 let lowest=Infinity,highest=-Infinity;
 for(const [i,m] of posts.pos.entries()){
  const p=at(m,0,-.5,0),floor=T.height(p[0],p[2])+.12;
  lowest=Math.min(lowest,floor);highest=Math.max(highest,floor);
  assert(Math.abs(p[1]+.055-floor)<.0002);
  for(const [rail,x] of [[rails.pos[i-1],.5],[rails.pos[i],-.5]]){
   if(!rail)continue;
   const a=at(rail,x,0,0);
   assert(Math.hypot(a[0]-p[0],a[2]-p[2],a[1]-floor)<.0002);
  }
 }
 assert(highest-lowest>.10);
 assert(Math.abs(floorOnStrip(-293.30,-385.50)-T.height(-293.30,-385.50)-.12)<.0002);
 assert.equal(floorOnStrip(-293.00,-385.50),null);
 const a=at(posts.pos[0],0,0,0),b=at(posts.pos.at(-1),0,0,0);
 assert(Math.hypot(a[0]+292.224,a[2]+366.906)<.002);
 assert(Math.hypot(b[0]+297.304,b[2]+402.792)<.002);
});
test('each complete post footprint has paving beneath it, including on the outside of the masonry corner',{skip:!fs.existsSync(packet)},()=>{
 T.registerDecks(JSON.parse(fs.readFileSync(packet,'utf8')));
 for(const m of posts.pos)for(const u of [-.5,0,.5])for(const v of [-.5,0,.5]){
  const p=at(m,u,-.5,v),floor=floorOnStrip(p[0],p[2])??T.walkFloor(p[0],p[2]);
  assert.notEqual(floor,null,'unseated post '+p);
  assert(Math.abs(floor-p[1]-.055)<.012);
 }
});
test('low barriers follow each fitted span and the passage remains open along both frontages and around the turn',()=>{
 T.registerDecks({version:2,tileSize:32,tiles:[],courtIds:[],obstacles:walls});
 const hit=(x,z,lo,hi,r)=>T.wallHits(x,z,T.height(x,z)+.12+lo,T.height(x,z)+.12+hi,r);
 for(const m of rails.pos){
  const p=at(m,0,0,0);
  assert(hit(p[0],p[2],.23,1.68,.22));
  assert(!hit(p[0],p[2],.75,.95,.12));
 }
 const route=[[-293.106,-367.113],[-292.696,-375.519],[-293.73,-385.50],[-294.156,-386.322],[-296.189,-387.521],[-298.57,-388.821],[-298.66,-391.330],[-298.025,-403.488]];
 for(let j=1;j<route.length;j++){
  const a=route[j-1],b=route[j],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.05);
  for(let k=0;k<=n;k++){
   const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n;
   assert(!hit(x,z,.23,1.68,.22),'blocked at '+[x,z]);
  }
 }
});
