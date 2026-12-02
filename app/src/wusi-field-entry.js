/* Five-Four track, northwest approach from Nongyuan. OSM gate nodes
 * 10765492924 and 10765492928 fix the two thresholds; way 1157605796
 * fixes the west wall and its return. PKU's 2023 autumn meet photograph
 * shows a pale plinth with dark framed screens beside the north courts.
 * The September 2013 west street views show the open wicket beside a four-
 * division barred gate and rounded diamond panels. Dimensions are fitted. */
(function (Y) {
 'use strict';
 const prefix = 'wusi-field-entry-';
 const materials = new Map([
  ['plinth', ['#c4c2b6', 24]], ['frame', ['#46594f', 29]],
  ['mesh', ['#54695b', 29]], ['gate', ['#52665b', 29]],
  ['tennis-end', ['#49675c', 29]], ['service-gate', ['#424e46', 29]],
  ['asphalt', ['#9a9f96', 15]], ['threshold', ['#b8917e', 30]], ['apron', ['#7c9d8b', 11]], ['service-paving',['#97958d',55]]
 ]);
 const southEnd = [211.716, 567.875], turn = [214.38, 564.966], trackNose = [214.22,561.384];
 const corner = [214.244, 542.936], returnEnd = [224.17, 542.302];
 // Meet the existing end post of the tall north basketball enclosure.
 const courtEnd = [228.46523529411766, 536.5491176470588];
 // The separate east wall (OSM way 1157605797) continues beyond the
 // tennis corner. Carry its measured final vector from the adjusted court
 // post; the 2026 aerial places the last few metres in building shadow.
 const tennisPost = [329.590 - 2.8, 698.263 + 2.8 * .05325];
 const tennisEnd = [tennisPost[0] + (325.90 - 324.94) / (703.89 - 683.79) *
  (703.89 - tennisPost[1]), 703.89];
 const gates = [
  {centre: [223.963, 537.984], along: [.051, .9987], half: 1.08},
  {centre: [214.970, 558.470], along: [.0467, .9989], half: 1.19}
 ];
 function offset(p, direction, distance) {
  return [p[0] + direction[0] * distance, p[1] + direction[1] * distance];
 }
 for (const gate of gates) {
  gate.north = offset(gate.centre, gate.along, -gate.half);
  gate.south = offset(gate.centre, gate.along, gate.half);
 }
 const [main, side] = gates;
 // In the two east-looking 2013 panoramas the long fence ends beside
 // the brick corridor. The inner green uprights beside its end do not
 // resolve a second pair of hinged leaves across the approach.
 const trackWest = [230.3, 538.018 + (230.3 - 321.93) * (535.375 - 538.018) / (363.795 - 321.93)];
 const frontageLength=Math.hypot(trackWest[0]-returnEnd[0],trackWest[1]-returnEnd[1]);
 const trackCheek=returnEnd.map((v,k)=>v+3.46*(trackWest[k]-v)/frontageLength);
 const northCheek = [223.78, 534.44], serviceWest = [218.66, 542.654];
 // In the east-looking street view, mesh first flanks the open wicket.
 // The wider barred leaves face the asphalt on the adjoining return.
 const service = [returnEnd, serviceWest];
 const screens = [
  [courtEnd, northCheek], [northCheek, main.north], [main.south, returnEnd], [serviceWest, corner],
  [corner, side.north], [side.south, trackNose], [trackNose, turn], [turn, southEnd],
  [trackCheek,trackWest]
 ];
 // Leaves fold into the grounds. Both mapped footways remain continuous.
 const leaves = gates.flatMap(gate => [gate.north, gate.south].map(p =>
  [p, offset(p, [gate.along[1], -gate.along[0]], gate.half - .09)]));
 function align(runs) {
  if (!runs || runs.some(r => r.source === prefix + 'enclosure')) return runs;
  const add = (pairs, wall) => pairs.map(([a, c]) => ({
   a, c, source: prefix + (wall ? 'enclosure' : 'open-leaf'), pickId: 248,
   campus: false, mesh: true, height: wall ? 2.56 : 1.89,
   ...(wall ? {style: 'masonry'} : {})
  }));
  return runs.concat(add(screens, true), add(leaves, false), [{
   a: service[0], c: service[1], source: prefix + 'closed-leaf', pickId: 248,
   campus: false, mesh: false, height: 2.17
  }, {
   a: tennisPost, c: tennisEnd, source: prefix + 'tennis-end', pickId: 287,
   campus: false, mesh: true, height: 3.8
  }]);
 }
 const sideInnerNorth = offset(side.north, [.9989,-.0467], 2.53);
 const sideInnerSouth = offset(side.south, [.9989,-.0467], 2.53);
 const asphalt = [
  [[211.95,536.49],[223.84,535.76],main.north,main.south,returnEnd,corner,[212.28,543.04]],
  [[212.06,555.03],[214.76,554.99],side.north,side.south,[212.18,559.78]]
 ];
 const threshold = [[main.north,[228.848,537.807],[228.848,543.627],returnEnd,main.south],
  [side.north,sideInnerNorth,sideInnerSouth,side.south]];
 // The orthophoto shows a single green apron from the west wall to the
 // outside edge of the red lanes. Its northern tip meets the court apron.
 const curve = [[266.041,542.248],[262.156,542.537],[258.406,542.925],[255.101,543.492],
  [251.924,544.28],[248.875,545.435],[245.485,546.689],[242.274,548.322],[239.225,550.065],
  [236.406,551.841],[234.126,553.651],[231.948,555.617],[229.796,558.115],[228.088,560.613],
  [224.979,560.791],[216.678,561.246],[214.509,561.368]];
 // The service court north of the stand meets the south edge of road 206.
 // September 2013 views show square paving here. The January 2026 image
 // retains the paved court, distinct from the green track surround.
 const standWest=[182.329,572.683],standFront=[208.775616,571.353747];
 const standMiddle=[210.773094,571.253351],standTrack=[215.035390,571.039120];
 const streetSouth=x=>559.380+(x-171.418)*(557.3332-559.380)/(214.0564-171.418);
 const serviceCourt=[[182,streetSouth(182)],[212.12,streetSouth(212.12)],[212.18,559.78],
  side.south,trackNose,turn,southEnd,standFront,standWest];
 const serviceKey=prefix+'service-paving';
 const courtSW=[228.848,543.627], courtNW=[228.848,537.807];
 const apronTip=[266.041,543.627+(535.375-543.627)*(266.041-228.848)/(363.795-228.848)];
 // The resurfaced strip joins the long south edge of the basketball courts
 // to the track surround and, farther east, the three small football pitches.
 // Keep the west gate apron and the two distinct pitch datums at their edges.
 function courtApron(height,objectHeight){
  const g=new Y.Geo.Geometry(), east=363.795, footballWest=321.930;
  function edge(x){
   const u=(x-courtNW[0])/(east-courtNW[0]);
   const north=courtNW[1]+(530.290-courtNW[1])*u;
   let south=courtSW[1]+(535.375-courtSW[1])*u;
   const pitchWeight=Math.max(0,Math.min(1,(x-(footballWest-4))/4));
   // Meet the actual mapped football edge, including its northwest corner.
   south+=(538.018+(x-footballWest)*(535.375-538.018)/(east-footballWest)-south)*pitchWeight;
   const westWeight=Math.max(0,Math.min(1,(apronTip[0]+3-x)/3));
   const surround=height(x,south)+.02+.17*westWeight;
   const southY=surround+(objectHeight(288,x,south)+.20-surround)*pitchWeight;
   return [[x,objectHeight(289,x,north)+.20,north],[x,southY,south]];
  }
  const breaks=[courtNW[0],apronTip[0],apronTip[0]+3,footballWest-4,footballWest,east];
  let previous=edge(breaks[0]);
  for(let j=1;j<breaks.length;j++){
   const start=breaks[j-1],span=breaks[j]-start,n=Math.ceil(span/2);
   for(let i=1;i<=n;i++){
    const next=edge(start+span*i/n);
    g.quad(previous[0],previous[1],next[1],next[0]);
    previous=next;
   }
  }
  return {v:Float32Array.from(g.v),detailWidth:0};
 }
 const apron = [[corner,returnEnd,courtSW,apronTip,
  ...curve,trackNose,side.south,sideInnerSouth,sideInnerNorth,side.north],
  [trackNose,curve.at(-1),standTrack,standMiddle,standFront,southEnd,turn]];
 const caps = ring => Y.Footprints.capTriangles([[...ring, ring[0]]]);
 // The threshold rises 7 cm from the return to the court corner. Its east
 // end continues along the north court. Resolve the two-metre transition
 // to the level apron with shared planar faces on the local terrain.
 const westWeight=p=>(p[0]-returnEnd[0])/(courtSW[0]-returnEnd[0]);
 const northWeight=p=>{
  const edge=courtSW[1]+(p[0]-courtSW[0])*(apronTip[1]-courtSW[1])/(apronTip[0]-courtSW[0]);
  return 1-(p[1]-edge)/2;
 };
 function apronFaces(ring){
  let faces=caps(ring);
  // The lesser of the two linear weights, clamped to [0,1], is affine on
  // every resulting polygon, including either side of the court corner.
  for(const cut of [westWeight,p=>westWeight(p)-1,northWeight,p=>northWeight(p)-1,p=>westWeight(p)-northWeight(p)]){
   const next=[];
   for(const poly of faces){
    const values=poly.map(cut);
    if(Math.min(...values)>=-1e-9||Math.max(...values)<=1e-9){next.push(poly);continue;}
    const left=[],right=[];
    for(let i=0;i<poly.length;i++){
     const j=(i+1)%poly.length,a=poly[i],b=poly[j],u=values[i],v=values[j];
     if(u>=-1e-9)left.push(a);if(u<=1e-9)right.push(a);
     if((u>1e-9&&v< -1e-9)||(u< -1e-9&&v>1e-9)){
      const p=a.map((n,k)=>n+(b[k]-n)*u/(u-v));left.push(p);right.push(p);
     }
    }
    next.push(left,right);
   }
   faces=next;
  }
  return faces.flatMap(p=>p.slice(2).map((c,i)=>[p[0],p[i+1],c]));
 }
 const streetCut = {bounds:[211.9,535.7,228.9,559.9],
  cutPolygons:[...asphalt,...threshold].flatMap(ring=>caps(ring).map(t=>t.reverse()))};
 const apronCut = {bounds:[211.6,535.6,229.2,562.8],
  cutPolygons:[[[211.6,535.6],[229.2,535.6],[229.2,562.8],[211.6,562.8]]]};
 function shape(key, height = () => 0) {
  const g = new Y.Geo.Geometry(), part = key.slice(prefix.length);
  const surface = {asphalt,threshold,apron,'service-paving':[serviceCourt]}[part];
  if (surface) {
   for (const ring of surface) for (const tri of (part==='apron'?apronFaces(ring):caps(ring))) {
    const points = tri.map(p => {
     const [x,z]=p, bed=height(x,z);
     let y=bed+.12;
     if(part==='threshold'){
      const court=Math.min(Y.Footprints.distSegment(p,courtSW,courtNW),Y.Footprints.distSegment(p,courtSW,apronTip));
      y+=.07*Math.max(0,1-court/.70);
     }else if(part==='apron')y+=.07*Math.max(0,Math.min(1,westWeight(p),northWeight(p)));
     return [x,y,z];
    });
    g.tri(...points,tri);
   }
   return g;
  }
  function tube(a,b,r,sides=6) {
   const axis=Y.M.norm(Y.M.sub(b,a));
   const u=Y.M.norm(Y.M.cross(axis,Math.abs(axis[1])<.9?[0,1,0]:[1,0,0])), v=Y.M.cross(axis,u);
   const ring=(p,i)=>p.map((q,k)=>q+r*(u[k]*Math.cos(i*2*Math.PI/sides)+v[k]*Math.sin(i*2*Math.PI/sides)));
   for(let i=0;i<sides;i++)g.quad(ring(a,i),ring(a,i+1),ring(b,i+1),ring(b,i));
  }
  function strip(a, c) {
   const dx = c[0] - a[0], dz = c[1] - a[1], length = Math.hypot(dx, dz);
   const ux = dx / length, uz = dz / length;
   // The two ends of each rail follow the local grade; uprights stay plumb.
   function block(left, right, bottom, top, width) {
    function end(station) {
     const x = a[0] + ux * station, z = a[1] + uz * station, bed = height(x, z);
     const vx = -uz * width / 2, vz = ux * width / 2;
     return [[x + vx, bed + bottom, z + vz], [x - vx, bed + bottom, z - vz],
             [x - vx, bed + top, z - vz], [x + vx, bed + top, z + vz]];
    }
    const l = end(left), r = end(right);
    g.quad(l[3], l[2], l[1], l[0]); g.quad(...r);
    for (let i = 0; i < 4; i++) {
     const j = (i + 1) % 4;
     g.quad(l[j], r[j], r[i], l[i]);
    }
   }
   const point=(s,h,t=0)=>{const x=a[0]+ux*s,z=a[1]+uz*s;return [x-uz*t,height(x,z)+h,z+ux*t];};
   return {block, length, point};
  }
  if (part === 'tennis-end') {
   const {block, length} = strip(tennisPost, tennisEnd), bays = Math.ceil(length / 2.4);
   for (let i = 0; i < bays; i++) {
    const a = length * i / bays, b = length * (i + 1) / bays;
    block(b - .045, b + .045, .02, 3.82, .09);
    for (const y of [.24, 3.74]) block(a, b, y - .0325, y + .0325, .065);
    for (let y = .46; y < 3.69; y += .25) block(a, b, y - .0075, y + .0075, .015);
    const wires = Math.ceil((b - a) / .22);
    for (let j = 1; j < wires; j++) {
     const x = a + (b - a) * j / wires;
     block(x - .009, x + .009, .10, 3.74, .018);
    }
   }
   return g;
  }
  if (part === 'service-gate') {
   const {block,length,point}=strip(...service), bay=length/4;
   for(let i=0;i<4;i++){
    const a=i*bay+.018, b=(i+1)*bay-.018;
    for(const x of [a,b]) block(x-.03,x+.03,.13,2.15,.07);
    for(const y of [.13,1.04,2.09]) block(a,b,y,y+.047,.063);
    const n=Math.round(bay/.15),pitch=(b-a)/n;
    for(let j=1;j<n;j++){const x=a+j*pitch;block(x-.0085,x+.0085,.165,2.095,.017);}
    // Low U-shaped bends are visible between the straight bars.
    for(let j=0;j<n;j++){
     const x=a+(j+.5)*pitch, r=pitch*.38;
     const path=[point(x-r,.45)];
     for(let k=0;k<=6;k++){const angle=Math.PI*k/6;path.push(point(x-r*Math.cos(angle),.36-r*Math.sin(angle)));}
     path.push(point(x+r,.45));
     for(let k=1;k<path.length;k++)tube(path[k-1],path[k],.007,4);
    }
   }
   return g;
  }
  const gatePosts = gates.flatMap(gate => [gate.north, gate.south]);
  const placed = new Set([courtEnd, ...gatePosts]);
  for (const [a, c] of screens) {
   const {block, length, point} = strip(a, c), bays = Math.max(1,Math.round(length / 2.65));
   for (let i = 0; i < bays; i++) {
    const start = length * i / bays, end = length * (i + 1) / bays;
    if (part === 'plinth') {
     block(start, end, -.035, .285, .34);
     block(start + .006, end - .006, .285, .335, .39);
    }
    const left=start+.081,right=end-.081,lo=.42,hi=2.48;
    if (part === 'frame') {
     if (i || !placed.has(a)) tube(point(start,.28),point(start,2.56),.041,8);
     if (i === bays - 1 && !placed.has(c)) tube(point(end,.28),point(end,2.56),.041,8);
     const outline=[],r=.084;
     for(const [x,y,ang] of [[right-r,lo+r,-90],[right-r,hi-r,0],[left+r,hi-r,90],[left+r,lo+r,180]]){
      for(let k=0;k<=3;k++){const t=(ang+k*30)*Math.PI/180;outline.push(point(x+r*Math.cos(t),y+r*Math.sin(t)));}
     }
     for(let k=0;k<outline.length;k++)tube(outline[k],outline[(k+1)%outline.length],.022);
     for(const y of [.63,2.22]){block(start,left,y,y+.024,.025);block(right,end,y,y+.024,.025);}
    }
    if (part === 'mesh') {
     const x0=left+.035,x1=right-.035,y0=lo+.04,y1=hi-.04;
     for(const sign of [-1,1]){
      const slope=sign*1.28, w=x1-x0, lower=y0-Math.max(0,slope*w),upper=y1-Math.min(0,slope*w);
      for(let j=Math.ceil(lower/.145);j<=Math.floor(upper/.145);j++){
       const c=j*.145,a=(y0-c)/slope,b=(y1-c)/slope;
       const l=Math.max(0,Math.min(a,b)),r=Math.min(w,Math.max(a,b));
       if(r-l>.002)tube(point(x0+l,c+slope*l,sign*.0015),point(x0+r,c+slope*r,sign*.0015),.0034,3);
      }
     }
    }
   }
   placed.add(a); placed.add(c);
  }
  if (part === 'gate') {
   for (const [a, c] of leaves) {
    const {block, length} = strip(a, c);
    block(-.066, .066, -.015, 2.30, .132);
    block(-.077, .077, 2.30, 2.33, .154);
    block(length - .045, length, .19, 1.89, .048);
    for (const y of [.19, .84, 1.84]) block(.065, length, y, y + .05, .053);
    const divisions = Math.ceil(length / .125);
    for (let j = 1; j < divisions; j++) {
     const x = length * j / divisions;
     block(x - .009, x + .009, .24, 1.84, .018);
    }
   }
  }
  return g;
 }
 function emit(engine) {
  for (const [part, [colour, material]] of materials) {
   const key = prefix + part;
   engine.add(key, shape(key), Y.M.identity(), colour, [material, part === 'tennis-end' ? 287 : part === 'asphalt' ? 0 : 248, 0, 0]);
  }
 }
 // Across the green surround the gate approach straddles a local rise.
 // Split on the campus TIN, then match the rigid red track at its edge.
 const apronKey = prefix + 'apron';
 function apronHeight(x,z,graded,objectHeight,height){
  // Match the three rendered vertices on the stand apron’s north edge.
  if(z>561.3&&x<=standTrack[0]+.001){
   const stations=[standFront,standMiddle,standTrack];
   const edgeZ=standFront[1]+(x-standFront[0])*(standTrack[1]-standFront[1])/(standTrack[0]-standFront[0]);
   const edgeWeight=Math.max(0,1-Math.hypot(Math.max(0,standFront[0]-x,x-standTrack[0]),z-edgeZ)/3);
   if(edgeWeight>0){
    const edgeY=p=>Math.max(height(...p)+.025,objectHeight(138,...p)+.15+
     (objectHeight(248,...p)-objectHeight(138,...p))*(p[0]-standFront[0])/(standTrack[0]-standFront[0]));
    const j=x<standMiddle[0]?0:1,a=stations[j],b=stations[j+1];
    const t=Math.max(0,Math.min(1,(x-a[0])/(b[0]-a[0])));
    graded+=(edgeY(a)+(edgeY(b)-edgeY(a))*t-graded)*edgeWeight;
   }
  }

  const p=[x,z],gap=Math.min(...curve.slice(1).map((c,i)=>Y.Footprints.distSegment(p,curve[i],c)),Y.Footprints.distSegment(p,curve.at(-1),standTrack));
  if(gap>=.65)return graded;
  const track=objectHeight(248,x,z)+.15;
  return track+(graded-track)*gap/.65;
 }
 // The street turns over two changes of grade beside the gate. These
 // surfaces use the same TIN clipping as the native asphalt and footway so
 // a large planar triangle cannot disappear into the ground between corners.
 const usesTerrainFaces = key => key === prefix+'asphalt' || key === prefix+'threshold' || key === apronKey || key === serviceKey;
 Y.WusiFieldEntry = {align, shape, emit, courtApron, apronCut, streetCut, apronKey, serviceKey, apronHeight, usesTerrainFaces, handles: key =>
  key.startsWith(prefix) && materials.has(key.slice(prefix.length))};
})(YY);
