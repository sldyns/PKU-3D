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

// The finance office hangs its eight gold characters on a low north-facing wing.
// Two 2013 streetside photographs constrain its projection and the east return.
// The measured lettering advances are paired with fitted, flared stroke outlines.
const northHost=[[355.205,423.713],[341.017,424.768]],northDepth=3.65,backOverlap=.08;
const northLength=Math.hypot(northHost[1][0]-northHost[0][0],northHost[1][1]-northHost[0][1]);
const northAlong=northHost[0].map((v,i)=>(northHost[1][i]-v)/northLength);
const northOut=[-northAlong[1],northAlong[0]];
function atDepth(p,dist){return p.map((v,i)=>v+dist*northOut[i]);}
const northAnnexFootprint=[atDepth(northHost[0],northDepth),atDepth(northHost[1],northDepth),
 atDepth(northHost[1],-backOverlap),atDepth(northHost[0],-backOverlap)];
const northLettersMM=[
 [2462,78],[2424,104],[2424,96],[2623,135],[2637,152],[863,204],[863,191],[920,157],[991,152],[982,100],
 [996,104],[749,183],[702,174],[745,165],[631,87],[583,83],[583,70],[650,126],[721,209],[735,209],[2694,52],
 [2666,48],[2680,22],[2694,22],[2817,91],[2874,70],[2855,96],[2865,222],[2884,191],[2884,204],[2836,178],
 [2846,222],[2675,183],[2704,174],[2694,196],[2680,222],[2666,222],[2675,87],[2827,204],[2694,165],
 [2694,87],[2865,170],[2827,100],[2704,61],[4629,204],[4582,235],[4615,161],[4705,122],[4634,135],[4696,87],
 [4805,78],[4743,65],[4829,43],[4919,126],[4923,174],[4909,170],[4596,274],[4582,274],[4914,65],[4990,39],
 [4506,204],[4487,283],[4468,204],[4459,100],[4416,143],[4416,126],[4435,96],[4492,152],[4511,283],
 [4454,178],[5075,248],[4919,296],[5042,204],[5075,196],[4919,309],[2168,300],[2134,330],[2106,309],
 [1935,265],[1907,291],[1907,283],[2087,287],[2049,235],[2035,248],[2021,248],[2030,200],[1826,187],
 [1845,161],[1954,74],[1968,87],[1954,83],[2025,52],[2035,4],[2054,9],[2068,52],[2068,183],[2267,196],
 [2244,226],[2149,330],[2035,209],[2035,183],[2044,157],[2063,204],[2092,278],[2054,213],[2035,61],
 [4810,304],[4691,374],[4772,261],[4791,261],[4810,287],[4710,387],[4691,387],[896,348],[901,391],[873,370],
 [735,357],[716,383],[702,378],[740,243],[707,243],[721,222],[735,222],[735,270],[726,109],[740,122],
 [726,122],[792,91],[802,39],[816,39],[825,57],[920,343],[939,374],[920,391],[711,339],[773,265],[802,96],
 [825,248],[740,335],[802,243],[844,257],[911,300],[877,278],[887,287],[925,261],[3809,191],[3752,187],
 [3785,157],[3799,157],[4003,9],[3951,43],[3984,9],[3970,83],[4008,200],[3965,200],[4003,230],[4217,243],
 [4240,213],[4240,226],[4226,378],[4259,343],[4259,357],[4193,330],[4169,352],[4003,396],[4013,430],
 [3961,430],[3899,317],[3795,330],[3799,309],[3870,222],[3866,213],[3747,365],[3761,365],[3799,217],
 [3766,239],[3970,313],[4008,322],[4169,239],[4231,317],[3970,391],[3965,339],[4008,343],[3965,226],
 [2637,361],[2661,335],[2723,348],[2751,278],[2647,270],[2666,248],[2879,291],[2898,265],[2898,278],
 [2789,278],[2908,391],[2922,361],[2931,374],[2813,357],[2789,374],[2784,452],[2794,478],[2751,478],
 [2756,374],[2756,343],[2784,348],[2595,452],[2552,478],[2500,370],[2462,326],[2438,317],[2457,287],
 [2476,213],[2452,204],[2466,178],[2523,222],[2490,178],[2628,222],[2628,235],[2590,383],[2628,343],
 [2604,387],[2561,326],[2585,478],[2500,326],[2552,304],[2509,243],[2519,304],[3221,413],[3140,317],
 [3154,313],[3325,396],[3306,357],[3320,357],[3306,409],[3368,365],[3353,374],[3353,365],[3372,357],
 [3534,404],[3505,374],[3524,365],[3501,422],[3581,461],[3595,435],[3595,448],[3557,461],[3429,439],
 [3463,483],[3420,483],[3368,448],[3268,426],[3254,483],[3297,470],[3297,483],[3263,435],[3249,404],
 [3273,404],[3382,413],[3467,417],[3391,435],[3377,422],[3415,413],[3434,435],[3249,335],[3254,374],
 [3240,374],[3282,183],[3268,157],[3278,157],[3287,230],[3444,252],[3425,274],[3410,317],[3439,291],
 [3444,304],[3292,278],[3282,296],[3249,183],[3292,148],[3121,135],[3145,109],[3202,9],[3145,9],[3145,0],
 [3230,48],[3254,35],[3330,130],[3330,157],[3387,135],[3444,4],[3410,30],[3429,4],[3444,130],[3591,178],
 [3614,148],[3614,161],[3453,139],[3448,161],[3453,222],[3496,200],[3482,235],[3463,339],[3501,365],
 [3477,383],[3278,322],[3278,343],[3278,270],[3282,252],[3287,122],[3297,74],[3410,157],[3415,130],
 [3453,200],[3486,326],[3273,313],[3278,209],[3268,83],[3301,165],[3334,187],[3448,343],[3444,361],
 [3415,187],[3444,191],[3297,183],[3406,196],[3301,204],[1428,309],[1598,361],[1423,335],[1399,404],
 [1442,478],[1395,483],[1376,304],[1214,317],[1233,291],[1210,43],[1191,52],[1191,43],[1238,83],[1257,70],
 [1323,170],[1328,130],[1380,209],[1589,96],[1651,74],[1651,87],[1627,330],[1627,339],[1418,348],[1390,335],
 [1380,291],[1409,287],[1532,70],[1537,130],[2272,391],[2239,404],[2225,387],[2144,496],[2187,487],
 [2187,496],[2149,439],[2087,374],[1878,361],[1874,400],[1859,400],[1850,265],[1826,309],[1836,265],
 [1874,330],[2215,357],[2191,309],[2206,304],[2272,370],[1855,357],[2120,387],[1897,339],[2125,378],
 [2168,361],[2073,422],[2044,409],[2059,404],[2078,452],[2044,496],[2021,496],[1987,417],[1964,383],
 [1978,383],[1983,439],[1926,496],[1907,496],[588,413],[621,387],[778,409],[1010,457],[1029,430],[1029,439],
 [840,435],[811,430],[844,474],[821,500],[787,500],[588,404],[270,126],[247,109],[261,87],[304,100],
 [285,78],[379,74],[403,113],[417,200],[403,200],[375,409],[394,357],[389,404],[342,357],[266,439],
 [275,496],[237,500],[394,104],[432,83],[270,287],[266,252],[43,287],[33,317],[24,304],[138,326],[152,309],
 [38,100],[9,130],[0,113],[152,178],[175,39],[142,78],[161,43],[157,204],[180,448],[147,500],[190,474],
 [166,500],[157,335],[157,135]
];
const northLetterFaces=[
 0,1,2,1,0,3,1,3,4,5,6,7,8,9,10,7,8,5,9,8,7,11,12,13,14,15,16,17,14,13,18,11,19,15,14,17,12,11,18,12,17,13,
 20,21,22,22,23,20,24,25,26,27,28,29,30,27,31,32,33,34,32,34,35,35,36,32,21,20,37,27,30,28,38,34,33,
 33,32,39,39,37,40,28,30,41,38,33,30,37,39,32,31,38,30,37,20,40,42,41,30,40,20,43,41,42,26,24,40,43,
 26,42,24,25,24,43,44,45,46,47,48,49,50,51,52,53,54,55,45,56,57,44,48,47,58,52,59,54,53,59,56,45,44,
 59,53,58,48,44,46,50,52,58,51,47,49,47,51,50,60,61,62,63,64,65,65,66,63,62,67,60,61,60,68,67,64,63,
 69,67,62,64,67,69,70,71,72,72,73,70,71,70,74,75,76,77,78,79,80,79,78,81,82,83,84,85,86,87,88,89,90,
 91,88,92,91,93,94,95,96,97,76,75,98,79,81,77,82,84,99,85,87,100,89,88,91,101,94,95,95,97,102,103,77,81,
 102,99,85,102,85,100,93,91,92,99,102,104,75,77,103,99,104,82,91,94,105,102,100,95,75,103,104,94,101,105,
 82,104,103,95,100,101,106,107,108,108,109,110,107,106,111,107,111,112,106,108,110,113,114,115,116,117,118,
 119,120,121,119,121,122,120,119,123,124,125,126,127,124,128,128,129,130,131,132,133,116,118,134,
 120,123,134,135,123,119,125,124,127,136,130,137,113,131,133,138,116,134,134,123,138,139,135,119,
 130,127,128,116,138,115,137,135,139,127,130,136,115,138,113,139,136,137,114,113,133,140,135,137,
 131,113,141,135,140,142,141,113,143,142,140,144,144,141,143,143,142,144,145,146,147,147,148,145,
 149,150,151,152,149,153,154,153,155,156,157,158,159,160,161,162,159,163,164,165,166,167,168,169,
 154,170,171,172,169,168,168,173,172,146,174,175,150,149,152,176,155,177,178,155,153,178,157,156,
 160,159,179,180,164,166,168,167,181,175,169,172,153,154,152,157,178,153,164,180,182,181,167,176,
 169,175,174,162,178,156,182,180,181,146,145,174,162,156,179,177,182,181,171,174,145,159,162,179,
 154,171,145,177,162,163,170,154,183,182,177,163,155,183,154,177,181,176,155,176,183,184,185,186,
 187,188,189,190,191,192,191,190,193,194,195,196,197,194,198,199,200,201,202,184,186,191,193,189,
 195,194,197,202,199,201,202,186,203,187,189,193,204,197,198,199,202,198,203,187,193,204,198,202,
 204,203,193,203,204,202,205,206,207,208,209,210,211,212,213,214,215,216,216,217,214,218,219,220,
 219,218,221,206,205,222,223,208,210,215,211,213,211,215,214,224,219,221,205,207,223,211,214,225,
 208,223,207,225,214,224,226,223,210,219,224,214,223,226,221,226,224,221,227,228,229,230,231,232,
 231,230,233,234,235,236,236,237,234,238,239,240,239,238,241,242,243,244,243,242,245,246,247,248,
 233,249,250,251,252,253,254,251,227,227,229,255,231,233,256,235,234,257,239,241,258,243,245,241,
 246,248,259,252,251,254,250,255,256,249,233,260,257,234,261,262,258,241,241,245,262,261,246,259,
 255,254,227,250,256,233,259,257,261,258,262,261,249,260,259,254,255,250,246,261,262,257,259,260,
 263,264,265,266,267,268,269,270,271,272,273,274,275,272,276,267,266,277,278,279,280,281,282,283,
 284,281,285,278,286,287,288,287,286,289,290,291,290,289,292,293,294,295,296,293,297,298,299,300,
 301,302,303,304,305,263,264,263,305,306,263,277,269,271,307,272,275,273,278,280,308,282,281,284,
 286,308,309,287,288,310,290,292,311,294,293,296,299,298,312,302,301,313,305,304,237,263,314,304,
 315,269,307,306,275,276,286,278,308,316,284,285,317,287,318,310,288,311,297,292,296,319,237,304,
 277,307,306,306,276,314,309,316,285,292,310,311,310,292,297,237,319,320,263,306,314,309,308,316,
 310,297,321,301,320,319,307,277,315,287,317,278,322,321,297,320,301,303,277,266,315,323,317,318,
 321,322,324,313,301,300,325,315,266,325,323,318,298,322,312,300,301,298,323,325,266,325,318,324,
 322,298,324,325,324,298,326,327,328,329,330,331,332,333,334,335,336,337,338,335,339,340,341,342,
 343,344,345,327,346,347,330,329,348,333,332,349,335,338,336,350,342,351,344,343,352,346,327,326,
 348,329,349,351,332,350,341,338,339,352,343,353,349,328,348,332,326,349,338,341,340,351,352,353,
 349,326,328,342,350,340,351,353,326,332,351,326,354,355,356,357,358,359,360,357,361,362,363,364,
 365,366,367,366,365,368,369,370,371,356,372,354,358,357,360,362,364,373,366,368,373,372,369,371,
 374,360,361,368,362,373,362,368,375,372,356,369,376,374,361,362,375,361,369,356,377,377,376,361,
 377,361,375,376,377,356,378,379,380,379,378,381,381,382,383,379,381,383,384,385,386,385,384,387,
 387,388,389,385,387,389,390,391,392,393,394,395,394,393,396,397,398,399,399,400,397,391,390,401,
 396,392,394,398,397,396,390,392,397,392,396,397,402,403,404,405,406,407,408,409,410,411,412,413,
 412,411,414,415,416,417,418,407,419,409,408,419,420,412,414,420,415,417,419,408,418,412,420,421,
 405,407,418,421,420,417,406,405,404,403,421,417,404,405,402,421,403,402,422,423,424,425,422,426,
 427,428,429,428,427,430,431,432,433,434,431,435,436,437,438,435,436,439,422,425,423,428,430,434,
 432,431,440,437,436,435,439,425,426,434,430,440,434,439,426,431,434,440,439,434,435
];
const northLetterRims=[
 [4,1,2,0,3],[5,6,7,9,10,8],[19,18,12,17,15,16,14,13,11],
 [36,32,37,21,22,23,20,43,25,26,41,28,29,27,31,38,34,35],[30,42,24,40,39,33],
 [57,45,46,48,49,51,52,59,54,55,53,58,50,47,44,56],[68,61,62,69,64,65,66,63,67,60],[74,71,72,73,70],
 [98,76,77,79,80,78,81,103,82,83,84,99,85,86,87,100,101,105,91,89,90,88,92,93,94,95,96,97,102,104,75],
 [112,107,108,109,110,106,111],
 [133,114,115,116,117,118,134,120,121,122,119,139,136,127,125,126,124,128,129,130,137,140,144,141,131,132],
 [113,143,142,135,123,138],
 [172,175,146,147,148,145,154,152,150,151,149,153,157,158,156,179,160,161,159,163,182,164,165,166,180,181,168,173],
 [176,183,170,171,174,169,167],[162,178,155,177],
 [184,185,186,203,187,188,189,191,192,190,193,204,197,195,196,194,198,199,200,201,202],
 [222,206,207,208,209,210,226,224,225,211,212,213,215,216,217,214,219,220,218,221,223,205],
 [251,227,228,229,255,256,231,232,230,233,260,257,235,236,237,234,261,258,239,240,238,241,243,244,242,245,262,246,247,248,259,249,250,254,252,253],
 [237,305,264,265,263,277,267,268,266,323,317,278,279,280,308,316,284,282,283,281,285,309,286,288,311,290,291,289,292,296,294,295,293,297,322,312,299,300,313,302,303,320],
 [301,298,325,315,269,270,271,307,306,275,273,274,272,276,314,304,319],[321,310,287,318,324],
 [347,327,328,348,330,331,329,349,333,334,332,350,340,338,336,337,335,339,341,342,351,352,344,345,343,353,326,346],
 [354,355,356,376,374,360,358,359,357,361,362,363,364,373,366,367,365,368,375,377,369,370,371,372],
 [383,379,380,378,381,382],[389,385,386,384,387,388],[401,391,392,394,395,393,396,398,399,400,397,390],
 [417,403,404,406,407,419,409,410,408,418,405,402,421,412,413,411,414,420,415,416],
 [436,439,425,423,424,422,426,434,428,429,427,430,440,432,433,431,435,437,438]
];

function financeNorth(engine){
 const [x,z]=northAnnexFootprint[0],root=M.transform([x,0,z],[1,1,1],-Math.atan2(northAlong[1],northAlong[0]));
 const depth=northDepth+backOverlap,w=northLength,h=4.50,brick='#a09a96',coping='#858685',metal='#656763';
 function box(a,y,b,v,t,u,colour,mat){
  const pose=M.multiply(root,M.transform([a,y,b],[v,t,u],0));
  engine.add('teaching90-north-annex-box',cube,pose,colour,[mat,90,0,0]);
 }
 // The photographed north wall is uninterrupted; its window is on the east return.
 box(w/2,(h-.06)/2,-.10,w,h+.06,.20,brick,1);
 box(w-.10,(h-.06)/2,-(depth+.20)/2,.20,h+.06,depth-.20,brick,1);
 const start=.60,end=2.87,sill=1.04,head=2.76,jamb=(b0,b1,y0,y1)=>
  box(.10,(y0+y1)/2,-(b0+b1)/2,.20,y1-y0,b1-b0,brick,1);
 jamb(.20,start,-.06,h);jamb(end,depth,-.06,h);
 jamb(start,end,-.06,sill);jamb(start,end,head,h);
 const sw=end-start,sh=head-sill,middle=(start+end)/2,centre=(sill+head)/2;
 box(.17,centre,-middle,.065,sh,sw,'#69817f',28);
 for(const y of [sill,head,head-.38])box(.088,y,-middle,.065,.063,sw+.07,metal,29);
 for(let i=0;i<=4;i++)box(.087,centre,-start-sw*i/4,.065,sh,.054,metal,29);
 for(let i=0;i<=12;i++)box(.01,centre,-start-sw*i/12,.035,sh,.024,metal,29);
 box(w/2,h+.005,-depth/2,w+.09,.11,depth+.09,coping,24);
 // Narrow rails follow the top of the visible front and east return.
 for(const y of [h+.115,h+.32]){
  box(w/2,y,-.09,w-.13,.027,.030,metal,29);
  box(.085,y,-depth/2,.03,.027,depth-.12,metal,29);
 }
 for(let i=0;i<=9;i++)box(.085+(w-.17)*i/9,h+.19,-.09,.029,.26,.03,metal,29);
 for(let i=1;i<=3;i++)box(.085,h+.19,-.09-(depth-.18)*i/3,.03,.26,.03,metal,29);
 const letters=new G.Geometry();
 const front=northLettersMM.map(([a,b])=>[.13+a*.001,3.13+b*.001,.036]);
 const back=front.map(([a,b])=>[a,b,.0035]);
 for(let i=0;i<northLetterFaces.length;i+=3){
  letters.tri(front[northLetterFaces[i]],front[northLetterFaces[i+1]],front[northLetterFaces[i+2]]);
 }
 for(const ring of northLetterRims){
  for(let i=0;i<ring.length;i++){
   const a=ring[i],b=ring[(i+1)%ring.length];
   letters.quad(back[a],back[b],front[b],front[a]);
  }
 }
 engine.add('teaching90-north-finance-name',letters,root,'#f1ce83',[43,90,0,0]);
}

function model(spec){
 const keys=new Set(['v30-box',spec===three?'v30-recessFrametrue':'v30-recessFramefalse']);
 return {
  handles:key=>keys.has(key),
  fit(key,data,spatial,geometry){return keys.has(key)?keepOtherRows(data,spatial,geometry,(a,i)=>oldWindow(spec,key,a,i)):null;},
  emit(engine){drawWindows(spec,engine);if(spec===three){roofThree(engine);southPorches(engine);}else financeNorth(engine);}
 };
}
Y.TeachingThreeCourt=model(three);
Y.TeachingFourCourt=Object.assign(model(four),{northAnnexFootprint});
})(YY);
