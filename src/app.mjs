const el=id=>document.getElementById(id);
const shortMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
const pad=n=>String(n).padStart(2,'0');
const bands=[
 {land:'forest',name:'すずかけの森',stamp:'葉',voice:'kin'},
 {land:'mill',name:'風車の丘',stamp:'風',voice:'nana'},
 {land:'lake',name:'しずく灯台',stamp:'月',voice:'roku'},
 {land:'dawn',name:'明け星天文台',stamp:'空',voice:'shiro'}
];
const stopData=Stops.map(Railway.parse);
const answers=stopData.map(b=>Railway.solutions(b));
// Keep the original storage key so returning players retain tickets and stars.
const KEY='kinkuma.stardust.1';
const readSave=()=>{
  let raw={};
  try{raw=JSON.parse(localStorage.getItem(KEY))||{}}catch{}
  const best=Stops.map((_,i)=>{
    const k=raw?.best?.[i];return Number.isInteger(k)&&k>=0&&k<=3?k:-1;
  });
  const unlocked=best.indexOf(-1)===-1?Stops.length-1:best.indexOf(-1);
  const index=Number.isInteger(raw.index)&&raw.index>=0&&raw.index<=unlocked?raw.index:unlocked;
  const save={version:1,best,index,ending:!!raw.ending&&best.every(a=>a>=0),intro:!!raw.intro,progress:{},
    sound:raw.sound!==false,started:!!raw.started||best[0]>=0};
  save.pending='';
  save.afterword=save.ending&&raw.afterword===true;
  if(raw.pending==='first'&&best[0]>=0&&!save.intro)save.pending='first';
  const ch=['woods','hill','light','peak'].indexOf(raw.pending);
  if(ch!==-1&&best[ch*4+3]>=0)save.pending=raw.pending;
  for(let n=0;n<=unlocked;n++){
    const board=stopData[n],state=raw.progress?.[n];
    if(!Array.isArray(state?.turns)||state.turns.length>3000)continue;
    if(state.turns.every(i=>Number.isInteger(i)&&board.cells[i]&&!board.cells[i].locked)){
      save.progress[n]={turns:state.turns.slice()};
    }
  }
  return save;
};
let state=readSave();
let storageError=false;
function persist(){
  try{localStorage.setItem(KEY,JSON.stringify(state))}
  catch{
    if(!storageError){storageError=true;notify('このブラウザでは記録を残せません。\nこの画面を開いている間は遊べます。',4300)}
  }
}
const unlocked=()=>state.best.indexOf(-1)===-1?Stops.length-1:state.best.indexOf(-1);
const totalStars=()=>state.best.reduce((a,s)=>a+Math.max(0,s),0);
const complete=()=>state.best.every(s=>s>=0);
let board,stationIndex,choice,turns,angles,pathway,view='',land='',chapter=0;
let entryTimer,tipTimer,toastTimer,animScreen,epoch=0,storedGuide=null,lastFocus=null;
let bookChapter=0;
let cueScene='',cueIndex=0,cueAfter=null;
const assets=new Map();
const stages={opening:['passage'],ending:['passage'],afterword:['cinema','actors'],play:['play','actors','chatter'],ride:['play','actors','chatter'],title:['title'],
 arrive:['arrive','actors'],story:['cinema','actors'],seats:['cinema','actors'],end:['end','actors']};
function notify(text,ms=2200){
  clearTimeout(toastTimer);el('toast').textContent=text;el('toast').classList.add('show');
  toastTimer=setTimeout(()=>el('toast').classList.remove('show'),ms);
}
function warm(image){
  if(!assets.has(image)){
    const img=new Image();img.src=file('art/'+image+'.webp');
    assets.set(image,img);
  }
  return assets.get(image);
}
function screen(next,art){
  epoch++;clearTimeout(entryTimer);clearTimeout(tipTimer);clearTimeout(toastTimer);
  el('toast').classList.remove('show');
  if(view==='opening'||view==='ending')Passage.stop();
  view=next;land=art;
  if(next!=='ride')RouteBoard.cancel();
  const game=el('game');game.dataset.screen=next;game.dataset.quiet='no';
  if(next!=='title')el('scene').style.backgroundImage='url("'+warm(art).src+'")';
  else el('scene').style.backgroundImage='';
  for(const id of new Set(Object.values(stages).flat()))el(id).hidden=!stages[next].includes(id);
  el('leftTools').hidden=!['play','arrive','end'].includes(next);
  el('quickHelp').hidden=next!=='play';
  el('fullscreen').hidden=!document.fullscreenEnabled&&typeof el('game').webkitRequestFullscreen!=='function';
  el('board').inert=next==='ride';
  el('bezel').hidden=next==='ride'&&innerHeight<460;
  Sky.set(next,art);
  if(!shortMotion() && !['ride'].includes(next)){
    animScreen?.cancel();
    animScreen=el('curtain').animate([{opacity:.57},{opacity:0}],{duration:335,easing:'ease-out'});
  }
}
function setSound(active,arm=false){
  state.sound=!!active;
  Sound.set(active,arm);
  const label=active?'音をオフにする':'音をオンにする';
  el('sound').setAttribute('aria-pressed',String(active));el('sound').setAttribute('aria-label',label);el('sound').title=label;
  el('sound').innerHTML=icon(active?'sound':'silent');
}
function title(){
  Sound.effect('off');Company.clear();
  screen('title','cover');
  const label=state.ending&&!state.afterword&&!state.progress[state.index]?.turns.length?'旅を振り返る':state.started?'つづきから':'旅をはじめる';
  el('start').innerHTML=Pict.fare(label);
  el('start').setAttribute('aria-label',label);
  warm('forest');warm('tokens');
  if(!state.started||state.afterword){warm(state.afterword?'daybreak':'crossing');warm('coach')}
  if(state.index>=4)warm(bands[Math.floor(state.index/4)].land);
  refreshFullscreen();
}
function refreshFullscreen(){
 const active=!!(document.fullscreenElement||document.webkitFullscreenElement);
 el('fullscreen').innerHTML=icon(active?'contract':'expand');
 el('fullscreen').title=active?'全画面を終了':'全画面';
 el('fullscreen').setAttribute('aria-label',el('fullscreen').title);
}
async function full(){
  try{
    if(document.fullscreenElement||document.webkitFullscreenElement)await (document.exitFullscreen||document.webkitExitFullscreen).call(document);
    else {
      const root=document.documentElement;
      await (root.requestFullscreen||root.webkitRequestFullscreen).call(root);
    }
  }catch{notify('この画面では全画面に切り替えられません。')}
}
function starGroup(count){
  return [0,1,2].map(i=>Pict.star(i<count)).join('');
}
function stars(count){
  el('stars').innerHTML=starGroup(count);
  el('stars').setAttribute('aria-label',`通る星は３つのうち${count}つ`);
}
function say(message,speaker='kin',again=0){
  clearTimeout(tipTimer);
  el('speaker').textContent=Company.names[speaker];
  el('say').textContent=message;
  const x=Company.actors.size===1?50:speaker==='kin'?24:76;
  el('chatter').style.setProperty('--speaker',x+'%');
  if(again)tipTimer=setTimeout(()=>{if(view==='play')normalTip()},again);
}
function normalTip(){
  if(view!=='play')return;
  if(pathway.solved){
    const missing=3-pathway.stars.size;
    say(missing===0?'星が３つ、つながった！\n「出発」で駅まで走ろう。':`駅までつながったよ！\nあと${missing}つの星にも寄っていく？`);
  }else{
    const use=!turns.length?board.tip:
      (stationIndex===0?'線路を横にそろえよう。\n金色の線が駅までつながるよ。':board.tip);
    say(use);
  }
}
function setGo(mode){
  const go=el('depart');
  const riding=mode==='ride',armed=mode==='ready';
  go.innerHTML=icon(riding?'fast':'train')+'<span>'+(riding?'早送り':'出発')+'</span>';
  go.className='go'+(riding?' motion':armed?' armed':'');
  go.setAttribute('aria-disabled',String(mode==='idle'));
  go.title=mode==='idle'?'右の駅まで線路をつなごう':riding?'すぐに到着':'駅まで走る';
}
function draw(change=false,reset=false){
  const last=pathway;
  pathway=Railway.trace(board,angles);
  RouteBoard.paint(angles,pathway,reset);
  stars(pathway.stars.size);
  el('undo').disabled=turns.length===0;
  el('reset').disabled=turns.length===0;
  el('hint').disabled=pathway.solved&&pathway.stars.size===3;
  setGo(pathway.solved?'ready':'idle');
  normalTip();
  storedGuide=null;
  if(stationIndex===0&&!turns.length)RouteBoard.highlight(4,1);
  if(change){
    if(pathway.solved&&(!last?.solved||pathway.stars.size>last.stars.size)){
      Sound.effect('ding');Company.react('win','alert');
    }else if(pathway.stars.size>(last?.stars.size??0)){
      Sound.effect('light');Company.react('ear','look-back');
    }
    el('announce').textContent=`${turns.length}手目。星${pathway.stars.size}つ。${pathway.solved?'駅まで接続。出発できます。':'まだつながっていません。'}`;
  }
}
function enter(n,redo=false){
  if(n>unlocked()||!Number.isInteger(n)||n<0)return;
  stationIndex=n;state.index=n;state.started=true;state.pending='';state.afterword=false;chapter=Math.floor(n/4);
  board=stopData[n];choice=answers[n];
  turns=redo?[]:state.progress[n]?.turns.slice()??[];
  state.progress[n]={turns};angles=board.initial.slice();
  for(const i of turns)angles=Railway.rotate(board,angles,i);
  screen('play',bands[chapter].land);
  el('game').classList.toggle('hasPal',chapter>0);
  Company.scene({kind:'puzzle',chapter,start:!turns.length});
  el('cab').style.setProperty('--nr',board.h);
  el('cab').style.setProperty('--nc',board.w);
  el('stationName').textContent=board.name;
  el('stationNum').innerHTML='<small>No.</small>'+pad(n+1);
  RouteBoard.init(board);pathway=null;draw(false,true);
  persist();
  if(n%4===3)warm(chapter===3?'sunrise':bands[chapter+1].land);
  el('announce').textContent=`第${n+1}駅、${board.name}。${board.tip}`;
}
function rotateAt(i){
  if(view!=='play')return;
  const c=board.cells[i];
  if(!c)return;
  if(c.locked){
    RouteBoard.flash(i);Sound.effect('ticket');
    say(c.kind==='X'?'この十字では曲がれないよ。\n汽車はそのまま直進するよ。':'ここは金具で留めてあるよ。\nとなりの線路を回してみて。','kin',2900);return;
  }
  const follow=storedGuide?.i===i&&storedGuide.steps>1;
  turns.push(i);
  angles=Railway.rotate(board,angles,i);
  Sound.effect('turn');
  draw(true);
  if(follow || (stationIndex===0 && !pathway.solved))guideMove(follow,true);
  persist();
}
function undo(){
  if(view!=='play'||!turns.length)return;
  angles=Railway.rotate(board,angles,turns.pop(),-1);draw(true);persist();
}
function reset(){
  if(view!=='play'||!turns.length)return;
  turns.length=0;angles=board.initial.slice();draw(false,true);persist();
  say('最初の並びに戻したよ。','kin',1450);
}
function guideMove(fromButton=true,following=false){
  if(view!=='play')return;
  const help=Railway.hint(board,angles,choice);if(!help)return;
  storedGuide=help;
  RouteBoard.highlight(help.i,help.steps);
  if(!fromButton)return;
  const c=board.cells[help.i];
  say(`光る線路を${help.steps}回まわそう。\n${c.group.length>1?'ふたごの相手も一緒に動くよ。':'星３つを通る道があるよ。'}`);
  if(!following)Company.react('read','sniff');
  el('announce').textContent=`上から${c.y+1}、左から${c.x+1}の線路を${help.steps}回。`;
}
function depart(){
  if(view==='ride'){RouteBoard.finish();return}
  if(view!=='play')return;
  if(!pathway.solved){
    say('まだ線路が切れてるよ。\n迷ったら「ヒント」を押してね。','kin',3200);
    Company.react('look');Sound.effect('ticket');return;
  }
  screen('ride',land);
  for(const k of ['hint','undo','reset'])el(k).disabled=true;
  setGo('ride');
  stars(0);
  Sound.effect('train');Company.react('up','alert');
  say('しゅっぱつ、しんこう！');
  RouteBoard.trip(pathway,count=>{
    stars(count);Sound.effect('star',count);
    if(count===3)Company.react('happy','look-back');
  },arrive,shortMotion());
}
function arrive(){
  if(view!=='ride')return;
  const lastEarned=pathway.stars.size;
  const firstArrival=state.best[stationIndex]===-1;
  if(stationIndex===0&&!state.intro)state.pending='first';
  if((firstArrival||stationIndex===15&&!state.ending)&&stationIndex%4===3)state.pending=chapters[chapter];
  state.best[stationIndex]=Math.max(state.best[stationIndex],lastEarned);
  delete state.progress[stationIndex];state.index=Math.min(stationIndex+1,15);persist();
  Sound.effect('arrive');screen('arrive',land);
  const stop=stationIndex%4===3;
  if(stop)Company.scene({kind:'reached',chapter});
  else{
    Company.scene({kind:'puzzle',chapter,start:false});
    Company.react(lastEarned===3?'win':'seed','alert');
  }
  const msg=stationIndex===0&&!state.intro?'お迎えのきっぷを数えよう。':stop?['ナナが待っているよ。','ロクが風車を数えてるよ。','シロを迎えにいこう。','お客さまは、もうひとり。'][chapter]:
     lastEarned===3?'星をぜんぶ拾ったよ。':lastEarned===0?'近道、みつけたね。':'星の光が車窓を流れたよ。';
  el('arrivalPanel').innerHTML=`<div class="smallCap">STATION ${pad(stationIndex+1)}　/　16</div>
    <h2>${board.name}<small>に到着</small></h2>
    <div class="scoreStars" aria-label="今回の星は${lastEarned}つ">${starGroup(lastEarned)}</div>
    <p>${msg}</p>
    <button class="fare" data-do="next">${Pict.fare(stationIndex===0&&!state.intro?'きっぷを見る':stop?'ホームへ':'次の駅へ')}</button>
    <div class="arrivalLinks"><button class="again" data-do="again">${icon('reset')}もう一度</button>
    ${stop?`<button class="again" data-do="photoScene" data-num="${chapter}">${icon('camera')}記念写真</button>`:''}</div>`;
  el('announce').textContent=`${board.name}に到着。星${lastEarned}つ。${msg}`;
}
function nextStation(){
 if(view!=='arrive')return;
 if(stationIndex===0&&!state.intro){begin();return}
 if(stationIndex%4!==3)enter(stationIndex+1);
 else encounter(chapter,false);
}
Company.onPat(who=>{
 if(view!=='play')return;
 const phrases={
   kin:['あっ、そこ、くすぐったい。','……もう一回だけ。','ほっぺは切符入れじゃないよ。'],
   nana:['ちょっと待って。\n耳に糸くず、ついてるよ。','こっち、少し詰めようか？'],
   roku:['この揺れ、毎分……あれ？','いま撫でたの、３回目？'],
   shiro:['……あったかい。','きみの手にも、星のにおい。']
 };
 const choices=phrases[who];
 say(choices[Math.floor(Math.random()*choices.length)],who,2600);
});
function activate(action,target){
 if(action!=='sound'){Sound.arm();if(!['piece','go','advance'].includes(action))Sound.effect('ticket')}
 switch(action){
  case 'start':begin();break;
  case 'sound':setSound(!Sound.enabled,true);persist();if(state.sound)Sound.effect('light');break;
  case 'home':title();break;
  case 'fullscreen':full();break;
  case 'piece':rotateAt(Number(target.dataset.piece));break;
  case 'undo':undo();break;
  case 'reset':reset();break;
  case 'hint':guideMove();break;
  case 'go':depart();break;
  case 'next':nextStation();break;
  case 'again':enter(stationIndex,true);break;
  case 'book':openBook();break;
  case 'guide':openGuide();break;
  case 'close':closeModal();break;
  default:moreAction(action,target);
 }
}
document.addEventListener('click',e=>{
 const btn=e.target.closest('button');
 if(!btn||btn.disabled||btn.closest('[hidden]'))return;
 const action=btn.hasAttribute('data-piece')?'piece':btn.dataset.do;
 if(action)activate(action,btn);
});
document.addEventListener('fullscreenchange',refreshFullscreen);
document.addEventListener('webkitfullscreenchange',refreshFullscreen);
document.addEventListener('keydown',e=>{
 if(e.altKey||e.metaKey||e.ctrlKey||el('modal').open)return;
 const key=e.key;
 if(view==='play'&&key.startsWith('Arrow')&&e.target.hasAttribute('data-piece')){
   e.preventDefault();RouteBoard.navigate(Number(e.target.dataset.piece),key);return;
 }
 if(e.repeat)return;
 if(key==='Escape'){
   if(['play','arrive','end'].includes(view))title();
   else if(view==='opening'||view==='ending')Passage.next(true);
   else if(view==='afterword')endView();
   else if(view==='ride')RouteBoard.finish();
   return;
 }
 if((key===' '||key==='Enter')&&!e.target.closest('button')){
   e.preventDefault();
   const action={title:'start',opening:'filmNext',ending:'filmNext',afterword:'advance',story:'advance',seats:'sit',play:'go',ride:'go',arrive:'next'}[view];
   if(action)activate(action);return;
 }
 if(view==='play'||view==='ride'&&key.toLowerCase()==='g'){
   const action=({z:'undo',h:'hint',r:'reset',g:'go'})[key.toLowerCase()];
   if(action){e.preventDefault();activate(action)}
 }
});
Pict.setup();setSound(state.sound);title();
function opening(review=false){
  const c=bookChapter,from=view;
  Company.clear();screen('opening','crossing');
  Passage.start(false,review,()=>{
    if(!review)return enter(0);
    if(from==='play')enter(stationIndex);
    else if(from==='end')endView();
    else title();
    openBook(c);
  });
}
function begin(){
  if(!state.started)return opening();
  if(state.afterword)return playEnding();
  if(state.pending==='first')return talk('first',()=>{state.pending='';state.intro=true;enter(1)});
  const c=chapters.indexOf(state.pending);
  if(c!==-1)return encounter(c,false);
  if(complete()&&!state.ending&&!state.progress[state.index]?.turns.length)return encounter(3,false);
  if(state.ending&&!state.progress[state.index]?.turns.length)return openBook();
  enter(state.index);
}

const chapters=['woods','hill','light','peak'];
const stageActors={first:['kin'],woods:['kin','nana'],hill:['kin','roku'],light:['kin','shiro'],peak:['kin','nana','roku','shiro']};
function talk(scene,after){
  cueScene=scene;cueIndex=0;cueAfter=after;
  const idx=Math.max(0,chapters.indexOf(scene));
  if(scene==='peak')warm('sunrise');
  screen('story',bands[idx].land);
  Company.scene({kind:'talk',cast:stageActors[scene]});
  el('line').hidden=false;el('skip').hidden=false;el('sit').hidden=true;
  line();
}
function line(){
  const cue=cueScene==='ending'&&cueIndex===-1?Lines.morning[0]:Lines[cueScene][cueIndex];
  if(!cue){const after=cueAfter;cueAfter=null;after?.();return}
  if(cue.id==='ending-5')Sound.effect('light');
  el('who').textContent=Company.names[cue.speaker];
  el('words').textContent=cue.text;
  el('nextMark').innerHTML=icon('right');
  el('line').setAttribute('aria-label',Company.names[cue.speaker]+'。'+cue.text+'。次へ');
  el('announce').textContent=Company.names[cue.speaker]+'。'+cue.text;
  if(!shortMotion())el('words').animate([{opacity:.25,translate:'0 2px'},{opacity:1,translate:'0 0'}],{duration:168});
  Company.cue(cue.speaker,cue.motion);
  const ticket=el('storyTicket');
  ticket.hidden=true;
  if(cue.id==='first-1'||cue.id==='first-2'){
    ticket.hidden=false;
    ticket.innerHTML=[0,1,2,3].map(i=>`<span class="stub ${i===3?'spare':''}" style="--degrees:${(i-1.5)*5}deg;--delay:${i*.08}s">${icon(i===3?'star':'paw')}</span>`).join('');
  }else if(cue.id==='woods-4'||cue.id==='peak-2'){
    ticket.hidden=false;ticket.innerHTML=`<span class="stub spare">${icon('star')}</span>`;
  }else if(cue.id==='peak-3'){
    ticket.hidden=false;ticket.innerHTML='<span class="stub spare mine">ピノ</span>';
    Sound.effect('light');
  }
}
function advance(skip=false){
  if(view!=='story'&&view!=='afterword')return;
  cueIndex=skip?Lines[cueScene].length:cueIndex+1;line();
}
function encounter(idx,replay){
  talk(chapters[idx],()=>{
    if(idx===3)return seats();
    if(replay){title();openBook(idx)}
    else enter((idx+1)*4);
  });
}
function seats(){
  warm('daybreak');warm('coach');
  screen('seats','sunrise');
  Company.scene({kind:'seats',final:false});
  for(const id of ['line','storyTicket','skip'])el(id).hidden=true;
  el('sit').hidden=false;
  el('sit').innerHTML=Pict.fare('窓ぎわに座る','right','paw');
  
  el('announce').textContent='窓ぎわの席がひとつ空いています。';
}
function sit(){
  if(view!=='seats')return;
  state.ending=true;state.pending='';state.afterword=true;persist();
  playEnding();
}
function playEnding(){
  warm('daybreak');warm('coach');
  screen('afterword','sunrise');
  Company.scene({kind:'seats',final:true,dialogue:true});
  el('line').hidden=false;el('skip').hidden=false;el('sit').hidden=true;
  cueScene='ending';cueIndex=-1;
  cueAfter=()=>{
    Company.clear();screen('ending','daybreak');
    Passage.start(true,false,endView);
  };
  Sound.effect('ding');
  line();
  el('line').focus({preventScroll:true});
}
function endView(){
  if(state.afterword){state.afterword=false;persist()}
  screen('end','sunrise');
  Company.scene({kind:'seats',final:true});
  Sound.effect('ding');
  el('end').innerHTML=`<div id="endCaption"><strong>ピノと星くず鉄道</strong>${totalStars()===48?'星を48個、ぜんぶ集めたよ。':'４匹そろって、朝を迎えたよ。'}</div>
    <div id="endNav">
      <button data-do="quiet">${icon('sparkle')}景色を見る</button>
      <button data-do="photo" class="pick">${icon('camera')}記念写真</button>
    </div>`;
  const fin=epoch;
  entryTimer=setTimeout(()=>{
    if(epoch!==fin)return;
    const bar=el('endCaption');
    bar.innerHTML=`<strong>${totalStars()===48?'星くず鉄道　満天の星':'星くず鉄道　全線開通'}</strong>${totalStars()===48?'写真帳に特別な１枚が増えたよ。':'きっぷ帳に、旅の写真をしまったよ。'}`;
    if(!shortMotion())bar.animate([{opacity:0},{opacity:1}],{duration:530});
  },5300);
}
function quiet(){
 if(view!=='end')return;
 const active=el('game').dataset.quiet==='yes';
 el('game').dataset.quiet=active?'no':'yes';
 if(!active)notify('画面をタップすると表示が戻ります。',1900);
}
document.addEventListener('click',e=>{
 if(view==='end'&&el('game').dataset.quiet==='yes'&&!el('modal').open){
   e.preventDefault();e.stopPropagation();quiet();
 }
},true);
document.addEventListener('keydown',e=>{
 if(view==='end'&&el('game').dataset.quiet==='yes'){e.stopImmediatePropagation();e.preventDefault();quiet()}
},true);
function putModal(key,html){
 releasePrint();
 const d=el('modal');
 el('modalInner').innerHTML=html;
 d.dataset.page=key;d.setAttribute('aria-labelledby','modalTitle');
 if(!d.open){
    lastFocus=document.activeElement;
    d.showModal();
    if(!shortMotion())d.animate([{opacity:0,translate:'0 8px'},{opacity:1,translate:'0 0'}],{duration:185});
 }
 el('modalInner').scrollTop=0;
 d.querySelector('.close').focus({preventScroll:true});
}
function closeModal(){
 const d=el('modal');if(!d.open)return;
 d.close();releasePrint();
 el('modalInner').replaceChildren();
 if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true});
}
el('modal').addEventListener('cancel',e=>{e.preventDefault();closeModal()});
el('modal').addEventListener('click',e=>{
 if(e.target!==el('modal'))return;
 const r=el('modal').getBoundingClientRect();
 if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeModal();
});
function heading(title,sub='STARDUST RAILWAY'){
 return `<div class="dialogTitle"><div class="smallCap">${sub}</div><h2 id="modalTitle">${title}</h2></div>`;
}
function openBook(selected){
  bookChapter=selected??(view==='play'||view==='arrive'?chapter:Math.floor(state.index/4));
  const c=bookChapter,segment=bands[c],start=c*4;
  const total=totalStars(),open=unlocked();
  const buttons=Stops.slice(start,start+4).map((s,j)=>{
    const i=j+start, locked=i>open, n=state.best[i],saved=state.progress[i]?.turns?.length;
    const badge=locked?icon('lock'):n<0?`<span class="stopHint">${saved?'途中から':'出発'}</span>`:starGroup(n);
    const current=i===state.index&&n===-1;
    return `<button data-do="station" data-id="${i}" class="bookRow ${current?'current':''}" ${locked?'disabled':''} aria-label="第${i+1}駅 ${s.name} ${locked?'未開通':n<0?'出発可能':n+'つ星'}">
      <span class="stopNo">${pad(i+1)}</span><span>${s.name}</span><span class="medals">${badge}</span>${!locked?icon('right'):''}
    </button>`;
  }).join('');
  const reached=state.best[start+3]>=0;
  const first=c===0&&state.best[0]>=0;
  putModal('book',`${heading('きっぷ帳','RAILWAY PASS')}
    <p class="summary">${icon('train')} ${state.best.filter(s=>s>=0).length} / 16 駅　<span>${Pict.star()} ${total} / 48</span></p>
    <div class="districts">${bands.map((band,i)=>`<button class="district" aria-label="第${i+1}区間 ${band.name}" data-do="district" data-num="${i}" aria-pressed="${i===c}"><span>${['森','丘','湖','空'][i]}</span>${state.best[i*4+3]>=0?icon('check'):''}</button>`).join('')}</div>
    <div class="bookMap" style="background-image:linear-gradient(90deg,#082034b3,transparent),url('${file('art/'+segment.land+'.webp')}')">
      <span>第${c+1}区間</span><strong>${segment.name}</strong>
    </div>
    <div class="itinerary">${buttons}</div>
    <div class="bookNav">
      ${c===0?`<button data-do="opening">${icon('film')}オープニング</button>`:''}
      ${first?`<button data-do="prologue">${icon('book')}余ったきっぷ</button>`:''}
      ${reached?`<button data-do="review" data-num="${c}">${icon('book')}${['ナナの話','ロクの話','シロの話','終点の話'][c]}</button>`:''}
      ${state.ending&&c===3?`<button data-do="ending">${icon('film')}エンディング</button>`:''}
      ${complete()&&c===3?`<button data-do="sun">${icon('camera')}客車へ</button>`:''}
      ${!first&&!reached&&!complete()?'<p>駅に着くと、次の駅が開きます。</p>':''}
    </div>
    <button class="otherLink" data-do="album">${icon('camera')}旅の写真帳${icon('right')}</button>`);
}
function openGuide(advanced=false){
 const basic=`<div class="guideLead">
    <div class="example" aria-hidden="true"><i class="token"></i><div class="sample lineSample">${RouteBoard.painted('I')}${Pict.star()}</div><i class="token building"></i></div>
    <h3>３匹を迎えに、全16駅の旅へ。</h3>
   </div>
   <div class="ruleList">
    <div><b>1</b><p>線路をタップすると、右に90度回ります。汽車からつながった線路は金色になります。</p></div>
    <div><b>2</b><p>駅の信号が緑に変わったら「出発」。星は集めなくても次の駅へ進めます。</p></div>
    <div><b>3</b><p>星はおまけ。集めなくても全16駅を走れば、みんなで朝日を見られます。「ヒント」で星３つを目指せます。</p></div>
   </div>
   <p class="note">きっぷ帳から遊んだ駅に戻れます。記録はこのブラウザに自動で保存されます。</p>`;
 const special=`<div class="ruleList extra">
    <div><b>${icon('lock')}</b><p><strong>留め具のある線路</strong>角に金色の留め具がある線路は動きません。</p></div>
    <div><b class="sample">${RouteBoard.painted('X')}</b><p><strong>十字の線路</strong>向きは固定で、汽車は直進します。縦と横で２度通れます。</p></div>
    <div><b class="sample">${RouteBoard.painted('D')}</b><p><strong>２本のカーブ</strong>回すと両方の向きが変わります。次の線路とつながる方を通ります。</p></div>
    <div><b class="sample">${RouteBoard.painted('T')}</b><p><strong>月のトンネル</strong>片方に入ると、もう片方から出ます。入口と出口は別々に回せます。</p></div>
    <div><b>${icon('chain')}</b><p><strong>ふたごの線路</strong>鎖の印がついた２つの線路は、片方を回すともう片方も同じ向きに回ります。</p></div>
   </div>
   <p class="note">パソコンでは Tab で線路を選び、矢印キーで移動、Enter で回せます。Z で一手戻す、H でヒント、G で出発です。</p>`;
 putModal('guide',`${heading(advanced?'線路の種類':'遊び方','TRAVEL GUIDE')}
  ${advanced?special:basic}
  <div class="guideFoot"><button data-do="${advanced?'guide':'special'}" class="textBtn">${icon(advanced?'left':'book')}${advanced?'基本の遊び方':'線路の種類'}</button>
  <button data-do="close" class="primaryBtn">わかった${icon('check')}</button></div>
  <button class="otherLink" data-do="credits">${icon('info')}このゲームについて</button>`);
}
function credits(){
 putModal('credits',`${heading('このゲームについて','CREDITS')}
   <div class="creditsText"><h3>ピノと星くず鉄道</h3>
    <p>星くず鉄道の一夜を描いた、全16駅の独立したお話です。</p>
    <h4>キャラクターと動き</h4><p>daikichi-labs　HAM ENGINE 1.2<br>ピノ・ナナ・ロク・シロ</p>
    <h4>物語・会話の制作支援</h4><p>Game Design Library / Game Director<br>Story Design 1.0・Script Director 1.0</p>
    <h4>絵と音</h4><p>駅の風景・表紙・汽車　OpenAI Image<br>曲「窓ぎわのワルツ」・汽笛・走行音　Sound</p>
    <h4>文字</h4><p>しっぽり明朝・解星 特ミン<br>各書体をゲーム用に抜粋して収録</p>
    <details><summary>フォントの使用許諾</summary><pre></pre></details></div>
    <button class="textBtn" data-do="guide">${icon('left')}遊び方</button>`);
 el('modalInner').querySelector('pre').textContent=licenses.join('\n\n');
}
function moreAction(action,target){
  const n=Number(target?.dataset.num);
  switch(action){
    case 'filmNext':Passage.next();break;
    case 'filmSkip':Passage.next(true);break;
    case 'filmPause':Passage.pause();break;
    case 'opening':closeModal();opening(true);break;
    case 'ending':closeModal();playEnding();break;
    case 'skip':if(view==='afterword')endView();else advance(true);break;
    case 'advance':advance();break;
    case 'sit':sit();break;
    case 'quiet':quiet();break;
    case 'district':openBook(n);break;
    case 'station':closeModal();if(!state.started&&Number(target.dataset.id)===0)opening();else enter(Number(target.dataset.id));break;
    case 'special':openGuide(true);break;
    case 'credits':credits();break;
    case 'prologue':closeModal();talk('first',()=>{title();openBook(0)});break;
    case 'review':closeModal();encounter(n,true);break;
    case 'sun':closeModal();seats();break;
    case 'photo':bookChapter=3;openPhoto(4);break;
    case 'album':openAlbum();break;
    case 'photoScene':if(view==='arrive')bookChapter=chapter;openPhoto(n);break;
    case 'download':savePhoto();break;
    case 'albumBack':openBook(bookChapter);break;
  }
}
