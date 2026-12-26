const Company=(()=>{
 const stage=document.getElementById('actors');
 const actors=new Map();
 const names={kin:'ピノ',nana:'ナナ',roku:'ロク',shiro:'シロ'};
 const order=Object.keys(names);
 const skin=id=>id==='shiro'?'nine':id;
 const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
 const portrait=()=>innerWidth<=innerHeight;
 let context=null,sceneId=0,onPat=()=>{},lastVoice='',lastMotion='';
 function release() {
   sceneId++;
   actors.forEach(a=>a.destroy());
   actors.clear();stage.replaceChildren();
   stage.hidden=true;
 }
 function clear(){
   release();context=null;lastMotion='';lastVoice='';
 }
 function get(id){return actors.get(id)}
 function spawn(who,x,y,size,facing,opts={}){
   stage.hidden=false;
   const instance=HamEngine.create({
     stage,skin:skin(who),name:names[who],x,y,size,auto:opts.auto??false,speed:1,
     onTouch:()=>{
       Sound.effect('paw');
       const el=document.createElement('div');
       const rect=instance.element.getBoundingClientRect(),p=stage.getBoundingClientRect();
       el.className='touchPuff';el.innerHTML=icon('heart');
       el.style.left=rect.left+rect.width*.58-p.left+'px';
       el.style.top=rect.top+rect.height*.2-p.top+'px';
       stage.append(el);setTimeout(()=>el.remove(),975);
       onPat(who);
     }
   });
   actors.set(who,instance);instance.face(facing);
   instance.element.dataset.actor=who;
   instance.play(opts.pose??(who==='kin'?'look':'sniff'));
   return instance;
 }
 function aSize(scale,limit) {
   const r=stage.getBoundingClientRect();
   return Math.min(scale,limit*innerHeight/r.width*100 || scale);
 }
 function render(rebuild=false) {
   if(!context)return;
   release();stage.hidden=false;
   const {kind,chapter,start,cast,final,dialogue}=context;
   const id=sceneId;
   const touch=portrait();
   if(kind==='puzzle'){
     const friend=order[chapter];
     const solo=!chapter;
     const tall=touch&&innerWidth/innerHeight<=.52;
     const size=touch?(solo?aSize(80,.227):aSize(tall?38:45,tall?.148:.16)):aSize(solo?38:33,innerHeight<=540?.227:.205);
     const home=solo?50:touch&&!tall?23:31,y=touch?86:84;
     const m=spawn('kin',start&&!rebuild?(solo?24:18):home,y,size,1,{auto:true,pose:'sniff'});
     if(!solo)spawn(friend,touch&&!tall?74:71,y,size*.96,-1,{auto:true,pose:'alert'});
     if(start&&!rebuild&&!reduced()){
       m.walkTo(home,y).then(ok=>{if(ok&&id===sceneId)m.play('ear')});
     }else m.play('look');
   }else if(kind==='reached'){
     spawn('kin',touch?33:31,83,aSize(touch?35:38,.225),1,{pose:'win',auto:true});
     const pal=chapter===3?'shiro':order[chapter+1];
     const friend=spawn(pal,73,83,aSize(touch?33:34,.20),-1,{pose:'alert',auto:true});
     if(!rebuild&&!reduced())friend.walkTo(70,83);
   }else if(kind==='talk'){
     const party=cast;
     const count=party.length;
     const size=aSize(count>=4?22:count===3?26:touch?33:26,.22);
     const y=touch?82:86;
     const positions=count===1?[50]:count===2?[31,69]:count===3?[19,50,81]:[15,39,63,86];
     party.forEach((who,n)=>{
       const x=positions[n];
       const character=spawn(who,x,y,who==='kin'?size:size*.93,n===0?1:-1,{pose:who==='kin'?'listen':'sniff'});
       if(who===lastVoice && rebuild)character.play(lastMotion);
     });
   }else if(kind==='seats'){
     const y=touch?91:88, size=aSize(22,.224);
     const positions=[16,39.5,62.5,85];
     if(!final)stage.insertAdjacentHTML('beforeend',`<button data-do="sit" id="seatLight" aria-label="窓ぎわに座る">${icon('sparkle')}</button>`);
     ['nana','kin','shiro','roku'].forEach((who,n)=>{
       if(who==='kin'&&!final)return;
       const a=spawn(who,positions[n],y,size*(who==='kin'?1:.93),n<2?1:-1,{pose:who==='kin'?'up':'alert',auto:final&&!dialogue});
       if(dialogue&&lastVoice===who&&rebuild)a.play(lastMotion);
       if(who==='kin'&&final&&!rebuild&&!dialogue){
         a.play('up').then(ok=>{if(ok&&id===sceneId)a.play('win')});
       }
     });
   }
   if(lastVoice&&(kind==='talk'||dialogue))showSpeaker(lastVoice);
 }
 function showSpeaker(who){
   for(const [id,a] of actors){
     a.element.classList.toggle('speaks',id===who);
     if(id!==who&&actors.has(who))a.face(a.position.x<actors.get(who).position.x?1:-1);
   }
 }
 function scene(c){
   lastVoice='';lastMotion='';context=c;render();
 }
 function cue(who,motion){
   lastVoice=who;lastMotion=motion;
   showSpeaker(who);
   const a=get(who);
   if(a&&a.keys.includes(motion))a.play(motion);
 }
 function react(motion,friend){
   const k=get('kin');if(k)k.play(motion);
   if(friend)for(const [id,a] of actors)if(id!=='kin')a.play(friend);
 }
 function refresh(){if(context)render(true)}
 let orient=portrait(),cw=window.innerWidth,ch=window.innerHeight;
 let pending;
 addEventListener('resize',()=>{
   clearTimeout(pending);
   pending=setTimeout(()=>{
     if(orient!==portrait()||(cw/ch<=.52)!==(innerWidth/innerHeight<=.52)||Math.abs(cw-innerWidth)>35||Math.abs(ch-innerHeight)>75){
       orient=portrait();cw=innerWidth;ch=innerHeight;refresh();
     }
   },80);
 });
 return {scene,clear,refresh,react,cue,get,names,skin,order,actors,onPat:fn=>onPat=fn};
})();
