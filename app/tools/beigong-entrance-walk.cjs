'use strict';

// The museum panorama places the lower flight west of the door. At the top,
// cross the original granite terrace and turn onto the short flight to the door.
const owner = 105, origin = [-303.98405, -180.6908], angle = .015488602403984619;
const u = [-Math.cos(angle), Math.sin(angle)], v = [-Math.sin(angle), -Math.cos(angle)];
const world = (a, b) => [origin[0] + a*u[0] + b*v[0], origin[1] + a*u[1] + b*v[1]];
const coordinate = (p, axis) => (p[0]-origin[0])*axis[0] + (p[2]-origin[1])*axis[1];
const lower = [5.012-1.55, 5.012+1.55], terraceFront = 1.1375990886738236;
const back = .01, approach = 4.4, upperHalf = 1.575;
function areas() {
  const ring = [[-upperHalf,back], [lower[1],back], [lower[1],approach], [lower[0],approach],
                [lower[0],terraceFront], [-upperHalf,terraceFront], [-upperHalf,back]];
  return [{pickId:owner, ring:ring.map(p=>world(...p))}];
}

const root = 'office105-north-next-';
const stairs = new Set(['large-steps','small-steps','threshold'].map(part=>root+part));
const stone = 'v30-clipped-105-office-#c1c0b2|10|0', path = 'footpaths-pond-ground-cut-6';
const barriers = new Set(['large-cheeks','frames','panels','glass'].map(part=>root+part));

// The hall has a rigid terrain datum. Its graded footpath instead follows
// the local terrain + .12 m at the stair toe. Distribute that difference
// over the eight existing risers, retaining the terrace and the buried base.
function fit(key, sourceGeometry, rows, Y) {
  if (key!==root+'large-steps'||rows.length!==28||rows[21]!==owner) return null;
  const geometry=sourceGeometry(), src=geometry.v, levels=new Set();
  let toe=-Infinity;
  for(let i=0;i<src.length;i+=8) {
    levels.add(src[i+1]);
    toe=Math.max(toe,src[i+2]);
  }
  const heights=Array.from(levels).sort((a,b)=>a-b);
  if(heights.length!==9) throw Error('Expected Beigong north flight with eight levels and a base');
  const road=world(5.012,toe), terrain=Y.CampusTerrain;
  const ground=terrain.height(...road)+.12-terrain.objectHeight(owner,...road);
  const increment=(heights[8]-ground)/8;
  const fitted=new Map(heights.slice(1,-1).map((old,i)=>[old,ground+(i+1)*increment]));
  const vertices=Float32Array.from(src);
  for(let i=1;i<vertices.length;i+=8) vertices[i]=fitted.get(src[i])??src[i];
  return {...geometry,v:vertices};
}

// Cut only the approach to the first tread and the occupied strip of the
// inherited terrace. Their large parent meshes continue elsewhere on campus.
function clipped(tri, bounds, emit) {
  let poly = tri;
  for (const [axis,edge,sign] of [[u,bounds[0],1],[u,bounds[1],-1],[v,bounds[2],1],[v,bounds[3],-1]]) {
    if (poly.length<3) return;
    const next=[];
    let a=poly.at(-1), da=(coordinate(a,axis)-edge)*sign;
    for (const b of poly) {
      const db=(coordinate(b,axis)-edge)*sign;
      if ((da<0)!==(db<0)) next.push(a.map((x,k)=>x+(b[k]-x)*da/(da-db)));
      if (db>=0) next.push(b);
      a=b;da=db;
    }
    poly=next;
  }
  for(let j=2;j<poly.length;j++) emit([poly[0],poly[j-1],poly[j]]);
}

function collect(key, geometry, rows, Y, court, wall, paving) {
  const approachPath=key===path, terrace=key===stone, barrier=barriers.has(key);
  if (!approachPath&&!terrace&&!barrier&&!stairs.has(key)) return;
  const vertices=geometry().v;
  for(let i=0;i<rows.length;i+=28) {
    if(!approachPath&&rows[i+21]!==owner) continue;
    const m=rows.subarray(i,i+16);
    for(let j=0;j<vertices.length;j+=24) {
      // The graded footpath uses world-space vertices and an identity instance.
      if(approachPath&&(Math.max(vertices[j],vertices[j+8],vertices[j+16]) < -311 ||
                        Math.min(vertices[j],vertices[j+8],vertices[j+16]) > -307 ||
                        Math.max(vertices[j+2],vertices[j+10],vertices[j+18]) < -186 ||
                        Math.min(vertices[j+2],vertices[j+10],vertices[j+18]) > -183)) continue;
      const tri=[0,8,16].map(k=>Y.M.apply(m,[vertices[j+k],vertices[j+k+1],vertices[j+k+2],1]).slice(0,3));
      const normal=Y.M.cross(Y.M.sub(tri[1],tri[0]),Y.M.sub(tri[2],tri[0])), len=Math.hypot(...normal);
      if(len<1e-9) continue;
      if(barrier) {
        if(Math.abs(normal[1])<.05*len) wall(owner,tri);
        continue;
      }
      const top=normal[1]>.95*len;
      if(approachPath) {
        if(top) clipped(tri,[...lower,3.39,approach],t=>court(owner,t));
      } else if(terrace) {
        if(!top&&Math.abs(normal[1])>=.05*len) continue;
        if(top) {
          // Do not offer the hidden terrace under the three higher treads:
          // a sideways approach to the second or third riser must stop.
          clipped(tri,[upperHalf,lower[1],back,terraceFront+.001],t=>court(owner,t));
          clipped(tri,[-upperHalf,upperHalf,1.11,terraceFront+.001],t=>court(owner,t));
        } else clipped(tri,[-upperHalf,lower[1],back,terraceFront+.001],t=>wall(owner,t));
      } else if(top) {
        // The sill projects behind the closed door. Support stops outside it.
        if(key===root+'threshold') clipped(tri,[-1.5,1.5,back,.18],t=>court(owner,t));
        else court(owner,tri);
      }
    }
  }
}
module.exports={areas,collect,fit};
