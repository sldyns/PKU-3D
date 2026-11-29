/* The photographed west shore walk has transverse flags set flush in a
 * pebble bed with a narrow dressed edge. Fit only the bend seen in the
 * geotagged November 2026 walk. All three finishes share the original
 * two-metre ribbon and the same terrain surface. */
(function(Y){
'use strict';
const sourceKey='footpaths-pond-ground-cut-6',owner=687,first=6,last=8;
const keys=['site-walk-west-shore-pebbles','site-walk-west-shore-flags','site-walk-west-shore-edging'];
function selected(){
 const f=Y.CAMPUS.features.find(f=>f.properties.id==='way/1165051996'&&f.properties.pickId===owner);
 if(!f)return null;
 const line=f.geometry.coordinates;
 if(line[first]?.[0]!==-150.259||line[last+1]?.[0]!==-130.48)return null;
 return {line,width:f.properties.width,ribbon:Float32Array.from(Y.Geo.ribbon(line,f.properties.width,.12).v)};
}
function fit(key,rows,spatial,geometry){
 if(key!==sourceKey||rows.length!==28||rows[20]!==7||rows[21]!==0)return null;
 const road=selected();if(!road)return null;
 const v=geometry.v instanceof Float32Array?geometry.v:Float32Array.from(geometry.v),offsets=[];
 for(let j=first*48;j<(last+1)*48;j+=24)offsets.push(j);
 const removedTriangles=[];
 for(let i=0;i<v.length;i+=24){
  if(!offsets.some(j=>v[i]===road.ribbon[j]&&[1,2,8,9,10,16,17,18].every(k=>v[i+k]===road.ribbon[j+k])))continue;
  removedTriangles.push(i/24);
 }
 if(!removedTriangles.length)return null;
 if(removedTriangles.length!==offsets.length)throw Error('Review the west shore footpath source triangles');
 const next=new Float32Array(v.length-removedTriangles.length*24);
 let from=0,write=0;
 for(const id of removedTriangles){
  const at=id*24;next.set(v.subarray(from,at),write);write+=at-from;from=at+24;
 }
 next.set(v.subarray(from),write);
 return {data:rows,spatial:spatial||Y.Visibility.prepare(rows,{v:next}),geometry:{...geometry,v:next},count:1,removedTriangles};
}
function emit(engine){
 const road=selected();if(!road)return;
 const {line,ribbon,width}=road;
 const bed=new Y.Geo.Geometry(),flag=new Y.Geo.Geometry(),edge=new Y.Geo.Geometry();
 let station=0,count=0;
 // Keep the longitudinal rhythm continuous around both bends. Each patch
 // ends exactly on a shared ribbon cross section, including the last stone.
 let nextStart=.18,nextEnd=.60,half=.25,shift=0;
 function advance(){
  count++;
  nextStart=nextEnd+.25+.045*(count%3);
  nextEnd=nextStart+.395+.031*(count%4);
  // Five visible cross-sections put the flag edges near one quarter and
  // three quarters of the way across the paved width.
  half=.243+.006*(count%4);shift=.012*((count%3)-1);
 }
 for(let n=first;n<=last;n++){
  const j=n*48,seg=Math.hypot(line[n+1][0]-line[n][0],line[n+1][1]-line[n][1]);
  const corners=[0,8,16,40].map(k=>[ribbon[j+k],ribbon[j+k+1],ribbon[j+k+2]]);
  function point(s,u){
   const t=(s-station)/seg;
   // At either side interpolate the exact Float32 road edge. No newly
   // estimated offset can move a bend or widen the walk.
   return [0,1,2].map(k=>(corners[0][k]+(corners[1][k]-corners[0][k])*t)*(1-u)+
     (corners[3][k]+(corners[2][k]-corners[3][k])*t)*u);
  }
  function surface(mesh,a,b,left,right){
   const verts=[point(a,left),point(b,left),point(b,right),point(a,right)];
   for(const tri of [[0,1,2],[0,2,3]]){
    const p=tri.map(i=>verts[i]);mesh.tri(...p,p.map(q=>[q[0],q[2]]),[[0,1,0],[0,1,0],[0,1,0]]);
   }
  }
  const kerb=.075/width,end=station+seg;
  surface(edge,station,end,0,kerb);surface(edge,station,end,1-kerb,1);
  let a=station;
  while(a<end-1e-8){
   if(a>=nextEnd-1e-8)advance();
   const inset=a>=nextStart-1e-8,b=Math.min(end,inset?nextEnd:nextStart);
   if(inset){
    const left=.5-half+shift,right=.5+half+shift;
    surface(bed,a,b,kerb,left);surface(flag,a,b,left,right);surface(bed,a,b,right,1-kerb);
   }else surface(bed,a,b,kerb,1-kerb);
   a=b;
  }
  station=end;
 }
 for(const [i,g,col,mat] of [[0,bed,'#756963',55],[1,flag,'#8a8883',21],[2,edge,'#8b7d75',21]])
  engine.add(keys[i],g,Y.M.identity(),col,[mat,owner,0,0]);
}
Y.WestShoreFootpath={sourceKey,handles:key=>key===sourceKey,fit,emit};
})(YY);
