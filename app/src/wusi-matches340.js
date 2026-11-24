/* 五四操场比赛层：田径场内足球场（11人制）、北侧篮球场（5对5全场）、东侧排球场（6对6）。
   Original fictional athletes. Court frames are read from the same mapped features and
   Sports32 display fits used by the static scene; nothing here is surveyed.
   Reuses the Pedestrians46 instancing, flat road-shadow program and materials. This layer
   owns its small buffers and never invalidates the static scene cache. */
(function(Y){'use strict';
if(!Y||!Y.M||!Y.Pedestrians46||!Y.Pedestrians46.Walkers)return;
const M=Y.M,P=Y.Pedestrians46,WP=P.Walkers.prototype,TAU=Math.PI*2,MAT=47,G=9.81;
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)},lerp=(a,b,t)=>a+(b-a)*t,frac=x=>x-Math.floor(x);
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),hyp=Math.hypot;
const C=h=>M.color(h);

/* ---------- court frames ---------- */
// Fallbacks equal ArchitectureAdapter.frame() of the mapped polygons at v1.5.6.
const FRAMES={
 'way/1101754966':{r:0.04214130315475595,centre:[267.20287998311466,631.5959854763314],w:72.206,d:110.338},
 'way/880624094':{r:0.045941495131987864,centre:[295.26711742914097,517.5595992136106],w:135.742,d:34.351},
 'way/531129100':{r:6.327673809911777,centre:[351.6240759173201,638.9994738790552],w:49.911,d:49.224},
 'way/880624093':{r:0.047285684853367815,centre:[344.7579422651039,575.672589363162],w:42.045,d:78.705}
};
function frameOf(id){try{const f=Y.CAMPUS&&Y.CAMPUS.features&&Y.CAMPUS.features.find(f=>f.properties.id===id);if(f&&Y.ArchitectureAdapter&&Y.ArchitectureAdapter.frame){const fr=Y.ArchitectureAdapter.frame(f.geometry);if(fr&&Number.isFinite(fr.r))return fr;}}catch(e){}return FRAMES[id];}
function axesOf(fr){const c=Math.cos(fr.r),s=Math.sin(fr.r);return{X:[c,-s],Z:[s,c]};}
function field(o){
 const f=Object.assign({margin:1.5},o);
 // Static court meshes, markings, nets and goals use their mapped owner's level slab.
 const slab=Y.CampusTerrain?.objectHeight(f.owner,...f.c)??0;
 f.y+=slab;f.shadowY+=slab;
 f.toW=(u,v)=>[f.c[0]+f.ax[0]*u+f.ay[0]*v,f.c[1]+f.ax[1]*u+f.ay[1]*v];
 f.dirW=(du,dv)=>[f.ax[0]*du+f.ay[0]*dv,f.ax[1]*du+f.ay[1]*dv];
 f.toL=(x,z)=>{const dx=x-f.c[0],dz=z-f.c[1];return[dx*f.ax[0]+dz*f.ax[1],dx*f.ay[0]+dz*f.ay[1]];};
 // Four shadow clip planes [a,b,c]: a*x+b*z+c >= 0 inside the playing surface.
 const plane=(n,half)=>[-n[0],-n[1],half+n[0]*f.c[0]+n[1]*f.c[1]];
 const hu=f.L/2+f.margin,hv=f.W/2+f.margin;
 f.clip=[plane(f.ax,hu),plane([-f.ax[0],-f.ax[1]],hu),plane(f.ay,hv),plane([-f.ay[0],-f.ay[1]],hv)];
 f.bound=[f.c[0],f.y+1.2,f.c[1]];f.boundRadius=hyp(f.L,f.W)/2+6;
 return f;
}
function buildFields(){
 const out=[];
 {// May Fourth inner pitch: mapped ring at 0.92 spans x[-31,31], z[-50.8,50.8] in frame.
  const fr=frameOf('way/1101754966'),{X,Z}=axesOf(fr),c=[fr.centre[0]+X[0]*.4,fr.centre[1]+X[1]*.4];
  out.push(field({id:'football488',owner:488,sport:'football',c,ax:Z,ay:X,L:101.4,W:62,y:.20,shadowY:.237,margin:3,goalHalf:3.66,goalH:2.44,drawGoals:true,label:'五四田径场 足球'}));
 }
 {// North courts: eight Sports32 basketball courts, 14.72 x 28 m display fit.
  const fr=frameOf('way/880624094'),{X,Z}=axesOf(fr),cw=(fr.w-2)/8,w=Math.min(cw-2,15),d=Math.min(fr.d-3,28);
  for(const col of[1,3,5]){const x=(col-3.5)*cw;out.push(field({id:'basketball289-'+col,owner:289,sport:'basketball',c:[fr.centre[0]+X[0]*x,fr.centre[1]+X[1]*x],ax:Z,ay:X,L:d,W:w,y:.227,shadowY:.252,margin:1.6,hoopU:d/2-1.7,rimH:3.05-.227,label:'五四篮球场'}));}
 }
 {// East volleyball compound: 4 x 2 Sports32 courts, 9 x 18 m; net top at y=2.67.
  const fr=frameOf('way/531129100'),{X,Z}=axesOf(fr),cw=(fr.w-2)/4,cd=(fr.d-2)/2,w=Math.min(cw-2,9),d=Math.min(cd-3,18);
  for(const [col,row] of[[1,0],[2,1]]){const x=(col-1.5)*cw,z=(row-.5)*cd;out.push(field({id:'volleyball198-'+col+row,owner:198,sport:'volleyball',c:[fr.centre[0]+X[0]*x+Z[0]*z,fr.centre[1]+X[1]*x+Z[1]*z],ax:Z,ay:X,L:d,W:w,y:.227,shadowY:.252,margin:2.4,netH:2.67-.227,label:'五四排球场'}));}
 }
 {// East small pitches: middle of three 34 x 20 m five-a-side pitches, 3 m goals.
  const fr=frameOf('way/880624093'),{X,Z}=axesOf(fr),cd=(fr.d-2)/3,w=Math.min(fr.w-4,34),d=Math.min(cd-3,20);
  out.push(field({id:'football288',owner:288,sport:'football',c:fr.centre.slice(),ax:X,ay:Z,L:w,W:d,y:.227,shadowY:.252,margin:1.6,goalHalf:1.5,goalH:2.15,small:true,label:'五四东侧小足球场'}));
 }
 return out;
}

/* ---------- people ---------- */
const SKIN=['#c99879','#d1a180','#b98364','#daa785','#a8734f','#e0b48f','#bd8a66'].map(C),HAIRS=['#2a2522','#1f1c1a','#3a2c22','#302a26','#4a3628'].map(C);
const DARK=C('#272a2c'),EYE=C('#1d1f20');
function athlete(o){return Object.assign({u:0,v:0,vu:0,vv:0,h:0,speed:0,cycle:0,stride:1.3,tu:0,tv:0,want:0,accel:8,turn:8,face:null,act:null,at:0,ad:1,jumpH:0,jumpV:0,crouch:0,noTouch:0,scale:1,number:0,
 root:{},foot:[{},{}],hip:[{},{}],knee:[{},{}],ank:[{},{}],sh:[{},{}],el:[{},{}],hand:[{},{}],tmp:{},tmp2:{},handT:null},o);}
function kit(shirt,shorts,socks,num,shoe='#2c2f30'){return{shirt:C(shirt),shorts:C(shorts),socks:C(socks),num:C(num),shoe:C(shoe)};}
function dress(a,k,rng){a.kit=k;a.skin=SKIN[Math.floor(rng()*SKIN.length)];a.hair=HAIRS[Math.floor(rng()*HAIRS.length)];a.scale=.95+rng()*.1;a.cycle=rng();}
function setAct(a,type,dur){a.act=type;a.at=0;a.ad=dur;}
function jump(a,v0){if(a.jumpH<=0&&a.jumpV<=0){a.jumpV=v0;a.jumpH=.001;}}
function move(a,dt){
 let dx=a.tu-a.u,dy=a.tv-a.v,d=hyp(dx,dy),sp=d<.05?0:Math.min(a.want,Math.sqrt(2*a.accel*.7*d)+.15);
 if(a.jumpH>0)sp=Math.min(sp,a.speed);
 let tx=d>1e-6?dx/d*sp:0,ty=d>1e-6?dy/d*sp:0,ex=tx-a.vu,ey=ty-a.vv,e=hyp(ex,ey),lim=a.accel*dt*(a.jumpH>0?.15:1);if(e>lim){ex*=lim/e;ey*=lim/e;}
 a.vu+=ex;a.vv+=ey;a.u+=a.vu*dt;a.v+=a.vv*dt;a.speed=hyp(a.vu,a.vv);
 let goal=a.face!=null?a.face:(a.speed>.35?Math.atan2(a.vv,a.vu):a.h);
 if(a.face!=null&&a.speed>4.6)goal=Math.atan2(a.vv,a.vu);
 const diff=wrap(goal-a.h);a.h=wrap(a.h+clamp(diff,-a.turn*dt,a.turn*dt));
 a.stride=.9+.32*Math.min(a.speed,8);a.cycle+=a.speed*dt/a.stride;
 if(a.jumpH>0||a.jumpV>0){a.jumpV-=G*dt;a.jumpH+=a.jumpV*dt;if(a.jumpH<=0){a.jumpH=0;a.jumpV=0;}}
 if(a.act){a.at+=dt;if(a.at>=a.ad){a.act=null;a.at=0;}}
 a.noTouch=Math.max(0,a.noTouch-dt);
}
// Body-right of a field-local heading, expressed back in field-local axes.
function rightLocal(F,h){const f=F.dirW(Math.cos(h),Math.sin(h)),rx=f[1],rz=-f[0];return[rx*F.ax[0]+rz*F.ax[1],rx*F.ay[0]+rz*F.ay[1]];}
function separate(list,r){for(let i=0;i<list.length;i++)for(let j=i+1;j<list.length;j++){const a=list[i],b=list[j],dx=b.u-a.u,dy=b.v-a.v,d=hyp(dx,dy);if(d<r&&d>1e-4){const k=(r-d)/2/d;a.u-=dx*k;a.v-=dy*k;b.u+=dx*k;b.v+=dy*k;}}}
function goTo(a,u,v,want){a.tu=u;a.tv=v;a.want=want;}
const dist=(a,b)=>hyp(a.u-b.u,a.v-b.v);
function pick(rng,list){return list[Math.floor(rng()*list.length)];}

/* ---------- ball ---------- */
function ball(r,col){return{u:0,v:0,h:r,vu:0,vv:0,vh:0,r,col:C(col),owner:null,path:null,last:null,lastTeam:-1};}
// Scripted flights are analytic: they arrive exactly where the logic aimed them.
function launch(b,now,to,T){const p0=[b.u,b.v,b.h];b.vu=(to[0]-p0[0])/T;b.vv=(to[1]-p0[1])/T;b.vh=(to[2]-p0[2]+.5*G*T*T)/T;b.path={p0,v0:[b.vu,b.vv,b.vh],t0:now,T};b.owner=null;}
function launchApex(b,now,to,apex){const h0=b.h,top=Math.max(apex,h0+.05,to[2]+.05),up=Math.sqrt(2*(top-h0)/G),down=Math.sqrt(2*(top-to[2])/G);launch(b,now,to,up+down);return up+down;}
function pathAt(b,t,out){const p=b.path;out[0]=p.p0[0]+p.v0[0]*t;out[1]=p.p0[1]+p.v0[1]*t;out[2]=p.p0[2]+p.v0[2]*t-.5*G*t*t;return out;}
function stepPath(b,now){const t=now-b.path.t0,q=pathAt(b,t,[0,0,0]);b.u=q[0];b.v=q[1];b.h=q[2];b.vu=b.path.v0[0];b.vv=b.path.v0[1];b.vh=b.path.v0[2]-G*t;return t;}
function freeBall(b,dt,rest,fric,roll){
 if(b.h>b.r+.002||b.vh>0){b.vh-=G*dt;b.h+=b.vh*dt;if(b.h<=b.r){b.h=b.r;if(b.vh<-1){b.vh=-b.vh*rest;b.vu*=fric;b.vv*=fric;}else b.vh=0;}}
 else{b.h=b.r;b.vh=0;const s=hyp(b.vu,b.vv);if(s>0){const n=Math.max(0,s-roll*dt);b.vu*=n/s;b.vv*=n/s;}}
 b.u+=b.vu*dt;b.v+=b.vv*dt;
}
// Earliest point on a rolling/aerial path a runner can reach.
function intercept(a,b,speed){
 let u=b.u,v=b.v,h=b.h,vu=b.vu,vv=b.vv,vh=b.vh;
 for(let t=0;t<3.2;t+=.1){if(hyp(u-a.u,v-a.v)/speed<=t+.05&&h<1.6)return[u,v,t];
  if(h>b.r+.01||vh>0){vh-=G*.1;h+=vh*.1;if(h<b.r){h=b.r;vh=Math.abs(vh)>1?-vh*.5:0;}}else{const s=hyp(vu,vv);if(s>0){const n=Math.max(0,s-1.4*.1);vu*=n/s;vv*=n/s;}}u+=vu*.1;v+=vv*.1;}
 return[u,v,3.2];
}

/* ================= FOOTBALL ================= */
const F11=[[-.94,0,'GK'],[-.62,-.66,'DF'],[-.66,-.22,'DF'],[-.66,.22,'DF'],[-.62,.66,'DF'],[-.28,-.62,'MF'],[-.32,-.2,'MF'],[-.32,.2,'MF'],[-.28,.62,'MF'],[-.06,-.2,'FW'],[-.08,.22,'FW']];
const F5=[[-.92,0,'GK'],[-.52,-.42,'DF'],[-.52,.42,'DF'],[-.12,-.34,'FW'],[-.14,.34,'FW']];
const NUM11=[1,2,4,5,3,7,6,8,11,9,10],NUM5=[1,4,5,7,9];
class Football{
 constructor(F,seed,kits){this.F=F;this.rng=M.rng(seed);this.t=0;this.ball=ball(.11,'#f2f1ea');this.players=[];this.score=[0,0];this.dir=[1,-1];this.events={pass:0,shot:0,goal:0,save:0,tackle:0,throw:0,corner:0,goalkick:0};
  const form=F.small?F5:F11,nums=F.small?NUM5:NUM11;
  for(let t=0;t<2;t++)form.forEach(([u,v,role],i)=>{const a=athlete({team:t,slot:i,role,base:[u,v],number:nums[i],accel:F.small?7:7.5,turn:7});dress(a,role==='GK'?kits[t].gk:kits[t].field,this.rng);a.gloves=role==='GK';this.players.push(a);});
  if(!F.small){this.ref=athlete({team:-1,role:'REF',number:0,accel:5});dress(this.ref,kits.ref,this.rng);}
  this.people=this.ref?[...this.players,this.ref]:this.players;
  this.kickoff(this.rng()<.5?0:1,true);
 }
 mates(t){return this.players.filter(p=>p.team===t);}
 gk(t){return this.players.find(p=>p.team===t&&p.role==='GK');}
 goalU(t){return this.dir[t]*this.F.L/2;}// goal team t attacks
 kickoff(team,teleport){const b=this.ball,F=this.F;this.state='kickoff';this.timer=0;this.kickTeam=team;Object.assign(b,{u:0,v:0,h:b.r,vu:0,vv:0,vh:0,owner:null,path:null});
  this.taker=this.mates(team).filter(p=>p.role==='FW')[0]||this.mates(team)[1];
  for(const p of this.players){let [u,v]=p.base;u=Math.min(u,-.04);let U=this.dir[p.team]*u*F.L/2,V=v*F.W/2;
   if(p===this.taker){U=-this.dir[team]*.35;V=0;}else if(p.team!==team&&hyp(U,V)<(F.small?3.2:9.4)){const k=(F.small?3.2:9.4)/Math.max(.1,hyp(U,V));U*=k;V*=k;}
   p.home=[U,V];if(teleport){p.u=U;p.v=V;p.vu=p.vv=0;p.h=p.team===0?0:Math.PI;}p.act=null;}
  if(this.ref){this.ref.home=[0,F.W*.18];if(teleport){this.ref.u=-4;this.ref.v=F.W*.2;}}
 }
 restart(type,team,u,v){const F=this.F,b=this.ball;this.state='restart';this.timer=0;this.rs={type,team,u,v};this.events[type==='goalkick'?'goalkick':type]++;
  Object.assign(b,{vu:0,vv:0,vh:0,path:null,owner:null});
  if(type==='goalkick'){this.taker=this.gk(team);this.rs.u=-this.dir[team]*(F.L/2-(F.small?2:5.5));this.rs.v=(v>0?1:-1)*(F.small?1:3);}
  else{let best=null,bd=1e9;for(const p of this.mates(team))if(p.role!=='GK'){const d=hyp(p.u-u,p.v-v);if(d<bd){bd=d;best=p;}}this.taker=best;}
  if(type==='throw'){b.u=this.rs.u;b.v=this.rs.v;b.h=b.r;}else{b.u=this.rs.u;b.v=this.rs.v;b.h=b.r;}
 }
 // Formation home shifted with the ball, as a compact block.
 homes(){const F=this.F,b=this.ball,own=b.owner?b.owner.team:b.lastTeam;
  for(const p of this.players){const d=this.dir[p.team],bp=clamp(b.u*d/(F.L/2),-1,1),bv=clamp(b.v/(F.W/2),-1,1);let [u,v]=p.base;
   if(p.role==='GK'){u=-.94+Math.max(0,-bp)*.0+(bp>0?.08*bp:0);v=bv*.25;}
   else{const shift=bp*.42+(own===p.team?.14:-.06);u=clamp(u+shift+(p.role==='FW'&&own===p.team?.12:0),-.86,.84);v=clamp(v*.85+bv*.28,-.9,.9);}
   p.home=[d*u*F.L/2,v*F.W/2];}
 }
 update(dt){this.t+=dt;this.timer+=dt;const F=this.F,b=this.ball,rng=this.rng;for(const p of this.players)p.handT=null;
  if(this.state==='kickoff'){for(const p of this.players)goTo(p,p.home[0],p.home[1],3.2);const k=this.taker;goTo(k,-this.dir[this.kickTeam]*.35,0,2.5);k.face=this.dir[this.kickTeam]>0?0:Math.PI;
   if(this.timer>2.5&&(this.players.every(p=>dist(p,{u:p.home[0],v:p.home[1]})<1.5||p===k)||this.timer>9)){k.face=null;const mate=this.mates(this.kickTeam).filter(p=>p.role==='MF'||p.role==='DF').sort((a,c)=>dist(a,b)-dist(c,b))[0];this.kick(k,mate.u,mate.v,'ground',mate);this.state='play';this.timer=0;}
  }else if(this.state==='restart')this.updateRestart(dt);
  else if(this.state==='goal'){freeBall(b,dt,.4,.6,3);if(Math.abs(b.u)>F.L/2+1.4){b.u=Math.sign(b.u)*(F.L/2+1.4);b.vu=0;}if(Math.abs(b.v)>F.W/2)b.vv=0;
   for(const p of this.players){if(p===this.scorer){goTo(p,this.dir[p.team]*F.L*.42,Math.sign(p.v||1)*F.W*.42,5);}else if(p.team===this.scorer.team&&p.role!=='GK')goTo(p,this.scorer.u-this.dir[p.team]*1.5,this.scorer.v,4.2);else goTo(p,p.home[0]*.6,p.home[1],1.5);}
   if(this.timer>5)this.kickoff(1-this.scorer.team,false);
  }else this.updatePlay(dt);
  if(this.ref){const r=this.ref,s=b.v>0?-1:1;goTo(r,clamp(b.u*.85,-F.L*.42,F.L*.42),clamp(b.v+s*F.W*.24,-F.W*.4,F.W*.4),Math.min(5.5,dist(r,{u:b.u,v:b.v})*.25+1));r.face=Math.atan2(b.v-r.v,b.u-r.u);}
  for(const p of this.people)move(p,dt);
  separate(this.players,F.small?.8:.9);
  // A held ball follows the final keeper position, including separation.
  if(b.owner?.role==='GK'){const p=b.owner;b.u=p.u+Math.cos(p.h)*.32*p.scale;b.v=p.v+Math.sin(p.h)*.32*p.scale;b.h=1.0*p.scale+p.jumpH;}
 }
 kick(a,u,v,type,receiver,targetH){const b=this.ball,d=hyp(u-b.u,v-b.v);b.owner=null;b.path=null;b.lastTeam=a.team;b.last=a;a.noTouch=.45;setAct(a,'kick',.34);this.receiver=receiver||null;
  if(type==='shot'){const sp=(this.F.small?17:24)+this.rng()*4,T=Math.max(.15,d/sp),h=targetH;b.vu=(u-b.u)/T;b.vv=(v-b.v)/T;b.vh=(h-b.h+.5*G*T*T)/T;this.events.shot++;}
  else if(type==='lofted'){const T=.75+d/(this.F.small?18:24);b.vu=(u-b.u)/T;b.vv=(v-b.v)/T;b.vh=.5*G*T;this.events.pass++;}
  else{const vf=3.2,s=Math.min(this.F.small?15:24,Math.sqrt(vf*vf+2*1.4*d));b.vu=(u-b.u)/Math.max(d,.01)*s;b.vv=(v-b.v)/Math.max(d,.01)*s;b.vh=.4;this.events.pass++;}
 }
 lead(p,b){const d=dist(p,b),t=d/14;return[p.u+p.vu*t,p.v+p.vv*t];}
 choosePass(o){const F=this.F,b=this.ball,d=this.dir[o.team],opp=this.players.filter(p=>p.team!==o.team);let best=null,bs=-1e9;
  for(const m of this.players){if(m.team!==o.team||m===o)continue;const dd=dist(m,o);if(dd<4||dd>(F.small?22:48))continue;
   const open=Math.min(8,...opp.map(p=>dist(p,m))),progress=(m.u-o.u)*d,lane=Math.min(6,...opp.map(p=>segDist(p,o,m)));
   const s=open*1.0+lane*1.1+progress*.34-(dd>32?6:0)-(m.role==='GK'?4:0)+this.rng()*2.5;if(s>bs){bs=s;best=m;}}
  return best;
 }
 updatePlay(dt){const F=this.F,b=this.ball,rng=this.rng;this.homes();const assigned=new Set();
  if(b.owner){const o=b.owner,d=this.dir[o.team],gu=this.goalU(o.team);assigned.add(o);
   if(o.role==='GK'){// Keeper holds, then throws or kicks long.
    b.u=o.u+Math.cos(o.h)*.32*o.scale;b.v=o.v+Math.sin(o.h)*.32*o.scale;b.h=1.0*o.scale+o.jumpH;o.hold=(o.hold||0)+dt;goTo(o,-d*(F.L/2-(F.small?2:6)),clamp(o.v,-3,3),1.2);o.face=d>0?0:Math.PI;
    if(o.hold>1.8){o.hold=0;o.face=null;const m=this.choosePass(o)||this.mates(o.team).find(p=>p.role==='DF');const far=dist(m,o)>22;if(far)this.kick(o,...this.lead(m,b),'lofted',m);else{b.h=1.6;setAct(o,'throw',.5);const dd=dist(m,o),T=.45+dd/16;b.owner=null;b.lastTeam=o.team;b.vu=(m.u-b.u)/T;b.vv=(m.v-b.v)/T;b.vh=(b.r-b.h+.5*G*T*T)/T;o.noTouch=.5;this.receiver=m;this.events.pass++;}}
   }else{
    // Dribble: ball kept 0.6 m ahead with a touch rhythm; drift away from pressure.
    let ax=gu-o.u,ay=-o.v*.6,n=hyp(ax,ay)||1;ax/=n;ay/=n;for(const p of this.players)if(p.team!==o.team){const dx=p.u-o.u,dy=p.v-o.v,dd=hyp(dx,dy);if(dd<7&&dd>.1&&(dx*ax+dy*ay)>-1){const s=(7-dd)/7*.9;ax-=dx/dd*s;ay-=dy/dd*s;}}n=hyp(ax,ay)||1;ax/=n;ay/=n;
    const tu=clamp(o.u+ax*5,-F.L/2+1.2,F.L/2-1.2),tv=clamp(o.v+ay*5,-F.W/2+1.2,F.W/2-1.2);goTo(o,tu,tv,F.small?3.8:4.8);o.face=null;
    const touch=.42+.28*frac(this.t*1.7+o.slot*.3),want=[o.u+Math.cos(o.h)*touch,o.v+Math.sin(o.h)*touch],k=Math.min(1,dt*14);b.u+=(want[0]-b.u)*k;b.v+=(want[1]-b.v)*k;b.h=b.r;b.vu=o.vu;b.vv=o.vv;b.vh=0;
    o.decide=(o.decide??(.6+rng()*.9))-dt;const toGoal=hyp(gu-o.u,o.v),pressed=this.players.some(p=>p.team!==o.team&&dist(p,o)<2.2);
    if(o.decide<=0){o.decide=.5+rng()*1.1;
     if(toGoal<(F.small?11:28)&&Math.abs(o.v)<(F.small?7:18)&&rng()<(toGoal<(F.small?7:17)?.8:.45)){const miss=rng()<.35,tv2=miss?(rng()<.5?-1:1)*(F.goalHalf+.4+rng()*2):(rng()*2-1)*(F.goalHalf-.35),th=miss&&rng()<.5?F.goalH+.3+rng()*1.2:.2+rng()*(F.goalH-.5);this.kick(o,gu+d*.5,tv2,'shot',null,th);}
     else if(pressed||rng()<.62){const m=this.choosePass(o);if(m){const far=dist(m,o)>(F.small?14:28),lof=far||rng()<.12;this.kick(o,...this.lead(m,b),lof?'lofted':'ground',m);}}
    }
   }
  }else{
   freeBall(b,dt,.5,.75,1.4);
   // Chasers: earliest arrival of each team; the intended receiver is kept.
   for(const t of[0,1]){let best=null,bt=1e9,bp=null;for(const p of this.players){if(p.team!==t||p.role==='GK'&&!this.inBox(p.team,b))continue;const q=intercept(p,b,6.5);if(q[2]<bt){bt=q[2];best=p;bp=q;}}
    if(this.receiver&&this.receiver.team===t){best=this.receiver;bp=intercept(best,b,6.5);}if(best){goTo(best,clamp(bp[0],-F.L/2-.5,F.L/2+.5),clamp(bp[1],-F.W/2-.5,F.W/2+.5),7);best.face=null;assigned.add(best);}}
  }
  // Pressing and tackles on the carrier.
  if(b.owner&&b.owner.role!=='GK'){const o=b.owner,ds=this.players.filter(p=>p.team!==o.team&&p.role!=='GK').sort((a,c)=>dist(a,o)-dist(c,o)).slice(0,F.small?1:2);const ogu=-this.goalU(o.team);
   ds.forEach((p,i)=>{const gx=ogu-o.u,gy=-o.v,n=hyp(gx,gy)||1,gap=i?3.5:.8;goTo(p,o.u+gx/n*gap,o.v+gy/n*gap,i?4.5:6.2);p.face=Math.atan2(o.v-p.v,o.u-p.u);assigned.add(p);
    if(!i&&dist(p,o)<1.1){p.press=(p.press||0)+dt;if(p.press>.55){p.press=0;if(rng()<.32){this.events.tackle++;setAct(p,'kick',.3);b.owner=null;b.lastTeam=p.team;const a=rng()*TAU,s=3+rng()*4;b.vu=Math.cos(a)*s;b.vv=Math.sin(a)*s;b.vh=.5;o.noTouch=.7;this.receiver=null;}}}});}
  // Everyone else holds formation (supporting runs follow the shifted home).
  for(const p of this.players){if(assigned.has(p))continue;
   if(p.role==='GK')this.keeper(p,dt);
   else{goTo(p,p.home[0],p.home[1],Math.min(5.2,1.2+dist(p,{u:p.home[0],v:p.home[1]})*.35));p.face=Math.atan2(b.v-p.v,b.u-p.u);}
  }
  this.control();this.boundaries();
 }
 keeper(p,dt){const F=this.F,b=this.ball,d=this.dir[p.team],lineU=-d*F.L/2;
  // Stand on the ball-goal line; on a shot move to the predicted crossing.
  let gu=lineU+d*Math.min(F.small?1.2:5,Math.max(.8,Math.abs(b.u-lineU)*.07)),gv=clamp(b.v*(F.small?.12:.18),-F.goalHalf+.4,F.goalHalf-.4);
  if(!b.owner&&b.vu*d<-4){const t=(lineU-b.u)/b.vu;if(t>0&&t<1.6){const cv=b.v+b.vv*t;if(Math.abs(cv)<F.goalHalf+1.6){gu=lineU+d*.6;gv=clamp(cv,-F.goalHalf,F.goalHalf);}}}
  if(this.inBox(p.team,b)&&!b.owner&&hyp(b.vu,b.vv)<6){gu=b.u;gv=b.v;}
  goTo(p,gu,gv,6.5);p.face=Math.atan2(b.v-p.v,b.u-p.u);
 }
 inBox(t,b){const F=this.F,d=this.dir[t],lineU=-d*F.L/2;return Math.abs(b.u-lineU)<(F.small?5:16.5)&&Math.abs(b.v)<(F.small?6:20);}
 control(){const b=this.ball,rng=this.rng;if(b.owner)return;
  for(const p of this.players){if(p.noTouch>0)continue;const gk=p.role==='GK'&&this.inBox(p.team,b),reach=gk?1.35:.7,d=hyp(p.u-b.u,p.v-b.v);
   if(d<reach&&b.h<(gk?2.45:.9)){const sp=hyp(b.vu,b.vv);
    if(gk&&b.lastTeam!==p.team&&sp>9){if(rng()<.58){this.events.save++;if(sp>21&&rng()<.5){const s=this.dir[p.team];b.vu=s*Math.abs(b.vu)*.25;b.vv=(rng()*2-1)*6;b.vh=3;b.lastTeam=p.team;p.noTouch=.8;setAct(p,'catch',.5);return;}this.take(p);setAct(p,'catch',.6);return;}p.noTouch=1;continue;}
    if(!gk&&sp>13&&p!==this.receiver&&rng()<.45){b.vu*=-.25+rng()*.3;b.vv=b.vv*.3+(rng()*2-1)*3;b.lastTeam=p.team;p.noTouch=.5;return;}
    this.take(p);return;}}
 }
 take(p){const b=this.ball;b.owner=p;b.lastTeam=p.team;b.last=p;this.receiver=null;p.decide=.4+this.rng()*.8;p.hold=0;if(p.role!=='GK'){b.h=b.r;b.vh=0;}}
 boundaries(){const F=this.F,b=this.ball;if(b.owner&&b.owner.role==='GK')return;const hu=F.L/2,hv=F.W/2;
  if(Math.abs(b.u)>hu+b.r){const end=Math.sign(b.u),scorer=this.dir[0]===end?0:1;
   if(Math.abs(b.v)<F.goalHalf&&b.h<F.goalH){this.score[scorer]++;this.events.goal++;this.state='goal';this.timer=0;this.scorer=b.last&&b.last.team===scorer?b.last:this.mates(scorer).find(p=>p.role==='FW');setAct(this.scorer,'celebrate',4.2);b.owner=null;b.vu*=.35;b.vv*=.35;return;}
   const defender=1-scorer;if(b.lastTeam===scorer)this.restart('goalkick',defender,b.u,b.v);else this.restart('corner',scorer,end*hu,Math.sign(b.v||1)*hv);return;}
  if(Math.abs(b.v)>hv+b.r){this.restart('throw',b.lastTeam===0?1:0,clamp(b.u,-hu+1,hu-1),Math.sign(b.v)*hv);}
 }
 updateRestart(dt){const F=this.F,b=this.ball,rs=this.rs,k=this.taker,d=this.dir[rs.team];this.homes();
  for(const p of this.players){if(p===k)continue;let [u,v]=p.home;
   if(rs.type==='corner'&&p.role!=='GK'){const gu=this.dir[rs.team]===Math.sign(rs.u)?rs.u:-rs.u;if(p.team===rs.team&&p.role!=='DF'||p.team!==rs.team&&p.role==='DF'||p.team!==rs.team&&p.slot%2){u=gu-Math.sign(gu)*(F.small?2.5+p.slot%3:5+(p.slot%4)*2.4);v=(((p.slot*7)%5)-2)*(F.small?1.6:3.4);}}
   const dd=hyp(u-rs.u,v-rs.v),keep=F.small?3:9.15;if(p.team!==rs.team&&dd<keep){const n=dd||1;u=rs.u+(u-rs.u)/n*keep;v=rs.v+(v-rs.v)/n*keep;}
   if(p.role==='GK')this.keeper(p,dt);else{goTo(p,clamp(u,-F.L/2,F.L/2),clamp(v,-F.W/2,F.W/2),3.4);p.face=Math.atan2(b.v-p.v,b.u-p.u);}}
  if(!this.rsTarget){this.rsTarget=rs.type==='corner'?this.players.filter(p=>p.team===rs.team&&p.role!=='GK'&&p!==k).sort((a,c)=>Math.abs(a.u-rs.u)-Math.abs(c.u-rs.u)+(this.rng()-.5)*6)[0]:this.choosePass({...k,u:rs.u,v:rs.v,team:rs.team})||this.mates(rs.team).find(p=>p!==k&&p.role!=='GK');}
  const m=this.rsTarget,aim=Math.atan2(m.v-rs.v,m.u-rs.u);
  if(rs.type==='throw'){goTo(k,rs.u,rs.v,4.5);k.face=aim;if(dist(k,rs)<.6){b.u=k.u+Math.cos(k.h)*.05;b.v=k.v+Math.sin(k.h)*.05;b.h=2.05;k.handT='overhead';}else{b.u=rs.u;b.v=rs.v;b.h=b.r;}}
  else{goTo(k,rs.u-Math.cos(aim)*.75,rs.v-Math.sin(aim)*.75,4.5);k.face=aim;b.u=rs.u;b.v=rs.v;b.h=b.r;b.vu=b.vv=b.vh=0;}
  if(this.timer>2.2&&dist(k,{u:rs.u-(rs.type==='throw'?0:Math.cos(aim)*.75),v:rs.v-(rs.type==='throw'?0:Math.sin(aim)*.75)})<.6||this.timer>9){
   k.handT=null;k.face=null;const tgt=this.lead(m,b);
   if(rs.type==='throw'){setAct(k,'throw',.55);const dd=hyp(tgt[0]-b.u,tgt[1]-b.v),T=.5+dd/14;b.owner=null;b.lastTeam=rs.team;b.last=k;b.vu=(tgt[0]-b.u)/T;b.vv=(tgt[1]-b.v)/T;b.vh=(b.r-b.h+.5*G*T*T)/T;k.noTouch=.6;this.receiver=m;}
   else this.kick(k,tgt[0],tgt[1],rs.type==='corner'||rs.type==='goalkick'&&dist(m,k)>22?'lofted':'ground',m);
   this.state='play';this.timer=0;this.rsTarget=null;}
 }
}
function segDist(p,a,b){const dx=b.u-a.u,dy=b.v-a.v,l=dx*dx+dy*dy||1,t=clamp(((p.u-a.u)*dx+(p.v-a.v)*dy)/l,0,1);return hyp(a.u+dx*t-p.u,a.v+dy*t-p.v);}

/* ================= BASKETBALL ================= */
// Offensive spots: [distance from the attacked baseline-hoop toward centre, lateral].
const SPOTS=[[[7.4,0],[6.6,-1.8],[6.8,2.0]],[[5.6,-4.7],[2.0,-6.2],[6.4,-3.2]],[[5.6,4.7],[2.0,6.2],[6.4,3.4]],[[1.8,-2.6],[3.6,-3.4],[1.2,-5.6]],[[1.6,1.9],[4.4,1.2],[1.4,-1.0]]];
class Basketball{
 constructor(F,seed,kits){this.F=F;this.rng=M.rng(seed);this.t=0;this.ball=ball(.121,'#c4622d');this.players=[];this.dir=[1,-1];this.score=[0,0];this.events={pass:0,shot:0,made:0,rebound:0,steal:0,inbound:0};
  const nums=[[3,11,23,8,15],[1,7,10,21,33]];
  for(let t=0;t<2;t++)for(let i=0;i<5;i++){const a=athlete({team:t,role:i,number:nums[t][i],accel:9,turn:10,spot:0});dress(a,kits[t],this.rng);a.tank=true;a.scale*=1.02;this.players.push(a);}
  this.people=this.players;for(const p of this.players){p.u=(this.rng()*2-1)*10;p.v=(this.rng()*2-1)*5;}
  this.inbound(this.rng()<.5?0:1,true);
 }
 team(t){return this.players.filter(p=>p.team===t);}
 hoop(t){return this.dir[t]*this.F.hoopU;}// hoop team t attacks
 spot(p){const ad=this.dir[p.team],s=SPOTS[p.role][p.spot%SPOTS[p.role].length];return[ad*(this.F.hoopU-s[0]),s[1]];}
 inbound(team,start){const F=this.F,b=this.ball;this.off=team;this.state='inbound';this.timer=0;this.clock=24;this.events.inbound++;
  const ad=this.dir[team],base=-ad*(F.L/2+.55);this.inbounder=this.team(team)[4];this.receiverP=this.team(team)[0];
  Object.assign(b,{owner:this.inbounder,path:null,vu:0,vv:0,vh:0});if(start){this.inbounder.u=base;this.inbounder.v=1.2;this.receiverP.u=-ad*(F.L/2-3);}
  this.hold(this.inbounder,'hold');
 }
 update(dt){this.t+=dt;this.timer+=dt;const F=this.F,b=this.ball,rng=this.rng,O=this.off,D=1-O,ad=this.dir[O];for(const p of this.players)p.handT=null;
  // Defence: man-to-man, goal-side, tighter on the ball.
  const defHoop=this.hoop(O);
  for(const d of this.team(D)){const m=this.team(O)[d.role],onBall=b.owner===m,gx=defHoop-m.u,gy=-m.v,n=hyp(gx,gy)||1,gap=onBall?1.05:Math.min(3.4,1.6+.12*dist(m,b));
   let u=m.u+gx/n*gap,v=m.v+gy/n*gap;if(this.state==='inbound'||(b.owner&&b.owner.u*ad<-1)){u=ad*Math.max(u*ad,1.5+d.role*.8);}
   if(this.state!=='loose'||dist(d,b)>3.5){goTo(d,u,v,onBall?5.5:4.8);d.face=Math.atan2(m.v-d.v,m.u-d.u);}}
  if(this.state==='inbound')this.updInbound(dt);
  else if(this.state==='play'||this.state==='pass')this.updPlay(dt);
  else if(this.state==='shot'||this.state==='made'||this.state==='loose')this.updBall(dt);
  for(const p of this.players)move(p,dt);
  separate(this.players,.62);
  for(const p of this.players){p.u=clamp(p.u,-F.L/2-1.2,F.L/2+1.2);p.v=clamp(p.v,-F.W/2-1.2,F.W/2+1.2);}
  // Movement and separation happen after decisions; re-anchor possession once
  // to avoid a one-substep ball lag without advancing any game timer or flight.
  if(b.owner?.handT==='dribble')this.dribble(b.owner);
  else if(b.owner?.handT==='hold')this.hold(b.owner,'hold');
  if(this.timer>30)this.inbound(D,false);
 }
 updInbound(dt){const F=this.F,b=this.ball,ad=this.dir[this.off],k=this.inbounder,r=this.receiverP,base=-ad*(F.L/2+.55);
  goTo(k,base,1.2,4);k.face=ad>0?0:Math.PI;goTo(r,-ad*(F.L/2-3.2),-1.4,4.5);r.face=Math.atan2(k.v-r.v,k.u-r.u);
  for(const p of this.team(this.off))if(p!==k&&p!==r){const s=this.spot(p);goTo(p,s[0]*.4,s[1],5);}
  this.hold(k,'hold');
  if(this.timer>1.8&&dist(k,{u:base,v:1.2})<.6&&dist(r,{u:-ad*(F.L/2-3.2),v:-1.4})<1.2||this.timer>6){this.pass(k,r);this.state='play';this.timer=0;}
 }
 hold(p,mode){const b=this.ball,c=Math.cos(p.h),s=Math.sin(p.h);b.u=p.u+c*.36*p.scale;b.v=p.v+s*.36*p.scale;b.h=1.1*p.scale+p.jumpH;b.vu=b.vv=b.vh=0;p.handT=mode;}
 dribble(p){const b=this.ball,c=Math.cos(p.h),s=Math.sin(p.h),r=rightLocal(this.F,p.h),side=.27*p.scale,fw=.34*p.scale,ph=frac(this.t*2.05+p.role*.27);
  b.u=p.u+c*fw+r[0]*side;b.v=p.v+s*fw+r[1]*side;b.h=b.r+(.86*p.scale-b.r)*(1-2*ph)*(1-2*ph);b.vu=p.vu;b.vv=p.vv;b.vh=0;p.handT='dribble';}
 pass(a,m){const b=this.ball,bounce=this.rng()<.22,lead=[m.u+m.vu*.35,m.v+m.vv*.35],d=hyp(lead[0]-b.u,lead[1]-b.v),T=.18+d/10.5;b.h=1.15;b.owner=null;b.lastTeam=a.team;b.last=a;setAct(a,'pass',.35);a.handT=null;a.noTouch=.4;this.target=m;this.events.pass++;
  if(bounce)launch(b,this.t,[b.u+(lead[0]-b.u)*.62,b.v+(lead[1]-b.v)*.62,b.r],T*.62),b.path.bounce=[lead[0],lead[1],1.0,T*.5];else launch(b,this.t,[lead[0],lead[1],1.12],T);
  this.state='pass';this.passFrom=a;
  // A defender close to the lane may read it.
  this.stealer=null;for(const d of this.team(1-a.team))if(segDist(d,a,m)<.7&&this.rng()<.16){this.stealer=d;break;}
 }
 updPlay(dt){const F=this.F,b=this.ball,rng=this.rng,O=this.off,ad=this.dir[O],h=this.hoop(O);this.clock-=dt;
  if(this.state==='pass'){this.updPass(dt);return;}
  const o=b.owner;if(!o){this.state='loose';return;}
  for(const p of this.team(O))if(p!==o){p.reSpot=(p.reSpot??(2+rng()*4))-dt;if(p.reSpot<=0){p.reSpot=2.5+rng()*4;p.spot=Math.floor(rng()*3);}const s=this.spot(p);let u=s[0],v=s[1];if(o.u*ad<-1)u=ad*Math.max(ad*u*.5,2);goTo(p,u,v,o.u*ad<0?5.5:3.2);p.face=Math.atan2(b.v-p.v,b.u-p.u);}
  const toHoop=hyp(h-o.u,o.v);o.face=null;
  if(o.drive){goTo(o,h-ad*.9,clamp(o.v*.3,-1,1),5.2);this.dribble(o);if(toHoop<2.1){o.drive=false;this.shoot(o,true);}return;}
  if(o.u*ad<.5){goTo(o,ad*4,o.v*.5,5);this.dribble(o);return;}
  const s=this.spot(o),jit=Math.sin(this.t*.7+o.role)*1.2;goTo(o,s[0],s[1]+jit,2.4);this.dribble(o);o.face=Math.atan2(-o.v,h-o.u);
  o.decide=(o.decide??(1+rng()))-dt;
  if(o.decide<=0||this.clock<2.5){o.decide=.9+rng()*1.4;const r=rng();
   if(this.clock<2.5||(toHoop<7.4&&r<.26))this.shoot(o,toHoop<2.3);
   else if(r<.4&&toHoop<9)o.drive=true;
   else{const opts=this.team(O).filter(p=>p!==o);let best=null,bs=-1e9;for(const p of opts){const open=Math.min(...this.team(1-O).map(d=>dist(d,p)));const sc=open+rng()*1.8-(dist(p,o)>11?3:0);if(sc>bs){bs=sc;best=p;}}this.pass(o,best);}}
 }
 updPass(dt){const b=this.ball,m=this.target,t=stepPath(b,this.t),p=b.path;
  if(this.stealer){const s=this.stealer;goTo(s,b.u+b.vu*.15,b.v+b.vv*.15,6);if(hyp(s.u-b.u,s.v-b.v)<.75&&b.h<2){this.events.steal++;this.catchBall(s);return;}}
  goTo(m,m.u+(b.u-m.u)*.25,m.v+(b.v-m.v)*.25,2.5);m.face=Math.atan2(b.v-m.v,b.u-m.u);
  if(t>=p.T){if(p.bounce){const q=p.bounce;b.path=null;b.h=b.r;launch(b,this.t,[q[0],q[1],q[2]],q[3]);return;}
   if(hyp(m.u-b.u,m.v-b.v)<1.3)this.catchBall(m);else{b.path=null;this.state='loose';}}
 }
 catchBall(p){const b=this.ball;b.path=null;b.owner=p;b.lastTeam=p.team;b.last=p;p.decide=.5+this.rng()*1.2;p.drive=false;
  if(p.team!==this.off){this.off=p.team;this.clock=24;}this.state='play';this.stealer=null;}
 shoot(o,layup){const F=this.F,b=this.ball,h=this.hoop(o.team),d=hyp(h-o.u,o.v);this.events.shot++;this.state='shot';this.shooter=o;o.drive=false;o.handT='shoot';setAct(o,layup?'layup':'shoot',.95);o.face=Math.atan2(-o.v,h-o.u);
  const p=layup?.6:d<6.2?.45:.36;this.made=this.rng()<p;this.shotAt=this.t;this.layup=layup;goTo(o,o.u+(layup?Math.sign(h-o.u)*.6:0),o.v,layup?2:0);
  b.owner=null;b.lastTeam=o.team;b.last=o;}
 updBall(dt){const F=this.F,b=this.ball,rng=this.rng,O=this.off,ad=this.dir[O],h=this.hoop(O),rim=F.rimH;
  if(this.state==='shot'){const o=this.shooter,e=this.t-this.shotAt;
   if(e<.22){this.hold(o,'shoot');return;}if(e<.42){if(e-dt<.22)jump(o,this.layup?3.1:2.7);const c=Math.cos(o.h),s=Math.sin(o.h);b.u=o.u+c*.22;b.v=o.v+s*.22;b.h=2.28+o.jumpH;return;}
   if(!b.path){o.handT=null;const d=hyp(h-b.u,b.v),T=.55+d*.07;if(this.made)launch(b,this.t,[h,0,rim+.13],T);else{const a=rng()*TAU;launch(b,this.t,[h+Math.cos(a)*.33,Math.sin(a)*.33,rim+.12],T);}this.flightEnd=this.t+b.path.T;}
   stepPath(b,this.t);for(const p of this.players)if(p!==o)this.crash(p,h,ad);
   if(this.t>=this.flightEnd){if(this.made){this.events.made++;this.score[O]+=hyp(h-o.u,o.v)>6.2?3:2;b.path=null;b.u=h;b.v=0;b.h=rim-.1;b.vu=-ad*.4;b.vv=0;b.vh=-1.5;this.state='made';this.timer=0;}
    else{b.path=null;const out=Math.atan2(b.v,b.u-h)+(rng()-.5)*1.6,s=1.4+rng()*2.6;b.vu=Math.cos(out)*s;b.vv=Math.sin(out)*s;b.vh=1.5+rng()*2.2;this.state='loose';this.timer=0;}}
   return;}
  freeBall(b,dt,.74,.92,.8);
  if(Math.abs(b.u)>F.L/2+.4||Math.abs(b.v)>F.W/2+.4){const t=b.lastTeam===0?1:0;this.inboundSide(t,b);return;}
  if(this.state==='made'){for(const p of this.team(O))goTo(p,p.u-ad*.6,p.v,3);if(this.timer>1.1)this.inbound(1-O,false);return;}
  // Rebound: bigs crash, others box out / get back; nearest goes for it.
  let best=null,bt=1e9;for(const p of this.players){const q=dist(p,b);if(q<bt){bt=q;best=p;}}
  for(const p of this.players){if(p===best){goTo(p,b.u,b.v,6);p.face=Math.atan2(b.v-p.v,b.u-p.u);if(bt<1.6&&b.h>2&&b.h<3.6&&b.vh<1)jump(p,2.8);}else this.crash(p,h,ad);}
  for(const p of this.players)if(p.noTouch<=0&&dist(p,b)<.8&&b.h<2.15+p.jumpH*1.1){this.events.rebound++;setAct(p,'catch',.4);this.catchBall(p);if(p.team===O)this.clock=14;return;}
 }
 crash(p,h,ad){const big=p.role>=3;if(big)goTo(p,h-ad*(1.6+(p.team===this.off?.2:-.4)),(p.role===3?-1.4:1.4)*(p.team===this.off?1:.8),4.5);else if(p.role===0)goTo(p,h-ad*8,0,3.5);else goTo(p,h-ad*(4.6+p.role),(p.role===1?-1:1)*3.5,3.5);p.face=Math.atan2(this.ball.v-p.v,this.ball.u-p.u);}
 inboundSide(team,b){const F=this.F;this.off=team;this.state='inbound';this.timer=0;this.clock=24;this.events.inbound++;const ad=this.dir[team];this.inbounder=this.team(team)[2];this.receiverP=this.team(team)[0];b.path=null;b.owner=this.inbounder;b.vu=b.vv=b.vh=0;}
}

/* ================= VOLLEYBALL ================= */
const ZONES=[[7.0,3.0],[2.0,3.0],[2.0,0],[2.0,-3.0],[7.0,-3.0],[7.0,0]];// zone 1..6: [from net, lateral]
class Volleyball{
 constructor(F,seed,kits){this.F=F;this.rng=M.rng(seed);this.t=0;this.ball=ball(.105,'#e8cf55');this.players=[];this.side=[-1,1];this.score=[0,0];this.events={serve:0,pass:0,set:0,spike:0,block:0,dig:0,point:0,fault:0};
  const nums=[[1,4,7,9,12,16],[2,3,5,8,11,14]];
  for(let t=0;t<2;t++)for(let i=0;i<6;i++){const a=athlete({team:t,idx:i,number:nums[t][i],accel:8.5,turn:9});dress(a,kits[t],this.rng);a.pads=true;this.players.push(a);}
  this.rot=[[0,1,2,3,4,5],[0,1,2,3,4,5]];this.people=this.players;this.server=this.rng()<.5?0:1;this.contacts=[];this.touches=[0,0];
  for(const p of this.players){const q=this.zonePos(p.team,this.zoneOf(p));p.u=q[0];p.v=q[1];p.h=p.team===0?0:Math.PI;}
  this.pre();
 }
 zoneOf(p){return this.rot[p.team].indexOf(p.idx)+1;}
 inZone(t,z){return this.players[t*6+this.rot[t][z-1]];}
 zonePos(t,z,dn,lat){const s=this.side[t],q=ZONES[z-1];return[s*(dn??q[0]),s*(lat??q[1])];}
 pre(){this.state='pre';this.timer=0;this.contacts=[];this.touches=[0,0];const b=this.ball;b.path=null;b.owner=this.inZone(this.server,1);this.holdBall(b.owner);this.rally=0;}
 rotate(t){const r=this.rot[t];this.rot[t]=[r[1],r[2],r[3],r[4],r[5],r[0]];}
 // Base positions: receiving W, serving team at the net; defence vs attack.
 base(p){const t=p.team,z=this.zoneOf(p),front=z>=2&&z<=4,s=this.side[t],b=this.ball;
  if(this.state==='pre'||this.state==='serve'){if(t===this.server){if(z===1)return null;return this.zonePos(t,z,front?1.1:6.2);}return this.zonePos(t,z,front?3.6:6.8,ZONES[z-1][1]*1.05);}
  const ourBall=b.path&&Math.sign(b.path.toU??b.u)===s;
  if(ourBall)return this.zonePos(t,z,front?2.6:5.6);
  return this.zonePos(t,z,front?.75:6.6,front?ZONES[z-1][1]*.9:ZONES[z-1][1]*1.1);
 }
 update(dt){this.t+=dt;this.timer+=dt;const F=this.F,b=this.ball,rng=this.rng;for(const p of this.players)p.handT=null;
  if(this.state==='rally'&&this.timer>25){this.state='dead';this.timer=0;b.path=null;this.point(rng()<.5?0:1);}
  for(const p of this.players){if(p.busy)continue;const q=this.base(p);if(q){goTo(p,q[0],q[1],3.6);p.face=Math.atan2(b.v-p.v,b.u-p.u);}}
  if(this.state==='pre'){const s=this.inZone(this.server,1),sd=this.side[this.server];goTo(s,sd*9.9,sd*2.4,3);s.face=sd>0?Math.PI:0;s.busy=true;this.holdBall(s);
   if(this.timer>2.6&&dist(s,{u:sd*9.9,v:sd*2.4})<.4){this.state='serve';this.timer=0;setAct(s,'serve',1.35);b.owner=null;launchApex(b,this.t,[b.u+Math.cos(s.h)*.3,b.v+Math.sin(s.h)*.3,2.62],3.25);this.toss=s;}}
  else if(this.state==='serve'){const s=this.toss;s.face=this.side[s.team]>0?Math.PI:0;const t=stepPath(b,this.t);if(t>=b.path.T){this.events.serve++;this.send(s,'serve');s.busy=false;}}
  else if(this.state==='rally')this.updRally(dt);
  else if(this.state==='dead'){freeBall(b,dt,.6,.7,2);if(Math.abs(b.u)>F.L/2+5||Math.abs(b.v)>F.W/2+4){b.vu=b.vv=0;b.u=clamp(b.u,-F.L/2-5,F.L/2+5);b.v=clamp(b.v,-F.W/2-4,F.W/2+4);}if(this.timer>2.4){for(const p of this.players)p.busy=false;this.pre();}}
  for(const p of this.players)move(p,dt);
  separate(this.players,.7);
  for(const p of this.players){const s=this.side[p.team];if(p.u*s<.15)p.u=s*.15;}
  if(this.state==='pre'&&b.owner)this.holdBall(b.owner);
 }
 holdBall(p){const b=this.ball,c=Math.cos(p.h),s=Math.sin(p.h),r=rightLocal(this.F,p.h);b.u=p.u+(c*.32-r[0]*.08)*p.scale;b.v=p.v+(s*.32-r[1]*.08)*p.scale;b.h=1.05*p.scale+p.jumpH;b.vu=b.vv=b.vh=0;p.handT='hold';}
 // Send the ball from a contact to the other side (or within own side).
 send(p,kind){const F=this.F,b=this.ball,rng=this.rng,t=p.team,s=this.side[t],o=1-t,os=this.side[o];this.state='rally';this.rally++;
  let to,apex=null,T=null,fault=false;
  if(kind==='serve'){const r=rng();if(r<.04){to=[os*1.2,(rng()*2-1)*3,b.r];apex=F.netH-.25;fault=true;}else if(r<.08){to=[os*(9.4+rng()*1.2),(rng()*2-1)*3.5,b.r];apex=F.netH+1.6;fault=true;}else{to=[os*(3+rng()*5.6),(rng()*2-1)*4.1,b.r];apex=F.netH+.7+rng()*1.6;}p.handT=null;}
  else if(kind==='spike'){const r=rng();this.events.spike++;
   if(r<.07){to=[os*(9.6+rng()*1.5),(rng()*2-1)*4,b.r];T=.45;fault=true;}else if(r<.12){to=[os*.4,b.v,F.netH*.6];T=.18;fault=true;}
   else if(r<.27){to=[os*(1.5+rng()*2.5),(rng()*2-1)*3.8,b.r];apex=F.netH+1.0;kind='tip';}
   else{to=[os*(2+rng()*6.5),(rng()*2-1)*4.2,b.r];T=hyp(to[0]-b.u,to[1]-b.v)/(15+rng()*6);
    // Keep a hit clear of the tape: slow the flight (more arc) until it passes.
    for(let k=0;k<12;k++){const tx=Math.abs(b.u)/Math.abs((to[0]-b.u)/T),hx=b.h+((to[2]-b.h+.5*G*T*T)/T)*tx-.5*G*tx*tx;if(hx>F.netH+b.r+.12)break;T*=1.12;}}
   // Block at the net from the opponents' front row.
   const blockers=this.players.filter(q=>q.team===o&&this.zoneOf(q)>=2&&this.zoneOf(q)<=4&&q.jumpH>.15&&Math.abs(q.v-b.v)<1.3);
   if(kind==='spike'&&!fault&&blockers.length&&rng()<.2){this.events.block++;to=[s*(.6+rng()*2.4),b.v+(rng()*2-1)*1.5,b.r];T=.5;this.blocked=true;}}
  else if(kind==='free'){to=[os*(4+rng()*4),(rng()*2-1)*3,b.r];apex=4.2;}
  if(T)launch(b,this.t,to,T);else launchApex(b,this.t,to,apex);
  b.lastTeam=t;b.last=p;b.path.toU=to[0];this.touches[t]=0;this.touches[o]=0;this.netChecked=false;this.timer=0;
  this.contacts=[];const toSide=this.blocked?t:o;this.blocked=false;
  if(!fault)this.plan(toSide,kind);
 }
 // Find the receiver of the incoming ball and the first contact point.
 plan(t,kind){const F=this.F,b=this.ball,rng=this.rng,s=this.side[t],hc=kind==='spike'||kind==='block'?.75:.85;
  const p=b.path,a=-.5*G,bq=p.v0[2],c=p.p0[2]-hc,disc=bq*bq-4*a*c;if(disc<0)return;const tc=(-bq-Math.sqrt(disc))/(2*a),q=pathAt(b,tc,[0,0,0]);
  if(q[0]*s<0||Math.abs(q[0])>F.L/2+.3||Math.abs(q[1])>F.W/2+.3)return;
  let best=null,bt=1e9;for(const pl of this.players)if(pl.team===t){const d=hyp(pl.u-q[0],pl.v-q[1]);if(d<bt){bt=d;best=pl;}}
  const reach=bt/6<=tc+(kind==='spike'?.3:.15);const prob=kind==='serve'?.9:kind==='spike'?.58:kind==='tip'?.72:.95;
  if(reach&&rng()<prob)this.schedule(best,p.t0+tc,q,this.touches[t]===0?(kind==='spike'?'dig':'pass'):'pass');
 }
 schedule(p,time,q,type){const s=this.side[p.team];p.busy=true;this.contacts.push({p,time,q,type});const back=type==='set'?.12:.42;goTo(p,q[0]+s*back,q[1],6);p.face=s>0?Math.PI:0;}
 updRally(dt){const F=this.F,b=this.ball,rng=this.rng,t=stepPath(b,this.t),now=this.t;
  for(const c of this.contacts){const p=c.p,s=this.side[p.team];
   if(c.type==='spike'){const lead=c.time-now;if(lead<.46&&lead>.3&&p.jumpH<=0){jump(p,3.3);setAct(p,'spike',.95);}if(lead>1.05)goTo(p,s*3.7,c.q[1]*1.08,4);else goTo(p,c.q[0]+s*.25,c.q[1],5.5);p.face=s>0?Math.PI:0;}
   else{const back=c.type==='set'?.12:.42;goTo(p,c.q[0]+s*back,c.q[1],6.5);p.crouch=c.type==='set'?0:.14;}}
  for(const bl of this.blockers||[]){const lead=this.blockTime-now;goTo(bl.p,this.side[bl.p.team]*.45,bl.v,4);if(lead<.42&&lead>.25&&bl.p.jumpH<=0){jump(bl.p,2.9);setAct(bl.p,'block',.9);}}
  const c=this.contacts[0];
  if(c&&now>=c.time){this.contacts.shift();this.touch(c);return;}
  // Net: ball crossing the plane under the tape falls back.
  if(!this.netChecked&&b.path&&Math.sign(b.u)!==Math.sign(b.path.p0[0])&&Math.abs(b.path.p0[0])>.05){this.netChecked=true;if(b.h<F.netH+b.r){this.events.fault++;const pr=b.path.p0;b.path=null;b.vu=-b.vu*.15;b.vv*=.3;b.vh=-.5;this.state='dead';this.timer=-.9;this.point(1-b.lastTeam);return;}}
  if(b.h<=b.r+.005&&t>.1){b.path=null;b.vh=Math.abs(b.vh)*.45;b.vu*=.55;b.vv*=.55;b.h=b.r+.01;const inside=Math.abs(b.u)<=F.L/2+.05&&Math.abs(b.v)<=F.W/2+.05,landSide=b.u<0?0:1;const win=inside?1-landSide:1-b.lastTeam;this.state='dead';this.timer=0;this.point(win);}
 }
 touch(c){const F=this.F,b=this.ball,rng=this.rng,p=c.p,t=p.team,s=this.side[t];p.busy=false;p.crouch=0;this.touches[t]++;b.last=p;b.lastTeam=t;
  const n=this.touches[t];
  if(c.type==='spike'){p.busy=false;this.send(p,'spike');if(this.blockers)for(const q of this.blockers)q.p.busy=false;this.blockers=null;return;}
  if(n>=3||c.type==='dig'&&rng()<.12||c.type==='pass'&&n===2&&rng()<.1){setAct(p,n>=3?'bump':'set',.45);this.send(p,'free');return;}
  if(n===1){setAct(p,'bump',.5);this.events[c.type==='dig'?'dig':'pass']++;
   let setter=this.inZone(t,2);if(setter===p)setter=this.inZone(t,3);const good=c.type==='dig'?.55:.85,err=rng()<good?.5:2.2,to=[s*(.9+rng()*err*.5),s*(1.0)+(rng()*2-1)*err,2.3];
   launchApex(b,this.now(),to,3.6+rng()*1.1);b.path.toU=s*1;this.netChecked=true;
   this.contacts=[{p:setter,time:b.path.t0+b.path.T,q:to,type:'set'}];setter.busy=true;return;}
  if(n===2){setAct(p,'set',.45);this.events.set++;const opts=[4,3,2].map(z=>this.inZone(t,z)).filter(q=>q!==p);const hitter=pick(rng,opts.concat(opts[0]));const middle=this.zoneOf(hitter)===3,lat=middle?.3*s:this.zoneOf(hitter)===4?-3.2*s:3.2*s;
   const to=[s*1.0,lat,3.02];launchApex(b,this.now(),to,middle?3.55:4.4);b.path.toU=s;this.netChecked=true;
   this.contacts=[{p:hitter,time:b.path.t0+b.path.T,q:to,type:'spike'}];hitter.busy=true;goTo(hitter,s*3.6,lat*1.05,3);
   // Opponent front row reads the set and closes the block.
   const o=1-t,front=[2,3,4].map(z=>this.inZone(o,z)).sort((a,q)=>Math.abs(a.v-lat)-Math.abs(q.v-lat)).slice(0,middle?1:2);this.blockTime=b.path.t0+b.path.T;this.blockers=front.map((q,i)=>({p:q,v:lat+(i?(lat>0?-.6:.6):0)}));for(const q of front)q.busy=true;
   return;}
 }
 now(){return this.t;}
 point(win){const F=this.F;this.score[win]++;this.events.point++;this.contacts=[];if(this.blockers)for(const q of this.blockers)q.p.busy=false;this.blockers=null;for(const p of this.players){p.busy=false;p.crouch=0;}
  if(win!==this.server){this.rotate(win);this.server=win;}
  for(const p of this.players)if(p.team===win&&this.rng()<.5)setAct(p,'cheer',1.2);
  if(this.score[0]>=25&&this.score[0]-this.score[1]>=2||this.score[1]>=25&&this.score[1]-this.score[0]>=2)this.score=[0,0];
 }
}

/* ---------- rendering ---------- */
function loft(profile,n=14){const g=new Y.Geo.Geometry(),rings=profile.map(([y,rx,rz])=>Array.from({length:n},(_,j)=>{let a=j/n*TAU,c=Math.cos(a),s=Math.sin(a);return[Math.sign(c)*Math.pow(Math.abs(c),.55)*rx,y,Math.sign(s)*Math.pow(Math.abs(s),.55)*rz]}));for(let i=1;i<rings.length;i++)for(let j=0;j<n;j++){let k=(j+1)%n;g.quad(rings[i-1][j],rings[i][j],rings[i][k],rings[i-1][k]);}for(let j=0;j<n;j++){let k=(j+1)%n;g.tri([0,profile[0][0],0],rings[0][j],rings[0][k]);g.tri([0,profile.at(-1)[0],0],rings.at(-1)[k],rings.at(-1)[j]);}return g;}
function hairCap(){const g=new Y.Geo.Geometry(),n=14,m=6;for(let j=0;j<m;j++)for(let k=0;k<n;k++){let at=(a,b)=>{let t=b/n*TAU,p=a/m*Math.PI*(.47-.12*Math.sin(t));return[Math.sin(p)*Math.cos(t),Math.cos(p),Math.sin(p)*Math.sin(t)]},a=at(j,k),b=at(j+1,k),c=at(j+1,k+1),d=at(j,k+1);g.quad(a,b,c,d);}return g;}
function indexGeometry(g){const unique=[],ind=[],map=new Map();for(let i=0;i<g.v.length;i+=8){const v=g.v.slice(i,i+8),key=v.map(x=>Math.round(x*1e7)).join(','),old=map.get(key);if(old!==undefined)ind.push(old);else{map.set(key,unique.length/8);ind.push(unique.length/8);unique.push(...v);}}return{vertices:new Float32Array(unique),indices:new Uint16Array(ind)};}
function fillFrustum(m,out){for(let i=0;i<6;i++){const p=out[i],b=i>>1,s=i%2===0?1:-1;for(let j=0;j<4;j++)p[j]=m[3+j*4]+s*m[b+j*4];const n=Math.hypot(p[0],p[1],p[2]);for(let j=0;j<4;j++)p[j]/=n;}return out;}
const DIGITS=['abcdef','bc','abged','abgcd','fgbc','afgcd','afgedc','abc','abcdefg','abcdfg'];
const SEG={a:[0,1,1],b:[1,.5,0],c:[1,-.5,0],d:[0,-1,1],e:[-1,-.5,0],f:[-1,.5,0],g:[0,0,1]};
const NET=C('#d9dbd0'),POST=C('#f1f1ea'),SHOE_SOLE=C('#e3e1d6');
function ik(a,b,l1,l2,pole,out){let dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,L=hyp(dx,dy,dz)||1e-4;const ux=dx/L,uy=dy/L,uz=dz/L;L=clamp(L,Math.abs(l1-l2)+.01,l1+l2-.002);const al=(l1*l1-l2*l2+L*L)/(2*L),hh=Math.sqrt(Math.max(0,l1*l1-al*al));let px=pole[0],py=pole[1],pz=pole[2];const d=px*ux+py*uy+pz*uz;px-=ux*d;py-=uy*d;pz-=uz*d;const pl=hyp(px,py,pz)||1;out.x=a.x+ux*al+px/pl*hh;out.y=a.y+uy*al+py/pl*hh;out.z=a.z+uz*al+pz/pl*hh;return out;}

class Matches{
 constructor(engine,campus,state){this.engine=engine;this.state=state;this.motion=matchMedia('(prefers-reduced-motion: reduce)');this.pending=0;this.animate=false;this.active=false;this.mask=0;this.gpu=false;this.version=0;this.disposed=false;this.mainPlanes=Array.from({length:6},()=>[0,0,0,0]);this.refPlanes=Array.from({length:6},()=>[0,0,0,0]);
  // Keep games across context recovery without putting functions into enumerable state snapshots.
  if(!state.wusiMatches340)Object.defineProperty(state,'wusiMatches340',{value:createGames(),writable:true,configurable:true});this.games=state.wusiMatches340;this.routes=this.games.map(g=>g.F);
  let people=0,balls=0;for(const g of this.games){people+=g.people.length;balls++;}
  const caps={round:people*8+balls*2+16,coat:people*2+8,limb:people*14+8,shoe:people*4+8,hair:people+4,box:people*16+260};
  this.meshes=new Map();for(const [key,g] of [['round',Y.Geo.sphere(12,8)],['coat',loft([[-.5,.41,.40],[-.43,.48,.48],[.32,.5,.5],[.46,.44,.44],[.5,.36,.38]])],['limb',loft([[0,.42,.42],[.05,.50,.50],[.88,.41,.41],[1,.30,.30]],10)],['shoe',loft([[-.5,.34,.35],[-.32,.50,.50],[.30,.47,.48],[.5,.33,.39]],10)],['hair',hairCap()],['box',Y.Geo.box()]])this.meshes.set(key,{...indexGeometry(g),cap:caps[key],data:new Float32Array(caps[key]*28),ranges:this.games.map(()=>({start:0,count:0})),shadowVAOs:[],shadowStarts:[],count:0,buffer:null,vao:null});
  this.metrics={people,games:this.games.length,poseBuilds:0,uploads:0,uploadedBytes:0,mainCalls:0,shadowCalls:0,instances:0,triangles:0};
 }
 setMotion(dt,enabled){this.pending=Math.min(.16,Math.max(0,dt));this.animate=enabled&&!this.motion.matches;}
 prepare(vp,refVP,state=this.state){this.state=state;const dt=this.pending;this.pending=0;this.active=state.people!==false&&!state.isolate;if(!this.active){this.mask=0;return;}
  const planes=fillFrustum(vp,this.mainPlanes),ref=fillFrustum(refVP,this.refPlanes),eye=this.engine.camera&&this.engine.camera.eye;let mask=0;
  this.games.forEach((g,i)=>{const F=g.F;if(eye&&hyp(eye[0]-F.c[0],eye[1]-F.y,eye[2]-F.c[1])>1400)return;if(M.sphereVisible(planes,F.bound,F.boundRadius)||M.sphereVisible(ref,F.bound,F.boundRadius))mask|=1<<i;});
  if(!mask&&!this.mask)return;
  // Pause a match beyond both frusta. Returning resumes its last play and score.
  if(this.animate&&dt>0)for(let i=0;i<this.games.length;i++){
   if(!(mask&(1<<i)))continue;
   const game=this.games[i];
   for(let left=dt;left>1e-5;){const step=Math.min(left,1/45);game.update(step);left-=step;}
  }
  if(mask===this.mask&&!(this.animate&&dt>0)&&this.version)return;this.mask=mask;
  for(const m of this.meshes.values())m.count=0;
  this.games.forEach((g,i)=>{for(const m of this.meshes.values()){m.ranges[i].start=m.count;m.ranges[i].count=0;}if(mask&(1<<i)){for(const p of g.people)this.pose(p,g);this.drawBall(g);if(g.F.drawGoals)this.goals(g.F);}for(const m of this.meshes.values())m.ranges[i].count=m.count-m.ranges[i].start;});
  this.version++;this.metrics.poseBuilds++;this.metrics.instances=0;this.metrics.triangles=0;for(const m of this.meshes.values()){this.metrics.instances+=m.count;this.metrics.triangles+=m.count*m.indices.length/3;}this.uploadVersion=-1;
 }
 add(key,x,y,z,sx,sy,sz,color,fx,fz,pitch=0){const mesh=this.meshes.get(key);if(mesh.count>=mesh.cap)return;const o=mesh.count++*28,d=mesh.data,c=Math.cos(pitch),s=Math.sin(pitch);
  d[o]=fz*sx;d[o+1]=0;d[o+2]=-fx*sx;d[o+3]=0;d[o+4]=fx*s*sy;d[o+5]=c*sy;d[o+6]=fz*s*sy;d[o+7]=0;d[o+8]=fx*c*sz;d[o+9]=-s*sz;d[o+10]=fz*c*sz;d[o+11]=0;
  d[o+12]=x;d[o+13]=y;d[o+14]=z;d[o+15]=1;d[o+16]=color[0];d[o+17]=color[1];d[o+18]=color[2];d[o+19]=1;d[o+20]=MAT;d[o+21]=d[o+22]=d[o+23]=0;d[o+24]=d[o+25]=0;d[o+26]=d[o+27]=1;}
 // Body-local (+x toward the body's left, y up, z forward) to world; torso shear follows the lean.
 at(p,x,y,z,out){const q=p.root,k=p.scale,lz=z+p.lean*Math.max(0,y-p.hipY);out.x=q.x+(q.fz*x+q.fx*lz)*k;out.y=q.y+y*k;out.z=q.z+(-q.fx*x+q.fz*lz)*k;return out;}
 local(key,p,x,y,z,sx,sy,sz,col,pitch=0){const w=this.at(p,x,y,z,p.tmp),k=p.scale;this.add(key,w.x,w.y,w.z,sx*k,sy*k,sz*k,col,p.root.fx,p.root.fz,pitch);}
 segment(key,p,a,b,width,depth,col){const m=this.meshes.get(key);if(m.count>=m.cap)return;const o=m.count++*28,d=m.data,dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,L=hyp(dx,dy,dz)||1e-4,ux=dx/L,uy=dy/L,uz=dz/L;let rx=p.root.fz,ry=0,rz=-p.root.fx,dot=rx*ux+rz*uz;rx-=ux*dot;ry-=uy*dot;rz-=uz*dot;let rl=hyp(rx,ry,rz);if(rl<1e-3){rx=1;ry=0;rz=0;rl=1;}rx/=rl;ry/=rl;rz/=rl;const fx=ry*uz-rz*uy,fy=rz*ux-rx*uz,fz=rx*uy-ry*ux;
  d[o]=rx*width;d[o+1]=ry*width;d[o+2]=rz*width;d[o+3]=0;d[o+4]=dx;d[o+5]=dy;d[o+6]=dz;d[o+7]=0;d[o+8]=fx*depth;d[o+9]=fy*depth;d[o+10]=fz*depth;d[o+11]=0;d[o+12]=a.x;d[o+13]=a.y;d[o+14]=a.z;d[o+15]=1;d[o+16]=col[0];d[o+17]=col[1];d[o+18]=col[2];d[o+19]=1;d[o+20]=MAT;d[o+21]=d[o+22]=d[o+23]=d[o+24]=d[o+25]=0;d[o+26]=d[o+27]=1;}
 handTargets(p,g){// Action-specific hand positions in body-local metres; null keeps the run swing.
  const a=p.act,t=a?p.at/p.ad:0,H=p.hipY,b=g.ball,m=p.handT;
  if(m==='hold'||p.role==='GK'&&b.owner===p)return this.ballGrip(p,g);
  if(m==='dribble'&&b.owner===p){const loc=this.toBody(p,b),y=Math.max(H+.10,loc[1]+b.r/p.scale+.055),z=loc[2]-p.lean*(Math.max(0,y-H)-Math.max(0,loc[1]-H));return[null,[loc[0],y,z]];}
  if(a==='celebrate')return[[-.32,H+1.02,.12],[.32,H+1.02,.12]];
  if(a==='cheer')return[[-.28,H+.95,.2],[.28,H+.95,.2]];
  if(a==='throw')return t<.45?[[-.13,H+1.0,-.12],[.13,H+1.0,-.12]]:[[-.13,H+.8,.42],[.13,H+.8,.42]];
  if(a==='catch')return[[-.14,H+.55,.4],[.14,H+.55,.4]];
  if(a==='pass')return[[-.12,H+.42,.5],[.12,H+.42,.5]];
  if(a==='bump')return[[-.05,H+.12,.48],[.05,H+.12,.48]];
  if(a==='set')return[[-.12,H+.86,.16],[.12,H+.86,.16]];
  if(a==='block')return[[-.2,H+1.16,.16],[.2,H+1.16,.16]];
  if(a==='spike')return t<.45?[[-.15,H+1.05,.3],[.26,H+.95,-.28]]:t<.62?[[-.2,H+.6,.3],[.12,H+1.1,.32]]:[[-.2,H+.3,.25],[.18,H+.25,.35]];
  if(a==='serve')return t<.5?[[-.08,H+(t<.25?.4:1.0),.35],[.2,H+.55,.1]]:t<.7?[[-.15,H+.5,.3],[.22,H+1.0,-.18]]:[[-.15,H+.4,.3],[.14,H+1.05,.36]];
  if(a==='shoot'||a==='layup')return[[-.08,H+.95,.22],[.1,H+1.02,t>.5?.42:.2]];
  if(m==='overhead')return[[-.12,H+1.08,0],[.12,H+1.08,0]];
  if(m==='shoot')return[[-.14,H+.42,.34],[.14,H+.42,.34]];
  if(p.ready)return[[-.17,H+.22,.36],[.17,H+.22,.36]];
  return null;
 }
 ballGrip(p,g){
  const b=g.ball,loc=this.toBody(p,b),r=b.r/p.scale+.035,y=loc[1]+.02,z=loc[2]-p.lean*(Math.max(0,y-p.hipY)-Math.max(0,loc[1]-p.hipY));
  return[[-r+loc[0],y,z],[r+loc[0],y,z]];
 }
 // Invert at(), including body scale and its lean shear. This is also used by
 // the dribble hand, whose free-flight phase must not stretch the arm to floor.
 toBody(p,b){const F=p._F,w=F.toW(b.u,b.v),q=p.root,k=p.scale,dx=w[0]-q.x,dz=w[1]-q.z,y=(F.y+b.h-q.y)/k;return[(q.fz*dx-q.fx*dz)/k,y,(q.fx*dx+q.fz*dz)/k-p.lean*Math.max(0,y-p.hipY)];}
 pose(p,g){const F=g.F;p._F=F;const w=F.toW(p.u,p.v),f=F.dirW(Math.cos(p.h),Math.sin(p.h)),q=p.root,k=p.scale,kit=p.kit,skin=p.skin,run=clamp((p.speed-1.8)/3.4,0,1),amp=clamp(p.speed/1.1,0,1);
  const vball=g instanceof Volleyball;p.ready=vball&&!p.act&&p.jumpH<=0&&p.speed<2.2&&(g.state==='rally'||g.state==='serve')&&!p.handT;
  const crouch=p.crouch+(p.act==='bump'?.18:p.act==='set'?.06:0)+(p.ready?.1:0);
  p.lean=.05+.16*run+(crouch>.05?.2:0)+(p.act==='kick'?.05:0);
  const bob=(run*.035+(1-run)*.012*amp)*Math.cos(TAU*2*p.cycle),H=(.865-.035*run-crouch);p.hipY=H;
  q.x=w[0];q.z=w[1];q.fx=f[0];q.fz=f[1];q.y=F.y+p.jumpH+bob*(p.jumpH>0?0:1);
  const rx=f[1],rz=-f[0];
  // Gait direction follows the velocity, so side steps and backpedals read correctly.
  let gx=f[0],gz=f[1];if(p.speed>.25){const gv=F.dirW(p.vu/p.speed,p.vv/p.speed);gx=gv[0];gz=gv[1];}
  const stance=lerp(.62,.32,run),Lc=p.stride,air=p.jumpH>0;
  // Torso, kit and number.
  this.local('coat',p,0,H+.06,0,.34,.22,.24,kit.shorts,p.lean*.5);
  this.local('coat',p,0,H+.32,-.012,.42,.47,.255,kit.shirt,p.lean);
  if(p.number){const s=String(p.number),dw=.088,dh=.15,gap=.032,tw=s.length*dw+(s.length-1)*gap;for(let i=0;i<s.length;i++){const cx=-tw/2+dw/2+i*(dw+gap);for(const ch of DIGITS[+s[i]]){const [sx,sy,hor]=SEG[ch];this.local('box',p,-(cx+sx*dw/2),H+.37+sy*dh/2,-.143,hor?dw*.86:.02,hor?.02:dh*.46,.012,kit.num,p.lean);}}}
  this.local('round',p,0,H+.585,0,.06,.07,.06,skin,p.lean);
  this.local('round',p,0,H+.755,.012,.122,.158,.118,skin,p.lean);
  this.local('hair',p,0,H+.76,.004,.13,.168,.127,p.hair,p.lean);
  this.local('round',p,0,H+.74,.128,.022,.03,.028,skin,p.lean);
  for(const sd of[-1,1])this.local('round',p,sd*.042,H+.778,.112,.012,.012,.008,EYE,p.lean);
  // Legs.
  const kickT=p.act==='kick'?p.at/p.ad:-1;
  for(let i=0;i<2;i++){const side=i?1:-1,hip=this.at(p,side*.095,H,0,p.hip[i]),ft=p.foot[i];let lf,lift;
   if(air){lf=.05*side;lift=p.jumpH+.04+.16*Math.min(1,p.jumpH*4);}
   else if(kickT>=0&&i===1){const s=kickT;if(s<.4){lf=-.42*smooth(s/.4);lift=.22*smooth(s/.4);}else if(s<.62){const u=(s-.4)/.22;lf=lerp(-.42,.58,smooth(u));lift=lerp(.22,.36,u);}else{const u=(s-.62)/.38;lf=lerp(.58,.12,smooth(u));lift=.36*(1-smooth(u));}}
   else if(kickT>=0){lf=.14;lift=0;}
   else{const ph=frac(p.cycle+i*.5);if(ph<stance){lf=Lc*stance*(.5-ph/stance);lift=0;}else{const u=(ph-stance)/(1-stance);lf=Lc*stance*(-.5+smooth(u));lift=(.06+.24*run)*Math.sin(Math.PI*u)*(u<.5?1.15:1);}lf*=amp;lift*=amp;const lim=.46*(1-crouch);lf=clamp(lf,-lim,lim);}
   const useG=!(kickT>=0)&&!air;const dx=useG?gx:f[0],dz=useG?gz:f[1];
   ft.x=q.x+dx*lf*k+rx*side*.1*k;ft.z=q.z+dz*lf*k+rz*side*.1*k;ft.y=F.y+.093*k+lift;
   const kn=ik(hip,ft,.445*k,.43*k,[f[0],0,f[1]],p.knee[i]);
   this.segment('limb',p,hip,kn,.165*k,.172*k,skin);
   const cuff=p.tmp2;cuff.x=hip.x+(kn.x-hip.x)*.5;cuff.y=hip.y+(kn.y-hip.y)*.5;cuff.z=hip.z+(kn.z-hip.z)*.5;this.segment('limb',p,{x:hip.x,y:hip.y+.04,z:hip.z},cuff,.205*k,.215*k,kit.shorts);
   this.segment('limb',p,kn,ft,.128*k,.138*k,skin);
   const sk={x:kn.x+(ft.x-kn.x)*.28,y:kn.y+(ft.y-kn.y)*.28,z:kn.z+(ft.z-kn.z)*.28};this.segment('limb',p,sk,ft,.142*k,.15*k,kit.socks);
   if(p.pads)this.add('round',kn.x+f[0]*.05,kn.y,kn.z+f[1]*.05,.075*k,.08*k,.07*k,kit.socks,f[0],f[1]);
   const sy=ft.y-.093*k;this.add('shoe',ft.x+f[0]*.04*k,sy+.03*k,ft.z+f[1]*.04*k,.118*k,.06*k,.27*k,SHOE_SOLE,f[0],f[1]);this.add('shoe',ft.x+f[0]*.038*k,sy+.075*k,ft.z+f[1]*.038*k,.11*k,.066*k,.25*k,kit.shoe,f[0],f[1]);
  }
  // Arms: running swing with elbow flexion, or IK to the action's hand targets.
  const targets=this.handTargets(p,g);
  for(let i=0;i<2;i++){const side=i?1:-1,sh=this.at(p,side*.205,H+.49,-.01,p.sh[i]),el=p.el[i],hd=p.hand[i];const tg=targets&&targets[i];
   if(tg){const t=this.at(p,tg[0],tg[1],tg[2],p.tmp);hd.x=t.x;hd.y=t.y;hd.z=t.z;ik(sh,hd,.27*k,.26*k,[-f[0]*.5+rx*side*.7,-.35,-f[1]*.5+rz*side*.7],el);}
   else{const ph=TAU*(p.cycle+(1-i)*.5),A=(.2+.5*run)*amp,th=A*Math.sin(ph),be=.3+1.05*run+(p.role==='GK'?.6:0);const out=.1+(p.role==='GK'?.35:0);
    let ux=-Math.cos(th)*0,uy=-Math.cos(th),uf=Math.sin(th);const ex=f[0]*uf+rx*side*out,ez=f[1]*uf+rz*side*out;el.x=sh.x+ex*.27*k;el.y=sh.y+uy*.27*k;el.z=sh.z+ez*.27*k;
    const nf=Math.cos(th),nu=Math.sin(th);const cb=Math.cos(be),sb=Math.sin(be);const dfw=uf*cb+nf*sb,dup=uy*cb+nu*sb;hd.x=el.x+(f[0]*dfw+rx*side*out*.5)*.26*k;hd.y=el.y+dup*.26*k;hd.z=el.z+(f[1]*dfw+rz*side*out*.5)*.26*k;}
   const tank=p.tank;if(!tank){const sl={x:sh.x+(el.x-sh.x)*.45,y:sh.y+(el.y-sh.y)*.45,z:sh.z+(el.z-sh.z)*.45};this.segment('limb',p,{x:sh.x,y:sh.y+.03,z:sh.z},sl,.15*k,.155*k,kit.shirt);}
   this.segment('limb',p,sh,el,.118*k,.122*k,p.gloves?kit.shirt:skin);this.segment('limb',p,el,hd,.096*k,.1*k,p.gloves?kit.shirt:skin);
   this.add('round',hd.x,hd.y-.02*k,hd.z,.045*k,.06*k,.035*k,p.gloves?kit.num:skin,f[0],f[1]);
  }
 }
 drawBall(g){const F=g.F,b=g.ball,w=F.toW(b.u,b.v),r=b.r;this.add('round',w[0],F.y+b.h,w[1],r,r,r,b.col,1,0);
  if(g instanceof Volleyball)this.add('round',w[0],F.y+b.h,w[1],r*1.004,r*.4,r*1.004,C('#2f5aa6'),1,0);
  if(g instanceof Basketball)this.add('round',w[0],F.y+b.h,w[1],r*1.004,r*.07,r*1.004,DARK,1,0);
 }
 goals(F){// Full-size 7.32 x 2.44 m goals with a light net at both ends of the inner pitch.
  for(const end of[-1,1]){const u0=end*F.L/2,depth=2.0,dir=F.dirW(1,0),side=F.dirW(0,1),fx=dir[0],fz=dir[1];
   const put=(u,v,y,su,sy,sv,col)=>{const w=F.toW(u,v);this.add('box',w[0],F.y+y,w[1],sv,sy,su,col,fx,fz);};
   for(const v of[-F.goalHalf,F.goalHalf]){put(u0+end*.06,v,1.22,.12,2.44,.12,POST);put(u0+end*depth,v,.85,.05,1.7,.05,NET);put(u0+end*depth/2,v,.03,depth,.04,.04,NET);
    for(let j=1;j<5;j++)put(u0+end*depth*j/5,v,1.22-j*.07,.02,2.3-j*.14,.02,NET);}
   put(u0+end*.06,0,2.38,.12,.12,F.goalHalf*2+.12,POST);put(u0+end*depth,0,1.7,.04,.04,F.goalHalf*2,NET);put(u0+end*depth,0,.03,.04,.04,F.goalHalf*2,NET);
   for(let j=-6;j<=6;j++){put(u0+end*depth,j*F.goalHalf/6.5,.85,.015,1.7,.015,NET);}
   for(let j=1;j<6;j++)put(u0+end*depth,0,j*.3,.015,.015,F.goalHalf*2,NET);
   for(let j=1;j<4;j++)put(u0+end*depth*j/4,0,2.42-.7*j/4,.015,.015,F.goalHalf*2,NET);
  }
 }
 ensureGPU(){return WP.ensureGPU.call(this);} shadowVAO(m,ri,start){return WP.shadowVAO.call(this,m,ri,start);} upload(){return WP.upload.call(this);}
 draw(vp,eye,pass){if(!this.active||!this.mask||this.disposed)return;this.ensureGPU();this.upload();const e=this.engine,g=e.gl;let calls=0,shadows=0;
  if(pass===0&&e.day>.01){const p=this.shadow;g.useProgram(p.p);e.uniform(p,'uVP',vp);e.uniform(p,'uSun',e.sun);e.uniform(p,'uResolution',[e.canvas.width,e.canvas.height]);e.uniform(p,'uHDR',e.hdr?1:0);e.uniform(p,'uOpacity',.23*e.day*(this.state.weather===1||this.state.weather===2?.40:1));g.enable(g.BLEND);g.blendFunc(g.SRC_ALPHA,g.ONE_MINUS_SRC_ALPHA);g.depthFunc(g.LESS);g.depthMask(true);
   this.games.forEach((gm,i)=>{if(!(this.mask&(1<<i)))return;const F=gm.F,depth=P.planeDepth(vp,F.shadowY+.007,F.c[0],F.c[1]);if(!depth)return;e.uniform(p,'uPlaneDepth',depth);e.uniform(p,'uGround',F.shadowY);for(let j=0;j<4;j++)e.uniform(p,'uClip'+j,F.clip[j]);for(const m of this.meshes.values()){const range=m.ranges[i];if(!range.count)continue;this.shadowVAO(m,i,range.start);g.drawElementsInstanced(g.TRIANGLES,m.indices.length,g.UNSIGNED_SHORT,0,range.count);shadows++;}});
   g.disable(g.BLEND);g.depthFunc(g.LEQUAL);}
  e.stateUniforms(e.main,vp,eye,pass);e.sampler(e.main,'uShadowMap',0,e.shadowTarget.tex);e.sampler(e.main,'uReflectionMap',1,pass===3?e.dummy:e.reflectTarget.tex);e.sampler(e.main,'uAtlas',2,e.atlas||e.dummy);e.sampler(e.main,'uMaterials',3,e.materials||e.dummy);
  for(const m of this.meshes.values())if(m.count){g.bindVertexArray(m.vao);g.drawElementsInstanced(g.TRIANGLES,m.indices.length,g.UNSIGNED_SHORT,0,m.count);calls++;}g.bindVertexArray(null);this.metrics[pass===3?'reflectionCalls':'mainCalls']=calls;this.metrics.shadowCalls=shadows;
 }
 view(i=0){const g=this.games[i],F=g.F,b=g.ball,w=F.toW(b.u*.6,b.v*.6),side=F.dirW(0,-1),dist=F.sport==='football'&&!F.small?62:F.sport==='football'?30:22;return{target:[w[0],F.y+1,w[1]],distance:dist,elevation:F.sport==='football'?.42:.36,yaw:Math.atan2(side[0],side[1])};}
 dispose(){if(this.disposed)return;WP.dispose.call(this);}
}
function createGames(){const fields=buildFields(),games=[];
 const fk=[{field:kit('#b3242c','#f4f2ea','#b3242c','#f6f3e8'),gk:kit('#2f9b56','#1d2b22','#2f9b56','#f1efe6','#f1efe6')},{field:kit('#f1f1ec','#1f3c78','#1f3c78','#1f3c78'),gk:kit('#e7a429','#2a2a2a','#e7a429','#202020','#202020')}];fk.ref=kit('#1c1d1f','#1c1d1f','#1c1d1f','#e8e8e0');
 const sk=[{field:kit('#f0c419','#1a3d7c','#f0c419','#1a3d7c'),gk:kit('#e2522f','#202020','#e2522f','#f2f2ea')},{field:kit('#5b2d86','#f1f1ec','#5b2d86','#f1f1ec'),gk:kit('#33a2c9','#202020','#33a2c9','#f2f2ea')}];
 const bk=[[kit('#8e1d23','#8e1d23','#f2f2ec','#f2f2ec','#f0f0ea'),kit('#f3f3ee','#f3f3ee','#f3f3ee','#203a72','#1d1d1d')],[kit('#1d5aa6','#1d5aa6','#f2f2ec','#f5f5ee'),kit('#e7b52f','#e7b52f','#f2f2ec','#3a2a64')],[kit('#2d7f4f','#2d7f4f','#f2f2ec','#f2f2ec'),kit('#2a2c30','#2a2c30','#2a2c30','#e8c64a')]];
 const vk=[[kit('#d6402f','#20242a','#f1f1ea','#f6f4ea','#f1f1ea'),kit('#1f62b4','#f1f1ea','#f1f1ea','#f6f4ea','#f1f1ea')],[kit('#16857d','#f1f1ea','#f1f1ea','#f6f4ea','#f1f1ea'),kit('#f08a24','#20242a','#f1f1ea','#20242a','#f1f1ea')]];
 let bi=0,vi=0,seed=540;
 for(const F of fields){if(F.sport==='football')games.push(new Football(F,seed++,F.small?sk:fk));else if(F.sport==='basketball')games.push(new Basketball(F,seed++,bk[bi++%bk.length]));else games.push(new Volleyball(F,seed++,vk[vi++%vk.length]));}
 return games;
}
function attach(w,m){const prep=w.prepare,draw=w.draw,disp=w.dispose,mot=w.setMotion;w.matches=m;
 w.prepare=function(vp,ref,st){prep.call(this,vp,ref,st);m.prepare(vp,ref,st);};
 w.draw=function(vp,eye,pass){draw.call(this,vp,eye,pass);m.draw(vp,eye,pass);};
 w.setMotion=function(dt,en){mot.call(this,dt,en);m.setMotion(dt,en);};
 w.dispose=function(){disp.call(this);m.dispose();};
 return w;}
const create=P.create;
P.create=function(e,c,s){const w=create(e,c,s);try{const m=new Matches(e,c,s);attach(w,m);Y.WusiMatches340.layer=m;Y.WusiMatches340.walkers=w;}catch(err){console.warn('五四操场比赛层未启用',err);}return w;};
Y.WusiMatches340={Football,Basketball,Volleyball,Matches,createGames,buildFields,move,attach};
})(typeof YY!=='undefined'?YY:globalThis.YY);
