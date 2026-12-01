'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=path.resolve(__dirname,'..'),read=name=>fs.readFileSync(path.join(app,name),'utf8');
const c=vm.createContext({YY:{CAMPUS:JSON.parse(read('data/campus.json'))}});
for(const mod of ['math','geometry','teaching-health-walk'])vm.runInContext(read('src/'+mod+'.js'),c);
const walk=c.YY.TeachingHealthWalk, meshes=new Map();
walk.emit({add:(k,g,m,col,meta)=>meshes.set(k,{g:g.v,meta})});
function cuts(key,z) {
 const {g}=meshes.get(key), xs=[];
 for(let i=0;i<g.length;i+=24)for(let j=0;j<3;j++){
  const a=i+j*8,b=i+((j+1)%3)*8;
  if((g[a+2]>z)===(g[b+2]>z))continue;
  xs.push(g[a]+(g[b]-g[a])*(z-g[a+2])/(g[b+2]-g[a+2]));
 }
 return xs.sort((a,b)=>a-b);
}
test('the three red sheets meet the local grade and keep the through roads open',()=>{
 for(const [id,lo,hi] of walk.spans){
  const key='site-walk-health-'+id+'-surface';
  for(let z=lo+.17;z<hi;z+=.5){
   const xs=cuts(key,z);
   assert.ok(xs.length && Math.abs(xs.at(-1)-xs[0]-1.56)<1e-5);
  }
 }
 for(const [id,z] of [[36,146],[36,368],[88,370]])assert.equal(cuts('site-walk-health-'+id+'-surface',z).length,0);
 for(const [id,z] of [[36,313.99],[88,428.11]]){
  const key='site-walk-health-'+id+'-surface',g=meshes.get(key).g;
  const ys=[];
  for(let i=0;i<g.length;i+=8)if(Math.abs(g[i+2]-z)<1.45)ys.push(g[i+1]);
  assert.ok(ys.length && ys.every(h=>Math.abs(h-.145)<1e-6));
  const view=walk.approach(id);const xs=cuts(key,view.p[1]);assert.ok(view.p[0]>xs[0]&&view.p[0]<xs.at(-1));
 }
 assert.equal(cuts('site-walk-health-88-guide',428.1).length,0);
 assert.ok(cuts('site-walk-health-88-line',428.1).length>0);
});
test('the yellow lines follow the asphalt edge and break at every surveyed driveway',()=>{
 const survey=JSON.parse(read('data/site-survey.json'));
 walk.emitKerbLines({add:(key,g,m,col,meta)=>meshes.set(key,{g:g.v,meta})},survey.curbs);
 for(const [id,gaps,samples] of [[36,[58,126,146,185,269,314,368],[52,80,130,173,200,300,340]],[88,[370,428.1],[411,448]]]){
  const key='site-verge-teaching-kerb-line-'+id;
  const {g,meta}=meshes.get(key);
  assert.equal(meta[1],id);
  for(let i=0;i<g.length;i+=8){assert.ok(g[i+4]>.999);assert.equal(g[i+1],.125);}
  for(const z of gaps)assert.deepEqual(cuts(key,z),[],id+' driveway at '+z);
  for(const z of samples){
   const xs=cuts(key,z),width=xs.at(-1)-xs[0];
   assert.ok(width>=.119&&width<.123,id+' painted width at '+z);
   assert.ok(xs.at(-1)<cuts('site-walk-health-'+id+'-surface',z)[0],id+' paint stays road-side');
  }
 }
});

test('east paving replaces the former narrow slabs and preserves the opposite sidewalk',()=>{
 const survey=JSON.parse(read('data/site-survey.json'));
 assert.deepEqual(survey.pavements.flatMap(([id,rings],i)=>walk.replaces(id,rings[0])?[i]:[]),[7,8,9,10,11,12,13,14,15]);
 for(const [k,{g}] of meshes)for(let i=0;i<g.length;i+=24){
  if(!k.endsWith('-edge'))assert.ok(g[i+4]>.97,k);
  assert.ok(g.slice(i,i+24).every(Number.isFinite),k);
 }
});

test('the Old Chemistry west edge follows the surveyed kerb only beside the photographed centre dashes',()=>{
 const {curbs}=JSON.parse(read('data/site-survey.json'));
 const collect=runs=>{
  const lines=new Map();
  walk.emitKerbLines({add:(key,g)=>lines.set(key,Array.from(g.v))},runs);
  return lines;
 };
 const both=collect(curbs),east=collect(curbs.filter(([id,line])=>walk.replaces(id,line)));
 assert.deepEqual([...both.keys()],[...east.keys()]);
 const key='site-verge-teaching-kerb-line-36',westOnly=collect(curbs.filter(([id,line])=>!walk.replaces(id,line)));
 assert.deepEqual([...westOnly.keys()],[key]);
 const strip=westOnly.get(key);
 assert.equal(strip.length,48);
 assert.equal(both.get(key).length,east.get(key).length+strip.length);
 assert.deepEqual(both.get('site-verge-teaching-kerb-line-88'),east.get('site-verge-teaching-kerb-line-88'));
 const [start,end]=curbs.find(([id,line])=>id===36&&line[0][1]===242.901)[1];
 const dx=start[0]-end[0],dz=start[1]-end[1],length=Math.hypot(dx,dz);
 const stations=[],offsets=[];
 for(let i=0;i<strip.length;i+=8){
  const x=strip[i]-end[0],z=strip[i+2]-end[1];
  stations.push((x*dx+z*dz)/length);
  offsets.push((x*dz-z*dx)/length);
  assert.equal(strip[i+1],.125);
  assert.ok(strip[i+4]>.999);
  assert.ok(strip[i+2]>203.42&&strip[i+2]<228.80);
 }
 assert.ok(Math.abs(Math.max(...stations)-Math.min(...stations)-25.4)<.02);
 assert.ok(Math.abs(Math.min(...offsets)-.09)<.0001);
 assert.ok(Math.abs(Math.max(...offsets)-.21)<.0001);
});

test('the west entrance remains open between both paved courts and the tree wells expose soil',()=>{
 const g=meshes.get('site-walk-health-88-paving').g;
 function covers(x,z){
  for(let i=0;i<g.length;i+=24){
   let sign=0,inside=true;
   for(let j=0;j<3;j++){
    const a=i+j*8,b=i+((j+1)%3)*8;
    const side=(g[b]-g[a])*(z-g[a+2])-(g[b+2]-g[a+2])*(x-g[a]);
    if(Math.abs(side)<1e-8)continue;
    if(sign && Math.sign(side)!==sign)inside=false;
    sign=Math.sign(side);
   }
   if(inside&&sign)return true;
  }
  return false;
 }
 assert.ok(covers(229.0,394.0)&&covers(233.0,447.0));
 for(const p of [[224.12,398.86],[225.14,407.83],[225.9,388.9],[229.5,442.75],[231.0,428.1]])assert.equal(covers(...p),false);
});

test('verified transverse approaches join three separate strips without renumbering the mapped roads',()=>{
 vm.runInContext(read('src/network.js'),c);
 const roads=c.YY.CAMPUS.features.filter(f=>f.properties.kind==='road'&&f.geometry.type==='LineString');
 const before=c.YY.Network.build(roads.map(f=>({points:f.geometry.coordinates,w:f.properties.width,source:f.properties.id})));
 const oldEdgeCount=before.edges.length,oldNodes=before.nodes.length,oldDegrees=before.nodes.map(n=>n.links.length);
 const graph=walk.extend(before),extra=graph.edges.slice(oldEdgeCount);
 assert.equal(walk.extend(graph),graph);
 assert.equal(extra.length,20);
 assert(before.edges.every((edge,i)=>graph.edges[i]===edge));
 assert.deepEqual(before.nodes.map(n=>n.links.length),oldDegrees);
 assert(before.nodes.every((n,i)=>n.links.every((link,j)=>graph.nodes[i].links[j]===link)));
 const arms=extra.filter(e=>e.via!=null),lanes=extra.filter(e=>e.via==null);
 assert.equal(arms.length,11);
 assert.equal(lanes.length,9);
 for(const edge of extra){
  assert.equal(edge.points[0],graph.nodes[edge.a].p);
  assert.equal(edge.points.at(-1),graph.nodes[edge.b].p);
  assert(graph.nodes[edge.a].links.some(link=>link.to===edge.b&&link.edge===edge.id));
  assert(graph.nodes[edge.b].links.some(link=>link.to===edge.a&&link.edge===edge.id));
 }
 const blocked=arms.filter(e=>before.edges[e.via].source==='way/993418137');
 assert.equal(blocked.length,1);
 assert(blocked[0].points[0][0]<blocked[0].points[1][0]);
 for(const [id,lo,hi] of walk.spans){
  const section=lanes.filter(e=>e.points[0][1]>=lo&&e.points.at(-1)[1]<=hi);
  assert.equal(section[0].points[0][1],lo);assert.equal(section.at(-1).points.at(-1)[1],hi);
  assert(section.every((edge,i)=>!i||section[i-1].b===edge.a));
  assert.equal(graph.nodes[section[0].a].links.length,1);
  assert.equal(graph.nodes[section.at(-1).b].links.length,1);
 }
 for(const id of [36,88]){
  const p=walk.arrival(id),node=c.YY.Network.nearest(graph,p);
  assert(node.id>=oldNodes&&node.links.length===4&&Math.hypot(node.p[0]-p[0],node.p[1]-p[1])<1e-6);
 }
});

test('a joined guide follows the native exterior court and keeps ordinary pavement at the dry end',()=>{
 const compile=require('../tools/teaching-health-guides.cjs');
 const points=[0,1,0,2,1,0,0,1,2,0,1.35,0,1,1.35,0,0,1.35,1];
 const old={id:0,a:1,b:0},arm={id:1,a:1,b:2,healthWalk:true,via:0};
 const g={edges:[old,arm]};
 const repeat=p=>[...p,0,1,0,0,0];
 const graded=[...repeat([0,1.2,0]),...repeat([2,1.2,0]),...repeat([0,1.2,2])];
 const y={CampusTerrain:{height:()=>0},ScienceOneForecourt:{passage:e=>e===old?{jointNode:1}:null}};
 const result=compile(y,g,{points,paving:[0,1,2],courts:new Map([[15,[3,4,5]]])},()=>graded)[1];
 assert(result.length>9);
 const area={};
 for(let i=0;i<result.length;i+=9){
  const [x,a,z,X,b,Z,u,c,v]=result.slice(i,i+9);
  assert.equal(a,b);assert.equal(a,c);
  const h=a.toFixed(2);
  area[h]=(area[h]||0)+Math.abs((X-x)*(v-z)-(Z-z)*(u-x))/2;
 }
 assert.equal(area['1.35'],.5);
 assert.equal(area['1.00'],1.5);
});

test('the two bicycle courts join the retained half of footway 578 at its real finished height',()=>{
 vm.runInContext(read('src/campus-terrain.js'),c);
 const {CampusTerrain:T,Geo}=c.YY;
 T.configure(JSON.parse(read('data/campus-relief.json')));
 const footway=c.YY.CAMPUS.features.find(f=>f.properties.pickId===578);
 const source=Geo.ribbon(footway.geometry.coordinates,footway.properties.width,.12);
 const retained=T.warp('footpaths-pond-ground-cut-6',source).v;
 const fitted=T.warp('site-walk-health-88-paving',{v:meshes.get('site-walk-health-88-paving').g}).v;
 const axis=c.YY.CAMPUS.features.find(f=>f.properties.pickId===88).geometry.coordinates;
 function roadX(z){
  const i=axis.findIndex((p,i)=>i&&z>=Math.min(p[1],axis[i-1][1])&&z<=Math.max(p[1],axis[i-1][1]));
  const a=axis[i-1],b=axis[i];
  return a[0]+(z-a[1])*(b[0]-a[0])/(b[1]-a[1]);
 }
 function top(v,x,z){
  let h=-Infinity;
  for(let i=0;i<v.length;i+=24){
   const a=v[i+8]-v[i],b=v[i+10]-v[i+2],d=v[i+16]-v[i],e=v[i+18]-v[i+2],det=a*e-b*d;
   if(Math.abs(det)<1e-8)continue;
   const dx=x-v[i],dz=z-v[i+2],u=(dx*e-dz*d)/det,w=(a*dz-b*dx)/det;
   if(u>=-1e-8&&w>=-1e-8&&u+w<=1.00000001)h=Math.max(h,v[i+1]+u*(v[i+9]-v[i+1])+w*(v[i+17]-v[i+1]));
  }
  return h;
 }
 function check(x,z,inCourt){
  const y=T.height(x,z)+.12,a=top(fitted,x,z),b=top(retained,x,z);
  assert.ok(Math.abs((inCourt?a:b)-y)<.0001,'joint height at '+[x,z]);
  assert.equal(inCourt?b:a,-Infinity,'one pavement face at '+[x,z]);
 }
 for(const [lo,hi,edge] of [[376,409,18.6],[433.9,457.1,19.5]]){
  let exterior=0;
  for(let z=lo+.1;z<hi;z+=.33){
   const east=roadX(z)+edge;
   check(east-.025,z,true);
   if(Number.isFinite(top(source.v,east+.025,z))){check(east+.025,z,false);exterior++;}
  }
  assert.ok(exterior>5);
  for(const [end,sign] of [[lo,1],[hi,-1]]){
   const x=roadX(end)+18.35;
   check(x,end+.012*sign,true);check(x,end-.012*sign,false);
  }
 }
});
