'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..'),read=file=>fs.readFileSync(path.join(app,file),'utf8');
const env=vm.createContext({YY:{},Float32Array,atob,performance});
for(const name of ['data','math','geometry','models','footprints','architecture-adapter','architecture-v30','landscape-v42','campus-terrain','walk-network']){
 vm.runInContext(read('src/'+name+'.js'),env,{filename:name});
}
const visitor=read('src/app-v29.js');
vm.runInContext(visitor.slice(0,visitor.indexOf('/* Time-based orbit transitions')),env);
const Y=env.YY,T=Y.CampusTerrain,packet='assets/runtime-v46/scene/relief-walkways.json';
T.configure(JSON.parse(read('data/campus-relief.json')));
const feature=Y.CAMPUS.features.find(f=>f.properties.pickId===374);
const frame=[-49.02053175,-473.277144],rotation=.13877714828431534,c=Math.cos(rotation),s=Math.sin(rotation);
function porch(side,depth){
 const x=side-.2115498579095363;
 return [frame[0]+x*c+depth*s,frame[1]-x*s+depth*c];
}
const graph={nodes:[{},{}],edges:[{a:0,b:1,points:[porch(-4,8),porch(4,8)],w:2}]};
function walkTo(w,target){
 const [x,z]=w.position,dx=target[0]-x,dz=target[1]-z,d=Math.hypot(dx,dz),n=Math.ceil(d/.024);
 w.yaw=Math.atan2(dx,-dz);
 const feet=[];
 for(let i=0;i<n;i++){w.move(1,0,d/n/2.1);const p=w.position;feet.push(w.supportHeight());assert(w.allowed(p));}
 return feet;
}
test('the Langrun south range porch admits all three rendered treads, stopping at its interior and side walls',{skip:!fs.existsSync(path.join(app,packet))},()=>{
 T.registerDecks(JSON.parse(read(packet)));assert(T.hasCourt(374),'the baked stairs are present');
 const w=Y.WalkNetwork.createWalker(Y.CAMPUS,{network:graph});
 const field=porch(0,8),top=porch(0,4.105),wall=porch(0,3.3),stairs=[.46903284,.64806566,.82709855];
 assert(Y.Footprints.inside(top,feature.geometry),'the old footprint overlaps the entrance');
 assert(w.enterNearby(field));const up=walkTo(w,top);
 assert(Math.hypot(w.position[0]-top[0],w.position[1]-top[1])<.001);
 for(const [i,d] of [4.64,4.29,4.105].entries()){
  assert(Math.abs(T.courtFloor(374,...porch(0,d))-stairs[i])<.0001);
  assert(up.some(y=>Math.abs(y-stairs[i])<.0001));
 }
 walkTo(w,wall);assert(Math.hypot(w.position[0]-wall[0],w.position[1]-wall[1])>.74);
 for(const side of [-2.1,2.1])assert(!w.allowed(porch(side,4.05)));
 const down=walkTo(w,field);
 for(const y of stairs)assert(down.some(h=>Math.abs(h-y)<.0001));
 assert(Math.hypot(w.position[0]-field[0],w.position[1]-field[1])<.001);
});
test('an older walking packet keeps the solid geographic envelope',()=>{
 T.registerDecks([]);const w=Y.WalkNetwork.createWalker(Y.CAMPUS,{network:graph});
 assert(!T.hasCourt(374));assert(!w.allowed(porch(0,4.105)));assert(w.allowed(porch(0,8)));
});
test('Wanzhong visitors reach the ground-floor gallery from the west, with timber columns and closed doors stopping the body',{skip:!fs.existsSync(path.join(app,packet))},()=>{
 T.registerDecks(JSON.parse(read(packet)));assert(T.hasCourt(345));
 // Outer tread centre and the axis through the three published lower treads.
 const outer=[28.649925,-559.746094],inner=[29.285480,-559.821411],length=Math.hypot(inner[0]-outer[0],inner[1]-outer[1]);
 const ux=(inner[0]-outer[0])/length,uz=(inner[1]-outer[1])/length;
 const point=(side,d)=>[outer[0]+ux*d-uz*side,outer[1]+uz*d+ux*side];
 const make=()=>Y.WalkNetwork.createWalker(Y.CAMPUS,{network:{nodes:[{},{}],edges:[{a:0,b:1,points:[point(-5,-5),point(5,-5)],w:2}]}});
 const stairs=[.41,.58,.75,.92],landing=point(0,1.98);
 for(const [j,d] of [0,.32,.64,1.98].entries())assert(Math.abs(T.courtFloor(345,...point(0,d))-stairs[j])<.0001);
 assert.equal(T.courtFloor(345,...point(4,.32)),null,'the narrow stone flight leaves the adjacent courtyard open');
 assert.equal(T.courtFloor(345,...point(0,4)),null,'the interior is outside the gallery');
 for(const offset of [-2.6,0,2.6]){
  const w=make(),from=point(offset,-5);assert(w.enterNearby(from));
  const up=walkTo(w,landing);assert(Math.hypot(w.position[0]-landing[0],w.position[1]-landing[1])<.001);
  const door=point(0,3.45);walkTo(w,door);assert(Math.hypot(w.position[0]-door[0],w.position[1]-door[1])>1.1);
  const down=walkTo(w,from);
  for(const track of [up,down])for(const y of stairs)assert(track.some(h=>Math.abs(h-y)<.0001));
  assert(Math.hypot(w.position[0]-from[0],w.position[1]-from[1])<.001);
 }
 for(const side of [-1,1]){
  const w=make();assert(w.enterNearby(point(0,-5)));walkTo(w,point(0,1.42));
  const behindColumn=point(side*2.6,1.42);walkTo(w,behindColumn);
  const gap=Math.hypot(w.position[0]-behindColumn[0],w.position[1]-behindColumn[1]);
  assert(gap>1&&gap<1.3,'a real front column blocks crossing the gallery');
 }
});
