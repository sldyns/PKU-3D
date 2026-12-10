/* Consolidated Stage-2 core systems: terrain/TIN surface, canopy branching, route arrivals, and dining focal group. */
(function(Y){
'use strict';
const {M,Geo:G,Footprints:F}=Y;

// 1. CampusTerrain + LibraryEastEntry + ShaoyuanPortico
{
 const fineWallBins=new Map(),wallRegions=new Map(),wallBins=new Map(),bins=new Map(),anchors=new Map(),binSize=32,walkBinSize=4;
 let coordinates,indices,nodes=[],faces=[],limits,epoch=0,groundFaces={},floorTiles=null,walkTileSize=0,singleFloor=null,knownCourts=new Set(),legacyWalls=null;
 let sculptedGround=[],sampleX=NaN,sampleZ=NaN,sampleFaces=null,fullCell=null,islandFloor=null,islandGrade=null;
 const westPlateKey='weixiu-west-ground-plate',westPlate={x:-887.5,z:-297.5,width:745,depth:875,height:1.8},legacyWestPlate={x:-887.5,z:-170,width:745,depth:620,height:1.8};
 let activeWestPlate=legacyWestPlate;
 const museumConnector='history240-shell-history240-road-connector',sportsEntryApron='043-road-entry-paving',shaoyuanCourtApron='061-entrance-approach-paving';
 const fittedPathTrunks=new Set([800251,800486,800556,800589,813515,813588,814000,839260,839262,839264,839273,839280,839281,839282,839283,850085,850113,850123,850546,850547]);
 let fittedPathSources=new Set();

 function configure(spec,flat={},floor=Y.CanopySurvey?.survey?.islandFloor){
  Y.KangqiaoChannel?.reset();
  sampleX=sampleZ=NaN;sampleFaces=fullCell=null;groundFaces=flat;islandFloor=floor;
  if(!spec||spec.version!==1)throw Error('Unknown campus relief');
  islandGrade=spec.islandGrade||null;bins.clear();anchors.clear();
  coordinates=new Float64Array(spec.vertices);indices=new Uint32Array(spec.triangles);
  nodes=new Array(coordinates.length/3);faces=new Array(indices.length/3);limits=[Infinity,Infinity,-Infinity,-Infinity];
  for(let i=0;i<coordinates.length;i+=3){
   const x=coordinates[i],z=coordinates[i+1];coordinates[i+2]/=100;
   limits[0]=Math.min(limits[0],x);limits[1]=Math.min(limits[1],z);limits[2]=Math.max(limits[2],x);limits[3]=Math.max(limits[3],z);
  }
  for(const [id,cm] of spec.anchors)anchors.set(id,cm/100);
  for(const f of Y.CAMPUS?.features||[])if(f.properties?.kind==='water'&&f.properties.pickId!==252&&!anchors.has(f.properties.pickId))anchors.set(f.properties.pickId,0);
  activeWestPlate=legacyWestPlate;
  if(anchors.has(1108))for(const id of Y.CijiWillowBank?.profiles.keys()||[])anchors.set(id,anchors.get(1108));
  Y.CampusTerrain.shadowFloor=.48+Math.min(0,anchors.get(252)??0);
  for(let i=0;i<indices.length;i+=3){
   const a=3*indices[i],b=3*indices[i+1],c=3*indices[i+2];
   const ax=coordinates[a],az=coordinates[a+1],bx=coordinates[b],bz=coordinates[b+1],cx=coordinates[c],cz=coordinates[c+1];
   if(!((bx-ax)*(cz-az)-(bz-az)*(cx-ax)))throw Error('Degenerate terrain triangle');
   const left=Math.floor(Math.min(ax,bx,cx)/binSize),right=Math.floor(Math.max(ax,bx,cx)/binSize);
   const top=Math.floor(Math.min(az,bz,cz)/binSize),bottom=Math.floor(Math.max(az,bz,cz)/binSize);
   for(let row=top;row<=bottom;row++)for(let col=left;col<=right;col++){const key=col+row*65536;let g=bins.get(key);if(!g)bins.set(key,g=[]);g.push(i/3);}
  }
 }
 const terrainNode=index=>{const s=3*index;return nodes[index]||(nodes[index]=[coordinates[s],coordinates[s+1],coordinates[s+2]]);};
 const cross=(a,b,x,z)=>(b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0]);
 const inside=(t,x,z)=>cross(t.a,t.b,x,z)>=-1e-7&&cross(t.b,t.c,x,z)>=-1e-7&&cross(t.c,t.a,x,z)>=-1e-7;
 function terrainFace(index){
  if(faces[index])return faces[index];
  const start=3*index,a=terrainNode(indices[start]);let b=terrainNode(indices[start+1]),c=terrainNode(indices[start+2]),det=cross(a,b,c[0],c[1]);
  if(det<0){[b,c]=[c,b];det=-det;}
  const dx=((b[2]-a[2])*(c[1]-a[1])-(c[2]-a[2])*(b[1]-a[1]))/det,dz=((b[0]-a[0])*(c[2]-a[2])-(c[0]-a[0])*(b[2]-a[2]))/det;
  return faces[index]={a,b,c,dx,dz,constant:a[2]-a[0]*dx-a[1]*dz,stamp:0,box:[Math.min(a[0],b[0],c[0]),Math.min(a[1],b[1],c[1]),Math.max(a[0],b[0],c[0]),Math.max(a[1],b[1],c[1])]};
 }
 function faceGroup(key){const g=bins.get(key);if(g&&typeof g[0]==='number')for(let i=0;i<g.length;i++)g[i]=terrainFace(g[i]);return g;}
 function cells(box,fn,size=binSize){
  const l=Math.floor(box[0]/size),r=Math.floor(box[2]/size),b=Math.floor(box[3]/size);
  for(let j=Math.floor(box[1]/size);j<=b;j++)for(let i=l;i<=r;i++)fn(i+j*65536);
 }
 function terrainGroup(x,z){
  const bx=Math.floor(x/binSize),bz=Math.floor(z/binSize),group=faceGroup(bx+bz*65536);
  if(!group||group.length<64)return group;
  const left=bx*binSize,top=bz*binSize,size=binSize/4;
  if(!group.fine){
   const parts=Array.from({length:16},()=>[]);
   for(const tri of group){
    const [x0,z0,x1,z1]=tri.box,det=cross(tri.a,tri.b,tri.c[0],tri.c[1]),margin=2e-7*Math.max(x1-x0,z1-z0)/det+1e-9;
    const c0=Math.max(0,Math.floor((x0-margin-left)/size)),c1=Math.min(3,Math.floor((x1+margin-left)/size));
    const r0=Math.max(0,Math.floor((z0-margin-top)/size)),r1=Math.min(3,Math.floor((z1+margin-top)/size));
    for(let row=r0;row<=r1;row++)for(let col=c0;col<=c1;col++)parts[4*row+col].push(tri);
   }
   group.fine=parts;
  }
  return group.fine[4*Math.floor((z-top)/size)+Math.floor((x-left)/size)];
 }
 function faceAt(x,z){const g=terrainGroup(x,z);if(g)for(let i=0;i<g.length;i++)if(inside(g[i],x,z))return g[i];return null;}
 const locate=(x,z)=>limits?faceAt(Math.max(limits[0],Math.min(limits[2],x)),Math.max(limits[1],Math.min(limits[3],z))):null;
 function height(x,z){if(!limits)return 0;x=Math.max(limits[0],Math.min(limits[2],x));z=Math.max(limits[1],Math.min(limits[3],z));const t=faceAt(x,z);return t?t.dx*x+t.dz*z+t.constant:0;}
 function prepareHeightCell(group){
  sampleFaces=[];const right=sampleX+4,bottom=sampleZ+4;
  for(const t of group||[]){
   let covers=true;
   const outside=(a,b)=>{
    const hx=b[1]<a[1]?right:sampleX,hz=b[0]>a[0]?bottom:sampleZ;if(cross(a,b,hx,hz)<-1e-7)return true;
    const lx=b[1]<a[1]?sampleX:right,lz=b[0]>a[0]?sampleZ:bottom;if(cross(a,b,lx,lz)<-1e-7)covers=false;return false;
   };
   if(outside(t.a,t.b)||outside(t.b,t.c)||outside(t.c,t.a))continue;
   if(covers){fullCell=t;break;}
   sampleFaces.push(t);
  }
 }
 function walkHeight(x,z){
  if(!limits)return 0;x=Math.max(limits[0],Math.min(limits[2],x));z=Math.max(limits[1],Math.min(limits[3],z));let t;
  if(x>=sampleX&&x<sampleX+4&&z>=sampleZ&&z<sampleZ+4){if(!sampleFaces)prepareHeightCell(terrainGroup(x,z));t=fullCell;for(const c of sampleFaces)if(inside(c,x,z)){t=c;break;}}
  else{sampleX=4*Math.floor(x/4);sampleZ=4*Math.floor(z/4);sampleFaces=fullCell=null;t=faceAt(x,z);}
  return t?t.dx*x+t.dz*z+t.constant:0;
 }
 const objectHeight=(id,x,z)=>id===1116&&Y.LaoziWestGate?Y.LaoziWestGate.datum(height):anchors.get(id)??height(x,z);
 const ground=(x,z)=>height(x,z)+(Y.Landscape42?.elevation(x,z)||0);

 const libraryEntryBounds=[29.42,148.65,44.20,156.35];
 const weiliApronCut={bounds:[31.33046,-18.46155,34.80145,-17.04249],cutPolygons:[[[31.33046126,-18.23994286],[34.72323203,-18.46154158],[34.80144334,-17.26409309],[31.40867257,-17.04249437]]]};
 const [doorX,northZ,forecourtX,southZ]=libraryEntryBounds;
 Y.LibraryEastEntry={bounds:libraryEntryBounds,walkArea:{pickId:1,ring:[[doorX,northZ],[forecourtX,northZ],[forecourtX,southZ],[doorX,southZ],[doorX,northZ]]}};

 const porticoWorld=Y.ShaoyuanEastPortico?.world||(([x,z])=>[-320.2+z,324-x]),porticoPaving=.04;
 const porticoRing=[[-8.5,3.41],[3.89,3.41],[3.89,1.73],[9.9,1.73],[9.9,6.5],[8.5,6.5],[8.5,5.52],[-8.5,5.52],[-8.5,3.41]];
 function porticoTread(rows,i){
  if(Y.ShaoyuanEastPortico)return Y.ShaoyuanEastPortico.isTread(rows,i);
  if(rows[i+21]!==125||rows[i+20]!==10||Math.abs(rows[i+14]-324)>.001||Math.abs(Math.hypot(rows[i],rows[i+2])-17)>.001||Math.abs(rows[i+5]-.16)>.001||Math.abs(Math.hypot(rows[i+8],rows[i+10])-1)>.001)return -1;
  const tread=(5.02-(rows[i+12]+320.2))/.37,nearest=Math.round(tread);
  return nearest>=0&&nearest<4&&Math.abs(tread-nearest)<.001?nearest:-1;
 }
 function fitPorticoRamp(key,geometry,row){
  if(key===Y.ShaoyuanEastPortico?.rampKey)return Y.ShaoyuanEastPortico.fitRamp(key,geometry,row,height,objectHeight(125,row[12],row[14]));
  if(key!=='shaoyuan125-entry164-north-ramp'||row.length!==28||row[21]!==125||row[20]!==10)return null;
  const v=new Float32Array(geometry.v),anchor=objectHeight(125,row[12],row[14]);
  for(let i=0;i<v.length;i+=24){
   let changed=false;
   for(let j=i;j<i+24;j+=8){if(Math.abs(v[j+1])>.0001)continue;const x=row[0]*v[j]+row[8]*v[j+2]+row[12],z=row[2]*v[j]+row[10]*v[j+2]+row[14];v[j+1]+=height(x,z)+porticoPaving-anchor-row[13];changed=true;}
   if(changed){const edge=k=>[v[i+k]-v[i],v[i+k+1]-v[i+1],v[i+k+2]-v[i+2]],n=M.cross(edge(8),edge(16)),len=Math.hypot(...n);if(len)for(let j=i;j<i+24;j+=8)for(let k=0;k<3;k++)v[j+3+k]=n[k]/len;}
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
  if(Y.ShaoyuanEastPortico){rows[i+13]=board?3.10:3.12;rows[i+5]*=.96;Y.ShaoyuanEastPortico.moveRow(rows,i);}
  if(board){rows.set(M.color('#523936'),i+16);rows[i+20]=29;}
  return true;
 }
 Y.ShaoyuanPortico={walkArea:{pickId:125,ring:(Y.ShaoyuanEastPortico?.ring()||porticoRing).map(porticoWorld)},world:porticoWorld,paving:porticoPaving,tread:porticoTread,fitRamp:fitPorticoRamp};

 function deckTop(key){
  if(key.startsWith('weiming-bridge-bank-')&&key.endsWith('-dry'))return true;
  if(key===Y.LangrunNorthFootbridge?.deckKey||key===Y.ChangchunFootbridge?.deckKey)return true;
  if(/^alumnibridge1131-(?:deck|slope-(?:-1|1))$/.test(key))return true;
  if(key==='water280-flat-bridge-top'||key===Y.KangqiaoChannel?.deckKey)return true;
  return /^(?:weiming310-(?:deck|joint|approach)-(?!shell)|water3-bridge309-(?:top|joint)-|water358-crossing-top|site-walk-science3-(?:border|inset)$|047-(?:deck|approach|joints)$)/.test(key);
 }
 function registerDecks(surfaceMesh){
  Y.CampusTerrain.westGate=surfaceMesh?.westGate;
  Y.CampusTerrain.openXiaojingPavilion=surfaceMesh?.openXiaojingPavilion===true;
  const guideMeshes=new WeakMap();
  Y.BridgeGuides?.install(surfaceMesh?.bridgeGuides,unpackWalkways,(source,x,z)=>{let mesh=guideMeshes.get(source);if(!mesh){mesh=indexWalkways(source);guideMeshes.set(source,mesh);}return floorInRange(mesh,x,z,0,mesh.indices.length,Infinity);});
  Y.CampusTerrain.buildingPorches=surfaceMesh?.buildingPorches||surfaceMesh?.langrunPorches||[];
  fittedPathSources=new Set(surfaceMesh?.fittedPathSources||[]);
  sculptedGround=(surfaceMesh?.sculpted||[]).map(source=>({...source,data:null}));
  fineWallBins.clear();wallBins.clear();wallRegions.clear();floorTiles=null;singleFloor=null;knownCourts=new Set();
  if(surfaceMesh?.version===2){
   const {tileSize,tiles,courtIds}=surfaceMesh;
   if(!Number.isSafeInteger(tileSize)||tileSize<walkBinSize||tileSize%walkBinSize)throw Error('Invalid campus walk tile size');
   walkTileSize=tileSize;floorTiles=new Map(tiles);knownCourts=new Set(courtIds);
  }else if(surfaceMesh){singleFloor={source:surfaceMesh};knownCourts=new Set((surfaceMesh.courts||[]).map(row=>row[0]));}
  const walls=surfaceMesh?.obstacles;legacyWalls=walls?.version===2?null:walls;
  if(walls?.version===2)for(const r of walls.regions){const entry={mesh:r.mesh};cells(r.bounds,key=>{let g=wallRegions.get(key);if(!g)wallRegions.set(key,g=[]);g.push(entry);},walkBinSize);}
 }
 function unpackWalkways(input){
  if(Array.isArray(input)){const indices=Uint32Array.from({length:input.length/3},(_,i)=>i);return {p:new Float32Array(input),indices,crossingEnd:input.crossingEnd??indices.length};}
  const {vertices,crossingEnd,indexCount}=input;
  if(input.version!==1||!Number.isSafeInteger(vertices)||vertices<0||!Number.isSafeInteger(indexCount)||indexCount%3!==0||!Number.isSafeInteger(crossingEnd)||crossingEnd%3!==0||crossingEnd<0||crossingEnd>indexCount)throw Error('Invalid campus walk mesh');
  const bytes=atob(input.payload),p=new Float32Array(vertices*3),bits=new Uint32Array(p.buffer),indices=new Uint32Array(indexCount);let pos=0,previous=0;
  const word=()=>{let value=0;for(let shift=0;shift<=28&&pos<bytes.length;shift+=7){const n=bytes.charCodeAt(pos++);value|=(n&127)<<shift;if(n<128)return value>>>0;}throw Error('Truncated campus walk mesh');};
  for(let i=0;i<bits.length;i++)bits[i]=word()^(i>=3?bits[i-3]:0);
  for(let i=0;i<indexCount;i++){const n=word();previous+=(n>>>1)^-(n&1);if(previous<0||previous>=vertices)throw Error('Invalid campus walk vertex');indices[i]=previous;}
  if(pos!==bytes.length)throw Error('Unexpected campus walk data');
  return {p,indices,crossingEnd};
 }
 function indexWalls(mesh){
  const {p,indices}=unpackWalkways(mesh),sameXZ=(a,b)=>p[a]===p[b]&&p[a+2]===p[b+2];
  for(let i=0;i<indices.length;i+=3){
   let a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3;
   if(sameXZ(b,c))[a,b,c]=[b,c,a];else if(sameXZ(c,a))[a,b,c]=[c,a,b];
   const vertical=sameXZ(a,b);if(vertical&&p[a+1]>p[b+1])[a,b]=[b,a];
   const box=[Math.min(p[a],p[b],p[c])-.3,Math.min(p[a+2],p[b+2],p[c+2])-.3,Math.max(p[a],p[b],p[c])+.3,Math.max(p[a+2],p[b+2],p[c+2])+.3];
   const tri={p,a,b,c,box,low:Math.min(p[a+1],p[b+1],p[c+1]),high:Math.max(p[a+1],p[b+1],p[c+1]),vertical,points:null};
   cells(box,key=>{let bin=wallBins.get(key);if(!bin)wallBins.set(key,bin=[]);bin.push(tri);},walkBinSize);
  }
 }
 function indexWalkways(source){
  const mesh=unpackWalkways(source),courtRanges=new Map(),walkBins=new Map();let end=mesh.indices.length;
  for(const [id,a,b] of [...source.courts||[]].reverse()){
   if(!Number.isInteger(id)||courtRanges.has(id)||!Number.isSafeInteger(a)||a%3||a<mesh.crossingEnd||a>=b||b!==end)throw Error('Invalid courtyard walk range');
   courtRanges.set(id,[a,b]);end=a;
  }
  mesh.pavingEnd=end;const {p,indices}=mesh;
  for(let i=0;i<indices.length;i+=3){
   const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3;
   cells([Math.min(p[a],p[b],p[c]),Math.min(p[a+2],p[b+2],p[c+2]),Math.max(p[a],p[b],p[c]),Math.max(p[a+2],p[b+2],p[c+2])],key=>{let bin=walkBins.get(key);if(!bin)walkBins.set(key,bin=[]);bin.push(i);},walkBinSize);
  }
  return {...mesh,courts:courtRanges,bins:walkBins,fine:new Map()};
 }
 function floorRegion(x,z){
  if(!floorTiles){if(singleFloor?.source)singleFloor=indexWalkways(singleFloor.source);return singleFloor;}
  const key=Math.floor(x/walkTileSize)+65536*Math.floor(z/walkTileSize);let region=floorTiles.get(key);
  if(region&&!region.bins){region=indexWalkways(region);floorTiles.set(key,region);}
  return region;
 }
 function floorCandidates(mesh,x,z){
  const ix=Math.floor(x/walkBinSize),iz=Math.floor(z/walkBinSize),key=ix+65536*iz,coarse=mesh.bins.get(key);
  if(!coarse||coarse.length<48)return coarse;
  let fine=mesh.fine.get(key);
  if(!fine){
   fine=Array.from({length:16},()=>[]);const {p,indices}=mesh,ox=ix*walkBinSize,oz=iz*walkBinSize;
   for(const i of coarse){
    const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3,bx=p[b]-p[a],cx=p[c]-p[a],bz=p[b+2]-p[a+2],cz=p[c+2]-p[a+2];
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
  const group=floorCandidates(mesh,x,z);if(!group)return null;
  const {p,indices}=mesh;let best=null;
  for(const i of group){
   if(i<start)continue;if(i>=end)break;
   const a=indices[i]*3,b=indices[i+1]*3,c=indices[i+2]*3,bx=p[b]-p[a],bz=p[b+2]-p[a+2],cx=p[c]-p[a],cz=p[c+2]-p[a+2],det=bx*cz-bz*cx;
   if(Math.abs(det)<1e-9)continue;
   const dx=x-p[a],dz=z-p[a+2],u=(dx*cz-dz*cx)/det,v=(bx*dz-bz*dx)/det;
   if(u>=-1e-7&&v>=-1e-7&&u+v<=1+1e-7){const y=p[a+1]+u*(p[b+1]-p[a+1])+v*(p[c+1]-p[a+1]);if(y<=ceiling)best=Math.max(best??-Infinity,y);}
  }
  return best;
 }
 function walkFloor(x,z,crossingOnly=false,ceiling=Infinity){const m=floorRegion(x,z);return m?floorInRange(m,x,z,0,crossingOnly?m.crossingEnd:m.pavingEnd,ceiling):null;}
 function unpackGround([count,encoded],Type){
  const bytes=atob(encoded),out=new Type(count);let off=0,previous=0;
  const word=()=>{let result=0;for(let shift=0;shift<=28&&off<bytes.length;shift+=7){const b=bytes.charCodeAt(off++);result|=(b&127)<<shift;if(b<128)return result>>>0;}throw Error('Invalid sculpted ground word');};
  for(let i=0;i<count;){const n=word();if(n){previous+=(n>>>1)^-(n&1);out[i++]=previous;}else{const run=word();if(!run||i+run>count)throw Error('Invalid sculpted ground run');out.fill(previous,i,i+run);i+=run;}}
  if(off!==bytes.length)throw Error('Unexpected sculpted ground data');return out;
 }
 function sculptedFloor(x,z){
  for(const grid of sculptedGround){
   const gx=(x-grid.ox)/grid.step,gz=(z-grid.oz)/grid.step;if(gx<0||gz<0||gx>=grid.cols||gz>=grid.rows)continue;
   if(!grid.data){
    const edges=unpackGround(grid.boundary,Int32Array),boundary=new Map();
    for(let i=0;i<edges.length;){const cell=edges[i++],n=edges[i++],rings=[];for(let j=0;j<n;j++){const len=edges[i++];rings.push(edges.subarray(i,i+len));i+=len;}boundary.set(cell,rings);}
    const fine=unpackGround(grid.fine,Int32Array),refined=new Map();
    for(let i=0;i<fine.length;i+=26)refined.set(fine[i],fine.subarray(i+1,i+26));
    grid.data={heights:unpackGround(grid.heights,Int16Array),mask:atob(grid.mask),boundary,refined};
   }
   const ix=Math.floor(gx),iz=Math.floor(gz),cell=iz*grid.cols+ix;
   let u=gx-ix,v=gz-iz,width=grid.cols+1,offset=iz*width+ix,heights=grid.data.heights;const {mask,boundary,refined}=grid.data;
   if(!(mask.charCodeAt(cell>>>3)&(1<<(cell&7)))){
    const rings=boundary.get(cell);
    if(!rings||!rings.some(ring=>{for(let i=0,j=ring.length-2;i<ring.length;j=i,i+=2)if((ring[i+1]-ring[j+1])*(4096*u-ring[j])-(ring[i]-ring[j])*(4096*v-ring[j+1])<0)return false;return true;}))continue;
   }
   const fine=refined.get(cell);
   if(fine){u*=4;v*=4;const i=Math.floor(u),j=Math.floor(v);heights=fine;width=5;offset=j*width+i;u-=i;v-=j;}
   const a=heights[offset],b=heights[offset+1],c=heights[offset+width],d=heights[offset+width+1];
   return (a+(u>=v?u*(b-a)+v*(d-b):v*(c-a)+u*(d-c)))/1000;
  }
  return null;
 }
 const hasCourt=id=>knownCourts.has(id);
 function courtFloor(id,x,z,ceiling=Infinity){
  if(!hasCourt(id))return null;const mesh=floorRegion(x,z),area=mesh?.courts.get(id);if(!area)return null;
  const water=mesh.courts.get(-id);if(water&&floorInRange(mesh,x,z,water[0],water[1],Infinity)!==null)return null;
  return floorInRange(mesh,x,z,area[0],area[1],ceiling);
 }
 function hasWalkWalls(x,z){
  const key=Math.floor(x/walkBinSize)+65536*Math.floor(z/walkBinSize);
  if(legacyWalls){indexWalls(legacyWalls);legacyWalls=null;}
  const regions=wallRegions.get(key);if(regions){for(const r of regions)if(r.mesh){indexWalls(r.mesh);r.mesh=null;}wallRegions.delete(key);}
  return wallBins.has(key);
 }
 function clipWall(points,h,above){
  const out=[];
  for(let i=0;i<points.length;i++){const a=points[i],b=points[(i+1)%points.length],keep=above?a[1]>=h:a[1]<=h;if(keep)out.push(a);if(keep!==(above?b[1]>=h:b[1]<=h)){const t=(h-a[1])/(b[1]-a[1]);out.push([a[0]+t*(b[0]-a[0]),h,a[2]+t*(b[2]-a[2])]);}}
  return out;
 }
 function hitsVerticalWall(tri,x,z,low,high,radius){
  const {p,a,b,c}=tri,bottom=p[a+1],top=p[b+1],tip=p[c+1];let first=0,last=1;
  if(bottom>high)first=(bottom-high)/(bottom-tip);else if(tip>high)last=(high-bottom)/(tip-bottom);
  if(top<low)first=Math.max(first,(low-top)/(tip-top));else if(tip<low)last=Math.min(last,(top-low)/(top-tip));
  const dx=p[c]-p[a],dz=p[c+2]-p[a+2],px=x-p[a],pz=z-p[a+2],t=Math.max(first,Math.min(last,(px*dx+pz*dz)/(dx*dx+dz*dz||1)));
  return (px-t*dx)**2+(pz-t*dz)**2<=radius*radius;
 }
 function wallHits(x,z,low,high,radius){
  if(!hasWalkWalls(x,z))return false;
  const ix=Math.floor(x/walkBinSize),iz=Math.floor(z/walkBinSize),key=ix+65536*iz;let group=wallBins.get(key);
  if(group.length>=64){
   let fine=fineWallBins.get(key);
   if(!fine){
    fine=Array.from({length:16},()=>[]);const ox=ix*walkBinSize,oz=iz*walkBinSize;
    for(const tri of group){const b=tri.box,u0=Math.max(0,Math.floor(b[0])-ox),u1=Math.min(3,Math.floor(b[2])-ox),v0=Math.max(0,Math.floor(b[1])-oz),v1=Math.min(3,Math.floor(b[3])-oz);for(let v=v0;v<=v1;v++)for(let u=u0;u<=u1;u++)fine[v*4+u].push(tri);}
    fineWallBins.set(key,fine);
   }
   group=fine[(Math.floor(z)-iz*walkBinSize)*4+Math.floor(x)-ix*walkBinSize];
  }
  for(const tri of group){
   const b=tri.box;if(tri.high<low||tri.low>high||x<b[0]||x>b[2]||z<b[1]||z>b[3])continue;
   if(tri.vertical){if(hitsVerticalWall(tri,x,z,low,high,radius))return true;continue;}
   let poly=tri.points;if(!poly){const {p,a,b:pb,c}=tri;poly=tri.points=[p.subarray(a,a+3),p.subarray(pb,pb+3),p.subarray(c,c+3)];}
   if(tri.low<low)poly=clipWall(poly,low,true);if(tri.high>high)poly=clipWall(poly,high,false);
   let positive=false,negative=false;
   for(let i=0;i<poly.length;i++){
    const a=poly[i],c=poly[(i+1)%poly.length],dx=c[0]-a[0],dz=c[2]-a[2],px=x-a[0],pz=z-a[2],t=Math.min(1,Math.max(0,(dx*px+dz*pz)/(dx*dx+dz*dz||1)));
    if((px-t*dx)**2+(pz-t*dz)**2<=radius*radius)return true;
    const side=dx*pz-dz*px;positive||=side>1e-9;negative||=side<-1e-9;
   }
   if(poly.length>=3&&positive!==negative)return true;
  }
  return false;
 }

 const matchesWestPlate=(rows,i,plate)=>rows[i+20]===13&&rows[i+21]===999999&&rows[i]===plate.width&&rows[i+10]===plate.depth&&rows[i+12]===plate.x&&rows[i+14]===plate.z&&Math.abs(rows[i+5]-plate.height)<.00001;
 function westPlateRow(rows){if(!rows)return -1;for(let i=0;i<rows.length;i+=28)if(matchesWestPlate(rows,i,westPlate)||matchesWestPlate(rows,i,legacyWestPlate))return i;return -1;}
 function emitWestPlate(engine,rows){const i=westPlateRow(rows);if(i<0)return;activeWestPlate=matchesWestPlate(rows,i,legacyWestPlate)?legacyWestPlate:westPlate;engine.add(westPlateKey,G.box(),rows.slice(i,i+16),'#e2e3d8',rows.slice(i+20,i+24),rows.slice(i+24,i+28));}
 const marketBed={left:-822,right:-799,north:-178,south:-126,shoulder:4};
 const marketBedRing=m=>{const {left,right,north,south}=marketBed,l=left-m,r=right+m,n=north-m,s=south+m;return [[l,n],[r,n],[r,s],[l,s],[l,n]];};
 function marketBedFaces(){
  const ring=marketBedRing(0),{left,right,north,south,shoulder}=marketBed,result=[],sides=[new Map(),new Map(),new Map(),new Map()],visited=new Set();
  cells([left,north,right,south],key=>{
   for(const t of faceGroup(key)||[]){
    if(visited.has(t))continue;visited.add(t);
    let poly=[t.c,t.b,t.a].map(([x,z])=>[x,0,z]);
    for(let i=1;i<ring.length&&poly.length;i++)poly=clipAgainst(poly,ring[i-1],ring[i]);
    if(poly.length<3)continue;
    const points=poly.map(([x,,z])=>[x,t.dx*x+t.dz*z+t.constant+.02,z]);
    for(const p of points){const [x,,z]=p;if(Math.abs(z-north)<1e-7)sides[0].set(x,p);if(Math.abs(x-right)<1e-7)sides[1].set(z,p);if(Math.abs(z-south)<1e-7)sides[2].set(-x,p);if(Math.abs(x-left)<1e-7)sides[3].set(-z,p);}
    for(let i=2;i<points.length;i++)result.push([points[0],points[i-1],points[i]]);
   }
  });
  const base=objectHeight(999999,activeWestPlate.x,activeWestPlate.z)-.20;
  const outside=([x,,z])=>[x+shoulder*(2*x-left-right)/(right-left),base,z+shoulder*(2*z-north-south)/(south-north)];
  for(const side of sides){const pts=[...side.entries()].sort((a,b)=>a[0]-b[0]).map(([,p])=>p);for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],c=outside(b),d=outside(a);result.push([a,b,c],[a,c,d]);}}
  return result;
 }
 function chengzeBasinRing(plate){
  const explicit=Y.ChengzePond?.ring||Y.CAMPUS?.features?.find(f=>f.properties?.kind==='water'&&f.properties.id!=='way/1030346272'&&f.properties.bounds?.[0]>-1100&&f.properties.bounds?.[2]<-850&&f.properties.bounds?.[1]>-350&&f.properties.bounds?.[3]<-120)?.geometry?.coordinates?.[0];
  const raw=explicit||Array.from({length:17},(_,i)=>{const a=2*Math.PI*(i%16)/16;return [-977.5+21*Math.cos(a),-232.5+16*Math.sin(a)];}),n=raw.length>1?raw.length-1:raw.length;
  let cx=0,cz=0;for(let i=0;i<n;i++){cx+=raw[i][0];cz+=raw[i][1];}cx/=n;cz/=n;
  const ring=raw.map(([px,pz])=>[cx+(px-cx)*1.18,cz+(pz-cz)*1.18]),left=plate.x-plate.width/2,right=plate.x+plate.width/2,top=plate.z-plate.depth/2,bottom=plate.z+plate.depth/2;
  return ring.every(([px,pz])=>px>left+1&&px<right-1&&pz>top+1&&pz<bottom-1)?ring:null;
 }
 function westPlateMesh(){
  const plate=activeWestPlate,{x,z,width,depth}=plate,right=x+width/2,lawn=Y.CAMPUS.features.find(f=>f.properties.id==='way/849765905'),ring=lawn.geometry.coordinates[0],low=[];
  for(let i=1;i<ring.length;i++){const a=ring[i-1],b=ring[i];if(a[0]<=right)low.push(a);if((a[0]<right)!==(b[0]<right)){const t=(right-a[0])/(b[0]-a[0]);low.push([right,a[1]+(b[1]-a[1])*t]);}}
  low.push(low[0]);
  const chengze=chengzeBasinRing(plate),rect=[[x-width/2,z-depth/2],[right,z-depth/2],[right,z+depth/2],[x-width/2,z+depth/2],[x-width/2,z-depth/2]];
  const sink=Math.max(0,objectHeight(999999,x,z)),floor=.5-sink/plate.height,g=new G.Geometry(),box=G.box().v;
  for(let i=0;i<box.length;i+=24)if(box[i+3]<.9&&box[i+4]<.9)g.v.push(...box.slice(i,i+24));
  const local=(p,y)=>[(p[0]-x)/width,y,(p[1]-z)/depth],holes=[low,marketBedRing(marketBed.shoulder)];if(chengze)holes.push(chengze);
  for(const [rings,y] of [[[rect,...holes],.5],[[low],floor],...(chengze?[[[chengze],floor]]:[])])for(const tri of F.capTriangles(rings)){const pts=tri.map(p=>local(p,y));g.tri(...pts,pts.map(v=>[v[0]+.5,.5-v[2]]));}
  for(const face of marketBedFaces()){const pts=face.map(([wx,wy,wz])=>local([wx,wz],.5+(wy-(sink-.20))/plate.height));g.tri(...pts,pts.map(v=>[v[0]+.5,.5-v[2]]));}
  const edges=[],sign=F.area(low)>0;
  for(let i=1;i<low.length;i++){let a=low[i-1],b=low[i];if(a[0]===right&&b[0]===right){edges.push(a,b);continue;}if(!sign)[a,b]=[b,a];g.quad(local(a,.5),local(a,floor),local(b,floor),local(b,.5));}
  if(chengze){const cSign=F.area(chengze)>0;for(let i=1;i<chengze.length;i++){let a=chengze[i-1],b=chengze[i];if(!cSign)[a,b]=[b,a];g.quad(local(a,.5),local(a,floor),local(b,floor),local(b,.5));}}
  if(edges.length!==2)throw Error('Review the Weixiu garden boundary at the west plate edge');
  const east=[rect[1],...edges.sort((a,b)=>a[1]-b[1]),rect[2]];
  for(let i=1;i<east.length;i++){
   const a=east[i],b=east[i-1],top=i===2?floor:.5,pts=[local(a,-.5),local(b,-.5),local(b,top),local(a,top)],uv=pts.map(p=>[.5-p[2],p[1]+.5]);
   g.tri(pts[0],pts[1],pts[2],uv.slice(0,3));g.tri(pts[0],pts[2],pts[3],[uv[0],uv[2],uv[3]]);
  }
  return {v:new Float32Array(g.v),detailWidth:0};
 }
 function exposeWeixiuBed(vertices){
  const pond=Y.CAMPUS.features.find(f=>f.properties.id==='way/1030346272');if(!pond)return vertices;
  return excavate(vertices,{bounds:pond.properties.bounds,cutPolygons:F.capTriangles(pond.geometry.coordinates).map(tri=>tri.reverse())});
 }
 function trimLotusWaterEdge(src){
  const lotus=Y.CAMPUS?.features?.find(f=>f.properties?.pickId===238&&f.properties?.id==='way/679476683');if(!lotus||!G?.ribbon)return src;
  const old=new Float32Array(G.ribbon(lotus.geometry.coordinates[0],1.1,.25,false).v),faceKey=(v,i)=>[0,8,16].map(k=>[v[i+k],v[i+k+1],v[i+k+2]].join(',')).sort().join('/');
  const faces=new Set();for(let i=0;i<old.length;i+=24)faces.add(faceKey(old,i));
  const b=lotus.properties.bounds,pieces=[];let from=0;
  for(let i=0;i<src.length;i+=24){if(src[i]<b[0]-2||src[i]>b[2]+2||src[i+2]<b[1]-2||src[i+2]>b[3]+2||!faces.has(faceKey(src,i)))continue;if(i>from)pieces.push(src.subarray(from,i));from=i+24;}
  if(!from)return src;pieces.push(src.subarray(from));const out=new Float32Array(pieces.reduce((n,p)=>n+p.length,0));let off=0;for(const p of pieces){out.set(p,off);off+=p.length;}return out;
 }
 function depressWaterBeds(key,vertices){
  if(!/^(?:ground-plate-0-top|geographic-basemap|campus-land|mapped-green|roads-pond|footpaths-pond|road-plazas|lawn-)/.test(key))return vertices;
  if(!F?.inside||!Y.CAMPUS?.features)return vertices;
  const lake=Y.CAMPUS.features.find(f=>f.properties?.pickId===252&&f.properties?.id==='way/838526031');
  const lotus=Y.CAMPUS.features.find(f=>f.properties?.pickId===238&&f.properties?.id==='way/679476683');
  const chengze=Y.CAMPUS.features.find(f=>f.properties?.kind==='water'&&f.properties.id!=='way/1030346272'&&f.properties.bounds?.[0]>-1100&&f.properties.bounds?.[2]<-850&&f.properties.bounds?.[1]>-350&&f.properties.bounds?.[3]<-120);
  const targets=[];
  if(lake)targets.push([lake.geometry,lake.properties.bounds,-.85,0]);
  if(lotus)targets.push([lotus.geometry,lotus.properties.bounds,key.startsWith('geographic-basemap')?-.95:-.70,key.startsWith('geographic-basemap')?4:0]);
  if(chengze)targets.push([chengze.geometry,chengze.properties.bounds,.25,0]);
  if(!targets.length)return vertices;
  for(let i=0;i<vertices.length;i+=8){
   const x=vertices[i],z=vertices[i+2];
   for(const [geom,b,maxY,margin] of targets){
    if(x<b[0]-margin||x>b[2]+margin||z<b[1]-margin||z>b[3]+margin)continue;
    let hit=F.inside([x,z],geom);if(!hit&&margin>0){const ring=geom.coordinates[0];hit=ring.some((p,k)=>k>0&&F.distSegment([x,z],ring[k-1],p)<margin);}
    if(hit&&vertices[i+1]>maxY)vertices[i+1]=maxY;
   }
  }
  return vertices;
 }
 function isSurface(key){
  if(key==='water-3'&&Y.LangrunWestBank)return true;
  if(Y.YingjiePlazaGround?.handles(key)||key===Y.LinhuCourt?.oldCourtKey||key===Y.YingjieEntranceFront?.apronKey||key===Y.NongyuanNorthArrival?.pavingKey)return true;
  if(Y.JianEastGround?.handles(key)||key===sportsEntryApron||key===shaoyuanCourtApron||Y.LiushuiSouthGround?.handles(key))return true;
  if(Y.AcademicYardBoundaries?.handles(key)||Y.WusiFieldEntry?.handles(key)||/^shaoyuan-courtyard-(?:plaza|oval-lawn|central-bed)$/.test(key))return true;
  if(key===westPlateKey||Y.ZhihuaEastCourt?.handles(key)||Y.JiayuanPlazaFocus?.handles(key))return true;
  return key===Y.MinghePond?.bankKey||key==='water278-submerged-side'&&!!Y.KangqiaoChannel||key===museumConnector||key==='museum-plaza-bedding'||Y.QianlongStele?.isSurface(key)||key.startsWith('langrun-crossing-')||key==='langrun-bridge-balustrades'||key==='langrun-bridge-paving-joints'||key==='sport-177'||key==='teaching-court-bed-soil-upper'||key==='teaching-court-upper-lawn'||key.startsWith('heritage31-stone-paving307-')||/^(?:ground-plate-|geographic-basemap|campus-land|mapped-green|roads-pond|footpaths-pond|road-plazas|water-edge|route-|lawn-|site-verge-|site-walk-|site-steps-|yannan319-|sports36-apron|weiming310-|water3-bridge309-|water358-crossing-|water3.*approach|water392.*approach|water(?:244|275|278|280|358|866)-ground-section|honghu242-natural-bank|water(?:275|278)-natural-bank)/.test(key);
 }
 function metricGround(key,rows){const owner=key==='island42-relief'?849:key==='xiaojing42-hill-pond-ground-cut-3'?390:null;return owner!==null&&rows.length===28&&rows[20]===0&&rows[21]===owner&&rows[22]===0;}
 function metricRail(key,rows){if(key!=='north336-rail-panel'||!rows.length||rows.length%28)return false;for(let i=0;i<rows.length;i+=28)if(rows[i+20]!==29||rows[i+21]!==0||rows[i+22]!==0)return false;return true;}
 const huaixinRoofs=new Set(['huaixin46-second-through-hall-roof','huaixin46-west-covered-gallery-roof','huaixin46-internal-low-links-roof']);
 const metricRoof=(key,rows)=>huaixinRoofs.has(key)&&rows.length===28&&rows[20]===25&&rows[21]===23&&rows[22]===0;
 const usesMetricCorners=(key,rows)=>metricGround(key,rows)||metricRail(key,rows)||metricRoof(key,rows);
 function fitIslandSoil(v){
  const {bounds:[left,top,right,bottom],baseCM}=islandGrade,base=baseCM/100;
  for(let i=0;i<v.length;i+=8){
   const x=v[i],z=v[i+2];if(x<left||x>right||z<top||z>bottom)continue;const t=faceAt(x,z);if(!t)continue;
   const dy=t.dx*x+t.dz*z+t.constant-base;if(dy)v[i+1]+=dy;
   if(t.dx||t.dz){const y=v[i+4],nx=v[i+3]-t.dx*y,nz=v[i+5]-t.dz*y,length=Math.hypot(nx,y,nz);if(length){v[i+3]=nx/length;v[i+4]=y/length;v[i+5]=nz/length;}}
  }
 }
 function metricDrawMesh(geometry,key){
  const v=new Float32Array(geometry.v);
  if(key==='island42-relief'&&islandGrade){fitIslandSoil(v);Y.IslandEntrySteps?.fitSoil(v);}
  if(key==='island42-relief'&&islandFloor){
   const {origin,step,columns,rows,weights}=islandFloor;
   if(columns<2||rows<2||!(step>0)||weights.length!==columns*rows)throw Error('Invalid island ground cover');
   const cover=Uint8Array.from(weights,c=>parseInt(c,16));
   for(let i=0;i<v.length;i+=8){
    const x=Math.max(0,Math.min(columns-1,(v[i]-origin[0])/step)),z=Math.max(0,Math.min(rows-1,(v[i+2]-origin[1])/step));
    const col=Math.min(columns-2,Math.floor(x)),row=Math.min(rows-2,Math.floor(z)),at=row*columns+col,fx=x-col,fz=z-row;
    const a=cover[at]+fx*(cover[at+1]-cover[at]),b=cover[at+columns]+fx*(cover[at+columns+1]-cover[at+columns]);
    v[i+6]=(a+fz*(b-a))/15;v[i+7]=-16;
   }
  }else if(key===Y.HonghuFloor?.hillKey){
   Y.PavilionNorthTerrace?.fitGround(v,geometry.indices);
   for(let i=0;i<v.length;i+=8){const x=v[i],z=v[i+2];if(x>-316&&x<-276&&z>-351&&z<-310){const [uphill,right]=Y.HonghuFloor.local(x,z);v[i+6]=uphill;v[i+7]=right-128;}else{v[i+6]=0;v[i+7]=0;}}
  }else for(let i=6;i<v.length;i+=8){v[i]=0;v[i+1]=0;}
  return {...geometry,v};
 }
 function trimAsphalt(road,stone){
  const grid=new Map(),cell=12,minArea=.0001;
  const bounds=([a,b,c])=>[Math.min(a[0],b[0],c[0]),Math.min(a[2],b[2],c[2]),Math.max(a[0],b[0],c[0]),Math.max(a[2],b[2],c[2])];
  const eachCell=(box,visit)=>{for(let x=Math.floor(box[0]/cell);x<=Math.floor(box[2]/cell);x++)for(let z=Math.floor(box[1]/cell);z<=Math.floor(box[3]/cell);z++)visit(x+z*65536);};
  const area=p=>{let twice=0;for(let i=2;i<p.length;i++)twice+=(p[i-1][0]-p[0][0])*(p[i][2]-p[0][2])-(p[i-1][2]-p[0][2])*(p[i][0]-p[0][0]);return twice*.5;};
  const triangle=(v,i)=>[v.subarray(i,i+8),v.subarray(i+8,i+16),v.subarray(i+16,i+24)];
  for(let i=0;i<stone.v.length;i+=24){
   const points=triangle(stone.v,i),det=2*area(points);if(Math.abs(det)<=2e-8)continue;
   const [a,b,c]=points,dx=((b[1]-a[1])*(c[2]-a[2])-(c[1]-a[1])*(b[2]-a[2]))/det,dz=((b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]))/det;
   const planes=points.map((p,j)=>{const q=points[(j+1)%3],nx=(p[2]-q[2])*Math.sign(det),nz=(q[0]-p[0])*Math.sign(det);return v=>nx*(v[0]-p[0])+nz*(v[2]-p[2]);});
   const offset=v=>(v[1]-a[1])-dx*(v[0]-a[0])-dz*(v[2]-a[2]);planes.push(v=>.012-offset(v),v=>.012+offset(v));
   const face={box:bounds(points),planes};eachCell(face.box,key=>{if(!grid.has(key))grid.set(key,[]);grid.get(key).push(face);});
  }
  function subtract(poly,planes){
   let inner=poly;const outside=[];
   for(const plane of planes){
    const d=inner.map(plane);if(d.every(v=>v<=0))return [poly];if(d.every(v=>v>=0))continue;
    const keep=[],reject=[];
    for(let j=0;j<inner.length;j++){const k=(j+inner.length-1)%inner.length,a=inner[k],b=inner[j];if(d[k]*d[j]<0){const t=d[k]/(d[k]-d[j]),v=Array.from(a,(n,l)=>n+t*(b[l]-n));keep.push(v);reject.push(v);}if(d[j]>=0)keep.push(b);if(d[j]<=0)reject.push(b);}
    if(Math.abs(area(reject))>1e-8)outside.push(reject);inner=keep;
   }
   return Math.abs(area(inner))>minArea?outside:[poly];
  }
  const chunks=[];let start=0,length=0;const append=v=>{chunks.push(v);length+=v.length;};
  for(let i=0;i<road.v.length;i+=24){
   const tri=triangle(road.v,i);if(Math.abs(area(tri))<=1e-8)continue;
   const box=bounds(tri),near=new Set();eachCell(box,key=>{for(const f of grid.get(key)||[])near.add(f);});
   let polygons=[tri];
   for(const f of near){const [x,z,u,v]=f.box;if(x>=box[2]||z>=box[3]||u<=box[0]||v<=box[1])continue;polygons=polygons.flatMap(p=>subtract(p,f.planes));if(!polygons.length)break;}
   if(polygons.length===1&&polygons[0]===tri)continue;
   append(road.v.subarray(start,i));start=i+24;
   for(const p of polygons)for(let k=2;k<p.length;k++){const face=[p[0],p[k-1],p[k]];if(Math.abs(area(face))>1e-8)for(const v of face)append(v);}
  }
  if(!chunks.length)return road;append(road.v.subarray(start));const v=new Float32Array(length);let at=0;for(const c of chunks){v.set(c,at);at+=c.length;}return {...road,v};
 }
 function clipAgainst(poly,a,b){
  const out=[];let p=poly[poly.length-1],pv=cross(a,b,p[0],p[2]);if(Math.abs(pv)<1e-8)pv=0;
  for(const q of poly){let qv=cross(a,b,q[0],q[2]);if(Math.abs(qv)<1e-8)qv=0;if((pv>0&&qv<0)||(pv<0&&qv>0)){const f=pv/(pv-qv);out.push(p.map((val,k)=>val+(q[k]-val)*f));}if(qv>=0)out.push(q);p=q;pv=qv;}
  return out;
 }
 function outsideStrip(poly,ring){
  let core=poly;const pieces=[];
  for(let i=0;i<ring.length&&core.length>=3;i++){const a=ring[i],b=ring[(i+1)%ring.length];pieces.push(clipAgainst(core,b,a));core=clipAgainst(core,a,b);}
  const area=(a,b,c)=>(b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]);
  if(!core.some((v,i)=>i>1&&Math.abs(area(core[0],core[i-1],v))>1e-8))return [poly];
  return pieces.filter(p=>p.some((v,i)=>i>1&&Math.abs(area(p[0],p[i-1],v))>1e-8));
 }
 function fitXiaopingBank(src){
  const road=Y.CAMPUS.features.find(f=>f.properties.id==='way/876428133'),bridge=Y.CAMPUS.features.find(f=>f.properties.id==='way/970687416');
  if(!road||!bridge)return src;
  const [a,b]=bridge.geometry.coordinates,from=road.geometry.coordinates.at(-2),length=Math.hypot(b[0]-a[0],b[1]-a[1]),dx=(b[0]-a[0])/length,dz=(b[1]-a[1])/length;
  const point=(s,u)=>[a[0]+s*dx-u*dz,a[1]+s*dz+u*dx],along=p=>(p[0]-a[0])*dx+(p[2]-a[1])*dz,half=bridge.properties.width/2;
  const board=[point(0,-half),point(length,-half),point(length,half),point(0,half)],section=[point(-1.50,-2.2),point(.55,-2.2),point(.55,2.2),point(-1.50,2.2)];
  const left=point(-.53,2.2),right=point(-.53,-2.2),out=[],top=objectHeight(298,0,0)+(Y.Water280?.H.deck??.12);let start=0;
  const append=(poly,graded)=>{
   for(let j=2;j<poly.length;j++){
    const t=[poly[0],poly[j-1],poly[j]].map(p=>p.slice());
    if(graded){for(const p of t){const w=Math.max(0,Math.min(1,(along(p)+1.50)/.97));p[1]+=(top-p[1])*w;}const normal=M.cross(M.sub(t[1].slice(0,3),t[0].slice(0,3)),M.sub(t[2].slice(0,3),t[0].slice(0,3))),n=Math.hypot(...normal);if(n<1e-9)continue;for(const p of t)for(let k=0;k<3;k++)p[3+k]=normal[k]/n;}
    out.push(...t[0],...t[1],...t[2]);
   }
  };
  for(let i=0;i<src.length;i+=24){
   if(Math.max(src[i],src[i+8],src[i+16])<a[0]-3||Math.min(src[i],src[i+8],src[i+16])>a[0]+3||Math.max(src[i+2],src[i+10],src[i+18])<a[1]-3||Math.min(src[i+2],src[i+10],src[i+18])>a[1]+3)continue;
   const tri=[0,8,16].map(j=>Array.from(src.subarray(i+j,i+j+8))),rest=outsideStrip(tri,section);if(rest.length===1&&rest[0]===tri)continue;
   for(let k=start;k<i;k++)out.push(src[k]);start=i+24;for(const poly of rest)append(poly,false);
   let core=tri;for(let k=0;k<4&&core.length;k++)core=clipAgainst(core,section[k],section[(k+1)%4]);if(!core.length)continue;
   append(clipAgainst(core,right,left),true);const end=clipAgainst(core,left,right);if(end.length>=3)for(const poly of outsideStrip(end,board))append(poly,true);
  }
  if(!start)return src;for(let k=start;k<src.length;k++)out.push(src[k]);
  const roadLength=Math.hypot(a[0]-from[0],a[1]-from[1]),w=road.properties.width/(2*roadLength),tip=[a[0]-(a[1]-from[1])*w,a[1]+(a[0]-from[0])*w];
  for(const [x,z] of [a,tip,point(0,half)])out.push(x,top,z,0,1,0,0,0);return new Float32Array(out);
 }
 function excavate(src,court){
  const [x0,z0,x1,z1]=court.bounds,changed=[];let from=0;
  for(let i=0;i<src.length;i+=24){
   if(Math.max(src[i],src[i+8],src[i+16])<x0||Math.min(src[i],src[i+8],src[i+16])>x1||Math.max(src[i+2],src[i+10],src[i+18])<z0||Math.min(src[i+2],src[i+10],src[i+18])>z1)continue;
   const original=[0,8,16].map(k=>Array.from(src.subarray(i+k,i+k+8)));let pieces=[original];
   for(const ring of court.cutPolygons)pieces=pieces.flatMap(piece=>outsideStrip(piece,ring));
   if(pieces.length===1&&pieces[0]===original)continue;
   if(i>from)changed.push(src.subarray(from,i));const clipped=[];for(const p of pieces)for(let j=2;j<p.length;j++)clipped.push(...p[0],...p[j-1],...p[j]);
   if(clipped.length)changed.push(clipped);from=i+24;
  }
  if(!from)return src;changed.push(src.subarray(from));const out=new Float32Array(changed.reduce((n,s)=>n+s.length,0));let off=0;for(const p of changed){out.set(p,off);off+=p.length;}return out;
 }
 function mappedParkingSurfaces(src){
  const features=Y.CAMPUS?.features;if(!features||!G?.polygon)return src;
  const sites=[{street:28,ring:[[-289.416,-287.268],[-288.554,-266.183],[-246.296,-267.093],[-247.150,-287.890]]},{street:496,walk:552,ring:[[418.060,-71.340],[423.586,-3.908],[411.894,-5.507],[408.085,-66.665],[410.929,-75.881]]}],parts=[src];
  for(const site of sites){
   const road=features.find(f=>f.properties.pickId===site.street);if(!road)continue;
   const ribbon=Float32Array.from(G.ribbon(road.geometry.coordinates,road.properties.width,.12).v),match=[0,1,2,8,9,10,16,17,18];let found=false;
   for(let i=0;i<src.length&&!found;i+=24)found=match.every(k=>src[i+k]===ribbon[k]);if(!found)continue;
   let paving=Float32Array.from(G.polygon(site.ring,.055).v);
   if(site.walk){
    const walk=features.find(f=>f.properties.pickId===site.walk);if(!walk)continue;
    const strip=G.ribbon(walk.geometry.coordinates,walk.properties.width,.12).v,cutPolygons=[];for(let i=0;i<strip.length;i+=24)cutPolygons.push([16,8,0].map(j=>[strip[i+j],strip[i+j+2]]));
    const xs=site.ring.map(p=>p[0]),zs=site.ring.map(p=>p[1]);paving=excavate(paving,{bounds:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],cutPolygons});
   }
   parts.push(paving);
  }
  if(parts.length===1)return src;const out=new Float32Array(parts.reduce((n,p)=>n+p.length,0));let off=0;for(const p of parts){out.set(p,off);off+=p.length;}return out;
 }
 function nongyuanWestArm(ribbon,approaches){
  if(!approaches)return null;const read=(v,i)=>[Math.fround(v[i]),Math.fround(v[i+2])],[a,b,c,d]=[0,8,16,40].map(i=>read(ribbon,i)),same=(p,q)=>p[0]===q[0]&&p[1]===q[1];
  const onSide=(q,s,e)=>{const dx=e[0]-s[0],dz=e[1]-s[1],l2=dx*dx+dz*dz,along=(q[0]-s[0])*dx+(q[1]-s[1])*dz;return along>0&&along<l2&&Math.abs(cross(s,e,...q))<.00005*Math.sqrt(l2);};
  const v=approaches.v;
  for(let i=0;i+48<=v.length;i+=24){
   const [l,endLeft,endRight,secondL,secondEndRight,r]=[0,8,16,24,32,40].map(j=>read(v,i+j));
   if(same(endLeft,b)&&same(endRight,c)&&same(secondEndRight,c)&&same(l,secondL)&&onSide(l,a,b)&&onSide(r,d,c)&&[0,8,16,24,32,40].every(k=>Math.fround(v[i+k+1])===ribbon[1]))return [r,c,b,l];
  }
  return null;
 }
 function mappedStreetCuts(src,approaches){
  if(!Y.CAMPUS?.features||!G?.ribbon)return null;
  const faceKey=(v,i)=>[0,8,16].map(j=>v[i+j]+','+v[i+j+1]+','+v[i+j+2]).join('/'),faces=new Map(),nodes=new Map();
  for(let i=0;i<src.length;i+=24){const k=faceKey(src,i);faces.set(k,faces.has(k)?-1:i);}
  for(const {properties:p,geometry:g} of Y.CAMPUS.features){
   if(p.kind!=='road'||g.type!=='LineString')continue;const tags=p.tags||{},points=g.coordinates;
   if(['footway','path','steps'].includes(tags.highway))continue;
   const ordinary=['residential','service','cycleway'].includes(tags.highway)&&!tags.bridge&&!tags.tunnel&&!tags.layer,v=ordinary?new Float32Array(G.ribbon(points,p.width,.12).v):null;
   for(let j=1;j<points.length;j++){
    const a=points[j-1],b=points[j],offset=(j-1)*48;let arm=null,farArm=null;
    if(v){
     const ids=[faces.get(faceKey(v,offset)),faces.get(faceKey(v,offset+24))];
     if(ids.every(i=>i>=0)){const ring=[40,16,8,0].map(k=>[v[offset+k],v[offset+k+2]]);if(ring.every((q,n)=>cross(q,ring[(n+1)%4],...ring[(n+2)%4])>0))arm={ids,ring,width:p.width,id:p.pickId,segment:j};}
     else if(p.pickId===87&&j===1&&ids.every(i=>i===undefined)){const ring=nongyuanWestArm(v,approaches);if(ring)farArm={ids:[],ring,width:p.width,id:p.pickId,segment:j};}
    }
    for(const q of [a,b]){const k=String(q);if(!nodes.has(k))nodes.set(k,[]);nodes.get(k).push(arm||(q===b?farArm:null));}
   }
  }
  const clips=new Map();
  for(const arms of nodes.values()){
   if(arms.length<2||arms.some(a=>!a))continue;arms.sort((a,b)=>b.width-a.width||a.id-b.id||a.segment-b.segment);
   for(let i=1;i<arms.length;i++){const arm=arms[i];for(const owner of arms.slice(0,i)){if(owner.id===arm.id&&Math.abs(owner.segment-arm.segment)<=1)continue;for(const face of arm.ids){if(!clips.has(face))clips.set(face,[]);clips.get(face).push(owner.ring);}}}
  }
  return clips;
 }
 function stadiumInfield(geometry,row){
  const sector=Y.CAMPUS.features.find(f=>f.properties.pickId===759&&f.properties.tags?.athletics==='shot_put');
  if(!sector||row.length!==28||row[21]!==248)return geometry;
  const det=row[0]*row[10]-row[2]*row[8],ring=sector.geometry.coordinates[0].slice(0,-1).map(([x,z])=>{const dx=Math.fround(x)-row[12],dz=Math.fround(z)-row[14];return [(row[10]*dx-row[8]*dz)/det,(row[0]*dz-row[2]*dx)/det];});
  if(cross(ring[0],ring[1],...ring[2])<0)ring.reverse();
  const src=new Float32Array(geometry.v),out=[],area=(a,b,c)=>(b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]);
  for(let i=0;i<src.length;i+=24){
   const triangle=[0,8,16].map(j=>Array.from(src.subarray(i+j,i+j+8)));let core=triangle;const pieces=[];
   for(let j=0;j<ring.length&&core.length>=3;j++){const a=ring[j],b=ring[(j+1)%ring.length];pieces.push(clipAgainst(core,b,a));core=clipAgainst(core,a,b);}
   if(!core.some((v,j)=>j>1&&Math.abs(area(core[0],core[j-1],v))>1e-8)){out.push(...triangle[0],...triangle[1],...triangle[2]);continue;}
   for(const poly of pieces)for(let j=2;j<poly.length;j++)if(Math.abs(area(poly[0],poly[j-1],poly[j]))>1e-8)out.push(...poly[0],...poly[j-1],...poly[j]);
  }
  return {...geometry,v:new Float32Array(out)};
 }
 function dressWallStones(v){
  const same=(a,b)=>v[a]===v[b]&&v[a+1]===v[b+1]&&v[a+2]===v[b+2];let faces=new Float64Array(96);
  const normal=(i,x,y,z)=>{const l=Math.hypot(x,y,z);if(l){v[i+3]=x/l;v[i+4]=y/l;v[i+5]=z/l;}};
  for(let start=0;start<v.length;){
   let end=start+24;while(end<v.length&&same(start,end))end+=24;const count=(end-start)/24;if(count<3)throw Error('Incomplete Yannan fieldstone fan');
   if(faces.length<count*3)faces=new Float64Array(count*3);let sx=0,sy=0,sz=0;
   for(let j=0;j<count;j++){const i=start+24*j,ax=v[i+8]-v[i],ay=v[i+9]-v[i+1],az=v[i+10]-v[i+2],bx=v[i+16]-v[i],by=v[i+17]-v[i+1],bz=v[i+18]-v[i+2],x=ay*bz-az*by,y=az*bx-ax*bz,z=ax*by-ay*bx;faces[j*3]=x;faces[j*3+1]=y;faces[j*3+2]=z;sx+=x;sy+=y;sz+=z;}
   const forward=same(start+16,start+24+8);
   for(let j=0;j<count;j++){const i=start+24*j,h=j*3,prev=3*((j+count-1)%count),next=3*((j+1)%count),a=forward?prev:next,b=forward?next:prev;normal(i,sx,sy,sz);normal(i+8,faces[h]+faces[a],faces[h+1]+faces[a+1],faces[h+2]+faces[a+2]);normal(i+16,faces[h]+faces[b],faces[h+1]+faces[b+1],faces[h+2]+faces[b+2]);v[i+6]=0;v[i+7]=0;v[i+14]=1;v[i+15]=0;v[i+22]=1;v[i+23]=0;}
   start=end;
  }
  return v;
 }
 function museumPathGrade(src){
  const x=src[0],z=src[2],vx=src[8]-x,vz=src[10]-z,length=Math.hypot(vx,vz),dx=vx/length,dz=vz/length,distance=(px,pz)=>(px-x)*dx+(pz-z)*dz;
  const cuts=[1,4].map(at=>{const p=[x+at*dx,z+at*dz];return [p,[p[0]+dz,p[1]-dx]];}),v=[],append=poly=>{for(let i=1;i+1<poly.length;i++)v.push(...poly[0],...poly[i],...poly[i+1]);};
  for(let i=0;i<src.length;i+=24){let rem=[0,8,16].map(k=>Array.from(src.subarray(i+k,i+k+8)));for(const [a,b] of cuts){if(!rem.length)break;append(clipAgainst(rem,b,a));rem=clipAgainst(rem,a,b);}append(rem);}
  const a=[x,src[1],z],b=Array.from(src.subarray(40,43)),nx=-.99995419,nz=.00957219,beyond=p=>(p[0]+350.988077)*nx+(p[2]-5.895433)*nz+.002,da=beyond(a),db=beyond(b);
  if(da>0&&db<0){
   const t=da/(da-db),back=da/(dx*nx+dz*nz),seam=M.lerp(a,b,t),tip=[x-back*dx,a[1],z-back*dz],low=p=>[p[0],0,p[2]],joint=new G.Geometry();
   joint.tri(tip,a,seam,[[-back/length,0],[0,0],[0,t]]);joint.tri(low(seam),low(a),low(tip));joint.quad(a,tip,low(tip),low(a));joint.quad(tip,seam,low(seam),low(tip));v.push(...joint.v);
  }
  return {v,weight:(px,pz)=>Math.max(0,Math.min(1,(distance(px,pz)-1)/3))};
 }
 function closeWeimingBankReturns(source){
  const lake=Y.CAMPUS?.features?.find(f=>f.properties.pickId===252);if(!lake||lake.geometry.type!=='Polygon')return source;
  const ring=lake.geometry.coordinates[0],edges=[],footbridge=Y.CAMPUS.features.find(f=>f.properties.pickId===146)?.geometry.coordinates;
  const bridgeSide=footbridge&&(p=>{const a=footbridge[0],b=footbridge[footbridge.length-1];return (b[0]-a[0])*(p[2]-a[1])-(b[1]-a[1])*(p[0]-a[0]);});
  for(const [x,z,count,inlet] of [[-22.939,-244.809,2],[-76.974,-74.660,2],[-185.053,-165.319,9,true],[-75.360,-225.822,1]]){
   if(inlet&&!bridgeSide)continue;const i=ring.findIndex(p=>Math.hypot(p[0]-x,p[1]-z)<.05);if(i<1||i+count+1>=ring.length)continue;
   const v=G.ribbon(ring.slice(i-1,i+count+2),1.1,.25).v;
   for(let segment=1;segment<=count;segment++){const offset=segment*48;for(const [start,end] of [[0,8],[40,16]]){const a=[v[offset+start],v[offset+start+2]],b=[v[offset+end],v[offset+end+2]];if(F.inside([(a[0]+b[0])/2,(a[1]+b[1])/2],lake.geometry))continue;const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);edges.push({a,dx:dx/length,dz:dz/length,length,side:start===0?1:-1,inlet});}}
  }
  const face=new G.Geometry(),onEdge=(v,e)=>{const dx=v[0]-e.a[0],dz=v[2]-e.a[1],along=dx*e.dx+dz*e.dz;return along>=-.0002&&along<=e.length+.0002&&Math.abs(dx*e.dz-dz*e.dx)<.0002;};
  for(let i=0;i<source.length;i+=24){
   if(source[i+1]!==.25||source[i+9]!==.25||source[i+17]!==.25)continue;
   for(const e of edges)for(const [j,k] of [[0,8],[8,16],[16,0]]){
    let a=source.subarray(i+j,i+j+3),b=source.subarray(i+k,i+k+3);if(!onEdge(a,e)||!onEdge(b,e)||Math.hypot(a[0]-b[0],a[2]-b[2])<.0002)continue;
    if(e.inlet){const da=bridgeSide(a),db=bridgeSide(b);if(da<0&&db<0)continue;if((da<0)!==(db<0)){const t=da/(da-db),ix=[a[0]+t*(b[0]-a[0]),a[1],a[2]+t*(b[2]-a[2])];if(da<0)a=ix;else b=ix;}}
    face.quad(a,b,[b[0],0,b[2]],[a[0],0,a[2]],[-e.dz*e.side,0,e.dx*e.side]);
   }
  }
  if(!face.v.length)return source;const vertices=new Float32Array(source.length+face.v.length);vertices.set(source);vertices.set(face.v,source.length);return vertices;
 }
 const courseWays=new Set([121,210,220,297,324,327,375,459,553,554,556,573,587,602,619,652,656,688,689,690,691,695,696,697,715,716,719,720,729,733,734,735,742,744,746,747,749,753,754,755,757,914,920,939,940,941]);
 const courseEnds=new Map([[221,[8,11,8]],[462,[0,2,2]],[476,[2,4,2]],[507,[0,2,2]],[576,[0,6,6]]]);
 function pavingCourses(points,ribbon,first,end,join){
  if(end>=points.length||first<0||first>=end)return null;
  const directions=[],stations=[0];let longest=0,dominant;
  for(let i=first;i<end;i++){const dx=points[i+1][0]-points[i][0],dz=points[i+1][1]-points[i][1],len=Math.hypot(dx,dz);if(len<.001)return null;const dir=[dx/len,dz/len];directions.push(dir);stations.push(stations.at(-1)+len);if(len>longest){longest=len;dominant=dir;}}
  const anchor=points[join??first],start=join===undefined?0:stations[join-first],cardinal=Math.abs(dominant[0])>=Math.abs(dominant[1])?[Math.sign(dominant[0]),0]:[0,Math.sign(dominant[1])];
  const axis=join===undefined?cardinal:directions[join===first?0:directions.length-1],chart=new Float32Array((end-first)*12);
  for(let i=first;i<end;i++){
   const s=i-first,t=directions[s];
   for(let k=0;k<6;k++){
    const at=i*48+k*8,node=i+ribbon[at+6],other=node===i?directions[s-1]:directions[s+1];let tx=t[0],tz=t[1];
    if(other&&tx*other[0]+tz*other[1]>.9063078){tx+=other[0];tz+=other[1];const len=Math.hypot(tx,tz);tx/=len;tz/=len;}
    const dx=ribbon[at]-points[node][0],dz=ribbon[at+2]-points[node][1],along=stations[node-first]-start+dx*tx+dz*tz,across=dz*tx-dx*tz,atUV=s*12+k*2;
    chart[atUV]=anchor[0]+along*axis[0]-across*axis[1];chart[atUV+1]=4096+anchor[1]+along*axis[1]+across*axis[0];
   }
  }
  return chart;
 }
 function mappedPavingCourses(src){
  const starts=new Map(),runs=[];
  for(const {properties:p,geometry} of Y.CAMPUS.features){
   if(!courseWays.has(p.pickId)&&!courseEnds.has(p.pickId))continue;
   if(!['path','footway'].includes(p.tags?.highway)||p.tags.surface&&p.tags.surface!=='paved'||p.tags.bridge)continue;
   const points=geometry.coordinates,ribbon=Float32Array.from(G.ribbon(points,p.width,.12).v),[first,end,join]=courseEnds.get(p.pickId)||[0,points.length-1];
   const chart=pavingCourses(points,ribbon,first,end,join);if(!chart)continue;
   const run={chart,ribbon,first,end,hits:new Map()};runs.push(run);
   for(let j=first*48;j<end*48;j+=24){if(!starts.has(ribbon[j]))starts.set(ribbon[j],[]);starts.get(ribbon[j]).push({run,j});}
  }
  for(let i=0;i<src.length;i+=24){
   const candidates=starts.get(src[i]);if(!candidates)continue;
   for(const {run,j} of candidates){
    if(![1,2,8,9,10,16,17,18].every(k=>src[i+k]===run.ribbon[j+k]))continue;
    const uv=[6,7,14,15,22,23];if(!uv.every(k=>src[i+k]===run.ribbon[j+k])&&!uv.every(k=>src[i+k]===run.ribbon[j-j%48+k]))continue;
    run.hits.set(j,run.hits.has(j)?-1:i);
   }
  }
  let result=src;
  for(const {hits,first,end,chart} of runs){
   if(hits.size!==(end-first)*2||[...hits.values()].includes(-1))continue;
   if(result===src)result=src.slice();
   for(const [j,i] of hits)for(let k=0;k<24;k+=8){const at=(j+k-first*48)/4;result[i+k+6]=chart[at];result[i+k+7]=chart[at+1];}
  }
  return result;
 }
 function mappedRoadUV(src,footway){
  if(!Y.CAMPUS?.features||!G?.ribbon)return src;
  const marker=footway?-160:-36,starts=new Map();
  for(const {properties:p,geometry} of Y.CAMPUS.features){
   if(footway?p.id!=='way/272355339'||p.tags?.surface!=='concrete':![36,88].includes(p.pickId)||p.tags?.highway!=='residential')continue;
   const ribbon=Float32Array.from(G.ribbon(geometry.coordinates,p.width,.12).v);
   for(let j=0;j<ribbon.length;j+=24){if(!starts.has(ribbon[j]))starts.set(ribbon[j],[]);starts.get(ribbon[j]).push(ribbon.subarray(j,j+24));}
  }
  let result=src;
  for(let i=0;i<src.length;i+=24){
   const c=starts.get(src[i]);if(!c||src[i+7]===marker)continue;
   if(!c.some(tri=>[0,1,2,8,9,10,16,17,18].every(k=>tri[k]===src[i+k])))continue;
   if(result===src)result=src.slice();result[i+7]=result[i+15]=result[i+23]=marker;
  }
  return footway?mappedPavingCourses(result):result;
 }
 const footwayStreetEnds=[[327,31],[443,31],[596,31],[434,31,'path'],[629,31,'steps'],[568,30,'path'],[434,[30,457],'path'],[726,[30,457]],[328,31],[322,36],[321,36],[585,36],[591,36],[587,38],[735,62],[232,62],[230,62],[735,75],[499,76],[428,161],[602,447],[476,448],[619,75],[578,37],[321,37],[646,37],[754,37],[642,37],[652,37,'path'],[511,37],[668,37]];
 function fitFootwayOverlaps(src){
  if(!G?.ribbon||!Y.CAMPUS?.features)return src;
  const features=new Map(Y.CAMPUS.features.map(f=>[f.properties.pickId,f])),ribbons=new Map(),starts=new Map(),segments=new Map();
  const ribbon=(f,usePlan=false)=>{const k=(usePlan&&f.properties?.modelPlan?'p:':'')+f.properties.pickId;if(!ribbons.has(k)){const coords=usePlan&&f.properties?.modelPlan?f.properties.modelPlan.coordinates:f.geometry.coordinates;ribbons.set(k,Float32Array.from(G.ribbon(coords,f.properties.width,.12).v));}return ribbons.get(k);};
  function register(foot,segment,arms,extra=[]){
   let bySeg=segments.get(foot);if(!bySeg){bySeg=new Map();segments.set(foot,bySeg);}
   let cut=bySeg.get(segment);
   if(!cut){
    const v=ribbon(foot).subarray(segment*48,(segment+1)*48),xs=[v[0],v[8],v[16],v[40]],zs=[v[2],v[10],v[18],v[42]];
    cut={bounds:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],cutPolygons:[],seenArms:new Set()};bySeg.set(segment,cut);
    for(const offset of [0,24]){const tri=v.subarray(offset,offset+24);if(!starts.has(tri[0]))starts.set(tri[0],[]);starts.get(tri[0]).push({tri,cut});}
   }
   if(extra===null){cut.cutPolygons=null;return;}if(!cut.cutPolygons)return;cut.cutPolygons.push(...extra);
   for(const [road,j] of arms){
    const k=`${road.properties.pickId}:${j}`;if(cut.seenArms.has(k))continue;cut.seenArms.add(k);
    const other=ribbon(road,true),at=j*48;if(at+42<other.length)cut.cutPolygons.push([40,16,8,0].map(q=>[other[at+q],other[at+q+2]]));
   }
  }
  for(const [pathId,roadIds,highway='footway'] of footwayStreetEnds){
   const foot=features.get(pathId),roads=[].concat(roadIds).map(id=>features.get(id));if(!foot||roads.some(r=>!r))continue;
   const f=foot.properties.tags||{};if(f.highway!==highway||f.footway||f.crossing||f.bridge||f.tunnel||f.layer||f.surface&&f.surface!=='paved')continue;
   if(roads.some(({properties:{tags:r={}}})=>!['residential','service'].includes(r.highway)||r.crossing||r.bridge||r.tunnel||r.layer||r.surface&&r.surface!=='asphalt'))continue;
   const pts=foot.geometry.coordinates;
   for(const end of [0,pts.length-1]){const node=pts[end],arms=[];for(const road of roads){const street=road.geometry.coordinates;for(let j=0;j<street.length;j++){if(street[j][0]!==node[0]||street[j][1]!==node[1])continue;if(j>0)arms.push([road,j-1]);if(j+1<street.length)arms.push([road,j]);}}if(arms.length>1)register(foot,end===0?0:end-1,arms);}
  }
  for(const id of [509,510]){const foot=features.get(id);if(foot)for(let j=0;j+1<foot.geometry.coordinates.length;j++)register(foot,j,[],null);}
  const backingIds=new Set(Y.JiayuanNorthTerrace?.backingIds||[]);
  for(const id of backingIds){const foot=features.get(id);if(foot)for(let j=0;j+1<foot.geometry.coordinates.length;j++)register(foot,j,[],null);}
  const roadNodeArms=new Map();
  for(const road of features.values()){
   const p=road.properties,r=p?.tags||{};if(p?.kind!=='road'||road.geometry?.type!=='LineString')continue;
   const isAsphalt=['residential','service'].includes(r.highway)||(r.highway==='cycleway'&&p.pickId===300);
   if(!isAsphalt||r.crossing||r.bridge||r.tunnel||r.layer||r.surface&&r.surface!=='asphalt')continue;
   const street=(p.modelPlan||road.geometry).coordinates;
   for(let j=0;j<street.length;j++){const k=street[j][0]+','+street[j][1];let list=roadNodeArms.get(k);if(!list)roadNodeArms.set(k,list=[]);if(j>0)list.push([road,j-1]);if(j+1<street.length)list.push([road,j]);}
  }
  for(const foot of features.values()){
   const p=foot.properties,f=p?.tags||{};if(p?.kind!=='road'||foot.geometry?.type!=='LineString')continue;
   if(backingIds.has(p.pickId)||Y.CampusTerrain?.hasFittedPath?.(p.pickId)||Y.CampusTerrain?.hasFittedPath?.(p.id))continue;
   if(!['footway','path'].includes(f.highway)||f.footway||f.crossing||f.bridge||f.tunnel||f.layer||f.surface&&f.surface!=='paved')continue;
   const pts=foot.geometry.coordinates;if(pts.length<2)continue;
   for(const end of [0,pts.length-1]){const arms=roadNodeArms.get(pts[end][0]+','+pts[end][1]);if(arms&&(arms.length>1||(arms.length===1&&p.pickId===329)))register(foot,end===0?0:end-1,arms);}
  }
  if([299,87,88].every(id=>features.has(id)))register(features.get(299),0,[[features.get(88),1],[features.get(88),2],[features.get(87),1]]);
  for(const id of [506,513,581,582,590,621,704,714]){
   const foot=features.get(id),cut=Y.SiteFabric?.straightTreadCut?.(id);if(!cut||foot?.geometry.coordinates.length!==2)continue;
   const end=Y.SiteFabric.stairStreetEnd?.(id),road=end&&features.get(end.road);
   register(foot,0,road?[[road,end.node-1],[road,end.node]]:[],[cut]);
   if(id===704){const walk=features.get(551),tags=walk?.properties.tags,p=walk?.geometry.coordinates[0],first=foot.geometry.coordinates[0];if(tags?.footway==='sidewalk'&&!tags.bridge&&!tags.layer&&p[0]===first[0]&&p[1]===first[1])register(walk,0,[],[cut]);}
  }
  const pieces=[];let from=0;
  for(let i=0;i<src.length;i+=24){
   const candidates=starts.get(src[i]);if(!candidates)continue;
   const mouth=candidates.find(({tri})=>[1,2,8,9,10,16,17,18].every(k=>src[i+k]===tri[k]));if(!mouth)continue;
   const tri=src.subarray(i,i+24),rest=mouth.cut.cutPolygons?excavate(tri,mouth.cut):tri.subarray(0,0);if(rest===tri)continue;
   pieces.push(src.subarray(from,i),rest);from=i+24;
  }
  if(!from)return src;pieces.push(src.subarray(from));const out=new Float32Array(pieces.reduce((n,p)=>n+p.length,0));let off=0;for(const p of pieces){out.set(p,off);off+=p.length;}return out;
 }
 function warp(key,g,streetApproaches,rows){
  if(!limits||!isSurface(key))return null;
  if(key==='water-3'&&Y.LangrunWestBank)return Y.LangrunWestBank.sheet();
  if(key===Y.NongyuanNorthArrival?.pavingKey)return Y.NongyuanNorthArrival.paving(Y.CampusTerrain);
  if(key===Y.LinhuCourt?.oldCourtKey)return Y.LinhuCourt.basinStones(warp,clipAgainst);
  if(key==='sports36-apron'&&Y.WusiFieldEntry)return Y.WusiFieldEntry.courtApron(height,objectHeight);
  const entrySteps=Y.IslandEntrySteps?.graded(key,g,objectHeight);if(entrySteps)return entrySteps;
  for(const site of [Y.ZhihuaEastCourt,Y.AcademicYardBoundaries,Y.WusiFieldEntry])if(site?.handles(key)&&!site.usesTerrainFaces?.(key))return {v:new Float32Array(site.shape(key,height).v),detailWidth:0};
  if(key===Y.WusiRunningHall?.apronKey)return {v:Float32Array.from(Y.WusiRunningHall.apron(objectHeight,height).v),detailWidth:0};
  if(Y.WusiTrackApron?.handles(key))return {v:new Float32Array(Y.WusiTrackApron.surface(key,objectHeight).v),detailWidth:0};
  if(key===westPlateKey){if(rows&&rows.length>=28){if(matchesWestPlate(rows,0,westPlate))activeWestPlate=westPlate;else if(matchesWestPlate(rows,0,legacyWestPlate))activeWestPlate=legacyWestPlate;}return westPlateMesh();}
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
  const crossing=Y.LangrunCrossings?.fit(key,g,height);if(crossing)return crossing;
  const garden=Y.LangrunGarden;if(garden){const bridge=garden.surface(key,height)||garden.bridgeDetail(key,g,height);if(bridge)return bridge;}
  if(key.startsWith('site-steps-')&&Y.SiteFabric){const steps=Y.SiteFabric.gradedSteps(key,height);if(steps)return {v:new Float32Array(steps.v)};}
  if(key==='site-walk-campus-steps'&&Y.CampusRoadVegetationPolish?.buildStepsForTerrain)return Y.CampusRoadVegetationPolish.buildStepsForTerrain(height);
  if(key==='site-walk-library-east-steps'&&Y.LibraryPolish?.buildEastStepsForTerrain)return Y.LibraryPolish.buildEastStepsForTerrain(height);
  if(key==='site-walk-geology-slope-steps'&&Y.SiteFabric?.buildGeologySlopeSteps)return Y.SiteFabric.buildGeologySlopeSteps(height);
  const out=[],jian=Y.JianEastGround?.handles(key)?Y.JianEastGround.fitted(key,g):null;
  let src=jian?.v||(g.v instanceof Float32Array?g.v:new Float32Array(g.v));
  const liu=Y.LiushuiSouthGround?.grade(key,src,clipAgainst);if(liu)src=liu.vertices;
  const westSportsApron=key===sportsEntryApron;
  if(westSportsApron){const corner=i=>Array.from(src.subarray(i,i+8)),a=corner(0),b=corner(8),c=corner(16),d=corner(40),join=(p,q)=>p.map((v,k)=>v+.4*(q[k]-v)),e=join(a,b),f=join(d,c);src=new Float32Array([a,e,f,a,f,d,e,b,c,e,c,f].flat());}
  if(key==='roads-pond-ground-cut-5'||key==='footpaths-pond-ground-cut-6')src=mappedRoadUV(src,key.startsWith('footpaths-'));
  if(Y.YiyuanEntrance&&(key===Y.YiyuanEntrance.roadKey||key===Y.YiyuanEntrance.stoneKey))src=Y.YiyuanEntrance.paving(key,src);
  if(key==='footpaths-pond-ground-cut-6'){
   if(Y.LangrunNorthPath)src=Y.LangrunNorthPath.removeOriginal(src);if(Y.WalkNetwork?.fitPavedWays)src=Y.WalkNetwork.fitPavedWays(src);src=fitFootwayOverlaps(src);
   if(Y.HumanitiesCourt)src=Y.HumanitiesCourt.fit(src,excavate);if(Y.MengWestEntrance)src=Y.MengWestEntrance.fitApron(src,excavate);
   if(Y.YingjieEntranceFront)src=Y.YingjieEntranceFront.fitFootpath(src,clipAgainst);if(Y.ChangchunFootbridge)src=Y.ChangchunFootbridge.removeSourceRibbon(src);
   if(Y.ScienceTeachingEastYard)src=Y.ScienceTeachingEastYard.trimFootway(src);for(const cut of Y.TeachingHealthWalk?.courtCuts||[])src=excavate(src,cut);
  }
  if(key==='roads-pond-ground-cut-5'){if(Y.WalkNetwork?.fitPavedWays)src=Y.WalkNetwork.fitPavedWays(src,true);src=mappedParkingSurfaces(src);}
  if((key==='footpaths-pond-ground-cut-6'||key==='roads-pond-ground-cut-5')&&Y.EastFrontagePaving)for(const court of Y.EastFrontagePaving.cuts)src=excavate(src,court);
  if(key==='footpaths-pond-ground-cut-6')for(const cut of Y.AcademicYardBoundaries?.streetCuts||[])src=excavate(src,cut);
  if(key==='footpaths-pond-ground-cut-6'&&Y.WusiFieldEntry?.apronCut)src=excavate(src,Y.WusiFieldEntry.apronCut);
  if((key==='footpaths-pond-ground-cut-6'||key==='roads-pond-ground-cut-5')&&Y.WestSouthStreetApproaches)for(const cut of Y.WestSouthStreetApproaches.cuts(key))src=excavate(src,cut);
  if(key==='roads-pond-ground-cut-5'&&Y.SouthGateFrontagePaving)for(const cut of Y.SouthGateFrontagePaving.cuts)src=excavate(src,cut);
  if(key==='roads-pond-ground-cut-5'&&Y.WusiFieldEntry?.streetCut)src=excavate(src,Y.WusiFieldEntry.streetCut);
  const channel=Y.KangqiaoChannel,channelBank=key===channel?.bankKey,pond=Y.MinghePond,gradedBank=channelBank||key===pond?.bankKey||key==='site-verge-water238-bank'||key==='site-verge-chengze-bank';
  if(channel?.oldShore(key)){src=channel.trimShore(key,src);if(key==='water278-submerged-side')return {v:src};}
  const museumPath=key===museumConnector?museumPathGrade(src):null;if(museumPath)src=new Float32Array(museumPath.v);
  const flat=(Y.TerrainGroundFaces||groundFaces)[key];
  if(flat&&flat.sourceVertices===src.length/8){
   const simplified=new Float32Array(flat.triangles.length*8),v=flat.points;
   for(let i=0;i<flat.triangles.length;i+=3){const ids=flat.triangles.slice(i,i+3),[a,b,c]=ids.map(j=>[v[2*j],v[2*j+1]]);if(cross(a,b,c[0],c[1])>0)ids.reverse();ids.forEach((j,k)=>simplified.set([v[2*j],flat.y,v[2*j+1],0,1,0,k?1:0,k===2?1:0],(i+k)*8));}
   src=simplified;
  }
  if(pond){if(key==='water-edge')src=pond.trimEdge(src);if(/^(?:geographic-basemap|campus-land)/.test(key))src=excavate(src,pond.cut);}
  if(channel&&/^(?:water-edge$|ground-plate-0-top|geographic-basemap|campus-land|mapped-green|lawn-)/.test(key))src=excavate(src,channel.cuts);
  if(Y.CijiWillowBank&&/^(?:water-edge$|ground-plate-0-top|geographic-basemap|campus-land|mapped-green|lawn-)/.test(key)){const bank=Y.CijiWillowBank.waterCut();if(bank)src=excavate(src,bank);}
  if(Y.QiuNorthPlaza&&/^(?:roads-pond|footpaths-pond)/.test(key))src=excavate(src,Y.QiuNorthPlaza);
  if(Y.ScienceTwoSouthPorch&&/^(?:ground-plate-0-top|geographic-basemap|campus-land|mapped-green|lawn-|footpaths-pond)/.test(key))src=excavate(src,Y.ScienceTwoSouthPorch.cut);
  if(key.startsWith('footpaths-pond')&&Y.ScienceOneForecourt)src=excavate(src,Y.ScienceOneForecourt.cut);
  if(key.startsWith('footpaths-pond')&&Y.OldBiologyEntry)src=excavate(src,Y.OldBiologyEntry.apronCut);
  if(Y.TeachingCourtyard&&/^(?:ground-plate-0-top|geographic-basemap|campus-land|mapped-green|roads-pond|footpaths-pond|road-plazas)/.test(key))src=excavate(src,Y.TeachingCourtyard);
  const court=Y.NewSunCourt;if(court){if(key==='ground-plate-0-sides')src=court.trimPlateWalls(src);else if(/^(?:ground-plate-0-top|geographic-basemap|campus-land|mapped-green|roads-pond|footpaths-pond|road-plazas)/.test(key))src=excavate(src,court);}
  if(key.startsWith('yannan319-')){
   const v=src.slice();Y.CampusWallUpgrade?.scaleYannanVertices?.(v,Y.Landscape42?.walkElevation);
   for(let i=0;i<v.length;i+=8){const x=v[i],z=v[i+2],t=locate(x,z);if(!t)continue;v[i+1]+=t.dx*x+t.dz*z+t.constant;const nx=v[i+3]-t.dx*v[i+4],ny=v[i+4],nz=v[i+5]-t.dz*ny,n=1/(Math.hypot(nx,ny,nz)||1);v[i+3]=nx*n;v[i+4]=ny*n;v[i+5]=nz*n;}
   if(key.startsWith('yannan319-stone-'))dressWallStones(v);return {v,detailWidth:g.detailWidth||0};
  }
  const linhuGuide=key==='route-9154',linhu=key.startsWith('site-walk-linhu-')||linhuGuide,route=key.startsWith('route-');
  if(key==='water-edge'){if(Y.LangrunWestBank)src=Y.LangrunWestBank.trim(src);src=trimLotusWaterEdge(src);src=closeWeimingBankReturns(src);}
  const bankMargin=key==='water-edge'&&Y.LangrunCrossings?.bankMargin,soil=/^(?:ground-plate-0-top|geographic-basemap|campus-land|mapped-green|lawn-)/.test(key);
  const eastGateFloor=key==='site-walk-east-frontage-forecourt'&&Y.EastFrontagePaving,eastWicket=key==='site-walk-east-field-wicket';
  const wusiApron=key===Y.WusiFieldEntry?.apronKey||key===Y.WusiFieldEntry?.serviceKey;
  const studentMouth=(key==='site-walk-student-frontage'||key==='site-walk-student-east-apron')&&Y.StudentCenterSouth46;
  const pavilionPath=key==='footpaths-pond-ground-cut-6'||key==='route-1072'||key==='route-1073',moundDatum=pavilionPath?objectHeight(390,-296.3645,-330.4495):0;
  function write(p,t){
   if(liu){out.push(p[0],liu.height(p,t.dx*p[0]+t.dz*p[2]+t.constant,objectHeight),p[2],0,1,0,p[6],p[7]);return;}
   if(jian){const s=t.dx*p[0]+t.dz*p[2]+t.constant,pad=objectHeight(200,p[0],p[2]),cap=.12+pad+jian.weight(p[0],p[2])*(s-pad),b=s-.012;out.push(p[0],b+(cap-b)*(p[1]/.12),p[2],p[3],p[4],p[5],p[6],p[7]);return;}
   if(westSportsApron){const r=t.dx*p[0]+t.dz*p[2]+t.constant+.12,pad=objectHeight(138,p[0],p[2])+p[1],bl=Math.min(1,p[6]/.4);out.push(p[0],r+(pad-r)*bl,p[2],0,1,0,p[6],p[7]);return;}
   if(eastWicket){const tr=t.dx*p[0]+t.dz*p[2]+t.constant,bl=Math.max(0,Math.min(1,(p[1]-.12)/.08));out.push(p[0],p[1]+tr+bl*(objectHeight(49,p[0],p[2])-tr),p[2],0,1,0,p[6],p[7]);return;}
   if(eastGateFloor){out.push(p[0],eastGateFloor.forecourtHeight(p[0],p[2],t.dx*p[0]+t.dz*p[2]+t.constant,p[1],objectHeight(764,p[0],p[2])),p[2],0,1,0,p[6],p[7]);return;}
   if(gradedBank){out.push(p[0],p[1]+p[7]*(t.dx*p[0]+t.dz*p[2]+t.constant),p[2],p[3],p[4],p[5],p[6],p[7]);return;}
   if(route&&garden?.ownsRoute(p[0],p[2])){out.push(p[0],garden.atDeck(p[0],p[2],height)+.20,p[2],0,1,0,p[6],p[7]);return;}
   if(linhu){const tr=t.dx*p[0]+t.dz*p[2]+t.constant+(Y.Landscape42?.elevation(p[0],p[2])||0),fl=linhuGuide?Y.LinhuCourt.guideHeight:Y.LinhuCourt.floorHeight;out.push(p[0],p[1]+fl(p[0],p[2],tr,objectHeight(154,p[0],p[2])),p[2],0,1,0,p[6],p[7]);return;}
   if(key==='site-walk-teaching-court'){const [u,v]=Y.TeachingCourtyard.local(p[0],p[2]),st=Y.TeachingCourtyard.bridgeStair,d=Math.min(Math.hypot(Math.max(0,u-8.35,-u),v-27.6),Math.hypot(Math.max(0,st.west-u,u-st.east),v-st.landingEnd)),bl=Math.max(0,Math.min(1,(d-.20)/3.5)),pad=objectHeight(92,p[0],p[2]);out.push(p[0],p[1]+pad+bl*(t.dx*p[0]+t.dz*p[2]+t.constant-pad),p[2],0,1,0,p[6],p[7]);return;}
   if(key==='museum-plaza-bedding'){const s=t.dx*p[0]+t.dz*p[2]+t.constant,b=s-.01,pad=objectHeight(57,p[0],p[2]),bl=Math.max(0,Math.min(1,(p[7]-9)/6)),cap=.12+pad+bl*(s-pad);out.push(p[0],b+(cap-b)*(p[1]/.12),p[2],p[3],0,p[5],p[6],p[7]);return;}
   if(key==='site-walk-museum-plaza'||museumPath){const bl=museumPath?museumPath.weight(p[0],p[2]):Math.max(0,Math.min(1,(p[7]-9)/6)),pad=objectHeight(57,p[0],p[2]);out.push(p[0],p[1]+pad+bl*(t.dx*p[0]+t.dz*p[2]+t.constant-pad),p[2],0,1,0,p[6],p[7]);return;}
   if(studentMouth){
    const [u,v]=Y.StudentCenterSouth46.local([p[0],p[2]]);let y=p[1]+t.dx*p[0]+t.dz*p[2]+t.constant;
    const seamU=key==='site-walk-student-east-apron'?62.82:63.20;
    if(((v>=10.18-1e-3&&v<=22.27+1e-3)||(v>=35.156-1e-3&&v<=47.246+1e-3))&&u<=seamU+1e-3){const target=objectHeight(195,p[0],p[2])+(Y.NewSunNorthCourt?.top??.22);y+=(target-y)*Math.max(0,Math.min(1,(seamU-u)/(seamU-61.98)));}
    out.push(p[0],y,p[2],0,1,0,p[6],p[7]);return;
   }
   let dx=t.dx,dz=t.dz,base=p[1]+t.dx*p[0]+t.dz*p[2]+t.constant;
   if(wusiApron)base=Y.WusiFieldEntry.apronHeight(p[0],p[2],base,objectHeight,height);
   if(pavilionPath&&p[0]>-314&&p[0]<-303&&p[2]>-345&&p[2]<-325&&base<p[1]+moundDatum){
    const ex=p[0]+308.914,ez=p[2]-Math.max(-339.022,Math.min(-331.022,p[2])),r=Math.hypot(ex,ez),u=Math.max(0,Math.min(1,(5-r)/2.5)),wt=u*u*(3-2*u),delta=p[1]+moundDatum-base,sl=r>0?-6*u*(1-u)*delta/(2.5*r):0;
    base+=delta*wt;dx=dx*(1-wt)+sl*ex;dz=dz*(1-wt)+sl*ez;
   }
   if(soil&&p[4]>.9&&p[0]>105&&p[0]<200&&p[2]>-110&&p[2]<-33){
    const x=p[0],z=p[2],radius=Math.hypot((x-152.42)/46,(z+71.40)/37),w=Math.max(0,Math.min(1,(1-radius)/.22));
    if(w>0){const mix=w*w*(3-2*w),span=2;dx+=mix*((height(x+span,z)-height(x-span,z))/(2*span)-dx);dz+=mix*((height(x,z+span)-height(x,z-span))/(2*span)-dz);}
   }else if(soil&&p[4]>.9&&!(p[0]>-204&&p[0]<-42&&p[2]>302&&p[2]<498)){
    const gmag=Math.hypot(dx,dz);if(gmag>.015){const x=p[0],z=p[2],u=Math.min(1,(gmag-.015)/.04),mix=u*u*(3-2*u),span=2;dx+=mix*((height(x+span,z)-height(x-span,z))/(2*span)-dx);dz+=mix*((height(x,z+span)-height(x,z-span))/(2*span)-dz);}
   }
   const ny=p[4],nx=p[3]-dx*ny,nz=p[5]-dz*ny,n=1/(Math.hypot(nx,ny,nz)||1);
   out.push(p[0],bankMargin?base-bankMargin(p[0],p[2]):base,p[2],nx*n,ny*n,nz*n,p[6],p[7]);
  }
  const recomputeN=liu||wusiApron||studentMouth||westSportsApron||eastWicket||eastGateFloor||gradedBank||linhu||museumPath||key==='site-walk-museum-plaza'||key==='site-walk-teaching-court';
  function triangle(a,b,c,t){
   const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];
   if(Math.abs(uy*vz-uz*vy)+Math.abs(uz*vx-ux*vz)+Math.abs(ux*vy-uy*vx)<1e-9)return;
   const start=out.length;write(a,t);write(b,t);write(c,t);
   if(recomputeN){const xyz=j=>out.slice(start+j,start+j+3),n=M.norm(M.cross(M.sub(xyz(8),xyz(0)),M.sub(xyz(16),xyz(0))));for(const j of [3,11,19])for(let k=0;k<3;k++)out[start+j+k]=n[k];}
  }
  const streetCuts=key==='roads-pond-ground-cut-5'?mappedStreetCuts(src,streetApproaches):null;
  const writeFace=(poly,t,cuts)=>{let pieces=[poly];for(const ring of cuts)pieces=pieces.flatMap(p=>outsideStrip(p,ring));for(const p of pieces)for(let j=1;j+1<p.length;j++)triangle(p[0],p[j],p[j+1],t);};
  for(let i=0;i<src.length;i+=24){
   const poly=[0,8,16].map(j=>Array.from(src.slice(i+j,i+j+8))),[a,b,c]=poly,first=locate(a[0],a[2]),cuts=streetCuts?.get(i);
   if(first&&inside(first,b[0],b[2])&&inside(first,c[0],c[2])){if(cuts)writeFace(poly,first,cuts);else triangle(a,b,c,first);continue;}
   const box=[Math.min(a[0],b[0],c[0]),Math.min(a[2],b[2],c[2]),Math.max(a[0],b[0],c[0]),Math.max(a[2],b[2],c[2])],stamp=++epoch,vertical=Math.abs((b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]))<1e-10;
   cells(box,key=>{for(const t of faceGroup(key)||[]){
    if(t.stamp===stamp)continue;t.stamp=stamp;if(t.box[2]<box[0]||t.box[0]>box[2]||t.box[3]<box[1]||t.box[1]>box[3])continue;
    let p=clipAgainst(poly,t.a,t.b);if(p.length<3)continue;p=clipAgainst(p,t.b,t.c);if(p.length<3)continue;p=clipAgainst(p,t.c,t.a);if(p.length<3)continue;
    if(vertical){let x=0,z=0;for(const v of p){x+=v[0];z+=v[2];}if(locate(x/p.length,z/p.length)!==t)continue;}
    if(cuts)writeFace(p,t,cuts);else for(let j=1;j+1<p.length;j++)triangle(p[0],p[j],p[j+1],t);
   }});
  }
  if(!out.length)throw Error('No terrain support for '+key);
  let v=key.startsWith('ground-plate-0-top')?exposeWeixiuBed(new Float32Array(out)):new Float32Array(out);v=depressWaterBeds(key,v);
  if(key==='site-verge-nw-offcampus')for(let i=0;i<v.length;i+=8)if(v[i]<=-514&&v[i+1]>.35&&v[i+1]<.59)v[i+1]=.59;
  if(key==='campus-land-pond-ground-cut-2'&&Y.YingjieEntranceFront)v=excavate(v,Y.YingjieEntranceFront.footpathSoil());
  if(Y.YingjiePlazaGround)v=Y.YingjiePlazaGround.trim(key,v,excavate);
  if(Y.ScienceOneForecourt&&(key==='campus-land-pond-ground-cut-2'||key==='mapped-green-pond-ground-cut-4'||key==='geographic-basemap-pond-ground-cut-1'))v=excavate(v,Y.ScienceOneForecourt.cut);
  if(Y.WusiRunningHall&&/^(?:geographic-basemap|campus-land)/.test(key))v=excavate(v,Y.WusiRunningHall.apronCut);
  if(key==='water-edge'&&Y.LangrunWestBank)v=Y.LangrunWestBank.join([v,Y.LangrunWestBank.surfaces(Y.CampusTerrain)]);
  if(channelBank)channel.finishBank(v,height);
  const surface={v:key==='footpaths-pond-ground-cut-6'?fitXiaopingBank(v):v,detailWidth:g.detailWidth||0};
  if(key===Y.YingjieEntranceFront?.apronKey)return Y.YingjieEntranceFront.gradeApron(surface,height,objectHeight(184,0,0));
  if(key===Y.ZhihuaWestPaving?.key)return Y.ZhihuaWestPaving.grade(surface,height,objectHeight(187,130,382));
  const lakeCrossing=Y.WaterCrossingContact?.fit(key,surface,height);if(lakeCrossing)return lakeCrossing;
  if(key.startsWith('site-walk-union-north-bank-'))return Y.UnionNorthCourt.grade(key,surface,height);
  const finished=Y.SouthGateFrontagePaving?.grade(key,surface,objectHeight)||Y.YannanHallCourt?.cutGround(key,surface)||surface;
  if(Y.ZhihuaWestPaving&&/^(?:geographic-basemap|campus-land)/.test(key))return {...finished,v:excavate(finished.v,Y.ZhihuaWestPaving.cut)};
  if(key==='lawn-385'&&Y.LiushuiSouthGround){const cut=Y.LiushuiSouthGround.southBedding();if(cut)return {...finished,v:excavate(finished.v,cut)};}
  if(key==='mapped-green-pond-ground-cut-4')return {...finished,v:excavate(finished.v,weiliApronCut)};
  return finished;
 }
 function copingBeds(runs){
  const beds=new Map(),all=[...runs,{campus:true,style:'masonry',a:[-310.212,621.726],c:[-302.184,757.355]},...(Y.Perimeter335?.planConnections?.(Y.CAMPUS,runs)||[]),...(Y.Perimeter337Southwest?.plan?.(Y.CAMPUS,runs)||[])];
  for(const run of all){
   if((run.campus===false)||(run.style!=='rubble'&&run.style!=='masonry'))continue;
   const [x,z]=run.a,[endX,endZ]=run.c,dx=endX-x,dz=endZ-z,length=Math.hypot(dx,dz);if(length<.04)continue;
   const h=height(x,z),grade=(height(endX,endZ)-h)/length,bed={x,z,h,ux:dx/length,uz:dz/length,length,grade};
   cells([Math.min(x,endX)-.001,Math.min(z,endZ)-.001,Math.max(x,endX)+.001,Math.max(z,endZ)+.001],k=>{if(!beds.has(k))beds.set(k,[]);beds.get(k).push(bed);});
  }
  return beds;
 }
 function copingHeight(beds,x,z,ax,az){
  for(const bed of beds.get(Math.floor(x/binSize)+Math.floor(z/binSize)*65536)||[]){
   const dx=x-bed.x,dz=z-bed.z,t=dx*bed.ux+dz*bed.uz;
   if(t<0||t>bed.length||Math.abs(dx*bed.uz-dz*bed.ux)>.001||Math.abs(ax*bed.uz-az*bed.ux)>.001)continue;
   return [bed.h+t*bed.grade,(ax*bed.ux+az*bed.uz)*bed.grade];
  }
  return null;
 }
 function fitShaoyuanCourtSteps(rows){
  let slab=-1;for(let i=0;i<rows.length;i+=28)if(rows[i+21]===193&&Math.abs(rows[i+5]-.14)<.001&&Math.abs(rows[i+13]-.07)<.001&&Math.hypot(rows[i],rows[i+2])>5.7){slab=i;break;}
  if(slab<0)return false;
  const x=rows[slab+12]+rows[slab+8]/2,z=rows[slab+14]+rows[slab+10]/2,ax=rows[slab]/2,az=rows[slab+2]/2;
  const toe=Math.max(height(x-ax,z-az),height(x+ax,z+az))+.12-objectHeight(193,x,z),landing=.42,scale=(landing-toe)/landing;
  for(let i=0;i<rows.length;i+=28){const half=rows[i+5]/2,y=rows[i+13],top=toe+(y+half)*scale,bottom=i===slab?0:toe+(y-half)*scale;rows[i+5]=top-bottom;rows[i+13]=(top+bottom)/2;}
  return true;
 }
 function fitDorm31Frames(rows){
  const stride=28,trim=.055,near=(a,b)=>Math.abs(a-b)<.0002,width=i=>Math.hypot(rows[i],rows[i+2]),isFrame=i=>rows[i+21]===129&&rows[i+20]===24&&near(Math.hypot(rows[i+8],rows[i+10]),.40);let changed=false;
  for(let left=0;left+4*stride<=rows.length;left+=stride){
   const right=left+stride,sill=right+stride,head=sill+stride;
   if(!isFrame(left)||!isFrame(right)||!isFrame(sill)||!isFrame(head))continue;
   if(!near(width(left),trim)||!near(width(right),trim)||!near(rows[sill+5],trim)||!near(rows[head+5],trim))continue;
   const span=width(sill),rise=rows[left+5];
   if(span<=2*trim||!near(width(head),span)||!near(rows[right+5],rise)||!near(rows[head+13]-rows[sill+13],rise)||!near(rows[right+12]-rows[left+12],rows[sill])||!near(rows[right+14]-rows[left+14],rows[sill+2]))continue;
   for(const axis of [0,2]){const inset=rows[sill+axis]/span*trim/2;rows[left+12+axis]+=inset;rows[right+12+axis]-=inset;rows[sill+axis]*=(span-2*trim)/span;rows[head+axis]*=(span-2*trim)/span;}
   rows[sill+13]+=trim/2;rows[head+13]-=trim/2;changed=true;left=head;
  }
  return changed;
 }
 function fitDorm31BalconyEnd(row,i){
  const near=(a,b)=>Math.abs(a-b)<.0002;
  if(row[i+21]!==129||row[i+20]!==24||!near(row[i],1.512)||!near(row[i+2],-.055))return false;
  const h=row[i+5],depth=Math.hypot(row[i+8],row[i+10]);
  if(!(near(h,.22)&&near(depth,1.1)||near(h,.94)&&near(depth,.15)||near(h,.06)&&near(depth,.20)))return false;
  const span=Math.hypot(row[i],row[i+2]);for(const axis of [0,2]){const inset=row[i+axis]*.035/span;row[i+12+axis]+=inset/2;row[i+axis]-=inset;}return true;
 }
 function place(key,data,spatial,geom,changedMesh,fenceRuns){
  if(key.startsWith('langrun-north-footbridge-')||key===Y.LangrunNorthPath?.key)return;
  if(key.startsWith('weiming-bridge-bank-')||key.startsWith('jingchun-bank-')||/^weiming-stone-(?:146|276|440)-(?:rail|masonry)$/.test(key)||Y.ChangchunFootbridge&&key.startsWith(Y.ChangchunFootbridge.prefix))return;
  if(!limits)return;
  if(changedMesh){
   if(key===Y.LinhuCourt?.oldCourtKey)data.set([116/255,119/255,110/255],16);
   if(key===westPlateKey)data[13]+=objectHeight(999999,data[12],data[14]);
   if(/^water3-bridge309-(?:(?:top|shell)-(?:527|528|529|710)|joint-(?:528|529)-)/.test(key))for(let i=20;i<data.length;i+=28)data[i]=24;
   spatial.set(Y.Visibility.prepare(data,geom));return;
  }
  if(key==='v30-foreign104-entry-restored-v16-west-flank-step'&&data.length===5*28){
   const treads=[0,28,56,84,112].sort((a,b)=>data[a+13]-data[b+13]);
   if(treads.every(i=>data[i+21]===104)){
    const first=treads[0],last=treads.at(-1),toe=height(data[first+12]+data[first+8]/2,data[first+14]+data[first+10]/2)+.02,top=objectHeight(104,data[last+12],data[last+14])+data[last+13]+data[last+5]/2;
    for(let n=0;n<treads.length;n++){const i=treads[n],rise=toe+(top-toe)*(n+1)/treads.length,dy=rise-(data[i+13]+data[i+5]/2);data[i+13]+=dy;spatial[5*(i/28)+1]+=dy;}
    return;
   }
  }
  const panel=/^(?:perimeter335-rubble-\d-\d|perimeter336-east-tile-coping|north336-rail-panel|perimeter-east-rowlock|perimeter-south-cap-moulding)$/.test(key);
  const site=panel||key==='site-wall-coping'||key==='site-kerb'||/^(?:north336-|perimeter33[56]-)/.test(key);
  const planter=key.startsWith('centennial-planter-')||key.startsWith('centennial-pines-'),lawnTree=key.startsWith('teaching-court-tree-lawn-'),gardenPlanting=key.startsWith('linhu-bamboo-')||key.startsWith('linhu-garden-');
  const coping=key==='site-wall-coping',beds=coping&&fenceRuns?copingBeds(fenceRuns):null;
  if(key==='v30-cyl8_1')Y.LuceCourt?.fitWindows(key,data);
  const huainingGate=key.startsWith('huaining79-')||key.startsWith('old-yard-402-');
  let gateDatum,statueDatum,altered=key==='island42-relief'&&!!islandGrade;
  if(key.startsWith('036-facade-')&&key.endsWith('-box'))altered=fitDorm31Frames(data);
  if(key.startsWith('jingyuan165-gate-')||/^old-yard-165-(?:court|institute)-/.test(key))for(let i=0;i<data.length;i+=28)if(data[i+21]===165){data[i+12]-=.026203646;data[i+14]-=1.230591186;altered=true;}
  if(key==='061-entrance-061-entry-steps-box')altered=fitShaoyuanCourtSteps(data);
  for(let i=0,j=0;i<data.length;i+=28,j+=5){
   if(key==='036-facade-south-court-box'&&fitDorm31BalconyEnd(data,i))altered=true;
   if(Y.ChangchunFootbridge?.fitBoundaryRow(key,data,i))altered=true;
   if(data[i+21]===1116&&Y.LaoziWestGate){statueDatum??=Y.LaoziWestGate.datum(height);Y.LaoziWestGate.fitRow(key,data,i);data[i+13]+=statueDatum-.10;spatial.set(Y.Visibility.prepare(data.subarray(i,i+28),geom),j);continue;}
   if(key==='plane'&&data[i+21]===1105&&Y.SnowMemorial?.fitLegacyLabel(data,i))altered=true;
   if(key==='box'&&data[i+21]===1105&&Y.SnowMemorial){Y.SnowMemorial.fitLegacyBox(data,i);altered=true;}
   if(data[i+21]===1117&&(key==='martyrs33-front'||key==='martyrs1117-masonry-front'||key==='martyrs1117-plaque'||key==='plane'&&data[i+20]===8)){
    const x=-167.64847,z=121.16858,bed=ground(x,z)+.264,foot=.10+.16,scale=(bed+4-objectHeight(1117,x,z)-foot)/(3.15-.16);
    data[i+1]*=scale;data[i+5]*=scale;data[i+9]*=scale;data[i+13]=foot+(data[i+13]-foot)*scale;altered=true;
   }
   if(data[i+21]===187&&Y.ZhihuaEastCourt?.fitPlant(key,data,i)){data[i+13]+=height(data[i+12],data[i+14]);spatial.set(Y.Visibility.prepare(data.subarray(i,i+28),geom),j);continue;}
   if(data[i+21]===1108&&Y.CijiGate?.fitRow(key,data,i))altered=true;
   if(data[i+21]===144&&Y.LuceCourt?.fitFrame(key,data,i))altered=true;
   if(data[i+21]===26&&Y.ScienceTwoSouthPorch?.fitFrame(key,data,i))altered=true;
   if(data[i+21]===390&&Y.PavilionEaves?.fitFrame(key,data,i))altered=true;
   if(key==='landscape42-stone-slab-0.6-0.22-2.05'&&data[i+21]===390&&Y.Landscape42){const soil=Y.Landscape42.elevation(data[i+12]-data[i]*.5,data[i+14])+.06,lift=soil+.008-(data[i+13]+data[i+5]*.5);if(lift>0){data[i+5]+=lift;data[i+13]+=lift*.5;altered=true;}}
   if(data[i+21]===125&&(fitPorticoSign(key,data,i)||Y.ShaoyuanEastPortico?.fitRow(key,data,i)))altered=true;
   if(data[i+21]===45){if(Y.HallStageRoof?.fitFrame(key,data,i))altered=true;if(Y.HallCourtRoof?.shared.has(key)&&Y.HallCourtRoof.fitRow(key,data,i))altered=true;}
   if(key==='box'&&data[i+21]===92&&Y.TeachingCourtModel?.fitWindow(data,i))altered=true;
   const x=data[i+12],z=data[i+14],id=data[i+21];
   if(key==='kangqiao-bank-ground-leaves'){const soil=Y.KangqiaoChannel?.sectionAt(x,z);if(Number.isFinite(soil)){data[i+13]=soil-.006;altered=true;continue;}}
   let dy=id===1120?objectHeight(id,x,z)-.10:undefined;
   if(key.startsWith('xueyi-east-flower-')||key==='qiu-visitor-lawn-low-forks')dy=height(x,z);
   if(huainingGate&&id===402){
    gateDatum??=ground(-68.86145,-346.42354)+.02;dy=gateDatum;
    if(key==='huaining79-steps'||key==='huaining79-threshold'||key==='huaining79-jamb'||key==='huaining79-west-masonry'||key==='huaining79-east-masonry'){
     const bottom=dy+data[i+13]-data[i+5]/2;let lowest=bottom;
     for(const u of [-.5,.5])for(const v of [-.5,.5])lowest=Math.min(lowest,ground(x+u*data[i]+v*data[i+8],z+u*data[i+2]+v*data[i+10]));
     const extension=bottom-lowest;data[i+5]+=extension;data[i+13]-=extension/2;altered=true;
    }
   }
   if(id===414&&key.startsWith('shouren-centre-stone-'))dy=ground(x,z);
   if(key.startsWith('wusi-track-fence-')||key==='box'&&(id===287||id===288)){const fy=Y.WusiCourtFence?.placement(key,data,i,height,objectHeight);if(fy!==undefined){dy=fy;altered=true;}}
   if(key.startsWith('wusi248-flag-'))dy=Y.WusiTrackApron?.heightAt(x,z,objectHeight)??height(x,z)+.02;
   if(key==='teaching-court-bamboo-upper-culms'||key==='teaching-court-bamboo-upper-leaves')dy=height(x,z);
   if(key==='office-ginkgo-pierced-stone-rail'){
    const {radius,count}=Y.SiteFabric.officeGinkgoRail,angle=Math.PI/count,half=radius*Math.sin(angle),inset=radius*Math.cos(angle);
    const ux=data[i],uz=data[i+2],vx=data[i+8],vz=data[i+10],cx=x+inset*vx,cz=z+inset*vz,left=height(cx-half*ux,cz-half*uz),right=height(cx+half*ux,cz+half*uz);
    data[i+1]=(right-left)/(2*half);data[i+9]=(height(cx+.1*vx,cz+.1*vz)-height(cx-.1*vx,cz-.1*vz))/.2;dy=(left+right)/2-inset*data[i+9];altered=true;
   }
   if(key==='water-245'&&id===245&&Y.MinghePond)dy=Y.MinghePond.level-.5;
   if(key==='water-238'&&id===238)dy=-.20-.5;
   if(key==='shaoyuan-courtyard-oval-curb')dy=height(-331.5,175.6);
   if(id===1105&&key==='box'&&Math.abs(data[i+5]-.024)<.001){const ax=data[i]/2,az=data[i+2]/2,bx=data[i+8]/2,bz=data[i+10]/2;data[i+1]=height(x+ax,z+az)-height(x-ax,z-az);data[i+9]=height(x+bx,z+bz)-height(x-bx,z-bz);dy=height(x,z);altered=true;}
   if(id===1121&&Y.HaiyantangDisplay){dy=Y.HaiyantangDisplay.place(key,data,i,height);if(key==='box')altered=true;}
   if(id===1344&&Y.QianlongStele)dy=key.startsWith('poem-stele-')?Y.QianlongStele.stoneDatum(height):height(x,z);
   if(key.startsWith('langrun-bank-stone-'))dy=height(x,z);
   if(id===842&&key.startsWith('site-island-litter-')){const dx=(height(x+.10,z)-height(x-.10,z))/.20,dz=(height(x,z+.10)-height(x,z-.10))/.20;data[i+1]=dx*data[i]+dz*data[i+2];data[i+9]=dx*data[i+8]+dz*data[i+10];altered=true;}
   if((site||id===0&&key==='box')&&!anchors.has(id)){
    const ax=data[i],az=data[i+2],bx=data[i+8],bz=data[i+10],lx=Math.hypot(ax,az),lz=Math.hypot(bx,bz),bed=beds&&copingHeight(beds,x,z,ax,az);
    if(bed){dy=bed[0];data[i+1]+=bed[1];altered=true;}
    else{
     const alongX=panel||coping||key==='site-kerb'||lx>.72&&lx>lz*1.45;
     if(alongX||lz>.72&&lz>lx*1.45){const span=panel?2.4:1,dx=(alongX?ax:bx)*span/2,dz=(alongX?az:bz)*span/2,a=height(x-dx,z-dz),b=height(x+dx,z+dz);dy=(a+b)/2;data[i+(alongX?1:9)]+=(b-a)/span;altered=true;}
    }
   }
   if(dy===undefined)dy=gardenPlanting?height(x,z)+.027:lawnTree?height(x,z)+.13:planter?height(x,z):objectHeight(id,x,z);
   data[i+13]+=dy;spatial[j+1]+=dy;
  }
  if(altered)spatial.set(Y.Visibility.prepare(data,geom));
 }
 function fitFootings(key,rows,spatial,geometry,fits=Y.CampusTerrain.footings){
  const entries=fits?.[key];if(!entries?.length)return;const count=entries.length/3,changed=new Float32Array(count*28);
  for(let j=0;j<count;j++){const k=j*3,i=entries[k]*28,ext=entries[k+1]/1000;rows[i+5]+=ext;rows[i+13]+=entries[k+2]/1000-ext/2;changed.set(rows.subarray(i,i+28),j*28);}
  const bounds=Y.Visibility.prepare(changed,geometry);for(let j=0;j<count;j++)spatial.set(bounds.subarray(j*5,j*5+5),entries[j*3]*5);
 }
 function liveMeshes(scene){
  const ids=new Set();for(const b of scene.buckets){ids.add(b.mesh);for(const i of b.lods||[])ids.add(i);}
  const order=Array.from(ids).sort((a,b)=>a-b),map=new Map(order.map((id,i)=>[id,i]));
  return {...scene,meshes:order.map(i=>scene.meshes[i]),buckets:scene.buckets.map(b=>{const row={...b,mesh:map.get(b.mesh)};if(b.lods)row.lods=b.lods.map(i=>map.get(i));return row;})};
 }
 function apply(base,patch){
  if(!base||base.sourceHash!==patch.parent)throw Error('Terrain belongs to a different campus build');
  const chunks=base.chunks.concat(patch.chunks),buckets=base.buckets.concat(patch.newBuckets||[]);
  for(const [i,c] of patch.replacements)chunks[i]=c;
  for(const [i,d] of patch.updates){if(buckets[i].key!==d.key)throw Error('Different terrain bucket order');buckets[i]={...buckets[i],...d};}
  const live=Y.CampusTerrain.liveMeshes({...base,sourceHash:patch.hash,meshes:base.meshes.concat(patch.meshes),chunks,buckets,stats:patch.stats,packedStats:patch.packedStats});
  for(const i of patch.halfUV||[])live.meshes[i]={...live.meshes[i],halfUV:true};
  for(const [i,mode] of patch.projectedUV||[])live.meshes[i]={...live.meshes[i],projectedUV:mode};
  for(const [i,hint] of patch.waterBounds||[])live.meshes[i]={...live.meshes[i],bakedWaterBounds:hint};
  return live;
 }
 Y.CampusTerrain={trimAsphalt,westPlateRow,emitWestPlate,fittedPathTrunks,hasFittedPath:source=>fittedPathSources.has(source),fitFootings,configure,height,walkHeight,objectHeight,ground,deckTop,walkFloor,sculptedFloor,hasCourt,courtFloor,hasWalkWalls,wallHits,registerDecks,isSurface,metricGround,metricRail,metricRoof,usesMetricCorners,metricDrawMesh,groundDrawMesh:metricDrawMesh,cutFootprint:excavate,stadiumInfield,warp,place,liveMeshes,apply,get ready(){return !!limits;}};
}

// 2. CanopyBranches
{
 const forms={broad:1,spreading:2,upright:3,pine:4,cypress:5,willow:6},islandMaples=new Set(),stoneBoatAsh=new Set([800001]),frontageGinkgo=Y.SiteFabric?.frontageTrees||new Set();
 const ginkgo=new Set([800417,850227,850266,850251,...frontageGinkgo,...(Y.SiteFabric?.dormGinkgoRoots?.keys()||[])]);
 function configure(trees,island){
  islandMaples.clear();if(!island||!trees)return;
  const xs=island.geometry.coordinates[0].map(p=>p[0]),east=Math.min(...xs)+.57*(Math.max(...xs)-Math.min(...xs));
  for(const t of trees)if(!stoneBoatAsh.has(t.id)&&t.point[0]>east&&['broad','upright','spreading'].includes(t.type)&&F.inside(t.point,island.geometry))islandMaples.add(t.id);
 }
 const keyForm=key=>{const m=/^(?:(?:tree46|veg46|site-wusi|office-ginkgo)-(broad|spreading|upright|pine|cypress|willow)|site-(willow))-(\d+)-(wood|light|shade)$/.exec(key);return m&&{type:m[1]||m[2],variant:Number(m[3]),part:m[4]};};
 const ZONE_SPECIES=[[-475,-270,-210,-80,0,60],[-165,-75,-10,95,65,20],[-74,185,25,115,75,15],[-95,135,115,240,45,35],[105,225,325,440,65,20],[210,445,135,355,65,20],[225,435,355,505,65,20],[25,155,535,755,0,80],[-210,-10,298,495,10,65],[-230,-105,95,260,10,55],[-260,210,-280,-10,0,0],[-9999,9999,-9999,9999,0,45]];
 function zoneForm(id,x,z){
  if(Y.CampusRoadVegetationPolish?.campusDeciduousForm)return Y.CampusRoadVegetationPolish.campusDeciduousForm(id,x,z);
  if(id>=890821&&id<=890824)return 8;if((x>=280&&x<=368&&z>=242&&z<=345)||(x>=405&&x<=475&&z>=85&&z<=185))return null;
  const h=(Math.imul(id|0,2654435761)>>>0)%100;
  for(const [x0,x1,z0,z1,gPct,lPct] of ZONE_SPECIES)if(x>=x0&&x<=x1&&z>=z0&&z<=z1)return h<gPct?8:h<gPct+lPct?11:null;
  return null;
 }
 const winterConifers=new Set([800003,800004,800007,800008,800010,800013,800018,800023,800040,800041,800049,800050,800055,800059,800063,800068,800069,800070,800079,800081,800084,800096,800098,800103,800104,800106,800123,800124,800127,800132,800134,800137,800140,800148,800157,800168,800170,800171,800182,800183,800186,800189,800190,800191,800196,800198,800204,800206,800214,800215,800220,800225,800226,800228,800229,800244,800246,800247,800252,800259,800263,800271,800281,800282,800284,800286,800287,800288,800290,800295,800299,800301,800303,800306,800307,800311,800321,800322,800331,800337,800340,800342,800343,800345,800355,800369,800375,800382,800383,800384,800385,800389,800390,800398,800406,800413,800416,800425,800428,800436,800440,800516,800519,800529,800748,800752,810508,811005,811606,812526,813008,813019,850001,850022,850029,850044,850073,850095,850116,850129,850144,850160,850201,850202,850213,850217,850224,850230,850231,850255,850256,850262,850263,850291,850305,850311,850318,850319,850325,850332,850333,850334,850337,850357,850364,850372,850375,850391,850392,850398,850405,850412,850415,850531]);
 function appearance(key,data){
  const f=keyForm(key);if(!f)return;const decid=['broad','spreading','upright'].includes(f.type);
  for(let i=0;i<data.length;i+=28){
   const id=data[i+21];
   if(f.part==='wood'){if(frontageGinkgo.has(id)||id===Y.WusiCrowns?.entrancePit.id||Y.CijiWillowBank?.profiles.has(id))data[i+22]=6;}
   else{
    let form=ginkgo.has(id)?8:stoneBoatAsh.has(id)?9:islandMaples.has(id)?7:forms[f.type];
    if(decid&&id!==816002&&!ginkgo.has(id)&&!stoneBoatAsh.has(id)&&!islandMaples.has(id)){if(winterConifers.has(id))form=4;else{const zf=zoneForm(id,data[i+12],data[i+14]);if(zf)form=zf;}}
    data[i+24]=2*form;
   }
  }
 }
 function metricBark(key,rows){if(keyForm(key)?.part!=='wood'||!rows.length||rows.length%28)return false;for(let i=20;i<rows.length;i+=28)if(rows[i]!==6)return false;return true;}
 function rootRings(geometry,lod=0){
  const v=geometry.v,sides=lod===0?8:lod===1?6:4,trunkSides=lod===0?10:sides,start=5*(3*trunkSides-2)*3,count=(3*sides-2)*3;
  if(v.length<(start+5*count)*8)return [];const roots=[];
  for(let k=0;k<5;k++){
   const first=start+k*count,ring=[];for(let side=0;side<sides;side++){const i=(first+side*6+2)*8;ring.push([v[i],v[i+1],v[i+2]]);}
   const centre=[0,1,2].map(axis=>ring.reduce((sum,p)=>sum+p[axis],0)/sides);
   if(Math.abs(centre[1]-.008)>.0001||Math.hypot(centre[0],centre[2])<.047||Math.hypot(centre[0],centre[2])>.065)return [];
   roots.push({first,count,sides,ring,centre});
  }
  return roots;
 }
 function collarCorners(geometry,rings,lod=0){
  const corners=[];if(!rings.length)return corners;const sides=lod===0?10:lod===1?6:4,section=(3*sides-2)*3;
  for(const first of [0,4*section])for(let j=0;j<sides*6;j++){
   if(j%6===2||j%6>=4)continue;const vertex=first+j,i=vertex*8,x=geometry.v[i],z=geometry.v[i+2];
   for(let k=0;k<5;k++){const a=rings[k].centre,b=rings[(k+1)%5].centre,det=a[0]*b[2]-a[2]*b[0],u=(x*b[2]-z*b[0])/det,v=(a[0]*z-a[2]*x)/det;if(u<-1e-6||v<-1e-6)continue;corners.push({vertex,k,u:Math.max(0,u),v:Math.max(0,v),p:[x,geometry.v[i+1],z]});break;}
  }
  return corners;
 }
 function barkDrawMesh(geometry,lod=0){
  const draw=Y.CampusTerrain.metricDrawMesh(geometry),rings=rootRings(geometry,lod);
  for(const [k,root] of rings.entries())for(let j=0;j<root.count;j++){const i=(root.first+j)*8,outer=j>=root.sides*6||j%6===2||j%6>=4;draw.v[i+6]=k+1+root.centre[0];draw.v[i+7]=(outer?2:-2)+root.centre[2];}
  for(const {vertex,k,u,v} of collarCorners(geometry,rings,lod)){draw.v[vertex*8+6]=16+k+u;draw.v[vertex*8+7]=v;}
  return draw;
 }
 let fitSource,rootFits;
 function fitRoots(rows,spatial,willow=false){
  const fits=Y.BarkSupport?.roots;if(!fits)return;
  if(fitSource!==fits){fitSource=fits;rootFits=new Map(fits.map(row=>[row[0],row]));}
  for(let i=0,j=0;i<rows.length;i+=28,j+=5){
   if(rows[i+20]!==6)continue;const fit=rootFits.get(rows[i+21]),tag=willow?-128:-64;
   if(!fit){rows.fill(0,i+24,i+28);rows[i+19]=tag;continue;}
   for(let k=0;k<4;k++)rows[i+24+k]=fit[k+1]/1000;rows[i+19]=tag+fit[5]/1000;
   const sink=fit[6]||0;if(sink)rows[i+27]=8192*sink+4096+fit[4];
   const offsets=fit.slice(1,6),lo=(Math.min(0,...offsets)-sink)/1000,hi=Math.max(0,...offsets)/1000;
   for(const x of [-.07,.07])for(const y of [-.004,.012])for(const z of [-.07,.07]){
    const dx=rows[i]*x+rows[i+4]*y+rows[i+8]*z+rows[i+12]-spatial[j],dy=rows[i+1]*x+rows[i+5]*y+rows[i+9]*z+rows[i+13]-spatial[j+1],dz=rows[i+2]*x+rows[i+6]*y+rows[i+10]*z+rows[i+14]-spatial[j+2];
    spatial[j+3]=Math.max(spatial[j+3],Math.hypot(dx,Math.max(Math.abs(dy+lo),Math.abs(dy+hi)),dz)+.0001);
   }
  }
 }
 function officeGinkgoFork(vertices,lod){
  const sides=[8,6,4][lod],trunkSides=lod?sides:10,stemFloats=n=>(3*n-2)*3*8,first=5*stemFloats(trunkSides)+5*stemFloats(sides),size=stemFloats(sides);
  const spans=[9,7,5][lod],target=new Float32Array(vertices.length+2*(spans-1)*6*sides*8),trunkTop=[0,0,0];
  for(let j=0;j<trunkSides;j++)for(let k=0;k<3;k++)trunkTop[k]+=vertices[(j*6+5)*8+k]/trunkSides;
  let read=0,write=0;
  for(const [limb,rootHeight] of [.106,.119].entries()){
   const start=first+limb*4*size;target.set(vertices.subarray(read,start),write);write+=start-read;
   const point=i=>Array.from(vertices.subarray(i,i+3)),end=Array.from({length:sides},(_,j)=>point(start+(6*j+5)*8)),tip=end.reduce((a,p)=>M.add(a,M.mul(p,1/sides)),[0,0,0]),root=M.mul(trunkTop,rootHeight/trunkTop[1]);
   const terminal=Array.from({length:sides},(_,j)=>point(start+size+(6*j+5)*8)).reduce((a,p)=>M.add(a,M.mul(p,1/sides)),[0,0,0]);
   const away=M.norm([tip[0]-root[0],0,tip[2]-root[2]]),length=Math.hypot(tip[0]-root[0],tip[2]-root[2]),distal=M.norm(M.sub(terminal,tip)),control1=M.add(root,M.mul(away,length*(limb?1.01:1.29)));
   control1[1]+=length*(limb?.35:.28);
   const control2=M.sub(tip,M.mul(distal,length*.31)),center=t=>M.lerp(M.lerp(M.lerp(root,control1,t),M.lerp(control1,control2,t),t),M.lerp(M.lerp(control1,control2,t),M.lerp(control2,tip,t),t),t);
   const centers=Array.from({length:spans+1},(_,k)=>center(k/spans)),endRadius=Math.hypot(...M.sub(end[0],tip)),rings=[],norms=[];
   for(let k=0;k<spans;k++){
    const t=k/spans,tangent=M.norm(M.sub(center(Math.min(1,t+.002)),center(Math.max(0,t-.002)))),side=M.norm(M.cross(tangent,[0,1,0])),up=M.cross(tangent,side),r=endRadius+((limb?.023:.026)-endRadius)*(1-t)**1.45;
    const normal=Array.from({length:sides},(_,j)=>{const a=j*2*Math.PI/sides;return M.add(M.mul(side,Math.cos(a)),M.mul(up,Math.sin(a)));});
    norms.push(normal);rings.push(normal.map(dir=>M.add(centers[k],M.mul(dir,r))));
   }
   rings.push(end);norms.push(end.map(p=>M.norm(M.sub(p,tip))));const g=new G.Geometry();
   for(let k=0;k<spans;k++)for(let j=0;j<sides;j++){const n=(j+1)%sides,a=rings[k],b=rings[k+1],u=norms[k],v=norms[k+1];g.tri(a[j],a[n],b[n],undefined,[u[j],u[n],v[n]]);g.tri(a[j],b[n],b[j],undefined,[u[j],v[n],v[j]]);}
   target.set(g.v,write);write+=g.v.length;read=start+6*sides*8;
  }
  target.set(vertices.subarray(read),write);return target;
 }
 function wood(key,geometry,lod=0,metricUV=false){
  const f=keyForm(key);if(!f||f.part!=='wood')return null;
  const src=geometry.v,g=new G.Geometry(),r=M.rng(70091+f.variant*347+forms[f.type]*97),conifer=f.type==='pine'||f.type==='cypress',willow=f.type==='willow',sectors=lod===2?8:lod===1?12:18,tiers=conifer?3:2;
  const stem=(a,b,r0,r1)=>{
   const d=M.norm(M.sub(b,a)),u=M.norm(M.cross(d,Math.abs(d[1])>.9?[1,0,0]:[0,1,0])),v=M.cross(d,u),n=lod===0?4:3;
   const dirs=Array.from({length:n},(_,j)=>M.add(M.mul(u,Math.cos(j*2*Math.PI/n)),M.mul(v,Math.sin(j*2*Math.PI/n))));
   for(let j=0;j<n;j++){const l=dirs[j],h=dirs[(j+1)%n],a0=M.add(a,M.mul(l,r0)),a1=M.add(a,M.mul(h,r0)),b0=M.add(b,M.mul(l,r1)),b1=M.add(b,M.mul(h,r1)),u0=j/n,u1=(j+1)/n;g.tri(a0,a1,b1,[[u0,0],[u1,0],[u1,1]],[l,h,h]);g.tri(a0,b1,b0,[[u0,0],[u1,1],[u0,1]],[l,h,l]);}
  };
  const tips=Array.from({length:sectors*tiers},()=>null);
  for(let i=0;i<src.length;i+=8){const x=src[i],y=src[i+1],z=src[i+2];if(y<.42||y>.96)continue;const sector=Math.min(sectors-1,Math.floor((Math.atan2(z,x)+Math.PI)/(2*Math.PI)*sectors)),tier=Math.min(tiers-1,Math.floor((y-.42)/.54*tiers)),k=tier*sectors+sector,dist=x*x+z*z;if(!tips[k]||dist>tips[k].dist)tips[k]={pt:[x,y,z],dist};}
  for(const t of tips){
   if(!t||t.dist<.004)continue;const a=t.pt,angle=Math.atan2(a[2],a[0]),spread=(conifer?.035:.049)+r()*.023,tip=(p,q,reach,rise)=>[p[0]+Math.cos(q)*reach,p[1]+rise,p[2]+Math.sin(q)*reach];
   const bend=tip(a,angle,spread,willow?.009:conifer?.006:.022),end=tip(bend,angle+(r()-.5)*.45,spread*.8,willow?-.095:conifer?.014:.048);
   stem(a,bend,.0025,.0016);stem(bend,end,.0016,.0008);
   for(const s of [-1,1]){const q=angle+s*(.42+r()*.34),end2=tip(bend,q,spread*.86,willow?-.087:conifer?.009:.033);stem(bend,end2,.00135,.00055);if(!lod)stem(end2,tip(end2,q+s*.38,spread*.4,willow?-.058:.024),.00065,.00017);}
  }
  const combined=new Float32Array(src.length+g.v.length);combined.set(src);combined.set(g.v,src.length);
  const originalNormals=lod&&metricUV&&Y.BarkSupport?.willowNormals[key+'-'+lod];
  if(originalNormals){const words=new Uint32Array(combined.buffer);for(let i=0;i<src.length;i+=8)for(let k=3;k<6;k++)if(Math.abs(combined[i+k])<1e-12)words[i+k]=0;for(let i=0;i<originalNormals.length;i+=2)words[originalNormals[i]]=originalNormals[i+1];}
  const result={v:key==='office-ginkgo-broad-3-wood'?officeGinkgoFork(combined,lod):combined,detailWidth:geometry.detailWidth||0};
  return metricUV?barkDrawMesh(result,lod):result;
 }
 Y.CanopyBranches={configure,appearance,wood,keyForm,metricBark,rootRings,collarCorners,barkDrawMesh,fitRoots,maples:islandMaples,ginkgo,frontageGinkgo,ash:stoneBoatAsh};
}

// 3. NongyuanNorthArrival
{
 const owner=133,way='way/240825552',overlays=[9133,9134],angle=.0467,c=Math.cos(angle),s=Math.sin(angle);
 const centre=Y.CAMPUS.features.find(f=>f.properties.pickId===owner).properties.centre,northRoad=Y.CAMPUS.features.find(f=>f.properties.id===way),road=northRoad.geometry.coordinates.slice(-2);
 const entry=Y.Districts37.nongNorthEntry,court=Y.Districts37.nongForecourt,point=(u,v)=>[centre[0]+c*u+s*v,centre[1]-s*u+c*v];
 const localV=([x,z])=>(x-centre[0])*s+(z-centre[1])*c,localU=([x,z])=>(x-centre[0])*c-(z-centre[1])*s;
 const frac=(entry.x-localU(road[0]))/(localU(road[1])-localU(road[0])),junction=road[0].map((a,i)=>a+frac*(road[1][i]-a)),stop=point(entry.x,entry.front-.55),gap=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
 const pavingKey='site-walk-nongyuan133-north-forecourt',apron=court.front-3.65,west=court.left,east=entry.x+9,edgeBlend=1.75;
 const roadSlope=(localV(road[1])-localV(road[0]))/(localU(road[1])-localU(road[0]));
 const roadEdge=u=>localV(junction)+(u-entry.x)*roadSlope+northRoad.properties.width/2*Math.hypot(1,roadSlope);
 function pavedHeight(u,v,t){
  const edge=roadEdge(u),[x,z]=point(u,v),[rx,rz]=point(u,edge),gr=(x,z)=>t?.ground(x,z)||0,base=t?.objectHeight(owner,...centre)||0;
  const f=Math.min(1,Math.max(0,(v-edge)/(apron-edge))),grade=gr(rx,rz)+.12+(base+court.base-(gr(rx,rz)+.12))*f;
  const across=Math.max(0,Math.min(1,(u-west)/edgeBlend,(east-u)/edgeBlend)),margin=gr(x,z)+.025+(1-f)*.095;
  return margin+across*(grade-margin);
 }
 function paving(t){
  const g=new G.Geometry(),columns=Math.ceil(east-west),rows=15;
  const vertex=(i,j)=>{const u=west+(east-west)*i/columns,edge=roadEdge(u),v=edge+(apron-edge)*j/rows,[x,z]=point(u,v);return [x,pavedHeight(u,v,t),z];};
  for(let i=0;i<columns;i++)for(let j=0;j<rows;j++)g.quad(vertex(i,j),vertex(i,j+1),vertex(i+1,j+1),vertex(i+1,j));
  return {v:Float32Array.from(g.v)};
 }
 function collectPaving(key,geometry,rows,Y,courtFloor){
  if(key!==pavingKey)return;const v=geometry().v;
  for(let i=0;i<rows.length;i+=28){const m=rows.subarray(i,i+16);for(let j=0;j<v.length;j+=24)courtFloor(owner,[0,8,16].map(k=>Y.M.apply(m,[v[j+k],v[j+k+1],v[j+k+2],1]).slice(0,3)));}
 }
 const routeEdge=graph=>graph.edges.find(e=>e.source===way&&e.points.length===2&&road.every(p=>e.points.some(q=>gap(p,q)<.01)));
 function plan(campus,origin){
  const graph=campus.network,edge=routeEdge(graph);let best=null;
  if(edge){
   const flags=campus.walkAccess?.find(code=>(code>>>2)===edge.id)||0;
   for(const [i,a] of road.entries()){
    const id=gap(graph.nodes[edge.a].p,a)<.01?edge.a:edge.b;if(flags&(id===edge.a?1:2))continue;
    const route=Y.WalkNetwork.plan(campus,origin,a);if(!route||route.mapOnly||route.nodeIds.at(-1)!==id)continue;
    const length=route.length+gap(a,junction)+gap(junction,stop);
    if(!best||length<best.length)best={...route,length,points:[...route.points,junction.slice(),stop.slice()],arrivalOverlay:overlays[i],arrivalKind:'porch',arrivalRoad:edge.name,nongyuanApproachStart:route.length};
   }
  }
  return best||Y.WalkNetwork.plan(campus,origin,road[0]);
 }
 const floor=(x,z,t)=>t?.courtFloor?.(owner,x,z,t.objectHeight(owner,...centre)+court.top+.15)??null;
 function surfaces(i,t){
  const g=new G.Geometry(),datum=t?.objectHeight(owner,...centre)||0,gr=(x,z)=>t?.ground(x,z)||0;
  function strip(a,b,width,elevation,spacing){
   const len=gap(a,b),nx=-(b[1]-a[1])/len*width/2,nz=(b[0]-a[0])/len*width/2,n=Math.ceil(len/spacing);
   const section=f=>{const x=a[0]+(b[0]-a[0])*f,z=a[1]+(b[1]-a[1])*f;return [-1,1].map(side=>{const px=x+side*nx,pz=z+side*nz;return [px,elevation(px,pz,f),pz];});};
   let prev=section(0);for(let k=1;k<=n;k++){const next=section(k/n);g.quad(prev[0],prev[1],next[1],next[0]);prev=next;}
  }
  const apronFront=court.front-3.65,first=court.front-1.65,start=localV(junction),edge=roadEdge(entry.x);
  strip(road[i],junction,1.8,(x,z)=>gr(x,z)+.32,.65);
  strip(junction,point(entry.x,edge),.60,(x,z)=>gr(x,z)+.146+.174*Math.max(0,(edge-localV([x,z]))/(edge-start)),.30);
  strip(point(entry.x,edge),point(entry.x,apronFront),.60,(x,z)=>pavedHeight(localU([x,z]),localV([x,z]),t)+.026,.30);
  const stone=(v0,v1,h)=>strip(point(entry.x,v0),point(entry.x,v1),.60,()=>datum+h+.026,20);
  stone(apronFront,first,court.base);for(let j=0;j<5;j++)stone(first+j*.33,first+(j+1)*.33,court.base+(j+1)*(court.top-court.base)/5);stone(court.front,entry.front-.55,court.top);
  return g;
 }
 const guide=(key,t)=>{const i=key==='route-'+overlays[0]?0:key==='route-'+overlays[1]?1:-1;return i<0?null:{v:Float32Array.from(surfaces(i,t).v),detailWidth:0};};
 function emit(e,graph){if(!routeEdge(graph))return;e.add(pavingKey,paving(null),M.identity(),'#92918c',[15,owner,0,0]);for(let i=0;i<road.length;i++)e.add('route-'+overlays[i],surfaces(i,null),M.identity(),'#3a9a7d',[17,950000+overlays[i],0,0]);}
 Y.NongyuanNorthArrival={plan,floor,guide,emit,pavingKey,paving,collectPaving};
}

// 4. CampusArrivals
{
 const sites=new Map([
  [9,{anchor:[81.9713,598.8548],road:1153752222,spur:1153752223,along:19,kind:'porch',spurEnd:[82.748,623.7365],pitch:.34}],
  [10,{anchor:[81.9713,598.8548],road:1153752222,spur:1153752222,along:19,kind:'porch',spurEnd:[81.202,574.209],pitch:.34}],
  [15,{anchor:[234.314,313.173],road:993418137,spur:993418138,kind:'porch',camera:[226.72091,313.49695],look:[236.403,310.456],pitch:.12,portrait:{camera:[220.52654,313.76123],look:[236.403,310.456],pitch:.08}}],
  [26,{anchor:[408.128,358.752],road:33457361,spur:1160812178,spurEnd:[405.711,316.382],along:39,kind:'porch',camera:[406.135,323.809],look:[404.420,316.977],pitch:.18,portrait:{camera:[406.9195,337.567],look:[404.420,316.977],pitch:.015}}],
  [106,{anchor:[-355.852,-238.569],road:1009051991,kind:'porch',roadName:'博物馆南侧步道',camera:[-355.714,-231.61],look:[-357.55,-244.33],pitch:.10,portrait:{camera:[-355.696,-230.70],look:[-357.55,-244.33],pitch:.095}}],
  [125,{anchor:[-303.081,312.185],road:240825492,kind:'porch',path:start=>{const portico=Y.ShaoyuanEastPortico;return portico?.forecourtHeight&&[start,...[[-22.3,15.15],[-22.3,4.2],[-20,3.5],[-17.75,3.5]].map(portico.world)];}}],
  [154,{anchor:[-103.228,-19.098],road:272355335,kind:'garden'}],
  [165,{anchor:[-201.006,127.246],road:272360501,spur:1192032411,along:0,kind:'gate',camera:[-199.22,130.05],look:[-201.890704,127.258409],pitch:.25}],
  [166,{anchor:[-199.512,179.687],road:272360501,spur:1192032412,along:1.35,kind:'gate',camera:[-198.05,180.76],look:[-202.9625,180.7607],pitch:.17}],
  [167,{anchor:[-197.958,233.916],road:272360501,spur:1192032413,along:.85,kind:'gate',camera:[-196.38,232.48],look:[-200.442,232.422],pitch:.23,portrait:{camera:[-196.4,223],look:[-200.442,232.3],pitch:.105}}],
  [168,{anchor:[-129.669,231.94],road:272360502,spur:1192032414,along:3.10,kind:'gate',camera:[-131.12,231.94],look:[-124.941,231.910],pitch:.17,portrait:{camera:[-130.00,226.1],look:[-124.941,231.910],pitch:.13}}],
  [169,{anchor:[-130.958,178.899],road:272360502,spur:1192032415,along:3.4,kind:'gate',look:[-125.837,178.899],pitch:.23}],
  [170,{anchor:[-132.265,124.892],road:272360502,spur:1192032416,along:3.6,kind:'gate',camera:[-132.428,126.502],look:[-126.7305,126.4015],pitch:.16}],
  [188,{anchor:[144.802,107.359],road:272366717,spur:1159305383,spurEnd:[143.905,83.143],along:22.95,kind:'porch',camera:[144.519,99.715],look:[142.814,87.029],pitch:.24,portrait:{camera:[144.740,105.685],look:[142.814,87.029],pitch:.17}}],
  [294,{anchor:[137.184,-357.253],road:1151417005,spur:1075644752,spurEnd:[170.261,-361.117],along:28.7,kind:'road',roadName:'哲学门西侧院道',camera:[155.0624,-359.3415],look:[170.8627,-354.3575],pitch:.13,portrait:{camera:[149.1029,-358.6454],look:[170.8627,-354.3575],pitch:.11}}],
  [296,{anchor:[119.172,-459.017],road:1151417002,spur:1151417003,spurEnd:[155.332,-464.058],along:34.68,kind:'porch',look:[152.649,-459.707],pitch:.16}],
  [270,{anchor:[153.283,-663.198],road:1165052003,kind:'road',look:[135,-677],pitch:.15}],
  [283,{anchor:[71.645,-640.525],road:1101010418,kind:'road',look:[64,-653],pitch:.14}],
  [393,{anchor:[-166.537,-488.807],road:1101010417,kind:'road',look:[-185.089,-503.535],pitch:.035}],
  [394,{anchor:[-113.92,-596.055],road:1075644743,kind:'road',look:[-103,-609],pitch:.10}],
  [404,{anchor:[-195.199,-457.018],road:1101010417,kind:'road',look:[-209,-471],pitch:.12}]
 ]);
 const cached=new WeakMap(),humanitiesById=new Map(Array.from(Y.WalkNetwork?.humanitiesDoors?.values()||[],s=>[s.id,s]));
 function station(graph,id){
  const site=sites.get(id);if(!site||!graph)return null;
  let group=cached.get(graph);if(!group){group=new Map();cached.set(graph,group);}
  if(group.has(id))return group.get(id);
  const n=Y.Network.nearest(graph,site.anchor);if(!n||Math.hypot(n.p[0]-site.anchor[0],n.p[1]-site.anchor[1])>.2)return null;
  const linkFor=(source,tip)=>n.links.find(link=>{if(graph.edges[link.edge].source!=='way/'+source)return false;const p=graph.nodes[link.to].p;return !tip||Math.hypot(p[0]-tip[0],p[1]-tip[1])<.2;});
  const road=linkFor(site.road),spur=site.spur&&linkFor(site.spur,site.spurEnd);if(!road||(site.spur&&!spur))return null;
  const edge=graph.edges[road.edge],name=site.roadName||(edge.name&&edge.name!=='校园道路'?edge.name:'校内步道');
  let end=n.p;if(site.along){const toward=graph.nodes[spur.to].p,dx=toward[0]-n.p[0],dz=toward[1]-n.p[1],len=Math.hypot(dx,dz);if(len<=site.along)return null;end=[n.p[0]+dx*site.along/len,n.p[1]+dz*site.along/len];}
  let approachPath=null,along=site.along||0;
  if(site.path||site.kind==='garden'){approachPath=site.path?site.path(n.p):Y.LinhuCourt?.visitorPath(n.p);if(!approachPath)return null;end=approachPath.at(-1);along=approachPath.slice(1).reduce((d,p,i)=>d+Math.hypot(p[0]-approachPath[i][0],p[1]-approachPath[i][1]),0);}
  const overlay=along&&graph.edges.length<=9000+id?9000+id:null,result={site,node:n,spur,end,name,overlay,approachPath,along};
  group.set(id,result);return result;
 }
 function plan(campus,start,id){
  const hall=humanitiesById.get(id);
  if(hall&&campus?.network&&(campus.walkAccess||!sites.has(id))){const route=Y.WalkNetwork.plan(campus,start,hall.point(0,hall.stop));if(route){route.arrivalKind='porch';route.arrivalRoad='人文学苑院道';}return route;}
  const a=station(campus?.network,id);if(!a)return null;
  if(campus.walkAccess&&a.spur&&Y.WalkNetwork.jingyuanCourts?.has('way/'+a.site.spur)){
   const graph=Y.WalkNetwork.walkingGraph(campus.network),node=a.spur.to,stop=graph.nodes[node].p,wall=campus.network.nodes[node].p;
   const route=Math.hypot(stop[0]-wall[0],stop[1]-wall[1])>.001&&Y.WalkNetwork.plan(campus,start,stop);
   if(route&&!route.mapOnly&&route.nodeIds.at(-1)===node){route.arrivalKind='courtyard';route.arrivalRoad=a.name;return route;}
  }
  const door=Y.WalkNetwork.academicDoors?.get(id);
  if(door&&campus.walkAccess){const route=Y.WalkNetwork.plan(campus,start,door.door),end=route?.points.at(-1);if(end&&!route.mapOnly&&Math.abs(Math.hypot(end[0]-door.door[0],end[1]-door.door[1])-door.stop)<.001){route.arrivalKind=a.site.kind;route.arrivalRoad=a.name;return route;}}
  const route=Y.WalkNetwork.plan(campus,start,a.node.p);if(!route||route.mapOnly)return route;
  if(!route.length&&Math.hypot(start[0]-a.node.p[0],start[1]-a.node.p[1])>.02)return route;
  if(route.nodeIds[route.nodeIds.length-1]!==a.node.id)return route;
  if(a.along){if(a.approachPath)route.points.push(...a.approachPath.slice(1).map(p=>p.slice()));else route.points.push(a.end.slice());route.length+=a.along;if(a.overlay!=null)route.arrivalOverlay=a.overlay;}
  route.arrivalKind=a.site.kind;route.arrivalRoad=a.name;return route;
 }
 function approach(campus,id,aspect=Infinity){
  const a=station(campus?.network,id);if(!a)return null;
  if(a.site.kind==='garden')return Y.LinhuCourt.approach();
  if(id===125){const portico=Y.ShaoyuanEastPortico,{p,q,pitch}=aspect<.8?{p:portico.world([-2,21.4]),q:portico.world([3.25,3.62]),pitch:.18}:portico.approach;return {p:p.slice(),yaw:Math.atan2(q[0]-p[0],p[1]-q[1]),pitch};}
  const view=aspect<.8&&a.site.portrait||a.site,p=(view.camera||(a.site.kind==='porch'?a.end:a.node.p)).slice(),q=view.look||a.site.spurEnd;
  return {p,yaw:Math.atan2(q[0]-p[0],p[1]-q[1]),pitch:view.pitch};
 }
 function courtyardRibbon(start,end){
  const [dx,dz]=[end[0]-start[0],end[1]-start[1]],length=Math.hypot(dx,dz),at=d=>[start[0]+d*dx/length,start[1]+d*dz/length],mesh=G.ribbon([start,at(.91),at(2.41),end],1.8,.145);
  for(let i=0;i<mesh.v.length;i+=8)if(((mesh.v[i]-start[0])*dx+(mesh.v[i+2]-start[1])*dz)/length<.911)mesh.v[i+1]=.32;
  return mesh;
 }
 function pavingHeight(vertices,x,z){
  for(let i=0;i<vertices.length;i+=24){
   const ax=vertices[i],ay=vertices[i+1],az=vertices[i+2],bx=vertices[i+8]-ax,bz=vertices[i+10]-az,cx=vertices[i+16]-ax,cz=vertices[i+18]-az,det=bx*cz-bz*cx;
   if(Math.abs(det)<1e-9)continue;const u=((x-ax)*cz-(z-az)*cx)/det,v=(bx*(z-az)-bz*(x-ax))/det;
   if(u>=-1e-7&&v>=-1e-7&&u+v<=1.0000001)return ay+u*(vertices[i+9]-ay)+v*(vertices[i+17]-ay);
  }
  return null;
 }
 function shaoyuanRibbon(path,paving){
  const portico=Y.ShaoyuanEastPortico,samples=[path[0]];
  for(let j=1;j<path.length;j++){const a=path[j-1],b=path[j],count=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/.45);for(let k=1;k<=count;k++)samples.push([a[0]+(b[0]-a[0])*k/count,a[1]+(b[1]-a[1])*k/count]);}
  const mesh=G.ribbon(samples,.64,0),start=path[0],dx=path[1][0]-start[0],dz=path[1][1]-start[1],first=Math.hypot(dx,dz);
  for(let i=0;i<mesh.v.length;i+=8){
   const x=mesh.v[i],z=mesh.v[i+2],p=portico.local([x,z]),along=((x-start[0])*dx+(z-start[1])*dz)/first,join=Math.min(1,Math.max(0,(2.41-along)/1.5));
   const floor=paving?pavingHeight(paving.v,x,z):portico.forecourtHeight(...p);mesh.v[i+1]=(floor??.12)+.025+.175*join;
  }
  return mesh;
 }
 const classroomRoads=[[48,'south-door',1151227555,[29.9804,73.7700]],[91,'southwest-door',1159607772,[300.3154,491.6996]],[91,'southeast-door',1159607776,[348.3258,489.0996]],[90,'east-door',595592769,[361.4700,436.9392]],[183,'west-door',1159305373,[216.8437,184.4086]],[178,'west-door',272366719,[109.0387,124.3828]],[185,'wide-door',1169804430,[149.7439,197.8628]]];
 const classroomCache=new WeakMap();
 function classroomStations(graph){
  if(classroomCache.has(graph))return classroomCache.get(graph);
  const stations=[];
  for(const [index,[id,door,way,p]] of classroomRoads.entries()){
   for(const edge of graph.edges){
    if(edge.source!=='way/'+way||edge.points.length!==2)continue;
    const [a,b]=edge.points,dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);if(length<.02||Math.abs(length-edge.length)>.005)continue;
    const t=((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(length*length);if(t<=0||t>=1)continue;
    const end=[a[0]+dx*t,a[1]+dz*t];if(Math.hypot(end[0]-p[0],end[1]-p[1])>.005)continue;
    const halves=[{node:edge.a,p:a,d:t*length,block:1},{node:edge.b,p:b,d:(1-t)*length,block:2}];
    for(const [side,h] of halves.entries())h.overlay=9700+2*index+side;
    if(graph.edges.length>9700)continue;stations.push({id,door,end,edge:edge.id,halves});break;
   }
  }
  classroomCache.set(graph,stations);return stations;
 }
 function planClassroom(campus,start,target,id,door){
  const base=Y.WalkNetwork.plan(campus,start,target);if(!base||base.mapOnly||!campus.walkAccess||Math.hypot(start[0]-target[0],start[1]-target[1])<.001)return base;
  const graph=Y.WalkNetwork.walkingGraph(campus.network),stop=classroomStations(graph).find(s=>s.id===id&&(!door||s.door===door));
  if(!stop||Math.hypot(stop.end[0]-target[0],stop.end[1]-target[1])>1)return base;
  const mask=campus.walkAccess.find(code=>(code>>>2)===stop.edge)||0;let best;
  for(const h of stop.halves){
   if(mask&h.block)continue;const r=base.nodeIds.at(-1)===h.node?base:Y.WalkNetwork.plan(campus,start,h.p);if(!r||r.mapOnly||r.nodeIds.at(-1)!==h.node)continue;
   const previous=r.nodeIds.at(-2);if(previous!==undefined&&graph.nodes[h.node].links.some(l=>l.to===previous&&l.edge===stop.edge))continue;
   if(!best||r.length+h.d<best.length)best={r,h,length:r.length+h.d};
  }
  if(!best)return base;
  const ids=best.r.nodeIds,points=[graph.nodes[ids[0]].p.slice()];let length=0;
  const append=p=>{const last=points.at(-1),d=Math.hypot(p[0]-last[0],p[1]-last[1]);if(d>1e-7){points.push(p.slice());length+=d;}};
  for(const [i,edgeId] of Y.Network.pathEdges(graph,ids).entries()){const edge=graph.edges[edgeId],line=edge.a===ids[i]?edge.points:edge.points.slice().reverse();for(let j=1;j<line.length;j++)append(line[j]);}
  append(stop.end);return {...best.r,points,length,arrivalOverlay:best.h.overlay};
 }
 function emit(engine,graph,shaoyuanPaving){
  if(!graph)return;
  Y.NongyuanNorthArrival?.emit(engine,graph);
  for(const stop of classroomStations(graph))for(const h of stop.halves)engine.add('route-'+h.overlay,Y.Landscape42.warp(G.ribbon([h.p,stop.end],1.8,.32)),M.identity(),'#3a9a7d',[17,950000+h.overlay,0,0]);
  for(const [id,site] of sites){
   if(!site.along&&!site.path&&site.kind!=='garden')continue;const a=station(graph,id);if(a?.overlay==null)continue;
   const surface=id===125?shaoyuanRibbon(a.approachPath,shaoyuanPaving):site.kind==='garden'?G.ribbon(a.approachPath,.64,0):id===168||id===294?courtyardRibbon(a.node.p,a.end):id===188&&Y.OldBiologyEntry?Y.OldBiologyEntry.routeRibbon(a.node.p,a.end):G.ribbon([a.node.p,a.end],1.8,.32);
   engine.add('route-'+a.overlay,site.kind==='garden'?surface:Y.Landscape42.warp(surface),M.identity(),'#3a9a7d',[17,950000+a.overlay,0,0]);
  }
 }
 Y.CampusArrivals={has:id=>sites.has(id)||humanitiesById.has(id),kind:id=>sites.get(id)?.kind||(humanitiesById.has(id)?'porch':undefined),plan,planClassroom,approach,emit};
}

// 5. DiningFocus
{
 Y.groupBuildingDetails=function(buildings){
  const revisions=buildings.filter(part=>typeof part.fit==='function');
  function fit(key,rows,bounds,geometry){
   let result=null;
   for(const part of revisions){if(!part.handles(key))continue;const next=part.fit(key,result?.data||rows,result?.spatial||bounds,result?.geometry||geometry);if(next)result=next;}
   return result;
  }
  return {emit(engine){for(const building of buildings)building.emit?.(engine);},handles(key){return revisions.some(part=>part.handles(key));},fit};
 };
 Y.DiningFocus=Y.groupBuildingDetails([Y.NongyuanFocus,Y.JiayuanFocus,Y.YannanFocus,Y.XueyiFocus,Y.XuewuFocus,Y.JiayuanPlazaFocus,Y.XuewuEastCourt]);
}
})(YY);
