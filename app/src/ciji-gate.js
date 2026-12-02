/* Ciji Temple's surviving gate, registered from the two opposing ground views.
 * Model metres. The museum lists the span and depth, the vertical stations and
 * the extent of the protective rail are photographic fits. Local +z faces the lake. */
(function(Y){'use strict';
const M=Y.M,G=Y.Geo,id=1108,centre=[24.4,-86.5],angle=Math.PI+9.6*Math.PI/180;
const oldAngle=Math.PI-.16,original=[23,-86.5],sx=4.3/5.8,sz=3/3.5;
const sin=Math.sin(angle),cos=Math.cos(angle),oldSin=Math.sin(oldAngle),oldCos=Math.cos(oldAngle);
const ringKey='v24-temple-stone-arch-ring',wallKey='v24-temple-arched-spandrel',cornersKey='1108-pale-chamfer-corners';
const warped=new Set([ringKey,wallKey,cornersKey]);
const legacy=new Set([...warped,'box','sphereSmooth','cyl8_1','v9-roof-hipgable','v9-cover-tiles-6.9-4.65-1.43-hipgable','1108-original-roof-soffit-contact']);
const stations=[[0,.02],[.18,.46],[1.15,1.60],[2.30,2.13],[3.47,3.015],[4.425,3.52],[5.58,4.13],[7.42,5.66]];
const roofBase=4.13,roofScale=(5.66-roofBase)/(7.42-5.58);
function level(y){
 let i=1;while(i<stations.length-1&&stations[i][0]<y)i++;
 const [a,b]=stations[i-1],[c,d]=stations[i];return b+(y-a)*(d-b)/(c-a);
}
function plan(x,z){return [centre[0]+cos*x+sin*z,centre[1]-sin*x+cos*z];}
function transformVector(x,z){
 const u=(oldCos*x-oldSin*z)*sx,v=(oldSin*x+oldCos*z)*sz;
 return [cos*u+sin*v,-sin*u+cos*v];
}
// Map the corners of a box independently where it crosses a facade band. This
// lets the eaves keep their original tile geometry while the doorway stays tall.
function fitRow(key,rows,i){
 if(!legacy.has(key)||rows[i+21]!==id)return false;
 const x=rows[i+12]-original[0],y=rows[i+13]-.10,z=rows[i+14]-original[1];
 const delta=transformVector(x,z),facade=warped.has(key);
 const half=key==='box'?Math.abs(rows[i+5])*.5:0;
 let sy=facade?1:(level(y+.002)-level(y-.002))/.004;
 if(key==='v9-roof-hipgable'||key.startsWith('v9-cover-tiles-'))sy=roofScale;
 let cy=facade?0:level(y);
 if(half>.0001){const a=level(y-half),b=level(y+half);sy=(b-a)/(2*half);cy=(a+b)*.5;}
 for(let col=0;col<12;col+=4){
  const v=transformVector(rows[i+col],rows[i+col+2]);
  rows[i+col]=v[0];rows[i+col+2]=v[1];rows[i+col+1]*=sy;
 }
 rows[i+12]=centre[0]+delta[0];rows[i+13]=cy;rows[i+14]=centre[1]+delta[1];
 if((key===wallKey||key==='box')&&rows[i+20]===24&&(Math.abs(rows[i+23]-.5)<.001||key===wallKey))rows.set(M.color('#973d40'),i+16);
 return true;
}
function fit(key,rows,geometry){
 if(!warped.has(key))return null;
 const v=geometry.v,out=new G.Geometry();
 for(let k=0;k<v.length;k+=24){
  const p=[],uv=[];
  for(let j=k;j<k+24;j+=8){p.push([v[j],level(v[j+1]),v[j+2]]);uv.push([v[j+6],v[j+7]]);}
  out.tri(...p,uv);
 }
 return {geometry:out,data:rows,spatial:Y.Visibility.prepare(rows,out),count:rows.length/28};
}
// A rounded relief stroke with a broad bed and a shallow ridge. Points are in
// the facade plane, so its undercut and its shadow remain visible at an angle.
function ribbon(g,points,face,base,rise,width){
 let previous;
 for(let i=0;i<points.length;i++){
  const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)];
  const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;
  const scale=(points[i][2]??1)*width,ring=[[-1,0],[-.67,.65],[0,1],[.67,.65],[1,0]].map(([d,h])=>[
   points[i][0]-dy/l*d*scale,points[i][1]+dx/l*d*scale,face*(base+h*rise)]);
  if(previous)for(let k=1;k<ring.length;k++){
   if(face>0)g.quad(previous[k-1],ring[k-1],ring[k],previous[k]);
   else g.quad(previous[k],ring[k],ring[k-1],previous[k-1]);
  }
  previous=ring;
 }
}
function scrolledBand(face,stone,fillet,carving){
 const cy=2.13,rx=1.17*sx,ry=level(3.47)-cy,curve=(t,r,h)=>[Math.cos(t)*(rx+r),cy+Math.sin(t)*(ry+h)];
 // The reveal and outer bead project beyond the backing stone.
 function piece(a,b,inner,outer){const pa=curve(a,...inner),pb=curve(b,...inner),pc=curve(b,...outer),pd=curve(a,...outer);
  const p=[pa,pb,pc,pd].map(([x,y])=>[x,y,face*1.554]);if(face>0)p.reverse();stone.quad(...p);}
 const edge=[];
 for(let i=0;i<=64;i++){const t=i*Math.PI/64;edge.push(curve(t,.37,.35));if(i)piece(t-Math.PI/64,t,[0,0],[.38,.36]);}
 ribbon(fillet,edge,face,1.557,.022,.024);
 const spiral=(mid,side)=>{
  // The tendril rolls back into itself around a teardrop bud between two leaves.
  const list=[];
  for(let k=0;k<=27;k++){
   const t=k/27,phi=-1.35+t*5.85,r=.13*(1-.82*t);
   const arc=mid+side*(r*Math.cos(phi)-.036)/1.05,dr=.188+r*Math.sin(phi);
   list.push([...curve(arc,dr,dr*.95),.94-.55*t]);
  }
  ribbon(carving,list,face,1.557,.049,.043);
  const leaf=[];for(let k=0;k<=12;k++){
   const t=k/12,arc=mid+side*(.014+.205*t),dr=.076+.188*t*t;
   leaf.push([...curve(arc,dr,dr*.95),.1+Math.sin(Math.PI*t)*1.05]);}
  ribbon(carving,leaf,face,1.558,.039,.044);
 };
 for(const side of [-1,1])for(let i=0;i<4;i++)spiral(side===1?.135+i*.355:Math.PI-.135-i*.355,side);
 for(const s of [-1,1]){
  const x0=s*rx,x1=s*(rx+.38),lo=1.60;
  let p=[[x0,lo],[x1,lo],[x1,cy],[x0,cy]].map(([x,y])=>[x,y,face*1.554]);
  if(s*face<0)p.reverse();stone.quad(...p);
  ribbon(fillet,[[x1,lo],[x1,cy]],face,1.557,.022,.024);
  let vine=[];for(let k=0;k<=46;k++){const t=k/46,phi=-1.55+6.05*t,r=.143*(1-.82*t);
   vine.push([s*(rx+.18+r*Math.cos(phi)),cy-.20+r*Math.sin(phi),1-.49*t]);}
  ribbon(carving,vine,face,1.558,.041,.030);
  for(let j=0;j<3;j++){const leaf=[];for(let k=0;k<=12;k++){const t=k/12;
   leaf.push([s*(rx+.035+.30*t),lo+.025+.12*Math.sin(Math.PI*t)+.075*j,(.05+Math.sin(Math.PI*t))]);}
   ribbon(carving,leaf,face,1.558,.026,.018);}
 }
}
function ornament(face,stone,carving){
 for(const side of [-1,1])for(const top of [false,true]){
  const x=side*2.025,y=top?3.52:1.59,d=top?-1:1,w=.34;
  let v=[[x,y],[x-side*w,y],[x,y+d*w]].map(([u,h])=>[u,h,face*1.560]);
  if(side*d*face>0)v.reverse();stone.tri(...v);
  for(let j=0;j<3;j++){const line=[];
   for(let i=0;i<=16;i++){const t=i/16;line.push([x-side*(.045+.20*t),y+d*(.035+.08*Math.sin(Math.PI*t)+j*.033*(1-t)),.12+.84*Math.sin(Math.PI*t)]);}
   ribbon(carving,line,face,1.563,.016,.010);}
 }
}
function local(x,z){
 const dx=x-centre[0],dz=z-centre[1];return [cos*dx-sin*dz,sin*dx+cos*dz];
}
// Close exactly against the existing north terrace's straight rear masonry edge.
function northEdge(u){
 const a=local(16.2,-87.75),b=local(31.6,-90.25);
 return a[1]+(b[1]-a[1])*(u-a[0])/(b[0]-a[0]);
}
// The short western return spans the rear corner of the lake terrace and
// stops on the centreline of the mapped south-shore footpath.
const westEnd=local(16.2,-87.75)[0],westSeam=4.7;
const shore=Y.CAMPUS.features.find(f=>f.properties.id==='way/240825571');
const [shoreFrom,shoreTo]=shore.geometry.coordinates.slice(8,10).map(p=>local(...p));
function shoreCentre(u){
 return shoreFrom[1]+(u-shoreFrom[0])*(shoreTo[1]-shoreFrom[1])/(shoreTo[0]-shoreFrom[0]);
}
function pavingHeight(x,z,ground,anchor){
 const [u,v]=local(x,z),end=northEdge(u);
 const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
 const apron=.145+.106*smooth((v+1.7)/(end+1.7));
 const north=smooth((v-end+2.0)/2.0);
 const inner=smooth((v+5.7)/2.0)*smooth((4.65-Math.abs(u))/1.30);
 const road=roadCentreAt(v),edge=road===null?0:smooth((roadHalfWidth+.40-Math.abs(u-road))/.80);
 const fit=north+(1-north)*inner,verge=ground(x,z)+.035+.085*edge;
 const original=verge+(anchor+apron-verge)*fit;
 if(u<=westSeam)return original;
 // Meet the terrace at its rear edge and the road at its actual finish.
 // At the seam reuse the heights of the existing irregular paving.
 const toe=shoreCentre(u),roadTop=ground(x,z)+.123;
 const returnHeight=roadTop+(anchor+.251-roadTop)*smooth((v-toe)/(end-toe));
 return original+(returnHeight-original)*smooth((u-westSeam)/.8);
}
function apronMeshes(){
 const groups=Array.from({length:5},()=>new G.Geometry());
 function noise(i,j,k){const t=Math.sin(i*139.4+j*63.9+k*81.7)*16798.45;return t-Math.floor(t);}
 function clip(poly,nx,nz,d){
  const out=[];
  for(let i=0;i<poly.length;i++){
   const a=poly[i],b=poly[(i+1)%poly.length],v=a[0]*nx+a[1]*nz-d,w=b[0]*nx+b[1]*nz-d;
   if(v<=0)out.push(a);
   if((v<0)!==(w<0)){const t=v/(v-w);out.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);}
  }return out;
 }
 const point=(a,h)=>{const [x,z]=plan(...a);return [x,pavingHeight(x,z,()=>0,0)+h,z];};
 function pave(left,right,start,end,columns,rows,outline,seed){
  const cells=[];
  for(let j=0;j<rows;j++){
   const row=[];cells.push(row);
   for(let i=0;i<columns;i++)row.push([
    left+(i+.13+.74*noise(i+seed,j,1))*(right-left)/columns,
    start+(j+.12+.76*noise(i+seed,j,2))*(end-start)/rows
   ]);
  }
  for(let j=0;j<rows;j++)for(let i=0;i<columns;i++){
   const a=cells[j][i];let poly=outline;
   for(let v=Math.max(0,j-2);v<=Math.min(rows-1,j+2);v++)for(let u=Math.max(0,i-2);u<=Math.min(columns-1,i+2);u++){
    if(v===j&&u===i)continue;const b=cells[v][u],dx=b[0]-a[0],dz=b[1]-a[1];
    poly=clip(poly,dx,dz,(dx*(a[0]+b[0])+dz*(a[1]+b[1]))*.5);
   }
   if(poly.length<3)continue;
   const mid=poly.reduce((p,q)=>[p[0]+q[0]/poly.length,p[1]+q[1]/poly.length],[0,0]);
   const inset=poly.map(p=>[mid[0]+(p[0]-mid[0])*.966,mid[1]+(p[1]-mid[1])*.966]);
   const stone=groups[1+Math.floor(noise(i+seed,j,3)*4)],lift=.006;
   for(let k=1;k<poly.length-1;k++)for(const [g,ring,h] of [[groups[0],poly,0],[stone,inset,lift]]){
    const tri=[ring[0],ring[k],ring[k+1]].map(p=>point(p,h));g.tri(...tri,tri.map(p=>[p[0],p[2]]));
   }
  }
 }
 pave(-westSeam,westSeam,-6.15,4,12,15,[[-westSeam,-6.15],[-westSeam,northEdge(-westSeam)],
  [westSeam,northEdge(westSeam)],[westSeam,-6.15]],0);
 // Same stone and mortar courses across the photographed west side aisle.
 // The opposite edge follows the existing road rather than crossing the lawn.
 pave(westSeam,westEnd,shoreCentre(westEnd),northEdge(westEnd),5,4,[
  [westSeam,shoreCentre(westSeam)],[westSeam,northEdge(westSeam)],
  [westEnd,northEdge(westEnd)],[westEnd,shoreCentre(westEnd)]],12);
 return groups;
}
function fitApron(key,geometry,ground,anchor){
 if(!key.startsWith('site-walk-ciji-'))return null;
 const src=geometry.v,v=new Float32Array(src),h=key==='site-walk-ciji-bed'?0:.006;
 for(let i=0;i<v.length;i+=24){const p=[];
  for(let j=i;j<i+24;j+=8){v[j+1]=pavingHeight(v[j],v[j+2],ground,anchor)+h;p.push([v[j],v[j+1],v[j+2]]);}
  const n=M.norm(M.cross(M.sub(p[1],p[0]),M.sub(p[2],p[0])));for(let j=i;j<i+24;j+=8)v.set(n,j+3);
 }
 return {v};
}
// A section travels along a moulding. Successive sections share the joint at
// every bend, including where a raking ridge rolls up at the eave.
function moulding(g,path,section){
 let prev;
 for(let i=0;i<path.length;i++){
  const p=path[i],d=M.norm(M.sub(path[Math.min(i+1,path.length-1)],path[Math.max(0,i-1)]));
  const side=M.norm(M.cross(d,Math.abs(d[1])>.98?[0,0,1]:[0,1,0])),up=M.cross(side,d);
  const ring=section.map(([u,v])=>M.add(M.add(p,M.mul(side,u)),M.mul(up,v)));
  if(prev)for(let k=0;k<ring.length;k++){
   const j=(k+1)%ring.length;g.quad(prev[k],ring[k],ring[j],prev[j]);
  }
  if(i===0||i===path.length-1)for(let k=1;k<ring.length-1;k++){
   if(i===0)g.tri(ring[0],ring[k],ring[k+1]);else g.tri(ring[0],ring[k+1],ring[k]);
  }
  prev=ring;
 }
}
function roofDetail(){
 const covers=new G.Geometry(),crests=new G.Geometry(),ends=new G.Geometry();
 const width=6.9*sx,depth=4.65*sz,rise=1.43*roofScale,edge=t=>.5-.16*Math.min(1,t/.52);
 const surface=(t,x)=>roofBase+rise*(t**1.6+.12*(Math.abs(x)/(width*edge(t)))**10*(1-t)**2);
 const circle=(r,h,n=10)=>Array.from({length:n},(_,i)=>{const a=2*Math.PI*i/n;return [r*Math.cos(a),h*Math.sin(a)];});
 const barrel=circle(.047,.052),lip=circle(.052,.057),crest=circle(.065,.073);
 for(const face of [-1,1]){
  // The legacy roof has a cover on every other file. Interleave the visible
  // intermediate files and put a fired end tile at the head of each one.
  for(let i=0;;i++){
   const x=(-3.45+.24+.205*i)*sx;if(x>(3.45-.14)*sx)break;
   const at=t=>[x,surface(t,x)+.027,face*depth*.5*(1-t)];
   if(i%2){
    const line=[];for(let j=0;j<=28;j++){const t=j/28;if(Math.abs(x)>(width*edge(t)-.03))break;line.push(at(t));}
    if(line.length>1)moulding(covers,line,barrel);
   }
   const p=at(0),q=at(.042);moulding(ends,[[x,p[1],p[2]+face*.040],q],lip);
  }
  for(const side of [-1,1]){
   const sweep=[],seat=[];
   for(let j=0;j<=24;j++){
    const t=j/24,x=side*width*edge(t),z=face*depth*.5*(1-t);
    const y=surface(t,x);sweep.push([x,y+.075+.19*(1-t)**6,z]);seat.push([x,y-.015,z]);
    if(j){
     const quad=[seat[j-1],sweep[j-1],sweep[j],seat[j]];
     if(M.cross(M.sub(quad[1],quad[0]),M.sub(quad[2],quad[0]))[0]*side<0)quad.reverse();
     crests.quad(...quad);
    }
   }
   moulding(crests,sweep,crest);
   // On both photographs a raised edge runs from the principal ridge down
   // to a returned tip. A lower bead follows it in the same plane.
   moulding(crests,sweep.map(([x,y,z])=>[x-side*.048,y-.068,z]),circle(.030,.032));
  }
 }
 const top=roofBase+rise,span=width*.34;
 moulding(crests,[[-span,top+.025,0],[span,top+.025,0]],
  [[.14,-.036],[.14,-.004],[.11,.021],[.11,.055],[.081,.072],[-.081,.072],[-.11,.055],[-.11,.021],[-.14,-.004],[-.14,-.036]]);
 for(const side of [-1,1]){
  const scroll=[];
  for(let i=0;i<=22;i++){
   const t=i/22,a=-2.58+4.55*t,r=.14-.072*t;
   scroll.push([side*(span+.155+r*Math.cos(a)),top+.204+r*Math.sin(a),0]);
  }
  moulding(crests,scroll,circle(.074,.048));
 }
 return [covers,crests,ends];
}
function vault(){
 const g=new G.Geometry(),segments=40,rx=1.17*sx-.008,cy=2.13,ry=level(3.47)-cy-.008;
 const xyz=(t,z)=>[rx*Math.cos(t),cy+ry*Math.sin(t),z];
 for(let k=0;k<segments;k++){
  const a=Math.PI*k/segments,b=Math.PI*(k+1)/segments;
  g.quad(xyz(a,-1.55),xyz(a,1.55),xyz(b,1.55),xyz(b,-1.55));
 }
 for(const s of [-1,1]){
  const x=s*rx,z=s*1.55;
  g.quad([x,.46,-z],[x,.46,z],[x,cy,z],[x,cy,-z]);
 }
 return g;
}
function emit(engine){
 const paving=apronMeshes();
 for(let i=0;i<paving.length;i++)engine.add('site-walk-ciji-'+(i||'bed'),paving[i],M.identity(),['#817967','#a39e8c','#979c8d','#b0a58f','#909b92'][i],[21,id,0,0]);
 const base=M.transform([centre[0],0,centre[1]],[1,1,1],angle);
 const mesh=(k,g,c,mat)=>engine.add('ciji-'+k,g,base,c,[mat,id,0,0]);
 const cube=G.box(),cylinder=G.cylinder(12);
 function block(k,x,y,z,w,h,d,c,mat=10){
  engine.add('ciji-'+k,cube,M.multiply(base,M.transform([x,y,z],[w,h,d])),c,[mat,id,0,0]);
 }
 function rod(k,a,b,r){
  const d=M.sub(b,a),v=M.norm(d),u=M.norm(M.cross(v,Math.abs(v[1])>.9?[1,0,0]:[0,1,0])),w=M.cross(u,v);
  const m=new Float32Array([...M.mul(u,r),0,...d,0,...M.mul(w,r),0,...a,1]);
  engine.add('ciji-'+k,cylinder,M.multiply(base,m),'#48514e',[9,id,0,0]);
 }
 const stone=new G.Geometry(),fillet=new G.Geometry(),carved=new G.Geometry();
 for(const face of [-1,1]){scrolledBand(face,stone,fillet,carved);ornament(face,stone,carved);}
 mesh('arch-stone',stone,'#cbc6b6',10);mesh('edge-bead',fillet,'#d2cbb9',24);mesh('flower-relief',carved,'#d2ccbd',24);
 mesh('inner-vault',vault(),'#87847b',10);
 const [covers,crests,ends]=roofDetail();
 mesh('clay-covers',covers,'#797b75',25);mesh('ridge-mouldings',crests,'#6d7069',25);mesh('end-tiles',ends,'#686b65',25);
 for(const side of [-1,1]){
  // The south fall board has no inscription. Only the side facing the lake
  // carries the five blue characters, read from right to left.
  block('frieze',0,3.75,side*1.548,4.28,.455,.085,'#c4c2b2');
  for(const x of [-1.9,-.94,.94,1.9])block('frieze-bracket',x,3.80,side*1.60,.073,.31,.08,'#aba99c');
  for(const x of [-2.075,2.075])block('stone-border',x,2.59,side*1.554,.125,2.23,.064,'#c2beaf');
  for(let i=-14;i<=14;i++){
   const x=i*.166,lift=.102*(Math.abs(x)/2.40)**8;
   block('eave-dentil',x,4.045+lift,side*1.835,.071,.075,.18,'#827f74',10);
   block('eave-dentil',x+.02,4.105+lift,side*1.90,.080,.061,.19,'#89857b',10);
  }
  for(const x of [-1,1]){const h=.46;block('jamb-base',x*1.38,.46+h/2,side*1.53,.97,h,.06,'#b2ad9e');}
 }
 const strokes=Y.CijiPlaque;
 if(strokes){
  const g=new G.Geometry(),p=k=>[(strokes.xy[k*2]/strokes.width-.5)*.86,3.745+(.5-strokes.xy[k*2+1]/strokes.height)*.18,1.605];
  for(let k=0;k<strokes.triangles.length;k+=3){const v=strokes.triangles.slice(k,k+3).map(p);if(M.cross(M.sub(v[1],v[0]),M.sub(v[2],v[0]))[2]<0)v.reverse();g.tri(...v);}
  mesh('plaque-ink',g,'#304785',20);
  block('plaque',0,3.745,1.582,.99,.31,.039,'#cbc6b6');
  for(const s of [-1,1]){block('plaque-moulding',s*.515,3.745,1.61,.024,.34,.020,'#a7a695');block('plaque-moulding',0,3.745+s*.17,1.61,1.05,.025,.020,'#a7a695');}
 }
 // Two step noses remain visible between the ground paving and the threshold.
 for(const face of [-1,1]){
  const bed=face===1?.251:.145;
  for(let i=0;i<2;i++){
   const top=bed+(.46-bed)*(i+1)/2,z=face*(2.11-i*.285),bottom=.03;
   block('steps',0,(top+bottom)/2,z,1.71,top-bottom,.315,'#b8b3a0');
  }
 }
 // Both contemporary views show a freestanding enclosure with two plain tubes
 // and a middle upright. Every horizontal span rests on the same posts as its collision mesh.
 const lanternTracery=new G.Geometry();
 for(const face of [-1,1]){
  const z=face*2.74,foot=face===1?.251:.145;
  for(const x of [-3.05,0,3.05])rod('rail-post',[x,foot-.03,z],[x,foot+1.02,z],.026);
  for(const y of [.51,1.00])rod('rail-tube',[-3.05,foot+y,z],[3.05,foot+y,z],.026);
  for(const x of [-2.39,2.39]){
   block('lantern-foot',x,foot+.11,face*2.17,.254,.22,.254,'#9e957e');
   block('lantern-crown',x,foot+.232,face*2.17,.282,.035,.282,'#aaa18c');
   for(const s of [-1,1]){
    block('lantern-inset',x,foot+.117,face*2.17+s*.128,.158,.135,.008,'#615f54');
    for(let k=-1;k<=1;k++){
     const h=k===0?.149:.092;
     for(const lean of [-1,1]){
      const cx=x+k*.047,cy=foot+.117,z=face*2.17+s*.134,dx=lean*h*.29,dy=h*.40;
      const panel=[[cx-dx-.006,cy-dy,z],[cx-dx+.006,cy-dy,z],[cx+dx+.006,cy+dy,z],[cx+dx-.006,cy+dy,z]];
      if(s<0)panel.reverse();lanternTracery.quad(...panel);
     }
    }
   }
  }
 }
 mesh('lantern-grille',lanternTracery,'#ada58e',10);
 for(const x of [-3.05,3.05])for(const y of [.51,1.00])rod('rail-tube',[x,.145+y,-2.74],[x,.251+y,2.74],.026);
 // Dark freestanding panel visible left of the doorway in the November land-side photograph.
 for(const x of [1.09,1.75])rod('notice-post',[x,.145,-2.35],[x,1.65,-2.35],.018);
 block('notice-foot',1.42,.168,-2.35,.86,.062,.28,'#464641',9);
 block('notice-frame',1.42,1.46,-2.35,.72,.43,.055,'#464641',9);
 block('notice-face',1.42,1.46,-2.384,.661,.365,.012,'#703a35',20);
}
const roadFeature=Y.CAMPUS.features.find(f=>f.properties.pickId===438);
const mappedApproach=roadFeature?.geometry,roadHalfWidth=(roadFeature?.properties.width||2)/2;
const approachRoad=mappedApproach?.type==='LineString'?mappedApproach.coordinates.map(p=>local(...p)):[];
function tombApproach(){
 // Start on the dry path outside the gate rail and before the first riser.
 const [foot,crest]=mappedApproach.coordinates,dx=crest[0]-foot[0],dz=crest[1]-foot[1];
 const t=5.6/Math.hypot(dx,dz);
 return {p:[foot[0]+t*dx,foot[1]+t*dz],yaw:Math.atan2(dx,-dz),pitch:.09};
}
function roadCentreAt(v){
 for(let i=1;i<approachRoad.length;i++){
  const a=approachRoad[i-1],b=approachRoad[i];
  if(v>=Math.min(a[1],b[1])&&v<=Math.max(a[1],b[1])&&a[1]!==b[1])return a[0]+(v-a[1])*(b[0]-a[0])/(b[1]-a[1]);
 }
 return null;
}
function approach(north,aspect=1.45){
 // The closest rail is 2.74 m in front of the gate centre. Fit its full
 // width into the horizontal field of view, even on a portrait phone.
 const face=north?1:-1,halfView=Math.tan(1.05/2)*Math.max(.34,aspect);
 const distance=Math.max(7.35,Math.min(north?17.5:18,2.74+3.22/(.89*halfView)));
 // Stand inside the mapped strip where it meets this setback.
 const road=roadCentreAt(-distance),u=north?.15:road===null?-.12:road-.44;
 const p=plan(u,face*distance),q=plan(0,0);
 return {p,yaw:Math.atan2(q[0]-p[0],p[1]-q[1]),pitch:Math.atan2(1.05,distance)};
}
// Publish the same fitted envelope to the plan, search card and four viewing angles.
const feature=Y.CAMPUS.features.find(f=>f.properties.pickId===id);
const outline=[[-2.15,-1.50],[2.15,-1.50],[2.15,1.50],[-2.15,1.50],[-2.15,-1.50]].map(q=>plan(...q));
const eaves=[[-2.63,-1.94],[2.63,-1.94],[2.63,1.94],[-2.63,1.94]].map(q=>plan(...q));
const bound=eaves.map(p=>p[0]),depth=eaves.map(p=>p[1]);
feature.geometry={type:'Polygon',coordinates:[outline]};
Object.assign(feature.properties,{centre:centre.slice(),rotation:angle,height:5.66,
 bounds:[Math.min(...bound),Math.min(...depth),Math.max(...bound),Math.max(...depth)],
 frontObservation46:{target:[centre[0],2.45,centre[1]],bounds:[Math.min(...bound),0,Math.min(...depth),Math.max(...bound),5.66,Math.max(...depth)],yaw:angle,elevation:.14},
 aliases:['慈济寺','花神庙','慈济寺山门','花神庙山门'],
 summary:'从南面石券门望向未名湖，宝相花纹绕着拱口。湖侧的蓝字门额从右向左题作“重修慈濟寺”。',
 scopeNote:'门身面阔 4.3 米、进深 3 米采用馆藏记录。屋脊、阶高和护栏位置按两侧照片拟合。'});
/* The 2021 lakeside photograph shows both side aisles and the guard rail.
 * The opposing site photograph shows a closed crossbar and a paved apron.
 * Offsets fit those paved areas and the monument approach; they are not surveyed. */
const westernLakeFork=plan(3.98,3.85);
const tombVisitorStop=plan(2.11,-15.70);
function visitorStop(id){
 if(id===1108)return westernLakeFork;
 if(id===1105)return tombVisitorStop;
 return null;
}
function visitorEdge(edge){
 const {source,points}=edge;
 if(source!=='way/240825571'&&source!=='way/1098805616'&&source!=='way/1098805617')return false;
 return [points[0],points.at(-1)].some(p=>p===westernLakeFork||p===tombVisitorStop);
}
function passage(edge){
 const {source,points}=edge;
 if(source!=='way/240825571'&&source!=='way/1098805616'&&source!=='way/1098805617')return null;
 const southLake=source==='way/240825571';
 const fork=southLake||source==='way/1098805616'?[22.154,-87.939]:[25.297,-68.342];
 const first=points[0],last=points.at(-1);
 const near=(p,q)=>Math.abs(p[0]-q[0])<.01&&Math.abs(p[1]-q[1])<.01;
 if(!near(first,fork)&&!near(last,fork))return null;
 const reversed=near(last,fork);
 const outer=reversed?first:last,interior=points.slice(1,-1);
 if(reversed)interior.reverse();
 let line;
 if(southLake){
  const [u]=local(...outer);
  const bends=u<0?[[-3.18,3.85],[-3.83,3.55],[-4.45,2.72]]:[[5.25,2.94],[6.40,.74],[8.15,.32]];
  line=[westernLakeFork,...bends.map(q=>plan(...q)),...interior,outer];
 }else if(source==='way/1098805616'){
  if(!near(outer,[25.297,-68.342]))return null;
  line=[westernLakeFork,...[[4.08,2.70],[4.08,-2.70],[3.79,-3.50],[3.01,-3.88],[2.03,-4.05]].map(q=>plan(...q)),...interior,tombVisitorStop];
 }else{
  line=[tombVisitorStop,plan(4.66,-16.19),plan(6.07,-17.75),...interior,outer];
 }
 return reversed?line.reverse():line;
}

Y.CijiGate={id,centre,angle,plan,local,passage,visitorStop,visitorEdge,level,warped,fitApron,fit,fitRow,emit,approach,tombApproach};
})(YY);
