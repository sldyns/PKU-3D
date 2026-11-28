/* The east-door photo resolves the window strip immediately above the entrance.
 * Retain the two neighboring generic windows and every other facade. */
(function(Y){
'use strict';
const {M,Geo}=Y,wall='yiyuan46-source-cut-0-v30-walls-46-undefined',edge=5.12,bottom=4.035,top=8.64;
const local=v=>Y.Yiyuan46.local(v);
function handles(key){return key===wall||key==='box'||key==='recessFrametrue';}
function meshWindow(){
 const stone=new Geo.Geometry(),trim=new Geo.Geometry(),frame=new Geo.Geometry(),glass=new Geo.Geometry(),cube=Geo.box();
 function block(g,left,right,base,cap,back,front){
  for(let i=0;i<cube.v.length;i+=8){
   const pos=[left+(cube.v[i]+.5)*(right-left),base+(cube.v[i+1]+.5)*(cap-base),back+(cube.v[i+2]+.5)*(front-back)];
   g.vertex(pos,cube.v.slice(i+3,i+6),cube.v.slice(i+6,i+8));
  }
 }
 const bays=5,width=2*edge/bays,pier=.285;
 for(let i=0;i<=bays;i++){
  const x=-edge+i*width;
  block(stone,Math.max(-edge,x-pier/2),Math.min(edge,x+pier/2),bottom,top,-.23,.038);
 }
 // Solid stone between the two photographed rows, with a projecting pale fascia
 // at the head of the long lower lights. Cropped upper lights stop below the retained eave.
 block(stone,-edge,edge,6.43,7.36,-.23,.038);
 block(trim,-edge,edge,6.43,6.58,.039,.135);
 block(trim,-edge,edge,6.58,6.625,.035,.165);
 block(trim,-edge,edge,bottom,4.115,-.23,.050);
 block(trim,-edge,edge,7.32,7.37,.039,.087);
 for(let j=0;j<bays;j++){
  const a=-edge+j*width+pier/2,b=-edge+(j+1)*width-pier/2,c=(a+b)/2;
  for(const [low,high,transom] of [[4.115,6.43,5.985],[7.36,top,8.34]]){
   const posts=[a,c,b],s=.032;
   for(const x of posts)block(frame,Math.max(a,x-s),Math.min(b,x+s),low,high,-.195,-.074);
   for(const y of [low,transom,high])block(frame,a,b,Math.max(low,y-s),Math.min(high,y+s),-.195,-.065);
   for(const [x0,x1] of [[a+s,c-s],[c+s,b-s]])for(const [y0,y1] of [[low+s,transom-s],[transom+s,high-s]]){
    block(glass,x0,x1,y0,y1,-.196,-.177);
   }
  }
 }
 return {stone,trim,frame,glass};
}
function emit(engine){
 const door=Y.Yiyuan46,m=M.transform([door.origin[0],0,door.origin[1]],[1,1,1],door.rotation);
 const pieces=meshWindow(),colours={stone:'#c5c3b6',trim:'#d2d3c9',frame:'#8f9e9c',glass:'#718b91'};
 for(const [key,g] of Object.entries(pieces))engine.add('yiyuan46-window-'+key,g,m,colours[key],[key==='glass'?5:24,46,0,0]);
}
function clip(poly,axis,at,sign){
 const result=[];
 for(let j=0;j<poly.length;j++){
  const a=poly[j],b=poly[(j+1)%poly.length],da=(local(a)[axis]-at)*sign,db=(local(b)[axis]-at)*sign;
  if(da>=0)result.push(a);
  if((da>=0)!==(db>=0))result.push(a.map((v,k)=>v+(b[k]-v)*da/(da-db)));
 }
 return result;
}
function cutWall(v){
 const out=new Geo.Geometry(),planes=[[0,-edge,1],[0,edge,-1],[1,bottom,1],[1,top,-1]];
 function append(poly){for(let j=1;j+1<poly.length;j++){
  const a=poly[0],b=poly[j],c=poly[j+1];if(Math.hypot(...M.cross(M.sub(b.slice(0,3),a.slice(0,3)),M.sub(c.slice(0,3),a.slice(0,3))))>1e-7)out.v.push(...a,...b,...c);
 }}
 for(let i=0;i<v.length;i+=24){
  const tri=[0,8,16].map(n=>Array.from(v.slice(i+n,i+n+8)));
  if(tri.some(p=>Math.abs(local(p)[2])>.060)){append(tri);continue;}
  let inside=tri;
  for(const [axis,at,side] of planes){
   append(clip(inside,axis,at,-side));inside=clip(inside,axis,at,side);
   if(!inside.length)break;
  }
 }
 return out;
}
function fit(key,source,spatial,geometry){
 if(key===wall){
  const words=new Uint32Array(Float32Array.from(geometry.v).buffer);let h=2166136261;
  for(const w of words)h=Math.imul(h^w,16777619);h>>>=0;
  if(h===3843653748)return null;
  if(h!==1992839887||source.length!==28||source[21]!==46)throw Error('Unrecognized Yiyuan entrance wall '+h);
  const g=cutWall(Float32Array.from(geometry.v));return {data:source,geometry:g,spatial:Y.Visibility.prepare(source,g),count:1};
 }
 if(!handles(key))return null;
 const removed=new Set(),updates=new Map();
 for(let i=0;i<source.length;i+=28){
  if(source[i+21]!==46)continue;
  const row=source.subarray(i,i+28),p=local([row[12],0,row[14]]),w=Math.hypot(...row.slice(0,3));
  if(Math.abs(p[2])>.11)continue;
  const height=Math.hypot(...row.slice(4,7)),mat=row[20];
  // Two complete old panes and two complete surrounding frames. The lower storey
  // at these particular centres was already removed by the east-door cut.
  if(Math.abs(p[0]+2.314)<.005||Math.abs(p[0]-2.508)<.005){
   if(Math.abs(w-2.75)<.002&&((key==='box'&&mat===5&&Math.abs(height-2.624)<.004)||(key==='recessFrametrue'&&mat===9&&Math.abs(height-2.65)<.004)))removed.add(i/28);
  }
  if(key!=='box'||mat!==24||Math.abs(height-.13)>.001||Math.abs(p[0]+11.571)>.005&&Math.abs(p[0]-7.523)>.005)continue;
  if(Math.abs(w-(p[0]<0?23.141:15.046))>.005)continue;
  const amended=row.slice(),direction=p[0]<0?-1:1;
  const worldAxis=Y.Yiyuan46.world(1,0,0),base=Y.Yiyuan46.world(0,0,0);
  for(const axis of [0,1,2])amended[axis]*=(w-edge)/w;
  amended[12]+=direction*(worldAxis[0]-base[0])*edge/2;amended[14]+=direction*(worldAxis[2]-base[2])*edge/2;
  updates.set(i/28,amended);
 }
 if(!removed.size&&!updates.size)return null;
 if(removed.size!==2||updates.size!==(key==='box'?2:0))throw Error('Partial old Yiyuan window assembly '+key);
 const count=source.length/28-removed.size,data=new Float32Array(count*28),bounds=new Float32Array(count*5);
 let write=0;
 for(let i=0;i<source.length/28;i++){
  if(removed.has(i))continue;
  const change=updates.get(i);data.set(change||source.subarray(i*28,i*28+28),write*28);
  bounds.set(change?Y.Visibility.prepare(change,geometry):spatial.subarray(i*5,i*5+5),write*5);write++;
 }
 return {data,spatial:bounds,geometry,count};
}
Y.YiyuanEastWindows={emit,fit,handles};
})(YY);
