/* East approach to Yifu Yuan. The September 2013 street photographs show square
 * paving on both sides of the approach. The later Wayback orthophotos retain
 * the bicycle court and show a straight lawn edge north of the path. */
(function(Y){'use strict';
// The four east-west parking bands recur in the street views and later aerials.
// Each module holds four upright wheel slots. Occupancy and paint are illustrative.
const rows=[-3.9,3.15,8.1,13.25],stations=[4.8,7.6,10.4,15.15,17.95,20.75,24.95];
const parked=[[1,-1,2,0,1,3,2],[0,2,1,3,0,2,3],[-1,3,2,1,-1,0,2],[2,0,-1,3,1,2,0]];
const rackKey='science2-parking-wheel-rack',endKey='science2-parking-end-rail';
function rackMesh(end){
 const g=new Y.Geo.Geometry();
 // Smoothly join successive tube sections. An open tube's ends meet the base.
 function rail(path,radius){
  const dir=Y.M.norm(Y.M.sub(path.at(-1),path[0]));
  const ref=Math.abs(dir[0])>.9||end?[0,0,1]:[1,0,0];
  const rings=path.map((p,i)=>{
   const tangent=Y.M.norm(Y.M.sub(path[Math.min(i+1,path.length-1)],path[Math.max(0,i-1)]));
   const axis=Math.abs(Y.M.dot(tangent,ref))>.96?[0,1,0]:ref;
   const a=Y.M.norm(Y.M.cross(tangent,axis)),b=Y.M.cross(tangent,a);
   return Array.from({length:6},(_,j)=>p.map((v,k)=>v+radius*(a[k]*Math.cos(j*Math.PI/3)+b[k]*Math.sin(j*Math.PI/3))));
  });
  for(let i=1;i<rings.length;i++)for(let j=0;j<6;j++){
   const k=(j+1)%6;g.quad(rings[i-1][j],rings[i-1][k],rings[i][k],rings[i][j]);
  }
 }
 if(end){
  rail([[-.94,.07,0],[.94,.07,0]],.033);
  for(let j=0;j<7;j++){
   const x=(j-3)*.264,r=.104,arch=[[x-r,.075,0]];
   for(let n=0;n<=6;n++){const angle=Math.PI*n/6;arch.push([x-r*Math.cos(angle),.5+r*Math.sin(angle),0]);}
   arch.push([x+r,.075,0]);rail(arch,.018);
  }
  for(const x of [-.92,.92]){
   rail([[x,.025,-.19],[x,.025,.19]],.025);rail([[x,.025,0],[x,.67,0]],.026);
  }
 }else{
  for(const z of [-.22,.22])rail([[-1.31,.025,z],[1.31,.025,z]],.025);
  for(const slot of [-.99,-.33,.33,.99])for(const side of [-1,1]){
   const x=slot+side*.064,arch=[];
   for(let n=0;n<=6;n++){const a=n*Math.PI/6;arch.push([x,.026+.305*Math.sin(a),-.22*Math.cos(a)]);}
   rail(arch,.016);
  }
 }
 return g;
}
function parking(engine,world,heading){
 const rack=rackMesh(false),end=rackMesh(true),bike=Y.ScienceTwoParkedBicycle.parts();
 const terrain=engine.terrain||Y.CampusTerrain,paint=['#425c68','#98524e','#5b6460','#c2c4bb','#3d4744','#69857b'];
 function placed(a,b,yaw,span){
  const [x,,z]=world([a,b],.12),m=Y.M.transform([x,.12,z],[1,1,1],yaw);
  if(terrain?.ready){
   // Shear the shared prototype along its supports. Terrain.place adds the
   // local ground datum once, individually for each unpicked outdoor fixture.
   const h=d=>terrain.height(x+d*m[0],z+d*m[2]);
   const lo=h(-span),hi=h(span);m[1]=(hi-lo)/(2*span);m[13]+=(hi+lo)/2-h(0);
  }
  return m;
 }
 for(const [row,b] of rows.entries()){
  for(const [col,a] of stations.entries()){
   engine.add(rackKey,rack,placed(a,b,heading,1.31),'#babcb3',[29,0,0,0]);
   const slot=parked[row][col];if(slot<0)continue;
   const facing=(row+col)%3===1?-1:1,turn=((col*2+row)%5-2)*.035;
   const yaw=heading-facing*Math.PI/2+turn;
   const bikeAlong=a+(slot-1.5)*.66-.535*Math.cos(yaw-heading);
   const bikeAcross=b+.535*Math.sin(yaw-heading);
   const m=placed(bikeAlong,bikeAcross,yaw,.535);
   for(const part of bike){
    if(part.key.endsWith('-basket')&&(col+row)%3!==0)continue;
    const colour=part.key.endsWith('-frame')?paint[(col*3+row*2+slot)%paint.length]:part.color;
    engine.add(part.key,part.g,m,colour,[part.material,0,0,0]);
   }
  }
  // Short pale hoop panels close the street-facing ends of the rows. Each
  // photographed aisle opens separately onto the service road.
  engine.add(endKey,end,placed(26.94,b,heading-Math.PI/2,.92),'#cecec2',[29,0,0,0]);
 }
}
function emit(engine){
 const mouth=Y.ScienceTwoEastPassage,portal=mouth.portal,junction=[443.032,305.3];
 const dx=junction[0]-portal[0],dz=junction[1]-portal[1],length=Math.hypot(dx,dz),c=dx/length,s=dz/length;
 // Along the mapped path, then across it towards the south.
 const local=([x,z])=>[c*(x-portal[0])+s*(z-portal[1]),-s*(x-portal[0])+c*(z-portal[1])];
 const world=([a,b],h)=>[portal[0]+c*a-s*b,h,portal[1]+s*a+c*b];
 const at=(p,q,b)=>[p[0]+(q[0]-p[0])*(b-p[1])/(q[1]-p[1]),b];
 const [streetN,streetMid,streetS]=[[434.118741,205.258272],[441.036752,305.437788],[444.581752,356.769792]].map(local);
 // Three vertices of the existing four-metre service road's west edge.
 const street=b=>at(b<streetMid[1]?streetN:streetS,streetMid,b);
 const [wingN,wingCorner,recess]=[[417.3,245.486],[420.025,300.637],[412.441,301.003]].map(local);
 const [southWest,southEast]=[[412.398,324.265],[438.873,323.577]].map(local);
 const floor=(u,v)=>local(mouth.point(u,v)),lipN=floor(-.50,-mouth.halfWidth),lipS=floor(-.50,mouth.halfWidth);
 // Both sides meet the original path exactly at +/-0.85 m. The opening's
 // wider floor projects 0.50 m from the facade and retains its own threshold.
 const lawnEdge=-8.1,northWall=at(wingN,wingCorner,lawnEdge),northRoad=street(lawnEdge);
 const north=[northWall,wingCorner,recess,floor(0,-mouth.halfWidth),lipN,at(lipN,lipS,-.85),street(-.85),northRoad];
 const south=[at(lipN,lipS,.85),lipS,floor(0,mouth.halfWidth),local([413.192,316.015]),southWest,southEast,street(southEast[1]),street(.85)];
 const paving=new Y.Geo.Geometry(),curb=new Y.Geo.Geometry(),grass=new Y.Geo.Geometry();
 function top(mesh,ring,h){
  for(const tri of Y.Footprints.capTriangles([[...ring,ring[0]]])){
   // Material 55 has a .60 x .30 m cell. The photographs resolve square
   // flags, so use half scale across the path for an aligned .60 m grid.
   mesh.tri(...tri.map(p=>world(p,h)),tri.map(([a,b])=>[a,b*.5]));
  }
 }
 top(paving,north,.12);top(paving,south,.12);
 // Match the mapped green's original .035 m height. Extend its northeast
 // side straight past the old diagonal corner to the fitted lawn/stone edge.
 const [oldCorner,bend,straight]=[[430.64,304.878],[438.395,290],[436.243,247.096]].map(local);
 const lawnLeft=at(bend,oldCorner,lawnEdge),lawnRight=at(straight,bend,lawnEdge);
 top(grass,[bend,lawnLeft,lawnRight],.035);
 function edge(p,q){
  curb.quad(world(p,.12),world(q,.12),world(q,.015),world(p,.015));
 }
 edge(northWall,northRoad);edge(street(southEast[1]),southEast);edge(southEast,southWest);
 edge(southWest,local([413.192,316.015]));
 const id=Y.M.identity(),prefix='site-walk-science2-east-';
 engine.add(prefix+'flags',paving,id,'#aaa9a2',[55,26,0,0]);
 engine.add(prefix+'edging',curb,id,'#96978e',[24,26,0,0]);
 engine.add(prefix+'lawn',grass,id,'#aebf95',[0,0,0,0]);
 parking(engine,world,-Math.atan2(s,c));
}
Y.ScienceTwoEastForecourt={emit};
})(YY);
