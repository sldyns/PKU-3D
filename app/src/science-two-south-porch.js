/* South entrance of Science Two. The relative dimensions are fitted to the
   2022 and April 2025 group photographs using the retained 0.80 m door leaves. */
(function(Y){'use strict';
const owner=26,origin=[404.419627,316.977181],s=.048203398,c=.998837535;
const prefix='science2-entry299-',half=3.88,toe=.92,outer=4.9,join=2.5;
const shift=.120,sill=.195,upper=.15+sill+shift,rise=.136;
const shellKey='science2-continuous-step-body';
function point(x,z){return [origin[0]+c*x+s*z,origin[1]-s*x+c*z];}
function rectangle(l,r,a,b){return [point(l,a),point(r,a),point(r,b),point(l,b)];}
const plan=rectangle(-half,half,0,outer);
const cut={cutPolygons:[plan],bounds:[Math.min(...plan.map(p=>p[0])),Math.min(...plan.map(p=>p[1])),
 Math.max(...plan.map(p=>p[0])),Math.max(...plan.map(p=>p[1]))]};
const ring=[point(-3.73,-1.69),point(3.73,-1.69),point(3.73,0),point(half,0),
 point(half,outer),point(-half,outer),point(-half,0),point(-3.73,0)];
ring.push(ring[0]);
const walkArea={pickId:owner,ring};
function fitFrame(key,r,i){
 if(r[i+21]!==owner||!key.startsWith(prefix))return false;
 const part=key.slice(prefix.length);
 const local=along([r[i+12],r[i+14]]),side=Math.sign(local[0]);
 const nudge=dx=>{r[i+12]+=c*dx;r[i+14]-=s*dx;};
 const widen=w=>{const factor=w/Math.hypot(r[i],r[i+2]);r[i]*=factor;r[i+2]*=factor;};
 if(part==='jamb'){nudge(side*.48);return true;}
 if(part==='soffit'){widen(7.66);return true;}
 if(part==='floor'){widen(7.66);r[i+5]+=shift;r[i+13]+=shift/2;return true;}
 if(part==='rear-side'){widen(.83);nudge(side*.23);}
 if(part==='coffer-cross'){widen(7.36);return true;}
 if(part==='coffer-long'){nudge(local[0]*(7.36/6.4-1));return true;}
 if(['leaf-glass','fixed-glass','bronze-vertical','rear-side'].includes(part)){
  r[i+5]-=shift;r[i+13]+=shift/2;return true;
 }
 if(part==='bronze-horizontal'&&r[i+13]<.75){r[i+13]+=shift;return true;}
 return false;
}
// Widen just the two cuts in the south shell to the outer edge of the
// photographed plaque piers. The slanted cadastral facade stays in its plane.
function fitShell(key,rows,geometry){
 if(key!==shellKey)return null;
 if(rows.length!==28||rows[21]!==owner)throw Error('Review Science Two facade registration');
 const v=new Float32Array(geometry.v),m=rows,affected=[];
 for(let j=0;j<v.length;j+=8){
  const p=Y.M.apply(m,[v[j],v[j+1],v[j+2],1]),[x,z]=along([p[0],p[2]]);
  if(Math.abs(Math.abs(x)-3.25)>.002||z<-.545||z>-.519||v[j+1]>4.401)continue;
  affected.push(j);
 }
 if(!affected.length)throw Error('Missing the two original masonry reveals');
 for(const j of affected){
  const p=Y.M.apply(m,[v[j],v[j+1],v[j+2],1]),[x]=along([p[0],p[2]]),dx=Math.sign(x)*.48;
  v[j]+=dx;v[j+2]-=dx*.001025;
 }
 const g={v};return {geometry:g,data:rows,count:1,spatial:Y.Visibility.prepare(rows,g)};
}
const apron='site-walk-science2-apron',strip='site-walk-science2-brick-strip',stairs='science2-south-treads';
function courtPart(key,which){
 if(which!==owner)return null;
 if([prefix+'floor',stairs,apron,strip].includes(key))return 'deck';
 if([prefix+'leaf-glass',prefix+'fixed-glass',prefix+'jamb',prefix+'rear-side'].includes(key))return 'wall';
 return null;
}
// Existing 1.70 m footpath intersects the transverse paving edge slightly
// east of centre. Continue its two surveyed edges through the same section.
const a=[408.128,358.752],b=[405.711,316.382];
const along=(p)=>[(p[0]-origin[0])*c-(p[1]-origin[1])*s,(p[0]-origin[0])*s+(p[1]-origin[1])*c];
const [ax,az]=along(a),[bx,bz]=along(b),slope=(ax-bx)/(az-bz),roadHalf=.85*Math.hypot(1,slope);
function roadEdges(z){const x=bx+slope*(z-bz);return [x-roadHalf,x+roadHalf];}
function emit(engine){
 const G=Y.Geo,identity=Y.M.transform([0,0,0]),yaw=Math.atan2(s,c);
 const matrix=Y.M.transform([origin[0],0,origin[1]],[1,1,1],yaw);
 function add(key,g,m,color,mat){engine.add(key,g,m,color,[mat,owner,0,0]);}
 const stair=new G.Geometry(),ends=[0,.22,.57,toe];
 for(let i=0;i<3;i++){
  const a=ends[i],b=ends[i+1],h=upper-i*rise,base=upper-3*rise-.18;
  const tl=[-half,h,a],tr=[half,h,a],bl=[-half,h,b],br=[half,h,b];
  stair.quad(tl,bl,br,tr);
  stair.quad([-half,base,b],[half,base,b],br,bl);
  stair.quad([-half,base,a],[-half,base,b],bl,tl);
  stair.quad([half,base,b],[half,base,a],tr,br);
  if(i===0)for(const [l,r] of [[-half,-3.83],[3.83,half]]){
   stair.quad([r,base,a],[l,base,a],[l,h,a],[r,h,a]);
  }
 }
 // The inner landing has a separate native instance frame. Recess a thin
 // stone joint beneath both top faces so their rounded edges meet underfoot.
 stair.quad([-3.83,upper-.001,-.001],[-3.83,upper-.001,.001],
            [3.83,upper-.001,.001],[3.83,upper-.001,-.001]);
 add(stairs,stair,matrix,'#aaa69d',10);
 const pavers=new G.Geometry(),brick=new G.Geometry();
 // The approach meets the old road at precisely its original top (+.12);
 // the adjacent yard follows the inherited ground (+.02). The short graded
 // section ends before the public route endpoint near z=2.82.
 // The rigid stair and terrain-warped bricks round in different frames.
 // Bed the strip 1 mm under the riser to keep every point of the joint supported.
 const zs=[toe-.001,toe+.22,1.65,join,outer];
 for(let j=0;j<zs.length-1;j++){
  const row=(z,col)=>{
   const [l,r]=roadEdges(z),at=[-half,l,r,half][col],weight=Math.min(1,Math.max(0,(z-(toe+.22))/(join-(toe+.22))));
   return [at,.02+.10*weight,z];
  };
  for(let k=0;k<3;k++){
   const shape=j===0?brick:pavers;
   const vertices=[[zs[j],k],[zs[j+1],k],[zs[j+1],k+1],[zs[j],k+1]].map(([z,col])=>{
    const [x,y]=row(z,col),p=point(x,z);
    return [p[0],k===1?y:.02,p[1]];
   });
   const uv=vertices.map(v=>{const [x,z]=along([v[0],v[2]]);const size=j===0?.11:.22;return [x*.60/size,(z-toe)*.30/size];});
   shape.tri(vertices[0],vertices[1],vertices[2],uv.slice(0,3));
   shape.tri(vertices[0],vertices[2],vertices[3],[uv[0],uv[2],uv[3]]);
  }
  // The shallow side of the retained raised strip tapers into the level bed.
  if(j>0)for(const k of [1,2]){
   const v=zs.slice(j,j+2).map(z=>{const [x,h]=row(z,k),p=point(x,z);return [p[0],h,p[1]];});
   const [a,b]=v,l=[a[0],.02,a[2]],r=[b[0],.02,b[2]];
   if(k===2){if(a[1]>.02)pavers.tri(l,a,b);if(b[1]>.02)pavers.tri(l,b,r);}
   else{if(a[1]>.02)pavers.tri(l,b,a);if(b[1]>.02)pavers.tri(l,r,b);}
  }
 }
 add(apron,pavers,identity,'#afb0a6',55);
 add(strip,brick,identity,'#95695a',55);
 // Mount the two rows on the widened original rear pier faces. This leaves
 // the badges and door mullions nearly coplanar in both calibrated pictures.
 const cube=G.box();
 function box(key,x,y,z,w,h,d,color,mat){
  const p=point(x,z);add(key,cube,Y.M.transform([p[0],y,p[1]],[w,h,d],yaw),color,mat);
 }
 for(const side of [-1,1]){
  const x=side*3.36,w=side<0?.62:.65;
  const h=.378,gap=.012,top=3.40;
  for(let j=0;j<(side<0?4:5);j++){
   box('science2-south-plaques',x,top-h/2-j*(h+gap),-1.694,w,h,.032,'#a08455',29);
  }
 }
}
Y.ScienceTwoSouthPorch={emit,fitFrame,fitShell,shellKey,point,walkArea,cut,courtPart};
})(YY);
