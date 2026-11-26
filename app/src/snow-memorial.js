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
 const bottom=[],hip=[],rim=[],table=[];
 outline.forEach(([x,z],i)=>{
  bottom.push([x*.91,-.5,z*.90]);
  hip.push([x*(.96+.035*Math.sin(i*1.7)),-.08+.16*Math.sin(i*2.19),z*(.98+.025*Math.cos(i*2))]);
  rim.push([x*.89,.32+.10*Math.sin(i*1.83),z*.81]);
  table.push([x*.78,.50,z*.66]);
 });
 for(let i=0;i<outline.length;i++){
  const j=(i+1)%outline.length;
  for(const [lo,hi] of [[bottom,hip],[hip,rim],[rim,table]]){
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
