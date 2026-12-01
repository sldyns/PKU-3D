/* Public place metadata, shared by the map, viewer and offline catalogue. */
(function (Y) {
 'use strict';
 const bioLabel = '国际生物岛（原华腾科技大厦）';
 const bioAliases = ['东北侧北部楼群东翼（名称待核）', '东北侧北部楼群东翼', '华腾科技大厦', '科方孵化器', '北化国际生物岛'];
 const bioLimits = '东侧入口题名已据2026年竣工实照核对。主体层高、各翼分界及其他立面仍为拟合。';
 const bioView = {target:[362.37,4.28,-641.12], bounds:[359.9,.18,-647.8,366,6.72,-633.1], yaw:1.872, elevation:.12};
 const bioReferences = [
  {title:'北京化工集团 · 2026年10月建成外观与英文题名近照', url:'https://www.bjhgjt.com.cn/news/xingyezixun/2026/1008/4607.html'},
  {title:'北京化工集团 · 2026年11月更新后入口实照', url:'https://www.bjhgjt.com.cn/news/xingyezixun/2026/1105/4631.html'},
  {title:'首都建设报 · 华腾科技大厦改造竣工与命名', url:'https://paper.bdcn-media.com/html/2026-06/15/content_3_9378.htm'}
 ];
 const secondTeachingSummary = '二教两翼呈 L 形，灰瓦坡顶内侧有采光带。四层灰砖墙体之上，第五层向内退进。东北角北墙装有中英文银色楼名。西立面北端有四组通高窗，向南可见玻璃竖井和大洞口。';
 const secondTeachingScope = '东北角北墙的楼名位置可由揭幕照片与两个街景机位交叉定位。两翼的坡顶与内侧采光带可见于航片。层高、窗洞尺寸和玻璃竖井进深仍按影像估计，北翼朝庭院的一面资料有限。';
 const secondTeachingPhotoCaptions = {
  'https://www.brdr.com.cn/uploads/150420/26-150420093304b2.jpg': {title:'北立面坡屋面与东北角题名', direction:'从北侧道路看东北角，银色中英文楼名位于朝北的灰砖墙上。'},
  'https://www.brdr.com.cn/uploads/150420/26-1504200933552M.jpg': {title:'西立面玻璃竖井与大洞口', direction:'从西侧庭园看主楼，玻璃竖井与大洞口位于同一面。'},
  'https://www.brdr.com.cn/uploads/150420/26-150420093414940.jpg': {title:'西立面北端的四组通高窗', direction:'从西北侧斜看西立面，通高窗左侧可见转角。'},
  'https://cetl.pku.edu.cn/peking/cetl/view1/jiaoxuezhicheng/pic/15.jpg': {title:'北立面入口与东北角题名', direction:'从北侧道路看入口台阶与首层转角玻璃，中英文楼名位于转角上方的北墙。'},
  'https://photo.tuchong.com/493/f/133179.jpg': {title:'西立面玻璃竖井与大洞口', direction:'从西侧庭园看主楼。'},
  'https://photo.tuchong.com/493/f/412905.jpg': {title:'从上层俯看内院洞口与宽玻璃窗', direction:'俯视内院，右侧可见与洞口墙面垂直的楼翼。'}
 };
 const secondTeachingReferences = [
  {title:'北京大学教育基金会 · 李兆基楼揭幕照片', url:'https://www.pkuef.org/info/1034/4372.htm', note:'揭幕照片可见「李兆基楼」「Lee Shau Kee Building」银色立体字、灰砖及相邻玻璃转角。'},
  {title:'设计方 · 第二教学楼建筑外景', url:'https://www.brdr.com.cn/html/xiangmuzhanshi/599.html', note:'北立面坡屋面、退进顶层与东北角题名。另两幅从西侧拍摄，可见通高窗、玻璃竖井和大洞口。'},
  {title:'北京大学教学促进中心 · 二教入口外观', url:'https://cetl.pku.edu.cn/peking/cetl/view1/jiaoxuezhicheng/08-1.html', note:'北立面入口台阶、东北角楼名及首层转角玻璃。'}
 ];
 const westLabel = '承泽园西侧院落';
 const wrongWestNames = new Set(['绣花楼', '繡花樓', 'Xiuhua Building']);
 const sourceIds = new Map([['relation/14320159',22], ['way/240825557',92], ['way/1122569396',989]]);
 function pick(row, key) {
  if (typeof row.id === 'string' && row.id.includes('/')) return sourceIds.get(row.id);
  return Number(row.pickId ?? row.id ?? key);
 }
 function correctPlace(row, key) {
  switch (pick(row, key)) {
   case 22:
    row.name = '国际生物岛';
    row.label = row.displayName = bioLabel;
    row.aliases = [...new Set([...(row.aliases || []), ...bioAliases])];
    row.frontObservation46 = bioView;
    row.scopeNote = '当代入口按2026年竣工正照定位。西侧另有2013年旧门的历史拟合，建筑其余部分仍沿用既有体量。';
    if (row.architecture) row.architecture = {...row.architecture, limits:bioLimits};
    for (const field of ['references','publicReferences']) {
     const existing = row[field] || [];
     row[field] = [...existing, ...bioReferences.filter(ref => !existing.some(old => old.url === ref.url))];
    }
    break;
   case 92:
    row.architecture = {...row.architecture, summary:secondTeachingSummary};
    row.scopeNote = secondTeachingScope;
    row.referencePhotoCaptions = secondTeachingPhotoCaptions;
    for (const field of ['references','publicReferences']) {
     const remaining = (row[field] || []).filter(old => !secondTeachingReferences.some(ref => ref.url === old.url));
     row[field] = [...secondTeachingReferences, ...remaining];
    }
    break;
   case 989:
    row.name = row.label = row.displayName = westLabel;
    row.aliases = [...new Set([...(row.aliases || []).filter(name => !wrongWestNames.has(name)), westLabel])];
    if (row.tags) row.tags = Object.fromEntries(Object.entries(row.tags).filter(([k,v]) =>
     !(k.split(':')[0] === 'name' && wrongWestNames.has(v))));
    break;
  }
 }
 for (const feature of Y.CAMPUS.features) correctPlace(feature.properties);
 for (const row of Y.ARCHIVE.rows) {
  switch (pick(row)) {
   case 22:
    row.label = bioLabel;
    row.legacyNames = [...new Set([...(row.legacyNames || []), ...bioAliases])];
    row.description = '原华腾科技大厦于2026年完成改造，现名国际生物岛。';
    row.limits = bioLimits;
    row.frontObservation46 = bioView;
    break;
   case 989:
    row.label = westLabel;
    break;
  }
 }
 // Current prepared scenes use registryIds pointing back to CAMPUS.features.
 // Some stored catalogues instead carry flat place records of their own.
 for (const places of [Y.DATA?.places, Y.CAMPUS.places, Y.SCENE_PACKAGE46?.campus?.places]) {
  if (!places) continue;
  for (const [key, record] of Object.entries(places)) {
   if (record && typeof record === 'object') correctPlace(record.properties || record, Array.isArray(places) ? undefined : key);
  }
 }
})(YY);
