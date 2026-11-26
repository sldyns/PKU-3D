(function(Y){'use strict';
// The CMLR photograph identifies this west door. Its exposed red leaves and
// stone treads register the planting independently of the obscured boundary.
function emitGarden(engine){
 const {M,Geo}=Y,{centre,r}=Y.Jingyuan170Details.frame(),owner=170,rand=M.rng(1700424);
 const local=(x,y,z)=>[centre[0]+x*Math.cos(r)+z*Math.sin(r),y,centre[1]-x*Math.sin(r)+z*Math.cos(r)];
 function put(label,g,x,y,z,scale,yaw,colour,material,part=0){
  const uv=material===45?[0,-2,1,1]:[0,0,1,1];
  engine.add('jingyuan6-west-'+label,g,M.transform(local(x,y,z),scale,r+yaw),colour,[material,owner,0,part],uv);
 }
 // The photographed paving touches the projecting stone tread. Infill only
 // the ground between its edge, road 749's southern edge (z=125.892) and
 // road 162's eastern edge. The two source ribbons keep their original edges.
 const apron=new Geo.Geometry();
 const apronCorners=[[-130.239999,125.892],[-130.198486,127.592986],
  [-127.863166,127.111565],[-127.884655,125.892]];
 const paved=apronCorners.map(([x,z])=>[x,Y.Landscape42.elevation(x,z)+.12,z]);
 apron.quad(...paved);
 engine.add('site-walk-jingyuan-west-apron',apron,M.identity(),'#cbc7b7',[7,owner,0,0]);
 // A short yellow plate on the image-left pier and a taller copper-coloured
 // one on the right. The photograph does not resolve their smaller lettering.
 const plate=Geo.box();
 put('pier-plates',plate,-1.43,2.86,.471,[.42,.34,.032],0,'#b4a161',14,.7);
 put('pier-plates',plate,1.42,2.66,.471,[.34,.64,.032],0,'#a17c54',14,.7);

 const wood=new Geo.Geometry(),leaf=new Geo.Geometry(),petals=new Geo.Geometry();
 wood.plantSeasons=15;leaf.plantSeasons=7;petals.plantSeasons=1;
 function stem(a,b,ra,rb){
  const axis=M.norm(M.sub(b,a)),u=M.norm(M.cross(axis,Math.abs(axis[2])<.8?[0,0,1]:[1,0,0])),v=M.cross(axis,u);
  const sides=[u,v,M.mul(u,-1),M.mul(v,-1)];
  for(let i=0;i<4;i++){
   const next=sides[(i+1)%4],here=sides[i];
   wood.quad(M.add(a,M.mul(here,ra)),M.add(a,M.mul(next,ra)),M.add(b,M.mul(next,rb)),M.add(b,M.mul(here,rb)));
  }
 }
 // Each shared spray carries pointed, individually folded leaves. Different
 // yaw and scale break up the silhouette along the hedge and tiled eaves.
 for(let j=0;j<5;j++){
  const angle=j*2.40,dx=Math.cos(angle),dz=Math.sin(angle);
  for(let k=0;k<5;k++){
   const t=(k+.45)/5,sign=k%2?-1:1;
   const p=[dx*t*.32,.21-t*.31,dz*t*.29],a=angle+sign*.95;
   const L=.13+rand()*.056,w=.055+rand()*.028;
   const pt=(f,s,h)=>[p[0]+f*L*Math.cos(a)-s*w*Math.sin(a),p[1]+h,p[2]+f*L*Math.sin(a)+s*w*Math.cos(a)];
   const mid=pt(.44,0,.018),tip=pt(1.13,0,-.08),left=pt(.41,1,-.006),right=pt(.44,-1,-.016);
   leaf.tri(p,left,mid);leaf.tri(mid,left,tip);leaf.tri(p,mid,right);leaf.tri(mid,tip,right);
  }
 }
 // Eight overlapping tiers of folded corollas give a full shoulder and a
 // pointed end. The mesh is unit height and width so length and girth can
 // follow each photographed cluster independently.
 for(let tier=0;tier<8;tier++){
  const t=tier/8,envelope=(.81+.19*Math.sin(Math.min(1,t*4)*Math.PI/2))*(1-.84*t*t);
  for(let j=0;j<4;j++){
   const a=j*Math.PI/2+tier*2.15,ca=Math.cos(a),sa=Math.sin(a);
   const pt=(side,out,drop)=>[.09*t*t+envelope*(out*ca-side*sa),-t-drop,envelope*(out*sa+side*ca)];
   const throat=pt(0,.08,0),left=pt(-.29,.33,.025),right=pt(.29,.33,.035);
   const fold=pt(.02,.49,.08),tip=pt(-.01,.43,Math.min(1-t,.16));
   petals.tri(throat,left,fold);petals.tri(throat,fold,right);petals.tri(left,tip,fold);petals.tri(fold,tip,right);
  }
 }
 let spray=0;
 const hedge=['#475f47','#597350','#6e875b','#536f50'];
 const eave=['#74934a','#8ca04e','#67863f','#97ad54'];
 const shoot=['#aab27c','#b2bb86','#9ca774','#a9b882'];
 function foliage(x,y,z,s,palette=hedge){
  put('leaf-sprays',leaf,x,y,z,[s,s,s],rand()*Math.PI*2,palette[spray++%4],45);
 }
 for(const side of [-1,1]){
  // Foliage screens only the short lengths visible to either side of the gate.
  // Woody fans rise from the soil to the screen, then branch laterally.
  const extent=side<0?2.55:3.65;
  for(let j=0;j<6;j++){
   const x=side*(1.91+(j+.30+.40*rand())*extent/6),z=.06+.23*rand(),h=1.62+.45*rand();
   const root=[x,.025,z],fork=[x+side*.12,.68,z+.06];
   stem(root,fork,.043,.030);
   // Basal shoots screen the soil to the edge of the photograph, with a
   // broken, low silhouette and a little depth in front of the taller fans.
   for(let k=0;k<4;k++){
    const p=[x+(rand()-.5)*.57,.14+.16*rand(),z+.09+.22*rand()];
    const q=[p[0]+(rand()-.5)*.37,.48+.17*rand(),p[2]+.08*rand()];
    stem(root,p,.017,.008);stem(p,q,.008,.004);
    foliage(...p,.85+.30*rand());foliage(...q,.90+.38*rand());
   }
   for(let k=-1;k<=1;k++){
    const mid=[x+side*k*.24,h*.72,z+.14],top=[x+side*k*.42,h+.13*k,z+.12];
    stem(fork,mid,.029,.015);stem(mid,top,.015,.006);
    for(let m=0;m<4;m++){
     const p=M.lerp(m<2?fork:mid,m<2?mid:top,(m%2+.52)/2);
     foliage(p[0],p[1],p[2]+.09,1.02+.36*rand());
    }
   }
  }
  // The root and inner climber remain outside the stone threshold. Its main
  // leader climbs around the outer jamb, spreading across the front roof slope.
  const leader=[[side*2.14,.04,.26],[side*2.02,1.44,.30],[side*1.91,2.55,.36],
   [side*1.96,3.64,.53],[side*1.85,4.31,.88],[side*1.34,4.52,.62],[side*.71,4.50,.64],[side*.34,4.37,.89]];
  for(let j=1;j<leader.length;j++){
   stem(leader[j-1],leader[j],.037-.003*j,.035-.003*j);
   for(let m=0;m<3;m++){
    const p=M.lerp(leader[j-1],leader[j],(m+.35)/3);
    foliage(p[0],p[1],p[2],(side<0?1.09:.83)+.43*rand(),j>=4?eave:hedge);
    if(j>=4){
     const z=p[2]+(rand()-.36)*.44;
     // Follow the curved roof upward towards the ridge; let the outer
     // sprays curl down across the front tile ends at each shoulder.
     // Ivy lies against the measured gate mesh, including the rising shoulder
     // of its front slope. Let a few transverse shoots cross the tile ridge.
     const u=p[0]+(rand()-.5)*.35,depth=m===1?z*.16:m===2?z*.57:z;
     const t=1-M.clamp(Math.abs(depth)/1.11,0,1),roof=4.19+.90*(t**1.60+.12*(Math.abs(u)/2.13)**10*(1-t)**2);
     foliage(u,roof+.19,depth,1.27+.57*rand(),eave);
     if(j<=6&&m===1){
      const end=[p[0]+(rand()-.5)*.25,p[1]-.30-.25*rand(),1.11+.06*rand()];
      stem(p,end,.010,.005);foliage(...end,1.14+.32*rand(),eave);
     }
    }
   }
  }
 }
 // The photograph shows a compact northern spray and a longer southern vine
 // with upper and lower arms. Each measured cluster is [lateral position,
 // attachment height, pendant length, width] in the door frame. Depth is
 // fitted: the rear arm overlaps the inside of the front sprays when viewed
 // from the western approach. Individual florets are representative.
 const leftRoot=[-2.02,2.55,.36],rightRoot=[4.42,.04,-.44];
 const north=[[-2.22,3.50,.39],[-2.52,4.23,.25],[-2.88,4.18,.13],[-3.24,3.55,.02],[-2.91,3.13,.24]];
 const fork=[3.73,3.71,-.37];
 stem(rightRoot,[4.08,1.73,-.47],.060,.048);stem([4.08,1.73,-.47],fork,.048,.036);
 const upper=[[3.07,5.28,-.38],[4.41,5.74,-.41],[5.44,5.63,-.39],[6.28,5.41,-.50],[7.06,5.34,-.57]];
 const middle=[[2.87,4.56,.08],[3.40,4.83,.17],[4.63,5.02,.29],[5.58,4.52,.16],[6.34,4.49,.09],[7.66,4.43,-.05]];
 const lower=[[2.78,3.71,.34],[3.36,4.11,.31],[4.18,4.06,.41],[5.49,4.22,.38],[6.43,3.65,.35],[7.44,3.35,.22]];
 function floweringArm(root,joints,clusters,colour){
  const points=M.catmull([root,...joints],3);
  for(let i=1;i<points.length;i++){
   const radius=.031*(1-.76*i/(points.length-1));
   stem(points[i-1],points[i],radius,radius*.95);
  }
  for(const [i,[x,y,length,width]] of clusters.entries()){
   // Attach to the nearest point along the fitted woody arm. Adjacent flower
   // pedicels vary in depth rather than forming a flat curtain.
   let support=root,best=Infinity;
   for(let j=1;j<points.length;j++){
    const a=points[j-1],b=points[j],dx=b[0]-a[0],dy=b[1]-a[1];
    const t=M.clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy),0,1);
    const q=M.lerp(a,b,t),distance=(x-q[0])**2+(y-q[1])**2;
    if(distance<best){support=q;best=distance;}
   }
   const z=support[2]+.07+rand()*.16,tip=[x,y,z];
   const elbow=M.lerp(support,tip,.61);elbow[1]+=.045;
   stem(support,elbow,.010,.006);stem(elbow,tip,.006,.003);
   // Light compound-leaf sprays connect adjacent racemes on the flowering
   // arms; the lower, shaded planting retains its darker foliage.
   foliage(x-.06,y+.065,z-.06,.62+rand()*.28,shoot);
   const girth=width*(x<0?1.22:1.04);
   put('flower-racemes',petals,...tip,[girth,length,girth],rand()*Math.PI*2,colour[i%colour.length],38);
  }
 }
 const light=['#cfbfd2','#d7cbd8','#c5afc9'],shade=['#b39ab8','#bea9c0','#c0abc4'];
 floweringArm(leftRoot,north,[
  [-2.92,4.12,.37,.13],[-2.76,4.22,.44,.20],[-2.63,4.22,.30,.13],
  [-2.41,4.27,.40,.10],[-2.93,3.16,.42,.15],[-2.82,3.06,.42,.16],
  [-3.27,3.45,.29,.10],[-2.17,4.28,.22,.08]],shade);
 floweringArm(fork,upper,[
  [2.75,5.38,.21,.18],[3.12,5.31,.29,.20],[3.44,5.59,.53,.19],
  [3.77,5.54,.48,.23],[4.00,5.71,.49,.25],[4.40,5.79,.60,.33],
  [4.69,5.73,.57,.23],[5.24,5.63,.48,.23],[5.43,5.64,.69,.33],
  [5.65,5.42,.64,.24],[5.97,5.47,.46,.19],[6.30,5.30,.70,.27],
  [6.86,5.52,.37,.24],[7.08,5.32,.43,.36]],light);
 floweringArm(fork,middle,[
  [3.08,4.72,.50,.25],[3.26,4.87,.55,.27],[3.44,4.72,.44,.22],
  [4.03,4.89,.57,.28],[4.41,5.02,.68,.32],[4.67,5.08,.57,.26],
  [4.87,4.91,.62,.30],[5.21,4.73,.61,.27],[5.64,4.45,.68,.29],
  [5.75,4.11,.64,.24],[6.29,4.67,.41,.23],[6.60,4.22,.41,.35],
  [6.89,4.22,.46,.28],[7.20,4.10,.52,.30],[7.70,4.45,.40,.29]],light);
 floweringArm(fork,lower,[
  [6.32,3.55,.33,.25],[6.65,3.57,.55,.31],[7.15,3.23,.37,.32],
  [7.48,3.29,.36,.24],[2.75,3.72,.34,.26],[3.14,4.11,.36,.23],
  [3.96,3.97,.41,.26]],shade);
 put('woody-stems',wood,0,0,0,[1,1,1],0,'#716955',6);
}
Y.JingyuanGateGarden={emit:emitGarden};
})(YY);
