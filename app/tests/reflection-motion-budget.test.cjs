'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const sourceHash='8bd9a5df8820d6bd8257f0c5198e320cca9dc6b4db9dc162b8ec874f0ad42059';
const payloadHash='531aefb9220bac5c09dd58ecff05c4a608e57e4e02ba0728c637cf0c72936df2';
function fixture({hash=payloadHash,source=sourceHash,people=false,longLimb=false,skinned=false}={}){
 const G={};for(const name of ['math','reflection-probe'])vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../src',name+'.js'),'utf8'),{globalThis:G,Float32Array,Math});
 const {M,ReflectionProbe:p}=G.YY,scene={sourceHash:source};p.registerScene(scene,hash);
 const target=[20,.01,-100],water=-.63,cap={w:950,h:660};
 const e={camera:{target,eye:[],fov:.8},aspect:1.44,state:{weather:0},qualityPreset:'high',bucketIndexGeneration:4,waterLevel:water,probeTarget:cap};
 const reflected=[20,-631.836,-100+297.472],focus=[20,2*water-.01,-100],projection=M.perspective(.8,1.44,8,6500),padded=projection.slice();padded[0]/=1.07;padded[5]/=1.07;
 if(people){class Walkers{}G.YY.Pedestrians46={Walkers};const actor=e.people=new Walkers();actor.active=true;actor.version=1;actor.mask=3;actor.routes=[{bound:[20,2,-170],boundRadius:5},{bound:[10000,2,10000],boundRadius:5}];
  const data=new Float32Array(56);for(let i=0;i<56;i+=28){data[i]=data[i+5]=data[i+10]=data[i+15]=1;data[i+20]=47;data[i+12]=-30;data[i+14]=-165;}
  const mesh={vertices:new Float32Array([longLimb?2:.7,.8,.7,0,0,0,0,0]),ranges:[{start:0,count:1},{start:1,count:1}],data,count:2};actor.meshes=new Map([['body',mesh]]);}
 if(skinned){
  const layer=e.people;layer.meshes.clear();
  layer.actorPoses=[0,1].map(ri=>({ri,model:'visitor',pack:true,tier:2,rows:new Float32Array([1,0,0,-30,0,1,0,1,0,0,1,-165])}));
  layer.actorRenderer={appearanceVersion:1,tier:p=>p.tier,pose:p=>({rows:p.rows,local:[{min:[-1,0,-.2],max:[1,2,.3]}]})};
 }
 const store={},capVP=M.multiply(padded,M.lookAt(reflected,focus,[0,-1,0]));
 function step(t,a,options={}){const eye=[20+297.472*Math.sin(a),reflected[1],-100+297.472*Math.cos(a)];e.camera.eye=[eye[0],2*water-eye[1],eye[2]];e.vp=M.multiply(projection,M.lookAt(e.camera.eye,target,[0,1,0]));return p.decide(store,options.key||'lake',t,eye,cap,!!options.force,12,e,'scene'in options?options.scene:scene,M.multiply(projection,M.lookAt(eye,focus,[0,-1,0])));}
 step(0,0);p.record(store,'lake',0,reflected,capVP,cap,e,scene);step(.05,.0075);step(.1,.015);
 return {step,store,p,e,scene};
}
test('the guarded interval requires the published full payload and its original scene generation',()=>{
 const a=fixture();assert.equal(a.step(.3,.024),false,'a delayed frame vetoes the extension');
 for(const [args,expected]of [[{},true],[{hash:'changed'},false],[{source:'changed'},false]]){const b=fixture(args);b.step(.2,.029);assert.equal(b.step(.28,.041),expected);}
 for(const change of [v=>v.e.bucketIndexGeneration++,v=>v.e.disposed=true,v=>v.e.state.weather=1,v=>v.e.state.distantDetail=true]){const b=fixture();b.step(.2,.029);change(b);assert.equal(b.step(.28,.041),false);}
 for(const params of [{scene:null},{scene:{sourceHash}},{key:'new target'},{force:true}]){const b=fixture();b.step(.2,.029);assert.equal(b.step(.28,.041,params),false);}
});
test('reversal, fast motion, a stop and long residence retain the original refresh policy',()=>{
 for(const [t,yaw]of [[.28,.015],[.28,.029],[.28,.065],[.62,.042]]){const b=fixture();b.step(.2,.029);assert.equal(b.step(t,yaw),false);}
});
test('reachable poses are compared over their true mesh extents and distant routes are omitted',()=>{
 for(const [axis,delta,expected]of [[12,.05,true],[12,8,false],[0,8,false],[40,90,true]]){const b=fixture({people:true});b.step(.2,.029);const m=b.e.people.meshes.get('body');
  assert.equal(b.store.live.actors.meshes.get(m).blocks.filter(Boolean).length,1);
  m.data[axis]+=delta;b.e.people.version++;assert.equal(b.step(.28,.041),expected);}
 const b=fixture({people:true});b.step(.2,.029);b.e.people.mask|=4;assert.equal(b.step(.28,.041),false);
});

test('screen-space pose bounds use the real walker depth and retain fast shoreline motion',()=>{
 const attempt=(axis,delta)=>{const b=fixture({people:true});b.step(.2,.029);const mesh=b.e.people.meshes.get('body');mesh.data[axis]+=delta;b.e.people.version++;return b.step(.28,.041);};
 assert.equal(attempt(12,.85),true);
 assert.equal(attempt(12,3),false);
 assert.equal(attempt(0,5),false);
 assert.equal(attempt(13,NaN),false);
 const turn=fixture({people:true,longLimb:true});turn.step(.2,.029);const mesh=turn.e.people.meshes.get('body');
 mesh.data[0]=0;mesh.data[2]=-1;mesh.data[8]=1;mesh.data[10]=0;turn.e.people.version++;
 assert.equal(turn.step(.28,.041),false,'fixed foot with a quarter-turn limb');
});

test('skinned shoreline actors invalidate on joint motion, mesh detail or texture changes',()=>{
 const run=update=>{
  const f=fixture({people:true,skinned:true});
  f.step(.2,.029);update(f.e.people);return f.step(.28,.041);
 };
 assert.equal(run(l=>{l.actorPoses[0].rows[3]+=.01;l.version++;}),true);
 assert.equal(run(l=>{l.actorPoses[1].rows[3]+=90;l.version++;}),true);
 assert.equal(run(l=>{l.actorPoses[0].rows[1]+=5;l.version++;}),false);
 assert.equal(run(l=>{l.actorPoses[0].tier=1;}),false);
 assert.equal(run(l=>{l.actorRenderer.appearanceVersion++;}),false);
 assert.equal(run(l=>{l.actorPoses[0].pack=false;}),false);
});
