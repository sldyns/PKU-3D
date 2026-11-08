const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function setup(){
 const c=vm.createContext({YY:{},matchMedia:()=>({matches:false})});for(const file of ['math.js','geometry.js','pedestrians-v46.js'])vm.runInContext(fs.readFileSync('app/src/'+file,'utf8'),c);
 const state={people:false,firstPerson:true,walkView:'third'},layer=new c.YY.Pedestrians46.Walkers({},null,state),walker={position:[12,40],ground:()=>3,yaw:.7,travel:0,moving:false};
 const vp=c.YY.M.identity();layer.setPlayer(walker);return {layer,walker,state,vp};
}
test('player remains visible without ambient people and uses finite metre-sized articulated meshes',()=>{
 const {layer,walker,state,vp}=setup();layer.prepare(vp,vp,state);assert(layer.active);assert.equal(layer.mask,8);assert(Math.abs(layer.player.root.x-walker.position[0])<1e-8);assert(Math.abs(layer.player.root.z-walker.position[1])<1e-8);assert.equal(layer.player.root.y,3.12);
 for(const mesh of layer.meshes.values()){assert(mesh.count>0);assert(mesh.count*28<=mesh.data.length);assert([...mesh.data.slice(0,mesh.count*28)].every(Number.isFinite));assert.equal(mesh.ranges[3].count,mesh.count);}
 assert(layer.metrics.triangles<10000);assert(layer.player.feet.every(f=>f.lift===0));
});
test('walking pose updates with ambient animation disabled and rests when movement ends',()=>{
 const {layer,walker,state,vp}=setup();layer.prepare(vp,vp,state);const start=layer.version;walker.moving=true;walker.travel=.5;walker.position[0]+=1;layer.setMotion(.1,false);layer.prepare(vp,vp,state);assert(layer.version>start);assert(Math.abs(layer.player.root.x-13)<1e-8);assert(layer.player.feet.some(f=>f.lift>0));
 walker.moving=false;layer.prepare(vp,vp,state);assert(layer.player.feet.every(f=>f.lift===0));const idle=layer.version;layer.prepare(vp,vp,state);assert.equal(layer.version,idle);
});
test('returning to first-person removes the player; switching back rebuilds it',()=>{
 const {layer,walker,state,vp}=setup();layer.prepare(vp,vp,state);state.walkView='first';layer.setPlayer(null);layer.prepare(vp,vp,state);assert(!layer.active);state.walkView='third';layer.setPlayer(walker);layer.prepare(vp,vp,state);assert(layer.active);assert.equal(layer.mask,8);
});
