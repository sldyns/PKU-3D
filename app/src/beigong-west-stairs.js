/* Beigong's west entrance. The archive gives the central carved slab a
 * width of 1.30 m. The estate frontal photograph and the 2021 conservation
 * visit separate the two flanking flights from the long terrace fascia. */
(function(Y){
'use strict';
const M=Y.M,Geo=Y.Geo;
const origin=[-313.46021,-146.81154],along=[.015488,.999880],out=[-.999880,.015488];
const project=(m,a)=>((m[12]-origin[0])*a[0]+(m[14]-origin[1])*a[1]);
const landing='v30-office105-stair-landing',carving='v30-office105-scan-dragons318';
const handles=key=>key==='v30-box'||key===landing||key===carving;
const terraceTop=1.385,terraceDepth=2.567,terraceEnds=[-17.85,19.07],upperHalf=1.56;
// Dust catches the horizontal granite. On the west-front photographs the
// dressed vertical faces are greyer and darker under the projecting arris.
const treadColour='#818581',terraceColour='#797e7b',riserColour='#555b5b';
const treadRGB=M.color(treadColour),terraceRGB=M.color(terraceColour);
const frame=M.identity();
frame[0]=along[0];frame[2]=along[1];frame[8]=out[0];frame[10]=out[1];frame[12]=origin[0];frame[14]=origin[1];

function terrace(){
 const g=new Geo.Geometry(),width=terraceEnds[1]-terraceEnds[0],depth=terraceDepth;
 // Continuous projecting cap, recessed fascia and foot. Return the same
 // profiles around the exposed ends of the plinth. Units here are metres.
 const bands=[[0,.015],[.07,.015],[.095,-.014],[.18,-.014],[.23,-.060],
              [.70,-.060],[.74,-.035],[.78,-.035],[.82,-.058],
              [1.16,-.058],[1.19,-.017],[1.225,-.017],[1.26,.050],[1.355,.050],[terraceTop,.030]];
 const ring=([y,edge])=>{
  const x=.5+edge/width,z=.5+edge/depth,h=y/terraceTop-.5;
  return [[-x,h,-.5],[-x,h,z],[x,h,z],[x,h,-.5]];
 };
 let low=ring(bands[0]);g.quad(low[3],low[2],low[1],low[0]);
 for(const band of bands.slice(1)){
  const high=ring(band);
  for(let i=0;i<4;i++){const j=(i+1)%4;g.quad(low[i],low[j],high[j],high[i]);}
  low=high;
 }
 g.quad(...low);
 return g;
}
function fit(key,rows,spatial,geometry){
 if(!handles(key))return null;
 let data,bounds,g=geometry;
 for(let k=0;k<rows.length;k+=28){
  if(rows[k+21]!==105)continue;
  const old=rows.subarray(k,k+28),u=project(old,along),v=project(old,out);
  const width=Math.hypot(old[0],old[2]),depth=Math.hypot(old[8],old[10]);
  let changed;
  if(key===landing&&Math.abs(width-13.196)<.02){
   changed=new Float32Array(old);
   const size=terraceEnds[1]-terraceEnds[0],centre=(terraceEnds[0]+terraceEnds[1])/2;
   changed[0]*=size/width;changed[2]*=size/width;
   const extend=terraceDepth-depth;
   changed[8]*=terraceDepth/depth;changed[10]*=terraceDepth/depth;
   changed[12]+=out[0]*extend/2;changed[14]+=out[1]*extend/2;
   changed[5]=terraceTop;changed[13]=terraceTop/2;changed.set(terraceRGB,16);
   changed[12]+=(centre-u)*along[0];changed[14]+=(centre-u)*along[1];g=terrace();
  }else if(key===carving&&Math.abs(v-3.818)<.025){
   // The relief's original surface rises about 1.3 m over a 2.9 m
   // projection. Move the measured slab into the lowered setting intact.
   changed=new Float32Array(old);
   changed[12]+=.35*out[0];changed[14]+=.35*out[1];changed[13]-=.23;
  }else if(key==='v30-box'){
   const step=Math.round((5.355-v)/.351);
   if(Math.abs(width-5.948)<.025&&Math.abs(depth-.668)<.012&&
      Math.abs(Math.abs(u)-3.624)<.025&&step>=0&&step<9&&Math.abs(v-(5.355-step*.351))<.015){
    changed=new Float32Array(old);
    const shift=Math.sign(u)*1.45-u;
    const outward=5.355-step*.320-v;
    changed[12]+=along[0]*shift+out[0]*outward;changed[14]+=along[1]*shift+out[1]*outward;
    changed[0]*=1.60/width;changed[2]*=1.60/width;
    changed[13]=.297+step*.136-old[5]/2;
    changed.set(treadRGB,16);
   }else if(Math.abs(u)<.015&&Math.abs(v-.0835)<.012&&
     Math.abs(width-5.688)<.013&&Math.abs(depth-.393)<.008&&Math.abs(old[16]-treadRGB[0])>.0001){
    // The porch fit subsequently narrows this original sill. Only its stone
    // finish is shared with the short flight meeting it from the terrace.
    changed=new Float32Array(old);changed.set(treadRGB,16);
   }else if(Math.abs(u)<.012&&Math.abs(width-1.30)<.012&&
     ((Math.abs(v-5.355)<.02&&Math.abs(old[13]-.1195)<.006)||
      (Math.abs(v-2.330)<.02&&Math.abs(old[13]-1.603)<.007))){
    changed=new Float32Array(old);
    if(v>5){
     changed[13]=.135-old[5]/2;
    }else{
     // Extend the upper bed up to the translated head while keeping the
     // original rear edge against the terrace block.
     const extension=.32;
     changed[8]*=(depth+extension)/depth;changed[10]*=(depth+extension)/depth;
     changed[12]+=out[0]*extension/2;changed[14]+=out[1]*extension/2;
     changed[13]=terraceTop-old[5]/2;
    }
   }
  }
  if(!changed)continue;
  data??=new Float32Array(rows);bounds??=new Float32Array(spatial);
  data.set(changed,k);bounds.set(Y.Visibility.prepare(changed,g),k/28*5);
 }
 return data?{data,spatial:bounds,geometry:g,count:data.length/28}:null;
}

function emit(engine){
 const add=(name,g,colour,material=10)=>engine.add('beigong105-'+name,g,frame,colour,[material,105,0,0]);
 // Extrude a side profile in the door frame. The profile winds clockwise
 // when seen from the positive-U end, starting at its rear foot.
 function prism(g,a,b,profile){
  const l=profile.map(([z,y])=>[a,y,z]),r=profile.map(([z,y])=>[b,y,z]);
  for(let i=0;i<l.length;i++){
   const j=(i+1)%l.length;g.quad(l[i],r[i],r[j],l[j]);
  }
  for(let i=1;i+1<l.length;i++){g.tri(l[0],l[i],l[i+1]);g.tri(r[0],r[i+1],r[i]);}
 }
 const cheeks=new Geo.Geometry(),steps=new Geo.Geometry();
 // Broad stone kerbs with a shallow arris; sides extend down to the apron.
 for(const sign of [-1,1]){
  const a=sign<0?-2.70:2.25,b=sign<0?-2.25:2.70;
  prism(cheeks,a,b,[[2.798,-.02],[5.73,-.02],[5.73,.297],[5.714,.314],[3.122,1.416],[3.104,1.426],[2.814,1.426],[2.798,1.417]]);
 }
 add('stair-cheeks',cheeks,'#92968f');
 // The third tread shares the old threshold's height. Its rear edge meets
 // the sill without coincident top faces. The short side blocks carry the
 // front pair of porch columns and leave the public treads between them.
 const levels=[[1.38,1.516],[1.03,1.647],[.68,1.778]];
 for(let i=0;i<levels.length;i++){
  const [front,y]=levels[i],rear=i===2?.278:levels[i+1][0],below=i?levels[i-1][1]:terraceTop;
  steps.quad([-upperHalf,y,rear],[-upperHalf,y,front],[upperHalf,y,front],[upperHalf,y,rear]);
  steps.quad([-upperHalf,below,front],[upperHalf,below,front],[upperHalf,y,front],[-upperHalf,y,front]);
 }
 for(const sign of [-1,1]){
  const a=sign<0?-1.86:upperHalf,b=sign<0?-upperHalf:1.86;
  prism(steps,a,b,[[.278,terraceTop],[1.38,terraceTop],[1.38,1.498],[1.35,1.516],[.74,1.756],[.70,1.778],[.278,1.778]]);
 }
 add('door-steps',steps,treadColour);
 // Dress each exposed rise with stone blocks. Their face projects 6 mm
 // from the existing support and rolls out at the nose. The highest edge
 // meets that support at its existing elevation. The visible block joints
 // stagger across courses as on the 2021 photograph.
 const faces=new Geo.Geometry();
 function dressedBlock(a,b,v,y,h){
  const courses=[[.002,y-h],[.006,y-h+.004],[.006,y-.027],
                 [.015,y-.021],[.020,y-.012],[.016,y-.005],[.001,y]];
  const section=(u,end)=>courses.map(([d,level])=>[u,level,v+(end?.001:d)]);
  const rings=[section(a,true),section(a+.004,false),section(b-.004,false),section(b,true)];
  for(let k=1;k<rings.length;k++){
   const l=rings[k-1],r=rings[k];
   for(let j=1;j<l.length;j++)faces.quad(l[j-1],r[j-1],r[j],l[j]);
  }
 }
 for(let i=0;i<9;i++){
  const v=5.689-i*.320,y=.297+i*.136;
  for(const sign of [-1,1]){
   const a=sign<0?-2.25:.65,b=a+1.60;
   const joint=a+(i%3===0?.65:i%3===1?.98:.82);
   dressedBlock(a+.002,joint-.004,v,y,.136);dressedBlock(joint+.004,b-.002,v,y,.136);
  }
 }
 levels.forEach(([v,y],i)=>{
  const joint=i%2===0?.19:-.32;
  dressedBlock(-upperHalf+.002,joint-.004,v,y,.131);dressedBlock(joint+.004,upperHalf-.002,v,y,.131);
 });
 // The recessed fascia sits below the pale projecting cap of the terrace.
 // Interrupt its joints at the two flanks of the staircase.
 for(const [a,b] of [[terraceEnds[0]+.06,-2.69],[2.69,terraceEnds[1]-.06]]){
  const count=Math.ceil((b-a)/1.65);
  for(let i=0;i<count;i++){
   const l=a+(b-a)*i/count+.006,r=a+(b-a)*(i+1)/count-.006;
   const v=2.809-.058+.006;
   faces.quad([l,.825,v],[r,.825,v],[r,1.155,v],[l,1.155,v]);
  }
 }
 add('step-faces',faces,riserColour);
 const rails=new Geo.Geometry();
 const back=2.73,front=5.77,half=.72;
 const treadEdges=Array.from({length:9},(_,i)=>5.689-i*.320);
 const bed=v=>{
  let y=.16;
  for(let i=0;i<treadEdges.length;i++)if(v<=treadEdges[i])y=.297+i*.136;
  return y;
 };
 const top=v=>1.773+(v-back)*(.466-1.773)/(front-back);
 function rail(a,b,r){
  const axis=M.norm(M.sub(b,a)),side=M.norm(M.cross(axis,Math.abs(axis[1])>.9?[1,0,0]:[0,1,0])),normal=M.cross(axis,side);
  function ring(p){return [[1,1],[-1,1],[-1,-1],[1,-1]].map(([x,y])=>p.map((e,i)=>e+r*(x*side[i]+y*normal[i])));}
  const l=ring(a),h=ring(b);
  for(let i=0;i<4;i++){const j=(i+1)%4;rails.quad(l[i],l[j],h[j],h[i]);}
  rails.quad(...h);rails.quad(...l.reverse());
 }
 // The conservation photograph shows four capped posts, thin brass-coloured
 // rails and individual clear sheets. Each sheet has its own blend order.
 const cap=Geo.sphere(10,6);
 for(const v of [front,back]){
  for(const u of [-half,half]){
   rail([u,bed(v),v],[u,top(v)+.038,v],.020);
   const g=cap.v;for(let k=0;k<g.length;k+=8)rails.vertex([u+.039*g[k],top(v)+.062+.041*g[k+1],v+.039*g[k+2]],g.slice(k+3,k+6),g.slice(k+6,k+8));
  }
  for(const h of [bed,top])rail([-half,h(v),v],[half,h(v),v],.013);
 }
 for(const u of [-half,half]){
  rail([u,top(back),back],[u,top(front),front],.013);
  // Narrow mullions sit beside the stepped masonry, one on each side.
  for(const t of [.333,.667]){const v=back+(front-back)*t;rail([u,bed(v),v],[u,top(v),v],.008);}
 }
 add('cover-frame',rails,'#756650',5);
 function glass(name,a,b,c,d){const g=new Geo.Geometry();g.quad(a,b,c,d);add('cover-glass-'+name,g,'#c8d1cf',44);}
 for(const [name,u] of [['north',-half],['south',half]]){
  const g=new Geo.Geometry(),edges=[back,...treadEdges.slice().reverse(),front];
  for(let i=1;i<edges.length;i++){
   const a=edges[i-1],b=edges[i],h=bed((a+b)/2);
   g.quad([u,h,a],[u,h,b],[u,top(b),b],[u,top(a),a]);
  }
  add('cover-glass-'+name,g,'#c8d1cf',44);
 }
 for(const [name,v] of [['front',front],['back',back]])glass(name,[-half,bed(v),v],[half,bed(v),v],[half,top(v),v],[-half,top(v),v]);
 glass('top',[-half,top(back),back],[-half,top(front),front],[half,top(front),front],[half,top(back),back]);
}
Y.BeigongWestStairs={handles,fit,emit};
})(YY);
