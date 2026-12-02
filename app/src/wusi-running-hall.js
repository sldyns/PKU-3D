/* Five-Four Sports Centre, viewed from the west straight. January 2026
 * orthophoto places the seats outside the main roof. The northern street
 * view and the front-on 2016 meet resolve the end windows and central door. */
(function(Y){
 'use strict';
 const owner=138,ox=182.329,oz=572.683,angle=Math.atan2(.989,19.677);
 const c=Math.cos(angle),s=Math.sin(angle),roof=19.72,front=26.48;
 const world=(u,v)=>[ox+c*u+s*v,oz-s*u+c*v];
 const local=(x,z)=>[(x-ox)*c-(z-oz)*s,(x-ox)*s+(z-oz)*c];
 const door=[67.40,70.60,0,2.54],northBay=[1.8,4.2,0,2.45],northWindows=[];
 const southTerrace=82.5,upperDoor=[92.85,96.15,4.41,7.25],mainEnd=98.283;
 // The 2024 and spring 2026 front views show the gold title on a blue-grey
 // podium, with people walking between its base and the lower field rail.
 // Fit the fascia immediately behind the retained front tread.
 const podiumFace=25.21,podiumNorth=55.5,podiumTop=4.96,frontTread=3.05;
 const terraceColor=[131/255,147/255,166/255];
 // The east-most opening is narrow. Three broader groups repeat westward.
 for(const [mid,w] of [[17.9,1.0],[12.25,1.65],[8.35,1.65],[4.55,1.65]]){
  for(const [lo,hi] of [[4.65,6.35],[7.72,9.39]])northWindows.push([mid-w/2,mid+w/2,lo,hi]);
 }
 const stairTrips=[-1,1].map(dir=>{
  const toe=69+dir*8.5;
  return {dir,toe,landing:toe+dir*(18*.32+.42)};
 });
 const mainKeys=new Set(['043-flat-roof-long-main','043-north-end-box','043-south-step-box']);
 const standKeys=new Set(['043-north-low-stand-closure','043-east-central-terrace-box','043-terrace-front-wall-box']);
 const keys=new Set([...mainKeys,...standKeys,'043-east-upper-box','043-east-seating-box','043-east-under-stands-box']);
 // Scale the concrete across the stand width. Seats, window frames and
 // cylindrical supports keep their photographed dimensions and move rigidly.
 function warpRow(row,key){
  let scale=1,start=0,dest=0;
  // The north end cap reaches the hall wall at u=15.2 in the original
  // frame. Carry the highest tread to the same edge along both wings.
  if(key==='043-east-seating-box'&&Math.hypot(row[8],row[10])>2){
   const center=local(row[12],row[14])[0],width=Math.hypot(row[0],row[2]);
   if(center<16.5){
    const extra=center-width/2-15.2;
    row[0]*=1+extra/width;row[2]*=1+extra/width;
    row[12]-=extra*c/2;row[14]+=extra*s/2;
   }
  }
  if(mainKeys.has(key)){scale=roof/15.2;}
  else if(key==='043-east-upper-box'){dest=roof-15.2;}
  else if(key==='043-east-under-stands-box'){dest=front-19.73;}
  else {start=15.2;dest=roof;scale=(front-roof)/(19.73-15.2);}
  const rigid=key==='043-east-seating-box'&&Math.hypot(row[8],row[10])<2||
   key==='043-east-central-terrace-box'&&Math.hypot(row[0],row[2])<1;
  for(const j of [0,4,8,12]){
   if(j!==12&&rigid)continue;
   const u=j===12?local(row[12],row[14])[0]:row[j]*c-row[j+2]*s;
   const delta=(scale-1)*u+(j===12?dest-scale*start:0);
   row[j]+=delta*c;row[j+2]-=delta*s;
  }
 }
 // True holes in existing opaque panels (including any glass/grille rows).
 // The longitudinal parameter is the first local axis of these box meshes.
 function subtractRect(a,b){
  const l=Math.max(a[0],b[0]),r=Math.min(a[1],b[1]),lo=Math.max(a[2],b[2]),hi=Math.min(a[3],b[3]);
  if(r<=l||hi<=lo)return [a];
  return [[a[0],l,a[2],a[3]],[r,a[1],a[2],a[3]],[l,r,a[2],lo],[l,r,hi,a[3]]].filter(q=>q[1]-q[0]>.0001&&q[3]-q[2]>.0001);
 }
 function openPanel(row,north,frontFace=false){
  const [u,v]=local(row[12],row[14]),center=north?u:v;
  const width=Math.hypot(row[0],row[2]),h=row[5];
  const rect=[center-width/2,center+width/2,row[13]-h/2,row[13]+h/2];
  // Rebuild the complete door bay up to the south return. A partial
  // legacy window would otherwise project through the photographed jamb.
  const upperBay=[upperDoor[0],mainEnd,upperDoor[2],upperDoor[3]];
  let panels=[rect];for(const cut of north?northWindows:frontFace?[door,northBay]:[door,upperBay])panels=panels.flatMap(q=>subtractRect(q,cut));
  return panels.map(([l,r,lo,hi])=>{
   const copy=row.slice(),d=(l+r)/2-center;
   copy[12]+=d*(north?c:s);copy[14]+=d*(north?-s:c);
   copy[0]*=(r-l)/width;copy[2]*=(r-l)/width;copy[5]=hi-lo;copy[13]=(lo+hi)/2;
   return copy;
  });
 }
 function fit(key,rows,spatial,geometry){
  if(!keys.has(key))return null;
  const out=[];
  for(let i=0;i<rows.length;i+=28){
   const row=rows.slice(i,i+28);
   if(row[21]!==owner)throw Error('Unexpected owner of '+key);
   warpRow(row,key);
   if(key==='043-east-seating-box'){
    const v=local(row[12],row[14])[1],length=Math.hypot(row[8],row[10]);
    if(length<2){
     if(v+length/2<podiumNorth&&!stairTrips.some(({landing})=>Math.abs(v-landing)<.96))out.push(...row);
    }else{
     // The October 2026 field-level photograph shows continuous blue-grey
     // tiers from the south side of the central canopy to the end wall.
     // Over the portal the upper passage and lower tunnel share their
     // plan. Give the tread there its own reachable level in the court.
     const sections=Math.abs(row[13]+row[5]/2-frontTread)<.002?
      [[0,door[0]],[door[0],door[1]],[door[1],southTerrace],[southTerrace,131.8]]:
      [[0,southTerrace],[southTerrace,131.8]];
     for(const [start,end] of sections){
      const part=row.slice(),delta=(start+end)/2-v;
      part[12]+=s*delta;part[14]+=c*delta;
      part[8]*=(end-start)/length;part[10]*=(end-start)/length;
      if(start===southTerrace)part.set(terraceColor,16);
      out.push(...part);
     }
    }
    continue;
   }
   if(key==='043-east-central-terrace-box'||key==='043-terrace-front-wall-box'){
    row[12]+=14*s;row[14]+=14*c;
    if(key==='043-terrace-front-wall-box'){
     // A closed podium replaces the hanging fascia and the thin slab above
     // it. Its top shares the old deck elevation and its toe meets row one.
     const width=podiumFace-roof,[x,z]=world((podiumFace+roof)/2,69);
     row[0]=width*c;row[2]=-width*s;row[5]=podiumTop-frontTread;
     row[12]=x;row[13]=(podiumTop+frontTread)/2;row[14]=z;
     row.set(terraceColor,16);
    }else{
     if(Math.abs(row[5]-.24)<.001)continue; // old deck, now the top of the podium
     if(Math.abs(row[5]-.18)>.001){ // leave the photographed canopy outline intact
      const setback=.84;
      row[12]-=setback*c;row[14]+=setback*s;
     }
    }
   }
   if(key==='043-north-end-box'||key==='043-east-upper-box'||key==='043-east-under-stands-box'){
    for(const part of openPanel(row,key==='043-north-end-box',key==='043-east-under-stands-box'))out.push(...part);
   }else out.push(...row);
   // Continue the grille bays to the south end and trim the final bay.
   if(key==='043-east-under-stands-box'){
    const axis=0;
    const v=local(row[12],row[14])[1],w=Math.hypot(row[axis],row[axis+2]);
    const end=Math.min(33.517,v+w/2),start=Math.max(0,v-w/2);
    if(end-start>.01){
     const next=row.slice(),delta=98.283+(start+end)/2-v;
     next[12]+=s*delta;next[14]+=c*delta;next[axis]*=(end-start)/w;next[axis+2]*=(end-start)/w;
     out.push(...next);
    }
   }
  }
  if(key==='043-east-upper-box'){
   const [,jamb,sill,head]=upperDoor,[x,z]=world(roof-.055,(jamb+mainEnd)/2);
   const panel=Y.M.transform([x,(sill+head)/2,z],[mainEnd-jamb,head-sill,.11],angle+Math.PI/2);
   out.push(...panel,...Y.M.color('#dddcd0'),1,24,owner,0,0,0,0,1,1);
  }
  const data=new Float32Array(out);
  return {data,geometry,spatial:Y.Visibility.prepare(data,geometry),count:data.length/28};
 }
 const entranceRing=[[9.35,1.7],[19.60,1.7],[19.60,67.40],[26.47,67.40],[26.47,70.60],
  [19.60,70.60],[19.60,115.3],[9.35,115.3],[9.35,1.7]];
 const walkArea={pickId:owner,ring:entranceRing.map(([x,z])=>world(x,z))};
 const prefix='wusi-hall-',apronKey='site-walk-wusi-stand-apron';
 function courtPart(key,row,i=0){
  if(key==='043-terrace-front-wall-box')return 'solid';
  if(key==='043-east-seating-box'){
   // The five long riser slabs support a walker at successive levels. Their
   // tops need a reachability ceiling over the ground-floor tunnel.
   const length=Math.hypot(row[i+8],row[i+10]);
   if(row[i+5]>.33&&row[i+5]<.35&&length>2)return Math.abs(length-(door[1]-door[0]))<.002?'deck':'apron';
   return row[i+5]>.4?'wall':null;
  }
  if(key===prefix+'running-floor')return 'deck';
  if(key===prefix+'treads'||key===prefix+'south-aisle')return 'apron';
  return key===prefix+'walls'||key===prefix+'stair-guards'?'wall':null;
 }
 // Intersection with the actual west edge of the rendered track polygon.
 const edge=[[214.509,561.368],[222.374,705.868]].map(p=>local(...p));
 function trackEdge(v){return edge[0][0]+(v-edge[0][1])*(edge[1][0]-edge[0][0])/(edge[1][1]-edge[0][1]);}
 const apronRim=[[front,0],[trackEdge(0),0],[trackEdge(131.8),131.8],[front,131.8]].map(([u,v])=>world(u,v));
 const apronCut={cutPolygons:[apronRim],bounds:[...([0,1].map(i=>Math.min(...apronRim.map(p=>p[i])))),
  ...([0,1].map(i=>Math.max(...apronRim.map(p=>p[i]))))]};
 function apron(height,ground=()=>-Infinity){
  const g=new Y.Geo.Geometry();
  for(const [start,end,u] of [[0,131.80,front]]){
   for(let z=start;z<end;){
    const next=Math.min(end,z+4);
    const corners=v=>[[u,0],[u+2,2/(trackEdge(v)-u)],[trackEdge(v),1]].map(([x,t])=>{
     const [wx,wz]=world(x,v),inner=height(owner,wx,wz)+.15,outer=height(248,wx,wz)+.15;
     return [wx,Math.max(inner+(outer-inner)*t,ground(wx,wz)+.025),wz];
    });
    const a=corners(z),b=corners(next);
    for(let j=0;j<2;j++)g.quad(a[j],b[j],b[j+1],a[j+1]);
    z=next;
   }
  }
  return g;
 }
 function emit(engine){
  const G=Y.Geo,M=Y.M,style={
   'walls':['#d8d6c9',24],'running-floor':['#b86c60',11],'lane-mark':['#ece4d5',24],
   'lining':['#cecec0',24],'metal':['#565e58',29],'north-glass':['#536a6b',5],
   'treads':['#c8c6b7',24],'south-aisle':['#8393a6',24],'stair-guards':['#83877d',29]
  };
  const groups=new Map();
  function mesh(k){if(!groups.has(k))groups.set(k,new G.Geometry());return groups.get(k);}
  function horizontal(k,l,r,a,b,y,up=true){
   const p=[[l,y,a],[l,y,b],[r,y,b],[r,y,a]];mesh(k).quad(...(up?p:p.reverse()));
  }
  function box(k,x,y,z,w,h,d){
   const g=mesh(k),m=M.transform([x,y,z],[w,h,d],0),v=G.box().v;
   for(let i=0;i<v.length;i+=24)g.tri(...[0,8,16].map(j=>M.apply(m,[...v.slice(i+j,i+j+3),1]).slice(0,3)));
  }
  function wallU(x,a,b,h=3.1){box('walls',x,h/2,(a+b)/2,.14,h,b-a);}
  function wallV(v,l,r,h=3.1){box('walls',(l+r)/2,h/2,v,r-l,h,.14);}
  horizontal('running-floor',9.22,19.77,1.55,115.45,.15);
  horizontal('running-floor',19.77,front+.025,door[0],door[1],.15);
  horizontal('lining',9.22,19.77,1.55,115.45,3.13,false);
  horizontal('lining',19.77,front,door[0],door[1],2.66,false);
  wallU(9.25,1.55,115.45);wallU(19.68,1.55,door[0]);wallU(19.68,door[1],115.45);
  wallV(1.63,9.25,19.68);wallV(115.36,9.25,19.68);
  for(const v of [door[0]-.075,door[1]+.075])wallV(v,19.68,front,frontTread-.34);
  // Windows and grilles are closed where the first-floor facade is present.
  for(const [a,b] of [[0,door[0]],[door[1],131.8]])wallU(front-.34,a,b,frontTread-.34);
  wallV(.07,roof,front);wallV(131.73,roof,front);
  // A tall dark rectangular bay at the northern end is visible in the aerial
  // film. Its current accessibility is undocumented; keep the leaves closed.
  box('north-glass',front-.13,1.225,3,.06,2.45,2.4);
  for(const v of [1.80,3,4.20])box('metal',front-.07,1.225,v,.07,2.45,.055);
  box('metal',front-.07,2.43,3,.07,.06,2.45);
  for(let lane=0;lane<=6;lane++){
   const x=10.80+1.22*lane;
   horizontal('lane-mark',x-.023,x+.023,3.55,113.55,.153);
  }
  for(const z of [3.55,113.55])horizontal('lane-mark',10.78,18.14,z-.025,z+.025,.154);
  for(const v of [door[0]+.035,door[1]-.035])box('metal',front-.08,1.35,v,.15,2.4,.065);
  box('metal',front-.08,2.51,69,.15,.065,door[1]-door[0]);
  // The high central lintel in the 2016 front view has a grilled transom.
  for(let v=door[0]+.1;v<door[1];v+=.15)box('metal',front+.04,2.75,v,.04,.35,.025);
  // On the north face the two rows have recessed dark green frames.
  for(const [l,r,lo,hi] of northWindows){
   const x=(l+r)/2,y=(hi+lo)/2;
   box('north-glass',x,y,.16,r-l,hi-lo,.045);
   for(const u of [l,x,r])box('metal',u,y,.07,.047,hi-lo,.09);
   for(const h of [lo,hi])box('metal',x,h,.07,r-l,.047,.09);
  }
  // Upper entrance beside the transition from the main hall to the low
  // south wing. The 2026 photograph resolves the opening and its transom.
  const [left,right,sill,head]=upperDoor,mid=(left+right)/2;
  box('north-glass',roof-.12,(sill+head)/2,mid,.05,head-sill,right-left);
  box('walls',roof-.20,(sill+head)/2,mid,.07,head-sill,right-left);
  for(const v of [left,mid,right])box('metal',roof-.04,(sill+head)/2,v,.10,head-sill,.065);
  for(const h of [head-.42,head])box('metal',roof-.04,h,mid,.10,.065,right-left);
  for(let v=left+.14;v<right;v+=.15)box('metal',roof-.04,head-.21,v,.07,.35,.025);
  // The aisle from this door descends to a continuous front guard.
  function aisle(landing,key='treads'){
   const width=(front-roof)/(19.73-15.2);
   for(let i=0;i<4;i++){
    const inner=roof+(19.25-i*.78-.395-15.2)*width;
    box(key,inner+.25,3.05+i*.34+.085,landing,.50,.17,1.26);
   }
  }
  aisle(mid,'south-aisle');
  const guardU=front-.19;
  for(const [guardStart,guardEnd] of [[stairTrips[0].landing+.70,stairTrips[1].landing-.70],[stairTrips[1].landing+.70,131.73]]){
   for(const h of [.48,.90])box('stair-guards',guardU,3.05+h,(guardStart+guardEnd)/2,.045,.045,guardEnd-guardStart);
   const bays=Math.ceil((guardEnd-guardStart)/2.1);
   for(let i=0;i<=bays;i++)box('stair-guards',guardU,3.50,guardStart+(guardEnd-guardStart)*i/bays,.05,.90,.05);
  }
  // Opposed external flights run along the facade beside the central door.
  for(const {dir,toe,landing} of stairTrips){
   const w=1.28,depth=.32,steps=18,rise=(3.05-.15)/steps;
   for(let j=0;j<steps;j++){
    const z=toe+dir*(j+.5)*depth,y=.15+(j+1)*rise;
    box('treads',front+w/2,y/2,z,w,y,depth);
   }
   box('treads',front+.52,3.05-.075,landing,1.52,.15,.84);
   // Split each 34 cm bleacher rise into two walkable rises beside the
   // landing. This clear aisle spans all five tiers.
   aisle(landing);
   const hand=mesh('stair-guards'),x=front+w-.025;
   const guard=(z,y)=>[x,y,z];
   for(const h of [.50,.94]){
    const a=.15+rise+h,b=3.05+h,end=toe+dir*steps*depth;
    const p=[guard(toe,a),guard(end,b),guard(end,b+.047),guard(toe,a+.047)];
    hand.quad(...p);hand.quad(...p.reverse());
   }
   for(let j=0;j<=steps;j+=3){
    const y=.15+Math.max(j,1)*rise;
    box('stair-guards',x,y+.47,toe+dir*j*depth,.046,.94,.046);
   }
  }
  const m=M.transform([ox,0,oz],[1,1,1],angle);
  for(const [key,g] of groups)engine.add(prefix+key,g,m,style[key][0],[style[key][1],owner,0,0]);
  engine.add(apronKey,apron(()=>0),M.identity(),'#819285',[11,owner,0,0]);
 }
 Y.WusiRunningHall={fit,handles:key=>keys.has(key),emit,courtPart,walkArea,apronKey,apronCut,apron,world,local,trackEdge,podiumFace};
})(YY);
