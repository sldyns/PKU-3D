'use strict';

// Looking east, the two end flights interrupt the stone planting beds. The
// seven glazed bays give a common scale for the two oblique west-elevation photos.
const step = 'zh38-west-long-stair', slab = 'zh38-west-entry-platform';
const bed = 'zh38-west-planter', shrubs = 'zh38-west-planter-foliage';
const column = 'zh38-west-entry-column';
const inner = 4.9, outer = 12.6, half = 29.55 / 2;
const intervals = [[-outer,-inner],[inner,outer]];
const bedIntervals = [[0,inner],[outer,half]];
const fittedKeys = new Set([step,bed,shrubs,column]);

function appendMesh(out, source, centre, scale) {
  for (let j = 0; j < source.length; j += 8) {
    const n = scale.map((s,k) => source[j+3+k] / s);
    const length = Math.hypot(...n) || 1;
    out.push(...centre.map((c,k) => c + scale[k]*source[j+k]), ...n.map(v => v/length), source[j+6],source[j+7]);
  }
}

// A low branching outline reads at the height of the stone rim. Carry the
// little folded leaf tips in the same static draw as the shaded inner crown.
function shrubCrown(Y, random) {
  const g=Y.Geo.sphere(8,5,.18);
  for (let i=0; i<40; i++) {
    const angle=(i+random()*.4)*2.39996, y=.12+.83*random();
    const ring=Math.sqrt(1-y*y), dx=Math.cos(angle), dz=Math.sin(angle);
    const a=[dx*ring*.92,y*.95,dz*ring*.92];
    const reach=.18+.16*random(), half=.06+.05*random();
    const tip=[a[0]+dx*reach,a[1]+.2*random(),a[2]+dz*reach];
    const mid=[(a[0]+tip[0])/2,(a[1]+tip[1])/2+.035,(a[2]+tip[2])/2];
    const left=[mid[0]-dz*half,mid[1]-.04,mid[2]+dx*half];
    const right=[mid[0]+dz*half,mid[1]-.04,mid[2]-dx*half];
    g.tri(a,left,tip);g.tri(a,tip,right);
  }
  return g.v;
}

function fit(key, sourceMesh, rows, Y) {
  if (!fittedKeys.has(key)) return null;
  const source = sourceMesh(), out = [];
  if (key === column) {
    // The square piers sit at the glass bay divisions. Retain their axes.
    appendMesh(out,source.v,[0,0,0],[.48/.27,1,.54/.35]);
    return {...source,v:Float32Array.from(out)};
  }
  if (key === step) {
    for (const [a,b] of intervals) {
      appendMesh(out,source.v,[(a+b)/(4*half),0,0],[(b-a)/(2*half),1,1]);
    }
    return {...source,v:Float32Array.from(out)};
  }
  if (rows.length !== 56 || rows[21] !== 187 || rows[49] !== 187) throw Error('Review Zhihua planting bed registration');
  const x = (rows[12]+rows[40])/2, z = (rows[14]+rows[42])/2;
  const foliage = key === shrubs, depth = 1.97;
  for (let i=0;i<rows.length;i+=28) {
    const m=rows.subarray(i,i+16), w=Math.hypot(m[0],m[2]), d=Math.hypot(m[8],m[10]);
    const side=Math.sign((m[12]-x)*m[0]+(m[14]-z)*m[2]);
    m[12]=x+1.18*m[8]/d; m[14]=z+1.18*m[10]/d;
    // Rotate the second half in plan to share one mesh without mirroring normals.
    for (const k of [0,2]) {m[k]*=side/w; m[k+8]*=side/d;}
    m[5]=1; m[13]=0;
    if (foliage) rows.set(Y.M.color('#566746'),i+16);
  }
  const random=Y.M.rng(187);
  for (const [a,b] of bedIntervals) {
    if (!foliage) {
      appendMesh(out,source.v,[(a+b)/2,.4375,0],[b-a,.945,depth]);
      continue;
    }
    // Separate low crowns leave the pale stone rim visible from the stairs.
    const count=Math.ceil((b-a)/.7), spacing=(b-a)/count;
    for (let i=0;i<count;i++) {
      for (const side of [-1,1]) {
        const x=a+(i+.48+.16*(random()-.5))*spacing;
        const z=side*(.28+.07*random()), r=.20+.15*random();
        appendMesh(out,shrubCrown(Y,random),[x,.99,z],[spacing*.63,r,.38+.13*random()]);
      }
    }
  }
  return {...source,v:Float32Array.from(out)};
}

function collect(key, geometry, rows, Y, court, wall, paving) {
  const floor=key===step||key===slab;
  const glazing=key==='zh38-window-glass';
  if (!floor && key!==column && key!==bed && key!=='zhihua187-door-metal' && !glazing) return;
  const v=geometry().v;
  for(let i=0;i<rows.length;i+=28) {
    if(rows[i+21]!==187)continue;
    const m=rows.subarray(i,i+16);
    // Seven ground-level glazed bays share a batch with upper-floor windows.
    if(glazing && (Math.abs(m[5]-3.02)>.001 || Math.abs(Math.hypot(m[0],m[2])-3.42)>.001 ||
                   m[8]>=-.99*Math.hypot(m[8],m[10])))continue;
    for(let j=0;j<v.length;j+=24) {
      const tri=[0,8,16].map(k=>Y.M.apply(m,[v[j+k],v[j+k+1],v[j+k+2],1]).slice(0,3));
      const n=Y.M.cross(Y.M.sub(tri[1],tri[0]),Y.M.sub(tri[2],tri[0]));
      if(floor && n[1]>.99*Math.hypot(...n))paving(tri);
      else if(!floor)wall(187,tri);
    }
  }
}
module.exports={fit,collect};
