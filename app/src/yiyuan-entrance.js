/* The east entrance has twin doors, two stone nosings and short tubular
 * guards against the piers. The paved frontage is fitted to the mapped road. */
(function(Y){'use strict';
const owner=46,source='way/1159305407',wall=[-256.946,548.255];
const rotation=Math.atan2(15.045,-.162),c=Math.cos(rotation),s=Math.sin(rotation);
const point=(u,v)=>[wall[0]+u*c+v*s,wall[1]-u*s+v*c];
const across=([x,z])=>(x-wall[0])*c-(z-wall[1])*s;
const turn=point(0,1.60),landing=point(1.73,.50);
function passage(id,points){
 if(id!==source||points.length!==2)return null;
 const same=p=>Math.hypot(p[0]-wall[0],p[1]-wall[1])<.002;
 if(same(points[1]))return [points[0],turn,landing];
 if(same(points[0]))return [landing,turn,points[1]];
 return null;
}
const width=3.50,lip=2.22;
function emit(engine){
 const m=Y.M.transform([wall[0],0,wall[1]],[1,1,1],rotation);
 // The top landing already ends at 1.90. The lower stone butts up to it.
 const pos=point(0,(1.90+lip)/2),h=.225;
 engine.add('yiyuan46-lower-tread',Y.Geo.box(),Y.M.transform([pos[0],h-.18,pos[1]],[2*width,.36,lip-1.90],rotation),'#aba99e',[10,owner,0,0]);
 const guards=new Y.Geo.Geometry();
 function tube(u,path,radius){
  const rings=path.map(([v,y],i)=>{
   const a=path[Math.max(0,i-1)],b=path[Math.min(path.length-1,i+1)];
   const length=Math.hypot(b[0]-a[0],b[1]-a[1]),dv=(b[0]-a[0])/length,dy=(b[1]-a[1])/length;
   return Array.from({length:12},(_,k)=>{const t=k*Math.PI/6,r=radius*Math.sin(t);
    return [u+radius*Math.cos(t),y+r*dv,v-r*dy];});
  });
  for(let j=1;j<rings.length;j++)for(let i=0;i<12;i++){
   const k=(i+1)%12;guards.quad(rings[j-1][i],rings[j-1][k],rings[j][k],rings[j][i]);
  }
 }
 for(const u of [-3.21,3.21]){
  const bend=.095,v=1.62,h=1.19,path=[[.24,h],[v-bend,h]];
  for(let j=1;j<=5;j++){
   const t=j*Math.PI/10;path.push([v-bend+bend*Math.sin(t),h-bend+bend*Math.cos(t)]);
  }
  path.push([v,.30]);tube(u,path,.030);tube(u,[[.24,.91],[v,.91]],.022);
 }
 engine.add('yiyuan46-porch-guards',guards,m,'#a3a5a1',[29,owner,0,0]);
}
// Use the two actual west-edge segments of Yi Yuan Road on either side of
// the junction. Sharing its bend avoids a sliver of grass or coplanar asphalt.
const street=Y.CAMPUS?.features.find(f=>f.properties.pickId===75);
const spur=Y.CAMPUS?.features.find(f=>f.properties.id===source);
const stoneKey='footpaths-pond-ground-cut-6',roadKey='roads-pond-ground-cut-5';
let apron,oldStrip;
if(street&&spur){
 const g=Y.Geo.ribbon(street.geometry.coordinates,street.properties.width,.12).v;
 const edge=[];
 for(let i=0;i<g.length;i+=48)edge.push([g[i],g[i+2]]);
 edge.push([g.at(-40),g.at(-38)]);
 function boundary(u){
  for(let i=1;i<edge.length;i++){
   const a=edge[i-1],b=edge[i],l=across(a),r=across(b);
   if(u>=Math.min(l,r)&&u<=Math.max(l,r))return a.map((n,k)=>n+(b[k]-n)*(u-l)/(r-l));
  }
  throw Error('Yi Yuan entrance outside its mapped street frontage');
 }
 const sections=[-width,...edge.map(across).filter(u=>Math.abs(u)<width),width].sort((a,b)=>a-b);
 const strip=new Y.Geo.Geometry();
 for(let i=1;i<sections.length;i++){
  const a=sections[i-1],b=sections[i],xyz=p=>[p[0],.12,p[1]];
  strip.quad(...[point(a,lip),boundary(a),boundary(b),point(b,lip)].map(xyz));
 }
 apron=Float32Array.from(strip.v);
 oldStrip=Float32Array.from(Y.Geo.ribbon(spur.geometry.coordinates,spur.properties.width,.12).v);
}
function paving(key,src){
 if(!apron)return src;
 if(key===roadKey){
  const joined=new Float32Array(src.length+apron.length);joined.set(src);joined.set(apron,src.length);return joined;
 }
 if(key!==stoneKey)return src;
 for(let i=0;i<=src.length-oldStrip.length;i+=24){
  if(src[i]!==oldStrip[0]||src[i+2]!==oldStrip[2])continue;
  if(!oldStrip.every((v,j)=>j%8>2||v===src[i+j]))continue;
  const out=new Float32Array(src.length-oldStrip.length);out.set(src.subarray(0,i));out.set(src.subarray(i+oldStrip.length),i);return out;
 }
 return src;
}
const corners=apron?Array.from({length:apron.length/8},(_,i)=>[apron[i*8],apron[i*8+2]]):[];
const bounds=[0,1].map(k=>Math.min(...corners.map(p=>p[k]))).concat([0,1].map(k=>Math.max(...corners.map(p=>p[k]))));
Y.YiyuanEntrance={source,landing,point,passage,emit,paving,bounds,roadKey,stoneKey};
})(YY);
