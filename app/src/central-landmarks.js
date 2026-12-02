/* Street-level details of New Sun and the Centennial Hall. Measurements that
 * are absent from the photographs are proportional fits in the existing frames. */
// The photographed brick pier is just to the left of the inscription
// centre as seen from the street. Its exact position along the wing is fitted.
YY.NewSunTablet={
 u:61.22,v:58.61,north:{u:61.34,v:3.90,height:1.636},width:4.12,height:4.12*300/652,bottom:.82,
 bed:{back:-.12,front:1.08,half:3.76,top:.54},
 bedRing({u,v}){
  const {back,front,half}=this.bed;
  return [[back,-half],[back,half],[front,half],[front,-half],[back,-half]].map(([x,z])=>YY.StudentCenterSouth46.world([u+x,v+z]));
 },
 approach(north,aspect){
  const {u,v}=north?this.north:this,dist=Math.max(4.3,4.45/aspect);
  const world=YY.StudentCenterSouth46.world,p=world([u+.323+dist,v]),q=world([u+.323,v]);
  const eye=.158+1.68,centre=this.bottom+(north?this.north.height:this.height)/2;
  return {p,yaw:Math.atan2(q[0]-p[0],p[1]-q[1]),pitch:Math.atan2(centre-eye,dist)};
 }
};
YY.NewSunBridge={front:61.01,back:58.64,centre:28.713,width:12.5,going:.65,floor:.20,rise:.285,
 inner:{front:48.40,back:47.24,going:.58,rise:.255,floor:1.34,count:2},
 topAt(u){return this.floor+this.rise*(1+Math.min(3,Math.max(0,Math.floor((this.front-u)/this.going))));},
 inFlight(x,z){
  // One small apron within the New Sun excavation. Bound this test before
  // converting a moving walker's campus coordinates into the local frame.
  if(x<82||x>100||z<478||z>494)return false;
  const [u,v]=YY.StudentCenterSouth46.local([x,z]);
  return Math.abs(v-this.centre)<this.width/2-.27&&((u>=this.back-.24&&u<=this.front+.30)||
   (u>=this.inner.back-.24&&u<=this.inner.front+.30));
 }};
// The OSM polygon describes the mapped site. The squared stone sits on the
// Hall's paving axis; the January 2026 image also resolves its east edge.
(function registerSpring(Y){
 const {frame:hall,sourceFrame}=Y.Hall45Entry;
function world(x,z){
 const u=(x-sourceFrame.centre[0])*(hall.w-.15)/sourceFrame.w,v=(z-sourceFrame.centre[1])*(hall.d-.15)/sourceFrame.d;
 const c=Math.cos(hall.r),s=Math.sin(hall.r);
 return [hall.centre[0]+c*u+s*v,hall.centre[1]-s*u+c*v];
}
 const local=[-.5,83.4],centre=world(...local),p=world(local[0],96);
 const frame=Y.CAMPUS.frame,coordinates=[
  [116.3048196,39.9882868],[116.3048182,39.9883037],[116.3048491,39.9883263],[116.3049184,39.9883331],
  [116.3049478,39.9882970],[116.3049493,39.9882642],[116.3048948,39.9882342],[116.3048329,39.9882552]
 ].map(([lon,lat])=>[(lon-frame.origin[0])*frame.metresPerLongitudeDegree,(frame.origin[1]-lat)*frame.metresPerLatitudeDegree]);
 const xs=coordinates.map(v=>v[0]),zs=coordinates.map(v=>v[1]);
 const id='way/1157945333',feature={type:'Feature',geometry:{type:'Polygon',coordinates:[[...coordinates,coordinates[0]]]},
  properties:{id,pickId:1343,kind:'heritage',category:'园林',name:'校友泉',label:'校友泉',aliases:['百讲广场喷泉','百周年纪念讲堂喷泉'],
   tags:{amenity:'fountain',name:'百讲广场喷泉'},centre,bounds:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],
   height:.62,floors:0,displayRadius:7,frontAngle46:Y.Hall45Entry.frame.r,
   walkApproach:{p,yaw:Math.atan2(centre[0]-p[0],p[1]-centre[1]),pitch:-.10},
   url:'https://www.openstreetmap.org/way/1157945333',source:'北京大学校友泉落成记录、公开地图与广场照片',
   summary:'百讲广场南端的砚台形喷泉，1987 级校友捐建。',
   scopeNote:'蓄水时可见讲堂倒影。冬季照片中可见宽石沿、凹入的砚池和浅色出水口。泉体尺寸按地图与照片拟合。',
   references:[{title:'北京大学校友泉落成记录',url:'https://news.pku.edu.cn/xwzh/129-199288.htm'}],
   confidence:'mapped-site-and-photographic-fit'}};
 const existing=Y.CAMPUS.features.find(f=>f.properties.id===id);
 if(!existing){
  if(Y.CAMPUS.features.some(f=>f.properties.pickId===feature.properties.pickId))throw Error('Alumni Spring picking identifier is in use');
  Y.CAMPUS={...Y.CAMPUS,features:[...Y.CAMPUS.features,feature]};
 }
 Y.AlumniSpring={feature:existing||feature,world,local,width:6.28,depth:6.12,radius:1.77,depthRadius:1.42};
 // The mapped building envelope includes the open porch. Access ends at
 // the actual glazed doors or at the curtain behind the other bays.
 const porch=[[-32.65,25.79],[32.65,25.79],[32.65,30.10],[34.5,30.10],[34.5,34.10],
  [-34.5,34.10],[-34.5,30.10],[-32.65,30.10],[-32.65,25.79]].map(p=>world(...p));
 // The paved field is continuous through the contrasting stone inlays.
 // The same outer arris registers the finished floor and its route highlights.
 const front=34.08,westFront=-34.3+(-49+34.3)*(front-30.1)/(43.7-30.1),
  eastFront=34.3+(51.3-34.3)*(front-30.1)/(49.4-30.1);
 const plaza={height:.205,boundary:[[-49,43.7],[westFront,front],[eastFront,front],[51.3,49.4],
  [16.3,94.7],[7,101],[-5.8,101],[-16.7,95.2],[-48.5,53.7]]};
 // The southern corner of the west flowerbed occupies a mapped path node.
 // The angled east gallery's piers occupy the straight mapped line. Follow
 // the continuous flagstones on the plaza side of both photographed fixtures.
 const beds='way/1157945332',gallery='way/1160812166';
 const planterCorner=[76.291,419.688],innerStone=world(-8.75,86.75);
 const galleryEnds=[[82.047,368.868],[69.203,369.412]],
  galleryBends=[world(45.827,48.396),world(35.641,36.768)];
 const same=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1])<.001;
 function passage(source,points){
  if(source===beds&&points.some(p=>same(p,planterCorner)))return points.map(p=>same(p,planterCorner)?innerStone:p);
  if(source!==gallery)return null;
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i],forward=same(a,galleryEnds[0])&&same(b,galleryEnds[1]);
   if(forward||same(a,galleryEnds[1])&&same(b,galleryEnds[0]))
    return [...points.slice(0,i),...(forward?galleryBends:galleryBends.slice().reverse()),...points.slice(i)];
  }
  return null;
 }
 for(const f of Y.CAMPUS.features){
  if(f.properties.id!==beds&&f.properties.id!==gallery)continue;
  const points=passage(f.properties.id,f.geometry.coordinates);
  if(points)f.properties.modelPlan={type:'LineString',coordinates:points};
 }
 Y.CentennialPorch={walkArea:{pickId:45,ring:porch},plaza,passage};
})(YY);
(function(Y){'use strict';
const M=Y.M,G=Y.Geo,plaque=Y.NewSunTablet;
const hallKey='hall45-band151-stone',towerSlots=[9.45,14.29,19.17];
// About 10–11 pixels of stone and 8 of open joint per 96-pixel bay in
// the November university photograph. Coordinates use the Hall's own frame.
const hallPiers={width:.84,offset:.77,front:30.45,back:29.40,sill:8.55,head:11.52};
const pierAxes=[-32,-24,-16,-8,8,16,24,32].flatMap(x=>[x-hallPiers.offset,x+hallPiers.offset]);
const towerLightHalf=1.2;
const close=(a,b)=>Math.abs(a-b)<.006;
function sunMatrix(u,y,v,scale=[1,1,1],yaw=0){
 const model=Y.StudentCenterSouth46,p=model.world([u,v]),axis=model.world([u+1,v]);
 return M.transform([p[0],y,p[1]],scale,Math.atan2(p[1]-axis[1],axis[0]-p[0])+yaw);
}
function inkGeometry(data,h=plaque.height){
 const g=new G.Geometry(),w=plaque.width,[width,height]=data.size;
 const vertex=i=>[(data.points[2*i]/width-.5)*w,(.5-data.points[2*i+1]/height)*h,0];
 for(let i=0;i<data.triangles.length;i+=3){
  let a=vertex(data.triangles[i]),b=vertex(data.triangles[i+1]),c=vertex(data.triangles[i+2]);
  if((b[0]-a[0])*(c[1]-a[1])<(c[0]-a[0])*(b[1]-a[1]))[b,c]=[c,b];
  g.tri(a,b,c);
 }
 return g;
}
// A single revolved section for each fixture, including the overhanging head
// and its underside. Radii and heights are in metres.
function turned(profile,sides){
 const g=new G.Geometry(),point=([r,y],angle)=>[r*Math.cos(angle),y,r*Math.sin(angle)];
 for(let j=1;j<profile.length;j++)for(let i=0;i<sides;i++){
  const a=i*2*Math.PI/sides,b=(i+1)*2*Math.PI/sides;
  const low=profile[j-1],high=profile[j];
  if(low[0])g.tri(point(low,b),point(low,a),point(high,a));
  if(high[0])g.tri(point(low,b),point(high,a),point(high,b));
 }
 return g;
}
// Both street photographs show four outside risers and two beyond the bridge.
// Retain the two existing level platforms and their original instance order.
function fitMainBridge(key,source,geometry){
 const model=Y.StudentCenterSouth46,s=Y.NewSunBridge;
 if(key==='studentcenter46-stair-bridge-box'){
  const rows=new Float32Array(source.length);let n=0,outer=0,inner=0;
  for(let i=0;i<source.length;i+=28){
   const [u,v]=model.local([source[i+12],source[i+14]]);
   if(source[i+21]===195&&source[i+20]===24&&close(v,s.centre)&&u>=58.84&&u<=60.81&&
      close(Math.hypot(source[i],source[i+2]),.42)){
    outer++;continue;
   }
   if(source[i+21]===195&&source[i+20]===24&&close(v,s.centre)&&u>47.35&&u<48.25&&close(source[i+5],.17)){inner++;continue;}
   rows.set(source.subarray(i,i+28),n);n+=28;
  }
  if(outer!==6||inner!==3||n!==2*28)throw Error('Review the two New Sun bridge flights and landings');
  // The two supporting slabs keep their sides and soffits. The visible
  // wearing course is built in metres, with its recessed joints open above.
  const sides=[],v=geometry.v;
  for(let j=0;j<v.length;j+=24){
   if([0,8,16].every(k=>v[j+k+4]>.99))continue;
   sides.push(...v.subarray(j,j+24));
  }
  if(sides.length!==v.length-48)throw Error('Review the New Sun deck upper faces');
  const data=rows.subarray(0,n),shape={...geometry,v:new Float32Array(sides)};
  return {data,geometry:shape,count:n/28,spatial:Y.Visibility.prepare(data,shape)};
 }
 // The lower end of each steel post is cut on its own new tread. Its cap
 // stays joined to the sloping rails and the existing parapet.
 const b=source.subarray(0,16),inv=M.inverse(b),v=new Float32Array(geometry.v);
 let fixed=0;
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
 // Both photographs resolve continuous lengthwise joints and shorter
 // cross-joints on each landing. Their metre spacing is a perspective fit.
 for(const [back,front,y,courses] of [[s.inner.front,s.back,1.34,9],[40.55,s.inner.back,1.85,6]]){
  const cols=8,w=s.width/cols,run=(front-back)/courses,gap=.005;
  const face=(g,u0,u1,v0,v1,h)=>{
   const a=[u0,h,v0],b=[u0,h,v1],c=[u1,h,v1],d=[u1,h,v0];
   const uv=p=>[p[0],p[2]];
   g.tri(a,b,c,[uv(a),uv(b),uv(c)]);g.tri(a,c,d,[uv(a),uv(c),uv(d)]);
  };
  for(let i=0;i<courses;i++){
   const from=back+i*run,to=back+(i+1)*run;
   const u0=from+(i?gap:0),u1=to-(i<courses-1?gap:0);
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
  const front=level.front-i*level.going,back=i===count-1?level.back:front-level.going;
  const low=level.floor+i*level.rise,top=low+level.rise;
  const marks=[lo];for(let v=lo+(i%2?.61:1.32);v<hi-.10;v+=1.32)marks.push(v-.006,v+.006);marks.push(hi);
  // The few millimetres of undercut below the arris catch a shadow on each face.
  const profile=[[back,top],[front-.008,top],[front,top-.008],[front,top-.036],
   [front-.017,top-.044],[front-.017,low+.016],[front-.028,low+.009],[front-.028,low]];
  for(let k=1;k<marks.length;k++)for(let j=0;j<profile.length-1;j++){
   const g=k%2===0?joints:j===0?tread:j===3||j>=5?reveal:riser;
   face(g,profile[j],profile[j+1],marks[k-1],marks[k]);
  }
  // Close the tiny recess where the riser meets the next horizontal course.
  face(reveal,[front-.028,low],[front,low],lo,hi);
  for(const [v,n] of [[lo,-1],[hi,1]]){
     // Side of the load-bearing stair stringer as a profile broken into strips.
   const at=p=>[p[0],p[1],v];
   const wall=[[back,underside(back)],[front,underside(front)],[front,top-.008],[front-.008,top],[back,top]];
   for(let j=1;j+1<wall.length;j++){
    const ps=[wall[0],wall[j],wall[j+1]].map(at);if(n<0)ps.reverse();ends.tri(...ps);
   }
  }
 }
 if(name==='inner')face(ends,[level.front,underside(level.front)],[level.back,underside(level.back)],lo,hi);
 for(const [key,g,c] of [['treads',tread,'#a9a69b'],['risers',riser,name==='inner'?'#939087':'#aaa79d'],['reveal',reveal,'#69665e'],['joints',joints,'#3d3935'],['sides',ends,'#969489']])
  engine.add('new-sun-'+name+'-'+key,g,frame,c,[24,195,0,0]);
 }
}

const sideBays=[5.65,9.25,12.85,16.45];
const arcadeFront=41.69,arcadeRear=36.09;
// From the bridge the outer lights disappear behind the rear brick piers.
// Move the original panes and their timber sashes together to that wall.
function fitSunEntrance(key,source,geometry){
 const rows=new Float32Array(source.length),model=Y.StudentCenterSouth46;
 const front=model.world([arcadeFront-.95,0]),rear=model.world([arcadeRear,0]);
 let n=0,removed=0;
 for(let i=0;i<source.length;i+=28){
  const [u,v]=model.local([source[i+12],source[i+14]]),offset=Math.abs(v-28.713);
  const entrance=source[i+21]===195&&u>40.5&&u<41;
  if(entrance&&offset<3.29){removed++;continue;}
  rows.set(source.subarray(i,i+28),n);
  if(entrance&&sideBays.some(s=>Math.abs(s-offset)<1.02)){
   rows[n+12]+=rear[0]-front[0];rows[n+14]+=rear[1]-front[1];
  }
  n+=28;
 }
 if(removed!==10)throw Error('Review the central New Sun glazing in '+key+' ('+removed+')');
 const data=rows.subarray(0,n);return {data,geometry,count:n/28,spatial:Y.Visibility.prepare(data,geometry)};
}
function emitSunEntrance(engine){
 const mid=28.713,front=41.69,back=40.01,outer=3.25,inner=2.48,cap=10.20,head=9.23,band=5.94;
 const geometry={},cube=G.box(),frame=sunMatrix(0,0,mid);
 const part=k=>geometry[k]||=new G.Geometry();
 // +u faces the street. Separate the exposed returns, the recessed rear
 // wall and the soffit, so they cast their own shadows at oblique angles.
 function box(k,u,y,s,du,h,w){
  const g=part(k),v=cube.v;
  for(let i=0;i<v.length;i+=8)g.v.push(u+du*v[i],y+h*v[i+1],s+w*v[i+2],...v.slice(i+3,i+8));
 }
 const cheek=outer-inner;
 for(const side of [-1,1]){
  box('jamb',back+.05,5.93,side*(inner+cheek/2),.30,8.06,cheek);
  box('jamb',(front+back)/2,6.00,side*(outer-.052),front-back,8.24,.104);
 }
 box('plaster',(front+back)/2,cap+.028,0,front-back+.012,.10,outer*2+.018);
 box('plaster',back-.036,(cap+head)/2,0,.19,cap-head,inner*2+.025);
 // The existing stone band cuts across the facade in front of the glass.
 // Continue its pale underside to the window, and give each facing slab a joint.
 box('plaster',(front+back)/2,5.40,0,front-back,.10,outer*2);
 for(const s of [-1.66,-.06,1.50])box('seam',front+.214,5.65,s,.012,.55,.025);
 const bars='upper-sash',top=head-.07,lo=band-.07,h=top-lo;
 for(let i=0;i<=6;i++)box(bars,back+.075,(top+lo)/2,-inner+i*2*inner/6,.095,h+.08,i%3===0?.094:.065);
 for(const [y,thick] of [[lo,.09],[6.51,.064],[8.43,.092],[8.58,.066],[top,.10]])box(bars,back+.084,y,0,.11,thick,inner*2+.06);
 // The roof light and the inner gallery are visible through the top sash in
 // both photographs. Model the transmitted layers at separate depths.
 const rear=back-2.02,ri=inner+.49;
 box('interior-stone',rear-.14,8.88,0,.22,.68,ri*2+.68);
 box('interior-stone',rear-.11,6.33,0,.28,.87,ri*2+.68);
 for(const s of [-ri,ri])box('interior-stone',(rear+back)/2,7.54,s,back-rear+.44,3.32,.27);
 for(let i=0;i<6;i++){
  const s=(i-2.5)*ri/3;
  box('rear-glass',rear,7.72,s,.055,1.78,ri/3-.045);
  box('rear-frame',rear+.057,7.72,s-ri/6,.080,1.83,.055);
 }
 for(const y of [7.15,8.12,8.52])box('rear-frame',rear+.075,y,0,.078,.058,ri*2);
 box('interior-stone',(rear+back)/2,6.78,0,back-rear,.09,ri*2);
 // Lower side lights and the transom frame the two existing door leaves.
 // Their threshold is one of the fixed camera controls for the bridge flight.
 const door=1.29,doorTop=4.47,lowerHead=5.25,bottom=1.85,sideWidth=inner-door;
 for(const side of [-1,1]){
  const s=side*(door+sideWidth/2);
  box('lower-glass',40.81,(doorTop+bottom)/2,s,.056,doorTop-bottom,sideWidth-.055);
  box('lower-frame',40.94,(lowerHead+bottom)/2,side*(inner-.035),.105,lowerHead-bottom,.081);
  box('lower-frame',40.94,(doorTop+bottom)/2,side*(door+.027),.12,doorTop-bottom,.085);
  box('lower-frame',40.95,2.16,s,.086,.057,sideWidth);
  box('lower-frame',40.95,doorTop,s,.086,.079,sideWidth);
 }
 for(const s of [-inner*2/3,0,inner*2/3]){
  box('lower-glass',40.81,(lowerHead+doorTop)/2,s,.052,lowerHead-doorTop-.06,inner*2/3-.05);
 }
 for(const s of [-inner/3,inner/3])box('lower-frame',40.95,(lowerHead+doorTop)/2,s,.094,lowerHead-doorTop+.02,.065);
 for(const y of [doorTop,lowerHead])box('lower-frame',40.955,y,0,.119,.095,inner*2+.08);
 // The two photographs resolve four bays on each side. A shallow front
 // reveal, an open gallery and a second row of brick piers produce the
 // changing overlap across the facade without painting shadows onto it.
 const light=.975,frontHalf=.92,pierBottom=1.85,pierHead=10.20;
 for(const side of [-1,1]){
  let start=3.36;
  function pier(end){
   box('bay-brick',arcadeRear-.22,(pierHead+pierBottom)/2,side*(start+end)/2,
    .46,pierHead-pierBottom,end-start);
  }
  for(const s of sideBays){
   pier(s-light);start=s+light;
   for(const edge of [-1,1])box('bay-brick',arcadeFront-.59,6.15,side*s+edge*(1+frontHalf)/2,
    1.18,8.10,1-frontHalf);
   box('gallery-stone',arcadeFront-.66,10.22,side*s,1.32,.07,2*frontHalf);
   box('gallery-stone',arcadeRear+.08,9.85,side*s,.72,.76,2*light);
   box('gallery-stone',arcadeRear-.11,5.715,side*s,.36,1.23,2*light);
   box('gallery-stone',arcadeRear-.10,1.92,side*s,.37,.14,2*light);
  }
  pier(20.81);
 }
 const finish={jamb:['#858078',18],plaster:['#d2c6b4',24],seam:['#91897d',24],
  'upper-sash':['#56463d',6],'interior-stone':['#b9b3a2',24],'rear-glass':['#95a39c',28],'rear-frame':['#7b7b6e',29],
  'lower-glass':['#494b43',28],'lower-frame':['#744934',6],'bay-brick':['#877f73',18],'gallery-stone':['#c7bfb1',24]};
 for(const [k,g] of Object.entries(geometry))engine.add('new-sun-portal-'+k,g,frame,finish[k][0],[finish[k][1],195,0,0]);
}


// Two lower openings behind the tablet can be registered to its photographed
// width. The other bay and the upper storeys keep the original wing geometry.
const tabletWing={front:61.133,lo:63.749-2*(63.749-49.532)/3,hi:63.749,
 top:1.85+(15.70-.45-1.85)/3,pier:59.04};
const tabletWingKeys=new Set(['studentcenter46-south-east-masonry-box','studentcenter46-south-east-masonry-studentcenter46-south-east-window-box']);
function fitTabletWing(key,source,geometry){
 const masonry=key==='studentcenter46-south-east-masonry-box';
 const data=new Float32Array(source.length),edge=tabletWing.lo,top=tabletWing.top;
 let written=0,removed=0,shortened=0;
 for(let i=0;i<source.length;i+=28){
  const z=Y.StudentCenterSouth46.local([source[i+12],source[i+14]])[1],h=source[i+5],y=source[i+13];
  if(z>edge&&y<top&&(!masonry||source[i+20]===18)){removed++;continue;}
  data.set(source.subarray(i,i+28),written);
  if(masonry&&z>edge&&close(h,13.85)&&source[i+20]===18){
   const head=y+h/2;data[written+5]=head-top;data[written+13]=(head+top)/2;shortened++;
  }
  written+=28;
 }
 if(removed!==(masonry?4:14)||shortened!==(masonry?4:0))throw Error('Review the two lower New Sun tablet bays');
 const rows=data.subarray(0,written);
 return {geometry,data:rows,count:rows.length/28,spatial:Y.Visibility.prepare(rows,geometry)};
}
function emitTabletWing(engine){
 const {front,lo,hi,top,pier}=tabletWing,cube=G.box(),frame=sunMatrix(0,0,0);
 const materials={brick:['#b2b1ae',31],granite:['#88857d',62],sill:['#cbc9c4',62],wood:['#493730',6],glass:['#393d39',5]};
 const pieces=Object.fromEntries(Object.keys(materials).map(k=>[k,new G.Geometry()]));
 function block(kind,a,b,y0,y1,back,face){
  const output=pieces[kind].v;
  for(let i=0;i<cube.v.length;i+=8){
   const v=cube.v,u=back+(face-back)*(v[i]+.5),y=y0+(y1-y0)*(v[i+1]+.5),z=a+(b-a)*(v[i+2]+.5);
   // The brick bonds continue around the returns in real metres. The glass
   // keeps the original pane UV convention for contact shadows.
   const uv=kind==='brick'?(v[i+4]?[z,u]:[v[i+3]?z:u,y]):[v[i+6],v[i+7]];
   output.push(u,y,z,v[i+3],v[i+4],v[i+5],...uv);
  }
 }
 const sill=plaque.bottom+plaque.height+.014,head=sill+2.88,back=front-.58;
 const windows=[[pier-.86-1.65,pier-.86],[pier+.86,pier+.86+1.69]];
 let last=lo;
 for(const [a,b] of windows){
  block('brick',last,a,sill,top,back-.08,front);
  const joint=(a+b)/2+.12;
  block('sill',a,joint-.006,head,top,back-.08,front+.012);
  block('sill',joint+.006,b,head,top,back-.08,front+.012);
  block('granite',joint-.006,joint+.006,head+.008,top,back-.08,front-.018);
  block('glass',a+.036,b-.036,sill+.035,head-.038,back-.045,back-.015);
  const bars=[sill+.037,sill+1.56,head-.47,head-.038];
  for(const y of bars)block('wood',a,b,y-.033,y+.033,back-.02,back+.073);
  for(const z of [a+.035,b-.035])block('wood',z-.035,z+.035,sill,head,back-.025,back+.072);
  last=b;
 }
 block('brick',last,hi,sill,top,back-.08,front);
 // A light sill course runs into both reveals. The darker granite slabs
 // below it and their fine vertical joints can be seen beside the inscription.
 for(const [kind,low,high,count] of [['granite',.11,sill-.475,9],['sill',sill-.462,sill,12]]){
  for(let j=0;j<count;j++){
   const a=lo+(hi-lo)*j/count,b=lo+(hi-lo)*(j+1)/count;
   block(kind,a+.005,b-.005,low,high,kind==='sill'?back-.08:front-.045,front+(kind==='sill'?.029:.014));
  }
 }
 for(const [kind,[colour,mat]] of Object.entries(materials))engine.add('new-sun-tablet-wing-'+kind,pieces[kind],frame,colour,[mat,195,0,0]);
}
function emitStudent(engine){
 emitMainBridge(engine);emitSunEntrance(engine);emitTabletWing(engine);
 const cube=G.box(),stone=Y.SiteFabric.bevelBox([.010,.004,.002]),id=195;
 const add=(key,g,m,c,mat)=>engine.add(key,g,m,c,[mat,id,0,0]);
 const box=(key,u,y,v,d,h,w,c,mat=24)=>add(key,cube,sunMatrix(u,y,v,[d,h,w]),c,mat);
 const {width,bottom,bed}=plaque;
 const sites=[plaque,plaque.north];
 for(const site of sites){
  const {u,v,height}=site,north=site===plaque.north,mid=bottom+height/2;
  // The bed retains the higher planted strip. Its own footing follows grade;
  // the continuous stone course and its projecting lip sit on the bed.
  const depth=bed.front-bed.back,length=bed.half*2;
  box('new-sun-tablet-platform',u+(bed.front+bed.back)/2,bed.top/2,v,depth,bed.top,length,'#846658',18);
  box('new-sun-bed-soil',u+.70,bed.top+.007,v,.50,.014,length-.23,'#686450',38);
  const crown=.09;
  for(let j=0;j<6;j++){
   const span=length/6;
   box('new-sun-tablet-granite',u+.14,(bed.top+bottom-crown)/2,v-bed.half+span*(j+.5),
    .50,bottom-crown-bed.top,span-.012,'#918c84',62);
  }
  add('new-sun-stele-stone',stone,sunMatrix(u+.16,bottom-crown/2,v,[.58,crown,length]),'#b9b2a8',62);
  add('new-sun-stele-stone',stone,sunMatrix(u+.17,mid,v,[.30,height,width]),'#b1a9a4',62);
  const ink=north?Y.NewSunNorthInscription:Y.NewSunInscription;
  if(ink)add(north?'new-sun-north-inscription':'new-sun-stele-inscription',inkGeometry(ink,height),
   sunMatrix(u+.323,mid,v,[1,1,1],Math.PI/2),'#963138',38);
  const course=.18,count=Math.round(length/.145),pitch=length/count;
  for(let j=0;j<count;j++)
   box('new-sun-bed-edging',u+bed.front-.055,bed.top-course/2+.015,v-bed.half+(j+.5)*pitch,
    .14,course,pitch-.007,j%4?'#8e7063':'#947869',18);
 }
 for(const s of sideBays)for(const side of [-1,1])for(const y of [6.97,8.53])
  box('new-sun-transoms',arcadeRear+.019,y,28.713+side*s,.085,.078,1.84,'#594a40',6);
 // The south stair uses fitted metal-edged nosings. The north stone flight
 // and its intermediate landing are registered separately to the walk-through.
 const spec=Y.StudentCenter195SideStairs,g=new G.Geometry();
 for(const plan of spec.plans.filter(p=>p.side>0))for(let j=0;j<spec.steps;j++){
  const edge=plan.start+plan.side*(j+1)*spec.tread;
  const h=spec.top-(spec.top-spec.floor)*(j+1)/spec.steps;
  const q=(offset,y,s)=>[spec.u+offset,y,edge+plan.side*s],l=-spec.width/2+.038,r=-l;
  const tread=[q(l,h+.004,-.045),q(l,h+.004,0),q(r,h+.004,0),q(r,h+.004,-.045)];
  const riser=[q(l,h+.004,0),q(l,h-.023,.001),q(r,h-.023,.001),q(r,h+.004,0)];
  if(plan.side<0){tread.reverse();riser.reverse();}
  g.quad(...tread,[0,1,0]);g.quad(...riser,[0,0,plan.side]);
 }
 add('new-sun-stair-edges',g,sunMatrix(0,0,0),'#acb1aa',24);
 // In the 2025 east-entry photograph the two tapering posts stand at the
 // street ends of the rails. Their faceted shoes and caps catch the sunlight.
 const bollard=new G.Geometry(),hardware=new G.Geometry();
 const shoe=(u,v,h,shift=0)=>{
  const cut=Math.min(u,v)*.34;
  return [[-u+cut,-v],[u-cut,-v],[u,-v+cut],[u,v-cut],[u-cut,v],[-u+cut,v],[-u,v-cut],[-u,-v+cut]]
   .map(([x,z])=>[x+shift,h,z]);
 };
 const profiles=[shoe(.31,.36,0),shoe(.31,.36,.039),shoe(.279,.327,.091),shoe(.25,.279,.105),
  shoe(.172,.215,1.06,-.04),shoe(.152,.192,1.06,-.04),shoe(.148,.183,1.115,-.04),
  shoe(.184,.219,1.13,-.04),shoe(.177,.21,1.16,-.04)];
 // The street footage shows a light metal shoe above a dark bottom edge.
 for(let j=1;j<profiles.length;j++)for(let i=0;i<8;i++){
  const k=(i+1)%8,a=profiles[j-1],b=profiles[j];
  (j===2||j===3?hardware:bollard).quad(a[i],b[i],b[k],a[k]);
 }
 const rim=profiles.at(-1),foot=profiles[0];
 for(let i=0;i<8;i++){
  bollard.tri(rim[i],[-.04,1.215,0],rim[(i+1)%8]);
  // The underside closes the metal shoe and shares the body's support polygon.
  hardware.tri(foot[i],foot[(i+1)%8],[0,0,0]);
 }
 // The side eye hangs from a peg. Keep the daylight opening on the east face.
 const eye=G.torus(32,10).v;
 for(let i=0;i<eye.length;i+=8){
  const [x,y,z]=eye.slice(i,i+3),bend=1-1/Math.hypot(x,y);
  const width=.048*(1-.12*y),normalX=z/.045,normalZ=-x*bend/width;
  // The inverse-transposed taper keeps highlights continuous on the round wire.
  const normalY=(y*bend+.012*normalX-.00576*x*normalZ)/.060;
  hardware.vertex([.155+.012*(1-y)+.045*z,.924+.060*y,-width*x],
   M.norm([normalX,normalY,normalZ]),eye.slice(i+6,i+8));
 }
 const peg=G.cylinder(12,1).v;
 for(let i=0;i<peg.length;i+=8){
  const [x,y,z,nx,ny,nz]=peg.slice(i,i+6);
  hardware.vertex([.137+.038*y,.976+.012*x,-.012*z],
   [ny,nx,-nz],peg.slice(i+6,i+8));
 }
 for(const [u,v] of [[64.81,34.72],[63.89,22.28]]){
  const frame=sunMatrix(u,.16,v);
  add('new-sun-entrance-bollards',bollard,frame,'#46463f',29);
  add('new-sun-bollard-hardware',hardware,frame,'#a9aaa3',9);
 }
 // The photograph places a low planted strip by the plinth. Individual stems
 // and the breaks in the brick edging are landscape fits.
 const leaves=new G.Geometry(),rng=M.rng(19557);
 for(let i=0;i<29;i++){
  const a=i*2.39996,extent=.15+rng()*.23,h=.21+rng()*.3;
  const stem=t=>[Math.cos(a)*extent*t,h*(1.32*t-.32*t*t),Math.sin(a)*extent*t];
  for(const t of [.28,.50,.72,.91])for(const side of [-1,1]){
   const p=stem(t),b=a+side*.67,l=.085+.074*rng(),width=.017+.016*rng();
   const mid=[p[0]+Math.cos(b)*l*.47,p[1]+.031,p[2]+Math.sin(b)*l*.47],n=[-Math.sin(b)*width,0,Math.cos(b)*width];
   const tip=[p[0]+Math.cos(b)*l,p[1]+.024,p[2]+Math.sin(b)*l];
   leaves.tri(p,M.add(mid,n),tip);leaves.tri(p,tip,M.sub(mid,n));
  }
 }
 for(const {u,v} of sites)for(const side of [-1,1])for(let i=0;i<7;i++){
  const k=.69+.28*rng(),atV=v+side*(width*.47+.24*i);
  add('new-sun-stele-shrubs',leaves,sunMatrix(u+.62+rng()*.16,bed.top+.01,atV,[k,k,k],rng()*6.28),i%2?'#708351':'#617d4a',38);
 }
 const paving=new G.Geometry();
 // Link the existing forecourt, stair landings and plaque approach at street level.
 // The narrow frontage path stops outside the gate of each stair and the planted verge.
 function strip(u0,u1,v0,v1){
  const uv=[[u0,v0],[u0,v1],[u1,v1],[u1,v0]];
  const points=uv.map(([a,b])=>{const [x,z]=Y.StudentCenterSouth46.world([a,b]);return [x,.158,z];});
  for(const [a,b,c] of [[0,1,2],[0,2,3]])paving.tri(points[a],points[b],points[c],[uv[a],uv[b],uv[c]]);
 }
 strip(plaque.north.u+bed.front,64.40,-6.75,7.90);strip(61.39,64.40,7.90,20.50);strip(61.39,64.40,36.92,49.54);strip(plaque.u+bed.front,64.40,49.54,63.60);
 add('site-walk-student-frontage',paving,M.identity(),'#b8afa1',55);
}
function clippedEvergreen(){
 const body=new G.Geometry(),sprays=new G.Geometry(),rng=M.rng(450195);
 // Branches spiral up the short trunk. Each has a shaded inner tuft and
 // overlapping, alpha-tested needle sprays extending past its silhouette.
 for(let i=0;i<64;i++){
  const t=(i+.3)/64,a=i*2.39996+(rng()-.5)*.48,c=Math.cos(a),s=Math.sin(a);
  const y=.14+.78*t,reach=(.315*Math.pow(1-t,.65)+.017)*(.82+rng()*.22);
  const mid=reach*.65,radial=reach*.53+.024,span=reach*.42+.024,h=.043+(1-t)*.052;
  const centre=[c*mid,y,s*mid],at=(along,up,across)=>[centre[0]+along*c-across*s,centre[1]+up+.12*along,centre[2]+along*s+across*c];
  const point=(row,col)=>{
   const v=row*Math.PI/5,u=col*2*Math.PI/9,sv=Math.sin(v),jitter=1+.06*Math.sin(u*3+i);
   const dx=sv*Math.cos(u),dz=sv*Math.sin(u),dy=Math.cos(v);
   const p=at(dx*radial*.73*jitter,dy*h*.78,dz*span*.73*jitter);
   const normal=M.norm([c*dx-s*dz,dy*.55+.42,s*dx+c*dz]);
   return {p,normal};
  };
  for(let j=0;j<5;j++)for(let k=0;k<9;k++){
   const tl=point(j,k),tr=point(j,k+1),bl=point(j+1,k),br=point(j+1,k+1);
   if(j)body.tri(tl.p,tr.p,bl.p,undefined,[tl.normal,tr.normal,bl.normal]);
   if(j<4)body.tri(tr.p,br.p,bl.p,undefined,[tr.normal,br.normal,bl.normal]);
  }
  for(let j=0;j<28;j++){
   const az=rng()*Math.PI*2,up=rng()*2-1,rim=Math.sqrt(1-up*up),r=.70+.31*rng();
   const p=at(Math.cos(az)*rim*radial*r,up*h*r,Math.sin(az)*rim*span*r);
   const n=M.norm([Math.cos(a+az)*.65,.35+.58*rng(),Math.sin(a+az)*.65]),right=M.norm(M.cross(n,[0,1,0])),lift=M.cross(n,right);
   const width=.027+.024*rng(),height=width*(.71+.51*rng());
   const corner=(x,y)=>M.add(p,M.add(M.mul(right,x*width),M.mul(lift,y*height)));
   sprays.quad(corner(-1,-1),corner(1,-1),corner(1,1),corner(-1,1),n);
  }
 }
 return {body,sprays};
}
// Two compact four-pitch roofs are distinct from the long roofs beside the
// stage tower. The 0.30 m January image resolves their four corners and apex.
function emitHallPavilions(engine,ring){
 const G=Y.Geo,cube=G.box(),parts={},half=6,heights={base:0,sill:6.62,head:8.66,eave:10.30,crest:11.80};
 const part=name=>parts[name]||=new G.Geometry();
 function block(name,x,y,z,w,h,d){
  const g=part(name),v=cube.v;
  for(let i=0;i<v.length;i+=8)g.v.push(x+w*v[i],y+h*v[i+1],z+d*v[i+2],...v.slice(i+3,i+8));
 }
 function front(g,x,y,u,v,depth){
  g.quad([x,y,depth],[u,y,depth],[u,v,depth],[x,v,depth],[0,0,1]);
 }
 // A continuous mortar backing with dressed stone faces. The two upper
 // window slots pass all the way through the facing, with recessed glazing.
 const face=part('ashlar'),seam=part('joints'),depth=5.80,h=heights;
 function stones(a,b,lo,hi){
  front(seam,a,lo,b,hi,depth-.020);
  for(let y=lo,course=0;y<hi-.001;y+=.68,course++){
   const top=Math.min(hi,y+.68),offset=course%2?.67:0;
   for(let x=a-offset;x<b-.001;x+=1.38){
    const l=Math.max(a,x)+.010,r=Math.min(b,x+1.38)-.010;
    if(r>l)front(face,l,y+.008,r,top-.008,depth);
   }
  }
 }
 stones(-depth,depth,h.base,h.sill);stones(-depth,depth,h.head,9.41);
 const spans=[[-5.09,-.39],[.39,5.09]];
 for(const [a,b] of [[-depth,-5.09],[-.39,.39],[5.09,depth]])stones(a,b,h.sill,h.head);
 for(const [a,b] of spans){
  const mid=(a+b)/2,w=b-a;
  // The lintel and jambs turn back into the shade before meeting the metal sash.
  face.quad([a,h.sill,depth],[a,h.sill,depth-.23],[a,h.head,depth-.23],[a,h.head,depth]);
  face.quad([b,h.sill,depth-.23],[b,h.sill,depth],[b,h.head,depth],[b,h.head,depth-.23]);
  block('sill',mid,h.sill-.040,depth-.058,w+.13,.085,.43);
  block('glass',mid,(h.sill+h.head)/2,depth-.25,w,h.head-h.sill,.04);
  for(let i=0;i<=4;i++)block('sash',a+i*w/4,(h.sill+h.head)/2,depth-.19,i===0||i===4?.096:.058,h.head-h.sill+.05,.085);
  for(const y of [h.sill+.045,h.sill+.60,h.head-.042])block('sash',mid,y,depth-.177,w,.064,.098);
 }
 // Only the plaza-facing paired windows are resolved in the two ground views.
 // Use plain stone returns on the obscured faces.
 for(const side of [-1,1])block('returns',side*(depth-.105),4.705,0,.21,9.41,depth*2);
 block('returns',0,4.705,-depth+.105,depth*2-.42,9.41,.21);
 block('sill',0,9.405,0,11.83,.15,11.83);
 block('returns',0,9.85,0,12.03,.78,12.03);
 block('sill',0,10.267,0,12.13,.10,12.13);
 const roof=part('roof'),caps=part('tile'),hips=part('hips'),rise=h.crest-h.eave;
 const apex=[0,h.crest,0],stable=n=>Math.round(n*1e9)/1e9||0;
 function turn(x,y,z,side){
  x=stable(x);y=stable(y);z=stable(z);
  if(side===1)return [-z,y,x];if(side===2)return [-x,y,-z];if(side===3)return [z,y,-x];return [x,y,z];
 }
 const pitch=rise/half;
 for(let side=0;side<4;side++){
  const pt=(x,y,z)=>turn(x,y,z,side);
  roof.tri(pt(-half,h.eave,half),pt(half,h.eave,half),apex);
  // Convex grey cover tiles terminate against the hip. Course breaks turn
  // down to the next barrel and read as small joints under grazing light.
  if(side===0)for(let n=-26;n<=26;n++){
   const x=n*.219,r=.073,start=Math.abs(x)+r+.018;
   for(let z=start;z<half-.008;z+=.41){
    const end=Math.min(half,z+.407);
    const point=(v,k,scale)=>{const a=k*Math.PI/6;return pt(x+r*Math.cos(a)*scale,h.eave+(half-v)*pitch+.012+r*Math.sin(a)*.69*scale,v);};
    for(let k=0;k<6;k++)caps.quad(point(z,k+1,.91),point(end,k+1,1),point(end,k,1),point(z,k,.91));
    if(end>=half-.008)for(let k=0;k<6;k++)caps.tri(point(end,k,1),point(end,k+1,1),pt(x,h.eave+.012,end));
   }
  }
  const corner=pt(half,h.eave,half),diagonal=[corner[0],0,corner[2]],nx=-diagonal[2]/(half*Math.SQRT2),nz=diagonal[0]/(half*Math.SQRT2);
  for(let k=0;k<8;k++){
   function cover(t,a){const v=a*Math.PI/8;return [corner[0]*t+.112*nx*Math.cos(v),h.crest-rise*t+.045+.11*Math.sin(v),corner[2]*t+.112*nz*Math.cos(v)];}
   hips.quad(cover(0,k),cover(1,k),cover(1,k+1),cover(0,k+1));
  }
 }
 const finish={ashlar:['#d7cabc',14],joints:['#b9aa99',24],returns:['#cbbcaf',14],sill:['#c2b5a6',24],glass:['#7f9397',5],
  sash:['#c1c5bf',29],roof:['#555552',25],tile:['#62615e',25],hips:['#686763',25]};
 for(const [end,inner,back,width,depthMetres,offsetS,offsetD] of [[3,4,2,12.35,12.15,5.86,5.08],[8,6,9,12.02,12.05,5.67,7.81]]){
  const a=ring[end],b=ring[inner],length=Math.hypot(b[0]-a[0],b[1]-a[1]),sx=(b[0]-a[0])/length,sz=(b[1]-a[1])/length;
  let dx=-sz,dz=sx;if((ring[back][0]-a[0])*dx+(ring[back][1]-a[1])*dz<0){dx=-dx;dz=-dz;}
  const x=a[0]+sx*offsetS+dx*offsetD,z=a[1]+sz*offsetS+dz*offsetD;
  const m=M.transform([x,10.50,z],[width/12,1,depthMetres/12],Math.atan2(-dx,-dz));
  for(const [name,g] of Object.entries(parts)){
   const add=transform=>engine.add('centennial-pavilion-'+name,g,transform,finish[name][0],[finish[name][1],45,0,0]);
   add(m);
   // The four square hips have identical tile courses. Rotate the authored
   // pitch before the small surveyed width/depth stretch of each pavilion.
   if(name==='tile')for(let j=1;j<4;j++)add(M.multiply(m,M.transform([0,0,0],[1,1,1],j*Math.PI/2)));
  }
 }
}
function hallSideWindow(){
 const stone=new G.Geometry(),metal=new G.Geometry(),pane=new G.Geometry(),a=.94,b=.75,cut=.32,cy=2.58,z=.53,back=.32;
 const rect=(g,x,y,u,v,d)=>g.quad([x,y,d],[u,y,d],[u,v,d],[x,v,d],[0,0,1]);
 const pts=[[-a+cut,-b],[a-cut,-b],[a,-b+cut],[a,b-cut],[a-cut,b],[-a+cut,b],[-a,b-cut],[-a,-b+cut]];
 rect(stone,-2.25,.37,-a,6.33,z);rect(stone,a,.37,2.25,6.33,z);
 rect(stone,-a,.37,a,cy-b,z);rect(stone,-a,cy+b,a,6.33,z);
 const oct=(s,d)=>pts.map(([x,y])=>[s*x,cy+s*y,d]);
 const rim=oct(1,z),lip=oct(.94,z-.045),sash=oct(.93,back+.026),glass=oct(.885,back);
 for(const [i,x,y] of [[0,-a,-b],[2,a,-b],[4,a,b],[6,-a,b]])stone.tri([x,cy+y,z],rim[i],rim[(i+7)%8],[ [0,0],[1,0],[0,1] ],[[0,0,1],[0,0,1],[0,0,1]]);
 for(let i=0;i<8;i++){
  const j=(i+1)%8;stone.quad(rim[i],rim[j],lip[j],lip[i]);stone.quad(lip[i],lip[j],sash[j],sash[i]);
  metal.quad(sash[i],sash[j],glass[j],glass[i]);pane.tri([0,cy,back],glass[i],glass[j]);
 }
 for(const x of [-.46,0,.46])rect(metal,x-.033,cy-b*.875,x+.033,cy+b*.875,back+.015);
 for(const y of [cy-.30,cy+.32])rect(metal,-a*.876,y-.036,a*.876,y+.036,back+.022);
 return {stone,metal,pane};
}

function emitHallReturns(engine,at){
 // The two angled returns are actual footprint edges. The previous pair of
 // window rows remains at the back of a projecting, two-level stone gallery.
 const f=Y.CAMPUS.features.find(f=>f.properties.pickId===45),ring=f.geometry.coordinates[0];
 const near=at(0,64),cube=G.box(),paving=new G.Geometry(),window=hallSideWindow();
 emitHallPavilions(engine,ring);
 for(const [inside,end,bays] of [[4,3,3],[6,8,4]]){
  const a=ring[inside],b=ring[end],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
  if(len<12||len>20)throw Error('Review the two Centennial Hall angled returns');
  const t=[dx/len,dz/len],n=[-t[1],t[0]];
  if(n[0]*(near[0]-a[0])+n[1]*(near[1]-a[1])<0){n[0]*=-1;n[1]*=-1;}
  const q=(s,d)=>[a[0]+t[0]*s+n[0]*d,a[1]+t[1]*s+n[1]*d],yaw=Math.atan2(n[0],n[1]);
  function block(key,s,y,d,w,h,depth,col,mat){
   const [x,z]=q(s,d);engine.add('centennial-return-'+key,cube,M.transform([x,y,z],[w,h,depth],yaw),col,[mat,45,0,0]);
  }
  const bay=len/bays;
  for(let i=0;i<bays;i++){
   const s=(i+.5)*bay;
   block('glazing',s,9.31,.45,bay-.12,2.49,.10,'#4f605b',5);
   if(i===bays-2){
    // The 2023 frontal view resolves one punched octagonal light on each
    // return. Its dark glazing sits behind a solid stone reveal and grille.
    const [x,z]=q(s,0),m=M.transform([x,0,z],[(bay-.12)/4.5,1,1],yaw);
    for(const [key,c,mat] of [['stone','#cebeac',14],['metal','#a7aca4',9],['pane','#596566',5]])
     engine.add('centennial-octagonal-'+key,window[key],m,c,[mat,45,0,0]);
    continue;
   }
   block('glazing',s,3.35,.45,bay-.12,5.96,.10,'#485950',5);
   block('metal',s,2.23,.516,bay-.17,.065,.041,'#717770',9);
   for(const offset of [-.25,0,.25])block('metal',s+bay*offset,3.31,.516,.056,5.92,.041,'#717770',9);
  }
  for(let i=0;i<=bays;i++){
   if(i===0||i===bays){block('stone',i*bay,5.67,1.03,.74,11.04,1.43,'#d1c6b7',14);continue;}
   for(const off of [-.31,.31])block('stone',i*bay+off,5.68,1.01,.26,11.06,1.45,'#d1c6b7',14);
  }
  block('stone',len/2,7.25,1.04,len,1.64,1.48,'#d1c6b7',14);
  block('stone',len/2,11.21,.85,len+.12,1.14,1.95,'#d5caba',14);
  block('stone',len/2,11.83,.35,len+.24,.16,3.05,'#c1b8aa',24);
  // The gallery apron ends precisely at the main pavement. Seams follow
  // the GIS edge rather than an arbitrary rotation of the whole plaza.
  const uv=[[0,-.04],[len,-.04],[len,2.78],[0,2.78]];
  const p=uv.map(([s,d])=>{const [x,z]=q(s,d);return [x,.224,z];});
  for(const [i,j,k] of [[0,1,2],[0,2,3]]){
   if(M.cross(M.sub(p[j],p[i]),M.sub(p[k],p[i]))[1]>0)paving.tri(p[i],p[j],p[k],[uv[i],uv[j],uv[k]]);
   else paving.tri(p[i],p[k],p[j],[uv[i],uv[k],uv[j]]);
  }
 }
 engine.add('site-walk-hall-galleries',paving,M.identity(),'#cfc1b2',[55,45,0,0]);
}
// One level stone slab. A radial parameterisation joins the square arris to a
// circular dish without a hidden rectangular lid across the dry winter view.
function emitSpring(engine,yaw){
 const {feature,width,depth,radius,depthRadius}=Y.AlumniSpring,[x,z]=feature.properties.centre;
 const m=M.transform([x,.205,z],[1,1,1],yaw),halfX=width/2,halfZ=depth/2,top=.60;
 const skirt=new G.Geometry(),lip=new G.Geometry(),dish=new G.Geometry(),nozzle=new G.Geometry(),water=new G.Geometry();
 const rect=(u,v,y)=>[[-u,y,-v],[u,y,-v],[u,y,v],[-u,y,v]];
 const course=(a,b)=>{for(let i=0;i<4;i++){const j=(i+1)%4;skirt.quad(a[i],b[i],b[j],a[j]);}};
 let prev=rect(halfX+.10,halfZ+.10,-.31);
 for(const [offset,h] of [[.10,.055],[.085,.066],[-.075,.067],[-.075,.111],[0,.14],[0,.572],[-.016,top]]){
  const next=rect(halfX+offset,halfZ+offset,h);course(prev,next);prev=next;
 }
 const segments=96,stable=n=>Math.round(n*1e9)/1e9||0;
 function ring(geometry,outer,inner){
  for(let i=0;i<segments;i++){
   const j=(i+1)%segments;geometry.quad(outer[i],inner[i],inner[j],outer[j]);
  }
 }
 const round=(r,y)=>Array.from({length:segments},(_,i)=>{const a=i*2*Math.PI/segments;return [stable(r*Math.cos(a)),y,stable(r*Math.sin(a))];});
 // Follow all four corners exactly even for the slightly rectangular stone.
 const square=(inset,y)=>round(1,y).map(([c,h,s])=>{const f=Math.max(Math.abs(c),Math.abs(s));return [stable((halfX-inset)*(c/f)),h,stable((halfZ-inset)*(s/f))];});
 prev=square(.016,top);
 for(const [inset,h] of [[.06,top],[.075,.578],[.102,.578],[.119,top]]){
  const next=square(inset,h);ring(lip,prev,next);prev=next;
 }
 // At the December camera the far rim, both flanks and the outlet are
 // visible. The recessed field is oval. The outlet at its base is round.
 function basinRing(r,y){
  const rz=.125+(r-.125)*(depthRadius-.125)/(radius-.125);
  return round(r,y).map(([x,h,z])=>[x,h,z*rz/r]);
 }
 let next=basinRing(radius+.03,top);ring(lip,prev,next);prev=next;
 for(const [r,h] of [[radius,.592],[radius-.045,.535],[radius-.14,.46],[radius*.80,.389],[radius*.52,.309],[radius*.19,.277],[.125,.275]]){
  next=basinRing(r,h);ring(dish,prev,next);prev=next;
 }
 // The central outlet sits in the bottom of the gently narrowing dish.
 const metal=round(.125,.282),cap=round(.121,.285),bore=round(.010,.285),bottom=round(.010,.274);
 ring(nozzle,prev,metal);ring(nozzle,metal,cap);ring(nozzle,cap,bore);ring(nozzle,bore,bottom);
 for(let i=0;i<segments;i++)nozzle.tri(bottom[i],[0,.274,0],bottom[(i+1)%segments]);
 const face=rect(halfX-.120,halfZ-.120,top+.003);
 // UVs are in local metres for the small disturbance at the centre outlet.
 const uv=point=>[point[0],point[2]];
 for(const t of [[0,2,1],[0,3,2]])water.tri(...t.map(i=>face[i]),t.map(i=>uv(face[i])));
 for(const g of [lip,dish,nozzle])for(let i=0;i<g.v.length;i+=8){
  g.v[i+6]=g.v[i];g.v[i+7]=g.v[i+2];
 }
 for(const [name,mesh,colour,material] of [
  ['skirt',skirt,'#363536',24],['lip',lip,'#aba18a',24],['dish',dish,'#a49780',24],
  ['nozzle',nozzle,'#bbb39b',24],['water',water,'#333837',4]
 ])engine.add('alumni-spring-'+name,mesh,m,colour,[material,feature.properties.pickId,0,0]);
}
// The long faces are cut as separate stone lengths. The darker setback below
// the cap and the opening onto soil are visible at the visitor's eye level.
function planterFurniture(){
 const parts={},cube=G.box();
 function box(key,x,y,z,w,h,d){
  const g=parts[key]||=new G.Geometry(),v=cube.v;
  for(let i=0;i<v.length;i+=8)g.v.push(x+w*v[i],y+h*v[i+1],z+d*v[i+2],...v.slice(i+3,i+8));
 }
 const width=3.65,depth=5.55;
 box('base',0,.09,0,width-.38,.84,depth-.38);
 box('soil',0,.56,0,width-.56,.16,depth-.56);
 for(const side of [-1,1]){
  for(let i=0;i<5;i++)box('stone',side*(width-.38)/2,.628,(i-2)*depth/5,.38,.244,depth/5-.011);
  const short=(width-.76)/3;
  for(let i=0;i<3;i++)box('stone',(i-1)*short,.628,side*(depth-.38)/2,short-.011,.244,.38);
 }
 // Three thin courses form the back of the seat. Alternate their joints as in
 // the university frontal photograph. The inside seat faces the planting.
 for(let row=0;row<3;row++){
  const boundaries=row%2?[-1.71,-.89,.23,1.34,1.71]:[-1.71,-.35,.78,1.71];
  for(let i=1;i<boundaries.length;i++){
   const a=boundaries[i-1],b=boundaries[i];
   box('back',-width/2+.25,.810+.108*row,(a+b)/2,.25,.102,b-a-.009);
  }
 }
 box('back-cap',-width/2+.25,1.079,0,.27,.047,3.46);
 box('seat',-width/2+.54,.744,0,.39,.119,3.42);
 // Only the nearest planter pair resolves an aluminium square louvre light.
 const x=-width/2+.68,z=depth/2-.72;
 box('lamp-metal',x,.884,z,.17,.51,.17);
 box('lamp-glass',x,1.179,z,.198,.235,.198);
 // Five folded aluminium vanes surround the diffuser. In the registered
 // Rodin study the return to the glass takes about 2 mm at each edge.
 const metal=parts['lamp-metal'];
 function louvre(level,courses){
  const corner=(i,r,h)=>[x+(i===0||i===3?-r:r),level+h,z+(i<2?-r:r)];
  for(let j=1;j<courses.length;j++)for(let i=0;i<4;i++){
   const n=(i+1)%4,[r,y]=courses[j-1],[R,Y]=courses[j];
   metal.quad(corner(i,r,y),corner(i,R,Y),corner(n,R,Y),corner(n,r,y));
  }
 }
 const vane=[[.0984,-.0115],[.116,-.0100],[.1298,-.0081],[.1298,.0081],[.1288,.0096],[.0984,.0117]];
 for(let j=0;j<5;j++)louvre(1.075+.052*j,vane);
 louvre(1.311,[[.0984,-.0175],[.1205,-.0175],[.1219,-.0153],[.1219,.0128],[.1198,.0168],[.104,.0168],[.102,.0194]]);
 const top=1.3304,r=.102;
 metal.quad([x-r,top,z-r],[x-r,top,z+r],[x+r,top,z+r],[x+r,top,z-r],[0,1,0]);
 return parts;
}
function emitHallPlantings(engine,at,yaw){
 const furniture=planterFurniture(),tree=clippedEvergreen();
 const finishes={base:['#72695f',24],stone:['#ad9381',24],soil:['#59513f',38],back:['#92745d',24],
  'back-cap':['#a48d73',24],seat:['#ac9989',24],'lamp-metal':['#909997',9],'lamp-glass':['#e1ce96',12]};
 const green=new G.Geometry(),petals=new G.Geometry(),rng=M.rng(4501343);
 for(let i=0;i<125;i++){
  const x=(rng()-.5)*2.95,z=(rng()-.5)*4.85,head=.726+.12*rng();
  if(Math.abs(x)<.55&&Math.abs(z)<.65)continue;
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
  const [x,s]=at((j===3?across:across-3.9)*side,z),angle=yaw-side*.755;
  // Use right-handed frames on both beds. Flip the left one end for end so
  // the seat still faces inwards. The lamps sit on diagonally opposite ends.
  const m=M.transform([x,0,s],[1,1,1],angle+(side<0?Math.PI:0));
  const add=(key,g,c,mat,model=m)=>engine.add(key,g,model,c,[mat,45,0,0]);
  for(const [k,g] of Object.entries(furniture)){
   if(k.startsWith('lamp')&&j!==3)continue;
   add('centennial-planter-'+k,g,...finishes[k]);
  }
  add('centennial-planter-leaves',green,'#60784c',38);add('centennial-planter-flowers',petals,'#cf9a45',38);
  if(j===3)continue; // The front corner beds in the university view carry low flowering plants.
  const treeFrame=M.transform([x,.64,s],[height*1.10,height,height*1.07],angle+j*2.40+side*.7);
  add('centennial-pines-body',tree.body,'#405441',38,treeFrame);add('centennial-pines-sprays',tree.sprays,'#63795c',46,treeFrame);
 }
}

// The December 2023 frontal photograph and the 1 November 2026 event show
// three stone courses above the plaque and eight pendant-shaped fittings.
// Their stem lengths, head profiles and the depth of the parapet are fits.
function emitHallFascia(engine,frame){
 const panels=new G.Geometry(),trim=new G.Geometry(),fittings=new G.Geometry(),insets=new G.Geometry();
 const low=11.91,high=14.28,front=30.90,back=30.37,half=35.10;
 function cuboid(g,x,y,z,w,h,d){
  const v=cube.v;for(let i=0;i<v.length;i+=8)g.v.push(x+w*v[i],y+h*v[i+1],z+d*v[i+2],...v.slice(i+3,i+8));
 }
 const cube=G.box();
 cuboid(trim,0,(low+high)/2,front-.092,2*half,high-low,.13);
 cuboid(trim,0,low+.034,(front+back)/2,2*half,.068,front-back);
 cuboid(trim,0,high+.055,(front+back)/2,2*half+.14,.11,front-back+.13);
 // The central bay includes the width of the suspended carved plaque; the
 // flanking stone joints line up between courses in the frontal photograph.
 const cuts=[-half];for(let x=-32;x<=32;x+=8/3)cuts.push(x);cuts.push(half);
 for(const [bottom,top] of [[low+.067,12.56],[12.577,13.39],[13.411,high]]){
  for(let i=1;i<cuts.length;i++){
   const a=cuts[i-1]+.012,b=cuts[i]-.012,next=front-.014,lip=.013;
   // The chamfered edges and shallow reveals stay readable from below.
   const outer=[[a,bottom,next],[b,bottom,next],[b,top,next],[a,top,next]];
   const inner=[[a+lip,bottom+lip,front],[b-lip,bottom+lip,front],[b-lip,top-lip,front],[a+lip,top-lip,front]];
   panels.quad(...inner,[0,0,1]);for(let j=0;j<4;j++){const n=(j+1)%4;panels.quad(outer[j],outer[n],inner[n],inner[j]);}
  }
 }
 for(const x of [-32,-24,-16,-8,8,16,24,32]){
  cuboid(fittings,x,13.57,front+.026,.088,1.30,.052);
  const kite=(a,b,z)=>[[x,12.94+b,z],[x-a,12.94,z],[x,12.94-b,z],[x+a,12.94,z]];
  const outer=kite(.225,.167,front+.052),centre=kite(.145,.099,front+.095);
  for(let j=0;j<4;j++){const n=(j+1)%4;fittings.quad(outer[j],outer[n],centre[n],centre[j]);}
  insets.quad(...centre,[0,0,1]);
 }
 for(const [key,g,c,mat] of [['joint',trim,'#b4a79a',24],['stone',panels,'#cdc1b6',62],['pendants',fittings,'#9d9283',21],['insets',insets,'#bcae97',21]])
  engine.add('centennial-fascia-'+key,g,frame,c,[mat,45,0,0]);
}

// Register the stone courses to the octagonal opening in the frontal winter
// photograph. Thin bonding courses interrupt the taller blocks on both sides.
function towerCourses(front,aspect){
 const beds=[14.0,14.86,15.17,16.02,16.63,17.30,18.21,18.52,19.25,19.98,20.28,
  21.38,21.68,22.47,23.33,24.24,24.48,25.34,25.64,26.49,27.29,27.89,28.20,29.01,29.43];
 const width=1.19*aspect,mesh=new G.Geometry();
 function clip(points,y,above){
  const out=[];
  for(let k=0;k<points.length;k++){
   const a=points[k],b=points[(k+1)%points.length],da=a[1]-y,db=b[1]-y;
   if(above?da>=0:da<=0)out.push(a);
   if(da*db<0)out.push([a[0]+(b[0]-a[0])*da/(da-db),y,a[2]]);
  }
  return out;
 }
 for(let i=0;i<front.v.length;i+=24){
  const face=[0,8,16].map(k=>front.v.slice(i+k,i+k+3));
  const low=Math.min(...face.map(q=>q[1])),high=Math.max(...face.map(q=>q[1]));
  for(let row=0;row<beds.length-1;row++){
   const bottom=beds[row],top=beds[row+1];
   if(top<=low||bottom>=high)continue;
   const poly=clip(clip(face,bottom,true),top,false);
   // The existing filtered stone finish uses a 0.60 × 0.30 UV cell
   // and shifts every other course by half a block.
   const uv=q=>[.60*q[0]/width,.30*(row+(q[1]-bottom)/(top-bottom))];
   for(let j=1;j+1<poly.length;j++){
    const a=poly[0],b=poly[j],c=poly[j+1];
    const area=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
    if(Math.abs(area)>1e-9)mesh.tri(a,b,c,[uv(a),uv(b),uv(c)]);
   }
  }
 }
 return mesh;
}

function emitPierCourses(engine,frame){
 // The November front view resolves two horizontal beds across the upper
 // third of each paired shaft. Return each facing around its own pier so the
 // open slot still admits daylight. The structural cores receive the joints.
 const facing=new G.Geometry(),pierHalfWidth=hallPiers.width/2,pierHalfDepth=(hallPiers.front-hallPiers.back)/2;
 const beds=[.66,1.63,2.61,3.59,4.59,5.65,6.67,7.62,8.55,9.53,10.53,11.52,11.90];
 const ring=(y,lip)=>[[-1,-1],[-1,1],[1,1],[1,-1]].map(([x,z])=>[x*(pierHalfWidth+lip),y,z*(pierHalfDepth+lip)]);
 for(let j=1;j<beds.length;j++){
  const low=beds[j-1],high=beds[j];
  const levels=[ring(low+.006,.002),ring(low+.015,.014),ring(high-.015,.014),ring(high-.006,.002)];
  for(let k=1;k<levels.length;k++)for(let side=0;side<4;side++){
   const next=(side+1)%4,a=levels[k-1],b=levels[k];
   facing.quad(a[side],a[next],b[next],b[side]);
  }
 }
 for(const x of pierAxes){
  const m=M.multiply(frame,M.transform([x,0,(hallPiers.front+hallPiers.back)/2],[1,1,1],0));
  engine.add('centennial-pier-courses',facing,m,'#d1c6ba',[62,45,0,0]);
 }
}

// The fitted colonnade supplies the same transform in both scene paths.
function emitHall(engine,root){
 if(!root||root.length<16)throw Error('Missing Centennial Hall front registration');
 const frame=root.slice(0,16),cube=G.box(),r=Math.atan2(-frame[2],frame[0]);
 const matrix=(x,y,z,scale=[1,1,1])=>M.multiply(frame,M.transform([x,y,z],scale,0));
 const at=(x,z)=>{const p=M.apply(frame,[x,0,z,1]);return [p[0],p[2]];};
 const add=(key,g,m,c,mat)=>engine.add(key,g,m,c,[mat,45,0,0]);
 const box=(key,x,y,z,w,h,d,c,mat=24)=>add(key,cube,matrix(x,y,z,[w,h,d]),c,mat);
 Y.HallStageRoof?.emit(engine);Y.HallCourtRoof?.emit(engine);
 emitHallReturns(engine,at);emitHallFascia(engine,frame);
 emitPierCourses(engine,frame);
 // In the upper arcade the dressed side faces run back to the glazing.
 // The narrow slot between each pair stays open, including at the soffit.
 const cheeks=new G.Geometry(),{width,back,sill,head}=hallPiers,glassFace=26.09;
 cheeks.quad([-33.5,head,25.67],[33.5,head,25.67],[33.5,head,26.25],[-33.5,head,26.25],[0,-1,0]);
 for(const x of pierAxes){
  for(const side of [-1,1]){
   const u=x+side*width/2,z0=side<0?glassFace:back,z1=side<0?back:glassFace;
   cheeks.quad([u,sill,z0],[u,sill,z1],[u,head,z1],[u,head,z0],[side,0,0]);
  }
  cheeks.quad([x-width/2,sill,glassFace],[x+width/2,sill,glassFace],
   [x+width/2,sill,back],[x-width/2,sill,back],[0,-1,0]);
 }
 add('centennial-upper-pier-returns',cheeks,frame,'#c9beb2',62);
 // The raised entrance landing continues beneath the paired stone piers.
 // Its paving stays level between the outside treads and the glazed threshold.
 const porch=new G.Geometry(),porchCorners=[[-32.65,25.79],[-32.65,30.10],[32.65,30.10],[32.65,25.79]];
 for(const indices of [[0,1,2],[0,2,3]]){
  const points=indices.map(i=>[porchCorners[i][0],.66,porchCorners[i][1]]);
  porch.tri(...points,indices.map(i=>[porchCorners[i][0]*Math.hypot(frame[0],frame[2]),porchCorners[i][1]*Math.hypot(frame[8],frame[10])]));
 }
 add('centennial-porch-paving',porch,frame,'#aaa59c',55);
 // A sloping glazed strip, recessed behind the re-dressed sandstone fascia.
 const glass=new G.Geometry();
 glass.quad([-33,12.33,30.33],[33,12.33,30.33],[33,13.56,27.83],[-33,13.56,27.83]);
 add('centennial-clerestory-glass',glass,frame,'#7d9296',5);
 box('centennial-cornice',0,12.28,28.53,70.35,.14,4.63,'#c5bab0');
 box('centennial-cornice',0,13.55,27.82,66.25,.11,.21,'#b2ada6');
 const ribs=new G.Geometry();
 for(let i=0;i<=42;i++){
  const x=-33+66*i/42;
  ribs.quad([x-.042,12.35,30.344],[x+.042,12.35,30.344],[x+.042,13.58,27.844],[x-.042,13.58,27.844]);
 }
 add('centennial-clerestory-ribs',ribs,frame,'#a8aba7',9);
 // The hipped side roofs meet two window bands set back from the main
 // portico. At the mapped front cut the legacy side walls have no end face.
 for(const side of [-1,1]){
  const x=28*side;
  box('centennial-cornice',x,12.73,29.73,13.92,.92,.56,'#d5cbbb',14);
  box('centennial-shoulder-glass',x,13.93,29.56,13.6,1.43,.10,'#617779',5);
  box('centennial-cornice',x,14.72,29.73,14.02,.17,.56,'#c4bcad');
  for(let i=0;i<=6;i++)box('centennial-shoulder-mullions',x-6.74+i*2.247,13.93,29.66,i===0||i===6?.26:.083,1.50,.20,'#837e72',9);
 }
 // The tower photograph shows three recessed vertical slots on either side
 // of the octagonal window. Stone returns give them depth in oblique light.
 const flankFaces=new G.Geometry(),blockReturns=new G.Geometry();
 function block(x,y,w,h){
  const z=14.82,d=.44,v=cube.v;
  for(let i=0;i<v.length;i+=8){
   const face=v[i+5]>.99?flankFaces:blockReturns;
   face.v.push(x+w*v[i],y+h*v[i+1],z+d*v[i+2],...v.slice(i+3,i+8));
  }
 }
 for(const side of [-1,1]){
  const outer=[5.45,21.20],axes=towerSlots,half=.74,lo=14.38,hi=25.52;
  let left=outer[0];
  for(const x of axes){
   block(side*(left+x-half)/2,(lo+hi)/2,x-half-left,hi-lo);
   box('centennial-tower-recess',side*x,(lo+hi)/2,14.55,2*half,hi-lo,.05,'#71685e',24);
   left=x+half;
  }
  block(side*(left+outer[1])/2,(lo+hi)/2,outer[1]-left,hi-lo);
  for(const [y,h] of [[(26.81+hi)/2,26.81-hi],[lo-.18,.36]])block(side*(outer[0]+outer[1])/2,y,outer[1]-outer[0],h);
 }
 // The December elevation shows a continuous upper ashlar band, with four
 // small suspended fittings on each side of the centreline.
 const upper=new G.Geometry();
 upper.quad([-22,26.87,14.57],[22,26.87,14.57],[22,29.18,14.57],[-22,29.18,14.57],[0,0,1]);
 add('centennial-stage-upper-stone',towerCourses(upper,Math.abs(frame[5])/Math.hypot(frame[0],frame[2])),frame,'#d7cbb9',60);
 for(const sign of [-1,1])for(const station of [3.92,8.75,13.50,18.30]){
  box('centennial-stage-fittings',sign*station,27.95,14.63,.050,2.18,.071,'#978c7a',9);
  box('centennial-stage-fittings',sign*station,26.86,14.69,.19,.16,.19,'#817969',9);
 }
 // Continue the stone facing between the flutes. The octagonal glass and
 // its perimeter sash already use a regular octagon in world metres; the
 // source footprint compresses only this facade's horizontal model axis.
 const towerFace=new G.Geometry(),windowReveal=new G.Geometry(),cy=22.2,depth=15.04;
 const aspect=Math.hypot(frame[4],frame[5],frame[6])/Math.hypot(frame[0],frame[1],frame[2]);
 const windowRing=(radius,z)=>Array.from({length:8},(_,i)=>{
  const angle=(i+.5)*Math.PI/4;
  return [aspect*radius*Math.sin(angle),cy-radius*Math.cos(angle),z];
 });
 const rim=windowRing(2.67,depth),arris=windowRing(2.58,depth+.065),lip=windowRing(2.49,depth+.016),inner=windowRing(2.45,14.625);
 const ex=rim[1][0],ey=cy-rim[0][1];
 const rect=(a,b,c,d)=>towerFace.quad([a,b,depth],[c,b,depth],[c,d,depth],[a,d,depth],[0,0,1]);
 rect(-5.45,14.20,-ex,26.81);rect(ex,14.20,5.45,26.81);
 rect(-ex,14.20,ex,cy-ey);rect(-ex,cy+ey,ex,26.81);
 for(const i of [0,2,4,6]){
  const a=rim[i],b=rim[(i+1)%8];
  towerFace.tri(a,[Math.sign(a[0])*ex,cy+Math.sign(a[1]-cy)*ey,depth],b);
 }
 for(const [a,b] of [[rim,arris],[arris,lip],[lip,inner]])for(let i=0;i<8;i++){
  const j=(i+1)%8;windowReveal.quad(a[i],a[j],b[j],b[i]);
 }
 add('centennial-tower-block-returns',blockReturns,frame,'#d3c8b6',21);
 add('centennial-tower-stone',towerCourses(flankFaces,aspect),frame,'#d7cbb9',60);
 add('centennial-tower-window-stone',towerCourses(towerFace,aspect),frame,'#d7cbb9',60);
 add('centennial-tower-window-reveal',windowReveal,frame,'#c3b8a7',24);
 const centreLight=new G.Geometry(),hw=towerLightHalf*aspect;
 centreLight.quad([-hw,cy-towerLightHalf,14.58],[hw,cy-towerLightHalf,14.58],
  [hw,cy+towerLightHalf,14.58],[-hw,cy+towerLightHalf,14.58],[0,0,1]);
 add('centennial-tower-window-centre',centreLight,frame,'#394947',28);
 // The plain stone allowance and the narrow moulding surround the complete
 // photographed field. The front is a separate lit face for the carved stone.
 const surround=new G.Geometry(),profile=[[4.18,1.675,30.801],[4.00,1.62,30.827],[3.94,1.59,30.872],[3.87,1.57,30.849]];
 const corners=([x,y,z])=>[[-x,10.225-y,z],[x,10.225-y,z],[x,10.225+y,z],[-x,10.225+y,z]];
 for(let j=1;j<profile.length;j++){
  const outer=corners(profile[j-1]),inner=corners(profile[j]);
  for(let i=0;i<4;i++){const next=(i+1)%4;surround.quad(outer[i],outer[next],inner[next],inner[i]);}
 }
 add('centennial-plaque-frame',surround,frame,'#c9c2b6',21);
 add('centennial-carved-stone',G.plane(),matrix(0,10.225,30.849,[7.74,3.14,1]),'#d1c9b9',59);
 // Split each paving field at its inlaid stones. Continuous metric UVs and
 // disjoint faces survive terrain cutting and shadow filtering at oblique angles.
 const surfaces=[new G.Geometry(),new G.Geometry(),new G.Geometry(),new G.Geometry()];
 const [cx,cz]=Y.AlumniSpring.local;
 // In the winter view the transverse ribbons cross the two longitudinal
 // pairs at different distances from the facade. Keep the mapped curb and
 // entrance edge fixed while laying the stone grid at its observed angle.
 const skew=.065,depthOffset=x=>skew*(x-cx),plaza=Y.CentennialPorch.plaza;
 // Retain the mapped diagonal curb and the stone margin outside the seated
 // planter corners. Tree cover obscures the western edge in the January image.
 const boundary=plaza.boundary
  .map(([x,z])=>[x,z-depthOffset(x)]);
 function surface(poly,tone,chart){
  for(let i=0;i<boundary.length&&poly.length;i++){
   const a=boundary[i],b=boundary[(i+1)%boundary.length],side=q=>(b[0]-a[0])*(q[1]-a[1])-(b[1]-a[1])*(q[0]-a[0]);
   const next=[];
   for(let j=0;j<poly.length;j++){
    const p=poly[j],q=poly[(j+1)%poly.length],u=side(p),v=side(q);
    if(u>=0)next.push(p);
    if((u<0)!==(v<0)){const t=u/(u-v);next.push([p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])]);}
   }
   poly=next;
  }
  const g=surfaces[tone],p=poly.map(([x,z])=>{const [u,v]=at(x,z+depthOffset(x));return [u,plaza.height,v];});
  for(let i=1;i+1<p.length;i++){
   const a=p[0],b=p[i],c=p[i+1],tc=[poly[0],poly[i],poly[i+1]].map(([x,z])=>chart?chart(x,z):[x*.71,z*.69]);
   const ny=M.cross(M.sub(b,a),M.sub(c,a))[1];if(Math.abs(ny)<1e-9)continue;
   if(ny<0)g.tri(a,c,b,[tc[0],tc[2],tc[1]]);else g.tri(a,b,c,tc);
  }
 }
 const half=7.82,end=cz-half,panelX=[-2.43,1.68],halfPanel=1.22;
 const xGrid=[-40.9,-34.2,-27.5,-20.8,-14.1,-6.43,5.57,14.1,20.8,27.5,34.2,40.9],
  zGrid=[37.40,44.03,50.62,57.24,63.96,70.32,76.49,94.65],rows=[40.87,47.4,53.91,60.52,67.03,73.39];
 const acrossBand=z=>zGrid.some(v=>Math.abs(z-v)>.55&&Math.abs(z-v)<.91);
 // The UV along a polished ribbon follows the long stones as the ribbon
 // turns. Its neighbours retain the north-facing courses of the flamed field.
 function ribbonChart(dx,dz){
  dz+=dx*skew*.69/.71;
  const length=Math.hypot(dx,dz),u=dx/length,v=dz/length;
  return (x,z)=>{const run=(z+depthOffset(x))*.69;return [x*.71*u+run*v,-x*.71*v+run*u];};
 }
 const eastCourse=ribbonChart(1,0),northCourse=ribbonChart(0,1);
 function panel(x0,z0,x1,z1,t){
  const z=(z0+z1)/2;
  let chart;
  if(t===1)chart=acrossBand(z)?eastCourse:northCourse;
  if(t===3){
   const right=x0>0,row=rows.findIndex(v=>Math.abs(z-v)<1.25);
   const left=panelX[Number(right)]-halfPanel,front=rows[row]-1.25;
   const field=(rows.length-1-row)*2+Number(right);
   chart=(x,z)=>[2*field+(x-left)/(2*halfPanel),(z-front)/2.5];
  }
  surface([[x0,z0],[x1,z0],[x1,z1],[x0,z1]],t,chart);
 }
 const cuts=(min,max,values)=>[...new Set([min,max,...values.filter(v=>v>min&&v<max)])].sort((a,b)=>a-b);
 const xs=cuts(-52,52,[...xGrid.flatMap(v=>[v-.98,v-.58,v+.58,v+.98]),
  ...panelX.flatMap(v=>[v-halfPanel,v+halfPanel]),cx-half,cx+half]);
 const zs=cuts(30,105,[...zGrid.flatMap(v=>[v-.91,v-.55,v+.55,v+.91]),
  ...rows.flatMap(v=>[v-1.25,v+1.25]),end,cz+half]);
 function tone(x,z){
  if(Math.abs(x-cx)<half&&Math.abs(z-cz)<half)return -1;
  if(xGrid.some(v=>Math.abs(x-v)>.58&&Math.abs(x-v)<.98)||
     acrossBand(z))return 1;
  if(x>xGrid[5]+.98&&x<xGrid[6]-.98&&z<end){
   if(panelX.some(v=>Math.abs(x-v)<halfPanel)&&rows.some(v=>Math.abs(z-v)<1.25))return 3;
   return 2;
  }
  return 0;
 }
 for(let j=0;j+1<zs.length;j++){
  const lo=zs[j],hi=zs[j+1],z=(lo+hi)/2;let start=xs[0],last=tone((xs[0]+xs[1])/2,z);
  for(let i=1;i<xs.length;i++){
   const next=i===xs.length-1?-2:tone((xs[i]+xs[i+1])/2,z);
   if(next!==last){if(last>=0)panel(start,lo,xs[i],hi,last);last=next;start=xs[i];}
  }
 }
 // A double clipped-corner border turns around the inkstone. The first ring
 // has uncut corners and meets the grid remainder edge to edge.
 const ring=(h,cut)=>[[-h+cut,-h],[h-cut,-h],[h,-h+cut],[h,h-cut],[h-cut,h],[-h+cut,h],[-h,h-cut],[-h,-h+cut]]
  .map(([x,z])=>[cx+x,cz+z]);
 let prev=ring(half,0);
 for(const [h,cut,tone] of [[half,2.66,0],[half-.36,2.48,1],[6.31,1.96,0],[5.98,1.80,1]]){
  const next=ring(h,cut);
  for(let i=0;i<8;i++){
   const j=(i+1)%8,a=next[i],b=next[j];
   surface([prev[i],prev[j],b,a],tone,tone===1?ribbonChart((b[0]-a[0])*.71,(b[1]-a[1])*.69):null);
  }
  prev=next;
 }
 surface(prev,0);
 for(const [i,c] of ['#c8beb1','#696768','#b7aaa0','#c1b2a4'].entries())add('site-walk-hall-stone-'+i,surfaces[i],M.identity(),c,i===1||i===3?24:55);
 emitSpring(engine,r);emitHallPlantings(engine,at,r);
}
function fitHall(key,source,geometry){
 if(key==='v30-flat-roof-45-hall-wings'){
  // The older footprint roof ran straight through the photographed arcade.
  // Cut to the back glass while preserving every roof face outside this strip.
  const inv=M.inverse(source.subarray(0,16));
  const ring=[[-35,25.64],[35,25.64],[35,32],[-35,32]].map(q=>{
   const [x,z]=Y.AlumniSpring.world(...q),p=M.apply(inv,[x,0,z,1]);return [p[0],p[2]];
  });
  const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
  let v=Y.CampusTerrain.cutFootprint(new Float32Array(geometry.v),{bounds:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],cutPolygons:[ring]});
  if(Y.HallCourtRoof)v=Y.HallCourtRoof.aperture(v,source);
  const data=new Float32Array(source);data.set(M.color('#a59d8e'),16);
  const mesh={...geometry,v};return {geometry:mesh,data,count:1,spatial:Y.Visibility.prepare(data,mesh)};
 }
 if(key===hallKey){
  const g=new G.Geometry(),cube=G.box(),{width}=hallPiers;
  const spans=[-35,...pierAxes.flatMap(x=>[x-width/2,x+width/2]),35];
  for(let j=0;j<spans.length;j+=2){
   const a=spans[j],b=spans[j+1];
   for(let i=0;i<cube.v.length;i+=8)g.v.push((a+b)/2+cube.v[i]*(b-a),7.625+cube.v[i+1]*1.85,30.10+cube.v[i+2]*.70,...cube.v.slice(i+3,i+8));
  }
  const mesh={v:new Float32Array(g.v)};
  return {geometry:mesh,data:source,count:1,spatial:Y.Visibility.prepare(source,mesh)};
 }
 if(key==='hall-octagon-proportion178-glass'){
  // The old fan winds toward the inside despite its outward normals. At
  // the plaza this made the shader use grazing reflection even head-on.
  const corners=new Map(),v=geometry.v,cy=22.2;
  for(let j=0;j<v.length;j+=8)corners.set(v[j]+','+v[j+1],[v[j],v[j+1],v[j+2]]);
  if(corners.size!==8||source.length!==28||source[21]!==45)throw Error('Review the tower window outline');
  const oct=[...corners.values()].sort((a,b)=>Math.atan2(a[1]-cy,a[0])-Math.atan2(b[1]-cy,b[0]));
  const outer=[];
  for(let j=0;j<oct.length;j++){
   const a=oct[j],b=oct[(j+1)%8];outer.push(a);
   // Insert the intersection of each mitre with a diagonal of the square.
   if(Math.abs(a[0]-b[0])>.1&&Math.abs(a[1]-b[1])>.1)outer.push(a.map((x,k)=>(x+b[k])/2));
  }
  const inner=outer.map(([x,y,z])=>{
   const scale=towerLightHalf/Math.max(Math.abs(x),Math.abs(y-cy));
   return [x*scale,cy+(y-cy)*scale,z];
  });
  const pane=new G.Geometry();
  for(let i=0;i<outer.length;i++){
   const j=(i+1)%outer.length;pane.quad(outer[i],outer[j],inner[j],inner[i],[0,0,1]);
  }
  const g={v:new Float32Array(pane.v)},data=new Float32Array(source);
  data.set(M.color('#202d2e'),16);data[19]=5;
  return {data,geometry:g,count:1,spatial:Y.Visibility.prepare(data,g)};
 }
 if(key==='hall45-band151-plaque'){
  const data=new Float32Array(source);
  if(data.length!==28||data[20]!==14||data[21]!==45)throw Error('Review the Centennial Hall plaque backing');
  for(const k of [0,1,2])data[k]*=.836;
  return {data,geometry,count:1,spatial:Y.Visibility.prepare(data,geometry)};
 }
 if(key!=='hall45-entry-box')return null;
 const data=new Float32Array(source.length),wscale=(52-.15)/73;
 let written=0,baseCount=0,glassCount=0,beamCount=0,piers=0;
 const origin=Y.AlumniSpring.world(0,0),ex=Y.AlumniSpring.world(1,0),ux=ex[0]-origin[0],uz=ex[1]-origin[1];
 for(let i=0;i<source.length;i+=28){
  const width=Math.hypot(source[i],source[i+2])/wscale,mat=source[i+20],hall=source[i+21]===45;
  // The two old boxes represented a fountain on the first paving bay.
  // Preserve every other instance, with its original order and identity.
  if(hall&&close(width,17)&&mat===10&&close(source[i+5],1.07*.99788)){baseCount++;continue;}
  if(hall&&close(width,16.5)&&mat===5&&source[i+5]<.07){glassCount++;continue;}
  data.set(source.subarray(i,i+28),written);
  if(hall&&mat===5&&close(width,67)&&close(source[i+5],10.54*.99788)){
   const extra=(hallPiers.head+.14-11.20)*source[i+5]/10.54;
   data[written+5]+=extra;data[written+13]+=extra/2;
  }
  if(hall&&mat===10&&close(width,.44)&&close(source[i+5],11.24*.99788)){
   const x=((source[i+12]-origin[0])*ux+(source[i+14]-origin[1])*uz)/(ux*ux+uz*uz);
   const axis=Math.round(x/8)*8,shift=Math.sign(x-axis)*(hallPiers.offset-.42);
   if(!close(Math.abs(x-axis),.42))throw Error('Review the axes of the paired Hall piers');
   const depth=hallPiers.front-hallPiers.back,dz=(hallPiers.front-depth/2-30.10)/.70;
   for(let k=0;k<3;k++){
    data[written+12+k]+=source[i+k]*shift/.44+source[i+8+k]*dz;
    data[written+k]*=hallPiers.width/.44;data[written+8+k]*=depth/.70;
   }
   data[written+20]=62;data.set(M.color('#d1c6ba'),written+16);
   piers++;
  }
  if(hall&&close(width,70)&&mat===14&&close(source[i+5],3.1*.99788)){
   const sy=source[i+5]/3.1,top=source[i+13]+(.06*sy);
   data[written+5]=(12.26-hallPiers.head)*sy;data[written+13]=top-data[written+5]/2;beamCount++;
  }
  written+=28;
 }
 if(baseCount!==1||glassCount!==1||beamCount!==1||piers!==16)throw Error('Review the Centennial Hall entry solids');
 const fit=data.subarray(0,written);
 return {data:fit,geometry,count:written/28,spatial:Y.Visibility.prepare(fit,geometry)};
}
// Both street photographs show the rear cornice immediately above the entry
// face. Use the same footprint and roof pitches as the prepared three-wing model.
function fitWestWing(key,source,geometry,profile){
 const h=Y.StudentCenterSouth46.heights,data=new Float32Array(source);
 const roof=/^studentcenter46-west-(?:hip|tile-lines|ridge-|soffit|ceiling)/.test(key);
 const base=key.includes('-above-atrium-')?h.glass:key.includes('-upper-masonry-')?h.wingEave:h.entrance;
 const scale=roof?(profile.westRidge-profile.westEave)/(h.westRidge-h.westEave)
                 :(profile.westEave-base)/(h.westEave-base);
 const from=roof?h.westEave:base,to=roof?profile.westEave:base;
 for(let i=0;i<data.length;i+=28){
  // Keep the existing stone base below the entrance floor.
  if(!roof&&data[i+13]<base)continue;
  for(const k of [1,5,9])data[i+k]*=scale;
  data[i+13]=to+(data[i+13]-from)*scale;
 }
 return {data,geometry,count:data.length/28,spatial:Y.Visibility.prepare(data,geometry)};
}
function emit(engine,hallFrame){
 emitStudent(engine);emitHall(engine,hallFrame||engine.buckets?.get(hallKey)?.instances);
}
Y.CentralLandmarks={emit,fitHall,fitMainBridge,fitSunEntrance,fitTabletWing,tabletWingKeys,fitWestWing,hallKey,towerSlots,plaque};
})(YY);
