/* Road mouths on Wusi Road, Lijiao West Road and Shaoyuan Road. The mapped
 * centre lines and the outer ends of the existing carriageways are retained.
 * Corner setbacks are fitted to the winter campus aerial and the entrance photographs. */
(function(Y){
'use strict';
const roadKey='roads-pond-ground-cut-5',apronKey='site-walk-campus-road-junctions',armKey='roads-pond-junction-approaches';
const sites=[
 {node:[215.081,369.356],roads:[36,37,88],radius:.60},
 {node:[106.517913,433.978],roads:[31,30,87],radius:3.20},
 {node:[-309.042,419.777],roads:[62,417],radius:3.60}
];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1],cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
const minus=(a,b)=>[a[0]-b[0],a[1]-b[1]];
const lerp=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const point=(a,d,t)=>[a[0]+d[0]*t,a[1]+d[1]*t];
const unit=a=>{const n=Math.hypot(...a);return [a[0]/n,a[1]/n];};
function signature(v,i){
 return [0,8,16].map(k=>Math.fround(v[i+k])+','+Math.fround(v[i+k+2])).sort().join('/');
}
function upTriangle(g,a,b,c,finish){
 const area=cross(minus(b,a),minus(c,a));if(Math.abs(area)<1e-6)return;
 const points=area<0?[a,b,c]:[a,c,b];
 g.tri(...points.map(p=>[p[0],.12,p[1]]),finish?points.map(p=>[0,finish(p)]):undefined);
}
function armAt(feature,node,index,other,faces,sleeves){
 const coords=feature.geometry.coordinates,quad=Y.Geo.ribbon(coords,feature.properties.width,.12);
 const off=48*Math.min(index,other);
 faces.add(signature(quad.v,off));faces.add(signature(quad.v,off+24));
 const [a,b,c,d]=[0,8,16,40].map(i=>[Math.fround(quad.v[off+i]),Math.fround(quad.v[off+i+2])]);
 const [left,endLeft,endRight,right]=other>index?[a,b,c,d]:[c,d,a,b];
 const delta=minus(coords[other],node),t=Math.min(.90,9/Math.hypot(...delta));
 const cutLeft=lerp(left,endLeft,t),cutRight=lerp(right,endRight,t);
 const id=feature.properties.pickId;
 const finish=id===36||id===88?()=>-36:id===37?p=>p===cutLeft||p===cutRight?-36:0:null;
 upTriangle(sleeves,cutLeft,endLeft,endRight,finish);upTriangle(sleeves,cutLeft,endRight,cutRight,finish);
 return {left,right,cutLeft,cutRight,dirLeft:unit(minus(endLeft,left)),dirRight:unit(minus(endRight,right)),angle:Math.atan2(delta[1],delta[0])};
}
function corner(a,b,radius){
 const d=a.dirLeft,e=b.dirRight,det=cross(d,e),turn=dot(d,e);
 if(det<.03||turn<-.97)return [lerp(a.left,b.right,.5)];
 const c=point(a.left,d,cross(minus(b.right,a.left),e)/det);
 const theta=Math.acos(Math.max(-1,Math.min(1,turn)));
 const run=Math.min(radius/Math.tan(theta/2),dot(minus(a.cutLeft,c),d)-.10,dot(minus(b.cutRight,c),e)-.10);
 if(run<=0)return [c];
 const start=point(c,d,run),end=point(c,e,run),out=[];
 // The tangent arc ends meet each existing straight curb without a kink.
 const r=run*Math.tan(theta/2),centre=point(start,[-d[1],d[0]],r);
 const first=Math.atan2(start[1]-centre[1],start[0]-centre[0]),sweep=theta-Math.PI;
 for(let i=0;i<=6;i++){
  const t=first+sweep*i/6;
  out.push(i===0?start:i===6?end:[centre[0]+r*Math.cos(t),centre[1]+r*Math.sin(t)]);
 }
 return out;
}
function teachingLandings(ring,g){
 // These are the two existing ends of the teaching promenade at the north
 // and south curbs of Dongnanmen Street. The health track crosses on asphalt.
 for(const [west,east,z,side] of [[217.68930,223.05055,365.8,-1],[218.05928,222.17928,372.3,1]]){
  const stations=[west,east];
  for(let i=0;i<ring.length;i++){
   const a=ring[i],b=ring[(i+1)%ring.length];
   if(a[0]>west&&a[0]<east)stations.push(a[0]);
   if((a[1]>z)!==(b[1]>z)){
    const x=a[0]+(z-a[1])*(b[0]-a[0])/(b[1]-a[1]);
    if(x>west&&x<east)stations.push(x);
   }
  }
  const xs=[...new Set(stations)].sort((a,b)=>a-b);
  const edgeAt=x=>{
   const crossings=[];
   for(let i=0;i<ring.length;i++){
    const a=ring[i],b=ring[(i+1)%ring.length],dx=b[0]-a[0];
    if(Math.abs(dx)<1e-9||x<Math.min(a[0],b[0])||x>Math.max(a[0],b[0]))continue;
    const slope=(b[1]-a[1])/dx;
    crossings.push({height:a[1]+(x-a[0])*slope,slope});
   }
   return crossings.sort((a,b)=>side*(b.height-a.height))[0];
  };
  for(let i=1;i<xs.length;i++){
   const a=xs[i-1],b=xs[i],mid=(a+b)/2;if(b-a<1e-5)continue;
   const edge=edgeAt(mid);if(!edge||side*(z-edge.height)<.00001)continue;
   const line=x=>edge.height+(x-mid)*edge.slope;
   const corners=[[a,.145,z],[b,.145,z],[b,.12,line(b)],[a,.12,line(a)]];
   if(side<0)corners.reverse();
   g.quad(...corners);
  }
 }
}
let prepared;
function prepare(){
 if(prepared)return prepared;
 const faces=new Set(),field=new Y.Geo.Geometry(),sleeves=new Y.Geo.Geometry(),landings=new Y.Geo.Geometry();
 for(const site of sites){
  const arms=[];
  for(const id of site.roads){
   const f=Y.CAMPUS.features.find(f=>f.properties.pickId===id);
   const coords=f.geometry.coordinates,n=coords.findIndex(p=>p[0]===site.node[0]&&p[1]===site.node[1]);
   if(n<0)throw Error('Review mapped campus road junction '+id);
   for(const j of [n-1,n+1])if(j>=0&&j<coords.length)arms.push(armAt(f,site.node,n,j,faces,sleeves));
  }
  arms.sort((a,b)=>a.angle-b.angle);
  const ring=[];
  arms.forEach((a,i)=>ring.push(a.cutRight,a.cutLeft,...corner(a,arms[(i+1)%arms.length],site.radius)));
  const finish=site.roads.includes(36)?()=>-36:null;
  for(let i=0;i<ring.length;i++)upTriangle(field,site.node,ring[i],ring[(i+1)%ring.length],finish);
  if(site.roads.includes(36))teachingLandings(ring,landings);
 }
 prepared={faces,field,sleeves,landings};return prepared;
}
function fit(key,rows,spatial,g){
 if(key!==roadKey)return null;
 const {faces}=prepare(),v=g.v instanceof Float32Array?g.v:new Float32Array(g.v),removedTriangles=[];
 for(let i=0;i<v.length;i+=24)if(faces.has(signature(v,i)))removedTriangles.push(i/24);
 if(!removedTriangles.length)return null;
 if(removedTriangles.length!==faces.size)throw Error('Review campus road intersection source faces');
 const out=new Float32Array(v.length-removedTriangles.length*24);let read=0,write=0;
 for(const tri of removedTriangles){const stop=tri*24;out.set(v.subarray(read,stop),write);write+=stop-read;read=stop+24;}
 out.set(v.subarray(read),write);
 const geometry={v:out,detailWidth:g.detailWidth||0};
 return {geometry,data:rows,spatial:Y.Visibility.prepare(rows,geometry),count:rows.length/28,removedTriangles};
}
function emit(engine){
 const {field,sleeves,landings}=prepare();
 for(const [key,g] of [[armKey,sleeves],[apronKey,field]])engine.add(key,g,Y.M.identity(),'#9a9f96',[15,0,0,0]);
 engine.add('site-walk-campus-junction-landings',landings,Y.M.identity(),'#c1c1b9',[55,0,0,0]);
}
Y.CampusRoadJunctions={handles:key=>key===roadKey,fit,emit};
})(YY);
