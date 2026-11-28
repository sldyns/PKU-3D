/* Five raised letters on the glazed canopy of Chengfuyuan. Their outlines
 * follow PKU's opening-day photograph. The depth and mounts are proportional
 * fits to the canopy in hospital17-entry.js. */
(function(Y){
'use strict';
const M=Y.M,G=Y.Geo,key='hospital17-canteen-title';
const origin=[353.486,0,-406.764],rotation=-2.390,root=M.transform(origin,[1,1,1],rotation);
const letters=[
 [98,77,["0,57 4,56 8,52 11,42 13,40 14,22 11,19 10,15 38,12 39,11 38,0 43,0 44,3 47,3 49,8 52,11 60,11 65,0 70,0 73,3 73,7 75,9 84,9 84,10 90,9 91,10 91,13 89,13 87,17 84,19 59,19 55,21 55,25 58,29 58,32 63,33 68,27 74,24 81,24 80,29 75,34 73,34 71,38 67,41 67,45 69,47 74,47 75,50 82,55 92,57 98,63 98,65 94,69 88,72 75,73 68,66 68,64 62,59 61,54 57,53 55,57 50,60 45,70 40,72 39,77 37,77 35,73 39,71 39,65 44,59 46,52 51,47 51,43 52,43 51,37 47,37 46,40 43,42 43,44 41,45 41,48 39,49 37,54 34,56 33,61 30,63 28,68 22,69 21,65 26,55 28,54 29,50 32,48 32,45 34,43 33,40 22,40 21,41 20,48 18,50 16,57 14,58 14,61 10,64 8,70 4,73 0,71","22,29 22,32 24,34 27,34 33,31 44,31 46,29 46,26 44,23 36,23 36,24 25,25 24,28"]],
 [104,74,["0,54 3,54 6,51 10,50 13,39 15,38 14,35 16,33 16,24 11,19 10,11 14,11 16,8 24,7 24,6 44,6 49,0 59,0 60,5 64,8 92,7 94,9 101,11 101,13 97,13 94,16 86,16 84,18 84,21 86,24 104,22 104,30 100,30 93,37 89,37 89,36 83,37 82,47 83,47 84,60 85,60 83,73 73,74 73,73 68,73 68,72 60,72 52,66 52,64 55,62 65,63 67,61 74,60 75,38 72,32 66,32 66,33 56,34 56,35 49,35 46,31 44,31 41,34 41,46 40,46 39,58 40,59 42,58 43,61 39,63 38,70 33,70 33,71 30,70 30,60 31,60 33,39 26,34 23,35 23,39 21,41 21,50 17,56 17,60 15,63 3,65 0,67","27,19 28,23 34,23 37,21 43,21 43,20 49,19 50,24 52,26 55,26 55,25 71,25 73,22 75,22 78,19 78,16 75,14 37,14 34,16 30,16","32,29 32,33 34,35 37,35 39,27 36,26","47,42 48,41 51,41 51,42 66,41 68,44 68,47 63,50 57,50 56,52 49,52 47,50","55,9 56,11 60,10 59,8","89,30 89,33 92,34 93,30 92,29"]],
 [83,69,["0,0 4,4 6,3 6,0 8,0 11,3 24,2 25,0 63,0 64,2 74,3 76,5 80,5 81,7 83,7 83,13 80,15 79,51 80,51 81,62 80,62 79,68 73,69 69,66 51,66 51,65 29,66 26,68 9,68 5,63 5,57 4,57 5,55 4,38 5,38 6,24 5,24 4,11 0,9","12,15 12,57 14,59 36,59 36,58 62,59 63,60 62,62 65,63 66,60 72,60 74,58 75,52 74,52 74,41 73,41 73,26 74,26 74,15 73,14 68,13 68,12 46,10 46,11 18,12","18,30 24,29 25,27 29,27 29,26 64,27 65,28 64,34 49,35 47,42 49,44 67,43 69,45 69,48 64,53 43,53 41,51 41,37 36,36 32,46 29,49 25,50 23,53 19,53 18,48 22,44 28,41 28,36 19,35","19,18 25,15 60,15 63,18 63,20 60,23 22,24 19,21"]],
 [83,70,["0,14 1,13 13,14 19,11 22,11 27,6 32,4 34,1 40,0 40,1 43,1 46,6 51,7 54,11 66,17 67,19 83,23 83,27 78,33 70,33 66,29 62,29 59,35 59,38 58,38 57,47 55,48 55,52 59,56 64,58 66,61 68,61 72,65 73,69 67,70 64,67 59,67 56,65 51,65 51,64 23,63 19,65 9,65 6,62 6,60 9,57 16,55 19,51 20,35 18,31 18,24 22,22 36,22 37,20 27,19 24,16 21,16 18,20 14,22 11,22 9,24 2,24 0,22","24,49 24,52 26,55 30,55 34,52 33,48","26,29 27,32 45,32 45,33 52,32 51,29 43,29 43,28 27,28","26,39 27,43 48,42 49,41 47,38 27,38","35,10 36,13 44,12 42,8 38,8","39,53 39,55 43,57 49,56 49,53 46,50 42,50","41,21 42,23 46,22 45,20","53,22 54,24 57,23 56,21"]],
 [73,68,["0,21 1,21 1,16 2,16 3,11 9,12 9,11 16,11 18,9 27,10 28,7 30,6 30,2 32,0 35,0 36,9 40,11 44,10 44,8 42,7 42,4 61,5 61,8 56,9 54,13 63,15 64,17 66,17 67,25 66,25 66,31 63,32 61,28 61,21 58,18 50,17 46,15 40,15 40,14 26,14 26,15 20,15 20,16 12,16 7,20 7,22 4,25 1,25","1,1 8,0 9,2 19,2 22,4 22,6 17,9 16,8 4,8 1,5","3,53 4,52 16,52 16,51 19,51 19,52 32,51 33,47 31,44 19,46 16,43 18,39 30,38 31,35 30,34 17,34 15,21 24,20 24,19 40,19 40,20 53,23 55,27 50,35 38,35 37,37 40,39 54,41 55,44 54,45 39,45 38,50 43,51 45,53 54,53 60,56 71,56 73,57 73,63 70,63 66,68 64,68 63,66 60,66 58,63 54,61 48,61 46,59 38,58 38,57 27,57 26,59 5,60 3,58","22,25 23,30 47,30 48,29 46,25 41,25 41,24 23,24"]]
];
function shapes(){
 const front=new G.Geometry(),returns=new G.Geometry(),mounts=[];
 for(const [index,[width,height,paths]] of letters.entries()){
  const rings=paths.map(path=>{
   const r=path.split(' ').map(point=>point.split(',').map(Number));return r.concat([r[0]]);
  });
  const u=(index-2)*.99,z=1.67+Math.sqrt(81-u*u)-9-.065;
  const turn=Math.asin(u/9),co=Math.cos(turn),si=Math.sin(turn);
  const physicalHeight=.66,physicalWidth=physicalHeight*width/height;
  function position([x,y],depth){
   const a=(x/width-.5)*physicalWidth;
   return [u+a*co+depth*si,3.59+(1-y/height)*physicalHeight,z-a*si+depth*co];
  }
  for(const tri of Y.Footprints.capTriangles(rings))front.tri(...tri.map(p=>position(p,.078)));
  for(const ring of rings)for(let i=1;i<ring.length;i++){
   const a=ring[i-1],b=ring[i];
   returns.quad(position(a,.078),position(b,.078),position(b,0),position(a,0));
  }
  // Short feet sit behind the faces and terminate on the existing glass cap.
  const outline=rings.flat(),lowest=outline.filter(p=>p[1]>=height-2);
  lowest.sort((a,b)=>Math.abs(a[0]-width/2)-Math.abs(b[0]-width/2));
  const foot=position(lowest[0],.018),bottom=3.487,top=foot[1]+.03;
  mounts.push({centre:[foot[0],(bottom+top)/2,foot[2]],height:top-bottom});
 }
 return {front,returns,mounts};
}
let formed;
const geometry=()=>formed||(formed=shapes());
function emit(engine){
 const parts=geometry();
 engine.add('chengfu17-letter-edges',parts.returns,root,'#6c5350',[29,17,0,0]);
 const box=G.box();
 for(const mount of parts.mounts)engine.add('chengfu17-letter-feet',box,
  M.multiply(root,M.transform(mount.centre,[.035,mount.height,.04],0)),'#8c8980',[29,17,0,0]);
}
function fit(name,data,spatial,source){
 if(name!==key)return null;
 if(data.length!==28||data[21]!==17)throw Error('Unexpected Chengfuyuan sign owner');
 if(data[20]===29&&source.v.length===geometry().front.v.length)return null;
 if(data[20]!==8||source.v.length!==48)throw Error('Unexpected Chengfuyuan entrance lettering');
 const rows=data.slice(),pose=root.slice();
 pose[13]=rows[13]-4;
 rows.set(pose,0);rows.set(M.color('#d7cddd'),16);rows[20]=29;rows.set([0,0,1,1],24);
 const g=geometry().front;
 return {data:rows,geometry:g,count:1,spatial:Y.Visibility.prepare(rows,g)};
}
Y.ChengfuEntranceLetters={emit,fit,handles:name=>name===key};
})(YY);
