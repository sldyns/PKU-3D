'use strict';
const {bounds,overlaps,partition,clip,emit,pavingFaces,corridor}=require('./red-lake-guides.cjs').surfaceGeometry;
const {onFinishedPaving,clipPoly,eachTri,ribbonGuide}=require('./teaching-health-guides.cjs');
const near=(a,b,e=.002)=>Math.abs(a-b)<e;
const scienceOneWestWalk=(()=>{
 const prefix='s15-west-';
 return {
  part(key,owner){if(owner!==15||!key.startsWith(prefix))return null;const n=key.slice(prefix.length);return /^(?:step-[0-4]|landing|recess-floor)$/.test(n)?'solid':/^(?:pier-|stone-jamb-|side-glass-|side-frame-|central-jamb-|door-upright-|reveal-)/.test(n)||n==='central-glass'?'wall':null;},
  record(parts,key,m){if(['s15-west-step-4','s15-west-step-2','s15-west-landing','s15-west-recess-floor','s15-west-central-glass'].includes(key))parts[key.slice(prefix.length)]=Array.from(m);},
  area(parts){const bot=parts['step-4']||parts['step-2'],l=parts.landing,r=parts['recess-floor'],g=parts['central-glass'];if(!bot||!l||!r||!g)return null;const e=(w,d,s)=>[d[12]+d[8]/2+s*w[0]/2,d[14]+d[10]/2+s*w[2]/2],ring=[e(bot,bot,-1),e(bot,bot,1),e(l,l,1),e(r,l,1),e(r,g,1),e(r,g,-1),e(r,l,-1),e(l,l,-1)];return {pickId:15,ring:[...ring,ring[0]]};},
  guides(Y,graph,walkways){
   const result={};
   for(const edge of graph.edges){
    const south=Y.ScienceOneForecourt?.guide(edge),strip=Y.ScienceOneWestFront?.guide(edge,south)||south;if(!strip)continue;
    for(let i=1;i<strip.v.length;i+=8)strip.v[i]=.32;const v=Y.CampusTerrain.warp('route-'+edge.id,strip).v,xyz=[];for(let i=0;i<v.length;i+=8)xyz.push([v[i],v[i+1],v[i+2]]);
    const faces=pavingFaces(walkways,bounds(xyz)),lift=f=>f.tri.reduce((h,[x,y,z])=>h+y-Y.CampusTerrain.height(x,z),0);result[edge.id]=onFinishedPaving(xyz,faces.sort((a,b)=>lift(b)-lift(a)));
   }
   return result;
  }
 };
})();
function scienceTwoEastWalk(Y){
 const floorKey='science2-east-passage-floor',barriers=new Set(['science2-east-passage-walls','science2-east-passage-soffit','science2-east-passage-piers']),seen=new Set(),passage=Y.ScienceTwoEastPassage;
 const fixtures=new Set(['v19-ground-plinth','v19-facade-frame','v19-window-sill','v19-ac-body','v19-ac-grille','v19-ac-slat','v19-rainpipe']),elevationPrefix='science2-east-elevation-',facadeParts=new Set(['base','head','shop','bronze','wall','unit','fan','bracket']);
 let plinth,shopFront,shopReturn;
 function eastFacade(key,geometry,rows,wall){
  const isBase=key===elevationPrefix+'base',v=geometry().v;
  for(let i=0;i<rows.length;i+=28){
   if(rows[i+21]!==26)throw Error('Unexpected Science Two exterior owner');const m=rows.subarray(i,i+16),datum=Y.CampusTerrain.objectHeight(26,m[12],m[14]);
   for(let j=0;j<v.length;j+=24){const tri=[0,8,16].map(k=>Y.M.apply(m,[v[j+k],v[j+k+1],v[j+k+2],1]).slice(0,3)),low=Math.min(...tri.map(p=>p[1]))-datum;if(low>4.5)continue;wall(26,tri);if(!isBase||low>.25)continue;const loc=tri.map(([x,,z])=>passage.local(x,z)),u=loc.map(p=>p[0]),vv=loc.map(p=>p[1]),du=Math.max(...u)-Math.min(...u),dv=Math.max(...vv)-Math.min(...vv);if(du<.002&&dv>20)shopFront={u:u[0],south:Math.max(...vv)};if(dv<.002&&du>.10)shopReturn=vv[0];}
  }
 }
 function westFront(key,geometry,rows,wall){
  const terrain=Y.CampusTerrain;
  for(let i=0;i<rows.length;i+=28){
   if(rows[i+21]!==26)continue;const m=rows.subarray(i,i+16),datum=terrain.objectHeight(26,m[12],m[14]);if(m[13]-.5*m[5]>datum+4.5)continue;
   const [u,v]=passage.local(m[12],m[14]),at=passage.local(m[12]+m[0],m[14]+m[2]),bt=passage.local(m[12]+m[8],m[14]+m[10]),du=(Math.abs(at[0]-u)+Math.abs(bt[0]-u))/2,dv=(Math.abs(at[1]-v)+Math.abs(bt[1]-v))/2;
   if(u+du<passage.depth-.01||u-du>45.87||v+dv<-.96||v-dv>0)continue;
   if(key==='v19-ground-plinth'){if(Math.abs(u-du-passage.depth)<.01&&u+du>44&&u+du<45)plinth={b:u+du,v:v+dv};continue;}
   const verts=geometry().v;for(let j=0;j<verts.length;j+=24)wall(26,[0,8,16].map(k=>Y.M.apply(m,[verts[j+k],verts[j+k+1],verts[j+k+2],1]).slice(0,3)));
  }
 }
 function eastOutline(ring){
  if(!shopFront&&shopReturn==null)return ring;if(!shopFront||shopReturn==null)throw Error('Missing Science Two shop base or north return');
  const i=ring.findIndex(p=>p[0]===420.025&&p[1]===300.637);if(i<1||ring[i+1]?.[0]!==412.441)throw Error('Review Science Two east courtyard boundary');
  const [top,bottom]=[ring[i-1],ring[i]].map(p=>passage.local(...p)),along=(shopReturn-top[1])/(bottom[1]-top[1]),corner=passage.point(top[0]+along*(bottom[0]-top[0]),shopReturn),mouth=passage.local(...ring[i+2]);
  return [...ring.slice(0,i),corner,passage.point(shopFront.u,shopReturn),passage.point(shopFront.u,shopFront.south),passage.point(mouth[0],shopFront.south),...ring.slice(i+2)];
 }
 function envelope(owner){
  const geom=Y.CAMPUS.features.find(f=>f.properties.pickId===owner).geometry,[outer,...holes]=geom.coordinates[0],index=outer.findIndex(p=>p[0]===395.206&&p[1]===308.409);
  if(index<0||outer[index+3]?.[0]!==366.844)throw Error('Review Science Two west courtyard boundary');
  const wingCorner=passage.point(passage.depth,passage.local(...outer[index])[1]),corrected=[...outer.slice(0,index),wingCorner,passage.point(passage.depth,plinth.v),passage.point(plinth.b,plinth.v),...outer.slice(index+3)];
  return {...geom,coordinates:[[eastOutline(corrected),...holes],...geom.coordinates.slice(1)]};
 }
 return {
  collect(key,geometry,rows,court,wall){
   const rack=key==='science2-parking-wheel-rack',rail=key==='science2-parking-end-rail',bike=key==='science2-parked-bike-frame';
   if(rack||rail||bike){for(let i=0;i<rows.length;i+=28){const m=rows.subarray(i,i+16),panel=(ax,az,bx,bz,lo,hi)=>{const [a,b,c,d]=[[ax,lo,az],[bx,lo,bz],[bx,hi,bz],[ax,hi,az]].map(p=>Y.M.apply(m,[...p,1]).slice(0,3));wall(26,[a,b,c]);wall(26,[a,c,d]);};if(rack)for(const x of [-.99,-.33,.33,.99])panel(x,-.16,x,.16,.17,.33);if(rail)panel(-.94,0,.94,0,.07,.64);if(bike)panel(-.84,0,.84,0,.24,.74);}return true;}
   if(key==='science2-east-shop-planter'||key.startsWith(elevationPrefix)&&facadeParts.has(key.slice(elevationPrefix.length))){eastFacade(key,geometry,rows,wall);return true;}
   if(fixtures.has(key)){westFront(key,geometry,rows,wall);return false;}
   const isFloor=key===floorKey;if(!isFloor&&!barriers.has(key))return false;const v=geometry().v;
   for(let i=0;i<rows.length;i+=28){if(rows[i+21]!==26)throw Error('Unexpected owner of Science Two passage '+key);const m=rows.subarray(i,i+16);for(let j=0;j<v.length;j+=24){if(isFloor&&v[j+4]<=0)continue;const tri=[0,8,16].map(k=>Y.M.apply(m,[v[j+k],v[j+k+1],v[j+k+2],1]).slice(0,3));if(isFloor){court(25,tri);court(26,tri);}else wall(26,tri);seen.add(key);}}
   return true;
  },
  areas(){if(!seen.size)return [];if(!seen.has(floorKey)||!Array.from(barriers).every(k=>seen.has(k)))throw Error('Incomplete Science Two passage walk mesh');if(!plinth)throw Error('Missing Science Two native west plinth');const ring=Y.ScienceTwoEastPassage.floorRing;return [25,26].map(pickId=>({pickId,ring:[...ring,ring[0]],collisionGeometry:envelope(pickId)}));},
  guides(graph,walkways,gradedRoute){const edge=graph.edges.find(e=>e.source==='way/1182823482'&&e.points.some(p=>Math.hypot(p[0]-412.714,p[1]-306.477)<.001));if(!edge||!seen.has(floorKey))return {};const raw=gradedRoute(edge.id),xyz=[];for(let i=0;i<raw.length;i+=8)xyz.push([raw[i],raw[i+1],raw[i+2]]);return {[edge.id]:onFinishedPaving(xyz,pavingFaces({points:walkways.points,paving:walkways.courts.get(25)},bounds(xyz)))};}
 };
}
function scienceTwoPorchGuide(graph,walkways,gradedRoute,porch){
 const edge=graph.edges.find(e=>e.source==='way/1160812178'&&e.points.length===2&&e.points.some(p=>Math.hypot(p[0]-405.711,p[1]-316.382)<.025)&&e.points.some(p=>Math.hypot(p[0]-408.128,p[1]-358.752)<.025));if(!edge)return {};
 const ids=walkways.courts.get(26);if(!ids?.length)throw Error('Missing Science Two porch support');
 const cross=(a,b,p)=>(b[0]-a[0])*(p[2]-a[2])-(b[2]-a[2])*(p[0]-a[0]),points=walkways.points,floors=[];
 for(let i=0;i<ids.length;i+=3){const tri=ids.slice(i,i+3).map(j=>points.slice(3*j,3*j+3));if(Math.abs(cross(...tri))>1e-9)floors.push(tri);}
 const fan=(out,poly)=>{for(let i=2;i<poly.length;i++){const [a,b,c]=[poly[0],poly[i-1],poly[i]],area=cross(a,b,c);if(Math.abs(area)<1e-9)continue;for(const v of area<0?[a,b,c]:[a,c,b])out.push(...v);}};
 const extent=porch.cut.cutPolygons[0],end=extent[2],start=extent[3],outside=p=>(end[0]-start[0])*(p[2]-start[1])-(end[1]-start[1])*(p[0]-start[0]),raw=gradedRoute(edge.id),out=[];
 for(let i=0;i<raw.length;i+=24){
  const original=[0,8,16].map(k=>[raw[i+k],raw[i+k+1]-.20,raw[i+k+2]]);fan(out,clip(original,outside));
  const nearP=clip(original,p=>-outside(p));if(nearP.length<3)continue;const sign=Math.sign(cross(...original));
  for(const floor of floors){let poly=floor;for(let j=0;j<nearP.length&&poly.length;j++){const a=nearP[j],b=nearP[(j+1)%nearP.length];poly=clip(poly,p=>sign*cross(a,b,p));}fan(out,poly);}
 }
 return {[edge.id]:out};
}
function huangEastWalk(Y){
 const stone='science183-east-stair-stone',barriers=new Set(['science183-east-stair-side','science183-east-stair-rail','science-teaching-east-door-glass','science-teaching-east-door-frame','science-teaching-east-door-alloy','science-teaching-east-reveals']),seen=new Set();
 return {
  collect(key,geometry,rows,court,wall){const planter=key==='site-verge-science183-east-planter-stone';if(key!==stone&&!barriers.has(key)&&!planter)return false;const v=geometry().v;for(let i=0;i<rows.length;i+=28){if(rows[i+21]!==183)throw Error('Unexpected owner for '+key);eachTri(rows.subarray(i,i+16),v,Y,(tri,n,len)=>{if(key===stone||planter){if(!planter&&n[1]>.99*len)court(183,tri);else if(Math.abs(n[1])<.01*len)wall(183,tri);}else wall(183,tri);});seen.add(key);}return true;},
  areas(){if(!seen.size)return [];for(const k of [stone,...barriers])if(!seen.has(k))throw Error('Missing Huang east entry '+k);return [Y.ScienceTeachingEastSteps.walkArea];},
  guides(graph,walkways){if(!seen.has(stone))return {};const guides={};for(const e of Y.WalkNetwork.walkingGraph(graph).edges)if(e.source==='way/1159305375')guides[e.id]=ribbonGuide(Y,e,1.8,walkways,183,false);return guides;}
 };
}
const teachingOneWalk=(()=>{
 const id=48,angle=Math.atan2(3.831,60.474),c=Math.cos(angle),s=Math.sin(angle),world=(u,v)=>[-1.981+c*u+s*v,42.582-s*u+c*v],prefix='teaching-one-north-',stairs='015-south-front-stairs-box',porch='015-south-three-bay-porch-box',door='015-south-door-box';
 const floorKeys=new Set([prefix+'ramp',prefix+'threshold',stairs]),wallKeys=new Set([prefix+'door-glass',prefix+'reveal',prefix+'rail-post',prefix+'rail']);
 return {
  areas:()=>[[[28.8,-1.71],[38,-1.71],[38,-.16],[31.80,-.16],[31.80,.36],[28.8,.36]],[[23.7,24.145],[36.9,24.145],[36.9,18.96],[31.78,18.96],[31.78,17.88],[28.82,17.88],[28.82,18.96],[23.7,18.96]]].map(pts=>({pickId:id,ring:[...pts,pts[0]].map(([u,v])=>world(u,v))})),
  collect(key,geometry,rows,Y,floor,wall){if(!floorKeys.has(key)&&!wallKeys.has(key)&&key!==porch&&key!==door)return;const v=geometry().v;for(let i=0;i<rows.length;i+=28){if(rows[i+21]!==id)continue;const m=rows.subarray(i,i+16),up=floorKeys.has(key)||((key===porch||key===door)&&Math.abs(m[5]-.6)<.005),barrier=wallKeys.has(key)||(key===porch&&Math.abs(m[5]-3.12)<.005)||(key===door&&rows[i+20]===5&&Math.abs(m[5]-2.73)<.005);if(up||barrier)eachTri(m,v,Y,(tri,n,len)=>{if(up&&n[1]>.90*len)floor(id,tri);if(barrier&&Math.abs(n[1])<.25*len)wall(id,tri);});}}
 };
})();
const teachingTwoWestWalk=(()=>{
 const owner=92,centre=[251.06569778,425.90320950],along=[.04749,.998872],rims={};
 return {
  collect(key,geometry,rows,Y,floor,wall){
   if(key!=='box')return;let v;
   for(let i=0;i<rows.length;i+=28){
    if(rows[i+21]!==owner)continue;const r=rows.subarray(i,i+16),dx=r[12]-centre[0],dz=r[14]-centre[1],across=dx*along[0]+dz*along[1],out=-dx*along[1]+dz*along[0];
    if(Math.abs(across)>5.2||out<-3.92||out>2.12)continue;
    const w=Math.hypot(r[0],r[2]),d=Math.hypot(r[8],r[10]),h=r[5],mat=rows[i+20],tread=mat===10&&Math.abs(w-11.347)<.003&&Math.abs(d-.33)<.002,landing=mat===10&&Math.abs(w-11.347)<.003&&Math.abs(d-4.236)<.003,glazing=mat===28&&near(d,.14)&&near(h,2.39)&&out<-3.58,stile=mat===29&&near(d,.09)&&near(h,3.17)&&out<-3.58;
    if(!tread&&!landing&&!glazing&&!stile)continue;if(tread&&near(h,.136))rims.first=Array.from(r);if(landing)rims.landing=Array.from(r);v??=geometry().v;
    for(let j=0;j<v.length;j+=24){const ny=v[j+4];if(tread||landing){if(ny<.99)continue;}else if(Math.abs(ny)>.01)continue;const tri=[0,8,16].map(k=>Y.M.apply(r,[v[j+k],v[j+k+1],v[j+k+2],1]).slice(0,3));if(tread||landing)floor(owner,tri);else wall(owner,tri);}
   }
  },
  areas(){const {first,landing}=rims;if(!first||!landing)throw Error('Missing second teaching building west steps or landing');const pt=(m,x,z)=>[0,2].map(i=>m[12+i]+x*m[i]+z*m[8+i]),p=[pt(first,-.499,.49),pt(first,.499,.49),pt(landing,.499,-.478),pt(landing,-.499,-.478)];return [{pickId:owner,ring:[...p,p[0]]}];}
 };
})();
function teachingCourtGuides(Y,graph,walkways){
 const court=Y.TeachingCourtyard,route=[],ranges=[],edges=graph.edges.filter(e=>court.bridgeLeg(e)>=0).sort((a,b)=>court.bridgeLeg(a)-court.bridgeLeg(b));
 if(!edges.length)return {};if(edges.length!==5)throw Error('Expected three Teaching Two approach edges and two exterior branches');
 let joint=court.entry;
 for(const edge of edges.slice(0,3)){const line=court.passage(edge);if(Math.hypot(line[0][0]-joint[0],line[0][1]-joint[1])>.01)line.reverse();if(Math.hypot(line[0][0]-joint[0],line[0][1]-joint[1])>.01)throw Error('Disconnected Teaching Two bridge route');if(!route.length)route.push(line[0]);const start=route.length-1;route.push(...line.slice(1));joint=route.at(-1);ranges.push({id:edge.id,start,end:route.length-1});}
 const ribbon=corridor(Y,route,1.8),strips=ranges.map(({id,start,end})=>({id,g:{v:ribbon.v.slice(48*start,48*end)}}));
 for(const edge of edges.slice(3))strips.push({id:edge.id,g:corridor(Y,court.passage(edge),1.8)});
 const xyz=[];for(const {g} of strips)for(let i=0;i<g.v.length;i+=8)xyz.push(g.v.slice(i,i+3));
 const box=bounds(xyz),t=Y.CampusTerrain,tops=walkways.courts.get(court.owner);if(!tops?.length)throw Error('Missing Teaching Two courtyard support');
 const lowerLimit=t.objectHeight(court.owner,...court.entry)+court.rim-.25,faces=pavingFaces({points:walkways.points,paving:tops},box).filter(f=>f.tri.every(p=>p[1]>=lowerLimit)).concat(pavingFaces(walkways,box)),mean=f=>(f.tri[0][1]+f.tri[1][1]+f.tri[2][1])/3;faces.sort((a,b)=>mean(b)-mean(a));
 const guides={};
 for(const {id,g} of strips){
  const ground=t.warp('site-walk-teaching-guide',g).v,out=[];
  for(let i=0;i<ground.length;i+=24){const tri=[0,8,16].map(k=>[ground[i+k],ground[i+k+1],ground[i+k+2]]),ext=bounds(tri);let uncovered=[tri];for(const face of faces){if(!overlaps(ext,face.box))continue;const next=[];for(const poly of uncovered){const {inside,outside}=partition(poly,face.tri);if(inside)emit(out,inside,face.height);next.push(...outside);}uncovered=next;if(!uncovered.length)break;}for(const poly of uncovered)emit(out,poly,p=>p[1]+.10);}
  guides[id]=out;
 }
 return guides;
}
const teachingEntrancesWalk=(()=>{
 const sites=[{id:90,origin:[356.44,437.30],cos:.99725,sin:.07412,strips:[[0,2.95,-1.27,1.27]],ring:[[0,-1.27],[2.95,-1.27],[2.95,1.27],[0,1.27]]},{id:91,origin:[353.728,456.515],cos:.99935,sin:.03604,strips:[[-4.0,-.45,-2.15,0],[-.45,.39,-2.15,-.40],[.39,2.10,-2.15,.45],[0,2.10,.45,4.14]],ring:[[-4,-2.15],[2.10,-2.15],[2.10,4.14],[0,4.14],[0,.45],[.39,.45],[.39,-.40],[-.45,-.40],[-.45,0],[-4,0]]}];
 const world=(s,u,v)=>[s.origin[0]+s.cos*u+s.sin*v,s.origin[1]-s.sin*u+s.cos*v],ground='campus-land-pond-ground-cut-2',keys=new Map([['v30-footprint-base-90',90],['v30-footprint-base-91',91],['v30-teaching90-lower305-entry-box',90],['v30-clipped-90-teaching4-#c3c6bb|10|0',90],['teaching91-corner-threshold-top',91]]);
 return {
  areas:()=>sites.map(s=>({pickId:s.id,ring:[...s.ring,s.ring[0]].map(q=>world(s,...q))})),
  collect(key,geometry,rows,Y,floor,wall,paving){
   if(key.startsWith('teaching91-southwest-')||key.startsWith('teaching91-southeast-')){const part=key.split('-').at(-1),top=part==='step'||part==='landing'||part==='ramp';if(!top&&!['glazing','return','back','jamb','rail'].includes(part))return;const verts=geometry().v;for(let i=0;i<rows.length;i+=28)if(rows[i+21]===91)eachTri(rows.subarray(i,i+28),verts,Y,(tri,n,len)=>{if(top&&n[1]>.95*len)paving(tri);else if(part==='rail'||(part==='ramp'||!top)&&Math.abs(n[1])<.1*len)wall(91,tri);});return;}
   if(key!==ground&&!keys.has(key))return;const v=geometry().v;
   for(const s of sites){
    if(key!==ground&&s.id!==keys.get(key))continue;
    const xs=s.ring.map(q=>world(s,...q)[0]),zs=s.ring.map(q=>world(s,...q)[1]),loX=Math.min(...xs)-.02,hiX=Math.max(...xs)+.02,loZ=Math.min(...zs)-.02,hiZ=Math.max(...zs)+.02,nearGround=Y.CampusTerrain.objectHeight(s.id,...s.origin)+.5,along=p=>(p[0]-s.origin[0])*s.cos-(p[2]-s.origin[1])*s.sin,across=p=>(p[0]-s.origin[0])*s.sin+(p[2]-s.origin[1])*s.cos;
    for(let i=0;i<rows.length;i+=28){
     const row=rows.subarray(i,i+28);if(key!==ground&&row[21]!==s.id)continue;if(key==='v30-teaching90-lower305-entry-box'&&row[20]!==10)continue;
     for(let j=0;j<v.length;j+=24){if(key===ground&&(Math.max(v[j],v[j+8],v[j+16])<loX||Math.min(v[j],v[j+8],v[j+16])>hiX||Math.max(v[j+2],v[j+10],v[j+18])<loZ||Math.min(v[j+2],v[j+10],v[j+18])>hiZ))continue;const tri=[0,8,16].map(k=>Y.M.apply(row,[v[j+k],v[j+k+1],v[j+k+2],1]).slice(0,3));if(tri.every(p=>p[0]<loX)||tri.every(p=>p[0]>hiX)||tri.every(p=>p[2]<loZ)||tri.every(p=>p[2]>hiZ)||tri.some(p=>p[1]>nearGround))continue;const normal=Y.M.cross(Y.M.sub(tri[1],tri[0]),Y.M.sub(tri[2],tri[0]));if(normal[1]<=.80*Math.hypot(...normal))continue;for(const [l,r,n,b] of s.strips){let poly=tri;for(const cut of [p=>along(p)-l,p=>r-along(p),p=>across(p)-n,p=>b-across(p)])poly=clipPoly(poly,cut);for(let t=2;t<poly.length;t++)floor(s.id,[poly[0],poly[t-1],poly[t]]);}}
    }
   }
  }
 };
})();
const teachingWestWalk=(()=>{
 const theta=Math.atan2(3.497,66.282),cx=Math.cos(theta),sx=Math.sin(theta),history={x:114.689+1.65*cx+9.82*sx,z:114.665-1.65*sx+9.82*cx,r:theta-Math.PI/2},science={x:232.781,z:182.885,r:-Math.atan2(8.128,.368)};
 const world=(s,u,v)=>[s.x+u*Math.cos(s.r)+v*Math.sin(s.r),s.z-u*Math.sin(s.r)+v*Math.cos(s.r)],local=(s,x,z)=>{const dx=x-s.x,dz=z-s.z,c=Math.cos(s.r),sn=Math.sin(s.r);return [dx*c-dz*sn,dx*sn+dz*c];};
 const soil='campus-land-pond-ground-cut-2',west='052-west-low-red-canopy-provisional-box',plinth='052-plinth-box',westWall='052-face-3-box',scienceFloor=new Set(['s183-stair','s183-landing']),scienceWall=k=>k==='s183-entry-jamb'||k==='s183-rail-post'||k.startsWith('s183-entry180-glass-side-');
 const entranceOwners=new Map([['way/1159305374',183],['way/1151227555',48],['way/1159305376',185],['way/1159305377',185],['way/1159607772',91],['way/1159607773',91],['way/1159607775',91],['way/1159607776',91]]);
 return {
  areas:()=>[[178,history,[[-2.50,-.14],[2.50,-.14],[2.50,2.1],[-2.50,2.1]]],[183,science,[[-3.90,-.34],[3.90,-.34],[3.90,2.10],[6.28,2.10],[6.28,5.25],[-6.28,5.25],[-6.28,2.10],[-3.90,2.10]]]].map(([id,s,pts])=>{const ring=pts.map(([u,v])=>world(s,u,v));return {pickId:id,ring:[...ring,ring[0]]};}),
  collect(key,geometry,rows,Y,floor,wall){
   if(![soil,west,plinth,westWall].includes(key)&&!scienceFloor.has(key)&&!scienceWall(key))return;const verts=geometry().v;
   for(let i=0;i<rows.length;i+=28){
    const id=key===soil?178:rows[i+21],m=rows.subarray(i,i+16);
    if(key===west&&(id!==178||!near(Math.hypot(m[0],m[2]),.31)||!near(Math.hypot(m[8],m[10]),5.04)))continue;if(key===plinth&&id!==178)continue;
    if(key===westWall){const [along]=local(history,m[12],m[14]),base=Y.CampusTerrain.objectHeight(id,m[12],m[14]);if(id!==178||Math.abs(along)>3.5||m[5]<.38||m[13]-base-m[5]/2>2.6)continue;}
    if(![west,soil,plinth,westWall].includes(key)&&id!==183)continue;
    for(let j=0;j<verts.length;j+=24){
     if(key===soil&&(Math.max(verts[j],verts[j+8],verts[j+16])<114||Math.min(verts[j],verts[j+8],verts[j+16])>117||Math.max(verts[j+2],verts[j+10],verts[j+18])<121||Math.min(verts[j+2],verts[j+10],verts[j+18])>128))continue;
     const tri=[0,8,16].map(k=>Y.M.apply(m,[verts[j+k],verts[j+k+1],verts[j+k+2],1]).slice(0,3)),n=Y.M.cross(Y.M.sub(tri[1],tri[0]),Y.M.sub(tri[2],tri[0])),len=Math.hypot(...n);
     if(key===westWall||scienceWall(key)){if(Math.abs(n[1])<.2*len)wall(id,tri);continue;}if(n[1]<.8*len||!len)continue;
     let poly=tri;if(key===soil||key===plinth){const [back,front]=key===soil?[1.285,2.105]:[-.145,.115];for(const [ax,lim,sgn] of [[0,-2.52,1],[0,2.52,-1],[1,back,1],[1,front,-1]])poly=clipPoly(poly,p=>sgn*(local(history,p[0],p[2])[ax]-lim));}
     for(let k=2;k<poly.length;k++)floor(id,[poly[0],poly[k-1],poly[k]]);
    }
   }
  },
  guides(Y,graph,walkways){
   const result={};
   for(const edge of graph.edges){
    const owner=entranceOwners.get(edge.source);if(!owner)continue;
    const [a,b]=edge.points,dx=b[0]-a[0],dz=b[1]-a[1],cap=.00005/Math.hypot(dx,dz),v=Y.CampusTerrain.warp('route-'+edge.id,Y.Geo.ribbon([[a[0]-dx*cap,a[1]-dz*cap],[b[0]+dx*cap,b[1]+dz*cap]],1.8,owner===91?.22:.32)).v,xyz=[];
    for(let i=0;i<v.length;i+=8)xyz.push([v[i],v[i+1],v[i+2]]);
    const area=bounds(xyz),court=walkways.courts.get(owner),steps=(court?pavingFaces({points:walkways.points,paving:court},area):[]).sort((a,b)=>b.tri[0][1]-a.tri[0][1]),paving=pavingFaces(walkways,area);
    if(owner===91){const lift=f=>f.tri.reduce((s,[x,y,z])=>s+y-Y.CampusTerrain.height(x,z),0);paving.sort((a,b)=>lift(b)-lift(a));for(const f of Y.CAMPUS.features){const q=f.properties;if(q.kind!=='road'||q.supersededBy43||f.geometry.type!=='LineString')continue;const w=q.width||3,[l,n,r,s]=q.bounds;if(!overlaps(area,[l-w/2,n-w/2,r+w/2,s+w/2]))continue;const rv=new Float32Array(Y.Geo.ribbon(f.geometry.coordinates,w,0).v);for(let i=0;i<rv.length;i+=24){const tri=[0,8,16].map(j=>[rv[i+j],0,rv[i+j+2]]),box=bounds(tri);if(overlaps(box,area))paving.push({tri,box,height:p=>p[1]-.10});}}}
    result[edge.id]=onFinishedPaving(xyz,[...steps,...paving]);
   }
   return result;
  }
 };
})();
const libraryTeachingEntranceGuides=(()=>{
 const entrances=new Map([['way/1101490161',1],['way/970687417',92],['way/1160812196',92]]);
 function fn(graph,walkways,gradedRoute){
  const guides={};for(const edge of graph.edges){const owner=entrances.get(edge.source);if(!owner)continue;const strip=gradedRoute(edge.id),xyz=[];for(let i=0;i<strip.length;i+=8)xyz.push([strip[i],strip[i+1],strip[i+2]]);const floors=walkways.courts.get(owner);if(!floors?.length)throw Error('Missing exterior entrance floors for '+owner);const faces=pavingFaces({points:walkways.points,paving:floors},bounds(xyz)).filter(f=>f.tri.every(p=>Math.abs(p[1]-f.tri[0][1])<1e-6));if(faces.length)guides[edge.id]=onFinishedPaving(xyz,faces.sort((a,b)=>b.tri[0][1]-a.tri[0][1]));}return guides;
 }
 fn.ancientBooks=function(Y,graph,walkways){
  const edge=Y.WalkNetwork.walkingGraph(graph).edges.find(e=>e.source==='way/1165051997');if(!edge)return {};
  const [a,b]=edge.points,cap=.00005/Math.hypot(b[0]-a[0],b[1]-a[1]),v=Y.CampusTerrain.warp('route-'+edge.id,Y.Landscape42.warp(Y.Geo.ribbon([a.map((v,k)=>v+(v-b[k])*cap),b.map((v,k)=>v+(v-a[k])*cap)],1.8,.32))).v,xyz=[];
  for(let i=0;i<v.length;i+=8)xyz.push([v[i],v[i+1],v[i+2]]);
  const faces=pavingFaces(walkways,bounds(xyz)).sort((a,b)=>b.tri[0][1]-a.tri[0][1]),road=p=>p[1]-.20;
  return {[edge.id]:onFinishedPaving(xyz,faces,(out,poly,stone)=>{const rise=p=>stone(p)-road(p);if(poly.every(p=>rise(p)<=0))return emit(out,poly,road);if(poly.every(p=>rise(p)>=0))return emit(out,poly,stone);emit(out,clip(poly,rise),stone);emit(out,clip(poly,p=>-rise(p)),road);})};
 };
 return fn;
})();
const geologyTeachingWalk=(()=>{
 const owner=185,entrances=new Map([['056-face-0-056-single-entry-provisional-north-box',4.2],['056-face-2-056-three-part-entry-provisional-south-box',6.5]]);
 return {
  collect(key,geometry,rows,Y,floor){const width=entrances.get(key);if(!width)return;const v=geometry().v;for(let i=0;i<rows.length;i+=28){if(rows[i+21]!==owner)continue;const m=rows.subarray(i,i+16);if(!near(Math.hypot(m[0],m[2]),width)||m[5]>.541)continue;const d=Math.hypot(m[8],m[10]);if(!near(d,.58)&&!near(d,.37))continue;for(let j=0;j<v.length;j+=24)if(v[j+4]>=.99)floor(owner,[0,8,16].map(k=>Y.M.apply(m,[v[j+k],v[j+k+1],v[j+k+2],1]).slice(0,3)));}},
  areas(){const r=Math.atan2(3.453,62.874),c=Math.cos(r),s=Math.sin(r),world=(u,v)=>[116.841+(31.487+u)*c+v*s,166.352-(31.487+u)*s+v*c],n=2.095,b=3.245,nE=.8-1.585,sE=18.06-.8+1.585,ring=[world(-n,nE),world(n,nE),world(n,.8),world(b,17.26),world(b,sE),world(-b,sE),world(-b,17.26),world(-n,.8)];return [{pickId:owner,ring:[...ring,ring[0]]}];}
 };
})();
function humanitiesEntranceWalk(Y){
 const stations=[...Y.WalkNetwork.humanitiesDoors.values()],stationById=new Map(stations.map(s=>[s.id,s])),parts=new Map(),add=(id,kind,keys)=>{for(const k of keys)parts.set(k,{id,kind});};
 for(const [p,id] of [['087',296],['091',308]]){add(id,'floor',[p+'-porch-base-box']);add(id,'gallery',[p+'-base']);add(id,'wall',[p+'-porch-column-cyl12_1',p+'-porch-door-box']);}
 add(308,'wall',['091-stair-cheek']);add(312,'floor',['095-south-steps-box']);add(312,'wall',['095-south-entry-box','095-south-front-posts-cyl12_1','095-base-edge']);add(397,'recess',['120-east-central-recess-box']);
 const rect=(s,half,front,back)=>[[-half,front],[half,front],[half,back],[-half,back]].map(([u,d])=>s.point(u,d));
 return {
  collect(key,geometry,rows,court,wall){
   const part=parts.get(key);if(!part)return;const {id,kind}=part,site=stationById.get(id),v=geometry().v,ring=kind==='gallery'?rect(site,1.80,-1.50,site.back).map(([x,z])=>[x,0,z]):null;
   for(let i=0;i<rows.length;i+=28){
    const m=rows.subarray(i,i+28);if(m[21]!==id)continue;const solid=kind==='wall'||kind==='recess'&&m[5]>.31;if(solid&&key.endsWith('-box')&&(m[5]<.32||m[13]-m[5]/2>2.94))continue;
    eachTri(m,v,Y,(tri,n,len)=>{if(len<1e-8)return;if(solid){if(Math.abs(n[1])<.01*len)wall(id,tri);return;}if(n[1]<.99*len)return;if(!ring){court(id,tri);return;}for(const cutter of [[ring[0],ring[1],ring[2]],[ring[0],ring[2],ring[3]]]){const p=partition(tri,cutter).inside;if(p)for(let k=2;k<p.length;k++)court(id,[p[0],p[k-1],p[k]]);}});
   }
  },
  areas:()=>stations.map(s=>{const r=rect(s,s.half-.004,s.toe-.004,s.back);return {pickId:s.id,ring:[...r,r[0]]};}),
  guides(graph,walkways){const results={};for(const e of Y.WalkNetwork.walkingGraph(graph).edges){const s=Y.WalkNetwork.humanitiesDoors.get(e.source);if(s)results[e.id]=ribbonGuide(Y,e,1.8,walkways,s.id);}return results;},
  fitRows(key,rows){if(key!=='095-south-steps-box')return false;for(let i=0;i<rows.length;i+=28){if(rows[i+21]!==312)continue;const top=rows[i+5]>.50,d=Math.hypot(rows[i+8],rows[i+10]),dx=rows[i+8]/d,dz=rows[i+10]/d,sh=top?.24:.48,ex=top?.48:.004;rows[i+12]+=sh*dx;rows[i+14]+=sh*dz;rows[i+8]+=ex*dx;rows[i+10]+=ex*dz;}return true;},
  fitGeometry(key,geometry,rows){
   if(key!=='095-base-edge'||rows.length!==28||rows[21]!==312)return null;
   const stone=new Y.Geo.Geometry(),site=stationById.get(312),vertex=(u,d,y)=>{const p=site.point(u,d),x=p[0]-rows[12],z=p[1]-rows[14];return [rows[0]*x+rows[2]*z,y,rows[8]*x+rows[10]*z];};
   for(const side of [-1,1]){const a=side*2.375,b=side*2.75,l0=Math.min(a,b),r0=Math.max(a,b),prof=[[.65,.005],[.65,.16],[-.22,.58],[-.80,.58],[-.80,.005]],l=prof.map(([d,y])=>vertex(l0,d,y)),r=prof.map(([d,y])=>vertex(r0,d,y));for(let j=0;j<prof.length;j++){const k=(j+1)%prof.length;stone.quad(l[j],r[j],r[k],l[k]);}for(let j=1;j<prof.length-1;j++){stone.tri(l[0],l[j],l[j+1]);stone.tri(r[0],r[j+1],r[j]);}}
   const orig=geometry(),v=new Float32Array(orig.v.length+stone.v.length);v.set(orig.v);v.set(stone.v,orig.v.length);return {...orig,v};
  }
 };
}
function academicYardWalk(Y){
 const stations=Y.WalkNetwork.academicDoors,spans=new Map(),herenKeys=new Map([[9,'heren-21-long0-porch-box'],[10,'heren-19-long1-porch-box'],[13,'heren-20-long0-porch-box']]);
 const cheeks=new Set(['heren-20-long0-porch-porch-stone-cheeks','heren-21-long0-porch-porch-stone-cheek21','south23-entry-stone-cheek']),westKeys=new Set(['straight-south20-21-paving','straight-south20-21-box','heren-21-end0-end-entry-box','heren-21-end0-openings-box']);
 const door=[57.528,630.859],len=Math.hypot(.700,12.002),ux=.700/len,uz=12.002/len,outerA=[52.535077153807705,620.35],outerB=[53.24715014164307,632.559];
 const edgeSlope=(outerB[0]-outerA[0])/(outerB[1]-outerA[1]),point=(u,d)=>[door[0]+ux*u-uz*d,door[1]+uz*u+ux*d],lip=u=>{const [x,z]=point(u,0);return point(u,(x-outerA[0]-edgeSlope*(z-outerA[1]))/(uz+edgeSlope*ux));};
 const half=2.67/2,ring=[lip(-half),lip(half),point(half,-.22),point(-half,-.22)],face=ring.map(([x,z])=>[x,0,z]),cutters=[[face[0],face[1],face[2]],[face[0],face[2],face[3]]];let galleryFloor=false;
 function westGallery(key,geometry,rows,court,wall){
  const gallery=key.startsWith('straight-'),paving=key.endsWith('-paving'),stairs=key.endsWith('end-entry-box'),v=geometry().v;
  for(let i=0;i<rows.length;i+=28){
   const m=rows.subarray(i,i+28);if(m[21]!==(gallery?13:9)||(!gallery&&Math.hypot(m[12]-door[0],m[14]-door[1])>2.8)||(stairs&&!near(Math.hypot(m[0],m[2]),2.67))||(gallery&&!paving&&!near(m[5],3.14)))continue;
   eachTri(m,v,Y,(tri,n,length)=>{if(!length)return;if(!paving&&!stairs){if(Math.abs(n[1])<.01*length)wall(13,tri);return;}if(n[1]<.99*length)return;if(stairs){court(13,tri);return;}for(const cutter of cutters){const poly=partition(tri,cutter).inside;if(poly)for(let k=2;k<poly.length;k++){court(13,[poly[0],poly[k-1],poly[k]]);galleryFloor=true;}}});
  }
 }
 return {
  collect(key,geometry,rows,court,wall){
   if(westKeys.has(key))return westGallery(key,geometry,rows,court,wall);if(key!=='box'&&![...herenKeys.values()].includes(key)&&!cheeks.has(key))return;const v=geometry().v;
   for(let i=0;i<rows.length;i+=28){
    const id=rows[i+21],station=stations.get(id);if(!station)continue;const m=rows.subarray(i,i+28),[x,z]=station.door;if(Math.abs(m[12]-x)>3.5||Math.abs(m[14]-z)>3.5)continue;
    const w=Math.hypot(m[0],m[2]),d=Math.hypot(m[8],m[10]),h=m[5];let tread=false,barrier=cheeks.has(key);
    if(key===herenKeys.get(id)){tread=near(w,4.3)&&(near(d,.66)||near(d,1.93));barrier=near(w,.59)||near(w,.53);}
    else if(key==='box'&&(id===11||id===12||id===14)){if(id===14){tread=near(w,4.1)&&near(d,.65)||near(w,4.74)&&near(d,.355)||near(w,2.7)&&near(d,.37);barrier=near(w,.37)&&near(d,.62)||near(w,2.7)&&near(h,2.92);}else{tread=near(w,4.12)&&near(d,.64)&&near(h,.16);barrier=near(w,.38)&&near(d,.73)||near(w,2.9)&&near(h,2.8);}}
    if(!tread&&!barrier)continue;
    eachTri(m,v,Y,(tri,n,length)=>{if(barrier){if(Math.abs(n[1])<.08*length)wall(id,tri);return;}if(n[1]<.99*length||!length)return;court(id,tri);let s=spans.get(id);if(!s){s={x,z,dx:m[8]/d,dz:m[10]/d,lo:Infinity,hi:-Infinity,half:Infinity};spans.set(id,s);}s.half=Math.min(s.half,w/2);for(const [px,,pz] of tri){const t=(px-x)*s.dx+(pz-z)*s.dz;s.lo=Math.min(s.lo,t);s.hi=Math.max(s.hi,t);}});
   }
  },
  areas(){const res=[...spans].map(([pickId,{x,z,dx,dz,lo,hi,half}])=>({pickId,ring:[[-half,lo],[half,lo],[half,hi],[-half,hi],[-half,lo]].map(([u,v])=>[x+dz*u+dx*v,z-dx*u+dz*v])}));if(galleryFloor)res.push({pickId:13,ring:[...ring,ring[0]]});return res;},
  guides(graph,walkways){const results={};for(const e of Y.WalkNetwork.walkingGraph(graph).edges){const id=Y.WalkNetwork.academicEdgeOwner(e.source);if(id&&spans.has(id)&&e.points.some(p=>Math.hypot(p[0]-stations.get(id).door[0],p[1]-stations.get(id).door[1])<4))results[e.id]=ribbonGuide(Y,e,1.8,walkways,id);}return results;}
 };
}
function qiuStairGuides(graph,treads,gradedGuide,point){
 const source='way/1157605799',plaza=[426.601,436.388],lastPublic=[427.754,455.674],halfWidth=.9,clearance=.20;
 const fan=(out,poly,h)=>{for(let i=2;i<poly.length;i++){const a=poly[0],b=poly[i-1],c=poly[i];if((b[2]-a[2])*(c[0]-a[0])-(b[0]-a[0])*(c[2]-a[2])<=1e-10)continue;for(const p of [a,b,c])out.push(p[0],h??p[1],p[2]);}};
 const origin=point(0,0),forward=point(0,1).map((n,i)=>n-origin[i]),station=(x,z)=>(x-origin[0])*forward[0]+(z-origin[1])*forward[1],across=(x,z)=>(x-origin[0])*forward[1]-(z-origin[1])*forward[0];
 const first=station(...plaza),last=station(...lastPublic),edges=graph.edges.filter(e=>e.source===source&&e.points.length===2&&(e.qiuLanding||e.points.every(p=>{const s=station(...p);return s>=first-.005&&s<=last+.005;}))).map(e=>{const [a,b]=e.points.slice().sort((a,b)=>station(...a)-station(...b)),dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);return {id:e.id,landing:!!e.qiuLanding,a,b,n:[-dz/len,dx/len]};}).sort((u,v)=>station(...u.a)-station(...v.a));
 if(!edges.length)return {};if(!treads?.length)throw Error('Missing north stair support for Qiu Gymnasium');
 const results={};
 for(const [i,e] of edges.entries()){
  const end=(p,other)=>{let [nx,nz]=e.n;if(other){nx+=other.n[0];nz+=other.n[1];}const f=halfWidth/(nx*e.n[0]+nz*e.n[1]);return [[p[0]+nx*f,0,p[1]+nz*f],[p[0]-nx*f,0,p[1]-nz*f]];};
  const prev=i&&edges[i-1],next=edges[i+1],nearP=e.landing&&prev?[[e.a[0]+prev.n[0]*halfWidth,0,e.a[1]+prev.n[1]*halfWidth],[e.a[0]-prev.n[0]*halfWidth,0,e.a[1]-prev.n[1]*halfWidth]]:end(e.a,prev),far=end(e.b,next?.landing?null:next);
  const strip=[nearP[0],far[0],far[1],nearP[1]],cross=strip.map(p=>across(p[0],p[2])),minX=Math.min(...cross),maxX=Math.max(...cross),along=p=>station(p[0],p[2]),starts=strip.map(along),low=Math.min(...starts),high=Math.max(...starts),spans=[];
  for(const tri of treads){if(Math.max(...tri.map(p=>p[1]))-Math.min(...tri.map(p=>p[1]))>1e-4)continue;const us=tri.map(p=>across(p[0],p[2])),ss=tri.map(along),lo=Math.min(...ss),hi=Math.max(...ss);if(Math.min(...us)>minX||Math.max(...us)<maxX||lo>=high||hi<=low)continue;spans.push({lo,hi,y:tri[0][1]});}
  if(!spans.length)throw Error('North stair route does not meet its registered treads');
  const cuts=[low,high,...spans.flatMap(s=>[Math.max(low,s.lo),Math.min(high,s.hi)])].sort((a,b)=>a-b),bands=[];
  for(let j=1;j<cuts.length;j++){const lo=cuts[j-1],hi=cuts[j];if(hi-lo<1e-9)continue;const mid=(lo+hi)/2,y=Math.max(...spans.filter(s=>s.lo<=mid&&mid<s.hi).map(s=>s.y)),p=bands.at(-1);if(p&&p.y===y)p.hi=hi;else bands.push({lo,hi,y});}
  const raw=gradedGuide(e.id),out=[];for(const band of bands){const crop=poly=>clip(clip(poly,p=>along(p)-band.lo),p=>band.hi-along(p));if(Number.isFinite(band.y))fan(out,crop(strip),band.y);else for(let j=0;j<raw.length;j+=24)fan(out,crop([j,j+8,j+16].map(k=>[raw[k],raw[k+1]-clearance,raw[k+2]])));}
  results[e.id]=out;
 }
 return results;
}
module.exports={scienceOneWestWalk,scienceTwoEastWalk,scienceTwoPorchGuide,huangEastWalk,teachingOneWalk,teachingTwoWestWalk,teachingCourtGuides,teachingEntrancesWalk,teachingWestWalk,libraryTeachingEntranceGuides,geologyTeachingWalk,humanitiesEntranceWalk,academicYardWalk,qiuStairGuides};
