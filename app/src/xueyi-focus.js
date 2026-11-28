/* Xueyi's south entrance, registered to the frontal April 2026 photograph.
   The 2023 east view resolves the separate open supports under its roof letters. */
(function(Y){
 'use strict';
 const {M,Geo,Building053:model}=Y;
 const face='053-face-2-box',portal='053-face-2-053-south-glazed-portal-';
 const eastLabels='053-east-transom-labels-plane';
 // A native rebuild and a prepared scene may use different atlas coordinates.
 // Fingerprint transforms, color and material/owner while retaining each UV.
 const sources=new Map([
  [face,[315,2520714963,83377396]],[portal+'box',[46,3365513457,1653704461]],
  [portal+'plane',[2,298152833,3172953421]],[eastLabels,[2,1207979354,1253541259]]
 ]);
 function fingerprint(data){
  const words=new Uint32Array(data.buffer,data.byteOffset,data.length);
  let hash=2166136261;
  for(let r=0;r<words.length;r+=28)for(let j=0;j<24;j++)hash=Math.imul(hash^words[r+j],16777619);
  return hash>>>0;
 }
 const centre=model.W/2,front=model.D-model.I,windowX=centre-32.20;
 const a=model.world(0,0),b=model.world(1,0),angle=Math.atan2(a[1]-b[1],b[0]-a[0]);
 function south(x,y,z,w,h,d){
  const p=model.world(centre+x,front+z);
  return M.transform([p[0],y,p[1]],[w,h,d],angle);
 }
 function east(x,y,z,w,h,d){
  const p=model.world(model.W-model.I+z,model.D/2-x);
  return M.transform([p[0],y,p[1]],[w,h,d],angle+Math.PI/2);
 }
 // Contours in the project's 256 by 64 atlas cells, in image pixels.
 // The two existing transparent type faces remain the front of each letter.
 // Only the short red metal returns behind them require new triangles.
 const letters=[
  [
   [14,32,15,32,18,24,23,26,23,25,34,25,34,24,37,24,38,20,39,20,39,17,40,17,39,13,43,13,43,14,46,15,46,18,41,22,41,24,42,23,50,23,54,27,54,30,49,30,49,31,46,31,46,32,43,32,44,29,45,29,45,26,22,28,21,32,19,33,18,36,15,35],
   [15,41,31,39,30,36,32,35,33,36,35,34,35,32,31,33,31,34,25,34,23,31,29,31,29,30,34,30,34,29,39,29,42,32,41,35,38,35,37,37,35,37,36,39,45,38,45,37,51,37,51,38,54,39,53,42,43,41,43,42,37,42,37,54,36,54,34,59,31,59,30,56,26,53,26,51,31,52,32,51,32,42,24,43,24,44,17,44,17,43,15,43],
   [22,16,25,16,25,17,28,18,28,24,24,23,23,19,22,19],
   [30,14,34,15,35,18,36,18,34,23,30,19],
   [76,35,101,33,101,32,106,32,106,31,115,31,115,32,118,33,117,37,102,36,102,37,92,37,92,38,86,38,86,39,78,39,76,37],
   [138,36,141,33,143,33,151,25,151,23,153,22,155,16,156,16,155,13,156,12,159,12,160,14,162,14,161,18,164,19,167,23,169,23,170,25,172,25,172,26,184,31,183,33,171,33,165,27,165,25,159,20,157,22,157,24,161,24,162,25,162,29,167,29,169,31,169,34,167,35,167,38,166,38,165,42,168,39,171,39,173,41,173,43,167,45,167,47,172,48,175,51,175,55,171,55,167,51,162,49,153,58,151,58,150,55,149,55,150,51,151,51,151,34,150,34,150,32,148,32,147,34,141,36,141,37,138,37],
   [152,29,152,31,161,30,161,29,157,28,156,25],
   [155,34,155,36,156,35,162,35,163,36,163,33],
   [155,38,155,41,156,41,156,40,161,40,162,37,161,38],
   [155,43,155,50,160,49,160,47,157,47,156,44,163,45,164,44,164,43,161,43,161,42],
   [202,32,203,32,205,26,216,27,216,26,219,26,219,18,216,15,216,13,222,13,224,15,223,23,228,19,228,16,232,16,234,18,233,21,231,21,228,24,225,24,225,25,240,24,244,28,243,31,238,31,236,33,233,33,235,28,223,28,223,29,208,30,208,34,207,34,207,36,205,38,202,37],
   [204,53,218,52,218,48,212,48,211,47,213,45,218,45,218,41,215,42,214,41,211,32,220,32,220,31,223,31,223,30,229,30,230,32,232,32,232,34,229,36,228,40,223,40,224,42,223,42,223,44,229,43,230,46,223,48,223,51,235,50,235,51,238,52,238,55,223,54,223,55,213,55,213,56,209,56,208,57,208,56,204,55],
   [210,19,213,19,213,20,216,21,216,25,215,26,210,22],
   [217,34,217,38,221,38,221,37,225,36,225,34]
  ],
  [
   [4,42,5,42,5,40,6,40,7,36,8,36,8,34,10,33,10,31,11,31,11,29,10,29,9,25,8,25,8,23,7,23,7,21,5,20,5,17,10,17,10,18,11,18,11,20,12,20,12,22,13,22,13,24,15,25,15,23,16,23,17,19,19,18,19,17,23,17,24,19,22,20,22,22,21,22,20,26,19,26,19,28,18,28,18,32,19,32,20,36,22,37,22,39,23,39,24,43,18,43,18,41,17,41,16,37,15,37,15,35,13,36,13,38,12,38,12,40,11,40,11,42,10,42,10,43,4,43],
   [26,18,27,18,27,17,31,17,31,36,32,36,32,38,38,38,38,36,39,36,39,17,43,17,43,18,44,18,44,37,43,37,43,40,40,42,40,43,36,43,36,44,34,44,34,43,30,43,28,40,27,40,27,38,26,38],
   [48,17,64,17,64,22,53,22,53,27,63,27,63,32,53,32,53,38,64,38,64,39,65,39,65,43,48,43],
   [74,17,79,17,80,19,81,19,81,21,82,21,82,23,83,23,83,25,85,26,85,24,86,24,86,22,87,22,87,20,88,20,88,18,89,18,89,17,94,17,94,20,93,20,92,24,90,25,90,27,89,27,88,31,87,31,87,43,82,43,82,32,81,32,81,30,80,30,79,26,77,25,77,23,76,23,75,19,74,19],
   [96,17,100,17,100,18,101,18,101,43,96,43],
   [112,22,113,22,113,20,115,19,115,18,117,18,117,17,124,17,124,18,126,18,127,20,128,20,129,25,124,25,124,24,123,24,123,22,118,22,118,23,117,23,117,25,118,25,118,26,124,27,124,28,126,28,128,31,129,31,130,36,129,36,129,40,126,42,126,43,122,43,122,44,120,44,120,43,116,43,116,42,114,42,114,40,113,40,113,39,112,39,112,34,117,34,117,37,118,37,118,38,122,39,122,38,124,38,124,34,123,34,123,33,118,32,118,31,116,31,116,30,114,30,113,26,112,26],
   [133,17,137,17,137,18,138,18,138,27,145,27,145,18,146,18,146,17,150,17,150,43,145,43,145,32,138,32,138,43,133,43],
   [154,18,155,18,155,17,159,17,159,43,154,43],
   [169,18,170,18,170,17,186,17,186,18,187,18,187,22,181,22,181,43,176,43,176,22,169,22],
   [185,41,186,41,186,38,187,38,187,35,188,35,188,32,189,32,189,29,190,29,190,26,191,26,191,23,192,23,193,18,194,18,194,17,198,17,198,18,199,18,199,20,200,20,200,23,201,23,201,26,202,26,202,29,203,29,203,32,204,32,204,35,205,35,205,38,206,38,207,43,202,43,202,42,201,42,200,37,192,37,192,39,191,39,191,42,190,42,190,43,185,43],
   [194,29,194,33,198,33,198,30,197,30,197,27,196,27,196,26,195,26,195,29],
   [209,17,213,17,214,19,215,19,215,21,216,21,217,25,218,25,218,27,219,27,219,29,220,29,220,31,222,32,222,17,226,17,226,43,221,43,221,41,219,40,219,38,218,38,217,34,216,34,216,32,215,32,215,30,213,29,213,43,209,43],
   [230,25,231,25,231,22,235,19,235,18,237,18,237,17,244,17,244,18,246,18,248,21,249,21,250,25,245,26,243,22,238,22,237,24,236,24,236,26,235,26,235,34,236,34,236,36,238,37,238,38,244,38,244,37,245,37,245,34,240,34,240,29,250,29,250,40,248,41,248,42,246,42,246,43,242,43,242,44,234,42,233,40,232,40,232,38,231,38,231,36,230,36]
  ]
 ];
 const signs=[
  {y:4.28,z:.385,w:6.62,h:.91},{y:3.63,z:.395,w:6.12,h:.73}
 ];
 function letterReturns(){
  const geometry=new Geo.Geometry();
  for(let j=0;j<letters.length;j++){
   const {y,z,w,h}=signs[j];
   for(const path of letters[j]){
    for(let i=0;i<path.length;i+=2){
     const k=(i+2)%path.length;
     const x1=(path[i]/256-.5)*w,y1=y+(.5-path[i+1]/64)*h;
     const x2=(path[k]/256-.5)*w,y2=y+(.5-path[k+1]/64)*h;
     geometry.quad([x1,y1,z-.001],[x2,y2,z-.001],[x2,y2,z-.069],[x1,y1,z-.069]);
    }
   }
  }
  return geometry;
 }
 function emit(engine,cube=Geo.box()){
  const key='xueyi179-focus-cladding-box';
  const box=(x,y,z,w,h,d,color,mat=24)=>engine.add(key,cube,south(x,y,z,w,h,d),color,[mat,179,0,0]);
  const ebox=(x,y,z,w,h,d,color)=>engine.add(key,cube,east(x,y,z,w,h,d),color,[24,179,0,0]);
  // Narrow recessed joints are real gaps between panels. The original masonry
  // behind them remains intact. The split runs stop at the photographed windows.
  const sheet=['#d4d4cd','#cccdc8','#d0d1cd','#cbccc7'];
  function panels(left,right,levels,variant=0){
   for(let i=1;i<levels.length;i++){
    const lo=levels[i-1],hi=levels[i];
    box((left+right)/2,(hi+lo)/2,.096,right-left-.014,hi-lo-.012,.13,sheet[(i+variant)%sheet.length]);
   }
  }
  const sideLevels=[.85,1.58,2.18,2.86,3.52,4.10,4.72,5.37,5.83];
  for(const side of [-1,1]){
   const strip=(l,r,levels,variation=0)=>panels(side<0?-r:l,side<0?-l:r,levels,variation);
   strip(2.88,windowX-.93,sideLevels);
   strip(windowX+.93,8.01,sideLevels,2);
   strip(windowX-.93,windowX+.93,[.85,1.37,1.77],1);
   strip(windowX-.93,windowX+.93,[3.28,3.56],1);
   strip(windowX-.93,windowX+.93,[5.12,5.53,5.83],1);
   // The OIR photograph resolves the broad clad cheek outside the narrow
   // outer pier. The next grey-brick window belongs to the long hall.
   for(let i=1;i<sideLevels.length;i++){
    const lo=sideLevels[i-1],hi=sideLevels[i];
    box(side*8.45,(lo+hi)/2,.44,1.09,hi-lo-.016,1.01,sheet[i%4]);
   }
   box(side*9.004,6.27,.65,.010,.022,1.625,'#b0b2ad');
  }
  panels(-2.90,2.90,[5.12,5.82],2);
  box(0,6.27,1.466,18,.022,.013,'#b0b2ad');
  // Rigid silver rails behind the individual red characters. The transom
  // below has three panes. Glazed leaves close beneath its lower crossbar.
  for(const y of [3.50,3.72,4.45])box(0,y,.283,6.02,.038,.065,'#9b9e98');
  box(0,4.61,.074,5.80,.075,.11,'#c6c8be');
  box(0,3.39,.077,5.80,.11,.11,'#c6c8be');
  for(const x of [-.91,.91])box(x,3.04,.065,.055,.65,.095,'#c1c4ba');
  for(const x of [-1.91,1.91])box(x,1.79,.066,.064,1.87,.095,'#c8c9c0');
  // The three small notice panels are visible on the right stone pier.
  box(3.96,2.51,.650,.75,.40,.030,'#c3b999');
  box(3.96,2.62,.671,.73,.115,.020,'#a7473d');
  box(3.96,2.12,.650,.70,.18,.030,'#9ba78d');
  // The east letters stand above the existing short canopy on open rails.
  for(const y of [5.69,5.96])ebox(0,y,1.55,5.63,.046,.072,'#61695f');
  for(const x of [-2.27,-.77,.77,2.27])ebox(x,5.78,1.55,.048,.44,.072,'#626a61');
  engine.add('xueyi179-focus-letter-returns',letterReturns(),south(0,0,0,1,1,1),'#993b35',[24,179,0,0]);
 }
 function fit(key,source,spatial,geometry){
  if(!sources.has(key))return null;
  const [initial,oldHash,newHash]=sources.get(key),input=fingerprint(source);
  const count=source.length/28;
  if(input===newHash&&count===initial+(key===eastLabels?2:0))return null;
  if(input!==oldHash||count!==initial)throw Error('Unexpected Xueyi frontage rows in '+key);
  const data=new Float32Array(source.length+(key===eastLabels?56:0));data.set(source);
  function assign(i,transform){data.set(transform,i*28);}
  function row(i){
   const r=source.subarray(i*28,i*28+28),p=model.local([r[12],r[14]]);
   return [p[0]-centre,r[13],p[1]-front,Math.hypot(r[0],r[2]),r[5],Math.hypot(r[8],r[10])];
  }
  if(key===face){
   // Four rows of glazing were already divided by DiningSouthFacades.
   // Resize the complete frames, glass, muntins and sills together.
   for(const [first,last,cx,lo,hi,newLo,newHi] of [
    [147,155,-windowX,1.26,3.26,1.77,3.28],[156,163,-windowX,3.65,5.47,3.56,5.12],
    [164,172, windowX,1.26,3.26,1.77,3.28],[173,180, windowX,3.65,5.47,3.56,5.12]
   ]){
    const sx=1.86/2.60,sy=(newHi-newLo)/(hi-lo);
    for(let i=first;i<=last;i++){
     const [x,y,z,w,h,d]=row(i);
     assign(i,south(cx+(x-cx)*sx,newLo+(y-lo)*sy,z,w*sx,h*sy,d));
    }
   }
   for(const i of [307,308]){const [x,y,z,w,h,d]=row(i);assign(i,south(x,3.42,z,1.85,.24,d));}
   // Keep the single original closed glass plane. The old uninterrupted
   // front muntins become upper supports, then two lower door meeting stiles.
   for(let i=294;i<=296;i++)assign(i,south((i-295)*1.93,4.255,-.08,.046,1.73,.085));
   assign(297,south(0,2.71,-.045,5.77,.077,.10));
  }else if(key===portal+'box'){
   for(let i=0;i<24;i++){
    const [x,y,z,w,h,d]=row(i),moved=Math.abs(x)>5?7.53:3.96;
    assign(i,south(Math.sign(x)*moved,y,z,w,h,d));
   }
   assign(24,south(0,5.48,.13,5.83,.70,.30));
   assign(25,south(-2.88,2.985,.054,.065,4.27,.11));
   assign(26,south(0,1.78,.059,.062,1.86,.11));
   assign(27,south(2.88,2.985,.054,.065,4.27,.11));
   assign(28,south(0,2.71,.063,5.80,.078,.12));
   // April coverage resolves the panel fascia from soffit to upper bead.
   // Its top is partially screened by leaves. The height is a conservative fit.
   assign(29,south(0,6.41,.65,18,1.18,1.62));
   assign(30,south(0,7.025,.65,18.04,.052,1.66));
   for(let i=31;i<=37;i++)assign(i,south((i-34)*2,6.41,1.463,.016,1.18,.008));
  }else if(key===portal+'plane'){
   for(const [i,{y,z,w,h}] of signs.entries())assign(i,south(0,y,z,w,h,1));
  }else{
   // The photograph reads 出口 on the left, 入口 on the right, with the
   // same green/yellow label vocabulary as the historic east doorway.
   for(const [target,sourceRow,x] of [[2,1,-1.90],[3,0,1.89]]){
    data.set(source.subarray(sourceRow*28,(sourceRow+1)*28),target*28);
    assign(target,south(x,2.92,.114,.88,.23,1));
   }
  }
  if(fingerprint(data)!==newHash)throw Error('Incomplete Xueyi frontage fit in '+key);
  return {data,count:data.length/28,geometry,spatial:Y.Visibility.prepare(data,geometry)};
 }
 Y.XueyiFocus={emit,handles:key=>sources.has(key),fit};
})(YY);
