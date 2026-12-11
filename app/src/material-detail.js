// Metric surface detail for the existing material families. This is a shading
// description, not a claim about an unmeasured building's construction. Preserve
// the full-resolution atlas and offline source in materials.js; tile ribs remain
// geometry, while material 25 supplies only the clay's fine surface texture.
// Material uplift: porous lime, masonry and unglazed clay keep distinct
// reflectance and fine relief; original tint and physical tile geometry remain.
// Roughness values are restrained display fits, not measured building samples.
// Inject after the renderer's noise, filteredNoise and bump helpers.
YY.SURFACE_DETAIL_END=125;
{
const shoreFunctions=`
// Three photographed segments of way/1165051996. Measure from its centre
// line in metres so both soil margins follow the bends on the existing ground.
float westShoreSegmentDistance2(vec2 p,vec2 a,vec2 b){
 vec2 ab=b-a,offset=p-a;
 vec2 delta=offset-ab*clamp(dot(offset,ab)/dot(ab,ab),0.,1.);
 return dot(delta,delta);
}
void westShoreSoil(vec2 p,float dist,inout vec3 base){
 const vec2 a=vec2(-150.259,-164.886),b=vec2(-145.033,-178.266);
 const vec2 c=vec2(-140.370,-182.918),d=vec2(-130.480,-186.816);
 float distance2=min(westShoreSegmentDistance2(p,a,b),
                     min(westShoreSegmentDistance2(p,b,c),westShoreSegmentDistance2(p,c,d)));
 if(distance2>10.24)return;
 // Bare, compacted soil beside the flush edging breaks up into grass and
 // humus. Taper before the two end sections, where the reference runs out.
 float ends=min(dot(p-a,normalize(b-a)),dot(p-d,normalize(c-d)));
 float reach=smoothstep(0.,1.8,ends)*(1.-smoothstep(30.,55.,dist));
 float mottle=filteredNoise(p*.86+vec2(14.,7.));
 float clump=filteredNoise(p*5.1),grain=filteredNoise(p*39.);
 float width=.22+.91*mottle,edge=sqrt(distance2)-1.;
 float grassIslands=.38*(clump-.5)+.14*(grain-.5);
 float cover=1.-smoothstep(width-.30,width+.24,edge+grassIslands);
 // Keep the filtered ground grain and local daylight response under the
 // looser shoulders. Break the turf into patches beyond the compacted lip.
 float grit=.82+.18*grain,grass=smoothstep(.10,.68,edge)*clump;
 vec3 earth=dot(base,vec3(.2126,.7152,.0722))*vec3(1.07,.94,.78)*grit;
 base=mix(base,earth,reach*cover*(1.-.76*grass));
}`;
const paintFunctions=`
// Cumulative length of yellow paint in the photographed Old Chemistry frontage.
// Integrating across a pixel preserves the gaps at walking distance and their
// average coverage when several dashes project into the same pixel.
float chemistryPaintLength(float station){
 float s=clamp(station,0.,25.4); // Nine 1.4 m dashes on a 3 m pitch.
 return floor(s/3.)*1.4+min(mod(s,3.),1.4);
}
float chemistryCentreLine(vec2 p,float dist){
 // The 5.5 m street edge and centre stripe occupy about 550 and 11 pixels
 // on the same scanline of the 2023 image. Length and spacing are fitted.
 const vec2 northEnd=vec2(203.167,192.456),southEnd=vec2(206.216,245.175);
 vec2 axis=normalize(southEnd-northEnd),offset=p-northEnd;
 vec2 local=vec2(dot(offset,vec2(axis.y,-axis.x)),dot(offset,axis)-11.);
 vec2 pixel=max(fwidth(local),vec2(.0001));
 if(abs(local.x)>.055+.5*pixel.x||local.y<-.5*pixel.y||local.y>25.4+.5*pixel.y)return 0.;
 float stripe=clamp((.055+.5*pixel.x-abs(local.x))/pixel.x,0.,min(1.,.11/pixel.x));
 float halfPixel=.5*pixel.y;
 float dashes=(chemistryPaintLength(local.y+halfPixel)-chemistryPaintLength(local.y-halfPixel))/pixel.y;
 return stripe*clamp(dashes,0.,1.)*(1.-smoothstep(70.,110.,dist));
}`;
const shoreFinish=`
 if(mat==0.&&uSeason<2.5&&dist<55.&&
    vWorld.x> -153.5&&vWorld.x< -127.2&&vWorld.z> -190.1&&vWorld.z< -161.6)
  westShoreSoil(vWorld.xz,dist,base);`;
const paintFinish=`
  // Restrict the paint to the original unpicked campus asphalt. The mask is
  // world-aligned so adjacent triangles see the same stripe at their seam.
  if(dist<110.&&vWorld.x>200.&&vWorld.x<209.&&vWorld.z>200.&&vWorld.z<232.&&
     vId==0.&&all(lessThan(abs(vColor.rgb-vec3(154.,159.,150.)/255.),vec3(.001)))){
   float paint=chemistryCentreLine(vWorld.xz,dist);
   base=mix(base,vec3(.79,.55,.16)*(1.+.08*grain),.90*paint);
  }`;
YY.materialDetailSource=({soil,asphalt,onlyMat=null,skipMats=null})=>{
const m=onlyMat===null?null:Number(onlyMat);
const has=(...ids)=>m===null?(skipMats?ids.some(id=>!skipMats.has(id)):true):ids.includes(m);
return `
void campusBoundaryFinish(vec2 st,float dist,inout vec3 base,inout vec3 n,inout float rough){${has(18,21,29)?`
 ${has(21)?`// The south-wall photograph resolves worn stone within a narrow, dark
 // shoulder beside the pointing. Each original stone fan supplies its own rim.
 if(vId==838.&&${m===null?'vMat==21.&&':''}dist<48.){
  float edge=1.-vUV.x,aa=max(fwidth(edge),.0001);
  float lo=.012-.5*aa,span=.13+aa,t=clamp((edge-lo)/span,0.,1.);
  float face=t*t*(3.-2.*t),fade=(1.-smoothstep(.09,.46,aa))*(1.-smoothstep(32.,48.,dist));
  vec2 grainUV=st*1.85;
  float grit=textureGrad(uSurfaceRelief,grainUV,dFdx(grainUV),dFdy(grainUV)).r-.5;
  base*=1.+fade*(.28*grit-.23*(1.-face));
  vec2 slope=-.0035*fade*(6.*t*(1.-t)/span)*vec2(dFdx(vUV.x),dFdy(vUV.x));
  n=bumpWithDerivatives(n,dFdx(vWorld),dFdy(vWorld),slope);
 }`:''}
 // Separate weather responses for identified stonework, painted rails and fired coping.
 if(vColor.a>1.5&&vColor.a<4.5&&dist<85.){
  float fade=1.-smoothstep(48.,85.,dist);
  if(vColor.a<2.5){
   float pores=filteredNoise(st*30.)-.5;
   base*=1.+pores*.12*fade;
   rough=mix(rough,.94,fade);
   n=bump(n,pores*.0014*fade);
  }else if(vColor.a<3.5){
   rough=mix(rough,uWeather==1.?.31:.51,fade);
  }else{
   base*=1.+.075*(filteredNoise(st*15.)-.5)*fade;
   rough=mix(rough,uWeather==1.?.39:.73,fade);
  }
 }`:''}
}${soil&&has(0)?shoreFunctions:''}${asphalt&&has(15)?paintFunctions:''}
void campusMaterialDetail(float mat,vec2 st,float dist,inout vec3 base,inout vec3 n,inout float rough){${has(1,7,10,14,20,21,24,25)?'\n vec2 stDx=dFdx(st),stDy=dFdy(st);':''}${soil&&has(0)?shoreFinish:''}${has(10)?`
 if(mat==10.&&vId==390.&&vUV.x< -19.75&&vUV.x> -24.25){
  // Thin bonding courses remain visible under a broken, patchy lime finish.
  // Clay, stone and pointing share the pass, with a constant tag on each face.
  bool brick=vUV.x> -20.5,bed=abs(vUV.x+21.)<.25,cap=abs(vUV.x+22.)<.25;
  vec3 local=vWorld-vec3(-296.3645,0.,-330.4495);
  vec2 uv=abs(vNormal.y)>.65?local.xz:local.xy+.23*local.zy;
  float grime=filteredNoise(uv*2.7+vec2(.71,3.51)),grit=filteredNoise(uv*18.7);
  if(brick){
   float chip=filteredNoise(uv*35.+vec2(5.,2.));
   float lime=smoothstep(.53,.82,.28*grime+.50*grit+.22*chip+(vUV.y-.5)*.18);
   vec3 fired=mix(vec3(.50,.495,.465),vec3(.59,.575,.535),vUV.y);
   base=mix(fired,vec3(.79,.78,.725),lime);
  }else if(bed)base=mix(vec3(.575,.565,.515),vec3(.72,.71,.65),.35*grime+.65*grit);
  else if(cap)base*=.84+.18*grime+.11*vUV.y;
  else if(vUV.x> -23.5)base=mix(vec3(.27,.25,.19),vec3(.46,.43,.33),.47*grime+.53*vUV.y);
  else base=mix(vec3(.38,.40,.33),vec3(.58,.59,.49),grime);
  base*=.94+.12*grit;rough=uWeather==1.?.61:.91;
 }
 if(mat==10.&&vId==390.&&abs(vUV.x+11.)<.25){
  // The near risers show coarse mottled fracture under a lighter rubbed
  // arris. The chipped toe shelters a much darker pocket on the third step.
  bool face=vUV.y>.5,recess=vUV.y>1.5;
  base*=recess?.71:(face?.86:1.);
  if(dist<35.){
   // The atlas already supplies the mineral grains. Add only decimetre-scale
   // weathering; use a local origin to keep the noise hash off large coordinates.
   vec2 rock=vWorld.xz-vec2(-296.,-314.)+vec2(.31,.88)*vWorld.y;
   vec2 axis=mat2(.81,.59,-.59,.81)*rock;
   float warp=filteredNoise(axis.yx*2.1+vec2(2.7,8.3));
   float mottle=filteredNoise(axis*vec2(3.7,5.1)+vec2(.82,-.49)*warp)-.5;
   base*=1.+(1.-smoothstep(18.,35.,dist))*(face?.27:.12)*mottle;
  }
 }`:''}${has(62)?`
 if(mat==62.){
  // Three unlettered patches in the university tablet photo retain a
  // correlated neighbour at 6 mm and little correlation by 25 mm. Rotate the
  // two mineral fields independently. Integrate out subpixel grains at distance.
  float footprint=max(length(dFdx(st)),length(dFdy(st)));
  float coarse=1.-smoothstep(.004,.019,footprint),fine=1.-smoothstep(.0018,.008,footprint);
  float grain=0.;
  if(coarse>0.){
   vec2 p=mat2(.9703,.2419,-.2419,.9703)*st*69.;
   float value=leafNoise(p)-.5;
   grain=(value-.70*(value*value-.041))*coarse;
   if(fine>0.)grain+=.46*(leafNoise(mat2(.69,-.724,.724,.69)*st*136.)-.5)*fine;
  }
  base*=1.+(vId==195.?(vColor.a==7.?.14:.32):.19)*grain;
  rough=clamp(.76-.10*grain,.65,.85);
 }`:''}${has(61)?`
 if(mat==61.){
  // Metric decking. Filter the narrow board joints and longitudinal fibres
  // separately so that they disappear smoothly as the camera pulls back.
  vec2 p=vUV;float row=floor(p.y/.126),shift=hash(vec2(row,7.1))*3.28;
  vec2 board=vec2((p.x+shift)/3.28,p.y/.126),fw=max(fwidth(p)/vec2(3.28,.126),vec2(.00001));
  vec2 edge=min(fract(board),1.-fract(board)),gap=vec2(.0023/3.28,.0023/.126);
  vec2 cut=(1.-smoothstep(max(vec2(0.),gap-fw*.5),gap+fw*.5,edge))*(1.-smoothstep(.22,1.,fw));
  float seam=max(cut.x,cut.y),fade=1.-smoothstep(.22,1.,fw.y);
  float fibre=filteredNoise(vec2(p.x*2.8+sin(p.y*1.9)*.7,p.y*64.));
  base*=1.+(.135*(hash(floor(board))-.5)+.16*(fibre-.5))*fade-.40*seam;
  rough=mix(.78,.46,clamp(uWeather,0.,1.))+.12*seam;
  if(dist<70.)n=bump(n,-.0022*seam+.0007*fibre*fade);
 }`:''}${has(55,60)?`
#ifdef LINHU_PEBBLES
 if(mat==55.&&(vId==154.||vId==687.)){
  // Rounded, irregularly packed pebbles. Two nearest seed points give the
  // metric bisector, even where three different stones meet in the mortar.
  vec2 uv=mat2(.927,.375,-.375,.927)*vUV;
  vec2 p=uv*vec2(20.,26.)+.35*vec2(sin(uv.y*6.+uv.x*1.6),sin(uv.x*5.-uv.y*1.8));
  vec2 dx=dFdx(p),dy=dFdy(p);
  float fw=max(length(dx),length(dy)),fade=1.-smoothstep(.34,.98,fw);
  rough=.90;
  if(fade>0.){
   vec2 origin=floor(p),f=fract(p),nearVec=vec2(0.),nextVec=vec2(0.),stoneId=origin;
   float first=8.,second=8.;
   for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
    vec2 offset=vec2(i,j),cell=origin+offset;
    vec2 toSeed=offset+.13+.74*vec2(hash(cell+13.7),hash(cell.yx+83.1))-f;
    float dd=dot(toSeed,toSeed);
    if(dd<first){second=first;nextVec=nearVec;first=dd;nearVec=toSeed;stoneId=cell;}
    else if(dd<second){second=dd;nextVec=toSeed;}
   }
   float seam=(second-first)/max(.02,2.*length(nearVec-nextVec)),tone=hash(stoneId+54.8)-.5;
   float rim=min(seam,.57+tone*.14-.80*sqrt(first));
   float face=smoothstep(.016-.32*fw,.084+.32*fw,rim);
   float grain=filteredNoise(vWorld.xz*73.)-.5;
   base*=1.+fade*((face-.76)*.18+face*(.26*tone+.053*grain));
   base.r+=fade*face*tone*.018;base.b-=fade*face*tone*.014;
   rough+=fade*(.047-.075*face);
   vec2 slope=.0023*nearVec*face*fade;
   n=bumpWithDerivatives(n,dFdx(vWorld),dFdy(vWorld),vec2(dot(slope,dx),dot(slope,dy)));
  }
 }else
#endif
 if(mat==55.||mat==60.){
  // Paving uses metric UVs; the tower stone maps one UV row to each
  // photographed course, including the thin bonding rows.
  bool museumGrid=vId==57.,ashlar=mat==60.,hallPaving=vColor.a==12.;
  bool guide=vColor.a==15.&&(vId==77.||vId==88.);
  bool teachingBridge=mat==55.&&vId==92.&&vColor.a==16.;
  vec2 tileSize=guide?vec2(.30):hallPaving?vec2(.36,.187):(museumGrid?vec2(.18):vec2(.60,.30));
  vec2 chart=hallPaving?vUV.yx:vUV;
  // Both April 2018 views show light square centres aligned diagonally
  // across the two offset bridge spans. The pitch is a photograph fit.
  if(teachingBridge){
   chart=.70710678*vec2(vUV.x+vUV.y,vUV.y-vUV.x);
   tileSize=vec2(.42);
  }
  vec2 b=chart/tileSize,fw=max(fwidth(b),vec2(.0001));
  if(!museumGrid&&!guide&&!teachingBridge&&!(mat==55.&&vId==26.))b.x+=mod(floor(b.y),2.)*.5;
  vec2 edge=min(fract(b),1.-fract(b));
  vec2 inner=ashlar?vec2(.018,.029):vec2(.003,.007);
  vec2 outer=ashlar?vec2(.046,.075):vec2(.009,.018);
  vec2 face=smoothstep(inner-fw*.5,outer+fw*.5,edge);
  float fade=1.-smoothstep(.30,1.15,max(fw.x,fw.y)),joint=(1.-face.x*face.y)*fade;
  base*=1.-(ashlar?.29:.24)*joint+.052*(hash(floor(b))-.5)*fade;
  rough=.88+.09*joint;
  if(mat==55.&&!museumGrid&&!guide&&!teachingBridge&&!hallPaving&&vId<.5){
   // Mid-to-far Beijing granite plaza masonry courses and warm mineral grain
   // so open plazas (such as Library East Plaza) stay crisp beyond paver-joint distance.
   vec2 bay=chart/2.4,bfw=max(fwidth(bay),vec2(.0001));
   vec2 bedge=min(fract(bay),1.-fract(bay));
   vec2 bface=smoothstep(vec2(.007)-bfw*.5,vec2(.020)+bfw*.5,bedge);
   float bfade=1.-smoothstep(.25,1.15,max(bfw.x,bfw.y));
   float bjoint=(1.-bface.x*bface.y)*bfade;
   float btone=(hash(floor(bay)+vec2(11.3,5.7))-.5)*bfade;
   float mineral=(filteredNoise(st*.42)-.5)*.075+(filteredNoise(st*2.1)-.5)*.060;
   base*=vec3(1.07,1.01,.90)*(1.-.17*bjoint+.070*btone+mineral);
   rough=clamp(rough+.05*bjoint-.03*btone,.78,.96);
  }
  if(teachingBridge){
   // The rectified daylight photograph resolves variations between stones
   // and within a single stone. All signals affect only reflected albedo.
   vec2 cell=floor(b);
   vec2 seed=vec2(hash(cell+vec2(13.,7.)),hash(cell+vec2(7.,31.)))-.5;
   float weather=hash(cell+vec2(3.,17.))-.5;
   vec2 centered=abs(fract(b)-.5-.10*seed);
   float cloud=filteredNoise(chart*11.)-.5;
   vec2 gritUV=chart*.87;
   float grit=textureGrad(uSurfaceRelief,gritUV,dFdx(gritUV),dFdy(gritUV)).r-.5;
   float footprint=max(fw.x,fw.y);
   float rim=max(centered.x,centered.y)+.08*min(centered.x,centered.y)+.074*cloud;
   float radius=.277+.098*weather;
   float core=1.-smoothstep(radius-.038-.5*footprint,radius+.038+.5*footprint,rim);
   float resolved=1.-smoothstep(.22,.80,footprint);
   float contrast=.23+.11*seed.x;
   base*=1.+resolved*(contrast*(core-.34)-.025+.069*seed.y+.14*cloud+.14*grit);
  }
  if(ashlar)base*=1.+.065*(filteredNoise(st*16.)-.5)*fade;
  if(hallPaving){
   vec2 gritUV=st*.86;
   float grit=textureGrad(uSurfaceRelief,gritUV,dFdx(gritUV),dFdy(gritUV)).r-.5;
   base*=1.+(.12*grit+.10*(hash(floor(b))-.5))*fade;
   rough=.93+(.07*grit+.04*joint)*fade;
  }
  // Differentiate the filtered joint profile analytically. Taking dFdx of
  // joint would differentiate fwidth a second time at grazing step edges.
  vec2 uvDx=dFdx(chart)/tileSize,uvDy=dFdy(chart)/tileSize;
  vec3 pDx=dFdx(vWorld),pDy=dFdy(vWorld);
  if(dist<60.){
   vec2 span=outer-inner+fw,t=clamp((edge-inner+.5*fw)/span,0.,1.);
   vec2 gradient=.0032*fade*face.yx*(6.*t*(1.-t)/span)*(1.-2.*step(vec2(.5),fract(b)));
   n=bumpWithDerivatives(n,pDx,pDy,vec2(dot(gradient,uvDx),dot(gradient,uvDy)));
  }
  if(guide){
   // Four longitudinal ribs per unit. The ends stop short of the tile joint.
   float phase=chart.y*(6.2831853/.075),wave=cos(phase);
   float rib=.5-.5*wave,stop=smoothstep(.018,.048,edge.x);
   float detail=1.-smoothstep(.018,.055,fwidth(chart.y));
   base*=1.+.08*(rib-.5)*stop*detail;
   float slope=.0025*(3.14159265/.075)*sin(phase)*stop*detail;
   n=bumpWithDerivatives(n,pDx,pDy,slope*vec2(dFdx(chart.y),dFdy(chart.y)));
  }
 }`:''}${has(56)?`
 if(mat==56.){
  float fw=max(fwidth(vUV.y),.0001),fade=1.-smoothstep(.35,1.1,fw);
  float joint=(1.-smoothstep(.016,.032+fw,1.-vUV.y))*fade;
  float nose=(1.-smoothstep(.05,.12+fw,vUV.y))*fade;
  float grit=filteredNoise(vWorld.xz*19.)-.5;
  base*=1.-.27*joint+.052*nose+.05*grit;
  rough=.87+.08*joint-.07*nose;
  n=bump(n,.0008*grit-.0024*joint);
 }`:''}${has(15)?`
 if(mat==15.&&vId<.5&&dist<64.){
  float grain=filteredNoise(vWorld.xz*21.)-.5,wear=filteredNoise(vWorld.xz*.27)-.5;
  float patchWear=filteredNoise(vWorld.xz*.055)-.5;
  vec2 aUV=vWorld.xz*.72,adx=dFdx(aUV),ady=dFdy(aUV);
  float nearA=uPass!=3?1.-smoothstep(26.,64.,dist):0.;
  float agg=nearA>0.?textureGrad(uSurfaceRelief,aUV,adx,ady).g-.5:0.;
  bool isAsphaltBody=all(lessThan(abs(vColor.rgb-vec3(154.,159.,150.)/255.),vec3(.004)));
  if(isAsphaltBody){
   base*=vec3(.73,.745,.775)*(.97+.095*patchWear+.090*wear+.075*grain+.11*agg*nearA);
   rough=clamp(.68+.12*wear+.06*patchWear+.06*grain,.56,.92);
  }else{
   base*=.96+.065*grain+.045*agg*nearA;
   rough=clamp(.70+.09*wear+.05*grain,.58,.88);
  }
  if(uPass!=3&&dist<64.){
   n=bump(n,nearA*agg*(isAsphaltBody?.0028:.0014));
  }${asphalt?paintFinish:''}
 }`:''}${has(7)?`
 if(mat==7.&&uPass!=3&&dist<62.){
  vec2 pUV=st*.75,pdx=stDx*.75,pdy=stDy*.75;
  vec2 tileGrid=st/vec2(.44,.22),tFw=max(fwidth(tileGrid),vec2(.0001));
  tileGrid.x+=.5*mod(floor(tileGrid.y),2.);
  vec2 tileEdge=min(fract(tileGrid),1.-fract(tileGrid));
  vec2 tileFace=smoothstep(vec2(.006)-.5*tFw,vec2(.018)+.5*tFw,tileEdge);
  float tileFade=1.-smoothstep(.28,1.05,max(tFw.x,tFw.y));
  float joint=(1.-tileFace.x*tileFace.y)*tileFade;
  float tileTone=(hash(floor(tileGrid))-.5)*tileFade;
  float nearP=1.-smoothstep(28.,62.,dist);
  float microUV=nearP>0.?textureGrad(uSurfaceRelief,pUV,pdx,pdy).r-.5:0.;
  base*=vec3(.93,.91,.87)*(1.+.075*tileTone+.095*microUV*nearP)*(1.-.16*joint);
  rough=clamp(.78+.10*joint+.08*microUV*nearP,.64,.93);
  if(dist<50.)n=bump(n,.0012*microUV*nearP-.0018*joint);
 }`:''}${has(0)?`
 if(mat==0.&&uPass!=3&&uSeason<=2.5){
  float hillSlope=smoothstep(.018,.13,1.-clamp(n.y,0.,1.));
  if(hillSlope>.001){
   float humus=filteredNoise(vWorld.xz*.75);
   base=mix(base,base*vec3(.78,.73,.58)*(.86+.28*humus),hillSlope*.42);
   rough=clamp(rough+.05*hillSlope,.74,.97);
  }
  if(dist<65.){
   float fadeT=1.-smoothstep(32.,65.,dist),fadeBump=1.-smoothstep(18.,44.,dist);
   vec2 gR1=mat2(.80,-.60,.60,.80)*vWorld.xz,gR2=mat2(.9238795,.3826834,-.3826834,.9238795)*vWorld.xz,gR3=mat2(.50,-.8660254,.8660254,.50)*vWorld.xz;
   float clover=filteredNoise(gR1*.44)-.5;
   float tufts=filteredNoise(gR2*4.6)-.5;
   float blades=dist<40.?filteredNoise(gR3*16.)-.5:0.;
   base*=1.+fadeT*(.11*clover+.11*tufts+.09*blades);
   base+=fadeT*vec3(.012,.020,-.010)*clover;
   rough=clamp(.88-.08*tufts*fadeT,.76,.96);
   if(dist<44.)n=normalize(mix(n,bump(n,(tufts*.0011+blades*.0006)*fadeBump),fadeBump));
  }
 }`:''}${has(18)?`
 if(mat==18.&&dist<56.){
  // Existing 240 x 74 mm brick course, with a narrow recessed mortar bed.
  // Take derivatives before staggering: row boundaries must not inflate the
  // footprint and erase the neighbouring courses.
  vec2 b=st/vec2(.24,.074),fw=max(fwidth(b),vec2(.0001));
  b.x+=mod(floor(b.y),2.)*.5;
  vec2 edge=min(fract(b),1.-fract(b));
  vec2 face=smoothstep(vec2(.012,.033)-fw*.5,vec2(.023,.054)+fw*.5,edge);
  float fade=1.-smoothstep(.35,1.5,max(fw.x,fw.y));
  float joint=face.x*face.y,variation=mix(.5,hash(floor(b)),fade);
  float patina=filteredNoise(st*.53),grain=filteredNoise(st*19.);
  vec3 brick=base*(.950+.105*(variation-.5)-.035*(patina-.5));
  // Mortar inherits the local masonry colour rather than painting all walls
  // with one green-grey joint colour.
  base=mix(brick,base*.70,(1.-joint)*fade);
  base*=vec3(1.+.028*(variation-.5),1.,1.-.022*(variation-.5));
  rough=mix(.78+(grain-.5)*.08,.96,(1.-joint)*fade);
  float height=joint*.0030*fade+(grain-.5)*.00035;
  vec3 detail=bump(n,height);
  n=normalize(mix(n,detail,1.-smoothstep(24.,38.,dist)));
 }`:''}${has(19)?`
 if(mat==19.&&dist<56.){
  vec2 t=st/vec2(.235,.34),fw=max(fwidth(t),vec2(.0001)),q=fract(t);
  float fade=1.-smoothstep(.35,1.7,max(fw.x,fw.y));
  float gutter=.5+.5*cos(q.x*6.2831853);
  // A smooth overlap at both ends of a course prevents a discontinuous bump
  // impulse at fract() wrap. Existing physical tile meshes use material 25.
  float lip=1.-smoothstep(.015,.06+fw.y,min(q.y,1.-q.y));
  float variation=mix(.5,hash(floor(t)),fade);
  base*=.885+.075*(variation-.5)+(.065*(gutter-.5)-.045*lip)*fade;
  rough=.52+.14*(variation-.5)+.14*lip*fade;
  vec3 detail=bump(n,(gutter*.009-lip*.0024)*fade);
  n=normalize(mix(n,detail,1.-smoothstep(24.,38.,dist)));
 }`:''}${has(20,24,25)?`
 if(mat==20.||mat==24.||mat==25.){
  // One prefiltered sample describes measured fine relief. Authored paint,
  // tile ribs, timber geometry and plaster colour remain in the scene.
  vec2 coord=mat==20.?st*vec2(.46,.89):st*(mat==25.?.87:.63);
  vec2 du=mat==20.?stDx*vec2(.46,.89):stDx*(mat==25.?.87:.63),dv=mat==20.?stDy*vec2(.46,.89):stDy*(mat==25.?.87:.63);
  float nearDetail=1.-smoothstep(24.,48.,dist);
  vec3 field=vec3(.5);
  if(nearDetail>0.)field=textureGrad(uSurfaceRelief,coord,du,dv).rgb;
  float h;${has(20)?`
  if(mat==20.){
   float grain=field.b-.5;
   base*=.97+.145*grain*nearDetail;
   rough=.52+.19*grain*nearDetail;
   h=grain*.0016;
  }`:''}${has(24)?`
  ${has(20)?'else ':''}if(mat==24.){
   float grain=field.r-.5;
   base*=.98+.142*grain*nearDetail;
   if(vColor.a==9.&&vUV.y>=4.&&dist<48.){
    // On the New Sun flights, each cut stone crosses the nose into its
    // riser. The film resolves mineral colour shifts and narrow runoff
    // below the lip. The grain field above remains the fine granite relief.
    float slab=floor(vUV.x*.5),tone=fract(slab*.75487767+.326)-.5;
    float riser=step(6.,vUV.y),depth=riser>0.?vUV.y-6.:vUV.y-4.;
    float wash=filteredNoise(vec2(vUV.x*12.1,slab*.623+depth*.36));
    float streak=smoothstep(.50,.84,wash);
    float fade=1.-smoothstep(23.,48.,dist);
    base*=1.+fade*(tone*.11-(streak-.18)*mix(.034,.125,riser));
    base*=1.+fade*grain*.16;
    base+=fade*tone*vec3(.009,.002,-.009);
   }
   rough=.91+.07*grain*nearDetail;
   h=grain*.0024;
   if(vColor.a==10.){
    // Only cross joints interrupt the two parallel polished ribbons.
    float run=vUV.x/1.42,fw=max(fwidth(run),.0001),edge=abs(fract(run+.5)-.5);
    float joint=(1.-smoothstep(.0011-fw*.5,.0035+fw*.5,edge))*(1.-smoothstep(.16,.70,fw));
    base*=1.-.24*joint;
    rough=mix(.39+.09*grain*nearDetail,.83,joint);
    h=grain*.00055;
   }else if(vColor.a==11.){
    // Broad stone divisions in the three pairs nearest the fountain are
    // discernible in the registered winter photograph. Finer marks are unresolved.
    float plate=floor((vUV.x+.25)*.5);
    vec2 uv=vec2(vUV.x-2.*plate,vUV.y),fw=max(fwidth(vUV),vec2(.0001));
    vec2 edge=min(uv,1.-uv);
    vec2 face=smoothstep(vec2(.045)-fw*.5,vec2(.065)+fw*.5,edge);
    float x=uv.x,y=uv.y,ash=0.,red=0.,pale=0.;
    if(plate<6.){
     // The photo reads from the facade towards the fountain in this chart.
     float slant=x+(y-.5)*(plate==2.?-.10:.18),w=max(fw.x+.18*fw.y,.002);
     if(plate==0.){
      ash=1.;red=smoothstep(.49-w,.49+w,x)*(1.-smoothstep(.53-fw.y,.53+fw.y,y));
      pale=1.-smoothstep(.015-w,.032+w,min(abs(x-.51),abs(y-.53)));
     }else if(plate==1.){
      ash=1.;pale=max(1.-smoothstep(.036-w,.064+w,abs(slant-.25)),
                      (1.-smoothstep(.030-fw.y,.055+fw.y,abs(y-.49)))*smoothstep(.46-w,.46+w,x));
     }else if(plate==2.){
      red=1.;pale=1.-smoothstep(.035-w,.063+w,abs(slant-.48));
     }else if(plate==4.){
      ash=1.;pale=max(1.-smoothstep(.031-w,.06+w,abs(slant-.30)),1.-smoothstep(.023-w,.05+w,abs(x-.60)));
     }else{
      red=1.-smoothstep(.55-w,.55+w,slant);ash=smoothstep(.56-w,.56+w,slant);
      pale=1.-smoothstep(.024-w,.052+w,abs(slant-(plate==3.?.75:.83)));
     }
    }
    vec3 stone=base*mix(vec3(1.),vec3(.83,.85,.88),ash);
    stone=mix(stone,base*mix(vec3(1.),vec3(.96,.75,.71),plate==2.||plate==3.?.53:.81),red);
    base=mix(base,mix(stone,base*1.075,pale),face.x*face.y);
    rough=.62+.09*grain*nearDetail;h=grain*.0011;
   }else if(vColor.a==13.||vColor.a==14.){
    // The exposed winter stone has mottled deposits both on the flat margin
    // and inside the dish. World-metric UVs keep their size across the rim.
    float mineral=grain;
    if(vColor.a==13.){
     vec2 photoUV=vUV/6.4+.5;
     float stain=textureGrad(uSpringStone,photoUV,dFdx(photoUV),dFdy(photoUV)).r-128./255.;
     base*=exp(stain*1.65*nearDetail);
     base*=1.-.15*(1.-smoothstep(.15,.37,length(vUV)))*nearDetail;
     mineral+=stain;
    }
    rough=(vColor.a==14.?.67:.86)+.09*mineral*nearDetail;
    h=grain*.0016;
   }
  }`:''}${has(25)?`
  ${has(20,24)?'else ':''}{
   vec2 course=st/vec2(.24,.31),cdx=dFdx(course),cdy=dFdy(course);
   if(nearDetail>0.){
    float clay=field.r-.5;
    vec2 cfw=max(abs(cdx)+abs(cdy),vec2(.0001));
    float overlap=(1.-smoothstep(.02,.10+cfw.y,fract(course.y)))*(1.-smoothstep(.35,1.5,cfw.y));
    float patina=filteredNoise(st*.62);
    base*=(.92+.135*clay*nearDetail)*(1.-.11*overlap)*mix(vec3(1.),vec3(.88,.92,.85),smoothstep(.45,.82,patina)*.25*nearDetail);
    rough=.54+.14*clay*nearDetail+.12*overlap;
    h=clay*.0014-.0018*overlap;
   }else{
    base*=.92;rough=.58;h=0.;
   }
  }`:''}
  float relief=1.-smoothstep(20.,40.,dist);
  if(relief>0.){vec3 dx=dFdx(vWorld),dy=dFdy(vWorld);vec2 dh=vec2(dFdx(h),dFdy(h));n=normalize(mix(n,bumpWithDerivatives(n,dx,dy,dh),relief));}
 }`:''}${has(1)?`
 if(mat==1.&&uPass!=3&&dist<44.){
  float nearP=1.-smoothstep(22.,44.,dist);
  vec2 pUV=st*.72;
  float mineral=textureGrad(uSurfaceRelief,pUV,stDx*.72,stDy*.72).r-.5;
  float sand=filteredNoise(st*24.)-.5;
  base*=1.+nearP*(.085*mineral+.065*sand);
  rough=.82+.09*mineral*nearP;
  if(dist<32.)n=normalize(mix(n,bump(n,(mineral*.0015+sand*.0009)*nearP),1.-smoothstep(18.,32.,dist)));
 }`:''}${has(2)?`
 if(mat==2.&&uPass!=3&&dist<54.){
  vec2 course=st/vec2(.24,.32),fw=max(fwidth(course),vec2(.0001));
  float fade=1.-smoothstep(.35,1.6,max(fw.x,fw.y));
  float lip=1.-smoothstep(.02,.09+fw.y,fract(course.y));
  float tile=mix(.5,hash(floor(course)),fade);
  base*=(1.+.075*(tile-.5)*fade)*(1.-.10*lip*fade);
  rough=.58+.10*(tile-.5)+.14*lip*fade;
  if(dist<38.)n=bump(n,-.0018*lip*fade);
 }`:''}${has(6)?`
 if(mat==6.&&uPass!=3){
  if(vColor.a< -32.){
   float nearBark=1.-smoothstep(24.,48.,dist);
   float moss=vUV.y<.86&&dist<42.?smoothstep(.85,.02,vUV.y)*(.45+.55*filteredNoise(vWorld.xz*4.2)):0.;
   base*=mix(vec3(1.),vec3(.56,.60,.48),moss*.65)*mix(.62,1.,smoothstep(0.,.55,vUV.y));
   rough=.88+.08*moss-.06*nearBark;
  }else{
   float woodGrain=filteredNoise(vec2(st.x*16.,st.y*2.5))-.5;
   float fadeW=1.-smoothstep(20.,44.,dist);
   base*=1.+.08*woodGrain*fadeW;
   rough=.42+.11*woodGrain*fadeW;
   if(dist<32.)n=bump(n,woodGrain*.0012*fadeW);
  }
 }`:''}${has(10,14,21)?`
 vec2 sUV=st*.76,sdx=stDx*.76,sdy=stDy*.76;
 float curbCoord=vWorld.x*.85+vWorld.z*.53,curbFw=max(fwidth(curbCoord),.0001);
 if((mat==10.||mat==14.||mat==21.)&&uPass!=3&&dist<44.){
  float nearS=1.-smoothstep(22.,44.,dist);
  float stone=textureGrad(uSurfaceRelief,sUV,sdx,sdy).r-.5;
  base*=1.+.105*stone*nearS;${has(21)?`
  if(mat==21.&&vId<.5){
   float blockEdge=min(fract(curbCoord),1.-fract(curbCoord));
   float blockFade=1.-smoothstep(.15,.65,curbFw);
   float seam=(1.-smoothstep(.008-.5*curbFw,.022+.5*curbFw,blockEdge))*blockFade;
   base*=1.-.22*seam+.04*(hash(vec2(floor(curbCoord),7.3))-.5)*blockFade;
  }`:''}
  rough=clamp((mat==10.?.66:mat==14.?.72:.76)+.10*stone*nearS,.54,.88);
  if(dist<32.)n=bump(n,stone*.0016*nearS);
 }`:''}${has(22)?`
 if(mat==22.&&uPass!=3&&dist<50.&&vNormal.y>.75&&vId!=105.&&vId!=252.&&vId!=527.&&vId!=710.&&vId!=842.&&vId!=1102.){
  vec2 roofGrid=vWorld.xz/4.2,rfw=max(fwidth(roofGrid),vec2(.0001));
  vec2 edge=min(fract(roofGrid),1.-fract(roofGrid));
  vec2 seam=1.-smoothstep(vec2(.004),vec2(.012)+rfw,edge);
  float seamFade=1.-smoothstep(.25,1.0,max(rfw.x,rfw.y));
  float gravel=filteredNoise(vWorld.xz*7.5)-.5;
  base*=(1.+.085*gravel)*(1.-.10*max(seam.x,seam.y)*seamFade);
  rough=.84+.08*gravel;
 }`:''}${has(40)?`
 if(mat==40.){
  // Source photographs show an approach paved in grey stone at the West Gate.
  // Apply slabs only to its immediate west apron, fading into the general base.
  vec2 gate=vWorld.xz-vec2(-461.159,-142.3355);
  float apron=smoothstep(-35.,-29.,gate.x)*(1.-smoothstep(-1.,1.,gate.x))*
             (1.-smoothstep(15.,19.,abs(gate.y+.045*gate.x)));
  if(apron>0.){
   vec2 aligned=vec2(gate.x-.045*gate.y,gate.y+.045*gate.x);
   vec2 course=aligned/vec2(.61,1.02),fw=max(fwidth(course),vec2(.0001));
   course.y+=.5*mod(floor(course.x),2.);
   vec2 edges=min(fract(course),1.-fract(course));
   vec2 joint=smoothstep(vec2(.003)-.5*fw,vec2(.011)+.5*fw,edges);
   float visible=1.-smoothstep(.28,1.1,max(fw.x,fw.y));
   float seam=(1.-joint.x*joint.y)*visible;
   vec2 uv=aligned*.78;float relief=textureGrad(uSurfaceRelief,uv,dFdx(uv),dFdy(uv)).g-.5;
   float slab=(leafHash(floor(course))-.5)*visible;
   vec3 stone=vec3(.61,.61,.58)*(1.+.13*slab+.17*relief-.33*seam);
   base=mix(base,stone,apron);
   rough=mix(rough,.79+.09*relief,apron);
   vec3 detail=bump(n,apron*(relief*.0019-seam*.003));
   n=normalize(mix(n,detail,1.-smoothstep(42.,65.,dist)));
  }
 }`:''}
}
// Rain response distinguishes porous surfaces, foliage, glass and metal.
// The caller blends this orientation response with the model-derived shelter.
void campusRainResponse(float mat,float upward,inout vec3 base,inout float rough){
 if(mat==4.)return;
 if(mat==3.||mat==16.||mat==45.||mat==46.){base*=.94;rough*=.80;return;}
 if(mat==5.||mat==28.||mat==44.){rough*=.90;return;}
 if(mat==9.||mat==29.||mat==32.||mat==37.||mat==43.){base*=.96;rough*=.82;return;}
 float exposure=.15+.85*smoothstep(-.35,.75,upward);
 base*=mix(1.,.64,exposure);rough*=mix(1.,.62,exposure);
}
`;};
// The public full-source string also serves procedural and offline consumers.
YY.MATERIAL_DETAIL_GLSL=YY.materialDetailSource({soil:true,asphalt:true});
}
