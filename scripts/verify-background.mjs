import { chromium } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const browser = await chromium.launch({ headless: true, executablePath: process.env.PORMA_CHROME_PATH || 'C:/Users/Hp/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe' });
const page = await browser.newPage({ serviceWorkers: 'block' });
const failures = [], workers = [];
page.on('requestfailed', r => failures.push({ url: r.url(), error: r.failure()?.errorText }));
page.on('worker', worker => { if (worker.url().includes('background.worker')) workers.push(worker); });
page.on('console', msg => { if (msg.type() === 'error') console.log('Browser:', msg.text().slice(0, 500)); });
let result;
try {
  await page.goto(process.env.PORMA_TEST_URL || 'http://127.0.0.1:4176');
  await page.waitForFunction(() => document.querySelector('.portrait-image img')?.complete);
  await page.getByText('Background & lighting', { exact: true }).click();
  const original = await page.locator('.portrait-image img').getAttribute('src');
  await page.getByRole('button', { name: 'Remove background', exact: true }).click();
  await page.getByRole('button', { name: 'Cancel removal' }).click({ timeout: 2000 });
  await page.getByRole('button', { name: 'Remove background', exact: true }).waitFor({ state: 'visible' });
  assert.equal(await page.locator('.processing').count(), 0);
  assert.equal(await page.locator('.portrait-image img').getAttribute('src'), original, 'Cancel keeps the original preview');
  assert.equal(await page.getByRole('button', { name: 'Upload photo', exact: true }).isEnabled(), true);

  // Eventual success alone missed the old regression: synchronous WASM could
  // freeze interaction for many seconds before returning a correct image.
  await page.evaluate(() => {
    window.__pormaHeartbeat = { last: performance.now(), maxGap: 0, ticks: 0 };
    window.__pormaInterval = setInterval(() => {
      const h = window.__pormaHeartbeat, now = performance.now();
      h.maxGap = Math.max(h.maxGap, now - h.last); h.last = now; h.ticks++;
    }, 50);
  });
  const started = Date.now();
  await page.getByRole('button', { name: 'Remove background', exact: true }).click();
  await page.getByRole('button', { name: 'Use dark theme' }).click({ timeout: 2000 });
  assert.equal(await page.locator('html').getAttribute('data-theme'), 'dark');
  await page.getByRole('button', { name: 'Passport-style', exact: true }).click({ timeout: 2000 });
  await page.waitForFunction(() => Array.from(document.querySelectorAll('button')).some(b => b.textContent === 'Background removed') || document.querySelector('[role=alert]'), null, { timeout: 190000 });
  assert.equal(await page.getByRole('alert').count(), 0, await page.getByRole('alert').allTextContents());
  const heartbeat = await page.evaluate(() => { clearInterval(window.__pormaInterval); return window.__pormaHeartbeat; });
  assert.ok(workers.length >= 2, 'Both attempts must run in a dedicated background worker');
  assert.ok(heartbeat.maxGap < 1500, `UI stalled for ${heartbeat.maxGap} ms`);
  assert.ok(heartbeat.ticks > 20, 'Page timers must continue throughout real inference');
  assert.equal(await page.locator('.processing').count(), 0);
  await page.getByRole('button', { name: 'Pale blue background' }).click();
  await page.waitForFunction(() => !document.querySelector('.portrait-image.updating'));
  await page.getByRole('button', { name: 'Restore original background' }).click();
  assert.equal(await page.getByRole('button', { name: 'Remove background', exact: true }).isEnabled(), true);
  result = { success: true, cancellation: true, retry: true, dedicatedWorkers: workers.length,
    elapsedMs: Date.now() - started, heartbeat, formatAndThemeInteraction: true, restore: true, failures };
} catch (error) {
  result = { success: false, message: error.stack, failures };
  process.exitCode = 1;
} finally {
  await writeFile('.impeccable/review/background-results.json', JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2));
  await browser.close();
}
