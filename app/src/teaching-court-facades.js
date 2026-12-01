/* PKU's 2018 completion photograph looks along the west elevation of No. 4
 * and the north elevation of No. 3. Centre lights and short side transoms
 * follow the photographed fifth floor. Distances and sash openings are fits. */
(function (Y) {
'use strict';
const M=Y.M,G=Y.Geo,top=14.865875;
const three={owner:91,start:[313.95676,458.04538],step:[4.0023,-.14433],count:8,
 angle:Math.atan2(-.03604,-.99935),width:3.52};
const four={owner:90,start:[341.04890,426.42809],step:[.25340,3.40927],count:6,
 angle:Math.atan2(-.99725,.07413),width:2.72};
const cube=G.box();
function keepOtherRows(source,spatial,geometry,matches){
 const removed=[];
 for(let i=0;i<source.length;i+=28)if(matches(source,i))removed.push(i/28);
 if(!removed.length)return null;
 const count=source.length/28-removed.length,data=new Float32Array(count*28),bounds=new Float32Array(count*5);
 let first=0,cursor=0;
 for(const stop of [...removed,source.length/28]){
  data.set(source.subarray(first*28,stop*28),cursor*28);
  bounds.set(spatial.subarray(first*5,stop*5),cursor*5);
  cursor+=stop-first;first=stop+1;
 }
 return {geometry,data,spatial:bounds,count};
}
// Select by building, elevation, level and source component. All lower-floor
// glazing, sills, inscriptions and the independently modelled corner survive.
function oldWindow(spec,key,a,i){
 if(a[i+21]!==spec.owner)return false;
 const x=a[i+12],y=a[i+13],z=a[i+14],onSide=spec===three?
  x>313&&x<343&&z>456&&z<459:
  x>340&&x<343&&z>425&&z<445;
 if(!onSide)return false;
 if(Math.abs(y-top)<.012){
  if(key==='v30-box')return a[i+20]===5;
  return key===(spec===three?'v30-recessFrametrue':'v30-recessFramefalse');
 }
 return spec===four&&key==='v30-box'&&a[i+20]===9&&Math.abs(y-top-.59855)<.012&&Math.abs(a[i+5]-.048)<.003;
}
function windowMeshes(width,openSide,style){
 const glass=new G.Geometry(),metal=new G.Geometry();
 const sill=-.935,head=.935,bar=.066,side=width*.22,transom=.53;
 function box(g,x,y,z,w,h,d,tilt=0){
  const cs=Math.cos(tilt),sn=Math.sin(tilt);
  for(let i=0;i<cube.v.length;i+=8){
   const yy=cube.v[i+1]*h,zz=cube.v[i+2]*d,n=cube.v.slice(i+3,i+6);
   g.vertex([x+cube.v[i]*w,y+cs*yy-sn*zz,z+sn*yy+cs*zz],
    [n[0],cs*n[1]-sn*n[2],sn*n[1]+cs*n[2]],cube.v.slice(i+6,i+8));
  }
 }
 const outer=width/2;
 for(const x of [-outer,outer])box(metal,x,0,.025,bar,head-sill,.095);
 for(const y of [sill,head])box(metal,0,y,.025,width,bar,.095);
 if(style==='end'){
  box(glass,0,0,-.013,width-.035,head-sill-.035,.05);
  box(metal,0,0,.025,bar,head-sill,.095);
  box(metal,0,transom,.025,width,bar,.095);
  return {glass,metal};
 }
 const inner=outer-side;
 box(glass,0,0,-.025,inner*2,head-sill,.05);
 for(const sign of [-1,1]){
  const x=sign*(outer-side/2);
  box(metal,sign*inner,0,.025,bar,head-sill,.095);
  box(metal,x,transom,.025,side,bar,.095);
  box(glass,x,(head+transom)/2,-.025,side-.03,head-transom-.035,.05);
  const angle=openSide===sign?-.18:0,span=transom-sill-.095;
  const y=transom-.045-span/2*Math.cos(angle),z=.018-span/2*Math.sin(angle);
  box(glass,x,y,z,side-.065,span,.035,angle);
  for(const j of [-1,1])box(metal,x+j*(side-.076)/2,y,z+.012,.035,span,.052,angle);
  box(metal,x,y-span/2*Math.cos(angle),z-span/2*Math.sin(angle),side-.045,.045,.052,angle);
 }
 return {glass,metal};
}
function drawWindows(spec,engine){
 const base='teaching'+spec.owner+'-court-',shapes=new Map();
 function place(part,form,frame,open,style){
  const key=part+'-'+open;
  if(!shapes.has(key))shapes.set(key,windowMeshes(form,open,style));
  const {glass,metal}=shapes.get(key);
  engine.add(base+key+'-glass',glass,frame,'#7c9294',[5,spec.owner,0,.7]);
  engine.add(base+key+'-metal',metal,frame,'#59615c',[9,spec.owner,0,.7]);
 }
 for(let i=0;i<spec.count;i++){
  const x=spec.start[0]+i*spec.step[0],z=spec.start[1]+i*spec.step[1];
  // The sixth west bay is partly behind a tree. Keep that sash closed.
  const open=spec===four?([0,1,0,-1,1,0][i]):0;
  place('clerestory',spec.width,M.transform([x,top,z],[1,1,1],spec.angle),open);
 }
 if(spec===four){
  // The end wall is in deep shade in the completion view. Only its single
  // white-storey opening is resolved; the short north side has no stock row.
  place('north-end',1.66,M.transform([346.04,top,424.292],[1,.91,1],spec.angle-Math.PI/2),0,'end');
  for(let i=0;i<spec.count;i++)for(const y of [8.302575,11.584225]){
   for(const sign of [-1,1]){
    const t=i+sign*.18072,x=spec.start[0]+t*spec.step[0]-.037,z=spec.start[1]+t*spec.step[1]+.0028;
    engine.add(base+'paired-sash',cube,M.transform([x,y,z],[.042,1.78,.063],spec.angle),'#89918b',[9,90,0,.7]);
   }
  }
 }
}
function roofThree(engine){
 // These five light rectangular projections recur in the 2019, 2022, 2025
 // and January 2026 aerials. Their function and height are unmeasured.
 const angle=.03604,origin=[328.30,464.10],cs=Math.cos(angle),sn=Math.sin(angle);
 const pos=(x,z)=>[origin[0]+cs*x+sn*z,origin[1]-sn*x+cs*z];
 // A contact strip follows the retained, slightly curved stock roof slope.
 const levels=[[-3.1,16.78],[-1.55,16.89],[0,17.01],[1.55,17.15],[3.1,17.30]];
 const base=new G.Geometry(),half=9.45;
 const pt=(x,z,y)=>{const p=pos(x,z);return[p[0],y,p[1]];};
 for(let j=1;j<levels.length;j++){
  const [a,ay]=levels[j-1],[b,by]=levels[j],h=.16;
  base.quad(pt(-half,a,ay+h),pt(-half,b,by+h),pt(half,b,by+h),pt(half,a,ay+h));
  for(const sign of [-1,1]){
   const v=[pt(sign*half,a,ay-.04),pt(sign*half,b,by-.04),pt(sign*half,b,by+h),pt(sign*half,a,ay+h)];
   if(sign===1)v.reverse();base.quad(...v);
  }
 }
 for(const [z,y] of [levels[0],levels.at(-1)]){
  const q=[pt(-half,z,y-.04),pt(-half,z,y+.16),pt(half,z,y+.16),pt(half,z,y-.04)];
  if(z>0)q.reverse();base.quad(...q);
 }
 engine.add('teaching91-court-roof-curb',base,M.identity(),'#555956',[29,91,0,0]);
 for(let i=-2;i<=2;i++){
  const [x,z]=pos(i*3.89,0),frame=M.transform([x,17.58,z],[1.25,1.02,3.35],angle);
  engine.add('teaching91-court-roof-upstands',cube,frame,'#898a7d',[29,91,0,0]);
  engine.add('teaching91-court-roof-caps',cube,M.transform([x,18.12,z],[1.33,.08,3.45],angle),'#c3c0ae',[29,91,0,0]);
 }
}
const southDoors=[
 {name:'southwest',foot:[299.904,485.654],head:[299.819,484.355],landing:.64,base:.293,
  width:2.34,porch:3.70,depth:3.94,canopy:true},
 {name:'southeast',foot:[347.799,482.078],head:[347.705,480.790],landing:.15,base:.175,
  width:2.24,porch:2.86,depth:2.58,canopy:false}
];
// The 2013 south street views show a stone ramp beside the southwest steps.
// Its turn and foot follow OSM way 1159607773. Widths and rail heights are fits.
function southwestRamp(engine,root,s,deck){
 const west=1.47,east=2.71,turn=.18,end=3.41,foot=.265;
 const stone=new G.Geometry(),rails=new G.Geometry();
 function slab(left,right,near,far,upper,lower){
  const a=[left,upper,near],b=[right,upper,near],c=[right,lower,far],d=[left,lower,far];
  const bed=p=>[p[0],-.08,p[2]];
  stone.quad(a,d,c,b);
  for(const [p,q] of [[a,b],[b,c],[c,d],[d,a]])stone.quad(p,q,bed(q),bed(p));
 }
 slab(s.width/2,east,-s.landing,turn,deck,deck);
 slab(west,east,turn,end,deck,foot);
 // Two metal tubes and three posts on the stair-facing side. The upper
 // return ends clear of the eastward passage across the level threshold.
 const railX=west+.035;
 const height=z=>deck+(foot-deck)*(z-turn)/(end-turn);
 function pipe(z0,y0,z1,y1,radius){
  const dy=y1-y0,dz=z1-z0,len=Math.hypot(dy,dz);
  const rim=(z,y,i)=>{
   const angle=i*Math.PI/4,side=radius*Math.sin(angle);
   return [railX+radius*Math.cos(angle),y-side*dz/len,z+side*dy/len];
  };
  for(let i=0;i<8;i++)rails.quad(rim(z0,y0,i+1),rim(z0,y0,i),rim(z1,y1,i),rim(z1,y1,i+1));
 }
 const begin=.35,finish=end-.03;
 for(const z of [begin,(begin+finish)/2,finish])pipe(z,height(z),z,height(z)+.84,.025);
 for(const h of [.65,.84])pipe(begin,height(begin)+h,finish,height(finish)+h,.024);
 engine.add('teaching91-southwest-ramp',stone,root,'#b7b5ac',[24,91,0,.5]);
 engine.add('teaching91-southwest-rail',rails,root,'#7e8b87',[9,91,0,.5]);
}
function southPorches(engine){
 // Both exterior stair centre lines are mapped. The university names both
 // south entrances. The leaf proportions and small unmeasured risers are fits.
 const rise=.12;
 for(const s of southDoors){
  const dx=s.foot[0]-s.head[0],dz=s.foot[1]-s.head[1],run=Math.hypot(dx,dz);
  const angle=Math.atan2(dx,dz),root=M.transform([s.head[0],0,s.head[1]],[1,1,1],angle);
  const prefix='teaching91-'+s.name+'-',doorZ=-s.landing,deck=s.base+4*rise;
  function box(key,x,y,z,w,h,d,colour,mat){
   const frame=M.multiply(root,M.transform([x,y,z],[w,h,d],0));
   engine.add(prefix+key,cube,frame,colour,[mat,91,0,.5]);
  }
  for(let i=0;i<4;i++){
   const end=run*(1-i/4),start=run*(1-(i+1)/4),top=s.base+rise*(i+1);
   box('step',0,(top-.08)/2,(start+end)/2,s.width,top+.08,end-start,'#b7b5ac',24);
  }
  box('landing',0,(deck-.08)/2,doorZ/2,s.width,deck+.08,s.landing,'#b7b5ac',24);
  if(s.name==='southwest')southwestRamp(engine,root,s,deck);
  const clear=s.porch-.38,head=deck+2.72;
  box('glazing',0,(deck+head)/2,doorZ-.065,clear,head-deck,.06,'#76888a',5);
  for(const scale of [-.5,-.31,0,.31,.5])box('sash',scale*clear,(deck+head)/2,doorZ-.005,.056,head-deck,.10,'#5e6662',9);
  for(const y of [deck+.038,head-.48,head])box('sash',0,y,doorZ-.005,clear,.062,.10,'#5e6662',9);
  for(const side of [-1,1]){
   box('handle',side*.12,deck+1.15,doorZ+.066,.025,.32,.048,'#676d68',9);
   box('jamb',side*(s.porch/2-.09),head/2,doorZ-.08,.18,head,.34,'#d0cfc2',10);
   box('return',side*(s.porch/2-.07),head/2,doorZ-s.depth/2,.14,head,s.depth,'#b6b2a6',1);
  }
  // At the southwest corner the west return continues past the old rectangular
  // body. Close its rear return as well as the glazed front of the vestibule.
  box('back',0,head/2,doorZ-s.depth+.06,s.porch,head,.12,'#b6b2a6',1);
  const over=s.canopy?.56:.16;
  box('hood',0,head+.103,doorZ+(over-s.depth)/2,s.porch+2*over,.24,s.depth+over,'#d8d7ca',10);
 }
}

function model(spec){
 const keys=new Set(['v30-box',spec===three?'v30-recessFrametrue':'v30-recessFramefalse']);
 return {
  handles:key=>keys.has(key),
  fit(key,data,spatial,geometry){return keys.has(key)?keepOtherRows(data,spatial,geometry,(a,i)=>oldWindow(spec,key,a,i)):null;},
  emit(engine){drawWindows(spec,engine);if(spec===three){roofThree(engine);southPorches(engine);}}
 };
}
Y.TeachingThreeCourt=model(three);
Y.TeachingFourCourt=model(four);
})(YY);
