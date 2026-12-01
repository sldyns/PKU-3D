/* Grade the archived Jian Hall east stair approach between its two fixed
 * datums. The model supplies the stair dimensions and the street supplies
 * the actual ribbon edge. Only this prepared relief layer changes. */
(function(Y){'use strict';
 const M=Y.M;
 const registration={pickId:200,sourceX:26,sourceZ:9};
 const root=new Float32Array([.618220865726471,0,-.06157808005809784,0,0,1.006847620010376,0,0,.03371134027838707,0,.3384492099285126,0,-52.88318634033203,0,-279.1607666015625,1]);
 const angle=.09927785542711298,normal=[Math.sin(angle),Math.cos(angle)];
 const door=M.apply(root,[registration.sourceX,0,registration.sourceZ,1]);
 function mainPath(){
  const S=Y.JianStair238.fit,foot=[door[0]+normal[0]*(S.landing+S.run),door[2]+normal[1]*(S.landing+S.run)];
  const road=Y.CAMPUS.features.find(f=>f.properties.id==='way/240832225');
  let nearest=null;const pts=road.geometry.coordinates;
  for(let i=1;i<pts.length;i++){
   const a=pts[i-1],z=pts[i],v=[z[0]-a[0],z[1]-a[1]];
   const t=Math.max(0,Math.min(1,((foot[0]-a[0])*v[0]+(foot[1]-a[1])*v[1])/(v[0]*v[0]+v[1]*v[1])));
   const q=[a[0]+t*v[0],a[1]+t*v[1]],dist=Math.hypot(q[0]-foot[0],q[1]-foot[1]);
   if(!nearest||dist<nearest.dist)nearest={q,dist,segment:i-1};
  }
  const unit=nearest.q.map((v,i)=>(foot[i]-v)/nearest.dist),end=nearest.q.map((v,i)=>v+unit[i]*road.properties.width/2);
  return {points:[foot,[(foot[0]+end[0])/2+.5,(foot[1]+end[1])/2],end],road,segment:nearest.segment};
 }
 const mainKey='jian238-approach-main',lowKey='jian238-approach-low';
 function edges(v){
  const at=i=>[v[i],v[i+2]];
  return [[at(0),at(40)],[at(8),at(16)],[at(56),at(64)]];
 }
 function lerp(a,b,t){return a.map((v,i)=>v+(b[i]-v)*t);}
 function fitted(key,g){
  const {points,road,segment}=mainPath(),foot=points[0];
  const main=edges(Y.Geo.ribbon(points,1.65).v);
  // The first tread projects 4 mm past the nominal flight end.
  main[0]=[-.825,.825].map(u=>[foot[0]+u*normal[1]+.004*normal[0],foot[1]-u*normal[0]+.004*normal[1]]);
  const [inner,bend,outer]=main;
  const interpolate=(a,b,d)=>a.map((p,i)=>lerp(p,b[i],d/Math.hypot(b[i][0]-p[0],b[i][1]-p[1])));
  const join=interpolate(inner,bend,1.60);
  let sections;
  if(key===mainKey){
   // The through street changes direction at the next node. Take the actual
   // near edge of its drawn ribbon; the nominal half-width misses both corners.
   const v=Y.Geo.ribbon(road.geometry.coordinates,road.properties.width).v,i=segment*48;
   const point=j=>[v[i+j],v[i+j+2]],a=point(0),b=point(8);
   const cross=(a,b)=>a[0]*b[1]-a[1]*b[0],sub=(a,b)=>a.map((n,i)=>n-b[i]);
   for(let k=0;k<2;k++){
    const axis=sub(outer[k],bend[k]),edge=sub(b,a);
    outer[k]=lerp(bend[k],outer[k],cross(sub(a,bend[k]),edge)/cross(axis,edge));
   }
   sections=[inner,join,interpolate(inner,bend,6),bend,outer];
  }else{
   sections=edges(g.v);
   // Both branches terminate on the same level stone. The shorter branch
   // fills the west edge of the main strip up to the foot of the staircase.
   sections[2]=[join[0],inner[0]];
  }
  const mesh=new Y.Geo.Geometry(),point=(p,y)=>[p[0],y,p[1]];
  for(let i=1;i<sections.length;i++){
   const [a,d]=sections[i-1],[b,c]=sections[i],ring=[a,b,c,d];
   mesh.quad(...ring.map(p=>point(p,.12)));
   mesh.quad(...ring.slice().reverse().map(p=>point(p,0)));
   for(const [p,q] of [[a,b],[c,d],...(i===1?[[d,a]]:[]),...(i===sections.length-1?[[b,c]]:[])]){
    mesh.quad(point(q,.12),point(p,.12),point(p,0),point(q,0));
   }
  }
  const weight=(x,z)=>key===lowKey?0:Math.max(0,Math.min(1,((x-foot[0])*normal[0]+(z-foot[1])*normal[1]-1.60)/4.40));
  return {v:Float32Array.from(mesh.v),weight};
 }
 function walkArea(){
  const S=Y.JianStair238.fit,point=(u,d)=>[door[0]+u*normal[1]+d*normal[0],door[2]-u*normal[0]+d*normal[1]];
  // The visitor reaches the exposed landing. Its back edge ends at the
  // existing threshold; the building envelope still closes the interior.
  const across=S.width/2-.001,toe=S.landing+S.run+.003;
  const ring=[point(-across,0),point(across,0),point(across,toe),point(-across,toe)];
  return {pickId:200,ring:[...ring,ring[0]]};
 }
 function collect(key,geometry,rows,Y,court,wall,paving){
  const path=key===mainKey||key===lowKey,box=key==='box',rail=key==='cyl8_1',threshold=key==='v30-jian238-door-threshold';
  const barrier=key.startsWith('jian238-stair-cheek-')||/^v30-jian238-(?:door-reveal|door-lintel|low-red-leaf|unverified-upper-recess)$/.test(key);
  if(!path&&!box&&!rail&&!threshold&&!barrier)return;
  for(let i=0;i<rows.length;i+=28){
   if(rows[i+21]!==registration.pickId)continue;
   const m=rows.subarray(i,i+16),fit=Y.JianStair238.fit;
   if(rail&&rows[i+20]!==29)continue;
   if(box){
    const w=Math.hypot(m[0],m[2]),d=Math.hypot(m[8],m[10]);
    const tread=Math.abs(d-fit.run/fit.steps-.008)<.001&&Math.abs(m[5]-.18)<.001;
    const landing=Math.abs(d-fit.landing)<.001&&Math.abs(m[5]-.24)<.001;
    if(rows[i+20]!==10||Math.abs(w-fit.width)>.001||!tread&&!landing)continue;
   }
   if(threshold&&m[13]<Y.CampusTerrain.objectHeight(200,m[12],m[14])+fit.rise)continue;
   const v=geometry().v;
   for(let j=0;j<v.length;j+=24){
    const tri=[0,8,16].map(k=>M.apply(m,[v[j+k],v[j+k+1],v[j+k+2],1]).slice(0,3));
    if(barrier||rail){wall(200,tri);continue;}
    const n=M.cross(M.sub(tri[1],tri[0]),M.sub(tri[2],tri[0]));
    if(n[1]>.8*Math.hypot(...n)){
     if(path)paving(tri);else court(200,tri);
    }else if(box&&Math.abs(n[1])<.05*Math.hypot(...n))wall(200,tri);
   }
  }
 }
 Y.JianEastGround={handles:key=>key===mainKey||key===lowKey,fitted,walkArea,collect};
})(YY);
