/* Place records for the registered north entrance and its two street gates. */
(function(Y){'use strict';
 const north=Y.CAMPUS.features.find(f=>f.properties.id==='node/380742837').properties;
 north.label='邱门（邱德拔北广场东侧）';
 north.aliases=[...new Set([...(north.aliases||[]),north.name,'邱德拔北广场东侧'])];
 north.architecture={...north.architecture,summary:'中关村北大街西侧，银灰色伸缩门接在邱德拔北广场东边的围栏之间。'};
 const south=Y.CAMPUS.features.find(f=>f.properties.id==='node/10729924621').properties;
 south.references=[...south.references,{title:'燕园大厦门外卖快递空间 · 北京大学房地产管理部 · 2026-09-18',url:'https://fdcb.pku.edu.cn/gzdt/bmdt/15b12a76e03e4f7580c36d4b93c6ed18.htm'}];
 const stadium=Y.CAMPUS.features.find(f=>f.properties.pickId===40)?.properties;
 if(stadium){
  stadium.aliases=[...new Set([...(stadium.aliases||[]),stadium.label,'北京大学体育馆'])];
  stadium.label='邱德拔体育馆';
  stadium.architecture={...stadium.architecture,summary:'从北广场登四十级石阶，两跑之间设有整宽的休息平台。入口玻璃和馆名在阶顶。'};
  stadium.scopeNote='楼身轮廓沿用地图。北梯平面参照三期卫星影像，踏步高度、平台进深和门廊细部为影像拟合。';
  stadium.references=[...(stadium.references||[]),{title:'四十级台阶 · 北大新闻网',url:'https://news.pku.edu.cn/xwzh/711a1a6a01b34b9f9970260eb974e793.htm'}];
 }
 const plaza=Y.CAMPUS.features.find(f=>f.properties.pickId===846)?.properties;
 if(plaza){
  plaza.architecture={...plaza.architecture,summary:'理科五号楼东侧的石铺通道通往体育馆北广场。两道深色纵带沿通道延伸，阶前铺面带有折纹。'};
  plaza.scopeNote='铺面范围和纹样依据卫星影像与校方照片拟合。临时停车设施随使用安排变化。';
 }
})(YY);
