'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const read=f=>fs.readFileSync(path.join(app,f),'utf8');
const env=vm.createContext({YY:{},Float32Array,atob});
for(const name of ['data','math','geometry','network','changchun-footbridge','campus-terrain'])vm.runInContext(read('src/'+name+'.js'),env);
const Y=env.YY,B=Y.ChangchunFootbridge,T=Y.CampusTerrain;
T.configure(JSON.parse(read('data/campus-relief.json')));
const way=Y.CAMPUS.features.find(f=>f.properties.id===B.source),points=way.geometry.coordinates;
test('both returns reach the ground and the full-width deck clears Yiheyuan Road',()=>{
 let deck;
 B.emit({add(key,g){if(key===B.deckKey)deck=g.v;}},T);
 assert.equal(deck.length,3*48*(points.length-1));
 for(let i=0;i<deck.length;i+=8)assert.ok(deck[i+4]>.95);
 for(const [index,offset] of [[0,0],[points.length-1,deck.length-8]]){
  const [x,z]=points[index];assert.ok(Math.abs(deck[offset+1]-T.ground(x,z)-.12)<1e-5);
 }
 const marked=Y.Network.build([{points,w:2,kind:'footway',source:B.source}]);
 const strips=B.guides(marked,T);
 assert.equal(Object.keys(strips).length,marked.edges.length);
 for(const e of marked.edges){
  const xyz=strips[e.id];assert.equal(xyz.length,18);
  if(e.points.every(p=>p[0]>-489&&p[0]<-420)&&e.length>35)
   for(let i=0;i<xyz.length;i+=3)assert.ok(xyz[i+1]-T.ground(xyz[i],xyz[i+2])>5);
 }
 const old=Float32Array.from(Y.Geo.ribbon(points,2,.12).v),other=Float32Array.from(Y.Geo.ribbon([[-465,240],[-462,275]],2,.12).v);
 assert.deepEqual(Array.from(B.removeSourceRibbon(Float32Array.from([...old,...other]))),Array.from(other));
});
test('internal plan intersections do not allow a turn from the bridge to the street underneath',()=>{
 const roads=Y.CAMPUS.features.filter(f=>[B.source,'way/240832230','way/1160812193'].includes(f.properties.id)).map(f=>({
  source:f.properties.id,points:f.geometry.coordinates,w:f.properties.width,kind:f.properties.tags.highway
 }));
 const plan=Y.Network.build(roads),g=B.splitLevels(plan);
 assert.equal(g.nodes.length,plan.nodes.length+2);
 for(const n of g.nodes){
  const upper=n.links.filter(l=>g.edges[l.edge].source===B.source);
  if(upper.length&&upper.length<n.links.length)assert.deepEqual(Array.from(n.p),Array.from(points.at(-1)));
  for(const l of n.links)assert.ok(g.nodes[l.to].links.some(b=>b.to===n.id&&b.edge===l.edge));
 }
 assert.equal(B.splitLevels(g),g);
});

test('the two avenue surfaces meet the earlier road ends and keep each carriageway under the bridge',()=>{
 const bands=[];
 const at=(line,z)=>{
  const i=line.findIndex(([next],j)=>j>0&&next>=z),a=line[i-1],b=line[i];
  return a[1]+(b[1]-a[1])*(z-a[0])/(b[0]-a[0]);
 };
 B.approachStreet((key,ring)=>bands.push({key,ring}),at);
 function extent(z){
  return bands.filter(b=>b.key==='asphalt'&&b.ring.some(p=>p[1]===z)).map(b=>b.ring.filter(p=>p[1]===z).map(p=>p[0]).sort((a,b)=>a-b)).sort((a,b)=>a[0]-b[0]);
 }
 const north=extent(105),south=extent(555);
 assert.equal(north.length,2);assert.equal(north[0][1],north[1][0]);
 assert.ok(Math.abs(north[0][0]-(-457.945-4.05))<1e-6);
 assert.ok(Math.abs(north[1][1]-(-457.945+4.05))<1e-6);
 assert.equal(south.length,2);
 for(const [i,expected] of [[0,[-432.210-4.8,-432.210+4.8]],[1,[-407.273-5.36,-407.273+5.36]]])
  assert.ok(south[i].every((x,j)=>Math.abs(x-expected[j])<1e-6));
 for(const [x,key] of [[-467,'asphalt'],[-454,'median'],[-444,'asphalt']]){
  const matches=bands.filter(b=>b.key!=='paint'&&b.ring[0][1]<=255&&b.ring[1][1]>255).filter(({ring:[a,b,c,d]})=>{
   const t=(255-a[1])/(b[1]-a[1]),lo=a[0]+(b[0]-a[0])*t,hi=d[0]+(c[0]-d[0])*t;
   return x>=lo&&x<=hi;
  });
  assert.deepEqual(matches.map(v=>v.key),[key]);
 }
});
