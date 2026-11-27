'use strict';
// Six stone panels in the photographed west entrance, between halls 291 and 292.
// Ordinary pilasters, terminal bands and mortar depths are proportions from
// the PKU Real Estate Office heritage photograph and its 2024 campus film.
(function(Y) {
  const defaults = { pitch: 2.50, pier: .50, eave: 2.20, insetBottom: .86,
    insetTop: 1.83, ridgeDepth: 2.01, ridgeRise: .66, tileCount: 22, seed: 1, leftExtra: 0, rightExtra: 0, closeEave: false };
  const surfaces = {
    greyBrick: ['#c5cbcc', 24], greyBrickCool: ['#bec5c6', 24], joints: ['#9da5a6', 24], lowerBrick: ['#a6adae', 24],
    stoneFoot: ['#798385', 21], bed: ['#666665', 21],
    sand: ['#b9b8b5', 21], ash: ['#a8adb2', 21], pink: ['#b4adb0', 21],
    cream: ['#c9c8c5', 21], smoke: ['#969ba1', 21],
    clay: ['#4f5c65', 25], cap: ['#9ba5ad', 25], lip: ['#7f8a91', 25]
  };
  function build(options = {}) {
    const cfg = {...defaults, ...options};
    const { pitch, pier, eave, insetBottom, insetTop, ridgeDepth, ridgeRise, tileCount, seed, leftExtra, rightExtra } = cfg;
    if (![pitch,pier,eave,insetBottom,insetTop,ridgeDepth,ridgeRise,leftExtra,rightExtra].every(Number.isFinite)
      || !(pitch > pier && pier > 0 && insetBottom > 0 && insetTop > insetBottom && eave > insetTop
      && leftExtra>=0 && rightExtra>=0 && ridgeDepth > 0 && ridgeRise > 0 && Number.isInteger(seed) && Number.isInteger(tileCount) && tileCount > 3)) {
      throw Error('Invalid exterior bay dimensions');
    }
    const groups = Object.fromEntries(Object.keys(surfaces).map(key => [key,new Y.Geo.Geometry()]));
    const half = pitch / 2, heightScale = eave / 2.2;
    const frontL=-half-leftExtra, frontR=half+rightExtra, width=frontR-frontL;
    let state = seed >>> 0;
    function random() {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0;
      return state / 4294967296;
    }
    function box(key,x0,x1,y0,y1,z0,z1) {
      const g=groups[key], a=[x0,y0,z1], b=[x1,y0,z1], c=[x1,y1,z1], d=[x0,y1,z1];
      const e=[x0,y0,z0], f=[x1,y0,z0], h=[x0,y1,z0], i=[x1,y1,z0];
      g.quad(a,b,c,d); g.quad(f,e,h,i); g.quad(e,a,d,h); g.quad(b,f,i,c);
      g.quad(d,c,i,h); g.quad(e,f,b,a);
    }
    // The sandy-grey stone field sits inside the grey-brick frame, over darker pointing.
    const lo=-half+pier/2, hi=half-pier/2;
    box('joints',frontL,frontR,0,eave,-.32,-.022);
    box('stoneFoot',frontL,frontR,0,.23*heightScale,-.35,.014);
    box('lowerBrick',frontL,frontR,.23*heightScale,.61*heightScale,-.328,.002);
    box('bed',lo,hi,insetBottom,insetTop,-.022,-.003);
    for(let row=0;row<4;row++){
      const h=.086*heightScale, y=.257*heightScale+row*h, width=.37*heightScale;
      for(let x=frontL-(row%2)*width*.5;x<frontR;x+=width) {
        const l=Math.max(frontL,x+.003),r=Math.min(frontR,x+width-.003);
        if(r-l<.008 || random()<.35)continue;
        const key=random()<.17?'stoneFoot':'lowerBrick';
        groups[key].quad([l,y,.006],[r,y,.006],[r,y+h-.004,.006],[l,y+h-.004,.006]);
      }
    }
    const brickH=.068*heightScale, joint=.0035*heightScale;
    function courses(x0,x1,y0,y1) {
      for(let row=0;y0+row*brickH<y1-.003;row++) {
        const lower=y0+row*brickH, upper=Math.min(lower+brickH-joint,y1);
        const brickW=.26*heightScale, start=x0-(row%2)*brickW/2;
        for(let x=start;x<x1;x+=brickW) {
          const left=Math.max(x0,x+joint/2), right=Math.min(x1,x+brickW-joint/2);
          if(right-left>.004)groups[(row+Math.round(x/brickW)*3)%7===0?'greyBrickCool':'greyBrick'].quad([left,lower,0],[right,lower,0],[right,upper,0],[left,upper,0]);
        }
      }
    }
    courses(frontL,frontR,.61*heightScale,insetBottom);
    courses(frontL,lo,insetBottom,insetTop); courses(hi,frontR,insetBottom,insetTop);
    courses(frontL,frontR,insetTop,eave-.06*heightScale);
    const stoneKeys=['sand','ash','pink','cream','smoke'];
    // Clipped, weighted Voronoi pieces preserve the irregular outlines. Clip to the actual
    // four panel bounds before cutting back each stone towards its centre for the joint.
    const points=[];
    for(let row=0;row<6;row++) {
      const cols=[9,10,8,9,10,9][row];
      for(let i=0;i<cols;i++) points.push([
        lo+(i+.04+.92*random())/cols*(hi-lo),insetBottom+(row+.04+.92*random())/6*(insetTop-insetBottom),
        (random()-.5)*.018*heightScale**2
      ]);
    }
    function clip(poly,nx,ny,bound) {
      const result=[];
      for(let i=0;i<poly.length;i++) {
        const a=poly[i],b=poly[(i+1)%poly.length];
        const da=a[0]*nx+a[1]*ny-bound, db=b[0]*nx+b[1]*ny-bound;
        if(da<=0)result.push(a);
        if((da<0)!==(db<0)) {
          const t=da/(da-db);
          result.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);
        }
      }
      return result;
    }
    let stones=0;
    
    function blend(a,b,t) {
      return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
    }
    function area2(poly) {
      return Math.abs(poly.reduce((n,a,i)=>{
        const b=poly[(i+1)%poly.length];
        return n+a[0]*b[1]-a[1]*b[0];
      },0));
    }
    function placeStone(poly,isWedge) {
      if(poly.length<3 || area2(poly)<.0004*heightScale**2)return;
      const mid=poly.reduce((sum,v)=>[sum[0]+v[0]/poly.length,sum[1]+v[1]/poly.length],[0,0]);
      // Slightly hollow one side and nick long edges. Adjacent stones do not share
      // a machine-straight line, even where they came from the same partition.
      const chipped=[];
      for(let i=0;i<poly.length;i++) {
        const a=poly[i],b=poly[(i+1)%poly.length];
        chipped.push(a);
        if(Math.hypot(a[0]-b[0],a[1]-b[1])>.13*heightScale && random()<.86) {
          chipped.push(blend(blend(a,b,.28+.4*random()),mid,.012+.055*random()));
        }
      }
      const baseDepth=isWedge?.003+.012*random():.007+.018*random();
      const key=stoneKeys[Math.floor(random()*stoneKeys.length)];
      const stone=groups[key];
      const edge=chipped.map(p=>[...blend(p,mid,.025+.075*random()),-.002]);
      const face=edge.map(p=>[...blend(p,mid,(isWedge?.09:.06)+.12*random()),baseDepth+random()*.006]);
      const centre=[...blend(mid,poly[Math.floor(random()*poly.length)],.12),baseDepth+.003+.010*random()];
      const mineralRing=face.map(v=>[
        ...blend(v,centre,.40+.22*random()),baseDepth+.014*(random()-.42)
      ]);
      for(let i=0;i<face.length;i++) {
        const j=(i+1)%face.length;
        stone.quad(edge[i],edge[j],face[j],face[i]);
        if(isWedge)stone.tri(face[i],face[j],centre);
        else{
          stone.quad(face[i],face[j],mineralRing[j],mineralRing[i]);
          stone.tri(mineralRing[i],mineralRing[j],centre);
        }
      }
      stones++;
    }
    for(const a of points) {
      let poly=[[lo,insetBottom],[hi,insetBottom],[hi,insetTop],[lo,insetTop]];
      for(const b of points) if(a!==b && poly.length) {
        poly=clip(poly,2*(b[0]-a[0]),2*(b[1]-a[1]),
          b[0]**2+b[1]**2-b[2]-a[0]**2-a[1]**2+a[2]);
      }
      if(poly.length<3)continue;
      const main=[], offcuts=[];
      // Some long corners break away to admit thin infill stones. The wedge
      // has its own orientation, front relief and tint, and sits below the main face.
      for(let i=0;i<poly.length;i++) {
        const prev=poly[(i+poly.length-1)%poly.length],p=poly[i],next=poly[(i+1)%poly.length];
        const a=blend(p,prev,.22+.22*random()),b=blend(p,next,.22+.22*random());
        if(random()<.41 && area2([a,p,b])>.0021*heightScale**2) {
          main.push(a,b);
          if(random()<.89)offcuts.push([a,p,b]);
        } else main.push(p);
      }
      placeStone(main,false);
      for(const joint of offcuts)placeStone(joint,true);
    }
    // Only the near slope can be identified from the photo. The eave-end discs and
    // shingle laps are independent geometry. The back slope and hip ends are unmeasured.
    // The fine repeated roll courses are instanced by the frontage compiler.
    const pitchZ=ridgeDepth+.15;
    for(let row=0;row<8;row++){
      const f=t=>[eave+.045*heightScale+ridgeRise*(.78*t+.22*t*t),.15-t*pitchZ];
      const a=f(row/8),b=f((row+1)/8);
      groups.clay.quad([frontL,...a],[frontR,...a],[frontR,...b],[frontL,...b]);
    }
    box('lowerBrick',frontL,frontR,eave-.066*heightScale,eave+.012*heightScale,-.32,.075);
    box('lip',frontL,frontR,eave+.010*heightScale,eave+.047*heightScale,-.32,.15);
    const ridge=eave+.045*heightScale+ridgeRise;
    box('lip',frontL,frontR,ridge-.007,ridge+.067,-ridgeDepth-.055,-ridgeDepth+.055);
    return {groups,frontL,frontR,stoneCount:stones};
  }
  Y.ZhibeiziWallFields={build,surfaces};
})(YY);
