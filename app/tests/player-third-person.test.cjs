const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
function setup(native=false){
 const c=vm.createContext({YY:{},atob,matchMedia:()=>({matches:false})});c.window=c;
 const files=['math.js','geometry.js','campus-actor-walk.js','pedestrians-v46.js'];
 if(native)files.push('campus-actor-meshes.js','campus-actor-renderer.js','campus-terrain.js');
 for(const file of files)vm.runInContext(fs.readFileSync('app/src/'+file,'utf8'),c);
 if(native)c.YY.CampusTerrain.configure(JSON.parse(fs.readFileSync('app/data/campus-relief.json')));

 const state={people:false,firstPerson:true,walkView:'third'},layer=new c.YY.Pedestrians46.Walkers({},null,state),walker={position:[12,40],ground:()=>3,yaw:.7,travel:0,moving:false};
 const vp=c.YY.M.identity();layer.setPlayer(walker);return {layer,walker,state,vp,Y:c.YY};
}
test('player remains visible without ambient people and exposes metre-sized skinning targets',()=>{
 const {layer,walker,state,vp,Y}=setup(true);layer.prepare(vp,vp,state);assert(layer.active);assert.equal(layer.mask,8);assert(Math.abs(layer.player.root.x-walker.position[0])<1e-8);assert(Math.abs(layer.player.root.z-walker.position[1])<1e-8);assert.equal(layer.player.root.y,3.12);
 const player=layer.player;assert.equal(layer.actorPoses[7],player);assert.equal(player.model,'student');assert(player.pack);
 const {mesh}=layer.actorRenderer.pose(player,layer.version);assert.equal(mesh,Y.CampusActorMeshes.get('student'));assert(mesh.indices[0].length>mesh.packStart[0]);
 for(const key of ['hip','knee','foot','sh','el','hand'])for(const joint of player[key])
  assert([joint.x,joint.y,joint.z].every(Number.isFinite),key);
 assert(player.sh[0].y-player.foot[0].y>1.20&&player.sh[0].y-player.foot[0].y<1.40);
 assert(player.foot.every(f=>f.lift===0&&f.stance));

});
test('walking pose updates with ambient animation disabled and rests when movement ends',()=>{
 const {layer,walker,state,vp}=setup();layer.prepare(vp,vp,state);const start=layer.version;walker.moving=true;walker.travel=.5;walker.position[0]+=1;layer.setMotion(.1,false);layer.prepare(vp,vp,state);assert(layer.version>start);assert(Math.abs(layer.player.root.x-13)<1e-8);assert(layer.player.feet.some(f=>f.lift>0));
 walker.moving=false;layer.prepare(vp,vp,state);assert(layer.player.feet.every(f=>f.lift===0));const idle=layer.version;layer.prepare(vp,vp,state);assert.equal(layer.version,idle);
});
test('returning to first-person removes the player; switching back rebuilds it',()=>{
 const {layer,walker,state,vp}=setup();layer.prepare(vp,vp,state);state.walkView='first';layer.setPlayer(null);layer.prepare(vp,vp,state);assert(!layer.active);state.walkView='third';layer.setPlayer(walker);layer.prepare(vp,vp,state);assert(layer.active);assert.equal(layer.mask,8);
});

test('third-person sidesteps face the travelled path and hold that direction at rest',()=>{
 const {layer,walker,state,vp}=setup();layer.prepare(vp,vp,state);
 walker.position[0]+=.1;walker.travel+=.1;walker.moving=true;
 layer.prepare(vp,vp,state);assert(Math.abs(layer.player.root.fx-1)<1e-10);
 walker.moving=false;layer.prepare(vp,vp,state);
 assert(Math.abs(layer.player.root.fx-1)<1e-10);assert(layer.player.foot.every(f=>f.stance));
});
test('all three paths keep anatomical limb lengths through both ends of each route',()=>{
 const {layer}=setup();
 const length=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
 assert.equal(layer.people.length,7);assert.equal(layer.people.filter(p=>p.pack).length,0);
 assert.deepEqual(Array.from(layer.people,p=>p.model),['visitor','classmate','visitor','classmate','visitor','classmate','visitor']);
 for(const p of layer.people){
  const r=layer.routes[p.ri];
  const lengths=p.model==='classmate'?[.426,.400,.253,.240]:[.399,.397,.286,.271];
  for(let step=0;step<240;step++){
   layer.pose(p,r.perimeter*step/240);
   for(let i=0;i<2;i++){
    const links=[[p.hip[i],p.knee[i]],[p.knee[i],p.foot[i]],[p.sh[i],p.el[i]],[p.el[i],p.hand[i]]];
    links.forEach(([a,b],j)=>assert(Math.abs(length(a,b)/p.scale-lengths[j])<(j<2?.000001:.003),[p.model,j,length(a,b)/p.scale]));
    assert(Math.abs(Math.hypot(p.foot[i].fx,p.foot[i].fz)-1)<1e-10);
   }
  }
 }
});
test('main, reflection and projected-shadow passes receive the same prepared actor identities and pose generation',()=>{
 const {layer,state,vp}=setup(),draws=[];layer.prepare(vp,vp,state);
 layer.actorRenderer={draw(vp,eye,pass,actors,mask,version){
  draws.push({pass,actors,mask,version});
  return {calls:1,triangles:7440,instances:1,uploads:0,uploadedBytes:0,shadowCalls:pass===0?1:0};
 }};
 layer.draw(vp,[0,1,0],3);layer.draw(vp,[0,1,0],0);
 assert.deepEqual(draws.map(q=>q.pass),[3,0]);
 assert(draws.every(q=>q.actors===layer.actorPoses&&q.mask===8&&q.version===layer.version));
 assert.equal(layer.metrics.shadowCalls,1);
});

test('original skinned shoe vertices meet the mapped path during heel strike, midstance, toe-off and turns',()=>{
 const {layer}=setup(true);
 for(const p of layer.people){
  const route=layer.routes[p.ri];
  layer.pose(p,0);
  const {mesh}=layer.actorRenderer.pose(p,0),soles=[[],[]];
  for(let i=0;i<mesh.positions.length;i+=3){
   const x=mesh.positions[i],y=mesh.positions[i+1],z=mesh.positions[i+2],side=x<0?0:1;
   if(y>.055)continue;
   // The original outsole weights belong entirely to one foot. Check that
   // assumption before using its skinning matrix to measure actual contact.
   const bone=side*5+3;
   let weight=0;
   for(let j=0;j<4;j++)if(mesh.joints[i/3*4+j]===bone)weight+=mesh.weights[i/3*4+j];
   assert.equal(weight,255);
   soles[side].push([x,y,z]);
  }
  assert(soles.every(points=>points.length>50));
  for(let step=1;step<=120;step++){
   layer.pose(p,route.length-1.12+step*1.12/50);
   const {rows}=layer.actorRenderer.pose(p,step);
   for(let side=0;side<2;side++){
    if(!p.foot[side].stance)continue;
    const i=(side*5+3)*12;
    let contact=Infinity;
    for(const [x,y,z] of soles[side]){
     const wx=rows[i]*x+rows[i+1]*y+rows[i+2]*z+rows[i+3];
     const wy=rows[i+4]*x+rows[i+5]*y+rows[i+6]*z+rows[i+7];
     const wz=rows[i+8]*x+rows[i+9]*y+rows[i+10]*z+rows[i+11];
     contact=Math.min(contact,wy-route.floor(wx,wz));
    }
    assert(Math.abs(contact)<.002, p.model+' sole clearance '+contact);
   }
  }
 }
});

test('fast third-person travel lengthens the stride and adds an airborne running phase',()=>{
 const {layer,walker,state,vp}=setup();layer.prepare(vp,vp,state);
 const dt=1/60;walker.moving=true;
 let airborne=false;
 for(let i=0;i<90;i++){
  walker.position[0]+=8.4*dt;walker.travel+=8.4*dt;
  layer.setMotion(dt,true);layer.prepare(vp,vp,state);
  if(i>45&&layer.player.foot.every(f=>!f.stance&&f.lift>0))airborne=true;
 }
 assert(airborne);assert(layer.player.stride>3);assert(layer.player.run>.99);
 assert(Number.isFinite(layer.player.lean));assert(Math.abs(layer.player.root.fx-1)<1e-10);
});

test('shared Walk samples drive the same numbered NPC at the same travelled distance',()=>{
 const {layer,Y}=setup(),expected=[
  [[.62,.76,.85],[.20,.24,.28]],[[.50,.18,.10],[.09,.12,.16]],[[.26,.43,.32],[.37,.31,.22]],
  [[.77,.65,.47],[.08,.16,.23]],[[.42,.55,.69],[.18,.19,.23]],[[.40,.17,.24],[.22,.25,.22]],[[.65,.52,.32],[.10,.16,.22]]
 ];
 for(const p of layer.people){
  assert.deepEqual(Array.from(p.colors.slice(0,2),c=>Array.from(c)),expected[p.id]);
  const clip=Y.CampusActorWalk.get(p.model);assert.equal(clip.frames,36);
  assert(Math.abs(clip.stride-(p.model==='visitor'?1.2502633198:1.4395981845))<1e-8);
  for(let f=0;f<36;f++){
   layer.pose(p,clip.stride*(2+f/36));const q=p.root;
   for(let i=0;i<2;i++){
    const j=f*42+i*21+9,sh=p.sh[i],hand=p.hand[i],dx=hand.x-sh.x,dz=hand.z-sh.z;
    const arm=[(q.fz*dx-q.fx*dz)/p.scale,(hand.y-sh.y)/p.scale,(q.fx*dx+q.fz*dz)/p.scale];
    arm.forEach((v,k)=>assert(Math.abs(v-(clip.samples[j+6+k]-clip.samples[j+k]))<1e-6));
   }
  }
 }
});
