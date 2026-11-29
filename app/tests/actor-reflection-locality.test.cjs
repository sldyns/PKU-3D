'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),test=require('node:test');
const appRoot=process.env.PKU_APP_ROOT||path.resolve(__dirname,'..');
const file=name=>fs.readFileSync(path.join(appRoot,'src',name),'utf8');
const YY={M:{color:()=>[0,0,0],sphereVisible:(_,p)=>p[0]===0}};
vm.runInNewContext(file('pedestrians-v46.js'),{YY});
const actor=YY.Pedestrians46,identity=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
test('posed limbs on sloping paths keep rigid flags and a usable reflection bound',()=>{
 const mesh={data:new Float32Array(28),count:0,vertices:Float32Array.of(.5,.5,.5,0,0,0,0,0),ranges:[{start:0,count:1}]};
 const layer={meshes:new Map([['limb',mesh]]),mask:1,version:1,routes:[{}],
  engine:{activeWaterMask:{},reflectedActorVisible(vp,bounds){assert.ok(bounds?.every(Number.isFinite));return false;}}};
 const walker={root:{fx:0,fz:1},gx:.125,gz:-.25,plane:2};
 actor.Walkers.prototype.segment.call(layer,'limb',walker,{x:0,y:1,z:0},{x:0,y:2,z:0},.2,.2,[1,1,1]);
 assert.deepEqual(Array.from(mesh.data.subarray(20,28)),[47,0,0,0,.125,-.25,2,1]);
 assert.equal(actor.reflectedRoutes(layer,identity),0);
});
test('a travelling hidden walker clock advances while pose construction remains offscreen',()=>{
 const planes=()=>Array.from({length:6},()=>[0,0,0,0]);
 const w={routes:[{bound:[0,0,0],boundRadius:3},{bound:[20,0,0],boundRadius:3}],state:{people:true},mainPlanes:planes(),refPlanes:planes(),pending:.1,animate:true,
  people:[{ri:0},{ri:1}],progress:[2,5],mask:1,version:1,metrics:{poseBuilds:0},meshes:new Map(),distance:(_,t)=>t,pose(p,t){this.result=[p.ri,t];}};
 actor.Walkers.prototype.prepare.call(w,identity,identity,w.state);
 assert.deepEqual(w.progress,[2.1,5.1]);assert.deepEqual(w.result,[0,2.1]);assert.equal(w.mask,1);
 w.routes[1].bound[0]=0;w.pending=.1;actor.Walkers.prototype.prepare.call(w,identity,identity,w.state);
 assert.equal(w.result[0],1);assert.ok(Math.abs(w.result[1]-5.2)<1e-8);
});
test('reflection extents contain every transformed vertex and all ranges of an uploaded mesh',()=>{
 const mesh={vertices:Float32Array.from([-.5,.6,-.25,0,0,0,0,0,.5,-.25,.75,0,0,0,0,0]),data:new Float32Array(2*28),ranges:[{start:0,count:1},{start:1,count:1}]};
 for(let i=0;i<2;i++){mesh.data.set([.78,.04,.39,0,.06,2,.03,0,-.45,.02,.96,0,i*9,3,4,1],i*28);mesh.data[i*28+20]=47;}
 const bounds=[];const layer={engine:{activeWaterMask:{},reflectedActorVisible(vp,box){bounds.push(box);return box[0]<5;}},mask:3,version:1,routes:[{},{}],meshes:new Map([['hat',mesh]])};
 assert.equal(actor.reflectedRoutes(layer,identity),1);
 for(let i=0;i<2;i++)for(let v=0;v<mesh.vertices.length;v+=8)for(let k=0;k<3;k++){
  const c=i*28+k,value=mesh.data[c+12]+mesh.vertices[v]*mesh.data[c]+mesh.vertices[v+1]*mesh.data[c+4]+mesh.vertices[v+2]*mesh.data[c+8];assert.ok(Math.abs(value-bounds[i][k])<bounds[i][k+3]);
 }
 const original=layer.poseBounds;actor.reflectedRoutes(layer,identity);assert.equal(layer.poseBounds,original);
 mesh.data[12]=18;layer.version++;assert.equal(actor.reflectedRoutes(layer,identity),0);assert.notEqual(layer.poseBounds,original);
});
test('partial reflection preserves ordered original native instance slices',()=>{
 const records=[],draws=[],gl={TRIANGLES:0,UNSIGNED_SHORT:2,bindVertexArray(){},drawElementsInstanced(_,n,__,___,count){draws.push(count);}};
 const layer={engine:{gl},mask:31,meshes:new Map([['body',{count:8,indices:[0,1,2],ranges:[{start:0,count:1},{start:1,count:2},{start:3,count:0},{start:3,count:1},{start:4,count:4}]}]]),shadowVAO(m,i,start){records.push([i,start]);}};
 assert.equal(actor.drawBodies(layer,19),2);assert.deepEqual(records,[[0,0],[4,4]]);assert.deepEqual(draws,[3,4]);draws.length=0;records.length=0;
 assert.equal(actor.drawBodies(layer,31),1);assert.deepEqual(draws,[8]);assert.deepEqual(records,[]);
});
test('offscreen matches consume no simulation steps, then resume with only the current frame delta',()=>{
 const sandbox={YY};vm.runInNewContext(file('wusi-matches340.js'),sandbox);
 const blankPlanes=()=>Array.from({length:6},()=>[0,0,0,0]);
 const fields=Array.from({length:7},(_,i)=>({bound:[30+i,0,0],boundRadius:3,c:[30+i,0],y:0}));
 const played=Array(7).fill(0),games=fields.map((F,i)=>({F,people:[],update(dt){played[i]+=dt;}}));
 const layer={engine:{},state:{people:true},games,mainPlanes:blankPlanes(),refPlanes:blankPlanes(),mask:0,version:0,animate:true,metrics:{poseBuilds:0},meshes:new Map(),drawBall(){}};
 const run=()=>{layer.pending=.1;YY.WusiMatches340.Matches.prototype.prepare.call(layer,identity,identity,layer.state);};
 for(let i=0;i<40;i++)run();assert.deepEqual(played,Array(7).fill(0));assert.equal(layer.version,0);
 fields[2].bound[0]=0;fields[5].bound[0]=0;run();
 for(let i=0;i<7;i++)assert.ok(Math.abs(played[i]-([2,5].includes(i)?.1:0))<1e-12);
 fields[2].bound[0]=32;for(let i=0;i<10;i++)run();const left=played[2];fields[2].bound[0]=0;run();
 assert.ok(Math.abs(played[2]-left-.1)<1e-12);
});
test('unsupported animated actor records remain visible',()=>{
 const data=new Float32Array(28);data.set(identity);data[20]=47;data[22]=1;
 const mesh={data,vertices:new Float32Array(8),ranges:[{start:0,count:1}]};
 const layer={engine:{activeWaterMask:{},reflectedActorVisible(vp,box){return box===null;}},mask:1,version:1,routes:[{}],meshes:new Map([['actor',mesh]])};
 assert.equal(actor.reflectedRoutes(layer,identity),1);
});
