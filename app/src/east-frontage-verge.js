/* Public slow-traffic frontage on Zhongguancun North Street. The city's
 * December 2024 completion report and the January 2025 photos distinguish
 * two cross sections either side of the footbridge. The summer and winter
 * orthophotos locate the planting strips; widths and shrub heights are fits. */
(function(Y){
'use strict';
const soilTop=.086,stoneTop=.178,asphaltTop=.094,lip=.16;
const finish={
 cycle:['#646763',15],kerb:['#b9b6aa',21],soil:['#766855',38],hedge:['#526344',33]
};
const point=(u,h,z)=>[Y.EastFrontagePaving.northWalkEdge(z)+u,h,z];
function strip(g,lo,hi,a,b){
 // Each endpoint stores (offset from the existing outer kerb, height).
 g.quad(point(...a,lo),point(...a,hi),point(...b,hi),point(...b,lo));
}
function bed(g,lo,hi,left,right,inner){
 const kerb=g.kerb;
 // On the northern section the walk already owns the inner cap and slope.
 if(inner){
  strip(kerb,lo,hi,[left-lip,asphaltTop],[left-lip,stoneTop-.018]);
  strip(kerb,lo,hi,[left-lip,stoneTop-.018],[left-.13,stoneTop]);
  strip(kerb,lo,hi,[left-.13,stoneTop],[left,stoneTop]);
 }
 strip(kerb,lo,hi,[left,inner?stoneTop:.105],[left,soilTop]);
 strip(g.soil,lo,hi,[left,soilTop],[right,soilTop]);
 strip(kerb,lo,hi,[right,soilTop],[right,stoneTop]);
 strip(kerb,lo,hi,[right,stoneTop],[right+.13,stoneTop]);
 strip(kerb,lo,hi,[right+.13,stoneTop],[right+lip,stoneTop-.018]);
 strip(kerb,lo,hi,[right+lip,stoneTop-.018],[right+lip,asphaltTop]);
}
// Rounded, broken leaf tips along the top and sides of the low planting.
// The restrained variation is a representation of the shrub cover, not an
// inventory of individual plants.
const profile=[[.025,.035],[.034,.46],[.15,.86],[.36,.98],[.64,1],[.87,.85],[.965,.48],[.975,.035]];
function shrubs(g,lo,hi,left,right){
 const count=Math.ceil((hi-lo)/.67),random=Y.M.rng(Math.round(-lo*41));
 let last;
 for(let i=0;i<=count;i++){
  const z=lo+(hi-lo)*i/count;
  const end=Math.min(1,i/2,(count-i)/2),taper=.09*(1-end);
  const height=(.31+.052*Math.sin((z-lo)*.54)+.045*random())*(.68+.32*end);
  const row=profile.map(([u,v])=>{
   const offset=left+(right-left)*(taper+(1-2*taper)*u)+.022*(random()-.5);
   return point(offset,soilTop+.023+height*v+.023*(random()-.5),z);
  });
  if(last){
   for(let j=1;j<row.length;j++)g.quad(last[j-1],row[j-1],row[j],last[j]);
   // Short paired blades lift off the silhouette without a transparent draw.
   for(const j of [1,3,5]){
    const at=Y.M.lerp(last[j],row[j],.16+.68*random());
    const side=j===1?-1:j===5?1:0;
    const tip=[at[0]+side*(.025+.025*random()),at[1]+.034+.025*random(),at[2]+.046];
    const rib=[(at[0]+tip[0])*.5,(at[1]+tip[1])*.5+.008,(at[2]+tip[2])*.5];
    const a=[rib[0]-.022,rib[1],rib[2]+.008],b=[rib[0]+.022,rib[1],rib[2]-.008];
    g.tri(at,a,tip);g.tri(at,tip,b);
   }
  }
  if(i===0||i===count){
   const cap=i===0?row:row.slice().reverse();
   for(let j=1;j+1<cap.length;j++)g.tri(cap[0],cap[j],cap[j+1]);
  }
  last=row;
 }
}
function emit(engine){
 const g=Object.fromEntries(Object.keys(finish).map(key=>[key,new Y.Geo.Geometry()]));
 // The northern photo looks south towards the bridge. The hedge directly
 // borders the walk. Only the publicly visible road-edge riding strip is
 // included here; the four-lane carriageway itself is outside this mesh.
 bed(g,-342,-305,0,2.04,false);
 shrubs(g.hedge,-341.9,-305.1,0,2.04);
 strip(g.cycle,-342,-305,[2.04+lip,asphaltTop],[4.95,asphaltTop]);
 // South of the bridge the former parking area became a separated asphalt
 // cycleway, with the planted island on its street side. Stop at the island
 // tip ahead of the mapped cycleway 136597110 and clear of the bus platform.
 strip(g.kerb,-212,-104,[0,.105],[0,asphaltTop]);
 strip(g.cycle,-212,-104,[0,asphaltTop],[3.37-lip,asphaltTop]);
 bed(g,-212,-104,3.37,6.66,true);
 shrubs(g.hedge,-211.9,-104.1,3.37,6.66);
 for(const [part,[colour,material]] of Object.entries(finish)){
  // Only the kerbs, asphalt and soil provide ground for feet and roots.
  const key=part==='hedge'?'site-verge-east-hedge':'site-walk-east-verge-'+part;
  engine.add(key,g[part],Y.M.identity(),colour,[material,0,0,0]);
 }
}
Y.EastFrontageVerge={emit};
})(YY);
