/* 老地学楼. The three-part entrance is photographed front-on in the October
 * 2017 PKU News article (news.pku.edu.cn/info/2981/2645211.htm). The single
 * canopy and open-hours plate are visible in the construction office photo
 * jjgcb.pku.edu.cn/images/content/2017-09/20240427163043545597.jpg.
 * Both placements inherit building056's provisional compass assignment. */
(function(Y){
'use strict';
const owner=185, bearing=Math.atan2(3.453,62.874);
const co=Math.cos(bearing),si=Math.sin(bearing),half=62.974/2;
function entranceFrame(single){
 const depth=single?.80:18.06-.80;
 return Y.M.transform([116.841+half*co+depth*si,0,166.352-half*si+depth*co],[1,1,1],bearing+(single?Math.PI:0));
}
// The original plaque is legible at source resolution. Draw its stable title
// and label as strokes in the face plane, without hard-coding dated hours.
const lettering={
 地:['3,1 3,8','1,4 4.5,4','1,8.7 4.2,7.6','5,3.5 5,8.4 5.7,9 9.4,9 9.5,7.5','4.3,5.2 8.9,3.2 8.9,6.7 8.1,7','7,1.2 7,7.8'],
 学:['2,1.3 3,2.8','4.8,.8 5.5,2.6','8.3,.9 7.1,2.9','1,4.6 1.5,3.5 8.8,3.5 8.6,4.8','3,5.1 7.1,5.1 5.2,6.7 5.2,8.5 4.8,9.2 3.6,8.8','1.1,7.1 9.1,7.1'],
 楼:['2.5,1 2.5,9.2','1,3.1 4.1,3.1','2.5,3.4 .8,7.1','2.6,4.1 4,5.6','6.5,.8 6.5,5.4','4.6,1.6 5.5,2.8','8.7,1.5 7.7,2.8','4.2,3.4 9,3.4','6.2,3.6 4.2,5.1','6.9,3.6 9.1,5.1','4,6.2 9.3,6.2','6.4,5.2 5,7.4 8.8,9.1','8.2,6.4 7.3,7.8 6,8.6 4,9.1'],
 开:['1.5,1.7 8.4,1.7','1,4.8 9.2,4.8','3.5,1.8 3.5,5.8 2.9,7.7 1.5,9','6.9,1.8 6.9,9'],
 放:['2.5,.7 3.3,2','1,2.8 5.3,2.8','2.3,2.9 2.2,5.2 1.8,7.3 .9,9','2.4,4.7 4.6,4.7 4.3,8.5 3.8,9 2.9,8.7','6.9,.8 6.3,2.6 5.4,4.1','6.4,2.8 9.4,2.8','8.7,2.9 8.2,5.7 7.2,7.5 5.5,9.1','6.3,3.7 6.9,5.9 7.9,7.6 9.5,9'],
 时:['1,2 4.2,2 4.2,8.3 1,8.3 1,2','1.3,5.0 4.1,5.0','5,3.2 9.4,3.2','8,.9 8,8.6 7.5,9.2 6.1,8.9','5.1,4.6 6.3,6.5'],
 间:['1.7,.8 2.7,2.3','1.4,2.7 1.4,9.2','3.7,1.5 8.8,1.5 8.8,8.5 8.2,9.2 7.1,8.9','3.4,3.4 6.8,3.4 6.8,7.6 3.4,7.6 3.4,3.4','3.5,5.5 6.7,5.5']
};
function inscription(word){
 const g=new Y.Geo.Geometry();
 for(let i=0;i<word.length;i++)for(const stroke of lettering[word[i]]){
  const p=stroke.split(' ').map(pair=>{
   const [x,y]=pair.split(',').map(Number);
   return [i-(word.length-1)/2+(x-5)/10,(5-y)/10];
  });
  for(let j=1;j<p.length;j++){
   const [a,b]=[p[j-1],p[j]],dx=b[0]-a[0],dy=b[1]-a[1],k=.048/Math.hypot(dx,dy);
   const nx=-dy*k,ny=dx*k;
   g.quad([a[0]-nx,a[1]-ny,0],[b[0]-nx,b[1]-ny,0],[b[0]+nx,b[1]+ny,0],[a[0]+nx,a[1]+ny,0]);
  }
 }
 return g;
}
function emit(engine){
 const cube=Y.Geo.box();
 for(const single of [false,true]){
  const frame=entranceFrame(single);
  function part(g,x,y,z,w,h,d,color,material,key='masonry'){
   engine.add('geology185-teaching-'+key,g,Y.M.multiply(frame,Y.M.transform([x,y,z],[w,h,d],0)),color,[material,owner,0,0]);
  }
  function brick(x,y,z,w,h,d){
   part(cube,x,y,z,w,h,d,'#9b9c92',30);
  }
  function stone(x,y,z,w,h,d){
   part(cube,x,y,z,w,h,d,'#b6b6aa',24);
  }
  function jamb(x,y,z,w,h){
   part(cube,x,y,z,w,h,.14,'#97443d',24);
  }
  if(single){
   // The two first-floor windows adjoining the stone entry are about 57%
   // of the doorway width. Retain the existing glass behind the new reveals.
   // The photographed inner and outer jambs leave one division at mid-width.
   for(const x of [-4.65,4.65]){
    for(const sign of [-1,1]){
     brick(x+sign*1.241,2.51,.075,.81,2.80,.19);
     jamb(x+sign*.871,2.70,.021,.076,2.27);
    }
    // The red sill rests on a continuous pale belt, level with the top
    // of the two foot blocks flanking the entrance.
    brick(x,1.33,.082,3.34,.50,.21);
    stone(x,1.51,.084,3.40,.15,.27);
    part(cube,x,1.608,.021,1.81,.081,.14,'#97443d',24);
    jamb(x,(1.61+3.22)/2,.021,.065,3.22-1.61);
   }
  }else{
   // The central three bays are full-width casements. On their flanks the
   // printed photo resolves paired window recesses, with brick between them.
   // The tree screens the outermost positive bay, so stop at the visible one.
   for(const bay of [-3,-2,2]){
    const x=bay*4.65;
    for(const [bottom,top] of [[5.14,7.31],[8.62,10.82]]){
     brick(x,(bottom+top)/2,.047,.30,top-bottom+.10,.21);
     for(const sign of [-1,1])jamb(x+sign*.191,(bottom+top)/2,.010,.077,top-bottom);
    }
   }
  }
  // A flat stone header and a recessed dark joint cap each of the
  // photographed upper windows. The unsupported outer bays stay as authored.
  const bays=single?[-1,0,1]:[-3,-2,-1,0,1,2];
  for(const bay of bays)for(const top of [7.31,10.82]){
   const x=bay*4.65;
   stone(x,top+.176,.019,3.24,.267,.16);
   part(cube,x,top+.049,.088,3.19,.045,.044,'#68685d',24);
  }
  // The stone blocks flanking both doors share a pale cap flush with the
  // entry jamb. The broad-door photograph shows a recessed masonry centre.
  const stoneEdge=single?2.19:2.30;
  for(const sign of [-1,1]){
   const x=sign*stoneEdge;
   stone(x,.99,.040,1.02,.92,.16);
   brick(x,.97,.130,.72,.64,.035);
   stone(sign*(single?3.55:2.65),1.49,.078,single?3.63:2.05,.16,.22);
  }
  // The single canopy photograph resolves red scalloped fascia behind the
  // independent circular ends of the grey tiles. Keep their spacing in phase.
  if(single){
   const g=new Y.Geo.Geometry();
   for(let u=-3.28+.10;u<3.28-.06;u+=.25){
    const crown=4.16+.13*Math.pow(Math.abs(u/3.28),10);
    let previous=[u-.123,crown-.072,1.494];
    for(let j=1;j<=12;j++){
     const a=Math.PI*j/12;
     const edge=[u-.123*Math.cos(a),crown-.072-.077*Math.sin(a),1.494];
     g.quad([previous[0],crown-.012,1.494],previous,edge,[edge[0],crown-.012,1.494]);
     previous=edge;
    }
   }
   part(g,0,0,0,1,1,1,'#813c35',24,'tile-apron');
  }
  // Both photographs show a pale rectangular plate between the door and
  // adjacent window. Today's hours and the broad plate text are unverified.
  const noticeX=single?2.15:-2.12;
  part(cube,noticeX,2.51,.139,.71,.49,.036,'#77796e',9);
  part(cube,noticeX,2.51,.161,.68,.46,.018,'#dbdcd3',24);
  if(single){
   part(inscription('地学楼'),noticeX+.028,2.665,.172,.063,.063,1,'#744348',24,'plaque-title');
   part(inscription('开放时间'),noticeX,2.494,.172,.094,.094,1,'#424743',24,'plaque-label');
  }
  for(const sign of [-1,1])for(const level of [-1,1]){
   part(cube,noticeX+sign*.302,2.51+level*.195,.177,.017,.017,.014,'#92958c',9);
  }
 }
}
// The four original slim verticals fall inside the photographed double-light
// apertures. Replace them while keeping the surrounding shared bucket in order.
const singles='056-face-0-056-openings-0-box';
function handles(key){return key===singles;}
function fit(key,data,spatial,geometry){
 if(!handles(key))return null;
 const frame=entranceFrame(true),kept=[];
 for(let i=0;i<data.length;i+=28){
  const dx=data[i+12]-frame[12],dz=data[i+14]-frame[14];
  const x=dx*frame[0]+dz*frame[2];
  const w=Math.hypot(data[i],data[i+2]);
  const formerMullion=data[i+21]===owner&&Math.abs(w-.065)<.001&&Math.abs(data[i+5]-2.04)<.001
   &&Math.abs(Math.abs(Math.abs(x)-4.65)-3.15*.23)<.005;
  if(!formerMullion)kept.push(i/28);
 }
 if(kept.length===data.length/28)return null;
 const count=kept.length,rows=new Float32Array(count*28),bounds=new Float32Array(count*spatial.length/(data.length/28));
 const stride=bounds.length/count;
 kept.forEach((id,j)=>{
  rows.set(data.subarray(id*28,(id+1)*28),j*28);
  bounds.set(spatial.subarray(id*stride,(id+1)*stride),j*stride);
 });
 return {data:rows,geometry,spatial:bounds,count};
}
Y.GeologyTeachingEntry={emit,handles,fit};
})(YY);
