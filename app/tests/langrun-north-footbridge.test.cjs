const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const context=vm.createContext({YY:{},Float32Array,atob});
for(const name of ['math','geometry','campus-terrain','langrun-north-footbridge'])
 vm.runInContext(fs.readFileSync(path.join(app,'src',name+'.js'),'utf8'),context,{filename:name});
const Y=context.YY,bridge=Y.LangrunNorthFootbridge,terrain=Y.CampusTerrain;
terrain.configure(JSON.parse(fs.readFileSync(path.join(app,'data/campus-relief.json'))));
const buckets=new Map();
bridge.emit({add(key,g){buckets.set(key,g.v);}},terrain);
const near=(actual,expected,tolerance=1e-6)=>assert.ok(Math.abs(actual-expected)<tolerance,actual+' vs '+expected);
const vertices=v=>Array.from({length:v.length/8},(_,i)=>v.slice(8*i,8*i+3));
const [west,east]=bridge.ends,length=Math.hypot(east[0]-west[0],east[1]-west[1]);
const ux=(east[0]-west[0])/length,uz=(east[1]-west[1])/length;
function station(x,z){return (x-west[0])*ux+(z-west[1])*uz;}

test('the two-metre deck meets the fitted approach across each complete seam',()=>{
 const mesh=buckets.get(bridge.deckKey),points=vertices(mesh);
 for(const end of [0,1]){
  const [south,north]=bridge.section(end);
  near(Math.hypot(south[0]-north[0],south[1]-north[1]),2);
  assert.ok(south[1]>north[1]);
  for(const [x,z] of [south,north,bridge.ends[end]]){
   assert.ok(bridge.onDeck(x,z));
   near(bridge.approachHeight(0,x,z,terrain),bridge.deckHeight);
   near(bridge.approachHeight((end?1:-1)*bridge.approachLength,x,z,terrain),terrain.ground(x,z)+.12);
  }
  for(const [x,z] of [south,north])assert.ok(points.some(([px,y,pz])=>
   Math.hypot(px-x,pz-z)<1e-6&&Math.abs(y-bridge.deckHeight)<1e-6));
 }
 const x=(west[0]+east[0])/2,z=(west[1]+east[1])/2;
 assert.equal(bridge.onDeck(x-1.01*uz,z+1.01*ux),false);
 assert.equal(bridge.onDeck(west[0]-.01*ux,west[1]-.01*uz),false);
 for(let i=0;i<mesh.length;i+=8)near(mesh[i+4],1);
});

test('the measured inlet stays open below the soffit and both bearings enter the banks',()=>{
 const shell=buckets.get('langrun-north-footbridge-shell');
 const points=vertices(shell),buried=points.filter(p=>p[1]<.50);
 assert.ok(buried.length>0);
 for(const [x,y,z] of buried){
  // Oct 2026 outer ring of way 863690569. On the two deck edges the west
  // shoreline crosses at 1.418 / 1.472 m and the east at 7.054 / 7.408 m.
  const t=station(x,z);
  assert.ok(t<1.418||t>7.408);
  assert.ok(y<terrain.ground(x,z)-.075);
 }
 const soffit=[];
 for(let i=0;i<shell.length;i+=24){
  const triangle=vertices(shell.slice(i,i+24));
  if(triangle.every(p=>Math.abs(p[1]-.60)<1e-6)){
   near(shell[i+4],-1);
   soffit.push(...triangle.map(([x,,z])=>station(x,z)));
  }
 }
 assert.ok(Math.min(...soffit)<1.418&&Math.max(...soffit)>7.408);
 near(bridge.deckHeight-.60,.16);
});

test('route highlights follow the deck for the bridge source in either direction',()=>{
 const mid=[(west[0]+east[0])/2,(west[1]+east[1])/2];
 const guides=bridge.guides({edges:[
  {id:1,points:[mid,west],source:bridge.source},
  {id:2,points:[mid,east],source:bridge.source},
  {id:3,points:[mid,east],source:'way/1568420010'}
 ]});
 assert.deepEqual(Object.keys(guides),['1','2']);
 for(const id of [1,2]){
  const v=guides[id],stations=[];
  for(let i=0;i<v.length;i+=3){
   const [x,y,z]=v.slice(i,i+3);
   assert.ok(bridge.onDeck(x,z));
   near(y,bridge.deckHeight);
   stations.push(station(x,z));
  }
  near(Math.min(...stations),(id-1)*length/2);
  near(Math.max(...stations),id*length/2);
 }
});
