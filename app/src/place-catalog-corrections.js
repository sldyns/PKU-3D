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
 const westLabel = '承泽园西侧院落';
 const wrongWestNames = new Set(['绣花楼', '繡花樓', 'Xiuhua Building']);
 const sourceIds = new Map([['relation/14320159',22], ['way/1122569396',989]]);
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
