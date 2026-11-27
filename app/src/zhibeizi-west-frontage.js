'use strict';
// West-facing frontage of the existing Zhibeizi compound, not its wider historic estate.
// The OSM wall supplies the plan axis. PKU's property archive and 2024 Yanyuan film
// show three stone fields each side of the closed gate. Dimensions are photo fits.
(function(Y) {
const owner=847,prefix='zhibeizi-west-';
const origin=[367.57146,475.56357],axis=[.050284,.998735],normal=[-.998735,.050284];
const yaw=Math.atan2(-axis[1],axis[0]);
const bays=[
  [-8.38173,2.60055,.51610,.25805,0,25,21],
  [-5.78118,2.60055,.51610,0,0,23,20],
  [-3.18064,2.60055,.51610,0,.28179,25,19],
  [3.02458,2.90181,.62455,.23201,0,27,29],
  [5.92639,2.90181,.62455,0,0,25,30],
  [8.82821,2.90181,.62455,0,.24839,28,31]
];
const point=(u,d)=>[origin[0]+axis[0]*u+normal[0]*d,origin[1]+axis[1]*u+normal[1]*d];
const contactRole=key=>key===prefix+'wall-body'||key===prefix+'gate-closed'||key===prefix+'gate-piers'||key===prefix+'gate-pillows'?'wall':key===prefix+'gate-treads'?'apron':null;
function build(terrain=Y.CampusTerrain) {
  const {M,Geo:G}=Y,fields=Y.ZhibeiziWallFields,batches=new Map(),partRows=[];
  const foot=(u,d)=>terrain.height(...point(u,d))+.02;
  const datum=foot(0,0),anchor=(x,z)=>terrain.objectHeight(owner,x,z);
  const frame=M.transform([origin[0],datum-anchor(...origin),origin[1]],[1,1,1],yaw);
  function batch(key,color,material) {
    if(!batches.has(key))batches.set(key,{g:new G.Geometry(),color,material});
    return batches.get(key).g;
  }
  function box(g,x0,x1,y0,y1,z0,z1) {
    const a=[x0,y0,z1],b=[x1,y0,z1],c=[x1,y1,z1],d=[x0,y1,z1],
      e=[x0,y0,z0],f=[x1,y0,z0],h=[x0,y1,z0],i=[x1,y1,z0];
    g.quad(a,b,c,d);g.quad(f,e,h,i);g.quad(e,a,d,h);g.quad(b,f,i,c);
    g.quad(d,c,i,h);g.quad(e,f,b,a);
  }
  function addInstance(key,geo,u,d,y,scale,color,material) {
    const [x,z]=point(u,d),matrix=M.transform([x,datum+y-anchor(x,z),z],scale,yaw);
    partRows.push({key:prefix+key,g:geo,matrix,color,material});
  }
  // One full rolled tile course and its dark joints. Wall bays reuse the two
  // meshes; individual laps, front discs and projected mouths remain physical.
  function rolledCourse(width,depth,rise,lipProjection,geometry) {
    const top=geometry.top,lip=geometry.lip,steps=8,curves=6;
    const base=t=>[rise*(.78*t+.22*t*t),-depth*t];
    const arc=(a,r,k)=>[width*r*Math.cos(k*Math.PI/curves),a[0]+width*r*.86*Math.sin(k*Math.PI/curves),a[1]];
    for(let j=0;j<steps;j++){
      const near=base(j/steps),far=base((j+1)/steps);
      for(let k=0;k<curves;k++){
        const a=arc(near,1,k),b=arc(near,1,k+1),c=arc(far,.89,k+1),d=arc(far,.89,k);
        top.quad(b,a,d,c);
        if(j===0){
          const end=[near[0]-.008,near[1]+lipProjection],ea=arc(end,1.08,k),eb=arc(end,1.08,k+1);
          lip.quad(eb,ea,a,b);lip.tri([0,end[0],end[1]],ea,eb);
        }else lip.quad(a,b,arc(near,.89,k+1),arc(near,.89,k));
      }
    }
  }
  const tile={top:new G.Geometry(),lip:new G.Geometry()};
  rolledCourse(.114*.33,2.16,.66,.055,tile);
  for(const [u,pitch,pier,leftExtra,rightExtra,tileCount,seed] of bays) {
    const bay=fields.build({pitch,pier,leftExtra,rightExtra,tileCount,seed,insetBottom:.77,insetTop:1.92});
    for(const [finish,mesh] of Object.entries(bay.groups)){
      if(!mesh.v.length)continue;
      const [color,material]=fields.surfaces[finish];
      const g=batch(finish==='joints'?'wall-body':'wall-'+finish,color,material),v=mesh.v;
      for(let k=0;k<v.length;k+=24){
        const pts=[],uv=[];
        for(let j=k;j<k+24;j+=8){
          const x=v[j]+u,y=v[j+1],z=v[j+2];
          // The level stone fields and eave span the sloping road; only the
          // plinth closes against each native TIN contact (up to 0.53m apart).
          const dy=y<.77?(foot(x,z)-datum-.035)*(1-Math.max(y,0)/.77):0;
          pts.push([x,y+dy,z]);uv.push([v[j+6],v[j+7]]);
        }
        g.tri(pts[0],pts[1],pts[2],uv);
      }
    }
    const cell=(bay.frontR-bay.frontL)/tileCount;
    for(let i=0;i<tileCount;i++){
      const cx=u+bay.frontL+(i+.5)*cell,s=[cell/.114,1,1];
      addInstance('wall-tile-roll',tile.top,cx,.15,2.245,s,i%5===0?'#929ca4':'#9ba5ad',25);
      addInstance('wall-tile-mouth',tile.lip,cx,.15,2.245,s,'#7f8a91',25);
    }
  }
  const tread=batch('gate-treads','#a7a49a',18),closed=batch('gate-closed','#a53a2b',20);
  const piers=batch('gate-piers','#344d43',20),timber=batch('gate-timber','#84382e',20);
  const painted=batch('gate-paint','#3c6c70',20),blue=batch('gate-blue','#384d68',20),trim=batch('gate-trim','#b6a57c',20);
  const pillows=batch('gate-pillows','#bbb9ad',18);
  const plank=batch('gate-recess','#762d27',20);
  const roof=batch('gate-clay','#697076',25),caps=batch('gate-roll','#9a9fa0',25);
  const cheeks=batch('gate-gable','#a34235',20);
  // The shallow landing and its front step stop before the road's raised
  // strip. Fit the bottom skirt to each corner without tilting either tread.
  function step(x0,x1,d0,d1,top) {
    const loop=[[x0,d1],[x1,d1],[x1,d0],[x0,d0]];
    const low=loop.map(([x,z])=>[x,foot(x,z)-datum-.035,z]),hi=loop.map(([x,z])=>[x,top,z]);
    tread.quad(...hi);for(let i=0;i<4;i++){const j=(i+1)%4;tread.quad(low[i],low[j],hi[j],hi[i]);}
  }
  step(-1.45,1.27,.61,1.14,.108);
  step(-1.60,1.34,-.43,.615,.218);
  box(tread,-.74,.74,.218,.277,-.33,-.065);
  // The openable leaves span 1.33m, within the larger red boarding. The
  // leaves are closed in the observed state. A recessed seam keeps them distinct.
  box(closed,-1.53,1.285,.218,2.69,-.37,-.278);
  for(const [a,b] of [[-.664,-.006],[.006,.664]])box(closed,a,b,.277,2.64,-.278,-.222);
  box(plank,-.006,.006,.277,2.64,-.278,-.247);
  for(const [a,b] of [[-1.31,-.677],[.678,1.19]]){
    box(closed,a,b,.218,2.65,-.279,-.21);
    box(plank,a+.06,b-.06,.56,1.78,-.212,-.198);
    box(closed,a+.086,b-.086,.588,1.751,-.2,-.185);
  }
  // Front post positions lie separately in front of the leaves. The rear
  // depth is a modest solid termination, without claiming a traversable interior.
  for(const [cx,outer] of [[-1.29,-1.61],[1.20,1.34]]){
    const low=cx-.122,high=cx+.122;
    box(piers,Math.min(outer,low),Math.max(outer,high),.19,2.67,-.31,.095);
    box(piers,low,high,.218,3.07,.075,.345);
    box(timber,low+.032,high-.032,.41,2.73,.346,.359);
    for(const y of [2.41,2.77,2.995]){
      box(painted,low-.016,high+.016,y,y+.125,.342,.377);
      box(trim,low+.04,high-.04,y+.032,y+.084,.377,.388);
    }
  }
  box(timber,-1.52,1.43,2.58,3.22,-.34,.24);
  box(painted,-1.48,1.39,2.68,3.105,.241,.255);
  box(timber,-1.31,1.22,2.73,3.04,.255,.267);
  for(const x of [-.92,0,.9]){
    box(blue,x-.245,x+.245,2.805,2.985,.267,.276);
    box(trim,x-.207,x+.207,2.822,2.969,.276,.284);
    box(timber,x-.176,x+.176,2.836,2.955,.284,.292);
  }
  // The two pale linked motifs on the painted timber panel are legible in
  // the west-road photograph. Their internal brushwork is unresolved.
  function band(g,a,b,width,d) {
    const x=b[0]-a[0],y=b[1]-a[1],s=width/(2*Math.hypot(x,y)),nx=-y*s,ny=x*s;
    g.quad([a[0]-nx,a[1]-ny,d],[b[0]-nx,b[1]-ny,d],[b[0]+nx,b[1]+ny,d],[a[0]+nx,a[1]+ny,d]);
  }
  for(const side of [-1,1])for(const dx of [-.055,.055]){
    const cx=side*.90+dx,cy=2.896;
    const nodes=[[cx-.06,cy],[cx,cy-.049],[cx+.06,cy],[cx,cy+.049]];
    for(let i=0;i<4;i++)band(trim,nodes[i],nodes[(i+1)%4],.012,.295);
  }
  function frontPoly(g,ps,d){
    for(let i=1;i+1<ps.length;i++)g.tri([...ps[0],d],[...ps[i],d],[...ps[i+1],d]);
  }
  for(const sign of [-1,1]){
    const cx=sign<0?-1.29:1.2;
    const q=[[cx-sign*.52,2.66],[cx-sign*.36,2.54],[cx-sign*.22,2.48],[cx+.066*sign,2.48],[cx+.066*sign,2.68]];
    if(sign<0)q.reverse();
    frontPoly(painted,q,.35);
    for(const dx of [0,.12,.24])box(blue,cx-sign*dx-.087,cx-sign*dx+.087,2.99+dx,3.10+dx,.28,.46+dx*.38);
  }
  // A pair of pale threshold stones is visible either side of the closed leaves.
  for(const cx of [-.83,.81]){
    box(pillows,cx-.15,cx+.15,.218,.32,.23,.62);
    box(pillows,cx-.125,cx+.125,.32,.55,.267,.55);
    const outline=[];for(let i=0;i<=10;i++){const a=i*Math.PI/10;
      outline.push([cx+.126*Math.cos(a),.56+.16*Math.sin(a)]);}
    const f=outline.map(([x,y])=>[x,y,.548]),b=outline.map(([x,y])=>[x,y,.275]);
    for(let i=0;i+1<f.length;i++){pillows.tri([cx,.54,.548],f[i],f[i+1]);pillows.tri([cx,.54,.275],b[i+1],b[i]);pillows.quad(f[i],b[i],b[i+1],f[i+1]);}
  }
  // Two upswept gable edges, a grey ridge and the rolled front eave are visible
  // from both the road and the elevated archival photo. Avoid unobserved ridge beasts.
  const half=2.2,center=-.08,depth=1.82,front=.87,back=front-2*depth;
  const riseAt=(u,t)=>.22*Math.pow(Math.abs((u-center)/half),5)*(.7+.3*(1-t));
  const roofPt=(u,t,side)=>[u,3.22+.79*(.66*t+.34*t*t)+riseAt(u,t),side===1?front-depth*t:back+depth*t];
  const roofCell=(a,b,u,v,side)=>[roofPt(a,u,side),roofPt(b,u,side),roofPt(b,v,side),roofPt(a,v,side)];
  const nx=24,nt=8;
  for(const side of [1,-1])for(let i=0;i<nx;i++)for(let j=0;j<nt;j++){
    const a=center-half+2*half*i/nx,b=center-half+2*half*(i+1)/nx,face=roofCell(a,b,j/nt,(j+1)/nt,side);
    roof.quad(...(side===1?face:face.reverse()));
  }
  // Close the curved eave against the visible timber fascia. The red cheeks
  // and the underside stop sunlight from passing through the raised corners.
  for(const side of [1,-1])for(let i=0;i<nx;i++){
    const x0=center-half+2*half*i/nx,x1=center-half+2*half*(i+1)/nx;
    const a=roofPt(x0,0,side),b=roofPt(x1,0,side),d=a[2]-.055*side;
    const face=[[x0,3.125,d],[x1,3.125,d],[x1,b[1]-.022,d],[x0,a[1]-.022,d]];
    timber.quad(...(side===1?face:face.reverse()));
  }
  // Short rafters at the eave stop at the face of the visible fascia.
  box(timber,center-half+.06,center+half-.06,3.12,3.235,-.91,.833);
  for(let i=0;i<nx;i++){
    const cx=center-half+(i+.5)*2*half/nx;
    const y=roofPt(cx,0,1)[1];box(timber,cx-.04,cx+.04,y-.085,y-.018,.72,.856);
  }
  function ridgeTube(a,b,r,g,sides=9){
    const line=M.norm(M.sub(b,a)),v=M.norm(M.cross(Math.abs(line[1])>.9?[1,0,0]:[0,1,0],line)),w=M.cross(line,v);
    const p=(a,k)=>a.map((n,i)=>n+r*(v[i]*Math.cos(k*2*Math.PI/sides)+w[i]*Math.sin(k*2*Math.PI/sides)));
    for(let k=0;k<sides;k++)g.quad(p(a,k),p(a,k+1),p(b,k+1),p(b,k));
  }
  for(const side of [1,-1])for(let i=0;i<nx;i++){
    const cx=center-half+(i+.5)*2*half/nx,r=.055;
    for(let j=0;j<nt;j++){
      const a=roofPt(cx,j/nt,side),b=roofPt(cx,(j+1)/nt,side);
      const crest=(p,k,t)=>[p[0]+r*t*Math.cos(k*Math.PI/6),p[1]+r*t*Math.sin(k*Math.PI/6),p[2]];
      for(let k=0;k<6;k++){
        const q=[crest(a,k+1,1),crest(a,k,1),crest(b,k,.88),crest(b,k+1,.88)];
        caps.quad(...(side===1?q:q.reverse()));
        if(j===0){
          const a0=crest(a,k,1),b0=crest(a,k+1,1),d=[0,0,.035*side];
          caps.quad(...(side===1?[M.add(b0,d),M.add(a0,d),a0,b0]:[M.add(a0,d),M.add(b0,d),b0,a0]));
          const disk=[M.add(a,d),M.add(a0,d),M.add(b0,d)];if(side<0)disk.reverse();
          caps.tri(...disk);
        }
      }
    }
  }
  for(const sign of [-1,1]){
    const x=center+sign*(half-.055);
    for(const side of [1,-1])for(let j=0;j<nt;j++){
      const a=roofPt(x,j/nt,side),b=roofPt(x,(j+1)/nt,side);
      ridgeTube(a,b,.081,caps);
      const fa=[a[0],3.11,a[2]],fb=[b[0],3.11,b[2]],face=[fa,fb,b,a];
      cheeks.quad(...(sign*side>0?face:face.reverse()));
    }
  }
  for(let i=0;i<nx;i++)ridgeTube(roofPt(center-half+2*half*i/nx,1,1),roofPt(center-half+2*half*(i+1)/nx,1,1),.075,caps);
  const rows=[...batches].map(([key,{g,color,material}])=>({key:prefix+key,g,matrix:frame,color,material})).concat(partRows);
  return {rows,datum,point,bays};
}
function emit(engine,terrain=Y.CampusTerrain) {
  const scene=build(terrain);
  for(const row of scene.rows)engine.add(row.key,row.g,row.matrix,row.color,[row.material,owner,0,0]);
}
Y.ZhibeiziWestFrontage={build,emit,contactRole,point,bays,origin};
})(YY);
