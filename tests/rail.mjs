import assert from 'node:assert/strict';
import {Railway as R} from '../src/rail.mjs';
import {Stops} from '../src/levels.mjs';
let seed=4097;
const rnd=n=>Math.floor((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32*n);
let games=0,steps=0,count=0;
const names=new Set();
for(const [idx,raw] of Stops.entries()){
  const b=R.parse(raw);
  assert(!names.has(b.name));names.add(b.name);
  assert.equal(new Set(b.stars).size,3);
  for (const i of b.stars) assert(['L','I'].includes(b.cells[i].kind));
  assert(!R.trace(b,b.initial).solved);
  for(const c of b.cells){
    assert.equal(c.i,c.x+c.y*b.w);
    assert(c.group.every(i=>b.cells[i].period===c.period));
    assert.deepEqual(R.rotate(b,b.initial,c.i,c.period),b.initial);
    assert.deepEqual(R.rotate(b,R.rotate(b,b.initial,c.i),c.i,-1),b.initial);
  }
  const s=R.solutions(b);count+=s.length;
  assert(s.some(sol=>sol.stars===3));
  if(idx>=2)assert(s.some(sol=>sol.stars<3));
  const direct=Math.min(...s.map(sol=>R.needed(b,b.initial,sol)));
  const full=Math.min(...s.filter(sol=>sol.stars===3).map(sol=>R.needed(b,b.initial,sol)));
  for(const sol of s){
    const t=R.trace(b,sol.angles);
    assert(t.solved);assert.equal(t.stars.size,sol.stars);
    assert.equal(t.route[0].enter,3);
    assert.equal(t.route.at(-1).exit,1);
    assert.equal(t.route.at(-1).i,b.end);
    for(const [j,step] of t.route.entries()){
      const next=t.route[j+1];
      if(!next)break;
      if(step.jump!==undefined){assert.equal(next.i,step.jump);assert.equal(next.enter,null)}
      else{
        assert.equal(next.i,R.advance(b,step.i,step.exit));
        assert.equal(next.enter,(step.exit+2)%4);
      }
    }
  }
  for(let k=0;k<500;k++){
    let a=b.initial;
    for(let z=0;z<(k?40:0);z++)a=R.rotate(b,a,rnd(a.length),rnd(3)+1);
    let left=100;
    while(true){
      const h=R.hint(b,a,s);
      if(!h)break;
      assert(h.remaining<left);left=h.remaining;
      assert(h.steps>0 && h.steps<=3);
      const t=R.trace(b,a);
      assert(!t.solved||t.stars.size<3);
      a=R.rotate(b,a,h.i);steps++;
    }
    const done=R.trace(b,a);
    assert(done.solved);assert.equal(done.stars.size,3);
    games++;
  }
  console.log(String(idx+1).padStart(2,'0'),b.name,'解',s.length,'最短',direct,'星3',full);
}
console.log('全'+Stops.length+'駅、'+count+'経路、'+games+'盤面のヒントで星３、'+steps+'手を検査');
