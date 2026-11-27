/* Two photographed tile edges of Xiaojing Pavilion. Keep the original tile
   fields and close their exact boundary with a rising timber soffit. */
(function(Y){'use strict';
const roofs=[
 {width:8.25,height:1.65,level:4.23,ceiling:5.50},
 {width:6.55,height:2.04,level:5.69,ceiling:4.15}
];
const seals=new Map(roofs.map(r=>['pavilion390-eave-seal-'+Math.fround(r.height),r]));
function handles(key){return seals.has(key);}
function fitFrame(key,rows,i){
 if(key!=='box'||rows[i+21]!==390||rows[i+20]!==6||Math.abs(rows[i+5]-.25)>.00001)return false;
 const w=Math.hypot(rows[i],rows[i+2]),d=Math.hypot(rows[i+8],rows[i+10]);
 const r=roofs.find(r=>Math.abs(w-r.width)<.0001&&Math.abs(d-r.width)<.0001);
 if(!r)return false;
 for(const j of [0,2,8,10])rows[i+j]*=r.ceiling/r.width;
 return true;
}
// The source roof has twelve perimeter segments on its front and back and
// ten on its sides. Interpolate those actual tile vertices, including corners.
function rise(r,side,u){
 const n=side%2?10:12,p=Math.min(n,Math.max(0,(u+1)*n/2)),i=Math.min(n-1,Math.floor(p));
 const h=k=>.075*r.height*Math.pow(Math.abs(2*k/n-1),7);
 return h(i)+(h(i+1)-h(i))*(p-i);
}
function pt(side,radius,x,y){
 switch(side){
  case 0:return [x,y,radius];
  case 1:return [radius,y,-x];
  case 2:return [-x,y,-radius];
  default:return [-radius,y,x];
 }
}
function soffit(r){
 const g=new Y.Geo.Geometry(),inner=r.ceiling/2,outer=r.width/2-.060;
 // These vertices use the same nonuniform source transform as the old seal.
 // Work in metres before mapping back to the normalized original roof.
 const vertex=(side,u,rad,y)=>{const [x,h,z]=pt(side,rad,u*rad,y);return [x/r.width,h/r.height,z/r.width];};
 for(let side=0;side<4;side++){
  const n=side%2?10:12;
  for(let j=0;j<n;j++){
   const u=2*j/n-1,v=2*(j+1)/n-1;
   g.quad(vertex(side,u,inner,-.335),vertex(side,v,inner,-.335),
          vertex(side,v,outer,rise(r,side,v)-.138),vertex(side,u,outer,rise(r,side,u)-.138));
  }
 }
 return g;
}
function fit(key,rows){
 const r=seals.get(key);if(!r)return null;
 if(rows.length!==28||rows[21]!==390||Math.abs(rows[5]-r.height)>.0001)throw Error('Review the pavilion eave seal');
 const geometry=soffit(r);
 return {geometry,data:rows,count:1,spatial:Y.Visibility.prepare(rows,geometry)};
}
function emit(engine){
 const [cx,cz]=Y.Landscape42.hill,y=Y.Landscape42.elevation(cx,cz);
 const groups={fascia:new Y.Geo.Geometry(),tile:new Y.Geo.Geometry(),rafter:new Y.Geo.Geometry(),end:new Y.Geo.Geometry()};
 for(const r of roofs){
  const half=r.width/2,outer=half-.060,inner=r.ceiling/2;
  for(let side=0;side<4;side++){
   const n=side%2?10:12;
   const point=(rad,u,h)=>pt(side,rad,rad*u,r.level+rise(r,side,u)+h);
   for(let j=0;j<n;j++){
    const u=2*j/n-1,v=2*(j+1)/n-1;
    groups.fascia.quad(point(outer,u,-.138),point(outer,v,-.138),point(outer,v,-.053),point(outer,u,-.053));
    groups.tile.quad(point(outer,u,-.053),point(outer,v,-.053),point(half,v,-.053),point(half,u,-.053));
    groups.tile.quad(point(half,u,-.053),point(half,v,-.053),point(half,v,0),point(half,u,0));
   }
   // Below the grey scallops are square pale end-grain faces; the return
   // underneath is much darker. Counts and scantlings are photographic fits.
   const count=Math.round((r.width-.16)/.21),pitch=(r.width-.16)/count;
   for(let i=0;i<count;i++){
    const x=-half+.08+pitch*(i+.5),u=x/half;
    const bottom=(rad,across,drop)=>{
     const t=(rad-inner)/(outer-inner),underside=-.335+t*(rise(r,side,across/rad)+.197);
     return pt(side,rad,across,r.level+underside-drop);
    };
    const w=.028,back=Math.max(outer-.44,Math.abs(x)+w+.006),front=outer+.012;
    const bl=bottom(back,x-w,.051),br=bottom(back,x+w,.051),fl=bottom(front,x-w,.051),fr=bottom(front,x+w,.051);
    const tl=bottom(front,x-w,.002),tr=bottom(front,x+w,.002);
    const lt=bottom(back,x-w,.002),rt=bottom(back,x+w,.002);
    // Clip to the diagonal hip near the ends of each run.
    if(back<front){
     groups.rafter.quad(bl,br,fr,fl);groups.rafter.quad(bl,fl,tl,lt);groups.rafter.quad(fr,br,rt,tr);
     groups.end.quad(fl,fr,tr,tl);
    }
    // A round pan-tile end in shallow relief projects slightly from the
    // existing tile edge. The exposed back of its lower half is closed.
    const radius=.049,cy=r.level+rise(r,side,u)-.052;
    const behind=half,lip=half+.026;
    const centre=pt(side,lip,x,cy);
    for(let k=0;k<10;k++){
     const a=k*Math.PI/5,b=(k+1)*Math.PI/5;
     const rim=(rad,t)=>pt(side,rad,x+radius*Math.cos(t),cy+radius*Math.sin(t));
     const p=rim(lip,a),q=rim(lip,b),pb=rim(behind,a),qb=rim(behind,b);
     groups.tile.tri(centre,p,q);groups.tile.quad(pb,qb,q,p);
     // Only the segment hanging below the apron exposes its back.
     const cut=r.level+rise(r,side,u)-.053;
     if(pb[1]<cut&&qb[1]<cut){
      const cutP=[pb[0],cut,pb[2]],cutQ=[qb[0],cut,qb[2]];
      groups.tile.quad(cutP,cutQ,qb,pb);
     }else if((pb[1]<cut)!==(qb[1]<cut)){
      const t=(cut-pb[1])/(qb[1]-pb[1]),cross=pb.map((value,j)=>value+t*(qb[j]-value));
      if(pb[1]<cut)groups.tile.tri([pb[0],cut,pb[2]],cross,pb);
      else groups.tile.tri(cross,[qb[0],cut,qb[2]],qb);
     }
    }
   }
  }
 }
 const m=Y.M.transform([cx,y,cz],[1,1,1],.02);
 const finishes={fascia:['#894a3d',6],tile:['#686b62',2],rafter:['#4f5748',6],end:['#b5a77c',6]};
 for(const [key,mesh] of Object.entries(groups)){
  const [color,material]=finishes[key];engine.add('pavilion390-eaves-'+key,mesh,m,color,[material,390,0,2]);
 }
}
Y.PavilionEaves={handles,fit,fitFrame,emit};
})(YY);
