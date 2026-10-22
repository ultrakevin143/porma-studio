import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';

const browser = await chromium.launch({ headless: true, executablePath: process.env.PORMA_CHROME_PATH || 'C:/Users/Hp/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe' });
const base = process.env.PORMA_TEST_URL || 'http://127.0.0.1:4176';
const results = [], errors = [];
try {
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(base);
  await page.getByRole('tab', { name: 'Attire', exact: true }).click();
  assert.equal(await page.locator('.outfit').count(), 5);
  const exports = [];
  for (const [id, label] of [['tuxedo-men', 'Men’s tuxedo'], ['tuxedo-women', 'Women’s tuxedo']]) {
    const alpha = await page.evaluate(async id => {
      const bitmap = await createImageBitmap(await fetch(`/assets/${id}-template.png`).then(r => r.blob()));
      const canvas = document.createElement('canvas'); canvas.width = bitmap.width; canvas.height = bitmap.height;
      const ctx = canvas.getContext('2d'); ctx.drawImage(bitmap, 0, 0);
      const at = (x,y) => ctx.getImageData(Math.floor(x * canvas.width), Math.floor(y * canvas.height), 1, 1).data[3];
      const result = { width: canvas.width, height: canvas.height, upper: at(.5,.1), neck: at(.5,.28), shirt: at(.5,.7), jacket: at(.2,.8) };
      bitmap.close(); return result;
    }, id);
    assert.equal(alpha.width, alpha.height); assert.ok(alpha.width >= 1000);
    assert.equal(alpha.upper, 0); assert.equal(alpha.neck, 0);
    assert.ok(alpha.shirt > 240 && alpha.jacket > 240);
    if (!(await page.getByRole('button', {name:new RegExp(label)}).count())) await page.getByRole('button',{name:'Change outfit',exact:true}).click();
    await page.getByRole('button', { name: new RegExp(label) }).click();
    await page.waitForFunction(() => !document.querySelector('.portrait-image.updating') && document.querySelector('.outfit-drag-surface canvas')?.style.opacity === '1');
    assert.match(await page.locator('.selected-outfit').innerText(),new RegExp(label));
    await page.getByRole('button', { name: /^Resize attire from bottom right/ }).focus();
    await page.keyboard.press('ArrowRight');
    await page.getByRole('button', { name: 'Undo photo adjustment' }).click();
    await page.waitForFunction(() => !document.querySelector('.portrait-image.updating'));
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Save photo', exact: true }).click();
    const file = `.impeccable/review/${id}-photo.png`;
    await (await downloadPromise).saveAs(file);
    const bytes = await readFile(file);
    assert.equal(bytes.readUInt32BE(16), 600); assert.equal(bytes.readUInt32BE(20), 600);
    exports.push(bytes);
    if(process.env.PORMA_SKIP_CAPTURE!=='1') await page.screenshot({ path: `.impeccable/review/${id}-desktop.png`, fullPage: true });
    results.push({ outfit: label, realAlpha: alpha, selectionResizeUndoExport: true });
  }
  assert.notDeepEqual(exports[0], exports[1], 'Both styles must produce different exported photos');
  await page.setViewportSize({ width: 320, height: 740 });
  await page.getByRole('button', { name: 'Use dark theme' }).click();
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
  if(process.env.PORMA_SKIP_CAPTURE!=='1') await page.screenshot({ path: '.impeccable/review/tuxedo-phone-dark.png', fullPage: true });
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  for (const id of ['tuxedo-men', 'tuxedo-women']) assert.equal(await page.evaluate(async id => !!(await caches.match(`/assets/${id}-template.png`)), id), true);
  await page.context().setOffline(true);
  await page.reload();
  await page.getByRole('tab', { name: 'Attire', exact: true }).click();
  for (const label of ['Men’s tuxedo', 'Women’s tuxedo']) {
    if (!(await page.getByRole('button', {name:new RegExp(label)}).count())) await page.getByRole('button',{name:'Change outfit',exact:true}).click();
    await page.getByRole('button', { name: new RegExp(label) }).click();
    await page.waitForFunction(() => !document.querySelector('.portrait-image.updating') && document.querySelector('.outfit-drag-surface canvas')?.style.opacity === '1');
  }
  assert.deepEqual(errors, []);
  const result = { results, phone320NoOverflow: true, offlineStyles: true, errors };
  await writeFile('.impeccable/review/tuxedo-results.json', JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2));
} finally { await browser.close(); }
