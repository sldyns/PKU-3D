'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),read=name=>fs.readFileSync(path.join(app,name),'utf8');
function load(names){
 const canvas=()=>({getContext:()=>({scale(){}})});
 const ctx=vm.createContext({YY:{},Float32Array,atob,document:{createElement:canvas}});
 for(const name of names)vm.runInContext(read('src/'+name+'.js'),ctx,{filename:name});
 return ctx;
}
test('Xuewu side windows and ring grilles preserve other east facade rows including panel joints',()=>{
 const {YY:Y}=load(['data','math','geometry','models','footprints','architecture-adapter','architecture-v30','visibility','building035-v46','dining-south-facades','xuewu-focus']);
 const key='035-east-main-box',rows=[],cube=Y.Geo.box(),f=Y.CAMPUS.features.find(f=>f.properties.pickId===128);
 const b=new Y.Builder({add(k,g,m,color,meta,uv=[0,0,1,1]){
  if(k===key)rows.push(...m,...Y.M.color(color),1,...meta,...uv);
 }});
 Y.Building035.render(b,f,()=>{});
 const src=new Float32Array(rows),withJoints=Y.DiningSouthFacades.fit(key,src,cube).data;
 for(const [base,offset] of [[src,0],[withJoints,25]]){
  const fit=Y.XuewuFocus.fit(key,base,null,cube),unmodified=[];
  for(let i=0;i<base.length/28;i++){
   if(i===91+offset||i===92+offset||i>=96+offset&&i<=143+offset)continue;
   unmodified.push(base.subarray(i*28,i*28+28));
  }
  const newRows=Array.from({length:fit.count},(_,i)=>fit.data.subarray(i*28,(i+1)*28));
  assert.equal(fit.count,base.length/28-42);
  let cursor=0;
  for(const original of unmodified){
   const found=newRows.findIndex((r,i)=>i>=cursor&&Buffer.from(r.buffer,r.byteOffset,r.byteLength).equals(Buffer.from(original.buffer,original.byteOffset,original.byteLength)));
   assert(found>=cursor,'retained rows must keep order and Float32 bits');cursor=found+1;
  }
  assert(newRows.every(r=>r[21]===128));
  assert.equal(Y.XuewuFocus.fit(key,fit.data,null,cube),null);
  const wrongOwner=base.slice();wrongOwner[21]=46;
  assert.throws(()=>Y.XuewuFocus.fit(key,wrongOwner,null,cube));assert.equal(Y.XuewuFocus.fit('yiyuan46-pier-inlay-box',wrongOwner,null,cube),null);
 }
});
const packet=process.env.PKU_DINING_WALK_PACKET||path.join(app,'assets/runtime-v46/scene/relief-walkways.json');
test('a walker clears the two inner Xuewu doorways and stops earlier at the central stone pier',{skip:!fs.existsSync(packet)},()=>{
 const c=load(['data','math','geometry','models','footprints','network','architecture-adapter','architecture-v30','landscape-v42','campus-terrain','walk-network']);
 const script=read('src/app-v29.js');vm.runInContext(script.slice(0,script.indexOf('/* Time-based orbit transitions')),c);
 const Y=c.YY,T=Y.CampusTerrain;T.configure(JSON.parse(read('data/campus-relief.json')));T.registerDecks(JSON.parse(fs.readFileSync(packet,'utf8')));
 const f=Y.CAMPUS.features.find(f=>f.properties.pickId===128),ring=Y.Footprints.polygons(f.geometry)[0][0];
 const edge=ring.slice(1).map((v,j)=>[ring[j],v]).find(([a,b])=>a[0]>-252&&b[0]>-252).sort((a,b)=>b[1]-a[1]);
 const [a,b]=edge,length=Math.hypot(b[0]-a[0],b[1]-a[1]),along=[(b[0]-a[0])/length,(b[1]-a[1])/length],normal=[-along[1],along[0]];
 const mid=a.map((x,i)=>(x+b[i])/2),point=(u,v)=>mid.map((x,i)=>x+u*along[i]+v*normal[i]);
 const graph={nodes:[{},{}],edges:[{a:0,b:1,points:[point(-7,5),point(7,5)],w:2}]};
 const datum=T.objectHeight(128,...mid),stops=[];
 for(const u of [-1.6,0,1.6]){
  const walker=Y.WalkNetwork.createWalker(Y.CAMPUS,{network:graph});
  function approach(v){
   const to=point(u,v),dx=to[0]-walker.position[0],dz=to[1]-walker.position[1],d=Math.hypot(dx,dz),n=Math.ceil(d/.018);
   walker.yaw=Math.atan2(dx,-dz);
   for(let j=0;j<n;j++)walker.move(1,0,d/n/2.1);
  }
  assert(walker.enterNearby(point(u,5)));approach(.75);assert(Math.abs(walker.supportHeight()-datum-.20)<.002);
  approach(-.85);stops.push(normal.reduce((s,n,i)=>s+n*(walker.position[i]-mid[i]),0));
  if(u!==0)for(const d of [-.065,.065])assert(T.wallHits(...point(u,-.29+d),datum+1.42,datum+1.65,.12));
  approach(5);const dest=point(u,5);assert(Math.hypot(walker.position[0]-dest[0],walker.position[1]-dest[1])<.001);
 }
 assert(Math.abs(stops[0]-stops[2])<.02&&Math.min(stops[0],stops[2])>.24&&Math.max(stops[0],stops[2])<.32);
 assert(stops[1]>Math.max(stops[0],stops[2])+.035&&stops[1]<.38);
});
