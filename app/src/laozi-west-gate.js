/* Register the historic west-road views to the present compound wall. */
(function(Y){'use strict';
 const source=[370.70382755830445,500.46570648688606],centre=[366.258,479.078];
 // Rounded fit to the three visible plinth arrises in the 2013 west-road views.
 const width=1.35,depth=.78,plinth=1.18,rotation=-84*Math.PI/180;
 const cs=Math.cos(rotation),sn=Math.sin(rotation);
 const world=(u,v)=>[centre[0]+cs*u+sn*v,centre[1]-sn*u+cs*v];
 const corners=[world(-width/2,-depth/2),world(width/2,-depth/2),world(width/2,depth/2),world(-width/2,depth/2)];
 const footprint={type:'Polygon',coordinates:[[...corners,corners[0]]]};
 // The two eastern corners are on the rendered campus-land surface. The western
 // edge overlaps the slightly higher roadway. Set the rigid stone base into both.
 function datum(height){return Math.min(height(...corners[0]),height(...corners[1]))+.02;}
 // Raw local figure starts at 0.49 m, inclusive of the heritage generator's
 // 0.10 m lift. Preserve the head, hair and beard together by a similarity.
 const feet=.49,neck=1.70,headScale=.90,bodyWidth=.83;
 const stretch=(2.40-(2.26-neck)*headScale)/neck;
 function fitRow(key,data,i){
  let sx=bodyWidth,sy=stretch,sz=bodyWidth;
  let y=plinth+.10+(data[i+13]-feet)*sy;
  if(key==='box'){
   sx=width/1.62;sy=plinth/.16;sz=depth/1.35;y=.10+plinth/2;
   const stone=Y.M.color('#c8c8bf');
   data.set(stone,i+16);
  }else if(key==='lao34-beard'||key==='sphereSmooth'&&data[i+13]>2.25||
           key==='cyl8_1'&&data[i+13]>1.90){
   sx=headScale;sy=headScale;sz=headScale;
   y=plinth+.10+neck*stretch+(data[i+13]-feet-neck)*headScale;
  }
  const x=(data[i+12]-source[0])*sx,z=(data[i+14]-source[1])*sz;
  data[i+12]=centre[0]+cs*x+sn*z;data[i+13]=y;data[i+14]=centre[1]-sn*x+cs*z;
  for(const offset of [0,4,8]){
   const x=data[i+offset]*sx,z=data[i+offset+2]*sz;
   data[i+offset]=cs*x+sn*z;data[i+offset+1]*=sy;data[i+offset+2]=-sn*x+cs*z;
  }
 }
 const f=Y.CAMPUS?.features.find(f=>f.properties.pickId===1116&&f.properties.id==='node/8190814095');
 if(f){
  f.geometry=footprint;
  const p=f.properties,x=corners.map(q=>q[0]),z=corners.map(q=>q[1]);
  p.focusObservation46={target:[366.84,1.53,477.85],bounds:[365.48,0,473.9,368.5,4.76,480.06],yaw:-.89,elevation:.13};
  p.frontObservation46=p.focusObservation46;
  p.centre=centre;p.rotation=rotation;p.bounds=[Math.min(...x),Math.min(...z),Math.max(...x),Math.max(...z)];
  p.width=width;p.height=3.58;p.heightSource='街景与北大影片拟合，含台座约 3.6 米';
  p.footprintSource='校方院门实景、四处西路街景与公开院墙';
  p.scopeNote='像在治贝子园西门南侧，面向邱德拔路。模型据院墙和街景照片定位，沿墙方向约有 3 米误差。早期地图将像标在这里东南约 22 米处。';
  p.architecture={...p.architecture,summary:'汉白玉老子像立在西门外的长方形高台座上。从邱德拔路看去，像在朱门右侧。台座和全身比例依据街景与北大影片估计。'};
  const refs=[{title:'北京大学 · 燕园风物：治贝子园与农园（2024）',url:'https://www.youtube.com/watch?v=7FP6n9sLlXM&t=114s'},{title:'北京大学房管部 · 治贝子园与老子像',url:'https://fdcb.pku.edu.cn/yyww/wwxx/1d0478eae08a43408631fa4d44533fac.htm'},{title:'北京大学 · 治贝子园西侧道路实景',url:'https://news.pku.edu.cn/info/7921/2809061.htm'}];
  p.publicReferences=refs;p.references=[...refs,...p.references||[]];
  const look=(point,target)=>({p:point,yaw:Math.atan2(target[0]-point[0],point[1]-target[1]),pitch:.02});
  p.westRoadView={
   landscape:look([360.3,476.575],[366.8,477.66]),
   portrait:{p:[348.168,487],yaw:1.078509,pitch:.035}
  };
  const road=[364.247,476.338];
  p.walkApproach={p:road,yaw:Math.atan2(centre[0]-road[0],road[1]-centre[1]),pitch:-.055};
 }
 Y.LaoziWestGate={footprint,datum,fitRow};
})(YY);
