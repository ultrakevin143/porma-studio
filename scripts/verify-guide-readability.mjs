import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
const b=await chromium.launch({headless:true,executablePath:process.env.PORMA_CHROME_PATH||'C:/Users/Hp/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe'});
const base=process.env.PORMA_TEST_URL||'http://127.0.0.1:5176',errors=[],results=[];
const button=(p,name)=>p.getByRole('button',{name,exact:true});
const capture=async(p,name,fullPage=false)=>{if(process.env.PORMA_SKIP_CAPTURE!=='1')await p.screenshot({path:`.impeccable/review/readability-${name}.png`,fullPage})};
async function sizes(p){const values=await p.locator('.hint:visible,.range-field:visible,.tool-tabs button:visible,.copy-row strong:visible,.outfit strong:visible,.export-bar small:visible').evaluateAll(es=>es.map(e=>({text:e.textContent,font:parseFloat(getComputedStyle(e).fontSize)})));assert.ok(values.length);assert.ok(values.every(v=>v.font>=13),JSON.stringify(values));assert.ok((await p.locator('.hint:visible').evaluateAll(es=>es.map(e=>parseFloat(getComputedStyle(e).fontSize)))) .every(n=>n>=16));return values;}
async function noOverflow(p,width){assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);const clipped=await p.locator('.button:visible,.tool-tabs button:visible,.fit-tool-grid button:visible,.heading-actions:visible,.export-bar:visible').evaluateAll(es=>es.filter(e=>e.scrollWidth>e.clientWidth+2).map(e=>({text:e.textContent,scroll:e.scrollWidth,client:e.clientWidth})));assert.deepEqual(clipped,[]);}
try{
 for(const width of [1366,1024,768,390,320]){
  const p=await b.newPage({viewport:{width,height:width<760?844:800},serviceWorkers:'block'});p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});await p.goto(base);await p.getByText('Draft saved on this device',{exact:true}).waitFor();await p.locator('.portrait-image img').waitFor();await p.evaluate(()=>document.fonts.ready);
  const guide=p.getByRole('region',{name:'Quick guide',exact:true});await guide.waitFor();assert.equal(await p.locator('dialog[open]').count(),0);await noOverflow(p,width);
  if(width===1366)await capture(p,'desktop-guide');
  await p.locator('.lighting-section').evaluate(e=>e.open=true);await p.getByRole('slider',{name:'Brightness',exact:true}).fill('110');
  await guide.getByRole('button',{name:'Next: Attire',exact:true}).click();assert.equal(await p.getByRole('tab',{name:'Attire',exact:true}).getAttribute('data-state'),'active');await p.getByRole('button',{name:/Suit & tie/}).click();await button(p,'Warp').click();await p.waitForFunction(()=>document.querySelectorAll('.warp-dot').length===9);await sizes(p);await noOverflow(p,width);
  await guide.getByRole('button',{name:'Next: Copies',exact:true}).click();await p.getByRole('spinbutton',{name:'1 × 1 pieces',exact:true}).fill('7');
  await guide.getByRole('button',{name:'Next: Paper',exact:true}).click();assert.ok(await p.getByRole('combobox',{name:'Paper size',exact:true}).isVisible());await p.getByRole('combobox',{name:'Paper size',exact:true}).selectOption('a4');await noOverflow(p,width);
  if(width===320)await capture(p,'phone-guide',true);
  await guide.getByRole('button',{name:'Back',exact:true}).click();assert.equal(await guide.locator('h2').textContent(),'Choose how many pcs');
  await guide.getByRole('button',{name:'Next: Paper',exact:true}).click();await guide.getByRole('button',{name:'Done',exact:true}).click();assert.equal(await guide.count(),0);assert.equal(await p.evaluate(()=>localStorage.getItem('porma-guide-v1')),'seen');
  await p.getByText('Draft saved on this device',{exact:true}).waitFor();await p.reload();await p.getByText('Draft saved on this device',{exact:true}).waitFor();assert.equal(await guide.count(),0);await p.getByRole('tab',{name:'Copies',exact:true}).click();assert.equal(await p.getByRole('spinbutton',{name:'1 × 1 pieces',exact:true}).inputValue(),'7');assert.equal(await p.locator('select[name=paper-size]').inputValue(),'a4');
  await button(p,'Quick guide').click();await guide.getByRole('button',{name:'Skip guide',exact:true}).click();assert.equal(await guide.count(),0);await p.getByRole('tab',{name:'Photo',exact:true}).click();assert.equal(await p.locator('input[name=brightness]').inputValue(),'110');await sizes(p);await noOverflow(p,width);
  await p.getByRole('tab',{name:'Copies',exact:true}).click();await p.getByText('Paper & spacing',{exact:true}).click();await sizes(p);await noOverflow(p,width);
  if(width===320)await capture(p,'phone-copies',true);
  if(width===1366){await p.getByRole('tab',{name:'Photo',exact:true}).click();await p.locator('.inspector-body').evaluate(e=>e.scrollTop=0);await capture(p,'desktop-photo');}
  if(width===390){await button(p,'Use dark theme').click();await p.getByRole('tab',{name:'Attire',exact:true}).click();await button(p,'Warp').click();await p.locator('.portrait-area').scrollIntoViewIfNeeded();await capture(p,'phone-dark-attire',true);}
  if(width<760){const scrollable=await p.evaluate(()=>document.documentElement.scrollHeight>innerHeight);assert.ok(scrollable);await p.locator('.export-bar').scrollIntoViewIfNeeded();assert.ok(await p.locator('.export-bar').isVisible());}else if(width>900){const scroll=p.locator('.inspector-body');assert.ok(await scroll.evaluate(e=>e.scrollHeight>e.clientHeight));await scroll.evaluate(e=>e.scrollTop=e.scrollHeight);assert.ok(await scroll.evaluate(e=>e.scrollTop>0));}
  results.push(`${width}px: guide navigation, skip/replay, remembered dismissal, draft edits preserved, readable controls, no horizontal overflow and reachable scroll/export`);await p.close();
 }
 const p=await b.newPage({viewport:{width:390,height:844},serviceWorkers:'block'});await p.addInitScript(()=>{Storage.prototype.setItem=function(){throw new DOMException('Blocked','SecurityError')};Storage.prototype.getItem=function(){throw new DOMException('Blocked','SecurityError')}});await p.goto(base);await button(p,'Skip guide').click();await button(p,'Quick guide').click();await button(p,'Skip guide').click();assert.equal(await p.getByRole('region',{name:'Quick guide',exact:true}).count(),0);await p.close();results.push('Storage unavailable: guide still opens and skips without breaking the editor');assert.deepEqual(errors,[]);await writeFile('.impeccable/review/readability-guide-results.json',JSON.stringify({results,errors},null,2));console.log(results.join('\n'));
}finally{await b.close()}

