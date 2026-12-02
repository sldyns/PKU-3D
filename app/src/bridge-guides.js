/* Prepared route strips use the same compact triangle format as the walking floors. */
(function(Y){'use strict';
let guides={},decode,sample;
function fit(key){
 const id=/^route-(\d+)(?:-|$)/.exec(key),points=id&&guides[id[1]];
 if(!points)return null;
 const {p,indices}=decode(points);
 const g=new Y.Geo.Geometry(),up=[[0,1,0],[0,1,0],[0,1,0]];
 for(let i=0;i<indices.length;i+=3){
  const v=[indices[i]*3,indices[i+1]*3,indices[i+2]*3].map(k=>[p[k],p[k+1]+.20,p[k+2]]);
  g.tri(...v,undefined,up);
 }
 return {v:new Float32Array(g.v)};
}
// The packet stores the support plane. Only the drawn highlight is lifted.
function floor(id,x,z){return guides[id]&&sample?sample(guides[id],x,z):null;}
Y.BridgeGuides={fit,floor,has:id=>Object.hasOwn(guides,id),install:(next,unpack,query)=>{
 guides=next||{};decode=unpack;sample=query;
}};
})(YY);
