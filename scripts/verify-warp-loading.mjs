import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
const browser=await chromium.launch({headless:true,executablePath:process.env.PORMA_CHROME_PATH||'C:/Users/Hp/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe'});
const base=process.env.PORMA_TEST_URL||'http://127.0.0.1:4176',errors=[],results=[];
const btn=(p,name)=>p.getByRole('button',{name,exact:true});
async function validGrid(p){await p.waitForFunction(()=>document.querySelectorAll('.warp-dot').length===9&&!document.querySelector('.portrait-image.updating')&&document.querySelector('.outfit-drag-surface canvas')?.style.opacity==='1');const lines=await p.locator('.warp-grid polyline').evaluateAll(es=>es.map(e=>e.getAttribute('points')));assert.equal(lines.length,6);assert.ok(lines.every(line=>line.split(/[ ,]+/).length===6&&line.split(/[ ,]+/).every(n=>n!==''&&Number.isFinite(Number(n)))));}
try{
 for(const width of [1366,320]){
  const p=await browser.newPage({viewport:{width,height:width<760?740:800},serviceWorkers:'block'});p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});p.on('pageerror',e=>errors.push(e.message));await p.goto(base);await p.getByText('Draft saved on this device',{exact:true}).waitFor();
  let release;const gate=new Promise(resolve=>release=resolve);await p.route('**/assets/suit-template.png',async route=>{await gate;await route.continue()});await p.getByRole('tab',{name:'Attire',exact:true}).click();await p.getByRole('button',{name:/Suit & tie/}).click();await btn(p,'Warp').click();await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));assert.equal(await p.locator('.warp-grid').count(),0,'Loading cannot serialize absent coordinates');assert.equal(await p.locator('.warp-dot').count(),0);release();await validGrid(p);
  const point=btn(p,'Warp chest center point');await point.focus();const before=await point.boundingBox();await p.keyboard.press('ArrowRight');await validGrid(p);const after=await point.boundingBox();assert.ok(Math.abs(after.x-before.x-1)<1);await btn(p,'Undo photo adjustment').click();await validGrid(p);assert.ok(Math.abs((await point.boundingBox()).x-before.x)<1);
  for(let i=0;i<3;i++){await btn(p,'Transform').click();await btn(p,'Warp').click();await validGrid(p)}
  for(let i=0;i<3;i++)await btn(p,'Zoom out editing view').click();await validGrid(p);await btn(p,'Fit').click();await validGrid(p);await btn(p,'Passport-style').click();await validGrid(p);await btn(p,'2 × 2').click();await validGrid(p);
  for(const tab of ['Photo','Attire','Copies']){await p.getByRole('tab',{name:tab,exact:true}).click();if(tab==='Copies')await p.getByRole('checkbox',{name:'Include a name on each photo',exact:true}).check();const unnamed=await p.locator('input,select,textarea').evaluateAll(es=>es.filter(e=>!e.name&&!e.id).map(e=>e.outerHTML));assert.deepEqual(unnamed,[],`${tab} controls all have stable names`)}
  await p.getByRole('tab',{name:'Attire',exact:true}).click();await btn(p,'Warp').click();await validGrid(p);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
  if(process.env.PORMA_SKIP_CAPTURE!=='1'){await p.locator('.portrait-area').scrollIntoViewIfNeeded();await p.screenshot({path:`.impeccable/review/warp-loading-${width}.png`,fullPage:width<760});}results.push(`${width}px: delayed outfit load, repeated cached mounts, finite SVG lines, keyboard/undo, reduced zoom, formats and named form controls`);await p.close();
 }
 assert.deepEqual(errors,[]);await writeFile('.impeccable/review/warp-loading-results.json',JSON.stringify({results,errors},null,2));console.log(results.join('\n'));
}finally{await browser.close()}
