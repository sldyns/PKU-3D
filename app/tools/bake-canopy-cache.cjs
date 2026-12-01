'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),crypto=require('node:crypto'),zlib=require('node:zlib');
const root=path.resolve(__dirname,'..'),dir=path.join(root,'assets/runtime-v46/scene');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const base=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json')));
const survey=JSON.parse(read('data/campus-canopy.json'));
survey.weixiu=JSON.parse(read('data/weixiu-canopy.json'));
survey.changchun=JSON.parse(read('data/changchun-dining-tree.json'));
survey.academicYard=JSON.parse(read('data/academic-yard-tree.json'));
survey.southeastFrontage=JSON.parse(read('data/southeast-frontage-trees.json'));
survey.northeastFrontage=JSON.parse(read('data/northeast-frontage-trees.json'));
const source=JSON.stringify(survey);
const c=vm.createContext({YY:{},Float32Array,Map,Set});for(const file of ['data','math','geometry','models','footprints','architecture-v30','landscape-v42','canopy-survey'])vm.runInContext(read('src/'+file+'.js'),c,{filename:file+'.js'});
const api=c.YY.CanopySurvey,plan=api.layout(survey,base.campus.trees,c.YY.Landscape42.elevation),parts=[],records=[],decoded=new Map();let bytes=0,instances=0,triangles=0;
function unpack(index){if(decoded.has(index))return decoded.get(index);const ch=base.chunks[index],packed=fs.readFileSync(path.join(dir,ch.file)),input=zlib.gunzipSync(packed);let raw=input;
 if(ch.shuffle){raw=Buffer.alloc(input.length);let k=0;for(let lane=0;lane<ch.shuffle;lane++)for(let i=lane;i<raw.length;i+=ch.shuffle)raw[i]=input[k++];}
 if(raw.length!==ch.rawBytes||hash(raw)!==ch.sha256)throw Error('Unexpected source instance bytes');decoded.set(index,raw);return raw;}
function floats(ref){const raw=unpack(ref.chunk);return new Float32Array(raw.buffer,raw.byteOffset+ref.offset,ref.length);}
function append(view){const b=Buffer.from(view.buffer,view.byteOffset,view.byteLength),ref={chunk:base.chunks.length,offset:bytes,length:view.length};parts.push(b);bytes+=b.length;return {ref,hash:hash(b)};}
for(let i=0;i<base.buckets.length;i++){
 const b=base.buckets[i];if(!api.handles(b.key))continue;const result=api.fitBucket(plan,b.key,floats(b.data),floats(b.spatial));if(!result)continue;
 const d=append(result.data),s=append(result.spatial),n=result.count-b.count;instances+=n;triangles+=n*base.meshes[b.mesh].vertexCount/3;
 records.push([i,{key:b.key,count:result.count,data:d.ref,spatial:s.ref,dataHash:d.hash,spatialHash:s.hash}]);
}
const expectedTrees=survey.crowns.length+survey.weixiu.trees.length+survey.changchun.trees.length+survey.academicYard.trees.length+survey.southeastFrontage.trees.length+survey.northeastFrontage.trees.length;
if(!records.length||instances!==3*expectedTrees||bytes>2*1024*1024)throw Error('Incomplete or oversized tree instance cache');
const raw=Buffer.concat(parts),compressed=zlib.gzipSync(raw,{level:9}),digest=hash(compressed),key=digest.slice(0,24),file='chunk-'+key+'.bin.gz',fallback='chunk-'+key+'.js';
const chunk={key,file,fallback,kind:'instances',bytes:compressed.length,rawBytes:raw.length,shuffle:0,sha256:hash(raw)};
const sourceHash=hash([base.sourceHash,hash(source),hash(read('src/canopy-survey.js')),chunk.sha256].join(':'));
const patch={parent:base.sourceHash,sourceHash,chunkIndex:base.chunks.length,chunk,buckets:records,instances,triangles};
const effective=api.applyPackage(base,patch,survey,c.YY.Landscape42.elevation);
fs.writeFileSync(path.join(dir,file),compressed);fs.writeFileSync(path.join(dir,fallback),'YY.SceneCache46.receive('+JSON.stringify(key)+','+JSON.stringify(compressed.toString('base64'))+');');
fs.writeFileSync(path.join(dir,'canopy-effective.json'),JSON.stringify(effective));
fs.writeFileSync(path.join(dir,'canopy-layout.js'),'YY.CanopySurvey.survey='+source.trim()+';\nYY.SCENE_PACKAGE46=YY.CanopySurvey.applyPackage(YY.SCENE_PACKAGE46,'+JSON.stringify(patch)+',YY.CanopySurvey.survey,YY.Landscape42.elevation);');
process.stdout.write(JSON.stringify({sourceHash,file,fallback,sha256:digest,records:records.length,instances,triangles,bytes,compressed:compressed.length}));
