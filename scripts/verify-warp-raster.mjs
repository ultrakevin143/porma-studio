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
    const {drawWarpedGarment,createWarp,moveWarpPoint,warpControl,garmentUV}=await import(moduleURL), results=[];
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
    // A small fabric marker must land beneath its control, not merely change
    // some pixels nearby. Test the actual clipped garment grid and rotation.
    for(const scale of [1,2])for(const angle of [0,11])for(const index of [1,4,6,8]){
      const g={x:-18*scale,y:78*scale,width:336*scale,height:336*scale},frame={left:22*scale,top:150*scale,width:256*scale,height:128*scale};
      const original=createWarp(frame,g,angle),start=warpControl(original,index,g,angle),uv=garmentUV(start.x,start.y,g,angle,null);
      f.fillStyle='#123456';f.fillRect(0,0,1000,1000);f.fillStyle='#ff0000';f.beginPath();f.arc(uv.u*1000,uv.v*1000,8,0,Math.PI*2);f.fill();
      const warp=moveWarpPoint(original,index,18*scale,-8*scale,g,angle),expected=warpControl(warp,index,g,angle),c=document.createElement('canvas');c.width=c.height=400*scale;
      const ctx=c.getContext('2d',{willReadFrequently:true});ctx.save();ctx.translate(g.x+g.width/2,g.y+g.height*.4);ctx.rotate(angle*Math.PI/180);drawWarpedGarment(ctx,fabric,g,warp);ctx.restore();
      const data=ctx.getImageData(0,0,c.width,c.height).data;let pixels=0,x=0,y=0;
      for(let i=0;i<data.length;i+=4)if(data[i]>200&&data[i+1]<70&&data[i+2]<70){pixels++;x+=(i/4)%c.width;y+=Math.floor(i/4/c.width);}
      const distance=Math.hypot(x/pixels+.5-expected.x,y/pixels+.5-expected.y)/scale;
      results.push({scale,angle,index,markerDistance:distance,pixels});
    }
    return results;
  },`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
  for(const r of result)if('gaps'in r)assert.equal(r.gaps,0,`${r.size}px mesh must completely cover the underlying photo`);else assert.ok(r.pixels>0&&r.markerDistance<1.5,`Fabric marker must follow its point: ${JSON.stringify(r)}`);
  console.log(JSON.stringify({meshRaster:result},null,2));
} finally {await browser.close();}
