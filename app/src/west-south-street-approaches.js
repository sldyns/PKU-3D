/* Public street approaches. The existing gate footprints, trees and campus
   routes stay in their source frames. Widths and paving are fitted to the
   registered street views and the local aerial imagery. OSM ways 177353873,
   240825498, 970687431, 237011443 and 628032111 supply the street axes. */
(function(Y){
'use strict';
const prefix='site-walk-west-south-street-';
const finishes={asphalt:['#5f6262',15],walk:['#aaa69e',55],kerb:['#b5b1a5',21],portal:['#e2e3d8',40],median:['#929a76',0],paint:['#dbdbd0',10]};
const roadKey='roads-pond-ground-cut-5',pathKey='footpaths-pond-ground-cut-6';
const cross=(a,b,p)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
function cut(ring){
 const r=cross(ring[0],ring[1],ring[2])>0?ring:[...ring].reverse();
 const xs=r.map(p=>p[0]),zs=r.map(p=>p[1]);
 return {bounds:[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)],cutPolygons:[r]};
}
const west=[[-195,-479.755],[-153.894,-478.885],[-144.933,-478.740],[-124.003,-478.099],[-82.654,-477.535],[-68.464,-475.998],[-56.028,-474.649],[-31.256,-471.950],[34.465,-464.469],[65.044,-461.360],[105,-457.945]];
const sw=[[555,-407.273],[612.599,-399.690],[621.515,-398.896],[625.080,-398.528],[638.049,-397.435],[663.509,-394.702],[678,-393.061]];
const swOpposite=[[555,-432.21],[569.507,-430.427],[606.903,-425.841],[610.368,-425.362],[622.182,-424.320],[626.412,-423.893],[649.985,-420.990],[678,-417.604]];
function at(line,s){
 let i=1;while(i<line.length-1&&s>line[i][0])i++;
 const [a,b]=[line[i-1],line[i]];
 return a[1]+(s-a[0])*(b[1]-a[1])/(b[0]-a[0]);
}
const yaw=Math.atan2(7.606,222.494),co=Math.cos(yaw),si=Math.sin(yaw);
const southPoint=(u,v)=>[164.069+co*u+si*v,740.678-si*u+co*v];
const southLocal=([x,z])=>[(x-164.069)*co-(z-740.678)*si,(x-164.069)*si+(z-740.678)*co];
// Share the exact end cross-section of the completed South Gate frontage.
const haidian=[[47,17.56],...[ [221.426,756.045],[281.055,754.135],[390.543,752.958],[475.0,757.36] ].map(southLocal)];
function approachRibbon(id){
 const f=Y.CAMPUS.features.find(f=>f.properties.pickId===id);
 return Y.Geo.ribbon(f.geometry.coordinates,f.properties.width,.12).v;
}
function firstQuad(vertices,i=0){return [0,8,16,40].map(j=>[vertices[i+j],vertices[i+j+2]]);}
function southJoin(){
 const v=approachRibbon(204),points=[];
 const offset=p=>{const [u,d]=southLocal(p);return d-at(haidian,u)+8.06;};
 for(let i=0;i<v.length;i+=48){
  const quad=firstQuad(v,i);
  for(const [a,b] of [[quad[0],quad[1]],[quad[3],quad[2]]]){
   const l=offset(a),r=offset(b);
   if(l*r<0)points.push(a.map((x,k)=>x+(b[k]-x)*l/(l-r)));
  }
 }
 return points.sort((a,b)=>a[0]-b[0]);
}
function geometry(){
 const surfaces=[];
 function add(key,ring,h,uv,exclude=[]){
  let pieces=[ring];
  for(const mask of exclude)pieces=pieces.flatMap(p=>Y.WestGateRoad.outside(p,mask));
  for(const poly of pieces)if(poly.length>=3)surfaces.push({key,poly,h,uv});
 }
 function strip(key,line,point,from,to,lo,hi,h,uv,extra=[],exclude=[]){
  const ss=[...new Set([from,to,...line.map(p=>p[0]),...extra].filter(s=>s>=from&&s<=to))].sort((a,b)=>a-b);
  for(let i=1;i<ss.length;i++){
   const a=ss[i-1],b=ss[i],A=at(line,a),B=at(line,b);
   add(key,[point(a,A+lo),point(b,B+lo),point(b,B+hi),point(a,A+hi)],h,uv,exclude);
  }
 }
 const xz=(s,t)=>[t,s],westUV=([x,z])=>[z,x],southUV=p=>southLocal(p);
 // Haidian Road and its north sidewalk terminate against the old east end
 // at u=47. The 4 m campus approach meets the new asphalt at its native width.
 const lane=haidian.at(-1)[0],u0=225.57;
 const [left,right]=southJoin(),bend=haidian[3][0];
 const middle=southPoint(bend,at(haidian,bend)-8.06),outside=southPoint(bend,at(haidian,bend)-4.86);
 const rim=u=>southPoint(u,at(haidian,u)-4.86);
 const mouths=[[left,middle,outside,rim(u0-3.15)],[middle,right,rim(u0+3.15),outside]];
 const nearRoad=p=>{const [u,v]=southLocal(p);return at(haidian,u)-v;};
 strip('asphalt',haidian,southPoint,47,lane,-4.86,4.86,.097,southUV);
 strip('walk',haidian,southPoint,47,lane,-8.06,-5.10,p=>.12+.055*(8.06-nearRoad(p))/2.96,southUV,[],mouths);
 strip('kerb',haidian,southPoint,47,lane,-5.10,-4.885,.175,southUV,[],mouths);
 strip('kerb',haidian,southPoint,47,lane,-4.885,-4.86,p=>.097+.078*Math.max(0,Math.min(1,(nearRoad(p)-4.86)/.025)),southUV,[],mouths);
 for(const mouth of mouths)add('asphalt',mouth,p=>.097+.023*Math.max(0,Math.min(1,(nearRoad(p)-4.86)/3.20)),southUV);
 // The upper west campus has an undivided city street. The branch at the
 // Shaoyuan frontage continues the packed 5.5 m road end exactly.
 Y.ChangchunFootbridge?.approachStreet(add,at);
 const westRoadHalf=4.05,westS=31.15,westN=37.66;
 const streetSide=z=>[at(west,z)+westRoadHalf,z];
 const existing=firstQuad(approachRibbon(451));
 const westMouth=[streetSide(westS),existing[3],existing[0],streetSide(westN)];
 const feather=p=>Math.max(0,Math.min(1,(p[0]-at(west,p[1])-westRoadHalf)/2.52));
 const westNear=([x,z])=>x-at(west,z);
 strip('asphalt',west,xz,west[0][0],west.at(-1)[0],-westRoadHalf,westRoadHalf,.097,westUV);
 // At the historic West Gate the stone apron is already present on the
 // basemap (material 40). Expose its original courses up to the kerb and
 // taper only the narrow apron lip back to its real .01 m surface.
 const courtLo=-159.4,courtHi=-130.8;
 for(const [a,b] of [[west[0][0],courtLo],[courtHi,west.at(-1)[0]]]){
  strip('kerb',west,xz,a,b,westRoadHalf,westRoadHalf+.04,p=>.097+.055*Math.max(0,Math.min(1,(westNear(p)-westRoadHalf)/.04)),westUV,[],[westMouth,existing]);
  strip('kerb',west,xz,a,b,westRoadHalf+.04,westRoadHalf+.24,.152,westUV,[],[westMouth,existing]);
  strip('walk',west,xz,a,b,westRoadHalf+.24,westRoadHalf+2.35,p=>.152-.032*Math.max(0,Math.min(1,(westNear(p)-westRoadHalf-.24)/2.11)),westUV,[],[westMouth,existing]);
 }
 strip('portal',west,xz,courtLo,courtHi,westRoadHalf,westRoadHalf+2.35,p=>.097-.087*Math.max(0,Math.min(1,(westNear(p)-westRoadHalf)/2.35)),westUV);
 // The short street branch touches the portal road at the existing end line.
 add('asphalt',westMouth,p=>.097+.023*feather(p),westUV);
 // On the southwest block the avenue has two separated carriageways. Keep
 // the central planting strip open. The old two-metre footway already
 // crosses the east sidewalk and reaches its road edge by way 628032111.
 const swMin=sw[0][0],swMax=sw.at(-1)[0],eastHalf=5.36;
 strip('asphalt',sw,xz,swMin,swMax,-eastHalf,eastHalf,.097,westUV);
 strip('asphalt',swOpposite,xz,swMin,swMax,-4.80,4.80,.097,westUV);
 const drop=z=>Math.max(0,Math.min(1,(Math.abs(z-622.415)-1.06)/1.45));
 const swNear=([x,z])=>x-at(sw,z)-eastHalf;
 const lipTop=z=>.12+.048*drop(z),entries=[619.90,621.355,623.475,624.93];
 strip('kerb',sw,xz,swMin,swMax,eastHalf,eastHalf+.04,p=>.097+(lipTop(p[1])-.097)*Math.max(0,Math.min(1,swNear(p)/.04)),westUV,entries);
 strip('kerb',sw,xz,swMin,swMax,eastHalf+.04,eastHalf+.24,p=>lipTop(p[1]),westUV,entries);
 strip('walk',sw,xz,swMin,swMax,eastHalf+.24,eastHalf+3.88,p=>.12+(lipTop(p[1])-.12)*(1-Math.max(0,Math.min(1,(swNear(p)-.24)/3.64))),westUV,entries);
 return surfaces;
}
function cuts(key){
 if(key===roadKey){
 // Only this cross-section meets the packed Qiudeba Road ribbon. The new
 // north sidewalk and parallel asphalt take its exterior portion together.
 const marks=[221,haidian[3][0],231];
 return marks.slice(1).map((b,i)=>{
  const a=marks[i];return cut([southPoint(a,at(haidian,a)-8.06),southPoint(b,at(haidian,b)-8.06),southPoint(b,at(haidian,b)+4.86),southPoint(a,at(haidian,a)+4.86)]);
 });
 }
 if(key!==pathKey)return [];
 const eastHalf=5.36,out=[];
 // The footway has a short diagonal end. Trim only where it crosses these
 // new faces, using the same longitudinal stations as the visual bands.
 const stations=[618.8,621.515,625.08,626.3];
 for(let i=1;i<stations.length;i++){
  const a=stations[i-1],b=stations[i];out.push(cut([[at(sw,a)+eastHalf-1,a],[at(sw,a)+eastHalf+3.88,a],[at(sw,b)+eastHalf+3.88,b],[at(sw,b)+eastHalf-1,b]]));
 }
 return out;
}
let plan;
function layout(){return plan||(plan=geometry());}
function emit(engine){
 const batches=Object.fromEntries(Object.keys(finishes).map(k=>[k,new Y.Geo.Geometry()]));
 for(const {key,poly,h,uv} of layout()){
  for(let i=2;i<poly.length;i++){
   const a=poly[0],b=poly[i-1],c=poly[i],area=cross(a,b,c);if(Math.abs(area)<1e-8)continue;
   const p=area>0?[a,c,b]:[a,b,c];
   batches[key].tri(...p.map(q=>[q[0],typeof h==='function'?h(q):h,q[1]]),p.map(uv));
  }
 }
 for(const [key,[colour,material]] of Object.entries(finishes))if(batches[key].v.length)engine.add(prefix+key,batches[key],Y.M.identity(),colour,[material,0,0,0]);
}
Y.WestSouthStreetApproaches={emit,cuts};
})(YY);
