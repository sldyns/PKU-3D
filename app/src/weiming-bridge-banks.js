/* Bank returns at the three Weiming inlets. The side views of Naihe and
 * Erfen show rough stones in low earth banks abutting the dressed masonry.
 * Hudong's northeast road photograph shows a low shoulder at the ramp.
 * Widths and submerged toes are proportional fits to the existing terrain. */
(function(Y){
'use strict';
const designs=[
 {id:146,body:5.5,apron:.34,fall:.60,earth:'#86836b',stone:'#999583'},
 {id:276,body:9.0,apron:.28,fall:.70,earth:'#897f65',stone:'#a39a83'},
 {id:440,body:12.8,apron:.17,fall:.81,earth:'#897e69',stone:'#a39989'}
];
const water=-.630,dryLine=water+.035;
const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
function distanceTo(lane,x,z){
 const dx=x-lane.a[0],dz=z-lane.a[1],t=clamp(dx*lane.ux+dz*lane.uz,0,lane.length);
 return [t,Math.hypot(dx-lane.ux*t,dz-lane.uz*t)];
}
function lane(a,b,width,level){
 const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
 return {a,b,length,width,level,ux:dx/length,uz:dz/length};
}
// Match the actual triangulated shore apron, including its mitered junction
// and gradual widening. Outside the ribbon, continue from its closest edge.
function apronSurface(v){
 const faces=[],boundaries=new Map(),key=p=>p[0].toFixed(4)+','+p[2].toFixed(4);
 for(let i=0;i<v.length;i+=24){
  const tri=[0,8,16].map(k=>[v[i+k],v[i+k+1],v[i+k+2]]);
  const [a,b,c]=tri,dx=b[0]-a[0],dz=b[2]-a[2],ex=c[0]-a[0],ez=c[2]-a[2],det=dx*ez-dz*ex;
  if(Math.abs(det)<1e-9)continue;
  faces.push({a,b,c,dx,dz,ex,ez,det});
  for(let j=0;j<3;j++){
   const from=tri[j],to=tri[(j+1)%3],k=[key(from),key(to)].sort().join('|');
   if(boundaries.has(k))boundaries.delete(k);else boundaries.set(k,[from,to]);
  }
 }
 const edges=[...boundaries.values()];
 return (x,z)=>{
  for(const {a,b,c,dx,dz,ex,ez,det} of faces){
   const rx=x-a[0],rz=z-a[2],u=(rx*ez-rz*ex)/det,w=(dx*rz-dz*rx)/det;
   if(u>=0&&w>=0&&u+w<=1)return [0,a[1]+u*(b[1]-a[1])+w*(c[1]-a[1])];
  }
  let distance=Infinity,level=0;
  for(const [a,b] of edges){
   const dx=b[0]-a[0],dz=b[2]-a[2],len=dx*dx+dz*dz;if(!len)continue;
   const t=clamp(((x-a[0])*dx+(z-a[2])*dz)/len,0,1);
   const d=(x-a[0]-dx*t)**2+(z-a[2]-dz*t)**2;
   if(d<distance){distance=d;level=a[1]+(b[1]-a[1])*t;}
  }
  return [Math.sqrt(distance),level];
 };
}
function bank(design,end,ground,terrain){
 const source=Y.WeimingBridges310,C=Y.WaterCrossingContact,f=C.frame(design.id);
 const node=source.nodes.find(n=>n.bridge===design.id&&n.end===end);
 const bearing=(f.L-design.body)/2;
 const w=(t,s)=>{const [x,,z]=f.point(end?f.L-t:t,s,0);return [x,z];};
 const bridge=lane(node.node,w(bearing+.3,0),t=>f.widthAt(end?f.L-t:t),(t)=>C.deckHeight(f.id,end?f.L-t:t,ground));
 const lanes=[bridge];
 for(const p of node.plans){
  const a=p.a,b=a.map((v,i)=>v+(p.b[i]-v)*p.end/p.L);
  const raw=source.split(p.raw,p).top;
  const native=terrain.warp('site-walk-weiming-fill-input',raw);
  const fitted=C.fit('weiming310-approach-'+p.f.properties.pickId+'-'+p.segment,native,ground);
  lanes.push({...lane(a,b,t=>C.approachWidth(p,t)),sample:apronSurface(fitted.v)});
 }
 // The closed top is below the native paving and above its soffit. Each
 // branch descends to the local grade on the same station as its signed road.
 // Use the lower pavement where mitered road profiles overlap.
 function elevation(t,s){
  const [x,z]=w(t,s),natural=ground(x,z),base=natural-.065;
  let skin=base,ceiling=Infinity;
  const ripple=.14*Math.sin(.93*t+s*.57)+.09*Math.sin(s*1.64-t*.78+end);
  for(const edge of lanes){
   let across,road;
   if(edge.sample)[across,road]=edge.sample(x,z);
   else{
    const [along,d]=distanceTo(edge,x,z);across=d-edge.width(along)/2;road=edge.level(along);
   }
   if(across<.24)ceiling=Math.min(ceiling,road-.040);
   const beyond=Math.max(0,across-Math.max(.27,design.apron+ripple));
   skin=Math.max(skin,road-.047-beyond*design.fall);
  }
  skin=Math.min(skin,ceiling);
  // Feather the fill into the end masonry in the longitudinal direction.
  // The last dressed stones and the whole open barrel remain exposed.
  const endWeight=clamp((bearing+.63-t)/.65,0,1);
  return [x,base+(skin-base)*endWeight,z,natural];
 }
 const ends=lanes.flatMap(l=>[l.a,l.b]).map(([x,z])=>{const [t,s]=f.local(x,z);return [end?f.L-t:t,s];});
 const xs=ends.map(q=>q[0]),zs=ends.map(q=>q[1]);
 return {f,w,bearing,elevation,lanes,bounds:[Math.min(...xs)-4,Math.min(...zs)-4,bearing+.66,Math.max(...zs)+4]};
}
function clip(poly,distance){
 const out=[];
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],da=distance(a),db=distance(b);
  if(da>=0)out.push(a);
  if((da>0&&db<0)||(da<0&&db>0))out.push(a.map((v,k)=>v+(b[k]-v)*da/(da-db)));
 }
 return out;
}
function triangles(target,poly){
 for(let i=2;i<poly.length;i++)target.tri(poly[0].slice(0,3),poly[i-1].slice(0,3),poly[i].slice(0,3));
}
function divide(mesh,poly){
 triangles(mesh.dry,clip(poly,p=>p[1]-dryLine));
 triangles(mesh.wet,clip(poly,p=>dryLine-p[1]));
}
function soil(mesh,b,end){
 const [t0,s0,t1,s1]=b.bounds,nt=Math.ceil((t1-t0)/.33),ns=Math.ceil((s1-s0)/.33);
 let last;
 for(let i=0;i<=nt;i++){
  const t=t0+(t1-t0)*i/nt;
  const row=Array.from({length:ns+1},(_,j)=>b.elevation(t,s0+(s1-s0)*j/ns));
  if(last)for(let j=1;j<=ns;j++){
   const a=last[j-1],c=row[j],corners=[a,last[j],c,row[j-1]];
   if(end)corners.reverse();
   for(const tri of [[corners[0],corners[1],corners[2]],[corners[0],corners[2],corners[3]]]){
    // Scissor the exposed fill slightly below the existing terrain; no
    // extended coplanar sheet or square patch remains at the dry toe.
    divide(mesh,clip(tri,p=>p[1]-p[3]+.035));
   }
  }
  last=row;
 }
}
function revetment(mesh,b,d,end){
 // In the west channel individual boulders interrupt the earth shoulder.
 // At Erfen a short, denser rubble return adjoins the dressed end. Hudong's
 // road-facing landing has earth shoulders, with no evidenced boulder row.
 if(d.id===440)return;
 const rnd=Y.M.rng(d.id*127+end);
 for(const side of [-1,1]){
  const distances=d.id===146
   ?(side===1?[.05,.48,1.56,2.78]:[.16,.40,.94,2.12])
   :(side===1?[.04,.38,.59,1.06,1.84,2.12]:[.13,.25,.76,1.02,1.58,2.44]);
  for(const distance of distances){
   const t=b.bearing-distance+(rnd()-.5)*.19;
   const s=side*(b.f.width/2+.76+.76*rnd());
   const [x,y,z]=b.elevation(t,s);
   const reach=.30+.21*rnd(),depth=.26+.16*rnd(),rise=.085+.095*rnd();
   if(y<water-.4||b.lanes.some(l=>{
    const [along,dist]=distanceTo(l,x,z);return dist<l.width(along)/2+Math.max(reach,depth)+.14;
   }))continue;
   const rings=[[],[],[]];
   for(let j=0;j<7;j++){
    const a=(j+.24*(rnd()-.5))*2*Math.PI/7,r=.77+.25*rnd();
    const dt=reach*r*Math.cos(a),ds=depth*r*Math.sin(a);
    for(const [k,scale,h] of [[0,.68,-.30],[1,1,-.018],[2,.68,rise]]){
     const [px,pz]=b.w(t+dt*scale,s+ds*scale);
     const level=y+.32*(b.elevation(t+dt*scale,s+ds*scale)[1]-y);
     rings[k].push([px,level+h+rise*.08*Math.sin(a),pz]);
    }
   }
   for(let j=0;j<7;j++){
    const n=(j+1)%7;
    for(let k=1;k<3;k++){
     const q=[rings[k-1][j],rings[k][j],rings[k][n],rings[k-1][n]];
     divide(mesh,end?q.reverse():q);
    }
    const cap=[[x,y+rise*1.11,z],rings[2][n],rings[2][j]];
    divide(mesh,end?cap.reverse():cap);
   }
  }
 }
}
function emit(engine,height){
 for(const d of designs){
  const parts=()=>({dry:new Y.Geo.Geometry(),wet:new Y.Geo.Geometry()}),earth=parts(),stones=parts();
  for(const end of [0,1]){
   const b=bank(d,end,height,engine.terrain||Y.CampusTerrain);soil(earth,b,end);revetment(stones,b,d,end);
  }
  for(const [name,mesh,color,material] of [['earth',earth,d.earth,0],['stone',stones,d.stone,24]]){
   for(const [zone,g] of Object.entries(mesh))if(g.v.length)
    engine.add('weiming-bridge-bank-'+d.id+'-'+name+'-'+zone,g,Y.M.identity(),color,[material,d.id,0,0]);
  }
 }
}
Y.WeimingBridgeBanks={emit};
})(YY);
