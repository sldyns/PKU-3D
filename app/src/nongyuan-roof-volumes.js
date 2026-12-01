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
const dock=[-6.55,-.2,44.65,12.56,5.12,50.38], upperOpening=[9.46,5.62,47.10,12.56,10.42,50.38];
function fitLoading(key,rows,geometry){
 const frame=root(),inverse=M.inverse(frame),result=[];let changed=false;
 function part(row,x,y,z,w,h,d){
  const next=row.slice();next.set(M.multiply(frame,M.transform([x,y,z],[w,h,d])),0);result.push(next);
 }
 for(let i=0;i<rows.length;i+=28){
  const row=rows.subarray(i,i+28);
  if(row[21]!==133){result.push(row);continue;}
  const [x,y,z]=M.apply(inverse,[row[12],row[13],row[14],1]);
  const w=Math.hypot(row[0],row[2]),h=row[5],d=Math.hypot(row[8],row[10]);
  if(key===wingKey){
   const body=[x-w/2,y-h/2,z-d/2,x+w/2,y+h/2,z+d/2];
   const pieces=Y.NongyuanSouthPorch.subtractBox(body,dock).flatMap(q=>Y.NongyuanSouthPorch.subtractBox(q,upperOpening));
   if(pieces.length===1&&pieces[0]===body){result.push(row);continue;}
   changed=true;for(const [a,b,n,e,f,t] of pieces)part(row,(a+e)/2,(b+f)/2,(n+t)/2,e-a,f-b,t-n);
  }else if(z>50.32&&z<50.72&&Math.abs(row[0])>Math.abs(row[2])){
   if(windowKeys.has(key)){changed=true;continue;}
   const cut=y<dock[4]?dock:y>upperOpening[1]&&y<upperOpening[4]?upperOpening:null;
   if(!cut||x+w/2<=cut[0]+.003||x-w/2>=cut[3]-.003){result.push(row);continue;}
   changed=true;for(const [lo,hi] of [[x-w/2,Math.min(x+w/2,cut[0])],[Math.max(x-w/2,cut[3]),x+w/2]]){
    if(hi-lo>.005)part(row,(lo+hi)/2,y,z,hi-lo,h,d);
   }
  }else result.push(row);
 }
 if(!changed)return null;
 const data=new Float32Array(result.length*28);result.forEach((r,i)=>data.set(r,i*28));
 return {data,spatial:Y.Visibility.prepare(data,geometry),geometry,count:result.length};
}
function loadingCourt(engine,frame){
 const stone=new G.Geometry(),walls=new G.Geometry(),glass=new G.Geometry(),metal=new G.Geometry(),guards=new G.Geometry();
 // A public service apron meets the original south yard. The glazed doors
 // remain closed at the back of the recessed loading platform.
 block(stone,-6.52,-.01,44.67,12.54,.12,53.08);
 block(stone,-5.95,.115,44.68,12.47,.91,49.02);
 block(stone,-3.8,.115,49.02,4.50,.91,50.36);
 for(let i=0;i<5;i++){
  const back=50.36+i*.32;block(stone,-.84,.11,back,2.57,.91-(i+1)*(.79/6),back+.32);
 }
 const x0=4.50,x1=12.44,z0=49.40,z1=50.74;
 const a=[x0,.91,z0],b=[x1,.12,z0],c=[x1,.12,z1],d=[x0,.91,z1];
 quad(stone,a,b,c,d,[0,1,0]);quad(stone,d,c,[x1,.11,z1],[x0,.11,z1],[0,0,1]);
 // Both contemporary architectural photographs and the ground panorama show
 // separate piers under transverse beams. The openings extend to the rear wall.
 for(const x of [-6.16,-1.48,4.21,9.88]){
  block(walls,x-.24,.115,49.03,x+.24,5.12,49.62);
  block(walls,x-.30,4.85,44.67,x+.30,5.12,50.22);
 }
 function glazing(x0,y0,x1,y1,z,bays,transom){
  quad(glass,[x0,y0,z],[x1,y0,z],[x1,y1,z],[x0,y1,z],[0,0,1]);
  for(let i=0;i<=bays;i++){
   const x=x0+(x1-x0)*i/bays;block(metal,x-.035,y0,z+.007,x+.035,y1,z+.063);
  }
  for(const y of [y0,transom,y1])block(metal,x0,y-.035,z+.01,x1,y+.035,z+.064);
 }
 // Four groups along the elevated south range and one behind the east return.
 for(const [x0,x1] of [[-4.68,-3.17],[.16,1.73],[2.49,3.98],[7.14,8.77],[19.18,20.95]])glazing(x0,7.24,x1,9.44,50.47,1,8.76);
 glazing(19.05,2.14,22.72,3.86,50.47,3,3.28);glazing(17.32,.48,23.07,.87,50.47,2,.70);
 glazing(-3.82,.92,4.57,4.50,44.71,5,3.04);glazing(7.23,.92,8.62,3.56,44.71,1,2.63);
 function rail(a,b){
  const along=M.norm(M.sub(b,a)),side=M.norm(M.cross(along,[0,1,0])),up=M.norm(M.cross(side,along));
  const corner=(p,i,j)=>M.add(p,M.add(M.mul(side,i*.031),M.mul(up,j*.031)));
  for(const [i,j,k,l] of [[1,1,-1,1],[-1,1,-1,-1],[-1,-1,1,-1],[1,-1,1,1]]){
   quad(guards,corner(a,i,j),corner(b,i,j),corner(b,k,l),corner(a,k,l),M.add(M.mul(side,(i+k)/2),M.mul(up,(j+l)/2)));
  }
 }
 for(const x of [-.98,2.71]){
  for(const [z,y] of [[51.86,.252],[50.43,.78]])block(guards,x-.037,y,z-.037,x+.037,y+.90,z+.037);
  rail([x,1.152,51.86],[x,1.68,50.43]);
 }
 for(const x of [4.57,7.72,10.78]){
  const y=.91-(x-x0)*.79/(x1-x0);block(guards,x-.035,y,z1-.04,x+.035,y+.88,z1+.04);
 }
 rail([4.57,1.783,z1],[10.78,1.165,z1]);
 for(const [key,g,color,mat] of [['deck',stone,'#afa998',24],['walls',walls,'#a7a194',24],['glass',glass,'#52666a',28],['frames',metal,'#797d72',29],['guards',guards,'#8e9288',29]]){
  engine.add('nongyuan133-loading-'+key,g,frame,color,[mat,133,0,0]);
 }
}
function handles(key){return originals.has(key)||key==='cyl8_1'||key===wingKey||key===courseKey||windowKeys.has(key);}
function fit(key,rows,bounds,g){
 if(key==='cyl8_1')return fitRibs(rows,bounds,g);
 if(key===wingKey||key===courseKey||windowKeys.has(key))return fitLoading(key,rows,g);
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
 block(masonry,8.15,12.10,40.7,16.0,13.62,49.6);
 block(masonry,12.45,13.61,41.3,16.0,16.02,49.6);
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
 loadingCourt(engine,frame);
 engine.add('nongyuan133-roof-masonry',masonry,frame,'#aaa394',[24,133,0,0]);
 engine.add('nongyuan133-roof-central-plant',plant,frame,'#a09e93',[29,133,0,0]);
 engine.add('nongyuan133-roof-east-caps',curbs,frame,'#898981',[29,133,0,0]);
}
Y.NongyuanRoofVolumes={emit,handles,fit,get walkArea(){
 const frame=root(),ring=[[-6.52,44.73],[-6.52,52.53],[12.52,52.53],[12.52,44.73],[-6.52,44.73]].map(([x,z])=>{
  const p=M.apply(frame,[x,0,z,1]);return [p[0],p[2]];
 });return {pickId:133,ring};
}};
})(YY);
