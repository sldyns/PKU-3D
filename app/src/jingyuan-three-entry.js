/* The PKU construction department's 2017 photo identifies the east gate by
 * its 三院 board; the academy's 2021 group photo also shows it fully open.
 * The static leaves use the earlier pose. Dimensions fit the existing reveal. */
(function(Y){'use strict';
const prefix='jingyuan-three-entry-',angle=1.58390175;
const centre=[-200.44177,232.42163],landing=.278,opening=2.365,leaf=opening/2;
const sill=landing+.175,head=3.045;
const original='jingyuan167-gate-box';
function handles(key){return key===original||key.startsWith(prefix);}
function collisionPart(key,rows,i){
 if(rows[i+21]!==167)return null;
 if(key===original){
  const material=rows[i+20],height=rows[i+5];
  if(material===21&&height>0&&height<.5)return 'stair';
  if((material===18||material===20)&&height>2)return 'wall';
  return null;
 }
 if(key===prefix+'threshold')return 'stair';
 if(['doors','stone','brick'].some(part=>key===prefix+part))return 'wall';
 return null;
}
function emit(engine){
 const G=Y.Geo,M=Y.M,root=M.transform([centre[0],0,centre[1]],[1,1,1],angle);
 const meshes=new Map(),cube=G.box();
 function part(name){if(!meshes.has(name))meshes.set(name,new G.Geometry());return meshes.get(name);}
 function box(name,x,y,z,w,h,d){
  const g=part(name);
  for(let i=0;i<cube.v.length;i+=8)g.vertex([x+w*cube.v[i],y+h*cube.v[i+1],z+d*cube.v[i+2]],cube.v.slice(i+3,i+6),cube.v.slice(i+6,i+8));
 }
 // Existing landing and side jambs remain. The sill runs between the pale
 // stone gate pillows and the plaque is attached to an adjoining brick cheek.
 box('threshold',0,(sill+landing)/2,-.035,opening,sill-landing,.205);
 for(const side of [-1,1]){
  const c=side*(leaf+.08),w=.32,d=.33,top=sill+.32,bottom=landing-.014;
  const ring=(y,cut)=>[[-1,-1],[-1,1],[1,1],[1,-1]].map(([a,b])=>[c+a*(w/2-cut),y,.10+b*(d/2-cut)]);
  const a=ring(bottom,0),b=ring(top-.032,0),t=ring(top,.026),g=part('stone');
  g.quad(...t);g.quad(...a.slice().reverse());
  for(let i=0;i<4;i++){let j=(i+1)%4;g.quad(a[j],b[j],b[i],a[i]);g.quad(b[j],t[j],t[i],b[i]);}
 }
 box('brick',2.475,1.52,-.236,.64,3.04,.50);
 box('board',2.475,2.22,.042,.50,.97,.056);
 // The two legible characters are drawn as plain gilt strokes in the order on
 // the sign. Do not borrow a plaque or lettering from the adjacent courtyards.
 function stroke(points,cx,cy){
  const g=part('lettering'),unit=.256,weight=.022;
  for(let i=1;i<points.length;i++){
   const [a,b]=[points[i-1],points[i]],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy),px=-dy/l*weight/2,py=dx/l*weight/2;
   const v=(p,s)=>[cx+(p[0]-.5)*unit+px*s,cy+(.5-p[1])*unit-py*s,.072];
   g.quad(v(a,1),v(b,1),v(b,-1),v(a,-1));
  }
 }
 for(const line of [[[.14,.16],[.85,.15]],[[.20,.48],[.81,.47]],[[.07,.84],[.91,.83]]])stroke(line,2.475,2.40);
 for(const line of [
  [[.10,.93],[.10,.14],[.31,.14],[.19,.42],[.30,.55],[.30,.67],[.25,.72],[.15,.70]],
  [[.62,.04],[.66,.15]],[[.39,.31],[.42,.20],[.92,.20],[.87,.33]],[[.46,.41],[.84,.41]],
  [[.36,.56],[.94,.56]],[[.56,.57],[.53,.72],[.47,.84],[.35,.94]],[[.72,.57],[.72,.84],[.76,.90],[.91,.90],[.95,.80]]
 ])stroke(line,2.475,2.04);
 function door(side,rotation){
  const u=[-side*Math.cos(rotation),0,-Math.sin(rotation)],n=[-side*Math.sin(rotation),0,Math.cos(rotation)];
  const v=(x,y,z)=>[side*leaf+u[0]*x+n[0]*z,y,-.145+u[2]*x+n[2]*z];
  const inward=side===1;
  const rect=(g,points)=>g.quad(...(inward?points.slice().reverse():points));
  const h=sill+.018,t=head-.018,L=leaf-.015,d=.07;
  const f=[v(0,h,0),v(L,h,0),v(L,t,0),v(0,t,0)],b=[v(0,h,-d),v(L,h,-d),v(L,t,-d),v(0,t,-d)];
  const doors=part('doors');rect(doors,f);rect(doors,b.slice().reverse());
  for(let i=0;i<4;i++){const j=(i+1)%4;rect(doors,[f[j],f[i],b[i],b[j]]);}
  const cx=L-.145,cy=h+(t-h)*.61;
  function boss(name,sides,rings){
   const g=part(name),p=(ring,i)=>{const a=i/sides*2*Math.PI+Math.PI/2;return v(cx+ring[0]*Math.cos(a),cy+ring[1]*Math.sin(a),ring[2]);};
   for(let j=1;j<rings.length;j++)for(let i=0;i<sides;i++)rect(g,[p(rings[j-1],i),p(rings[j-1],i+1),p(rings[j],i+1),p(rings[j],i)]);
   const top=rings[rings.length-1],m=v(cx,cy,top[2]);
   for(let i=0;i<sides;i++){const a=p(top,i),b=p(top,i+1);g.tri(m,inward?b:a,inward?a:b);}
  }
  boss('iron',6,[[.131,.133,.002],[.131,.133,.014]]);
  boss('patina',16,[[.088,.088,.014],[.080,.080,.038],[.054,.054,.064],[.021,.021,.073]]);
  // A solid hanging pull and pin sit on the domed boss. The photographed pull
  // has a tapered foot and no through-hole.
  const outline=[[0,-.082],[.021,-.057],[.020,-.018],[.007,.019],[-.010,.018],[-.018,-.027],[-.016,-.061]],g=part('pull');
  const a=outline.map(([x,y])=>v(cx+x,cy+y,.074)),q=outline.map(([x,y])=>v(cx+x,cy+y,.093));
  for(let i=1;i+1<q.length;i++)g.tri(q[0],inward?q[i+1]:q[i],inward?q[i]:q[i+1]);
  for(let i=0;i<a.length;i++){const j=(i+1)%a.length;rect(g,[a[i],a[j],q[j],q[i]]);}
 }
 door(-1,Math.PI/3);door(1,0);
 const palette={threshold:['#96352d',20],doors:['#a1312d',20],stone:['#bebeb2',10],brick:['#989c92',18],board:['#925f34',20],lettering:['#cdb97e',20],iron:['#575b57',37],patina:['#484d49',37],pull:['#6d6e65',37]};
 for(const [name,g] of meshes){const [color,material]=palette[name];engine.add(prefix+name,g,root,color,[material,167,0,.8]);}
}
const place=Y.CAMPUS?.features.find(f=>f.properties.pickId===167)?.properties;
if(place){
 place.label='静园三院';
 place.architecture={...place.architecture,summary:'从静园西路向西看，东门两侧是灰砖门垛，红色木门上有金属门钹，右侧木牌写着“三院”。'};
 place.scopeNote='院落轮廓来自地图。东门门扇姿态参照 2017 年照片，门槛和门枕尺寸按门框拟合。';
 place.references=[...(place.references||[]),{title:'静园一院至六院修缮 · 北京大学基建工程部',url:'https://jjgcb.pku.edu.cn/gcjs/jgxmly/1059jjgcb159265.htm'},{title:'静园三院现场照片 · 北京大学燕京学堂',url:'https://yenching.pku.edu.cn/info/1039/3850.htm'}];
}
Y.JingyuanThreeEntry={emit,handles,collisionPart};
})(YY);
