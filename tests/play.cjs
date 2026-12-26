// UI regression suite. Never sets or unlocks any game progress.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const single=!!process.env.SINGLE, mobile=!!process.env.MOBILE;
const url=single?'http://localhost:4905/':process.env.GAME_URL||'http://127.0.0.1:3000/';
const options=process.env.CHROMIUM?{executablePath:process.env.CHROMIUM}:fs.existsSync('/usr/bin/chromium')?{executablePath:'/usr/bin/chromium'}:{};
async function main(){
 const {Stops}=await import('../src/levels.mjs'),{Railway:R}=await import('../src/rail.mjs');
 const browser=await chromium.launch({...options,headless:true});
 try{
   const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1366,height:768},hasTouch:mobile,isMobile:mobile,
     locale:'ja-JP',reducedMotion:process.env.STILL?'reduce':'no-preference',acceptDownloads:true});
   const issues=[],requests=[];
   page.setDefaultTimeout(9000);
   page.on('pageerror',e=>{issues.push(e.stack);console.error(e.stack)});
   page.on('response',r=>{if(r.status()>=400)issues.push([r.status(),r.url()])});
   page.on('request',r=>requests.push(r.url()));
   if(single)await page.route('**/*',route=>{
     const request=route.request().url();
     if(request===url)return route.fulfill({path:path.join(root,'Stardust-Railway.html')});
     issues.push('Unexpected external request '+request.slice(0,240));return route.abort();
   });
   const act=async q=>mobile?page.tap(q):page.click(q);
   const screen=()=>page.getAttribute('#game','data-screen');
   const go=async n=>{
     assert.equal(await screen(),'play');
     assert.equal(await page.innerText('#stationName'),Stops[n].name);
   };
   const snap=async name=>{
     if(!process.env.CAPTURES)return;
     await page.waitForTimeout(495);
     await page.screenshot({path:path.join(process.env.CAPTURES,name+'.png')});
   };
   const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('kinkuma.stardust.1')));
   const album=()=>act('[data-do=album]');
   const waitArrival=()=>page.waitForSelector('[data-screen=arrive]',{timeout:18000});
   const solve=async()=>{
     const steps=await page.evaluate(()=>{
       const q=s=>document.querySelector(s);
       let clicks=0;
       while(!q('#hint').disabled&&clicks<60){
         q('#hint').click();
         const cell=q('#board .suggest');
         if(!cell)throw Error('No rotating tile');
         const need=Number(cell.querySelector('b')?.textContent||'1');
         cell.click();clicks++;
         if(need>1&&!q('#board .suggest'))throw Error('Multi-step hint vanished');
       }
       if(q('#stars').querySelectorAll('.lit').length!==3||!q('#depart').classList.contains('armed'))throw Error('Unsolved');
       return clicks;
     });
     return steps;
   };
   const arriveNow=()=>page.evaluate(()=>{const b=document.querySelector('#depart');b.click();b.click()});
   const photo=async n=>{
     await page.waitForSelector('#photoPreview');
     const natural=await page.evaluate(async()=>{const i=document.getElementById('photoPreview');await i.decode();return [i.naturalWidth,i.naturalHeight]});
     assert.deepEqual(natural,[1600,900]);
     const [d]=await Promise.all([page.waitForEvent('download'),act('[data-do=download]')]);
     assert(d.suggestedFilename().endsWith('.png'));
     const buffer=fs.readFileSync(await d.path());
     assert.equal(buffer.readUInt32BE(16),1600);assert.equal(buffer.readUInt32BE(20),900);
     if(process.env.CAPTURES)fs.writeFileSync(path.join(process.env.CAPTURES,'print-'+n+'.png'),buffer);
     console.log('PNG',d.suggestedFilename(),buffer.length);
   };
   await page.goto(url);
   assert.match(await page.title(),/ピノと星くず鉄道/);
   await page.evaluate(()=>document.fonts.ready);
   assert.equal(await screen(),'title');await snap('title');
   await act('#sound');assert.equal((await read()).sound,false);
   await act('#sound');assert.equal((await read()).sound,true);
   await act('#title [data-do=guide]');
   await act('[data-do=special]');await snap('special');
   await act('[data-do=credits]');await act('summary');
   assert.match(await page.innerText('details pre'),/SIL OPEN FONT LICENSE/i);
   await page.keyboard.press('Escape');
   await act('#title [data-do=book]');assert.equal(await page.locator('.bookRow:disabled').count(),3);
   await album();assert.equal(await page.locator('.printChoice:disabled').count(),6);
   await act('[data-do=albumBack]');await act('#modal .close');
   await act('#start');assert.equal(await screen(),'opening');
   if(await page.isVisible('#filmPause'))await act('#filmPause');
   assert.match(await page.innerText('#filmWords'),/ぼくはピノ/);
   await act('#filmNext');assert.match(await page.innerText('#filmWords'),/ナナ、ロク、シロ/);
   await snap('opening');
   await act('#filmNext');assert.match(await page.innerText('#filmWords'),/流れ星/);
   await act('#filmNext');await go(0);await snap('intro');
   await act('[data-actor=kin]');assert.equal(await page.innerText('#speaker'),'ピノ');
   await page.click('#depart',{force:true});assert.equal(await screen(),'play');
   await act('[data-piece="4"]');assert.equal(await page.locator('.gem.lit').count(),6);
   await page.keyboard.press('z');assert.equal(await page.locator('#stars .lit').count(),1);
   await act('[data-piece="3"]');await act('#reset');
   if(!mobile){
     await page.focus('[data-piece="3"]');await page.keyboard.press('ArrowRight');
     assert.equal(await page.evaluate(()=>document.activeElement.dataset.piece),'4');
     await page.keyboard.press('Enter');assert.equal(await page.locator('#depart.armed').count(),1);
     await act('#undo');
   }
   for(let n=0;n<16;n++){
     await go(n);
     if(n===1){
       await act('#hint');await act('.suggest');
       const now=await read();assert.equal(now.progress[1].turns.length,1);
       await page.reload();await act('#start');await go(1);
       assert.deepEqual((await read()).progress[1],now.progress[1]);
       await act('#undo');assert.equal((await read()).progress[1].turns.length,0);
     }
     if(n===4){
       await page.click('.tile.fixed',{force:true});assert.equal((await read()).progress[n].turns.length,0);
       await act('[data-actor=nana]');assert.equal(await page.innerText('#speaker'),'ナナ');
     }
     if(n===12){
       const before=await page.locator('.linked').evaluateAll(nodes=>nodes.map(a=>a.dataset.turns));
       await act('.linked');const after=await page.locator('.linked').evaluateAll(nodes=>nodes.map(a=>a.dataset.turns));
       assert.equal(after.length,2);for(let i=0;i<after.length;i++)assert.notEqual(before[i],after[i]);
       await act('#undo');
     }
     const clicks=await solve();
     if([0,5,9,15].includes(n))await snap('solved'+n);
     if(n===0||n===9||process.env.REAL_RIDES){
       await act('#depart');assert.equal(await screen(),'ride');
       if(n===9&&!process.env.STILL){await page.waitForTimeout(1140);await snap('trip')}
       await waitArrival();
     }else{await arriveNow();await waitArrival()}
     assert.equal((await read()).best[n],3);
     assert.equal(await page.locator('.scoreStars .gem.lit').count(),3);
     if(n===0||n===7)await snap('arrived'+n);
     if(n===2){
       // Retry via a valid shorter route, retaining the first three stars.
       await act('[data-do=again]');
       const b=R.parse(Stops[n]),route=R.solutions(b).find(t=>t.stars<3);
       for(const c of b.cells){
         if(c.locked)continue;
         const steps=(route.angles[c.i]-c.offset+c.period)%c.period;
         for(let i=0;i<steps;i++)await act('[data-piece="'+c.i+'"]');
       }
       await arriveNow();await waitArrival();
       assert.equal(await page.locator('.scoreStars .gem.lit').count(),route.stars);
       assert.equal((await read()).best[n],3);
     }
     if(n===3){
       await act('#arrivalPanel [data-do=photoScene]');await page.waitForSelector('#photoPreview');await act('#modal .close');
       await page.reload();await act('#start');assert.equal(await screen(),'story');
     }else await act('[data-do=next]');
     let lines=0;
     while(await screen()==='story'){
       lines++;
       if(n===15&&lines===3)await snap('lastTalk');
       assert((await page.innerText('#words')).length);
       assert.equal(await page.locator('.speaks').count(),1);
       await act('#line');
       assert(lines<=6);
     }
     assert.equal(lines,({0:3,3:4,7:3,11:3,15:5})[n]||0);
     console.log('駅',n+1,Stops[n].name,clicks,'手',lines,'台詞');
   }
   assert.equal(await screen(),'seats');await snap('seats');
   await act('#seatLight');assert.equal(await screen(),'afterword');
   assert.equal((await read()).afterword,true);
   for(let i=0;i<6;i++){
     assert((await page.innerText('#words')).length);
     assert.equal(await page.locator('.speaks').count(),1);
     if(i===5)await snap('afterword');
     await act('#line');
   }
   assert.equal(await screen(),'ending');
   if(await page.isVisible('#filmPause'))await act('#filmPause');
   assert.equal(await page.innerText('#filmHead'),'星見橋の朝');
   await act('#filmNext');assert.equal(await page.innerText('#filmHead'),'ピノと星くず鉄道');
   assert.match(await page.innerText('#filmWords'),/48個/);
   await snap('ending');
   await act('#filmNext');assert.equal(await screen(),'end');await snap('end');
   const final=await read();
   assert.equal(final.afterword,false);
   assert.equal(final.best.reduce((a,b)=>a+b,0),48);assert.equal(final.ending,true);
   await act('[data-do=quiet]');assert.equal(await page.getAttribute('#game','data-quiet'),'yes');
   await page.mouse.click(42,100);assert.equal(await page.getAttribute('#game','data-quiet'),'no');
   await act('#end [data-do=photo]');await photo(4);await album();
   assert.equal(await page.locator('.printChoice:not(:disabled)').count(),6);
   for(const i of [5,0,1,2,3]){
     await act('#modal [data-do=photoScene][data-num="'+i+'"]');await photo(i);await album();
   }
   await act('.close');await page.reload();await act('#start');
   assert.equal(await page.getAttribute('#modal','data-page'),'book');
   await act('[data-do=district][data-num="0"]');await act('[data-do=review]');
   assert.equal(await screen(),'story');await act('#skip');
   assert.equal(await screen(),'title');await act('.close');
   assert.deepEqual(issues,[]);
   if(single)assert(requests.every(x=>x===url));
   console.log('PASS',single?'単体HTML':'HTTP',mobile?'タッチ':'PC','リクエスト数',requests.length);
 }finally{await browser.close()}
}
main().catch(e=>{console.error(e);process.exitCode=1});

