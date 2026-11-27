/* Jingyuan Four, west gate. The footway meets the line between the west ends
 * of the two courtyard wings here. Dimensions and the open leaves are fitted
 * to the academy photograph with the 四院 board visible on the right. */
(function(Y){'use strict';
const prefix='jingyuan-four-gate-',centre=[-124.941,231.910],angle=-1.56443;
function collisionPart(key){
 if(key===prefix+'sill')return 'stair';
 if(['piers','timber','pillows'].some(k=>key===prefix+k))return 'wall';
 return null;
}
function emit(engine){
 const G=Y.Geo,M=Y.M,parts=new Map(),cube=G.box();
 const transform=M.transform([centre[0],0,centre[1]],[1,1,1],angle);
 function mesh(name){if(!parts.has(name))parts.set(name,new G.Geometry());return parts.get(name);}
 function box(name,x,y,z,w,h,d){
  const g=mesh(name);
  for(let i=0;i<cube.v.length;i+=8)g.vertex([x+w*cube.v[i],y+h*cube.v[i+1],z+d*cube.v[i+2]],cube.v.slice(i+3,i+6),cube.v.slice(i+6,i+8));
 }
 function face(name,x,y,z,w,h){
  mesh(name).quad([x-w/2,y-h/2,z],[x+w/2,y-h/2,z],[x+w/2,y+h/2,z],[x-w/2,y+h/2,z]);
 }
 // Each pier is a separate solid. The photographed opening stays clear.
 for(const side of [-1,1]){
  const x=side*1.64;
  box('piers',x,1.93,0,.80,4.10,1.08);
  for(let row=1;row<35;row++){
   const y=row*.112;
   face('joints',x,y,.541,.80,.006);
   for(const d of row%2?[-.19,.19]:[0])face('joints',x+d,y-.056,.542,.006,.105);
  }
  for(const [y,w,h] of [[3.42,.84,.10],[3.63,.90,.12],[3.81,.96,.12]])box('coping',x,y,0,w,h,1.1+(w-.8));
  box('timber',side*1.071,1.61,-.10,.212,3.14,.235);
  // Both leaves swing into the courtyard. Their free edges and dark pulls
  // remain visible in the opening from the lawn.
  const leaf=mesh('timber'),u=[-side*.30,-.954],n=[side*.954,-.30];
  const v=(l,y,t)=>[side*.965+l*u[0]+t*n[0],y,-.14+l*u[1]+t*n[1]];
  const a=[v(0,.22,0),v(.98,.22,0),v(.98,2.984,0),v(0,2.984,0)];
  const b=[v(0,.22,.065),v(.98,.22,.065),v(.98,2.984,.065),v(0,2.984,.065)];
  const add=q=>leaf.quad(...(side===-1?q:q.reverse()));
  add(a);add(b.slice().reverse());
  for(let i=0;i<4;i++){const j=(i+1)%4;add([a[j],a[i],b[i],b[j]]);}
  // The iron fitting is a dark oval backing with a projecting knob and a
  // tapered lower pull. Match each local leaf normal, including the open pose.
  const knob=mesh('pulls'),high=mesh('patina');
  const outline=(r,h,z,cy=1.80)=>Array.from({length:12},(_,i)=>v(.84+r*Math.cos(i*Math.PI/6),cy+h*Math.sin(i*Math.PI/6),z));
  const rings=[outline(.094,.159,-.006),outline(.082,.14,-.023),outline(.052,.079,-.075,1.83),outline(.023,.041,-.099,1.83)];
  for(let j=1;j<rings.length;j++)for(let i=0;i<12;i++){
   const k=(i+1)%12,q=[rings[j-1][i],rings[j-1][k],rings[j][k],rings[j][i]];
   (j===3?high:knob).quad(...(side===-1?q:q.reverse()));
  }
  const drop=[v(.84,1.84,-.103),v(.868,1.80,-.108),v(.847,1.667,-.077),v(.817,1.702,-.086)];
  high.quad(...(side===-1?drop:drop.reverse()));
  const px=side*1.075,stone=mesh('pillows');
  // Rectangular foot, chamfered head and rounded shoulder on either side of the sill.
  const profile=[[-.09,.145,.21],[.27,.145,.21],[.33,.12,.18],[.38,.15,.20],[.48,.11,.152],[.59,.08,.12],[.64,.05,.066]];
  const ring=([y,w,d])=>[[-1,-1],[-1,1],[1,1],[1,-1]].map(([a,b])=>[px+a*w,y,.27+b*d]);
  for(let i=1;i<profile.length;i++){
   const a=ring(profile[i-1]),b=ring(profile[i]);
   for(let j=0;j<4;j++){const k=(j+1)%4;stone.quad(a[k],b[k],b[j],a[j]);}
  }
  stone.quad(...ring(profile.at(-1)));
 }
 box('sill',0,.13,.088,1.94,.17,.21);
 box('beam',0,3.12,-.085,2.52,.28,.36);
 box('beam',0,3.59,0,3.27,.67,.55);
 box('beam',0,4.00,0,4.42,.16,1.58);
 for(const side of [-1,1]){
  face('green',side*1.22,3.63,.281,.245,.275);
  for(const dx of [-.055,0,.055])face('ochre',side*1.22+dx,3.63,.283,.011,.259);
  for(const dy of [-.06,0,.06])face('ochre',side*1.22,3.63+dy,.284,.23,.010);
 }
 function crest(name,width,z,depth){
  const a=Array.from({length:17},(_,i)=>{const t=i/8-1;return [width*t,3.77-depth*Math.pow(Math.max(0,1-t*t),.45),z];});
  for(let i=1;i<a.length;i++)mesh(name).quad(a[i-1],a[i],[a[i][0],3.83,z],[a[i-1][0],3.83,z]);
 }
 crest('ochre',.68,.286,.32);crest('green',.65,.289,.286);
 crest('cream',.61,.292,.248);crest('paint-red',.57,.295,.206);crest('ground-paint',.52,.298,.172);
 function paint(name,path,width,z){
  const g=mesh(name);
  for(let i=1;i<path.length;i++){
   const [a,b]=[path[i-1],path[i]],dx=b[0]-a[0],dy=b[1]-a[1],n=Math.hypot(dx,dy);
   const p=(v,s)=>[v[0]-s*width*dy/n,v[1]+s*width*dx/n,z];
   g.quad(p(a,-1),p(b,-1),p(b,1),p(a,1));
  }
 }
 // Under the rafter ends the photo resolves a pale centre, a dark branching
 // stroke, a thin ground line and coloured bands. No lettering is legible.
 for(const path of [[[-.47,3.71],[-.29,3.67],[-.08,3.65],[.19,3.657],[.42,3.69]],
  [[-.075,3.65],[-.106,3.70],[-.083,3.752],[-.055,3.78]],
  [[-.103,3.701],[-.17,3.732],[-.225,3.732]], [[-.09,3.733],[-.02,3.744],[.04,3.775]]])
  paint('paint-dark',path,.006,.301);
 for(let i=-7;i<=7;i++){
  const x=i*.224;
  box('beam',x,3.887,.510,.13,.14,.55);
  face('ochre',x,3.887,.787,.119,.093);
  paint('green',[[x-.03,3.917],[x+.032,3.917],[x+.032,3.866],[x-.005,3.866],[x-.005,3.891]],.005,.789);
 }
 function disk(name,x,y,z,r,n){
  const p=t=>[x+r*Math.cos(t),y+r*Math.sin(t),z],m=mesh(name);
  for(let i=0;i<n;i++)m.tri([x,y,z],p(i*2*Math.PI/n),p((i+1)*2*Math.PI/n));
 }
 for(const side of [-1,1])disk('ochre',side*.49,3.11,.098,.093,8);
 // The close-up resolves individual grey pan tiles and circular eave ends.
 // Both slopes share the same ridge. The roof and cheeks are opaque below.
 const roof=mesh('roof'),tiles=mesh('tiles');
 const height=t=>4.07+.94*t*t;
 for(const side of [-1,1]){
  for(let i=0;i<5;i++){
   const t=i/5,u=(i+1)/5,z=side*(1-t)*.97,v=side*(1-u)*.97;
   const pts=[[-2.20,height(t),z],[2.20,height(t),z],[2.20,height(u),v],[-2.20,height(u),v]];
   roof.quad(...(side===1?pts:pts.reverse()));
   for(let col=-9;col<=9;col++){
    const x=col*.231,p=(s,k)=>[x+.088*Math.cos(k*Math.PI/5),height(s)+.078*Math.sin(k*Math.PI/5),side*(1-s)*.97];
    for(let k=0;k<5;k++){
     const q=[p(t,k+1),p(t,k),p(u,k),p(u,k+1)];
     tiles.quad(...(side===1?q:q.reverse()));
    }
   }
  }
  for(const end of [-1,1]){
   const x=2.195*end,g=mesh('roof');
   for(let i=0;i<5;i++){const t=i/5,u=(i+1)/5,z=side*.97*(1-t),v=side*.97*(1-u);
    const q=[[x,4,z],[x,4,v],[x,height(u),v],[x,height(t),z]];
    g.quad(...(side===end?q:q.reverse()));
   }
  }
 }
 for(let i=-9;i<=9;i++){disk('tiles',i*.231,4.074,.975,.093,10);disk('coping',i*.231,4.074,.978,.045,8);}
 box('coping',0,5.045,0,4.42,.15,.16);
 box('board',1.64,2.49,.566,.44,.82,.052);
 box('ochre',-1.64,2.49,.563,.53,.39,.042);
 // The smaller plaque carries the academy name below a red circular mark.
 // Its English fine print cannot be resolved at this scale.
 const emblem=mesh('seal');
 for(let i=0;i<16;i++){
  const arc=(k,r)=>[-1.64+r*Math.cos(k*Math.PI/8),2.55+r*Math.sin(k*Math.PI/8),.587];
  emblem.quad(arc(i,.046),arc(i+1,.046),arc(i+1,.034),arc(i,.034));
 }
 const strokes={
  北:['40 49','02 42','05 45','60 68 79 98 97','93 65'],
  京:['40 51','02 92','24 74 76 26 24','56 59 49','38 19','68 89'],
  大:['04 94','51 54 36 09','54 76 99'],
  学:['10 22','40 51','80 62','04 03 93 94','25 75 56','56 59 49','07 97'],
  燕:['02 92','31 34','61 64','04 24 26 06 04','44 74 76 46 44','85 94','88 78','18 09','38 49','58 69','78 89'],
  堂:['50 53','10 22','90 72','04 03 93 94','25 75 76 26 25','08 98','57 59','09 99']
 };
 const lineY=2.449,unit=.045,characters=Array.from('北京大学燕京学堂');
 for(const [j,ch] of characters.entries())for(const path of strokes[ch]){
  const points=path.split(' ').map(s=>[-1.64+(j-3.5)*.052+(Number(s[0])/9-.5)*unit,lineY+(.5-Number(s[1])/9)*unit]);
  for(let i=1;i<points.length;i++){
   const [a,b]=[points[i-1],points[i]],dx=b[0]-a[0],dy=b[1]-a[1],n=Math.hypot(dx,dy);
   const v=(p,s)=>[p[0]-s*.0023*dy/n,p[1]+s*.0023*dx/n,.587];
   emblem.quad(v(a,-1),v(b,-1),v(b,1),v(a,1));
  }
 }
 // The large vertical name board sits on the visitor's right.
 const four=[[[.12,.13],[.12,.90]],[[.12,.14],[.88,.14],[.87,.88]],[[.40,.15],[.39,.39],[.33,.53],[.22,.63]],[[.59,.15],[.59,.48],[.63,.54],[.79,.53]],[[.12,.84],[.87,.84]]];
 const yuan=[[[.10,.93],[.10,.14],[.31,.14],[.19,.42],[.30,.55],[.30,.67],[.25,.72],[.15,.70]],[[.62,.04],[.66,.15]],[[.39,.31],[.42,.20],[.92,.20],[.87,.33]],[[.46,.41],[.84,.41]],[[.36,.56],[.94,.56]],[[.56,.57],[.53,.72],[.47,.84],[.35,.94]],[[.72,.57],[.72,.84],[.76,.90],[.91,.90],[.95,.80]]];
 for(const [strokes,cy] of [[four,2.65],[yuan,2.34]])for(const line of strokes)for(let i=1;i<line.length;i++){
  const [a,b]=[line[i-1],line[i]],dx=b[0]-a[0],dy=b[1]-a[1],n=Math.hypot(dx,dy);
  const p=(v,s)=>[1.64+.255*(v[0]-.5)+s*.009*dy/n,cy+.255*(.5-v[1])+s*.009*dx/n,.595];
  mesh('letters').quad(p(a,-1),p(b,-1),p(b,1),p(a,1));
 }
 // The academy photo shows climbing stems against the exposed outer edges
 // of both piers. End the growth at the pier return where it has a support.
 const wood=mesh('vine-stems');
 wood.plantSeasons=15;
 let seed=168031;
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const lerp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
 function twig(a,b,ra,rb){
  const axis=M.norm(M.sub(b,a)),across=M.norm(M.cross(axis,Math.abs(axis[2])<.85?[0,0,1]:[1,0,0])),along=M.cross(axis,across);
  const ns=[across,along,M.mul(across,-1),M.mul(along,-1)];
  for(let i=0;i<4;i++){const j=(i+1)%4;wood.quad(M.add(a,M.mul(ns[i],ra)),M.add(a,M.mul(ns[j],ra)),M.add(b,M.mul(ns[j],rb)),M.add(b,M.mul(ns[i],rb)));}
 }
 function blade(p,side,angle,length,width,shade){
  const g=mesh(shade),dx=side*Math.cos(angle),dy=Math.sin(angle),bend=.014+.018*random();
  const v=(l,w,z)=>[p[0]+l*dx-w*dy,p[1]+l*dy+w*dx,p[2]+z];
  const mid=v(length*.43,0,bend),tip=v(length,0,-.015),left=v(length*.38,width,0),right=v(length*.38,-width,-.006);
  // Both folded halves turn towards the open lawn.
  const faces=[[p,right,mid],[mid,right,tip],[p,mid,left],[mid,tip,left]];
  for(const f of faces)g.tri(...f);
  g.plantSeasons=7;
 }
 for(const side of [-1,1]){
  // Three stems branch from offset soil points, then follow the front
  // corner and side return. Open spaces separate the taller thin shoots.
  for(let stem=0;stem<3;stem++){
   const rootZ=[.40,-.11,.10][stem],endY=(side===1?4.01:3.66)-stem*.53;
   const lean=.034+random()*.06;
   const root=[side*(2.09+stem*.065),side<0?-.081:-.086,rootZ];
   let a=root;
   for(let j=1;j<=13;j++){
    const t=j/13,x=2.062+stem*.023+.047*Math.sin(t*9+stem)+lean*t;
    const z=stem===0?.45+.123*Math.sin(t*2.96):rootZ+.19*t+.04*Math.sin(t*13+stem);
    const b=[side*x,endY*t,z];twig(a,b,.010+.014*(1-t),.009+.013*(1-t));
    const start=lerp(a,b,.32+.32*random());
    const reach=.14+.19*random(),alongFront=stem===0&&j%4===0;
    const end=[start[0]+side*(alongFront?-.14:reach),start[1]+.11+.24*random(),alongFront?.625:start[2]+.08+.09*random()];
    const mid=lerp(start,end,.52);mid[1]+=.044;twig(start,mid,.007,.0045);twig(mid,end,.0045,.002);
    for(let k=1;k<=5;k++){
     const f=k/6,origin=f<.52?lerp(start,mid,f/.52):lerp(mid,end,(f-.52)/.48);
     const angle=(k%2?.66:-.92)+(random()-.5)*.54;
     const shade=random()<.38?'vine-light':'vine-shade';
     blade(origin,side,angle,.072+.056*random(),.024+.018*random(),shade);
    }
    a=b;
   }
  }
 }
 const colors={piers:['#939287',18],joints:['#aaa79a',10],coping:['#a19c8f',10],pillows:['#c0b9a2',10],sill:['#9b3a35',20],timber:['#9e3630',20],'vine-stems':['#685740',6],'vine-light':['#74804c',45],'vine-shade':['#4f6943',45],cream:['#c8b794',20],'paint-red':['#a4563d',20],'ground-paint':['#a9aa91',20],'paint-dark':['#575b49',20],pulls:['#49483f',37],patina:['#786347',37],seal:['#98513a',20],beam:['#83342b',20],roof:['#676a68',10],tiles:['#85847b',10],green:['#455f50',20],ochre:['#b49b63',20],board:['#a77945',20],letters:['#ddc286',20]};
 for(const [name,g] of parts){const [color,material]=colors[name];engine.add(prefix+name,g,transform,color,[material,168,0,material===45?0:.78],material===45?[0,-2,1,1]:undefined);}
}
const place=Y.CAMPUS?.features.find(f=>f.properties.pickId===168)?.properties;
if(place){
 place.label='静园四院';
 place.architecture={...place.architecture,summary:'从静园东路望向四院西门，灰砖门垛之间的朱门敞开，红门槛两端立着浅色石门枕，右侧木牌题“四院”。'};
 place.references=[...(place.references||[]),{title:'四院门前 · 北京大学燕京学堂',url:'https://yenchingacademy.pku.edu.cn/info/1040/4633.htm'}];
}
Y.JingyuanFourGate={emit,collisionPart};
})(YY);
