/* Nongyuan's two perpendicular ridges and flat service roofs. BRDR's oblique
   exterior and the 2017, 2022 and 2026 overhead photographs establish the
   roof directions. Eave heights and the rooftop enclosures are fitted. */
(function(Y){'use strict';
const M=Y.M,G=Y.Geo,rotation=.0467;
// Along is the ridge coordinate. Across goes from one eave to the other.
const northern={alongX:true,lo:-19.4,hi:15.6,left:-39.23,right:-25.45,eave:13.53,ridge:16.13,bays:57};
const eastern={alongX:false,lo:-24.85,hi:16.1,left:7.25,right:23.40,eave:12.24,ridge:15.36,bays:67};
const originals=new Map([['nong37-gable-main',northern],['nong37-gable-south',eastern]]);
function root(){
 const [x,z]=Y.CAMPUS.features.find(f=>f.properties.pickId===133).properties.centre;
 return M.transform([x,0,z],[1,1,1],rotation);
}
function point(roof,along,across,y){return roof.alongX?[along,y,across]:[across,y,along];}
function section(roof,along,offset=0){
 const mid=(roof.left+roof.right)/2;
 return [point(roof,along,roof.left,roof.eave+offset),point(roof,along,mid,roof.ridge+offset),point(roof,along,roof.right,roof.eave+offset)];
}
function quad(g,a,b,c,d,n){
 if(M.dot(M.cross(M.sub(b,a),M.sub(c,a)),n)>0)g.quad(a,b,c,d);else g.quad(d,c,b,a);
}
function sheets(roof){
 const g=new G.Geometry(),a=section(roof,roof.lo),b=section(roof,roof.hi);
 for(let i=0;i<2;i++)quad(g,a[i],b[i],b[i+1],a[i+1],[0,1,0]);
 return g;
}
function beamMatrix(a,b){
 const delta=M.sub(b,a),up=M.norm(delta),side=M.norm(M.cross(up,Math.abs(up[2])>.95?[1,0,0]:[0,0,1]));
 return new Float32Array([...M.mul(side,.028),0,...delta,0,...M.mul(M.cross(side,up),.028),0,...a,1]);
}
function fitRibs(rows,bounds,g){
 const offsets=[];
 for(let i=0;i<rows.length;i+=28){
  if(rows[i+21]!==133||rows[i+20]!==38||Math.round(rows[i+16]*255)!==119||Math.round(rows[i+17]*255)!==124||Math.round(rows[i+18]*255)!==116)continue;
  // The two original ridge runs start at these two local heights. A second
  // fit leaves the already registered ribs and unrelated rail cylinders alone.
  if(Math.abs(rows[i+13]-12.27)<.001||Math.abs(rows[i+13]-14.47)<.001)offsets.push(i);
 }
 if(!offsets.length)return null;
 if(offsets.length!==252)throw Error('Unrecognized Nongyuan roof rib count');
 const data=rows.slice(),spatial=bounds.slice(),frame=root(),changed=new Float32Array(offsets.length*28);
 let index=0;
 for(const roof of [northern,eastern])for(let k=0;k<=roof.bays;k++){
  const along=roof.lo+(roof.hi-roof.lo)*k/roof.bays,[a,b,c]=section(roof,along,.026);
  for(const [start,end] of [[a,b],[b,c]]){
   const offset=offsets[index];data.set(M.multiply(frame,beamMatrix(start,end)),offset);
   changed.set(data.subarray(offset,offset+28),index*28);index++;
  }
 }
 const newBounds=Y.Visibility.prepare(changed,g);
 offsets.forEach((offset,k)=>spatial.set(newBounds.subarray(k*5,k*5+5),offset/28*5));
 return {data,spatial,geometry:g,count:data.length/28};
}
const windowKeys=new Set(['v37-window-recess','v37-window-glass','v37-window-jamb','v37-window-head','v37-window-mullion','v37-window-transom']);
const wingKey='v37-nong-south-wing-wall',courseKey='v37-nong-brick-course';
const wingParts=new Set([wingKey,'v37-nong-south-wing-roof','v37-nong-south-wing-parapet-x','v37-nong-south-wing-parapet-z']);
const brick='#ada9a2';
// BRDR's south and southeast photographs show the outer wings set back
// behind the middle window range. Registered roof edges bound these returns.
const dock=[-7.20,-.2,44.65,12.56,5.12,50.38];
const upperOpening=[9.46,6.18,47.10,12.56,10.04,50.38];
const returns=[
 [-7.20,-.2,48.86,-5.40,17,50.38], [16.27,-.2,47.86,23.56,17,50.38],
 [-7.20,10.94,41.0,-5.40,17,50.38], [16.27,10.94,39.4,23.56,17,50.38]
];
// The two dark roof panels recur in separate orthophotos. Only model their
// visible bounded surface; no interior depth or roof use was documented.
const panels=[[-1.60,19.68,13.85,29.15],[-6.38,33.20,-1.14,38.65]];
// The street station looking along the west wall sees light over a short
// freestanding brick screen before the two-face opening at the loading corner.
const westReturn=[-7.20,-.2,41.15,-4.05,4.93,44.66];
const cuts=[dock,upperOpening,westReturn,...returns,...panels.map(([a,n,b,t])=>[a,11.82,n,b,17,t])];
function fitLoading(key,rows,geometry){
 const frame=root(),inverse=M.inverse(frame),result=[];let changed=false;
 function part(row,x,y,z,w,h,d){
  const next=row.slice();next.set(M.multiply(frame,M.transform([x,y,z],[w,h,d])),0);result.push(next);
 }
 for(let i=0;i<rows.length;i+=28){
  let row=rows.subarray(i,i+28);
  if(row[21]!==133){result.push(row);continue;}
  const [x,y,z]=M.apply(inverse,[row[12],row[13],row[14],1]);
  const w=Math.hypot(row[0],row[2]),h=row[5],d=Math.hypot(row[8],row[10]);
  if(wingParts.has(key)){
   if(key!== 'v37-nong-south-wing-roof' && row[20]!==27){
    row=row.slice();row.set(M.color(brick),16);row[20]=27;changed=true;
   }
   const body=[x-w/2,y-h/2,z-d/2,x+w/2,y+h/2,z+d/2];
   let pieces=[body];
   for(const cut of cuts)pieces=pieces.flatMap(b=>Y.NongyuanSouthPorch.subtractBox(b,cut));
   if(pieces.length===1&&pieces[0]===body){result.push(row);continue;}
   changed=true;for(const [a,b,n,e,f,t] of pieces)part(row,(a+e)/2,(b+f)/2,(n+t)/2,e-a,f-b,t-n);
  }else if((z>50.32&&z<50.72&&Math.abs(row[0])>Math.abs(row[2])) ||
           (windowKeys.has(key)&&x>23.6&&x<24.0&&z>37.8)){
   changed=true; // End windows and brickwork follow the three fitted wall planes below.
  }else if(key===courseKey&&x>23.6&&x<23.8&&z+w/2>36.01){
   const start=z-w/2,end=36.0;
   if(start<end){
    const next=row.slice(),length=end-start;
    next[0]*=length/w;next[2]*=length/w;
    next.set(M.apply(frame,[x,y,(start+end)/2,1]).slice(0,3),12);
    result.push(next);
   }
   changed=true;
  }else result.push(row);
 }
 if(!changed)return null;
 const data=new Float32Array(result.length*28);result.forEach((r,i)=>data.set(r,i*28));
 return {data,spatial:Y.Visibility.prepare(data,geometry),geometry,count:result.length};
}
function loadingCourt(engine,frame){
 const yard=new G.Geometry(),stone=new G.Geometry(),walls=new G.Geometry(),glass=new G.Geometry(),metal=new G.Geometry(),guards=new G.Geometry();
 // A public service apron meets the original south yard. The glazed doors
 // remain closed at the back of the recessed loading platform.
 // Flush service paving in front of the dock extends to Nongyuan South Road.
 // The planting wraps around the west counter and stops at the truck apron.
 const terrain=engine.terrain||Y.CampusTerrain,datum=terrain?.ready?terrain.objectHeight(133,frame[12],frame[14]):0;
 const road=Y.CAMPUS.features.find(f=>f.properties.id==='way/595764176');
 const inverse=M.inverse(frame),line=road.geometry.coordinates.slice(-2).map(([x,z])=>M.apply(inverse,[x,0,z,1]));
 const [r,l]=line,half=road.properties.width/2;
 const south=x=>l[2]+(r[2]-l[2])*(x-l[0])/(r[0]-l[0])-half;
 function ground(x,z){const [wx,,wz]=M.apply(frame,[x,0,z,1]);return (terrain?.height(wx,wz)||0)-datum;}
 // Tessellate toward the road so the apron follows the measured grade.
 for(const [west,east,back] of [[-7.15,-5.4,48.86],[-5.4,16.27,50.30],[16.27,23.5,47.86]]){
  const cols=Math.ceil((east-west)/2),rows=5;
  function at(i,j){
   const x=west+(east-west)*i/cols,t=j/rows,z=back+(south(x)-back)*t;
   const near=Math.max(.12,ground(x,z)+.035),grade=ground(x,z)+.065;
   return [x,near+(grade-near)*Math.min(1,Math.max(0,(z-51.96)/2.3)),z];
  }
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++)quad(yard,at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1),[0,1,0]);
 }
 // The service drive returns behind the planted corner to the stone west
 // court. Follow the two mapped bends; the shrubs remain along the building.
 function westCurb(id){
  const way=Y.CAMPUS.features.find(f=>f.properties.id===id),half=way.properties.width/2;
  const points=way.geometry.coordinates.map(([x,z])=>M.apply(inverse,[x,0,z,1]));
  return z=>{
   const seg=points.slice(1).map((b,i)=>[points[i],b]).filter(([a,b])=>Math.abs(b[2]-a[2])>.3);
   const dist=([a,b])=>Math.max(0,z-Math.max(a[2],b[2]),Math.min(a[2],b[2])-z);
   const [a,b]=seg.reduce((near,s)=>dist(s)<dist(near)?s:near);
   const dx=b[0]-a[0],dz=b[2]-a[2];
   return a[0]+dx/dz*(z-a[2])+half*Math.hypot(dx,dz)/Math.abs(dz);
  };
 }
 const approach=westCurb('way/595764174'),counterRoad=westCurb('way/595764178');
 const sections=[[38.18,-15.8],[42.0,-12.0],[46.6,-11.7],[48.86,-7.15],[51.96,-7.15],[south(-7.15),-7.15]];
 function cross(z,end){
  const first=z===38.18,left=first?counterRoad(z):approach(z);
  const curb=[left,ground(left,z)+.12,z];
  const toe=first?-22.12:(left+end)/2;
  const bed=[toe,ground(toe,z)+(first?.035:.065),z];
  let y=ground(end,z)+.065;
  if(first)y=.18;
  if(z>=48.86){const t=Math.min(1,Math.max(0,(z-51.96)/2.3));y=.12+(y-.12)*t;}
  return [curb,bed,[end,y,z]];
 }
 let prev=cross(...sections[0]);
 for(let n=1;n<sections.length;n++){
  const [a,start]=sections[n-1],[b,end]=sections[n],rows=Math.ceil((b-a)/1.5);
  for(let k=1;k<=rows;k++){
   const t=k/rows,next=cross(a+(b-a)*t,start+(end-start)*t);
   for(let j=0;j<2;j++)quad(yard,prev[j],prev[j+1],next[j+1],next[j],[0,1,0]);
   prev=next;
  }
 }
 block(stone,-7.15,-.01,44.67,12.54,.12,48.86);
 block(stone,-5.4,-.01,48.86,12.54,.12,50.30);
 block(stone,-2.64,.115,44.68,12.47,.91,49.02);
 block(stone,-2.64,.115,49.02,12.47,.91,50.36);
 for(let i=0;i<5;i++){
  const back=50.36+i*.32;block(stone,-.84,.115,back,1.16,.91-(i+1)*(.79/6),back+.32);
 }
 // The right-hand platform is a level loading table on exposed steel legs.
 // The brick stair and its guards are the pedestrian approach.
 block(metal,9.38,.78,50.36,13.55,.91,52.10);
 quad(stone,[9.38,.912,50.36],[13.55,.912,50.36],[13.55,.912,52.1],[9.38,.912,52.1],[0,1,0]);
 for(const x of [9.49,13.42])for(const z of [50.49,51.97])block(walls,x-.055,.12,z-.055,x+.055,.78,z+.055);
 // The westmost bay is open on two faces. The outer pier sits on the recessed
 // west building line, separately from the piers behind the projecting range.
 for(const [x,z] of [[-6.86,48.48],[-5.08,48.48],[-.43,49.05],[5.85,49.05]]){
  block(walls,x-.235,.115,z-.28,x+.235,5.12,z+.28);
  block(walls,x-.25,4.79,44.67,x+.25,5.12,x<-5.4?48.84:50.28);
 }
 block(walls,-7.09,.15,41.18,-6.86,4.49,43.54);
 block(walls,-7.09,.15,41.18,-4.06,4.49,41.37);
 // The continuous string of beam pockets is visible from both yard stations.
 for(const z of [46.34,48.64])block(walls,-5.38,4.89,z-.14,12.55,5.12,z+.14);
 function glazing(x0,y0,x1,y1,z,bays,transom,alongEast=false){
  function loc(u,y,d){return alongEast?[z+d,y,u]:[u,y,z+d];}
  const out=alongEast?[1,0,0]:[0,0,1];
  quad(glass,loc(x0,y0,.006),loc(x1,y0,.006),loc(x1,y1,.006),loc(x0,y1,.006),out);
  function bar(a,b,low,high){
   const start=loc(a,low,.013),end=loc(b,high,.072);block(metal,...start,...end);
  }
  for(let i=0;i<=bays;i++){const x=x0+(x1-x0)*i/bays;bar(x-.028,x+.028,y0,y1);}
  for(const y of [y0,transom,y1])bar(x0,x1,y-.029,y+.029);
 }
 for(const [a,b] of [[-4.73,-3.14],[.14,1.75],[2.39,4.01],[7.09,8.71]])glazing(a,6.77,b,9.32,50.30,2,7.96);
 glazing(19.78,6.16,21.18,8.41,47.86,2,7.24);
 glazing(19.36,2.15,22.93,3.82,47.86,3,3.24);glazing(19.36,.40,22.93,.83,47.86,3,.61);
 for(const [a,b] of [[37.83,41.66],[42.14,47.15]]){
  glazing(a,2.15,b,3.82,23.50,3,3.24,true);
  glazing(a,.40,b,.83,23.50,3,.61,true);
 }
 for(const a of [38.70,41.04,45.43])glazing(a,6.25,a+1.30,8.39,23.50,2,7.28,true);
 // The inset return beside the southeast tower has three narrow stacked windows.
 for(const [lo,hi] of [[.92,2.16],[3.74,6.09],[7.68,8.76]])glazing(48.11,lo,49.22,hi,16.27,1,(lo+hi)/2,true);
 glazing(-6.12,1.20,-3.47,3.77,44.67,2,2.77);
 glazing(3.12,.92,9.08,4.12,44.67,4,2.85);glazing(10.0,.92,11.52,3.19,44.67,1,2.78);
 // The south end of the loading hall has a visible ceiling over the apron.
 quad(walls,[-5.4,5.113,44.66],[12.55,5.113,44.66],[12.55,5.113,50.29],[-5.4,5.113,50.29],[0,-1,0]);
 function rail(a,b){
  const along=M.norm(M.sub(b,a)),side=M.norm(M.cross(along,[0,1,0])),up=M.norm(M.cross(side,along));
  const corner=(p,i,j)=>M.add(p,M.add(M.mul(side,i*.031),M.mul(up,j*.031)));
  for(const [i,j,k,l] of [[1,1,-1,1],[-1,1,-1,-1],[-1,-1,1,-1],[1,-1,1,1]]){
   quad(guards,corner(a,i,j),corner(b,i,j),corner(b,k,l),corner(a,k,l),M.add(M.mul(side,(i+k)/2),M.mul(up,(j+l)/2)));
  }
 }
 // Level guard returns surround the head of the steps, as on the 2013
 // panorama. Leave the middle of the stair and the front lip of the table open.
 function guard(a,b,y=.91){
  for(const [x,z] of [a,b])block(guards,x-.035,y,z-.035,x+.035,y+.90,z+.035);
  rail([a[0],y+.90,a[1]],[b[0],y+.90,b[1]]);
 }
 for(const x of [-.96,1.28])guard([x,50.24],[x,49.02]);
 guard([-2.56,50.24],[-.96,50.24]);guard([1.28,50.24],[3.66,50.24]);
 guard([13.46,52.00],[13.46,50.43]);guard([13.46,50.43],[12.60,50.43]);
 engine.add('nongyuan133-loading-paving',yard,frame,'#9d9991',[24,133,0,0]);
 for(const [key,g,color,mat] of [['deck',stone,'#afa998',24],['walls',walls,'#a9a59e',27],['glass',glass,'#52666a',28],['frames',metal,'#797d72',29],['guards',guards,'#8e9288',29]]){
  engine.add('nongyuan133-loading-'+key,g,frame,color,[mat,133,0,0]);
 }
}
function handles(key){return originals.has(key)||key==='cyl8_1'||wingParts.has(key)||key===courseKey||windowKeys.has(key);}
function fit(key,rows,bounds,g){
 if(key==='cyl8_1')return fitRibs(rows,bounds,g);
 if(wingParts.has(key)||key===courseKey||windowKeys.has(key))return fitLoading(key,rows,g);
 const roof=originals.get(key);
 if(!roof||g.v.length!==144||rows.length!==28||rows[21]!==133)return null;
 const geometry=sheets(roof);
 return {data:rows,spatial:Y.Visibility.prepare(rows,geometry),geometry,count:1};
}
function block(g,x0,y0,z0,x1,y1,z1){
  const a=[x0,y0,z0],b=[x1,y0,z0],c=[x1,y0,z1],d=[x0,y0,z1];
  const A=[x0,y1,z0],B=[x1,y1,z0],C=[x1,y1,z1],D=[x0,y1,z1];
  g.quad(b,a,A,B);g.quad(c,b,B,C);g.quad(d,c,C,D);g.quad(a,d,D,A);g.quad(A,D,C,B);
 }
function emit(engine){
 const masonry=new G.Geometry(),plant=new G.Geometry(),curbs=new G.Geometry(),frame=root();
 for(const roof of [northern,eastern]){
  for(const [along,dir] of [[roof.lo,-1],[roof.hi,1]]){
   const [a,b,c]=section(roof,along),out=roof.alongX?[dir,0,0]:[0,0,dir];
   if(M.dot(M.cross(M.sub(b,a),M.sub(c,a)),out)>0)masonry.tri(a,b,c);else masonry.tri(c,b,a);
  }
 }
 // The northern gable rises immediately behind the existing clerestory. Its
 // front infill is set behind the photographed glazing and the return pier.
 block(masonry,northern.lo,12.09,northern.left+.34,northern.hi,northern.eave,northern.right-.08);
 // Two steps terminate the projecting southern wing; the taller head can be
 // registered against both the aerial roof footprint and BRDR's loading view.
 block(masonry,8.15,12.10,40.7,16.27,13.28,48.6);
 block(masonry,12.56,12.10,41.3,16.27,15.03,50.30);
 // Long light-coloured roof plant and two short housings on the central flat
 // deck are visible above the kitchens in the January 2026 overhead image.
 block(plant,-17.25,12.13,-21.5,-14.8,13.00,1.9);
 block(plant,-14.2,12.13,-12.8,-8.1,13.13,-9.45);
 block(plant,-7.55,12.13,-6.5,1.55,13.02,-3.25);
 // The west pitch of the eastern roof carries three raised rectangular caps.
 // Their vertical sides disappear into the rising roof plane.
 const middle=(eastern.left+eastern.right)/2;
 const pitch=x=>eastern.eave+(eastern.ridge-eastern.eave)*(x-eastern.left)/(middle-eastern.left);
 for(const z of [-19.15,-8.70,2.48]){
  const x0=11.35,x1=13.50,z1=z+2.34,low=pitch(x0)-.04,high=pitch(x1)+.44;
  block(curbs,x0,low,z,x1,high,z1);
 }
 const inserts=new G.Geometry();
 for(const [a,n,b,t] of panels)block(inserts,a,11.823,n,b,11.86,t);
 engine.add('nongyuan133-roof-insets',inserts,frame,'#515854',[38,133,0,0]);
 loadingCourt(engine,frame);
 engine.add('nongyuan133-roof-masonry',masonry,frame,'#aaa394',[24,133,0,0]);
 engine.add('nongyuan133-roof-central-plant',plant,frame,'#a09e93',[29,133,0,0]);
 engine.add('nongyuan133-roof-east-caps',curbs,frame,'#898981',[29,133,0,0]);
}
Y.NongyuanRoofVolumes={emit,handles,fit,get walkArea(){
 const frame=root(),ring=[[-7.14,44.73],[-7.14,52.53],[13.55,52.53],[13.55,50.31],[12.54,50.31],[12.54,44.73],[-7.14,44.73]].map(([x,z])=>{
  const p=M.apply(frame,[x,0,z,1]);return [p[0],p[2]];
 });return {pickId:133,ring};
}};
})(YY);
