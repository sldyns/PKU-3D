/* Photo 14 on the western bend of Weiming Lake, 16 November 2026. The lower
   fork and the path-facing crown belong to an existing 2019 canopy survey root. */
(function(Y){
'use strict';
const {M}=Y, owner=850242, template=800434;
const original='tree46-spreading-4-', fitted='tree46-spreading-6-';
const parts=[['wood','#766f60',6,0],['shade','#587748',45,1],['light','#63814a',45,1]];
const yaw=()=>M.rng(Y.Trees46.seedOf(template))()*Math.PI*2;
function fit(key,rows,spatial){
 if(!parts.some(([part])=>key===original+part))return null;
 let at=-1;
 for(let i=0;i<rows.length;i+=28)if(rows[i+21]===owner){
  if(at!==-1)throw Error('Duplicate western footpath tree');
  at=i;
 }
 if(at<0)return null;
 const data=new Float32Array(rows.length-28),bounds=new Float32Array(spatial.length-5),b=at/28*5;
 data.set(rows.subarray(0,at));data.set(rows.subarray(at+28),at);
 bounds.set(spatial.subarray(0,b));bounds.set(spatial.subarray(b+5),b);
 return {data,spatial:bounds,count:data.length/28};
}
function smooth(v){const t=M.clamp(v,0,1);return t*t*(3-2*t);}
function localAxis(x,z,angle){
 const c=Math.cos(angle),s=Math.sin(angle);
 return [c*x-s*z,s*x+c*z];
}
function shape(point,near,right){
 const [x,y,z]=point;
 if(y<=.065)return point;
 // Bring the existing lowest arm to 4.9 m. The crown regains its original
 // height at 0.92 of the catalogue height, including the original top.
 const lower=.14*smooth((y-.065)/.365)*(1-smooth((y-.43)/.49));
 const shoulder=x*near[0]+z*near[1];
 const reach=.088*smooth((shoulder-.035)/.28)*smooth((y-.31)/.26);
 const leader=.052*smooth((y-.43)/.32)*(1-smooth((y-.88)/.14))*
  (1-smooth(Math.hypot(x,z)/.27));
 return [x+near[0]*reach+right[0]*leader,y-lower,z+near[1]*reach+right[1]*leader];
}
function warp(geometry,near,right){
 const v=geometry.v,step=.00005;
 for(let i=0;i<v.length;i+=8){
  const p=v.slice(i,i+3);if(p[1]<=.065)continue;
  const pos=shape(p,near,right),n=v.slice(i+3,i+6);
  // Carry the authored smooth normals through the same local deformation.
  const basis=[0,1,2].map(axis=>{
   const hi=p.slice(),lo=p.slice();hi[axis]+=step;lo[axis]-=step;
   return M.mul(M.sub(shape(hi,near,right),shape(lo,near,right)),.5/step);
  });
  const normal=M.norm(M.add(M.add(M.mul(M.cross(basis[1],basis[2]),n[0]),
   M.mul(M.cross(basis[2],basis[0]),n[1])),M.mul(M.cross(basis[0],basis[1]),n[2])));
  for(let k=0;k<3;k++){v[i+k]=pos[k];v[i+k+3]=normal[k];}
 }
}
// Coordinates follow the lateral bough, its height, and the camera-facing axis.
// Separate terminal sprays share these exact twig tips with the winter wood.
const lowerJoints=[
 [0,.134,0],[.018,.165,.002],[.049,.192,.010],[.073,.216,.015],
 [.083,.242,.014],[.104,.265,.008],[.096,.222,.028],[.133,.237,.032],
 [.061,.235,.020],[.057,.252,.038]
];
const twigTips=[5,7,9];
function lowerPoint(index,right,near){
 const [r,h,a]=lowerJoints[index];return [right[0]*r+near[0]*a,h,right[1]*r+near[1]*a];
}
function sideBranch(g,lod,right,near){
 const sides=[8,6,4][lod];
 function tube(ids,radii){
  const centres=ids.map(i=>lowerPoint(i,right,near));
  const rings=centres.map((p,i)=>{
   const tangent=M.norm(M.sub(centres[Math.min(i+1,centres.length-1)],centres[Math.max(0,i-1)]));
   const s=M.norm(M.cross(tangent,[0,1,0])),u=M.cross(tangent,s);
   return Array.from({length:sides},(_,j)=>{
    const a=j*2*Math.PI/sides,n=M.add(M.mul(s,Math.cos(a)),M.mul(u,Math.sin(a)));
    return {p:M.add(p,M.mul(n,radii[i])),n};
   });
  });
  for(let i=1;i<rings.length;i++)for(let j=0;j<sides;j++){
   const n=(j+1)%sides,a=rings[i-1][j],b=rings[i-1][n],c=rings[i][n],d=rings[i][j];
   g.tri(a.p,b.p,c.p,undefined,[a.n,b.n,c.n]);
   g.tri(a.p,c.p,d.p,undefined,[a.n,c.n,d.n]);
  }
  const t=rings[rings.length-1];
  for(let j=1;j<sides-1;j++)g.tri(t[0].p,t[j].p,t[j+1].p);
 }
 tube([0,1,2,3,4,5],[.0125,.011,.009,.0065,.0035,.00085]);
 tube([3,6,7],[.0047,.0028,.00065]);
 tube([3,8,9],[.0041,.0022,.00065]);
}
function lowerSprays(g,part,lod,right,near){
 // Retain each native card, normal, seasonal UV and distance-specific size.
 // Move a small sample from the inside of the same upper lateral crown.
 const v=g.v,donors=[];
 for(let i=0;i<v.length;i+=48){
  const center=[0,1,2].map(k=>(v[i+k]+v[i+16+k])*.5);
  if(center[1]<.52||center[1]>.84)continue;
  const lateral=center[0]*right[0]+center[2]*right[1];
  donors.push({i,center,score:Math.abs(lateral-.19)+Math.abs(center[1]-.65)*.55});
 }
 donors.sort((a,b)=>a.score-b.score);
 const count=(part==='light'?[15,9,6]:[9,6,3])[lod],random=M.rng(part==='light'?19614:16687);
 for(let j=0;j<count;j++){
  const {i,center}=donors[j],tip=lowerPoint(twigTips[j%3],right,near);
  const side=(random()-.5)*.049,depth=(random()-.5)*.039,up=(random()-.44)*.045;
  const to=[tip[0]+side*right[0]+depth*near[0],tip[1]+up,tip[2]+side*right[1]+depth*near[1]];
  for(let vert=i;vert<i+48;vert+=8)for(let k=0;k<3;k++)v[vert+k]=to[k]+(v[vert+k]-center[k])*.65;
 }
}
function geometry(){
 const a=yaw(),near=localAxis(-.80,.60,a),right=localAxis(Math.cos(61*Math.PI/180),Math.sin(61*Math.PI/180),a);
 const bundle=Y.Trees46.geometry('spreading',4);
 for(const [part] of parts){
  const high=bundle[part];
  [high,...high.qualityLods].forEach((g,lod)=>{
   warp(g,near,right);
   if(part==='wood')sideBranch(g,lod,right,near);
   else lowerSprays(g,part,lod,right,near);
  });
 }
 return bundle;
}
function emit(engine,trees){
 const tree=trees.find(t=>t.id===owner);
 if(!tree)return;
 const [x,z]=tree.point,h=tree.height;
 // CanopySurvey scales a stored Float32 template, then rounds again when
 // writing the new row. Match both steps so its three matrices stay identical.
 const source=trees.find(t=>t.id===template),base=source.height;
 const matrix=M.transform([x,Y.Landscape42.elevation(x,z),z],[base,base,base],yaw());
 for(let i=0;i<12;i++)matrix[i]*=h/base;
 const bundle=geometry();
 for(const [part,colour,material,wind] of parts)
  engine.add(fitted+part,bundle[part],matrix,colour,[material,owner,wind,0]);
}
Y.WestPathBroadleaf={fit,emit};
})(YY);
