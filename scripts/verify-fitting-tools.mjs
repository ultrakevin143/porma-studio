import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
const hash = data => createHash('sha256').update(data).digest('hex');
import { readFile, writeFile } from 'node:fs/promises';

const browser = await chromium.launch({ headless:true, args:['--disable-accelerated-2d-canvas'], executablePath:process.env.PORMA_CHROME_PATH || 'C:/Users/Hp/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe' });
const base = process.env.PORMA_TEST_URL || 'http://127.0.0.1:4176';
const results = [], errors = [];
const val = async (p,name) => Number((await p.locator('.range-field').filter({hasText:name}).locator('output').innerText()).replace(/[^\d.-]/g,''));
const ready = async p => { await p.waitForFunction(()=>!document.querySelector('.portrait-image.updating') && document.querySelector('.outfit-drag-surface canvas')?.style.opacity==='1'); await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))); };
const tool = (p,name) => p.getByRole('button',{name,exact:true});
async function open(p) {
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{window.fitHeartbeat={last:performance.now(),maxGap:0};setInterval(()=>{const now=performance.now();window.fitHeartbeat.maxGap=Math.max(window.fitHeartbeat.maxGap,now-window.fitHeartbeat.last);window.fitHeartbeat.last=now;},50);});
  await p.goto(base); await p.getByRole('tab',{name:'Attire',exact:true}).click();
  await p.getByRole('button',{name:/Suit & tie/}).click();
  await p.getByText('Precise adjustments',{exact:true}).click(); await ready(p);
}
async function drag(p,locator,dx,dy,at=.5) {
  await locator.scrollIntoViewIfNeeded(); const b=await locator.boundingBox();
  await p.mouse.move(b.x+b.width/2,b.y+b.height*at); await p.mouse.down();
  await p.mouse.move(b.x+b.width/2+dx,b.y+b.height*at+dy,{steps:8}); await p.mouse.up(); await ready(p);
}
async function pixels(p,region,raw=false) {
  await ready(p);
  const data = await p.locator('.outfit-drag-surface canvas').evaluate((c,r)=>{
    const data=c.getContext('2d').getImageData(Math.round(c.width*r[0]),Math.round(c.height*r[1]),Math.round(c.width*r[2]),Math.round(c.height*r[3])).data;
    return Array.from(data);
  },region);
  return raw ? data : hash(Buffer.from(data));
}
async function brush(p) {
  const s=p.locator('.outfit-drag-surface'); await s.scrollIntoViewIfNeeded(); const b=await s.boundingBox();
  await p.mouse.move(b.x+b.width*.46,b.y+b.height*.82);await p.mouse.down();
  await p.mouse.move(b.x+b.width*.54,b.y+b.height*.82,{steps:6}); await p.mouse.up(); await ready(p);
}
async function save(p,name) {
  const event=p.waitForEvent('download');await tool(p,'Save photo').click();const path=`.impeccable/review/${name}.png`;
  await (await event).saveAs(path); const bytes=await readFile(path);
  assert.equal(bytes.readUInt32BE(16),600);assert.equal(bytes.readUInt32BE(20),600);return hash(bytes);
}
try {
  if(!process.env.PORMA_OFFLINE_ONLY){
  const p=await browser.newPage({viewport:{width:1366,height:900},serviceWorkers:'block'});await open(p);
  assert.equal(await p.locator('.transform-handle').count(),9);
  await drag(p,p.locator('.edge-dot.e'),18,0);
  const wide=await val(p,'Width'),aspect=await val(p,'Length');
  assert.ok(wide>112);assert.ok(Math.abs(wide*aspect/100-112)<.1,'Side dot changes width without changing length in pixels');
  await tool(p,'Undo photo adjustment').click();
  await drag(p,p.locator('.edge-dot.s'),0,12);
  assert.equal(await val(p,'Width'),112);assert.ok(await val(p,'Length')>100);
  await tool(p,'Undo photo adjustment').click();
  await drag(p,p.locator('.rotation-dot'),16,0);assert.notEqual(await val(p,'Rotation'),0);
  await tool(p,'Undo photo adjustment').click();
  await drag(p,p.locator('.transform-edge.w'),7,0,.15);assert.ok(await val(p,'Horizontal position')>1.5);
  await tool(p,'Undo photo adjustment').click();
  await p.locator('.outfit-drag-surface').focus();await p.keyboard.press('ArrowRight');
  assert.equal(await val(p,'Horizontal position'),1,'Keyboard motion does not stick to center snap');
  await tool(p,'Undo photo adjustment').click();
  results.push('Eight resize handles, independent stretching, rotation dot, draggable outline, keyboard movement');

  const face=await pixels(p,[.22,.04,.56,.35]);
  const original=await save(p,'fit-before');
  await tool(p,'Warp').click();assert.equal(await p.locator('.warp-dot').count(),9);
  await drag(p,p.getByRole('button',{name:'Warp collar center point'}),9,14);
  assert.deepEqual(await pixels(p,[.22,.04,.56,.35]),face,'Warp does not alter upper face pixels');
  const warped=await save(p,'fit-warped');assert.notDeepEqual(warped,original);
  await tool(p,'Undo photo adjustment').click();assert.deepEqual(await save(p,'fit-warp-undo'),original);
  await tool(p,'Redo photo adjustment').click();assert.deepEqual(await save(p,'fit-warp-redo'),warped);
  await tool(p,'Reset warp').click();assert.deepEqual(await save(p,'fit-warp-reset'),original);
  results.push('Nine warp points, clothing-only deformation, one-step undo/redo/reset, changed 600px export pixels');

  await tool(p,'Erase').click();
  await p.locator('.range-field').filter({hasText:'Brush size'}).locator('input').fill('56');
  const fabric=await pixels(p,[.4,.72,.2,.2]);
  await brush(p);const erasedPixels=await pixels(p,[.4,.72,.2,.2]);
  assert.notDeepEqual(erasedPixels,fabric,'Eraser reveals the source photo underneath');
  assert.deepEqual(await pixels(p,[.22,.04,.56,.35]),face);
  const erased=await save(p,'fit-erased');assert.notDeepEqual(erased,original);
  await tool(p,'Undo photo adjustment').click();assert.deepEqual(await save(p,'fit-erase-undo'),original);
  await tool(p,'Redo photo adjustment').click();assert.deepEqual(await save(p,'fit-erase-redo'),erased);
  await tool(p,'Restore').click();await brush(p);
  const restored=await pixels(p,[.44,.79,.12,.06],true);
  await tool(p,'Restore all clothing').click();const complete=await pixels(p,[.44,.79,.12,.06],true);
  assert.ok(restored.reduce((sum,v,i)=>sum+Math.abs(v-complete[i]),0)/restored.length<2,'Restore brush brings back original fabric within mask-resampling tolerance');
  await tool(p,'Erase').click();await p.locator('.outfit-drag-surface').focus();await p.keyboard.press('ArrowDown');await p.keyboard.press('Space');
  assert.equal(await tool(p,'Restore all clothing').isDisabled(),false,'Keyboard brush can stamp');
  await tool(p,'Restore all clothing').click();
  results.push('Erase/Restore preserve the face, restore original fabric, export masks, group history, and support keyboard stamping');

  await tool(p,'Warp').click();await drag(p,p.getByRole('button',{name:'Warp collar center point'}),6,8);
  await tool(p,'Erase').click();await brush(p);
  const combined=await save(p,'fit-warp-erased');assert.notDeepEqual(combined,warped);
  await tool(p,'Transform').click();
  await p.locator('.range-field').filter({hasText:'Rotation'}).locator('input').fill('8');
  assert.notDeepEqual(await save(p,'fit-rotated-mask'),combined);
  await p.locator('.range-field').filter({hasText:'Rotation'}).locator('input').fill('0');
  await tool(p,'Erase').click();await tool(p,'Restore all clothing').click();
  await tool(p,'Warp').click();await tool(p,'Reset warp').click();

  // One batched visual round: dark/light and phone/tablet/desktop, all tools.
  for(const [width,height] of [[1366,900],[768,1024],[390,844],[320,740]]) {
    await p.setViewportSize({width,height});
    for(const theme of ['light','dark']) {
      await tool(p,`Use ${theme} theme`).click();
      for(const name of ['Transform','Warp','Erase']) {
        await tool(p,name).click();await ready(p);
        assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,`${width}/${theme}/${name}: no overflow`);
        for(const handle of await p.locator('.transform-handle').all()) {
          const b=await handle.boundingBox();assert.equal(b.width,44);assert.equal(b.height,44);
        }
        if(width!==768 && process.env.PORMA_SKIP_CAPTURE!=='1') await p.screenshot({path:`.impeccable/review/fitting-${width}-${theme}-${name.toLowerCase()}.png`,fullPage:true});
      }
    }
  }
  results.push('320/390/768/1366px no horizontal overflow in both themes; 44px transform and warp targets');
  const heartbeat=await p.evaluate(()=>window.fitHeartbeat.maxGap); assert.ok(heartbeat<1000,`Editor remained responsive; max heartbeat gap ${heartbeat}ms`); results.push(`Maximum page heartbeat gap during desktop edits/exports: ${Math.round(heartbeat)}ms`);
  await p.close();

  }
  const phone=await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true});await open(phone);
  if(!process.env.PORMA_OFFLINE_ONLY){
  const cdp=await phone.context().newCDPSession(phone);
  await tool(phone,'Warp').click();
  const dot=phone.getByRole('button',{name:'Warp collar center point'});await dot.scrollIntoViewIfNeeded();
  let b=await dot.boundingBox(),point={x:b.x+22,y:b.y+22,id:1};
  const scroll=await phone.evaluate(()=>scrollY),before=await pixels(phone,[0,0,1,1]);
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...point,x:point.x+8,y:point.y+10}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await ready(phone);
  assert.equal(await phone.evaluate(()=>scrollY),scroll);assert.notDeepEqual(await pixels(phone,[0,0,1,1]),before);
  await tool(phone,'Undo photo adjustment').click();assert.deepEqual(await pixels(phone,[0,0,1,1]),before);
  await dot.scrollIntoViewIfNeeded();b=await dot.boundingBox();point={x:b.x+22,y:b.y+22,id:1};
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...point,y:point.y+8}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});await ready(phone);
  assert.deepEqual(await pixels(phone,[0,0,1,1]),before);
  await tool(phone,'Erase').click();await phone.locator('.range-field').filter({hasText:'Brush size'}).locator('input').fill('56');
  const surface=phone.locator('.outfit-drag-surface');await surface.scrollIntoViewIfNeeded();b=await surface.boundingBox();point={x:b.x+b.width*.5,y:b.y+b.height*.82,id:1};
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...point,x:point.x+10}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await ready(phone);
  assert.notDeepEqual(await pixels(phone,[0,0,1,1]),before);
  await tool(phone,'Undo photo adjustment').click();assert.deepEqual(await pixels(phone,[0,0,1,1]),before);
  await surface.scrollIntoViewIfNeeded();b=await surface.boundingBox();point={x:b.x+b.width*.5,y:b.y+b.height*.82,id:1};
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...point,x:point.x+10}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point,{x:point.x+50,y:point.y,id:2}]});
  await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await ready(phone);
  assert.deepEqual(await pixels(phone,[0,0,1,1]),before,'Second finger cancels an eraser stroke');
  results.push('Emulated touch warp and erase, no drag scrolling, single-step undo, touch cancellation, second-finger recovery');

  }
  await phone.getByText('Draft saved on this device',{exact:true}).waitFor();
  await phone.evaluate(()=>navigator.serviceWorker.ready);await phone.reload();await phone.waitForFunction(()=>navigator.serviceWorker.controller);
  await phone.context().setOffline(true);await phone.reload();
  await phone.getByText('Draft saved on this device',{exact:true}).waitFor();await phone.getByRole('tab',{name:'Attire',exact:true}).click();if(await phone.locator('.outfit-list').count())await phone.getByRole('button',{name:/Suit & tie/}).click();else assert.match(await phone.locator('.selected-outfit').innerText(),/Suit & tie/);await ready(phone);
  await tool(phone,'Warp').click();await phone.getByRole('button',{name:'Warp collar center point'}).focus();await phone.keyboard.press('ArrowDown');
  await tool(phone,'Erase').click();await brush(phone);await save(phone,'fit-offline');
  const pdfEvent=phone.waitForEvent('download');await tool(phone,'Download sample PDF').click();await(await pdfEvent).saveAs('.impeccable/review/fitting-offline.pdf');
  assert.ok((await readFile('.impeccable/review/fitting-offline.pdf')).toString('latin1').includes('/PrintScaling /None'));
  results.push('Cached offline warp, erase, 600×600 PNG and actual-size PDF export');
  await phone.close();assert.deepEqual(errors,[]);
  const report={results,errors,physicalPhoneTested:false};await writeFile('.impeccable/review/fitting-results.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report,null,2));
} finally {await browser.close();}

