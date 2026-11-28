/* The paired Haiyantang stones register the 2026 asphalt photograph on Ximen
   Road. The straight flagstone approach leads to the short footbridge. */
(function(Y){'use strict';
const roadKey='roads-pond-ground-cut-5',pathKey='footpaths-pond-ground-cut-6';
const sourceKeys=new Set([roadKey,pathKey]);
const find=id=>Y.CAMPUS.features.find(f=>f.properties.pickId===id);
const ribbon=f=>Y.Geo.ribbon(f.geometry.coordinates,f.properties.width,.12);
const lerp=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t];
const cross=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
function quads(f){
 const v=ribbon(f).v,out=[];
 for(let i=0;i<v.length;i+=48)out.push([0,8,16,40].map(j=>[v[i+j],v[i+j+2]]));
 return out;
}
function half(poly,dist){
 const out=[];
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],s=dist(a),t=dist(b);
  if(s>=0)out.push(a);
  if((s>=0)!==(t>=0))out.push(lerp(a,b,s/(s-t)));
 }
 return out;
}
function overlap(a,b){
 return [0,1].every(i=>Math.max(...a.map(p=>p[i]))>Math.min(...b.map(p=>p[i]))+1e-8&&Math.max(...b.map(p=>p[i]))>Math.min(...a.map(p=>p[i]))+1e-8);
}
function outside(poly,mask){
 if(!overlap(poly,mask))return [poly];
 const out=[],sign=Math.sign(cross(mask[0],mask[1],mask[2]));let inside=poly;
 for(let j=0;j<mask.length&&inside.length>=3;j++){
  const a=mask[j],b=mask[(j+1)%mask.length],d=p=>sign*cross(a,b,p);
  const other=half(inside,p=>-d(p));if(other.length>=3)out.push(other);
  inside=half(inside,d);
 }
 return out;
}
function patch(q,l,r,a=0,b=1){
 const u=lerp(q[0],q[1],a),v=lerp(q[3],q[2],a),x=lerp(q[0],q[1],b),z=lerp(q[3],q[2],b);
 return [lerp(u,v,l),lerp(x,z,l),lerp(x,z,r),lerp(u,v,r)];
}
function face(mesh,poly,y=.12){
 for(let j=2;j<poly.length;j++){
  let a=poly[0],b=poly[j-1],c=poly[j];const area=cross(a,b,c);
  if(Math.abs(area)<1e-9)continue;
  if(area>0)[b,c]=[c,b];
  const v=[a,b,c];mesh.tri(...v.map(([x,z])=>[x,y,z]),v,[[0,1,0],[0,1,0],[0,1,0]]);
 }
}
const ids=new Map([[roadKey,[64]],[pathKey,[740,741]]]),signatures=new Map();
function triangleKey(v,i){
 const keys=[];for(let j=0;j<24;j+=8)keys.push(Math.fround(v[i+j])+','+Math.fround(v[i+j+2]));
 return keys.sort().join('/');
}
function fit(key,data,g){
 const targets=ids.get(key);if(!targets)return null;
 let expected=signatures.get(key);
 if(!expected){
  expected=new Set();
  for(const id of targets){const verts=ribbon(find(id)).v;for(let i=0;i<verts.length;i+=24)expected.add(triangleKey(verts,i));}
  signatures.set(key,expected);
 }
 const keep=new Y.Geo.Geometry(),seen=new Set(),removedTriangles=[];
 for(let i=0;i<g.v.length;i+=24){
  const x=g.v[i],z=g.v[i+2];
  if(x>=-462&&x<=-438&&z>=-150&&z<=41){
   const s=triangleKey(g.v,i);if(expected.has(s)){seen.add(s);removedTriangles.push(i/24);continue;}
  }
  for(let j=0;j<24;j++)keep.v.push(g.v[i+j]);
 }
 if(seen.size!==expected.size||removedTriangles.length!==expected.size)throw Error('Review the mapped west road surface in '+key);
 return {geometry:keep,removedTriangles,data,count:data.length/28,spatial:Y.Visibility.prepare(data,keep)};
}
// Kang Bridge has a straight stone lintel and three relief panels on each side.
// The centre parapet is a little taller, with round stepped returns at both ends.
function emitBridge(engine){
 const [a,b]=find(741).geometry.coordinates,len=Math.hypot(b[0]-a[0],b[1]-a[1]);
 const ux=(b[0]-a[0])/len,uz=(b[1]-a[1])/len;
 const P=(s,y,t)=>[a[0]+ux*s-uz*t,y,a[1]+uz*s+ux*t];
 const deck=new Y.Geo.Geometry(),bed=new Y.Geo.Geometry(),rail=new Y.Geo.Geometry(),trim=new Y.Geo.Geometry();
 const top=s=>.12+.07*Math.min(1,s/.72,(len-s)/.72);
 const box=(g,s,e,lo,hi,t0,t1)=>{
  const p=(x,y,z)=>P(x,y,z);
  g.quad(p(s,lo,t1),p(e,lo,t1),p(e,hi,t1),p(s,hi,t1));
  g.quad(p(e,lo,t0),p(s,lo,t0),p(s,hi,t0),p(e,hi,t0));
  g.quad(p(s,lo,t0),p(s,lo,t1),p(s,hi,t1),p(s,hi,t0));
  g.quad(p(e,lo,t1),p(e,lo,t0),p(e,hi,t0),p(e,hi,t1));
  g.quad(p(s,hi,t1),p(e,hi,t1),p(e,hi,t0),p(s,hi,t0));
 };
 // Deck covers the same two-metre OSM footprint as the removed path triangles.
 const stations=[0,.72,len-.72,len];
 for(let i=1;i<stations.length;i++){
  const s=stations[i-1],e=stations[i],l=top(s),r=top(e);
  deck.quad(P(s,l,1),P(e,r,1),P(e,r,-1),P(s,l,-1));
  bed.quad(P(s,-.07,1),P(e,-.07,1),P(e,r,1),P(s,l,1));
  bed.quad(P(e,-.07,-1),P(s,-.07,-1),P(s,l,-1),P(e,r,-1));
  // Close the lintel at the exposed lower edges above the channel.
  bed.quad(P(s,-.07,-1),P(e,-.07,-1),P(e,-.07,1),P(s,-.07,1));
 }
 const end=.97,panel=(len-2*end)/3,base=.225;
 for(const side of [-1,1]){
  const near=side*.85,far=side*.99,t0=Math.min(near,far),t1=Math.max(near,far);
  box(bed,0,len,.095,base,t0-.025,t1+.025);
  const profile=(x0,x1,h0,h1)=>{
   rail.quad(P(x0,base,t1),P(x1,base,t1),P(x1,h1,t1),P(x0,h0,t1));
   rail.quad(P(x1,base,t0),P(x0,base,t0),P(x0,h0,t0),P(x1,h1,t0));
   rail.quad(P(x0,h0,t1),P(x1,h1,t1),P(x1,h1,t0),P(x0,h0,t0));
  };
  // Each end has three successively higher rounded shoulders. Follow their
  // silhouette with short arcs instead of using columns or a continuous handrail.
  for(const reversed of [false,true]){
   const step=end/3;
   for(let i=0;i<3;i++){
    const lo=base+.020+i*.16,hi=lo+.16;
    for(let j=0;j<6;j++){
     const station=k=>i*step+step*(1-Math.cos(k*Math.PI/12)),level=k=>lo+(hi-lo)*Math.sin(k*Math.PI/12);
     let s=station(j),e=station(j+1),l=level(j),r=level(j+1);
     if(reversed)[s,e,l,r]=[len-e,len-s,r,l];profile(s,e,l,r);
    }
   }
  }
  // Slightly eased edges and the two nested rectangular carved fields of the
  // published side elevation. The rings have real thickness and cast shadows.
  for(let i=0;i<3;i++){
   const s=end+i*panel+.004,e=s+panel-.008,h=base+(i===1?.83:.72);
   box(rail,s,e,base,h-.020,t0,t1);
   box(rail,s+.015,e-.015,h-.019,h,t0+.010,t1-.010);
   for(const t of [near,far]){
    const sign=t===t0?-1:1;
    for(const [left,right,low,high] of [[s+.12,e-.12,base+.12,h-.105],[s+.26,e-.26,base+.23,h-.21]]){
     const front=t+sign*.014,back=t+sign*.001,ta=Math.min(front,back),tb=Math.max(front,back),w=.026;
     box(trim,left,right,low,low+w,ta,tb);box(trim,left,right,high-w,high,ta,tb);
     box(trim,left,left+w,low+w,high-w,ta,tb);box(trim,right-w,right,low+w,high-w,ta,tb);
    }
   }
  }
 }
 for(const [key,g,colour] of [['site-walk-kang741-deck',deck,'#b7b4a9'],['site-verge-kang741-bed',bed,'#a39e91'],['site-verge-kang741-parapet',rail,'#c7c4b9'],['site-verge-kang741-carving',trim,'#bebbae']]){
  engine.add(key,Y.Landscape42.warp(g),Y.M.identity(),colour,[10,741,0,0]);
 }
}
function emit(engine){
 emitBridge(engine);
 const G=Y.Geo,mats=new Map(),main=quads(find(64)),ped=quads(find(740))[0];
 const add=(name,color,mat)=>{let a=mats.get(name);if(!a){a={g:new G.Geometry(),color,mat};mats.set(name,a);}return a.g;};
 const asphalt=add('asphalt','#515455',15),curb=add('edge','#bdbeb8',10),joint=add('edge-joints','#858983',10);
 // The transverse streets and the curved branch keep their original material.
 const intersections=[300,451,297].flatMap(id=>quads(find(id)));
 const cut=(mesh,q,masks)=>{let parts=[q];for(const m of masks)parts=parts.flatMap(p=>outside(p,m));for(const p of parts)face(mesh,p);};
 for(const [i,q] of main.entries()){
  const masks=intersections.filter(m=>overlap(q,m));cut(asphalt,patch(q,.0325,.9675),masks);
  const centre=lerp(q[0],q[3],.5),next=lerp(q[1],q[2],.5),length=Math.hypot(next[0]-centre[0],next[1]-centre[1]);
  const count=Math.ceil(length/.90);
  for(const left of [true,false]){
   const l=left?0:.9675,r=left?.0325:1;
   for(let j=0;j<count;j++){
    const s=j/count,t=(j+1)/count,split=t-.012/length;
    const band=patch(q,l,r,s,split),gap=patch(q,l,r,split,t);
    // End the kerbstones at the mouth of the flagstone walk. Asphalt in the
    // remaining 13 cm reaches the same edge without a raised transverse lip.
    if(!left&&(i===7||i===8)){
     cut(curb,band,[...masks,ped]);cut(joint,gap,[...masks,ped]);
     const sign=Math.sign(cross(ped[0],ped[1],ped[2]));let section=patch(q,l,r,s,t);
     for(let k=0;k<4;k++)section=half(section,p=>sign*cross(ped[k],ped[(k+1)%4],p));
     face(asphalt,section);
    }else {cut(curb,band,masks);cut(joint,gap,masks);}
   }
  }
 }
 // The centre-line begins in the middle of the four-metre asphalt carriageway.
 // Clip to its real outer edge before laying the rectangular edging and stones.
 const outline=patch(ped,0,1),covers=main.filter(q=>overlap(outline,q));
 const rim=add('flagstone-edge','#b1b2aa',10),grout=add('flagstone-joints','#777b74',10);
 const shafts=['#a5a9a5','#b0b3af','#9ca3a0','#b6b7af'].map((c,i)=>add('flagstone-'+i,c,10));
 cut(rim,patch(ped,0,.055),covers);cut(rim,patch(ped,.945,1),covers);
 const halfWidth=.89,line=find(740).geometry.coordinates,dx=line[1][0]-line[0][0],dz=line[1][1]-line[0][1],len=Math.hypot(dx,dz),ux=dx/len,uz=dz/len;
 const world=([u,v])=>[line[0][0]+ux*u-uz*v,line[0][1]+uz*u+ux*v];
 const seeds=[],cols=4,rows=15;
 let state=71406;const rand=()=>{state=(state*1664525+1013904223)>>>0;return state/4294967296;};
 for(let row=0;row<rows;row++)for(let col=0;col<cols;col++)seeds.push([(row+.18+.64*rand())*len/rows,-halfWidth+(col+.16+.68*rand())*(2*halfWidth/cols)]);
 const dx2=(p,s)=>(p[0]-s[0])**2+(p[1]-s[1])**2;
 for(const [i,s] of seeds.entries()){
  let poly=[[0,-halfWidth],[len,-halfWidth],[len,halfWidth],[0,halfWidth]];
  for(const o of seeds){if(s!==o&&Math.hypot(o[0]-s[0],o[1]-s[1])<1.7)poly=half(poly,p=>dx2(p,o)-dx2(p,s));}
  const stone=poly.map(p=>lerp(s,p,.954));
  cut(shafts[i%shafts.length],stone.map(world),covers);
  for(let j=0;j<poly.length;j++)cut(grout,[poly[j],poly[(j+1)%poly.length],stone[(j+1)%poly.length],stone[j]].map(world),covers);
 }
 for(const [name,{g,color,mat}] of mats)if(g.v.length)engine.add('site-walk-west-road-'+name,Y.Landscape42.warp(g),Y.M.identity(),color,[mat,0,0,0]);
 const herbs=new G.Geometry();
 // The new low turf is visible beside the historic stones. Fit short banks
 // outside the kerbs, leaving both artefacts and the bridge mouth clear.
 for(const [lo,hi,side,count] of [[-90,-82,1,48],[-76,-69,1,42],[-87,-83,-1,16],[-75,-72,-1,12]]){
  for(let j=0;j<count;j++){
   const z=lo+(hi-lo)*rand(),points=find(64).geometry.coordinates,i=points.findIndex(p=>p[1]>=z),a=points[i-1],b=points[i],x=lerp(a,b,(z-a[1])/(b[1]-a[1]))[0]+side*(2.13+.7*rand());
   for(let k=0;k<6;k++){
    const h=.105+.070*rand(),angle=rand()*Math.PI*2,cs=Math.cos(angle),sn=Math.sin(angle),base=.037,tip=[x+cs*h*.65,base+h,z+sn*h*.65];
    herbs.tri([x-.013*sn,base,z+.013*cs],[x+.013*sn,base,z-.013*cs],tip);
   }
  }
 }
 engine.add('site-verge-west-road-mondo',Y.Landscape42.warp(herbs),Y.M.identity(),'#6b804a',[3,0,0,0]);
}
function approach(stone=false){const p=stone?[-453.55,-53.82]:[-454.25,-71.6],q=stone?[-441.094,-56.683]:[-454.48,-82];return {p,yaw:Math.atan2(q[0]-p[0],p[1]-q[1]),pitch:stone?-.125:-.105};}
Y.WestGateRoad={sourceKeys,fit,emit,approach,outside,face};
})(YY);
