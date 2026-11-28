/* Beigong Building, west forecourt. Original analytic modelling after PKU's
 * published dimensions, photographs and separate north/south survey views.
 * The public digital museum was used for measurements only. */
(function(Y){'use strict';
const G=Y.Geo,M=Y.M;
const centres={north:[-319.16,-154.73],south:[-317.60,-137.70]};
const oldCentres=[[-317.927,-160.622],[-317.497,-132.869]];
const counts={'v30-box':6,'v30-cyl8_1':6,'v30-sphereSmooth':18};
const handles=key=>Object.prototype.hasOwnProperty.call(counts,key);

function fit(key,rows,spatial,geometry){
 if(!handles(key))return null;
 const removed=[];
 for(let i=0;i<rows.length/28;i++){
  const k=i*28;
  if(rows[k+21]!==105||rows[k+20]!==10)continue;
  if(!oldCentres.some(([x,z])=>Math.abs(rows[k+12]-x)<.7&&Math.abs(rows[k+14]-z)<.5))continue;
  const rgb=[16,17,18].map(j=>Math.round(rows[k+j]*255)).join(',');
  const palette=key==='v30-box'?['165,166,157','181,182,169','178,181,168']:
   key==='v30-cyl8_1'?['165,166,157']:['165,166,157','108,116,109'];
  if(palette.includes(rgb))removed.push(i);
 }
 if(!removed.length)return null;
 if(removed.length!==counts[key])throw Error('Unexpected legacy office qilin rows in '+key+': '+removed.length);
 const count=rows.length/28-removed.length,data=new Float32Array(count*28),bounds=new Float32Array(count*5);
 let src=0,dst=0;
 for(const end of [...removed,rows.length/28]){
  data.set(rows.subarray(src*28,end*28),dst*28);bounds.set(spatial.subarray(src*5,end*5),dst*5);
  dst+=end-src;src=end+1;
 }
 return {data,spatial:bounds,geometry,count};
}

const levels=[[-.05,.84,1.08],[.055,.84,1.08],[.075,.81,1.05],[.12,.81,1.05],
  [.15,.763,1.017],[.20,.757,1.015],[.254,.71,.967],[.29,.673,.930],
  [.32,.655,.914],[.35,.667,.927],[.369,.648,.905],[.410,.608,.872],
  [.49,.608,.872],[.535,.63,.896],[.566,.653,.918],[.64,.697,.963],
  [.67,.702,.963],[.683,.684,.950],[.704,.704,.974],[.963,.704,.974],[.98,.692,.962]];
function pedestal(){
 const g=new G.Geometry();
 function ring([h,w,l]){const c=.026;return [[-w+c,h,l],[w-c,h,l],[w,h,l-c],[w,h,-l+c],[w-c,h,-l],[-w+c,h,-l],[-w,h,-l+c],[-w,h,l-c]];}
 for(let i=1;i<levels.length;i++){
  const a=ring(levels[i-1]),b=ring(levels[i]);
  for(let j=0;j<8;j++){const k=(j+1)%8;g.quad(a[j],a[k],b[k],b[j]);}
 }
 const r=ring(levels.at(-1));for(let j=0;j<8;j++)g.tri([0,.98,0],r[j],r[(j+1)%8]);
 return g;
}

function plinthRelief(north){
 const g=new G.Geometry();
 for(let turn=0;turn<4;turn++){
  const side=turn%2,dir=turn<2?1:-1,half=side?.974:.704;
  const place=(u,y,v)=>side?[v*dir,y,-u*dir]:[u*dir,y,v*dir];
  function skin(y){
   const j=levels.findIndex(q=>q[0]>=y),lo=levels[j-1],hi=levels[j],axis=side?1:2;
   return lo[axis]+(hi[axis]-lo[axis])*(y-lo[0])/(hi[0]-lo[0]);
  }
  // A three-strip cross section gives each scroll a real shallow bevel.
  function ribbon(curve,width,depth,offset=0){
   let prev;
   for(let j=0;j<curve.length;j++){
    const [u,y]=curve[j],a=curve[Math.max(0,j-1)],b=curve[Math.min(curve.length-1,j+1)];
    const len=Math.hypot(b[0]-a[0],b[1]-a[1]),w=width/Math.max(len,.00001);
    const dx=(b[1]-a[1])*w,dy=(a[0]-b[0])*w;
    const row=[place(u-dx,y-dy,skin(y-dy)+.001+offset),place(u,y,skin(y)+depth+offset),
     place(u+dx,y+dy,skin(y+dy)+.001+offset)];
    if(prev)for(let k=0;k<2;k++)g.quad(prev[k],prev[k+1],row[k+1],row[k]);
    prev=row;
   }
  }
  // The inverted triangular brocade hangs over the west face and both
  // long sides. Its edges show the strongly raking shadow in the site view.
  const lower=u=>.711+.228*Math.abs(u);
  function cloth(u,v){
   const lo=lower(u),y=lo+(.964-lo)*v;
   const weave=Math.sin((u+1)*Math.PI*13)**2*Math.sin((y-.71)*64+u*9)**2;
   return place(u*half*.978,y,skin(y)+.005+.011*(1-v)+.006*weave);
  }
  for(let i=0;i<32;i++)for(let j=0;j<3;j++){
   const u=-1+i/16,w=u+1/16,v=j/3,t=(j+1)/3;
   g.quad(cloth(u,v),cloth(w,v),cloth(w,t),cloth(u,t));
  }
  for(const [y,n] of [[.915,side?11:9],[.847,side?7:5]]){
   const span=(y-.728)/.232*half*.95;
   for(let j=0;j<n;j++){
    const cx=(j+.5-n/2)*2*span/n,curve=[];
    for(let q=0;q<=8;q++){
     const a=q*Math.PI/4;
     curve.push([cx+.018*Math.cos(a),y+.015*Math.sin(2*a)]);
    }
    ribbon(curve,.0035,north?.005:.003,.011);
   }
  }
  const edge=[];
  for(let j=0;j<=32;j++){const u=j/16-1;edge.push([u*half*.978,lower(u)]);}
  ribbon(edge,.009,.026);
  // Round-ended floral scrolls occupy the revealed corners of the upper
  // fascia and the recessed waist below the lotus. The south front is
  // notably worn and retains a softer outline than the north.
  function scroll(x,y,rx,ry,depth){
   const curve=[];for(let j=0;j<=12;j++){
    const a=j/12*Math.PI*2.42,k=.22+.78*j/12;
    curve.push([x+rx*Math.cos(a)*k,y+ry*Math.sin(a)*k]);
   }
   ribbon(curve,.0085,depth);
  }
  for(const sign of [-1,1]){
   for(let j=0;j<(side?3:2);j++){
    const x=sign*half*(.58+j*(side?.135:.23)),y=.770+(Math.abs(x)/half-.55)*.16;
    scroll(x,y,.045,.043,north?.018:.015);
   }
  }
  const cells=side?12:9;
  for(let j=0;j<cells;j++){
   const x=(j+.5-cells/2)*half*1.81/cells,depth=(north?.015:.012)*(turn===0&&!north?.75:1);
   scroll(x,.459,.042,.043,depth);
  }
  const nc=side?15:11;
  for(let j=0;j<nc;j++){
   const x=(j+.5-nc/2)*half*2.11/nc;
   scroll(x,.113,.045,.026,(north?.012:.010)*(j===nc-1&&!north?.55:1));
  }
  // Upper downward petals and lower upturned petals have a central ridge
  // and a round tip. They follow the skirt profile rather than standing
  // on the plinth as freestanding pieces.
  function lotus(cx,hw,y0,y1,flip,depth){
   const point=(i,j)=>{
    const t=j/3,k=i/4*2-1,phase=flip?1-t:t,span=hw*(.20+.80*Math.sin(Math.PI*(phase**.72))**.55);
    const y=y0+(y1-y0)*t,bulge=Math.sin(t*Math.PI)*(1-k*k);
    return place(cx+span*k,y,skin(y)+.003+depth*bulge);
   };
   for(let j=0;j<3;j++)for(let i=0;i<4;i++)g.quad(point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1));
  }
  for(let i=0;i<nc;i++){
   const u=(i+.5-nc/2)*2/nc;
   lotus(u*half*.98,half/nc*.88,.539,.666,true,north?.033:.025);
   lotus(u*half*1.055,half/nc*.96,.160,.303,false,north?.023:.020);
  }
 }
 return g;
}

function words(encoded,signed){
 const raw=atob(encoded),data=new (signed?Int16Array:Uint16Array)(raw.length/2);
 for(let i=0;i<data.length;i++)data[i]=raw.charCodeAt(2*i)|(raw.charCodeAt(2*i+1)<<8);
 return data;
}
function body(side){
 const g=new G.Geometry(),north=side==='north';
 function append(source,turnHead){
  const points=words(source.points,true),faces=words(source.faces,false),sky=atob(source.sky),normals=atob(source.normals);
  const ps=[],ns=[],uv=[];
  const signed=i=>{const n=normals.charCodeAt(i);return (n>127?n-256:n)/127;};
  for(let i=0;i<points.length;i+=3){
   const x=points[i]/10000,y=points[i+1]/10000,z=points[i+2]/10000;
   // Each original mask looks slightly towards the centre of the forecourt.
   const t=turnHead?Math.max(0,Math.min(1,(y-.60)/.72)):0,w=t*t*(3-2*t);
   const angle=north?.127:-.151,turn=angle*w,s=Math.sin(turn),c=Math.cos(turn);
   const shift=north?.039:-.047,lean=north?.008:-.024;
   const dx=x*c+(z-.21)*s,dz=-x*s+(z-.21)*c;
   const a=turnHead&&t>0&&t<1?6*t*(1-t)/.72:0;
   const jacX=a*(angle*dz+shift)+(turnHead&&y>1.17?lean:0),jacZ=-a*angle*dx;
   const nx=signed(i)*c+signed(i+2)*s,nz=-signed(i)*s+signed(i+2)*c;
   ns.push(M.norm([nx,signed(i+1)-nx*jacX-nz*jacZ,nz]));
   ps.push([dx+shift*w+lean*Math.max(0,y-1.17),.98+y,.21+dz]);
   uv.push([sky.charCodeAt(i/3)/255,-105]);
  }
  for(let i=0;i<faces.length;i+=3){
   const ix=[faces[i],faces[i+1],faces[i+2]];
   g.tri(...ix.map(j=>ps[j]),ix.map(j=>uv[j]),ix.map(j=>ns[j]));
  }
 }
 append(Y.OfficeQilinCarving,true);
 append(Y.OfficeQilinCarving.incisions,true);
 append(Y.OfficeQilinCarving.ornaments[side],false);
 return g;
}
function emit(engine){
 const plinth=pedestal();
 for(const side of ['north','south']){
  const [x,z]=centres[side],m=M.transform([x,0,z],[1,1,1],-Math.PI/2);
  const north=side==='north',stone=[22,105,0,0],base=north?'#bfc0bd':'#c1bfb8';
  engine.add('office105-qilin-plinth',plinth,m,base,stone);
  engine.add('office105-qilin-border-'+side,plinthRelief(north),m,base,stone);
  engine.add('office105-qilin-'+side,body(side),m,north?'#bfc2c0':'#c4c2bb',stone);
 }
}
Y.OfficeQilinFinish={centres,handles,fit,emit};
})(YY);
