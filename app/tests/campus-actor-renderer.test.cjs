// Validate the matrices sent to both GL passes against the actual weighted mesh.
// In particular, an elbow rotation must not let the water-coverage bound cut off
// a hand, and ankle corrections must move the lower-leg endpoint with the shoe.
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {test}=require('node:test');
const ctx=vm.createContext({YY:{},atob});
ctx.window=ctx;
for(const name of ['math','campus-actor-meshes','campus-actor-renderer']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,'../src',name+'.js'),'utf8'),ctx);
}
const Y=ctx.YY;
function setup(name){
 const mesh=Y.CampusActorMeshes.get(name),p={model:name,scale:.94,root:{x:52,y:3,z:-80,fx:.8,fz:.6},lean:0};
 const world=([x,y,z])=>({x:p.root.x+p.scale*(.6*x+.8*z),y:p.root.y+y*p.scale,z:p.root.z+p.scale*(-.8*x+.6*z)});
 for(const [joint,id,point] of [['hip',1,'from'],['knee',2,'from'],['foot',3,'from'],['sh',4,'from'],['el',5,'from'],['hand',5,'to']]){
  p[joint]=[0,5].map(side=>world(mesh.bind[side+id][point]));
 }
 return {p,mesh,renderer:Y.CampusActorRenderer.create({}),world};
}
function transform(rows,joint,point,axis){
 const i=joint*12+axis*4;
 return rows[i]*point[0]+rows[i+1]*point[1]+rows[i+2]*point[2]+rows[i+3];
}
for(const name of ['visitor','classmate','athlete','student']){
 test(name+' preserves bind targets and encloses weighted vertices after joint motion',()=>{
  const {p,mesh,renderer,world}=setup(name),slot=renderer.pose(p,0);
  for(let j=0;j<mesh.bind.length;j++){
   const bind=mesh.bind[j],expected=world(bind.from);
   for(let n=0;n<3;n++)assert.ok(Math.abs(transform(slot.rows,j,bind.from,n)-expected[['x','y','z'][n]])<.0001);
  }
  p.hand[1].y+=.58;p.hand[1].z+=.27;p.knee[0].z+=.12;
  p.foot[0].pitch=.25;p.lean=.17;
  const posed=renderer.pose(p,1);
  assert.equal(posed,slot);
  let error=0;
  for(let i=0;i<mesh.positions.length/3;i++){
   const point=mesh.positions.subarray(i*3,i*3+3);
   for(let n=0;n<3;n++){
    let value=0;
    for(let k=0;k<4;k++){const a=i*4+k;value+=mesh.weights[a]/255*transform(posed.rows,mesh.joints[a],point,n);}
    error=Math.max(error,Math.abs(value-posed.bounds[n])-posed.bounds[n+3]);
   }
  }
  assert.equal(error,0,'posed skin exceeds its reflection/camera box');
  p.ankleHeight=.093;renderer.pose(p,2);
  const ankle=mesh.bind[3].from,heelLift=(ankle[1]-mesh.bounds.min[1]-.093)*p.scale;
  for(const bone of [2,3])assert.ok(Math.abs(transform(slot.rows,bone,ankle,1)-p.foot[0].y-heelLift)<.00003);
  renderer.dispose();renderer.dispose();
 });
}
test('projected height selects three detail levels',()=>{
 const {p,renderer}=setup('visitor'),vp=Y.M.identity();vp[15]=1;assert.equal(renderer.tier(p,vp,300),0);
 vp[15]=7;assert.equal(renderer.tier(p,vp,300),1);
 vp[15]=35;assert.equal(renderer.tier(p,vp,300),2);
 renderer.dispose();
});
