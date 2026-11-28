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
