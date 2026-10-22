import { chromium } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

// An opaque fabric over a red photo makes triangle gaps measurable, including
// anti-aliased seams that geometry-only tests cannot catch.
const source = await readFile('src/warp.mjs','utf8');
const browser = await chromium.launch({headless:true,executablePath:process.env.PORMA_CHROME_PATH || 'C:/Users/Hp/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe'});
try {
  const page=await browser.newPage();
  const result=await page.evaluate(async moduleURL=>{
    const {drawWarpedGarment}=await import(moduleURL), results=[];
    const fabric=document.createElement('canvas');fabric.width=fabric.height=1000;
    const f=fabric.getContext('2d');f.fillStyle='#112233';f.fillRect(0,0,1000,1000);
    for(const size of [300,600]) {
      const c=document.createElement('canvas');c.width=c.height=size;
      const ctx=c.getContext('2d',{willReadFrequently:true});ctx.fillStyle='#ff0000';ctx.fillRect(0,0,size,size);
      const warp={origin:[0,0],axisX:[1,0],axisY:[0,1],offsets:Array.from({length:9},()=>({x:0,y:0}))};warp.offsets[4]={x:.04,y:.03};
      ctx.save();ctx.translate(size*.5,size*.4);drawWarpedGarment(ctx,fabric,{width:size,height:size},warp);ctx.restore();
      const data=ctx.getImageData(4,4,size-8,size-8).data;let gaps=0;
      for(let i=0;i<data.length;i+=4)if(Math.abs(data[i]-17)>1||Math.abs(data[i+1]-34)>1||Math.abs(data[i+2]-51)>1)gaps++;
      results.push({size,gaps});
    }
    return results;
  },`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
  for(const r of result)assert.equal(r.gaps,0,`${r.size}px mesh must completely cover the underlying photo`);
  console.log(JSON.stringify({meshRaster:result},null,2));
} finally {await browser.close();}
