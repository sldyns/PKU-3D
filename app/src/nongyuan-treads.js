/* Nongyuan's upward flight. The comb plates are stationary. The fitted track
 * carries level pallets between them, with a vertical riser between neighbours. */
(function(Y){
'use strict';
const key='v37-nong37-north-stair-tread';
const pitch=s=>(s.riseEndX-s.riseStartX)/s.steps;
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
function phase(s,seconds){
 const step=pitch(s),distance=(seconds||0)*s.horizontalSpeed;
 return distance-Math.floor(distance/step)*step;
}
function level(s,centre){
 return s.low+(s.high-s.low)*clamp((centre-s.riseStartX)/(s.riseEndX-s.riseStartX),0,1);
}
function supportHeight(s,x,seconds){
 const step=pitch(s),travel=phase(s,seconds);
 const i=Math.floor((x-s.riseStartX-travel)/step+.5);
 return level(s,s.riseStartX+i*step+travel);
}
function geometry(s){
 const g=new Y.Geo.Geometry(),step=pitch(s),left=s.z-s.width/2,right=s.z+s.width/2;
 // Keep an extra pallet below the inlet. It has zero exposed area at rest
 // and opens continuously as its leading edge passes the lower comb.
 const first=Math.floor((s.boardingX-s.riseStartX)/step-.5);
 const last=Math.ceil((s.exitX-s.riseStartX)/step+.5)-1;
 for(let i=first;i<=last;i++){
  const centre=s.riseStartX+i*step,lo=clamp(centre-step/2,s.boardingX,s.exitX),hi=clamp(centre+step/2,s.boardingX,s.exitX);
  const top=level(s,centre),below=level(s,centre-step);
  // The two UV components are small exact integers. A welded corner still
  // identifies its pallet, edge and riser height after lossless indexing.
  const vertex=(x,y,z,role)=>({p:[x,y,z],uv:[i,role]});
  function face(a,b,c,d,normal){
   for(const v of [a,b,c,a,c,d])g.vertex(v.p,normal,v.uv);
  }
  face(vertex(lo,top,left,0),vertex(lo,top,right,0),vertex(hi,top,right,1),vertex(hi,top,left,1),[0,1,0]);
  face(vertex(lo,below,left,2),vertex(lo,below,right,2),vertex(lo,top,right,0),vertex(lo,top,left,0),[-1,0,0]);
 }
 return g;
}
function vertexShader(s){
 const glsl=x=>Number(x).toFixed(9);
 return `#version 300 es
precision highp float;
layout(location=0) in vec3 aPosition;layout(location=1) in vec3 aNormal;layout(location=2) in vec2 aPallet;
layout(location=3) in mat4 iMatrix;layout(location=7) in vec4 iColor;layout(location=8) in vec4 iMeta;
uniform mat4 uVP,uLightVP;uniform float uSelected,uExplode,uTreadPhase;
out vec3 vWorld,vNormal;out vec4 vColor,vShadow,vReflection;out vec2 vUV,vSurfaceUV;flat out float vId,vMat;
const float pitch=${glsl(pitch(s))};
void main(){
 float centre=${glsl(s.riseStartX)}+aPallet.x*pitch+uTreadPhase;
 float leading=centre-.5*pitch;
 float x=clamp(leading+(aPallet.y==1.?pitch:0.),${glsl(s.boardingX)},${glsl(s.exitX)});
 float sampleAt=centre-(aPallet.y==2.?pitch:0.);
 float y=mix(${glsl(s.low)},${glsl(s.high)},clamp((sampleAt-(${glsl(s.riseStartX)}))/${glsl(s.riseEndX-s.riseStartX)},0.,1.));
 vec4 w=iMatrix*vec4(x,y,aPosition.z,1.);
 if(abs(iMeta.y-uSelected)<.1&&uSelected>.5)w.y+=uExplode*iMeta.w;
 vec3 nx=iMatrix[0].xyz,ny=iMatrix[1].xyz,nz=iMatrix[2].xyz;
 vNormal=normalize(nx*aNormal.x/dot(nx,nx)+ny*aNormal.y/dot(ny,ny)+nz*aNormal.z/dot(nz,nz));
 float across=aPosition.z-(${glsl(s.z)});
 vUV=vec2(x-leading,across);
 vSurfaceUV=aNormal.y>.5?vec2(x-leading,across):vec2(across,y);
 vWorld=w.xyz;vColor=iColor;vId=iMeta.y;vMat=9.;
 vShadow=uLightVP*w;vReflection=vec4(0.);gl_Position=uVP*w;
}`;
}
function fragmentShader(source){
 // Keep the native metal, atlas, lighting, rain, shadow and picking equations.
 // Specialise a single bucket so grooves incur no cost in other materials.
 const metal=source.replace(/\bvMat\b/g,'9.').replace('flat in float 9.;','');
 const point='if(mat==9.){rough=.30;metal=.72;}';
 const finish=`
 float lineWidth=max(fwidth(vUV.y)/.009,.0001);
 float ribs=.5+.5*cos(6.2831853*vUV.y/.009)*(1.-smoothstep(.22,.95,lineWidth));
 float footprint=max(fwidth(vUV.x),.00015);
 float joint=(1.-smoothstep(.003-footprint*.5,.003+footprint*.5,vUV.x))*(1.-smoothstep(.012,.09,footprint));
 base*=mix(.75,1.045,ribs)*(1.-.48*joint);
 rough=mix(.50,.35,ribs);`;
 if(!metal.includes(point))throw Error('Missing Nongyuan tread metal finish');
 return metal.replace(point,point+finish);
}
Y.NongyuanTreads={key,geometry,phase,supportHeight,vertexShader,fragmentShader};
})(YY);
