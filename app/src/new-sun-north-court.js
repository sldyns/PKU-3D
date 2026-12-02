/* North of the east entrance bridge, the broad stair descends west from
 * Wusi Road. The film follows the landing round the end of the guard, then
 * looks back up the narrower flight from below. Dimensions are fitted. */
(function(Y){'use strict';
const M=Y.M,G=Y.Geo,model=Y.StudentCenterSouth46;if(!model)return;
const mid=28.713,top=.22,landing=-2.65,lower=-5.47;
const upper={start:61.12,outer:61.98,tread:.35,steps:18,v0:10.18,v1:22.27};
upper.end=upper.start-upper.tread*upper.steps;
const acrossBridge=v=>2*mid-v;
const southUpper={...upper,v0:acrossBridge(upper.v1),v1:acrossBridge(upper.v0)};
const well={u0:43.15,u1:51.90,v0:10.67,v1:21.98};
const inner={u0:49.78,u1:51.90,start:well.v0,tread:.31,steps:18};
inner.end=inner.start+inner.steps*inner.tread;
const garden={edge:inner.u0-.12,floor:lower-.45,step:.30,start:inner.end+.18,end:inner.end+2.22};
// The photographic return looks east, with the boards on its right. The
// bookstore is above the photographer's plaque, toward the foot of the stair.
const bridgeParapet=top+1.69;
const sign={east:60.96,top:bridgeParapet-.13,pitch:.00413,face:upper.v1-.040};
const drainU=upper.end-.25,channel=.144,branchV=11.49;
const drains=[[drainU-channel/2,drainU+channel/2,9.10,upper.v1],
 [well.u1+.07,drainU-channel/2,branchV-channel/2,branchV+channel/2]];
const pavingCuts=[[well.u0,well.u1,well.v0,well.v1],...drains].map(([a,b,c,d])=>[a,b,c-mid,d-mid]);
const o=model.world([0,0]),ex=model.world([1,0]),rotation=Math.atan2(o[1]-ex[1],ex[0]-o[0]);
const frame=M.transform([o[0],0,o[1]],[1,1,1],rotation),cube=G.box().v;
const sourceKeys=new Set(['studentcenter195-side-stairs-north-box','studentcenter195-side-stairs-north-cyl8_1','studentcenter195-side-stairs-south-box','studentcenter195-side-stairs-south-cyl8_1','studentcenter195-side-stairs-street-guard-box']);
const stone='#bcbab4',steel='#747d7d';
let meshes;
function geometry(){
 if(meshes)return meshes;
 const names=['treads','tread-joints','rails','risers','walls','coping','floor','drain-metal','drain-bed','columns','joints','sign-enamel','well-surface','well-lining','well-planter','well-foliage'];
 const g=Object.fromEntries(names.map(n=>[n,new G.Geometry()]));
 const treadBeds=[],guideFaces=[];
 function box(part,u,U,y,Yh,v,V){
  if(U<=u||Yh<=y||V<=v)return;
  for(let i=0;i<cube.length;i+=8)part.v.push(u+(cube[i]+.5)*(U-u),y+(cube[i+1]+.5)*(Yh-y),v+(cube[i+2]+.5)*(V-v),...cube.slice(i+3,i+8));
 }
 function rail(a,b,width,depth=width){
  const dir=M.norm(M.sub(b,a)),x=M.mul(M.norm(M.cross(dir,Math.abs(dir[1])>.95?[1,0,0]:[0,1,0])),width*.5),z=M.mul(M.norm(M.cross(dir,x)),depth*.5);
  const rim=p=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>M.add(p,M.add(M.mul(x,i),M.mul(z,j))));
  const l=rim(a),r=rim(b);
  g.rails.quad(...l.slice().reverse());g.rails.quad(...r);
  for(let i=0;i<4;i++){const j=(i+1)%4;g.rails.quad(l[i],l[j],r[j],r[i]);}
 }
 // A tread and its riser use the same profile in both flights. The front of
 // the wearing course stays on the step boundary, with a recessed riser below.
 function flight(at,startY,endY,length,count,width){
  const rise=(startY-endY)/count;
  for(let i=0;i<count;i++){
   const a=i*length,b=(i+1)*length,h=startY-i*rise,next=h-rise;
   const q=(atD,y,side)=>at(atD,y,side*width*.5);
   // The stone nosing bevel ends 4 mm below its wearing surface. A full-width
   // support at that level joins the staggered stones on this tread. Adjacent
   // beds share the same plan endpoints when packed to world float32.
   const support=h-.004;
   treadBeds.push([q(a,support,-1),q(b,support,-1),q(b,support,1),q(a,support,1)]);
   // The grout and every stone on a tread share this wearing profile.
   // A route overlay can span the full tread without repeating each joint.
   for(const [d1,y1,d2,y2] of [[a,h,b-.004,h],[b-.004,h,b,support]]){
    guideFaces.push([q(d1,y1,-1),q(d2,y2,-1),q(d2,y2,1),q(d1,y1,1)]);
   }
   const cells=Math.max(2,Math.round(width/1.2)),pitch=width/cells;
   const edges=[0];for(let x=(i%2?.5:1)*pitch;x<width-.001;x+=pitch)edges.push(x);edges.push(width);
   function stone(left,right,joint,slab){
    function face(d1,y1,d2,y2,part){
     const p=at(d1,y1,left),q=at(d2,y2,left),r=at(d2,y2,right),s=at(d1,y1,right);
     if(joint){part.quad(p,q,r,s);return;}
     // This chart gives both faces of a stone a common edge coordinate.
     // Fractions across the physical width retain the scale of runoff marks.
     const tex=(d,y,x)=>[slab*2+x-left,y1===y2?4+b-d:6+(h-y)/rise];
     const A=tex(d1,y1,left),B=tex(d2,y2,left),C=tex(d2,y2,right),D=tex(d1,y1,right);
     part.tri(p,q,r,[A,B,C]);part.tri(p,r,s,[A,C,D]);
    }
    const cap=joint?g['tread-joints']:g.treads,riser=joint?g['tread-joints']:g.risers;
    face(a,h,b-.004,h,cap);face(b-.004,h,b,h-.004,cap);
    face(b,h-.004,b,h-.031,cap);face(b,h-.031,b-.012,h-.034,cap);
    face(b-.012,h-.034,b-.012,next,riser);face(b-.012,next,b,next,riser);
   }
   for(let j=1;j<edges.length;j++){
    const left=edges[j-1]-width*.5,right=edges[j]-width*.5;
    if(j>1)stone(left-.003,left+.003,true);
    stone(left+(j>1?.003:0),right-(j<edges.length-1?.003:0),false,(startY===top?0:320)+i*16+j);
   }
   for(const sign of [-1,1]){
    const edge=[q(a,endY,sign),q(b,endY,sign),q(b,h-.004,sign),q(a,h,sign)];
    if(sign>0)edge.reverse();g.risers.quad(...edge);
   }
  }
 }
 const northMid=(upper.v0+upper.v1)*.5,lowerMid=(inner.u0+inner.u1)*.5;
 // Across vectors chosen so distance along the flight crossed with width
 // gives an upward normal for the horizontal wearing surfaces.
 flight((d,y,x)=>[upper.start-d,y,northMid+x],top,landing,upper.tread,upper.steps,upper.v1-upper.v0);
 box(g.treads,upper.start,upper.outer,top-.13,top,upper.v0,upper.v1);
 box(g.walls,upper.end-.15,upper.start,landing,bridgeParapet,upper.v1,upper.v1+.16);
 box(g.walls,upper.end,upper.start,landing,top+.18,upper.v0-.16,upper.v0);
 box(g.walls,upper.start-2.24,upper.start,top+.18,top+1.89,upper.v0-.16,upper.v0);
 // Slabs continue behind the signs. The joints in the pale lining meet
 // the cap and follow the flight down to the platform.
 const flank=upper.v1-.012,head=bridgeParapet;
 for(let u=upper.end;u<upper.start-.001;u+=.91){
  const end=Math.min(u+.91,upper.start);
  const foot=top-(upper.start-u)*(top-landing)/(upper.start-upper.end)-.16;
  for(let y=head;y>foot;y-=.63){
   const bottom=Math.max(foot,y-.63)+.003;
   g.columns.quad([end-.003,y-.003,flank],[end-.003,bottom,flank],
    [u+.003,bottom,flank],[u+.003,y-.003,flank]);
  }
 }
 // The silver handrails follow both grades. The rail beside the central
 // bridge is fixed to its stone wall with short returns.
 const broadHeight=d=>top-d*(top-landing)/(upper.start-upper.end);
 for(const [v,side] of [[upper.v0+.12,-1],[upper.v1-.12,1]]){
  rail([upper.start+.15,top+.89,v],[upper.start,top+.89,v],.055);
  rail([upper.start,broadHeight(0)+.89,v],[upper.end,landing+.89,v],.055);
  rail([upper.end,landing+.89,v],[upper.end-.15,landing+.89,v],.055);
  for(let i=0;i<=6;i++){
   const d=(upper.start-upper.end)*i/6,u=upper.start-d,y=broadHeight(d)+.87;
   rail([u,y,v],[u,y-.045,v+side*.16],.029);
  }
 }
 // Only the upper descent repeats across the entrance bridge. Reflect its
 // finished faces before adding the north-only well, shop boards and return.
 // Reverse each triangle's winding and normal so both wings face outward.
 const south={};
 for(const name of ['treads','tread-joints','risers','rails','walls','columns']){
  const src=g[name].v,dst=new G.Geometry();
  for(let i=0;i<src.length;i+=24)for(const j of [i,i+16,i+8]){
   dst.v.push(src[j],src[j+1],acrossBridge(src[j+2]),src[j+3],src[j+4],-src[j+5],src[j+6],src[j+7]);
  }
  south[name]=dst;
 }
 const reflectedFaces=quads=>quads.map(quad=>quad.map(([u,y,v])=>[u,y,acrossBridge(v)]).reverse());
 south.treadBeds=reflectedFaces(treadBeds);
 south.guideFaces=reflectedFaces(guideFaces);
 flight((d,y,x)=>[lowerMid+x,y,inner.start+d],landing,lower,inner.tread,inner.steps,inner.u1-inner.u0);
 // The return corridor stays level with the last main tread. Its short side
 // stair opens onto the green floor between the light-well columns.
 box(g.floor,garden.edge,well.u1,garden.floor-.05,lower,well.v0,well.v1);
 box(g['well-surface'],well.u0,garden.edge,garden.floor-.13,garden.floor,well.v0,well.v1);
 for(let i=1;i<3;i++){
  box(g.floor,garden.edge-i*garden.step,garden.edge-(i-1)*garden.step,garden.floor,lower-i*.15,garden.start,garden.end);
 }
 // The short guard at the end of the flower box slopes down with these steps.
 const toe=garden.edge-3*garden.step;
 for(const u of [toe,garden.edge+.20]){
  const foot=u===toe?garden.floor:lower;
  rail([u,foot,garden.start],[u,foot+.89,garden.start],.037);
 }
 for(const h of [.29,.49,.69,.89])rail([toe,garden.floor+h,garden.start],[garden.edge+.20,lower+h,garden.start],.032);
 const pot={u:garden.edge-.94,U:garden.edge-.38,v:inner.end-3.14,V:garden.start-.20};
 const rim=.047,base=garden.floor,lip=base+.48;
 box(g['well-planter'],pot.u,pot.u+rim,base,lip,pot.v,pot.V);
 box(g['well-planter'],pot.U-rim,pot.U,base,lip,pot.v,pot.V);
 box(g['well-planter'],pot.u+rim,pot.U-rim,base,lip,pot.v,pot.v+rim);
 box(g['well-planter'],pot.u+rim,pot.U-rim,base,lip,pot.V-rim,pot.V);
 box(g['well-planter'],pot.u+rim,pot.U-rim,lip-.10,lip-.08,pot.v+rim,pot.V-rim);
 // Paired folded blades leave gaps between the plants seen through the rail.
 const rand=M.rng(195304),leaves=g['well-foliage'];
 for(let i=0;i<9;i++){
  const x=(pot.u+pot.U)*.5+(rand()-.5)*.30,z=pot.v+.23+i*(pot.V-pot.v-.46)/8,h=.36+.24*rand();
  const stem=[[x-.009,lip-.08,z-.009],[x+.009,lip-.08,z-.009],[x+.009,lip-.08,z+.009],[x-.009,lip-.08,z+.009]];
  for(let j=0;j<4;j++)leaves.tri(stem[j],stem[(j+1)%4],[x,lip+h*.72,z]);
  for(let j=0;j<17;j++){
   const angle=j*2.39996+rand()*.82,dx=Math.cos(angle),dz=Math.sin(angle),reach=.19+.24*rand(),w=.037+.050*rand();
   const y=lip-.06+j*h/24,root=[x,y,z],ridge=[x+dx*reach*.52,y+.12,z+dz*reach*.52],tip=[x+dx*reach,y+.025+.12*rand(),z+dz*reach];
   const left=[ridge[0]-dz*w,ridge[1]-.018,ridge[2]+dx*w],right=[ridge[0]+dz*w,ridge[1]-.018,ridge[2]-dx*w];
   for(const tri of [[root,left,ridge],[ridge,left,tip],[root,ridge,right],[ridge,tip,right]]){
    leaves.tri(...tri);leaves.tri(tri[2],tri[1],tri[0]);
   }
  }
 }
 // The two photographs show a stone flank against the raised central bridge.
 // The public return passage enters beneath its edge at the foot of the stair.
 box(g.floor,inner.u0-.10,well.u1,lower-.15,lower,well.v1,well.v1+1.10);
 const lining=g['well-lining'];
 box(lining,well.u0,inner.u0-.10,garden.floor,landing,well.v1,well.v1+.17);
 box(lining,inner.u0-.25,inner.u0-.10,lower,landing,well.v1,well.v1+1.10);
 box(lining,well.u1,well.u1+.15,lower,landing,well.v0,well.v1+1.10);
 box(lining,inner.u0-.10,well.u1+.15,lower,landing,well.v1+1.10,well.v1+1.23);
 box(lining,well.u0-.16,well.u0,garden.floor,landing,well.v0,well.v1);
 box(lining,well.u0,inner.u0,garden.floor,landing,well.v0-.17,well.v0);
 for(const [x,y] of [[0,0],[488,0],[488,140]]){
  box(g['sign-enamel'],sign.east-(x+480)*sign.pitch,sign.east-x*sign.pitch,
   sign.top-(y+134)*sign.pitch,sign.top-y*sign.pitch,sign.face,flank+.002);
 }
 function guard(u,U,v,V){
  const a=[u,landing+.31,v],b=[U,landing+.31,V],distance=Math.hypot(U-u,V-v),n=Math.ceil(distance/1.58);
  box(g.coping,Math.min(u,U)-.085,Math.max(u,U)+.085,landing,landing+.32,Math.min(v,V)-.085,Math.max(v,V)+.085);
  for(let i=0;i<=n;i++){
   const t=i/n,x=a[0]+t*(b[0]-a[0]),z=a[2]+t*(b[2]-a[2]);rail([x,landing+.32,z],[x,landing+1.08,z],.052);
  }
  for(const y of [.59,.80,1.08])rail([u,landing+y,v],[U,landing+y,V],.048);
 }
 guard(well.u1+.09,well.u1+.09,well.v0+.12,well.v1-.06);
 guard(well.u0+.06,inner.u0-.14,well.v0-.08,well.v0-.08);
 for(const h of [.55,.80,1.02])rail([inner.u0+.075,landing+h,inner.start],[inner.u0+.075,lower+h,inner.end],.043);
 for(let i=0;i<=6;i++){
  const t=i/6,z=inner.start+(inner.end-inner.start)*t,y=landing+(lower-landing)*t;
  rail([inner.u0+.075,y+.025,z],[inner.u0+.075,y+1.02,z],.05);
 }
 rail([inner.u1-.10,landing+.9,inner.start],[inner.u1-.10,lower+.9,inner.end],.05);
 // The four white piers continue down past the gallery to the light well.
 for(const v of [11.36,14.57,17.78,20.99]){
  const c=43.61,w=.76,h=.72;
  box(g.joints,c-w/2+.01,c+w/2-.01,garden.floor,1.20,v-h/2+.01,v+h/2-.01);
  box(g.columns,c-w/2,c+w/2,garden.floor,lower-.0045,v-h/2,v+h/2);
  for(let j=0;j<11;j++){
   const y=lower+(1.20-lower)*j/11,Yh=lower+(1.20-lower)*(j+1)/11;
   box(g.columns,c-w/2,c+w/2,y+.0045,Yh-.0045,v-h/2,v+h/2);
  }
 }
 box(g.columns,43.23,43.99,.60,1.48,10.99,21.38);
 for(const [u,U,v,V] of drains){
  const alongV=V-v>U-u,L=alongV?V-v:U-u,width=alongV?U-u:V-v;
  const part=(mesh,d,D,s,S,y,Yh)=>alongV?box(mesh,u+s,u+S,y,Yh,v+d,v+D):box(mesh,u+d,u+D,y,Yh,v+s,v+S);
  part(g['drain-bed'],0,L,0,width,landing-.035,landing-.018);
  for(const [a,b] of [[0,.020],[width*.5-.007,width*.5+.007],[width-.020,width]])part(g['drain-metal'],0,L,a,b,landing-.012,landing);
  const slots=Math.round(L/.076);
  for(let i=0;i<slots;i++){
   const a=L*i/slots,b=a+.027;
   for(const [s,S] of [[.020,width*.5-.007],[width*.5+.007,width-.020]])part(g['drain-metal'],a,b,s,S,landing-.012,landing);
  }
 }
 for(const part of [g.walls,g.coping,south.walls]){
  for(let i=0;i<part.v.length;i+=8){
   const p=part.v,up=Math.abs(p[i+4])>.8;
   p[i+6]=(up||Math.abs(p[i+3])<.5?p[i]:p[i+2])*.60/.85;
   p[i+7]=(up?p[i+2]:p[i+1])*.60/.68;
  }
 }
 return meshes={...g,treadBeds,guideFaces,south};
}
function built(g,src,colour,mat){
 const geometry={v:new Float32Array(g.v)},data=new Float32Array(src.slice(0,28));
 data.set(frame);data.set(M.color(colour),16);data[19]=1;data.set([mat,195,0,0,0,0,1,1],20);
 return {geometry,data,count:1,spatial:Y.Visibility.prepare(data,geometry)};
}
function edgeRows(src){
 const rows=[];
 for(let i=0;i<src.length;i+=28){
  const a=src.slice(i,i+28),[u,v]=model.local([a[12],a[14]]);
  if(Math.abs(v-mid)>6.35){
   const length=Math.hypot(a[8],a[10]);
   const lo=v<mid?v-length*.5:Math.max(southUpper.v1,v-length*.5);
   const hi=v<mid?Math.min(upper.v0,v+length*.5):v+length*.5;
   if(hi<=lo+.0001)continue;
   const factor=(hi-lo)/length;a[8]*=factor;a[10]*=factor;
   const p=model.world([u,(lo+hi)*.5]);a[12]=p[0];a[14]=p[1];
  }
  rows.push(...a);
 }
 return new Float32Array(rows);
}
function fit(key,src,shape){
 if(key!=='studentcenter195-side-stairs-street-guard-box'){
  const wing=key.includes('-south-')?geometry().south:geometry();
  return key.endsWith('-box')?built(wing.treads,src,stone,24):built(wing.rails,src,steel,9);
 }
 const data=edgeRows(src);return {geometry:shape,data,count:data.length/28,spatial:Y.Visibility.prepare(data,shape)};
}
function emit(e){
 const g=geometry();
 for(const [name,color,mat] of [['risers','#bab7b0',24],['tread-joints','#898982',24],['walls','#b4b2a9',26],['coping','#b1afa6',26],['floor','#a4a49d',24],['drain-metal','#757a79',9],['drain-bed','#363b39',21],['columns','#c2c0b7',24],['joints','#96958e',21],['sign-enamel','#8b3033',38]]){
  e.add('new-sun-court-north-'+name,g[name],frame,color,[mat,195,0,0]);
  if(g.south[name])e.add('new-sun-court-south-'+name,g.south[name],frame,color,[mat,195,0,0]);
 }
 for(const [name,color,mat] of [['well-surface','#819071',24],['well-lining','#b8b9af',36],['well-planter','#664f40',24],['well-foliage','#5c7b47',38]])
  e.add('new-sun-court-north-'+name,g[name],frame,color,[mat,195,0,0]);
 const data=Y.NewSunEntranceSigns,ink=new G.Geometry();
 const point=i=>[sign.east-data.points[i*2]*sign.pitch,sign.top-data.points[i*2+1]*sign.pitch,sign.face-.002];
 for(let i=0;i<data.triangles.length;i+=3)ink.tri(point(data.triangles[i]),point(data.triangles[i+1]),point(data.triangles[i+2]));
 e.add('new-sun-court-north-sign-lettering',ink,frame,'#f5eee3',[38,195,0,0]);
}
function approach(court=false,south=false){
 const flight=south?southUpper:upper,v=(flight.v0+flight.v1)*.5,p=model.world(court?[upper.end-1.20,14.65]:[upper.start+.67,v]),q=model.world(court?[well.u0+1.1,17.3]:[upper.end-.65,v]);
 return {p,yaw:Math.atan2(q[0]-p[0],p[1]-q[1]),pitch:court?-.14:-.48};
}
// The filmed descent crosses the upper landing, rounds the end of the
// light-well guard and descends the narrower return to the lower gallery.
const stairWay='way/1119535555';
function passage(source,points){
 if(source!==stairWay||points.length!==2)return null;
 const reverse=model.local(points[0])[0]<model.local(points[1])[0];
 const street=points[reverse?1:0],v=model.local(street)[1];
 const landingU=upper.end-.85,turnV=well.v0-.85,lowerU=(inner.u0+inner.u1)/2;
 const line=[street,...[[landingU,v],[landingU,turnV],[lowerU,turnV],[lowerU,well.v1-.82]].map(model.world)];
 return reverse?line.reverse():line;
}
const mappedStair=Y.CAMPUS?.features?.find(f=>f.properties.id===stairWay);
if(mappedStair){
 const line=passage(stairWay,mappedStair.geometry.coordinates);
 if(line){
  mappedStair.properties.modelPlan={type:'LineString',coordinates:line};
  mappedStair.properties.modelPlanBounds=[0,1].map(k=>Math.min(...line.map(p=>p[k])))
   .concat([0,1].map(k=>Math.max(...line.map(p=>p[k]))));
 }
}
function wellApproach(){
 const p=model.world([inner.u1-.47,well.v1-.82]),q=model.world([garden.edge-1.32,inner.end-1.35]);
 return {p,yaw:Math.atan2(q[0]-p[0],p[1]-q[1]),pitch:-.19};
}
Y.NewSunNorthCourt={stairWay,passage,upper,southUpper,inner,well,garden,top,landing,lower,pavingCuts,sourceKeys,treadBeds:(south=false)=>(south?geometry().south:geometry()).treadBeds,guideFaces:(south=false)=>(south?geometry().south:geometry()).guideFaces,fit,edgeRows,emit,approach,wellApproach};
})(YY);
