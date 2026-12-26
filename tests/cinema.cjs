// Exercise film controls and upgrades in an isolated Chromium profile.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const url=process.env.GAME_URL||'http://127.0.0.1:3000/';
const key='kinkuma.stardust.1';
const executablePath=process.env.CHROMIUM||(fs.existsSync('/usr/bin/chromium')?'/usr/bin/chromium':undefined);
async function run(){
 const browser=await chromium.launch({executablePath,headless:true});
 try{
   const page=await browser.newPage({locale:'ja-JP',viewport:{width:960,height:640}});
   page.setDefaultTimeout(12000);
   const issues=[];
   page.on('pageerror',error=>issues.push(error.message));
   page.on('response',res=>{if(res.status()>=400)issues.push([res.status(),res.url()])});
   const press=s=>page.click(s);
   const screen=()=>page.getAttribute('#game','data-screen');
   const save=()=>page.evaluate(k=>JSON.parse(localStorage.getItem(k)),key);
   const load=async state=>{
     await page.evaluate(([k,s])=>localStorage.setItem(k,JSON.stringify(s)),[key,state]);
     await page.reload();
   };
   const chapter=s=>press('[data-do=district][data-num="'+s+'"]');
   const shot=()=>page.getAttribute('#passage','data-shot');
   const finishTalk=async()=>{for(let n=0;n<6;n++)await press('#line')};
   await page.goto(url);
   await press('#start');
   await page.evaluate(()=>{
     const caption=document.querySelector('#filmCaption');
     for(const effect of caption.getAnimations()){
       effect.pause();
       for(const ms of [0,100,200,300]){
         effect.currentTime=ms;
         const box=caption.getBoundingClientRect();
         if(Math.abs(box.left+box.width/2-innerWidth/2)>1)throw Error('Caption shifted during fade');
       }
       effect.finish();
     }
   });
   assert.match(await page.innerText('#filmSmall'),/全１６駅/);
   await press('#filmPause');
   assert.equal(await page.getAttribute('#passage','data-paused'),'true');
   await page.waitForTimeout(4250);
   assert.equal(await shot(),'0');
   await page.setViewportSize({width:375,height:812});
   await press('#filmNext');
   assert.equal(await shot(),'1');
   await press('#filmPause');
   await page.waitForSelector('#passage[data-shot="2"]',{timeout:21000});
   await page.waitForSelector('#filmPause',{state:'hidden',timeout:21000});
   assert.equal(await screen(),'opening');
   assert.equal(await page.innerText('#filmNext'),'線路を直す');
   await page.keyboard.press('Escape');
   assert.equal(await screen(),'play');
   console.log('一時停止、画面回転、手動送り、自動再生、Esc OK');
   await press('[data-piece="3"]');
   const progress=(await save()).progress;
   await press('#leftTools [data-do=book]');
   await press('[data-do=opening]');
   await press('#filmSkip');
   assert.equal(await page.getAttribute('#modal','data-page'),'book');
   await press('#modal .close');
   assert.equal(await screen(),'play');
   assert.deepEqual((await save()).progress,progress);
   await page.emulateMedia({reducedMotion:'reduce'});
   await load({started:true,index:1,best:[3],intro:true,progress:{1:{turns:[0]}},sound:false});
   await press('#start');
   assert.equal(await screen(),'play');
   assert.equal(await page.innerText('#stationName'),'木の葉坂');
   assert.equal((await save()).best[0],3);
   assert.equal((await save()).sound,false);
   console.log('途中の駅からの再生、旧セーブ、消音設定 OK');
   const old={started:true,best:Array(16).fill(2),index:15,ending:true,intro:true,sound:false};
   await load(old);
   await press('#start');
   await chapter(0);await press('[data-do=opening]');
   assert.equal(await page.isVisible('#filmPause'),false);
   for(let n=0;n<3;n++)await press('#filmNext');
   await chapter(3);await press('[data-do=ending]');
   await finishTalk();
   assert.equal(await screen(),'ending');
   await press('#filmNext');
   assert.match(await page.innerText('#filmWords'),/４匹そろって/);
   await press('#filmPhoto');await page.waitForSelector('#photoPreview');
   await page.keyboard.press('Escape');
   await press('#filmNext');assert.equal(await screen(),'end');
   assert.deepEqual((await save()).best,old.best);
   console.log('旧クリア記録の再生、星48個未満の結末、記念写真 OK');
   await load({...old,afterword:true});
   await press('#start');assert.equal(await screen(),'afterword');
   await finishTalk();await page.reload();await press('#start');
   assert.equal(await screen(),'afterword');
   await press('#skip');assert.equal(await screen(),'end');
   assert.equal((await save()).afterword,false);
   await page.reload();await press('#start');await press('[data-do=ending]');
   await finishTalk();await press('#filmSkip');assert.equal(await screen(),'end');
   console.log('結末中の再読込、台詞・映像のスキップ OK');
   await load({best:[null,34,'bad'],progress:{0:{turns:[90,-10]}},index:73,ending:true});
   await press('#title [data-do=book]');await press('[data-do=station][data-id="0"]');
   assert.equal(await screen(),'opening');await press('#filmSkip');
   assert.equal(await page.innerText('#stationName'),'ほしあかり駅');
   assert.deepEqual((await save()).progress[0].turns,[]);
   await page.addInitScript(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('unavailable')}}));
   await page.reload();await page.keyboard.press('Enter');
   assert.equal(await screen(),'opening');
   for(let n=0;n<3;n++)await page.keyboard.press('Enter');
   assert.equal(await screen(),'play');
   assert.match(await page.innerText('#toast'),/記録/);
   await press('[data-piece="4"]');await press('#depart');
   await page.waitForSelector('[data-screen="arrive"]');
   await press('[data-do=next]');await press('#skip');
   assert.equal(await page.innerText('#stationName'),'木の葉坂');
   assert.deepEqual(issues,[]);
   console.log('破損データ、保存不可、キーボード操作 OK');
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1});
