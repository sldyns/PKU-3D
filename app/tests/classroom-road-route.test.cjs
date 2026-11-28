'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const c=vm.createContext({YY:{},Float32Array});
for(const n of ['math','geometry','network','walk-route-search','walk-network','campus-arrivals']){
 vm.runInContext(fs.readFileSync(path.join(root,'src',n+'.js'),'utf8'),c,{filename:n});
}
const Y=c.YY,stop=[361.4700,436.9392],p=(dx,dz)=>[stop[0]+dx,stop[1]+dz];
const a=p(-8,0),b=p(12,0),q=p(-8,14),r=p(12,14);
const network=Y.Network.build([[a,b],[a,q],[q,r],[r,b]].map((points,i)=>({points,source:i?'way/'+i:'way/595592769',w:4,kind:'service'})));
const edge=network.edges.find(e=>e.source==='way/595592769'),campus={network,walkAccess:[]};
const at=(from,mask=0)=>Y.CampusArrivals.planClassroom({...campus,walkAccess:mask?[(edge.id<<2)|mask]:[]},from,stop,90);
const length=points=>points.slice(1).reduce((d,v,i)=>d+Math.hypot(v[0]-points[i][0],v[1]-points[i][1]),0);
test('either junction approaches the station without travelling the rest of its mapped edge',()=>{
 for(const [from,expected,id] of [[a,8,9706],[b,12,9707]]){
  const route=at(from);assert.equal(route.length,expected);
  assert.equal(route.arrivalOverlay,id);assert.equal(route.nodeIds.length,1);
  assert.deepEqual([...route.points.at(-1)],stop);
  assert.deepEqual(Array.from(Y.Network.pathEdges(network,route.nodeIds)),[]);
  assert(Math.abs(length(route.points)-route.length)<1e-6);
  assert.deepEqual([...Y.Network.sample(route.points,route.length).point],stop);
 }
});
test('a directional closure may require the opposite junction, while blocked ends keep the existing arrival',()=>{
 for(const [start,mask,overlay,dist] of [[a,1,9707,60],[b,2,9706,56]]){
  const route=at(start,mask);
  assert.equal(route.arrivalOverlay,overlay);assert.equal(route.length,dist);
  assert.equal(length(route.points),dist);
  assert.ok(!Y.Network.pathEdges(network,route.nodeIds).includes(edge.id));
  assert.equal(new Set(route.points.map(v=>v.join(','))).size,route.points.length);
 }
 const blocked=at(b,3);assert.equal(blocked.arrivalOverlay,undefined);
 assert.ok(blocked.points.every(v=>Math.hypot(v[0]-stop[0],v[1]-stop[1])>1));
 const duplicate=at(stop);
 assert.equal(duplicate.length,0);assert.equal(duplicate.arrivalOverlay,undefined);
 const old=Y.WalkNetwork.plan,sentinel={mapOnly:true,points:[a,b],nodeIds:[0,1],length:20};
 try{Y.WalkNetwork.plan=()=>sentinel;
  assert.equal(at(a),sentinel);
 }finally{Y.WalkNetwork.plan=old;}
});
test('the two coloured pieces occupy complementary lengths of the same road and have their own pick IDs',()=>{
 Y.Landscape42={warp:g=>g};const pieces=[];
 Y.CampusArrivals.emit({add(key,g,m,c,meta){if(key==='route-9706'||key==='route-9707')pieces.push({key,g,meta});}},network);
 assert.equal(pieces.length,2);
 for(const [i,{key,g,meta}] of pieces.entries()){
  assert.equal(key,'route-'+(9706+i));assert.equal(meta[1],950000+9706+i);
  const xs=[];for(let j=0;j<g.v.length;j+=8)xs.push(g.v[j]);
  assert(Math.abs(Math.min(...xs)-(i?stop[0]:a[0]))<1e-5);
  assert(Math.abs(Math.max(...xs)-(i?b[0]:stop[0]))<1e-5);
 }
});
