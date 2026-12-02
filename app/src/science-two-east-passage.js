/* Single ground-floor opening in the stepped wing of Science Two. The east mouth
 * coincides with the end node of OSM way 1182823482. Four September 2013
 * panoramas show daylight, a flat soffit, two labelled piers and two vents.
 * Width/height are photographic fits. Depth uses the west edge of this wing. */
(function(Y){
'use strict';
const portal=[412.714,306.477],yaw=Math.atan2(.048203398,.998837535),c=Math.cos(yaw),s=Math.sin(yaw);
const halfWidth=3.05,depth=17.57,floorY=.145,height=3.05,head=floorY+height;
function point(u,v){return [portal[0]-c*u+s*v,portal[1]+s*u+c*v];}
function local(x,z){return [-c*(x-portal[0])+s*(z-portal[1]),s*(x-portal[0])+c*(z-portal[1])];}
const floorRing=[[-.50,-halfWidth],[depth,-halfWidth],[depth,-.40],[18.15,-.40],
 [18.15,halfWidth],[-.50,halfWidth]].map(([u,v])=>point(u,v));
const shell='science2-continuous-step-body';
const boxes=new Set(['v19-pale-tile-body','v19-ground-plinth','v19-facade-glass','v19-facade-frame',
 'v19-window-sill','v19-ac-body','v19-ac-grille','v19-ac-slat','v19-tile-course','v19-tile-joint',
 'v19-rainpipe','science2-side-mullion']);
const handles=k=>k===shell||boxes.has(k);
const lower=-.10;
// The shell is a single mesh. Split its original triangles only where they
// enter the opening, carrying the local normals and UVs along the cut edges.
function cutShell(data,geometry){
 const out=[],src=geometry.v;
 function coords(p){
  const x=data[0]*p[0]+data[4]*p[1]+data[8]*p[2]+data[12];
  const z=data[2]*p[0]+data[6]*p[1]+data[10]*p[2]+data[14];
  return [...local(x,z),data[5]*p[1]+data[13]];
 }
 const planes=[[1,-halfWidth-.02,1],[1,halfWidth+.02,-1],[2,head+.035,-1]];
 for(let i=0;i<src.length;i+=24){
  const original=[0,8,16].map(k=>Array.from(src.slice(i+k,i+k+8)));
  if(planes.some(([k,n,sign])=>original.every(p=>(coords(p)[k]-n)*sign<=0))){
   out.push(...original.flat());continue;
  }
  let inside=original;
  for(const [axis,bound,sign] of planes){
   if(!inside.length)break;
   const next=[],keep=[];
   let a=inside.at(-1),da=(coords(a)[axis]-bound)*sign;
   for(const b of inside){
    const db=(coords(b)[axis]-bound)*sign;
    if(da*db<0){const q=a.map((n,j)=>n+(b[j]-n)*da/(da-db));next.push(q);keep.push(q);}
    if(db>=0)next.push(b);
    if(db<=0)keep.push(b);
    a=b;da=db;
   }
   for(let k=2;k<keep.length;k++)out.push(...keep[0],...keep[k-1],...keep[k]);
   inside=next;
  }
 }
 const mesh={...geometry,v:new Float32Array(out)};
 return {geometry:mesh,data,spatial:Y.Visibility.prepare(data,mesh),count:1};
}
// Each affected instance is a unit cube in the wing's native frame. Work
// in its own axes so the pieces share faces and retain their materials.
function carve(row,cut){
 const [u,v]=local(row[12],row[14]);
 const us=[-c*row[0]+s*row[2],-c*row[8]+s*row[10]];
 const vs=[s*row[0]+c*row[2],s*row[8]+c*row[10]];
 const iu=Math.abs(us[0])>Math.abs(us[1])?0:1,iv=1-iu;
 const axes=[[iu*8,u,us[iu]],[iv*8,v,vs[iv]],[4,row[13],row[5]]];
 const spans=axes.map(([,mid,step],j)=>{
  const lo=(cut[j][0]-mid)/step,hi=(cut[j][1]-mid)/step;
  return [Math.max(-.5,Math.min(lo,hi)),Math.min(.5,Math.max(lo,hi))];
 });
 if(spans.some(([lo,hi])=>!(hi-lo>.000001)))return null;
 const pieces=[],left=[[-.5,.5],[-.5,.5],[-.5,.5]];
 function save(){
  const r=new Float32Array(row);
  for(let j=0;j<3;j++){const [lo,hi]=left[j],a=axes[j][0];
   for(let k=0;k<3;k++){r[12+k]+=row[a+k]*(lo+hi)/2;r[a+k]*=hi-lo;}
  }
  pieces.push(r);
 }
 for(const j of [2,0,1]){
  const [lo,hi]=spans[j];
  if(lo>-.499999){left[j]=[-.5,lo];save();}
  if(hi<.499999){left[j]=[hi,.5];save();}
  left[j]=spans[j];
 }
 return pieces;
}
const solidCut=[[-.35,depth],[-halfWidth-.02,halfWidth+.02],[lower,head+.035]];
const detailCut=[[-.50,depth+.60],[-halfWidth-.02,halfWidth+.02],[lower,head+.08]];
// The tiled east end beside the south jamb has a pair of small vents in
// the street photographs; the original window ribbon crossed this surface.
const ventCut=[[-.5,.15],[halfWidth,9.65],[lower,3.35]];
function fit(key,data,spatial,geometry){
 if(key===shell){
  if(data.length!==28||data[21]!==26)throw Error('Review Science Two stepped-wing registration');
  return cutShell(data,geometry);
 }
 if(!boxes.has(key))return null;
 const solid=key==='v19-pale-tile-body'||key==='v19-ground-plinth';
 const revised=new Map();
 for(let i=0;i<data.length;i+=28){
  if(data[i+21]!==26)continue;
  const row=data.subarray(i,i+28);
  let parts=carve(row,solid?solidCut:detailCut);
  if(!solid){
   const replacements=(parts||[row]).flatMap(r=>carve(r,ventCut)||[r]);
   if(parts||replacements.length!==1||replacements[0]!==row)parts=replacements;
  }
  if(parts)revised.set(i,parts);
 }
 if(!revised.size)return null;
 let count=data.length/28;for(const parts of revised.values())count+=parts.length-1;
 const out=new Float32Array(count*28),bounds=new Float32Array(count*5);let src=0,dst=0;
 for(const [i,parts] of revised){
  out.set(data.subarray(src,i),dst);bounds.set(spatial.subarray(src/28*5,i/28*5),dst/28*5);
  dst+=i-src;src=i+28;
  for(const r of parts){out.set(r,dst);bounds.set(Y.Visibility.prepare(r,geometry),dst/28*5);dst+=28;}
 }
 out.set(data.subarray(src),dst);bounds.set(spatial.subarray(src/28*5),dst/28*5);
 return {geometry,data:out,spatial:bounds,count};
}
function emit(engine){
 function add(name,g,color,material){engine.add('science2-east-passage-'+name,g,Y.M.identity(),color,[material,26,0,.5]);}
 function p(u,v,h){const [x,z]=point(u,v);return [x,h,z];}
 const floor=new Y.Geo.Geometry(),walls=new Y.Geo.Geometry(),soffit=new Y.Geo.Geometry(),piers=new Y.Geo.Geometry();
 function deck(mesh,a,b,l,r,h,up){
  const q=[p(a,l,h),p(b,l,h),p(b,r,h),p(a,r,h)];
  mesh.quad(...(up?q:q.reverse()));
 }
 // Register both pavement seams to the rendered ground surfaces. The
 // approach is TIN + 0.12 m and the west garden is TIN + 0.02 m.
 // The east half-metre overlaps the end of the original path ribbon.
 const terrain=engine.terrain||Y.CampusTerrain;
 function ground(u,v,offset){
  const q=point(u,v);
  if(terrain?.ready)return terrain.height(...q)+offset-terrain.objectHeight(26,...q);
  // Flat source-scene previews have no TIN or rigid building datum.
  return offset;
 }
 const front=(u,v)=>p(u,v,ground(u,v,u<0 ? .12 : .122));
 const back=(u,v)=>p(u,v,ground(u,v,.02));
 floor.quad(front(-.5,-halfWidth),front(0,-halfWidth),front(0,halfWidth),front(-.5,halfWidth));
 const shoulder=(u,v)=>p(u,v,ground(u,v,.02)+.003);
 floor.quad(front(0,-halfWidth),back(depth,-halfWidth),back(depth,-.40),front(0,-.40));
 floor.quad(front(0,-.40),back(depth,-.40),shoulder(depth,halfWidth),front(0,halfWidth));
 // The last 0.58 m tapers to the notched garden edge. Both triangles
 // share the slightly higher inside corner and meet the garden at grade.
 floor.quad(shoulder(depth,halfWidth),back(depth,-.40),back(18.15,-.40),back(18.15,halfWidth));
 deck(soffit,-.08,depth+.08,-halfWidth-.18,halfWidth+.18,head,false);
 const end=(mesh,u,l,r,lo,hi,east)=>{
  const q=[p(u,l,lo),p(u,r,lo),p(u,r,hi),p(u,l,hi)];mesh.quad(...(east?q.reverse():q));
 };
 for(const side of [-1,1]){
  const v=side*halfWidth,q=[p(-.08,v,ground(-.08,v,.12)-.02),p(depth+.08,v,ground(depth+.08,v,.02)-.02),p(depth+.08,v,head),p(-.08,v,head)];
  walls.quad(...(side>0?q:q.reverse()));
 }
 for(const [u,east] of [[-.08,true],[depth+.08,false]]){
  const jamb=east ? .81 : .24;
  end(piers,u,-halfWidth-jamb,halfWidth+jamb,head,head+.28,east);
  for(const side of [-1,1]){
   const l=side<0?-halfWidth-jamb:halfWidth;
   end(piers,u,l,l+jamb,ground(u,l,east ? .12 : .02)-.02,head,east);
  }
 }
 // Meet the main range in its own plane: its east wall is set 1.75 m
 // behind the front of this wing. The north plaque pier returns to it.
 const north=-halfWidth-.81;
 deck(piers,-.08,1.79,north,-.97,head+.28,true);
 piers.quad(p(-.08,north,head+.28),p(1.79,north,head+.28),
  p(1.79,north,ground(1.79,north,.12)-.03),p(-.08,north,ground(-.08,north,.12)-.03));
 add('floor',floor,'#9e9b90',10);add('walls',walls,'#aca99b',24);
 add('soffit',soffit,'#c3c0b3',24);add('piers',piers,'#e5e5dc',24);
 const vents=new Y.Geo.Geometry(),plaques=new Y.Geo.Geometry();
 // Plain unlettered plates retain the unequal sizes in the oblique views.
 for(const [v,w,mid,h] of [[-3.44,.51,2.27,.66],[-3.44,.51,1.46,.35],[3.42,.55,2.96,.32],[3.42,.55,2.25,.61]]){
  end(plaques,-.092,v-w/2,v+w/2,mid-h/2,mid+h/2,true);
 }
 for(const v of [4.64,6.15])end(vents,-.05,v-.48,v+.48,1.61,2.22,true);
 add('plaques',plaques,'#8d7551',29);add('vents',vents,'#55534a',29);
}
Y.ScienceTwoEastPassage={portal,point,local,floorRing,halfWidth,depth,height,floorY,handles,fit,emit};
})(YY);
