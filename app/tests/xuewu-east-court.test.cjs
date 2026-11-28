'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),read=n=>fs.readFileSync(path.join(app,n),'utf8');
const packet=process.env.PKU_DINING_WALK_PACKET||path.join(app,'assets/runtime-v46/scene/relief-walkways.json');
test('the dry Xuewu spray deck and its adjoining lawn are fully supported and reachable from the east gate',{skip:!fs.existsSync(packet)},()=>{
 const c=vm.createContext({YY:{},Float32Array,atob});
 for(const n of ['data','math','geometry','models','footprints','network','architecture-adapter','architecture-v30','landscape-v42','campus-terrain','walk-network','xuewu-east-court'])vm.runInContext(read('src/'+n+'.js'),c);
 const appCode=read('src/app-v29.js');vm.runInContext(appCode.slice(0,appCode.indexOf('/* Time-based orbit transitions')),c);
 const Y=c.YY,T=Y.CampusTerrain;T.configure(JSON.parse(read('data/campus-relief.json')));T.registerDecks(JSON.parse(fs.readFileSync(packet,'utf8')));
 const areas=new Map();
 Y.XuewuEastCourt.emit({add(key,g,m,c,meta){
  assert.equal(meta[1],128);assert.notEqual(meta[0],4);assert.deepEqual(Array.from(m),Array.from(Y.M.identity()));
  let area=0;const vertices=T.warp(key,g).v;
  for(let i=0;i<vertices.length;i+=24){
   const [a,b,d]=[0,8,16].map(j=>vertices.subarray(i+j,i+j+3)),n=Y.M.cross(Y.M.sub(b,a),Y.M.sub(d,a));
   const point=[0,1,2].map(k=>(a[k]+b[k]+d[k])/3);area+=n[1]/2;
   assert(n[1]>0);assert(Math.abs(T.walkFloor(point[0],point[2])-point[1])<.001,key+' must use graded walking triangles');
  }
  areas.set(key.replace('site-walk-xuewu128-east-',''),area);
 }});
 assert(Math.abs(areas.get('spray-deck')+areas.get('inserts')+areas.get('outlets')-7.25*8.80)<.01);
 const net=JSON.parse(read('assets/runtime-v46/scene/relief-effective.json')).campus.network;
 const card=Y.XuewuEastCourt.approach(),w=Y.WalkNetwork.createWalker(Y.CAMPUS,{network:net});
 assert(w.enterNearby(card.p));assert(Math.hypot(...card.p.map((p,i)=>p-w.position[i]))<.005);
 const visit=[-239.64267,483.20451];assert(w.enterNearby(visit));
 for(const dest of [[-224.373,483.244],[-221.2,484.75],[-215.2,485.5],[-207.2,485.4],[-207.2,479.8],[-215.3,479.8],[-221.2,484.75],[-224.373,483.244],visit]){
  const dx=dest[0]-w.position[0],dz=dest[1]-w.position[1],l=Math.hypot(dx,dz),n=Math.ceil(l/.055);
  w.yaw=Math.atan2(dx,-dz);
  for(let i=0;i<n;i++){const y=w.supportHeight();w.move(1,0,l/n/2.1);assert(Math.abs(w.supportHeight()-y)<.12);}
  assert(Math.hypot(w.position[0]-dest[0],w.position[1]-dest[1])<.002);
 }
});
