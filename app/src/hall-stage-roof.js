/* The south elevation and the January 2026 overhead image both show four
 * straight tile fields meeting near the centre of the stage tower. */
(function(Y){'use strict';
const roofKey='v30-clipped-45-hall-#636968|2|0',M=Y.M,G=Y.Geo;
const eave=30.02,crest=34.70,cx=0,cz=-9,halfWidth=23.45,halfDepth=24.95;
function fitField(source,geometry){
 // This clipped mesh also contains the independent lower roofs of the wings.
 const src=geometry.v,kept=[];
 let removed=0;
 for(let i=0;i<src.length;i+=24){
  const a=src[i+1],b=src[i+9],c=src[i+17];
  if(Math.min(a,b,c)>26){removed++;continue;}
  if(Math.max(a,b,c)>26)throw Error('Review the separation of Centennial Hall roof planes');
  for(let k=i;k<i+24;k++)kept.push(src[k]);
 }
 if(!removed||!kept.length)throw Error('Missing Centennial Hall roof field');
 const mesh={v:new Float32Array(kept)};
 return {geometry:mesh,data:source,count:1,spatial:Y.Visibility.prepare(source,mesh)};
}
function fitRidge(rows,i){
 // The finishing tile at the apex replaces the long east-west ridge of the
 // former roof. The two lower wings use the same cube with shorter spans.
 if(rows[i+20]!==2||Math.abs(rows[i+5]-.15966)>.003||
    Math.abs(Math.hypot(rows[i],rows[i+2])-22.70)>.05)return false;
 const k=.24/Math.hypot(rows[i],rows[i+2]);
 rows[i]*=k;rows[i+2]*=k;
 // The published 34.8 m is the top of the finishing tile, above the site pad.
 rows[i+13]=34.8-rows[i+5]/2;
 return true;
}
function emit(engine,frame){
 const bed=new G.Geometry(),tiles=new G.Geometry(),caps=new G.Geometry();
 const corners=[[-halfWidth,cz-halfDepth],[halfWidth,cz-halfDepth],[halfWidth,cz+halfDepth],[-halfWidth,cz+halfDepth]];
 const p=(v,h)=>[v[0],h,v[1]],apex=[cx,crest,cz];
 const add=(key,g,colour,mat)=>engine.add('centennial-stage-'+key,g,frame,colour,[mat,45,0,0]);
 // The straight cap tiles preserve their section to the hip, where each rib
 // is clipped by the diagonal of the actual roof plane.
 for(let side=0;side<4;side++){
  const a=corners[side],b=corners[(side+1)%4],length=Math.hypot(b[0]-a[0],b[1]-a[1]),ex=(b[0]-a[0])/length,ez=(b[1]-a[1])/length;
  const clipDepth=side%2?halfWidth:halfDepth,nx=-ez,nz=ex;
  bed.tri(p(a,eave),apex,p(b,eave));
  const xScale=Math.hypot(frame[0]*ex+frame[8]*ez,frame[2]*ex+frame[10]*ez);
  const count=Math.max(1,Math.round(length*xScale/.30)),pitch=length/count;
  for(let rib=0;rib<count;rib++){
   function at(k,end){
    const t=k/6,offset=(rib+.5+(t-.5)*.74)*pitch;
    const depth=end?clipDepth*(1-Math.abs(2*offset/length-1)):0;
    const raise=.012+.078*Math.sin(t*Math.PI);
    return [a[0]+ex*offset+nx*depth,eave+depth/clipDepth*(crest-eave)+raise,a[1]+ez*offset+nz*depth];
   }
   for(let j=0;j<6;j++)tiles.quad(at(j,false),at(j,true),at(j+1,true),at(j+1,false));
  }
  // The rolled hip covers the ends of the interlocking tiles on both faces.
  const start=p(a,eave+.045),finish=[cx,crest+.045,cz],axis=M.norm(M.sub(finish,start));
  const h=M.norm(M.cross(axis,[0,1,0])),v=M.norm(M.cross(h,axis));
  const ring=(point,j)=>M.add(point,M.add(M.mul(h,.165*Math.cos(j*Math.PI/8)),M.mul(v,.125*Math.sin(j*Math.PI/8))));
  for(let j=0;j<8;j++)caps.quad(ring(start,j),ring(finish,j),ring(finish,j+1),ring(start,j+1));
 }
 add('tile-beds',bed,'#626867',2);add('tile-ribs',tiles,'#696c69',25);add('hip-caps',caps,'#646863',25);
}
Y.HallStageRoof={roofKey,fitField,fitRidge,emit};
})(YY);
