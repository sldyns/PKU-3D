/* Boya Pagoda, four diagonal first-storey lattice windows.
   The Palace Museum Journal 2024/8, p.33, figure 15.2 (author's photograph).
   Width and depth are fitted. The new casing meets the sill of the previous panel. */
(function(Y){'use strict';
const owner=96,width=1.55,height=1.39;
function indices(rows){
 const matches=[];
 for(let i=0;i<rows.length;i+=28){
  if(rows[i+21]===owner&&rows[i+20]===24&&Math.abs(rows[i+23]-.62)<.00001&&
     Math.abs(rows[i+5]-2.66)<.0001&&Math.abs(rows[i+16]-170/255)<.0001&&
     Math.abs(rows[i+17]-163/255)<.0001&&Math.abs(rows[i+18]-144/255)<.0001)matches.push(i);
 }
 if(matches.length&&matches.length!==4)throw Error('Review the Boya Pagoda first-storey windows');
 return matches;
}
function frame(rows,i){
 const m=Y.M.identity();
 for(const j of [0,4,8]){
  const n=Math.hypot(rows[i+j],rows[i+j+1],rows[i+j+2]);
  for(let k=0;k<3;k++)m[j+k]=rows[i+j+k]/n;
 }
 m[12]=rows[i+12];m[13]=rows[i+13]-(rows[i+5]-height)/2;m[14]=rows[i+14];return m;
}
function fit(rows,geometry,spatial,previous){
 const src=previous?.data||rows,slots=indices(src);
 if(!slots.length)return previous;
 const data=previous?.data||new Float32Array(src);
 const bounds=previous?.spatial||(spatial?new Float32Array(spatial):Y.Visibility.prepare(src,geometry));
 for(const i of slots){
  const m=frame(src,i),thin=Y.M.multiply(m,Y.M.transform([0,0,-.010],[width-.13,height-.13,.020]));
  data.set(thin,i);data.set(Y.M.color('#596361'),i+16);
  bounds.set(Y.Visibility.prepare(data.subarray(i,i+28),geometry),i/28*5);
 }
 return {geometry,data,count:data.length/28,spatial:bounds};
}
function geometry(){
 const g=new Y.Geo.Geometry();
 // The outer opening returns to a smaller, recessed timber sash. Only the
 // front, reveal and exposed edges need faces against the existing concrete.
 const ring=(w,h,z)=>[[-w/2,-h/2,z],[w/2,-h/2,z],[w/2,h/2,z],[-w/2,h/2,z]];
 const outer=ring(width,height,.145),lip=ring(width-.072,height-.072,.145);
 const foot=ring(width-.16,height-.17,.020),rim=ring(width-.19,height-.20,.020);
 const rear=ring(width,height,-.020);
 for(let i=0;i<4;i++){
  const j=(i+1)%4;
  g.quad(outer[i],outer[j],lip[j],lip[i]);
  g.quad(lip[i],lip[j],foot[j],foot[i]);
  g.quad(foot[i],foot[j],rim[j],rim[i]);
  g.quad(rear[i],rear[j],outer[j],outer[i]);
 }
 // Keep thin crossbars and pane boundaries edge-to-edge with the
 // vertical stiles. No coincident triangles at intersections or alpha cutout.
 function strip(x0,x1,y0,y1,z){
  const a=[x0,y0,z],b=[x1,y0,z],c=[x1,y1,z],d=[x0,y1,z];
  g.quad(a,b,c,d);
  for(const [lo,hi] of [[a,b],[b,c],[c,d],[d,a]])g.quad([lo[0],lo[1],.002],[hi[0],hi[1],.002],hi,lo);
 }
 const w=width-.19,h=height-.20,stiles=[[-w/2,-w/2]];
 for(let j=1;j<6;j++){
  const x=-w/2+w*j/6,half=j===3?.030:.011;
  stiles.push([x-half,x+half]);strip(x-half,x+half,-h/2,h/2,j===3?.060:.043);
 }
 stiles.push([w/2,w/2]);
 for(let i=0;i<6;i++)for(let j=1;j<5;j++){
  const y=-h/2+h*j/5;strip(stiles[i][1],stiles[i+1][0],y-.010,y+.010,.030);
 }
 return g;
}
function emit(engine,rows){
 if(!rows)return;
 const slots=indices(rows);if(!slots.length)return;
 const g=geometry();
 for(const i of slots)engine.add('boya-first-storey-lattice',g,frame(rows,i),'#864a43',[24,owner,0,.62]);
}
Y.BoyaWindows={emit,fit};
})(YY);
