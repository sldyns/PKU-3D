// Campus walkers and match players share a textured skin and the existing
// simulation's world-space joint targets. No dynamic triangles enter the scene cache.
(function(Y){
'use strict';
const BONES=11, MATRIX_FLOATS=BONES*12, WIDTH=BONES*3+12, STRIDE=WIDTH*4;
const localBounds=new WeakMap(), engines=new WeakMap();
const links=[['hip','knee'],['knee','foot'],['foot',null],['sh','el'],['el','hand']];
const xyz=['x','y','z'];
// Both the original and the sport cut can be rendered from this model. Include
// both sets of weighted bind positions in the reflection proof's bone boxes.
function calfWidth(x,y,z){
 const smooth=(a,b)=>{const t=Math.max(0,Math.min(1,(y-a)/(b-a)));return t*t*(3-2*t);};
 const calf=.50+.34*Math.exp(-(((y-.32)/.11)**2))+.24*smooth(.38,.58);
 const width=calf+(1-calf)*smooth(.57,.62);
 const cx=Math.sign(x)*(.115-.021*smooth(.12,.60)),cz=-.02+.025*smooth(.15,.58);
 return [cx+(x-cx)*width,y,cz+(z-cz)*width];
}
function boneBoxes(mesh){
 let boxes=localBounds.get(mesh);
 if(boxes)return boxes;
 boxes=mesh.bind.map(()=>({min:[Infinity,Infinity,Infinity],max:[-Infinity,-Infinity,-Infinity]}));
 for(let i=0;i<mesh.positions.length/3;i++){
  const pos=mesh.positions.subarray(i*3,i*3+3);
  const sport=mesh.fabric[i]===2&&pos[1]<.65?calfWidth(...pos):pos;
  for(let j=0;j<4;j++){
  if(!mesh.weights[i*4+j])continue;
  const b=boxes[mesh.joints[i*4+j]];
  for(let k=0;k<3;k++){b.min[k]=Math.min(b.min[k],pos[k],sport[k]);b.max[k]=Math.max(b.max[k],pos[k],sport[k]);}
  }
 }
 localBounds.set(mesh,boxes);return boxes;
}
// Each 3x4 row-major palette matrix maps the original model directly into world
// space. Scale along the link only; sleeves and calves keep their cross section.
function writeJoint(rows,offset,bind,a,b,person,foot,hand){
 const root=person.root,k=person.scale,fx=root.fx,fz=root.fz,from=bind.from,to=bind.to;
 let m00=1,m01=0,m02=0,m10=0,m11=1,m12=0,m20=0,m21=0,m22=1;
 if(b){
  const ax=to[0]-from[0],ay=to[1]-from[1],az=to[2]-from[2],l=Math.hypot(ax,ay,az);
  const wx=b.x-a.x,wy=b.y-a.y,wz=b.z-a.z,worldLen=Math.hypot(wx,wy,wz);
  if(worldLen>1e-7&&l>1e-7){
   const ux=ax/l,uy=ay/l,uz=az/l,vx=(fz*wx-fx*wz)/worldLen,vy=wy/worldLen,vz=(fx*wx+fz*wz)/worldLen;
   let x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx,w=1+ux*vx+uy*vy+uz*vz;
   if(w<1e-7){if(Math.abs(ux)>Math.abs(uz)){x=-uy;y=ux;z=0;}else{x=0;y=-uz;z=uy;}w=0;}
   const s=2/(x*x+y*y+z*z+w*w);
   // A sports hand target is the ball-contact palm. Include the distance
   // from the wrist toward the palm in the reach of its forearm.
   const stretch=worldLen/(k*(l+(hand||0)))-1;
   m00=1-s*(y*y+z*z)+stretch*vx*ux;m01=s*(x*y-w*z)+stretch*vx*uy;m02=s*(x*z+w*y)+stretch*vx*uz;
   m10=s*(x*y+w*z)+stretch*vy*ux;m11=1-s*(x*x+z*z)+stretch*vy*uy;m12=s*(y*z-w*x)+stretch*vy*uz;
   m20=s*(x*z-w*y)+stretch*vz*ux;m21=s*(y*z+w*x)+stretch*vz*uy;m22=1-s*(x*x+y*y)+stretch*vz*uz;
  }
 }else if(foot){
  const pitch=foot.pitch||0,c=Math.cos(pitch),s=Math.sin(pitch),h=foot.fx??fx,v=foot.fz??fz;
  const sin=fz*h-fx*v,cos=fx*h+fz*v;
  m00=cos;m01=-sin*s;m02=sin*c;m11=c;m12=s;m20=-sin;m21=-cos*s;m22=cos*c;
 }else{
  // Translate the pelvis with the gait, then lean about it. The walk and
  // sports solvers supply their own height and forward arm/torso motion.
  const dx=person.sh[1].x-person.sh[0].x,dz=person.sh[1].z-person.sh[0].z,len=Math.hypot(dx,dz);
  if(len>1e-7){
   const c=(fz*dx-fx*dz)/len,s=(fx*dx+fz*dz)/len;
   m00=c;m20=s;m02=-s;m22=c;
   m01=-s*(person.lean||0);m21=c*(person.lean||0);
  }
 }
 const i=offset;
 rows[i]=k*(fz*m00+fx*m20);rows[i+1]=k*(fz*m01+fx*m21);rows[i+2]=k*(fz*m02+fx*m22);
 rows[i+4]=k*m10;rows[i+5]=k*m11;rows[i+6]=k*m12;
 rows[i+8]=k*(-fx*m00+fz*m20);rows[i+9]=k*(-fx*m01+fz*m21);rows[i+10]=k*(-fx*m02+fz*m22);
 for(let n=0;n<3;n++){const o=i+n*4;rows[o+3]=a[xyz[n]]-rows[o]*from[0]-rows[o+1]*from[1]-rows[o+2]*from[2];}
}
function writePose(p,mesh,slot){
 const hip=slot.hip,bind=mesh.bind;
 hip.x=(p.hip[0].x+p.hip[1].x)*.5;hip.y=(p.hip[0].y+p.hip[1].y)*.5;hip.z=(p.hip[0].z+p.hip[1].z)*.5;
 writeJoint(slot.rows,0,bind[0],hip,null,p,null,0);
 for(let side=0;side<2;side++)for(let n=0;n<links.length;n++){
  const [start,end]=links[n],id=1+side*5+n;
  const foot=p.foot[side],restAnkle=bind[3+5*side].from[1];
  const lift=foot.soleLift??p.soleLift??(p.ankleHeight===undefined?0:(restAnkle-mesh.bounds.min[1]-p.ankleHeight)*p.scale);
  let a=p[start][side],b=end?p[end][side]:null;
  if(lift&&(n===1||n===2)){
   const ankle=slot.ankle;ankle.x=foot.x;ankle.y=foot.y+lift;ankle.z=foot.z;
   if(n===1)b=ankle;else a=ankle;
  }
  if(n===4&&(p.gripOffset||side===1&&p.dribbleLift)){
   const offset=(side?1:-1)*(p.gripOffset||0),wrist=slot.wrist;
   wrist.x=b.x+p.root.fz*offset;wrist.y=b.y+(side===1?p.dribbleLift||0:0);wrist.z=b.z-p.root.fx*offset;b=wrist;
  }
  writeJoint(slot.rows,id*12,bind[id],a,b,p,n===2?foot:null,
   n===4&&p.kit?(mesh.palmReach?.[side]??.052):0);
 }
 const bounds=slot.bounds;
 for(let axis=0;axis<3;axis++){
  let min=Infinity,max=-Infinity;
  for(let id=0;id<BONES;id++){
   const local=slot.local[id];if(local.max[0]<local.min[0])continue;
   const o=id*12+axis*4;let lo=slot.rows[o+3],hi=lo;
   for(let n=0;n<3;n++){const a=local.min[n]*slot.rows[o+n],b=local.max[n]*slot.rows[o+n];lo+=Math.min(a,b);hi+=Math.max(a,b);}
   min=Math.min(min,lo);max=Math.max(max,hi);
  }
  bounds[axis]=(min+max)*.5;bounds[axis+3]=(max-min)*.5+.003;
 }
 return slot;
}
const vertex=(shadow)=>`#version 300 es
precision highp float;
layout(location=0) in vec3 aPos;layout(location=1) in vec3 aNormal;
layout(location=2) in vec2 aUV;layout(location=3) in vec4 aJoints;
layout(location=4) in vec4 aWeights;layout(location=5) in float aFabric;
layout(location=6) in vec4 aColor;
uniform highp sampler2D uBones;uniform mat4 uVP;uniform float uStart;
out vec2 vUV;out vec4 vColor;flat out int vActor;
${shadow?`uniform vec3 uSun;uniform mat4 uInvVP;uniform mat4 uLightVP;out vec2 vXZ;out vec4 vShadow;flat out vec3 vPlane;`:
`uniform mat4 uLightVP;out vec3 vWorld,vNormal,vRest;out vec4 vShadow;flat out int vFabric;`}
mat3x4 joint(int id,int row){ivec2 a=ivec2(id*3,row);
 return mat3x4(texelFetch(uBones,a,0),texelFetchOffset(uBones,a,0,ivec2(1,0)),texelFetchOffset(uBones,a,0,ivec2(2,0)));}
void main(){int actor=int(uStart)+gl_InstanceID;vActor=actor;
 mat3x4 m=joint(int(aJoints.x),actor)*aWeights.x;
 if(aWeights.y>0.)m+=joint(int(aJoints.y),actor)*aWeights.y;
 if(aWeights.z>0.)m+=joint(int(aJoints.z),actor)*aWeights.z;
 if(aWeights.w>0.)m+=joint(int(aJoints.w),actor)*aWeights.w;
 vec3 bind=aPos;
 if(aFabric==2.&&aPos.y<.65&&(int(texelFetch(uBones,ivec2(34,actor),0).w)&1)!=0){
  float h=aPos.y,calf=.50+.34*exp(-((h-.32)/.11)*((h-.32)/.11))+.24*smoothstep(.38,.58,h);
  vec2 c=vec2(sign(aPos.x)*mix(.115,.094,smoothstep(.12,.60,h)),mix(-.02,.005,smoothstep(.15,.58,h)));
  bind.xz=c+(aPos.xz-c)*mix(calf,1.,smoothstep(.57,.62,h));
 }
 vec3 w=vec4(bind,1.)*m;vUV=aUV;vColor=aColor;
 ${shadow?`vec3 plane=texelFetch(uBones,ivec2(40,actor),0).xyz;
 float h=max(0.,w.y-dot(plane.xy,w.xz)-plane.z);
 vXZ=w.xz-uSun.xz*h/max(.12,uSun.y-dot(plane.xy,uSun.xz));
 vec4 clipPlane=vec4(plane.x,-1.,plane.y,plane.z+.007)*uInvVP;
 vPlane=-clipPlane.xyw/clipPlane.z;w=vec3(vXZ.x,dot(plane.xy,vXZ)+plane.z+.007,vXZ.y);vShadow=uLightVP*vec4(w,1.);`:
 `mat3 rows=mat3(m[0].xyz,m[1].xyz,m[2].xyz);
 // Inverse transpose up to a common determinant, including link length fitting.
 vNormal=normalize(vec3(dot(cross(rows[1],rows[2]),aNormal),dot(cross(rows[2],rows[0]),aNormal),dot(cross(rows[0],rows[1]),aNormal)));
 vWorld=w;vRest=aPos;vShadow=uLightVP*vec4(w,1.);vFabric=int(aFabric);`}
 gl_Position=uVP*vec4(w,1.);
}`;
const header=`#version 300 es
precision highp float;precision highp int;
uniform highp sampler2D uBones;uniform sampler2D uActorAtlas;uniform float uTextured;
in vec2 vUV;in vec4 vColor;flat in int vActor;out vec4 frag;
vec4 paint(){return uTextured>.5?texture(uActorAtlas,vUV):vColor;}
vec4 attr(int n){return texelFetch(uBones,ivec2(n,vActor),0);}`;
const shadowFrag=header+`
in vec2 vXZ;in vec4 vShadow;flat in vec3 vPlane;uniform highp sampler2DShadow uShadowMap;uniform float uOpacity,uHDR;uniform vec2 uResolution;
void main(){
 if(paint().a<.43)discard;vec3 q=vec3(vXZ,1.);
 if(min(min(dot(q,attr(41).xyz),dot(q,attr(42).xyz)),min(dot(q,attr(43).xyz),dot(q,attr(44).xyz)))<.015)discard;
 vec2 ndc=gl_FragCoord.xy/uResolution*2.-1.;gl_FragDepth=dot(vPlane,vec3(ndc,1.))*.5+.5;
 vec3 sp=vShadow.xyz/vShadow.w*.5+.5;
 float lit=(sp.x>=0.&&sp.x<=1.&&sp.y>=0.&&sp.y<=1.&&sp.z<=1.)?texture(uShadowMap,vec3(sp.xy,sp.z-.00045)):1.;
 vec3 c=vec3(.035,.045,.039);
 if(uHDR>.5){vec3 y=pow(c,vec3(2.2)),a=2.51-2.43*y,b=.03-.59*y;c=(-b+sqrt(b*b+.56*y*a))/(2.*a*1.10);}
 frag=vec4(c,uOpacity*mix(.18,1.,lit));
}`;
function bodyFrag(lighting){return header+`
in vec3 vWorld,vNormal,vRest;in vec4 vShadow;flat in int vFabric;
uniform highp sampler2DShadow uShadowMap;uniform highp sampler2D uCampusShelter;uniform float uHasShelter;uniform vec3 uEye,uSun,uSolarDirection,uFogSky,uHorizonGlow,uAmbientSky,uAmbientGround,uSunColor;
uniform float uDaylightShape,uFog,uWeather,uWaterLevel,uHDR,uIsolate;uniform int uPass;
const float vMat=47.,vId=0.;
`+lighting+`
float digit(int n,vec2 p){
 const int codes[10]=int[10](119,36,93,109,46,107,123,37,127,111);
 float d=1.;for(int i=0;i<7;i++){if((codes[n]&(1<<i))==0)continue;
 vec2 c=i==0?vec2(0,.84):i==1?vec2(-.48,.43):i==2?vec2(.48,.43):i==3?vec2(0):i==4?vec2(-.48,-.43):i==5?vec2(.48,-.43):vec2(0,-.84);
 vec2 size=i==0||i==3||i==6?vec2(.43,.075):vec2(.075,.35);
 vec2 edge=abs(p-c)-size;d=min(d,max(edge.x,edge.y));}
 return 1.-smoothstep(-.015,max(.02,fwidth(p.y)*.55),d);
}
void main(){
 vec4 texel=paint();if(texel.a<.43||(uPass==3&&vWorld.y<uWaterLevel-.025))discard;
 vec3 base=texel.rgb;vec4 shirt=attr(33),lower=attr(34);
 int flags=int(lower.w);bool sport=(flags&1)!=0;
 float h=vRest.y;
 float weave=clamp(dot(base,vec3(.21,.72,.07))*1.8+.45,.5,1.45);
 bool shirtArea=vFabric==1||(vFabric==4&&h>1.02);
 // The player model uses the GTA jacket panels, zipper and ankle trim in
 // bind coordinates, so the original markings follow the deforming cloth.
 if(vFabric==6){
  float x=abs(vRest.x),edge=1.447-.40*x,aa=max(.0012,fwidth(h));
  float panel=smoothstep(edge-aa,edge+aa,h),sleeve=smoothstep(.16,.225,x);
  base*=mix(vec3(1.),vec3(.19,.31,.33),max(panel,sleeve));
  float piping=1.-smoothstep(.0015,.0015+aa,abs(h-edge+.006));
  base=mix(base,vec3(.68,.48,.26),piping*(1.-sleeve)*.8);
  if(vRest.z>.018&&x<.015){float zip=1.-smoothstep(.0018,.004+fwidth(vRest.x),x);base=mix(base,vec3(.055,.077,.079),zip);}
  if(h<1.027&&x<.19)base*=vec3(.72,.77,.75);
 }
 if(vFabric==7)base*=mix(vec3(1.),vec3(.66,.72,.73),1.-smoothstep(.09,.12,h));
 if(vFabric==8&&h<.026)base=mix(base,vec3(.54,.55,.48),.72);
 if((flags&16)==0){
 if(vFabric==1)base=shirt.rgb*weave;
 if(vFabric==2)base=lower.rgb*weave;
 if(sport&&vFabric==3)base=mix(attr(35).rgb*weave,base,1.-smoothstep(.021,.048,h));
 if(vFabric==4)base*=mix(vec3(1.),mix(lower.rgb,shirt.rgb,smoothstep(.98,1.10,h)),smoothstep(.52,.61,h));
 if(vFabric==5)base=attr(36).rgb*weave;
 }
 if(sport){
  if(vFabric==2&&h<.58||vFabric==4&&h>.12&&h<.53){
   base=h<.29?attr(37).rgb*weave:attr(38).rgb*weave;
   if((flags&4)!=0&&h>.40&&h<.51)base=vec3(.16,.18,.19)*weave;
  }
  if((flags&2)!=0&&vFabric==1&&abs(vRest.x)>.19)base=attr(38).rgb*weave;
  if((flags&8)!=0&&vFabric==0&&abs(vRest.x)>.61)base=attr(35).rgb*weave;
  if(shirtArea&&shirt.w>=1.&&vRest.z<-.04){
   int n=int(shirt.w);vec2 p=vec2(-vRest.x/.05,(h-1.32)/.085);
   float mark=n<10?digit(n,p):max(digit(n/10,p+vec2(.66,0)),digit(n%10,p-vec2(.66,0)));
   base=mix(base,attr(39).rgb,mark);
  }
 }
 if(uWeather>.5&&uWeather<1.5)base*=.873;
 vec3 n=dot(vNormal,vNormal)>1e-12?normalize(vNormal):vec3(0.,1.,0.),eyeVec=uEye-vWorld,V=dot(eyeVec,eyeVec)>1e-12?normalize(eyeVec):vec3(0.,1.,0.);
 float ndl=max(0.,dot(n,uSun)),sh=shadow(n,ndl),hem=clamp(n.y*.5+.5,0.,1.);
 vec3 amb=mix(uAmbientGround,uAmbientSky,hem);
 vec3 directional=uAmbientSky*(.72*hem+.28*max(n.y,0.))+uAmbientGround*(.70*(1.-hem)+.30*max(-n.y,0.));
 float ao=mix(.78,1.,smoothstep(0.,6.,vWorld.y)),skyOcc=1.;
 if(uHasShelter>.5&&uIsolate<.5&&vWorld.y<96.){
  vec2 suv=(vWorld.xz+vec2(768.,896.))/vec2(2048.,2560.);
  if(all(greaterThanEqual(suv,vec2(0.)))&&all(lessThanEqual(suv,vec2(1.)))){
   vec4 sf=textureLod(uCampusShelter,suv,0.);
   float localY=vWorld.y-(1.-sf.a)*31.875;
   ao=mix(.78,1.,smoothstep(0.,5.5,max(0.,localY)));
   skyOcc=mix(.38,1.,mix(sf.r,sf.g,smoothstep(0.,12.,localY)));
  }
 }
 float rim=pow(clamp(1.-dot(n,V),0.,1.),3.5)*.11;
 vec3 col=base*(mix(amb,directional,uDaylightShape)*ao*skyOcc+(.96/3.14159265)*uSunColor*ndl*sh)+base*uAmbientSky*rim*skyOcc;
 vec3 sunBounce=uSunColor*vec3(.11,.095,.072)*max(0.,.45-.55*n.y)*(.35+.65*max(0.,dot(n,-uSun)))*smoothstep(.02,.30,uSun.y);
 col+=base*sunBounce*ao;
 float fog=min(.96,1.-exp(-pow(length(eyeVec)*uFog,1.55)));col=mix(col,horizonLight(-V),fog);
 if(any(isnan(col))||any(isinf(col)))col=vec3(0.);col=max(col,vec3(0.));
 if(uHDR<.5)col=pow(aces(col*1.10),vec3(1./2.2));frag=vec4(col,1.);
}`;}
function setFiltering(g,filter){
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,filter);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MAG_FILTER,filter);
 g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_S,g.CLAMP_TO_EDGE);g.texParameteri(g.TEXTURE_2D,g.TEXTURE_WRAP_T,g.CLAMP_TO_EDGE);
}
function deleteModel(g,model){
 for(const vao of model.vaos)g.deleteVertexArray(vao);
 for(const buffer of model.buffers)g.deleteBuffer(buffer);
 if(model.texture)g.deleteTexture(model.texture);
}
// A 16-bit linear lookup preserves all 256 source colour levels. Conversion
// occurs once at upload rather than running a power function on every skin vertex.
const linear16=Uint16Array.from({length:256},(_,byte)=>{
 const s=byte/255;return Math.round(65535*(s<=.04045?s/12.92:((s+.055)/1.055)**2.4));
});
function uploadModel(e,name){
 const g=e.gl,m=Y.CampusActorMeshes.get(name),model={name,mesh:m,vaos:[],buffers:[],texture:null,loading:false};
 function buffer(target,array){
  const b=g.createBuffer();if(!b)throw Error('Unable to allocate campus actor mesh');
  model.buffers.push(b);g.bindBuffer(target,b);g.bufferData(target,array,g.STATIC_DRAW);return b;
 }
 try{
  const colors=Uint16Array.from(m.colors,(v,i)=>i%4===3?v*257:linear16[v]);
  const attrs=[[m.positions,3,g.FLOAT,false],[m.normals,3,g.FLOAT,false],[m.uv,2,g.FLOAT,false],
   [m.joints,4,g.UNSIGNED_BYTE,false],[m.weights,4,g.UNSIGNED_BYTE,true],[m.fabric,1,g.UNSIGNED_BYTE,false],[colors,4,g.UNSIGNED_SHORT,true]];
  const streams=attrs.map(([a])=>buffer(g.ARRAY_BUFFER,a));
  for(const indices of m.indices){
   const vao=g.createVertexArray();if(!vao)throw Error('Unable to allocate actor vertex array');
   model.vaos.push(vao);g.bindVertexArray(vao);
   for(let i=0;i<attrs.length;i++){
    const [,size,type,normalized]=attrs[i];g.bindBuffer(g.ARRAY_BUFFER,streams[i]);
    g.enableVertexAttribArray(i);g.vertexAttribPointer(i,size,type,normalized,0,0);
   }
   buffer(g.ELEMENT_ARRAY_BUFFER,indices);
  }
  return model;
 }catch(error){deleteModel(g,model);throw error;}
 finally{g.bindVertexArray(null);}
}
function requestAtlas(shared,model,e){
 if(model.loading||model.retryAfter&&performance.now()<model.retryAfter)return;model.loading=true;
 // An atlas can span 4096² pixels. Finish upload and drop its decoded CPU
 // canvas before decoding another character. Context recovery reloads on demand.
 shared.job=shared.job.then(async()=>{
  if(!shared.refs||e.disposed)return;
  for(let w=0;w<600&&(e.sceneStreaming46||e.state?.interacting)&&!e.disposed;w++)await new Promise(r=>setTimeout(r,100));
  if(!shared.refs||e.disposed)return;
  let image=await Y.CampusActorMeshes.loadAtlas(model.name);
  if(typeof image==='string'){
   const img=new Image();img.src=image;await img.decode();image=img;
  }
  for(let w=0;w<60&&(e.sceneStreaming46||e.state?.interacting)&&!e.disposed;w++)await new Promise(r=>setTimeout(r,100));
  if(!shared.refs||e.disposed||e.gl.isContextLost())return;
  const g=e.gl,active=g.getParameter(g.ACTIVE_TEXTURE);g.activeTexture(g.TEXTURE1);
  const old=g.getParameter(g.TEXTURE_BINDING_2D);
  try{
   model.texture=g.createTexture();if(!model.texture)throw Error('Unable to allocate actor atlas');
   g.bindTexture(g.TEXTURE_2D,model.texture);
   g.texImage2D(g.TEXTURE_2D,0,g.SRGB8_ALPHA8,g.RGBA,g.UNSIGNED_BYTE,image);
   g.generateMipmap(g.TEXTURE_2D);setFiltering(g,g.LINEAR);
   g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR_MIPMAP_LINEAR);e.applyTextureAnisotropy?.(g.TEXTURE_2D);
  }catch(error){if(model.texture)g.deleteTexture(model.texture);model.texture=null;throw error;}
  finally{g.bindTexture(g.TEXTURE_2D,old);g.activeTexture(active);}
  e.actorAppearanceVersion=(e.actorAppearanceVersion||0)+1;e.lastReflection=-1;
 }).catch(()=>{model.loading=false;model.retryAfter=performance.now()+30000;});
}
function writeRow(d,index,p,slot){
 let offset=index*STRIDE;d.set(slot.rows,offset);offset+=MATRIX_FLOATS;
 const c=p.colors,kit=p.kit;
 const paint=(value,w,display=false)=>{
  for(let i=0;i<3;i++)d[offset++]=display?value[i]**2.2:value[i];
  d[offset++]=w;
 };
 // The shared GTA wardrobe already stores linear factors. The existing Wusi
 // simulation supplies sRGB kit colours from the campus colour picker.
 paint(kit?.shirt||c[0],p.number||0,!!kit);paint(kit?.shorts||c[1],kit?1+(p.tank?2:0)+(p.pads?4:0)+(p.gloves?8:0):p.model==='student'?16:0,!!kit);
 paint(kit?.shoe||c[2],0,true);paint(c?.[3]||kit.shorts,0,true);paint(kit?.socks||c[2],0,true);
 paint(p.skin||c[4],0,true);paint(kit?.num||c[2],0,true);
 d[offset++]=p.gx||0;d[offset++]=p.gz||0;d[offset++]=p.plane??p.root.y;d[offset++]=0;
 for(const plane of p.clip)paint(plane,0);
}
function visible(bounds,frustum,reach){
 for(const plane of frustum){
  const dist=plane[0]*bounds[0]+plane[1]*bounds[1]+plane[2]*bounds[2]+plane[3];
  if(dist+Math.abs(plane[0])*bounds[3]+Math.abs(plane[1])*bounds[4]+Math.abs(plane[2])*bounds[5]+reach<0)return false;
 }
 return true;
}
class ActorRenderer {
 constructor(engine){
  this.e=engine;this.poses=new WeakMap();this.passes=[];this.disposed=false;
  let shared=engines.get(engine);if(!shared){shared={refs:0,models:new Map(),job:Promise.resolve()};engines.set(engine,shared);}
  this.shared=shared;shared.refs++;
 }
 get appearanceVersion(){return this.e.actorAppearanceVersion||0;}
 pose(p,version){
  let slot=this.poses.get(p);
  if(!slot||slot.model!==p.model){
   const mesh=Y.CampusActorMeshes.get(p.model);
   slot={model:p.model,mesh,local:boneBoxes(mesh),rows:new Float32Array(MATRIX_FLOATS),bounds:new Float64Array(6),hip:{},ankle:{},wrist:{},version:null};
   this.poses.set(p,slot);
  }
  if(slot.version!==version){writePose(p,slot.mesh,slot);slot.version=version;}
  return slot;
 }
 tier(p,vp,height){
  const q=p.root,w=Math.max(.01,vp[3]*q.x+vp[7]*(q.y+.9*p.scale)+vp[11]*q.z+vp[15]);
  const pixels=.9*p.scale*height*Math.hypot(vp[1],vp[5],vp[9])/w;
  return pixels>98?0:pixels>29?1:2;
 }
 palette(pass,capacity){
  const g=this.e.gl;
  let buf=this.passes[pass];
  if(!buf||buf.capacity<capacity){
   if(buf?.texture)g.deleteTexture(buf.texture);
   const rows=Math.max(8,2**Math.ceil(Math.log2(capacity)));
   const texture=g.createTexture();if(!texture)throw Error('Unable to allocate actor pose texture');
   g.activeTexture(g.TEXTURE2);g.bindTexture(g.TEXTURE_2D,texture);
   g.texStorage2D(g.TEXTURE_2D,1,g.RGBA32F,WIDTH,rows);setFiltering(g,g.NEAREST);
   buf=this.passes[pass]={capacity:rows,texture,data:new Float32Array(STRIDE*rows),order:[],groups:new Map(),version:null};
  }
  return buf;
 }
 draw(vp,eye,pass,actors,mask,version){
  const stats={calls:0,shadowCalls:0,triangles:0,instances:0,uploads:0,uploadedBytes:0};
  if(this.disposed||!mask||!actors.length)return stats;
  const e=this.e,g=e.gl,shadow=pass===0&&e.day>.01;
  const height=pass===3?(e.probeRasterTarget||e.reflectTarget).h:e.canvas.height;
  const frustum=Y.M.frustum(vp),buf=this.palette(pass,actors.length);
  for(const group of buf.groups.values())group.people.length=0;
  for(const p of actors){
   if(!(mask&(1<<p.ri)))continue;
   const slot=this.pose(p,version),bounds=slot.bounds;
   const gradeSun=e.sun[1]-(p.gx||0)*e.sun[0]-(p.gz||0)*e.sun[2];
   const maxHeight=bounds[1]+bounds[4]-(p.plane??p.root.y)-(p.gx||0)*bounds[0]-(p.gz||0)*bounds[2]+Math.abs(p.gx||0)*bounds[3]+Math.abs(p.gz||0)*bounds[5];
   const reach=shadow?Math.max(0,maxHeight)*(1+Math.hypot(e.sun[0],e.sun[2])/Math.max(.12,gradeSun)):0;
   if(!visible(bounds,frustum,reach)||pass===3&&e.reflectedActorVisible&&!e.reflectedActorVisible(vp,bounds))continue;
   const tier=this.tier(p,vp,height),key=p.model+'-'+tier+'-'+(p.pack?1:0);
   let group=buf.groups.get(key);
   if(!group){group={name:p.model,tier,pack:!!p.pack,people:[],offset:0};buf.groups.set(key,group);}
   group.people.push(p);
  }
  let count=0,changed=buf.version!==version;
  for(const group of buf.groups.values()){
   group.offset=count;
   for(const p of group.people){if(buf.order[count]!==p)changed=true;buf.order[count++]=p;}
  }
  if(!count)return stats;
  if(count!==buf.order.length)changed=true;buf.order.length=count;
  if(changed){
   for(let i=0;i<count;i++)writeRow(buf.data,i,buf.order[i],this.poses.get(buf.order[i]));
   g.activeTexture(g.TEXTURE2);g.bindTexture(g.TEXTURE_2D,buf.texture);
   g.texSubImage2D(g.TEXTURE_2D,0,0,0,WIDTH,count,g.RGBA,g.FLOAT,buf.data,0);
   buf.version=version;stats.uploads=1;stats.uploadedBytes=STRIDE*count*4;
  }
  if(!e.actorBody||!e.actorShadow)e.compileCampusActors();
  for(const group of buf.groups.values())if(group.people.length){
   let model=this.shared.models.get(group.name);
   if(!model){model=uploadModel(e,group.name);this.shared.models.set(group.name,model);}
   if(group.tier<2)requestAtlas(this.shared,model,e);
   group.model=model;
  }
  const render=(program,projected)=>{
   e.stateUniforms(program,vp,eye,pass);
   e.sampler(program,'uBones',2,buf.texture);
   e.sampler(program,'uShadowMap',0,e.shadowTarget.tex);
   if(projected){
    e.uniform(program,'uInvVP',e.inverseVP?e.inverseVP(vp):Y.M.inverse(vp));e.uniform(program,'uResolution',[e.canvas.width,e.canvas.height]);
    e.uniform(program,'uOpacity',.23*e.day*([1,2].includes(e.state.weather)?.40:1));
    e.uniform(program,'uLightVP',e.lightVP||Y.M.identity());
   }else{
    e.uniform(program,'uHasShelter',e.campusShelter?1:0);
    if(e.campusShelter)e.sampler(program,'uCampusShelter',10,e.campusShelter);
   }
   for(const group of buf.groups.values()){
    const num=group.people.length;if(!num)continue;
    const {tier,model,pack}=group;
    const indices=model.mesh.indices[tier],n=pack?indices.length:model.mesh.packStart[tier];
    const tex=tier<2&&model.texture;
    e.uniform(program,'uTextured',tex?1:0);e.uniform(program,'uStart',group.offset);
    e.sampler(program,'uActorAtlas',1,tex||e.dummy);g.bindVertexArray(model.vaos[tier]);
    g.drawElementsInstanced(g.TRIANGLES,n,g.UNSIGNED_SHORT,0,num);
    if(projected)stats.shadowCalls++;else{stats.calls++;stats.instances+=num;stats.triangles+=num*n/3;}
   }
  };
  try{
   if(shadow){
    g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);g.depthFunc(g.LESS);g.depthMask(true);
    try{render(e.actorShadow,true);}finally{g.disable(g.BLEND);g.depthFunc(g.LEQUAL);}
   }
   render(e.actorBody,false);
  }finally{g.bindVertexArray(null);g.activeTexture(g.TEXTURE0);}
  return stats;
 }
 dispose(){
  if(this.disposed)return;this.disposed=true;
  for(const buf of this.passes)if(buf)this.e.gl.deleteTexture(buf.texture);
  this.passes.length=0;
  if(!--this.shared.refs){
   for(const model of this.shared.models.values())deleteModel(this.e.gl,model);
   this.shared.models.clear();engines.delete(this.e);
  }
 }
}
Y.CampusActorRenderer={create:e=>new ActorRenderer(e),compile(e,lighting){
 if(!e.actorBody)e.actorBody=e.program(vertex(false),bodyFrag(lighting));
 if(!e.actorShadow)e.actorShadow=e.program(vertex(true),shadowFrag);
}};
})(window.YY);
