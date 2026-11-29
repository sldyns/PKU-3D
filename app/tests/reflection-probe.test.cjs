'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),P=require('../src/reflection-probe.js');
const e={qualityPreset:'high',waterLevel:-.63,daylightGrade:1,bucketIndexGeneration:7,aspect:1.44,reflectTarget:{w:896,h:624},canvas:{width:1440,height:1000}};
const c={eye:[20,600,80],target:[20,0,-100],fov:.8},s={distantDetail:true,weather:0,hour:10.5,season:1,people:true,vegetation:true,selected:0,detailLOD:true},v={hasWater:true};
test('only high, clear, unselected aerial views qualify',()=>{
 assert(P.eligible(e,c,s,v));assert(P.eligible(e,c,{...s,distantDetail:false},v));
 for(const delta of [{weather:1},{weather:2},{weather:3},{selected:133},{isolate:1},{explode:1}])assert(!P.eligible(e,c,{...s,...delta},v));
 for(const dc of [{eye:[0,2,15]},{offsetX:.1},{offsetY:-.03},{up:[0,0,1]}])assert(!P.eligible(e,{...c,...dc},s,v));
 assert(!P.eligible({...e,qualityPreset:'medium'},c,s,v));assert(!P.eligible(e,c,s,{hasWater:false}));
});
test('motion reuse never erases refresh for age, stop, time reversal, teleport, scene or target replacement',()=>{
 const st={},eye=[0,600,0],vp=new Float32Array(16),key=P.sceneKey(e,c,s),t=e.reflectTarget;
 assert(!P.decide(st,key,1,eye,t,false,6));P.record(st,key,1,eye,vp,t);
 eye[0]=2;vp[0]=9;assert.equal(st.live.eye[0],0);assert.equal(st.live.vp[0],0);
 assert(P.decide(st,key,1.08,eye,t,false,6));assert(!P.decide(st,key,1.12,eye,t,false,6));
 for(const [time,x,which,force] of [[1.3,3,t,false],[.9,2,t,false],[1.2,124,t,false],[1.1,3,{},false],[1.17,2,t,true]])
  assert(!P.decide(st,key,time,[x,600,0],which,force,6));
 for(const ds of [{distantDetail:false},{hour:11},{season:3},{people:false},{vegetation:false},{detailLOD:false}])assert.notEqual(P.sceneKey(e,c,{...s,...ds}),key);
 for(const de of [{bucketIndexGeneration:8},{daylightGrade:.5},{canvas:{width:390,height:844}},{reflectTarget:{w:450,h:350}}])assert.notEqual(P.sceneKey({...e,...de},c,s),key);
});
