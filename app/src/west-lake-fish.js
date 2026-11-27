/* Connected low shore at the stone fish, clipped from the graded soil and
   exposed rock triangles at lake 252's model water level, 0.50 + its datum.
   The two landward arcs each return to the original shoreline segment. */
(function(Y){'use strict';
const arcs=[
 [
  [-148.52677,-130.74106],[-148.70526,-130.5605],[-148.72716,-130.54413],[-148.68517,-130.51444],
  [-148.666,-130.50135],[-148.61466,-130.46555],[-148.60672,-130.45903]
 ],
 [
  [-148.65184,-130.29989],[-148.65385,-130.29884],[-148.72872,-130.31269],[-148.75516,-130.30625],
  [-148.75739,-130.30626],[-148.76564,-130.30693],[-148.88477,-130.32675],[-148.89868,-130.36516],
  [-148.91542,-130.372],[-148.90966,-130.39548],[-148.91318,-130.40509],[-149.33532,-130.08956],
  [-149.1958,-129.85256],[-149.40703,-129.54738],[-149.74368,-129.46094],[-149.92521,-129.5306],
  [-150.0292,-129.57092],[-150.24885,-129.40674],[-150.59114,-129.14412],[-150.60614,-129.0622],
  [-150.79735,-128.75627],[-150.79941,-128.75411],[-150.89837,-128.77383],[-150.95299,-128.78519],
  [-150.9864,-128.86869],[-151.26316,-128.67955],[-151.26316,-126.29676],[-151.21926,-126.24543],
  [-151.09919,-126.02127],[-150.8914,-125.79427],[-150.77193,-125.52148],[-150.4695,-125.56661],
  [-150.31579,-125.52905],[-150.21249,-125.15144],[-150.19939,-124.94667],[-150.18867,-124.87891]
 ]
];
function outline(ring){
 const index=ring.findIndex(([x,z])=>Math.abs(x+146.946)<.001&&Math.abs(z+136.317)<.001);
 if(index<0||Math.hypot(ring[index+1][0]+151.677,ring[index+1][1]+119.629)>.002)return ring;
 return [...ring.slice(0,index+1),...arcs.flat(),...ring.slice(index+1)];
}
Y.FishInletWater={outline,polygons:arcs.map(a=>[...a,a[0]])};
})(YY);
/* The two lateral views and the plan of the Sackler Museum digitisation register
   the stone body to its 1.65 × 0.90 × 0.87 m heritage inventory dimensions. */
(function westFishSculpture(Y){'use strict';
const M=Y.M, G=Y.Geo, id=1102, tau=Math.PI*2;
const centre=[-141.7618,-136.41696], shoreKey='v10-fish-shore-rock';
const bodyKeys=new Set(['v48-stonefish1102-shoulder-body','v10-fish-open-mouth','v10-fish-rolled-tail',
 'v48-stonefish1102-shoulder-scales','v48-stonefish1102-folded-fins-eyes','v48-stonefish1102-cheek-carving',
 'v48-stonefish1102-terminal-fan','v48-stonefish1102-terminal-relief']);
// Each longitudinal station records old/new x, old/new lower and upper profiles
// with two fractional heights bracketing the opening under the tail, and plan width ratio.
const stations=[
 [-0.83704,-0.825,0.684,0.709,0.4,0.63,-0.055,0.58349,0.4,0.63,0.92],
 [-0.836,-0.82446,0.684,0.709,0.4,0.63,-0.055,0.58349,0.4,0.63,0.92],
 [-0.831,-0.82158,0.66,0.712,0.4,0.63,-0.055,0.58349,0.4,0.63,0.92],
 [-0.819,-0.81274,0.586,0.734,0.4,0.63,-0.055,0.59324,0.4,0.63,0.56],
 [-0.813,-0.80745,0.536,0.74,0.4,0.63,-0.055,0.60298,0.4,0.63,0.56],
 [-0.81,-0.80451,0.522,0.74,0.4,0.63,-0.055,0.60298,0.4,0.63,0.56],
 [-0.792,-0.78163,0.412,0.74,0.4,0.63,-0.055,0.62248,0.4,0.63,0.6682],
 [-0.78,-0.76372,0.338,0.74,0.4,0.63,-0.055,0.62735,0.4,0.63,0.75889],
 [-0.77,-0.74894,0.312,0.74,0.4,0.63,-0.055,0.63223,0.4,0.63,0.81593],
 [-0.765,-0.74172,0.298,0.74,0.4,0.63,-0.055,0.63223,0.4,0.63,0.82364],
 [-0.74,-0.70398,0.246,0.74,0.4,0.63,-0.055,0.63223,0.4,0.63,0.91965],
 [-0.738,-0.70087,0.242,0.74,0.4,0.63,-0.055,0.63223,0.4,0.63,0.92101],
 [-0.725,-0.68054,0.212,0.74,0.4,0.63,-0.055,0.62735,0.4,0.63,0.92935],
 [-0.711,-0.65858,0.2,0.74,0.4,0.63,-0.055,0.62735,0.4,0.63,0.92616],
 [-0.684,-0.61727,0.2,0.74,0.4,0.63,-0.055,0.62735,0.4,0.63,0.91069],
 [-0.676,-0.60559,0.2,0.74,0.4,0.63,-0.055,0.62735,0.4,0.63,0.89843],
 [-0.657,-0.57771,0.2,0.74,0.4,0.63,-0.055,0.63223,0.4,0.63,0.87391],
 [-0.63,-0.53706,0.2,0.74,0.4,0.63,-0.055,0.64197,0.4,0.63,0.8506],
 [-0.603,-0.49664,0.2,0.74,0.4,0.63,-0.055,0.64685,0.4,0.63,0.83973],
 [-0.6,-0.49223,0.07,0.74,0.4,0.63,-0.055,0.64685,0.4,0.63,0.84274],
 [-0.598,-0.48931,0.07,0.74,0.4,0.63,-0.055,0.64685,0.4,0.63,0.8395],
 [-0.576,-0.45803,0.072,0.74,0.4,0.63,-0.055,0.65172,0.4,0.63,0.86478],
 [-0.549,-0.42283,0.072,0.74,0.4,0.63,-0.055,0.6566,0.4,0.63,0.88534],
 [-0.532,-0.40312,0.074,0.718,0.4,0.63,-0.055,0.64197,0.4,0.63,0.88746],
 [-0.522,-0.39262,0.074,0.662,0.4,0.63,-0.055,0.6371,0.4,0.63,0.89022],
 [-0.509,-0.38032,0.076,0.66,0.4,0.63,-0.055,0.63223,0.4,0.63,0.89102],
 [-0.505,-0.37697,0.076,0.66,0.4,0.63,-0.055,0.63223,0.4,0.63,0.89165],
 [-0.495,-0.36982,0.076,0.656,0.4,0.63,-0.055,0.62248,0.4,0.63,0.88864],
 [-0.468,-0.35163,0.078,0.652,0.4,0.63,-0.055,0.57374,0.4,0.63,0.87864],
 [-0.464,-0.34814,0.078,0.65,0.4,0.63,-0.055,0.55912,0.4,0.63,0.87903],
 [-0.441,-0.31995,0.078,0.642,0.4,0.63,-0.055,0.51038,0.4,0.63,0.88319],
 [-0.417,-0.2867,0.08,0.638,0.4,0.63,-0.055,0.50063,0.4,0.63,0.88271],
 [-0.414,-0.28302,0.08,0.638,0.4,0.63,-0.055,0.49576,0.4,0.63,0.88685],
 [-0.387,-0.25128,0.082,0.622,0.4,0.63,-0.055,0.47626,0.4,0.63,0.90823],
 [-0.36,-0.22104,0.082,0.602,0.4,0.63,-0.055,0.45189,0.4,0.63,0.93319],
 [-0.333,-0.191,0.084,0.572,0.4,0.63,-0.055,0.41777,0.4,0.63,0.94464],
 [-0.306,-0.15984,0.084,0.542,0.4,0.63,-0.055,0.36416,0.4,0.63,0.95532],
 [-0.302,-0.15505,0.084,0.538,0.4,0.63,-0.055,0.35441,0.4,0.63,0.95892],
 [-0.279,-0.1261,0.086,0.512,0.4,0.63,-0.055,0.32029,0.4,0.63,0.97986],
 [-0.252,-0.09084,0.086,0.486,0.4,0.63,-0.055,0.29105,0.4,0.63,0.984],
 [-0.225,-0.05728,0.088,0.464,0.4,0.63,-0.055,0.27643,0.4,0.63,0.98628],
 [-0.221,-0.05266,0.088,0.462,0.4,0.63,-0.055,0.27155,0.4,0.63,0.98792],
 [-0.198,-0.02674,0.088,0.452,0.4,0.63,-0.055,0.26668,0.4,0.63,0.99904],
 [-0.171,0.00271,0.09,0.45,0.4,0.63,-0.055,0.26668,0.4,0.63,0.99127],
 [-0.144,0.03096,0.094,0.446,0.4,0.63,-0.055,0.27155,0.4,0.63,1.01273],
 [-0.117,0.05784,0.096,0.444,0.4,0.63,-0.055,0.2813,0.4,0.63,1.03624],
 [-0.09,0.08319,0.098,0.442,0.4,0.63,-0.055,0.29105,0.4,0.63,1.03729],
 [-0.075,0.09654,0.098,0.442,0.4,0.63,-0.055,0.29592,0.4,0.63,1.03452],
 [-0.063,0.10636,0.1,0.44,0.4,0.63,-0.055,0.3008,0.4,0.63,1.03769],
 [-0.036,0.12584,0.102,0.494,0.4,0.63,-0.055,0.3008,0.4,0.63,1.0531],
 [-0.009,0.14672,0.104,0.548,0.4,0.63,-0.055,0.3008,0.4,0.63,1.04199],
 [0.0,0.15505,0.106,0.608,0.4,0.63,-0.055,0.38366,0.4,0.63,1.04612],
 [0.018,0.1738,0.106,0.698,0.4,0.63,-0.055,0.44702,0.4,0.63,1.04411],
 [0.045,0.20898,0.11,0.762,0.4,0.63,-0.055,0.54937,0.4,0.63,1.04744],
 [0.055,0.22527,0.11,0.78,0.40896,0.61924,-0.055,0.58836,0.4,0.63,1.04176],
 [0.072,0.26946,0.114,0.796,0.42753,0.58502,-0.055,0.66634,0.4,0.63,1.02637],
 [0.099,0.35455,0.118,0.822,0.44545,0.50983,-0.055,0.75408,0.49514,0.56266,0.99521],
 [0.102,0.36145,0.118,0.824,0.44616,0.50383,-0.055,0.75895,0.50483,0.55107,0.99338],
 [0.11,0.37447,0.12,0.83,0.44789,0.47887,-0.055,0.76382,0.51786,0.53571,0.99066],
 [0.118,0.38241,0.124,0.842,0.44011,0.49025,-0.055,0.77357,0.50588,0.52941,1.00478],
 [0.126,0.38935,0.124,0.848,0.43646,0.53039,-0.055,0.77845,0.49123,0.53216,1.00348],
 [0.153,0.40721,0.132,0.866,0.42234,0.55586,-0.055,0.78332,0.47674,0.5407,1.02807],
 [0.18,0.42036,0.134,0.878,0.41667,0.59409,-0.055,0.78819,0.47977,0.54913,1.06156],
 [0.2,0.43005,0.138,0.89,0.40957,0.61436,-0.055,0.79307,0.47701,0.55172,1.09483],
 [0.207,0.43363,0.138,0.896,0.40897,0.62797,-0.055,0.79794,0.48,0.54857,1.09217],
 [0.234,0.44619,0.146,0.91,0.39791,0.62827,-0.055,0.79794,0.48571,0.54857,1.13418],
 [0.261,0.45785,0.15,0.918,0.39583,0.63021,-0.055,0.80282,0.48864,0.55682,1.18152],
 [0.288,0.47005,0.16,0.928,0.39583,0.6276,-0.055,0.80282,0.48864,0.55682,1.25213],
 [0.29,0.47101,0.16,0.928,0.39844,0.6276,-0.055,0.80282,0.48864,0.55682,1.26087],
 [0.315,0.48348,0.168,0.934,0.40209,0.62402,-0.055,0.80769,0.48023,0.55367,1.31076],
 [0.342,0.49752,0.178,0.942,0.40576,0.62042,-0.055,0.81256,0.46067,0.55056,1.3752],
 [0.369,0.51192,0.186,0.948,0.41207,0.61155,-0.055,0.81256,0.45506,0.54494,1.43389],
 [0.38,0.51782,0.19,0.948,0.41425,0.60686,-0.055,0.81256,0.46067,0.54494,1.46724],
 [0.396,0.52628,0.196,0.95,0.4191,0.59151,-0.055,0.81256,0.46629,0.53933,1.51429],
 [0.423,0.54062,0.204,0.946,0.43127,0.56065,-0.055,0.81256,0.48315,0.52809,1.52933],
 [0.442,0.55141,0.21,0.942,0.44262,0.54098,-0.055,0.81256,0.49438,0.52247,1.48993],
 [0.45,0.55626,0.216,0.942,0.44904,0.50413,-0.055,0.81256,0.49438,0.52247,1.48504],
 [0.454,0.55878,0.218,0.942,0.44751,0.50276,-0.055,0.80769,0.49394,0.52891,1.48246],
 [0.46,0.56266,0.222,0.944,0.43889,0.51175,-0.055,0.80769,0.4907,0.5324,1.4784],
 [0.477,0.57425,0.234,0.938,0.4225,0.54859,-0.055,0.81256,0.47551,0.54398,1.46559],
 [0.504,0.59422,0.238,0.932,0.40634,0.60761,-0.055,0.80769,0.45507,0.57074,1.4267],
 [0.531,0.61566,0.202,0.92,0.4,0.63,-0.055,0.79794,0.43429,0.59714,1.37983],
 [0.558,0.63804,0.196,0.908,0.4,0.63,-0.055,0.79307,0.40705,0.62363,1.35419],
 [0.575,0.65239,0.208,0.902,0.4,0.63,-0.055,0.78819,0.4,0.63,1.30029],
 [0.585,0.66116,0.216,0.896,0.4,0.63,-0.055,0.78332,0.4,0.63,1.27246],
 [0.612,0.68704,0.232,0.882,0.4,0.63,-0.055,0.7687,0.4,0.63,1.18126],
 [0.639,0.71437,0.252,0.862,0.4,0.63,-0.055,0.7492,0.4,0.63,1.08081],
 [0.666,0.74084,0.278,0.836,0.4,0.63,-0.055,0.73945,0.4,0.63,0.98041],
 [0.693,0.76417,0.302,0.812,0.4,0.63,-0.055,0.70534,0.4,0.63,0.8596],
 [0.7,0.76941,0.308,0.806,0.4,0.63,-0.055,0.69559,0.4,0.63,0.82907],
 [0.72,0.78339,0.326,0.78,0.4,0.63,-0.055,0.64197,0.4,0.63,0.74152],
 [0.747,0.80064,0.37,0.734,0.4,0.63,-0.055,0.56887,0.4,0.63,0.62183],
 [0.774,0.81577,0.422,0.676,0.4,0.63,-0.055,0.49088,0.4,0.63,0.56],
 [0.774,0.81577,0.422,0.676,0.4,0.63,-0.055,0.49088,0.4,0.63,0.56],
 [0.785,0.82127,0.448,0.628,0.4,0.63,-0.055,0.49088,0.4,0.63,0.56],
 [0.79,0.82364,0.476,0.602,0.4,0.63,-0.055,0.49088,0.4,0.63,0.58147],
 [0.79297,0.825,0.476,0.602,0.4,0.63,-0.055,0.49088,0.4,0.63,0.56]
];
function smooth(a,b,x){const t=M.clamp((x-a)/(b-a),0,1);return t*t*(3-2*t);}
function section(x){
 let lo=0,hi=stations.length-1;
 while(hi-lo>1){const mid=(lo+hi)>>1;if(x<stations[mid][0])hi=mid;else lo=mid;}
 const a=stations[lo],b=stations[hi],t=(x-a[0])/(b[0]-a[0]);
 return a.map((v,i)=>v+(b[i]-v)*t);
}
function transverse(s,y){
 // Ease the upper cheek into the independently dimensioned 42 cm mouth.
 const lip=(1-smooth(-.51,-.44,s[0]))*smooth(.58,.685,y);
 return s[10]+(.21/.228-s[10])*lip;
}
function heightAt(s,y){
 const f=(y-s[2])/(s[3]-s[2]);
 let a=0,b=s[4],c=0,d=s[8];
 if(f>=s[5]){a=s[5];b=1;c=s[9];d=1;}
 else if(f>=s[4]){a=s[4];b=s[5];c=s[8];d=s[9];}
 const h=s[6]+(s[7]-s[6])*(c+(d-c)*(f-a)/(b-a));
 // Round the underside into the flat mounting plane at sub-centimetre scale.
 return h<-.030?-.055+.025*Math.exp((h+.030)/.025):h;
}
function fittedSkin(geometry){
 const v=new Float32Array(geometry.v),sections=new Map(),eps=.00004;
 for(let i=0;i<v.length;i+=8){
  const x=v[i],y=v[i+1],z=v[i+2];
  let q=sections.get(x);
  if(!q){q=[section(x),section(x+eps),section(x-eps)];sections.set(x,q);}
  const [s,plus,minus]=q,dx=(plus[1]-minus[1])/(2*eps);
  const dz=transverse(s,y),sy=(heightAt(s,y+eps)-heightAt(s,y-eps))/(2*eps);
  const zx=z*(transverse(plus,y)-transverse(minus,y))/(2*eps);
  const zy=z*(transverse(s,y+eps)-transverse(s,y-eps))/(2*eps);
  const yx=(heightAt(plus,y)-heightAt(minus,y))/(2*eps);
  // Inverse transpose of the section warp transports the original relief normals.
  const nz=v[i+5]/dz,ny=(v[i+4]-zy*nz)/sy,nx=(v[i+3]-yx*ny-zx*nz)/dx;
  const n=Math.hypot(nx,ny,nz)||1;
  v[i]=s[1];v[i+1]=heightAt(s,y);v[i+2]=z*dz;
  v[i+3]=nx/n;v[i+4]=ny/n;v[i+5]=nz/n;
 }
 return {v};
}
// Each narrow carved stroke is a continuous tube. The two triangles of a
// facet originally carried independent normals and corner UVs. Keep their
// positions and index order, and share one area-weighted normal at each join.
function smoothCarving(geometry){
 const v=geometry.v,points=new Map(),normals=new Array(v.length/8);
 for(let i=0;i<v.length;i+=24){
  const ax=v[i+8]-v[i],ay=v[i+9]-v[i+1],az=v[i+10]-v[i+2];
  const bx=v[i+16]-v[i],by=v[i+17]-v[i+1],bz=v[i+18]-v[i+2];
  const nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;
  for(let j=i;j<i+24;j+=8){
   const k=v[j]+','+v[j+1]+','+v[j+2];let n=points.get(k);
   if(!n){n=[0,0,0];points.set(k,n);}
   n[0]+=nx;n[1]+=ny;n[2]+=nz;normals[j/8]=n;
  }
 }
 for(const n of points.values()){
  const length=Math.hypot(...n)||1;n[0]/=length;n[1]/=length;n[2]/=length;
 }
 for(let i=0;i<v.length;i+=8){
  v.set(normals[i/8],i+3);v[i+6]=v[i]+v[i+2];v[i+7]=v[i+1];
 }
 return geometry;
}
// The front approaches a vertical cheek below the three folds; its lip and
// inner wall are independent of the cross-section warp used for the torso.
function flaredMouth(){
 // Height above the mounting face, x centre, front reach, back reach, half width.
 const profile=[[0,-.586,.215,.218,.247],[.095,-.589,.219,.23,.255],
  [.26,-.602,.208,.257,.266],[.40,-.613,.202,.239,.258],
  [.535,-.610,.211,.214,.239],[.625,-.608,.213,.204,.211],
  [.685,-.604,.221,.216,.21],[.696,-.605,.201,.20,.192],
  [.681,-.606,.126,.131,.115],[.625,-.605,.108,.117,.101],
  [.46,-.597,.093,.108,.090],[.32,-.591,.080,.100,.081]];
 const g=new G.Geometry(),count=96,rings=[],rows=(profile.length-1)*9;
 function surface(t,a){
  t=M.clamp(t,0,profile.length-1);const i=Math.min(Math.floor(t),profile.length-2),k=t-i;
  const p=profile[i].map((v,n)=>v+(profile[i+1][n]-v)*k),cs=Math.cos(a),sn=Math.sin(a);
  const front=(1-cs)*.5,sweep=.114*(1-front)-.028*Math.cos(2*a)+.022*sn*sn*cs;
  let bead=0;
  if(t<6)for(const h of [.388,.474,.557]){
   const d=(p[0]-h-sweep)/.014;bead+=.012*front*Math.exp(-d*d);
  }
  const crown=.022*(cs+.22)*smooth(.46,.67,p[0]);
  return [p[1]+cs*((cs<0?p[2]-.0071*front:p[3])+bead),p[0]-.055+crown,sn*(p[4]+bead)];
 }
 for(let j=0;j<=rows;j++){
  const ring=[],t=j/9;
  for(let i=0;i<count;i++){
   const a=i*tau/count,point=surface(t,a);
   const normal=M.norm(M.cross(M.sub(surface(t+.002,a),surface(t-.002,a)),M.sub(surface(t,a+.002),surface(t,a-.002))));
   ring.push([point,normal,[point[0]+point[2],point[1]]]);
  }rings.push(ring);
 }
 function tri(a,b,c){g.tri(a[0],b[0],c[0],[a[2],b[2],c[2]],[a[1],b[1],c[1]]);}
 for(let j=0;j<rows;j++)for(let i=0;i<count;i++){
  const n=(i+1)%count,a=rings[j][i],b=rings[j+1][i],c=rings[j+1][n],d=rings[j][n];
  tri(a,b,c);tri(a,c,d);
 }
 const floor=[[-.591,.258,0],[0,1,0],[0,0]];
 for(let i=0;i<count;i++)tri(rings[rows][(i+1)%count],rings[rows][i],floor);
 return g;
}
function foundation(){
 const g=new G.Geometry();
 // The buried support passes through the local model bed. The upper ledge is
 // just below the April water level, where the older model exposed two boulders.
 const outline=[[-.98,-.41],[-.89,-.55],[.78,-.55],[.98,-.43],[1.01,.38],[.82,.51],[-.84,.52],[-1.01,.39]];
 const rings=[[-.84,.82],[-.18,.90],[-.089,1],[-.052,.965]].map(([h,s])=>outline.map(([x,z])=>[x*s,h,z*s]));
 for(let k=1;k<rings.length;k++)for(let j=0;j<outline.length;j++){
  const n=(j+1)%outline.length;g.quad(rings[k-1][j],rings[k][j],rings[k][n],rings[k-1][n]);
 }
 const top=rings[rings.length-1];for(let j=0;j<top.length;j++)g.tri([0,-.052,0],top[(j+1)%top.length],top[j]);
 return g;
}
let shoreline;
function westBank(){
 if(shoreline)return shoreline;
 const lake=Y.CAMPUS.features.find(f=>f.properties.pickId===252),ring=lake.geometry.coordinates[0];
 // The straight bank ends at the bend nearest the separately mapped fish.
 const corner=ring.reduce((i,q,j)=>Math.hypot(q[0]-centre[0],q[1]-centre[1])<
  Math.hypot(ring[i][0]-centre[0],ring[i][1]-centre[1])?j:i,0);
 const sections=[];
 for(let j=corner-1;j<=corner+1;j++){
  const a=ring[j],b=ring[j+1],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
  sections.push({a,b,ux:dx/length,uz:dz/length,length,start:j===corner-1?length-9:0,end:j===corner+1?5:length});
 }
 return shoreline=sections;
}
// Two mapped sides of the mainland point across the inlet from the fish.
let inlet;
function inletBank(){
 if(inlet)return inlet;
 const ring=Y.CAMPUS.features.find(f=>f.properties.pickId===252).geometry.coordinates[0];
 const index=ring.findIndex(p=>Math.hypot(p[0]+132.615,p[1]+146.810)<.02);
 if(index<2||index+2>=ring.length)return inlet=[];
 return inlet=[index-1,index].map(j=>{
  const a=ring[j],b=ring[j+1],dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
  return {a,b,ux:dx/length,uz:dz/length,length,start:0,end:length};
 });
}
// Preserve the parent ribbon at each end. A small earth shoulder meets its
// actual transverse edge and merges into the same mapped grass triangle bed.
function inletEnds(earth){
 const edges=inletBank();if(!edges.length)return;
 const ring=Y.CAMPUS.features.find(f=>f.properties.pickId===252).geometry.coordinates[0];
 for(const [edge,start] of [[edges[0],true],[edges[1],false]]){
  const p=start?edge.a:edge.b,idx=ring.indexOf(p),before=ring[idx-1],after=ring[idx+1];
  const dx=after[0]-before[0],dz=after[1]-before[1],span=Math.hypot(dx,dz);
  const side=[-dz/span,dx/span],direction=start?1:-1;
  const lateral=[[-1.18,0],[-.82,.44],[-.55,1],[.55,1],[.82,.44],[1.18,0]];
  let last;
  for(const [d,rise] of [[-.95,0],[-.36,.70],[0,1],[.48,.64],[1.30,0]]){
   const row=lateral.map(([r,w])=>[p[0]+d*edge.ux*direction+r*side[0],
    .022+.228*rise*w,p[1]+d*edge.uz*direction+r*side[1]]);
   if(last)for(let j=1;j<row.length;j++){
    const quad=[last[j-1],last[j],row[j],row[j-1]];
    const cover=quad.map(v=>-.20+.48*(v[1]-.022)/.228);
    if(M.cross(M.sub(quad[1],quad[0]),M.sub(quad[2],quad[0]))[1]<0){quad.reverse();cover.reverse();}
    bankQuad(earth,...quad,cover);
   }
   last=row;
  }
 }
}
function clip(polygon,distance){
 const out=[];let a=polygon[polygon.length-1],da=distance(a);
 for(const b of polygon){
  const db=distance(b);
  if((da<0)!==(db<0)){
   const t=da/(da-db);out.push(a.map((v,j)=>v+(b[j]-v)*t));
  }
  if(db>=0)out.push(b);a=b;da=db;
 }
 return out;
}
function openBank(geometry){
 const v=new Float32Array(geometry.v),out=[],sections=[...westBank(),...inletBank()];
 for(let i=0;i<v.length;i+=24){
  const tri=[0,8,16].map(k=>Array.from(v.subarray(i+k,i+k+8)));
  let cut=false;
  for(const {a,b,ux,uz,start,end,length} of sections){
   const along=p=>(p[0]-a[0])*ux+(p[2]-a[1])*uz;
   // Ribbon corners sit on the bisector and can extend beyond the segment
   // along its tangent. Match both pairs of original 0.55 m endpoint offsets.
   const at=(p,q)=>Math.hypot(p[0]-q[0],p[2]-q[1])<=.551;
   if(!tri.every(p=>at(p,a)||at(p,b))||!tri.some(p=>at(p,a))||!tri.some(p=>at(p,b)))continue;
   const sides=[];
   if(start>0)sides.push(clip(tri,p=>start-along(p)));
   if(end<length)sides.push(clip(tri,p=>along(p)-end));
   for(const outside of sides){
    for(let j=2;j<outside.length;j++)out.push(...outside[0],...outside[j-1],...outside[j]);
   }
   cut=true;break;
  }
  if(!cut)out.push(...v.subarray(i,i+24));
 }
 return {v:new Float32Array(out)};
}
// A continuous soil fraction fades into the colour and texture of the mapped
// grass at the inland margin. Keep metre-based surface texture coordinates.
function bankQuad(g,a,b,c,d,cover){
 const uv=cover.map(t=>[t,-18]);
 g.tri(a,b,c,[uv[0],uv[1],uv[2]]);g.tri(a,c,d,[uv[0],uv[2],uv[3]]);
}
// Share part of the area-weighted normal across fracture edges. A low, broad
// ledge keeps its planes while a small cobble catches light across its corners.
function shoreRock(geometry){
 const v=geometry.v,points=new Map(),corners=[];
 for(let i=0;i<v.length;i+=24){
  const a=v.slice(i,i+3),b=v.slice(i+8,i+11),c=v.slice(i+16,i+19);
  const face=M.cross(M.sub(b,a),M.sub(c,a));
  for(const k of [i,i+8,i+16]){
   const key=v.slice(k,k+3).join(',');
   if(!points.has(key))points.set(key,[0,0,0]);
   const n=points.get(key);for(let j=0;j<3;j++)n[j]+=face[j];
   corners.push(n);
  }
 }
 for(const n of points.values()){const l=Math.hypot(...n)||1;for(let j=0;j<3;j++)n[j]/=l;}
 for(let k=0;k<v.length;k+=8){
  const n=M.norm(corners[k/8].map((s,i)=>.49*v[k+3+i]+.51*s));
  for(let j=0;j<3;j++)v[k+3+j]=n[j];
  v[k+7]=-21;
 }
 return geometry;
}
function emitBankEdge(engine){
 const earth=new G.Geometry(),rocks=new G.Geometry(),rand=M.rng(240826);
 const path=[];
 for(const edge of westBank()){
  const count=Math.ceil((edge.end-edge.start)/.82);
  for(let j=0;j<=count;j++){
   if(path.length&&j===0)continue;const f=edge.start+(edge.end-edge.start)*j/count;
   path.push([edge.a[0]+edge.ux*f,edge.a[1]+edge.uz*f]);
  }
 }
 const rows=[];
 for(let i=0;i<path.length;i++){
  const a=path[Math.max(0,i-1)],b=path[Math.min(i+1,path.length-1)];
  const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz),nx=-dz/length,nz=dx/length;
  // Positive offset goes inland on the western shore. At its two ends the
  // fitted slope meets the height and width of the adjoining mapped edge.
  const w=Math.min(1,i/2,(path.length-1-i)/2),p=path[i],spread=1+w*(.13*Math.sin(i*.76)+.08*Math.sin(i*1.73));
  const section=[[-.55-.92*w,.25-.27*w],[-.37-.30*w,.25-.02*w],[.12+.17*w,.25-.08*w],
   [.34+.35*w,.25-.145*w],[.55+1.10*w,.25-.228*w]];
  const covers=[1,.98,.63,.26,-.20];
  const row=section.map(([t,h])=>[p[0]+t*nx*spread,h,p[1]+t*nz*spread]);
  if(i)for(let j=1;j<row.length;j++)bankQuad(earth,rows[i-1][j-1],rows[i-1][j],row[j],row[j-1],
   [covers[j-1],covers[j],covers[j],covers[j-1]]);
  rows.push(row);
  if(w<.55||rand()<.25)continue;
  const pos=row[1],rx=.32+.47*rand(),rz=.23+.41*rand(),h=.12+.23*rand(),a0=tau*rand(),points=[];
  for(let j=0;j<7;j++){
   const angle=tau*j/7,along=rx*Math.cos(angle)*(.78+.25*rand()),across=rz*Math.sin(angle);
   points.push([along*Math.cos(a0)-across*Math.sin(a0),along*Math.sin(a0)+across*Math.cos(a0)]);
  }
  const rings=[[.8,-.8],[1,.12],[.59,.8]].map(([s,y])=>points.map(([x,z],j)=>[pos[0]+s*x,pos[1]+(y+.12*Math.sin(j*2.4))*h,pos[2]+s*z]));
  for(let j=0;j<7;j++){const n=(j+1)%7;
   for(let k=1;k<3;k++)rocks.quad(rings[k-1][j],rings[k][j],rings[k][n],rings[k-1][n]);
   rocks.tri([pos[0],pos[1]+.95*h,pos[2]],rings[2][n],rings[2][j]);
  }
 }
 inletEnds(earth);
 engine.add('site-verge-west-fish-soil',earth,M.identity(),'#aebf95',[0,252,0,0]);
 engine.add('site-verge-west-fish-stones',shoreRock(rocks),M.identity(),'#77786c',[22,252,0,0]);
}
function accepts(key){return bodyKeys.has(key)||key===shoreKey||key==='water-edge'||key==='water-252'||key==='cyl8_1';}
function fit(key,source,geometry){
 if(!accepts(key))return null;
 if(key==='water-252'&&source.length===28&&source[21]===252){
  const patches=Y.Footprints.surface({type:'MultiPolygon',coordinates:Y.FishInletWater.polygons.map(r=>[r])},.5);
  const v=new Float32Array(geometry.v.length+patches.v.length);v.set(geometry.v);v.set(patches.v,geometry.v.length);
  const wet={...geometry,v};return {geometry:wet,data:source,spatial:Y.Visibility.prepare(source,wet),count:1};
 }
 if(key==='water-edge'&&source.length===28&&source[20]===10&&source[21]===0){
  geometry=openBank(geometry);return {geometry,data:source,spatial:Y.Visibility.prepare(source,geometry),count:1};
 }
 if(key==='cyl8_1'){
  // Only the fish's two oblique strokes are superseded by the fitted cheek.
  const keep=[];for(let i=0;i<source.length;i+=28)if(source[i+21]!==id)keep.push(i);
  if(keep.length*28===source.length)return null;
  const data=new Float32Array(keep.length*28);keep.forEach((i,n)=>data.set(source.subarray(i,i+28),n*28));
  return {geometry,data,spatial:Y.Visibility.prepare(data,geometry),count:keep.length};
 }
 if(source[21]!==id)return null;
 const data=new Float32Array(source.subarray(0,28));
 if(key===shoreKey){
  geometry=foundation();data.set(M.transform([source[12],source[13]-.11,source[14]],[1,1,1],Math.PI/2));
  data.set(M.color('#79776b'),16);
 }else{
  geometry=key==='v10-fish-open-mouth'?flaredMouth():fittedSkin(geometry);
  data[16]*=.955;data[18]*=1.07;
  if(key==='v48-stonefish1102-shoulder-scales')smoothCarving(geometry);
 }
 // All sculpture parts share the original 0.53 m model origin. Store their
 // height above the 0.50 m lake surface so isolated views retain the water mark.
 const v=geometry.v;for(let j=0;j<v.length;j+=8)v[j+7]=v[j+1]+.03;
 // Runtime mesh overrides go straight to WebGL bufferData. Both native and
 // procedural paths upload the identical Float32 representation.
 if(!(v instanceof Float32Array))geometry={v:new Float32Array(v)};
 return {geometry,data,spatial:Y.Visibility.prepare(data,geometry),count:1};
}
// Two fitted patches occupy pockets on one side of the exposed headland. The
// archive close-up shows lodged straw, while the summer and autumn accounts
// place reeds and their pale seed heads on this same spit beside the fish.
function emitShoreReeds(engine,template,soil,rocks,gravel,origin){
 const v=template.v,baseVertices=[],roots=[];
 for(let i=0;i<v.length;i+=8){
  if(v[i+1]!==-.5||v[i+7]!==-12)continue;
  const p=[v[i],v[i+2]];
  if(baseVertices.some(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<.00001))continue;
  baseVertices.push(p);
  let stem=roots.find(group=>Math.hypot(group[0][0]-p[0],group[0][1]-p[1])<.018);
  if(!stem)roots.push(stem=[]);
  stem.push(p);
 }
 const upright={...template,plantSeasons:7},winter=new G.Geometry(),r=M.rng(1102252);
 winter.plantSeasons=8;
 function surface(mesh,x,z){
  let y=-Infinity;
  for(let i=0;i<mesh.v.length;i+=24){
   const u=mesh.v,ax=u[i],az=u[i+2],bx=u[i+8]-ax,bz=u[i+10]-az,cx=u[i+16]-ax,cz=u[i+18]-az;
   const det=bx*cz-bz*cx;
   if(Math.abs(det)<1e-9)continue;
   const b=((x-ax)*cz-(z-az)*cx)/det,c=(bx*(z-az)-bz*(x-ax))/det;
   if(b>=-.00001&&c>=-.00001&&b+c<=1.00001)y=Math.max(y,u[i+1]+b*(u[i+9]-u[i+1])+c*(u[i+17]-u[i+1]));
  }
  return y;
 }
 function straw(a,b,lo,hi){
  const tangent=M.norm(M.sub(b,a)),u=M.norm(M.cross(tangent,[0,0,1])),v=M.cross(tangent,u);
  const ring=Array.from({length:4},(_,j)=>M.add(M.mul(u,Math.cos(j*Math.PI/2)),M.mul(v,Math.sin(j*Math.PI/2))));
  const uv=[[1,-12],[1,-12],[1,-12]];
  for(let i=0;i<4;i++){
   const j=(i+1)%4,p=M.add(a,M.mul(ring[i],lo)),q=M.add(a,M.mul(ring[j],lo));
   const s=M.add(b,M.mul(ring[i],hi)),t=M.add(b,M.mul(ring[j],hi));
   winter.tri(p,q,t,uv);winter.tri(p,t,s,uv);
  }
 }
 const patches=[[-9.78,4.28,.59,1.20,.93],[-6.53,2.11,.52,1.03,2.55]];
 for(const [x,z,w,h,angle] of patches){
  const ground=surface(soil,x,z),m=M.transform([centre[0]+x,0,centre[1]+z],[w,h,w],angle);
  const d=.08,gx=(surface(soil,x+d,z)-surface(soil,x-d,z))/(2*d),gz=(surface(soil,x,z+d)-surface(soil,x,z-d))/(2*d);
  m[1]=m[0]*gx+m[2]*gz;m[9]=m[8]*gx+m[10]*gz;
  const xz=([u,v])=>[x+m[0]*u+m[8]*v,z+m[2]*u+m[10]*v];
  // Every corner of every basal ring must enter the actually drawn earth.
  let contact=ground;
  for(const [u,v] of baseVertices){
   const [px,pz]=xz([u,v]);contact=Math.min(contact,surface(soil,px,pz)-m[1]*u-m[9]*v);
  }
  m[13]=contact+.5*h-.008;
  engine.add('west-fish-reed-culms',upright,m,'#82965b',[3,252,1,0]);
  for(const [i,ring] of roots.entries()){
   const foot=xz([ring.reduce((s,p)=>s+p[0],0)/ring.length,ring.reduce((s,p)=>s+p[1],0)/ring.length]);
   const y=surface(soil,...foot),root=[foot[0],y-.008,foot[1]],a=.30+r()*1.42;
   const dx=Math.cos(a),dz=Math.sin(a),reach=.26+.49*r();
   const elbow=[root[0]+.048*dx,y+.13+.23*r(),root[2]+.048*dz];
   if(i%4===0){straw(root,elbow,.006,.004);continue;}
   const ex=root[0]+dx*reach,ez=root[2]+dz*reach;
   const top=Math.max(surface(soil,ex,ez),surface(rocks,ex,ez),surface(gravel,ex,ez),.5);
   const end=[ex,top+.008+.036*r(),ez];
   straw(root,elbow,.006,.0045);straw(elbow,end,.0045,.002);
  }
 }
 engine.add('west-fish-reed-winter-straw',winter,origin,'#bba774',[3,252,0,0]);
}
// North is negative z in the campus frame. The headland leaves open water
// between its toe and the small support beneath the fish.
function emit(engine,reeds){
 emitBankEdge(engine);
 const soil=new G.Geometry(),stone=new G.Geometry(),gravel=new G.Geometry();
 const rand=M.rng(9706378),water=.5,owner=252;
 const line=[[-14,7.9,2.25,.145],[-12,7.0,2.63,.23],[-10,5.65,2.55,.25],
  [-8,4.35,2.36,.239],[-6.25,3.02,2.05,.205],[-4.9,2.23,1.68,.169],
  [-3.63,1.78,1.04,.111],[-2.67,1.42,.43,.031],[-2.28,1.33,.12,-.08]];
 function widthAt(i){
  const lo=line[Math.max(0,i-1)],hi=line[Math.min(line.length-1,i+1)],dx=hi[0]-lo[0],dz=hi[1]-lo[1],n=Math.hypot(dx,dz);
  return [-dz/n,dx/n];
 }
 function cross(i,t){
  const [x,z,w,h]=line[i],n=widthAt(i);
  const y=water+h-(h+.118)*Math.pow(Math.abs(t),1.65);
  return [x+t*w*n[0],y,z+t*w*n[1]];
 }
 const sections=line.map((v,i)=>[-1,-.74,-.37,0,.38,.73,1].map(t=>cross(i,t)));
 for(let i=1;i<sections.length;i++){
  const a=sections[i-1],b=sections[i];
  const soilAt=(k,j)=>M.clamp(.13*k+.19+.50*Math.abs(j-3)/3,0,1);
  for(let j=1;j<a.length;j++)bankQuad(soil,a[j-1],a[j],b[j],b[j-1],
   [soilAt(i-1,j-1),soilAt(i-1,j),soilAt(i,j),soilAt(i,j-1)]);
  for(const j of [0,a.length-1]){
   const l=a[j],r=b[j];bankQuad(soil,l,r,[r[0],.02,r[2]],[l[0],.02,l[2]],[1,1,1,1]);
  }
 }
 function rock(g,x,y,z,rx,rz,h,angle){
  const ca=Math.cos(angle),sa=Math.sin(angle),base=[];
  const count=7+Math.floor(rand()*3);
  for(let j=0;j<count;j++){
   const a=(j+.2*(rand()-.5))*tau/count,m=.76+.28*rand(),px=rx*Math.cos(a)*m,pz=rz*Math.sin(a)*m;
   base.push([px*ca-pz*sa,pz*ca+px*sa]);
  }
  const rings=[[.71,-.65],[1,-.13],[.92,.46],[.61,.85]].map(([s,f],layer)=>base.map(([u,v],i)=>
   [x+u*s+.055*rx*layer,y+h*(f+.12*Math.sin(i*2.52+angle)),z+v*s]));
  for(let j=0;j<count;j++){
   const n=(j+1)%count;
   for(let k=1;k<rings.length;k++)g.quad(rings[k-1][j],rings[k][j],rings[k][n],rings[k-1][n]);
   g.tri([x+.08*rx,y+h,z],rings[3][n],rings[3][j]);
  }
 }
 for(let i=1;i<line.length-1;i++){
  for(const side of [-1,1]){
   const dist=Math.hypot(line[i+1][0]-line[i][0],line[i+1][1]-line[i][1]);
   const count=Math.max(1,Math.ceil(dist/.85));
   for(let j=0;j<count;j++){
    if(rand()<.23)continue;
    const t=side*(.59+.39*rand()),a=cross(i,t),b=cross(i+1,t),f=(j+.12+.76*rand())/count;
    const [x,y,z]=a.map((n,k)=>n+(b[k]-n)*f),size=.32+1.05*rand()**1.4;
    rock(size>.72?stone:gravel,x,y-.065,z,size*(.7+.33*rand()),size*(.38+.26*rand()),
     size*(.19+.24*rand()),rand()*tau);
   }
   // Small exposed fragments lie in the pockets between the larger stones.
   for(let j=0;j<3;j++){
    const t=side*(.39+.53*rand()),a=cross(i,t),b=cross(i+1,t),f=rand();
    const [x,y,z]=a.map((n,k)=>n+(b[k]-n)*f),r=.065+.12*rand();
    rock(gravel,x,y-.017,z,r*1.32,r*.74,r*.49,rand()*tau);
   }
  }
 }
 const origin=M.transform([centre[0],0,centre[1]],[1,1,1],0);
 engine.add('west-fish-bank-earth',soil,origin,'#aebf95',[0,owner,0,0]);
 engine.add('west-fish-bank-ledges',shoreRock(stone),origin,'#747467',[22,owner,0,0]);
 engine.add('west-fish-bank-cobbles',shoreRock(gravel),origin,'#8b8678',[22,owner,0,0]);
 // Low waterside tufts visible in the archive photograph. The original photo
 // supplies the habit only; the small individual clumps are fitted scenery.
 for(let form=0;form<2;form++){
  const g=new G.Geometry();
  for(let k=0;k<42;k++){
   const a=k*2.39996+rand()*.4,cs=Math.cos(a),sn=Math.sin(a),r=.13*Math.sqrt(rand());
   const length=.17+.27*rand(),height=.16+.25*rand(),span=.009+.012*rand(),tuck=.15+.22*rand();
   const pt=(t,side)=>[cs*(r+t*t*length)-sn*side*span*(1-t),-.5+height*t*(1-t*tuck)+.05*Math.sin(Math.PI*t),sn*(r+t*t*length)+cs*side*span*(1-t)];
   for(let j=0;j<4;j++){
    const t=j/4,v=(j+1)/4,a=pt(t,-1),b=pt(t,1),c=pt(v,1),d=pt(v,-1);
    g.tri(a,b,c,[[0,-8],[.2,-8],[.4,-8]]);if(j<3)g.tri(a,c,d,[[0,-8],[.4,-8],[.6,-8]]);
   }
  }
  for(let j=form;j<19;j+=2){
   const i=1+(j%6),f=.14+.65*rand(),off=(rand()-.5)*1.37,a=cross(i,off),b=cross(i+1,off);
   const xyz=a.map((n,k)=>n+(b[k]-n)*f),h=.7+.45*rand();
   const yaw=rand()*tau;
   if(reeds&&(j===3||j===7||j===9))continue;
   engine.add('west-fish-bank-grass-'+form,g,M.transform([centre[0]+xyz[0],xyz[1]+.5*h-.045,centre[1]+xyz[2]],[h,h,h],yaw),'#9b9863',[3,owner,1,0]);
  }
 }
 if(reeds)emitShoreReeds(engine,reeds[1],soil,stone,gravel,origin);
}
Y.WestLakeFish={accepts,bodyKeys,fit,emit};
})(YY);
