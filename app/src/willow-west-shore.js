/* Willows at the narrows beside the Weiming Lake inscription stone.
 * In the November 2026 walk, views 10 and 11 show long shoots framing the
 * water; view 15 looks back at the planted stone bank. The individual root
 * positions and heights come from the existing tree inventory. */
(function(Y){
 'use strict';
 const profiles=new Map([
  [800249,{variant:5,gateTree:800422,yaw:-.806,width:.86,reach:1.28,water:[.5483,-.8363],rise:.04,radius:16.85}],
  [850252,{variant:3,yaw:-2.318,width:.86,reach:.85,water:[-.5207,.8538],rise:.055,radius:16.37}]
 ]);
 function matrix(profile,point,base,height){
  const m=Y.M.transform([point[0],base,point[1]],[height*profile.width,height,height*profile.reach],profile.yaw);
  // The two banks sit at different heights relative to the water. Raise
  // the outward reach gradually about the planted collar. Wood, inner
  // foliage and hanging leaves share this transform, including at distance.
  const [x,z]=profile.water;
  m[1]=(m[0]*x+m[2]*z)*profile.rise;
  m[9]=(m[8]*x+m[10]*z)*profile.rise;
  return m;
 }
 function describe(tree){
  const p=profiles.get(tree.id);
  if(!p)return tree;
  const basis=tree.id===800249?'未名湖石近景与隔汊反拍可辨向水面探出的垂柳，枝幅按题石、石岸及既有树位拟合。':
   '题石对岸的现有树位代表窄汊分岔旁的岸柳。照片可辨枝群，单株树根与枝幅是景观拟合。';
  return {...tree,type:'willow',crownRadius:p.radius,basis};
 }
 Y.WillowWestShore={profile:id=>profiles.get(id),matrix,describe};
})(YY);
