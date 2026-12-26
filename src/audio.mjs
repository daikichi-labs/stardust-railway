// Music and locomotive recordings are local. Short interaction effects are tactile
// clicks, airy pops and resonant metal strikes, played only after a user gesture.
const Sound=(()=>{
 let ctx,base,ready=false,enabled=true,spinning=false;
 const tracks={};
 function setup(){
   if(ready)return;
   ready=true;
   for(const [key,gain] of [['night',.40],['toot',.26],['rail',.44]]){
     const m=new Audio(file('music/'+key+'.mp3'));m.preload='auto';
     m.volume=gain;m.loop=key==='night';m.playsInline=true;tracks[key]=m;
   }
   try{
     ctx=new (window.AudioContext||window.webkitAudioContext)();
     base=ctx.createGain();base.gain.value=.33;base.connect(ctx.destination);
   }catch{ctx=null}
 }
 function play(track,again=false){
   if(!enabled||!ready||document.hidden)return;
   const m=tracks[track];
   if(again){try{m.currentTime=0}catch{}}
   if(m.paused)m.play().catch(()=>{});
 }
 function arm(){
   if(!enabled||document.hidden)return;
   setup();if(ctx?.state==='suspended')ctx.resume().catch(()=>{});
   play('night');
 }
 function stop(){
   for(const t of Object.values(tracks)) t.pause();
   if(ctx?.state==='running')ctx.suspend().catch(()=>{});
 }
 function set(on,activate=true){
   enabled=on;
   if(!on)stop();else if(activate)arm();
 }
 function ping(freq,len,vol=1,delay=0,wave='sine',end=0,attack=.004){
   if(!ctx||!enabled||document.hidden)return;
   const osc=ctx.createOscillator(),v=ctx.createGain();
   const t=ctx.currentTime+delay;
   osc.type=wave;osc.frequency.setValueAtTime(freq,t);
   if(end>0)osc.frequency.exponentialRampToValueAtTime(end,t+len*.85);
   v.gain.setValueAtTime(0,t);v.gain.linearRampToValueAtTime(vol,t+attack);
   v.gain.exponentialRampToValueAtTime(.0001,t+len);
   osc.connect(v);v.connect(base);osc.start(t);osc.stop(t+len+.03);
 }
 function effect(name,index=0){
    if(!enabled||!ready)return;
    switch(name){
      case 'turn':
        ping(320,.08,.48,0,'triangle',118);ping(905,.05,.32,.045,'triangle',415);
        ping(156,.14,.35,.06,'sine',102);break;
      case 'ticket':ping(374,.068,.48,0,'triangle',247);ping(684,.10,.28,.055,'triangle',500);break;
      case 'light':ping(1140,.56,.18,.05);ping(2287,.22,.04,.05);break;
      case 'ding':ping(1420,.93,.21);ping(2777,.31,.04);ping(1984,.74,.09,.085);break;
      case 'paw':ping(980,.16,.16,0,'sine',1770);ping(1550,.11,.09,.07,'sine',1300);break;
      case 'star':{
        const bell=1310+index*170; ping(bell,.68,.24);ping(bell*2.06,.24,.04);break;
      }
      case 'rolling':spinning=true;play('rail',true);break;
      case 'train':
        spinning=true;play('toot',true);play('rail',true);break;
      case 'arrive':
        spinning=false;tracks.rail?.pause();tracks.toot?.pause();
        ping(966,1.2,.28);ping(1912,.5,.08);ping(2902,.24,.03);ping(966,1.17,.19,.34);break;
      case 'off':spinning=false;tracks.rail?.pause();tracks.toot?.pause();break;
    }
 }
 document.addEventListener('visibilitychange',()=>{
   if(!ready)return;
   if(document.hidden)stop();
   else {arm();if(spinning)play('rail')}
 });
 window.addEventListener('pagehide',stop);
 window.addEventListener('pageshow',()=>{if(ready)arm()});
 return {arm,set,effect,get enabled(){return enabled}};
})();
