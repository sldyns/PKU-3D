/* Survey of the science courts. The upper roof storeys face individual streets or
 * terraces. Their lower runs, open-air decks and end walls follow the 2019–26
 * aerials and opposing street views. All heights and secondary widths are fits. */
(function(Y){
'use strict';
const G=Y.Geo,M=Y.M;
const components=new Set(['v19-white-eave-fascia','v19-roof-soffit','v19-soffit-support','v19-slope-glass']);
const combined15=new Set(['s15-west-cut-5896','v30-clipped-15-science1-#415f67|28|0','v30-clipped-15-science1-#b2c3bf|29|0']);
const roof15=new Set(['v30-v19-slope-glass','v30-v19-soffit-support','v30-roof-cut-closure-15',
 'v30-clipped-15-science1-#696168|2|0','v30-clipped-15-science1-#8b8287|29|0',
 'v30-clipped-15-science1-#c2cbc3|24|0','v30-clipped-15-science1-#cbd0c7|24|0','v30-clipped-15-science1-#e8e9df|24|0']);
function roofComponent(key){return components.has(key)||key.startsWith('v19-roof-shell-')||key.startsWith('v19-roof-cheek-');}
// The 2013 east-facing lawn view registers the 27 m glazed return between
// Science Two and Three. Its northern two-storey end adjoins a three-storey
// section. Retain the disconnected northern pieces of OSM relation 14962080.
const linkNW=[368.17,215.218],linkSW=[369.414,242.466],linkNE=[400.715,213.786],linkSE=[401.970,240.867];
const linkDist=(x,z)=>x-linkNW[0]-(z-linkNW[1])*(linkSW[0]-linkNW[0])/(linkSW[1]-linkNW[1]);
const linkShape=key=>/^v30-(?:flat-roof|walls|plinth)-25-science-link35-(?:north|crosslink)$/.test(key);
// The west-south entrance and the wing facing the Yingjie forecourt have
// three rows of windows beneath a lower roof. The upper wall is set back.
const terraces=[
 {bounds:[225,294.8,243.0,326.8],top:13.55},
 {bounds:[289.6,297.6,304,332.3],top:13.55}
];
const fixed15=key=>key==='v30-flat-roof-15-science1-links'||key.startsWith('s15-west-cut-')||key.startsWith('v30-clipped-15-science1-');
function split(poly,dist){
 let a=poly.at(-1),da=dist(a);const inside=[],outside=[];
 for(const b of poly){
  const db=dist(b);
  if(da*db<0){const q=a.map((n,i)=>n+(b[i]-n)*da/(da-db));inside.push(q);outside.push(q);}
  if(db>=0)inside.push(b);
  if(db<=0)outside.push(b);
  a=b;da=db;
 }
 return [inside,outside];
}
function outsideTerrace(tri,{bounds:[l,n,r,s],top}){
 const planes=[p=>p[0]-l,p=>r-p[0],p=>p[2]-n,p=>s-p[2],p=>p[1]-top];
 if(planes.some(dist=>tri.every(p=>dist(p)<=0)))return [tri];
 const keep=[];let rem=tri;
 for(const dist of planes){
  if(!rem.length)break;
  const [inner,outer]=split(rem,dist);rem=inner;
  for(let i=2;i<outer.length;i++)keep.push([outer[0],outer[i-1],outer[i]]);
 }
 return keep;
}
function inBay(x,z,b){return x>=b[0]&&x<=b[2]&&z>=b[1]&&z<=b[3];}
// Keep the original window rhythms above and below the two actual street
// eaves. Shared decorative boxes such as long bands can cross either end.
function bayRows(row){
 let result=[row];
 for(const {bounds:b,top} of terraces){
  const next=[];
  for(const r of result){
   const y=r[13],h=Math.abs(r[5]),bottom=y-h/2;
   if(y+h/2<=top){next.push(r);continue;}
   if(bottom<top){
    if(!inBay(r[12],r[14],b)){next.push(r);continue;}
    const trimmed=new Float32Array(r);trimmed[5]=Math.sign(r[5])*(top-bottom);trimmed[13]=(top+bottom)/2;next.push(trimmed);continue;
   }
   const axis=Math.hypot(r[0],r[2])>=Math.hypot(r[8],r[10])?0:8;
   const dx=r[axis],dz=r[axis+2];let lo=-.5,hi=.5;
   for(const [c,step,a,bound] of [[r[12],dx,b[0],b[2]],[r[14],dz,b[1],b[3]]]){
    if(Math.abs(step)<1e-7){if(c<a||c>bound){lo=1;break;}continue;}
    const t=(a-c)/step,u=(bound-c)/step;lo=Math.max(lo,Math.min(t,u));hi=Math.min(hi,Math.max(t,u));
   }
   if(lo>=hi){next.push(r);continue;}
   for(const [a,b] of [[-.5,lo],[hi,.5]]){
    if(b-a<.001)continue;const trim=new Float32Array(r);
    for(let j=0;j<3;j++){trim[12+j]+=r[axis+j]*(a+b)/2;trim[axis+j]*=b-a;}
    next.push(trim);
   }
  }
  result=next;
 }
 return result;
}
function terraceDecks(engine){
 const f=Y.CAMPUS.features.find(f=>f.properties.pickId===15),decks=new G.Geometry(),walls=new G.Geometry();
 for(const {bounds,top} of terraces){
  const cut=Y.Architecture30.clipGeometry(f.geometry,bounds);decks.v.push(...Y.Footprints.surface(cut,top).v);
  for(const poly of Y.Footprints.polygons(cut))for(const ring of poly)for(let i=1;i<ring.length;i++){
   const a=ring[i-1],b=ring[i];
   if(![0,1,2,3].some(k=>Math.abs(a[k%2]-bounds[k])<.001&&Math.abs(b[k%2]-bounds[k])<.001))continue;
   const A=[a[0],top,a[1]],B=[b[0],top,b[1]],C=[b[0],22.31,b[1]],D=[a[0],22.31,a[1]];
   const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);if(!len)continue;
   const inside=inBay((a[0]+b[0])/2-dz/len*.02,(a[1]+b[1])/2+dx/len*.02,bounds);
   if(inside)walls.quad(A,B,C,D);else walls.quad(B,A,D,C);
  }
 }
 engine.add('science-court-15-lower-decks',decks,M.identity(),'#aaa295',[22,15,0,.45]);
 engine.add('science-court-15-setbacks',walls,M.identity(),'#cdcac1',[24,15,0,.45]);
}

function handles(key){return key.startsWith('v19-')||fixed15(key)||key.startsWith('v30-v19-')||roofComponent(key)||roof15.has(key)||combined15.has(key)||linkShape(key)||
 key==='box'||key==='recessFrametrue'||key==='cyl8_1'||key==='v30-cyl8_1';}
function cutLink(tri){
 if(tri.every(p=>p[2]<197||linkDist(p[0],p[2])<=0))return [tri];
 let a=tri.at(-1),da=linkDist(a[0],a[2]);const poly=[];
 for(const b of tri){
  const db=linkDist(b[0],b[2]);
  if((da<0)!==(db<0))poly.push(a.map((n,j)=>n+(b[j]-n)*da/(da-db)));
  if(db<=0)poly.push(b);
  a=b;da=db;
 }
 return poly.slice(2).map((v,i)=>[poly[0],poly[i+1],v]);
}
// Seen head-on from the south, the western end rises in steps toward the
// principal eave. Partition existing boxes in their shared facade frame so
// all glazing, sills, tile courses and solid walls end at the same terrace.
const southTurn=.0482,cc=Math.cos(southTurn),ss=Math.sin(southTurn);
const courses=[[-12,-2.8,8.95],[-2.8,.15,13.15],[.15,3.30,17.45],[3.30,6.9,21.55]];
function steppedEnds(row){
 const dx=row[12]-358.5,dz=row[14]-285.8,u=cc*dx-ss*dz,v=ss*dx+cc*dz;
 const cols=[0,8].map(i=>({i,u:cc*row[i]-ss*row[i+2],v:ss*row[i]+cc*row[i+2]}));
 if(Math.abs(cols[0].u)<Math.abs(cols[1].u))cols.reverse();
 const [au,av]=cols,halfU=Math.abs(au.u)/2,halfV=Math.abs(av.v)/2,halfY=Math.abs(row[5])/2;
 const lowY=row[13]-halfY,highY=row[13]+halfY;
 if(highY<=courses[0][2]||v+halfV<4.5||v-halfV>21.3||u+halfU<-12||u-halfU>6.9)return null;
 if(!halfU||!halfV||!halfY)return null;
 const uc=[u-halfU,...[-12,-2.8,.15,3.30,6.9].filter(x=>x>u-halfU&&x<u+halfU),u+halfU];
 const vc=[v-halfV,...[4.5,21.3].filter(z=>z>v-halfV&&z<v+halfV),v+halfV];
 const pieces=[];let changed=false;
 for(let j=1;j<vc.length;j++)for(let i=1;i<uc.length;i++){
  const u0=uc[i-1],u1=uc[i],v0=vc[j-1],v1=vc[j],mx=(u0+u1)/2,mz=(v0+v1)/2;
  const tier=mz>4.5&&mz<21.3&&courses.find(([a,b])=>mx>a&&mx<b),top=tier?Math.min(highY,tier[2]):highY;
  if(top<highY-.00001)changed=true;
  if(top<=lowY+.00001)continue;
  const r=new Float32Array(row);
  for(let k=0;k<3;k++){
   r[12+k]+=row[au.i+k]*(mx-u)/au.u+row[av.i+k]*(mz-v)/av.v;
   r[au.i+k]*=(u1-u0)/(2*halfU);r[av.i+k]*=(v1-v0)/(2*halfV);
  }
  r[13]=(top+lowY)/2;r[5]=Math.sign(row[5])*(top-lowY);pieces.push(r);
 }
 return changed?pieces:null;
}

function fit(key,data,spatial,geometry){
 const link=linkShape(key);
 if((fixed15(key)&&!roof15.has(key))||link){
  if(data.length!==28||data[21]!== (link?25:15))throw Error('Unexpected combined science facade');
  const keep=[],v=geometry.v;
  for(let i=0;i<v.length;i+=24){
   if(link){
    const tri=[0,8,16].map(k=>Array.from(v.subarray?v.subarray(i+k,i+k+8):v.slice(i+k,i+k+8)));
    for(const t of cutLink(tri))for(const p of t)keep.push(...p);
   }else{
    if(combined15.has(key)&&Math.min(v[i+1],v[i+9],v[i+17])>=22.75)continue;
    let tris=[[0,8,16].map(k=>Array.from(v.slice(i+k,i+k+8)))];
    for(const crop of terraces)tris=tris.flatMap(t=>outsideTerrace(t,crop));
    for(const t of tris)for(const p of t)keep.push(...p);
   }
  }
  if(!keep.length)return {geometry,data:new Float32Array(),spatial:new Float32Array(),count:0};
  if(keep.length===v.length&&keep.every((n,i)=>n===v[i]))return null;
  const mesh={...geometry,v:Float32Array.from(keep)};
  return {geometry:mesh,data,spatial:Y.Visibility.prepare(data,mesh),count:1};
 }
 const changes=new Map();
 for(let i=0;i<data.length;i+=28){
  const id=data[i+21],height=data[i+13];
  if(id!==15&&id!==25&&id!==26)continue;
  const old=id===15&&(roof15.has(key)||key==='v30-cyl8_1'&&height>22.8)||
   (id===25||id===26)&&(roofComponent(key)||key==='cyl8_1'&&height>22.0);
  if(old){changes.set(i,[]);continue;}
  const row=data.subarray(i,i+28);
  if((id===25||id===26)&&key.startsWith('v19-')){
   const steps=steppedEnds(row);
   if(steps){changes.set(i,steps);continue;}
  }
  if(id===15){
   const cropped=bayRows(row);
   if(cropped.length!==1||cropped[0]!==row){
    changes.set(i,cropped);continue;
   }
  }
  if(id===25&&(key==='box'||key==='recessFrametrue')&&row[14]>197&&row[14]<252){
   const mid=linkDist(row[12],row[14]),axis=row[0]-row[2]*(linkSW[0]-linkNW[0])/(linkSW[1]-linkNW[1]);
   if(mid-Math.abs(axis)/2>=-.0001){changes.set(i,[]);continue;}
   if(key==='box'&&mid+Math.abs(axis)/2>0&&Math.abs(axis)>2){
    const r=new Float32Array(row),fraction=Math.min(1,.5-mid/Math.abs(axis)),offset=Math.sign(axis)*(fraction-1)*.5;
    for(let j=0;j<3;j++){r[12+j]+=r[j]*offset;r[j]*=fraction;}
    changes.set(i,[r]);continue;
   }
  }
 }
 if(!changes.size)return null;
 let count=data.length/28;for(const repl of changes.values())count+=repl.length-1;
 const next=new Float32Array(count*28),bounds=new Float32Array(count*5);let src=0,dst=0;
 for(const [i,repl] of changes){
  next.set(data.subarray(src,i),dst);bounds.set(spatial.subarray(src/28*5,i/28*5),dst/28*5);
  dst+=i-src;src=i+28;
  for(const r of repl){next.set(r,dst);bounds.set(Y.Visibility.prepare(r,geometry),dst/28*5);dst+=28;}
 }
 next.set(data.subarray(src),dst);bounds.set(spatial.subarray(src/28*5),dst/28*5);
 return {geometry,data:next,spatial:bounds,count};
}
function eastLink(engine){
 const walls=new G.Geometry(),roofs=new G.Geometry(),windows=new G.Geometry(),metal=new G.Geometry();
 const pos=(u,t,h,out=0)=>{
  const W=M.lerp(linkNW,linkSW,t),E=M.lerp(linkNE,linkSE,t);
  return [W[0]+(E[0]-W[0])*u+out,h,W[1]+(E[1]-W[1])*u-.046*out];
 };
 const split=.28;
 for(const [a,b,h,levels,bays] of [[0,split,7.85,2,2],[split,1,11.55,3,4]]){
  roofs.quad(pos(0,a,h),pos(0,b,h),pos(1,b,h),pos(1,a,h));
  walls.quad(pos(1,b,0),pos(1,a,0),pos(1,a,h),pos(1,b,h));
  for(let j=0;j<levels;j++)for(let i=0;i<bays;i++){
   const l=a+(b-a)*(i+.085)/bays,r=a+(b-a)*(i+.915)/bays,low=j*3.65+.85,high=low+2.20;
   const rect=(g,t0,t1,y0,y1,offset)=>g.quad(pos(1,t1,y0,offset),pos(1,t0,y0,offset),pos(1,t0,y1,offset),pos(1,t1,y1,offset));
   rect(windows,l,r,low,high,.025);
   for(let k=0;k<=4;k++){const t=l+(r-l)*k/4;rect(metal,t-.0011,t+.0011,low-.04,high+.04,.050);}
   for(const y of [low,high-.50,high])rect(metal,l-.0011,r+.0011,y-.035,y+.035,.050);
  }
 }
 walls.quad(pos(0,0,0),pos(0,0,7.85),pos(1,0,7.85),pos(1,0,0));
 walls.quad(pos(1,1,0),pos(1,1,11.55),pos(0,1,11.55),pos(0,1,0));
 // Actual roof step. The western headwall closes the retained taller roof.
 walls.quad(pos(0,split,7.85),pos(1,split,7.85),pos(1,split,11.55),pos(0,split,11.55));
 for(const [a,b,h] of [[0,split,7.85],[split,(235-linkNW[1])/(linkSW[1]-linkNW[1]),11.55]]){
  walls.quad(pos(0,b,h),pos(0,a,h),pos(0,a,24),pos(0,b,24));
 }
 for(const [name,mesh,color,mat] of [['wall',walls,'#d5d2c5',24],['deck',roofs,'#a39c90',22],['window',windows,'#57676a',28],['frame',metal,'#697674',29]])
  engine.add('science-court-link-'+name,mesh,M.identity(),color,[mat,25,0,.65]);
}
// Endpoints are the lower eave in campus metres. Runs are sufficiently short
// to retain the masonry cheeks and terrace breaks seen from the street.
// The order of endpoints puts the upper terrace to the left in plan.
const runs=[
 // Owner, photographed elevation, start, finish, eave, rise, horizontal run, window bays.
 [15,'south',[250.7,343.1],[292.9,340.8],22.72,6.5,4.40,10],
 [15,'court',[250.2,298.7],[291.2,296.4],22.72,5.8,4.30,10],
 [15,'west-south',[233.55,295.3],[235.25,326.3],13.93,4.35,3.50,8],
 [15,'west-north',[231.6,239.5],[234.2,284.1],22.73,7.1,4.35,11],
 [15,'east-south',[299.3,331.5],[297.5,298.2],13.93,4.32,3.5,9],
 [15,'east-north',[301.0,290.0],[299.6,266.7],22.73,6.0,4.05,6],
 [15,'north',[291.9,229.7],[249.1,232.0],22.72,6.2,4.30,10],
 // South side of No. 2 is identifiable by the adjoining five short roof bands;
 // east side looks back over the lawn and the low link to the north.
 ...Y.ScienceTwoUpperEaves.runs,
 [26,'north',[406.5,240.3],[371.7,242.1],22.72,6.15,4.24,9],
 // A single west-facing run is seen end-on behind the stepped south gable.
 [25,'western-return',[351.1,266.5],[352.25,290.3],22.72,6.15,4.05,6]
];
function emit(engine){
 eastLink(engine);terraceDecks(engine);
 const owners=new Map();
 for(const [id,label,a,b,eave,rise,run,bays] of runs){
  let parts=owners.get(id);
  if(!parts){parts={};for(const k of ['roof','tiles','cheeks','soffit','glass','sashes'])parts[k]=new G.Geometry();owners.set(id,parts);}
  const length=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/length,dz=(b[1]-a[1])/length;
  const at=(u,y,v)=>[a[0]+dx*u+dz*v,y,a[1]+dz*u-dx*v];
  function quad(part,p,q,r,s){parts[part].quad(at(...p),at(...q),at(...r),at(...s));}
  function box(part,l,r,bottom,top,near,far){
   const a=[l,bottom,near],b=[r,bottom,near],c=[r,bottom,far],d=[l,bottom,far];
   const A=[l,top,near],B=[r,top,near],C=[r,top,far],D=[l,top,far];
   quad(part,A,B,C,D);quad(part,d,c,b,a);quad(part,a,b,B,A);quad(part,b,c,C,B);quad(part,c,d,D,C);quad(part,d,a,A,D);
  }
  const eastCorner=id===26&&(label==='south'||label==='east');
  const ridge=eave+rise,roofAt=(v)=>eave+v*rise/run,inner=eastCorner?Y.ScienceTwoUpperEaves.depth(label):run+1.75,base=eave-.44;
  quad('roof',[0,eave,0],[length,eave,0],[length,ridge,run],[0,ridge,run]);
  quad('roof',[0,ridge,run],[length,ridge,run],[length,ridge,inner],[0,ridge,inner]);
  quad('cheeks',[0,base,inner],[0,ridge,inner],[length,ridge,inner],[length,base,inner]);
  if(eastCorner){
   Y.ScienceTwoUpperEaves.build(parts,label,at,length,eave,rise,run,bays);
  }else{
   box('soffit',0,length,eave-.43,eave-.005,0,inner);
   // An overhanging eave and close-set white cantilever beams frame the tiled band.
   for(let i=0;i<=2*bays;i++){
    const x=.25+(length-.5)*i/(2*bays);
    box('soffit',x-.075,x+.075,eave-.70,eave-.42,.10,1.58);
   }
   for(const x of [0,length-.26]){
    const xs=[x,x+.26],back=inner+.10;
    for(const u of xs){
     const pts=[[u,eave-.55,-.16],[u,eave+.50,-.16],[u,ridge+.62,run],[u,ridge+.36,back],[u,base,back]];
     const face=u===xs[0]?pts:pts.reverse();
     for(let i=2;i<face.length;i++)parts.cheeks.tri(at(...face[0]),at(...face[i-1]),at(...face[i]));
    }
    quad('cheeks',[x,eave+.50,-.16],[x+.26,eave+.50,-.16],[x+.26,ridge+.62,run],[x,ridge+.62,run]);
    quad('cheeks',[x,ridge+.62,run],[x+.26,ridge+.62,run],[x+.26,ridge+.36,back],[x,ridge+.36,back]);
    quad('cheeks',[x,eave-.55,-.16],[x+.26,eave-.55,-.16],[x+.26,eave+.50,-.16],[x,eave+.50,-.16]);
   }
  }
  const first=.18*run,last=.84*run,step=length/bays,width=Math.min(1.74,step*(eastCorner?.36:.47));
  function strip(k,l,r,v0,v1,lift){quad(k,[l,roofAt(v0)+lift,v0],[r,roofAt(v0)+lift,v0],[r,roofAt(v1)+lift,v1],[l,roofAt(v1)+lift,v1]);}
  // Continuous tile rolls between the window stacks, with real relief at grazing angles.
  for(let x=.32;x<length-.28;x+=.29){
   const onWindow=Math.abs((x%step)-step/2)<width/2+.07;
   for(const [v0,v1] of onWindow?[[0,first-.07],[last+.07,run]]:[[0,run]]){
    quad('tiles',[x-.047,roofAt(v0)+.003,v0],[x,roofAt(v0)+.066,v0],[x,roofAt(v1)+.066,v1],[x-.047,roofAt(v1)+.003,v1]);
    quad('tiles',[x,roofAt(v0)+.066,v0],[x+.047,roofAt(v0)+.003,v0],[x+.047,roofAt(v1)+.003,v1],[x,roofAt(v1)+.066,v1]);
   }
  }
  for(let i=0;i<bays;i++){
   const x=(i+.5)*step,l=x-width/2,r=x+width/2;
   strip('glass',l,r,first,last,.070);
   for(const u of [l,r])strip('sashes',u-.038,u+.038,first-.04,last+.04,.098);
   for(let j=0;j<=4;j++){const v=first+(last-first)*j/4;strip('sashes',l-.04,r+.04,v-.045,v+.045,.100);}
  }
 }
 for(const [id,parts] of owners)for(const [name,colour,mat] of [
  ['roof','#75625e',2],['tiles','#8e7770',2],['cheeks','#d1cebf',24],['soffit','#d6d6c9',24],
  ['glass','#596c70',28],['sashes','#778084',29],['lining','#b0a795',24]
 ])if(parts[name])engine.add('science-court-'+id+'-'+name,parts[name],M.identity(),colour,[mat,id,0,.7]);
}
Y.ScienceCourtRoofs={handles,fit,emit};
})(YY);
