/* The heritage inventory gives the hull's overall 22 × 6 m. The surviving
   stonework is fitted to the November photographs in the mapped island frame. */
(function(Y){'use strict';
const O=[-11.0855,-166.313],angle=Math.atan2(.068,23.583),c=Math.cos(angle),s=Math.sin(angle);
const world=(u,v)=>[O[0]+u*c+v*s,O[1]-u*s+v*c];
const local=(x,z)=>[(x-O[0])*c-(z-O[1])*s,(x-O[0])*s+(z-O[1])*c];
const xyz=(u,y,v)=>{const [x,z]=world(u,v);return [x,y,z];};
const width=v=>2.965-.25*Math.pow(Math.abs(v)/11,4);
const lift=v=>Math.pow(Math.max(0,(Math.abs(v)-6.8)/4.2),1.65)*(v<0?.41:.29);
const deck=v=>1.29+lift(v),faceInset=y=>Math.max(0,1.26-y)*.23;
const colours={hull:'#c1bbab',deck:'#b8b6ad',rim:'#b6b4a7',cap:'#cbc7bb','rounded-coping':'#c3bcaa',
 approach:'#b4afa1',joints:'#8d897e','bank-contact':'#9a9c85'};
let stored=null;
function build(){
 const G=Y.Geo,M=Y.M,g=Object.fromEntries(Object.keys(colours).map(k=>[k,new G.Geometry()]));
 function top(mesh,u0,u1,v0,v1,y){
  mesh.quad(xyz(u0(v0),y(v0),v0),xyz(u0(v1),y(v1),v1),xyz(u1(v1),y(v1),v1),xyz(u1(v0),y(v0),v0));
 }
 // Three ashlar courses with staggered vertical joints. The backing is set
 // behind the dressed faces, allowing the reveals to cast their own shadows.
 function block(mesh,point,a,b,low,high){
  const inset=.013,edge=.021,lo=a+inset,hi=b-inset;
  const corners=(l,r,by,ty,depth)=>[point(l,low(l)+by,depth),point(r,low(r)+by,depth),
   point(r,high(r)-ty,depth),point(l,high(l)-ty,depth)];
  const base=corners(lo,hi,.008,.008,0),face=corners(lo+edge,hi-edge,.023,.023,.021);
  mesh.quad(...face);
  for(let j=0;j<4;j++){const k=(j+1)%4;mesh.quad(base[j],base[k],face[k],face[j]);}
 }
 // The header over the north opening has a local spall on the bank side.
 // Carry the dressed face down to its broken edge, then recess the exposed
 // facets into the stone. Both neighbouring jambs keep their original bed.
 function northHeader(point,a,b,low,high){
  const lo=a+.013,hi=b-.013;
  const cuts=[[lo+.021,0],[-1.04,0],[-.92,.057],[-.80,.202],[-.66,.232],[-.52,.163],[-.39,.182],[-.30,.069],[-.24,0],[hi-.021,0]];
  const rings=cuts.map(([u,loss])=>[
   point(u,low+.008,0),point(u,low+.023+.35*loss,.021-.21*loss),
   point(u,low+.023+loss,.021),point(u,high-.023,.021),point(u,high-.008,0)]);
  for(let i=1;i<rings.length;i++){
   const left=rings[i-1],right=rings[i],broken=cuts[i-1][1]>0||cuts[i][1]>0;
   g.hull.quad(left[2],right[2],right[3],left[3]);
   g.hull.quad(left[3],right[3],right[4],left[4]);
   g.hull.quad(left[0],right[0],right[1],left[1]);
   if(broken){
    // Split at the two intact ends to avoid a zero-area triangle.
    if(cuts[i-1][1]>0)g.rim.tri(left[1],right[2],left[2]);
    if(cuts[i][1]>0)g.rim.tri(left[1],right[1],right[2]);
   }
  }
  for(const [edge,cut] of [[lo,rings[0]],[hi,rings.at(-1)]]){
   g.hull.quad(point(edge,low+.008,0),cut[2],cut[3],point(edge,high-.008,0));
  }
 }
 const levels=[v=>.16,v=>.57+.35*lift(v),v=>.96+.70*lift(v),deck];
 const knots=[-11,-10,-9,-8,-7,-6,0,6,7,8,9,10,11];
 for(const side of [-1,1]){
  const point=(v,y,d)=>xyz(side*(width(v)-faceInset(y)+d),y,v);
  for(let j=1;j<knots.length;j++){
   const a=knots[j-1],b=knots[j];
   g.joints.quad(point(a,.16,-.022),point(b,.16,-.022),point(b,deck(b),-.022),point(a,deck(a),-.022));
  }
  for(let h=0;h<3;h++){
   const cuts=[-11,11];for(let a=-11+1.54+h*.68;a<10.65;a+=2.43)cuts.push(a);
   cuts.sort((a,b)=>a-b);
   for(let j=1;j<cuts.length;j++)block(g.hull,point,cuts[j-1],cuts[j],levels[h],levels[h+1]);
  }
 }
 // Rectangular opening under the north end's central header, as seen from
 // the island. The interior reveal remains above and below the waterline.
 for(const end of [-1,1]){
  const v=end*11,w=width(v);
  const point=(u,y,d)=>xyz(u*(w-faceInset(y))/w,y,end*(10.965-faceInset(y)+d));
  const breaks=[[-w,-.99,-.41,.41,1.70,w],[-w,-1.53,.83,w],[-w,-.96,1.37,w]];
  for(let h=0;h<3;h++){
   const ys=levels[h](v),ye=levels[h+1](v),cuts=breaks[h];
   for(let j=1;j<cuts.length;j++){
    const a=cuts[j-1],b=cuts[j];if(end<0&&h===0&&a===-.41)continue;
    g.joints.quad(point(a,ys,-.035),point(b,ys,-.035),point(b,ye,-.035),point(a,ye,-.035));
    if(end<0&&h===1&&a<0&&b>0)northHeader(point,a,b,ys,ye);
    else block(g.hull,point,a,b,()=>ys,()=>ye);
   }
  }
  if(end<0){
   for(const u of [-.41,.41])g.joints.quad(point(u,.16,-.028),point(u,.57+.35*lift(v),-.028),point(u,.57+.35*lift(v),-.52),point(u,.16,-.52));
   g.joints.quad(point(-.41,.57+.35*lift(v),-.028),point(.41,.57+.35*lift(v),-.028),point(.41,.57+.35*lift(v),-.52),point(-.41,.57+.35*lift(v),-.52));
   g.joints.quad(point(-.41,.16,-.54),point(.41,.16,-.54),point(.41,.57+.35*lift(v),-.54),point(-.41,.57+.35*lift(v),-.54));
  }
 }
 // Slab tops and their recessed bed are both continuous to pedestrian scale.
 // The raised ends share their slope with the edge stones in every pass.
 const strips=[-1,-.77,-.49,-.24,0,.24,.49,.77,1],count=20;
 for(let j=0;j<count;j++){
  const a=-11+j*22/count,b=a+22/count;
  top(g.joints,v=>-width(v),width,a,b,deck);
  for(let k=1;k<strips.length;k++)top(g.deck,v=>strips[k-1]*width(v)+.008,v=>strips[k]*width(v)-.008,a+.008,b-.008,v=>deck(v)+.014);
 }
 function sweep(mesh,path,depth,breadth=depth){
  const rings=path.map((p,i)=>{const axis=M.norm(M.sub(path[Math.min(i+1,path.length-1)],path[Math.max(i-1,0)]));
   // Use the face normal for flattened relief, including near-vertical
   // strokes. Circular terminals keep the original transported frame.
   const up=breadth===depth?(Math.abs(axis[1])>.94?[0,0,1]:[0,1,0]):M.cross([s,0,c],axis);
   const b=M.norm(M.cross(axis,up)),n=M.cross(b,axis);
   return Array.from({length:6},(_,j)=>{const a=j*Math.PI/3;return M.add(p,M.add(M.mul(b,depth(i)*Math.cos(a)),M.mul(n,breadth(i)*Math.sin(a))));});
  });
  for(let i=1;i<rings.length;i++)for(let j=0;j<6;j++){const k=(j+1)%6;mesh.quad(rings[i-1][j],rings[i][j],rings[i][k],rings[i-1][k]);}
 }
 // Shallow coping opens directly onto the landing. Its rounded outer arris
 // and the two end stones rise along the sheer visible in the long-side view.
 for(const side of [-1,1]){
  for(let j=0;j<20;j++){
   const a=-11+j*1.1,b=a+1.1;if(side<0&&a>=-2.20001&&b<=2.20001)continue;
   const rimY=v=>deck(v)+.073+.11*Math.pow(Math.abs(v)/11,5);
   const p=(v,d,h)=>xyz(side*(width(v)+d),h,v);
   const section=v=>[p(v,-.25,deck(v)+.012),p(v,-.25,rimY(v)-.021),p(v,-.22,rimY(v)),p(v,-.02,rimY(v)),p(v,.014,rimY(v)-.041),p(v,.014,deck(v)-.018)];
   const left=section(j===0?-10.60:a+.006),right=section(b-.006);
   for(let k=1;k<left.length;k++)g.rim.quad(left[k-1],right[k-1],right[k],left[k]);
   // A cut is at a fixed longitudinal station. Its normal is horizontal,
   // including at the curved ends where the short bevel edges nearly align.
   const normal=[-side*s,0,-side*c];
   for(const face of [left,right])for(let k=2;k<face.length;k++)g.rim.tri(face[0],face[k-1],face[k],undefined,[normal,normal,normal]);
  }
 }
 {
  const v=11,w=width(v),cy=deck(v);
  for(const [a,b] of [[-w,-.71],[-.71,1.24],[1.24,w]]){
   const p=xyz,lo=cy-.015,hi=cy+.167;
   const sec=u=>[p(u,lo,10.985),p(u,hi-.045,10.994),p(u,hi,10.953),p(u,hi,10.64),p(u,cy+.01,10.60)];
   const l=sec(a+.006),r=sec(b-.006);for(let j=1;j<l.length;j++)g.cap.quad(l[j-1],r[j-1],r[j],l[j]);
  }
 }
 // The ground photograph resolves the broad wave motifs on the north end.
 // The paths below are a hand fit of the larger scrolls and omit worn strokes.
 const endY=deck(-11),w=width(-11);
 const scrolls=[
  [[-.94,.03],[-.80,.10],[-.69,.08],[-.63,-.04],[-.52,-.07],[-.42,.03],[-.32,.05],[-.23,-.04],[-.16,-.02]],
  [[-.52,-.07],[-.49,-.17],[-.41,-.19],[-.33,-.13],[-.34,-.08],[-.39,-.07]],
  [[.02,-.02],[.11,.02],[.21,.13],[.33,.15],[.44,.07],[.53,-.02],[.63,-.04],[.75,.02],[.82,.10],[.93,.10]],
  [[.22,.12],[.29,.05],[.31,-.03],[.27,-.09],[.21,-.10]],
  [[-.88,-.49],[-.80,-.42],[-.70,-.43],[-.61,-.50],[-.50,-.49],[-.41,-.40],[-.31,-.39]],
  [[.35,-.44],[.43,-.36],[.55,-.34],[.66,-.42],[.74,-.48],[.84,-.46],[.92,-.39]]
 ];
 // The four long carved ridges have broad crests fading into the face.
 // Section widths and depth are sampled from the project-render-guided
 // reconstruction; the centreline and masonry contact remain photo-fitted.
 const stations=[.01,.12,.34,.59,.81,.985];
 const widths=[[.020,.051,.074,.094,.067,.015],null,[.013,.061,.088,.073,.070,.016],null,
  [.013,.046,.067,.078,.061,.015],[.011,.047,.069,.076,.065,.014]];
 const depths=[.008,.022,.024,.024,.024,.006];
 function fitted(values,t){
  for(let i=1;i<stations.length;i++)if(t<=stations[i]){
   const f=Math.max(0,(t-stations[i-1])/(stations[i]-stations[i-1]));
   return (values[i-1]+f*(values[i]-values[i-1]))*.5;
  }
  return values.at(-1)*.5;
 }
 for(const [index,line] of scrolls.entries()){
  const pts=[],span=[];
  for(let i=1;i<line.length;i++){
   const a=line[Math.max(0,i-2)],b=line[i-1],d=line[i],e=line[Math.min(line.length-1,i+1)];
   for(let j=i===1?0:1;j<=5;j++){
    const t=j/5,t2=t*t,t3=t2*t,at=k=>.5*(2*b[k]+(-a[k]+d[k])*t+
     (2*a[k]-5*b[k]+4*d[k]-e[k])*t2+(-a[k]+3*b[k]-3*d[k]+e[k])*t3);
    const x=at(0),y=endY-.29+at(1);
    span.push((x-line[0][0])/(line.at(-1)[0]-line[0][0]));
    pts.push(xyz(x*w,y,-(10.965-faceInset(y)+(widths[index] ? .023 : .026))));
   }
  }
  if(widths[index])sweep(g['rounded-coping'],pts,i=>fitted(depths,span[i]),i=>fitted(widths[index],span[i]));
  else sweep(g['rounded-coping'],pts,i=>(i===0||i===pts.length-1)?.010:.026);
 }
 // At the bow the transverse capping stones end in solid rolled sections.
 // The round face looks along the beam, with a lower moulding returning to
 // the sheer. The camera on the northwest bank sees the west end in profile.
 {
  const y=deck(-11),w=width(-11),west=-w+.67,east=w-.075,seam=.51,n=16;
  function section(u,roll,wear){
   const exponent=.24+.76*roll,centreV=-10.79-.024*roll;
   return Array.from({length:n},(_,i)=>{
    const a=2*Math.PI*i/n,cos=Math.cos(a),sin=Math.sin(a);
    const front=Math.sign(cos)*Math.abs(cos)**exponent,up=Math.sign(sin)*Math.abs(sin)**exponent;
    const chip=wear*Math.max(front,0)*Math.max(up,0);
    return xyz(u,y+.064+.018*roll+(.117+.048*roll)*up-.076*chip,
               centreV-(.195-.022*roll)*front+.061*chip);
   });
  }
  function join(mesh,left,right,reverse=false,wear=0){
   for(let i=0;i<n;i++){
    const j=(i+1)%n;
    // The lost upper arris on the open central joint exposes a darker face.
    const target=wear>.26&&i<3?g.rim:mesh;
    if(reverse)target.quad(right[i],right[j],left[j],left[i]);
    else target.quad(left[i],left[j],right[j],right[i]);
   }
  }
  function close(mesh,ring,reverse){
   for(let i=1;i+1<n;i++){
    if(reverse)mesh.tri(ring[0],ring[i+1],ring[i]);
    else mesh.tri(ring[0],ring[i],ring[i+1]);
   }
  }
  for(const stones of [
   [[west,1,0],[west+.11,.55,0],[west+.29,0,0],[seam-.43,0,0],
    [seam-.24,0,.38],[seam-.095,0,1],[seam-.014,0,.74]],
   [[seam+.014,0,.32],[seam+.14,0,0],[east-.29,0,0],[east-.11,.55,0],[east,1,0]]
  ]){
   const rings=stones.map(q=>section(...q));
   for(let i=1;i<rings.length;i++)join(g.cap,rings[i-1],rings[i],false,Math.max(stones[i-1][2],stones[i][2]));
   if(stones[0][0]>0)close(g.cap,rings[0],true);
   else close(g.cap,rings.at(-1),false);
  }
  for(const side of [-1,1]){
   const u=side<0?west:east,outer=section(u,1,0),centre=xyz(u,y+.082,-10.814);
   // The shallow spiral is cut into the visible stone cross-section. Outside
   // the incised line the exposed face is slightly crowned, with a flush rim.
   let previous;
   for(const r of [.17,.32,.46,.60,.74,.88,1]){
    const ring=outer.map((edge,i)=>{
     const t=i/n,radius=.22+.56*t;
     const groove=Math.exp(-((r-radius)**2)/.007)*Math.sin(Math.PI*t);
     const depth=r===1?0:.010*(1-r*r)-.019*groove;
     return [centre[0]+(edge[0]-centre[0])*r+side*c*depth,
             centre[1]+(edge[1]-centre[1])*r,
             centre[2]+(edge[2]-centre[2])*r-side*s*depth];
    });
    if(previous)join(g.cap,previous,ring,side>0);
    else for(let i=0;i<n;i++){
     const j=(i+1)%n;
     g.cap.tri(centre,side>0?ring[i]:ring[j],side>0?ring[j]:ring[i]);
    }
    previous=ring;
   }
   // Along the last part of the beam the outer shoulder dips below the roll
   // and rises again to meet the port or starboard coping.
   const cheeks=[[0,.04,.105,.145,-10.732],[.24,-.001,.085,.169,-10.745],
                 [.74,.005,.084,.185,-10.757],[1,.035,.101,.186,-10.772]];
   const rings=cheeks.map(([t,h,ry,rv,v])=>Array.from({length:n},(_,i)=>{
    const a=2*Math.PI*i/n;
    return xyz(u+(side*(w+.014)-u)*t,y+h+ry*Math.sin(a),v-rv*Math.cos(a));
   }));
   for(let i=1;i<rings.length;i++)join(g.rim,rings[i-1],rings[i],side<0);
   close(g.rim,rings.at(-1),side<0);
  }
 }
 // Two squat stone posts at the far end of the unobstructed deck.
 for(const u of [-1.67,1.67]){
  const v=9.08,y=deck(v)+.014,profile=[[.155,0],[.17,.036],[.145,.093],[.138,.247],[.104,.287],[.147,.31],
   [.163,.378],[.17,.408],[.17,.449],[.163,.474],[.139,.495],[.115,.51]];
  // The southern pair show a flat top in the ground photograph. Use the
  // reconstructed shoulder sections, scaled to the original height and girth.
  const pt=(i,j)=>xyz(u+Math.cos(i*Math.PI/6)*profile[j][0],y+profile[j][1],v+Math.sin(i*Math.PI/6)*profile[j][0]);
  for(let j=1;j<profile.length;j++)for(let a=0;a<12;a++)g.cap.quad(pt(a,j-1),pt(a,j),pt(a+1,j),pt(a+1,j-1));
  const top=profile.length-1;
  for(let a=1;a<11;a++)g.cap.tri(pt(0,top),pt(a+1,top),pt(a,top));
 }
 // Link the existing island path centreline to the unbroken stone floor.
 // Both the path and boat use the same terrain datum in this short crossing.
 const road=Y.CAMPUS.features.find(f=>f.properties.id==='way/304218700');
 const shore=Y.CAMPUS.features.find(f=>f.properties.id==='precinct/531').geometry.coordinates[0];
 function eastEdge(line,v){
  const hits=[];for(let i=1;i<line.length;i++){
   const a=local(...line[i-1]),b=local(...line[i]);if((a[1]<=v)===(b[1]<=v))continue;
   hits.push(a[0]+(b[0]-a[0])*(v-a[1])/(b[1]-a[1]));
  }
  return Math.max(...hits);
 }
 const half=1.62,roadAt=v=>eastEdge(road.geometry.coordinates,v),roadY=(u,v)=>Y.Landscape42.elevation(...world(u,v))+.149;
 const cross=(f,v,h=0)=>{const a=roadAt(v),b=-width(v)+.032,u=a+(b-a)*f;return xyz(u,roadY(a,v)*(1-f)+(deck(v)+.014)*f+h,v);};
 for(let j=0;j<6;j++){
  const a=j/6,b=(j+1)/6;
  g.approach.quad(cross(a,-half),cross(a,half),cross(b,half),cross(b,-half));
  for(const v of [-half,half])g.approach.quad(cross(a,v,-.13),cross(b,v,-.13),cross(b,v),cross(a,v));
 }
 for(let j=1;j<knots.length;j++){
  const bank=v=>Math.min(-width(v)-.02,eastEdge(shore,v)-.06);
  top(g['bank-contact'],bank,v=>-width(v)+.022,knots[j-1],knots[j],()=>.93);
 }
 for(const geometry of Object.values(g))geometry.v=new Float32Array(geometry.v);
 return g;
}
function fit(key,rows){
 if(!key.startsWith('047-')||rows.length!==28||rows[21]!==143)return null;
 const name=key.slice(4);if(!Object.hasOwn(colours,name))return null;
 stored ||= build();
 const geometry=stored[name],data=new Float32Array(rows);data.set(Y.M.color(colours[name]),16);
 return {geometry,data,spatial:Y.Visibility.prepare(data,geometry),count:1};
}
function approach(){
 const p=world(-8.25,-3.45),q=world(-.55,.95);
 return {p,yaw:Math.atan2(q[0]-p[0],p[1]-q[1]),pitch:-.12};
}
Y.StoneBoat={fit,world,local,approach,length:22,width:6};
})(YY);
