/* North island bridge. The PKU relics photograph and November 16 walking
   photograph show broad, flat pier faces, rounded arrises, a three-decimetre
   bearing course and carved pendants. The carving depths are visual fits. */
(function(Y){'use strict';
const {M,Geo}=Y,length=7.15,span=length/5,half=span/2;
function oldBoxRows(source){
 const removed=[];
 for(let i=0;i<source.length;i+=28){
  if(source[i+21]!==1110||source[i+20]!==10)continue;
  const matches=(w,h,d)=>Math.abs(source[i]-w)<.0001&&Math.abs(source[i+5]-h)<.0001&&Math.abs(source[i+10]-d)<.0001;
  if(matches(2.42,.79,.35)||matches(2.90,.20,.56))removed.push(i);
 }
 return removed;
}
// A course is laid across the stream on several blocks. Small bevels on
// adjacent bed and head joints catch light without a painted mortar grid.
function courseMesh(){
 const g=new Geo.Geometry();
 for(const [left,right] of [[-.5,-.21],[-.21,.31],[.31,.5]]){
  const ring=(y,trim)=>{
   const l=left+trim*.19,r=right-trim*.19,d=.5-trim,rx=.008,rz=.042;
   return [[l+rx,-d],[r-rx,-d],[r-rx*.3,-d+rz*.3],[r,-d+rz],[r,d-rz],
    [r-rx*.3,d-rz*.3],[r-rx,d],[l+rx,d],[l+rx*.3,d-rz*.3],[l,d-rz],
    [l,-d+rz],[l+rx*.3,-d+rz*.3]].map(([x,z])=>[x,y,z]);
  };
  const rings=[ring(0,.012),ring(.024,0),ring(.966,0),ring(1,.018)];
  for(let n=1;n<rings.length;n++)for(let i=0;i<rings[n].length;i++){
   const j=(i+1)%rings[n].length;
   g.quad(rings[n-1][i],rings[n][i],rings[n][j],rings[n-1][j]);
  }
  const top=rings.at(-1),bottom=rings[0];
  for(let i=2;i<top.length;i++){
   g.tri(top[0],top[i],top[i-1]);g.tri(bottom[0],bottom[i-1],bottom[i]);
  }
 }
 return g;
}
// Stone bed under the thin coping. Each of the five dressed stones carries
// an arch with low springing shoulders and a small pendant at the crown.
function lintelMesh(){
 const g=new Geo.Geometry(),outline=[[0,1.047],[.041,1.052],[.082,1.073],[.115,1.101],[.16,1.114],
  [.22,1.113],[.285,1.099],[.348,1.077],[.391,1.047],[.417,1.018],[.456,1.021],
  [.497,1.013],[.534,.984],[.566,.965],[.603,.959],[half-.004,.959]];
 const across=outline.slice(1).reverse().map(([s,h])=>[-s,h]).concat(outline);
 for(const side of [-1,1]){
  const slices=across.map(([s,h])=>[[1.22,h+.009],[1.387,h+.009],[1.406,h],[1.422,h+.014],
   [1.422,1.266],[1.410,1.279],[1.22,1.279]].map(([x,y])=>[side*x,y,s]));
  for(let n=1;n<slices.length;n++)for(let j=0;j<slices[n].length;j++){
   const a=slices[n-1],b=slices[n],k=(j+1)%a.length,quad=[a[j],a[k],b[k],b[j]];
   g.quad(...(side<0?quad.reverse():quad));
  }
  for(const [slice,normal] of [[slices[0],-side],[slices.at(-1),side]])
   for(let j=2;j<slice.length;j++){
    const tri=[slice[0],slice[j-1],slice[j]];
    g.tri(...(normal<0?tri.reverse():tri));
   }
 }
 return g;
}
// Model a raised ribbon against the stone. Width and projection vary toward
// each end. Pinching the tips makes the fan read separately from the two
// concentric arch mouldings even when viewed from across the water.
function carvingMesh(){
 const g=new Geo.Geometry();
 function ribbon(side,curve,depth){
  let prev;
  for(let i=0;i<curve.length;i++){
   const [s,y,r]=curve[i],a=curve[Math.max(i-1,0)],b=curve[Math.min(i+1,curve.length-1)];
   const ds=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(ds,dy);
   const section=[[-1,0],[-.52,.75],[0,1],[.52,.75],[1,0]].map(([offset,rise])=>
    [side*(1.420+rise*Math.min(r*1.7,depth)),y+ds/d*r*offset,s-dy/d*r*offset]);
   if(prev)for(let j=1;j<section.length;j++){
    const q=[prev[j-1],section[j-1],section[j],prev[j]];
    g.quad(...(side>0?q.reverse():q));
   }
   prev=section;
  }
 }
 for(const side of [-1,1]){
  for(const flip of [-1,1]){
   const trace=(points,d)=>ribbon(side,points.map(([s,y,r])=>[s*flip,y,r]),d);
   trace([[.091,1.186,.017],[.158,1.202,.026],[.245,1.202,.027],[.327,1.186,.027],
    [.403,1.152,.027],[.466,1.112,.026],[.512,1.098,.025],[.561,1.108,.023],
    [.583,1.136,.018],[.571,1.156,.013],[.546,1.156,.007]],.038);
   trace([[.097,1.143,.005],[.16,1.162,.011],[.229,1.165,.012],[.294,1.152,.012],
    [.358,1.128,.012],[.410,1.099,.011],[.461,1.068,.005]],.019);
   // A small turned leaf over the springing line, separate from the long arch band.
   trace([[.513,1.061,.008],[.576,1.055,.018],[.629,1.076,.025],[.654,1.116,.030],
    [.646,1.162,.033],[.617,1.196,.026],[.603,1.220,.007]],.045);
   trace([[.675,1.133,.006],[.680,1.169,.018],[.668,1.205,.025],[.644,1.234,.004]],.032);
   // The centre drops below the two arched ribs in a fan of folded leaves.
   for(const [reach,drop] of [[.045,.128],[.090,.105],[.128,.070]]){
    trace([[.013,1.220,.008],[reach*.50,1.210-drop*.28,.020],
     [reach*.83,1.216-drop*.60,.025],[reach,1.218-drop*.86,.017],
     [reach*.91,1.221-drop,.004]],.046);
   }
  }
  ribbon(side,[[0,1.226,.012],[0,1.195,.025],[0,1.147,.024],[0,1.095,.012],[0,1.078,.004]],.052);
 }
 return g;
}
function copingMesh(){
 const g=new Geo.Geometry();
 for(const side of [-1,1]){
  const section=[[1.385,1.267],[1.420,1.267],[1.442,1.277],[1.447,1.294],
   [1.447,1.308],[1.431,1.320],[1.385,1.320]];
  const ends=[-1,1].map(end=>section.map(([x,y])=>[side*x,y,end*(half-.005)]));
  for(let j=0;j<section.length;j++){
   const k=(j+1)%section.length,quad=[ends[0][j],ends[0][k],ends[1][k],ends[1][j]];
   g.quad(...(side<0?quad.reverse():quad));
  }
  for(let j=2;j<section.length;j++)for(const [end,normal] of [[0,-side],[1,side]]){
   const tri=[ends[end][0],ends[end][j-1],ends[end][j]];g.tri(...(normal<0?tri.reverse():tri));
  }
 }
 return g;
}
function emit(engine,x,z,id){
 const lintel=lintelMesh(),scroll=carvingMesh(),course=courseMesh(),coping=copingMesh();
 const add=(key,shape,y,s,scale,col,turn=0)=>engine.add('site-flat-bridge-'+key,shape,
  M.transform([x,y,z+s],scale,turn),col,[10,id,0,0]);
 const unit=[1,1,1];
 for(let i=0;i<5;i++){
  const s=-length/2+(i+.5)*span;
  add('lintel',lintel,0,s,unit,'#b0afa5');add('scroll',scroll,0,s,unit,'#bcbab0');
  add('coping',coping,0,s,unit,'#babbb2');
 }
 for(let i=0;i<=5;i++){
  const s=-length/2+i*span;
  add('pier-course',course,.205,s,[2.62,.239,.544],'#848780');
  add('pier-course',course,.444,s,[2.58,.263,.526],'#a7a69b',Math.PI);
  add('pier-course',course,.707,s,[2.64,.302,.550],'#b3b1a6');
  // The load-bearing strip is recessed behind the decorated shoulders.
  add('bearing',course,1.009,s,[2.47,.116,.484],'#a3a499');
 }
}
Y.IslandBridgeStonework={oldBoxRows,emit};
})(YY);
