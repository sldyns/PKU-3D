/* Apply each building in order so shared instance streams retain earlier fits. */
(function(Y){
 Y.groupBuildingDetails=function(buildings){
  const revisions=buildings.filter(part=>typeof part.fit==='function');
  function fit(key,rows,bounds,geometry){
   let result=null;
   for(const part of revisions){
    if(!part.handles(key))continue;
    const next=part.fit(key,result?.data||rows,result?.spatial||bounds,result?.geometry||geometry);
    if(next)result=next;
   }
   return result;
  }
  return {
   emit(engine){for(const building of buildings)building.emit?.(engine);},
   handles(key){return revisions.some(part=>part.handles(key));},
   fit
  };
 };
 Y.DiningFocus=Y.groupBuildingDetails([Y.NongyuanFocus,Y.JiayuanFocus,Y.YannanFocus,Y.XueyiFocus,Y.XuewuFocus,Y.JiayuanPlazaFocus,Y.XuewuEastCourt]);
})(YY);
