(function(Y){
 'use strict';
 const Core=Y.YanyuanCore||(Y.YanyuanCore={});
 const shaderSources=new WeakMap();
const horizonGLSL=`
uniform vec3 uSolarDirection;
uniform vec3 uHorizonGlow;
uniform highp sampler2D uCloudField;
uniform float uPhotoSky;
vec3 cloudPlate(vec3 d,float time,float mip){
 // Top row is zenith. Filtering across azimuth wraps while altitude clamps.
 float azimuth=atan(d.z,d.x)*.1591549431+.48+time*.000022;
 float altitude=acos(clamp(d.y,0.,1.))*.6366197724;
 return textureLod(uCloudField,vec2(azimuth,altitude),mip).rgb;
}
vec3 cloudRadiance(vec3 sky,vec3 horizon,vec3 zenith,vec3 tint,float direct,float cover,
                   vec3 plate,float height,float sunward){
 float above=smoothstep(.008,.135,height);
 vec3 fill=mix(zenith,horizon,.48);
 vec3 lit=mix(fill*1.18,tint*vec3(1.52,1.48,1.42),direct*(.50+.23*sunward));
 vec3 silver=tint*pow(sunward,6.)*(1.-plate.g)*plate.r*direct*.42;
 vec3 cloud=mix(fill*.71,lit,smoothstep(.17,.90,plate.g))+silver;
 vec3 clear=mix(sky,cloud,clamp(plate.r*1.35,0.,1.)*above);
 vec3 deck=mix(horizon,fill*(.70+.55*plate.b),above);
 deck*=mix(vec3(1.),vec3(.81,.91,1.04),above*(1.-plate.b)*.65);
 return mix(clear,deck,cover*above);
}

vec3 horizonLight(vec3 direction){
 float alignment=dot(direction.xz,uSolarDirection.xz);
 float facing=clamp(alignment*.5+.5,0.,1.);
 return uFogSky+uHorizonGlow*facing*facing*facing;
}`;
// Certify occlusion of the recessed teaching court using the actual submitted
const VERT_SPECIAL_MATS=new Set([4,6,7,9,20,22,29,37,45,46]);
function surfaceVertex(paving){return `#version 300 es
precision highp float;
invariant gl_Position;
layout(location=0) in vec3 aPosition;layout(location=1) in vec3 aNormal;layout(location=2) in vec3 aEncodedUV;
layout(location=3) in mat4 iMatrix;layout(location=7) in vec4 iColor;layout(location=8) in vec4 iMeta;layout(location=9) in vec4 iUV;
uniform mat4 uVP;uniform mat4 uLightVP;uniform mat4 uReflectionVP;uniform float uTime;uniform float uTreeSway;uniform float uSelected;uniform float uExplode;
out vec3 vWorld;out vec3 vNormal;out vec4 vColor;out vec2 vUV;out vec2 vSurfaceUV;out vec4 vShadow;out vec4 vReflection;
flat out float vId;flat out float vMat;
float rootShift(int k){
 if(k==4)return iColor.a+(iColor.a< -96.?128.:64.);
 if(k==3&&iUV.w>4095.)return (mod(iUV.w,8192.)-4096.)*.001;
 return iUV[clamp(k,0,3)];
}
void main(){
 // Ordinary two-component attributes receive zero for Z. Projected meshes
 // supply the same one-byte selector to every instance and every vertex.
 vec3 av=abs(aNormal);
 vec2 faceUV=av.x>=av.y&&av.x>=av.z?aPosition.zy:(av.y>=av.z?aPosition.xz:aPosition.xy);
 vec2 aUV=aEncodedUV.z==0.?aEncodedUV.xy:(aEncodedUV.z==1.?aPosition.xz:faceUV);
 vec4 w=iMatrix*vec4(aPosition,1.0);
 if(uTreeSway>0.5&&iMeta.z>0.5&&iMeta.z<1.5){float tip=max(0.0,aPosition.y+.5);w.x+=sin(uTime*1.35+iMatrix[3].x*.21+iMatrix[3].z*.09)*tip*.4*uTreeSway;w.z+=cos(uTime*.8+iMatrix[3].z*.1)*tip*.25*uTreeSway;}
 // Unrouted ambient bicycles remain parked; do not move through walls.
 if(iMeta.z>4.5&&iMeta.z<5.5){w.y+=sin(uTime*1.5+iMeta.y)*.018;}
 if(abs(iMeta.y-uSelected)<.1&&uSelected>.5){w.y+=uExplode*iMeta.w;}
 vec3 nx=iMatrix[0].xyz,ny=iMatrix[1].xyz,nz=iMatrix[2].xyz;
 vec3 vnRaw=nx*aNormal.x/max(dot(nx,nx),1e-12)+ny*aNormal.y/max(dot(ny,ny),1e-12)+nz*aNormal.z/max(dot(nz,nz),1e-12);
 vNormal=dot(vnRaw,vnRaw)>1e-12?normalize(vnRaw):vec3(0.,1.,0.);
 if(iMeta.x==6.&&iColor.a< -32.&&aUV.x>.5){
  if(aUV.x>=16.){
   int sector=int(floor(aUV.x))-16;
   w.y+=fract(aUV.x)*rootShift(sector)+aUV.y*rootShift((sector+1)%5);
   if(iUV.w>4095.)w.y-=floor(iUV.w/8192.)*.001;
  }else{
  // Each tapered buttress has two rings. Its upper junction stays at the
  // trunk. Slide the outer ring vertically to the sampled soil, in metres.
  int root=int(floor(aUV.x+.5));
  float dy=rootShift(root-1);
  bool outer=aUV.y>0.;
  if(outer)w.y+=dy;
  vec3 axis=vec3(aUV.x-float(root),-.030,aUV.y-(outer?2.:-2.));
  vec3 gradient=(nx*axis.x/dot(nx,nx)+ny*axis.y/dot(ny,ny)+nz*axis.z/dot(nz,nz))/dot(axis,axis);
  // Cofactor of the shear along the original stem, including its end cap.
  vNormal=normalize(vNormal*(1.+dy*gradient.y)-gradient*(dy*vNormal.y));
  }
 }
 float normalCode=0.;bool encodedProjection=false;
 if(iMeta.y==54.&&(iMeta.x==9.||iMeta.x==20.)){
  normalCode=dot(aNormal,aNormal);encodedProjection=normalCode>1024.&&normalCode<147456.;
  if(encodedProjection){vec3 decodedNormal=aNormal/(normalCode<9216.?64.:(normalCode<36864.?128.:256.));vNormal=normalize(nx*decodedNormal.x/dot(nx,nx)+ny*decodedNormal.y/dot(ny,ny)+nz*decodedNormal.z/dot(nz,nz));}
 }
 // Format2 marks only the registered Qiu and economics source-owned dome ribs.
 vec3 surfaceNormal=aNormal;
 if(iMeta.z==0.&&((iMeta.y==40.&&iMeta.x==37.&&iMeta.w==2.6)||(iMeta.y==249.&&iMeta.x==29.&&iMeta.w==2.83))){
  float domeCode=dot(aNormal,aNormal);
  if(domeCode>1000000.&&domeCode<1100000.){
   surfaceNormal=aNormal*(1./1024.);
   vec3 cx=cross(ny,nz),cy=cross(nz,nx),cz=cross(nx,ny);
   float determinant=dot(nx,cx);
   // CPU producer rejects singular transforms; retain finite legacy behavior
   // if a malformed external package nevertheless reaches this branch.
   if(abs(determinant)>1e-12)vNormal=normalize((cx*surfaceNormal.x+cy*surfaceNormal.y+cz*surfaceNormal.z)*sign(determinant));
  }
 }
 vec3 metric=aPosition*vec3(length(nx),length(ny),length(nz));
 vec3 an=abs(surfaceNormal);vSurfaceUV=an.y>.55?metric.xz:(an.z>an.x?metric.xy:metric.zy);
 if(encodedProjection)vSurfaceUV=normalCode<9216.?metric.xz:(normalCode<36864.?metric.xy:metric.zy);
 ${paving?'if(iMeta.x==7.&&iMeta.y==0.&&aUV.y>2048.)vSurfaceUV=aUV-vec2(0.,4096.);\n ':''}vWorld=w.xyz;vUV=iUV.xy+aUV*iUV.zw;vColor=iColor;
 // The two Beigong carvings store their local sky exposure in the spare authored UV.
 // Their stone texture still uses the metric projection in vSurfaceUV.
 if(iMeta.x==22.&&iMeta.y==105.)vColor.a=aUV.y==-105.?clamp(aUV.x,0.,1.):1.;
 if(iMeta.x==6.&&iColor.a< -32.)vUV=vec2(iMeta.z,w.y-iMatrix[3].y);
 if(iMeta.x==45.||iMeta.x==46.){
  float crown=smoothstep(.18,.96,aPosition.y);
  bool unitCrown=abs(aPosition.x)<1.2&&abs(aPosition.z)<1.2&&aPosition.y>=0.&&aPosition.y<=1.25&&abs(aPosition.x)+abs(aPosition.z)>.01;
  if(unitCrown){
   vec3 crownDir=normalize(vec3(aPosition.x,(aPosition.y-.56)*.76,aPosition.z)+vec3(0.,1e-5,0.));
   vec3 crownW=mat3(iMatrix)*crownDir;crownW=dot(crownW,crownW)>1e-12?normalize(crownW):vNormal;
   vec3 mixN=mix(vNormal,crownW,.58);vNormal=dot(mixN,mixN)>1e-12?normalize(mixN):vNormal;
   float radial=smoothstep(.06,.46,length(vec3(aPosition.x,(aPosition.y-.54)*.68,aPosition.z)));
   float depth=clamp(crown*.42+radial*.65,0.,1.);
   vColor.rgb*=mix(vec3(.34,.44,.48),vec3(1.00,1.02,.94),depth);
  }else{
   vColor.rgb*=mix(vec3(.76,.85,.83),vec3(1.02,1.02,.92),crown);
  }
 }
 vId=iMeta.y;vMat=iMeta.x;vShadow=uLightVP*w;vReflection=iMeta.x==4.?uReflectionVP*w:vec4(0.);gl_Position=uVP*w;
}`;}
const VERT=surfaceVertex(false),PAVING_VERT=surfaceVertex(true);
// Signed silhouettes of connected sprays on the existing two-sided foliage cards.
// All cameras, picking and the depth pass execute the same cutout.
const CANOPY_SPRAY=`
uniform highp sampler2D uCanopyMask;
bool willowCurtain(vec2 uv){
 float t=clamp(uv.y+8.,0.,1.),x=fract(uv.x);
 float edge=abs(2.*x-1.);if(edge>1.-.29*t*t)return false;
 float u=x*15.+.32*sin(4.7*t+9.*x)+.13*sin(t*13.-x*6.),strand=floor(u);
 float branch=fract(strand*.618+.29);
 if(t>.72+.28*branch)return false;
 float across=fract(u)-.5,side=step(0.,across),reach=abs(across)*2.;
 // Alternating lanceolate blades grow from a thin common shoot. The space
 // between successive leaves stays open even on tall, close-up curtain cards.
 float rows=t*(23.+7.*branch)+branch+.47*side-.63*reach;
 float y=abs(fract(rows+.5)-.5),shape=4.*reach*(1.-reach);
 return reach<.036*(1.-.46*t)||y<.205*shape*(1.-.24*t);

}
bool canopySpray(float form,vec2 uv){
 vec2 q=clamp(fract(uv),0.,1.)-vec2(.5,0.);
 float t=q.y;
 float axis=.045*t*(1.-t)*4.+.017*(2.*t-1.);
 float x=q.x-axis;
 bool pine=form==4.,scale=form==5.,willow=form==6.,maple=form==7.,ginkgo=form==8.,ash=form==9.,locust=form==11.;
 float pairs=pine||locust?7.:scale?6.:willow?5.:ash?4.:form==3.?4.:3.;
 float span=willow?.245:pine?.355:scale?.30:locust?.43:.49;
 float reach=span*(.56+.44*(1.-abs(t*1.76-.83)));
 float u=abs(x)/reach;
 if(abs(x)<.014*(1.19-.63*t)&&t>.04&&t<.97)return true;
 if(u>1.)return false;
 float signSide=x<0.?0.:1.;
 float sweep=willow?-.13:pine?.10:scale?.115:locust?.08:.155;
 float rows=(t-sweep*u)*pairs-.39-signSide*(ash?.045:.34);
 float row=floor(rows+.5);
 if(row<0.||row>=pairs)return false;
 float taper=max(0.,4.*u*(1.-u));
 float width=pine?.102:scale?.245:willow?.21:locust?.24:form==3.?.35:.45;
 float edge=width*taper;
 if(ginkgo){
  float across=abs(rows-row);
  float acrossNorm=across*2.1978022;
  float tip=.996-.19*acrossNorm*acrossNorm-.108*(1.-smoothstep(0.,.11,across));
  return across<.023*(1.-u)||(u<tip&&across<.455*smoothstep(.15,.84,u));
 }
 if(maple)edge*=.79+.21*cos(u*18.);
 return abs(rows-row)<edge;
}
bool leafSilhouette(float form,vec2 uv){
 bool curtain=uv.y< -5.;vec2 q=curtain?vec2(fract(uv.x),clamp(uv.y+8.,0.,1.)):fract(uv);
 // The analytic shape remains available on very close leaf cards and on
 // missing assets. The prefiltered lookup is shared by all ordinary views.
 float footprint=max(fwidth(uv.x),fwidth(uv.y))*512.;
 if(textureSize(uCanopyMask,0).x==2064&&footprint>.18){
  float id=curtain?9.:form-1.;vec2 tile=vec2(mod(id,4.),floor(id*.25));
  // Four levels resolve a 32-sample spray. Keep the filter inside this tile.
  float lod=clamp(log2(footprint),0.,4.),inset=clamp(footprint*.5,.5,8.);
  vec2 at=(tile*516.+2.+clamp(q*512.,vec2(inset),vec2(512.-inset)))/vec2(2064.,1548.);
  // Area-matched thresholds for sparse pine needles, cypress scales and willow curtains.
  float loCut=form==4.?.12:form==5.?.24:form==6.?.22:form==8.?.36:form==11.?.34:.47;
  float cutoff=curtain?mix(.45,.28,smoothstep(0.,4.,lod)):
   mix(form==4.?.32:.50,loCut,smoothstep(1.,4.,lod));
  return textureLod(uCanopyMask,at,lod).r>cutoff;
 }
 return curtain?willowCurtain(uv):canopySpray(form,uv);
}
// The older conifer cards hold nine short sprays. Show their lateral scales
// while they subtend pixels and integrate the fringe when it becomes subpixel.
bool coniferScale(vec2 r,vec2 uv){
 float rows=(r.y-.64*abs(r.x))*7.5+.37*step(0.,r.x);
 float fringe=4.*abs(fract(rows)-.5)-1.;
 float visible=1.-smoothstep(.10,.60,max(fwidth(uv.x),fwidth(uv.y))*22.5);
 vec2 shape=r*vec2(5.2/(1.+.24*fringe*visible),1.60);
 return dot(shape,shape)<=1.;
}
`;
const pavingAtlasFinish=`
   else if(paving){
    // The 512px tile has four stones across and eight courses. Its dark
    // joint (about 155/255) and lighter faces share one opaque JPEG channel.
    vec2 span=(abs(dx)+abs(dy))/vec2(.60,.30);
    float courses=max(span.x,span.y);
    float face=smoothstep(166./255.,194./255.,t.r);
    t.a=.24*mix(face,1.,smoothstep(.10,.30,courses));
    // Each block selects a different atlas region. Its mip cannot include
    // those neighbours. At a grazing angle one axis can still resolve the
    // longitudinal joint, so retain most of its anisotropic atlas sample.
    vec2 covered=smoothstep(vec2(.65),vec2(2.4),span);
    float unresolved=mix(min(covered.x,covered.y),max(covered.x,covered.y),.30);
    t.rgb=mix(t.rgb,vec3(222./255.),unresolved);
   }`;
// Assemble only the finishes reachable by a route. When onlyMat is fixed,
// unreachable material branches and unused samplers are omitted at compile time
// so desktop and mobile GPUs achieve high occupancy and Early-Z/HSR rejection.
function surfaceFragment({soil=false,asphalt=false,paving=false,onlyMat=null,primaryPass0=false,primaryMixed=false,skipMats=null}={}){
 const m=onlyMat===null?null:Number(onlyMat);
 let mixedSkip=primaryMixed?new Set([4,8,16,34,44,45,46,47,48,49,50,51,52,53,54,59]):null;
 if(mixedSkip&&skipMats){mixedSkip=new Set(mixedSkip);for(const id of skipMats)mixedSkip.add(id);}
 const has=(...ids)=>m===null?(mixedSkip?ids.some(id=>!mixedSkip.has(id)):true):ids.includes(m);
 const hasBark=!primaryMixed&&has(6);
 const needsAtlas=m===null||(m<18&&![3,4,5,8,12,16].includes(m));
 const needsCanopy=has(45,46);
 const needsGlass=has(5,28);
 const needsWater=has(4);
 const needsShelter=m===null||m===0||m===1||m===2||m===6||m===7||m===10||m===14||m===15||(m>=18&&m<=22)||m===24||m===25||m===26||m===34||m===35||m===36||m===40||m===62;
 const vMatLit=m!==null?m.toFixed(1):'vMat';
 const src=`#version 300 es
precision highp float;
in vec3 vWorld;in vec3 vNormal;in vec4 vColor;in vec2 vUV;in vec2 vSurfaceUV;in vec4 vShadow;${needsWater?'in vec4 vReflection;':''}flat in float vId;${m===null?'flat in float vMat;':''}
uniform vec3 uEye;uniform vec3 uSun;uniform vec3 uSky;uniform vec3 uFogSky;uniform vec3 uAmbientSky;uniform vec3 uAmbientGround;uniform vec3 uSunColor;uniform vec4 uShoreBounds;uniform float uShoreId;uniform float uShoreRange;uniform float uCalmWaterId;uniform float uDay;uniform float uTime;uniform float uSelected;${primaryPass0?'const float uIsolate=0.;const int uPass=0;':'uniform float uIsolate;uniform int uPass;'}uniform float uSeason;uniform float uWeather;uniform float uFog;uniform float uWaterLevel;uniform float uHDR;uniform float uDaylightShape;uniform float uExplode;uniform vec4 uSelection;
uniform highp sampler2DShadow uShadowMap;${needsWater?'uniform highp sampler2D uReflectionMap;uniform highp sampler2D uShoreDistance;uniform highp sampler2D uWaveSlope;':''}${has(8)?'uniform highp sampler2D uAtlas;':''}${needsAtlas?'uniform highp sampler2DArray uMaterials;':''}${has(48,49,50,51,52,53,54)?'uniform highp sampler2DArray uScan1119;':''}
out vec4 frag;
const float PI=3.14159265;
${horizonGLSL}
// The model-derived atlas stores sky visibility at 0/12 m and overhead
// structural height. Look just outside a facade to sample its exterior.
uniform highp sampler2D uCampusShelter;
${needsGlass&&!primaryMixed?'uniform highp sampler2D uFacadeEnvironment;':''}
${hasBark?'uniform highp sampler2D uBarkBroad;uniform highp sampler2D uBarkWillow;':''}
${needsGlass&&!primaryMixed?`// Per-building azimuth profiles at three real heights. The repeated endpoint
// makes the north seam continuous; each sample stays within its owner's row.
vec3 facadeEnvironment(vec3 incoming,vec3 ray,vec3 p,float id,float season,vec3 diffuse){
 ivec2 size=textureSize(uFacadeEnvironment,0);
 if(size.x!=99||id<.5||id>=float(size.y))return incoming;
 float a=fract(atan(ray.z,ray.x)*.1591549431+1.)*32.+.5;
 vec2 floorUV=(p.xz+vec2(768.,896.))/vec2(2048.,2560.);
 float localY=p.y-(1.-textureLod(uCampusShelter,clamp(floorUV,vec2(0.),vec2(1.)),0.).a)*31.875;
 float band=localY<11.?0.:1.,t=band==0.?clamp((localY-2.)/9.,0.,1.):clamp((localY-11.)/16.,0.,1.);
 float row=(floor(id+.5)+.5)/float(size.y);
 vec4 lo=textureLod(uFacadeEnvironment,vec2((band*33.+a)/99.,row),0.);
 vec4 hi=textureLod(uFacadeEnvironment,vec2(((band+1.)*33.+a)/99.,row),0.);
 vec4 hit=mix(lo,hi,t);float elev=atan(ray.y,max(.0001,length(ray.xz)))*.63661977;
 float cover=smoothstep(.005,.055,hit.a)*(1.-smoothstep(hit.a-.040,hit.a+.040,elev));
 if(cover<=0.)return incoming;
 vec3 colour=hit.rgb;if(colour.g>colour.r*1.12&&colour.g>colour.b*1.30){if(season>1.5&&season<2.5)colour=mix(colour,vec3(.51,.38,.20),.65);if(season>2.5)cover*=.35;}
 return mix(incoming,pow(colour,vec3(2.2))*diffuse,cover*.78);
}`:''}
${needsShelter?`vec3 campusShelterAt(vec3 p,vec3 normal){
 vec2 uv=(p.xz+normal.xz*.85+vec2(768.,896.))/vec2(2048.,2560.);
 if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))return vec3(1.,1.,p.y);
 // The base level preserves the two-metre spacing of the model grid
 // when a screen quad crosses a material or the ground meets a wall.
 vec4 field=textureLod(uCampusShelter,uv,0.);
 float localY=p.y-(1.-field.a)*31.875;
 float openSky=mix(field.r,field.g,smoothstep(0.,12.,localY));
 openSky=mix(openSky,1.,smoothstep(12.,36.,localY));
 float cover=smoothstep(1.25,4.,field.b*96.-p.y);
 return vec3(openSky,1.-cover,localY);
}`:''}
uniform vec3 uZenith;uniform float uSkyCover;uniform highp sampler2D uSurfaceRelief;${has(59)||needsWater?'uniform highp sampler2D uCentennialCarving;':''}${has(24)||needsWater?'uniform highp sampler2D uSpringStone;':''}${needsWater?'uniform mat4 uReflectionVP;':''}
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
// Equal-frequency foliage grain without four per-fragment sine evaluations.
float leafHash(vec2 p){uvec2 q=uvec2(ivec2(floor(p)));uint h=q.x*1664525u+q.y*1013904223u;h^=h>>16;h*=2246822519u;h^=h>>13;return float(h&16777215u)/16777216.;}
float leafNoise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(leafHash(i),leafHash(i+vec2(1,0)),f.x),mix(leafHash(i+vec2(0,1)),leafHash(i+vec2(1,1)),f.x),f.y);}
${needsAtlas?`vec4 material(float m,vec2 uv,vec2 offset){
 float layer=clamp(floor(m+.2),0.,15.);
 return textureGrad(uMaterials,vec3(uv+offset,layer),dFdx(uv),dFdy(uv));
}`:''}
${has(15)?`// Both pieces of asphalt at an intersection must give the same light return
// where their plan footprints overlap. Nearby stretches of the twelve side
// streets taper back into their ordinary surfacing outside the teaching road.
float teachingRoadBed(vec2 p){
 if(p.x<185.||p.x>233.||p.y<30.||p.y>512.)return 0.;
 float z=clamp(p.y,42.326,500.110);
 float x=197.676+dot(clamp(vec3(z)-vec3(42.326,192.456,369.356),vec3(0.),vec3(150.130,176.900,130.754)),
                       vec3(.03658,.06735,.04507));
 vec2 edge=p-vec2(x,z);
 return 1.-smoothstep(4.8*4.8,11.*11.,dot(edge,edge));
}`:''}
// Exact 4-tap receiver-plane bilinear PCF shadow filter: samples each of the 4 surrounding
// texel centers at its exact planar receiver depth so steep slopes never self-shadow under
// either NEAREST or LINEAR filtering, eliminating grazing-angle stripes without peter-panning.
float shadow(vec3 n,float directLight){
 vec3 p=vShadow.xyz/vShadow.w*.5+.5;
 vec3 dx=dFdx(p),dy=dFdy(p);
 if(p.x<0.||p.x>1.||p.y<0.||p.y>1.||p.z>1.)return 1.;
 if(directLight<=0.&&${vMatLit}!=4.&&!(uIsolate>.5&&vId>999998.))return 1.;
 vec2 size=vec2(textureSize(uShadowMap,0)),texel=1./size;
 float bias=.00013+.00020*(1.-max(0.,dot(n,uSun)));
 float det=dx.x*dy.y-dx.y*dy.x;
 vec2 slope=abs(det)>1e-12?clamp(vec2(dy.y*dx.z-dx.y*dy.z,dx.x*dy.z-dy.x*dx.z)/det,vec2(-12.),vec2(12.)):vec2(0.);
 vec2 f=fract(p.xy*size-.5);
 vec2 o00=-f*texel,o10=vec2(1.-f.x,-f.y)*texel,o01=vec2(-f.x,1.-f.y)*texel,o11=(1.-f)*texel;
 float s00=texture(uShadowMap,vec3(p.xy+o00,p.z+dot(slope,o00)-bias));
 float s10=texture(uShadowMap,vec3(p.xy+o10,p.z+dot(slope,o10)-bias));
 float s01=texture(uShadowMap,vec3(p.xy+o01,p.z+dot(slope,o01)-bias));
 float s11=texture(uShadowMap,vec3(p.xy+o11,p.z+dot(slope,o11)-bias));
 return mix(mix(s00,s10,f.x),mix(s01,s11,f.x),f.y);
}
vec3 bumpWithDerivatives(vec3 n,vec3 p1,vec3 p2,vec2 dh){vec3 r1=cross(p2,n),r2=cross(n,p1);float det=dot(p1,r1);vec3 g=abs(det)*n-sign(det)*(dh.x*r1+dh.y*r2);return abs(det)>1e-12&&dot(g,g)>1e-24?normalize(g):n;}
vec3 bump(vec3 n,float height){vec3 p1=dFdx(vWorld),p2=dFdy(vWorld),r1=cross(p2,n),r2=cross(n,p1);float det=dot(p1,r1);vec3 g=abs(det)*n-sign(det)*(dFdx(height)*r1+dFdy(height)*r2);return abs(det)>1e-12&&dot(g,g)>1e-24?normalize(g):n;}
vec3 fresnel(float cosT,vec3 f0){float t=clamp(1.-cosT,0.,1.),t2=t*t;return f0+(1.-f0)*(t2*t2*t);}
// Average procedural microtexture once a pixel covers several texture cells.
float filteredNoise(vec2 p){vec2 dx=dFdx(p),dy=dFdy(p);float fp2=max(dot(dx,dx),dot(dy,dy));if(fp2>=2.25)return .5;return mix(leafNoise(p),.5,smoothstep(.1225,2.25,fp2));}
${Y.materialDetailSource?Y.materialDetailSource({soil,asphalt,onlyMat:m,skipMats:mixedSkip}):(Y.MATERIAL_DETAIL_GLSL||'')}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}

vec3 acesInput(vec3 display){
 vec3 y=min(pow(max(display,vec3(0.)),vec3(2.2)),vec3(.995));
 vec3 a=2.51-2.43*y,b=.03-.59*y;
 return (-b+sqrt(b*b+.56*y*a))/(2.*a*1.10);
}
${needsCanopy?`${CANOPY_SPRAY}
bool vegetation46Visible(float mat,vec2 uv,float season){
 if(uv.y< -5.)return (mat!=45.||season<=2.5)&&leafSilhouette(6.,uv);
 if(uv.y<-.5)return mat!=45.||season<=2.5;
 float form=floor(uv.x*.5);
 if(form>=1.)return (mat!=45.||form==4.||form==5.||season<=2.5)&&leafSilhouette(form,uv);
 vec2 q=fract(uv*3.)-.5;
 float cell=floor(fract(uv.x)*3.)+floor(fract(uv.y)*3.)*3.;
 // Only nine leaf orientations exist; evaluate their trigonometry at compile time.
 const vec2 turns[9]=vec2[9](vec2(cos(0.*2.399),sin(0.*2.399)),vec2(cos(1.*2.399),sin(1.*2.399)),vec2(cos(2.*2.399),sin(2.*2.399)),vec2(cos(3.*2.399),sin(3.*2.399)),vec2(cos(4.*2.399),sin(4.*2.399)),vec2(cos(5.*2.399),sin(5.*2.399)),vec2(cos(6.*2.399),sin(6.*2.399)),vec2(cos(7.*2.399),sin(7.*2.399)),vec2(cos(8.*2.399),sin(8.*2.399)));
 vec2 turn=turns[int(cell)];vec2 r=mat2(turn.x,-turn.y,turn.y,turn.x)*q;
 if(mat==46.)return coniferScale(r,uv);
 vec2 shape=r*vec2(3.1,2.05);
 if(dot(shape,shape)>1.)return false;
 if(mat==45.&&season>2.5)return false;
 return true;
}`:''}
void main(){${primaryPass0?'':`
 if(uIsolate>.5&&abs(vId-uIsolate)>.1&&vId<999998.0)discard;
 if(uPass==3&&(vWorld.y<uWaterLevel-.025||abs(${vMatLit}-4.0)<.1))discard;${has(8)?`
 if(${vMatLit}==8. && texture(uAtlas,vUV).a<.38)discard;`:''}${has(16)?`
 if(${vMatLit}==16.){vec2 q=fract(vUV*3.)-.5;float cell=floor(fract(vUV.x)*3.)+floor(fract(vUV.y)*3.)*3.;const vec2 turns[9]=vec2[9](vec2(1.,0.),vec2(-.7368,.6761),vec2(.0875,-.9962),vec2(.6084,.7937),vec2(-.9847,-.1744),vec2(.8442,-.5361),vec2(-.2599,.9656),vec2(-.4595,-.8882),vec2(.9392,.3433));vec2 turn=turns[int(cell)];vec2 r=mat2(turn.x,-turn.y,turn.y,turn.x)*q;if(dot(r*vec2(3.1,2.05),r*vec2(3.1,2.05))>1.)discard;if(uSeason>2.5&&hash(vec2(cell,vId))>.22)discard;}`:''}${needsCanopy?`
 if((vMat==45.||vMat==46.)&&!vegetation46Visible(vMat,vUV,uSeason))discard;`:''}
 if(uPass==1){int id=int(vId+.5);frag=vec4(float(id&255)/255.0,float((id>>8)&255)/255.0,float((id>>16)&255)/255.0,1);return;}`}
 vec3 gn=normalize(dot(vNormal,vNormal)>1e-12?vNormal:vec3(0.,1.,0.));if(!gl_FrontFacing)gn=-gn;vec3 eyeVec=uEye-vWorld;vec3 n=gn,V=dot(eyeVec,eyeVec)>1e-12?normalize(eyeVec):vec3(0.,1.,0.),base=vColor.rgb;${m!==null?`const float mat=${m.toFixed(1)};float dist=length(eyeVec);`:'float mat=vMat,dist=length(eyeVec);'}float rough=.83,metal=0.;vec2 st=vSurfaceUV;vec3 shelter=vec3(1.,1.,vWorld.y);${needsAtlas?`
 // Atlas derivatives must precede the nonuniform distance branch. Keep its
 // cross products and normalization conditional, with the same near detail.
 if(mat<18.&&mat!=4.&&mat!=5.&&mat!=8.&&mat!=12.&&mat!=3.&&mat!=16.){
  float scale=2.4;if(mat==14.)scale=4.8;if(mat==0.)scale=3.6;if(mat==2.)scale=2.;if(mat==6.)scale=2.1;
  vec2 dx=dFdx(st),dy=dFdy(st);vec4 t;
  // These two original road tints identify the merged campus surfaces. The
  // surveyed west-gate asphalt and the entrance courts have their own finishes.
  bool asphalt=${has(15)?'mat==15.&&vId==0.&&abs(vColor.g-159./255.)<.001':'false'};
  bool paving=${has(7)?'mat==7.&&vId==0.&&abs(vColor.g-199./255.)<.001':'false'};
  bool concrete=paving&&vUV.y< -159.5;
  bool bark=${hasBark?'mat==6.&&vColor.a< -32.':'false'},willow=${hasBark?'vColor.a< -96.':'false'};${hasBark?`
  if(bark&&(willow?textureSize(uBarkWillow,0).x:textureSize(uBarkBroad,0).x)>1){
   // Both scans cover one metre. Offset each tree within the repeating
   // sample and keep the photographed grooves aligned with the trunk.
   vec2 dir=vec2(1.,-1.),uv=st*dir+vec2(mod(vId,37.)/37.,mod(vId,23.)/23.);
   t=willow?textureGrad(uBarkWillow,uv,dx*dir,dy*dir):textureGrad(uBarkBroad,uv,dx*dir,dy*dir);
   t.rgb*=1.58;
  }else`:''}{
   vec2 uv=st/scale,offset=vec2(0.);float layer=mat;${has(0)?`
   if(mat==0.){
    // Dual-scale rotated stochastic sampling eliminates tile-0's 3.6 m grid/banding
    // and strictly vertical stroke orientation while retaining native high-res turf grain.
    const mat2 rotA=mat2(.80,-.60,.60,.80),rotB=mat2(-.60,-.80,.80,-.60);
    vec2 warp=vec2(leafNoise(st*.13),leafNoise(st*.13+vec2(17.3,9.1)))*.22;
    vec2 uvA=rotA*st/4.1+warp,uvB=rotB*st/6.7-warp*.7;
    t=.5*(textureGrad(uMaterials,vec3(uvA,0.),rotA*dx/4.1,rotA*dy/4.1)+textureGrad(uMaterials,vec3(uvB,0.),rotB*dx/6.7,rotB*dy/6.7));
    t.rgb=mix(vec3(.965),t.rgb,.24);t.a=mix(.5,t.a,.10);
   }else{`:''}${has(15,7)?`
    if(asphalt||concrete){
     // Change aggregate phase slowly without breaking its metric gradients.
     vec2 phase=abs(fract(st.yx*vec2(.083,.067))*2.-1.);
     uv=st/${asphalt?'(asphalt?.84:1.26)':'1.26'}+.76*phase*phase*(3.-2.*phase);
     layer=15.;
     float teaching=${has(15)?'asphalt?max(clamp(-vUV.y/36.,0.,1.),teachingRoadBed(vWorld.xz)):0.':'0.'};
     base=mix(base,vec3(dot(base,vec3(.2126,.7152,.0722))),.82)*(asphalt?mix(.84,.80,teaching):.91);
    }else if(paving){
     // The array upload flips the photo: the first row has a half stone at
     // its origin. Offset whole blocks and even courses, preserving the joints.
     vec2 course=uv*vec2(4.,8.);
     vec2 cell=floor(vec2(course.x+.5*(1.-mod(floor(course.y),2.)),course.y));
     float stone=floor(hash(cell)*16.);
     offset=vec2(mod(stone,4.),floor(stone*.25))*.25;
     base=mix(base,vec3(dot(base,vec3(.2126,.7152,.0722))),.64)*.93;
     rough=.89;
    }`:''}
    // One original atlas lookup in every path. The per-block offset must not
    // enter the gradients, or each grout line would choose the wrong mip.
    t=material(layer,uv,offset);
    if(concrete)t.rgb=mix(vec3(.88),t.rgb,.42);
    if(asphalt||concrete)t.a=t.r; // RGB JPEG, sub-millimetre mineral relief.${paving&&has(7)?pavingAtlasFinish:''}${has(0)?`
   }`:''}
  }${hasBark?`
  if(bark&&vUV.x>5.5&&vUV.y<1.5){
   // Limewash follows the bark relief and the local foot of this trunk.
   float edge=1.19+.027*leafNoise(vWorld.xz*19.)+.015*mod(vId,5.);
   float aa=max(.012,fwidth(vUV.y)),wash=1.-smoothstep(edge-aa,edge+aa,vUV.y);
   base=mix(base,vec3(.82,.80,.72),wash*.91);
   t.rgb=mix(t.rgb,mix(vec3(.79),vec3(1.05),clamp(t.a,0.,1.)),wash*.56);
  }`:''}
  float footprint=max(length(dx),length(dy));${asphalt||paving?`
  // Mineral mip chains already integrate the original aggregate. Blending
  // them toward the generic light finish produces a pale band down the road.
  base*=(asphalt||paving)?t.rgb:`:'base*='}mix(t.rgb,${has(0)?'(mat==0.?vec3(.965):vec3(.95))':'vec3(.95)'},smoothstep(.55,2.5,footprint));
  float relief=bark?.011:.023;if(mat==13.||mat==9.||mat==0.)relief=.006;if(mat==7.||mat==10.||mat==14.)relief=.006;if(mat==2.)relief=.04;if(asphalt||concrete)relief=.0025;vec3 surfaceDx=dFdx(vWorld),surfaceDy=dFdy(vWorld);float height=t.a*relief;vec2 heightGradient=vec2(dFdx(height),dFdy(height));if(dist<260.)n=bumpWithDerivatives(n,surfaceDx,surfaceDy,heightGradient);}`:''}

 campusMaterialDetail(mat,st,dist,base,n,rough);${has(15)?`
 if(mat==15.)base*=.95;`:''}${has(10)?`
 if(mat==10.&&vId==143.){
  float grain=filteredNoise(st*vec2(11.,19.)),patina=filteredNoise(vWorld.xz*2.1+vWorld.y*.61);
  base*=.94+.09*grain+.06*patina;
  float damp=(1.-smoothstep(.04,.39,vWorld.y-uWaterLevel+.06*patina))*(1.-smoothstep(.55,.9,gn.y));
  base=mix(base,base*vec3(.61,.65,.60),damp);rough=mix(.89,.65,damp);
 }`:''}${has(32)?`
 if(mat==32.){rough=.52;metal=.32;base*=.97+.022*filteredNoise(st*vec2(12.,77.));}`:''}${has(30)?`
 if(mat==30.){vec2 b=st/vec2(.24,.060);b.x+=mod(floor(b.y),2.)*.5;vec2 q=fract(b),fw=fwidth(b);vec2 aa=smoothstep(vec2(.015,.020),vec2(.035,.055)+fw,q)*smoothstep(vec2(.015,.020),vec2(.035,.055)+fw,1.-q);float mortar=aa.x*aa.y,fade=1.-smoothstep(.4,1.8,max(fw.x,fw.y));base*=.97+.045*(hash(floor(b))-.5)*fade;base*=mix(.80,1.,mix(1.,mortar,fade));rough=mix(.96,.79,mix(1.,mortar,fade));if(dist<50.)n=bump(n,mortar*.0020*fade);}`:''}${has(31)?`
 if(mat==31.){
  bool tabletWing=vId==195.&&vColor.a==8.;
  vec2 b=vUV/(tabletWing?vec2(.21,.070):vec2(.24,.060));
  bool northDoor=vId==133.&&vColor.a==9.;
  vec2 grid=b;
  float stagger=mod(floor(b.y),2.)*.5;
  b.x+=stagger;
  vec2 q=fract(b),fw,sx,sy,pairSign;
  if(northDoor){
   const vec2 inset=vec2(.058,.116),scale=1.-2.*inset;
   q=inset+scale*q;
   pairSign=1.-2.*mod(floor(gl_FragCoord.xy),2.);
   sx=dFdx(grid)*scale*pairSign.x;sy=dFdy(grid)*scale*pairSign.y;
   float fittedY=floor(b.y)+q.y;
   sx.x+=mod(floor(fittedY+sx.y),2.)*.5-stagger;
   sy.x+=mod(floor(fittedY+sy.y),2.)*.5-stagger;
   fw=abs(sx)+abs(sy);
  }else fw=fwidth(b);
  vec2 aa=smoothstep(vec2(.015,.020),vec2(.035,.055)+fw,q)*smoothstep(vec2(.015,.020),vec2(.035,.055)+fw,1.-q);
  float mortar=aa.x*aa.y,fade=1.-smoothstep(.4,1.8,max(fw.x,fw.y)),tone=hash(floor(b))-.5;
  base*=.97+(tabletWing?.27:.045)*tone*fade;base*=mix(.80,1.,mix(1.,mortar,fade));rough=mix(.96,.78+.08*tone*fade,mix(1.,mortar,fade));
  if(dist<50.&&northDoor){
   vec4 neighbour=fract(vec4(q+sx,q+sy));
   vec4 lo=vec4(.015,.020,.015,.020),hi=vec4(.035,.055,.035,.055)+fw.xyxy;
   vec4 edge=smoothstep(lo,hi,neighbour)*smoothstep(lo,hi,1.-neighbour);
   vec2 gradient=(edge.xz*edge.yw-mortar)*pairSign*(.0013*fade);
   n=bumpWithDerivatives(n,dFdx(vWorld),dFdy(vWorld),gradient);
  }else if(dist<50.)n=bump(n,mortar*.0013*fade);
 }`:''}${has(27)?`
 if(mat==27.){vec2 b=st/vec2(.255,.060);b.x+=mod(floor(b.y),2.)*.5;vec2 q=fract(b),fw=fwidth(b);vec2 aa=smoothstep(vec2(.010,.018),vec2(.024,.048)+fw,q)*smoothstep(vec2(.010,.018),vec2(.024,.048)+fw,1.-q);float mortar=aa.x*aa.y,fade=1.-smoothstep(.32,1.7,max(fw.x,fw.y));vec3 brick=base*(.97+.045*(hash(floor(b))-.5)*fade);base=mix(brick*1.10,brick,mix(1.,mortar,fade));rough=mix(.94,.76,mix(1.,mortar,fade));if(dist<60.)n=bump(n,mortar*.0020*fade+noise(st*37.)*.0003);}`:''}${has(28)?`
 if(mat==28.){rough=.065;metal=.08;base=mix(vec3(.045,.070,.082),vColor.rgb*.38,.45);}`:''}${has(38)?`
 if(mat==38.){rough=.94;base*=.96;}`:''}${has(29,37,43)?`
 if(mat==29.||mat==37.||mat==43.){
  rough=mat==29.?.28:.64;metal=mat==29.?.62:.25;
  if(mat==37.&&vId==1109.&&dist<35.){
   vec2 p=vec2(dot(vWorld.xz,vec2(.79,.61))+.07*vWorld.y,vWorld.y+dot(vWorld.xz,vec2(-.24,.28)));
   vec2 q=vec2(vWorld.x+.43*vWorld.z,vWorld.y-.37*vWorld.z);
   float cloud=leafNoise(p*5.3);
   float bloom=leafNoise(q*21.+vec2(3.7,-2.9)*cloud);
   vec2 pores=mat2(.83,-.56,.56,.83)*p*.83;
   float grain=textureGrad(uSurfaceRelief,pores,dFdx(pores),dFdy(pores)).r;
   float cover=clamp(.5+1.20*(cloud*.48+bloom*.52-.5),0.,1.),near=1.-smoothstep(18.,35.,dist);
   vec3 deposit=mix(vec3(.74,.74,.68),vec3(1.065,1.10,1.035),cover)*(1.+.10*(grain-.5));
   base*=mix(vec3(.94+.04*filteredNoise(st*vec2(4.,130.))),deposit,near);
   rough=mix(rough,.64+.09*cover,near);metal=mix(metal,.27-.08*cover,near);
   n=bump(n,(bloom*.00034+grain*.00016)*near);
  }else base*=.94+.04*filteredNoise(st*vec2(4.,130.));
 }`:''}${has(35,36)?`
 if(mat==35.||mat==36.){vec2 pitch=mat==36.?vec2(1.08):vec2(2.45,100.);vec2 q=fract(st/pitch),fw=max(fwidth(st/pitch),vec2(.0001));vec2 edge=min(q,1.-q);vec2 line=1.-smoothstep(vec2(.002),vec2(.006)+fw,edge);float joint=mat==35.?line.x:max(line.x,line.y);base*=.985-joint*.095;rough=(mat==36.?.68:.84)+joint*.10;}`:''}${has(43)?`
 if(mat==43.){float u=(vWorld.x*.9989-vWorld.z*.0467)/.66;float fw=max(fwidth(u),.0001);float edge=abs(fract(u+.5)-.5);float seam=1.-smoothstep(.025-fw*.5,.025+fw*.5,edge);float fade=1.-smoothstep(.45,1.2,fw);base*=1.-.15*seam*fade;}`:''}${has(33)?`
 if(mat==33.){base*=.88+.17*noise(vWorld.xz*2.3+vWorld.y*.6);rough=.93;if(uSeason>2.5)base=mix(base,vec3(.86,.89,.87),smoothstep(.60,.98,gn.y)*.62);}`:''}${has(26)?`
 if(mat==26.){
  if(vId==105.){
   vec2 pitch=vec2(.53,.79),metric=vUV/pitch;
   vec2 edge=abs(fract(metric+.5)-.5)*pitch;
   vec2 footprint=max(fwidth(metric)*pitch,vec2(.0001));
   vec2 line=clamp((min(edge+.5*footprint,vec2(.0013))-max(edge-.5*footprint,vec2(-.0013)))/footprint,0.,1.);
   float fade=1.-smoothstep(.13,.50,max(footprint.x,footprint.y));
   base*=.958+.018*(noise(floor(metric))-.5)*fade+.010*filteredNoise(vUV*30.);
   base*=1.-max(line.x,line.y)*.20*fade;rough=.74+.06*noise(floor(metric))*fade;
  }else{
   vec2 t=vId==195.?vUV/.60:st/vec2(1.25,.85),q=fract(t),fw=fwidth(t);
   vec2 a=smoothstep(vec2(.004),vec2(.010)+fw,q)*smoothstep(vec2(.004),vec2(.010)+fw,1.-q);
   float joint=a.x*a.y,fade=1.-smoothstep(.16,.70,max(fw.x,fw.y));
   base*=.9425+.045*(noise(floor(t))-.5)*fade+.020*filteredNoise(st*27.);
   base*=1.-(1.-joint)*.34*fade;rough=mix(.93,.74+.07*(noise(floor(t))-.5)*fade,mix(1.,joint,fade));if(dist<65.)n=bump(n,joint*.0021*fade);
  }
 }`:''}${has(23)?`
 if(mat==23.){base*=.92+.08*noise(vWorld.xz*4.);rough=.94;if(uSeason>2.5)base=mix(base,vec3(.84,.87,.84),smoothstep(.4,.95,gn.y)*.50);}`:''}${has(22)?`
 if(mat==22.){
  bool crossingStone=(vId==527.||vId==710.)&&vUV.y< -20.;
  float grain=crossingStone?.5+(leafNoise(st*31.)-.5)*(1.-smoothstep(4.,20.,dist)):filteredNoise(st*31.);
  base*=.89+.12*grain;rough=.94;
  if(vId==1102.){
   float damp=1.-smoothstep(.014,.19,vUV.y+.022*filteredNoise(st*5.));
   base*=mix(vec3(1.),vec3(.64,.68,.64),damp);rough=mix(rough,.72,damp);
  }else if(crossingStone){
   vec2 face=vWorld.xz+vec2(.31,-.49)*vWorld.y;
   float mineral=.5+(leafNoise(face*3.8)-.5)*(1.-smoothstep(14.,60.,dist));
   float wet=1.-smoothstep(.025,.24,vWorld.y-uWaterLevel+.055*(mineral-.5));
   base*=(.80+.31*mineral+.08*(grain-.5))*mix(vec3(1.),vec3(.53,.60,.57),wet);
   rough=mix(.91,.62,wet);
  }else if(vId==252.&&vUV.y< -20.){
   vec2 rock=vWorld.xz+vec2(.31,-.49)*vWorld.y;
   float mineral=filteredNoise(rock*3.8),wet=1.-smoothstep(.025,.24,vWorld.y-uWaterLevel+.055*(mineral-.5));
   base*=(.76+.31*mineral+.08*filteredNoise(rock*37.))*mix(vec3(1.),vec3(.53,.60,.57),wet);
   rough=mix(.91,.62,wet);
  }else if(vId==842.){
   vec2 face=vec2(dot(vWorld.xz-vec2(47.,-505.),vec2(.89,-.45)),vWorld.y+.18*(vWorld.x-47.));
   float vein=(leafNoise(face*3.8)-.5)*(1.-smoothstep(22.,72.,dist));
   float grain=(leafNoise(face*31.)-.5)*(1.-smoothstep(4.,20.,dist));
   base*=vec3(.96,.96,.93)+vec3(.21,.18,.14)*vein+.12*grain;
  }}`:''}${has(34)?`
 if(mat==34.){vec2 q=st/1.15,cell=floor(q);float first=100.,second=100.,tone=.5;for(int ix=-1;ix<=1;ix++){for(int iz=-1;iz<=1;iz++){vec2 c=cell+vec2(float(ix),float(iz)),site=c+vec2(.20)+.60*vec2(hash(c),hash(c+vec2(17.7)));float dd=length(q-site);if(dd<first){second=first;first=dd;tone=hash(c+vec2(9.1));}else second=min(second,dd);}}float aa=max(.008,length(fwidth(q))),edge=smoothstep(.025-aa,.025+aa,second-first);base*=mix(.69,.94+tone*.09,edge);rough=mix(.95,.75+.08*tone,edge);}`:''}${has(21)?`
 if(mat==21.){float footprint=max(length(dFdx(st)),length(dFdy(st)));float fine=1.-smoothstep(.006,.035,footprint);float grain=mix(.5,filteredNoise(st*55.),fine),big=mix(.5,noise(st*1.7),1.-smoothstep(.25,.8,footprint));base*=.88+.12*grain+.05*big;rough=clamp(.78+.10*(1.-grain),.68,.92);vec3 roofDx=dFdx(vWorld),roofDy=dFdy(vWorld);float roofHeight=grain*.0018;vec2 roofGradient=vec2(dFdx(roofHeight),dFdy(roofHeight));if(dist<65.&&fine>.01)n=bumpWithDerivatives(n,roofDx,roofDy,roofGradient);}`:''}${has(40)?`
 if(mat==40.){
  base*=vec3(.94,.94,.925);
  if(vId<.5){
   float urban=filteredNoise(vWorld.xz*.024)-.5;
   float grain40=dist<160.?filteredNoise(vWorld.xz*.42)-.5:0.;
   base*=mix(vec3(.86,.88,.84),vec3(.98,.97,.92),.5+.5*urban)*(1.+.06*grain40);
  }
 }`:''}${has(0)?`
 if(mat==0.){
  if(vUV.y< -14.&&(vId==849.||vId==252.||vId==842.||(vId==0.&&vUV.y< -16000.))){
   float fleck=filteredNoise(vWorld.xz*3.3),mottle=noise(vWorld.xz*.63);
   float cover=smoothstep(.05,.95,vUV.x+(mottle-.5)*.38);
   vec3 soil=mix(vec3(.37,.33,.23),vec3(.53,.47,.32),.56*fleck+.44*mottle);
   base=mix(base,soil,cover);
  }
  if(vId==390.&&vUV.y< -100.){
   vec2 local=vec2(vUV.x,vUV.y+128.);
   if(vWorld.z< -334.3&&vWorld.z> -337.5&&abs(vWorld.x+296.36)<4.1){
    vec2 delta=vWorld.xz-vec2(-296.3645,-330.4495);
    vec2 terrace=vec2(dot(delta,vec2(.999800,-.019999)),dot(delta,vec2(-.019999,-.999800)));
    float speck=filteredNoise(terrace*6.8),pocket=filteredNoise(terrace*2.0+vec2(2.,7.));
    float edge=abs(terrace.y-4.50)+.34*(pocket-.5);
    float soil=(1.-smoothstep(.40,1.24,edge))*(1.-smoothstep(2.80,3.35,abs(terrace.x+.10)));
    base=mix(base,mix(vec3(.36,.315,.225),vec3(.55,.50,.35),.48*speck+.52*pocket),soil*.89);
   }
   if(local.x> -2.&&local.x<4.3&&abs(local.y)<3.5){
    float fleck=filteredNoise(local*4.17+vec2(2.3,7.8)),mottle=noise(local*1.27+vec2(4.,8.9));
    vec2 edge=local+vec2(.15*(fleck-.5),.53*(mottle-.5)+.17*(fleck-.5));
    vec2 left=(edge-vec2(1.,-1.50))/vec2(2.65,1.50);
    vec2 right=(edge-vec2(2.03,1.04))/vec2(1.65,.77);
    float soilCover=max(smoothstep(0.,.54,1.-dot(left,left)),.74*smoothstep(0.,.54,1.-dot(right,right)));
    vec3 soil=mix(vec3(.34,.31,.245),vec3(.51,.47,.355),.46*fleck+.54*mottle);
    base=mix(base,soil,soilCover*(.82+.14*fleck));
   }
  }
  vec2 groundA=mat2(.8,-.6,.6,.8)*vWorld.xz,groundB=mat2(.9238795,.3826834,-.3826834,.9238795)*vWorld.xz;
  if(uSeason<=2.5){
   float macroG=leafNoise(groundA*.026)-.5,patchG=leafNoise(groundB*.12),clumpG=dist<110.?(1.-smoothstep(45.,110.,dist))*(leafNoise(groundB*.72)-.5):0.;
   float dryWarm=smoothstep(.42,.88,leafNoise(groundA*.065+vec2(4.1,1.9)));
   base*=vec3(.74,.82,.65)*(1.+.24*macroG+.16*clumpG)*mix(vec3(.86,.92,.79),vec3(1.01,.97,.82),patchG);
   base=mix(base,base*vec3(1.05,.96,.83),dryWarm*.26);
  }
  if(uSeason>2.5)base=vec3(.86,.89,.88);if(uSeason>1.5&&uSeason<2.5)base*=vec3(1.08,.96,.78);}`:''}${has(3,16)?`
 if(mat==16.){vec2 leaf=fract(vUV*3.)-.5;float vein=1.-smoothstep(.007,.021,abs(leaf.y));base*=1.-vein*.11;} if(mat==3.||mat==16.){float gNoise3=.91+.13*leafNoise(vWorld.xz*1.7);base*=gNoise3;float tone=hash(vec2(vId,vId*.41));if(uSeason>1.5&&uSeason<2.5)base=mix(vec3(.58,.23,.052),vec3(.89,.61,.14),tone);if(mat==3.&&(vId==849.||vId==842.||vId==390.)&&vUV.y< -2.){
   float dry=filteredNoise(vWorld.xz*4.1);
   if(vUV.y< -6.)base=mix(vec3(.37,.31,.19),vec3(.72,.56,.26),dry)*(uSeason==2.?1.:.82);
   else if(uSeason>1.5)base=mix(vec3(.43,.40,.27),vec3(.67,.61,.41),dry);
  }
  if(uSeason<.5)base=mix(base,vec3(.45,.63,.21),.22);if(uSeason>2.5)base=mix(base*.52,vec3(.86,.89,.91),smoothstep(.10,.65,gn.y)*.82);
  if(mat==3.&&vId==179.&&vUV.y< -3.&&dist<35.){
   if(vUV.y> -6.){
    base*=mix(.66,1.12,vUV.x);
    base=mix(base,vec3(.67,.65,.40),.28*smoothstep(.57,1.,vUV.x));
   }else if(vUV.y> -10.){
    vec2 uv=vec2(vUV.x*35.,(-8.-vUV.y)*18.);
    float row=floor(uv.y);uv.x+=.5*mod(row,2.);
    vec2 cell=fract(uv)-.5;
    float r=length(cell),angle=atan(cell.y,cell.x+1e-6);
    float lobes=.29+.13*cos(5.*angle+hash(floor(uv))*6.28);
    float petal=(1.-smoothstep(lobes-.08,lobes+.04,r))*smoothstep(.025,.18,r);
    float detail=1.-smoothstep(.24,.78,max(fwidth(uv.x),fwidth(uv.y)));
    base*=mix(.89,.63+.50*petal+.12*hash(floor(uv)),detail);
   }
  }
  if(mat==3.&&vId==252.&&vUV.y< -3.){
   bool head=vUV.y> -6.,blade=vUV.y> -10.&&!head;
   float height=clamp(vUV.x,0.,1.),dry=uSeason>2.5?1.:uSeason>1.5?.47+.51*height:.08;
   vec3 green=head?vec3(.46,.40,.35):(blade?vec3(.28,.40,.16):vec3(.44,.48,.23));
   vec3 plume=mix(vec3(.51,.37,.31),vec3(.82,.71,.63),smoothstep(-5.,-4.,vUV.y));
   vec3 straw=head?plume:(blade?vec3(.73,.44,.16):vec3(.75,.53,.25));
   base=mix(green,straw,dry)*gNoise3;
  }
  if(mat==3.&&vId==154.){
   float leafLight=.91+.12*(dist<45.?filteredNoise(vWorld.xz*2.1):leafNoise(vWorld.xz*2.1));
   base=vColor.rgb*leafLight*(uSeason>2.5?vec3(.88,.93,.82):vec3(1.));
  }
  if(mat==3.&&vId==1342.&&dist<45.){
   vec2 face=abs(gn.y)>.57?vWorld.xz:(abs(gn.x)>abs(gn.z)?vWorld.zy:vWorld.xy);
   float pocket=leafNoise(face*vec2(32.,43.)),spray=leafNoise(face*8.1);
   base=vColor.rgb*(.68+.41*pocket+.25*spray)*(uSeason>2.5?vec3(.89,.91,.76):vec3(1.));
  }
  rough=.88;}`:''}${needsCanopy?`
 // Trees46: evergreen needles stay green, deciduous crowns reveal the branch hierarchy in winter.
 if(mat==45.||mat==46.){float tone=leafHash(vec2(vId,41.)),hue=leafHash(vec2(vId,97.));
  // One coherent shoot tone follows each bough through height as well as plan.
  float shoot=leafNoise(vWorld.xz*.91+vWorld.y*vec2(.39,-.52));
  float clus=uPass!=3&&dist<18.?(leafNoise(vWorld.xz*4.8+vWorld.y*3.1)-.5)*(1.-smoothstep(10.,18.,dist)):0.;
  vec3 crownTint=mix(mix(vec3(.68,.82,.72),vec3(.84,.90,.74),hue),vec3(.95,.98,.84),tone);
  float form=floor(vUV.x*.5);
  bool evergreen=(mat==46.||form==4.||form==5.);
  base*=crownTint*mix(.86,1.10,shoot)*(1.+.16*clus);rough=.89;
  if(!evergreen&&uSeason<=1.5){
   vec3 sumTint=form==8.?vec3(1.06,1.09,.68):form==11.?vec3(.74,.91,.70):form==6.?vec3(.93,.98,.76):vec3(.84,.90,.82);
   base*=sumTint;
  }
  if(vUV.y< -5.){float tuft=fract(floor(fract(vUV.x)*15.)*.618+tone);base*=mix(vec3(.73,.79,.72),vec3(.99,.95,.80),tuft);}
  if(!evergreen){if(mat==45.){if(uSeason>1.5&&uSeason<2.5){
   vec3 greenLeaf=base;
   float branch=shoot;
   if(form==6.){float fringe=smoothstep(.53,.91,branch*.74+tone*.26);
    if(vId==800249.||vId==850252.){
     bool inner=vColor.b<72./255.;
     vec3 leafRGB=vId==800249.?(inner?vec3(101.,116.,73.):vec3(146.,146.,80.)):
                               (inner?vec3(106.,120.,80.):vec3(141.,145.,84.));
     greenLeaf*=leafRGB/(inner?vec3(106.,135.,77.):vec3(128.,155.,89.));
    }
    base=mix(greenLeaf*vec3(.92,.90,.66),vec3(.74,.60,.18),.32+.48*fringe);
    if(vId==800011.)base=mix(base,mix(vec3(.52,.49,.14),vec3(.88,.77,.21),branch),.69+.20*fringe);
    if(vId==800200.||vId==800422.){
     float spray=vUV.y< -5.?fract(floor(fract(vUV.x)*15.)*.618+tone):branch;
     float gold=smoothstep(.22,.82,.67*branch+.33*spray);
     base=mix(greenLeaf*vec3(.84,.86,.68),mix(vec3(.47,.32,.10),vec3(.80,.56,.16),branch),.25+.70*gold);
    }
   }else{
    vec3 ochre=mix(vec3(.45,.23,.078),vec3(.82,.59,.17),clamp(tone*.66+branch*.46,0.,1.));
    base=mix(base,ochre*(.76+.30*branch),smoothstep(.09,.78,tone+(branch-.5)*.24));
   }
   if(form==8.)base=mix(base,mix(vec3(.66,.42,.06),vec3(.99,.84,.16),branch),.90);
   if(form==9.)base=mix(base,mix(vec3(.48,.42,.092),vec3(.82,.75,.22),branch),.83);
   if(form==7.)base=mix(base,mix(vec3(.41,.085,.035),vec3(.79,.27,.065),branch),.85);
   if(form==11.)base=mix(greenLeaf*vec3(.86,.92,.78),vec3(.58,.56,.18),.22+.38*smoothstep(.45,.88,branch));
  }if(uSeason<.5)base=mix(base,vec3(.50,.66,.25),.13+.18*shoot);
   if(floor(vUV.x*.5)==8.&&dist<26.&&vUV.y>=0.){
    vec2 q=fract(vUV);
    float x=q.x-.5-(.18*q.y*(1.-q.y)+.017*(2.*q.y-1.));
    float radial=abs(x)/(.49*(.56+.44*(1.-abs(q.y*1.76-.83))));
    float row=(q.y-.155*radial)*3.-.39-step(0.,x)*.34;
    float across=fract(row+.5)-.5;
    float veinPhase=across/max(.18,radial)*13.;
    float resolve=(1.-smoothstep(.14,.48,fwidth(veinPhase)))*(1.-smoothstep(14.,26.,dist));
    float vein=1.-smoothstep(.04,.24,abs(fract(veinPhase+.5)-.5));
    base*=1.+resolve*(.095*vein-.025);
   }
  }}
  else{
   if(mat==45.)base*=vec3(.82,.87,.96);
   base*=mix(vec3(.74,.92,.92),vec3(1.02,1.00,.84),shoot);
   float neutral=dot(base,vec3(.25,.60,.15));
   base=mix(base,vec3(neutral),uSeason>2.5?.40:.12);
   if(uSeason>2.5)base*=vec3(1.06,.965,.94);
   if(uSeason>2.5)base=mix(base,vec3(.84,.88,.90),smoothstep(.52,.94,gn.y)*.24);
   if(uWeather==3.)base=mix(base,vec3(.88,.91,.93),smoothstep(.24,.84,gn.y)*.68);
  }
  float backLit=max(0.,dot(V,-uSun));backLit=backLit*backLit*backLit;
  base*=1.+backLit*(!evergreen?.16:.08);
 }`:''}${has(8)?`
 if(mat==8.){base=texture(uAtlas,vUV).rgb;rough=.8;}`:''}${has(48,49,50,51,52,53)?`
 if(mat>=48.&&mat<=53.&&abs(vId-1119.)<.1){base=texture(uScan1119,vec3(vUV,mat-48.)).rgb;rough=.8;}`:''}${has(54)?`
 if(mat==54.&&abs(vId-124.)<.1){base=texture(uScan1119,vec3(vUV,6.)).rgb;rough=.8;}`:''}${has(59)?`
 if(mat==59.&&vId==45.&&textureSize(uCentennialCarving,0).x>1){
  vec3 stone=texture(uCentennialCarving,vec2(vUV.x,1.-vUV.y)).rgb;
  vec2 slope=(stone.rg*255.-128.)*(1.7/127.);
  vec3 rightRaw=cross(vec3(0.,1.,0.),gn);vec3 right=dot(rightRaw,rightRaw)>1e-12?normalize(rightRaw):vec3(1.,0.,0.),up=cross(gn,right);
  n=normalize(gn+right*slope.x+up*slope.y);
  base*=mix(.82,1.,stone.b);rough=.82;
 }`:''}${has(9)?`
 if(mat==9.){rough=.30;metal=.72;}`:''}${has(10,14)?`
 if(mat==10.||mat==14.)rough=.62;`:''}${has(5)?`
 if(mat==5.){
  rough=.075;metal=.05;
  base=vColor.a>4.5?mix(vec3(.055,.075,.085),vColor.rgb*.34,.55):vec3(.055,.075,.085);
  if(vColor.a>5.5&&abs(gn.y)<.18){
   vec2 fw=max(fwidth(vUV),vec2(.0001)),edge=min(vUV,1.-vUV);
   vec2 inner=smoothstep(vec2(.002)-fw*.5,vec2(.022)+fw*.5,edge);
   base*=1.-.28*(1.-inner.x*inner.y)*(1.-smoothstep(.06,.25,max(fw.x,fw.y)));
  }
 }`:''}${has(18,21,29)?`
 if(mat==18.||mat==21.||mat==29.)campusBoundaryFinish(st,dist,base,n,rough);`:''}${needsShelter?`
 // Restrict the atlas fetch to architectural receivers and mapped ground.
 // The ceramic roof only needs precipitation exposure in wet weather.
 if(uIsolate<.5&&uExplode==0.&&vWorld.y<96.&&
    (mat==0.||mat==1.||mat==2.||mat==6.||mat==7.||mat==10.||mat==14.||mat==15.||
     (mat>=18.&&mat<=22.)||mat==24.||(mat==25.&&(uWeather==1.||uWeather==3.))||
     mat==26.||mat==34.||mat==35.||mat==36.||mat==40.||mat==62.)){
  shelter=campusShelterAt(vWorld,gn);
 }`:''}${has(1,10,14,18,21,24,27,30,31,35,36)?`
 // Architectural base splash-zone dampness and subtle under-eave patina.
 if(uPass!=3&&uIsolate<.5&&uExplode==0.&&abs(gn.y)<.45&&dist<110.&&
    (mat==1.||mat==10.||mat==14.||mat==18.||mat==21.||mat==24.||mat==27.||mat==30.||mat==31.||mat==35.||mat==36.)){
  float splash=(1.-smoothstep(.05,.72,max(0.,shelter.z)))*(1.-smoothstep(65.,110.,dist));
  base*=mix(1.,.79,splash);rough=mix(rough,max(rough,.92),splash*.55);
  float eaveShadow=clamp((1.-shelter.y)*.55+(1.-shelter.x)*.35,0.,.45)*smoothstep(.8,3.2,max(0.,shelter.z));
  base*=1.-eaveShadow*.18;
 }`:''}${has(0)?`
 // Under-canopy moss, wall-verge humus and autumn leaf litter on campus lawns.
 if(mat==0.&&uPass!=3&&uSeason<=2.5&&uIsolate<.5&&dist<120.){
  float underCanopy=smoothstep(.88,.32,shelter.x);
  if(underCanopy>.01){
   float humus=filteredNoise(vWorld.xz*3.1);
   vec3 mossTint=vec3(.56,.62,.48)*(.78+.38*humus);
   base=mix(base,base*mossTint,underCanopy*.68);
   if(uSeason>1.5){
    float litter=smoothstep(.54,.84,leafNoise(vWorld.xz*5.8));
    base=mix(base,vec3(.58,.36,.16)*(.75+.35*humus),underCanopy*litter*.42);
   }
  }
 }`:''}${has(2,7)?`
 if(uSeason>2.5&&(mat==2.||mat==7.))base=mix(base,vec3(.89,.93,.94),smoothstep(.10,.8,gn.y)*shelter.y);`:''}${has(18,19,21,24,25,26,40)?`
 if(uWeather==3.&&(mat==18.||mat==19.||mat==21.||mat==24.||mat==25.||mat==26.||mat==40.)){
  float wind=filteredNoise(vWorld.xz*.70);
  float settled=smoothstep(.38+wind*.13,.86,gn.y)*(.70+.18*wind)*shelter.y;
  base=mix(base,vec3(.83,.865,.90),settled);rough=mix(rough,.90,settled);
 }`:''}
 if(uWeather>.5&&uWeather<1.5){
  vec3 dry=base;float dryRough=rough;campusRainResponse(mat,gn.y,base,rough);
  base=mix(dry,base,shelter.y);rough=mix(dryRough,rough,shelter.y);
 }
 vec3 b0=max(base,vec3(.0));base=b0*b0*(.76+.24*b0);${has(0)?`
 // Clear-day ground reflectance fit; preserve snow and the original color ratios.
 if(mat==0.&&uSeason<=2.5)base*=mix(1.,.68,uDaylightShape);`:''}
 float ndl=max(0.,dot(n,uSun)),ndv=clamp(dot(n,V),.001,1.),sh=shadow(gn,ndl);
 vec3 F=vec3(.026),spec=vec3(0.);${m===null||![0,3,16,45,46].includes(m)?`
 if(ndl>0.&&sh>.001&&mat!=0.&&mat!=3.&&mat!=16.&&mat!=45.&&mat!=46.&&!(mat==6.&&vColor.a< -32.&&dist>14.)){
  vec3 hRaw=V+uSun;vec3 H=dot(hRaw,hRaw)>1e-12?normalize(hRaw):n;float ndh=max(0.,dot(n,H)),hdv=max(0.,dot(H,V));
  float a=rough*rough,a2=a*a,den=ndh*ndh*(a2-1.)+1.;float D=a2/(PI*den*den+.0001);float k=(rough+1.)*(rough+1.)/8.;float G=ndv/(ndv*(1.-k)+k)*ndl/(ndl*(1.-k)+k);
  float dielectric=(mat==5.||mat==28.||mat==44.)?.060:(mat==2.||mat==19.||mat==25.)?.044:(mat==9.||mat==20.||mat==29.||mat==32.||mat==37.||mat==43.)?.040:(mat==1.||mat==18.||mat==27.||mat==30.||mat==31.||mat==33.||mat==38.)?.026:(mat==22.||mat==24.||mat==40.||mat==55.||mat==56.||mat==60.)?.036:mat==6.?(vColor.a< -32.?.024:.040):.032;
  F=fresnel(hdv,mix(vec3(dielectric),base,metal));spec=D*G*F/(4.*ndv*ndl+.001);
 }`:''}
 vec3 kd=(1.-F)*(1.-metal);
 float ao=mix(.78,1.,smoothstep(.0,6.,vWorld.y));vec3 amb=mix(uAmbientGround,uAmbientSky,clamp(n.y*.5+.5,0.,1.));vec3 sunCol=uSunColor;
 // Uniform sky is only the broad lobe; zenith sky and ground bounce face
 // different directions. This shades form without a screen-space contrast filter.
 float skyHemisphere=clamp(n.y*.5+.5,0.,1.);
 float skyView=.72*skyHemisphere+.28*max(n.y,0.);
 float groundView=.70*(1.-skyHemisphere)+.30*max(-n.y,0.);
 vec3 directionalAmbient=uAmbientSky*skyView+uAmbientGround*groundView;
 amb=mix(amb,directionalAmbient,uDaylightShape);
 float obscured=(1.-shelter.x)*.78;
 ao=mix(.68,1.,smoothstep(.0,2.8,max(0.,shelter.z)));
 amb+=obscured*(uAmbientGround*.12-uAmbientSky*mix(skyHemisphere,skyView,uDaylightShape));${has(22)?`
 if(mat==22.&&vId==105.)amb-=uAmbientSky*mix(skyHemisphere,skyView,uDaylightShape)*(1.-obscured)*(1.-vColor.a);`:''}
 vec3 col=base*amb*ao+(kd*base/PI+spec)*sunCol*ndl*sh;
 vec3 sunBounce=uSunColor*vec3(.11,.095,.072)*max(0.,.45-.55*n.y)*(.35+.65*max(0.,dot(n,-uSun)))*smoothstep(.02,.30,uSun.y);col+=base*sunBounce*ao;${has(3,16,45,46)?`

 if(mat==3.||mat==16.||mat==45.||mat==46.){
  float ndvLeaf=max(.001,dot(n,V)),rim1=1.-ndvLeaf,rimLeaf=rim1*rim1;
  float tSun=max(0.,dot(-uSun,V)),through=tSun*tSun*tSun*(.38+.62*rimLeaf);
  vec3 transmission=vec3(.83,1.09,.55)*(.062+.32*through);
  bool leafEvergreen=mat==46.||(mat==45.&&(floor(vUV.x*.5)==4.||floor(vUV.x*.5)==5.));
  if(mat==45.&&!leafEvergreen)transmission=vec3(.88,.96,.62)*(.055+.40*through);
  if(leafEvergreen)transmission=vec3(.79,.91,.61)*(.032+.16*through);
  float wrapSun=max(0.,dot(n,uSun)*.42+.35)*(1.-ndl);
  col+=base*transmission*sunCol*(wrapSun+through*.55)*mix(.22,1.,sh);
  float leafSpec=0.;
  if(uWeather==1.||dist<35.){
   vec3 lhRaw=V+uSun;float sDot=max(0.,dot(n,dot(lhRaw,lhRaw)>1e-12?normalize(lhRaw):n)),s2=sDot*sDot,s4=s2*s2,s8=s4*s4;
   leafSpec=(uWeather==1.?s8*s8*s8*s8*s4*s2:s8*s8*s2)*(uWeather==1.?.10:.005);
  }
  col+=leafSpec*sunCol*sh+base*uAmbientSky*rimLeaf*.055;
  if(uAmbientSky.g<.22&&vId>799999.){
   float nightGlow=smoothstep(.22,.08,uAmbientSky.g)*exp(-max(0.,vWorld.y-1.5)*.20);
   col+=base*vec3(.95,.60,.24)*nightGlow*.15;
  }
 }`:''}${needsGlass?`
 if(mat==5.||mat==28.){
  vec3 glassUp=abs(gn.y)<.9?vec3(0.,1.,0.):vec3(0.,0.,1.);
  vec3 glassRight=normalize(cross(glassUp,gn));
  glassUp=cross(gn,glassRight);
  float along=dot(vWorld,glassRight);
  vec2 paneId=floor(vec2(along*.58,vWorld.y*.42));
  vec2 bow=(vec2(leafHash(paneId),leafHash(paneId+19.))-.5)*.020;
  vec3 glassN=normalize(n+glassRight*bow.x+glassUp*bow.y);
  vec3 R=reflect(-V,glassN);
  float towardSky=smoothstep(-.18,.62,R.y);
  vec3 sky=mix(horizonLight(R),uZenith,smoothstep(.0,.92,R.y));${primaryMixed?'':`
  if(uPhotoSky>.5&&R.y>0.){
   vec3 plate=cloudPlate(R,uTime,2.4+rough*2.);
   vec3 tint=mix(vec3(1.,.94,.84),vec3(1.,.63,.37),1.-smoothstep(.08,.5,uSun.y));
   sky=cloudRadiance(sky,horizonLight(R),uZenith,tint,clamp(max(max(uSunColor.r,uSunColor.g),uSunColor.b)*.34,0.,1.),uSkyCover,plate,R.y,max(0.,dot(R,uSolarDirection)));
  }`}
  vec3 env=mix(uAmbientGround*.38,sky,towardSky);${primaryMixed?'':`
  if(uIsolate<.5&&uExplode==0.&&dist<150.)env=facadeEnvironment(env,R,vWorld,vId,uSeason,uAmbientSky*.70+uAmbientGround*.42);`}
  float fresnelGlass=.065+.88*pow(max(0.,1.-ndv),4.5);
  vec2 baseGrid=vec2(along*.31+vId*.37,(vWorld.y+.45)*.30);
  vec2 bay=floor(baseGrid),cell=fract(baseGrid);
  vec3 roomLit=col*.65;
  float blindMask=0.;
  if(abs(gn.y)<.70&&uPass!=3&&dist<160.){
   float rX=dot(-V,glassRight),rY=dot(-V,glassUp),rZ=max(.08,-dot(-V,gn));
   float tBack=.52/rZ;
   float tSide=rX>.001?(1.-cell.x)/rX:(rX<-.001?-cell.x/rX:99.);
   float tCeil=rY>.001?(1.-cell.y)/rY:(rY<-.001?-cell.y/rY:99.);
   float tHit=min(tBack,min(max(tSide,.001),max(tCeil,.001)));
   vec3 hp=vec3(cell,0.)+vec3(rX,rY,rZ)*tHit;
   bool isBack=hp.z>=.512,isCeil=hp.y>=.985&&!isBack,isFloor=hp.y<=.015&&!isBack;
   vec3 wallTint=mix(vec3(.21,.20,.18),vec3(.13,.15,.18),leafHash(bay+3.1));
   float surfaceShade=isBack?1.:(isCeil?.48:(isFloor?.64:.54));
   float depthOcc=1.-.42*smoothstep(0.,.52,hp.z);
   vec3 roomAlbedo=wallTint*surfaceShade*depthOcc*sqrt(max(vColor.rgb,vec3(.15)));
   float lampRect=isCeil&&abs(hp.x-.5)<.22&&abs(hp.z-.26)<.12?1.:0.;
   roomLit=roomAlbedo*(uAmbientSky*.75+uAmbientGround*.45+uSunColor*.08*sh);
   float blindDrop=.16+.56*leafHash(bay+vec2(vId,47.));
   if(cell.y>1.-blindDrop){
    float slat=dist<50.?.86+.14*cos(cell.y*88.):.92;
    vec3 blindCol=vec3(.30,.29,.26)*slat*(uAmbientSky*.85+uAmbientGround*.5+uSunColor*.14*sh);
    blindMask=.78;
    roomLit=mix(roomLit,blindCol,blindMask);
   }
   float sash=smoothstep(0.,.06,min(cell.x,1.-cell.x))*smoothstep(0.,.06,min(cell.y,1.-cell.y));
   roomLit*=mix(.58,1.,sash);
   if(uDay<.96){
    float activeRoom=smoothstep(.42,.68,leafHash(bay+vec2(vId,13.)));
    vec3 bulb=mix(vec3(1.65,.88,.34),vec3(1.22,1.06,.78),leafHash(bay.yx+9.));
    float emission=activeRoom*(isBack?.85:(isCeil?(lampRect>0.?2.1:.55):.72))*(1.-.52*blindMask)*sash;
    roomLit+=bulb*emission*(1.-uDay);
   }
  }else if(uDay<.96&&abs(gn.y)<.70){
   float activeRoom=smoothstep(.44,.70,leafHash(bay+vec2(vId,13.)));
   vec3 bulb=mix(vec3(1.55,.86,.34),vec3(1.18,1.02,.74),leafHash(bay.yx+9.));
   float sash=smoothstep(0.,.08,min(cell.x,1.-cell.x))*smoothstep(0.,.08,min(cell.y,1.-cell.y));
   roomLit+=bulb*activeRoom*.78*sash*(1.-uDay);
  }
  vec3 sunGlint=uSunColor*pow(max(0.,dot(R,uSun)),220.)*sh*.42;
  float reflMix=clamp((mat==28.?.24:.18)+fresnelGlass*.82,0.,.96);
  col=mix(roomLit,env*(mat==28.?vec3(.84,.94,1.):vec3(.90,.96,.99)),reflMix)+sunGlint;
 }`:''}${has(2,6,9,19,20,25,29,32,37,43)?`
 if((metal>.5||mat==2.||(mat==6.&&vColor.a>=-32.)||mat==19.||mat==25.||mat==9.||mat==20.||mat==29.||mat==32.||mat==37.||mat==43.)&&rough<.96&&(uPass!=3||mat==2.||mat==19.||mat==25.||metal>.5)){
  vec3 R=reflect(-V,n);
  vec3 envSky=mix(horizonLight(R),uZenith,smoothstep(.0,.88,max(0.,R.y)));
  vec3 env=mix(uAmbientGround*.45,envSky,smoothstep(-.22,.52,R.y));
  float envDielectric=(mat==2.||mat==19.||mat==25.)?.038:(mat==9.||mat==20.||mat==29.||mat==32.||mat==37.||mat==43.)?.040:(mat==6.&&vColor.a< -32.)?.022:.032;
  vec3 f0Env=mix(vec3(envDielectric),base,metal);
  vec3 f90Env=mix(vec3(max(envDielectric,1.-rough)),vec3(1.),metal);
  vec3 envF=f0Env+(f90Env-f0Env)*(1.-ndv)*(1.-ndv)*(1.-ndv)*(1.-ndv)*(1.-ndv);
  float g1=max(0.,1.-rough),gloss=g1*g1/(1.+.15*(1.-g1));
  float envWeight=metal>.5?.88:(mat==2.||mat==19.||mat==20.||mat==25.||mat==29.||(mat==6.&&vColor.a>= -32.))?.50:.16;
  col+=env*envF*gloss*envWeight*shelter.x;
 }`:''}${has(12)?`
 if(mat==12.)col=base*(.85+(1.-uDay)*7.5);`:''}${has(0)?`
 if(mat==0.&&uSeason<=2.5){
  float gt=1.-ndv,grassVelvet=gt*gt*gt*(.6+.4*gt);
  col+=base*grassVelvet*(uSunColor*vec3(.016,.022,.010)*(.35+.65*sh)+uAmbientSky*vec3(.012,.018,.010))*shelter.x;
 }`:''}${needsWater?`
 // Keep the existing sunken garden pool waves; lake ripples use metre-space phases.
 // Pixel filtering removes unresolved ripple frequencies, not reflection detail.
 if(mat==4.){
  bool gardenPool=vId==uCalmWaterId,inkstone=vId==1343.;vec2 w;float rainRingHi=0.;
  vec2 mappedBank=vec2(1.);
  if(vId==uShoreId)mappedBank=texture(uShoreDistance,(vWorld.xz-uShoreBounds.xy)*uShoreBounds.zw).rg;
  float bankDistance=mappedBank.r*uShoreRange;
  float openWater=smoothstep(.25,3.0,bankDistance);
  if(inkstone){
   float r=length(vUV),phase=20.*r-2.2*uTime;
   w=.012*cos(phase)*exp(-1.48*r)*(1.-smoothstep(.5,2.2,fwidth(phase)))*vUV/max(.06,r);
  }else if(gardenPool){
   w=vec2(sin(vWorld.x*.37+vWorld.z*.22+uTime*.63)+.43*sin(vWorld.x*1.27-vWorld.z*.43-uTime*.91)+.17*sin(vWorld.x*2.13+vWorld.z*1.90+uTime*.24),cos(vWorld.z*.31-vWorld.x*.24+uTime*.44)+.40*cos(vWorld.z*1.60+vWorld.x*.21-uTime*.80)+.14*cos(vWorld.x*2.31-vWorld.z*.63+uTime*.53))*.018;
  }else{
   vec2 p=vWorld.xz;
   const mat2 turn=mat2(.80,-.60,.60,.80);
   vec2 dx=dFdx(p),dy=dFdy(p);
   vec2 broad=textureGrad(uWaveSlope,p/12.+vec2(-.024,-.009)*uTime,dx/12.,dy/12.).rg*2.-1.;
   vec2 fine=textureGrad(uWaveSlope,turn*p/7.7+vec2(-.031,.015)*uTime,turn*dx/7.7,turn*dy/7.7).ba*2.-1.;
   float gust=.88+.12*sin(dot(p,vec2(.033,-.016))-uTime*.073);
   if(vId==uShoreId)gust*=mix(.24,.83,smoothstep(.02,.94,mappedBank.g));
   float swell=dot(p,vec2(1.91,.79))-uTime*1.22;
   w=(.115*broad+.064*transpose(turn)*fine+vec2(.006,.002)*cos(swell)*(1.-smoothstep(.7,2.5,fwidth(swell))))*gust;
   if(uWeather==1.){
    w*=1.30;
    vec2 g1=p*1.45,c1=floor(g1),o1=fract(g1)-(.30+.40*vec2(leafHash(c1),leafHash(c1+27.)));
    float r1=length(o1),a1=fract(uTime*.96+leafHash(c1+71.)),rad1=.035+.285*a1;
    float env1=exp(-380.*(r1-rad1)*(r1-rad1))*(1.-a1)*smoothstep(.0,.10,a1)*(1.-smoothstep(.30,.36,r1));
    float f1=1.-smoothstep(.04,.26,max(length(dFdx(g1)),length(dFdy(g1))));
    w+=o1/max(r1,.012)*env1*sin((r1-rad1)*82.)*.20*f1;
    vec2 g2=p*.46+vec2(7.3,3.1),c2=floor(g2),o2=fract(g2)-(.28+.44*vec2(leafHash(c2+19.),leafHash(c2+53.)));
    float r2=length(o2),a2=fract(uTime*.72+leafHash(c2+89.)),rad2=.045+.34*a2;
    float env2=exp(-200.*(r2-rad2)*(r2-rad2))*(1.-a2)*smoothstep(.0,.12,a2)*(1.-smoothstep(.36,.42,r2));
    float f2=1.-smoothstep(.05,.62,max(length(dFdx(g2)),length(dFdy(g2))));
    w+=o2/max(r2,.015)*env2*sin((r2-rad2)*52.)*.30*f2;
    rainRingHi=(env1*f1*.65+env2*f2*1.15)*openWater;
   }
  }
  w*=mix(.45,1.,openWater);
  n=normalize(vec3(w.x,1.,w.y));
  bool spilling=gardenPool&&abs(gn.y)<.85;
  if(spilling){
   vec3 tRaw=vec3(-gn.z,0.,gn.x);vec3 tangent=dot(tRaw,tRaw)>1e-12?normalize(tRaw):vec3(1.,0.,0.);
   float line=dot(vWorld,tangent)*48.,pulse=vWorld.y*25.+uTime*4.8;
   float filterWidth=1.-smoothstep(.65,3.14,fwidth(line));
   n=normalize(gn+tangent*(.045*sin(line+.5*sin(pulse))*filterWidth)+vec3(0.,.025*sin(pulse),0.));
  }
  vec2 uv=abs(vReflection.w)>1e-6?vReflection.xy/vReflection.w*.5+.5:vec2(.5);
  vec2 inset=min(uv,1.-uv);
  float edge=gardenPool?1.:smoothstep(.002,.025,min(inset.x,inset.y));
  vec2 offset=w*.09;
  if(!gardenPool){
   vec3 bend=2.*vec3(V.y*w.x,dot(V.xz,w),V.y*w.y);
   vec4 q=uReflectionVP*vec4(bend,0.);
   vec2 slope=(q.xy-(uv*2.-1.)*q.w)*.105;
   float yAmp=.0035+(1.-.55*uDay)*.015;
   offset=vec2(slope.x*(.0032/(.0032+abs(slope.x))),slope.y*(yAmp/(yAmp+abs(slope.y))))*edge;
  }
  vec2 reflectionUV=clamp(uv+offset,vec2(.002),vec2(.998));
  vec3 reflected=texture(uReflectionMap,reflectionUV).rgb;
  if(uDay<.70&&!gardenPool){
   vec3 rUp=texture(uReflectionMap,clamp(reflectionUV+vec2(0.,.0028),vec2(.002),vec2(.998))).rgb;
   vec3 rDn=texture(uReflectionMap,clamp(reflectionUV-vec2(0.,.0028),vec2(.002),vec2(.998))).rgb;
   reflected=.5*reflected+.25*(rUp+rDn);
  }
  if(any(isnan(reflected))||any(isinf(reflected)))reflected=vec3(0.);
  reflected=max(reflected,vec3(0.));
  vec3 ref=uHDR>.5?reflected:acesInput(reflected);
  float viewFacing=clamp(dot(n,V),0.,1.);
  float f;vec3 water;
  if(inkstone){
   f=.07+.92*pow(max(0.,1.-viewFacing),3.);
   water=mix(vec3(.009,.012,.012),vec3(.039,.044,.043),uDay)*(.78+.22*sh);
  }else if(gardenPool){
   f=.10+.82*pow(max(0.,1.-viewFacing),3.);
   water=mix(vec3(.005,.014,.012),vec3(.014,.044,.033),uDay);
   water*=mix(1.,.66+.34*sh,uDay)*mix(.82,1.,openWater);
  }else{
   float facing=viewFacing;
   f=.0204+.9796*pow(max(0.,1.-facing),5.);
   float opticalThickness=mix(.25,2.8,smoothstep(.15,7.,bankDistance));
   float transmittedCos=sqrt(max(.4375,1.-.5625*(1.-facing*facing)));
   vec3 transmission=exp(-vec3(1.65,.62,.42)*(opticalThickness/transmittedCos));
   water=mix(vec3(.014,.050,.035),vec3(.075,.095,.054),transmission);
   vec3 skyIrradiance=uAmbientSky+uSunColor*.13*max(uSun.y,0.);
   water*=vec3(.21)+skyIrradiance*1.48;
   water*=mix(1.,.74+.26*sh,uDay);
  }
  if(spilling){
   vec3 direction=reflect(-V,n);
   ref=mix(vec3(.095,.088,.068)*uDay,horizonLight(direction),smoothstep(-.24,.28,direction.y));
   water+=vec3(.026,.030,.025)*uDay;
  }
  col=mix(water,ref,f);
  if(uWeather==1.&&!gardenPool&&!inkstone)col+=(uAmbientSky*.22+vec3(.035))*rainRingHi;
  vec3 whRaw=V+uSun;vec3 wH=dot(whRaw,whRaw)>1e-12?normalize(whRaw):n;float wNH=max(0.,dot(n,wH));
  float glint=pow(wNH,gardenPool?240.:520.)*.95+pow(wNH,85.)*.14;
  col+=glint*uSunColor*(gardenPool?.39:.66)*sh;
  if(uSeason>2.5){
   float bankFrost=1.-smoothstep(.4,4.2,bankDistance);
   float drift=clamp(smoothstep(.24,.76,noise(vWorld.xz*.075)*.62+filteredNoise(vWorld.xz*.55)*.38)+bankFrost*.32,0.,1.);
   vec3 iceTint=mix(vec3(.28,.43,.50),vec3(.83,.88,.92),drift);
   vec3 iceLit=iceTint*(uAmbientSky*.98+uAmbientGround*.48+uSunColor*max(0.,uSun.y)*.32*sh);
   float iceSpec=pow(wNH,72.)*.34*(1.-drift*.55);
   col=mix(col,iceLit,mix(.64,.93,drift))+iceSpec*uSunColor*sh;
  }
 }`:''}${has(17)?`
 if(mat==17.)col=pow(vec3(.22,.64,.57),vec3(2.2))*.8;`:''}${has(62)?`
 if(mat==62.&&uDay<1.){
  float dx=abs(fract(vUV.x)-.5)*6.,h=max(0.,vUV.y),spread=.32+.31*h;
  float wash=exp(-dx*dx/(spread*spread))/(1.+.63*h*h);
  col+=base*vec3(1.12,.74,.40)*wash*(1.-uDay);
 }`:''}${has(63)?`
 if(mat==63.)col+=vec3(2.1,1.43,.84)*(1.-uDay);`:''}${m===null||![4,12,17].includes(m)?`
 if(uDay<.88&&uIsolate<.5&&mat!=4.&&mat!=12.&&mat!=17.){
  float duskLit=smoothstep(.88,.12,uDay);
  if(vId==96.){
   float eaveWash=pow(max(0.,.65-n.y),1.4)+.30*smoothstep(.5,9.,shelter.z);
   float tier=.62+.38*smoothstep(.2,.85,fract((vWorld.y-11.3)/1.7));
   float towerFade=mix(1.,.52,smoothstep(10.,34.,shelter.z));
   col+=min(base,vec3(.34))*vec3(2.05,1.38,.66)*duskLit*(mat==2.?1.10:.82)*eaveWash*tier*towerFade;
  }else if(vId==54.){
   float gateFace=1.-smoothstep(.45,.82,abs(gn.y));
   col+=min(base,vec3(.24))*vec3(1.70,1.02,.42)*duskLit*.34*gateFace*exp(-max(0.,vWorld.y-1.2)*.15);
  }else if(vId==1.||vId==45.||vId==105.||vId==154.||vId==1108.||vId==1109.||vId==1102.){
   float wallUplight=1.-smoothstep(.25,.55,abs(gn.y));
   col+=min(base,vec3(.19))*vec3(1.32,.86,.40)*duskLit*.16*wallUplight*exp(-max(0.,shelter.z)*.18);
  }
  float gDist=length(vWorld.xz-vec2(-461.16,-142.34));
  if(gDist<13.5&&mat!=0.&&vId!=54.){
   float gWash=(1.-smoothstep(3.5,13.5,gDist))*exp(-max(0.,vWorld.y-1.2)*.24);
   col+=min(base,vec3(.13))*vec3(1.55,.94,.40)*duskLit*gWash*.17;
  }${has(7,15)?`
  if(mat==15.||(mat==7.&&vId<.5)){
   // Continuous warm streetlamp ambient restricted to ground-level campus roads and unowned footpaths
   // (never lawns, sports pitches, outer void, building plazas, or elevated concrete roofs).
   vec2 cp=(vWorld.xz-vec2(-20.,20.))/vec2(520.,620.);
   float groundBand=1.-smoothstep(1.0,2.4,max(0.,shelter.z));
   float inCampus=(1.-smoothstep(.76,1.02,max(abs(cp.x),abs(cp.y))))*groundBand;
   vec2 rA=mat2(.80,-.60,.60,.80)*vWorld.xz,rB=mat2(-.60,-.80,.80,-.60)*vWorld.xz;
   float lampGlow=.35+.65*smoothstep(.26,.78,leafNoise(rA*.042)*.58+leafNoise(rB*.085)*.42);
   vec3 lampBase=mat==15.?min(base,vec3(.055)):min(base,vec3(.020));
   col+=lampBase*vec3(1.18,.78,.36)*duskLit*lampGlow*inCampus*(mat==15.?.13:.055)*mix(.55,1.,shelter.x);
  }`:''}
 }`:''}
 if(uWeather>1.5&&uWeather<2.5)col*=.88;
 if(abs(vId-uSelected)<.1&&uSelected>.5){float rim=pow(clamp(1.-abs(dot(n,V)),0.,1.),3.);col=mix(col,vec3(.73,.80,.71),rim*.16);}
 if(false){float ring=1.-smoothstep(.15,.8,abs(length(vWorld.xz-uSelection.xy)-uSelection.z));col=mix(col,vec3(.39,.45,.36),ring*.20);}
 if(uIsolate>.5&&vId>999998.)col=vec3(.82,.86,.89)*(.65+.35*sh);
 // Polished wet stone reflects more sky at grazing angles. Apertures and
 // foliage keep their own response. No extra texture or screen-space pass.${has(6,7,10,15,21,26,34,40,55,60)?`
 if(uWeather==1.&&(mat==6.||mat==7.||mat==10.||mat==15.||mat==21.||mat==26.||mat==34.||mat==40.||mat==55.||mat==60.)){
  float flatUp=smoothstep(.36,.92,gn.y);
  float macro=noise(vWorld.xz*.17)*.62+noise(vWorld.xz*.58)*.38;
  float puddle=smoothstep(.42,.68,macro)*flatUp;
  col*=1.-.26*puddle*shelter.y;
  float fres=pow(max(0.,1.-ndv),3.8);
  float dampSheen=flatUp*(.024+.10*fres)*(1.-puddle);
  float poolRefl=puddle*(.14+.62*fres);
  float wet=clamp(dampSheen+poolRefl,0.,.72)*shelter.y;
  vec3 pnRaw=mix(n,gn,puddle*.92);vec3 pn=dot(pnRaw,pnRaw)>1e-12?normalize(pnRaw):gn;
  vec3 r=reflect(-V,pn);
  vec3 h=horizonLight(r),wetSky=mix(h,uZenith,smoothstep(.0,.82,r.y));
  if(uPhotoSky>.5)wetSky=cloudRadiance(wetSky,h,uZenith,vec3(1.),.12,uSkyCover,cloudPlate(r,uTime,4.),max(0.,r.y),0.);
  col=mix(col,wetSky,wet);
 }`:''}
 float dFog=dist*uFog*mix(1.10,.64,smoothstep(6.,165.,max(0.,(uEye.y+vWorld.y)*.5-uWaterLevel)));
 float fog=min(.96,1.-exp2(-1.44269504*dFog*sqrt(dFog)));
 float sunScatter=0.;if(uWeather<.9&&uSun.y>.02){float s1=max(0.,dot(-V,uSolarDirection)),s2=s1*s1;sunScatter=s2*s2*s2*s1*smoothstep(.02,.28,uSun.y)*(1.-smoothstep(.4,.9,uWeather));}
 col=mix(col,horizonLight(-V)+uSunColor*sunScatter*.085,fog);
 if(any(isnan(col))||any(isinf(col)))col=vec3(0.);
 col=max(col,vec3(0.));
 if(uHDR<.5)col=pow(aces(col*1.10),vec3(1./2.2));
 frag=vec4(col,1.);
}`;
 return src;
}
const FRAG=surfaceFragment();
const MIXED_SURFACE_FRAG=surfaceFragment({soil:true,asphalt:true,paving:true});
// Material 44 is an explicitly ordered, single-pane glass surface. Keep the
// existing opaque shader unchanged so previous materials retain their appearance.
// Specialize the existing surface shader for leaf-card draws. Keep the exact
// foliage/lighting expressions; omit only unreachable stone, glass and water
// branches. Vertex UVs used by masonry/reflections are dead on these materials.
// These routes validate every instance material before drawing. Preserve its
// actual varying while folding only predicates with the same result throughout
// the routed family. Wind, normal transforms and explode offsets stay dynamic.
function megaVertexSource(vs,packed24=false){
 const fetchRow='int megaBase=texelFetch(uMegaRemap,ivec2(megaSlot&255,megaSlot>>8),0).r;int megaRow=megaBase>=0?(megaBase+gl_InstanceID):texelFetch(uMegaRemap,ivec2(((-megaBase-1)+gl_InstanceID)&255,((-megaBase-1)+gl_InstanceID)>>8),0).r;';
 let s=vs
  .replace('layout(location=3) in mat4 iMatrix;layout(location=7) in vec4 iColor;layout(location=8) in vec4 iMeta;layout(location=9) in vec4 iUV;',
   'uniform highp sampler2D uMegaTable;uniform highp isampler2D uMegaRemap;mat4 iMatrix;vec4 iColor;vec4 iMeta;vec4 iUV;')
  .replace('vec2 aUV=aEncodedUV.z==0.?aEncodedUV.xy:(aEncodedUV.z==1.?aPosition.xz:faceUV);',
   packed24
    ?`int megaSlot=int(floor(aMegaTag*.25+.01));${fetchRow}float aUVMode=aMegaTag-float(megaSlot)*4.;int megaY=megaRow>>8,megaX=(megaRow&255)*7;iMatrix=mat4(texelFetch(uMegaTable,ivec2(megaX,megaY),0),texelFetch(uMegaTable,ivec2(megaX+1,megaY),0),texelFetch(uMegaTable,ivec2(megaX+2,megaY),0),texelFetch(uMegaTable,ivec2(megaX+3,megaY),0));iColor=texelFetch(uMegaTable,ivec2(megaX+4,megaY),0);iMeta=texelFetch(uMegaTable,ivec2(megaX+5,megaY),0);iUV=texelFetch(uMegaTable,ivec2(megaX+6,megaY),0);vec2 aUV=aUVMode==0.?aEncodedUV:(aUVMode==1.?aPosition.xz:faceUV);`
    :`int megaSlot=int(floor(aEncodedUV.z*.25+.01));${fetchRow}float aUVMode=aEncodedUV.z-float(megaSlot)*4.;int megaY=megaRow>>8,megaX=(megaRow&255)*7;iMatrix=mat4(texelFetch(uMegaTable,ivec2(megaX,megaY),0),texelFetch(uMegaTable,ivec2(megaX+1,megaY),0),texelFetch(uMegaTable,ivec2(megaX+2,megaY),0),texelFetch(uMegaTable,ivec2(megaX+3,megaY),0));iColor=texelFetch(uMegaTable,ivec2(megaX+4,megaY),0);iMeta=texelFetch(uMegaTable,ivec2(megaX+5,megaY),0);iUV=texelFetch(uMegaTable,ivec2(megaX+6,megaY),0);vec2 aUV=aUVMode==0.?aEncodedUV.xy:(aUVMode==1.?aPosition.xz:faceUV);`);
 if(packed24)s=s.replace('layout(location=2) in vec3 aEncodedUV;','layout(location=2) in vec2 aEncodedUV;layout(location=3) in float aMegaTag;');
 return s;
}
function megaDepthVertexSource(vs,packed24=false){
 const fetchRow='int megaBase=texelFetch(uMegaRemap,ivec2(megaSlot&255,megaSlot>>8),0).r;int megaRow=megaBase>=0?(megaBase+gl_InstanceID):texelFetch(uMegaRemap,ivec2(((-megaBase-1)+gl_InstanceID)&255,((-megaBase-1)+gl_InstanceID)>>8),0).r;';
 let s=vs
  .replace('layout(location=3) in mat4 iMatrix;layout(location=7) in vec4 iColor;layout(location=8) in vec4 iMeta;layout(location=9) in vec4 iUV;',
   'uniform highp sampler2D uMegaTable;uniform highp isampler2D uMegaRemap;mat4 iMatrix;vec4 iColor,iMeta,iUV;')
  .replace('void main(){',
   packed24
    ?`void main(){\n int megaSlot=int(floor(aMegaTag*.25+.01));${fetchRow}float aUVMode=aMegaTag-float(megaSlot)*4.;int megaY=megaRow>>8,megaX=(megaRow&255)*7;iMatrix=mat4(texelFetch(uMegaTable,ivec2(megaX,megaY),0),texelFetch(uMegaTable,ivec2(megaX+1,megaY),0),texelFetch(uMegaTable,ivec2(megaX+2,megaY),0),texelFetch(uMegaTable,ivec2(megaX+3,megaY),0));iColor=texelFetch(uMegaTable,ivec2(megaX+4,megaY),0);iMeta=texelFetch(uMegaTable,ivec2(megaX+5,megaY),0);iUV=texelFetch(uMegaTable,ivec2(megaX+6,megaY),0);`
    :`void main(){\n int megaSlot=int(floor(aEncodedUV.z*.25+.01));${fetchRow}float aUVMode=aEncodedUV.z-float(megaSlot)*4.;int megaY=megaRow>>8,megaX=(megaRow&255)*7;iMatrix=mat4(texelFetch(uMegaTable,ivec2(megaX,megaY),0),texelFetch(uMegaTable,ivec2(megaX+1,megaY),0),texelFetch(uMegaTable,ivec2(megaX+2,megaY),0),texelFetch(uMegaTable,ivec2(megaX+3,megaY),0));iColor=texelFetch(uMegaTable,ivec2(megaX+4,megaY),0);iMeta=texelFetch(uMegaTable,ivec2(megaX+5,megaY),0);iUV=texelFetch(uMegaTable,ivec2(megaX+6,megaY),0);`)
  .replace('vec2 aUV=aEncodedUV.z==0.?aEncodedUV.xy:(aEncodedUV.z==1.?aPosition.xz:faceUV);',
   packed24?'vec2 aUV=aUVMode==0.?aEncodedUV:(aUVMode==1.?aPosition.xz:faceUV);':'vec2 aUV=aUVMode==0.?aEncodedUV.xy:(aUVMode==1.?aPosition.xz:faceUV);');
 if(packed24)s=s.replace('layout(location=2) in vec3 aEncodedUV;','layout(location=2) in vec2 aEncodedUV;layout(location=3) in float aMegaTag;');
 return s;
}
function materialPredicates(source,representative){return source.replace(/\biMeta\.x(?===)/g,representative);}
// The mapped wood program uses VERT, since only tree bark can move its roots.
// Other opaque families and foliage can discard the complete deformation.
const COMMON_OPAQUE_VERT=materialPredicates(VERT,'25.0'); // ceramic, masonry and ground
// Reuse only the source equations reachable in the two leaf materials.
function shaderSection(source,begin,end){
 const first=source.indexOf(begin),last=source.indexOf(end,first+begin.length);
 if(first<0||last<0)throw Error('Missing shader section '+begin);
 return source.slice(first,last);
}
// Colour and reflection use these programs. Picking and the shadow camera
// keep VERT and their original cutout paths. Source spans deliberately share
// the authoritative wind, cutout, autumn/snow, shadow and lighting equations.
const FOLIAGEVERT=`#version 300 es
precision highp float;
`+shaderSection(VERT,'layout(location=0)','uniform mat4 uVP;')+`
uniform mat4 uVP;uniform mat4 uLightVP;uniform float uTime;uniform float uTreeSway;uniform float uSelected;
uniform float uExplode;uniform float uGeneralCrownNormal;
out vec3 vWorld;out vec3 vNormal;out vec3 vColor;out vec2 vUV;out vec4 vShadow;
flat out float vId;flat out float vMat;out vec2 vLeafSeed;
float leafSeedHash(float id,float k){uvec2 q=uvec2(ivec2(int(floor(id)),int(k)));uint h=q.x*1664525u+q.y*1013904223u;h^=h>>16;h*=2246822519u;h^=h>>13;return float(h&16777215u)/16777216.;}
`+shaderSection(VERT,'void main(){',' vec3 vnRaw=')+`
 if(uGeneralCrownNormal>.5||iColor.a==7.){
  vec3 vnRaw=nx*aNormal.x/dot(nx,nx)+ny*aNormal.y/dot(ny,ny)+nz*aNormal.z/dot(nz,nz);
  vNormal=(!any(isnan(vnRaw))&&!any(isinf(vnRaw))&&dot(vnRaw,vnRaw)>1e-12)?normalize(vnRaw):vec3(0.,1.,0.);
 }else{vec3 vnRaw=mat3(iMatrix)*aNormal;vNormal=dot(vnRaw,vnRaw)>1e-12?normalize(vnRaw):vec3(0.,1.,0.);}
 vWorld=w.xyz;vUV=iUV.xy+aUV*iUV.zw;
 float crown=smoothstep(.18,.96,aPosition.y);
 bool unitCrown=abs(aPosition.x)<1.2&&abs(aPosition.z)<1.2&&aPosition.y>=0.&&aPosition.y<=1.25&&abs(aPosition.x)+abs(aPosition.z)>.01;
 if(unitCrown){
  vec3 crownDir=normalize(vec3(aPosition.x,(aPosition.y-.56)*.76,aPosition.z)+vec3(0.,1e-5,0.));
  vec3 crownW=mat3(iMatrix)*crownDir;crownW=dot(crownW,crownW)>1e-12?normalize(crownW):vNormal;
  vec3 mixN=mix(vNormal,crownW,.58);vNormal=dot(mixN,mixN)>1e-12?normalize(mixN):vNormal;
  float radial=smoothstep(.06,.46,length(vec3(aPosition.x,(aPosition.y-.54)*.68,aPosition.z)));
  float depth=clamp(crown*.42+radial*.65,0.,1.);
  vColor=iColor.rgb*mix(vec3(.34,.44,.48),vec3(1.00,1.02,.94),depth);
 }else{
  vColor=iColor.rgb*mix(vec3(.76,.85,.83),vec3(1.02,1.02,.92),crown);
 }
 vId=iMeta.y;vMat=iMeta.x;vLeafSeed=vec2(leafSeedHash(iMeta.y,41.),leafSeedHash(iMeta.y,97.));vShadow=uLightVP*w;gl_Position=uVP*w;
}`;
const FOLIAGEFRAG=`#version 300 es
precision highp float;
in vec3 vWorld;in vec3 vNormal;in vec3 vColor;in vec2 vUV;in vec4 vShadow;
flat in float vId;flat in float vMat;in vec2 vLeafSeed;out vec4 frag;
uniform highp sampler2DShadow uShadowMap;uniform vec3 uEye;uniform vec3 uSun;
uniform vec3 uFogSky;uniform vec3 uHorizonGlow;uniform vec3 uSolarDirection;
uniform vec3 uAmbientSky;uniform vec3 uAmbientGround;uniform vec3 uSunColor;
uniform float uSelected;uniform float uIsolate;uniform float uSeason;uniform float uWeather;
uniform float uFog;uniform float uWaterLevel;uniform float uHDR;uniform float uDaylightShape;
uniform int uPass;const float PI=3.14159265;
`+shaderSection(FRAG,'vec3 horizonLight(','// The model-derived atlas')
 +shaderSection(FRAG,'float leafHash(','vec4 material(')
 +shaderSection(FRAG,'vec3 aces(','vec3 acesInput(')
 +CANOPY_SPRAY+shaderSection(FRAG,'bool vegetation46Visible(','void main(){')+`
float foliageShadow(vec3 n,float directLight,float dist){
 vec3 p=vShadow.xyz/vShadow.w*.5+.5;
 if(p.x<0.||p.x>1.||p.y<0.||p.y>1.||p.z>1.||directLight<=0.)return 1.;
 float bias=min(.0018,.00018+.00024*(1.-max(0.,dot(n,uSun)))+.00022/max(uSun.y,.10));
 return texture(uShadowMap,vec3(p.xy,p.z-bias));
}
void main(){
 if(uIsolate>.5&&abs(vId-uIsolate)>.1&&vId<999998.0)discard;
 if(uPass==3&&vWorld.y<uWaterLevel-.025)discard;
 if(!vegetation46Visible(vMat,vUV,uSeason))discard;
 vec3 gn=normalize(dot(vNormal,vNormal)>1e-12?vNormal:vec3(0.,1.,0.));if(!gl_FrontFacing)gn=-gn;
 vec3 eyeVec=uEye-vWorld;vec3 n=gn,V=dot(eyeVec,eyeVec)>1e-12?normalize(eyeVec):vec3(0.,1.,0.),base=vColor;float mat=vMat,dist=length(eyeVec);
 `+shaderSection(FRAG,' // Trees46:',' if(mat==8.){base=texture')
  .replace('float tone=leafHash(vec2(vId,41.)),hue=leafHash(vec2(vId,97.));','float tone=vLeafSeed.x,hue=vLeafSeed.y;')
  .replace('rough=.89;','')+`
 if(uWeather>.5&&uWeather<1.5)base*=.94;
 vec3 fb=max(base,vec3(.0));base=fb*fb*(.76+.24*fb);
 float ndl=max(0.,dot(n,uSun)),sh=foliageShadow(gn,ndl,dist);
 vec3 kd=vec3(.96),spec=vec3(0.);
`+shaderSection(FRAG,' float ao=mix(.78',' float obscured=')+
 shaderSection(FRAG,' vec3 col=base*amb*ao',' if(mat==5.||mat==28.){')+
 shaderSection(FRAG,' if(uWeather>1.5&&uWeather<2.5)col*=.88;',' if(false){float ring=')+
 shaderSection(FRAG,' if(uIsolate>.5&&vId>999998.)col=',' // Polished wet stone')+
 shaderSection(FRAG,' float dFog=',' frag=vec4(col,1.);')+' frag=vec4(col,1.);\n}';
const SUMMER_FOLIAGE_VERT=FOLIAGEVERT;
// Keep the same wind, canopy mask, normals, daylight, shoot variation, and shadow equations.
const SUMMER_FOLIAGE_FRAG=FOLIAGEFRAG
 .replace('uniform float uSelected;uniform float uIsolate;uniform float uSeason;uniform float uWeather;',
          'const float uSelected=0.;const float uIsolate=0.;const float uSeason=1.;const float uWeather=0.;')
 .replace('uniform int uPass;','const int uPass=0;')
 .replace('uniform float uHDR;','const float uHDR=1.;');

// Compile-time pruned single-material shaders: zero dead branches, zero unused samplers,
// and zero discard in primary pass 0 so TBDR Early-Z/HSR and desktop GPUs run at peak occupancy.
const CERAMICFRAG=surfaceFragment({onlyMat:25,primaryPass0:false});
const PRIMARY_CERAMIC_FRAG=surfaceFragment({onlyMat:25,primaryPass0:true});
const surfaceDetailEnd=Y.SURFACE_DETAIL_END||125;
const DISTANT_CERAMIC_FRAG=surfaceFragment({onlyMat:25,primaryPass0:true})
 .replace('campusMaterialDetail(mat,st,dist,base,n,rough);','campusMaterialDetail(mat,st,'+(surfaceDetailEnd+1)+'.0,base,n,rough);');
function distantCeramic(b,eye){
 const box=b.waterDrawBounds;
 if(b.ceramicExtent&&box&&b.waterBoundSource===b.resource?.waterLocalBox){
  const dx=Math.max(0,Math.abs(eye[0]-box[0])-box[3]),dy=Math.max(0,Math.abs(eye[1]-box[1])-box[4]),dz=Math.max(0,Math.abs(eye[2]-box[2])-box[5]);
  return dx*dx+dy*dy+dz*dz>(surfaceDetailEnd+1)**2;
 }
 const a=b.ceramicExtent;
 if(!a)return false;
 const dx=Math.max(0,a[0]-eye[0],eye[0]-a[3]),dy=Math.max(0,a[1]-eye[1],eye[1]-a[4]),dz=Math.max(0,a[2]-eye[2],eye[2]-a[5]);
 return dx*dx+dy*dy+dz*dz>(surfaceDetailEnd+1)**2;
}
const STONEFRAG=surfaceFragment({onlyMat:21,primaryPass0:false});
const MAPPEDFRAG=surfaceFragment({onlyMat:6,primaryPass0:false});
const PRIMARY_STONE_FRAG=surfaceFragment({onlyMat:21,primaryPass0:true});
const PRIMARY_MAPPED_FRAG=surfaceFragment({onlyMat:6,primaryPass0:true});
const REFLECTION_PROBE_GLSL=`uniform highp mat4 uProbeFromLive;
uniform float uProbeMode;

vec2 shoreProject(vec4 point){return abs(point.w)>1e-6?.5*point.xy/point.w+.5:vec2(.5);}
vec2 shoreAtDepth(vec4 rayNear,vec4 span,float depth,vec2 skyUV){
 if(depth>=.999998)return skyUV;
 float z=2.*depth-1.,den=span.z-z*span.w;
 if(abs(den)<1.e-9)return skyUV;
 vec4 hit=rayNear+span*((z*rayNear.w-rayNear.z)/den);
 return hit.w>0.?shoreProject(hit):skyUV;
}
vec3 shoreReflection(vec2 liveUV){
 vec4 rayFar=uProbeFromLive*vec4(liveUV*2.-1.,1.,1.);
 vec2 skyUV=shoreProject(rayFar);
 if(uProbeMode>4.5)return texture(uSpringStone,skyUV).rgb;
 vec4 span=uProbeFromLive[2]*2.,rayNear=rayFar-span;
 float first=texture(uCentennialCarving,skyUV).r;
 vec2 sampleUV=shoreAtDepth(rayNear,span,first,skyUV);
 vec2 delta=(sampleUV-skyUV)*vec2(textureSize(uCentennialCarving,0));
 if(dot(delta,delta)>.5){
  float next=texture(uCentennialCarving,sampleUV).r;
  vec2 refined=shoreAtDepth(rayNear,span,next,skyUV);
  float actual=texture(uCentennialCarving,refined).r;
  if(abs(actual-next)<=abs(actual-first)+.000002)sampleUV=refined;
 }
 return texture(uSpringStone,sampleUV).rgb;
}
vec3 movingReflection(vec2 liveUV){
 if(uProbeMode>3.5)return shoreReflection(liveUV);
 // Start at the actual water surface. The ray may reach an opaque object or
 // continue to the unobstructed sky. Its capture-space homogeneous point is
 // a + t*b, with t in the live depth interval [0,1].
 vec4 a=uProbeFromLive*vec4(liveUV*2.-1.,-1.,1.);
 vec4 b=uProbeFromLive[2]*2.;
 float waterT=abs(vReflection.w)>1e-6?clamp(.5*vReflection.z/vReflection.w+.5,0.,1.):.5;
 vec4 along=a+waterT*b;
 if(along.w<=1e-6)return texture(uReflectionMap,liveUV).rgb;
 vec2 captureUV=along.xy/along.w*.5+.5;
 if(uProbeMode>1.5&&uProbeMode<2.5)return texture(uSpringStone,captureUV).rgb;
 vec3 sky=texture(uReflectionMap,liveUV).rgb;bool extended=uProbeMode>2.5;bool displaced=false;vec2 size=vec2(textureSize(uCentennialCarving,0));
 for(int step=0;step<3;step++){
  if(any(lessThanEqual(captureUV,vec2(0.)))||any(greaterThanEqual(captureUV,vec2(1.))))return sky;
  float sampled=texture(uCentennialCarving,captureUV).r;
  // A ray with no foreground at the water-plane projection can disocclude
  // into sky even when a more distant reprojection lands behind an old wall.
  if(sampled>=.999998){if(!extended||displaced)return sky;
 vec2 axis=(b.xy*along.w-along.xy*b.w)*size;float length2=dot(axis,axis);if(length2<1.e-14)return sky;
 // Search just one neighbour along the true projected ray, and only accept
 // it if reprojection falls inside the same physical depth texel below.
 captureUV+=axis*inversesqrt(length2)*.92/size;displaced=true;continue;}
  float z=sampled*2.-1.,den=b.z-z*b.w;
  if(abs(den)<1.e-7)return sky;
  float t=(z*a.w-a.z)/den;
  if(t<waterT-.00015||t>1.)return sky;
  along=a+t*b;
  if(along.w<=0.)return sky;
  vec2 nextUV=along.xy/along.w*.5+.5;
  vec2 residual=(nextUV-captureUV)*vec2(textureSize(uCentennialCarving,0));
  if(dot(residual,residual)<1.44){
  if(!extended)return texture(uSpringStone,captureUV).rgb;
  bool same=all(equal(ivec2(floor(nextUV*size)),ivec2(floor(captureUV*size))));
  if(same)return texture(uSpringStone,nextUV).rgb;
  if(!displaced&&step==2)return texture(uSpringStone,captureUV).rgb;
 }
  captureUV=nextUV;
 }
 return sky;
}
`;
const WATERFRAG=surfaceFragment({onlyMat:4,primaryPass0:false})
 .replace('in vec3 vWorld;','uniform vec4 uGardenReflectionBounds;in vec3 vWorld;')
 .replace('vec3 reflected=texture(uReflectionMap,reflectionUV).rgb;',
  'if(gardenPool)reflectionUV=clamp(reflectionUV,uGardenReflectionBounds.xy,uGardenReflectionBounds.zw);vec3 reflected=uProbeMode>.5?movingReflection(reflectionUV):texture(uReflectionMap,reflectionUV).rgb;')
 .replace('if(uDay<.70&&!gardenPool){','if(uDay<.70&&!gardenPool&&uProbeMode<.5){')
 .replace('sh=shadow(gn,ndl);','sh=waterShadow(gn,ndl);')
 .replace('void main(){',REFLECTION_PROBE_GLSL+`float waterShadow(vec3 n,float directLight){
 vec3 p=vShadow.xyz/vShadow.w*.5+.5;
 vec3 dx=dFdx(p),dy=dFdy(p);
 if(p.x<0.||p.x>1.||p.y<0.||p.y>1.||p.z>1.)return 1.;
 vec2 size=vec2(textureSize(uShadowMap,0)),texel=1./size;
 float bias=.00014+.00020*(1.-max(0.,dot(n,uSun)));
 float det=dx.x*dy.y-dx.y*dy.x;
 vec2 slope=abs(det)>1e-12?clamp(vec2(dy.y*dx.z-dx.y*dy.z,dx.x*dy.z-dy.x*dx.z)/det,vec2(-12.),vec2(12.)):vec2(0.);
 vec2 f=fract(p.xy*size-.5);
 vec2 o00=-f*texel,o10=vec2(1.-f.x,-f.y)*texel,o01=vec2(-f.x,1.-f.y)*texel,o11=(1.-f)*texel;
 float s00=texture(uShadowMap,vec3(p.xy+o00,p.z+dot(slope,o00)-bias));
 float s10=texture(uShadowMap,vec3(p.xy+o10,p.z+dot(slope,o10)-bias));
 float s01=texture(uShadowMap,vec3(p.xy+o01,p.z+dot(slope,o01)-bias));
 float s11=texture(uShadowMap,vec3(p.xy+o11,p.z+dot(slope,o11)-bias));
 return mix(mix(s00,s10,f.x),mix(s01,s11,f.x),f.y);
}\nvoid main(){`);
const fullWaterUV=new Float32Array([.001,.001,.999,.999]);
const GROUNDFRAG=surfaceFragment({soil:true,onlyMat:0,primaryPass0:false});
const PRIMARY_GROUND_FRAG=surfaceFragment({soil:true,onlyMat:0,primaryPass0:true});
// All opaque architectural materials compiled eagerly in parallel via KHR_parallel_shader_compile
// so single-material draws never fall back to the 1311-line mixed uber-shader.
const specializedMaterials=[1,2,3,5,7,9,10,11,12,13,14,15,17,18,19,20,22,23,24,26,27,28,29,30,31,32,33,34,35,36,37,38,40,41,43,55,56,60,61,62,63];
const eagerSpecializedMaterials=specializedMaterials;
const DISTANT_DISTRICT_VERT=`#version 300 es
precision highp float;
invariant gl_Position;
layout(location=0) in vec3 aPosition;layout(location=1) in vec3 aNormal;layout(location=2) in vec2 aUV;
layout(location=3) in mat4 iMatrix;layout(location=7) in vec4 iColor;layout(location=8) in vec4 iMeta;layout(location=9) in vec4 iUV;
uniform mat4 uVP;uniform mat4 uLightVP;
out vec3 vWorld;out vec3 vNormal;out vec4 vColor;out vec2 vUV;out vec2 vSurfaceUV;out vec4 vShadow;
flat out float vId;flat out float vMat;
void main(){
 vec4 w=iMatrix*vec4(aPosition,1.0);
 vec3 nx=iMatrix[0].xyz,ny=iMatrix[1].xyz,nz=iMatrix[2].xyz;
 vec3 vnRaw=nx*aNormal.x/max(dot(nx,nx),1e-12)+ny*aNormal.y/max(dot(ny,ny),1e-12)+nz*aNormal.z/max(dot(nz,nz),1e-12);
 vNormal=dot(vnRaw,vnRaw)>1e-12?normalize(vnRaw):vec3(0.,1.,0.);
 vec3 metric=aPosition*vec3(length(nx),length(ny),length(nz));
 vec3 an=abs(aNormal);vSurfaceUV=an.y>.55?metric.xz:(an.z>an.x?metric.xy:metric.zy);
 vWorld=w.xyz;vUV=iUV.xy+aUV*iUV.zw;vColor=iColor;vId=iMeta.y;vMat=iMeta.x;
 vShadow=uLightVP*w;gl_Position=uVP*w;
}`;
function distantDistrictFragment(primaryPass0){return `#version 300 es
precision highp float;
in vec3 vWorld;in vec3 vNormal;in vec4 vColor;in vec2 vUV;in vec2 vSurfaceUV;in vec4 vShadow;flat in float vId;flat in float vMat;
uniform vec3 uEye;uniform vec3 uSun;uniform vec3 uFogSky;uniform vec3 uAmbientSky;uniform vec3 uAmbientGround;uniform vec3 uSunColor;uniform vec3 uZenith;
uniform float uDay;uniform float uSeason;uniform float uWeather;uniform float uHDR;uniform float uTime;uniform float uFog;uniform float uWaterLevel;uniform float uDaylightShape;uniform float uSkyCover;
${primaryPass0?'const int uPass=0;':'uniform int uPass;'}
uniform highp sampler2DShadow uShadowMap;uniform highp sampler2DArray uMaterials;uniform highp sampler2D uCampusShelter;
out vec4 frag;
const float PI=3.14159265;
${horizonGLSL}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
vec3 fresnel(float c,vec3 f0){float t=clamp(1.-c,0.,1.),t2=t*t;return f0+(1.-f0)*(t2*t2*t);}
float distShadow(vec3 n,float ndl){
 vec3 p=vShadow.xyz/vShadow.w*.5+.5;
 vec3 dx=dFdx(p),dy=dFdy(p);
 if(p.x<0.||p.x>1.||p.y<0.||p.y>1.||p.z>1.||ndl<=0.)return 1.;
 vec2 size=vec2(textureSize(uShadowMap,0)),texel=1./size;
 float bias=.00016+.00022*(1.-max(0.,dot(n,uSun)));
 float det=dx.x*dy.y-dx.y*dy.x;
 vec2 slope=abs(det)>1e-12?clamp(vec2(dy.y*dx.z-dx.y*dy.z,dx.x*dy.z-dy.x*dx.z)/det,vec2(-12.),vec2(12.)):vec2(0.);
 vec2 f=fract(p.xy*size-.5);
 vec2 o00=-f*texel,o10=vec2(1.-f.x,-f.y)*texel,o01=vec2(-f.x,1.-f.y)*texel,o11=(1.-f)*texel;
 float s00=texture(uShadowMap,vec3(p.xy+o00,p.z+dot(slope,o00)-bias));
 float s10=texture(uShadowMap,vec3(p.xy+o10,p.z+dot(slope,o10)-bias));
 float s01=texture(uShadowMap,vec3(p.xy+o01,p.z+dot(slope,o01)-bias));
 float s11=texture(uShadowMap,vec3(p.xy+o11,p.z+dot(slope,o11)-bias));
 return mix(mix(s00,s10,f.x),mix(s01,s11,f.x),f.y);
}
void main(){${primaryPass0?'':'\n if(uPass==3&&vWorld.y<uWaterLevel-.025)discard;'}
 vec3 gn=normalize(dot(vNormal,vNormal)>1e-12?vNormal:vec3(0.,1.,0.));if(!gl_FrontFacing)gn=-gn;
 vec3 eyeVec=uEye-vWorld;vec3 n=gn,V=dot(eyeVec,eyeVec)>1e-12?normalize(eyeVec):vec3(0.,1.,0.),base=vColor.rgb;
 float mat=vMat,rough=.83,metal=0.,dist=length(eyeVec);vec2 st=vSurfaceUV,stDx=dFdx(st),stDy=dFdy(st);
 if(dist<95.&&mat<18.&&mat!=3.&&mat!=4.&&mat!=5.&&mat!=8.&&mat!=12.&&mat!=16.){
  float scale=mat==14.?4.8:(mat==0.?4.1:(mat==2.?2.:(mat==6.?2.1:2.4)));
  vec4 t;
  if(mat==0.){
   const mat2 rA=mat2(.80,-.60,.60,.80),rB=mat2(-.60,-.80,.80,-.60);
   t=.5*(textureGrad(uMaterials,vec3(rA*st/4.1,0.),rA*stDx/4.1,rA*stDy/4.1)+textureGrad(uMaterials,vec3(rB*st/6.7,0.),rB*stDx/6.7,rB*stDy/6.7));
   t.rgb=mix(vec3(.965),t.rgb,.24);
  }else{
   vec2 uv=st/scale;float layer=clamp(floor(mat+.2),0.,15.);
   t=textureGrad(uMaterials,vec3(uv,layer),stDx/scale,stDy/scale);
  }
  float footprint=max(length(stDx),length(stDy));
  base*=mix(t.rgb,mat==0.?vec3(.965):vec3(.95),smoothstep(.55,2.5,footprint));
 }
 if(mat==2.)rough=.38;
 else if(mat==5.){rough=.075;metal=.05;base=vColor.a>4.5?mix(vec3(.055,.075,.085),vColor.rgb*.34,.55):vec3(.055,.075,.085);}
 else if(mat==9.){rough=.30;metal=.72;}
 else if(mat==10.||mat==14.)rough=.62;
 else if(mat==15.)base*=.95;
 else if(mat==21.){rough=.82;base*=.96;}
 else if(mat==25.)rough=.42;
 else if(mat==28.){rough=.065;metal=.08;base=mix(vec3(.045,.070,.082),vColor.rgb*.38,.45);}
 else if(mat==29.){rough=.28;metal=.62;}
 else if(mat==32.){rough=.52;metal=.32;}
 else if(mat==37.||mat==43.){rough=.64;metal=.25;}
 else if(mat==40.)base*=vec3(.94,.94,.925);
 vec3 shelter=vec3(1.,1.,vWorld.y);
 if(vWorld.y<96.){
  vec2 suv=(vWorld.xz+gn.xz*.85+vec2(768.,896.))/vec2(2048.,2560.);
  if(all(greaterThanEqual(suv,vec2(0.)))&&all(lessThanEqual(suv,vec2(1.)))){
   vec4 f=textureLod(uCampusShelter,suv,0.);
   float ly=vWorld.y-(1.-f.a)*31.875;
   float os=mix(mix(f.r,f.g,smoothstep(0.,12.,ly)),1.,smoothstep(12.,36.,ly));
   shelter=vec3(os,1.-smoothstep(1.25,4.,f.b*96.-vWorld.y),ly);
  }
 }
 if(uSeason>2.5&&(mat==2.||mat==7.))base=mix(base,vec3(.89,.93,.94),smoothstep(.10,.8,gn.y)*shelter.y);
 if(uWeather==3.&&(mat==18.||mat==19.||mat==21.||mat==24.||mat==25.||mat==26.||mat==40.)){
  float settled=smoothstep(.44,.86,gn.y)*.76*shelter.y;base=mix(base,vec3(.83,.865,.90),settled);rough=mix(rough,.90,settled);
 }
 if(uWeather>.5&&uWeather<1.5){base=mix(base,base*.86,shelter.y);rough=mix(rough,rough*.68,shelter.y);}
 vec3 db=max(base,vec3(0.));base=db*db*(.76+.24*db);
 float ndl=max(0.,dot(n,uSun)),ndv=clamp(dot(n,V),.001,1.),sh=distShadow(gn,ndl);
 vec3 F=vec3(.026),spec=vec3(0.);
 if(ndl>0.&&sh>.001&&mat!=0.&&mat!=3.){
  vec3 hRaw=V+uSun;vec3 H=dot(hRaw,hRaw)>1e-12?normalize(hRaw):n;float ndh=max(0.,dot(n,H)),hdv=max(0.,dot(H,V));
  float a=rough*rough,a2=a*a,den=ndh*ndh*(a2-1.)+1.;float D=a2/(PI*den*den+.0001);float k=(rough+1.)*(rough+1.)/8.;float G=ndv/(ndv*(1.-k)+k)*ndl/(ndl*(1.-k)+k);
  float diel=(mat==5.||mat==28.)?.060:(mat==2.||mat==19.||mat==25.)?.038:(mat==9.||mat==20.||mat==29.||mat==32.||mat==37.||mat==43.)?.040:.032;
  F=fresnel(hdv,mix(vec3(diel),base,metal));spec=D*G*F/(4.*ndv*ndl+.001);
 }
 vec3 kd=(1.-F)*(1.-metal);
 float skyH=clamp(n.y*.5+.5,0.,1.),skyV=.72*skyH+.28*max(n.y,0.),gndV=.70*(1.-skyH)+.30*max(-n.y,0.);
 vec3 amb=mix(mix(uAmbientGround,uAmbientSky,skyH),uAmbientSky*skyV+uAmbientGround*gndV,uDaylightShape);
 float obscured=(1.-shelter.x)*.78,ao=mix(.68,1.,smoothstep(0.,2.8,max(0.,shelter.z)));
 amb+=obscured*(uAmbientGround*.12-uAmbientSky*mix(skyH,skyV,uDaylightShape));
 vec3 col=base*amb*ao+(kd*base/PI+spec)*uSunColor*ndl*sh;
 col+=base*uSunColor*vec3(.11,.095,.072)*max(0.,.45-.55*n.y)*(.35+.65*max(0.,dot(n,-uSun)))*smoothstep(.02,.30,uSun.y)*ao;
 if(mat==5.||mat==28.){
  vec3 R=reflect(-V,n);
  vec3 sky=mix(horizonLight(R),uZenith,smoothstep(0.,.92,max(0.,R.y)));
  vec3 env=mix(uAmbientGround*.38,sky,smoothstep(-.18,.62,R.y));
  float df1=clamp(1.-ndv,0.,1.),df2=df1*df1;float fg=.065+.88*(df2*df2);
  vec3 room=col*.65;
  if(uDay<.96&&abs(gn.y)<.70){
   vec2 wBay=floor(vec2((vWorld.x+vWorld.z)*.31+vId*.37,(vWorld.y+.45)*.30));
   float lit=smoothstep(.45,.72,fract(sin(dot(wBay,vec2(127.1,311.7)))*43758.5453));
   room+=mix(vec3(1.35,.78,.32),vec3(1.05,.90,.66),fract(wBay.x*.37+wBay.y*.19))*lit*.68*(1.-uDay);
  }
  col=mix(room,env*(mat==28.?vec3(.84,.94,1.):vec3(.90,.96,.99)),clamp((mat==28.?.24:.18)+fg*.82,0.,.96))+uSunColor*pow(max(0.,dot(R,uSun)),220.)*sh*.42;
 }else if((metal>.5||mat==2.||mat==19.||mat==25.||mat==9.||mat==20.||mat==29.)&&rough<.96){
  vec3 R=reflect(-V,n);
  vec3 env=mix(uAmbientGround*.45,mix(horizonLight(R),uZenith,smoothstep(0.,.88,max(0.,R.y))),smoothstep(-.22,.52,R.y));
  vec3 f0E=mix(vec3(.038),base,metal),f90E=mix(vec3(max(.038,1.-rough)),vec3(1.),metal);
  float dFt=clamp(1.-ndv,0.,1.),dFt2=dFt*dFt,dg1=max(0.,1.-rough);
  col+=env*(f0E+(f90E-f0E)*(dFt2*dFt2*dFt))*(dg1*dg1)*(metal>.5?.88:.50)*shelter.x;
 }
 if(mat==12.)col=base*(.85+(1.-uDay)*7.5);
 if(mat==17.)col=pow(vec3(.22,.64,.57),vec3(2.2))*.8;
 if(mat==63.)col+=vec3(2.1,1.43,.84)*(1.-uDay);
 if(uDay<.88&&mat!=12.&&mat!=17.){
  float duskLit=smoothstep(.88,.12,uDay);
  if(vId==96.)col+=min(base,vec3(.34))*vec3(2.05,1.38,.66)*duskLit*(mat==2.?1.10:.82)*(pow(max(0.,.65-n.y),1.4)+.30*smoothstep(.5,9.,shelter.z))*mix(1.,.52,smoothstep(10.,34.,shelter.z));
  else if(vId==54.)col+=min(base,vec3(.24))*vec3(1.70,1.02,.42)*duskLit*.34*(1.-smoothstep(.45,.82,abs(gn.y)))*exp(-max(0.,vWorld.y-1.2)*.15);
  else if(vId==1.||vId==45.||vId==105.||vId==154.||vId==1108.||vId==1109.||vId==1102.)col+=min(base,vec3(.19))*vec3(1.32,.86,.40)*duskLit*.16*(1.-smoothstep(.25,.55,abs(gn.y)))*exp(-max(0.,shelter.z)*.18);
 }
 if(uWeather>1.5&&uWeather<2.5)col*=.88;
 float dFog=dist*uFog*mix(1.10,.64,smoothstep(6.,165.,max(0.,(uEye.y+vWorld.y)*.5-uWaterLevel)));
 float fog=min(.96,1.-exp2(-1.44269504*dFog*sqrt(dFog)));
 float sunScatter=0.;if(uWeather<.9&&uSun.y>.02){float s1=max(0.,dot(-V,uSolarDirection)),s2=s1*s1;sunScatter=s2*s2*s2*s1*smoothstep(.02,.28,uSun.y)*(1.-smoothstep(.4,.9,uWeather));}
 col=mix(col,horizonLight(-V)+uSunColor*sunScatter*.085,fog);
 if(any(isnan(col))||any(isinf(col)))col=vec3(0.);
 col=max(col,vec3(0.));
 if(uHDR<.5)col=pow(aces(col*1.10),vec3(1./2.2));
 frag=vec4(col,1.);
}`;}
const DISTANT_DISTRICT_FRAG=distantDistrictFragment(false);
const DISTANT_DISTRICT_PRIMARY_FRAG=distantDistrictFragment(true);
function primaryOpaque(fragment){
 return fragment.replace('uniform int uPass;','const int uPass=0;')
  .replace('uniform float uIsolate;','const float uIsolate=0.;')
  .replace(/ if\(uIsolate>\.5&&abs\(vId-uIsolate\)[\s\S]*?(?= vec3 gn=normalize)/, '')
  .replace(/ if\(mat==4\.\)\{\n  bool gardenPool=[\s\S]*?(?= if\(mat==17\.\))/, '');
}
const MIXED_PRIMARY_FRAG=surfaceFragment({soil:true,asphalt:true,paving:true,primaryPass0:true,primaryMixed:true,skipMats:[4,8,16,44,45,46,47]});
const REFLECT_OPAQUE_FRAG=surfaceFragment({soil:true,asphalt:true,paving:true,primaryPass0:false,primaryMixed:true,skipMats:[4,8,16,44,45,46,47]});
const PRIMARY_ARCH_NOGLASS_FRAG=surfaceFragment({primaryPass0:true,primaryMixed:true,skipMats:[0,3,4,5,7,8,15,16,28,31,40,44,45,46,47,55,56,60,61,62,63]});
const PRIMARY_ARCH_GLASS_FRAG=surfaceFragment({primaryPass0:true,primaryMixed:true,skipMats:[0,3,4,7,8,15,16,31,40,44,45,46,47,55,56,60,61,62,63]});
const PRIMARY_ARCH_GROUND_FRAG=surfaceFragment({paving:true,primaryPass0:true,primaryMixed:true,skipMats:[3,4,8,15,16,31,40,44,45,46,47,55,56,60,61,62,63]});
const PRIMARY_ARCH_ATLASLESS_FRAG=surfaceFragment({primaryPass0:true,primaryMixed:true,skipMats:[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,28,31,40,44,45,46,47,55,56,60,61,62,63]});
const FOLIAGE16_FRAG=surfaceFragment({onlyMat:16,primaryPass0:false});
const CUTOUT8_FRAG=surfaceFragment({onlyMat:8,primaryPass0:false});
const PRIMARY_CUTOUT8_FRAG=surfaceFragment({onlyMat:8,primaryPass0:true});
const _overviewFragCache=new Map(),_specMatSet=new Set(specializedMaterials);
const overviewFragments={get(material){if(!_specMatSet.has(material))return undefined;if(_overviewFragCache.has(material))return _overviewFragCache.get(material);const src=surfaceFragment({soil:material===0,asphalt:material===15,paving:material===7,onlyMat:material,primaryPass0:true});_overviewFragCache.set(material,src);return src;},has(material){return _specMatSet.has(material);}};
const GLASSFRAG=surfaceFragment({onlyMat:28,primaryPass0:false})
 .replace('frag=vec4(col,1.);','frag=vec4(col,.13+.65*pow(max(0.,1.-ndv),4.));');
// Local historical greenhouse membrane; optical values are display fits.
// Keep all pre-existing shader sources byte-identical.
const MEMBRANEFRAG=FRAG.replace('float mat=vMat,','float mat=47.,')
 .replace(' if(mat==28.){rough=', ' if(mat==47.){rough=.76;metal=0.;float phase=vWorld.y*43.+noise(st*.6)*.8;float ripple=sin(phase)*(1.-smoothstep(.6,1.8,fwidth(phase)));base*=.94+.025*ripple;}\n if(mat==28.){rough=')
 .replace('if(mat==5.||mat==9.', 'if(mat==47.||mat==5.||mat==9.')
 .replace('if(mat==5.||mat==28.||mat==44.)','if(mat==5.||mat==28.||mat==44.||mat==47.)')
 .replace('frag=vec4(col,1.);','frag=vec4(col,.68+.20*pow(max(0.,1.-ndv),4.));');
const SHADOWF=`#version 300 es
precision highp float;in vec3 vWorld;in vec2 vUV;flat in float vId;flat in float vMat;uniform float uIsolate;uniform float uSeason;uniform float uShadowFloor;
${CANOPY_SPRAY}
bool vegetation46Visible(float mat,vec2 uv,float season){
 if(uv.y< -5.)return (mat!=45.||season<=2.5)&&leafSilhouette(6.,uv);
 if(uv.y<-.5)return mat!=45.||season<=2.5;
 float form=floor(uv.x*.5);
 if(form>=1.)return (mat!=45.||form==4.||form==5.||season<=2.5)&&leafSilhouette(form,uv);
 vec2 q=fract(uv*3.)-.5;
 float cell=floor(fract(uv.x)*3.)+floor(fract(uv.y)*3.)*3.;
 // Only nine leaf orientations exist; evaluate their trigonometry at compile time.
 const vec2 turns[9]=vec2[9](vec2(cos(0.*2.399),sin(0.*2.399)),vec2(cos(1.*2.399),sin(1.*2.399)),vec2(cos(2.*2.399),sin(2.*2.399)),vec2(cos(3.*2.399),sin(3.*2.399)),vec2(cos(4.*2.399),sin(4.*2.399)),vec2(cos(5.*2.399),sin(5.*2.399)),vec2(cos(6.*2.399),sin(6.*2.399)),vec2(cos(7.*2.399),sin(7.*2.399)),vec2(cos(8.*2.399),sin(8.*2.399)));
 vec2 turn=turns[int(cell)];vec2 r=mat2(turn.x,-turn.y,turn.y,turn.x)*q;
 if(mat==46.)return coniferScale(r,uv);
 vec2 shape=r*vec2(3.1,2.05);
 if(dot(shape,shape)>1.)return false;
 if(mat==45.&&season>2.5)return false;
 return true;
}
void main(){if(vWorld.y<uShadowFloor)discard;if((vMat==45.||vMat==46.)&&!vegetation46Visible(vMat,vUV,uSeason))discard;if(uIsolate>.5&&abs(vId-uIsolate)>.1&&vId<999998.)discard;if(vMat==4.||vMat==8.||(vMat==54.&&abs(vId-124.)<.1))discard;if(vMat==16.){vec2 q=fract(vUV*3.)-.5;float cell=floor(vUV.x*3.)+floor(vUV.y*3.)*3.;float a=cell*2.399;vec2 r=mat2(cos(a),-sin(a),sin(a),cos(a))*q;if(dot(r*vec2(3.1,2.05),r*vec2(3.1,2.05))>1.)discard;if(uSeason>2.5)discard;}}`;
const DEPTH_VERT=`#version 300 es
precision highp float;
invariant gl_Position;
layout(location=0) in vec3 aPosition;layout(location=1) in vec3 aNormal;layout(location=2) in vec3 aEncodedUV;
layout(location=3) in mat4 iMatrix;layout(location=7) in vec4 iColor;layout(location=8) in vec4 iMeta;layout(location=9) in vec4 iUV;
uniform mat4 uVP;uniform float uTime;uniform float uTreeSway;uniform float uSelected;uniform float uExplode;
float rootShift(int k){
 if(k==4)return iColor.a+(iColor.a< -96.?128.:64.);
 if(k==3&&iUV.w>4095.)return (mod(iUV.w,8192.)-4096.)*.001;
 return iUV[clamp(k,0,3)];
}
void main(){
 vec4 w=iMatrix*vec4(aPosition,1.0);
 if(uTreeSway>0.5&&iMeta.z>0.5&&iMeta.z<1.5){float tip=max(0.0,aPosition.y+.5);w.x+=sin(uTime*1.35+iMatrix[3].x*.21+iMatrix[3].z*.09)*tip*.4*uTreeSway;w.z+=cos(uTime*.8+iMatrix[3].z*.1)*tip*.25*uTreeSway;}
 if(iMeta.z>4.5&&iMeta.z<5.5){w.y+=sin(uTime*1.5+iMeta.y)*.018;}
 if(abs(iMeta.y-uSelected)<.1&&uSelected>.5){w.y+=uExplode*iMeta.w;}
 if(iMeta.x==6.&&iColor.a< -32.){
  vec3 av=abs(aNormal);
  vec2 faceUV=av.x>=av.y&&av.x>=av.z?aPosition.zy:(av.y>=av.z?aPosition.xz:aPosition.xy);
  vec2 aUV=aEncodedUV.z==0.?aEncodedUV.xy:(aEncodedUV.z==1.?aPosition.xz:faceUV);
  if(aUV.x>.5){
   if(aUV.x>=16.){
    int sector=int(floor(aUV.x))-16;
    w.y+=fract(aUV.x)*rootShift(sector)+aUV.y*rootShift((sector+1)%5);
    if(iUV.w>4095.)w.y-=floor(iUV.w/8192.)*.001;
   }else{
    int root=int(floor(aUV.x+.5));
    if(aUV.y>0.)w.y+=rootShift(root-1);
   }
  }
 }
 gl_Position=uVP*w;
}`;
const EMPTY_FRAG=`#version 300 es
precision highp float;
void main(){}`;
// At a fixed clip depth the unnormalised world ray is affine across the screen.
// Interpolate it from the three existing fullscreen vertices for both skies.
const SKYV=`#version 300 es
precision highp float;
out vec2 vUV;out vec3 vSkyRay;uniform mat4 uInvVP;uniform vec3 uEye;
void main(){
 vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);vUV=p;
 gl_Position=vec4(p*2.-1.,1.,1.);
 vec4 world=uInvVP*gl_Position;
 vSkyRay=world.xyz-world.w*uEye;
}`;
const SKYF=`#version 300 es
precision highp float;
in vec2 vUV;in vec3 vSkyRay;
uniform vec3 uEye,uFogSky,uZenith,uSunTint;
uniform float uDay,uTime,uIsolate,uHDR,uCloudCover,uDirect,uObserverHeight;
uniform highp sampler2D uMountainProfile;
out vec4 frag;
${horizonGLSL}
float cloudHash(vec2 cell){
 uvec2 q=uvec2(ivec2(cell));uint h=q.x*1664525u+q.y*1013904223u;
 h^=h>>16;h*=2246822519u;h^=h>>13;return float(h&16777215u)/16777216.;
}
float cloudNoise(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(cloudHash(i),cloudHash(i+vec2(1,0)),f.x),
            mix(cloudHash(i+vec2(0,1)),cloudHash(i+1.),f.x),f.y);
}
vec3 skyDisplay(vec3 l){l*=1.10;return pow(clamp((l*(2.51*l+.03))/(l*(2.43*l+.59)+.14),0.,1.),vec3(1./2.2));}
vec3 studioLight(vec3 c){
 vec3 y=pow(c,vec3(2.2)),a=2.51-2.43*y,b=.03-.59*y;
 return (-b+sqrt(b*b+.56*y*a))/(2.*a*1.10);
}
vec3 terrainSample(float az,float heightRow,float slice){
 return textureLod(uMountainProfile,vec2(az,(heightRow*97.+slice+.5)/388.),0.).rgb;
}
void main(){
 if(uIsolate>.5){
  vec3 c=mix(vec3(.83,.855,.85),vec3(.95,.96,.955),vUV.y);
  frag=vec4(uHDR>.5?studioLight(c):c,1.);return;
 }
 vec3 d=normalize(vSkyRay);
 float up=max(0.,d.y),facing=max(0.,dot(d,uSolarDirection));
 vec3 horizon=horizonLight(d);
 // Extend the atmospheric foothill colour down to the edge of the finite
 // campus ground. A downward ray outside the model sees distant ground haze.
 vec3 plain=mix(horizon,uZenith*.52,.24*(1.-.65*uCloudCover))*mix(.26,1.,smoothstep(0.,.28,uDay));
 if(d.y<-.055){frag=vec4(uHDR>.5?plain:skyDisplay(plain),1.);return;}
 vec3 c=mix(horizon,uZenith,1.-exp(-up*3.8));
 float cloud;
 if(uPhotoSky>.5){
  vec3 plate=cloudPlate(d,uTime,0.);
  c=cloudRadiance(c,horizon,uZenith,uSunTint,uDirect,uCloudCover,plate,up,facing);
  cloud=mix(plate.r,.65+.30*(1.-plate.b),uCloudCover)*smoothstep(.008,.12,up);
 }else{
  vec2 p=d.xz/(.19+up)*vec2(1.7,2.5)+vec2(uTime*.0018,0.);
  const mat2 turn=mat2(.80,-.60,.60,.80);
  float density=.58*cloudNoise(p)+.29*cloudNoise(turn*p*2.12+7.)+.13*cloudNoise(p*4.37-11.);
  cloud=smoothstep(.56-.24*uCloudCover,.78-.16*uCloudCover,density)*smoothstep(.012,.16,up);
  c=mix(c,mix(uZenith,horizon,.64)*(1.15-.30*uCloudCover),cloud);
 }
 // Angular disc and forward scatter both vanish below the geometric horizon.
 float halo=pow(facing,15.)*.10+pow(facing,340.)*.32;
 float disc=smoothstep(.99993,.99998,facing)*4.8;
 c+=uSunTint*(halo+disc)*uDirect*(1.-cloud*.85)*smoothstep(-.009,.012,d.y);
 if(uDay<.25&&d.y>.0){
  float nightVis=smoothstep(.24,.02,uDay);
  vec2 baseProj=d.xz/(.28+up);
  if(d.y>.03){
   float starVis=nightVis*smoothstep(.03,.24,d.y)*(1.-cloud*.92);
   vec2 g1=baseProj*195.,c1=floor(g1);float h1=cloudHash(c1);
   if(h1>.9925){
    vec2 j1=fract(g1)-(.25+.5*vec2(cloudHash(c1+17.3),cloudHash(c1+41.7)));
    float m1=(h1-.9925)/.0075;
    vec3 tint1=mix(vec3(.78,.86,1.),vec3(1.,.91,.76),cloudHash(c1+83.1));
    c+=tint1*(.28+.55*m1)*(1.-smoothstep(0.,.14,length(j1)))*starVis;
   }
   vec2 g2=baseProj*370.+vec2(19.4,7.8),c2=floor(g2);float h2=cloudHash(c2);
   if(h2>.991){
    vec2 j2=fract(g2)-(.30+.4*vec2(cloudHash(c2+29.1),cloudHash(c2+53.9)));
    float m2=(h2-.991)/.009;
    vec3 tint2=mix(vec3(.55,.67,.85),vec3(.88,.84,.76),cloudHash(c2+97.3));
    c+=tint2*(.10+.18*m2)*(1.-smoothstep(0.,.11,length(j2)))*starVis;
   }
  }
  vec3 moonDir=normalize(vec3(-uSolarDirection.x*.85+.18,.22,-uSolarDirection.z*.85-.08));
  float mFace=max(0.,dot(d,moonDir));
  float mClear=nightVis*(1.-uCloudCover*.75)*(1.-cloud*.85)*smoothstep(-.01,.03,d.y);
  float mHalo=pow(mFace,22.)*.055+pow(mFace,180.)*.18;
  float mDisc=smoothstep(.99986,.99993,mFace)*(.95+.20*cloudNoise(d.xy*65.));
  c+=vec3(.74,.82,.96)*(mHalo+mDisc*.72)*mClear;
 }
 // Trace-derived distance and terrain slope distinguish gullies and ridges.
 // The mirrored eye uses the real observer height, shared with the main sky.
 if(d.y<.08){
  float h=uObserverHeight;
  float row=h<50.?h/50.:h<200.?1.+(h-50.)/150.:2.+clamp((h-200.)/400.,0.,1.);
  float lo=floor(row),hi=min(3.,lo+1.),f=fract(row),az=atan(d.x,-d.z)*.1591549431;
  float ridge=mix(terrainSample(az,lo,0.).r,terrainSample(az,hi,0.).r,f)*.16;
  float aa=max(.00035,fwidth(d.y));
  float inside=1.-smoothstep(ridge-aa,ridge+aa,d.y);
  c=mix(plain,c,smoothstep(-.055,.0,d.y));
  if(inside>0.&&ridge>.0001){
   float slice=1.+95.*clamp((d.y+.055)/.135,0.,1.);
   vec3 field=mix(terrainSample(az,lo,slice),terrainSample(az,hi,slice),f);
   float km=100.*field.r*field.r;
   vec2 slope=field.gb*2.-1.;
   vec3 normal=normalize(vec3(-slope.x,1.,slope.y));
   float light=clamp(.54+.92*(dot(normal,uSolarDirection)-uSolarDirection.y),0.,1.);
   vec3 rock=mix(uZenith*.36,horizon*.84,.28+.49*light);
   float clear=(1.-.82*uCloudCover)*(1.-smoothstep(600.,1050.,h));
   float relief=smoothstep(.0002,.007,ridge)*smoothstep(-.055,-.021,d.y);
   c=mix(c,rock,inside*clear*relief*exp(-.023*km)*.92);
  }
 }
 if(any(isnan(c))||any(isinf(c)))c=horizon;
 c=max(c,vec3(0.));
 frag=vec4(uHDR>.5?c:skyDisplay(c),1.);
}`;
const PARTICLEV=`#version 300 es
precision highp float;
layout(location=0) in vec4 aP;
uniform mat4 uVP;uniform vec3 uEye;uniform float uTime;uniform float uWeather;uniform float uWeatherNear;
out float vAlpha;
void main(){
 float snow=step(2.5,uWeather),span=mix(230.,260.,snow),range=max(110.,uEye.y+55.);
 vec2 wind=mix(vec2(3.4,.85),vec2(1.10,.54),snow);
 vec2 seed=aP.xz+wind*uTime;
 vec2 xz=uEye.xz+mod(seed-uEye.xz+span*.5,span)-span*.5;
 xz+=snow*.25*vec2(sin(aP.y*27.+uTime*.75),cos(aP.y*31.+uTime*.58));
 float y=mod(aP.y*range-uTime*mix(28.,4.3,snow),range);
 vec3 p=vec3(xz.x,y,xz.y);
 float trail=aP.w*mix(1.35+.95*aP.y,0.,snow);
 p-=vec3(-.12,1.,-.032)*trail;
 float distanceToEye=length(p-uEye);
 gl_Position=uVP*vec4(p,1.);
 // Rain and snow can fall between the eye and the nearest campus surface.
 gl_Position.z=max(gl_Position.z,-gl_Position.w+min(0.,gl_Position.w-uWeatherNear));
 gl_PointSize=clamp(520./max(distanceToEye,1.),1.6,5.2);
 vAlpha=mix(.28,.82,snow)*smoothstep(.8,4.,distanceToEye)*(1.-smoothstep(90.,210.,distanceToEye));
}`;
const PARTICLEF=`#version 300 es
precision highp float;in float vAlpha;uniform float uWeather;uniform float uHDR;out vec4 frag;
vec3 acesInput(vec3 display){
 vec3 y=min(pow(max(display,vec3(0.)),vec3(2.2)),vec3(.995));
 vec3 a=2.51-2.43*y,b=.03-.59*y;
 return (-b+sqrt(b*b+.56*y*a))/(2.*a*1.10);
}
void main(){if(uWeather>2.5&&length(gl_PointCoord-.5)>.5)discard;frag=vec4(uHDR>.5?acesInput(vec3(.88,.94,.98)):vec3(.88,.94,.98),vAlpha);}`;
const BLOOMV=`#version 300 es
precision highp float;out vec2 vUV;
void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);vUV=p;gl_Position=vec4(p*2.-1.,0.,1.);}`;
const BLOOMF=`#version 300 es
precision highp float;in vec2 vUV;uniform sampler2D uTex;uniform vec2 uTexel;uniform float uMode;out vec4 frag;
vec3 sampleHDR(vec2 uv){vec3 c=texture(uTex,clamp(uv,uTexel*.5,1.-uTexel*.5)).rgb;if(any(isnan(c))||any(isinf(c)))return vec3(0.);c=max(c,vec3(0.));float m=max(c.r,max(c.g,c.b));return m>6.5?c*(6.5/m):c;}
void main(){
 if(uMode<.5){
  vec2 h=uTexel*.5;
  vec3 c=(sampleHDR(vUV+vec2(-h.x,-h.y))+sampleHDR(vUV+vec2(h.x,-h.y))+sampleHDR(vUV+vec2(-h.x,h.y))+sampleHDR(vUV+vec2(h.x,h.y)))*.25;
  float br=max(c.r,max(c.g,c.b));
  float soft=clamp(br-1.15,0.,.70);soft=soft*soft/1.40;
  float w=max(soft,max(0.,br-1.50))/max(br,1e-4);
  frag=vec4(c*w,1.);
 }else if(uMode<1.5){
  vec2 d=uTexel;
  vec3 c=sampleHDR(vUV)*.5+(sampleHDR(vUV+vec2(-d.x,-d.y))+sampleHDR(vUV+vec2(d.x,-d.y))+sampleHDR(vUV+vec2(-d.x,d.y))+sampleHDR(vUV+vec2(d.x,d.y)))*.125;
  frag=vec4(c,1.);
 }else{
  vec2 d=uTexel*1.15;
  vec3 c=(sampleHDR(vUV+vec2(-d.x,-d.y))+sampleHDR(vUV+vec2(d.x,-d.y))+sampleHDR(vUV+vec2(-d.x,d.y))+sampleHDR(vUV+vec2(d.x,d.y))
   +2.*(sampleHDR(vUV+vec2(0.,-d.y))+sampleHDR(vUV+vec2(-d.x,0.))+sampleHDR(vUV+vec2(d.x,0.))+sampleHDR(vUV+vec2(0.,d.y)))
   +4.*sampleHDR(vUV))/16.;
  frag=vec4(c*.65,1.);
 }
}`;
const AOF=`#version 300 es
precision highp float;
in vec2 vUV;uniform highp sampler2D uSceneDepth;
uniform vec2 uResolution;uniform vec4 uProjectionDepth;uniform vec2 uProjectionOffset;
uniform float uContact;uniform vec3 uSunView;uniform float uDirect;
out vec4 frag;
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
vec3 contactPosition(vec2 uv,float depth){float z=uProjectionDepth.z/(depth*2.-1.+uProjectionDepth.w);return vec3((uv*2.-1.+uProjectionOffset)*uProjectionDepth.xy*z,-z);}
void main(){
 // Snap to exact full-resolution uSceneDepth texel centers so NEAREST depth
 // lookups and contactPosition rays never beat across texel boundaries on flat ground.
 vec2 cUV=(floor(gl_FragCoord.xy)*2.+.5)/uResolution;
 float depth=texture(uSceneDepth,cUV).r;
 if(depth>.999995){frag=vec4(1.,0.,1.,1.);return;}
 vec3 p=contactPosition(cUV,depth);
 if(-p.z>285.){frag=vec4(1.,0.,1.,1.);return;}
 vec2 stepUV=2./uResolution;
 vec3 dxF=contactPosition(cUV+vec2(stepUV.x,0.),texture(uSceneDepth,cUV+vec2(stepUV.x,0.)).r)-p;
 vec3 dxB=p-contactPosition(cUV-vec2(stepUV.x,0.),texture(uSceneDepth,cUV-vec2(stepUV.x,0.)).r);
 vec3 dyF=contactPosition(cUV+vec2(0.,stepUV.y),texture(uSceneDepth,cUV+vec2(0.,stepUV.y)).r)-p;
 vec3 dyB=p-contactPosition(cUV-vec2(0.,stepUV.y),texture(uSceneDepth,cUV-vec2(0.,stepUV.y)).r);
 vec3 dx=dot(dxF,dxF)<dot(dxB,dxB)?dxF:dxB,dy=dot(dyF,dyF)<dot(dyB,dyB)?dyF:dyB;
 vec3 cr=cross(dx,dy);vec3 n=dot(cr,cr)>1e-12?normalize(cr):vec3(0.,0.,1.);if(dot(n,-p)<0.)n=-n;
 float viewDist=length(p),radius=clamp(viewDist*.0038,.36,2.2);
 float pix=clamp(radius*uResolution.y/(viewDist*.84),1.8,12.),occ=0.,weight=0.;
 float jitter=ign(gl_FragCoord.xy),rot=jitter*6.2831853,cr0=cos(rot),sr0=sin(rot);
 mat2 rotM=mat2(cr0,sr0,-sr0,cr0);vec2 pxScale=pix/uResolution;
 const vec2 aoK[4]=vec2[4](vec2(.169706,0.),vec2(-.451754,.413667),vec2(.031214,-.378061),vec2(.697542,.624136));
 for(int i=0;i<4;i++){
  float scale=((i&1)==0)?.48:1.;
  vec2 uv2=(floor(clamp(cUV+(rotM*aoK[i])*pxScale,vec2(.001),vec2(.999))*uResolution)+.5)/uResolution;
  float d=texture(uSceneDepth,uv2).r;
  if(d<.999995){
   vec3 q=contactPosition(uv2,d)-p;float facingDot=dot(q,n),dist2=dot(q,q);weight+=1.;
   float maxR=radius*mix(1.5,.75,1.-scale);
   if(facingDot>0.&&facingDot*facingDot>=.0168*dist2&&dist2<=maxR*maxR){
    float l=length(q);occ+=max(0.,facingDot/max(l,.001)-.11)*(1.-smoothstep(maxR*.30,maxR,l));
   }
  }
 }
 float distFade=1.-smoothstep(55.,280.,viewDist);
 float ao=clamp(1.-occ/max(weight,1.)*2.15*distFade*uContact,.48,1.);
 float cs=0.;
 if(uDirect>.05&&viewDist<48.&&dot(n,uSunView)>.02){
  float csFade=1.-smoothstep(30.,48.,viewDist),maxDist=clamp(viewDist*.014,.16,1.3);
  float bias=max(.018,viewDist*.0011),thick=clamp(viewDist*.0050,.06,.38);
  for(int i=0;i<2;i++){
   float t=maxDist*(float(i)+jitter)*.5;
   vec3 sp=p+uSunView*t;if(sp.z>= -.05)continue;
   vec2 suv=(sp.xy/((-sp.z)*uProjectionDepth.xy)-uProjectionOffset)*.5+.5;
   if(suv.x<=.002||suv.x>=.998||suv.y<=.002||suv.y>=.998)continue;
   float sd=texture(uSceneDepth,suv).r;if(sd>=.999995)continue;
   float sz=uProjectionDepth.z/(sd*2.-1.+uProjectionDepth.w),delta=(-sp.z)-sz;
   if(delta>bias&&delta<thick){float ef=clamp(min(min(suv.x,1.-suv.x),min(suv.y,1.-suv.y))*20.,0.,1.);cs=max(cs,(1.-float(i)*.5)*ef);}
  }
  cs*=csFade*uDirect*uContact;
 }
 float qKey=floor(clamp((-p.z)/320.,0.,1.)*65535.+.5),hi=floor(qKey/256.)/255.,lo=mod(qKey,256.)/255.;
 frag=vec4(ao,cs,hi,lo);
}`;
const POSTF=`#version 300 es
precision highp float;
in vec2 vUV;uniform sampler2D uSceneColor;uniform highp sampler2D uSceneDepth;uniform sampler2D uBloom;uniform sampler2D uAO;
uniform vec2 uResolution;uniform vec4 uProjectionDepth;uniform vec2 uProjectionOffset;uniform float uContact;uniform float uHalfAO;uniform float uHDR;uniform float uHasBloom;uniform float uIsolate;uniform vec3 uSunView;uniform float uDirect;
out vec4 frag;
float ign(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
vec3 contactPosition(vec2 uv,float depth){float z=uProjectionDepth.z/(depth*2.-1.+uProjectionDepth.w);return vec3((uv*2.-1.+uProjectionOffset)*uProjectionDepth.xy*z,-z);}
vec2 bilateralAO(vec2 uv,float depth){
 if(depth>.999995)return vec2(1.,0.);
 float z=uProjectionDepth.z/(depth*2.-1.+uProjectionDepth.w),linZ=clamp(z/320.,0.,1.);
 vec2 halfRes=max(vec2(1.),floor(uResolution*.5)),texel=1./halfRes;
 vec2 base=(floor((uv*uResolution-.5)*.5)+.5)*texel;
 vec2 acc=vec2(0.);float wSum=0.;
 for(int y=0;y<2;y++)for(int x=0;x<2;x++){
  vec2 suv=clamp(base+vec2(float(x),float(y))*texel,texel*.5,1.-texel*.5);
  vec4 tap=texture(uAO,suv);
  float tapZ=(tap.b*65280.+tap.a*255.)/65535.;
  float dz=abs(linZ-tapZ)*48.;
  float w=1./(1.+dz*dz);
  acc+=tap.rg*w;wSum+=w;
 }
 return wSum>.0001?acc/wSum:vec2(1.,0.);
}
vec2 contactShade(vec2 uv,float depth){
 if(depth>.999995)return vec2(1.,0.);
 vec3 p=contactPosition(uv,depth);vec2 stepUV=1./uResolution;
 vec2 rightUV=uv+vec2(stepUV.x,0.),leftUV=uv-vec2(stepUV.x,0.);
 vec2 upUV=uv+vec2(0.,stepUV.y),downUV=uv-vec2(0.,stepUV.y);
 vec3 dxForward=contactPosition(rightUV,texture(uSceneDepth,rightUV).r)-p;
 vec3 dxBackward=p-contactPosition(leftUV,texture(uSceneDepth,leftUV).r);
 vec3 dyForward=contactPosition(upUV,texture(uSceneDepth,upUV).r)-p;
 vec3 dyBackward=p-contactPosition(downUV,texture(uSceneDepth,downUV).r);
 vec3 dx=dot(dxForward,dxForward)<dot(dxBackward,dxBackward)?dxForward:dxBackward;
 vec3 dy=dot(dyForward,dyForward)<dot(dyBackward,dyBackward)?dyForward:dyBackward;
 vec3 cr=cross(dx,dy);vec3 n=dot(cr,cr)>1e-12?normalize(cr):vec3(0.,0.,1.);if(dot(n,-p)<0.)n=-n;
 float viewDist=length(p),radius=clamp(viewDist*.0038,.36,2.2);
 float pix=clamp(radius*uResolution.y/(viewDist*.84),1.8,12.);float occ=0.,weight=0.;
 float jitter=ign(gl_FragCoord.xy),rot=jitter*6.2831853;
 for(int i=0;i<8;i++){float a=float(i)*2.399963+rot;float scale=((i&1)==0)?.45:1.;float rr=sqrt((float(i)+.5)/8.)*scale;vec2 offset=vec2(cos(a),sin(a))*pix*rr/uResolution;
 vec2 uv2=(floor(clamp(uv+offset,vec2(.001),vec2(.999))*uResolution)+.5)/uResolution;float d=texture(uSceneDepth,uv2).r;
 if(d<.999995){
  vec3 q=contactPosition(uv2,d)-p;float facingDot=dot(q,n),dist2=dot(q,q);
  weight+=1.;
  float maxR=radius*mix(1.5,.75,1.-scale);
  if(facingDot>0.&&facingDot*facingDot>=.0168*dist2&&dist2<=maxR*maxR){
   float l=length(q),atten=1.-smoothstep(maxR*.30,maxR,l);
   occ+=max(0.,facingDot/max(l,.001)-.11)*atten;
  }
 }}
 float distFade=1.-smoothstep(55.,280.,viewDist);
 float ao=clamp(1.-occ/max(weight,1.)*2.15*distFade*uContact,.48,1.);
 float cs=0.;
 if(uDirect>.05&&viewDist<65.&&dot(n,uSunView)>.02){
  float csFade=1.-smoothstep(38.,65.,viewDist),maxDist=clamp(viewDist*.014,.16,1.4);
  float bias=max(.016,viewDist*.0010),thick=clamp(viewDist*.0048,.055,.38);
  for(int i=0;i<4;i++){
   float t=maxDist*(float(i)+jitter)/4.;
   vec3 sp=p+uSunView*t;if(sp.z>= -.05)continue;
   vec2 suv=(sp.xy/((-sp.z)*uProjectionDepth.xy)-uProjectionOffset)*.5+.5;
   if(suv.x<=.002||suv.x>=.998||suv.y<=.002||suv.y>=.998)continue;
   float sd=texture(uSceneDepth,suv).r;if(sd>=.999995)continue;
   float sz=uProjectionDepth.z/(sd*2.-1.+uProjectionDepth.w),delta=(-sp.z)-sz;
   if(delta>bias&&delta<thick){float ef=clamp(min(min(suv.x,1.-suv.x),min(suv.y,1.-suv.y))*20.,0.,1.);cs=max(cs,(1.-float(i)/4.)*ef);}
  }
  cs*=csFade*uDirect*uContact;
 }
 return vec2(ao,cs);
}
vec3 displayMap(vec3 c){c*=1.10;return pow(clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.),vec3(1./2.2));}
float lum(vec3 c){return dot(c,vec3(.299,.587,.114));}
void main(){vec2 px=1./uResolution;vec3 c=texture(uSceneColor,vUV).rgb;
 if(any(isnan(c))||any(isinf(c)))c=vec3(0.);
 c=max(c,vec3(0.));
 if(uContact>.5){float d0=texture(uSceneDepth,vUV).r;vec2 cs=uHalfAO>.5?bilateralAO(vUV,d0):contactShade(vUV,d0);float emProtect=1.-smoothstep(.95,1.85,max(c.r,max(c.g,c.b)));c*=mix(1.,cs.x,emProtect)*mix(1.,.48,cs.y*emProtect);}
 if(uHDR>.5){
  if(uHasBloom>1.5){}
  else if(uHasBloom>.5){
   vec3 bl=texture(uBloom,vUV).rgb;if(any(isnan(bl))||any(isinf(bl)))bl=vec3(0.);
   c+=max(bl,vec3(0.))*.14;
  }else{
   vec3 bloom=vec3(0.);float ang=ign(gl_FragCoord.xy)*6.2831853;
   for(int i=0;i<8;i++){
    float a=ang+float(i)*.78539816;float rad=(i&1)==0?2.6:6.2;vec2 off=vec2(cos(a),sin(a))*px*rad;
    vec3 sc=texture(uSceneColor,clamp(vUV+off,vec2(.001),vec2(.999))).rgb;
    float pk=max(sc.r,max(sc.g,sc.b)),wt=smoothstep(1.05,2.25,pk)*((i&1)==0?.16:.11);
    bloom+=sc*wt;
   }
   c+=bloom*.12;
  }
  c=displayMap(c);
  if(uIsolate<.5){
   c=mix(c,c*c*(3.-2.*c),.045);
   float l=lum(c),mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b));
   c=clamp(mix(vec3(l),c,1.+.05*(1.-smoothstep(0.,.65,mx-mn))),0.,1.);
   vec2 vc=vUV-.5;c*=1.-.045*dot(vc,vc)*4.;
  }
 }
 frag=vec4(c,1.);}`;
const POSTF_FAST=`#version 300 es
precision highp float;
in vec2 vUV;uniform sampler2D uSceneColor;uniform highp sampler2D uSceneDepth;uniform sampler2D uBloom;uniform sampler2D uAO;
uniform vec2 uResolution;uniform vec4 uProjectionDepth;uniform vec2 uProjectionOffset;uniform float uContact;uniform float uHDR;
out vec4 frag;
${shaderSection(POSTF,'vec2 bilateralAO(','vec2 contactShade(')}
${shaderSection(POSTF,'vec3 displayMap(','void main(){')}
void main(){vec3 c=texture(uSceneColor,vUV).rgb;
 if(any(isnan(c))||any(isinf(c)))c=vec3(0.);
 c=max(c,vec3(0.));
 if(uContact>.5){float d0=texture(uSceneDepth,vUV).r;vec2 cs=bilateralAO(vUV,d0);float emProtect=1.-smoothstep(.95,1.85,max(c.r,max(c.g,c.b)));c*=mix(1.,cs.x,emProtect)*mix(1.,.48,cs.y*emProtect);}
 vec3 bl=texture(uBloom,vUV).rgb;if(any(isnan(bl))||any(isinf(bl)))bl=vec3(0.);
 c+=max(bl,vec3(0.))*.14;
 if(uHDR>.5){
  c=displayMap(c);
  c=mix(c,c*c*(3.-2.*c),.045);
  float l=lum(c),mx=max(c.r,max(c.g,c.b)),mn=min(c.r,min(c.g,c.b));
  c=clamp(mix(vec3(l),c,1.+.05*(1.-smoothstep(0.,.65,mx-mn))),0.,1.);
  vec2 vc=vUV-.5;c*=1.-.045*dot(vc,vc)*4.;
 }
 frag=vec4(c,1.);}`;
// Winter deciduous fragments discard unconditionally in every supported pass.
// Verify the complete live record before omitting its otherwise invisible draw.
function canSkip45(engine,p,pass,b,record,ranges,pageRange208,blending){
 if(blending||pageRange208||ranges||b.uniformMaterial!==45)return false;
 if(!((p===engine.main&&(pass===0||pass===1||pass===3))||(p===engine.shadow&&pass===2)))return false;
 const season=typeof engine.state.season==='number'?Math.fround(engine.state.season):NaN;
 if(!Number.isFinite(season)||season<=2.5)return false;
 const stream=engine.instanceStreams?.get(pass===1?0:pass);
 if(!(stream?.data instanceof Float32Array))return false;
 const {offset,count}=record,end=offset+count*28;
 if(!Number.isSafeInteger(offset)||offset<0||!Number.isSafeInteger(count)||count<=0||!Number.isSafeInteger(end)||!Number.isSafeInteger(stream.used)||end>stream.used||end>stream.data.length)return false;
 for(let i=offset+20;i<end;i+=28)if(stream.data[i]!==45||stream.data[i+4]===8||stream.data[i+4]===10)return false;
 return true;
}
const SURFACE_SAMPLER_UNITS={uShadowMap:0,uReflectionMap:1,uAtlas:2,uMaterials:3,uShoreDistance:4,uScan1119:5,uCloudField:6,uSurfaceRelief:7,uWaveSlope:8,uSpringStone:9,uCampusShelter:10,uFacadeEnvironment:11,uCanopyMask:12,uBarkBroad:13,uBarkWillow:14,uCentennialCarving:15};
const MEGA_UNIT_PREF=[6,7,8,9,11,12,13,14,15,1,2,4,5,3,10,0];
function assignMegaUnits(fragSrc,caps){
 const vCap=caps?.maxVertexTexUnits??16,fCap=caps?.maxTexUnits??16,cCap=caps?.maxCombinedTexUnits??16;
 if(vCap<2)return null;
 const usedSamplers=new Set(),usedUnits=new Set();
 for(const m of fragSrc.matchAll(/\buniform\s+(?:highp\s+|mediump\s+|lowp\s+)?[iu]?sampler\w+\s+(\w+)\s*;/g)){
  usedSamplers.add(m[1]);
  const unit=SURFACE_SAMPLER_UNITS[m[1]];
  if(unit!==undefined)usedUnits.add(unit);
 }
 if(usedSamplers.has('uShoreDistance')||usedSamplers.has('uReflectionMap')||usedSamplers.has('uWaveSlope'))return null;
 if(usedSamplers.size+2>Math.min(16,cCap))return null;
 const unitCap=Math.min(16,vCap,fCap),free=[];
 for(const u of MEGA_UNIT_PREF)if(u<unitCap&&!usedUnits.has(u)){free.push(u);if(free.length===2)break;}
 return free.length===2?{tableUnit:free[0],remapUnit:free[1],usedSamplers}:null;
}
function bindSurfaceSamplers(engine,program,pass,textureState){
 const used=program?.usedSamplers;
 if(!used||used.has('uShadowMap'))engine.sampler(program,'uShadowMap',0,engine.shadowTarget.tex,textureState,true);
 if(!used||used.has('uReflectionMap'))engine.sampler(program,'uReflectionMap',1,pass===3?engine.dummy:engine.reflectTarget.tex,textureState,true);
 if(!used||used.has('uAtlas'))engine.sampler(program,'uAtlas',2,engine.atlas||engine.dummy,textureState,true);
 if(!used||used.has('uMaterials'))engine.sampler(program,'uMaterials',3,engine.materials||engine.dummy,textureState,true);
 if(!used||used.has('uShoreDistance'))engine.sampler(program,'uShoreDistance',4,engine.shoreTexture,textureState,true);
 if(!used||used.has('uScan1119'))engine.sampler(program,'uScan1119',5,engine.scan1119,textureState,true);
}
class ShadersMethods {
 needsAngleMetalRelink(){
  if(this._angleMetalRelink!==undefined)return this._angleMetalRelink;
  const g=this.gl;
  if(!(typeof WebGL2RenderingContext==='function'&&g instanceof WebGL2RenderingContext))return (this._angleMetalRelink=false);
  const r=String(this.caps?.renderer||this.rendererName||'');
  return (this._angleMetalRelink=/angle.*metal/i.test(r));
 }
 finalizeDeferredProgram(prog){
  const stages=prog?._relinkShaders;if(!stages)return true;
  prog._relinkShaders=null;
  const g=this.gl,[vs,fs]=stages;
  try{
   g.linkProgram(prog.p);
   return !!g.getProgramParameter(prog.p,g.LINK_STATUS);
  }finally{
   g.detachShader(prog.p,vs);g.detachShader(prog.p,fs);
   g.deleteShader(vs);g.deleteShader(fs);
  }
 }
 cleanupDeferredProgram(prog){
  const stages=prog?._relinkShaders;if(!stages)return;
  prog._relinkShaders=null;
  const g=this.gl,[vs,fs]=stages;
  g.detachShader(prog.p,vs);g.detachShader(prog.p,fs);
  g.deleteShader(vs);g.deleteShader(fs);
 }
 compileCampusActors(){
  Y.CampusActorRenderer?.compile(this,shaderSection(FRAG,'vec3 horizonLight(','// The model-derived atlas')+
   shaderSection(FRAG,'float shadow(','vec3 bumpWithDerivatives(')+shaderSection(FRAG,'vec3 aces(','vec3 acesInput('));
 }
 compilePrograms(deferValidation=false,preparePeople=false){Core.VisibilityPlanner?.pickR5Invalidate?.(this,'program-recompile');
  if(this.disposed||this.gl.isContextLost())throw Error('Scene loading was interrupted');
  this.releaseProgramStages();
  this.releaseMaterialPrograms();
  this.releaseCoreMaterialPrograms?.();
  for(const key of ['main','reflectOpaque','treads','treadShadow','glass','membrane','ceramic','primaryCeramic','distantCeramic','foliage','foliage16','summerFoliage','cutout8','primaryCutout8','stone','mapped','ground','water','primaryStone','primaryMapped','primaryGround','primaryOpaque','primaryArchNoGlass','primaryArchGlass','primaryArchGround','primaryArchAtlasLess','shadow','depthOnly','skyProg','particles','post','postFast','aoProg','bloomProg','peopleShadow','actorBody','actorShadow'])if(this[key]){if(this[key]._mega)this.gl.deleteProgram(this[key]._mega.p);if(this[key].p)this.gl.deleteProgram(this[key].p);this[key]=null;}
  this.programError=null;this.programsReady=false;
  this.rangeDrawExtension=undefined;
  this.parallelShaderCompile=this.gl.getExtension('KHR_parallel_shader_compile');
  this.shaderCache=new Map();this.programBatch=[];this.programBatchLinks=[];
  try{this.main=this.program(PAVING_VERT,MIXED_SURFACE_FRAG.replace('#version 300 es','#version 300 es\n#define LINHU_PEBBLES'));this.glass=this.program(VERT,GLASSFRAG);this.membrane=this.program(VERT,MEMBRANEFRAG);this.ceramic=this.program(COMMON_OPAQUE_VERT,CERAMICFRAG);this.primaryCeramic=this.program(COMMON_OPAQUE_VERT,PRIMARY_CERAMIC_FRAG);this.distantCeramic=this.program(COMMON_OPAQUE_VERT,DISTANT_CERAMIC_FRAG);this.foliage=this.program(FOLIAGEVERT,FOLIAGEFRAG);this.foliage16=this.program(COMMON_OPAQUE_VERT,FOLIAGE16_FRAG);this.summerFoliage=this.program(SUMMER_FOLIAGE_VERT,SUMMER_FOLIAGE_FRAG);this.cutout8=this.program(COMMON_OPAQUE_VERT,CUTOUT8_FRAG);this.primaryCutout8=this.program(COMMON_OPAQUE_VERT,PRIMARY_CUTOUT8_FRAG);this.stone=this.program(COMMON_OPAQUE_VERT,STONEFRAG);this.mapped=this.program(VERT,MAPPEDFRAG);this.ground=this.program(COMMON_OPAQUE_VERT,GROUNDFRAG);this.water=this.program(VERT,WATERFRAG);this.primaryStone=this.program(COMMON_OPAQUE_VERT,PRIMARY_STONE_FRAG);this.primaryMapped=this.program(VERT,PRIMARY_MAPPED_FRAG);this.primaryGround=this.program(COMMON_OPAQUE_VERT,PRIMARY_GROUND_FRAG);this.primaryOpaque=this.program(PAVING_VERT,MIXED_PRIMARY_FRAG);this.primaryArchNoGlass=this.program(COMMON_OPAQUE_VERT,PRIMARY_ARCH_NOGLASS_FRAG);this.primaryArchGlass=this.program(COMMON_OPAQUE_VERT,PRIMARY_ARCH_GLASS_FRAG);this.primaryArchGround=this.program(COMMON_OPAQUE_VERT,PRIMARY_ARCH_GROUND_FRAG);this.primaryArchAtlasLess=this.program(COMMON_OPAQUE_VERT,PRIMARY_ARCH_ATLASLESS_FRAG);this.shadow=this.program(VERT,SHADOWF);this.depthOnly=this.program(DEPTH_VERT,EMPTY_FRAG);this.skyProg=this.program(SKYV,SKYF);this.particles=this.program(PARTICLEV,PARTICLEF);this.post=this.program(SKYV,POSTF);this.postFast=this.program(SKYV,POSTF_FAST);this.aoProg=this.program(BLOOMV,AOF);
   const realGL=typeof WebGL2RenderingContext==='function'&&this.gl instanceof WebGL2RenderingContext;
   if(realGL)this.bloomProg=this.program(BLOOMV,BLOOMF);
   this.coreMaterialPrograms=new Map();
   const EAGER_HOT_MATS=new Set([1,2,7,15,22,23]);
   for(const mat of eagerSpecializedMaterials){
    if(realGL&&this.parallelShaderCompile&&!EAGER_HOT_MATS.has(mat))continue;
    const vs=mat===7?PAVING_VERT.replace(/\biMeta\.x(?=[!=<>])/g,'7.0'):VERT_SPECIAL_MATS.has(mat)?VERT.replace(/\biMeta\.x(?=[!=<>])/g,mat.toFixed(1)):COMMON_OPAQUE_VERT;
    const prog=this.program(vs,overviewFragments.get(mat));
    prog.singleMaterial=true;this.coreMaterialPrograms.set(mat,prog);
   }
   if(!this.deferMegaArena&&this.caps?.multiDraw&&(this.caps?.maxVertexTexUnits??16)>=2){
    this._compileMegaProgramsSync();
   }else{
    this._pendingCoreMega=null;
    this._megaMatCount=0;
   }
   if(Y.NongyuanTreads&&Y.NongyuanFocus?.escalator){
    const t=Y.NongyuanTreads,v=t.vertexShader(Y.NongyuanFocus.escalator);
    this.treads=this.program(v,t.fragmentShader(FRAG));this.treadShadow=this.program(v,SHADOWF);
   }
   if(preparePeople)this.compileCampusActors();
   if(preparePeople&&Y.Pedestrians46?.createShadowProgram)this.peopleShadow=Y.Pedestrians46.createShadowProgram(this);
   this.pendingPrograms={shaders:[...this.shaderCache.values()],programs:this.programBatch,links:this.programBatchLinks};
  }catch(error){
   this.programError=error;
   if(this.programBatchLinks)for(const [p,vs,fs] of this.programBatchLinks){this.gl.detachShader(p,vs);this.gl.detachShader(p,fs);}
   for(const shader of this.shaderCache.values())this.gl.deleteShader(shader);
   this.releaseMaterialPrograms();
   this.releaseCoreMaterialPrograms?.();
  for(const key of ['main','reflectOpaque','treads','treadShadow','glass','membrane','ceramic','primaryCeramic','distantCeramic','foliage','foliage16','summerFoliage','cutout8','primaryCutout8','stone','mapped','ground','water','primaryStone','primaryMapped','primaryGround','primaryOpaque','primaryArchNoGlass','primaryArchGlass','primaryArchGround','primaryArchAtlasLess','shadow','depthOnly','skyProg','particles','post','postFast','aoProg','bloomProg','peopleShadow','actorBody','actorShadow'])if(this[key]){if(this[key]._mega)this.gl.deleteProgram(this[key]._mega.p);if(this[key].p)this.gl.deleteProgram(this[key].p);this[key]=null;}throw error;
  }finally{this.shaderCache=null;this.programBatch=null;this.programBatchLinks=null;}
  // Submit compilation now, but allow texture and scene loading to overlap the
  // driver work. Startup must call finishPrograms before publishing readiness.
  if(!deferValidation)this.finishPrograms();
 }
 _compileMegaProgramsSync(){
  const packed24=!!this.caps?.packedNormal10;
  const attachMega=(prog,isDepth=false)=>{
   const src=prog&&shaderSources.get(prog.p);
   if(!src||prog._mega)return;
   const units=assignMegaUnits(src.fragment,this.caps);
   if(!units)return;
   const mp=this.program((isDepth?megaDepthVertexSource:megaVertexSource)(src.vertex,packed24),src.fragment);
   mp.tableUnit=units.tableUnit;mp.remapUnit=units.remapUnit;mp.usedSamplers=units.usedSamplers;
   prog._mega=mp;
  };
  for(const key of ['primaryCeramic','distantCeramic','primaryStone','primaryMapped','primaryGround','primaryOpaque','primaryArchNoGlass','primaryArchGlass','primaryArchGround','primaryArchAtlasLess','stone','mapped','ground','ceramic','foliage','foliage16','summerFoliage','cutout8','primaryCutout8','glass'])attachMega(this[key]);
  if(!this.reflectOpaque?._mega){
   const refUnits=assignMegaUnits(REFLECT_OPAQUE_FRAG,this.caps);
   if(refUnits){
    const rmp=this.program(megaVertexSource(PAVING_VERT,packed24),REFLECT_OPAQUE_FRAG);
    rmp.tableUnit=refUnits.tableUnit;rmp.remapUnit=refUnits.remapUnit;rmp.usedSamplers=refUnits.usedSamplers;
    this.reflectOpaque={_mega:rmp};
   }
  }
  attachMega(this.depthOnly,true);
  attachMega(this.shadow,false);
  const EAGER_MEGA_MATS=new Set([1,2,7,15,22,23]);
  if(this.coreMaterialPrograms)for(const [mat,prog] of this.coreMaterialPrograms){
   if(!this.parallelShaderCompile||EAGER_MEGA_MATS.has(mat))attachMega(prog);
  }
  this._pendingCoreMega=null;
  this._megaMatCount=0;
 }
 async compileMegaProgramsAsync(yieldUI){
  if(this.disposed||this.gl?.isContextLost?.()||!this.caps?.multiDraw||(this.caps?.maxVertexTexUnits??16)<2)return;
  if(this.primaryOpaque?._mega)return;
  const g=this.gl,ext=this.parallelShaderCompile,packed24=!!this.caps?.packedNormal10;
  const jobs=[];
  const queue=(prog,isDepth=false,targetObj=null)=>{
   if(!prog||prog._mega)return;
   const src=shaderSources.get(prog.p);if(!src)return;
   const units=assignMegaUnits(src.fragment,this.caps);if(!units)return;
   jobs.push({owner:targetObj||prog,vs:(isDepth?megaDepthVertexSource:megaVertexSource)(src.vertex,packed24),fs:src.fragment,units});
  };
  for(const key of ['primaryCeramic','distantCeramic','primaryStone','primaryMapped','primaryGround','primaryOpaque','primaryArchNoGlass','primaryArchGlass','primaryArchGround','primaryArchAtlasLess','stone','mapped','ground','ceramic','foliage','foliage16','summerFoliage','cutout8','primaryCutout8','glass'])queue(this[key]);
  if(!this.reflectOpaque?._mega){
   const refUnits=assignMegaUnits(REFLECT_OPAQUE_FRAG,this.caps);
   if(refUnits)jobs.push({isReflect:true,vs:megaVertexSource(PAVING_VERT,packed24),fs:REFLECT_OPAQUE_FRAG,units:refUnits});
  }
  queue(this.depthOnly,true);
  queue(this.shadow,false);
  const EAGER_MEGA_MATS=new Set([1,2,7,15,22,23]);
  if(this.coreMaterialPrograms)for(const [mat,prog] of this.coreMaterialPrograms){
   if(!ext||EAGER_MEGA_MATS.has(mat))queue(prog);
  }
  if(!jobs.length)return;
  const built=[];
  const waitPool=async(progs)=>{
   if(!ext)return;
   for(let tries=0;tries<1200&&!this.disposed&&!g.isContextLost();tries++){
    if(progs.every(mp=>g.getProgramParameter(mp.p,ext.COMPLETION_STATUS_KHR)))return;
    await new Promise(r=>setTimeout(r,16));
   }
  };
  const prevCache=this.shaderCache,localCache=new Map();
  this.shaderCache=localCache;
  try{
   for(let i=0;i<jobs.length;i++){
    if(this.disposed||g.isContextLost())return;
    const j=jobs[i];
    const mp=this.program(j.vs,j.fs,!!ext);
    mp.tableUnit=j.units.tableUnit;mp.remapUnit=j.units.remapUnit;mp.usedSamplers=j.units.usedSamplers;
    built.push({j,mp});
    if((i&3)===3&&yieldUI)await yieldUI();
   }
  }finally{this.shaderCache=prevCache;}
  const detachOnly=mp=>{const st=mp?._relinkShaders;if(!st)return;mp._relinkShaders=null;g.detachShader(mp.p,st[0]);g.detachShader(mp.p,st[1]);};
  try{
   if(this.disposed||g.isContextLost()){
    for(const {mp} of built){detachOnly(mp);g.deleteProgram(mp.p);}
    return;
   }
   if(ext){
    await waitPool(built.map(x=>x.mp));
    if(this.disposed||g.isContextLost()){for(const {mp} of built){detachOnly(mp);g.deleteProgram(mp.p);}return;}
    const needRelink=[];
    for(const item of built){
     if(!g.getProgramParameter(item.mp.p,g.LINK_STATUS)){detachOnly(item.mp);g.deleteProgram(item.mp.p);item.failed=true;continue;}
     if(item.mp._relinkShaders){g.linkProgram(item.mp.p);needRelink.push(item);}
    }
    if(needRelink.length){
     await waitPool(needRelink.map(x=>x.mp));
     if(this.disposed||g.isContextLost()){for(const {mp} of built){detachOnly(mp);g.deleteProgram(mp.p);}return;}
     for(const item of needRelink){
      const ok=!!g.getProgramParameter(item.mp.p,g.LINK_STATUS);
      detachOnly(item.mp);
      if(!ok){g.deleteProgram(item.mp.p);item.failed=true;}
     }
    }
   }
   for(const item of built){
    if(item.failed)continue;
    if(item.j.isReflect)this.reflectOpaque={_mega:item.mp};
    else item.j.owner._mega=item.mp;
   }
   this._megaMatCount=(this._megaMatCount||0)+1;
  }finally{
   for(const {mp} of built)detachOnly(mp);
   for(const sh of localCache.values())g.deleteShader(sh);
  }
 }
 releaseCoreMaterialPrograms(){
  if(this._coreMegaIdle!=null&&typeof cancelIdleCallback==='function')cancelIdleCallback(this._coreMegaIdle);
  this._coreMegaIdle=null;this._pendingCoreMega=null;
  if(this._coreMegaInFlight){
   for(const item of this._coreMegaInFlight){this.cleanupDeferredProgram?.(item.mp);this.gl?.deleteProgram?.(item.mp.p);}
   this._coreMegaInFlight=null;
  }
  if(this.coreMaterialPrograms){
   for(const program of this.coreMaterialPrograms.values()){if(program._mega)this.gl.deleteProgram(program._mega.p);this.gl.deleteProgram(program.p);}
  }
  this.coreMaterialPrograms=null;
 }
 scheduleCoreMegaWarmup(){
  if(this.disposed||this.sceneStreaming46||(this.deferMegaArena&&!this.megaArena?.ready)||this.state?.interacting||!this.programsReady||!this.materialFrameReady||!this.parallelShaderCompile||!this.caps?.multiDraw||(!this._pendingCoreMega?.length&&!this._coreMegaInFlight?.length)||this._coreMegaIdle!=null)return;
  const run=deadline=>{
   this._coreMegaIdle=null;
   const g=this.gl,ext=this.parallelShaderCompile;
   if(this.disposed||!g||g.isContextLost()||!ext)return;
   if(this.state?.interacting){this._coreMegaIdle=setTimeout(()=>run(null),96);return;}
   if(this._coreMegaInFlight?.length){
    const remain=[];
    for(const item of this._coreMegaInFlight){
     if(!g.getProgramParameter(item.mp.p,ext.COMPLETION_STATUS_KHR)){remain.push(item);continue;}
     if(!g.getProgramParameter(item.mp.p,g.LINK_STATUS)){this.cleanupDeferredProgram(item.mp);g.deleteProgram(item.mp.p);continue;}
     if(item.mp._relinkShaders&&!item.relinking){
      item.relinking=true;
      g.linkProgram(item.mp.p);
      remain.push(item);
      continue;
     }
     this.cleanupDeferredProgram(item.mp);
     item.prog._mega=item.mp;
     this._megaMatCount=(this._megaMatCount||0)+1;
    }
    this._coreMegaInFlight=remain.length?remain:null;
   }
   const packed24=!!this.caps?.packedNormal10;
   let submitted=0;
   while(this._pendingCoreMega?.length&&(!this._coreMegaInFlight||this._coreMegaInFlight.length<3)&&submitted<2&&(!deadline||deadline.timeRemaining()>2)){
    const prog=this._pendingCoreMega.shift();
    if(!prog||prog._mega)continue;
    const src=shaderSources.get(prog.p);if(!src)continue;
    const units=assignMegaUnits(src.fragment,this.caps);if(!units)continue;
    try{
     const mp=this.program(megaVertexSource(src.vertex,packed24),src.fragment,true);
     mp.tableUnit=units.tableUnit;mp.remapUnit=units.remapUnit;mp.usedSamplers=units.usedSamplers;
     (this._coreMegaInFlight||(this._coreMegaInFlight=[])).push({prog,mp});
     submitted++;
    }catch{}
   }
   if(this._pendingCoreMega?.length||this._coreMegaInFlight?.length){
    if(typeof requestIdleCallback==='function')this._coreMegaIdle=requestIdleCallback(run,{timeout:350});
    else setTimeout(()=>run(null),48);
   }
  };
  if(typeof requestIdleCallback==='function')this._coreMegaIdle=requestIdleCallback(run,{timeout:350});
  else setTimeout(()=>run(null),48);
 }
 overviewMaterialView(eye){
  const s=this.state;
  return !!(this.primaryOpaque&&s&&!s.isolate&&s.primaryDepth!==false&&!s.explode);
 }
 summerFoliageView(eye){
  const s=this.state;
  return this.qualityPreset==='high'&&this.hdr&&s&&s.season===1&&s.weather===0&&
   !s.selected&&!s.isolate&&!s.explode&&s.specializedFoliage!==false;
 }
 createMaterialProgram(material,primary=overviewFragments.get(material)||MIXED_PRIMARY_FRAG){
  const literal=material.toFixed(1);
  const vertex=(material===7?PAVING_VERT:VERT).replace(/\biMeta\.x(?=[!=<>])/g,literal);
  const fragment=primary.replace('flat in float vMat;','').replace(/\bvMat\b/g,literal);
  const program=this.program(vertex,fragment,true);
  program.singleMaterial=true;
  return program;
 }
 // Driven by the existing visible 3D frame loop. There is at most one idle
 // callback and one outstanding link. Low views and hidden tabs never repoll.
 scheduleMaterialPrograms(){
  if(this.sceneStreaming46||(this.deferMegaArena&&!this.megaArena?.ready)||this.state?.interacting||!this.materialFrameReady||!this.programsReady||!this.parallelShaderCompile||
     this.materialWarmupFailed||this.disposed||!this.overviewMaterialView(this.camera?.eye))return;
  if(this.materialPrograms&&!this.materialWarmup&&
     (this.summerFoliage||this.summerFoliageFailed||!this.summerFoliageView(this.camera.eye)))return;
  const job=this.materialWarmup||(this.materialWarmup={staged:new Map(),nextPoll:0});
  if(job.cancel||performance.now()<job.nextPoll)return;
  const run=deadline=>{
   if(this.materialWarmup!==job)return;
   job.cancel=null;
   const g=this.gl;
   if(this.disposed||g.isContextLost()||globalThis.document?.hidden||!this.overviewMaterialView(this.camera?.eye))return;
   if(this.state?.interacting){job.nextPoll=performance.now()+80;return;}
   if(deadline&&deadline.timeRemaining()<2)return;
   try{
    if(job.pending){
     if(!g.getProgramParameter(job.pending.p,this.parallelShaderCompile.COMPLETION_STATUS_KHR)){
      // Count only eligible polls. Inactive/hidden time cannot expire a suspended link.
      if(++job.pendingPolls>=1875)throw Error('Overview program timed out');
      job.nextPoll=performance.now()+32;return;
     }
     if(!g.getProgramParameter(job.pending.p,g.LINK_STATUS))throw Error(g.getProgramInfoLog(job.pending.p));
     // Async two-phase ANGLE Metal relink: never call LINK_STATUS synchronously right after linkProgram().
     if(job.pending._relinkShaders&&!job.relinking){
      job.relinking=true;
      g.linkProgram(job.pending.p);
      job.pendingPolls=0;job.nextPoll=performance.now()+24;return;
     }
     this.cleanupDeferredProgram(job.pending);
     job.relinking=false;
     // The completion flag alone does not establish a successful link.
     if(job.linkingFoliage)this.summerFoliage=job.pending;
     else job.staged.set(specializedMaterials[job.staged.size],job.pending);
     job.pending=null;
    }
    if(job.staged.size===specializedMaterials.length){
     this.materialPrograms=job.staged;this.materialWarmup=null;return;
    }
    while(job.staged.size<specializedMaterials.length){
     const mat=specializedMaterials[job.staged.size],eager=this.coreMaterialPrograms?.get(mat);
     if(eager)job.staged.set(mat,eager);
     else break;
    }
    if(job.staged.size===specializedMaterials.length){
     this.materialPrograms=job.staged;this.materialWarmup=null;return;
    }
    job.linkingFoliage=!this.summerFoliage&&!this.summerFoliageFailed&&this.summerFoliageView(this.camera.eye);
    if(job.linkingFoliage)job.pending=this.program(FOLIAGEVERT,SUMMER_FOLIAGE_FRAG,true);
    else if(!this.materialPrograms)job.pending=this.createMaterialProgram(specializedMaterials[job.staged.size]);
    else {this.materialWarmup=null;return;}
    job.pendingPolls=0;job.nextPoll=performance.now()+16;
   }catch(error){
    if(job.linkingFoliage){
     if(job.pending){this.cleanupDeferredProgram(job.pending);g.deleteProgram(job.pending.p);}
     job.pending=null;this.summerFoliageFailed=true;
    }else{
     this.releaseMaterialPrograms();
     this.materialWarmupFailed=true;
    }
   }
  };
  if(typeof requestIdleCallback==='function'){
   const id=requestIdleCallback(run);job.cancel=()=>cancelIdleCallback(id);
  }else{
   const id=setTimeout(run,16);job.cancel=()=>clearTimeout(id);
  }
 }
 releaseMaterialPrograms(){
  const job=this.materialWarmup;this.materialWarmup=null;
  const coreSet=new Set(this.coreMaterialPrograms?.values()||[]);
  if(job){job.cancel?.();if(job.pending&&!coreSet.has(job.pending)){this.cleanupDeferredProgram?.(job.pending);this.gl.deleteProgram(job.pending.p);}}
  for(const programs of [job?.staged,this.materialPrograms])if(programs)for(const program of programs.values())if(!coreSet.has(program))this.gl.deleteProgram(program.p);
  this.summerFoliageFailed=false;
  this.materialPrograms=null;this.materialFrameReady=false;this.materialFrameFence=null;this.materialWarmupFailed=false;
 }
 // Completion queries do not force shader compilation to finish on the main
 // thread. Keep one timer for this finite startup batch, including hidden tabs.
 waitForPrograms({timeoutMs=60000,pollMs=16}={}){
  if(this.programWait)return this.programWait.promise;
  const interrupted=()=>{const error=Error('Scene loading was interrupted');error.name='AbortError';return error;};
  if(this.disposed||this.gl.isContextLost())return Promise.reject(interrupted());
  if(this.programError)return Promise.reject(this.programError);
  if(!this.pendingPrograms)return this.programsReady?Promise.resolve():Promise.reject(Error('Shader programs have not been compiled'));
  const pending=this.pendingPrograms,extension=this.parallelShaderCompile;
  const deadline=performance.now()+Math.max(1,Math.min(60000,Number(timeoutMs)||60000));
  const delay=Math.max(1,Math.min(100,Number(pollMs)||16));
  let resolve,reject,timer=null,settled=false;
  const promise=new Promise((yes,no)=>{resolve=yes;reject=no;});
  const settle=(error)=>{
   if(settled)return;settled=true;clearTimeout(timer);
   if(this.programWait===wait)this.programWait=null;
   if(error){this.programError=error;reject(error);}else resolve();
  };
  const wait={promise,cancel:()=>settle(interrupted())};this.programWait=wait;
  let relinking=false;
  const poll=()=>{
   timer=null;
   try{
    if(this.disposed||this.gl.isContextLost()||this.pendingPrograms!==pending)throw interrupted();
    if(extension){
     const list=relinking?pending.links.map(l=>l[0]):pending.programs;
     let done=0;
     for(let i=0;i<list.length;i++)if(this.gl.getProgramParameter(list[i],extension.COMPLETION_STATUS_KHR))done++;
     if(this.onShaderProgress){
      const frac=pending.links?.length?(relinking?.6+.4*(done/Math.max(1,list.length)):.6*(done/Math.max(1,list.length))):(done/Math.max(1,list.length));
      this.onShaderProgress(frac);
     }
     if(done<list.length){
      if(performance.now()>=deadline)throw Error('Shader compilation timed out');
      timer=setTimeout(poll,delay);return;
     }
     if(!relinking&&pending.links?.length){
      for(const shader of pending.shaders)if(!this.gl.getShaderParameter(shader,this.gl.COMPILE_STATUS))throw Error(this.gl.getShaderInfoLog(shader));
      for(const p of pending.programs)if(!this.gl.getProgramParameter(p,this.gl.LINK_STATUS))throw Error(this.gl.getProgramInfoLog(p));
      for(const [p] of pending.links)this.gl.linkProgram(p);
      relinking=true;
      timer=setTimeout(poll,delay);return;
     }
     if(relinking&&pending.links?.length){
      for(const [p] of pending.links)if(!this.gl.getProgramParameter(p,this.gl.LINK_STATUS))throw Error(this.gl.getProgramInfoLog(p));
      pending.relinkedAsync=true;
     }
    }
    // Unsupported contexts retain the existing synchronous validation. On the
    // extension path all programs are complete before any compile/link query.
    this.programWait=null;this.finishPrograms();settle();
   }catch(error){
    settle(error);this.releaseProgramStages();
   }
  };
  timer=setTimeout(poll,0);
  return promise;
 }
 finishPrograms(){
  if(this.disposed||this.gl.isContextLost())throw Error('Scene loading was interrupted');
  if(this.programError)throw this.programError;
  const pending=this.pendingPrograms;if(!pending)return;
  try{
   for(const shader of pending.shaders)if(!this.gl.getShaderParameter(shader,this.gl.COMPILE_STATUS))throw Error(this.gl.getShaderInfoLog(shader));
   for(const p of pending.programs)if(!this.gl.getProgramParameter(p,this.gl.LINK_STATUS))throw Error(this.gl.getProgramInfoLog(p));
   // Work around a Chrome ANGLE-Metal cold-GPUCache bug where a first-link
   // program permanently runs ~20x slower until relinked against the warm cache.
   if(pending.links?.length&&!pending.relinkedAsync){
    for(const [p] of pending.links)this.gl.linkProgram(p);
    for(const [p] of pending.links)if(!this.gl.getProgramParameter(p,this.gl.LINK_STATUS))throw Error(this.gl.getProgramInfoLog(p));
   }
   this.programsReady=true;Core.VisibilityPlanner?.pickR5AfterFrame?.(this);
  }catch(error){this.programError=error;this.releaseProgramStages();this.releaseMaterialPrograms();this.releaseCoreMaterialPrograms?.();
  for(const key of ['main','reflectOpaque','treads','treadShadow','glass','membrane','ceramic','primaryCeramic','distantCeramic','foliage','foliage16','summerFoliage','cutout8','primaryCutout8','stone','mapped','ground','water','primaryStone','primaryMapped','primaryGround','primaryOpaque','primaryArchNoGlass','primaryArchGlass','primaryArchGround','primaryArchAtlasLess','shadow','depthOnly','skyProg','particles','post','postFast','aoProg','bloomProg','peopleShadow','actorBody','actorShadow'])if(this[key]){if(this[key]._mega)this.gl.deleteProgram(this[key]._mega.p);if(this[key].p)this.gl.deleteProgram(this[key].p);this[key]=null;}throw error;}
  finally{this.releaseProgramStages();}
 }
 releaseProgramStages(){
  this.programWait?.cancel();
  if(!this.pendingPrograms)return;
  if(!this.programsReady&&!this.programError){this.programError=Error('Scene loading was interrupted');this.programError.name='AbortError';}
  if(this.pendingPrograms.links)for(const [p,vs,fs] of this.pendingPrograms.links){this.gl.detachShader(p,vs);this.gl.detachShader(p,fs);}
  for(const shader of this.pendingPrograms.shaders)this.gl.deleteShader(shader);
  this.pendingPrograms=null;
 }
 activeScenery(){return this.gameScenery||this.scenery||null;}
 gameScenePublished(manifest){Core.VisibilityPlanner?.pickR5Prepare?.(this,manifest);this.preparedSceneComplete(manifest);}
 distantDistrictProgram(rewriteVert,primary=false,deferStatus=false){
  return this.program(rewriteVert(DISTANT_DISTRICT_VERT),primary?DISTANT_DISTRICT_PRIMARY_FRAG:DISTANT_DISTRICT_FRAG,deferStatus);
 }
 gameStaticProgram(rewrite,primary,rewriteFrag){
  if(!rewriteFrag)return this.distantDistrictProgram(rewrite,primary);
  const src=shaderSources.get((primary&&this.primaryOpaque?this.primaryOpaque:this.main).p);
  return src?this.program(rewrite(src.vertex),rewriteFrag(src.fragment)):null;
 }
 program(v,f,deferStatus=false){
  const gl=this.gl,cache=this.shaderCache,relink=this.needsAngleMetalRelink();
  const compile=(src,type)=>{const key=type+'\0'+src;if(cache?.has(key))return cache.get(key);
   const shader=gl.createShader(type);gl.shaderSource(shader,src);gl.compileShader(shader);
   if(!this.programBatch&&!deferStatus&&!gl.getShaderParameter(shader,gl.COMPILE_STATUS)){const message=gl.getShaderInfoLog(shader);gl.deleteShader(shader);throw Error(message);}
   cache?.set(key,shader);return shader;
  };
  const p=gl.createProgram();let vs,fs,attached=false,keepAttached=false;
  try{vs=compile(v,gl.VERTEX_SHADER);fs=compile(f,gl.FRAGMENT_SHADER);gl.attachShader(p,vs);gl.attachShader(p,fs);attached=true;gl.linkProgram(p);
   if(this.programBatch){
    this.programBatch.push(p);
    if(relink){this.programBatchLinks?.push([p,vs,fs]);keepAttached=true;}
   }else if(!deferStatus){
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));
    if(relink){gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));}
   }else if(relink){
    keepAttached=true;
   }
   shaderSources.set(p,{vertex:v,fragment:f});
   const out={p,u:{}};
   if(keepAttached&&!this.programBatch)out._relinkShaders=[vs,fs];
   return out;
  }catch(error){if(attached){gl.detachShader(p,vs);gl.detachShader(p,fs);attached=false;}gl.deleteProgram(p);throw error;}
  finally{if(attached&&!keepAttached){gl.detachShader(p,vs);gl.detachShader(p,fs);}if(!cache&&!keepAttached){if(vs)gl.deleteShader(vs);if(fs)gl.deleteShader(fs);}}
 }
 // Uniform storage belongs to a linked program and survives switching programs.
 // Snapshot vector values because the camera and lighting arrays can mutate in place.
 uniform(p,name,value){let gl=this.gl;if(!(name in p.u))p.u[name]=gl.getUniformLocation(p.p,name);let u=p.u[name];if(u===null)return;
  const cache=p.values||(p.values=Object.create(null)),old=cache[name];
  if(typeof value==='number'){if(Object.is(old,value))return;cache[name]=value;if(name==='uPass')gl.uniform1i(u,value);else gl.uniform1f(u,value);return;}
  const n=value.length;if(n!==16&&n!==4&&n!==3&&n!==2)return;
  let same=old?.length===n;if(same)for(let i=0;i<n;i++)if(!Object.is(old[i],value[i])){same=false;break;}if(same)return;
  const saved=old?.length===n?old:new Float64Array(n);for(let i=0;i<n;i++)saved[i]=value[i];cache[name]=saved;
  if(n===16)gl.uniformMatrix4fv(u,false,value);else if(n===4)gl.uniform4fv(u,value);else if(n===3)gl.uniform3fv(u,value);else gl.uniform2fv(u,value);
 }
 sampler(p,name,unit,texture,textureState,activeOnly=false){let gl=this.gl;if(!(name in p.u))p.u[name]=gl.getUniformLocation(p.p,name);
  if(activeOnly&&p.u[name]===null)return;
  const target=(name==='uMaterials'||name==='uScan1119')?gl.TEXTURE_2D_ARRAY:gl.TEXTURE_2D,slot=unit*2;
  // Preserve the active unit after every request, including cached bindings.
  if(!textureState||textureState.activeUnit!==unit){gl.activeTexture(gl.TEXTURE0+unit);if(textureState)textureState.activeUnit=unit;}
  if(!textureState||textureState[slot]!==target||textureState[slot+1]!==texture){gl.bindTexture(target,texture);if(textureState){textureState[slot]=target;textureState[slot+1]=texture;}}
  const units=p.samplerUnits||(p.samplerUnits=Object.create(null));if(units[name]!==unit){gl.uniform1i(p.u[name],unit);units[name]=unit;}
 }
}
 function install(Engine){
  for(const k of Object.getOwnPropertyNames(ShadersMethods.prototype)){
   if(k!=='constructor')Engine.prototype[k]=ShadersMethods.prototype[k];
  }
 }
 Core.Shaders={
  install,shaderSources,horizonGLSL,surfaceVertex,surfaceFragment,shaderSection,primaryOpaque,megaVertexSource,
  VERT,PAVING_VERT,FRAG,MIXED_SURFACE_FRAG,MIXED_PRIMARY_FRAG,PRIMARY_ARCH_NOGLASS_FRAG,PRIMARY_ARCH_GLASS_FRAG,PRIMARY_ARCH_GROUND_FRAG,FOLIAGEVERT,FOLIAGEFRAG,SUMMER_FOLIAGE_FRAG,
  CERAMICFRAG,PRIMARY_CERAMIC_FRAG,DISTANT_CERAMIC_FRAG,STONEFRAG,MAPPEDFRAG,PRIMARY_STONE_FRAG,PRIMARY_MAPPED_FRAG,
  WATERFRAG,GROUNDFRAG,PRIMARY_GROUND_FRAG,DISTANT_DISTRICT_VERT,DISTANT_DISTRICT_FRAG,DISTANT_DISTRICT_PRIMARY_FRAG,
  GLASSFRAG,MEMBRANEFRAG,SHADOWF,DEPTH_VERT,EMPTY_FRAG,SKYV,SKYF,PARTICLEV,PARTICLEF,BLOOMV,BLOOMF,AOF,POSTF,POSTF_FAST,
  specializedMaterials,eagerSpecializedMaterials,VERT_SPECIAL_MATS,overviewFragments,fullWaterUV,distantCeramic,canSkip45,bindSurfaceSamplers
 };
})(YY);
