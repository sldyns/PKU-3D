/* Snow memorial. Front-face and hewn plinth proportions fitted to PKU field photographs. */
(function(Y){'use strict';const G=Y.Geo,M=Y.M;
const baseKey='snow1105-hewn-base',stoneColour='#d8d5c6';
const width=1.24, height=.70, depth=.24, tabletZ=-.62, seat=.42;
// The archived atlas measures each line against the former 2.10 x 1.00 face.
const inkScaleX=width/2.1;
function frame(){return Y.CAMPUS.features.find(f=>f.properties.pickId===1105).properties.centre;}
function greyStone(){
 const g=new G.Geometry();
 // Viewed from above, the rough front lip (+z) projects beyond the tablet.
 const outline=[[-.46,-.32],[-.32,-.46],[.12,-.49],[.41,-.42],[.49,-.22],[.48,.07],[.50,.27],[.42,.43],[.22,.48],[.06,.46],[-.11,.50],[-.30,.46],[-.46,.34],[-.50,.13],[-.48,-.09]];
 // Front sections of the Rodin hewn-stone mesh. The first four values are
 // normalized outward depths at four levels, from the base to the shoulder.
 // The final two heights fit the visible fractures in the 2025 PKU front view.
 // The rear and footprint stay fitted to the older site observations.
 const front=[
  [.405,.414,.386,.334, .01,.19],[.451,.460,.435,.397,-.10,.22],
  [.464,.479,.444,.414,-.21,.13],[.479,.493,.461,.433,-.19,.26],
  [.477,.495,.475,.448,-.16,.18],[.472,.489,.487,.434,-.10,.30],
  [.466,.489,.481,.393,-.13,.15],[.479,.494,.456,.394,-.10,.22],
  [.480,.491,.440,.399,-.09,.14],[.469,.472,.427,.399,-.13,.13],
  [.456,.457,.428,.400,-.06,.32],[.401,.418,.396,.370, .02,.22],
  [.340,.356,.343,.298, .00,.17]
 ];
 const rings=[[],[],[],[],[]];
 function section(points){points.forEach((point,k)=>rings[k].push(point));}
 function originalSection(i){
  const [x,z]=outline[i];
  const low=[x*.91,-.5,z*.90],hip=[x*(.96+.035*Math.sin(i*1.7)),
   -.08+.16*Math.sin(i*2.19),z*(.98+.025*Math.cos(i*2))];
  section([low,low.map((v,k)=>(v+hip[k])/2),hip,
   [x*.89,.32+.10*Math.sin(i*1.83),z*.81],[x*.78,.5,z*.66]]);
 }
 // Join the measured front arc to the original two shoulders.
 for(let i=0;i<=6;i++)originalSection(i);
 for(let j=front.length-1;j>=0;j--){
  const x=(j-6)/15,[foot,knee,lip,crest,lipY,crestY]=front[j];
  section([[x*.91,-.5,foot*.92],[x*.98,-.29,knee],[x,lipY,lip],
   [x*.96,crestY,crest],[x*.78,.5,crest*.80]]);
 }
 for(let i=12;i<outline.length;i++)originalSection(i);
 const bottom=rings[0],table=rings[4];
 for(let i=0;i<bottom.length;i++){
  const j=(i+1)%bottom.length;
  for(let k=0;k<rings.length-1;k++){
   const lo=rings[k],hi=rings[k+1];
   g.tri(lo[i],hi[i],lo[j]);g.tri(lo[j],hi[i],hi[j]);
  }
  g.tri([0,.5,0],table[j],table[i]);g.tri([0,-.5,0],bottom[i],bottom[j]);
 }
 return g;
}
function stoneParts(){
 const [cx,cz]=frame(),r=Math.PI;
 const at=(x,y,z,size)=>M.transform([cx-x,y,cz-z],size,r);
 return [
  [at(0,seat+height/2,tabletZ,[width,height,depth]),stoneColour],
  [at(.005,.135,.65,[1.37,.024,.72]),'#a9a69c'],
  [at(-.005,.135,1.327,[1.37,.024,.606]),'#a9a69c']
 ];
}
function emit(engine){
 const [cx,cz]=frame(),h=.34;
 const add=(key,g,m,c,mat)=>engine.add(key,g,m,c,[mat,1105,0,0]);
 add(baseKey,greyStone(),M.transform([cx,seat-h/2,cz+.48],[2.18,h,1.21],Math.PI),'#86847d',22);
 // The yard here is grass at TIN +.035 and the mapped footpath at +.120.
 // Feather the shoulders back to the lawn. The centre meets the footpath.
 const outline=[[-.86,-1.22],[.85,-1.22],[1.28,-.91],[1.39,-.29],[1.32,.27],[1.14,.75],[.97,1.55],[.72,1.67],[-.75,1.65],[-1.03,1.48],[-1.18,.79],[-1.35,.30],[-1.39,-.37],[-1.24,-.94]];
 const soil=new G.Geometry(),inner=[],outer=[],buried=[];
 for(const [u,v] of outline){
  inner.push([cx-u*.81,.13,cz-v*.81]);outer.push([cx-u,Math.abs(u)>1.07?.04:.126,cz-v]);buried.push([cx-u,.026,cz-v]);
 }
 for(let i=0;i<inner.length;i++){
  const j=(i+1)%inner.length;
  soil.tri([cx,.13,cz],inner[j],inner[i]);soil.quad(inner[i],inner[j],outer[j],outer[i]);soil.quad(outer[i],outer[j],buried[j],buried[i]);
 }
 add('site-walk-snow-earth',soil,M.identity(),'#877666',24);
}
// Adapt the three archived shared-cube rows in place, before terrain placement.
// This keeps every other cube's index and the original instance allocation.
function fitLegacyBox(row,i){
 const depth=Math.hypot(row[i+8],row[i+10]);
 const index=Math.abs(depth-.24)<.001&&Math.abs(row[i+5]-1)<.001?0:
  Math.abs(depth-3.4)<.001?1:Math.abs(depth-1.65)<.001?2:-1;
 if(index<0)return;
 const [m,c]=stoneParts()[index];row.set(m,i);row.set(M.color(c),i+16);
}
function fitLegacyLabel(rows,i){
 if(rows[i+21]!==1105||rows[i+20]!==8)return false;
 const [cx,cz]=frame();
 if(Math.abs(rows[i+14]-(cz+.603))>.001)return false;
 rows[i]*=inkScaleX;rows[i+5]*=height;
 rows[i+12]=cx+(rows[i+12]-cx)*inkScaleX;
 rows[i+13]=seat+height*(rows[i+13]-.40);
 rows[i+14]=cz-tabletZ-depth/2-.003;
 return true;
}
Y.SnowMemorial={emit,baseKey,fitLegacyBox,fitLegacyLabel};
})(YY);
