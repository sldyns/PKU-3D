(function(Y){'use strict';
const F=Y.Footprints,G=Y.Geo,A=Y.Architecture30,BK=Y.BuilderKit,previous=A.render,clip=BK.clip;
const builders=new Map(),zoneSpecs=[];
function reg(name,exp){Y[name]=exp;builders.set(exp.id,exp.render);zoneSpecs.push({id:exp.id,fn:exp.render});}
function ctx(O,R){const world=BK.world(O,R),local=BK.local(O,R);return{O,R,world,local,vertex:(u,y,v)=>{const p=world(u,v);return[p[0],y,p[1]];}};}
function group(b,tag,name,fn){const old=b.e.add,desc=Object.getOwnPropertyDescriptor(b.e,'add'),wrapped=function(k,...args){return old.call(this,tag+'-'+name+'-'+k,...args);};Object.defineProperty(b.e,'add',desc&&!desc.configurable?{value:wrapped}:{value:wrapped,writable:true,configurable:true,enumerable:desc?desc.enumerable:true});try{fn();}finally{if(desc)Object.defineProperty(b.e,'add',desc);else delete b.e.add;}}

/* --- 050 Linhuxuan --- */
{
 const ID='way/272353675',X=ctx([-102.783,-37.219],Math.atan2(1.432,42.198)),{O,R,world,local,vertex}=X;
 const parts=[{key:'north-west',x0:0,x1:7.5,z0:0,z1:6.72,eave:3.55,rise:1.65,axis:'x'},{key:'north-center',x0:7.5,x1:24,z0:0,z1:6.72,eave:4.1,rise:2.0,axis:'x'},{key:'north-east',x0:24,x1:42.222,z0:0,z1:6.834,eave:3.55,rise:1.7,axis:'x'},{key:'west-wing',x0:0,x1:4.801,z0:3.36,z1:16.895,eave:3.55,rise:1.65,axis:'z',northHip:true},{key:'east-wing',x0:22.536,x1:33.12,z0:3.417,z1:17.919,eave:3.55,rise:2.75,axis:'z',northHip:true}];
 const C={wall:'#a0a49b',roof:'#646c66',tile:'#7d867d',red:'#943b31',glass:'#516361',stone:'#bfc2b3',blue:'#49605b',green:'#486c50'};
 function profile(s,u,v){let t=s.axis==='x'?1-Math.abs((v-(s.z0+s.z1)/2)/((s.z1-s.z0)/2)):1-Math.abs((u-(s.x0+s.x1)/2)/((s.x1-s.x0)/2));if(s.northHip)t=Math.min(t,(v-s.z0)/((s.x1-s.x0)/2));return s.eave+s.rise*Math.pow(Math.max(0,Math.min(1,t)),1.22);}
 const within=(s,p)=>p[0]>=s.x0-1e-6&&p[0]<=s.x1+1e-6&&p[1]>=s.z0-1e-6&&p[1]<=s.z1+1e-6;
 function render(b,f,add){
  const id=f.properties.pickId;b.id=id;const grp=(key,fn)=>group(b,'050',key,fn);
  const cut=(poly,fun)=>{const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],c=poly[(i+1)%poly.length],av=fun(a),cv=fun(c);if(av>=-1e-8)out.push(a);if((av>=0)!==(cv>=0)){const t=av/(av-cv);out.push(a.map((v,j)=>v+(c[j]-v)*t));}}return out;};
  const visible=(poly,s)=>{const mid=poly.reduce((a,p)=>[a[0]+p[0]/poly.length,a[1]+p[1]/poly.length],[0,0]);for(const other of parts){if(other===s||!within(other,mid))continue;poly=cut(poly,p=>profile(s,...p)-profile(other,...p));if(poly.length<3)return[];}return poly;};
  const levels=(lo,hi,extra)=>[...new Set([lo,hi,...extra.filter(x=>x>lo&&x<hi),...Array.from({length:Math.ceil((hi-lo)/.22)},(_,i)=>lo+(hi-lo)*i/Math.ceil((hi-lo)/.22))])].sort((a,b)=>a-b);
  for(const s of parts){
   const mesh=new G.Geometry(),tiles=new G.Geometry(),xs=levels(s.x0,s.x1,parts.flatMap(p=>[p.x0,p.x1])),zs=levels(s.z0,s.z1,parts.flatMap(p=>[p.z0,p.z1]));
   const push=(target,p,offset=0,mask=null)=>{if(mask)p=cut(p,mask);if(p.length<3)return;p=visible(p,s);for(let k=1;k<p.length-1;k++)target.tri(...[p[0],p[k],p[k+1]].map(q=>vertex(q[0],profile(s,...q)+offset,q[1])));};
   for(let i=1;i<xs.length;i++)for(let j=1;j<zs.length;j++){const a=[xs[i-1],zs[j-1]],c=[xs[i],zs[j-1]],d=[xs[i],zs[j]],e=[xs[i-1],zs[j]];push(mesh,[a,c,d]);push(mesh,[a,d,e]);}
   const alongX=s.axis==='x',lo=alongX?s.x0:s.z0,hi=alongX?s.x1:s.z1,across=alongX?zs:xs;
   for(let q=lo+.12;q<hi-.07;q+=.29)for(let j=1;j<across.length;j++)for(let k=0;k<4;k++){const d0=-.075+k*.0375,d1=d0+.0375,a=across[j-1],c=across[j],pp=alongX?[[q+d0,a],[q+d1,a],[q+d1,c],[q+d0,c]]:[[a,q+d0],[c,q+d0],[c,q+d1],[a,q+d1]],off=.018+.052*Math.sqrt(Math.max(0,1-Math.pow((d0+d1)/.15,2)));push(tiles,pp,off,s.northHip?p=>Math.abs(p[0]-(s.x0+s.x1)/2)+(p[1]-s.z0)-(s.x1-s.x0)/2:null);}
   if(s.northHip){const half=(s.x1-s.x0)/2,mid=(s.x0+s.x1)/2,rs=levels(s.z0,s.z0+half,parts.flatMap(p=>[p.z0,p.z1]));for(let q=s.x0+.12;q<s.x1-.07;q+=.29)for(let j=1;j<rs.length;j++)for(let k=0;k<4;k++){const d0=-.075+k*.0375,d1=d0+.0375,a=rs[j-1],c=rs[j],poly=[[q+d0,a],[q+d1,a],[q+d1,c],[q+d0,c]],off=.018+.052*Math.sqrt(Math.max(0,1-Math.pow((d0+d1)/.15,2)));push(tiles,poly,off,p=>half-Math.abs(p[0]-mid)-(p[1]-s.z0));}}
   add('050-'+s.key+'-roof',mesh,C.roof,25,id);add('050-'+s.key+'-tiles',tiles,C.tile,25,id);
  }
  const loop=(x0,z0,x1,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1],[x0,z0]].map(p=>world(...p));
  add('050-central-court-paving',F.surface({type:'Polygon',coordinates:[loop(4.801,6.72,22.536,17.919),loop(11.15,7.1,13.52,11.1),loop(16.88,7.1,19.25,11.1)]},.065),'#9a9e96',24,id);
  add('050-east-court-paving',F.surface({type:'Polygon',coordinates:[loop(33.12,6.834,42.222,12.45)]},.07),'#b2b8ac',24,id);
  b.local(O[0],0,O[1],R,()=>{
   for(const s of parts)grp(s.key+'-ridge',()=>{const along=s.axis==='x',lo=along?s.x0:s.z0+(s.northHip?(s.x1-s.x0)/2:0),hi=along?s.x1:s.z1,mid=along?(s.z0+s.z1)/2:(s.x0+s.x1)/2,n=Math.ceil((hi-lo)/.30);for(let i=0;i<n;i++){const a=lo+(hi-lo)*i/n,c=lo+(hi-lo)*(i+1)/n,q=along?[(a+c)/2,mid]:[mid,(a+c)/2],y=profile(s,...q);if(parts.some(o=>o!==s&&within(o,q)&&profile(o,...q)>y+.025))continue;const q0=along?[a,mid]:[mid,a],q1=along?[c,mid]:[mid,c];b.beam([q0[0],profile(s,...q0)+.075,q0[1]],[q1[0],profile(s,...q1)+.075,q1[1]],.11,C.tile,25);}if(s.axis==='z'){const v=s.z1;for(let i=0;i<40;i++){const a=s.x0+(s.x1-s.x0)*i/40,c=s.x0+(s.x1-s.x0)*(i+1)/40;b.beam([a,profile(s,a,v)+.05,v],[c,profile(s,c,v)+.05,v],.07,C.tile,25);}}});
   function facade(key,u,v,length,rot,top,count,doorIndex=-1,base=.48,porch=false){b.local(u,0,v,rot,()=>grp(key,()=>{const w=length/count,panel=(a,c,lo,hi)=>{if(c>a&&hi>lo)b.box((a+c)/2,(lo+hi)/2,-.09,c-a,hi-lo,.18,C.wall,30);};let cursor=0;for(let k=0;k<count;k++){const mid=(k+.5)*w,door=k===doorIndex,ww=Math.min(door?2.2:1.85,w*.66),a=mid-ww/2,c=mid+ww/2,lo=door?base:base+.6,hi=top-.4;panel(cursor,a,base,top);panel(a,c,base,lo);panel(a,c,hi,top);const cy=(lo+hi)/2;for(const x of[a,c])b.box(x,cy,-.01,.08,hi-lo,.22,C.red,24);for(const y of[lo,hi])b.box(mid,y,-.01,ww,.08,.22,C.red,24);if(door&&key==='court-center-south')grp('bamboo-door',()=>{const rail=lo+.79,head=hi-.63,leaf=ww/4;for(let j=0;j<4;j++){const l=a+j*leaf,r=l+leaf,x=(l+r)/2;b.box(x,(lo+rail)/2,-.065,leaf-.055,rail-lo-.055,.12,C.red,24);b.box(x,(rail+head)/2,-.14,leaf-.11,head-rail-.10,.04,C.glass,5);for(const y of[rail,head])b.box(x,y,-.025,leaf,.075,.17,C.red,24);b.box(l,(lo+head)/2,-.015,.065,head-lo,.20,C.red,24);}for(const side of[-1,1]){const x=mid+side*ww/4;b.box(x,(head+hi)/2,-.14,ww/2-.10,hi-head-.08,.04,C.glass,5);for(const offset of[-ww/6,0,ww/6])b.box(x+offset,(head+hi)/2,-.08,.032,hi-head,.05,C.red,24);}b.box(mid,(head+hi)/2,-.025,.075,hi-head,.17,C.red,24);b.box(mid,head+(hi-head)/2,-.08,ww,.035,.05,C.red,24);for(const x of[a+.035,c-.035])b.box(x,(lo+hi)/2,-.095,.07,hi-lo,.22,C.red,24);});else{b.box(mid,cy,-.14,ww-.1,hi-lo-.08,.04,C.glass,5);for(let x=a+.28;x<c;x+=.29)b.box(x,cy,-.10,.033,hi-lo,.04,C.red,24);for(let y=lo+.25;y<hi;y+=.31)b.box(mid,y,-.10,ww,.033,.04,C.red,24);b.box(mid,cy,-.08,.07,hi-lo,.05,C.red,24);if(door)b.box(mid,base+.26,-.04,ww-.1,.48,.06,C.red,24);}cursor=c;}panel(cursor,length,base,top);b.box(length/2,-.06,-.12,length,1.08,.45,C.stone,24);b.box(length/2,top-.09,.04,length,.18,.35,C.red,24);for(let i=0;i<=count;i++){const x=Math.max(.08,Math.min(length-.08,i*w));b.cyl(x,base,porch?.55:.15,.105,top-base-.15,C.red,10,1,24);}b.box(length/2,top+.08,.13,length,.12,.5,C.blue,24);const support=new G.Geometry(),n=Math.ceil(length/.16),co=Math.cos(rot),si=Math.sin(rot),point=(q,depth)=>[u+q*co+depth*si,v-q*si+depth*co],height=p=>Math.max(top,...parts.filter(s=>within(s,p)).map(s=>profile(s,...p)));for(let j=0;j<n;j++){const q0=length*j/n,q1=length*(j+1)/n,a=point(q0,-.09),c=point(q1,-.09);support.quad(vertex(a[0],top-.02,a[1]),vertex(c[0],top-.02,c[1]),vertex(c[0],height(c)-.012,c[1]),vertex(a[0],height(a)-.012,a[1]));}add('050-'+key+'-wall-roof-contact',support,C.wall,30,id);}));}
   facade('north-west-face',7.5,.38,7.12,Math.PI,3.55,3);facade('north-center-face',24,.38,16.5,Math.PI,4.1,5,2);facade('north-east-face',41.84,.38,17.84,Math.PI,3.55,5);
   facade('court-west-south',4.43,6.38,3.07,0,3.55,1);facade('court-center-south',7.5,6.38,15.4,0,4.1,5,2);facade('east-court-south',32.76,6.46,9.08,0,3.55,3,-1,.48,true);
   facade('west-outer',.38,.38,16.16,-Math.PI/2,3.55,5);facade('west-court',4.43,16.54,10.16,Math.PI/2,3.55,3);facade('west-wing-end',.38,16.54,4.05,0,3.55,1);
   facade('east-wing-west',22.90,6.38,11.16,-Math.PI/2,3.55,3);facade('east-wing-east',32.76,17.54,11.08,Math.PI/2,3.55,3);facade('east-wing-end',22.9,17.54,9.86,0,3.55,3);facade('east-end',41.84,6.37,5.99,Math.PI/2,3.55,2);
   for(const[u,a,c]of[[7.5,parts[0],parts[1]],[24,parts[1],parts[2]]]){const mesh=new G.Geometry();for(let j=0;j<32;j++){const v0=6.72*j/32,v1=6.72*(j+1)/32;mesh.quad(vertex(u,Math.min(profile(a,u,v0),profile(c,u,v0)),v0),vertex(u,Math.min(profile(a,u,v1),profile(c,u,v1)),v1),vertex(u,Math.max(profile(a,u,v1),profile(c,u,v1)),v1),vertex(u,Math.max(profile(a,u,v0),profile(c,u,v0)),v0));}add('050-north-roof-step-'+u,mesh,C.wall,30,id);}
   grp('bamboo-entry-provisional',()=>{const x=15.2,z=6.38;b.box(x,.24,z+.44,3.1,.48,1.08,C.stone,24);for(let k=0;k<3;k++){const h=.16*(3-k);b.box(x,h/2,z+1.14+k*.33,3.1,h,.34,C.stone,24);}b.box(x,.05,z+3.8,1.45,.10,.93,C.stone,24);
    const basin=new G.Geometry(),outline=[[-1,-.66],[-.76,-1],[.76,-1],[1,-.66],[1,.66],[.76,1],[-.76,1],[-1,.66]],courses=[[.10,.55,.35],[.17,.57,.37],[.22,.48,.31],[.40,.35,.25],[.51,.43,.29],[.57,.61,.36],[.62,.72,.38],[.93,.83,.44],[1.02,.85,.46],[1.06,.83,.44],[1.06,.72,.34],[.69,.62,.27]];
    for(let j=1;j<courses.length;j++)for(let i=0;i<outline.length;i++){const a=outline[i],c=outline[(i+1)%outline.length],lo=courses[j-1],hi=courses[j],pt=(q,r)=>[x+q[0]*r[1],r[0],z+3.8+q[1]*r[2]];basin.quad(pt(a,lo),pt(a,hi),pt(c,hi),pt(c,lo));}
    b.mesh('entry-basin-profile',basin,0,0,0,1,1,1,C.stone,24);b.box(x,.685,z+3.8,1.23,.025,.53,'#717766',24);
    const leaves=new G.Geometry();
    for(const side of[-1,1])for(let i=0;i<15;i++){const xx=x+side*(2.1+(i%3)*.49),zz=z+.8+Math.floor(i/3)*.82,h=3.65+(i%4)*.21,leanX=Math.sin(i*2.3)*.20,leanZ=Math.cos(i*1.7)*.19,stem=t=>[xx+leanX*t,h*t,zz+leanZ*t];b.beam([xx,0,zz],stem(1),.022,'#6e8151',24);for(let j=0;j<5;j++){const frac=.48+j*.105,root=stem(frac),ang=.6+i*2.1+j*1.5,tip=[root[0]+Math.cos(ang)*.70,root[1]+.12,root[2]+Math.sin(ang)*.70];b.beam(root,tip,.011,'#607349',24);for(let k=1;k<=7;k++)for(const sideLeaf of[-1,1]){const t=k/8,c=[root[0]+(tip[0]-root[0])*t,root[1]+.14,root[2]+(tip[2]-root[2])*t],a=ang+sideLeaf*.78,len=.21+(k%3)*.035,w=.033,ux=Math.cos(a),uz=Math.sin(a),px=-uz,pz=ux,pts=[[c[0],c[1],c[2]],[c[0]+ux*len*.5+px*w,c[1]+.035,c[2]+uz*len*.5+pz*w],[c[0]+ux*len,c[1]-.04,c[2]+uz*len],[c[0]+ux*len*.5-px*w,c[1]+.03,c[2]+uz*len*.5-pz*w]];leaves.quad(...pts.map(q=>vertex(...q)));}}}
    add('050-bamboo-fine-leaves',leaves,'#638049',3,id);
   });
  });
  return{strategy:'building050-v46',sourceFootprint:true,northHalls:3,southWings:2,courtyardFilled:false,uniformTwoStoreys:false,visibleStoreys:1,wholeCourtyardFloorsVerified:false,entryLocationVerified:false,heightMeasured:false};
 }
 reg('Building050',{id:ID,render,world,local,parts,profile});
}

/* --- 053 Xueyi Dining Hall (must precede 054) --- */
{
 const ID='way/372945805',O=[-235.014,629.754],R=Math.atan2(3.198,75.702),X=ctx(O,R),{world,local}=X,W=75.7695,D=18.70,I=.24,M=W/2,Z=D/2;
 const H={base:.85,wall:5.90,deck:6.02,parapet:6.34,top:6.50},C={brick:'#92958a',white:'#d2d3c7',frame:'#c8cec3',glass:'#637975',roof:'#7b8176',edge:'#a5aa9d',stone:'#b7b8aa',metal:'#939f98',red:'#b6463f'};
 const entrances=[{name:'south-glazed',side:2,u:M,v:D-I,faceVerified:true,positionVerified:false},{name:'east-canopy',side:1,u:W-I,v:Z,faceVerified:true,positionVerified:false}];
 function render(b,f,add){
  const id=f.properties.pickId;b.id=id;const grp=(name,fn)=>group(b,'053',name,fn);
  add('053-own-roof-deck',F.surface(f.geometry,H.deck),C.roof,25,id);
  const textSign=(key,content,x,y,z,w,h,latin=false)=>{b.sign('053-'+key,x,y,z,w,h,0,true);const uv=b.signs.get('053-'+key+'_true');if(!uv)return;const px=uv[0]*4096,py=(1-uv[1]-uv[3])*4096;b.ctx.clearRect(px,py,512,128);b.ctx.fillStyle=C.red;b.ctx.textAlign='center';b.ctx.textBaseline='middle';b.ctx.font=latin?'600 70px Arial':'600 100px "Kaiti SC","Songti SC",serif';b.ctx.fillText(content,px+256,py+66,495);};
  const glazing=q=>{const x=q.x,w=q.w,lo=q.lo,hi=q.hi,h=hi-lo,cy=(lo+hi)/2;for(const xx of[x-w/2,x+w/2])b.box(xx,cy,-.025,.085,h+.10,.20,C.frame,24);for(const yy of[lo,hi])b.box(x,yy,-.025,w+.12,.09,.20,C.frame,24);b.box(x,cy,-.145,w-.07,h-.07,.035,C.glass,5);for(const dx of q.splits||(q.door?[-w/4,0,w/4]:[-w/6,w/6]))b.box(x+dx,cy,-.08,.043,h-.07,.085,C.frame,24);const transom=q.door?3.34:hi-.47;if(transom>lo+.15&&transom<hi-.05)b.box(x,transom,-.07,w-.07,.06,.085,C.frame,24);if(!q.door)b.box(x,lo-.07,.05,w+.21,.12,.35,C.edge,24);};
  b.local(O[0],0,O[1],R,()=>{
   const lateDetails=[];
   grp('plinth',()=>b.box(M,H.base/2,Z,W-2*I,H.base,D-2*I,C.stone,24));
   grp('flat-roof-edges',()=>{for(const z of[.12,D-.12]){b.box(M,6.16,z,W,.36,.24,C.brick,30);b.box(M,6.365,z,W+.05,.08,.35,C.edge,24);}for(const x of[.12,W-.12]){b.box(x,6.16,Z,.24,.36,D-.24,C.brick,30);b.box(x,6.365,Z,.35,.08,D-.20,C.edge,24);}for(const x of[W/3,W*2/3])b.box(x,6.065,Z,.16,.085,D-.45,C.edge,24);});
   for(let side=0;side<4;side++){const long=side%2===0,width=long?W-2*I:D-2*I,ox=side===1?W-I:side===3?I:M,oz=side===0?I:side===2?D-I:Z,rot=[Math.PI,Math.PI/2,0,-Math.PI/2][side];
    b.local(ox,0,oz,rot,()=>grp('face-'+side,()=>{
     const panel=(a,c,lo,hi)=>{if(c>a&&hi>lo)b.box((a+c)/2,(lo+hi)/2,-.07,c-a,hi-lo,.16,C.brick,30);},openings=[];
     if(side===2){const xs=[...Array.from({length:7},(_,i)=>4.0+i*4.70),...Array.from({length:7},(_,i)=>W-4.0-i*4.70)].map(x=>x-M).sort((a,c)=>a-c);for(const x of xs)for(const[lo,hi]of[[1.26,3.26],[3.65,5.47]])openings.push({x,w:2.60,lo,hi});openings.push({x:0,w:5.80,lo:H.base,hi:5.53,door:true});}
     if(side===0)for(let k=0;k<15;k++)openings.push({x:(k-7)*4.76,w:2.14,lo:4.18,hi:5.47});
     if(side===3)for(const x of[-5.3,0,5.3])for(const[lo,hi]of[[1.26,3.26],[3.65,5.47]])openings.push({x,w:2.60,lo,hi});
     if(side===1)openings.push({x:0,w:4.30,lo:H.base,hi:4.10,door:true,splits:[0]});
     const levels=[H.base,...openings.flatMap(q=>[q.lo,q.hi]),H.wall].filter((x,i,a)=>a.indexOf(x)===i).sort((a,c)=>a-c);
     for(let k=1;k<levels.length;k++){const lo=levels[k-1],hi=levels[k],active=openings.filter(q=>q.lo<=lo+.0001&&q.hi>=hi-.0001).sort((a,c)=>a.x-c.x);let cursor=-width/2;for(const q of active){panel(cursor,q.x-q.w/2,lo,hi);cursor=q.x+q.w/2;}panel(cursor,width/2,lo,hi);}
     for(const q of openings)glazing(q);
     for(const x of[-width/2+.13,width/2-.13])b.box(x,3.39,.025,.26,5.08,.23,C.white,24);
     b.box(0,5.86,.06,width+.18,.21,.33,C.edge,24);
     if(side===2||side===3)for(const x of[...new Set(openings.filter(q=>!q.door).map(q=>q.x))])b.box(x,3.455,.05,2.78,.33,.20,C.white,24);
     if(side===2)grp('south-glazed-portal',()=>{
      for(const x of[-7.42,-3.38,3.38,7.42]){b.box(x,3.34,.29,.84,4.98,.68,'#a7aaa1',24);for(const y of[1.78,2.71,3.64,4.57,5.50])b.box(x,y,.632,.84,.014,.008,'#8e928a',24);}
      b.box(0,5.65,.29,7.56,.24,.87,C.white,24);for(const x of[-2.88,0,2.88])b.box(x,3.19,.10,.075,4.68,.15,C.frame,24);b.box(0,3.38,.10,5.82,.095,.15,C.frame,24);
      textSign('south-chinese','学 一 食 堂',0,4.62,.21,5.12,.84);textSign('south-latin','XUE YI SHI TANG',0,3.99,.22,4.90,.60,true);
      b.box(0,5.94,.65,16,.23,1.62,C.white,24);b.box(0,6.065,.65,16.04,.035,1.66,C.edge,24);
      for(let x=-6;x<=6;x+=2)b.box(x,5.94,1.462,.014,.225,.008,'#a1a69e',24);
      b.box(-5.68,5.803,.98,.41,.045,.41,'#858981',24);b.box(-5.68,5.777,.98,.34,.012,.34,'#e1e0ce',24);
      b.box(0,H.base/2,.87,7.53,H.base,1.79,C.stone,24);for(let k=0;k<5;k++){const h=.17*(5-k);b.box(0,h/2,1.91+k*.33,7.53,h,.34,C.stone,24);}
     });
     if(side===1){grp('east-canopy-user-confirmed',()=>{
      for(const x of[-2.66,2.66])b.box(x,3.02,.17,1.0,4.34,.42,C.white,24);b.box(0,4.70,.17,6.34,1.20,.42,C.white,24);
      b.box(0,5.38,.74,6.91,.30,1.83,C.white,24);b.box(0,5.555,.74,6.91,.05,1.83,C.edge,24);textSign('east-chinese','学 一 食 堂',0,5.97,1.62,5.45,.70);
      b.box(0,H.base/2,.91,7.34,H.base,1.94,C.stone,24);for(let k=0;k<5;k++){const h=.17*(5-k);b.box(0,h/2,2.00+k*.34,7.34,h,.35,C.stone,24);}
      for(const x of[-3.12,0,3.12]){const pts=[[x,1.81,.48],[x,1.81,1.54],[x,.99,3.53]];for(let k=1;k<pts.length;k++)b.beam(pts[k-1],pts[k],.025,C.metal,9);for(const[z,y]of[[.53,H.base],[1.52,H.base],[3.50,.17]])b.beam([x,y,z],[x,y+.96,z],.024,C.metal,9);b.beam([x,1.48,1.54],[x,.66,3.53],.018,C.metal,9);}
      b.box(-3.20,4.45,.17,.31,.21,.20,'#4e5d58',24);b.box(-3.20,4.45,.285,.24,.14,.035,'#d9ddcc',24);
     });
     grp('east-cladding-joints',()=>{const joint=(x,y,z,w,h,d)=>b.box(x,y,z,w,h,d,'#92998f',24);for(const x of[-2.66,2.66]){joint(x,3.02,.384,.012,4.30,.008);for(const y of[1.82,2.92,4.02])joint(x,y,.384,.98,.012,.008);}for(const x of[-2.1,-1.05,0,1.05,2.1])joint(x,4.70,.384,.012,1.18,.008);for(const x of[-2.59,-1.73,-.86,0,.86,1.73,2.59]){joint(x,5.38,1.659,.010,.28,.008);joint(x,5.226,.74,.010,.008,1.81);}});
     lateDetails.push(()=>b.local(ox,0,oz,rot,()=>grp('east-transom-labels',()=>{for(const[x,label,key]of[[-1.04,'入口','entry'],[1.04,'出口','exit']]){b.sign('053-east-'+key,x,3.72,-.105,1.12,.28,0,true);const uv=b.signs.get('053-east-'+key+'_true');if(!uv)continue;const px=uv[0]*4096,py=(1-uv[1]-uv[3])*4096;b.ctx.fillStyle='#447b60';b.ctx.fillRect(px,py,512,128);b.ctx.strokeStyle='#e7dc9b';b.ctx.lineWidth=6;b.ctx.strokeRect(px+8,py+8,496,112);b.ctx.fillStyle='#eee5b4';b.ctx.textAlign='center';b.ctx.textBaseline='middle';b.ctx.font='600 84px "Noto Sans CJK SC","Microsoft YaHei",sans-serif';b.ctx.fillText(label,px+256,py+65);}})));}
    }));
   }
   for(const fn of lateDetails)fn();
  });
  return{strategy:'building053-v46',hallFloorsFitted:1,clerestory:true,intermediateSlab:false,lowRoofPanels:3,southDoorTypeVerified:true,southDoorOffsetVerified:false,eastPhotoDirectionVerified:true,allFacadesVerified:false,heightMeasured:false,sourceOutlinePreserved:true};
 }
 reg('Building053',{id:ID,render,world,local,W,D,I,H,entrances});
}

/* --- 054 Song Lin Fast Food --- */
{
 const ID='way/444894328',W=22.50,I=.30,ENTRY=14.50,O=[-181.065,622.259],R=Math.atan2(16.699,-.905),CO=Math.cos(R),SI=Math.sin(R),SX=Math.hypot(.905,16.699)/W,X=Y.Building053;
 const doorBack=X.local([O[0]+ENTRY*SX*CO,O[1]-ENTRY*SX*SI]),east=X.world(1,0).map((v,i)=>v-X.world(0,0)[i]);
 const FRONT=(X.W-X.I-doorBack[0])/(SI*east[0]+CO*east[1]),D=FRONT+7.824,GATE=FRONT+7.63,SZ=1,H={base:.84,wall:4.22,deck:4.28,cap:4.68,top:5.18};
 const C={brick:'#966953',cream:'#d0cbb9',stone:'#aaa697',dark:'#46524e',roof:'#7f8579',glass:'#596d68',gold:'#c6ac63',blue:'#476ba0',iron:'#404c47',wood:'#a6815e',paving:'#bdc0b3',green:'#72856a'};
 const world=(u,v)=>[O[0]+u*SX*CO+v*SZ*SI,O[1]-u*SX*SI+v*SZ*CO],local=p=>[((p[0]-O[0])*CO-(p[1]-O[1])*SI)/SX,((p[0]-O[0])*SI+(p[1]-O[1])*CO)/SZ];
 const sheds=[{x0:.90,x1:8.10,z0:FRONT+.65,z1:FRONT+4.00},{x0:.90,x1:8.10,z0:FRONT+4.00,z1:FRONT+7.35}],SH={eave:2.61,ridge:4.31};
 function profile(points,z0,z1){const g=new G.Geometry(),flat=G.polygon(points,0),n=points.length;for(let i=0;i<flat.v.length;i+=24){const a=flat.v.slice(i,i+3),c=flat.v.slice(i+8,i+11),b=flat.v.slice(i+16,i+19);g.tri([a[0],a[2],z1],[b[0],b[2],z1],[c[0],c[2],z1]);g.tri([a[0],a[2],z0],[c[0],c[2],z0],[b[0],b[2],z0]);}for(let j=0;j<n;j++){const a=points[j],b=points[(j+1)%n];g.quad([a[0],a[1],z0],[b[0],b[1],z0],[b[0],b[1],z1],[a[0],a[1],z1]);}return g;}
 function render(b,f){
  b.id=f.properties.pickId;const grp=(name,fn)=>group(b,'054',name,fn),mesh=(name,g,col,mat=24)=>b.mesh('054-'+name,g,0,0,0,1,1,1,col,mat);
  const paintSign=(key,draw,x,y,z,w,h)=>{const old=b.e.add;b.e.add=function(k,g,m,c,p,uv){const q=uv&&[uv[0]+8/4096,uv[1]+8/4096,uv[2]-16/4096,uv[3]-16/4096];return old.call(this,k,g,m,c,p,q);};try{b.sign('054-'+key,x,y,z,w,h,0,true);}finally{b.e.add=old;}const uv=b.signs.get('054-'+key+'_true');if(!uv)return;const px=uv[0]*4096,py=(1-uv[1]-uv[3])*4096;b.ctx.save();b.ctx.translate(px,py);b.ctx.clearRect(0,0,512,128);draw(b.ctx);b.ctx.restore();};
  const letters=(key,words,x,y,z,w,h,col=C.gold,small='')=>paintSign(key,c=>{c.fillStyle=col;c.textAlign='center';c.textBaseline='middle';c.font='600 96px "Kaiti SC","Songti SC",serif';c.fillText(words,256,small?46:67,492);if(small){c.font='500 34px Arial';c.fillText(small,256,106,445);}},x,y,z,w,h);
  const curve=(points,r=.018)=>{for(let j=1;j<points.length;j++)b.beam(points[j-1],points[j],r,C.iron,9);};
  const spiral=(cx,cy,z,rx,ry,hand=1,turns=1.05)=>curve(Array.from({length:19},(_,k)=>{const t=k/18,a=hand*t*Math.PI*2*turns,s=1-.80*t;return[cx+Math.cos(a)*rx*s,cy+Math.sin(a)*ry*s,z];}));
  const window=(x,y,z,w,h,rot=0)=>b.local(x,0,z,rot,()=>{b.box(0,y,0,w+.26,h+.26,.24,C.cream,24);b.box(0,y,.145,w,h,.04,C.glass,5);for(const xx of[-w/2,0,w/2])b.box(xx,y,.21,.055,h,.075,C.cream,24);for(const yy of[y-h/2,y+h/2,y+h*.19])b.box(0,yy,.21,w,.055,.075,C.cream,24);b.box(0,y-h/2-.15,.10,w+.42,.13,.46,C.cream,24);});
  const post=(x,z,h=1.1)=>{b.box(x,h/2+.10,z,.32,h,.32,C.stone,24);b.box(x,h+.14,z,.43,.12,.43,C.cream,24);b.cyl(x,h+.20,z,.18,.24,C.dark,8,1,9);b.cyl(x,h+.25,z,.15,.18,C.cream,8,1,24);b.cyl(x,h+.45,z,.20,.07,C.dark,8,.7,9);};
  const fence=(x0,x1,z)=>{b.box((x0+x1)/2,.32,z,x1-x0,.48,.30,C.stone,24);b.box((x0+x1)/2,.59,z,x1-x0+.06,.07,.36,C.cream,24);for(const y of[.75,1.37])b.beam([x0,y,z],[x1,y,z],.027,C.iron,9);const count=Math.max(1,Math.round((x1-x0)/.63));for(let k=0;k<=count;k++){const x=x0+(x1-x0)*k/count;b.beam([x,.64,z],[x,1.45,z],.022,C.iron,9);if(k<count)spiral(x+.21,1.22,z,.16,.22,-1,.85);}};
  const M=Y.M,emit=b.e.add,fit=M.transform([O[0],0,O[1]],[SX,1,SZ],R);
  b.e.add=function(k,g,m,...rest){const n=M.multiply(fit,m);if(k.endsWith('cyl8_1')){const up=M.norm(Array.from(n.slice(4,7))),side=M.norm(M.cross(up,Math.abs(up[2])>.95?[1,0,0]:[0,0,1])),front=M.cross(side,up),radius=Math.hypot(...m.slice(0,3));for(let i=0;i<3;i++){n[i]=side[i]*radius;n[8+i]=front[i]*radius;}}return emit.call(this,k,g,n,...rest);};
  try{b.local(0,0,0,0,()=>{
   grp('forecourt-paving',()=>b.box(W/2,.075,(FRONT+D)/2,W-.62,.15,D-FRONT-.15,C.paving,26));
   grp('shop-body',()=>{b.box(W/2,H.base/2,(I+FRONT)/2,W-2*I,H.base,FRONT-I,C.stone,24);b.box(W/2,(H.base+H.wall)/2,I,W-2*I,H.wall-H.base,.24,C.brick,27);for(const x of[I,W-I])b.box(x,(H.base+H.wall)/2,(I+FRONT)/2,.24,H.wall-H.base,FRONT-I,C.brick,27);for(const[a,c]of[[I,ENTRY-1.45],[ENTRY+1.45,W-I]])b.box((a+c)/2,(H.base+H.wall)/2,FRONT,c-a,H.wall-H.base,.24,C.brick,27);b.box(ENTRY,3.83,FRONT,2.90,.78,.24,C.brick,27);b.box(W/2,H.deck,(I+FRONT)/2,W-2*I,.16,FRONT-I,C.roof,25);for(const z of[I,FRONT]){b.box(W/2,4.43,z,W-.18,.31,.30,C.dark,24);b.box(W/2,4.63,z,W,.10,.50,C.dark,24);}for(const x of[I,W-I]){b.box(x,4.43,(I+FRONT)/2,.30,.31,FRONT-I,C.dark,24);b.box(x,4.63,(I+FRONT)/2,.50,.10,FRONT-I+.10,C.dark,24);}for(const x of[I+.13,W-I-.13,ENTRY-2.28,ENTRY+2.28])for(let k=0;k<11;k++)b.box(x,1.04+k*.28,FRONT+.14,k%2?.46:.69,.21,.15,C.cream,24);});
   grp('front-glazing',()=>{for(const[x,w]of[[3.55,3.2],[8.18,3.25]])window(x,2.45,FRONT+.13,w,1.80);b.box(ENTRY,2.10,FRONT+.035,2.82,2.52,.05,C.glass,5);for(const x of[ENTRY-1.41,ENTRY,ENTRY+1.41])b.box(x,2.10,FRONT+.10,.08,2.60,.13,C.dark,24);for(const y of[.84,2.91,3.39])b.box(ENTRY,y,FRONT+.10,2.88,.08,.13,C.dark,24);for(const x of[ENTRY-.13,ENTRY+.13])b.box(x,1.75,FRONT+.20,.045,.47,.045,C.iron,9);
    grp('entry-curtain',()=>{const lo=.89,hi=2.88,vl=1.48,vh=2.30,vw=.62;for(const side of[-1,1]){const cx=ENTRY+side*.70,xs=[-.65,-.55,-.43,-.31,-.18,0,.18,.31,.43,.55,.65],ys=[lo,1.08,1.28,vl,1.70,1.94,vh,2.49,2.68,hi],filled=(i,j)=>i>=0&&i<xs.length-1&&j>=0&&j<ys.length-1&&!(xs[i]>=-.31&&xs[i+1]<=.31&&ys[j]>=vl&&ys[j+1]<=vh),point=(i,j,back=false)=>{const x=xs[i],y=ys[j],hang=(hi-y)/(hi-lo),wave=(.010+.018*hang)*Math.sin(x*19+y*1.6+side*.7)+.007*hang*Math.sin(y*9+x*6);return[cx+x,y,FRONT+.16+wave-(back?.018:0)];},sheet=new G.Geometry();for(let i=0;i<xs.length-1;i++)for(let j=0;j<ys.length-1;j++)if(filled(i,j)){const ij=[[i,j],[i+1,j],[i+1,j+1],[i,j+1]],front=ij.map(([x,y])=>point(x,y)),back=ij.map(([x,y])=>point(x,y,true));sheet.quad(...front);sheet.quad(back[3],back[2],back[1],back[0]);for(const[edge,ni,nj]of[[0,i,j-1],[1,i+1,j],[2,i,j+1],[3,i-1,j]])if(!filled(ni,nj)){const next=(edge+1)%4;sheet.quad(front[edge],back[edge],back[next],front[next]);}}mesh('curtain-sheet-'+side,sheet,'#aaa99c');b.box(cx,(vl+vh)/2,FRONT+.135,vw,vh-vl,.022,C.glass,5);const rim=new G.Geometry(),edge=(i,j,ii,jj)=>{const p=point(i,j),q=point(ii,jj),dx=q[0]-p[0],dy=q[1]-p[1],length=Math.hypot(dx,dy),nx=-dy/length*.012,ny=dx/length*.012;rim.quad([p[0]-nx,p[1]-ny,p[2]+.003],[q[0]-nx,q[1]-ny,q[2]+.003],[q[0]+nx,q[1]+ny,q[2]+.003],[p[0]+nx,p[1]+ny,p[2]+.003]);};for(let j=3;j<6;j++){edge(3,j,3,j+1);edge(7,j,7,j+1);}for(let i=3;i<7;i++){edge(i,3,i+1,3);edge(i,6,i+1,6);}mesh('curtain-sewn-rim-'+side,rim,C.dark);}});
    const x=19.62;b.box(x,2.41,FRONT+.10,4.14,2.21,.26,C.cream,24);b.box(x,2.41,FRONT+.27,3.88,1.98,.05,'#a1bf9f',24);
    paintSign('display-window',c=>{c.fillStyle='#a9c7b0';c.fillRect(0,0,512,128);for(const[x,y,r,col]of[[115,96,69,'#e3c9a2'],[239,50,37,'#d38855'],[393,73,56,'#d5b577']]){c.fillStyle=col;c.beginPath();c.ellipse(x,y,r,r*.72,0,0,Math.PI*2);c.fill();}c.fillStyle='#ab694f';for(const x of[98,130]){c.beginPath();c.arc(x,70,5,0,Math.PI*2);c.fill();}},x,2.41,FRONT+.31,3.88,1.98);
    b.box(x,1.04,FRONT+.13,4.20,.44,.42,C.stone,24);
   });
   grp('fitted-other-facades',()=>{for(const x of[3.4,7.7,12.1,17.2])window(x,2.62,I-.16,1.92,1.18,Math.PI);for(const z of[FRONT*2.75/8.90,FRONT*6.35/8.90])window(I-.16,2.36,z,1.84,1.64,-Math.PI/2);window(W-I+.16,2.62,FRONT*3.00/8.90,1.86,1.20,Math.PI/2);});
   grp('stone-entry',()=>{for(const s of[-1,1]){const x=ENTRY+s*1.93;b.box(x,2.26,FRONT+.22,.85,2.84,.58,C.stone,24);for(let k=0;k<8;k++)for(let j=0;j<2;j++){const xx=x+(j-.5)*.38+(k%2?.07:-.07);b.box(xx,1.04+k*.345,FRONT+.53,.33,.28,.035,k%3?'#b8ad94':'#8c9180',24);}}});
   grp('arched-dark-canopy',()=>{b.box(ENTRY,3.96,FRONT+.70,5.48,.15,1.86,C.dark,24);b.box(ENTRY,4.075,FRONT+.70,5.62,.09,1.96,C.dark,24);const p=[[ENTRY-2.64,3.94],[ENTRY+2.64,3.94]];for(let k=0;k<=20;k++){const u=2.64-5.28*k/20;p.push([ENTRY+u,3.23+.35*(1-(u/2.64)**2)]);}mesh('arched-entry-frieze',profile(p,FRONT+1.48,FRONT+1.68),C.dark);for(const side of[-1,1]){const g=new G.Geometry();g.quad([ENTRY+side*.48,3.86,FRONT+.20],[ENTRY+side*2.45,3.52,FRONT+.20],[ENTRY+side*2.45,3.52,FRONT+1.48],[ENTRY+side*.48,3.86,FRONT+1.48]);g.quad([ENTRY+side*.48,3.84,FRONT+1.48],[ENTRY+side*2.45,3.50,FRONT+1.48],[ENTRY+side*2.45,3.50,FRONT+.20],[ENTRY+side*.48,3.84,FRONT+.20]);mesh('canopy-cream-soffit-'+side,g,C.cream);}mesh('small-front-pediment',profile([[ENTRY-2.20,4.61],[ENTRY,5.12],[ENTRY+2.20,4.61]],FRONT-.10,FRONT+.19),C.dark);letters('shop-gold-name','松 林 快 餐',ENTRY,4.56,FRONT+.30,6.82,.95);});
   grp('entry-steps',()=>{const start=-.07,landingEnd=1.825;b.box(ENTRY,H.base/2,FRONT+(start+landingEnd)/2,4.84,H.base,landingEnd-start,C.stone,24);for(let k=1;k<6;k++){const a=1.515+k*.31,c=k===5?3.38:1.515+(k+1)*.31,h=.15+(H.base-.15)*(6-k)/6;b.box(ENTRY,h/2,FRONT+(a+c)/2,4.84,h,c-a,C.stone,24);}for(const side of[-1,1]){b.box(ENTRY+side*2.60,.66,FRONT+1.78,.28,1.10,2.35,C.cream,24);post(ENTRY+side*2.60,FRONT+2.82,1.02);}});
   sheds.forEach((rect,index)=>grp('blue-shed-'+index,()=>b.local(rect.x0,0,rect.z1,Math.PI/2,()=>{const s={x0:0,x1:rect.z1-rect.z0,z0:0,z1:rect.x1-rect.x0},mid=s.x1/2,narrow=s.x1/4.40,g=new G.Geometry();for(const side of[-1,1]){const x=side<0?s.x0:s.x1;g.quad([x,SH.eave,s.z0],[x,SH.eave,s.z1],[mid,SH.ridge,s.z1],[mid,SH.ridge,s.z0]);g.quad([mid,SH.ridge-.035,s.z0],[mid,SH.ridge-.035,s.z1],[x,SH.eave-.035,s.z1],[x,SH.eave-.035,s.z0]);}mesh('blue-roof-'+index,g,C.blue,24);for(const z of[s.z0,(s.z0+s.z1)/2,s.z1]){for(const x of[s.x0,s.x1]){b.beam([x,.15,z],[x,SH.eave,z],.038,C.iron,9);b.box(x,.25,z,.13,.23,.13,C.iron,9);}curve([[s.x0,SH.eave,z],[mid,SH.ridge,z],[s.x1,SH.eave,z]],.037);b.beam([s.x0,SH.eave,z],[s.x1,SH.eave,z],.03,C.iron,9);}for(const x of[s.x0,mid,s.x1]){const y=x===mid?SH.ridge:SH.eave;b.beam([x,y,s.z0],[x,y,s.z1],.030,C.iron,9);}for(let k=1;k<8;k++){const z=s.z0+(s.z1-s.z0)*k/8;curve([[s.x0,SH.eave+.01,z],[mid,SH.ridge+.01,z],[s.x1,SH.eave+.01,z]],.012);}const pitch=(SH.ridge-SH.eave)/(4.64-2.61),ornamentY=y=>SH.eave+(y-2.61)*pitch;for(const z of[s.z0,s.z1]){for(const side of[-1,1]){spiral(mid+side*.91*narrow,ornamentY(3.12),z,.61*narrow,.35*pitch,side,1.15);spiral(mid+side*.39*narrow,ornamentY(3.78),z,.26*narrow,.26*pitch,-side,1.12);spiral(mid+side*1.55*narrow,ornamentY(2.91),z,.23*narrow,.20*pitch,-side,1.10);}b.beam([mid,SH.eave,z],[mid,SH.ridge,z],.025,C.iron,9);}for(const z of[1.10,3.60,6.10]){for(let k=0;k<4;k++)b.box(mid,.84,z-.30+k*.20,2.90*narrow,.09,.17,C.wood,24);for(const side of[-1,1]){const bz=z+side*.76;b.box(mid,.46,bz,2.96*narrow,.095,.34,C.wood,24);for(const x of[mid-1.12*narrow,mid+1.12*narrow]){b.box(x,.28,bz,.055,.38,.055,C.iron,9);b.box(x,.45,z,.06,.74,.40,C.iron,9);b.beam([x,.19,bz],[x,.22,z],.023,C.iron,9);}}}})));
   grp('low-garden-boundary',()=>{fence(.65,10.75,GATE);fence(17.45,22.05,GATE);for(const x of[.65,10.75,17.45,22.05])post(x,GATE,.84);b.local(.61,0,FRONT+7.45,Math.PI/2,()=>fence(0,6.64,0));b.local(22.05,0,FRONT+1.06,-Math.PI/2,()=>fence(0,6.40,0));});
   grp('hanging-garden-sign',()=>{const x=19.87,z=FRONT+6.78;for(const q of[x-1.66,x+1.66])b.box(q,1.93,z,.085,3.68,.085,C.iron,9);b.beam([x-1.66,3.55,z],[x+1.66,3.55,z],.045,C.iron,9);for(const side of[-1,1]){spiral(x+side*.92,3.68,z,.49,.19,side,.92);spiral(x+side*.31,3.91,z,.22,.19,-side,1.1);}curve([[x-.34,3.94,z],[x,4.28,z],[x+.34,3.94,z]],.022);const outline=[[-1.30,.40],[-.94,.46],[-.83,.67],[-.42,.64],[0,.74],[.42,.64],[.83,.67],[.94,.46],[1.30,.40],[1.25,-.13],[1.12,-.42],[.70,-.48],[.38,-.64],[-.38,-.64],[-.70,-.48],[-1.12,-.42],[-1.25,-.13]].map(([u,y])=>[u+x,y+2.54]);mesh('shaped-wood-plaque',profile(outline,z-.045,z+.045),'#a58b66');curve([...outline,outline[0]].map(([u,y])=>[u,y,z+.065]),.025);for(const q of[x-.89,x+.89])b.beam([q,3.12,z],[q,3.55,z],.018,C.iron,9);letters('garden-name','松林餐厅',x,2.76,z+.10,2.30,.58,'#5d5545');paintSign('garden-english',c=>{c.fillStyle='#5d5545';c.textAlign='center';c.textBaseline='middle';c.font='500 80px Arial';c.fillText('SONG LIN RESTAURANT',256,67,445);},x,2.29,z+.11,2.20,.35);});
   grp('right-planting-strip',()=>{b.box(21.48,.23,FRONT+3.96,.68,.36,4.65,C.stone,24);for(let k=0;k<8;k++)b.sphere(21.48,.86,FRONT+2.02+k*.55,.49,.61,.44,C.green,3,0,true);});
  });}finally{b.e.add=emit;}
  return{strategy:'building054-v46',floorsFitted:1,sourceEnvelopePreserved:true,placementSource:'user-2026-09-12-original-osm-gap',shopFrontFitted:FRONT*SZ,openForecourt:true,blueShelters:2,shelterObservationsVerified:true,doorDirectionVerified:true,internalPartitionVerified:false,allFacadesVerified:false,heightMeasured:false};
 }
 reg('Building054',{id:ID,render,world,local,W,D,I,H,FRONT,ENTRY,GATE,sheds,SH,profile,SX,SZ});
}

/* --- 055 Building 43 --- */
{
 const ID='way/444894330',O=[-302.201,629.865],R=Math.atan2(1.554,48.688),X=ctx(O,R),{world,local}=X,W=48.72,D=29.04,BASE=.72,TOP=15.82,EAVE=16.08,RISE=2.15;
 const C={brick:'#99988f',band:'#a9a99d',white:'#dddcd0',frame:'#d8dcd4',glass:'#5a7779',dark:'#545c5b',stone:'#a8a296',roof:'#8a8d80',tile:'#919589',rail:'#b8c1bd'},levels=[BASE,4.42,7.27,10.12,12.97,TOP];
 function roofPoint(side,q,t){const hx=W/2,hz=D/2;return side%2?[hx+(side===1?1:-1)*(hx-hz*t),EAVE+RISE*t,hz+q*hz*(1-t)]:[hx+q*(hx-hz*t),EAVE+RISE*t,hz+(side===0?-1:1)*hz*(1-t)];}
 function render(b,f,add){
  const id=f.properties.pickId;b.id=id;const grp=(name,fn)=>group(b,'055',name,fn),vertex=p=>{const w=world(p[0],p[2]);return[w[0],p[1],w[1]];},roof=new G.Geometry(),tiles=new G.Geometry();
  for(let s=0;s<4;s++){roof.quad(...[roofPoint(s,-1,0),roofPoint(s,1,0),roofPoint(s,1,1),roofPoint(s,-1,1)].map(vertex));const across=s%2?D/2:W/2,inside=s%2?0:(W-D)/2;for(let u=-across+.14;u<across-.1;u+=.34){const end=Math.min(.999,(across-Math.abs(u)-.06)/(across-inside));if(end<=0)continue;const at=(offset,t)=>{const q=(u+offset)/(across+(inside-across)*t),p=roofPoint(s,q,t);p[1]+=.025+.025*Math.sqrt(Math.max(0,1-offset*offset/.0036));return vertex(p);};for(let k=0;k<4;k++){const a=-.06+k*.03,c=a+.03;tiles.quad(at(a,0),at(c,0),at(c,end),at(a,end));}}}
  tiles.detailWidth=.05;add('055-own-hip-roof',roof,C.roof,25,id);add('055-own-hip-tiles',tiles,C.tile,25,id);
  b.local(O[0],0,O[1],R,()=>{
   grp('plinth',()=>b.box(W/2,BASE/2,D/2,W-1.0,BASE,D-1.0,C.stone,24));
   const textSign=(key,text,x,y,z,w,h)=>{const old=b.e.add;b.e.add=function(k,g,m,c,p,uv){return old.call(this,k,g,m,c,p,uv&&[uv[0]+8/4096,uv[1]+8/4096,uv[2]-16/4096,uv[3]-16/4096]);};try{b.sign('055-'+key,x,y,z,w,h,0,true);}finally{b.e.add=old;}const uv=b.signs.get('055-'+key+'_true');if(!uv)return;b.ctx.save();b.ctx.translate(uv[0]*4096,(1-uv[1]-uv[3])*4096);b.ctx.clearRect(0,0,512,128);b.ctx.fillStyle='#343834';b.ctx.textAlign='center';b.ctx.textBaseline='middle';b.ctx.font='600 82px "Songti SC",serif';if(key==='number43'){b.ctx.translate(256,67);b.ctx.scale(3.8,1);b.ctx.fillText(text,0,0,120);}else if(key==='icbc-2018'){const c=b.ctx;c.save();c.translate(77,65);c.scale(.46,1);c.font='700 90px Arial';c.fillText('ICBC',0,0);c.restore();c.save();c.translate(340,65);c.scale(.50,1);c.font='600 90px "Songti SC",serif';c.fillText('中国工商银行',0,0);c.restore();c.strokeStyle='#a53230';c.lineWidth=3.8;c.beginPath();c.ellipse(166,64,20,48,0,0,Math.PI*2);c.stroke();c.lineWidth=3;c.strokeRect(155,40,22,48);c.beginPath();c.moveTo(155,52);c.lineTo(164,52);c.lineTo(164,77);c.lineTo(155,77);c.moveTo(177,52);c.lineTo(168,52);c.lineTo(168,77);c.lineTo(177,77);c.stroke();}else b.ctx.fillText(text,256,67,480);b.ctx.restore();};
   for(let side=0;side<4;side++){const width=side%2?D-1.10:W-1.10,x=side===1?W-.55:side===3?.55:W/2,z=side===0?.55:side===2?D-.55:D/2,rot=[Math.PI,Math.PI/2,0,-Math.PI/2][side];
    b.local(x,0,z,rot,()=>grp('face-'+side,()=>{
     const panel=(a,c,lo,hi)=>{if(c>a&&hi>lo)b.box((a+c)/2,(lo+hi)/2,-.035,c-a,hi-lo,.12,C.brick,30);};
     for(let fl=0;fl<5;fl++){const lo=levels[fl],hi=levels[fl+1],count=side%2?6:12,spacing=(width-3.15)/count;
      let openings=Array.from({length:count},(_,i)=>({x:(i-(count-1)/2)*spacing,w:side%2?1.9:2.18,lo:lo+(fl===0?.80:.72),hi:hi-(fl===0?.48:.42)}));
      if(fl===0&&side===0)openings=openings.filter(q=>Math.abs(q.x)>6.1).concat({x:0,w:10.4,lo:BASE,hi:3.65,door:true,bank:true});
      if(fl===0&&side===1)openings=openings.filter(q=>Math.abs(q.x)>4.1).concat({x:0,w:4.35,lo:BASE,hi:3.80,door:true});
      if(fl===0&&side===2)openings=openings.filter(q=>Math.abs(q.x)>3.1).concat({x:0,w:3.5,lo:BASE,hi:3.60,door:true});
      openings.sort((a,c)=>a.x-c.x);let cursor=-width/2;
      for(const q of openings){const a=q.x-q.w/2,c=q.x+q.w/2,h=q.hi-q.lo,y=(q.hi+q.lo)/2;panel(cursor,a,lo,hi);panel(a,c,lo,q.lo);panel(a,c,q.hi,hi);const frame=q.door&&side===1?C.dark:C.frame;grp('opening-'+fl,()=>{b.box(q.x,y,-.13,q.w-.12,h-.12,.04,C.glass,5);for(const u of[a,c])b.box(u,y,0,q.bank?.14:.085,h,.24,frame,24);for(const v of[q.lo,q.hi])b.box(q.x,v,0,q.w,.085,.24,frame,24);if(q.bank)grp('bank-transom',()=>b.box(q.x,q.hi-.24,-.06,q.w-.08,.075,.10,C.frame,24));const cols=q.bank?8:q.door?4:2;for(let i=1;i<cols;i++)b.box(a+q.w*i/cols,y,-.06,q.bank?.12:.065,h-.08,.10,frame,24);b.box(q.x,q.door?1.82:q.hi-.62,-.06,q.w-.08,.065,.10,frame,24);if(!q.door){b.box(q.x,q.lo-.06,.10,q.w+.22,.12,.38,C.white,24);if(fl>0&&(side%2||Math.abs(q.x)>7.8))b.box(q.x,lo+.34,.015,q.w+.40,.70,.22,C.white,24);}});cursor=c;}
      panel(cursor,width/2,lo,hi);if(fl>0)for(const dy of[-.12,.06])b.box(0,lo+dy,.045,width,.07,.10,C.band,30);
     }
     b.box(0,TOP+.05,.10,width+.25,.18,.50,C.white,24);b.box(0,EAVE-.05,.19,width+.54,.12,.74,C.dark,24);
     if(side===0)grp('north-bank-2018',()=>{b.box(0,4.27,.34,11.15,1.50,.36,C.white,24);b.box(0,3.65,.535,10.55,.05,.045,'#a83935',24);textSign('icbc-2018','ICBC　中国工商银行',0,4.30,.535,10.40,1.03);grp('bank-landing-bridge',()=>b.box(0,BASE/2,.16,10.6,BASE,.64,C.stone,24));for(let k=0;k<3;k++){const h=BASE-k*.24;b.box(0,h/2,.64+k*.34,10.6,h,.36,C.stone,24);}b.sphere(0,6.07,.20,.32,.24,.07,C.white,24,0,true);textSign('number43','43',0,6.08,.29,.50,.35);});
     if(side===2)grp('south-entry-position-fitted',()=>{for(let k=0;k<4;k++){const h=BASE-k*.18;b.box(0,h/2,.33+k*.34,4.1,h,.35,C.stone,24);}});
     if(side===1)grp('east-entry-photo-association-provisional',()=>{b.box(0,4.20,1.02,7.55,.30,2.55,C.dark,24);b.box(0,4.015,1.02,7.20,.06,2.30,'#858c87',24);b.box(.40,BASE/2,.83,6.4,BASE,1.64,C.stone,24);for(let k=0;k<4;k++){const h=BASE-k*.18;b.box(-.35,h/2,1.78+k*.34,5.6,h,.35,C.stone,24);}const ramp=(x0,x1,z0,z1,h0,h1)=>{const g=new G.Geometry();g.quad([x0,h0,z0],[x1,h1,z0],[x1,h1,z1],[x0,h0,z1]);g.quad([x0,0,z0],[x1,0,z0],[x1,h1,z0],[x0,h0,z0]);g.quad([x1,0,z1],[x0,0,z1],[x0,h0,z1],[x1,h1,z1]);b.mesh('055-ramp-'+x0+'-'+z0,g,0,0,0,1,1,1,C.stone,24);};ramp(3.3,9.3,.20,1.50,.72,.36);ramp(3.3,9.3,1.96,3.26,0,.36);b.box(9.94,.18,1.73,1.28,.36,3.06,C.stone,24);const rail=points=>{for(let i=0;i<points.length-1;i++){const a=points[i],c=points[i+1],steps=Math.ceil(Math.hypot(c[0]-a[0],c[2]-a[2])/.55);b.beam(a.map((v,k)=>k===1?v+1.0:v),c.map((v,k)=>k===1?v+1.0:v),.022,C.rail,9);for(let j=0;j<=steps;j++){const p=a.map((v,k)=>v+(c[k]-v)*j/steps);b.beam(p,[p[0],p[1]+1,p[2]],.017,C.rail,9);}}};rail([[3.3,.72,.20],[9.3,.36,.20],[10.56,.36,.20],[10.56,.36,3.26],[9.3,.36,3.26],[3.3,0,3.26]]);rail([[3.3,.72,1.50],[9.3,.36,1.50]]);rail([[3.3,0,1.96],[9.3,.36,1.96]]);});
    }));
   }
   grp('roof-ridges',()=>{b.box(W/2,EAVE+RISE+.075,D/2,W-D,.15,.25,C.tile,25);for(let s=0;s<4;s++){const a=roofPoint(s,1,0),c=roofPoint(s,1,1);a[1]+=.065;c[1]+=.065;b.beam(a,c,.075,C.tile,25);}});
   grp('satellite-small-vents-fitted',()=>{for(const[x,z]of[[17.2,6.4],[31.0,6.4],[6.5,18.5],[18.0,24.0],[31.0,24.0],[42.2,18.5]]){const y=EAVE+RISE*Math.min(x,W-x,z,D-z)/(D/2);b.box(x,y+.32,z,.40,.65,.42,C.dark,24);b.box(x,y+.65,z,.60,.08,.62,C.white,24);}});
  });
  return{strategy:'building055-v46',aboveGroundFloors:5,documentedBasements:3,wholeFacadeVerified:false,floorDistributionVerified:false,heightMeasured:false,eastEntryPhotoConfirmed:false,northBankHistorical:true,sourceOutlinePreserved:true};
 }
 reg('Building055',{id:ID,render,world,local,W,D,BASE,TOP,EAVE,RISE,levels,roofPoint});
}

/* --- 061 --- */
{
 const ID='way/445016206',O=[-374.240,133.408],R=Math.atan2(2.909,48.348),X=ctx(O,R),{world,local}=X,W=Math.hypot(48.348,2.909),D=12.102;
 const H={base:.28,level:3.08,wall:15.68,parapet:16.12,eave:15.80,ridge:16.95,top:17.02},C={brick:'#977a69',band:'#c4c4b3',edge:'#d5d6c9',joint:'#acb3a5',glass:'#788d8e',frame:'#d6ded6',metal:'#adbaae',roof:'#9db0bc',rib:'#b5c5ce',base:'#a6ada0'};
 const join=[local([-367.800,145.144])[0],local([-356.612,144.478])[0]],entryX=W*.52;
 function entranceApproach(road){
  if(!road||road.geometry.type!=='LineString')return null;
  const ribbon=G.ribbon(road.geometry.coordinates,road.properties.width,.12).v.slice(-48),a=[ribbon[40],ribbon[42]],c=[ribbon[16],ribbon[18]],dx=c[0]-a[0],dz=c[1]-a[1],len=Math.hypot(dx,dz);
  if(!len||!Number.isFinite(len))return null;
  const v=[dx/len,dz/len],front=[world(entryX-2.88,D+3.06),world(entryX+2.88,D+3.06)],edge=front.map(p=>{const t=(p[0]-a[0])*v[0]+(p[1]-a[1])*v[1];return[a[0]+v[0]*t,a[1]+v[1]*t];});
  return{front,edge,outline:[front[0],front[1],edge[1],edge[0],front[0]]};
 }
 const roofY=(x,z)=>H.eave+(H.ridge-H.eave)*Math.max(0,Math.min(1,(x-.24)/(D/2-.24),(W-.24-x)/(D/2-.24),(z-.24)/(D/2-.24),(D-.24-z)/(D/2-.24)));
 function render(b,f){
  b.id=f.properties.pickId;
  const grp=(name,fn)=>group(b,'061',name,fn),approach=entranceApproach(Y.CAMPUS?.features.find(q=>q.properties.id==='way/1160812191'));
  if(approach)grp('entrance-approach',()=>b.mesh('paving',F.surface({type:'Polygon',coordinates:[approach.outline]},.12),0,0,0,1,1,1,'#cbc7b7',7));
  function acDetail(){const g=new G.Geometry(),box=(cx,cy,cz,w,h,d)=>{const q=G.box();for(let i=0;i<q.v.length;i+=8)g.vertex([cx+q.v[i]*w,cy+q.v[i+1]*h,cz+q.v[i+2]*d],q.v.slice(i+3,i+6),q.v.slice(i+6,i+8));};for(let i=0;i<16;i++){const a=i*Math.PI/8,c=(i+1)*Math.PI/8;g.tri([-.12,0,.214],[-.12+Math.cos(a)*.21,Math.sin(a)*.21,.214],[-.12+Math.cos(c)*.21,Math.sin(c)*.21,.214]);}box(0,-.32,-.06,.60,.06,.38);box(.24,0,.218,.08,.40,.016);return g;}
  const ac=(x,y)=>grp('air-conditioner',()=>{b.box(x,y,.30,.76,.60,.42,C.frame,24);b.mesh('detail',b.geo('061-ac-detail',acDetail),x,y,.30,1,1,1,'#5c6b66',9);});
  function face(name,x,z,rot,width,count){b.local(x,0,z,rot,()=>grp(name,()=>{
   const stride=width/count,ww=Math.min(2.02,stride-.84),positions=Array.from({length:count},(_,i)=>-width/2+(i+.5)*stride),entryU=entryX-x,entryA=entryU-2.67,entryB=entryU+2.67;
   const plain=(a,c,lo,hi,color,mat)=>{if(c-a>.001&&hi-lo>.001)b.box((a+c)/2,(lo+hi)/2,-.115,c-a,hi-lo,.23,color,mat);};
   const wall=(a,c,lo,hi,color,mat=24)=>{if(name==='south-courtyard'&&a<entryB&&c>entryA&&lo<3.70){plain(a,Math.min(c,entryA),lo,hi,color,mat);plain(Math.max(a,entryB),c,lo,hi,color,mat);plain(Math.max(a,entryA),Math.min(c,entryB),Math.max(lo,3.70),hi,color,mat);}else plain(a,c,lo,hi,color,mat);};
   wall(-width/2,width/2,.03,H.base,C.base,10);
   for(let fl=0;fl<5;fl++){const lo=H.base+fl*H.level,hi=lo+H.level,bottom=lo+.72,top=bottom+1.99;let cursor=-width/2;
    wall(-width/2,width/2,lo,bottom-.04,C.band);wall(-width/2,width/2,top+.04,hi,C.band);
    for(const u of positions){const a=u-ww/2,c=u+ww/2;wall(cursor,a,bottom-.04,top+.04,C.brick,30);if(fl===0&&name==='south-courtyard'&&a<entryB&&c>entryA){wall(a,c,bottom-.04,top+.04,C.brick,30);cursor=c;continue;}
     grp('window-'+fl,()=>{b.box(u,(bottom+top)/2,-.125,ww-.11,top-bottom-.11,.032,C.glass,5);for(const q of[a,c])b.box(q,(bottom+top)/2,-.017,.067,top-bottom,.18,C.frame,9);for(const y of[bottom,top])b.box(u,y,-.017,ww,.067,.18,C.frame,9);const trans=top-.51;b.box(u,trans,-.005,ww-.08,.052,.13,C.frame,9);b.box(u-.17,(bottom+trans)/2,-.005,.055,trans-bottom,.13,C.frame,9);b.box(u,(trans+top)/2,-.005,.052,top-trans,.13,C.frame,9);b.box(u,bottom-.09,.065,ww+.18,.12,.34,C.edge,24);if(fl===0){for(let k=0;k<=12;k++)b.box(a+.04+k*(ww-.08)/12,(bottom+top)/2,.11,.023,top-bottom,.027,C.metal,9);for(const y of[bottom+.07,top-.07])b.box(u,y,.115,ww,.028,.038,C.metal,9);}});cursor=c;}
    wall(cursor,width/2,bottom-.04,top+.04,C.brick,30);
    if(fl===0&&name==='south-courtyard'){wall(-width/2,entryA,lo,lo+.14,C.edge);wall(entryB,width/2,lo,lo+.14,C.edge);}else b.box(0,lo+.07,.018,width,.14,.28,C.edge,24);
    for(let k=0;k<=count;k++){const u=-width/2+k*stride;if(name==='south-courtyard'&&fl<2&&u>entryA&&u<entryB)continue;b.box(u,lo+.43,.009,.018,.68,.016,C.joint,24);}
    if(name==='south-courtyard')for(let k=0;k<count-1;k+=2){const u=(positions[k]+positions[k+1])/2;if(fl===0&&Math.abs(u-entryU)<3.2)continue;ac(u,bottom+.45);ac(u,bottom+1.18);}
    else if(name==='north-fitted')for(let k=0;k<count-1;k+=2)ac((positions[k]+positions[k+1])/2,bottom+.78);
   }
   for(const u of[-width/2+.13,width/2-.13])b.box(u,(H.base+H.wall)/2,.035,.25,H.wall-H.base,.30,C.band,24);
   b.box(0,H.wall-.13,.11,width+.09,.25,.46,C.band,24);b.box(0,H.parapet+.04,.08,width+.15,.12,.44,C.edge,24);
   for(let u=-width/2+.8;u<width/2;u+=stride*2){b.box(u,H.wall-.30,.22,.14,.32,.36,C.joint,24);if((name==='south-courtyard'||name==='north-fitted')&&!(name==='south-courtyard'&&Math.abs(u+.17-entryU)<3.2)){if(name==='south-courtyard')grp('round-drainpipe',()=>{const axis=u-.8+(Math.abs(u-.8+width/2)<1e-6?.34:0);b.cyl(axis,.30,.31,.045,H.wall-.30,C.frame,20,1,9);for(const y of[.72,6.2,11.7]){b.cyl(axis,y,.31,.060,.035,C.metal,20,1,9);b.box(axis,y+.0175,.16,.055,.035,.34,C.metal,9);}});else b.box(u+.17,(H.wall+.30)/2,.31,.036,H.wall-.30,.036,C.frame,9);}}
  }));}
  function roof(){const a=.24,c=W-.24,n=.24,s=D-.24,m=D/2,cut=D/2,polys=[[[a,n],[c,n],[W-cut,m],[cut,m]],[[cut,m],[W-cut,m],[c,s],[a,s]],[[a,n],[cut,m],[a,s]],[[W-cut,m],[c,n],[c,s]]],ph=H.parapet-H.wall;
   b.box(W/2,H.wall-.02,D/2,W,.10,D,C.band,24);b.box(W/2,H.wall+ph/2,.13,W,ph,.26,C.band,24);b.box(W/2,H.wall+ph/2,D-.13,W,ph,.26,C.band,24);b.box(.13,H.wall+ph/2,D/2,.26,ph,D,C.band,24);b.box(W-.13,H.wall+ph/2,D/2,.26,ph,D,C.band,24);
   b.box(W/2,H.parapet+.05,.13,W+.12,.10,.34,C.edge,24);b.box(W/2,H.parapet+.05,D-.13,W+.12,.10,.34,C.edge,24);b.box(.13,H.parapet+.05,D/2,.34,.10,D+.12,C.edge,24);b.box(W-.13,H.parapet+.05,D/2,.34,.10,D+.12,C.edge,24);
   for(let side=0;side<4;side++){const p=polys[side],axis=side<2?0:1,g=new G.Geometry(),rib=new G.Geometry(),emit=(g,p,dy)=>{for(let k=1;k<p.length-1;k++)g.tri(...[p[0],p[k],p[k+1]].map(q=>[q[0],roofY(...q)+dy,q[1]]));};emit(g,p,0);b.mesh('hip-surface-'+side,g,0,0,0,1,1,1,C.roof,25);const lo=Math.min(...p.map(q=>q[axis])),hi=Math.max(...p.map(q=>q[axis]));for(let t=lo+.25;t<hi;t+=.55){const q=clip(clip(p,axis,t-.02,true),axis,t+.02,false);if(q.length>=3)emit(rib,q,.022);}rib.detailWidth=.04;b.mesh('hip-ribs-'+side,rib,0,0,0,1,1,1,C.rib,25);}
   b.box(W/2,H.ridge+.04,m,W-D+.08,.09,.18,C.rib,25);for(const[p,q]of[[[a,n],[D/2,m]],[[a,s],[D/2,m]],[[c,n],[W-D/2,m]],[[c,s],[W-D/2,m]]])b.beam([p[0],roofY(...p)+.03,p[1]],[q[0],roofY(...q)+.03,q[1]],.04,C.rib,25);
  }
  b.local(O[0],0,O[1],R,()=>{
   face('south-west',join[0]/2,D,0,join[0],2);face('south-courtyard',(join[1]+W)/2,D,0,W-join[1],10);face('north-fitted',W/2,0,Math.PI,W,16);face('east-fitted',W,D/2,Math.PI/2,D,4);face('west-fitted',0,D/2,-Math.PI/2,D,4);
   grp('shared-south-wall',()=>b.box((join[0]+join[1])/2,(H.eave+H.base)/2,D-.115,join[1]-join[0],H.eave-H.base,.23,C.band,24));
   b.local(entryX,0,D,0,()=>{grp('entrance',()=>Y.Entrance061.render(b));grp('porch-ceiling-light',()=>{const ceiling=Y.Entrance061.dimensions.canopyBottom;b.cyl(0,ceiling-.035,.94,.17,.04,'#c8cec4',24,1,9);b.sphere(0,ceiling-.035,.94,.15,.025,.15,'#ececda',24);});});
   grp('roof',roof);
  });
  return{strategy:'building061-v46',floors:5,ownNorthernWing:true,southFacadePartlyPhotographed:true,entrancePlacementFitted:true,balconyStack:false,fullFacadeVerified:false,entranceDirectionVerified:false,heightMeasured:false,roofJunctionVerified:false};
 }
 reg('Building061',{id:ID,render:(b,f)=>render(b,f),W,D,H,world,local,join,entryX,roofY,entranceApproach});
}

/* --- 062 Yannan Dining --- */
{
 const ID='way/446944417',O=[-5.731,297.939],R=Math.atan2(.911,30.925),X=ctx(O,R),{world,local}=X,W=Math.hypot(.911,30.925),D=22.62;
 const H={base:.45,mezzanine:3.62,wall:7.32,deck:7.38,parapet:7.75,skylight:7.82,top:8.16},C={brick:'#a8aea7',stone:'#c9c7ba',panel:'#a9b2b1',joint:'#515d5c',metal:'#b6c1ba',frame:'#7e8c89',glass:'#5c7c79',roof:'#929b91',white:'#d1d2c5',floor:'#939c96',wood:'#b99d6e',dark:'#424e48',gold:'#bbae82'};
 const atrium={x0:9,x1:26,z0:5.2,z1:18.3},rect=(x0,z0,x1,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1],[x0,z0]];
 function stairSideWeb(){const g=new G.Geometry(),n=22,run=10.2,rise=(H.mezzanine-H.base)/n,half=.045,lower=z=>Math.max(H.base,H.base+z/run*(H.mezzanine-H.base)-.55);for(let i=0;i<n;i++){const z0=i*run/n,z1=(i+1)*run/n,top=H.base+(i+1)*rise-.12,lo0=lower(z0),lo1=lower(z1);for(const x of[-half,half])g.quad([x,lo0,z0],[x,lo1,z1],[x,top,z1],[x,top,z0]);g.quad([-half,lo0,z0],[half,lo0,z0],[half,lo1,z1],[-half,lo1,z1]);g.quad([-half,top,z0],[-half,top,z1],[half,top,z1],[half,top,z0]);const previous=i?H.base+i*rise-.12:lo0;g.quad([-half,previous,z0],[half,previous,z0],[half,top,z0],[-half,top,z0]);if(i===n-1)g.quad([-half,lo1,z1],[-half,top,z1],[half,top,z1],[half,lo1,z1]);}return g;}
 function render(b,f){
  b.id=f.properties.pickId;let clearPane=0;const grp=(name,fn)=>group(b,'062',name,fn),mesh=(key,g,col,mat=24)=>b.mesh('062-'+key,g,0,0,0,1,1,1,col,mat),a=atrium,ring=f.geometry.coordinates[0].map(local),cut=rect(a.x0,a.z0,a.x1,a.z1),roof={type:'Polygon',coordinates:[ring,cut]};
  function lettering(slot,words,x,y,z,w,h,vertical=false){const key='062-sign-'+slot,px=512+slot*512,py=3584,uv=[px/4096,1-(py+512)/4096,512/4096,512/4096];if(!b.signs.has(key)){b.signs.set(key,uv);const paint=()=>{const c=b.ctx;c.save();c.translate(px,py);c.clearRect(0,0,512,512);c.fillStyle=C.gold;c.textAlign='center';c.textBaseline='middle';if(vertical){c.save();c.scale(h/w,1);c.font='600 102px "Kaiti SC","Songti SC",serif';[...words].forEach((q,i)=>c.fillText(q,220/(h/w),61+i*118));c.restore();c.font='26px Arial';[...'YANNANMEISHI'].forEach((q,i)=>c.fillText(q,363,58+i*35));}else{c.scale(1,w/h);c.font='600 98px "Kaiti SC","Songti SC",serif';c.fillText(words,256,78,500);c.font='43px Arial';c.fillText('YAN NAN MEI SHI',256,160,488);}c.restore();};if(b.e.setAtlas){const old=b.e.setAtlas;b.e.setAtlas=function(canvas){this.setAtlas=old;const result=old.call(this,canvas);const pixels=canvas.getContext('2d').getImageData(px/2,py/2,256,256).data;for(let i=3;i<pixels.length;i+=4)if(pixels[i])throw Error('062 label slot occupied');paint();if(this.gl)this.setAtlas(canvas);return result;};}else paint();}grp('lettering',()=>b.mesh('plane',b.geo('plane',G.plane),x,y,z,w,h,1,'#ffffff',8,0,0,uv));}
  function glass(x,lo,hi,z,w,door=false){const cy=(lo+hi)/2;b.mesh('062-clear-pane-'+clearPane++,b.geo('plane',G.plane),x,cy,z-.055,w,hi-lo,1,C.glass,44);for(const xx of[x-w/2,x+w/2])b.box(xx,cy,z,.075,hi-lo+.09,.095,C.frame,29);for(const yy of[lo,hi])b.box(x,yy,z,w+.08,.075,.095,C.frame,29);b.box(x,cy,z,.045,hi-lo,.075,C.frame,29);if(door){for(const xx of[x-.12,x+.12]){b.beam([xx,1.08,z+.14],[xx,1.96,z+.14],.02,C.metal,9);for(const yy of[1.16,1.90])b.beam([xx,yy,z],[xx,yy,z+.14],.018,C.metal,9);}b.box(x,1.52,z+.015,w,.075,.015,'#b4beb6',24);}else b.box(x,hi-.47,z,w,.05,.075,C.frame,29);}
  function vestibule(side,cx,width,depth){grp(side+'-vestibule',()=>{const hw=width/2;b.box(cx,H.base/2,depth/2,width+.44,H.base,depth+.28,C.stone,21);for(let k=0;k<3;k++)b.box(cx,(.45-.15*k)/2,depth+.28+k*.34,width+.46,.45-.15*k,.35,C.stone,21);const count=side==='east'?3:2,step=(width-.65)/count;for(let k=0;k<count;k++)glass(cx+(k-(count-1)/2)*step,.45,3.18,depth,step-.14,true);for(const dx of[-hw,hw]){b.box(cx+dx,2.23,depth,.24,3.56,.22,C.panel,24);b.local(cx+dx,0,depth/2,Math.PI/2,()=>glass(0,.52,3.18,0,depth-.28));for(const yy of[1.26,2.55])b.box(cx+dx,yy,depth+.12,.245,.018,.015,C.joint,24);}b.box(cx,3.64,depth,width+.34,.89,.30,C.panel,24);b.box(cx,4.105,depth/2,width+.43,.13,depth+.52,C.roof,25);for(let k=0;k<=Math.ceil(width/1.1);k++)b.box(cx-hw+width*k/Math.ceil(width/1.1),3.65,depth+.158,.022,.87,.012,C.joint,24);for(const yy of[3.23,3.96])b.box(cx,yy,depth+.17,width+.36,.025,.022,C.joint,24);for(const dx of[-hw-.20,hw+.20]){const z0=depth+.12,z1=depth+1.08;b.beam([cx+dx,1.42,z0],[cx+dx,1.0,z1],.023,C.metal,9);for(const[z,y]of[[z0,.45],[z1,.15]])b.beam([cx+dx,y,z],[cx+dx,y+.98,z],.022,C.metal,9);}if(side==='north')lettering(0,'燕南美食',cx,4.96,depth+.17,width*.94,2.45);});}
  b.local(O[0],0,O[1],R,()=>{
   grp('floor',()=>{mesh('ground-floor',F.surface({type:'Polygon',coordinates:[ring]},H.base),C.floor,21);mesh('base-perimeter',F.walls({type:'Polygon',coordinates:[ring]},0,H.base),C.stone,24);});
   grp('mezzanine',()=>{mesh('mezzanine-deck',F.surface(roof,H.mezzanine),C.white);mesh('mezzanine-soffit',F.surface(roof,H.mezzanine-.22),C.white);mesh('mezzanine-inner-edge',F.walls({type:'Polygon',coordinates:[cut]},H.mezzanine-.22,H.mezzanine),C.white);});
   grp('roof-deck',()=>{mesh('roof-deck-holed',F.surface(roof,H.deck),C.roof,25);mesh('roof-soffit-holed',F.surface(roof,H.deck-.22),C.white);});
   const corners=[[0,0],[W,0],[31.426,22.62],[.716,22.393]],names=['north','east','south','west'];
   for(let side=0;side<4;side++){const p=corners[side],q=corners[(side+1)%4],dx=q[0]-p[0],dz=q[1]-p[1],length=Math.hypot(dx,dz),rot=Math.atan2(dz,-dx),ox=(p[0]+q[0])/2,oz=(p[1]+q[1])/2;
    b.local(ox,0,oz,rot,()=>grp('face-'+names[side],()=>{
     const openings=[],entryX=side===0?W/2-5.35:-2.7,entryW=side===0?6.20:10.65;
     if(side<2){openings.push({x:entryX,w:entryW,lo:H.base,hi:3.22,door:true});if(side===0){for(const x of[-12.5,-8.0,-3.5,1.0,5.5,10.0])for(const[lo,hi]of[[.96,3.08],[4.49,6.69]])if(!(lo<4&&Math.abs(x-entryX)<entryW/2+1.15))openings.push({x,w:2.13,lo,hi});}else for(const x of[entryX-3.9,entryX,entryX+3.9])openings.push({x,w:2.06,lo:4.49,hi:6.67});}else{for(let k=0;k<(side===2?6:4);k++){const x=-length/2+3.1+k*(length-6.2)/((side===2?6:4)-1);openings.push({x,w:1.8,lo:4.5,hi:6.4});}if(side===3)openings.push({x:2.5,w:1.85,lo:H.base,hi:2.8,door:true});}
     const bands=[H.base,...openings.flatMap(o=>[o.lo,o.hi]),H.wall].filter((v,i,a)=>a.indexOf(v)===i).sort((a,b)=>a-b);
     const panel=(l,r,lo,hi)=>{if(r-l>1e-5){b.box((l+r)/2,(lo+hi)/2,-.16,r-l,hi-lo,.30,C.brick,30);grp('interior-plaster',()=>b.box((l+r)/2,(lo+hi)/2,-.326,r-l,hi-lo,.02,C.white,24));}};
     for(let j=1;j<bands.length;j++){const lo=bands[j-1],hi=bands[j],active=openings.filter(o=>o.lo<=lo+.001&&o.hi>=hi-.001).sort((a,b)=>a.x-b.x);let cursor=-length/2;for(const o of active){panel(cursor,o.x-o.w/2,lo,hi);cursor=o.x+o.w/2;}panel(cursor,length/2,lo,hi);}
     for(const o of openings)grp('glazing',()=>glass(o.x,o.lo,o.hi,.025,o.w,!!o.door));
     b.box(0,.33,-.025,length,.66,.36,C.stone,24);b.box(0,7.47,-.02,length+.12,.30,.42,C.stone,24);b.box(0,7.655,-.02,length+.16,.075,.48,C.roof,25);
     for(const x of[-length/2+.16,length/2-.16])b.box(x,3.9,.015,.32,6.6,.35,C.stone,24);
     if(side===0)for(const x of[-10.25,-5.75,-1.25,3.25,7.75])b.box(x,3.9,.025,.29,6.6,.34,C.stone,24);
     if(side===1){for(const x of[entryX-entryW/2-.38,entryX+entryW/2+.38])b.box(x,3.76,.24,.70,6.46,.50,C.stone,24);b.box(entryX,6.98,.24,entryW+1.45,.40,.50,C.stone,24);for(const x of[4.3,8.0]){b.box(x,6.64,.04,1.22,.56,.09,C.frame,29);for(let i=0;i<6;i++)b.box(x,6.41+i*.085,.10,1.11,.038,.055,C.panel,29);}lettering(1,'燕南美食',8.37,5.0,.19,1.43,3.3,true);}
     if(side<2)vestibule(names[side],entryX,entryW-.15,side===0?2.65:1.9);
     b.beam([-length/2,7.98,-.03],[length/2,7.98,-.03],.012,C.metal,9);for(let x=-length/2+.3;x<length/2;x+=3.1)b.beam([x,7.7,-.03],[x,7.99,-.03],.012,C.metal,9);
     if(side===0||side===1)b.box(length/2-.24,3.85,.21,.08,7.1,.10,C.metal,29);
    }));
   }
   grp('skylight',()=>{for(const x of[a.x0,a.x1]){b.box(x,7.45,(a.z0+a.z1)/2,.32,.73,a.z1-a.z0+.3,C.white);b.box(x,7.84,(a.z0+a.z1)/2,.28,.10,a.z1-a.z0+.4,C.frame,29);}for(const z of[a.z0,a.z1]){b.box((a.x0+a.x1)/2,7.45,z,a.x1-a.x0,.73,.32,C.white);b.box((a.x0+a.x1)/2,7.84,z,a.x1-a.x0+.35,.10,.28,C.frame,29);}const nx=6,nz=4,sx=(a.x1-a.x0)/nx,sz=(a.z1-a.z0)/nz;for(let i=0;i<=nx;i++)b.box(a.x0+i*sx,7.64,(a.z0+a.z1)/2,.15,.31,a.z1-a.z0,C.frame,29);for(let j=0;j<=nz;j++)b.box((a.x0+a.x1)/2,7.71,a.z0+j*sz,a.x1-a.x0,.17,.13,C.frame,29);for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const x0=a.x0+i*sx+.09,x1=a.x0+(i+1)*sx-.09,z0=a.z0+j*sz+.08,z1=a.z0+(j+1)*sz-.08,open=(j===1&&(i===1||i===4)),rise=open?.27:0,g=new G.Geometry();g.quad([x0,7.78,z0],[x0,7.78+rise,z1],[x1,7.78+rise,z1],[x1,7.78,z0]);mesh((open?'skylight-open-vent-':'skylight-pane-')+i+'-'+j,g,C.glass,44);if(open){for(const x of[x0,x1])b.beam([x,7.78,z0],[x,8.05,z1],.027,C.frame,29);b.beam([x0,8.05,z1],[x1,8.05,z1],.027,C.frame,29);}}});
   grp('atrium-frame',()=>{for(const x of[a.x0,a.x1])for(const z of[a.z0,(a.z0+a.z1)/2,a.z1])b.box(x,3.93,z,.48,6.96,.54,C.white,24);for(const x of[a.x0,a.x1])b.box(x,6.92,(a.z0+a.z1)/2,.55,.78,a.z1-a.z0,C.white,24);for(const z of[a.z0,a.z1])b.box((a.x0+a.x1)/2,6.92,z,a.x1-a.x0,.78,.55,C.white,24);});
   grp('mezzanine-rail',()=>{for(const x of[a.x0,a.x1]){const g=new G.Geometry();g.quad([x,3.64,a.z0+.2],[x,4.70,a.z0+.2],[x,4.70,a.z1-.2],[x,3.64,a.z1-.2]);mesh('clear-rail-x-'+x,g,C.glass,44);b.beam([x,4.72,a.z0],[x,4.72,a.z1],.024,C.metal,9);}for(const z of[a.z0,a.z1]){const end=z===a.z1?22.5:a.x1,g=new G.Geometry();g.quad([a.x0,3.64,z],[end,3.64,z],[end,4.70,z],[a.x0,4.70,z]);mesh('clear-rail-z-'+z,g,C.glass,44);b.beam([a.x0,4.72,z],[end,4.72,z],.024,C.metal,9);}});
   grp('southeast-stair',()=>{const xStart=16.8,xLand=21.2,landW=1.7,n=11,width=1.42,z1=16.05,z2=17.52,midY=(H.base+H.mezzanine)*.5,run=xLand-xStart,rise1=(midY-H.base)/n,rise2=(H.mezzanine-midY)/n,stepX=run/n;for(let i=0;i<n;i++){const xc=xStart+(i+.5)*stepX,y1=H.base+(i+1)*rise1;b.box(xc,y1-.06,z1,stepX+.02,.12,width,C.wood,24);b.box(xc-.5*stepX,y1-rise1*.5,z1,.05,rise1,width,C.white,24);const xr=xLand-(i+.5)*stepX,y2=midY+(i+1)*rise2;b.box(xr,y2-.06,z2,stepX+.02,.12,width,C.wood,24);b.box(xr+.5*stepX,y2-rise2*.5,z2,.05,rise2,width,C.white,24);}b.box(xLand+landW*.5,midY-.08,(z1+z2)*.5,landW,.16,z2-z1+width,C.white,24);for(const dz of[-.55,.55])b.box(xLand+landW-.24,(H.base+midY)*.5,(z1+z2)*.5+dz,.22,midY-H.base,.22,C.white,24);const rail=(xA,yA,zA,xB,yB,zB)=>{const g=new G.Geometry();g.quad([xA,yA+1.02,zA],[xB,yB+1.02,zB],[xB,yB,zB],[xA,yA,zA]);mesh('stair-glass-'+Math.round(xA*10)+'-'+Math.round(zA*10),g,C.glass,44);b.beam([xA,yA+1.06,zA],[xB,yB+1.06,zB],.024,C.metal,9);};rail(xStart,H.base,z1-width*.5,xLand,midY,z1-width*.5);rail(xLand,midY,z2+width*.5,xStart,H.mezzanine,z2+width*.5);rail(xLand+landW,midY,z1-width*.5,xLand+landW,midY,z2+width*.5);});
   grp('perimeter-counter',()=>{for(let j=0;j<5;j++){const z=4.1+j*3.1;b.box(3.4,.99,z,4.6,1.08,2.6,C.dark,24);b.box(3.4,1.56,z,4.65,.09,2.67,C.metal,9);b.box(1.28,2.64,z,.35,.3,2.61,C.metal,9);}});
   grp('furniture',()=>{for(const x of[11.1,14.1,17.1,20.1])for(const z of[7.1,10.1,13.1,16.1]){if(z===16.1&&x>=16.5)continue;b.box(x,1.24,z,1.75,.10,1.13,C.wood,24);for(const dx of[-.65,.65]){for(const dz of[-.39,.39])b.box(x+dx,.83,z+dz,.055,.74,.055,C.dark,9);for(const dz of[-.95,.95]){b.box(x+dx,.93,z+dz,.50,.065,.47,C.wood,24);b.box(x+dx,1.22,z+dz+Math.sign(dz)*.21,.5,.48,.05,C.wood,24);for(const side of[-1,1])for(const back of[-.17,.17])b.box(x+dx+side*.19,.67,z+dz+back,.033,.48,.033,C.dark,9);}}}});
  });
  return{strategy:'building062-v46',floors:2,mezzanine:true,skylight:true,blueHistoricPortal:false,centralServingIsland:false,northAndEastDoors:true,allFacadesVerified:false,heightMeasured:false,entranceOffsetsMeasured:false,roofGridMeasured:false,sourceOutlinePreserved:true};
 }
 reg('Building062',{id:ID,render:(b,f)=>render(b,f),world,local,W,D,H,atrium,stairSideWeb});
}

/* --- 064 Library --- */
{
 const ID='way/628032101',O=[-82.065,41.549],R=Math.atan2(2.232,57.204),X=ctx(O,R),{world,local}=X,W=Math.hypot(57.204,2.232),D=24.724;
 const H={base:.58,level:3.42,wall:10.88,eave:11.52,ridge:16.60,top:17.28},ENTRY=27.65,C={brick:'#92978f',stone:'#c7c8b9',joint:'#aeb2a5',dark:'#444f48',frame:'#914636',glass:'#76918f',roof:'#81887c',tile:'#a1a594',red:'#973f32',green:'#355d4d',blue:'#38616a',gold:'#ae955f',metal:'#9da79d'};
 const bays=Array.from({length:12},(_,i)=>4+i*4.3),half=D/2+1.45,roofY=(x,z)=>{const t=Math.max(0,Math.min(1,(x+1.45)/half,(W+1.45-x)/half,(z+1.45)/half,(D+1.45-z)/half));return H.eave+(H.ridge-H.eave)*Math.pow(t,1.35)+.18*Math.pow(1-t,12);};
 function render(b,f){
  b.id=f.properties.pickId;const grp=(name,fn)=>group(b,'064',name,fn),mesh=(key,g,c,mat=24)=>b.mesh('064-'+key,g,0,0,0,1,1,1,c,mat);
  const diamond=(x,y,z,w,h)=>b.mesh('064-diamond',b.geo('064-diamond',()=>{const g=new G.Geometry();g.quad([-.5,0,0],[0,-.5,0],[.5,0,0],[0,.5,0]);return g;}),x,y,z,w,h,1,C.joint,24);
  const window=(x,lo,hi,w)=>{b.box(x,(lo+hi)/2,-.13,w-.1,hi-lo-.1,.035,C.glass,5);for(const xx of[x-w/2,x+w/2])b.box(xx,(lo+hi)/2,-.01,.10,hi-lo+.12,.23,C.frame,6);for(const y of[lo,hi,hi-.47])b.box(x,y,.005,w+.09,.09,.24,C.frame,6);for(const dx of[-w/4,0,w/4])b.box(x+dx,(lo+hi)/2,.013,.065,hi-lo,.17,C.frame,6);b.box(x,lo-.10,.02,w+.30,.13,.36,C.stone,24);};
  function face(name,x,z,rot,width,positions,south=false){b.local(x,0,z,rot,()=>grp('face-'+name,()=>{
   const openings=[];for(let fl=0;fl<3;fl++)for(const u of positions){if(south&&fl===0&&Math.abs(u-ENTRY)<3)continue;const lo=fl===0?1.12:fl===1?4.83:8.63,hi=fl===0?3.89:fl===1?7.18:10.28;openings.push({x:u,w:fl===2?2.78:2.87,lo,hi});}
   if(south)openings.push({x:ENTRY,w:5.20,lo:H.base,hi:4.02,door:true});
   const levels=[H.base,...openings.flatMap(q=>[q.lo,q.hi]),H.wall].filter((v,i,a)=>a.indexOf(v)===i).sort((a,b)=>a-b),wall=(a,c,lo,hi)=>{if(c-a>1e-5)b.box((a+c)/2,(lo+hi)/2,-.16,c-a,hi-lo,.32,C.brick,30);};
   for(let i=1;i<levels.length;i++){const lo=levels[i-1],hi=levels[i],holes=openings.filter(q=>q.lo<=lo+.001&&q.hi>=hi-.001).sort((a,b)=>a.x-b.x);let cursor=0;for(const q of holes){wall(cursor,q.x-q.w/2,lo,hi);cursor=q.x+q.w/2;}wall(cursor,width,lo,hi);}
   for(const q of openings)if(!q.door)grp('window',()=>window(q.x,q.lo,q.hi,q.w));
   for(const[a,c]of south?[[0,ENTRY-2.6],[ENTRY+2.6,width]]:[[0,width]])b.box((a+c)/2,H.base/2,.015,c-a,H.base,.37,C.stone,24);
   b.box(width/2,4.29,.055,width,.69,.42,C.stone,24);
   for(const u of positions){b.box(u,7.91,.024,3.05,1.10,.39,C.stone,24);b.box(u,8.20,.239,3.0,.055,.027,C.joint,24);b.box(u,7.48,.239,3.0,.055,.027,C.joint,24);diamond(u,7.67,.245,.35,.27);for(const dx of[-1.13,1.13])diamond(u+dx,7.67,.245,.26,.44);}
   for(let i=0;i<positions.length-1;i++){const u=(positions[i]+positions[i+1])/2;b.box(u,7.57,.019,.095,6.13,.045,C.dark,24);}
   b.box(width/2,10.80,.14,width+.20,.24,.66,C.red,6);b.box(width/2,11.05,.35,width+.38,.23,.86,C.green,6);
   for(let u=.35;u<width;u+=.35){b.box(u,11.36,.51,.11,.14,1.37,C.red,6);b.box(u,11.365,1.17,.115,.14,.085,C.gold,24);}
   for(let u=1.10;u<width;u+=1.82){b.box(u,10.81,.49,.21,.25,.54,C.green,6);b.box(u,11.01,.66,.65,.12,.71,C.blue,6);for(const dx of[-.24,.24])b.box(u+dx,11.15,.80,.13,.18,.53,C.green,6);b.box(u,11.19,.92,.78,.10,.56,C.green,6);b.box(u,11.0,1.035,.50,.034,.028,C.gold,24);}
  }));}
  function roof(){const a=-1.45,c=W+1.45,n=-1.45,s=D+1.45,m=D/2,cut=D/2,polys=[[[a,n],[c,n],[W-cut,m],[cut,m]],[[cut,m],[W-cut,m],[c,s],[a,s]],[[a,n],[cut,m],[a,s]],[[W-cut,m],[c,n],[c,s]]];
   b.box(W/2,11.48,D/2,W+.15,.14,D+.15,C.dark,24);
   for(let side=0;side<4;side++){const p=polys[side],axis=side<2?1:0,across=1-axis,g=new G.Geometry(),tiles=new G.Geometry(),lo=Math.min(...p.map(q=>q[axis])),hi=Math.max(...p.map(q=>q[axis])),emit=(geo,poly,dy)=>{for(let j=1;j<poly.length-1;j++)geo.tri(...[poly[0],poly[j],poly[j+1]].map(q=>[q[0],roofY(...q)+dy,q[1]]));},strips=Array.from({length:24},(_,j)=>clip(clip(p,axis,lo+(hi-lo)*j/24,true),axis,lo+(hi-lo)*(j+1)/24,false));for(const q of strips)emit(g,q,0);const l=Math.min(...p.map(q=>q[across])),r=Math.max(...p.map(q=>q[across]));for(let u=l+.11;u<r;u+=.265)for(let k=0;k<4;k++)for(const q of strips){const t=u-.041+k*.0205,part=clip(clip(q,across,t,true),across,t+.0205,false);emit(tiles,part,.018+Math.sin((k+.5)*Math.PI/4)*.035);}tiles.detailWidth=.0205;mesh('roof-surface-'+side,g,C.roof,2);mesh('roof-tile-ribs-'+side,tiles,C.tile,2);}
   b.box(W/2,16.65,m,W-D+.15,.16,.39,C.tile,2);for(const x of[D/2,W-D/2]){b.box(x,16.87,m,.34,.37,.40,C.tile,2);b.sphere(x,17.13,m,.24,.15,.20,C.tile,2,0,true);b.beam([x,16.80,m],[x+(x<W/2?-.45:.45),17.10,m],.12,C.tile,2);}
   for(const[p,q]of[[[a,n],[cut,m]],[[a,s],[cut,m]],[[c,n],[W-cut,m]],[[c,s],[W-cut,m]]])for(let j=0;j<24;j++){const v=p.map((x,k)=>x+(q[k]-x)*j/24),w=p.map((x,k)=>x+(q[k]-x)*(j+1)/24);b.beam([v[0],roofY(...v)+.085,v[1]],[w[0],roofY(...w)+.085,w[1]],.09,C.tile,2);}
  }
  function porch(){
   grp('south-porch',()=>{const w=22.8,front=D+3.55,x0=ENTRY-w/2,x1=ENTRY+w/2;b.box(ENTRY,H.base/2,D+1.75,w+.26,H.base,3.74,C.stone,24);b.box(ENTRY,4.30,D+1.75,w+.36,.46,3.95,C.stone,24);for(let u=x0;u<=x1;u+=.75)b.box(u,4.30,front+.24,.017,.43,.018,C.joint,24);for(const x of[ENTRY-10.8,ENTRY-4.3,ENTRY+4.3,ENTRY+10.8]){b.box(x,2.31,front-.35,.86,3.54,.68,C.brick,30);for(const dx of[-.46,.46])b.box(x+dx,2.31,front-.35,.29,3.54,.96,C.brick,30);b.box(x,.82,front-.35,1.16,.48,1.02,C.stone,24);b.box(x,4.025,front-.35,1.18,.15,1.04,C.dark,24);}const rail=(x,z,length,rot)=>b.local(x,0,z,rot,()=>{b.box(0,4.74,0,length,.34,.23,C.stone,24);b.box(0,5.23,0,length,.15,.27,C.stone,24);const count=Math.ceil(length/1.85);for(let k=0;k<=count;k++)b.box(-length/2+k*length/count,5.08,0,.19,.67,.29,C.stone,24);});rail(ENTRY,front+.1,w+.10,0);rail(x0,D+1.8,3.6,Math.PI/2);rail(x1,D+1.8,3.6,Math.PI/2);});
   grp('revolving-entrance',()=>{const z=D+.12,lo=H.base;b.box(ENTRY,2.22,D-1.75,5.2,3.3,.12,C.dark,24);b.box(ENTRY,3.78,z,5.2,.47,.13,C.glass,5);for(const x of[ENTRY-2.62,ENTRY+2.62])b.box(x,2.22,z,.11,3.3,.15,C.frame,6);for(const y of[lo,3.52,4.02])b.box(ENTRY,y,z,5.35,.11,.17,C.frame,6);for(const dx of[-2.04,2.04]){b.box(ENTRY+dx,2.12,z,1.03,3.0,.06,C.glass,5);b.box(ENTRY+Math.sign(dx)*1.5,2.12,z+.05,.085,3.0,.18,C.frame,6);}b.cyl(ENTRY,3.22,D+.45,1.50,.23,C.gold,36,1,9);b.cyl(ENTRY,.59,D+.45,.035,2.75,C.gold,12,1,9);for(let j=0;j<3;j++)b.local(ENTRY,0,D+.45,j*Math.PI*2/3+.18,()=>{b.mesh('064-revolving-clear-'+j,b.geo('plane',G.plane),.66,1.96,0,1.29,2.67,1,C.glass,44);for(const x of[0,1.32])b.box(x,1.96,.045,.035,2.70,.045,C.gold,9);for(const y of[.62,3.3])b.box(.66,y,.045,1.34,.038,.045,C.gold,9);});});
   grp('revolving-fixed-drum',()=>{const radius=1.47,lo=.62,hi=3.20,steps=18,point=(angle,y)=>[ENTRY+Math.sin(angle)*radius,y,D+.45+Math.cos(angle)*radius];for(const start of[Math.PI/4,Math.PI*5/4]){const glass=new G.Geometry();for(let k=0;k<steps;k++){const a=start+k*Math.PI/(2*steps),c=start+(k+1)*Math.PI/(2*steps);glass.quad(point(a,lo),point(a,hi),point(c,hi),point(c,lo));for(const y of[lo,hi])b.beam(point(a,y),point(c,y),.032,C.gold,9);}mesh('fixed-drum-clear-'+(start<Math.PI?'east':'west'),glass,C.glass,44);for(const angle of[start,start+Math.PI/2])b.beam(point(angle,lo),point(angle,hi),.045,C.gold,9);}});
   grp('entry-approach',()=>{const z0=D+3.5,z1=D+7.0,x0=ENTRY-3.85,x1=ENTRY+3.85,g=new G.Geometry();g.quad([x0,H.base,z0],[x1,H.base,z0],[x1,.04,z1],[x0,.04,z1]);mesh('entrance-incline',g,C.stone,21);for(const x of[x0,x1]){for(let j=0;j<=4;j++){const t=j/4,z=z0+(z1-z0)*t,y=H.base+(.04-H.base)*t;b.box(x,y+.48,z,.035,.96,.035,C.metal,9);}b.beam([x,H.base+.96,z0],[x,1,z1],.022,C.metal,9);}});
  }
  b.local(O[0],0,O[1],R,()=>{grp('floor',()=>mesh('base-floor',F.surface({type:'Polygon',coordinates:[f.geometry.coordinates[0].map(local)]},H.base),C.stone,21));face('south',0,D,0,W,bays,true);face('north-fitted',W,0,Math.PI,W,bays.map(x=>W-x).reverse());face('east-partly-seen',W,D,Math.PI/2,D,[4.8,9.8,14.8,19.8]);face('west-fitted',0,0,-Math.PI/2,D,[4.8,9.8,14.8,19.8]);grp('roof',roof);porch();});
  return{strategy:'building064-v46',floors:3,basementFloors:3,oneSharedLibrary:true,southPorch:true,revolvingDoor:true,courtyardHole:false,fullFacadeVerified:false,heightMeasured:false,sourceOutlinePreserved:true};
 }
 reg('Building064',{id:ID,render:(b,f)=>render(b,f),W,D,H,ENTRY,world,local,bays,roofY});
}

/* --- 070 Integrated Science Research Center No. 2 --- */
{
 const ID='way/866277585',O=[-301.253,392.596],R=Math.atan2(2.887,74.113),E=ctx(O,R),{world,local}=E,W=74.17,D=23.49,X=48.32,Z=61.07,ENTRY=60.1;
 const H={base:.60,brick:16.0,upper:19.83,eave:20.15,ridge:23.80,landing:.66},C={brick:'#959da1',stone:'#d2d1c8',joint:'#acaea8',white:'#e4e5df',glass:'#6e8f9c',frame:'#465f6f',roof:'#a4aaa1',rib:'#bbc0b7',deck:'#626c66',metal:'#a8b3b1',dark:'#344750'};
 function render(b,f){
  b.id=f.properties.pickId;const grp=(name,fn)=>group(b,'070',name,fn),mesh=(key,g,c,mat=24)=>b.mesh('070-'+key,g,0,0,0,1,1,1,c,mat);
  const window=q=>{const h=q.hi-q.lo,y=(q.lo+q.hi)/2;b.box(q.x,y,-.17,q.w-.07,h-.07,.035,C.glass,5);for(const x of[q.x-q.w/2,q.x+q.w/2,q.x-q.w*.18])b.box(x,y,-.045,.068,h+.04,.27,C.frame,9);for(const yy of[q.lo,q.hi,q.hi-(q.upper?.37:.52)])b.box(q.x,yy,-.045,q.w+.07,.068,.27,C.frame,9);b.box(q.x,q.hi+.12,.032,q.w+.18,.18,.43,C.stone,24);b.box(q.x,q.lo-.065,.015,q.w+.15,.09,.36,C.brick,30);};
  function face(name,x,z,angle,width,count,{upper=false,door=false,piers=false,blankRight=0}={}){b.local(x,0,z,angle,()=>grp(name,()=>{
   const min=upper?16.32:H.base,max=upper?H.upper:H.brick,holes=[],usable=width-blankRight,step=usable/count;
   for(let fl=0;fl<(upper?1:4);fl++)for(let i=0;i<count;i++){const u=(i+.5)*step,w=Math.min(upper?2.45:2.92,step*.61);if(door&&fl<2&&Math.abs(x+u-ENTRY)<5.6)continue;holes.push({x:u,w,lo:upper?17.01:1.1+fl*3.7,hi:upper?18.66:3.64+fl*3.7,upper});}
   if(door)holes.push({x:ENTRY-x,w:8.7,lo:H.base,hi:8.46,open:true});
   const levels=[min,max,...holes.flatMap(q=>[q.lo,q.hi])].filter((v,i,a)=>a.indexOf(v)===i).sort((a,b)=>a-b),wall=(a,c,lo,hi)=>{if(c>a+.00001)b.box((a+c)/2,(lo+hi)/2,-.23,c-a,hi-lo,.46,upper?C.white:C.brick,upper?24:30);};
   for(let i=1;i<levels.length;i++){const lo=levels[i-1],hi=levels[i],cuts=holes.filter(q=>q.lo<=lo+.00001&&q.hi>=hi-.00001).sort((a,b)=>a.x-b.x);let cursor=0;for(const q of cuts){wall(cursor,q.x-q.w/2,lo,hi);cursor=q.x+q.w/2;}wall(cursor,width,lo,hi);}
   for(const q of holes)if(!q.open)grp('window',()=>window(q));
   if(!upper){for(const[a,c]of door?[[0,ENTRY-x-4.35],[ENTRY-x+4.35,width]]:[[0,width]])b.box((a+c)/2,H.base/2,-.18,c-a,H.base,.57,C.stone,24);if(piers)for(let i=0;i<=count;i++){const u=i*step;if(door&&Math.abs(x+u-ENTRY)<5.3)continue;b.box(u,8.32,.05,.76,15.34,.62,C.brick,30);}b.box(width/2,16.12,-.06,width+.05,.24,.85,C.white,24);}
  }));}
  const parapet=(x,z,w,d)=>grp('white-eaves',()=>{for(const y of[16.25,19.95]){const thick=y<17?.20:.30;b.box(x+w/2,y,z,w+.45,thick,.98,C.white,24);b.box(x+w/2,y,z+d,w+.45,thick,.98,C.white,24);b.box(x,y,z+d/2,.98,thick,d,C.white,24);b.box(x+w,y,z+d/2,.98,thick,d,C.white,24);}});
  function roof(name,outer,inner){const[a,n,c,s]=outer,[l,t,r,u]=inner,e=H.eave,h=H.ridge,polys=[[[a,e,n],[c,e,n],[r,h,t],[l,h,t]],[[c,e,n],[c,e,s],[r,h,u],[r,h,t]],[[c,e,s],[a,e,s],[l,h,u],[r,h,u]],[[a,e,s],[a,e,n],[l,h,t],[l,h,u]]];
   for(let side=0;side<4;side++){const p=polys[side],g=new G.Geometry(),ribs=new G.Geometry(),axis=side%2?2:0,emit=(geo,poly,dy)=>{for(let j=1;j<poly.length-1;j++)geo.tri(...[poly[0],poly[j+1],poly[j]].map(q=>[q[0],q[1]+dy,q[2]]));};emit(g,p,0);const lo=Math.min(...p.map(q=>q[axis])),hi=Math.max(...p.map(q=>q[axis]));for(let v=lo+.07;v<hi;v+=.24)for(let k=0;k<3;k++)emit(ribs,clip(clip(p,axis,v+k*.02,true),axis,v+(k+1)*.02,false),.018+Math.sin((k+.5)*Math.PI/3)*.025);ribs.detailWidth=.02;mesh('roof-'+name+'-slope-'+side,g,C.roof,2);mesh('roof-'+name+'-ribs-'+side,ribs,C.rib,2);}
   if(r-l>.1&&u-t>.1){mesh(name+'-service-terrace',G.polygon([[l,t],[r,t],[r,u],[l,u]],h+.01),C.deck,7);grp('roof-service',()=>{for(const xx of[l+7,l+20,l+34])if(xx<r-2){b.box(xx,h+.16,(t+u)/2,1.1,.32,1.75,C.metal,9);for(let k=0;k<6;k++)b.box(xx-.44+k*.176,h+.34,(t+u)/2,.025,.045,1.65,C.dark,9);}});}else grp('roof-ridge',()=>b.box((l+r)/2,h+.08,(t+u)/2,.22,.17,u-t+.15,C.rib,2));
   grp('roof-hips',()=>{for(let i=0;i<4;i++){const p=polys[i];b.beam(p[0].map((v,k)=>v+(k===1?.055:0)),p[3].map((v,k)=>v+(k===1?.055:0)),.072,C.rib,2);}});
  }
  function atrium(){const p=[[10.1,24.3],[47.8,24.3],[47.8,58.2]],height=(x,z)=>6.1-(z-24.3)*.065,g=new G.Geometry();g.tri(...[p[0],p[2],p[1]].map(q=>[q[0],height(...q),q[1]]));mesh('atrium-glass',g,'#789a9c',44);mesh('atrium-floor',G.polygon(p,.15),C.stone,21);
   grp('atrium-frame',()=>{const grid=new G.Geometry();for(let axis=0;axis<2;axis++){const lo=Math.min(...p.map(q=>q[axis])),hi=Math.max(...p.map(q=>q[axis]));for(let k=lo+1.4;k<hi;k+=2.05){const strip=clip(clip(p,axis,k,true),axis,k+.12,false);for(let j=1;j<strip.length-1;j++)grid.tri(...[strip[0],strip[j+1],strip[j]].map(v=>[v[0],height(...v)+.038,v[1]]));}}mesh('atrium-grid',grid,C.frame,9);for(let i=0;i<3;i++){const a=p[i],c=p[(i+1)%3];b.beam([a[0],height(...a)+.07,a[1]],[c[0],height(...c)+.07,c[1]],.11,C.frame,9);}});
   const a=p[0],c=p[2],len=Math.hypot(c[0]-a[0],c[1]-a[1]),count=Math.ceil(len/2.4);
   grp('atrium-diagonal',()=>{const glass=new G.Geometry();for(let i=0;i<count;i++){const v=a.map((q,k)=>q+(c[k]-q)*i/count),w=a.map((q,k)=>q+(c[k]-q)*(i+1)/count);glass.quad([v[0],.68,v[1]],[w[0],.68,w[1]],[w[0],height(...w),w[1]],[v[0],height(...v),v[1]]);b.beam([v[0],.20,v[1]],[v[0],height(...v),v[1]],.075,C.frame,9);b.beam([v[0],.45,v[1]],[w[0],.45,w[1]],.20,C.stone,24);}mesh('atrium-diagonal-glass',glass,C.glass,44);});
  }
  function entrance(){grp('entrance',()=>{const x=ENTRY,z=Z+.04;for(const dx of[-4.13,4.13])b.box(x+dx,4.53,z+.26,1.32,7.74,.96,C.stone,24);b.box(x,8.04,z+.26,9.58,.78,.96,C.stone,24);for(const dx of[-3.35,3.35])b.box(x+dx,4.3,z+.05,.17,7.27,.51,C.stone,24);b.box(x,7.69,z+.05,6.85,.22,.51,C.stone,24);for(const dx of[-1.80,1.80])b.box(x+dx,2.80,z+.31,.38,4.28,.57,C.stone,24);b.box(x,4.85,z+.31,3.98,.45,.57,C.stone,24);for(const dx of[-2.47,2.47])b.box(x+dx,4.03,z-.21,1.33,6.68,.035,C.glass,5);b.box(x,6.23,z-.21,3.20,2.18,.035,C.glass,5);for(const dx of[-.79,.79])b.box(x+dx,2.30,z-.20,1.51,3.26,.035,C.glass,5);b.box(x,4.25,z-.20,3.19,.54,.035,C.glass,5);for(const dx of[-3.14,-1.64,0,1.64,3.14])b.box(x+dx,2.98,z-.08,.075,4.62,.18,C.frame,9);for(const yy of[H.landing,3.95,4.56,7.42])b.box(x,yy,z-.08,6.38,.075,.18,C.frame,9);for(const dx of[-.15,.15])b.box(x+dx,2.14,z+.03,.026,.38,.035,C.metal,9);for(const side of[-1,1])for(let yy=1.42;yy<8.15;yy+=.74)b.box(x+side*4.13,yy,z+.747,1.31,.012,.013,C.joint,24);for(let xx=x-4.8;xx<x+4.8;xx+=1.36)b.box(xx,8.04,z+.747,.012,.77,.013,C.joint,24);grp('threshold-return',()=>b.box(x,H.landing/2,z-.13,6.38,H.landing,.26,C.stone,21));grp('inner-portal-joints',()=>{for(const dx of[-1.80,1.80])for(let yy=1.42;yy<4.60;yy+=.74)b.box(x+dx,yy,z+.602,.375,.012,.012,C.joint,24);for(const dx of[-.66,.66])b.box(x+dx,4.85,z+.602,.012,.44,.012,C.joint,24);});b.box(x,H.landing/2,z+.66,10.3,H.landing,1.32,C.stone,21);for(let i=0;i<4;i++){const h=(4-i)*.165;b.box(x,h/2,z+1.32+(i+.5)*.36,10.5,h,.36,C.stone,21);}const postZ=[.70,1.38,2.09,2.71],postBase=[.66,.66,.33,.165];for(const side of[-1,1]){const xx=x+side*5.08;for(let i=0;i<4;i++){const top=Math.max(0,H.landing-i*.18)+.94;b.cyl(xx,postBase[i],z+postZ[i],.037,top-postBase[i],C.metal,8,1,9);}b.beam([xx,1.56,z+.70],[xx,.99,z+2.74],.043,C.metal,9);b.beam([xx,1.13,z+.70],[xx,.56,z+2.74],.025,C.metal,9);}});}
  b.local(O[0],0,O[1],R,()=>{
   mesh('footprint-floor',F.surface({type:'Polygon',coordinates:[f.geometry.coordinates[0].map(local)]},.045),C.stone,21);
   face('face-north',W,0,Math.PI,W,13);face('face-west',0,0,-Math.PI/2,D,4);face('face-long-south',0,D,0,X,8,{piers:true});
   face('face-upper-east',W,21.34,Math.PI/2,21.34,4);face('face-notch-south',70.5,21.34,0,W-70.5,1);face('face-notch-east',70.5,25.61,Math.PI/2,4.27,1);face('face-notch-north',W,25.61,Math.PI,W-70.5,1);
   face('face-east',W,Z,Math.PI/2,Z-25.61,7);face('face-inner-west',X,D,-Math.PI/2,Z-D,7,{piers:true});face('face-south',X,Z,0,W-X,5,{door:true,piers:true,blankRight:4.5});
   grp('neck',()=>{b.box(59.41,8.0,24.52,22.18,16.0,2.07,C.brick,30);b.box(59.41,16.2,24.52,22.18,.40,2.3,C.white,24);b.box(59.41,18.0,24.52,20.5,3.2,1.4,C.glass,5);b.box(59.41,19.7,24.52,22.0,.22,2.1,C.white,24);});
   const inset=1.18;face('upper-north',W-inset,inset,Math.PI,W-2*inset,13,{upper:true});face('upper-west',inset,inset,-Math.PI/2,D-2*inset,4,{upper:true});face('upper-long-south',inset,D-inset,0,W-2*inset,13,{upper:true});face('upper-short-east',W-inset,D-inset,Math.PI/2,D-2*inset,4,{upper:true});
   face('upper-east',W-inset,Z-inset,Math.PI/2,Z-25.61-2*inset,7,{upper:true});face('upper-inner-west',X+inset,25.61+inset,-Math.PI/2,Z-25.61-2*inset,7,{upper:true});face('upper-south',X+inset,Z-inset,0,W-X-2*inset,5,{upper:true});face('upper-wing-north',W-inset,25.61+inset,Math.PI,W-X-2*inset,5,{upper:true});
   parapet(0,0,W,D);parapet(X,25.61,W-X,Z-25.61);roof('north',[-.42,-.42,W+.42,D+.42],[9.2,3.4,W-9.2,9.4]);roof('east',[X-.32,25.77,W+.32,Z+.38],[63.9,34.7,63.9,52.5]);
   atrium();entrance();
   grp('name',()=>{const text='综合科研楼',x=W-2.25,z=Z+.075,old=b.e.add;b.e.add=()=>{};try{b.sign(text,x,12.3,z,2.0,5.8,0,true);}finally{b.e.add=old;}const uv=b.signs.get(text+'_true'),px=uv[0]*4096,py=(1-uv[1]-uv[3])*4096,c=b.ctx;c.clearRect(px,py,512,128);c.save();c.translate(px+256,py+64);c.rotate(-Math.PI/2);c.translate(-64,-256);c.textAlign='center';c.textBaseline='middle';c.fillStyle='#eeeeea';c.font='600 62px "Songti SC",serif';for(let i=0;i<text.length;i++)c.fillText(text[i],88,88+i*78);c.save();c.translate(25,256);c.rotate(Math.PI/2);c.font='600 13px sans-serif';c.fillText('INTEGRATED SCIENCE RESEARCH CENTER',0,0);c.restore();c.restore();const g=G.plane();for(let i=0;i<g.v.length;i+=8){const u=g.v[i+6],v=g.v[i+7];g.v[i+6]=1-v;g.v[i+7]=u;}b.mesh('070-portrait-name',g,x,12.3,z+.002,2.0,5.8,1,'#ffffff',8,1,0,uv);});
  });
  return{strategy:'building070-v46',fifthFloorVerified:true,sourceOutlinePreserved:true,roofMasses:2,lowTriangularAtrium:true,entranceFacing:'south-provisional',entranceCompassVerified:false,completeRoofPlanVerified:false,allFacadesVerified:false,heightMeasured:false};
 }
 reg('Building070',{id:ID,render:(b,f)=>render(b,f),O,R,W,D,X,Z,ENTRY,H,world,local});
}

/* --- 080 --- */
{
 const ID='way/880624074',O=[260.61,-553.562],R=.09372567983718529,c=Math.cos(R),s=Math.sin(R),floor=-3.3;
 const world=p=>[O[0]+p[0]*c+p[1]*s,O[1]-p[0]*s+p[1]*c],local=p=>[(p[0]-O[0])*c-(p[1]-O[1])*s,(p[0]-O[0])*s+(p[1]-O[1])*c];
 const courtLocal=[[54.8,23.8],[48,27.1],[42.1,31.4],[37.7,37],[35.3,41.5],[33.8,45.8],[39.5,50],[42.3,54.4],[44.6,60],[43.7,66.7],[41.1,70.6],[37.1,75],[30.9,77.9],[24.7,79.2],[24.9,94.9],[25.4,97.4],[56.9,98.5],[57.2,101.6],[91.3,102.6],[93,47],[101.2,44.8],[102.3,27.1],[98.5,25.2],[94.8,22.9],[90.5,22.7]];
 const cutRing=courtLocal.map(world);cutRing.push(cutRing[0]);
 const groundCut={id:ID,pickId:286,ring:cutRing,floor,geometry:{type:'Polygon',coordinates:[cutRing]}};
 const C={brick:'#91958e',pale:'#d5d1bd',frame:'#50635f',glass:'#708b89',rust:'#965c3e',roof:'#838b80',stone:'#aaa995',dark:'#53625a',grass:'#92a078'};
 function render(b,f){
  b.id=f.properties.pickId;const p=f.geometry.coordinates[0].slice(0,-1).map(local),corner=[23.5,24.47];
  const volumes=[{name:'hotel',floors:6,height:23.8,poly:[...p.slice(0,6),p[37],corner,p[51],...p.slice(52)]},{name:'curved-lobby',floors:1,height:5.6,poly:[...p.slice(37,52),corner]},{name:'rotunda',floors:6,height:23.8,poly:[...p.slice(5,20),...p.slice(32,38)]},{name:'neck',floors:1,height:5.6,poly:[p[19],p[20],p[31],p[32]]},{name:'east-wing',floors:6,height:23.8,poly:p.slice(20,32)}];
  const grp=(name,fn)=>group(b,'080',name,fn),mesh=(key,g,col,mat=24)=>b.mesh('080-'+key,g,0,0,0,1,1,1,col,mat);
  const slab=(name,poly,y,thick,col)=>{mesh(name,G.polygon(poly,y),col,24);const g=new G.Geometry();for(let i=0;i<poly.length;i++){const a=poly[i],q=poly[(i+1)%poly.length];g.quad([a[0],y-thick,a[1]],[q[0],y-thick,q[1]],[q[0],y,q[1]],[a[0],y,a[1]]);}mesh(name+'-edge',g,col,24);};
  function face(name,a,q,base,top,{curtain=false,rust=true,blank=false,entry=false}={}){
   const len=Math.hypot(q[0]-a[0],q[1]-a[1]);if(len<.18)return;
   b.local(a[0],0,a[1],Math.atan2(-(q[1]-a[1]),q[0]-a[0]),()=>grp(name,()=>{
    const h=top-base,n=Math.max(1,Math.round(len/(curtain?2.0:4.15))),bw=len/n;
    if(blank||len<1.3){b.box(len/2,(base+top)/2,-.18,len,h,.36,C.brick,13);return;}
    const curtainRows=Math.max(1,Math.round(h/2.4)),levels=curtain?Array.from({length:curtainRows+1},(_,i)=>base+h*i/curtainRows):[];
    if(!curtain){levels.push(base);for(let y=4.3;y<top-.01;y+=3.9)if(y>base+.01)levels.push(y);levels.push(top);}
    const rows=levels.length-1,closures=new Map();
    const closeBoundary=(x,y,z,w,h,d,col,mat)=>{if(w<=0||h<=0)return;const key=col+'-'+mat;let g=closures.get(key);if(!g){g=new G.Geometry();closures.set(key,g);}const box=b.geo('box',G.box);for(let i=0;i<box.v.length;i+=8)g.v.push(x+box.v[i]*w,y+box.v[i+1]*h,z+box.v[i+2]*d,...box.v.slice(i+3,i+8));};
    for(let i=0;i<n;i++){const mid=(i+.5)*bw,ww=bw*(curtain?.96:.76),left=mid-ww/2,right=mid+ww/2;
     if(!curtain){b.box(i*bw+bw*.12,(base+top)/2,-.18,bw*.24,h,.36,C.brick,13);closeBoundary((right+(i+1)*bw)/2,(base+top)/2,-.18,(i+1)*bw-right,h,.36,C.brick,13);}
     else for(const[a,c]of[[i*bw,left],[right,(i+1)*bw]])closeBoundary((a+c)/2,(base+top)/2,.015,c-a,h,.15,C.frame,9);
     for(let fl=0;fl<rows;fl++){const y=levels[fl],fh=levels[fl+1]-y,lo=y+(curtain?.08:.12),hi=y+fh-(curtain?.08:.34),hh=hi-lo;
      grp('glass',()=>b.box(mid,(lo+hi)/2,-.065,ww,hh,.045,C.glass,5));
      for(const xx of[left,right,...(curtain?[]:[mid+ww*.12])])b.box(xx,(lo+hi)/2,.015,.065,hh+.12,.15,C.frame,9);
      for(const yy of[lo,hi,...(curtain?[]:[hi-.62])])b.box(mid,yy,.02,ww+.06,.065,.17,C.frame,9);
      if(!curtain){b.box(mid,y+fh-.15,-.07,ww,.30,.29,C.pale,24);closeBoundary(mid,(y+lo)/2,-.07,ww,lo-y,.29,C.pale,24);closeBoundary(mid,(hi+y+fh-.30)/2,-.07,ww,y+fh-.30-hi,.29,C.pale,24);}
      else if(i===0){closeBoundary(len/2,(y+lo)/2,.02,len,lo-y,.17,C.frame,9);closeBoundary(len/2,(hi+y+fh)/2,.02,len,y+fh-hi,.17,C.frame,9);}
      if(!curtain&&rust&&bw>3.0)grp('louvre',()=>{const lw=bw*.19,x=(i+1)*bw-lw/2;for(let j=0;j<14;j++)b.box(x,lo+.12+j*(hh-.24)/13,.065,lw,.05,.19,C.rust,6);});
     }
    }
    for(const[key,g]of closures){const split=key.lastIndexOf('-');mesh(name+'-aperture-boundary-'+key,g,key.slice(0,split),Number(key.slice(split+1)));}
    b.box(len/2,top+.17,-.02,len,.34,.44,C.pale,24);
    if(!curtain){b.box(len/2,top+1.08,-.07,len,.12,.18,C.frame,9);for(let i=0;i<=n;i++)b.box(i*bw,top+.66,-.07,.11,.94,.19,C.frame,9);}
    if(entry){const x=len*.54;grp('entrance',()=>{
     b.box(x,3.0,.3,5.3,4.6,.06,C.glass,5);for(const xx of[x-2.7,x,x+2.7])b.box(xx,3.0,.38,.14,4.8,.16,C.frame,9);b.box(x,5.54,2.9,11.6,.28,6.3,C.dark,24);
     grp('ground-contact295',()=>{b.box(x,.015,3.6,13.6,.02,7.2,C.stone,10);for(const xx of[x-4.4,x+4.4])b.box(xx,(5.5+.02)/2,5.2,.65,5.5-.02,.68,C.brick,13);});
     grp('diagonal-soffit',()=>{for(const sx of[-1,1])for(const sz of[-1,1]){const xmin=sx<0?-5.55:.13,xmax=sx<0?-.13:5.55,zmin=sz<0?-.15:3.03,zmax=sz<0?2.77:5.95,m=sx*sz*.62,starts=[zmin-m*xmin,zmin-m*xmax,zmax-m*xmin,zmax-m*xmax],lo=Math.min(...starts),hi=Math.max(...starts);for(let intercept=lo+.20;intercept<hi;intercept+=.43){let a=xmin,c=xmax;const za=(zmin-intercept)/m,zc=(zmax-intercept)/m;a=Math.max(a,Math.min(za,zc));c=Math.min(c,Math.max(za,zc));if(c-a<.10)continue;const z0=m*a+intercept,z1=m*c+intercept,len=Math.hypot(c-a,z1-z0);b.local(x+(a+c)/2,0,(z0+z1)/2,-Math.atan2(z1-z0,c-a),()=>b.box(0,5.36,0,len,.18,.12,C.pale,24));}}b.box(x,5.31,2.9,11.4,.28,.26,C.dark,24);b.box(x,5.31,2.9,.26,.28,6.1,C.dark,24);});
     grp('landscape295',()=>{const darkStone='#5d5952';b.box(x,.135,6.4,9.2,.22,.8,darkStone,24);b.box(x,.895,6.4,6.25,1.30,.22,C.pale,24);for(const side of[-1,1]){const pc=x+side*3.82;b.box(pc,.285,6.4,1.45,.08,.8,darkStone,24);for(const dx of[-.685,.685])b.box(pc+dx,.49,6.4,.08,.33,.8,darkStone,24);for(const dz of[-.36,.36])b.box(pc,.49,6.4+dz,1.29,.33,.08,darkStone,24);}});
    });}
   }));
  }
  b.local(O[0],0,O[1],R,()=>{
   slab('original-footprint',p,.38,.35,C.stone);
   for(const v of volumes){slab('roof-'+v.name,v.poly,v.height,.30,C.roof);const positive=v.poly.reduce((sum,a,i)=>{const q=v.poly[(i+1)%v.poly.length];return sum+a[0]*q[1]-q[0]*a[1];},0)>0;for(let i=0;i<v.poly.length;i++){const a=v.poly[i],q=v.poly[(i+1)%v.poly.length],idx=p.indexOf(a),curtain=['curved-lobby','neck','rotunda'].includes(v.name),interior=v.name==='hotel'&&(a===corner||q===corner||idx===37||idx===51);if(v.name==='curved-lobby'&&(a===corner||q===corner))continue;face(v.name+'-face-'+(idx<0?'corner':idx),positive?q:a,positive?a:q,interior?5.6:.4,v.height,{curtain,rust:v.name!=='rotunda',blank:!curtain&&Math.hypot(q[0]-a[0],q[1]-a[1])<3,entry:v.name==='hotel'&&idx===65});}}
   grp('roof-service',()=>{b.local(108,0,83,.030,()=>{b.box(0,24.0,0,16.2,.32,54,C.dark,24);for(const xx of[-8.1,8.1])b.box(xx,24.9,0,.22,1.8,54,C.pale,24);for(const zz of[-27,27])b.box(0,24.9,zz,16.4,1.8,.22,C.pale,24);for(let i=0;i<7;i++){b.box(i%2?2.4:-1.8,24.7,-21+i*6.2,7.1,1.1,4.4,'#b8bcb3',24);for(const x of[-1.6,1.6])b.cyl((i%2?2.4:-1.8)+x,25.25,-21+i*6.2,.95,.1,C.frame,16,1,9);}});for(let i=0;i<3;i++){b.box(10,24.25,29+i*27,5.0,.8,4.1,C.pale,24);b.box(10,24.85,29+i*27,3.7,.5,2.9,C.dark,24);}b.box(59,24.20,4.1,55,.38,5.8,C.dark,24);for(let i=0;i<14;i++)b.box(33+i*4,24.45,4.1,.16,.5,5.8,C.pale,24);for(let i=0;i<9;i++)b.box(5.3+i*5.8,24.13,110.2,.65,.4,1.3,C.pale,24);});
   mesh('court-floor',G.polygon(courtLocal,floor),C.grass,3);
   const walls=new G.Geometry();for(let i=0;i<courtLocal.length;i++){const a=courtLocal[i],q=courtLocal[(i+1)%courtLocal.length];walls.quad([a[0],floor,a[1]],[q[0],floor,q[1]],[q[0],.12,q[1]],[a[0],.12,a[1]]);}mesh('court-retaining-wall',walls,C.stone,13);
   const path=[[48,29],[58,33],[69,42],[76,54],[76,66],[67,78],[60,88],[65,96],[78,97],[88,92]],pond=[[35,80],[42,77],[48,69],[48,60],[46,52],[44,45],[48,39],[55,35],[58,32]];
   mesh('garden-path',G.ribbon(path,1.75,floor+.08),'#b4a58b',10);mesh('garden-pool-edge',G.ribbon(pond,4.2,floor+.16),'#9c9a86',10);mesh('garden-pool',G.ribbon(pond,3.5,floor+.19),'#58776b',4);
   grp('garden-stones',()=>{for(let i=0;i<pond.length;i++){const q=pond[i];for(const sign of[-1,1])b.sphere(q[0]+sign*2.15,floor+.3,q[1],.72,.42,1.0,C.stone,10,.18,true);}});
   grp('garden-trees',()=>{for(const[x,z,h]of[[57,42,7.2],[67,36,8],[83,52,7.4],[87,70,8.2],[55,62,6.8],[57,82,7.4],[70,89,7.8],[78,79,6.6]])b.local(x,floor,z,0,()=>{b.cyl(0,0,0,.22+h*.014,h*.57,'#756348',7,.58,6);b.beam([0,h*.3,0],[h*.14,h*.64,h*.10],.15,'#756348',6);b.beam([0,h*.38,0],[-h*.18,h*.61,-h*.06],.12,'#756348',6);const anim=b.anim;b.anim=1;try{b.sphere(0,h*.73,0,h*.36,h*.36,h*.31,'#769152',3);for(let j=0;j<3;j++){const a=j*2.1+.3;b.sphere(Math.cos(a)*h*.20,h*.68,Math.sin(a)*h*.21,h*.27,h*.27,h*.26,'#769152',3);}}finally{b.anim=anim;}});});
   grp('garden-stairs',()=>{const n=18;for(let i=0;i<n;i++)b.box(81,floor+(i+1)*(-floor+.2)/n-.07,99.4+i*.29,7.3,.14,.31,C.stone,10);});
  });
  return{id:ID,strategy:'building080-v46',volumes:volumes.map(v=>({...v,poly:v.poly.map(world)})),courtFloor:floor,groundCutRequired:true,entrancePositionVerified:false};
 }
 reg('Building080',{id:ID,render:(b,f)=>render(b,f),world,local,groundCut});
}

/* --- 105 --- */
{
 const ID='way/1009051998',O=[-325.91,-413.848],H={base:.50,eave:7.75,ridge:13.95},C={wall:'#e4e2d8',base:'#b6b8ab',wood:'#784334',red:'#993f32',roof:'#737b6d',tile:'#969e8c',dark:'#35473e',stone:'#c8c8b9',beam:'#3c6558',gold:'#b7a26e'};
 const local=p=>[p[0]-O[0],p[1]-O[1]],world=(x,z)=>[x+O[0],z+O[1]],roofs=[{name:'north-south',axis:'z',cx:16.05,cz:18.63,long:39.26,half:10.77,inset:2.35,end0:true,end1:false},{name:'east-west',axis:'x',cx:15.85,cz:38.26,long:33.80,half:10.75,inset:2.40,end0:true,end1:true}];
 function render(b,f){
  b.id=f.properties.pickId;const mesh=(name,g,c,mat=24)=>b.mesh('105-'+name,g,0,0,0,1,1,1,c,mat),grp=(name,fn)=>group(b,'105',name,fn);
  function face(name,a,q,holes,observed=false){const dx=q[0]-a[0],dz=q[1]-a[1],width=Math.hypot(dx,dz);b.local(a[0],0,a[1],-Math.atan2(dz,dx),()=>grp(name,()=>{
   const levels=[0,H.base,H.eave,...holes.flatMap(h=>[h.lo,h.hi])].filter((v,i,s)=>s.indexOf(v)===i).sort((a,b)=>a-b);
   for(let j=1;j<levels.length;j++){const lo=levels[j-1],hi=levels[j],cuts=holes.filter(h=>h.lo<=lo+1e-8&&h.hi>=hi-1e-8).sort((a,b)=>a.x-b.x);let cursor=0;const wall=(l,r)=>{if(r>l+1e-7)b.box((l+r)/2,(lo+hi)/2,-.17,r-l,hi-lo,.34,hi<=H.base?C.base:C.wall,24);};for(const h of cuts){wall(cursor,h.x-h.w/2);cursor=h.x+h.w/2;}wall(cursor,width);}
   for(const h of holes){const mid=(h.lo+h.hi)/2,height=h.hi-h.lo;b.box(h.x,mid,-.11,h.w-.02,height-.02,.05,h.door?C.red:C.dark,h.door?6:5);const panes=h.door?4:2;if(observed&&!h.door)grp('closed-red-leaves',()=>{for(const side of[-1,1])b.box(h.x+side*h.w/4,mid,-.0375,h.w/2-.08,height-.11,.035,C.red,6);});for(let i=0;i<=panes;i++)b.box(h.x-h.w/2+h.w*i/panes,mid,.015,.064,height+.07,.22,C.wood,6);for(const y of[h.lo,h.hi])b.box(h.x,y,.015,h.w+.08,.065,.22,C.wood,6);if(h.door){for(let i=0;i<4;i++)for(let y=1.05;y<2.63;y+=.25)b.box(h.x-h.w/2+h.w*(i+.5)/4,y,.031,h.w/4-.10,.027,.05,C.gold,6);}else{for(let y=h.lo+.21;y<h.hi-.12;y+=.30)b.box(h.x,y,.026,h.w-.10,.025,.07,C.red,6);b.box(h.x,h.lo-.07,.04,h.w+.21,.10,.28,C.stone,24);}}
   b.box(width/2,H.base,.018,width,.085,.11,C.stone,24);b.box(width/2,H.eave-.23,.10,width,.38,.40,C.beam,6);if(observed)for(let x=.60;x<width;x+=2.4)b.box(x,H.eave-.23,.305,.45,.13,.024,C.gold,9);
  }));}
  const openings=(width,count)=>{const a=[];for(let j=0;j<count;j++)for(const[lo,hi]of[[1.10,3.12],[4.65,6.82]])a.push({x:width*(j+.5)/count,w:Math.min(1.76,width/count*.47),lo,hi});return a;};
  const point=(r,u,v)=>r.axis==='x'?[r.cx+u,r.cz+v]:[r.cx+v,r.cz+u],uv=(r,p)=>r.axis==='x'?[p[0]-r.cx,p[1]-r.cz]:[p[1]-r.cz,p[0]-r.cx];
  function roofHeight(r,p){const[u,v]=uv(r,p),q=1-Math.abs(v)/r.half;if(q<0||Math.abs(u)>r.long/2+.0001)return-Infinity;const limits=[];if(r.end0)limits.push((u+r.long/2)/r.inset*.25);if(r.end1)limits.push((r.long/2-u)/r.inset*.25);if((r.end0&&u<-r.long/2+r.inset)||(r.end1&&u>r.long/2-r.inset))return H.eave+(H.ridge-H.eave)*Math.pow(Math.max(0,Math.min(q,...limits)),1.30);return H.eave+(H.ridge-H.eave)*Math.pow(q,1.30);}
  function clipAbove(poly,other){if(!other)return poly;const out=[];for(let i=0;i<poly.length;i++){const p=poly[i],q=poly[(i+1)%poly.length],da=p[1]-roofHeight(other,[p[0],p[2]]),db=q[1]-roofHeight(other,[q[0],q[2]]),a=da>=-.00001,b=db>=-.00001;if(a)out.push(p);if(a!==b){if(!Number.isFinite(da)||!Number.isFinite(db)){out.push(a?p:q);continue;}const t=da/(da-db);out.push(p.map((v,k)=>v+(q[k]-v)*t));}}return out;}
  function roof(r,other){const surface=new G.Geometry(),tiles=new G.Geometry(),gable=new G.Geometry(),bounds=t=>[-r.long/2+(r.end0?r.inset*Math.min(t/.25,1):0),r.long/2-(r.end1?r.inset*Math.min(t/.25,1):0)],pt=(u,t,s)=>{const p=point(r,u,s*r.half*(1-t));return[p[0],H.eave+(H.ridge-H.eave)*Math.pow(t,1.30),p[1]];},emit=(g,p,dy=0)=>{const a=clipAbove(p,other);for(let j=1;j<a.length-1;j++){let v=[a[0],a[j],a[j+1]].map(q=>[q[0],q[1]+dy,q[2]]);const n=(v[1][2]-v[0][2])*(v[2][0]-v[0][0])-(v[1][0]-v[0][0])*(v[2][2]-v[0][2]);if(n<0)v.reverse();g.tri(...v);}};
   for(const side of[-1,1])for(let j=0;j<32;j++){const t=j/32,z=(j+1)/32,[a,c]=bounds(t),[d,e]=bounds(z);for(let k=0;k<64;k++){const u=k/64,v=(k+1)/64;emit(surface,[pt(a+(c-a)*u,t,side),pt(a+(c-a)*v,t,side),pt(d+(e-d)*v,z,side),pt(d+(e-d)*u,z,side)]);}for(let u=-r.long/2+.07;u<r.long/2;u+=.23)for(let k=0;k<3;k++){const lo=u+k*.026,hi=lo+.026,L=Math.max(lo,a,d),R=Math.min(hi,c,e);if(R>L)emit(tiles,[pt(L,t,side),pt(R,t,side),pt(R,z,side),pt(L,z,side)],.017+Math.sin((k+.5)*Math.PI/3)*.033);}}
   for(const[end,on]of[[-1,r.end0],[1,r.end1]])if(on){const outer=end*r.long/2,inner=outer-end*r.inset;for(let j=0;j<8;j++){const t=j/8,z=(j+1)/8,u=outer+(inner-outer)*t,v=outer+(inner-outer)*z,w=r.half*(1-.25*t),w1=r.half*(1-.25*z);for(let k=0;k<48;k++){const a=-1+2*k/48,c=-1+2*(k+1)/48,make=(u,w,t)=>{const p=point(r,u,w);return[p[0],H.eave+(H.ridge-H.eave)*Math.pow(.25*t,1.30),p[1]];};emit(surface,[make(u,a*w,t),make(u,c*w,t),make(v,c*w1,z),make(v,a*w1,z)]);}}const u=inner-end*.02;for(const s of[-1,1])for(let j=0;j<24;j++){const t=.25+.75*j/24,z=.25+.75*(j+1)/24,a=pt(u,t,s),q=pt(u,z,s),base=H.eave+(H.ridge-H.eave)*Math.pow(.25,1.30),vs=[[a[0],base,a[2]],a,q,[q[0],base,q[2]]];for(let k=1;k<3;k++)gable.tri(vs[0],vs[k],vs[k+1]);}}
   tiles.detailWidth=.026;mesh('roof-'+r.name+'-surface',surface,C.roof,2);mesh('roof-'+r.name+'-tiles',tiles,C.tile,2);mesh('roof-'+r.name+'-red-gables',gable,C.red,6);
   grp('roof-'+r.name+'-trim',()=>{const[a,c]=bounds(1),p=point(r,a,0),q=point(r,c,0);b.beam([p[0],H.ridge+.10,p[1]],[q[0],H.ridge+.10,q[1]],.23,C.tile,2);for(const[u,on,sg]of[[a,r.end0,-1],[c,r.end1,1]])if(on){const p=point(r,u,0),q=point(r,u+sg*.22,0);b.beam([p[0],H.ridge,p[1]],[q[0],H.ridge+.59,q[1]],.17,C.tile,2);}for(const s of[-1,1])for(let k=0;k<80;k++){const u=-r.long/2+r.long*(k+.5)/80,p=pt(u,0,s);if(p[1]<roofHeight(other,[p[0],p[2]])-.01)continue;const q=point(r,u,s*(r.half-.12));b.box(q[0],H.eave-.10,q[1],r.axis==='x'?.13:.40,.13,r.axis==='x'?.40:.13,C.tile,2);}});
  }
  b.local(O[0],0,O[1],0,()=>{
   const ring=f.geometry.coordinates[0].slice(0,-1).map(local);mesh('original-footprint-base',G.polygon(ring,H.base),C.stone);mesh('ceiling',G.polygon(ring,H.eave-.15),C.wall);
   const eastA=ring[4],eastB=ring[3],eastW=Math.hypot(eastB[0]-eastA[0],eastB[1]-eastA[1]),east=openings(eastW,5);east[0]={x:eastW/10,w:3.35,lo:H.base,hi:3.35,door:true};face('east-main-observed',eastA,eastB,east,true);
   const wingA=ring[6],wingB=ring[5],wingW=Math.hypot(wingB[0]-wingA[0],wingB[1]-wingA[1]);face('east-transverse-observed',wingA,wingB,openings(wingW,3),true);
   const counts={0:1,1:6,2:4,4:1,6:3,7:1,8:2,9:3};for(let i=0;i<ring.length;i++){if(i===3||i===5)continue;const a=ring[(i+1)%ring.length],c=ring[i],w=Math.hypot(c[0]-a[0],c[1]-a[1]);face('face-'+i+'-fitted',a,c,openings(w,counts[i]||1));}
   roof(roofs[0],roofs[1]);roof(roofs[1],roofs[0]);
  });
  return{id:ID,strategy:'building105-v46',storeys:2,visibleEastRows:2,sourceOutlinePreserved:true,roofAxes:['north-south','east-west'],eastMainWindowBays:5,eastTransverseWindowBays:3,doorFacing:'east',separateNorthHall:true,heightMeasured:false,allFacadesVerified:false};
 }
 reg('Building105',{id:ID,render:(b,f)=>render(b,f),local,world,H,roofs});
}

/* --- 107 --- */
{
 const ID='way/1009052000',O=[-295.728,-426.506],R=.015013693312084983,X=ctx(O,R),{world,local}=X,W=31.03949825625408,D=16.0298;
 const H={base:.62,eave:4.65,ridge:8.75},C={stone:'#c6c4b6',wall:'#b8b7a9',red:'#994838',wood:'#784336',glass:'#69776b',roof:'#697267',tile:'#959c8b',paint:'#38776b',gold:'#baa775'},posts=[.35,4.55,8.73,12.91,18.13,22.31,26.49,W-.35];
 function render(b,f){
  b.id=f.properties.pickId;const grp=(name,fn)=>group(b,'107',name,fn),mesh=(name,g,col,mat=24)=>b.mesh('107-'+name,g,0,0,0,1,1,1,col,mat);
  function roof(){const x0=-.55,x1=W+.55,half=D/2+.66,mid=D/2,span=x1-x0,breakT=.27,shrink=1.75,end=(t,s)=>s<0?x0+shrink*Math.min(t/breakT,1):x1-shrink*Math.min(t/breakT,1),point=(x,t,s)=>[x,H.eave+(H.ridge-H.eave)*Math.pow(t,1.32)+.37*Math.pow(Math.abs((x-W/2)/(span/2)),10)*(1-t),mid+s*half*(1-t)],g=new G.Geometry(),tiles=new G.Geometry(),patch=(target,a,c,t,u,s,dy=0)=>{const p=[point(a[0],t,s),point(c[0],t,s),point(c[1],u,s),point(a[1],u,s)].map(q=>[q[0],q[1]+dy,q[2]]);if(s<0)p.reverse();target.quad(...p);};
   for(const s of[-1,1])for(let j=0;j<16;j++){const t=j/16,u=(j+1)/16;for(let i=0;i<32;i++)patch(g,[end(t,-1)+(end(t,1)-end(t,-1))*i/32,end(u,-1)+(end(u,1)-end(u,-1))*i/32],[end(t,-1)+(end(t,1)-end(t,-1))*(i+1)/32,end(u,-1)+(end(u,1)-end(u,-1))*(i+1)/32],t,u,s);for(let x=x0+.04;x<x1;x+=.235){const lo=Math.max(x,end(t,-1),end(u,-1)),hi=Math.min(x+.08,end(t,1),end(u,1));if(hi>lo)patch(tiles,[lo,lo],[hi,hi],t,u,s,.035);}}
   const hips=new G.Geometry(),gables=new G.Geometry();for(const e of[-1,1]){for(let j=0;j<8;j++){const t=breakT*j/8,u=breakT*(j+1)/8;for(let k=0;k<16;k++){const q=-1+2*k/16,v=-1+2*(k+1)/16,pt=(tt,zz)=>{const p=point(end(tt,e),tt,zz);p[2]=mid+zz*half*(1-tt);return p;},p=[pt(t,q),pt(t,v),pt(u,v),pt(u,q)];if(e>0)p.reverse();hips.quad(...p);}}for(const s of[-1,1])for(let j=0;j<12;j++){const t=breakT+(1-breakT)*j/12,u=breakT+(1-breakT)*(j+1)/12,x=end(1,e),a=point(x,t,s),c=point(x,u,s),bottom=point(x,breakT,s)[1],p=[[x,bottom,a[2]],a,c,[x,bottom,c[2]]];if((e>0)===(s>0))p.reverse();gables.quad(...p);}}
   mesh('roof-main-surface',g,C.roof,2);mesh('roof-lower-hips',hips,C.roof,2);tiles.detailWidth=.025;mesh('roof-tiles',tiles,C.tile,2);mesh('roof-upper-red-gables',gables,C.red,6);
   grp('roof-trim',()=>{b.box(W/2,H.ridge+.1,mid,span-shrink*2,.20,.31,C.tile,2);for(const e of[-1,1]){const x=end(1,e);b.beam([x,H.ridge,mid],[x+e*.16,H.ridge+.43,mid],.15,C.tile,2);}for(const s of[-1,1]){for(let j=0;j<32;j++)b.beam(point(x0+span*j/32,0,s),point(x0+span*(j+1)/32,0,s),.15,C.red,6);for(let x=x0+.1;x<x1;x+=.235){const p=point(x,0,s);b.box(x,p[1]-.15,p[2],.11,.12,.29,C.tile,2);}}for(const e of[-1,1])for(const s of[-1,1])for(let j=0;j<16;j++)b.beam(point(end(j/16,e),j/16,s),point(end((j+1)/16,e),(j+1)/16,s),.10,C.tile,2);});
  }
  b.local(O[0],0,O[1],R,()=>{
   const poly=f.geometry.coordinates[0].slice(0,-1).map(local);mesh('source-base',G.polygon(poly,H.base),C.stone);mesh('source-ceiling',G.polygon(poly,H.eave-.18),C.wall);
   const foundation=new G.Geometry();for(let i=0;i<poly.length;i++){const a=poly[i],c=poly[(i+1)%poly.length];foundation.quad([a[0],0,a[1]],[c[0],0,c[1]],[c[0],H.base,c[1]],[a[0],H.base,a[1]]);}mesh('source-foundation',foundation,C.stone);
   grp('unseen-walls',()=>{b.box(W/2,(H.eave+H.base)/2,.12,W,H.eave-H.base,.24,C.wall,24);for(const x of[.12,W-.12])b.box(x,(H.eave+H.base)/2,D/2,.24,H.eave-H.base,D,C.wall,24);});
   grp('south-plinth',()=>{for(const[a,c]of[[0,posts[3]],[posts[4],W]])b.box((a+c)/2,.94,D-.14,c-a,.64,.28,C.stone,24);});
   grp('south-posts',()=>{for(const x of posts){b.box(x,.73,D+.03,.38,.23,.40,C.stone,24);b.cyl(x,.85,D-.01,.13,H.eave-.85,C.red,12,1,6);}});
   for(let bay=0;bay<7;bay++)if(bay!==3)grp('south-window-'+bay,()=>{const a=posts[bay]+.16,c=posts[bay+1]-.16,x=(a+c)/2,w=c-a,lo=1.25,hi=4.08,z=D-.13;b.box(x,(lo+hi)/2,z-.11,w,hi-lo,.05,C.glass,5);for(let j=0;j<=4;j++)b.box(a+w*j/4,(lo+hi)/2,z,.075,hi-lo,.14,C.red,6);for(const y of[lo,3.34,hi])b.box(x,y,z,w,.085,.16,C.red,6);for(let j=0;j<4;j++){const cx=a+w*(j+.5)/4;for(let yy=lo+.22;yy<3.30;yy+=.35)b.box(cx,yy,z+.06,w/4-.13,.025,.04,C.wood,6);}});
   grp('south-door',()=>{const a=posts[3]+.2,c=posts[4]-.2,w=c-a,x=(a+c)/2,lo=H.base,hi=4.08,z=D-.17;b.box(x,(lo+hi)/2,z-.14,w,hi-lo,.08,C.wood,6);for(let j=0;j<=4;j++)b.box(a+w*j/4,(lo+hi)/2,z,.075,hi-lo,.15,C.red,6);for(const y of[lo,1.04,2.36,3.34,hi])b.box(x,y,z,w,.09,.15,C.red,6);for(let j=0;j<4;j++){const cx=a+w*(j+.5)/4;b.box(cx,2.83,z-.05,w/4-.13,.83,.035,C.glass,5);for(let k=0;k<4;k++)b.box(cx,1.18+k*.26,z+.05,w/4-.15,.026,.04,C.gold,6);}});
   grp('south-painted-beam',()=>{b.box(W/2,4.33,D-.05,W,.28,.28,C.paint,6);for(let x=.65;x<W;x+=1.3){b.box(x,4.33,D+.1,.55,.1,.035,C.gold,6);b.box(x,4.33,D+.13,.30,.055,.02,C.stone,24);}});
   grp('south-threshold',()=>{for(let j=0;j<3;j++){const h=.20*(3-j);b.box(W/2,h/2,D+.18+j*.32,5.35,h,.33,C.stone,24);}});
   const cheek=new G.Geometry(),profile=[[-.02,0],[.985,0],[.985,.20],[.345,.60],[-.02,.60]];
   for(let i=0;i<profile.length;i++){const a=profile[i],c=profile[(i+1)%profile.length];cheek.quad([-.11,a[1],a[0]],[.11,a[1],a[0]],[.11,c[1],c[0]],[-.11,c[1],c[0]]);}
   for(let i=1;i<profile.length-1;i++){const a=profile[0],c=profile[i],d=profile[i+1];cheek.tri([-.11,a[1],a[0]],[-.11,c[1],c[0]],[-.11,d[1],d[0]]);cheek.tri([.11,a[1],a[0]],[.11,d[1],d[0]],[.11,c[1],c[0]]);}
   for(const side of[-1,1])b.mesh('107-stair-cheek',cheek,W/2+side*2.785,0,D,1,1,1,C.stone,24);
   grp('threshold-joint',()=>b.box(W/2,.30,D+.0075,5.35,.60,.035,C.stone,24));roof();
  });
  return{id:ID,strategy:'building107-v46',floors:1,originalOutline:true,southBays:7,southPrincipalEntrances:1,southDoorLeaves:4,roofAxes:['east-west'],roofSegments:1,lowerEndHips:true,eaveHeight:H.eave,ridgeHeight:H.ridge,heightMeasured:false,rearElevationVerified:false,identityVerified:false};
 }
 reg('Building107',{id:ID,render:(b,f)=>render(b,f),world,local,width:W,depth:D,heights:H,posts});
}

/* --- 110 --- */
{
 const ID='way/1009052003',O=[-167.306,-309.287],R=Math.atan2(.022,10.436),X=ctx(O,R),{world,local}=X,W=10.436023188552093,D=17.044054241408194;
 const H={base:.12,stone:.83,eave:7,ridge:10,hip:8.02},C={wall:'#e6e5da',stone:'#afb3a9',red:'#854438',roof:'#717a71',tile:'#a4aaa0',dark:'#34443e',glass:'#73867c',green:'#348b79',gold:'#b5a77a'};
 function render(b,f){
  b.id=f.properties.pickId;const poly=f.geometry.coordinates[0].slice(0,-1).map(local),mesh=(name,g,c,mat=24)=>b.mesh('110-'+name,g,0,0,0,1,1,1,c,mat),grp=(name,fn)=>group(b,'110',name,fn);
  const window=q=>{const h=q.hi-q.lo,y=(q.lo+q.hi)/2;b.box(q.x,y,-.065,q.w,h,.035,C.glass,5);for(let i=0;i<=3;i++)b.box(q.x-q.w/2+q.w*i/3,y,.035,.075,h+.10,.18,C.red,6);for(const yy of[q.lo,q.lo+h*.25,q.hi])b.box(q.x,yy,.035,q.w+.075,.075,.18,C.red,6);for(let i=0;i<3;i++){const xx=q.x-q.w/2+q.w*(i+.5)/3;b.box(xx,q.lo+h*.115,.067,q.w/3-.15,.025,.045,C.gold,6);}};
  function wall(name,a,c,holes=[]){const width=Math.hypot(c[0]-a[0],c[1]-a[1]),r=-Math.atan2(c[1]-a[1],c[0]-a[0]);b.local(a[0],0,a[1],r,()=>{
   const levels=[H.base,H.stone,H.eave,...holes.flatMap(q=>[q.lo,q.hi])].filter((v,i,a)=>a.indexOf(v)===i).sort((a,c)=>a-c);
   grp(name+'-wall',()=>{for(let j=1;j<levels.length;j++){const lo=levels[j-1],hi=levels[j],cuts=holes.filter(q=>q.lo<=lo+1e-8&&q.hi>=hi-1e-8).sort((a,c)=>a.x-c.x);let end=0;const bottom=Math.abs(lo-H.base)<1e-8?-.01:lo,piece=(s,e)=>{if(e>s+1e-6)b.box((s+e)/2,(bottom+hi)/2,-.16,e-s,hi-bottom,.32,hi<=H.stone?C.stone:C.wall,24);};for(const q of cuts){piece(end,q.x-q.w/2);end=q.x+q.w/2;}piece(end,width);}});
   grp(name+'-windows',()=>holes.filter(q=>!q.door).forEach(window));
   grp(name+'-trim',()=>{for(const yy of[3.42,6.74])b.box(width/2,yy,.02,width,.09,.10,C.wall,24);b.box(width/2,6.9,.025,width,.21,.13,C.red,6);});
   grp(name+'-doors',()=>{for(const q of holes.filter(q=>q.door)){const lo=name==='east-photo'?H.base+.16:q.lo;b.box(q.x,(lo+q.hi)/2,-.07,q.w,q.hi-lo,.05,C.dark,5);for(const xx of[q.x-q.w/2,q.x,q.x+q.w/2])b.box(xx,(lo+q.hi)/2,.035,.085,q.hi-lo+.10,.18,C.red,6);for(const yy of[lo,q.hi])b.box(q.x,yy,.035,q.w+.1,.09,.18,C.red,6);}});
  });}
  b.local(O[0],0,O[1],R,()=>{
   mesh('base-original-polygon',G.polygon(poly,H.base),C.stone);mesh('ceiling-original-polygon',G.polygon(poly,H.eave-.14),C.wall);
   const southWidth=Math.hypot(poly[2][0]-poly[1][0],poly[2][1]-poly[1][1]),south=Array.from({length:2},(_,floor)=>[.25,.75].map(t=>({x:southWidth*t,w:2.52,lo:floor?4.2:1.05,hi:floor?6.5:3.08}))).flat();
   wall('south-photo',poly[1],poly[2],south);
   b.local(poly[1][0],0,poly[1][1],-Math.atan2(poly[2][1]-poly[1][1],poly[2][0]-poly[1][0]),()=>grp('south-window-inner-frames',()=>{for(const q of south){const h=q.hi-q.lo,lo=q.lo+h*.25+.11,hi=q.hi-.11,w=q.w/3-.22;for(let i=0;i<3;i++){const x=q.x-q.w/2+q.w*(i+.5)/3;for(const xx of[x-w/2,x+w/2])b.box(xx,(lo+hi)/2,-.027,.032,hi-lo+.032,.045,C.red,6);for(const y of[lo,hi])b.box(x,y,-.027,w,.032,.045,C.red,6);}}}));
   const eastWidth=Math.hypot(poly[3][0]-poly[2][0],poly[3][1]-poly[2][1]),fractions=[.16,.39,.63,.86],east=fractions.map(t=>({x:eastWidth*t,w:2.30,lo:4.2,hi:6.5}));
   east.push(...fractions.map((t,i)=>({x:eastWidth*t,w:i===2?1.85:2.30,lo:i===2?H.base:1.05,hi:3.08,door:i===2})));
   wall('east-photo',poly[2],poly[3],east);wall('north-unverified',poly[3],poly[0]);
   grp('east-threshold',()=>b.box(W-.16,H.base+.08,D-eastWidth*.63,.32,.16,1.95,C.stone,24));
   grp('corners',()=>{for(const[x,z]of[[W,D],[W,0],[0,D]])b.box(x,3.92,z,.23,5.92,.23,C.red,6);});
   grp('east-canopy',()=>{const z=D-eastWidth*.63;b.box(W+1.08,3.19,z,2.18,.22,3.35,C.stone,24);for(const dz of[-1.48,1.48])b.box(W+2.01,1.64,z+dz,.15,3.04,.15,C.stone,24);b.box(W+1.03,H.base+.08,z,2.06,.16,3.35,C.stone,24);});
   const cx=W/2,x0=0,x1=W+.62,z0=-.55,z1=D+.55,gn=1.35,gs=D-1.35,profile=x=>H.eave+(H.ridge-H.eave)*Math.pow(Math.max(0,1-Math.abs(x-cx)/(x<cx?cx:x1-cx)),1.34);
   const main=new G.Geometry(),ends=new G.Geometry(),tiles=new G.Geometry(),quad=(g,a,c,z,q,fun,raise=0)=>g.quad([a,fun(a,z)+raise,z],[a,fun(a,q)+raise,q],[c,fun(c,q)+raise,q],[c,fun(c,z)+raise,z]),roof=(x,z)=>profile(x),endRoof=(x,z)=>{const t=z<gn?(z-z0)/(gn-z0):(z1-z)/(z1-gs);return Math.min(profile(x),H.eave+(H.hip-H.eave)*Math.pow(Math.max(0,t),1.18))+.18*Math.pow(Math.abs((x-cx)/(x<cx?cx:x1-cx)),7)*(1-t);};
   for(let i=0;i<28;i++)for(let j=0;j<28;j++)quad(main,x0+(x1-x0)*i/28,x0+(x1-x0)*(i+1)/28,gn+(gs-gn)*j/28,gn+(gs-gn)*(j+1)/28,roof);
   for(const[a,c]of[[z0,gn],[gs,z1]])for(let i=0;i<28;i++)for(let j=0;j<10;j++)quad(ends,x0+(x1-x0)*i/28,x0+(x1-x0)*(i+1)/28,a+(c-a)*j/10,a+(c-a)*(j+1)/10,endRoof);
   for(let z=gn+.12;z<gs-.07;z+=.235)for(let i=0;i<28;i++)quad(tiles,x0+(x1-x0)*i/28,x0+(x1-x0)*(i+1)/28,z,z+.055,roof,.035);
   for(const[a,c]of[[z0,gn],[gs,z1]])for(let x=x0+.12;x<x1-.05;x+=.235)for(let j=0;j<10;j++)quad(tiles,x,x+.055,a+(c-a)*j/10,a+(c-a)*(j+1)/10,endRoof,.035);
   tiles.detailWidth=.025;mesh('north-south-xieshan-main',main,C.roof,2);mesh('north-south-xieshan-lower-hips',ends,C.roof,2);mesh('roof-tile-ribs',tiles,C.tile,2);
   for(const[name,z,col]of[['south',gs+.008,C.red],['north',gn-.008,C.wall]]){const g=new G.Geometry();for(let i=0;i<40;i++){const a=x0+(x1-x0)*i/40,c=x0+(x1-x0)*(i+1)/40,ha=profile(a),hc=profile(c);if(ha>H.hip&&hc>H.hip){const v=[[a,H.hip,z],[c,H.hip,z],[c,hc-.025,z],[a,ha-.025,z]];g.quad(...(name==='north'?v.reverse():v));}}mesh(name+'-gable',g,col,6);}
   grp('roof-trim',()=>{b.box(cx,H.ridge+.10,(gn+gs)/2,.28,.22,gs-gn+.16,C.tile,2);for(const z of[gn,gs])for(let i=0;i<28;i++){const a=x0+(x1-x0)*i/28,c=x0+(x1-x0)*(i+1)/28;b.beam([a,profile(a)+.05,z],[c,profile(c)+.05,z],.12,C.tile,2);}b.box(x1,6.88,D/2,.16,.30,z1-z0,C.red,6);for(const z of[z0,z1]){b.box((x0+x1)/2,6.88,z,x1-x0,.22,.16,C.red,6);for(const x of[.12,x1-.12]){b.box(x,6.88,z,.33,.45,.34,C.green,6);b.box(x,6.57,z,.25,.20,.27,C.green,6);}}for(const z of[gn,gs])b.beam([cx,H.ridge+.1,z],[cx,H.ridge+.5,z+(z<D/2?-.13:.13)],.16,C.tile,2);});
  });
  return{id:ID,strategy:'building110-v46',floors:2,storeysVerified:true,eaveHeight:7,ridgeHeight:10,roofAxis:'north-south',roofType:'xieshan',originalOutline:true,southWindowGroups:2,eastCanopy:true,westSharedBoundary:'way/1009052004',northFacadeVerified:false,eastWindowCountVerified:false,heightMeasured:false};
 }
 reg('Building110',{id:ID,render:(b,f)=>render(b,f),world,local,width:W,depth:D,heights:H});
}

/* --- 111 --- */
{
 const ID='way/1009052004',H={base:.12,eave:7,ridge:9.5,wingRidge:10},C={wall:'#e2e3d8',stone:'#a5afa6',wood:'#914938',red:'#9f4536',glass:'#697e79',dark:'#34413a',roof:'#707a70',tile:'#9ba295',gold:'#aa9867'};
 const NW=[-191.228,-309.02],NE=[-167.306,-309.287],SW=[-191.048,-292.154],SE=[-167.263,-292.243],P=1.3;
 const pt=(u,v)=>{const x=SW[0]*(1-v)+NW[0]*v,z=SW[1]*(1-v)+NW[1]*v;return[x+u*((SE[0]*(1-v)+NE[0]*v)-x),z+u*((SE[1]*(1-v)+NE[1]*v)-z)];};
 function wingIntersection(side,height,z){const q=side==='west'?{o:[-202.373,-308.887],r:.01193303606916781,w:11.145793556315295,p:1.4,overhang:.40}:{o:[-167.306,-309.287],r:Math.atan2(.022,10.436),w:10.4360232,p:1.34,overhang:0};const t=Math.pow(Math.max(0,Math.min(1,(height-H.eave)/(H.wingRidge-H.eave))),1/q.p),half=q.w/2+q.overhang,x=q.w/2+(side==='west'?1:-1)*half*(1-t),co=Math.cos(q.r),si=Math.sin(q.r),localZ=(z-q.o[1]+x*si)/co;return[q.o[0]+x*co+localZ*si,height,z];}
 function roofPoint(u,v){const t=Math.max(0,1-Math.abs(2*v-1)),height=H.eave+(H.ridge-H.eave)*Math.pow(t,P),w=wingIntersection('west',height,pt(0,v)[1]),e=wingIntersection('east',height,pt(1,v)[1]);return[w[0]*(1-u)+e[0]*u,height,w[2]*(1-u)+e[2]*u];}
 function render(b,f){
  b.id=f.properties.pickId;const ring=f.geometry.coordinates[0].slice(0,-1),mesh=(key,g,c,mat=24)=>b.mesh('111-'+key,g,0,0,0,1,1,1,c,mat),grp=(name,fn)=>group(b,'111',name,fn);
  mesh('base',G.polygon(ring,H.base),C.stone);mesh('ceiling',G.polygon(ring,H.eave-.12),C.wall);
  const win=(q,connectLattice=false)=>{const cy=(q.lo+q.hi)/2,h=q.hi-q.lo;b.box(q.x,cy,-.09,q.w,h,.035,C.dark,5);for(const x of[q.x-q.w/2,q.x,q.x+q.w/2])b.box(x,cy,.016,.075,h+.10,.16,C.wood,6);for(const yy of[q.lo,q.lo+.35,q.hi-.30,q.hi])b.box(q.x,yy,.026,q.w+.09,.065,.17,C.wood,6);const latticeLo=q.lo+.35,latticeHi=q.hi-.30;for(const x of[q.x-q.w*.34,q.x-q.w*.16,q.x+q.w*.16,q.x+q.w*.34])b.box(x,connectLattice?(latticeLo+latticeHi)/2:cy+.10,.044,.025,connectLattice?latticeHi-latticeLo:h-.72,.038,C.wood,6);b.box(q.x,q.lo-.09,.018,q.w+.20,.10,.21,C.stone,24);};
  function face(name,a,c,holes){const width=Math.hypot(c[0]-a[0],c[1]-a[1]),r=-Math.atan2(c[1]-a[1],c[0]-a[0]);b.local(a[0],0,a[1],r,()=>{
   const levels=[-.01,H.eave,...holes.flatMap(q=>[q.lo,q.hi])].sort((a,b)=>a-b).filter((v,i,a)=>i===0||v-a[i-1]>1e-8);
   grp(name+'-wall',()=>{for(let i=1;i<levels.length;i++){const lo=levels[i-1],hi=levels[i],cuts=holes.filter(q=>q.lo<=lo+1e-8&&q.hi>=hi-1e-8).sort((a,b)=>a.x-b.x);let cursor=0;const part=(s,e)=>{if(e>s+1e-7)b.box((s+e)/2,(lo+hi)/2,-.14,e-s,hi-lo,.28,(hi<1.0||(name==='south'&&hi<=Math.min(...holes.map(q=>q.lo))+1e-8))?C.stone:C.wall,24);};for(const q of cuts){part(cursor,q.x-q.w/2);cursor=q.x+q.w/2;}part(cursor,width);}});
   grp(name+'-windows',()=>holes.forEach(q=>win(q,name==='south')));
   if(name==='south'||name==='north')grp(name+'-trim',()=>{b.box(width/2,.73,.02,width,.10,.12,C.stone,24);b.box(width/2,3.61,.02,width,.075,.11,C.stone,24);b.box(width/2,6.80,.025,width,.32,.15,C.red,6);});
  });}
  const southWidth=Math.hypot(SE[0]-SW[0],SE[1]-SW[1]),northWidth=Math.hypot(NE[0]-NW[0],NE[1]-NW[1]),holes=w=>[0,1].flatMap(f=>Array.from({length:6},(_,i)=>({x:w*(i+.5)/6,w:2.28,lo:1.01+3.35*f,hi:3.03+3.35*f})));
  face('south',SW,SE,holes(southWidth));face('north',NE,NW,holes(northWidth));face('east-shared',SE,NE,[]);face('west-shared',NW,[-191.065,-293.608],[]);face('west-shared-short',[-191.065,-293.608],SW,[]);
  const roof=new G.Geometry(),tile=new G.Geometry(),nu=48,nv=24,patch=(g,u0,u1,v0,v1,dy=0)=>g.quad(...[roofPoint(u0,v0),roofPoint(u1,v0),roofPoint(u1,v1),roofPoint(u0,v1)].map(q=>[q[0],q[1]+dy,q[2]]));
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++)patch(roof,i/nu,(i+1)/nu,-.025+1.05*j/nv,-.025+1.05*(j+1)/nv);
  for(let i=0;i<103;i++)for(let j=0;j<nv;j++)patch(tile,i/103,Math.min(1,i/103+.003),-.025+1.05*j/nv,-.025+1.05*(j+1)/nv,.028);
  tile.detailWidth=.04;mesh('roof-surface',roof,C.roof,2);mesh('roof-tiles',tile,C.tile,2);
  grp('ridge',()=>{const a=roofPoint(0,.5),c=roofPoint(1,.5);b.beam([a[0],a[1]+.09,a[2]],[c[0],c[1]+.09,c[2]],.22,C.tile,2);});
  grp('eaves',()=>{for(const v of[-.025,1.025]){const a=roofPoint(0,v),c=roofPoint(1,v);b.beam([a[0],6.89,a[2]],[c[0],6.89,c[2]],.20,C.red,6);for(let i=0;i<103;i++){const q=roofPoint((i+.5)/103,v);b.box(q[0],6.97,q[2],.12,.10,.24,C.tile,2);b.box(q[0],6.78,q[2],.07,.10,.16,C.gold,6);}}});
  return{id:ID,strategy:'building111-v46',floors:2,storeysVerified:true,originalOutline:true,roofAxis:'east-west',eaveHeight:H.eave,ridgeHeight:H.ridge,sharedWalls:['east','west'],entryInvented:false,allFacadesVerified:false,heightsMeasured:false};
 }
 reg('Building111',{id:ID,render:(b,f)=>render(b,f),roofPoint,wingIntersection,pt,heights:H});
}

/* --- 120 --- */
{
 const ID='way/1075644751',O=[109.539,-359.441],R=Math.atan2(1.521,13.391),X=ctx(O,R),{world,local}=X,W=13.477103620585545,D=20.978734018047895;
 const H={base:.20,eave:5,ridge:8.4},C={brick:'#7f8785',stone:'#bcbeb6',red:'#833b30',roof:'#68716b',tile:'#929b92',glass:'#687974',dark:'#293831',green:'#437969',gold:'#baac6e'};
 function render(b,f){
  b.id=f.properties.pickId;const poly=f.geometry.coordinates[0].slice(0,-1).map(local),mesh=(name,g,c,mat=30)=>b.mesh('120-'+name,g,0,0,0,1,1,1,c,mat),grp=(name,fn)=>group(b,'120',name,fn);
  function face(name,a,c,holes=[],decorate=false){const width=Math.hypot(c[0]-a[0],c[1]-a[1]);b.local(a[0],0,a[1],-Math.atan2(c[1]-a[1],c[0]-a[0]),()=>{
   const levels=[H.base,.44,.92,H.eave,...holes.flatMap(q=>[q.lo,q.hi])].filter((v,i,a)=>a.indexOf(v)===i).sort((a,c)=>a-c);
   grp(name+'-brick',()=>{for(let i=1;i<levels.length;i++){const lo=levels[i-1],hi=levels[i],cuts=holes.filter(q=>q.lo<=lo&&q.hi>=hi).sort((a,c)=>a.x-c.x);let end=0;const block=(a,c)=>{if(c>a)b.box((a+c)/2,(lo+hi)/2,-.18,c-a,hi-lo,.36,hi<=.44?C.stone:C.brick,hi<=.44?24:30);};for(const q of cuts){block(end,q.x-q.w/2);end=q.x+q.w/2;}block(end,width);}});
   grp(name+'-stone-bands',()=>{for(const yy of[.44,.92]){const door=holes.find(q=>q.door);if(door){const a=door.x-door.w/2,c=door.x+door.w/2;b.box(a/2,yy,.035,a,.1,.08,C.stone,24);b.box((c+width)/2,yy,.035,width-c,.1,.08,C.stone,24);}else b.box(width/2,yy,.035,width,.1,.08,C.stone,24);}});
   if(!decorate)return;
   grp('east-four-window-bays',()=>{for(const q of holes.filter(q=>!q.door)){const h=q.hi-q.lo,y=(q.lo+q.hi)/2;b.box(q.x,y,-.1,q.w,h,.04,C.glass,5);for(let j=0;j<=4;j++)b.box(q.x-q.w/2+q.w*j/4,y,.02,.065,h+.06,.18,C.red,6);for(const yy of[q.lo,1.28,3.43,3.91,q.hi])b.box(q.x,yy,.035,q.w+.07,.07,.19,C.red,6);for(let j=0;j<4;j++){const x=q.x-q.w/2+q.w*(j+.5)/4;b.box(x,4.19,.04,q.w/4-.08,.045,.13,C.red,6);}}});
   const q=holes.find(q=>q.door);grp('east-central-recess',()=>{b.box(q.x,2.32,-1.16,q.w,4.24,.12,C.dark,5);for(const dx of[-q.w/2,0,q.w/2])b.box(q.x+dx,2.32,-1.08,.1,4.25,.15,C.red,6);for(const dx of[-q.w/2,q.w/2])b.box(q.x+dx,2.46,-.64,.15,4.5,1.28,C.brick,30);b.box(q.x,H.base+.06,-.58,q.w,.12,1.16,C.stone,24);b.box(q.x,.15,.30,q.w+.28,.30,.66,C.stone,24);});
   grp('east-recess-soffit',()=>b.box(q.x,4.50,-.64,q.w+.15,.12,1.28,C.brick,30));
   grp('east-red-columns-and-frieze',()=>{for(let j=0;j<=5;j++){const x=.44+(width-.88)*j/5;b.cyl(x,.92,.07,.11,3.72,C.red,10,1,6);b.box(x,4.63,.09,.28,.22,.25,C.green,6);b.box(x,4.71,.115,.16,.06,.27,C.gold,6);}b.box(width/2,4.72,.055,width-.6,.36,.23,C.red,6);b.box(width/2,4.94,.12,width+.16,.14,.31,C.red,6);});
  });}
  b.local(O[0],0,O[1],R,()=>{
   mesh('original-polygon-base',G.polygon(poly,H.base),C.stone,24);mesh('ceiling',G.polygon(poly,H.eave-.12),C.brick,30);
   face('south-gray-gable-wall',poly[0],poly[4]);face('north-unverified',poly[2],poly[1]);face('west-unverified',poly[1],poly[0]);
   const width=Math.hypot(poly[2][0]-poly[4][0],poly[2][1]-poly[4][1]),bay=(width-.88)/5,holes=Array.from({length:5},(_,j)=>({x:.44+bay*(j+.5),w:bay-.30,lo:j===2?H.base:.94,hi:4.52,door:j===2}));face('east-photo',poly[4],poly[2],holes,true);
   const cx=W/2,x0=-.52,x1=W+.52,z0=-.22,z1=D+.22,profile=x=>H.eave+(H.ridge-H.eave)*Math.pow(Math.max(0,1-Math.abs(x-cx)/(cx+.52)),1.45),roof=new G.Geometry(),tiles=new G.Geometry(),quad=(g,a,c,z,q,dy=0)=>g.quad([a,profile(a)+dy,z],[a,profile(a)+dy,q],[c,profile(c)+dy,q],[c,profile(c)+dy,z]);
   for(let i=0;i<32;i++)for(let j=0;j<24;j++)quad(roof,x0+(x1-x0)*i/32,x0+(x1-x0)*(i+1)/32,z0+(z1-z0)*j/24,z0+(z1-z0)*(j+1)/24);
   for(let z=z0+.08;z<z1-.05;z+=.235)for(let i=0;i<32;i++)quad(tiles,x0+(x1-x0)*i/32,x0+(x1-x0)*(i+1)/32,z,z+.045,.032);
   tiles.detailWidth=.025;mesh('single-north-south-curved-roof',roof,C.roof,2);mesh('batched-roof-tile-ribs',tiles,C.tile,2);
   for(const[name,z]of[['south',D],['north',0]]){const g=new G.Geometry();for(let i=0;i<32;i++){const a=W*i/32,c=W*(i+1)/32,p=[[a,H.eave,z],[c,H.eave,z],[c,profile(c)-.03,z],[a,profile(a)-.03,z]];if(name==='north')p.reverse();g.quad(...p);}mesh(name+'-gray-brick-gable',g,C.brick,30);}
   grp('hard-gable-roof-trim',()=>{b.box(cx,H.ridge+.09,D/2,.3,.18,z1-z0+.08,C.tile,2);for(const z of[z0,z1])for(let i=0;i<32;i++){const a=x0+(x1-x0)*i/32,c=x0+(x1-x0)*(i+1)/32;b.beam([a,profile(a)-.1,z],[c,profile(c)-.1,z],.13,C.stone,24);b.beam([a,profile(a)+.03,z],[c,profile(c)+.03,z],.09,C.tile,2);}for(const x of[x0,x1]){b.box(x,4.94,D/2,.18,.17,z1-z0,C.red,6);for(let z=z0+.11;z<z1;z+=.235){b.cyl(x,4.98,z,.075,.12,C.tile,8,1,2);b.box(x,4.79,z,.19,.16,.065,C.gold,6);}}for(const z of[z0,z1])b.beam([cx,H.ridge,z],[cx,H.ridge+.33,z+(z<D/2?-.12:.12)],.13,C.tile,2);});
  });
  return{id:ID,strategy:'building120-v46',roofAxis:'north-south',roofRidges:1,roofType:'curved-hard-gable',floors:1,oneTallFrontStoreyObserved:true,eastBays:5,eastWindowBays:4,entranceDirection:'east',centralRecess:true,southGableColor:'gray-brick',originalOutline:true,northFacadeVerified:false,westFacadeVerified:false,heightMeasured:false,internalMezzanineVerified:false};
 }
 reg('Building120',{id:ID,render:(b,f)=>render(b,f),world,local,width:W,depth:D,heights:H});
}

/* --- 136 --- */
{
 const ID='way/876533979';
 function render(b,f,add){
  const copy={...f,properties:{...f.properties,floors:5,height:15,roofTreatment:'flat',architecture:{...f.properties.architecture,strategy:'footprint'}}};
  const result=A.footprint(b,copy,add,{key:'136-five-floor-fit',height:15,floors:5,roof:'flat',style:'dorm'});
  return{...result,id:ID,strategy:'building136-five-floor-v46',mainBarFloors:5,officialUnits:[4,6],heightMeasured:false,sourceOutline:true,facadesVerified:false,eastWingAltered:false,entranceVerified:false,limits:'Five floors of the 28 main bar are supported by the official unit list. The unchanged 15 m envelope and inherited opening rhythm are unmeasured; 137 and the exact joint/facades remain separate unresolved work.'};
 }
 reg('Building136',{id:ID,render});
}

/* --- 144 --- */
{
 const ID='way/849765891',O=[-681.318,-26.015],U=[.9937702097,-.1114485099],V=[.1114485099,.9937702097],H=15.35,FH=3.03;
 const pieces=[{a:0,b:48.8,d:17.93,setback:6.3,cross:[8.4,39.0]},{a:48.8,b:71.45,d:13.30,setback:5.7,cross:[57.61,70.19]}];
 const P=(u,v,y)=>[O[0]+U[0]*u+V[0]*v,y,O[1]+U[1]*u+V[1]*v],rect=(a,b,c,d)=>({type:'Polygon',coordinates:[[P(a,c,0),P(b,c,0),P(b,d,0),P(a,d,0),P(a,c,0)].map(p=>[p[0],p[2]])]});
 function render(b,f){
  const id=f.properties.pickId,old=[b.origin,b.rotation,b.id,b.anim];b.id=id;b.anim=0;
  const upQuad=(g,...ps)=>{if((ps[1][2]-ps[0][2])*(ps[2][0]-ps[0][0])-(ps[1][0]-ps[0][0])*(ps[2][2]-ps[0][2])<0)ps.reverse();g.quad(...ps);};
  const mesh=(key,g,col,mat=24)=>{b.id=id;b.mesh('144-'+key,g,0,0,0,1,1,1,col,mat);};
  const box=(key,u,v,y,w,d,h,col,mat=24)=>{const p=P(u,v,y);b.local(p[0],0,p[2],-Math.atan2(U[1],U[0]),()=>b.mesh('144-'+key,b.geo('144-unit-box',G.box),0,y,0,w,h,d,col,mat));};
  const pane=(key,a,c,y,h,col='#638682')=>box(key,(a+c)/2,-.045,y+h/2,c-a,.06,h,col,28);
  const northBay=(a,c,floor)=>{const y=.62+floor*FH;pane('north-window-band',a,c,y,1.63);box('north-sill',(a+c)/2,-.07,y-.07,c-a+.10,.15,.14,'#e4e1d7');for(let j=1;j<4;j++)box('north-window-frame',a+(c-a)*j/4,-.095,y+.82,.045,.08,1.68,'#dfdfd5',29);};
  try{
   mesh('red-body',F.walls(f.geometry,.34,H),'#bd6650',18);mesh('gray-base',F.walls(f.geometry,.02,.34),'#aaa79d',10);mesh('terrace-slab',F.surface(f.geometry,H+.02),'#747d72',22);
   const allCross=pieces.flatMap(p=>p.cross);for(let floor=0;floor<5;floor++)for(let a=.65;a<48.3;a+=2.32){const c=Math.min(a+2.22,48.3);if(allCross.some(x=>Math.abs((a+c)/2-x)<1.8))continue;northBay(a,c,floor);}
   const east=pieces[1],bay=(east.b-east.a)/9;for(let floor=0;floor<5;floor++)for(let j=0;j<9;j++){if(j===3||j===8||(floor===0&&(j===4||j===5)))continue;northBay(east.a+j*bay+.10,east.a+(j+1)*bay-.10,floor);}
   box('61a-north-entry',61.48,-.12,1.39,3.22,.08,2.10,'#384f49',28);box('61a-entry-divider',61.48,-.17,1.39,.07,.06,2.10,'#d4d6ce');
   for(let i=0;i<5;i++)box('61a-north-steps',61.38,-1.65+i*.33,.035+i*.032,5.20,.33,.07+i*.064,'#b8b9ad',10);
   box('61a-east-exit',71.475,6.54,1.43,.07,1.70,2.16,'#40564f',28);
   for(let floor=1;floor<5;floor++)box('61a-east-corridor-window',71.475,6.54,1.55+floor*FH,.07,1.38,1.55,'#607d77',28);
   for(const p of pieces){
    const attic=rect(p.a+.15,p.b-.15,p.setback,p.d-.14);mesh('white-attic-'+p.a,F.walls(attic,H,18.05),'#deded4');
    const roof=new G.Geometry(),ridge=(p.setback+p.d)/2,roofY=v=>18.05+2.05*(1-Math.abs(v-ridge)/(ridge-p.setback));
    for(let i=0;i<64;i++)for(const[a,c]of[[p.setback,ridge],[ridge,p.d]]){const u=p.a+(p.b-p.a)*i/64,w=p.a+(p.b-p.a)*(i+1)/64;roof.quad(P(u,a,roofY(a)),P(u,c,roofY(c)),P(w,c,roofY(c)),P(w,a,roofY(a)));}
    mesh('main-red-roof-'+p.a,roof,'#b9674e',19);
    const ends=new G.Geometry();ends.tri(P(p.a+.15,p.setback,18.05),P(p.a+.15,p.d,18.05),P(p.a+.15,ridge,20.1));ends.tri(P(p.b-.15,p.d,18.05),P(p.b-.15,p.setback,18.05),P(p.b-.15,ridge,20.1));mesh('main-white-gable-ends-'+p.a,ends,'#deded4');
    const lip=new G.Geometry();lip.quad(P(p.a,0,H+.12),P(p.a,1.75,H+.74),P(p.b,1.75,H+.74),P(p.b,0,H+.12));mesh('north-terrace-roof-lip-'+p.a,lip,'#b56850',19);
    for(let u=p.a+.7;u<p.b-.4;u+=2.35)if(p.a===0){box('sixth-north-window',u,p.setback-.045,H+1.42,1.45,.08,1.38,'#65847d',28);box('sixth-south-window',u,p.d+.035,H+1.35,1.55,.07,1.50,'#65847d',28);}
    if(p.a>40)for(const c of[52.60,65.20]){box('61a-sixth-terrace-door',c,p.setback-.045,H+1.02,1.55,.08,2.04,'#354e46',28);for(const dx of[-2.03,2.03])box('61a-sixth-terrace-window',c+dx,p.setback-.045,H+1.18,1.40,.08,.82,'#638178',28);}
    for(const[j,c]of p.cross.entries()){const w=p.a>40?1.24:1.55,g=rect(c-w,c+w,.12,p.setback+.14);mesh('cross-white-walls-'+p.a+'-'+j,F.walls(g,H,17.74),'#dadbd3');const gable=new G.Geometry();gable.tri(P(c+w,.10,17.73),P(c-w,.10,17.73),P(c,.10,19.08));mesh('north-cross-gable-'+p.a+'-'+j,gable,'#e0e1d8');const q=new G.Geometry();upQuad(q,P(c-w,.10,17.76),P(c,.10,19.10),P(c,ridge,20.10),P(c-w,ridge,18.47));upQuad(q,P(c,.10,19.10),P(c+w,.10,17.76),P(c+w,ridge,18.47),P(c,ridge,20.10));mesh('north-cross-roof-'+p.a+'-'+j,q,'#bb6c55',19);box('north-light-stair-strip',c,-.025,H/2,2.6,.075,H-.06,'#d4d5cc');for(let floor=0;floor<5;floor++)for(const dx of[-.37,.37])box('north-stair-light',c+dx,-.09,1.45+floor*FH,.60,.07,1.20,'#5b7770',28);for(const dx of[-.31,.31])box('north-cross-end-light',c+dx,.035,17.89,.50,.075,.64,'#536a66',28);}
    if(p.a>40)for(const c of[52.60,65.20]){const q=new G.Geometry();q.tri(P(c+1.0,p.setback-.03,18.02),P(c-1.0,p.setback-.03,18.02),P(c,p.setback-.03,19.33));mesh('east-small-white-gable-'+c,q,'#dfdfd4');const r=new G.Geometry();upQuad(r,P(c-1.06,p.setback-.20,18.08),P(c,p.setback-.20,19.38),P(c,ridge,19.42),P(c-1.06,ridge,18.35));upQuad(r,P(c,p.setback-.20,19.38),P(c+1.06,p.setback-.20,18.08),P(c+1.06,ridge,18.35),P(c,ridge,19.42));mesh('east-small-red-gable-'+c,r,'#b96952',19);}
   }
   for(const p of pieces)for(let floor=0;floor<(p.a>40?6:5);floor++)for(let u=p.a+(p.a>40?bay/2:1.2);u<p.b-1;u+=(p.a>40?bay:2.32)){box('south-window-fit',u,p.d+.04,1.55+floor*FH,2.15,.075,1.63,'#5e7b75',28);box('south-white-sill-fit',u,p.d+.08,.67+floor*FH,2.26,.12,.14,'#e1e0d7');}
  }finally{[b.origin,b.rotation,b.id,b.anim]=old;}
  return{id:ID,model:'144-red-terrace-and-cross-roofs',sourceOutline:true,displayFloors:6,official61Floors:6,heightMeasured:false,eastAddress61AExtentVerified:false,official61AFloors:6,officialEastNorthPlanRegistered:true,allFacadesVerified:false,westernRoofDetailsVerified:false};
 }
 reg('Building144',{id:ID,render:(b,f)=>render(b,f),P,pieces});
}

/* --- 151 --- */
{
 const ID='way/849765899',O=[-815.419,-132.475],R=Math.atan2(.977,43.181),X=ctx(O,R),{local}=X;
 const H={base:.12,front:3.5,split:3.2,main:7.3},C={wall:'#dddeda',stone:'#b2aaa1',red:'#a35645',roof:'#858c87',glass:'#607b7e',frame:'#a9b0aa',dark:'#354749'};
 function parts(f){const g={type:'Polygon',coordinates:f.geometry.coordinates.map(r=>r.map(local))};return{g,front:A.clipGeometry(g,[-100,-100,100,H.split]),main:A.clipGeometry(g,[-100,H.split,100,100])};}
 function render(b,f){
  b.id=f.properties.pickId;const q=parts(f),mesh=(key,g,c,mat=24)=>b.mesh('151-'+key,g,0,0,0,1,1,1,c,mat),grp=(key,fn)=>group(b,'151',key,fn);
  function wall(key,a,c,height,holes=[],bottom=H.base,trim=true){const w=Math.hypot(c[0]-a[0],c[1]-a[1]),rot=-Math.atan2(c[1]-a[1],c[0]-a[0]);b.local(a[0],0,a[1],rot,()=>{const levels=[bottom,height,...holes.flatMap(h=>[h.lo,h.hi])].filter(v=>v>=bottom&&v<=height).filter((v,i,s)=>s.indexOf(v)===i).sort((a,c)=>a-c);grp(key,()=>{for(let i=1;i<levels.length;i++){const lo=levels[i-1],hi=levels[i],cuts=holes.filter(h=>h.lo<=lo+1e-8&&h.hi>=hi-1e-8).sort((a,c)=>a.x-c.x);let p=0;const piece=(a,c)=>{if(c>a+1e-7)b.box((a+c)/2,(lo+hi)/2,-.13,c-a,hi-lo,.26,hi<.7?C.stone:C.wall,24);};for(const h of cuts){piece(p,h.x-h.w/2);p=h.x+h.w/2;}piece(p,w);}for(const h of holes){const y=(h.lo+h.hi)/2,hh=h.hi-h.lo;b.box(h.x,y,-.10,h.w,hh,.045,h.door?C.dark:C.glass,28);const count=h.continuous?Math.max(1,Math.round(h.w/1.6)):3;for(let k=0;k<=count;k++)b.box(h.x-h.w/2+h.w*k/count,y,.024,.07,hh+.06,.15,C.frame,29);for(const yy of[h.lo,h.lo+hh*.70,h.hi])b.box(h.x,yy,.025,h.w+.07,.075,.16,C.frame,29);}if(trim){b.box(w/2,height-.28,.013,w,.56,.14,C.red,24);if(height>6&&bottom<3)b.box(w/2,3.65,.015,w,.38,.16,C.red,24);}});});}
  b.local(O[0],0,O[1],R,()=>{
   mesh('original-base',F.surface(q.g,H.base),C.stone);mesh('low-front-flat-roof',F.surface(q.front,H.front),C.roof,22);mesh('two-storey-flat-roof',F.surface(q.main,H.main),C.roof,22);
   for(const[name,g,h]of[['front',q.front,H.front],['main',q.main,H.main]])for(const pg of F.polygons(g))for(const ring of pg)for(let i=1;i<ring.length;i++){const a=ring[i-1],c=ring[i],w=Math.hypot(c[0]-a[0],c[1]-a[1]),step=Math.abs(a[1]-H.split)<1e-7&&Math.abs(c[1]-H.split)<1e-7;if(name==='front'&&step)continue;if(name==='main'&&step){wall('north-upper-strip',a,c,h,[{x:w/2,w:w-.6,lo:4.55,hi:6.56,continuous:true}],H.front);continue;}if(name==='front'){wall('low-glass-'+i,a,c,h,w>3?[{x:w/2,w:w-.35,lo:.70,hi:3.24,continuous:true}]:[],H.base,false);continue;}const holes=[];if(w>3.4){const count=Math.max(1,Math.floor(w/4.35)),stride=w/count;for(let floor=0;floor<2;floor++)for(let k=0;k<count;k++)holes.push({x:(k+.5)*stride,w:Math.min(2.55,stride*.66),lo:floor?4.65:1.10,hi:floor?6.38:2.96});}wall('body-'+i,a,c,h,holes);}
   grp('north-entry',()=>{const x=22.6,w=3.15;b.box(x,1.78,-.10,w,3.18,.14,C.dark,28);for(const xx of[x-w/2,x,x+w/2])b.box(xx,1.78,-.20,.08,3.18,.13,C.frame,29);b.box(x,3.34,-.25,3.55,.15,.65,C.frame,29);for(let i=0;i<3;i++)b.box(x,.10+i*.13,-.42+i*.13,3.55,.20+i*.26,.30,C.stone,24);});
   grp('west-exterior-stair',()=>{const n=16,z0=3.65,run=7.0,w=1.50;for(let i=0;i<n;i++){const h=.12+(i+1)*3.42/n;b.box(-w/2,h/2,z0+run*(i+.5)/n,w,h,run/n+.015,C.red,24);}for(const x of[-w,-.03]){b.beam([x,1.0,z0],[x,4.42,z0+run],.055,C.frame,29);for(let i=0;i<=n;i+=2){const z=z0+run*i/n,y=.12+3.42*i/n;b.box(x,y+.45,z,.045,.90,.045,C.frame,29);}}});
  });
  return{id:ID,strategy:'building151-v46',originalOutline:true,observedStoreys:2,frontGalleryHeight:H.front,bodyHeight:H.main,frontGalleryDepth:H.split,heightsMeasured:false,completeSouthFacadeVerified:false,internalFloorsVerified:false,windowsProportionalFit:true};
 }
 reg('Building151',{id:ID,render:(b,f)=>render(b,f),parts,local,heights:H});
}

BK.registerZone('m2b-east-south',zoneSpecs);
A.render=function(b,f,add){const fn=builders.get(f?.properties?.id);return fn?fn(b,f,add):previous(b,f,add);};
})(YY);
