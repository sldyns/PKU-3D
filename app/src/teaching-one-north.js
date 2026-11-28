/* PKU's published First Teaching Building inventory shows the small tiled door
 * in a long elevation; the opposite long elevation has the documented south
 * terrace. The north canopy projection and ramp rise are photo fits. */
(function(Y){
'use strict';
const M=Y.M,G=Y.Geo,angle=Math.atan2(3.831,60.474),c=Math.cos(angle),s=Math.sin(angle);
const origin=[-1.981,42.582],mid=30.3,back=.40,roofHalf=2.14;
const stem='teaching-one-north-',owner=48;
function world(u,v){return [origin[0]+c*u+s*v,origin[1]-s*u+c*v];}
function local(x,z){return [c*(x-origin[0])-s*(z-origin[1]),s*(x-origin[0])+c*(z-origin[1])];}
const keys=new Set(['015-door-back-body','015-long-windows-box','015-waist-and-panels-box']);
function fit(key,rows,spatial,geometry){
 if(!keys.has(key))return null;
 const result=[];
 let changed=0;
 for(let i=0;i<rows.length;i+=28){
  const row=rows.slice(i,i+28),[u,v]=local(row[12],row[14]);
  if(row[21]===owner){
   if(key==='015-door-back-body'&&Math.abs(row[0]-1)<1e-5&&Math.abs(row[2])<1e-5){
    // Move only the north end of the narrow central solid. Keep its southern
    // edge at 17.8, still flush against the existing recessed south door.
    const n=back/17.8;
    const m=M.identity();m[0]-=n*s*s;m[2]=-n*s*c;m[8]=-n*s*c;m[10]-=n*c*c;
    const offset=back+n*(origin[0]*s+origin[1]*c);m[12]=s*offset;m[14]=c*offset;
    row.set(M.multiply(m,row.subarray(0,16)));changed++;
   }
   if(key==='015-long-windows-box'&&Math.abs(u-mid)<1.3&&v>-.2&&v<0&&row[13]<3.5){changed++;continue;}
   // The inventory photograph resolves a broad middle pane between narrow
   // side lights. Repeat the pair only on the photographed north classroom bays.
   if(key==='015-long-windows-box'&&Math.abs(v+.10)<.015&&Math.abs(row[5]-2.70)<.005&&
      [3.6,8.5,13.4,18.3,23.2,37.4,42.3,47.2,52.1,57].some(x=>Math.abs(x-u)<.015)){
    for(const dx of [-.88,.88]){
     const bar=row.slice(),p=world(u+dx,v);bar[12]=p[0];bar[14]=p[1];result.push(...bar);
    }
    changed++;continue;
   }
   if(key==='015-waist-and-panels-box'&&Math.abs(v+.025)<.01&&row[13]<.6&&Math.hypot(row[0],row[2])>60){
    // The full-length north plinth is interrupted by the door, like the south plinth.
    for(const centre of [(mid-1.5)/2,(mid+1.5+60.6)/2]){
     const half=row.slice(),p=world(centre,v),ratio=(mid-1.5)/60.6;
     half[0]*=ratio;half[2]*=ratio;half[12]=p[0];half[14]=p[1];result.push(...half);
    }
    changed++;continue;
   }
  }
  result.push(...row);
 }
 if(!changed)return null;
 const data=new Float32Array(result);
 return {data,geometry,spatial:Y.Visibility.prepare(data,geometry),count:data.length/28};
}
function emit(engine){
 const center=world(mid,0),frame=M.transform([center[0],0,center[1]],[1,1,1],angle);
 const cube=G.box(),metal='#8c928b',stone='#aaa99b',wood='#854536',dark='#59392f';
 function draw(key,shape,colour,mat,m=M.identity()){engine.add(stem+key,shape,M.multiply(frame,m),colour,[mat,owner,0,0]);}
 function box(key,x,y,z,w,h,d,colour,mat){draw(key,cube,colour,mat,M.transform([x,y,z],[w,h,d]));}
 function segment(key,a,b,width,depth,colour,mat){
  const dir=M.sub(b,a),unit=M.norm(dir),across=M.norm(M.cross([0,0,1],unit)),normal=M.cross(across,unit);
  const mat4=new Float32Array([...M.mul(across,width),0,...dir,0,...M.mul(normal,depth),0,...M.mul(M.add(a,b),.5),1]);
  draw(key,cube,colour,mat,mat4);
 }
 // Real jamb returns and lintel fill the outer shell around the closed leaves.
 for(const sign of [-1,1])box('reveal',sign*1.37,1.70,back/2,.26,3.40,back,'#92958d',30);
 box('lintel',0,(10.65+3.40)/2,back/2,3,10.65-3.40,back,'#92958d',30);
 box('threshold',0,.155,-.67,3,.31,2.08,stone,24);
 const upper=3.38,transom=2.38,base=.31,glass='#686c61';
 box('door-glass',0,(base+upper)/2,.285,2.48,upper-base,.065,glass,5);
 for(const x of [-1.20,0,1.20])box('frame',x,(base+upper)/2,.215,.075,upper-base,.10,wood,20);
 for(const h of [base+.07,transom,upper-.05])box('frame',0,h,.21,2.44,.11,.12,dark,20);
 // The round motif crosses the two leaves. The adjacent transom has horizontal bars.
 const medallion=G.cylinder(24);
 const disc=M.identity();disc[0]=.31;disc[5]=0;disc[6]=-.052;disc[9]=.31;disc[10]=0;
 disc[13]=1.24;disc[14]=.175;draw('door-roundel',medallion,'#95714d',20,disc);
 box('frame',0,1.24,.11,.034,.61,.04,dark,20);
 for(const h of [2.61,2.83,3.05])box('frame',0,h,.19,2.36,.035,.06,wood,20);
 for(const x of [-1.11,1.11])box('frame',x,2.87,.15,.07,.90,.06,wood,20);
 // Two side brackets support the gray cover above a red timber fascia.
 for(const x of [-1.47,1.47]){
  box('bracket',x,3.43,-.58,.18,.18,1.27,wood,20);
  segment('bracket',[x,2.97,-.05],[x,3.43,-.98],.16,.15,wood,20);
 }
 box('bracket',0,3.49,-1.23,3.96,.18,.19,dark,20);
 function height(t){return 3.99-.56*t+.11*t*t;}
 const at=(x,t,dy)=>[x,height(t)+dy,-.02-1.62*t];
 const cover=new G.Geometry(),rib=new G.Geometry(),tileRadius=.075;
 for(let j=0;j<8;j++){
  const a=j/8,b=(j+1)/8;
  cover.quad(at(-roofHalf,a,0),at(roofHalf,a,0),at(roofHalf,b,0),at(-roofHalf,b,0));
  cover.quad(at(-roofHalf,b,-.08),at(roofHalf,b,-.08),at(roofHalf,a,-.08),at(-roofHalf,a,-.08));
  for(const x of [-roofHalf,roofHalf])cover.quad(at(x,a,0),at(x,b,0),at(x,b,-.08),at(x,a,-.08));
  for(let k=0;k<8;k++){
   const p=k*Math.PI/8,q=(k+1)*Math.PI/8;
   const profile=(t,phase)=>at(tileRadius*Math.cos(phase),t,tileRadius*Math.sin(phase));
   rib.quad(profile(a,p),profile(b,p),profile(b,q),profile(a,q));
   if(j===7)rib.tri(at(0,1,0),profile(1,q),profile(1,p));
  }
 }
 cover.quad(at(-roofHalf,1,0),at(roofHalf,1,0),at(roofHalf,1,-.08),at(-roofHalf,1,-.08));
 draw('canopy',cover,'#757b78',25);
 for(let i=-10;i<=10;i++)draw('tile-roll',rib,'#89908a',25,M.transform([i*.204,0,0]));
 // The approach in the photograph runs parallel to the facade, on the
 // observer's left when facing the north door, with a low metal guard.
 const lo=1.5,hi=7.7,top=x=>.31-(x-lo)/(hi-lo)*.285;
 const surf=new G.Geometry(),point=(x,z)=>[x,top(x),z],outer=-1.69,inner=-.16;
 surf.quad(point(lo,outer),point(lo,inner),point(hi,inner),point(hi,outer));
 surf.quad([lo,0,outer],point(lo,outer),point(hi,outer),[hi,0,outer]);
 surf.quad([hi,0,inner],point(hi,inner),point(lo,inner),[lo,0,inner]);
 draw('ramp',surf,stone,24);
 for(const x of [lo,3.5,5.6,hi])box('rail-post',x,top(x)+.39,-1.58,.048,.78,.048,metal,29);
 for(const height of [.30,.78])segment('rail',[lo,top(lo)+height,-1.58],[hi,top(hi)+height,-1.58],.046,.048,metal,29);
}
Y.TeachingOneNorth={emit,handles:key=>keys.has(key),fit,world,local};
})(YY);
