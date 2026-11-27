/* East bank of Weixiu Garden. Dimensions and centre follow Overture's East
 * Asian Buildings record. See DATA_LICENSE.md for the map data attribution. */
(function(Y){'use strict';
 const id=1347,centre=[-505.415545,-272.245439],width=4.23603,length=12.70237;
 const sourceId='697abb7a-6758-4369-be56-0fcf08e520ca',eave=3,ridge=3.8,overhang=.18;
 const road=Y.CAMPUS.features.find(f=>f.properties.id==='way/1150087265');
 const points=road.geometry.coordinates,a=points[points.length-1],b=points[points.length-2];
 const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),s=dx/len,c=dz/len;
 const station=Math.max(0,Math.min(len,(centre[0]-a[0])*s+(centre[1]-a[1])*c));
 const approach=[a[0]+s*station,a[1]+c*station];
 function world(u,v){return [centre[0]+u*c+v*s,centre[1]-u*s+v*c];}
 function polygon(inset){
  const u=width/2-inset,v=length/2-inset;
  return {type:'Polygon',coordinates:[[world(-u,-v),world(-u,v),world(u,v),world(u,-v),world(-u,-v)]]};
 }
 const geometry=polygon(0),wallGeometry=polygon(overhang),ring=geometry.coordinates[0];
 const xs=ring.map(p=>p[0]),zs=ring.map(p=>p[1]);
 const refs=[{title:'东亚建筑轮廓数据 · Shi 等',url:'https://doi.org/10.5281/zenodo.8174931'},
  {title:'北京大学 · 蔚秀园园史',url:'https://news.pku.edu.cn/info/2901/819941.htm'}];
 const feature={type:'Feature',geometry,properties:{id:'site/weixiu-east-range',pickId:id,sourceId,kind:'building',category:'园林',
  name:'蔚秀园东岸长屋',label:'蔚秀园东岸长屋',aliases:['蔚秀园长屋','东岸长屋'],centre,
  bounds:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],height:ridge,displayRadius:9,
  walkApproach:{p:approach,yaw:Math.atan2(centre[0]-approach[0],approach[1]-centre[1]),pitch:.05},routeApproach:a,
  localOrigin:{id:road.properties.pickId,label:'蔚秀园东岸园路南端',p:points[0]},
  summary:'这座灰色双坡长屋在蔚秀园东岸，沿东岸园路从南向北走，经过长屋后到达园路北端。',
  scopeNote:'开放建筑面约长12.7米、宽4.2米。2020、2022、2025及2026年的影像均可见双坡屋盖。模型檐高3.0米、脊高3.8米，墙位按低层体量估计。单栋旧称和用途未查明。',
  heightSource:'按低层体量估计，檐高3.0米、脊高3.8米',source:'East Asian Buildings，经 Overture Maps 2026-11-18 发布；北京大学园史',
  envelopeMetres:[length,width],footprintSource:'东亚建筑开放数据（Overture Maps）',
  tags:{building:'yes'},publicReferences:refs,references:refs}};
 const existing=Y.CAMPUS.features.find(f=>f.properties.id===feature.properties.id);
 if(!existing){
  if(Y.CAMPUS.features.some(f=>f.properties.pickId===id))throw Error('Weixiu east range picking identifier already in use');
  Y.CAMPUS={...Y.CAMPUS,features:[...Y.CAMPUS.features,feature]};
 }
 function emit(engine){
  const roof=new Y.Geo.Geometry(),wall=new Y.Geo.Geometry(),w=width/2,l=length/2;
  const north=[0,ridge,-l],south=[0,ridge,l];
  roof.quad([-w,eave,-l],[-w,eave,l],south,north);
  roof.quad(north,south,[w,eave,l],[w,eave,-l]);
  const u=w-overhang,v=l-overhang,top=eave+(ridge-eave)*overhang/w;
  const corners=[[-u,-v],[-u,v],[u,v],[u,-v]];
  for(let i=0;i<4;i++){
   const [x,z]=corners[i],[x1,z1]=corners[(i+1)%4];
   wall.quad([x,-.04,z],[x1,-.04,z1],[x1,top,z1],[x,top,z]);
  }
  wall.tri([-u,top,v],[u,top,v],[0,ridge,v]);
  wall.tri([u,top,-v],[-u,top,-v],[0,ridge,-v]);
  // Both native lawn surfaces are local terrain + .08 m. CampusTerrain places
  // the centre on the TIN once, and the 4 cm foot overlaps its slight grade.
  const m=Y.M.transform([centre[0],.08,centre[1]],[1,1,1],Math.atan2(s,c));
  engine.add('weixiu-east-range-roof',roof,m,'#65635e',[2,id,0,.77]);
  engine.add('weixiu-east-range-envelope',wall,m,'#928c81',[1,id,0,.8]);
 }
 Y.WeixiuEastRange={feature:existing||feature,wallGeometry,emit};
})(YY);
