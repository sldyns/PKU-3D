/* North entrance, December 2023. The end gaps between the eight louver bays
 * expose the stone surround. The curtain below has 24 glazed lights above
 * three darker courses, with two pale lights left at either end. */
(function(Y){'use strict';
let louverBays;
function louverGeometry(key){
 if(key!=='v30-qiu36-front-louver'&&key!=='v30-qiu36-louver-shadow')return null;
 if(louverBays)return louverBays;
 const count=8,gapFraction=.12,pitch=1/(count-gapFraction),width=pitch*(1-gapFraction);
 const cube=Y.Geo.box().v,g=new Y.Geo.Geometry();
 for(let bay=0;bay<count;bay++){
  const left=-.5+bay*pitch;
  for(let i=0;i<cube.length;i+=8){
   g.v.push(left+(cube[i]+.5)*width,...cube.slice(i+1,i+8));
  }
 }
 louverBays=g;
 return g;
}
function upperGlass(add,door){
 const glass='qiu-north-upper-glass',joints='qiu-north-glazing-joints';
 const bottom=11.26,height=4.74,width=46,light=width/24,central=20*light;
 const darkHeight=height*.59,head=bottom+height,division=bottom+darkHeight;
 const pane=(x,y,w,h,colour)=>add(glass,x,door-.01,y,w,h,.14,colour,28);
 const bar=(x,y,w,h,depth,front,colour)=>add(joints,x,door-front,y,w,h,depth,colour,37);
 // Four abutting opaque glass fills partition exactly the original envelope.
 pane(0,(division+head)/2,width,head-division,'#718993');
 pane(0,bottom+darkHeight/2,central,darkHeight,'#445d66');
 for(const side of [-1,1])pane(side*(width/2-light),bottom+darkHeight/2,2*light,darkHeight,'#87928e');
 for(let i=1;i<24;i++)bar(-width/2+i*light,bottom+height/2,.047,height,.07,.10,'#797f7e');
 // The side lights have flush joints. Only the central bays have projecting
 // metal lips. Keep the two surfaces in distinct depth planes at crossings.
 for(let course=0;course<=3;course++){
  const y=bottom+course*darkHeight/3;
  bar(0,y,central,.075,.20,.17,'#b6bdb6');
  for(const side of [-1,1])bar(side*(width/2-light),y,2*light,.045,.065,.125,'#838e8d');
 }
 bar(0,head,width,.065,.08,.115,'#bfc9c7');
}
Y.QiuNorthFacade={louverGeometry,upperGlass};
})(YY);
