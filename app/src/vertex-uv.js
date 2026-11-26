/* Replay a mesh's authored UVs from its unchanged binary32 positions. */
(function(Y){'use strict';
function faceMatches(words,i){
 const x=words[i+3]&0x7fffffff,y=words[i+4]&0x7fffffff,z=words[i+5]&0x7fffffff;
 const largest=Math.max(x,y,z);
 // Only compare normal axes when the largest one is a finite normal float
 // or all three are zero. A GPU that flushes subnormals gets the same axis.
 if(largest>=0x7f800000||(largest&&largest<0x00800000))return false;
 if(x>=y&&x>=z)return words[i+6]===words[i+2]&&words[i+7]===words[i+1];
 if(y>=z)return words[i+6]===words[i]&&words[i+7]===words[i+2];
 return words[i+6]===words[i]&&words[i+7]===words[i+1];
}
function projection(vertices){
 if(vertices.BYTES_PER_ELEMENT!==4||!vertices.length||vertices.length%8)return 0;
 const words=new Uint32Array(vertices.buffer,vertices.byteOffset,vertices.length);
 let horizontal=true,faces=true;
 for(let i=0;i<words.length;i+=8){
  if((words[i+6]&0x7fffffff)>=0x7f800000||(words[i+7]&0x7fffffff)>=0x7f800000)return 0;
  horizontal=horizontal&&words[i+6]===words[i]&&words[i+7]===words[i+2];
  faces=faces&&faceMatches(words,i);
  if(!horizontal&&!faces)return 0;
 }
 return horizontal?1:2;
}
function pack(vertices,mode,storage,offset=0){
 if((mode!==1&&mode!==2)||vertices.BYTES_PER_ELEMENT!==4||!vertices.length||vertices.length%8)return null;
 const words=new Uint32Array(vertices.buffer,vertices.byteOffset,vertices.length);
 const count=words.length/8,length=count*6+1;
 const out=storage?new Uint32Array(storage,offset,length):new Uint32Array(length);
 for(let i=0,j=0;i<words.length;i+=8,j+=6){
  if((words[i+6]&0x7fffffff)>=0x7f800000||(words[i+7]&0x7fffffff)>=0x7f800000)return null;
  const matches=mode===1?words[i+6]===words[i]&&words[i+7]===words[i+2]:faceMatches(words,i);
  if(!matches)return null;
  for(let k=0;k<6;k++)out[j+k]=words[i+k];
 }
 // One three-byte vertex attribute per draw. Its divisor exceeds the last
 // instance index in every legal GLsizei draw. Keep the next mesh aligned.
 out[length-1]=0;
 new Uint8Array(out.buffer,out.byteOffset+count*24,4)[2]=mode;
 return out;
}
Y.VertexUV={projection,pack};
})(YY);
