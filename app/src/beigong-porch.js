/* The 2021 conservation photograph shows a shallow hood on two slim posts in
 * the middle bay of Beigong's west facade. Coordinates below are metres from
 * the west door. Its threshold remains the upper landing of the short flight. */
(function(Y){
'use strict';
const O=[-313.46021,-146.81154],U=[.015488,.999880],V=[-.999880,.015488];
// The site pass runs before the building's rigid 0.82 m terrain lift.
const ground=.82,sill=2.59765,oldHalf=1.82010,half=1.335,height=3.00,wallV=-.39265;
const doors=new Set(['frame','panels','hardware','lattice','glass','relief','return','floor']
 .map(part=>'office105-entry163-'+part));
const post='v30-cyl16_1',box='v30-box',diamond='v30-v9-painted-diamond';
const handles=key=>doors.has(key)||key===box||key===post||key===diamond;
function axis(row,a){return (row[12]-O[0])*a[0]+(row[14]-O[1])*a[1];}
function moved(row,u,y,v,width=1,rise=1,depth=1){
 const m=new Float32Array(row);
 for(let k=0;k<3;k++){m[k]*=width;m[4+k]*=rise;m[8+k]*=depth;}
 const du=u-axis(row,U),dv=v-axis(row,V);
 m[12]+=du*U[0]+dv*V[0];m[13]=y-ground;m[14]+=du*U[1]+dv*V[1];return m;
}
const near=(a,b)=>Math.abs(a-b)<.013;
function fit(key,rows,spatial,geometry){
 if(!handles(key))return null;
 let data,bounds;
 for(let i=0;i<rows.length;i+=28){
  if(rows[i+21]!==105)continue;
  const row=rows.subarray(i,i+28),u=axis(row,U),v=axis(row,V),y=row[13]+ground;
  const width=Math.hypot(row[0],row[2]),part=row[23];
  let m;
  if(doors.has(key)&&near(width,1.13755)){
   // Scale all eight layers about the top of the sill, including the two
   // asymmetric pulls, the transom, the glazing, the deep returns and floor.
   const sy=height/(4.065*row[5]);
   m=moved(row,u,sill+(y-sill)*sy,v,half/oldHalf,sy);
  }else if(key===post&&near(Math.abs(u),3.754)&&near(y,2.563)&&near(v,1.412)){
   m=moved(row,Math.sign(u)*1.58,sill,.55,.15/width,3.38/row[5],.15/Math.hypot(row[8],row[10]));
  }else if(key===box&&near(u,0)&&near(width,5.688)&&near(v,.0835)&&near(y,2.518)){
   m=moved(row,u,y,v,3.72/width);
  }else if(key===box&&near(v,.602)&&near(y,7.761)&&near(width,8.645)&&near(part,1.05)){
   // Projecting cap of the small hood, separate from the upper-storey bay.
   m=moved(row,0,6.82,.015,3.92/width,.53/row[5],1.85/Math.hypot(row[8],row[10]));
  }else if(Math.abs(u)<4.25&&row[20]===20&&v>1.89&&v<2.07&&y>7.19&&y<7.89&&part>=1.44&&part<=1.51){
   // Retain the individual coloured rails and lozenges on the recessed beam.
   const motif=key===diamond||near(part,1.50);
   m=moved(row,(u-(motif?.626:0))*.45,5.89+(y-7.542)*.70,.48+(v-1.913)*.9,.45,.70,.9);
  }else if(key===box&&Math.abs(u)<4.35&&v>1.47&&v<1.63&&y>6.80&&y<7.43&&part>=1.39&&part<=1.61){
   // Five painted bracket sets at the small porch, including their outer tips.
   m=moved(row,u*.427,5.99+(y-6.825)*.73,.56+(v-1.495)*.85,.427,.73,.85);
  }
  if(!m)continue;
  data??=new Float32Array(rows);bounds??=new Float32Array(spatial);
  data.set(m,i);bounds.set(Y.Visibility.prepare(m,geometry),i/28*5);
 }
 return data?{data,spatial:bounds,geometry,count:data.length/28}:null;
}
function emit(engine){
 const frame=Y.M.identity();frame[0]=U[0];frame[2]=U[1];frame[8]=V[0];frame[10]=V[1];frame[12]=O[0];frame[13]=-ground;frame[14]=O[1];
 const add=(suffix,g,colour,mat,part)=>engine.add('beigong105-porch-'+suffix,g,frame,colour,[mat,105,0,part]);
 const plaster=new Y.Geo.Geometry();
 function panel(g,x0,y0,x1,y1,z){
  g.quad([x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]);
 }
 // Restore the exact old west wall plane up to the narrowed door jambs and
 // lintel. The original recess and closed door retain their original depths.
 for(const [a,b] of [[-oldHalf,-half],[half,oldHalf]])panel(plaster,a,sill,b,6.646,wallV);
 panel(plaster,-half,sill+height,half,6.646,wallV);
 add('infill',plaster,'#d2d0c3',24,.50);
 const apron=new Y.Geo.Geometry(),scrolls=new Y.Geo.Geometry(),paint=new Y.Geo.Geometry(),cube=Y.Geo.box();
 function solid(g,x,y,z,w,h,d){
  for(let i=0;i<cube.v.length;i+=8)g.v.push(x+w*cube.v[i],y+h*cube.v[i+1],z+d*cube.v[i+2],...cube.v.slice(i+3,i+8));
 }
 // The cornice, recessed panel faces, finials and paired scrolls are visible
 // immediately below the upper windows. Number and depth of repeats are fitted.
 const span=3.76,bay=span/6;
 solid(apron,0,6.49,.91,3.90,.095,.12);
 solid(apron,0,6.98,.92,3.94,.07,.11);
 solid(apron,0,7.07,.925,3.99,.07,.13);
 solid(apron,0,6.235,.878,span,.44,.10);
 for(let i=0;i<=6;i++){
  const x=-span/2+i*bay,w=.042;
  solid(apron,x,6.223,.915,2*w,.47,.095);
  const p=[[x-w,5.99,.962],[x+w,5.99,.962],[x+w*.68,5.935,.962],[x,5.87,.962],[x-w*.68,5.935,.962]];
  for(let j=1;j+1<p.length;j++)apron.tri(p[0],p[j+1],p[j]);
 }
 function ribbon(a,b,g=scrolls,z=.93,w=.024){
  const dx=b[0]-a[0],dy=b[1]-a[1],s=w/(2*Math.hypot(dx,dy)),nx=-dy*s,ny=dx*s;
  g.quad([a[0]-nx,a[1]-ny,z],[b[0]-nx,b[1]-ny,z],[b[0]+nx,b[1]+ny,z],[a[0]+nx,a[1]+ny,z]);
 }
 for(let i=0;i<6;i++){
  const x=-span/2+(i+.5)*bay,edge=bay/2-.055;
  panel(scrolls,x-edge,6.408,x+edge,6.429,.93);
  for(const s of [-1,1]){
   panel(scrolls,x+s*edge-.009,6.048,x+s*edge+.009,6.429,.93);
   let a=[x,6.056];
   for(let j=0;j<=16;j++){
    const angle=Math.PI+j*Math.PI*1.68/16,r=.115-j*.0046;
    const b=[x+s*(.117+r*Math.cos(angle)),6.24+r*Math.sin(angle)];
    ribbon(a,b);a=b;
   }
  }
 }
 // The higher, pale blue field is visible across the hood in the repair photo.
 // Outline its centre cartouche and the paired C scrolls in the side fields.
 const front=.943,cy=6.75,hh=.118;
 solid(apron,0,cy,.928,3.82,.31,.022);
 for(const s of [-1,1]){
  const contour=[[0,cy+hh],[.61*s,cy+hh],[.71*s,cy],[.61*s,cy-hh],[0,cy-hh]];
  for(let k=1;k<contour.length;k++)ribbon(contour[k-1],contour[k],paint,front,.014);
  for(const direction of [-1,1]){
   let a=[s*1.68,cy];
   for(let k=0;k<=26;k++){
    const t=k/26,angle=direction*(Math.PI*.19+t*Math.PI*2.1);
    const b=[s*(1.18+(.30-.23*t)*Math.cos(angle)),cy+(.083-.055*t)*Math.sin(angle)];
    ribbon(a,b,paint,front,.012);a=b;
   }
  }
 }
 add('apron',apron,'#dadbd0',10,.81);add('scrolls',scrolls,'#648e87',20,.83);
 add('cornice-paint',paint,'#91adb6',20,.83);
}
Y.BeigongPorch={handles,fit,emit};
})(YY);
