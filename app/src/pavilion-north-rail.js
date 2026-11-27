/* Low timber rail visible between the north pavilion columns in November.
   The field is open fretwork. Dimensions and the obscured returns are fitted. */
(function(Y){'use strict';
function emit(engine){
 const centre=Y.Landscape42.hill,deck=Y.Landscape42.elevation(...centre)+.50;
 const yaw=.02,c=Math.cos(yaw),s=Math.sin(yaw),z=-2.58;
 const wood=Y.Geo.box(),green='#49715e',red='#894b43';
 function timber(left,right,bottom,top,depth,color){
  const x=(left+right)/2,origin=[centre[0]+x*c+z*s,deck+(bottom+top)/2,centre[1]-x*s+z*c];
  engine.add('pavilion390-north-rail',wood,Y.M.transform(origin,[right-left,top-bottom,depth],yaw),color,[6,390,0,0]);
 }
 const west=-1.57,divider=1.64,east=2.43;
 timber(west,east,.345,.393,.15,green);
 timber(west,east,.301,.345,.087,red);
 timber(west,east,.012,.049,.079,red);
 for(const x of [west+.023,divider,east-.023])timber(x-.023,x+.023,.049,.301,.070,red);
 // Slim green battens turn back into the field, leaving light visible
 // between the three horizontal rows. Red jambs close the panels.
 function fret(a,b){
  const l=a+.018,r=b-.018,lo=.049,hi=.301;
  timber(l-.010,l+.010,lo,hi,.035,green);
  timber(r-.010,r+.010,lo,hi,.035,green);
  const turn=l+.76*(r-l),short=l+.20*(r-l);
  timber(l+.010,r-.010,.218,.234,.035,green);
  timber(l+.010,turn+.009,.155,.171,.035,green);
  timber(short-.009,r-.010,.092,.108,.035,green);
  timber(turn-.009,turn+.009,.171,.218,.035,green);
  timber(short-.009,short+.009,.049,.092,.035,green);
 }
 const a=west+.046,b=divider-.023,bay=(b-a)/3;
 for(let i=0;i<3;i++)fret(a+i*bay,a+(i+1)*bay);
 fret(divider+.023,east-.046);
}
Y.PavilionNorthRail={emit};
})(YY);
