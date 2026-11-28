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
 const c=load(['data','math','geometry','models','footprints','network','architecture-adapter','architecture-v30','building035-v46','xuewu-focus','landscape-v42','campus-terrain','walk-network']);
 const script=read('src/app-v29.js');vm.runInContext(script.slice(0,script.indexOf('/* Time-based orbit transitions')),c);
 const Y=c.YY,T=Y.CampusTerrain;T.configure(JSON.parse(read('data/campus-relief.json')));T.registerDecks(JSON.parse(fs.readFileSync(packet,'utf8')));
 const f=Y.CAMPUS.features.find(f=>f.properties.pickId===128),ring=Y.Footprints.polygons(f.geometry)[0][0];
 const edge=ring.slice(1).map((v,j)=>[ring[j],v]).find(([a,b])=>a[0]>-252&&b[0]>-252).sort((a,b)=>b[1]-a[1]);
 const [a,b]=edge,length=Math.hypot(b[0]-a[0],b[1]-a[1]),along=[(b[0]-a[0])/length,(b[1]-a[1])/length],normal=[-along[1],along[0]];
 const mid=a.map((x,i)=>(x+b[i])/2),point=(u,v)=>mid.map((x,i)=>x+u*along[i]+v*normal[i]);
 const graph={nodes:[{},{}],edges:[{a:0,b:1,points:[point(-7,5),point(7,5)],w:2}]};
 const datum=T.objectHeight(128,...mid),stops=[],faces=[],stride=.018,radius=.22;
 // Use the outward face of the rendered glass or stone, in the same geographic
 // frame as the walker. The door glass is recessed behind the footprint edge.
 const draws={add(key,g,m,color,meta){
  const glass=key==='035-east-main-035-entrance-box'&&meta[0]===5;
  if(!glass&&key!=='xuewu128-focus-door-pier')return;
  let outer=-Infinity,left=Infinity,right=-Infinity;
  for(let j=0;j<g.v.length;j+=8){
   const [x,,z]=Y.M.apply(m,[g.v[j],g.v[j+1],g.v[j+2],1]),dx=x-mid[0],dz=z-mid[1];
   outer=Math.max(outer,dx*normal[0]+dz*normal[1]);
   const u=dx*along[0]+dz*along[1];left=Math.min(left,u);right=Math.max(right,u);
  }
  faces.push({glass,left,right,outer});
 }};
 Y.Building035.render(new Y.Builder(draws),f,()=>{});
 Y.XuewuFocus.emit(draws);
 for(const u of [-1.6,0,1.6]){
  const walker=Y.WalkNetwork.createWalker(Y.CAMPUS,{network:graph});
  function approach(v){
   const to=point(u,v),dx=to[0]-walker.position[0],dz=to[1]-walker.position[1],d=Math.hypot(dx,dz),n=Math.ceil(d/stride);
   walker.yaw=Math.atan2(dx,-dz);
   for(let j=0;j<n;j++)walker.move(1,0,d/n/2.1);
  }
  assert(walker.enterNearby(point(u,5)));approach(.75);assert(Math.abs(walker.supportHeight()-datum-.20)<.002);
  approach(-.85);stops.push(normal.reduce((s,n,i)=>s+n*(walker.position[i]-mid[i]),0));
  const face=faces.filter(f=>u>=f.left&&u<=f.right).sort((a,b)=>b.outer-a.outer)[0];
  assert(face&&face.glass===(u!==0),'two glass doorways flank the central stone pier');
  const clearance=stops.at(-1)-face.outer;
  assert(clearance>=radius-.001&&clearance<=radius+stride+.001,'body stops one radius from the visible face');
  for(const y of [.6,1.1,1.5]){
   assert(T.wallHits(...point(u,face.outer+.01),datum+y-.02,datum+y+.02,.02));
   assert(!T.wallHits(...point(u,face.outer+.04),datum+y-.02,datum+y+.02,.02));
  }
  approach(5);const dest=point(u,5);assert(Math.hypot(walker.position[0]-dest[0],walker.position[1]-dest[1])<.001);
 }
 assert(Math.abs(stops[0]-stops[2])<stride,'both doors lie in the same recessed plane');
 const stone=faces.find(f=>!f.glass&&f.left<0&&f.right>0),glass=faces.find(f=>f.glass);
 const projection=stone.outer-glass.outer;
 assert(projection>.35,'the central pier projects in front of the doors');
 assert(stops[1]-Math.max(stops[0],stops[2])>=projection-stride-.001);
});
