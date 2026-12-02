'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const env=vm.createContext({YY:{},Float32Array,performance,atob});
let build;
for(const name of ['data','math','geometry','models','footprints','network','water392-road316','walk-route-search','architecture-adapter',
 'architecture-v30','landscape-v42','campus-terrain','visibility','academic-facade-inscriptions','building041-v46','meng-west-entrance','walk-network']){
 vm.runInContext(read('src/'+name+'.js'),env,{filename:name});
 if(name==='network')build=env.YY.Network.build;
}
const visitor=read('src/app-v29.js');vm.runInContext(visitor.slice(0,visitor.indexOf('/* Time-based orbit transitions')),env);
const Y=env.YY,T=Y.CampusTerrain,site=Y.MengWestEntrance;
T.configure(JSON.parse(read('data/campus-relief.json')));

test('the three west porch bays of Meng Minwei share the photographed flight and stop outside the red-framed glazing',()=>{
 const place=Y.CAMPUS.features.find(f=>f.properties.pickId===site.owner),survey=site.way.geometry.coordinates;
 assert(Math.abs(Y.Building041.local(survey[1])[1]-35.5)>6);
 const entry=require('../tools/meng-west-entrance.cjs')(Y),walls=[],stone=[],indices=[];
 function add(key,mesh,m,color,props){
  if(!key.startsWith('041-west-portico-'))return;
  const row=new Float32Array(28);row.set(m);row.set(props,20);
  const pier=Y.AcademicFacadeInscriptions.mengPiers.fit(key,row,null,mesh);
  const rows=pier?.data||row;
  entry.fitRows(key,rows);
  for(let i=0;i<rows.length;i+=28)rows[i+13]+=T.objectHeight(site.owner,rows[i+12],rows[i+14]);
  entry.collect(key,()=>mesh,rows,(id,tri)=>{
   assert.equal(id,136);
   for(const p of tri){indices.push(stone.length/3);stone.push(...p);}
  },(id,tri)=>walls.push(...tri.flat()));
 }
 const builder=Object.assign(Object.create(Y.Builder.prototype),{e:{add},cache:{},origin:[0,0,0],rotation:0,id:136,anim:0,lettering(){}});
 Y.Building041.render(builder,place,()=>{});
 assert.equal(stone.length,8*9);
 const raw=Y.Geo.ribbon(survey,2,.12),paving=T.warp('footpaths-pond-ground-cut-6',{v:Float32Array.from(raw.v)}).v,deck=[];
 for(let i=0;i<paving.length;i+=8)deck.push(paving[i],paving[i+1],paving[i+2]);
 function layers(flat,p){
  let count=0;
  for(let i=0;i<flat.length;i+=9){
   const [x,,z,bx,,bz,cx,,cz]=flat.slice(i,i+9);
   const dx=bx-x,dz=bz-z,ex=cx-x,ez=cz-z,det=dx*ez-dz*ex;
   if(Math.abs(det)<1e-9)continue;
   const u=((p[0]-x)*ez-(p[1]-z)*ex)/det,v=(dx*(p[1]-z)-dz*(p[0]-x))/det;
   if(u>1e-6&&v>1e-6&&u+v<1-1e-6)count++;
  }
  return count;
 }
 for(const a of [-7.73,-1.05,.67,6.49])assert.equal(layers(deck,site.point(a,2.46)),1,'apron has one surface');
 assert.equal(layers(deck,[137.48,697.86]),0,'former wall-pointing final approach has been removed');
 assert.equal(layers(stone,site.point(.51,.38)),1,'landing meets the top stone without lapping it');
 const first=deck.length/3;deck.push(...stone);deck.crossingEnd=0;deck.courts=[[136,first,deck.length/3]];deck.obstacles=walls;
 deck.buildingPorches=entry.areas();T.registerDecks(deck);
 const graph=build([{source:site.source,points:survey,w:2}]),campus={network:graph,walkAccess:[]};
 const w=Y.WalkNetwork.createWalker({...Y.CAMPUS,features:[place,site.way]},campus);
 function walk(line){
  w.position=line[0];w.supportPoint=null;assert(w.allowed(w.position)&&w.canStand(w.position));
  for(let i=1;i<line.length;i++){
   const a=line[i-1],b=line[i],n=Math.ceil(Math.hypot(a[0]-b[0],a[1]-b[1])/.043);
   for(let j=1;j<=n;j++){
    const p=a.map((v,k)=>v+(b[k]-v)*j/n),last=w.supportFloor();assert(w.tryStep(p),'blocked at '+p);
    assert(Math.abs(w.supportFloor()-last)<.16);
   }
  }
 }
 const named=Y.WalkNetwork.plan(campus,survey[0],place.properties.centre);
 assert(!named.mapOnly);assert.deepEqual(Array.from(named.points.at(-1)),Array.from(site.stop));
 const lines=[named.points,...[-5.5,0,5.5].map(a=>[site.point(a,2.6),site.point(a,-1.7)])];
 for(const line of lines){walk(line);walk(line.slice().reverse());}
 const datum=T.objectHeight(site.owner,...site.stop);
 for(const [d,lift] of [[1.6,.15],[1.1,.30],[.60,.45],[-1,.45]])assert(Math.abs(w.surface(...site.point(0,d))-datum-lift)<.001);
 for(const a of [-7.2,-4.36,-3.6,-2.84,2.84,3.6,4.36,7.2])assert(!w.canStand(site.point(a,0))||!w.allowed(site.point(a,0)),'solid pier '+a);
 for(const a of [-5.58,0,5.58])assert(!w.canStand(site.point(a,-2.39))||!w.allowed(site.point(a,-2.39)),'closed rear glass '+a);
 const innerCaps=[];
 for(let i=0;i<walls.length;i+=9)if([1,4,7].every(k=>Math.abs(walls[i+k]-datum-.52)<.001))innerCaps.push(walls.slice(i,i+9));
 assert.equal(innerCaps.length,4,'both low stone feet supply their complete blocking caps');
 const guide=entry.guides(graph,{points:stone,courts:new Map([[136,indices]])})[0];
 assert(guide.some((v,i)=>i%3===1&&Math.abs(v-datum-.45)<.001));
 for(const a of [-8.29,-2.12,.51,7.95]){
  const p=site.point(a,2.56),h=T.walkFloor(...p,false);assert(Math.abs(h-T.height(...p)-.12)<.001,'rendered apron '+a);
 }
});
