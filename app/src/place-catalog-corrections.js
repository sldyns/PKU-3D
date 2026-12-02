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
 const scienceMap = {title:'北京大学 · 燕园校区地图', url:'https://isdplus.pku.edu.cn/dfiles/pdf/map.pdf'};
 const scienceRooms = {title:'北京大学计算机学院 · 理科一号楼、理科二号楼及英杰月光厅的讲座地点', url:'https://cs.pku.edu.cn/xyxw/jzxx/13.htm'};
 const scienceWing = {
  label:'理科楼群连廊与裙房',
  aliases:['理科楼连接段 · 理一／理二北侧', '理科楼连接段', '理一理二连廊', '理科一—二号楼连接段'],
  summary:'理科一号楼东侧与理科二号楼西侧之间有一段横向连接翼。朝南面向广场的玻璃门厅属于英杰交流中心。',
  scope:'这里标示相连的楼翼与裙房，范围延伸至理科三号楼一侧。校图分别标出各座主楼，图书馆亦记有理科二号楼西连廊。各层房间的归属尚无完整图纸。'
 };
 const yingjie = {
  label:'英杰交流中心',
  aliases:['英杰', '英杰（范围待核）', '阳光厅', '月光厅', '星光厅', 'Ho Ying Chie Overseas Exchange Center'],
  summary:'英杰交流中心位于理科一号楼与理科二号楼之间。从南侧广场进入，三组玻璃自动门上方的镜面幕墙题有「英杰交流中心」。一层中央为阳光厅，月光厅位于其后方，另设星光厅。',
  scope:'此处定位到英杰朝向广场的入口和会场。校方记载英杰大楼由多个单位共用，对外交流中心使用一、二层的部分空间及中央天井。'
 };
 const wingReferences = [
  {title:'OpenStreetMap · 楼群复合轮廓与两个内院', url:'https://www.openstreetmap.org/relation/14962080'},
  {title:'北京大学图书馆 · 理科二号楼西连廊地址', url:'https://www.lib.pku.edu.cn/portal/cn/fg/yuanxifenguan'},
  scienceMap
 ];
 const yingjieReferences = [
  {title:'北京大学教育基金会 · 英杰交流中心命名与入口照片', url:'https://www.pkuef.org/info/1034/4378.htm'},
  {title:'北京大学对外交流中心 · 会场楼层与阳光厅沿革', url:'https://oec.pku.edu.cn/gywm/fzhg/7jlzx925.htm'},
  {title:'大学社会责任高峰论坛 · 一层会场与主入口平面图', url:'https://www.usrnetwork.org/app/uploads/2021/10/USR_Summit_2016_brochure_web-2.pdf#page=124'},
  {title:'北京大学新闻网 · 交流中心广场正面与玻璃门列', url:'https://news.pku.edu.cn/info/6251/790941.htm'},
  {title:'北京大学 · 英杰会议地点与前往农园的路线', url:'https://www.geophy.pku.edu.cn/docs/20211015110147892288.pdf#page=8'}
 ];
 function addReferences(row, refs) {
  for (const field of ['references','publicReferences']) {
   const others = (row[field] || []).filter(item => !refs.some(ref => ref.url === item.url));
   row[field] = [...refs, ...others];
  }
 }
 const westLabel = '承泽园西侧院落';
 const wrongWestNames = new Set(['绣花楼', '繡花樓', 'Xiuhua Building']);
 const entrances = new Map([
  [7, {summary:'刘水楼南面是灰石立面和玻璃砖窗带。从沥青前庭穿过两条种植带之间的石铺通道，可以走到门廊。',reference:{title:'北京大学环境科学与工程学院 · 南门演练现场',url:'https://cese.pku.edu.cn/xwzx/12hjkxygcxy170902.htm'}}],
  [154, {summary:'临湖轩院内的卵石路绕过石盆，两侧种竹。沿小径登阶可到红门前的廊下。',reference:{title:'北京大学国际合作部 · 临湖轩院内',url:'https://www.oir.pku.edu.cn/dfiles/16033/tpl/pku/public/img/aboutus-ppt2.jpg'}}],
  [402, {summary:'镜春园79号南门的横匾题着「怀宁园」，门旁有79号门牌。石铺路接到门前浅阶，门槛在两扇朱门前。',scope:'南门、门匾和外侧石阶有数学中心的正面照片可对照。院内楼房的层数、窗列和完整院界仍缺少现场尺寸。',reference:{title:'北京国际数学研究中心 · 怀宁园南门',url:'https://bicmr.pku.edu.cn/upload/article/201712/20/1513750062644792.jpg'}}]
 ]);
 const sourceIds = new Map([['relation/11975584',7], ['way/272353675',154], ['way/1075644757',402], ['relation/13059307',15], ['relation/14962080',25], ['relation/14962081',26], ['way/444991873',184], ['relation/14320159',22], ['way/240825557',92], ['way/1122569396',989]]);
 function pick(row, key) {
  if (typeof row.id === 'string' && row.id.includes('/')) return sourceIds.get(row.id);
  return Number(row.pickId ?? row.id ?? key);
 }
 function correctPlace(row, key) {
  const id = pick(row, key);
  const entry = entrances.get(id);
  if (entry) {
   row.summary = entry.summary;
   row.architecture = {...row.architecture, summary:entry.summary};
   if (entry.scope) row.scopeNote = row.architecture.limits = entry.scope;
   if (id === 402) row.aliases = [...new Set([...(row.aliases || []), '怀宁园'])];
   addReferences(row, [entry.reference]);
   return;
  }
  switch (id) {
   case 15:
   case 26: {
    const isFirst = id === 15;
    const aliases = isFirst ? ['理一','理科1号楼'] : ['理二','理科2号楼','理科二号楼（逸夫苑）'];
    row.aliases = [...new Set([...(row.aliases || []), ...aliases])];
    addReferences(row, [scienceMap, scienceRooms]);
    break;
   }
   case 25:
   case 184: {
    const place = id === 25 ? scienceWing : yingjie;
    row.name = row.label = row.displayName = place.label;
    row.aliases = [...new Set([...(row.aliases || []), ...place.aliases])];
    row.architecture = {...row.architecture, description:place.summary, summary:place.summary};
    row.scopeNote = place.scope;
    if (id === 25) {
     row.relatedPlaceId = 184;
     row.labelPoint = [343,248];
     row.labelHeight = 13.5;
     row.focusObservation46 = {target:[343,7,248], bounds:[318,0,234,365,15,265], yaw:.35, elevation:.95};
    } else {
     row.focusObservation46 = {target:[322.8,4.6,287.67], bounds:[307,.55,284,338.6,10.65,289.8], yaw:.055, elevation:.15};
     row.frontObservation46 = row.focusObservation46;
    }
    addReferences(row, id === 25 ? wingReferences : yingjieReferences);
    break;
   }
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
  const entry = entrances.get(pick(row));
  if (entry) {
   row.description = row.summary = entry.summary;
   if (entry.scope) row.limits = entry.scope;
   continue;
  }
  switch (pick(row)) {
   case 25:
   case 184: {
    const place = pick(row) === 25 ? scienceWing : yingjie;
    row.label = place.label;
    row.legacyNames = [...new Set([...(row.legacyNames || []), ...place.aliases])];
    row.description = row.summary = place.summary;
    row.limits = place.scope;
    break;
   }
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
