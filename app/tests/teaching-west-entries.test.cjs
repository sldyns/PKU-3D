const assert=require('node:assert/strict'),test=require('node:test');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.PKU_APP_ROOT||path.join(__dirname,'..'),read=file=>fs.readFileSync(path.join(root,file),'utf8');
const ctx=vm.createContext({YY:{},Float32Array,performance,atob}),Y=ctx.YY;
for(const name of ['data','math','geometry','models','footprints','network','architecture-adapter','architecture-v30','landscape-v42','campus-terrain','walk-network','teaching-street-details'])
 vm.runInContext(read('src/'+name+'.js'),ctx,{filename:name});
const app=read('src/app-v29.js');vm.runInContext(app.slice(0,app.indexOf('/* Time-based orbit transitions')),ctx);
test('only the Wenshi waist-course rows change material colour, once',()=>{
 const part=Y.TeachingStreetDetails,rows=new Float32Array(4*28),bounds=new Float32Array(4*5),geo=Y.Geo.box();
 for(let n=0;n<4;n++){
  rows.set(Y.M.transform([118,4.36,124],[16,.18,.31],0),n*28);
  rows[n*28+21]=n===1?183:178;
 }
 rows[28*2+13]=4.5;rows[28*3+5]=.55;
 const fit=part.fit('052-face-3-box',rows,bounds,geo);
 assert.equal(fit.count,4);assert.equal(fit.spatial,bounds);assert.equal(fit.geometry,geo);
 const changed=rows.reduce((a,q,i)=>q===fit.data[i]?a:a.concat(i),[]);
 assert.deepEqual(changed,[16,17,18]);assert.equal(part.fit('052-face-3-box',fit.data,bounds,geo),null);
});
const packet='assets/runtime-v46/scene/relief-walkways.json';
test('Wenshi and the Science Teaching Building both climb their drawn west flights to the doorway and back',{skip:!fs.existsSync(path.join(root,packet))},()=>{
 const terrain=Y.CampusTerrain;
 terrain.configure(JSON.parse(read('data/campus-relief.json')));terrain.registerDecks(JSON.parse(read(packet)));
 const campus={network:{nodes:[{},{}],edges:[{a:0,b:1,points:[[109.08,124.38],[109.08,126.38]],w:2}]},trees:[],fenceRuns:[]};
 for(const [id,start,door,levels] of [
  [178,[109.08,124.38],[116.85,124.38],[.16,.32,.48,.64]],
  [183,[216.7973,183.6087],[232.781,182.885],Array.from({length:11},(_,i)=>(i+1)*1.38/11)]
 ]){
  const walker=Y.WalkNetwork.createWalker(Y.CAMPUS,campus,{clock:()=>0,immediate:()=>true});
  assert(terrain.hasCourt(id));assert(walker.enterNearby(start,Math.atan2(door[0]-start[0],start[1]-door[1])));
  const base=terrain.objectHeight(id,...door),seen=new Set(),distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  for(let n=0;n<250&&distance(walker.position,door)>.28;n++){
   walker.move(1,0,.05);
   levels.forEach((h,i)=>{if(Math.abs(walker.supportHeight()-base-h)<.002)seen.add(i);});
  }
  assert.equal(seen.size,levels.length);assert(distance(walker.position,door)<.29);
  for(let n=0;n<230&&distance(walker.position,start)>.18;n++)walker.move(-1,0,.05);
  assert(distance(walker.position,start)<.19);
 }
});

test('the west door route climbs all eleven stone levels while the adjoining footway stays outside its guide',()=>{
 const west=require(path.join(root,'tools/teaching-west-walk.cjs')),start=[223.186,184.062],end=[232.811,183.529];
 const walkways={points:[],paving:[],courts:new Map([[183,[]]])};
 const edge={id:1412,source:'way/1159305374',points:[start,end]};
 const localVM=vm.createContext({YY:{},Float32Array,atob});
 for(const name of ['math','geometry','bridge-guides','campus-terrain'])
  vm.runInContext(read('src/'+name+'.js'),localVM);
 const scene=localVM.YY;
 scene.CampusTerrain.configure(JSON.parse(read('data/campus-relief.json')));
 const geo=scene.Geo.box(),rows=[];
 // Published west flight dimensions. Each nosing laps the lower tread.
 const axis=-Math.atan2(8.128,.368),c=Math.cos(axis),s=Math.sin(axis);
 const origin=[232.781,182.885],point=(u,v)=>[origin[0]+u*c+v*s,origin[1]-u*s+v*c];
 function stone(v,depth,y){
  const [x,z]=point(0,v),m=new Float32Array(28);m.set(scene.M.transform([x,y/2,z],[12.6,y,depth],axis));m[21]=183;rows.push(...m);
 }
 for(let i=0;i<11;i++)stone(5.11-.33*i,.34,3.25+(i+1)*1.38/11);
 stone(.70,2,4.63);
 west.collect('s183-stair',()=>geo,Float32Array.from(rows),scene,(_id,tri)=>{
  for(const p of tri){walkways.courts.get(183).push(walkways.points.length/3);walkways.points.push(...p);}
 },()=>{});
 const next=west.guides(scene,{edges:[edge,{...edge,id:1411,source:'way/1159305373'}]},walkways);
 assert.deepEqual(Object.keys(next),['1412']);
 scene.CampusTerrain.registerDecks({version:2,tiles:[],courtIds:[],tileSize:32,bridgeGuides:next});
 for(const u of [-.12,.61,1.28])for(let i=0;i<11;i++){
  const p=point(u,5.11-.33*i);
  assert(Math.abs(scene.BridgeGuides.floor(1412,...p)-(3.25+(i+1)*1.38/11))<1e-5);
 }
 assert(Math.abs(scene.BridgeGuides.floor(1412,...end)-4.63)<1e-5);
});

test('Teaching Three keeps each south ramp above underlying paving and follows the slanted end of the mapped path',()=>{
 const west=require(path.join(root,'tools/teaching-west-walk.cjs'));
 const edge={id:1476,source:'way/1159607773',points:[[0,0],[4,0]]};
 const localVM=vm.createContext({YY:{},Float32Array,atob});
 for(const name of ['math','geometry','bridge-guides','campus-terrain'])
  vm.runInContext(read('src/'+name+'.js'),localVM);
 const scene=localVM.YY;
 scene.CAMPUS={features:[{geometry:{type:'LineString',coordinates:[[0,0],[4,0],[4,6]]},
  properties:{id:edge.source,kind:'road',width:2,bounds:[0,0,4,6]}}]};
 // The registered flat stones and inclined slab overlap between x=1 and 3.
 const walkways={points:[],paving:[],courts:new Map()};
 for(const [lo,hi,yl,yh] of [[1,3,.12,.12],[1,3,.20,.60]]){
  const first=walkways.points.length/3;
  walkways.points.push(lo,yl,-.8,lo,yl,.8,hi,yh,.8,hi,yh,-.8);
  walkways.paving.push(...[0,1,2,0,2,3].map(i=>first+i));
 }
 const terrain=scene.CampusTerrain,compiler={...scene,CampusTerrain:{warp:(key,mesh)=>mesh,height:()=>0}};
 const guides=west.guides(compiler,{edges:[edge,{...edge,id:99,source:'another-way'}]},walkways);
 terrain.registerDecks({version:2,tiles:[],courtIds:[],tileSize:32,bridgeGuides:guides});
 assert.deepEqual(Object.keys(guides),['1476']);
 const floor=(x,z)=>scene.BridgeGuides.floor(1476,x,z);
 for(const z of [-.70,0,.70]){
  assert(Math.abs(floor(.6,z)-.12)<1e-5);
  assert(Math.abs(floor(2,z)-.40)<1e-5);
 }
 assert(Math.abs(floor(4,-.88)-.02)<1e-5);
});
