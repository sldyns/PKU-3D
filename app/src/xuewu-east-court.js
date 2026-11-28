/* The 2024 PKU Campus Services panorama and two clear Wayback orthoimagery
 * releases place the flush fountain apron immediately east of the small lawn.
 * The stonework is shown with its water off. All positions are in campus metres. */
(function(Y){
 'use strict';
 const seam=[-210.90,479.8],angle=.026,cs=Math.cos(angle),sn=Math.sin(angle);
 const grassWidth=6.0,deckWidth=7.25,halfDepth=4.40;
 function vertex(x,y,z){return [seam[0]+x*cs+z*sn,y,seam[1]-x*sn+z*cs];}
 function approach(){
  // Existing Yannan Road centreline, southeast of the lawn. The central
  // sightline falls between the fountain apron and the four east door bays.
  return {p:[-184.0,502.2755],yaw:-1.158,pitch:-.018};
 }
 function emit(engine){
  const G=Y.Geo.Geometry,apron=new G(),grass=new G(),stone=new G(),metal=new G(),outlet=new G();
  const level=.072,edging=.19;
  function rect(mesh,x0,z0,x1,z1,y=level){
   mesh.quad(vertex(x0,y,z0),vertex(x0,y,z1),vertex(x1,y,z1),vertex(x1,y,z0));
  }
  // The two rectangles meet along a narrow band. The lateral paths reach
  // the old avenue on the west; nothing bars a pedestrian crossing the apron.
  const west=-11.9,east=deckWidth+.48,outerNorth=-halfDepth-1.70,outerSouth=halfDepth+1.72;
  rect(apron,west,outerNorth,east,-halfDepth);
  rect(apron,west,halfDepth,east,outerSouth);
  rect(apron,west,-halfDepth,-grassWidth,halfDepth);
  rect(apron,deckWidth,-halfDepth,east,halfDepth);
  rect(apron,-grassWidth,-halfDepth,0,-halfDepth+edging);
  rect(apron,-grassWidth,halfDepth-edging,0,halfDepth);
  rect(apron,-grassWidth,-halfDepth+edging,-grassWidth+edging,halfDepth-edging);
  rect(apron,-edging,-halfDepth+edging,0,halfDepth-edging);
  rect(grass,-grassWidth+edging,-halfDepth+edging,-edging,halfDepth-edging,level-.011);

  // Four longitudinal lines of dark outlet positions and five transverse
  // bands can be resolved in the 2024 overhead image. Exact hardware
  // dimensions are fitted. Stone, insert and outlet have disjoint top faces.
  const cols=4,rows=5,halfPlate=.19,bore=.065;
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
   const l=i*deckWidth/cols,r=(i+1)*deckWidth/cols;
   const n=-halfDepth+2*halfDepth*j/rows,s=-halfDepth+2*halfDepth*(j+1)/rows;
   const x=(l+r)/2,z=(n+s)/2;
   rect(stone,l,n,r,z-halfPlate);
   rect(stone,l,z+halfPlate,r,s);
   rect(stone,l,z-halfPlate,x-halfPlate,z+halfPlate);
   rect(stone,x+halfPlate,z-halfPlate,r,z+halfPlate);
   function ringPoint(k,square){
    // Start at a square corner to keep the insert flush against the flagstone.
    const a=Math.PI/4-k*Math.PI/8,dx=Math.cos(a),dz=Math.sin(a);
    const radius=square?halfPlate/Math.max(Math.abs(dx),Math.abs(dz)):bore;
    return vertex(x+dx*radius,level,z+dz*radius);
   }
   const center=vertex(x,level-.006,z);
   for(let k=0;k<16;k++){
    const a=ringPoint(k,true),b=ringPoint(k+1,true),c=ringPoint(k+1,false),d=ringPoint(k,false);
    metal.quad(a,b,c,d);
    outlet.tri(center,d,c);
   }
  }
  for(const [key,g,color,material] of [
   ['paths',apron,'#b9b8ab',26],['lawn',grass,'#839268',0],['spray-deck',stone,'#aaa99f',26],
   ['inserts',metal,'#797e78',9],['outlets',outlet,'#404641',9]
  ])engine.add('site-walk-xuewu128-east-'+key,g,Y.M.identity(),color,[material,128,0,0]);
 }
 Y.XuewuEastCourt={emit,approach};
})(YY);
