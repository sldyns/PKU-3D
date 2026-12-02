/* Nongyuan cafe corner. BRDR's elevated corner photograph and PKU's 2025
 * reopening views show a pair of inclined glass walls meeting at a hip. The
 * public stair is beside the long face. Dimensions are fitted to the existing
 * plinth, gallery and canopy. The two slopes do not extend into the forecourt. */
(function(Y){
'use strict';
const G=Y.Geo,M=Y.M,rotation=.0467;
const corner={left:4.7,right:22.8,front:-49.5,back:-42.57,low:.55,rise:5.1};
const faces=[
 {length:18.1,retreat:2.45,bays:11,normal:[0,2.65,-5.1],
  point:(u,t)=>[corner.left+u,corner.low+corner.rise*t,corner.front+2.65*t]},
 {length:6.93,retreat:2.65,bays:6,normal:[5.1,2.45,0],
  point:(u,t)=>[corner.right-2.45*t,corner.low+corner.rise*t,corner.back-u]}
];
const end=(face,t)=>face.length-face.retreat*t;
function frontQuad(g,a,b,c,d,normal){
 const n=M.cross(M.sub(b,a),M.sub(c,a));
 if(M.dot(n,normal)<0)g.quad(d,c,b,a);else g.quad(a,b,c,d);
}
function panel(g,face,t0,t1){
 const p=face.point;
 frontQuad(g,p(0,t0),p(end(face,t0),t0),p(end(face,t1),t1),p(0,t1),face.normal);
}
// Rectangular extruded metal caps sit above the glass and cast their own
// shadows. Their directions follow each plane, including the corner hip.
function cap(g,a,b,normal,width,height,base=0){
 const n=M.norm(normal),across=M.mul(M.norm(M.cross(M.sub(b,a),n)),width/2);
 const offset=(p,dir,h)=>M.add(M.add(p,M.mul(across,dir)),M.mul(n,h));
 const A=offset(a,-1,base),B=offset(b,-1,base),C=offset(b,1,base),D=offset(a,1,base);
 const A1=offset(a,-1,base+height),B1=offset(b,-1,base+height),C1=offset(b,1,base+height),D1=offset(a,1,base+height);
 frontQuad(g,A1,B1,C1,D1,n);
 frontQuad(g,A,B,B1,A1,M.mul(across,-1));frontQuad(g,D,D1,C1,C,across);
 frontQuad(g,A,A1,D1,D,M.sub(a,b));frontQuad(g,B,C,C1,B1,M.sub(b,a));
}
const escalator=Object.freeze({rotation,z:-44.15,width:1.14,lowerX:-8.45,riseStartX:-7,riseEndX:1.3,
 upperX:3.3,low:.825,high:5.38,boardingX:-8.05,exitX:2.6,steps:26,horizontalSpeed:.45});
const oldTreads='v37-nong37-north-stair-tread',oldCheek='nong37-north-stair-solid-cheek--1',oldPosts='v37-nong37-north-stair-rail-post';
const flights=new Map([[oldTreads,[1331000799,'treads','#687078',9]],[oldCheek,[3133425907,'skirt','#9ca8a9',29]],
 [oldPosts,[4170501338,'glass','#96b3b3',44]]]);
function origin(){return Y.CAMPUS.features.find(f=>f.properties.pickId===133).properties.centre;}
function frame(){const [x,z]=origin();return M.transform([x,0,z],[1,1,1],rotation);}
function approach(portrait=false){
 const [cx,cz]=origin(),x=portrait?-13.75:-13.15,z=escalator.z;
 return {p:[cx+x*Math.cos(rotation)+z*Math.sin(rotation),cz-x*Math.sin(rotation)+z*Math.cos(rotation)],
  yaw:Math.PI/2-rotation,pitch:portrait?.075:.085};
}
// Extruded sheet on a vertical plane. A second outward-facing side lets the
// clear balustrades be seen both from the steps and from the north forecourt.
function sidePanel(g,profile,z,thickness){
 const area=profile.reduce((v,[x,y],i)=>{const [xx,yy]=profile[(i+1)%profile.length];return v+x*yy-xx*y;},0);
 const pts=area>0?profile:profile.slice().reverse();
 const a=pts.map(([x,y])=>[x,y,z-thickness/2]),b=pts.map(([x,y])=>[x,y,z+thickness/2]);
 // Sections are convex. The two caps keep their face normals at the panel ends.
 for(let i=1;i<a.length-1;i++){g.tri(a[0],a[i+1],a[i]);g.tri(b[0],b[i],b[i+1]);}
 for(let i=0;i<a.length;i++){const j=(i+1)%a.length;g.quad(a[i],a[j],b[j],b[i]);}
}
function escalatorMeshes(){
 const e=escalator,z=e.z,skirt=new G.Geometry(),glass=new G.Geometry(),rubber=new G.Geometry(),landing=new G.Geometry();
 const treadHalf=e.width/2,railOffset=treadHalf+.18;
 function railBand(g,points,d,w){
  for(let i=1;i<points.length;i++){
   const [x0,y0]=points[i-1],[x1,y1]=points[i],dx=x1-x0,dy=y1-y0,len=Math.hypot(dx,dy);
   if(!len)continue;
   const nx=-dy/len*w/2,ny=dx/len*w/2;
   sidePanel(g,[[x0+nx,y0+ny],[x1+nx,y1+ny],[x1-nx,y1-ny],[x0-nx,y0-ny]],d,.084);
  }
 }
 // Both exterior angles resolve black return noses at the entrance, inclined
 // stainless sides, and glazing above the skirt. Panel spacing is photo-fitted.
 const segments=[[e.boardingX-.1,e.low,e.riseStartX,e.low],[e.riseStartX,e.low,e.riseEndX,e.high],[e.riseEndX,e.high,e.exitX-.72,e.high]];
 for(const sign of [-1,1]){
  const d=z+sign*railOffset;
  for(const [a,h,b,k] of segments){
   const depth=.60;
   sidePanel(skirt,[[a,h-depth],[b,k-depth],[b,k+.15],[a,h+.15]],z+sign*(treadHalf+.10),.19);
   const n=Math.ceil((b-a)/1.3);
   for(let i=0;i<n;i++){
    const t=(i+.008)/n,u=(i+.992)/n;
    const point=(s,y)=>[a+(b-a)*s,h+(k-h)*s+y];
    sidePanel(glass,[point(t,.12),point(u,.12),point(u,.86),point(t,.86)],d,.032);
   }
   railBand(rubber,[[a,h+.886],[b,k+.886]],d,.080);
  }
  // Sweep the black handbelt around the rounded cabinet nose on each level.
  for(const [cx,base,side] of [[e.boardingX-.1,e.low,-1],[e.exitX-.72,e.high,1]]){
   const pts=[],r=.34,cy=base+.886-r;
   for(let j=0;j<=10;j++){const a=j*Math.PI/10;pts.push([cx+side*r*Math.sin(a),cy+r*Math.cos(a)]);}
   railBand(rubber,pts,d,.080);
   sidePanel(glass,pts,d,.032);
   sidePanel(skirt,[[cx-.10,base+.045],[cx+.10,base+.045],[cx+.10,base+.236],[cx-.10,base+.236]],d,.13);
  }
 }
 // The outside gallery returns behind the upper comb. The rendered slab and
 // its up-facing triangles are also the visitor's turning space.
 function deck(a,b,n,s,y,h){
  const A=[a,y,n],B=[b,y,n],C=[b,y,s],D=[a,y,s],dn=p=>[p[0],p[1]-h,p[2]];
  landing.quad(D,C,B,A);landing.quad(dn(A),dn(B),dn(C),dn(D));
  for(const [u,v] of [[A,B],[B,C],[C,D],[D,A]])landing.quad(u,v,dn(v),dn(u));
 }
 // End plates span the metal skirts without putting a coplanar face below the belt.
 deck(e.lowerX,e.boardingX,z-.83,z+.83,e.low+.009,.06);
 deck(e.exitX-.016,3.86,z-.86,z+.86,e.high-.002,.19);
 // The existing balcony is cut at x=1.32 and 3.88. Its rear landing
 // ends at z=-40.17. Meet all three edges so feet crossing the notch
 // stay supported even when a short walking step lands beside the joint.
 deck(1.32,3.88,z+.854,-40.17,e.high,.19);
 deck(1.34,e.exitX,z-.86,z-treadHalf-.20,e.high,.19);
 deck(e.exitX-.31,e.exitX,z+treadHalf,z+.86,e.high,.19);
 // Protect the outside edge and return, leaving the opening onto the old gallery.
 const guard=new G.Geometry();
 function galleryRail(a,b){
  const dx=b[0]-a[0],dz=b[1]-a[1],n=Math.ceil(Math.hypot(dx,dz)/1.15);
  for(const dy of [.53,.99])cap(guard,[a[0],e.high+dy,a[1]],[b[0],e.high+dy,b[1]],[0,1,0],.048,.038);
  for(let i=0;i<=n;i++){
   const x=a[0]+dx*i/n,zz=a[1]+dz*i/n;
   cap(guard,[x,e.high,zz],[x,e.high+1.01,zz],[1,0,0],.048,.045);
  }
 }
 galleryRail([1.35,z-.84],[3.82,z-.84]);galleryRail([3.82,z-.84],[3.82,-42.53]);
 galleryRail([1.37,z+.88],[1.37,-42.55]);
 // Narrow slots in the fixed metal comb plates stay level across the belt.
 const combs=new G.Geometry();
 for(const [x,run,y] of [[e.boardingX,-.23,e.low+.013],[e.exitX,.26,e.high+.003]]){
  for(let i=-63;i<=62;i++){
   const zz=z+(i+.5)*.009,tip=x-Math.sign(run)*.018,half=.0018;
   frontQuad(combs,[tip,y,zz-half],[x+run,y,zz-half],[x+run,y,zz+half],[tip,y,zz+half],[0,1,0]);
  }
 }
 return {skirt,glass,rubber,landing,guard,combs};
}
let liftMeshes;
function lift(){return liftMeshes||(liftMeshes=escalatorMeshes());}
function replaceFlight(key,source,geometry){
 const [hash,part,tone,material]=flights.get(key),data=source.slice(0,28);
 data.set(frame(),0);data.set(M.color(tone),16);data[20]=material;
 if(source.length===28&&fingerprint(source)===fingerprint(data))return null;
 if(fingerprint(source)!==hash)throw Error('Unrecognized Nongyuan north flight '+key);
 const g=part==='treads'?Y.NongyuanTreads.geometry(escalator):lift()[part];
 return {data,geometry:g,spatial:Y.Visibility.prepare(data,g),count:1};
}

function lowerGlass(){
 const g=new G.Geometry();
 for(const f of faces){
  panel(g,f,0,.66);
  const a=f.point(0,0),b=f.point(f.length,0);
  frontQuad(g,[a[0],.37,a[2]],[b[0],.37,b[2]],b,a,f.normal);
 }
 return g;
}
// The 2025 reopening photograph resolves 北门 on the opaque balcony nose
// above the north doors. The smaller line beneath the name is indistinct.
function northDoorLetters(){
 const strokes=[
  [[3.2,.5],[4.2,.5],[4.2,9.4],[3.2,9.4],[3.2,7.7],[.7,8.9],[.2,8.0],[3.2,6.6],[3.2,4.0],[.4,4.0],[.4,3.1],[3.2,3.1]],
  [[5.6,.5],[6.6,.5],[6.6,4.0],[9.0,2.1],[9.7,2.9],[6.6,5.2],[6.6,8.2],[6.8,8.5],[8.6,8.5],[8.8,8.2],[9.0,6.8],[9.9,7.2],[9.6,8.9],[9.1,9.4],[6.5,9.4],[5.8,9.0],[5.6,8.4]],
  [[14.5,.6],[15.2,.2],[16.5,1.8],[15.7,2.4]],
  [[14.1,2.6],[15.1,2.6],[15.1,9.7],[14.1,9.7]],
  [[16.8,.9],[22.6,.9],[22.6,8.7],[22.3,9.4],[21.7,9.7],[20.1,9.7],[19.8,8.7],[21.3,8.7],[21.6,8.5],[21.6,1.9],[16.8,1.9]]
 ];
 const g=new G.Geometry();
 for(const stroke of strokes){
  const v=G.polygon(stroke).v;
  for(let i=0;i<v.length;i+=24){
   const p=j=>[-14.25-(v[j]-11.4)*.024,5.63-(v[j+2]-5)*.024,-42.575];
   g.tri(p(i),p(i+8),p(i+16));
  }
 }
 return g;
}
function emit(engine,cube=G.box()){
 const center=Y.CAMPUS.features.find(f=>f.properties.pickId===133).properties.centre;
 const root=M.transform([center[0],0,center[1]],[1,1,1],rotation);
 function draw(key,geometry,color,material,local){
  engine.add('nongyuan133-focus-'+key,geometry,local?M.multiply(root,local):root,color,[material,133,0,0]);
 }
 function box(key,x,y,z,w,h,d,color,material){
  draw(key,cube,color,material,M.transform([x,y,z],[w,h,d],0));
 }
 // In the August welcome photo the brickwork continues down over the slab
 // edge. Finish the existing solid bay, ending at the tower and stair notch.
 // The August frontal photo resolves 22 courses of 3.1:1 stretchers.
 // Metric brick UVs put the beginning of the first course at the west foot.
 const fascia=new G.Geometry(),lo=[-16.45,5.12,-42.560],hi=[-16.45,6.10,-42.560];
 const eastLo=[1.32,5.12,-42.560],eastHi=[1.32,6.10,-42.560],w=129*.24,h=22*.060;
 fascia.tri(lo,hi,eastHi,[[0,0],[0,h],[w,h]]);
 fascia.tri(lo,eastHi,eastLo,[[0,0],[w,h],[w,0]]);
 draw('north-door-fascia',fascia,'#b8ac9d',31);
 // The square downlight is fixed beneath the slab directly above the doors.
 box('north-door-light',-14.25,5.055,-42.11,.17,.13,.19,'#454747',29);
 const lettering=northDoorLetters();
 frontQuad(lettering,[-14.31,4.988,-42.17],[-14.19,4.988,-42.17],
  [-14.19,4.988,-42.05],[-14.31,4.988,-42.05],[0,-1,0]);
 draw('north-door-lettering-and-lens',lettering,'#e4e0d6',24);
 const liftGeometry=lift();
 draw('escalator-combs',liftGeometry.combs,'#57616a',29);
 draw('escalator-handrails',liftGeometry.rubber,'#283033',29);
 draw('escalator-landings',liftGeometry.landing,'#a4abac',29);
 draw('escalator-landing-rail',liftGeometry.guard,'#a6b0ac',29);
 const caps=new G.Geometry(),gaskets=new G.Geometry();
 for(const [index,f] of faces.entries()){
  const clear=new G.Geometry();panel(clear,f,.66,1);
  // Separate planes let the existing clear-glass pass sort the two faces.
  draw('upper-glass-'+index,clear,'#779393',44);
  for(let i=0;i<f.bays;i++){
   const u=i*f.length/f.bays,t=Math.min(1,(f.length-u)/f.retreat);
   const a=f.point(u,0),b=f.point(u,t);
   cap(gaskets,a,b,f.normal,.125,.025);
   cap(caps,a,b,f.normal,.080,.052,.025);
  }
  for(const [t,width,height] of [[0,.145,.050],[.45,.042,.025],[.66,.10,.055],[1,.20,.095]]){
   cap(caps,f.point(0,t),f.point(end(f,t),t),f.normal,width,height);
  }
 }
 const face=faces[0],normal=M.add(M.norm(faces[0].normal),M.norm(faces[1].normal));
 cap(caps,face.point(end(face,0),0),face.point(end(face,1),1),normal,.18,.085);
 draw('pressure-caps',caps,'#485864',29);
 draw('glazing-gaskets',gaskets,'#293a43',29);
 // The stair-facing cheek and rear return enclose the fitted two-pitch cafe.
 const returns=new G.Geometry(),f=faces[0],e=faces[1];
 for(const [surface,back,normal] of [[f,[corner.left,5.65,corner.back],[-1,0,0]],[e,[corner.left,5.65,corner.back],[0,0,1]]]){
  const a=surface.point(0,0),b=surface.point(0,1),foot=[back[0],.37,back[2]];
  frontQuad(returns,[a[0],.37,a[2]],b,back,foot,normal);
 }
 draw('cafe-returns',returns,'#a89d90',24);
 // The rail is visible just above the existing solid gallery apron. Keep
 // its open stair notch. The native upper handrail stays in place.
 const rail=new G.Geometry();
 for(const [lo,hi] of [[-16.45,1.32],[3.88,4.65]]){
  cap(rail,[lo,6.235,-42.49],[hi,6.235,-42.49],[0,0,-1],.040,.045);
  const sections=Math.ceil((hi-lo)/1.22);
  for(let i=0;i<=sections;i++){
   const x=lo+(hi-lo)*i/sections;
   cap(rail,[x,6.10,-42.49],[x,6.4,-42.49],[0,0,-1],.040,.046);
  }
 }
 draw('gallery-rails',rail,'#a4b0af',29);
 // The design-office overview resolves the strip of clerestory windows in
 // the recessed roof wall above the canopy, bounded by a taller brick end.
 const x0=-13.8,x1=19.6,z=-39.17;
 box('clerestory-masonry',(x0+x1)/2,12.46,z+.26,x1-x0,2.16,.52,'#aaa394',24);
 const panes=new G.Geometry(),sash=new G.Geometry();
 const y0=11.66,y1=12.33,groups=5,bay=(x1-x0-1.0)/groups;
 for(let group=0;group<groups;group++){
  const lo=x0+.5+group*bay+.11,hi=lo+bay-.22;
  frontQuad(panes,[lo,y0,z-.025],[hi,y0,z-.025],[hi,y1,z-.025],[lo,y1,z-.025],[0,0,-1]);
  for(const y of[y0,y1])cap(sash,[lo,y,z-.035],[hi,y,z-.035],[0,0,-1],.060,.045);
  for(let i=0;i<=4;i++){
   const x=lo+(hi-lo)*i/4;cap(sash,[x,y0,z-.035],[x,y1,z-.035],[0,0,-1],.060,.045);
  }
 }
 draw('clerestory-glass',panes,'#596f77',28);draw('clerestory-sash',sash,'#68706c',29);
 // This full-height end wall screens the short return from the adjacent
 // gallery. Its inner edge clears the native 22.75 m balcony edge, and
 // the side glazing terminates just before that balcony begins.
 box('east-end-wall',23.19,7.14,-40.69,.78,14.0,3.76,'#aaa394',24);
}
const prism='nong37-enclosed-glass',columns='nong37-grounded-column',rods='cyl8_1';
function handles(key){return flights.has(key)||key===prism||key===columns||key===rods;}
function fingerprint(a){
 const f=a instanceof Float32Array?a:new Float32Array(a),words=new Uint32Array(f.buffer,f.byteOffset,f.length);
 let h=2166136261;for(const w of words)h=Math.imul(h^w,16777619);return h>>>0;
}
function fit(key,source,spatial,geometry){
 if(flights.has(key))return replaceFlight(key,source,geometry);
 if(key===prism){
  const h=fingerprint(geometry.v);
  if((h===3027289591||h===439017773)&&fingerprint(source)===3013486091)return null;
  if((h!==3252818773&&h!==662206265)||fingerprint(source)!==1630931018)throw Error('Unrecognized Nongyuan glass prism');
  const g=lowerGlass(),data=source.slice();data.set(M.color('#9eb3b8'),16);
  return {data,geometry:g,spatial:Y.Visibility.prepare(data,g),count:1};
 }
 if(key===columns){
  const before=fingerprint(source);
  if(before!==3346371896){
   if(before===COLUMN_AFTER)return null;
   throw Error('Unrecognized Nongyuan canopy columns');
  }
  const data=source.slice(),center=Y.CAMPUS.features.find(f=>f.properties.pickId===133).properties.centre;
  // The two supports run through the inside of the new upper panes. At the
  // former back-wall position the projecting corner of the canopy was empty.
  for(const [row,x] of [[4,11],[5,20.0]]){
   const z=-46.48;
   data[row*28+12]=center[0]+x*Math.cos(rotation)+z*Math.sin(rotation);
   data[row*28+14]=center[1]-x*Math.sin(rotation)+z*Math.cos(rotation);
  }
  return {data,geometry,spatial:Y.Visibility.prepare(data,geometry),count:6};
 }
 if(key!==rods)return null;
 const indices=[],owner=[],removed=[],stairRails=[];
 for(let i=0;i<source.length;i+=28){
  if(source[i+21]!==133)continue;
  const row=source.subarray(i,i+28);owner.push(...row);
  if(row[20]===29&&Math.round(row[16]*255)===182&&Math.round(row[17]*255)===191&&Math.round(row[18]*255)===183){
   indices.push(i/28);stairRails.push(...row);
  }else if(row[20]===29&&Math.round(row[16]*255)===119&&Math.round(row[17]*255)===121&&Math.round(row[18]*255)===110){
   indices.push(i/28);removed.push(...row);
  }
 }
 const before=fingerprint(owner);
 // The roof-volume fit also repositions the 252 original sheet ribs.
 if(!indices.length&&(before===1997219550||before===1520153544))return null;
 const priorGlass=before===RODS_AFTER&&removed.length===0;
 if((!priorGlass&&(before!==3606928405||removed.length!==17*28||fingerprint(removed)!==2292452662))||
    stairRails.length!==2*28||fingerprint(stairRails)!==4097921869)throw Error('Unrecognized Nongyuan glass or stair rails');
 const rejected=new Set(indices),count=source.length/28-indices.length;
 const data=new Float32Array(count*28),bounds=new Float32Array(count*5);
 for(let i=0,j=0;i<source.length/28;i++)if(!rejected.has(i)){
  data.set(source.subarray(i*28,i*28+28),j*28);bounds.set(spatial.subarray(i*5,i*5+5),j*5);j++;
 }
 return {data,geometry,spatial:bounds,count};
}
const COLUMN_AFTER=2559702540,RODS_AFTER=1052318590;
Y.NongyuanFocus={emit,handles,fit,approach,escalator};
})(YY);
