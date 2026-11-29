/* A captured reflection is reusable only while the entire scene and its
   reflected camera volume remain valid. All ordinary modes use the original
   mirror. The caller owns cached color/depth resources and records the actual
   producing camera after a complete draw. */
(function(G){
 'use strict';
 const Y=G.YY=G.YY||{};
 function eligible(engine,camera,state,visible){
  return engine.qualityPreset==='high'&&state.distantDetail===true&&visible.hasWater&&
   camera.eye[1]-engine.waterLevel>180&&!camera.offsetX&&!camera.offsetY&&
   (!camera.up||camera.up[0]===0&&camera.up[1]===1&&camera.up[2]===0)&&
   state.weather===0&&!state.selected&&!state.isolate&&!state.explode;
 }
 function sceneKey(engine,camera,state){
  return [...camera.target,camera.fov||.80,engine.waterLevel,state.hour,state.weather,state.season,
   state.vegetation,state.people,state.detailLOD,engine.daylightGrade,engine.bucketIndexGeneration,
   engine.aspect,engine.reflectTarget.w,engine.reflectTarget.h,engine.canvas.width,engine.canvas.height].join(',');
 }
 function distance(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);}
 function decide(store,key,now,eye,target,force,maxTravel){
  const live=store.live,previous=store.previous;
  store.previous=eye.slice();
  const moving=previous&&distance(previous,eye)>.0001;
  if(!live||live.target!==target||live.key!==key||force||now<live.when||!moving||
     now-live.when>.25||distance(eye,live.eye)>maxTravel)return false;
  return true;
 }
 function record(store,key,now,eye,vp,target){
  store.live={key,when:now,eye:eye.slice(),vp:new Float32Array(vp),target};
 }
 Y.ReflectionProbe={eligible,sceneKey,decide,record};
 if(typeof module!=='undefined')module.exports=Y.ReflectionProbe;
})(globalThis);
