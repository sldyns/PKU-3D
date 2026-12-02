/* Huang Ting Fang east courtyard, September 2013. The two east obliques
 * register against the notch and NE corner of OSM way 444991872. Station
 * 01002200001309200825558275L supplies the short north-facing return.
 * Window axes, reveals and roof projection are photographic fits. */
(function(Y){
'use strict';
const M=Y.M,owner=183,brickTop=14.35;
const yaw=Math.atan2(.393,8.839),c=Math.cos(yaw),s=Math.sin(yaw);
function local(x,z){
 const dx=x-297.274,dz=z-180.020;
 return [c*dx-s*dz,s*dx+c*dz];
}
function point(u,t,y){return [297.274+c*u+s*t,y,180.020-s*u+c*t];}
const northStart=-24.66,northEnd=-7.94,southStart=3.80,southEnd=44.324;
const returnStart=-17.95,northFront=2.085,southFront=2.29;
const shared=new Set(['box','v30-box','recessFrametrue','v30-recessFrametrue']);
// Keep the west-entry, west-facing window and west-eave buckets intact.
// Only the generic footprint, legacy roof skins and their original detail
// rows are candidates for fitting to the continuous roof.
const cutKey=/^(?:s183-cut-|science183-(?:west259|north258)-cut-|v30-clipped-183-scienceTeaching-)/;
const handles=key=>shared.has(key)||cutKey.test(key);
const roofNorth=16.92,roofSouth=17.34,nLow=-25.66,nHigh=-6.45,sLow=2.02,sHigh=44.65;
let grid;
function roofGrid(){
 if(grid)return grid;
 const roof=Y.ScienceTeachingRoof;
 const axis=(values,extra)=>[...new Set([...values,...extra])].sort((a,b)=>a-b);
 // Cut on both sides of a real seam. The central link is lower than both
 // eaves, and neither the old roof nor its generic top floor may cross its
 // glazing. The same clearance applies in front of the two glass galleries.
 const us=axis(roof.edgesU,[-69,-64,returnStart,-.30,3.45]);
 const ts=axis(roof.edgesT,[nLow,-24.66,-22.39,nHigh,-4.389,sLow,4.457,sHigh,48.10]);
 function clearance(u,t){
  const h=roof.height(u,t);
  if(!Number.isFinite(h))return Infinity;
  const gallery=u>-.30&&t>=nLow&&t<=sHigh||u>returnStart&&t>=nLow&&t< -22.39;
  return gallery?Math.min(h-.075,13.94):h-.075;
 }
 // Step conservatively underneath the visible roof skin. Adjacent cells
 // at the same clearance form one cut; this keeps the large original deck
 // triangles and the long shared parapet rows from fragmenting needlessly.
 const cuts=[],lastBySpan=new Map();
 for(let j=1;j<ts.length;j++){
  let run=null;const row=[];
  for(let i=1;i<us.length;i++){
   const a=us[i-1],b=us[i],l=ts[j-1],r=ts[j],du=Math.min(.0001,(b-a)/4),dt=Math.min(.0001,(r-l)/4);
   const h=Math.min(...[a+du,b-du,(a+b)/2].flatMap(u=>[l+dt,r-dt,(l+r)/2].map(t=>clearance(u,t))));
   const cap=Math.floor(h*8)/8;
   if(cap>=22.25){run=null;continue;}
   if(run&&run[2][0]===cap&&run[0][1]===a)run[0][1]=b;
   else {run=[[a,b],[l,r],[cap,23.6]];row.push(run);}
  }
  for(const cut of row){
   const signature=cut[0]+','+cut[2][0],previous=lastBySpan.get(signature);
   if(previous&&previous[1][1]===cut[1][0])previous[1][1]=cut[1][1];
   else {cuts.push(cut);lastBySpan.set(signature,cut);}
  }
 }
 grid={cuts};return grid;
}
function split(poly,axis,limit,sign){
 const inside=[],outside=[];let a=poly.at(-1),da=(a[8+axis]-limit)*sign;
 for(const b of poly){
  const db=(b[8+axis]-limit)*sign;
  if(da*db<0){const q=a.map((v,j)=>v+(b[j]-v)*da/(da-db));inside.push(q);outside.push(q);}
  if(db>=0)inside.push(b);
  if(db<=0)outside.push(b);
  a=b;da=db;
 }
 return [inside,outside];
}
function subtract(poly,cut){
 if(cut.some(([a,b],j)=>poly.every(p=>p[8+j]<=a)||poly.every(p=>p[8+j]>=b)))return [poly];
 let inside=poly;const parts=[];
 for(let j=0;j<3;j++)for(const [lim,sign] of [[cut[j][0],1],[cut[j][1],-1]]){
  const [next,outside]=split(inside,j,lim,sign);
  if(next.length<3)return [poly];
  if(outside.length>=3)parts.push(outside);
  inside=next;
 }
 return parts;
}
function cutRoof(rows,geometry){
 if(rows.length!==28||rows[21]!==owner)return null;
 const out=[],src=geometry.v;let changed=false;
 for(let i=0;i<src.length;i+=24){
  const tri=[0,8,16].map(k=>{
   const v=Array.from(src.slice(i+k,i+k+8)),[x,y,z]=M.apply(rows,[...v.slice(0,3),1]);
   return [...v,...local(x,z),y];
  });
  let pieces=[tri];
  const range=[0,1,2].map(j=>[Math.min(...tri.map(v=>v[8+j])),Math.max(...tri.map(v=>v[8+j]))]);
  for(const cut of roofGrid().cuts){
   if(cut.some(([a,b],j)=>range[j][1]<=a||range[j][0]>=b))continue;
   pieces=pieces.flatMap(poly=>subtract(poly,cut));
  }
  if(pieces.length===1&&pieces[0]===tri){out.push(...src.slice(i,i+24));continue;}
  changed=true;
  for(const poly of pieces)for(let j=2;j<poly.length;j++){
   const a=poly[0],b=poly[j-1],d=poly[j];
   if(Math.hypot(...M.cross(M.sub(b.slice(0,3),a.slice(0,3)),M.sub(d.slice(0,3),a.slice(0,3))))<1e-10)continue;
   out.push(...a.slice(0,8),...b.slice(0,8),...d.slice(0,8));
  }
 }
 if(!changed)return null;
 if(!out.length)return {geometry,data:new Float32Array(),spatial:new Float32Array(),count:0};
 const mesh={...geometry,v:new Float32Array(out)};
 return {geometry:mesh,data:rows,spatial:Y.Visibility.prepare(rows,mesh),count:1};
}
function clipStrip(row,axis,center,scale,low,high){
 // Keep the part of the native cuboid along its own long axis. Signed scale
 // accounts for the reversed orientation of some of the old belt courses.
 const p=(low-center)/scale,q=(high-center)/scale;
 const a=Math.max(-.5,Math.min(p,q)),b=Math.min(.5,Math.max(p,q));
 if(b<=a)return [];
 if(a<=-.5&&b>=.5)return;
 const r=row.slice();
 for(let j=0;j<3;j++){r[12+j]+=row[axis+j]*(a+b)/2;r[axis+j]*=b-a;}
 return [r];
}
function trimUpper(row){
 const [u,t]=local(row[12],row[14]),xYaw=c*row[0]-s*row[2];
 const ix=Math.abs(xYaw)>=Math.abs(s*row[0]+c*row[2])?0:8,iz=8-ix;
 const du=c*row[ix]-s*row[ix+2],dt=s*row[iz]+c*row[iz+2],height=row[5],y=row[13];
 const u0=u-Math.abs(du)/2,u1=u+Math.abs(du)/2,t0=t-Math.abs(dt)/2,t1=t+Math.abs(dt)/2;
 if(height<=0)return;
 const cuts=roofGrid().cuts.filter(cut=>u1>cut[0][0]&&u0<cut[0][1]&&t1>cut[1][0]&&t0<cut[1][1]&&y+height/2>cut[2][0]);
 if(!cuts.length)return;
 const edges=(lo,hi,all)=>[lo,...[...new Set(all.filter(v=>v>lo&&v<hi))].sort((a,b)=>a-b),hi];
 const xs=edges(u0,u1,cuts.flatMap(c=>c[0])),pieces=[];
 for(let i=1;i<xs.length;i++){
  const a=xs[i-1],b=xs[i],x=(a+b)/2,spans=cuts.filter(c=>x>c[0][0]&&x<c[0][1]);
  const zs=edges(t0,t1,spans.flatMap(c=>c[1]));
  for(let j=1;j<zs.length;j++){
   const l=zs[j-1],r=zs[j],z=(l+r)/2;
   const cut=spans.find(q=>z>=q[1][0]&&z<=q[1][1]);
   const lo=y-height/2,hi=cut?Math.min(y+height/2,cut[2][0]):y+height/2;
   if(hi-lo<.002)continue;
   const q=row.slice();
   for(let k=0;k<3;k++){
    q[12+k]+=row[ix+k]*(x-u)/du+row[iz+k]*(z-t)/dt;
    q[ix+k]*=(b-a)/Math.abs(du);q[iz+k]*=(r-l)/Math.abs(dt);
   }
   q[5]=hi-lo;q[13]=(hi+lo)/2;pieces.push(q);
  }
 }
 return pieces;
}
function fitDetail(row){
 const [u,t]=local(row[12],row[14]),y=row[13];
 const width=Math.hypot(row[0],row[2]),depth=Math.hypot(row[8],row[10]);
 const axis=width>=depth?0:8,du=c*row[axis]-s*row[axis+2],dt=s*row[axis]+c*row[axis+2];
 const east=Math.abs(dt)>Math.abs(du);
 if(east&&u>1.28&&u<2.24&&((t< -4.387&&t>=-24.41)||(t>4.45&&t<=southEnd)))return [];
 if(!east&&t< -23.84&&t> -24.58&&u+Math.abs(du)/2>returnStart){
  if(Math.abs(du)>45){
   const remaining=clipStrip(row,axis,u,du,-100,returnStart);
   if(remaining)return remaining.flatMap(r=>trimUpper(r)||[r]);
  }
  if(u>=returnStart)return [];
 }
 // Cut shared upper boxes in their native horizontal axes. A partly cut
 // belt or deck becomes a set of shorter cuboids with the original material.
 if(y+row[5]*.5<13.75)return;
 return trimUpper(row);
}
function fit(key,rows,bounds,geometry){
 if(cutKey.test(key))return cutRoof(rows,geometry);
 if(!shared.has(key))return null;
 const edits=[];
 for(let i=0;i<rows.length;i+=28){
  if(rows[i+21]!==owner)continue;
  const parts=fitDetail(rows.subarray(i,i+28));
  if(parts)edits.push([i,parts]);
 }
 if(!edits.length)return null;
 const count=rows.length/28+edits.reduce((n,[,parts])=>n+parts.length-1,0);
 const data=new Float32Array(count*28),spatial=new Float32Array(count*5);
 let dest=0,src=0;
 for(const [i,parts] of edits){
  data.set(rows.subarray(src,i),dest);spatial.set(bounds.subarray(src/28*5,i/28*5),dest/28*5);
  dest+=i-src;src=i+28;
  for(const r of parts){data.set(r,dest);spatial.set(Y.Visibility.prepare(r,geometry),dest/28*5);dest+=28;}
 }
 data.set(rows.subarray(src),dest);spatial.set(bounds.subarray(src/28*5),dest/28*5);
 return {geometry,data,spatial,count};
}
const walls=[
 {start:northStart,end:northEnd,front:northFront,
  openings:[[-20.44,.61],[-19.10,.62],[-16.33,1.89,'continuous'],[-13.46,.62],[-12.08,.62]],
  posts:[-23.62,-17.55,-11.05],lights:[6,6]},
 {start:southStart,end:southEnd,front:southFront,
  openings:[[4.86,.48,'slit'],...Array.from({length:8},(_,i)=>[8.27+i*3.48,2.12]),[35.52,.49,'slit']],
  posts:[4.0,8.18,14.54,21.29,28.15,35.68],lights:[6,0,0,0,0]},
 {start:returnStart,end:northFront,front:-northStart,turn:true,
  openings:[[-15.68,2.64],[-11.74,2.64],[-7.80,2.64],[-3.86,2.64],[.02,.54,'slit']],
  posts:[-14.54,-6.37,1.045],lights:[6,6]}
];
function emit(engine){
 const parts=new Map(),colors={brick:['#b3a99c',18],glass:['#43545d',28],
  sky:['#657886',28],sash:['#3c4346',29],spandrel:['#414843',29],
  eave:['#c5c2b3',24],fascia:['#69716d',29],gallery:['#47545b',28]};
 function quad(name,a,b,c,d){
  if(!parts.has(name))parts.set(name,new Y.Geo.Geometry());
  parts.get(name).quad(a,b,c,d);
 }
 for(const field of walls){
  const {start,end,turn,front,posts}=field,roof=field===walls[1]?roofSouth:roofNorth;
  const p=(a,y,offset=0)=>turn?point(a,-front-offset,y):point(front+offset,a,y);
  const face=(name,a,b,lo,hi,d=0)=>quad(name,p(b,lo,d),p(a,lo,d),p(a,hi,d),p(b,hi,d));
  const ledge=(name,a,b,y,inset,out,up)=>{
   const q=[p(a,y,inset),p(a,y,out),p(b,y,out),p(b,y,inset)];
   quad(name,...(up?q.reverse():q));
  };
  const side=(name,a,lo,hi,back,fore,right)=>{
   const q=[p(a,lo,back),p(a,lo,fore),p(a,hi,fore),p(a,hi,back)];
   quad(name,...(right?q:q.reverse()));
  };
  // All three walls are drawn in the same clockwise perimeter direction.
  // Independent upper lights are separated from the long lower windows by
  // a masonry spandrel. The wide central opening on the short wing is continuous.
  function window(a,b,lo,hi,type,upper){
   const back=-.215;
   side('brick',a,lo,hi,back,0,true);side('brick',b,lo,hi,back,0,false);
   ledge('brick',a,b,lo,back,0,true);ledge('brick',a,b,hi,back,0,false);
   const rail=(y,h)=>face('sash',a,b,y-h/2,y+h/2,back+.024);
   const tall=hi-lo>5;
   if(tall){
    face('glass',a,b,lo,4.12,back);face('spandrel',a,b,4.12,5.52,back);
    face('sky',a,b,5.52,hi,back);
    for(const y of [2.06,4.11,5.52,6.19,8.1,10.68,12.03])if(y>lo&&y<hi)rail(y,.073);
   }else face('sky',a,b,lo,hi,back);
   // The north obliques resolve propped-out awning lights in both
   // pairs of slits and in the left half of the broad continuous strip.
   const awning=field===walls[0]||field===walls[1]&&Math.abs((a+b)/2-8.27)<.02&&!upper;
   if(awning){
    const bottom=upper?lo+.10:6.22,head=upper?hi-.23:8.13;
    const left=type==='continuous'?(a+b)/2:a+.06,right=b-.06;
    quad('sky',p(right,bottom,.105),p(left,bottom,.105),p(left,head,back+.034),p(right,head,back+.034));
    quad('sash',p(right,bottom-.052,.106),p(left,bottom-.052,.106),p(left,bottom,.106),p(right,bottom,.106));
   }
   for(const x of [a+.028,b-.028])face('sash',x-.028,x+.028,lo,hi,back+.02);
   rail(lo+.034,.068);rail(hi-.034,.068);
   if(b-a>1.2){
    if(upper&&turn){for(const x of [a+.23*(b-a),a+.77*(b-a)])face('sash',x-.031,x+.031,lo,hi,back+.026);}
    else face('sash',(a+b)/2-.033,(a+b)/2+.033,lo,hi,back+.026);
   }
  }
  let left=start;
  for(const [mid,width,type] of field.openings){
   const a=mid-width/2,b=mid+width/2,lo=.43,hi=12.89;
   face('brick',left,a,.02,brickTop);face('brick',a,b,.02,lo);face('brick',a,b,hi,brickTop);
   if(type==='slit'||type==='continuous')window(a,b,lo,hi,type,false);
   else{
    face('brick',a,b,9.06,10.66);window(a,b,lo,9.06,type,false);window(a,b,10.66,hi,type,true);
   }
   left=b;
  }
  face('brick',left,end,.02,brickTop);
  // The entry owns the short returns at the two central jambs.
  if(field===walls[1]){
   side('brick',end,.02,brickTop,1.98-front,0,true);
  }
  if(turn)side('brick',start,.02,brickTop,-.34,0,false);
  const glass=-1.04,top=roof-.26,inner=-2.25;
  // At the NE corner the gallery and roof turn at their actual offset.
  // The north strip stops at the east strip's inner face to avoid overlapping caps.
  const joint=field===walls[0],outer=field===walls[1] ? .76 : 1.0;
  const a=joint?start-glass:start,b=turn?end+glass:end;
  face('gallery',a,b,brickTop,top,glass);
  for(const x of posts){
   const l=Math.max(a,x-.17),r=Math.min(b,x+.17);
   if(r<=l)continue;
   face('eave',l,r,brickTop,top,glass+.19);
   side('eave',l,brickTop,top,glass,glass+.19,false);
   side('eave',r,brickTop,top,glass,glass+.19,true);
  }
  for(let i=0;i<field.lights.length;i++)for(let k=1;k<field.lights[i];k++){
   const x=posts[i]+(posts[i+1]-posts[i])*k/field.lights[i];
   face('sash',x-.035,x+.035,brickTop,top,glass+.032);
  }
  face('sash',a,b,15.66,15.73,glass+.036);
  ledge('eave',start,turn?end+inner:end,brickTop+.016,inner,0,true);
  // The ground and gallery glass both face out. These closing returns are
  // plain where only the end of the facade is visible.
  if(!joint)side('brick',a,brickTop,top,inner,glass,false);
  if(!turn)side('brick',b,brickTop,top,inner,glass,true);
  const capA=joint?nLow:field===walls[1]?sLow:start-.30,capB=turn?end+inner:joint?nHigh:sHigh;
  ledge('eave',capA,capB,top,inner,outer,false);
  face('eave',capA,capB,top,roof,outer);
  face('fascia',capA,capB,roof-.08,roof+.004,outer+.012);
  side('eave',capA,top,roof,inner,outer,false);side('eave',capB,top,roof,inner,outer,true);
  // Connect the strip to the lower retained roof beyond the recessed glass.
  face('brick',capA,capB,brickTop,top,inner);
 }
 // Beyond the photographed four broad return bays the original north
 // wall stays in front. A recessed glass backing closes the visible slot
 // beneath the continuous north eave, including where the old parapet ends.
 const westCorner=-66.58,back=-23.62;
 const joints=[westCorner,...Y.ScienceTeachingRoof.edgesU.filter(u=>u>westCorner&&u<returnStart),returnStart]
  .sort((a,b)=>a-b);
 for(let j=1;j<joints.length;j++){
  const a=joints[j-1],b=joints[j];
  const underside=u=>Y.ScienceTeachingRoof.height(u,nLow+.001)-.20;
  const lh=underside(a),rh=underside(b);
  quad('gallery',point(b,back,brickTop),point(a,back,brickTop),point(a,back,lh),point(b,back,rh));
  quad('eave',point(a,nLow,lh),point(a,back,lh),point(b,back,rh),point(b,nLow,rh));
 }
 for(const [name,g] of parts){
  const [color,material]=colors[name];engine.add('science-teaching-east-wings-'+name,g,M.identity(),color,[material,owner,0,.5]);
 }
}
Y.ScienceTeachingEastWings={handles,fit,emit,local,point,northStart,northFront,southEnd,southFront};
})(YY);
