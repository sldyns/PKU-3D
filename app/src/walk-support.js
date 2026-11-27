/* Load the cooked, tile-indexed walking surfaces alongside the prepared scene.
   The classic script carries the same data on file origins and older browsers. */
(function(Y){'use strict';
 const files=Y.walkSupportFiles,base=document.currentScript?.src||document.baseURI;
 let ready;
 function scriptData(){
  return new Promise((resolve,reject)=>{
   const script=document.createElement('script');script.src=new URL(files.script,base).href;
   script.onload=()=>{
    const data=Y.walkSupportPacket;delete Y.walkSupportPacket;script.remove();
    if(data)resolve(data);else reject(Error('Walking surfaces missing from local package'));
   };
   script.onerror=()=>{script.remove();reject(Error('Walking surfaces unavailable'));};
   document.head.append(script);
  });
 }
 async function read(){
  if(/^https?:$/.test(location.protocol)&&typeof DecompressionStream==='function'&&globalThis.crypto?.subtle){
   try{
    const response=await fetch(new URL(files.gzip,base));
    if(!response.ok||!response.body)throw Error('Walking surface download failed');
    const raw=await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',raw)),x=>x.toString(16).padStart(2,'0')).join('');
    if(digest!==files.sha256)throw Error('Walking surface checksum mismatch');
    return JSON.parse(new TextDecoder().decode(raw));
   }catch{/* The independently packaged script can recover a missing or stale response. */}
  }
  return scriptData();
 }
 Y.loadWalkSupport=function(){
  if(!ready)ready=read().then(data=>Y.CampusTerrain.registerDecks(data)).catch(error=>{ready=null;throw error;});
  return ready;
 };
})(YY);
