// A side number describes the edge of the square where the rail meets its neighbour.
// The same geometry drives movement, the lamp preview, the solver, and hint text.
export const Railway = (() => {
  const N = 0, E = 1, S = 2, W = 3;
  const dx = [0,1,0,-1], dy = [-1,0,1,0];
  const sides = ['上','右','下','左'];
  const types = {
    I: { rotations: '─│', paths: [[W,E]], name: '直線' },
    L: { rotations: '└┌┐┘', paths: [[N,E]], name: 'カーブ' },
    X: { rotations: '╋', paths: [[W,E],[N,S]], name: '十字の線路' },
    D: { rotations: '╱╲', paths: [[N,E],[S,W]], name: '二つのカーブ' },
    T: { rotations: '↑→↓←', paths: [[N]], name: '月のトンネル' },
    O: { rotations: '·', paths: [], name: '空き地' }
  };
  function decode(c) {
    const kind = Object.keys(types).find(k => types[k].rotations.includes(c));
    if (!kind) throw new Error('Unknown piece ' + c);
    const spec = types[kind];
    return {kind, offset: spec.rotations.indexOf(c), period: spec.rotations.length};
  }
  function piece(cell,angle) {
    return types[cell.kind].rotations[angle % cell.period];
  }
  function paths(cell,angle) {
    return types[cell.kind].paths.map(pair => pair.map(d => (d+angle) & 3));
  }
  function describe(cell,angle) {
    const tracks = paths(cell,angle).map(p => p.map(d => sides[d]).join('と')).join('、');
    return types[cell.kind].name + (tracks ? '、' + tracks : '');
  }
  function parse(spec) {
    const w=spec.rows[0].length,h=spec.rows.length, cells=[];
    if(spec.rows.some(r=>r.length!==w)) throw Error('Rows do not align');
    const tunnels=[];
    for (const char of spec.rows.join('')) {
      const i=cells.length, cell=decode(char);
      const linked=(spec.links||[]).find(g => g.includes(i));
      if (cell.kind==='T') tunnels.push(i);
      cells.push({...cell, i, x:i%w, y:Math.floor(i/w), star:spec.stars.includes(i),
        locked:cell.period===1 || (spec.fixed||[]).includes(i), group:linked||[i]});
    }
    if (tunnels.length && tunnels.length!==2) throw Error('Tunnels come in pairs');
    const initial=cells.map(c=>c.offset);
    return {...spec, w,h,cells,tunnels,initial, start:w*spec.from, end:w*spec.to+w-1};
  }
  function advance(board,i,d) {
    const c = board.cells[i], x=c.x+dx[d], y=c.y+dy[d];
    if(x<0||y<0||x>=board.w||y>=board.h) return -1;
    return y*board.w+x;
  }
  function rotate(board,angles,i,step=1) {
    const c=board.cells[i];
    if (!c || c.locked) return angles;
    const a=angles.slice();
    for (const j of c.group) {
      const period=board.cells[j].period;
      a[j]=((a[j]+step)%period+period)%period;
    }
    return a;
  }
  function trace(board,angles) {
    const route=[],visited=new Set(),stars=new Set(),edges=new Set();
    let i=board.start, enter=W, exit=-1, reason='gap', solved=false;
    while(i!==-1) {
      const cell=board.cells[i], key=i*4+enter;
      if(edges.has(key)){reason='loop';break}
      edges.add(key);
      const p=paths(cell,angles[i]).find(pair=>pair.includes(enter));
      if(!p) break;
      visited.add(i);
      if(cell.star)stars.add(i);
      if(cell.kind==='T') {
        const other=board.tunnels.find(t=>t!==i);
        route.push({i,enter,exit:null,jump:other});
        i=other;
        visited.add(i);
        exit=angles[i];
        route.push({i,enter:null,exit});
      } else {
        exit=p[0]===enter?p[1]:p[0];
        route.push({i,enter,exit});
      }
      if(i===board.end&&exit===E){solved=true;reason='arrived';break}
      i=advance(board,i,exit);
      enter=(exit+2)%4;
      if(i===-1)reason='outside';
    }
    return {route,visited,stars,solved,reason,stop:i,enter};
  }
  // Search follows the track, never the full product of independent tile angles.
  // An assignment includes linked partners, even if a partner is not visited yet.
  function solutions(board, max=10000) {
    const found=[], active=new Set(), a=board.cells.map(c=>c.locked?c.offset:null);
    function variants(i,fn) {
      if (a[i]!==null) {fn();return}
      const c=board.cells[i];
      const period=Math.max(...c.group.map(j=>board.cells[j].period));
      for(let delta=0;delta<period;delta++){
        for (const j of c.group) a[j]=(board.cells[j].offset+delta)%board.cells[j].period;
        fn();
      }
      for(const j of c.group)a[j]=null;
    }
    function next(i,d) {
      if(i===board.end&&d===E) {
        const angles=a.map((x,k)=>x??board.initial[k]);
        const t=trace(board,angles);
        if(t.solved)found.push({angles, assigned:a.slice(),route:t.route,stars:t.stars.size});
      } else visit(advance(board,i,d),(d+2)%4);
    }
    function visit(i,enter) {
      const key=i*4+enter;
      if(i===-1||active.has(key)||found.length>=max)return;
      active.add(key);
      const c=board.cells[i];
      variants(i,()=>{
        const p=paths(c,a[i]).find(pair=>pair.includes(enter));
        if(!p)return;
        if(c.kind==='T') {
          const other=board.tunnels.find(t=>t!==i);
          variants(other,()=>next(other,a[other]));
        } else next(i,p.find(d=>d!==enter));
      });
      active.delete(key);
    }
    visit(board.start,W);
    return found;
  }
  function needed(board,angles,solution) {
    let taps=0;
    const done=new Set();
    for(const step of solution.route) {
      const cell=board.cells[step.i];
      if(done.has(cell.group))continue;
      done.add(cell.group);
      const j=cell.group.reduce((l,r)=>board.cells[l].period>=board.cells[r].period?l:r);
      const n=board.cells[j].period;
      taps+=(solution.angles[j]-angles[j]+n)%n;
    }
    return taps;
  }
  function hint(board,angles,choices) {
    const current=trace(board,angles);
    if(current.solved && current.stars.size===3)return null;
    let s, min=Infinity;
    for(const candidate of choices) {
      if(candidate.stars!==3)continue;
      const gap=needed(board,angles,candidate);
      if(gap<min){s=candidate;min=gap}
    }
    if(!s)return null;
    for(const {i} of s.route) {
      const n=board.cells[i].period;
      const steps=(s.angles[i]-angles[i]+n)%n;
      if(steps>0)return {i,steps,remaining:min};
    }
    return null;
  }
  return {N,E,S,W,dx,dy,types,parse,trace,rotate,describe,decode,piece,paths,solutions,needed,hint,advance};
})();
