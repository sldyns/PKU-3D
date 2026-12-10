/* A captured reflection is reusable only while the entire scene and its
   reflected camera volume remain valid. All other views use the original
   mirror. The caller owns cached color/depth resources and records the actual
   producing camera after a complete draw. */
(function(G){
 'use strict';
 const Y=G.YY=G.YY||{};
 function eligible(engine,camera,state,visible){
  return engine.qualityPreset==='high'&&visible.hasWater&&
   camera.eye[1]-engine.waterLevel>180&&!camera.offsetX&&!camera.offsetY&&
   (!camera.up||camera.up[0]===0&&camera.up[1]===1&&camera.up[2]===0)&&
   state.weather===0&&!state.selected&&!state.isolate&&!state.explode;
 }
 function sceneKey(engine,camera,state){
  return [...camera.target,camera.fov||.80,engine.waterLevel,state.hour,state.weather,state.season,
   state.vegetation,state.vegetationDensity||'full',state.treeSway!==false,state.people,state.detailLOD,state.distantDetail===true,engine.daylightGrade,engine.bucketIndexGeneration,
   engine.aspect,engine.reflectTarget.w,engine.reflectTarget.h,engine.canvas.width,engine.canvas.height].join(',');
 }
 function distance(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);}
 // The release builder already hashes the complete scene descriptor, including every
 // mesh, LOD, instance layout and chunk digest. Bind the original published object.
 const expectedPayload='531aefb9220bac5c09dd58ecff05c4a608e57e4e02ba0728c637cf0c72936df2';
 const expectedScene='8bd9a5df8820d6bd8257f0c5198e320cca9dc6b4db9dc162b8ec874f0ad42059';
 const qualified=new WeakSet(),actorExtents=new WeakMap();
 function registerScene(scene,payloadHash){
  if(scene&&/^[0-9a-f]{64}$/.test(scene.sourceHash)&&(/^[0-9a-f]{64}$/.test(payloadHash)||scene===Y.SCENE_PACKAGE46))qualified.add(scene);
 }
 // Water boxes and maximum reachable foreground height in world metres. The
 // height survey uses the complete certified native mesh and all of its LODs.
 const shores=[[-92.0,-0.63,-197.9,-71.82,-0.62,-191.0,27],[-168.66,0.5,-631.56,114.95,0.5,-433.6,32],[-437.22,-0.56,-183.11,-414.96,-0.55,-105.46,28],[-468.74,0.5,-420.56,-388.02,0.5,-312.83,30],[-297.36,-0.45,-406.71,-253.41,-0.44,-338.82,30],[-329.68,-0.86,-346.09,-310.95,-0.85,-331.43,30],[-446.58,0.0,-246.06,-404.7,0.0,-196.88,28],[-428.12,-0.45,52.47,-383.58,-0.44,100.27,27],[-260.78,-0.63,-260.84,111.34,-0.62,-2.34,43],[-188.27,-0.45,-445.3,-61.02,-0.44,-338.89,30],[-438.59,-0.45,-30.06,-340.33,-0.44,70.56,28],[-443.58,-0.56,-105.87,-415.58,-0.55,-66.27,28],[302.1,-2.38,-528.25,322.7,-1.8,-475.65,34],[12.13,-0.45,-412.42,96.84,-0.44,-333.71,32],[-250.79,0.5,-420.97,-221.04,0.5,-305.41,30],[-652.93,-0.12,-287.16,-516.01,-0.11,-174.96,28],[-445.07,-0.56,-66.5,-439.77,-0.55,-42.09,27],[-439.43,-0.45,-39.16,-435.03,-0.44,-29.8,27],[74.48,5.91,406.79,82.87,5.92,415.2,41]].map(([x,y,z,X,Y,Z,top])=>({
  center:[(x+X)/2,(y+Y)/2,(z+Z)/2],radius:[(X-x)/2+1,(Y-y)/2+.1,(Z-z)/2+1],low:y,top
 }));
 function clip(m,j,c){return m[j]*c[0]+m[4+j]*c[1]+m[8+j]*c[2]+m[12+j];}
 function extent(m,j,r){return Math.abs(m[j])*r[0]+Math.abs(m[4+j])*r[1]+Math.abs(m[8+j])*r[2];}
 function waterRoutes(layer){
  if(!Array.isArray(layer.routes)||layer.routes.length>29||layer.mask<0||layer.mask>>layer.routes.length)return -1;
  let mask=0;
  for(let k=0;k<layer.routes.length;k++){
   if(!(layer.mask&(1<<k)))continue;
   const {bound:p,boundRadius:r}=layer.routes[k];
   if(!p||p.length!==3||!p.every(Number.isFinite)||!Number.isFinite(r)||r<0)return -1;
   // Use the native swept route sphere, the whole legal cone, and the padded
   // water sampling margin. This excludes remote walkers before any pose copy.
   if(shores.some(w=>{
    const x=Math.max(0,Math.abs(p[0]-w.center[0])-w.radius[0]),z=Math.max(0,Math.abs(p[2]-w.center[2])-w.radius[2]);
    return Math.hypot(x,z)<=r+100+1.75*Math.max(0,p[1]+r-w.low);
   }))mask|=1<<k;
  }
  return mask;
 }
 // The vertex shader blends affine joint transforms with nonnegative weights
 // that sum to one. Bounding each influenced rest vertex's displacement for
 // every joint also bounds the displacement of its blended world position.
 function skinMotionWithin(before,after,boxes,limit){
  if(before.length!==after.length||after.length!==boxes.length*12)return false;
  for(let joint=0;joint<boxes.length;joint++){
   const box=boxes[joint];if(!box)continue;
   let squared=0;
   for(let axis=0;axis<3;axis++){
    const row=12*joint+4*axis;
    let low=after[row+3]-before[row+3],high=low;
    for(let col=0;col<3;col++){
     const diff=after[row+col]-before[row+col];
     const a=diff*box.min[col],b=diff*box.max[col];
     low+=Math.min(a,b);high+=Math.max(a,b);
    }
    squared+=Math.max(low*low,high*high);
   }
   if(!(squared<=limit*limit))return false;
  }
  return true;
 }
 function captureSkins(layer,mask,vp,height,previous){
  if(!layer.actorPoses)return null;
  const renderer=layer.actorRenderer;
  if(!renderer)return null;
  const current=previous?.renderer===renderer?previous:{renderer,poses:new Map()};
  current.appearance=renderer.appearanceVersion;
  const poses=current.poses;
  for(const p of poses.keys())if(!(mask&(1<<p.ri))||!layer.actorPoses.includes(p))poses.delete(p);
  for(const p of layer.actorPoses){
   if(!(mask&(1<<p.ri)))continue;
   const pose=renderer.pose(p,layer.version);
   let ref=poses.get(p);
   if(!ref||ref.rows.length!==pose.rows.length){ref={rows:new Float32Array(pose.rows.length)};poses.set(p,ref);}
   ref.model=p.model;ref.pack=p.pack;ref.tier=renderer.tier(p,vp,height);ref.rows.set(pose.rows);
  }
  return current;
 }
 function skinsStable(layer,mask,prior,vp,height,limit){
  if(!layer.actorPoses)return !prior;
  const renderer=layer.actorRenderer;
  if(!prior||renderer!==prior.renderer||renderer.appearanceVersion!==prior.appearance)return false;
  let count=0;
  for(const p of layer.actorPoses){
   if(!(mask&(1<<p.ri)))continue;
   const ref=prior.poses.get(p);
   if(!ref||p.model!==ref.model||p.pack!==ref.pack||renderer.tier(p,vp,height)!==ref.tier)return false;
   const pose=renderer.pose(p,layer.version);
   if(!skinMotionWithin(ref.rows,pose.rows,pose.local,limit))return false;
   count++;
  }
  return count===prior.poses.size;
 }
 function actorsAtCapture(engine,existing,vp){
  const layer=engine.people;
  if(!layer?.active)return {layer,active:false};
  if(!(Y.Pedestrians46?.Walkers&&layer instanceof Y.Pedestrians46.Walkers)||layer.disposed||!Number.isInteger(layer.version)||!layer.meshes)return null;
  const mask=waterRoutes(layer);if(mask<0)return null;
  const current=existing?.layer===layer&&existing.meshes?existing:{layer,meshes:new Map()};
  current.active=true;current.mask=mask;current.version=layer.version;
  current.skins=mask?captureSkins(layer,mask,vp,engine.probeTarget.h,current.skins):null;
  if(!mask)return current;
  for(const mesh of layer.meshes.values()){
   if(!Number.isInteger(mesh.count)||mesh.count<0||!mesh.data||mesh.count*28>mesh.data.length||!mesh.ranges)return null;
   let local=actorExtents.get(mesh);
   if(!local){local=[0,0,0];for(let i=0;i<mesh.vertices.length;i+=8)for(let j=0;j<3;j++)local[j]=Math.max(local[j],Math.abs(mesh.vertices[i+j]));actorExtents.set(mesh,local);}
   let row=current.meshes.get(mesh);if(!row){row={local,blocks:[]};current.meshes.set(mesh,row);}
   for(let k=0;k<layer.routes.length;k++){if(!(mask&(1<<k)))continue;
    const range=mesh.ranges[k];if(!range||!Number.isInteger(range.start)||!Number.isInteger(range.count)||range.start<0||range.count<0||range.start+range.count>mesh.count)return null;
    const length=range.count*28;let block=row.blocks[k];if(!block||block.length!==length)block=row.blocks[k]=new Float32Array(length);
    block.set(mesh.data.subarray(range.start*28,(range.start+range.count)*28));
   }
  }
  return current;
 }
 // If the fast world-space bound is inconclusive, bound the actual displacement
 // in pixels for every point of this body's local box under the two pose matrices.
 // Z is the body's own depth in that reflected camera, including its extremities.
 function posePixels(vp,width,height,a,ai,b,bi,r){
  const delta=[0,0,0],oldClip=[0,0,0],oldExtent=[0,0,0],newExtent=[0,0,0],newClip=[0,0,0];
  for(let k=0;k<3;k++){
   const j=k===2?3:k;
   for(let col=0;col<4;col++){
    const p=ai+4*col,q=bi+4*col;
    const before=vp[j]*a[p]+vp[4+j]*a[p+1]+vp[8+j]*a[p+2]+(col===3?vp[12+j]:0);
    const after=vp[j]*b[q]+vp[4+j]*b[q+1]+vp[8+j]*b[q+2]+(col===3?vp[12+j]:0);
    const scale=col===3?1:r[col];delta[k]+=Math.abs(after-before)*scale;
    if(col===3){oldClip[k]=before;newClip[k]=after;}else{oldExtent[k]+=Math.abs(before)*scale;newExtent[k]+=Math.abs(after)*scale;}
   }
  }
  const oldW=oldClip[2]-oldExtent[2],newW=newClip[2]-newExtent[2];if(!(oldW>0&&newW>0))return Infinity;
  const dx=(delta[0]+(Math.abs(oldClip[0])+oldExtent[0])/oldW*delta[2])*width*.5/newW;
  const dy=(delta[1]+(Math.abs(oldClip[1])+oldExtent[1])/oldW*delta[2])*height*.5/newW;
  return Math.hypot(dx,dy);
 }
 function actorsStable(engine,capture,maxMotion,capVP,liveVP){
  const layer=engine.people;
  if(!capture||capture.layer!==layer||!!layer?.active!==capture.active)return false;
  if(!capture.active)return true;
  const mask=waterRoutes(layer);
  if(layer.disposed||mask<0||mask!==capture.mask)return false;
  if(!mask)return true;
  if(!skinsStable(layer,mask,capture.skins,liveVP,engine.probeTarget.h,maxMotion))return false;
  if(layer.meshes.size!==capture.meshes.size)return false;
  if(layer.version===capture.version)return true;
  for(const mesh of layer.meshes.values()){
   const prior=capture.meshes.get(mesh);if(!prior)return false;
   const b=mesh.data,r=prior.local;
   for(let k=0;k<layer.routes.length;k++){if(!(mask&(1<<k)))continue;
    const range=mesh.ranges[k],a=prior.blocks[k];
    if(!range||!a||range.count*28!==a.length||range.start<0||range.start+range.count>mesh.count)return false;
    for(let i=0,base=range.start*28;i<a.length;i+=28){
     if(b[base+i+20]!==47||b[base+i+22]!==0||a[i+20]!==b[base+i+20]||a[i+22]!==b[base+i+22])return false;
     let distance2=0;for(let j=0;j<3;j++){
      const at=i+j,now=base+at,delta=Math.abs(a[at+12]-b[now+12])+r[0]*Math.abs(a[at]-b[now])+r[1]*Math.abs(a[at+4]-b[now+4])+r[2]*Math.abs(a[at+8]-b[now+8]);
      distance2+=delta*delta;
     }
     if(!(distance2<=maxMotion*maxMotion)){
      const t=engine.probeTarget;
      if(!liveVP||!(posePixels(capVP,t.w,t.h,a,i,b,base+i,r)<=1.65&&posePixels(liveVP,t.w,t.h,a,i,b,base+i,r)<=1.65))return false;
     }
    }
   }
  }
  return true;
 }
 function extended(e,live,eye,step,dt,age,liveVP){
  const cam=e.camera,target=e.probeTarget,focus=cam.target;
  const arm=Math.hypot(eye[0]-focus[0],eye[1]-(2*e.waterLevel-focus[1]),eye[2]-focus[2]),radius=Math.hypot(eye[0]-focus[0],eye[2]-focus[2]);
  const oldArm=Math.hypot(live.eye[0]-focus[0],live.eye[1]-(2*e.waterLevel-focus[1]),live.eye[2]-focus[2]);
  const sy=Math.tan((cam.fov||.8)/2)*1.08,sx=sy*e.aspect,v=Math.abs((eye[1]-(2*e.waterLevel-focus[1]))/arm),low=v-sy*Math.sqrt(Math.max(0,1-v*v));
  if(!target||!(age>0&&age<=.5&&distance(eye,live.eye)<=24&&cam.eye[1]-e.waterLevel>560&&arm>600&&arm<850&&low>0&&Math.sqrt(Math.max(0,1+sx*sx+sy*sy-low*low))/low<1.75&&dt>0&&dt<.125&&step/dt<radius*.205&&Math.abs(eye[1]-live.eye[1])<.75&&Math.abs(arm-oldArm)<1))return false;
  const cap=live.vp,screen=e.vp,ox=clip(cap,0,eye),oy=clip(cap,1,eye),ow=clip(cap,3,eye);
  let visible=false,nearest=Infinity;
  for(const w of shores){
   const c=w.center,r=w.radius,cw=clip(screen,3,c)+extent(screen,3,r);
   if(cw<=0||Math.abs(clip(screen,0,c))-extent(screen,0,r)>cw||Math.abs(clip(screen,1,c))-extent(screen,1,r)>cw)continue;
   visible=true;const zw=clip(cap,3,c)-extent(cap,3,r);if(!(zw>100))return false;
   const s=(w.top-w.low)/(w.low-eye[1]),minW=zw+s*Math.min(0,zw-ow);if(!(s>=0&&minW>0))return false;
   const bx=(Math.abs(clip(cap,0,c))+extent(cap,0,r))/zw,by=(Math.abs(clip(cap,1,c))+extent(cap,1,r))/zw;
   // For live eye O, surface W and foreground P=O+(1+s)(W-O), their capture
   // displacement is s*(NDC(W)*clip(O).w-clip(O).xy)/clip(P).w.
   const dx=(Math.abs(ox)+bx*Math.abs(ow))*target.w*.5,dy=(Math.abs(oy)+by*Math.abs(ow))*target.h*.5;
   if(!(s*Math.hypot(dx,dy)/minW<=1.65))return false;
   nearest=Math.min(nearest,zw);
  }
  const focal=target.h*.5/Math.tan((cam.fov||.8)/2);
  return visible&&actorsStable(e,live.actors,1.65*(nearest-2)/(focal*Math.sqrt(1+sx*sx+sy*sy)),cap,liveVP);
 }
 function decide(store,key,now,eye,target,force,maxTravel,engine,scene,liveVP){
  const live=store.live,previous=store.previous,dt=now-store.previousTime;
  const previousStep=store.direction;
  store.previousTime=now;store.previous=eye.slice();
  const direction=previous?eye.map((n,i)=>n-previous[i]):null;
  store.direction=direction;
  const step=direction?Math.hypot(...direction):0,age=live?now-live.when:Infinity;
  if(!live||live.target!==target||live.key!==key||force||age<0||!(step>.0001))return false;
  if(age<=.25&&distance(eye,live.eye)<=maxTravel)return true;
  const prior=previousStep?Math.hypot(...previousStep):0;
  if(!engine||engine.disposed||engine.qualityPreset!=='high'||engine.state?.distantDetail||engine.state?.weather!==0||
     !qualified.has(scene)||live.scene!==scene||live.generation!==engine.bucketIndexGeneration||!(prior>.0001)||
     !(direction.reduce((a,x,i)=>a+x*previousStep[i],0)>.98*step*prior))return false;
  return extended(engine,live,eye,step,dt,age,liveVP);
 }
 function record(store,key,now,eye,vp,target,engine,scene){
  const trusted=engine&&qualified.has(scene)&&engine.qualityPreset==='high'&&!engine.state?.distantDetail&&engine.camera?.eye[1]-engine.waterLevel>560;
  const actors=trusted?actorsAtCapture(engine,store.live?.actors,vp):null;
  store.live={key,when:now,eye:eye.slice(),vp:new Float32Array(vp),target,scene:trusted?scene:null,generation:trusted?engine.bucketIndexGeneration:0,actors};
 }
 Y.ReflectionProbe={eligible,sceneKey,decide,record,registerScene};
 if(typeof module!=='undefined')module.exports=Y.ReflectionProbe;
})(globalThis);
