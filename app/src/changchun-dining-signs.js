/* East canopy mounted lettering. The Dining Centre photograph shows three open
 * steel frames with the white roman letters on their front edges. The facade
 * axes come from the fitted dining hall. Rail sizes and stand-off are fitted. */
(function(Y){
'use strict';
const plane='854-detail-plane',strut='854-detail-cyl8_1',centres=[40.4,33.3,26.2];
const face=-2.44,front=-2.38,back=-1.06;
function handles(key){return key===plane||key===strut;}
function fit(key,rows,spatial,geometry){
 if(!handles(key))return null;
 const coordinate=Y.ChangchunDiningWest.coordinate,data=[],bounds=[];
 let changed=false;
 for(let i=0,j=0;i<rows.length;i+=28,j+=5){
  const row=rows.subarray(i,i+28),bound=spatial.subarray(j,j+5);
  const depths=key===plane?[-.82,-.85]:[-1.05];
  let shift=null;
  if(row[21]===854&&row[20]===(key===plane?8:9)){
   for(const u of centres)for(const depth of depths){
    const p=coordinate(u,0,depth);
    if(Math.hypot(row[12]-p[0],row[14]-p[2])<.004){
     const mounted=coordinate(u,0,face);shift=[mounted[0]-p[0],mounted[2]-p[2]];
    }
   }
  }
  if(shift){
   changed=true;
   // Replace the three old diagonal rods. All eleven canopy braces stay put.
   if(key===strut)continue;
   const record=row.slice(),box=bound.slice();
   record[12]+=shift[0];record[14]+=shift[1];
   box[0]+=shift[0];box[2]+=shift[1];data.push(...record);bounds.push(...box);
  }else{data.push(...row);bounds.push(...bound);}
 }
 return changed?{geometry,data:Float32Array.from(data),spatial:Float32Array.from(bounds),count:data.length/28}:null;
}
function emit(engine){
 const M=Y.M,g=new Y.Geo.Geometry(),point=Y.ChangchunDiningWest.coordinate;
 function rail(a,b,width){
  const axis=M.norm(M.sub(b,a)),side=M.norm(M.cross(axis,Math.abs(axis[1])>.95?[1,0,0]:[0,1,0]));
  const top=M.cross(axis,side),offset=(p,x,y)=>M.add(p,M.add(M.mul(side,x*width/2),M.mul(top,y*width/2)));
  const ring=p=>[offset(p,-1,-1),offset(p,1,-1),offset(p,1,1),offset(p,-1,1)];
  const start=ring(a),end=ring(b);
  g.quad(...start.slice().reverse());g.quad(...end);
  for(let k=0;k<4;k++){const n=(k+1)%4;g.quad(start[k],start[n],end[n],end[k]);}
 }
 for(const u of centres){
  for(const x of [u-.61,u+.61]){
   const foot=point(x,4.29,front),rearFoot=point(x,4.29,back),head=point(x,6.10,front);
   rail(foot,head,.055);rail(foot,rearFoot,.05);rail(rearFoot,head,.05);
  }
  // Leave 3 mm behind the zero-thickness letter faces to avoid depth ties.
  for(const h of [4.50,5.45]){
   const railDepth=face+.029;
   rail(point(u-.63,h,railDepth),point(u+.63,h,railDepth),.052);
   for(const x of [u-.61,u+.61])rail(point(x,h,railDepth),point(x,h,front),.041);
  }
  rail(point(u-.61,6.10,front),point(u+.61,6.10,front),.05);
 }
 engine.add('changchun854-east-name-frames',g,M.identity(),'#41403e',[9,854,0,0]);
}
Y.ChangchunDiningSigns={handles,fit,emit};
})(YY);
