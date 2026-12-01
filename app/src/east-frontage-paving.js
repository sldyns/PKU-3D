/* Street-facing pavement on Zhongguancun North Street. The northern walk
 * follows the photographed post-renovation brick frontage. The two blue-roof
 * forecourts join the mapped cycleway (OSM 136597110); their kerbs, width
 * and paving colour are image fits. All surfaces use the normal terrain bake. */
(function(Y){
'use strict';
const prefix='site-walk-east-frontage-';
const cycle=[[459.38,-99.72],[455.53,-80.4],[461.23,26.23],[466.88,114.45],[467.44,122.12],[470.64,132.85],[473.60,147.19],[474.44,151.26],[484.10,339.33],[487.69,354.29],[492.57,437.24],[493.38,451.20],[500.48,572.75],[500.95,580.72],[505.20,650.53],[505.29,652.02],[511.09,725.89],[511.35,732.74]];
const northeast=[[426.344,-342],[438.967,-101.108],[443.9388,-20]];
function eastAt(line,z){
 let i=1;
 while(i<line.length-1&&z>line[i][1])i++;
 const a=line[i-1],b=line[i];
 return a[0]+(z-a[1])*(b[0]-a[0])/(b[1]-a[1]);
}
const surfaces={
 planting:['#858e6c',0],paving:['#b4afa3',55],kerb:['#aaa79a',21],guide:['#c4a148',11],
 cycle:['#626563',15],drive:['#9a9f96',15],forecourt:['#b2aea2',55]
};
// Transverse offsets at changes in the paved edge. Keep the planting strips
// beside the flared forecourts separate from the paved pedestrian apron.
const entries=[
 {x:446.636,z:26.204,skew:-.059,lanew:2.75,streetHalf:2.0,
  stations:[[-15,-1.8,5.1],[-11,-4.1,8.1],[11,-4.1,8.1],[14,-1.9,4.9]]},
 {x:464.315,z:355.599,skew:-.058,lanew:2.75,streetHalf:3.2,
  stations:[[-16,-2,5.6],[-12,-5.2,9.4],[-6,-5.2,15.3],[6,-5.2,16.4],[12,-5.2,9.8],[16,-2,5.6]]}
];
// The East Gate photograph shows one paved forecourt through both side
// arches and across the frontage. Its sill follows the masonry datum.
const eastGate={x:453.289,z:133.297,skew:-.0514,lanew:2.75,streetHalf:2,
 stations:[[-20.2,-5.8,6.2],[-17.6,-6.2,6.8],[-11,-6.2,7.5],[-7,-6.2,7.5],
  [7,-6.2,7.5],[11,-6.2,7.5],[17.6,-6.2,6.8],[20.2,-5.8,6.2]]};
function position(e,u,v){return [e.x+u,e.z+v+e.skew*u];}
function edges(e,v){
 const s=e.stations;let i=1;while(i<s.length-1&&v>s[i][0])i++;
 const a=s[i-1],b=s[i],t=(v-a[0])/(b[0]-a[0]);
 return [1,2].map(k=>a[k]+t*(b[k]-a[k]));
}
// One continuous surface through each gate. Cut the earlier road and diagonal
// mapped path only inside this footprint; at the boundary, the old road
// centre, width and 0.12 m bedding meet the corresponding new asphalt.
function partitions(e){
 const rows=[...new Set([...e.stations.map(p=>p[0]),-e.lanew,e.lanew])].sort((a,b)=>a-b),cells=[];
 for(let i=1;i<rows.length;i++){
  const lo=rows[i-1],hi=rows[i],a=edges(e,lo),b=edges(e,hi);
  const part=lo>=-e.lanew&&hi<=e.lanew?'drive':'paving';
  const sections=e===eastGate?[[a[0],b[0]],[-2.3,-2.3],[2.8,2.8],[a[1],b[1]]]:
   [[a[0],b[0]],[a[1],b[1]]];
  for(let j=1;j<sections.length;j++){
   const [l,L]=sections[j-1],[r,R]=sections[j];
   cells.push({part,ring:[position(e,l,lo),position(e,r,lo),position(e,R,hi),position(e,L,hi)]});
  }
 }
 // The side road at the older East Side Gate narrows to its mapped four
 // metres at the street. At the Southeast forecourt it flares gently.
 for(let i=1;i<rows.length;i++){
  const end=v=>{
   const edge=position(e,edges(e,v)[1],v);
   const dv=Math.abs(v)===e.lanew?Math.sign(v)*e.streetHalf:v;
   const z=e.z+dv+e.skew*(eastAt(cycle,e.z+dv)-1.65-e.x);
   return [edge,[eastAt(cycle,z)-1.65,z]];
  };
  const lo=rows[i-1],hi=rows[i];
  const [a,b]=end(lo),[d,c]=end(hi);
  // Split at every change of direction of the city kerb, with matching
  // vertices on both sides. This also specifies exactly which old slabs
  // and road triangles must be removed.
  const breaks=[b[1],...cycle.map(p=>p[1]).filter(z=>z>b[1]&&z<c[1]),c[1]];
  const inner=z=>{const t=(z-b[1])/(c[1]-b[1]);return [a[0]+t*(d[0]-a[0]),a[1]+t*(d[1]-a[1])];};
  for(let j=1;j<breaks.length;j++){
   const z=breaks[j-1],Z=breaks[j];
   cells.push({part:lo>=-e.lanew&&hi<=e.lanew?'drive':'paving',height:[.12,.094,.094,.12],
    ring:[inner(z),[eastAt(cycle,z)-1.65,z],[eastAt(cycle,Z)-1.65,Z],inner(Z)]});
  }
 }
 return cells;
}
const cuts=[...entries,eastGate].map(e=>{
 const cells=partitions(e),rings=cells.map(c=>c.ring),points=rings.flat();
 return {bounds:[Math.min(...points.map(p=>p[0])),Math.min(...points.map(p=>p[1])),Math.max(...points.map(p=>p[0])),Math.max(...points.map(p=>p[1]))],cutPolygons:rings};
});
function addFace(g,ring,height,uv){
 const a=ring.map((p,i)=>[p[0],Array.isArray(height)?height[i]:height,p[1]]);
 const tex=ring.map(uv);
 for(const [i,j,k] of [[0,3,2],[0,2,1]])g.tri(a[i],a[j],a[k],[tex[i],tex[j],tex[k]]);
}
function along(g,line,lo,hi,left,right,h1,h2=h1){
 const zs=[lo,...line.map(p=>p[1]).filter(z=>z>lo&&z<hi),hi];
 for(let i=1;i<zs.length;i++){
  const z=zs[i-1],Z=zs[i],x=eastAt(line,z),X=eastAt(line,Z);
  addFace(g,[[x+left,z],[x+right,z],[X+right,Z],[X+left,Z]],[h1,h2,h2,h1],p=>[p[1],p[0]-eastAt(line,p[1])]);
 }
}
function emit(engine){
 const meshes=Object.fromEntries(Object.keys(surfaces).map(key=>[key,new Y.Geo.Geometry()]));
 for(const [lo,hi] of [[-342,-232],[-212,-20]]){
  const a=1.16,b=1.56,top=.133;
  along(meshes.paving,northeast,lo,hi,.27,a,top);
  along(meshes.paving,northeast,lo,hi,b,3.68,top);
  along(meshes.kerb,northeast,lo,hi,3.68,3.85,top,.105);
  // The guide is set into the brick bed. Its four shallow longitudinal
  // ribs share edges with the flat tile and follow the bend with it.
  let last=a;
  for(let j=0;j<4;j++){
   const start=a+.035+j*.09;
   along(meshes.guide,northeast,lo,hi,last,start,top);
   along(meshes.guide,northeast,lo,hi,start,start+.013,top,top+.0045);
   along(meshes.guide,northeast,lo,hi,start+.013,start+.038,top+.0045);
   along(meshes.guide,northeast,lo,hi,start+.038,start+.051,top+.0045,top);
   last=start+.051;
  }
  along(meshes.guide,northeast,lo,hi,last,b,top);
 }
 along(meshes.cycle,cycle,cycle[0][1],cycle.at(-1)[1],-1.65,1.65,.094);
 for(const e of entries){
  const uv=p=>[(p[1]-e.z)-(p[0]-e.x)*e.skew,p[0]-e.x];
  for(const {part,ring,height=.12} of partitions(e))addFace(meshes[part],ring,height,uv);
 }
 const forecourtUV=([x,z])=>[(z-eastGate.z)*.70,(x-eastGate.x)*.57];
 for(const {ring,height=.12} of partitions(eastGate))addFace(meshes.forecourt,ring,height,forecourtUV);
 // Winter orthoimagery shows two planted shoulders alongside the canopies.
 // Only the exposed street side and the paving end have a masonry edging.
 const southeast=entries[1],end=(x,v)=>position(southeast,x-southeast.x,v);
 for(const bed of [
  {near:[end(457.4,-16),end(473.1,-16)],far:[[455.8,320],[471.3,320]],north:true},
  {near:[end(462.1,16),end(476.8,16)],far:[[463.2,389],[479.0,389]],north:false}
 ]){
  const [l,r]=bed.near,[L,R]=bed.far,sign=bed.north?-1:1;
  const ll=[l[0],l[1]+sign*.15],rr=[r[0]-.16,r[1]+sign*.15],far=[R[0]-.16,R[1]];
  const bedFace=(key,ring,h)=>addFace(meshes[key],bed.north?ring.slice().reverse():ring,h,p=>[p[1],p[0]]);
  bedFace('planting',[ll,rr,far,L],.104);
  bedFace('kerb',[l,r,[r[0],rr[1]],ll],.139);
  bedFace('kerb',[rr,[r[0],rr[1]],R,far],.139);
 }
 for(const [part,[colour,material]] of Object.entries(surfaces))engine.add(prefix+part,meshes[part],Y.M.identity(),colour,[material,0,0,0]);
}
// Both leaves and piers share this level. Return smoothly to the existing
// road and cycleway levels beyond the threshold on either side.
function forecourtHeight(x,z,ground,lift,datum){
 const u=x-eastGate.x,v=z-eastGate.z-u*eastGate.skew,[inner,outer]=edges(eastGate,v);
 const blend=Math.max(0,Math.min(1,(u-inner)/(-2.3-inner),(outer-u)/(outer-2.8)));
 return ground+lift+blend*(Math.max(datum+.12,ground+.024)-ground-lift);
}
Y.EastFrontagePaving={cuts,emit,forecourtHeight,northWalkEdge:z=>eastAt(northeast,z)+3.85,
 cityCycleEdge:(z,side)=>eastAt(cycle,z)+side*1.65};
})(YY);
