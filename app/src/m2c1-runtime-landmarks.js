/* Consolidated M2c1 Stage-2 Landmark Builders (runtime_builder_data lazy modules):
   JingyuanGateGarden, BoyaWindows, LiMemorialCourt, KaiyuanXiezhiShape, HallStageRoof,
   HallCourtRoof, HonghuOfficeFront, IslandUpperPath, IslandEntryLamps, IslandEntrySteps,
   IslandBridgeStonework, and CentralLandmarks. */
(function(Y){'use strict';
const M=Y.M,G=Y.Geo,PI=Math.PI,TAU=2*PI;

// Shared helper: transform cube vertices into a geometry at center [x,y,z] or bounds [x0,x1,y0,y1,z0,z1]
function pushCube(g,cube,x,y,z,w,h,d){
 const v=cube.v;
 for(let i=0;i<v.length;i+=8)g.v.push(x+w*v[i],y+h*v[i+1],z+d*v[i+2],...v.slice(i+3,i+8));
}
function ringQuadStrip(g,rings,closed=true){
 for(let j=1;j<rings.length;j++){
  const a=rings[j-1],b=rings[j],n=a.length;
  for(let i=0;i<n;i++){const k=(i+1)%n;if(k===0&&!closed)break;g.quad(a[i],b[i],b[k],a[k]);}
 }
}

// --- 1. JingyuanGateGarden (ex jingyuan-gate-garden.js) ---
{
 function emitGarden(engine){
  const {centre,r}=Y.Jingyuan170Details.frame(),owner=170,rand=M.rng(1700424);
  const local=(x,y,z)=>[centre[0]+x*Math.cos(r)+z*Math.sin(r),y,centre[1]-x*Math.sin(r)+z*Math.cos(r)];
  const put=(label,g,x,y,z,scale,yaw,colour,material,part=0)=>engine.add('jingyuan6-west-'+label,g,M.transform(local(x,y,z),scale,r+yaw),colour,[material,owner,0,part],material===45?[0,-2,1,1]:[0,0,1,1]);
  const apron=new G.Geometry();
  apron.quad(...[[-130.239999,125.892],[-130.198486,127.592986],[-127.863166,127.111565],[-127.884655,125.892]].map(([x,z])=>[x,Y.Landscape42.elevation(x,z)+.12,z]));
  engine.add('site-walk-jingyuan-west-apron',apron,M.identity(),'#cbc7b7',[7,owner,0,0]);
  const plate=G.box();
  put('pier-plates',plate,-1.43,2.86,.471,[.42,.34,.032],0,'#b4a161',14,.7);
  put('pier-plates',plate,1.42,2.66,.471,[.34,.64,.032],0,'#a17c54',14,.7);
  const wood=new G.Geometry(),leaf=new G.Geometry(),petals=new G.Geometry();
  wood.plantSeasons=15;leaf.plantSeasons=7;petals.plantSeasons=1;
  const stem=(a,b,ra,rb)=>{
   const axis=M.norm(M.sub(b,a)),u=M.norm(M.cross(axis,Math.abs(axis[2])<.8?[0,0,1]:[1,0,0])),v=M.cross(axis,u),sides=[u,v,M.mul(u,-1),M.mul(v,-1)];
   for(let i=0;i<4;i++){const next=sides[(i+1)%4],here=sides[i];wood.quad(M.add(a,M.mul(here,ra)),M.add(a,M.mul(next,ra)),M.add(b,M.mul(next,rb)),M.add(b,M.mul(here,rb)));}
  };
  for(let j=0;j<5;j++){const angle=j*2.40,dx=Math.cos(angle),dz=Math.sin(angle);for(let k=0;k<5;k++){
   const t=(k+.45)/5,sign=k%2?-1:1,p=[dx*t*.32,.21-t*.31,dz*t*.29],a=angle+sign*.95,L=.13+rand()*.056,w=.055+rand()*.028;
   const pt=(f,s,h)=>[p[0]+f*L*Math.cos(a)-s*w*Math.sin(a),p[1]+h,p[2]+f*L*Math.sin(a)+s*w*Math.cos(a)];
   const mid=pt(.44,0,.018),tip=pt(1.13,0,-.08),left=pt(.41,1,-.006),right=pt(.44,-1,-.016);
   leaf.tri(p,left,mid);leaf.tri(mid,left,tip);leaf.tri(p,mid,right);leaf.tri(mid,tip,right);
  }}
  for(let tier=0;tier<8;tier++){
   const t=tier/8,envelope=(.81+.19*Math.sin(Math.min(1,t*4)*PI/2))*(1-.84*t*t);
   for(let j=0;j<4;j++){
    const a=j*PI/2+tier*2.15,ca=Math.cos(a),sa=Math.sin(a);
    const pt=(side,out,drop)=>[.09*t*t+envelope*(out*ca-side*sa),-t-drop,envelope*(out*sa+side*ca)];
    const throat=pt(0,.08,0),left=pt(-.29,.33,.025),right=pt(.29,.33,.035),fold=pt(.02,.49,.08),tip=pt(-.01,.43,Math.min(1-t,.16));
    petals.tri(throat,left,fold);petals.tri(throat,fold,right);petals.tri(left,tip,fold);petals.tri(fold,tip,right);
   }
  }
  let spray=0;
  const hedge=['#475f47','#597350','#6e875b','#536f50'],eave=['#74934a','#8ca04e','#67863f','#97ad54'],shoot=['#aab27c','#b2bb86','#9ca774','#a9b882'];
  const foliage=(x,y,z,s,palette=hedge)=>put('leaf-sprays',leaf,x,y,z,[s,s,s],rand()*TAU,palette[spray++%4],45);
  for(const side of[-1,1]){
   const extent=side<0?2.55:3.65;
   for(let j=0;j<6;j++){
    const x=side*(1.91+(j+.30+.40*rand())*extent/6),z=.06+.23*rand(),h=1.62+.45*rand(),root=[x,.025,z],fork=[x+side*.12,.68,z+.06];
    stem(root,fork,.043,.030);
    for(let k=0;k<4;k++){const p=[x+(rand()-.5)*.57,.14+.16*rand(),z+.09+.22*rand()],q=[p[0]+(rand()-.5)*.37,.48+.17*rand(),p[2]+.08*rand()];stem(root,p,.017,.008);stem(p,q,.008,.004);foliage(...p,.85+.30*rand());foliage(...q,.90+.38*rand());}
    for(let k=-1;k<=1;k++){const mid=[x+side*k*.24,h*.72,z+.14],top=[x+side*k*.42,h+.13*k,z+.12];stem(fork,mid,.029,.015);stem(mid,top,.015,.006);for(let m=0;m<4;m++){const p=M.lerp(m<2?fork:mid,m<2?mid:top,(m%2+.52)/2);foliage(p[0],p[1],p[2]+.09,1.02+.36*rand());}}
   }
   const leader=[[side*2.14,.04,.26],[side*2.02,1.44,.30],[side*1.91,2.55,.36],[side*1.96,3.64,.53],[side*1.85,4.31,.88],[side*1.34,4.52,.62],[side*.71,4.50,.64],[side*.34,4.37,.89]];
   for(let j=1;j<leader.length;j++){stem(leader[j-1],leader[j],.037-.003*j,.035-.003*j);for(let m=0;m<3;m++){
    const p=M.lerp(leader[j-1],leader[j],(m+.35)/3);foliage(p[0],p[1],p[2],(side<0?1.09:.83)+.43*rand(),j>=4?eave:hedge);
    if(j>=4){const z=p[2]+(rand()-.36)*.44,u=p[0]+(rand()-.5)*.35,depth=m===1?z*.16:m===2?z*.57:z,t=1-M.clamp(Math.abs(depth)/1.11,0,1),roof=4.19+.90*(t**1.60+.12*(Math.abs(u)/2.13)**10*(1-t)**2);foliage(u,roof+.19,depth,1.27+.57*rand(),eave);if(j<=6&&m===1){const end=[p[0]+(rand()-.5)*.25,p[1]-.30-.25*rand(),1.11+.06*rand()];stem(p,end,.010,.005);foliage(...end,1.14+.32*rand(),eave);}}
   }}
  }
  const leftRoot=[-2.02,2.55,.36],rightRoot=[4.42,.04,-.44],fork=[3.73,3.71,-.37];
  stem(rightRoot,[4.08,1.73,-.47],.060,.048);stem([4.08,1.73,-.47],fork,.048,.036);
  const floweringArm=(root,joints,clusters,colour)=>{
   const points=M.catmull([root,...joints],3);
   for(let i=1;i<points.length;i++){const radius=.031*(1-.76*i/(points.length-1));stem(points[i-1],points[i],radius,radius*.95);}
   for(const[i,[x,y,length,width]]of clusters.entries()){
    let support=root,best=Infinity;
    for(let j=1;j<points.length;j++){const a=points[j-1],b=points[j],dx=b[0]-a[0],dy=b[1]-a[1],t=M.clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy),0,1),q=M.lerp(a,b,t),d=(x-q[0])**2+(y-q[1])**2;if(d<best){support=q;best=d;}}
    const z=support[2]+.07+rand()*.16,tip=[x,y,z],elbow=M.lerp(support,tip,.61);elbow[1]+=.045;
    stem(support,elbow,.010,.006);stem(elbow,tip,.006,.003);foliage(x-.06,y+.065,z-.06,.62+rand()*.28,shoot);
    const girth=width*(x<0?1.22:1.04);put('flower-racemes',petals,...tip,[girth,length,girth],rand()*TAU,colour[i%colour.length],38);
   }
  };
  const light=['#cfbfd2','#d7cbd8','#c5afc9'],shade=['#b39ab8','#bea9c0','#c0abc4'];
  floweringArm(leftRoot,[[-2.22,3.50,.39],[-2.52,4.23,.25],[-2.88,4.18,.13],[-3.24,3.55,.02],[-2.91,3.13,.24]],[[-2.92,4.12,.37,.13],[-2.76,4.22,.44,.20],[-2.63,4.22,.30,.13],[-2.41,4.27,.40,.10],[-2.93,3.16,.42,.15],[-2.82,3.06,.42,.16],[-3.27,3.45,.29,.10],[-2.17,4.28,.22,.08]],shade);
  floweringArm(fork,[[3.07,5.28,-.38],[4.41,5.74,-.41],[5.44,5.63,-.39],[6.28,5.41,-.50],[7.06,5.34,-.57]],[[2.75,5.38,.21,.18],[3.12,5.31,.29,.20],[3.44,5.59,.53,.19],[3.77,5.54,.48,.23],[4.00,5.71,.49,.25],[4.40,5.79,.60,.33],[4.69,5.73,.57,.23],[5.24,5.63,.48,.23],[5.43,5.64,.69,.33],[5.65,5.42,.64,.24],[5.97,5.47,.46,.19],[6.30,5.30,.70,.27],[6.86,5.52,.37,.24],[7.08,5.32,.43,.36]],light);
  floweringArm(fork,[[2.87,4.56,.08],[3.40,4.83,.17],[4.63,5.02,.29],[5.58,4.52,.16],[6.34,4.49,.09],[7.66,4.43,-.05]],[[3.08,4.72,.50,.25],[3.26,4.87,.55,.27],[3.44,4.72,.44,.22],[4.03,4.89,.57,.28],[4.41,5.02,.68,.32],[4.67,5.08,.57,.26],[4.87,4.91,.62,.30],[5.21,4.73,.61,.27],[5.64,4.45,.68,.29],[5.75,4.11,.64,.24],[6.29,4.67,.41,.23],[6.60,4.22,.41,.35],[6.89,4.22,.46,.28],[7.20,4.10,.52,.30],[7.70,4.45,.40,.29]],light);
  floweringArm(fork,[[2.78,3.71,.34],[3.36,4.11,.31],[4.18,4.06,.41],[5.49,4.22,.38],[6.43,3.65,.35],[7.44,3.35,.22]],[[6.32,3.55,.33,.25],[6.65,3.57,.55,.31],[7.15,3.23,.37,.32],[7.48,3.29,.36,.24],[2.75,3.72,.34,.26],[3.14,4.11,.36,.23],[3.96,3.97,.41,.26]],shade);
  put('woody-stems',wood,0,0,0,[1,1,1],0,'#716955',6);
 }
 Y.JingyuanGateGarden={emit:emitGarden};
}

// --- 2. BoyaWindows (ex boya-windows.js) ---
{
 const owner=96,width=1.55,height=1.39;
 function indices(rows){
  const matches=[];
  for(let i=0;i<rows.length;i+=28)if(rows[i+21]===owner&&rows[i+20]===24&&Math.abs(rows[i+23]-.62)<.00001&&Math.abs(rows[i+5]-2.66)<.0001&&Math.abs(rows[i+16]-170/255)<.0001&&Math.abs(rows[i+17]-163/255)<.0001&&Math.abs(rows[i+18]-144/255)<.0001)matches.push(i);
  if(matches.length&&matches.length!==4)throw Error('Review the Boya Pagoda first-storey windows');
  return matches;
 }
 function frame(rows,i){
  const m=M.identity();
  for(const j of[0,4,8]){const n=Math.hypot(rows[i+j],rows[i+j+1],rows[i+j+2]);for(let k=0;k<3;k++)m[j+k]=rows[i+j+k]/n;}
  m[12]=rows[i+12];m[13]=rows[i+13]-(rows[i+5]-height)/2;m[14]=rows[i+14];return m;
 }
 function fit(rows,geometry,spatial,previous){
  const src=previous?.data||rows,slots=indices(src);if(!slots.length)return previous;
  const data=previous?.data||new Float32Array(src),bounds=previous?.spatial||(spatial?new Float32Array(spatial):Y.Visibility.prepare(src,geometry));
  for(const i of slots){data.set(M.multiply(frame(src,i),M.transform([0,0,-.010],[width-.13,height-.13,.020])),i);data.set(M.color('#596361'),i+16);bounds.set(Y.Visibility.prepare(data.subarray(i,i+28),geometry),i/28*5);}
  return{geometry,data,count:data.length/28,spatial:bounds};
 }
 function geometry(){
  const g=new G.Geometry(),ring=(w,h,z)=>[[-w/2,-h/2,z],[w/2,-h/2,z],[w/2,h/2,z],[-w/2,h/2,z]];
  const outer=ring(width,height,.145),lip=ring(width-.072,height-.072,.145),foot=ring(width-.16,height-.17,.020),rim=ring(width-.19,height-.20,.020),rear=ring(width,height,-.020);
  for(let i=0;i<4;i++){const j=(i+1)%4;g.quad(outer[i],outer[j],lip[j],lip[i]);g.quad(lip[i],lip[j],foot[j],foot[i]);g.quad(foot[i],foot[j],rim[j],rim[i]);g.quad(rear[i],rear[j],outer[j],outer[i]);}
  const strip=(x0,x1,y0,y1,z)=>{const a=[x0,y0,z],b=[x1,y0,z],c=[x1,y1,z],d=[x0,y1,z];g.quad(a,b,c,d);for(const[lo,hi]of[[a,b],[b,c],[c,d],[d,a]])g.quad([lo[0],lo[1],.002],[hi[0],hi[1],.002],hi,lo);};
  const w=width-.19,h=height-.20,stiles=[[-w/2,-w/2]];
  for(let j=1;j<6;j++){const x=-w/2+w*j/6,half=j===3?.030:.011;stiles.push([x-half,x+half]);strip(x-half,x+half,-h/2,h/2,j===3?.060:.043);}
  stiles.push([w/2,w/2]);
  for(let i=0;i<6;i++)for(let j=1;j<5;j++){const y=-h/2+h*j/5;strip(stiles[i][1],stiles[i+1][0],y-.010,y+.010,.030);}
  return g;
 }
 Y.BoyaWindows={emit(engine,rows){if(!rows)return;const slots=indices(rows);if(!slots.length)return;const g=geometry();for(const i of slots)engine.add('boya-first-storey-lattice',g,frame(rows,i),'#864a43',[24,owner,0,.62]);},fit};
}

// --- 3. LiMemorialCourt (ex li-memorial-court.js lazy paving) ---
{
 Y.LiMemorialCourt={emit(engine){
  const feature=Y.CAMPUS.features.find(f=>f.properties.pickId===1111);if(!feature)return;
  const {centre:[cx,cz],rotation}=feature.properties,c=Math.cos(rotation),s=Math.sin(rotation),identity=M.identity();
  const point=(u,v,lift)=>{const x=cx+c*u+s*v,z=cz-s*u+c*v;return[x,Y.Landscape42.elevation(x,z)+lift,z];};
  const top=(g,u0,v0,u1,v1,h)=>g.quad(point(u0,v0,h),point(u0,v1,h),point(u1,v1,h),point(u1,v0,h));
  const side=(g,u0,v0,u1,v1,lo,hi)=>g.quad(point(u0,v0,lo),point(u1,v1,lo),point(u1,v1,hi),point(u0,v0,hi));
  const add=(key,g,colour,mat)=>engine.add(key,g,identity,colour,[mat,1111,0,0]);
  const joints=new G.Geometry(),flags=[new G.Geometry(),new G.Geometry()],u0=-4.72,u1=3.30,v0=-4.45,v1=5.64;
  const flag=(g,a,f,b,h,skin)=>{const corner=(u,v)=>{const margin=Math.min(u-u0,u1-u,v-v0,v1-v),inside=M.clamp(margin/.65,0,1),shoulder=M.clamp((Math.abs(u)-.85)/.15,0,1);return point(u,v,.129-.09*(1-inside)*shoulder+skin);};g.quad(corner(a,f),corner(a,h),corner(b,h),corner(b,f));};
  const rows=21,du=.94,dv=(v1-v0)/rows;
  for(let j=0;j<rows;j++){const lo=v0+j*dv,hi=lo+dv;for(let i=0,left=u0-(j%2)*du/2;left<u1;i++,left+=du){const a=Math.max(u0,left)+.0035,b=Math.min(u1,left+du)-.0035;if(b<=a)continue;flag(joints,Math.max(u0,left),lo,Math.min(u1,left+du),hi,0);flag(flags[(j*13+i*7)%5===0?1:0],a,lo+.0035,b,hi-.0035,.0035);}}
  add('site-walk-li1111-court',joints,'#928e85',22);add('site-walk-li1111-flags-a',flags[0],'#aba6a1',22);add('site-walk-li1111-flags-b',flags[1],'#a5a19d',22);
  const tread=(name,width,depth,lower,upper,colour)=>{
   const g=new G.Geometry(),u=width/2,v=depth/2,b=.008,corners=[[-u,-v],[-u,v],[u,v],[u,-v]];top(g,-u+b,-v+b,u-b,v-b,upper);
   for(let i=0;i<4;i++){const[a,f]=corners[i],[d,h]=corners[(i+1)%4];side(g,a,f,d,h,lower,upper-b);g.quad(point(a,f,upper-b),point(d,h,upper-b),point(d-Math.sign(d)*b,h-Math.sign(h)*b,upper),point(a-Math.sign(a)*b,f-Math.sign(f)*b,upper));}
   add('site-steps-li1111-'+name,g,colour,21);
  };
  tread('outer',3.62,3.44,.112,.217,'#b1a99a');tread('inner',2.82,2.54,.203,.319,'#85898b');
  const rail=new G.Geometry(),bar=(a,b,f,h,lo,hi)=>{top(rail,a,f,b,h,hi);side(rail,a,f,a,h,lo,hi);side(rail,a,h,b,h,lo,hi);side(rail,b,h,b,f,lo,hi);side(rail,b,f,a,f,lo,hi);};
  const front=5.62,root=.115,length=3.49,start=-4.72,end=start+length;
  for(const height of[.145,.306])bar(start,end,front-.010,front+.010,height,height+.017);
  for(let i=0;i<=30;i++){const u=start+length*i/30,post=i%10===0,r=post?.016:.007;bar(u-r,u+r,front-r,front+r,root,post?.376:.32);}
  add('site-verge-li1111-iron',rail,'#33483e',29);
 }};
}

// --- 4. KaiyuanXiezhiShape (ex kaiyuan-xiezhi.js lazy shape decoder) ---
{
 let cached;
 function planting(){
  const g=new G.Geometry(),rng=M.rng(48019);
  for(let tip=0;tip<8;tip++){
   const a=tip*2.4,r=tip===0?.08:.17+.54*rng(),h=tip===0?1:.44+.46*rng(),x=r*Math.cos(a),z=r*Math.sin(a),lean=.12+.16*rng();
   for(let fan=0;fan<5;fan++){
    const u=fan/5,axis=a+fan*2.28,dx=Math.cos(axis),dz=Math.sin(axis),y=-.025+u*h,reach=.105+.19*(1-u),span=.065+.065*(1-u);
    const px=x*(.58+.42*u)+Math.cos(a)*lean*u,pz=z*(.58+.42*u)+Math.sin(a)*lean*u,t=u+.2,nx=x*(.58+.42*t)+Math.cos(a)*lean*t,nz=z*(.58+.42*t)+Math.sin(a)*lean*t,w=.018*(1-u)+.004,yy=-.025+t*h;
    g.quad([px-w,y,pz],[px+w,y,pz],[nx+w*.7,yy,nz],[nx-w*.7,yy,nz]);
    const root=[px,y,pz],mid=[px+dx*reach*.63,y+h*.12,pz+dz*reach*.63],end=[px+dx*reach,y+h*.22,pz+dz*reach],left=[mid[0]-dz*span,mid[1]+.025,mid[2]+dx*span],right=[mid[0]+dz*span,mid[1]+.025,mid[2]-dx*span],tipL=[left[0]+dx*.045,y+h*.21,left[2]+dz*.045],tipR=[right[0]+dx*.045,y+h*.21,right[2]+dz*.045];
    g.tri(root,mid,left);g.tri(left,mid,tipL);g.tri(mid,end,tipL);g.tri(root,right,mid);g.tri(mid,right,tipR);g.tri(mid,tipR,end);
   }
  }
  const groups=[[-.95,1.91,.37,.46,.3],[-.38,1.97,.44,.49,1.2],[.19,1.96,.40,.50,2.0],[.71,1.95,.54,.47,4.5],[1.18,1.90,.47,.46,3.3],[1.53,1.63,.56,.49,1.7],[1.56,1.06,.58,.49,3.8],[1.58,.46,.62,.48,.2],[1.58,-.12,.64,.49,5.3],[1.55,-.67,.58,.46,2.5],[1.56,-1.20,.48,.43,4.0],[-1.48,-.69,.56,.43,3.2],[-1.51,-.19,.54,.45,5.3],[-1.49,.40,.51,.44,.8],[-1.52,.96,.53,.46,1.1],[-1.50,1.47,.57,.42,4.2]];
  return(engine,point,turn,id)=>{const c=Math.cos(turn),s=Math.sin(turn);for(const[u,v,height,radius,angle]of groups){const x=point[0]+c*u+s*v,z=point[1]-s*u+c*v;engine.add('kaiyuan-xiezhi-planting',g,M.transform([x,Y.Landscape42.elevation(x,z)-.20,z],[radius,height,radius],turn+angle),'#596c42',[3,id,0,0]);}};
 }
 Y.KaiyuanXiezhiShape=function(){
  if(cached)return cached;
  const bytes=atob('3fwAAM4DxfwEAM4D7fwoA7gAE/2VAMsDL/15AzUAK/2iAN8COP3TAMgDUf2RAn8CXv0YAq4AGf07ANQCTf30AMYDYf1OA4sBaP2eA0cCTf13AB8Caf0fAcQDcP02APUBvv2DAcYCmP2iAZMAiv0TAgUBmf22AaMAtf1oAD8Brv20Am8Bgv0nA+sBk/2tAwwCmf3JA0gBYf3LANsCmf3NAyoBmf3PAxYBmv3YA8cAmv3VA+EAmv3TA/IAmv3cA6QAj/3jA3z/QP2mAbACmf1jAN4C+P2ZARoAyP1HAF4C2P22AboDx/1SA4z/0f2XAz8Cqf2gA0AC0/0cAXYA4/3dBJYB3P2rAVsDn/3yA+X/6P3kBGUBFP4LAK8AcP5RAOkCMP5NANwAoP5RADMDDf7pAdv8Af6BA7X+1f2UA0ACAP7XAuj9DP6hA7n+KP4OAlf9Bv43ANIBhf6mAwAA+/2cA2YBH/7QA0j+NP6lA9ECN/7+BKwBXP5PASD9VP4vBFABJv7DBrwA5/2BAckCk/71A8UCIf61Aof+Kv63A2n9M/6gA3gAN/5UBrMBMv7pAHb8Mv7oAHf8M/7oAHX8M/7NAIX8M/4GAWr8O/71AIP8MP56AAEDaf4ZBfgAOv5aAX/8U/5YAcL8PP5nAML8TP7BADX8Sf52AFL9Sv6gAQD+P/6dA0X9Sf4JACH9JP75BC0Ba/42BF8BZ/4sAP/8XP5TAJ8APv6rAVX+e/61BcYCWv5ABIkBXv7zBKsBdf4rBIgBZv6AAUT8Zf5hBWUCbP5lBIoBbv7+A40Ab/4HAXgAd/5OAxH9Zv4qBKIBkf6qAE390P5NApQCa/6hBKEBJf6mA5n/ZP7xBZMCfv5UBfMBVv7EBBYAd/6LBVUAuP7YA+H/gv5mAKAAjP5eBNoCmv7vBI8Bw/4nAEn9hP5xAhYAe/4tAVwAiP4ZAtz/hf6gAgoAXf4QBbMBjf4wAan/jv5WBYIBif6NA8b/y/4aANEDs/5pAFECav4uAJr8iP7KBLkBjP5QBNf/m/4nAX4Apv5pBeYBS/4AAC38ev4aAF8Bjv7KBOsCiv5OADX9of5hBR4Cuf4IBq4Crv6jBJ0Bo/7fAjT84f7LBi8Bkv4RBCoCp/6cBKMCr/7xBI8Bq/5nBL8Cm/5fBXMCs/5dBNsCpf4rAJ79s/6QA2z+xf5hAcwBhv51Anz+j/4OACQCrv5XAQn/nv7/A8QCtf7BBOQChv7NBPkCsP56BJQB5f6QAVn+uf7HBKMBzP6CA9X+u/7mBdoCjv4iBtkAyP6gAJ79x/4EAPgCyP5GApYCx/5oBLICzv4bACUD0P5fAFb8xP74A8gC1P6YBKECiv5BBOECvv5RBeUC2P57A6j+2f5cA6T+2f4RA5b+2v41A5z+2/67AWH+2/71ApH+5P7iA9r/9v76AjQDDP8UAU796P4SABz9V/+YAZv83v5UADH8EP+PAHv86P46AFf8LP9gBfsCXv5LAVv9nP7LA/b9tf4CAe7/CP8YBL///P6CBLgCCv90A1D+Rv9NBWwDof65A8n/Yf5DA9b8E/8EAZ/9Tv+WAf/9I/+kAF78Gv9RAYj+6f6HBN8Cd//4AhD91P/+BdH/Jf9yAyj+G/8rAOn8Df8XABn9rP97BgABHf/0A8L/L/9yAx3+If/5AEn9zv6wBRIAOv9yAw7+//9+AKz/y/6BAVgCQv9yAwX+Q/8ABK//9v/xAHf+Cv++BJb/9f5hBMUCzf9NBCEDe/9NAeT8T/8DBKn/Uf9zA/L9wP+MBNYCH/9FAUH9Yf9zA9/9X/8IBKH/h/8HBGH/gv4jBuQAY/+qAdX9y/6CBtsAnP9NASD9Vv8tA0b96//fAw4Dh/+ZBQgDkP/+Ah39tv8sA7D8gf9XAWT9k/8WAev8CQAXAp4Dg/+8AnH8qv/RArj8uv8CAfYCu/8ZAUr9r/+uBh0AsP/ZBkAAsP/vBlEAsP8FB2MAsf9nBsYAs/+QBl4Asv9jBr0A2//eAq/8r//hBl8BtP9eBq0Axv/jAxUDqv9CBmAAtv9ZBqAAw/9kB5gBuP9PBokAsv8SB24Au/9EBm4Au/9ABmYAv/82Bk4Ay//SAUD9+P9ZBO0C0v+3AU/9vP92Bu//0v/zB0EB///DADAD2f86CMcBAAABApwDVv/0AN0Bxf+8BHQDyf9NAE0Awv8PAiX98P83Brj/+P+uAPcC8P9KCKgCCgD6AzQD/v8PAyD8+/8wAHMA+v9cCIEC0v/ZB/8B/P+4Apv8/P+fAqf8/f+RAq/8///SAoz8/f+BArf8BgDeABgD/v9OA2f8AAAVBLr+7f/DBQ8DRwDrBmYB+P9JCLgB/P+JAS39AQDZBXv/+v8KB1gAEwA+COoBHQCLBAADIADwBzwBIgDUB/IBDgAqAzb8ZgArA/P8EgCFAsX8QwALB2YA2/+fBAQDFAD5Bbr/KABfBtP/MgDnAsz8+v83BFf/RQCmBhIA3P8DBhED/f8MATj+MADwAOYC+f8fBTH/OgA4BkgASgB/Bv4ANgAyB38BQwAjBHr/NwDBBHgDLwDGAVD9EQDeAw0D//9PBYsDSgDTArr8IQEOBv8CVwAeBIL/WgD3Agr9NwEuAer/YABqASD9QQBNAUz9YgAbBIf///+uBVsDawD8Ah79bgAXBI3/lABBBncA2v/VBN0C/v+tA3X9dgAVBJH/fgDpA+sCgwASBJb/owAqAz/9DwBmAEgArwCrAf/9kQANBJ3/8gCKBL0CJwDHAVsD9ABJAtMCtQCrBIT/mwC6Adn9egC6AnH8pQByA9/9SABOBB0D4gDVBjoBnQBcBN0C2wBbBfUC6ABfBMwC5ADgAHz8bgHIBPMC/P86BuACLQDiAxsDJwHQAjz8CQH3AjQDzADwAF38bgBHAQb9LQGOAVcCAwE+AXQBvABNBWsD2QBwAY3++gDABJv/fgByBvMACAFjBL8C8AAmAY79/wBjAOX8/wC+BQIAFAGFBNwCEgG0ADD8jgCSBfwCCgFrADH9rQFhAwb9DQFOAzX9lgGWAUX8HQG8AV/+AwEwAVD9HgGvAFH8EgGNAJD8oQD4A2//PQGWAcf+HAEHAywDDgEgAFH9TAHBBOMCGgE9AUv9LAEQAfACKAEUAKf8GQE1AZb9KwGUBKQCMgFtAa8BMgEbAyIDrQCrAZr8NQFqAZkBPAFhAVoBRwFVBdcCQwHFBK8B8ABSBsYCPAFgAVUBHwF5A6f+OwGAANICPAHWA+j/pgHuAPYCQwFWARoBTgGkBJ4BQwEpAxoDRQFTAQgBRQHUBIgCgAEwAKv9RQHRBIQCRgHWBG4CRwFQAfQAXwHcAEv9SAHZBE4CTQGQA2j+SQHdBDICXAGVA23/SgFNAeAASgHfBB0CbAGmAnsCSwHxBJMBTAFJAcoANgFoBLMCTQGkAB0CUAFGAbEAUwFiBMoCUgE3AxQDWQE+AX8AUQHPAI8BVgFhBYACagEhBt4AVAGZBaoBKwFOApQCcgHrBPwCRAHbA+3/awFTBNX/UgF0BdsBdAGvBWwAQQHPBKoCZAFHAwsDWwGyBJsCTAF9BJMBdAHJBLgBZgEHBKIAZwHgBDACbgHkAbT/agEKBLMA1QEmAOADawH1A8gCbQEOBMIAUAEMAEn8WwHlAjz8cAESBNEATwFqBSwCYwHsBI8BcwEVBN8AbwFdAZf/iAEkBKYBcgGOA8L/fwHeAzsAdgHaAvX/igEoAXUAdwGxAgAAdwGeAgUAeAHCAvv/eAF/Ag4AeAGQAgoAeAFjAhcAXgH7A8ACeQFzAhIApgFAAVz9egEiAikAegEdBPoAdwFVBOACIAEyANMDfAHpATcAfAFdA/8CfAHVATsAfQEfBAYBdQGRABsBfgGyAUMAwwHAAVb+fgGYAUgABgFtAT/9gQFJAVYAgAEjBBUBCAKeASEAgwEmBCIBkAEaBfUAlgHwBLEBfwGQAJ0AhgEqBC4BJwFHACsDtwFaBgACXwHHA/P9lgEWBOcAjwGkBKEBqgEHBt8CvgENBQUBlQFgBWMCogHEBBkAhQF3BI8BkAE6BHUBnAEXBbkBnQHnA44AQwF5BtQAmQFtAVH9pQGEANIAowEwBEsBiAE8BqgCcwGpA/3/pgGYACr80QEdACX9wgE1AWv8uwFQAK0AvQEAACL8GwLkBJoBGgJSAuP/oAE/BIkBwAF+AXz8qwETAIr8vgG6BrAANgKgAcIC+QGeA7v+1wGRAoL+zgHSBr8AzgGqA9IC5QF3AvT86QHXAc/81AG1A2P93AFiA0j92AGnA5j/4gHMA0z+6gHlA8kB4wENAL0A/QEnA0/+HQK0Ab0DcQGVAOkCLAJ3ABoBGALqBGcBKAKJACcBQAKuANMCBAJ5AJkBKQI5AW8AJQKbA0MC8wFCAK4ANwKJACUBHQKmAVQDLAJlAJcBaAKqAxgCOwJnA4b/0QGgA4UAUQJOAOsBVQJVAhUBSwL0A+7/XwLZA3n/VwLwAyQAVwLtAzYAWAKgAzsCWgLpA1EAWwLlA3EAYgK8A78BKQJAANEDXgIEAOoBegIxAhYBrwKgA///agKyAZYAlwKeAHcDcwJ7Ad4AmAKdA0ACOQKpAb0DfQJLAbsDlgJrAMICbgLpA4T/mgIMAq0AmgIAAGwCtgL+AMcDqwJ2ADwDqALhAiIBvwInAI4CwgJ0ArMAugIFAqAC9QKHAM0DzQKOArMAAgOCANADtgKRADoC3AJvAO8C2wK0ArYAAQMMAMMD6QIdAE0C5gLOArcA6QI3AOgCDAMyA7kA4wICAEQCJwMPALkDHwNJANEDOwM7ANsDpQB8ADEAMQBNAC8AIgBNADEALwBNACIAMQB8ACIAfAClACUAJQClACsAogClADEAIgAAAAEAIgB8AAAACgAGAA4ABgADAA4AAwB8AA4AfAAlAA4AQQArAKUAMQAvAKIALwCWAKIAlgAvACQALwAiACQAAAB8AAEAfAADAAEAAQADABkAAwAGABkABgAKABkACgAOABkADgAlABkAGQAlABAAEAAlACsApgC2ALcAxQC2AKYAuAC0AIMAywC0ALgAuACmALcAtgDFALcAxQCmALcAUgCDAH4AfgCDALQAzAC0AMsAuAC3AO0AYAC3AKYApgC4AIMAcwC0AMMAwwC0AMwAtwBgAO0AYAC1ANsAtQBgAIoAYACmAFIApgCDAFIAUgB+AFEAfgC0AFkAVgBzAJIAywC4AO0AYADbAO0AUgBJAEsASwBJAEcASQBHAEcARwBHAEgARwBJAEgASABJAEoASQBSAEoAUgBRAEoAUQB+AFkAWQC0AFYAtABzAFYAVgCSAIYAkgChAIYAcwDDAJIAwwDMANAAywDtAOYAtQCKAO8AMgBgAE8ATwBgAEsAYABSAEsASwBHAEwARwBIAEwASABKAEwATABKAFEAhgChALMAkgDDAKEAoQDDALMAzADLANAA7QDbAOYABAIHAgwCAwIMAgcCBwKHAcYBBwIEAoMBgwEEApwBBAIMAgMCAwIHAsYBxgGHAXMBeAGHAYMBhwEHAoMBnAEEAqABBAIDAgUCAwLGAX4BdgFpAX4BfgFpAWMBxgFzAX8BhwF4AXMBgwGcAXIBoAEEAtoBBQIDAnsBAwJ+AXsBaQF2AWMBYwF2AX4BfgHGAX8BcgGcAYgBnAGgAYgB/gEEAgUCewF+AWMBYwF+AX8BcwF4AX0BeAGDAX0BgwFyAX0BiAGgAYUB2gEEAv4B/gEFAgsCBQJ7AQsCagF7AWMBagFjAX8BfwFzAWoBagFzAX0BfQFyAYgBFAL+AQsCCwJ7ARQCjAF7AWoBiAGFAX0BfQGFAecBhQGgAecB5wGgAdoBFAJ7ARMCEwJ7AccBxwF7AWcBZwF7AYwBfQHnAUcB2gH+AecBEAL+ARQCagF9AUcB/gEQAuUBGwIQAhQCxwFnAVwBZwGMAVwBVQFHAecBeQHHAVwBXAGMAUcBjAFqAUcBSAFHAVUB5wH+AVUB/gHlAVUBVQHlAXwB5QEQAnwBDwIQAhsCEwLHARYCFgLHAXkBeQFcAUsBSwFcAUIBRwE/AVwBkwF8ARACDwIbAhMCGwIUAhMCFgJ5ARUCMwFCAR0BQgFcAT8BPwElAS4BHgElAfAAJQERAfAA8AARAe8AEQG1AO8AigBgADIATwBLAEwAUQBZAFYAUwBWAGcAVgCGAGcAhgCzAGcAswDDANAA0ADLAN8AywDmAN8A2wC1AOYA5gC1ABEBRwFIAT8BSAFVAT8BPwFVAVsBVQF8AYEBbgGBAcwBzAGBAcEBOAItAjICMgItAkYCVgJYAlACUAJYAlcCUAJXAkwCSgJEAj4CRAI/Aj4CPwJEAkwCRAJKAkwCTAJXAk4CVwJYAlMCUQJYAlUCVQJYAlYCUAJMAkoCRQJKAjsCOwJKAjYCNgJKAhwCSgI+AhwCPwJMAk4CTgJXAlMCRwJTAlECUwJYAlECVgJQAkMCQwJQAkACQAJQAkUCUAJKAkUCwwE2At4B3gE2AhwC8AEcAicCHAI+AicCPgI/Ak4CTQJTAkcCUQJVAkcCRwJVAkMCVQJWAkMCwwHeAfABUwJNAk4CQwJAAiwCRQI7AkAC3gEcAvABJwI+Ak4CDgJOAkkCSQJOAk0CTQJHAkMCQwIsAjcCNwIsAigCLAJAAiICIgJAAiECQAI7AiECOwI2Ah0CNgLDAR0C8AEnApYBJwJOAg4CKAIsAiICHQLDAfABlgEnAg4CTQJDAjcCKAImAjcCIgIhAuMBOwIdAiECHQLwAZQBlAHwAYYB8AGWAYYBtAEOAkkCLQI4AjoCOgI4AjwCPAJNAjcCNwImAjoCJgIoAiACKAIiAiACBgIeAv8BqwEhAh0ChgGWAQ4CTQI8AkkCOAI9AjwCPQI4AjICRgJUAjICMgJUAikCKQJUAjUCVAJGAlICSwJPAkgCTwJSAkgCUgJGAkgCRgJCAkgCRgItAkICQgItAjoCPAI3AjoCIAIeAiYCBgIaAh4CHgIaAiUCJQIaAgYCHgIgAv8B/wEgAuMBIAIiAuMB4wEhAqsBhgEOArQBSQI8Aj0CNQJUAjkCVAJSAioCUgJPAioCTwJLAioCSwJIAioCSAJCAioCOgImAh4CJQIGAu4BBgL/Ae4BHQKUAasBlAGGAbQBSQI9AjICKQI1AisCKwI1AjQCNQI5AjQCNAI5AjMCMwI5AjACMAI5AkECOQJUAioCOgIeAiUC/wHjAe4BlAG0AWsBtAFJAqcBpwFJAiQCSQIyAiQCMgIpAiQCKQIrAiQCJAIrAhkCKAEYASsBKwEYARQBGAEoASQBGQErARQBFAEYASQBFAEkAQwBCgEkASoBJAEoASoBKAErASoBwAGoAe0B7QGoAcoBqAG+AZABqAHAAaYBpgGjAaEBngGhAZsBoQGjAZsBmwGjAcABowGmAcABtQH3AY8B9wGxAY8BjwF3AWEBQwF3AY8ByQGxAfcBZAH3AbUBtQGPAW0BjwFhAW0BYQF3AUoBIgF3AUMBEQKRAQECAQKRAfUBkQFDAfUB9QFDAY8B9QGxAckB9wH7AckB+wH3Ae0B9wFkAe0BZAHAAe0B7QHKAfkBkAGYAagBqAGYAb0BvQGYAfQBqgGYAZABiQGQAb4BvgGoAbwBqAGmAbwBpgGhAbwBvAGhAZ0BoQGeAZ0BngGbAZ0BnQGbAboBmwHAAboBwAFkAboBbQFhAUoBSgF3ASIBIgFDATYBNgFDAWUBQwGRAWUBXwGRARECDQIRAvEBEQIBAvEB8QEBAvUB9QGPAbEB7QEIAvsBCALtAfkBygGoAfkBqAG9AfkBvQH0AfkB9AGYAaoBqgGQAYkBiQG+AbwBvAGdAboBugFkAYQBtQFtAWQBbQFKAUEBSgEiAekAZQGRASMBIwGRAV8BEQINAv0B9QHJAbgBuAHJAfsBHwIIAgoCCgIIAvkB9AEKAvkBCgL0Ad0BqgGtAfQBqgGJAa0BrQGJAbwBvAG6AYQBZAFtAT4BbQFBAT4BSgHpAMAA6QAiATYBnwA2AYgANgFlAYgAIwE8AfsAKwEZAQABGQEUAQwBDAEkAQoBKgErAS8BLwErATwBPAEjAS8BOwEjAV8BXwERAv0B9QG4AbMB+wEIAvYBCAIfAvYB3QHYAQoCCgLYAc0B9AGtAd0BrQG8AYQBTgGEAWQBPgFBAQ8BwADpALkA6QA2AbkANgGfALkA+wA8AQABPAErAQABGQEMAQABDAEKAQABCgEqAScBKgEvAScBOwFfAXABcAFfAf0BsgH9AQ0CDQLxAbIBuAH7AfYBHwIKAvYBCgL6AfYBCgLNAfoBKwI0AjECNAIzAjECMwIwAjECMAIuAjECLgIwAkECQQI5AioCIwI6AiUC4wGrAbABjQGSAYoBkgGUAYoBigGUAWsBWAE4AWsBtAGnAVkBGQLNAdgBrQGEAXUBcQF1AVcBZAEPAU4BZAE+AQ8BDwFBAcAAQQFKAcAAZQEjAfsAAgEKAScBIwE7AS8B/QGyAXAB8QH1AbIB9QGzAbIBuQGyAbMB+gHNAQACzQEZAgACGQIrAgACKwIxAi4CFwJBAi8CQQIqAi8CQgI6AgkCOgIjAgkCIwLqAQkCIwIlAtEB0QElAu4B7gHjAbABqwGUAbABlAGSAbABpQGwAZ8BmgGfAZcBnwGwAZcBsAGSAZcBlwGSAY4BkgGNAY4BjgGNAWwBjQGKAWwBigFrAWwBWAFrAVkBawG0AVkBJAIZAsQBGQLYAcQBXgHdAXEB3QGtAXEBrQF1AXEBcQFXAWIBYgFXAWABVwF1ASkBdQGEASkBKQGEATABhAFOATABmgAPAcAAuQCqAMAAqgC5AJ8AiABlAfsA+wAAAc0AAAEKAc0AzQAKAQIB9QACAScBJwEvATUBLwE6ATUBLwE7AToBOwFwAU0BTQFwAbIBswG4AbkBuQG4AewBuAH2AewB9gH6AewBAAIrAvMBLgJBAhcCLwIqAhcCKgJCAgkC5AEJAuoB6gEjAtEB0QHuAa8B7gGwAa8BrwGwAawBsAGlAawBrAGlAakBpQGfAakBnwGaAakBqQGaAWwBmgGXAWwBlwGOAWwBCwE4AVgBpwEkAhICJALEARIC2AHdAWYBZgHdARUBFQHdAV4BcQFiAV4BYgFgAV4BmgDAAKoAkACqAFwAqgCfAFwAXACfAGsAnwCIAGsAiAD7AIsAiwD7AM0AAgH1APYA9gD1APQA9AD1APMA9QAnAfMA8wAnATIBMgEnATUB7AH6AfgB6wHpAe8B7wHpAdwB6QHiAdwB3AHiAfMB4gHpAfMB6QHrAfMB6wHvAfMB7wH6AfMB+gEAAvMByAHFAcIBwgHFAfMBxQHIAfMB8wErAvwBKwIuAgICAgIuAhcCKgIJAhcC1AEJAtYBCQLZAdYB0wHWAdUB1gHZAdUB1QHZAdcB2QEJAtcBCQLbAdcB2wEJAt8BCQLkAd8B3wHkAeEBwQHhAeYB4QHkAeYB5AHqAeYB5gHqAegB6gHRAegB0QGvAegBrwGsAVQBrAGpAVQBqQFsAVQBbAFrATgBHwE4AQsB8QALAQ0BDQELAVgBWQHuAFgBWQGnAYIBggGnAZkBpwG7AZkBmQG7Aa4BrgG7AeABuwGnAeABpwESAuAB4AESAsQBYAEHAV4BBwFgAd4AYAFXAd4AVwEpAd4AKQEwAccAmgCqAGEAqgCQAGEAzQACAfgAAgH2APgA9gD0APgA9ADzAPgA+ADzAAkB8wAyAQkBMgE1AToBOgE7AU0BuQHsAfgB+AH6AbcB+gHvAbcB7wHcAbcBtwHcAcsB3AHzAcsB8wHIAcsByAHCAcsBywHCAb8BtgG/AfMBvwHCAfMB8wH8Ac8B/AErAs8BKwICAs8BAgIXAs4BFwIJAs4BzgEJAtABCQLUAdAB0AHUAdIB1AHWAdIB1gHTAdIB0gHTAcEB0wHVAcEB1QHXAcEB1wHbAcEB2wHfAcEB3wHhAcEBwQHmAcwB5gHoAcwBrwFUAegBVAFsATgBOAEfARMBEwEfAQsB1ADxAA0B7gBZAWgBWQGCAWgBaAGCAYsBggGZAYsBmQGuAYsBiwGuAcQBrgHgAcQBxAHYAVEB2AFmAVEB2gBeAQcBKQHHAN4ATgEPAZkADwGaAJkAmQCaAIUAhQCaAGEAawCIAEYAiACLAEYARgCLAEAAiwDNAOUA5QDNAOMA4wDNAPcAzQD4APcA+AD5APcA9wD5APwA+QD4APwA/AD4AP8ABAEBAQMBAQH/AAMB/wD4AAMBAwH4AAkBMQEyAToBTQGyAXQBsgG5AXQBuQH4AXQBdAH4AW8BywG/AbcBvwG2AbcBtgHzAc8BzgHQAcEB0AHSAcEBfAGTAYEBDwITAhgCGAITAhYCegF5AUsBSwFCAUUBQgEzAUUBRQEzAS0BMwEdAS0BQgE/AS4BJQEeAS4BHgEcAS4BHAEbAS4BLgEbARoBGwEcARoBHAEeARoBHgHwABoBigAyAMIAwgAyAEQATwBMAFAATABRAFAAUABRAFMAUQBWAFMAswDQAN8A5gDyAOwA8gDmAAgBEQEGAeYABgERASUBJQE/ATcBWwFVAW4BVQGBAW4BzAHoAUYB6AFUAUYBFwFUATgBFwE4ARMBEwELAfEADQFYAe4AiwHEAWgBaAHEAUABxAFRAUABXgHaABUBvgDeAMcATgGZADABjgCZAIUAXgCFAHgAhQBhAHgAYQBsAHgAbABhAIcAYQCQAIcAhwCQAFwAXABrAIIAggBrAEYAQACLAOUA4wD3AP4A9wD8AP4A/AD/AP4A/wABAf4AAQEEAf4ABAEDAQUBAwEJAQUBBQEJAckAyQAJARIBCQEyARIBMgExARIBOgFNATEBMQFNAXQB+AG3AW8BzwECArYBtgECAs4BwQGBAZMBEAIPApMBGAIWAhUCFQJ5AXoBSwFTAXoBUwFLAS0BSwFFAS0BFgEsAR0BLAEtAR0BQgEuAR0BLgEaAR0BGgHwAB0B7wCKAPAA8ACKAMgAigDCAMgAwgBlAMgAZQDCAFUAMgBPADcANwBPAFAAPgBQAFMAZwCzALoAswDfALoAugDfAOwA3wDmAOwAxADsAPIA5gAGAQgBBgElAQgBCAElATcBWwFuAT8B8QDUABMB1AANAWgAaAANAbIAQAFRAWYBZgEVAf0AFQHaAKkAcQCpANoA2gAHAdkABwHeANkA3gC+ANkA2QC+AMcAxwAwAZkAfwCZAI4AeABsAIcAhwBcAIIARgBAAOMAQADlAOMA4wD+AKAABAEFAf4ABQHJAP4AyQASATEBJgExAXQBtwG2AZUBtgHOAaQBzgHBAaQBwQGTAaQBkwEPAqIBDwIYAqIBGALyAaIBGAIVAvIB8gEVAnoBegFTAV0BIAEsARYB6wAWAR0BHQHwAPoA+gDwAMgAyABlAFUAVQDCAEQANQAyADcAPgA3AFAAPgBTALoAUwBnALoA1ACjAKUAlgAkADgAIgABAAkAEAArAEEAsgANAe4AQAFmAegAZgH9AOgAFQGpAP0AcQDaAJEA2gDZAJEA2QDHAJEAxwCZAJEAmQCPAJEAjwCoAKQAqACPAI0AjwCZAI0AmQB/AI0AjgCFAF4APQB4AFcAVwB4AHoAegB4AIIAeACHAIIAMQEmAckAdAFvASYBbwG3AVoBtgGkAZUBXQGTAaIB8gF6AV0BXQFTAU8BUwEtAU8BLQEsAU8BTwEsASABIAEWAesAHQH6AOsA+gDIAOoAMgA1AEQARAA1ADYAxADyAOQA8gAIAeQACAE3AeQANwE/AW4BNwFuAUYBbgHMAUYBRgFUAdMA0wBUARABVAEXARABFwETAQ4BlADUAH0A1AClAH0ApQCiAH0AogCWAH0AfQCWAIQAlgA4AIQAJAAiAA8AIgAJAA8ACQABABkAEABBACEApQCjAEEA1ABoAKMA7gBoAegAaAFAAegA/QCpAJgAfwCOAJ0AjgBeAHIAeAA9AF4AggBGAOMAoAD+AMkAJgFvATkBOQFvAVoBTAFJAVIBSQFaAVIBtwGVAVoB8gFdAaIB+gDqAOsA6wDqAOcA6gDIAOcA5wDIAFUANgA1ADMANwA+AEMAQwA+ALoAugDsAMQANwFGAdcARgHTANcA1ACUABMBcACEABQAhAA4ABQAOAAkAA8ADQAJAAUACQAZAAUAQQCjACEAsgDuAOgA6AD9AKcA/QCYAKcAkQCPAHEAjQB/AKgAiQCoAJ0AqAB/AJ0AnQCOAJsAXgA9ACoAKgA9AFcAggDjAKAAoADJANEA0QDJACYBNAFaAT0BWgFJAT0BSQFEAT0BgAE9AVABPQFEAVABRAFJAVABSQFMAVABTAFSAVABUAFSAVYBUgFaAVYBWgGVAVYBVgGVAYABlQGkAYABkwFdAaQBTwEgAesAVQBEAOcA5wBEALsAuwBEADsARAA2ADsAMwA1AEMAQwA1ADcAQwC6AFQAVAC6AMQAFwEOARABEwGUAA4BlAB9AIQAcAAwAFoAWgAwAC4AMABwABQAOAAPABQADwAJAA0AGQAQAAUAEAAhAAUAEgAHAAwABwAhAKMAaACyADQAcQCPAIkAjwCkAIkApACoAIkAnQCbAIkAmwCOAGIAjgByAGIAcgBeAGIAXgAqAGIALQAqAFcAVwB6AE4AegCCAG4AggCgAG4AbgCgANEAJgE5AdEAOQFaATQBPQGAATQBUAFWAYABgAGkAV0B4ADnALsAOwA2AJMAWwBUAMQAnADEAK8ArwDEAMYAxADkAMYA5AA3AcYANwHXAMYAEAEOAbwAvAAOAZQAlACEAIEAhABwAIEALgAwABQAFAAPAA0ADQAFACEAIQAHABIAFQASABYAEgAMABYAsgA8ADQAPACyAKcAsgDoAKcAiQCbAGkAaQCbAGIAKgAtAF0ALQBXAF0ANAGAASEBgAFdASEBXQFPASEBTwHrAOIA4gDrAOAA6wDnAOAA4AC7AN0A1QDdANIA3QC7ANIAuwA7AJMANgAzAEMAQwBUAFsA1wDTALwA0wAQAbwAvACUAIEAgQBwAGQAcABaAGQAZABaACkAWgAuACkAKQAuABQAKQAUAA0ADQAhABIADAAHAKMAaAA0AKMAPACnAEIAQgCnAIwApwCYAIwAjACYAGYAZgCYAKkAqQBxAGkAcQCJAGkAaQBiAF0AYgAqAF0AXQBXAF8AVwBOAF8ATgB6AG4AbQDRANgA0QA5AdgAOQE0AdgAIQFPAeIA4ADdAOIA4gDdAM8A3QDVAM8A1QDSAM8AzwDSAMoA0gC7AMoAuwCTAMoAkwA2AKsAqwA2AEMAlQBDAJwAQwBbAJwAWwDEAJwArwDGAJcADQASABMAEgAVABMAEwAVAAgAFQALAAgAFQAWACgAFgAMACgADACjACgAowA0ACgAKAA0ACcAJwA0AEIANAA8AEIAZgCpAF0AqQBpAF0AXwBOAFgAWABOAG0ATgBuAG0AbgDRAG0A4QDYADQBNAEhAeIA4gDPAL8AzwDKAL8AygCTAL8AvwCTAKsAqwBDAK4ArgBDAK0AQwCVAK0AnACvAJUArwCXAHYAxgDXAJcA1wC8AJcAlwC8AHkADQATABEACAALAAIACwAVACgAFwAoACcAQgCMACcAjABmAF8AZgBdAF8AbQDYAIAA2ADhANYA1gDhANwA3ADhAOIA4QA0AeIA4gC/AKsAngCrAKwAqwCuAKwArACuALAArgCtALAArQCVALAAsACVAK8AdgCXAHkAvACBAHUAgQBkAHUAdQBkACMAZAApACMAKQANABEAEQATAAgAKAAXAAsAFwAnADoAOgAnAD8AJwCMAD8AWABtAIAAbwCAANgA2ADWAL0A1gDOAL0AvQDOALEAsQDOAMEAwQDOAOIAzgDWAOIA1gDcAOIA4gCrAJ4ArACwAJ4AsACvAJ4ArwB2AJ4AvAB1AHkAKQARACMACAACAAQAjABfAD8AXwBYAD8AWABjAD8AbwDYALEA2AC9ALEA4gCeAMEAEQAIACMAIwAIACYACAAEACYAAgALABcAGwAdABgAHQAEABgABAAXABgAGAAXADoAYwBYAG8AWACAAG8AewCeAHYAeQB1AHYAdgB1AHQAdAB1AGoAdQAjAGoAAgAXAAQAHQAcAAQALAAEAB8ABAAcAB8AHwAcAB4AHAAdAB4AHQAbAB4AHgAbABoAGwAYABoAGAA6ABoAOgA/AEUAPwBjAEUAbwCxAMEAwQCeAHsAewB2AHcAdgB0AHcAdwB0AGoAJgAEACAALAAfADoAHwAeADoAHgAaADoARQBjAG8AewB3AGoAIwAmAGoABAAsACAALAA6AEUARQBvADkAbwDBADkAOQDBAHsALABFADkAewBqADkAagAmACAAagAgADkAIAAsADkA'),word=i=>bytes.charCodeAt(i)+256*bytes.charCodeAt(i+1),signed=i=>(word(i)<<16)>>16;
  const points=[],animal=new G.Geometry(),plinth=new G.Geometry(),vertexCount=601,cap=1.02;
  for(let i=0;i<vertexCount;i++){const k=6*i;points.push([signed(k)/1000,cap+signed(k+2)/1000,signed(k+4)/1000]);}
  for(let k=6*vertexCount;k<bytes.length;k+=6)animal.tri(points[word(k)],points[word(k+2)],points[word(k+4)]);
  const rings=[[-.20,1.12,1.48],[.79,1.02,1.37],[.83,1.07,1.43],[cap,1.07,1.43]].map(([y,x,z])=>[[-x,y,-z],[-x,y,z],[x,y,z],[x,y,-z]]);
  for(let i=1;i<rings.length;i++)for(let j=0;j<4;j++){const k=(j+1)%4;plinth.quad(rings[i-1][j],rings[i-1][k],rings[i][k],rings[i][j]);}
  plinth.quad(...rings[rings.length-1]);
  cached={animal,plinth,plant:planting()};return cached;
 };
}

// --- 5. HallStageRoof (ex hall-stage-roof.js) ---
{
 const roofKey='v30-clipped-45-hall-#636968|2|0',fasciaKey='v30-clipped-45-hall-#bebcaf|10|0';
 const shellKeys=new Set(['v30-clipped-45-hall-#dfd8c8|14|0','v30-clipped-45-hall-#dedbcc|10|0']);
 const flutes=new Set(['centennial-tower-recess','centennial-tower-block-returns','centennial-tower-stone']);
 const windowParts=new Set(['centennial-tower-window-stone','centennial-tower-window-reveal','centennial-tower-window-centre']);
 const porticoKeys=new Set(['hall45-band151-stone','hall45-band151-plaque','hall45-doors149-frames','hall45-doors149-glass','hall45-side-doors150-frames','hall45-side-doors150-glass','centennial-pier-courses','centennial-upper-pier-returns','centennial-clerestory-glass','centennial-clerestory-ribs','centennial-plaque-frame','centennial-carved-stone']);
 const width=23.84,depth=26.87,setback=10.80,eave=28.01,crest=34.70,finished=34.80,apexZ=depth/2-setback;
 let registration;
 function survey(){
  if(registration)return registration;
  const world=Y.AlumniSpring.world,o=world(0,-9),a=world(1,-9),b=world(0,-8),lx=Math.hypot(a[0]-o[0],a[1]-o[1]),lz=Math.hypot(b[0]-o[0],b[1]-o[1]);
  const ex=(a[0]-o[0])/lx,ez=(a[1]-o[1])/lx,sx=width/(46.90*lx),sz=depth/(49.90*lz),shellY=eave/29.9563,windowOffset=20.76-sx*22.1529,upperLow=sx*26.8130+windowOffset,upperY=(shellY*29.1181-upperLow)/(29.1181-26.8130);
  const map=(sy,ty)=>({xx:sx*ex*ex+sz*ez*ez,xz:(sx-sz)*ex*ez,zz:sx*ez*ez+sz*ex*ex,sy,ty});
  registration={o,ex,ez,lx,metric:M.transform([o[0],0,o[1]],[1,1,1],Math.atan2(-ez,ex)),shell:map(shellY,0),window:map(sx,windowOffset),upper:map(upperY,upperLow-upperY*26.8130)};
  return registration;
 }
 function fitField(rows,geometry){
  const v=geometry.v,kept=[];let removed=0;
  for(let i=0;i<v.length;i+=24){const ys=[v[i+1],v[i+9],v[i+17]];if(Math.min(...ys)>26){removed++;continue;}if(Math.max(...ys)>26)throw Error('Review the separation of Centennial Hall roof planes');kept.push(...v.subarray(i,i+24));}
  if(!removed||!kept.length)throw Error('Missing Centennial Hall roof field');
  const mesh={v:new Float32Array(kept)};return{geometry:mesh,data:rows,count:1,spatial:Y.Visibility.prepare(rows,mesh)};
 }
 function fitFascia(rows,geometry){
  if(rows.length!==28||rows[21]!==45||rows[0]!==1||rows[5]!==1||rows[10]!==1)throw Error('Review the stage fascia frame');
  const {o,shell:m}=survey(),v=geometry.v.slice(),det=m.xx*m.zz-m.xz*m.xz;
  for(let i=0;i<v.length;i+=24){
   const ys=[v[i+1],v[i+9],v[i+17]];if(Math.max(...ys)<26)continue;if(Math.min(...ys)<26)throw Error('Review the two separate cornices of Centennial Hall');
   for(let k=i;k<i+24;k+=8){const x=v[k]+rows[12]-o[0],z=v[k+2]+rows[14]-o[1],n=M.norm([(m.zz*v[k+3]-m.xz*v[k+5])/det,v[k+4]/m.sy,(m.xx*v[k+5]-m.xz*v[k+3])/det]);v[k]=o[0]+m.xx*x+m.xz*z-rows[12];v[k+2]=o[1]+m.xz*x+m.zz*z-rows[14];v[k+1]=(v[k+1]+rows[13])*m.sy-rows[13];v.set(n,k+3);}
  }
  return{...geometry,v};
 }
 function fitFrame(key,rows,i){
  const s=survey();let map;
  const upperEntry=key==='hall45-entry-box'&&rows[i+13]+rows[i+5]/2>1,centralLip=key==='centennial-cornice'&&Math.hypot(rows[i],rows[i+2])>30;
  if(upperEntry||centralLip||porticoKeys.has(key)||key.startsWith('centennial-fascia-')){const sill=.6586,scale=(12.92-sill)/(14.3595-sill);for(const j of[1,5,9])rows[i+j]*=scale;rows[i+13]=sill+(rows[i+13]-sill)*scale;return true;}
  if(shellKeys.has(key))map=s.shell;
  else if(flutes.has(key)||windowParts.has(key)||key.startsWith('hall-octagon-proportion178-'))map=s.window;
  else if(key==='centennial-stage-upper-stone'||key==='centennial-stage-fittings')map=s.upper;
  else if(key==='v30-box'){
   const mat=rows[i+20],height=rows[i+5],span=Math.hypot(rows[i],rows[i+2]);
   if(mat===2&&Math.abs(height-.15966)<.003&&Math.abs(span-22.70)<.05){const k=.24/span;rows[i]*=k;rows[i+2]*=k;rows[i+12]=s.o[0]-apexZ*s.ez;rows[i+14]=s.o[1]+apexZ*s.ex;rows[i+13]=finished-height/2;return true;}
   if(mat===14&&Math.abs(height-22.9512)<.02&&Math.abs(span-7.813)<.03){const sign=Math.sign((rows[i+12]-s.o[0])*s.ex+(rows[i+14]-s.o[1])*s.ez),size=[3.76,24.87-.60,7.29],centre=[sign*12.48,.60+size[1]/2,8.845];rows.set(M.multiply(s.metric,M.transform(centre,size)),i);return true;}
   const jamb=Math.abs(height-11.775)<.02&&Math.abs(span-.156)<.01,head=Math.abs(height-.3493)<.004&&Math.abs(span-.7103)<.01;
   if(mat!==9||!(jamb||head))return false;
   const oldX=((rows[i+12]-s.o[0])*s.ex+(rows[i+14]-s.o[1])*s.ez)/s.lx,slot=Y.CentralLandmarks.towerSlots[Math.round((Math.abs(oldX)-7)/5)];
   if(!slot)throw Error('Review the six source flutes of the stage tower');
   const shift=(Math.sign(oldX)*slot-oldX)*s.lx;rows[i+12]+=s.ex*shift;rows[i+14]+=s.ez*shift;
   if(head){rows[i]*=1.48/.88;rows[i+2]*=1.48/.88;}
   if(jamb){const shrink=.75*.99788;rows[i+5]-=shrink;rows[i+13]-=shrink/2;}else rows[i+13]-=.75*.99788;
   map=s.window;
  }else return false;
  if(key.startsWith('hall-octagon-proportion178-inner-'))rows.set(M.color('#dde2de'),i+16);
  for(const j of[0,4,8,12]){const pos=j===12,ox=pos?s.o[0]:0,oz=pos?s.o[1]:0,x=rows[i+j]-ox,z=rows[i+j+2]-oz;rows[i+j]=ox+map.xx*x+map.xz*z;rows[i+j+2]=oz+map.xz*x+map.zz*z;rows[i+j+1]=map.sy*rows[i+j+1]+(pos?map.ty:0);}
  return true;
 }
 function stageReturns(engine,s){
  const mesh=new G.Geometry(),low=10.40,high=22.70,light=Y.HallCourtRoof.survey(),toLight=M.multiply(M.inverse(light.matrix),s.metric),clearance=q=>M.apply(toLight,[q[0],0,q[1],1])[0]-light.rimRadius-.18;
  for(const side of[-1,1]){
   const nose=[side*14.32,18.03],inner=[side*10.55,14.19],outer=[side*22.07,10.14],rear=[inner[0]+outer[0]-nose[0],inner[1]+outer[1]-nose[1]];
   let ring=[nose,inner,rear,outer];if(side<0)ring.reverse();
   if(side<0){const clipped=[];for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length],u=clearance(a),v=clearance(b);if(u>=0)clipped.push(a);if(u*v<0)clipped.push(M.lerp(a,b,u/(u-v)));}ring=clipped;}
   const top=q=>[q[0],high,q[1]],bottom=q=>[q[0],low,q[1]];let station=0;
   for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length],next=station+Math.hypot(b[0]-a[0],b[1]-a[1]),ps=[bottom(a),top(a),top(b),bottom(b)],uv=[[station,0],[station,high-low],[next,high-low],[next,0]].map(([u,v])=>[.60*u/1.12,.30*v/.39]);mesh.tri(ps[0],ps[1],ps[2],[uv[0],uv[1],uv[2]]);mesh.tri(ps[0],ps[2],ps[3],[uv[0],uv[2],uv[3]]);station=next;}
   for(let i=2;i<ring.length;i++){const ps=[ring[0],ring[i],ring[i-1]];mesh.tri(...ps.map(top),ps.map(q=>[q[0]*.49,q[1]*.64]));}
  }
  engine.add('centennial-stage-return-walls',mesh,s.metric,'#d5c8b7',[60,45,0,0]);
 }
 Y.HallStageRoof={roofKey,fasciaKey,fitField,fitFascia,fitFrame,emit(engine){
  const bed=new G.Geometry(),tiles=new G.Geometry(),caps=new G.Geometry(),s=survey(),frame=s.metric,corners=[[-width/2,-depth/2],[width/2,-depth/2],[width/2,depth/2],[-width/2,depth/2]],p=(v,y)=>[v[0],y,v[1]],peak=[0,crest,apexZ];
  stageReturns(engine,s);
  for(let side=0;side<4;side++){
   const a=corners[side],b=corners[(side+1)%4],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),along=(-a[0]*dx+(apexZ-a[1])*dz)/(length*length),toHipX=-a[0]-dx*along,toHipZ=apexZ-a[1]-dz*along;
   bed.tri(p(a,eave),peak,p(b,eave));const count=Math.round(length/.30);
   for(let rib=0;rib<count;rib++){const at=(j,end)=>{const u=j/6,t=(rib+.5+(u-.5)*.74)/count,k=end?Math.min(t/along,(1-t)/(1-along)):0;return[a[0]+dx*t+toHipX*k,eave+k*(crest-eave)+.012+.078*Math.sin(u*PI),a[1]+dz*t+toHipZ*k];};for(let j=0;j<6;j++)tiles.quad(at(j,false),at(j,true),at(j+1,true),at(j+1,false));}
   const axis=M.norm(M.sub(peak,p(a,eave))),h=M.norm(M.cross(axis,[0,1,0])),v=M.norm(M.cross(h,axis)),start=p(a,eave+.045),finish=[0,finished-.125*v[1],apexZ],ring=(pt,j)=>M.add(pt,M.add(M.mul(h,.165*Math.cos(j*PI/8)),M.mul(v,.125*Math.sin(j*PI/8))));
   for(let j=0;j<8;j++)caps.quad(ring(start,j),ring(finish,j),ring(finish,j+1),ring(start,j+1));
  }
  for(const[key,g,c,mat]of[['tile-beds',bed,'#4e5456',2],['tile-ribs',tiles,'#565a5b',25],['hip-caps',caps,'#505456',25]])engine.add('centennial-stage-'+key,g,frame,c,[mat,45,0,0]);
 }};
}

// --- 6. HallCourtRoof (ex hall-court-roof.js) ---
{
 const roofKey='v30-flat-roof-45-hall-wings',wingSkins=new Set(['v30-clipped-45-hall-#636968|2|0','v30-clipped-45-hall-#bebcaf|10|0','v30-clipped-45-hall-#d3cfc0|14|0']),shared=new Set(['v30-box','v30-recessFrametrue']);
 const radius=6.32,clear=5.86,deck=10.50,glassY=11.04,pitch=clear/4,hinge=-22,stations=[-15.7,-13.3,24.3,26.6];
 let frame;
 function survey(){
  if(frame)return frame;
  const world=Y.AlumniSpring.world,o=world(0,0),a=world(1,0),b=world(0,1),ax=a[0]-o[0],az=a[1]-o[1],bx=b[0]-o[0],bz=b[1]-o[1],det=ax*bz-az*bx,centre=world(-39.25,5.75),yaw=Math.atan2(-az-bz,ax+bx),matrix=M.transform([centre[0],0,centre[1]],[1,1,1],yaw);
  frame={local:(x,z)=>[((x-o[0])*bz-(z-o[1])*bx)/det,(ax*(z-o[1])-az*(x-o[0]))/det],ax,az,matrix,rimRadius:radius,ring:[[-clear,-clear],[clear,-clear],[clear,clear],[-clear,clear]].map(([x,z])=>{const p=M.apply(matrix,[x,0,z,1]);return[p[0],p[2]];})};
  return frame;
 }
 const inset=(x,z)=>{const[a,b,c,d]=stations;if(x>=hinge||z<=a||z>=d)return 0;return(hinge-x)*.79*(z<b?(z-a)/(b-a):z>c?(d-z)/(d-c):1);};
 function fitRow(key,data,i){
  const {local,ax,az}=survey(),[x,z]=local(data[i+12],data[i+14]),mat=data[i+20],ridge=key==='v30-box'&&mat===2&&Math.abs(x+28)<.02,side=key==='v30-box'&&mat===14&&Math.abs(x+21.5)<.02&&Math.abs(z-7)<.02,window=Math.abs(x+35.1)<.14&&(key==='v30-recessFrametrue'||mat===5);
  if(!ridge&&!side&&!window)return false;
  const half=side?5.5:ridge?5.78:0,left=inset(x-half,z),right=inset(x+half,z);if(!left&&!right)return false;
  data[i+12]+=(left+right)*.5*ax;data[i+14]+=(left+right)*.5*az;
  if(half){const change=(right-left)/(2*half),l2=ax*ax+az*az;for(const j of[0,4,8]){const d=(data[i+j]*ax+data[i+j+2]*az)*change/l2;data[i+j]+=ax*d;data[i+j+2]+=az*d;}}
  return true;
 }
 function partition(poly,axis,edge){
  let above=[],below=[],p=poly.at(-1),a=p[axis]-edge;if(!poly.some(q=>q[axis]<edge-1e-7)||!poly.some(q=>q[axis]>edge+1e-7))return[poly];
  for(const q of poly){const b=q[axis]-edge;if(a*b<0){const t=a/(a-b),cut=p.map((n,k)=>n+t*(q[k]-n));above.push(cut);below.push(cut);}if(b>=0)above.push(q);if(b<=0)below.push(q);p=q;a=b;}
  return[above,below];
 }
 function fitSkin(rows,geometry){
  const s=survey(),v=geometry.v,faces=new G.Geometry();
  if(rows.length!==28||rows[21]!==45||rows[0]!==1||rows[5]!==1||rows[10]!==1)throw Error('Review the Hall roof mesh frame');
  for(let i=0;i<v.length;i+=24){
   const tri=[0,8,16].map(j=>{const p=Array.from(v.subarray(i+j,i+j+8));return[...p,...s.local(p[0]+rows[12],p[2]+rows[14])];});
   if(tri.every(p=>p[8]>=hinge-.0001)||tri.every(p=>p[9]<=stations[0])||tri.every(p=>p[9]>=stations[3])){faces.v.push(...v.subarray(i,i+24));continue;}
   let pieces=partition(tri,8,hinge);for(const z of stations)pieces=pieces.flatMap(poly=>partition(poly,9,z));
   const pos=p=>{const shift=inset(p[8],p[9]);return[p[0]+s.ax*shift,p[1],p[2]+s.az*shift];};
   for(const poly of pieces)for(let j=2;j<poly.length;j++){const pts=[poly[0],poly[j-1],poly[j]],ps=pts.map(pos),n=M.cross(M.sub(ps[1],ps[0]),M.sub(ps[2],ps[0]));if(Math.hypot(...n)<1e-9)continue;const old=M.cross(M.sub(pts[1],pts[0]),M.sub(pts[2],pts[0])),normal=M.mul(M.norm(n),M.dot(old,pts[0].slice(3,6))<0?-1:1);faces.tri(...ps,pts.map(p=>p.slice(6,8)),[normal,normal,normal]);}
  }
  const mesh={...geometry,v:new Float32Array(faces.v)};return{geometry:mesh,data:rows,count:1,spatial:Y.Visibility.prepare(rows,mesh)};
 }
 function aperture(v,rows){const inv=M.inverse(rows.subarray(0,16)),ring=survey().ring.map(([x,z])=>{const p=M.apply(inv,[x,0,z,1]);return[p[0],p[2]];}),xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);return Y.CampusTerrain.cutFootprint(v,{bounds:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],cutPolygons:[ring]});}
 Y.HallCourtRoof={roofKey,wingSkins,shared,fitRow,fitSkin,aperture,survey,emit(engine){
  const geometry={stone:new G.Geometry(),framing:new G.Geometry(),seals:new G.Geometry(),glazing:new G.Geometry(),lantern:new G.Geometry()},{stone,framing,seals,glazing,lantern}=geometry,m=survey().matrix;
  const at=(p,y)=>[p[0],y,p[1]],square=r=>[[-r,-r],[r,-r],[r,r],[-r,r]],oct=[[-1,-2],[1,-2],[2,-1],[2,1],[1,2],[-1,2],[-2,1],[-2,-1]].map(p=>p.map(n=>n*pitch));
  const band=(g,o,oy,inn,iy)=>{for(let i=0;i<o.length;i++){const j=(i+1)%o.length;g.quad(at(o[i],oy),at(inn[i],iy),at(inn[j],iy),at(o[j],oy));}};
  const beam=(a,b,w,d)=>{const dx=b[0]-a[0],dz=b[2]-a[2],k=w*.5/Math.hypot(dx,dz),nx=-dz*k,nz=dx*k,ends=[a,b].map(p=>[[p[0]-nx,p[1],p[2]-nz],[p[0]+nx,p[1],p[2]+nz],[p[0]+nx,p[1]-d,p[2]+nz],[p[0]-nx,p[1]-d,p[2]-nz]]);for(let i=0;i<4;i++){const j=(i+1)%4;framing.quad(ends[0][i],ends[0][j],ends[1][j],ends[1][i]);}};
  const rim=square(radius),inner=square(clear);band(stone,rim,deck-.065,rim,glassY-.09);band(stone,rim,glassY-.09,square(radius-.09),glassY+.016);band(stone,square(radius-.09),glassY+.016,inner,glassY+.016);band(stone,inner,glassY+.016,inner,deck-.24);
  const pane=ps=>{for(let i=2;i<ps.length;i++)glazing.tri(at(ps[0],glassY),at(ps[i],glassY),at(ps[i-1],glassY));};
  for(let x=-4;x<4;x++)for(let z=-4;z<4;z++){const cs=[[x,z],[x+1,z],[x+1,z+1],[x,z+1]],panel=cs.filter(([a,b])=>Math.abs(a)>=2||Math.abs(b)>=2);if(Math.abs(x+.5)<2&&Math.abs(z+.5)<2){const corner=panel.filter(([a,b])=>Math.abs(a)+Math.abs(b)>=3);if(corner.length===3)pane(corner.map(p=>p.map(n=>n*pitch)));}else pane(cs.map(p=>p.map(n=>n*pitch)));}
  const inside=(a,b)=>Math.abs(a)<2&&Math.abs(b)<2&&Math.abs(a)+Math.abs(b)<3;
  for(let i=-4;i<=4;i++)for(let j=-4;j<4;j++)for(const turn of[false,true]){if(inside(i,j+.5))continue;const q=t=>at(turn?[t*pitch,i*pitch]:[i*pitch,t*pitch],glassY+.035),a=q(j),b=q(j+1),dx=turn?0:.073,dz=turn?.073:0,lo=glassY+.008,seal=[[a[0]-dx,lo,a[2]-dz],[a[0]+dx,lo,a[2]+dz],[b[0]+dx,lo,b[2]+dz],[b[0]-dx,lo,b[2]-dz]];if(!turn)seal.reverse();seals.quad(...seal,[0,1,0]);beam(a,b,.096,.24);}
  const seat=glassY+.25,crest=glassY+1.68;band(framing,oct,glassY-.14,oct,seat);
  for(let i=0;i<8;i++){const a=at(oct[i],seat),b=at(oct[(i+1)%8],seat),top=[0,crest,0],mid=p=>[(p[0]+top[0])/2,(p[1]+crest)/2+.012,(p[2]+top[2])/2];lantern.tri(a,top,b);beam(a,b,.11,.13);beam([a[0],seat+.035,a[2]],[0,crest+.035,0],.076,.094);beam(mid(a),mid(b),.055,.073);}
  const finish={stone:['#b7b3a4',24],framing:['#a9ada3',29],seals:['#606862',29],glazing:['#848a78',28],lantern:['#9a9e8b',28]};
  for(const[name,g]of Object.entries(geometry))engine.add('centennial-court-'+name,g,m,finish[name][0],[finish[name][1],45,0,0]);
 }};
}

// --- 7. HonghuOfficeFront (ex honghu-office-front.js) ---
{
 const sill=1.10,eave=7.75,returnKey='105-face-4-fitted-box';
 function emit(builder,feature){
  const ring=feature.geometry.coordinates[0],cube=builder.geo('box',G.box);
  const face=(name,start,end,bays,main)=>{
   const dx=end[0]-start[0],dz=end[1]-start[1],length=Math.hypot(dx,dz),key='105-east-'+name+'-observed',openings=[];
   for(let i=0;i<bays;i++){const x=(i+.5)*length/bays;if(main&&i===0){openings.push({x,w:3.98,lo:.12,hi:3.38,door:true},{x,w:1.76,lo:4.65,hi:6.82,upperDoorBay:true});continue;}const w=!main&&i===1?1.12:1.76;openings.push({x,w,lo:sill,hi:3.12},{x,w,lo:4.65,hi:6.82});}
   builder.local(start[0],0,start[1],-Math.atan2(dz,dx),()=>{
    const box=(x,y,z,w,h,d,colour,material,leaf=false)=>builder.mesh(key+(leaf?'-105-closed-red-leaves-box':'-box'),cube,x,y,z,w,h,d,colour,material);
    const levels=[...new Set([0,sill,eave,...openings.flatMap(o=>[o.lo,o.hi])])].sort((a,b)=>a-b);
    for(let i=1;i<levels.length;i++){const lo=levels[i-1],hi=levels[i],wall=(l,r)=>{if(r>l)box((l+r)/2,(lo+hi)/2,-.17,r-l,hi-lo,.34,hi<=sill?'#a5a69d':'#e4e2d8',24);};let left=0;for(const o of openings){if(o.lo>lo||o.hi<hi)continue;wall(left,o.x-o.w/2);left=o.x+o.w/2;}wall(left,length);}
    for(const{x,w,lo,hi,door,upperDoorBay}of openings){
     const h=hi-lo,mid=(lo+hi)/2;
     if(door){box(x,mid,-.28,w,h,.07,'#453b34',6);for(const side of[-1,1]){box(x+side*(w/2-.07),mid,-.055,.14,h,.25,'#56483c',6);box(x+side*w/4,mid,-.22,w/2-.14,h-.22,.04,'#514337',6);}box(x,hi-.085,-.055,w,.17,.25,'#514337',6);box(x,lo+.025,-.11,w,.05,.38,'#aaa99f',24);}
     else if(upperDoorBay){box(x,mid,-.13,w,h,.07,'#59403b',6);box(x,lo-.045,.025,w+.16,.09,.24,'#c0bfb4',24);}
     else{box(x,mid,-.15,w,h,.04,'#473e33',6);for(const side of[-1,1]){box(x+side*w/4,mid,-.106,w/2-.06,h-.10,.038,'#963f32',6,true);box(x+side*w/2,mid,-.01,.065,h+.06,.14,'#784334',6);}box(x,mid,-.073,.052,h-.06,.042,'#784034',6);for(const y of[lo+.20,mid,hi-.18])box(x,y,-.074,w-.10,.036,.036,'#834335',6);for(const y of[lo,hi])box(x,y,-.01,w+.065,.065,.14,'#784334',6);box(x,lo-.045,.025,w+.16,.09,.24,'#c0bfb4',24);}
    }
    box(length/2,eave-.23,.10,length,.38,.40,'#3c6558',6);for(let x=.60;x<length;x+=2.4)box(x,eave-.23,.305,.45,.13,.024,'#bcb69c',9);
   });
  };
  face('main',ring[4],ring[3],6,true);face('transverse',ring[6],ring[5],3,false);
 }
 function fitReturnWall(source,feature){
  const ring=feature.geometry.coordinates[0],span=Math.hypot(ring[4][0]-ring[5][0],ring[4][1]-ring[5][1]),near=(a,b)=>Math.abs(a-b)<.0001,panels=[],mouldings=[];
  for(let i=0;i<source.length;i+=28){if(source[i+21]!==337||source[i+20]!==24||!near(Math.hypot(source[i],source[i+2]),span))continue;const y=source[i+13],h=source[i+5],depth=Math.hypot(source[i+8],source[i+10]);if(near(depth,.34)&&((near(y,.25)&&near(h,.50))||(near(y,.80)&&near(h,.60))))panels.push(i);if(near(y,.50)&&near(h,.085)&&near(depth,.11))mouldings.push(i);}
  const grey=Float32Array.from(M.color('#a5a69d'));
  if(panels.length===2&&!mouldings.length&&panels.every(i=>grey.every((v,k)=>Math.fround(source[i+16+k])===v)))return source;
  if(panels.length!==2||mouldings.length!==1)throw Error('Unrecognized Red Lake return wall');
  const rows=new Float32Array(source);for(const i of panels)rows.set(grey,i+16);rows.copyWithin(mouldings[0],mouldings[0]+28);return rows.subarray(0,rows.length-28);
 }
 Y.HonghuOfficeFront={emit,returnKey,fitReturnWall};
}

// --- 8. IslandUpperPath (ex island-upper-path.js) ---
{
 const coordinates=[
  -134919,473100,59085,-58371,468028,-5001,-138559,468298,-5001,-93058,468073,-5701,-139300,468235,-5701,-139300,468235,-5701,-56445,467945,-5701,-135538,472600,60516,-61251,473081,51223,-57262,468123,-4104,-133297,473100,59553,-60595,472585,51852,-55794,468013,-5001,12733,472866,42668,10038,467777,-5001,-59836,473079,51059,13469,472386,43288,-43404,467899,-5701,10700,467710,-5701,-121494,473100,128205,-48678,473100,107407,-61138,473090,52619,-134705,473100,61125,-122033,472600,129087,-47849,472600,107898,-47330,473100,107022,21388,473100,87395,12906,472908,44058,-59739,473089,52457,22199,472600,87891,-94849,473100,195913,-23321,473100,158453,-48215,473100,108731,-121098,473100,129548,-95213,472600,196894,-22387,472600,158755,-22318,473100,157330,20632,473100,89067,-46845,473100,108339,36786,473100,126975,22053,473100,89437,-20412,473100,156930,37667,472600,127304,-52792,473100,257659,-23535,473100,160146,-94191,473100,197149,-52542,472600,259263,-3654,473100,215217,-22341,473100,161036,-51168,473100,257118,-2840,472600,215432,-21529,473100,159095,59034,473100,159933,37439,473100,128213,-2519,473100,214215,59960,472600,160050,2980,473100,308260,43044,473100,251872,-2811,473100,216340,-51490,473100,259268,3096,472600,309305,44003,472600,251730,43855,473100,250729,89042,473100,187130,59955,473100,160987,-1742,473100,215397,89975,472600,187027,65840,473100,344078,96382,473100,275532,44244,473100,252600,4115,473100,309079,66165,472600,345067,97308,472600,275174,96512,473100,274060,89436,473100,188994,45071,473100,251435,126317,473121,208349,90782,473100,188286,97779,473100,272397,127215,472620,208052,
  129767,473114,366910,97240,473100,277045,67113,473100,344660,130930,472612,368065,152413,472930,288331,98401,473100,276139,130843,473113,365769,153285,472421,287810,152789,472930,286980,170330,472945,224009,127592,473121,208928,98294,473100,274679,171180,472473,223567,131804,473111,367535,205678,473100,314757,153731,472909,288815,195113,473100,380989,195688,472600,381826,206450,472600,314360,154114,472911,287441,218519,473100,234247,171678,472989,224387,205909,473100,313307,219315,472600,233699,196496,473100,381211,263458,473077,324717,207030,473100,315168,259239,473100,388123,259889,472600,388898,264198,472576,324132,262960,473074,323213,219662,473100,235971,207250,473100,313786,269105,473091,239852,220511,473100,234534,263672,473071,321498,269848,472591,239229,320642,473100,390238,264784,473079,325875,260635,473100,388223,322223,472600,390992,321864,473100,313921,265525,473077,324594,321531,473100,389127,322568,472600,313075,321870,473100,312495,322184,473100,241670,270501,473092,239951,264957,473074,323276,322887,472600,240993,322926,473100,390288,379625,473100,320415,323264,473100,313861,380239,473096,390031,380319,472600,319790,380945,472599,390728,323270,473100,312452,378928,473100,241437,323584,473100,241690,379612,473100,319004,379622,472600,240734,438605,473101,389268,437346,473100,317176,381025,473100,320451,381639,473100,390019,439317,472601,389959,438033,472600,316435,436669,473100,315813,380340,473100,242811,381013,473100,319049,436010,473106,240691,381032,473100,241415,437296,473100,314334,436698,472606,239982,495997,473100,388102,438768,473100,318432,440005,473101,389245,497453,472600,388773,495012,473100,313263,439437,473100,317041,
  496707,473100,386761,495695,472600,312516,494980,473100,311863,493313,473100,239527,437410,473106,240667,438720,473100,315687,493996,472600,238813,554922,473100,386548,552656,473100,309630,496411,473100,313172,498137,473100,388054,553334,472600,308886,555642,472600,387230,552615,473100,308229,550547,473100,238013,494712,473100,239494,496379,473100,311771,551226,472600,237295,556321,473100,386508,610440,473100,310606,554056,473100,309599,612925,473100,384718,611117,472600,309918,613648,472600,385396,609610,473100,309191,551986,473100,239316,554014,473100,308198,607945,473100,236202,552673,473100,237949,610349,473100,307886,608621,472600,235480,670240,473100,382663,611886,473100,311949,614324,473100,384671,671683,472600,383312,668333,473100,313785,612674,473100,310705,670904,473100,381269,669008,472600,313121,611795,473100,309254,665298,473100,234145,609344,473100,236155,668279,473100,312380,665971,472600,233421,728850,473100,380355,725912,473100,308558,669733,473100,313757,672355,473100,382585,726581,472600,307793,729578,472600,381027,725854,473100,307157,722774,473100,231879,666697,473100,234093,669679,473100,312356,723444,472600,231152,786718,473100,377909,783307,473100,299489,727306,473100,308387,730249,473100,380298,783973,472600,298674,787448,472600,378578,782594,473100,298184,724223,473100,233070,727248,473100,306978,780262,473100,229449,724955,473100,231789,783188,473100,296750,780930,472600,228720,843880,473100,375360,784766,473100,300801,788117,473100,377848,845279,472600,375998,840870,473100,294702,785334,473100,299265,844481,473100,373865,841536,472600,293945,840806,473100,293302,837776,473100,226884,781660,473100,229388,784640,473100,297917,838443,472600,226154,845946,473100,375266,898901,473100,299959,842272,473100,294716,902308,473100,372658,899572,472600,299318,903040,472600,373325,842207,473100,293304,895351,473100,224221,839174,473100,226821,898835,473100,298547,896018,472600,223489,903706,473100,372593,956956,473107,305380,900308,473100,300090,960040,473100,369924,
  957627,472608,304740,960773,472600,370590,956108,473107,303895,896823,473100,225709,900242,473100,298678,952948,473149,221493,897379,473100,224126,956820,473108,302517,953614,472643,220761,1016878,472965,367200,958415,473108,306565,961439,473100,369857,1018454,472451,367825,1014577,472943,301672,959177,473108,305339,1017665,472954,365999,1015242,472436,300927,1014509,472944,300274,1010594,473000,218730,954347,473140,221426,958292,473109,303994,1011260,472504,217997,1019119,472943,367092,1072415,473060,302623,1015977,472928,301640,1075365,473044,364398,1073083,472564,301934,1076097,472548,365064,1015909,472929,300238,1068277,473079,215967,1011993,473004,218663,1072348,473063,301221,1068943,472579,215234,1132949,473099,361676,1129755,473100,293225,1073812,473066,302523,1076763,473052,364332,1130418,472600,292405,1133681,472599,362343,1129128,473100,291910,1069746,473080,217365,1073745,473069,301114,1126023,473100,213238,1070344,473081,215869,1129618,473100,290277,1126690,472600,212506,1189731,473100,359065,1131208,473100,294323,1134347,473099,361611,1191245,472600,359697,1187512,473100,292708,1131984,473100,293094,1190458,473100,357781,1188181,472600,292003,1131086,473100,291700,1183795,473107,210581,1127422,473100,213173,1187449,473100,291308,1184462,472608,209850,1247989,473100,356502,1244982,473100,285869,1188910,473100,292621,1191913,473100,358966,1245649,472600,285084,1248718,472600,357171,1244922,473100,284466,1241668,473148,208037,1185193,473108,210519,1188846,473100,291218,1242337,472649,207307,1305429,473165,354138,1302564,473115,281298,1246377,473100,285728,1249388,473100,356443,1303235,472613,280543,1306156,472666,354808,1301833,473114,279952,1243125,473149,209349,1246317,473100,284329,1299589,473013,205653,1243781,473146,207948,1302454,473111,278510,1300260,472512,204924,1362092,473035,352024,1304015,473115,282567,1306828,473167,354083,1363545,472530,352670,1360004,473099,272233,1304564,473112,281041,1362773,473032,350656,1360675,472599,271418,1359954,473099,270824,1357576,473100,203489,1300987,473010,205598,1303903,473111,279728,1358250,472600,202764,1364220,473028,351948,1417969,473100,278313,1361403,473099,272201,1420085,473099,350145,1418651,472600,277682,1420805,472599,350823,1361353,473100,270787,1415709,473100,201610,1358975,473100,203441,1417927,473100,276900,1416388,472601,200888,1477249,473168,348667,1475493,473131,269213,1419369,473100,278276,1421484,473099,350105,1476175,472630,268394,1477964,472667,349349,1474808,473131,267906,1417145,473100,202798,1419327,473100,276864,1473966,473103,200103,1417909,473101,201549,1475433,473131,266500,1474650,472603,199385,
  1533632,473100,347682,1476924,473130,270593,1478648,473165,348637,1534998,472600,348359,1533296,473100,270902,1477592,473129,269139,1534270,473100,346187,1533987,472600,270223,1476860,473130,267715,1532366,473100,199083,1475365,473103,200073,1533277,473100,269500,1533057,472600,198371,1535689,473100,347654,1590920,473100,283446,1534698,473100,271096,1590093,473100,347322,1591628,472600,282885,1590784,472600,348018,1534680,473100,269659,1592017,473085,198735,1533766,473100,199067,1590939,473100,282017,1592727,472582,198031,1641799,473100,350046,1647840,473021,285092,1592318,473100,283603,1591493,473100,347355,1642434,472600,350781,1648606,472520,284413,1647297,473018,283677,1593397,473087,200355,1592337,473100,282203,1655560,473096,202086,1594060,473082,198803,1648096,473019,282336,1656325,472596,201425,1691335,473082,357200,1649105,473021,286610,1643192,473100,350184,1692692,472582,358105,1705620,473154,285245,1649842,473023,285116,1692344,473083,356160,1706462,472657,284547,1705882,473155,283846,1719471,473212,211255,1656954,473096,202223,1649374,473022,283715,1720293,472710,210666,1693504,473083,357569,1759260,473194,307931,1706990,473158,285535,1743519,473106,368725,1744028,472606,369556,1760088,472686,307524,1707254,473159,284125,1780765,473100,224870,1720848,473209,211507,1759614,473185,306560,1781624,472600,224344,1794682,473150,383638,1818663,473100,309528,1760627,473185,308237,1744875,473107,369074,1795139,472652,384500,1819618,472600,308849,1818525,473100,308125,1781802,473100,226448,1760987,473177,306844,1840431,472996,242256,1782885,473100,225442,1819512,473100,306905,1841319,472479,241786,1845537,473106,401380,1819579,473100,311243,1796015,473148,384065,1846585,472608,402487,1875554,473100,322555,1820621,473100,309801,1846669,473100,400251,1876488,472600,322053,1876046,473100,321232,1897950,474673,262314,1841764,472991,242683,1820519,473100,308340,1898855,474323,261889,1847479,473105,402090,1921233,473644,363863,1876782,473100,323270,1896786,473100,421754,1897164,472600,422658,1922070,473197,363679,1877308,473100,321855,1948237,477000,299916,1941358,477000,279584,1899261,474806,262805,1921811,473707,362494,1948575,477000,300915,1941064,477000,278713,1947354,473708,444016,1974129,476778,386076,1922444,473700,364593,1898077,473100,422296,1947701,473207,444934,1975070,476560,385709,1922989,473761,363303,1970492,477000,365697,1960392,477000,335843,1955506,477000,321402,1954520,477000,318486,1948913,477000,301914,1974136,476817,384563,1972153,477000,370607,1976010,477000,382007,1973815,477000,375518,1975346,476928,383444,1976336,477000,382970,1997114,476887,467640,1974906,476794,387733,1948627,473778,444599,1998199,476408,468931,1976132,476902,386914,1986628,477000,413390,1981008,477000,396782,1977925,477000,387668,1998382,476932,466974,2002159,477000,459296,2002477,477000,460235,1977626,477000,386783,1977326,477000,385898,1976662,477000,383933,1976010,476930,385344,2006581,477000,472368,2002794,477000,461175,1999134,476937,468618,2006901,477000,473313,
  2219904,475274,416624,2183899,477000,397057,2201232,477000,450525,2220857,474674,416345,2183586,477000,396090,2201528,477000,451439,2239317,476001,501192,2216633,477000,498031,2219448,477000,506715,2225593,477000,525670,2216393,477000,497291,2225887,477000,526577,2240429,475398,500640,2201824,477000,452352,2270858,473006,444935,2221131,475181,417298,2206364,477000,466354,2216153,477000,496551,2240052,475912,499881,2271812,472513,444665,2230091,477000,539545,2240546,475915,501862,2226181,477000,527484,2249723,477000,600106,2279359,473847,547729,2280208,473280,547650,2250016,477000,601009,2279333,473791,545532,2271301,473006,447008,2241277,475825,500559,2321410,473260,473410,2272617,473017,445922,2280721,473691,545322,2322365,472774,473144,2297687,474652,630750,2279916,473861,549588,2250309,477000,601913,2251105,477000,604368,2251424,477000,605353,2298706,474102,632132,2332736,472984,570618,2281181,473743,548821,2298999,474530,630195,2333732,472477,570279,2333430,472971,569392,2371666,473112,501871,2322629,473264,474098,2281204,473702,547311,2372620,472605,501607,2348912,473100,659689,2389708,473242,587109,2334069,472982,571105,2299661,474516,631867,2349178,472600,660644,2390751,472748,586681,2390412,473248,585855,2421723,473260,530150,2372884,473103,502561,2334779,472969,569852,2422675,472756,529884,2350132,473100,660375,2431934,473187,629910,2390903,473246,587839,2399740,473164,688104,2400012,472665,689058,2432798,472692,629794,2431900,473205,627870,2422202,473258,532155,2391618,473253,586567,2471674,473100,558076,2423507,473252,531151,2433269,473216,627497,2472624,472600,557805,2450292,473157,715842,2432502,473172,631775,2400964,473167,688783,2451293,472653,717189,2486216,473106,651050,2433750,473187,630909,2451583,473147,715179,2487210,472606,650682,2486886,473106,649808,2521623,473100,585485,2472899,473100,558754,2433800,473201,629429,2522570,472600,585205,2452243,473145,716903,2533834,473101,684569,2487450,473106,651710,2502812,473067,743883,2503105,472559,744833,2534737,472601,684351,2488120,473106,650469,2571680,473202,612205,2522855,473100,586151,2534488,473101,683317,2572622,472705,611914,2555323,473181,770874,2586151,473238,709304,2535046,473101,685270,2504052,473071,744532,2555633,472685,771820,2587098,472741,708976,2586213,473238,707786,2572247,473203,614142,2535696,473101,684028,2621853,473218,637999,2573516,473208,613161,2587464,473243,706682,2622789,472706,637693,2608013,473311,796653,2586874,473239,710988,2556575,473184,771501,2609051,472817,797940,2639163,473100,732518,2588118,473244,710186,2609259,473308,795860,2640103,472600,732165,2639761,473100,731252,2672161,473100,662622,2623105,473202,638627,2588054,473244,708630,2673089,472600,662296,2663076,473100,821959,2693609,473100,752286,2640464,473100,733041,2609986,473316,797599,2663432,472600,822893,2694550,472600,751882,2694172,473100,751001,2722721,473100,685855,2673426,473100,663221,2641064,473100,731769,2723638,472600,685506,2664357,473100,822524,2745422,473099,777996,2694896,473100,752837,2718418,473100,845400,2718803,472600,846322,2746312,472595,777657,2745271,473098,776357,2723451,473100,687676,2695459,473100,751553,2773682,471988,707458,2724652,473100,686695,2746472,473093,775376,2774587,471457,707081,2774240,472913,866719,2746240,473097,779719,2719717,473100,845922,2775353,472390,867893,2799755,471724,797639,2747415,473091,778798,2775388,472879,865718,2800650,471204,797217,2747232,473090,777244,2797955,471600,725865,2774981,471950,707981,2796193,471600,716077,2807154,471600,776969,2800227,471709,796321,2807403,471600,778351,2796048,471600,715273,2776253,472864,867455,2811708,471600,802272,2801067,471699,798131,2824955,471600,875865,2826453,471600,884190,2826595,471600,884975,2811563,471600,801464,2811418,471600,800657,2807651,471600,779734,2801538,471686,796812,2811455,471600,800865
 ];
 const indices=[
  3,4,2,5,2,4,4,4,5,1,3,2,2,5,0,3,1,6,0,5,7,7,6,1,1,0,7,10,6,7,6,10,9,11,10,7,6,9,6,10,11,8,11,6,9,9,8,11,6,11,15,16,15,11,6,15,12,15,16,13,17,6,12,14,13,16,14,17,12,14,16,18,17,14,18,11,7,22,19,22,7,11,22,21,19,7,23,20,11,21,24,19,23,11,20,24,19,24,20,16,11,28,24,28,11,16,28,27,28,24,25,29,16,27,29,25,24,29,27,26,25,29,26,24,23,33,30,33,23,24,33,32,30,23,34,31,24,32,35,30,34,24,31,35,30,35,31,37,24,38,36,38,24,24,37,29,36,24,35,35,29,37,37,36,35,29,35,41,42,41,35,29,41,40,41,42,39,42,29,40,40,39,42,44,34,45,43,45,34,34,44,35,43,34,46,46,35,44,44,43,46,35,46,49,50,49,46,35,49,48,49,50,47,50,35,48,48,47,50,53,35,51,54,51,35,35,53,42,54,35,50,55,42,53,55,54,50,55,53,52,54,55,52,50,46,59,60,59,46,50,59,58,59,60,56,57,50,58,61,56,60,50,57,61,56,61,57,55,50,65,61,65,50,55,65,64,65,61,62,63,55,64,66,62,61,55,63,66,62,66,63,61,60,70,71,70,60,61,70,69,70,71,67,68,61,69,72,67,71,61,68,72,67,72,68,74,61,75,73,75,61,61,74,66,73,61,72,72,66,74,74,73,72,79,77,76,78,77,66,77,79,66,78,66,72,78,79,76,79,78,72,81,71,82,80,82,71,71,81,72,80,71,83,83,72,81,81,80,83,87,85,84,86,85,72,85,87,72,86,72,83,86,87,84,87,86,83,79,72,91,87,91,72,79,91,90,91,87,88,89,79,90,92,88,87,79,89,92,88,92,89,95,83,93,97,93,83,83,95,87,93,97,96,98,87,95,98,96,97,98,95,94,96,98,94,101,87,99,102,99,87,87,101,92,102,87,98,100,92,101,103,102,98,92,100,103,102,103,100,98,97,104,108,104,97,98,104,106,104,108,107,109,98,106,109,107,108,109,106,105,107,109,105,111,98,112,110,112,98,98,111,103,110,98,109,109,103,111,111,110,109,116,114,113,115,114,103,114,116,103,115,103,109,115,116,113,116,115,109,118,108,119,117,119,108,108,118,109,117,108,120,120,109,118,118,117,120,124,122,121,123,122,109,122,124,109,123,109,120,123,124,121,124,123,120,116,109,128,124,128,109,116,128,127,128,124,125,126,116,127,126,125,124,116,126,129,126,124,129,120,132,124,132,120,130,134,124,132,135,130,120,134,132,131,130,135,133,133,134,131,134,133,135,124,138,129,138,124,136,137,129,138,139,136,124,129,137,140,139,124,134,139,140,137,140,139,134,144,134,135,134,144,143,142,134,143,145,144,135,134,142,146,144,145,141,145,146,142,142,141,145,140,134,148,149,148,134,146,140,148,147,149,134,146,148,147,147,134,146,153,151,150,152,151,140,151,153,140,152,140,146,152,153,150,153,152,146,157,155,154,145,155,146,155,157,146,155,145,156,145,157,154,154,156,145,161,159,158,160,159,146,159,161,146,160,146,157,160,161,158,161,160,157,163,153,164,165,164,153,153,163,166,165,153,146,161,166,163,161,165,146,161,163,162,165,161,162,168,161,169,170,169,161,161,168,171,170,161,157,172,171,168,172,170,157,172,168,167,170,172,167,174,166,175,176,175,166,166,174,177,176,166,161,171,177,174,171,176,161,171,174,173,176,171,173,182,171,180,172,180,171,182,180,179,180,172,178,181,182,179,183,178,172,182,181,183,178,183,181,182,185,184,171,185,177,185,182,177,185,171,186,171,182,184,184,186,171,190,188,187,189,188,177,188,190,177,189,177,182,189,190,187,190,189,182,194,192,191,183,192,182,192,194,182,192,183,193,183,194,191,191,193,183,198,196,195,197,196,182,196,198,182,197,182,194,197,198,195,198,197,194,200,190,201,182,201,190,190,200,203,201,182,199,202,203,200,202,199,182,203,202,198,202,182,198,205,198,206,207,206,198,198,205,208,207,198,194,209,208,205,204,207,194,209,205,204,204,194,209,214,203,212,213,212,203,214,212,211,213,203,198,208,214,211,208,213,198,208,211,210,213,208,210,216,208,217,218,217,208,208,216,219,218,208,209,220,219,216,220,218,209,220,216,215,218,220,215,219,222,221,208,222,214,222,219,214,222,208,223,208,219,221,221,223,208,227,225,224,226,225,214,225,227,214,226,214,219,226,227,224,227,226,219,231,229,228,220,229,219,229,231,219,229,220,230,220,231,228,228,230,220,235,233,232,234,233,219,233,235,219,234,219,231,234,235,232,235,234,231,237,227,238,239,238,227,227,237,240,239,227,219,235,240,237,235,239,219,235,237,236,239,235,236,245,235,243,231,243,235,245,243,242,243,231,241,244,245,242,246,241,231,245,244,246,241,246,244,248,240,249,235,249,240,240,248,251,249,235,247,250,251,248,250,247,235,251,250,245,250,235,245,
  256,245,254,246,254,245,256,254,253,254,246,252,255,256,253,257,252,246,256,255,257,252,257,255,256,259,258,245,259,251,259,256,251,259,245,260,245,256,258,258,260,245,264,262,261,263,262,251,262,264,251,263,251,256,263,264,261,264,263,256,268,266,265,257,266,256,266,268,256,266,257,267,257,268,265,265,267,257,272,270,269,271,270,256,270,272,256,271,256,268,271,272,269,272,271,268,274,264,275,276,275,264,264,274,277,276,264,256,272,277,274,272,276,256,272,274,273,276,272,273,282,272,280,268,280,272,282,280,279,280,268,278,281,282,279,283,278,268,282,281,283,278,283,281,285,277,286,272,286,277,277,285,288,286,272,284,287,288,285,287,284,272,288,287,282,287,272,282,290,282,291,292,291,282,282,290,293,292,282,283,294,293,290,294,292,283,294,290,289,292,294,289,293,296,295,282,296,288,296,293,288,296,282,297,282,293,295,295,297,282,301,299,298,300,299,288,299,301,288,300,288,293,300,301,298,301,300,293,305,303,302,294,303,293,303,305,293,303,294,304,294,305,302,302,304,294,309,307,306,308,307,293,307,309,293,308,293,305,308,309,306,309,308,305,311,301,312,293,312,301,301,311,314,312,293,310,313,314,311,313,310,293,314,313,309,313,293,309,316,309,317,318,317,309,309,316,319,318,309,305,320,319,316,320,318,305,320,316,315,318,320,315,322,314,323,324,323,314,314,322,325,324,314,309,319,325,322,319,324,309,319,322,321,324,319,321,327,319,328,329,328,319,319,327,330,329,319,320,331,330,327,331,329,320,331,327,326,329,331,326,330,333,332,319,333,325,333,330,325,333,319,334,319,330,332,332,334,319,338,336,335,337,336,325,336,338,325,337,325,330,337,338,335,338,337,330,342,340,339,331,340,330,340,342,330,340,331,341,331,342,339,339,341,331,346,344,343,345,344,330,344,346,330,345,330,342,345,346,343,346,345,342,351,338,349,350,349,338,351,349,348,350,338,330,346,351,348,346,350,330,346,348,347,350,346,347,356,346,354,342,354,346,356,354,353,354,342,352,355,356,353,355,352,342,356,355,357,355,342,357,362,351,360,346,360,351,362,360,359,360,346,358,361,362,359,361,358,346,362,361,356,361,346,356,364,356,365,366,365,356,356,364,367,366,356,357,368,367,364,368,366,357,368,364,363,366,368,363,367,370,369,356,370,362,370,367,362,370,356,371,356,367,369,369,371,356,375,373,372,374,373,362,373,375,362,374,362,367,374,375,372,375,374,367,379,377,376,368,377,367,377,379,367,377,368,378,368,379,376,376,378,368,383,381,380,382,381,367,381,383,367,382,367,379,382,383,380,383,382,379,388,375,386,367,386,375,388,386,385,386,367,384,387,388,385,387,384,367,388,387,383,387,367,383,393,383,391,379,391,383,393,391,390,391,379,389,392,393,390,394,389,379,393,392,394,389,394,392,396,388,397,383,397,388,388,396,399,397,383,395,398,399,396,398,395,383,399,398,393,398,383,393,402,394,403,400,403,394,394,402,393,400,394,404,401,393,402,401,400,404,393,401,405,401,404,405,407,393,408,406,408,393,393,407,399,406,393,405,405,399,407,407,406,405,412,410,409,411,410,399,410,412,399,411,399,405,411,412,409,412,411,405,414,404,415,413,415,404,404,414,405,413,404,416,416,405,414,414,413,416,420,418,417,419,418,405,418,420,405,419,405,416,419,420,417,420,419,416,412,405,424,420,424,405,412,424,423,424,420,421,425,412,423,422,421,420,425,423,422,422,420,425,428,416,426,429,426,416,416,428,420,429,416,430,431,420,428,431,429,430,431,428,427,429,431,427,434,420,432,435,432,420,420,434,425,435,420,431,436,425,434,436,435,431,436,434,433,435,436,433,431,430,440,437,440,430,431,440,439,437,430,441,438,431,439,438,437,441,431,438,442,438,441,442,444,431,445,443,445,431,431,444,436,443,431,442,442,436,444,444,443,442,449,447,446,448,447,436,447,449,436,448,436,442,448,449,446,449,448,442,451,441,452,450,452,441,441,451,442,450,441,453,453,442,451,451,450,453,457,455,454,456,455,442,455,457,442,456,442,453,456,457,454,457,456,453,449,442,461,457,461,442,449,461,460,461,457,458,462,449,460,459,458,457,462,460,459,459,457,462,465,453,463,466,463,453,453,465,457,466,453,467,468,457,465,468,466,467,468,465,464,466,468,464,474,470,473,472,471,475,468,474,473,472,475,462,457,468,473,457,472,462,457,473,469,472,457,469,478,467,479,480,479,467,467,478,468,479,480,476,477,468,478,477,476,480,468,477,481,477,480,481,489,483,488,468,487,474,481,489,488,487,468,482,468,481,488,488,482,468,492,493,490,481,491,489,493,492,481,491,481,492,495,480,496,494,496,480,480,495,481,494,480,497,497,481,495,495,494,497,502,504,503,498,501,505,504,502,497,498,505,481,481,497,502,502,498,481,508,505,506,481,507,493,505,508,481,507,481,508,497,512,509,497,510,504,497,509,511,510,497,511,
  516,517,514,513,515,518,516,514,513,513,518,516,519,523,520,519,522,524,523,519,525,519,524,525,528,518,526,531,530,523,518,528,516,531,523,525,532,516,528,527,531,525,532,528,527,527,525,532,534,524,535,538,536,539,524,534,525,536,538,537,538,525,534,534,537,538,541,525,542,540,542,525,525,541,532,540,525,538,538,532,541,541,540,538,546,544,543,545,544,532,544,546,532,545,532,538,545,546,543,546,545,538,548,539,549,547,550,551,539,548,538,547,551,552,552,538,548,548,547,552,556,554,553,555,554,538,554,556,538,555,538,552,555,556,553,556,555,552,546,538,560,556,560,538,546,560,559,560,556,557,561,546,559,558,557,556,561,559,558,558,556,561,556,552,565,562,565,552,556,565,564,562,552,566,563,556,564,563,562,566,556,563,567,563,566,567,561,556,571,567,571,556,561,571,570,571,567,568,572,561,570,569,568,567,572,570,569,569,567,572,575,566,573,576,573,566,566,575,567,576,566,577,578,567,575,578,576,577,578,575,574,576,578,574,580,567,581,579,581,567,567,580,572,579,567,578,578,572,580,580,579,578,585,583,582,584,583,572,583,585,572,584,572,578,584,585,582,585,584,578,587,577,588,586,588,577,577,587,578,586,577,589,589,578,587,587,586,589,593,591,590,592,591,578,591,593,578,592,578,589,592,593,590,593,592,589,585,578,597,593,597,578,585,597,596,597,593,594,598,585,596,595,594,593,598,596,595,595,593,598,601,589,599,602,599,589,589,601,593,602,589,603,604,593,601,604,602,603,604,601,600,602,604,600,607,593,605,608,605,593,593,607,598,608,593,604,609,598,607,609,608,604,609,607,606,608,609,606,604,603,613,610,613,603,604,613,612,610,603,614,611,604,612,611,610,614,604,611,615,611,614,615,617,604,618,616,618,604,604,617,609,616,604,615,615,609,617,617,616,615,622,620,619,621,620,609,620,622,609,621,609,615,621,622,619,622,621,615,624,614,625,623,625,614,614,624,615,623,614,626,626,615,624,624,623,626,630,628,627,629,628,615,628,630,615,629,615,626,629,630,627,630,629,626,622,615,634,630,634,615,622,634,633,634,630,631,635,622,633,632,631,630,635,633,632,632,630,635,630,626,639,636,639,626,630,639,638,636,626,640,637,630,638,637,636,640,630,637,641,637,640,641,635,630,645,641,645,630,635,645,644,645,641,642,646,635,644,643,642,641,646,644,643,643,641,646,649,640,647,650,647,640,640,649,641,650,640,651,652,641,649,652,650,651,652,649,648,650,652,648,654,641,655,653,655,641,641,654,646,653,641,652,652,646,654,654,653,652,659,657,656,658,657,646,657,659,646,658,646,652,658,659,656,659,658,652,661,651,662,660,662,651,651,661,652,660,651,663,663,652,661,661,660,663,667,665,664,666,665,652,665,667,652,666,652,663,666,667,664,667,666,663,674,672,673,670,671,675,667,674,673,670,675,659,668,667,673,668,670,659,667,668,652,668,659,652,676,681,680,678,677,682,681,676,663,678,682,667,678,663,676,663,678,667,685,682,686,686,683,685,667,684,674,682,685,667,684,667,685,19,20,21,21,22,19,39,40,41,43,44,45,62,63,64,64,65,62,67,68,69,69,70,67,73,74,75,93,94,95,94,93,96,110,111,112,125,126,127,127,128,125,154,155,156,162,163,164,164,165,162,173,174,175,175,176,173,178,179,180,179,178,181,199,200,201,200,199,202,204,205,206,206,207,204,228,229,230,252,253,254,253,252,255,261,262,263,269,270,271,273,274,275,275,276,273,278,279,280,279,278,281,289,290,291,291,292,289,302,303,304,315,316,317,317,318,315,321,322,323,323,324,321,335,336,337,339,340,341,343,344,345,352,353,354,353,352,355,380,381,382,389,390,391,390,389,392,413,414,415,432,433,434,433,432,435,446,447,448,450,451,452,506,507,508,513,514,515,526,527,528,527,526,529,529,530,531,527,529,531,557,558,559,559,560,557,573,574,575,574,573,576,582,583,584,586,587,588,590,591,592,599,600,601,600,599,602,605,606,607,606,605,608,616,617,618,619,620,621,627,628,629,636,637,638,638,639,636,656,657,658,664,665,666,683,684,685,0,1,2,8,9,10,12,13,14,13,12,15,30,31,32,32,33,30,36,37,38,47,48,49,51,52,53,52,51,54,56,57,58,58,59,56,76,77,78,84,85,86,88,89,90,90,91,88,104,105,106,105,104,107,113,114,115,130,131,132,131,130,133,141,142,143,143,144,141,147,148,149,158,159,160,167,168,169,169,170,167,187,188,189,191,192,193,195,196,197,210,211,212,212,213,210,221,222,223,224,225,226,236,237,238,238,239,236,241,242,243,242,241,244,247,248,249,248,247,250,265,266,267,284,285,286,285,284,287,295,296,297,298,299,300,306,307,308,326,327,328,328,329,326,363,364,365,365,366,363,369,370,371,372,373,374,376,377,378,400,401,402,402,403,400,417,418,419,421,422,423,423,424,421,437,438,439,439,440,437,469,470,471,471,472,469,470,469,473,498,499,500,500,501,498,499,502,503,502,499,498,509,510,511,519,520,521,521,522,519,533,534,535,533,536,537,534,533,537,553,554,555,568,569,570,570,571,568,579,580,581,
  610,611,612,612,613,610,631,632,633,633,634,631,647,648,649,648,647,650,660,661,662,668,669,670,669,671,670,672,668,673,669,668,672,25,26,27,27,28,25,80,81,82,99,100,101,100,99,102,117,118,119,121,122,123,136,137,138,137,136,139,150,151,152,184,185,186,215,216,217,217,218,215,232,233,234,258,259,260,310,311,312,311,310,313,332,333,334,347,348,349,349,350,347,358,359,360,359,358,361,384,385,386,385,384,387,395,396,397,396,395,398,406,407,408,409,410,411,426,427,428,427,426,429,443,444,445,454,455,456,458,459,460,460,461,458,463,464,465,464,463,466,476,477,478,478,479,476,482,483,484,482,485,486,486,487,482,483,482,488,485,482,484,490,491,492,494,495,496,540,541,542,543,544,545,547,548,549,549,550,547,562,563,564,564,565,562,594,595,596,596,597,594,623,624,625,642,643,644,644,645,642,653,654,655,676,677,678,679,676,680,677,676,679
 ];
 Y.IslandUpperPath={emit(engine){
  const points=[];for(let i=0;i<coordinates.length;i+=3)points.push([-80+coordinates[i]/100000,coordinates[i+1]/100000,-163+coordinates[i+2]/100000]);
  const shape=new G.Geometry();for(let i=0;i<indices.length;i+=3)shape.tri(points[indices[i]],points[indices[i+1]],points[indices[i+2]]);
  engine.add('site-walk-island-upper-flags',shape,M.identity(),'#b0ab9b',[10,849,0,0]);
 }};
}

// --- 9. IslandEntryLamps (ex island-entry-lamps.js) ---
{
 const shadeX=.095,shadeY=.905,shadeHeight=.128,shadeRadius=.0406,profile=[[-.50,.48],[-.46,.74],[-.35,.94],[-.20,1],[.23,1],[.36,.94],[.46,.73],[.50,.48]];
 function model(){
  const frame=new G.Geometry(),glass=new G.Geometry(),boxRing=(x0,x1,z,y)=>[[x0,y,-z],[x1,y,-z],[x1,y,z],[x0,y,z]];
  const casing=rows=>{frame.quad(...rows[0]);const t=rows[rows.length-1];frame.quad(t[0],t[3],t[2],t[1]);ringQuadStrip(frame,rows);};
  casing([boxRing(-.019,.019,.019,-.035),boxRing(-.019,.019,.019,.216),boxRing(-.012,.012,.012,.239),boxRing(-.012,.012,.012,.997)]);
  casing([boxRing(-.044,.167,.051,.994),boxRing(-.044,.167,.051,.998)]);
  casing([boxRing(-.019,.131,.008,.997),boxRing(-.022,.134,.011,1.019)]);
  casing([boxRing(-.021,.133,.012,1.018),boxRing(-.025,.137,.015,1.026)]);
  casing([boxRing(-.010,.012,.009,.944),boxRing(-.010,.082,.009,.986),boxRing(-.010,.103,.010,.995)]);
  const pt=(turn,h,r)=>[shadeX+Math.cos(turn)*r,h,Math.sin(turn)*r];
  const circular=(g,levels,segments)=>{for(let i=0;i<segments;i++){const a=i*TAU/segments,b=(i+1)*TAU/segments;for(let j=1;j<levels.length;j++){const[lo,r]=levels[j-1],[hi,R]=levels[j];g.quad(pt(a,lo,r),pt(a,hi,R),pt(b,hi,R),pt(b,lo,r));}const[lo,r]=levels[0],[hi,R]=levels[levels.length-1];g.tri(pt(0,lo,0),pt(a,lo,r),pt(b,lo,r));g.tri(pt(0,hi,0),pt(b,hi,R),pt(a,hi,R));}};
  const levels=profile.map(([dy,r])=>[shadeY+dy*shadeHeight,r*shadeRadius]);
  circular(glass,levels,24);circular(frame,[[.831,.005],[.833,.012],[.841,.0198],[.842,.018]],12);circular(frame,[[.968,.018],[.974,.016],[.976,.011],[.996,.011]],12);
  for(let i=0;i<8;i++){const a=(i+.26)*PI/4;for(let j=1;j<levels.length;j++){const rib=([y,r])=>[pt(a-.00064/r,y,r),pt(a,y,r+.0007),pt(a+.00064/r,y,r)],lo=rib(levels[j-1]),hi=rib(levels[j]);for(let k=0;k<2;k++)frame.quad(lo[k],hi[k],hi[k+1],lo[k+1]);}}
  return{frame,glass};
 }
 const measuredFixtures=()=>[[-76.8670,-182.3367,3.1525,1.36136,.12],[-84.5083,-184.9382,3.1641,1.20951,.04]].map(([x,z,shaftHeight,yaw,surface])=>({x,z,shaftHeight,yaw,groundY:Y.Landscape42.elevation(x,z)+surface}));
 Y.IslandEntryLamps={emit(engine,fixtures=measuredFixtures()){
  if(!fixtures.length)return;const{frame,glass}=model();
  for(const{x,z,groundY,shaftHeight:h,yaw,reliefOffset=0}of fixtures){if(![x,z,groundY,h,yaw,reliefOffset].every(Number.isFinite)||h<=0)throw new RangeError('Invalid island entry lamp placement');const m=M.transform([x,groundY-reliefOffset,z],[h,h,h],yaw);engine.add('island-entry-lamp-frame',frame,m,'#3b3d3e',[9,0,0,0]);engine.add('island-entry-lamp-diffuser',glass,m,'#dcd9cf',[12,0,0,0]);}
 }};
}

// --- 10. IslandEntrySteps (ex island-entry-steps.js) ---
{
 const origin=[-80.783,-190.757],owner=849,floorKey='site-walk-island-entry-',bankKey='site-island-outcrop-entry-',foot=.92,first=8.18;
 const rises=[.178,.188,.181,.193,.185,.189,.176,.187,.194,.182,.185,.193,.180,.191,.177],runs=[.43,.41,.43,.38,.41,.42,.39,.43,.38,.41,.39,.43,.40,.41,.43];
 const clamp=t=>Math.min(1,Math.max(0,t)),smooth=t=>{const u=clamp(t);return u*u*(3-2*u);};
 const head=first+runs.reduce((a,b)=>a+b,0),summit=foot+rises.reduce((a,b)=>a+b,0),lip=head+2.95,second=lip+3.25,end=27.7,crest=4.671;
 const centre=s=>.18+1.61*smooth((s-6.5)/4.0)-2.58*smooth((s-15.0)/5.8)+.93*smooth((s-22.1)/4.8);
 const width=s=>1.04-.14*smooth((s-8.5)/4.0)+.19*smooth((s-head+.5)/1.15)-.34*smooth((s-lip+.1)/2.4);
 const point=(s,u,h)=>[origin[0]+centre(s)+u*width(s),h,origin[1]+s];
 const landing=s=>summit+.035*clamp((s-head)/(lip-head)),middle=s=>landing(lip)+.134+.115*clamp((s-lip)/(second-lip));
 const upper=(s,u)=>{const t=clamp((s-second)/(end-second)),h=middle(second)+.118;return h+(crest-h)*t-.016*(centre(s)+u*width(s))*smooth(t);};
 const edges=[first],heights=[];for(let i=0,h=foot;i<runs.length;i++){h+=rises[i];edges.push(edges[i]+runs[i]);heights.push(h);}
 const station=(s,u)=>(s<=first+.0001||s>=head-.0001)?s:s+.020*Math.sin(s*2.48+.6)*u;
 const stonePoint=(s,u,h)=>{const p=point(s,u,h);p[2]=origin[1]+station(s,u);return p;};
 const stones=['#a49c89','#aca491','#9d9789','#a8a08f'],roadEdge=z=>origin[0]+1.34574+1.40999*(z-origin[1]-first),fork=[-80.664,-184.673],dx=17.064,dz=12.303,roadLength=Math.hypot(dx,dz);
 const roadDistance=(x,z)=>(dx*(z-fork[1])-dz*(x-fork[0]))/roadLength;
 function leaveRoad(g){
  const out=new G.Geometry(),v=g.v;
  for(let i=0;i<v.length;i+=24){const tri=[0,8,16].map(k=>v.slice(i+k,i+k+8)),d=tri.map(p=>roadEdge(p[2])-p[0]);if(d.every(n=>n>=0)){out.v.push(...tri[0],...tri[1],...tri[2]);continue;}const poly=[];for(let j=0;j<3;j++){const k=(j+1)%3;if(d[j]>=0)poly.push(tri[j]);if(d[j]*d[k]<0){const t=d[j]/(d[j]-d[k]);poly.push(tri[j].map((n,h)=>n+t*(tri[k][h]-n)));}}for(let j=2;j<poly.length;j++)out.v.push(...poly[0],...poly[j-1],...poly[j]);}
  return out;
 }
 function bedHeight(s){if(s<=first)return foot;if(s<head){const i=edges.findIndex(e=>e>s)-1,base=i?heights[i-1]:foot;return base+(heights[i]-base)*(s-edges[i])/runs[i];}if(s<=lip)return landing(s);if(s<=second)return middle(s);return upper(s,0);}
 function cutHeight(x,z,h){
  const s=z-origin[1];if(s<first-.45||s>end+.24)return h;
  const u=Math.abs(x-origin[0]-centre(s)),w=width(s),shoulder=.86+.75*smooth((s-11.65)/2.1)*(1-smooth((s-18)/2.7)),blend=1-smooth((u-w-.16)/shoulder);if(!blend)return h;
  const treeA=Math.hypot(x+81,z+179)-1.00,treeB=Math.hypot(x+82.43494,z+163.55843)-.98,plinth=Math.hypot(Math.max(0,Math.abs(x+79.17788)-.56),Math.max(0,Math.abs(z+168.71689)-.53))-.69,rootTip=Math.hypot(x+80.65625,z+177.98565673828125)-.025;
  const protection=smooth(Math.min(treeA,treeB,plinth,rootTip)/.26),rim=smooth((roadDistance(x,z)-1.71)/.30),cap=bedHeight(s)-.17*(1-smooth((s-end+.7)/.7))-.025;
  return h-Math.max(0,h-cap)*blend*protection*rim*(1-smooth((s-end+.05)/.29));
 }
 function shoulders(localGrade){
  const g=new G.Geometry(),strip=(a,b,top)=>{const n=Math.ceil((b-a)/.16);for(const side of[-1,1]){const line=s=>{const rim=stonePoint(s,side,0),h=top(s,side),last=side*(.63+.05*Math.sin(s*2.7+side)),eh=(x,z)=>cutHeight(x,z,Y.Landscape42.elevation(x,z)+.04+localGrade(x,z));return[[-.046,h-.019],[.10,h-.024],[.27,h-.082],[.43,null],[Math.abs(last),null]].map(([u,y],i)=>{const x=rim[0]+side*u,z=rim[2];return[x,y??(i===3?(h-.082+eh(x,z)-.07)/2:eh(x,z)-.20),z];});};let prev=line(a);for(let j=1;j<=n;j++){const next=line(a+(b-a)*j/n);for(let i=1;i<next.length;i++){const q=[prev[i-1],next[i-1],next[i],prev[i]];g.quad(...(side<0?q.reverse():q));}prev=next;}}};
  strip(7.25,first,()=>foot);for(let i=0;i<runs.length;i++)strip(edges[i],edges[i+1],()=>heights[i]);strip(head,lip,landing);strip(lip,second,middle);strip(second,end,upper);return leaveRoad(g);
 }
 Y.IslandEntrySteps={
  emit(engine){
   const slabs=stones.map(()=>new G.Geometry()),bed=new G.Geometry(),cheeks=[new G.Geometry(),new G.Geometry()],rng=M.rng(11108492);
   const panel=(a,b,low,high,index,columns)=>{
    const split=[-1];for(let i=1;i<columns;i++)split.push(-1+2*i/columns+(rng()-.5)*.25);split.push(1);const top=(s,u,r)=>stonePoint(s,u,high(s,u)-r);
    for(let j=1;j<split.length;j++){const lo=split[j-1],hi=split[j],g=slabs[(index+j)%slabs.length],l=lo+(j>1?.008:0),r=hi-(j<split.length-1?.008:0),A=top(a,l,0),B=top(b,l,0),C=top(b,r,0),D=top(a,r,0);g.quad(A,B,C,D);if(j>1){const e=top(a,lo,.006),f=top(b,lo,.006);g.quad(e,f,B,A);}if(j<split.length-1){const e=top(a,hi,.006),f=top(b,hi,.006);g.quad(D,C,f,e);}const L=stonePoint(a,l,low(l)),R=stonePoint(a,r,low(r));if(high(a,lo)>low(lo)+.008)g.quad(R,L,A,D);}
    bed.quad(top(a,-1,.008),top(b,-1,.008),top(b,1,.008),top(a,1,.008));
    for(const side of[-1,1]){const A=top(a,side,0),B=top(b,side,0),P=stonePoint(a,side,foot-.24),Q=stonePoint(b,side,foot-.24),q=[P,Q,B,A];bed.quad(...(side<0?q:q.reverse()));}
   };
   const apron=new G.Geometry();
   for(const ring of[[[-1.72,2.9],[-2.4,3.25],[-2.4,5],[-2.1477848,6.03853317],[-0.58171533,5.37050242],[-0.81773927,2.35],[-0.818,2.35]],[[-0.50715648,7.71],[-0.24655136,8.18],[1.34574846,8.18],[-0.06972563,7.17612514],[-0.63699673,7.41760197]],[[2.35,6.4],[2.4,5],[2.4,3.25],[1.85,2.9],[0.93723328,2.35002005],[0.85703288,5.3851864],[2.29977385,6.44350043]]])
    apron.v.push(...G.polygon(ring.map(([u,s])=>[origin[0]+u,origin[1]+s]),foot).v);
   engine.add(floorKey+'forecourt',apron,M.identity(),'#cbc7b7',[7,0,0,0]);
   for(let i=0;i<runs.length;i++){const prior=i?heights[i-1]:foot;panel(edges[i],edges[i+1],()=>prior,()=>heights[i],i+1,i%3===0?3:2);const a=stonePoint(edges[i],1,0),b=stonePoint(edges[i+1],1,0),da=a[0]-roadEdge(a[2]),db=b[0]-roadEdge(b[2]);if(da>0){const z=db>=0?b[2]:a[2]+(b[2]-a[2])*da/(da-db),edge=(t,h)=>[roadEdge(t),h,t];bed.quad(edge(a[2],foot-.12),edge(a[2],heights[i]),edge(z,heights[i]),edge(z,foot-.12));}}
   const flags=(a,b,high,prior)=>{
    const count=Math.ceil((b-a)/.62),sites=[];for(let n=0;n<count;n++)for(let j=0;j<3;j++)sites.push([a+(n+.5+(rng()-.5)*.42)*(b-a)/count,-1+(j+.5+(rng()-.5)*.48)*2/3]);
    for(const[s,u]of sites){const segs=Math.ceil((b-a)/.20),pl=Array.from({length:segs+1},(_,i)=>a+(b-a)*i/segs);let poly=pl.map(t=>[t,-1]).concat(pl.reverse().map(t=>[t,1]));for(const[t,w]of sites){if(s===t&&u===w)continue;const clipped=[],du=w-u,ds=t-s,mid=(s+t)*.5,umid=(u+w)*.5;for(let k=0;k<poly.length;k++){const P=poly[k],Q=poly[(k+1)%poly.length],f=(P[0]-mid)*ds+(P[1]-umid)*du,h=(Q[0]-mid)*ds+(Q[1]-umid)*du;if(f<=0)clipped.push(P);if(f*h<0){const r=f/(f-h);clipped.push([P[0]+r*(Q[0]-P[0]),P[1]+r*(Q[1]-P[1])]);}}poly=clipped;}const at=(t,w,dy)=>stonePoint(t,w,high(t,w)+dy),ring=poly.map(([t,w])=>at(t,w,-.006)),top=poly.map(([t,w])=>at(t+(s-t)*.014,w+(u-w)*.014,0)),g=slabs[Math.floor(rng()*slabs.length)];for(let j=0;j<poly.length;j++){const k=(j+1)%poly.length;g.tri(at(s,u,0),top[j],top[k]);g.quad(top[j],ring[j],ring[k],top[k]);const A=poly[j],B=poly[k],fr=Math.abs(A[0]-a)<1e-7&&Math.abs(B[0]-a)<1e-7,sd=Math.abs(Math.abs(A[1])-1)<1e-7&&Math.abs(A[1]-B[1])<1e-7;if(fr&&prior||sd){const low=(v,r)=>[r[0],fr?prior(v[1]):foot-.24,r[2]];g.quad(ring[j],low(A,ring[j]),low(B,ring[k]),ring[k]);}}}
   };
   flags(head,lip,(s,u)=>landing(s),null);flags(lip,second,(s,u)=>middle(s),()=>landing(lip)-.006);const split=(second+end)/2;flags(second,split,upper,()=>middle(second)-.006);flags(split,end,upper,null);
   for(const side of[-1,1])for(let layer=0;layer<5;layer++){let s=first-.40-(layer%2)*.44;while(s<head+.70){const size=.72+rng()*.73,mid=s+size/2,rad=.27+rng()*.18,lat=side*(width(mid)+rad+.15+.09*layer+rng()*.09),x=origin[0]+centre(mid)+lat,z=origin[1]+mid,h=bedHeight(mid)+.22+.18*Math.sin(mid*1.7+side)+rng()*.15-.37*layer,bot=h-.41-rng()*.14,g=cheeks[rng()<.54?0:1];if(h>Y.Landscape42.elevation(x,z)-.16){const ring=Array.from({length:7},(_,k)=>{const a=(k+(rng()-.5)*.34)*TAU/7;return[Math.cos(a)*rad,Math.sin(a)*size*.56];}),skew=(rng()-.5)*.15,slope=(rng()-.5)*.17,toe=ring.map(([u,v])=>[x+u*.80+skew,bot,z+v*.87]),belly=ring.map(([u,v])=>[x+u,bot+.16+(rng()-.5)*.07,z+v]),shoulder=ring.map(([u,v])=>[x+u*.95-skew*.20,h-.11+rng()*.06+slope*v,z+v*.91]),cap=ring.map(([u,v])=>[x+u*.68-skew*.46,h+(rng()-.5)*.07+slope*v,z+v*.68]);for(const band of[toe,belly,shoulder,cap])for(const p of band){const t=p[2]-origin[1];p[0]+=centre(t)-centre(mid)+side*(width(t)-width(mid));}if([toe,belly,shoulder,cap].some(b=>b.some(p=>roadDistance(p[0],p[2])<1.02))){s+=size*.92;continue;}for(let j=0;j<ring.length;j++){const k=(j+1)%ring.length;g.quad(toe[j],belly[j],belly[k],toe[k]);g.quad(belly[j],shoulder[j],shoulder[k],belly[k]);g.quad(shoulder[j],cap[j],cap[k],shoulder[k]);g.tri([x-skew*.45,h+.027,z],cap[k],cap[j]);}}s+=size*.92;}}
   const add=(key,g,col)=>engine.add(key,g,M.identity(),col,[10,owner,0,0]);
   slabs.forEach((g,i)=>add(floorKey+i,leaveRoad(g),stones[i]));add(floorKey+'sides',leaveRoad(bed),'#9a9281');cheeks.forEach((g,i)=>add(bankKey+i,g,['#8e8777','#a39884'][i]));engine.add(floorKey+'shoulders',shoulders(()=>0),M.identity(),'#978e7a',[0,owner,0,0]);
  },
  fitSoil(v){for(let i=0;i<v.length;i+=8){const x=v[i],z=v[i+2],h=v[i+1];if(z<origin[1]+first-.46||z>origin[1]+end+.25||x<origin[0]-3.2||x>origin[0]+4.5)continue;const y=cutHeight(x,z,h);if(y===h)continue;const ny=v[i+4],d=.008;if(ny>.001){const dx=-v[i+3]/ny,dz=-v[i+5]/ny,sx=(cutHeight(x+d,z,h+d*dx)-cutHeight(x-d,z,h-d*dx))/(2*d),sz=(cutHeight(x,z+d,h+d*dz)-cutHeight(x,z-d,h-d*dz))/(2*d),len=Math.hypot(sx,1,sz);v[i+3]=-sx/len;v[i+4]=1/len;v[i+5]=-sz/len;}v[i+1]=y;}},
  graded(key,geometry,objectHeight){if(!key.startsWith(floorKey))return null;const datum=objectHeight(owner,...origin),shape=key===floorKey+'shoulders'?shoulders((x,z)=>Y.CampusTerrain.height(x,z)-datum):geometry,v=new Float32Array(shape.v);for(let i=1;i<v.length;i+=8)v[i]+=datum;return{v};}
 };
}

// --- 11. IslandBridgeStonework (ex island-bridge-stonework.js) ---
{
 const length=7.15,span=length/5,half=span/2;
 function oldBoxRows(source){
  const removed=[];
  for(let i=0;i<source.length;i+=28){if(source[i+21]!==1110||source[i+20]!==10)continue;const matches=(w,h,d)=>Math.abs(source[i]-w)<.0001&&Math.abs(source[i+5]-h)<.0001&&Math.abs(source[i+10]-d)<.0001;if(matches(2.42,.79,.35)||matches(2.90,.20,.56))removed.push(i);}
  return removed;
 }
 function courseMesh(){
  const g=new G.Geometry();
  for(const[left,right]of[[-.5,-.21],[-.21,.31],[.31,.5]]){
   const ring=(y,trim)=>{const l=left+trim*.19,r=right-trim*.19,d=.5-trim,rx=.008,rz=.042;return[[l+rx,-d],[r-rx,-d],[r-rx*.3,-d+rz*.3],[r,-d+rz],[r,d-rz],[r-rx*.3,d-rz*.3],[r-rx,d],[l+rx,d],[l+rx*.3,d-rz*.3],[l,d-rz],[l,-d+rz],[l+rx*.3,-d+rz*.3]].map(([x,z])=>[x,y,z]);};
   const rings=[ring(0,.012),ring(.024,0),ring(.966,0),ring(1,.018)];ringQuadStrip(g,rings,true);
   const top=rings.at(-1),bot=rings[0];for(let i=2;i<top.length;i++){g.tri(top[0],top[i],top[i-1]);g.tri(bot[0],bot[i-1],bot[i]);}
  }
  return g;
 }
 function lintelMesh(){
  const g=new G.Geometry(),outline=[[0,1.047],[.041,1.052],[.082,1.073],[.115,1.101],[.16,1.114],[.22,1.113],[.285,1.099],[.348,1.077],[.391,1.047],[.417,1.018],[.456,1.021],[.497,1.013],[.534,.984],[.566,.965],[.603,.959],[half-.004,.959]];
  const across=outline.slice(1).reverse().map(([s,h])=>[-s,h]).concat(outline);
  for(const side of[-1,1]){
   const slices=across.map(([s,h])=>[[1.22,h+.009],[1.387,h+.009],[1.406,h],[1.422,h+.014],[1.422,1.266],[1.410,1.279],[1.22,1.279]].map(([x,y])=>[side*x,y,s]));
   for(let n=1;n<slices.length;n++)for(let j=0;j<slices[n].length;j++){const a=slices[n-1],b=slices[n],k=(j+1)%a.length,q=[a[j],a[k],b[k],b[j]];g.quad(...(side<0?q.reverse():q));}
   for(const[slice,normal]of[[slices[0],-side],[slices.at(-1),side]])for(let j=2;j<slice.length;j++){const tri=[slice[0],slice[j-1],slice[j]];g.tri(...(normal<0?tri.reverse():tri));}
  }
  return g;
 }
 function carvingMesh(){
  const g=new G.Geometry(),ribbon=(side,curve,depth)=>{let prev;for(let i=0;i<curve.length;i++){const[s,y,r]=curve[i],a=curve[Math.max(i-1,0)],b=curve[Math.min(i+1,curve.length-1)],ds=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(ds,dy),sec=[[-1,0],[-.52,.75],[0,1],[.52,.75],[1,0]].map(([o,rise])=>[side*(1.420+rise*Math.min(r*1.7,depth)),y+ds/d*r*o,s-dy/d*r*o]);if(prev)for(let j=1;j<sec.length;j++){const q=[prev[j-1],sec[j-1],sec[j],prev[j]];g.quad(...(side>0?q.reverse():q));}prev=sec;}};
  for(const side of[-1,1]){for(const flip of[-1,1]){const trace=(pts,d)=>ribbon(side,pts.map(([s,y,r])=>[s*flip,y,r]),d);
   trace([[.091,1.186,.017],[.158,1.202,.026],[.245,1.202,.027],[.327,1.186,.027],[.403,1.152,.027],[.466,1.112,.026],[.512,1.098,.025],[.561,1.108,.023],[.583,1.136,.018],[.571,1.156,.013],[.546,1.156,.007]],.038);
   trace([[.097,1.143,.005],[.16,1.162,.011],[.229,1.165,.012],[.294,1.152,.012],[.358,1.128,.012],[.410,1.099,.011],[.461,1.068,.005]],.019);
   trace([[.513,1.061,.008],[.576,1.055,.018],[.629,1.076,.025],[.654,1.116,.030],[.646,1.162,.033],[.617,1.196,.026],[.603,1.220,.007]],.045);
   trace([[.675,1.133,.006],[.680,1.169,.018],[.668,1.205,.025],[.644,1.234,.004]],.032);
   for(const[reach,drop]of[[.045,.128],[.090,.105],[.128,.070]])trace([[.013,1.220,.008],[reach*.50,1.210-drop*.28,.020],[reach*.83,1.216-drop*.60,.025],[reach,1.218-drop*.86,.017],[reach*.91,1.221-drop,.004]],.046);
  }ribbon(side,[[0,1.226,.012],[0,1.195,.025],[0,1.147,.024],[0,1.095,.012],[0,1.078,.004]],.052);}
  return g;
 }
 function copingMesh(){
  const g=new G.Geometry(),sec=[[1.385,1.267],[1.420,1.267],[1.442,1.277],[1.447,1.294],[1.447,1.308],[1.431,1.320],[1.385,1.320]];
  for(const side of[-1,1]){const ends=[-1,1].map(end=>sec.map(([x,y])=>[side*x,y,end*(half-.005)]));for(let j=0;j<sec.length;j++){const k=(j+1)%sec.length,q=[ends[0][j],ends[0][k],ends[1][k],ends[1][j]];g.quad(...(side<0?q.reverse():q));}for(let j=2;j<sec.length;j++)for(const[end,normal]of[[0,-side],[1,side]]){const tri=[ends[end][0],ends[end][j-1],ends[end][j]];g.tri(...(normal<0?tri.reverse():tri));}}
  return g;
 }
 Y.IslandBridgeStonework={oldBoxRows,emit(engine,x,z,id){
  const lintel=lintelMesh(),scroll=carvingMesh(),course=courseMesh(),coping=copingMesh(),add=(key,shape,y,s,scale,col,turn=0)=>engine.add('site-flat-bridge-'+key,shape,M.transform([x,y,z+s],scale,turn),col,[10,id,0,0]),unit=[1,1,1];
  for(let i=0;i<5;i++){const s=-length/2+(i+.5)*span;add('lintel',lintel,0,s,unit,'#b0afa5');add('scroll',scroll,0,s,unit,'#bcbab0');add('coping',coping,0,s,unit,'#babbb2');}
  for(let i=0;i<=5;i++){const s=-length/2+i*span;add('pier-course',course,.205,s,[2.62,.239,.544],'#848780');add('pier-course',course,.444,s,[2.58,.263,.526],'#a7a69b',PI);add('pier-course',course,.707,s,[2.64,.302,.550],'#b3b1a6');add('bearing',course,1.009,s,[2.47,.116,.484],'#a3a499');}
 }};
}

// --- 12. CentralLandmarks (ex central-landmarks.js lazy section) ---
{
 const hallKey='hall45-band151-stone',towerSlots=[9.45,14.29,19.17];
 const hallPiers={width:.84,offset:.77,front:30.45,back:29.40,sill:8.55,head:11.52};
 const pierAxes=[-32,-24,-16,-8,8,16,24,32].flatMap(x=>[x-hallPiers.offset,x+hallPiers.offset]);
 const towerLightHalf=1.2,close=(a,b)=>Math.abs(a-b)<.006,sideBays=[5.65,9.25,12.85,16.45],arcadeFront=41.69,arcadeRear=36.09;
 function sunMatrix(u,y,v,scale=[1,1,1],yaw=0){
  const m=Y.StudentCenterSouth46,p=m.world([u,v]),axis=m.world([u+1,v]);
  return M.transform([p[0],y,p[1]],scale,Math.atan2(p[1]-axis[1],axis[0]-p[0])+yaw);
 }
 function inkGeometry(data,h=Y.NewSunTablet.height){
  const g=new G.Geometry(),w=Y.NewSunTablet.width,[width,height]=data.size;
  const vertex=i=>[(data.points[2*i]/width-.5)*w,(.5-data.points[2*i+1]/height)*h,0];
  for(let i=0;i<data.triangles.length;i+=3){
   let a=vertex(data.triangles[i]),b=vertex(data.triangles[i+1]),c=vertex(data.triangles[i+2]);
   if((b[0]-a[0])*(c[1]-a[1])<(c[0]-a[0])*(b[1]-a[1]))[b,c]=[c,b];
   g.tri(a,b,c);
  }
  return g;
 }
 function fitMainBridge(key,source,geometry){
  const model=Y.StudentCenterSouth46,s=Y.NewSunBridge;
  if(key==='studentcenter46-stair-bridge-box'){
   const rows=new Float32Array(source.length);let n=0,outer=0,inner=0;
   for(let i=0;i<source.length;i+=28){
    const [u,v]=model.local([source[i+12],source[i+14]]);
    if(source[i+21]===195&&source[i+20]===24&&close(v,s.centre)&&u>=58.84&&u<=60.81&&close(Math.hypot(source[i],source[i+2]),.42)){outer++;continue;}
    if(source[i+21]===195&&source[i+20]===24&&close(v,s.centre)&&u>47.35&&u<48.25&&close(source[i+5],.17)){inner++;continue;}
    rows.set(source.subarray(i,i+28),n);n+=28;
   }
   if(outer!==6||inner!==3||n!==2*28)throw Error('Review the two New Sun bridge flights and landings');
   const sides=[],v=geometry.v;
   for(let j=0;j<v.length;j+=24){if([0,8,16].every(k=>v[j+k+4]>.99))continue;sides.push(...v.subarray(j,j+24));}
   if(sides.length!==v.length-48)throw Error('Review the New Sun deck upper faces');
   const data=rows.subarray(0,n),shape={...geometry,v:new Float32Array(sides)};
   return {data,geometry:shape,count:n/28,spatial:Y.Visibility.prepare(data,shape)};
  }
  const b=source.subarray(0,16),inv=M.inverse(b),v=new Float32Array(geometry.v);let fixed=0;
  for(let i=0;i<v.length;i+=8){
   const p=M.apply(b,[v[i],v[i+1],v[i+2],1]),[u]=model.local([p[0],p[2]]);
   for(const [post,oldTop] of [[60.90,.39],[59.65,.96],[59.11,1.15]]){
    if(Math.abs(Math.abs(u-post)-.05)>.002||!close(p[1],oldTop-.004))continue;
    p[1]=s.topAt(post)-.004;v.set(M.apply(inv,p).slice(0,3),i);fixed++;break;
   }
  }
  if(fixed!==54)throw Error('Review the three New Sun rail shoes on '+key+' ('+fixed+')');
  const shape={v};return {data:source,geometry:shape,count:1,spatial:Y.Visibility.prepare(source,shape)};
 }
 function emitMainBridge(engine){
  const s=Y.NewSunBridge,lo=s.centre-s.width/2,hi=s.centre+s.width/2,frame=sunMatrix(0,0,0);
  flight(s,4,'main');flight(s.inner,s.inner.count,'inner');
  const paving=[new G.Geometry(),new G.Geometry()],joints=new G.Geometry();
  for(const [back,front,y,courses] of [[s.inner.front,s.back,1.34,9],[40.55,s.inner.back,1.85,6]]){
   const cols=8,w=s.width/cols,run=(front-back)/courses,gap=.005;
   const face=(g,u0,u1,v0,v1,h)=>{const a=[u0,h,v0],b=[u0,h,v1],c=[u1,h,v1],d=[u1,h,v0],uv=p=>[p[0],p[2]];g.tri(a,b,c,[uv(a),uv(b),uv(c)]);g.tri(a,c,d,[uv(a),uv(c),uv(d)]);};
   for(let i=0;i<courses;i++){
    const from=back+i*run,to=back+(i+1)*run,u0=from+(i?gap:0),u1=to-(i<courses-1?gap:0);
    if(i)face(joints,from-gap,from+gap,lo,hi,y-.003);
    for(let j=0;j<cols;j++){
     const start=lo+j*w,end=lo+(j+1)*w;
     if(j)face(joints,u0,u1,start-gap,start+gap,y-.003);
     face(paving[(i*17+j*13+i*j)%5===0?1:0],u0,u1,start+(j?gap:0),end-(j<cols-1?gap:0),y);
    }
   }
  }
  for(const [name,g,color,mat] of [['field',paving[0],'#aaa69e',62],['stones',paving[1],'#a5a198',62],['joints',joints,'#797771',24]])
   engine.add('new-sun-bridge-paving-'+name,g,frame,color,[mat,195,0,0]);
  function flight(level,count,name){
   const tread=new G.Geometry(),riser=new G.Geometry(),reveal=new G.Geometry(),joints=new G.Geometry(),ends=new G.Geometry();
   const face=(g,p,q,a,b)=>g.quad([p[0],p[1],a],[p[0],p[1],b],[q[0],q[1],b],[q[0],q[1],a]);
   const underside=u=>name==='inner'?level.floor-.28+(level.front-u)*count*level.rise/(level.front-level.back):-.055;
   for(let i=0;i<count;i++){
    const front=level.front-i*level.going,back=i===count-1?level.back:front-level.going,low=level.floor+i*level.rise,top=low+level.rise;
    const marks=[lo];for(let v=lo+(i%2?.61:1.32);v<hi-.10;v+=1.32)marks.push(v-.006,v+.006);marks.push(hi);
    const profile=[[back,top],[front-.008,top],[front,top-.008],[front,top-.036],[front-.017,top-.044],[front-.017,low+.016],[front-.028,low+.009],[front-.028,low]];
    for(let k=1;k<marks.length;k++)for(let j=0;j<profile.length-1;j++){
     const g=k%2===0?joints:j===0?tread:j===3||j>=5?reveal:riser;face(g,profile[j],profile[j+1],marks[k-1],marks[k]);
    }
    face(reveal,[front-.028,low],[front,low],lo,hi);
    for(const [v,n] of [[lo,-1],[hi,1]]){
     const at=p=>[p[0],p[1],v],wall=[[back,underside(back)],[front,underside(front)],[front,top-.008],[front-.008,top],[back,top]];
     for(let j=1;j+1<wall.length;j++){const ps=[wall[0],wall[j],wall[j+1]].map(at);if(n<0)ps.reverse();ends.tri(...ps);}
    }
   }
   if(name==='inner')face(ends,[level.front,underside(level.front)],[level.back,underside(level.back)],lo,hi);
   for(const [key,g,c] of [['treads',tread,'#a9a69b'],['risers',riser,name==='inner'?'#939087':'#aaa79d'],['reveal',reveal,'#69665e'],['joints',joints,'#3d3935'],['sides',ends,'#969489']])
    engine.add('new-sun-'+name+'-'+key,g,frame,c,[24,195,0,0]);
  }
 }
 function fitSunEntrance(key,source,geometry){
  const rows=new Float32Array(source.length),model=Y.StudentCenterSouth46,front=model.world([arcadeFront-.95,0]),rear=model.world([arcadeRear,0]);
  let n=0,removed=0;
  for(let i=0;i<source.length;i+=28){
   const [u,v]=model.local([source[i+12],source[i+14]]),offset=Math.abs(v-28.713),entrance=source[i+21]===195&&u>40.5&&u<41;
   if(entrance&&offset<3.29){removed++;continue;}
   rows.set(source.subarray(i,i+28),n);
   if(entrance&&sideBays.some(s=>Math.abs(s-offset)<1.02)){rows[n+12]+=rear[0]-front[0];rows[n+14]+=rear[1]-front[1];}
   n+=28;
  }
  if(removed!==10)throw Error('Review the central New Sun glazing in '+key+' ('+removed+')');
  const data=rows.subarray(0,n);return {data,geometry,count:n/28,spatial:Y.Visibility.prepare(data,geometry)};
 }
 function emitSunEntrance(engine){
  const mid=28.713,front=41.69,back=40.01,outer=3.25,inner=2.48,cap=9.695,head=9.23,band=5.94,geometry={},cube=G.box(),frame=sunMatrix(0,0,mid);
  const part=k=>geometry[k]||=new G.Geometry(),box=(k,u,y,s,du,h,w)=>pushCube(part(k),cube,u,y,s,du,h,w),cheek=outer-inner;
  for(const side of [-1,1]){
   box('jamb',back+.05,5.7975,side*(inner+cheek/2),.30,7.795,cheek);
   box('jamb',(front+back)/2,5.7875,side*(outer-.052),front-back,7.815,.104);
  }
  box('plaster',(front+back)/2,cap-.05,0,front-back+.012,.10,outer*2+.018);
  box('plaster',back-.036,(cap+head)/2,0,.19,cap-head,inner*2+.025);
  box('plaster',(front+back)/2,5.40,0,front-back,.10,outer*2);
  for(const s of [-1.66,-.06,1.50])box('seam',front+.214,5.65,s,.012,.55,.025);
  const bars='upper-sash',top=head-.07,lo=band-.07,h=top-lo;
  for(let i=0;i<=6;i++)box(bars,back+.075,(top+lo)/2,-inner+i*2*inner/6,.095,h+.08,i%3===0?.094:.065);
  for(const [y,thick] of [[lo,.09],[6.51,.064],[8.43,.092],[8.58,.066],[top,.10]])box(bars,back+.084,y,0,.11,thick,inner*2+.06);
  const rear=back-2.02,ri=inner+.49;
  box('interior-stone',rear-.14,8.88,0,.22,.68,ri*2+.68);box('interior-stone',rear-.11,6.33,0,.28,.87,ri*2+.68);
  for(const s of [-ri,ri])box('interior-stone',(rear+back)/2,7.54,s,back-rear+.44,3.32,.27);
  for(let i=0;i<6;i++){const s=(i-2.5)*ri/3;box('rear-glass',rear,7.72,s,.055,1.78,ri/3-.045);box('rear-frame',rear+.057,7.72,s-ri/6,.080,1.83,.055);}
  for(const y of [7.15,8.12,8.52])box('rear-frame',rear+.075,y,0,.078,.058,ri*2);
  box('interior-stone',(rear+back)/2,6.78,0,back-rear,.09,ri*2);
  const door=1.29,doorTop=4.47,lowerHead=5.25,bottom=1.85,sideWidth=inner-door;
  for(const side of [-1,1]){
   const s=side*(door+sideWidth/2);
   box('lower-glass',40.81,(doorTop+bottom)/2,s,.056,doorTop-bottom,sideWidth-.055);
   box('lower-frame',40.94,(lowerHead+bottom)/2,side*(inner-.035),.105,lowerHead-bottom,.081);
   box('lower-frame',40.94,(doorTop+bottom)/2,side*(door+.027),.12,doorTop-bottom,.085);
   box('lower-frame',40.95,2.16,s,.086,.057,sideWidth);box('lower-frame',40.95,doorTop,s,.086,.079,sideWidth);
  }
  for(const s of [-inner*2/3,0,inner*2/3])box('lower-glass',40.81,(lowerHead+doorTop)/2,s,.052,lowerHead-doorTop-.06,inner*2/3-.05);
  for(const s of [-inner/3,inner/3])box('lower-frame',40.95,(lowerHead+doorTop)/2,s,.094,lowerHead-doorTop+.02,.065);
  for(const y of [doorTop,lowerHead])box('lower-frame',40.955,y,0,.119,.095,inner*2+.08);
  const light=.975,frontHalf=.92,pierBottom=1.85,pierHead=9.695;
  for(const side of [-1,1]){
   let start=3.36;
   const pier=end=>box('bay-brick',arcadeRear-.22,(pierHead+pierBottom)/2,side*(start+end)/2,.46,pierHead-pierBottom,end-start);
   for(const s of sideBays){
    pier(s-light);start=s+light;
    for(const edge of [-1,1])box('bay-brick',arcadeFront-.59,5.8975,side*s+edge*(1+frontHalf)/2,1.18,7.595,1-frontHalf);
    box('gallery-stone',arcadeFront-.66,9.66,side*s,1.32,.07,2*frontHalf);
    box('gallery-stone',arcadeRear+.08,9.5825,side*s,.72,.225,2*light);
    box('gallery-stone',arcadeRear-.11,5.715,side*s,.36,1.23,2*light);
    box('gallery-stone',arcadeRear-.10,1.92,side*s,.37,.14,2*light);
   }
   pier(20.81);
  }
  const finish={jamb:['#826f63',18],plaster:['#c9c5ba',24],seam:['#91897d',24],'upper-sash':['#56463d',6],'interior-stone':['#b9b3a2',24],
   'rear-glass':['#95a39c',28],'rear-frame':['#7b7b6e',29],'lower-glass':['#494b43',28],'lower-frame':['#854836',6],'bay-brick':['#826f63',18],'gallery-stone':['#c9c5ba',24]};
  for(const [k,g] of Object.entries(geometry))engine.add('new-sun-portal-'+k,g,frame,finish[k][0],[finish[k][1],195,0,0]);
 }
 const tabletWing={front:61.133,lo:63.749-2*(63.749-49.532)/3,hi:63.749,top:1.85+(15.70-.45-1.85)/3,pier:59.04};
 const tabletWingKeys=new Set(['studentcenter46-south-east-masonry-box','studentcenter46-south-east-masonry-studentcenter46-south-east-window-box']);
 function fitTabletWing(key,source,geometry){
  const masonry=key==='studentcenter46-south-east-masonry-box',data=new Float32Array(source.length),edge=tabletWing.lo,top=tabletWing.top;
  let written=0,removed=0,shortened=0;
  for(let i=0;i<source.length;i+=28){
   const z=Y.StudentCenterSouth46.local([source[i+12],source[i+14]])[1],h=source[i+5],y=source[i+13];
   if(z>edge&&y<top&&(!masonry||source[i+20]===18)){removed++;continue;}
   data.set(source.subarray(i,i+28),written);
   if(masonry&&z>edge&&close(h,13.85)&&source[i+20]===18){const head=y+h/2;data[written+5]=head-top;data[written+13]=(head+top)/2;shortened++;}
   written+=28;
  }
  if(removed!==(masonry?4:14)||shortened!==(masonry?4:0))throw Error('Review the two lower New Sun tablet bays');
  const rows=data.subarray(0,written);
  return {geometry,data:rows,count:rows.length/28,spatial:Y.Visibility.prepare(rows,geometry)};
 }
 function emitTabletWing(engine){
  const plaque=Y.NewSunTablet,{front,lo,hi,top,pier}=tabletWing,cube=G.box(),frame=sunMatrix(0,0,0);
  const materials={brick:['#937e71',31],granite:['#88857d',62],sill:['#c9c5ba',62],wood:['#493730',6],glass:['#393d39',5]};
  const pieces=Object.fromEntries(Object.keys(materials).map(k=>[k,new G.Geometry()]));
  function block(kind,a,b,y0,y1,back,face){
   const output=pieces[kind].v,v=cube.v;
   for(let i=0;i<v.length;i+=8){
    const u=back+(face-back)*(v[i]+.5),y=y0+(y1-y0)*(v[i+1]+.5),z=a+(b-a)*(v[i+2]+.5);
    const uv=kind==='brick'?(v[i+4]?[z,u]:[v[i+3]?z:u,y]):[v[i+6],v[i+7]];
    output.push(u,y,z,v[i+3],v[i+4],v[i+5],...uv);
   }
  }
  const sill=plaque.bottom+plaque.height+.014,head=sill+2.88,back=front-.58,windows=[[pier-.86-1.65,pier-.86],[pier+.86,pier+.86+1.69]];
  let last=lo;
  for(const [a,b] of windows){
   block('brick',last,a,sill,top,back-.08,front);const joint=(a+b)/2+.12;
   block('sill',a,joint-.006,head,top,back-.08,front+.012);block('sill',joint+.006,b,head,top,back-.08,front+.012);
   block('granite',joint-.006,joint+.006,head+.008,top,back-.08,front-.018);
   block('glass',a+.036,b-.036,sill+.035,head-.038,back-.045,back-.015);
   for(const y of [sill+.037,sill+1.56,head-.47,head-.038])block('wood',a,b,y-.033,y+.033,back-.02,back+.073);
   for(const z of [a+.035,b-.035])block('wood',z-.035,z+.035,sill,head,back-.025,back+.072);
   last=b;
  }
  block('brick',last,hi,sill,top,back-.08,front);
  for(const [kind,low,high,count] of [['granite',.11,sill-.475,9],['sill',sill-.462,sill,12]]){
   for(let j=0;j<count;j++){const a=lo+(hi-lo)*j/count,b=lo+(hi-lo)*(j+1)/count;block(kind,a+.005,b-.005,low,high,kind==='sill'?back-.08:front-.045,front+(kind==='sill'?.029:.014));}
  }
  for(const [kind,[colour,mat]] of Object.entries(materials))engine.add('new-sun-tablet-wing-'+kind,pieces[kind],frame,colour,[mat,195,0,0]);
 }
 function emitStudent(engine){
  emitMainBridge(engine);emitSunEntrance(engine);emitTabletWing(engine);
  const plaque=Y.NewSunTablet,cube=G.box(),stone=Y.SiteFabric.bevelBox([.010,.004,.002]),id=195;
  const add=(key,g,m,c,mat)=>engine.add(key,g,m,c,[mat,id,0,0]);
  const box=(key,u,y,v,d,h,w,c,mat=24)=>add(key,cube,sunMatrix(u,y,v,[d,h,w]),c,mat);
  const {width,bottom,bed}=plaque;
  for(const site of [plaque,plaque.north]){
   const {u,v,height}=site,north=site===plaque.north,mid=bottom+height/2,depth=bed.front-bed.back,length=bed.half*2,crown=.09;
   box('new-sun-tablet-platform',u+(bed.front+bed.back)/2,bed.top/2,v,depth,bed.top,length,'#a5a299',24);
   box('new-sun-tablet-cap',u+.70,bed.top+.006,v,.66,.012,length-.14,'#bbb7ad',24);
   for(let j=0;j<6;j++){const span=length/6;box('new-sun-tablet-granite',u+.14,(bed.top+bottom-crown)/2,v-bed.half+span*(j+.5),.50,bottom-crown-bed.top,span-.012,'#918c84',62);}
   add('new-sun-stele-stone',stone,sunMatrix(u+.16,bottom-crown/2,v,[.58,crown,length]),'#b9b2a8',62);
   add('new-sun-stele-stone',stone,sunMatrix(u+.17,mid,v,[.30,height,width]),'#b1a9a4',62);
   const ink=north?Y.NewSunNorthInscription:Y.NewSunInscription;
   if(ink)add(north?'new-sun-north-inscription':'new-sun-stele-inscription',inkGeometry(ink,height),sunMatrix(u+.323,mid,v,[1,1,1],PI/2),'#963138',38);
   const course=.18,count=Math.round(length/.145),pitch=length/count;
   for(let j=0;j<count;j++)box('new-sun-bed-edging',u+bed.front-.055,bed.top-course/2+.015,v-bed.half+(j+.5)*pitch,.14,course,pitch-.007,j%4?'#b4b0a6':'#aba79d',24);
  }
  for(const s of sideBays)for(const side of [-1,1])for(const y of [6.97,8.53])
   box('new-sun-transoms',arcadeRear+.019,y,28.713+side*s,.085,.078,1.84,'#594a40',6);
  const bollard=new G.Geometry(),hardware=new G.Geometry();
  const shoe=(u,v,h,shift=0)=>{const cut=Math.min(u,v)*.34;return [[-u+cut,-v],[u-cut,-v],[u,-v+cut],[u,v-cut],[u-cut,v],[-u+cut,v],[-u,v-cut],[-u,-v+cut]].map(([x,z])=>[x+shift,h,z]);};
  const profiles=[shoe(.31,.36,0),shoe(.31,.36,.039),shoe(.279,.327,.091),shoe(.25,.279,.105),
   shoe(.172,.215,1.06,-.04),shoe(.152,.192,1.06,-.04),shoe(.148,.183,1.115,-.04),shoe(.184,.219,1.13,-.04),shoe(.177,.21,1.16,-.04)];
  for(let j=1;j<profiles.length;j++)for(let i=0;i<8;i++){const k=(i+1)%8,a=profiles[j-1],b=profiles[j];(j===2||j===3?hardware:bollard).quad(a[i],b[i],b[k],a[k]);}
  const rim=profiles.at(-1),foot=profiles[0];
  for(let i=0;i<8;i++){bollard.tri(rim[i],[-.04,1.215,0],rim[(i+1)%8]);hardware.tri(foot[i],foot[(i+1)%8],[0,0,0]);}
  const eye=G.torus(32,10).v;
  for(let i=0;i<eye.length;i+=8){
   const [x,y,z]=eye.slice(i,i+3),bend=1-1/Math.hypot(x,y),width=.048*(1-.12*y),normalX=z/.045,normalZ=-x*bend/width,normalY=(y*bend+.012*normalX-.00576*x*normalZ)/.060;
   hardware.vertex([.155+.012*(1-y)+.045*z,.924+.060*y,-width*x],M.norm([normalX,normalY,normalZ]),eye.slice(i+6,i+8));
  }
  const peg=G.cylinder(12,1).v;
  for(let i=0;i<peg.length;i+=8){const [x,y,z,nx,ny,nz]=peg.slice(i,i+6);hardware.vertex([.137+.038*y,.976+.012*x,-.012*z],[ny,nx,-nz],peg.slice(i+6,i+8));}
  for(const [u,v] of [[64.81,34.72],[63.89,22.28]]){const frame=sunMatrix(u,.16,v);add('new-sun-entrance-bollards',bollard,frame,'#46463f',29);add('new-sun-bollard-hardware',hardware,frame,'#a9aaa3',9);}
  const paving=new G.Geometry();
  const strip=(u0,u1,v0,v1)=>{
   const uv=[[u0,v0],[u0,v1],[u1,v1],[u1,v0]],points=uv.map(([a,b])=>{const [x,z]=Y.StudentCenterSouth46.world([a,b]);return [x,.158,z];});
   for(const [a,b,c] of [[0,1,2],[0,2,3]])paving.tri(points[a],points[b],points[c],[uv[a],uv[b],uv[c]]);
  };
  strip(plaque.north.u+bed.front,64.40,-6.75,7.90);strip(61.39,64.40,7.90,10.18);
  strip(61.98,63.20,10.18,20.50);strip(63.20,64.40,10.18,20.50);strip(61.98,63.20,36.92,47.246);strip(63.20,64.40,36.92,47.246);
  strip(61.39,64.40,47.246,49.54);strip(plaque.u+bed.front,64.40,49.54,63.60);
  add('site-walk-student-frontage',paving,M.identity(),'#b8afa1',55);
 }
 function clippedEvergreen(){
  const body=new G.Geometry(),sprays=new G.Geometry(),rng=M.rng(450195);
  for(let i=0;i<64;i++){
   const t=(i+.3)/64,a=i*2.39996+(rng()-.5)*.48,c=Math.cos(a),s=Math.sin(a),y=.14+.78*t,reach=(.315*Math.pow(1-t,.65)+.017)*(.82+rng()*.22);
   const mid=reach*.65,radial=reach*.53+.024,span=reach*.42+.024,h=.043+(1-t)*.052,centre=[c*mid,y,s*mid];
   const at=(along,up,across)=>[centre[0]+along*c-across*s,centre[1]+up+.12*along,centre[2]+along*s+across*c];
   const point=(row,col)=>{
    const v=row*PI/5,u=col*TAU/9,sv=Math.sin(v),jitter=1+.06*Math.sin(u*3+i),dx=sv*Math.cos(u),dz=sv*Math.sin(u),dy=Math.cos(v);
    return {p:at(dx*radial*.73*jitter,dy*h*.78,dz*span*.73*jitter),normal:M.norm([c*dx-s*dz,dy*.55+.42,s*dx+c*dz])};
   };
   for(let j=0;j<5;j++)for(let k=0;k<9;k++){const tl=point(j,k),tr=point(j,k+1),bl=point(j+1,k),br=point(j+1,k+1);if(j)body.tri(tl.p,tr.p,bl.p,undefined,[tl.normal,tr.normal,bl.normal]);if(j<4)body.tri(tr.p,br.p,bl.p,undefined,[tr.normal,br.normal,bl.normal]);}
   for(let j=0;j<28;j++){
    const az=rng()*TAU,up=rng()*2-1,rim=Math.sqrt(1-up*up),r=.70+.31*rng(),p=at(Math.cos(az)*rim*radial*r,up*h*r,Math.sin(az)*rim*span*r);
    const n=M.norm([Math.cos(a+az)*.65,.35+.58*rng(),Math.sin(a+az)*.65]),right=M.norm(M.cross(n,[0,1,0])),lift=M.cross(n,right);
    const width=.027+.024*rng(),height=width*(.71+.51*rng()),corner=(x,y)=>M.add(p,M.add(M.mul(right,x*width),M.mul(lift,y*height)));
    sprays.quad(corner(-1,-1),corner(1,-1),corner(1,1),corner(-1,1),n);
   }
  }
  return {body,sprays};
 }
 function emitHallPavilions(engine,ring){
  const cube=G.box(),parts={},half=6,h={base:0,sill:6.62,head:8.66,eave:10.30,crest:11.80};
  const part=name=>parts[name]||=new G.Geometry(),block=(n,x,y,z,w,h0,d)=>pushCube(part(n),cube,x,y,z,w,h0,d);
  const front=(g,x,y,u,v,depth)=>g.quad([x,y,depth],[u,y,depth],[u,v,depth],[x,v,depth],[0,0,1]);
  const face=part('ashlar'),seam=part('joints'),depth=5.80;
  function stones(a,b,lo,hi){
   front(seam,a,lo,b,hi,depth-.020);
   for(let y=lo,course=0;y<hi-.001;y+=.68,course++){
    const top=Math.min(hi,y+.68),offset=course%2?.67:0;
    for(let x=a-offset;x<b-.001;x+=1.38){const l=Math.max(a,x)+.010,r=Math.min(b,x+1.38)-.010;if(r>l)front(face,l,y+.008,r,top-.008,depth);}
   }
  }
  stones(-depth,depth,h.base,h.sill);stones(-depth,depth,h.head,9.41);
  for(const [a,b] of [[-depth,-5.09],[-.39,.39],[5.09,depth]])stones(a,b,h.sill,h.head);
  for(const [a,b] of [[-5.09,-.39],[.39,5.09]]){
   const mid=(a+b)/2,w=b-a;
   face.quad([a,h.sill,depth],[a,h.sill,depth-.23],[a,h.head,depth-.23],[a,h.head,depth]);
   face.quad([b,h.sill,depth-.23],[b,h.sill,depth],[b,h.head,depth],[b,h.head,depth-.23]);
   block('sill',mid,h.sill-.040,depth-.058,w+.13,.085,.43);block('glass',mid,(h.sill+h.head)/2,depth-.25,w,h.head-h.sill,.04);
   for(let i=0;i<=4;i++)block('sash',a+i*w/4,(h.sill+h.head)/2,depth-.19,i===0||i===4?.096:.058,h.head-h.sill+.05,.085);
   for(const y of [h.sill+.045,h.sill+.60,h.head-.042])block('sash',mid,y,depth-.177,w,.064,.098);
  }
  for(const side of [-1,1])block('returns',side*(depth-.105),4.705,0,.21,9.41,depth*2);
  block('returns',0,4.705,-depth+.105,depth*2-.42,9.41,.21);block('sill',0,9.405,0,11.83,.15,11.83);
  block('returns',0,9.85,0,12.03,.78,12.03);block('sill',0,10.267,0,12.13,.10,12.13);
  const roof=part('roof'),caps=part('tile'),hips=part('hips'),rise=h.crest-h.eave,apex=[0,h.crest,0],stable=n=>Math.round(n*1e9)/1e9||0;
  const turn=(x,y,z,side)=>{x=stable(x);y=stable(y);z=stable(z);return side===1?[-z,y,x]:side===2?[-x,y,-z]:side===3?[z,y,-x]:[x,y,z];};
  const pitch=rise/half;
  for(let side=0;side<4;side++){
   const pt=(x,y,z)=>turn(x,y,z,side);roof.tri(pt(-half,h.eave,half),pt(half,h.eave,half),apex);
   if(side===0)for(let n=-26;n<=26;n++){
    const x=n*.219,r=.073,start=Math.abs(x)+r+.018;
    for(let z=start;z<half-.008;z+=.41){
     const end=Math.min(half,z+.407),point=(v,k,scale)=>{const a=k*PI/6;return pt(x+r*Math.cos(a)*scale,h.eave+(half-v)*pitch+.012+r*Math.sin(a)*.69*scale,v);};
     for(let k=0;k<6;k++)caps.quad(point(z,k+1,.91),point(end,k+1,1),point(end,k,1),point(z,k,.91));
     if(end>=half-.008)for(let k=0;k<6;k++)caps.tri(point(end,k,1),point(end,k+1,1),pt(x,h.eave+.012,end));
    }
   }
   const corner=pt(half,h.eave,half),diagonal=[corner[0],0,corner[2]],nx=-diagonal[2]/(half*Math.SQRT2),nz=diagonal[0]/(half*Math.SQRT2);
   for(let k=0;k<8;k++){
    const cover=(t,a)=>{const v=a*PI/8;return [corner[0]*t+.112*nx*Math.cos(v),h.crest-rise*t+.045+.11*Math.sin(v),corner[2]*t+.112*nz*Math.cos(v)];};
    hips.quad(cover(0,k),cover(1,k),cover(1,k+1),cover(0,k+1));
   }
  }
  const finish={ashlar:['#d7cabc',14],joints:['#b9aa99',24],returns:['#cbbcaf',14],sill:['#c2b5a6',24],glass:['#7f9397',5],sash:['#c1c5bf',29],roof:['#555552',25],tile:['#62615e',25],hips:['#686763',25]};
  for(const [end,inner,back,width,depthMetres,offsetS,offsetD] of [[3,4,2,12.35,12.15,5.86,5.08],[8,6,9,12.02,12.05,5.67,7.81]]){
   const a=ring[end],b=ring[inner],length=Math.hypot(b[0]-a[0],b[1]-a[1]),sx=(b[0]-a[0])/length,sz=(b[1]-a[1])/length;
   let dx=-sz,dz=sx;if((ring[back][0]-a[0])*dx+(ring[back][1]-a[1])*dz<0){dx=-dx;dz=-dz;}
   const x=a[0]+sx*offsetS+dx*offsetD,z=a[1]+sz*offsetS+dz*offsetD,m=M.transform([x,10.50,z],[width/12,1,depthMetres/12],Math.atan2(-dx,-dz));
   for(const [name,g] of Object.entries(parts)){
    const add=transform=>engine.add('centennial-pavilion-'+name,g,transform,finish[name][0],[finish[name][1],45,0,0]);
    add(m);if(name==='tile')for(let j=1;j<4;j++)add(M.multiply(m,M.transform([0,0,0],[1,1,1],j*PI/2)));
   }
  }
 }
 function hallSideWindow(){
  const stone=new G.Geometry(),metal=new G.Geometry(),pane=new G.Geometry(),a=.94,b=.75,cut=.32,cy=2.58,z=.53,back=.32;
  const rect=(g,x,y,u,v,d)=>g.quad([x,y,d],[u,y,d],[u,v,d],[x,v,d],[0,0,1]);
  const pts=[[-a+cut,-b],[a-cut,-b],[a,-b+cut],[a,b-cut],[a-cut,b],[-a+cut,b],[-a,b-cut],[-a,-b+cut]];
  rect(stone,-2.25,.37,-a,6.33,z);rect(stone,a,.37,2.25,6.33,z);rect(stone,-a,.37,a,cy-b,z);rect(stone,-a,cy+b,a,6.33,z);
  const oct=(s,d)=>pts.map(([x,y])=>[s*x,cy+s*y,d]),rim=oct(1,z),lip=oct(.94,z-.045),sash=oct(.93,back+.026),glass=oct(.885,back);
  for(const [i,x,y] of [[0,-a,-b],[2,a,-b],[4,a,b],[6,-a,b]])stone.tri([x,cy+y,z],rim[i],rim[(i+7)%8],[[0,0],[1,0],[0,1]],[[0,0,1],[0,0,1],[0,0,1]]);
  for(let i=0;i<8;i++){const j=(i+1)%8;stone.quad(rim[i],rim[j],lip[j],lip[i]);stone.quad(lip[i],lip[j],sash[j],sash[i]);metal.quad(sash[i],sash[j],glass[j],glass[i]);pane.tri([0,cy,back],glass[i],glass[j]);}
  for(const x of [-.46,0,.46])rect(metal,x-.033,cy-b*.875,x+.033,cy+b*.875,back+.015);
  for(const y of [cy-.30,cy+.32])rect(metal,-a*.876,y-.036,a*.876,y+.036,back+.022);
  return {stone,metal,pane};
 }
 function emitHallReturns(engine,at){
  const f=Y.CAMPUS.features.find(f=>f.properties.pickId===45),ring=f.geometry.coordinates[0],near=at(0,64),cube=G.box(),paving=new G.Geometry(),window=hallSideWindow();
  emitHallPavilions(engine,ring);
  for(const [inside,end,bays] of [[4,3,3],[6,8,4]]){
   const a=ring[inside],b=ring[end],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
   if(len<12||len>20)throw Error('Review the two Centennial Hall angled returns');
   const t=[dx/len,dz/len],n=[-t[1],t[0]];if(n[0]*(near[0]-a[0])+n[1]*(near[1]-a[1])<0){n[0]*=-1;n[1]*=-1;}
   const q=(s,d)=>[a[0]+t[0]*s+n[0]*d,a[1]+t[1]*s+n[1]*d],yaw=Math.atan2(n[0],n[1]);
   const block=(key,s,y,d,w,h,depth,col,mat)=>{const [x,z]=q(s,d);engine.add('centennial-return-'+key,cube,M.transform([x,y,z],[w,h,depth],yaw),col,[mat,45,0,0]);};
   const bay=len/bays;
   for(let i=0;i<bays;i++){
    const s=(i+.5)*bay;block('glazing',s,9.31,.45,bay-.12,2.49,.10,'#4f605b',5);
    if(i===bays-2){
     const [x,z]=q(s,0),m=M.transform([x,0,z],[(bay-.12)/4.5,1,1],yaw);
     for(const [key,c,mat] of [['stone','#cebeac',14],['metal','#a7aca4',9],['pane','#596566',5]])engine.add('centennial-octagonal-'+key,window[key],m,c,[mat,45,0,0]);
     continue;
    }
    block('glazing',s,3.35,.45,bay-.12,5.96,.10,'#485950',5);block('metal',s,2.23,.516,bay-.17,.065,.041,'#717770',9);
    for(const offset of [-.25,0,.25])block('metal',s+bay*offset,3.31,.516,.056,5.92,.041,'#717770',9);
   }
   for(let i=0;i<=bays;i++){
    if(i===0||i===bays){block('stone',i*bay,5.67,1.03,.74,11.04,1.43,'#d1c6b7',14);continue;}
    for(const off of [-.31,.31])block('stone',i*bay+off,5.68,1.01,.26,11.06,1.45,'#d1c6b7',14);
   }
   block('stone',len/2,7.25,1.04,len,1.64,1.48,'#d1c6b7',14);block('stone',len/2,11.21,.85,len+.12,1.14,1.95,'#d5caba',14);block('stone',len/2,11.83,.35,len+.24,.16,3.05,'#c1b8aa',24);
   const uv=[[0,-.04],[len,-.04],[len,2.78],[0,2.78]],p=uv.map(([s,d])=>{const [x,z]=q(s,d);return [x,.224,z];});
   for(const [i,j,k] of [[0,1,2],[0,2,3]]){
    if(M.cross(M.sub(p[j],p[i]),M.sub(p[k],p[i]))[1]>0)paving.tri(p[i],p[j],p[k],[uv[i],uv[j],uv[k]]);
    else paving.tri(p[i],p[k],p[j],[uv[i],uv[k],uv[j]]);
   }
  }
  engine.add('site-walk-hall-galleries',paving,M.identity(),'#cfc1b2',[55,45,0,0]);
 }
 function emitSpring(engine,yaw){
  const {feature,width,depth,radius,depthRadius}=Y.AlumniSpring,[x,z]=feature.properties.centre;
  const m=M.transform([x,.205,z],[1,1,1],yaw),halfX=width/2,halfZ=depth/2,top=.60;
  const skirt=new G.Geometry(),lip=new G.Geometry(),dish=new G.Geometry(),nozzle=new G.Geometry(),water=new G.Geometry();
  const rect=(u,v,y)=>[[-u,y,-v],[u,y,-v],[u,y,v],[-u,y,v]],course=(a,b)=>{for(let i=0;i<4;i++){const j=(i+1)%4;skirt.quad(a[i],b[i],b[j],a[j]);}};
  let prev=rect(halfX+.10,halfZ+.10,-.31);
  for(const [offset,h] of [[.10,.055],[.085,.066],[-.075,.067],[-.075,.111],[0,.14],[0,.572],[-.016,top]]){const next=rect(halfX+offset,halfZ+offset,h);course(prev,next);prev=next;}
  const segments=96,stable=n=>Math.round(n*1e9)/1e9||0;
  const ring=(g,outer,inner)=>{for(let i=0;i<segments;i++){const j=(i+1)%segments;g.quad(outer[i],inner[i],inner[j],outer[j]);}};
  const round=(r,y)=>Array.from({length:segments},(_,i)=>{const a=i*TAU/segments;return [stable(r*Math.cos(a)),y,stable(r*Math.sin(a))];});
  const square=(inset,y)=>round(1,y).map(([c,h,s])=>{const f=Math.max(Math.abs(c),Math.abs(s));return [stable((halfX-inset)*(c/f)),h,stable((halfZ-inset)*(s/f))];});
  prev=square(.016,top);
  for(const [inset,h] of [[.06,top],[.075,.578],[.102,.578],[.119,top]]){const next=square(inset,h);ring(lip,prev,next);prev=next;}
  const basinRing=(r,y)=>{const rz=.125+(r-.125)*(depthRadius-.125)/(radius-.125);return round(r,y).map(([x0,h,z0])=>[x0,h,z0*rz/r]);};
  let next=basinRing(radius+.03,top);ring(lip,prev,next);prev=next;
  for(const [r,h] of [[radius,.592],[radius-.045,.535],[radius-.14,.46],[radius*.80,.389],[radius*.52,.309],[radius*.19,.277],[.125,.275]]){next=basinRing(r,h);ring(dish,prev,next);prev=next;}
  const metal=round(.125,.282),cap=round(.121,.285),bore=round(.010,.285),bottom=round(.010,.274);
  ring(nozzle,prev,metal);ring(nozzle,metal,cap);ring(nozzle,cap,bore);ring(nozzle,bore,bottom);
  for(let i=0;i<segments;i++)nozzle.tri(bottom[i],[0,.274,0],bottom[(i+1)%segments]);
  const face=rect(halfX-.120,halfZ-.120,top+.003),uv=point=>[point[0],point[2]];
  for(const t of [[0,2,1],[0,3,2]])water.tri(...t.map(i=>face[i]),t.map(i=>uv(face[i])));
  for(const g of [lip,dish,nozzle])for(let i=0;i<g.v.length;i+=8){g.v[i+6]=g.v[i];g.v[i+7]=g.v[i+2];}
  for(const [name,mesh,colour,material] of [['skirt',skirt,'#363536',24],['lip',lip,'#aba18a',24],['dish',dish,'#a49780',24],['nozzle',nozzle,'#bbb39b',24],['water',water,'#333837',4]])
   engine.add('alumni-spring-'+name,mesh,m,colour,[material,feature.properties.pickId,0,0]);
 }
 function planterFurniture(){
  const parts={},cube=G.box(),box=(k,x,y,z,w,h,d)=>pushCube(parts[k]||=new G.Geometry(),cube,x,y,z,w,h,d),width=3.65,depth=5.55;
  box('base',0,.09,0,width-.38,.84,depth-.38);box('soil',0,.56,0,width-.56,.16,depth-.56);
  for(const side of [-1,1]){
   for(let i=0;i<5;i++)box('stone',side*(width-.38)/2,.628,(i-2)*depth/5,.38,.244,depth/5-.011);
   const short=(width-.76)/3;for(let i=0;i<3;i++)box('stone',(i-1)*short,.628,side*(depth-.38)/2,short-.011,.244,.38);
  }
  for(let row=0;row<3;row++){
   const boundaries=row%2?[-1.71,-.89,.23,1.34,1.71]:[-1.71,-.35,.78,1.71];
   for(let i=1;i<boundaries.length;i++){const a=boundaries[i-1],b=boundaries[i];box('back',-width/2+.25,.810+.108*row,(a+b)/2,.25,.102,b-a-.009);}
  }
  box('back-cap',-width/2+.25,1.079,0,.27,.047,3.46);box('seat',-width/2+.54,.744,0,.39,.119,3.42);
  const x=-width/2+.68,z=depth/2-.72;box('lamp-metal',x,.884,z,.17,.51,.17);box('lamp-glass',x,1.179,z,.198,.235,.198);
  const metal=parts['lamp-metal'];
  const louvre=(level,courses)=>{
   const corner=(i,r,h)=>[x+(i===0||i===3?-r:r),level+h,z+(i<2?-r:r)];
   for(let j=1;j<courses.length;j++)for(let i=0;i<4;i++){const n=(i+1)%4,[r,y]=courses[j-1],[R,Y0]=courses[j];metal.quad(corner(i,r,y),corner(i,R,Y0),corner(n,R,Y0),corner(n,r,y));}
  };
  const vane=[[.0984,-.0115],[.116,-.0100],[.1298,-.0081],[.1298,.0081],[.1288,.0096],[.0984,.0117]];
  for(let j=0;j<5;j++)louvre(1.075+.052*j,vane);
  louvre(1.311,[[.0984,-.0175],[.1205,-.0175],[.1219,-.0153],[.1219,.0128],[.1198,.0168],[.104,.0168],[.102,.0194]]);
  const top=1.3304,r=.102;metal.quad([x-r,top,z-r],[x-r,top,z+r],[x+r,top,z+r],[x+r,top,z-r],[0,1,0]);
  return parts;
 }
 function emitHallPlantings(engine,at,yaw){
  const furniture=planterFurniture(),tree=clippedEvergreen();
  const finishes={base:['#72695f',24],stone:['#ad9381',24],soil:['#59513f',38],back:['#92745d',24],'back-cap':['#a48d73',24],seat:['#ac9989',24],'lamp-metal':['#909997',9],'lamp-glass':['#e1ce96',12]};
  const green=new G.Geometry(),petals=new G.Geometry(),rng=M.rng(4501343);
  for(let i=0;i<125;i++){
   const x=(rng()-.5)*2.95,z=(rng()-.5)*4.85,head=.726+.12*rng();if(Math.abs(x)<.55&&Math.abs(z)<.65)continue;
   for(let k=0;k<4;k++){
    const a=k*1.57+3*rng(),c=Math.cos(a),s=Math.sin(a),r=.085+.11*rng(),wing=.026+.018*rng();
    const foot=[x,.635,z],tip=[x+r*c,head+.07*rng(),z+r*s],mid=[x+r*c*.61,head,z+r*s*.61];
    const aSide=[mid[0]-s*wing,head-.014,mid[2]+c*wing],bSide=[mid[0]+s*wing,head-.014,mid[2]-c*wing];
    green.tri(foot,aSide,mid);green.tri(mid,aSide,tip);green.tri(foot,mid,bSide);green.tri(mid,tip,bSide);
   }
   if(i%4===0){const h=head+.035,r=.035;petals.quad([x-r,h,z],[x,h+.014,z+r],[x+r,h,z],[x,h+.016,z-r],[0,1,0]);}
  }
  const bays=[[44.15,56.4,4.85],[33.33,67.8,3.75],[22.5,79.2,4.3],[11.68,90.6,3.25]];
  for(const side of [-1,1])for(const [j,[across,z,height]] of bays.entries()){
   const [x,s]=at((j===3?across:across-3.9)*side,z),angle=yaw-side*.755,m=M.transform([x,0,s],[1,1,1],angle+(side<0?PI:0));
   const add=(key,g,c,mat,model=m)=>engine.add(key,g,model,c,[mat,45,0,0]);
   for(const [k,g] of Object.entries(furniture)){if(k.startsWith('lamp')&&j!==3)continue;add('centennial-planter-'+k,g,...finishes[k]);}
   add('centennial-planter-leaves',green,'#60784c',38);add('centennial-planter-flowers',petals,'#cf9a45',38);
   if(j===3)continue;
   const treeFrame=M.transform([x,.64,s],[height*1.10,height,height*1.07],angle+j*2.40+side*.7);
   add('centennial-pines-body',tree.body,'#405441',38,treeFrame);add('centennial-pines-sprays',tree.sprays,'#63795c',46,treeFrame);
  }
 }
 function emitHallFascia(engine,frame){
  const panels=new G.Geometry(),trim=new G.Geometry(),fittings=new G.Geometry(),insets=new G.Geometry();
  const low=11.91,high=14.28,front=30.90,back=30.37,half=35.10,cube=G.box(),cuboid=(g,x,y,z,w,h,d)=>pushCube(g,cube,x,y,z,w,h,d);
  cuboid(trim,0,(low+high)/2,front-.092,2*half,high-low,.13);cuboid(trim,0,low+.034,(front+back)/2,2*half,.068,front-back);cuboid(trim,0,high+.055,(front+back)/2,2*half+.14,.11,front-back+.13);
  const cuts=[-half];for(let x=-32;x<=32;x+=8/3)cuts.push(x);cuts.push(half);
  for(const [bottom,top] of [[low+.067,12.56],[12.577,13.39],[13.411,high]])for(let i=1;i<cuts.length;i++){
   const a=cuts[i-1]+.012,b=cuts[i]-.012,next=front-.014,lip=.013;
   const outer=[[a,bottom,next],[b,bottom,next],[b,top,next],[a,top,next]],inner=[[a+lip,bottom+lip,front],[b-lip,bottom+lip,front],[b-lip,top-lip,front],[a+lip,top-lip,front]];
   panels.quad(...inner,[0,0,1]);for(let j=0;j<4;j++){const n=(j+1)%4;panels.quad(outer[j],outer[n],inner[n],inner[j]);}
  }
  for(const x of [-32,-24,-16,-8,8,16,24,32]){
   cuboid(fittings,x,13.57,front+.026,.088,1.30,.052);
   const kite=(a,b,z)=>[[x,12.94+b,z],[x-a,12.94,z],[x,12.94-b,z],[x+a,12.94,z]],outer=kite(.225,.167,front+.052),centre=kite(.145,.099,front+.095);
   for(let j=0;j<4;j++){const n=(j+1)%4;fittings.quad(outer[j],outer[n],centre[n],centre[j]);}
   insets.quad(...centre,[0,0,1]);
  }
  for(const [key,g,c,mat] of [['joint',trim,'#b4a79a',24],['stone',panels,'#cdc1b6',62],['pendants',fittings,'#9d9283',21],['insets',insets,'#bcae97',21]])
   engine.add('centennial-fascia-'+key,g,frame,c,[mat,45,0,0]);
 }
 function towerCourses(front,aspect){
  const beds=[14.0,14.86,15.17,16.02,16.63,17.30,18.21,18.52,19.25,19.98,20.28,21.38,21.68,22.47,23.33,24.24,24.48,25.34,25.64,26.49,27.29,27.89,28.20,29.01,29.43];
  const width=1.19*aspect,mesh=new G.Geometry();
  const clip=(points,y,above)=>{
   const out=[];for(let k=0;k<points.length;k++){const a=points[k],b=points[(k+1)%points.length],da=a[1]-y,db=b[1]-y;if(above?da>=0:da<=0)out.push(a);if(da*db<0)out.push([a[0]+(b[0]-a[0])*da/(da-db),y,a[2]]);}return out;
  };
  for(let i=0;i<front.v.length;i+=24){
   const face=[0,8,16].map(k=>front.v.slice(i+k,i+k+3)),low=Math.min(...face.map(q=>q[1])),high=Math.max(...face.map(q=>q[1]));
   for(let row=0;row<beds.length-1;row++){
    const bottom=beds[row],top=beds[row+1];if(top<=low||bottom>=high)continue;
    const poly=clip(clip(face,bottom,true),top,false),uv=q=>[.60*q[0]/width,.30*(row+(q[1]-bottom)/(top-bottom))];
    for(let j=1;j+1<poly.length;j++){const a=poly[0],b=poly[j],c=poly[j+1];if(Math.abs((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]))>1e-9)mesh.tri(a,b,c,[uv(a),uv(b),uv(c)]);}
   }
  }
  return mesh;
 }
 function emitPierCourses(engine,frame){
  const facing=new G.Geometry(),pierHalfWidth=hallPiers.width/2,pierHalfDepth=(hallPiers.front-hallPiers.back)/2;
  const beds=[.66,1.63,2.61,3.59,4.59,5.65,6.67,7.62,8.55,9.53,10.53,11.52,11.90];
  const ring=(y,lip)=>[[-1,-1],[-1,1],[1,1],[1,-1]].map(([x,z])=>[x*(pierHalfWidth+lip),y,z*(pierHalfDepth+lip)]);
  for(let j=1;j<beds.length;j++){
   const low=beds[j-1],high=beds[j],levels=[ring(low+.006,.002),ring(low+.015,.014),ring(high-.015,.014),ring(high-.006,.002)];
   for(let k=1;k<levels.length;k++)for(let side=0;side<4;side++){const next=(side+1)%4,a=levels[k-1],b=levels[k];facing.quad(a[side],a[next],b[next],b[side]);}
  }
  for(const x of pierAxes)engine.add('centennial-pier-courses',facing,M.multiply(frame,M.transform([x,0,(hallPiers.front+hallPiers.back)/2],[1,1,1],0)),'#d1c6ba',[62,45,0,0]);
 }
 function emitHall(engine,root){
  if(!root||root.length<16)throw Error('Missing Centennial Hall front registration');
  const frame=root.slice(0,16),cube=G.box(),r=Math.atan2(-frame[2],frame[0]);
  const matrix=(x,y,z,scale=[1,1,1])=>M.multiply(frame,M.transform([x,y,z],scale,0));
  const at=(x,z)=>{const p=M.apply(frame,[x,0,z,1]);return [p[0],p[2]];};
  const add=(key,g,m,c,mat)=>engine.add(key,g,m,c,[mat,45,0,0]);
  const box=(key,x,y,z,w,h,d,c,mat=24)=>add(key,cube,matrix(x,y,z,[w,h,d]),c,mat);
  Y.HallStageRoof?.emit(engine);Y.HallCourtRoof?.emit(engine);
  emitHallReturns(engine,at);emitHallFascia(engine,frame);emitPierCourses(engine,frame);
  const cheeks=new G.Geometry(),{width,back,sill,head}=hallPiers,glassFace=26.09;
  cheeks.quad([-33.5,head,25.67],[33.5,head,25.67],[33.5,head,26.25],[-33.5,head,26.25],[0,-1,0]);
  for(const x of pierAxes){
   for(const side of [-1,1]){const u=x+side*width/2,z0=side<0?glassFace:back,z1=side<0?back:glassFace;cheeks.quad([u,sill,z0],[u,sill,z1],[u,head,z1],[u,head,z0],[side,0,0]);}
   cheeks.quad([x-width/2,sill,glassFace],[x+width/2,sill,glassFace],[x+width/2,sill,back],[x-width/2,sill,back],[0,-1,0]);
  }
  add('centennial-upper-pier-returns',cheeks,frame,'#c9beb2',62);
  const porch=new G.Geometry(),porchCorners=[[-32.65,25.79],[-32.65,30.10],[32.65,30.10],[32.65,25.79]];
  for(const indices of [[0,1,2],[0,2,3]])porch.tri(...indices.map(i=>[porchCorners[i][0],.66,porchCorners[i][1]]),indices.map(i=>[porchCorners[i][0]*Math.hypot(frame[0],frame[2]),porchCorners[i][1]*Math.hypot(frame[8],frame[10])]));
  add('centennial-porch-paving',porch,frame,'#aaa59c',55);
  const glass=new G.Geometry();glass.quad([-33,12.33,30.33],[33,12.33,30.33],[33,13.56,27.83],[-33,13.56,27.83]);
  add('centennial-clerestory-glass',glass,frame,'#7d9296',5);
  box('centennial-cornice',0,12.28,28.53,70.35,.14,4.63,'#c5bab0');box('centennial-cornice',0,13.55,27.82,66.25,.11,.21,'#b2ada6');
  const ribs=new G.Geometry();for(let i=0;i<=42;i++){const x=-33+66*i/42;ribs.quad([x-.042,12.35,30.344],[x+.042,12.35,30.344],[x+.042,13.58,27.844],[x-.042,13.58,27.844]);}
  add('centennial-clerestory-ribs',ribs,frame,'#a8aba7',9);
  for(const side of [-1,1]){
   const x=28*side;
   box('centennial-cornice',x,12.73,29.73,13.92,.92,.56,'#d5cbbb',14);box('centennial-shoulder-glass',x,13.93,29.56,13.6,1.43,.10,'#617779',5);box('centennial-cornice',x,14.72,29.73,14.02,.17,.56,'#c4bcad');
   for(let i=0;i<=6;i++)box('centennial-shoulder-mullions',x-6.74+i*2.247,13.93,29.66,i===0||i===6?.26:.083,1.50,.20,'#837e72',9);
  }
  const flankFaces=new G.Geometry(),blockReturns=new G.Geometry();
  const block=(x,y,w,h)=>{const z=14.82,d=.44,v=cube.v;for(let i=0;i<v.length;i+=8)(v[i+5]>.99?flankFaces:blockReturns).v.push(x+w*v[i],y+h*v[i+1],z+d*v[i+2],...v.slice(i+3,i+8));};
  for(const side of [-1,1]){
   const outer=[5.45,21.20],half=.74,lo=14.38,hi=25.52;let left=outer[0];
   for(const x of towerSlots){block(side*(left+x-half)/2,(lo+hi)/2,x-half-left,hi-lo);box('centennial-tower-recess',side*x,(lo+hi)/2,14.55,2*half,hi-lo,.05,'#71685e',24);left=x+half;}
   block(side*(left+outer[1])/2,(lo+hi)/2,outer[1]-left,hi-lo);
   for(const [y,h] of [[(26.81+hi)/2,26.81-hi],[lo-.18,.36]])block(side*(outer[0]+outer[1])/2,y,outer[1]-outer[0],h);
  }
  const upper=new G.Geometry();upper.quad([-22,26.87,14.57],[22,26.87,14.57],[22,29.18,14.57],[-22,29.18,14.57],[0,0,1]);
  add('centennial-stage-upper-stone',towerCourses(upper,Math.abs(frame[5])/Math.hypot(frame[0],frame[2])),frame,'#d7cbb9',60);
  for(const sign of [-1,1])for(const station of [3.92,8.75,13.50,18.30]){box('centennial-stage-fittings',sign*station,27.95,14.63,.050,2.18,.071,'#978c7a',9);box('centennial-stage-fittings',sign*station,26.86,14.69,.19,.16,.19,'#817969',9);}
  const towerFace=new G.Geometry(),windowReveal=new G.Geometry(),cy=22.2,depth=15.04,aspect=Math.hypot(frame[4],frame[5],frame[6])/Math.hypot(frame[0],frame[1],frame[2]);
  const windowRing=(radius,z)=>Array.from({length:8},(_,i)=>{const angle=(i+.5)*PI/4;return [aspect*radius*Math.sin(angle),cy-radius*Math.cos(angle),z];});
  const rim=windowRing(2.67,depth),arris=windowRing(2.58,depth+.065),lip=windowRing(2.49,depth+.016),inner=windowRing(2.45,14.625),ex=rim[1][0],ey=cy-rim[0][1];
  const rect=(a,b,c,d)=>towerFace.quad([a,b,depth],[c,b,depth],[c,d,depth],[a,d,depth],[0,0,1]);
  rect(-5.45,14.20,-ex,26.81);rect(ex,14.20,5.45,26.81);rect(-ex,14.20,ex,cy-ey);rect(-ex,cy+ey,ex,26.81);
  for(const i of [0,2,4,6]){const a=rim[i],b=rim[(i+1)%8];towerFace.tri(a,[Math.sign(a[0])*ex,cy+Math.sign(a[1]-cy)*ey,depth],b);}
  for(const [a,b] of [[rim,arris],[arris,lip],[lip,inner]])for(let i=0;i<8;i++){const j=(i+1)%8;windowReveal.quad(a[i],a[j],b[j],b[i]);}
  add('centennial-tower-block-returns',blockReturns,frame,'#d3c8b6',21);add('centennial-tower-stone',towerCourses(flankFaces,aspect),frame,'#d7cbb9',60);
  add('centennial-tower-window-stone',towerCourses(towerFace,aspect),frame,'#d7cbb9',60);add('centennial-tower-window-reveal',windowReveal,frame,'#c3b8a7',24);
  const centreLight=new G.Geometry(),hw=towerLightHalf*aspect;
  centreLight.quad([-hw,cy-towerLightHalf,14.58],[hw,cy-towerLightHalf,14.58],[hw,cy+towerLightHalf,14.58],[-hw,cy+towerLightHalf,14.58],[0,0,1]);
  add('centennial-tower-window-centre',centreLight,frame,'#394947',28);
  const surround=new G.Geometry(),profile=[[4.18,1.675,30.801],[4.00,1.62,30.827],[3.94,1.59,30.872],[3.87,1.57,30.849]];
  const corners=([x,y,z])=>[[-x,10.225-y,z],[x,10.225-y,z],[x,10.225+y,z],[-x,10.225+y,z]];
  for(let j=1;j<profile.length;j++){const outer=corners(profile[j-1]),inner0=corners(profile[j]);for(let i=0;i<4;i++){const next=(i+1)%4;surround.quad(outer[i],outer[next],inner0[next],inner0[i]);}}
  add('centennial-plaque-frame',surround,frame,'#c9c2b6',21);add('centennial-carved-stone',G.plane(),matrix(0,10.225,30.849,[7.74,3.14,1]),'#d1c9b9',59);
  const surfaces=[new G.Geometry(),new G.Geometry(),new G.Geometry(),new G.Geometry()],[cx,cz]=Y.AlumniSpring.local,skew=.065,depthOffset=x=>skew*(x-cx),plaza=Y.CentennialPorch.plaza;
  const boundary=plaza.boundary.map(([x,z])=>[x,z-depthOffset(x)]);
  function surface(poly,tone,chart){
   for(let i=0;i<boundary.length&&poly.length;i++){
    const a=boundary[i],b=boundary[(i+1)%boundary.length],side=q=>(b[0]-a[0])*(q[1]-a[1])-(b[1]-a[1])*(q[0]-a[0]),next=[];
    for(let j=0;j<poly.length;j++){const p=poly[j],q=poly[(j+1)%poly.length],u=side(p),v=side(q);if(u>=0)next.push(p);if((u<0)!==(v<0)){const t=u/(u-v);next.push([p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])]);}}
    poly=next;
   }
   const g=surfaces[tone],p=poly.map(([x,z])=>{const [u,v]=at(x,z+depthOffset(x));return [u,plaza.height,v];});
   for(let i=1;i+1<p.length;i++){
    const a=p[0],b=p[i],c=p[i+1],tc=[poly[0],poly[i],poly[i+1]].map(([x,z])=>chart?chart(x,z):[x*.71,z*.69]),ny=M.cross(M.sub(b,a),M.sub(c,a))[1];
    if(Math.abs(ny)<1e-9)continue;if(ny<0)g.tri(a,c,b,[tc[0],tc[2],tc[1]]);else g.tri(a,b,c,tc);
   }
  }
  const half=7.82,end=cz-half,panelX=[-2.43,1.68],halfPanel=1.22;
  const xGrid=[-40.9,-34.2,-27.5,-20.8,-14.1,-6.43,5.57,14.1,20.8,27.5,34.2,40.9],zGrid=[37.40,44.03,50.62,57.24,63.96,70.32,76.49,94.65],rows=[40.87,47.4,53.91,60.52,67.03,73.39];
  const acrossBand=z=>zGrid.some(v=>Math.abs(z-v)>.55&&Math.abs(z-v)<.91);
  const ribbonChart=(dx,dz)=>{dz+=dx*skew*.69/.71;const length=Math.hypot(dx,dz),u=dx/length,v=dz/length;return (x,z)=>{const run=(z+depthOffset(x))*.69;return [x*.71*u+run*v,-x*.71*v+run*u];};};
  const eastCourse=ribbonChart(1,0),northCourse=ribbonChart(0,1);
  const panel=(x0,z0,x1,z1,t)=>{
   const z=(z0+z1)/2;let chart;if(t===1)chart=acrossBand(z)?eastCourse:northCourse;
   if(t===3){const right=x0>0,row=rows.findIndex(v=>Math.abs(z-v)<1.25),left=panelX[Number(right)]-halfPanel,front=rows[row]-1.25,field=(rows.length-1-row)*2+Number(right);chart=(x,z)=>[2*field+(x-left)/(2*halfPanel),(z-front)/2.5];}
   surface([[x0,z0],[x1,z0],[x1,z1],[x0,z1]],t,chart);
  };
  const cuts=(min,max,values)=>[...new Set([min,max,...values.filter(v=>v>min&&v<max)])].sort((a,b)=>a-b);
  const xs=cuts(-52,52,[...xGrid.flatMap(v=>[v-.98,v-.58,v+.58,v+.98]),...panelX.flatMap(v=>[v-halfPanel,v+halfPanel]),cx-half,cx+half]);
  const zs=cuts(30,105,[...zGrid.flatMap(v=>[v-.91,v-.55,v+.55,v+.91]),...rows.flatMap(v=>[v-1.25,v+1.25]),end,cz+half]);
  const tone=(x,z)=>{if(Math.abs(x-cx)<half&&Math.abs(z-cz)<half)return -1;if(xGrid.some(v=>Math.abs(x-v)>.58&&Math.abs(x-v)<.98)||acrossBand(z))return 1;if(x>xGrid[5]+.98&&x<xGrid[6]-.98&&z<end){if(panelX.some(v=>Math.abs(x-v)<halfPanel)&&rows.some(v=>Math.abs(z-v)<1.25))return 3;return 2;}return 0;};
  for(let j=0;j+1<zs.length;j++){
   const lo=zs[j],hi=zs[j+1],z=(lo+hi)/2;let start=xs[0],last=tone((xs[0]+xs[1])/2,z);
   for(let i=1;i<xs.length;i++){const next=i===xs.length-1?-2:tone((xs[i]+xs[i+1])/2,z);if(next!==last){if(last>=0)panel(start,lo,xs[i],hi,last);last=next;start=xs[i];}}
  }
  const ring=(h,cut)=>[[-h+cut,-h],[h-cut,-h],[h,-h+cut],[h,h-cut],[h-cut,h],[-h+cut,h],[-h,h-cut],[-h,-h-cut]].map(([x,z])=>[cx+x,cz+z]);
  let prev=ring(half,0);
  for(const [h,cut,tone0] of [[half,2.66,0],[half-.36,2.48,1],[6.31,1.96,0],[5.98,1.80,1]]){
   const next=ring(h,cut);for(let i=0;i<8;i++){const j=(i+1)%8,a=next[i],b=next[j];surface([prev[i],prev[j],b,a],tone0,tone0===1?ribbonChart((b[0]-a[0])*.71,(b[1]-a[1])*.69):null);}prev=next;
  }
  surface(prev,0);
  for(const [i,c] of ['#c8beb1','#696768','#b7aaa0','#c1b2a4'].entries())add('site-walk-hall-stone-'+i,surfaces[i],M.identity(),c,i===1||i===3?24:55);
  emitSpring(engine,r);emitHallPlantings(engine,at,r);
 }
 function fitHall(key,source,geometry){
  if(key==='v30-flat-roof-45-hall-wings'){
   const inv=M.inverse(source.subarray(0,16));
   const ring=[[-35,25.64],[35,25.64],[35,32],[-35,32]].map(q=>{const [x,z]=Y.AlumniSpring.world(...q),p=M.apply(inv,[x,0,z,1]);return [p[0],p[2]];});
   const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
   let v=Y.CampusTerrain.cutFootprint(new Float32Array(geometry.v),{bounds:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],cutPolygons:[ring]});
   if(Y.HallCourtRoof)v=Y.HallCourtRoof.aperture(v,source);
   const data=new Float32Array(source);data.set(M.color('#a59d8e'),16);
   const mesh={...geometry,v};return {geometry:mesh,data,count:1,spatial:Y.Visibility.prepare(data,mesh)};
  }
  if(key===hallKey){
   const g=new G.Geometry(),cube=G.box(),{width}=hallPiers,spans=[-35,...pierAxes.flatMap(x=>[x-width/2,x+width/2]),35];
   for(let j=0;j<spans.length;j+=2){const a=spans[j],b=spans[j+1];for(let i=0;i<cube.v.length;i+=8)g.v.push((a+b)/2+cube.v[i]*(b-a),7.625+cube.v[i+1]*1.85,30.10+cube.v[i+2]*.70,...cube.v.slice(i+3,i+8));}
   const mesh={v:new Float32Array(g.v)};return {geometry:mesh,data:source,count:1,spatial:Y.Visibility.prepare(source,mesh)};
  }
  if(key==='hall-octagon-proportion178-glass'){
   const corners=new Map(),v=geometry.v,cy=22.2;
   for(let j=0;j<v.length;j+=8)corners.set(v[j]+','+v[j+1],[v[j],v[j+1],v[j+2]]);
   if(corners.size!==8||source.length!==28||source[21]!==45)throw Error('Review the tower window outline');
   const oct=[...corners.values()].sort((a,b)=>Math.atan2(a[1]-cy,a[0])-Math.atan2(b[1]-cy,b[0])),outer=[];
   for(let j=0;j<oct.length;j++){const a=oct[j],b=oct[(j+1)%8];outer.push(a);if(Math.abs(a[0]-b[0])>.1&&Math.abs(a[1]-b[1])>.1)outer.push(a.map((x,k)=>(x+b[k])/2));}
   const inner=outer.map(([x,y,z])=>{const scale=towerLightHalf/Math.max(Math.abs(x),Math.abs(y-cy));return [x*scale,cy+(y-cy)*scale,z];});
   const pane=new G.Geometry();for(let i=0;i<outer.length;i++){const j=(i+1)%outer.length;pane.quad(outer[i],outer[j],inner[j],inner[i],[0,0,1]);}
   const g={v:new Float32Array(pane.v)},data=new Float32Array(source);data.set(M.color('#202d2e'),16);data[19]=5;
   return {data,geometry:g,count:1,spatial:Y.Visibility.prepare(data,g)};
  }
  if(key==='hall45-band151-plaque'){
   const data=new Float32Array(source);if(data.length!==28||data[20]!==14||data[21]!==45)throw Error('Review the Centennial Hall plaque backing');
   for(const k of [0,1,2])data[k]*=.836;return {data,geometry,count:1,spatial:Y.Visibility.prepare(data,geometry)};
  }
  if(key!=='hall45-entry-box')return null;
  const data=new Float32Array(source.length),wscale=(52-.15)/73;
  let written=0,baseCount=0,glassCount=0,beamCount=0,piers=0;
  const origin=Y.AlumniSpring.world(0,0),ex=Y.AlumniSpring.world(1,0),ux=ex[0]-origin[0],uz=ex[1]-origin[1];
  for(let i=0;i<source.length;i+=28){
   const width=Math.hypot(source[i],source[i+2])/wscale,mat=source[i+20],hall=source[i+21]===45;
   if(hall&&close(width,17)&&mat===10&&close(source[i+5],1.07*.99788)){baseCount++;continue;}
   if(hall&&close(width,16.5)&&mat===5&&source[i+5]<.07){glassCount++;continue;}
   data.set(source.subarray(i,i+28),written);
   if(hall&&mat===5&&close(width,67)&&close(source[i+5],10.54*.99788)){const extra=(hallPiers.head+.14-11.20)*source[i+5]/10.54;data[written+5]+=extra;data[written+13]+=extra/2;}
   if(hall&&mat===10&&close(width,.44)&&close(source[i+5],11.24*.99788)){
    const x=((source[i+12]-origin[0])*ux+(source[i+14]-origin[1])*uz)/(ux*ux+uz*uz),axis=Math.round(x/8)*8,shift=Math.sign(x-axis)*(hallPiers.offset-.42);
    if(!close(Math.abs(x-axis),.42))throw Error('Review the axes of the paired Hall piers');
    const depth=hallPiers.front-hallPiers.back,dz=(hallPiers.front-depth/2-30.10)/.70;
    for(let k=0;k<3;k++){data[written+12+k]+=source[i+k]*shift/.44+source[i+8+k]*dz;data[written+k]*=hallPiers.width/.44;data[written+8+k]*=depth/.70;}
    data[written+20]=62;data.set(M.color('#d1c6ba'),written+16);piers++;
   }
   if(hall&&close(width,70)&&mat===14&&close(source[i+5],3.1*.99788)){const sy=source[i+5]/3.1,top=source[i+13]+(.06*sy);data[written+5]=(12.26-hallPiers.head)*sy;data[written+13]=top-data[written+5]/2;beamCount++;}
   written+=28;
  }
  if(baseCount!==1||glassCount!==1||beamCount!==1||piers!==16)throw Error('Review the Centennial Hall entry solids');
  const fit=data.subarray(0,written);return {data:fit,geometry,count:written/28,spatial:Y.Visibility.prepare(fit,geometry)};
 }
 function fitWestWing(key,source,geometry,profile){
  const h=Y.StudentCenterSouth46.heights,data=new Float32Array(source),roof=/^studentcenter46-west-(?:hip|tile-lines|ridge-|soffit|ceiling)/.test(key);
  const base=key.includes('-above-atrium-')?h.glass:key.includes('-upper-masonry-')?h.wingEave:h.entrance;
  const scale=roof?(profile.westRidge-profile.westEave)/(h.westRidge-h.westEave):(profile.westEave-base)/(h.westEave-base);
  const from=roof?h.westEave:base,to=roof?profile.westEave:base;
  for(let i=0;i<data.length;i+=28){if(!roof&&data[i+13]<base)continue;for(const k of [1,5,9])data[i+k]*=scale;data[i+13]=to+(data[i+13]-from)*scale;}
  return {data,geometry,count:data.length/28,spatial:Y.Visibility.prepare(data,geometry)};
 }
 function emit(engine,hallFrame){emitStudent(engine);emitHall(engine,hallFrame||engine.buckets?.get(hallKey)?.instances);}
 Y.CentralLandmarks={emit,fitHall,fitMainBridge,fitSunEntrance,fitTabletWing,tabletWingKeys,fitWestWing,hallKey,towerSlots,get plaque(){return Y.NewSunTablet;}};
}
})(YY);
