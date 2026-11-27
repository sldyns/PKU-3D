/* West Gate heritage display. A documented 2023 retrofit kept both gutters
   beside the path, moved the eastern stone onto grass, and covered both. */
(function(Y){'use strict';
const id=1121,M=Y.M,G=Y.Geo;
const pieces=[
 {name:'east',x:-451.10,z:-79.55644,yaw:(68.161+180)*Math.PI/180,length:2.90,width:.86,height:.70},
 {name:'west',x:-457.10,z:-78.81972,yaw:89.324*Math.PI/180,length:3.02,width:.78,height:.64}
];
function map(p,u,v){const c=Math.cos(p.yaw),s=Math.sin(p.yaw);return [p.x+c*u+s*v,p.z-s*u+c*v];}
function support(p,terrain){
 const run=p.length/2+.145,half=p.width/2+.097,levels=[];
 for(const u of [-run,0,run])for(const v of [-half,0,half]){
  const [x,z]=map(p,u,v);levels.push(terrain(x,z));
 }
 // The campus-land top lies 0.02 m above the underlying terrain datum.
 const high=Math.max(...levels)+.02,low=Math.min(...levels)+.02;
 return {top:high+.073,bottom:low-.04};
}
function place(key,rows,i,terrain){
 const piece=pieces[rows[i+12]>-454?0:1],seat=support(piece,terrain);
 if(key==='box'&&Math.abs(Math.hypot(rows[i],rows[i+2])-.10)<.0001&&Math.abs(rows[i+5]-piece.height*.14)<.0001){
  // The four old transverse bars filled both channel mouths. The same four
  // records now form the halves of two continuous moisture-resistant beds.
  const dx=rows[i+12]-piece.x,dz=rows[i+14]-piece.z,side=Math.sign(dx*Math.cos(piece.yaw)-dz*Math.sin(piece.yaw));
  const half=piece.length/2+.145,[x,z]=map(piece,side*half/2,0);
  rows.set(M.transform([x,(seat.bottom-seat.top)/2,z],[half,seat.top-seat.bottom,piece.width+.194],piece.yaw),i);
  rows.set(M.color('#aaa8a1'),i+16);
 }
 return seat.top;
}
function section(p){
 const r=.15,half=p.width/2+.075,bottom=.028,top=p.height+.26,side=top-r,out=[[-half,bottom],[-half,side]];
 for(let j=1;j<=4;j++){const a=j*Math.PI/8;out.push([-half+r*(1-Math.cos(a)),side+r*Math.sin(a)]);}
 out.push([half-r,top]);
 for(let j=1;j<=4;j++){const a=j*Math.PI/8;out.push([half-r+r*Math.sin(a),side+r*Math.cos(a)]);}
 out.push([half,bottom]);return out;
}
function rod(g,a,b,r){
 const delta=M.norm(M.sub(b,a)),x=M.norm(M.cross(delta,Math.abs(delta[0])<.9?[1,0,0]:[0,1,0])),z=M.cross(x,delta);
 function ring(p,k){const t=k*Math.PI/3;return M.add(p,M.add(M.mul(x,r*Math.cos(t)),M.mul(z,r*Math.sin(t))));}
 for(let i=0;i<6;i++)g.quad(ring(a,i),ring(a,i+1),ring(b,i+1),ring(b,i));
}
function cover(engine,p){
 const cross=section(p),gFrame=new G.Geometry(),m=M.transform([p.x,0,p.z],[1,1,1],p.yaw),end=p.length/2+.123;
 const at=(u,[z,y])=>[u,y,z];
 for(const [part,section] of [['outer',cross.slice(0,2)],['roof',cross.slice(1,-1)],['inner',cross.slice(-2)]]){
  const panel=new G.Geometry();
  for(let j=1;j<section.length;j++)panel.quad(at(-end,section[j-1]),at(-end,section[j]),at(end,section[j]),at(end,section[j-1]));
  // One optical sheet per panel. Open end frames allow ventilation and
  // clear-glass sorting keeps the stone and the opposite side visible.
  engine.add('haiyantang-display-'+p.name+'-glass-'+part,panel,m,'#b8c5c1',[44,id,0,0]);
 }
 for(const u of [-end,end])for(let j=1;j<cross.length;j++)rod(gFrame,at(u,cross[j-1]),at(u,cross[j]),.014);
 for(const j of [0,cross.length-1])rod(gFrame,at(-end,cross[j]),at(end,cross[j]),.010);
 engine.add('haiyantang-display-'+p.name+'-frame',gFrame,m,'#5c5e56',[9,id,0,0]);
}
// Fan seen at the outlet in the university inventory. Each row stores one
// radial ring of the paid original guide model's end relief (36 azimuths).
const fanRings=[
 'xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx','xxxwwvvvvvvvvwwwxxxxxxxxxxxxxxxxxxxx',
 'wzxutrvussrrvvutxxwwwxwwvuyywvvwxwvu','yvtrouspolptqppwvuusywutqwxutrsyvurw',
 'srplrolkhnnkjmrpprpxurqnusppoovrqouu','onkojhgehfeehiijllsoonkolllljpmmmpoo',
 'kihc86431001137bfkkjihggfffgggghhijj'
];
function carvings(engine,p){
 const g=new G.Geometry(),end=p.name==='east'?1:-1;
 // Fit the paired return on the approach-facing end. The distant face is
 // unresolved. Its existing carved body and scanned shield keep their shape.
 for(const side of [-1,1]){
  function point(r,a){
   const angle=2*Math.PI*a/36,outer=r===fanRings.length;
   const radius=r<0?0:outer?1:(r+.25)/fanRings.length;
   const level=outer?0:parseInt(fanRings[Math.max(r,0)][a%36],36)/35;
   const depth=-.0015+.048*level;
   return [end*(p.length/2+depth),p.height*.29+p.width*.097*radius*Math.sin(angle),
    side*p.width*(.337+.097*radius*Math.cos(angle))];
  }
  function face(a,b,c){if(end*side>0)g.tri(a,c,b);else g.tri(a,b,c);}
  for(let a=0;a<36;a++){
   face(point(-1,a),point(0,a),point(0,a+1));
   for(let r=0;r<fanRings.length;r++){
    const inner=point(r,a),outer=point(r+1,a),next=point(r+1,a+1);
    face(inner,outer,next);face(inner,next,point(r,a+1));
   }
  }
 }
 engine.add('haiyantang-display-'+p.name+'-leaf-ends',g,M.transform([p.x,0,p.z],[1,1,1],p.yaw),'#b9b5a8',[10,id,0,0]);
}
function emit(engine){for(const p of pieces){cover(engine,p);carvings(engine,p);}}
function wall(key){return key.startsWith('haiyantang-display-')&&/-glass-(?:inner|outer)$/.test(key)||/^haiyantang1121-(?:east|west)-311-root315$/.test(key);}
Y.HaiyantangDisplay={pieces,section,support,place,emit,wall};
})(YY);
