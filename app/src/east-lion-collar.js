/* The northern East Gate lion carries the ball. A close photograph published
 * with the Hui'an carver's interview shows the carved band across its near
 * shoulder. Keep the original collar rims, pendant, paws and central carving. */
(function(Y){
'use strict';
const key='east-lion-ball';
function band(){
 const g=new Y.Geo.Geometry(),M=Y.M;
 // Follow the existing collar at the chest, widening and lifting the strap
 // over the projecting shoulders as seen in the three-quarter photograph.
 function point(angle,height,depth){
  const c=Math.cos(angle),s=Math.sin(angle);
  const shoulder=.152*Math.exp(-Math.pow((Math.abs(c)-.77)/.245,2))*Math.sqrt(Math.max(0,s));
  return [(.56+shoulder+depth)*c,2.174-.165*s+height,.045+(.38+shoulder+depth)*s];
 }
 const section=[[-.083,-.175],[-.072,-.065],[-.063,-.016],[-.064,.014],[-.060,.025],[-.055,.028],[-.049,.017],
                [-.041,.015],[.041,.015],[.049,.017],[.055,.028],[.060,.025],[.064,.014],[.063,-.016],[.126,-.060],[.231,-.175]];
 function normal(angle,j){
  const [h,r]=section[j],lo=section[Math.max(0,j-1)],hi=section[Math.min(section.length-1,j+1)];
  const vertical=M.norm(M.sub(point(angle,...hi),point(angle,...lo)));
  const tangent=M.norm(M.sub(point(angle+.001,h,r),point(angle-.001,h,r)));
  return M.norm(M.cross(vertical,tangent));
 }
 for(let i=0;i<48;i++){
  const a=Math.PI*i/24,b=Math.PI*(i+1)/24;
  for(let j=1;j<section.length;j++){
   const A=point(a,...section[j-1]),B=point(a,...section[j]),C=point(b,...section[j]),D=point(b,...section[j-1]);
   const na=normal(a,j-1),nb=normal(a,j),nc=normal(b,j),nd=normal(b,j-1);
   g.tri(A,B,C,undefined,[na,nb,nc]);g.tri(A,C,D,undefined,[na,nc,nd]);
  }
 }
 // Shallow curling stems sit below the existing rims. The photograph
 // resolves this repeat only on the exposed flank up to the chest.
 function ridge(curve){
  const rings=curve.map(([a,h],i)=>{
   const p=point(a,h,.018),last=curve[Math.max(0,i-1)],next=curve[Math.min(curve.length-1,i+1)];
   const tangent=M.norm(M.sub(point(...next,.018),point(...last,.018)));
   const normal=M.norm([Math.cos(a)/.56,0,Math.sin(a)/.38]);
   const across=M.norm(M.cross(normal,tangent));
   const radius=.0068*Math.min(1,.45+.55*Math.min(i,curve.length-1-i));
   return Array.from({length:6},(_,k)=>{
    const phi=k*Math.PI/3;
    return p.map((v,j)=>v+radius*(Math.cos(phi)*across[j]+Math.sin(phi)*normal[j]));
   });
  });
  for(let i=1;i<rings.length;i++)for(let k=0;k<6;k++){
   const n=(k+1)%6;g.quad(rings[i-1][k],rings[i-1][n],rings[i][n],rings[i][k]);
  }
 }
 // The rectified shoulder photograph shows a long S with a hooked lower
 // leaf and shorter inward cuts. Repeat the observed unit on the visible
 // panel, ending before the unphotographed back of the collar.
 const start=-.33,pitch=.56;
 const strokes=[
  [[0,0],[.13,.020],[.25,.031],[.36,.029],[.49,.015],[.61,-.010],[.75,-.027],[.89,-.030],[1,-.020]],
  [[.15,.023],[.10,.004],[.13,-.010],[.22,-.016],[.33,-.010],[.44,.001],[.50,-.002],[.51,-.009],[.47,-.010]],
  [[.17,.013],[.22,.007],[.25,0],[.25,-.007]],
  [[.58,.024],[.63,.025],[.66,.017],[.64,.011],[.69,.008],[.74,.010],[.79,-.002],[.84,-.005]],
  [[.84,.011],[.88,.006],[.93,.009],[.96,.016]]
 ];
 for(let repeat=0;repeat<3;repeat++)for(const stroke of strokes){
  ridge(M.catmull(stroke.map(([u,v])=>[start+(repeat+u)*pitch,v]),2));
 }
 return g;
}
// The gate uses one rigid terrain datum for both lions. At the north
// footing the nine terrain samples span 2.4321–2.4475 m. Extend just the
// bottom course into that slope, keeping its original top and every join.
function seatNorthFooting(data,spatial,source){
 const close=(a,b)=>Math.abs(a-b)<.0003;
 let found=-1;
 for(let i=0;i<data.length;i+=28){
  if(data[i+21]!==764||data[i+20]!==10||!close(data[i+12],455.289)||!close(data[i+14],121.197))continue;
  if(!close(data[i+2],-1.64)||!close(data[i+8],1.78)||!close(data[i+5],.16))continue;
  if(found!==-1)throw Error('Duplicate north East Gate bottom course');
  found=i;
 }
 if(found===-1)return null;
 const rows=data.slice(),bounds=spatial.slice();
 rows[found+5]+=.235;rows[found+13]-=.235/2;
 const updated=rows.subarray(found,found+28);
 bounds.set(Y.Visibility.prepare(updated,source),found/28*5);
 return {data:rows,spatial:bounds,geometry:source,count:rows.length/28};
}
function fit(name,data,spatial,source){
 if(name==='box')return seatNorthFooting(data,spatial,source);
 if(name!==key)return null;
 if(data.length!==28||data[21]!==764)throw Error('Unexpected north East Gate lion owner');
 for(let i=1;i<source.v.length;i+=8)if(source.v[i]>1.60)return null;
 const added=band(),v=new Float32Array(source.v.length+added.v.length);
 v.set(source.v);v.set(added.v,source.v.length);
 const geometry={v};return {data,geometry,spatial:Y.Visibility.prepare(data,geometry),count:1};
}
Y.EastLionCollar={emit(){},handles:name=>name===key||name==='box',fit};
})(YY);
