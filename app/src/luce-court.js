/* Luce Pavilion. The octagonal roof and west entrance share the frame of
   the aerial views. The paving, masonry, vent, gate and bamboo follow the
   venue photograph. Their detailed profiles are fitted dimensions. */
(function(Y){'use strict';
const M=Y.M,G=Y.Geo,id=144,centre=[-40.69545,-155.09135],soil=4.65;
const paved=soil+.075,deck=5.84,stepCount=7,landing=5.06,foot=7.13,gate=7.67;
const at=(u,y,v)=>[centre[0]-u,y,centre[1]+v];
const plinthKeys=new Map([
 ['v30-clipped-144-luce-#b0afa4|10|0','wall'],
 ['v30-clipped-144-luce-#c2c1b6|10|0','coping'],
 ['v30-clipped-144-luce-#bebbad|10|0','deck']
]);
const yaw=137*Math.PI/180,c=Math.cos(yaw),s=Math.sin(yaw);
function fitFrame(key,rows,i){
 if(plinthKeys.has(key)||key==='v30-footprint-base-144'||!(key.startsWith('v30-')||key==='luce144-stone-finial'))return false;
 // Source clipped roof meshes have a world-space identity instance. Apply
 // exactly the same affine map to them and to the local timber instances.
 for(const k of [0,4,8,12]){
  const pos=k===12,ox=pos?centre[0]:0,oz=pos?centre[1]:0,oy=pos?soil:0;
  const x=rows[i+k]-ox,z=rows[i+k+2]-oz;
  rows[i+k]=ox+1.22*(c*x-s*z);rows[i+k+2]=oz+1.22*(s*x+c*z);
  rows[i+k+1]=oy+.84*(rows[i+k+1]-oy);
 }
 return true;
}
function quad(g,a,b,c,d,normal){
 if(M.dot(M.cross(M.sub(b,a),M.sub(c,a)),normal)<0)g.quad(d,c,b,a);
 else g.quad(a,b,c,d);
}
function strip(g,points,w,d=w){
 for(let i=1;i<points.length;i++){
  const a=points[i-1],b=points[i],axis=M.norm(M.sub(b,a));
  const ref=Math.abs(axis[0])<.9?[1,0,0]:[0,0,1];
  const u=M.mul(M.norm(M.sub(ref,M.mul(axis,M.dot(ref,axis)))),d/2),v=M.mul(M.norm(M.cross(axis,u)),w/2);
  const offsets=[M.sub(M.mul(u,-1),v),M.sub(u,v),M.add(u,v),M.sub(v,u)];
  const lo=offsets.map(o=>M.add(a,o)),hi=offsets.map(o=>M.add(b,o));
  for(let j=0;j<4;j++){const k=(j+1)%4;g.quad(lo[j],lo[k],hi[k],hi[j]);}
  g.quad(...lo.reverse());g.quad(...hi);
 }
}
function stoneCourse(g,a,b,lo,hi,seed){
 const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),nx=dz/length,nz=-dx/length;
 const outward=(a[0]+b[0]-2*centre[0])*nx+(a[1]+b[1]-2*centre[1])*nz>0?1:-1;
 const pt=(t,y,d)=>[a[0]+t*dx/length+outward*nx*d,y,a[1]+t*dz/length+outward*nz*d];
 const n=[outward*nx,0,outward*nz],rows=3,rng=M.rng(seed);
 for(let j=0;j<rows;j++){
  let t=0;const y=lo+(j+.5)*(hi-lo)/rows;
  while(t<length-.06){
   const width=Math.min(length-t,.29+.38*rng()),h=(hi-lo)/rows;
   const shape=[[-.49,.21],[-.34,-.45],[.18,-.47],[.49,-.12],[.39,.39],[-.14,.47]];
   const rim=shape.map(([u,v])=>pt(t+width*(.5+u+(rng()-.5)*.06),y+h*(v+(rng()-.5)*.11),.011+.010*rng()));
   const middle=pt(t+width*(.4+.20*rng()),y+h*(rng()-.5)*.15,.032);
   for(let k=0;k<rim.length;k++){
    const a=rim[k],b=rim[(k+1)%rim.length];
    if(M.dot(M.cross(M.sub(a,middle),M.sub(b,middle)),n)>0)g.tri(middle,a,b);else g.tri(middle,b,a);
   }
   t+=width;
  }
 }
}
let baseMeshes;
function base(){
 if(baseMeshes)return baseMeshes;
 const g={footprint:new G.Geometry(),wall:new G.Geometry(),coping:new G.Geometry(),deck:new G.Geometry(),rubble:new G.Geometry()};
 const r=4.87/Math.cos(Math.PI/8),edge=[];
 for(let i=0;i<8;i++){const a=(i+.5)*Math.PI/4;edge.push([centre[0]+r*Math.cos(a),centre[1]+r*Math.sin(a)]);}
 for(let i=0;i<8;i++){
  const a=edge[i],b=edge[(i+1)%8],pt=(p,y,k=1)=>[centre[0]+(p[0]-centre[0])*k,y,centre[1]+(p[1]-centre[1])*k];
  const n=[a[0]+b[0]-2*centre[0],0,a[1]+b[1]-2*centre[1]];
  quad(g.wall,pt(a,soil-.30),pt(b,soil-.30),pt(b,deck-.14),pt(a,deck-.14),n);
  quad(g.coping,pt(a,deck-.15,1.012),pt(b,deck-.15,1.012),pt(b,deck,1.012),pt(a,deck,1.012),n);
  g.deck.tri(at(0,deck,0),pt(b,deck,1.012),pt(a,deck,1.012));
  g.footprint.tri(at(0,soil+.018,0),pt(b,soil+.018,1.003),pt(a,soil+.018,1.003));
  stoneCourse(g.rubble,a,b,soil-.04,deck-.14,144+i);
 }
 return baseMeshes=g;
}
function fitWindows(key,rows){
 if(key!=='v30-cyl8_1')return;
 // Each source bay supplies 28 clipped muntins with their endpoints on its
 // glazing plane. Reuse those instances and recover the exact plane of each
 // bay before registering the pavilion with the aerial view.
 const group=[];
 for(let i=0;i<rows.length;i+=28){
  if(rows[i+21]!==id||rows[i+20]!==20||Math.abs(rows[i+23]-.86)>.001)continue;
  group.push(i);
  if(group.length!==28)continue;
  const j=group[0],len=Math.hypot(rows[j+4],rows[j+6]);
  const tx=rows[j+4]/len,tz=rows[j+6]/len,nx=tz,nz=-tx;
  const plane=nx*rows[j+12]+nz*rows[j+14];
  let left=Infinity,right=-Infinity,bottom=Infinity,top=-Infinity;
  for(const k of group)for(const t of [0,1]){
   const u=tx*(rows[k+12]+t*rows[k+4])+tz*(rows[k+14]+t*rows[k+6]),y=rows[k+13]+t*rows[k+5];
   left=Math.min(left,u);right=Math.max(right,u);bottom=Math.min(bottom,y);top=Math.max(top,y);
  }
  const point=(u,h)=>[nx*plane+tx*(left+(right-left)*u),bottom+(top-bottom)*h,nz*plane+tz*(left+(right-left)*u)];
  let index=0;
  function bar(u,v,x,y,r){
   const k=group[index++],a=point(u,v),b=point(x,y),dir=M.sub(b,a);
   const n=[nx,0,nz],side=M.norm(M.cross(n,dir));
   rows.set([...M.mul(n,r),0,...dir,0,...M.mul(side,r),0,...a,1],k);
   rows.set(M.color('#4e695a'),k+16);
  }
  for(const u of [.25,.5,.75])bar(u,0,u,1,.021);
  for(const h of [.16,.76,.95])bar(0,h,1,h,.020);
  for(let k=0;k<4;k++){
   const mid=(k+.5)/4;
   for(const sign of [-1,1]){
    const stile=mid+sign*.093,header=mid+sign*.054;
    bar(stile,.16,stile,.76,.011);bar(header,.79,header,.92,.013);
   }
   bar(mid-.091,.67,mid+.091,.67,.012);
  }
  for(const h of [.22,.86])bar(0,h,1,h,.010);
  group.length=0;
 }
 if(group.length)throw Error('Incomplete Luce Pavilion window bay');
}
function fit(key,rows){
 const part=key==='v30-footprint-base-144'?'footprint':plinthKeys.get(key);
 if(!part)return null;
 if(rows.length!==28||rows[21]!==id)throw Error('Review Luce Pavilion plinth registration');
 const geometry={v:new Float32Array(base()[part].v)},data=new Float32Array(rows);
 data.set(M.identity());data.set(M.color({wall:'#9b907e',coping:'#bebcb1',deck:'#aeaba2',footprint:'#918674'}[part]),16);
 return {geometry,data,count:1,spatial:Y.Visibility.prepare(data,geometry)};
}
function entranceFrame(g,glass,bars){
 const u=3.48,pt=(v,y,d=0)=>at(u+d,y,v);
 for(const v of [-1.25,1.25,-.82,.82])strip(g,[pt(v,deck),pt(v,8.96)],.074,.080);
 for(const y of [8.64,8.97])strip(g,[pt(-1.29,y),pt(1.29,y)],.120,.105);
 for(const side of [-1,1]){
  const a=side*.86,b=side*1.21;
  quad(glass,pt(a,deck+.65,-.024),pt(b,deck+.65,-.024),pt(b,8.62,-.024),pt(a,8.62,-.024),[-1,0,0]);
  for(const v of [a,b,(a+b)/2])strip(bars,[pt(v,deck+.66),pt(v,8.64)],.036,.044);
  for(const y of [deck+.66,7.49,8.29,8.55])strip(bars,[pt(a,y),pt(b,y)],.034,.043);
 }
}
function stairs(g){
 const half=1.33,edge=.27,run=(foot-landing)/stepCount,rise=(deck-paved)/stepCount;
 function tread(a,b,y){
  quad(g,at(a,y,-half),at(b,y,-half),at(b,y,half),at(a,y,half),[0,1,0]);
 }
 tread(4.73,landing,deck);
 for(let i=0;i<stepCount;i++){
  const outer=foot-run*i,inner=outer-run,top=paved+rise*(i+1);
  tread(inner,outer,top);
  quad(g,at(outer,top-rise,-half),at(outer,top-rise,half),at(outer,top,half),at(outer,top,-half),[-1,0,0]);
 }
 for(const side of [-1,1]){
  const v=side*half,outer=v+side*edge,n=[0,0,side];
  const a=landing-.18,b=foot+.09,hi=deck+.062,lo=paved+.045;
  quad(g,at(a,hi,outer),at(b,lo,outer),at(b,lo,v),at(a,hi,v),[0,1,0]);
  for(const [z,sign] of [[v,-1],[outer,1]])
   quad(g,at(a,soil-.05,z),at(b,soil-.05,z),at(b,lo,z),at(a,hi,z),M.mul(n,sign));
 }
}
function gardenGate(g,iron,bamboo){
 const stick=(v0,h0,v1,h1,w,d=w,u=gate)=>strip(g,[at(u,paved+h0,v0),at(u,paved+h1,v1)],w,d);
 for(const v of [-1.68,-.98,.98,1.68])stick(v,-.04,v,1.27,.117,.14);
 const crown=v=>1.27-.24*Math.pow(Math.abs(v)/.94,1.7);
 for(const [lo,hi,moving] of [[-1.62,-1.04,false],[-.92,-.016,true],[.016,.92,true],[1.04,1.62,false]]){
  const top=v=>moving?crown(v):1.13;
  for(const h of [.12,.58])stick(lo,h,hi,h,.066,.078);
  const count=moving?7:4;
  for(let k=0;k<=count;k++){
   const v=lo+(hi-lo)*k/count;
   stick(v,.595,v,top(v),k===0||k===count?.060:.038,.050);
   if(k){const prev=lo+(hi-lo)*(k-1)/count;stick(prev,top(prev),v,top(v),.07,.080);}
  }
  // Clip both diagonal families to the lower rectangular frame.
  for(const dir of [-1,1])for(let t=lo-.46;t<hi;t+=.20){
   const a=Math.max(lo,t),b=Math.min(hi,t+.46);if(b-a<=.01)continue;
   const h=v=>dir>0?.13+v-t:.59-v+t;
   stick(a,h(a),b,h(b),.033,.032,gate+dir*.018);
  }
 }
 for(const x of [-1,1])for(const h of [.24,.94])
  strip(iron,[at(gate+.073,paved+h,x*.98),at(gate+.074,paved+h,x*.84)],.032,.018);
 for(const side of [-1,1]){
  const length=side<0?6.0:3.9;
  const point=(v,y,u=0)=>at(gate+u,paved+y,side*(1.73+v));
  strip(bamboo,[point(0,.39),point(length,.39)],.043);
  for(let v=.12;v<length-.31;v+=.35){
   strip(bamboo,[point(v,0),point(v+.24,.54)],.026);
   strip(bamboo,[point(v+.24,0,.012),point(v,.54,.012)],.027);
  }
 }
}
function basementVent(g,slats){
 const u=4.95,v=-1.76,frame=(y,z)=>at(u,y,v+z);
 quad(g,frame(paved+.11,-.26),frame(paved+.11,.26),frame(paved+.68,.26),frame(paved+.68,-.26),[-1,0,0]);
 for(let i=0;i<8;i++){
  const y=paved+.15+i*.066;
  for(const [l,r] of [[-.22,-.018],[.018,.22]])quad(slats,at(u+.026,y,v+l),at(u+.026,y,v+r),at(u+.004,y+.041,v+r),at(u+.004,y+.041,v+l),[-1,0,0]);
 }
}
function paving(engine){
 // A flagstone lane joins the existing island path at the southwest bend.
 // Tile boundaries share points before the narrow mortar reveal is inset.
 const layers=[new G.Geometry(),new G.Geometry(),new G.Geometry(),new G.Geometry()];
 const rand=M.rng(736144),rows=[],count=5;
 const lane=[[-12,17.4,20.2],[-8.9,10.8,15.2],[-4.4,7.58,12.0],[3.1,7.55,10.65],[5.9,7.9,10.55],[6.4,7.75,10.35],[8.60,4.45,7.15]];
 for(let j=1;j<lane.length;j++){
  const a=lane[j-1],b=lane[j],n=Math.ceil((b[0]-a[0])/.76);
  for(let k=j===1?0:1;k<=n;k++){
   const [v,left,right]=M.lerp(a,b,k/n),row=[];
   for(let i=0;i<=count;i++){
    const inset=i!==0&&i!==count,randomZ=inset&&k!==0&&k!==n?(rand()-.5)*.31:0;
    row.push([left+(right-left)*i/count+(inset?(rand()-.5)*.36:0),v+randomZ]);
   }
   rows.push(row);
  }
 }
 function xyz(p,margin){
  const [x,,z]=at(p[0],0,p[1]);
  return [x,Y.Landscape42.elevation(x,z)+margin,z];
 }
 for(let j=1;j<rows.length;j++)for(let i=1;i<=count;i++){
  const poly=[rows[j-1][i-1],rows[j-1][i],rows[j][i],rows[j][i-1]];
  quad(layers[0],...poly.map(q=>xyz(q,.066)),[0,1,0]);
  const pieces=rand()<.34?[[poly[0],poly[1],poly[2]],[poly[0],poly[2],poly[3]]]:[poly];
  for(const piece of pieces){
   const center=piece.reduce((s,q)=>[s[0]+q[0]/piece.length,s[1]+q[1]/piece.length],[0,0]);
   const ring=piece.map(q=>xyz(M.lerp(q,center,.026),.078)),layer=layers[1+Math.floor(rand()*3)];
   for(let k=2;k<ring.length;k++){
    const [a,b,c]=[ring[0],ring[k-1],ring[k]];
    if(M.cross(M.sub(b,a),M.sub(c,a))[1]>0)layer.tri(a,b,c);else layer.tri(a,c,b);
   }
  }
 }
 layers.forEach((g,i)=>engine.add('site-walk-luce-flags-'+i,g,M.identity(),['#858375','#b6b3a7','#a7a89e','#b0afa2'][i],[24,id,0,0]));
}
function emit(engine){
 const add=(key,g,colour,material)=>engine.add('luce-court-'+key,g,M.identity(),colour,[material,id,0,0]);
 const step=new G.Geometry(),gateWood=new G.Geometry(),hardware=new G.Geometry(),bamboo=new G.Geometry(),vent=new G.Geometry(),slats=new G.Geometry();
 const jambs=new G.Geometry(),sidelights=new G.Geometry(),sashes=new G.Geometry();
 stairs(step);gardenGate(gateWood,hardware,bamboo);basementVent(vent,slats);entranceFrame(jambs,sidelights,sashes);
 add('door-frame',jambs,'#754438',20);add('side-glass',sidelights,'#929d92',5);add('side-sashes',sashes,'#4c6656',20);
 add('rubble',base().rubble,'#a2947c',10);add('steps',step,'#b9b8ae',24);
 add('gate',gateWood,'#64574c',20);add('hinges',hardware,'#535751',29);
 add('bamboo',bamboo,'#a29971',20);add('vent',vent,'#525d54',29);add('louvers',slats,'#879085',29);
 paving(engine);
}
function approach(aspect=1.5){
 // Align a narrow viewport with the gate and set the walker back far enough
 // to see both outer posts. The wider approach also shows the north stair cheek.
 const narrow=M.clamp((1.1-aspect)/.58,0,1);
 const p=at(12.3+4*narrow,0,-2.55+2.35*narrow),q=at(3.55+1.9*narrow,0,.15*(1-narrow));
 return {p:[p[0],p[2]],yaw:Math.atan2(q[0]-p[0],p[2]-q[2]),pitch:.13-.01*narrow};
}
Y.LuceCourt={id,plinthKeys,fitWindows,fit,fitFrame,emit,approach};
})(YY);
