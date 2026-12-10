/* Original fictional campus walkers. All routes are bounded portions of mapped,
   rendered footways; metre dimensions and the complete swept corridor are audited.
   This layer owns its small buffers. It never invalidates the static scene cache. */
(function(Y){'use strict';
const M=Y.M,TAU=Math.PI*2,STRIDE=1.12;
const ROUTES=[{"id":"lake-south","source":"way/240825571","segment":25,"a":[-86.03614278336762,-69.9285848778657],"b":[-116.07185721663238,-84.1654151221343],"width":2,"length":33.239005353962526,"y":0.12,"radius":0.38,"count":2,"speed":1.02,"label":"未名湖南步道西段","ribbonQuad":[[-121.06431366048042,-85.42664407681798],[-120.11568633951958,-87.18735592318203],[-81.17145273029517,-68.72503251002306],[-81.86454726970483,-66.84896748997696]]},{"id":"lake-east","source":"way/595764186","segment":2,"a":[144.73871834054881,-183.85802372356048],"b":[158.2742816594512,-130.54697627643952],"width":2,"length":55.0025386165875,"y":0.12,"radius":0.38,"count":2,"speed":1.08,"label":"未名湖东侧步道","ribbonQuad":[[141.8011374883779,-191.36440065918248],[143.73886251162213,-191.8595993408175],[161.21224703455493,-123.0390897925686],[159.27375296544506,-122.54691020743141]]},{"id":"campus-south","source":"way/595764185","segment":0,"a":[13.421847954729273,-8.636714401915183],"b":[91.88115204527072,-9.195285598084816],"width":2,"length":78.46129236861476,"y":0.12,"radius":0.38,"count":3,"speed":1.12,"label":"湖区南侧校园步道","ribbonQuad":[[7.414880933014135,-9.593974659121544],[97.87391791286461,-10.237974921706442],[97.88808208713539,-8.238025078293557],[7.429119066985864,-7.594025340878454]]}];
const PALETTES=[['#768b81','#344956','#e4dfcc','#343c37','#ba8866'],['#a16851','#293942','#eee9dc','#7b563c','#dcac8b'],['#36536b','#b5aa93','#f1f0e7','#a37e56','#c99879'],['#bcb19a','#39424c','#d9ddd5','#3a554c','#b98364'],['#59727f','#4a4541','#e5e2d9','#9f6345','#d1a180'],['#866b78','#334954','#eeeadf','#4c5544','#bc8769'],['#d0b270','#4b5651','#deddd2','#516578','#daa785']];
// PKU-GTA game/crowd.js wardrobe in shader-linear RGB, indexed by the
// same persistent route-person id. Footwear uses its original texture.
const WARDROBE=[
 [[.62,.76,.85],[.20,.24,.28]],[[.50,.18,.10],[.09,.12,.16]],
 [[.26,.43,.32],[.37,.31,.22]],[[.77,.65,.47],[.08,.16,.23]],
 [[.42,.55,.69],[.18,.19,.23]],[[.40,.17,.24],[.22,.25,.22]],[[.65,.52,.32],[.10,.16,.22]]
];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)},mod=(x,n)=>(x%n+n)%n;
function floorAt(r,x,z){return r.floor?r.floor(x,z):r.y;}
function routeFrame(r){let dx=r.b[0]-r.a[0],dz=r.b[1]-r.a[1],l=Math.hypot(dx,dz);const clip=r.ribbonQuad.map((a,i)=>{const b=r.ribbonQuad[(i+1)%4],x=b[0]-a[0],z=b[1]-a[1],n=Math.hypot(x,z);return[-z/n,x/n,(z*a[0]-x*a[1])/n];});const floor=(x,z)=>r.y+(Y.CampusTerrain?.height(x,z)||0);return{...r,clip,floor,bound:[(r.a[0]+r.b[0])/2,floor((r.a[0]+r.b[0])/2,(r.a[1]+r.b[1])/2)+.9,(r.a[1]+r.b[1])/2],boundRadius:l/2+10,ux:dx/l,uz:dz/l,length:l,perimeter:2*l+TAU*r.radius};}
// Arc length gives a tangent-continuous racetrack wholly inside one original
// ribbon segment. Its semicircular ends turn inside the paving, never join roads.
function sample(r,d,out){d=mod(d,r.perimeter);const l=r.length,h=Math.PI*r.radius;let x,z,fx,fz,turn=0;
 if(d<l){x=d;z=r.radius;fx=1;fz=0;turn=Math.min(d,l-d);}
 else if(d<l+h){let a=(d-l)/r.radius;x=l+r.radius*Math.sin(a);z=r.radius*Math.cos(a);fx=Math.cos(a);fz=-Math.sin(a);}
 else if(d<2*l+h){x=2*l+h-d;z=-r.radius;fx=-1;fz=0;turn=Math.min(x,l-x);}
 else{let a=(d-2*l-h)/r.radius;x=-r.radius*Math.sin(a);z=-r.radius*Math.cos(a);fx=-Math.cos(a);fz=Math.sin(a);}
 out.x=r.a[0]+r.ux*x-r.uz*z;out.z=r.a[1]+r.uz*x+r.ux*z;out.fx=r.ux*fx-r.uz*fz;out.fz=r.uz*fx+r.ux*fz;out.y=floorAt(r,out.x,out.z);out.turn=turn;return out;
}
// Metres in each Rocketbox bind pose. Shoe bounds include the outsole.
const WALK_RIGS={
 visitor:{hip:.895,hipWidth:.088,thigh:.399,shin:.397,ankle:.103,heel:-.075,toe:.211,shoulder:.210,shoulderY:1.428,shoulderZ:-.025,arm:.286,forearm:.269},
 classmate:{hip:.923,hipWidth:.088,thigh:.426,shin:.400,ankle:.105,heel:-.060,toe:.189,shoulder:.172,shoulderY:1.380,shoulderZ:-.061,arm:.253,forearm:.221}
};
function makePerson(id,ri,scale,offset,colors){
 const pair=()=>[{},{}],model=id===7?'student':id%2?'classmate':'visitor';
 const p={id,ri,scale,offset,colors,model,pack:model==='student',root:{},hip:pair(),knee:pair(),foot:pair(),sh:pair(),el:pair(),hand:pair(),tmp:{}};
 if(id<7){colors[0]=WARDROBE[id][0];colors[1]=WARDROBE[id][1];}
 p.feet=p.foot; // Existing inspection and contact probes.
 return p;
}
function anchor(r,d,side,out,tmp){
 sample(r,d,tmp);out.x=tmp.x+tmp.fz*side;out.z=tmp.z-tmp.fx*side;
 out.y=floorAt(r,out.x,out.z);out.fx=tmp.fx;out.fz=tmp.fz;return out;
}
function gaitFoot(r,d,phase,side,out,tmp,stride=STRIDE,run=0){
 const stance=.60-.32*run,q=d/stride+phase,u=mod(q,1),touch=(Math.floor(q)-phase)*stride;
 const swing=clamp((u-stance)/(1-stance),0,1);
 // On a hairpin the moving shoe follows the arc and keeps a unit tangent.
 anchor(r,touch+stride*(stance*.5+smooth(swing)),side,out,tmp);
 out.phase=u;out.stance=u<stance;out.lift=(.095+.20*run)*Math.sin(Math.PI*swing)**2;
 const support=u/stance;
 // Positive pitch raises the toe. Roll off the forefoot before lifting it.
 if(support<.2)out.roll=.16*(1-smooth(support/.20));
 else if(support<.70)out.roll=0;
 else if(u<stance)out.roll=-.32*smooth((support-.70)/.30);
 else out.roll=-.32+.48*smooth(swing);
 return out;
}
// External route consumers use the original scratch arguments and expect the
// nominal ankle height. Native actors fit their own outsole after this sample.
function foot(r,d,phase,side,out,a,b,tmp){
 gaitFoot(r,d,phase,side,out,tmp);out.y+=.093+out.lift;return out;
}
// Reduce each original outsole to its supporting vertices for the range of
// ground slopes and foot pitches. Both meshes bind every outsole vertex rigidly
// to the foot, so contact can be predicted without sampling a GPU buffer.
const soleHulls=new WeakMap();
function soleHull(mesh){
 let hull=soleHulls.get(mesh);if(hull)return hull;
 const soles=[[],[]];
 for(let i=0;i<mesh.positions.length;i+=3){
  const x=mesh.positions[i],y=mesh.positions[i+1],z=mesh.positions[i+2];
  if(y>.20)continue;
  const side=x<0?0:1,bone=3+5*side,ankle=mesh.bind[bone].from,j=i/3*4;
  if(mesh.joints[j]!==bone||mesh.weights[j]!==255)continue;
  soles[side].push([x-ankle[0],y-ankle[1],z-ankle[2]]);
 }
 hull=soles.map(points=>{
  const outline=new Set();
  for(const forward of [-5,-3,-2,-1,-.6,-.45,-.3,-.15,0,.15,.3,.45,.6,1,2,3,5])for(let across=-4;across<=4;across++){
   let best=null,lowest=Infinity;
   for(const v of points){
    const h=v[1]-v[2]*forward-v[0]*across*.07;
    if(h<lowest){best=v;lowest=h;}
   }
   if(best)outline.add(best);
  }
  return [...outline];
 });
 soleHulls.set(mesh,hull);return hull;
}
function placeShoe(p,f,r,rig,outline){
 const k=p.scale,fx=f.fx,fz=f.fz,x=f.x,z=f.z;
 const heel=rig.heel*k,toe=rig.toe*k,ankle=rig.ankle*k;
 const rear=floorAt(r,x+fx*heel,z+fz*heel),front=floorAt(r,x+fx*toe,z+fz*toe);
 // A riser is a discrete step, not a ramp for the ankle. Plant on the
 // tread under the ankle when the two sole samples straddle a step edge.
 const continuous=Math.abs(front-rear)<.08;
 const tilt=continuous?Math.atan2(front-rear,toe-heel):0;
 const pivot=f.roll>=0?heel:toe;
 f.pitch=tilt+f.roll;
 const c=Math.cos(f.pitch),s=Math.sin(f.pitch);
 const shift=pivot*(1-c)-ankle*s;
 f.x=x+fx*shift;f.z=z+fz*shift;
 if(outline?.length){
  const rise=continuous?(front-rear)/(toe-heel):0;
  const cross=continuous?clamp(p.gx*fz-p.gz*fx,-.20,.20):0;
  let clearance=-Infinity;
  for(const v of outline){
   const y=c*v[1]+s*v[2],z=c*v[2]-s*v[1];
   clearance=Math.max(clearance,cross*v[0]+rise*z-y);
  }
  f.y+=rise*shift+(clearance+f.lift)*k;
 }else f.y=(continuous?(pivot===heel?rear:front):f.y)+ankle*c-pivot*s+f.lift*k;
}
function knee(h,f,forward,out,u1=.445,u2=.430){
 const dx=f.x-h.x,dy=f.y-h.y,dz=f.z-h.z,L=Math.max(.0001,Math.hypot(dx,dy,dz));
 const a=clamp((u1*u1-u2*u2+L*L)/(2*L),0,u1),height=Math.sqrt(Math.max(0,u1*u1-a*a));
 const dot=(forward.fx*dx+forward.fz*dz)/(L*L),bx=forward.fx-dx*dot,by=-dy*dot,bz=forward.fz-dz*dot,bl=Math.hypot(bx,by,bz)||1;
 out.x=h.x+dx/L*a+bx/bl*height;out.y=h.y+dy/L*a+by/bl*height;out.z=h.z+dz/L*a+bz/bl*height;return out;
}
// Each source frame contains the local world-space positions of six joints,
// plus the shoe pitch, yaw and sole clearance, for each side of the body.
const WALK_LINKS=['hip','knee','foot','sh','el','hand'];
const contactWindows=new WeakMap();
function sourceContacts(clip){
 let result=contactWindows.get(clip);if(result)return result;
 result=[];
 for(let side=0;side<2;side++){
  const offset=side*21;let front=0,rear=0;
  for(let i=1;i<clip.frames;i++){
   const z=clip.samples[i*42+offset+8];
   if(z>clip.samples[front*42+offset+8])front=i;
   if(z<clip.samples[rear*42+offset+8])rear=i;
  }
  // After maximum forward reach the heel descends. The nearly flat middle
  // of the support interval is the stable world anchor on this route.
  const span=mod(rear-front,clip.frames),middle=Math.round(front+span*.5);
  const i=middle%clip.frames*42+offset;
  result.push({front,span,middle:middle-front,x:clip.samples[i+6],z:clip.samples[i+8],yaw:clip.samples[i+19]});
 }
 contactWindows.set(clip,result);return result;
}
function sourceWalk(p,d,r,rig,outline,clip,runClip){
 const q=p.root,k=p.scale,stride=p.stride||clip.stride,frame=mod(d/stride,1)*clip.frames,run=p.run||0;
 const i=Math.floor(frame),a=i*42,b=(i+1)%clip.frames*42,t=frame-i;
 const joints=p.walkSample||=(new Float32Array(42));
 for(let j=0;j<42;j++)joints[j]=clip.samples[a+j]+(clip.samples[b+j]-clip.samples[a+j])*t;
 if(runClip&&run>0){
  for(let j=0;j<42;j++){
   const value=runClip.samples[a+j]+(runClip.samples[b+j]-runClip.samples[a+j])*t;
   joints[j]+=(value-joints[j])*run;
  }
 }
 const running=run>.5,contacts=sourceContacts(running?runClip:clip);
 groundPlane(p,r,q);p.clip=r.clip;
 let drop=0;
 for(let side=0;side<2;side++){
  const offset=side*21,contact=contacts[side];
  for(let n=0;n<WALK_LINKS.length;n++){
   const v=p[WALK_LINKS[n]][side],j=offset+3*n,x=joints[j],z=joints[j+2];
   v.x=q.x+(q.fz*x+q.fx*z)*k;v.z=q.z+(-q.fx*x+q.fz*z)*k;v.y=q.y+joints[j+1]*k;
  }
  const f=p.foot[side],u=mod(frame-contact.front,clip.frames);
  const release=running?contact.span-1:contact.span+3;
  const lock=p.idle?0:smooth((u-1)/3)*smooth((release+3-u)/3);
  const shift=(contact.middle-u)*stride/clip.frames;
  const z=joints[offset+8]*k*(1-lock)+(shift+contact.z*k)*lock;
  const x=(joints[offset+6]*(1-lock)+contact.x*lock)*k;
  anchor(r,d+z,x,f,p.tmp);
  const yaw=joints[offset+19]*(1-lock)+contact.yaw*lock;
  const c=Math.cos(yaw),s=Math.sin(yaw),fx=f.fx,fz=f.fz;
  f.fx=fx*c+fz*s;f.fz=fz*c-fx*s;f.roll=joints[offset+18];
  f.phase=frame/clip.frames;f.stance=!!p.idle||lock>.999;
  f.lift=f.stance?0:joints[offset+20]*(1-lock);
  placeShoe(p,f,r,rig,outline?.[side]);
  const h=p.hip[side],dx=(h.x-f.x)/k,dz=(h.z-f.z)/k,reach=rig.thigh+rig.shin-.001;
  drop=Math.max(drop,h.y-f.y-Math.sqrt(Math.max(0,reach*reach-dx*dx-dz*dz))*k);
 }
 for(let side=0;side<2;side++){
  const h=p.hip[side],f=p.foot[side],j=p.knee[side];
  for(const key of ['hip','sh','el','hand'])p[key][side].y-=drop;
  // Preserve the mocap knee's bend plane while reaching the grounded ankle.
  const dx=f.x-h.x,dy=f.y-h.y,dz=f.z-h.z,l=Math.hypot(dx,dy,dz);
  const cx=j.x-h.x,cy=j.y-drop-h.y,cz=j.z-h.z,proj=(cx*dx+cy*dy+cz*dz)/(l*l);
  const px=cx-dx*proj,py=cy-dy*proj,pz=cz-dz*proj,pl=Math.hypot(px,py,pz);
  if(pl<1e-6){knee(h,f,q,j,rig.thigh*k,rig.shin*k);continue;}
  const length=rig.thigh*k,lower=rig.shin*k,along=clamp((length*length-lower*lower+l*l)/(2*l),0,length);
  const bend=Math.sqrt(Math.max(0,length*length-along*along));
  j.x=h.x+dx*along/l+px*bend/pl;j.y=h.y+dy*along/l+py*bend/pl;j.z=h.z+dz*along/l+pz*bend/pl;
 }
 p.hipY=((p.hip[0].y+p.hip[1].y)*.5-q.y)/k;
 p.lean=((joints[11]+joints[32]-joints[2]-joints[23])*.5-rig.shoulderZ)/(rig.shoulderY-rig.hip);
}
const SHADOW_VERT=`#version 300 es
precision highp float;layout(location=0)in vec3 aPosition;layout(location=3)in mat4 iMatrix;layout(location=9)in vec4 iGround;uniform mat4 uVP;uniform mat4 uInvVP;uniform mat4 uLightVP;uniform vec3 uSun;out vec2 vXZ;out vec4 vShadow;flat out vec3 planeDepth;
void main(){vec3 w=(iMatrix*vec4(aPosition,1.)).xyz;vec2 grade=iGround.xy;float base=iGround.z;
float h=max(0.,w.y-dot(grade,w.xz)-base);vXZ=w.xz-uSun.xz*h/max(.12,uSun.y-dot(grade,uSun.xz));
vec3 sw=vec3(vXZ.x,dot(grade,vXZ)+base+.007,vXZ.y);gl_Position=uVP*vec4(sw,1.);vShadow=uLightVP*vec4(sw,1.);
vec4 plane=vec4(grade.x,-1.,grade.y,base+.007)*uInvVP;planeDepth=-plane.xyw/plane.z;}`;
const SHADOW_FRAG=`#version 300 es
precision highp float;in vec2 vXZ;in vec4 vShadow;uniform highp sampler2DShadow uShadowMap;uniform vec3 uClip0;uniform vec3 uClip1;uniform vec3 uClip2;uniform vec3 uClip3;uniform float uOpacity;uniform float uHDR;flat in vec3 planeDepth;uniform vec2 uResolution;out vec4 outColor;
vec3 shadowColor(){vec3 c=vec3(.035,.045,.039);if(uHDR<.5)return c;vec3 y=pow(c,vec3(2.2)),a=2.51-2.43*y,b=.03-.59*y;return (-b+sqrt(b*b+.56*y*a))/(2.*a*1.10);}
void main(){vec3 q=vec3(vXZ,1.);if(min(min(dot(q,uClip0),dot(q,uClip1)),min(dot(q,uClip2),dot(q,uClip3)))<.015)discard;vec2 ndc=gl_FragCoord.xy/uResolution*2.-1.;gl_FragDepth=dot(planeDepth,vec3(ndc,1.))*.5+.5;vec3 sp=vShadow.xyz/vShadow.w*.5+.5;float lit=(sp.x>=0.&&sp.x<=1.&&sp.y>=0.&&sp.y<=1.&&sp.z<=1.)?texture(uShadowMap,vec3(sp.xy,sp.z-.00045)):1.;outColor=vec4(shadowColor(),uOpacity*mix(.18,1.,lit));}`;
// All projected triangles share one analytic screen-space depth plane. Using
// interpolated triangle depths here causes repeated blending from rounding noise.
function planeDepth(vp,y,x,z){const q=[[x,y,z,1],[x+10,y,z,1],[x,y,z+10,1]].map(p=>{const a=M.apply(vp,p);return[a[0]/a[3],a[1]/a[3],a[2]/a[3]]}),a=q[0],b=q[1],c=q[2],bx=b[0]-a[0],by=b[1]-a[1],cx=c[0]-a[0],cy=c[1]-a[1],det=bx*cy-cx*by;if(!Number.isFinite(det)||Math.abs(det)<1e-16)return null;const A=((b[2]-a[2])*cy-(c[2]-a[2])*by)/det,B=(bx*(c[2]-a[2])-cx*(b[2]-a[2]))/det;return[A,B,a[2]-A*a[0]-B*a[1]];}
function fillFrustum(m,out){for(let i=0;i<6;i++){const p=out[i],b=i>>1,s=i%2===0?1:-1;for(let j=0;j<4;j++)p[j]=m[3+j*4]+s*m[b+j*4];const n=Math.hypot(p[0],p[1],p[2]);for(let j=0;j<4;j++)p[j]/=n;}return out;}
class Walkers{
 constructor(engine,campus,state){this.engine=engine;this.routes=ROUTES.map(routeFrame);this.state=state;this.motion=matchMedia('(prefers-reduced-motion: reduce)');this.pending=0;this.animate=false;this.active=false;this.mask=-1;this.gpu=false;this.mainPlanes=Array.from({length:6},()=>[0,0,0,0]);this.refPlanes=Array.from({length:6},()=>[0,0,0,0]);this.version=0;this.disposed=false;
  state.peopleProgress46 ||= this.routes.map(()=>0);this.progress=state.peopleProgress46;this.people=[];
  for(let ri=0;ri<this.routes.length;ri++){
   const r=this.routes[ri];
   for(let i=0;i<r.count;i++){
    const id=this.people.length,offset=(i+.18+(ri*.13)%1)/r.count*r.perimeter;
    this.people.push(makePerson(id,ri,1+((id+1)%3-1)*.035,offset,PALETTES[id].map(M.color)));
   }
  }
  this.player=makePerson(7,this.routes.length,1,0,PALETTES[2].map(M.color));
  this.actorPoses=[...this.people,this.player];this.actorRenderer=Y.CampusActorRenderer?.create(engine);
  this.meshes=new Map();
  this.metrics={people:this.people.length,routes:this.routes.length,poseBuilds:0,uploads:0,uploadedBytes:0,mainCalls:0,reflectionCalls:0,shadowCalls:0};
 }
 setMotion(dt,enabled){this.pending=Math.min(.16,Math.max(0,dt));this.animate=enabled&&!this.motion.matches;}
 setPlayer(walker){this.playerWalker=walker;}
 prepare(vp,refVP,state=this.state){this.state=state;const dt=this.pending;this.pending=0;const pedestrians=this.state.people!==false&&!this.state.isolate,walker=this.playerWalker,showPlayer=!!walker&&state.firstPerson&&state.walkView==='third';this.active=pedestrians||showPlayer;if(!this.active){this.mask=-1;return;}const planes=fillFrustum(vp,this.mainPlanes),ref=fillFrustum(refVP,this.refPlanes);let mask=0;
  for(let i=0;i<this.routes.length;i++){const r=this.routes[i],p=r.bound,radius=r.boundRadius;if(!pedestrians)continue;
   if(this.animate&&dt)this.progress[i]+=dt;
   if(M.sphereVisible(planes,p,radius)||M.sphereVisible(ref,p,radius))mask|=1<<i;
  }
  const playerKey=showPlayer?[...walker.position,walker.yaw,walker.travel,walker.moving,walker.supportPoint===walker.position?walker.supportY:null].join(','):'';
  const moving=this.animate&&dt>0&&mask!==0;
  if(showPlayer)mask|=1<<this.routes.length;
  if(mask===this.mask&&!moving&&this.version&&playerKey===this.playerKey)return;
  this.playerKey=playerKey;this.mask=mask;
  for(const p of this.people)if(mask&(1<<p.ri))this.pose(p,this.distance(this.routes[p.ri],this.progress[p.ri],p.offset));
  if(showPlayer){
   const [x,z]=walker.position,previous=this.playerSample;
   let heading=walker.yaw,speed=0,travel=0,cycle=(100+mod(walker.travel,STRIDE))/STRIDE;
   if(previous&&previous.walker===walker){
    const dx=x-previous.x,dz=z-previous.z,step=Math.hypot(dx,dz);
    travel=Math.max(0,walker.travel-previous.travel);cycle=previous.cycle;
    if(walker.moving&&travel>0&&Math.abs(step-travel)<.15&&step>.001){
     const target=dt>0?Math.min(8.4,travel/dt):previous.speed;
     speed=previous.speed+(target-previous.speed)*(1-Math.exp(-dt*12));
     heading=Math.atan2(dx,-dz);
    }else if(walker.yaw===previous.yaw)heading=previous.heading;
   }
   const run=smooth((speed-2.4)/5);
   this.player.run=run;this.player.stride=STRIDE+.50*smooth((speed-1.1)/1.1)+1.63*run;
   cycle+=travel/this.player.stride;
   this.playerSample={walker,x,z,heading,yaw:walker.yaw,travel:walker.travel,speed,cycle};
   const ux=Math.sin(heading),uz=-Math.cos(heading),d=(96+mod(cycle,1))*this.player.stride;
   const y=walker.supportHeight?.()??(walker.surface?walker.surface(x,z):(walker.ground(x,z)||0)+.12);
   this.player.playerRoute={a:[x-ux*d,z-uz*d],ux,uz,y,floor:walker.surface?(xx,zz)=>walker.footSurface?.(xx,zz)??walker.surface(xx,zz):undefined,length:1000000,perimeter:2000000,radius:0,clip:[[1,0,10-x],[-1,0,10+x],[0,1,10-z],[0,-1,10+z]]};
   this.player.idle=!walker.moving;this.pose(this.player,d);
  }else this.playerSample=null;
  this.version++;this.metrics.poseBuilds++;this.metrics.activeRoutes=mask;

 }
 // Time-to-distance lookup is monotone and periodic; independent starting times
 // preserve spacing through the slower end turns without avoidance randomness.
 distance(r,time,offset){if(!r.timeTable){let ds=.08,N=Math.ceil(r.perimeter/ds),sum=0,table=[0],tmp={};for(let i=0;i<N;i++){sample(r,(i+.5)/N*r.perimeter,tmp);const speed=r.speed*(.40+.60*smooth(tmp.turn/2));sum+=r.perimeter/N/speed;table.push(sum);}r.timeTable=table;r.duration=sum;r.samples=N;}
  const initial=offset/r.perimeter*r.duration,absolute=time+initial,t=mod(absolute,r.duration),table=r.timeTable;let lo=0,hi=r.samples;while(lo+1<hi){let mid=(lo+hi)>>1;if(table[mid]<=t)lo=mid;else hi=mid;}return Math.floor(absolute/r.duration)*r.perimeter+(lo+(t-table[lo])/(table[hi]-table[lo]))/r.samples*r.perimeter;
 }
 pose(p,d){
  const r=p.playerRoute||this.routes[p.ri],q=sample(r,d,p.root),k=p.scale,rig=WALK_RIGS[p.model]||WALK_RIGS.visitor;
  const outline=Y.CampusActorMeshes&&soleHull(Y.CampusActorMeshes.get(p.model));
  const clip=Y.CampusActorWalk.get(p.idle?'studentIdle':p.model);
  const run=p.playerRoute&&p.run>0?Y.CampusActorWalk.get('studentRun'):null;
  sourceWalk(p,d,r,rig,outline,clip,run);
 }
 ensureGPU(){if(this.gpu)return;const e=this.engine,g=e.gl;this.shadow=e.peopleShadow||e.program(SHADOW_VERT,SHADOW_FRAG);for(const m of this.meshes.values()){m.vertex=g.createBuffer();m.index=g.createBuffer();m.buffer=g.createBuffer();m.vao=g.createVertexArray();g.bindVertexArray(m.vao);g.bindBuffer(g.ARRAY_BUFFER,m.vertex);g.bufferData(g.ARRAY_BUFFER,m.vertices,g.STATIC_DRAW);for(let a=0;a<3;a++){g.enableVertexAttribArray(a);g.vertexAttribPointer(a,a===2?2:3,g.FLOAT,false,32,[0,12,24][a]);}g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,m.index);g.bufferData(g.ELEMENT_ARRAY_BUFFER,m.indices,g.STATIC_DRAW);g.bindBuffer(g.ARRAY_BUFFER,m.buffer);g.bufferData(g.ARRAY_BUFFER,m.data.byteLength,g.DYNAMIC_DRAW);for(let a=3;a<=9;a++){g.enableVertexAttribArray(a);g.vertexAttribPointer(a,4,g.FLOAT,false,112,(a-3)*16);g.vertexAttribDivisor(a,1);}}g.bindVertexArray(null);this.gpu=true;}
 // Body VAOs retain offset zero. Shadow VAOs retain the route slice and are
 // reconfigured only when the active route layout changes; the GPU buffer is owned
 // by the mesh and never replaced. Main/reflection reuse the same body VAO.
 shadowVAO(m,ri,start){const g=this.engine.gl;let v=m.shadowVAOs[ri];if(!v){v=m.shadowVAOs[ri]=g.createVertexArray();g.bindVertexArray(v);g.bindBuffer(g.ARRAY_BUFFER,m.vertex);for(let a=0;a<3;a++){g.enableVertexAttribArray(a);g.vertexAttribPointer(a,a===2?2:3,g.FLOAT,false,32,[0,12,24][a]);}g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,m.index);g.bindBuffer(g.ARRAY_BUFFER,m.buffer);for(let a=3;a<=9;a++){g.enableVertexAttribArray(a);g.vertexAttribDivisor(a,1);}m.shadowStarts[ri]=-1;}g.bindVertexArray(v);if(m.shadowStarts[ri]!==start){g.bindBuffer(g.ARRAY_BUFFER,m.buffer);for(let a=3;a<=9;a++)g.vertexAttribPointer(a,4,g.FLOAT,false,112,start*112+(a-3)*16);m.shadowStarts[ri]=start;}return v;}
 upload(){if(this.uploadVersion===this.version)return;const g=this.engine.gl;let bytes=0;for(const m of this.meshes.values())if(m.count){g.bindBuffer(g.ARRAY_BUFFER,m.buffer);g.bufferSubData(g.ARRAY_BUFFER,0,m.data,0,m.count*28);bytes+=m.count*112;}this.uploadVersion=this.version;this.metrics.uploads++;this.metrics.uploadedBytes+=bytes;}
 draw(vp,eye,pass){
  if(!this.active||!this.mask||this.disposed)return;
  const result=this.actorRenderer?.draw(vp,eye,pass,this.actorPoses,this.mask,this.version);
  if(!result)return;
  this.metrics[pass===3?'reflectionCalls':'mainCalls']=result.calls;
  if(pass===0)this.metrics.shadowCalls=result.shadowCalls;
  this.metrics.triangles=result.triangles;this.metrics.instances=result.instances;
  this.metrics.uploads+=result.uploads;this.metrics.uploadedBytes+=result.uploadedBytes;
 }
 labelBoxes(){if(!this.active||!this.mask)return[];const boxes=[];for(const p of this.people)if(this.mask&(1<<p.ri)){const q=p.root,a=this.engine.project([q.x,q.y+1.86*p.scale,q.z]),b=this.engine.project([q.x,q.y,q.z]),h=Math.abs(b.y-a.y);if(a.visible&&b.visible&&h>30){const w=h*.44;boxes.push([(a.x+b.x)/2-w/2,Math.min(a.y,b.y)-4,w,h+8]);}}return boxes;}
 closeView(){const p=this.people[0],r=this.routes[0],q={};sample(r,this.distance(r,this.progress[0],p.offset),q);const ox=r.uz*2.6-q.fx*7,oz=-r.ux*2.6-q.fz*7;return{target:[q.x+q.fx*1.5,q.y+.80,q.z+q.fz*1.5],distance:9.7,elevation:.09,yaw:Math.atan2(ox,oz)};}
 dispose(){if(this.disposed)return;this.disposed=true;this.actorRenderer?.dispose();const g=this.engine.gl;if(this.gpu){for(const m of this.meshes.values()){g.deleteVertexArray(m.vao);for(const v of m.shadowVAOs)if(v)g.deleteVertexArray(v);g.deleteBuffer(m.vertex);g.deleteBuffer(m.index);g.deleteBuffer(m.buffer);}if(this.shadow!==this.engine.peopleShadow)g.deleteProgram(this.shadow.p);}this.meshes.clear();}
}
// Bound the actual posed body, ball and goal matrices. Their vertex shader
// applies the affine matrix directly (material 47, static animation flag).
function reflectedRoutes(layer,vp){
 const engine=layer.engine;
 if(!engine.reflectedActorVisible||(!engine.activeWaterMask&&!engine.reflectionCullRect))return layer.mask;
 let visible=layer.mask;
 const maxRoutes=layer.routes.length+(layer.player?1:0);
 if(layer.poseBoundsVersion!==layer.version){
  const result=Array.from({length:maxRoutes},()=>[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity]);
  for(const mesh of layer.meshes.values()){
   let ext=mesh.localExtents;
   if(!ext){
    ext=mesh.localExtents=[0,0,0];
    for(let i=0;i<mesh.vertices.length;i+=8)for(let axis=0;axis<3;axis++)ext[axis]=Math.max(ext[axis],Math.abs(mesh.vertices[i+axis]));
   }
   for(let route=0;route<maxRoutes;route++){
    const range=mesh.ranges[route],a=result[route],data=mesh.data;
    for(let i=28*range.start,end=i+28*range.count;i<end;i+=28){
     // Future animated or non-affine actor records need a swept bound.
     if(data[i+20]!==47||data[i+21]!==0||data[i+22]!==0||data[i+3]!==0||data[i+7]!==0||data[i+11]!==0||data[i+15]!==1){a.fill(NaN);break;}
     for(let k=0;k<3;k++){
      const centre=data[i+12+k],extent=Math.abs(data[i+k])*ext[0]+Math.abs(data[i+4+k])*ext[1]+Math.abs(data[i+8+k])*ext[2];
      a[k]=Math.min(a[k],centre-extent);a[k+3]=Math.max(a[k+3],centre+extent);
     }
    }
   }
  }
  layer.poseBounds=result.map(a=>{
   if(!a.every(Number.isFinite))return null;
   const h=[(a[3]-a[0])*.5,(a[4]-a[1])*.5,(a[5]-a[2])*.5];
   return [a[0]+h[0],a[1]+h[1],a[2]+h[2],h[0]+.003,h[1]+.003,h[2]+.003];
  });
  layer.poseBoundsVersion=layer.version;
 }
 for(let i=0;i<maxRoutes;i++)if((visible&(1<<i))&&!engine.reflectedActorVisible(vp,layer.poseBounds[i]))visible&=~(1<<i);
 return visible;
}
function drawBodies(layer,mask){
 const g=layer.engine.gl;let calls=0;
 for(const mesh of layer.meshes.values()){
  if(!mesh.count)continue;
  if(mask===layer.mask){
   g.bindVertexArray(mesh.vao);g.drawElementsInstanced(g.TRIANGLES,mesh.indices.length,g.UNSIGNED_SHORT,0,mesh.count);calls++;continue;
  }
  // Native ranges retain the original route order and body attributes.
  // Merge adjacent visible ranges, including zero-count intervening routes.
  let open=-1,start=0,count=0;
  function flush(){if(count){layer.shadowVAO(mesh,open,start);g.drawElementsInstanced(g.TRIANGLES,mesh.indices.length,g.UNSIGNED_SHORT,0,count);calls++;count=0;}}
  for(let i=0;i<mesh.ranges.length;i++){
   const range=mesh.ranges[i];if(!range.count)continue;
   if(!(mask&(1<<i))){flush();continue;}
   if(!count){start=range.start;open=i;}
   count+=range.count;
  }
  flush();
 }
 return calls;
}
function groundPlane(p,r,q){
 const d=.24,gx=(floorAt(r,q.x+d,q.z)-floorAt(r,q.x-d,q.z))/(2*d),gz=(floorAt(r,q.x,q.z+d)-floorAt(r,q.x,q.z-d))/(2*d);
 p.gx=gx;p.gz=gz;p.plane=q.y-gx*q.x-gz*q.z;
}
Y.Pedestrians46={reflectedRoutes,drawBodies,createShadowProgram:e=>e.program(SHADOW_VERT,SHADOW_FRAG),create:(e,c,s)=>new Walkers(e,c,s),routes:ROUTES,sample,foot,knee,planeDepth,Walkers};
})(YY);
