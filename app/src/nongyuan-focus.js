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
function lowerGlass(){
 const g=new G.Geometry();
 for(const f of faces){
  panel(g,f,0,.66);
  const a=f.point(0,0),b=f.point(f.length,0);
  frontQuad(g,[a[0],.37,a[2]],[b[0],.37,b[2]],b,a,f.normal);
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
function handles(key){return key===prism||key===columns||key===rods;}
function fingerprint(a){
 const f=a instanceof Float32Array?a:new Float32Array(a),words=new Uint32Array(f.buffer,f.byteOffset,f.length);
 let h=2166136261;for(const w of words)h=Math.imul(h^w,16777619);return h>>>0;
}
function fit(key,source,spatial,geometry){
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
 const indices=[],owner=[],removed=[];
 for(let i=0;i<source.length;i+=28){
  if(source[i+21]!==133)continue;
  const row=source.subarray(i,i+28);owner.push(...row);
  if(row[20]===29&&Math.round(row[16]*255)===119&&Math.round(row[17]*255)===121&&Math.round(row[18]*255)===110){
   indices.push(i/28);removed.push(...row);
  }
 }
 if(!indices.length&&fingerprint(owner)===RODS_AFTER)return null;
 if(fingerprint(owner)!==3606928405||indices.length!==17||fingerprint(removed)!==2292452662)throw Error('Unrecognized Nongyuan glass bars');
 const rejected=new Set(indices),count=source.length/28-indices.length;
 const data=new Float32Array(count*28),bounds=new Float32Array(count*5);
 for(let i=0,j=0;i<source.length/28;i++)if(!rejected.has(i)){
  data.set(source.subarray(i*28,i*28+28),j*28);bounds.set(spatial.subarray(i*5,i*5+5),j*5);j++;
 }
 return {data,geometry,spatial:bounds,count};
}
const COLUMN_AFTER=2559702540,RODS_AFTER=1052318590;
Y.NongyuanFocus={emit,handles,fit};
})(YY);
