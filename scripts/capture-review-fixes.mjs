import { chromium } from '@playwright/test';
const browser = await chromium.launch({ headless: true, executablePath: process.env.PORMA_CHROME_PATH || 'C:/Users/Hp/AppData/Local/ms-playwright/chromium-1243/chrome-win64/chrome.exe' });
for (const [width, height] of [[390,844],[320,740],[1366,768]]) {
  for (const theme of ['light','dark']) {
    const page = await browser.newPage({ viewport: { width, height } });
    await page.goto('http://127.0.0.1:5176');
    await page.waitForFunction(() => document.querySelector('.portrait-image img')?.complete);
    await page.getByRole('button', { name: `Use ${theme} theme` }).click();
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => { document.activeElement?.blur(); window.scrollTo(0,0); });
    await page.screenshot({ path: `.impeccable/review/fix-${width}-${theme}.png`, fullPage: true });
    if (width < 760) {
      const nav = await page.locator('.tool-tabs').boundingBox();
      const exportBar = await page.locator('.export-bar').boundingBox();
      if (nav.y + nav.height > exportBar.y) throw new Error(`Editing navigation obscured at ${width}`);
      await page.getByRole('tab', { name: 'Attire' }).click();
      await page.getByRole('button', { name: /Suit & tie/ }).click();
      await page.getByRole('tab', { name: 'Copies' }).click();
      await page.getByRole('spinbutton', { name: '1 × 1 pieces' }).fill('9');
    }
    if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) throw new Error('Horizontal overflow');
    await page.close();
  }
}
await browser.close();
console.log('Phone navigation visible and operable in both themes at 320/390px. Laptop captured at1366x768. No overflow.');
