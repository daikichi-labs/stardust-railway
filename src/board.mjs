const RouteBoard=(()=>{
 const R=Railway;
 const mapEl=document.querySelector('#board');
 const offset=.93;
 const CHART_PAD=offset*2;
 let b, pieces, vehicle, station, grid, startToken, hinting, flight, recording=false;
 const pos=(x,y)=>`left:${100*x/(b.w+CHART_PAD)}%;top:${100*y/b.h}%;`;
 const unit=()=>`width:${100/(b.w+CHART_PAD)}%;height:${100/b.h}%`;
 const center=(id)=>[b.cells[id].x+offset+.5,b.cells[id].y+.5];
 const at=(d,k=.5)=>d==null?[0,0]:[R.dx[d]*k,R.dy[d]*k];
 // Parametrise the same circular centerline for the painted rails and the locomotive.
 function geometry(a,d,t){
   const [x,y]=at(a),[u,v]=at(d);
   if(a==null||d==null||Math.abs(a-d)===2)return [x+(u-x)*t,y+(v-y)*t];
   const angle=t*Math.PI/2;
   return [x*(1-Math.sin(angle))+u*(1-Math.cos(angle)),y*(1-Math.sin(angle))+v*(1-Math.cos(angle))];
 }
 function strip(pair){
   const a=pair[0],d=pair[1]??null;
   const bend=d!=null&&Math.abs(d-a)!==2;
   const samples=Array.from({length:17},(_,i)=>geometry(a,d,i/16));
   function point(t,r=0) {
     const [x,y]=geometry(a,d,t);
     const [a1,a2]=geometry(a,d,t-.001),[b1,b2]=geometry(a,d,t+.001);
     const len=Math.hypot(b1-a1,b2-a2);
     return [(50+100*x+r*(b2-a2)/len).toFixed(2),(50+100*y-r*(b1-a1)/len).toFixed(2)].join(' ');
   }
   function line(r){
     return samples.map((_,i)=>(i?'L':'M')+point(i/16,r)).join('');
   }
   const count=d===null?3:bend?5:6;
   let ties='';
   for(let i=0;i<count;i++){
     const t=(i+.5)/count;
     ties+='M'+point(t,19)+'L'+point(t,-19);
   }
   const rails=line(10)+line(-10);
   return `<g class="ribbon"><path class="trackBed" d="${line(0)}"/>
    <path class="sleeperEdge" d="${ties}"/><path class="sleepers" d="${ties}"/>
    <path class="railEdge" d="${rails}"/><path class="rail" d="${rails}"/>
    <path class="railShine" d="${rails}"/><path class="lightTrail" d="${line(0)}"/></g>`;
 }
 const tracks={};
 function painted(kind){
   if(tracks[kind])return tracks[kind];
   let add='';
   if(kind==='T')add=`<circle class="portalRing" cx="50" cy="51" r="27" fill="#1e1b46" stroke="#a391dd" stroke-width="5"/>
    <circle cx="50" cy="51" r="20" fill="none" stroke="#d3bbff" stroke-width="1.4" stroke-dasharray="4 4"/>
    <path d="M58 40a12 12 0 1 0 3 18 11.8 11.8 0 0 1-3-18Z" fill="#ffe595"/>
    <path d="m56 44 2 4.5 4 1.5-4 1-2 5-1.5-5-4.5-1 4.5-1.5Z" fill="#fff8c2"/>`;
   const traces=R.types[kind].paths.map(strip).join('');
   tracks[kind]=`<svg class="tileArt" viewBox="0 0 100 100" aria-hidden="true">${traces}${add}</svg>`;
   return tracks[kind];
 }
 function decoration(cell) {
   const i=(cell.x+2*cell.y+b.from*3+b.to+1)%3;
   const tree=(x,y,s)=>`<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M0-19 11-4 7-5 15 8 8 7 18 22-18 22-9 7-15 9-7-5-11-4Z" fill="#39756d" stroke="#81a494" stroke-width="1.4"/>
    <path d="M0-15V22H15L7 6 13 8 5-6 9-4Z" fill="#264c52"/>
    <path d="M-2 22v5h4v-5" fill="#cba25f"/></g>`;
   if(i===0)return `<svg viewBox="0 0 100 100" class="park" aria-hidden="true">
   <path d="M9 69Q29 62 47 74T92 69M16 79Q28 75 42 82T85 81" stroke="#558487" stroke-width="1.8" fill="none"/>
   <path d="M15 62 39 20 66 62Z" fill="#234955" stroke="#589084" stroke-width="2"/>
   <path d="m27 42 12-22 13 22-8-4-5 6-6-5Z" fill="#719c94"/>${tree(66,46,1.05)}${tree(82,52,.62)}</svg>`;
   if(i===1)return `<svg viewBox="0 0 100 100" class="park" aria-hidden="true"><path d="M10 53q10-7 20 0t20 0 20 0 20 0M22 62q10-7 20 0t20 0 20 0M32 71q10-7 20 0t20 0" stroke="#60959a" stroke-width="3" fill="none"/><path d="M60 16a18 18 0 1 0 14 25Q52 41 60 16Z" fill="#a19964"/></svg>`;
   return `<svg viewBox="0 0 100 100" class="park" aria-hidden="true"><ellipse cx="52" cy="73" rx="36" ry="5" fill="#08232c"/>${tree(28,53,.76)}${tree(67,48,.96)}${tree(46,39,1.44)}
   <path d="m19 29 3-6 2 6 6 2-6 2-2 6-3-6-6-2Z" fill="#d2ba7b"/></svg>`;
 }
 function item(c){
   const fixed=c.locked && c.kind!=='X';
   return `<button type="button" data-piece="${c.i}" class="tile kind-${c.kind}${fixed?' fixed':''}${c.group.length>1?' linked':''}" ${c.locked?'aria-disabled="true"':''} style="--angle:${c.offset*90}deg">
      ${painted(c.kind)}
      ${c.star?'<span class="seed">'+Pict.star()+'</span>':''}
      ${fixed?'<span class="pin tl"></span><span class="pin br"></span>':''}
      ${c.group.length>1?'<span class="linkMark">'+icon('chain')+'</span>':''}
    </button>`;
 }
 function init(board) {
   cancel();
   b=board;
   mapEl.classList.toggle('highGoal',b.to===0);
   mapEl.style.setProperty('--cols',b.w);
   mapEl.style.setProperty('--rows',b.h);
   mapEl.style.setProperty('--units',b.w+CHART_PAD);
   mapEl.style.aspectRatio=`${b.w+CHART_PAD} / ${b.h}`;
   mapEl.innerHTML=`<div id="squares" style="left:${offset/(b.w+CHART_PAD)*100}%;width:${b.w/(b.w+CHART_PAD)*100}%">
      ${b.cells.map(c=>c.kind==='O'?`<div aria-hidden="true" class="field">${decoration(c)}</div>`:item(c)).join('')}
    </div>
    <div id="entry" class="borderline" aria-hidden="true" style="${pos(offset-1,b.from)}${unit()}">${painted('I')}</div>
    <div id="exit" class="borderline" aria-hidden="true" style="${pos(offset+b.w,b.to)}${unit()}">${painted('I')}</div>
    <div id="station" aria-hidden="true" style="${pos(offset+b.w+.475,b.to+.5)}${unit()}"><span class="building token"></span><i class="signal"></i></div>
    <div id="locomotive" aria-hidden="true" style="${pos(offset-.46,b.from+.5)}${unit()}"><span class="engine token"></span><em></em></div>`;
   grid=mapEl.querySelector('#squares');
   pieces=[...grid.children];
   station=mapEl.querySelector('#station');
   vehicle=mapEl.querySelector('#locomotive');
   startToken=mapEl.querySelector('#entry .ribbon');
   startToken.classList.add('hot');
   hinting=null;
   move(offset-.46,b.from+.5);
 }
 function move(x,y,tilt=0,flip=1,scale=1){
   vehicle.style.left=x/(b.w+CHART_PAD)*100+'%';
   vehicle.style.top=y/b.h*100+'%';
   vehicle.style.transform=`translate(-50%,-50%) scale(${scale}) rotate(${tilt}deg) scaleX(${flip})`;
 }
 function paint(angles,route,reset=false){
   const lit=new Set();
   for(const step of route.route){
     const cell=b.cells[step.i],dir=step.enter??step.exit;
     const n=R.paths(cell,angles[cell.i]).findIndex(pair=>pair.includes(dir));
     lit.add(step.i+':'+n);
   }
   for(const c of b.cells){
     if(c.kind==='O')continue;
     const el=pieces[c.i],k=angles[c.i];
     const turns=Number(el.dataset.turns??c.offset);
     let newAngle=turns;
     if((turns%c.period+c.period)%c.period!==k){
       let delta=(k-(turns%c.period)+c.period)%c.period;
       if(delta===3)delta=-1;
       newAngle=turns+delta;
     }
     if(reset)newAngle=k;
     el.dataset.turns=newAngle;
     el.style.setProperty('--angle',newAngle*90+'deg');
     const active=route.visited.has(c.i);
     el.classList.toggle('active',active);
     el.classList.remove('picked');
     const stripes=el.querySelectorAll('.ribbon');
     stripes.forEach((line,n)=>{
       const base=Number(line.dataset.lane??n);
       if(c.kind==='X')line.dataset.lane=base;
       const lane=c.kind==='D'&&(newAngle&2)?1-base:base;
       line.classList.toggle('hot',lit.has(c.i+':'+lane));
     });
     if(c.kind==='X'&&stripes[0].classList.contains('hot')&&!stripes[1].classList.contains('hot')){
       stripes[0].parentElement.appendChild(stripes[0]);
     }
     const label=`上から${c.y+1}、左から${c.x+1}。${R.describe(c,k)}${c.star?'、星あり':''}${c.locked?'、固定':''}${c.group.length>1?'、ふたご':''}${active?'、接続中':''}`;
     if(el.getAttribute('aria-label')!==label)el.setAttribute('aria-label',label);
   }
   station.classList.toggle('ready',route.solved);
   mapEl.querySelector('#exit .ribbon').classList.toggle('hot',route.solved);
   mapEl.classList.toggle('complete',route.solved);
   clearHint();
 }
 function flash(i) {
   const el=pieces[i];if(!el)return;
   el.classList.remove('rattle');void el.offsetWidth;el.classList.add('rattle');
 }
 function clearHint(){
   hinting?.classList.remove('suggest');
   hinting?.querySelector('.turnMark')?.remove();hinting=null;
 }
 function highlight(i,n=1){
   clearHint();
   hinting=pieces[i];
   if(!hinting)return;
   hinting.classList.add('suggest');
   hinting.insertAdjacentHTML('beforeend',`<span class="turnMark" aria-hidden="true">${icon('reset')}${n>1?'<b>'+n+'</b>':''}</span>`);
 }
 function starPop(i){
   const c=pieces[i];c.classList.add('picked');
   const [x,y]=center(i);
   const div=document.createElement('div');div.className='starBoom';div.style.cssText=pos(x,y)+unit();
   div.innerHTML=Array.from({length:8},(_,j)=>`<i style="--j:${j}">${icon('sparkle')}</i>`).join('');
   mapEl.appendChild(div);
   setTimeout(()=>div.remove(),840);
 }
 function trip(t,onStar,onArrive,reduced){
   cancel();clearHint();recording=true;
   const tripBoard=b;
   const parts=[],seen=new Set();
   let length=0,stars=0,traversed=0,flip=1,lastTime,elapsed=0,done=false,smokeTime=-100;
   function add(span,fn,step){
      parts.push({from:length,to:length+span,fn,step});
      length+=span;
   }
   add(.46,t=>[offset-.46+.46*t,b.from+.5]);
   for(const step of t.route){
     const [x,y]=center(step.i);
     const tunnel=step.enter==null||step.exit==null;
     const bend=!tunnel&&Math.abs(step.exit-step.enter)!==2;
     add(tunnel?.5:bend?Math.PI/4:1,q=>{
       const [dx,dy]=geometry(step.enter,step.exit,q);
       return [x+dx,y+dy,step.enter==null?Math.min(1,q*1.6):step.exit==null?Math.min(1,(1-q)*1.6):1];
     },step);
     if(step.jump!=null)add(.52,()=>[x,y,0]);
   }
   add(.48,t=>[offset+b.w+.48*t,b.to+.5,1-t*.95]);
   const duration=reduced?500:Math.max(2050,Math.min(6850,length*353+640));
   function collect(part){
     if(!part.step)return;
     const i=part.step.i;
     if(b.cells[i].star&&!seen.has(i)){
       seen.add(i);stars++;
       starPop(i);onStar(stars,i);
     }
   }
   function finish(){
     if(done||!recording||tripBoard!==b)return;
     done=true;recording=false;cancelAnimationFrame(flight?.id);
     flight=null;parts.forEach(collect);
     vehicle.style.visibility='hidden';
     mapEl.classList.remove('running');
     station.classList.add('there');
     onArrive();
   }
   function tick(now){
     if(!recording||tripBoard!==b)return;
     if(lastTime&&!document.hidden)elapsed+=Math.min(75,now-lastTime);
     lastTime=now;
     const q=Math.min(1,elapsed/duration);
     if(q>=1)return finish();
     const distance=HamEngine.approach(q)*length;
     while(traversed<parts.length&&distance>=parts[traversed].to){
       collect(parts[traversed]);traversed++;
     }
     const part=parts[traversed];
     if(!part)return finish();
     const k=(distance-part.from)/(part.to-part.from);
     if(k>.44)collect(part);
     if(!reduced){
       const [x,y,scale=1]=part.fn(k);
       const [x0,y0]=part.fn(k-.01);
       if(Math.abs(x-x0)>.0015)flip=Math.sign(x-x0);
       const tilt=flip*(y-y0)*880;
       move(x,y,tilt+1.8*Math.sin(distance*9),flip,scale);
       if(scale>.7&&elapsed-smokeTime>120){
         smokeTime=elapsed;
         const puff=document.createElement('div');puff.className='smoke';puff.style.cssText=pos(x+flip*.24,y-.54);
         mapEl.append(puff);setTimeout(()=>puff.remove(),790);
       }
     }
     flight.id=requestAnimationFrame(tick);
   }
   mapEl.classList.add('running');
   flight={id:requestAnimationFrame(tick),finish};
 }
 function cancel(){
   recording=false;
   if(flight)cancelAnimationFrame(flight.id);
   flight=null;
   clearHint();mapEl.classList.remove('running');
 }
 function navigate(i,code){
   const d={ArrowUp:0,ArrowRight:1,ArrowDown:2,ArrowLeft:3}[code];
   if(d===undefined||!b)return;
   for(let j=R.advance(b,i,d);j!==-1;j=R.advance(b,j,d)){
     if(b.cells[j].kind!=='O'){pieces[j].focus();return}
   }
 }
 return {init,paint,flash,highlight,clearHint,trip,cancel,navigate,finish:()=>flight?.finish(),geometry,painted};
})();
