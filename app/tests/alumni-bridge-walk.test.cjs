const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const read=name=>fs.readFileSync(path.join(app,name),'utf8');
const ctx=vm.createContext({YY:{},atob,Float32Array});
for(const name of ['data','math','geometry','models','footprints','architecture-v30','landscape-v42','campus-terrain','network','walk-route-search','walk-network']){
 vm.runInContext(read('src/'+name+'.js'),ctx,{filename:name});
}
const viewer=read('src/app-v29.js');
vm.runInContext(viewer.slice(0,viewer.indexOf('/* Time-based orbit transitions')),ctx);
const Y=ctx.YY,T=Y.CampusTerrain,scene='assets/runtime-v46/scene/';
test('only the central deck and two approach slabs admit a visitor over Alumni Bridge Pond',()=>{
 for(const key of ['deck','slope--1','slope-1'])assert(T.deckTop('alumnibridge1131-'+key));
 for(const key of ['arch-0','pier-0','stone-parapet','deck-shell','slope-2'])assert(!T.deckTop('alumnibridge1131-'+key));
});
test('the visitor can walk both slopes of Alumni Bridge and the stone parapets enclose the crest',
 {skip:!fs.existsSync(path.join(app,scene,'relief-walkways.json'))},()=>{
 T.configure(JSON.parse(read('data/campus-relief.json')));
 T.registerDecks(JSON.parse(read(scene+'relief-walkways.json')));
 const source=Y.CAMPUS.features.find(f=>f.properties.id==='way/835960151');
 const [a,b]=source.geometry.coordinates,length=Math.hypot(b[0]-a[0],b[1]-a[1]);
 const dx=(b[0]-a[0])/length,dz=(b[1]-a[1])/length;
 const point=(s,t=0)=>[a[0]+s*dx-t*dz,a[1]+s*dz+t*dx];
 const campus=JSON.parse(read(scene+'relief-effective.json')).campus;
 const walk=()=>Y.WalkNetwork.createWalker(Y.CAMPUS,campus);
 // At the west joint a thin wedge of the road sits above the sloping stone.
 // Its drawn asphalt is 0.12 m above the triangulated ground. A crossing-only
 // query still sees just the stone and must not grant water access to paving.
 const seam=[-437.476006,-144.866953],asphalt=T.height(...seam)+.12;
 assert(asphalt-T.walkFloor(...seam,true)>.011);
 assert(Math.abs(T.walkFloor(...seam)-asphalt)<.00005);
 const onJoint=walk();
 assert(onJoint.enterNearby(seam));
 assert(Math.hypot(onJoint.position[0]-seam[0],onJoint.position[1]-seam[1])<1e-6);
 assert(Math.abs(onJoint.supportHeight()-asphalt)<.00005);
 for(const t of [-.55,0,.55])for(const dir of [-1,1]){
  const w=walk(),start=dir===1?-1.8:length+1.8;
  assert(w.enterNearby(point(start,t)));assert(Math.hypot(w.position[0]-point(start,t)[0],w.position[1]-point(start,t)[1])<1e-6);
  const heights=[];
  for(let i=1;i<=Math.ceil((length+3.6)/.1);i++){
   const s=start+dir*i*.1,q=point(s,t);
   assert(w.tryStep(q),'blocked at '+[s,t]);const y=w.supportHeight();
   if(s>.1&&s<length-.1)assert(Math.abs(y-T.walkFloor(...q,true))<.002);
   if(heights.length)assert(Math.abs(y-heights.at(-1))<.12);
   heights.push(y);
  }
  assert(Math.max(...heights)-Math.max(heights[0],heights.at(-1))>.75);
 }
 const s=length/2,p=point(s),crest=T.walkFloor(...p,true);
 for(const side of [-1,1]){
  const w=walk();assert(w.enterNearby(p));let blocked=false;
  for(let i=1;i<=60;i++)if(!w.tryStep(point(s,side*i*.10))){blocked=true;break;}
  assert(blocked);
  const inWater=point(s,side*6);assert.equal(T.walkFloor(...inWater,true),null);
  assert(!w.allowed(inWater));
  let stone=false;
  for(let i=1;i<=50;i++)if(T.wallHits(...point(s,i*.10*side),crest+.30,crest+.78,.12)){stone=true;break;}
  assert(stone,'published balustrade blocks the body on both sides');
 }
});
