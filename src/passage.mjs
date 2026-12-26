// The two views of Hoshimi Bridge use the same rail height. The camera is
// anchored to the deck, even as the viewport changes orientation mid-shot.
const Passage=(()=>{
  const byId=id=>document.getElementById(id);
  const theater=byId('passage'),film=byId('film'),ctx=film.getContext('2d');
  const pref=matchMedia('(prefers-reduced-motion: reduce)');
  const clamp=v=>Math.max(0,Math.min(v,1));
  let current=null,raf=0,clock=0,tm=null,step=0,hold=false,paused=false;
  let locomotive,coach,w,h,unit,base,scale=1;
  const friends=[
    {name:'roku',crop:[77,29,110,103],window:418},
    {name:'nine',crop:[112,24,276,283],window:1049},
    {name:'nana',crop:[68,27,128,109],window:1362}
  ];
  function passengers(){
    // The hero is still at the controls. His three friends ride together.
    for(const {image,crop,window:x} of friends){
      if(!image?.naturalWidth)continue;
      const width=192,height=width*crop[3]/crop[2];
      ctx.save();ctx.beginPath();ctx.rect(x-106,-590,212,177);ctx.clip();
      ctx.drawImage(image,...crop,x-width/2,-555,width,height);
      ctx.restore();
    }
  }
  const spans=[4100,4800,4600];
  function fit(){
    if(!current)return;
    w=film.clientWidth;h=film.clientHeight;
    if(!w||!h)return;
    scale=Math.min(devicePixelRatio||1,2,2600/Math.max(w,h));
    film.width=Math.round(w*scale);film.height=Math.round(h*scale);
    unit=Math.min(.278*w,.30*h);base=.675*h;
    ctx.setTransform(scale,0,0,scale,0,0);
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high';
    paint();
  }
  function light(x,y,r,color,strength=1){
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'rgba('+color+','+strength+')');
    g.addColorStop(.23,'rgba('+color+','+strength*.48+')');
    g.addColorStop(1,'rgba('+color+',0)');
    ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
  }
  function glint(x,y,r){
    ctx.save();ctx.translate(x,y);ctx.fillStyle='#fffad9';
    ctx.beginPath();ctx.moveTo(0,-r*1.5);
    for(let i=0;i<4;i++){
      ctx.quadraticCurveTo(r*.09,-r*.09,r,0);ctx.rotate(Math.PI/2);
    }
    ctx.fill();ctx.restore();
  }
  function shaft(x,y,r,theta){
    ctx.save();ctx.translate(x,y);ctx.rotate(theta);
    ctx.fillStyle='#72291c';ctx.strokeStyle='#eda757';ctx.lineWidth=3;
    ctx.beginPath();ctx.arc(0,0,r,0,2*Math.PI);ctx.fill();ctx.stroke();
    for(let i=0;i<10;i++){
      ctx.rotate(Math.PI/5);ctx.fillStyle='#ad3626';ctx.fillRect(-7,1,14,r-3);
      ctx.fillStyle='#f79140';ctx.fillRect(-5,1,3,r-5);
    }
    ctx.fillStyle='#ecb04c';ctx.beginPath();ctx.arc(0,0,14,0,2*Math.PI);ctx.fill();ctx.restore();
  }
  function runningGear(xs,y,r,distance){
    const theta=distance/r;
    for(const x of xs)shaft(x,y,r,theta);
    const a=r*.43*Math.cos(theta),b=r*.43*Math.sin(theta);
    ctx.lineCap='round';
    for(const [width,ink] of [[17,'#652d17'],[12,'#e49132'],[4,'#ffda75']]){
      ctx.beginPath();ctx.lineWidth=width;ctx.strokeStyle=ink;
      ctx.moveTo(xs[0]+a,y+b);ctx.lineTo(xs.at(-1)+a,y+b);ctx.stroke();
    }
    for(const x of xs){
      ctx.fillStyle='#ffd479';ctx.strokeStyle='#7b3518';ctx.lineWidth=3;
      ctx.beginPath();ctx.arc(x+a,y+b,11,0,2*Math.PI);ctx.fill();ctx.stroke();
    }
  }
  function train(x,t,returning){
    if(!locomotive?.naturalWidth||!coach?.naturalWidth)return;
    const u=unit/887,travel=x/u;
    ctx.save();ctx.translate(returning?w-x:x,base);ctx.scale(returning?-u:u,u);
    if(!returning){
      const beam=ctx.createLinearGradient(743,-300,1860,-300);
      beam.addColorStop(0,'#ffce609c');beam.addColorStop(1,'#ffd97300');
      ctx.fillStyle=beam;ctx.beginPath();ctx.moveTo(750,-344);ctx.lineTo(1860,-549);
      ctx.lineTo(1860,0);ctx.lineTo(750,-258);ctx.fill();
      light(1000,-15,340,'255,181,37',.38);
    }
    // Local units are original source pixels. Couplers line up with the buffer.
    for(let j=0;j<3;j++){
      const ratio=.602,dx=67-(j+1)*1054;
      if(x+(dx+1070)*u<0||x+dx*u>w)continue;
      ctx.save();ctx.translate(dx,0);ctx.scale(ratio,ratio);
      ctx.drawImage(coach,0,-866,1774,887);
      if(returning&&j===0)passengers();
      runningGear([391,611],-101,69,travel/ratio);
      runningGear([1167,1384],-101,69,travel/ratio);
      if(!returning)for(let k=0;k<4;k++)light(424+308*k,-505,205,'255,209,96',.26);
      ctx.restore();
    }
    ctx.drawImage(locomotive,0,0,887,887,0,-783,887,887);
    runningGear([229,407,549],-79,57,travel);
    light(742,-291,210,'255,196,66',returning?.27:.66+.06*Math.cos(t*6));
    if(!pref.matches)for(let i=0;i<12;i++){
      const age=(t*.46+i/12)%1;
      const sx=642-707*age+age*26*Math.sin(age*12);
      const sy=-503-475*age;
      light(sx,sy,48+age*201,returning?'255,247,219':'207,224,240',.54*(1-age));
    }
    ctx.restore();
  }
  function falling(t){
    const f=clamp((t-8.1)/1.48);
    if(f===0||t>12.8)return;
    const x=w*(.95-.12*f),y=h*(-.06+.73*f);
    ctx.save();
    if(f<1&&!pref.matches){
      const tx=x+w*.042,ty=y-h*.255;
      const g=ctx.createLinearGradient(x,y,tx,ty);g.addColorStop(0,'#fff9d2');g.addColorStop(.25,'#ffca72b3');g.addColorStop(1,'#ffde9800');
      ctx.strokeStyle=g;ctx.lineWidth=2.7;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(tx,ty);ctx.stroke();
    }
    const burst=clamp((t-9.58)/1.38);
    light(x,y,.29*unit,'255,182,45',.85);glint(x,y,.079*unit);
    if(burst>0&&burst<1&&!pref.matches){
      ctx.globalAlpha=1-burst;
      for(let n=1;n<18;n++){
        const r=unit*burst*(.23+(n%5)*.08);
        glint(x+r*Math.cos(n*1.4),y-r*Math.abs(Math.sin(n*1.4))+.25*r*burst,.026*unit);
      }
    }
    ctx.restore();
  }
  function paint(){
    if(!current||!w||!h)return;
    ctx.clearRect(0,0,w,h);
    const fin=current.fin;
    const time=pref.matches?(fin?[3.3,4.2][step]:[4.2,7.1,10.3][step]):clock/1000;
    if(!fin){
      const u=clamp(time/10.15);
      const progress=u<.72?u/.86:1-(1-u)**2/(2*.28*.86);
      train((.115+.655*progress)*w-.62*unit,time,false);
      falling(time);
    }else{
      const dest=w+unit*3.58;
      const x=unit*.03+Math.min(1,time/11.4)*dest;
      train(x,time,true);
    }
  }
  function controls(){
    const v=byId('filmPause');
    v.hidden=pref.matches||hold;
    v.innerHTML=icon(paused?'resume':'pause');
    v.setAttribute('aria-label',paused?'自動再生する':'一時停止');
    v.title=v.getAttribute('aria-label');
    theater.dataset.paused=String(paused);
  }
  function show(n){
    const fin=current.fin;
    step=n;
    theater.dataset.shot=n;
    const text=byId('filmWords'),head=byId('filmHead'),small=byId('filmSmall');
    const progress=byId('filmProgress');
    const endButton=byId('filmNext');
    if(fin){
      head.textContent=n===0?'星見橋の朝':'ピノと星くず鉄道';
      small.textContent=n===0?'帰りの汽車':'おしまい';
      text.textContent=n===0?'':totalStars()===48?'48個の星と、４匹の朝。':'４匹そろって、朝を迎えた。';
      progress.innerHTML='';
      endButton.innerHTML=(n===0?'おしまいへ':'客車に戻る')+icon('right');
      byId('filmPhoto').hidden=n!==1;
      byId('filmSkip').hidden=n===1;
    }else{
      const line=Lines.opening[n];
      head.textContent=['星が降った夜','お迎えの時間','流れ星のいたずら'][n];
      small.textContent='星見橋　・　夜行便';
      text.textContent=line.text;
      progress.innerHTML=spans.map((_,i)=>`<i class="${n===i?'now':''}"></i>`).join('');
      endButton.innerHTML=(n===2?(current.review?'きっぷ帳へ':'線路を直す'):'次へ')+icon('right');
      if(n===2)Sound.effect('light');
    }
    if(!pref.matches)byId('filmCaption').animate([{opacity:0,translate:'0 5px'},{opacity:1,translate:'0 0'}],{duration:430,easing:'ease-out'});
    byId('announce').textContent=[small,head,text].map(v=>v.textContent).join('。');
    controls();paint();
  }
  function loop(now){
    if(!current)return;
    if(!document.hidden&&!byId('modal').open&&!paused&&!pref.matches&&!hold){
      clock+=tm?Math.min(125,now-tm):0;
      if(current.fin){
        if(step===0&&clock>=4500)show(1);
        if(clock>=11500){hold=true;controls();Sound.effect('off')}
      }else{
        if(step<2&&clock>=spans.slice(0,step+1).reduce((a,b)=>a+b,0))show(step+1);
        if(clock>=spans.reduce((a,b)=>a+b,0)){hold=true;controls();Sound.effect('off')}
      }
      paint();
    }
    tm=now;
    if(current&&!hold&&!paused&&!pref.matches)raf=requestAnimationFrame(loop);
  }
  function resume(){
    cancelAnimationFrame(raf);tm=null;
    if(!current)return;
    controls();paint();
    if(!paused&&!hold&&!pref.matches)raf=requestAnimationFrame(loop);
  }
  function next(skip=false){
    if(!current)return;
    if(skip||step===(current.fin?1:2)){
      const finish=current.onDone;stop();finish();return;
    }
    clock=current.fin?4500:spans.slice(0,step+1).reduce((a,b)=>a+b,0);
    show(step+1);resume();
  }
  function pause(){
    if(!current||hold||pref.matches)return;
    paused=!paused;Sound.effect(paused?'off':'rolling');resume();
  }
  function stop(){
    if(!current)return;
    cancelAnimationFrame(raf);current=null;Sound.effect('off');
    ctx.clearRect(0,0,w,h);
  }
  function start(fin,review,onDone){
    stop();clock=0;step=0;paused=false;hold=false;
    current={fin,review,onDone};
    locomotive=warm('tokens');coach=warm('coach');
    if(fin)for(const pal of friends){
      if(!pal.image){
        pal.image=new Image();
        pal.image.src=file('engine/'+pal.name+'-alert.webp');
      }
    }
    theater.dataset.direction=fin?'home':'away';
    byId('filmPhoto').hidden=true;byId('filmSkip').hidden=false;
    fit();show(0);resume();
    const session=current;
    const images=[locomotive,coach,warm(fin?'daybreak':'crossing')];
    if(fin)images.push(...friends.map(p=>p.image));
    Promise.allSettled(images.map(img=>img.decode()))
      .then(()=>{if(current===session)paint()});
    Sound.effect(fin?'rolling':'train');
    byId('filmNext').focus({preventScroll:true});
  }
  document.addEventListener('visibilitychange',()=>{tm=null});
  window.addEventListener('resize',fit);
  pref.addEventListener?.('change',resume);
  return {start,stop,next,pause};
})();
