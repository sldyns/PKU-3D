/* Huang Ting Fang Building, east entrance. Registered September 2013
 * panoramas locate the glazed frontage east of the mapped footway endpoint.
 * The glass head, projecting canopy and jambs are photographic fits. */
(function(Y){
'use strict';
const M=Y.M,G=Y.Geo,owner=183,origin=[297.274,180.020];
const angle=Math.atan2(.393,8.839),c=Math.cos(angle),s=Math.sin(angle);
const matrix=M.transform([origin[0],0,origin[1]],[1,1,1],angle);
const north=-7.45,south=3.91,northBrick=-7.94,southBrick=3.80;
const sill=.51,door=1.74,head=4.26,canopy=4.79,roof=14.10,prefix='science-teaching-east-';
function local(x,z){
 const dx=x-origin[0],dz=z-origin[1];return [c*dx-s*dz,s*dx+c*dz];
}
// The photo-registered north jamb cuts across the end of the original wing.
// These local material streams contain the footprint wall, its toe slab and
// the legacy body and window layers directly behind it. Clip their triangles
// at the jambs to preserve the rest of each building-wide material stream.
const shells=new Set(['science183-west259-cut-0','s183-cut-1','s183-cut-2600',
 'science183-west259-cut-2501','science183-west259-cut-2503','science183-west259-cut-2504','science183-west259-cut-2508']);
const planes=[[8,door-.24,1],[9,northBrick-.015,1],[9,south+.015,-1],[10,19.405,-1]];
function handles(key){return shells.has(key)||key==='box'||key==='recessFrametrue';}
function cutShell(data,geometry){
 if(data.length!==28||data[21]!==owner)return null;
 const src=geometry.v,out=[];let changed=false;
 for(let i=0;i<src.length;i+=24){
  const tri=[0,8,16].map(k=>{
   const v=Array.from(src.slice(i+k,i+k+8)),[x,y,z]=M.apply(data,[...v.slice(0,3),1]);
   return [...v,...local(x,z),y];
  });
  let inner=tri;const outside=[];
  for(const [axis,edge,sign] of planes){
   const keep=[],cut=[];let a=inner.at(-1);
   for(const b of inner){
    const da=(a[axis]-edge)*sign,db=(b[axis]-edge)*sign;
    if(da*db<0){const split=a.map((v,j)=>v+(b[j]-v)*da/(da-db));cut.push(split);keep.push(split);}
    if(db>=0)cut.push(b);
    if(db<=0)keep.push(b);
    a=b;
   }
   if(keep.length>=3)outside.push(keep);
   inner=cut;if(inner.length<3)break;
  }
  if(inner.length<3){out.push(...src.slice(i,i+24));continue;}
  changed=true;
  for(const poly of outside)for(let j=2;j<poly.length;j++){
   const [a,b,c]=[poly[0],poly[j-1],poly[j]],area=M.cross(M.sub(b.slice(0,3),a.slice(0,3)),M.sub(c.slice(0,3),a.slice(0,3)));
   if(Math.hypot(...area)>1e-9)out.push(...a.slice(0,8),...b.slice(0,8),...c.slice(0,8));
  }
 }
 if(!changed)return null;
 const mesh={...geometry,v:new Float32Array(out)};
 return {data,geometry:mesh,spatial:Y.Visibility.prepare(data,mesh),count:1};
}
function fit(key,data,spatial,geometry){
 if(!handles(key))return null;
 if(shells.has(key))return cutShell(data,geometry);
 const omit=[];
 for(let i=0;i<data.length;i+=28){
  if(data[i+21]!==owner)continue;
  const [u,v]=local(data[i+12],data[i+14]);
  if(u>-.50&&u<.20&&v>-4.38&&v<4.45)omit.push(i/28);
 }
 if(!omit.length)return null;
 // Copy the unaffected instance and culling spans byte for byte.
 function compact(stream,stride){
  const result=new Float32Array(stream.length-omit.length*stride);let start=0,to=0;
  for(const stop of [...omit,stream.length/stride]){
   result.set(stream.subarray(start*stride,stop*stride),to);to+=(stop-start)*stride;start=stop+1;
  }
  return result;
 }
 const rows=compact(data,28);return {data:rows,geometry,spatial:compact(spatial,5),count:rows.length/28};
}
function emit(engine){
 const parts=new Map(),cube=G.box();
 function mesh(name){
  if(!parts.has(name))parts.set(name,new G.Geometry());
  return parts.get(name);
 }
 function box(name,u0,u1,y0,y1,v0,v1){
  const g=mesh(name),src=cube.v;
  for(let i=0;i<src.length;i+=8){
   g.vertex([u0+(src[i]+.5)*(u1-u0),y0+(src[i+1]+.5)*(y1-y0),v0+(src[i+2]+.5)*(v1-v0)],
    src.slice(i+3,i+6),src.slice(i+6,i+8));
  }
 }
 function face(name,u0,u1,y0,y1,v0,v1){
  mesh(name).quad([u0,y0,v1],[u0,y0,v0],[u1,y1,v0],[u1,y1,v1]);
 }
 const doorFrame='door-frame',glazing='link-glass',metal='link-mullions',rib='canopy-steel';
 // The masonry end faces project slightly beyond the glass. A short splayed
 // return connects each one to the side jamb, keeping the near oblique clear.
 for(const [u,v,jamb] of [[2.085,northBrick,north],[2.29,southBrick,south]]){
  const a=[u,.025,v],b=[door-.035,.025,jamb],d=[u,roof,v],e=[door-.035,roof,jamb];
  const q=[a,b,e,d];mesh('reveals').quad(...(v<0?q.reverse():q));
 }
 const width=south-north,count=8,transom=3.23,leafStart=-1.1,leafEnd=2.60;
 // The glazed sidelights extend beyond the landing on both sides.
 box('sill',door-.20,door-.015,-.12,sill-.003,north,south);
 face('door-glass',door,door,sill,head,north,south);
 for(let i=0;i<=count;i++){
  const v=north+i*width/count;
  const bottom=v>leafStart&&v<leafEnd?transom:sill;
  box(doorFrame,door-.025,door+.055,bottom,head,v-.027,v+.027);
  box(metal,door+.005,door+.075,head,roof,v-.032,v+.032);
 }
 for(const y of [sill+.034,transom,head])box(doorFrame,door-.028,door+.062,y-.034,y+.034,north,south);
 // The bright double doorway is south of centre in each registered view.
 for(const v of [leafStart,(leafStart+leafEnd)/2,leafEnd])
  box('door-alloy',door+.035,door+.078,sill+.03,transom+.03,v-.034,v+.034);
 box('door-alloy',door+.035,door+.08,transom-.034,transom+.034,leafStart-.035,leafEnd+.035);
 box(metal,door-.035,door+.085,head-.045,head+.055,north,south);
 face(glazing,door+.022,door+.022,head+.04,roof,north,south);
 const rails=[4.93,6.05,7.45,8.94,10.68,12.06,roof-.04];
 for(const y of rails)box(metal,door+.01,door+.088,y-.033,y+.033,north,south);
 for(const i of [0,1,3,5,6]){
  const a=north+i*width/count+.07,b=a+width/count-.14;
  for(const [lo,hi] of [[5.13,6.05],[9.74,10.68]]){
   face('vent-lights',door+.34,door+.07,lo,hi,a,b);
   box(metal,door+.285,door+.355,lo-.032,lo+.032,a,b);
  }
 }
 box('cap',-.26,door+.115,roof-.035,roof+.055,north,south);
 // Three unobstructed stations locate both ends of the projecting lip.
 // Fit a single plane through the overlapping height estimates. The small
 // fall along the fascia is less certain than its horizontal projection.
 const outerNorth=-7.15,outerSouth=2.02,nearFront=5.62,farFront=6.23;
 const front=v=>nearFront+(farFront-nearFront)*(v-outerNorth)/(outerSouth-outerNorth);
 const slope=-.025,fall=v=>slope*(v-(outerNorth+outerSouth)/2);
 function rail(name,a,b,h,thickness,depth){
  const g=mesh(name),dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz),nx=dz/len,nz=-dx/len;
  const p=(f,y,n)=>{const v=a[1]+f*dz+nz*n;return [a[0]+f*dx+nx*n,y+fall(v),v];};
  for(let i=0;i<cube.v.length;i+=8){
   const [x,y,z,xx,yy,zz]=cube.v.slice(i,i+6);
   g.vertex(p(z+.5,h+y*thickness,x*depth),M.norm([nx*xx+dx/len*zz,yy,nz*xx+dz/len*zz-slope*yy]),cube.v.slice(i+6,i+8));
  }
 }
 const rear=door-.025;
 const corners=[[rear,north],[rear,south],[farFront,outerSouth],[nearFront,outerNorth]];
 const top=mesh('canopy-glass'),level=canopy+.035;
 top.quad(...corners.map(([u,v])=>[u,level+fall(v),v]));
 top.quad(...corners.slice().reverse().map(([u,v])=>[u,canopy+fall(v),v]));
 for(let i=0;i<=6;i++){
  const v=outerNorth+i*(outerSouth-outerNorth)/6,back=north+i*width/6;
  rail(rib,[rear,back],[front(v),v],canopy-.075,.15,.09);
 }
 for(const f of [0,1/3,2/3,1]){
  rail(rib,[rear+(nearFront-rear)*f,north+(outerNorth-north)*f],
   [rear+(farFront-rear)*f,south+(outerSouth-south)*f],canopy-.06,.14,.088);
 }
 rail('cap',[nearFront,outerNorth],[farFront,outerSouth],canopy+.005,.13,.075);
 const rod=G.cylinder(6),tie=mesh('canopy-ties');
 for(const i of [1,2,4,5]){
  const v=outerNorth+i*(outerSouth-outerNorth)/6;
  const anchor=[door+.075,7.45,north+i*width/6],tip=[front(v)-.08,canopy+.035+fall(v),v];
  const axis=M.sub(anchor,tip),up=M.norm(axis),right=M.norm(M.cross(up,[0,0,1])),forward=M.cross(right,up);
  for(let j=0;j<rod.v.length;j+=8){
   const [x,y,z,nx,ny,nz]=rod.v.slice(j,j+6);
   tie.vertex(tip.map((a,k)=>a+axis[k]*y+.032*(right[k]*x+forward[k]*z)),
    up.map((a,k)=>a*ny+right[k]*nx+forward[k]*nz),rod.v.slice(j+6,j+8));
  }
 }
 const styles={
  'door-glass':['#50636a',28],'door-frame':['#414d50',29],'door-alloy':['#9ba8a7',29],reveals:['#aaa99d',18],sill:['#99988f',10],
  'link-glass':['#7697ab',28],'vent-lights':['#90adc2',28],'link-mullions':['#4d5a60',29],
  'canopy-glass':['#8faba8',5],'canopy-steel':['#56615f',29],'canopy-ties':['#687475',29],cap:['#adb4ae',29]
 };
 for(const [name,g] of parts){const [colour,material]=styles[name];engine.add(prefix+name,g,matrix,colour,[material,owner,0,.5]);}
}
const yardWall=[[2.29,southBrick],[door,south],[door,north],[2.085,northBrick]];
Y.ScienceTeachingEastEntry={handles,fit,emit,local,north,south,door,sill,head,canopy,roof,yardWall};
})(YY);
