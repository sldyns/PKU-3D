/* Short public street frontages on Zhongguancun North Street. The source
 * road ends and the winter orthophoto distinguish the paved forecourts from
 * the planted margins. Widths, colours and curbside limits are image fits. */
(function(Y){
'use strict';
function street(id){
 const f=Y.CAMPUS.features.find(f=>f.properties.pickId===id);
 const v=Y.Geo.ribbon(f.geometry.coordinates,f.properties.width,.12).v;
 return Float32Array.from(v);
}
function roadCut(v){
 const xs=[],zs=[],rings=[];
 for(let i=0;i<v.length;i+=24){
  const ring=[0,8,16].map(k=>[v[i+k],v[i+k+2]]);
  // The road ribbon can turn back across itself at a sharp source node.
  const [a,b,c]=ring;
  if((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])<0)ring.reverse();
  for(const [x,z] of ring){xs.push(x);zs.push(z);}
  rings.push(ring);
 }
 return {bounds:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],cutPolygons:rings};
}
function emit(engine){
 const cycle=Y.EastFrontagePaving.cityCycleEdge;
 const meshes=new Map(),paved='#b5b1a6',asphalt='#737673';
 function add(key,ring,height,cut){
  const v=Float32Array.from(Y.Geo.polygon(ring,height).v);
  const rows=cut?Y.CampusTerrain.cutFootprint(v,cut):v;
  if(!meshes.has(key))meshes.set(key,new Y.Geo.Geometry());
  const out=meshes.get(key).v;
  for(let i=0;i<rows.length;i+=8)out.push(rows[i],rows[i+1],rows[i+2],
   rows[i+3],rows[i+4],rows[i+5],rows[i],rows[i+2]);
 }
 function band(key,sections,height,cut){
  for(let i=1;i<sections.length;i++){
   const [z,left,right]=sections[i-1],[Z,L,R]=sections[i];
   add(key,[[left,z],[right,z],[R,Z],[L,Z]],height,cut);
  }
 }
 function sidewalk(key,rows,cut){
  band(key,rows.map(([z,x])=>[z,x,cycle(z,-1)]),.094,cut);
 }
 function cityLane(key,rows){
  band(key,rows.map(([z,east])=>[z,cycle(z,1),east]),.094);
 }
 // The broad pale apron east of Qiu's northern plaza is interrupted by
 // planting at both ends. Its existing 4 m OSM service ribbon retains the
 // photographed access axis; the abutting paving stops at its exact edges.
 const plazaCut=roadCut(street(718));
 sidewalk('plaza-paving',[
  [435.8,487.1],[437.24,487.1],[440.15,487.35],[440.70,474.15],
  [448.5,474.45],[451.20,474.9],[459.65,477.4],[460.25,487.85],[467.7,488.55]
 ],plazaCut);
 cityLane('plaza-asphalt',[[435.8,505.7],[437.24,505.8],[451.2,506.5],[467.7,507.45]]);

 // The Yanyuan Building's mapped outer public approach (OSM 1153752218)
 // continues to the city cycleway. Start with the retained last cross-section
 // of the original 1153752217, and finish on both segments of the cycle edge.
 const inner=street(544),end=inner.length-48;
 const start=[8,16].map(k=>[inner[end+k],inner[end+k+2]]).sort((a,b)=>a[1]-b[1]);
 const mid=[[477.14,578.69],[477.14,582.69]];
 const drive=new Y.Geo.Geometry();
 function crossSection(a,b,ha,hb){
  const p=(s,j,h)=>[s[j][0],h,s[j][1]];
  drive.quad(p(a,0,ha),p(a,1,ha),p(b,1,hb),p(b,0,hb));
 }
 crossSection(start,mid,.12,.12);
 const edgeZ=[578.72,580.72,582.72];
 for(let i=1;i<edgeZ.length;i++){
  const z=edgeZ[i-1],Z=edgeZ[i],x=cycle(z,-1),X=cycle(Z,-1);
  crossSection([[mid[0][0],z-.03],[mid[0][0],Z-.03]],[[x,z],[X,Z]],.12,.094);
 }
 meshes.set('building-drive',drive);
 const buildingCut=roadCut(Float32Array.from(drive.v));
 sidewalk('building-paving',[
  [566.8,494.2],[572.75,494.55],[576.9,493.95],[577.65,478.2],
  [580.72,477.75],[582.85,478.1],[583.55,493.8],[592.7,495.8]
 ],buildingCut);
 cityLane('building-asphalt',[[566.8,513.6],[572.75,513.9],[580.72,514.4],[592.7,515.15]]);

 // At the northern street frontage the archived 500547761 already reaches
 // the public carriageway. Reuse its complete terminal triangle footprint.
 const northCut=roadCut(street(197));
 const north=[[-449.4,420.8,425.35,439.95],[-441.2,421.05,425.2,440.5],
  [-436.0,421.4,424.9,440.85],[-430.30,421.95,425.85,441.3],
  [-424.6,422.55,426.4,441.7],[-414.25,423.4,427.35,442.45]];
 band('north-paving',north.map(([z,left,right])=>[z,left,right]),.12,northCut);
 band('north-asphalt',north.map(([z,,left,right])=>[z,left,right]),.12,northCut);

 // The winter base and July 2025 Wayback release separately resolve the
 // planted strips on both sides of each pale apron. Stay inside their
 // overlapping visible margins, including the setback south of the tower.
 band('plaza-planting',[[435.8,474.2,487.1],[437.24,474.1,487.1],
  [440.15,474.15,487.35]],.052);
 band('plaza-planting',[[460.25,477.4,487.85],[464.6,476.7,488.28],
  [467.7,476.5,488.55],[474.0,476.6,489.0]],.052);
 band('building-planting',[[566.8,477.1,494.2],[572.75,477.3,494.55],
  [576.7,477.65,493.95]],.052);
 band('building-planting',[[589.3,481.4,495.25],[592.7,479.3,495.8],
  [598.9,478.4,495.9]],.052);

 for(const [key,g] of meshes){
  const foot=key.endsWith('paving'),planting=key.endsWith('planting');
  engine.add('site-walk-east-street-'+key,g,Y.M.identity(),planting?'#94a47e':foot?paved:asphalt,[planting?0:foot?55:15,0,0,0]);
 }
}
Y.EastStreetApproaches={emit};
})(YY);
