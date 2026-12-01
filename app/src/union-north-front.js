/* North front of the union Xiaobailou. The April 2025 Yannan walk
 * (BV1UNdzYMEwF, 08:36–08:54) shows both ends of the elevation, the
 * offset doorway and the start of the projecting upper wall. Tree-covered
 * bays have been left plain. Dimensions are photographic fits to the
 * existing roof, including the shallow relief below its northern edge. */
(function(Y){
'use strict';
const id=1339,prefix='union-north-',east=-139.57,north=474.74,width=29.18;
const entry=23.53,halfDoor=.81,landing=.225,doorDepth=.125,front=.90;
const area={pickId:id,ring:[
 [east-entry-halfDoor,north+.01],[east-entry+halfDoor,north+.01],
 [east-entry+halfDoor,north-front],[east-entry-halfDoor,north-front],[east-entry-halfDoor,north+.01]
]};
function emit(engine){
 const G=Y.Geo,groups=new Map(),cube=G.box().v;
 // u increases westwards (to the right in the photograph), d northwards.
 const matrix=Y.M.transform([east,0,north],[1,1,1],Math.PI);
 function mesh(key){
  if(!groups.has(key))groups.set(key,new G.Geometry());
  return groups.get(key);
 }
 function face(key,l,r,b,t,d){
  mesh(key).quad([l,b,d],[r,b,d],[r,t,d],[l,t,d]);
 }
 function box(key,l,r,b,t,back,d){
  const g=mesh(key);
  for(let i=0;i<cube.length;i+=8){
   g.vertex([l+(cube[i]+.5)*(r-l),b+(cube[i+1]+.5)*(t-b),back+(cube[i+2]+.5)*(d-back)],
    cube.slice(i+3,i+6),cube.slice(i+6,i+8));
  }
 }
 function reveal(l,r,b,t,d,back){
  const wall=mesh('plaster');
  wall.quad([l,b,d],[l,b,back],[l,t,back],[l,t,d]);
  wall.quad([r,b,back],[r,b,d],[r,t,d],[r,t,back]);
  wall.quad([l,t,back],[r,t,back],[r,t,d],[l,t,d]);
  wall.quad([l,b,d],[r,b,d],[r,b,back],[l,b,back]);
 }
 // Collectively the openings leave continuous solid spandrels between
 // levels, including a clear head and jambs around the lower doorway.
 function band(l,r,b,t,d,openings){
  const cuts=[...new Set([b,t,...openings.flatMap(o=>[o.b,o.t])])].sort((a,c)=>a-c);
  for(let k=1;k<cuts.length;k++){
   const y=cuts[k-1],h=cuts[k];let last=l;
   for(const o of openings){
    if(o.b>=h||o.t<=y)continue;
    if(o.l>last)face('plaster',last,o.l,y,h,d);
    last=o.r;
   }
   if(last<r)face('plaster',last,r,y,h,d);
  }
 }
 function windowAt(u,w,b,t,lights,transom,d){
  const l=u-w/2,r=u+w/2,back=d-.064,frame=back+.016;
  reveal(l,r,b,t,d,back);
  face('glass',l,r,b,t,back);
  // Painted frames lie inside the reveal, with a single unbroken
  // transom above the two- or three-light sash in the upper storey.
  const bar=.045;
  face('sash',l,l+bar,b,t,frame);face('sash',r-bar,r,b,t,frame);
  face('sash',l+bar,r-bar,b,b+bar,frame);face('sash',l+bar,r-bar,t-bar,t,frame);
  const head=transom?t-.43:t-bar;
  if(transom)face('sash',l+bar,r-bar,head-.025,head+.025,frame);
  for(let i=1;i<lights;i++){
   const x=l+w*i/lights;face('sash',x-.021,x+.021,b+bar,head-(transom?.025:0),frame);
  }
  return {l,r,b,t};
 }
 const corner=-.155,ledgeStart=5.72,soffit=2.98,eaves=6.70;
 const eastWall=.155,lower=.103,upper=.286;
 const upperWindows=(items,d)=>items.map(([u,w,n])=>windowAt(u,w,4.29,5.88,n,true,d));
 const lowerWindows=(items,d)=>items.map(([u,w,n])=>windowAt(u,w,1.90,2.61,n,false,d));
 const eastUpper=upperWindows([[1.70,1.17,2],[3.89,.99,2]],eastWall);
 const westUpper=upperWindows([[7.68,1.32,2],[9.48,1.68,3],[11.69,1.71,3],[14.03,1.63,3],
  [23.51,1.72,3],[26.71,1.85,3]],upper);
 const eastLower=lowerWindows([[4.03,.89,2]],eastWall);
 const westLower=lowerWindows([[6.89,1.72,3],[9.71,1.75,3],[12.40,1.73,3],
  [15.30,1.65,3],[27.08,.68,1]],lower);
 const door={l:entry-halfDoor,r:entry+halfDoor,b:.58,t:2.55};
 westLower.splice(westLower.length-1,0,door);
 band(corner,ledgeStart,.58,soffit,eastWall,eastLower);
 band(corner,ledgeStart,soffit,eaves,eastWall,eastUpper);
 band(ledgeStart,width,.58,soffit,lower,westLower);
 band(ledgeStart,width,soffit,eaves,upper,westUpper);
 const plaster=mesh('plaster');
 function end(u,b,t,d,back,left){
  const a=[u,b,d],c=[u,t,back],p=[u,b,back],q=[u,t,d];
  if(left)plaster.quad(p,a,q,c);else plaster.quad(a,p,c,q);
 }
 end(corner,.58,eaves,eastWall,0,true);end(width,.58,soffit,lower,0,false);
 end(width,soffit,eaves,upper,0,false);
 end(ledgeStart,soffit,eaves,upper,eastWall,true);
 end(ledgeStart,.58,soffit,eastWall,lower,false);
 plaster.quad([ledgeStart,soffit,lower],[width,soffit,lower],[width,soffit,upper],[ledgeStart,soffit,upper]);
 for(const [l,r] of [[-.174,door.l],[door.r,width]])
  box('plinth',l,r,.002,.58,.001,.174);
 // The door itself sits forward of the old building's projecting base.
 // Its deep dark surround is visible beneath the upper-floor projection.
 const trim=.069;
 box('jambs',door.l,door.l+trim,landing,door.t,.075,.158);
 box('jambs',door.r-trim,door.r,landing,door.t,.075,.158);
 box('jambs',door.l+trim,door.r-trim,door.t-trim,door.t,.075,.158);
 face('door',door.l,door.r,landing,door.t,doorDepth);
 face('jambs',entry-.014,entry+.014,landing,door.t-trim,doorDepth+.003);
 box('threshold',entry-1.225,entry+1.225,-.02,landing,-.01,front);
 // Pair of condenser fans visible below the narrow lower window strip.
 for(const u of [12.37,13.18]){
  box('sash',u-.37,u+.37,1.25,1.79,lower,lower+.265);
  const g=mesh('plinth'),depth=lower+.267,c=[u-.035,1.52,depth];
  for(let i=0;i<16;i++){
   const Pt=j=>[c[0]+.193*Math.cos(j*Math.PI/8),c[1]+.193*Math.sin(j*Math.PI/8),depth];
   g.tri(c,Pt(i),Pt(i+1));
  }
  for(const dy of [-.10,0,.10])face('sash',u-.194,u+.124,1.512+dy,1.526+dy,depth+.003);
 }
 const materials={plaster:['#e4e0d3',24],plinth:['#585752',10],sash:['#d5d4ca',24],
  glass:['#465457',5],door:['#483e35',20],jambs:['#5b5348',20],threshold:['#bdb7a7',10]};
 for(const [key,g] of groups){
  const [color,mat]=materials[key];engine.add(prefix+key,g,matrix,color,[mat,id,0,0]);
 }
}
function collect(key,geometry,rows,Y,court,wall,paving){
 const step=key===prefix+'threshold';
 if(!step&&key!==prefix+'door')return;
 const verts=geometry().v;
 for(let i=0;i<rows.length;i+=28){
  const m=rows.subarray(i,i+16);
  for(let j=0;j<verts.length;j+=24){
   if(step&&verts[j+4]<.999)continue;
   const tri=[0,8,16].map(k=>Y.M.apply(m,[verts[j+k],verts[j+k+1],verts[j+k+2],1]).slice(0,3));
   if(step){court(id,tri);paving(tri);}else wall(id,tri);
  }
 }
}
Y.UnionNorthFront={emit,area,collect};
})(YY);
