/* Street panoramas of the western wall and the whitewashed southern wall show
 * a projecting, weathered coping. The north wall has the same continuous
 * overhang; its cross section is less distinct in the backlit canal view.
 * The Southwest booth's street end is visible in v34/southwest-2018.jpg. */
(function(Y){'use strict';
// The existing courses have 12 mm mortar joints and their own grade fit. Use
// their local slab coordinates (local height is 36 mm) for a crowned top,
// softened shoulders and a narrow lip that casts a line onto the stone.
function coping(){
 const g=new Y.Geo.Geometry();
 const section=[[-.485,-.56],[.485,-.56],[.514,-.26],[.514,.42],[.478,.67],[.15,1.48],[-.15,1.48],[-.478,.67],[-.514,.42],[-.514,-.26]];
 const at=(x,[z,y])=>[x,y,z];
 for(let i=0;i<section.length;i++){
  const a=section[i],b=section[(i+1)%section.length];
  g.quad(at(-.5,a),at(.5,a),at(.5,b),at(-.5,b));
  g.tri([-.5,.3,0],at(-.5,a),at(-.5,b));
  g.tri([.5,.3,0],at(.5,b),at(.5,a));
 }
 return g;
}
function emit(engine){
 const f=Y.CAMPUS.features.find(f=>f.properties.pickId===763);
 if(!f)return;
 const [gx,gz]=f.geometry.coordinates;
 // Same footway tangent as Gate763Details.frame, also available in the
 // incremental bake where the source gate renderer has already been packed.
 const road=Y.CAMPUS.features.find(f=>f.properties.id==='way/628032111')?.geometry.coordinates;
 const j=road?.findIndex(p=>Math.hypot(p[0]-gx,p[1]-gz)<.01);
 if(!(j>0&&j<road.length-1))return;
 const a=road[j-1],b=road[j+1],yaw=Math.atan2(b[0]-a[0],b[1]-a[1]);
 const root=Y.M.transform([gx,.12,gz],[1,1,1],yaw),box=Y.Geo.box(),tube=Y.Geo.cylinder(12);
 function add(name,geom,x,y,z,w,h,d,colour,material){
  const matrix=Y.M.multiply(root,Y.M.transform([x,y,z],[w,h,d]));
  engine.add('southwest-booth-'+name,geom,matrix,colour,[material,763,0,0]);
 }
 const panel=(x,y,z,w,h,d,col,mat)=>add('joinery',box,x,y,z,w,h,d,col,mat);
 const cream='#d3d1bc',sill='#999588',frame='#c5c8be';
 // The window in the near end has a narrow central mullion and low transom.
 // Its sill and the cream render turn the corner onto the canopy-facing wall.
 panel(-2.77,1.90,2.014,.76,1.20,.028,'#546360',5);
 for(const x of [-3.15,-2.77,-2.39])panel(x,1.90,2.039,.052,1.27,.052,frame,29);
 for(const y of [1.28,1.68,2.52])panel(-2.77,y,2.04,.81,.056,.054,frame,29);
 panel(-2.77,1.235,2.055,.91,.058,.128,sill,21);
 panel(-2.70,.755,2.012,2.29,.996,.027,cream,24);
 panel(-1.536,.755,0,.031,.996,3.97,cream,24);
 panel(-2.70,1.27,2.028,2.29,.032,.050,sill,21);
 panel(-1.525,1.27,0,.047,.032,3.98,sill,21);
 // White folded fascia, projecting slab edge and the external corner pipe
 // are visible above and below the rendered panels. Hidden walls are fitted.
 panel(-2.70,2.91,2.105,2.64,.225,.10,'#dbdfd6',29);
 panel(-3.975,2.91,.025,.09,.225,4.20,'#d5dbd2',29);
 panel(-2.70,2.79,2.10,2.65,.024,.122,'#b5b8ae',29);
 panel(-2.70,.18,2.074,2.47,.24,.15,'#978e82',21);
 panel(-1.50,.18,0,.11,.24,4.22,'#978e82',21);
 const px=-1.64,pz=2.076;
 add('downpipe',tube,px,.31,pz,.045,2.50,.045,'#e3e2d6',24);
 for(const y of [.56,1.55,2.61])add('downpipe',tube,px,y,pz,.054,.036,.054,'#b9b8ad',29);
}
Y.PerimeterMasonryDetails={coping,emit};
})(YY);
