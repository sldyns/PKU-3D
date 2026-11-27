/* PKU's housing inventory lists five floors in the main bars and six in the
 * first unit. The exact location of that unit is not assigned to an annex. */
(function(Y){'use strict';
const source='https://dorm.pku.edu.cn/docs/20230630172600054900.pdf';
const bars=new Map([[863,'way/876533982'],[864,'way/876533983']]);
for(const f of Y.CAMPUS.features){
 const p=f.properties;
 if(bars.get(p.pickId)!==p.id)continue;
 p.floors=5;
 p.mainBarFloors={label:'主楼长条五层，房源表另列一单元六层。',source};
}
// The inherited dorm facades emit a full-height pier once for every floor.
// Keep its first matrix and material. Each storey's glazing and bands differ.
function draw(b,f,add){
 const engine=b.e,original=engine.add,piers=new Set();
 engine.add=function(key,g,m,colour,params,uv){
  if(key==='box'&&colour==='#e4e3d8'&&params[1]===f.properties.pickId&&m[5]===f.properties.height){
   const signature=m.join(',');
   if(piers.has(signature))return;
   piers.add(signature);
  }
  return original.call(this,key,g,m,colour,params,uv);
 };
 try{return Y.Architecture30.footprint(b,f,add);}
 finally{engine.add=original;}
}
const architecture=Y.Architecture30,previous=architecture.render;
architecture.render=function(b,f,add){
 return bars.get(f.properties.pickId)===f.properties.id?draw(b,f,add):previous.call(this,b,f,add);
};
Y.WeixiuResidenceFloors={bars,draw};
})(YY);
