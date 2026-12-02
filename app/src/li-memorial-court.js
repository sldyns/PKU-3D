/* The 2025 PKU Youth League oblique and 2026 frontal photographs show the
 * Li Dazhao bust on a blue-grey upper tread and a broad warm-grey lower one.
 * Widths are fitted relative to the retained 1.12 m polished upright.
 * The near rail end is visible; the remote ends of the garden are unresolved. */
(function(Y){'use strict';
const source='way/1151417013';
function passage(edge){
 if(edge.source!==source)return null;
 const site=Y.CAMPUS.features.find(f=>f.properties.pickId===1111);
 if(!site)return null;
 const {centre:[x,z],rotation}=site.properties,c=Math.cos(rotation),s=Math.sin(rotation);
 const world=(u,v)=>[x+c*u+s*v,z-s*u+c*v];
 const a=edge.points[0],b=edge.points.at(-1);
 const station=p=>(p[0]-x)*s+(p[1]-z)*c;
 if(Math.max(station(a),station(b))<5.4||Math.min(station(a),station(b))> -4.35)return null;
 // Enter past the end of the low rail. Use the wider, northern side of the
 // existing flagstones and rejoin the mapped axis beyond the outer stone step.
 const bends=[world(0,5.4),world(-2.7,3),world(-2.7,-2.8),world(0,-4.35)];
 return [a,...(station(a)>station(b)?bends:bends.reverse()),b];
}
Y.LiMemorialWalk={source,passage,guideWidth:.9};
})(YY);
(function liMemorialPaving(Y){'use strict';
function emit(engine){
 const feature=Y.CAMPUS.features.find(f=>f.properties.pickId===1111);
 if(!feature)return;
 const {centre:[cx,cz],rotation}=feature.properties,c=Math.cos(rotation),s=Math.sin(rotation);
 const G=Y.Geo.Geometry,identity=Y.M.identity();
 function point(u,v,lift){
  const x=cx+c*u+s*v,z=cz-s*u+c*v;
  return [x,Y.Landscape42.elevation(x,z)+lift,z];
 }
 function top(g,u0,v0,u1,v1,h){
  g.quad(point(u0,v0,h),point(u0,v1,h),point(u1,v1,h),point(u1,v0,h));
 }
 function side(g,u0,v0,u1,v1,lo,hi){
  g.quad(point(u0,v0,lo),point(u1,v1,lo),point(u1,v1,hi),point(u0,v0,hi));
 }
 const add=(key,g,colour,mat)=>engine.add(key,g,identity,colour,[mat,1111,0,0]);
 const joints=new G(),flags=[new G(),new G()];
 // Lay only the court around the photographed steps. Approaches on the same
 // axis share the crown of mapped footway 541. Its central two metres stay open.
 const u0=-4.72,u1=3.30,v0=-4.45,v1=5.64;
 function flag(g,a,f,b,h,skin){
  function corner(u,v){
   const margin=Math.min(u-u0,u1-u,v-v0,v1-v),inside=Y.M.clamp(margin/.65,0,1);
   const shoulder=Y.M.clamp((Math.abs(u)-.85)/.15,0,1);
   return point(u,v,.129-.09*(1-inside)*shoulder+skin);
  }
  g.quad(corner(a,f),corner(a,h),corner(b,h),corner(b,f));
 }
 const rows=21,du=.94,dv=(v1-v0)/rows;
 for(let j=0;j<rows;j++){
  const lo=v0+j*dv,hi=lo+dv;
  for(let i=0,left=u0-(j%2)*du/2;left<u1;i++,left+=du){
   const a=Math.max(u0,left)+.0035,b=Math.min(u1,left+du)-.0035;
   if(b<=a)continue;
   flag(joints,Math.max(u0,left),lo,Math.min(u1,left+du),hi,0);
   flag(flags[(j*13+i*7)%5===0?1:0],a,lo+.0035,b,hi-.0035,.0035);
  }
 }
 add('site-walk-li1111-court',joints,'#928e85',22);
 add('site-walk-li1111-flags-a',flags[0],'#aba6a1',22);
 add('site-walk-li1111-flags-b',flags[1],'#a5a19d',22);
 // Broad overhanging shoulders surround the two legacy boxes. The second
 // shelf just covers the old smaller bottom slab and meets the upright foot.
 function tread(name,width,depth,lower,upper,colour){
  const g=new G(),u=width/2,v=depth/2,b=.008;
  top(g,-u+b,-v+b,u-b,v-b,upper);
  const corners=[[-u,-v],[-u,v],[u,v],[u,-v]];
  for(let i=0;i<4;i++){
   const [a,f]=corners[i],[d,h]=corners[(i+1)%4];
   side(g,a,f,d,h,lower,upper-b);
   g.quad(point(a,f,upper-b),point(d,h,upper-b),
    point(d-Math.sign(d)*b,h-Math.sign(h)*b,upper),point(a-Math.sign(a)*b,f-Math.sign(f)*b,upper));
  }
  add('site-steps-li1111-'+name,g,colour,21);
 }
 tread('outer',3.62,3.44,.112,.217,'#b1a99a');
 tread('inner',2.82,2.54,.203,.319,'#85898b');
 // The photograph resolves the low ironwork on the northern half of the
 // west lip. Stop at the end post beside the open west approach.
 const rail=new G();
 function bar(a,b,f,h,lo,hi){
  top(rail,a,f,b,h,hi);
  side(rail,a,f,a,h,lo,hi);side(rail,a,h,b,h,lo,hi);
  side(rail,b,h,b,f,lo,hi);side(rail,b,f,a,f,lo,hi);
 }
 const front=5.62,root=.115,length=3.49,start=-4.72,end=start+length;
 for(const height of [.145,.306])bar(start,end,front-.010,front+.010,height,height+.017);
 for(let i=0;i<=30;i++){
  const u=start+length*i/30,post=i%10===0,r=post?.016:.007;
  bar(u-r,u+r,front-r,front+r,root,post?.376:.32);
 }
 add('site-verge-li1111-iron',rail,'#33483e',29);
}
Y.LiMemorialCourt={emit};
})(YY);
