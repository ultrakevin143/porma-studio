import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { readFile, writeFile } from 'node:fs/promises';

const browser = await chromium.launch({ headless: true, executablePath: process.env.PORMA_CHROME_PATH || 'C:/Users/Hp/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe' });
const base = process.env.PORMA_TEST_URL || 'http://127.0.0.1:4176';
const field = (page, name) => page.locator('.range-field').filter({ hasText: name }).locator('input');
// Native range.value snaps fractional transforms to its step; the output shows
// the application's actual setting to two decimal places.
const val = async (page, name) => Number((await page.locator('.range-field').filter({ hasText: name }).locator('output').innerText()).replace(/[^\d.-]/g, ''));
const results = [], errors = [];
async function open(page) {
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(base);
  await page.getByRole('tab', { name: 'Attire', exact: true }).click();
  if(await page.locator('.precise-adjustments:not([open])').count()) await page.getByText('Precise adjustments',{exact:true}).click();
  await page.getByRole('button', { name: /Suit & tie/ }).click();
  await page.getByText('Precise adjustments',{exact:true}).click();
  await page.waitForFunction(() => document.querySelector('.outfit-drag-surface canvas')?.style.opacity === '1');
}
async function mouseDrag(page, locator, dx, dy) {
  await locator.scrollIntoViewIfNeeded();
  const box = await locator.boundingBox(), x = box.x + box.width / 2, y = box.y + box.height / 2;
  await page.mouse.move(x, y); await page.mouse.down();
  await page.mouse.move(x + dx, y + dy, { steps: 8 }); await page.mouse.up();
}
try {
  const page = await browser.newPage({ serviceWorkers: 'block', viewport: { width: 1366, height: 900 } });
  await open(page);
  assert.equal(await page.locator('.transform-handle').count(), 9);
  for (const corner of ['nw', 'ne', 'sw', 'se']) {
    await mouseDrag(page, page.locator(`.transform-handle.${corner}`), corner.endsWith('e') ? 9 : -9, corner.startsWith('s') ? 9 : -9);
    assert.ok(await val(page, 'Width') > 112);
    await page.getByRole('button', { name: 'Undo photo adjustment' }).click();
    assert.equal(await val(page, 'Width'), 112, 'One undo reverts the entire resize');
    assert.equal(await val(page, 'Vertical position'), 26);
  }
  await mouseDrag(page, page.locator('.transform-handle.se'), 15, 15);
  const scaled = await val(page, 'Width');
  assert.ok(Math.abs(await val(page, 'Vertical position') + scaled * .4 - (26 + 112 * .4)) < .02);
  await page.getByRole('button', { name: 'Undo photo adjustment' }).click();
  await page.getByRole('button', { name: 'Redo photo adjustment' }).click();
  assert.equal(await val(page, 'Width'), scaled);
  results.push('All four corners resize attire; one-step undo/redo preserves the collar anchor');

  await page.getByRole('tab', { name: 'Photo', exact: true }).click();
  const photoBox = await page.locator('.outfit-drag-surface').boundingBox();
  await mouseDrag(page, page.getByRole('button', { name: /^Move photo/ }), photoBox.width * .1, 0);
  assert.ok(Math.abs(await val(page, 'Horizontal position') - 10) < .5);
  await mouseDrag(page, page.locator('.transform-handle.ne'), 12, -12);
  const zoom = await val(page, 'Zoom');
  assert.ok(zoom > 1);
  await page.getByRole('tab', { name: 'Attire', exact: true }).click();
  if(await page.locator('.precise-adjustments:not([open])').count()) await page.getByText('Precise adjustments',{exact:true}).click();
  assert.equal(await val(page, 'Horizontal position'), 0);
  assert.equal(await val(page, 'Width'), scaled, 'Photo transformations leave the attire unchanged');
  await mouseDrag(page, page.getByRole('button', { name: /^Move attire\./ }), 12, 8);
  await page.getByRole('tab', { name: 'Photo', exact: true }).click();
  assert.equal(await val(page, 'Zoom'), zoom, 'Attire transformations leave photo zoom unchanged');
  assert.ok(Math.abs(await val(page, 'Horizontal position') - 10) < .5);
  results.push('Photo and attire move/resize independently with matching inspector controls');

  await page.getByRole('tab', { name: 'Attire', exact: true }).click();
  if(await page.locator('.precise-adjustments:not([open])').count()) await page.getByText('Precise adjustments',{exact:true}).click();
  await field(page, 'Rotation').fill('8');
  const canvasBeforeUndo = await page.locator('.outfit-drag-surface canvas').evaluate(c => c.toDataURL());
  await page.getByRole('button', { name: /^Move attire\./ }).focus();
  await page.keyboard.press('Control+z');
  assert.equal(await val(page, 'Rotation'), 0);
  await page.keyboard.press('Control+Shift+z');
  assert.equal(await val(page, 'Rotation'), 8);
  await page.getByRole('button', { name: 'Passport-style', exact: true }).click();
  assert.equal(await val(page, 'Width'), scaled);
  assert.equal(await val(page, 'Rotation'), 8);
  await page.waitForFunction(() => !document.querySelector('.portrait-image.updating'));
  assert.ok(canvasBeforeUndo.length > 1000);
  const event = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save photo', exact: true }).click();
  await (await event).saveAs('.impeccable/review/transformed-passport.png');
  const bytes = await readFile('.impeccable/review/transformed-passport.png');
  assert.equal(bytes.readUInt32BE(16), 413); assert.equal(bytes.readUInt32BE(20), 531);
  await field(page, 'Rotation').fill('0');
  await page.waitForFunction(() => !document.querySelector('.portrait-image.updating'));
  const unrotatedDownload = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Save photo', exact: true }).click();
  await (await unrotatedDownload).saveAs('.impeccable/review/unrotated-passport.png');
  assert.notDeepEqual(bytes, await readFile('.impeccable/review/unrotated-passport.png'), 'Rotation must appear in the exported pixels');
  results.push('Rotation, keyboard undo/redo, format persistence, and exact 300 PPI export');

  // One batched visual/layout round for the new toolbar and handles.
  await page.getByRole('button', { name: 'Reset fit', exact: true }).click();
  await page.getByRole('tab', { name: 'Photo', exact: true }).click();
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await page.getByRole('tab', { name: 'Attire', exact: true }).click();
  if(await page.locator('.precise-adjustments:not([open])').count()) await page.getByText('Precise adjustments',{exact:true}).click();
  await page.getByRole('button', { name: '2 × 2', exact: true }).click();
  for (const [width, height] of [[1366,768],[390,844],[320,740]]) {
    await page.setViewportSize({ width, height });
    for (const theme of ['light','dark']) {
      await page.getByRole('button', { name: `Use ${theme} theme` }).click();
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
      const dimensions = await page.locator('.portrait-image').boundingBox();
      assert.ok(Math.abs(dimensions.width - dimensions.height) < 1, 'Square preview must not be stretched by available panel height');
      if(process.env.PORMA_SKIP_CAPTURE!=='1') await page.screenshot({ path: `.impeccable/review/transform-${width}-${theme}.png`, fullPage: true });
    }
    for (const handle of await page.locator('.transform-handle').all()) {
      const box = await handle.boundingBox();
      assert.equal(box.width, 44); assert.equal(box.height, 44);
    }
  }
  await page.close();

  const phone = await browser.newPage({ serviceWorkers: 'block', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await open(phone);
  const handle = phone.locator('.transform-handle.se');
  await handle.scrollIntoViewIfNeeded();
  const box = await handle.boundingBox(), start = { x: box.x + 22, y: box.y + 22, id: 1 };
  const cdp = await phone.context().newCDPSession(phone);
  const scroll = await phone.evaluate(() => scrollY);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [start] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...start, x: start.x + 15, y: start.y + 15 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  assert.ok(await val(phone, 'Width') > 112);
  assert.equal(await phone.evaluate(() => scrollY), scroll);
  await phone.getByRole('button', { name: 'Undo photo adjustment' }).click();
  assert.equal(await val(phone, 'Width'), 112);
  // Re-find the handle after the undo and scroll caused by clicking the toolbar.
  await handle.scrollIntoViewIfNeeded();
  const b = await handle.boundingBox(), touch = { x: b.x + 22, y: b.y + 22, id: 1 };
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [touch] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ ...touch, x: touch.x - 10, y: touch.y - 10 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
  assert.equal(await val(phone, 'Width'), 112);
  assert.equal(await val(phone, 'Vertical position'), 26);
  results.push('44px touch handles resize without scrolling; undo and interrupted resize restore both scale and position');
  await phone.close();
  assert.deepEqual(errors, []);
  await writeFile('.impeccable/review/transform-results.json', JSON.stringify({ results, errors, physicalPhoneTested: false }, null, 2));
  console.log(JSON.stringify({ results, errors, physicalPhoneTested: false }, null, 2));
} finally { await browser.close(); }
