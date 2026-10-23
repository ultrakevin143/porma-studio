import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const browser=await chromium.launch({headless:true,executablePath:process.env.PORMA_CHROME_PATH||'C:/Users/Hp/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe'});
const base=process.env.PORMA_TEST_URL||'http://127.0.0.1:4176',results=[],errors=[];
const button=(p,name)=>p.getByRole('button',{name,exact:true});
const ready=async p=>{await p.waitForFunction(()=>!document.querySelector('.portrait-image.updating')&&document.querySelector('.outfit-drag-surface canvas')?.style.opacity==='1');await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));};
async function hashPhoto(p){await ready(p);const event=p.waitForEvent('download');await button(p,'Save photo').click();const bytes=await readFile(await(await event).path());assert.equal(bytes.readUInt32BE(16),600);return createHash('sha256').update(bytes).digest('hex');}
async function shrink(p){const w=(await p.locator('.portrait-image').boundingBox()).width;for(const percent of [75,50,25]){await button(p,'Zoom out editing view').click();await ready(p);assert.equal(await p.getByLabel('Editing view zoom').innerText(),`${percent}%`);const b=await p.locator('.portrait-image').boundingBox();assert.ok(Math.abs(b.width-w*percent/100)<1);assert.equal(await button(p,'Pan editing view').count(),0);}assert.ok(await button(p,'Zoom out editing view').isDisabled());}
try{
 for(const[width,height]of[[1366,577],[320,740],[390,844]]){
  const p=await browser.newPage({viewport:{width,height},serviceWorkers:'block'});p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});await p.goto(base);await p.getByText('Draft saved on this device',{exact:true}).waitFor();await ready(p);const before=await hashPhoto(p);const undo=await button(p,'Undo photo adjustment').isDisabled();await shrink(p);assert.equal(await hashPhoto(p),before,'View reduction leaves crop, pixels and print size unchanged');assert.equal(await button(p,'Undo photo adjustment').isDisabled(),undo,'View changes do not enter photo history');
  for(const percent of [50,75,100,150]){await button(p,'Zoom in editing view').click();assert.equal(await p.getByLabel('Editing view zoom').innerText(),`${percent}%`);}
  await button(p,'Fit').click();assert.equal(await p.getByLabel('Editing view zoom').innerText(),'100%');
  await p.getByRole('tab',{name:'Attire',exact:true}).click();await p.getByRole('button',{name:/Suit & tie/}).click();await ready(p);await shrink(p);
  const frame=await p.locator('.transform-frame').boundingBox();assert.ok(frame.width>0&&frame.height>0);await button(p,'Warp').click();await ready(p);for(const h of await p.locator('.warp-dot').all()){const b=await h.boundingBox();assert.ok(Number.isFinite(b.x)&&Number.isFinite(b.y));assert.equal(b.width,44);}
  assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
  if(process.env.PORMA_SKIP_CAPTURE!=='1'){await p.locator('.portrait-area').scrollIntoViewIfNeeded();await p.evaluate(()=>document.activeElement?.blur());await p.screenshot({path:`.impeccable/review/zoom-out-${width}.png`,fullPage:width<760});}
  await button(p,'Fit').click();await ready(p);assert.equal(await p.getByLabel('Editing view zoom').innerText(),'100%');results.push(`${width}px: 75/50/25% down, lower limit, back through 100% to 150%, Fit, unchanged 600px export/history, valid tiny transform/warp bounds`);await p.close();
 }
 assert.deepEqual(errors,[]);await writeFile('.impeccable/review/zoom-out-results.json',JSON.stringify({results,errors},null,2));console.log(results.join('\n'));
}finally{await browser.close()}
