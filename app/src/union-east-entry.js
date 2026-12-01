/* East door of the union's Xiaobailou, on the low south approach to
 * Yannan Garden. The March 2026 walking film shows the leaves, grilles,
 * stone sill, lamps and shallow canopy together. Dimensions are fitted. */
(function(Y){
'use strict';
const id=1339,prefix='union-east-entry-',x=-139.57,z=481.40;
const lower=.275,landing=.415,door=.024,face=.155,half=.81;
const topKey=prefix+'steps',leafKey=prefix+'leaves';
const area={pickId:id,ring:[
 [x,z-half],[x+1.154,z-half],[x+1.154,z+half],[x,z+half],[x,z-half]
]};
function emit(engine){
 const G=Y.Geo,groups=new Map(),cube=G.box(),root=Y.M.transform([x,0,z],[1,1,1],0);
 // u runs south along the jambs; d runs east towards the alley.
 function group(k){
  if(!groups.has(k))groups.set(k,new G.Geometry());
  return groups.get(k);
 }
 function box(k,u,h,d,w,height,depth){
  const g=group(k);
  for(let i=0;i<cube.v.length;i+=8){
   const v=cube.v;
   g.vertex([d+v[i]*depth,h+v[i+1]*height,u+v[i+2]*w],v.slice(i+3,i+6),[v[i+6],v[i+7]]);
  }
 }
 // The photographic reveal sits within the original roof projection. Its
 // back is the existing masonry, which remains the closed interior.
 const sideHalf=(6.66-half)/2,sideCentre=half+sideHalf;
 for(const s of [-1,1]){
  box('plaster',s*sideCentre,3.63,face/2,sideHalf*2,6.30,face);
  box('plinth',s*sideCentre,.291,.087,sideHalf*2,.578,.174);
 }
 box('plaster',0,4.885,face/2,2*half,3.79,face);
 // Two short stone treads with a broad upper landing directly at the door.
 box('steps',0,lower/2,.626,2.32,lower,1.06);
 box('steps',0,(lower+landing)/2,.421,2.32,landing-lower,.846);
 for(const s of [-1,1]){
  const u=s*.39;
  box('leaves',u,1.55,door,.767,2.24,.040);
  box('pane',u,1.91,.049,.585,.795,.014);
  for(const sign of [-1,1])box('trim',u+sign*.305,1.91,.063,.028,.856,.028);
  for(const h of [1.50,2.317])box('trim',u,h,.063,.631,.028,.028);
  // A raised lower panel, set within the leaf with a narrow border.
  box('trim',u,.871,.047,.582,.705,.021);
  box('leaves',u,.871,.060,.535,.651,.012);
  box('iron',s*.075,1.31,.067,.056,.23,.033);
  box('iron',s*.112,1.355,.109,.146,.035,.075);
 }
 for(const u of [-.79,.79])box('trim',u,1.714,.045,.044,2.596,.073);
 box('pane',0,2.819,.043,1.552,.285,.022);
 for(const h of [2.659,2.984])box('trim',0,h,.055,1.607,.051,.086);
 // Thin grille bars are merged into a single draw. Use actual strips so
 // the dark glazing can still be seen between the diagonals at eye height.
 function bar(a,b,width){
  const [u,h]=a,[v,t]=b,l=Math.hypot(v-u,t-h);
  const du=-(t-h)*width/(2*l),dh=(v-u)*width/(2*l),d=.082;
  group('trim').quad([d,h+dh,u+du],[d,t+dh,v+du],[d,t-dh,v-du],[d,h-dh,u-du],[1,0,0]);
  // The outside face normal is +X. UVs are immaterial on the painted metal.
 }
 function lattice(centre,w,bottom,middle,top,n){
  const start=centre-w/2,step=w/n;
  for(let i=0;i<=n;i++){
   const u=start+i*step;
   if(middle>bottom)bar([u,bottom],[u,middle],.012);
   if(i<n){
    bar([u,middle],[u+step,top],.013);
    bar([u+step,middle],[u,top],.013);
   }
  }
 }
 for(const s of [-1,1]){
  lattice(s*.39,.55,1.531,2.00,2.293,5);
  for(const h of [1.65,1.78,1.92])bar([s*.39-.275,h],[s*.39+.275,h],.015);
 }
 lattice(0,1.49,2.703,2.735,2.951,13);
 // A pale soffit, edged by a thin darker metal flashing.
 box('trim',0,3.292,.465,2.85,.092,.964);
 box('plinth',0,3.349,.465,2.87,.022,.986);
 for(const s of [-1,1]){
  const u=s>0?1.12:-1.24,h=s>0?2.825:2.78,d=.333;
  box('iron',u,h,.21,.115,.176,.12);
  box('iron',u,h+.084,.281,.052,.043,.17);
  const lamp=group('lamp'),iron=group('iron'),base=h-.119,cap=h+.139;
  const corner=(w,i,y)=>[d+(i<2?-w:w),y,u+([0,3].includes(i)?-w:w)];
  for(let j=0;j<4;j++){
   const k=(j+1)%4;
   lamp.quad(corner(.066,j,base),corner(.066,k,base),corner(.108,k,cap),corner(.108,j,cap));
   iron.tri(corner(.117,j,cap+.014),corner(.117,k,cap+.014),[d,cap+.108,u]);
   const a=corner(.066,j,base),b=corner(.108,j,cap);
   iron.quad([a[0]-.006,a[1],a[2]],[b[0]-.006,b[1],b[2]],[b[0]+.006,b[1],b[2]],[a[0]+.006,a[1],a[2]]);
  }
  box('iron',u,base-.021,d,.132,.043,.132);
  box('iron',u,cap,d,.231,.028,.231);
 }
 // The separate twin-head emergency light sits outside the south lantern.
 box('trim',1.46,2.89,.201,.235,.139,.088);
 for(const u of [1.392,1.519]){
  box('iron',u,3.002,.220,.116,.080,.068);
  box('lamp',u,3.004,.257,.096,.059,.010);
 }
 const finishes={plaster:['#e4e0d3',24],plinth:['#585752',10],steps:['#bdb7a7',10],
  leaves:['#d1cdbb',24],trim:['#dedacb',18],pane:['#324044',9],iron:['#383634',18],lamp:['#c0bca5',9]};
 for(const [key,g] of groups){
  const [color,material]=finishes[key];
  engine.add(prefix+key,g,root,color,[material,id,0,0]);
 }
}
function collect(key,geometry,rows,Y,court,wall,paving){
 if(key!==topKey && key!==leafKey)return;
 const verts=geometry().v;
 for(let i=0;i<rows.length;i+=28){
  const matrix=rows.subarray(i,i+16);
  for(let j=0;j<verts.length;j+=24){
   const normal=verts[j+4];
   if(key===leafKey && Math.abs(verts[j+3]-1)>.001)continue;
   if(key===topKey && normal<.999)continue;
   const tri=[0,8,16].map(k=>Y.M.apply(matrix,[verts[j+k],verts[j+k+1],verts[j+k+2],1]).slice(0,3));
   if(key===topKey){court(id,tri);paving(tri);}else wall(id,tri);
  }
 }
}
Y.UnionEastEntry={emit,collect,area};
})(YY);
