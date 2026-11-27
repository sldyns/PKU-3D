/* The Department of Philosophy's September 2025 photograph shows three
   exposed risers between the retained west portal and the flagged forecourt.
   Distances are fitted to the existing 6.50 m front-column spacing. */
(function(Y){'use strict';
const owner=294,origin=[170.86269772,-354.35745923],yaw=-Math.atan2(28.702,3.775);
const c=Math.cos(yaw),s=Math.sin(yaw),half=3.28,cheek=.61,wing=4.59;
const top=.72,flag=.052,rise=(top-flag)/3,landing=3.37,mid=3.78,toe=4.19,end=7.12;
const base='085-porch-base-box',left='085-porch-stair-cheeks-085-stair-cheek-left';
const right='085-porch-stair-cheeks-085-stair-cheek-right';
function point(x,z){return [origin[0]+c*x+s*z,origin[1]-s*x+c*z];}
const names='085-porch-names-plane';
function handles(key){return key===base||key===left||key===right||key===names;}
function collisionPart(key){
 if(key===base)return 'stair';
 if(key===left||key===right||key==='085-porch-column-cyl12_1'||key==='085-porch-door-box')return 'wall';
 return null;
}
// A closed section extruded across the stair. Adjacent risers share a
// boundary at the tread edge; no coplanar top faces under the stone cheeks.
function section(g,l,r,z0,z1,h0,h1,bottom,back=true){
 g.quad([l,h0,z0],[l,h1,z1],[r,h1,z1],[r,h0,z0]);
 g.quad([l,bottom,z1],[r,bottom,z1],[r,h1,z1],[l,h1,z1]);
 if(back)g.quad([r,bottom,z0],[l,bottom,z0],[l,h0,z0],[r,h0,z0]);
 g.quad([l,bottom,z0],[l,bottom,z1],[l,h1,z1],[l,h0,z0]);
 g.quad([r,bottom,z1],[r,bottom,z0],[r,h0,z0],[r,h1,z1]);
}
function bed(){
 const g=new Y.Geo.Geometry();
 // The gallery has a continuous light cap projecting beyond both cheeks.
 section(g,-wing+.065,wing-.065,-.10,landing-.065,.51,.51,0);
 section(g,-wing,wing,-.10,landing,top,top,.51);
 section(g,-half,half,landing,mid,flag+2*rise,flag+2*rise,0,false);
 section(g,-half,half,mid,toe,flag+rise,flag+rise,0,false);
 // The photograph resolves large rectangular flags with staggered joints.
 // Cut a shallow physical joint into their tops, so it still supports a foot.
 const rows=[toe,4.52,5.38,6.25,end],width=2*half;
 for(let j=1;j<rows.length;j++){
  const a=rows[j-1],b=rows[j],xs=[-half],h=j===1?flag:flag-.014;
  for(let x=-half+width/5*(j%2?.5:1);x<half-.01;x+=width/5)xs.push(x);
  xs.push(half);
  for(let i=1;i<xs.length;i++){
   const l=xs[i-1],r=xs[i],e=.004,lo=h-.004;
   const rim=[[l,lo,a],[l,lo,b],[r,lo,b],[r,lo,a]];
   const tile=[[l+e,h,a+e],[l+e,h,b-e],[r-e,h,b-e],[r-e,h,a+e]];
   g.quad(...tile);for(let k=0;k<4;k++)g.quad(rim[k],rim[(k+1)%4],tile[(k+1)%4],tile[k]);
  }
 }
 // The thin toe slab ends at the foot of each cheek; its front edge is
 // visible above the first paving joint. The low bevelled borders enclose
 // the flags on their soil sides, leaving the hedged beds unpaved.
 g.quad([-half,flag-.018,rows[1]],[half,flag-.018,rows[1]],[half,flag-.004,rows[1]],[-half,flag-.004,rows[1]]);
 for(const side of [-1,1]){
  const edge=[[half,.034],[half+.15,.15],[half+.43,.15],[half+.43,0],[half,0]];
  const face=(z)=>edge.map(([x,h])=>[side*x,h,z]);
  const a=face(rows[1]),b=face(end);
  for(let i=0;i<4;i++){
   const q=[a[i],b[i],b[i+1],a[i+1]];
   g.quad(...(side>0?q:q.reverse()));
  }
  for(let i=1;i<a.length-1;i++){
   const near=[a[0],a[i],a[i+1]],far=[b[0],b[i+1],b[i]];
   g.tri(...(side>0?near:near.reverse()));g.tri(...(side>0?far:far.reverse()));
  }
 }
 for(const x of [-half,half]){
  const quad=[[x,0,toe],[x,0,rows[1]],[x,flag-.004,rows[1]],[x,flag-.004,toe]];
  g.quad(...(x<0?quad:quad.reverse()));
 }
 g.quad([-half,0,end],[half,0,end],[half,flag-.018,end],[-half,flag-.018,end]);
 return g;
}
function sideStone(side){
 const g=new Y.Geo.Geometry(),l=side<0?-half-cheek:half,r=l+cheek;
 section(g,l,r,landing,4.52,top,.082,0);
 return g;
}
// The 2025 photographs give a plaque width of about 0.37 of the clear
// centre-to-centre column spacing. Only this wide atlas tile is horizontal.
function fitPlaque(source,geometry){
 const data=new Float32Array(source);
 for(let i=0;i<data.length;i+=28){
  if(data[i+21]!==owner||data[i+20]!==8||data[i+24]!==.625||data[i+26]!==.125)continue;
  for(let k=i;k<i+3;k++)data[k]*=.75;
  data[i+13]+=.12;
 }
 return {data,geometry,count:data.length/28,spatial:Y.Visibility.prepare(data,geometry)};
}
function fit(key,source,geometry){
 if(key===names)return fitPlaque(source,geometry);
 if(!handles(key))return null;
 if(source[21]!==owner||source.length!==(key===base?5:1)*28)throw Error('Review Philosophy porch source rows');
 const row=new Float32Array(source.subarray(0,28)),nativeY=row[13]-(key===base?row[5]/2:0);
 row.set(Y.M.transform([origin[0],nativeY,origin[1]],[1,1,1],yaw));
 const g=key===base?bed():sideStone(key===left?-1:1);
 g.v=new Float32Array(g.v);
 return {data:row,geometry:g,count:1,spatial:Y.Visibility.prepare(row,g)};
}
function approach(aspect){
 const narrow=aspect<.8,p=point(0,6.94),target=point(0,.45);
 return {p,yaw:Math.atan2(target[0]-p[0],p[1]-target[1]),pitch:narrow?.085:.105};
}
Y.PhilosophyPorch={fit,handles,collisionPart,point,approach};
})(YY);
