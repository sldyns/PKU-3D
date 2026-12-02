/* South Gate Station, PKU's May 2024 opening photograph. Tile ends and painted
 * rafter tips follow the fitted, upturned roof above the street-side plaque. */
(function(Y){'use strict';
const owner=137,yaw=Math.atan2(7.606,222.494),u=-9.05;
const origin=[164.069+u*Math.cos(yaw),0,740.678-u*Math.sin(yaw)];
function roof(x,z){
 const t=(z+.45)/1.5;
 return 4.22-.37*t+.38*Math.pow(x/2.35,6)*t*t*t;
}
// The May 2024 opening photograph shows a narrow sash next to each pier.
// Its open-ended cross sits between two stepped returns. The adjoining broad
// sash has nested rectangular meanders. Lattice proportions are photo fits
// inside the existing west and east panes; further storefronts stay as built.
const frontKey='042-west-annex-facade-18-box',panes=[-14.4,-4.8],co=Math.cos(yaw),si=Math.sin(yaw);
function fitWindowBars(key,rows,spatial,geometry){
 if(key!==frontKey)return null;
 const keep=[];
 for(let i=0;i<rows.length;i+=28){
  const dx=rows[i+12]-origin[0],dz=rows[i+14]-origin[2];
  const along=dx*co-dz*si+u,depth=dx*si+dz*co;
  const bar=rows[i+21]===owner&&rows[i+20]===24&&Math.abs(depth+.235)<.002&&
            Math.abs(Math.hypot(rows[i+8],rows[i+10])-.055)<.002&&panes.some(x=>Math.abs(x-along)<.65);
  if(!bar)keep.push(i);
 }
 if(keep.length===rows.length/28)return null;
 const data=new Float32Array(28*keep.length),bounds=new Float32Array(5*keep.length);
 keep.forEach((i,j)=>{
  data.set(rows.subarray(i,i+28),28*j);
  bounds.set(spatial.subarray(i/28*5,i/28*5+5),5*j);
 });
 return {data,spatial:bounds,geometry,count:keep.length};
}
function emitWindows(engine){
 // Draw one orthogonal sash pattern, then mirror it across the doorway.
 // Integer coordinates below follow the rectified sash, from bottom left.
 const strips=[];
 function bar(x1,y1,x2,y2,w=2){
  const t=w/2;
  strips.push([Math.min(x1,x2)-t,Math.min(y1,y2)-t,Math.max(x1,x2)+t,Math.max(y1,y2)+t]);
 }
 function line(points,w){
  for(let j=1;j<points.length;j++)bar(...points[j-1],...points[j],w);
 }
 const split=133,cx=190,cy=130;
 bar(split,0,split,260,6);
 // Top and bottom lights enclose a thin, returned horizontal rectangle.
 for(const sign of [-1,1]){
  const yy=d=>cy+sign*d;
  bar(split,yy(75),240,yy(75),6);
  line([[split,yy(102)],[149,yy(102)],[149,yy(112)],[228,yy(112)],[228,yy(93)],[149,yy(93)],[149,yy(102)]]);
  bar(228,yy(102),240,yy(102));bar(165,yy(112),165,yy(130));
  bar(214,yy(93),214,yy(75));
  bar(split,yy(59),240,yy(59));
  bar(cx,yy(75),cx,yy(14));
  for(const sx of [-1,1]){
   const xx=d=>cx+sx*d;
   line([[xx(14),yy(75)],[xx(14),yy(42)],[xx(29),yy(42)],[xx(29),cy]]);
   line([[xx(29),yy(42)],[xx(29),yy(30)],[sx<0?split:240,yy(30)]]);
  }
 }
 bar(split,cy,cx-14,cy);bar(cx+14,cy,240,cy);
 // The four corner crossings project a little into the open centre.
 for(const sy of [-1,1]){
  const yy=d=>cy+sy*d;
  bar(cx-7,yy(14),cx+7,yy(14));
  for(const sx of [-1,1]){
   const xx=d=>cx+sx*d;
   bar(xx(7),yy(14),xx(7),yy(4));bar(xx(4),yy(7),xx(14),yy(7));
   bar(xx(14),yy(7),xx(14),cy);
  }
 }
 // The exposed broad panes show nested rectangular returns with short links.
 line([[0,240],[98,240],[98,20],[0,20]]);
 line([[0,218],[76,218],[76,42],[0,42]]);
 line([[0,196],[54,196],[54,64],[0,64]]);
 line([[0,170],[31,170],[31,90],[0,90]]);
 for(const x of [32,78])bar(x,240,x,260);
 bar(53,218,53,240);bar(25,196,25,218);bar(16,170,16,196);
 bar(98,216,split,216);bar(76,184,98,184);bar(54,152,76,152);
 bar(31,119,54,119);bar(54,92,76,92);bar(76,66,98,66);
 bar(98,40,split,40);bar(66,20,66,0);bar(44,42,44,20);
 // Union the rectangles before tessellating so crossing bars have a single
 // front face. Only exposed edges need a side wall against the existing glass.
 const bounded=strips.map(([a,b,c,d])=>[Math.max(a,0),Math.max(b,0),Math.min(c,240),Math.min(d,260)]);
 const coords=(a,b)=>[...new Set(bounded.flatMap(r=>[r[a],r[b]]))].sort((x,y)=>x-y);
 const xs=coords(0,2),ys=coords(1,3);
 const filled=ys.slice(1).map((top,j)=>xs.slice(1).map((right,i)=>
  bounded.some(([a,b,c,d])=>a<right&&c>xs[i]&&b<top&&d>ys[j])));
 const g=new Y.Geo.Geometry(),back=-.256,front=-.21;
 for(const [s,centre] of panes.entries()){
  const side=s===0?1:-1;
  const point=(x,y,z)=>[centre-u+side*(x/240-.5)*1.884,.5+y*2.5/260,z];
  const quad=(a,b,c,d)=>s===0?g.quad(a,b,c,d):g.quad(d,c,b,a);
  // A front rectangle continues across all rows with the same horizontal
  // span. Join collinear side faces too; narrow returns need no hidden faces.
  function spans(length,solid,draw){
   for(let i=0;i<length;i++){
    if(!solid(i))continue;
    const start=i;while(i+1<length&&solid(i+1))i++;
    draw(start,i+1);
   }
  }
  const open=new Map();
  for(let j=0;j<=filled.length;j++){
   const row=filled[j]||[],next=new Set();
   spans(row.length,i=>row[i],(a,b)=>{
    const id=a+':'+b;next.add(id);
    if(!open.has(id))open.set(id,{a,b,start:j});
   });
   for(const [id,{a,b,start}] of open){
    if(next.has(id))continue;
    const l=xs[a],r=xs[b],lo=ys[start],hi=ys[j];
    quad(point(l,lo,front),point(r,lo,front),point(r,hi,front),point(l,hi,front));
    open.delete(id);
   }
   for(const sign of [-1,1]){
    const lower=i=>Boolean(filled[j-1]?.[i]),upper=i=>Boolean(row[i]);
    spans(xs.length-1,i=>sign<0?upper(i)&&!lower(i):lower(i)&&!upper(i),(a,b)=>{
     const l=xs[a],r=xs[b],y=ys[j];
     if(sign<0)quad(point(l,y,back),point(r,y,back),point(r,y,front),point(l,y,front));
     else quad(point(l,y,front),point(r,y,front),point(r,y,back),point(l,y,back));
    });
   }
  }
  for(let i=0;i<xs.length;i++)for(const sign of [-1,1]){
   const left=j=>Boolean(filled[j][i-1]),right=j=>Boolean(filled[j][i]);
   spans(ys.length-1,j=>sign<0?right(j)&&!left(j):left(j)&&!right(j),(a,b)=>{
    const x=xs[i],lo=ys[a],hi=ys[b];
    if(sign<0)quad(point(x,lo,back),point(x,lo,front),point(x,hi,front),point(x,hi,back));
    else quad(point(x,lo,front),point(x,lo,back),point(x,hi,back),point(x,hi,front));
   });
  }
 }
 engine.add('south-gate-station-window-lattice',g,Y.M.transform(origin,[1,1,1],yaw),'#9b3b2d',[24,owner,0,0]);
}

// The full BRTV view shows eleven successive nosings down to the paving.
// Run and rise are fitted against the retained landing and forecourt.
const entryBoxes='042-annex-south-entry-box';
const retiredCheeks=new Set(['042-annex-south-entry-042-step-cheek--1','042-annex-south-entry-042-step-cheek-1']);
function fitEntryStairs(key,rows,spatial,geometry){
 if(key!==entryBoxes&&key!==frontKey&&!retiredCheeks.has(key))return null;
 let datum;
 if(key===frontKey)for(let i=0;i<rows.length;i+=28){
  // Use the retained door glass as a datum in source and terrain-placed rows.
  if(rows[i+21]!==owner||rows[i+20]!==5||Math.abs(rows[i+5]-2.53)>.003)continue;
  const dx=rows[i+12]-origin[0],dz=rows[i+14]-origin[2];
  if(Math.abs(dx*co-dz*si)<.003&&Math.abs(dx*si+dz*co+.95)<.003){datum=rows[i+13]-1.765;break;}
 }
 const keep=[];
 for(let i=0;i<rows.length;i+=28){
  let remove=rows[i+21]===owner&&retiredCheeks.has(key);
  if(rows[i+21]===owner&&key===frontKey){
   // Both original infill blocks finish flush with the landing and lie
   // completely inside it. Their coplanar tops flicker at the doorway.
   const dx=rows[i+12]-origin[0],dz=rows[i+14]-origin[2],z=dx*si+dz*co;
   const depth=Math.hypot(rows[i+8],rows[i+10]),h=rows[i+5];
   remove=Math.abs(rows[i+13]+h/2-datum-.45)<.003&&Math.abs(dx*co-dz*si)<.003&&
    Math.abs(Math.hypot(rows[i],rows[i+2])-2.5)<.003&&
    ((Math.abs(z+.045)<.003&&Math.abs(depth-.09)<.003&&Math.abs(h-.45)<.003)||
     (Math.abs(z+.475)<.003&&Math.abs(depth-.95)<.003&&Math.abs(h-.10)<.003));
  }
  if(rows[i+21]===owner&&key===entryBoxes){
   const dx=rows[i+12]-origin[0],dz=rows[i+14]-origin[2];
   const x=dx*co-dz*si,z=dx*si+dz*co;
   const k=Math.round((2.15-z)/.5);
   remove=Math.abs(x)<.003&&k>=0&&k<3&&Math.abs(z-(2.15-k*.5))<.003&&
    Math.abs(rows[i+5]-.15*(k+1))<.003&&Math.abs(Math.hypot(rows[i],rows[i+2])-2.65)<.003&&
    Math.abs(Math.hypot(rows[i+8],rows[i+10])-.51)<.003;
  }
  if(!remove)keep.push(i);
 }
 if(keep.length===rows.length/28)return null;
 const data=new Float32Array(28*keep.length),bounds=new Float32Array(5*keep.length);
 keep.forEach((i,j)=>{
  data.set(rows.subarray(i,i+28),28*j);
  bounds.set(spatial.subarray(i/28*5,i/28*5+5),5*j);
 });
 return {data,spatial:bounds,geometry,count:keep.length};
}
function emitEntryStairs(engine){
 const stair=new Y.Geo.Geometry(),cheeks=new Y.Geo.Geometry();
 const half=1.325,outer=1.64,platformHalf=1.55;
 const {start,top,count,run,rise}=Y.SouthGateFrontagePaving.stationSteps;
 const end=start+count*run,toe=top-count*rise,base=toe-.05;
 const at=(x,y,z)=>[x,y,z];
 function bottom(g,l,r,a,b){
  g.quad(at(l,base,a),at(r,base,a),at(r,base,b),at(l,base,b));
 }
 function side(g,x,a,b,ya,yb){
  const pts=[at(x,ya,a),at(x,yb,b),at(x,base,b),at(x,base,a)];
  g.quad(...(x<0?pts.reverse():pts));
 }
 function back(g,l,r,height,z){
  g.quad(at(l,base,z),at(l,height,z),at(r,height,z),at(r,base,z));
 }
 for(let i=0;i<count;i++){
  const a=start+i*run,b=start+(i+1)*run,h=top-i*rise,low=top-(i+1)*rise;
  stair.quad(at(-half,h,b),at(half,h,b),at(half,h,a),at(-half,h,a));
  stair.quad(at(-half,low,b),at(half,low,b),at(half,h,b),at(-half,h,b));
  // The triangular portion of each side is exposed above the sloping cheek.
  stair.tri(at(half,h,a),at(half,h,b),at(half,low,b));
  stair.tri(at(-half,h,a),at(-half,low,b),at(-half,h,b));
 }
 bottom(stair,-half,half,start,end);
 stair.quad(at(-half,base,end),at(half,base,end),at(half,toe,end),at(-half,toe,end));
 for(const s of [-1,1]){
  const l=s<0?-outer:half,r=s<0?-half:outer;
  cheeks.quad(at(l,toe,end),at(r,toe,end),at(r,top,start),at(l,top,start));
  side(cheeks,s*outer,start,end,top,toe);
  bottom(cheeks,l,r,start,end);
  cheeks.quad(at(l,base,end),at(r,base,end),at(r,toe,end),at(l,toe,end));
  // Only the outer nine centimetres extend past the landing at the head.
  back(cheeks,s<0?-outer:platformHalf,s<0?-platformHalf:outer,top,start);
 }
 // Support the existing 3.10 m-wide landing down to the new toe datum. Its
 // original stone top and sides are retained. The below-grade plinth has no
 // upper face or joint face under the flight.
 const rear=-1.10;
 bottom(cheeks,-platformHalf,platformHalf,rear,start);
 for(const s of [-1,1])side(cheeks,s*platformHalf,rear,start,0,0);
 back(cheeks,-platformHalf,platformHalf,0,rear);
 const frame=Y.M.transform(origin,[1,1,1],yaw);
 engine.add('south-gate-station-stairs',stair,frame,'#b5bdae',[24,owner,0,0]);
 engine.add('south-gate-station-cheeks',cheeks,frame,'#c3c9ba',[24,owner,0,0]);
 // The street view shows solid courses below the annex windows. The packed
 // wall panels end at the building datum, above the sloping sidewalk.
 const skirt=new Y.Geo.Geometry(),west=-16-u,east=-u,below=-1.85;
 function face(x1,z1,x2,z2){
  skirt.quad(at(x1,below,z1),at(x2,below,z2),at(x2,0,z2),at(x1,0,z1));
 }
 face(west,0,-platformHalf,0);face(platformHalf,0,east,0);
 face(west,-8.5,west,0);face(east,-8.5,west,-8.5);
 engine.add('south-gate-station-annex-base',skirt,frame,'#93938a',[18,owner,0,0]);
}

function emit(engine){
 const G=Y.Geo.Geometry,rolls=new G(),rims=new G(),fascia=new G(),tips=new G();
 // Curve the edge band with the existing tile shell, including its raised ends.
 const edge=1.05;
 for(let i=0;i<40;i++){
  const a=-2.35+4.7*i/40,b=-2.35+4.7*(i+1)/40;
  const face=[a,b].map(x=>[x,roof(x,edge),edge]);
  const lower=face.map(([x,y,z])=>[x,y-.12,z]);
  fascia.quad(lower[0],lower[1],face[1],face[0]);
  fascia.quad([a,roof(a,edge)-.12,edge-.18],[b,roof(b,edge)-.12,edge-.18],lower[1],lower[0]);
 }
 // Use the existing forty longitudinal tile axes. Each roll has a turned-down
 // round mouth and shallow raised rim; the photographed stamp is unresolved.
 const segments=12;
 for(let i=0;i<40;i++){
  const x=-2.30+4.6*i/39,r=.048,y=roof(x,edge)+.023;
  const ring=(k,radius,z)=>[x+radius*Math.cos(k*2*Math.PI/segments),y+radius*Math.sin(k*2*Math.PI/segments),z];
  for(let k=0;k<segments;k++){
   const a=ring(k,r,edge+.035),b=ring(k+1,r,edge+.035),
    c=ring(k,r*.75,edge+.039),d=ring(k+1,r*.75,edge+.039);
   rims.quad(a,b,d,c);
   rolls.tri([x,y,edge+.039],c,d);
   rolls.quad(b,a,ring(k,r,edge),ring(k+1,r,edge));
  }
  for(let k=0;k<segments/2;k++){
   const a=ring(k,r,edge),b=ring(k+1,r,edge),back=p=>[p[0],p[1]+roof(x,edge-.33)-roof(x,edge),edge-.33];
   rolls.quad(b,a,back(a),back(b));
  }
 }
 // Three ranks of green rafter ends recede behind the red edge. Their widths
 // shorten toward the inner bearing, as seen on either side of the plaque.
 for(const [z,width,drop] of [[1.005,4.57,.133],[.82,4.35,.201],[.64,4.16,.268]]){
  // The exposed red seat behind each row brings the rafter tails back into
  // the porch head. It is hidden by the green ends only at individual tips.
  for(let i=0;i<32;i++){
   const a=-width/2+width*i/32,b=-width/2+width*(i+1)/32;
   const seat=x=>[x,roof(x,edge)-drop-.015,z-.10];
   const p=seat(a),q=seat(b),up=([x,y,d])=>[x,y+.12,d],rear=([x,y,d])=>[x,y+.045,d-.24];
   fascia.quad(p,q,up(q),up(p));
   fascia.quad(rear(p),rear(q),q,p);
  }
  for(let i=0;i<27;i++){
   const x=(i/26-.5)*width,a=x-.033,b=x+.033,top=roof(x,edge)-drop+.015;
   const left=[a,top,z],right=[b,top,z],bottomLeft=[a,top-.058,z],bottomRight=[b,top-.058,z],back=p=>[p[0],p[1]+.040,z-.16];
   tips.quad(bottomLeft,bottomRight,right,left);
   fascia.quad(bottomRight,bottomLeft,back(bottomLeft),back(bottomRight));
   fascia.quad(bottomLeft,left,back(left),back(bottomLeft));
   fascia.quad(right,bottomRight,back(bottomRight),back(right));
  }
 }
 const frame=Y.M.transform(origin,[1,1,1],yaw);
 for(const [name,g,color,material] of [['rolled-tile',rolls,'#77817e',2],['tile-rim',rims,'#afb2a7',2],['eave-timber',fascia,'#9b382e',24],['rafter-ends',tips,'#375b4d',24]]){
  engine.add('south-gate-station-'+name,g,frame,color,[material,owner,0,0]);
 }
}
Y.SouthGateStationEaves={emit,entryStairs:{handles:key=>key===entryBoxes||key===frontKey||retiredCheeks.has(key),fit:fitEntryStairs,emit:emitEntryStairs},windowLattice:{handles:key=>key===frontKey,fit:fitWindowBars,emit:emitWindows}};
})(YY);
