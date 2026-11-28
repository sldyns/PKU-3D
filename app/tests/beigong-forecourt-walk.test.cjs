'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),packet=process.env.PKU_BEIGONG_PACKET||path.join(app,'assets/runtime-v46/scene/relief-walkways.json');
function publicApproaches(){
 const env=vm.createContext({YY:{},Float32Array,atob,performance});
 const read=f=>fs.readFileSync(path.join(app,f),'utf8');
 for(const name of ['data','math','geometry','models','footprints','network','architecture-adapter','architecture-v30','landscape-v42','campus-terrain','walk-network']){
  vm.runInContext(read('src/'+name+'.js'),env);
 }
 const source=read('src/app-v29.js');vm.runInContext(source.slice(0,source.indexOf('/* Time-based orbit transitions')),env);
 const Y=env.YY,t=Y.CampusTerrain;t.configure(JSON.parse(read('data/campus-relief.json')));t.registerDecks(JSON.parse(fs.readFileSync(packet)));
 const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 function approach(line){
  const w=Y.WalkNetwork.createWalker(Y.CAMPUS,{network:{nodes:[{},{}],edges:[{a:0,b:1,points:line,w:2}]}});
  assert(w.enterNearby(line[0])&&distance(w.position,line[0])<.01);
  let blocked=null;const walked=[[...w.position]],rises=[];
  for(let j=1;j<line.length&&!blocked;j++){
   const a=line[j-1],b=line[j],n=Math.ceil(distance(a,b)/.033);
   for(let i=1;i<=n;i++){
    const q=a.map((v,k)=>v+(b[k]-v)*i/n),previous=w.supportHeight();
    if(!w.tryStep(q)){blocked={point:[...w.position],body:t.wallHits(...q,previous+.23,previous+1.68,.22)};break;}
    if(w.supportHeight()-previous>.10)rises.push(w.supportHeight()-previous);
    walked.push([...w.position]);
   }
  }
  for(const p of walked.slice(0,-1).reverse())assert(w.tryStep(p),'returns along the same public surface');
  return {blocked,rises};
 }
 return {approach,distance};
}
test('Beigong west forecourt retains both public flights, closed stone and doors, and clear former statue locations',
 {skip:!fs.existsSync(packet)},()=>{
 const {approach,distance}=publicApproaches();
 for(const [x,z] of [[-317.92688,-160.62218],[-317.49698,-132.86919]]){
  assert.equal(approach([[x-5,z],[x+1.2,z]]).blocked,null,'no residual wall at either former plinth');
 }
 assert.equal(approach([[-320.95,-163.4],[-320.95,-129.55]]).blocked,null);
 for(const z of [-150.36,-143.11]){
  const {rises,blocked}=approach([[-323,z],[-314.5,z],[-314.5,-146.79],[-312.96,-146.81]]);
  assert.equal(rises.length,9);assert(rises.every(d=>d>.135&&d<.20));
  assert(blocked?.body&&distance(blocked.point,[-313.85,-146.80])<.055,'closed west leaves stop the body');
 }
 for(const z of [-160.5,-132.7]){
  const {blocked}=approach([[-318,z],[-312,z]]);
  assert(blocked?.body&&blocked.point[0]<-314,'solid masonry behind the apron');
 }
});

test('Both East Gate lions and the Cervantes pedestal stop a visitor on all four sides',
 {skip:!fs.existsSync(packet)},()=>{
 const {approach,distance}=publicApproaches();
 const statues=[
  {name:'Cervantes',centre:[-353.6486844,59.8253772],min:.65,max:1.06},
  {name:'north lion',centre:[455.289,121.197],min:.87,max:1.16},
  {name:'south lion',centre:[455.289,145.397],min:.87,max:1.16}
 ];
 for(const {name,centre,min,max} of statues){
  for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){
   const begin=[centre[0]+3*dx,centre[1]+3*dz];
   const {blocked}=approach([begin,centre]);
   assert(blocked?.body, name+' must stop a visitor at its stonework');
   const gap=distance(centre,blocked.point);
   assert(gap>=min&&gap<=max,name+' must stop within the footprint and visitor radius: '+gap);
  }
 }
});
