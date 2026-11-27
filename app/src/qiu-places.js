/* Place records around the Qiudeba gymnasium. */
(function(Y){'use strict';
 const north=Y.CAMPUS.features.find(f=>f.properties.id==='node/380742837').properties;
 north.label='邱门（邱德拔北广场东侧）';
 north.aliases=[...new Set([...(north.aliases||[]),north.name,'邱德拔北广场东侧'])];
 north.architecture={...north.architecture,summary:'中关村北大街西侧，银灰色伸缩门接在邱德拔北广场东边的围栏之间。'};
 const south=Y.CAMPUS.features.find(f=>f.properties.id==='node/10729924621').properties;
 south.references=[...south.references,{title:'燕园大厦门外卖快递空间 · 北京大学房地产管理部 · 2026-09-18',url:'https://fdcb.pku.edu.cn/gzdt/bmdt/15b12a76e03e4f7580c36d4b93c6ed18.htm'}];
 const stadium=Y.CAMPUS.features.find(f=>f.properties.pickId===40)?.properties;
 if(stadium){
  stadium.aliases=[...new Set([...(stadium.aliases||[]),stadium.label,'北京大学体育馆'])];
  stadium.label='邱德拔体育馆';
  stadium.architecture={...stadium.architecture,summary:'从北广场登四十级石阶，两跑之间设有整宽的休息平台。入口玻璃和馆名在阶顶。'};
  stadium.scopeNote='楼身轮廓沿用地图。北梯平面参照三期卫星影像，踏步高度、平台进深和门廊细部为影像拟合。';
  stadium.references=[...(stadium.references||[]),{title:'四十级台阶 · 北大新闻网',url:'https://news.pku.edu.cn/xwzh/711a1a6a01b34b9f9970260eb974e793.htm'}];
 }
 const plaza=Y.CAMPUS.features.find(f=>f.properties.pickId===846)?.properties;
 if(plaza){
  plaza.architecture={...plaza.architecture,summary:'理科五号楼东侧的石铺通道通往体育馆北广场。两道深色纵带沿通道延伸，阶前铺面带有折纹。'};
  plaza.scopeNote='铺面范围和纹样依据卫星影像与校方照片拟合。临时停车设施随使用安排变化。';
 }

 const garden=Y.CAMPUS.features.find(f=>f.properties.id==='precinct/78');
 if(garden){
  // OSM way/880624098 is the present compound wall. The old estate was larger.
  const ring=[[366.314,450.589],[368.500,494.015],[394.412,492.727],[392.234,449.301],[366.314,450.589]];
  garden.geometry={type:'Polygon',coordinates:[ring]};
  const p=garden.properties;
  p.bounds=[366.314,449.301,394.412,494.015];
  p.centre=[380.363,471.658];
  p.precinctOutline=true;
  p.frontAngle46=-.96;
  // The western facade faces the crossing road. Aim between the red doorway and white statue.
  const facade={target:[367.10,2.05,476.64],bounds:[365.48,0,471.7,369.1,5.10,481.6],yaw:-.89,elevation:.18};
  p.focusObservation46=facade;p.frontObservation46=facade;
  const look=(point,target)=>({p:point,yaw:Math.atan2(target[0]-point[0],point[1]-target[1]),pitch:.035});
  p.westRoadView={
   landscape:look([358.0,476.713],[367.10,476.65]),
   portrait:{p:[348.168,487],yaw:1.078509,pitch:.035}
  };
  p.footprintSource='OpenStreetMap 具名院墙，北京大学房管部文物资料';
  p.url='https://www.openstreetmap.org/way/880624098';
  p.scopeNote='地图沿现存院墙标出两进合院。清代园地范围更广。老子塑像位于院外，可单独选看。';
  p.architecture={...p.architecture,summary:'第四教学楼以东、邱德拔体育馆以西，治贝子园的灰砖院落沿南北轴线展开。2024 年修缮后，这里重新用作会议场所，设有北厅、中厅和南厅。'};
  p.publicReferences=[
   {title:'北京大学房管部 · 治贝子园',url:'https://fdcb.pku.edu.cn/yyww/wwxx/1d0478eae08a43408631fa4d44533fac.htm'},
   {title:'北京大学 · 会议场所交付与院落实景',url:'https://news.pku.edu.cn/info/7921/2809061.htm'}
  ];
  p.references=[...p.publicReferences,{title:'北京大学 · 2025 年燕园文物巡查',url:'https://news.pku.edu.cn/info/7921/2791741.htm'}];
  // The west-road junction faces the photographed door. Keep the walker on this mapped road.
  const stop=[364.247,476.338];
  p.routeOrigin=p.routeApproach=stop;
  p.walkApproach={p:stop,yaw:Math.atan2(367.571-stop[0],stop[1]-475.564),pitch:.15};
 }
})(YY);
