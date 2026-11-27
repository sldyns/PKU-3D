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
 function westCourts(paving,edges) {
  for(const {lo,hi,far,beds} of courts){
   const near=z=>centre(z)+width/2+1.38;
   const offsets=Array.from(new Set(beds.flatMap(b=>b.slice(0,2)))).sort((a,b)=>a-b);
   const zs=Array.from(new Set([lo,hi,...beds.flatMap(b=>b.slice(2)),...roads.get(88).map(p=>p[1]),
    ...fits.map(p=>p[0])].filter(z=>z>=lo&&z<=hi))).sort((a,b)=>a-b);
   function row(z){
    return [near(z),...offsets.map(d=>Math.max(d,near(z))),far];
   }
   function vertex(d,z,foot=false){
    const slope=(d-near(z))/(far-near(z));
    return [roadX(88,z)+d,foot ? .018 : .245-.19*slope,z];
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
 function emit(engine) {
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
 function arrival(id){
  const z=id===88?427.9:314.0;
  return [roadX(id,z)+centre(z),z];
 }
 Y.TeachingHealthWalk={emit,approach,replaces,spans,mapLines,arrival};
})(YY);
