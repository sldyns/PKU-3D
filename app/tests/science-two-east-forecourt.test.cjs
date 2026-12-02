'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(app,f),'utf8');
const packet='assets/runtime-v46/scene/relief-walkways.json';
test('the prepared outdoor floor follows both sides of the east path up to the road and the threshold',{skip:!fs.existsSync(path.join(app,packet))},()=>{
 const ctx=vm.createContext({YY:{},Float32Array,atob,performance});
 for(const n of ['data','math','geometry','models','footprints','network','architecture-adapter','architecture-v30','landscape-v42','campus-terrain','science-two-east-passage','walk-network'])
  vm.runInContext(read('src/'+n+'.js'),ctx,{filename:n});
 const viewer=read('src/app-v29.js');vm.runInContext(viewer.slice(0,viewer.indexOf('/* Time-based orbit transitions')),ctx);
 const Y=ctx.YY,T=Y.CampusTerrain,P=Y.ScienceTwoEastPassage;
 T.configure(JSON.parse(read('data/campus-relief.json')));T.registerDecks(JSON.parse(read(packet)));
 const ways=Y.CAMPUS.features.filter(f=>[39,720].includes(f.properties.pickId));
 const graph=Y.Network.build(ways.map(f=>({points:f.geometry.coordinates,w:f.properties.width,source:f.properties.id})));
 const walker=Y.WalkNetwork.createWalker(Y.CAMPUS,{network:graph});
 const [origin,street]=[P.portal,ways.find(f=>f.properties.pickId===720).geometry.coordinates[0]];
 const dx=street[0]-origin[0],dz=street[1]-origin[1],l=Math.hypot(dx,dz);
 const point=(a,b)=>[origin[0]+(a*dx-b*dz)/l,origin[1]+(a*dz+b*dx)/l];
 // These cross sections run between the actual rack modules.
 for(const along of [.7,2.4,12.8,22.8,28]){
  walker.position=point(along,-2.75);walker.supportPoint=null;
  for(let i=1;i<=24;i++){
   const b=-2.75+i*.25,q=point(along,b);
   assert(walker.tryStep(q),'forecourt blocked at '+q);
   const rendered=T.height(...q)+.12;
   assert(Math.abs(walker.supportFloor()-rendered)<.002,'foot differs from paving at '+q);
   if(Math.abs(b)>.85)assert(Math.abs(T.walkFloor(...q)-rendered)<.002,'outdoor floor missing at '+q);
  }
 }
 for(const b of [-7,8,15])for(const along of [12,21,27]){
  const q=point(along,b);assert(Math.abs(T.walkFloor(...q)-T.height(...q)-.12)<.002,'outer apron at '+q);
 }
 const lawn=point(25,-11);assert.equal(T.courtFloor(26,...lawn),null);assert.equal(T.walkFloor(...lawn),null);
 // Allow the full width of the mapped approach, including the wider opening.
 for(const b of [-.84,0,.84])for(let a=.65;a<30;a+=.25){
  const q=point(a,b),h=T.height(...q)+.12;
  assert(!T.wallHits(...q,h+.23,h+1.68,.22),'open approach at '+q);
 }
 for(const b of [-3.9,3.15,8.1,13.25]){
  const slot=point(15.15-.99,b),h=T.height(...slot)+.12;
  assert(T.wallHits(...slot,h+.23,h+1.68,.22),'low wheel guide');
  assert(!T.wallHits(...slot,h+1.5,h+1.75,.18),'view above parked bicycles');
 }
});
