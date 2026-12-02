/* The two September 2013 views of the northern west door show a clipped
   hedge inside the south lawn beside the approach. The canopy obscures
   parts of the line in later imagery. Width and height are photographic fits. */
(function(Y){
'use strict';
function emit(engine){
 const lawn=Y.CAMPUS.landcover.find(f=>f.id==='way/1100981088');
 const [a,b]=lawn.ring,dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);
 // Keep the foliage inside the mapped grass. The east end stops before
 // the walking strip turns south at the foot of the existing stone apron.
 const at=d=>[a[0]+(dx*d-dz*.62)/len,a[1]+(dz*d+dx*.62)/len];
 Y.BeigongGarden.plantLine(engine,at(.75),at(len-4.35),.92,.73);
}
Y.ScienceOneNorthHedge={emit};
})(YY);
