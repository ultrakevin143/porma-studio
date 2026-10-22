import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { writeFile, readFile } from 'node:fs/promises';

const browser = await chromium.launch({ headless: true, executablePath: process.env.PORMA_CHROME_PATH || 'C:/Users/Hp/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe' });
const base = process.env.PORMA_TEST_URL || 'http://127.0.0.1:4176';
const results = [];
const field = (page, name) => page.locator('.range-field').filter({ hasText: name }).locator('input');
const value = async (page, name) => Number(await field(page, name).inputValue());
async function open(page) {
  await page.goto(base);
  await page.getByRole('tab', { name: 'Attire', exact: true }).click();
  await page.getByRole('button', { name: /Suit & tie/ }).click();
  await page.getByText('Precise adjustments',{exact:true}).click();
  await page.waitForFunction(() => document.querySelector('.outfit-drag-surface canvas')?.style.opacity === '1');
}
try {
  const page = await browser.newPage({ serviceWorkers: 'block', viewport: { width: 1366, height: 900 } });
  await open(page);
  const surface = page.getByRole('button', { name: /^Move attire\./ });
  let box = await surface.boundingBox();
  const before = await surface.locator('canvas').evaluate(canvas => canvas.toDataURL());
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * .6, box.y + box.height / 2 + box.width * .12, { steps: 8 });
  await page.waitForFunction(before => document.querySelector('.outfit-drag-surface canvas').toDataURL() !== before, before);
  assert.ok(Math.abs(await value(page, 'Horizontal position') - 10) < .5);
  assert.ok(Math.abs(await value(page, 'Vertical position') - 38) < .5);
  assert.ok(await surface.getAttribute('class').then(c => c.includes('is-dragging')));
  await page.mouse.up();
  assert.equal(await surface.getAttribute('class'), 'outfit-drag-surface ');
  results.push('Mouse drag updates the attire canvas while held and synchronizes both position sliders');

  await page.getByRole('button', { name: 'Passport-style', exact: true }).click();
  const x = await value(page, 'Horizontal position'), y = await value(page, 'Vertical position');
  assert.ok(Math.abs(x - 10) < .5 && Math.abs(y - 38) < .5, 'Changing format keeps the fit');
  await surface.focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Shift+ArrowDown');
  assert.ok(Math.abs(await value(page, 'Horizontal position') - x - 1) < .01);
  assert.ok(Math.abs(await value(page, 'Vertical position') - y - 5) < .01);
  results.push('Fit survives format changes; arrow keys move 1% and Shift moves 5%');

  box = await surface.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width + 100, box.y + box.height + 100, { steps: 8 });
  await page.mouse.up();
  assert.equal(await surface.getAttribute('class'), 'outfit-drag-surface ');
  assert.equal(await value(page, 'Horizontal position'), 30);
  assert.equal(await value(page, 'Vertical position'), 70);
  results.push('Pointer capture handles release outside the photo and clamps to the slider limits');
  await page.getByRole('button', { name: 'Reset fit', exact: true }).click();
  box = await surface.boundingBox();
  for (const interruption of ['escape', 'blur']) {
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * .6, box.y + box.height / 2 + 20, { steps: 3 });
    if (interruption === 'escape') await page.keyboard.press('Escape');
    else await page.evaluate(() => window.dispatchEvent(new Event('blur')));
    await page.mouse.up();
    assert.equal(await value(page, 'Horizontal position'), 0);
    assert.equal(await value(page, 'Vertical position'), 26);
    assert.equal(await surface.getAttribute('class'), 'outfit-drag-surface ');
  }
  results.push('Escape and a synthesized window-blur event cancel the gesture and restore its starting fit');
  await surface.focus();
  await page.keyboard.press('Shift+ArrowDown');
  await page.waitForFunction(() => !document.querySelector('.portrait-image.updating'));
  const downloadEvent = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save photo', exact: true }).click();
  const download = await downloadEvent;
  await download.saveAs('.impeccable/review/drag-passport.png');
  const png = await readFile('.impeccable/review/drag-passport.png');
  assert.equal(png.readUInt32BE(16), Math.round(35 / 25.4 * 300));
  assert.equal(png.readUInt32BE(20), Math.round(45 / 25.4 * 300));
  results.push('Adjusted attire retains exact 300 PPI passport PNG export dimensions');
  await page.close();

  const phone = await browser.newPage({ serviceWorkers: 'block', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await open(phone);
  const touchSurface = phone.getByRole('button', { name: /^Move attire\./ });
  await touchSurface.scrollIntoViewIfNeeded();
  box = await touchSurface.boundingBox();
  const cdp = await phone.context().newCDPSession(phone);
  const start = { x: box.x + box.width / 2, y: box.y + box.height / 2, id: 1 };
  const scroll = await phone.evaluate(() => scrollY);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [start] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...start, x: start.x + 24, y: start.y + 48 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  assert.ok(Math.abs(await value(phone, 'Horizontal position') - 10) < .5);
  assert.ok(Math.abs(await value(phone, 'Vertical position') - 46) < .5);
  assert.equal(await phone.evaluate(() => scrollY), scroll, 'Dragging the attire must not scroll the page');
  results.push('Chromium touch emulation moves the attire without page scrolling');

  const originX = await value(phone, 'Horizontal position'), originY = await value(phone, 'Vertical position');
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [start] });
  const moved = { ...start, x: start.x - 20, y: start.y - 20 };
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [moved] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [moved, { x: start.x + 30, y: start.y + 30, id: 2 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  assert.ok(Math.abs(await value(phone, 'Horizontal position') - originX) < .01);
  assert.ok(Math.abs(await value(phone, 'Vertical position') - originY) < .01);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [start] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...start, y: start.y + 12 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
  assert.ok(Math.abs(await value(phone, 'Vertical position') - originY) < .01);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [start] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...start, y: start.y + 12 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  assert.ok(Math.abs(await value(phone, 'Vertical position') - originY - 5) < .5);
  assert.equal(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
  results.push('Second finger and touch cancellation restore the starting fit; the next drag works');
  await phone.close();
  await writeFile('.impeccable/review/attire-drag-results.json', JSON.stringify({ results, physicalPhoneTested: false }, null, 2));
  console.log(JSON.stringify({ results, physicalPhoneTested: false }, null, 2));
} finally { await browser.close(); }
