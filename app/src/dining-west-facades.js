/* Dining entrances. The north Shaoyuan view is PKU's 2022 canteen profile
 * (The Paper 19999107, image 217/101/846.jpg). The vertical silver faces were
 * traced on that photograph. Building heights and hidden dimensions are fits.
 * The 2020 Chengfuyuan opening photograph registers the two glazing planes.
 * Source footprint rows remain the common origins for both authored layers. */
(function(Y){'use strict';
const F=Y.Footprints;
function northFrame(g){
 const r=g.coordinates[0],o=r[0],w=Math.hypot(r[9][0]-o[0],r[9][1]-o[1]);
 const co=(r[9][0]-o[0])/w,si=-(r[9][1]-o[1])/w;
 return {o,angle:Math.atan2(si,co),local:p=>[(p[0]-o[0])*co-(p[1]-o[1])*si,(p[0]-o[0])*si+(p[1]-o[1])*co]};
}
// Keep the footprint walls, including the hidden junction. Only the recessed
// ground-floor doorway on the northeast return needs an opening in the brick.
function centralBrick(source,frame){
 const mesh=new Y.Geo.Geometry();
 // Each existing quad contains front-facing [a,b,B,a,B,A]. Preserve complete
 // untouched vertex records, including their original normals and UVs.
 for(let i=0;i<source.v.length;i+=48){
  const quad=source.v.slice(i,i+48),a=[quad[0],quad[2]],b=[quad[8],quad[10]];
  const [u,v]=frame.local(a),[w,z]=frame.local(b);
  if(Math.abs(v+7.505)>.02||Math.abs(z+7.505)>.02||Math.min(u,w)>-.5){
   mesh.v.push(...quad);continue;
  }
  const cuts=[0,1];
  for(const edge of [-3.42,-.56]){const t=(edge-u)/(w-u);if(t>0&&t<1)cuts.push(t);}
  cuts.sort((a,b)=>a-b);
  const at=(t,y)=>[a[0]+(b[0]-a[0])*t,y,a[1]+(b[1]-a[1])*t];
  for(let j=1;j<cuts.length;j++){
   const start=cuts[j-1],end=cuts[j],mid=u+(w-u)*(start+end)/2;
   const low=mid> -3.42&&mid< -.56?3.02:quad[1];
   mesh.quad(at(start,low),at(end,low),at(end,quad[17]),at(start,quad[17]));
  }
 }
 return mesh;
}
function northEntrance(b,frame){
 b.local(frame.o[0],0,frame.o[1],frame.angle,()=>{
  const stone='#b4b0a3',trim='#ddd8c4',iron='#8d9b97',glass='#5c7777';
  // Lower stair and the return stair occupy the recess between both wings.
  for(let i=0;i<4;i++){
   const h=.65*(i+1)/4;b.box(-2.72,h/2,.96-i*.31,5.40,h,.31,stone,24);
  }
  b.box(-2.72,.325,-3.8625,5.40,.65,7.475,stone,24);
  const rise=3.67,run=5.27,base=-.30,count=21;
  for(let i=0;i<count;i++){
   const h=rise*(i+1)/count;b.box(-4.48,.65+h/2,base-(i+.5)*run/count,1.67,h,run/count,stone,24);
  }
  // The landing has an open passage underneath and two white framed bays.
  b.box(-1.99,4.15,-3.84,3.86,.34,7.30,trim,24);
  b.box(-4.48,4.15,-6.53,1.67,.34,1.93,trim,24);
  for(const x of [-3.78,-2.08,-.21])b.box(x,2.315,-.33,.26,3.33,.32,trim,24);
  for(const x of [-5.31,-3.65]){
   for(let i=0;i<=7;i++){
    const t=i/7;b.box(x,.65+rise*t+.49,base-run*t,.045,.98,.045,iron,29);
   }
   b.beam([x,1.63,base],[x,5.30,base-run],.029,iron,29);
  }
  for(const h of [4.42,5.30])b.beam([-3.84,h,-.20],[-.08,h,-.20],.029,iron,29);
  for(let i=0;i<=18;i++)b.box(-3.84+3.76*i/18,4.84,-.20,.031,.91,.031,iron,29);
  // Inner door sits behind the wall cut; the upper portion is shaded by the landing.
  b.box(-1.99,1.83,-7.71,2.98,2.40,.055,'#4c5b57',28);
  for(const x of [-3.42,-1.99,-.56])b.box(x,1.83,-7.58,.06,2.36,.12,iron,29);
  b.box(-1.99,3.00,-7.58,2.90,.06,.12,iron,29);
  // The 2022 photograph looks toward the north wall: both dining floors have
  // two window pairs ahead of the bridge, with a broad brick pier between them.
  for(const u of [4.22,6.45,11.85,14.08,21.58,24.0]){
   const w=1.72;b.box(u,4.82,.045,w+.30,7.85,.10,'#bcb8a5',24);
   for(const [y,h] of [[2.26,2.03],[6.65,2.72],[11.18,1.72]]){
    b.box(u,y,.12,w+.16,h+.15,.12,trim,29);b.box(u,y,.20,w,h,.035,glass,28);
    b.box(u-.33,y,.24,.065,h,.065,trim,29);b.box(u,y+h*.25,.24,w,.065,.065,trim,29);
    b.box(u,y-h/2-.1,.16,w+.32,.14,.38,stone,24);
   }
  }
  nameplate(b);
  // The aerial registers the north passage to building 5 at the west end of
  // this elevation. The 2019 university account identifies the third-floor link.
  const centre=18.60,width=4.42,length=19.47;
  b.box(centre,9.15,length/2,width,.35,length,'#c9c7bb',24);
  b.box(centre,12.28,length/2,width,.18,length,'#979d96',22);
  for(const side of [-1,1]){
   const x=centre+side*(width/2-.06);
   b.box(x,10.67,length/2,.075,2.90,length,'#73959d',28);
   for(const y of [9.30,10.43,12.15])b.box(x+side*.05,y,length/2,.11,.07,length,'#a8b5b4',29);
   for(let i=0;i<=11;i++)b.box(x+side*.045,10.70,length*i/11,.10,2.90,.072,'#acb7b4',29);
  }
 });
}
const northName=[["15,3 18,3 18,4 19,4 19,8 20,8 20,10 23,10 23,9 27,9 27,10 28,10 28,11 29,11 29,15 30,15 30,18 29,18 29,25 28,25 28,26 27,26 27,28 26,28 26,32 24,32 24,33 23,33 23,31 21,31 21,30 18,30 18,29 17,29 17,28 15,28 15,27 16,27 16,26 17,26 17,27 21,27 21,25 22,25 22,24 23,24 23,23 24,23 24,22 23,22 23,20 24,20 24,18 25,18 25,17 24,17 24,15 23,15 23,14 24,14 24,12 22,12 22,11 15,11 15,12 11,12 11,13 10,13 10,14 9,14 9,15 5,15 5,14 6,14 6,13 7,13 7,11 9,11 9,9 11,9 11,8 10,8 10,7 11,7 11,6 12,6 12,5 13,5 13,4 15,4","14,13 15,13 15,15 16,15 16,14 17,14 17,13 19,13 19,14 18,14 18,15 19,15 19,17 20,17 20,20 19,20 19,21 20,21 20,22 17,22 17,21 16,21 16,20 15,20 15,18 14,18"],["7,4 18,4 18,5 19,5 19,4 24,4 24,5 26,5 26,6 27,6 27,7 28,7 28,10 27,10 27,21 26,21 26,30 27,30 27,31 26,31 26,33 24,33 24,32 22,32 22,31 21,31 21,30 20,30 20,29 19,29 19,28 21,28 21,24 22,24 22,28 21,28 21,29 22,29 22,28 23,28 23,20 22,20 22,23 16,23 16,22 15,22 15,21 14,21 14,17 13,17 13,18 12,18 12,19 11,19 11,21 10,21 10,22 11,22 11,23 15,23 15,24 20,24 20,27 16,27 16,26 10,26 10,27 8,27 8,26 5,26 5,27 3,27 3,26 2,26 2,25 1,25 1,24 2,24 2,21 3,21 3,13 4,13 4,5 7,5","17,6 17,7 9,7 9,8 8,8 8,10 7,10 7,14 9,14 9,13 8,13 8,10 9,10 9,13 15,13 15,12 10,12 10,9 13,9 13,8 18,8 18,9 19,9 19,10 20,10 20,11 16,11 16,12 20,12 20,11 21,11 21,15 17,15 17,18 18,18 18,19 16,19 16,20 17,20 17,21 19,21 19,19 20,19 20,17 19,17 19,16 23,16 23,14 22,14 22,13 23,13 23,12 22,12 22,11 23,11 23,8 22,8 22,7 21,7 21,6","7,15 6,15 6,20 5,20 5,21 6,21 6,20 7,20 7,19 9,19 9,18 10,18 10,17 11,17 11,16 7,16","21,17 21,19 23,19 23,17","5,22 5,24 8,24 8,23 9,23 9,22"],["14,2 17,2 17,3 18,3 18,5 19,5 19,6 21,6 21,7 20,7 20,8 21,8 21,7 22,7 22,8 24,8 24,13 25,13 25,14 27,14 27,15 31,15 31,16 33,16 33,19 32,19 32,20 29,20 29,19 26,19 26,18 24,18 24,14 23,14 23,13 22,13 22,12 21,12 21,11 20,11 20,10 19,10 19,9 18,9 18,8 14,8 14,10 16,10 16,9 17,9 17,10 19,10 19,11 18,11 18,12 13,12 13,11 12,11 12,10 11,10 11,12 10,12 10,13 9,13 9,14 8,14 8,16 6,16 6,17 1,17 1,15 4,15 4,14 5,14 5,13 7,13 7,12 8,12 8,11 9,11 9,10 10,10 10,9 11,9 11,7 12,7 12,5 13,5 13,3 14,3","13,14 22,14 22,15 21,15 21,19 20,19 20,20 21,20 21,21 19,21 19,22 17,22 17,23 13,23 13,24 18,24 18,23 19,23 19,22 22,22 22,23 23,23 23,24 21,24 21,25 19,25 19,26 21,26 21,25 25,25 25,26 24,26 24,27 25,27 25,29 24,29 24,30 21,30 21,29 20,29 20,28 17,28 17,29 15,29 15,30 13,30 13,31 9,31 9,27 8,27 8,21 9,21 9,18 10,18 10,17 8,17 8,16 10,16 10,15 13,15","13,16 13,17 17,17 17,16","15,19 15,20 17,20 17,19","12,20 12,21 14,21 14,20","10,25 10,27 11,27 11,28 12,28 12,27 13,27 13,28 15,28 15,27 16,27 16,26 12,26 12,25"],["15,1 19,1 19,3 18,3 18,6 21,6 21,4 24,4 24,6 23,6 23,7 20,7 20,8 18,8 18,9 26,9 26,10 27,10 27,11 28,11 28,12 29,12 29,13 31,13 31,17 26,17 26,16 22,16 22,17 21,17 21,18 20,18 20,21 17,21 17,22 21,22 21,21 22,21 22,23 23,23 23,24 22,24 22,25 17,25 17,28 18,28 18,27 19,27 19,26 22,26 22,28 25,28 25,29 26,29 26,31 25,31 25,32 24,32 24,31 19,31 19,30 6,30 6,31 5,31 5,29 6,29 6,28 12,28 12,27 13,27 13,25 11,25 11,26 10,26 10,25 9,25 9,22 11,22 11,23 13,23 13,21 11,21 11,19 10,19 10,17 9,17 9,15 7,15 7,14 15,14 15,13 19,13 19,14 21,14 21,15 25,15 25,14 26,14 26,12 24,12 24,11 18,11 18,12 6,12 6,11 10,11 10,10 13,10 13,9 14,9 14,6 15,6 15,5 14,5 14,3 15,3","7,4 8,4 8,5 11,5 11,7 9,7 9,8 8,8 8,7 7,7","4,12 5,12 5,17 2,17 2,16 0,16 0,13 4,13","13,16 13,18 17,18 17,17 18,17 18,16"]];
function nameplate(b){
 const mesh=new Y.Geo.Geometry();
 for(const [i,paths] of northName.entries()){
  const loops=paths.map(s=>{const r=s.split(' ').map(pair=>pair.split(',').map(Number));r.push(r[0]);return r;});
  const xyz=([x,y],z)=>[1.61+(x-[16.5,17,21.5,21][i])*.024,8.07-i*1.13-y*.024,z];
  for(const tri of F.capTriangles(loops)){
   const v=tri.map(p=>xyz(p,.13));
   if((v[1][0]-v[0][0])*(v[2][1]-v[0][1])-(v[2][0]-v[0][0])*(v[1][1]-v[0][1])<0)v.reverse();
   mesh.tri(...v);
  }
  for(const loop of loops)for(let j=1;j<loop.length;j++){
   const a=loop[j-1],c=loop[j];mesh.quad(xyz(a,.055),xyz(c,.055),xyz(c,.13),xyz(a,.13));
  }
 }
 b.mesh('inscription',mesh,0,0,0,1,1,1,'#bfc3bc',29);
}
function builder(engine,owner){
 return Object.assign(Object.create(Y.Builder.prototype),{e:engine,cache:{},origin:[0,0,0],rotation:0,id:owner,anim:0});
}
const doorKeys=new Set(['hospital17-door-leaf','hospital17-door-stile','hospital17-door-rail','hospital17-door-handle']);
function doors(b,which){
 const near=.09,leaf=.77;
 b.local(353.486,0,-406.764,-2.390,()=>{
  for(let i=0;i<4;i++){
   const x=(i-1.5)*leaf;
   if(which==='hospital17-door-leaf')b.box(x,1.405,near,leaf-.05,2.75,.055,'#62736e',28);
   if(which==='hospital17-door-stile')for(const side of [-1,1])b.box(x+side*(leaf-.06)/2,1.405,near+.04,.075,2.75,.065,'#b7c0bd',29);
   if(which==='hospital17-door-rail')for(const y of [.09,1.10,2.73])b.box(x,y,near+.04,leaf,y===1.10?.15:.10,.065,'#bdc5c1',29);
   if(which==='hospital17-door-handle')b.box(x+(i%2===0?.27:-.27),1.21,near+.075,.052,.15,.028,'#a9b4af',29);
  }
 });
}
function vestibule(b){
 b.local(353.486,0,-406.764,-2.390,()=>{
  for(const side of [-1,1]){
   // The exterior glazing has an open centre. The narrower set of four
   // inner doors sits against the building, flanked by fixed lights.
   for(const [z,opening] of [[1.25,2.65],[.09,3.08]]){
    const width=(4.86-opening)/2,x=side*(2.43-width/2);
    b.box(x,1.405,z,width-.045,2.75,.035,'#748781',28);
    b.box(side*opening/2,1.405,z,.05,2.75,.065,'#b8c0b8',29);
    for(const y of [.05,1.05,2.78])b.box(x,y,z+.018,width,.045,.065,'#b8c0b8',29);
   }
  }
  b.box(0,2.88,.09,4.86,.25,.10,'#a9aea6',29);
 });
}
function emit(engine){
 const f=Y.CAMPUS.features.find(f=>f.properties.pickId===190);
 const scoped=(prefix,id)=>builder({add:(key,...args)=>engine.add(prefix+key,...args)},id);
 northEntrance(scoped('site-shaoyuan190-',190),northFrame(f.geometry));
 vestibule(scoped('site-chengfu17-',17));
}
// Fingerprints below cover only the affected owner of a shared instance stream.
// These checks allow independent surveys of other buildings in the same bucket.
function fingerprint(a){
 const f=a instanceof Float32Array?a:new Float32Array(a);
 const words=new Uint32Array(f.buffer,f.byteOffset,f.length);let h=2166136261;
 for(const w of words)h=Math.imul(h^w,16777619);return h>>>0;
}
const doorHashes={"hospital17-door-leaf":[252417531,2471201736,4],"hospital17-door-stile":[3716879892,2467673252,8],"hospital17-door-rail":[3709895427,2241789686,12],"hospital17-door-handle":[1457560889,374684637,4]};
const brickKey='shaoyuan190-central-brick';
function fit(key,source,spatial,geometry){
 if(key==='box'){
  const f=Y.CAMPUS.features.find(f=>f.properties.pickId===190),frame=northFrame(f.geometry);
  const owned=[],removed=[];const rejected=new Set();
  for(let i=0;i<source.length;i+=28){
   if(source[i+21]!==190)continue;
   const row=source.subarray(i,i+28);owned.push(...row);
   const [u,v]=frame.local([row[12],row[14]]);
   if(u>0&&u<25.75&&v>.0&&v<.26){removed.push(...row);rejected.add(i/28);}
  }
  if(owned.length===492*28&&fingerprint(owned)===622454044)return null;
  if(owned.length!==587*28||fingerprint(owned)!==4119917336||rejected.size!==95||fingerprint(removed)!==3440359061)throw Error('Unrecognized Shaoyuan north window rows');
  const count=source.length/28-rejected.size,data=new Float32Array(count*28),bounds=new Float32Array(count*5);
  for(let i=0,j=0;i<source.length/28;i++)if(!rejected.has(i)){
   data.set(source.subarray(i*28,(i+1)*28),j*28);bounds.set(spatial.subarray(i*5,(i+1)*5),j*5);j++;
  }
  return {data,geometry,spatial:bounds,count};
 }
 if(key===brickKey){
  const h=fingerprint(geometry.v);
  if(h===442197133)return null;
  if(h!==3772794125||fingerprint(source)!==769380189)throw Error('Unrecognized Shaoyuan central brick');
  const f=Y.CAMPUS.features.find(f=>f.properties.pickId===190),g=centralBrick(geometry,northFrame(f.geometry));
  if(fingerprint(g.v)!==442197133)throw Error('Unexpected Shaoyuan entrance aperture');
  return {geometry:g,data:source,count:1,spatial:Y.Visibility.prepare(source,g)};
 }
 if(!doorKeys.has(key))return null;
 const [before,after,count]=doorHashes[key],h=fingerprint(source);
 if(h===after&&source.length===count*28)return null;
 if(h!==before||source.length!==count*28)throw Error('Unrecognized Chengfuyuan door rows in '+key);
 const dst=[];
 doors(builder({add:(k,g,m,col,meta,uv=[0,0,1,1])=>dst.push(...m,...Y.M.color(col),1,...meta,...uv)},17),key);
 const data=new Float32Array(dst);
 if(data.length!==source.length||fingerprint(data)!==after)throw Error('Unexpected Chengfuyuan door fit');
 return {data,count,geometry,spatial:Y.Visibility.prepare(data,geometry)};
}
Y.DiningWestFacades={emit,fit,doorKeys,brickKey};
})(YY);
