/* The address follows a chosen place and its walking entrance. Manual camera
   motion and route playback do not create additional browser history entries. */
(function(Y){'use strict';
function create(browser,restore){
 let enabled=false,restoring=false,observed=null,pending=null,queued=false;
 // Chromium restricts file: history changes to the fragment. Keep an existing
 // document anchor and the original file query when navigating offline.
 const marker=/(?:^|&)pku-visit=([^&]*)/;
 function params(url=new URL(browser.location.href)){
  const q=new URLSearchParams(url.search),m=url.protocol==='file:'&&url.hash.slice(1).match(marker);
  if(m){
   for(const k of ['place','walk','angle','game'])q.delete(k);
   const [id,walk,angle]=m[1].split('/');
   if(id&&id!=='0')q.set('place',id);
   if(walk)q.set('walk',walk);
   if(angle)q.set('angle',angle);
  }
  return q;
 }
 function write(to,method){
  const url=new URL(browser.location.href),q=params(url);
  if((q.get('place')||'')===(to.id?String(to.id):'')&&(q.get('walk')||'')===to.walk&&
     (q.get('angle')||'')===to.angle&&(!to.id||!q.has('game')))return;
  if(url.protocol==='file:'){
   const parts=url.hash.slice(1).split('&').filter(s=>s&&!s.startsWith('pku-visit='));
   const value=[to.id,to.walk,to.angle];while(value.at(-1)==='')value.pop();
   parts.push('pku-visit='+value.join('/'));url.hash=parts.join('&');
  }else{
   for(const k of ['place','walk','angle','game'])url.searchParams.delete(k);
   if(to.id)url.searchParams.set('place',String(to.id));
   if(to.walk)url.searchParams.set('walk',to.walk);
   if(to.angle)url.searchParams.set('angle',to.angle);
  }
  try{browser.history[method](browser.history.state,'',url.href);}catch{}
 }
 function change(id=0,walk='',angle=''){
  if(!enabled)return;
  const to={id,walk,angle};
  if(restoring){observed=to;return;}
  // Entering a walk closes its card and leaving one restores it. Commit the
  // single settled destination after these synchronous UI transitions.
  pending=to;
  if(queued)return;
  queued=true;
  queueMicrotask(()=>{
   queued=false;
   const next=pending;pending=null;
   if(next)write(next,'pushState');
  });
 }
 function apply(initial=false){
  const q=params();pending=observed=null;restoring=true;
  try{restore(q,initial===true);}finally{restoring=false;}
  // Invalid or inaccessible entrances leave the visitor on the place card.
  // Canonicalize that same entry, including older redirected place IDs.
  if(observed&&q.has('place')&&!q.has('game'))write(observed,'replaceState');
 }
 function start(){
  if(enabled)return;
  enabled=true;
  browser.addEventListener('popstate',apply);
  apply(true);
 }
 return {params,change,start};
}
Y.PlaceHistory={create};
})(YY);
