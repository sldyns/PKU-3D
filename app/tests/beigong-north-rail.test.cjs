'use strict';

const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),scope=vm.createContext({YY:{},Float32Array,atob});
for(const file of ['data','math','geometry','visibility','models','footprints','network','architecture-adapter','architecture-v30','landscape-v42','campus-terrain','walk-network','beigong-north-rail']){
 vm.runInContext(fs.readFileSync(path.join(app,'src',file+'.js'),'utf8'),scope);
}
const Y=scope.YY,T=Y.CampusTerrain,groups=new Map();
T.configure(JSON.parse(fs.readFileSync(path.join(app,'data/campus-relief.json'))));
Y.BeigongNorthRail.emit({terrain:T,add(key,geometry,m,color,meta){
 const row=Float32Array.from([...m,...Y.M.color(color),1,...meta,0,0,1,1]);
 if(!groups.has(key))groups.set(key,{geometry,rows:[],color});
 const group=groups.get(key);assert.equal(geometry,group.geometry);
 group.rows.push(...row);
}});
const walls=[];
for(const [key,group] of groups){
 const rows=Float32Array.from(group.rows),geom=group.geometry;
 T.place(key,rows,Y.Visibility.prepare(rows,geom),geom,false,[]);
 group.placed=rows;
 Y.BeigongNorthRail.collect(key,()=>geom,rows,Y,()=>assert.fail('rail registered as a floor'),
  (owner,tri)=>{assert.equal(owner,105);walls.push(...tri.flat());});
}
T.registerDecks({version:2,tileSize:32,tiles:[],courtIds:[],obstacles:walls});
const viewer=fs.readFileSync(path.join(app,'src/app-v29.js'),'utf8');
vm.runInContext(viewer.slice(0,viewer.indexOf('/* Time-based orbit transitions')),scope);
const a=.015488602403984619,point=(u,v)=>[-303.98405-Math.cos(a)*u-Math.sin(a)*v,-180.6908+Math.sin(a)*u-Math.cos(a)*v];
const panel=groups.get('beigong-north-green-panel'),posts=groups.get('beigong-north-green-post');
const body=p=>T.wallHits(...p,T.height(...p)+.23,T.height(...p)+1.68,.22);

test('two independent planter returns and four street panels follow the terrain, with capped posts at each end',()=>{
 assert.equal(panel.rows.length/28,6);assert.equal(posts.rows.length/28,9);
 assert.equal(groups.get('beigong-north-curbstone').rows.length/28,4);
 assert.equal(panel.color,'#284936');assert.equal(posts.color,panel.color);
 const positions=[];
 for(let i=0;i<posts.placed.length;i+=28){
  const row=posts.placed.subarray(i,i+28),p=[row[12],row[14]];
  const finish=row[13]-T.height(...p);
  assert([.053,.115,.12].some(y=>Math.abs(y-finish)<.0001));
  positions.push([p[0],row[13],p[1]]);
 }
 for(let i=0;i<panel.placed.length;i+=28){
  const m=panel.placed.subarray(i,i+16);
  for(const x of [-.5,.5]){
   const p=Y.M.apply(m,[x,0,0,1]);
   assert(positions.some(q=>Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2])<.00005));
  }
 }
});

test('feet and low camera rays hit the three photographed lines, and clear above their caps',()=>{
 assert.equal(walls.length,6*2*3*3);
 for(const uv of [[-1.39,5.855],[3.06,3.49],[6.97,3.5]]){
  const p=point(...uv),base=T.height(...p);
  assert(body(p));
  assert(T.wallHits(...p,base+.45-.10,base+.45+.10,.14));
  assert(!T.wallHits(...p,base+1.03-.10,base+1.03+.10,.14));
 }
});

test('way 33278345 remains open in both directions and the offset stair remains approachable across its width',()=>{
 const path=Y.CAMPUS.features.find(f=>f.properties.id==='way/33278345').geometry.coordinates;
 for(let i=1;i<=2;i++){
  const a=path[i-1],b=path[i],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.10);
  for(let j=0;j<=n;j++)assert(!body(a.map((v,k)=>v+(b[k]-v)*j/n)));
 }
 for(const u of [3.72,5.012,6.30])for(let v=3;v<5.5;v+=.08)assert(!body(point(u,v)));
});

test('the public walker stops at the street panel and the third-person boom can rise over it',()=>{
 const start=point(-1.39,6.9),end=point(-1.39,4.4);
 const w=Y.WalkNetwork.createWalker(Y.CAMPUS,{network:{nodes:[{},{}],edges:[{a:0,b:1,points:[start,end],w:2}]}});
 assert(w.enterNearby(start));
 for(let v=6.88;v>=5.4;v-=.02){if(!w.tryStep(point(-1.39,v)))break;}
 assert(Math.hypot(w.position[0]-start[0],w.position[1]-start[1])>.65);
 assert(Math.hypot(w.position[0]-end[0],w.position[1]-end[1])>1.5);
 const cameraStart=point(-1.39,12.2);
 assert(w.enterNearby(cameraStart));
 assert(Math.hypot(w.position[0]-cameraStart[0],w.position[1]-cameraStart[1])<.01);
 w.yaw=a;w.pitch=.45;w.thirdDistance=8;
 w.thirdCamera();const low=w.cameraLength;
 assert(low>5.8&&low<6.5,'low sweep ends at the panel: '+low);
 w.pitch=-.15;w.resetCamera();w.thirdCamera();
 assert.equal(w.cameraLength,8);
});
