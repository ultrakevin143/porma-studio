import { chromium } from '@playwright/test';
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';

const browser = await chromium.launch({ headless: true, executablePath: process.env.PORMA_CHROME_PATH || 'C:/Users/Hp/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe' });
const base = process.env.PORMA_TEST_URL || 'http://127.0.0.1:4176';
const results = [];
try {
  const page = await browser.newPage({ serviceWorkers: 'block', viewport: { width: 320, height: 740 } });
  await page.route('**/background.worker-*.js', route => route.abort('failed'));
  await page.goto(base);
  await page.waitForFunction(() => document.querySelector('.portrait-image img')?.complete);
  await page.getByText('Background & lighting', { exact: true }).click();
  const original = await page.locator('.portrait-image img').getAttribute('src');
  await page.getByRole('button', { name: 'Remove background', exact: true }).click();
  await page.getByRole('alert').waitFor();
  assert.match(await page.getByRole('alert').innerText(), /could not finish/);
  assert.equal(await page.locator('.processing').count(), 0);
  assert.equal(await page.getByRole('button', { name: 'Remove background', exact: true }).isEnabled(), true);
  assert.equal(await page.locator('.portrait-image img').getAttribute('src'), original);
  assert.equal(await page.getByRole('button', { name: 'Upload photo', exact: true }).isEnabled(), true);
  results.push('Worker load failure restores usable controls and retains original photo');
  await page.close();

  const unsupported = await browser.newPage({ serviceWorkers: 'block' });
  await unsupported.addInitScript(() => { window.OffscreenCanvas = undefined; });
  await unsupported.goto(base);
  await unsupported.waitForFunction(() => document.querySelector('.portrait-image img')?.complete);
  await unsupported.getByText('Background & lighting', { exact: true }).click();
  await unsupported.getByRole('button', { name: 'Remove background', exact: true }).click();
  assert.match(await unsupported.getByRole('alert').innerText(), /worker image processing/);
  assert.equal(await unsupported.locator('.processing').count(), 0);
  assert.equal(await unsupported.getByRole('button', { name: 'Save photo', exact: true }).isEnabled(), true);
  results.push('Unsupported worker canvas reports recovery instructions without main-thread inference');
  await unsupported.close();

  // Cancel while the real model is running, after its downloads/session startup.
  const active = await browser.newPage({ serviceWorkers: 'block', viewport: { width: 390, height: 844 } });
  await active.goto(base);
  await active.getByText('Background & lighting', { exact: true }).click();
  const workerReady = active.waitForEvent('worker', { predicate: worker => worker.url().includes('background.worker') });
  await active.getByRole('button', { name: 'Remove background', exact: true }).click();
  const worker = await workerReady;
  await active.locator('.processing p').filter({ hasText: /Separating/ }).waitFor({ timeout: 120000 });
  await active.waitForTimeout(1000);
  const close = worker.waitForEvent('close');
  const started = Date.now();
  await active.getByRole('button', { name: 'Cancel removal' }).click({ timeout: 2000 });
  assert.equal(await active.locator('.processing').count(), 0);
  const controlsRestoredMs = Date.now() - started;
  assert.ok(controlsRestoredMs < 2000, `Cancel took ${controlsRestoredMs} ms to restore the editor`);
  assert.equal(await active.getByRole('button', { name: 'Remove background', exact: true }).isEnabled(), true);
  assert.equal(await active.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
  await close;
  const workerClosedMs = Date.now() - started;
  await active.waitForTimeout(500);
  assert.equal(await active.getByRole('button', { name: 'Background removed', exact: true }).count(), 0, 'A cancelled worker cannot replace the photo later');
  results.push({ check: 'Phone cancel restores controls, closes the inference worker, and rejects stale output', controlsRestoredMs, workerClosedMs });
  await active.close();
  await writeFile('.impeccable/review/background-recovery-results.json', JSON.stringify({ results }, null, 2));
  console.log(JSON.stringify({ results }, null, 2));
} finally { await browser.close(); }
