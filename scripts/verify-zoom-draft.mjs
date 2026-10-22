import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
const browser = await chromium.launch({headless:true,args:['--disable-accelerated-2d-canvas'],executablePath:process.env.PORMA_CHROME_PATH||'C:/Users/Hp/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe'});
const base=process.env.PORMA_TEST_URL||'http://127.0.0.1:4176', errors=[], results=[];
const hash=b=>createHash('sha256').update(b).digest('hex');
async function ready(p){await p.waitForFunction(()=>document.querySelector('.outfit-drag-surface canvas')?.style.opacity==='1'&&!document.querySelector('.portrait-image.updating'));}
async function saved(p){await p.getByText('Draft saved on this device',{exact:true}).waitFor();}
async function png(p,name){await ready(p);const d=p.waitForEvent('download');await p.getByRole('button',{name:'Save photo',exact:true}).click();const download=await d;const buffer=await readFile(await download.path());assert.equal(buffer.readUInt32BE(16),600);return buffer;}
async function drag(p,target,dx,dy){const b=await target.boundingBox();await p.mouse.move(b.x+b.width/2,b.y+b.height/2);await p.mouse.down();await p.mouse.move(b.x+b.width/2+dx,b.y+b.height/2+dy,{steps:5});await p.mouse.up();await ready(p);}
try{
 const context=await browser.newContext({viewport:{width:1366,height:900},serviceWorkers:'block'}),p=await context.newPage();p.on('pageerror',e=>errors.push(e.message));await p.goto(base);await saved(p);await ready(p);
 assert.ok(await p.locator('.preview-title').innerText().then(t=>t.includes('Avril Lavigne')));
 const sample=await png(p,'sample');assert.ok(sample.includes(Buffer.from('AI-generated demonstration')));assert.ok(!sample.includes(Buffer.from('Glenn Francis')));
 // Uploaded portrait: persist the actual blob, not a session-only URL.
 await p.getByLabel('Upload portrait').setInputFiles('public/assets/demo-portrait.png');await p.waitForFunction(()=>document.querySelector('.preview-title')?.textContent.includes('demo-portrait.png'));await saved(p);
 await p.getByRole('tab',{name:'Attire',exact:true}).click();await p.getByRole('button',{name:/Suit & tie/}).click();await p.getByRole('button',{name:'Warp',exact:true}).click();await ready(p);
 await drag(p,p.getByRole('button',{name:'Warp collar center point'}),8,10);
 await p.getByRole('button',{name:'Erase',exact:true}).click();await drag(p,p.locator('.brush-surface'),18,0);
 const edited=await png(p,'edited');assert.ok(!edited.includes(Buffer.from('Glenn Francis')));
 await p.getByRole('button',{name:'Zoom in editing view'}).click();await p.getByRole('button',{name:'Zoom in editing view'}).click();await ready(p);
 assert.equal(await p.getByLabel('Editing view zoom').innerText(),'200%');assert.equal(await p.locator('.outfit-drag-surface canvas').getAttribute('width'),'720');
 await p.getByRole('button',{name:'Pan editing view'}).click();const before=await p.locator('.viewport-photo').getAttribute('style');
 await drag(p,p.locator('.editor-viewport'),-65,-40);assert.notEqual(await p.locator('.viewport-photo').getAttribute('style'),before);
 assert.equal(hash(await png(p,'zoomed')),hash(edited),'View zoom/pan cannot alter exported photo');
 await p.getByRole('button',{name:'Pan editing view'}).click();await p.getByRole('button',{name:'Warp',exact:true}).click();await ready(p);
 const dot=p.getByRole('button',{name:'Warp chest center point'}),a=await dot.boundingBox();await drag(p,dot,10,6);const b=await dot.boundingBox();assert.ok(Math.abs(b.x-a.x-10)<1&&Math.abs(b.y-a.y-6)<1,'Zoomed handle follows pointer without scaling its target');assert.equal(b.width,44);
 await p.getByRole('button',{name:'Undo photo adjustment'}).click();await ready(p);assert.equal(hash(await png(p,'undo')),hash(edited));
 for(let i=0;i<4;i++) await p.getByRole('button',{name:'Zoom in editing view'}).click();assert.equal(await p.getByLabel('Editing view zoom').innerText(),'400%');assert.ok(await p.getByRole('button',{name:'Zoom in editing view'}).isDisabled());assert.equal(hash(await png(p,'maximum-view')),hash(edited));await p.getByRole('button',{name:'Fit',exact:true}).click();assert.equal(await p.getByLabel('Editing view zoom').innerText(),'100%');
 await p.getByRole('tab',{name:'Copies',exact:true}).click();await p.getByLabel('1 × 1 pieces',{exact:true}).fill('3');await p.getByLabel('2 × 2 pieces',{exact:true}).fill('7');await p.getByText('Paper & spacing',{exact:true}).click();await p.getByRole('combobox').selectOption('a4');await saved(p);await p.reload();await saved(p);await ready(p);
 assert.equal(hash(await png(p,'restored')),hash(edited),'Reload restores uploaded blob, warp and mask exactly');
 await p.getByRole('tab',{name:'Copies',exact:true}).click();assert.equal(await p.getByLabel('1 × 1 pieces',{exact:true}).inputValue(),'3');assert.equal(await p.getByLabel('2 × 2 pieces',{exact:true}).inputValue(),'7');await p.getByText('Paper & spacing',{exact:true}).click();assert.equal(await p.getByRole('combobox').inputValue(),'a4');
 const pdfEvent=p.waitForEvent('download');await p.getByRole('button',{name:'Download PDF',exact:true}).click();assert.ok((await readFile(await(await pdfEvent).path())).subarray(0,4).equals(Buffer.from('%PDF')));
 results.push('Sample credit embedded; uploaded photo, warp, erase, counts and paper survive reload; zoom/pan preserve PNG bytes; zoomed warp follows pointer at 44px targets; PDF works');
 // Synchronous pagehide flush should preserve the final edit before debounce.
 await p.getByRole('tab',{name:'Photo',exact:true}).click();await p.getByRole('slider',{name:'Brightness',exact:true}).fill('108');await p.reload();await saved(p);assert.equal(await p.getByRole('slider',{name:'Brightness',exact:true}).inputValue(),'108');
 await p.getByRole('button',{name:'Delete saved draft',exact:true}).click();await p.getByText('Draft deleted. Your next edit saves again.',{exact:true}).waitFor();await p.reload();await saved(p);assert.ok((await p.locator('.preview-title').innerText()).includes('Avril Lavigne'));
 results.push('Immediate refresh flushes latest edits; delete draft removes uploaded photo from subsequent sessions');
 await context.close();
 // Storage failures remain recoverable, without losing editing/export.
 const blocked=await browser.newContext({serviceWorkers:'block'});await blocked.addInitScript(()=>{Object.defineProperty(window,'indexedDB',{get(){throw new Error('disabled')}})});const bp=await blocked.newPage();bp.on('pageerror',e=>errors.push(e.message));await bp.goto(base);await bp.getByText('Draft storage unavailable. Download your work before leaving.',{exact:true}).waitFor();await ready(bp);await png(bp,'storage-blocked');await blocked.close();results.push('Unavailable local storage reports a recovery message and keeps editing/downloads working');
 for(const[width,height,theme]of[[1366,577,'dark'],[1024,633,'light'],[390,844,'dark'],[320,740,'light']]){
   const ctx=await browser.newContext({viewport:{width,height},isMobile:width<760,hasTouch:width<760});const q=await ctx.newPage();q.on('pageerror',e=>errors.push(e.message));await q.goto(base);await saved(q);await ready(q);await q.getByRole('button',{name:theme==='dark'?'Use dark theme':'Use light theme',exact:true}).click();await q.getByRole('tab',{name:'Attire',exact:true}).click();await q.getByRole('button',{name:/Women’s tuxedo/}).click();await ready(q);await q.getByRole('button',{name:'Zoom in editing view'}).click();await q.getByRole('button',{name:'Zoom in editing view'}).click();await q.getByRole('button',{name:'Pan editing view'}).click();
   if(width<760){await q.evaluate(()=>navigator.serviceWorker.ready);await q.getByText('Ready for offline editing.',{exact:true}).waitFor();const viewport=q.locator('.editor-viewport');await viewport.scrollIntoViewIfNeeded();const v=await viewport.boundingBox(),cdp=await ctx.newCDPSession(q),start={x:v.x+v.width/2,y:v.y+v.height/2,id:1};const sy=await q.evaluate(()=>scrollY),style=await q.locator('.viewport-photo').getAttribute('style');await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[start]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...start,x:start.x-35,y:start.y-25}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});assert.notEqual(await q.locator('.viewport-photo').getAttribute('style'),style);assert.equal(await q.evaluate(()=>scrollY),sy);await q.getByRole('button',{name:'Pan editing view'}).click();await q.locator('.export-bar').scrollIntoViewIfNeeded();assert.ok(await q.evaluate(()=>scrollY)>sy);await q.getByRole('button',{name:'Fit',exact:true}).click();await ctx.setOffline(true);await q.reload();await saved(q);await ready(q);assert.ok((await q.locator('.preview-title').innerText()).includes('Avril Lavigne'));results.push(`${width}px: touch pan, ordinary page scroll, offline draft restore`);}
   assert.equal(await q.evaluate(()=>document.documentElement.scrollWidth),width);
   if(width>900){const exportBox=await q.locator('.export-bar').boundingBox();assert.ok(exportBox.y+exportBox.height<=height);assert.ok((await q.locator('.editor-viewport').boundingBox()).height>70);}
   if(process.env.PORMA_SKIP_CAPTURE!=='1'){await q.locator('.portrait-area').scrollIntoViewIfNeeded();await q.screenshot({path:`.impeccable/review/zoom-draft-${width}-${theme}.png`,fullPage:width<760});}
   await ctx.close();
 }
 assert.deepEqual(errors,[]);await writeFile('.impeccable/review/zoom-draft-results.json',JSON.stringify({results,errors},null,2));console.log(results.join('\n'));
} finally {await browser.close()}

