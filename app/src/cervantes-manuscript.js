/* The open end and the pinched centre of Cervantes's cast manuscript follow
 * the front view published by the PKU History Museum. Depth is estimated. */
(function(Y){
'use strict';
const arm='cerv34-left-forearm';
const shared=new Set(['box','sphereSmooth']);
function manuscript(){
 const g=new Y.Geo.Geometry(),M=Y.M;
 // Front cut of the broad folded leaf. Its two lips meet at the hand and
 // separate at the left edge; the opening continues through the rolled end.
 const outer=[
  [-.526,.990],[-.59,.975],[-.70,.948],[-.753,.952],[-.842,1.009],
  [-.884,1.029],[-.914,1.006],[-.937,.959],[-.938,.921],[-.922,.896],
  [-.884,.895],[-.815,.913],[-.721,.921],[-.63,.928],[-.533,.930]
 ];
 const inner=[
  [-.533,.960],[-.625,.954],[-.710,.939],[-.779,.942],[-.844,.968],
  [-.889,.979],[-.905,.964],[-.908,.941],[-.893,.928],[-.855,.930],
  [-.783,.932],[-.713,.930],[-.635,.940],[-.537,.942]
 ];
 function leaf(outline,front,back){
  const profile=M.catmull(outline,3);
  const point=(i,t,side)=>{
   const [x,y]=profile[i],a=profile[Math.max(0,i-1)],b=profile[Math.min(i+1,profile.length-1)];
   const length=Math.hypot(b[0]-a[0],b[1]-a[1]);
   const edge=Math.min(1,Math.abs(x+.71)/.20);
   return [x+.022*t+side*(b[1]-a[1])/length,
    y+.025*t-.013*t*edge+side*(a[0]-b[0])/length,
    front+(back-front)*t-.019*(1-edge)];
  };
  const face=(a,b,c,d)=>g.quad(d,c,b,a);
  for(let i=0;i<profile.length-1;i++){
   const a=0,b=1,p=(index,t)=>point(index,t,.0035),q=(index,t)=>point(index,t,-.0035);
   face(p(i,a),p(i+1,a),p(i+1,b),p(i,b));
   face(q(i,b),q(i+1,b),q(i+1,a),q(i,a));
   face(q(i,a),q(i+1,a),p(i+1,a),p(i,a));
   face(p(i,b),p(i+1,b),q(i+1,b),q(i,b));
   if(i===0)face(p(i,a),p(i,b),q(i,b),q(i,a));
   if(i===profile.length-2)face(q(i+1,a),q(i+1,b),p(i+1,b),p(i+1,a));
  }
 }
 leaf(outer,.324,.158);
 leaf(inner,.314,.164);
 // The thumb crosses the pinched upper edge and fingertips catch the far lip.
 function digit(points,radius){
  const path=M.catmull(points,3),sides=8;
  const rings=path.map((p,i)=>{
   const d=M.norm(M.sub(path[Math.min(i+1,path.length-1)],path[Math.max(0,i-1)]));
   const a=M.norm(M.cross(d,[1,0,0])),b=M.cross(d,a);
   const r=radius*Math.min(1,.58+.42*Math.min(i,path.length-1-i));
   return Array.from({length:sides},(_,k)=>{
    const t=2*Math.PI*k/sides;
    return p.map((v,j)=>v+r*(a[j]*Math.cos(t)+b[j]*Math.sin(t)));
   });
  });
  for(let i=1;i<rings.length;i++)for(let k=0;k<sides;k++){
   const n=(k+1)%sides;
   g.quad(rings[i-1][k],rings[i-1][n],rings[i][n],rings[i][k]);
  }
  for(let k=1;k<sides-1;k++){
   g.tri(rings[0][0],rings[0][k+1],rings[0][k]);
   const tip=rings[rings.length-1];g.tri(tip[0],tip[k],tip[k+1]);
  }
 }
 digit([[-.651,1.025,.198],[-.665,1.011,.239],[-.690,.979,.274],[-.705,.955,.273]],.022);
 for(let j=0;j<3;j++){
  const x=-.696-j*.023;
  digit([[x,.997,.167],[x-.006,.963,.158],[x-.006,.940,.177],[x,.935,.197]],.013);
 }
 return g;
}
const near=(a,b)=>Math.abs(a-b)<.001;
function oldProp(key,r,i){
 if(r[i+21]!==1112||r[i+20]!==10)return false;
 const x=r[i+12],z=r[i+14];
 if(key==='box')return near(x,-354.36868)&&near(z,60.06538)&&near(r[i+5],.055)&&near(Math.hypot(r[i],r[i+2]),.35);
 return (near(x,-354.51868)||near(x,-354.21869))&&near(z,60.07538)&&near(r[i],.07)&&near(r[i+5],.035)&&near(r[i+10],.12);
}
// The north-west corner stands above the grass on the sloping lawn. The
// lowest course reaches through it without moving its top or the plinth.
function lowestCourse(r,i){
 return r[i+21]===1112&&r[i+20]===10&&near(r[i+12],-353.64868)&&near(r[i+14],59.82538)
  &&near(r[i],1.55)&&near(r[i+5],.18)&&near(r[i+10],1.30);
}
function fit(key,data,spatial,source){
 if(shared.has(key)){
  const removed=[];let footing=-1;
  for(let i=0;i<data.length;i+=28){
   if(oldProp(key,data,i))removed.push(i/28);
   if(key==='box'&&lowestCourse(data,i)){
    if(footing!==-1)throw Error('Duplicate Cervantes bottom course');
    footing=i/28;
   }
  }
  if(!removed.length&&footing===-1)return null;
  const skip=new Set(removed),count=data.length/28-removed.length,rows=new Float32Array(count*28),bounds=new Float32Array(count*5);
  for(let i=0,j=0;i<data.length/28;i++)if(!skip.has(i)){
   rows.set(data.subarray(i*28,i*28+28),j*28);
   if(i===footing){
    rows[j*28+5]+=.16;rows[j*28+13]-=.08;
    bounds.set(Y.Visibility.prepare(rows.subarray(j*28,j*28+28),source),j*5);
   }else bounds.set(spatial.subarray(i*5,i*5+5),j*5);
   j++;
  }
  return {data:rows,spatial:bounds,geometry:source,count};
 }
 if(key!==arm)return null;
 if(data.length!==28||data[21]!==1112)throw Error('Unexpected Cervantes forearm owner');
 for(let i=0;i<source.v.length;i+=8)if(source.v[i]<-.92)return null;
 const added=manuscript(),v=new Float32Array(source.v.length+added.v.length);
 v.set(source.v);v.set(added.v,source.v.length);
 const geometry={v};return {data,geometry,spatial:Y.Visibility.prepare(data,geometry),count:1};
}
Y.CervantesManuscript={emit(){},handles:key=>key===arm||shared.has(key),fit};
})(YY);
