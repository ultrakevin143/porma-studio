import {chromium} from '@playwright/test';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';

const browser=await chromium.launch({headless:true,args:['--disable-accelerated-2d-canvas'],executablePath:process.env.PORMA_CHROME_PATH||'C:/Users/Hp/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe'});
const base=process.env.PORMA_TEST_URL||'http://127.0.0.1:4176',results=[],errors=[];
const ready=async p=>{await p.waitForFunction(()=>!document.querySelector('.portrait-image.updating')&&document.querySelector('.portrait-image img')?.complete);await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));};
const button=(p,name)=>p.getByRole('button',{name,exact:true});
async function save(p,name){await ready(p);const event=p.waitForEvent('download');await button(p,'Save photo').click();const path=`.impeccable/review/${name}.png`;await(await event).saveAs(path);const bytes=await readFile(path);assert.equal(bytes.readUInt32BE(16),600);return createHash('sha256').update(bytes).digest('hex');}
async function wheel(p,delta){const b=await p.locator('.inspector-body').boundingBox();await p.mouse.move(b.x+b.width*.75,b.y+b.height*.5);await p.mouse.wheel(0,delta);await p.waitForTimeout(200);}
try{
 const p=await browser.newPage({viewport:{width:1366,height:577},serviceWorkers:'block'});p.on('pageerror',e=>errors.push(e.message));await p.goto(base);await ready(p);
 await p.getByRole('tab',{name:'Attire',exact:true}).click();await button(p,'Suit & tie Navy jacket, white shirt').click();await ready(p);
 assert.equal(await p.locator('.outfit-list').count(),0);assert.match(await p.locator('.selected-outfit').innerText(),/Suit & tie/);
 assert.equal(await p.locator('.inspector-body .fit-tools').count(),0);
 await p.getByText('Precise adjustments',{exact:true}).click();
 for(const[width,height]of [[1366,577],[1024,633],[1366,900]]){
  await p.setViewportSize({width,height});await ready(p);
  for(const theme of ['light','dark']){
   await button(p,`Use ${theme} theme`).click();
   for(const mode of ['Transform','Warp','Erase']){
    await button(p,mode).click();await ready(p);
    const m=await p.evaluate(()=>{
      const rect=e=>{const b=e.getBoundingClientRect();return{top:b.top,bottom:b.bottom,left:b.left,right:b.right,width:b.width,height:b.height};};
      return{documentHeight:document.documentElement.scrollHeight,windowHeight:innerHeight,studio:rect(document.querySelector('.studio')),photo:rect(document.querySelector('.portrait-image')),export:rect(document.querySelector('.export-bar')),body:rect(document.querySelector('.inspector-body')),scrollHeight:document.querySelector('.inspector-body').scrollHeight,tools:Array.from(document.querySelectorAll('.fit-tool-grid button')).map(rect),width:innerWidth,documentWidth:document.documentElement.scrollWidth};
    });
    assert.ok(m.documentHeight<=height+1,JSON.stringify(m));assert.ok(m.studio.bottom<=height&&m.photo.top>=0&&m.photo.bottom<=m.export.top,JSON.stringify(m));
    assert.ok(m.photo.width>=135,`Usable preview at ${width}x${height}: ${m.photo.width}`);assert.ok(m.documentWidth<=width+1);
    for(const t of m.tools){assert.ok(t.height>=44);assert.ok(t.top>=0&&t.bottom<height);}
    await wheel(p,2000);const down=await p.locator('.inspector-body').evaluate(e=>e.scrollTop);assert.ok(down>0,'Native wheel reaches lower settings');
    const length=await p.locator('.range-field').filter({hasText:'Length'}).boundingBox();if(!(length.y>=m.body.top&&length.y+length.height<=m.body.bottom+1))await p.screenshot({path:'.impeccable/review/workspace-failure.png'});assert.ok(length.y>=m.body.top&&length.y+length.height<=m.body.bottom+1,JSON.stringify({message:'Last fit control is visible after a single settings scroll',length,body:m.body,down}));
    assert.equal(await p.evaluate(()=>scrollY),0);await wheel(p,-2000);assert.equal(await p.locator('.inspector-body').evaluate(e=>e.scrollTop),0);
   }
   if(process.env.PORMA_SKIP_CAPTURE!=='1')await p.screenshot({path:`.impeccable/review/workspace-${width}-${height}-${theme}.png`});
  }
 }
 results.push('Short/tall desktops: full portrait and export stay visible; native wheel reaches first/last settings without page scroll; tools sit at the canvas');
 await p.setViewportSize({width:1366,height:577});await button(p,'Change outfit').click();await wheel(p,2000);
 const last=button(p,'Women’s tuxedo Ivory jacket, ribbon bow');const lastBox=await last.boundingBox();const scrollBox=await p.locator('.inspector-body').boundingBox();assert.ok(lastBox.y+lastBox.height<=scrollBox.y+scrollBox.height+1);await last.click();assert.match(await p.locator('.selected-outfit').innerText(),/Women’s tuxedo/);
 await button(p,'Change outfit').click();await wheel(p,-2000);await button(p,'Suit & tie Navy jacket, white shirt').click();
 await p.getByRole('tab',{name:'Photo',exact:true}).click();await ready(p);
 const original=await save(p,'lighting-original');await button(p,'Enhance lighting').click();await ready(p);
 assert.equal(await p.getByRole('slider',{name:'Natural light'}).inputValue(),'35');const enhanced=await save(p,'lighting-enhanced');assert.notEqual(enhanced,original);
 await button(p,'Undo photo adjustment').click();assert.equal(await save(p,'lighting-undo'),original);
 await button(p,'Redo photo adjustment').click();assert.equal(await save(p,'lighting-redo'),enhanced);
 await p.getByRole('slider',{name:'Warmth',exact:true}).fill('-12');assert.notEqual(await save(p,'lighting-cool'),enhanced);
 await button(p,'Reset lighting').click();assert.equal(await save(p,'lighting-reset'),original);
 results.push('Natural light/brightness/warmth change 600px export pixels; one-click preset is one undo step; redo and reset preserve original geometry');
 await p.close();

 const phone=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});phone.on('pageerror',e=>errors.push(e.message));await phone.goto(base);await ready(phone);
 for(const width of [390,320]){
  await phone.setViewportSize({width,height:844});await phone.getByRole('tab',{name:'Attire',exact:true}).click();
  if(await button(phone,'Change outfit').count())await button(phone,'Change outfit').click();
  assert.ok(await phone.locator('.inspector-body').evaluate(e=>e.clientHeight>=e.scrollHeight));
  await button(phone,'Suit & tie Navy jacket, white shirt').click();await button(phone,'Erase').click();
  const layout=await phone.evaluate(()=>({width:innerWidth,content:document.documentElement.scrollWidth,settingsScroll:getComputedStyle(document.querySelector('.inspector-body')).overflowY,exportPosition:getComputedStyle(document.querySelector('.export-bar')).position}));
  assert.ok(layout.content<=width+1);assert.notEqual(layout.exportPosition,'fixed');assert.notEqual(layout.settingsScroll,'scroll');
  await phone.getByText('Precise adjustments',{exact:true}).click();await phone.getByRole('slider',{name:'Length',exact:true}).fill('110');
  for(const theme of ['light','dark']){await button(phone,`Use ${theme} theme`).click();if(process.env.PORMA_SKIP_CAPTURE!=='1')await phone.screenshot({path:`.impeccable/review/workspace-phone-${width}-${theme}.png`,fullPage:true});}
 }
 await phone.getByRole('tab',{name:'Photo',exact:true}).click();await button(phone,'Enhance lighting').click();const online=await save(phone,'lighting-phone');
 await phone.evaluate(()=>navigator.serviceWorker.ready);await phone.reload();await phone.waitForFunction(()=>navigator.serviceWorker.controller);
 await phone.context().setOffline(true);await phone.reload();await ready(phone);await button(phone,'Enhance lighting').click();
 // Reload resets the outfit too, so test a second deterministic offline preset.
 const offline=await save(phone,'lighting-offline');await button(phone,'Reset lighting').click();assert.notEqual(await save(phone,'lighting-offline-reset'),offline);assert.ok(online);
 const event=phone.waitForEvent('download');await button(phone,'Download sample PDF').click();await(await event).saveAs('.impeccable/review/lighting-offline.pdf');assert.ok((await readFile('.impeccable/review/lighting-offline.pdf')).toString('latin1').includes('/PrintScaling /None'));
 results.push('320/390px phones use normal page scrolling, editable precise controls, no overlaid export; lighting and PNG/PDF work offline');
 await phone.close();assert.deepEqual(errors,[]);const report={results,errors,physicalPhoneTested:false};await writeFile('.impeccable/review/workspace-lighting-results.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
}finally{await browser.close();}
