const Sky=(()=>{
  const canvas=document.querySelector('#air'),ctx=canvas.getContext('2d');
  const minimal=matchMedia('(prefers-reduced-motion: reduce)');
  const dimensions=()=>[canvas.clientWidth,canvas.clientHeight];
  const rand=(a=0,b=1)=>a+(b-a)*Math.random();
  const dust=Array.from({length:95},(_,i)=>({x:rand(),y:rand(0,.71),r:rand(.7,1.55),
    a:rand(.18,.84),rate:rand(.65,1.9),off:rand(0,Math.PI*2),cross:i%9===0}));
  const lights=Array.from({length:31},()=>({x:rand(),y:rand(.35,1),r:rand(1,2.8),a:rand(.16,.8),off:rand(0,99),v:rand(.006,.025)}));
  let W,H,last=0,id,mode='title',scenery='cover',tick=0,nextComet=6,trail=null;
  function resize(){
    [W,H]=dimensions();
    const scale=Math.min(devicePixelRatio||1,1.6,2100/Math.max(W,H,1));
    canvas.width=W*scale;canvas.height=H*scale;ctx.setTransform(scale,0,0,scale,0,0);
    draw(tick);
  }
  function glint(x,y,r,a,cross=false){
    if(a<=0)return;
    ctx.globalAlpha=a;
    ctx.fillStyle='#ffeda9';ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill();
    if(cross){
      ctx.fillStyle='#fff8cf';ctx.beginPath();
      ctx.moveTo(x,y-r*4);ctx.quadraticCurveTo(x+r*.25,y-r*.3,x+r*3,y);
      ctx.quadraticCurveTo(x+r*.3,y+r*.2,x,y+4*r);ctx.quadraticCurveTo(x-r*.25,y+r*.25,x-r*3,y);
      ctx.quadraticCurveTo(x-r*.3,y-r*.25,x,y-4*r);ctx.fill();
    }
  }
  function glow(x,y,r,a){
    ctx.globalAlpha=a;
    const g=ctx.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,'#ffbe4ddd');g.addColorStop(.26,'#ffb43566');g.addColorStop(1,'#ffa03000');
    ctx.fillStyle=g;ctx.fillRect(x-r,y-r,r*2,r*2);
  }
  function draw(t){
    ctx.clearRect(0,0,W,H);
    const port=W<=H, title=mode==='title',sun=scenery==='sunrise'||scenery==='daybreak';
    const scale=Math.min(1.5,Math.max(.7,Math.min(W,H)/770));
    const amount=!sun?(W<650?49:95):0;
    for(let i=0;i<amount;i++){
      const p=dust[i];
      if(title&&(port?(p.y>.30&&p.x>.34):(p.x>.50||p.y>.59)))continue;
      const a=p.a*(.52+.48*Math.cos(p.rate*t+p.off));
      const x=p.x*W,y=p.y*H*(title?1:.7);
      if(p.cross)glow(x,y,8*scale,a*.6);
      glint(x,y,p.r*scale,a,p.cross);
    }
    if(title){
      const mobile=W<=H;
      const bw=mobile?941:1672,bh=mobile?1672:941;
      let scale=Math.max(W/bw,H/bh);
      const left=(W-bw*scale)*(mobile?.5:(W/H<=1.2?.59:.54));
      const top=(H-bh*scale)*(mobile?W/H>=.6?.59:.56:.48);
      const x=left+(mobile?279:884)*scale,y=top+(mobile?802:287)*scale;
      glow(x,y,Math.min(W,H)*.14,.26+.18*Math.sin(t*1.7));
      for(let n=0;n<9;n++){
        let phase=(t*.19+n/9)%1;
        glint(x+Math.sin(n*8.3+t*.5)*phase*W*.07,y-phase*H*.13,scale+1,Math.sin(phase*Math.PI)*.8,n%4===0);
      }
      if(!mobile)glow(left+1547*scale,top+145*scale,127*scale,.19+.055*Math.sin(t*3.4));
    }
    for(const p of lights){
      const x=(p.x+.01*Math.sin(t*.72+p.off))*W;
      const y=(1.1-((1.1-p.y+t*p.v)%(sun?1.15:.77)))*H;
      if(title&&x>W*(port?.39:.62)&&y<H*.75)continue;
      const a=p.a*(.53+.47*Math.cos(p.off+t*1.35));
      if(a<.06)continue;
      glow(x,y,p.r*5*scale,a*.76);glint(x,y,p.r*scale*.8,a);
    }
    if(!minimal.matches&&!sun&&mode!=='opening'){
      if (t>=nextComet&&!trail){
        trail={at:t,x:W*(title?.45:.88),y:H*rand(.016,.105)};
        nextComet=t+rand(12,23);
      }
      if(trail){
        const k=(t-trail.at)/1.38;
        if(k>=1)trail=null;
        else{
          const x=trail.x-W*.31*k,y=trail.y+H*.135*k, a=Math.sin(k*Math.PI);
          const g=ctx.createLinearGradient(x,y,x+W*.103,y-H*.045);
          g.addColorStop(0,'#ffeab5ee');g.addColorStop(1,'#ffeab500');
          ctx.strokeStyle=g;ctx.globalAlpha=.68*a;ctx.lineWidth=1.2;ctx.beginPath();
          ctx.moveTo(x,y);ctx.lineTo(x+W*.103,y-H*.045);ctx.stroke();glint(x,y,1.4*scale,a,true);
        }
      }
    }
    ctx.globalAlpha=1;
  }
  function loop(now){
    if(document.hidden||minimal.matches){last=0;return}
    if(!last||now-last>=32){
      tick+=Math.min(120,now-last)/1000;last=now;draw(tick);
    }
    id=requestAnimationFrame(loop);
  }
  function resume(){
    cancelAnimationFrame(id);resize();loop(performance.now());
  }
  window.addEventListener('resize',resize);
  document.addEventListener('visibilitychange',resume);
  minimal.addEventListener?.('change',resume);
  resume();
  return {set(screen,art){mode=screen;scenery=art;trail=null;draw(tick)}};
})();
