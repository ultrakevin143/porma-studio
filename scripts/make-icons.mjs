import { chromium } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
const browser = await chromium.launch({ headless: true, executablePath: process.env.PORMA_CHROME_PATH || 'C:/Users/Hp/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe' });
const page = await browser.newPage();
for (const [name, size, maskable] of [['icon-192.png', 192, false], ['icon-512.png', 512, false], ['icon-maskable.png', 512, true]]) {
  const data = await page.evaluate(({ size, maskable }) => {
    const c = document.createElement('canvas'); c.width = size; c.height = size;
    const x = c.getContext('2d');
    x.fillStyle = '#24684e'; x.fillRect(0, 0, size, size);
    const s = size / 64; x.scale(s, s);
    if (maskable) { x.translate(6.4, 6.4); x.scale(.8, .8); }
    x.strokeStyle = '#f6f7f8'; x.lineWidth = 3; x.lineJoin = 'round'; x.lineCap = 'round';
    x.beginPath(); x.roundRect(15, 13, 27, 34, 3); x.stroke();
    x.strokeStyle = '#a5d9bc'; x.beginPath(); x.moveTo(47, 21); x.lineTo(49, 21); x.lineTo(49, 51); x.lineTo(23, 51); x.lineTo(23, 49); x.stroke();
    x.fillStyle = '#a5d9bc'; x.beginPath(); x.roundRect(21, 19, 15, 16, 1); x.fill();
    x.strokeStyle = '#f6f7f8'; x.beginPath(); x.moveTo(22, 40); x.lineTo(35, 40); x.stroke();
    return c.toDataURL('image/png').split(',')[1];
  }, { size, maskable });
  await writeFile(`public/${name}`, Buffer.from(data, 'base64'));
}
await browser.close();
console.log('Generated PWA icons from the geometric logo.');
