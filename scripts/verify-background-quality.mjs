import {chromium,webkit} from '@playwright/test';
import assert from 'node:assert/strict';
import {readFile,writeFile} from 'node:fs/promises';

const base=process.env.PORMA_TEST_URL||'http://127.0.0.1:4176';
const label=process.env.PORMA_BASELINE==='1'?'baseline':'fixed';
const cases=(process.env.PORMA_BG_CASES||'avril-id-generated.png').split(',');
const engine=process.env.PORMA_ENGINE||'chromium';const browser=await (engine==='webkit'?webkit:chromium).launch(engine==='webkit'?{headless:true}:{headless:true,executablePath:process.env.PORMA_CHROME_PATH||'C:/Users/Hp/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe'});
const context=await browser.newContext({serviceWorkers:'block'}),results=[];let modelRequests=0;context.on('request',r=>{if(r.url().includes('/selfie_multiclass_256x256.tflite'))modelRequests++;});
const button=(p,name)=>p.getByRole('button',{name,exact:true});
try{
 for(const [index,file]of cases.entries()){
  const mobile=index%2===1||engine==='webkit',p=await context.newPage();await p.setViewportSize(mobile?{width:390,height:844}:{width:1366,height:800});
  console.log('Testing',label,file);const errors=[];p.on('pageerror',e=>errors.push(e.message));let lastProgress=0;p.on('console',m=>{if(m.text().startsWith('Background:')&&Date.now()-lastProgress>10000){lastProgress=Date.now();console.log(m.text());}});
  await p.addInitScript(()=>{
   const NativeWorker=window.Worker;
   window.Worker=class extends NativeWorker{
    constructor(url,options){super(url,options);if(String(url).includes('background.worker'))this.addEventListener('message',e=>{if(e.data.type==='complete')window.__cutoutBlob=e.data.result;else if(e.data.type==='progress')console.log('Background:',e.data.message);});}
   };
  });
  await p.goto(base);console.log('App loaded');await p.getByText('Draft saved on this device',{exact:true}).waitFor();if(await button(p,'Skip guide').count())await button(p,'Skip guide').click();
  console.log('Uploading fixture');await p.getByLabel('Upload portrait',{exact:true}).setInputFiles('public/assets/'+file);await p.waitForFunction(file=>document.querySelector('.preview-title small')?.textContent===file,file);await p.waitForFunction(()=>!document.querySelector('.portrait-image.updating'));
  console.log('Fixture ready');await p.locator('.background-section>summary').click();
  await p.evaluate(()=>{window.__heart={last:performance.now(),maxGap:0,ticks:0};window.__timer=setInterval(()=>{const h=window.__heart,now=performance.now();h.maxGap=Math.max(h.maxGap,now-h.last);h.last=now;h.ticks++;},50);});
  console.log('Starting real removal');const started=Date.now();await button(p,'Remove background').click();await button(p,'Use dark theme').click({timeout:3000});await button(p,'Passport-style').click({timeout:3000});
  await p.waitForFunction(()=>window.__cutoutBlob||document.querySelector('[role=alert]'),null,{timeout:190000});
  if(engine==='webkit'&&await p.getByRole('alert').count()){const supported=await p.evaluate(()=>typeof OffscreenCanvas!=='undefined'&&typeof createImageBitmap!=='undefined');if(!supported){assert.match(await p.getByRole('alert').innerText(),/worker image processing/);assert.equal(await button(p,'Save photo').isEnabled(),true);results.push({engine,file,mobile,workerCanvas:false,recovery:'Unsupported browser keeps photo editing and downloads available'});console.log(JSON.stringify(results.at(-1)));await p.close();continue;}}assert.equal(await p.getByRole('alert').count(),0,await p.getByRole('alert').allTextContents());
  const elapsedMs=Date.now()-started;console.log('Removal completed in',elapsedMs,'ms');
  const data=await p.evaluate(async()=>{
   clearInterval(window.__timer);const blob=window.__cutoutBlob,b=await createImageBitmap(blob),c=new OffscreenCanvas(b.width,b.height),x=c.getContext('2d',{willReadFrequently:true});x.drawImage(b,0,0);b.close();const rgba=x.getImageData(0,0,c.width,c.height).data;
   const patches={backgroundLeft:[.01,.02,.14,.27],backgroundRight:[.86,.02,.13,.27],face:[.43,.35,.14,.23],jacketLeft:[.02,.85,.075,.12],jacketRight:[.905,.85,.075,.12],hairLeft:[.22,.4,.06,.22],hairRight:[.69,.4,.035,.18]};
   const regions={};for(const [name,[u,v,w,h]]of Object.entries(patches)){let n=0,sum=0,clear=0,solid=0;for(let y=Math.floor(v*c.height);y<Math.floor((v+h)*c.height);y++)for(let xx=Math.floor(u*c.width);xx<Math.floor((u+w)*c.width);xx++){const a=rgba[(y*c.width+xx)*4+3];n++;sum+=a;if(a<=3)clear++;if(a>=250)solid++;}regions[name]={meanAlpha:sum/n,transparent:clear/n,opaque:solid/n};}
   const base64=await new Promise(resolve=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.readAsDataURL(blob);});return{base64,width:c.width,height:c.height,regions,heartbeat:window.__heart};
  });
  console.log('Measured output',JSON.stringify(data.regions));await writeFile(`.impeccable/review/background-quality-${label}-${engine}-${file.replace(/\.[^.]+$/,'')}.png`,Buffer.from(data.base64,'base64'));delete data.base64;
  if(file==='avril-id-generated.png'&&label==='fixed'){
   assert.ok(data.regions.backgroundLeft.transparent>.995,JSON.stringify(data.regions));assert.ok(data.regions.backgroundRight.transparent>.995,JSON.stringify(data.regions));
   for(const key of ['face','jacketLeft','jacketRight','hairLeft','hairRight'])assert.ok(data.regions[key].opaque>.98,`${key}: ${JSON.stringify(data.regions[key])}`);
  }
  assert.ok(data.heartbeat.maxGap<1500,`Main UI stalled for ${data.heartbeat.maxGap}ms`);assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);assert.deepEqual(errors,[]);
  await button(p,'2 × 2').click();await button(p,'Pale blue background').click();await p.waitForFunction(()=>!document.querySelector('.portrait-image.updating'));
  if(file==='avril-id-generated.png'&&label==='fixed'){const download=p.waitForEvent('download');await button(p,'Save photo').click();const png=await readFile(await(await download).path());assert.equal(png.readUInt32BE(16),600);const corner=await p.evaluate(async url=>{const i=new Image();i.src=url;await i.decode();const c=document.createElement('canvas');c.width=c.height=600;c.getContext('2d').drawImage(i,0,0);return [...c.getContext('2d').getImageData(30,30,1,1).data];},'data:image/png;base64,'+png.toString('base64'));assert.deepEqual(corner,[220,235,244,255]);}if(label==='fixed'&&await button(p,'Remove background again').count()){const before=await p.locator('.portrait-image>img').getAttribute('src');await button(p,'Remove background again').click();await button(p,'Cancel removal').click();assert.equal(await button(p,'Background removed').count(),1);assert.equal(await p.locator('.portrait-image>img').getAttribute('src'),before,'Cancel reprocessing retains the previous cutout');}if(process.env.PORMA_SKIP_CAPTURE!=='1')await p.locator('.portrait-area').screenshot({path:`.impeccable/review/background-quality-${label}-${engine}-${index}.png`});
  results.push({engine,file,mobile,elapsedMs,...data});console.log(JSON.stringify(results.at(-1)));await p.close();
 }
 if(cases.length>1)assert.equal(modelRequests,1,'Later photos use the cached portrait model');await writeFile(`.impeccable/review/background-quality-${label}-${engine}.json`,JSON.stringify({results,modelRequests},null,2));
}finally{await browser.close();}
