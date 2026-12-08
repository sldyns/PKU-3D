/* One piecewise-planar metre surface for prepared meshes, walking and inspection. */
(function(Y){'use strict';
const fineWallBins=new Map(),wallRegions=new Map(),wallBins=new Map(),bins=new Map(), anchors=new Map(), binSize=32,walkBinSize=4;
let coordinates,indices,nodes=[],faces=[],limits,epoch=0,groundFaces={},floorTiles=null,walkTileSize=0,singleFloor=null,knownCourts=new Set(),legacyWalls=null;
let sculptedGround=[];
let sampleX=NaN,sampleZ=NaN,sampleFaces=null,fullCell=null,islandFloor=null,islandGrade=null;
function configure(spec,flat={},floor=Y.CanopySurvey?.survey?.islandFloor){
 Y.KangqiaoChannel?.reset();
 sampleX=sampleZ=NaN;sampleFaces=fullCell=null;
 groundFaces=flat;islandFloor=floor;
 if(!spec||spec.version!==1)throw Error('Unknown campus relief');
 islandGrade=spec.islandGrade||null;
 bins.clear();anchors.clear();
 coordinates=new Float64Array(spec.vertices);
 indices=new Uint32Array(spec.triangles);
 nodes=new Array(coordinates.length/3);faces=new Array(indices.length/3);
 limits=[Infinity,Infinity,-Infinity,-Infinity];
 for(let i=0;i<coordinates.length;i+=3){
  const x=coordinates[i],z=coordinates[i+1];coordinates[i+2]/=100;
  limits[0]=Math.min(limits[0],x);limits[1]=Math.min(limits[1],z);
  limits[2]=Math.max(limits[2],x);limits[3]=Math.max(limits[3],z);
 }
 for(const [id,cm] of spec.anchors)anchors.set(id,cm/100);
 // The photographed gate-side willows grow on the raised stone terrace.
 if(anchors.has(1108))for(const id of Y.CijiWillowBank?.profiles.keys()||[])anchors.set(id,anchors.get(1108));
 Y.CampusTerrain.shadowFloor=.48+Math.min(0,anchors.get(252)??0);
 // Index ordered face numbers. Most tours query a few walking cells and use
 // the prepared meshes for the entire rest of the campus.
 for(let i=0;i<indices.length;i+=3){
  const a=3*indices[i],b=3*indices[i+1],c=3*indices[i+2];
  const ax=coordinates[a],az=coordinates[a+1],bx=coordinates[b],bz=coordinates[b+1],cx=coordinates[c],cz=coordinates[c+1];
  if(!((bx-ax)*(cz-az)-(bz-az)*(cx-ax)))throw Error('Degenerate terrain triangle');
  const left=Math.floor(Math.min(ax,bx,cx)/binSize),right=Math.floor(Math.max(ax,bx,cx)/binSize);
  const top=Math.floor(Math.min(az,bz,cz)/binSize),bottom=Math.floor(Math.max(az,bz,cz)/binSize);
  for(let row=top;row<=bottom;row++)for(let col=left;col<=right;col++){
   const key=col+row*65536;let group=bins.get(key);
   if(!group)bins.set(key,group=[]);
   group.push(i/3);
  }
 }
}
function terrainNode(index){
 const start=3*index;
 return nodes[index]||(nodes[index]=[coordinates[start],coordinates[start+1],coordinates[start+2]]);
}
function terrainFace(index){
 if(faces[index])return faces[index];
 const start=3*index,a=terrainNode(indices[start]);
 let b=terrainNode(indices[start+1]),c=terrainNode(indices[start+2]),det=cross(a,b,c[0],c[1]);
 if(det<0){[b,c]=[c,b];det=-det;}
 const dx=((b[2]-a[2])*(c[1]-a[1])-(c[2]-a[2])*(b[1]-a[1]))/det;
 const dz=((b[0]-a[0])*(c[2]-a[2])-(c[0]-a[0])*(b[2]-a[2]))/det;
 const box=[Math.min(a[0],b[0],c[0]),Math.min(a[1],b[1],c[1]),Math.max(a[0],b[0],c[0]),Math.max(a[1],b[1],c[1])];
 return faces[index]={a,b,c,dx,dz,constant:a[2]-a[0]*dx-a[1]*dz,stamp:0,box};
}
function faceGroup(key){
 const group=bins.get(key);
 if(group&&typeof group[0]==='number'){
  for(let i=0;i<group.length;i++)group[i]=terrainFace(group[i]);
 }
 return group;
}
function cells(box,fn,size=binSize){
 const left=Math.floor(box[0]/size),right=Math.floor(box[2]/size),bottom=Math.floor(box[3]/size);
 for(let j=Math.floor(box[1]/size);j<=bottom;j++)for(let i=left;i<=right;i++)fn(i+j*65536);
}
function cross(a,b,x,z){return (b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0]);}
function inside(t,x,z){return cross(t.a,t.b,x,z)>=-1e-7&&cross(t.b,t.c,x,z)>=-1e-7&&cross(t.c,t.a,x,z)>=-1e-7;}
// Surveyed garden and terrace cells can contain hundreds of small planes.
// Lazily partition those cells. Each subcell retains the original face order,
// including both sides of a shared edge, for identical height and walk tests.
function terrainGroup(x,z){
 const bx=Math.floor(x/binSize),bz=Math.floor(z/binSize),group=faceGroup(bx+bz*65536);
 if(!group||group.length<64)return group;
 const left=bx*binSize,top=bz*binSize,size=binSize/4;
 if(!group.fine){
  const parts=Array.from({length:16},()=>[]);
  for(const tri of group){
   const [x0,z0,x1,z1]=tri.box,det=cross(tri.a,tri.b,tri.c[0],tri.c[1]);
   // inside() accepts barycentric weights down to -1e-7/det. Keep that
   // complete halo even on a slender face at the edge of a subcell.
   const margin=2e-7*Math.max(x1-x0,z1-z0)/det+1e-9;
   const col0=Math.max(0,Math.floor((x0-margin-left)/size)),col1=Math.min(3,Math.floor((x1+margin-left)/size));
   const row0=Math.max(0,Math.floor((z0-margin-top)/size)),row1=Math.min(3,Math.floor((z1+margin-top)/size));
   for(let row=row0;row<=row1;row++)for(let col=col0;col<=col1;col++)parts[4*row+col].push(tri);
  }
  group.fine=parts;
 }
 return group.fine[4*Math.floor((z-top)/size)+Math.floor((x-left)/size)];
}
function faceAt(x,z){
 const group=terrainGroup(x,z);
 if(group)for(let i=0;i<group.length;i++)if(inside(group[i],x,z))return group[i];
 return null;
}
function locate(x,z){
 if(!limits)return null;
 return faceAt(Math.max(limits[0],Math.min(limits[2],x)),Math.max(limits[1],Math.min(limits[3],z)));
}
function height(x,z){
 if(!limits)return 0;
 x=Math.max(limits[0],Math.min(limits[2],x));z=Math.max(limits[1],Math.min(limits[3],z));
 const t=faceAt(x,z);return t?t.dx*x+t.dz*z+t.constant:0;
}
// Keep one four-metre walking cell. Test each edge at its two extrema so the
// reduced list retains the original first-face rule even on a shared edge.
function prepareHeightCell(group){
 sampleFaces=[];
 const right=sampleX+4,bottom=sampleZ+4;
 for(const t of group||[]){
  let covers=true;
  function outside(a,b){
   const highX=b[1]<a[1]?right:sampleX,highZ=b[0]>a[0]?bottom:sampleZ;
   if(cross(a,b,highX,highZ)<-1e-7)return true;
   const lowX=b[1]<a[1]?sampleX:right,lowZ=b[0]>a[0]?sampleZ:bottom;
   if(cross(a,b,lowX,lowZ)<-1e-7)covers=false;
   return false;
  }
  if(outside(t.a,t.b)||outside(t.b,t.c)||outside(t.c,t.a))continue;
  if(covers){fullCell=t;break;}
  sampleFaces.push(t);
 }
}
function walkHeight(x,z){
 if(!limits)return 0;
 x=Math.max(limits[0],Math.min(limits[2],x));z=Math.max(limits[1],Math.min(limits[3],z));
 let t;
 if(x>=sampleX&&x<sampleX+4&&z>=sampleZ&&z<sampleZ+4){
  if(!sampleFaces)prepareHeightCell(terrainGroup(x,z));
  t=fullCell;for(const candidate of sampleFaces)if(inside(candidate,x,z)){t=candidate;break;}
 }else{
  sampleX=4*Math.floor(x/4);sampleZ=4*Math.floor(z/4);sampleFaces=fullCell=null;
  t=faceAt(x,z);
 }
 return t?t.dx*x+t.dz*z+t.constant:0;
}
function objectHeight(id,x,z){return id===1116&&Y.LaoziWestGate?Y.LaoziWestGate.datum(height):anchors.get(id)??height(x,z);}
// The public strip runs from the east forecourt to the closed bronze doors.
// The gate leaves and canopy piers lie beyond its inner and side limits.
const libraryEntryBounds=[29.42,148.65,44.20,156.35];
// World-space rim of the existing 3.4 by 1.2 metre Weili stone apron.
// The sloping green finish crosses its top; the land and basemap remain below it.
const weiliApronCut={bounds:[31.33046,-18.46155,34.80145,-17.04249],cutPolygons:[[
 [31.33046126,-18.23994286],[34.72323203,-18.46154158],
 [34.80144334,-17.26409309],[31.40867257,-17.04249437]
]]};
const [doorX,northZ,forecourtX,southZ]=libraryEntryBounds;
Y.LibraryEastEntry={bounds:libraryEntryBounds,walkArea:{pickId:1,ring:[
 [doorX,northZ],[forecourtX,northZ],[forecourtX,southZ],[doorX,southZ],[doorX,northZ]
]}};
// The level doorway of Shaoyuan 7 faces east. Its northern bypass meets the
// sloping campus-land surface at the two ends of the lower edge.
const porticoWorld=Y.ShaoyuanEastPortico?.world||(([x,z])=>[-320.2+z,324-x]);
const porticoPaving=.04;
const porticoRing=[[-8.5,3.41],[3.89,3.41],[3.89,1.73],[9.9,1.73],
 [9.9,6.5],[8.5,6.5],[8.5,5.52],[-8.5,5.52],[-8.5,3.41]];
function porticoTread(rows,i){
 if(Y.ShaoyuanEastPortico)return Y.ShaoyuanEastPortico.isTread(rows,i);
 if(rows[i+21]!==125||rows[i+20]!==10||Math.abs(rows[i+14]-324)>.001||
    Math.abs(Math.hypot(rows[i],rows[i+2])-17)>.001||Math.abs(rows[i+5]-.16)>.001||
    Math.abs(Math.hypot(rows[i+8],rows[i+10])-1)>.001)return -1;
 const tread=(5.02-(rows[i+12]+320.2))/.37,nearest=Math.round(tread);
 return nearest>=0&&nearest<4&&Math.abs(tread-nearest)<.001?nearest:-1;
}
function fitPorticoRamp(key,geometry,row){
 if(key===Y.ShaoyuanEastPortico?.rampKey)return Y.ShaoyuanEastPortico.fitRamp(key,geometry,row,height,objectHeight(125,row[12],row[14]));
 if(key!=='shaoyuan125-entry164-north-ramp'||row.length!==28||row[21]!==125||row[20]!==10)return null;
 const v=new Float32Array(geometry.v),anchor=objectHeight(125,row[12],row[14]);
 for(let i=0;i<v.length;i+=24){
  let changed=false;
  for(let j=i;j<i+24;j+=8){
   if(Math.abs(v[j+1])>.0001)continue;
   const x=row[0]*v[j]+row[8]*v[j+2]+row[12],z=row[2]*v[j]+row[10]*v[j+2]+row[14];
   v[j+1]+=height(x,z)+porticoPaving-anchor-row[13];changed=true;
  }
  if(changed){
   const edge=k=>[v[i+k]-v[i],v[i+k+1]-v[i+1],v[i+k+2]-v[i+2]];
   const n=Y.M.cross(edge(8),edge(16)),len=Math.hypot(...n);
   if(len)for(let j=i;j<i+24;j+=8)for(let k=0;k<3;k++)v[j+3+k]=n[k]/len;
  }
 }
 return {...geometry,v};
}
function fitPorticoSign(key,rows,i){
 if(rows[i+21]!==125||Math.abs(rows[i+14]-324)>.001)return false;
 const board=key==='box'&&rows[i+20]===6&&Math.abs(rows[i+12]+316.70)<.001&&Math.abs(rows[i+13]-3.65)<.001;
 const text=key==='plane'&&rows[i+20]===8&&Math.abs(rows[i+12]+316.58)<.001&&Math.abs(rows[i+13]-3.69)<.001;
 if(!board&&!text)return false;
 const width=board?7.80:7.16,ratio=width/Math.hypot(rows[i],rows[i+2]);
 rows[i]*=ratio;rows[i+2]*=ratio;rows[i+14]-=3.25;
 if(Y.ShaoyuanEastPortico){
  // Frontal plaque spans y=355–380 of the 900-pixel-wide completion photo.
  rows[i+13]=board?3.10:3.12;rows[i+5]*=.96;Y.ShaoyuanEastPortico.moveRow(rows,i);
 }
 if(board){rows.set(Y.M.color('#523936'),i+16);rows[i+20]=29;}
 return true;
}
Y.ShaoyuanPortico={walkArea:{pickId:125,ring:(Y.ShaoyuanEastPortico?.ring()||porticoRing).map(porticoWorld)},world:porticoWorld,
 paving:porticoPaving,tread:porticoTread,fitRamp:fitPorticoRamp};
function ground(x,z){return height(x,z)+(Y.Landscape42?.elevation(x,z)||0);}
// Navigable tops use the very same world triangles as the visible deck. Road
// joins share their exact terrain grade; tapered sides and coping do not admit a walker.
function deckTop(key){
 if(key.startsWith('weiming-bridge-bank-')&&key.endsWith('-dry'))return true;
 if(key===Y.LangrunNorthFootbridge?.deckKey||key===Y.ChangchunFootbridge?.deckKey)return true;
 if(/^alumnibridge1131-(?:deck|slope-(?:-1|1))$/.test(key))return true;
 if(key==='water280-flat-bridge-top'||key===Y.KangqiaoChannel?.deckKey)return true;
 return /^(?:weiming310-(?:deck|joint|approach)-(?!shell)|water3-bridge309-(?:top|joint)-|water358-crossing-top|site-walk-science3-(?:border|inset)$|047-(?:deck|approach|joints)$)/.test(key);}
// These canopy-model stems or buttresses intersect the two pond-side paving ribbons.
const fittedPathTrunks=new Set([800251,800486,800556,800589,813515,813588,814000,839260,839262,839264,839273,839280,839281,839282,839283,850085,850113,850123,850546,850547]);
let fittedPathSources=new Set();
function registerDecks(surfaceMesh){
 Y.CampusTerrain.westGate=surfaceMesh?.westGate;
 Y.CampusTerrain.openXiaojingPavilion=surfaceMesh?.openXiaojingPavilion===true;
 const guideMeshes=new WeakMap();
 Y.BridgeGuides?.install(surfaceMesh?.bridgeGuides,unpackWalkways,(source,x,z)=>{
  let mesh=guideMeshes.get(source);
  if(!mesh){mesh=indexWalkways(source);guideMeshes.set(source,mesh);}
  return floorInRange(mesh,x,z,0,mesh.indices.length,Infinity);
 });
 Y.CampusTerrain.buildingPorches=surfaceMesh?.buildingPorches||surfaceMesh?.langrunPorches||[];
 fittedPathSources=new Set(surfaceMesh?.fittedPathSources||[]);
 sculptedGround=(surfaceMesh?.sculpted||[]).map(source=>({...source,data:null}));
 fineWallBins.clear();wallBins.clear();wallRegions.clear();
 floorTiles=null;singleFloor=null;knownCourts=new Set();
 if(surfaceMesh?.version===2){
  const {tileSize,tiles,courtIds}=surfaceMesh;
  if(!Number.isSafeInteger(tileSize)||tileSize<walkBinSize||tileSize%walkBinSize)throw Error('Invalid campus walk tile size');
  walkTileSize=tileSize;floorTiles=new Map(tiles);knownCourts=new Set(courtIds);
 }else if(surfaceMesh){
  singleFloor={source:surfaceMesh};
  knownCourts=new Set((surfaceMesh.courts||[]).map(row=>row[0]));
 }
 const walls=surfaceMesh?.obstacles;legacyWalls=walls?.version===2?null:walls;
 if(walls?.version===2)for(const r of walls.regions){
  const entry={mesh:r.mesh};
  cells(r.bounds,key=>{let group=wallRegions.get(key);if(!group)wallRegions.set(key,group=[]);group.push(entry);},walkBinSize);
 }
}
function unpackWalkways(input){
 if(Array.isArray(input)){
  const indices=Uint32Array.from({length:input.length/3},(_,i)=>i);
  return {p:new Float32Array(input),indices,crossingEnd:input.crossingEnd??indices.length};
 }
 const {vertices,crossingEnd,indexCount}=input;
 if(input.version!==1||!Number.isSafeInteger(vertices)||vertices<0||!Number.isSafeInteger(indexCount)||
    indexCount%3!==0||!Number.isSafeInteger(crossingEnd)||crossingEnd%3!==0||crossingEnd<0||crossingEnd>indexCount)throw Error('Invalid campus walk mesh');
 const bytes=atob(input.payload),p=new Float32Array(vertices*3),bits=new Uint32Array(p.buffer),indices=new Uint32Array(indexCount);
 let pos=0,previous=0;
 function word(){
  let value=0;
  for(let shift=0;shift<=28&&pos<bytes.length;shift+=7){
   const n=bytes.charCodeAt(pos++);value|=(n&127)<<shift;if(n<128)return value>>>0;
  }
  throw Error('Truncated campus walk mesh');
 }
 for(let i=0;i<bits.length;i++)bits[i]=word()^(i>=3?bits[i-3]:0);
 for(let i=0;i<indexCount;i++){
  const n=word();previous+=(n>>>1)^-(n&1);
  if(previous<0||previous>=vertices)throw Error('Invalid campus walk vertex');
  indices[i]=previous;
 }
 if(pos!==bytes.length)throw Error('Unexpected campus walk data');
 return {p,indices,crossingEnd};
}
function indexWalls(mesh){
 const {p,indices}=unpackWalkways(mesh);
 const sameXZ=(a,b)=>p[a]===p[b]&&p[a+2]===p[b+2];
 for(let i=0;i<indices.length;i+=3){
  let a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3;
  // A vertical pair projects to one point, including on a rotated facade.
  if(sameXZ(b,c))[a,b,c]=[b,c,a];
  else if(sameXZ(c,a))[a,b,c]=[c,a,b];
  const vertical=sameXZ(a,b);
  if(vertical&&p[a+1]>p[b+1])[a,b]=[b,a];
  const box=[Math.min(p[a],p[b],p[c])-.3,Math.min(p[a+2],p[b+2],p[c+2])-.3,
   Math.max(p[a],p[b],p[c])+.3,Math.max(p[a+2],p[b+2],p[c+2])+.3];
  // Keep coordinate offsets. Allocate the three point views only when a body
  // actually touches this triangle's horizontal and vertical bounds.
  const tri={p,a,b,c,box,low:Math.min(p[a+1],p[b+1],p[c+1]),high:Math.max(p[a+1],p[b+1],p[c+1]),vertical,points:null};
  cells(box,key=>{let bin=wallBins.get(key);if(!bin)wallBins.set(key,bin=[]);bin.push(tri);},walkBinSize);
 }
}
function indexWalkways(source){
 const mesh=unpackWalkways(source),courtRanges=new Map(),walkBins=new Map();
 let end=mesh.indices.length;
 for(const [id,a,b] of [...source.courts||[]].reverse()){
  if(!Number.isInteger(id)||courtRanges.has(id)||!Number.isSafeInteger(a)||a%3||a<mesh.crossingEnd||a>=b||b!==end)throw Error('Invalid courtyard walk range');
  courtRanges.set(id,[a,b]);end=a;
 }
 mesh.pavingEnd=end;
 const {p,indices}=mesh;
 for(let i=0;i<indices.length;i+=3){
  const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3;
  const bounds=[Math.min(p[a],p[b],p[c]),Math.min(p[a+2],p[b+2],p[c+2]),
   Math.max(p[a],p[b],p[c]),Math.max(p[a+2],p[b+2],p[c+2])];
  cells(bounds,key=>{let bin=walkBins.get(key);if(!bin)walkBins.set(key,bin=[]);bin.push(i);},walkBinSize);
 }
 return {...mesh,courts:courtRanges,bins:walkBins,fine:new Map()};
}
function floorRegion(x,z){
 if(!floorTiles){
  if(singleFloor?.source)singleFloor=indexWalkways(singleFloor.source);
  return singleFloor;
 }
 const key=Math.floor(x/walkTileSize)+65536*Math.floor(z/walkTileSize);
 let region=floorTiles.get(key);
 if(region&&!region.bins){region=indexWalkways(region);floorTiles.set(key,region);}
 return region;
}
// Dense rock and stair meshes can put hundreds of triangles in one 4 m cell.
// Refine only visited dense cells, preserving the original triangle order.
function floorCandidates(mesh,x,z){
 const ix=Math.floor(x/walkBinSize),iz=Math.floor(z/walkBinSize),key=ix+65536*iz;
 const coarse=mesh.bins.get(key);
 if(!coarse||coarse.length<48)return coarse;
 let fine=mesh.fine.get(key);
 if(!fine){
  fine=Array.from({length:16},()=>[]);
  const {p,indices}=mesh,ox=ix*walkBinSize,oz=iz*walkBinSize;
  for(const i of coarse){
   const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3;
   // Include the same barycentric tolerance used by walkFloor at child edges.
   const bx=p[b]-p[a],cx=p[c]-p[a],bz=p[b+2]-p[a+2],cz=p[c+2]-p[a+2];
   const ex=(Math.abs(bx)+Math.abs(cx))*2e-7+1e-9,ez=(Math.abs(bz)+Math.abs(cz))*2e-7+1e-9;
   const x0=Math.max(0,Math.floor(Math.min(p[a],p[b],p[c])-ox-ex)),x1=Math.min(3,Math.floor(Math.max(p[a],p[b],p[c])-ox+ex));
   const z0=Math.max(0,Math.floor(Math.min(p[a+2],p[b+2],p[c+2])-oz-ez)),z1=Math.min(3,Math.floor(Math.max(p[a+2],p[b+2],p[c+2])-oz+ez));
   for(let v=z0;v<=z1;v++)for(let u=x0;u<=x1;u++)fine[v*4+u].push(i);
  }
  mesh.fine.set(key,fine);
 }
 return fine[(Math.floor(z)-iz*walkBinSize)*4+Math.floor(x)-ix*walkBinSize];
}
function floorInRange(mesh,x,z,start,end,ceiling){
 const group=floorCandidates(mesh,x,z);
 if(!group)return null;
 const {p,indices}=mesh;
 let best=null;
 for(const i of group){
  if(i<start)continue;if(i>=end)break;
  const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3;
  const bx=p[b]-p[a],bz=p[b+2]-p[a+2],cx=p[c]-p[a],cz=p[c+2]-p[a+2];
  const det=bx*cz-bz*cx;if(Math.abs(det)<1e-9)continue;
  const dx=x-p[a],dz=z-p[a+2],u=(dx*cz-dz*cx)/det,v=(bx*dz-bz*dx)/det;
  if(u>=-1e-7&&v>=-1e-7&&u+v<=1+1e-7){
   const y=p[a+1]+u*(p[b+1]-p[a+1])+v*(p[c+1]-p[a+1]);
   if(y<=ceiling)best=Math.max(best??-Infinity,y);
  }
 }
 return best;
}
function walkFloor(x,z,crossingOnly=false,ceiling=Infinity){
 const mesh=floorRegion(x,z);
 return mesh?floorInRange(mesh,x,z,0,crossingOnly?mesh.crossingEnd:mesh.pavingEnd,ceiling):null;
}
function unpackGround([count,encoded],Type){
 const bytes=atob(encoded),out=new Type(count);let off=0,previous=0;
 function word(){
  let result=0;
  for(let shift=0;shift<=28&&off<bytes.length;shift+=7){
   const b=bytes.charCodeAt(off++);result|=(b&127)<<shift;if(b<128)return result>>>0;
  }
  throw Error('Invalid sculpted ground word');
 }
 for(let i=0;i<count;){
  const n=word();
  if(n){previous+=(n>>>1)^-(n&1);out[i++]=previous;}
  else{
   const run=word();if(!run||i+run>count)throw Error('Invalid sculpted ground run');
   out.fill(previous,i,i+run);i+=run;
  }
 }
 if(off!==bytes.length)throw Error('Unexpected sculpted ground data');
 return out;
}
function sculptedFloor(x,z){
 for(const grid of sculptedGround){
  const gx=(x-grid.ox)/grid.step,gz=(z-grid.oz)/grid.step;
  if(gx<0||gz<0||gx>=grid.cols||gz>=grid.rows)continue;
  if(!grid.data){
   const edges=unpackGround(grid.boundary,Int32Array),boundary=new Map();
   for(let i=0;i<edges.length;){
    const cell=edges[i++],n=edges[i++],rings=[];
    for(let j=0;j<n;j++){const len=edges[i++];rings.push(edges.subarray(i,i+len));i+=len;}
    boundary.set(cell,rings);
   }
   const fine=unpackGround(grid.fine,Int32Array),refined=new Map();
   for(let i=0;i<fine.length;i+=26)refined.set(fine[i],fine.subarray(i+1,i+26));
   grid.data={heights:unpackGround(grid.heights,Int16Array),mask:atob(grid.mask),boundary,refined};
  }
  const ix=Math.floor(gx),iz=Math.floor(gz),cell=iz*grid.cols+ix;
  let u=gx-ix,v=gz-iz,width=grid.cols+1,offset=iz*width+ix,heights=grid.data.heights;
  const {mask,boundary,refined}=grid.data;
  if(!(mask.charCodeAt(cell>>>3)&(1<<(cell&7)))){
   const rings=boundary.get(cell);
   if(!rings||!rings.some(ring=>{
    for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2){
     if((ring[i+1]-ring[j+1])*(4096*u-ring[j])-(ring[i]-ring[j])*(4096*v-ring[j+1])<0)return false;
    }
    return true;
   }))continue;
  }
  const fine=refined.get(cell);
  if(fine){
   u*=4;v*=4;const i=Math.floor(u),j=Math.floor(v);
   heights=fine;width=5;offset=j*width+i;u-=i;v-=j;
  }
  const a=heights[offset],b=heights[offset+1],c=heights[offset+width],d=heights[offset+width+1];
  return (a+(u>=v?u*(b-a)+v*(d-b):v*(c-a)+u*(d-c)))/1000;
 }
 return null;
}
function hasCourt(id){return knownCourts.has(id);}
function courtFloor(id,x,z,ceiling=Infinity){
 if(!hasCourt(id))return null;
 const mesh=floorRegion(x,z),area=mesh?.courts.get(id);
 if(!area)return null;
 const water=mesh.courts.get(-id);
 if(water&&floorInRange(mesh,x,z,water[0],water[1],Infinity)!==null)return null;
 return floorInRange(mesh,x,z,area[0],area[1],ceiling);
}
function hasWalkWalls(x,z){
 const key=Math.floor(x/walkBinSize)+65536*Math.floor(z/walkBinSize);
 // The three excavations and museum are far apart. A first walk beside the
 // lake never decodes their walls. Each region is prepared once on first use.
 if(legacyWalls){indexWalls(legacyWalls);legacyWalls=null;}
 const regions=wallRegions.get(key);
 if(regions){for(const r of regions)if(r.mesh){indexWalls(r.mesh);r.mesh=null;}wallRegions.delete(key);}
 return wallBins.has(key);
}
function clipWall(points,h,above){
 const out=[];
 for(let i=0;i<points.length;i++){
  const a=points[i],b=points[(i+1)%points.length],keep=above?a[1]>=h:a[1]<=h;
  if(keep)out.push(a);
  if(keep!==(above?b[1]>=h:b[1]<=h)){
   const t=(h-a[1])/(b[1]-a[1]);out.push([a[0]+t*(b[0]-a[0]),h,a[2]+t*(b[2]-a[2])]);
  }
 }
 return out;
}
// At position t along a vertical triangle, the available heights interpolate
// from the two ends of its vertical edge to the height at the opposite tip.
// Intersect those two linear bounds with the body's height interval first.
function hitsVerticalWall(tri,x,z,low,high,radius){
 const {p,a,b,c}=tri,bottom=p[a+1],top=p[b+1],tip=p[c+1];
 let first=0,last=1;
 if(bottom>high)first=(bottom-high)/(bottom-tip);
 else if(tip>high)last=(high-bottom)/(tip-bottom);
 if(top<low)first=Math.max(first,(low-top)/(tip-top));
 else if(tip<low)last=Math.min(last,(top-low)/(top-tip));
 const dx=p[c]-p[a],dz=p[c+2]-p[a+2],px=x-p[a],pz=z-p[a+2];
 const t=Math.max(first,Math.min(last,(px*dx+pz*dz)/(dx*dx+dz*dz||1)));
 return (px-t*dx)**2+(pz-t*dz)**2<=radius*radius;
}
// Clip to the body's vertical interval before testing its footprint. A walker
// can pass underneath a landing while another can stand on the same triangle.
function wallHits(x,z,low,high,radius){
 if(!hasWalkWalls(x,z))return false;
 const ix=Math.floor(x/walkBinSize),iz=Math.floor(z/walkBinSize),key=ix+65536*iz;
 let group=wallBins.get(key);
 if(group.length>=64){
  let fine=fineWallBins.get(key);
  if(!fine){
   fine=Array.from({length:16},()=>[]);
   const ox=ix*walkBinSize,oz=iz*walkBinSize;
   for(const tri of group){const b=tri.box;
    const u0=Math.max(0,Math.floor(b[0])-ox),u1=Math.min(3,Math.floor(b[2])-ox);
    const v0=Math.max(0,Math.floor(b[1])-oz),v1=Math.min(3,Math.floor(b[3])-oz);
    for(let v=v0;v<=v1;v++)for(let u=u0;u<=u1;u++)fine[v*4+u].push(tri);
   }
   fineWallBins.set(key,fine);
  }
  group=fine[(Math.floor(z)-iz*walkBinSize)*4+Math.floor(x)-ix*walkBinSize];
 }
 for(const tri of group){
  const b=tri.box;if(tri.high<low||tri.low>high||x<b[0]||x>b[2]||z<b[1]||z>b[3])continue;
  if(tri.vertical){if(hitsVerticalWall(tri,x,z,low,high,radius))return true;continue;}
  let poly=tri.points;
  if(!poly){const {p,a,b,c}=tri;poly=tri.points=[p.subarray(a,a+3),p.subarray(b,b+3),p.subarray(c,c+3)];}
  if(tri.low<low)poly=clipWall(poly,low,true);
  if(tri.high>high)poly=clipWall(poly,high,false);
  let positive=false,negative=false;
  for(let i=0;i<poly.length;i++){
   const a=poly[i],c=poly[(i+1)%poly.length],dx=c[0]-a[0],dz=c[2]-a[2],px=x-a[0],pz=z-a[2];
   const t=Math.min(1,Math.max(0,(dx*px+dz*pz)/(dx*dx+dz*dz||1)));
   if((px-t*dx)**2+(pz-t*dz)**2<=radius*radius)return true;
   const side=dx*pz-dz*px;positive ||= side>1e-9;negative ||= side< -1e-9;
  }
  if(poly.length>=3&&positive!==negative)return true;
 }
 return false;
}
const museumConnector='history240-shell-history240-road-connector';
// The western display plate is one shared box. Register its own draw mesh
// so its original extent, material coordinates and outside datum survive.
const westPlateKey='weixiu-west-ground-plate';
const westPlate={x:-887.5,z:-170,width:745,depth:620,height:1.8};
function westPlateRow(rows){
 if(!rows)return -1;
 for(let i=0;i<rows.length;i+=28){
  if(rows[i+20]===13&&rows[i+21]===999999&&rows[i]===westPlate.width&&rows[i+10]===westPlate.depth&&
     rows[i+12]===westPlate.x&&rows[i+14]===westPlate.z&&Math.abs(rows[i+5]-westPlate.height)<.00001)return i;
 }
 return -1;
}
function emitWestPlate(engine,rows){
 const i=westPlateRow(rows);if(i<0)return;
 engine.add(westPlateKey,Y.Geo.box(),rows.slice(i,i+16),'#e2e3d8',rows.slice(i+20,i+24),rows.slice(i+24,i+28));
}
// The visible backing between the two mapped garden lawns does not carry
// a road mesh. Bring just the market approach onto the local terrain TIN.
// The surrounding four-metre strip ties back into the original flat plate.
const marketBed={left:-822,right:-799,north:-178,south:-126,shoulder:4};
function marketBedRing(margin){
 const {left,right,north,south}=marketBed,l=left-margin,r=right+margin,n=north-margin,s=south+margin;
 return [[l,n],[r,n],[r,s],[l,s],[l,n]];
}
function marketBedFaces(){
 const ring=marketBedRing(0),{left,right,north,south,shoulder}=marketBed;
 const result=[],sides=[new Map(),new Map(),new Map(),new Map()],visited=new Set();
 // Retain the exact breaks in slope, including where a TIN edge crosses the
 // boundary. Both the centre and adjoining shoulder share those vertices.
 cells([left,north,right,south],key=>{
  for(const t of faceGroup(key)||[]){
   if(visited.has(t))continue;
   visited.add(t);
   let poly=[t.c,t.b,t.a].map(([x,z])=>[x,0,z]);
   for(let i=1;i<ring.length&&poly.length;i++)poly=clipAgainst(poly,ring[i-1],ring[i]);
   if(poly.length<3)continue;
   const points=poly.map(([x,,z])=>[x,t.dx*x+t.dz*z+t.constant+.02,z]);
   for(const p of points){
    const [x,,z]=p;
    if(Math.abs(z-north)<1e-7)sides[0].set(x,p);
    if(Math.abs(x-right)<1e-7)sides[1].set(z,p);
    if(Math.abs(z-south)<1e-7)sides[2].set(-x,p);
    if(Math.abs(x-left)<1e-7)sides[3].set(-z,p);
   }
   for(let i=2;i<points.length;i++)result.push([points[0],points[i-1],points[i]]);
  }
 });
 const base=objectHeight(999999,westPlate.x,westPlate.z)-.20;
 const outside=([x,,z])=>[
  x+shoulder*(2*x-left-right)/(right-left),base,z+shoulder*(2*z-north-south)/(south-north)
 ];
 for(const side of sides){
  const pts=[...side.entries()].sort((a,b)=>a[0]-b[0]).map(([,p])=>p);
  for(let i=1;i<pts.length;i++){
   const a=pts[i-1],b=pts[i],c=outside(b),d=outside(a);
   result.push([a,b,c],[a,c,d]);
  }
 }
 return result;
}
function westPlateMesh(){
 const {x,z,width,depth}=westPlate,right=x+width/2;
 const lawn=Y.CAMPUS.features.find(f=>f.properties.id==='way/849765905');
 const ring=lawn.geometry.coordinates[0],low=[];
 for(let i=1;i<ring.length;i++){
  const a=ring[i-1],b=ring[i];if(a[0]<=right)low.push(a);
  if((a[0]<right)!==(b[0]<right)){
   const t=(right-a[0])/(b[0]-a[0]);low.push([right,a[1]+(b[1]-a[1])*t]);
  }
 }
 low.push(low[0]);
 const rect=[[x-width/2,z-depth/2],[right,z-depth/2],[right,z+depth/2],[x-width/2,z+depth/2],[x-width/2,z-depth/2]];
 const sink=Math.max(0,objectHeight(999999,x,z)),floor=.5-sink/westPlate.height;
 const g=new Y.Geo.Geometry(),box=Y.Geo.box().v;
 // Three outer walls and the original underside retain their exact corners.
 for(let i=0;i<box.length;i+=24){if(box[i+3]<.9&&box[i+4]<.9)g.v.push(...box.slice(i,i+24));}
 const local=(p,y)=>[(p[0]-x)/width,y,(p[1]-z)/depth];
 for(const [rings,y] of [[[rect,low,marketBedRing(marketBed.shoulder)],.5],[[low],floor]]){
  for(const tri of Y.Footprints.capTriangles(rings)){
   const pts=tri.map(p=>local(p,y));
   g.tri(...pts,pts.map(v=>[v[0]+.5,.5-v[2]]));
  }
 }
 for(const face of marketBedFaces()){
  const pts=face.map(([wx,wy,wz])=>local([wx,wz],.5+(wy-(sink-.20))/westPlate.height));
  g.tri(...pts,pts.map(v=>[v[0]+.5,.5-v[2]]));
 }
 const edges=[],sign=Y.Footprints.area(low)>0;
 for(let i=1;i<low.length;i++){
  let a=low[i-1],b=low[i];
  if(a[0]===right&&b[0]===right){edges.push(a,b);continue;}
  if(!sign)[a,b]=[b,a];
  g.quad(local(a,.5),local(a,floor),local(b,floor),local(b,.5));
 }
 // The mapped lawn reaches the eastern edge of this plate in one interval.
 // Close all three lengths of its outer face at the matching top heights.
 if(edges.length!==2)throw Error('Review the Weixiu garden boundary at the west plate edge');
 const east=[rect[1],...edges.sort((a,b)=>a[1]-b[1]),rect[2]];
 for(let i=1;i<east.length;i++){
  const a=east[i],b=east[i-1],top=i===2?floor:.5;
  const pts=[local(a,-.5),local(b,-.5),local(b,top),local(a,top)];
  const uv=pts.map(p=>[.5-p[2],p[1]+.5]);
  g.tri(pts[0],pts[1],pts[2],uv.slice(0,3));
  g.tri(pts[0],pts[2],pts[3],[uv[0],uv[2],uv[3]]);
 }
 return {v:new Float32Array(g.v),detailWidth:0};
}
function exposeWeixiuBed(vertices){
 const pond=Y.CAMPUS.features.find(f=>f.properties.id==='way/1030346272');if(!pond)return vertices;
 const cutPolygons=Y.Footprints.capTriangles(pond.geometry.coordinates).map(tri=>tri.reverse());
 return excavate(vertices,{bounds:pond.properties.bounds,cutPolygons});
}
const sportsEntryApron='043-road-entry-paving';
const shaoyuanCourtApron='061-entrance-approach-paving';
function isSurface(key){
 if(key==='water-3'&&Y.LangrunWestBank)return true;
 if(Y.YingjiePlazaGround?.handles(key))return true;
 if(key===Y.LinhuCourt?.oldCourtKey)return true;
 if(key===Y.YingjieEntranceFront?.apronKey||key===Y.NongyuanNorthArrival?.pavingKey)return true;
 if(Y.JianEastGround?.handles(key))return true;
 if(key===sportsEntryApron||key===shaoyuanCourtApron)return true;
 if(Y.LiushuiSouthGround?.handles(key))return true;
 if(Y.AcademicYardBoundaries?.handles(key)||Y.WusiFieldEntry?.handles(key))return true;
 if(key===westPlateKey||Y.ZhihuaEastCourt?.handles(key)||Y.JiayuanPlazaFocus?.handles(key))return true;
 // The broad mapped climbing apron slopes down toward the lakeside path.
 // Equipment and its landing mat keep their independent level platform.
 return key===Y.MinghePond?.bankKey||key==='water278-submerged-side'&&!!Y.KangqiaoChannel||key===museumConnector||key==='museum-plaza-bedding'||Y.QianlongStele?.isSurface(key)||key.startsWith('langrun-crossing-')||key==='langrun-bridge-balustrades'||key==='langrun-bridge-paving-joints'||key==='sport-177'||key==='teaching-court-bed-soil-upper'||key==='teaching-court-upper-lawn'||key.startsWith('heritage31-stone-paving307-')||/^(?:ground-plate-|geographic-basemap|campus-land|mapped-green|roads-pond|footpaths-pond|road-plazas|water-edge|route-|lawn-|site-verge-|site-walk-|site-steps-|yannan319-|sports36-apron|weiming310-|water3-bridge309-|water358-crossing-|water3.*approach|water392.*approach|water(?:244|275|278|280|358|866)-ground-section|honghu242-natural-bank|water(?:275|278)-natural-bank)/.test(key);
}
// Ground material 0 projects its texture from positions and normals. Its
// registered island-floor weight also depends only on position, so the
// original per-triangle UV seams need no duplicate render vertices.
function metricGround(key,rows){
 const owner=key==='island42-relief'?849:key==='xiaojing42-hill-pond-ground-cut-3'?390:null;
 return owner!==null&&rows.length===28&&rows[20]===0&&rows[21]===owner&&rows[22]===0;
}
// The painted iron uses metric projection for its finish. No pass reads
// authored corner UVs for these static material-29 panels.
function metricRail(key,rows){
 if(key!=='north336-rail-panel'||!rows.length||rows.length%28)return false;
 for(let i=0;i<rows.length;i+=28)if(rows[i+20]!==29||rows[i+21]!==0||rows[i+22]!==0)return false;
 return true;
}
// These three clipped Huaixin Building roofs contain default per-triangle UV
// seams. Ceramic material 25 shades the original position/normal projection.
const huaixinRoofs=new Set(['huaixin46-second-through-hall-roof','huaixin46-west-covered-gallery-roof','huaixin46-internal-low-links-roof']);
function metricRoof(key,rows){
 return huaixinRoofs.has(key)&&rows.length===28&&rows[20]===25&&rows[21]===23&&rows[22]===0;
}
function usesMetricCorners(key,rows){
 return metricGround(key,rows)||metricRail(key,rows)||metricRoof(key,rows);
}
// The old island mesh has its own sculpted banks and a single lake datum.
 // Apply only the registered local change. Roads and other surfaces already
 // consume the same TIN through warp(). The gradient transforms the normal.
function fitIslandSoil(v){
 const {bounds:[left,top,right,bottom],baseCM}=islandGrade,base=baseCM/100;
 for(let i=0;i<v.length;i+=8){
  const x=v[i],z=v[i+2];
  if(x<left||x>right||z<top||z>bottom)continue;
  const t=faceAt(x,z);
  if(!t)continue;
  const dy=t.dx*x+t.dz*z+t.constant-base;
  if(dy)v[i+1]+=dy;
  if(t.dx||t.dz){
   const y=v[i+4],nx=v[i+3]-t.dx*y,nz=v[i+5]-t.dz*y,length=Math.hypot(nx,y,nz);
   if(length){v[i+3]=nx/length;v[i+4]=y/length;v[i+5]=nz/length;}
  }
 }
}
function metricDrawMesh(geometry,key){
 const v=new Float32Array(geometry.v);
 if(key==='island42-relief'&&islandGrade){
  fitIslandSoil(v);
  Y.IslandEntrySteps?.fitSoil(v);
 }
 if(key==='island42-relief'&&islandFloor){
  const {origin,step,columns,rows,weights}=islandFloor;
  if(columns<2||rows<2||!(step>0)||weights.length!==columns*rows)throw Error('Invalid island ground cover');
  const cover=Uint8Array.from(weights,c=>parseInt(c,16));
  for(let i=0;i<v.length;i+=8){
   const x=Math.max(0,Math.min(columns-1,(v[i]-origin[0])/step)),z=Math.max(0,Math.min(rows-1,(v[i+2]-origin[1])/step));
   const col=Math.min(columns-2,Math.floor(x)),row=Math.min(rows-2,Math.floor(z)),at=row*columns+col;
   const fx=x-col,fz=z-row;
   const a=cover[at]+fx*(cover[at+1]-cover[at]),b=cover[at+columns]+fx*(cover[at+columns+1]-cover[at+columns]);
   v[i+6]=(a+fz*(b-a))/15;v[i+7]=-16;
  }
 }else if(key===Y.HonghuFloor?.hillKey){
  Y.PavilionNorthTerrace?.fitGround(v,geometry.indices);
  for(let i=0;i<v.length;i+=8){
   const x=v[i],z=v[i+2];
   // Interpolate metre coordinates. Interpolating soil weights instead stretches
   // the boundaries along the long native triangles of this radial hillside.
   if(x>-316&&x<-276&&z>-351&&z<-310){
    const [uphill,right]=Y.HonghuFloor.local(x,z);v[i+6]=uphill;v[i+7]=right-128;
   }else{v[i+6]=0;v[i+7]=0;}
  }
 }else for(let i=6;i<v.length;i+=8){v[i]=0;v[i+1]=0;}
 return {...geometry,v};
}
// The mapped asphalt and stone ribbons are single world-space meshes. Subtract
// only the footprint where their final graded faces are within 12 mm of one another.
function trimAsphalt(road,stone){
 const grid=new Map(),cell=12,minArea=.0001;
 function bounds(p){
  const [a,b,c]=p;
  return [Math.min(a[0],b[0],c[0]),Math.min(a[2],b[2],c[2]),
          Math.max(a[0],b[0],c[0]),Math.max(a[2],b[2],c[2])];
 }
 function eachCell(box,visit){
  for(let x=Math.floor(box[0]/cell);x<=Math.floor(box[2]/cell);x++)
   for(let z=Math.floor(box[1]/cell);z<=Math.floor(box[3]/cell);z++)visit(x+z*65536);
 }
 function area(p){
  let twice=0;
  for(let i=2;i<p.length;i++)
   twice+=(p[i-1][0]-p[0][0])*(p[i][2]-p[0][2])-(p[i-1][2]-p[0][2])*(p[i][0]-p[0][0]);
  return twice*.5;
 }
 function triangle(v,i){return [v.subarray(i,i+8),v.subarray(i+8,i+16),v.subarray(i+16,i+24)];}
 for(let i=0;i<stone.v.length;i+=24){
  const points=triangle(stone.v,i),det=2*area(points);
  if(Math.abs(det)<=2e-8)continue;
  const [a,b,c]=points,dx=((b[1]-a[1])*(c[2]-a[2])-(c[1]-a[1])*(b[2]-a[2]))/det,
        dz=((b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]))/det;
  const planes=points.map((p,j)=>{
   const q=points[(j+1)%3],nx=(p[2]-q[2])*Math.sign(det),nz=(q[0]-p[0])*Math.sign(det);
   return v=>nx*(v[0]-p[0])+nz*(v[2]-p[2]);
  });
  const offset=v=>(v[1]-a[1])-dx*(v[0]-a[0])-dz*(v[2]-a[2]);
  planes.push(v=>.012-offset(v),v=>.012+offset(v));
  const face={box:bounds(points),planes};
  eachCell(face.box,key=>{if(!grid.has(key))grid.set(key,[]);grid.get(key).push(face);});
 }
 function subtract(poly,planes){
  let inner=poly;
  const outside=[];
  for(const plane of planes){
   const d=inner.map(plane);
   if(d.every(v=>v<=0))return [poly];
   if(d.every(v=>v>=0))continue;
   const keep=[],reject=[];
   for(let j=0;j<inner.length;j++){
    const k=(j+inner.length-1)%inner.length,a=inner[k],b=inner[j];
    if(d[k]*d[j]<0){
     const t=d[k]/(d[k]-d[j]),v=Array.from(a,(n,l)=>n+t*(b[l]-n));
     keep.push(v);reject.push(v);
    }
    if(d[j]>=0)keep.push(b);
    if(d[j]<=0)reject.push(b);
   }
   if(Math.abs(area(reject))>1e-8)outside.push(reject);
   inner=keep;
  }
  return Math.abs(area(inner))>minArea?outside:[poly];
 }
 // Copy unchanged Float32 runs verbatim, including their original draw order.
 const chunks=[];let start=0,length=0;
 function append(v){chunks.push(v);length+=v.length;}
 for(let i=0;i<road.v.length;i+=24){
  const tri=triangle(road.v,i);
  if(Math.abs(area(tri))<=1e-8)continue;
  const box=bounds(tri),near=new Set();
  eachCell(box,key=>{for(const f of grid.get(key)||[])near.add(f);});
  let polygons=[tri];
  for(const f of near){
   const [x,z,u,v]=f.box;
   if(x>=box[2]||z>=box[3]||u<=box[0]||v<=box[1])continue;
   polygons=polygons.flatMap(p=>subtract(p,f.planes));
   if(!polygons.length)break;
  }
  if(polygons.length===1&&polygons[0]===tri)continue;
  append(road.v.subarray(start,i));start=i+24;
  for(const p of polygons)for(let k=2;k<p.length;k++){
   const face=[p[0],p[k-1],p[k]];
   if(Math.abs(area(face))>1e-8)for(const v of face)append(v);
  }
 }
 if(!chunks.length)return road;
 append(road.v.subarray(start));
 const v=new Float32Array(length);let at=0;
 for(const chunk of chunks){v.set(chunk,at);at+=chunk.length;}
 return {...road,v};
}
function clipAgainst(poly,a,b){
 const out=[];let p=poly[poly.length-1],pv=cross(a,b,p[0],p[2]);if(Math.abs(pv)<1e-8)pv=0;
 for(const q of poly){
  let qv=cross(a,b,q[0],q[2]);if(Math.abs(qv)<1e-8)qv=0;
  if((pv>0&&qv<0)||(pv<0&&qv>0)){
   const f=pv/(pv-qv);out.push(p.map((val,k)=>val+(q[k]-val)*f));
  }
  if(qv>=0)out.push(q);
  p=q;pv=qv;
 }
 return out;
}
// Subtract only the portion that has positive area inside a convex strip.
// In particular a large triangle can cover a whole strip with all vertices outside.
function outsideStrip(poly,ring){
 let core=poly;const pieces=[];
 for(let i=0;i<ring.length&&core.length>=3;i++){
  const a=ring[i],b=ring[(i+1)%ring.length];
  pieces.push(clipAgainst(core,b,a));core=clipAgainst(core,a,b);
 }
 const area=(a,b,c)=>(b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]);
 if(!core.some((v,i)=>i>1&&Math.abs(area(core[0],core[i-1],v))>1e-8))return [poly];
 return pieces.filter(p=>p.some((v,i)=>i>1&&Math.abs(area(p[0],p[i-1],v))>1e-8));
}
// The dry east-bank footway meets the level Xiaoping slab obliquely. Keep
// its ribbon UVs and original plan edges, level the terminal metre, trim
// the southern overlap, and close only the triangle between the northern tips.
function fitXiaopingBank(src){
 const road=Y.CAMPUS.features.find(f=>f.properties.id==='way/876428133');
 const bridge=Y.CAMPUS.features.find(f=>f.properties.id==='way/970687416');
 if(!road||!bridge)return src;
 const [a,b]=bridge.geometry.coordinates,from=road.geometry.coordinates.at(-2);
 const length=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/length,dz=(b[1]-a[1])/length;
 const point=(s,u)=>[a[0]+s*dx-u*dz,a[1]+s*dz+u*dx];
 const along=p=>(p[0]-a[0])*dx+(p[2]-a[1])*dz;
 const half=bridge.properties.width/2,board=[point(0,-half),point(length,-half),point(length,half),point(0,half)];
 const section=[point(-1.50,-2.2),point(.55,-2.2),point(.55,2.2),point(-1.50,2.2)];
 const left=point(-.53,2.2),right=point(-.53,-2.2),out=[];let start=0;
 // The baked stone top has an identity instance with the owner datum at its world origin.
 const top=objectHeight(298,0,0)+(Y.Water280?.H.deck??.12);
 function append(poly,graded){
  for(let j=2;j<poly.length;j++){
   const t=[poly[0],poly[j-1],poly[j]].map(p=>p.slice());
   if(graded){
    for(const p of t){const w=Math.max(0,Math.min(1,(along(p)+1.50)/.97));p[1]+=(top-p[1])*w;}
    const normal=Y.M.cross(Y.M.sub(t[1].slice(0,3),t[0].slice(0,3)),Y.M.sub(t[2].slice(0,3),t[0].slice(0,3)));
    const n=Math.hypot(...normal);if(n<1e-9)continue;
    for(const p of t)for(let k=0;k<3;k++)p[3+k]=normal[k]/n;
   }
   out.push(...t[0],...t[1],...t[2]);
  }
 }
 for(let i=0;i<src.length;i+=24){
  if(Math.max(src[i],src[i+8],src[i+16])<a[0]-3||Math.min(src[i],src[i+8],src[i+16])>a[0]+3||
     Math.max(src[i+2],src[i+10],src[i+18])<a[1]-3||Math.min(src[i+2],src[i+10],src[i+18])>a[1]+3)continue;
  const tri=[0,8,16].map(j=>Array.from(src.subarray(i+j,i+j+8))),rest=outsideStrip(tri,section);
  if(rest.length===1&&rest[0]===tri)continue;
  for(let k=start;k<i;k++)out.push(src[k]);start=i+24;
  for(const poly of rest)append(poly,false);
  let core=tri;for(let k=0;k<4&&core.length;k++)core=clipAgainst(core,section[k],section[(k+1)%4]);
  if(!core.length)continue;
  append(clipAgainst(core,right,left),true);
  const end=clipAgainst(core,left,right);
  if(end.length>=3)for(const poly of outsideStrip(end,board))append(poly,true);
 }
 if(!start)return src;
 for(let k=start;k<src.length;k++)out.push(src[k]);
 const roadLength=Math.hypot(a[0]-from[0],a[1]-from[1]),w=road.properties.width/(2*roadLength);
 const tip=[a[0]-(a[1]-from[1])*w,a[1]+(a[0]-from[0])*w];
 for(const [x,z] of [a,tip,point(0,half)])out.push(x,top,z,0,1,0,0,0);
 return new Float32Array(out);
}
function excavate(src,court){
 const [x0,z0,x1,z1]=court.bounds,changed=[];
 let from=0;
 for(let i=0;i<src.length;i+=24){
  if(Math.max(src[i],src[i+8],src[i+16])<x0||Math.min(src[i],src[i+8],src[i+16])>x1||
     Math.max(src[i+2],src[i+10],src[i+18])<z0||Math.min(src[i+2],src[i+10],src[i+18])>z1)continue;
  const original=[0,8,16].map(k=>Array.from(src.subarray(i+k,i+k+8)));
  let pieces=[original];
  for(const ring of court.cutPolygons)pieces=pieces.flatMap(piece=>outsideStrip(piece,ring));
  if(pieces.length===1&&pieces[0]===original)continue;
  if(i>from)changed.push(src.subarray(from,i));
  const clipped=[];
  for(const p of pieces)for(let j=2;j<p.length;j++)clipped.push(...p[0],...p[j-1],...p[j]);
  if(clipped.length)changed.push(clipped);from=i+24;
 }
 if(!from)return src;
 changed.push(src.subarray(from));const out=new Float32Array(changed.reduce((n,s)=>n+s.length,0));
 let off=0;for(const part of changed){out.set(part,off);off+=part.length;}return out;
}
// OSM parking ways 1101754976 (Dezhai) and 1153752216 (eastern campus).
// The registered winter World Imagery shows parked cars and hardstanding in
// both rings. Use the road finish as a display approximation; keep the
// eastern footway independent and follow the same terrain triangles as soil.
function mappedParkingSurfaces(src){
 const features=Y.CAMPUS?.features;
 if(!features||!Y.Geo?.polygon)return src;
 const sites=[
  {street:28,ring:[[-289.416,-287.268],[-288.554,-266.183],[-246.296,-267.093],[-247.150,-287.890]]},
  {street:496,walk:552,ring:[[418.060,-71.340],[423.586,-3.908],[411.894,-5.507],[408.085,-66.665],[410.929,-75.881]]}
 ];
 const parts=[src];
 for(const site of sites){
  const road=features.find(f=>f.properties.pickId===site.street);
  if(!road)continue;
  // A partial or elevated road mesh does not own this ground. Recognize
  // the original adjoining street before appending its parking surface.
  const ribbon=Float32Array.from(Y.Geo.ribbon(road.geometry.coordinates,road.properties.width,.12).v);
  const match=[0,1,2,8,9,10,16,17,18];
  let found=false;
  for(let i=0;i<src.length&&!found;i+=24)found=match.every(k=>src[i+k]===ribbon[k]);
  if(!found)continue;
  let paving=Float32Array.from(Y.Geo.polygon(site.ring,.055).v);
  if(site.walk){
   const walk=features.find(f=>f.properties.pickId===site.walk);
   if(!walk)continue;
   const strip=Y.Geo.ribbon(walk.geometry.coordinates,walk.properties.width,.12).v,cutPolygons=[];
   for(let i=0;i<strip.length;i+=24)cutPolygons.push([16,8,0].map(j=>[strip[i+j],strip[i+j+2]]));
   const xs=site.ring.map(p=>p[0]),zs=site.ring.map(p=>p[1]);
   paving=excavate(paving,{bounds:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],cutPolygons});
  }
  parts.push(paving);
 }
 if(parts.length===1)return src;
 const out=new Float32Array(parts.reduce((n,part)=>n+part.length,0));
 let offset=0;for(const part of parts){out.set(part,offset);offset+=part.length;}
 return out;
}
// The west arm of Nongyuan North Road was shortened at Wusi Road. Its far
// corners still reach Nongyuan West Road, but its asphalt is in the separate
// junction-approach mesh. Accept only the two actual, level replacement faces.
function nongyuanWestArm(ribbon,approaches){
 if(!approaches)return null;
 const read=(v,i)=>[Math.fround(v[i]),Math.fround(v[i+2])];
 const [a,b,c,d]=[0,8,16,40].map(i=>read(ribbon,i));
 const same=(p,q)=>p[0]===q[0]&&p[1]===q[1];
 function onSide(q,s,e){
  const dx=e[0]-s[0],dz=e[1]-s[1],length2=dx*dx+dz*dz;
  const along=(q[0]-s[0])*dx+(q[1]-s[1])*dz;
  return along>0&&along<length2&&Math.abs(cross(s,e,...q))<.00005*Math.sqrt(length2);
 }
 const v=approaches.v;
 for(let i=0;i+48<=v.length;i+=24){
  const [l,endLeft,endRight,secondL,secondEndRight,r]=[0,8,16,24,32,40].map(j=>read(v,i+j));
  if(!same(endLeft,b)||!same(endRight,c)||!same(secondEndRight,c)||!same(l,secondL))continue;
  if(!onSide(l,a,b)||!onSide(r,d,c))continue;
  if([0,8,16,24,32,40].every(k=>Math.fround(v[i+k+1])===ribbon[1]))return [r,c,b,l];
 }
 return null;
}
// Mapped streets each carry a ribbon to the shared node. Through lanes therefore
// cover the ends of the side streets (or one another at a four-way crossing).
// Keep the existing footprint and interpolated surface attributes. A bridge,
// missing street arm or partial excavation leaves the crossing alone. Separate
// footway draws never take ownership of an asphalt surface.
function mappedStreetCuts(src,approaches){
 if(!Y.CAMPUS?.features||!Y.Geo?.ribbon)return null;
 const faceKey=(v,i)=>[0,8,16].map(j=>v[i+j]+','+v[i+j+1]+','+v[i+j+2]).join('/');
 const faces=new Map();
 for(let i=0;i<src.length;i+=24){
  const key=faceKey(src,i);
  faces.set(key,faces.has(key)?-1:i);
 }
 const nodes=new Map();
 for(const {properties:p,geometry:g} of Y.CAMPUS.features){
  if(p.kind!=='road'||g.type!=='LineString')continue;
  const tags=p.tags||{},points=g.coordinates;
  if(['footway','path','steps'].includes(tags.highway))continue;
  const ordinary=['residential','service'].includes(tags.highway)&&!tags.bridge&&!tags.tunnel&&!tags.layer;
  const v=ordinary?new Float32Array(Y.Geo.ribbon(points,p.width,.12).v):null;
  for(let j=1;j<points.length;j++){
   const a=points[j-1],b=points[j],offset=(j-1)*48;
   let arm=null,farArm=null;
   if(v){
    const ids=[faces.get(faceKey(v,offset)),faces.get(faceKey(v,offset+24))];
    if(ids.every(i=>i>=0)){
     const ring=[40,16,8,0].map(k=>[v[offset+k],v[offset+k+2]]);
     if(ring.every((q,n)=>cross(q,ring[(n+1)%4],...ring[(n+2)%4])>0))
      arm={ids,ring,width:p.width,id:p.pickId,segment:j};
    }else if(p.pickId===87&&j===1&&ids.every(i=>i===undefined)){
     const ring=nongyuanWestArm(v,approaches);
     if(ring)farArm={ids:[],ring,width:p.width,id:p.pickId,segment:j};
    }
   }
   for(const q of [a,b]){
    const key=String(q);
    if(!nodes.has(key))nodes.set(key,[]);
    nodes.get(key).push(arm||(q===b?farArm:null));
   }
  }
 }
 const clips=new Map();
 for(const arms of nodes.values()){
  if(arms.length<2||arms.some(a=>!a))continue;
  // The wider street owns the crossing. Stable map order breaks equal-width ties.
  arms.sort((a,b)=>b.width-a.width||a.id-b.id||a.segment-b.segment);
  for(let i=1;i<arms.length;i++){
   const arm=arms[i];
   for(const owner of arms.slice(0,i)){
    // Consecutive quads of the same ribbon already share their end edge.
    if(owner.id===arm.id&&Math.abs(owner.segment-arm.segment)<=1)continue;
    for(const face of arm.ids){
     if(!clips.has(face))clips.set(face,[]);
     clips.get(face).push(owner.ring);
    }
   }
  }
 }
 return clips;
}
// The mapped shot-put sector has its own surface at the same height as the turf.
// Remove the covered portion in the turf's local frame, retaining its rim and UVs.
function stadiumInfield(geometry,row){
 const sector=Y.CAMPUS.features.find(f=>f.properties.pickId===759&&f.properties.tags?.athletics==='shot_put');
 if(!sector||row.length!==28||row[21]!==248)return geometry;
 const det=row[0]*row[10]-row[2]*row[8];
 const ring=sector.geometry.coordinates[0].slice(0,-1).map(([x,z])=>{
  const dx=Math.fround(x)-row[12],dz=Math.fround(z)-row[14];
  return [(row[10]*dx-row[8]*dz)/det,(row[0]*dz-row[2]*dx)/det];
 });
 if(cross(ring[0],ring[1],...ring[2])<0)ring.reverse();
 const src=new Float32Array(geometry.v),out=[];
 const area=(a,b,c)=>(b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]);
 for(let i=0;i<src.length;i+=24){
  const triangle=[0,8,16].map(j=>Array.from(src.subarray(i+j,i+j+8)));
  let core=triangle;const pieces=[];
  for(let j=0;j<ring.length&&core.length>=3;j++){
   const a=ring[j],b=ring[(j+1)%ring.length];
   pieces.push(clipAgainst(core,b,a));core=clipAgainst(core,a,b);
  }
  // Leave triangles disjoint from the sector bit-for-bit intact.
  if(!core.some((v,j)=>j>1&&Math.abs(area(core[0],core[j-1],v))>1e-8)){
   out.push(...triangle[0],...triangle[1],...triangle[2]);continue;
  }
  for(const poly of pieces)for(let j=2;j<poly.length;j++)
   if(Math.abs(area(poly[0],poly[j-1],poly[j]))>1e-8)out.push(...poly[0],...poly[j-1],...poly[j]);
 }
 return {...geometry,v:new Float32Array(out)};
}
// Each dressed fieldstone has its own closed triangle fan. Its rim and crown
// are continuous, while the mortar and the next stone have separate normals.
// A shared rim coordinate also lets the prepared mesh index the original fan.
function dressWallStones(v){
 const same=(a,b)=>v[a]===v[b]&&v[a+1]===v[b+1]&&v[a+2]===v[b+2];
 let faces=new Float64Array(96);
 function normal(i,x,y,z){
  const length=Math.hypot(x,y,z);
  if(length){v[i+3]=x/length;v[i+4]=y/length;v[i+5]=z/length;}
 }
 for(let start=0;start<v.length;){
  let end=start+24;
  while(end<v.length&&same(start,end))end+=24;
  const count=(end-start)/24;
  if(count<3)throw Error('Incomplete Yannan fieldstone fan');
  if(faces.length<count*3)faces=new Float64Array(count*3);
  let sx=0,sy=0,sz=0;
  for(let j=0;j<count;j++){
   const i=start+24*j,ax=v[i+8]-v[i],ay=v[i+9]-v[i+1],az=v[i+10]-v[i+2];
   const bx=v[i+16]-v[i],by=v[i+17]-v[i+1],bz=v[i+18]-v[i+2];
   const x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx;
   faces[j*3]=x;faces[j*3+1]=y;faces[j*3+2]=z;sx+=x;sy+=y;sz+=z;
  }
  const forward=same(start+16,start+24+8);
  for(let j=0;j<count;j++){
   const i=start+24*j,h=j*3,prev=3*((j+count-1)%count),next=3*((j+1)%count);
   const a=forward?prev:next,b=forward?next:prev;
   normal(i,sx,sy,sz);
   normal(i+8,faces[h]+faces[a],faces[h+1]+faces[a+1],faces[h+2]+faces[a+2]);
   normal(i+16,faces[h]+faces[b],faces[h+1]+faces[b+1],faces[h+2]+faces[b+2]);
   // X runs from the crown to the perimeter on either winding.
   v[i+6]=0;v[i+7]=0;v[i+14]=1;v[i+15]=0;v[i+22]=1;v[i+23]=0;
  }
  start=end;
 }
 return v;
}
// The museum ribbon starts inside the level apron and ends at the pond path.
function museumPathGrade(src){
 const x=src[0],z=src[2],vx=src[8]-x,vz=src[10]-z,length=Math.hypot(vx,vz);
 const dx=vx/length,dz=vz/length;
 const distance=(px,pz)=>(px-x)*dx+(pz-z)*dz;
 // Keep the first metre level across the skewed joint. The next three metres
 // blend its small foundation offset into the existing continuous terrain.
 const cuts=[1,4].map(at=>{
  const p=[x+at*dx,z+at*dz];
  return [p,[p[0]+dz,p[1]-dx]];
 });
 const v=[];
 for(let i=0;i<src.length;i+=24){
  let remaining=[0,8,16].map(k=>Array.from(src.subarray(i+k,i+k+8)));
  for(const [a,b] of cuts){
   if(!remaining.length)break;
   const before=clipAgainst(remaining,b,a);
   append(before);remaining=clipAgainst(remaining,a,b);
  }
  append(remaining);
 }
 function append(poly){
  for(let i=1;i+1<poly.length;i++)v.push(...poly[0],...poly[i],...poly[i+1]);
 }
 // The ribbon end is square to the path, but the stone apron crosses it
 // obliquely. Fill only the triangle between the exposed corner and the
 // apron edge. Keep the authored ribbon triangles and their UVs intact.
 const a=[x,src[1],z],b=Array.from(src.subarray(40,43));
 // Outer edge of the 28.5 by 4.3 m apron in historymuseum240.js, in world XZ.
 const nx=-.99995419,nz=.00957219;
 const beyond=p=>(p[0]+350.988077)*nx+(p[2]-5.895433)*nz+.002;
 const da=beyond(a),db=beyond(b);
 if(da>0&&db<0){
  const t=da/(da-db),back=da/(dx*nx+dz*nz);
  const seam=Y.M.lerp(a,b,t),tip=[x-back*dx,a[1],z-back*dz];
  const low=p=>[p[0],0,p[2]],joint=new Y.Geo.Geometry();
  joint.tri(tip,a,seam,[[-back/length,0],[0,0],[0,t]]);
  joint.tri(low(seam),low(a),low(tip));
  joint.quad(a,tip,low(tip),low(a));
  joint.quad(tip,seam,low(seam),low(tip));
  v.push(...joint.v);
 }
 return {v,weight:(px,pz)=>Math.max(0,Math.min(1,(distance(px,pz)-1)/3))};
}
// Split ground, road and bank triangles on the same edges. Interpolate source UVs,
// original relief, cuts and vertex normals, including vertical retaining faces.
// Keep the original mapped cap on the five surveyed reaches. Its landward lip needs a
// vertical face down to the shared terrain so the lake cannot show underneath.
function closeWeimingBankReturns(source){
 const lake=Y.CAMPUS?.features?.find(f=>f.properties.pickId===252);
 if(!lake||lake.geometry.type!=='Polygon')return source;
 const ring=lake.geometry.coordinates[0],edges=[];
 const footbridge=Y.CAMPUS.features.find(f=>f.properties.pickId===146)?.geometry.coordinates;
 // The two banks of the narrow inlet meet the same mapped two-metre deck.
 // Clip both returns beneath its centre line, where the deck hides their ends.
 const bridgeSide=footbridge&&((p)=>{
  const a=footbridge[0],b=footbridge[footbridge.length-1];
  return (b[0]-a[0])*(p[2]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
 });
 const reaches=[[-22.939,-244.809,2],[-76.974,-74.660,2],[-185.053,-165.319,9,true],[-75.360,-225.822,1]];
 for(const [x,z,count,inlet] of reaches){
  if(inlet&&!bridgeSide)continue;
  const i=ring.findIndex(p=>Math.hypot(p[0]-x,p[1]-z)<.05);
  if(i<1||i+count+1>=ring.length)continue;
  // Include one neighbour beyond either end to preserve the cap's mitres.
  const v=Y.Geo.ribbon(ring.slice(i-1,i+count+2),1.1,.25).v;
  for(let segment=1;segment<=count;segment++){
   const offset=segment*48;
   for(const [start,end] of [[0,8],[40,16]]){
    const a=[v[offset+start],v[offset+start+2]],b=[v[offset+end],v[offset+end+2]];
    if(Y.Footprints.inside([(a[0]+b[0])/2,(a[1]+b[1])/2],lake.geometry))continue;
    const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
    edges.push({a,dx:dx/length,dz:dz/length,length,side:start===0?1:-1,inlet});
   }
  }
 }
 const face=new Y.Geo.Geometry();
 const onEdge=(v,e)=>{
  const dx=v[0]-e.a[0],dz=v[2]-e.a[1],along=dx*e.dx+dz*e.dz;
  return along>=-.0002&&along<=e.length+.0002&&Math.abs(dx*e.dz-dz*e.dx)<.0002;
 };
 for(let i=0;i<source.length;i+=24){
  // Source caps are horizontal before the common terrain warp.
  if(source[i+1]!==.25||source[i+9]!==.25||source[i+17]!==.25)continue;
  for(const e of edges){
   for(const [j,k] of [[0,8],[8,16],[16,0]]){
    let a=source.subarray(i+j,i+j+3),b=source.subarray(i+k,i+k+3);
    if(!onEdge(a,e)||!onEdge(b,e)||Math.hypot(a[0]-b[0],a[2]-b[2])<.0002)continue;
    if(e.inlet){
     const da=bridgeSide(a),db=bridgeSide(b);
     if(da<0&&db<0)continue;
     if((da<0)!==(db<0)){
      const t=da/(da-db),intersection=[a[0]+t*(b[0]-a[0]),a[1],a[2]+t*(b[2]-a[2])];
      if(da<0)a=intersection;else b=intersection;
     }
    }
    const bottomA=[a[0],0,a[2]],bottomB=[b[0],0,b[2]];
    face.quad(a,b,bottomB,bottomA,[-e.dz*e.side,0,e.dx*e.side]);
   }
  }
 }
 if(!face.v.length)return source;
 const vertices=new Float32Array(source.length+face.v.length);
 vertices.set(source);vertices.set(face.v,source.length);
 return vertices;
}
// Complete at-grade walks with no overlapping triangles from another paved
// walk in the archived campus mesh. Shared nodes, stairs, decks and court
// finishes keep their original chart. These IDs describe model surfacing;
// most of these OSM ways do not identify the physical paving material.
const courseWays=new Set([121,210,220,297,324,327,375,459,553,554,556,573,587,602,619,652,656,
 688,689,690,691,695,696,697,715,716,719,720,729,733,734,735,742,744,746,747,749,753,754,755,
 757,914,920,939,940,941]);
// Only these outer ends of otherwise overlapping footways have an independent
// run. The last value identifies the cross-section shared with the world chart.
const courseEnds=new Map([[221,[8,11,8]],[462,[0,2,2]],[476,[2,4,2]],[507,[0,2,2]],[576,[0,6,6]]]);
function pavingCourses(points,ribbon,first,end,join){
 if(end>=points.length||first<0||first>=end)return null;
 const directions=[],stations=[0];let longest=0,dominant;
 for(let i=first;i<end;i++){
  const dx=points[i+1][0]-points[i][0],dz=points[i+1][1]-points[i][1],len=Math.hypot(dx,dz);
  if(len<.001)return null;
  const direction=[dx/len,dz/len];directions.push(direction);stations.push(stations.at(-1)+len);
  if(len>longest){longest=len;dominant=direction;}
 }
 const anchor=points[join??first];
 const start=join===undefined?0:stations[join-first];
 // Retain the nearest original longitudinal or transverse bond on the
 // longest straight. The underlying OSM tags rarely record laying direction.
 const cardinal=Math.abs(dominant[0])>=Math.abs(dominant[1])?[Math.sign(dominant[0]),0]:[0,Math.sign(dominant[1])];
 const axis=join===undefined?cardinal:directions[join===first?0:directions.length-1];
 const chart=new Float32Array((end-first)*12);
 for(let i=first;i<end;i++){
  const s=i-first,t=directions[s];
  for(let k=0;k<6;k++){
   const at=i*48+k*8,node=i+ribbon[at+6],other=node===i?directions[s-1]:directions[s+1];
   // Fan the existing stone courses through shallow bends. At a sharp turn
   // each straight run cuts its stones on the shared edge at real metric size.
   let tx=t[0],tz=t[1];
   if(other&&tx*other[0]+tz*other[1]>.9063078){
    tx+=other[0];tz+=other[1];const len=Math.hypot(tx,tz);tx/=len;tz/=len;
   }
   const dx=ribbon[at]-points[node][0],dz=ribbon[at+2]-points[node][1];
   const along=stations[node-first]-start+dx*tx+dz*tz,across=dz*tx-dx*tz;
   const atUV=s*12+k*2;
   chart[atUV]=anchor[0]+along*axis[0]-across*axis[1];
   // Reserve a band outside all campus coordinates. Only the paving vertex
   // shader decodes it; concrete's -160 marker remains separate.
   chart[atUV+1]=4096+anchor[1]+along*axis[1]+across*axis[0];
  }
 }
 return chart;
}
// Match the complete registered run before terrain clipping. Cut, elevated
// and custom-UV copies retain their existing chart.
function mappedPavingCourses(src){
 const starts=new Map(),runs=[];
 for(const {properties:p,geometry} of Y.CAMPUS.features){
  if(!courseWays.has(p.pickId)&&!courseEnds.has(p.pickId))continue;
  if(!['path','footway'].includes(p.tags?.highway)||p.tags.surface&&p.tags.surface!=='paved'||p.tags.bridge)continue;
  const points=geometry.coordinates,ribbon=Float32Array.from(Y.Geo.ribbon(points,p.width,.12).v);
  const [first,end,join]=courseEnds.get(p.pickId)||[0,points.length-1];
  const chart=pavingCourses(points,ribbon,first,end,join);if(!chart)continue;
  const run={chart,ribbon,first,end,hits:new Map()};runs.push(run);
  for(let j=first*48;j<end*48;j+=24){
   if(!starts.has(ribbon[j]))starts.set(ribbon[j],[]);
   starts.get(ribbon[j]).push({run,j});
  }
 }
 for(let i=0;i<src.length;i+=24){
  const candidates=starts.get(src[i]);if(!candidates)continue;
  for(const {run,j} of candidates){
   if(![1,2,8,9,10,16,17,18].every(k=>src[i+k]===run.ribbon[j+k]))continue;
   // Original quads share UVs across the diagonal. The prebuilt cut mesh
   // also stores the first triangle's unit UVs on individual second faces.
   const uv=[6,7,14,15,22,23];
   if(!uv.every(k=>src[i+k]===run.ribbon[j+k])&&!uv.every(k=>src[i+k]===run.ribbon[j-j%48+k]))continue;
   run.hits.set(j,run.hits.has(j)?-1:i);
  }
 }
 let result=src;
 for(const {hits,first,end,chart} of runs){
  if(hits.size!==(end-first)*2||[...hits.values()].includes(-1))continue;
  if(result===src)result=src.slice();
  for(const [j,i] of hits)for(let k=0;k<24;k+=8){
   const at=(j+k-first*48)/4;
   result[i+k+6]=chart[at];result[i+k+7]=chart[at+1];
  }
 }
 return result;
}
// The 2023 works photographs cover the west teaching corridor. The concrete
// connector is identified by its OSM surface tag. The source batches also
// contain adjoining paths and elevated decks, so match all three positions.
function mappedRoadUV(src,footway){
 if(!Y.CAMPUS?.features||!Y.Geo?.ribbon)return src;
 const marker=footway?-160:-36;
 const starts=new Map();
 for(const {properties:p,geometry} of Y.CAMPUS.features){
  if(footway?p.id!=='way/272355339'||p.tags?.surface!=='concrete':
     ![36,88].includes(p.pickId)||p.tags?.highway!=='residential')continue;
  const ribbon=Float32Array.from(Y.Geo.ribbon(geometry.coordinates,p.width,.12).v);
  for(let j=0;j<ribbon.length;j+=24){
   if(!starts.has(ribbon[j]))starts.set(ribbon[j],[]);
   starts.get(ribbon[j]).push(ribbon.subarray(j,j+24));
  }
 }
 let result=src;
 for(let i=0;i<src.length;i+=24){
  const candidates=starts.get(src[i]);
  if(!candidates||src[i+7]===marker)continue;
  const match=candidates.some(tri=>[0,1,2,8,9,10,16,17,18].every(k=>tri[k]===src[i+k]));
  if(!match)continue;
  if(result===src)result=src.slice();
  result[i+7]=result[i+15]=result[i+23]=marker;
 }
 return footway?mappedPavingCourses(result):result;
}
// On these mapped T entrances the footway ends on a continuous carriageway.
// The shared OSM nodes, adjacent crossings and winter campus aerial distinguish
// them from through walks, raised tables and separate entrance plazas.
const footwayStreetEnds=[
 // At the western end of Centennial Hall South Road, both ends of the
 // triangular service loop meet the two footways at the same map node.
 [327,31],[443,31],[596,31],[434,31,'path'],[629,31,'steps'],
 [568,30,'path'],[434,[30,457],'path'],[726,[30,457]],
 [328,31],[322,36],[321,36],[585,36],[591,36],[587,38],[735,62],[232,62],
 [230,62],[735,75],[499,76],[428,161],[602,447],[476,448],[619,75],
 [578,37],[321,37],[646,37],[754,37],[642,37],[652,37,'path'],[511,37],[668,37]
];
function fitFootwayOverlaps(src){
 if(!Y.Geo?.ribbon||!Y.CAMPUS?.features)return src;
 const features=new Map(Y.CAMPUS.features.map(f=>[f.properties.pickId,f])),ribbons=new Map();
 function ribbon(f){
  if(!ribbons.has(f))ribbons.set(f,Float32Array.from(Y.Geo.ribbon(f.geometry.coordinates,f.properties.width,.12).v));
  return ribbons.get(f);
 }
 const starts=new Map(),segments=new Map();
 function register(foot,segment,arms,extra=[]){
  let bySegment=segments.get(foot);
  if(!bySegment){bySegment=new Map();segments.set(foot,bySegment);}
  let cut=bySegment.get(segment);
  if(!cut){
   const v=ribbon(foot).subarray(segment*48,(segment+1)*48);
   const xs=[v[0],v[8],v[16],v[40]],zs=[v[2],v[10],v[18],v[42]];
   cut={bounds:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],cutPolygons:[]};
   bySegment.set(segment,cut);
   for(const offset of [0,24]){
    const tri=v.subarray(offset,offset+24);
    if(!starts.has(tri[0]))starts.set(tri[0],[]);
    starts.get(tri[0]).push({tri,cut});
   }
  }
  // A short path may meet multiple streets on the very same pair of faces.
  if(extra===null){cut.cutPolygons=null;return;}
  if(!cut.cutPolygons)return;
  cut.cutPolygons.push(...extra);
  for(const [road,j] of arms){
   const other=ribbon(road),at=j*48;
   cut.cutPolygons.push([40,16,8,0].map(k=>[other[at+k],other[at+k+2]]));
  }
 }
 for(const [pathId,roadIds,highway='footway'] of footwayStreetEnds){
  const foot=features.get(pathId),roads=[].concat(roadIds).map(id=>features.get(id));
  if(!foot||roads.some(r=>!r))continue;
  const f=foot.properties.tags||{};
  if(f.highway!==highway||f.footway||f.crossing||f.bridge||f.tunnel||f.layer||f.surface&&f.surface!=='paved')continue;
  if(roads.some(({properties:{tags:r={}}})=>!['residential','service'].includes(r.highway)||r.crossing||r.bridge||r.tunnel||r.layer||r.surface&&r.surface!=='asphalt'))continue;
  const pts=foot.geometry.coordinates;
  for(const end of [0,pts.length-1]){
   const node=pts[end],arms=[];
   for(const road of roads){
    const street=road.geometry.coordinates;
    for(let j=0;j<street.length;j++){
     if(street[j][0]!==node[0]||street[j][1]!==node[1])continue;
     if(j>0)arms.push([road,j-1]);
     if(j+1<street.length)arms.push([road,j]);
    }
   }
   if(arms.length>1)register(foot,end===0?0:end-1,arms);
  }
 }
 // The original stair ribbons and their short connector are now covered by
 // the photo-fitted Jiayuan terrace. Remove only source triangles of these ways.
 for(const id of Y.JiayuanNorthTerrace?.backingIds||[]){
  const foot=features.get(id);if(!foot)continue;
  for(let j=0;j+1<foot.geometry.coordinates.length;j++)register(foot,j,[],null);
 }
 // The promenade joins three asphalt approaches at the Nongyuan intersection.
 if([299,87,88].every(id=>features.has(id)))register(features.get(299),0,
  [[features.get(88),1],[features.get(88),2],[features.get(87),1]]);
 // Keep the backing path outside the actual treads. At a surveyed map
 // junction its last uncovered strip meets the carriageway edge.
 for(const id of [506,513,581,582,590,621,704,714]){
  const foot=features.get(id),cut=Y.SiteFabric?.straightTreadCut?.(id);
  if(!cut||foot?.geometry.coordinates.length!==2)continue;
  const end=Y.SiteFabric.stairStreetEnd?.(id),road=end&&features.get(end.road);
  register(foot,0,road?[[road,end.node-1],[road,end.node]]:[],[cut]);
  // The faculty sidewalk begins at the same point as the first tread and
  // overlaps it sideways. The other stair ends meet separate routes,
  // including a tagged upper-level bridge east of Centennial Hall.
  if(id===704){
   const walk=features.get(551),tags=walk?.properties.tags,p=walk?.geometry.coordinates[0];
   const first=foot.geometry.coordinates[0];
   if(tags?.footway==='sidewalk'&&!tags.bridge&&!tags.layer&&p[0]===first[0]&&p[1]===first[1])
    register(walk,0,[],[cut]);
  }
 }
 const pieces=[];let from=0;
 for(let i=0;i<src.length;i+=24){
  const candidates=starts.get(src[i]);
  if(!candidates)continue;
  const mouth=candidates.find(({tri})=>[1,2,8,9,10,16,17,18].every(k=>src[i+k]===tri[k]));
  if(!mouth)continue;
  const tri=src.subarray(i,i+24),rest=mouth.cut.cutPolygons?excavate(tri,mouth.cut):tri.subarray(0,0);
  if(rest===tri)continue;
  pieces.push(src.subarray(from,i),rest);from=i+24;
 }
 if(!from)return src;
 pieces.push(src.subarray(from));const out=new Float32Array(pieces.reduce((n,p)=>n+p.length,0));
 let offset=0;for(const p of pieces){out.set(p,offset);offset+=p.length;}return out;
}
function warp(key,g,streetApproaches){
 if(!limits||!isSurface(key))return null;
 if(key==='water-3'&&Y.LangrunWestBank)return Y.LangrunWestBank.sheet();
 if(key===Y.NongyuanNorthArrival?.pavingKey)return Y.NongyuanNorthArrival.paving(Y.CampusTerrain);
 if(key===Y.LinhuCourt?.oldCourtKey)return Y.LinhuCourt.basinStones(warp,clipAgainst);
 if(key==='sports36-apron'&&Y.WusiFieldEntry)return Y.WusiFieldEntry.courtApron(height,objectHeight);
 const entrySteps=Y.IslandEntrySteps?.graded(key,g,objectHeight);
 if(entrySteps)return entrySteps;
 for(const site of [Y.ZhihuaEastCourt,Y.AcademicYardBoundaries,Y.WusiFieldEntry]){
  if(site?.handles(key)&&!site.usesTerrainFaces?.(key))return {v:new Float32Array(site.shape(key,height).v),detailWidth:0};
 }
 if(key===Y.WusiRunningHall?.apronKey){
  return {v:Float32Array.from(Y.WusiRunningHall.apron(objectHeight,height).v),detailWidth:0};
 }
 if(Y.WusiTrackApron?.handles(key)){
  const mesh=Y.WusiTrackApron.surface(key,objectHeight);
  return {v:new Float32Array(mesh.v),detailWidth:0};
 }
 if(key===westPlateKey)return westPlateMesh();
 if(key===Y.LangrunNorthPath?.key)return g;
 if(key.startsWith('route-')){
  const bankGuide=Y.LangrunNorthPath?.guide(key,Y.CampusTerrain);if(bankGuide)return bankGuide;
  const north=Y.NongyuanNorthArrival?.guide(key,Y.CampusTerrain);if(north)return north;
  const guide=Y.BridgeGuides?.fit(key);if(guide)return guide;
  if(Y.XiaoyunPaths)g=Y.XiaoyunPaths.guide(key,g);
  g=Y.WalkNetwork?.footwayGuide?.(g)||Y.WalkNetwork?.hallGuide?.(g)||Y.WalkNetwork?.beigongGuide?.(g)||g;
  if(Y.WalkNetwork?.resourceRibbon)g=Y.WalkNetwork.resourceRibbon(g);
 }
 const willow=Y.CijiWillowBank?.fit(key,Y.CampusTerrain);if(willow)return willow;
 const bell=Y.BellPavilion?.fitGround(key,ground,objectHeight);if(bell)return bell;
 if(Y.QianlongStele?.isSurface(key))return Y.QianlongStele.fit(key,height);
 if(key.startsWith('site-walk-ciji-')&&Y.CijiGate)return Y.CijiGate.fitApron(key,g,height,objectHeight(1108,...Y.CijiGate.centre));
 const crossing=Y.LangrunCrossings?.fit(key,g,height);
 if(crossing)return crossing;
 const garden=Y.LangrunGarden;
 if(garden){
  const bridge=garden.surface(key,height)||garden.bridgeDetail(key,g,height);
  if(bridge)return bridge;
 }
 if(key.startsWith('site-steps-')&&Y.SiteFabric){const steps=Y.SiteFabric.gradedSteps(key,height);if(steps)return {v:new Float32Array(steps.v)};}
 const out=[];
 const jian=Y.JianEastGround?.handles(key)?Y.JianEastGround.fitted(key,g):null;
 let src=jian?.v||(g.v instanceof Float32Array?g.v:new Float32Array(g.v));
 const liu=Y.LiushuiSouthGround?.grade(key,src,clipAgainst);
 if(liu)src=liu.vertices;
 const westSportsApron=key===sportsEntryApron;
 if(westSportsApron){
  // The outer two metres meet the service road. The remaining stone stays
  // level under the entrance steps, turning landing and low ramp mouth.
  const corner=i=>Array.from(src.subarray(i,i+8)),a=corner(0),b=corner(8),c=corner(16),d=corner(40);
  const join=(p,q)=>p.map((v,k)=>v+.4*(q[k]-v)),e=join(a,b),f=join(d,c);
  src=new Float32Array([a,e,f,a,f,d,e,b,c,e,c,f].flat());
 }
 if(key==='roads-pond-ground-cut-5'||key==='footpaths-pond-ground-cut-6')src=mappedRoadUV(src,key.startsWith('footpaths-'));
 if(Y.YiyuanEntrance&&(key===Y.YiyuanEntrance.roadKey||key===Y.YiyuanEntrance.stoneKey))src=Y.YiyuanEntrance.paving(key,src);
 if(key==='footpaths-pond-ground-cut-6'){
  if(Y.LangrunNorthPath)src=Y.LangrunNorthPath.removeOriginal(src);
  if(Y.WalkNetwork?.fitPavedWays)src=Y.WalkNetwork.fitPavedWays(src);
  src=fitFootwayOverlaps(src);
  if(Y.HumanitiesCourt)src=Y.HumanitiesCourt.fit(src,excavate);
  if(Y.MengWestEntrance)src=Y.MengWestEntrance.fitApron(src,excavate);
  if(Y.YingjieEntranceFront)src=Y.YingjieEntranceFront.fitFootpath(src,clipAgainst);
  if(Y.ChangchunFootbridge)src=Y.ChangchunFootbridge.removeSourceRibbon(src);
  if(Y.ScienceTeachingEastYard)src=Y.ScienceTeachingEastYard.trimFootway(src);
  for(const cut of Y.TeachingHealthWalk?.courtCuts||[])src=excavate(src,cut);
 }
 if(key==='roads-pond-ground-cut-5'){
  if(Y.WalkNetwork?.fitPavedWays)src=Y.WalkNetwork.fitPavedWays(src,true);
  src=mappedParkingSurfaces(src);
 }
 if((key==='footpaths-pond-ground-cut-6'||key==='roads-pond-ground-cut-5')&&Y.EastFrontagePaving){
  for(const court of Y.EastFrontagePaving.cuts)src=excavate(src,court);
 }
 if(key==='footpaths-pond-ground-cut-6'){
  for(const cut of Y.AcademicYardBoundaries?.streetCuts||[])src=excavate(src,cut);
 }
 if(key==='footpaths-pond-ground-cut-6'&&Y.WusiFieldEntry?.apronCut)src=excavate(src,Y.WusiFieldEntry.apronCut);
 if((key==='footpaths-pond-ground-cut-6'||key==='roads-pond-ground-cut-5')&&Y.WestSouthStreetApproaches){
  for(const cut of Y.WestSouthStreetApproaches.cuts(key))src=excavate(src,cut);
 }
 if(key==='roads-pond-ground-cut-5'&&Y.SouthGateFrontagePaving){
  for(const cut of Y.SouthGateFrontagePaving.cuts)src=excavate(src,cut);
 }
 if(key==='roads-pond-ground-cut-5'&&Y.WusiFieldEntry?.streetCut)src=excavate(src,Y.WusiFieldEntry.streetCut);
 const channel=Y.KangqiaoChannel,channelBank=key===channel?.bankKey;
 const pond=Y.MinghePond,gradedBank=channelBank||key===pond?.bankKey;
 if(channel?.oldShore(key)){
  src=channel.trimShore(key,src);
  if(key==='water278-submerged-side')return {v:src};
 }
 const museumPath=key===museumConnector?museumPathGrade(src):null;
 if(museumPath)src=new Float32Array(museumPath.v);
 const flat=(Y.TerrainGroundFaces||groundFaces)[key];
 if(flat&&flat.sourceVertices===src.length/8){
  // These cut ground materials use world coordinates for their surface detail.
  // The verified coplanar union retains every excavation and shoreline opening.
  const simplified=new Float32Array(flat.triangles.length*8),v=flat.points;
  for(let i=0;i<flat.triangles.length;i+=3){
   const ids=flat.triangles.slice(i,i+3);const [a,b,c]=ids.map(j=>[v[2*j],v[2*j+1]]);
   if(cross(a,b,c[0],c[1])>0)ids.reverse();
   ids.forEach((j,k)=>simplified.set([v[2*j],flat.y,v[2*j+1],0,1,0,k?1:0,k===2?1:0],(i+k)*8));
  }
  src=simplified;
 }
 if(pond){
  if(key==='water-edge')src=pond.trimEdge(src);
  if(/^(?:geographic-basemap|campus-land)/.test(key))src=excavate(src,pond.cut);
 }
 if(channel&&/^(?:water-edge$|ground-plate-0-top|geographic-basemap|campus-land|mapped-green|lawn-)/.test(key))src=excavate(src,channel.cuts);
 if(Y.CijiWillowBank&&/^(?:water-edge$|ground-plate-0-top|geographic-basemap|campus-land|mapped-green|lawn-)/.test(key)){
  const bank=Y.CijiWillowBank.waterCut();if(bank)src=excavate(src,bank);
 }
 if(Y.QiuNorthPlaza&&/^(?:roads-pond|footpaths-pond)/.test(key))src=excavate(src,Y.QiuNorthPlaza);
 if(Y.ScienceTwoSouthPorch&&/^(?:ground-plate-0-top|geographic-basemap|campus-land|mapped-green|lawn-|footpaths-pond)/.test(key))src=excavate(src,Y.ScienceTwoSouthPorch.cut);
 if(key.startsWith('footpaths-pond')&&Y.ScienceOneForecourt)src=excavate(src,Y.ScienceOneForecourt.cut);
 if(key.startsWith('footpaths-pond')&&Y.OldBiologyEntry)src=excavate(src,Y.OldBiologyEntry.apronCut);
 if(Y.TeachingCourtyard&&/^(?:ground-plate-0-top|geographic-basemap|campus-land|mapped-green|roads-pond|footpaths-pond|road-plazas)/.test(key))src=excavate(src,Y.TeachingCourtyard);
 const court=Y.NewSunCourt;
 if(court){
  if(key==='ground-plate-0-sides')src=court.trimPlateWalls(src);
  else if(/^(?:ground-plate-0-top|geographic-basemap|campus-land|mapped-green|roads-pond|footpaths-pond|road-plazas)/.test(key))src=excavate(src,court);
 }
 if(key.startsWith('yannan319-')){
  const v=src.slice();
  for(let i=0;i<v.length;i+=8){const x=v[i],z=v[i+2],t=locate(x,z);
   if(!t)continue;v[i+1]+=t.dx*x+t.dz*z+t.constant;
   const nx=v[i+3]-t.dx*v[i+4],ny=v[i+4],nz=v[i+5]-t.dz*ny,n=1/(Math.hypot(nx,ny,nz)||1);
   v[i+3]=nx*n;v[i+4]=ny*n;v[i+5]=nz*n;
  }
  if(key.startsWith('yannan319-stone-'))dressWallStones(v);
  return {v,detailWidth:g.detailWidth||0};
 }
 const linhuGuide=key==='route-9154',linhu=key.startsWith('site-walk-linhu-')||linhuGuide,route=key.startsWith('route-');
 if(key==='water-edge'){
  if(Y.LangrunWestBank)src=Y.LangrunWestBank.trim(src);
  src=closeWeimingBankReturns(src);
 }
 const bankMargin=key==='water-edge'&&Y.LangrunCrossings?.bankMargin;
 const soil=/^(?:ground-plate-0-top|geographic-basemap|campus-land|mapped-green|lawn-)/.test(key);
 const eastGateFloor=key==='site-walk-east-frontage-forecourt'&&Y.EastFrontagePaving;
 const eastWicket=key==='site-walk-east-field-wicket';
 const wusiApron=key===Y.WusiFieldEntry?.apronKey||key===Y.WusiFieldEntry?.serviceKey;
 // Way 1100821748 crosses the western slope of the independently drawn pavilion
 // mound. Near its bend the underlying campus TIN drops below the mound datum.
 const pavilionPath=key==='footpaths-pond-ground-cut-6'||key==='route-1072'||key==='route-1073';
 const moundDatum=pavilionPath?objectHeight(390,-296.3645,-330.4495):0;
 function write(p,t){
  if(liu){
   const ground=t.dx*p[0]+t.dz*p[2]+t.constant;
   out.push(p[0],liu.height(p,ground,objectHeight),p[2],0,1,0,p[6],p[7]);return;
  }
  if(jian){
   const soil=t.dx*p[0]+t.dz*p[2]+t.constant,pad=objectHeight(200,p[0],p[2]);
   const cap=.12+pad+jian.weight(p[0],p[2])*(soil-pad),base=soil-.012;
   out.push(p[0],base+(cap-base)*(p[1]/.12),p[2],p[3],p[4],p[5],p[6],p[7]);return;
  }
  if(westSportsApron){
   const road=t.dx*p[0]+t.dz*p[2]+t.constant+.12;
   const pad=objectHeight(138,p[0],p[2])+p[1],blend=Math.min(1,p[6]/.4);
   out.push(p[0],road+(pad-road)*blend,p[2],0,1,0,p[6],p[7]);return;
  }
  if(eastWicket){
   // The street ribbon follows the TIN at +.12 and the pitch rests on
   // owner 49's level anchor at +.20. The exposed sides end in local soil.
   const terrain=t.dx*p[0]+t.dz*p[2]+t.constant;
   const blend=Math.max(0,Math.min(1,(p[1]-.12)/.08));
   const y=p[1]+terrain+blend*(objectHeight(49,p[0],p[2])-terrain);
   out.push(p[0],y,p[2],0,1,0,p[6],p[7]);return;
  }
  if(eastGateFloor){
   const ground=t.dx*p[0]+t.dz*p[2]+t.constant;
   const y=eastGateFloor.forecourtHeight(p[0],p[2],ground,p[1],objectHeight(764,p[0],p[2]));
   out.push(p[0],y,p[2],0,1,0,p[6],p[7]);return;
  }
  if(gradedBank){
   const y=p[1]+p[7]*(t.dx*p[0]+t.dz*p[2]+t.constant);
   out.push(p[0],y,p[2],p[3],p[4],p[5],p[6],p[7]);return;
  }
  if(route&&garden?.ownsRoute(p[0],p[2])){
   out.push(p[0],garden.atDeck(p[0],p[2],height)+.20,p[2],0,1,0,p[6],p[7]);return;
  }
  if(linhu){
   const terrain=t.dx*p[0]+t.dz*p[2]+t.constant+(Y.Landscape42?.elevation(p[0],p[2])||0);
   const floor=linhuGuide?Y.LinhuCourt.guideHeight:Y.LinhuCourt.floorHeight;
   const y=floor(p[0],p[2],terrain,objectHeight(154,p[0],p[2]));
   out.push(p[0],p[1]+y,p[2],0,1,0,p[6],p[7]);return;
  }
  if(key==='site-walk-teaching-court'){
   const [u,v]=Y.TeachingCourtyard.local(p[0],p[2]);
   const stair=Y.TeachingCourtyard.bridgeStair;
   const d=Math.min(Math.hypot(Math.max(0,u-8.35,-u),v-27.6),
    Math.hypot(Math.max(0,stair.west-u,u-stair.east),v-stair.landingEnd));
   const blend=Math.max(0,Math.min(1,(d-.20)/3.5)),pad=objectHeight(92,p[0],p[2]);
   out.push(p[0],p[1]+pad+blend*(t.dx*p[0]+t.dz*p[2]+t.constant-pad),p[2],0,1,0,p[6],p[7]);return;
  }
  if(key==='museum-plaza-bedding'){
   const soil=t.dx*p[0]+t.dz*p[2]+t.constant,base=soil-.01;
   const pad=objectHeight(57,p[0],p[2]),blend=Math.max(0,Math.min(1,(p[7]-9)/6));
   const cap=.12+pad+blend*(soil-pad);
   out.push(p[0],base+(cap-base)*(p[1]/.12),p[2],p[3],0,p[5],p[6],p[7]);return;
  }
  if(key==='site-walk-museum-plaza'||museumPath){
   const blend=museumPath?museumPath.weight(p[0],p[2]):Math.max(0,Math.min(1,(p[7]-9)/6));
   const pad=objectHeight(57,p[0],p[2]);
   // Surface normals are reconstructed from the final graded triangles below.
   out.push(p[0],p[1]+pad+blend*(t.dx*p[0]+t.dz*p[2]+t.constant-pad),p[2],0,1,0,p[6],p[7]);return;
  }
  let dx=t.dx,dz=t.dz,base=p[1]+t.dx*p[0]+t.dz*p[2]+t.constant;
  if(wusiApron)base=Y.WusiFieldEntry.apronHeight(p[0],p[2],base,objectHeight,height);
  if(pavilionPath&&p[0]>-314&&p[0]<-303&&p[2]>-345&&p[2]<-325&&base<p[1]+moundDatum){
   // Preserve the original relief and its paving allowance. Match the mound
   // datum across the two-metre path and ease back to the TIN on both arms.
   const ex=p[0]+308.914,ez=p[2]-Math.max(-339.022,Math.min(-331.022,p[2]));
   const r=Math.hypot(ex,ez),u=Math.max(0,Math.min(1,(5-r)/2.5));
   const weight=u*u*(3-2*u),delta=p[1]+moundDatum-base;
   const slope=r>0?-6*u*(1-u)*delta/(2.5*r):0;
   base+=delta*weight;dx=dx*(1-weight)+slope*ex;dz=dz*(1-weight)+slope*ez;
  }
  if(soil&&p[4]>.9&&p[0]>105&&p[0]<200&&p[2]>-110&&p[2]<-33){
   // Diffuse light crosses the rounded earth shoulder continuously. Sample
   // the same metre surface on either side of each corner, including edges
   // shared by different clipped ground meshes. Actual positions stay on TIN.
   const x=p[0],z=p[2],radius=Math.hypot((x-152.42)/46,(z+71.40)/37);
   const w=Math.max(0,Math.min(1,(1-radius)/.22));
   if(w>0){
    const mix=w*w*(3-2*w),span=2;
    dx+=mix*((height(x+span,z)-height(x-span,z))/(2*span)-dx);
    dz+=mix*((height(x,z+span)-height(x,z-span))/(2*span)-dz);
   }
  }
  const ny=p[4],nx=p[3]-dx*ny,nz=p[5]-dz*ny,n=1/(Math.hypot(nx,ny,nz)||1);
  out.push(p[0],bankMargin?base-bankMargin(p[0],p[2]):base,p[2],nx*n,ny*n,nz*n,p[6],p[7]);
 }
 function triangle(a,b,c,t){
  const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
  if(Math.abs(uy*vz-uz*vy)+Math.abs(uz*vx-ux*vz)+Math.abs(ux*vy-uy*vx)<1e-9)return;
  const start=out.length;write(a,t);write(b,t);write(c,t);
  if(liu||wusiApron||westSportsApron||eastWicket||eastGateFloor||gradedBank||linhu||museumPath||key==='site-walk-museum-plaza'||key==='site-walk-teaching-court'){
   const xyz=j=>out.slice(start+j,start+j+3),ab=Y.M.sub(xyz(8),xyz(0)),ac=Y.M.sub(xyz(16),xyz(0)),n=Y.M.norm(Y.M.cross(ab,ac));
   for(const j of [3,11,19])for(let k=0;k<3;k++)out[start+j+k]=n[k];
  }
 }
 // Trim against the already graded terrain polygons so a small junction does
 // not introduce extra diagonals along the entire approach.
 const streetCuts=key==='roads-pond-ground-cut-5'?mappedStreetCuts(src,streetApproaches):null;
 function writeFace(poly,t,cuts){
  let pieces=[poly];
  for(const ring of cuts)pieces=pieces.flatMap(p=>outsideStrip(p,ring));
  for(const p of pieces)for(let j=1;j+1<p.length;j++)triangle(p[0],p[j],p[j+1],t);
 }
 for(let i=0;i<src.length;i+=24){
  const poly=[0,8,16].map(j=>Array.from(src.slice(i+j,i+j+8))),[a,b,c]=poly;
  const first=locate(a[0],a[2]),cuts=streetCuts?.get(i);
  if(first&&inside(first,b[0],b[2])&&inside(first,c[0],c[2])){
   if(cuts)writeFace(poly,first,cuts);else triangle(a,b,c,first);
   continue;
  }
  const box=[Math.min(a[0],b[0],c[0]),Math.min(a[2],b[2],c[2]),Math.max(a[0],b[0],c[0]),Math.max(a[2],b[2],c[2])];
  const stamp=++epoch,vertical=Math.abs((b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]))<1e-10;
  cells(box,key=>{for(const t of faceGroup(key)||[]){
   if(t.stamp===stamp)continue;t.stamp=stamp;
   if(t.box[2]<box[0]||t.box[0]>box[2]||t.box[3]<box[1]||t.box[1]>box[3])continue;
   let p=clipAgainst(poly,t.a,t.b);if(p.length<3)continue;
   p=clipAgainst(p,t.b,t.c);if(p.length<3)continue;p=clipAgainst(p,t.c,t.a);if(p.length<3)continue;
   if(vertical){let x=0,z=0;for(const v of p){x+=v[0];z+=v[2];}if(locate(x/p.length,z/p.length)!==t)continue;}
   if(cuts)writeFace(p,t,cuts);
   else for(let j=1;j+1<p.length;j++)triangle(p[0],p[j],p[j+1],t);
  }});
 }
 if(!out.length)throw Error('No terrain support for '+key);
 let v=key.startsWith('ground-plate-0-top')?exposeWeixiuBed(new Float32Array(out)):new Float32Array(out);
 // Remove the buried soil only under the end of the Yingjie path after TIN clipping.
 if(key==='campus-land-pond-ground-cut-2'&&Y.YingjieEntranceFront)v=excavate(v,Y.YingjieEntranceFront.footpathSoil());
 if(Y.YingjiePlazaGround)v=Y.YingjiePlazaGround.trim(key,v,excavate);
 // The fitted Science One steps meet a level stone apron. On the high side
 // of the cross-slope all three old ground skins protruded through the slabs.
 if(Y.ScienceOneForecourt&&(key==='campus-land-pond-ground-cut-2'||key==='mapped-green-pond-ground-cut-4'||key==='geographic-basemap-pond-ground-cut-1'))
  v=excavate(v,Y.ScienceOneForecourt.cut);
 // Keep both buried ground skins out of the west straight apron after TIN grading.
 if(Y.WusiRunningHall&&/^(?:geographic-basemap|campus-land)/.test(key))v=excavate(v,Y.WusiRunningHall.apronCut);
 if(key==='water-edge'&&Y.LangrunWestBank)v=Y.LangrunWestBank.join([v,Y.LangrunWestBank.surfaces(Y.CampusTerrain)]);
 if(channelBank)channel.finishBank(v,height);
 const surface={v:key==='footpaths-pond-ground-cut-6'?fitXiaopingBank(v):v,detailWidth:g.detailWidth||0};
 if(key===Y.YingjieEntranceFront?.apronKey)return Y.YingjieEntranceFront.gradeApron(surface,height,objectHeight(184,0,0));
 if(key===Y.ZhihuaWestPaving?.key)return Y.ZhihuaWestPaving.grade(surface,height,objectHeight(187,130,382));
 const lakeCrossing=Y.WaterCrossingContact?.fit(key,surface,height);
 if(lakeCrossing)return lakeCrossing;
 if(key.startsWith('site-walk-union-north-bank-'))return Y.UnionNorthCourt.grade(key,surface,height);
 const station=Y.SouthGateFrontagePaving?.grade(key,surface,objectHeight);
 const finished=station||Y.YannanHallCourt?.cutGround(key,surface)||surface;
 // Preserve the finished TIN triangles outside the west entrance. Clipping
 // the original campus-wide triangles first also changes distant soil contacts.
 if(Y.ZhihuaWestPaving&&/^(?:geographic-basemap|campus-land)/.test(key))
  return {...finished,v:excavate(finished.v,Y.ZhihuaWestPaving.cut)};
 if(key==='lawn-385'&&Y.LiushuiSouthGround){
  const cut=Y.LiushuiSouthGround.southBedding();
  if(cut)return {...finished,v:excavate(finished.v,cut)};
 }
 if(key==='mapped-green-pond-ground-cut-4')return {...finished,v:excavate(finished.v,weiliApronCut)};
 return finished;
}
// A masonry wall spans its two posts. Each short coping stone sits on that
// same straight bed, including where the terrain bends between the posts.
function copingBeds(runs){
 const beds=new Map();
 for(const run of runs){
  if(!run.campus||(run.style!=='rubble'&&run.style!=='masonry'))continue;
  const [x,z]=run.a,[endX,endZ]=run.c,dx=endX-x,dz=endZ-z,length=Math.hypot(dx,dz);
  if(length<.04)continue;
  const h=height(x,z),grade=(height(endX,endZ)-h)/length;
  const bed={x,z,h,ux:dx/length,uz:dz/length,length,grade};
  cells([Math.min(x,endX)-.001,Math.min(z,endZ)-.001,Math.max(x,endX)+.001,Math.max(z,endZ)+.001],key=>{
   if(!beds.has(key))beds.set(key,[]);beds.get(key).push(bed);
  });
 }
 return beds;
}
function copingHeight(beds,x,z,ax,az){
 const nearby=beds.get(Math.floor(x/binSize)+Math.floor(z/binSize)*65536);
 for(const bed of nearby||[]){
  const dx=x-bed.x,dz=z-bed.z,t=dx*bed.ux+dz*bed.uz;
  // Float32 instance translations can round by a fraction of a millimetre.
  if(t<0||t>bed.length||Math.abs(dx*bed.uz-dz*bed.ux)>.001||Math.abs(ax*bed.uz-az*bed.ux)>.001)continue;
  return [bed.h+t*bed.grade,(ax*bed.ux+az*bed.uz)*bed.grade];
 }
 return null;
}
// The fitted No. 3 entrance keeps its level doorway and all three stone
// treads. The courtyard path and the small apron now share a graded surface.
function fitShaoyuanCourtSteps(rows){
 // Locate the broad bottom slab, whose front edge is also the apron boundary.
 let slab=-1;
 for(let i=0;i<rows.length;i+=28){
  if(rows[i+21]===193&&Math.abs(rows[i+5]-.14)<.001&&Math.abs(rows[i+13]-.07)<.001&&Math.hypot(rows[i],rows[i+2])>5.7){slab=i;break;}
 }
 if(slab<0)return false;
 const x=rows[slab+12]+rows[slab+8]/2,z=rows[slab+14]+rows[slab+10]/2;
 const acrossX=rows[slab]/2,acrossZ=rows[slab+2]/2;
 const toe=Math.max(height(x-acrossX,z-acrossZ),height(x+acrossX,z+acrossZ))+.12-objectHeight(193,x,z);
 const landing=.42,scale=(landing-toe)/landing;
 for(let i=0;i<rows.length;i+=28){
  const half=rows[i+5]/2,y=rows[i+13];
  const top=toe+(y+half)*scale,bottom=i===slab?0:toe+(y-half)*scale;
  rows[i+5]=top-bottom;
  rows[i+13]=(top+bottom)/2;
 }
 return true;
}
// Dormitory 31's source openings each have two full-height jambs followed by
// a sill and a head. Their outer edges should meet the cut in the wall.
function fitDorm31Frames(rows){
 const stride=28,trim=.055,near=(a,b)=>Math.abs(a-b)<.0002;
 const width=i=>Math.hypot(rows[i],rows[i+2]);
 const isFrame=i=>rows[i+21]===129&&rows[i+20]===24&&near(Math.hypot(rows[i+8],rows[i+10]),.40);
 let changed=false;
 for(let left=0;left+4*stride<=rows.length;left+=stride){
  const right=left+stride,sill=right+stride,head=sill+stride;
  if(!isFrame(left)||!isFrame(right)||!isFrame(sill)||!isFrame(head))continue;
  if(!near(width(left),trim)||!near(width(right),trim)||!near(rows[sill+5],trim)||!near(rows[head+5],trim))continue;
  const span=width(sill),rise=rows[left+5];
  // Also distinguishes untouched source frames from an already fitted quartet.
  if(span<=2*trim||!near(width(head),span)||!near(rows[right+5],rise)||
     !near(rows[head+13]-rows[sill+13],rise)||
     !near(rows[right+12]-rows[left+12],rows[sill])||
     !near(rows[right+14]-rows[left+14],rows[sill+2]))continue;
  for(const axis of [0,2]){
   const inset=rows[sill+axis]/span*trim/2;
   rows[left+12+axis]+=inset;
   rows[right+12+axis]-=inset;
   rows[sill+axis]*=(span-2*trim)/span;
   rows[head+axis]*=(span-2*trim)/span;
  }
  rows[sill+13]+=trim/2;
  rows[head+13]-=trim/2;
  changed=true;
  left=head;
 }
 return changed;
}
function fitDorm31BalconyEnd(row,i){
 // The 1.512 m east, 0.055 m north footprint edge returns from the west
 // facade. Terminate the slab, parapet and coping halfway into its 7 cm wall.
 const near=(a,b)=>Math.abs(a-b)<.0002;
 if(row[i+21]!==129||row[i+20]!==24||!near(row[i],1.512)||!near(row[i+2],-.055))return false;
 const h=row[i+5],depth=Math.hypot(row[i+8],row[i+10]);
 if(!(near(h,.22)&&near(depth,1.1)||near(h,.94)&&near(depth,.15)||near(h,.06)&&near(depth,.20)))return false;
 const span=Math.hypot(row[i],row[i+2]);
 for(const axis of [0,2]){
  const inset=row[i+axis]*.035/span;
  row[i+12+axis]+=inset/2;
  row[i+axis]-=inset;
 }
 return true;
}
function place(key,data,spatial,geom,changedMesh,fenceRuns){
 // The overpass is built in world coordinates against both graded ramp toes.
 if(key.startsWith('langrun-north-footbridge-')||key===Y.LangrunNorthPath?.key)return;
 if(key.startsWith('weiming-bridge-bank-')||key.startsWith('jingchun-bank-')||/^weiming-stone-(?:146|276|440)-(?:rail|masonry)$/.test(key)||Y.ChangchunFootbridge&&key.startsWith(Y.ChangchunFootbridge.prefix))return;
 if(!limits)return;
 if(changedMesh){
  if(key===Y.LinhuCourt?.oldCourtKey)data.set([116/255,119/255,110/255],16);
  if(key===westPlateKey)data[13]+=objectHeight(999999,data[12],data[14]);
  // Material changes belong to the baked instance record. Surface-colour runs
  // carry RGBA only and visibility is compiled from the actual material field.
  if(/^water3-bridge309-(?:(?:top|shell)-(?:527|528|529|710)|joint-(?:528|529)-)/.test(key))
   for(let i=20;i<data.length;i+=28)data[i]=24;
  spatial.set(Y.Visibility.prepare(data,geom));return;
 }
 // The five stone treads at the Foreign Languages south doorway meet a
 // rigid upper landing. Fit their rise to the sloping ground at the outer
 // nosing, keeping the top tread at its original threshold elevation.
 if(key==='v30-foreign104-entry-restored-v16-west-flank-step'&&data.length===5*28){
  const treads=[0,28,56,84,112].sort((a,b)=>data[a+13]-data[b+13]);
  if(treads.every(i=>data[i+21]===104)){
   const first=treads[0],last=treads.at(-1);
   const toe=height(data[first+12]+data[first+8]/2,data[first+14]+data[first+10]/2)+.02;
   const datum=objectHeight(104,data[last+12],data[last+14]);
   const top=datum+data[last+13]+data[last+5]/2;
   for(let n=0;n<treads.length;n++){
    const i=treads[n],rise=toe+(top-toe)*(n+1)/treads.length;
    const dy=rise-(data[i+13]+data[i+5]/2);
    data[i+13]+=dy;spatial[5*(i/28)+1]+=dy;
   }
   return;
  }
 }
 // These shared wall and railing meshes span 2.4 local metres, while a box spans one.
 const panel=/^(?:perimeter335-rubble-\d-\d|perimeter336-east-tile-coping|north336-rail-panel|perimeter-east-rowlock|perimeter-south-cap-moulding)$/.test(key);
 const site=panel||key==='site-wall-coping'||key==='site-kerb'||/^(?:north336-|perimeter33[56]-)/.test(key);
 const planter=key.startsWith('centennial-planter-')||key.startsWith('centennial-pines-');
 const lawnTree=key.startsWith('teaching-court-tree-lawn-'),gardenPlanting=key.startsWith('linhu-bamboo-')||key.startsWith('linhu-garden-');
 const coping=key==='site-wall-coping',beds=coping&&fenceRuns?copingBeds(fenceRuns):null;
 if(key==='v30-cyl8_1')Y.LuceCourt?.fitWindows(key,data);
 // All 79 gate components, including its three signboards, stand on the
 // south path. The mapped building's terrain anchor is inside the courtyard.
 const huainingGate=key.startsWith('huaining79-')||key.startsWith('old-yard-402-');
 let gateDatum,statueDatum,altered=key==='island42-relief'&&!!islandGrade;
 if(key.startsWith('036-facade-')&&key.endsWith('-box'))altered=fitDorm31Frames(data);
 // The archived No. 1 gate sits midway between its two wing ends. The
 // centreline of way/1192032411 intersects that same line at
 // (-201.890704,127.258409), previously inside the northern stone jamb.
 if(key.startsWith('jingyuan165-gate-')||/^old-yard-165-(?:court|institute)-/.test(key)){
  for(let i=0;i<data.length;i+=28)if(data[i+21]===165){
   data[i+12]-=.026203646;data[i+14]-=1.230591186;altered=true;
  }
 }
 if(key==='061-entrance-061-entry-steps-box')altered=fitShaoyuanCourtSteps(data);
 for(let i=0,j=0;i<data.length;i+=28,j+=5){
  if(key==='036-facade-south-court-box'&&fitDorm31BalconyEnd(data,i))altered=true;
  if(Y.ChangchunFootbridge?.fitBoundaryRow(key,data,i))altered=true;
  if(data[i+21]===1116&&Y.LaoziWestGate){
   // The raw heritage generator already adds a ten-centimetre lift.
   statueDatum??=Y.LaoziWestGate.datum(height);
   Y.LaoziWestGate.fitRow(key,data,i);data[i+13]+=statueDatum-.10;
   spatial.set(Y.Visibility.prepare(data.subarray(i,i+28),geom),j);continue;
  }
  if(key==='plane'&&data[i+21]===1105&&Y.SnowMemorial?.fitLegacyLabel(data,i))altered=true;
  if(key==='box'&&data[i+21]===1105&&Y.SnowMemorial){
   Y.SnowMemorial.fitLegacyBox(data,i);altered=true;
  }
  if(data[i+21]===1117&&(key==='martyrs33-front'||key==='martyrs1117-masonry-front'||
     key==='martyrs1117-plaque'||key==='plane'&&data[i+20]===8)){
   // The PKU History Museum records four metres from the ground to the main
   // stone's peak. Register that point to the south face of the pebble court.
   const x=-167.64847,z=121.16858,bed=ground(x,z)+.264;
   const foot=.10+.16,scale=(bed+4-objectHeight(1117,x,z)-foot)/(3.15-.16);
   data[i+1]*=scale;data[i+5]*=scale;data[i+9]*=scale;
   data[i+13]=foot+(data[i+13]-foot)*scale;altered=true;
  }
  if(data[i+21]===187&&Y.ZhihuaEastCourt?.fitPlant(key,data,i)){
   data[i+13]+=height(data[i+12],data[i+14]);
   spatial.set(Y.Visibility.prepare(data.subarray(i,i+28),geom),j);continue;
  }
  if(data[i+21]===1108&&Y.CijiGate?.fitRow(key,data,i))altered=true;
  if(data[i+21]===144&&Y.LuceCourt?.fitFrame(key,data,i))altered=true;
  if(data[i+21]===26&&Y.ScienceTwoSouthPorch?.fitFrame(key,data,i))altered=true;
  if(data[i+21]===390&&Y.PavilionEaves?.fitFrame(key,data,i))altered=true;
  if(key==='landscape42-stone-slab-0.6-0.22-2.05'&&data[i+21]===390&&Y.Landscape42){
   // Keep the dressed stones bedded at their existing depth. On the east
   // flight the uphill lip touches the highest soil on the tread footprint.
   // The native hill surface carries a 6 cm finish above its radial profile.
   const uphillX=data[i+12]-data[i]*.5;
   const soil=Y.Landscape42.elevation(uphillX,data[i+14])+.06;
   const lift=soil+.008-(data[i+13]+data[i+5]*.5);
   if(lift>0){data[i+5]+=lift;data[i+13]+=lift*.5;altered=true;}
  }
  if(data[i+21]===125&&(fitPorticoSign(key,data,i)||Y.ShaoyuanEastPortico?.fitRow(key,data,i)))altered=true;
  if(data[i+21]===45){
   if(Y.HallStageRoof?.fitFrame(key,data,i))altered=true;
   if(Y.HallCourtRoof?.shared.has(key)&&Y.HallCourtRoof.fitRow(key,data,i))altered=true;
  }
  if(key==='box'&&data[i+21]===92&&Y.TeachingCourtModel?.fitWindow(data,i))altered=true;
  const x=data[i+12],z=data[i+14],id=data[i+21];
  if(key==='kangqiao-bank-ground-leaves'){
   const soil=Y.KangqiaoChannel?.sectionAt(x,z);
   if(Number.isFinite(soil)){data[i+13]=soil-.006;altered=true;continue;}
  }
  // The portal's mapped anchor is the Economics Bridge landing itself. Its
  // legacy heritage rows already contain the generic ten-centimetre lift.
  let dy=id===1120?objectHeight(id,x,z)-.10:undefined;
  if(key.startsWith('xueyi-east-flower-')||key==='qiu-visitor-lawn-low-forks')dy=height(x,z);
  if(huainingGate&&id===402){
   // Centre of the outer nosing in the old-yard-signs gate frame. The native
   // campus-land surface is 2 cm above the terrain interpolation here.
   gateDatum??=ground(-68.86145,-346.42354)+.02;
   dy=gateDatum;
   // Preserve the tops, but extend masonry and the ground-contact boxes to
   // the low corners of the sloping path so their sides meet the ground.
   if(key==='huaining79-steps'||key==='huaining79-threshold'||key==='huaining79-jamb'||
      key==='huaining79-west-masonry'||key==='huaining79-east-masonry'){
    const bottom=dy+data[i+13]-data[i+5]/2;
    let lowest=bottom;
    for(const u of [-.5,.5])for(const v of [-.5,.5]){
     const px=x+u*data[i]+v*data[i+8],pz=z+u*data[i+2]+v*data[i+10];
     lowest=Math.min(lowest,ground(px,pz));
    }
    const extension=bottom-lowest;
    data[i+5]+=extension;data[i+13]-=extension/2;altered=true;
   }
  }
  // The freestanding name stone shares Zhanggui Hall's pick target but
  // stands beside the path on higher ground, away from the hall's footing.
  if(id===414&&key.startsWith('shouren-centre-stone-'))dy=ground(x,z);
  // The pole shoes and the dressed slab are a single level installation.
  if(key.startsWith('wusi-track-fence-')||key==='box'&&(id===287||id===288)){
   const fenceY=Y.WusiCourtFence?.placement(key,data,i,height,objectHeight);
   if(fenceY!==undefined){dy=fenceY;altered=true;}
  }
  if(key.startsWith('wusi248-flag-'))dy=Y.WusiTrackApron?.heightAt(x,z,objectHeight)??height(x,z)+.02;
  if(key==='teaching-court-bamboo-upper-culms'||key==='teaching-court-bamboo-upper-leaves')dy=height(x,z);
  if(key==='office-ginkgo-pierced-stone-rail'){
   // The bay is modelled around the tree centre for shared instancing.
   // Interpolate the two post feet and the transverse grade of its stone bed.
   const {radius,count}=Y.SiteFabric.officeGinkgoRail,angle=Math.PI/count;
   const half=radius*Math.sin(angle),inset=radius*Math.cos(angle);
   const ux=data[i],uz=data[i+2],vx=data[i+8],vz=data[i+10],cx=x+inset*vx,cz=z+inset*vz;
   const left=height(cx-half*ux,cz-half*uz),right=height(cx+half*ux,cz+half*uz);
   data[i+1]=(right-left)/(2*half);
   data[i+9]=(height(cx+.1*vx,cz+.1*vz)-height(cx-.1*vx,cz-.1*vz))/.2;
   dy=(left+right)/2-inset*data[i+9];altered=true;
  }
  if(key==='water-245'&&id===245&&Y.MinghePond)dy=Y.MinghePond.level-.5;
  if(id===1105&&key==='box'&&Math.abs(data[i+5]-.024)<.001){
   // Seat the two independent forecourt flags on the mapped path grade.
   const ax=data[i]/2,az=data[i+2]/2,bx=data[i+8]/2,bz=data[i+10]/2;
   data[i+1]=height(x+ax,z+az)-height(x-ax,z-az);
   data[i+9]=height(x+bx,z+bz)-height(x-bx,z-bz);
   dy=height(x,z);altered=true;
  }
  if(id===1121&&Y.HaiyantangDisplay){dy=Y.HaiyantangDisplay.place(key,data,i,height);if(key==='box')altered=true;}
  if(id===1344&&Y.QianlongStele)dy=key.startsWith('poem-stele-')?Y.QianlongStele.stoneDatum(height):height(x,z);
  if(key.startsWith('langrun-bank-stone-'))dy=height(x,z);
  if(id===842&&key.startsWith('site-island-litter-')){
   // Fallen leaves rest on the inclined soil directly below each twig group.
   const dx=(height(x+.10,z)-height(x-.10,z))/.20,dz=(height(x,z+.10)-height(x,z-.10))/.20;
   data[i+1]=dx*data[i]+dz*data[i+2];data[i+9]=dx*data[i+8]+dz*data[i+10];altered=true;
  }
  // Long rails, sills and kerbs follow their two supports while upright posts stay plumb.
  if((site||id===0&&key==='box')&&!anchors.has(id)){
   const ax=data[i],az=data[i+2],bx=data[i+8],bz=data[i+10],lx=Math.hypot(ax,az),lz=Math.hypot(bx,bz);
   const bed=beds&&copingHeight(beds,x,z,ax,az);
   if(bed){dy=bed[0];data[i+1]+=bed[1];altered=true;}
   else{
    const alongX=panel||coping||key==='site-kerb'||lx>.72&&lx>lz*1.45;
    if(alongX||lz>.72&&lz>lx*1.45){
     const span=panel?2.4:1,dx=(alongX?ax:bx)*span/2,dz=(alongX?az:bz)*span/2;
     const a=height(x-dx,z-dz),b=height(x+dx,z+dz);
     dy=(a+b)/2;data[i+(alongX?1:9)]+=(b-a)/span;altered=true;
    }
   }
  }
  // Each planter kit shares one origin, including its soil, seats, light and tree.
  if(dy===undefined)dy=gardenPlanting?height(x,z)+.027:lawnTree?height(x,z)+.13:planter?height(x,z):objectHeight(id,x,z);
  data[i+13]+=dy;spatial[j+1]+=dy;
 }
 if(altered)spatial.set(Y.Visibility.prepare(data,geom));
}
// Millimetre corrections come from the visible floor triangles at build time.
// Columns and slabs extend down from their original tops. Free-standing
// fixtures move as rigid bodies. Refresh only the changed visibility records.
function fitFootings(key,rows,spatial,geometry,fits=Y.CampusTerrain.footings){
 const entries=fits?.[key];if(!entries?.length)return;
 const count=entries.length/3,changed=new Float32Array(count*28);
 for(let j=0;j<count;j++){
  const k=j*3,i=entries[k]*28,extension=entries[k+1]/1000;
  rows[i+5]+=extension;rows[i+13]+=entries[k+2]/1000-extension/2;
  changed.set(rows.subarray(i,i+28),j*28);
 }
 const bounds=Y.Visibility.prepare(changed,geometry);
 for(let j=0;j<count;j++)spatial.set(bounds.subarray(j*5,j*5+5),entries[j*3]*5);
}
Y.CampusTerrain={trimAsphalt,westPlateRow,emitWestPlate,fittedPathTrunks,hasFittedPath:source=>fittedPathSources.has(source),fitFootings,configure,height,walkHeight,objectHeight,ground,deckTop,walkFloor,sculptedFloor,hasCourt,courtFloor,hasWalkWalls,wallHits,registerDecks,isSurface,metricGround,metricRail,metricRoof,usesMetricCorners,metricDrawMesh,groundDrawMesh:metricDrawMesh,cutFootprint:excavate,stadiumInfield,warp,place,get ready(){return !!limits;}};
})(YY);
// Publish the transitive mesh/LOD set once. Superseded source meshes retain their
// original checksummed files in the source package and have no live GPU users.
YY.CampusTerrain.liveMeshes=function(scene){
 const ids=new Set();
 for(const b of scene.buckets){ids.add(b.mesh);for(const i of b.lods||[])ids.add(i);}
 const order=Array.from(ids).sort((a,b)=>a-b),map=new Map(order.map((id,i)=>[id,i]));
 return {...scene,meshes:order.map(i=>scene.meshes[i]),buckets:scene.buckets.map(b=>{
  const row={...b,mesh:map.get(b.mesh)};if(b.lods)row.lods=b.lods.map(i=>map.get(i));return row;
 })};
};
YY.CampusTerrain.apply=function(base,patch){
 if(!base||base.sourceHash!==patch.parent)throw Error('Terrain belongs to a different campus build');
 const chunks=base.chunks.concat(patch.chunks),buckets=base.buckets.concat(patch.newBuckets||[]);
 for(const [i,c] of patch.replacements)chunks[i]=c;
 for(const [i,d] of patch.updates){if(buckets[i].key!==d.key)throw Error('Different terrain bucket order');buckets[i]={...buckets[i],...d};}
 const live=YY.CampusTerrain.liveMeshes({...base,sourceHash:patch.hash,meshes:base.meshes.concat(patch.meshes),chunks,buckets,stats:patch.stats,packedStats:patch.packedStats});
 for(const i of patch.halfUV||[])live.meshes[i]={...live.meshes[i],halfUV:true};
 for(const [i,mode] of patch.projectedUV||[])live.meshes[i]={...live.meshes[i],projectedUV:mode};
 for(const [i,hint] of patch.waterBounds||[])live.meshes[i]={...live.meshes[i],bakedWaterBounds:hint};
 return live;
};
