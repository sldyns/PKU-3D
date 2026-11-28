'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),read=file=>fs.readFileSync(path.join(root,file),'utf8');
const packet=process.env.PKU_DINING_WALK_PACKET||path.join(root,'assets/runtime-v46/scene/relief-walkways.json');

test('the two single landings and both Xueyi flights support feet to their closed entrances',{skip:!fs.existsSync(packet)},()=>{
 const c=vm.createContext({YY:{},atob,Float32Array,performance});
 for(const name of ['data','math','geometry','models','footprints','network','architecture-adapter','architecture-v30','landscape-v42','campus-terrain','building053-v46','building035-v46','yiyuan46-details','walk-network']){
  vm.runInContext(read('src/'+name+'.js'),c,{filename:name});
 }
 const entry=read('src/app-v29.js');
 vm.runInContext(entry.slice(0,entry.indexOf('/* Time-based orbit transitions')),c);
 const Y=c.YY,T=Y.CampusTerrain,B=Y.Building053,I=Y.Yiyuan46,W=Y.Building035;
 T.configure(JSON.parse(read('data/campus-relief.json')));T.registerDecks(JSON.parse(fs.readFileSync(packet,'utf8')));
 const hall=Y.CAMPUS.features.find(f=>f.properties.id===W.id);
 const ring=Y.Footprints.polygons(hall.geometry)[0][0];
 const i=ring.findIndex((p,i)=>i&&(W.local(ring[i-1])[0]+W.local(p)[0])/2>40);
 const mid=ring[i].map((x,k)=>(ring[i-1][k]+x)/2);
 const east=W.world(1,0).map((v,k)=>v-W.world(0,0)[k]);
 const sides=[
  {id:46,p:(u,v)=>{const [x,,z]=I.world(u,0,v);return [x,z];},lanes:[-2.15,-1.32,1.32,2.15],top:.30,glass:-.035},
  {id:128,p:(u,v)=>[mid[0]+east[0]*v+east[1]*u,mid[1]+east[1]*v-east[0]*u],lanes:[-4,0,4],top:.20,glass:-.29},
  {id:179,p:(u,v)=>B.world(B.W/2+u,B.D-B.I+v),lanes:[-2.5,0,2.5],top:.85,glass:-.145,steps:[1.91,.33]},
  {id:179,p:(u,v)=>B.world(B.W-B.I+v,B.D/2-u),lanes:[-1.55,1.55],top:.85,glass:-.145,steps:[2.00,.34],rail:true}
 ];
 for(const {id,p,lanes,top,glass,steps,rail} of sides){
  const datum=T.objectHeight(id,...p(0,0));
  const graph={nodes:[{},{}],edges:[{a:0,b:1,points:[p(-7,5),p(7,5)],w:2}]};
  const walker=()=>Y.WalkNetwork.createWalker(Y.CAMPUS,{network:graph});
  function move(w,q){
   const from=w.position,dx=q[0]-from[0],dz=q[1]-from[1],length=Math.hypot(dx,dz),n=Math.ceil(length/.04);
   w.yaw=Math.atan2(dx,-dz);const heights=[w.supportHeight()];
   for(let j=0;j<n;j++){w.move(1,0,length/n/2.1);heights.push(w.supportHeight());}
   return {heights,gap:Math.hypot(q[0]-w.position[0],q[1]-w.position[1])};
  }
  for(const u of lanes){
   const w=walker(),start=p(u,5),level=p(u,.75);
   assert(w.enterNearby(start));assert(Math.hypot(w.position[0]-start[0],w.position[1]-start[1])<.001);
   const up=move(w,level);assert(up.gap<.001&&Math.abs(w.supportHeight()-datum-top)<.001);
   for(const v of [.65,1.05,1.45])assert(Math.abs(T.walkFloor(...p(u,v))-datum-top)<.001);
   const glassPoint=p(u,glass);for(const dv of [-.065,.065]){
    const [x,z]=p(u,glass+dv);
    assert(T.wallHits(x,z,datum+1.42,datum+1.65,.12),'both sides of closed glazing '+id);
   }
   move(w,p(u,-.85));const normal=p(u,glass+1).map((x,k)=>x-glassPoint[k]);
   assert(normal[0]*(w.position[0]-glassPoint[0])+normal[1]*(w.position[1]-glassPoint[1])>.15);
   assert(w.blocked(p(u,-1)));
   const down=move(w,start);assert(down.gap<.001&&w.supportHeight()<datum+top-.05);
   if(steps)for(let k=0;k<5;k++){
    const y=datum+.17*(5-k),point=p(u,steps[0]+k*steps[1]);
    assert(Math.abs(T.walkFloor(...point)-y)<.001);
    for(const leg of [up,down])assert(leg.heights.some(h=>Math.abs(h-y)<.001));
   }
  }
  if(rail){
   const w=walker();assert(w.enterNearby(p(1.55,5)));assert(move(w,p(1.55,1.35)).gap<.001);
   assert(move(w,p(-1.55,1.35)).gap>1.5,'central rail stops a sideways crossing');
  }
 }
});
