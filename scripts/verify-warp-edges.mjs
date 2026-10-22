import {chromium} from '@playwright/test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';

const browser=await chromium.launch({headless:true,args:['--disable-accelerated-2d-canvas'],executablePath:process.env.PORMA_CHROME_PATH||'C:/Users/Hp/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe'});
const base=process.env.PORMA_TEST_URL||'http://127.0.0.1:4176';
const ready=async p=>{await p.waitForFunction(()=>!document.querySelector('.portrait-image.updating')&&document.querySelector('.outfit-drag-surface canvas')?.style.opacity==='1');await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));};
const hash=data=>createHash('sha256').update(data).digest('hex');
async function region(p,region){await ready(p);return hash(Buffer.from(await p.locator('.outfit-drag-surface canvas').evaluate((c,r)=>Array.from(c.getContext('2d').getImageData(...r.map((v,i)=>Math.round(v*(i%2?c.height:c.width)))).data),region)));}
const results=[],errors=[];
try{
 const p=await browser.newPage({viewport:{width:1366,height:900},serviceWorkers:'block'});p.on('pageerror',e=>errors.push(e.message));await p.goto(base);await p.getByRole('tab',{name:'Attire',exact:true}).click();await p.getByRole('button',{name:/Suit & tie/}).click();await p.getByRole('button',{name:'Warp',exact:true}).click();await ready(p);
 const dot=p.getByRole('button',{name:'Warp lower left point'}),before=await dot.boundingBox(),pixels=await region(p,[0,.65,.3,.35]);
 await p.mouse.move(before.x+22,before.y+22);await p.mouse.down();await p.mouse.move(before.x+2,before.y+22,{steps:8});await p.mouse.up();await ready(p);
 const after=await dot.boundingBox(),afterPixels=await region(p,[0,.65,.3,.35]);
 console.log(JSON.stringify({outwardDrag:-20,handleMovement:after.x-before.x,clothingPixelsChanged:pixels!==afterPixels}));
 assert.ok(Math.abs(after.x-before.x+20)<1,'Lower-left warp control must follow an outward drag');
 assert.notEqual(afterPixels,pixels,'Outward drag must actually change lower-left clothing pixels');
 results.push('Lower-left handle and clothing pixels follow an outward drag');
 await p.getByRole('button',{name:'Undo photo adjustment'}).click();await ready(p);assert.equal(await region(p,[0,.65,.3,.35]),pixels);
 await p.getByRole('button',{name:'Redo photo adjustment'}).click();await ready(p);assert.equal(await region(p,[0,.65,.3,.35]),afterPixels);
 await p.getByRole('button',{name:'Reset warp',exact:true}).click();
 for(const[name,dx,dy]of [['upper left shoulder',-12,-8],['upper right shoulder',12,-8],['lower right',12,12],['lower left',-12,12]]){
   const handle=p.getByRole('button',{name:`Warp ${name} point`}),a=await handle.boundingBox();
   await p.mouse.move(a.x+22,a.y+22);await p.mouse.down();await p.mouse.move(a.x+22+dx,a.y+22+dy,{steps:6});await p.mouse.up();await ready(p);
   const b=await handle.boundingBox();assert.ok(Math.abs(b.x-a.x-dx)<1&&Math.abs(b.y-a.y-dy)<1,`${name} follows outward horizontal and vertical drag`);
   await p.getByRole('button',{name:'Reset warp',exact:true}).click();
 }
 const left=p.getByRole('button',{name:'Warp lower left point'}),keyStart=await left.boundingBox();await left.focus();await p.keyboard.press('Shift+ArrowLeft');await ready(p);const keyEnd=await left.boundingBox();assert.ok(Math.abs(keyEnd.x-keyStart.x+5)<1);
 results.push('All four outer points move outward; keyboard movement, undo and redo match pointer behavior');
 if(process.env.PORMA_SKIP_CAPTURE!=='1')await p.screenshot({path:'.impeccable/review/warp-edge-desktop.png'});
 const event=p.waitForEvent('download');await p.getByRole('button',{name:'Save photo',exact:true}).click();await(await event).saveAs('.impeccable/review/warp-edge-export.png');const png=await readFile('.impeccable/review/warp-edge-export.png');assert.equal(png.readUInt32BE(16),600);
 await p.close();
 const phone=await browser.newPage({viewport:{width:320,height:740},isMobile:true,hasTouch:true});phone.on('pageerror',e=>errors.push(e.message));await phone.goto(base);await phone.getByRole('tab',{name:'Attire',exact:true}).click();await phone.getByRole('button',{name:/Suit & tie/}).click();await phone.getByRole('button',{name:'Warp',exact:true}).click();await ready(phone);
 await phone.evaluate(()=>navigator.serviceWorker.ready);await phone.getByText('Ready for offline editing.',{exact:true}).waitFor();await ready(phone);
 const touchHandle=phone.getByRole('button',{name:'Warp lower left point'});await touchHandle.scrollIntoViewIfNeeded();const a=await touchHandle.boundingBox(),point={x:a.x+22,y:a.y+22,id:1},cdp=await phone.context().newCDPSession(phone);
 const scroll=await phone.evaluate(()=>scrollY);await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[point]});await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{...point,x:point.x-12,y:point.y+6}]});await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});await ready(phone);
 const b=await touchHandle.boundingBox();assert.ok(Math.abs(b.x-a.x+12)<1&&Math.abs(b.y-a.y-6)<1,JSON.stringify({start:a,end:b,scroll,afterScroll:await phone.evaluate(()=>scrollY)}));assert.equal(await phone.evaluate(()=>scrollY),scroll);assert.ok(b.x>=0&&b.x+b.width<=320,'Whole touch target remains inside phone viewport');assert.equal(await phone.evaluate(()=>document.documentElement.scrollWidth),320);
 if(process.env.PORMA_SKIP_CAPTURE!=='1')await phone.screenshot({path:'.impeccable/review/warp-edge-phone.png',fullPage:true});
 results.push('320px touch-emulated outward warp moves without page scrolling or horizontal overflow; 600px PNG exports');await phone.close();
 await writeFile('.impeccable/review/warp-edge-results.json',JSON.stringify({results,errors},null,2));assert.deepEqual(errors,[]);
}finally{await browser.close();}
