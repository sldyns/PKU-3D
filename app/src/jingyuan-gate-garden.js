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
   const L=.13+rand()*.056,w=.048+rand()*.026;
   const pt=(f,s,h)=>[p[0]+f*L*Math.cos(a)-s*w*Math.sin(a),p[1]+h,p[2]+f*L*Math.sin(a)+s*w*Math.cos(a)];
   const mid=pt(.44,0,.018),tip=pt(1.13,0,-.08),left=pt(.41,1,-.006),right=pt(.44,-1,-.016);
   leaf.tri(p,left,mid);leaf.tri(mid,left,tip);leaf.tri(p,mid,right);leaf.tri(mid,tip,right);
  }
 }
 // Separate small corollas spiral around the axis of a tapering pendant raceme.
 // Pale purple petals are restricted to the spring vegetation pass.
 for(let j=0;j<30;j++){
  const t=(j+.5)/30,angle=j*2.40,R=.06*(1-.78*t),w=.041*(1-.55*t);
  const x=R*Math.cos(angle),y=-.52*t,z=R*Math.sin(angle);
  const point=(side,out,h)=>[x-side*Math.sin(angle)+out*Math.cos(angle),y+h,z+side*Math.cos(angle)+out*Math.sin(angle)];
  const a=point(0,0,.015),b=point(-w,w,.002),c=point(w,w,.003),d=point(0,w*1.45,-w*.75);
  petals.tri(a,b,d);petals.tri(a,d,c);petals.tri(b,c,d);
 }
 let spray=0;
 function foliage(x,y,z,s){
  const colour=['#4b6546','#617c50','#78925b','#59764f'][spray++%4];
  put('leaf-sprays',leaf,x,y,z,[s,s,s],rand()*Math.PI*2,colour,45);
 }
 function flower(x,y,z,s){
  put('flower-racemes',petals,x,y,z,[s,s,s],rand()*Math.PI*2,rand()<.45?'#c8bad5':'#b8a0c4',38);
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
    foliage(p[0],p[1],p[2],.72+.32*rand());
    if(j>=4){
     const z=p[2]+(rand()-.36)*.44;
     // Follow the curved roof upward towards the ridge; let the outer
     // sprays curl down across the front tile ends at each shoulder.
     foliage(p[0]+(rand()-.5)*.28,p[1]+(p[2]-z)*.70+.14,z,.91+.41*rand());
     if(j<=6&&m===1){
      const end=[p[0]+(rand()-.5)*.25,p[1]-.26-.13*rand(),1.11+.06*rand()];
      stem(p,end,.010,.005);foliage(...end,.72+.22*rand());
     }
    }
   }
  }
  const branch=[[side*1.96,3.64,.53],[side*2.64,3.77,.22],[side*3.24,3.58,.12],[side*(side<0?3.62:4.28),3.33,.16]];
  for(let j=1;j<branch.length;j++){
   stem(branch[j-1],branch[j],.029-.005*j,.025-.005*j);
   for(let k=0;k<3;k++){
    const p=M.lerp(branch[j-1],branch[j],(k+.56)/3);
    foliage(p[0],p[1]+.025,p[2],.64+.19*rand());
    const tip=[p[0]+(rand()-.5)*.16,p[1]-.10-rand()*.12,p[2]+.09+rand()*.18];
    stem(p,tip,.013,.005);flower(...tip,.70+.57*rand());
   }
  }
 }
 put('woody-stems',wood,0,0,0,[1,1,1],0,'#716955',6);
}
Y.JingyuanGateGarden={emit:emitGarden};
})(YY);
