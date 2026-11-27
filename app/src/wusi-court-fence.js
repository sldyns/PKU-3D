/* The 2023 PKU renovation view and reciprocal contractor view put the
 * west court fence approx. 2.8 metres closer to the track. The lower
 * framed diamond mesh is identifiable along the volleyball enclosure. */
(function(Y){
'use strict';
const edges=[[321.930,538.018],[325.619,615.975],[327.788,664.697],[329.590,698.263]];
const owners=[288,198,287], transverse=[-.06313,-.05395,-.05325,-.05325], shift=-2.8;
const prefix='wusi-track-fence-';
function station(p,id){
 const k=owners.indexOf(id);
 if(k<0)return null;
 const [a,b]=edges.slice(k,k+2),t=(p[1]-a[1])/(b[1]-a[1]);
 if(t<-.00003||t>1.00003||Math.abs(a[0]+t*(b[0]-a[0])-p[0])>.003)return null;
 return {k,t};
}
function move(p,st){
 const {k,t}=st;
 return [p[0]+shift,p[1]+shift*(transverse[k]+t*(transverse[k+1]-transverse[k]))];
}
const adjusted=edges.map((p,i)=>[p[0]+shift,p[1]+shift*transverse[i]]);
const source=['way/880624093','way/531129100','way/880624092'];
function align(runs){
 if(!runs||runs.some(s=>s.source==='wusi-track-court-return'))return runs;
 const present=new Set(),out=runs.map(s=>{
  const k=owners.indexOf(s.pickId);
  if(k<0||s.source!==source[k])return s;
  const a=station(s.a,s.pickId),c=station(s.c,s.pickId);
  if(!a||!c)return s;
  present.add(k);
  return {...s,a:move(s.a,a),c:move(s.c,c),height:k===1?2.545:s.height};
 });
 if(!present.size)return runs;
 for(let i=1;i<edges.length;i++){
  if(!present.has(i-1))continue;
  // The northern junction already intersects the continuous north cross-fence.
  // These other three transverse runs terminate at the old west line.
  out.push({a:adjusted[i],c:edges[i],height:3.8,mesh:true,
   source:'wusi-track-court-return',pickId:i===1?288:287,campus:false});
 }
 return out;
}
function fitBoxes(key,data,spatial,geometry){
 if(key!=='box')return null;
 const removed=[],moved=[];
 for(let i=0;i<data.length;i+=28){
  if(data[i+20]!==29||!owners.includes(data[i+21])||Math.abs(data[i])>.065*Math.hypot(data[i],data[i+2]))continue;
  const st=station([data[i+12],data[i+14]],data[i+21]);if(!st)continue;
  const sx=Math.hypot(data[i],data[i+2]),sy=data[i+5],sz=Math.hypot(data[i+8],data[i+10]);
  const upright=sy>3&&sx<.1&&sz<.1,bar=sx>2.1&&sx<2.45&&sy>0&&sy<.07&&sz<.07;
  if(!upright&&!bar)continue;
  if(st.k===1)removed.push(i/28);else moved.push([i/28,move([data[i+12],data[i+14]],st)]);
 }
 if(!removed.length&&!moved.length)return null;
 const rows=data.slice(),bounds=spatial.slice();
 for(const [r,p] of moved){
  const i=r*28,j=r*5;
  bounds[j]+=p[0]-rows[i+12];bounds[j+2]+=p[1]-rows[i+14];rows[i+12]=p[0];rows[i+14]=p[1];
 }
 const count=rows.length/28-removed.length,kept=new Float32Array(count*28),boxes=new Float32Array(count*5);
 let first=0,to=0;
 for(const end of [...removed,rows.length/28]){
  kept.set(rows.subarray(first*28,end*28),to*28);boxes.set(bounds.subarray(first*5,end*5),to*5);
  to+=end-first;first=end+1;
 }
 return {data:kept,spatial:boxes,count,geometry};
}
function tube(g,a,b,r,sides){
 const dir=Y.M.norm(Y.M.sub(b,a)),axis=Y.M.norm(Y.M.cross(dir,Math.abs(dir[2])<.9?[0,0,1]:[0,1,0]));
 const other=Y.M.cross(dir,axis);
 const ring=(p,t)=>p.map((v,k)=>v+r*(Math.cos(t)*axis[k]+Math.sin(t)*other[k]));
 for(let i=0;i<sides;i++){
  const t=2*Math.PI*i/sides,u=2*Math.PI*(i+1)/sides;
  g.quad(ring(a,t),ring(a,u),ring(b,u),ring(b,t));
 }
}
function wireField(g,a,b,lo,hi){
 const width=.085,height=.095,w=b-a,h=hi-lo;
 for(const sign of [-1,1]){
  const slope=sign*height/width;
  const low=Math.min(0,-slope*w),high=h+Math.max(0,-slope*w);
  for(let j=Math.ceil(low/height);j<=Math.floor(high/height);j++){
   const y=j*height,x0=Math.max(0,Math.min(-y/slope,(h-y)/slope));
   const x1=Math.min(w,Math.max(-y/slope,(h-y)/slope));if(x1-x0<.0001)continue;
   tube(g,[a+x0,lo+y+x0*slope,sign*.0009],[a+x1,lo+y+x1*slope,sign*.0009],.0018,3);
  }
 }
}
function panel(g,start,end,hasPost){
 const a=start+.103,b=end-.103,lo=.11,hi=2.468,r=.055,points=[];
 if(hasPost)tube(g,[start,-.018,0],[start,2.545,0],.039,8);
 for(const [x,y,angle] of [[b-r,lo+r,-90],[b-r,hi-r,0],[a+r,hi-r,90],[a+r,lo+r,180]]){
  for(let j=0;j<=3;j++){
   const t=(angle+j*30)*Math.PI/180;points.push([x+r*Math.cos(t),y+r*Math.sin(t),0]);
  }
 }
 for(let i=0;i<points.length;i++)tube(g,points[i],points[(i+1)%points.length],.0175,6);
 for(const [p,q]of [[start,a],[b,end]])for(const y of [lo+.16,hi-.16])tube(g,[p,y,0],[q,y,0],.012,4);
 wireField(g,a+.022,b-.022,lo+.022,hi-.022);
}
function emit(engine){
 const [north,south]=adjusted.slice(1,3),len=Math.hypot(south[0]-north[0],south[1]-north[1]);
 const point=s=>north.map((v,k)=>v+(south[k]-v)*s/len),shade='#456c69';
 // These four central bays correspond to the five post stations in both
 // spring photographs. Outlying pitches use their measured regular spacing.
 const start=6.97,finish=start+11.612;
 const parts=[[0,start,2],[start,finish,[56,36,57,56]],[finish,len,9]];
 for(let group=0;group<parts.length;group++){
  const [a,b,n]=parts[group],weights=Array.isArray(n)?n:Array(n).fill(1),sum=weights.reduce((p,q)=>p+q,0);
  const g=new Y.Geo.Geometry();let x=0;
  for(let i=0;i<weights.length;i++){
   const next=x+(b-a)*weights[i]/sum;panel(g,x,next,group!==0||i!==0);x=next;
  }
  add(group,g,point(a),point(b),198);
 }
 for(let i=1;i<edges.length;i++){
  const a=adjusted[i],b=edges[i],length=-shift,g=new Y.Geo.Geometry();
  // Extend the existing perpendicular metal screen to the moved T-junction.
  // Its two posts are already owned by the two meeting old fences.
  for(let j=1;j<Math.ceil(length/.22);j++){
   const x=length*j/Math.ceil(length/.22);tube(g,[x,.08,0],[x,3.72,0],.009,4);
  }
  for(let y=.44;y<3.67;y+=.25)tube(g,[0,y,0],[length,y,0],.0075,4);
  for(const y of [.22,3.72])tube(g,[0,y,0],[length,y,0],.0325,6);
  add('return',g,a,b,i===1?288:287,Math.hypot(b[0]-a[0],b[1]-a[1])/length);
 }
 function add(k,g,a,b,id,scale=1){
  const angle=Math.atan2(a[1]-b[1],b[0]-a[0]);
  engine.add(prefix+k,g,Y.M.transform([a[0],0,a[1]],[scale,1,1],angle),shade,[29,id,0,0]);
 }
}
function bed(x,z,height,objectHeight){
 if(z>=555.150&&z<=698.263&&Y.WusiTrackApron)return Y.WusiTrackApron.heightAt(x,z,objectHeight);
 return height(x,z)+.02;
}
function placement(key,row,i,height,objectHeight){
 const x=row[i+12],z=row[i+14];
 if(key.startsWith(prefix)){
  const h=bed(x,z,height,objectHeight),ux=row[i],uz=row[i+2];
  row[i+1]=bed(x+ux,z+uz,height,objectHeight)-h;
  return h;
 }
 if(key!=='box'||row[i+20]!==29||![287,288].includes(row[i+21]))return;
 const k=owners.indexOf(row[i+21]),a=adjusted[k],b=adjusted[k+1],t=(z-a[1])/(b[1]-a[1]);
 if(t<-.00003||t>1.00003||Math.abs(x-a[0]-t*(b[0]-a[0]))>.003)return;
 if(Math.abs(row[i])>.065*Math.hypot(row[i],row[i+2]))return;
 return bed(x,z,height,objectHeight)-.16;
}
Y.WusiCourtFence={align,fitBoxes,emit,placement};
})(YY);
