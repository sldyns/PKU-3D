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
 for(const lawn of [point(25,-11),P.point(-5,-25)]){
  assert.equal(T.courtFloor(26,...lawn),null);
  assert(Math.abs(T.walkFloor(...lawn)-T.height(...lawn)-.035)<.001,'prepared outdoor turf');
 }
 const mappedLawn=P.point(-14,-25);assert.equal(T.walkFloor(...mappedLawn),null);
 assert(Math.abs(walker.surface(...mappedLawn)-T.height(...mappedLawn)-.035)<.001,'original mapped turf');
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

test('the lawn and square flags meet the actual shop plinth and the retained mapped lawn edge',()=>{
 const ctx=vm.createContext({YY:{},Float32Array});
 for(const n of ['math','geometry','footprints','campus-terrain','science-two-east-passage','science-two-east-facade','science-two-parked-bicycle','science-two-east-forecourt'])
  vm.runInContext(read('src/'+n+'.js'),ctx,{filename:n});
 const Y=ctx.YY,T=Y.CampusTerrain,P=Y.ScienceTwoEastPassage,flags=[],grass=[],planters=[];
 T.configure(JSON.parse(read('data/campus-relief.json')));
 Y.ScienceTwoEastForecourt.emit({terrain:T,add(key,g,m){
  if(key==='science2-east-shop-planter')planters.push(m);
  const faces=key==='site-walk-science2-east-flags'?flags:key==='site-walk-science2-east-lawn'?grass:null;
  if(!faces)return;
  const v=T.warp(key,g).v;for(let j=0;j<v.length;j+=8)faces.push(v[j],v[j+1],v[j+2]);
 }});
 // Find the ground-storey face from its emitted vertices rather than using
 // the raw OSM outline, which projects over the outdoor strip at this wall.
 const walls=[];Y.ScienceTwoEastFacade.emit({add(key,g){if(key!=='science2-east-elevation-base')return;
  for(let i=0;i<g.v.length;i+=8)if(g.v[i+1]<.03)walls.push(P.local(g.v[i],g.v[i+2]));
 }});
 const face=walls.find(([,v])=>v> -4)?.[0],ret=walls.find(([u])=>u< -7)?.[1];assert(Number.isFinite(face)&&Number.isFinite(ret));
 const floor=(u,v)=>T.walkFloor(...P.point(u,v));
 flags.crossingEnd=0;T.registerDecks(flags);
 for(let v=-4;v>Y.ScienceTwoEastFacade.northReturn;v-=.5){
  const q=P.point(face-.01,v),edge=v> -17.32?-2.4:-1.28;
  assert(Math.abs(floor(face-.01,v)-T.height(...q)-.12)<.0001,'flush with shop at '+v);
  assert.equal(floor(face+.01,v),null,'no paving behind wall');
  if(v< -8.5){assert(floor(edge+.01,v)!=null);assert.equal(floor(edge-.01,v),null);}
 }
 assert(floor(-.72,ret+.01)!=null);assert.equal(floor(-.72,ret-.01),null);
 const oldRing=JSON.parse(read('data/campus.json')).landcover.find(item=>item.id==='way/240832260').ring;
 grass.crossingEnd=0;T.registerDecks(grass);
 for(const v of [-9,-16,-18,-25,-32,-42,-44.5]){
  const edge=v> -17.32?-2.4:-1.28;
  assert.equal(floor(edge+.01,v),null,'no turf under the paving');
  for(let u=edge-.01;u> -14;u-=.23){
   const q=P.point(u,v);if(Y.Footprints.insideRing(q,oldRing)){assert.equal(floor(u,v),null);continue;}
   assert(Math.abs(floor(u,v)-T.height(...q)-.035)<.0001,'lawn infill at '+[u,v]);
  }
 }
 assert.equal(planters.length,3);
 for(const m of planters){
  const q=[m[12],m[14]],base=m[13]-m[5]/2+T.objectHeight(26,...q);
  assert(Math.abs(base-(T.height(...q)+.102))<.0001,'bedded planter');
 }
});
