import { chromium } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
const browser = await chromium.launch({ headless: true, executablePath: process.env.PORMA_CHROME_PATH || 'C:/Users/Hp/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe' });
const page = await browser.newPage();
const failures = [];
page.on('requestfailed', r => failures.push({ url: r.url(), error: r.failure()?.errorText }));
page.on('console', msg => { if (msg.type() === 'error') console.log('Browser:', msg.text().slice(0, 500)); });
await page.goto(process.env.PORMA_TEST_URL || 'http://127.0.0.1:4176');
await page.getByText('Background & lighting', { exact: true }).click();
await page.getByRole('button', { name: 'Remove background', exact: true }).click();
let result;
try {
  await page.waitForFunction(() => document.querySelector('button') && (Array.from(document.querySelectorAll('button')).some(b => b.textContent === 'Background removed') || document.querySelector('[role=alert]')), null, { timeout: 180000 });
  result = await page.locator('[role=alert]').count() ? { success: false, message: await page.locator('[role=alert]').innerText(), failures } : { success: true, failures };
} catch(e) { result = { success: false, message: e.message, failures }; }
await writeFile('.impeccable/review/background-results.json', JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));
await browser.close();
