'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');
const root = process.env.PKU_APP_ROOT || path.resolve(__dirname,'..');
const read = name => fs.readFileSync(path.join(root,name),'utf8');
const packet = 'assets/runtime-v46/scene/relief-walkways.json';

test('three historical public approaches support feet up to their real entrance boundaries',
  {skip: !fs.existsSync(path.join(root,packet))}, () => {
    const ctx = vm.createContext({YY:{},performance,Float32Array,atob});
    for (const name of ['data','math','geometry','models','footprints','network','architecture-adapter',
      'architecture-v30','building010-v46','building016-v46','building027-v46','landscape-v42','campus-terrain','walk-network'])
      vm.runInContext(read('src/'+name+'.js'),ctx,{filename:name});
    const app = read('src/app-v29.js');
    vm.runInContext(app.slice(0,app.indexOf('/* Time-based orbit transitions')),ctx);
    const Y = ctx.YY, T = Y.CampusTerrain;
    T.configure(JSON.parse(read('data/campus-relief.json')));
    T.registerDecks(JSON.parse(read(packet)));
    const network = {nodes:[{},{}],edges:[{a:0,b:1,w:2,points:[[0,0],[1,0]]}]};
    const w = Y.WalkNetwork.createWalker(Y.CAMPUS,{network,trees:[],fenceRuns:[]});
    // Walk every 5 cm in both directions, checking tread and landing heights
    // separately from the stop at a closed leaf or the end of the front court.
    function walk(owner,point,from,to,heights,behind) {
      const at = point(from), stops = [at], base = T.objectHeight(owner,...at);
      assert(w.enterNearby(at));
      assert(Math.hypot(w.position[0]-at[0],w.position[1]-at[1]) < .005);
      const count = Math.round(Math.abs(to-from)/.05);
      for (let i=1;i<=count;i++) {
        const d = from+(to-from)*i/count, p = point(d);
        assert(w.tryStep(p),'blocked '+[owner,d]);
        stops.push(p);
        const expected = heights(d);
        if (expected != null) assert(Math.abs(w.supportHeight()-base-expected)<.001,
          'tread '+[owner,d,expected,w.supportHeight()-base]);
      }
      for (let i=stops.length-2;i>=0;i--) assert(w.tryStep(stops[i]),'descent '+owner);
      assert(!w.allowed(point(behind)) || !w.canStand(point(behind)),'closed threshold '+owner);
    }
    const court = Y.Building010.world, daya = Y.Building016.world, arc = Y.Building027.entryArc;
    for (const lateral of [-.30,0,.30]) {
      walk(24, v => court(19.4+lateral,v),63.01,36.76,v => {
        if (v>61.05) return null;
        if (v>=60.45) return .15;
        if (v>39.55) return .04;
        return v>39.10 ? .18 : v>38.65 ? .32 : .46;
      },36.35);
    }
    assert(!w.canStand(court(20.43,60.65)) || !w.allowed(court(20.43,60.65)),'fixed gate panel');
    assert.equal(T.courtFloor(24,...court(15,33)),null,'enclosed rooms');
    for (const lateral of [-1,0,1]) {
      walk(55, v => daya(Y.Building016.entrance.u+lateral,v),-3.01,.69,v => {
        if (v< -2.195) return null;
        return Math.min(5,1+Math.floor((v+2.195)/.38))*.15;
      },1.18);
    }
    assert(!w.canStand(daya(29.888+1.91,-1.05)),'iron railing');
    for (let i=0;i<arc.length-1;i++) {
      const a=arc[i], b=arc[i+1], length=Math.hypot(b[0]-a[0],b[1]-a[1]);
      const point=d=>[(a[0]+b[0])/2-d*(b[1]-a[1])/length,(a[1]+b[1])/2+d*(b[0]-a[0])/length];
      walk(100,point,4.607,.307,d => d>2.6 ? null : Math.min(6,1+Math.floor((2.6-d)/.34))*.14,-.35);
      assert(w.surface(...point(.58)) < T.objectHeight(100,...point(.58))+1,'canopy cap excluded');
    }
  });
