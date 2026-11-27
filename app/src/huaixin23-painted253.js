/* Four photo-fitted Huaixin bracket plates and the narrow red header.
 * Yi-Zhi Huang, 2013, IMG_7765-1. The visible scrolls and colour fields are fitted.
 * Normalized motifs are mirrored; inner/outer widths follow ~104:90 photo pixels. */
(function(Y){'use strict';
const A=Y.Architecture30,previous=A.render,G=Y.Geo,ID='relation/14320160',prefix='huaixin253-bracket-';
const outline=[[0,0],[1.14,0],[1.10,-.10],[1.04,-.285],[.94,-.245],[.83,-.225],[.71,-.24],[.57,-.295],[.40,-.335],[.20,-.345],[0,-.345]];
function meshes(dir){
 const q=outline.map(([x,y])=>[dir*x,y]),g=new G.Geometry(),front=.425,back=.245,center=[dir*.48,-.075];
 for(let i=0;i<q.length;i++){let a=q[i],b=q[(i+1)%q.length];if(dir>0)[a,b]=[b,a];g.tri([center[0],center[1],front],[a[0],a[1],front],[b[0],b[1],front]);g.tri([center[0],center[1],back],[b[0],b[1],back],[a[0],a[1],back]);g.quad([a[0],a[1],back],[b[0],b[1],back],[b[0],b[1],front],[a[0],a[1],front]);}
 const border=new G.Geometry();for(let i=0;i<q.length;i++){const a=q[i],b=q[(i+1)%q.length],aa=[a[0]*.90+center[0]*.10,a[1]*.80+center[1]*.20],bb=[b[0]*.90+center[0]*.10,b[1]*.80+center[1]*.20],p=[[a[0],a[1],front+.003],[b[0],b[1],front+.003],[bb[0],bb[1],front+.003],[aa[0],aa[1],front+.003]];if(dir>0)p.reverse();border.quad(...p);}
 const cream=new G.Geometry(),green=new G.Geometry(),blue=new G.Geometry();
 // Express each strip in metres so the inside and outside of a bend share the
 // same joins. Separate straight segments left small red cracks through the paint.
 function stroke(mesh,path,half,z){
  const pts=path.map(([x,y])=>[x*1.14,-y*.345]);
  const sides=pts.map((p,i)=>{
   const a=pts[Math.max(0,i-1)],b=pts[Math.min(i+1,pts.length-1)];
   const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);
   const ax=p[0]-a[0],ay=p[1]-a[1],bx=b[0]-p[0],by=b[1]-p[1];
   const turn=Math.abs(ax*by-ay*bx);
   // Taper a tight return before its inner edge can fold over itself.
   const width=turn>1e-10?Math.min(half,.45*Math.hypot(ax,ay)*Math.hypot(bx,by)*len/turn):half;
   const nx=-dy*width/len,ny=dx*width/len;
   return [[dir*(p[0]+nx),p[1]+ny,z],[dir*(p[0]-nx),p[1]-ny,z]];
  });
  for(let i=1;i<sides.length;i++){
   const v=[sides[i-1][1],sides[i][1],sides[i][0],sides[i-1][0]];
   // Both mirrored plates use the same diagonal. Cover the inside of a
   // tightly folded brush tip with the same outward-facing painted surface.
   for(const [a,b,c] of [[v[0],v[1],v[2]],[v[0],v[2],v[3]]]){
    const cross=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
    if(Math.abs(cross)>1e-10)mesh.tri(a,cross>0?b:c,cross>0?c:b);
   }
  }
 }
 function curve(start,segments){
  const pts=[start];
  for(const [a,b,c] of segments){const s=pts[pts.length-1];for(let i=1;i<=12;i++){
   const t=i/12,u=1-t;pts.push([0,1].map(k=>u*u*u*s[k]+3*u*u*t*a[k]+3*u*t*t*b[k]+t*t*t*c[k]));
  }}
  return pts;
 }
 // Three broad opposing curls can be resolved on the inner bracket beside the
 // pillar in Huang's 2013 photograph. The outer pale edges frame coloured cores.
 function ribbon(mesh,path,half){
  stroke(cream,path,half+.014,front+.004);
  stroke(mesh,path,mesh===green?half*.68:half,front+.006);
 }
 ribbon(green,curve([.226,.80],[[[.35,.82],[.49,.61],[.47,.30]],[[.46,.11],[.38,.095],[.33,.19]],[[.26,.29],[.29,.54],[.35,.57]],[[.39,.59],[.398,.49],[.379,.45]]]),.020);
 ribbon(blue,curve([.455,.71],[[[.48,.48],[.505,.20],[.575,.175]],[[.643,.14],[.69,.33],[.657,.47]],[[.633,.585],[.551,.57],[.555,.43]],[[.558,.36],[.58,.34],[.60,.36]]]),.021);
 ribbon(green,curve([.665,.22],[[[.69,.10],[.755,.11],[.79,.18]],[[.843,.30],[.804,.44],[.75,.443]],[[.692,.442],[.688,.31],[.722,.32]]]),.019);
 ribbon(blue,curve([.85,.16],[[[.90,.105],[.92,.21],[.88,.28]],[[.85,.34],[.836,.26],[.85,.25]]]),.014);
 // Short side strokes and the near-post fan occupy separate fields.
 ribbon(green,curve([.226,.78],[[[.23,.68],[.279,.65],[.287,.68]]]),.009);
 ribbon(blue,curve([.402,.21],[[[.44,.13],[.458,.16],[.477,.22]]]),.011);
 ribbon(blue,curve([.80,.42],[[[.82,.36],[.87,.38],[.886,.43]]]),.010);
 ribbon(blue,curve([.23,.18],[[[.20,.25],[.22,.41],[.265,.39]]]),.011);
 ribbon(green,curve([.30,.64],[[[.26,.65],[.245,.58],[.25,.50]]]),.011);
 ribbon(blue,curve([.486,.66],[[[.525,.65],[.54,.59],[.53,.53]]]),.010);
 const panel=[[.052,.86],[.052,.12],[.172,.12],[.172,.86]];
 const face=panel.map(([x,y])=>[dir*x*1.14,-y*.345,front+.003]);
 if(dir>0)face.reverse();
 blue.quad(...face);
 stroke(border,[[.052,.86],[.052,.12],[.172,.12],[.172,.86],[.052,.86]],.014,front+.004);
 const foot=[.112,.76];
 for(const tip of [[.066,.24],[.079,.40],[.108,.18],[.144,.38],[.157,.23]])ribbon(green,[foot,tip],.0045);
 return{body:g,border,cream,green,blue};
}
// Four visible upright painted panels, registered to IMG_7765-1's pillar axes.
// The .18 m depth follows the existing bracket display fit, not a measured board.
// Outer panels attach at the bracket foot only; hidden upper fixing is unknown.
const vertical291={prefix:'huaixin291-vertical-',centres:[-3.16,-2.10,2.10,3.16],width:.28,bottom:3.315,top:4.16,back:.245,front:.425};
let verticalCache291;
function verticalMeshes291(){
 if(verticalCache291)return verticalCache291;
 const body=new G.Geometry(),cream=new G.Geometry(),green=new G.Geometry(),edge=new G.Geometry(),v=vertical291;
 const quad=(g,x0,y0,x1,y1,z)=>g.quad([x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z]);
 for(const cx of v.centres){
  const l=cx-v.width/2,r=cx+v.width/2,b=v.bottom,t=v.top,f=v.front,k=v.back;
  quad(body,l,b,r,t,f);body.quad([r,b,k],[l,b,k],[l,t,k],[r,t,k]);
  body.quad([l,b,k],[l,b,f],[l,t,f],[l,t,k]);body.quad([r,b,f],[r,b,k],[r,t,k],[r,t,f]);
  body.quad([l,t,f],[r,t,f],[r,t,k],[l,t,k]);body.quad([l,b,k],[r,b,k],[r,b,f],[l,b,f]);
  // Narrow pale perimeter; no invented flowers in the upper shadowed field.
  const inset=.010,w=.010;quad(edge,l+inset,b+inset,l+inset+w,t-inset,f+.002);quad(edge,r-inset-w,b+inset,r-inset,t-inset,f+.002);
  quad(edge,l+inset+w,b+inset,r-inset-w,b+inset+w,f+.002);quad(edge,l+inset+w,t-inset-w,r-inset-w,t-inset,f+.002);
  // Broad squared returning strokes visible in the four blue upright fields.
  // Piecewise orthogonal path; ratios are photo fits, not micro-ornament tracing.
  const path=[[.18,.06],[.18,.22],[.78,.22],[.78,.07],[.39,.07],[.39,.15],[.58,.15],
   [.58,.29],[.18,.29],[.18,.45],[.78,.45],[.78,.30],[.39,.30],[.39,.38],[.58,.38],
   [.58,.52],[.18,.52],[.18,.68],[.78,.68],[.78,.53],[.39,.53],[.39,.61],[.58,.61],
   [.58,.75],[.18,.75],[.18,.92],[.78,.92],[.78,.76],[.39,.76],[.39,.85],[.58,.85]];
  // Union orthogonal stroke rectangles on a partition grid: joins do not stack
  // coplanar faces, and the narrow cream halo/green core have disjoint regions.
  const rects=width=>path.slice(1).map((q,i)=>{const a=path[i],x0=l+a[0]*v.width,x1=l+q[0]*v.width,y0=t-a[1]*(t-b),y1=t-q[1]*(t-b);return[Math.min(x0,x1)-width/2,Math.min(y0,y1)-width/2,Math.max(x0,x1)+width/2,Math.max(y0,y1)+width/2];});
  const outer=rects(.029),inner=rects(.016),all=outer.concat(inner),xs=[...new Set(all.flatMap(q=>[q[0],q[2]]))].sort((a,b)=>a-b),ys=[...new Set(all.flatMap(q=>[q[1],q[3]]))].sort((a,b)=>a-b);
  const inside=(list,x,y)=>list.some(q=>x>q[0]&&x<q[2]&&y>q[1]&&y<q[3]);
  for(let j=1;j<ys.length;j++){let start=null,last=null;const flush=x=>{if(start!==null)quad(last===2?green:cream,start,ys[j-1],x,ys[j],f+.003);start=null;};for(let i=1;i<xs.length;i++){const x=(xs[i-1]+xs[i])/2,y=(ys[j-1]+ys[j])/2,kind=inside(inner,x,y)?2:inside(outer,x,y)?1:0;if(kind!==last){flush(xs[i-1]);if(kind)start=xs[i-1];last=kind;}}flush(xs[xs.length-1]);}
 }
 return verticalCache291={body,edge,cream,green};
}

const cache={};
A.render=function(b,f,add){const result=previous(b,f,add);if(f.properties.id!==ID)return result;const entry=Y.CourtyardVisualFix46.parts.entry;
 b.local(entry.point[0],0,entry.point[1],entry.rotation,()=>{
  // The photo's narrow red horizontal header lies just behind the plate tops.
  // Its rear overlaps the existing 3.215 m header; its front meets the plates.
  b.mesh(prefix+'header',G.box(),0,3.305,-.025,7.70,.04,.84,'#984437',6);
  for(const side of[-1,1])for(const toward of[-1,1]){
   const dir=side*toward,m=cache[dir]||(cache[dir]=meshes(dir)),x=side*2.62+dir*.10,sx=toward<0?1:.865;
   for(const[name,color]of[['body','#b3433b'],['border','#efbc56'],['blue','#3d467e'],['green','#488e89'],['cream','#e5dfc8']])b.mesh(prefix+dir+'-'+name,m[name],x,3.32,0,sx,1,1,color,6);
  }
  for(const[name,color]of[['body','#254e6b'],['edge','#d9cf9d'],['cream','#c9d5b6'],['green','#579887']])b.mesh(vertical291.prefix+name,verticalMeshes291()[name],0,0,0,1,1,1,color,6);
 });return result;
};
Y.Huaixin253={id:ID,prefix,outline,meshes};
Y.Huaixin291={...vertical291,meshes:verticalMeshes291};
})(YY);
