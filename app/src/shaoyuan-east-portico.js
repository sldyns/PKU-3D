/* East portico of Shaoyuan 7. The frontal completion photograph separates the
   southern opening from the plaque screen. The oblique view shows the return
   grille and the curved driveway reaching the sheltered glass entrance. */
(function(Y){
'use strict';
const M=Y.M,G=Y.Geo,prefix='shaoyuan125-south-',level=.475,outer=-17,inner=-8,segments=12;
// The straight five-bay range is north of the octagonal restaurant wing.
const scale=.70,wall=[-324.1845,298.894],north=[-.03835699,-.99926410],east=[.99926410,-.03835699];
function world([u,v]){
 const n=1+scale*u,e=9.4+scale*(v-3.1);
 return [wall[0]+n*north[0]+e*east[0],wall[1]+n*north[1]+e*east[1]];
}
function local([x,z]){
 const a=x-wall[0],b=z-wall[1];
 return [(a*north[0]+b*north[1]-1)/scale,(a*east[0]+b*east[1]-9.4)/scale+3.1];
}
const origin=world([0,0]),yaw=Math.atan2(east[0],east[1]);
const frame=M.transform([origin[0],0,origin[1]],[scale,1,scale],yaw);
const oldFrame=M.transform([-320.2,0,324],[1,1,1],Math.PI/2),oldInverse=M.inverse(oldFrame);
const relocate=M.multiply(frame,oldInverse),screen='shaoyuan125-entry164-',fret='shaoyuan7-125-fretwork';
const screenKeys=new Set([fret,...['stone-screen','screen-grille','door-frame','pulls','glass','return','floor','north-ramp',
 'cut-1','cut-2','cut-3','cut-5','cut-6'].map(k=>screen+k)]);
const treadSetback=.80,head=4.14,doorV=-9.70,eave={left:-8.50,right:5.56,back:doorV-.55,front:3.64,top:4.83};
const piers=[[-1.29,-.71],[.20,1.20],[2.19,3.60],[4.26,5.48]];
const gaps=piers.slice(1).map((p,i)=>[piers[i][1],p[0]]);
const limits=[[-8,doorV-.10],[-1.29,doorV-.10]];
function addBox(mesh,x,y,z,w,h,d){
 const g=G.box();for(let i=0;i<g.v.length;i+=8)mesh.v.push(x+g.v[i]*w,y+g.v[i+1]*h,z+g.v[i+2]*d,...g.v.slice(i+3,i+8));
}
function face(g,a,b,c,d){
 if(M.cross(M.sub(b,a),M.sub(c,a))[1]<0)g.quad(d,c,b,a);else g.quad(a,b,c,d);
}
function lane(t){
 const x=outer+(inner-outer)*t,bend=(1-t)*(1-t);
 return [x,-2.18+3.68*bend,1.12+4.38*bend];
}
function ring(){
 const low=[],high=[];
 for(let j=0;j<=segments;j++){const [x,a,b]=lane(j/segments);low.push([x,a]);high.push([x,b]);}
 return [...limits,[-1.29,3.41],[3.89,3.41],[3.89,doorV-.10],[9.9,doorV-.10],[9.9,6.5],[8.5,6.5],[8.5,5.52-treadSetback],[-8.5,5.52-treadSetback],[-8.5,3.41],[-8,3.41],
  ...high.reverse(),...low,[-8,-2.18]];
}
// Surveyed corners of the straight eastern range and its north chamfer. The
// western and southern returns of this upper roof are fitted to the image.
const rangeOutline=[[-343.486,279.596],[-329.428,279.185],[-324.765,283.771],[-323.604,314.017],[-342.18,314.53],[-343.486,279.596]];
const roofLevel=14.78,upperY=11.48,windowCentres=[-11.58,-5.82,-.04,5.72,11.49];
const wallPoint=(u,e)=>[wall[0]+u*north[0]+e*east[0],wall[1]+u*north[1]+e*east[1]];
function fitRangeRow(r,i){
 const x=r[i+12],z=r[i+14],h=r[i+13],mat=r[i+20],a=x-wall[0],b=z-wall[1];
 const u=a*north[0]+b*north[1],e=a*east[0]+b*east[1];
 if(z<277||z>316||x< -345||x> -322)return false;
 if(h>12.4&&h<12.8&&(mat===24||mat===29)&&M.pointInPoly([x,z],rangeOutline)){
  r[i+13]+=roofLevel-12.82;return true;
 }
 if(Math.abs(u)>15.15||e<.055||e>.23||h<9.38||h>11.05||![24,28,29].includes(mat))return false;
 const spacing=Math.hypot(1.161,30.246)/5,j=Math.round(u/spacing)+2;
 if(j<0||j>4)return false;
 const source=(j-2)*spacing,offset=u-source,target=windowCentres[j];
 if(Math.abs(offset)>1.24)return false;
 let along=target+offset,lift=upperY-10.635333;
 const height=r[i+5],w=Math.hypot(r[i],r[i+2]);
 if(mat===29&&Math.abs(w-.06)<.002&&Math.abs(height-2.25)<.002){
  along=target+Math.sign(offset)*4.7/3;
 }else if(mat===29&&Math.abs(w-4.7)<.002&&Math.abs(height-.055)<.002){
  // The source bar crossed every pane. The photograph has two short rails,
  // each in one casement. Reuse this bar for the first, emit the other below.
  along=target-4.7/4;r[i]*=1/6;r[i+2]*=1/6;
 }
 const p=wallPoint(along,e);
 r[i+12]=p[0];r[i+14]=p[1];r[i+13]+=lift;return true;
}
// The January 2026 image resolves three separate granite-bound beds. Their
// four points follow the actual edge directions; leave the two gaps open.
const beds=[
 [[21.96,6.36],[23.99,12.99],[10.95,12.82],[10.87,6.26]],
 [[9.57,6.21],[9.63,13.09],[-6.35,13.13],[-6.40,5.93]],
 [[-7.39,6.22],[-7.00,13.11],[-20.73,13.89],[-19.14,6.42]]
];
let road=null;
function kerb(u){
 road??=Y.CAMPUS.features.find(f=>f.properties.id==='way/240825492');
 const p=world([u,0]),line=road.geometry.coordinates;
 for(let i=1;i<line.length;i++){
  const a=line[i-1],b=line[i],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
  if(!len)continue;
  const sign=dz<0?-1:1,kx=a[0]-sign*dz/len*road.properties.width/2,kz=a[1]+sign*dx/len*road.properties.width/2;
  const det=east[0]*dz-east[1]*dx;
  if(Math.abs(det)<.0001)continue;
  const d=((kx-p[0])*dz-(kz-p[1])*dx)/det,t=((kx-p[0])*east[1]-(kz-p[1])*east[0])/det;
  if(t>=0&&t<=1&&d>0&&d<40)return d/scale;
 }
 throw Error('Shaoyuan Road no longer spans the portico');
}
function forecourtBed(u,v){
 return .04+.08*M.clamp((v-13)/(kerb(u)-13),0,1);
}
function forecourtBoundary(){
 const loop=[[-23.5,1.35],[-17,1.35],[-17,5.5]];
 for(let i=1;i<=segments;i++){const [u,,v]=lane(i/segments);loop.push([u,v]);}
 loop.push([-8,3.41],[9.9,3.41],[9.9,1.65],[25,1.65]);
 for(const u of [25,12,0,-12,-23.5])loop.push([u,kerb(u)]);
 return loop;
}
function forecourtHeight(u,v){
 if(!M.pointInPoly([u,v],forecourtBoundary())||beds.some(r=>M.pointInPoly([u,v],r)))return null;
 return forecourtBed(u,v);
}
function emitCourt(engine){
 const paving=new G.Geometry(),stone=new G.Geometry(),lawn=new G.Geometry(),outer=forecourtBoundary();
 const closed=r=>[...r,r[0]];
 const point=([u,v],lift=0)=>{const [x,z]=world([u,v]);return [x,forecourtBed(u,v)+lift,z];};
 function sheet(mesh,rings,lift=0){
  const triangles=Y.Footprints.capTriangles(rings.map(closed));
  for(const t of triangles){const [a,b,c]=t.map(q=>point(q,lift));mesh.tri(a,b,c);}
 }
 sheet(paving,[outer,...beds]);
 for(const bed of beds){
  const inset=bed.map((p,i)=>{const prev=bed[(i+3)%4],next=bed[(i+1)%4],a=M.norm([prev[0]-p[0],0,prev[1]-p[1]]),b=M.norm([next[0]-p[0],0,next[1]-p[1]]);
   const k=.14/scale/(1+M.dot(a,b));return [p[0]+k*(a[0]+b[0]),p[1]+k*(a[2]+b[2])];});
  sheet(stone,[bed,inset],.27);sheet(lawn,[inset],.245);
  for(let i=0;i<4;i++){const a=bed[i],b=bed[(i+1)%4];stone.quad(point(a),point(b),point(b,.27),point(a,.27));}
 }
 engine.add('site-walk-shaoyuan-paving',paving,M.identity(),'#c1bfb6',[55,125,0,0]);
 engine.add('site-walk-shaoyuan-bed-stone',stone,M.identity(),'#494947',[24,125,0,0]);
 engine.add('site-walk-shaoyuan-bed-lawn',lawn,M.identity(),'#77845d',[0,125,0,0]);
 return paving;
}

// Both metal characters retain the existing glyph atlas and square strokes.
// Split the blank between them to fit the spacing without stretching the ink.
const roofUV=[.125,.65625,.125,.03125];
function roofCharacter(index){
 const p=wallPoint(index===0?-3.07:4.20,.08);
 const matrix=M.transform([p[0],roofLevel+.75,p[1]],[5.94,2.97,1],yaw);
 const uv=[roofUV[0]+index*roofUV[2]/2,roofUV[1],roofUV[2]/2,roofUV[3]];
 return {matrix,uv};
}
function emitRange(engine){
 const roof={type:'Polygon',coordinates:[rangeOutline]},identity=M.identity();
 const second=roofCharacter(1);
 engine.add('shaoyuan125-range-roof-yuan',G.plane(),second.matrix,'#ffffff',[8,125,0,.85],second.uv);
 const add=(k,g,m,color,mat)=>engine.add('shaoyuan125-range-'+k,g,m,color,[mat,125,0,.7]);
 add('upper-wall',Y.Footprints.walls(roof,12.20,roofLevel),identity,'#d2cbb6',24);
 add('roof',Y.Footprints.surface(roof,roofLevel),identity,'#909b91',22);
 const mullions=new G.Geometry();
 for(const u of windowCentres){
  for(const delta of [-4.7/6,0,4.7/6])addBox(mullions,u+delta,upperY,.175,.06,2.25,.055);
  addBox(mullions,u+4.7/4,upperY+.405,.185,4.7/6,.055,.04);
 }
 add('upper-casements',mullions,M.transform([wall[0],0,wall[1]],[1,1,1],yaw),'#d9e0d5',29);
 // Restore the wholly clipped second mullion on the former restaurant wall.
 const mullion=G.box(),transform=M.transform([-320.36536,2.502,317.00540],[.06,2.25,.055],2.356639);
 add('restaurant-mullion',mullion,transform,'#d9e0d5',29);
}

function moveRow(rows,i){
 rows.set(M.multiply(relocate,rows.subarray(i,i+16)),i);
}
function isTread(r,i){
 if(r[i+21]!==125||r[i+20]!==10||Math.abs(r[i+5]-.16)>.001)return -1;
 const width=Math.hypot(r[i],r[i+2]),moved=Math.abs(width-17*scale)<.001;
 if(!moved&&Math.abs(width-17)>.001)return -1;
 const [u,v]=moved?local([r[i+12],r[i+14]]):[324-r[i+14],r[i+12]+320.2],first=5.02-(moved?treadSetback:0),k=Math.round((first-v)/.37);
 return Math.abs(u)<.002&&k>=0&&k<4&&Math.abs(v-first+k*.37)<.002?Math.max(0,k):-1;
}
function isPier(key,r,i){
 return key==='box'&&r[i+21]===125&&r[i+20]===24&&Math.abs(r[i+5]-head)<.002&&
  Math.abs(Math.hypot(r[i],r[i+2])-.58*scale)<.002;
}
function fitRow(key,r,i){
 if(r[i+21]!==125)return false;
 if(key==='plane'&&r[i+20]===8&&Math.abs(r[i+12]+322.5)<.002&&
    Math.abs(r[i+13]-13.95)<.002&&Math.abs(r[i+14]-324)<.002){
  const first=roofCharacter(0);r.set(first.matrix,i);r.set(first.uv,i+24);return true;
 }
 if(key!=='box')return false;
 const mat=r[i+20],u=324-r[i+14],v=r[i+12]+320.2,y=r[i+13],h=r[i+5];
 const near=(a,b)=>Math.abs(a-b)<.002;
 const tread=isTread(r,i);
 if(tread>=0){
  if(!near(Math.hypot(r[i],r[i+2]),17))return false;
  // The apron and the existing level threshold are the two ends of this
  // flight. Read the same campus TIN as the paved approach at its new toe.
  const toe=world([0,5.52-treadSetback+.01]),T=Y.CampusTerrain;
  const bed=T?.ready?T.height(...toe)+.04-T.objectHeight(125,...toe):level-.60;
  r[i+13]=bed+(level-bed)*(tread+1)/4-r[i+5]/2;
  r[i+12]-=treadSetback;moveRow(r,i);return true;
 }
 if(mat===29&&near(u,0)&&near(v,1.8)&&(near(y,4.8)&&near(h,.4)||near(y,5.03)&&near(h,.1))){
  const lip=h<.2,margin=lip?.07:0;
  r[i+2]=-(eave.right-eave.left+2*margin);r[i+8]=eave.front-eave.back+2*margin;
  r[i+12]=-320.2+(eave.back+eave.front)/2;r[i+14]=324-(eave.left+eave.right)/2;
  const bottom=lip?eave.top-.085:head,top=lip?eave.top:eave.top-.07;
  r[i+5]=top-bottom;r[i+13]=(top+bottom)/2;moveRow(r,i);return true;
 }
 if(mat===24&&near(h,4.6)&&near(v,3.10)&&[-8,-3.6,3.6,8].some(x=>near(u,x))){
  if(near(u,-3.6)){r[i+12]=-319.08;r[i+14]=332;}
  if(near(u,3.6))r[i+14]=325;
  r[i+5]=head;r[i+13]=head/2;moveRow(r,i);return true;
 }
 return fitRangeRow(r,i);
}
function fit(key,rows,geometry){
 if(!screenKeys.has(key))return null;
 let g=geometry,data=rows;
 if(key===fret){
  data=new Float32Array(rows);
  for(let i=0;i<data.length;i+=28){
   const u=324-data[i+14];
   if(data[i+21]!==125||Math.abs(Math.abs(u)-5.8)>.001)throw Error('Review the Shaoyuan grille source');
   const m=u<0?M.transform([-8,0,2.11],[1.98/3.82,head/4.6,1],Math.PI/2):
    M.transform([(5.48+7.71)/2,0,3.05],[(7.71-5.48)/3.82,head/4.6,1]);
   data.set(M.multiply(frame,m),i);
  }
 }else if(key.startsWith(screen+'cut-')){
  // Restore the shell and the four window pieces clipped at the old octagonal
  // wing. Its second mullion was wholly removed and is emitted below.
  g=key===screen+'cut-1'?Y.Footprints.walls(Y.CAMPUS.features.find(f=>f.properties.pickId===125).geometry,.25,12.2):G.box();
 }else if(key===screen+'stone-screen'){
  g=new G.Geometry();
  for(const [a,b] of piers.slice(1))addBox(g,(a+b)/2,head/2,3.10,b-a,head,.65);
  data=new Float32Array(rows);moveRow(data,0);
 }else if(key!==screen+'screen-grille'){
  data=new Float32Array(rows);moveRow(data,0);
  if(key===screen+'floor'){
   // This is the actual solid connecting the north ramp to its closed doors.
   g=new G.Geometry();addBox(g,(3.89+9.9)/2,level/2,(doorV-.10+3.41)/2,9.9-3.89,level,3.41-doorV+.10);
  }else if(key!==screen+'north-ramp'){
   g={...geometry,v:new Float32Array(geometry.v)};
   for(let i=0;i<g.v.length;i+=8){g.v[i+2]+=doorV-1.8;if(g.v[i+1]>4.05)g.v[i+1]=4.05+(g.v[i+1]-4.05)*(head-4.05)/.55;}
  }
 }else{
  data=new Float32Array(rows);moveRow(data,0);
  // The source mesh comprises three narrow iron strips, with identical local
  // pattern coordinates in each strip. Expand the original indexed mesh first.
  const v=new Float32Array(geometry.v),left=-3.31,period=6.62/3,slot=.52;
  for(let i=0;i<v.length;i+=8){
   const index=Math.min(2,Math.max(0,Math.floor((v[i]-left+.0001)/period)));
   const [a,b]=gaps[index],f=(v[i]-left-index*period)/slot;
   v[i]=a+(b-a)*f;v[i+1]*=head/4.6;
  }
  g={...geometry,v};
 }
 return {geometry:g,data,count:data.length/28,spatial:Y.Visibility.prepare(data,g)};
}
function emit(engine){
 const floor=new G.Geometry(),doors=new G.Geometry(),glass=new G.Geometry(),back=new G.Geometry(),ramp=new G.Geometry();
 for(let j=1;j<limits.length;j++){
  const [a,z]=limits[j-1],[b,w]=limits[j];face(floor,[a,level,z],[b,level,w],[b,level,3.41],[a,level,3.41]);
 }
 // On the recessed, south-facing diagonal of the mapped front the entrance
 // glazing clears the existing facade and meets the same top stone as the steps.
 const rear=[[-7.64,doorV],[-6.85,doorV],[-4.12,doorV],[-2.82,doorV],[-1.30,doorV]];
 for(let j=1;j<rear.length;j++){
  const [x0,z0]=rear[j-1],[x1,z1]=rear[j],count=j===2?3:2;
  const p=(t,y,off)=>[x0+(x1-x0)*t,y,z0+(z1-z0)*t+off];
  back.quad(p(0,level,-.04),p(1,level,-.04),p(1,head,-.04),p(0,head,-.04));
  glass.quad(p(0,level+.07,.015),p(1,level+.07,.015),p(1,3.83,.015),p(0,3.83,.015));
  for(let k=0;k<=count;k++){
   const [x,y,z]=p(k/count,(level+3.95)/2,.045);addBox(doors,x,y,z,.085,3.95-level,.105);
  }
  for(const [a,b] of [[level,level+.085],[2.08,2.15],[3.79,head]]){
   doors.quad(p(0,a,.09),p(1,a,.09),p(1,b,.09),p(0,b,.09));
  }
 }
 for(let j=0;j<segments;j++){
  const t=j/segments,v=(j+1)/segments,[a,lo,hi]=lane(t),[b,p,q]=lane(v);
  face(ramp,[a,level*t,lo],[a,level*t,hi],[b,level*v,q],[b,level*v,p]);
  for(const [side,next] of [[lo,p],[hi,q]]){
   ramp.quad([a,level*t,side],[b,level*v,next],[b,-.08,next],[a,-.08,side]);
  }
 }
 emitRange(engine);
 const add=(part,g,color,mat)=>engine.add(prefix+part,g,frame,color,[mat,125,0,.7]);
 // The northern photo looks through the end grille to a separate low
 // return canopy. Retain shade and a closed head above the existing north doors.
 addBox(doors,6.92,head+.14,(eave.back+2.15)/2,2.85,.28,2.15-eave.back);
 add('landing',floor,'#c5c4b9',10);add('ramp',ramp,'#c1c3b9',10);add('glass',glass,'#465953',28);
 add('frames',doors,'#624b40',29);add('return',back,'#393b33',24);

}
function fitRamp(key,g,row,height,anchor){
 if(key!==prefix+'ramp')return null;
 const v=new Float32Array(g.v);
 for(let i=0;i<v.length;i+=24){
  for(let j=i;j<i+24;j+=8){
   const t=M.clamp((v[j]-outer)/(inner-outer),0,1),p=world([v[j],v[j+2]]),bed=height(...p)+.04-anchor;
   v[j+1]+=v[j+1]<-.01?bed:(1-t)*bed;
  }
  const edge=j=>[v[i+j]-v[i],v[i+j+1]-v[i+1],v[i+j+2]-v[i+2]];
  const n=M.norm(M.cross(edge(8),edge(16)));
  for(let j=i;j<i+24;j+=8)v.set(n,j+3);
 }
 return {...g,v};
}
function collision(key){
 if(key===prefix+'ramp'||key===prefix+'landing')return 'solid';
 if([prefix+'return',prefix+'glass',prefix+'frames'].includes(key))return 'wall';
 return null;
}
Y.ShaoyuanEastPortico={screenKeys,fit,fitRow,emit,fitRamp,collision,ring,world,local,scale,emitCourt,forecourtHeight,isTread,isPier,moveRow,rampKey:prefix+'ramp',
 approach:{p:world([-2,18.5]),q:world([1.8,3.35]),pitch:.17}};
})(YY);
