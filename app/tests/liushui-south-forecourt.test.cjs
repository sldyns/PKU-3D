'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(app,f),'utf8');
const env=vm.createContext({YY:{},performance,atob,Float32Array,document:{createElement:()=>({getContext:()=>({scale(){}})})}});
for(const f of ['data','math','geometry','models','footprints','network','architecture-adapter','architecture-v30',
 'landscape-v42','building004-v46','liushui-south-ground','campus-terrain','walk-network'])vm.runInContext(read('src/'+f+'.js'),env,{filename:f});
const viewer=read('src/app-v29.js');vm.runInContext(viewer.slice(0,viewer.indexOf('/* Time-based orbit transitions')),env);
const Y=env.YY,B=Y.Building004,G=Y.LiushuiSouthGround,T=Y.CampusTerrain;
T.configure(JSON.parse(read('data/campus-relief.json')));
const building=Y.CAMPUS.features.find(f=>f.properties.pickId===7);
const road=Y.CAMPUS.features.find(f=>f.properties.id==='way/1111656405'),layout=B.southApproach(road);
const meshes=new Map(),floors=[],courts=[],walls=[];
const b=new Y.Builder({add(key,g,m,c,props){
 const row=new Float32Array(28);row.set(m);row.set(props,20);
 let geom={v:new Float32Array(g.v)};
 if(T.isSurface(key)){geom=T.warp(key,geom);meshes.set(key,geom.v);}
 else row[13]+=T.objectHeight(7,row[12],row[14]);
 G.collect(key,()=>geom,row,Y,(_,t)=>courts.push(...t.flat()),(_,t)=>walls.push(...t.flat()),t=>floors.push(...t.flat()));
}});
b.lettering=()=>{};
B.render(b,building,(key,g,c,mat,id)=>b.e.add(key,g,Y.M.identity(),c,[mat,id,0,0]));
const deck=floors.concat(courts);deck.crossingEnd=0;deck.courts=[[7,floors.length/3,deck.length/3]];
deck.buildingPorches=[G.porch];deck.obstacles={version:2,regions:[{bounds:building.properties.bounds,mesh:walls}]};T.registerDecks(deck);
const at=(a,b,t)=>a.map((p,i)=>p+t*(b[i]-p)),near=(a,b,tol=0.001)=>assert(Math.abs(a-b)<tol,`${a} and ${b}`);
const rawGround=T.height;
function top(v,[x,z]){
 let y=-Infinity;
 for(let i=0;i<v.length;i+=24){
  const a=i,b=i+8,c=i+16,dx=x-v[a],dz=z-v[a+2];
  const ux=v[b]-v[a],uz=v[b+2]-v[a+2],vx=v[c]-v[a],vz=v[c+2]-v[a+2],det=ux*vz-uz*vx;
  if(Math.abs(det)<1e-10)continue;
  const u=(dx*vz-dz*vx)/det,t=(ux*dz-uz*dx)/det;
  if(Math.min(u,t,1-u-t)>-1e-7)y=Math.max(y,v[a+1]+u*(v[b+1]-v[a+1])+t*(v[c+1]-v[a+1]));
 }
 return y;
}
test('Liu Shui asphalt matches the road grade and the connector rises to the stone porch',()=>{
 const asphalt=meshes.get(G.forecourtKey),link=meshes.get(G.approachKey),pad=T.objectHeight(7,0,0);
 for(let i=0;i<=100;i++){
  const t=.0001+.9998*i/100,roadRim=at(...layout.roadEdge,t),front=at(layout.walk[1],layout.walk[2],t),rear=at(layout.walk[0],layout.walk[3],t);
  // Compare the two sides just inside their own Float32 outline.
  near(top(asphalt,[roadRim[0]-.0001,roadRim[1]]),rawGround(...roadRim)+.12,.001);
  if(t<.01||t>.99)continue;
  const away=at(front,rear,-.0001),onto=at(front,rear,.0001);
  near(top(asphalt,away),top(link,onto),.001);
  near(top(link,at(front,rear,.9999)),pad+.20);
 }
 assert.ok(asphalt.length>4*24);
});

test('the asphalt and connector remove only their lawn; both planted flanks survive',()=>{
 const geom=Y.Footprints.surface({type:'Polygon',coordinates:[[[380,-102],[425,-102],[425,-82],[380,-82],[380,-102]]]},.08);
 const original=new Float32Array(geom.v),cut=T.warp('lawn-385',{v:original}).v;
 for(const p of [[407.884,-91.469],[396.273,-90.196],at(layout.walk[0],layout.walk[2],.5)])assert.equal(top(cut,p),-Infinity);
 for(const p of [[394.3,-94.89],[404,-95.1],[391,-86]])near(top(cut,p),rawGround(...p)+.08);
});

test('walk the south access road, asphalt, door connector and porch both ways',()=>{
 const roadStart=at(...road.geometry.coordinates.slice(0,2),3/Math.hypot(...road.geometry.coordinates[1].map((p,i)=>p-road.geometry.coordinates[0][i])));
 const front=at(layout.walk[1],layout.walk[2],.5),lip=at(layout.walk[0],layout.walk[3],.5);
 const line=[roadStart,at(...layout.roadEdge,.5),at(front,lip,-.55),front,lip,at(front,lip,1.88)];
 const w=Y.WalkNetwork.createWalker(Y.CAMPUS,{network:{nodes:[{},{}],edges:[{a:0,b:1,points:road.geometry.coordinates,w:road.properties.width}]}});
 assert(w.enterNearby(roadStart));near(Math.hypot(...w.position.map((p,i)=>p-roadStart[i])),0);
 for(const pts of [line,line.slice().reverse()]){
  for(let i=1;i<pts.length;i++){
   const a=pts[i-1],b=pts[i],n=Math.ceil(Math.hypot(...a.map((v,k)=>v-b[k]))/.04);
   for(let j=1;j<=n;j++){
    const p=at(a,b,j/n);assert(w.tryStep(p),'accepted ground at '+p);
    const heights=[top(meshes.get(G.forecourtKey),p),top(meshes.get(G.approachKey),p)];
    if(Y.Footprints.insideRing(p,G.porch.ring)&&B.southCoord(p)[1]>=0)heights.push(T.objectHeight(7,...p)+.20);
    if(Number.isFinite(Math.max(...heights)))near(w.supportHeight(),Math.max(...heights),.001);
   }
  }
 }
 w.position=line.at(-1);let stopped;
 for(let t=1.885;t<2.2;t+=.005){const p=at(front,lip,t);if(!w.tryStep(p)){stopped=B.southCoord(p)[1];break;}}
 assert(stopped>3.2&&stopped<3.6,'closed door hardware stops the body');
 assert(!w.allowed(at(front,lip,2.2)));
});
