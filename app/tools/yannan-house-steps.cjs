'use strict';
// The fitted stone at No.57 follows the two levels visible between the numbered
// gateposts in the 2024 front photograph. No.58 shares the same feature ID.
const gate = {
 owner:5, x:-60.216381, back:470.798, nose:471.31, toe:472.06,
 upperHalf:1.008, lowerHalf:1.145, lower:.073, upper:.155,
 step:'v30-clipped-5-villa-pair-857-#b3b4a9|10|0',
 sill:'v30-queue005-57-original-threshold', piers:'v30-yannan57-pier254'
};
// No.60's 2023 numbered group portrait and the engineering school's 2025
// south facade show the stairs between the centre pair of arcade piers.
// Keep the mapped building frame and existing floor and doorway elevations.
const porch60={
 stone:'v30-clipped-260-villa-#bcbeba|10|0',owner:260,
 x:-80.266502,z:389.681,r:.0006574,half:1.09418,upper:5.66,middle:6.13,toe:6.55
};
function point60(u,v){
 const c=Math.cos(porch60.r),s=Math.sin(porch60.r);
 return [porch60.x+u*c+v*s,porch60.z-u*s+v*c];
}
function area60(){
 // The route enters between the middle piers and turns inside the loggia.
 // Its north edge meets the rendered rear wall and the eastern closed door.
 const h=porch60.half-.004;
 const ring=[[-h,porch60.toe-.003],[h,porch60.toe-.003],[h,4.88],[3.95,4.88],
  [3.95,3.05],[-h,3.05],[-h,porch60.toe-.003]].map(([u,v])=>point60(u,v));
 return {pickId:260,ring};
}
function existingUpper60(m){
 return m[21]===260&&m[20]===10&&Math.abs(m[23]-.05)<.001&&Math.abs(m[0]-2.18836)<.001;
}
function fitRows(key,rows){
 if(key!=='v30-box')return false;
 for(let i=0;i<rows.length;i+=28){
  const m=rows.subarray(i,i+28);
  if(!existingUpper60(m))continue;
  const z=porch60.upper-Math.hypot(m[8],m[10])/2;
  [m[12],m[14]]=point60(0,z);
  // The original floating box is the last tread, flush with the porch.
  const top=m[13]+m[5]/2,bed=-.012;
  m[5]=top-bed;m[13]=(bed+top)/2;return true;
 }
 return false;
}
function fitStairs60(geometry,rows,Y){
 if(rows.length!==28||rows[21]!==260)return null;
 const old=geometry();
 for(let i=0;i<old.v.length;i+=8){
  const x=old.v[i],y=old.v[i+1],z=old.v[i+2];
  if(x < -78.22||x > -76.00||y<-.001||y>.246||z<394.75||z>395.78)
   throw Error('No.60 clipped stone registration changed');
 }
 const g=new Y.Geo.Geometry(),t=Y.CampusTerrain,base=t.objectHeight(260,porch60.x,porch60.z);
 const bed=Math.min(...[-1,1].flatMap(side=>[porch60.upper,porch60.toe].map(v=>
  t.ground(...point60(side*porch60.half,v))-base)))-.01;
 const unit=Y.Geo.box().v;
 for(const [back,front,rise] of [[porch60.upper,porch60.middle,.215],[porch60.middle,porch60.toe,.111]]){
  for(let i=0;i<unit.length;i+=8){
   const [x,z]=point60(2*porch60.half*unit[i],back+(front-back)*(unit[i+2]+.5));
   const c=Math.cos(porch60.r),s=Math.sin(porch60.r),nx=unit[i+3],nz=unit[i+5];
   g.vertex([x,bed+(rise-bed)*(unit[i+1]+.5),z],[nx*c+nz*s,unit[i+4],-nx*s+nz*c],unit.slice(i+6,i+8));
  }
 }
 return {...old,v:Float32Array.from(g.v)};
}
// For the large plinth, only the actual exposed porch is a walkable court.
function collect60(key,geometry,rows,Y,floor,wall,paving){
 const porchWall=['wangli60-east-infill','wangli60-glass','wangli60-west-return'].includes(key);
 if(key!==porch60.stone&&key!=='v30-box'&&!porchWall)return;
 let vertices;
 for(let i=0;i<rows.length;i+=28){
  const m=rows.subarray(i,i+28);
  if(m[21]!==260)continue;
  const isPlinth=m[20]===10&&Math.abs(m[0]-10.77766)<.001&&Math.abs(m[5]-.320071)<.001;
  if(isPlinth){
   const top=m[13]+m[5]/2;
   const patch=(l,r,back,front)=>{
    const points=[[l,back],[l,front],[r,front],[r,back]].map(([u,v])=>{
     const [x,z]=point60(u,v);return [x,top,z];
    });
    for(const tri of [[points[0],points[1],points[2]],[points[0],points[2],points[3]]]){
     floor(260,tri);paving(tri);
    }
   };
   // Both rectangles lie precisely on the installed plinth's single top.
   patch(-porch60.half,porch60.half,3.05,Math.hypot(m[8],m[10])/2);
   patch(porch60.half,3.955,3.05,4.885);
   landings.set(260,area60());
   continue;
  }
  const isFloor=key===porch60.stone||existingUpper60(m)||m[20]===10&&Math.abs(m[0]-1.422432)<.001&&Math.abs(m[14]-392.867)<.005;
  const isWall=porchWall||key==='v30-box'&&(m[20]===18&&(
   Math.abs(m[5]-2.609)<.002&&m[14]>394.7&&m[14]<394.9||
   Math.abs(m[0]-10.504)<.002&&Math.abs(m[14]-388.565)<.002||
   Math.abs(m[14]-392.78)<.03&&m[5]>1.4)||
   m[20]===20&&Math.abs(m[5]-1.774)<.003&&Math.abs(m[14]-392.867)<.004);
  if(!isFloor&&!isWall)continue;
  vertices??=geometry().v;
  for(let j=0;j<vertices.length;j+=24){
   const tri=[0,8,16].map(k=>Y.M.apply(m,[vertices[j+k],vertices[j+k+1],vertices[j+k+2],1]).slice(0,3));
   const n=Y.M.cross(Y.M.sub(tri[1],tri[0]),Y.M.sub(tri[2],tri[0])),len=Math.hypot(...n);
   if(isFloor&&n[1]>.999*len){floor(260,tri);paving(tri);}
   else if(isWall&&Math.abs(n[1])<.01*len)wall(260,tri);
  }
 }
}
function fitGeometry(key,geometry,rows,Y){
 if(key===porch60.stone)return fitStairs60(geometry,rows,Y);
 if(key!==gate.step||rows.length!==28||rows[21]!==gate.owner)return null;
 const old=geometry();
 // This isolated bucket is the clipped approach stone. Guard against a future
 // source packing unrelated house masonry into the same material bucket.
 for(let i=0;i<old.v.length;i+=8){
  const x=old.v[i],y=old.v[i+1],z=old.v[i+2];
  if(Math.abs(x-gate.x)>1.42||y<-.001||y>.157||z<470.79||z>471.80)
   throw Error('No.57 approach stone registration changed');
 }
 const t=Y.CampusTerrain, g=new Y.Geo.Geometry(), unit=Y.Geo.box().v;
 const base=t.objectHeight(gate.owner,gate.x,gate.toe);
 const bed=Math.min(...[-gate.lowerHalf,gate.lowerHalf].flatMap(u=>
  [gate.back,gate.toe].map(z=>t.ground(gate.x+u,z)-base)))-.008;
 function layer(half,front,bottom,top,hiddenNormal){
  for(let i=0;i<unit.length;i+=8){
   if(unit[i+4]===hiddenNormal)continue;
   const p=[gate.x+2*half*unit[i],bottom+(unit[i+1]+.5)*(top-bottom),
    gate.back+(unit[i+2]+.5)*(front-gate.back)];
   g.vertex(p,unit.slice(i+3,i+6),unit.slice(i+6,i+8));
  }
 }
 layer(gate.lowerHalf,gate.toe,bed,gate.lower,1);
 layer(gate.upperHalf,gate.nose,gate.lower,gate.upper,-1);
 // Only the three exposed strips of the lower slab are floor surfaces.
 const cap=(left,right,back,front)=>g.quad(
  [gate.x+left,gate.lower,back],[gate.x+left,gate.lower,front],
  [gate.x+right,gate.lower,front],[gate.x+right,gate.lower,back]);
 cap(-gate.lowerHalf,gate.lowerHalf,gate.nose,gate.toe);
 cap(-gate.lowerHalf,-gate.upperHalf,gate.back,gate.nose);
 cap(gate.upperHalf,gate.lowerHalf,gate.back,gate.nose);
 return {...old,v:Float32Array.from(g.v)};
}
function gateBarrier(m){
 if(m[21]!==gate.owner||Math.abs(m[14]-470.5)>.20||Math.abs(m[12]-gate.x)>1.06)return false;
 // Only the existing black leaves and the two brick jambs at this gate.
 return m[20]===20&&Math.abs(m[5]-2.63)<.001||
  m[20]===18&&Math.abs(m[5]-3.2)<.001;
}
const floorParts=new Map([
 ['v30-yannan258-porch-approach-step',258],['v30-yannan258-porch-floor',258],
 ['yannan259-entry-step',259],['yannan259-door-threshold',259]
]);
const wallParts=new Map([
 ...['porch-stone-base','porch-base-cap','porch-brick-pier','door-reveal','leaf-glass','leaf-stile','lower-panel']
  .map(part=>['v30-yannan258-'+part,258]),
 ...['door-leaf','door-jamb','door-glass','door-panel','porch-pier'].map(part=>['yannan259-'+part,259])
]);
const landings=new Map();
function collect53(key,geometry,rows,Y,floor,wall,paving){
 if(key!=='v30-box')return;
 let vertices;
 for(let i=0;i<rows.length;i+=28){
  const m=rows.subarray(i,i+28);
  if(m[21]!==263||m[12]<-40||m[12]>-34||m[14]<334.4||m[14]>337.5)continue;
  const width=Math.hypot(m[0],m[2]),depth=Math.hypot(m[8],m[10]);
  const landing=m[20]===10&&Math.abs(width-4.65)<.002&&Math.abs(depth-2.187)<.002;
  const tread=m[20]===10&&Math.abs(width-3.85)<.002&&Math.abs(depth-.31)<.002;
  const sill=m[20]===10&&Math.abs(width-1.60)<.002&&Math.abs(m[5]-.16)<.002;
  const pier=m[20]===18&&Math.abs(width-.42)<.002&&Math.abs(m[5]-2.76)<.002;
  const door=m[20]===20&&Math.abs(m[5]-2.42)<.002&&Math.abs(depth-.09)<.002;
  if(!landing&&!tread&&!sill&&!pier&&!door)continue;
  if(landing){
   const ring=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5],[-.5,-.5]].map(([x,z])=>
    [m[12]+x*m[0]+z*m[8],m[14]+x*m[2]+z*m[10]]);
   landings.set(263,{pickId:263,ring});
  }
  vertices??=geometry().v;
  for(let j=0;j<vertices.length;j+=24){
   const tri=[0,8,16].map(k=>Y.M.apply(m,[vertices[j+k],vertices[j+k+1],vertices[j+k+2],1]).slice(0,3));
   const n=Y.M.cross(Y.M.sub(tri[1],tri[0]),Y.M.sub(tri[2],tri[0])),length=Math.hypot(...n);
   if((pier||door)&&Math.abs(n[1])<.01*length)wall(263,tri);
   if((landing||tread||sill)&&n[1]>.999*length){floor(263,tri);paving(tri);}
  }
 }
}
function collect(key,geometry,rows,Y,floor,wall,paving){
 const isFloor=floorParts.has(key),owner=isFloor?floorParts.get(key):wallParts.get(key);
 if(!owner)return;
 const vertices=geometry().v;
 for(let i=0;i<rows.length;i+=28){
  const m=rows.subarray(i,i+28);if(m[21]!==owner)continue;
  // The tallest of the three overlapping stone slabs at 52 is the porch
  // landing. Use its real four corners even when the building datum changes.
  if(key==='v30-yannan258-porch-floor'||key==='yannan259-entry-step'&&Math.abs(m[5]-.36)<.002){
   const ring=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5],[-.5,-.5]].map(([x,z])=>
    [m[12]+x*m[0]+z*m[8],m[14]+x*m[2]+z*m[10]]);
   landings.set(owner,{pickId:owner,ring});
  }
  for(let j=0;j<vertices.length;j+=24){
   const tri=[0,8,16].map(k=>Y.M.apply(m,[vertices[j+k],vertices[j+k+1],vertices[j+k+2],1]).slice(0,3));
   const n=Y.M.cross(Y.M.sub(tri[1],tri[0]),Y.M.sub(tri[2],tri[0])),length=Math.hypot(...n);
   if(isFloor&&n[1]>.999*length){
    floor(owner,tri);paving(tri);
   }else if(!isFloor&&Math.abs(n[1])<.01*length)wall(owner,tri);
  }
 }
}
function collectGardenEntries(key,geometry,rows,Y,floor,wall,paving){
 collect53(key,geometry,rows,Y,floor,wall,paving);
 collect60(key,geometry,rows,Y,floor,wall,paving);
 const isFloor=key===gate.step||key===gate.sill,owner=gate.owner;
 if(!isFloor&&key!==gate.piers&&key!=='v30-box')return;
 let vertices;
 for(let i=0;i<rows.length;i+=28){
  const m=rows.subarray(i,i+28);if(m[21]!==owner||key==='v30-box'&&!gateBarrier(m))continue;
  vertices??=geometry().v;
  // From the existing sill to the end of the lowest tread. Keep the rest
  // of the joint No.57/58 courtyard footprint closed.
  if(key===gate.sill){
   const half=gate.upperHalf-.012,back=m[14]-m[10]/2+.003,front=gate.toe-.003;
   const ring=[[-half,back],[half,back],[half,front],[-half,front],[-half,back]]
    .map(([u,z])=>[gate.x+u,z]);
   landings.set(owner,{pickId:owner,ring});
  }
  for(let j=0;j<vertices.length;j+=24){
   // The carved motifs above the pier plinth are shallow surface ornament.
   // Only its underlying six-sided silhouette is a walking obstacle.
   if(key===gate.piers&&j>=11*6*2*24)break;
   const tri=[0,8,16].map(k=>Y.M.apply(m,[vertices[j+k],vertices[j+k+1],vertices[j+k+2],1]).slice(0,3));
   const n=Y.M.cross(Y.M.sub(tri[1],tri[0]),Y.M.sub(tri[2],tri[0])),length=Math.hypot(...n);
   if(isFloor&&n[1]>.999*length){
    floor(owner,tri);paving(tri);
   }else if(!isFloor&&Math.abs(n[1])<.01*length)wall(owner,tri);
  }
 }
}
module.exports={fitGeometry,fitRows,collect,collectGardenEntries,areas:()=>Array.from(landings.values())};
