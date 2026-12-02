/* Stone paving between the central red gate and the Humanities Court junctions.
 * The 2011 frontage, Foundation panorama and winter aerial show two light
 * edging courses. Tree shadows obscure sections of the western edge. */
(function(Y){'use strict';
const centre=[138.19588,-366.93304],length=Math.hypot(.043234,.317066);
const dx=.043234/length,dz=.317066/length;
const point=(u,d)=>[centre[0]+u*dz+d*dx,centre[1]-u*dx+d*dz];
// The gate-side course meets the nosing between the sloped cheeks. The two
// lateral shoulders run back to the existing wall plinth. The southern limit
// is the north lip of the shaded, narrower approach to the campus lane.
const sections=[
 [.64,-4.30,4.30],[9.15,-5.45,3.20],[16.40,-5.82,2.84],
 [28.00,-6.10,2.68],[37.60,-6.20,2.70],[40.30,-4.55,1.08],
 [42.00,-3.89,-1.88]
];
const faces=[];
function quad(a,b,c,d,rim=false){faces.push({ring:[a,b,c,d],rim});}
const curb=.22;
// Bound the stone field with a single edge course. Leave it open where each
// side path joins. The main field and edges share vertices and elevation.
function span(front,back,leftEdge=true,rightEdge=true){
 const [a,l,r]=front,[b,ll,rr]=back;
 const mids=[l,l+curb,r-curb,r],ends=[ll,ll+curb,rr-curb,rr];
 for(let i=0;i<3;i++)quad([mids[i],a],[mids[i+1],a],[ends[i+1],b],[ends[i],b],i===0&&leftEdge||i===2&&rightEdge);
}
for(const [l,r] of [[-4.30,-2.75],[2.75,4.30]])quad([l,.16],[r,.16],[r,.64],[l,.64]);
const junctions=[{d:9.45,right:true},{d:16.28,right:false}];
for(let i=1;i<sections.length;i++){
 const a=sections[i-1],b=sections[i],stops=[a[0],b[0]];
 for(const j of junctions)for(const d of [j.d-1.14,j.d+1.14])if(d>a[0]&&d<b[0])stops.push(d);
 stops.sort((u,v)=>u-v);
 const at=d=>[d,...[1,2].map(k=>a[k]+(b[k]-a[k])*(d-a[0])/(b[0]-a[0]))];
 for(let j=1;j<stops.length;j++){
  const mid=(stops[j-1]+stops[j])/2;
  span(at(stops[j-1]),at(stops[j]),!junctions.some(g=>!g.right&&Math.abs(mid-g.d)<1.14),!junctions.some(g=>g.right&&Math.abs(mid-g.d)<1.14));
 }
}
const xy=p=>point(p[0],p[1]),rings=faces.map(f=>f.ring.map(xy));
const outer=sections.slice(1).map(([d,l,r],i)=>{
 const [a,la,ra]=sections[i];
 return [[la,a],[ra,a],[r,d],[l,d]].map(xy);
});
const cutPolygons=[rings[0],rings[1],...outer];
const all=cutPolygons.flat(),xs=all.map(p=>p[0]),zs=all.map(p=>p[1]);
const bounds=[Math.min(...xs),Math.min(...zs),Math.max(...xs),Math.max(...zs)];
function fit(src,excavate){
 const trimmed=excavate(src,{bounds,cutPolygons});
 const result=new Float32Array(trimmed.length+faces.length*48);result.set(trimmed);
 let offset=trimmed.length;
 for(const {ring,rim} of faces)for(const i of [0,2,1,0,3,2]){
  const [u,d]=ring[i],[x,z]=point(u,d);
  // The existing footpath material accepts metric paving charts. Dress the
  // edge as a narrow row of lengthwise setts and lay rectangular flags across
  // the field. Both have the same top plane as the connected public paths.
  const uv=rim?[d*.78,u*.25]:[u*.80,d*.85];
  result.set([x,.12,z,0,1,0,uv[0],4096+uv[1]],offset);offset+=8;
 }
 return result;
}
Y.HumanitiesCourt={point,cutPolygons,bounds,fit};
})(YY);
