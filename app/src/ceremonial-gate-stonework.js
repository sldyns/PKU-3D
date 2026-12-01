/* Exterior joinery at the West Gate and dressed piers at the East Gate.
 * The profiles are proportions from photographs, in the existing gate frames. */
(function(Y){
 'use strict';
 const G=Y.Geo,M=Y.M;
 function squareCourses(mesh,levels){
  const square=r=>[[-r,-r],[-r,r],[r,r],[r,-r]];
  for(let i=1;i<levels.length;i++){
   const [y,r]=levels[i-1],[h,s]=levels[i],bottom=square(r),top=square(s);
   for(let j=0;j<4;j++){
    const k=(j+1)%4,point=(p,v)=>[p[0],v,p[1]];
    mesh.quad(point(bottom[j],y),point(bottom[k],y),point(top[k],h),point(top[j],h));
   }
  }
 }

 // Keep the winding in agreement with the outward normal on mirrored faces.
 function surface(mesh,a,b,c,d,normal){
  for(const tri of [[a,b,c],[a,c,d]]){
   const area=M.dot(M.cross(M.sub(tri[1],tri[0]),M.sub(tri[2],tri[0])),normal);
   if(Math.abs(area)<1e-10)continue;
   if(area<0)tri.reverse();
   mesh.tri(...tri,undefined,[normal,normal,normal]);
  }
 }

 function addBar(mesh,x,y,z,w,h,d){
  const cube=G.box();
  for(let j=0;j<cube.v.length;j+=8){
   const v=cube.v;
   mesh.vertex([x+w*v[j],y+h*v[j+1],z+d*v[j+2]],v.slice(j+3,j+6),v.slice(j+6,j+8));
  }
 }

 const leafKey='east-iron-leaf',innerAxis=7.75,outerAxis=10.15;
 function fitLeaves(source,geometry){
  const gate=Y.CAMPUS.features.find(f=>f.properties.id==='node/2748949454');
  const data=new Float32Array(source),centreZ=gate.geometry.coordinates[1];
  if(data.length!==4*28)throw Error('Review the East Gate iron leaves');
  // Keep the four distinct opening angles and the crown height of the shared
  // leaf. The foot clears the level stone threshold by 65 mm in this fit.
  const sy=(4.0-.065)/(4.0-.18),width=(outerAxis-innerAxis)/(10.35-7.4);
  for(let i=0;i<data.length;i+=28){
   const x=centreZ-source[i+14],abs=Math.abs(x),inner=Math.abs(abs-7.4)<.002;
   if(source[i+21]!==764||(!inner&&Math.abs(abs-10.35)>.002))
    throw Error('Review the dressed East Gate jambs');
   data[i+14]-=Math.sign(x)*((inner?innerAxis:outerAxis)-abs);
   data[i]*=width;data[i+2]*=width;
   data[i+5]*=sy;data[i+13]+=.065-.18*sy;
  }
  return {geometry,data,count:4,spatial:Y.Visibility.prepare(data,geometry)};
 }

 function eastJambs(engine,frame,owner){
  // The photos show dark fixed end stiles and short square springing pieces
  // under the scroll arch. They meet the masonry behind the opened leaves.
  const surround=new G.Geometry(),pivots=new G.Geometry();
  addBar(surround,-.155,2.031,0,.245,4.042,.153);
  addBar(surround,-.157,.081,0,.259,.147,.167);
  addBar(surround,-.012,3.934,0,.345,.061,.164);
  addBar(surround,-.012,4.112,0,.345,.059,.164);
  for(const x of [-.151,.130])addBar(surround,x,4.022,0,.041,.142,.103);
  // The fixed stile reaches the shaft above each projecting foot. The visible
  // dark pivot meets the free edge of that stile along the leaf axis.
  const pin=G.cylinder(16,1);
  for(const y of [.45,1.85,3.25]){
   addBar(pivots,-.068,y+.11,-.056,.169,.095,.109);
   for(let j=0;j<pin.v.length;j+=8){
    const v=pin.v;
    pivots.vertex([.052*v[j],y+.22*v[j+1],.052*v[j+2]],v.slice(j+3,j+6),v.slice(j+6,j+8));
   }
  }
  for(const side of [-1,1])for(const axis of [innerAxis,outerAxis]){
   const inner=axis===innerAxis,orientation=side*(inner?1:-1);
   const m=M.multiply(frame,M.transform([side*axis,0,0],[1,1,1],orientation===1?0:Math.PI));
   engine.add('east-gate-arch-end-stile',surround,m,'#384341',[29,owner,0,0]);
   engine.add('east-gate-leaf-pivot',pivots,m,'#414b47',[29,owner,0,0]);
  }
 }

 // The 2025 front elevation registers the board inside the existing masonry
 // reveal. Its reference rectangle is independent of glyph placement.
 function eastPlaque(engine,frame,owner){
  const ink=Y.EastGatePlaque;
  if(!ink)return;
  const cx=6.4,top=4.70,base=1.06,w=.71,depth=.978,moulding=new G.Geometry();
  const border=(y0,y1,width,z)=>[[cx-width/2,y0,z],[cx+width/2,y0,z],[cx+width/2,y1,z],[cx-width/2,y1,z]];
  const rings=[border(base,top,w,.902),border(base,top,w,depth-.012),
   border(base+.011,top-.011,w-.022,depth)];
  for(let j=1;j<rings.length;j++)for(let i=0;i<4;i++){
   const next=(i+1)%4;moulding.quad(rings[j-1][i],rings[j-1][next],rings[j][next],rings[j][i]);
  }
  moulding.quad(...rings[2]);
  engine.add('east-gate-inscribed-tablet',moulding,frame,'#e6e7e1',[10,owner,0,0]);

  const paint=new G.Geometry(),[unitsX,unitsY]=ink.units;
  for(const glyph of ink.glyphs){
   const {points,triangles}=glyph;
   const point=id=>[cx+w*(points[id*2]/unitsX-.5),top-(top-base)*points[id*2+1]/unitsY,depth+.0018];
   for(let i=0;i<triangles.length;i+=3)
    paint.tri(point(triangles[i]),point(triangles[i+1]),point(triangles[i+2]));
  }
  engine.add('east-gate-vertical-calligraphy',paint,frame,'#57434a',[24,owner,0,0]);
 }
 function isFormerTablet(rows,i){
  return rows[i+21]===764&&rows[i+20]===10&&Math.abs(rows[i+5]-3.9)<.001&&
   Math.abs(Math.hypot(rows[i],rows[i+2])-.83)<.001&&Math.abs(Math.hypot(rows[i+8],rows[i+10])-.08)<.001;
 }
 function isFormerLetter(rows,i){
  return rows[i+21]===764&&rows[i+20]===8&&Math.abs(rows[i+5]-.97684)<.001&&
   Math.abs(Math.hypot(rows[i],rows[i+2])-3.90737)<.001;
 }

 function eastPiers(engine){
  const gate=Y.CAMPUS?.features.find(f=>f.properties.id==='node/2748949454');
  if(!gate)return;
  const [x,z]=gate.geometry.coordinates,brick=new G.Geometry(),stone=new G.Geometry();
  // The shallow niche sits between brick jambs. Leave its floor inset so that
  // the existing inscription can occupy the northern one.
  const d=1.016,inner=.444,outer=.914,lo=.97,hi=4.88,head=5.22;
  const face=(a,b,y,h,depth)=>brick.quad([a,y,depth],[b,y,depth],[b,h,depth],[a,h,depth]);
  for(const side of [-1,1]){
   const a=side*inner,b=side*outer;
   face(Math.min(a,b),Math.max(a,b),lo,hi,d);
   surface(brick,[a,lo,d],[a,hi,d],[a,hi,.906],[a,lo,.906],[-side,0,0]);
   surface(brick,[b,lo,d],[b,lo,.89],[b,hi,.89],[b,hi,d],[side,0,0]);
  }
  face(-inner,inner,lo,hi,.906);
  face(-outer,outer,hi,head,d);
  surface(brick,[-inner,hi,.906],[inner,hi,.906],[inner,hi,d],[-inner,hi,d],[0,-1,0]);

  // Two stepped brick shoulders stand back from the face of the main shaft.
  // The outside edge of each stone shoulder rises in a cove toward the pier.
  for(const side of [-1,1]){
   const x0=side*.89,x1=side*1.23,front=.69,back=-.69;
   const band=(mesh,x2,y,h)=>{
    surface(mesh,[x0,y,front],[x2,y,front],[x2,h,front],[x0,h,front],[0,0,1]);
    surface(mesh,[x0,h,back],[x2,h,back],[x2,y,back],[x0,y,back],[0,0,-1]);
    surface(mesh,[x2,y,back],[x2,h,back],[x2,h,front],[x2,y,front],[side,0,0]);
   };
   band(stone,side*1.27,.02,.54);
   band(brick,x1,.54,4.68);
   band(stone,side*1.25,4.68,4.79);
   const profile=[[1.25,4.79],[1.25,4.85],[1.20,4.9],[1.18,4.98],[1.08,5.03],
    [1.01,5.12],[.96,5.24],[.94,5.38],[.89,5.45]];
   for(let i=1;i<profile.length;i++){
    const [u,y]=profile[i-1],[v,h]=profile[i],a=u*side,b=v*side;
    surface(stone,[x0,y,front],[a,y,front],[b,h,front],[x0,h,front],[0,0,1]);
    surface(stone,[x0,h,back],[b,h,back],[a,y,back],[x0,y,back],[0,0,-1]);
    const slope=M.norm([side*(h-y),u-v,0]);
    surface(stone,[a,y,back],[b,h,back],[b,h,front],[a,y,front],slope);
   }
  }
  // Dress the existing square foot up to the brick inset, and continue the
  // pale entablature below the established everted cap.
  squareCourses(stone,[[.025,1.066],[.67,1.066],[.69,1.07],[.75,1.07],
   [.77,1.055],[.81,1.051],[.84,1.04],[.91,.997],[.95,.975],[.97,.968],[.97,.897]]);
  squareCourses(stone,[[5.215,.90],[5.215,1.025],[5.29,1.028],[5.68,1.028],
   [5.70,1.038],[5.73,1.038],[5.75,1.018],[5.91,1.018],[5.93,1.043]]);
  const base=M.transform([x,.12,z],[1,1,1],Math.PI/2);
  eastJambs(engine,base,gate.properties.pickId);
  eastPlaque(engine,base,gate.properties.pickId);
  for(const offset of [-6.4,6.4]){
   const m=M.multiply(base,M.transform([offset,0,0]));
   engine.add('east-gate-main-pier-brick',brick,m,'#8d8e86',[27,gate.properties.pickId,0,0]);
   engine.add('east-gate-main-pier-stone',stone,m,'#cbcabe',[10,gate.properties.pickId,0,0]);
  }
 }

 // Four blue-faced, gilt-edged door pins sit on the lintel above each opening.
 // The detail is anchored to the actual door-head instance, including its yaw.
 function westPins(engine,rows){
  if(!rows)return;
  const sides=24,wood=new G.Geometry(),gilt=new G.Geometry(),blue=new G.Geometry();
  const radius=.103;
  function point(cx,i,r,depth){
   const theta=i*2*Math.PI/sides,scale=r*(1+.065*Math.cos(6*theta));
   return [cx+scale*Math.cos(theta),scale*Math.sin(theta),depth];
  }
  for(const cx of [-.99,-.33,.33,.99]){
   for(let i=0;i<sides;i++){
    const j=(i+1)%sides;
    wood.quad(point(cx,i,radius,-.003),point(cx,j,radius,-.003),point(cx,j,radius,.095),point(cx,i,radius,.095));
    gilt.quad(point(cx,i,radius,.095),point(cx,j,radius,.095),point(cx,j,.089,.101),point(cx,i,.089,.101));
    blue.tri([cx,0,.101],point(cx,i,.089,.101),point(cx,j,.089,.101));
   }
  }
  for(let i=0;i<rows.length;i+=28){
   // Select the three documented red timber lintels in the unmodified box stream.
   if(rows[i+21]!==54||rows[i+20]!==20||Math.abs(rows[i+23]-1.1)>.0001||
    Math.abs(rows[i+5]-.83336)>.001||Math.abs(Math.hypot(rows[i],rows[i+2])-3.1972)>.002)continue;
   const point=M.apply(rows.slice(i,i+16),[0,-.225,.5,1]).slice(0,3);
   const yaw=Math.atan2(rows[i+8],rows[i+10]),m=M.transform(point,[1,1,1],yaw);
   for(const [key,mesh,color] of [['peg',wood,'#78332a'],['edge',gilt,'#d3aa63'],['face',blue,'#254468']]){
    engine.add('west-gate-door-pin-'+key,mesh,m,color,[20,54,0,0]);
   }
  }
 }
 // North-facing end of the small East Gate canopy. The 2024 reconstruction
 // film shows the arched dark infill, central mullion and level lower fascia.
 const smallGateClip='https://zwb.pku.edu.cn/images/content/2024-10/20241014142644216818.gif';
 const smallGate=Y.CAMPUS?.features.find(f=>f.properties.id==='node/10080038172');
 if(smallGate){
  const p=smallGate.properties;
  if(!p.references?.some(r=>r.url===smallGateClip))
   p.references=[{title:'小东门门廊改造实景 · 北京大学总务部 · 2024',url:smallGateClip},...(p.references||[])];
 }

 function smallEastFascia(engine){
  // This is the frame of north336-small-arch-shell in the base package.
  const frame=M.transform([255.248184,.12,-422.371246],[1,1,1],Math.atan2(1.69882752641945,6.4394481403424));
  const glazing=new G.Geometry(),metal=new G.Geometry(),front=-1.211,sill=2.536;
  const crown=x=>2.63+.34*Math.cos(x/1.15*Math.PI/2)-.020;
  for(let i=0;i<24;i++){
   const a=-1.15+2.30*i/24,b=-1.15+2.30*(i+1)/24;
   glazing.quad([b,sill,front],[a,sill,front],[a,crown(a),front],[b,crown(b),front]);
  }
  // The existing curved edge tube remains exposed above the panes.
  addBar(metal,0,sill-.004,-1.222,2.355,.091,.080);
  addBar(metal,0,(sill+crown(0))*.5,-1.229,.043,crown(0)-sill,.045);
  engine.add('small-east-canopy-end-pane',glazing,frame,'#49545b',[28,1336,0,0]);
  engine.add('small-east-canopy-end-fascia',metal,frame,'#394648',[29,1336,0,0]);
 }
 Y.CeremonialGateStonework={leafKey,fitLeaves,isFormerTablet,isFormerLetter,emit(engine,westGateBoxes){
  eastPiers(engine);westPins(engine,westGateBoxes);smallEastFascia(engine);
 }};
})(YY);
