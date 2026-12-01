/* Teaching precinct promenade. PKU's 2023 paired photographs locate the
 * red surface and its paved shoulders at entrances. The centre offsets are
 * fits to the photographs and three later aerial passes, not surveyed kerbs. */
(function (Y) {
 'use strict';
 const roads = new Map();
 for (const feature of Y.CAMPUS.features) {
  const id = feature.properties.pickId;
  if (id === 36 || id === 88) roads.set(id, feature.geometry.coordinates.slice().sort((a,b) => a[1]-b[1]));
 }
 // Separate sheets terminate before the through roads. At smaller campus
 // entrances the rubber remains continuous and drops to the drive surface.
 const spans = [[36,44.4,142.7],[36,149.1,365.8],[88,372.3,497.3]];
 const fits = [[44,5.7],[125,5.7],[150,6.1],[186,6.5],[202,7.9],[237,7.9],
  [247,7.6],[251,5.8],[257,5.8],[261,7.1],[272,7.1],[276,5.75],[299,5.75],[303,6.75],[305,5.9],
  [313,5.9],[317,6.6],[339,6.5],[342,5.8],[345.8,5.8],[350,6.3],[366,6.2],[372,4.8],[421,4.8],[435,5.1],[498,5.1]];
 const driveways = [57.8,126.3,185.1,269.3,314,428.1];
 const plantingEdge=[[44,1.22],[272,1.22],[276,.26],[298,.26],[302,1.22],[307,.80],[309,.80],
  [313,1.22],[333,1.22],[336,.27],[345.8,.27],[351,1.22]];
 const width = 1.56, inner = 2.84;
 function interpolate(points, z, zi, xi) {
  if (z <= points[0][zi]) return points[0][xi];
  for (let i=1; i<points.length; i++) {
   const a=points[i-1], b=points[i];
   if (z <= b[zi]) return a[xi]+(b[xi]-a[xi])*(z-a[zi])/(b[zi]-a[zi]);
  }
  return points[points.length-1][xi];
 }
 function roadX(id,z) { return interpolate(roads.get(id),z,1,0); }
 function centre(z) { return interpolate(fits,z,0,1); }
 function replaces(id,ring) {
  return roads.has(id) && ring[0][0] > roadX(id,ring[0][1]);
 }
 function approach(id) {
  const z=id===88?455:323, target=z-17;
  const p=[roadX(id,z)+centre(z),z];
  return {p,yaw:Math.atan2(roadX(id,target)+centre(target)-p[0],z-target),pitch:-.11};
 }
 // The two light-paved bicycle areas flank No. 2's west entrance. The
 // east edge remains inside the line identifiable in winter imagery. Each
 // hole is a planting pocket in the paving, open to the existing ground.
 const courts=[
  {lo:376.0,hi:409.0,far:18.6,beds:[
   [10.4,13.1,376.0,378.9],[8.65,11.35,387.5,390.2],
   [6.96,9.82,397.6,400.2],[14.6,17.7,395.8,398.6],
   [7.37,10.62,406.3,409.0],[14.6,17.55,404.5,407.1]]},
  {lo:433.9,hi:457.1,far:19.5,beds:[
   [9.35,12.8,441.15,444.85]]}
 ];
 const courtNear=z=>centre(z)+width/2+1.38;
 function courtStations(lo,hi){
  return [...new Set([lo,hi,...roads.get(88).map(p=>p[1]),...fits.map(p=>p[0])]
   .filter(z=>z>=lo&&z<=hi))].sort((a,b)=>a-b);
 }
 // The east edge of each bicycle court meets OSM footway 1159153746.
 // Use the same outline as the visible paving, including the bends of road 88.
 const courtCuts=courts.map(({lo,hi,far})=>{
  const zs=courtStations(lo,hi),cutPolygons=[];
  const limits=z=>[Math.fround(roadX(88,z)+courtNear(z)),Math.fround(roadX(88,z)+far)];
  for(let i=1;i<zs.length;i++){
   const a=zs[i-1],b=zs[i],[left,right]=limits(a),[leftEnd,rightEnd]=limits(b);
   cutPolygons.push([[left,Math.fround(a)],[right,Math.fround(a)],
    [rightEnd,Math.fround(b)],[leftEnd,Math.fround(b)]]);
  }
  const xs=cutPolygons.flat().map(p=>p[0]);
  return {bounds:[Math.min(...xs),Math.fround(lo),Math.max(...xs),Math.fround(hi)],cutPolygons};
 });
 function westCourts(paving,edges) {
  for(const {lo,hi,far,beds} of courts){
   const near=courtNear;
   const offsets=Array.from(new Set(beds.flatMap(b=>b.slice(0,2)))).sort((a,b)=>a-b);
   const zs=[...new Set([...courtStations(lo,hi),...beds.flatMap(b=>b.slice(2))])].sort((a,b)=>a-b);
   function row(z){
    // Keep the original crossfall until it reaches the adjoining footway.
    const joint=near(z)+(far-near(z))*(.245-.12)/.19;
    return [near(z),...offsets.map(d=>Math.max(d,near(z))),joint,far].sort((a,b)=>a-b);
   }
   function vertex(d,z,foot=false){
    const slope=(d-near(z))/(far-near(z));
    return [roadX(88,z)+d,foot ? .018 : Math.max(.12,.245-.19*slope),z];
   }
   function face(mesh,points){
    const uv=points.map(p=>[p[2],p[0]-roadX(88,p[2])]);
    for(const tri of [[0,1,2],[0,2,3]])mesh.tri(...tri.map(i=>points[i]),tri.map(i=>uv[i]));
   }
   for(let i=1;i<zs.length;i++){
    const a=zs[i-1],b=zs[i],lower=row(a),upper=row(b),z=(a+b)/2;
    for(let j=1;j<lower.length;j++){
     const l=lower[j-1],r=lower[j],L=upper[j-1],R=upper[j],d=(l+r+L+R)/4;
     if(Math.max(r-l,R-L)<.001 || beds.some(([w,e,n,s])=>w<d&&d<e&&n<z&&z<s))continue;
     face(paving,[vertex(l,a),vertex(L,b),vertex(R,b),vertex(r,a)]);
    }
   }
   // Close the thickness at the exposed ends and below the tree pockets.
   // Walking samples the graded top, with the soil at each trunk still open.
   function skirt(d1,z1,d2,z2){
    face(edges,[vertex(d1,z1),vertex(d2,z2),vertex(d2,z2,true),vertex(d1,z1,true)]);
   }
   for(const z of [lo,hi]){
    const xx=row(z);
    for(let j=1;j<xx.length;j++){
     const d=(xx[j-1]+xx[j])/2;
     if(xx[j]-xx[j-1]>.001&&!beds.some(([w,e,n,s])=>w<d&&d<e&&(z===n||z===s)))
      skirt(z===lo?xx[j-1]:xx[j],z,z===lo?xx[j]:xx[j-1],z);
    }
   }
   for(let i=1;i<zs.length;i++)skirt(far,zs[i-1],far,zs[i]);
   for(const [w,e,n,s] of beds){
    if(n>lo)skirt(e,n,w,n);
    if(s<hi)skirt(w,s,e,s);
    skirt(w,n,w,s);skirt(e,s,e,n);
   }
  }
 }
 function emit(engine,graph) {
  for(const e of graph?.edges||[])if(e.healthWalk){
   const width=Math.min(.90,e.w);
   let mesh;
   if(e.via!=null){
    const points=e.points.slice(),mapped=graph.edges[e.via];
    const porch=Y.ScienceOneForecourt?.passage(mapped);
    if(porch?.jointNode===e.a)points[0]=Y.ScienceOneForecourt.joint;
    mesh=Y.Geo.ribbon(points,width,.32);
   }else{
    // The photographed red sheets end along east–west edges. Retain those
    // caps on the guide, including where the strip enters at an angle.
    mesh=new Y.Geo.Geometry();
    const pair=([x,z])=>[[x-width/2,.32,z],[x+width/2,.32,z]];
    for(let i=1;i<e.points.length;i++){
     const [a,b]=pair(e.points[i-1]),[c,d]=pair(e.points[i]);
     mesh.quad(a,c,d,b,[0,1,0]);
    }
   }
   const ribbon=Y.Landscape42.warp(mesh);
   engine.add('route-'+e.id,ribbon,Y.M.identity(),'#3a9a7d',[17,950000+e.id,0,0]);
  }
  const finishes={paving:['#c1c1b9',55],surface:['#ae443a',11],guide:['#91938e',55],line:['#dddacf',11],asphalt:['#777c78',15],edge:['#9b9c95',21]};
  for (const id of roads.keys()) {
   const meshes=Object.fromEntries(Object.keys(finishes).map(name=>[name,new Y.Geo.Geometry()]));
   for (const [,north,south] of spans.filter(([owner])=>owner===id)) {
    const breaks=[north,south,north+1.4,south-1.4,...roads.get(id).map(p=>p[1]),...fits.map(p=>p[0]),...plantingEdge.map(p=>p[0])];
    for (const z of driveways) for (const off of [-2.7,-1.3,1.3,2.7]) breaks.push(z+off);
    const stations=Array.from(new Set(breaks.filter(z=>z>=north && z<=south))).sort((a,b)=>a-b);
    function section(z) {
     const c=centre(z),l=c-width/2,r=c+width/2;
     const clear=Math.min(z-north,south-z,...driveways.map(d=>Math.max(0,Math.abs(d-z)-1.3)));
     const deck=.145+.10*Math.min(1,clear/1.4);
     // Between the established Computing College trees the red lane bends
     // along the planted edge. Stop the paving before the retained trunks.
     const outer=id===36 ? r+interpolate(plantingEdge,z,0,1) : r+1.38;
     const offsets=id===36?[inner,l,r,outer]:[inner,l-.04,l,r,r+.04,r+.52,r+.82,outer];
     return offsets.map(d=>({point:[roadX(id,z)+d,deck,z],uv:[z,d-c]}));
    }
    for (let i=1;i<stations.length;i++) {
     const za=stations[i-1],zb=stations[i],a=section(za),b=section(zb);
     const driveway=id===88 && Math.abs((za+zb)/2-428.1)<1.3;

     // White edge paint is visible where the surface crosses the dark
     // driveway at the west entrance of Teaching Building No. 2.
     const flank=driveway?'asphalt':'paving';
     const names=id===36?['paving','surface','paving']:[flank,driveway?'line':'paving','surface',
      driveway?'line':'paving',flank,driveway?'asphalt':'guide',flank];
     for (let j=0;j<names.length;) {
      let end=j+1;
      while(end<names.length && names[end]===names[j]) end++;
      const mesh=meshes[names[j]],q=[a[j],b[j],b[end],a[end]];
      j=end;
      for (const tri of [[q[0],q[1],q[2]],[q[0],q[2],q[3]]])
       mesh.tri(tri[0].point,tri[1].point,tri[2].point,tri.map(v=>v.uv));
     }
    }
   }
   if(id===88)westCourts(meshes.paving,meshes.edge);
   for (const [name,mesh] of Object.entries(meshes)) if(mesh.v.length) {
    const [colour,material]=finishes[name];
    engine.add('site-walk-health-'+id+'-'+name,mesh,Y.M.identity(),colour,[material,id,0,0]);
   }
  }
 }
 const mapLines=spans.map(([id,lo,hi])=>{
  const stations=[lo,hi,...roads.get(id).map(p=>p[1]),...fits.map(p=>p[0])];
  const zs=Array.from(new Set(stations.filter(z=>z>=lo&&z<=hi))).sort((a,b)=>a-b);
  return {id,geometry:{type:'LineString',coordinates:zs.map(z=>[roadX(id,z)+centre(z),z])}};
 });
 // The pedestrian axes intersect these six mapped paths on their drawn paving.
 // The east half of the science-building link ends inside its solid footprint.
 const junctionWays=[
  ['way/1151226558','way/1159305382'],
  ['way/1159305373','way/993418137','way/993418138'],
  ['way/970687417']
 ];
 const routeSource='survey/teaching-health-walk';
 function intersection(line,a,b){
  const dx=b[0]-a[0],dz=b[1]-a[1];
  for(let i=1;i<line.length;i++){
   const p=line[i-1],q=line[i],vx=q[0]-p[0],vz=q[1]-p[1],det=dx*vz-dz*vx;
   if(Math.abs(det)<1e-10)continue;
   const x=p[0]-a[0],z=p[1]-a[1],t=(x*vz-z*vx)/det,u=(x*dz-z*dx)/det;
   if(t>=0&&t<=1&&u>=0&&u<=1)return [a[0]+t*dx,a[1]+t*dz];
  }
  return null;
 }
 function extend(graph){
  if(!graph||graph.edges.some(e=>e.source===routeSource))return graph;
  const sections=mapLines.map(({geometry},i)=>{
   const line=geometry.coordinates,joins=[];
   for(const source of junctionWays[i]){
    const crossings=[];
    for(const edge of graph.edges)if(edge.source===source&&edge.points.length===2){
     const p=intersection(line,...edge.points);
     if(p)crossings.push({p,edge});
    }
    if(crossings.length!==1)return null;
    joins.push(crossings[0]);
   }
   return {line,joins};
  });
  if(sections.some(s=>!s))return graph;
  const nodes=graph.nodes.slice(),edges=graph.edges.slice();
  const newNode=p=>{
   const n={id:nodes.length,p,links:[],healthWalk:true};
   nodes.push(n);return n;
  };
  const link=(a,b,points,arm)=>{
   const length=points.slice(1).reduce((m,p,k)=>m+Math.hypot(p[0]-points[k][0],p[1]-points[k][1]),0);
   const id=edges.length;
   edges.push({id,a:a.id,b:b.id,points,w:arm?Math.min(arm.w,width):width,
    kind:arm?.kind||'footway',name:arm?.name||'教学区健康步道',source:routeSource,
    healthWalk:true,via:arm?.id??null,length});
   // Two collinear arms duplicate the original mapped edge to rounding
   // precision. Prefer its existing selection ID for equal-distance travel.
   const cost=arm?length+1e-7:length;
   a.links.push({to:b.id,edge:id,cost});b.links.push({to:a.id,edge:id,cost});
  };
  for(const {line,joins} of sections){
   let previous=newNode(line[0]);
   for(const {p,edge} of [...joins,{p:line.at(-1)}]){
    const joint=newNode(p);
    const between=line.filter(q=>q[1]>previous.p[1]&&q[1]<p[1]);
    link(previous,joint,[previous.p,...between,p]);previous=joint;
    if(!edge)continue;
    for(const id of [edge.a,edge.b]){
     if(edge.source==='way/993418137'&&nodes[id].p[0]>p[0])continue;
     if(nodes[id]===graph.nodes[id])nodes[id]={...nodes[id],links:nodes[id].links.slice()};
     const start=nodes[id].p,points=[start],porch=Y.ScienceOneForecourt?.passage(edge);
     if(porch?.jointNode===id){
      const route=edge.a===id?porch.points:porch.points.slice().reverse();
      const dx=p[0]-start[0],dz=p[1]-start[1],end=dx*dx+dz*dz;
      for(const q of route.slice(1,-1)){
       const station=(q[0]-start[0])*dx+(q[1]-start[1])*dz;
       if(station>0&&station<end)points.push(q);
      }
     }
     link(nodes[id],joint,[...points,p],edge);
    }
   }
  }
  return {...graph,nodes,edges};
 }
 function arrival(id){
  const section=id===88?2:1,line=mapLines[section].geometry.coordinates;
  const source=junctionWays[section].at(-1);
  const path=Y.CAMPUS.features.find(f=>f.properties.id===source)?.geometry.coordinates||[];
  for(let i=1;i<path.length;i++){
   const p=intersection(line,path[i-1],path[i]);
   if(p)return p;
  }
  return null;
 }
 Y.TeachingHealthWalk={emit,extend,approach,replaces,spans,mapLines,arrival,courtCuts};
 // The August 2023 Old Chemistry photograph shows paint on the west edge
 // as well. Limit it to the same visible frontage as the nine centre dashes.
 function oldChemistryWestEdge(geometry,line){
  const north=203.44,south=228.79;
  for(let i=1;i<line.length;i++){
   const p=line[i-1],q=line[i];
   const [a,b]=p[1]<q[1]?[p,q]:[q,p];
   const lo=Math.max(north,a[1]),hi=Math.min(south,b[1]);
   if(hi<=lo)continue;
   const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
   const at=(z,offset)=>[a[0]+dx*(z-a[1])/dz+offset*dz/length,.125,z-offset*dx/length];
   // The surveyed kerb centre is 65 mm outside the asphalt. Leave the
   // stone exposed and fit a narrow painted strip on its roadward side.
   geometry.quad(at(lo,.09),at(hi,.09),at(hi,.21),at(lo,.21));
  }
 }
 // The yellow curbside line is on the asphalt beside the grey kerb. Use
 // the surveyed curb runs so side entries and through streets stay open.
 function emitKerbLines(engine,runs){
  for(const id of roads.keys()){
   const geometry=new Y.Geo.Geometry();
   for(const [owner,line] of runs){
    if(owner!==id)continue;
    if(!replaces(id,line)){
     if(id===36)oldChemistryWestEdge(geometry,line);
     continue;
    }
    const pairs=line.map(([x,z],i)=>{
     const a=line[Math.max(0,i-1)],b=line[Math.min(line.length-1,i+1)];
     const dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)||1;
     const nx=-Math.abs(dz)/len,nz=dx*Math.sign(dz)/len;
     const at=d=>[x+d*nx,.125,z+d*nz];
     return [at(.30),at(.18)];
    });
    for(let i=1;i<pairs.length;i++){
     const a=pairs[i-1],b=pairs[i];
     if(a[0][2]<b[0][2])geometry.quad(a[0],b[0],b[1],a[1]);
     else geometry.quad(a[1],b[1],b[0],a[0]);
    }
   }
   if(geometry.v.length)engine.add('site-verge-teaching-kerb-line-'+id,geometry,
    Y.M.identity(),'#d6a13e',[11,id,0,0]);
  }
 }
 Y.TeachingHealthWalk.emitKerbLines=emitKerbLines;
})(YY);
