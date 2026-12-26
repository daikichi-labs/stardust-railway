// All six prints are composed locally. Export never sends a photo or save data away.
const prints=[
 {title:'森で、ひとりめ。',label:'すずかけの森',place:'forest',key:'04',line:'ナナと待ち合わせ。ベンチには、ふたりぶんの温もり。',
  kin:['life',7,.945],crew:[['kin',693,765,267,1],['nana',1005,773,264,-1,'alert',.806]]},
 {title:'風を数えて',label:'風車の丘',place:'mill',key:'08',line:'風車がひと回りするたびに、ロクの耳がぴくり。',
  kin:['paws',7,.906],crew:[['nana',488,741,256,1,'sniff',.812],['kin',804,772,259,1],['roku',1083,751,268,-1,'alert',.838]]},
 {title:'湖に浮かぶ月',label:'しずく灯台',place:'lake',key:'12',line:'水面の月が揺れる。シロは、じっと耳をすませた。',
  kin:['life',15,.957],crew:[['nana',360,747,241,1,'rest',.838],['kin',661,775,243,1],['shiro',906,777,253,-1,'sniff',.82],['roku',1180,750,240,-1,'alert',.838]]},
 {title:'明け星の下で',label:'明け星天文台',place:'dawn',key:'16',line:'空と線路が、同じ色に輝いた。',
  kin:['tales',15,.941],crew:[['roku',378,752,244,1,'alert',.838],['nana',674,770,244,1,'sniff',.812],['kin',967,774,253,-1],['shiro',1210,756,247,-1,'alert',.822]]},
 {title:'窓ぎわの約束',label:'朝いちばんの客車',place:'sunrise',key:'17',line:'今朝は、運転士もお客さま。',
  kin:['tales',15,.941],crew:[['nana',368,787,268,1,'alert',.806],['kin',674,795,266,1],['shiro',931,796,260,-1,'alert',.822],['roku',1213,788,266,-1,'sniff',.838]]},
 {title:'星の子守歌',label:'星くず鉄道　特別便',place:'sunrise',key:'48',line:'全48個の星を乗せて。おやすみなさい、運転士さん。',
  kin:['life',10,.862],crew:[['nana',362,780,247,1,'rest',.838],['kin',672,793,259,1],['shiro',932,784,240,-1,'rest',.818],['roku',1203,781,246,-1,'rest',.875]]}
];
const printable=n=>n<4?state.best[n*4+3]>=0:n===4?state.ending:state.ending&&totalStars()===48;
const photoLock=n=>n<4?'第'+(n*4+4)+'駅で開く':n===4?'窓ぎわに座ると開く':!state.ending&&totalStars()===48?'旅を終えると開く':'星を48個集める';
let currentPrintUrl='';
function releasePrint(){
  if(currentPrintUrl){
    URL.revokeObjectURL(currentPrintUrl);
    currentPrintUrl='';
  }
}
async function displayPhoto(n,canvas){
  const desc=prints[n],gold=n===5;
  const cast=desc.crew;
  const images=cast.map(([who,x,y,size,face,pose])=>{
    const img=new Image();
    img.src=file('engine/'+(who==='kin'?desc.kin[0]:Company.skin(who)+'-'+pose)+'.webp');
    return img;
  });
  const scenery=warm(desc.place);
  await Promise.all([document.fonts.ready,scenery.decode(),...images.map(i=>i.decode())]);
  if(!canvas.isConnected)return;
  const ctx=canvas.getContext('2d',{alpha:false});
  ctx.save();ctx.scale(canvas.width/1600,canvas.height/900);
  ctx.imageSmoothingQuality='high';
  const s=Math.max(1600/scenery.naturalWidth,900/scenery.naturalHeight);
  const w=scenery.naturalWidth*s,h=scenery.naturalHeight*s;
  ctx.drawImage(scenery,(1600-w)/2,(900-h)*.7,w,h);
  if(gold){
    const night=ctx.createLinearGradient(0,0,120,900);
    night.addColorStop(0,'#141744e3');night.addColorStop(.59,'#24307d7a');night.addColorStop(1,'#21093344');
    ctx.fillStyle=night;ctx.fillRect(0,0,1600,900);
  }
  function spark(x,y,r){
    ctx.beginPath();
    for(let j=0;j<8;j++){
      const length=j%2?r*.23:r;
      const a=j*Math.PI/4;
      ctx.lineTo(x+Math.cos(a)*length,y+Math.sin(a)*length);
    }
    ctx.closePath();ctx.fill();
  }
  if(gold){
    ctx.save();ctx.shadowColor='#ffe299';ctx.shadowBlur=12;ctx.fillStyle='#fff2a9';
    for(let i=0;i<48;i++){
      const x=116+(i*257)%1368, y=165+(i*i*113+i*83)%372;
      spark(x,y,5+(i*5%11));
    }
    ctx.restore();
  }
  cast.forEach(([who,x,y,size,dir,pose,feet],i)=>{
    const img=images[i];
    ctx.save();ctx.translate(x,y);ctx.scale(dir,1);
    ctx.save();ctx.scale(1,.154);
    const rad=size*(who==='kin'?.54:.66);
    const shadow=ctx.createRadialGradient(0,0,0,0,0,rad);
    shadow.addColorStop(0,'rgba(31,10,4,.85)');shadow.addColorStop(.42,'rgba(45,12,3,.55)');shadow.addColorStop(1,'rgba(31,13,9,0)');
    ctx.fillStyle=shadow;ctx.fillRect(-rad,-rad,2*rad,2*rad);ctx.restore();
    if(who==='kin'){
      const [sheet,cell,bottom]=desc.kin,u=img.naturalWidth/4,v=img.naturalHeight/4;
      const crop=cell===10?.91:1;
      ctx.drawImage(img,(cell%4)*u,Math.floor(cell/4)*v,u,v*crop,-size/2,-size*bottom,size,size*crop);
    }else{
      const width=size*(who==='shiro'?.9414:1.38),height=size*.85;
      ctx.drawImage(img,-width*.5,-height*feet,width,height);
    }
    ctx.restore();
  });
  const vignette=ctx.createLinearGradient(0,0,0,900);
  vignette.addColorStop(0,'#00162fd6');vignette.addColorStop(.24,'#03122b00');
  vignette.addColorStop(.84,'#12223c00');vignette.addColorStop(1,'#140c1dca');
  ctx.fillStyle=vignette;ctx.fillRect(0,0,1600,900);
  const trim=gold?'#ffd563':'#ffdd98';
  ctx.lineWidth=gold?5:2;ctx.strokeStyle=trim;ctx.lineJoin='round';
  ctx.beginPath();
  ctx.moveTo(81,33);ctx.lineTo(1519,33);ctx.quadraticCurveTo(1519,81,1567,81);
  ctx.lineTo(1567,819);ctx.quadraticCurveTo(1519,819,1519,867);
  ctx.lineTo(81,867);ctx.quadraticCurveTo(81,819,33,819);
  ctx.lineTo(33,81);ctx.quadraticCurveTo(81,81,81,33);ctx.stroke();
  ctx.fillStyle=trim;
  for(const x of [42,1558])for(const y of [42,858])spark(x,y,20);
  if(gold){ctx.strokeStyle=trim;ctx.lineWidth=2;ctx.strokeRect(17,17,1566,866)}
  ctx.shadowColor='#1b1327';ctx.shadowOffsetY=3;ctx.shadowBlur=7;
  ctx.fillStyle=trim;ctx.font='bold 21px Georgia,serif';
  ctx.fillText('S T A R D U S T    R A I L W A Y    /    '+(gold?'4 8   S T A R S':n===4?'S U N R I S E':'N o .  '+desc.key),85,91);
  ctx.font='600 45px Night,serif';ctx.fillStyle='#fff4ce';ctx.fillText(desc.label,81,151);
  ctx.textAlign='right';ctx.font='600 29px Night,serif';ctx.fillText('ピノと星くず鉄道',1510,835);
  ctx.restore();
}
function openAlbum(){
  const cards=prints.map((pic,i)=>{
    const label=printable(i)?pic.title:photoLock(i);
    return `<button class="printChoice" data-do="photoScene" data-num="${i}" ${printable(i)?'':'disabled'}>
      ${printable(i)?'<canvas width="448" height="252"></canvas>':'<span class="unprinted">'+icon('lock')+'</span>'}
      <span>${label}</span></button>`;
  }).join('');
  putModal('album',`${heading('旅の写真帳','SOUVENIR ALBUM')}
    <div class="photoGrid">${cards}</div>
    <button class="otherLink" data-do="albumBack">${icon('left')}きっぷ帳に戻る</button>`);
  el('modalInner').querySelectorAll('canvas').forEach(canvas=>{
    const i=Number(canvas.parentElement.dataset.num);
    displayPhoto(i,canvas).catch(()=>{if(canvas.isConnected)canvas.replaceWith('もう一度開いてね')});
  });
}
async function openPhoto(n){
  if(!prints[n]||!printable(n))return;
  const p=prints[n];
  putModal('photo',`${heading(p.title,n===5?'48 STARS':'SOUVENIR　'+pad(n+1))}
    <div id="printed"><span>写真を現像中…</span><canvas aria-label="${p.label}の記念写真" width="1600" height="900"></canvas></div>
    <p class="photoCaption">${p.line}</p>
    <div class="guideFoot"><button class="textBtn" data-do="album">${icon('left')}写真帳</button>
    <button data-do="download" data-num="${n}" class="primaryBtn" disabled>${icon('download')}写真を保存</button></div>`);
  const canvas=el('printed').querySelector('canvas');
  try{
    await displayPhoto(n,canvas);
    if(!canvas.isConnected)return;
    el('printed').querySelector('span').hidden=true;
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
    if(!canvas.isConnected)return;
    if(!blob)throw Error('No PNG');
    currentPrintUrl=URL.createObjectURL(blob);
    const img=new Image();img.src=currentPrintUrl;img.alt=canvas.ariaLabel||p.label;img.id='photoPreview';
    canvas.replaceWith(img);
    el('modalInner').querySelector('[data-do="download"]').disabled=false;
  }catch{
    if(canvas.isConnected){
      canvas.remove();const loading=el('printed').querySelector('span');
      loading.hidden=false;loading.textContent='写真を読み込めませんでした。もう一度開いてね。';
    }
  }
}
function savePhoto(){
  if(!currentPrintUrl)return;
  const button=el('modalInner').querySelector('[data-do=download]');
  const link=document.createElement('a');
  link.href=currentPrintUrl;link.download='Stardust-Railway-'+prints[Number(button.dataset.num)].key+'.png';
  document.body.append(link);link.click();link.remove();
}

