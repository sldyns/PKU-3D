/* Small exterior fittings visible in the documented east or south entrance photographs.
 * Every shape goes into the building's existing cube bucket before terrain placement. */
(function(Y){
 'use strict';
 const M=Y.M;
 function yiyuan(b,key){
  const I=Y.Yiyuan46,[x,z]=I.origin;
  b.local(x,0,z,I.rotation,()=>{
   if(key==='yiyuan46-pier-inlay-box'){
    // Four stone bands turn around the pier in the summer school's 2018 photo.
    for(const pier of [-3.288,3.288])for(const y of [.54,.80,1.06,1.32]){
     b.box(pier,y,.268,.424,.045,.014,'#4a5550',24);
     for(const side of [-1,1])b.box(pier+side*.216,y,-.057,.008,.045,.63,'#4a5550',24);
    }
   }else{
    for(const y of [3.68,3.98]){
     b.box(0,y,1.720,7.16,.046,.026,'#929995',29);
     for(const side of [-1,1])b.box(side*3.573,y,.72,.026,.046,1.98,'#929995',29);
    }
   }
  });
 }
 function xuewu(b){
  const model=Y.Building035,feature=Y.CAMPUS.features.find(f=>f.properties.id===model.id);
  const ring=Y.Footprints.polygons(feature.geometry)[0][0],positive=Y.Footprints.area(ring)>0;
  const endpoint=ring.findIndex((p,i)=>i&&(model.local(ring[i-1])[0]+model.local(p)[0])/2>40);
  const [a,c]=positive?[ring[endpoint],ring[endpoint-1]]:[ring[endpoint-1],ring[endpoint]];
  const dx=c[0]-a[0],dz=c[1]-a[1],length=Math.hypot(dx,dz);
  b.local(a[0],0,a[1],Math.atan2(-dz,dx),()=>{
   // PKU's 2022 night photograph resolves panel joints in the two wider blind
   // intervals, with a row of joints beneath the thin overhanging eave.
   for(const [left,right] of [[.165,.356],[.640,.827]]){
    const halfWindow=length*.054/2,s=left*length+halfWindow+.34,e=right*length-halfWindow-.34;
    const mid=(s+e)/2;
    b.box(mid,6.98,.010,.020,3.78,.012,'#929b92',24);
    for(const y of [5.89,6.70,7.55,8.40])b.box(mid,y,.011,e-s,.021,.012,'#929b92',24);
   }
   for(let k=0;k<15;k++){
    const x=(length+1.4)*(k+.5)/15-.70;
    b.box(x,8.944,.66,.016,.014,1.18,'#989f94',24);
   }
  });
 }
 function xueyi(b){
  const model=Y.Building053,mid=model.W/2,front=model.D-model.I;
  const [x,z]=model.world(0,0),east=model.world(1,0),rotation=Math.atan2(z-east[1],east[0]-x);
  b.local(x,0,z,rotation,()=>b.local(mid,0,front,0,()=>{
   // In the 2026 frontal photo, only the lights below the transoms subdivide:
   // two in each upper flanking bay and three in each lower bay.
   for(const cx of [32.20-mid,model.W-32.20-mid]){
    for(const [lo,hi,mullions] of [[1.26,3.26,[-2.60/6,2.60/6]],[3.65,5.47,[0]]]){
     const top=hi-.47;
     for(const dx of mullions)b.box(cx+dx,(lo+top)/2,-.08,.043,top-lo-.07,.085,'#c8cec3',24);
    }
   }
  }));
 }
 function songlin(b){
  const model=Y.Building054,origin=model.world(0,0),rotation=Math.atan2(16.699,-.905);
  const toShop=M.transform([origin[0],0,origin[1]],[model.SX,1,model.SZ],rotation);
  const emit=b.e.add;
  b.e.add=(key,g,m,...args)=>emit(key,g,M.multiply(toShop,m),...args);
  // Two public shop photographs show a backed bench behind the
  // hanging sign. Feet sit on the forecourt paving outside the gate opening.
  const x=19.65,z=model.FRONT+5.60;
  for(const dz of [-.17,0,.17])b.box(x,.61,z+dz,2.56,.065,.14,'#a6815e',24);
  for(const y of [.83,.99,1.15])b.box(x,y,z-.22,2.56,.112,.055,'#a6815e',24);
  for(const dx of [-.99,.99]){
   b.box(x+dx,.37,z+.17,.058,.44,.058,'#404c47',9);
   b.box(x+dx,.680,z-.22,.058,1.06,.058,'#404c47',9);
   b.box(x+dx,.55,z,.058,.055,.51,'#404c47',9);
  }
 }
 // Existing authored groups require stable row order under alpha and culling.
 // Each splice is [input row, number removed, number emitted above].
 const groups=new Map([
  ['yiyuan46-pier-inlay-box',[46,6,yiyuan,[[0,6,24]]]],
  ['yiyuan46-canopy-box',[46,1,yiyuan,[[1,0,6]]]],
  ['035-east-main-box',[128,146,xuewu,[[91,0,25]]]],
  ['053-face-2-box',[179,317,xueyi,[[152,2,2],[161,2,1],[170,2,2],[179,2,1]]]],
  ['054-hanging-garden-sign-box',[180,2,songlin,[[0,0,12]]]]
 ]);
 // Guard both layouts against future same-count source changes before splicing.
 const fingerprints=new Map([
  ['yiyuan46-pier-inlay-box',[3836599168,894956585]],
  ['yiyuan46-canopy-box',[2816591279,3408737116]],
  ['035-east-main-box',[2520381182,364833957]],
  ['053-face-2-box',[61016521,433812659]],
  ['054-hanging-garden-sign-box',[1982135613,2467961414]]
 ]);
 function fingerprint(data){
  const words=new Uint32Array(data.buffer,data.byteOffset,data.length);
  let h=2166136261;
  for(const word of words)h=Math.imul(h^word,16777619);
  return h>>>0;
 }
 function fit(key,source,geometry){
  const group=groups.get(key);
  if(!group)return null;
  const [owner,initialCount,draw,edits]=group;
  const count=edits.reduce((n,[,removed,added])=>n+added-removed,initialCount);
  const [before,after]=fingerprints.get(key),input=fingerprint(source);
  if(source.length===count*28&&input===after)return null;
  if(input!==before)throw Error('Unexpected source rows in '+key);
  if(source.length!==initialCount*28)throw Error('Unexpected exterior row count in '+key);
  for(let i=21;i<source.length;i+=28)if(source[i]!==owner)throw Error('Unexpected exterior owner in '+key);
  const authored=[];
  const e={add(k,g,m,col,meta,uv=[0,0,1,1]){
   authored.push(...m,...M.color(col),1,...meta,...uv);
  }};
  const builder=Object.assign(Object.create(Y.Builder.prototype),{e,cache:{},origin:[0,0,0],rotation:0,id:owner,anim:0});
  draw(builder,key);
  const data=new Float32Array(count*28);
  let src=0,dest=0,part=0;
  for(const [at,removed,added] of edits){
   const unchanged=at*28-src;
   data.set(source.subarray(src,at*28),dest);dest+=unchanged;
   data.set(authored.slice(part,part+added*28),dest);dest+=added*28;part+=added*28;
   src=(at+removed)*28;
  }
  data.set(source.subarray(src),dest);
  if(part!==authored.length||dest+source.length-src!==data.length)throw Error('Incomplete exterior rows in '+key);
  if(fingerprint(data)!==after)throw Error('Unexpected fitted facade in '+key);
  return {data,count,geometry,spatial:Y.Visibility.prepare(data,geometry)};
 }
 Y.DiningSouthFacades={groups,fit};
})(YY);
